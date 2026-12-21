// Empereurs tirés au hasard pour les écrans du menu (décision d'Eliot du 19/12/2026, src/interface/tirage-empereurs.ts) :
// tous les Empereurs du jeu qui ont une illustration peuvent sortir, jamais deux fois de suite le même au menu. Les
// portes de Jouer ont des illustrations fixes depuis le 21/12/2026 (Rotas Qhat, Aldmarad, Rodrygue IV, Leopold De Ponce).
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EMPEREURS, MODELES } from '../src/moteur/cartes.ts';
import { illustrationDe } from '../src/interface/illustrations.ts';
import {
  CLE_EMPEREUR_MENU, ILLUSTRATIONS_PORTES, empereurDuMenu, empereursIllustres, tirerEmpereurMenu,
} from '../src/interface/tirage-empereurs.ts';

/** Un générateur à graine (mulberry32), pour des tirages reproductibles. */
function graine(n: number): () => number {
  let a = n >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('Empereurs tirés au hasard (écrans du menu)', () => {
  it('le tirage porte sur tous les Empereurs du jeu qui ont une illustration, possédés ou non', () => {
    const ids = empereursIllustres();
    expect(ids).toEqual(EMPEREURS.filter((e) => illustrationDe(e.id)).map((e) => e.id));
    // Aujourd'hui, les quatorze Empereurs ont leur image : chacun peut sortir.
    expect(ids.length).toBe(EMPEREURS.length);
  });

  it('chaque Empereur sort, et jamais deux fois de suite le même au menu', () => {
    const ids = empereursIllustres();
    const alea = graine(7);
    const vus = new Set<string>();
    let dernier: string | null = null;
    for (let i = 0; i < 2000; i++) {
      const e = tirerEmpereurMenu(ids, dernier, alea);
      expect(e).not.toBeNull();
      expect(ids).toContain(e);
      expect(e).not.toBe(dernier);
      vus.add(e!);
      dernier = e;
    }
    expect(vus.size).toBe(ids.length);
  });

  it('un seul Empereur illustré : il revient ; aucun : rien', () => {
    expect(tirerEmpereurMenu(['seul'], 'seul')).toBe('seul');
    expect(tirerEmpereurMenu([], null)).toBeNull();
  });

  it('les quatre portes de Jouer ont leurs illustrations fixes, toutes générées', () => {
    expect(ILLUSTRATIONS_PORTES.map((id) => MODELES.get(id)?.nom.split(' ')[0])).toEqual(['Rotas', 'Aldmarad', 'Rodrygue', 'Leopold']);
    for (const id of ILLUSTRATIONS_PORTES) expect(illustrationDe(id)).toBeTruthy();
  });

  describe('dans le navigateur', () => {
    let stock: Map<string, string>;
    beforeEach(() => {
      stock = new Map();
      vi.stubGlobal('localStorage', {
        getItem: (k: string) => stock.get(k) ?? null,
        setItem: (k: string, v: string) => { stock.set(k, v); },
        removeItem: (k: string) => { stock.delete(k); },
      });
    });

    it('le menu change à chaque ouverture, garde le dernier, et le reste des écrans gardent le même', () => {
      const premier = empereurDuMenu(true);
      expect(stock.get(CLE_EMPEREUR_MENU)).toBe(premier);
      // Jouer, Règles, Options : le même Empereur.
      expect(empereurDuMenu(false)).toBe(premier);
      expect(empereurDuMenu(false)).toBe(premier);
      // Nouvelle ouverture : un autre.
      const second = empereurDuMenu(true);
      expect(second).not.toBe(premier);
      expect(stock.get(CLE_EMPEREUR_MENU)).toBe(second);
    });
  });
});
