// L'adversaire « Ordinateur » (demande de Julian du 15/12/2026 : « il faudrait qu'on puisse jouer contre l'ordinateur,
// avec une IA un peu meilleure »). Elle remplace, pour jouer contre un humain, l'IA des simulations
// (src/simulation/partie.ts), qui reste l'étalon des tournois et sert de point de comparaison (npm run ia).
//
// Ce qu'elle fait de mieux :
// - elle est honnête : elle réfléchit dans son monde (monde.ts), sans la main adverse, l'ordre des decks, les pièges
//   adverses ni le vrai Empereur adverse, dont elle ne connaît qu'une probabilité ;
// - elle prépare son tour entier : elle cherche la meilleure suite d'actions (cartes, actifs, déplacements, attaques)
//   par une recherche en faisceau, au lieu du meilleur coup isolé ;
// - elle regarde la réponse : pour les meilleures fins de tour, elle joue la réplique de l'adversaire (déplacements,
//   attaques et actifs) avant de choisir ;
// - sa note pèse la sécurité de ses Empereurs (elle protège aussi le faux, pour ne pas trahir le vrai), les coups qui
//   peuvent gagner (éliminer un Empereur qui a une chance sur deux d'être le vrai), le matériel, les bâtiments et la main ;
// - elle joue comme une personne (16/12/2026, « trop craintive ») : elle avance ses pions même sur la ligne adverse,
//   compte une menace contre un pion qui menace lui-même comme un échange, finit un tour sans déplacement par l'avancée
//   d'un pion (sauf mort sans contrepartie), et choisit au hasard entre des plans presque aussi bons ;
// - elle ménage son deck (29/12/2026) : elle ne pioche plus sans compter les tours qui la séparent de la fatigue.
//
// Un état, un joueur, une graine et sa mémoire (le reste de son plan) donnent toujours la même action, sauf quand le
// garde-fou de temps coupe la réflexion d'un tour (plateau très chargé). Le serveur la fait tourner hors du fil principal (src/serveur/ordinateur.ts).

import { MODELES } from '../moteur/cartes.ts';
import { blesseUnAllie, ciblesBatiments, ciblesPions, destinations, estImmobilise, rangeeAbsolue } from '../moteur/geometrie.ts';
import {
  appliquer, attaquesMax, casesDePose, ciblesPossibles, colonnesLibres, deplacementsPossibles, joueurAttendu,
  piocheARester, raisonNePeutPasActiver,
} from '../moteur/partie.ts';
import { coutCarte, peutPayer } from '../moteur/effets.ts';
import { cacheA, diviniteFaveur, tailleMainMaxDe } from '../moteur/derive.ts';
import { DECKS, ErreurRegle } from '../moteur/types.ts';
import type { Action, Batiment, Case, Deck, Etat, IdJoueur, Modele, Pion } from '../moteur/types.ts';
import { avancees, cartesAuMulligan, creerAlea, sacrifieSansContrepartie, valeurDuDeck } from '../simulation/commun.ts';
import { autre, croyances, croyancesAdverses, mondePour } from './monde.ts';

import type { Niveau } from './niveaux.ts';
export { NIVEAUX, NOMS_NIVEAUX } from './niveaux.ts';
export type { Niveau } from './niveaux.ts';

/** Réglages de la réflexion selon le niveau. */
interface Reglage {
  /** Largeur du faisceau (suites gardées à chaque pas), profondeur (actions par tour), essais permis par tour. */
  largeur: number; profondeur: number; budget: number;
  /** Fins de tour dont on joue la réplique adverse (0 : aucune). */
  repliques: number;
  /** Erreurs volontaires : chance de prendre un coup moins bon (niveau Facile). */
  distraction: number;
  /** Garde-fou : temps de réflexion maximal d'un tour (ms), si le plateau est très chargé. */
  tempsMax: number;
}
const REGLAGES: Record<Niveau, Reglage> = {
  facile: { largeur: 1, profondeur: 12, budget: 500, repliques: 0, distraction: 0.3, tempsMax: 2000 },
  normal: { largeur: 3, profondeur: 12, budget: 2600, repliques: 3, distraction: 0, tempsMax: 6000 },
  difficile: { largeur: 5, profondeur: 16, budget: 7000, repliques: 5, distraction: 0, tempsMax: 12000 },
};

/** Ce que l'IA garde d'une action à l'autre : le reste du plan de son tour, et l'état attendu avant chaque action. */
/**
 * Mémoire de l'Ordinateur entre deux actions : le reste de son plan, chaque action avec la position où elle se joue,
 * et la position où le plan mène (fin) : arrivé là, il finit son tour sans tout recalculer (une réflexion complète à
 * chaque plan fini prenait un tiers de son temps, pour passer le plus souvent ; relecture du 22/12/2026).
 */
