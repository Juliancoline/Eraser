// Vue filtrée : ce qu'un joueur a le droit de voir. Le serveur n'envoie jamais l'état complet :
// main adverse, vrai Empereur adverse, ordre des decks, cartes regardées par l'adversaire, pièges adverses,
// choix en cours de l'adversaire et graine restent cachés.

import { auras } from './derive.ts';
import { marionnettesActives } from './partie.ts';
import { DECKS } from './types.ts';
import type {
  Batiment, Carte, Case, Deck, Decision, Etat, Evenement, IdJoueur, Modificateur, OptionsRegles, Phase, Piege, Pion,
  ProductionEnAttente, Rail, Resultat,
} from './types.ts';

export interface VuePion extends Omit<Pion, 'empereur' | 'leurre'> {
  /** « inconnu » pour un Empereur adverse : seul son propriétaire sait lequel est le vrai. */
  empereur: 'vrai' | 'faux' | 'inconnu' | null;
  /**
   * Paire vrai / faux (Leopold De Ponce) : « inconnu » pour qui n'en est pas le propriétaire, tant que les deux pions
   * sont en jeu ; leur carte est alors cachée aussi (carte: null pour les deux). Le propriétaire voit true sur le faux.
   */
  leurre?: boolean | 'inconnu';
}

export interface VueJoueurPublic {
  tailleMain: number;
  cimetiere: Carte[];
  dollars: number;
  faveurs: Record<Deck, number>;
  rerolls: number;
  /** Main révélée par un effet (Révélation permanente…), sinon null. */
  mainRevelee: Carte[] | null;
  /**
   * Dos des cartes de la main : pour chaque carte, le deck où elle a été piochée (l'adversaire a vu ce deck), ou
   * « universelles » si elle ne vient d'aucun deck (bac à sable, carte créée par un effet, ancienne sauvegarde).
   * Une carte universelle piochée dans le deck Héra a donc « hera ». La liste est triée (ordre de DECKS, puis
   * « universelles ») : elle ne dit pas où se trouve chaque carte dans la main. Sa longueur vaut tailleMain.
   */
  dosMain: (Deck | 'universelles')[];
}

export interface Vue {
  /** Joueur à qui la vue est destinée (null : spectateur). */
  moi: IdJoueur | null;
  options: OptionsRegles;
  tour: number;
  joueurActif: IdJoueur;
  premierJoueur: IdJoueur;
  phase: Phase;
  tailleDecks: Record<Deck, number>;
  /**
   * Mode « un deck par joueur » : nombre de cartes du deck de chaque joueur, sa divinité principale, et les joueurs
   * qui n'ont pas encore fait leur mulligan. null avec les 4 decks partagés.
   */
  construits: { piles: [number, number]; divinites: [Deck, Deck]; mulligan: [boolean, boolean] } | null;
  /** Pioche en cours : les cartes ne sont visibles que de celui qui pioche. */
  pioche: { joueur: IdJoueur; deck: Deck; nombre: number; cartes: Carte[] | null } | null;
  piocheFaite: boolean;
  piochesDepartRestantes: [number, number];
  empereursPlaces: [boolean, boolean];
  productionEnAttente: ProductionEnAttente[];
  pions: VuePion[];
  batiments: Batiment[];
  joueurs: [VueJoueurPublic, VueJoueurPublic];
  main: Carte[];
  pionsDeplaces: string[];
  /** Actifs de pions et de bâtiments utilisés ce tour par le joueur actif. */
  actifsDuTour: { pions: number; batiments: number };
  casesDetruites: Case[];
  casesInfectees: Case[];
  /** Pièges visibles : les siens (et ceux de l'adversaire si un effet les montre). */
  pieges: Piege[];
  modificateurs: Modificateur[];
  /** Choix demandé à ce joueur. */
  decision: Decision | null;
  /** Rails posés (Renanda). */
  rails: Rail[];
  /** Marionnettes de chair : ce joueur fait en ce moment les déplacements du joueur actif. */
  controle: boolean;
  /** Un choix est attendu de l'autre joueur. */
  attente: { joueur: IdJoueur; modele: string } | null;
  /** Quêtes apparues (une quête encore cachée n'est envoyée à personne), avec l'avancement de chaque joueur. */
  quetes: VueQuete[];
  resultat: Resultat | null;
  nombreActions: number;
}

/** Une quête visible : son modèle (nom, cartes, récompenses) se lit dans QUETES (src/moteur/quetes.ts). */
export interface VueQuete {
  id: string;
  /** Modèles des cartes de la quête déjà joués, par joueur. */
  jouees: [string[], string[]];
  terminee: [boolean, boolean];
}

