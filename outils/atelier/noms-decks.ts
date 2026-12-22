// Remplace src/moteur/cartes.ts dans l'atelier : carte.ts n'en utilise que les noms des decks.
import type { Deck } from '../../src/moteur/types.ts';

export const NOMS_DECKS: Record<Deck, string> = { khim_tay: 'Khim Tay', hera: 'Héra', filitus: 'Filitus', renanda: 'Renanda' };

// Les jetons, pour l'aperçu d'un jeton nommé dans le texte d'une carte (carte.ts, texteEnrichi) : mêmes champs que
// JETONS de src/moteur/cartes.ts.
import jetons from '../../data/cartes/jetons.json';
import { lireMouvement } from '../../src/moteur/notation.ts';

export const JETONS = new Map((jetons as { id: string; nom: string; atk: number; pv: number; deplacement: string | number; portee: string | number; mots_cles?: string[] }[])
  .map((j) => [j.id, { id: j.id, nom: j.nom, atk: j.atk, pv: j.pv, deplacement: lireMouvement(j.deplacement), portee: lireMouvement(j.portee), motsCles: j.mots_cles ?? [] }]));

// Les valeurs de la carte d'un pion du plateau (carte.ts, statsBase : ATK et PV en vert ou en rouge sur le plateau). L'atelier ne
// montre pas de pion en jeu : une liste vide suffit (la construction de l'atelier échouait sans elle depuis le 21/12/2026).
export const MODELES: ReadonlyMap<string, { atk: unknown; pv: unknown }> = new Map();
