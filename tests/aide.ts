// Outils communs aux tests.

import { appliquer, creerPartie, poserPion } from '../src/moteur/partie.ts';
import { modele } from '../src/moteur/cartes.ts';
import { recalculer } from '../src/moteur/derive.ts';
import { lireMouvement } from '../src/moteur/notation.ts';
import { lancer, resoudre } from '../src/moteur/effets.ts';
import decksDepart from '../data/decks-depart.json' with { type: 'json' };
import { reglesDecksConstruits } from '../src/moteur/regles.ts';
import type { Action, Batiment, Brique, Capacite, DeckConstruit, Etat, Evenement, IdJoueur, OptionsRegles, Phase, Pion } from '../src/moteur/types.ts';

export const autre = (j: IdJoueur): IdJoueur => (j === 0 ? 1 : 0);

/** Applique une suite d'actions et renvoie l'état final. */
export function jouer(etat: Etat, ...actions: Action[]): Etat {
  for (const a of actions) etat = appliquer(etat, a).etat;
  return etat;
}

/**
 * Règles des tests des cartes : tour par phases, Empereurs à 5 PV, pioche sans faveur ni relance, main de départ à
 * tour de rôle. Ce que ces tests vérifient (l'effet de chaque carte) n'en dépend pas ; les règles en vigueur ont leurs
 * propres tests (tests/tour-libre.test.ts, tests/relances.test.ts).
 */
export const REGLES_DES_TESTS: Partial<OptionsRegles> = {
  premierJoueur: 0, tourLibre: false, faveurALaPioche: 0, faveurMainDepart: false, rerollsDepart: 0, piocheDepartALaSuite: false, piocheAvantTout: false,
  actifsPionsParTour: null, actifsBatimentsParTour: null,
  empereur: { atk: 1, pv: 5, deplacement: '1 H V D', portee: '1 H V D' },
};

/** Partie dont la mise en place est faite : Empereurs placés, mains de départ piochées, tour 1 en phase de pioche. */
export function partieLancee(graine = 1, options: Partial<OptionsRegles> = {}): Etat {
  let e = creerPartie({ graine, options: { ...REGLES_DES_TESTS, ...options } });
  e = jouer(e,
    { type: 'placer_empereurs', joueur: 0, vrai: { x: 3, y: 0 }, faux: { x: 4, y: 0 } },
    { type: 'placer_empereurs', joueur: 1, vrai: { x: 3, y: 7 }, faux: { x: 4, y: 7 } });
  while (e.phase === 'pioche_depart') {
    const j = e.joueurActif;
    e = jouer(e, { type: 'choisir_deck', joueur: j, deck: 'khim_tay' }, { type: 'garder_carte', joueur: j, index: 0 });
  }
  return e;
}

/**
 * Position de test : plateau vide (sans Empereurs), joueur 0 actif dans la phase demandée.
 * Les pions sont posés ensuite avec poser().
 */
export function positionVide(phase: Phase = 'combat', options: Partial<OptionsRegles> = {}): Etat {
  const e = structuredClone(partieLancee(1, options));
  e.pions = [];
  e.batiments = [];
  e.phase = phase;
  e.joueurActif = 0;
  e.pionsDeplaces = [];
  return e;
}

/**
 * Pion témoin des tests : un pion sans effet aux caractéristiques fixes (2 ATK, 2 PV, déplacement 2 V, portée 1 H V),
 * pour que les tests des autres cartes ne dépendent pas des statistiques d'une carte que Julian peut changer.
 * Il garde le modèle du Mercenaire (Humain, Mercenaire, aucune capacité).
 */
export const TEMOIN = 'temoin';

export function poser(e: Etat, modele: string, joueur: IdJoueur, x: number, y: number, empereur: 'vrai' | 'faux' | null = null) {
  if (modele !== TEMOIN) return poserPion(e, modele, joueur, { x, y }, empereur);
  const p = poserPion(e, 'universelles-mercenaire', joueur, { x, y });
  p.base.atk = 2;
  p.base.pvMax = 2;
  p.pv = 2;
  p.base.deplacement = lireMouvement('2 V');
  p.base.portee = lireMouvement('1 H V');
  recalculer(e);
  return p;
}