export interface MemoireIA { tour: number; actif: IdJoueur; plan: { action: Action; avant: string }[]; fin?: string }

export interface OptionsIA { niveau: Niveau; graine: number; memoire?: MemoireIA | null }

/** Valeur d'une victoire certaine (la note d'une position s'y mesure). */
const VICTOIRE = 2000;

export interface Contexte {
  j: IdJoueur;
  reglage: Reglage;
  alea: () => number;
  essais: number;
  /** Probabilité que chaque Empereur soit le vrai, vue par chaque joueur (index : le joueur). */
  vues: [Map<string, number>, Map<string, number>];
  /** Propriétaire de chaque Empereur au début de la réflexion (pour ceux qui disparaissent pendant les essais). */
  proprietaires: Map<string, IdJoueur>;
  /** Divinités dont les cartes de chaque joueur demandent des faveurs. */
  divinites: [Deck[], Deck[]];
}

// ---------------------------------------------------------------- note d'une position

function valeurPion(p: Pion): number {
  const capacites = MODELES.get(p.modele)?.effet && !/^Aucun effet/.test(MODELES.get(p.modele)!.effet) && !p.silence ? 1.5 : 0;
  return 1 + Math.min(p.atk, 12) + Math.min(p.pv, 15) * 0.9 + p.motsCles.length * 0.6 + capacites;
}

const valeurBatiment = (b: Batiment) => 3 + b.niveau * 2.5 + b.pv * 0.15;

/** Valeur de la dernière carte de son deck (valeurDuDeck de commun.ts) : même rapport à une carte en main que l'IA des simulations. */
const DERNIERE_CARTE = 7.5;

function valeurRessources(e: Etat, j: IdJoueur, divinites: Deck[]): number {
  const r = e.joueurs[j];
  const faveurs = DECKS.reduce((n, d) => n + Math.min(r.faveurs[d], 12) * (divinites.includes(d) ? 1 : 0.2), 0);
  // Une main presque pleine vaut moins : les cartes piochées ensuite seraient détruites.
  const main = Math.min(r.main.length, 7) * 1.2 + Math.max(0, Math.min(r.main.length, 10) - 7) * 0.3;
  return Math.min(r.dollars, 15) * 0.45 + faveurs * 0.45 + main + valeurDuDeck(e, j, DERNIERE_CARTE);
}

/** Dégâts que les pions de `camp` pourraient infliger à chaque pion adverse à leur prochaine occasion (en se déplaçant d'abord). */
function menaces(e: Etat, camp: IdJoueur): Map<string, { degats: number; tireurs: number }> {
  const resultat = new Map<string, { degats: number; tireurs: number }>();
  for (const q of e.pions) {
    if (q.proprietaire !== camp || q.atk <= 0 || q.portee.cases === 0) continue;
    const depart = { x: q.x, y: q.y };
    const positions: Case[] = [depart, ...(q.deplacement.cases > 0 && !estImmobilise(e, q) ? destinations(e, q) : [])];
    const touches = new Set<string>();
    for (const c of positions) {
      q.x = c.x; q.y = c.y;
      try { for (const t of ciblesPions(e, q)) touches.add(t.uid); } catch { /* case de passage impossible */ }
    }
    q.x = depart.x; q.y = depart.y;
    const coups = attaquesMax(q);
    for (const uid of touches) {
      const m = resultat.get(uid) ?? { degats: 0, tireurs: 0 };
      m.degats += q.atk * coups; m.tireurs += 1;
      resultat.set(uid, m);
    }
  }
  return resultat;
}

/**
 * Note de la position pour `pour`, de son point de vue (ses croyances) ; plus elle est haute, mieux il se porte.
 * `apresReponse` : la position est celle d'après la réplique adverse, c'est donc bientôt à `pour` de jouer.
 */
