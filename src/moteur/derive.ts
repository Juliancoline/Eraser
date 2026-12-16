// Valeurs en vigueur des pions et des bâtiments : caractéristiques propres (base), plus les effets temporaires
// (modificateurs) et les auras des cartes en jeu. Recalculées après chaque effet.

import { JETONS, MODELES } from './cartes.ts';
import { candidats, lireSelecteur, pionDe, batimentDe } from './selection.ts';
import type { Origine } from './selection.ts';
import type { Batiment, Brique, Capacite, Carte, Deck, Etat, Evenement, IdJoueur, MotCle, Mouvement, Pion } from './types.ts';

/** Capacités en vigueur d'un pion ou d'un bâtiment : celles de sa carte (sauf Silence) et celles données par un effet. */

/**
 * Numéro de tour montré aux joueurs (demande de Julian du 15/12/2026) : un tour compte les deux joueurs. Le moteur
 * numérote chaque tour de joueur (etat.tour : 1 pour le premier joueur, 2 pour le second, 3 pour le premier…) et s'en
 * sert pour les durées ; l'affichage passe au tour 2 quand les deux joueurs ont joué. 0 : mise en place.
 */
export const tourAffiche = (tour: number): number => Math.ceil(tour / 2);

export function capacitesDe(e: Etat, o: Pion | Batiment): Capacite[] {
  const silence = 'silence' in o && o.silence;
  // Un bâtiment devenu pion (Éveil des pierres) garde sa production et son actif (réponse de Julian).
  let propres = silence ? [] : (MODELES.get(o.modele)?.capacites ?? JETONS.get(o.modele)?.capacites ?? []);
  // Empereurs (cartes Empereur, 13/12/2026) : les deux Empereurs d'un joueur ont toutes les capacités de sa carte,
  // sauf celles « au début de votre tour » et « à la fin de votre tour », qui ne jouent qu'une fois par tour (sinon
  // « gagnez 1 faveur » en donnerait 2) : elles sont portées par le premier de ses Empereurs encore en jeu et non
  // réduit au silence. Ce premier est le plus proche de sa rangée 1 (ordre de création), vrai ou faux : rien ne trahit
  // lequel est le vrai.
  if ('empereur' in o && o.empereur && propres.length) {
    const porteur = e.pions.find((p) => p.empereur && p.proprietaire === o.proprietaire && !p.silence);
    if (porteur !== o) propres = propres.filter((c) => c.declencheur !== 'debut_tour' && c.declencheur !== 'fin_tour');
  }
  const donnees = e.modificateurs
    .filter((m) => m.effet.genre === 'capacite' && !(silence && m.effet.propre) && (('pion' in m.cible && m.cible.pion === o.uid) || ('batiment' in m.cible && m.cible.batiment === o.uid)))
    .map((m) => (m.effet as { capacite: Capacite }).capacite);
  return [...propres, ...donnees];
}

/** Briques d'aura actives sur le plateau, avec l'objet qui les porte. */
export function auras(e: Etat, brique?: string): { porteur: Pion | Batiment; b: Brique; origine: Origine }[] {
  const resultat: { porteur: Pion | Batiment; b: Brique; origine: Origine }[] = [];
  for (const porteur of [...e.pions, ...e.batiments]) {
    for (const cap of capacitesDe(e, porteur)) {
      if (cap.declencheur !== 'aura' || !conditionAura(e, porteur, cap.condition)) continue;
      for (const b of cap.effets) {
        if (brique && b.brique !== brique) continue;
        resultat.push({ porteur, b, origine: { joueur: porteur.proprietaire, source: porteur.uid, modele: porteur.modele, contexte: { precedentes: [] } } });
      }
    }
  }
  return resultat;
}

/**
 * Condition d'une aura, lue en continu : « faux_empereur_elimine » (Kysös : un Faux-Empereur de son propriétaire a
 * été éliminé), « autre_allie_stats_min » (Pousse de Golem : un autre pion allié, d'une autre carte, a au moins ces
 * ATK et PV ; ceux d'un pion de la même carte ne comptent pas, pour que deux Pousses ne se donnent pas le bonus
 * l'une à l'autre).
 */
