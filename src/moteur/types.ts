// Types du moteur de règles. Le moteur ne contient aucun texte ni aucune statistique de carte :
// tout vient de data/cartes (export du tableur) et data/effets (traductions).

export type IdJoueur = 0 | 1;
export type Deck = 'khim_tay' | 'hera' | 'filitus' | 'renanda';
export const DECKS: readonly Deck[] = ['khim_tay', 'hera', 'filitus', 'renanda'];

export type MotCle =
  | 'Rapide' | 'Riposte' | 'Bouclier' | 'Camouflage' | 'Vol' | 'Explosif'
  | 'Double attaque' | 'Scan' | 'Rayon X' | 'Ancré' | 'Blindé' | 'Magnétique';

/** Une case du plateau. x : colonne 0 à 7 (A à H). y : rangée absolue 0 à 7 ; y = 0 est la rangée 1 du joueur 0. */
export interface Case { x: number; y: number }

/** Direction élémentaire (dx, dy). */
export type Direction = readonly [number, number];

/** Déplacement ou portée, lu depuis la notation des cartes (« 3 H V », « L », « 0 »…). */
export interface Mouvement {
  cases: number;
  directions: Direction[];
  /** Saut du cavalier (notation « L ») : par-dessus les pions. */
  saut: boolean;
}

export type Categorie = 'Pion' | 'Sort' | 'Bâtiment';

/** Modèle de carte, construit à partir de l'export et des traductions d'effets. */
export interface Modele {
  id: string;
  nom: string;
  deck: Deck | 'universelles';
  rarete: string;
  categorie: Categorie;
  coutDollars: number;
  coutFaveurs: Partial<Record<Deck, number | 'X'>>;
  /** Nombre, ou formule texte (« X », « 2X ») tant que les effets ne sont pas implémentés. */
  atk: number | string | null;
  pv: number | string | null;
  deplacement: Mouvement;
  portee: Mouvement;
  motsCles: MotCle[];
  largeur: number;
  types: string[];
  effet: string;
  exemplaires: number;
  /** Capacités « actif » présentes dans la traduction. */
  aUnActif: boolean;
  /** La traduction contient des effets autres que la largeur et la production (appliqués à l'étape 4). */
  aDesEffets: boolean;
  /** Production de bâtiment au début du tour : ressource et decks possibles (choix du joueur s'il y en a plusieurs). */
  production: { ressource: 'dollars' | 'faveur'; decks: Deck[] } | null;
}

/** Modèle de jeton (data/cartes/jetons.json). */
export interface ModeleJeton {
  id: string;
  nom: string;
  atk: number;
  pv: number;
  deplacement: Mouvement;
  portee: Mouvement;
  types: string[];
}

/** Un exemplaire de carte (dans un deck, une main ou un cimetière). */
export interface Carte { uid: string; modele: string }

export interface Pion {
  uid: string;
  /** Id du modèle de carte, du jeton, ou « empereur ». */
  modele: string;
  nom: string;
  proprietaire: IdJoueur;
  x: number;
  y: number;
  largeur: number;
  atk: number;
  pv: number;
  pvMax: number;
  deplacement: Mouvement;
  portee: Mouvement;
  motsCles: MotCle[];
  types: string[];
  /** Carte d'origine (renvoyée au cimetière à la mort) ; absente pour les jetons et les Empereurs. */
  carte: Carte | null;
  empereur: 'vrai' | 'faux' | null;
  aBouge: boolean;
  attaques: number;
  actifUtilise: boolean;
}

export interface Batiment {
  uid: string;
  modele: string;
  proprietaire: IdJoueur;
  colonne: number;
  niveau: 1 | 2 | 3;
  pv: number;
  pvMax: number;
  carte: Carte;
  actifUtilise: boolean;
}

export interface EtatJoueur {
  main: Carte[];
  cimetiere: Carte[];
  dollars: number;
  faveurs: Record<Deck, number>;
}

export type Phase =
  | 'placement'      // chaque joueur place ses deux Empereurs
  | 'pioche_depart'  // main de départ
  | 'pioche'         // phase 1
  | 'production'     // phase 2 : choix des faveurs produites quand un bâtiment en propose plusieurs
  | 'jeu'            // phase 3
  | 'combat'         // phase 4
  | 'actifs'         // phase 5
  | 'defausse'       // phase 6 : main au-delà de la limite
  | 'terminee';

