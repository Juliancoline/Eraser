// Empereurs tirés au hasard pour l'affichage des écrans du menu (décision d'Eliot du 19/12/2026) : le menu principal en
// montre un en plein écran, coupé par la couture d'or. Les quatre portes de Jouer ont des illustrations fixes depuis le
// 21/12/2026 (ILLUSTRATIONS_PORTES), et ses tables montrent l'Empereur du deck choisi.
// Le tirage se fait parmi tous les Empereurs du jeu qui ont une illustration, possédés ou non : un nouveau joueur n'en
// possède qu'un, et le menu doit quand même varier. Rien de cela ne touche la partie : Math.random, jamais le hasard
// du moteur. L'Empereur d'un deck, celui des joueurs à l'arrivée et à la fin ne sont jamais tirés.

import { EMPEREURS } from '../moteur/cartes.ts';
import { illustrationDe } from './illustrations.ts';

/** Clé du navigateur où l'on garde le dernier Empereur du menu, pour ne jamais le reprendre deux fois de suite. */
export const CLE_EMPEREUR_MENU = 'eraser:menu-empereur';

type Alea = () => number;

/** Les Empereurs qui peuvent être tirés : tous ceux du jeu qui ont une illustration. */
export const empereursIllustres = (): string[] => EMPEREURS.filter((e) => !!illustrationDe(e.id)).map((e) => e.id);

/** Un Empereur parmi `ids`, jamais `dernier` s'il y en a un autre. null s'il n'y en a aucun. */
export function tirerEmpereurMenu(ids: readonly string[], dernier: string | null, alea: Alea = Math.random): string | null {
  if (!ids.length) return null;
  const possibles = ids.length > 1 ? ids.filter((id) => id !== dernier) : [...ids];
  return possibles[Math.min(possibles.length - 1, Math.floor(alea() * possibles.length))] ?? null;
}

/**
 * Les illustrations des quatre portes de Jouer (demande de Julian du 21/12/2026 : « remplace les quatre illustrations
 * par des fixes ») : I Rotas Qhat, II Adlmarad, III Rodrygue IV, IV Leopold De Ponce. Ce sont des cartes, pas des
 * Empereurs ; une table sans deck choisi montre celle de sa porte.
 */
export const ILLUSTRATIONS_PORTES = ['renanda-rotas-qhat', 'hera-adlmarad-la-domination', 'filitus-le-moissonneur-d-airain', 'renanda-ecureuil-mecanique'] as const;

let duMenu: string | null = null;

function lireDernier(): string | null {
  try { return localStorage.getItem(CLE_EMPEREUR_MENU); } catch { return null; }
}

/**
 * L'Empereur du menu. `nouveau` : le menu s'ouvre (on arrive d'un autre écran, d'une partie ou de la connexion), on en
 * tire un autre que le précédent et on le garde dans le navigateur ; sinon (Jouer, Règles, Options, un nouveau rendu du
 * même écran), on garde celui qui est affiché.
 */
export function empereurDuMenu(nouveau: boolean): string | null {
  if (duMenu && !nouveau) return duMenu;
  duMenu = tirerEmpereurMenu(empereursIllustres(), duMenu ?? lireDernier());
  try { if (duMenu) localStorage.setItem(CLE_EMPEREUR_MENU, duMenu); } catch { /* navigation privée : on garde le tirage pour cette visite */ }
  return duMenu;
}
