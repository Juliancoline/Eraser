// Qualité du plateau 3D (29/12/2026, src/interface/qualite3d.ts) : finesse, régulateur, niveau gardé.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { finesse, garderNiveau, niveauDe, niveauGarde, NIVEAUX, Regulateur, sansCarteGraphique } from '../src/interface/qualite3d.ts';

/** Fait passer `n` images de `dt` ms ; rend le nombre de changements de niveau. */
const passer = (r: Regulateur, n: number, dt: () => number) => { let c = 0; for (let i = 0; i < n; i++) if (r.image(dt())) c++; return c; };

describe('Qualité du plateau 3D', () => {
  it('la finesse suit l\'écran, sans dépasser le nombre de pixels du niveau', () => {
    expect(finesse(NIVEAUX[0]!, 1, 1000, 800)).toBe(1);
    expect(finesse(NIVEAUX[0]!, 3, 800, 800)).toBe(1.5);
    for (const n of NIVEAUX) expect((finesse(n, 2, 3840, 2160) ** 2) * 3840 * 2160).toBeLessThanOrEqual(n.pixels * 1.0001);
    expect(niveauDe('auto')).toBeNull();
    expect(NIVEAUX[niveauDe('basse')!]!.part).toBeLessThan(NIVEAUX[niveauDe('haute')!]!.part);
  });

  it('une machine qui suit garde la meilleure qualité, même avec quelques à-coups', () => {
    const r = new Regulateur();
    let i = 0;
    expect(passer(r, 2000, () => (++i % 12 === 0 ? 120 : 16.7))).toBe(0);
    expect(r.niveau).toBe(0);
  });

  it('une machine trop lente descend jusqu\'à ce que ce soit fluide, et y reste', () => {
    const r = new Regulateur();
    const temps = [70, 40, 17, 12];
    passer(r, 2000, () => temps[r.niveau]!);
    expect(r.niveau).toBe(2);
  });

  it('si la lenteur ne vient pas de la scène, il lui rend une finesse correcte et n\'y touche plus', () => {
    const r = new Regulateur();
    passer(r, 3000, () => 33.3);
    expect(r.niveau).toBe(1);
    expect(r.fini).toBe(true);
    expect(passer(r, 500, () => 200)).toBe(0);
  });

  it('une page cachée ne compte pas', () => {
    const r = new Regulateur();
    let i = 0;
    expect(passer(r, 600, () => (++i % 20 === 0 ? 5000 : 40))).toBe(0);
  });

  it('reconnaît un navigateur sans carte graphique', () => {
    expect(sansCarteGraphique('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)')).toBe(true);
    expect(sansCarteGraphique('ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11)')).toBe(true);
    expect(sansCarteGraphique('ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11)')).toBe(false);
    expect(sansCarteGraphique('')).toBe(false);
  });

  describe('niveau gardé dans le navigateur', () => {
    const garde = new Map<string, string>();
    beforeEach(() => { garde.clear(); (globalThis as { localStorage?: unknown }).localStorage = { getItem: (c: string) => garde.get(c) ?? null, setItem: (c: string, v: string) => { garde.set(c, v); } }; });
    afterEach(() => { delete (globalThis as { localStorage?: unknown }).localStorage; });
    it('repris à la partie suivante, puis un de mieux au bout de quelques jours', () => {
      const jour = Math.floor(Date.now() / 864e5);
      expect(niveauGarde()).toBe(0);
      garderNiveau(2);
      expect(niveauGarde(jour + 1)).toBe(2);
      expect(niveauGarde(jour + 10)).toBe(1);
      garde.set('eraser:niveau3d', 'n\'importe quoi');
      expect(niveauGarde()).toBe(0);
    });
  });
});