export interface OptionsRegles {
  /** Riposte même si le défenseur meurt de l'attaque (décision 1). */
  riposteSiMort: boolean;
  /** Une case détruite bloque-t-elle la ligne de tir (décision 2) ? */
  caseDetruiteBloqueTir: boolean;
  /** Main de départ : pioches normales (décision 3) ou carte du dessus. */
  piocheDepart: 'normale' | 'dessus';
  cartesDepart: number;
  /** Chrono par tour en secondes, null = désactivé (décision 4). Appliqué par l'interface ou le serveur, pas par le moteur. */
  chronoSecondes: number | null;
  /** Si les deux vrais Empereurs meurent en même temps (décision 5). */
  doubleMortEmpereurs: 'nul' | 'joueur_actif';
  /** Magnétique bloque-t-il aussi les alliés (décision 7) ? */
  magnetiqueAllies: boolean;
  dollarsDepart: number;
  gainParTour: number;
  deplacementsParTour: number;
  tailleMainMax: number;
  cartesRegardees: number;
  rangeesDeploiement: number;
  coutAmelioration: { 2: number; 3: number };
  empereur: { atk: number; pv: number; deplacement: string; portee: string };
  /** Premier joueur imposé ; null = tiré au sort avec la graine. */
  premierJoueur: IdJoueur | null;
}

export interface Pioche { joueur: IdJoueur; deck: Deck; cartes: Carte[] }

export interface ProductionEnAttente { batiment: string; valeur: number; decks: Deck[] }

export interface Resultat { vainqueur: IdJoueur | null; raison: string }

export interface Etat {
  version: 1;
  options: OptionsRegles;
  graine: number;
  /** État du générateur aléatoire (entier non signé 32 bits). */
  hasard: number;
  tour: number;
  joueurActif: IdJoueur;
  premierJoueur: IdJoueur;
  phase: Phase;
  /** Index 0 = carte du dessus. */
  decks: Record<Deck, Carte[]>;
  pioche: Pioche | null;
  piochesDepartRestantes: [number, number];
  empereursPlaces: [boolean, boolean];
  productionEnAttente: ProductionEnAttente[];
  pions: Pion[];
  batiments: Batiment[];
  joueurs: [EtatJoueur, EtatJoueur];
  /** Pions ayant consommé l'un des déplacements du tour. */
  pionsDeplaces: string[];
  casesDetruites: Case[];
  casesInfectees: Case[];
  resultat: Resultat | null;
  prochainUid: number;
  /** Toutes les actions appliquées depuis la création : avec la graine et les options, elles suffisent à rejouer la partie. */
  historique: Action[];
}

// ---------------------------------------------------------------- actions

export type CibleAttaque = { pion: string } | { batiment: string };

export type Action =
  | { type: 'placer_empereurs'; joueur: IdJoueur; vrai: Case; faux: Case }
  | { type: 'choisir_deck'; joueur: IdJoueur; deck: Deck }
  | { type: 'garder_carte'; joueur: IdJoueur; index: number }
  | { type: 'choisir_production'; joueur: IdJoueur; batiment: string; deck: Deck }
  | { type: 'jouer_carte'; joueur: IdJoueur; carte: string; case?: Case; colonne?: number; x?: number }
  | { type: 'ameliorer'; joueur: IdJoueur; batiment: string }
  | { type: 'deplacer'; joueur: IdJoueur; pion: string; vers: Case }
  | { type: 'attaquer'; joueur: IdJoueur; pion: string; cible: CibleAttaque }
  | { type: 'activer'; joueur: IdJoueur; source: string }
  | { type: 'passer'; joueur: IdJoueur }
  | { type: 'defausser'; joueur: IdJoueur; cartes: string[] }
  | { type: 'abandonner'; joueur: IdJoueur };

// ---------------------------------------------------------------- événements

export type Evenement =
  | { type: 'empereurs_places'; joueur: IdJoueur }
  | { type: 'cartes_regardees'; joueur: IdJoueur; deck: Deck; nombre: number }
  | { type: 'carte_gardee'; joueur: IdJoueur; deck: Deck; carte: Carte }
  | { type: 'debut_tour'; joueur: IdJoueur; tour: number }
  | { type: 'gain'; joueur: IdJoueur; ressource: 'dollars' | Deck; valeur: number; source?: string }
  | { type: 'phase'; phase: Phase }
  | { type: 'carte_jouee'; joueur: IdJoueur; carte: Carte; categorie: Categorie; pion?: string; batiment?: string }
  | { type: 'effet_non_implemente'; joueur: IdJoueur; source: string; modele: string }
  | { type: 'amelioration'; joueur: IdJoueur; batiment: string; niveau: number }
  | { type: 'deplacement'; pion: string; de: Case; vers: Case }
  | { type: 'attaque'; pion: string; cible: CibleAttaque }
  | { type: 'degats'; victime: string; montant: number; source: string; raison: 'attaque' | 'explosion' | 'riposte'; annule?: 'Bouclier'; reduit?: 'Blindé' }
  | { type: 'elimination'; victime: string; modele: string; proprietaire: IdJoueur; batiment?: boolean }
  | { type: 'defausse'; joueur: IdJoueur; cartes: Carte[] }
  | { type: 'fin_tour'; joueur: IdJoueur }
  | { type: 'fin_partie'; resultat: Resultat };

export class ErreurRegle extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ErreurRegle';
  }
}
