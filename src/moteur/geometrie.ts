// Géométrie du plateau : occupation, déplacements, lignes de tir, zones.

import { JETONS, MODELES } from './cartes.ts';
import { aDirectionVerticale, ORTHOGONALES } from './notation.ts';
import type { Batiment, Case, Etat, IdJoueur, OptionsRegles, Pion } from './types.ts';

/** Largeur du plateau : 8 colonnes. */
export const LARGEUR = 8;
/** Nombre de rangées du plateau par défaut (8 × 8). */
export const TAILLE = 8;

/** Ce dont la géométrie a besoin de l'état : ses options (nombre de rangées). */
export type AvecOptions = { options: Pick<OptionsRegles, 'rangeesPlateau'> };

/**
 * Nombre de rangées du plateau : 9 (option rangeesPlateau, demande de Julian du 14/12/2026, règle du jeu depuis le
 * 17/12/2026). Une partie d'avant, sans l'option, garde 8 rangées.
 */
export const hauteur = (e: AvecOptions) => e.options.rangeesPlateau ?? TAILLE;

export const dansPlateau = (e: AvecOptions, x: number, y: number) => x >= 0 && x < LARGEUR && y >= 0 && y < hauteur(e);

/** Toutes les cases du plateau, rangée par rangée. */
export function toutesLesCases(e: AvecOptions): Case[] {
  const h = hauteur(e), r: Case[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < LARGEUR; x++) r.push({ x, y });
  return r;
}
export const memeCase = (a: Case, b: Case) => a.x === b.x && a.y === b.y;
export const adversaire = (j: IdJoueur): IdJoueur => (j === 0 ? 1 : 0);

/** Cases occupées par un pion (un pion large occupe plusieurs cases d'une même rangée, vers la droite). */
export function casesDu(p: Pick<Pion, 'x' | 'y' | 'largeur'>): Case[] {
  // Une boucle plutôt qu'Array.from avec une fonction : appelée sans cesse par l'IA (6 % de son temps, 22/12/2026).
  const r: Case[] = [];
  for (let i = 0; i < p.largeur; i++) r.push({ x: p.x + i, y: p.y });
  return r;
}

export function pionEn(etat: Etat, x: number, y: number): Pion | undefined {
  return etat.pions.find((p) => p.y === y && x >= p.x && x < p.x + p.largeur);
}

export const estDetruite = (etat: Etat, x: number, y: number) => etat.casesDetruites.some((c) => c.x === x && c.y === y);
export const aMotCle = (p: Pion, m: Pion['motsCles'][number]) => p.motsCles.includes(m);

/** Rangée absolue y correspondant à la rangée r (1 à 8, ou 9) du point de vue d'un joueur. */
export const rangeeAbsolue = (e: AvecOptions, joueur: IdJoueur, r: number) => (joueur === 0 ? r - 1 : hauteur(e) - r);

export function dansZoneDeploiement(etat: Etat, joueur: IdJoueur, y: number): boolean {
  const n = etat.options.rangeesDeploiement;
  return joueur === 0 ? y < n : y >= hauteur(etat) - n;
}

/** Cases libres où un pion de largeur donnée peut être posé (zone de déploiement, toutes ses cases libres). */
export function casesDeploiement(etat: Etat, joueur: IdJoueur, largeur = 1): Case[] {
  const resultat: Case[] = [];
  for (let y = 0; y < hauteur(etat); y++) {
    if (!dansZoneDeploiement(etat, joueur, y)) continue;
    for (let x = 0; x + largeur <= LARGEUR; x++) {
      const cases = casesDu({ x, y, largeur });
      if (cases.every((c) => !pionEn(etat, c.x, c.y) && !estDetruite(etat, c.x, c.y))) resultat.push({ x, y });
    }
  }
  return resultat;
}

export function adjacents(a: Pion, b: Pion): boolean {
  return casesDu(a).some((ca) => casesDu(b).some((cb) => Math.abs(ca.x - cb.x) + Math.abs(ca.y - cb.y) === 1));
}

