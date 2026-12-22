// Vue filtrée : ce qu'un joueur a le droit de voir. Le serveur n'envoie jamais l'état complet :
// main adverse, vrai Empereur adverse, ordre des decks, cartes regardées par l'adversaire, pièges adverses,
// choix en cours de l'adversaire et graine restent cachés.

import { empereurParDefaut } from './decks-depart.ts';
import { auras, cacheA } from './derive.ts';
import { marionnettesActives, peutRenoncer } from './partie.ts';
import type {
  Batiment, Carte, Case, CaseCendree, Deck, DeckConstruit, Decision, Etat, Evenement, IdJoueur, Modificateur, OptionsRegles, Phase, Piege, Pion,
  ProductionEnAttente, Rail, Resultat,
} from './types.ts';

export interface VuePion extends Omit<Pion, 'empereur' | 'leurre'> {
  /** « inconnu » pour un Empereur adverse : seul son propriétaire sait lequel est le vrai. */
  empereur: 'vrai' | 'faux' | 'inconnu' | null;
  /**
   * Paire vrai / faux (Leopold De Ponce) : « inconnu » pour qui n'en est pas le propriétaire, tant que les deux pions
   * sont en jeu ; leur carte est alors cachée aussi (carte: null pour les deux). Le propriétaire voit true sur le faux.
   */
  leurre?: boolean | 'inconnu';
  /**
   * Pion sous un Ciel cendré de son propriétaire, vu par l'adversaire (ou un spectateur) : on sait qu'un pion est là,
   * rien de plus (ni carte, ni caractéristiques, ni mots-clés, ni s'il est un Empereur).
   */
  cache?: boolean;
}

export interface VueJoueurPublic {
  tailleMain: number;
  cimetiere: Carte[];
  dollars: number;
  faveurs: Record<Deck, number>;
  /** Dernier tour où un de ses Empereurs a subi des dégâts (public : sert au coût de la Sangsue Géante). */
  empereurBlesseTour?: number;
  /** Main révélée par un effet (Révélation permanente…), sinon null. */
  mainRevelee: Carte[] | null;
  /**
   * Dos des cartes de la main, une entrée par carte (sa longueur vaut tailleMain) : la divinité du deck pour son
   * propriétaire ; null (le dos du joueur, sans couleur) pour l'adversaire et les spectateurs (étape 7 : on ne sait pas
   * quelle couleur joue l'adversaire).
   */
  dosMain: (Deck | null)[];
}

/** Deck d'un joueur dans la vue : pour l'adversaire, ni ses cartes, ni son nom, ni sa divinité (null), seulement son Empereur. */
export type VueDeck = Omit<DeckConstruit, 'divinite'> & { divinite: Deck | null };

