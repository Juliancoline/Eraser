// Options de règles. Les valeurs par défaut sont les règles de CLAUDE.md et les décisions de l'étape 1 ;
// chaque partie peut les changer à sa création, pour tester une autre interprétation.

import type { OptionsRegles } from './types.ts';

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
  tailleMainMax: 10,
  cartesRegardees: 3,
  rangeesDeploiement: 2,
  coutAmelioration: { 2: 2, 3: 4 },
  empereur: { atk: 1, pv: 5, deplacement: '1 H V D', portee: '1 H V D' },
  premierJoueur: null,
  tourLibre: true,
  bacASable: false,
  entreeParCaseTraversee: true,
  distanceEffets: 'manhattan',
};

export function regles(options: Partial<OptionsRegles> = {}): OptionsRegles {
  return { ...REGLES_PAR_DEFAUT, ...options };
}
