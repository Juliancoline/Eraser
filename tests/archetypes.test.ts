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
      expect([c!.id, archetypeDe(c!.types)]).toEqual([c!.id, a.nom]);
      expect([c!.id, ecartsArchetype(c!)]).toEqual([c!.id, []]);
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
    expect(ecartsArchetype({ types: ['Humain', 'Archée'], deplacement: '1 H V', portee: '4 H V' }))
      .toEqual(['Portée 4 H V au lieu de 2-4 H V (Archée).']);
    expect(ecartsArchetype({ types: ['Humain'], deplacement: '2 H V', portee: '1 H V' })).toEqual(['Aucun archétype dans ses types.']);
    expect(ecartsArchetype({ types: ['Guerrier', 'Moine'], deplacement: '2 H V', portee: '1 H V' })[0]).toMatch(/^Plusieurs archétypes/);
  });

  it('ménage du 16/12/2026 : Archer et Cavalier retirés (Archée et Chevalier), Araignée et Fixe ajoutés ; chaque archétype a des pions', () => {
    expect(archetypeDuType('Archer')).toBeUndefined();
    expect(archetypeDuType('Cavalier')).toBeUndefined();
    expect(archetypeDuType('Araignée')).toMatchObject({ deplacement: '3 H V D', portee: '1 H V' });
    expect(archetypeDuType('Fixe')).toMatchObject({ deplacement: '0', portee: '0' });
    const pions = [...MODELES.values()].filter((m) => m.categorie === 'Pion'); // jetons compris
    for (const a of ARCHETYPES) expect([a.nom, pions.some((m) => archetypeDe(m.types) === a.nom)]).toEqual([a.nom, true]);
  });

  it("plus d'exception de déplacement : les seuls pions hors gabarit sont ceux signalés à Julian le 16/12/2026", () => {
    // Types en minuscules (« fixe », « tour »), pions sans archétype et Le Sinathesïa (Chevalier sans portée) : Julian les
    // corrige dans l'atelier. Cette liste ne doit que raccourcir.
    const signales = new Set(['filitus-baliste', 'renanda-archiviste-chrono', 'renanda-tour-a-vapeur', 'universelles-avant-poste',
      'jeton-engeance', 'jeton-dryade', 'renanda-ferrailleur', 'universelles-catapulte', 'filitus-trebuchet', 'filitus-reliquaire-vivant']);
    const hors: string[] = [];
    for (const f of readdirSync('data/cartes').filter((n) => n.endsWith('.json') && n !== 'empereurs.json')) {
      for (const c of JSON.parse(readFileSync(`data/cartes/${f}`, 'utf8')) as { id: string; categorie?: string; types?: string[] }[]) {
        if (f !== 'jetons.json' && c.categorie !== 'Pion') continue;
        if (ecartsArchetype(c).length && !signales.has(c.id)) hors.push(`${c.id} : ${ecartsArchetype(c).join(' ')}`);
      }
    }
    expect(hors).toEqual([]);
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