/** Met une carte du modèle donné dans la main du joueur et renvoie son uid. */
export function donnerCarte(e: Etat, joueur: IdJoueur, modele: string): string {
  const uid = `test${e.prochainUid++}`;
  e.joueurs[joueur].main.push({ uid, modele });
  return uid;
}

/** Pose un bâtiment dans la rangée d'un joueur (sans carte en main ni coût). */
export function poserBatiment(e: Etat, id: string, joueur: IdJoueur, colonne: number, niveau: 1 | 2 | 3 = 1): Batiment {
  const pv = Number(modele(id).pv);
  const b: Batiment = {
    uid: `b${e.prochainUid++}`, modele: id, proprietaire: joueur, colonne, niveau, pv, pvMax: pv, pvMaxBase: pv, bonusPv: 0,
    blessePar: null, carte: { uid: `c${e.prochainUid++}`, modele: id }, actifUtilise: false,
  };
  e.batiments.push(b);
  recalculer(e);
  return b;
}

/** Change les caractéristiques de base d'un pion (les valeurs en vigueur sont recalculées). */
export function fixerStats(e: Etat, p: Pion, stats: { atk?: number; pv?: number }): void {
  const q = e.pions.find((x) => x.uid === p.uid) ?? p;
  if (stats.atk !== undefined) q.base.atk = stats.atk;
  if (stats.pv !== undefined) { q.base.pvMax = stats.pv; q.pv = stats.pv; }
  recalculer(e);
}

/** Applique une action et renvoie aussi les événements. */
export function jouerAvec(etat: Etat, action: Action): { etat: Etat; evenements: Evenement[] } {
  return appliquer(etat, action);
}

/** Répond aux choix en attente, dans l'ordre (index d'option, -1 pour refuser), et renvoie l'état final. */
export function choisir(etat: Etat, ...options: number[]): Etat {
  for (const option of options) {
    if (!etat.decision) throw new Error(`Aucun choix en attente (option ${option}).`);
    etat = appliquer(etat, { type: 'choisir', joueur: etat.decision.joueur, option }).etat;
  }
  return etat;
}

/** Index de l'option du choix en attente qui désigne ce pion, ce bâtiment, cette case, ce deck ou ce libellé. */
export function option(etat: Etat, quoi: { pion?: string; batiment?: string; case?: { x: number; y: number }; deck?: string; choix?: string; carte?: string; nombre?: number }): number {
  const d = etat.decision;
  if (!d) throw new Error('Aucun choix en attente.');
  const i = d.options.findIndex((o) =>
    ('pion' in o && o.pion === quoi.pion) || ('batiment' in o && o.batiment === quoi.batiment)
    || ('case' in o && quoi.case !== undefined && o.case.x === quoi.case.x && o.case.y === quoi.case.y)
    || ('deck' in o && o.deck === quoi.deck) || ('choix' in o && o.choix === quoi.choix)
    || ('carte' in o && (o.carte.uid === quoi.carte || o.carte.modele === quoi.carte)) || ('nombre' in o && o.nombre === quoi.nombre));
  if (i < 0) throw new Error(`Option absente : ${JSON.stringify(quoi)} parmi ${JSON.stringify(d.options)}`);
  return i;
}

/** Pion par uid dans l'état courant (les états sont copiés à chaque action). */
export function pion(etat: Etat, uid: string): Pion | undefined {
  return etat.pions.find((p) => p.uid === uid);
}

/**
 * Donne une capacité à un pion ou à un bâtiment, comme le fait la brique donner_capacite (sans durée) : pour tester
 * un déclencheur, un actif ou une aura sans carte qui les porte.
 */
