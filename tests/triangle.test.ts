import { describe, expect, it } from 'vitest';
import { serieDeDuels } from '../src/simulation/duel.ts';

// Le triangle de base de CLAUDE.md : Guerrier bat Chevalier, Chevalier bat Archer, Archer bat Guerrier.
// Les duels utilisent les vraies règles du moteur et l'IA « agressive », celle qui retrouve la simulation d'origine.
const TRIANGLE = [['guerrier', 'chevalier'], ['chevalier', 'archer'], ['archer', 'guerrier']] as const;

// Depuis les modifications de Julian du 12/12/2026, le Guerrier de Filitus est Blindé : l'Archer (2 ATK) ne lui inflige
// plus qu'un dégât par attaque et ne le bat plus. Le triangle de Filitus est donc ouvert de ce côté (signalé à Julian).
const ROMPUS = new Set(['filitus : archer bat guerrier']);

describe('Triangle de base', () => {
  for (const deck of ['khim-tay', 'hera', 'filitus', 'renanda']) {
    for (const [gagnant, perdant] of TRIANGLE) {
      if (ROMPUS.has(`${deck} : ${gagnant} bat ${perdant}`)) {
        it(`${deck} : ${gagnant} ne bat plus ${perdant} (Guerrier Blindé)`, () => {
          const bilan = serieDeDuels(`${deck}-${gagnant}`, `${deck}-${perdant}`, 60);
          expect(bilan.victoiresA / bilan.parties).toBeLessThanOrEqual(0.25);
        });
        continue;
      }
      it(`${deck} : ${gagnant} bat ${perdant}`, () => {
        const bilan = serieDeDuels(`${deck}-${gagnant}`, `${deck}-${perdant}`, 60);
        expect(bilan.victoiresA / bilan.parties).toBeGreaterThanOrEqual(0.75);
        expect(bilan.victoiresA).toBeGreaterThan(bilan.victoiresB);
      });
    }
  }
});
