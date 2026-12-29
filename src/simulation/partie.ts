// Parties complètes jouées par une IA, pour mesurer l'équilibrage : chaque camp pioche dans le deck qu'on lui
// attribue, joue ses cartes, ses actifs, ses déplacements et ses attaques avec les règles par défaut (tour libre,
// Empereurs, bâtiments, quêtes), jusqu'à la mort d'un vrai Empereur ou la limite de tours.
//
// L'IA est la même pour les deux camps et déterministe pour une graine donnée. À chaque pas elle essaie ses coups sur
// une copie de l'état, avec le vrai moteur (appliquer), et garde celui qui améliore le plus sa note de la position ;
// quand plus rien ne l'améliore, elle finit son tour. Elle ne regarde donc qu'un coup en avant.
//
// Ce qu'elle sait : sa note compte les deux Empereurs adverses pareil, et le dé de ses essais n'est pas celui de la
// partie (elle ne prévoit pas les tirages). Mais elle essaie ses coups sur le vrai état, pas sur ce qu'un joueur en
// voit : un essai qui élimine le vrai Empereur adverse finit la partie, un essai qui entre sur un piège adverse le
// déclenche, et elle en tient compte (relecture du 22/12/2026). C'est l'étalon des tournois depuis le début : on la
// laisse ainsi pour que les mesures restent comparables. L'Ordinateur (src/ia), lui, est honnête.
//
// Depuis le 29/12/2026, elle ménage son deck (valeurDuDeck) : elle ne pioche plus sans compter les cartes qui lui
// restent avant la fatigue. Les tournois d'avant cette date ne se comparent donc pas directement à ceux d'après.
//
// Ses limites : un seul coup d'avance, aucun bluff, et une note de position qui compte surtout le
// matériel (ATK, PV, mots-clés, bâtiments, ressources), les menaces immédiates et l'approche (de moins en moins
// prudente et de plus en plus offensive au fil des tours). Depuis le 16/12/2026 (« ton IA est trop craintive »), un pion
// qui menace lui-même un pion adverse craint moitié moins la riposte (c'est un échange), et un tour où elle n'a
// déplacé aucun pion se finit par l'avancée d'un pion vers les Empereurs adverses, sauf mort sans contrepartie
// (avanceeForcee). Les cartes dont l'intérêt
// est lointain ou indirect sont donc sous-jouées. Les chiffres comparent des decks entre eux ; ils ne remplacent pas
// des parties entre joueurs.

import { MODELES } from '../moteur/cartes.ts';
import { blesseUnAllie, ciblesBatiments, ciblesPions, destinations, estImmobilise, rangeeAbsolue } from '../moteur/geometrie.ts';
import {
  appliquer, attaquesMax, casesDePose, ciblesPossibles, colonnesLibres, coutCarte, creerPartie, deplacementsPossibles,
  joueurAttendu, peutPayer, piocheARester, raisonNePeutPasActiver,
} from '../moteur/partie.ts';
import { DECKS, ErreurRegle } from '../moteur/types.ts';
import type { Action, Batiment, Case, Deck, DeckConstruit, Etat, IdJoueur, Modele, OptionsRegles, Pion } from '../moteur/types.ts';
import { avancees, cartesAuMulligan, creerAlea, sacrifieSansContrepartie, valeurDuDeck } from './commun.ts';
import { diviniteFaveur } from '../moteur/derive.ts';

export interface OptionsPartieIA {
  graine: number;
  /** Le deck de chaque joueur (ids de modèles, un par exemplaire, et sa divinité). */
  decks: [DeckConstruit, DeckConstruit];
  /** Joueur qui commence ; tiré par la graine si absent. */
  premier?: IdJoueur;
  /** Nombre maximum de tours de joueur avant la partie nulle (80 par défaut : 40 chacun ; Infinity : jusqu'au bout). */
  toursMax?: number;
  /**
   * Partie sans limite : arrêtée seulement si elle est bloquée, c'est-à-dire si, les deux decks vides, aucun des pions
   * et bâtiments en jeu n'est éliminé et aucun Empereur n'a moins de PV qu'au début, pendant ce nombre de tours de
   * joueur (raison « partie bloquée »). Les comparaisons se font de deux tours en deux tours (même joueur actif), pour
   * ne pas confondre la fatigue suivie d'un soin avec une blessure ; un pion arrivé depuis moins de 6 tours au tour de
   * référence, ou arrivé ensuite, puis éliminé, ne compte pas (un jeton invoqué et tué à chaque tour n'est pas un progrès).
   */
  arretBlocage?: number;
  /** Style de jeu de chaque joueur (« equilibre » par défaut) : voir PENCHANTS. */
  styles?: [StyleIA, StyleIA];
  /** Options de règles ajoutées (par exemple { rangeesPlateau: 8 }). */
  regles?: Partial<OptionsRegles>;
  /** Renvoyer aussi l'état final (pour les tests et l'étude d'une partie). */
  etatFinal?: boolean;
  /** Appelée avant chaque action appliquée (pour suivre une partie). */
  surAction?: (e: Etat, a: Action) => void;
}

