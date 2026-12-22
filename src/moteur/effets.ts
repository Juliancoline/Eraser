// Moteur d'effets : lance les capacités des cartes (data/effets) sur leurs déclencheurs, applique leurs briques
// dans l'ordre et suspend la résolution quand un joueur doit choisir (cible, case, carte, deck).
//
// Règle d'écriture des briques : une brique pose toutes ses questions avant de modifier l'état. Quand un joueur
// répond, la brique est rejouée depuis le début avec les réponses déjà données (Tache.reponses).

import catalogue from '../../data/effets/catalogue.json' with { type: 'json' };
import { definitionPiege, valeurEffet } from './lexique.ts';
import { infliger as infligerInstance, resoudreAttaque } from './combat.ts';
import { empereurDisparu, JETONS, MODELES, NOMS_DECKS } from './cartes.ts';
import { archetypeDuType, ARCHETYPES } from './archetypes.ts';
import { empereurParDefaut } from './decks-depart.ts';
import { auras, avecBonus, cacheA, capacitesDe, ciblesAura, immunise, prendreEnMain, recalculer, soinsBloques, tailleMainMaxDe, tourAffiche } from './derive.ts';
import {
  adversaire, aMotCle, casesDu, dansPlateau, dansZoneDeploiement, empereurEpargne, estDetruite, hauteur, LARGEUR, memeCase, pionEn, rangeeAbsolue, toutesLesCases,
} from './geometrie.ts';
import { de, entier } from './hasard.ts';
import { HUIT_DIRECTIONS, lireMouvement, ORTHOGONALES } from './notation.ts';
import {
  batimentDe, candidats, carteCorrespond, casesDeRef, casesSource, colonneSource, dansMoitie, dansUneZoneDeploiement,
  lireSelecteur, memeRef, objetSource, pionDe,
} from './selection.ts';
import type { Origine } from './selection.ts';
import { DECKS, ErreurRegle } from './types.ts';
import type {
  Batiment, Brique, Capacite, Carte, Case, Contexte, Decision, Deck, Etat, Evenement, Expiration, IdJoueur, Modele,
  ModeleJeton, MotCle, Mouvement, OptionDecision, Pion, Ref, Tache,
} from './types.ts';


/**
 * Ordre du d12 des mots-clés aléatoires (CLAUDE.md, « Mots-clés »), lu dans le catalogue : ses 12 premiers mots-clés.
 * Enragé (13e, 14/12/2026) et Hâte (14e, 16/12/2026) n'en font pas partie : ils ne se tirent pas au dé.
 */
const D12 = (catalogue as unknown as { mots_cles: MotCle[] }).mots_cles.slice(0, 12);

export function uid(e: Etat, prefixe: string): string {
  return `${prefixe}${e.prochainUid++}`;
}

// ---------------------------------------------------------------- pions

export interface NouveauPion {
  modele: string; nom: string; proprietaire: IdJoueur; x: number; y: number; largeur: number;
  atk: number; pv: number; deplacement: Mouvement; portee: Mouvement; motsCles: MotCle[]; types: string[];
  carte: Carte | null; empereur: 'vrai' | 'faux' | null;
}

export function creerPion(e: Etat, n: NouveauPion): Pion {
  const p: Pion = {
    uid: uid(e, 'p'), modele: n.modele, nom: n.nom, proprietaire: n.proprietaire, x: n.x, y: n.y, largeur: n.largeur,
    atk: n.atk, pv: n.pv, pvMax: n.pv, deplacement: n.deplacement, portee: n.portee, motsCles: [...n.motsCles],
    types: [...n.types], carte: n.carte, empereur: n.empereur, aBouge: false, attaques: 0, actifUtilise: false,
    base: { atk: n.atk, pvMax: n.pv, deplacement: n.deplacement, portee: n.portee, motsCles: [...n.motsCles], types: [...n.types] },
    bonusPv: 0, silence: false, interdits: [], modes: [], deplaceApresAttaque: false, cumuls: {}, blessePar: null,
    attaquesBonus: 0, deplacementsBonus: 0, passager: null, arriveTour: e.tour,
  };
  e.pions.push(p);
  // Effets de case à l'arrivée (16/12/2026) : appliqués quand les effets en cours sont résolus (voir resoudre).
  if (e.options.effetsCaseArrivee) (e.arrivees ??= []).push(p.uid);
  return p;
}

/** La carte Empereur d'un joueur : celle de son deck (un Empereur retiré des données : sans capacité). */
export function carteEmpereur(e: Etat, j: IdJoueur): Modele {
  const id = e.construits?.empereurs?.[j] ?? empereurParDefaut();
  return MODELES.get(id) ?? empereurDisparu(id);
}

/**
 * Le joueur n'a pas de Faux-Empereur (Eraserias, Créateur de monde : « Eraserias ne possède pas de Faux-Empereur ») :
 * sa carte Empereur porte la brique sans_faux_empereur. Il ne place alors qu'un Empereur, le vrai.
 */
export function sansFauxEmpereur(e: Etat, j: IdJoueur): boolean {
  return carteEmpereur(e, j).capacites.some((c) => c.effets.some((b) => b.brique === 'sans_faux_empereur'));
}

/**
 * Un des deux Empereurs d'un joueur : un clone exact de sa carte Empereur (statistiques, mots-clés, types ; ses
 * capacités sont lues sur la carte, voir capacitesDe), le vrai comme le Faux-Empereur. options.empereur, s'il est
 * donné, impose d'autres statistiques (tests, parties d'avant les Empereurs-cartes).
 */
export function pionEmpereur(e: Etat, j: IdJoueur, c: Case, nature: 'vrai' | 'faux'): Pion {
  const m = carteEmpereur(e, j);
  const o = e.options.empereur;
  return creerPion(e, {
    modele: m.id, nom: m.nom, proprietaire: j, x: c.x, y: c.y, largeur: 1,
    atk: o?.atk ?? (typeof m.atk === 'number' ? m.atk : 0), pv: o?.pv ?? (typeof m.pv === 'number' ? m.pv : 1),
    deplacement: o ? lireMouvement(o.deplacement) : m.deplacement, portee: o ? lireMouvement(o.portee) : m.portee,
    motsCles: o ? [] : m.motsCles, types: m.types.length ? m.types : ['Empereur'], carte: null, empereur: nature,
  });
}

export function pionDepuisModele(m: Modele, proprietaire: IdJoueur, c: Case, carte: Carte | null): NouveauPion {
  return {
    // Statistiques « X » : provisoirement 0 / 1, fixées aussitôt par la capacité de la carte (arrivée ou aura).
    modele: m.id, nom: m.nom, proprietaire, x: c.x, y: c.y, largeur: m.largeur,
    atk: typeof m.atk === 'number' ? m.atk : 0, pv: typeof m.pv === 'number' ? m.pv : 1,
    deplacement: m.deplacement, portee: m.portee, motsCles: m.motsCles, types: m.types, carte, empereur: null,
  };
}

/** Un jeton neuf (data/cartes/jetons.json) : ses statistiques de base et ses mots-clés innés ; ce n'est pas une carte. */
export function pionDepuisJeton(jeton: ModeleJeton, proprietaire: IdJoueur, c: Case): NouveauPion {
  return {
    modele: jeton.id, nom: jeton.nom, proprietaire, x: c.x, y: c.y, largeur: jeton.largeur, atk: jeton.atk, pv: jeton.pv,
    deplacement: jeton.deplacement, portee: jeton.portee, motsCles: jeton.motsCles, types: jeton.types, carte: null, empereur: null,
  };
}

/**
 * Invoque un pion neuf de chaque carte citée (La compagnie de la Rose Ardente), dans l'ordre, chacun sur une case
 * libre au choix, autant qu'il y a de place. Ce ne sont pas des cartes : éliminés, ils disparaissent comme des jetons.
 * Tous les choix sont faits avant de poser le premier pion (la brique est rejouée depuis le début à chaque réponse).
 */
function invoquerCartes(x: Exec, b: Brique, ids: string[]): Ref[] | null {
  const { e, t, ev } = x;
  const j = t.joueur;
  const modeles = ids.map((id) => MODELES.get(id)).filter((m): m is Modele => !!m && m.categorie === 'Pion');
  const prises: Case[] = [];
  const poses: { m: Modele; c: Case }[] = [];
  for (const m of modeles) {
    const libres = casesEmplacement(x, b.ou).filter((c) => casesDu({ ...c, largeur: m.largeur })
      .every((z) => caseLibre(e, z) && !prises.some((p) => memeCase(p, z))));
    if (!libres.length) continue;
    const [c] = choisirCases(x, libres, 1, `Choisissez la case de ${m.nom}`, m.id, poses.map((z) => ({ case: z.c, modele: z.m.id })));
    prises.push(...casesDu({ ...c, largeur: m.largeur }));
    poses.push({ m, c });
  }
  if (!poses.length) { sansCible(x); return null; }
  const pions = poses.map(({ m, c }) => {
    const p = creerPion(e, pionDepuisModele(m, j, c, null));
    ev.push({ type: 'invocation', joueur: j, pion: p.uid, modele: p.modele, case: { ...c } });
    return p;
  });
  recalculer(e);
  for (const p of pions) declencher(e, p, 'arrivee', ev);
  if (poses.length < modeles.length) ev.push({ type: 'sans_cible', joueur: j, modele: t.modele, ...(t.source ? { source: t.source } : {}) });
  return pions.map((p) => ({ pion: p.uid }));
}

/**
 * Copie exacte d'un pion (Résurrection impie) : son état actuel (caractéristiques de base, PV restants, mots-clés,
 * effets temporaires), posée sur une case libre. La copie n'est pas une carte : éliminée, elle disparaît comme un jeton.
 */
function invoquerCopie(x: Exec, b: Brique): Ref[] | null {
  const { e, t, ev } = x;
  const j = t.joueur;
  const cibles = designer(x, b.quoi, 'Choisissez le pion à copier');
  const p = cibles.map((r) => pionDe(e, r)).find(Boolean);
  if (!p) return null;
  const libres = casesEmplacement(x, b.ou).filter((c) => Array.from({ length: p.largeur }, (_, i) => ({ x: c.x + i, y: c.y })).every((d) => d.x < LARGEUR && caseLibre(e, d)));
  if (!libres.length) { sansCible(x); return null; }
  const [c] = choisirCases(x, libres, 1, `Choisissez la case de la copie de ${p.nom}`);
  const copie = creerPion(e, {
    modele: p.modele, nom: p.nom, proprietaire: j, x: c.x, y: c.y, largeur: p.largeur, atk: p.base.atk, pv: p.base.pvMax,
    deplacement: p.base.deplacement, portee: p.base.portee, motsCles: p.base.motsCles, types: p.base.types, carte: null, empereur: null,
  });
  copie.cumuls = { ...p.cumuls };
  // Réponse de Julian : la copie récupère aussi les effets temporaires du pion (bonus, mots-clés donnés…).
  for (const m of e.modificateurs.filter((mod) => 'pion' in mod.cible && mod.cible.pion === p.uid)) {
    e.modificateurs.push({ ...structuredClone(m), id: uid(e, 'm'), cible: { pion: copie.uid } });
  }
  // PV actuels du pion copié, bonus compris (recalculer n'ajoute rien de plus).
  copie.bonusPv = p.bonusPv; copie.pvMax = p.pvMax; copie.pv = p.pv;
  ev.push({ type: 'invocation', joueur: j, pion: copie.uid, modele: copie.modele, case: { ...c } });
  return [{ pion: copie.uid }];
}

/**
 * Jetons neufs (option « neuf » de la brique invoquer, Sanctuaire inviolable : « doublez vos jetons ») : pour chaque
 * jeton que le sélecteur « quoi » désigne, « nombre » jetons du même modèle, avec les statistiques de base et les
 * mots-clés de jetons.json, sur des cases libres de l'emplacement, au choix du joueur. S'il manque de la place, il en
 * pose autant que possible ; sans jeton à doubler ou sans case libre, un sort qui n'a encore rien fait est refusé.
 */
function invoquerJetonsNeufs(x: Exec, b: Brique): Ref[] | null {
  const { e, t, ev } = x;
  const j = t.joueur;
  const n = valeur(x, b.nombre ?? 1);
  const aPoser = designer(x, b.quoi, 'Choisissez le jeton à doubler')
    .flatMap((r) => { const jeton = JETONS.get(pionDe(e, r)?.modele ?? ''); return jeton ? Array.from({ length: n }, () => jeton) : []; });
  const libres = casesEmplacement(x, b.ou).filter((c) => caseLibre(e, c));
  if (!aPoser.length || !libres.length) { sansCible(x); return null; }
  // Toutes les cases sont choisies avant de poser le premier jeton (la brique est rejouée à chaque réponse).
  // Un jeton large (Muraille) doit tenir en entier, sans chevaucher un pion ni un jeton déjà placé : seule sa première
  // case était vérifiée, et une Muraille doublée pouvait recouvrir un pion (parties au hasard, relecture du 22/12/2026).
  const cases: Case[] = [];
  const prises = (): Case[] => cases.flatMap((d, k) => casesDu({ ...d, largeur: aPoser[k]!.largeur }));
  for (const [i, jeton] of aPoser.entries()) {
    const dejaPrises = prises();
    const restantes = libres.filter((c) => casesDu({ ...c, largeur: jeton.largeur })
      .every((z) => dansPlateau(e, z.x, z.y) && caseLibre(e, z) && !dejaPrises.some((d) => memeCase(d, z))));
    if (!restantes.length) break;
    cases.push(restantes[demander(x, { consigne: `Choisissez la case du jeton ${jeton.nom} (${i + 1} / ${aPoser.length}).`, options: restantes.map((c) => ({ case: c })), poses: cases.map((c, k) => ({ case: c, modele: aPoser[k].id })) })]);
  }
  const refs: Ref[] = [];
  cases.forEach((c, i) => {
    const p = creerPion(e, pionDepuisJeton(aPoser[i], j, c));
    ev.push({ type: 'invocation', joueur: j, pion: p.uid, modele: p.modele, case: { ...c } });
    refs.push({ pion: p.uid });
  });
  if (cases.length < aPoser.length) ev.push({ type: 'sans_cible', joueur: j, modele: t.modele, ...(t.source ? { source: t.source } : {}) });
  return refs;
}

/** Éveil des pierres : déplacement et portée des bâtiments devenus pions (2 V, portée 1 V depuis le 16/12/2026 ; 2 H V et 1 H V avant). */
const DEPLACEMENT_EVEIL = '2 V';
const PORTEE_EVEIL = '1 V';

// ---------------------------------------------------------------- durées

function prochainTourDe(e: Etat, j: IdJoueur): number {
  return e.joueurActif === j ? e.tour + 2 : e.tour + 1;
}

export function expiration(e: Etat, duree: unknown, joueur: IdJoueur, proprietaireCible: IdJoueur): Expiration | null {
  if (duree === undefined || duree === null || duree === 'tant_que_en_jeu' || duree === 'partie') return null;
  if (typeof duree === 'object') {
    const d = duree as { tours?: number; tours_adverses?: number };
    if (d.tours_adverses) return { finTour: prochainTourDe(e, adversaire(joueur)) + 2 * (d.tours_adverses - 1) };
    if (d.tours) return { finTour: e.tour + d.tours };
  }
  switch (duree) {
    case 'ce_tour': return { finTour: e.tour };
    case 'jusqu_a_votre_prochain_tour': return { debutTour: prochainTourDe(e, joueur) };
    case 'fin_de_votre_prochain_tour': return { finTour: prochainTourDe(e, joueur) };
    case 'fin_de_son_prochain_tour': return { finTour: prochainTourDe(e, proprietaireCible) };
    case 'prochain_tour_adverse': return { finTour: prochainTourDe(e, adversaire(joueur)) };
    default: return null;
  }
}

/** Retire les effets temporaires arrivés à leur fin (au début ou à la fin du tour indiqué). */
export function expirer(e: Etat, moment: 'debut' | 'fin', tour: number): void {
  e.modificateurs = e.modificateurs.filter((m) => {
    if (!m.expire) return true;
    if (moment === 'debut' && 'debutTour' in m.expire) return m.expire.debutTour > tour;
    if (moment === 'fin' && 'finTour' in m.expire) return m.expire.finTour > tour;
    return true;
  });
}

// ---------------------------------------------------------------- lancement des capacités

export interface Lancement {
  joueur: IdJoueur;
  modele: string;
  source: string | null;
  capacite: Capacite;
  declencheur: string;
  contexte?: Partial<Contexte>;
  /** Faux pour un sort ou un actif : sans cible possible, l'action est refusée. */
  engage?: boolean;
  /** Placer la capacité juste après celle en cours (au lieu de la fin de la file). */
  enTete?: boolean;
}

/** Une brique de production (gagner selon le niveau du bâtiment) : appliquée par la phase de production. */
const estProduction = (b: Brique) => b.brique === 'gagner' && (b.valeur as { compteur?: string })?.compteur === 'niveau_batiment';

export function lancer(e: Etat, l: Lancement, ev: Evenement[]): void {
  const cap = l.capacite;
  // Les briques du coût sont marquées : un coût sans cible (Faux-Empereur déjà mort) annule la capacité (Zajaex'us).
  let effets = [...(cap.cout?.effets ?? []).map((b) => ({ ...b, _cout: true })), ...cap.effets];
  if (l.declencheur === 'debut_tour') effets = effets.filter((b) => !estProduction(b));
  if (effets.length === 0) return;
  if (cap.limite_par_tour) {
    // À sa mort, le compte suit l'exemplaire de la carte (Recousue, 20/12/2026 : « une fois par tour » ; rejouée, elle a un autre pion).
    const cle = `${l.contexte?.carteMorte ?? l.source ?? l.modele}:${l.declencheur}:${(MODELES.get(l.modele)?.capacites ?? []).indexOf(cap)}`;
    if ((e.limites[cle] ?? 0) >= cap.limite_par_tour) return;
    e.limites[cle] = (e.limites[cle] ?? 0) + 1;
  }
  // Coût en ressources d'un effet déclenché (Léviathan d'acier : payer 6 $) ; un actif paie le sien avant d'être lancé.
  const ressources = coutCapacite(cap, l.source ? (e.batiments.find((z) => z.uid === l.source) ?? e.pions.find((z) => z.uid === l.source)) : null);
  if (aUnCoutRessources(cap) && l.declencheur !== 'actif') {
    if (!peutPayer(e, l.joueur, ressources)) return;
    effets.unshift({ brique: '_payer', ...ressources });
  }
  if (cap.cout?.faveurs_x) effets.unshift({ brique: '_payer_x', deck: cap.cout.faveurs_x, min: cap.cout.x_min ?? 0, ...(cap.cout.x_max !== undefined ? { max: cap.cout.x_max } : {}) });
  if (cap.optionnel) effets.unshift({ brique: '_confirmer' });
  // Un coût fait d'effets (« infligez 3 dégâts à un de vos Empereurs pour… », Baiser d'Héra) engage la capacité : sans
  // cible pour son premier effet choisi, un sort ou un actif est refusé avant d'être payé.
  if (l.engage === false && cap.cout?.effets?.length) {
    const b = cap.effets[0] as Brique | undefined;
    const sel = b?.cible as { qui?: string; objet?: string } | undefined;
    if (b && !b.condition && sel && (sel.qui ?? 'choix') === 'choix' && sel.objet !== 'case') {
      const o: Origine = { joueur: l.joueur, source: l.source, modele: l.modele, contexte: { precedentes: [], ...l.contexte } };
      const visibles = candidats(e, o, sel).filter((r) => {
        const p = pionDe(e, r);
        return !p || p.proprietaire === l.joueur || !(p.motsCles.includes('Camouflage') || cacheA(e, p, l.joueur));
      });
      if (!visibles.length) throw new ErreurRegle('Aucune cible possible pour cet effet.');
    }
  }
  const tache: Tache = {
    joueur: l.joueur, modele: l.modele, source: l.source, effets, index: 0, reponses: [],
    contexte: { precedentes: [], ...l.contexte }, engage: l.engage ?? true, declencheur: l.declencheur,
  };
  if (l.enTete) e.file.splice(1, 0, tache); else e.file.push(tache);
  ev.push({ type: 'capacite', joueur: l.joueur, modele: l.modele, source: l.source, declencheur: l.declencheur });
}

interface InfoDeclenchement {
  /** Ce que l'événement concerne : pion ou bâtiment (condition « objet »). */
  objet?: 'pion' | 'batiment';
  case?: Case;
  contexte?: Partial<Contexte>;
  /** Mort d'un pion : était-ce un Empereur, et lequel (condition « faux_empereur_mort », Deonna). */
  nature?: 'vrai' | 'faux' | null;
  /** Soin d'un pion : était-ce un Empereur (condition « autre_pion_allie », Colette du bois). */
  empereur?: boolean;
  /** Piège déclenché : son type, son propriétaire et le propriétaire du pion qui l'a déclenché (Homme de science). */
  piege?: { type: string; proprietaire: IdJoueur; pion: IdJoueur };
}

function conditionRemplie(e: Etat, cond: Record<string, unknown> | undefined, info: InfoDeclenchement, proprietaire?: IdJoueur, objet?: Pion | Batiment): boolean {
  if (!cond) return true;
  // Désespoir : « au début de votre deuxième prochain tour » = au moins 3 tours de joueur depuis son arrivée.
  if (typeof cond.tours_depuis_arrivee_min === 'number') {
    const arrive = objet && 'arriveTour' in objet ? objet.arriveTour : undefined;
    if (arrive === undefined || e.tour - arrive < cond.tours_depuis_arrivee_min) return false;
  }
  if (cond.objet !== undefined && cond.objet !== info.objet) return false;
  // Eraserias (16/12/2026) : « au tour 15 » = la 15e manche (les deux joueurs ont joué 14 fois), ou plus tard.
  if (typeof cond.tour_min === 'number' && tourAffiche(e.tour) < cond.tour_min) return false;
  // Spectre du Väal : « s'il a été ressuscité ».
  if (cond.ressuscite !== undefined && !!(objet && 'x' in objet && objet.ressuscite) !== cond.ressuscite) return false;
  // Colette du bois : « un autre pion allié » (ni lui-même, ni un Empereur).
  if (cond.autre_pion_allie && (info.empereur || (objet && (info.contexte?.evenement as { pion?: string } | undefined)?.pion === objet.uid))) return false;
  // « Un autre pion ou Empereur allié » (Colette du bois, 20/12/2026) : tout allié sauf lui-même.
  if (cond.autre_allie && objet && (info.contexte?.evenement as { pion?: string } | undefined)?.pion === objet.uid) return false;
  // Piège déclenché : seulement un piège de ce joueur déclenché par un pion adverse (Homme de science : « uniquement
  // les déclenchements de vos pièges », réponse de Julian du 17/12/2026).
  if (info.piege) {
    if (info.piege.proprietaire !== proprietaire || info.piege.pion === proprietaire) return false;
    if (typeof cond.piege === 'string' && cond.piege !== info.piege.type) return false;
  }
  // Deonna : « lors de la mort de votre Faux-Empereur » (déclencheur allie_meurt).
  if (cond.faux_empereur_mort && info.nature !== 'faux') return false;
  // Ymrid : la case où il entre est sur la dernière rangée du plateau, vue de son propriétaire (rangée 8).
  if (cond.derniere_rangee !== undefined) {
    const derniere = !!info.case && proprietaire !== undefined && info.case.y === rangeeAbsolue(e, proprietaire, hauteur(e));
    if (derniere !== cond.derniere_rangee) return false;
  }
  if (cond.sur_case_infectee !== undefined) {
    const infectee = !!info.case && e.casesInfectees.some((c) => memeCase(c, info.case!));
    if (infectee !== cond.sur_case_infectee) return false;
  }
  return true;
}