/** Le joueur voit-il les pièges adverses (aura voir_pieges) ? */
function voitPieges(e: Etat, moi: IdJoueur): boolean {
  return auras(e, 'voir_pieges').some((a) => a.porteur.proprietaire === moi);
}

function mainRevelee(e: Etat, j: IdJoueur): boolean {
  return auras(e, 'reveler_main').some((a) => (a.b.joueur === 'adversaire' ? a.porteur.proprietaire !== j : a.porteur.proprietaire === j));
}

const ORDRE_DOS: readonly (Deck | 'universelles')[] = [...DECKS, 'universelles'];

/** Dos des cartes d'une main, triés pour ne pas révéler leur position (voir VueJoueurPublic.dosMain). */
function dosMain(main: readonly Carte[]): (Deck | 'universelles')[] {
  return main
    .map((c) => (c.origine !== undefined && DECKS.includes(c.origine) ? c.origine : 'universelles'))
    .sort((a, b) => ORDRE_DOS.indexOf(a) - ORDRE_DOS.indexOf(b));
}

export function vuePour(e: Etat, moi: IdJoueur | null): Vue {
  const finie = e.resultat !== null;
  const voit = moi !== null && voitPieges(e, moi);
  return {
    moi,
    options: e.options,
    tour: e.tour,
    joueurActif: e.joueurActif,
    premierJoueur: e.premierJoueur,
    phase: e.phase,
    tailleDecks: { khim_tay: e.decks.khim_tay.length, hera: e.decks.hera.length, filitus: e.decks.filitus.length, renanda: e.decks.renanda.length },
    construits: e.construits ? {
      piles: [e.construits.piles[0].length, e.construits.piles[1].length], divinites: e.construits.divinites, mulligan: e.construits.mulligan,
    } : null,
    pioche: e.pioche && {
      joueur: e.pioche.joueur, deck: e.pioche.deck, nombre: e.pioche.cartes.length,
      cartes: e.pioche.joueur === moi ? e.pioche.cartes : null,
    },
    piocheFaite: e.piocheFaite,
    piochesDepartRestantes: e.piochesDepartRestantes,
    empereursPlaces: e.empereursPlaces,
    productionEnAttente: e.productionEnAttente,
    pions: e.pions.map((p) => ({
      ...p,
      empereur: p.empereur && (p.proprietaire === moi || finie || e.empereurRevele?.[p.proprietaire] ? p.empereur : 'inconnu'),
      // Le vrai et le faux Leopold sont identiques pour l'adversaire et les spectateurs : ni marque, ni carte.
      ...(p.double && p.proprietaire !== moi && !finie ? { leurre: 'inconnu' as const, carte: null } : {}),
    })),
    batiments: e.batiments,
    joueurs: e.joueurs.map((j, i) => ({
      tailleMain: j.main.length, cimetiere: j.cimetiere, dollars: j.dollars, faveurs: j.faveurs, rerolls: j.rerolls ?? 0,
      mainRevelee: i !== moi && mainRevelee(e, i as IdJoueur) ? j.main : null,
      // Mode « un deck par joueur » : toutes les cartes ont le dos du deck de leur joueur.
      dosMain: e.construits ? j.main.map(() => e.construits!.divinites[i]) : dosMain(j.main),
    })) as [VueJoueurPublic, VueJoueurPublic],
    main: moi === null ? [] : e.joueurs[moi].main,
    pionsDeplaces: e.pionsDeplaces,
    actifsDuTour: e.actifsDuTour ?? { pions: 0, batiments: 0 },
    casesDetruites: e.casesDetruites,
    casesInfectees: e.casesInfectees,
    pieges: e.pieges.filter((p) => p.proprietaire === moi || voit || finie),
    modificateurs: e.modificateurs.filter((m) => !('joueur' in m.cible) || m.cible.joueur === moi || m.effet.genre !== 'reduction'),
    rails: e.rails ?? [],
    controle: moi !== null && marionnettesActives(e) && e.marionnettes!.lanceur === moi,
    decision: e.decision && e.decision.joueur === moi ? e.decision : null,
    attente: e.decision && e.decision.joueur !== moi ? { joueur: e.decision.joueur, modele: e.decision.modele } : null,
    quetes: Object.entries(e.quetes ?? {}).filter(([, q]) => q.revelee).map(([id, q]) => ({ id, jouees: q.jouees, terminee: q.terminee })),
    resultat: e.resultat,
    nombreActions: e.historique.length,
  };
}