export interface ResultatPartieIA {
  vainqueur: IdJoueur | null;
  /** Raison donnée par le moteur, ou « limite de tours ». */
  raison: string;
  /** Tours de joueur joués. */
  tours: number;
  premier: IdJoueur;
  /** Modèles des cartes jouées depuis la main, par joueur. */
  jouees: [string[], string[]];
  /** PV restants du vrai Empereur de chaque joueur (0 s'il est mort). */
  pvEmpereur: [number, number];
  etat?: Etat;
  /**
   * Partie arrêtée à la limite de tours : le joueur qui domine nettement (note de position), sinon `null`. Vaut le
   * vainqueur quand la partie s'est conclue.
   */
  avantage: IdJoueur | null;
  /** PO et faveurs non dépensées de chaque joueur à la fin. */
  reserve: [{ po: number; faveurs: number }, { po: number; faveurs: number }];
  /** Partie sans vainqueur et sans limite (arretBlocage) : ce qui s'est passé pendant ses derniers tours. */
  blocage?: DiagnosticBlocage;
  /** Actions acceptées par le moteur, par joueur et par type (« jouer_carte », « deplacer »…), pour estimer la durée d'une partie. */
  actions: [Record<string, number>, Record<string, number>];
}

/** Ce qui s'est passé pendant les derniers tours d'une partie sans fin, pour en donner la cause. */
export interface DiagnosticBlocage {
  /** Tours de joueur observés (les derniers de la partie). */
  tours: number;
  joueurs: [DiagnosticJoueur, DiagnosticJoueur];
  casesLibres: number;
}
export interface DiagnosticJoueur {
  empereur: string;
  /** PV de chaque Empereur encore en jeu (vrai d'abord), au début de la fenêtre et à la fin. */
  pvDebut: number[]; pvFin: number[];
  /** PV gagnés par ses Empereurs, par carte ou capacité qui les donne. */
  gains: Record<string, number>;
  /** Dégâts subis par ses Empereurs, par raison (fatigue, attaque, effet…). */
  pertes: Record<string, number>;
  /** Ses attaques, dont celles sur un Empereur, et sur un bâtiment. */
  attaques: number; attaquesEmpereurs: number; attaquesBatiments: number;
  /** Pions adverses éliminés par lui pendant la fenêtre, et ses pions perdus. */
  elimines: number; perdus: number;
  /** À la fin : ses pions (hors Empereurs), ceux qui peuvent attaquer (ATK et portée), et ses pions immobiles. */
  pions: number; pionsOffensifs: number; pionsImmobiles: number;
  /** Ses pions qui pourraient atteindre un Empereur adverse à leur prochain tour. */
  menacesEmpereurs: number;
  /** Ressources et main à la fin. */
  main: number; po: number; faveurs: number;
}

interface TourObserve { tour: number; gains: [Record<string, number>, Record<string, number>]; pertes: [Record<string, number>, Record<string, number>]; attaques: [number, number]; attaquesEmpereurs: [number, number]; attaquesBatiments: [number, number]; elimines: [number, number] }
const ajouter = (r: Record<string, number>, k: string, n: number) => { r[k] = (r[k] ?? 0) + n; };

const autre = (j: IdJoueur): IdJoueur => (j === 0 ? 1 : 0);
const TOURS_MAX = 80;
/** Garde-fou d'une partie sans limite de tours : au-delà, elle est comptée « limite de tours » (et signalée). */
const TOURS_GARDE_FOU = 1000;

/**
 * Style de jeu (demande de Julian du 16/12/2026 : « agressif avec les decks agressifs, contrôle avec les decks
 * contrôle ») : il ne change que la note d'une position. « equilibre » est l'IA d'origine, chiffres inchangés.
 * - agressif : approche plus tôt et plus fort, craint moins les menaces, vise les Empereurs, dépense ses ressources ;
 * - controle : reste prudent plus longtemps, protège ses Empereurs, tient à ses bâtiments et à sa main.
 */
export type StyleIA = 'agressif' | 'equilibre' | 'controle';
interface Penchant {
  /** Envie d'avancer au tour 0, et tour (de joueur) où elle est pleine. */
  avanceDepart: number; toursPleineAvance: number;
  approche: number; prudence: number;
  /** Valeur d'un PV d'un Empereur adverse, et de son propre vrai Empereur. */
  empereurAdverse: number; monEmpereur: number;
  ressources: number; batiments: number;
}
const PENCHANTS: Record<StyleIA, Penchant> = {
  equilibre: { avanceDepart: 0, toursPleineAvance: 50, approche: 1, prudence: 1, empereurAdverse: 2, monEmpereur: 3, ressources: 1, batiments: 1 },
  agressif: { avanceDepart: 0.35, toursPleineAvance: 30, approche: 1.6, prudence: 0.6, empereurAdverse: 2.8, monEmpereur: 2.5, ressources: 0.7, batiments: 0.8 },
  controle: { avanceDepart: 0, toursPleineAvance: 90, approche: 0.6, prudence: 1.4, empereurAdverse: 2, monEmpereur: 4, ressources: 1.2, batiments: 1.4 },
};
/** Essais (coups joués sur une copie) permis par tour : au-delà, l'IA finit son tour. */
const ESSAIS_PAR_TOUR = 420;
/** Écart de note à partir duquel une partie arrêtée à la limite de tours est donnée « aux points ». */
const ECART_NET = 25;

// ---------------------------------------------------------------- note d'une position

