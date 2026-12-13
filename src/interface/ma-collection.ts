// La collection du joueur connecté, telle que le serveur l'a envoyée (GET /api/collection) : son deck de départ,
// l'accès complet des testeurs et les cartes qu'il possède. compte.ts la charge et la tient à jour ; la Collection
// (ecrans.ts), le choix du deck et l'éditeur du deck libre (choix-deck.ts) la lisent. Ce fichier n'importe aucun
// écran : il sert de point commun sans créer d'import circulaire.

import { cartesManquantes, jouables } from '../moteur/collection.ts';
import type { Collection } from '../moteur/collection.ts';
import { deckDepart } from '../moteur/decks-depart.ts';

/** Ce que le serveur envoie (CollectionVue de src/serveur/collection.ts). */
export interface MaCollection { deckDepart: string | null; accesComplet: boolean; cartes: Collection }

/** undefined : pas encore chargée ; null : le chargement a échoué. */
let actuelle: MaCollection | null | undefined;

export const collectionChargee = (): MaCollection | null | undefined => actuelle;
export function retenirCollection(c: MaCollection | null | undefined): void { actuelle = c; }

/** Exemplaires d'une carte que le joueur peut mettre dans un deck. */
export const possedees = (id: string): number => (actuelle ? jouables(actuelle.cartes, id) : 0);

/** Cartes d'un deck de départ qui manquent au joueur (0 : il peut le jouer). */
export function manquesDepart(idDeck: string): number {
  if (!actuelle) return 0;
  return cartesManquantes(actuelle.cartes, deckDepart(idDeck).cartes).reduce((s, x) => s + x.manque, 0);
}

/** Modèles différents possédés et exemplaires jouables en tout. */
export function bilanCollection(): { modeles: number; exemplaires: number } {
  const cartes = Object.values(actuelle?.cartes ?? {}).filter((p) => p.normal > 0);
  return { modeles: cartes.length, exemplaires: cartes.reduce((s, p) => s + p.normal, 0) };
}
