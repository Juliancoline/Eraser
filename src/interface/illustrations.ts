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

/** Dossier des petites versions (448 px de large, outils/vignettes.ts). */
const petites = 'petites/';
/** L'adresse de la vignette d'une carte : pour une carte de la main, un jeton, une grille. */
export const vignetteDe = (id: string | undefined | null): string | undefined => illustrationDe(id)?.replace(base, base + petites);
/** Un dessin fait avec des vignettes, repris avec les images entières (carte lue en grand, jeton vu de très près). */
export const imagesEntieres = (dessin: string): string => dessin.replaceAll(base + petites, base);
export const aDesVignettes = (dessin: string): boolean => dessin.includes(base + petites);

/** L'empreinte de l'image d'une carte (elle change quand l'image est refaite), ou undefined. L'atelier y attache l'avis de Julian. */
export const empreinteIllustration = (id: string): string | undefined => images[id]?.empreinte;
