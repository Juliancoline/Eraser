// Outils communs aux tests.

import { appliquer, creerPartie, poserPion } from '../src/moteur/partie.ts';
import { modele } from '../src/moteur/cartes.ts';
import { recalculer } from '../src/moteur/derive.ts';
import type { Action, Batiment, Etat, IdJoueur, OptionsRegles, Phase, Pion } from '../src/moteur/types.ts';

export const autre = (j: IdJoueur): IdJoueur => (j === 0 ? 1 : 0);

/** Applique une suite d'actions et renvoie l'état final. */
export function jouer(etat: Etat, ...actions: Action[]): Etat {
  for (const a of actions) etat = appliquer(etat, a).etat;
  return etat;
}

/** Partie dont la mise en place est faite : Empereurs placés, mains de départ piochées, tour 1 en phase de pioche. */
export function partieLancee(graine = 1, options: Partial<OptionsRegles> = {}): Etat {
  let e = creerPartie({ graine, options: { premierJoueur: 0, ...options } });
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

export function poser(e: Etat, modele: string, joueur: IdJoueur, x: number, y: number, empereur: 'vrai' | 'faux' | null = null) {
  return poserPion(e, modele, joueur, { x, y }, empereur);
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