/** Lance les capacités d'un objet (pion ou bâtiment) qui ont ce déclencheur. */
export function declencher(e: Etat, objet: Pion | Batiment, declencheur: string, ev: Evenement[], info: InfoDeclenchement = {}): void {
  for (const cap of capacitesDe(e, objet)) {
    if (cap.declencheur !== declencheur || !conditionRemplie(e, cap.condition, info, objet.proprietaire, objet)) continue;
    lancer(e, { joueur: objet.proprietaire, modele: objet.modele, source: objet.uid, capacite: cap, declencheur, contexte: info.contexte }, ev);
  }
}

/** Déclencheurs « un pion allié… » : les autres pions alliés qui réagissent. */
function declencherAllies(e: Etat, proprietaire: IdJoueur, sauf: string, declencheur: string, ev: Evenement[], info: InfoDeclenchement): void {
  for (const p of e.pions) if (p.proprietaire === proprietaire && p.uid !== sauf) declencher(e, p, declencheur, ev, info);
}

/**
 * Déclencheur « allie_renforce » (Colette du bois) : un pion, pas un Empereur, vient de recevoir un bonus d'ATK ou de
 * PV (brique modifier_stats positive, permanente ou temporaire, ou multiplier_stats) ; les autres pions de son
 * propriétaire réagissent, une fois par bonus reçu. Ni un soin ni une aura ne comptent. Le bonus qu'un pion gagne par
 * ce déclencheur ne le relance pas (deux Colette ne se répondent pas sans fin).
 */
function signalerRenfort(x: Exec, o: Pion | Batiment, atk: number, pv: number): void {
  if (!('x' in o)) return;
  // « Gagne des PV » (Colette du bois, 20/12/2026) : un pion ou un Empereur reçoit un bonus de PV ; les autres pions de
  // son propriétaire réagissent. Le bonus gagné par ce déclencheur ne le relance pas.
  if (pv > 0 && x.t.declencheur !== 'allie_gagne_pv') {
    declencherAllies(x.e, o.proprietaire, o.uid, 'allie_gagne_pv', x.ev, { objet: 'pion', empereur: !!o.empereur, contexte: { evenement: { pion: o.uid } } });
  }
  if (o.empereur || (atk <= 0 && pv <= 0) || x.t.declencheur === 'allie_renforce') return;
  declencherAllies(x.e, o.proprietaire, o.uid, 'allie_renforce', x.ev, { objet: 'pion', contexte: { evenement: { pion: o.uid } } });
}

/** Soigne un pion, un Empereur ou un bâtiment (sans dépasser son maximum) et lance « quand un allié est soigné ». */
export function soignerObjet(e: Etat, o: Pion | Batiment, v: number, ev: Evenement[]): void {
  // Case infectée (15/12/2026) : un pion non Corrompu qui s'y trouve n'est pas soigné.
  if ('x' in o && soinsBloques(e, o)) return;
  const avant = o.pv;
  o.pv = Math.min(o.pvMax, o.pv + v);
  if (o.pv > avant) {
    ev.push({ type: 'soin', cible: o.uid, montant: o.pv - avant });
    if ('x' in o) declencherAllies(e, o.proprietaire, '', 'allie_soigne', ev, { objet: 'pion', empereur: !!o.empereur, contexte: { evenement: { pion: o.uid } } });
  }
}

// ---------------------------------------------------------------- résolution

class Suspension {
  readonly decision: Decision;
  constructor(decision: Decision) { this.decision = decision; }
}

interface Exec { e: Etat; t: Tache; ev: Evenement[]; k: number; o: Origine }

/**
 * Déclencheur « subit_degats » : lance les capacités des pions et des bâtiments qui ont subi des dégâts (plus de 0)
 * depuis le dernier passage, y compris celles données par un effet (donner_capacite). Appelé avant de retirer les
 * morts : un pion que ces dégâts éliminent déclenche encore sa capacité. L'auteur des dégâts, si c'est un pion, est
 * l'objet de l'événement (sélecteur « evenement »).
 */
function signalerDegats(e: Etat, ev: Evenement[]): void {
  const liste = e.degatsATraiter;
  delete e.degatsATraiter;
  for (const d of liste ?? []) {
    const o = e.pions.find((p) => p.uid === d.victime) ?? e.batiments.find((b) => b.uid === d.victime);
    if (!o) continue;
    const auteur = e.pions.find((p) => p.uid === d.source);
    const contexte = { ...(auteur ? { evenement: { pion: auteur.uid } } : {}), degatsSubis: d.montant ?? 1 };
    declencher(e, o, 'subit_degats', ev, { objet: 'x' in o ? 'pion' : 'batiment', contexte });
  }
}

/**
 * Aura « degats_continus » (Piston de mort, réponse de Julian du 12/12/2026) : les pions que l'aura désigne subissent
 * ses dégâts dès qu'ils s'y trouvent (pose du porteur, arrivée d'un pion par déplacement, pose ou déplacement forcé)
 * et tant qu'ils y restent : une instance de dégâts par passe, répétée tant qu'elle a un effet (dégâts subis ou
 * Bouclier consommé). Un pion immunisé aux dégâts n'est pas touché. Appelé par resoudre() avant de retirer les morts.
 */
function degatsContinus(e: Etat, ev: Evenement[]): void {
  for (let passe = 0; passe < 50 && !e.resultat; passe++) {
    let effet = false;
    for (const a of auras(e, 'degats_continus')) {
      if (a.porteur.pv <= 0) continue;
      for (const v of ciblesAura(e, a)) {
        if (v.pv <= 0 || ('x' in v && immunise(e, v, 'degats'))) continue;
        const r = infligerInstance(e, { victime: v, montant: Number(a.b.valeur ?? 0), source: a.porteur.uid, raison: 'effet' });
        ev.push(r);
        if (r.type === 'degats' && (r.montant > 0 || r.annule === 'Bouclier')) effet = true;
      }
    }
    if (!effet) return;
    recalculer(e);
  }
}

/**
 * Un Empereur vient de se déplacer (par son joueur ou par un effet) : les pions de l'adversaire qui ont le déclencheur
 * « empereur_adverse_deplace » réagissent (Rotas Qhat : il avance d'une case vers lui). L'Empereur est l'objet de
 * l'événement.
 */
export function signalerDeplacementEmpereur(e: Etat, p: Pion, ev: Evenement[]): void {
  if (!p.empereur) return;
  for (const q of [...e.pions]) {
    if (q.proprietaire !== p.proprietaire && e.pions.includes(q)) declencher(e, q, 'empereur_adverse_deplace', ev, { objet: 'pion', contexte: { evenement: { pion: p.uid } } });
  }
}

/**
 * Aura « seuil_pv » (Eraserias, Créateur de monde) : quand le porteur atteint ce nombre de PV, ses effets se lancent,
 * une seule fois par pion. Vérifié après chaque action et chaque brique, comme degats_continus.
 */
function seuilsPv(e: Etat, ev: Evenement[]): void {
  for (const a of auras(e, 'seuil_pv')) {
    const p = a.porteur;
    if (!('x' in p) || p.pv <= 0 || p.pv < Number(a.b.pv) || p.cumuls.seuilAtteint) continue;
    p.cumuls.seuilAtteint = 1;
    const capacite: Capacite = { declencheur: 'seuil_pv', effets: (a.b.effets as Brique[]) ?? [] };
    lancer(e, { joueur: p.proprietaire, modele: p.modele, source: p.uid, capacite, declencheur: 'seuil_pv' }, ev);
  }
}

/** Résout la file des capacités jusqu'à ce qu'elle soit vide ou qu'un joueur doive choisir. */
export function resoudre(e: Etat, ev: Evenement[]): void {
  recalculer(e);
  degatsContinus(e, ev);
  seuilsPv(e, ev);
  signalerDegats(e, ev);
  retirerMorts(e, ev);
  for (;;) {
    while (!e.resultat && !e.decision && e.file.length > 0) {
      const t = e.file[0];
      if (t.index >= t.effets.length) { e.file.shift(); continue; }
      // « Sa case » reste connue si la source quitte le plateau pendant la capacité (Tombe : « éliminez ce pion, puis
      // invoquez sur sa case… ») : sa position est notée tant qu'elle est en jeu.
      const vivante = e.pions.find((p) => p.uid === t.source);
      if (vivante) t.contexte.position = { x: vivante.x, y: vivante.y, largeur: vivante.largeur };
      const x: Exec = { e, t, ev, k: 0, o: { joueur: t.joueur, source: t.source, modele: t.modele, contexte: t.contexte } };
      try {
        const refs = executer(x, t.effets[t.index]);
        if (refs) {
          t.contexte.precedentes = refs;
          t.contexte.casesPrecedentes = refs.flatMap((r) => casesDeRef(e, r));
          // Un Empereur y est noté « empereur » (Poison : « si la cible était un Empereur »), quelle que soit sa carte.
          t.contexte.modelesPrecedents = refs.flatMap((r) => { const o = pionDe(e, r) ?? batimentDe(e, r); return o ? ['x' in o && o.empereur ? 'empereur' : o.modele] : []; });
        }
        // Coût impayable (rien à sacrifier, à blesser…) : le reste de la capacité n'a pas lieu.
        t.index = t.effets[t.index]?._cout && Array.isArray(refs) && refs.length === 0 ? t.effets.length : t.index + 1;
        t.reponses = [];
        t.engage = true;
      } catch (err) {
        if (err instanceof Suspension) { e.decision = err.decision; break; }
        throw err;
      }
      recalculer(e);
      degatsContinus(e, ev);
      seuilsPv(e, ev);
      signalerDegats(e, ev);
      retirerMorts(e, ev);
    }
    // Pions arrivés en jeu : le piège et les effets de leur case, une fois leurs effets « à son arrivée » résolus.
    if (e.resultat || e.decision || !e.arrivees?.length) break;
    const arrives = e.arrivees.splice(0);
    for (const uidPion of arrives) {
      const p = e.pions.find((q) => q.uid === uidPion);
      if (p && p.pv > 0) entrerCases(e, p, casesDu(p), ev);
    }
    recalculer(e);
    degatsContinus(e, ev);
    seuilsPv(e, ev);
    signalerDegats(e, ev);
    retirerMorts(e, ev);
  }
  if (e.resultat) { e.file = []; e.decision = null; }
  if (!e.arrivees?.length) delete e.arrivees;
  delete e.degatsATraiter;
}

/** Réponse d'un joueur au choix en attente (index d'une option, ou -1 pour refuser un choix facultatif). */
export function repondre(e: Etat, j: IdJoueur, option: number, ev: Evenement[]): void {
  const d = e.decision;
  if (!d) throw new ErreurRegle('Aucun choix en attente.');
  if (j !== d.joueur) throw new ErreurRegle("Ce choix revient à l'autre joueur.");
  const valide = (option === -1 && d.facultatif) || (Number.isInteger(option) && option >= 0 && option < d.options.length);
  if (!valide) throw new ErreurRegle('Option invalide.');
  const t = e.file[0];
  t.reponses.push(option);
  t.engage = true;
  e.decision = null;
  const choisie = option >= 0 ? d.options[option] : null;
  // Une carte de la main choisie n'est montrée qu'à son propriétaire (voir vue.ts).
  ev.push({ type: 'choix', joueur: j, modele: d.modele, option: choisie, ...(d.secret ? { secret: true } : {}), ...(d.source ? { source: d.source } : {}) });
  resoudre(e, ev);
}

interface Demande { consigne: string; options: OptionDecision[]; cartes?: Carte[]; facultatif?: boolean; joueur?: IdJoueur; secret?: boolean; poses?: Decision['poses'] }

/** Pose une question au joueur ; renvoie l'index choisi (ou -1) quand la réponse est connue. Un choix unique est automatique. */
function demander(x: Exec, d: Demande): number {
  if (d.options.length === 1 && !d.facultatif && !d.cartes) return 0;
  const k = x.k++;
  if (k < x.t.reponses.length) return x.t.reponses[k];
  throw new Suspension({
    joueur: d.joueur ?? x.t.joueur, modele: x.t.modele, consigne: d.consigne, options: d.options,
    ...(d.cartes ? { cartes: d.cartes } : {}), facultatif: !!d.facultatif, ...(d.secret ? { secret: true } : {}),
    ...(d.poses?.length ? { poses: d.poses } : {}),
    ...(x.t.source ? { source: x.t.source } : {}),
  });
}

/**
 * Tirage au hasard fait une seule fois par brique : il est gardé parmi les réponses, pour qu'un choix demandé ensuite
 * (qui rejoue la brique depuis le début) ne le refasse pas (Portail de Rasdanar : deck tiré, puis case choisie).
 */
function tirerUneFois(x: Exec, n: number): number {
  const k = x.k++;
  if (k < x.t.reponses.length) return x.t.reponses[k];
  const v = entier(x.e, n);
  x.t.reponses.push(v);
  return v;
}

/** Rien à cibler : un sort ou un actif qui n'a encore rien fait est refusé ; sinon la brique est sans effet. */
function sansCible(x: Exec): Ref[] {
  if (!x.t.engage) throw new ErreurRegle('Aucune cible possible pour cet effet.');
  x.ev.push({ type: 'sans_cible', joueur: x.t.joueur, modele: x.t.modele, ...(x.t.source ? { source: x.t.source } : {}) });
  return [];
}

const optionDeRef = (r: Ref): OptionDecision => ('pion' in r ? { pion: r.pion } : 'batiment' in r ? { batiment: r.batiment } : { case: r.case });

const NOMS_OBJETS: Record<string, string> = {
  pion: 'un pion', empereur: 'un Empereur', faux_empereur: 'un Faux-Empereur', pion_ou_empereur: 'un pion ou un Empereur',
  batiment: 'un bâtiment', batiment_ou_pion_batiment: 'un bâtiment', case: 'une case', jeton: 'un jeton',
};

interface OptionsCibles {
  exclure?: Ref[];
  garder?: (r: Ref) => boolean;
  /** Ciblage par un sort ou un actif : Camouflage protège les pions adverses. */
  cible?: boolean;
}

/** Résout un sélecteur en objets désignés, en demandant au joueur quand il doit choisir. */
function designer(x: Exec, selBrut: unknown, consigne: string, opt: OptionsCibles = {}): Ref[] {
  const { e, t, o } = x;
  const sel = lireSelecteur(selBrut);
  const qui = sel.qui ?? 'choix';
  const objet = sel.objet ?? 'pion';
  const enCases = (refs: Ref[]) => (objet === 'case' ? refs.flatMap((r) => ('case' in r ? [r] : casesDeRef(e, r).map((c) => ({ case: c })))) : refs);
  const existe = (r: Ref) => 'case' in r || !!pionDe(e, r) || !!batimentDe(e, r);
  switch (qui) {
    case 'soi': {
      if (objet === 'case') {
        const entree = t.declencheur === 'entre_sur_case' ? t.contexte.evenement : undefined;
        if (entree && 'case' in entree) return [entree];
        return casesSource(e, o).map((c) => ({ case: c }));
      }
      const s = objetSource(e, o);
      return s ? [('x' in s ? { pion: s.uid } : { batiment: s.uid })] : [];
    }
    // opt.garder s'applique aussi ici : un pion Ancré adverse n'est pas repoussé par « repousse sa cible ».
    case 'evenement': return t.contexte.evenement ? enCases([t.contexte.evenement]).filter(existe).filter(opt.garder ?? (() => true)) : [];
    case 'cible_attaque': return t.contexte.cibleAttaque ? enCases([t.contexte.cibleAttaque]).filter(existe).filter(opt.garder ?? (() => true)) : [];
    case 'cible_precedente':
      if (objet === 'case') return (t.contexte.casesPrecedentes ?? []).map((c) => ({ case: c }));
      return t.contexte.precedentes.filter(existe);
    // Le double du pion source (Leopold De Ponce : le vrai désigne le faux, et le faux le vrai).
    case 'double': {
      const s = objetSource(e, o);
      const d = s && 'x' in s && s.double ? e.pions.find((p) => p.uid === s.double) : undefined;
      return d ? [{ pion: d.uid }] : [];
    }
    default: break;
  }
  let liste: Ref[];
  if (sel.adjacente_a && (sel.adjacente_a.qui ?? 'choix') === 'choix') {
    // « Les cases autour d'un pion adverse » : le joueur choisit d'abord ce pion, puis les objets voisins sont désignés.
    const centres = designer(x, sel.adjacente_a, 'Choisissez autour de quoi').flatMap((r) => casesDeRef(e, r));
    const autour = (c: Case) => !centres.some((z) => memeCase(z, c)) && centres.some((z) => ORTHOGONALES.some(([dx, dy]) => z.x + dx === c.x && z.y + dy === c.y));
    liste = candidats(e, o, { ...sel, adjacente_a: undefined }).filter((r) => casesDeRef(e, r).some(autour));
  } else liste = candidats(e, o, sel);
  if (opt.exclure) liste = liste.filter((r) => !opt.exclure!.some((z) => memeRef(z, r)));
  if (opt.garder) liste = liste.filter(opt.garder);
  if (qui === 'tous') return liste;
  if (qui === 'premier') {
    // Le premier rencontré en partant de la source (Bateau pirate : « le premier pion adverse dans la colonne de ce
    // bâtiment », compté depuis la rangée de bâtiments). Ce n'est pas un ciblage : Camouflage n'en protège pas.
    const s = objetSource(e, o);
    const depart: Case[] = s && 'colonne' in s ? [{ x: s.colonne, y: s.proprietaire === 0 ? -1 : hauteur(e) }] : casesSource(e, o);
    const ecart = (r: Ref) => Math.min(...casesDeRef(e, r).flatMap((c) => depart.map((d) => Math.abs(c.x - d.x) + Math.abs(c.y - d.y))));
    if (!depart.length || !liste.length) return opt.cible === false ? [] : sansCible(x);
    return [liste.reduce((a, r) => (ecart(r) < ecart(a) ? r : a))];
  }
  // Ciel cendré (15/12/2026) : un pion caché au joueur ne peut pas être ciblé par lui, comme avec Camouflage.
  const camoufle = (r: Ref) => { const p = pionDe(e, r); return !!p && p.proprietaire !== t.joueur && (p.motsCles.includes('Camouflage') || cacheA(e, p, t.joueur)); };
  // Un effet qui retire Camouflage peut viser un pion Camouflé (Phare des naufrageurs).
  const retireCamouflage = t.effets.some((z) => z.brique === 'retirer_mot_cle' && z.mot_cle === 'Camouflage');
  // Un tirage au hasard n'est pas un ciblage : Camouflage n'en protège pas (Rosariel - l'enfant maudit).
  if (opt.cible !== false && qui !== 'aleatoire' && !retireCamouflage && (t.declencheur === 'jeu' || t.declencheur === 'actif')) liste = liste.filter((r) => !camoufle(r));
  const nombre = sel.nombre ?? 1;
  if (qui === 'aleatoire') {
    // Personne à tirer : comme pour un choix, un sort ou un actif qui n'a encore rien fait est refusé.
    if (!liste.length) return opt.cible === false ? [] : sansCible(x);
    const tires: Ref[] = [];
    for (let i = 0; i < nombre && liste.length; i++) tires.push(liste.splice(tirerUneFois(x, liste.length), 1)[0]);
    return tires;
  }
  // choix
  if (liste.length === 0) return sansCible(x);
  const choisis: Ref[] = [];
  for (let i = 0; i < nombre; i++) {
    const restants = liste.filter((r) => !choisis.some((c) => memeRef(c, r)));
    if (!restants.length) break;
    const n = demander(x, { consigne: `${consigne} : ${NOMS_OBJETS[objet] ?? 'une cible'}${nombre > 1 ? ` (${i + 1} / ${nombre})` : ''}.`, options: restants.map(optionDeRef) });
    choisis.push(restants[n]);
  }
  return choisis;
}

// ---------------------------------------------------------------- valeurs

function valeur(x: Exec, v: unknown): number {
  if (typeof v === 'number') return v;
  if (v === 'complet') return Infinity;
  // Valeur tirée au hasard entre deux bornes comprises ({"hasard": [1, 2]}), avec le générateur à graine de la partie.
  if (v && typeof v === 'object' && 'hasard' in v) {
    const [min, max] = (v as { hasard: [number, number] }).hasard;
    return min + tirerUneFois(x, Math.max(0, max - min) + 1);
  }
  if (v && typeof v === 'object' && 'compteur' in v) {
    const c = v as { compteur: string; facteur?: number; plus?: number; max?: number };
    let n = compteur(x, c.compteur) * (c.facteur ?? 1) + (c.plus ?? 0);
    if (c.max !== undefined) n = Math.min(n, c.max);
    return n;
  }
  return Number(v) || 0;
}

