// Options de règles. Les valeurs par défaut sont les règles de CLAUDE.md et les décisions de Julian ;
// chaque partie peut les changer à sa création, pour tester une autre interprétation.
// Depuis le 12/12/2026 au soir, il n'y a plus qu'un mode de jeu : chaque joueur a son deck (option decksConstruits,
// obligatoire), en pioche 7 cartes au départ avec un mulligan, puis 1 par tour ; deck vide : fatigue. Les Prières n'existent plus.

import { erreursBeta, MODE_BETA } from './beta.ts';
import { valeurEffet } from './lexique.ts';
import type { OptionsRegles } from './types.ts';

export const REGLES_PAR_DEFAUT: OptionsRegles = {
  riposteSiMort: true,
  caseDetruiteBloqueTir: false,
  // 7 cartes au départ (demande de Julian du 13/12/2026 ; 5 auparavant).
  cartesDepart: 7,
  chronoSecondes: null,
  doubleMortEmpereurs: 'nul',
  magnetiqueAllies: false,
  // Aucune PO au départ : la PO du début du tour donne 1 PO au premier tour (demande de Julian du 15/12/2026 ; 2 auparavant).
  dollarsDepart: 0,
  gainParTour: 1,
  deplacementsParTour: 3,
  // 10 cartes en main au plus (demande de Julian du 14/12/2026 : 7 cartes de départ et la pioche du premier tour ne
  // forcent plus à défausser) ; 7 depuis le 13/12/2026, 5 auparavant.
  tailleMainMax: 10,
  // Main pleine : la carte qui arrive est détruite, montrée aux deux joueurs (demande de Julian du 14/12/2026).
  mainPleineDetruite: true,
  // Voyance seulement à la pioche du tour, les cartes écartées au cimetière (règle de Julian du 16/12/2026).
  voyanceCimetiere: true,
  voyanceDeuxCartes: true,
  empereurBlesseManche: true,
  cartesRegardees: 1,
  rangeesDeploiement: 2,
  // Plateau de 8 rangées ; le mode Beta test en essaie 9 (data/beta-test.json, demande de Julian du 14/12/2026).
  rangeesPlateau: 8,
  malInvocationEmpereurs: false,
  malInvocationMoitie: false,
  // Poussée bloquée (demande de Julian du 14/12/2026) : valeurs de data/lexique.json, entrée « deplacement-force ».
  degatsPoussee: {
    parCase: valeurEffet('deplacement-force', 'degats_par_case', 1),
    reductionDerriere: valeurEffet('deplacement-force', 'reduction_pion_derriere', 1),
  },
  // Cases infectées et fleuries agissent aussi au début du tour du joueur du pion, et une case infectée empêche les
  // soins (demande de Julian du 15/12/2026, onglet « Mots-clés et effets » de l'atelier).
  casesAuDebutDuTour: true,
  infectionEmpecheSoins: true,
  coutAmelioration: { 2: 2, 3: 4 },
  // Les Empereurs prennent les statistiques de la carte Empereur du deck (data/cartes/empereurs.json).
  empereur: null,
  premierJoueur: null,
  tourLibre: true,
  piocheAvantTout: true,
  // La pioche du tour se fait toute seule (demande de Julian du 14/12/2026).
  piocheAuto: true,
  actifsPionsParTour: 1,
  actifsBatimentsParTour: 1,
  rangeesPionsBatiments: 4,
  bacASable: false,
  entreeParCaseTraversee: true,
  // Cases infectées et pièges partout sur le plateau, zones de déploiement comprises (demande de Julian du 13/12/2026,
  // onglet « Mots-clés et effets » de l'atelier) ; ils en étaient exclus auparavant.
  infectionZonesDeploiement: true,
  piegesZonesDeploiement: true,
  distanceEffets: 'manhattan',
  batimentsAPortee: true,
  quetes: 'joueur',
  decksConstruits: null,
  mulligan: true,
  // 40 cartes exactement (décision de Julian du 15/12/2026) ; 60 du 13/12/2026 au 15/12/2026, de 60 à 80 auparavant.
  tailleDeck: { min: 40, max: 40 },
  exemplairesParRarete: { Commun: 3, Rare: 2, 'Épique': 1 },
  // 1 faveur de la divinité de l'Empereur au début du tour (rétablie par Julian le 15/12/2026, diviniteFaveur de
  // derive.ts) ; 0 du 13/12/2026 au 15/12/2026 (les parties créées entre-temps gardent 0 dans leurs options).
  faveurDiviniteParTour: 1,
  // Dégâts de la fatigue : data/lexique.json (onglet « Mots-clés et effets » de l'atelier).
  fatigue: valeurEffet('fatigue', 'degats', 1),
  fatigueCroissante: true,
  effetsCaseArrivee: true,
  infectionCroissante: true,
  infectionCasesLibres: true,
};

{
  const erreurs = erreursBeta(MODE_BETA, REGLES_PAR_DEFAUT);
  if (erreurs.length) throw new Error(`data/beta-test.json : ${erreurs.join(' ')}`);
}

/**
 * Les règles d'une partie : celles du jeu, puis, en mode « Beta test » (modeJeu: 'beta'), les changements de
 * data/beta-test.json, puis les options données. La partie garde le résultat : la rejouer donne les mêmes règles.
 */
export function regles(options: Partial<OptionsRegles> = {}): OptionsRegles {
  const beta = options.modeJeu === 'beta' ? MODE_BETA.regles : {};
  return { ...REGLES_PAR_DEFAUT, ...beta, ...options };
}