export function noterPosition(e: Etat, pour: IdJoueur, ctx: Contexte, apresReponse = false): number {
  if (e.resultat) return e.resultat.vainqueur === pour ? VICTOIRE : e.resultat.vainqueur === null ? -VICTOIRE / 4 : -VICTOIRE;
  const adv = autre(pour);
  const proba = ctx.vues[pour];
  // Empereurs éliminés pendant les essais : la chance qu'ils aient été le vrai est gagnée (ou perdue).
  let gagne = 0, perdu = 0;
  const vivants = new Set(e.pions.filter((p) => p.empereur).map((p) => p.uid));
  for (const [uid, q] of proba) {
    if (vivants.has(uid)) continue;
    if (ctx.proprietaires.get(uid) === adv) gagne += q; else perdu += q;
  }
  gagne = Math.min(1, gagne); perdu = Math.min(1 - gagne, perdu);
  // Probabilité d'être le vrai parmi les Empereurs encore en jeu de chaque camp.
  const somme: [number, number] = [0, 0];
  for (const p of e.pions) if (p.empereur) somme[p.proprietaire] += proba.get(p.uid) ?? 0.5;
  const vrai = (p: Pion) => { const s = somme[p.proprietaire]; return s > 0 ? (proba.get(p.uid) ?? 0.5) / s : 1; };
  const valeurEmpereur = (p: Pion) => { const q = vrai(p); return q * (14 + 3 * Math.min(p.pv, 40)) + (1 - q) * (3 + Math.min(p.pv, 40)); };

  const avance = Math.min(1, e.tour / 40);
  let v = valeurRessources(e, pour, ctx.divinites[pour]) - valeurRessources(e, adv, ctx.divinites[adv]);
  for (const b of e.batiments) v += b.proprietaire === pour ? valeurBatiment(b) : -valeurBatiment(b);
  const empAdv = e.pions.filter((p) => p.empereur && p.proprietaire === adv);
  for (const p of e.pions) {
    const val = p.empereur ? valeurEmpereur(p) : valeurPion(p);
    if (p.proprietaire === pour) {
      v += val;
      // Approche : les pions mobiles vont vers les Empereurs adverses, d'abord vers ceux qui ont le plus de chances d'être le vrai.
      if (!p.empereur && p.deplacement.cases > 0 && p.atk > 0 && empAdv.length) {
        const d = Math.min(...empAdv.map((c) => Math.max(Math.abs(c.x - p.x), Math.abs(c.y - p.y)) - vrai(c)));
        v -= (0.15 + 0.3 * avance) * Math.max(0, d - p.portee.cases + 1);
      }
    } else v -= val;
  }
  // Ce que l'adversaire peut me faire à sa prochaine occasion.
  const poidsLui = apresReponse ? 0.25 : 0.55;
  for (const [uid, m] of menaces(e, adv)) {
    const p = e.pions.find((x) => x.uid === uid)!;
    if (p.proprietaire !== pour) continue;
    if (p.motsCles.includes('Bouclier') && m.tireurs === 1) continue;
    if (p.empereur) {
      const q = vrai(p);
      if (m.degats >= p.pv) v -= poidsLui * (q * 0.6 * VICTOIRE + (1 - q) * 70);
      else v -= poidsLui * m.degats * (q * 3 + (1 - q));
    } else {
      // Un pion qui menace lui-même un pion adverse est un échange, pas une perte sèche (16/12/2026 : moins craintive).
      const echange = p.atk > 0 && ciblesPions(e, p).length > 0 ? 0.6 : 1;
      v -= poidsLui * echange * (m.degats >= p.pv ? valeurPion(p) : m.degats * 0.9);
    }
  }
  // Ce que je peux faire à ma prochaine occasion : ce tour-ci (pions qui n'ont pas encore attaqué), ou le prochain.
  if (e.joueurActif === pour && !apresReponse) {
    const gains = new Map<string, number>();
    const retenir = (uid: string, gain: number) => { if (gain > (gains.get(uid) ?? 0)) gains.set(uid, gain); };
    for (const p of e.pions) {
      if (p.proprietaire !== pour || p.atk <= 0 || p.attaques >= attaquesMax(p)) continue;
      for (const t of ciblesPions(e, p)) retenir(t.uid, t.empereur ? p.atk * 2 : p.atk >= t.pv ? valeurPion(t) : p.atk * 0.9);
      for (const b of ciblesBatiments(e, p)) retenir(b.uid, p.atk >= b.pv ? valeurBatiment(b) : p.atk * 0.3);
    }
    for (const g of gains.values()) v += 0.5 * g;
  } else if (apresReponse) {
    for (const [uid, m] of menaces(e, pour)) {
      const p = e.pions.find((x) => x.uid === uid)!;
      if (p.proprietaire !== adv) continue;
      if (p.empereur) v += m.degats >= p.pv ? vrai(p) * 0.25 * VICTOIRE + 10 : 0.4 * m.degats * (1 + vrai(p));
      else v += 0.3 * (m.degats >= p.pv ? valeurPion(p) : m.degats * 0.9);
    }
  }
  return VICTOIRE * (gagne - perdu) + (1 - gagne - perdu) * v;
}

// ---------------------------------------------------------------- cartes : intérêt sans essai