function conditionAura(e: Etat, porteur: Pion | Batiment, cond: Record<string, unknown> | undefined): boolean {
  if (!cond) return true;
  if (cond.faux_empereur_elimine && !e.joueurs[porteur.proprietaire].fauxEmpereurElimine) return false;
  // Khim Tay - la Vie et la Mort (16/12/2026) : « si votre deck est vide ».
  if (cond.deck_vide !== undefined && ((e.construits?.piles[porteur.proprietaire].length ?? 1) === 0) !== cond.deck_vide) return false;
  const s = cond.autre_allie_stats_min as { atk?: number; pv?: number } | undefined;
  if (s && !e.pions.some((p) => p.proprietaire === porteur.proprietaire && !p.empereur && p.uid !== porteur.uid
    && p.modele !== porteur.modele && p.atk >= (s.atk ?? 0) && p.pv >= (s.pv ?? 0))) return false;
  return true;
}

/** Cibles d'une aura (« vos autres pions Humains », « soi »…). */
export function ciblesAura(e: Etat, a: { b: Brique; origine: Origine }, cle = 'cible'): (Pion | Batiment)[] {
  const sel = lireSelecteur(a.b[cle]);
  if (sel.qui === 'soi') {
    const s = e.pions.find((p) => p.uid === a.origine.source) ?? e.batiments.find((b) => b.uid === a.origine.source);
    return s ? [s] : [];
  }
  return candidats(e, a.origine, sel).map((r) => pionDe(e, r) ?? batimentDe(e, r)).filter((x): x is Pion | Batiment => !!x);
}

/**
 * Nombre de pions qu'un joueur peut déplacer pendant son tour : l'option de règle deplacementsParTour, relevée par
 * la brique limite_deplacements (jouée : effet temporaire sur le joueur ; en aura : tant que la carte est en jeu).
 */
export function deplacementsMax(e: Etat, j: IdJoueur): number {
  let max = e.options.deplacementsParTour;
  for (const m of e.modificateurs) {
    if (m.effet.genre === 'limite_deplacements' && 'joueur' in m.cible && m.cible.joueur === j) max = Math.max(max, m.effet.valeur);
  }
  for (const a of auras(e, 'limite_deplacements')) if (a.porteur.proprietaire === j) max = Math.max(max, Number(a.b.valeur) || 0);
  return max;
}

/**
 * Nombre d'actifs de pions ou de bâtiments qu'un joueur peut utiliser par tour (null : pas de limite) : l'option de
 * règle, relevée par l'aura limite_actifs (La Bourde : 3 actifs de bâtiment). Chaque pion ou bâtiment reste limité
 * par ses propres utilisations (voir partie.ts, raisonNePeutPasActiver).
 */
export function limiteActifs(e: Etat, j: IdJoueur, genre: 'pions' | 'batiments'): number | null {
  const base = genre === 'pions' ? e.options.actifsPionsParTour : e.options.actifsBatimentsParTour;
  if (base === null || base === undefined) return null;
  let max = base;
  for (const a of auras(e, 'limite_actifs')) {
    const v = a.b[genre];
    if (a.porteur.proprietaire === j && typeof v === 'number') max = Math.max(max, v);
  }
  return max;
}

/**
 * Taille de main au-delà de laquelle un joueur défausse à la fin de son tour : l'option tailleMainMax, ou aucune
 * limite (Infinity) si une de ses cartes en jeu porte l'aura sans_limite_main (Naäs, Gardienne de la Lune).
 */
export function tailleMainMaxDe(e: Etat, j: IdJoueur): number {
  return auras(e, 'sans_limite_main').some((a) => a.porteur.proprietaire === j) ? Infinity : e.options.tailleMainMax;
}

/**
 * Main pleine (demande de Julian du 14/12/2026, à la manière de Hearthstone ; option mainPleineDetruite) : le joueur a
 * déjà tailleMainMax cartes en main. Sans l'option (parties d'avant), la main n'est jamais pleine : on défausse à la fin
 * du tour.
 */
export function mainPleine(e: Etat, j: IdJoueur): boolean {
  return !!e.options.mainPleineDetruite && e.joueurs[j].main.length >= tailleMainMaxDe(e, j);
}

/**
 * Une carte arrive dans la main d'un joueur (pioche, reprise, récompense de quête). Main pleine : elle est détruite
 * avant d'y arriver, va au cimetière de son joueur et se montre aux deux joueurs (événement carte_detruite). Vrai si
 * elle est arrivée en main.
 */
