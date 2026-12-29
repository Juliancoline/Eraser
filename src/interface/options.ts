// Réglages du joueur, gardés dans le navigateur : son, confirmation de fin de tour, aides au survol, vitesse des
// animations. (La taille des cartes lues est dans zoom.ts.)

import type { Qualite3d } from './qualite3d.ts';

export interface Reglages {
  /** Bruitages synthétisés (mort d'un pion). */
  son: boolean;
  /** Volume de la musique (musique.ts) : 0 la coupe, 1 au plus fort. */
  musique: number;
  /** Demander confirmation avant de finir le tour s'il reste des actions possibles. */
  confirmerFinTour: boolean;
  /** Au survol d'un pion : cases où il peut aller, cases à sa portée, prévision des dégâts. */
  aidesSurvol: boolean;
  /** Multiplicateur de la durée des animations : 0 les coupe, 0.6 rapide, 1 normale, 1.5 lente. */
  vitesseAnimations: number;
  /** Grand plateau : le plateau entier prend la hauteur de l'écran, la main se replie (main.ts). */
  plateauAgrandi: boolean;
  /** Plateau en 3D (plateau3d.ts) ; coupé, ou sans WebGL, le plateau 2D (charte de décembre 2026, étape 5). */
  plateau3d: boolean;
  /** Effets 3D sur le plateau 3D : mots-clés autour des pions, gestes des attaques (effets-partie.ts, 21/12/2026). */
  effets3d: boolean;
  /** Finesse du plateau 3D : « auto » suit la machine (qualite3d.ts, 29/12/2026). */
  qualite3d: Qualite3d;
}

const CLE = 'eraser:reglages';
const DEFAUT: Reglages = { son: true, musique: 0.5, confirmerFinTour: false, aidesSurvol: true, vitesseAnimations: 1, plateauAgrandi: false, plateau3d: true, effets3d: true, qualite3d: 'auto' };

function lire(): Reglages {
  try {
    const d = JSON.parse(localStorage.getItem(CLE) ?? 'null') as Partial<Reglages> | null;
    // Ancien réglage du son (avant l'écran des options).
    const son = d?.son ?? localStorage.getItem('eraser:son') !== 'non';
    return { ...DEFAUT, ...(d ?? {}), son };
  } catch {
    return { ...DEFAUT };
  }
}

let actuels = typeof localStorage === 'undefined' ? { ...DEFAUT } : lire();

export const reglages = (): Readonly<Reglages> => actuels;

export function regler<K extends keyof Reglages>(cle: K, valeur: Reglages[K]): void {
  actuels = { ...actuels, [cle]: valeur };
  try { localStorage.setItem(CLE, JSON.stringify(actuels)); } catch { /* navigation privée : le réglage vaut pour cette visite */ }
  // Ce qui suit un réglage sans attendre le rendu suivant (le plateau 3D, main.ts) l'écoute.
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('eraser:reglage', { detail: cle }));
  if (cle === 'vitesseAnimations') marquerAnimations();
}

/** Classe sans-animations de <html> quand l'option « Animations » les coupe : les écrans du menu passent à leur état final (menu.css). */
export function marquerAnimations(): void {
  if (typeof document !== 'undefined') document.documentElement.classList.toggle('sans-animations', actuels.vitesseAnimations === 0);
}

/** Les animations des écrans hors du plateau peuvent jouer : ni l'option « Animations » ni le système ne les coupent. */
export const animationsPermises = (): boolean => actuels.vitesseAnimations > 0
  && !(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);

/** Volumes de la musique proposés dans l'écran des options. */
export const VOLUMES: { valeur: number; libelle: string }[] = [
  { valeur: 0, libelle: 'Coupée' }, { valeur: 0.25, libelle: 'Douce' }, { valeur: 0.5, libelle: 'Normale' }, { valeur: 0.85, libelle: 'Forte' },
];

/** Qualités du plateau 3D proposées dans l'écran des options. */
export const QUALITES: { valeur: Qualite3d; libelle: string }[] = [
  { valeur: 'auto', libelle: 'Auto' }, { valeur: 'haute', libelle: 'Haute' }, { valeur: 'moyenne', libelle: 'Moyenne' }, { valeur: 'basse', libelle: 'Basse' },
];

/** Vitesses proposées dans l'écran des options. */
export const VITESSES: { valeur: number; libelle: string }[] = [
  { valeur: 0, libelle: 'Coupées' }, { valeur: 0.6, libelle: 'Rapides' }, { valeur: 1, libelle: 'Normales' }, { valeur: 1.5, libelle: 'Lentes' },
];
