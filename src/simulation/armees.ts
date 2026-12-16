// Batailles automatiques entre deux petites armées (étape 5 : simulations de petites armées, avec taux de victoire).
//
// Chaque armée est une liste d'ids de modèles de pions (cartes ou jetons), posés dans la zone de déploiement de son
// camp à des positions symétriques, tirées avec une graine. Pas d'Empereurs ni de cartes en main : le camp qui élimine
// tous les pions adverses (jetons compris) gagne ; la partie est nulle après toursMax tours de chaque camp.
//
// Les actions passent par le vrai moteur (appliquer) : limite de 3 pions déplacés par tour, Rapide, déplacement avant
// l'attaque, Double attaque, Magnétique, Riposte, Explosif, Bouclier, Blindé, déclencheurs à la mort, à l'élimination,
// au début du tour… L'IA, elle, estime les coups sans copier l'état, avec les fonctions pures du moteur.
//
// L'IA (identique pour les deux camps, déterministe pour une graine donnée) choisit à chaque pas, parmi tous ses pions,
// l'action qui rapporte le plus : se déplacer puis attaquer, attaquer sur place, ou seulement se placer. Elle compte :
// - la valeur de l'attaque : dégâts rapportés aux PV de la cible (concentrer le feu sur la plus abîmée), gros bonus
//   pour une élimination, éclats d'Explosif (alliés en négatif), Riposte subie ;
// - le danger de la case d'arrivée : dégâts que les pions adverses pourraient lui infliger au tour suivant (en se
//   déplaçant puis en tirant), surtout s'ils suffisent à l'éliminer. Ce poids (la prudence) baisse au fil des tours
//   pour éviter que les deux armées s'observent sans fin ;
// - l'approche : se rapprocher des pions adverses jusqu'à sa portée.

import { MODELES, JETONS } from '../moteur/cartes.ts';
import { adversaire, aMotCle, arreteLeTir, blesseUnAllie, casesAutour, casesDeploiement, casesDu, dansPlateau, destinations, estDetruite, estImmobilise, hauteur, LARGEUR, pionEn } from '../moteur/geometrie.ts';
import { appliquer, attaquesMax, ciblesPossibles, deplacementsPossibles, poserPion } from '../moteur/partie.ts';
import type { Action, Case, Etat, IdJoueur, Pion } from '../moteur/types.ts';
import { creerAlea, partieDeSimulation } from './commun.ts';

export interface OptionsBataille {
  /** Graine des positions de départ et des choix de l'IA. */
  graine?: number;
  /** Joueur qui commence (0 par défaut). */
  premier?: IdJoueur;
  /** Nombre maximum de tours de chaque camp avant la partie nulle (50 par défaut). */
  toursMax?: number;
}

export interface ResultatBataille {
  vainqueur: IdJoueur | null;
  /** Nombre de tours de jeu (un tour = chaque camp a joué une fois, le dernier peut être incomplet). */
  tours: number;
  /** Pions restants de chaque camp à la fin. */
  survivants: [number, number];
}

export interface BilanBatailles {
  victoiresA: number;
  victoiresB: number;
  nuls: number;
  parties: number;
  toursMoyens: number;
}

const TOURS_MAX = 50;
/** Taille d'une armée : au plus 8 pions (la moitié de la zone de déploiement). */
const PIONS_MAX = 8;

// ---------------------------------------------------------------- armées

function largeurDu(id: string): number {
  return MODELES.get(id)?.largeur ?? 1;
}

/** Vérifie qu'une armée ne contient que des modèles de pions connus ; renvoie un message d'erreur ou null. */
export function erreurArmee(armee: readonly string[]): string | null {
  if (armee.length === 0) return 'Une armée doit compter au moins un pion.';
  if (armee.length > PIONS_MAX) return `Une armée compte au plus ${PIONS_MAX} pions.`;
  for (const id of armee) {
    const m = MODELES.get(id);
    if (!m && !JETONS.has(id)) return `« ${id} » n'est ni une carte ni un jeton connu.`;
    if (m && m.categorie !== 'Pion') return `« ${id} » (${m.nom}) n'est pas un pion : c'est un ${m.categorie.toLowerCase()}.`;
  }
  return null;
}