/**
 * Mal de l'invocation atténué (option malInvocationEmpereurs) : ce pion, arrivé en jeu ce tour, n'atteint
 * aucun Empereur par ses attaques, sauf s'il est Enragé.
 */
export function malInvocation(etat: Etat, p: Pion): boolean {
  return !!etat.options.malInvocationEmpereurs && !p.empereur && p.arriveTour === etat.tour && !aMotCle(p, 'Enragé');
}

/** Toutes les cases de ce pion sont dans la moitié du plateau de son joueur (la rangée du milieu d'un plateau de 9 n'en est pas). */
export function dansSaMoitie(etat: Etat, q: Pion): boolean {
  const h = hauteur(etat);
  return casesDu(q).every((c) => (q.proprietaire === 0 ? c.y < Math.floor(h / 2) : c.y >= Math.ceil(h / 2)));
}

/**
 * Le pion p, arrivé ce tour, ne peut pas atteindre cet Empereur q (mal de l'invocation). Avec malInvocationMoitie
 * (16/12/2026), un Empereur sorti de sa moitié du plateau n'est plus protégé.
 */
export function empereurEpargne(etat: Etat, p: Pion, q: Pion): boolean {
  return !!q.empereur && malInvocation(etat, p) && (!etat.options.malInvocationMoitie || dansSaMoitie(etat, q));
}

/** Un pion adverse Magnétique adjacent l'empêche de se déplacer. */
export function estImmobilise(etat: Etat, p: Pion): boolean {
  return etat.pions.some((q) => q !== p && aMotCle(q, 'Magnétique')
    && (q.proprietaire !== p.proprietaire || etat.options.magnetiqueAllies) && adjacents(p, q));
}

/** Une case où ce pion peut s'arrêter (toutes ses cases dans le plateau, libres, non détruites sauf Vol). */
function peutSArreter(etat: Etat, p: Pion, x: number, y: number): boolean {
  return casesDu({ x, y, largeur: p.largeur }).every((c) => {
    if (!dansPlateau(etat, c.x, c.y)) return false;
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
      if (!casesDu({ x, y, largeur: p.largeur }).every((c) => dansPlateau(etat, c.x, c.y))) break;
      if (peutSArreter(etat, p, x, y)) { if (i >= min) resultat.push({ x, y }); continue; }
      if (aMotCle(p, 'Vol')) continue; // Vol passe au-dessus des pions et des cases détruites
      const bloquants = casesDu({ x, y, largeur: p.largeur }).map((c) => pionEn(etat, c.x, c.y)).filter((o): o is Pion => !!o && o !== p);
      const bloqueParPion = bloquants.length > 0;
      // Ionde des jungles : traverse les jetons Arbre comme s'il avait Vol (mode « traverser:<jeton> »), pas les autres pions.
      // Rempart, Muraille (16/12/2026) : les pions de leur propriétaire les traversent.
      const traverse = passeAuDessus(p) || bloquants.every((o) => p.modes.includes(`traverser:${o.modele}`) || (o.proprietaire === p.proprietaire && laissePasserAllies(o)));
      if (!(traverse && bloqueParPion && !casesDu({ x, y, largeur: p.largeur }).some((c) => estDetruite(etat, c.x, c.y)))) break;
    }
  }
  return resultat;
}

/** Aura « bloque les tirs Rayon X adverses » (Mur de Khim Tay). */
function bloqueRayonX(q: Pion): boolean {
  return !q.silence && (MODELES.get(q.modele)?.capacites ?? []).some((c) => c.declencheur === 'aura' && c.effets.some((b) => b.brique === 'bloquer_rayon_x'));
}

/** Briques d'aura du modèle de ce pion (comme bloqueRayonX : sans les capacités copiées ou données par un effet). */
function briquesAura(q: Pion, brique: string) {
  if (q.silence) return [];
  return (MODELES.get(q.modele)?.capacites ?? []).filter((c) => c.declencheur === 'aura').flatMap((c) => c.effets.filter((b) => b.brique === brique));
}