/**
 * Valeur d'un pion pour le joueur `pour` : ATK, PV, mots-clés ; un Empereur vaut par ses PV. Un Empereur adverse vaut
 * toujours autant, qu'il en reste un ou deux : sinon l'IA éviterait de tuer le leurre (ses essais lui montreraient que
 * la partie continue, donc que l'autre est le vrai).
 */
function valeurPion(p: Pion, pour: IdJoueur, k: Penchant = PENCHANTS.equilibre): number {
  if (p.empereur) {
    if (p.proprietaire === pour) return p.empereur === 'vrai' ? 8 + p.pv * k.monEmpereur : 1 + p.pv * 0.4;
    return 6 + p.pv * k.empereurAdverse;
  }
  return 1 + Math.min(p.atk, 12) + Math.min(p.pv, 15) * 0.9 + p.motsCles.length * 0.5;
}

/** Ce que vaut 1 PV de ce pion (pour estimer une blessure). */
function valeurPv(p: Pion, pour: IdJoueur, k: Penchant = PENCHANTS.equilibre): number {
  if (!p.empereur) return 0.9;
  if (p.proprietaire === pour) return p.empereur === 'vrai' ? k.monEmpereur : 0.4;
  return k.empereurAdverse;
}

/**
 * Valeur de la dernière carte de son deck (voir valeurDuDeck). Mesuré le 29/12/2026 contre l'IA d'avant, mêmes decks et
 * places échangées : 64 % de victoires sur 120 parties (± 9), et 8 morts de fatigue contre 36. De 4 à 20, les résultats se valent :
 * une valeur modérée laisse l'IA piocher quand la carte fait assez.
 */
const DERNIERE_CARTE = 5;

const valeurBatiment = (b: Batiment) => 2 + b.niveau * 2 + b.pv * 0.15;

function valeurRessources(e: Etat, j: IdJoueur): number {
  const r = e.joueurs[j];
  const faveurs = DECKS.reduce((n, d) => n + Math.min(r.faveurs[d], 12), 0);
  return Math.min(r.dollars, 15) * 0.5 + faveurs * 0.5 + r.main.length * 0.8;
}

/** Dégâts que les pions de `camp` pourraient infliger au prochain tour à chaque pion adverse (en se déplaçant d'abord). */
function menaces(e: Etat, camp: IdJoueur): Map<string, { degats: number; tireurs: number }> {
  const resultat = new Map<string, { degats: number; tireurs: number }>();
  for (const q of e.pions) {
    if (q.proprietaire !== camp || q.atk <= 0 || q.portee.cases === 0) continue;
    const depart = { x: q.x, y: q.y };
    const positions: Case[] = [depart, ...(q.deplacement.cases > 0 && !estImmobilise(e, q) ? destinations(e, q) : [])];
    const touches = new Set<string>();
    for (const c of positions) {
      q.x = c.x; q.y = c.y;
      for (const t of ciblesPions(e, q)) touches.add(t.uid);
    }
    q.x = depart.x; q.y = depart.y;
    for (const uid of touches) {
      const m = resultat.get(uid) ?? { degats: 0, tireurs: 0 };
      m.degats += q.atk; m.tireurs += 1;
      resultat.set(uid, m);
    }
  }
  return resultat;
}

/** Note de la position pour le joueur j : plus elle est haute, mieux il se porte. */
export function noter(e: Etat, j: IdJoueur, style: StyleIA = 'equilibre'): number {
  if (e.resultat) return e.resultat.vainqueur === j ? 1e6 : e.resultat.vainqueur === null ? -1e3 : -1e6;
  const adv = autre(j);
  const k = PENCHANTS[style];
  // Au fil des tours, la prudence baisse et l'envie d'approcher monte : sinon les deux camps s'observent sans fin.
  const avance = Math.min(1, k.avanceDepart + e.tour / k.toursPleineAvance);
  let v = k.ressources * (valeurRessources(e, j) - valeurRessources(e, adv));
  v += valeurDuDeck(e, j, DERNIERE_CARTE) - valeurDuDeck(e, adv, DERNIERE_CARTE);
  for (const b of e.batiments) v += k.batiments * (b.proprietaire === j ? valeurBatiment(b) : -valeurBatiment(b));
  const cibles = e.pions.filter((p) => p.empereur && p.proprietaire === adv);
  for (const p of e.pions) {
    if (p.proprietaire === j) {
      v += valeurPion(p, j, k);
      // Approche : les pions mobiles vont vers les Empereurs adverses.
      if (!p.empereur && p.deplacement.cases > 0 && cibles.length) {
        v -= k.approche * (0.2 + 0.3 * avance) * Math.min(...cibles.map((c) => Math.max(Math.abs(c.x - p.x), Math.abs(c.y - p.y))));
      }
    } else v -= valeurPion(p, j, k);
  }
  // Ce que l'adversaire peut me faire à son tour. Un pion qui menace lui-même un pion adverse est un échange, pas une
  // perte sèche : sa menace pèse moitié moins (16/12/2026, « ton IA est trop craintive »).
  for (const [uid, m] of menaces(e, adv)) {
    const p = e.pions.find((x) => x.uid === uid)!;
    if (p.motsCles.includes('Bouclier') && m.tireurs === 1) continue;
    const echange = !p.empereur && p.atk > 0 && ciblesPions(e, p).length > 0 ? 0.5 : 1;
    v -= 0.45 * echange * k.prudence * (1 - 0.6 * avance) * (m.degats >= p.pv ? valeurPion(p, j, k) : m.degats * valeurPv(p, j, k));
  }
  // Ce que je peux encore faire ce tour : pour chaque cible, la meilleure attaque d'un pion qui n'a pas encore attaqué.
  // (Comptée une fois par cible : sinon trois pions autour d'une même proie « perdraient » plus à la tuer qu'à la garder.)
  if (e.joueurActif === j) {
    const gains = new Map<string, number>();
    const retenir = (uid: string, gain: number) => { if (gain > (gains.get(uid) ?? 0)) gains.set(uid, gain); };
    for (const p of e.pions) {
      if (p.proprietaire !== j || p.atk <= 0 || p.attaques >= attaquesMax(p)) continue;
      for (const t of ciblesPions(e, p)) retenir(t.uid, p.atk >= t.pv ? valeurPion(t, j, k) : p.atk * valeurPv(t, j, k));
      for (const b of ciblesBatiments(e, p)) retenir(b.uid, p.atk >= b.pv ? valeurBatiment(b) : p.atk * 0.3);
    }
    for (const gain of gains.values()) v += 0.5 * gain;
  }
  return v;
}

