// Outils communs aux simulations : hasard propre à l'IA et partie vide pour les batailles d'armées.

import { MODELES } from '../moteur/cartes.ts';
import { suivant } from '../moteur/hasard.ts';
import { creerPartie } from '../moteur/partie.ts';
import type { Carte, Etat } from '../moteur/types.ts';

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

/**
 * Cartes qu'une IA rend au mulligan. Sans faveur au début du tour, tout part des bâtiments : une main sans bâtiment à
 * poser tout de suite ne jouerait rien et se remplirait jusqu'à détruire ses pioches. Elle ne garde alors que ses
 * 2 cartes les moins chères ; sinon, les cartes trop chères pour les premiers tours (plus de 4 en tout) repartent.
 */
export function cartesAuMulligan(main: readonly Carte[]): Carte[] {
  const cout = (id: string) => { const m = MODELES.get(id)!; return m.coutDollars + Object.values(m.coutFaveurs).reduce<number>((t, v) => t + (typeof v === 'number' ? v : 2), 0); };
  const producteur = (id: string) => { const m = MODELES.get(id)!; return m.categorie === 'Bâtiment' && m.coutDollars <= 3 && !Object.keys(m.coutFaveurs).length; };
  if (main.some((c) => producteur(c.modele))) return main.filter((c) => cout(c.modele) > 4);
  const gardees = new Set([...main].sort((a, b) => cout(a.modele) - cout(b.modele)).slice(0, 2).map((c) => c.uid));
  return main.filter((c) => !gardees.has(c.uid));
}