/** Nom affichable d'une armée : « Chevalier, Guerrier, Archer (Filitus) ». */
export function nomArmee(armee: readonly string[]): string {
  return armee.map((id) => MODELES.get(id)?.nom ?? JETONS.get(id)?.nom ?? id).join(', ');
}

/** Mélange une copie de la liste avec le générateur donné. */
function melangee<T>(liste: readonly T[], alea: () => number): T[] {
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i--) {
    const k = Math.floor(alea() * (i + 1));
    [copie[i], copie[k]] = [copie[k], copie[i]];
  }
  return copie;
}

/**
 * Pose les deux armées : le pion i du joueur 0 sur une case libre au hasard de sa zone de déploiement, le pion i du
 * joueur 1 sur la case symétrique (même colonne, rangée miroir) si elle est libre, sinon au hasard dans sa zone.
 */
function deployer(e: Etat, armees: [readonly string[], readonly string[]], alea: () => number): void {
  // Les pions larges d'abord, pour qu'ils trouvent leur place.
  const ordonner = (a: readonly string[]) => melangee(a, alea).sort((x, y) => largeurDu(y) - largeurDu(x));
  const ordre: [string[], string[]] = [ordonner(armees[0]), ordonner(armees[1])];
  const tirer = (cases: Case[], largeur: number) => {
    // Un pion large se colle à un bord quand il le peut, pour laisser la place aux suivants.
    const auBord = largeur > 1 ? cases.filter((c) => c.x === 0 || c.x + largeur === LARGEUR) : [];
    const choix = auBord.length ? auBord : cases;
    return choix[Math.floor(alea() * choix.length)];
  };
  for (let i = 0; i < Math.max(ordre[0].length, ordre[1].length); i++) {
    let posee: Case | null = null;
    if (i < ordre[0].length) {
      const libres = casesDeploiement(e, 0, largeurDu(ordre[0][i]));
      if (!libres.length) throw new Error('Plus de place dans la zone de déploiement du joueur 0.');
      posee = tirer(libres, largeurDu(ordre[0][i]));
      poserPion(e, ordre[0][i], 0, posee);
    }
    if (i < ordre[1].length) {
      const libres = casesDeploiement(e, 1, largeurDu(ordre[1][i]));
      if (!libres.length) throw new Error('Plus de place dans la zone de déploiement du joueur 1.');
      const miroir = posee ? libres.find((c) => c.x === posee!.x && c.y === hauteur(e) - 1 - posee!.y) : undefined;
      poserPion(e, ordre[1][i], 1, miroir ?? tirer(libres, largeurDu(ordre[1][i])));
    }
  }
}

// ---------------------------------------------------------------- estimations de l'IA

/** Dégâts estimés d'une suite de coups (ATK de chaque coup) sur un pion : Bouclier annule le premier, Blindé réduit. */
function degatsEstimes(victime: Pion, coups: number[]): number {
  let bouclier = aMotCle(victime, 'Bouclier');
  let total = 0;
  for (const atk of coups) {
    if (atk <= 0) continue;
    if (bouclier) { bouclier = false; continue; }
    total += aMotCle(victime, 'Blindé') ? Math.max(1, atk - 1) : atk;
  }
  return total;
}

/** Valeur d'un pion pour l'IA : ce qu'il inflige par tour et ce qu'il encaisse. */
function valeur(p: Pion): number {
  return 10 + 4 * Math.max(0, p.atk) * attaquesMax(p) + 2 * Math.max(1, p.pvMax);
}

/** Ce que rapportent des dégâts infligés à un pion (ou ce que coûtent ceux qu'il subit). */
function gainDegats(victime: Pion, degats: number): number {
  if (degats <= 0) return 0;
  if (degats >= victime.pv) return 30 + valeur(victime);
  return (0.8 * valeur(victime) * degats) / victime.pv;
}

interface Menace { pion: Pion; coups: number }

