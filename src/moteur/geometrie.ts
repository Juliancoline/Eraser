// Géométrie du plateau : occupation, déplacements, lignes de tir, zones.

import { MODELES } from './cartes.ts';
import { aDirectionVerticale, ORTHOGONALES } from './notation.ts';
import type { Batiment, Case, Etat, IdJoueur, Pion } from './types.ts';

export const TAILLE = 8;

export const dansPlateau = (x: number, y: number) => x >= 0 && x < TAILLE && y >= 0 && y < TAILLE;
export const memeCase = (a: Case, b: Case) => a.x === b.x && a.y === b.y;
export const adversaire = (j: IdJoueur): IdJoueur => (j === 0 ? 1 : 0);

/** Cases occupées par un pion (un pion large occupe plusieurs cases d'une même rangée, vers la droite). */
export function casesDu(p: Pick<Pion, 'x' | 'y' | 'largeur'>): Case[] {
  return Array.from({ length: p.largeur }, (_, i) => ({ x: p.x + i, y: p.y }));
}

export function pionEn(etat: Etat, x: number, y: number): Pion | undefined {
  return etat.pions.find((p) => p.y === y && x >= p.x && x < p.x + p.largeur);
}

export const estDetruite = (etat: Etat, x: number, y: number) => etat.casesDetruites.some((c) => c.x === x && c.y === y);
export const aMotCle = (p: Pion, m: Pion['motsCles'][number]) => p.motsCles.includes(m);

/** Rangée absolue y correspondant à la rangée r (1 à 8) du point de vue d'un joueur. */
export const rangeeAbsolue = (joueur: IdJoueur, r: number) => (joueur === 0 ? r - 1 : TAILLE - r);

export function dansZoneDeploiement(etat: Etat, joueur: IdJoueur, y: number): boolean {
  const n = etat.options.rangeesDeploiement;
  return joueur === 0 ? y < n : y >= TAILLE - n;
}

/** Cases libres où un pion de largeur donnée peut être posé (zone de déploiement, toutes ses cases libres). */
export function casesDeploiement(etat: Etat, joueur: IdJoueur, largeur = 1): Case[] {
  const resultat: Case[] = [];
  for (let y = 0; y < TAILLE; y++) {
    if (!dansZoneDeploiement(etat, joueur, y)) continue;
    for (let x = 0; x + largeur <= TAILLE; x++) {
      const cases = casesDu({ x, y, largeur });
      if (cases.every((c) => !pionEn(etat, c.x, c.y) && !estDetruite(etat, c.x, c.y))) resultat.push({ x, y });
    }
  }
  return resultat;
}

export function adjacents(a: Pion, b: Pion): boolean {
  return casesDu(a).some((ca) => casesDu(b).some((cb) => Math.abs(ca.x - cb.x) + Math.abs(ca.y - cb.y) === 1));
}

/** Un pion adverse Magnétique adjacent l'empêche de se déplacer. */
export function estImmobilise(etat: Etat, p: Pion): boolean {
  return etat.pions.some((q) => q !== p && aMotCle(q, 'Magnétique')
    && (q.proprietaire !== p.proprietaire || etat.options.magnetiqueAllies) && adjacents(p, q));
}

/** Une case où ce pion peut s'arrêter (toutes ses cases dans le plateau, libres, non détruites sauf Vol). */
function peutSArreter(etat: Etat, p: Pion, x: number, y: number): boolean {
  return casesDu({ x, y, largeur: p.largeur }).every((c) => {
    if (!dansPlateau(c.x, c.y)) return false;
    const occupant = pionEn(etat, c.x, c.y);
    if (occupant && occupant !== p) return false;
    return !estDetruite(etat, c.x, c.y) || aMotCle(p, 'Vol');
  });
}

/** Passe au-dessus des pions pendant son déplacement : Vol, ou « saute par-dessus les pions » (Danseuse mécanique). */
const passeAuDessus = (p: Pion) => aMotCle(p, 'Vol') || p.modes.includes('sauter');

/** Cases d'arrivée possibles d'un pion, sans tenir compte des limites du tour (voir partie.ts). */
export function destinations(etat: Etat, p: Pion, m = p.deplacement): Case[] {
  const resultat: Case[] = [];
  if (m.cases === 0) return resultat;
  if (m.saut) {
    for (const [dx, dy] of m.directions) if (peutSArreter(etat, p, p.x + dx, p.y + dy)) resultat.push({ x: p.x + dx, y: p.y + dy });
    return resultat;
  }
  // Distance minimale (« 2-4 H V ») : les cases plus proches se traversent sans pouvoir s'y arrêter.
  const min = m.min ?? 1;
  for (const [dx, dy] of m.directions) {
    for (let i = 1; i <= m.cases; i++) {
      const x = p.x + dx * i, y = p.y + dy * i;
      if (!casesDu({ x, y, largeur: p.largeur }).every((c) => dansPlateau(c.x, c.y))) break;
      if (peutSArreter(etat, p, x, y)) { if (i >= min) resultat.push({ x, y }); continue; }
      if (aMotCle(p, 'Vol')) continue; // Vol passe au-dessus des pions et des cases détruites
      const bloqueParPion = casesDu({ x, y, largeur: p.largeur }).some((c) => { const o = pionEn(etat, c.x, c.y); return o && o !== p; });
      if (!(passeAuDessus(p) && bloqueParPion && !casesDu({ x, y, largeur: p.largeur }).some((c) => estDetruite(etat, c.x, c.y)))) break;
    }
  }
  return resultat;
}

