// Effets 3D en partie (21/12/2026). Demande de Julian, après les essais de la maquette : « tentons une intégration dans
// le jeu sur la base de ces modèles ». Sur le plateau 3D du jeu (plateau3d.ts, point d'extension `etendre`) :
// - les effets des mots-clés (effets3d.ts) : chaque pion montre en 3D, en continu, les mots-clés que le moteur lui donne,
//   et sa face est dessinée dans la scène (faces3d.ts) pour que les effets passent devant et derrière lui ;
// - les gestes des attaques (attaques3d.ts) : un pion qui attaque fait le geste de son archétype, au palier des dégâts
//   infligés (1 à 3, 4 à 6, 7 et plus), à la place de l'élan du jeu ; les dégâts s'écrivent au moment du coup.
// Chargé avec le plateau 3D, seulement si l'option « Effets 3D » est allumée (options.ts). Coupée, ou en 2D, le jeu
// garde ses jetons de la page et l'élan de ses attaques.

import type * as THREE from 'three';
import { gesteAttaque } from './animations.ts';
import * as atq from './attaques3d.ts';
import * as fx from './effets3d.ts';
import type * as P3d from './plateau3d.ts';
import { dessinerLueurs, retirerLueurs } from './textures3d.ts';

let actif = false;
let scene: THREE.Scene | null = null;
/** Un exemplaire de chaque effet, gardé pour que ses programmes restent prêts. */
let modele: THREE.Group | null = null;
/** Les gestes jouent aux attaques de la partie (la maquette peut les couper, pour comparer). */
export const reglage = { gestes: true };

/** Allume ou coupe les effets 3D sur le plateau 3D chargé. `fige` : sans mouvement (option « Animations » coupée). */
export function activer(p3d: typeof P3d, oui: boolean, fige = false): void {
  fx.figer(fige || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches));
  if (oui === actif) return;
  actif = oui;
  if (oui) {
    // Redessinée à chaque image pendant un geste ou une apparition, sinon au rythme des feux (plateau3d.ts).
    // Les ombres ne suivent que les gestes : les chaînes, l'étendard ou le balancement d'un pion qui vole les faisaient
    // recalculer sans arrêt, pour un frémissement qu'on ne voit pas (29/12/2026).
    scene = p3d.etendre((s, dt, jetons) => {
      fx.image(s, dt, jetons);
      atq.image(dt, jetons);
      scene!.updateMatrixWorld();
      dessinerLueurs(scene!);
      return atq.enMouvement();
    },
      () => fx.enMouvement() || atq.enMouvement());
    atq.brancher(scene, p3d.lueursDesCoups);
    if (!modele) void p3d.preparer(modele = fx.echantillon());
    gesteAttaque.duree = (de, cible) => (reglage.gestes ? atq.dureeCoup(de, cible) : null);
    gesteAttaque.jouer = (de, cible, lent) => { atq.jouer(de, cible, { k: lent }); };
  } else {
    p3d.etendre(null);
    delete gesteAttaque.duree;
    delete gesteAttaque.jouer;
    fx.rendreDessins();
    retirerLueurs();
  }
}

/** La scène des effets (captures de vérification de la maquette). */
export const sceneEffets = (): THREE.Scene | null => scene;