/**
 * Cases que les pions adverses pourraient attaquer à leur prochain tour (après un déplacement éventuel),
 * le pion « transparent » mis de côté : la case qu'il quitte ne bloque plus les tirs. Index = y * LARGEUR + x.
 * Une portée « L » menace les cases à un saut de cavalier, sans ligne de tir (ses 8 directions, une seule « case »).
 */
function carteDesMenaces(e: Etat, transparent: Pion, positionsAdverses: Map<Pion, Case[]>): Menace[][] {
  const carte: Menace[][] = Array.from({ length: LARGEUR * hauteur(e) }, () => []);
  const occupe = (x: number, y: number, tireur: Pion) => {
    const o = pionEn(e, x, y);
    return o && o !== transparent && o !== tireur ? o : undefined;
  };
  for (const [q, positions] of positionsAdverses) {
    const m = q.portee;
    const touchees = new Set<number>();
    for (const pos of positions) {
      for (const origine of casesDu({ x: pos.x, y: pos.y, largeur: q.largeur })) {
        for (const [dx, dy] of m.directions) {
          for (let i = 1; i <= m.cases; i++) {
            const x = origine.x + dx * i, y = origine.y + dy * i;
            if (!dansPlateau(e, x, y)) break;
            if (e.options.caseDetruiteBloqueTir && estDetruite(e, x, y)) break;
            if (i >= (m.min ?? 1)) touchees.add(y * LARGEUR + x);
            const o = occupe(x, y, q);
            if (o && !m.saut && arreteLeTir(q, o)) break;
          }
        }
      }
    }
    for (const k of touchees) carte[k].push({ pion: q, coups: attaquesMax(q) });
  }
  return carte;
}

/** Positions d'où chaque pion adverse pourra tirer au prochain tour : sa case et ses destinations. */
function positionsDesAdversaires(e: Etat, j: IdJoueur): Map<Pion, Case[]> {
  const resultat = new Map<Pion, Case[]>();
  for (const q of e.pions) {
    if (q.proprietaire === j || q.atk <= 0 || q.interdits.includes('attaquer') || q.portee.cases === 0) continue;
    const bouge = !q.interdits.includes('deplacer') && !estImmobilise(e, q);
    resultat.set(q, [{ x: q.x, y: q.y }, ...(bouge ? destinations(e, q) : [])]);
  }
  return resultat;
}

const distance = (a: Case, b: Pion) => Math.min(...casesDu(b).map((c) => Math.abs(a.x - c.x) + Math.abs(a.y - c.y)));

interface Contexte {
  e: Etat;
  j: IdJoueur;
  prudence: number;
  menaces: Menace[][];
}

/** Intérêt d'une case pour le pion p : danger (pondéré par la prudence) et approche des pions adverses. */
function interetCase(c: Contexte, p: Pion, pos: Case, eliminees: Set<string>): number {
  const coups = c.menaces[pos.y * LARGEUR + pos.x]
    .filter((m) => !eliminees.has(m.pion.uid))
    .flatMap((m) => Array.from({ length: m.coups }, () => m.pion.atk));
  const risque = gainDegats(p, degatsEstimes(p, coups));
  let approche = 0;
  if (p.portee.cases > 0 && p.atk > 0) {
    const adverses = c.e.pions.filter((q) => q.proprietaire !== c.j && !eliminees.has(q.uid));
    // Une portée « L » frappe à 3 pas (2 puis 1 de côté).
    if (adverses.length) approche = -Math.max(0, Math.min(...adverses.map((q) => distance(pos, q))) - (p.portee.saut ? 3 : p.portee.cases));
  }
  return -c.prudence * risque + approche;
}