function compteur(x: Exec, nom: string): number {
  const { e, t, o } = x;
  const j = t.joueur;
  switch (nom) {
    case 'niveau_batiment': { const s = objetSource(e, o); return s && 'niveau' in s && s.niveau ? s.niveau : 1; }
    case 'x_choisi': return t.contexte.x ?? 0;
    // Héra, la Jouissance et la Souffrance : les dégâts réellement subis (déclencheur subit_degats).
    case 'degats_subis': return t.contexte.degatsSubis ?? 0;
    case 'cases_infectees': return e.casesInfectees.length;
    case 'compte_soi': { const soi = objetSource(e, o); return soi && 'x' in soi ? soi.compte ?? 0 : 0; }
    case 'cartes_cimetiere_allie': return e.joueurs[j].cimetiere.length;
    case 'pions_cimetiere_allie': return e.joueurs[j].cimetiere.filter((c) => MODELES.get(c.modele)?.categorie === 'Pion').length;
    // Cauchemar : les pions des deux cimetières (le vôtre et celui de l'adversaire).
    case 'pions_cimetieres': return e.joueurs.reduce((n, q) => n + q.cimetiere.filter((c) => MODELES.get(c.modele)?.categorie === 'Pion').length, 0);
    // Framansia : vos pions en jeu, jetons et pions bâtiments compris, Empereurs exclus.
    case 'pions_allies': return e.pions.filter((p) => p.proprietaire === j && !p.empereur).length;
    case 'batiments_allies': return e.batiments.filter((b) => b.proprietaire === j).length
      + e.pions.filter((p) => p.proprietaire === j && p.types.includes('Pion bâtiment')).length;
    case 'types_faveurs_possedes': return DECKS.filter((d) => e.joueurs[j].faveurs[d] > 0).length;
    case 'cases_retirees': return t.contexte.casesRetirees ?? 0;
    case 'pv_cible': { const p = t.contexte.precedentes.map((r) => pionDe(e, r)).find(Boolean); return p?.pv ?? 0; }
    case 'pv_restants_sacrifie': return t.contexte.pvSacrifie ?? 0;
    // Première épée de Naä Dry : le pion qui a le plus de PV, Empereurs et elle-même exclus (tirage en cas d'égalité).
    case 'max_pv_plateau': return Math.max(0, ...e.pions.filter((p) => !p.empereur && p.uid !== t.source).map((p) => p.pv));
    case 'atk_max_pv_plateau': {
      const autres = e.pions.filter((p) => !p.empereur && p.uid !== t.source);
      const max = Math.max(0, ...autres.map((p) => p.pv));
      // Réponse de Julian : si plusieurs pions ont le plus de PV, celui dont elle prend l'ATK est tiré au hasard.
      const ex = autres.filter((p) => p.pv === max);
      return ex.length ? ex[entier(e, ex.length)].atk : 0;
    }
    default: throw new ErreurRegle(`Compteur inconnu : ${nom}`);
  }
}

function joueursVises(t: Tache, qui: unknown): IdJoueur[] {
  if (qui === 'adversaire') return [adversaire(t.joueur)];
  if (qui === 'tous') return [t.joueur, adversaire(t.joueur)];
  return [t.joueur];
}

// ---------------------------------------------------------------- decks

/**
 * Pile où ce joueur pioche : toujours son propre deck, quel que soit le deck nommé par la carte (« un deck au choix »,
 * « aléatoire », « le deck Héra »), depuis que chaque joueur construit le sien.
 */
export function pileDe(e: Etat, j: IdJoueur, _deck?: Deck): Carte[] {
  return e.construits.piles[j];
}

/**
 * Decks où ce joueur peut piocher ou chercher : son seul deck, nommé par sa divinité, s'il n'est pas vide. Un choix
 * de deck n'a donc qu'une option, prise d'office. Les decks imposés ou interdits par un effet (Éclipse) n'y changent rien.
 */
export function decksNonVides(e: Etat, j: IdJoueur): Deck[] {
  return e.construits.piles[j].length ? [e.construits.divinites[j]] : [];
}

/** Decks dans lesquels un joueur peut piocher (voir decksNonVides). */
export const decksAutorises = decksNonVides;

function choisirDeck(x: Exec, decks: Deck[], consigne: string, joueur?: IdJoueur): Deck | null {
  if (!decks.length) return null;
  return decks[demander(x, { consigne, options: decks.map((deck) => ({ deck })), joueur })];
}

/**
 * Pioche d'effet. Depuis le 16/12/2026 (option voyanceCimetiere), Voyance ne joue qu'à la pioche du tour : une pioche
 * d'effet prend la carte du dessus. Dans les parties d'avant, Voyance (règle de Julian du 12/12/2026) s'applique à chaque carte piochée :
 * le joueur regarde 3 cartes du dessus de son deck (plus 1 par autre source de Voyance), en garde 1, et les autres passent
 * sous le deck. Tous les choix sont demandés sur une copie des decks avant de rien changer : une brique qui attend une
 * réponse est rejouée depuis le début.
 */
function piocherConstruit(x: Exec, joueurs: IdJoueur[], n: number): void {
  const { e, ev, t } = x;
  const choix = new Map<IdJoueur, { k: number; regardees: number }[]>();
  for (const q of joueurs) {
    const voyance = e.options.voyanceCimetiere ? 0 : sourcesVoyanceJoueur(e, q);
    const pile = [...e.construits.piles[q]];
    const tirages: { k: number; regardees: number }[] = [];
    // Main pleine (option mainPleineDetruite) : la carte sera détruite, Voyance ne joue pas.
    const place = e.options.mainPleineDetruite ? tailleMainMaxDe(e, q) - e.joueurs[q].main.length : Infinity;
    for (let i = 0; i < n && pile.length; i++) {
      const dessus = pile.slice(0, 1 + (voyance > 0 && i < place ? voyance + 1 : 0));
      const k = dessus.length > 1
        ? demander(x, { consigne: `Voyance : choisissez la carte à garder${n > 1 ? ` (${i + 1} / ${n})` : ''} ; les autres passent sous votre deck.`, options: dessus.map((carte) => ({ carte })), cartes: dessus, joueur: q })
        : 0;
      tirages.push({ k, regardees: dessus.length });
      pile.splice(k, 1);
      pile.push(...pile.splice(0, dessus.length - 1));
    }
    choix.set(q, tirages);
  }
  for (const q of joueurs) {
    const pile = e.construits.piles[q];
    const deck = e.construits.divinites[q];
    for (const { k, regardees } of choix.get(q) ?? []) {
      const [carte] = pile.splice(k, 1);
      if (!carte) break;
      pile.push(...pile.splice(0, regardees - 1));
      if (!prendreEnMain(e, q, carte, ev)) continue;
      ev.push({ type: 'pioche_effet', joueur: q, deck, carte });
      t.contexte.cartesPiochees = [...(t.contexte.cartesPiochees ?? []), carte.uid];
      apresPioche(e, q, ev);
    }
  }
}

/** Sources de Voyance d'un joueur : comme sourcesVoyance (partie.ts), ses Empereurs comptent pour une seule source. */
function sourcesVoyanceJoueur(e: Etat, j: IdJoueur): number {
  const pions = e.pions.filter((p) => p.proprietaire === j && p.motsCles.includes('Voyance'));
  return pions.filter((p) => !p.empereur).length + (pions.some((p) => p.empereur) ? 1 : 0)
    + e.batiments.filter((b) => b.proprietaire === j && (MODELES.get(b.modele)?.motsCles ?? []).includes('Voyance')).length;
}

/**
 * Fin du tour : les sorts marqués par la brique retour_en_main (Poison qui a visé un Empereur) quittent le cimetière
 * de leur joueur et reviennent dans sa main.
 */
export function retoursEnMain(e: Etat, ev: Evenement[]): void {
  for (const m of e.modificateurs) {
    if (m.effet.genre !== 'retour_en_main' || !('joueur' in m.cible)) continue;
    const uidCarte = m.effet.carte;
    const q = e.joueurs[m.cible.joueur];
    const i = q.cimetiere.findIndex((c) => c.uid === uidCarte);
    if (i < 0) continue;
    const [carte] = q.cimetiere.splice(i, 1);
    if (prendreEnMain(e, m.cible.joueur, carte, ev, 'reprise')) ev.push({ type: 'carte_reprise', joueur: m.cible.joueur, carte });
  }
  e.modificateurs = e.modificateurs.filter((m) => m.effet.genre !== 'retour_en_main');
}

/** Déclencheur « son propriétaire pioche une carte ». */
export function apresPioche(e: Etat, j: IdJoueur, ev: Evenement[]): void {
  for (const o of [...e.pions, ...e.batiments]) if (o.proprietaire === j) declencher(e, o, 'pioche', ev);
}

// ---------------------------------------------------------------- coûts

export interface Cout { dollars: number; faveurs: Partial<Record<Deck, number>> }

/** Coût brut d'une carte ; x est la valeur choisie pour un coût « X ». */
export function coutDe(m: Modele, x?: number): Cout {
  const faveurs: Partial<Record<Deck, number>> = {};
  for (const [deck, v] of Object.entries(m.coutFaveurs) as [Deck, number | 'X'][]) {
    if (v === 'X') {
      if (x === undefined || !Number.isInteger(x) || x < 0) throw new ErreurRegle('Choisissez la valeur de X.');
      faveurs[deck] = x;
    } else faveurs[deck] = v;
  }
  return { dollars: m.coutDollars, faveurs };
}

/** Réductions et hausses de coût en vigueur pour une carte de la main d'un joueur. */
function reductionsPour(e: Etat, j: IdJoueur, carte: Carte) {
  const m = MODELES.get(carte.modele);
  return e.modificateurs.filter((mod) => {
    if (!('joueur' in mod.cible) || mod.cible.joueur !== j || mod.effet.genre !== 'reduction') return false;
    const f = mod.effet;
    if (f.carte && f.carte !== carte.uid) return false;
    if (f.deck && m?.deck !== f.deck) return false;
    return true;
  });
}

/**
 * Modifications de coût permanentes (en faveurs) : capacité « en_main » de la carte (« coûte 1 faveur de moins
 * pour chaque… ») et auras modifier_cout des pions et bâtiments en jeu. Avec cartes = {deck}, l'aura vise les cartes
 * qui coûtent au moins une faveur de ce deck, et réduit ces faveurs-là.
 */
function reductionsPermanentes(e: Etat, j: IdJoueur, m: Modele, cout: Cout): { valeur: number; deck?: Deck; dollars?: boolean; gratuit?: boolean }[] {
  const resultat: { valeur: number; deck?: Deck; dollars?: boolean; gratuit?: boolean }[] = [];
  const evaluer = (v: unknown, joueur: IdJoueur, source: string | null) => {
    const t = { joueur, modele: m.id, source, effets: [], index: 0, reponses: [], contexte: { precedentes: [] }, engage: true, declencheur: 'aura' } as Tache;
    return valeur({ e, t, ev: [], k: 0, o: { joueur, source, modele: m.id, contexte: t.contexte } }, v);
  };
  for (const cap of m.capacites) {
    if (cap.declencheur !== 'en_main') continue;
    // Sangsue Géante : « coûte 0 si un de vos Empereurs a subi des dégâts ce tour ». Note de Julian du 16/12/2026 (« on
    // doit pouvoir la jouer même au tour 1 si on a reçu des dégâts ») : ce tour ou le tour adverse qui vient de finir.
    if (cap.condition?.empereur_blesse_ce_tour && !empereurBlesseRecemment(e, j)) continue;
    for (const b of cap.effets) {
      if (b.brique !== 'modifier_cout' || b.cartes !== 'cette_carte') continue;
      resultat.push(b.valeur === 'gratuit' ? { valeur: 0, gratuit: true } : { valeur: evaluer(b.valeur, j, null) });
    }
  }
  for (const a of auras(e, 'modifier_cout')) {
    const b = a.b;
    const vise = b.joueur === 'adversaire' ? a.porteur.proprietaire !== j : a.porteur.proprietaire === j;
    if (!vise || b.valeur === 'gratuit') continue;
    const v = evaluer(b.valeur, a.porteur.proprietaire, a.porteur.uid);
    // Percepteur de la dîme : « coûtent 1 $ de plus » (monnaie dollars).
    if (b.monnaie === 'dollars') { if (b.cartes === 'toutes' || b.cartes === 'main') resultat.push({ valeur: v, dollars: true }); continue; }
    // Erik De Fontaine (16/12/2026) : « coûtent 1 faveur de plus » : seulement les cartes qui coûtent des faveurs,
    // sur la première divinité de leur coût ; une carte payée seulement en PO ne coûte rien de plus.
    if (b.monnaie === 'faveurs' && (b.cartes === 'toutes' || b.cartes === 'main')) {
      const deck = (Object.keys(cout.faveurs) as Deck[]).find((d) => (cout.faveurs[d] ?? 0) > 0);
      if (deck) resultat.push({ valeur: v, deck });
      continue;
    }
    if (b.cartes && typeof b.cartes === 'object' && 'deck' in b.cartes) {
      const deck = (b.cartes as { deck: Deck }).deck;
      if ((cout.faveurs[deck] ?? 0) > 0) resultat.push({ valeur: v, deck });
    } else if (b.cartes === 'toutes' || b.cartes === 'main') resultat.push({ valeur: v });
  }
  return resultat;
}

/**
 * Un des Empereurs du joueur a subi des dégâts depuis la fin de son tour précédent (pendant le tour adverse ou le sien) ;
 * sans l'option empereurBlesseManche (parties d'avant), seulement pendant le tour en cours.
 */
export function empereurBlesseRecemment(e: Etat, j: IdJoueur): boolean {
  const t = e.joueurs[j].empereurBlesseTour;
  if (t === undefined) return false;
  return e.options.empereurBlesseManche ? t >= e.tour - 1 : t === e.tour;
}

/** Coût réel d'une carte de la main, réductions comprises. */
export function coutCarte(e: Etat, j: IdJoueur, carte: Carte, x?: number): Cout {
  const m = MODELES.get(carte.modele)!;
  const cout = coutDe(m, x);
  // Réductions permanentes : la carte elle-même en main (Saa'vie) et les auras en jeu (Trône de Khim Tay).
  for (const r of reductionsPermanentes(e, j, m, cout)) {
    if (r.gratuit) { cout.dollars = 0; for (const d of Object.keys(cout.faveurs) as Deck[]) cout.faveurs[d] = 0; }
    else if (r.dollars) cout.dollars = Math.max(0, cout.dollars + r.valeur);
    else if (r.deck) cout.faveurs[r.deck] = Math.max(0, (cout.faveurs[r.deck] ?? 0) + r.valeur);
    else if (r.valeur > 0) {
      const deck = (Object.keys(cout.faveurs) as Deck[])[0];
      if (deck) cout.faveurs[deck] = (cout.faveurs[deck] ?? 0) + r.valeur; else cout.dollars += r.valeur;
    } else {
      for (let reste = -r.valeur; reste > 0; reste--) {
        const [deck, n] = (Object.entries(cout.faveurs) as [Deck, number][]).sort((a, b) => b[1] - a[1])[0] ?? [];
        if (!deck || !n) break;
        cout.faveurs[deck] = n - 1;
      }
    }
  }
  for (const mod of reductionsPour(e, j, carte)) {
    const f = mod.effet as Extract<typeof mod.effet, { genre: 'reduction' }>;
    if (f.valeur === 'gratuit') {
      cout.faveurs = {};
      if (f.monnaie === 'toutes') cout.dollars = 0;
      continue;
    }
    // Hausse ou baisse en dollars seulement (Inflation : « coûtent 2 $ de plus »).
    if (f.monnaie === 'dollars') { cout.dollars = Math.max(0, cout.dollars + f.valeur); continue; }
    if (f.valeur < 0) {
      let reste = -f.valeur;
      while (reste > 0) {
        const [deck, n] = (Object.entries(cout.faveurs) as [Deck, number][]).sort((a, b) => b[1] - a[1])[0] ?? [];
        if (!deck || !n) break;
        cout.faveurs[deck] = n - 1;
        reste -= 1;
      }
      if (f.monnaie === 'toutes') cout.dollars = Math.max(0, cout.dollars - reste);
    } else if (f.valeur > 0) {
      // Hausse en faveurs : sur la première faveur du coût, ou sur le deck de la carte si elle n'en coûte aucune.
      const deck = (Object.keys(cout.faveurs) as Deck[])[0] ?? (DECKS.includes(m.deck as Deck) ? m.deck as Deck : undefined);
      if (deck && f.monnaie !== 'toutes') cout.faveurs[deck] = (cout.faveurs[deck] ?? 0) + f.valeur;
      else cout.dollars += f.valeur;
    }
  }
  return cout;
}

/** Une carte jouée consomme les réductions qui la visaient et celles de « la prochaine carte ». */
export function consommerReductions(e: Etat, j: IdJoueur, carte: Carte): void {
  e.modificateurs = e.modificateurs.filter((mod) => !('joueur' in mod.cible && mod.cible.joueur === j && mod.effet.genre === 'reduction'
    && (mod.effet.carte === carte.uid || mod.effet.prochaine)));
}

/**
 * Coût en ressources d'un actif (ou d'une capacité payante) : PO et faveurs. Un actif de bâtiment peut coûter moins
 * cher selon le niveau (dollars_par_niveau, Marché : « payez 5 / 4 / 2 PO »).
 */
export function coutCapacite(cap: Capacite, o?: { niveau?: number } | null): Cout {
  const parNiveau = cap.cout?.dollars_par_niveau;
  const niveau = Math.max(1, Math.min(3, o?.niveau ?? 1));
  const dollars = parNiveau?.length ? parNiveau[Math.min(niveau, parNiveau.length) - 1] : cap.cout?.dollars ?? 0;
  return { dollars, faveurs: { ...(cap.cout?.faveurs ?? {}) } };
}

/** L'actif ou la capacité a-t-il un coût en PO ou en faveurs ? */
export const aUnCoutRessources = (cap: Capacite): boolean => !!(cap.cout?.dollars || cap.cout?.faveurs || cap.cout?.dollars_par_niveau?.length);

export function peutPayer(e: Etat, j: IdJoueur, cout: Cout): boolean {
  const r = e.joueurs[j];
  return r.dollars >= cout.dollars && (Object.entries(cout.faveurs) as [Deck, number][]).every(([d, n]) => r.faveurs[d] >= n);
}

export function payer(e: Etat, j: IdJoueur, cout: Cout): void {
  if (!peutPayer(e, j, cout)) throw new ErreurRegle('Ressources insuffisantes.');
  const r = e.joueurs[j];
  r.dollars -= cout.dollars;
  for (const [d, n] of Object.entries(cout.faveurs) as [Deck, number][]) r.faveurs[d] -= n;
}

// ---------------------------------------------------------------- morts

/** Retire les pions et bâtiments à 0 PV ou moins, lance leurs déclencheurs et décide de la fin de partie. */
export function retirerMorts(e: Etat, ev: Evenement[]): void {
  // Leopold De Ponce (réponse de Julian du 12/12/2026) : si le vrai meurt ou quitte le plateau, le faux disparaît
  // avec lui ; le vrai survit à son faux et n'a alors plus de double.
  for (const p of e.pions) {
    if (!p.double || p.pv <= 0) continue;
    const d = e.pions.find((q) => q.uid === p.double);
    if (d && d.pv > 0) continue;
    if (p.leurre) p.pv = 0; else p.double = null;
  }
  const pionsMorts = e.pions.filter((p) => p.pv <= 0);
  const batimentsMorts = e.batiments.filter((b) => b.pv <= 0);
  if (!pionsMorts.length && !batimentsMorts.length) return;
  const empereursTombes = new Set<IdJoueur>();
  e.pions = e.pions.filter((p) => p.pv > 0);
  e.batiments = e.batiments.filter((b) => b.pv > 0);
  for (const tour of pionsMorts) {
    const passager = tour.passager;
    if (!passager) continue;
    tour.passager = null;
    passager.x = tour.x; passager.y = tour.y;
    e.pions.push(passager);
    ev.push({ type: 'abri', pion: passager.uid, tour: tour.uid, entre: false });
  }
  // Capacités relevées avant de retirer les effets des disparus : un passif copié (Servitrice) agit aussi à la mort.
  const capacitesMortes = new Map(pionsMorts.map((p) => [p.uid, capacitesDe(e, p)]));
  const disparus = new Set([...pionsMorts, ...batimentsMorts].map((o) => o.uid));
  e.modificateurs = e.modificateurs.filter((m) => !(('pion' in m.cible && disparus.has(m.cible.pion)) || ('batiment' in m.cible && disparus.has(m.cible.batiment))));

  const tueur = (uid: string | null) => (uid ? e.pions.find((p) => p.uid === uid) ?? pionsMorts.find((p) => p.uid === uid) : undefined);
  for (const p of pionsMorts) {
    ev.push({ type: 'elimination', victime: p.uid, modele: p.modele, proprietaire: p.proprietaire, ...(p.ressuscite && p.carte ? { exil: true } : {}) });
    // « Ressuscitez » : un pion ramené ainsi ne retourne pas au cimetière, il est exilé (retiré de la partie).
    if (p.carte && !p.ressuscite) e.joueurs[p.proprietaire].cimetiere.push(p.carte);
    if (p.empereur === 'vrai') empereursTombes.add(p.proprietaire);
    if (p.empereur === 'faux') e.joueurs[p.proprietaire].fauxEmpereurElimine = true;
    const position = { x: p.x, y: p.y, largeur: p.largeur };
    const info: InfoDeclenchement = { objet: 'pion', case: { x: p.x, y: p.y }, contexte: { position, evenement: { pion: p.uid } }, nature: p.empereur };
    if (!p.silence) {
      for (const cap of (capacitesMortes.get(p.uid) ?? [])) {
        if (cap.declencheur !== 'mort') continue;
        // Ce que le pion emporte : sa carte (Revenant) et les cases qu'il a comptées à son arrivée (Lisvall'ba).
        const contexte = { position, ...(p.carte ? { carteMorte: p.carte.uid } : {}), ...(p.cumuls.casesRetirees !== undefined ? { casesRetirees: p.cumuls.casesRetirees } : {}) };
        lancer(e, { joueur: p.proprietaire, modele: p.modele, source: p.uid, capacite: cap, declencheur: 'mort', contexte }, ev);
      }
    }
    const k = tueur(p.blessePar);
    if (k && k.uid !== p.uid) lancerElimine(e, k, 'pion', p, ev);
    declencherAllies(e, p.proprietaire, p.uid, 'allie_meurt', ev, info);
    for (const q of e.pions) declencher(e, q, 'pion_meurt', ev, info);
    // « Chaque fois qu'un pion est sacrifié » (Tribut interdite) : un pion mis à mort par « sacrifier », par le joueur
    // du pion qui réagit (réponse de Julian du 16/12/2026 : seulement vos sacrifices) ; pas un Empereur.
    if (p.sacrifiePar !== undefined && !p.empereur) for (const q of e.pions) if (q.proprietaire === p.sacrifiePar) declencher(e, q, 'pion_sacrifie', ev, info);
  }
  for (const b of batimentsMorts) {
    ev.push({ type: 'elimination', victime: b.uid, modele: b.modele, proprietaire: b.proprietaire, batiment: true });
    e.joueurs[b.proprietaire].cimetiere.push(b.carte);
    const k = tueur(b.blessePar);
    if (k) lancerElimine(e, k, 'batiment', b, ev);
  }

  if (empereursTombes.size > 0 && !e.resultat) {
    if (empereursTombes.size === 2) {
      e.resultat = e.options.doubleMortEmpereurs === 'nul'
        ? { vainqueur: null, raison: 'Les deux vrais Empereurs sont tombés en même temps : partie nulle.' }
        : { vainqueur: e.joueurActif, raison: 'Les deux vrais Empereurs sont tombés en même temps : le joueur actif gagne.' };
    } else {
      e.resultat = { vainqueur: adversaire([...empereursTombes][0]), raison: 'Le vrai Empereur adverse est éliminé.' };
    }
    e.phase = 'terminee';
    ev.push({ type: 'fin_partie', resultat: e.resultat });
  }
}