// ---------------------------------------------------------------- choix sans essai : pioche, défausse, placement

/** Intérêt d'une carte pour un joueur dont le deck demande les faveurs de `mesDecks` : peut-il la payer un jour, combien de temps faut-il ? */
function interetCarte(e: Etat, j: IdJoueur, m: Modele, mesDecks: Deck[]): number {
  const r = e.joueurs[j];
  let manque = Math.max(0, m.coutDollars - r.dollars);
  for (const [d, n] of Object.entries(m.coutFaveurs) as [Deck, number | 'X'][]) {
    const besoin = n === 'X' ? 1 : n;
    if (r.faveurs[d] >= besoin) continue;
    if (!mesDecks.includes(d)) return -10; // des faveurs qu'aucune carte de mon deck ne demande : injouable
    manque += (besoin - r.faveurs[d]) * mesDecks.length;
  }
  const rarete = m.rarete === 'Épique' ? 3 : m.rarete === 'Rare' ? 2 : 1;
  const batiments = e.batiments.filter((b) => b.proprietaire === j).length;
  const nature = m.categorie === 'Pion' ? 2 : m.categorie === 'Bâtiment' ? (batiments < 3 ? 3 : 0.5) : 1;
  return rarete + nature + (manque === 0 ? 2 : -0.4 * manque);
}

// ---------------------------------------------------------------- essais

/** decks : divinités dont chaque joueur cherche les faveurs (celle de son deck et celles que ses cartes demandent). */
interface Contexte { decks: [Deck[], Deck[]]; alea: () => number; essais: number; styles?: [StyleIA, StyleIA] }

const styleDe = (ctx: Contexte, j: IdJoueur): StyleIA => ctx.styles?.[j] ?? 'equilibre';

/** Divinités dont les cartes de ce deck demandent des faveurs, celle du deck d'abord. */
export function divinitesDuDeck(deck: DeckConstruit): Deck[] {
  const vues = new Set<Deck>([deck.divinite]);
  for (const id of deck.cartes) for (const d of Object.keys(MODELES.get(id)?.coutFaveurs ?? {}) as Deck[]) if (DECKS.includes(d)) vues.add(d);
  return [...vues];
}

/** Copie de travail : sans l'historique (inutile aux essais) et avec un autre dé que celui de la partie. */
const copieDEssai = (e: Etat): Etat => ({ ...e, historique: [], hasard: (e.hasard ^ 0x9e3779b9) >>> 0 });

/** Répond aux choix en attente : les miens par la meilleure note (quelques options essayées), ceux de l'adversaire par le premier. */
function resoudreChoix(s: Etat, j: IdJoueur, ctx: Contexte, profondeur = 0): Etat {
  for (let garde = 0; s.decision && !s.resultat && garde < 12; garde++) {
    const d = s.decision;
    if (d.joueur !== j || profondeur > 2 || d.options.length <= 1) {
      s = appliquer(s, { type: 'choisir', joueur: d.joueur, option: 0 }).etat;
      ctx.essais++;
      continue;
    }
    s = meilleurChoix(s, j, ctx, profondeur).etat;
  }
  return s;
}

/** Indices des options essayées : toutes jusqu'à 6, sinon 6 réparties sur la liste. */
function optionsEssayees(n: number): number[] {
  if (n <= 6) return Array.from({ length: n }, (_, i) => i);
  return [...new Set(Array.from({ length: 6 }, (_, i) => Math.round((i * (n - 1)) / 5)))];
}

