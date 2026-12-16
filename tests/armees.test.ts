import { describe, expect, it } from 'vitest';
import { MODELES } from '../src/moteur/cartes.ts';
import { bataille, erreurArmee, serieDeBatailles } from '../src/simulation/armees.ts';

// Batailles entre petites armées (étape 5) : elles passent par le vrai moteur (appliquer), avec une IA identique
// pour les deux camps.
const TRIANGLE = ['filitus-chevalier', 'filitus-guerrier', 'filitus-archer'];
const trois = (id: string) => [id, id, id];
// Les représentants universels du triangle, sans effet (16/12/2026) : avec les cartes de Filitus du 16/12/2026 (Guerrier
// à Bouclier, Chevalier qui laisse un jeton Arbre), le miroir du triangle de Filitus finit sans vainqueur au bout de 50 tours.
const UNIVERSELS = ['universelles-chevalier', 'universelles-mercenaire', 'universelles-archer'];

describe('Batailles entre petites armées', () => {
  it('une bataille se termine, avec un résultat cohérent', () => {
    for (const graine of [1, 2, 3]) {
      const r = bataille(TRIANGLE, TRIANGLE, { graine });
      expect(r.tours).toBeGreaterThan(0);
      expect(r.tours).toBeLessThanOrEqual(50);
      if (r.vainqueur === 0) expect(r.survivants).toEqual([expect.any(Number), 0]);
      if (r.vainqueur === 1) expect(r.survivants[0]).toBe(0);
      if (r.vainqueur !== null) expect(r.survivants[r.vainqueur]).toBeGreaterThan(0);
    }
  });

  it('nulle après le nombre maximum de tours', () => {
    const r = bataille(TRIANGLE, TRIANGLE, { graine: 1, toursMax: 1 });
    expect(r.vainqueur).toBeNull();
    expect(r.tours).toBe(1);
    expect(r.survivants[0]).toBeGreaterThan(0);
    expect(r.survivants[1]).toBeGreaterThan(0);
  });

  it('même graine, même bataille ; des graines différentes donnent des batailles différentes', () => {
    const armeeB = ['hera-guerrier', 'hera-archer', 'khim-tay-chevalier'];
    expect(bataille(TRIANGLE, armeeB, { graine: 7, premier: 1 })).toEqual(bataille(TRIANGLE, armeeB, { graine: 7, premier: 1 }));
    expect(serieDeBatailles(TRIANGLE, armeeB, 10, 3)).toEqual(serieDeBatailles(TRIANGLE, armeeB, 10, 3));
    const resultats = new Set([1, 2, 3, 4, 5, 6].map((graine) => JSON.stringify(bataille(TRIANGLE, armeeB, { graine }))));
    expect(resultats.size).toBeGreaterThan(1);
  });

  it('l\'armée miroir est équilibrée', () => {
    const bilan = serieDeBatailles(UNIVERSELS, UNIVERSELS, 60);
    expect(bilan.victoiresA + bilan.victoiresB + bilan.nuls).toBe(60);
    expect(bilan.victoiresA / bilan.parties).toBeGreaterThanOrEqual(0.35);
    expect(bilan.victoiresA / bilan.parties).toBeLessThanOrEqual(0.65);
    expect(bilan.victoiresB / bilan.parties).toBeGreaterThanOrEqual(0.35);
    expect(bilan.toursMoyens).toBeGreaterThan(0);
  });

  it('une armée nettement supérieure gagne presque toujours', () => {
    const bilan = serieDeBatailles(['universelles-chevalier', 'universelles-chevalier', 'universelles-mercenaire', 'universelles-mercenaire'], ['universelles-chevalier', 'universelles-mercenaire'], 40);
    expect(bilan.victoiresA / bilan.parties).toBeGreaterThanOrEqual(0.9);
  });

  it('le triangle de base se retrouve entre armées de trois pions', () => {
    const r = (a: string, b: string) => serieDeBatailles(trois(`filitus-${a}`), trois(`filitus-${b}`), 30);
    for (const [gagnant, perdant] of [['guerrier', 'chevalier'], ['chevalier', 'archer']]) {
      const bilan = r(gagnant, perdant);
      expect(bilan.victoiresA / bilan.parties, `${gagnant} contre ${perdant}`).toBeGreaterThanOrEqual(0.7);
    }
    // Le Guerrier de Filitus a Bouclier (16/12/2026 ; Blindé auparavant) : les Archers ne le battent pas.
    const archers = r('archer', 'guerrier');
    expect(archers.victoiresA / archers.parties, 'archer contre guerrier').toBeLessThanOrEqual(0.4);
  });

  it('refuse une armée vide, trop grande, ou qui contient autre chose qu\'un pion', () => {
    const sort = [...MODELES.values()].find((m) => m.categorie === 'Sort')!.id;
    expect(erreurArmee([])).toMatch(/au moins un pion/);
    expect(erreurArmee(Array(9).fill('filitus-archer'))).toMatch(/au plus 8/);
    expect(erreurArmee(['filitus-inconnu'])).toMatch(/ni une carte ni un jeton/);
    expect(erreurArmee([sort])).toMatch(/n'est pas un pion/);
    expect(erreurArmee(TRIANGLE)).toBeNull();
    expect(() => bataille([sort], TRIANGLE)).toThrow(/n'est pas un pion/);
  });

  it('accepte les jetons et les mots-clés (Double attaque, Explosif, Riposte, Rayon X) sans erreur du moteur', () => {
    const avecMotCle = (mot: string) => [...MODELES.values()].find((m) => m.categorie === 'Pion' && m.motsCles.includes(mot as never))?.id;
    const armee = ['Double attaque', 'Explosif', 'Riposte', 'Rayon X', 'Rapide'].map(avecMotCle).filter((id): id is string => !!id);
    expect(armee.length).toBeGreaterThanOrEqual(3);
    for (const graine of [1, 2]) {
      const r = bataille(armee, ['jeton-goule', ...TRIANGLE], { graine });
      expect([0, 1, null]).toContain(r.vainqueur);
    }
  });
});