/**
 * Les pions de son propriétaire tirent par-dessus ce pion : jeton Muraille (champ tir_allie_par_dessus de jetons.json),
 * ou aura tir_allie_par_dessus (Voile noire, 16/12/2026).
 */
function laisseTirerAllies(q: Pion): boolean {
  return !q.silence && (JETONS.get(q.modele)?.tirAllieParDessus === true || briquesAura(q, 'tir_allie_par_dessus').length > 0);
}

/** Dégâts en plus d'une attaque alliée qui passe à travers ce pion (Voile noire : aura tir_allie_par_dessus, bonus). */
export function bonusTirAllie(q: Pion): number {
  return briquesAura(q, 'tir_allie_par_dessus').reduce((s, b) => s + (typeof b.bonus === 'number' ? b.bonus : 0), 0);
}

/** Les pions de son propriétaire traversent ce pion pendant leur déplacement (Rempart, Muraille : aura traversable_allies, 16/12/2026). */
const laissePasserAllies = (q: Pion) => briquesAura(q, 'traversable_allies').length > 0;

/**
 * Pions qu'une attaque en ligne droite de p traverse avant d'atteindre la case visée (sans l'attaquant ni la cible) :
 * pour Sœur sombre (+1 dégât par pion ou Empereur traversé) et la Voile noire. Rien pour un saut en L.
 */
export function pionsTraverses(etat: Etat, p: Pion, vers: readonly Case[]): Pion[] {
  if (p.portee.saut) return [];
  for (const origine of casesDu(p)) {
    for (const [dx, dy] of p.portee.directions) {
      for (const c of vers) {
        const n = dx !== 0 ? (c.x - origine.x) / dx : (c.y - origine.y) / dy;
        if (!Number.isInteger(n) || n < 1 || n > p.portee.cases || origine.x + dx * n !== c.x || origine.y + dy * n !== c.y) continue;
        const traverses: Pion[] = [];
        for (let i = 1; i < n; i++) {
          const q = pionEn(etat, origine.x + dx * i, origine.y + dy * i);
          if (q && q !== p && !vers.some((v) => casesDu(q).some((d) => memeCase(d, v))) && !traverses.includes(q)) traverses.push(q);
        }
        return traverses;
      }
    }
  }
  return [];
}

/**
 * Le pion q, rencontré sur la ligne de tir du pion p, arrête-t-il ce tir ? Non si p a Rayon X (sauf si q est un pion
 * adverse qui bloque le Rayon X), ni si q est un pion allié par-dessus lequel on tire (Muraille).
 */
export function arreteLeTir(p: Pion, q: Pion): boolean {
  const allie = q.proprietaire === p.proprietaire;
  if (allie && laisseTirerAllies(q)) return false;
  if (!aMotCle(p, 'Rayon X')) return true;
  return !allie && bloqueRayonX(q);
}

/** Cases du plateau à un saut de cavalier de l'une des cases du pion (portée « L » : aucune ligne de tir). */
function casesEnL(etat: AvecOptions, p: Pion): Case[] {
  const propres = casesDu(p);
  const resultat: Case[] = [];
  for (const origine of propres) {
    for (const [dx, dy] of p.portee.directions) {
      const c = { x: origine.x + dx, y: origine.y + dy };
      if (dansPlateau(etat, c.x, c.y) && !propres.some((o) => memeCase(o, c)) && !resultat.some((o) => memeCase(o, c))) resultat.push(c);
    }
  }
  return resultat;
}

/**
 * Pions adverses que ce pion peut attaquer : en ligne droite, arrêtée au premier pion (sauf Rayon X, et sauf un pion
 * allié par-dessus lequel on tire ; un pion qui bloque le Rayon X arrête quand même le tir adverse). Avec une portée
 * « L », les pions adverses situés à un saut de cavalier, par-dessus les pions.
 */