function lancerElimine(e: Etat, k: Pion, objet: 'pion' | 'batiment', victime: Pion | Batiment, ev: Evenement[]): void {
  if (k.silence) return;
  const vivant = e.pions.includes(k);
  for (const cap of (vivant ? capacitesDe(e, k) : (MODELES.get(k.modele)?.capacites ?? []))) {
    if (cap.declencheur !== 'elimine' || !conditionRemplie(e, cap.condition, { objet })) continue;
    lancer(e, {
      joueur: k.proprietaire, modele: k.modele, source: k.uid, capacite: cap, declencheur: 'elimine',
      contexte: {
        evenement: objet === 'pion' ? { pion: victime.uid } : { batiment: victime.uid }, ...(vivant ? {} : { position: { x: k.x, y: k.y, largeur: k.largeur } }),
        // « Sa case » (Archiviste chrono) : la case de la victime, déjà retirée du plateau.
        ...('x' in victime ? { casesPrecedentes: casesDu(victime) } : {}),
      },
    }, ev);
  }
}

// ---------------------------------------------------------------- entrer sur une case

/**
 * Un pion entre sur des cases (déplacement, poussée, échange) : cases infectées, pièges, déclencheurs
 * « quand il entre sur une case ».
 */
export function entrerCases(e: Etat, p: Pion, cases: Case[], ev: Evenement[]): void {
  // Infection croissante : entrer sur une case remet à zéro le compte des tours passés sur une case infectée.
  if (cases.length) delete p.toursInfecte;
  for (const c of cases) {
    if (p.pv <= 0) return;
    // Réponse de Julian (G2) : « perd 1 PV » est une instance de dégâts ordinaire (Bouclier et Blindé s'appliquent).
    const infectee = e.casesInfectees.some((i) => memeCase(i, c));
    if (infectee && !p.types.includes('Corrompu') && !immunise(e, p, 'infection')) {
      ev.push(infligerInstance(e, { victime: p, montant: valeurEffet('case-infectee', 'degats', 1) + bonusInfectionContre(e, p), source: 'infection', raison: 'infection' }));
    }
    // « Chaque fois qu'un pion adverse entre sur une case infectée » (Vasile Davorin, 19/12/2026) : Corrompu compris.
    if (infectee) {
      for (const o of [...e.pions, ...e.batiments]) {
        if (o.proprietaire !== p.proprietaire && o.pv > 0) declencher(e, o, 'adverse_entre_case_infectee', ev, { contexte: { evenement: { pion: p.uid, case: { ...c } } } });
      }
    }
    // Case fleurie (15/12/2026) : le pion qui y entre se soigne.
    if ((e.casesFleuries ?? []).some((f) => memeCase(f, c))) soignerObjet(e, p, valeurEffet('case-fleurie', 'soin', 1), ev);
    const piege = e.pieges.find((x) => x.x === c.x && x.y === c.y);
    if (piege) {
      e.pieges = e.pieges.filter((x) => x !== piege);
      const def = definitionPiege(piege.type);
      const bonus = auras(e, 'bonus_pieges').filter((a) => a.porteur.proprietaire === piege.proprietaire).reduce((s, a) => s + Number(a.b.valeur ?? 0), 0);
      ev.push({ type: 'piege_declenche', piege: piege.uid, type_piege: piege.type, pion: p.uid, case: { ...c } });
      ev.push(infligerInstance(e, { victime: p, montant: def.degats + bonus, source: piege.uid, raison: 'piege' }));
      if (def.infecter) infecterCases(e, [c], ev, p);
      const info = { piege: { type: piege.type, proprietaire: piege.proprietaire, pion: p.proprietaire }, contexte: { evenement: { pion: p.uid } } };
      for (const o of [...e.pions, ...e.batiments]) declencher(e, o, 'piege_declenche', ev, info);
    }
    // Entré ce tour-ci sur une case infectée (le piège Baril compris) : pas de dégâts de la case à la fin du tour (20/12/2026).
    if (e.options.infectionEpargneTourEntree && e.casesInfectees.some((i) => memeCase(i, c))) p.entreInfecteeTour = e.tour;
    // L'événement est la case où il entre : « sa case » désigne celle-ci, pas sa case d'arrivée (Porteur d'Hépo).
    declencher(e, p, 'entre_sur_case', ev, { case: c, contexte: { evenement: { case: { ...c } } } });
  }
}

/** Cases sur lesquelles un pion entre en allant de sa position d'avant à sa position d'arrivée (ligne droite). */
export function casesTraversees(e: Etat, p: Pion, de: Case, saut: boolean): Case[] {
  const arrivee = casesDu(p);
  if (saut || !e.options.entreeParCaseTraversee) return arrivee.filter((c) => !casesDu({ ...de, largeur: p.largeur }).some((d) => memeCase(c, d)));
  const dx = Math.sign(p.x - de.x), dy = Math.sign(p.y - de.y);
  const etapes = Math.max(Math.abs(p.x - de.x), Math.abs(p.y - de.y));
  const resultat: Case[] = [];
  let avant = casesDu({ ...de, largeur: p.largeur });
  for (let i = 1; i <= etapes; i++) {
    const ici = casesDu({ x: de.x + dx * i, y: de.y + dy * i, largeur: p.largeur });
    for (const c of ici) if (!avant.some((a) => memeCase(a, c))) resultat.push(c);
    avant = ici;
  }
  return resultat;
}

/** Case qu'on ne peut pas infecter : une zone de déploiement, sauf depuis la règle du 13/12/2026 (option infectionZonesDeploiement). */
const nonInfectable = (e: Etat, c: Case) => !e.options.infectionZonesDeploiement && dansUneZoneDeploiement(e, c.y);
/** Case où l'on ne peut pas poser de piège : une zone de déploiement, sauf depuis la règle du 13/12/2026 (option piegesZonesDeploiement). */
const sansPiege = (e: Etat, c: Case) => !e.options.piegesZonesDeploiement && dansUneZoneDeploiement(e, c.y);

/**
 * Case occupée qu'un effet ne peut pas infecter (option infectionCasesLibres, 16/12/2026) : un pion s'y trouve, autre que
 * « sauf » (le pion dont l'effet infecte sa propre case : Hastur, la victime du piège Baril).
 */
const occupeeNonInfectable = (e: Etat, c: Case, sauf?: Pion | null) => {
  if (!e.options.infectionCasesLibres) return false;
  const p = pionEn(e, c.x, c.y);
  return !!p && p !== sauf;
};

/** Les effets de case qu'une case ne cumule pas (option effetCaseUnique). */
export type EffetCase = 'infectee' | 'fleurie' | 'cendree' | 'detruite';

/**
 * Un seul effet par case (demande de Julian du 19/12/2026 : « toutes les altérations ou effets de case prennent le pas
 * et enlèvent le dernier effet de la case ; les cases fleuries enlèvent infectées par exemple, sauf les bombes, qui sont
 * cachées ») : avant de poser l'effet « garde » sur ces cases, retire les autres. Une case détruite le reste (elle ne
 * reçoit plus d'autre effet, detruiteFixe) ; les pièges, cachés, ne sont jamais touchés. Sans l'option (parties d'avant), rien n'est retiré.
 */
export function remplacerEffetsCase(e: Etat, cases: Case[], garde: EffetCase, ev: Evenement[]): void {
  if (!e.options.effetCaseUnique || !cases.length) return;
  const visee = (c: Case) => cases.some((d) => memeCase(c, d));
  if (garde !== 'infectee') {
    const retirees = e.casesInfectees.filter(visee);
    if (retirees.length) {
      e.casesInfectees = e.casesInfectees.filter((c) => !visee(c));
      ev.push({ type: 'desinfection', cases: retirees.map((c) => ({ x: c.x, y: c.y })) });
    }
  }
  if (garde !== 'fleurie' && e.casesFleuries?.some(visee)) e.casesFleuries = e.casesFleuries.filter((c) => !visee(c));
  if (garde !== 'cendree') {
    const retirees = (e.casesCendrees ?? []).filter(visee);
    if (retirees.length) {
      e.casesCendrees = e.casesCendrees!.filter((c) => !visee(c));
      for (const q of [0, 1] as IdJoueur[]) {
        const du = retirees.filter((z) => z.joueur === q).map((z) => ({ x: z.x, y: z.y }));
        if (du.length) ev.push({ type: 'cendre', joueur: q, cases: du, dissipe: true });
      }
    }
  }
}

/**
 * Une case détruite reste détruite (réponse de Julian du 19/12/2026) : avec un seul effet par case, on ne peut plus
 * l'infecter, la fleurir ni la cendrer (rien ne lui retire sa destruction).
 */
const detruiteFixe = (e: Etat, c: Case) => !!e.options.effetCaseUnique && estDetruite(e, c.x, c.y);

function infecterCases(e: Etat, cases: Case[], ev: Evenement[], sauf?: Pion | null): Case[] {
  const nouvelles = cases.filter((c) => !detruiteFixe(e, c) && !nonInfectable(e, c) && !occupeeNonInfectable(e, c, sauf) && !e.casesInfectees.some((i) => memeCase(i, c)));
  if (!nouvelles.length) return [];
  remplacerEffetsCase(e, nouvelles, 'infectee', ev);
  e.casesInfectees.push(...nouvelles.map((c) => ({ ...c })));
  ev.push({ type: 'infection', cases: nouvelles.map((c) => ({ ...c })) });
  return nouvelles;
}

// ---------------------------------------------------------------- déplacements forcés

const libre = (e: Etat, p: Pion, x: number, y: number) => casesDu({ x, y, largeur: p.largeur })
  .every((c) => dansPlateau(e, c.x, c.y) && !estDetruite(e, c.x, c.y) && (!pionEn(e, c.x, c.y) || pionEn(e, c.x, c.y) === p));

/**
 * Pousse un pion pas à pas dans une direction ; s'arrête devant un obstacle (bord, case détruite, pion). Renvoie le
 * nombre de cases parcourues et les pions qui l'ont arrêté, ou null s'il est immunisé (il n'est alors pas poussé).
 */
function pousser(e: Etat, p: Pion, dx: number, dy: number, cases: number, ev: Evenement[]): { parcourues: number; bloqueurs: Pion[] } | null {
  const de = { x: p.x, y: p.y };
  let n = 0;
  if (immunise(e, p, 'deplacement')) return null;
  while (n < cases && libre(e, p, p.x + dx, p.y + dy)) { p.x += dx; p.y += dy; n++; }
  const bloqueurs: Pion[] = [];
  if (n < cases) {
    for (const c of casesDu({ x: p.x + dx, y: p.y + dy, largeur: p.largeur })) {
      const q = dansPlateau(e, c.x, c.y) ? pionEn(e, c.x, c.y) : undefined;
      if (q && q !== p && !bloqueurs.includes(q)) bloqueurs.push(q);
    }
  }
  if (n > 0) apresDeplacementForce(e, p, de, ev);
  return { parcourues: n, bloqueurs };
}

/**
 * Poussée bloquée (option degatsPoussee, demande de Julian du 14/12/2026) : le pion qui n'a pas parcouru toutes ses
 * cases subit des dégâts par case manquante ; le pion qui l'a arrêté en subit autant moins `reductionDerriere`.
 * Une carte qui fixe ses propres dégâts par case (degats_par_case_bloquee) les remplace.
 */
function degatsPousseeBloquee(e: Etat, p: Pion, manquantes: number, bloqueurs: Pion[], parCaseCarte: number | null, source: string, ev: Evenement[]): void {
  const regle = e.options.degatsPoussee;
  if (manquantes <= 0 || (!regle && parCaseCarte === null)) return;
  const parCase = parCaseCarte ?? regle!.parCase;
  const montant = manquantes * parCase;
  // Gouffre de la mer (aura degats_poussee_contre) : le pion poussé contre lui subit ses dégâts à la place.
  const gouffre = Math.max(0, ...auras(e, 'degats_poussee_contre').filter((a) => bloqueurs.includes(a.porteur as Pion)).map((a) => Number(a.b.valeur) || 0));
  if (gouffre > 0) ev.push(infligerInstance(e, { victime: p, montant: gouffre, source, raison: 'poussee' }));
  else if (montant > 0) ev.push(infligerInstance(e, { victime: p, montant, source, raison: 'poussee' }));
  if (!regle) return;
  const derriere = montant - regle.reductionDerriere;
  if (derriere <= 0) return;
  for (const q of bloqueurs) if (e.pions.includes(q)) ev.push(infligerInstance(e, { victime: q, montant: derriere, source, raison: 'poussee' }));
}

function apresDeplacementForce(e: Etat, p: Pion, de: Case, ev: Evenement[], saut = false): void {
  ev.push({ type: 'deplacement_force', pion: p.uid, de, vers: { x: p.x, y: p.y } });
  entrerCases(e, p, casesTraversees(e, p, de, saut), ev);
  declencher(e, p, 'deplace_par_effet', ev);
  declencher(e, p, 'apres_deplacement', ev);
  signalerDeplacementEmpereur(e, p, ev);
}

/** Un pion qu'un effet adverse ne peut pas déplacer (Ancré). */
const deplacable = (e: Etat, j: IdJoueur) => (r: Ref) => {
  const p = pionDe(e, r);
  return !!p && (p.proprietaire === j || !p.motsCles.includes('Ancré')) && !immunise(e, p, 'deplacement');
};

// ---------------------------------------------------------------- emplacements

const BRIQUES_D_INVOCATION = new Set(['invoquer', 'invoquer_du_cimetiere', 'jouer_gratuitement', 'invoquer_double']);

/** Colonisation (19/12/2026) : ce tour, le joueur pose et invoque ses pions sur n'importe quelle case libre. */
export const poseLibre = (e: Etat, j: IdJoueur) =>
  e.modificateurs.some((m) => m.effet.genre === 'pose_libre' && 'joueur' in m.cible && m.cible.joueur === j);

/** Dégâts de plus des cases infectées contre ce pion (Umsurg - la Contagion : bonus de son adversaire). */
/**
 * Dégâts de plus des cases infectées contre le pion p : ceux qu'a gagnés l'adversaire (brique bonus_infection jouée,
 * parties d'avant le 19/12/2026) et l'aura bonus_infection de ses pions en jeu (Umsurg - la Contagion, passif depuis le
 * 19/12/2026 ; deux Umsurg se cumulent).
 */
export const bonusInfectionContre = (e: Etat, p: Pion) => (e.joueurs[(1 - p.proprietaire) as IdJoueur]?.bonusInfection ?? 0)
  + auras(e, 'bonus_infection').filter((a) => a.porteur.proprietaire !== p.proprietaire).reduce((n, a) => n + (typeof a.b.valeur === 'number' ? a.b.valeur : 1), 0);

function casesEmplacement(x: Exec, ou: unknown): Case[] {
  const { e, t, o } = x;
  if (ou && typeof ou === 'object') return candidats(e, o, { objet: 'case', ...(ou as object) }).flatMap((r) => casesDeRef(e, r));
  const toutes = toutesLesCases(e);
  const voisines = (base: Case[], dirs: readonly (readonly [number, number])[]) => toutes.filter((c) => !base.some((b) => memeCase(b, c))
    && base.some((b) => dirs.some(([dx, dy]) => b.x + dx === c.x && b.y + dy === c.y)));
  // Colonisation (19/12/2026) : ce tour, le joueur invoque ses pions et ses pions bâtiments sur toute case du plateau.
  // Seulement pour invoquer (pas pour une téléportation vers la zone de déploiement).
  if (((ou ?? 'zone_deploiement') === 'zone_deploiement' || ou === 'premieres_rangees') && BRIQUES_D_INVOCATION.has(String(t.effets[t.index]?.brique))) {
    if (poseLibre(e, t.joueur)) return toutes;
  }
  switch (ou ?? 'zone_deploiement') {
    case 'zone_deploiement': return toutes.filter((c) => dansZoneDeploiement(e, t.joueur, c.y));
    // Là où se posent les pions bâtiments : les N premières rangées du camp (option rangeesPionsBatiments).
    case 'premieres_rangees': {
      const n = e.options.rangeesPionsBatiments ?? e.options.rangeesDeploiement;
      return toutes.filter((c) => (t.joueur === 0 ? c.y < n : c.y >= hauteur(e) - n));
    }
    case 'hors_deploiement': return toutes.filter((c) => !dansUneZoneDeploiement(e, c.y));
    case 'plateau': return toutes;
    case 'colonne_batiment': { const col = colonneSource(e, o); return toutes.filter((c) => c.x === col); }
    case 'case_de_soi': return casesSource(e, o);
    case 'case_de_la_cible': return t.contexte.casesPrecedentes ?? (t.contexte.cibleAttaque ? casesDeRef(e, t.contexte.cibleAttaque) : []);
    // Filia Arfirus (réponse de Julian du 17/12/2026) : la case qu'occupait la cible (cible précédente) au début du
    // dernier tour de son joueur. Un pion arrivé depuis n'en a pas.
    case 'case_debut_tour_cible': {
      const p = t.contexte.precedentes.map((r) => pionDe(e, r)).find(Boolean);
      return p?.caseDebutTour ? [{ ...p.caseDebutTour }] : [];
    }
    case 'case_au_debut_du_tour': { const s = objetSource(e, o); return s && 'x' in s && s.caseDebutTour ? [{ ...s.caseDebutTour }] : []; }
    case 'adjacent_soi': return voisines(casesSource(e, o), ORTHOGONALES);
    case 'adjacente_a_pion_adverse': return voisines(e.pions.filter((p) => p.proprietaire !== t.joueur).flatMap((p) => casesDu(p)), ORTHOGONALES);
    case 'rangee_3': return toutes.filter((c) => c.y === rangeeAbsolue(e, t.joueur, 3));
    case 'moitie_alliee': return toutes.filter((c) => dansMoitie(e, t.joueur, c.y));
    case 'cases_infectees': return e.casesInfectees.map((c) => ({ ...c }));
    // Le pirate aux fleurs : la case symétrique de la source par rapport au pion qu'elle vient d'attaquer (juste
    // derrière lui, dans le prolongement) ; la case que ce pion occupait au moment du coup sert s'il en est mort.
    case 'oppose_a_la_cible': {
      const soi = casesSource(e, o);
      const but = t.contexte.casesCibleAttaque?.length ? t.contexte.casesCibleAttaque : (t.contexte.cibleAttaque ? casesDeRef(e, t.contexte.cibleAttaque) : []);
      if (soi.length !== 1 || !but.length) return [];
      const s = soi[0];
      const c = but.reduce((a, z) => (Math.abs(z.x - s.x) + Math.abs(z.y - s.y) < Math.abs(a.x - s.x) + Math.abs(a.y - s.y) ? z : a));
      return [{ x: 2 * c.x - s.x, y: 2 * c.y - s.y }];
    }
    default: return [];
  }
}

const caseLibre = (e: Etat, c: Case) => dansPlateau(e, c.x, c.y) && !pionEn(e, c.x, c.y) && !estDetruite(e, c.x, c.y);

/** Choisit des cases distinctes parmi une liste. */
/**
 * `modele` : ce qui sera posé sur les cases choisies (carte, jeton, ou « piege »). Les cases déjà choisies ne sont pas
 * encore sur le plateau (la brique est rejouée à chaque réponse) : elles accompagnent la question suivante (`poses`),
 * pour que l'interface les montre.
 */
function choisirCases(x: Exec, cases: Case[], nombre: number, consigne: string, modele?: string, deja: NonNullable<Decision['poses']> = []): Case[] {
  const choisies: Case[] = [];
  for (let i = 0; i < nombre; i++) {
    const restantes = cases.filter((c) => !choisies.some((d) => memeCase(c, d)));
    if (!restantes.length) break;
    const poses = modele ? [...deja, ...choisies.map((c) => ({ case: c, modele }))] : deja;
    choisies.push(restantes[demander(x, { consigne: `${consigne}${nombre > 1 ? ` (${i + 1} / ${nombre})` : ''}.`, options: restantes.map((c) => ({ case: c })), poses })]);
  }
  return choisies;
}

/** Comme choisirCases, pour un jeton de plusieurs cases : chaque case proposée doit encore pouvoir le recevoir en entier. */
function choisirCasesLarges(x: Exec, cases: Case[], nombre: number, tient: (c: Case, prises: Case[]) => boolean, consigne: string, modele: string): Case[] {
  const choisies: Case[] = [];
  for (let i = 0; i < nombre; i++) {
    const restantes = cases.filter((c) => tient(c, choisies));
    if (!restantes.length) break;
    const poses = choisies.map((c) => ({ case: c, modele }));
    choisies.push(restantes[demander(x, { consigne: `${consigne}${nombre > 1 ? ` (${i + 1} / ${nombre})` : ''}.`, options: restantes.map((c) => ({ case: c })), poses })]);
  }
  return choisies;
}

// ---------------------------------------------------------------- modificateurs

function ajouterModificateur(x: Exec, cible: Ref | { joueur: IdJoueur }, effet: Etat['modificateurs'][number]['effet'], duree: unknown): void {
  const { e, t } = x;
  const p = 'pion' in cible ? pionDe(e, cible) : undefined;
  const b = 'batiment' in cible ? batimentDe(e, cible) : undefined;
  const proprietaire = p?.proprietaire ?? b?.proprietaire ?? ('joueur' in cible ? cible.joueur : t.joueur);
  const c = 'case' in cible ? null : cible;
  if (!c) return;
  e.modificateurs.push({ id: uid(e, 'm'), cible: c, effet, source: t.modele, joueur: t.joueur, expire: expiration(e, duree, t.joueur, proprietaire) });
  x.ev.push({ type: 'modificateur', joueur: t.joueur, modele: t.modele, cible: c, genre: effet.genre, ...(t.source ? { source: t.source } : {}) });
}

// ---------------------------------------------------------------- cartes invoquées sans les jouer

/** Coût total d'une carte pour les filtres « coûtant N ou moins » : faveurs de toutes couleurs, ou dollars d'une universelle. */
function coutTotal(m: Modele): number {
  return m.coutDollars + Object.values(m.coutFaveurs).reduce<number>((s, v) => s + (typeof v === 'number' ? v : 0), 0);
}

/**
 * Pose gratuitement un pion pris dans le cimetière (invoquer_du_cimetiere) ou dans la main (jouer_gratuitement),
 * sur une case libre de la zone de déploiement. Le pion arrive comme s'il était joué : ses effets « à l'arrivée » ont lieu.
 */
