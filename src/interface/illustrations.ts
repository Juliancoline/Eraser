// Illustrations des cartes (18/12/2026) : l'adresse de l'image d'une carte, d'un Empereur ou d'un jeton, si elle a été
// générée (outils/illustrations.ts écrit l'image dans public/illustrations/ et son entrée dans data/illustrations.json).
// Une carte sans image garde l'illustration provisoire en rubans de sa divinité (gabarit-carte.ts).

import manifeste from '../../data/illustrations.json' with { type: 'json' };

const images = (manifeste as { images?: Record<string, { fichier: string; empreinte: string }> }).images ?? {};

/** Dossier des images, relatif à la page. */
const base = 'illustrations/';

/** L'adresse de l'illustration d'une carte (son id), ou undefined si elle n'en a pas encore. L'empreinte change avec l'image (cache). */
export function illustrationDe(id: string | undefined | null): string | undefined {
  const e = id ? images[id] : undefined;
  return e ? `${base}${e.fichier}?v=${e.empreinte}` : undefined;
}

/** L'empreinte de l'image d'une carte (elle change quand l'image est refaite), ou undefined. L'atelier y attache l'avis de Julian. */
export const empreinteIllustration = (id: string): string | undefined => images[id]?.empreinte;