/**
 * Un pion allié blessé que ce pion peut viser pour le soigner (Khim Tay - la Vie et la Mort : « ses attaques soignent
 * les pions alliés », mode soigne_allies) ; un Empereur n'est pas un pion.
 */
export const soignable = (p: Pion, q: Pion) => p.modes.includes('soigne_allies') && q !== p && q.proprietaire === p.proprietaire && !q.empereur && q.pv < q.pvMax;

/**
 * Ce pion peut attaquer q : un pion ou Empereur adverse, un allié qu'il soigne (soignable), ou un autre pion allié s'il
 * attaque ses alliés (aura attaque_allies, Fidèle d'Héra, 16/12/2026 : « il peut attaquer aussi les pions alliés »,
 * pas les Empereurs).
 */
const attaquable = (p: Pion, q: Pion) => q.proprietaire !== p.proprietaire || soignable(p, q)
  || (p.modes.includes('attaque_allies') && q !== p && !q.empereur);

/** Attaquer ce pion blesserait un allié (attaque possible par attaque_allies, pas un soin) : les IA s'en abstiennent. */
export function blesseUnAllie(etat: Etat, p: Pion, cible: string): boolean {
  const q = etat.pions.find((x) => x.uid === cible);
  return !!q && q.proprietaire === p.proprietaire && !soignable(p, q);
}

export function ciblesPions(etat: Etat, p: Pion): Pion[] {
  const cibles = ciblesPionsSansMal(etat, p);
  // Un Empereur reste dans la ligne de tir (il l'arrête), mais n'est pas une cible pour un pion qui vient d'arriver.
  return malInvocation(etat, p) ? cibles.filter((q) => !empereurEpargne(etat, p, q)) : cibles;
}

function ciblesPionsSansMal(etat: Etat, p: Pion): Pion[] {
  if (p.interdits.includes('attaquer')) return [];
  const resultat = new Set<Pion>();
  const m = p.portee;
  if (m.cases === 0) return [];
  if (m.saut) {
    for (const c of casesEnL(etat, p)) {
      const q = pionEn(etat, c.x, c.y);
      if (q && attaquable(p, q)) resultat.add(q);
    }
    return [...resultat];
  }
  for (const origine of casesDu(p)) {
    for (const [dx, dy] of m.directions) {
      for (let i = 1; i <= m.cases; i++) {
        const x = origine.x + dx * i, y = origine.y + dy * i;
        if (!dansPlateau(etat, x, y)) break;
        if (etat.options.caseDetruiteBloqueTir && estDetruite(etat, x, y)) break;
        const q = pionEn(etat, x, y);
        if (!q || q === p) continue;
        // Portée minimale (« 2-4 H V ») : un pion trop proche n'est pas une cible, mais il arrête la ligne de tir.
        if (attaquable(p, q) && i >= (m.min ?? 1)) resultat.add(q);
        if (arreteLeTir(p, q)) break;
      }
    }
  }
  if (p.interdits.includes('attaquer_adjacent')) return [...resultat].filter((q) => !adjacents(p, q));
  return [...resultat];
}

/**
 * Cases que ce pion peut atteindre par une attaque depuis sa position (survol de l'interface) : la ligne de tir
 * s'arrête à la première case occupée, sauf Rayon X ; la case occupée est comprise. Portée « L » : les cases à un
 * saut de cavalier, occupées ou non.
 */
export function casesPortee(etat: Etat, p: Pion): Case[] {
  const resultat: Case[] = [];
  const m = p.portee;
  if (m.cases === 0) return resultat;
  if (m.saut) return casesEnL(etat, p);
  for (const origine of casesDu(p)) {
    for (const [dx, dy] of m.directions) {
      for (let i = 1; i <= m.cases; i++) {
        const x = origine.x + dx * i, y = origine.y + dy * i;
        if (!dansPlateau(etat, x, y)) break;
        if (etat.options.caseDetruiteBloqueTir && estDetruite(etat, x, y)) break;
        const q = pionEn(etat, x, y);
        if (q === p) continue;
        if (i >= (m.min ?? 1) && !resultat.some((c) => c.x === x && c.y === y)) resultat.push({ x, y });
        if (q && arreteLeTir(p, q)) break;
      }
    }
  }
  return resultat;
}

