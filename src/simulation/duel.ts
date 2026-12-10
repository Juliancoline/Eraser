// Simulation de duels entre deux pions, avec une IA identique pour les deux camps.
// Elle utilise les vraies règles du moteur (déplacements, lignes de tir, combat) : c'est un test des règles,
// et le début des outils de simulation de l'étape 5.
//
// Deux IA :
// - « agressive » : s'approche et attaque dès que possible (un tireur tire du plus loin qu'il peut). C'est le style
//   de jeu qui retrouve le triangle de base de la simulation d'origine ; elle sert de référence aux tests.
// - « prudente » : regarde deux coups en avance (son coup et la meilleure réponse adverse) et esquive les menaces.

import { resoudreAttaque } from '../moteur/combat.ts';
import { retirerMorts } from '../moteur/effets.ts';
import { ciblesPions, destinations } from '../moteur/geometrie.ts';
import { suivant } from '../moteur/hasard.ts';
import { creerPartie, poserPion } from '../moteur/partie.ts';
import type { Case, Etat, IdJoueur, Pion } from '../moteur/types.ts';

interface Coup { vers: Case | null; cible: string | null }

export interface ResultatDuel { vainqueur: IdJoueur | null; tours: number }

const pionDe = (e: Etat, j: IdJoueur): Pion | undefined => e.pions.find((p) => p.proprietaire === j);

function coups(e: Etat, p: Pion): Coup[] {
  const resultat: Coup[] = [];
  const positions: (Case | null)[] = [null, ...destinations(e, p)];
  const depart = { x: p.x, y: p.y };
  for (const vers of positions) {
    if (vers) { p.x = vers.x; p.y = vers.y; }
    resultat.push({ vers, cible: null });
    for (const q of ciblesPions(e, p)) resultat.push({ vers, cible: q.uid });
    p.x = depart.x; p.y = depart.y;
  }
  return resultat;
}

function jouerCoup(e: Etat, j: IdJoueur, coup: Coup): Etat {
  const s = structuredClone(e);
  const p = pionDe(s, j)!;
  if (coup.vers) { p.x = coup.vers.x; p.y = coup.vers.y; }
  if (coup.cible) { resoudreAttaque(s, p, { pion: coup.cible }); retirerMorts(s, []); }
  return s;
}

const distance = (a: Pion, b: Pion) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/** Évaluation d'une position du point de vue de j, à qui c'est le tour de jouer. */
function evaluer(e: Etat, j: IdJoueur): number {
  const moi = pionDe(e, j), lui = pionDe(e, j === 0 ? 1 : 0);
  if (!lui) return 1000;
  if (!moi) return -1000;
  for (const c of coups(e, moi)) if (c.cible && !pionDe(jouerCoup(e, j, c), j === 0 ? 1 : 0)) return 500;
  const coupsPourMeTuer = lui.atk > 0 ? Math.ceil(moi.pv / lui.atk) : 99;
  const coupsPourLeTuer = moi.atk > 0 ? Math.ceil(lui.pv / moi.atk) : 99;
  return 40 * (coupsPourMeTuer - coupsPourLeTuer) - 0.5 * distance(moi, lui);
}

/** Choisit le meilleur coup : maximise le pire résultat après la meilleure réponse adverse. */
function choisir(e: Etat, j: IdJoueur, alea: () => number): Coup {
  const adv: IdJoueur = j === 0 ? 1 : 0;
  let meilleurs: Coup[] = [];
  let meilleur = -Infinity;
  for (const c of coups(e, pionDe(e, j)!)) {
    const s1 = jouerCoup(e, j, c);
    const lui = pionDe(s1, adv);
    let valeur: number;
    if (!lui) valeur = 10000;
    else {
      valeur = Infinity;
      for (const r of coups(s1, lui)) {
        const s2 = jouerCoup(s1, adv, r);
        valeur = Math.min(valeur, pionDe(s2, j) ? evaluer(s2, j) : -1000);
      }
    }
    if (valeur > meilleur + 1e-9) { meilleur = valeur; meilleurs = [c]; }
    else if (Math.abs(valeur - meilleur) <= 1e-9) meilleurs.push(c);
  }
  return meilleurs[Math.floor(alea() * meilleurs.length)];
}