/** Intérêt d'une carte pour ce joueur (pioche à la Voyance, défausse) : peut-il la payer bientôt, que vaut-elle ? */
function interetCarte(e: Etat, j: IdJoueur, m: Modele, mesDecks: Deck[]): number {
  const r = e.joueurs[j];
  let manque = Math.max(0, m.coutDollars - r.dollars);
  for (const [d, n] of Object.entries(m.coutFaveurs) as [Deck, number | 'X'][]) {
    const besoin = n === 'X' ? 1 : n;
    if (r.faveurs[d] >= besoin) continue;
    if (!mesDecks.includes(d)) return -10;
    manque += besoin - r.faveurs[d];
  }
  const rarete = m.rarete === 'Épique' ? 3 : m.rarete === 'Rare' ? 2 : 1;
  const batiments = e.batiments.filter((b) => b.proprietaire === j).length;
  const nature = m.categorie === 'Pion' ? 2 : m.categorie === 'Bâtiment' ? (batiments < 3 ? 3 : 0.5) : 1.2;
  return rarete + nature + (manque === 0 ? 2 : -0.5 * manque);
}

/**
 * Divinités dont les cartes d'un deck demandent des faveurs, celle du deck d'abord. Pour son propre deck, la liste de
 * ses cartes ; pour l'adversaire, seulement ce qui s'est vu (la vue cache son deck et sa main jusqu'à la fin de la
 * partie) : la divinité de son Empereur, ses pions, ses bâtiments et son cimetière.
 */
function divinitesDe(e: Etat, j: IdJoueur, moi: IdJoueur): Deck[] {
  const deck = e.options.decksConstruits?.[j];
  const vues = new Set<Deck>(j === moi && deck ? [deck.divinite] : []);
  const ids = j === moi
    ? [...(deck?.cartes ?? []), ...e.joueurs[j].main.map((c) => c.modele)]
    : [...e.pions.filter((p) => p.proprietaire === j && !cacheA(e, p, moi)).map((p) => p.modele), ...e.batiments.filter((b) => b.proprietaire === j).map((b) => b.modele),
      ...e.joueurs[j].cimetiere.map((c) => c.modele)];
  for (const id of ids) {
    const m = MODELES.get(id);
    if (m?.empereur && m.deck && DECKS.includes(m.deck as Deck)) vues.add(m.deck as Deck);
    for (const d of Object.keys(m?.coutFaveurs ?? {}) as Deck[]) if (DECKS.includes(d)) vues.add(d);
  }
  return [...vues];
}

// ---------------------------------------------------------------- essais

/** Signature d'une position (ce qui se voit) : deux suites qui y mènent sont la même, et le plan se suit tant qu'elle est attendue. */
export function signature(e: Etat): string {
  return JSON.stringify([
    e.tour, e.joueurActif, e.phase, !!e.decision, !!e.pioche,
    e.pions.map((p) => `${p.uid}:${p.x},${p.y}:${p.atk}/${p.pv}:${p.attaques}:${p.motsCles.length}`),
    e.batiments.map((b) => `${b.uid}:${b.niveau}:${b.pv}`),
    e.joueurs.map((r) => [r.dollars, r.main.map((c) => c.uid).join(','), ...DECKS.map((d) => r.faveurs[d])]),
    e.casesInfectees.length, e.pieges.length,
  ]);
}

/** Répond aux choix et pioches en attente d'un essai : ceux de `pour` au mieux (quelques options essayées), les autres au plus simple. */
function avancer(s: Etat, pour: IdJoueur, ctx: Contexte, profondeur = 0): Etat {
  for (let garde = 0; !s.resultat && garde < 14; garde++) {
    if (s.decision) {
      const d = s.decision;
      if (d.joueur !== pour || profondeur > 2 || d.options.length <= 1) {
        s = appliquer(s, { type: 'choisir', joueur: d.joueur, option: d.options.length ? 0 : -1 }).etat;
        ctx.essais++;
      } else s = meilleurChoix(s, pour, ctx, profondeur).etat;
    } else if (s.pioche) {
      const p = s.pioche;
      const notes = p.cartes.map((c) => interetCarte(s, p.joueur, MODELES.get(c.modele)!, ctx.divinites[p.joueur]));
      s = appliquer(s, { type: 'garder_carte', joueur: p.joueur, index: notes.indexOf(Math.max(...notes)) }).etat;
    } else if (s.phase === 'production' && s.productionEnAttente.length) {
      s = appliquer(s, productionVoulue(s, joueurAttendu(s), ctx.divinites)).etat;
    } else break;
  }
  return s;
}

/** Indices des options essayées : toutes jusqu'à 8, sinon 8 réparties sur la liste. */
function optionsEssayees(n: number): number[] {
  if (n <= 8) return Array.from({ length: n }, (_, i) => i);
  return [...new Set(Array.from({ length: 8 }, (_, i) => Math.round((i * (n - 1)) / 7)))];
}

