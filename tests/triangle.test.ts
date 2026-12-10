import { describe, expect, it } from 'vitest';
import { serieDeDuels } from '../src/simulation/duel.ts';

// Le triangle de base de CLAUDE.md : Guerrier bat Chevalier, Chevalier bat Archer, Archer bat Guerrier.
// Les duels utilisent les vraies règles du moteur et l'IA « agressive », celle qui retrouve la simulation d'origine.
const TRIANGLE = [['guerrier', 'chevalier'], ['chevalier', 'archer'], ['archer', 'guerrier']] as const;

describe('Triangle de base', () => {
  for (const deck of ['khim-tay', 'hera', 'filitus', 'renanda']) {
    for (const [gagnant, perdant] of TRIANGLE) {
      it(`${deck} : ${gagnant} bat ${perdant}`, () => {
        const bilan = serieDeDuels(`${deck}-${gagnant}`, `${deck}-${perdant}`, 60);
        expect(bilan.victoiresA / bilan.parties).toBeGreaterThanOrEqual(0.75);
        expect(bilan.victoiresA).toBeGreaterThan(bilan.victoiresB);
      });
    }
  }
});