export function prendreEnMain(e: Etat, j: IdJoueur, carte: Carte, ev: Evenement[], origine: 'pioche' | 'reprise' | 'quete' = 'pioche'): boolean {
  if (mainPleine(e, j)) {
    e.joueurs[j].cimetiere.push(carte);
    ev.push({ type: 'carte_detruite', joueur: j, carte, origine });
    return false;
  }
  e.joueurs[j].main.push(carte);
  return true;
}

const visePion = (cible: { pion: string } | { batiment: string } | { joueur: IdJoueur }, uid: string) => 'pion' in cible && cible.pion === uid;

export function recalculer(e: Etat): void {
  for (const p of e.pions) {
    p.silence = e.modificateurs.some((m) => m.effet.genre === 'silence' && visePion(m.cible, p.uid));
  }
  statistiquesVariables(e);
  const bonus = new Map<string, { atk: number; pv: number; deplacement: number; portee: number; ajout: Set<MotCle>; retrait: Set<MotCle>; interdits: Set<string>; modes: Set<string>; limite: number | null }>();
  const de = (uid: string) => {
    let b = bonus.get(uid);
    if (!b) bonus.set(uid, b = { atk: 0, pv: 0, deplacement: 0, portee: 0, ajout: new Set(), retrait: new Set(), interdits: new Set(), modes: new Set(), limite: null });
    return b;
  };

  for (const m of e.modificateurs) {
    if (!('pion' in m.cible) && !('batiment' in m.cible)) continue;
    const uid = 'pion' in m.cible ? m.cible.pion : m.cible.batiment;
    const b = de(uid);
    const f = m.effet;
    if (f.genre === 'stats') { b.atk += f.atk ?? 0; b.pv += f.pv ?? 0; b.deplacement += f.deplacement ?? 0; b.portee += f.portee ?? 0; }
    if (f.genre === 'mot_cle') b.ajout.add(f.mot);
    if (f.genre === 'retirer_mot_cle') b.retrait.add(f.mot);
    if (f.genre === 'interdire') f.actions.forEach((a) => b.interdits.add(a));
    if (f.genre === 'limiter_deplacement') b.limite = Math.min(b.limite ?? Infinity, f.cases);
  }

  // Auras : un bonus « non cumulable » ne compte qu'une fois par carte d'origine.
  const dejaCompte = new Set<string>();
  for (const a of auras(e)) {
    const { b } = a;
    if (b.brique === 'modifier_stats') {
      for (const c of ciblesAura(e, a)) {
        const cle = `${a.origine.modele}:${c.uid}`;
        if (b.non_cumulable && dejaCompte.has(cle)) continue;
        dejaCompte.add(cle);
        const x = de(c.uid);
        const v = (z: unknown) => valeurAura(e, a.porteur.proprietaire, z);
        x.atk += v(b.atk); x.pv += v(b.pv); x.deplacement += v(b.deplacement); x.portee += v(b.portee);
      }
    } else if (b.brique === 'donner_mot_cle') {
      for (const c of ciblesAura(e, a)) de(c.uid).ajout.add(b.mot_cle as MotCle);
    } else if (b.brique === 'retirer_mot_cle') {
      for (const c of ciblesAura(e, a)) de(c.uid).retrait.add(b.mot_cle as MotCle);
    } else if (b.brique === 'interdire') {
      const condition = b.condition as { cible_zone?: string } | undefined;
      for (const c of ciblesAura(e, a)) {
        for (const action of b.actions as string[]) de(c.uid).interdits.add(condition?.cible_zone === 'adjacent' && action === 'attaquer' ? 'attaquer_adjacent' : action);
      }
    } else if (b.brique === 'deplacement_special') {
      // « traverser » (Ionde des jungles) : le pion traverse les jetons de ce modèle comme s'il avait Vol.
      const mode = b.mode === 'traverser' ? `traverser:${b.jeton}` : String(b.mode);
      for (const c of ciblesAura(e, a)) de(c.uid).modes.add(mode);
    } else if (b.brique === 'attaque_soignante') {
      // Khim Tay - la Vie et la Mort : ses attaques peuvent viser un pion allié blessé, qu'elles soignent (combat.ts).
      for (const c of ciblesAura(e, a)) de(c.uid).modes.add('soigne_allies');
    } else if (b.brique === 'attaque_allies') {
      // Fidèle d'Héra (16/12/2026) : ses attaques peuvent viser les pions alliés, qu'elles blessent (geometrie.ts).
      for (const c of ciblesAura(e, a)) de(c.uid).modes.add('attaque_allies');
    } else if (b.brique === 'atk_egale_pv') {
      // Eraserias - Destructeur de planète (16/12/2026) : son ATK est égale à ses PV (plus ses bonus d'ATK).
      for (const c of ciblesAura(e, a)) de(c.uid).modes.add('atk_egale_pv');
    } else if (b.brique === 'limiter_deplacement') {
      for (const c of ciblesAura(e, a)) { const x = de(c.uid); x.limite = Math.min(x.limite ?? Infinity, Number(b.cases)); }
    }
  }

  for (const p of e.pions) {
    const b = bonus.get(p.uid);
    const base = p.base;
    // Silence (réponse de Julian) : le pion perd tous ses mots-clés, y compris ceux donnés par d'autres cartes.
    const mots = new Set<MotCle>(p.silence ? [] : base.motsCles);
    if (!p.silence) b?.ajout.forEach((m) => mots.add(m));
    b?.retrait.forEach((m) => mots.delete(m));
    p.motsCles = [...mots];
    p.atk = Math.max(0, base.atk + (b?.atk ?? 0));
    const cases = avecBonus(base.deplacement, b?.deplacement ?? 0).cases;
    p.deplacement = { ...base.deplacement, cases: b?.limite !== null && b?.limite !== undefined ? Math.min(cases, b.limite) : cases };
    p.portee = avecBonus(base.portee, b?.portee ?? 0);
    p.types = [...base.types];
    p.interdits = b ? [...b.interdits] : [];
    p.modes = b ? [...b.modes] : [];
    appliquerBonusPv(p, b?.pv ?? 0, base.pvMax);
    if (p.modes.includes('atk_egale_pv')) p.atk = Math.max(0, p.pv + (b?.atk ?? 0));
  }
  for (const bat of e.batiments) appliquerBonusPv(bat, bonus.get(bat.uid)?.pv ?? 0, bat.pvMaxBase);
}