const CACHEE: Carte = { uid: '?', modele: '?' };

/** Retire des événements ce que le joueur ne doit pas voir (cartes piochées ou gardées par l'adversaire, pièges adverses). */
export function evenementsPour(evenements: Evenement[], moi: IdJoueur | null): Evenement[] {
  return evenements.map((ev) => {
    if (ev.type === 'carte_gardee' && ev.joueur !== moi) return { ...ev, carte: CACHEE };
    if (ev.type === 'pioche_effet' && ev.joueur !== moi) return { ...ev, carte: CACHEE };
    if (ev.type === 'main_depart' && ev.joueur !== moi) return { ...ev, cartes: ev.cartes.map(() => CACHEE) };
    if (ev.type === 'mulligan' && ev.joueur !== moi) return { ...ev, rendues: ev.rendues.map(() => CACHEE), recues: ev.recues.map(() => CACHEE) };
    if (ev.type === 'piege_pose' && ev.joueur !== moi) return { ...ev, case: null };
    if (ev.type === 'piege_deplace' && ev.joueur !== moi && ev.proprietaire !== moi) return { ...ev, de: null, vers: null };
    if (ev.type === 'choix' && ev.joueur !== moi && ev.option && 'carte' in ev.option) return { ...ev, option: null };
    // Choix secret (où est le vrai Leopold) : la réponse n'est montrée qu'à celui qui a choisi.
    if (ev.type === 'choix' && ev.joueur !== moi && ev.secret) return { ...ev, option: null };
    if (ev.type === 'echange_cartes' && moi === null) return { ...ev, donnee: CACHEE, recue: CACHEE };
    // Bac à sable : la carte donnée en main reste cachée aux autres.
    if (ev.type === 'bac_a_sable' && ev.ordre.op === 'main' && ev.ordre.pour !== moi) return { ...ev, ordre: { ...ev.ordre, modele: '?' } };
    return ev;
  });
}

/**
 * État partiel reconstruit depuis une vue, pour calculer des indications côté navigateur (cases de déplacement,
 * cibles, cases de pose, coûts). Les cartes des decks y sont inconnues et la main adverse vide : le serveur reste
 * seul juge des actions.
 */
export function etatPourIndices(v: Vue): Etat {
  // Les decks ne contiennent que des cartes inconnues, en nombre exact (pour savoir où l'on peut piocher).
  const decks = Object.fromEntries(DECKS.map((d) => [d, Array.from({ length: v.tailleDecks[d] }, (_, i) => ({ uid: `?${d}${i}`, modele: '?' }))])) as Etat['decks'];
  return {
    version: 1, options: v.options, graine: 0, hasard: 0, tour: v.tour, joueurActif: v.joueurActif, premierJoueur: v.premierJoueur,
    phase: v.phase, decks, pioche: null, piocheFaite: v.piocheFaite, piochesDepartRestantes: v.piochesDepartRestantes, empereursPlaces: v.empereursPlaces,
    productionEnAttente: v.productionEnAttente,
    pions: v.pions.map((p) => ({ ...p, empereur: p.empereur === 'inconnu' ? 'faux' : p.empereur, leurre: p.leurre === 'inconnu' ? false : p.leurre })),
    batiments: v.batiments,
    joueurs: v.joueurs.map((j, i) => ({ main: i === v.moi ? v.main : [], cimetiere: j.cimetiere, dollars: j.dollars, faveurs: j.faveurs, rerolls: j.rerolls })) as Etat['joueurs'],
    pionsDeplaces: v.pionsDeplaces, casesDetruites: v.casesDetruites, casesInfectees: v.casesInfectees, resultat: v.resultat,
    pieges: v.pieges, modificateurs: v.modificateurs, file: [], limites: {}, actifsDuTour: v.actifsDuTour ?? { pions: 0, batiments: 0 }, decision: v.decision, rails: v.rails,
    marionnettes: v.controle && v.moi !== null ? { lanceur: v.moi, tour: v.tour, fini: false } : null,
    quetes: Object.fromEntries((v.quetes ?? []).map((q) => [q.id, { revelee: true, jouees: q.jouees, terminee: q.terminee }])),
    prochainUid: 0, historique: [],
    ...(v.construits ? { construits: {
      piles: [0, 1].map((j) => Array.from({ length: v.construits!.piles[j] }, (_, i) => ({ uid: `?${j}-${i}`, modele: '?' }))) as [Carte[], Carte[]],
      divinites: v.construits.divinites, mulligan: v.construits.mulligan,
    } } : {}),
  };
}