function meilleurChoix(s: Etat, j: IdJoueur, ctx: Contexte, profondeur: number): { option: number; etat: Etat } {
  const d = s.decision!;
  let mieux: { option: number; etat: Etat; note: number } | null = null;
  for (const i of [...optionsEssayees(d.options.length), ...(d.facultatif ? [-1] : [])]) {
    try {
      ctx.essais++;
      const suite = resoudreChoix(appliquer(s, { type: 'choisir', joueur: j, option: i }).etat, j, ctx, profondeur + 1);
      const note = noter(suite, j, styleDe(ctx, j));
      if (!mieux || note > mieux.note) mieux = { option: i, etat: suite, note };
    } catch (err) {
      if (!(err instanceof ErreurRegle)) throw err;
    }
  }
  if (mieux) return mieux;
  return { option: 0, etat: appliquer(s, { type: 'choisir', joueur: j, option: 0 }).etat };
}

/** Note de la position après ce coup (choix compris), ou null s'il est refusé. */
function essayer(base: Etat, j: IdJoueur, a: Action, ctx: Contexte): number | null {
  try {
    ctx.essais++;
    return noter(resoudreChoix(appliquer(base, a).etat, j, ctx), j, styleDe(ctx, j));
  } catch (err) {
    if (err instanceof ErreurRegle) return null;
    throw err;
  }
}

const distance = (a: Case, b: Case) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

/** Coups candidats du joueur actif : cartes, actifs, améliorations, attaques, et les déplacements les plus prometteurs. */
function candidats(e: Etat, j: IdJoueur, ctx: Contexte): Action[] {
  const r = e.joueurs[j];
  const adverses = e.pions.filter((p) => p.proprietaire !== j);
  const coups: Action[] = [];
  const avant = j === 0 ? 1 : -1;
  // Cartes de la main (un exemplaire de chaque modèle).
  const vus = new Set<string>();
  for (const carte of r.main) {
    if (vus.has(carte.modele)) continue;
    vus.add(carte.modele);
    const m = MODELES.get(carte.modele)!;
    const enX = Object.entries(m.coutFaveurs).find(([, n]) => n === 'X')?.[0] as Deck | undefined;
    const xs = enX ? [...new Set([r.faveurs[enX], Math.ceil(r.faveurs[enX] / 2)])].filter((x) => x > 0) : [undefined];
    for (const x of xs) {
      try { if (!peutPayer(e, j, coutCarte(e, j, carte, x))) continue; } catch { continue; }
      if (m.categorie === 'Pion') {
        const cases = casesDePose(e, j, m);
        if (!cases.length) continue;
        // Deux cases : la plus avancée vers le centre, et une au hasard.
        const tri = [...cases].sort((a, b) => (b.y - a.y) * avant || Math.abs(a.x - 3.5) - Math.abs(b.x - 3.5));
        const choisies = [tri[0], cases[Math.floor(ctx.alea() * cases.length)]];
        for (const c of new Set(choisies)) coups.push({ type: 'jouer_carte', joueur: j, carte: carte.uid, case: c, x });
      } else if (m.categorie === 'Bâtiment') {
        const colonnes = colonnesLibres(e, j);
        if (colonnes.length) coups.push({ type: 'jouer_carte', joueur: j, carte: carte.uid, colonne: colonnes[Math.floor(ctx.alea() * colonnes.length)], x });
      } else coups.push({ type: 'jouer_carte', joueur: j, carte: carte.uid, x });
    }
  }
  // Actifs utilisables et améliorations payables.
  for (const o of [...e.pions, ...e.batiments]) {
    if (o.proprietaire !== j) continue;
    for (const i of [0, 1]) if (!raisonNePeutPasActiver(e, o.uid, i)) coups.push({ type: 'activer', joueur: j, source: o.uid, capacite: i });
  }
  for (const b of e.batiments) {
    if (b.proprietaire === j && b.niveau < 3 && r.dollars >= e.options.coutAmelioration[(b.niveau + 1) as 2 | 3]) coups.push({ type: 'ameliorer', joueur: j, batiment: b.uid });
  }
  // Attaques, puis les 8 déplacements qui rapprochent le plus d'une cible (les Empereurs, eux, s'éloignent).
  const deplacements: { a: Action; interet: number }[] = [];
  for (const p of e.pions) {
    if (p.proprietaire !== j) continue;
    const c = ciblesPossibles(e, p.uid);
    // Un pion qui peut attaquer ses alliés (Fidèle d'Héra) ne les vise pas ; il soigne ceux qu'il soigne (attaque soignante).
    for (const pion of c.pions) if (!blesseUnAllie(e, p, pion)) coups.push({ type: 'attaquer', joueur: j, pion: p.uid, cible: { pion } });
    for (const batiment of c.batiments) coups.push({ type: 'attaquer', joueur: j, pion: p.uid, cible: { batiment } });
    if (c.cases.length) coups.push({ type: 'attaquer', joueur: j, pion: p.uid, cible: { case: c.cases[0] } });
    if (!adverses.length) continue;
    for (const vers of deplacementsPossibles(e, p.uid)) {
      const proche = Math.min(...adverses.map((q) => distance(vers, q)));
      const interet = p.empereur ? proche : -Math.max(0, proche - p.portee.cases) + ctx.alea() * 0.5;
      deplacements.push({ a: { type: 'deplacer', joueur: j, pion: p.uid, vers }, interet });
    }
  }
  deplacements.sort((a, b) => b.interet - a.interet);
  for (const d of deplacements.slice(0, 8)) coups.push(d.a);
  return coups;
}

// ---------------------------------------------------------------- une action