/**
 * Déplacement ou portée avec un bonus (ou un malus) de cases. Un bonus ne change rien à un saut en L, ni à un pion
 * immobile ou sans portée (aucune direction).
 */
export function avecBonus(m: Mouvement, bonus: number): Mouvement {
  if (!bonus || m.saut || m.cases === 0 || m.directions.length === 0) return m;
  return { ...m, cases: Math.max(0, m.cases + bonus) };
}

/** Un bonus de PV qui apparaît ajoute aussi des PV ; s'il disparaît, les PV sont ramenés au nouveau maximum. */
function appliquerBonusPv(o: Pion | Batiment, bonusPv: number, pvMaxBase: number): void {
  const delta = bonusPv - o.bonusPv;
  o.pvMax = pvMaxBase + bonusPv;
  if (delta > 0) o.pv += delta;
  o.pv = Math.min(o.pv, o.pvMax);
  o.bonusPv = bonusPv;
}

/**
 * Immunités (Sanctuaire inviolable, Za'lelelele) : « degats » = tous les dégâts, « infection » = la perte de PV
 * des cases infectées, « deplacement » = les déplacements forcés.
 */
export function immunise(e: Etat, p: Pion, quoi: 'degats' | 'infection' | 'deplacement'): boolean {
  const couvre = (degats: unknown, deplacementForce: unknown) => (quoi === 'deplacement' ? !!deplacementForce
    : degats === true || degats === 'tout' || (quoi === 'infection' && degats === 'cases_infectees'));
  for (const m of e.modificateurs) {
    if (m.effet.genre === 'immunite' && visePion(m.cible, p.uid) && couvre(m.effet.degats, m.effet.deplacementForce)) return true;
  }
  return auras(e, 'immunite').some((a) => couvre(a.b.degats, a.b.deplacement_force) && ciblesAura(e, a).includes(p));
}

/**
 * Valeur d'un bonus d'aura : un nombre, ou un compteur lu en continu (Sorcière Cir'Hoi : +1 ATK par jeton Arbre que
 * vous contrôlez, compteur « jetons_allies » avec « jeton »).
 */