function meilleurChoix(s: Etat, pour: IdJoueur, ctx: Contexte, profondeur: number): { option: number; etat: Etat } {
  const d = s.decision!;
  let mieux: { option: number; etat: Etat; note: number } | null = null;
  for (const i of [...optionsEssayees(d.options.length), ...(d.facultatif ? [-1] : [])]) {
    try {
      ctx.essais++;
      const suite = avancer(appliquer(s, { type: 'choisir', joueur: pour, option: i }).etat, pour, ctx, profondeur + 1);
      const note = noterPosition(suite, pour, ctx);
      if (!mieux || note > mieux.note) mieux = { option: i, etat: suite, note };
    } catch (err) {
      if (!(err instanceof ErreurRegle)) throw err;
    }
  }
  if (mieux) return mieux;
  return { option: 0, etat: appliquer(s, { type: 'choisir', joueur: pour, option: 0 }).etat };
}

/** La position après ce coup et les choix qu'il demande, ou null s'il est refusé. */
export function essayer(base: Etat, pour: IdJoueur, a: Action, ctx: Contexte): Etat | null {
  try {
    ctx.essais++;
    return avancer(appliquer(base, a).etat, pour, ctx);
  } catch (err) {
    if (err instanceof ErreurRegle) return null;
    throw err;
  }
}

const distance = (a: Case, b: Case) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

/** Coups candidats de `j` : cartes (si `cartes`), actifs, améliorations, attaques, et les déplacements les plus prometteurs. */
export function candidats(e: Etat, j: IdJoueur, ctx: Contexte, cartes = true): Action[] {
  const r = e.joueurs[j];
  const adverses = e.pions.filter((p) => p.proprietaire !== j);
  const coups: Action[] = [];
  const avant = j === 0 ? 1 : -1;
  const vrai = e.pions.find((p) => p.proprietaire === j && p.empereur === 'vrai');
  if (cartes) {
    const vus = new Set<string>();
    for (const carte of r.main) {
      if (vus.has(carte.modele)) continue;
      vus.add(carte.modele);
      const m = MODELES.get(carte.modele);
      if (!m) continue;
      const enX = Object.entries(m.coutFaveurs).find(([, n]) => n === 'X')?.[0] as Deck | undefined;
      const xs = enX ? [...new Set([r.faveurs[enX], Math.ceil(r.faveurs[enX] / 2)])].filter((x) => x > 0) : [undefined];
      for (const x of xs) {
        try { if (!peutPayer(e, j, coutCarte(e, j, carte, x))) continue; } catch { continue; }
        if (m.categorie === 'Pion') {
          const cases = casesDePose(e, j, m);
          if (!cases.length) continue;
          // Trois cases : la plus avancée vers le centre, la plus proche du vrai Empereur (garde), et une au hasard.
          const devant = [...cases].sort((a, b) => (b.y - a.y) * avant || Math.abs(a.x - 3.5) - Math.abs(b.x - 3.5))[0]!;
          const garde = vrai ? [...cases].sort((a, b) => distance(a, vrai) - distance(b, vrai))[0]! : devant;
          for (const c of new Set([devant, garde, cases[Math.floor(ctx.alea() * cases.length)]!])) coups.push({ type: 'jouer_carte', joueur: j, carte: carte.uid, case: c, x });
        } else if (m.categorie === 'Bâtiment') {
          const colonnes = colonnesLibres(e, j);
          if (!colonnes.length) continue;
          const centre = [...colonnes].sort((a, b) => Math.abs(a - 3.5) - Math.abs(b - 3.5))[0]!;
          for (const c of new Set([centre, colonnes[Math.floor(ctx.alea() * colonnes.length)]!])) coups.push({ type: 'jouer_carte', joueur: j, carte: carte.uid, colonne: c, x });
        } else coups.push({ type: 'jouer_carte', joueur: j, carte: carte.uid, x });
      }
    }
  }
  for (const o of [...e.pions, ...e.batiments]) {
    if (o.proprietaire !== j) continue;
    for (const i of [0, 1, 2]) if (!raisonNePeutPasActiver(e, o.uid, i)) coups.push({ type: 'activer', joueur: j, source: o.uid, capacite: i });
  }
  for (const b of e.batiments) {
    if (b.proprietaire === j && b.niveau < 3 && r.dollars >= e.options.coutAmelioration[(b.niveau + 1) as 2 | 3]) coups.push({ type: 'ameliorer', joueur: j, batiment: b.uid });
  }
  // Attaques, puis, par pion, les deux déplacements les plus prometteurs : vers une cible (ou loin du danger, pour un Empereur).
  const deplacements: { a: Action; interet: number }[] = [];
  for (const p of e.pions) {
    if (p.proprietaire !== j) continue;
    const c = ciblesPossibles(e, p.uid);
    // Un pion qui peut attaquer ses alliés (Fidèle d'Héra) ne les vise pas ; il soigne ceux qu'il soigne (attaque soignante).
    for (const pion of c.pions) if (!blesseUnAllie(e, p, pion)) coups.push({ type: 'attaquer', joueur: j, pion: p.uid, cible: { pion } });
    for (const batiment of c.batiments) coups.push({ type: 'attaquer', joueur: j, pion: p.uid, cible: { batiment } });
    if (c.cases.length) coups.push({ type: 'attaquer', joueur: j, pion: p.uid, cible: { case: c.cases[0]! } });
    if (!adverses.length) continue;
    const siens: { a: Action; interet: number }[] = [];
    for (const vers of deplacementsPossibles(e, p.uid)) {
      const proche = Math.min(...adverses.map((q) => distance(vers, q)));
      const interet = p.empereur ? proche : -Math.abs(proche - Math.max(1, p.portee.cases)) + ctx.alea() * 0.5;
      siens.push({ a: { type: 'deplacer', joueur: j, pion: p.uid, vers }, interet });
    }
    deplacements.push(...siens.sort((a, b) => b.interet - a.interet).slice(0, 2));
  }
  deplacements.sort((a, b) => b.interet - a.interet);
  for (const d of deplacements.slice(0, 14)) coups.push(d.a);
  return coups;
}

