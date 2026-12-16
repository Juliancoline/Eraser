// Outils communs aux simulations : hasard propre à l'IA et partie vide pour les batailles d'armées.

import { MODELES } from '../moteur/cartes.ts';
import { suivant } from '../moteur/hasard.ts';
import { creerPartie } from '../moteur/partie.ts';
import type { Carte, Deck, Etat } from '../moteur/types.ts';

/** Générateur aléatoire à graine propre à la simulation (le hasard de la partie reste celui de l'état). */
export function creerAlea(graine: number): () => number {
  let etatAlea = graine >>> 0;
  return () => { const [v, n] = suivant(etatAlea); etatAlea = n; return v; };
}

/** Partie de simulation : decks et mains vides, en phase de combat, le joueur 0 commence. */
export function partieDeSimulation(graine: number): Etat {
  // Tour par phases : l'IA joue ses déplacements et attaques, puis passe ; l'ordre libre n'y change rien.
  // La partie demande un deck à chaque joueur : un deck libre d'une carte, vidé aussitôt. Sans fatigue : ces decks
  // vides ne sont qu'un artifice (la fatigue croissante du 16/12/2026 blesserait toute l'armée).
  const deck = { cartes: ['universelles-mercenaire'], divinite: 'filitus' as const, libre: true };
  const e = creerPartie({ graine, options: { premierJoueur: 0, tourLibre: false, decksConstruits: [deck, deck], fatigue: 0 } });
  e.construits.piles = [[], []];
  e.joueurs.forEach((j) => { j.main = []; });
  e.phase = 'combat';
  return e;
}

/**
 * Cartes qu'une IA rend au mulligan. Les faveurs viennent des bâtiments et, depuis le 15/12/2026, de 1 faveur de la
 * divinité de l'Empereur par tour (`divinite`, null sans cette faveur). Avec un bâtiment à poser tout de suite, les
 * cartes trop chères pour les premiers tours (plus de 4 en tout) repartent. Sans bâtiment mais avec la faveur de
 * l'Empereur, repartent celles qu'elle ne paiera pas dans les 3 premiers tours (autre divinité, ou plus de 3 faveurs).
 * Sans l'une ni l'autre, la main ne jouerait rien et se remplirait jusqu'à détruire ses pioches : elle ne garde que ses
 * 2 cartes les moins chères.
 */
export function cartesAuMulligan(main: readonly Carte[], divinite: Deck | null = null): Carte[] {
  const cout = (id: string) => { const m = MODELES.get(id)!; return m.coutDollars + Object.values(m.coutFaveurs).reduce<number>((t, v) => t + (typeof v === 'number' ? v : 2), 0); };
  const producteur = (id: string) => { const m = MODELES.get(id)!; return m.categorie === 'Bâtiment' && m.coutDollars <= 3 && !Object.keys(m.coutFaveurs).length; };
  if (main.some((c) => producteur(c.modele))) return main.filter((c) => cout(c.modele) > 4);
  if (divinite) {
    const bientot = (id: string) => {
      const m = MODELES.get(id)!;
      return m.coutDollars <= 3 && Object.entries(m.coutFaveurs).every(([d, v]) => d === divinite && typeof v === 'number' && v <= 3);
    };
    return main.filter((c) => !bientot(c.modele));
  }
  const gardees = new Set([...main].sort((a, b) => cout(a.modele) - cout(b.modele)).slice(0, 2).map((c) => c.uid));
  return main.filter((c) => !gardees.has(c.uid));
}
