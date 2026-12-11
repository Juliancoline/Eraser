// Lecture de la notation des déplacements et portées : « 3 H V », « 1 D », « 4 H V D », « L », « 2 V », « 0 »,
// et « 2-4 H V » (ou « 2 à 4 H V ») pour une distance de 2 à 4 cases.

import type { Direction, Mouvement } from './types.ts';

const H: Direction[] = [[1, 0], [-1, 0]];
const V: Direction[] = [[0, 1], [0, -1]];
const D: Direction[] = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

export const ORTHOGONALES: readonly Direction[] = [...H, ...V];
export const HUIT_DIRECTIONS: readonly Direction[] = [...H, ...V, ...D];
export const SAUTS_L: readonly Direction[] = [
  [1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2],
];

export const IMMOBILE: Mouvement = { cases: 0, directions: [], saut: false };

export function lireMouvement(notation: string | number | null | undefined): Mouvement {
  if (notation === null || notation === undefined) return IMMOBILE;
  const texte = String(notation).trim();
  if (texte === '' || texte === '0') return IMMOBILE;
  if (texte === 'L') return { cases: 1, directions: [...SAUTS_L], saut: true };
  // « 2-4 », « 2 – 4 », « 2 à 4 », « de 2 à 4 » : un seul morceau « 2-4 ».
  const morceaux = texte.replace(/^de\s+/i, '').replace(/^(\d+)\s*(?:-|–|à|a)\s*(\d+)/i, '$1-$2').split(/\s+/);
  const intervalle = /^(\d+)-(\d+)$/.exec(morceaux[0]!);
  const cases = Number(intervalle ? intervalle[2] : morceaux[0]);
  const min = intervalle ? Number(intervalle[1]) : 1;
  if (!Number.isInteger(cases) || cases < 0) throw new Error(`Notation de mouvement illisible : « ${texte} »`);
  if (intervalle && (min < 1 || min > cases)) throw new Error(`Distance illisible dans « ${texte} » : le minimum va de 1 au maximum (ex. 2-4 H V)`);
  const directions: Direction[] = [];
  for (const lettre of morceaux.slice(1)) {
    if (lettre === 'H') directions.push(...H);
    else if (lettre === 'V') directions.push(...V);
    else if (lettre === 'D') directions.push(...D);
    else throw new Error(`Direction inconnue « ${lettre} » dans « ${texte} »`);
  }
  if (directions.length === 0) throw new Error(`Notation sans direction : « ${texte} »`);
  return min > 1 ? { cases, min, directions, saut: false } : { cases, directions, saut: false };
}

/** Vrai si le mouvement comprend une direction verticale. */
export function aDirectionVerticale(m: Mouvement): boolean {
  return !m.saut && m.directions.some(([dx, dy]) => dx === 0 && dy !== 0);
}