/** Aura « bloque les tirs Rayon X adverses » (Mur de Khim Tay). */
function bloqueRayonX(q: Pion): boolean {
  return !q.silence && (MODELES.get(q.modele)?.capacites ?? []).some((c) => c.declencheur === 'aura' && c.effets.some((b) => b.brique === 'bloquer_rayon_x'));
}

/**
 * Pions adverses que ce pion peut attaquer (ligne droite, arrêtée au premier pion sauf Rayon X ; un pion qui bloque
 * le Rayon X arrête quand même le tir adverse).
 */
export function ciblesPions(etat: Etat, p: Pion): Pion[] {
  if (p.interdits.includes('attaquer')) return [];
  const resultat = new Set<Pion>();
  const m = p.portee;
  if (m.cases === 0 || m.saut) return [];
  for (const origine of casesDu(p)) {
    for (const [dx, dy] of m.directions) {
      for (let i = 1; i <= m.cases; i++) {
        const x = origine.x + dx * i, y = origine.y + dy * i;
        if (!dansPlateau(x, y)) break;
        if (etat.options.caseDetruiteBloqueTir && estDetruite(etat, x, y)) break;
        const q = pionEn(etat, x, y);
        if (!q || q === p) continue;
        // Portée minimale (« 2-4 H V ») : un pion trop proche n'est pas une cible, mais il arrête la ligne de tir.
        if (q.proprietaire !== p.proprietaire && i >= (m.min ?? 1)) resultat.add(q);
        if (!aMotCle(p, 'Rayon X') || (q.proprietaire !== p.proprietaire && bloqueRayonX(q))) break;
      }
    }
  }
  if (p.interdits.includes('attaquer_adjacent')) return [...resultat].filter((q) => !adjacents(p, q));
  return [...resultat];
}

/**
 * Cases que ce pion peut atteindre par une attaque depuis sa position (survol de l'interface) : la ligne de tir
 * s'arrête à la première case occupée, sauf Rayon X ; la case occupée est comprise.
 */
export function casesPortee(etat: Etat, p: Pion): Case[] {
  const resultat: Case[] = [];
  const m = p.portee;
  if (m.cases === 0 || m.saut) return resultat;
  for (const origine of casesDu(p)) {
    for (const [dx, dy] of m.directions) {
      for (let i = 1; i <= m.cases; i++) {
        const x = origine.x + dx * i, y = origine.y + dy * i;
        if (!dansPlateau(x, y)) break;
        if (etat.options.caseDetruiteBloqueTir && estDetruite(etat, x, y)) break;
        const q = pionEn(etat, x, y);
        if (q === p) continue;
        if (i >= (m.min ?? 1) && !resultat.some((c) => c.x === x && c.y === y)) resultat.push({ x, y });
        if (q && (!aMotCle(p, 'Rayon X') || (q.proprietaire !== p.proprietaire && bloqueRayonX(q)))) break;
      }
    }
  }
  return resultat;
}

/**
 * Bâtiments adverses attaquables : un pion sur la dernière rangée du plateau côté adverse attaque le bâtiment
 * de sa colonne, s'il a une portée verticale (interprétation de « avec sa portée normale »).
 */
export function ciblesBatiments(etat: Etat, p: Pion): Batiment[] {
  if (p.interdits.includes('attaquer')) return [];
  if (p.y !== rangeeAbsolue(p.proprietaire, TAILLE) || p.portee.cases < 1 || !aDirectionVerticale(p.portee)) return [];
  const colonnes = casesDu(p).map((c) => c.x);
  return etat.batiments.filter((b) => b.proprietaire !== p.proprietaire && colonnes.includes(b.colonne));
}

/** Les 4 cases en croix autour d'un pion (hors ses propres cases). */
export function casesAutour(p: Pion): Case[] {
  const propres = casesDu(p);
  const resultat: Case[] = [];
  for (const c of propres) {
    for (const [dx, dy] of ORTHOGONALES) {
      const v = { x: c.x + dx, y: c.y + dy };
      if (dansPlateau(v.x, v.y) && !propres.some((o) => memeCase(o, v)) && !resultat.some((o) => memeCase(o, v))) resultat.push(v);
    }
  }
  return resultat;
}

/** Camouflage : un pion ne peut être ciblé ni par les sorts ni par les actifs adverses. */
export function peutEtreCibleParEffet(p: Pion, parJoueur: IdJoueur): boolean {
  return p.proprietaire === parJoueur || !aMotCle(p, 'Camouflage');
}

/** Ancré : un pion ne peut pas être déplacé, repoussé ou attiré par les effets adverses. */
export function peutEtreDeplaceParEffet(p: Pion, parJoueur: IdJoueur): boolean {
  return p.proprietaire === parJoueur || !aMotCle(p, 'Ancré');
}