export function prochaineAction(e: Etat, j: IdJoueur, ctx: Contexte): Action {
  const mesDecks = ctx.decks[j];
  const r = e.joueurs[j];
  if (e.decision) return { type: 'choisir', joueur: j, option: e.decision.options.length > 1 ? meilleurChoix(copieDEssai(e), j, ctx, 1).option : 0 };
  if (e.pioche) {
    // Voyance : la carte la plus intéressante parmi celles regardées.
    const notes = e.pioche.cartes.map((c) => interetCarte(e, j, MODELES.get(c.modele)!, mesDecks));
    return { type: 'garder_carte', joueur: j, index: notes.indexOf(Math.max(...notes)) };
  }
  if (e.phase === 'placement') {
    // Les deux Empereurs sur la rangée du fond, à des colonnes tirées au sort.
    const y = rangeeAbsolue(e, j, 1);
    const x1 = Math.floor(ctx.alea() * 8);
    const x2 = (x1 + 1 + Math.floor(ctx.alea() * 7)) % 8;
    return { type: 'placer_empereurs', joueur: j, vrai: { x: x1, y }, faux: { x: x2, y } };
  }
  if (e.phase === 'production') {
    const prod = e.productionEnAttente[0];
    return { type: 'choisir_production', joueur: j, batiment: prod.batiment, deck: prod.decks.find((d) => mesDecks.includes(d)) ?? prod.decks[0] };
  }
  if (e.phase === 'defausse') {
    const tri = [...r.main].sort((a, b) => interetCarte(e, j, MODELES.get(a.modele)!, mesDecks) - interetCarte(e, j, MODELES.get(b.modele)!, mesDecks));
    return { type: 'defausser', joueur: j, cartes: tri.slice(0, Math.max(0, r.main.length - e.options.tailleMainMax)).map((c) => c.uid) };
  }
  if (e.construits.mulligan[j]) {
    return { type: 'mulligan', joueur: j, cartes: cartesAuMulligan(r.main, e.options.faveurDiviniteParTour > 0 ? diviniteFaveur(e.construits, j) : null).map((c) => c.uid) };
  }
  if (e.phase === 'pioche' || piocheARester(e)) return { type: 'piocher', joueur: j };
  const base = copieDEssai(e);
  const depart = noter(e, j, styleDe(ctx, j));
  if (ctx.essais >= ESSAIS_PAR_TOUR) return avanceeForcee(base, j, ctx, depart) ?? { type: 'passer', joueur: j };
  let mieux: { a: Action; note: number } | null = null;
  for (const a of candidats(e, j, ctx)) {
    const note = essayer(base, j, a, ctx);
    if (note !== null && note > depart + 0.05 && (!mieux || note > mieux.note)) mieux = { a, note };
  }
  return mieux?.a ?? avanceeForcee(base, j, ctx, depart) ?? { type: 'passer', joueur: j };
}

/** Perte de note qu'un joueur accepte pour avancer un pion plutôt que de ne rien bouger de son tour. */
const TOLERANCE_AVANCEE = 3;

/**
 * Un tour sans aucun déplacement de pion : l'IA avance quand même un pion vers les Empereurs adverses (demande de Julian
 * du 16/12/2026 : « force-la à quand même bouger des pions, même sur la ligne ; il faut qu'elle fasse plus humaine »).
 * Le meilleur déplacement qui rapproche, s'il ne mène pas le pion à une mort sans contrepartie et ne coûte pas plus
 * que TOLERANCE_AVANCEE.
 */
function avanceeForcee(base: Etat, j: IdJoueur, ctx: Contexte, depart: number): Action | null {
  if (base.pionsDeplaces.some((uid) => base.pions.some((p) => p.uid === uid && p.proprietaire === j && !p.empereur))) return null;
  let mieux: { a: Action; note: number } | null = null;
  for (const a of avancees(base, j)) {
    if (ctx.essais >= ESSAIS_PAR_TOUR + 60) break;
    try {
      ctx.essais++;
      const s = resoudreChoix(appliquer(base, a).etat, j, ctx);
      if (sacrifieSansContrepartie(s, j, a.pion, menaces)) continue;
      const note = noter(s, j, styleDe(ctx, j));
      if (note >= depart - TOLERANCE_AVANCEE && (!mieux || note > mieux.note)) mieux = { a, note };
    } catch (err) {
      if (!(err instanceof ErreurRegle)) throw err;
    }
  }
  return mieux?.a ?? null;
}

// ---------------------------------------------------------------- une partie

/** Contexte de cette IA pour deux decks (comparaison avec l'adversaire « Ordinateur », src/ia/ia.ts). Remettre `essais` à 0 à chaque tour. */
export function contexteIA(decks: [DeckConstruit, DeckConstruit], graine: number): Contexte {
  return { decks: [divinitesDuDeck(decks[0]), divinitesDuDeck(decks[1])], alea: creerAlea(graine * 7919 + 101), essais: 0 };
}