export function donnerCapacite(e: Etat, cible: Pion | Batiment, capacite: Capacite): void {
  e.modificateurs.push({
    id: `mt${e.prochainUid++}`, cible: 'x' in cible ? { pion: cible.uid } : { batiment: cible.uid },
    effet: { genre: 'capacite', capacite, restants: null }, source: 'test', joueur: cible.proprietaire, expire: null,
  });
  recalculer(e);
}

/**
 * Applique des briques comme l'effet d'un sort joué par ce joueur, sans carte ni coût (ou comme une capacité du pion
 * ou du bâtiment « source »). L'état reçu n'est pas modifié. Si une brique demande un choix, l'état renvoyé l'attend :
 * y répondre avec choisir().
 */
export function appliquerEffets(etat: Etat, joueur: IdJoueur, effets: Brique[], source: Pion | Batiment | null = null): { etat: Etat; evenements: Evenement[] } {
  const e = structuredClone(etat);
  const evenements: Evenement[] = [];
  lancer(e, { joueur, modele: source?.modele ?? 'test', source: source?.uid ?? null, capacite: { declencheur: 'jeu', effets }, declencheur: 'jeu' }, evenements);
  resoudre(e, evenements);
  recalculer(e);
  return { etat: e, evenements };
}

// ---------------------------------------------------------------- mode « un deck par joueur »


/** Deck de départ (data/decks-depart.json) en deck construit. */
export function deckDeDepart(id: string): DeckConstruit {
  const d = (decksDepart as unknown as { decks: { id: string; divinite: DeckConstruit['divinite']; cartes: { id: string; n: number }[] }[] }).decks.find((x) => x.id === id);
  if (!d) throw new Error(`Deck de départ inconnu : ${id}`);
  return { divinite: d.divinite, cartes: d.cartes.flatMap((c) => Array.from({ length: c.n }, () => c.id)) };
}

/**
 * Position de test en mode « un deck par joueur » (decks de départ Khim Tay et Héra) : plateau vide, joueur 0 actif
 * dans la phase demandée, mains vides. Les decks se fixent ensuite avec fixerDeck().
 */
export function positionConstruite(phase: Phase = 'combat', options: Partial<OptionsRegles> = {}): Etat {
  let e = creerPartie({ graine: 1, options: reglesDecksConstruits([deckDeDepart('depart-khim-tay'), deckDeDepart('depart-hera')], { ...REGLES_DES_TESTS, ...options }) });
  e = jouer(e,
    { type: 'placer_empereurs', joueur: 0, vrai: { x: 3, y: 0 }, faux: { x: 4, y: 0 } },
    { type: 'placer_empereurs', joueur: 1, vrai: { x: 3, y: 7 }, faux: { x: 4, y: 7 } },
    { type: 'mulligan', joueur: 0, cartes: [] }, { type: 'mulligan', joueur: 1, cartes: [] });
  e = structuredClone(e);
  e.pions = [];
  e.batiments = [];
  e.phase = phase;
  e.joueurActif = 0;
  e.pionsDeplaces = [];
  for (const q of e.joueurs) { q.main = []; q.dollars = 0; q.faveurs = { khim_tay: 0, hera: 0, filitus: 0, renanda: 0 }; }
  return e;
}

/** Remplace le deck d'un joueur par ces cartes, dans cet ordre (la première est sur le dessus). Renvoie leurs uid. */
export function fixerDeck(e: Etat, joueur: IdJoueur, modeles: string[]): string[] {
  const cartes = modeles.map((modele) => ({ uid: `d${e.prochainUid++}`, modele }));
  e.construits!.piles[joueur] = cartes;
  return cartes.map((c) => c.uid);
}

/** Modèles du deck d'un joueur, du dessus vers le dessous. */
export const deckDe = (e: Etat, joueur: IdJoueur): string[] => e.construits!.piles[joueur].map((c) => c.modele);
/** Modèles de la main d'un joueur. */
export const mainDe = (e: Etat, joueur: IdJoueur): string[] => e.joueurs[joueur].main.map((c) => c.modele);