export interface Vue {
  /** Joueur à qui la vue est destinée (null : spectateur). */
  moi: IdJoueur | null;
  options: Omit<OptionsRegles, 'decksConstruits'> & { decksConstruits: [VueDeck, VueDeck] | null };
  tour: number;
  joueurActif: IdJoueur;
  premierJoueur: IdJoueur;
  phase: Phase;
  /**
   * Nombre de cartes du deck de chaque joueur, sa divinité (null pour celle de l'adversaire jusqu'à la fin de la
   * partie), et les joueurs qui n'ont pas encore fait leur mulligan. Les cartes Empereur sont publiques : leurs deux
   * pions sont sur le plateau.
   */
  construits: { piles: [number, number]; divinites: [Deck | null, Deck | null]; empereurs: [string, string]; mulligan: [boolean, boolean] };
  /** Pioche en cours : les cartes ne sont visibles que de celui qui pioche (et sa divinité aussi). */
  pioche: { joueur: IdJoueur; deck: Deck | null; nombre: number; cartes: Carte[] | null } | null;
  piocheFaite: boolean;
  empereursPlaces: [boolean, boolean];
  productionEnAttente: ProductionEnAttente[];
  pions: VuePion[];
  batiments: Batiment[];
  joueurs: [VueJoueurPublic, VueJoueurPublic];
  main: Carte[];
  pionsDeplaces: string[];
  /** Actifs de pions et de bâtiments utilisés ce tour par le joueur actif. */
  actifsDuTour: { pions: number; batiments: number };
  casesDetruites: Case[];
  casesInfectees: Case[];
  /** Cases sous un Ciel cendré (Khim Tay), avec le joueur qui les a cendrées. */
  casesCendrees: CaseCendree[];
  /** Cases fleuries (Filitus). */
  casesFleuries: Case[];
  /** Pièges visibles : les siens (et ceux de l'adversaire si un effet les montre). */
  pieges: Piege[];
  modificateurs: Modificateur[];
  /** Choix demandé à ce joueur. */
  decision: Decision | null;
  /** Rails posés (Renanda). */
  rails: Rail[];
  /** Marionnettes de chair : ce joueur fait en ce moment les déplacements du joueur actif. */
  controle: boolean;
  /** Un choix est attendu de l'autre joueur. */
  attente: { joueur: IdJoueur; modele: string } | null;
  /** Quêtes apparues (une quête encore cachée n'est envoyée à personne), avec l'avancement de chaque joueur. */
  quetes: VueQuete[];
  resultat: Resultat | null;
  nombreActions: number;
  /** Le joueur peut annuler l'actif dont il choisit la cible (Etat.renonciation). */
  peutRenoncer?: boolean;
}

/** Une quête visible : son modèle (nom, cartes, récompenses) se lit dans QUETES (src/moteur/quetes.ts). */
export interface VueQuete {
  id: string;
  /** Modèles des cartes de la quête déjà joués, par joueur. */
  jouees: [string[], string[]];
  terminee: [boolean, boolean];
}

/** Le joueur voit-il les pièges adverses (aura voir_pieges) ? */
function voitPieges(e: Etat, moi: IdJoueur): boolean {
  return auras(e, 'voir_pieges').some((a) => a.porteur.proprietaire === moi);
}

function mainRevelee(e: Etat, j: IdJoueur): boolean {
  return auras(e, 'reveler_main').some((a) => (a.b.joueur === 'adversaire' ? a.porteur.proprietaire !== j : a.porteur.proprietaire === j));
}

