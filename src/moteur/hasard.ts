// Générateur pseudo-aléatoire à graine (mulberry32). Son état est stocké dans la partie :
// rejouer les mêmes actions avec la même graine redonne exactement la même partie.

import type { Etat } from './types.ts';

/** Avance le générateur d'un état donné et renvoie [nombre dans [0, 1), nouvel état]. */
export function suivant(etatHasard: number): [number, number] {
  const nouvel = (etatHasard + 0x6d2b79f5) >>> 0;
  let t = nouvel;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, nouvel];
}

/** Tire un nombre dans [0, 1) et fait avancer le hasard de la partie (l'état doit être une copie de travail). */
export function tirer(etat: Etat): number {
  const [valeur, nouvel] = suivant(etat.hasard);
  etat.hasard = nouvel;
  return valeur;
}

/** Entier dans [0, n). */
export function entier(etat: Etat, n: number): number {
  return Math.floor(tirer(etat) * n);
}

/** Lance un dé à n faces : résultat dans [1, n]. */
export function de(etat: Etat, faces: number): number {
  return entier(etat, faces) + 1;
}

/** Mélange une liste sur place (Fisher-Yates). */
export function melanger<T>(etat: Etat, liste: T[]): void {
  for (let i = liste.length - 1; i > 0; i--) {
    const j = entier(etat, i + 1);
    [liste[i], liste[j]] = [liste[j], liste[i]];
  }
}