/** Valeur d'une attaque de p (déjà placé sur sa case d'attaque) contre q, et pions éliminés selon l'estimation. */
function valeurAttaque(c: Contexte, p: Pion, q: Pion): { valeur: number; eliminees: Set<string>; attaquantMort: boolean } {
  const eliminees = new Set<string>();
  const d = degatsEstimes(q, [p.atk]);
  let total = gainDegats(q, d);
  if (d >= q.pv) eliminees.add(q.uid);
  if (aMotCle(p, 'Explosif')) {
    for (const cs of casesAutour(c.e, q)) {
      const v = pionEn(c.e, cs.x, cs.y);
      if (!v || v === p || v === q) continue;
      const dv = degatsEstimes(v, [p.atk]);
      total += (v.proprietaire === c.j ? -1 : 1) * gainDegats(v, dv);
      if (v.proprietaire !== c.j && dv >= v.pv) eliminees.add(v.uid);
    }
  }
  let attaquantMort = false;
  if (aMotCle(q, 'Riposte') && q.atk > 0 && (c.e.options.riposteSiMort || d < q.pv)) {
    const r = degatsEstimes(p, [q.atk]);
    total -= gainDegats(p, r);
    attaquantMort = r >= p.pv;
  }
  return { valeur: total, eliminees, attaquantMort };
}

interface Choix { pion: string; vers: Case | null; cible: string | null; score: number }

/** Meilleure action du joueur actif, ou null s'il n'a plus rien d'utile à faire. */
function meilleureAction(c0: Omit<Contexte, 'menaces'>, alea: () => number): Choix | null {
  const { e, j } = c0;
  const positionsAdverses = positionsDesAdversaires(e, j);
  let meilleur: Choix | null = null;
  const proposer = (ch: Choix) => {
    ch.score += 1e-3 * alea(); // départage les égalités, de façon reproductible
    if (!meilleur || ch.score > meilleur.score) meilleur = ch;
  };
  for (const p of e.pions.filter((x) => x.proprietaire === j)) {
    const c: Contexte = { ...c0, menaces: carteDesMenaces(e, p, positionsAdverses) };
    const depart = { x: p.x, y: p.y };
    const ici = interetCase(c, p, depart, new Set());
    const positions: (Case | null)[] = [null, ...deplacementsPossibles(e, p.uid)];
    for (const vers of positions) {
      const pos = vers ?? depart;
      p.x = pos.x; p.y = pos.y;
      try {
        for (const uid of ciblesPossibles(e, p.uid).pions) {
          const q = e.pions.find((x) => x.uid === uid)!;
          if (blesseUnAllie(e, p, uid)) continue;
          const a = valeurAttaque(c, p, q);
          if (a.valeur <= 0) continue;
          const apres = a.attaquantMort ? 0 : interetCase(c, p, pos, a.eliminees);
          proposer({ pion: p.uid, vers, cible: uid, score: a.valeur + apres - ici });
        }
        if (vers) {
          const gain = interetCase(c, p, pos, new Set()) - ici;
          if (gain > 0.25) proposer({ pion: p.uid, vers, cible: null, score: gain });
        }
      } finally {
        p.x = depart.x; p.y = depart.y;
      }
    }
  }
  return meilleur;
}

/**
 * Prudence de l'IA au tour donné : entière pendant les 2 premiers tours (approche), puis de moins en moins jusqu'au
 * 12e tour, où il ne reste qu'une préférence pour les cases sûres à intérêt égal. Sans cette baisse, deux armées
 * prudentes restent hors de portée l'une de l'autre et la plupart des batailles finissent nulles.
 */
function prudence(tour: number): number {
  const debut = 2, fin = 12, plancher = 0.01;
  if (tour <= debut) return 1;
  return Math.max(plancher, 1 - (tour - debut) / (fin - debut));
}

// ---------------------------------------------------------------- déroulement

const pionsDe = (e: Etat, j: IdJoueur) => e.pions.filter((p) => p.proprietaire === j).length
  + e.pions.filter((t) => t.passager?.proprietaire === j).length;

/**
 * Une bataille entre deux armées : armee0 pour le joueur 0 (rangées 1-2), armee1 pour le joueur 1 (rangées 7-8).
 * Reproductible : même graine, mêmes armées, même résultat.
 */