export function vuePour(e: Etat, moi: IdJoueur | null): Vue {
  const finie = e.resultat !== null;
  const voit = moi !== null && voitPieges(e, moi);
  // Étape 7 (demande de Julian) : on ne sait pas quelle couleur joue l'adversaire. Ni la divinité de son deck, ni son
  // nom (« La Peste rouge » la dirait), ni le dos de ses cartes ; ils se révèlent à la fin de la partie.
  const connu = (i: number) => i === moi || finie;
  const divinite = (i: number): Deck | null => (connu(i) ? e.construits.divinites[i] : null);
  const cache = (p: Pion) => cacheA(e, p, regard(p, moi));
  const caches = pionsCaches(e, moi);
  return {
    moi,
    // Le contenu du deck adverse reste caché : seul son Empereur, public, est montré.
    options: {
      ...e.options,
      decksConstruits: e.options.decksConstruits
        ? e.options.decksConstruits.map((d, i) => (i === moi ? d : {
          divinite: connu(i) ? d.divinite : null, cartes: [], ...(d.nom && connu(i) ? { nom: d.nom } : {}), ...(d.empereur ? { empereur: d.empereur } : {}),
        })) as [VueDeck, VueDeck]
        : null,
    },
    tour: e.tour,
    joueurActif: e.joueurActif,
    premierJoueur: e.premierJoueur,
    phase: e.phase,
    construits: {
      piles: [e.construits.piles[0].length, e.construits.piles[1].length], divinites: [divinite(0), divinite(1)], empereurs: e.construits.empereurs ?? [empereurParDefaut(), empereurParDefaut()], mulligan: e.construits.mulligan,
    },
    pioche: e.pioche && {
      joueur: e.pioche.joueur, deck: connu(e.pioche.joueur) ? e.pioche.deck : null, nombre: e.pioche.cartes.length,
      cartes: e.pioche.joueur === moi ? e.pioche.cartes : null,
    },
    piocheFaite: e.piocheFaite,
    empereursPlaces: e.empereursPlaces,
    productionEnAttente: e.productionEnAttente,
    pions: e.pions.map((p): VuePion => (!finie && cache(p) ? pionCache(p) : {
      ...p,
      empereur: p.empereur && (p.proprietaire === moi || finie || e.empereurRevele?.[p.proprietaire] ? p.empereur : 'inconnu'),
      // Le vrai et le faux Leopold sont identiques pour l'adversaire et les spectateurs : ni marque, ni carte.
      ...(p.double && p.proprietaire !== moi && !finie ? { leurre: 'inconnu' as const, carte: null } : {}),
    })),
    batiments: e.batiments,
    joueurs: e.joueurs.map((j, i) => ({
      tailleMain: j.main.length, cimetiere: j.cimetiere, dollars: j.dollars, faveurs: j.faveurs,
      ...(j.empereurBlesseTour !== undefined ? { empereurBlesseTour: j.empereurBlesseTour } : {}),
      mainRevelee: i !== moi && mainRevelee(e, i as IdJoueur) ? j.main : null,
      dosMain: j.main.map(() => divinite(i)),
    })) as [VueJoueurPublic, VueJoueurPublic],
    main: moi === null ? [] : e.joueurs[moi].main,
    pionsDeplaces: e.pionsDeplaces,
    actifsDuTour: e.actifsDuTour ?? { pions: 0, batiments: 0 },
    casesDetruites: e.casesDetruites,
    casesInfectees: e.casesInfectees,
    casesCendrees: e.casesCendrees ?? [],
    casesFleuries: e.casesFleuries ?? [],
    pieges: e.pieges.filter((p) => p.proprietaire === moi || voit || finie),
    modificateurs: e.modificateurs.filter((m) => (!('joueur' in m.cible) || m.cible.joueur === moi || m.effet.genre !== 'reduction')
      && !('pion' in m.cible && caches.has(m.cible.pion))),
    rails: e.rails ?? [],
    controle: moi !== null && marionnettesActives(e) && e.marionnettes!.lanceur === moi,
    // L'origine d'un choix n'est pas dite quand ce pion est caché à ce joueur (Ciel cendré).
    decision: e.decision && e.decision.joueur === moi
      ? (e.decision.source && caches.has(e.decision.source) ? (({ source: _s, ...d }) => d)(e.decision) : e.decision) : null,
    attente: e.decision && e.decision.joueur !== moi
      ? { joueur: e.decision.joueur, modele: e.decision.source && caches.has(e.decision.source) ? '?' : e.decision.modele } : null,
    quetes: Object.entries(e.quetes ?? {}).filter(([, q]) => q.revelee).map(([id, q]) => ({ id, jouees: q.jouees, terminee: q.terminee })),
    resultat: e.resultat,
    nombreActions: e.historique.length,
    peutRenoncer: peutRenoncer(e, moi),
  };
}

const CACHEE: Carte = { uid: '?', modele: '?' };

/** Ciel cendré : le joueur qui regarde ce pion (un spectateur voit ce que voit l'adversaire du propriétaire). */
const regard = (p: Pion, moi: IdJoueur | null): IdJoueur => moi ?? (p.proprietaire === 0 ? 1 : 0);

/** Les pions qu'un Ciel cendré cache à ce joueur (aucun une fois la partie finie). */
export function pionsCaches(e: Etat, moi: IdJoueur | null): Set<string> {
  if (e.resultat !== null) return new Set();
  return new Set(e.pions.filter((p) => cacheA(e, p, regard(p, moi))).map((p) => p.uid));
}

const IMMOBILE = { cases: 0, directions: [], saut: false };

/**
 * Pion caché par un Ciel cendré : sa place, sa largeur et son propriétaire restent connus (il bloque et peut être
 * attaqué), tout le reste est effacé. Ses PV sont donnés à 1, sans signification.
 */
