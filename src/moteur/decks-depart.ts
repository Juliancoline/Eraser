// Les decks du jeu (data/decks-depart.json, ajustés par Julian dans l'atelier), tels que le moteur les reçoit. Depuis le
// 20/12/2026, deux sortes : les decks de départ (depart: true), offerts au premier passage d'un joueur, et les decks de
// référence, qui servent à l'équilibrage (l'Ordinateur et les tournois les jouent ; un joueur les copie, et les joue s'il
// en possède toutes les cartes). Le salon, « Jouer seul », le serveur, les simulations et les tests y choisissent leurs decks.

import donnees from '../../data/decks-depart.json' with { type: 'json' };
import { EMPEREURS } from './cartes.ts';
import { ErreurRegle } from './types.ts';
import type { Deck, DeckConstruit } from './types.ts';

export interface DeckDepart {
  id: string;
  nom: string;
  /** Deck de départ, offert au premier passage (true), ou deck de référence (false). */
  depart?: boolean;
  divinite: Deck;
  /** Carte Empereur du deck (data/cartes/empereurs.json). */
  empereur?: string;
  archetype?: string;
  description?: string;
  plan?: string;
  cartes: { id: string; n: number }[];
}

/** Tous les decks du jeu : les decks de départ d'abord, puis les decks de référence. */
export const DECKS_DU_JEU: readonly DeckDepart[] = (donnees as { decks: DeckDepart[] }).decks;
/** Les decks de départ seulement : ceux qu'un joueur choisit au premier passage. */
export const DECKS_DEPART: readonly DeckDepart[] = DECKS_DU_JEU.filter((d) => d.depart);
/** Les decks de référence : ni offerts ni gratuits, pour l'équilibrage. */
export const DECKS_REFERENCE: readonly DeckDepart[] = DECKS_DU_JEU.filter((d) => !d.depart);

/** Empereur par défaut de chaque divinité, figé dans data/decks-depart.json (voir empereurParDefaut). */
const EMPEREURS_PAR_DEFAUT = (donnees as { empereurs_par_defaut?: Partial<Record<string, string>> }).empereurs_par_defaut ?? {};

/** Le deck du jeu (de départ ou de référence) d'id donné, un id de modèle par exemplaire. */
export function deckDepart(id: string): DeckConstruit {
  const d = DECKS_DU_JEU.find((x) => x.id === id);
  if (!d) throw new ErreurRegle(`Deck inconnu : ${id}.`);
  return { nom: d.nom, divinite: d.divinite, cartes: d.cartes.flatMap((c) => Array<string>(c.n).fill(c.id)), ...(d.empereur ? { empereur: d.empereur } : {}) };
}

/**
 * L'Empereur d'un deck qui n'en nomme pas (parties et decks d'avant les Empereurs-cartes, ou d'avant le retrait de
 * l'Empereur témoin le 13/12/2026) : celui que data/decks-depart.json fixe pour sa divinité (l'Empereur de son
 * premier deck de départ au 15/12/2026, figé pour que ces parties se rejouent à l'identique quand les decks
 * changent), sinon celui du premier deck de départ de sa divinité, sinon le premier Empereur de sa divinité, sinon
 * le premier du fichier. Rien n'est écrit en dur : tout vient de data/.
 */
export function empereurParDefaut(divinite?: Deck | null): string {
  const fige = divinite ? EMPEREURS_PAR_DEFAUT[divinite] : undefined;
  if (fige && EMPEREURS.some((m) => m.id === fige)) return fige;
  return DECKS_DU_JEU.find((d) => d.divinite === divinite && d.empereur)?.empereur
    ?? EMPEREURS.find((m) => m.deck === divinite)?.id ?? EMPEREURS[0]!.id;
}

/** Decks donnés d'office tant qu'un joueur n'a pas choisi le sien : le premier pour le joueur 1, le deuxième pour le joueur 2. */
export const decksParDefaut = (): [DeckConstruit, DeckConstruit] => [deckDepart(DECKS_DU_JEU[0]!.id), deckDepart(DECKS_DU_JEU[1]!.id)];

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