/** IA agressive : attaque si possible, sinon se rapproche de l'adversaire. */
function choisirAgressif(e: Etat, j: IdJoueur): Coup {
  const p = pionDe(e, j)!, q = pionDe(e, j === 0 ? 1 : 0)!;
  const tireur = p.portee.cases > 1;
  let meilleur: Coup = { vers: null, cible: null };
  let score = Infinity;
  for (const c of coups(e, p)) {
    const pos = c.vers ?? { x: p.x, y: p.y };
    const d = Math.abs(pos.x - q.x) + Math.abs(pos.y - q.y);
    const s = c.cible ? -100 + (tireur ? -d : d) : d;
    if (s < score) { score = s; meilleur = c; }
  }
  return meilleur;
}

export type StyleIA = 'agressive' | 'prudente';

/** Générateur aléatoire à graine propre à la simulation (le hasard de la partie reste celui de l'état). */
export function creerAlea(graine: number): () => number {
  let etatAlea = graine >>> 0;
  return () => { const [v, n] = suivant(etatAlea); etatAlea = n; return v; };
}

/** Partie de simulation : sans decks ni mains, en phase de combat, le joueur 0 commence. */
export function partieDeSimulation(graine: number): Etat {
  // Tour par phases : l'IA joue ses déplacements et attaques, puis passe ; l'ordre libre n'y change rien.
  const e = creerPartie({ graine, options: { premierJoueur: 0, tourLibre: false } });
  e.decks = { khim_tay: [], hera: [], filitus: [], renanda: [] };
  e.joueurs.forEach((j) => { j.main = []; });
  e.phase = 'combat';
  return e;
}

/**
 * Un duel : le pion du joueur 0 part d'une case au hasard de ses 2 premières rangées, celui du joueur 1 des siennes ;
 * le premier joueur est tiré au sort. Partie nulle après toursMax tours de chaque camp.
 */
export function duel(modele0: string, modele1: string, graine: number, ia: StyleIA = 'agressive', toursMax = 40): ResultatDuel {
  const alea = creerAlea(graine);
  let e = partieDeSimulation(graine);
  poserPion(e, modele0, 0, { x: Math.floor(alea() * 8), y: Math.floor(alea() * 2) });
  poserPion(e, modele1, 1, { x: Math.floor(alea() * 8), y: 6 + Math.floor(alea() * 2) });
  let j: IdJoueur = alea() < 0.5 ? 0 : 1;
  for (let tour = 1; tour <= toursMax * 2; tour++) {
    e.joueurActif = j;
    e = jouerCoup(e, j, ia === 'agressive' ? choisirAgressif(e, j) : choisir(e, j, alea));
    const p0 = pionDe(e, 0), p1 = pionDe(e, 1);
    if (!p0 || !p1) return { vainqueur: p0 ? 0 : p1 ? 1 : null, tours: Math.ceil(tour / 2) };
    j = j === 0 ? 1 : 0;
  }
  return { vainqueur: null, tours: toursMax };
}

export interface BilanDuels { victoiresA: number; victoiresB: number; nuls: number; parties: number }

/** Joue n duels entre deux modèles, en alternant les camps. */
export function serieDeDuels(modeleA: string, modeleB: string, n: number, ia: StyleIA = 'agressive', graine = 1): BilanDuels {
  const bilan: BilanDuels = { victoiresA: 0, victoiresB: 0, nuls: 0, parties: n };
  for (let i = 0; i < n; i++) {
    const aEnZero = i % 2 === 0;
    const r = duel(aEnZero ? modeleA : modeleB, aEnZero ? modeleB : modeleA, graine + i, ia);
    if (r.vainqueur === null) bilan.nuls++;
    else if ((r.vainqueur === 0) === aEnZero) bilan.victoiresA++;
    else bilan.victoiresB++;
  }
  return bilan;
}
