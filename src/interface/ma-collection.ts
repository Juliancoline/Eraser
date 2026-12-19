// Ce que le compte du joueur connecté garde et que la page lit : sa collection (GET /api/collection), ses decks
// (GET /api/decks), sa partie « Jouer seul » en cours et ses points de sauvegarde (GET /api/seul), ses parties en
// ligne pas encore finies (GET /api/parties), ses écus et ses paquets à ouvrir (GET /api/boutique). compte.ts les charge à la connexion et les tient à jour ; la
// Collection (ecrans.ts), le choix du deck (choix-deck.ts), l'éditeur de decks (mes-decks.ts) et main.ts les lisent.
// Depuis l'étape 5 (demande de Julian du 13/12/2026), rien de tout cela n'est gardé dans le navigateur : seuls les
// réglages d'affichage (options.ts, zoom.ts) y restent. Ce fichier n'importe aucun écran : il sert de point commun
// sans créer d'import circulaire.

import { cartesManquantes, jouables } from '../moteur/collection.ts';
import type { Collection } from '../moteur/collection.ts';
import { deckDepart } from '../moteur/decks-depart.ts';
import type { DeckJoueur } from '../moteur/decks-joueur.ts';
import type { IdJoueur, OptionsRegles } from '../moteur/types.ts';
import type { BoutiqueVue } from '../serveur/boutique.ts';

/** Ce que le serveur envoie (CollectionVue de src/serveur/collection.ts). */
export interface MaCollection { deckDepart: string | null; accesComplet: boolean; cartes: Collection }

/** Une partie « Jouer seul » : de quoi la rejouer depuis le début. */
export interface DonneesSeul { graine: number; options: Partial<OptionsRegles>; actions: unknown[] }
export interface PointSeul { id: number; nom: string; date: string; actions: number }

/** Une partie en ligne du compte, pas encore finie (PartieDuCompte de src/serveur/parties.ts). */
export interface PartieEnCours { code: string; jeton: string; joueur: IdJoueur; adversaire: string | null; commencee: boolean; tour: number; creeeLe: string; ordinateur?: true; trouvee?: true }

/** undefined : pas encore chargée ; null : le chargement a échoué. */
let actuelle: MaCollection | null | undefined;
let decks: DeckJoueur[] = [];
let seul: { enCours: DonneesSeul | null; points: PointSeul[] } = { enCours: null, points: [] };
let parties: PartieEnCours[] = [];
let boutique: BoutiqueVue | null = null;

export const collectionChargee = (): MaCollection | null | undefined => actuelle;
export function retenirCollection(c: MaCollection | null | undefined): void {
  actuelle = c;
  if (!c) { decks = []; seul = { enCours: null, points: [] }; parties = []; boutique = null; }
}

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

// ---------------------------------------------------------------- decks du joueur

export const mesDecks = (): readonly DeckJoueur[] => decks;
export const monDeck = (id: number): DeckJoueur | undefined => decks.find((d) => d.id === id);
export function retenirDecks(liste: DeckJoueur[]): void { decks = [...liste].sort((a, b) => a.id - b.id); }
export function retenirDeck(d: DeckJoueur): void {
  const i = decks.findIndex((x) => x.id === d.id);
  if (i < 0) decks = [...decks, d].sort((a, b) => a.id - b.id);
  else decks = decks.map((x) => (x.id === d.id ? d : x));
}
export function oublierDeck(id: number): void { decks = decks.filter((d) => d.id !== id); }

// ---------------------------------------------------------------- « Jouer seul » et parties en ligne

export const seulDuCompte = () => seul;
export function retenirSeul(s: { enCours: DonneesSeul | null; points: PointSeul[] }): void { seul = s; }
export function retenirSeulEnCours(d: DonneesSeul | null): void { seul = { ...seul, enCours: d }; }

export const partiesEnCours = (): readonly PartieEnCours[] => parties;
export function retenirParties(liste: PartieEnCours[]): void { parties = liste; }

// ---------------------------------------------------------------- boutique (étape 6) : écus et paquets à ouvrir

export const maBoutique = (): BoutiqueVue | null => boutique;
export function retenirBoutique(b: BoutiqueVue | null): void { boutique = b; }
