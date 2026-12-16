// Archétypes des pions (16/12/2026) : tirés des types, gabarit de déplacement et de portée (src/moteur/archetypes.ts).

import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ARCHETYPES, archetypeDe, archetypeDuType, ecartsArchetype } from '../src/moteur/archetypes.ts';
import { MODELES } from '../src/moteur/cartes.ts';

describe('Archétypes', () => {
  it("chaque représentant est une carte universelle de son archétype, qui suit exactement son gabarit", () => {
    const universelles = JSON.parse(readFileSync('data/cartes/universelles.json', 'utf8')) as { id: string; types: string[]; deplacement: unknown; portee: unknown }[];
    for (const a of ARCHETYPES.filter((x) => x.representant)) {
      const c = universelles.find((u) => u.id === a.representant);
      expect(c, a.representant!).toBeDefined();
      expect(MODELES.get(c!.id)!.deck).toBe('universelles');
      // Son gabarit est le sien (le Colosse universel n'a pas encore de types : signalé à Julian le 16/12/2026).
      expect([c!.id, ecartsArchetype({ ...c!, types: [a.nom] })]).toEqual([c!.id, []]);
    }
  });

  it("l'archétype est le type qui dit le déplacement ; les autres types (race, peuple) ne comptent pas", () => {
    expect(archetypeDe(['Humain', 'Guerrier'])).toBe('Guerrier');
    expect(archetypeDe(['Automate', 'Assassin'])).toBe('Assassin');
    expect(archetypeDe(['Humain'])).toBeNull();
    expect(archetypeDe(null)).toBeNull();
  });

  it('accents, majuscules et espaces ne comptent pas pour reconnaître un archétype, mais sont signalés', () => {
    expect(archetypeDuType('Éclaireur')?.nom).toBe('Eclaireur');
    expect(archetypeDuType('  guerrier ')?.nom).toBe('Guerrier');
    expect(ecartsArchetype({ types: ['assassin'], deplacement: 'L', portee: 'L' }))
      .toEqual(["Type « assassin » écrit autrement que l'archétype « Assassin »."]);
  });

  it('écarts au gabarit : déplacement, portée, aucun ou plusieurs archétypes', () => {
    expect(ecartsArchetype({ types: ['Humain', 'Chevalier'], deplacement: '4 H V', portee: '1 H V' }))
      .toEqual(['Déplacement 4 H V au lieu de 3 H V (Chevalier).']);
    expect(ecartsArchetype({ types: ['Humain', 'Archer'], deplacement: '1 H V', portee: '4 H V' }))
      .toEqual(['Portée 4 H V au lieu de 2-4 H V (Archer).']);
    expect(ecartsArchetype({ types: ['Humain'], deplacement: '2 H V', portee: '1 H V' })).toEqual(['Aucun archétype dans ses types.']);
    expect(ecartsArchetype({ types: ['Guerrier', 'Moine'], deplacement: '2 H V', portee: '1 H V' })[0]).toMatch(/^Plusieurs archétypes/);
  });

  it("le champ archetype des cartes de pion (data/cartes) est celui que donnent leurs types", () => {
    for (const f of readdirSync('data/cartes').filter((n) => n.endsWith('.json') && !['jetons.json', 'empereurs.json'].includes(n))) {
      for (const c of JSON.parse(readFileSync(`data/cartes/${f}`, 'utf8')) as { id: string; categorie: string; types?: string[]; archetype?: string | null }[]) {
        if (c.categorie !== 'Pion') continue;
        expect([c.id, c.archetype || null]).toEqual([c.id, archetypeDe(c.types)]);
      }
    }
  });
});