export function jouerPartieIA(o: OptionsPartieIA): ResultatPartieIA {
  const toursMax = Math.min(o.toursMax ?? TOURS_MAX, TOURS_GARDE_FOU);
  const ctx: Contexte = { decks: [divinitesDuDeck(o.decks[0]), divinitesDuDeck(o.decks[1])], alea: creerAlea(o.graine * 7919 + 101), essais: 0, ...(o.styles ? { styles: o.styles } : {}) };
  const premier = o.premier === undefined ? {} : { premierJoueur: o.premier };
  let e = creerPartie({ graine: o.graine, options: { ...o.regles, decksConstruits: o.decks, ...premier } });
  const jouees: [string[], string[]] = [[], []];
  const actions: [Record<string, number>, Record<string, number>] = [{}, {}];
  let tour = e.tour, actif = e.joueurActif, refus = 0;
  // Blocage : pions et bâtiments présents et PV des Empereurs au tour de référence.
  let presents = new Set<string>(), pvEmp = new Map<string, number>(), reference = -1, bloquee = false;
  // Diagnostic d'une partie sans fin : un relevé par tour de joueur, et les PV des Empereurs au début de chaque tour.
  const releves: TourObserve[] = [];
  let derniereActivation: string | null = null;
  const pvAuTour = new Map<number, [number[], number[]]>();
  const pvEmpereurs = (s: Etat, j: IdJoueur) => s.pions.filter((p) => p.empereur && p.proprietaire === j).sort((a, b) => (a.empereur === 'vrai' ? -1 : 0) - (b.empereur === 'vrai' ? -1 : 0)).map((p) => p.pv);
  // Environ 75 actions par tour au plus (garde-fou contre une boucle) : 6000 pour les 80 tours par défaut.
  const pasMax = Math.max(6000, toursMax * 75);
  for (let pas = 0; !e.resultat && e.tour <= toursMax && pas < pasMax; pas++) {
    if (e.tour !== tour || e.joueurActif !== actif) {
      tour = e.tour; actif = e.joueurActif; ctx.essais = 0;
      if (o.arretBlocage) pvAuTour.set(e.tour, [pvEmpereurs(e, 0), pvEmpereurs(e, 1)]);
      if (o.arretBlocage) {
        const vides = e.construits.piles.every((pile) => pile.length === 0);
        if (!vides) reference = -1;
        else if (reference < 0 || (e.tour - reference) % 2 === 0) {
          const maintenant = new Set([...e.pions.map((p) => p.uid), ...e.batiments.map((b) => b.uid)]);
          // Un pion arrivé depuis peu (jeton invoqué chaque tour, puis tué) ne compte pas : il naît et meurt sans fin.
          const installes = new Set([...e.pions.filter((p) => (p.arriveTour ?? 0) <= e.tour - 6).map((p) => p.uid), ...e.batiments.map((b) => b.uid)]);
          const change = reference < 0 || [...presents].some((u) => !maintenant.has(u))
            || e.pions.some((p) => p.empereur && pvEmp.has(p.uid) && p.pv < pvEmp.get(p.uid)!);
          if (change) {
            reference = e.tour; presents = installes;
            pvEmp = new Map(e.pions.filter((p) => p.empereur).map((p) => [p.uid, p.pv]));
          } else if (e.tour - reference >= o.arretBlocage) { bloquee = true; break; }
        }
      }
    }
    const j = joueurAttendu(e);
    let a = prochaineAction(e, j, ctx);
    // Un coup refusé deux fois de suite (cas imprévu) : on répond au choix par la première option, ou on passe.
    if (refus >= 2) a = e.decision ? { type: 'choisir', joueur: j, option: e.decision.facultatif ? -1 : 0 } : { type: 'passer', joueur: j };
    try {
      o.surAction?.(e, a);
      const r = appliquer(e, a);
      if (o.arretBlocage) observer(e, r.etat, r.evenements, a);
      e = r.etat;
      refus = 0;
      if ('joueur' in a) actions[a.joueur][a.type] = (actions[a.joueur][a.type] ?? 0) + 1;
      for (const ev of r.evenements) if (ev.type === 'carte_jouee') jouees[ev.joueur].push(ev.carte.modele);
    } catch (err) {
      if (!(err instanceof ErreurRegle)) throw new Error(`graine ${o.graine}, action ${JSON.stringify(a)} : ${(err as Error).stack}`);
      if (++refus > 6) break;
    }
  }
  function observer(avant: Etat, apres: Etat, evenements: import('../moteur/types.ts').Evenement[], action: Action): void {
    let r = releves[releves.length - 1];
    if (!r || r.tour !== avant.tour) {
      r = { tour: avant.tour, gains: [{}, {}], pertes: [{}, {}], attaques: [0, 0], attaquesEmpereurs: [0, 0], attaquesBatiments: [0, 0], elimines: [0, 0] };
      releves.push(r);
      if (releves.length > (o.arretBlocage ?? 0) + 4) releves.shift();
    }
    const pionDe = (uid: string) => avant.pions.find((p) => p.uid === uid) ?? apres.pions.find((p) => p.uid === uid);
    const nom = (id: string) => MODELES.get(id)?.nom ?? id;
    // L'actif d'un pion ou d'un bâtiment n'annonce pas toujours sa capacité : on part de sa source.
    // (un actif qui demande une cible se résout à l'action « choisir » qui suit : on garde la dernière source activée).
    const activee = action.type === 'activer' ? [...avant.pions, ...avant.batiments].find((x) => x.uid === action.source) : undefined;
    if (activee) derniereActivation = `${nom(activee.modele)} (actif)`;
    else if (action.type !== 'choisir') derniereActivation = null;
    let source = derniereActivation ?? 'effet';
    for (const ev of evenements) {
      if (ev.type === 'capacite') source = nom(ev.modele);
      else if (ev.type === 'carte_jouee') source = nom(ev.carte.modele);
      else if (ev.type === 'soin' || (ev.type === 'stats' && (ev.pv ?? 0) > 0)) {
        const q = pionDe(ev.cible);
        // Un soin sans carte ni capacité avant lui : la case fleurie où se tient l'Empereur, sinon un effet non nommé.
        const fleurie = q && (apres.casesFleuries ?? []).some((c) => c.x === q.x && c.y === q.y);
        const origine = source === 'effet' && fleurie ? 'case fleurie' : source;
        if (q?.empereur) ajouter(r.gains[q.proprietaire], origine, ev.type === 'soin' ? ev.montant : ev.pv!);
      } else if (ev.type === 'degats' && !ev.annule) {
        const q = pionDe(ev.victime);
        if (q?.empereur) ajouter(r.pertes[q.proprietaire], ev.raison, ev.montant);
      } else if (ev.type === 'perte_pv') {
        const q = pionDe(ev.cible);
        if (q?.empereur) ajouter(r.pertes[q.proprietaire], ev.raison, ev.montant);
      } else if (ev.type === 'attaque') {
        const q = pionDe(ev.pion);
        if (!q) continue;
        r.attaques[q.proprietaire]++;
        if ('pion' in ev.cible && pionDe(ev.cible.pion)?.empereur) r.attaquesEmpereurs[q.proprietaire]++;
        if ('batiment' in ev.cible) r.attaquesBatiments[q.proprietaire]++;
      } else if (ev.type === 'elimination') r.elimines[autre(ev.proprietaire)]++;
    }
  }

  function diagnostic(): DiagnosticBlocage {
    const fenetre = releves.slice(-(o.arretBlocage ?? 60));
    const debut = fenetre[0]?.tour ?? e.tour;
    const libres = (() => {
      let n = 0;
      for (let x = 0; x < 8; x++) for (let y = 0; y < (e.options.rangeesPlateau ?? 8); y++) if (!e.pions.some((p) => p.x <= x && x < p.x + (p.largeur ?? 1) && p.y === y)) n++;
      return n;
    })();
    const joueur = (j: IdJoueur): DiagnosticJoueur => {
      const somme = (cle: 'gains' | 'pertes') => fenetre.reduce((acc, t) => { for (const [k, v] of Object.entries(t[cle][j])) ajouter(acc, k, v); return acc; }, {} as Record<string, number>);
      const total = (cle: 'attaques' | 'attaquesEmpereurs' | 'attaquesBatiments' | 'elimines', qui: IdJoueur = j) => fenetre.reduce((n, t) => n + t[cle][qui], 0);
      const miens = e.pions.filter((p) => p.proprietaire === j && !p.empereur);
      const menaceEmp = [...menaces(e, j).keys()].filter((uid) => e.pions.find((p) => p.uid === uid)?.empereur).length;
      const idEmp = e.construits.empereurs?.[j];
      return {
        empereur: idEmp ? (MODELES.get(idEmp)?.nom ?? idEmp) : '?',
        pvDebut: pvAuTour.get(debut)?.[j] ?? [], pvFin: pvEmpereurs(e, j),
        gains: somme('gains'), pertes: somme('pertes'),
        attaques: total('attaques'), attaquesEmpereurs: total('attaquesEmpereurs'), attaquesBatiments: total('attaquesBatiments'),
        elimines: total('elimines'), perdus: total('elimines', autre(j)),
        pions: miens.length, pionsOffensifs: miens.filter((p) => p.atk > 0 && p.portee.cases > 0).length,
        pionsImmobiles: miens.filter((p) => p.deplacement.cases === 0 || estImmobilise(e, p)).length,
        menacesEmpereurs: menaceEmp,
        main: e.joueurs[j].main.length, po: e.joueurs[j].dollars, faveurs: DECKS.reduce((n, d) => n + e.joueurs[j].faveurs[d], 0),
      };
    };
    return { tours: fenetre.length, joueurs: [joueur(0), joueur(1)], casesLibres: libres };
  }

  const pv = (j: IdJoueur) => e.pions.find((p) => p.proprietaire === j && p.empereur === 'vrai')?.pv ?? 0;
  const ecart = e.resultat ? 0 : noter(e, 0);
  const reserve = (j: IdJoueur) => ({ po: e.joueurs[j].dollars, faveurs: DECKS.reduce((n, d) => n + e.joueurs[j].faveurs[d], 0) });
  return {
    vainqueur: e.resultat?.vainqueur ?? null, raison: e.resultat?.raison ?? (bloquee ? 'partie bloquée' : 'limite de tours'), tours: e.tour, premier: e.premierJoueur,
    avantage: e.resultat ? e.resultat.vainqueur : Math.abs(ecart) >= ECART_NET ? (ecart > 0 ? 0 : 1) : null,
    reserve: [reserve(0), reserve(1)], actions,
    jouees, pvEmpereur: [pv(0), pv(1)], ...(o.etatFinal ? { etat: e } : {}),
    ...(o.arretBlocage && !e.resultat ? { blocage: diagnostic() } : {}),
  };
}
