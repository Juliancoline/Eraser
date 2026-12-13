// Les six decks de départ (data/decks-depart.json, ajustés par Julian dans l'atelier), tels que le moteur les reçoit.
// Le salon, « Jouer seul », le serveur, les simulations et les tests y choisissent leurs decks.

import donnees from '../../data/decks-depart.json' with { type: 'json' };
import { ErreurRegle } from './types.ts';
import type { Deck, DeckConstruit } from './types.ts';

export interface DeckDepart {
  id: string;
  nom: string;
  divinite: Deck;
  /** Carte Empereur du deck (data/cartes/empereurs.json). */
  empereur?: string;
  archetype?: string;
  description?: string;
  plan?: string;
  cartes: { id: string; n: number }[];
}

export const DECKS_DEPART: readonly DeckDepart[] = (donnees as { decks: DeckDepart[] }).decks;

/** Le deck de départ d'id donné, un id de modèle par exemplaire. */
export function deckDepart(id: string): DeckConstruit {
  const d = DECKS_DEPART.find((x) => x.id === id);
  if (!d) throw new ErreurRegle(`Deck de départ inconnu : ${id}.`);
  return { nom: d.nom, divinite: d.divinite, cartes: d.cartes.flatMap((c) => Array<string>(c.n).fill(c.id)), ...(d.empereur ? { empereur: d.empereur } : {}) };
}

/** Decks donnés d'office tant qu'un joueur n'a pas choisi le sien : le premier pour le joueur 1, le deuxième pour le joueur 2. */
export const decksParDefaut = (): [DeckConstruit, DeckConstruit] => [deckDepart(DECKS_DEPART[0]!.id), deckDepart(DECKS_DEPART[1]!.id)];

/**
 * Lit un deck donné au serveur de parties : { depart: id } pour un deck de départ, sinon un deck complet (cartes,
 * divinité, nom, ref). Le moteur le vérifie ensuite à la création de la partie. Depuis l'étape 5, la page n'envoie
 * plus de liste de cartes : le serveur la tire du compte (src/serveur/decks.ts) ; un deck libre n'est plus accepté.
 */
export function lireDeck(brut: unknown): DeckConstruit {
  if (typeof brut !== 'object' || brut === null) throw new ErreurRegle('Deck requis.');
  const d = brut as Record<string, unknown>;
  if (typeof d.depart === 'string') return deckDepart(d.depart);
  if (!Array.isArray(d.cartes) || !d.cartes.every((c) => typeof c === 'string')) throw new ErreurRegle('Les cartes du deck sont une liste d\'ids.');
  const nom = typeof d.nom === 'string' ? d.nom.slice(0, 60) : undefined;
  const ref = typeof d.ref === 'string' ? d.ref.slice(0, 40) : undefined;
  const empereur = typeof d.empereur === 'string' ? d.empereur : undefined;
  return { cartes: d.cartes as string[], divinite: d.divinite as Deck, ...(nom ? { nom } : {}), ...(ref ? { ref } : {}), ...(empereur ? { empereur } : {}) };
}