function invoquerCarte(x: Exec, b: Brique): Ref[] | null {
  const { e, t, ev } = x;
  const j = t.joueur;
  const filtre = { ...(b.filtre as Record<string, unknown> ?? {}) };
  const max = filtre.cout_max !== undefined ? valeur(x, filtre.cout_max) : Infinity;
  delete filtre.cout_max;
  const depuisMain = b.brique === 'jouer_gratuitement';
  const pile = depuisMain ? e.joueurs[j].main : e.joueurs[j].cimetiere;
  const posable = (c: Carte) => {
    const m = MODELES.get(c.modele);
    // Un pion à statistiques X n'est posable que si une capacité les fixe (Première épée, Titan, Amalgame).
    const stats = (typeof m?.atk === 'number' && typeof m?.pv === 'number') || !!m?.capacites.some((k) => k.effets.some((z) => z.brique === 'fixer_stats'));
    return !!m && m.categorie === 'Pion' && stats && carteCorrespond(c, filtre) && coutTotal(m) <= max
      && casesEmplacement(x, b.destination).some((d) => casesDu({ ...d, largeur: m.largeur }).every((z) => caseLibre(e, z)));
  };
  const possibles = pile.filter(posable);
  if (!possibles.length) { sansCible(x); return null; }
  const carte = b.choix === 'aleatoire'
    ? possibles[tirerUneFois(x, possibles.length)] // tiré une seule fois : le choix de la case rejoue la brique
    : possibles[demander(x, { consigne: `Choisissez le pion ${depuisMain ? 'de votre main' : 'de votre cimetière'} à poser.`, options: possibles.map((c) => ({ carte: c })) })];
  const m = MODELES.get(carte.modele)!;
  const cases = casesEmplacement(x, b.destination).filter((d) => casesDu({ ...d, largeur: m.largeur }).every((z) => caseLibre(e, z)));
  const [c] = choisirCases(x, cases, 1, `Choisissez la case de ${m.nom}`);
  const index = pile.findIndex((z) => z.uid === carte.uid);
  pile.splice(index, 1);
  const p = creerPion(e, pionDepuisModele(m, j, c, carte));
  if (b.ressusciter && !depuisMain) p.ressuscite = true;
  ev.push({ type: 'invocation', joueur: j, pion: p.uid, modele: p.modele, case: { ...c } });
  recalculer(e);
  declencher(e, p, 'arrivee', ev);
  // « Vos pions ressuscités gagnent… » (Crypte de la Cité Éternelle, 17/12/2026) : les autres pions et les bâtiments
  // de son joueur réagissent à l'arrivée d'un pion ressuscité, qui est l'objet de l'événement.
  if (p.ressuscite) {
    for (const o of [...e.pions, ...e.batiments]) {
      if (o.proprietaire === j && o.uid !== p.uid) declencher(e, o, 'allie_ressuscite', ev, { objet: 'pion', contexte: { evenement: { pion: p.uid } } });
    }
  }
  return [{ pion: p.uid }];
}

/**
 * « Quand ce sort est défaussé, il est joué gratuitement » (Œil de Khim Tay, 19/12/2026) : une carte défaussée de la
 * main par un effet lance ses capacités « defaussee », pour son propriétaire, sans rien payer. Une carte détruite par
 * une main pleine, ou mise au cimetière depuis le deck, n'est pas défaussée de la main.
 */
function jouerSiDefaussee(e: Etat, q: IdJoueur, carte: Carte, ev: Evenement[]): void {
  const m = MODELES.get(carte.modele);
  for (const cap of m?.capacites ?? []) {
    if (cap.declencheur !== 'defaussee') continue;
    lancer(e, { joueur: q, modele: m!.id, source: null, capacite: cap, declencheur: 'defaussee', engage: true, contexte: { carteJouee: carte.uid } }, ev);
  }
}

// ---------------------------------------------------------------- effets spéciaux (gestionnaires par carte)

function executerSpecial(x: Exec, b: Brique): Ref[] | null {
  const { e, t, ev } = x;
  const j = t.joueur;
  switch (b.gestionnaire) {
    // Lu en continu par partie.ts : attaque d'une case vide (Vigie).
    case 'khim-tay-vigie-de-l-empire':
      return null;
    case 'hera-usurpation': {
      // Texte du 14/12/2026 : « invoquez une copie d'un de vos Empereurs, puis désignez en secret lequel est le vrai ».
      // La copie reprend l'état actuel de l'Empereur copié (comme Résurrection impie) et arrive sur une case libre de
      // la zone de déploiement ; puis le joueur désigne en secret, parmi tous ses Empereurs, celui qui est le vrai.
      const cases = casesEmplacement(x, 'zone_deploiement').filter((c) => caseLibre(e, c));
      if (!cases.length) { sansCible(x); return null; }
      const cibles = designer(x, { qui: 'choix', objet: 'empereur', camp: 'allie' }, 'Choisissez l\'Empereur à copier');
      const modele = cibles.map((r) => pionDe(e, r)).find(Boolean);
      if (!modele) return cibles;
      const [c] = choisirCases(x, cases, 1, 'Choisissez la case de la copie');
      if (!c) return cibles;
      // Toutes les questions avant de rien changer : la brique est rejouée à chaque réponse.
      const miens = e.pions.filter((q) => q.proprietaire === j && q.empereur);
      const options = [...miens.map((q) => ({ x: q.x, y: q.y })), { x: c.x, y: c.y }].sort((a, z) => a.y - z.y || a.x - z.x);
      const i = demander(x, { consigne: 'Lequel de vos Empereurs est désormais le vrai ? Votre adversaire ne le saura pas.', options: options.map((o) => ({ case: o })), secret: true, poses: [{ case: { ...c }, modele: modele.modele }] });
      const p = creerPion(e, {
        modele: modele.modele, nom: modele.nom, proprietaire: j, x: c.x, y: c.y, largeur: 1, atk: modele.base.atk, pv: modele.base.pvMax,
        deplacement: modele.base.deplacement, portee: modele.base.portee, motsCles: modele.base.motsCles, types: modele.base.types, carte: null, empereur: 'faux',
      });
      p.cumuls = { ...modele.cumuls };
      for (const m of e.modificateurs.filter((mod) => 'pion' in mod.cible && mod.cible.pion === modele.uid)) {
        e.modificateurs.push({ ...structuredClone(m), id: uid(e, 'm'), cible: { pion: p.uid } });
      }
      p.bonusPv = modele.bonusPv; p.pvMax = modele.pvMax; p.pv = modele.pv;
      ev.push({ type: 'invocation', joueur: j, pion: p.uid, modele: p.modele, case: { ...c } });
      const choisi = options[i]!;
      for (const q of [...miens, p]) q.empereur = q.x === choisi.x && q.y === choisi.y ? 'vrai' : 'faux';
      // L'adversaire ne sait plus lequel est le vrai, même après Vérité.
      e.empereurRevele ??= [false, false];
      e.empereurRevele[j] = false;
      return [{ pion: p.uid }];
    }
    case 'renanda-grenouille-mecanique': {
      // Homme de fer (texte et note du 14/12/2026) : après avoir attaqué, sa cible est téléportée sur la case
      // symétrique, de l'autre côté de ce pion (le pion est le centre de la symétrie). Si un pion occupe cette case, la
      // cible et lui échangent leurs places ; si elle est hors du plateau (ou détruite), la cible échange sa place avec
      // l'Homme de fer. Un pion Ancré adverse ou immunisé n'est ni téléporté ni échangé ; pions larges : rien.
      const soi = objetSource(e, x.o);
      const ref = t.contexte.cibleAttaque;
      const cible = ref ? pionDe(e, ref) : undefined;
      const bouge = deplacable(e, j);
      if (!soi || !('x' in soi) || !cible || soi.largeur !== 1 || cible.largeur !== 1 || !bouge({ pion: cible.uid })) return null;
      const d = { x: 2 * soi.x - cible.x, y: 2 * soi.y - cible.y };
      const echanger = (a: Pion, z: Pion) => {
        const da = { x: a.x, y: a.y }, dz = { x: z.x, y: z.y };
        [a.x, a.y, z.x, z.y] = [z.x, z.y, a.x, a.y];
        ev.push({ type: 'echange_position', a: a.uid, b: z.uid });
        for (const [q, de0] of [[a, da], [z, dz]] as [Pion, Case][]) {
          entrerCases(e, q, casesTraversees(e, q, de0, true), ev);
          declencher(e, q, 'deplace_par_effet', ev);
          signalerDeplacementEmpereur(e, q, ev);
        }
      };
      if (!dansPlateau(e, d.x, d.y) || estDetruite(e, d.x, d.y)) { echanger(cible, soi); return [{ pion: cible.uid }]; }
      const occupant = pionEn(e, d.x, d.y);
      if (occupant) {
        if (occupant.largeur === 1 && bouge({ pion: occupant.uid })) echanger(cible, occupant);
        return [{ pion: cible.uid }];
      }
      const de0 = { x: cible.x, y: cible.y };
      cible.x = d.x; cible.y = d.y;
      apresDeplacementForce(e, cible, de0, ev, true);
      return [{ pion: cible.uid }];
    }
    case 'hera-eveil-des-pierres': {
      const refs: Ref[] = [];
      const rangee1 = rangeeAbsolue(e, j, 1), rangee2 = rangeeAbsolue(e, j, 2);
      for (const bat of e.batiments.filter((z) => z.proprietaire === j).sort((a, c) => a.colonne - c.colonne)) {
        const col = bat.colonne;
        if (!caseLibre(e, { x: col, y: rangee1 })) continue;
        const y = caseLibre(e, { x: col, y: rangee2 }) ? rangee2 : rangee1;
        const m = MODELES.get(bat.modele)!;
        e.batiments = e.batiments.filter((z) => z !== bat);
        const p = creerPion(e, {
          modele: bat.modele, nom: m.nom, proprietaire: j, x: col, y, largeur: 1, atk: bat.pv, pv: bat.pvMax,
          deplacement: lireMouvement(DEPLACEMENT_EVEIL), portee: lireMouvement(PORTEE_EVEIL), motsCles: [], types: ['Pion bâtiment'], carte: bat.carte, empereur: null,
        });
        // Réponse de Julian : il garde sa production et son actif, et se déplace comme un Guerrier.
        p.pv = bat.pv;
        p.niveau = bat.niveau;
        ev.push({ type: 'eveil', batiment: bat.uid, pion: p.uid });
        entrerCases(e, p, [{ x: col, y: rangee1 }, ...(y === rangee2 ? [{ x: col, y: rangee2 }] : [])], ev);
        refs.push({ pion: p.uid });
      }
      if (!refs.length) sansCible(x);
      return refs;
    }
    case 'hera-echange-des-ames': {
      // Sans Empereur adverse ciblable (Camouflage, Ciel cendré), le sort est refusé avant d'être payé : la question
      // sur votre propre Empereur engagerait sinon le sort, qui serait payé pour rien (audit du 16/12/2026).
      const ciblables = candidats(e, x.o, lireSelecteur({ objet: 'empereur', camp: 'adverse' }))
        .map((r) => pionDe(e, r)).filter((p): p is Pion => !!p && !p.motsCles.includes('Camouflage') && !cacheA(e, p, x.t.joueur));
      if (!ciblables.length) { sansCible(x); return null; }
      const mien = designer(x, { qui: 'choix', objet: 'empereur', camp: 'allie' }, 'Choisissez votre Empereur').map((r) => pionDe(e, r)).find(Boolean);
      const sien = designer(x, { qui: 'choix', objet: 'empereur', camp: 'adverse' }, 'Choisissez l\'Empereur adverse').map((r) => pionDe(e, r)).find(Boolean);
      if (!mien || !sien) return null;
      [mien.pv, sien.pv] = [sien.pv, mien.pv];
      for (const p of [mien, sien]) {
        if (p.pv > p.pvMax) p.base.pvMax += p.pv - p.pvMax;
        ev.push({ type: 'stats', cible: p.uid });
      }
      return [{ pion: mien.uid }, { pion: sien.uid }];
    }
    case 'filitus-compagnon-d-airain': {
      const soi = objetSource(e, x.o);
      if (!soi || !('x' in soi)) return null;
      // Colette du bois : « tous ses bonus » = l'ATK et les PV permanents qu'elle a au-delà des statistiques de sa carte,
      // quelle qu'en soit l'origine. Elle revient à ces statistiques (ses PV sont ramenés à ce maximum s'ils le
      // dépassent) ; les effets temporaires et les auras restent sur elle. Le transfert n'est pas un nouveau bonus : il ne
      // lance pas le déclencheur allie_renforce.
      const carte = MODELES.get(soi.modele);
      const atk = Math.max(0, soi.base.atk - (typeof carte?.atk === 'number' ? carte.atk : soi.base.atk));
      const pv = Math.max(0, soi.base.pvMax - (typeof carte?.pv === 'number' ? carte.pv : soi.base.pvMax));
      if (!atk && !pv) { sansCible(x); return null; }
      const cibles = designer(x, { qui: 'choix', objet: 'pion', camp: 'allie', zone: 'adjacent', filtre: { sauf_soi: true } }, 'Choisissez le pion qui reçoit les bonus');
      const p = cibles.map((r) => pionDe(e, r)).find(Boolean);
      if (!p) return cibles;
      soi.base.atk -= atk; soi.base.pvMax -= pv; soi.pv = Math.min(soi.pv, soi.pvMax - pv);
      for (const cle of Object.keys(soi.cumuls)) if (MODELES.has(cle)) soi.cumuls[cle] = 0;
      p.base.atk += atk; p.base.pvMax += pv; p.pv += pv;
      ev.push({ type: 'stats', cible: soi.uid, ...(atk ? { atk: -atk } : {}), ...(pv ? { pv: -pv } : {}) });
      ev.push({ type: 'stats', cible: p.uid, ...(atk ? { atk } : {}), ...(pv ? { pv } : {}) });
      return cibles;
    }
    case 'renanda-rouage-sacre':
      ajouterModificateur(x, { joueur: j }, { genre: 'rouage' }, 'ce_tour');
      return null;
    default:
      ev.push({ type: 'effet_non_implemente', joueur: j, source: t.source ?? t.modele, modele: t.modele, brique: `special:${String(b.gestionnaire)}` });
      return null;
  }
}

// ---------------------------------------------------------------- briques

const objetDe = (e: Etat, r: Ref) => pionDe(e, r) ?? batimentDe(e, r);

