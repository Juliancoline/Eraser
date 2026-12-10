// Vue filtrée : ce qu'un joueur a le droit de voir. Le serveur n'envoie jamais l'état complet :
// main adverse, vrai Empereur adverse, ordre des decks, cartes regardées par l'adversaire et graine restent cachés.

import type { Batiment, Carte, Deck, Etat, Evenement, IdJoueur, Phase, Pion, ProductionEnAttente, Resultat, OptionsRegles, Case } from './types.ts';

export interface VuePion extends Omit<Pion, 'empereur'> {
  /** « inconnu » pour un Empereur adverse : seul son propriétaire sait lequel est le vrai. */
  empereur: 'vrai' | 'faux' | 'inconnu' | null;
}

export interface VueJoueurPublic {
  tailleMain: number;
  cimetiere: Carte[];
  dollars: number;
  faveurs: Record<Deck, number>;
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
  /** Pioche en cours : les cartes ne sont visibles que de celui qui pioche. */
  pioche: { joueur: IdJoueur; deck: Deck; nombre: number; cartes: Carte[] | null } | null;
  piochesDepartRestantes: [number, number];
  empereursPlaces: [boolean, boolean];
  productionEnAttente: ProductionEnAttente[];
  pions: VuePion[];
  batiments: Batiment[];
  joueurs: [VueJoueurPublic, VueJoueurPublic];
  main: Carte[];
  pionsDeplaces: string[];
  casesDetruites: Case[];
  casesInfectees: Case[];
  resultat: Resultat | null;
  nombreActions: number;
}

export function vuePour(e: Etat, moi: IdJoueur | null): Vue {
  const finie = e.resultat !== null;
  return {
    moi,
    options: e.options,
    tour: e.tour,
    joueurActif: e.joueurActif,
    premierJoueur: e.premierJoueur,
    phase: e.phase,
    tailleDecks: { khim_tay: e.decks.khim_tay.length, hera: e.decks.hera.length, filitus: e.decks.filitus.length, renanda: e.decks.renanda.length },
    pioche: e.pioche && {
      joueur: e.pioche.joueur, deck: e.pioche.deck, nombre: e.pioche.cartes.length,
      cartes: e.pioche.joueur === moi ? e.pioche.cartes : null,
    },
    piochesDepartRestantes: e.piochesDepartRestantes,
    empereursPlaces: e.empereursPlaces,
    productionEnAttente: e.productionEnAttente,
    pions: e.pions.map((p) => ({
      ...p,
      empereur: p.empereur && (p.proprietaire === moi || finie ? p.empereur : 'inconnu'),
    })),
    batiments: e.batiments,
    joueurs: e.joueurs.map((j) => ({ tailleMain: j.main.length, cimetiere: j.cimetiere, dollars: j.dollars, faveurs: j.faveurs })) as [VueJoueurPublic, VueJoueurPublic],
    main: moi === null ? [] : e.joueurs[moi].main,
    pionsDeplaces: e.pionsDeplaces,
    casesDetruites: e.casesDetruites,
    casesInfectees: e.casesInfectees,
    resultat: e.resultat,
    nombreActions: e.historique.length,
  };
}

/** Retire des événements ce que le joueur ne doit pas voir (la carte gardée par l'adversaire). */
export function evenementsPour(evenements: Evenement[], moi: IdJoueur | null): Evenement[] {
  return evenements.map((ev) => (ev.type === 'carte_gardee' && ev.joueur !== moi
    ? { ...ev, carte: { uid: '?', modele: '?' } }
    : ev));
}

/**
 * État partiel reconstruit depuis une vue, pour calculer des indications côté navigateur (cases de déplacement,
 * cibles, cases de pose). Les decks et la main adverse y sont vides : le serveur reste seul juge des actions.
 */
export function etatPourIndices(v: Vue): Etat {
  const vide = { khim_tay: [], hera: [], filitus: [], renanda: [] };
  return {
    version: 1, options: v.options, graine: 0, hasard: 0, tour: v.tour, joueurActif: v.joueurActif, premierJoueur: v.premierJoueur,
    phase: v.phase, decks: vide, pioche: null, piochesDepartRestantes: v.piochesDepartRestantes, empereursPlaces: v.empereursPlaces,
    productionEnAttente: v.productionEnAttente,
    pions: v.pions.map((p) => ({ ...p, empereur: p.empereur === 'inconnu' ? 'faux' : p.empereur })),
    batiments: v.batiments,
    joueurs: v.joueurs.map((j, i) => ({ main: i === v.moi ? v.main : [], cimetiere: j.cimetiere, dollars: j.dollars, faveurs: j.faveurs })) as Etat['joueurs'],
    pionsDeplaces: v.pionsDeplaces, casesDetruites: v.casesDetruites, casesInfectees: v.casesInfectees, resultat: v.resultat,
    prochainUid: 0, historique: [],
  };
}