/**
 * Réplique de l'adversaire après la fin du tour : il joue au mieux, d'un coup à l'autre, ses déplacements, attaques et
 * actifs (pas ses cartes, que l'IA ne connaît pas), jusqu'à ne plus rien trouver d'utile ou épuiser son budget.
 */
function repliqueAdverse(s: Etat, ctx: Contexte): Etat {
  const adv = autre(ctx.j);
  let budget = 90;
  for (let pas = 0; pas < 8 && !s.resultat && budget > 0 && s.joueurActif === adv; pas++) {
    const depart = noterPosition(s, adv, ctx);
    let mieux: { etat: Etat; note: number } | null = null;
    for (const a of candidats(s, adv, ctx, false)) {
      if (budget-- <= 0) break;
      const suite = essayer(s, adv, a, ctx);
      if (!suite) continue;
      const note = noterPosition(suite, adv, ctx);
      if (note > depart + 0.05 && (!mieux || note > mieux.note)) mieux = { etat: suite, note };
    }
    if (!mieux) break;
    s = mieux.etat;
  }
  return s;
}

interface Noeud { etat: Etat; plan: { action: Action; avant: string }[]; note: number }

/** Le meilleur tour de `j` dans le monde `w` : une suite d'actions (vide : finir le tour aussitôt). */
function planifierTour(w: Etat, ctx: Contexte): { plan: Noeud['plan']; fin: string } {
  const { j, reglage } = ctx;
  const racine: Noeud = { etat: w, plan: [], note: noterPosition(w, j, ctx) };
  let faisceau: Noeud[] = [racine];
  const fins: Noeud[] = [racine];
  const vues = new Set<string>([signature(w)]);
  const fin = Date.now() + reglage.tempsMax;
  const assez = () => ctx.essais >= reglage.budget || Date.now() > fin;
  for (let pas = 0; pas < reglage.profondeur && faisceau.length && !assez(); pas++) {
    const enfants: Noeud[] = [];
    for (const n of faisceau) {
      const avant = signature(n.etat);
      for (const a of candidats(n.etat, j, ctx)) {
        if (assez()) break;
        const suite = essayer(n.etat, j, a, ctx);
        if (!suite || suite.joueurActif !== j && !suite.resultat) continue;
        const sig = signature(suite);
        if (vues.has(sig)) continue;
        vues.add(sig);
        enfants.push({ etat: suite, plan: [...n.plan, { action: a, avant }], note: noterPosition(suite, j, ctx) });
      }
    }
    enfants.sort((a, b) => b.note - a.note);
    if (reglage.distraction && enfants.length > 1 && ctx.alea() < reglage.distraction) {
      // Niveau Facile : parfois un coup au hasard parmi les meilleurs.
      const k = 1 + Math.floor(ctx.alea() * Math.min(4, enfants.length - 1));
      [enfants[0], enfants[k]] = [enfants[k]!, enfants[0]!];
    }
    faisceau = enfants.slice(0, reglage.largeur);
    fins.push(...faisceau);
    // Une victoire trouvée : inutile de chercher plus loin.
    if (faisceau[0]?.etat.resultat?.vainqueur === j) return { plan: faisceau[0].plan, fin: signature(faisceau[0].etat) };
  }
  fins.sort((a, b) => b.note - a.note);
  const avecAvancee = (n: Noeud, note: number) => {
    const a = avanceeForcee(n.etat, ctx, note, fin);
    return { plan: [...n.plan, ...a.plan], fin: signature(a.etat) };
  };
  if (!reglage.repliques) return avecAvancee(fins[0]!, fins[0]!.note);
  // Les meilleures fins de tour : on joue la réplique adverse, et l'on garde la fin qui la supporte le mieux.
  const notees: { f: Noeud; note: number }[] = [];
  for (const f of fins.slice(0, reglage.repliques)) notees.push({ f, note: noteApresReplique(f.etat, ctx, f.note) });
  const meilleure = Math.max(...notees.map((n) => n.note));
  // Un peu de variété, comme un joueur : entre des fins presque aussi bonnes, une au hasard.
  const proches = notees.filter((n) => n.note >= meilleure - VARIETE && Math.abs(meilleure) < VICTOIRE / 4);
  const choisi = proches.length > 1 ? proches[Math.floor(ctx.alea() * proches.length)]! : notees.find((n) => n.note === meilleure)!;
  return avecAvancee(choisi.f, choisi.note);
}