function executer(x: Exec, b: Brique): Ref[] | null {
  const { e, t, ev } = x;
  const j = t.joueur;
  switch (b.brique) {
    case '_confirmer': {
      const n = demander(x, { consigne: 'Appliquer cet effet ?', options: [{ choix: 'oui', libelle: 'Oui' }], facultatif: true });
      if (n === -1) t.index = t.effets.length;
      return null;
    }
    case '_payer': {
      const cout = { dollars: Number(b.dollars ?? 0), faveurs: (b.faveurs ?? {}) as Partial<Record<Deck, number>> };
      if (!peutPayer(e, j, cout)) { t.index = t.effets.length; return null; }
      payer(e, j, cout);
      return null;
    }
    case '_payer_x': {
      const deck = b.deck as Deck;
      // Bornes de X (coût x_min, x_max : « payez 1, 2 ou 3 ») ; sans assez de faveurs pour le minimum, rien n'a lieu.
      const min = Number(b.min ?? 0);
      const max = Math.min(e.joueurs[j].faveurs[deck], b.max === undefined ? Infinity : Number(b.max));
      if (max < min) {
        if (!t.engage) throw new ErreurRegle('Ressources insuffisantes.');
        t.index = t.effets.length;
        return null;
      }
      const n = min + demander(x, { consigne: `Choisissez X : le nombre de faveurs ${NOMS_DECKS[deck] ?? ''} à payer.`, options: Array.from({ length: max - min + 1 }, (_, i) => ({ nombre: min + i })) });
      e.joueurs[j].faveurs[deck] -= n;
      t.contexte.x = n;
      return null;
    }

    case 'infliger': {
      // « et » : une seconde cible, désignée avant que les dégâts tombent, qui les subit en même temps (Fléau des rois,
      // 17/12/2026 : un de vos Empereurs et un Empereur adverse ; deux vrais Empereurs tombés ensemble = partie nulle).
      const premieres = designer(x, b.cible, 'Choisissez la cible des dégâts');
      const cibles = b.et ? [...premieres, ...designer(x, b.et, 'Choisissez la seconde cible des dégâts')] : premieres;
      const v = valeur(x, b.valeur);
      const touches: (Pion | Batiment)[] = cibles.map((r) => objetDe(e, r)).filter((o): o is Pion | Batiment => !!o);
      const autour = b.zone_autour as { zone?: string; objet?: string; condition?: { x_min?: number } } | undefined;
      // Condition de la zone (Surchauffe : seulement si X vaut 5 ou plus).
      const xMin = autour?.condition?.x_min;
      if (autour && (xMin === undefined || (t.contexte.x ?? 0) >= xMin)) {
        const dirs = autour.zone === 'adjacent_8' ? HUIT_DIRECTIONS : ORTHOGONALES;
        for (const c of cibles.flatMap((r) => casesDeRef(e, r))) {
          for (const [dx, dy] of dirs) {
            const q = pionEn(e, c.x + dx, c.y + dy);
            // « objet: pion » (Surchauffe, 15/12/2026) : la zone épargne les Empereurs.
            if (q && !touches.includes(q) && !(autour.objet === 'pion' && q.empereur)) touches.push(q);
          }
        }
      }
      for (const o of touches) ev.push(infligerInstance(e, { victime: o, montant: v, source: t.source ?? t.modele, raison: 'effet' }));
      return cibles;
    }
    case 'perdre_pv': {
      const cibles = designer(x, b.cible, 'Choisissez qui perd des PV');
      const v = valeur(x, b.valeur);
      // Réponse de Julian (G2) : « perd X PV » inflige des dégâts ordinaires (Bouclier et Blindé s'appliquent).
      for (const r of cibles) {
        const o = objetDe(e, r);
        if (!o) continue;
        ev.push(infligerInstance(e, { victime: o, montant: v, source: t.source ?? t.modele, raison: 'effet' }));
      }
      return cibles;
    }
    case 'soigner': {
      const cibles = designer(x, b.cible, 'Choisissez qui soigner');
      const v = valeur(x, b.valeur);
      for (const r of cibles) {
        const o = objetDe(e, r);
        if (!o) continue;
        soignerObjet(e, o, v, ev);
      }
      return cibles;
    }
    case 'eliminer':
    case 'detruire_batiment': {
      const cibles = designer(x, b.cible, b.brique === 'eliminer' ? 'Choisissez qui éliminer' : 'Choisissez le bâtiment à détruire');
      // L'élimination revient au pion dont c'est la capacité ; un sort ou un bâtiment (Don de mort, Destruction) n'en
      // donne le mérite à aucun pion : le dernier pion qui avait blessé la cible ne « l'élimine » pas.
      const auteur = t.source && e.pions.some((p) => p.uid === t.source) ? t.source : null;
      for (const r of cibles) { const o = objetDe(e, r); if (o) { o.pv = 0; o.blessePar = auteur; } }
      return cibles;
    }
    case 'sacrifier': {
      const sel = { camp: 'allie', ...(typeof b.cible === 'object' ? b.cible as object : {}) };
      const cibles = b.cible === 'soi' ? designer(x, 'soi', '') : designer(x, sel, 'Choisissez le pion à sacrifier', { cible: false });
      if (!cibles.length) return sansCible(x);
      const p = pionDe(e, cibles[0]);
      if (p) { t.contexte.pvSacrifie = p.pv; p.pv = 0; p.sacrifiePar = t.joueur; }
      return cibles;
    }

    case 'modifier_stats': {
      const cibles = designer(x, b.cible, 'Choisissez qui renforcer');
      const atk = valeur(x, b.atk ?? 0), pvBrut = valeur(x, b.pv ?? 0), dep = valeur(x, b.deplacement ?? 0), por = valeur(x, b.portee ?? 0);
      for (const r of cibles) {
        const o = objetDe(e, r);
        if (!o) continue;
        // Case infectée (15/12/2026) : un pion non Corrompu qui s'y trouve ne gagne pas de PV.
        const pv = pvBrut > 0 && 'x' in o && soinsBloques(e, o) ? 0 : pvBrut;
        if (b.duree) { ajouterModificateur(x, r, { genre: 'stats', atk, pv, deplacement: dep, portee: por }, b.duree); signalerRenfort(x, o, atk, pv); continue; }
        if ('x' in o) {
          // Bonus cumulé par carte d'origine : plafond éventuel (« +2 ATK, maximum +6 » : trois fois) et transfert
          // du Compagnon d'airain.
          const n = o.cumuls[t.modele] ?? 0;
          const pas = Math.max(Math.abs(atk), Math.abs(pv), Math.abs(dep), Math.abs(por)) || 1;
          if (typeof b.max_cumul === 'number' && n + pas > b.max_cumul) continue;
          o.cumuls[t.modele] = n + pas;
          o.base.atk += atk;
          o.base.pvMax += pv;
          o.pv += pv;
          // Un bonus de déplacement ou de portée ne change rien à un saut en L ni à un pion immobile ou sans portée.
          o.base.deplacement = avecBonus(o.base.deplacement, dep);
          o.base.portee = avecBonus(o.base.portee, por);
        } else {
          o.pvMaxBase += pv;
          o.pv += pv;
        }
        ev.push({ type: 'stats', cible: o.uid, ...(atk ? { atk } : {}), ...(pv ? { pv } : {}), ...(dep ? { deplacement: dep } : {}), ...(por ? { portee: por } : {}) });
        signalerRenfort(x, o, atk, pv);
      }
      return cibles;
    }
    case 'fixer_stats':
    case 'multiplier_stats': {
      const cibles = designer(x, b.cible, 'Choisissez le pion');
      for (const r of cibles) {
        const p = pionDe(e, r);
        if (!p) continue;
        if (b.brique === 'fixer_stats') {
          if (b.atk !== undefined) p.base.atk = valeur(x, b.atk);
          if (b.pv !== undefined) { const v = valeur(x, b.pv); p.base.pvMax = v; p.pv = v + p.bonusPv; }
        } else {
          const f = valeur(x, b.facteur);
          p.base.atk *= f; p.base.pvMax *= f; p.pv *= f;
          // « Doublez l'ATK et les PV » est un bonus pour le déclencheur allie_renforce (Colette du bois).
          if (f > 1) signalerRenfort(x, p, p.base.atk, p.base.pvMax);
        }
        ev.push({ type: 'stats', cible: p.uid });
      }
      return cibles;
    }
    case 'donner_mot_cle':
    case 'retirer_mot_cle': {
      const donner = b.brique === 'donner_mot_cle';
      const cibles = designer(x, b.cible, donner ? 'Choisissez qui reçoit le mot-clé' : 'Choisissez qui perd le mot-clé');
      const mot = b.mot_cle as MotCle;
      for (const r of cibles) {
        const p = pionDe(e, r);
        if (!p) continue;
        if (b.duree) ajouterModificateur(x, r, donner ? { genre: 'mot_cle', mot } : { genre: 'retirer_mot_cle', mot }, b.duree);
        else if (donner && !p.base.motsCles.includes(mot)) p.base.motsCles.push(mot);
        else if (!donner) p.base.motsCles = p.base.motsCles.filter((m) => m !== mot);
        ev.push({ type: 'mot_cle', cible: p.uid, mot, ...(donner ? {} : { retire: true }) });
      }
      if (donner && mot === 'Double attaque' && b.duree === 'ce_tour' && e.phase === 'actifs') ev.push({ type: 'sans_effet_utile', joueur: j, modele: t.modele, ...(t.source ? { source: t.source } : {}) });
      return cibles;
    }
    case 'mot_cle_aleatoire': {
      const cibles = designer(x, b.cible, 'Choisissez le pion');
      const p = cibles.map((r) => pionDe(e, r)).find(Boolean);
      if (!p) return cibles;
      if (b.parmi_absents) {
        // Âpreté : pas de dé, le mot-clé est tiré parmi ceux que le pion n'a pas en ce moment ; il est permanent.
        // Un Bouclier consommé est perdu comme tout Bouclier : il peut donc être tiré de nouveau.
        const absents = D12.filter((m) => !p.motsCles.includes(m));
        if (!absents.length) return sansCible(x);
        const tire = absents[entier(e, absents.length)];
        if (!p.base.motsCles.includes(tire)) p.base.motsCles.push(tire);
        ev.push({ type: 'mot_cle', cible: p.uid, mot: tire });
        return cibles;
      }
      const r = de(e, 12);
      const mot = D12[r - 1];
      ev.push({ type: 'de', joueur: j, faces: 12, resultat: r });
      if (p.motsCles.includes(mot)) {
        if (Array.isArray(b.si_deja)) t.effets.splice(t.index + 1, 0, ...(b.si_deja as Brique[]));
      } else {
        p.base.motsCles.push(mot);
        ev.push({ type: 'mot_cle', cible: p.uid, mot });
      }
      if (typeof b.devient_type === 'string' && !p.base.types.includes(b.devient_type)) p.base.types.push(b.devient_type);
      return cibles;
    }
    case 'changer_archetype': {
      // Équipements (19/12/2026) : « il devient X à la place de son archétype ». Le pion prend le déplacement et la
      // portée du gabarit de l'archétype X (data/archetypes.json) et X remplace son archétype dans ses types ; ses
      // bonus de déplacement et de portée permanents d'avant sont perdus, les bonus temporaires et les auras restent.
      // La traduction le place avant les autres effets de la carte, qui s'ajoutent au gabarit.
      const g = ARCHETYPES.find((a) => a.nom === b.archetype);
      if (!g) { ev.push({ type: 'effet_non_implemente', joueur: j, source: t.source ?? t.modele, modele: t.modele, brique: b.brique }); return null; }
      const cibles = designer(x, b.cible, 'Choisissez qui s\'équipe');
      for (const r of cibles) {
        const p = pionDe(e, r);
        if (!p) continue;
        p.base.deplacement = lireMouvement(g.deplacement);
        p.base.portee = lireMouvement(g.portee);
        p.base.types = [...p.base.types.filter((ty) => !archetypeDuType(ty)), g.nom];
        ev.push({ type: 'types', cible: p.uid, types: p.base.types });
      }
      return cibles;
    }
    case 'pose_libre': {
      // Colonisation : un sort qui pose la règle pour son joueur ; sur un jeton (Tombe), une aura lue par cartes.ts.
      if (t.declencheur === 'aura') return null;
      ajouterModificateur(x, { joueur: j }, { genre: 'pose_libre' }, b.duree ?? 'ce_tour');
      return null;
    }
    case 'bonus_infection': {
      // Umsurg - la Contagion : les cases infectées infligent N dégâts de plus aux pions et Empereurs adverses, pour
      // toute la partie, cumulable.
      const v = valeur(x, b.valeur ?? 1);
      e.joueurs[j].bonusInfection = (e.joueurs[j].bonusInfection ?? 0) + v;
      return null;
    }
    case 'changer_types': {
      const cibles = designer(x, b.cible, 'Choisissez le pion');
      for (const r of cibles) {
        const p = pionDe(e, r);
        if (!p) continue;
        const types = b.types as string[];
        p.base.types = b.remplacer ? [...types] : [...new Set([...p.base.types, ...types])];
        ev.push({ type: 'types', cible: p.uid, types: p.base.types });
      }
      return cibles;
    }
    case 'retirer_capacites':
    case 'interdire':
    case 'limiter_deplacement': {
      // Interdiction visant un joueur (Trêve sacrée : « votre adversaire ne peut pas jouer de sort »).
      if (b.brique === 'interdire' && (b.cible === 'adversaire' || b.cible === 'tous')) {
        for (const q of joueursVises(t, b.cible)) ajouterModificateur(x, { joueur: q }, { genre: 'interdire', actions: b.actions as string[] }, b.duree);
        return null;
      }
      const consigne = b.brique === 'retirer_capacites' ? 'Choisissez le pion réduit au silence' : 'Choisissez le pion visé';
      const cibles = designer(x, b.cible, consigne);
      for (const r of cibles) {
        if (b.brique === 'retirer_capacites') ajouterModificateur(x, r, { genre: 'silence' }, b.duree);
        else if (b.brique === 'interdire') ajouterModificateur(x, r, { genre: 'interdire', actions: b.actions as string[] }, b.duree);
        else ajouterModificateur(x, r, { genre: 'limiter_deplacement', cases: valeur(x, b.cases) }, b.duree);
      }
      return cibles;
    }
    case 'donner_capacite': {
      const cibles = designer(x, b.cible, 'Choisissez le pion visé');
      const duree = b.duree as { tours_adverses?: number } | string | undefined;
      const restants = typeof duree === 'object' && duree?.tours_adverses ? duree.tours_adverses : null;
      for (const r of cibles) {
        ajouterModificateur(x, r, { genre: 'capacite', capacite: b.capacite as Capacite, restants }, restants ? undefined : duree);
      }
      return cibles;
    }

    case 'gagner': {
      const joueurs = joueursVises(t, b.joueur);
      const v = valeur(x, b.valeur);
      if (b.ressource === 'dollars') {
        for (const q of joueurs) { e.joueurs[q].dollars += v; ev.push({ type: 'gain', joueur: q, ressource: 'dollars', valeur: v }); }
        return null;
      }
      const d = b.deck;
      if (d === 'aleatoire' || d === 'aleatoire_unique') {
        // Faveurs tirées au hasard : chaque faveur séparément (« aleatoire »), ou un seul deck pour toute la valeur
        // (« aleatoire_unique »), parmi les 4 decks moins ceux de sauf_decks.
        const tirables = DECKS.filter((k) => !((b.sauf_decks as Deck[] | undefined) ?? []).includes(k));
        if (!tirables.length) return null;
        for (const q of joueurs) {
          const gains = new Map<Deck, number>();
          if (d === 'aleatoire_unique') gains.set(tirables[entier(e, tirables.length)], v);
          else for (let i = 0; i < v; i++) { const k = tirables[entier(e, tirables.length)]; gains.set(k, (gains.get(k) ?? 0) + 1); }
          for (const deck of DECKS) {
            const n = gains.get(deck) ?? 0;
            if (n <= 0) continue;
            e.joueurs[q].faveurs[deck] += n;
            ev.push({ type: 'gain', joueur: q, ressource: deck, valeur: n });
          }
        }
        return null;
      }
      let decks: Deck[];
      if (d === 'tous') decks = [...DECKS];
      else if (d === 'choix' || Array.isArray(d)) decks = [choisirDeck(x, Array.isArray(d) ? d as Deck[] : [...DECKS], 'Choisissez le deck des faveurs gagnées')!];
      else if (d === 'aleatoire_d4') {
        const r = de(e, 4);
        ev.push({ type: 'de', joueur: j, faces: 4, resultat: r });
        decks = [DECKS[r - 1]];
      } else decks = [d as Deck];
      for (const q of joueurs) for (const deck of decks) {
        e.joueurs[q].faveurs[deck] += v;
        ev.push({ type: 'gain', joueur: q, ressource: deck, valeur: v });
      }
      return null;
    }
    case 'piocher': {
      const n = valeur(x, b.nombre ?? 1);
      // Toujours dans son deck (« 1 carte de chacun des 4 decks » : 4 cartes de son deck) ; avec Voyance, chaque carte
      // piochée par un effet est choisie parmi plusieurs.
      piocherConstruit(x, joueursVises(t, b.joueur), b.deck === 'tous' ? DECKS.length * n : n);
      return null;
    }
    case 'chercher': {
      const d = b.deck ?? 'choix';
      const autorises = decksAutorises(e, j);
      const deck = d === 'choix' ? choisirDeck(x, decksNonVides(e, j), 'Choisissez le deck où chercher')
        : d === 'aleatoire' ? (autorises.length ? autorises[tirerUneFois(x, autorises.length)] : null) : d as Deck;
      if (!deck) return null;
      const pile = pileDe(e, j, deck);
      const filtre = { ...(b.filtre as Record<string, unknown> ?? {}) };
      if (filtre.meme_rarete_que === 'cible_precedente') {
        // Reconstruction : même rareté que le bâtiment détruit par la brique précédente.
        delete filtre.meme_rarete_que;
        const rarete = MODELES.get(t.contexte.modelesPrecedents?.[0] ?? '')?.rarete;
        if (!rarete) { ev.push({ type: 'sans_cible', joueur: j, modele: t.modele, ...(t.source ? { source: t.source } : {}) }); return null; }
        filtre.rarete = rarete;
      }
      const i = pile.findIndex((c) => carteCorrespond(c, filtre));
      if (i < 0) { ev.push({ type: 'sans_cible', joueur: j, modele: t.modele, ...(t.source ? { source: t.source } : {}) }); return null; }
      if (b.destination === 'pose_gratuite' && MODELES.get(pile[i].modele)?.categorie === 'Bâtiment') {
        // Pose gratuite d'un bâtiment sur un emplacement libre de la rangée, au choix.
        const libres = [0, 1, 2, 3, 4, 5, 6, 7].filter((c) => !e.batiments.some((z) => z.proprietaire === j && z.colonne === c));
        if (!libres.length) { ev.push({ type: 'sans_cible', joueur: j, modele: t.modele, ...(t.source ? { source: t.source } : {}) }); return null; }
        const col = libres[demander(x, { consigne: 'Choisissez l\'emplacement du bâtiment.', options: libres.map((c) => ({ choix: String(c), libelle: `Colonne ${'ABCDEFGH'[c]}` })) })];
        const [carte] = pile.splice(i, 1);
        const pv = Number(MODELES.get(carte.modele)!.pv);
        const bat: Batiment = { uid: uid(e, 'b'), modele: carte.modele, proprietaire: j, colonne: col, niveau: 1, pv, pvMax: pv, pvMaxBase: pv, bonusPv: 0, blessePar: null, carte, actifUtilise: false, arriveTour: e.tour };
        e.batiments.push(bat);
        ev.push({ type: 'carte_jouee', joueur: j, carte, categorie: 'Bâtiment', batiment: bat.uid });
        return [{ batiment: bat.uid }];
      }
      const trouvee = MODELES.get(pile[i].modele);
      if (b.destination === 'pose_gratuite' && trouvee?.categorie === 'Pion') {
        // Pose gratuite d'un pion : sur une case libre de la zone de déploiement, au choix ; ses effets « à l'arrivée » ont lieu.
        const cases = casesEmplacement(x, 'zone_deploiement').filter((c) => casesDu({ ...c, largeur: trouvee.largeur }).every((z) => caseLibre(e, z)));
        // Sans case de déploiement libre, un actif qui n'a encore rien fait est refusé avant d'être payé (Portail de Rasdanar).
        if (!cases.length) { sansCible(x); return null; }
        const [c] = choisirCases(x, cases, 1, `Choisissez la case de ${trouvee.nom}`);
        const [carte] = pile.splice(i, 1);
        const p = creerPion(e, pionDepuisModele(trouvee, j, c, carte));
        ev.push({ type: 'carte_jouee', joueur: j, carte, categorie: 'Pion', pion: p.uid });
        recalculer(e);
        declencher(e, p, 'arrivee', ev);
        return [{ pion: p.uid }];
      }
      const [carte] = pile.splice(i, 1);
      if (!prendreEnMain(e, j, carte, ev)) return null;
      ev.push({ type: 'pioche_effet', joueur: j, deck, carte });
      t.contexte.cartesPiochees = [...(t.contexte.cartesPiochees ?? []), carte.uid];
      apresPioche(e, j, ev);
      return null;
    }
    case 'defausser': {
      // « Défaussez les 3 cartes du dessus du deck de tous les joueurs » (Contrebandière) : depuis le deck, au cimetière.
      if (b.depuis === 'deck') {
        for (const q of joueursVises(t, b.joueur)) {
          const pile = e.construits?.piles[q];
          if (!pile) continue;
          const cartes = pile.splice(0, Math.min(valeur(x, b.nombre ?? 1), pile.length));
          if (!cartes.length) continue;
          e.joueurs[q].cimetiere.push(...cartes);
          ev.push({ type: 'defausse', joueur: q, cartes, depuis: 'deck' });
        }
        return null;
      }
      // Tous les choix d'abord, puis la défausse : quand chaque joueur choisit (Neona Raxh), l'effet est repris depuis
      // le début à chaque réponse, et une main déjà réduite fausserait les réponses suivantes.
      const vises = joueursVises(t, b.joueur);
      // Un joueur sans carte ne défausse rien ; l'effet n'est refusé que si personne ne peut défausser.
      const personne = vises.every((q) => e.joueurs[q].main.length === 0);
      const defausses: [IdJoueur, Carte[]][] = [];
      for (const q of vises) {
        const main = e.joueurs[q].main;
        const n = b.nombre === 'tout' ? main.length : Math.min(valeur(x, b.nombre ?? 1), main.length);
        // « Se défausse de sa main » (nombre « tout », Nouveau départ) : une main vide n'empêche pas de jouer la carte.
        if (n === 0) { if (!t.engage && b.nombre !== 'tout' && personne) throw new ErreurRegle('Aucune carte à défausser.'); continue; }
        const choisies: Carte[] = [];
        if (b.choix === 'aleatoire') {
          const reste = [...main];
          for (let i = 0; i < n; i++) choisies.push(reste.splice(entier(e, reste.length), 1)[0]);
        } else if (b.nombre === 'tout') choisies.push(...main);
        else {
          for (let i = 0; i < n; i++) {
            const reste = main.filter((c) => !choisies.includes(c));
            // Révélation (19/12/2026) : le lanceur choisit la carte que son adversaire défausse.
            const k = b.choisit === 'lanceur'
              ? demander(x, { consigne: `Choisissez la carte que votre adversaire défausse${n > 1 ? ` (${i + 1} / ${n})` : ''}.`, options: reste.map((carte) => ({ carte })), cartes: [...main] })
              : demander(x, { consigne: `Choisissez la carte à défausser${n > 1 ? ` (${i + 1} / ${n})` : ''}.`, options: reste.map((carte) => ({ carte })), joueur: q });
            choisies.push(reste[k]);
          }
        }
        defausses.push([q, choisies]);
      }
      for (const [q, choisies] of defausses) {
        e.joueurs[q].main = e.joueurs[q].main.filter((c) => !choisies.includes(c));
        e.joueurs[q].cimetiere.push(...choisies);
        ev.push({ type: 'defausse', joueur: q, cartes: choisies });
        for (const carte of choisies) jouerSiDefaussee(e, q, carte, ev);
      }
      return null;
    }
    case 'regarder_main': {
      for (const q of joueursVises(t, b.joueur)) {
        demander(x, { consigne: q === j ? 'Votre main.' : 'Main de votre adversaire.', options: [{ choix: 'ok', libelle: 'Continuer' }], cartes: [...e.joueurs[q].main] });
        ev.push({ type: 'main_regardee', joueur: j, cible: q });
      }
      return null;
    }
    case 'regarder_deck': {
      const d = b.deck ?? 'choix';
      const deck = d === 'choix' ? choisirDeck(x, decksNonVides(e, j), 'Choisissez le deck à regarder') : d as Deck;
      if (!deck) return null;
      const n = Math.min(valeur(x, b.nombre ?? 1), pileDe(e, j, deck).length);
      const dessus = pileDe(e, j, deck).slice(0, n);
      if (!b.reordonner) {
        demander(x, { consigne: `Les ${n} premières cartes du deck.`, options: [{ choix: 'ok', libelle: 'Continuer' }], cartes: dessus });
        return null;
      }
      const ordre: Carte[] = [];
      while (ordre.length < n - 1) {
        const reste = dessus.filter((c) => !ordre.includes(c));
        const k = demander(x, { consigne: `Choisissez la carte à placer en position ${ordre.length + 1} sur le deck.`, options: reste.map((carte) => ({ carte })), cartes: reste });
        ordre.push(reste[k]);
      }
      ordre.push(...dessus.filter((c) => !ordre.includes(c)));
      pileDe(e, j, deck).splice(0, n, ...ordre);
      ev.push({ type: 'deck_reordonne', joueur: j, deck, nombre: n });
      return null;
    }
    case 'imposer_deck':
    case 'interdire_deck': {
      // « Choisissez un deck » (Douanière, Interdit, Éclipse) : le lanceur choisit parmi les decks non vides.
      // Mode « un deck par joueur » : sans effet (decksAutorises ignore un deck imposé ou interdit autre que le sien).
      const deck = b.deck === 'choix' ? choisirDeck(x, decksNonVides(e, j), 'Choisissez le deck') : b.deck as Deck;
      if (!deck) return sansCible(x);
      for (const q of joueursVises(t, b.joueur)) {
        // « Sa prochaine pioche » (pioches : 1) : jusqu'à la fin du prochain tour de ce joueur.
        const duree = b.duree ?? (b.pioches ? 'fin_de_son_prochain_tour' : undefined);
        ajouterModificateur(x, { joueur: q }, b.brique === 'imposer_deck' ? { genre: 'imposer_deck', deck } : { genre: 'interdire_deck', deck }, duree);
      }
      return null;
    }
    case 'interdire_pioche': {
      // Interdit : le joueur visé ne fait pas la pioche de son prochain tour (les cartes piochées par un effet restent permises).
      for (const q of joueursVises(t, b.joueur)) ajouterModificateur(x, { joueur: q }, { genre: 'sans_pioche' }, b.duree ?? (q === j ? 'fin_de_votre_prochain_tour' : 'prochain_tour_adverse'));
      return null;
    }
    case 'modifier_cout': {
      const cartes = b.cartes;
      const portee = b.portee;
      let carte: string | null = null;
      let prochaine = false;
      let deck: string | undefined;
      if (cartes === 'carte_piochee') {
        carte = t.contexte.cartesPiochees?.at(-1) ?? null;
        if (!carte) return null;
      } else if (cartes === 'main' && portee === 'une_carte_main') {
        const main = e.joueurs[j].main;
        if (!main.length) return sansCible(x);
        carte = main[demander(x, { consigne: 'Choisissez la carte dont le coût baisse.', options: main.map((c) => ({ carte: c })) })].uid;
      } else if (cartes === 'main' && portee === 'prochaine_carte') prochaine = true;
      else if (cartes && typeof cartes === 'object' && 'deck' in (cartes as object)) deck = (cartes as { deck: string }).deck;
      else if (cartes === 'deck_choisi') {
        deck = DECKS[demander(x, { consigne: 'Choisissez le deck dont les cartes coûtent moins cher.', options: DECKS.map((d) => ({ deck: d })) })];
      } else if (cartes !== 'main' && cartes !== 'toutes') {
        ev.push({ type: 'effet_non_implemente', joueur: j, source: t.source ?? t.modele, modele: t.modele, brique: 'modifier_cout' });
        return null;
      }
      const v = b.valeur === 'gratuit' ? 'gratuit' as const : valeur(x, b.valeur);
      // Pacte des trois (réponse de Julian) : seulement les cartes en main au moment du sort.
      if (cartes === 'main' && portee === 'toutes') {
        for (const c of e.joueurs[j].main) {
          ajouterModificateur(x, { joueur: j }, { genre: 'reduction', carte: c.uid, prochaine: false, valeur: v, monnaie: b.monnaie === 'toutes' ? 'toutes' : 'faveurs' }, b.duree);
        }
        return null;
      }
      for (const q of joueursVises(t, b.joueur)) {
        ajouterModificateur(x, { joueur: q }, { genre: 'reduction', carte, prochaine, valeur: v, monnaie: b.monnaie === 'toutes' ? 'toutes' : b.monnaie === 'dollars' ? 'dollars' : 'faveurs', ...(deck ? { deck } : {}) }, b.duree);
      }
      if (b.duree === 'ce_tour' && e.phase === 'actifs') ev.push({ type: 'sans_effet_utile', joueur: j, modele: t.modele, ...(t.source ? { source: t.source } : {}) });
      return null;
    }
    case 'reprendre_en_main': {
      if (b.source !== 'cimetiere') {
        const cibles = designer(x, b.source, 'Choisissez le pion à reprendre en main');
        const morte = t.contexte.carteMorte;
        if (b.source === 'soi' && !cibles.length && morte) {
          // « Lorsque ce pion meurt, il retourne dans votre main » : sa carte quitte le cimetière.
          const cim = e.joueurs[j].cimetiere;
          const carte = cim.find((c) => c.uid === morte);
          if (carte) {
            e.joueurs[j].cimetiere = cim.filter((c) => c !== carte);
            if (prendreEnMain(e, j, carte, ev, 'reprise')) ev.push({ type: 'carte_reprise', joueur: j, carte });
          }
          return null;
        }
        for (const r of cibles) {
          const p = pionDe(e, r);
          if (!p) continue;
          e.pions = e.pions.filter((q) => q !== p);
          if (p.carte && prendreEnMain(e, p.proprietaire, p.carte, ev, 'reprise')) ev.push({ type: 'carte_reprise', joueur: p.proprietaire, carte: p.carte });
        }
        return cibles;
      }
      const cimetiere = e.joueurs[j].cimetiere;
      const possibles = cimetiere.filter((c) => c.uid !== t.contexte.carteJouee && carteCorrespond(c, b.filtre as Record<string, unknown>));
      if (!possibles.length) { sansCible(x); return null; }
      let carte: Carte;
      if (b.choix === 'aleatoire') carte = possibles[entier(e, possibles.length)];
      else if (b.choix === 'derniere') carte = possibles.at(-1)!;
      else carte = possibles[demander(x, { consigne: 'Choisissez la carte à reprendre en main.', options: possibles.map((c) => ({ carte: c })) })];
      e.joueurs[j].cimetiere = cimetiere.filter((c) => c !== carte);
      if (!prendreEnMain(e, j, carte, ev, 'reprise')) return null;
      ev.push({ type: 'carte_reprise', joueur: j, carte });
      // « Il coûte 1 faveur de plus » (Scriptorium pestiféré) : surcoût attaché à cette carte, retiré quand elle est jouée.
      const surcout = b.modifier_cout !== undefined ? valeur(x, b.modifier_cout) : 0;
      if (surcout) ajouterModificateur(x, { joueur: j }, { genre: 'reduction', carte: carte.uid, prochaine: false, valeur: surcout, monnaie: 'faveurs' }, undefined);
      return null;
    }
    case 'echanger_mains': {
      const adv = adversaire(j);
      [e.joueurs[j].main, e.joueurs[adv].main] = [e.joueurs[adv].main, e.joueurs[j].main];
      return null;
    }
    case 'echanger_carte_main': {
      const adv = adversaire(j);
      const main = e.joueurs[j].main;
      if (!main.length || !e.joueurs[adv].main.length) { sansCible(x); return null; }
      const donnee = main[demander(x, { consigne: 'Choisissez la carte à donner.', options: main.map((c) => ({ carte: c })) })];
      const autre = e.joueurs[adv].main;
      const recue = autre[entier(e, autre.length)];
      e.joueurs[j].main = [...main.filter((c) => c !== donnee), recue];
      e.joueurs[adv].main = [...autre.filter((c) => c !== recue), donnee];
      ev.push({ type: 'echange_cartes', joueur: j, donnee, recue });
      return null;
    }

    case 'invoquer': {
      if (Array.isArray(b.quoi)) return invoquerCartes(x, b, b.quoi.map(String));
      if (b.neuf && b.quoi && typeof b.quoi === 'object') return invoquerJetonsNeufs(x, b);
      if (b.quoi && typeof b.quoi === 'object') return invoquerCopie(x, b);
      if (b.quoi === 'soi') {
        // Réinvoquer le pion mort (Léviathan d'acier) : un pion neuf de son modèle, qui reprend sa carte au cimetière.
        const m = MODELES.get(t.modele);
        if (!m || m.categorie !== 'Pion') return null;
        const cases = casesEmplacement(x, b.ou).filter((c) => casesDu({ ...c, largeur: m.largeur }).every((z) => caseLibre(e, z)));
        if (!cases.length) { sansCible(x); return null; }
        const [c] = choisirCases(x, cases, 1, `Choisissez la case de ${m.nom}`);
        const cimetiere = e.joueurs[j].cimetiere;
        const carte = cimetiere.find((z) => z.uid === t.contexte.carteMorte) ?? null;
        if (carte) e.joueurs[j].cimetiere = cimetiere.filter((z) => z !== carte);
        const p = creerPion(e, pionDepuisModele(m, j, c, carte));
        ev.push({ type: 'invocation', joueur: j, pion: p.uid, modele: p.modele, case: { ...c } });
        recalculer(e);
        declencher(e, p, 'arrivee', ev);
        return [{ pion: p.uid }];
      }
      const quoi = String(b.quoi);
      const jeton = JETONS.get(quoi);
      if (!jeton) {
        ev.push({ type: 'effet_non_implemente', joueur: j, source: t.source ?? t.modele, modele: t.modele, brique: 'invoquer' });
        return null;
      }
      const n = valeur(x, b.nombre ?? 1);
      // Dans la colonne d'un bâtiment : sur la zone de déploiement du joueur (Puits des engeances).
      // Tombe (19/12/2026) : « se pose sur n'importe quelle case libre du plateau », sauf si la carte donne un lieu précis.
      const partout = jeton.poseLibre && (b.ou === undefined || b.ou === 'zone_deploiement' || b.ou === 'premieres_rangees');
      const emplacement = (partout ? toutesLesCases(e) : casesEmplacement(x, b.ou)).filter((c) => b.ou !== 'colonne_batiment' || dansZoneDeploiement(e, j, c.y));
      // Un jeton large (Muraille) se pose où toutes ses cases sont libres, et deux jetons ne se chevauchent pas.
      const tient = (c: Case, prises: Case[]) => casesDu({ ...c, largeur: jeton.largeur })
        .every((z) => dansPlateau(e, z.x, z.y) && caseLibre(e, z) && !prises.some((d) => casesDu({ ...d, largeur: jeton.largeur }).some((w) => memeCase(w, z))));
      const cases = jeton.largeur > 1
        ? choisirCasesLarges(x, emplacement, n, tient, `Choisissez la case du jeton ${jeton.nom}`, jeton.id)
        : choisirCases(x, emplacement.filter((c) => caseLibre(e, c)), n, `Choisissez la case du jeton ${jeton.nom}`, jeton.id);
      const refs: Ref[] = [];
      for (const c of cases) {
        const p = creerPion(e, pionDepuisJeton(jeton, j, c));
        ev.push({ type: 'invocation', joueur: j, pion: p.uid, modele: p.modele, case: { ...c } });
        refs.push({ pion: p.uid });
      }
      // Aucune case libre : un sort ou un actif qui n'a encore rien fait est refusé (son coût n'est pas perdu).
      if (cases.length === 0 && n > 0) sansCible(x);
      else if (cases.length < n) ev.push({ type: 'sans_cible', joueur: j, modele: t.modele, ...(t.source ? { source: t.source } : {}) });
      return refs;
    }
    case 'deplacer': {
      const cibles = designer(x, b.cible, 'Choisissez le pion à déplacer', { garder: deplacable(e, j) });
      const p = cibles.map((r) => pionDe(e, r)).find(Boolean);
      if (!p) return cibles;
      const n = valeur(x, b.cases ?? 1);
      const possibles: Case[] = [];
      for (const [dx, dy] of ORTHOGONALES) {
        for (let i = 1; i <= n; i++) {
          if (!libre(e, p, p.x + dx * i, p.y + dy * i)) break;
          possibles.push({ x: p.x + dx * i, y: p.y + dy * i });
        }
      }
      if (!possibles.length) return cibles;
      const vers = possibles[demander(x, { consigne: 'Choisissez la case d\'arrivée.', options: possibles.map((c) => ({ case: c })) })];
      const de0 = { x: p.x, y: p.y };
      p.x = vers.x; p.y = vers.y;
      apresDeplacementForce(e, p, de0, ev);
      return cibles;
    }
    case 'repousser': {
      const cibles = designer(x, b.cible, 'Choisissez le pion à repousser', { garder: deplacable(e, j) });
      const n = valeur(x, b.cases ?? 1);
      const direction = b.direction ?? 'loin_de_source';
      const source = casesSource(e, x.o);
      const vecteurs = new Map<string, [number, number]>();
      // Pions attirés (Mer des naufragés : « attirez ou repoussez ») : comme pour la brique « attirer », pas de dégâts de
      // poussée bloquée (réponse de Julian du 14/12/2026 : attirer n'en fait pas ; audit du 16/12/2026).
      const attires = new Set<string>();
      for (const r of cibles) {
        const p = pionDe(e, r);
        if (!p) continue;
        let v: [number, number] = [0, 0];
        if (direction === 'vers_son_camp') v = [0, p.proprietaire === 0 ? -1 : 1];
        else if (direction === 'au_choix') {
          const batiment = objetSource(e, x.o) && 'colonne' in objetSource(e, x.o)!;
          // Depuis un bâtiment, rangé derrière votre camp, « vers votre camp » attire la cible vers lui.
          const verticales: { libelle: string; v: [number, number]; attire?: boolean }[] = [
            { libelle: batiment ? 'Attirer (vers votre camp)' : 'Vers votre camp', v: [0, j === 0 ? -1 : 1], attire: !!batiment },
            { libelle: batiment ? 'Repousser (vers le camp adverse)' : 'Vers le camp adverse', v: [0, j === 0 ? 1 : -1] },
          ];
          const horizontales: { libelle: string; v: [number, number]; attire?: boolean }[] = [
            { libelle: 'Vers la colonne A', v: [-1, 0] }, { libelle: 'Vers la colonne H', v: [1, 0] },
          ];
          const opts = batiment ? verticales : [...verticales, ...horizontales];
          const choisie = opts[demander(x, { consigne: 'Choisissez la direction.', options: opts.map((o) => ({ choix: o.libelle, libelle: o.libelle })) })];
          v = choisie.v;
          if (choisie.attire) attires.add(p.uid);
        } else if (source.length) {
          const s = source[0];
          const cible = casesDu(p).reduce((a, c) => (Math.abs(c.x - s.x) + Math.abs(c.y - s.y) < Math.abs(a.x - s.x) + Math.abs(a.y - s.y) ? c : a));
          v = [Math.sign(cible.x - s.x), Math.sign(cible.y - s.y)];
        } else {
          const bat = objetSource(e, x.o);
          if (bat && 'colonne' in bat) v = [0, bat.proprietaire === 0 ? 1 : -1];
        }
        vecteurs.set(p.uid, v);
      }
      // Les pions les plus avancés dans le sens de la poussée bougent d'abord, pour ne pas bloquer les autres.
      const ordre = cibles.map((r) => pionDe(e, r)).filter((p): p is Pion => !!p)
        .sort((a, c) => { const [dx, dy] = vecteurs.get(a.uid)!; return (c.x * dx + c.y * dy) - (a.x * dx + a.y * dy); });
      for (const p of ordre) {
        const [dx, dy] = vecteurs.get(p.uid)!;
        if (!dx && !dy) continue;
        const r = pousser(e, p, dx, dy, n, ev);
        if (!r || attires.has(p.uid)) continue;
        const parCaseCarte = b.degats_par_case_bloquee ? valeur(x, b.degats_par_case_bloquee) : null;
        degatsPousseeBloquee(e, p, n - r.parcourues, r.bloqueurs, parCaseCarte, t.source ?? t.modele, ev);
      }
      return cibles;
    }
    case 'attirer': {
      const cibles = designer(x, b.cible, 'Choisissez le pion à attirer', { garder: deplacable(e, j) });
      const n = valeur(x, b.cases ?? 1);
      const vers = casesSource(e, x.o);
      // Vers un bâtiment (Phare des naufrageurs) : dans sa colonne, vers la rangée de bâtiments de son propriétaire.
      const bat = objetSource(e, x.o);
      const versBatiment = !vers.length && !!bat && 'colonne' in bat ? bat : null;
      for (const r of cibles) {
        const p = pionDe(e, r);
        if (!p || (!vers.length && !versBatiment)) continue;
        const s = versBatiment ? { x: p.x, y: versBatiment.proprietaire === 0 ? -1 : hauteur(e) } : vers[0];
        const dx = Math.sign(s.x - p.x), dy = Math.sign(s.y - p.y);
        const de0 = { x: p.x, y: p.y };
        let k = 0;
        while (k < n && libre(e, p, p.x + dx, p.y + dy) && !casesDu(p).some((c) => vers.some((v) => Math.abs(v.x - c.x) + Math.abs(v.y - c.y) <= 1))) {
          p.x += dx; p.y += dy; k++;
        }
        if (k > 0) apresDeplacementForce(e, p, de0, ev);
      }
      return cibles;
    }
    case 'echanger_position': {
      const a = designer(x, b.a, 'Choisissez le premier pion', { garder: deplacable(e, j) });
      const bb = designer(x, b.b, 'Choisissez le second pion', { exclure: a, garder: deplacable(e, j) });
      const p = a.map((r) => pionDe(e, r)).find(Boolean), q = bb.map((r) => pionDe(e, r)).find(Boolean);
      if (!p || !q) { sansCible(x); return [...a, ...bb]; }
      if (p.largeur !== q.largeur) {
        if (!t.engage) throw new ErreurRegle('Ces deux pions n\'ont pas la même largeur.');
        return [...a, ...bb];
      }
      const dp = { x: p.x, y: p.y }, dq = { x: q.x, y: q.y };
      [p.x, p.y, q.x, q.y] = [q.x, q.y, p.x, p.y];
      ev.push({ type: 'echange_position', a: p.uid, b: q.uid });
      entrerCases(e, p, casesTraversees(e, p, dp, true), ev);
      entrerCases(e, q, casesTraversees(e, q, dq, true), ev);
      for (const z of [p, q]) declencher(e, z, 'deplace_par_effet', ev);
      for (const z of [p, q]) signalerDeplacementEmpereur(e, z, ev);
      return [...a, ...bb];
    }
    case 'teleporter': {
      const cibles = designer(x, b.cible, 'Choisissez le pion à téléporter', { garder: deplacable(e, j) });
      const p = cibles.map((r) => pionDe(e, r)).find(Boolean);
      if (!p) return cibles;
      // Le pion téléporté est la « cible précédente » de sa destination (Repli ordonné : « un autre de vos pions »).
      const avant = t.contexte.precedentes;
      t.contexte.precedentes = cibles;
      const cases = casesEmplacement(x, b.destination).filter((c) => libre(e, p, c.x, c.y) && !casesDu(p).some((d) => memeCase(c, d)));
      t.contexte.precedentes = avant;
      if (!cases.length) return cibles;
      const vers = cases[demander(x, { consigne: 'Choisissez la case d\'arrivée.', options: cases.map((c) => ({ case: c })) })];
      const de0 = { x: p.x, y: p.y };
      p.x = vers.x; p.y = vers.y;
      apresDeplacementForce(e, p, de0, ev, true);
      return cibles;
    }

    case 'infecter': {
      // « S'il meurt, sa case devient infectée » (Saignée) : seulement si la cible de la brique précédente a quitté le plateau.
      const siMorte = (b.condition as { cible_precedente_morte?: boolean } | undefined)?.cible_precedente_morte;
      if (siMorte && !t.contexte.precedentes.some((r) => !('case' in r) && !objetDe(e, r))) return null;
      const sel = lireSelecteur(b.cases);
      const soi = e.pions.find((p) => p.uid === x.o.source) ?? null;
      const filtre = (r: Ref) => 'case' in r && !detruiteFixe(e, r.case) && !nonInfectable(e, r.case) && !occupeeNonInfectable(e, r.case, soi) && !e.casesInfectees.some((i) => memeCase(i, r.case));
      const refs = designer(x, b.cases, 'Choisissez la case à infecter', { garder: sel.qui === 'choix' || !sel.qui ? filtre : undefined });
      infecterCases(e, refs.flatMap((r) => casesDeRef(e, r)), ev, soi);
      return null;
    }
    case 'desinfecter': {
      const refs = designer(x, b.cases, 'Choisissez la case à désinfecter', { garder: (r) => 'case' in r && e.casesInfectees.some((i) => memeCase(i, r.case)) });
      const cases = refs.flatMap((r) => casesDeRef(e, r));
      const avant = e.casesInfectees.length;
      e.casesInfectees = e.casesInfectees.filter((i) => !cases.some((c) => memeCase(c, i)));
      if (b.compter) {
        t.contexte.casesRetirees = avant - e.casesInfectees.length;
        const soi = objetSource(e, x.o);
        if (soi && 'cumuls' in soi) soi.cumuls.casesRetirees = t.contexte.casesRetirees;
      }
      if (avant > e.casesInfectees.length) ev.push({ type: 'desinfection', cases });
      return null;
    }
    case 'cendrer': {
      // Ciel cendré (15/12/2026) : seulement dans la moitié du plateau de son joueur ; une case déjà cendrée par lui
      // n'est plus proposée. Durée : jusqu'à la fin de la partie, ou jusqu'au début de son prochain tour.
      // « hors_moitie » : la carte nomme elle-même ses cases, au-delà de la moitié (Terres des nuits Éternelles, 17/12/2026 :
      // vos 5 premières rangées). Une case cendrée par l'adversaire n'est pas reprise.
      const deja = (c: Case) => (e.casesCendrees ?? []).some((z) => (b.hors_moitie ? true : z.joueur === j) && memeCase(z, c));
      const permise = (c: Case) => (b.hors_moitie === true || dansMoitie(e, j, c.y)) && !deja(c) && !detruiteFixe(e, c);
      const refs = designer(x, b.cases, 'Choisissez la case à cendrer', { garder: (r) => 'case' in r && permise(r.case) });
      const cases = refs.flatMap((r) => casesDeRef(e, r)).filter(permise);
      if (!cases.length) return null;
      const fin = b.duree ? expiration(e, b.duree, j, j) : null;
      remplacerEffetsCase(e, cases, 'cendree', ev);
      e.casesCendrees = (e.casesCendrees ?? []).filter((z) => !cases.some((c) => memeCase(c, z)));
      e.casesCendrees.push(...cases.map((c) => ({ x: c.x, y: c.y, joueur: j, ...(fin && 'debutTour' in fin ? { jusqua: fin.debutTour } : {}) })));
      ev.push({ type: 'cendre', joueur: j, cases: cases.map((c) => ({ ...c })) });
      return null;
    }
    case 'fleurir': {
      // Case fleurie (15/12/2026) : toute case du plateau ; une case déjà fleurie n'est plus proposée.
      const deja = (c: Case) => (e.casesFleuries ?? []).some((z) => memeCase(z, c)) || detruiteFixe(e, c);
      const refs = designer(x, b.cases, 'Choisissez la case à fleurir', { garder: (r) => 'case' in r && !deja(r.case) });
      const cases = refs.flatMap((r) => casesDeRef(e, r)).filter((c) => !deja(c));
      if (!cases.length) return null;
      remplacerEffetsCase(e, cases, 'fleurie', ev);
      (e.casesFleuries ??= []).push(...cases.map((c) => ({ x: c.x, y: c.y })));
      ev.push({ type: 'floraison', cases: cases.map((c) => ({ ...c })) });
      return null;
    }
    case 'transformer': {
      // Marche de la forêt : le pion devient un jeton neuf du modèle « en », sur sa case, sans mourir (ni « à sa mort »,
      // ni cimetière) ; il garde son identité (uid), ses effets temporaires et son état du tour.
      const jeton = JETONS.get(String(b.en));
      if (!jeton) return null;
      const cibles = designer(x, b.cible, 'Choisissez le pion à transformer');
      for (const r of cibles) {
        const p = pionDe(e, r);
        if (!p || p.empereur) continue;
        const de0 = p.modele;
        p.modele = jeton.id; p.nom = jeton.nom; p.carte = null; p.cumuls = {}; p.bonusPv = 0;
        p.base = { atk: jeton.atk, pvMax: jeton.pv, deplacement: jeton.deplacement, portee: jeton.portee, motsCles: [...jeton.motsCles], types: [...jeton.types] };
        p.pv = jeton.pv; p.pvMax = jeton.pv;
        ev.push({ type: 'transformation', pion: p.uid, de: de0, modele: jeton.id });
      }
      recalculer(e);
      return cibles;
    }
    case 'transformer_empereur': {
      // Eraserias - Créateur de monde (16/12/2026) : « se réveille et se transforme en Eraserias - Destructeur de
      // planète ». L'Empereur (vrai ou faux) prend le modèle de la carte « en » : son déplacement, sa portée, ses
      // mots-clés, ses types (« Empereur » gardé) et ses capacités ; il garde ses PV (et les PV gagnés), ses effets et son
      // état du tour. Ce n'est pas une mort. Sa nouvelle carte n'a plus cette capacité : il ne se transforme qu'une fois.
      const m = MODELES.get(String(b.en));
      const soi = objetSource(e, x.o);
      if (!m || !soi || !('x' in soi) || !soi.empereur) return null;
      const de0 = soi.modele;
      const types = m.types.includes('Empereur') ? [...m.types] : ['Empereur', ...m.types];
      soi.modele = m.id; soi.nom = m.nom;
      soi.base = { ...soi.base, atk: typeof m.atk === 'number' ? m.atk : 0, deplacement: m.deplacement, portee: m.portee, motsCles: [...m.motsCles], types };
      ev.push({ type: 'transformation', pion: soi.uid, de: de0, modele: m.id });
      recalculer(e);
      return [{ pion: soi.uid }];
    }
    case 'compter': {
      // Prototype n° 14 : le pion source ajoute « valeur » à son compteur (compteur compte_soi).
      const soi = objetSource(e, x.o);
      if (soi && 'x' in soi) soi.compte = (soi.compte ?? 0) + valeur(x, b.valeur ?? 1);
      return null;
    }
    case 'poser_piege': {
      const n = valeur(x, b.nombre ?? 1);
      const possibles = casesEmplacement(x, b.ou).filter((c) => !sansPiege(e, c) && caseLibre(e, c) && !piegeConnu(e, j, c));
      if (!possibles.length) { sansCible(x); return null; }
      for (const c of choisirCases(x, possibles, n, 'Choisissez la case du piège', 'piege')) {
        const piege = { uid: uid(e, 'g'), proprietaire: j, x: c.x, y: c.y, type: String(b.piege), source: t.modele };
        e.pieges.push(piege);
        ev.push({ type: 'piege_pose', joueur: j, piege: piege.uid, case: { ...c } });
      }
      return null;
    }
    case 'detruire_case': {
      const refs = designer(x, b.cases, 'Choisissez la case à détruire', { garder: (r) => 'case' in r && caseLibre(e, r.case) });
      for (const c of refs.flatMap((r) => casesDeRef(e, r))) {
        if (estDetruite(e, c.x, c.y)) continue;
        remplacerEffetsCase(e, [c], 'detruite', ev);
        e.casesDetruites.push({ ...c });
      }
      return null;
    }
    case 'ameliorer_batiment': {
      const cibles = designer(x, b.cible, 'Choisissez le bâtiment à améliorer', { garder: (r) => (batimentDe(e, r)?.niveau ?? 3) < 3 });
      for (const r of cibles) {
        const bat = batimentDe(e, r);
        if (!bat) continue;
        bat.niveau = Math.min(3, bat.niveau + valeur(x, b.niveaux ?? 1)) as 1 | 2 | 3;
        ev.push({ type: 'amelioration', joueur: bat.proprietaire, batiment: bat.uid, niveau: bat.niveau });
      }
      return cibles;
    }
    case 'declencher_actif': {
      // comme_soi (Cité des corbeaux) : l'actif d'un autre est copié ; il se résout comme si la source de cette brique
      // l'avait (son propriétaire, sa colonne, son niveau). Seuls les actifs dont ce joueur peut payer le coût sont
      // proposés, et un actif qui copie lui-même un actif ne se copie pas (deux Cités face à face tourneraient sans fin).
      const copie = !!b.comme_soi;
      const copiable = (c: Capacite) => !copie || (!c.effets.some((z) => z.brique === 'declencher_actif')
        && (!b.payer_cout || peutPayer(e, j, { dollars: c.cout?.dollars ?? 0, faveurs: c.cout?.faveurs ?? {} })));
      const actifsDe = (o: Pion | Batiment) => capacitesDe(e, o).filter((c) => c.declencheur === 'actif' && copiable(c));
      const aUnActif = (r: Ref) => { const o = objetDe(e, r); return !!o && o.uid !== t.source && actifsDe(o).length > 0 && !(('attaques' in o) && o.attaques > 0); };
      const cibles = designer(x, b.cible, copie ? 'Choisissez le bâtiment dont l\'actif est copié' : 'Choisissez le pion dont l\'actif est rejoué', { garder: aUnActif });
      const o = cibles.map((r) => objetDe(e, r)).find(Boolean);
      if (!o) return cibles;
      const actifs = actifsDe(o);
      // Chaque actif est nommé par sa ligne « Actif : » du texte de la carte (dans l'ordre des actifs de la traduction).
      const tous = capacitesDe(e, o).filter((c) => c.declencheur === 'actif');
      const lignes = (MODELES.get(o.modele)?.effet ?? '').split('\n').map((l) => l.trim()).filter((l) => /^Actif\s*:/i.test(l)).map((l) => l.replace(/^Actif\s*:\s*/i, ''));
      const libelleActif = (c: Capacite, i: number) => lignes[tous.indexOf(c)] ?? `Actif ${i + 1}`;
      const cap = actifs[actifs.length > 1 ? demander(x, { consigne: 'Choisissez l\'actif.', options: actifs.map((c, i) => ({ choix: String(i), libelle: libelleActif(c, i) })) }) : 0];
      if (b.payer_cout && aUnCoutRessources(cap)) {
        const cout = coutCapacite(cap, o);
        if (!peutPayer(e, j, cout)) { if (!t.engage) throw new ErreurRegle('Ressources insuffisantes pour cet actif.'); return cibles; }
        payer(e, j, cout);
      }
      if (copie) lancer(e, { joueur: j, modele: t.modele, source: t.source, capacite: cap, declencheur: 'actif', enTete: true }, ev);
      else lancer(e, { joueur: o.proprietaire, modele: o.modele, source: o.uid, capacite: cap, declencheur: 'actif', enTete: true }, ev);
      return cibles;
    }
    case 'au_choix': {
      // Le joueur choisit une des options ; ses briques s'appliquent ensuite (Tour à vapeur : repousser ou attirer).
      const options = (b.options as { libelle: string; effets: Brique[] }[]) ?? [];
      if (!options.length) return null;
      const k = options.length === 1 ? 0 : demander(x, { consigne: String(b.consigne ?? 'Choisissez l\'effet.'), options: options.map((z) => ({ choix: z.libelle, libelle: z.libelle })) });
      t.effets.splice(t.index + 1, 0, ...options[k].effets);
      return null;
    }
    case 'lancer_de': {
      const faces = valeur(x, b.faces);
      const r = de(e, faces);
      ev.push({ type: 'de', joueur: j, faces, resultat: r });
      const suite = (b.resultats as Record<string, Brique[]>)[String(r)] ?? [];
      t.effets.splice(t.index + 1, 0, ...suite);
      return null;
    }

    case 'immunite': {
      // En aura (Za'lelelele), lue par derive.ts (immunise) ; ici, l'immunité temporaire (Sanctuaire inviolable).
      if (t.declencheur === 'aura') return null;
      const cibles = designer(x, b.cible, 'Choisissez le pion protégé');
      const degats = b.degats === true ? 'tout' as const : b.degats === 'cases_infectees' ? 'cases_infectees' as const : null;
      for (const r of cibles) ajouterModificateur(x, r, { genre: 'immunite', degats, deplacementForce: !!b.deplacement_force }, b.duree);
      return cibles;
    }
    case 'copier_capacites': {
      const cibles = designer(x, b.source, 'Choisissez le pion dont les capacités sont copiées', { cible: false });
      const modele = cibles.map((r) => pionDe(e, r)).find(Boolean);
      const soi = objetSource(e, x.o);
      if (!modele || !soi || !('x' in soi)) return cibles;
      for (const cap of capacitesDe(e, modele)) {
        if (cap.declencheur === 'en_main' || cap.declencheur === 'jeu') continue;
        // propre : ces capacités deviennent les siennes ; il les perd comme celles de sa carte s'il est réduit au silence.
        ajouterModificateur(x, { pion: soi.uid }, { genre: 'capacite', capacite: structuredClone(cap), restants: null, propre: true }, null);
      }
      for (const mot of modele.base.motsCles) if (!soi.base.motsCles.includes(mot)) soi.base.motsCles.push(mot);
      return cibles;
    }
    case 'prendre_controle': {
      // Possession : le pion change de propriétaire, sans durée. Il reste sur sa case et garde son état (PV, bonus,
      // effets en cours) ; ses auras, les comptages et les sélecteurs suivent son nouveau propriétaire, et à sa mort sa
      // carte va au cimetière de celui qui le contrôle. Il peut agir dès ce tour, comme un pion qui vient d'être posé.
      const cibles = designer(x, b.cible, 'Choisissez le pion dont vous prenez le contrôle', { garder: (r) => { const p = pionDe(e, r); return !!p && !p.empereur && p.proprietaire !== j; } });
      for (const r of cibles) {
        const p = pionDe(e, r);
        if (!p) continue;
        p.proprietaire = j;
        p.aBouge = false; p.attaques = 0; p.actifUtilise = false; p.actifsUtilises = 0; p.deplaceApresAttaque = false;
        p.attaquesBonus = 0; p.deplacementsBonus = 0;
        p.caseDebutTour = { x: p.x, y: p.y };
        // Ses tours se comptent depuis la prise de contrôle (Désespoir : « votre deuxième prochain tour » est celui
        // de son nouveau propriétaire, pas le prochain tour de celui-ci ; audit du 13/12/2026).
        p.arriveTour = e.tour;
        if (p.passager) p.passager.proprietaire = j;
        ev.push({ type: 'modificateur', joueur: j, modele: t.modele, cible: { pion: p.uid }, genre: 'prise_de_controle' });
      }
      return cibles;
    }
    case 'invoquer_du_cimetiere':
    case 'jouer_gratuitement':
      return invoquerCarte(x, b);
    case 'reveler_empereur': {
      for (const q of joueursVises(t, b.joueur ?? 'adversaire')) {
        e.empereurRevele ??= [false, false];
        e.empereurRevele[q] = true;
        const vrai = e.pions.find((p) => p.proprietaire === q && p.empereur === 'vrai');
        if (vrai) ev.push({ type: 'empereur_revele', joueur: q, pion: vrai.uid });
      }
      return null;
    }
    case 'deplacer_piege': {
      // Les pièges que ce joueur voit : les siens, et ceux de l'adversaire s'il les voit (Navigatrice des brumes).
      const voit = auras(e, 'voir_pieges').some((a) => a.porteur.proprietaire === j);
      const pieges = e.pieges.filter((g) => g.proprietaire === j || voit);
      if (!pieges.length) { sansCible(x); return null; }
      const g = pieges[demander(x, { consigne: 'Choisissez le piège à déplacer.', options: pieges.map((z) => ({ case: { x: z.x, y: z.y } })) })];
      const n = valeur(x, b.cases ?? 1);
      const possibles = toutesLesCases(e)
        .filter((c) => Math.abs(c.x - g.x) + Math.abs(c.y - g.y) <= n && !(c.x === g.x && c.y === g.y))
        .filter((c) => !sansPiege(e, c) && caseLibre(e, c) && !piegeConnu(e, j, c));
      if (!possibles.length) { sansCible(x); return null; }
      const vers = possibles[demander(x, { consigne: 'Choisissez la nouvelle case du piège.', options: possibles.map((c) => ({ case: c })) })];
      const de0 = { x: g.x, y: g.y };
      g.x = vers.x; g.y = vers.y;
      ev.push({ type: 'piege_deplace', joueur: j, proprietaire: g.proprietaire, de: de0, vers: { ...vers } });
      return null;
    }
    case 'attaques_supplementaires':
    case 'agir_de_nouveau': {
      // « Peut se déplacer / attaquer de nouveau » : une attaque ou un déplacement de plus ce tour (true = 1). Le
      // déplacement gagné ne compte pas dans la limite de pions déplacés (voir partie.ts, deplacementBonus).
      const cibles = designer(x, b.cible ?? 'soi', 'Choisissez le pion');
      const nombre = (v: unknown) => (v === true ? 1 : v === false || v === undefined ? 0 : valeur(x, v));
      const attaques = b.brique === 'agir_de_nouveau' ? nombre(b.attaque) : valeur(x, b.nombre ?? 1);
      const deplacements = nombre(b.deplacement);
      for (const r of cibles) {
        const p = pionDe(e, r);
        if (!p) continue;
        p.attaquesBonus = (p.attaquesBonus ?? 0) + attaques;
        p.deplacementsBonus = (p.deplacementsBonus ?? 0) + deplacements;
      }
      return cibles;
    }
    case 'limite_deplacements': {
      // Jouée par un sort ou un actif (Silence) : la limite de pions déplacés du joueur passe à cette valeur, pour la
      // durée donnée (ce tour par défaut). En aura, lue en continu par derive.ts (deplacementsMax).
      const duree = b.duree ?? 'ce_tour';
      for (const q of joueursVises(t, b.joueur)) ajouterModificateur(x, { joueur: q }, { genre: 'limite_deplacements', valeur: valeur(x, b.valeur) }, duree);
      if (duree === 'ce_tour' && e.phase === 'actifs') ev.push({ type: 'sans_effet_utile', joueur: j, modele: t.modele, ...(t.source ? { source: t.source } : {}) });
      return null;
    }
    case 'avancer': {
      // Vers le camp adverse, en commençant par les pions les plus avancés pour qu'ils ne bloquent pas les autres.
      const cibles = designer(x, b.cible, 'Choisissez le pion qui avance');
      const n = valeur(x, b.cases ?? 1);
      // immobiles : les pions immobiles (pions bâtiments compris) avancent aussi (Marionnettes de chair).
      const pions = cibles.map((r) => pionDe(e, r)).filter((p): p is Pion => !!p && (!!b.immobiles || p.deplacement.cases > 0) && !p.interdits.includes('deplacer'));
      // vers « cible_attaque » : au lieu du camp adverse, vers la cible de l'attaque, ou vers la case qu'elle occupait
      // si elle en est morte (Traqueur de la meute).
      // vers « evenement » : vers l'objet de l'événement (Rotas Qhat : vers l'Empereur adverse qui vient de se déplacer).
      // vers « empereur_adverse_proche » : vers l'Empereur adverse le plus proche de chaque pion (Destruction, 21/12/2026).
      const versEmpereur = b.vers === 'empereur_adverse_proche';
      const versCible = b.vers === 'cible_attaque' || b.vers === 'evenement' || versEmpereur;
      const reference = b.vers === 'evenement' ? t.contexte.evenement : t.contexte.cibleAttaque;
      const vivante = versEmpereur
        ? e.pions.filter((q) => q.empereur && q.proprietaire !== j && q.pv > 0).flatMap((q) => casesDu(q))
        : versCible && reference ? casesDeRef(e, reference) : [];
      const but = vivante.length ? vivante : b.vers === 'evenement' || versEmpereur ? [] : (t.contexte.casesCibleAttaque ?? []);
      for (const p of pions.sort((a, c) => (a.proprietaire === 0 ? c.y - a.y : a.y - c.y))) {
        let dx = 0, dy = p.proprietaire === 0 ? 1 : -1;
        if (versCible) {
          if (!but.length) continue;
          const proche = but.reduce((a, c) => (Math.abs(c.x - p.x) + Math.abs(c.y - p.y) < Math.abs(a.x - p.x) + Math.abs(a.y - p.y) ? c : a));
          dx = Math.sign(proche.x - p.x); dy = Math.sign(proche.y - p.y);
          if (!dx && !dy) continue;
        }
        const de0 = { x: p.x, y: p.y };
        let k = 0;
        while (k < n && libre(e, p, p.x + dx, p.y + dy)) { p.x += dx; p.y += dy; k++; }
        // echanger_bloque (Marionnettes de chair, 16/12/2026) : un pion arrêté par un autre pion (de largeur 1, non Ancré
        // s'il est adverse) échange de place avec lui, puis continue d'avancer s'il lui reste des cases.
        while (b.echanger_bloque && k < n && p.largeur === 1) {
          const q = dansPlateau(e, p.x + dx, p.y + dy) ? pionEn(e, p.x + dx, p.y + dy) : undefined;
          if (!q || q === p || q.empereur || q.largeur !== 1 || (q.proprietaire !== j && q.motsCles.includes('Ancré')) || immunise(e, q, 'deplacement')) break;
          const dq = { x: q.x, y: q.y }, dp = { x: p.x, y: p.y };
          q.x = dp.x; q.y = dp.y; p.x = dq.x; p.y = dq.y; k++;
          ev.push({ type: 'echange_position', a: p.uid, b: q.uid });
          entrerCases(e, q, casesTraversees(e, q, dq, true), ev);
          while (k < n && libre(e, p, p.x + dx, p.y + dy)) { p.x += dx; p.y += dy; k++; }
        }
        // degats_poussee (Grande marée, Ödos, demande de Julian du 14/12/2026) : vos pions sont poussés en avant ; bloqués,
        // ils subissent les dégâts de la poussée bloquée, et le pion qui les arrête 1 de moins.
        const bloqueurs: Pion[] = [];
        if (b.degats_poussee && k < n) {
          for (const c of casesDu({ x: p.x + dx, y: p.y + dy, largeur: p.largeur })) {
            const q = dansPlateau(e, c.x, c.y) ? pionEn(e, c.x, c.y) : undefined;
            if (q && q !== p && !bloqueurs.includes(q)) bloqueurs.push(q);
          }
        }
        if (k > 0) {
          ev.push({ type: 'deplacement_force', pion: p.uid, de: de0, vers: { x: p.x, y: p.y } });
          entrerCases(e, p, casesTraversees(e, p, de0, false), ev);
          declencher(e, p, 'apres_deplacement', ev);
          signalerDeplacementEmpereur(e, p, ev);
        }
        if (b.degats_poussee && e.pions.includes(p)) degatsPousseeBloquee(e, p, n - k, bloqueurs, null, t.source ?? t.modele, ev);
        // attaquer_bloque (Rotas Qhat, 20/12/2026) : arrêté par un pion ou un Empereur adverse sur la case où il allait,
        // le pion l'attaque (ses dégâts, Riposte et Explosif comme une attaque). Cette attaque ne compte pas parmi les
        // siennes du tour : elle ne l'empêche ni d'attaquer ni d'utiliser son actif ensuite.
        // Comme une attaque ordinaire : pas pour un pion qui ne peut pas attaquer, ni contre un Empereur que le mal de
        // l'invocation épargne ; Conquérant prend la place du pion éliminé (22/12/2026, relecture du moteur).
        if (b.attaquer_bloque && k < n && e.pions.includes(p) && p.pv > 0 && p.atk > 0 && !p.interdits.includes('attaquer')) {
          const q = dansPlateau(e, p.x + dx, p.y + dy) ? pionEn(e, p.x + dx, p.y + dy) : undefined;
          if (q && q !== p && q.proprietaire !== p.proprietaire && q.pv > 0 && !empereurEpargne(e, p, q)) {
            const attaques = p.attaques;
            ev.push(...resoudreAttaque(e, p, { pion: q.uid }));
            p.attaques = attaques;
            conquerir(e, p, q, ev);
          }
        }
      }
      return cibles;
    }
    case 'voler': {
      // Port des bandits : jusqu'à « valeur » dollars passent de l'adversaire au joueur. Un adversaire sans dollar :
      // un actif qui n'a encore rien fait est refusé.
      const victime = e.joueurs[adversaire(j)];
      const n = b.ressource === 'dollars' ? Math.min(valeur(x, b.valeur), victime.dollars) : 0;
      if (n <= 0) { sansCible(x); return null; }
      victime.dollars -= n;
      e.joueurs[j].dollars += n;
      ev.push({ type: 'gain', joueur: j, ressource: 'dollars', valeur: n, ...(t.source ? { source: t.source } : {}) });
      return null;
    }
    case 'victoire': {
      // Désespoir : son propriétaire gagne la partie (capacité « au début de votre tour », donc si le pion est encore là).
      if (e.resultat) return null;
      e.resultat = { vainqueur: j, raison: `${MODELES.get(t.modele)?.nom ?? 'Un effet'} : son propriétaire gagne la partie.` };
      e.phase = 'terminee';
      ev.push({ type: 'fin_partie', resultat: e.resultat });
      return null;
    }
    case 'inverser_stats': {
      // Inversement : l'ATK et les PV actuels du pion (bonus en cours compris) changent de place, sans durée. Ses PV
      // maximum deviennent ses nouveaux PV ; à 0 PV, il est éliminé.
      const cibles = designer(x, b.cible, 'Choisissez le pion dont l\'attaque et la vie sont inversées');
      for (const r of cibles) {
        const p = pionDe(e, r);
        if (!p) continue;
        const atk = p.atk, pv = p.pv;
        p.base.atk += pv - atk;
        p.base.pvMax = Math.max(0, atk - p.bonusPv);
        p.pv = atk;
        ev.push({ type: 'stats', cible: p.uid, atk: pv - atk, pv: atk - pv });
      }
      return cibles;
    }
    case 'retour_en_main': {
      // Poison : le sort joué revient en main à la fin du tour (retoursEnMain, appelé par partie.ts) ; si_cible
      // « empereur » : seulement si la brique précédente a visé un Empereur.
      if (b.si_cible === 'empereur' && !(t.contexte.modelesPrecedents ?? []).includes('empereur')) return null;
      const carte = t.contexte.carteJouee;
      if (!carte || e.modificateurs.some((m) => m.effet.genre === 'retour_en_main' && m.effet.carte === carte)) return null;
      ajouterModificateur(x, { joueur: j }, { genre: 'retour_en_main', carte }, 'ce_tour');
      return null;
    }
    case 'invoquer_double': {
      // Leopold De Ponce : un faux exemplaire du pion source arrive sur une case libre, puis le joueur désigne en secret
      // la case du vrai. Les deux pions se désignent l'un l'autre (double) ; le vrai est celui qui porte la carte.
      const soi = objetSource(e, x.o);
      const m = soi ? MODELES.get(soi.modele) : undefined;
      if (!soi || !('x' in soi) || !m || soi.double) return null;
      const cases = casesEmplacement(x, b.ou).filter((c) => casesDu({ ...c, largeur: soi.largeur }).every((z) => caseLibre(e, z)));
      if (!cases.length) { sansCible(x); return null; }
      const [c] = choisirCases(x, cases, 1, `Choisissez la case du faux ${m.nom}`);
      const ici = { x: soi.x, y: soi.y };
      const vrai = demander(x, { consigne: `Où se trouve le vrai ${m.nom} ? Votre adversaire ne le saura pas.`, options: [{ case: ici }, { case: { ...c } }], secret: true });
      const autre = creerPion(e, pionDepuisModele(m, j, c, null));
      autre.double = soi.uid;
      soi.double = autre.uid;
      if (vrai === 1) { autre.carte = soi.carte; soi.carte = null; soi.leurre = true; } else autre.leurre = true;
      ev.push({ type: 'invocation', joueur: j, pion: autre.uid, modele: autre.modele, case: { ...c } });
      return [{ pion: autre.uid }];
    }
    case 'special': return executerSpecial(x, b);
    case 'rediriger_degats': {
      // En aura (Garde du corps), appliquée par combat.ts. Jouée par un sort (Pacte de sang) : le joueur choisit
      // le pion protégé, puis celui qui subit les dégâts à sa place.
      if (t.declencheur === 'aura') return null;
      const proteges = designer(x, b.de, 'Choisissez l\'Empereur protégé');
      if (!proteges.length) return null;
      const vers = designer(x, b.vers, 'Choisissez l\'Empereur adverse qui subit les dégâts à sa place').map((r) => pionDe(e, r)).find(Boolean);
      if (!vers) return null;
      for (const r of proteges) ajouterModificateur(x, r, { genre: 'redirection', vers: vers.uid }, b.duree);
      return proteges;
    }

    // Briques d'aura : appliquées en continu par derive.ts, combat.ts, geometrie.ts et partie.ts.
    case 'largeur': case 'bonus_degats': case 'bonus_pieges': case 'bloquer_rayon_x': case 'tir_allie_par_dessus': case 'traversable_allies': case 'bonus_traverse':
    case 'zone_deploiement': case 'voir_pieges': case 'reveler_main': case 'deplacement_special': case 'limite_actifs':
    case 'degats_continus': case 'attaque_soignante': case 'attaque_allies': case 'sans_limite_main': case 'seuil_pv': case 'sans_faux_empereur': case 'sans_fatigue': case 'atk_egale_pv':
    case 'degats_poussee_contre':
      return null;

    default:
      ev.push({ type: 'effet_non_implemente', joueur: j, source: t.source ?? t.modele, modele: t.modele, brique: b.brique });
      return null;
  }
}