function valeurAura(e: Etat, j: IdJoueur, v: unknown): number {
  if (v === undefined || v === null) return 0;
  if (typeof v === 'number') return v;
  if (typeof v !== 'object' || !('compteur' in v)) return Number(v) || 0;
  const c = v as { compteur: string; jeton?: string; facteur?: number; max?: number };
  let n = 0;
  if (c.compteur === 'jetons_allies') n = e.pions.filter((p) => p.proprietaire === j && !p.carte && !p.empereur && (!c.jeton || p.modele === c.jeton)).length;
  // Lisvall'Ba : « X étant le nombre de cases infectées du plateau ».
  else if (c.compteur === 'cases_infectees') n = e.casesInfectees.length;
  n *= c.facteur ?? 1;
  return c.max !== undefined ? Math.min(n, c.max) : n;
}

/** Compteurs des statistiques « X » suivies en continu (Titan d'airain, Amalgame des damnés). */
function compteurContinu(e: Etat, p: Pion, v: unknown): number | null {
  if (typeof v === 'number') return v;
  if (!v || typeof v !== 'object' || !('compteur' in v)) return null;
  const c = v as { compteur: string; facteur?: number; max?: number };
  const j = p.proprietaire;
  let n: number;
  if (c.compteur === 'batiments_allies') {
    n = e.batiments.filter((b) => b.proprietaire === j).length + e.pions.filter((q) => q.proprietaire === j && q.types.includes('Pion bâtiment')).length;
  } else if (c.compteur === 'pions_cimetiere_allie') {
    n = e.joueurs[j].cimetiere.filter((x) => MODELES.get(x.modele)?.categorie === 'Pion').length;
  } else return null;
  n *= c.facteur ?? 1;
  return c.max !== undefined ? Math.min(n, c.max) : n;
}

/**
 * Aura fixer_stats sur soi : ATK et PV maximum suivent le compteur ; les dégâts déjà subis restent déduits
 * (les PV varient de la même quantité que le maximum). À 0 PV, le pion est éliminé par retirerMorts.
 */
function statistiquesVariables(e: Etat): void {
  for (const p of e.pions) {
    if (p.silence) continue;
    for (const cap of MODELES.get(p.modele)?.capacites ?? []) {
      if (cap.declencheur !== 'aura') continue;
      for (const b of cap.effets) {
        if (b.brique !== 'fixer_stats' || b.cible !== 'soi') continue;
        const atk = compteurContinu(e, p, b.atk), pv = compteurContinu(e, p, b.pv);
        if (atk !== null) p.base.atk = atk;
        if (pv !== null && pv !== p.base.pvMax) { p.pv += pv - p.base.pvMax; p.base.pvMax = pv; }
      }
    }
  }
}

// ---------------------------------------------------------------- cases cendrées et infectées (15/12/2026)

const surCase = (p: Pion, c: { x: number; y: number }) => c.y === p.y && c.x >= p.x && c.x < p.x + p.largeur;

/**
 * Ciel cendré : le pion est caché au joueur j. Il est sur une case cendrée par l'adversaire de j, et il n'est pas à j
 * (son propre pion, un joueur le voit). Caché, il ne peut pas être ciblé par les sorts et les actifs de j.
 */
export function cacheA(e: Etat, p: Pion, j: IdJoueur): boolean {
  return p.proprietaire !== j && (e.casesCendrees ?? []).some((c) => c.joueur !== j && surCase(p, c));
}

/** Un pion non Corrompu sur une case infectée ne peut être ni soigné ni gagner de PV (option infectionEmpecheSoins). */
export function soinsBloques(e: Etat, p: Pion): boolean {
  return !!e.options.infectionEmpecheSoins && !p.types.includes('Corrompu') && e.casesInfectees.some((c) => surCase(p, c));
}

/**
 * Divinité de la faveur du début du tour (option faveurDiviniteParTour, rétablie le 15/12/2026 par Julian : « la
 * couleur de l'Empereur produit 1 au début du tour ») : celle de l'Empereur du joueur ; sinon (Empereur sans divinité,
 * ou partie d'avant les Empereurs-cartes), celle de son deck.
 */
export function diviniteFaveur(c: { divinites: readonly (Deck | null)[]; empereurs?: readonly string[] }, j: IdJoueur): Deck | null {
  const d = c.empereurs?.[j] ? MODELES.get(c.empereurs[j])?.deck : undefined;
  return d && d !== 'universelles' ? d : c.divinites[j];
}