function pionCache(p: Pion): VuePion {
  return {
    uid: p.uid, modele: '?', nom: 'Pion caché', proprietaire: p.proprietaire, x: p.x, y: p.y, largeur: p.largeur,
    atk: 0, pv: 1, pvMax: 1, deplacement: IMMOBILE, portee: IMMOBILE, motsCles: [], types: [], carte: null, empereur: null,
    aBouge: p.aBouge, attaques: p.attaques, actifUtilise: false,
    base: { atk: 0, pvMax: 1, deplacement: IMMOBILE, portee: IMMOBILE, motsCles: [], types: [] },
    bonusPv: 0, silence: false, interdits: [], modes: [], deplaceApresAttaque: false, cumuls: {}, blessePar: null,
    attaquesBonus: 0, deplacementsBonus: 0, passager: null, arriveTour: p.arriveTour, cache: true,
  };
}

/**
 * Retire des événements ce que le joueur ne doit pas voir (cartes piochées ou gardées par l'adversaire, pièges adverses,
 * et, avec l'état de la partie, ce qui touche un pion qu'un Ciel cendré lui cache).
 */
export function evenementsPour(evenements: Evenement[], moi: IdJoueur | null, e?: Etat): Evenement[] {
  const caches = e ? pionsCaches(e, moi) : new Set<string>();
  const cendre = caches.size ? evenements.flatMap((ev) => sousCendre(ev, caches)) : evenements;
  return cendre.map((ev) => {
    if (ev.type === 'carte_gardee' && ev.joueur !== moi) return { ...ev, deck: null, carte: CACHEE };
    if (ev.type === 'pioche_effet' && ev.joueur !== moi) return { ...ev, deck: null, carte: CACHEE };
    if ((ev.type === 'cartes_regardees' || ev.type === 'deck_reordonne') && ev.joueur !== moi) return { ...ev, deck: null };
    if (ev.type === 'main_depart' && ev.joueur !== moi) return { ...ev, cartes: ev.cartes.map(() => CACHEE) };
    if (ev.type === 'mulligan' && ev.joueur !== moi) return { ...ev, rendues: ev.rendues.map(() => CACHEE), recues: ev.recues.map(() => CACHEE) };
    if (ev.type === 'piege_pose' && ev.joueur !== moi) return { ...ev, case: null };
    if (ev.type === 'piege_deplace' && ev.joueur !== moi && ev.proprietaire !== moi) return { ...ev, de: null, vers: null };
    if (ev.type === 'choix' && ev.joueur !== moi && ev.option && 'carte' in ev.option) return { ...ev, option: null };
    // Choix secret (où est le vrai Leopold) : la réponse n'est montrée qu'à celui qui a choisi.
    if (ev.type === 'choix' && ev.joueur !== moi && ev.secret) return { ...ev, option: null };
    if (ev.type === 'echange_cartes' && moi === null) return { ...ev, donnee: CACHEE, recue: CACHEE };
    // Bac à sable : la carte donnée en main reste cachée aux autres.
    if (ev.type === 'bac_a_sable' && ev.ordre.op === 'main' && ev.ordre.pour !== moi) return { ...ev, ordre: { ...ev.ordre, modele: '?' } };
    return ev;
  });
}

/**
 * Ciel cendré (22/12/2026, demande de Julian) : un événement qui dirait la carte, les caractéristiques, les mots-clés
 * ou les effets d'un pion caché à ce joueur perd ce qu'il dirait (modèle « ? ») ou disparaît. Restent ce que le
 * plateau montre déjà : qu'il est là, qu'il bouge, qu'il attaque ou est attaqué, qu'il meurt (sa carte va alors au
 * cimetière, public). Les caches sont ceux de l'état après l'action.
 */