/** Note d'une fin de tour après la réplique adverse (ou sans réplique au niveau Facile). */
function noteApresReplique(s: Etat, ctx: Contexte, note: number): number {
  if (s.resultat) return noterPosition(s, ctx.j, ctx);
  if (!ctx.reglage.repliques) return note;
  const fin = essayer(s, ctx.j, { type: 'passer', joueur: ctx.j }, ctx);
  return fin ? noterPosition(repliqueAdverse(fin, ctx), ctx.j, ctx, true) : note;
}

/** Écart de note entre des fins de tour jugées équivalentes (variété), et perte acceptée pour avancer un pion. */
const VARIETE = 0.6;
const TOLERANCE_AVANCEE = 3;

/**
 * Fin de tour sans aucun pion déplacé : l'Ordinateur avance quand même un pion vers les Empereurs adverses (demande de
 * Julian du 16/12/2026 : « force-la à quand même bouger des pions, même sur la ligne ; il faut qu'elle fasse plus
 * humaine »). Le meilleur déplacement qui rapproche, réplique adverse comprise, s'il ne mène pas le pion à une mort
 * sans contrepartie et ne coûte pas plus que TOLERANCE_AVANCEE ; sinon rien.
 */
function avanceeForcee(s: Etat, ctx: Contexte, reference: number, fin: number): { plan: Noeud['plan']; etat: Etat } {
  const { j } = ctx;
  const rien = { plan: [], etat: s };
  if (s.resultat || s.joueurActif !== j || s.decision || s.pioche) return rien;
  if (s.pionsDeplaces.some((uid) => s.pions.some((p) => p.uid === uid && p.proprietaire === j && !p.empereur))) return rien;
  let mieux: { a: Action; note: number; suite: Etat } | null = null;
  for (const a of avancees(s, j, 6)) {
    if (Date.now() > fin + 1000) break;
    const suite = essayer(s, j, a, ctx);
    if (!suite || suite.joueurActif !== j || sacrifieSansContrepartie(suite, j, a.pion, menaces)) continue;
    const note = noteApresReplique(suite, ctx, noterPosition(suite, j, ctx));
    if (note >= reference - TOLERANCE_AVANCEE && (!mieux || note > mieux.note)) mieux = { a, note, suite };
  }
  return mieux ? { plan: [{ action: mieux.a, avant: signature(s) }], etat: mieux.suite } : rien;
}

// ---------------------------------------------------------------- décisions hors du tour

/** Production au choix : la divinité dont la main manque le plus, sinon la première de son deck. */
function productionVoulue(e: Etat, j: IdJoueur, divinites: [Deck[], Deck[]]): Action {
  const prod = e.productionEnAttente[0]!;
  const manque = (d: Deck) => e.joueurs[j].main.reduce((n, c) => {
    const besoin = MODELES.get(c.modele)?.coutFaveurs[d];
    return n + (typeof besoin === 'number' ? Math.max(0, besoin - e.joueurs[j].faveurs[d]) : 0);
  }, 0);
  const tri = [...prod.decks].sort((a, b) => manque(b) - manque(a) || Number(divinites[j].includes(b)) - Number(divinites[j].includes(a)));
  return { type: 'choisir_production', joueur: j, batiment: prod.batiment, deck: tri[0] ?? prod.decks[0]! };
}