export function bataille(armee0: readonly string[], armee1: readonly string[], options: OptionsBataille = {}): ResultatBataille {
  for (const a of [armee0, armee1]) {
    const erreur = erreurArmee(a);
    if (erreur) throw new Error(erreur);
  }
  const graine = options.graine ?? 1;
  const premier = options.premier ?? 0;
  const toursMax = options.toursMax ?? TOURS_MAX;
  const alea = creerAlea(graine);
  let e = partieDeSimulation(graine);
  deployer(e, [armee0, armee1], alea);

  const fin = (): ResultatBataille | null => {
    const n: [number, number] = [pionsDe(e, 0), pionsDe(e, 1)];
    if (n[0] > 0 && n[1] > 0) return null;
    return { vainqueur: n[0] > 0 ? 0 : n[1] > 0 ? 1 : null, tours: Math.ceil(e.tour / 2), survivants: n };
  };
  const jouer = (a: Action) => {
    e = appliquer(e, a).etat;
    e.historique = []; // inutile ici, et sa copie ralentirait chaque action
    // Choix demandés par les effets (cible d'un soin, case d'un jeton…) : une option au hasard.
    while (e.decision) {
      const d = e.decision;
      e = appliquer(e, { type: 'choisir', joueur: d.joueur, option: Math.floor(alea() * d.options.length) }).etat;
      e.historique = [];
    }
    while (e.phase === 'production' && e.productionEnAttente.length) {
      const prod = e.productionEnAttente[0];
      jouer({ type: 'choisir_production', joueur: e.joueurActif, batiment: prod.batiment, deck: prod.decks[0] });
    }
  };

  // Le premier tour commence par la fin d'un tour fictif de l'autre joueur : le moteur fait alors tout le début de
  // tour (remise à zéro, effets « au début de votre tour »). Les decks étant vides, la pioche est sautée.
  e.premierJoueur = premier;
  e.joueurActif = adversaire(premier);
  e.phase = 'actifs' as Etat['phase'];
  jouer({ type: 'passer', joueur: e.joueurActif });

  while (e.tour <= 2 * toursMax) {
    const j = e.joueurActif;
    if (e.phase === 'jeu') jouer({ type: 'passer', joueur: j });
    const prudenceDuTour = prudence(Math.ceil(e.tour / 2));
    for (let pas = 0; pas < 40; pas++) {
      const choix = meilleureAction({ e, j, prudence: prudenceDuTour }, alea);
      if (!choix) break;
      if (choix.vers) jouer({ type: 'deplacer', joueur: j, pion: choix.pion, vers: choix.vers });
      const r = fin();
      if (r) return r;
      // Le déplacement a pu changer la donne (Rotas-Qhat repousse les pions adjacents) : la cible est revérifiée.
      if (choix.cible && ciblesPossibles(e, choix.pion).pions.includes(choix.cible)) {
        jouer({ type: 'attaquer', joueur: j, pion: choix.pion, cible: { pion: choix.cible } });
        const r2 = fin();
        if (r2) return r2;
      }
    }
    jouer({ type: 'passer', joueur: j }); // fin des déplacements et attaques
    jouer({ type: 'passer', joueur: j }); // pas d'actif : fin du tour
    const r = fin();
    if (r) return r;
  }
  return { vainqueur: null, tours: toursMax, survivants: [pionsDe(e, 0), pionsDe(e, 1)] };
}

/**
 * n batailles entre l'armée A (joueur 0) et l'armée B (joueur 1). Les batailles vont par paires : mêmes positions de
 * départ, mais A commence la première et B la seconde, pour neutraliser l'avantage du premier joueur.
 */
export function serieDeBatailles(armeeA: readonly string[], armeeB: readonly string[], n: number, graine = 1, toursMax = TOURS_MAX): BilanBatailles {
  const bilan: BilanBatailles = { victoiresA: 0, victoiresB: 0, nuls: 0, parties: n, toursMoyens: 0 };
  let tours = 0;
  for (let i = 0; i < n; i++) {
    const r = bataille(armeeA, armeeB, { graine: graine + Math.floor(i / 2), premier: i % 2 === 0 ? 0 : 1, toursMax });
    tours += r.tours;
    if (r.vainqueur === 0) bilan.victoiresA++;
    else if (r.vainqueur === 1) bilan.victoiresB++;
    else bilan.nuls++;
  }
  bilan.toursMoyens = n > 0 ? tours / n : 0;
  return bilan;
}
