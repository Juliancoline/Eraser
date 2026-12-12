// Options de règles. Les valeurs par défaut sont les règles de CLAUDE.md et les décisions de l'étape 1 ;
// chaque partie peut les changer à sa création, pour tester une autre interprétation.

import { valeurEffet } from './lexique.ts';
import type { DeckConstruit, OptionsRegles } from './types.ts';

export const REGLES_PAR_DEFAUT: OptionsRegles = {
  riposteSiMort: true,
  caseDetruiteBloqueTir: false,
  piocheDepart: 'normale',
  cartesDepart: 3,
  chronoSecondes: null,
  doubleMortEmpereurs: 'nul',
  magnetiqueAllies: false,
  dollarsDepart: 2,
  gainParTour: 1,
  deplacementsParTour: 3,
  tailleMainMax: 5,
  cartesRegardees: 3,
  rangeesDeploiement: 2,
  coutAmelioration: { 2: 2, 3: 4 },
  empereur: { atk: 1, pv: 10, deplacement: '1 H V D', portee: '1 H V D' },
  premierJoueur: null,
  tourLibre: true,
  piocheAvantTout: true,
  faveurALaPioche: 1,
  faveurMainDepart: true,
  rerollsDepart: 2,
  piocheDepartALaSuite: true,
  actifsPionsParTour: 1,
  actifsBatimentsParTour: 1,
  rangeesPionsBatiments: 4,
  bacASable: false,
  entreeParCaseTraversee: true,
  distanceEffets: 'manhattan',
  batimentsAPortee: true,
  quetes: 'joueur',
  decksConstruits: null,
  mulligan: true,
  tailleDeck: { min: 60, max: 80 },
  exemplairesParRarete: { Commun: 3, Rare: 2, 'Épique': 1 },
  faveurDiviniteParTour: 1,
  // Dégâts de la fatigue : data/lexique.json (onglet « Mots-clés et effets » de l'atelier).
  fatigue: valeurEffet('fatigue', 'degats', 1),
};

/**
 * Mode « un deck par joueur » (demande de Julian du 12/12/2026, réponses du même jour) : chaque joueur a son deck
 * (60 à 80 cartes, 3 exemplaires au plus d'une carte commune, 2 d'une rare, 1 d'une épique) et sa divinité, qui lui donne 1 faveur au
 * début de chaque tour ; la pioche ne donne plus de faveur. Main de départ de 5 cartes avec un mulligan, puis 1 carte
 * par tour (la pioche n'est plus un choix de 3 cartes). Deck vide : fatigue, 1 dégât à chacun de ses Empereurs au
 * début de son tour. Les autres règles ne changent pas.
 */
export function reglesDecksConstruits(decks: [DeckConstruit, DeckConstruit], options: Partial<OptionsRegles> = {}): Partial<OptionsRegles> {
  return { decksConstruits: decks, cartesDepart: 5, cartesRegardees: 1, mulligan: true, faveurALaPioche: 0, faveurMainDepart: false, ...options };
}

export function regles(options: Partial<OptionsRegles> = {}): OptionsRegles {
  return { ...REGLES_PAR_DEFAUT, ...options };
}

/**
 * Règles d'avant les relances (demandes de Julian du 10/12/2026 : faveur à la pioche, relances, pioche d'abord, main
 * de départ d'un coup ; puis un actif de pion et un de bâtiment par tour, pions bâtiments sur 4 rangées). Une partie sauvegardée avant elles garde ces valeurs, pour se rejouer à l'identique.
 */
export const REGLES_AVANT_RELANCES: Partial<OptionsRegles> = {
  piocheAvantTout: false, faveurALaPioche: 0, faveurMainDepart: false, rerollsDepart: 0, piocheDepartALaSuite: false,
  actifsPionsParTour: null, actifsBatimentsParTour: null, rangeesPionsBatiments: null,
  // Demande du 12/12/2026 : avant elle, un bâtiment ne s'attaquait que depuis la dernière rangée adverse.
  batimentsAPortee: false,
  // Quêtes (12/12/2026) : une partie sauvegardée avant elles se rejoue sans.
  quetes: null,
};

/** Options d'une partie sauvegardée : les règles ajoutées depuis reprennent leur ancienne valeur. */
export function optionsSauvegardees(options: Partial<OptionsRegles>): Partial<OptionsRegles> {
  const resultat = { ...options };
  for (const [cle, valeur] of Object.entries(REGLES_AVANT_RELANCES)) {
    if (!(cle in resultat)) (resultat as Record<string, unknown>)[cle] = valeur;
  }
  return resultat;
}