function sousCendre(ev: Evenement, caches: Set<string>): Evenement[] {
  const c = (uid: string | null | undefined) => !!uid && caches.has(uid);
  switch (ev.type) {
    case 'capacite': return c(ev.source) ? [{ ...ev, modele: '?' }] : [ev];
    case 'effet_non_implemente': return c(ev.source) ? [{ ...ev, modele: '?' }] : [ev];
    case 'sans_cible': case 'sans_effet_utile': return c(ev.source) ? [{ ...ev, modele: '?' }] : [ev];
    case 'choix': return c(ev.source) ? [{ ...ev, modele: '?', option: null }] : [ev];
    case 'modificateur': return 'pion' in ev.cible && c(ev.cible.pion) ? [] : c(ev.source) ? [{ ...ev, modele: '?' }] : [ev];
    case 'carte_jouee': return c(ev.pion) ? [{ ...ev, carte: CACHEE }] : [ev];
    case 'invocation': return c(ev.pion) ? [{ ...ev, modele: '?' }] : [ev];
    case 'transformation': return c(ev.pion) ? [] : [ev];
    // Ses PV, ses bonus, ses mots-clés et ses types ne se lisent pas : un coup reçu dirait Bouclier, Blindé ou ses PV.
    case 'stats': case 'mot_cle': case 'types': case 'soin': case 'perte_pv': return c(ev.cible) ? [] : [ev];
    case 'degats': return c(ev.victime) ? [] : [ev];
    default: return [ev];
  }
}

/**
 * État partiel reconstruit depuis une vue, pour calculer des indications côté navigateur (cases de déplacement,
 * cibles, cases de pose, coûts). Les cartes des decks y sont inconnues et la main adverse vide : le serveur reste
 * seul juge des actions.
 */
export function etatPourIndices(v: Vue): Etat {
  // Une divinité cachée (celle de l'adversaire) n'a pas d'usage pour ces indications : une valeur quelconque suffit.
  const divinite = (d: Deck | null): Deck => d ?? 'khim_tay';
  const options: OptionsRegles = {
    ...v.options,
    decksConstruits: v.options.decksConstruits ? v.options.decksConstruits.map((d) => ({ ...d, divinite: divinite(d.divinite) })) as [DeckConstruit, DeckConstruit] : null,
  };
  return {
    version: 2, options, graine: 0, hasard: 0, tour: v.tour, joueurActif: v.joueurActif, premierJoueur: v.premierJoueur,
    phase: v.phase, pioche: null, piocheFaite: v.piocheFaite, empereursPlaces: v.empereursPlaces,
    productionEnAttente: v.productionEnAttente,
    pions: v.pions.map((p) => ({ ...p, empereur: p.empereur === 'inconnu' ? 'faux' : p.empereur, leurre: p.leurre === 'inconnu' ? false : p.leurre })),
    batiments: v.batiments,
    joueurs: v.joueurs.map((j, i) => ({ main: i === v.moi ? v.main : [], cimetiere: j.cimetiere, dollars: j.dollars, faveurs: j.faveurs, empereurBlesseTour: j.empereurBlesseTour })) as Etat['joueurs'],
    pionsDeplaces: v.pionsDeplaces, casesDetruites: v.casesDetruites, casesInfectees: v.casesInfectees, casesCendrees: v.casesCendrees ?? [], casesFleuries: v.casesFleuries ?? [], resultat: v.resultat,
    pieges: v.pieges, modificateurs: v.modificateurs, file: [], limites: {}, actifsDuTour: v.actifsDuTour ?? { pions: 0, batiments: 0 }, decision: v.decision, rails: v.rails,
    marionnettes: v.controle && v.moi !== null ? { lanceur: v.moi, tour: v.tour, fini: false } : null,
    quetes: Object.fromEntries((v.quetes ?? []).map((q) => [q.id, { revelee: true, jouees: q.jouees, terminee: q.terminee }])),
    prochainUid: 0, historique: [],
    // Les decks ne contiennent que des cartes inconnues, en nombre exact (pour savoir si l'on peut piocher).
    construits: {
      piles: [0, 1].map((j) => Array.from({ length: v.construits.piles[j] }, (_, i) => ({ uid: `?${j}-${i}`, modele: '?' }))) as [Carte[], Carte[]],
      divinites: [divinite(v.construits.divinites[0]), divinite(v.construits.divinites[1])], empereurs: v.construits.empereurs, mulligan: v.construits.mulligan,
    },
  };
}