/** Placement des Empereurs : sur la rangée du fond, à deux colonnes tirées au hasard, éloignées l'une de l'autre. */
function placement(e: Etat, j: IdJoueur, alea: () => number): Action {
  const y = rangeeAbsolue(e, j, 1);
  const x1 = Math.floor(alea() * 8);
  const loin = [0, 1, 2, 3, 4, 5, 6, 7].filter((x) => Math.abs(x - x1) >= 3);
  const x2 = loin[Math.floor(alea() * loin.length)]!;
  return { type: 'placer_empereurs', joueur: j, vrai: { x: x1, y }, faux: { x: x2, y } };
}

// ---------------------------------------------------------------- l'action de l'IA

/** Ce que l'IA sait au moment de réfléchir (exporté pour les tests). */
export function contexte(e: Etat, j: IdJoueur, o: OptionsIA): Contexte {
  const vueMoi = croyances(e, j);
  return {
    j, reglage: REGLAGES[o.niveau], alea: creerAlea((o.graine ^ (e.historique.length * 2654435761)) >>> 0), essais: 0,
    vues: j === 0 ? [vueMoi, croyancesAdverses(e, j, vueMoi)] : [croyancesAdverses(e, j, vueMoi), vueMoi],
    proprietaires: new Map(e.pions.filter((p) => p.empereur).map((p) => [p.uid, p.proprietaire])),
    divinites: [divinitesDe(e, 0, j), divinitesDe(e, 1, j)],
  };
}

/** Prochaine action de l'IA pour le joueur `j` (qui doit être le joueur attendu), et sa mémoire mise à jour. */
export function actionIA(e: Etat, j: IdJoueur, o: OptionsIA): { action: Action; memoire: MemoireIA | null } {
  const ctx = contexte(e, j, o);
  const alea = ctx.alea;
  const r = e.joueurs[j];
  const sans = { action: null as unknown as Action, memoire: null };
  if (e.decision) {
    if (e.decision.options.length <= 1) return { ...sans, action: { type: 'choisir', joueur: j, option: e.decision.options.length ? 0 : -1 } };
    const w = mondePour(e, j, alea);
    return { ...sans, action: { type: 'choisir', joueur: j, option: meilleurChoix(w, j, ctx, 1).option }, memoire: o.memoire ?? null };
  }
  if (e.pioche) {
    const notes = e.pioche.cartes.map((c) => interetCarte(e, j, MODELES.get(c.modele)!, ctx.divinites[j]));
    return { ...sans, action: { type: 'garder_carte', joueur: j, index: notes.indexOf(Math.max(...notes)) }, memoire: o.memoire ?? null };
  }
  if (e.phase === 'placement') return { ...sans, action: placement(e, j, alea) };
  if (e.phase === 'production') return { ...sans, action: productionVoulue(e, j, ctx.divinites), memoire: o.memoire ?? null };
  if (e.phase === 'defausse') {
    const tri = [...r.main].sort((a, b) => interetCarte(e, j, MODELES.get(a.modele)!, ctx.divinites[j]) - interetCarte(e, j, MODELES.get(b.modele)!, ctx.divinites[j]));
    return { ...sans, action: { type: 'defausser', joueur: j, cartes: tri.slice(0, Math.max(0, r.main.length - tailleMainMaxDe(e, j))).map((c) => c.uid) } };
  }
  if (e.construits.mulligan[j]) {
    return { ...sans, action: { type: 'mulligan', joueur: j, cartes: cartesAuMulligan(r.main, e.options.faveurDiviniteParTour > 0 ? diviniteFaveur(e.construits, j) : null).map((c) => c.uid) } };
  }
  if (e.phase === 'pioche' || piocheARester(e)) return { ...sans, action: { type: 'piocher', joueur: j } };
  if (e.joueurActif !== j) return { ...sans, action: { type: 'passer', joueur: j } };
  const w = mondePour(e, j, alea);
  // Le plan du tour se suit tant que la position est celle qu'il attendait ; sinon (dé, piège, pion caché…), on le refait.
  const m = o.memoire;
  const sig = signature(w);
  if (m && m.tour === e.tour && m.actif === j && m.plan.length && m.plan[0]!.avant === sig) {
    return { action: m.plan[0]!.action, memoire: { ...m, plan: m.plan.slice(1) } };
  }
  // Plan fini, et la partie est là où il menait : rien de mieux à faire ce tour.
  if (m && m.tour === e.tour && m.actif === j && !m.plan.length && m.fin === sig) return { action: { type: 'passer', joueur: j }, memoire: null };
  const { plan, fin } = planifierTour(w, ctx);
  if (!plan.length) return { action: { type: 'passer', joueur: j }, memoire: null };
  return { action: plan[0]!.action, memoire: { tour: e.tour, actif: j, plan: plan.slice(1), fin } };
}
