// Plateau 3D (src/interface/plateau3d.ts, refait le 18/12/2026) : la table HTML est posée sur la scène par une matrice
// tirée de la caméra. Un point de la table doit tomber à l'écran exactement là où la caméra voit le point de la scène
// qui lui correspond ; la table entière doit tenir dans sa place au grossissement 1 ; la vue reste dans ses bornes.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ajustement, borner, EPAISSEUR, HAUT_JETON, matriceTable, PIVOT_JOUEUR, poserCamera, tailleTable, VUE_DEPART, ZOOM_MAX, ZOOM_MIN, type Ecran } from '../src/interface/plateau3d.ts';

const ecran: Ecran = { W: 1600, H: 900, zone: { x: 380, y: 70, l: 820, h: 620 } };

/** Où la matrice CSS envoie un point (u, v) de la table (en pixels de la page). */
function parMatrice(m: number[], u: number, v: number, b: { x: number; y: number }) {
  const x = m[0] * u + m[4] * v + m[12], y = m[1] * u + m[5] * v + m[13], w = m[3] * u + m[7] * v + m[15];
  return { x: b.x + x / w, y: b.y + y / w };
}

/** Où la caméra voit un point de la scène (en pixels de la page, la toile commençant en o). */
function parCamera(cam: THREE.PerspectiveCamera, p: THREE.Vector3, o: { x: number; y: number }) {
  const q = p.clone().project(cam);
  return { x: o.x + ((q.x + 1) / 2) * ecran.W, y: o.y + ((1 - q.y) / 2) * ecran.H };
}

describe('plateau 3D : caméra et table de la page', () => {
  for (const rangees of [8, 9]) {
    const { L, P } = tailleTable(rangees);
    for (const vue of [VUE_DEPART, { pivot: 0, zoom: 1, cx: 0, cz: 0 }, { pivot: 20, zoom: 4, cx: 1.5, cz: -2 }]) {
      it(`${rangees} rangées, bascule ${vue.pivot}°, grossissement ${vue.zoom} : la table de la page tombe sur la scène`, () => {
        const cam = new THREE.PerspectiveCamera();
        poserCamera(cam, ecran, borner(vue, L, P), L, P);
        const Lt = 1200, Ht = (Lt * P) / L, o = { x: 10, y: 20 }, b = { x: 10, y: 20 };
        const m = matriceTable(cam, ecran, o, b, Lt, L, P);
        for (const [u, v] of [[0, 0], [Lt, 0], [0, Ht], [Lt, Ht], [Lt / 3, Ht / 2], [Lt * 0.8, Ht * 0.2]]) {
          const a = parMatrice(m, u, v, b);
          const c = parCamera(cam, new THREE.Vector3((u * L) / Lt - L / 2, HAUT_JETON, (v * L) / Lt - P / 2), o);
          expect(a.x).toBeCloseTo(c.x, 3);
          expect(a.y).toBeCloseTo(c.y, 3);
        }
      });
    }

    it(`${rangees} rangées : au grossissement 1, toute la table tient juste dans sa place, de la vue du joueur à la vue de dessus`, () => {
      const cam = new THREE.PerspectiveCamera();
      for (const pivot of [0, 20, PIVOT_JOUEUR]) {
        const { d } = ajustement(cam, ecran, pivot, L, P);
        poserCamera(cam, ecran, { pivot, zoom: 1, cx: 0, cz: 0 }, L, P);
        const xs: number[] = [], ys: number[] = [];
        for (const x of [-L / 2, L / 2]) for (const z of [-P / 2, P / 2]) for (const y of [HAUT_JETON, -EPAISSEUR]) {
          const s = parCamera(cam, new THREE.Vector3(x, y, z), { x: 0, y: 0 });
          xs.push(s.x); ys.push(s.y);
        }
        const z = ecran.zone;
        expect(Math.min(...xs)).toBeGreaterThanOrEqual(z.x - 0.5);
        expect(Math.max(...xs)).toBeLessThanOrEqual(z.x + z.l + 0.5);
        expect(Math.min(...ys)).toBeGreaterThanOrEqual(z.y - 0.5);
        expect(Math.max(...ys)).toBeLessThanOrEqual(z.y + z.h + 0.5);
        // Elle la remplit dans un sens au moins (à la marge près), et y est centrée.
        const remplit = (Math.max(...xs) - Math.min(...xs)) / z.l > 0.95 || (Math.max(...ys) - Math.min(...ys)) / z.h > 0.95;
        expect(remplit).toBe(true);
        expect((Math.min(...xs) + Math.max(...xs)) / 2).toBeCloseTo(z.x + z.l / 2, 0);
        expect((Math.min(...ys) + Math.max(...ys)) / 2).toBeCloseTo(z.y + z.h / 2, 0);
        expect(d).toBeGreaterThan(5);
      }
    });
  }

  it('la vue reste dans ses bornes : bascule, grossissement, table au centre tant qu\'on ne grossit pas', () => {
    const { L, P } = tailleTable(9);
    expect(borner({ pivot: 90, zoom: 1, cx: 0, cz: 0 }, L, P).pivot).toBe(PIVOT_JOUEUR);
    expect(borner({ pivot: -10, zoom: 1, cx: 0, cz: 0 }, L, P).pivot).toBe(0);
    expect(borner({ pivot: 0, zoom: 1e6, cx: 0, cz: 0 }, L, P).zoom).toBe(ZOOM_MAX);
    expect(borner({ pivot: 0, zoom: 1e-6, cx: 0, cz: 0 }, L, P).zoom).toBe(ZOOM_MIN);
    const recentree = borner({ pivot: 0, zoom: 0.8, cx: 3, cz: -4 }, L, P);
    expect(recentree.cx).toBeCloseTo(0, 9);
    expect(recentree.cz).toBeCloseTo(0, 9);
    const loin = borner({ pivot: 0, zoom: ZOOM_MAX, cx: 100, cz: -100 }, L, P);
    expect(loin.cx).toBeLessThanOrEqual(L / 2);
    expect(loin.cz).toBeGreaterThanOrEqual(-P / 2);
    expect(loin.cx).toBeGreaterThan(L / 2 - 0.5);
  });
});