/**
 * Un piège que ce joueur sait être sur cette case : un des siens, ou un de l'adversaire s'il voit les pièges
 * (Navigatrice des brumes). Les cases où poser ou déplacer un piège n'écartent que ceux-là : écarter aussi les pièges
 * cachés de l'adversaire révélait leur place (la case manquait à la liste proposée).
 */
function piegeConnu(e: Etat, j: IdJoueur, c: Case): boolean {
  return e.pieges.some((g) => g.x === c.x && g.y === c.y && (g.proprietaire === j || auras(e, 'voir_pieges').some((a) => a.porteur.proprietaire === j)));
}

/**
 * Conquérant (demande de Julian du 20/12/2026, « Vous prenez la place du pion éliminé ») : quand ce pion élimine par son
 * attaque le pion qu'il visait (pas un Empereur ni un bâtiment), il prend aussitôt sa place, de près comme de loin, si
 * elle est libre (un pion large tient sur toutes ses cases ; une case détruite seulement avec Vol). Ce n'est pas un des
 * déplacements du tour ; il entre sur sa nouvelle case (case infectée, piège, case fleurie), sans les cases entre deux.
 */
export function conquerir(e: Etat, p: Pion, visee: Pion | undefined, evenements: Evenement[]): void {
  if (!visee) return;
  // La victime, à 0 PV, n'est retirée du plateau qu'ensuite (retirerMorts) : sa case compte déjà comme libre.
  const eliminee = !e.pions.includes(visee) || visee.pv <= 0;
  if (!visee || visee.empereur || !eliminee || p.pv <= 0 || !e.pions.includes(p) || !aMotCle(p, 'Conquérant')) return;
  const arrivee = casesDu({ x: visee.x, y: visee.y, largeur: p.largeur });
  const libre = arrivee.every((c) => {
    if (!dansPlateau(e, c.x, c.y) || (estDetruite(e, c.x, c.y) && !aMotCle(p, 'Vol'))) return false;
    return e.pions.every((q) => q === p || q.pv <= 0 || !casesDu(q).some((d) => memeCase(c, d)));
  });
  if (!libre || (p.x === visee.x && p.y === visee.y)) return;
  const de = { x: p.x, y: p.y };
  p.x = visee.x; p.y = visee.y;
  evenements.push({ type: 'deplacement', pion: p.uid, de, vers: { x: p.x, y: p.y } });
  entrerCases(e, p, casesTraversees(e, p, de, true), evenements);
}
