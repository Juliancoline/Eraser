// Bilan d'une partie, pour l'écran de fin : compté à partir des évènements du moteur, sans rien lire de l'état.

import type { Evenement } from './types.ts';

export interface Bilan {
  /** Pions éliminés, des deux camps : Empereurs, jetons et pions bâtiments compris ; pas les bâtiments de la rangée. */
  pionsElimines: number;
  /** Cartes jouées par les deux joueurs : pions, sorts et bâtiments. */
  cartesJouees: number;
}

export const bilanVide = (): Bilan => ({ pionsElimines: 0, cartesJouees: 0 });

/**
 * Ajoute au bilan ce que racontent ces évènements (éliminations de pions, Empereurs et jetons compris, mais pas les
 * bâtiments ; cartes jouées). Renvoie un nouveau bilan.
 *
 * Critères :
 * - pion ou bâtiment : l'évènement « elimination » porte `batiment: true` pour un bâtiment de la rangée, et rien pour
 *   un pion (effets.ts). Un pion bâtiment (Muraille, Tour…) et un bâtiment devenu pion (Éveil des pierres) sont des
 *   pions du plateau : ils comptent. Un pion retiré par le bac à sable ne produit pas d'élimination : il ne compte pas.
 * - carte jouée : un évènement « carte_jouee », quelle que soit sa catégorie, y compris un bâtiment posé gratuitement
 *   par un effet. Un sort joué deux fois (Rouage sacré) ne compte qu'une fois ; les cartes posées par le bac à sable
 *   ne comptent pas (elles ne produisent pas cet évènement).
 */
export function compterBilan(bilan: Bilan, evenements: readonly Evenement[]): Bilan {
  let { pionsElimines, cartesJouees } = bilan;
  for (const ev of evenements) {
    if (ev.type === 'elimination' && ev.batiment !== true) pionsElimines += 1;
    else if (ev.type === 'carte_jouee') cartesJouees += 1;
  }
  return { pionsElimines, cartesJouees };
}
