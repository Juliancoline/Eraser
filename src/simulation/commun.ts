// Outils communs aux simulations : hasard propre à l'IA et partie vide pour les batailles d'armées.

import { suivant } from '../moteur/hasard.ts';
import { creerPartie } from '../moteur/partie.ts';
import type { Etat } from '../moteur/types.ts';

/** Générateur aléatoire à graine propre à la simulation (le hasard de la partie reste celui de l'état). */
export function creerAlea(graine: number): () => number {
  let etatAlea = graine >>> 0;
  return () => { const [v, n] = suivant(etatAlea); etatAlea = n; return v; };
}

/** Partie de simulation : decks et mains vides, en phase de combat, le joueur 0 commence. */
export function partieDeSimulation(graine: number): Etat {
  // Tour par phases : l'IA joue ses déplacements et attaques, puis passe ; l'ordre libre n'y change rien.
  // La partie demande un deck à chaque joueur : un deck libre d'une carte, vidé aussitôt.
  const deck = { cartes: ['universelles-mercenaire'], divinite: 'filitus' as const, libre: true };
  const e = creerPartie({ graine, options: { premierJoueur: 0, tourLibre: false, decksConstruits: [deck, deck] } });
  e.construits.piles = [[], []];
  e.joueurs.forEach((j) => { j.main = []; });
  e.phase = 'combat';
  return e;
}
