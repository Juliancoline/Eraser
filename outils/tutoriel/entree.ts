// Tutoriel, première version (21/12/2026, demande de Julian : « Sur un artefact spécial, travaille sur une première
// version du tuto […] On le validera avant de le mettre sur le jeu ») : le vrai client du jeu, sans serveur ni compte,
// qui s'ouvre sur la partie du tutoriel (src/interface/tutoriel/). Quitter le tutoriel ramène au menu, où un bouton le
// relance.

import './faux-serveur.ts';
import { remplacerDemarrage } from '../../src/interface/main.ts';
import { lancerTutoriel } from '../../src/interface/tutoriel/guide.ts';

remplacerDemarrage(lancerTutoriel);
