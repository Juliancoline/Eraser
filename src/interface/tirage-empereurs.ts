// Empereurs tirés au hasard pour l'affichage des écrans du menu (décision d'Eliot du 19/12/2026) : le menu principal en
// montre un en plein écran, coupé par la couture d'or ; Jouer en montre trois autres, en gris, dans ses portes II à IV.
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

/** `n` Empereurs tous différents parmi `ids`, sans celui du menu (mélange de Fisher-Yates). */
export function tirerEmpereursPortes(ids: readonly string[], menu: string | null, n = 3, alea: Alea = Math.random): string[] {
  const l = ids.filter((id) => id !== menu);
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(alea() * (i + 1)));
    [l[i], l[j]] = [l[j]!, l[i]!];
  }
  return l.slice(0, n);
}

let duMenu: string | null = null;
let portes: { menu: string | null; ids: string[] } | null = null;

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

/** Les Empereurs des portes II à IV de Jouer : trois autres que celui du menu, retirés quand il change. */
export function empereursDesPortes(): string[] {
  const menu = empereurDuMenu(false);
  if (!portes || portes.menu !== menu) portes = { menu, ids: tirerEmpereursPortes(empereursIllustres(), menu) };
  return portes.ids;
}