/** Rangée (hors plateau) où se trouvent les bâtiments d'un joueur : une rangée de plus, derrière sa rangée 1. */
export const rangeeBatiments = (e: AvecOptions, joueur: IdJoueur) => (joueur === 0 ? -1 : hauteur(e));

/**
 * Colonnes de la rangée de bâtiments adverse que ce pion atteint par une attaque (option batimentsAPortee) : la
 * rangée de bâtiments compte comme une rangée de plus du plateau. Mêmes règles que pour un pion : ligne droite arrêtée
 * au premier pion (sauf Rayon X, et sauf un pion allié par-dessus lequel on tire), distance minimale, saut en L.
 */
export function colonnesBatimentsAPortee(etat: Etat, p: Pion): number[] {
  const m = p.portee;
  if (m.cases === 0) return [];
  const yBat = rangeeBatiments(etat, adversaire(p.proprietaire));
  const colonnes = new Set<number>();
  for (const origine of casesDu(p)) {
    for (const [dx, dy] of m.directions) {
      if (m.saut) {
        if (origine.y + dy === yBat && origine.x + dx >= 0 && origine.x + dx < LARGEUR) colonnes.add(origine.x + dx);
        continue;
      }
      // Seules les directions qui vont vers la rangée de bâtiments l'atteignent, au bout de n pas.
      const n = (yBat - origine.y) / dy;
      if (dy === 0 || n < 1 || n > m.cases || n < (m.min ?? 1)) continue;
      const colonne = origine.x + dx * n;
      if (colonne < 0 || colonne >= LARGEUR) continue;
      let libre = true;
      for (let i = 1; i < n && libre; i++) {
        const x = origine.x + dx * i, y = origine.y + dy * i;
        if (etat.options.caseDetruiteBloqueTir && estDetruite(etat, x, y)) libre = false;
        const q = pionEn(etat, x, y);
        if (q && q !== p && arreteLeTir(p, q)) libre = false;
      }
      if (libre) colonnes.add(colonne);
    }
  }
  return [...colonnes];
}

/**
 * Bâtiments adverses attaquables. Règle en vigueur (option batimentsAPortee, demande de Julian du 12/12/2026) : tout
 * bâtiment à portée du pion, la rangée de bâtiments comptant comme une rangée de plus derrière la dernière rangée du
 * plateau. Ancienne règle (option à false) : un pion sur la dernière rangée adverse attaque le bâtiment de sa colonne,
 * s'il a une portée verticale.
 */
export function ciblesBatiments(etat: Etat, p: Pion): Batiment[] {
  if (p.interdits.includes('attaquer')) return [];
  const adverses = etat.batiments.filter((b) => b.proprietaire !== p.proprietaire);
  if (!adverses.length) return [];
  if (etat.options.batimentsAPortee) {
    const colonnes = colonnesBatimentsAPortee(etat, p);
    return adverses.filter((b) => colonnes.includes(b.colonne));
  }
  if (p.y !== rangeeAbsolue(etat, p.proprietaire, hauteur(etat)) || p.portee.cases < 1 || !aDirectionVerticale(p.portee)) return [];
  const colonnes = casesDu(p).map((c) => c.x);
  return adverses.filter((b) => colonnes.includes(b.colonne));
}

/** Les 4 cases en croix autour d'un pion (hors ses propres cases). */
export function casesAutour(etat: AvecOptions, p: Pion): Case[] {
  const propres = casesDu(p);
  const resultat: Case[] = [];
  for (const c of propres) {
    for (const [dx, dy] of ORTHOGONALES) {
      const v = { x: c.x + dx, y: c.y + dy };
      if (dansPlateau(etat, v.x, v.y) && !propres.some((o) => memeCase(o, v)) && !resultat.some((o) => memeCase(o, v))) resultat.push(v);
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
