// Maquette (espace d'essai) : la scène de départ, une partie « Jouer seul » préparée avec le vrai moteur.
// Deux decks de départ, les Empereurs placés, les mains gardées, puis des pions et des bâtiments posés par le bac à
// sable de part et d'autre du milieu du plateau, et deux tours passés pour qu'ils puissent tous agir. Une action que
// le moteur refuse (carte renommée ou retirée) est simplement sautée : la scène suit le jeu.

import { appliquer, creerPartie, joueurAttendu } from '../../src/moteur/partie.ts';
import { deckDepart } from '../../src/moteur/decks-depart.ts';
import type { Action, Case, Etat, IdJoueur, OptionsRegles } from '../../src/moteur/types.ts';

export interface Scene { graine: number; options: Partial<OptionsRegles>; actions: Action[] }

/** Les pions posés par chaque joueur (modèle, case absolue ; le joueur du bas joue de y = 0 à 3). */
const PIONS: Array<[IdJoueur, string, number, number]> = [
  [0, 'universelles-chevalier', 1, 3],
  [0, 'universelles-mercenaire', 3, 3],
  [0, 'universelles-moine-2', 5, 3],
  [0, 'universelles-colosse', 4, 2],
  [0, 'universelles-archer', 2, 2],
  [0, 'universelles-tireur-d-elite', 6, 2],
  [0, 'universelles-canon', 7, 1],
  [0, 'jeton-arbre-gardien', 0, 2],
  [1, 'jeton-araignee', 1, 5],
  [1, 'jeton-araignee', 2, 5],
  [1, 'jeton-goule', 3, 5],
  [1, 'universelles-eclaireur', 6, 5],
  [1, 'universelles-assassin', 4, 6],
  [1, 'universelles-mage', 5, 6],
  [1, 'jeton-engeance', 2, 6],
  [1, 'jeton-muraille', 0, 6],
];
const BATIMENTS: Array<[IdJoueur, string, number]> = [
  [0, 'universelles-caserne', 1],
  [0, 'universelles-fortesse', 4],
  [1, 'universelles-marche-aux-armes', 2],
  [1, 'hera-cuves-de-sang', 5],
];

export function sceneDeDepart(graine = 20261219): Scene {
  const options: Partial<OptionsRegles> = {
    bacASable: true,
    decksConstruits: [
      { ...deckDepart('depart-filitus-humains'), ref: 'depart:depart-filitus-humains' },
      { ...deckDepart('depart-hera-khim-tay'), ref: 'depart:depart-hera-khim-tay' },
    ],
  };
  let e: Etat = creerPartie({ graine, options });
  const faites: Action[] = [];
  const tenter = (a: Action): void => {
    try {
      e = appliquer(e, a).etat;
      faites.push(a);
    } catch { /* refusée : sautée */ }
  };
  const h = (e.options.rangeesPlateau ?? 9) as number;
  const emp: Record<IdJoueur, [Case, Case]> = { 0: [{ x: 2, y: 0 }, { x: 5, y: 0 }], 1: [{ x: 5, y: h - 1 }, { x: 2, y: h - 1 }] };
  // Placement puis mulligan, dans l'ordre où le moteur attend les joueurs.
  for (let i = 0; i < 6 && e.phase === 'placement'; i++) {
    const j = joueurAttendu(e);
    tenter({ type: 'placer_empereurs', joueur: j, vrai: emp[j][0], faux: emp[j][1] });
  }
  for (let i = 0; i < 6 && e.phase === 'pioche_depart'; i++) tenter({ type: 'mulligan', joueur: joueurAttendu(e), cartes: [] });
  const joueur = joueurAttendu(e);
  const bac = (ordre: Extract<Action, { type: 'bac_a_sable' }>['ordre']) => tenter({ type: 'bac_a_sable', joueur, ordre });
  for (const [pour, modele, x, y] of PIONS) bac({ op: 'poser', modele, pour, case: { x, y: pour === 0 ? y : y + h - 9 } });
  for (const [pour, modele, colonne] of BATIMENTS) bac({ op: 'poser', modele, pour, colonne });
  for (const pour of [0, 1] as IdJoueur[]) bac({ op: 'ressources', pour, dollars: 30, faveurs: { khim_tay: 20, hera: 20, filitus: 20, renanda: 20 } });
  // Des tours passés jusqu'au deuxième tour du joueur du bas : les pions posés n'ont plus le mal de l'invocation.
  for (let i = 0; i < 4 && (e.tour < 3 || joueurAttendu(e) !== 0); i++) tenter({ type: 'passer', joueur: joueurAttendu(e) });
  return { graine, options, actions: faites };
}
