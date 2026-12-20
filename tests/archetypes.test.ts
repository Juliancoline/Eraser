// Archétypes des pions (16/12/2026) : tirés des types, gabarit de déplacement et de portée (src/moteur/archetypes.ts).

import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ARCHETYPES, archetypeDe, archetypeDuType, ecartsArchetype, suitGabarit } from '../src/moteur/archetypes.ts';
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

  it("Engin de siège (16/12/2026) : 1 H, portée 7-9 V ; un pion à deux archétypes prend celui dont il suit le gabarit", () => {
    expect(archetypeDuType('Engin de siège')).toMatchObject({ deplacement: '1 H', portee: '7-9 V' });
    expect(archetypeDe(['Engin de siège'], { deplacement: '1 H', portee: '7-9 V' })).toBe('Engin de siège');
    const belier = { types: ['Engin de siège', 'Bélier'], deplacement: '3 V', portee: '1 V' };
    expect(archetypeDe(belier.types, belier)).toBe('Bélier');
    expect(archetypeDe(belier.types)).toBe('Engin de siège');
    expect(ecartsArchetype(belier)).toEqual(['Plusieurs archétypes : Engin de siège, Bélier.']);
  });

  it('ménage du 16/12/2026 : Archer et Cavalier retirés (Archée et Chevalier), Fixe ajouté, Araignée devenue Vermine (19/12/2026) ; chaque archétype a des pions', () => {
    expect(archetypeDuType('Archer')).toBeUndefined();
    expect(archetypeDuType('Cavalier')).toBeUndefined();
    expect(archetypeDuType('Araignée')).toBeUndefined();
    expect(archetypeDuType('Vermine')).toMatchObject({ deplacement: '4 H V', portee: '1 H V' });
    expect(archetypeDuType('Fixe')).toMatchObject({ deplacement: '0', portee: '0' });
    const pions = readdirSync('data/cartes').filter((n) => n.endsWith('.json') && n !== 'empereurs.json') // jetons compris
      .flatMap((f) => JSON.parse(readFileSync(`data/cartes/${f}`, 'utf8')) as { categorie?: string; types?: string[]; deplacement?: unknown; portee?: unknown }[])
      .filter((c) => c.categorie === 'Pion' || c.categorie === undefined);
    // Bombe n'a plus de pion depuis le 16/12/2026 au soir (Prototype n° 14 devenu Echo des abysses, Fixe) : signalé à Julian.
    for (const a of ARCHETYPES) if (a.nom !== 'Bombe') expect([a.nom, pions.some((c) => archetypeDe(c.types, c) === a.nom)]).toEqual([a.nom, true]);
  });

  it("plus d'exception de déplacement : les seuls pions hors gabarit sont ceux signalés à Julian le 16/12/2026 au soir", () => {
    // Signalés à Julian le 16/12/2026 au soir : les jetons Être du néant et Dryade (sans archétype), le Trébuchet (portée
    // 7-9 H V, l'Engin de siège tire en 7-9 V) et le Bélier (Engin de siège et Bélier). Le 16/12/2026 (quatrième report) :
    // Dalpha, Occultiste qui se déplace en 1 D (l'Occultiste en 1 H V). Cette liste ne doit que raccourcir.
    const signales = new Set(['jeton-engeance', 'jeton-dryade', 'filitus-trebuchet', 'universelles-belier-de-siege', 'khim-tay-dalpha-enfant-de-la-destruction']);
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
      for (const c of JSON.parse(readFileSync(`data/cartes/${f}`, 'utf8')) as { id: string; categorie: string; types?: string[]; archetype?: string | null; deplacement?: unknown; portee?: unknown }[]) {
        if (c.categorie !== 'Pion') continue;
        expect([c.id, c.archetype || null]).toEqual([c.id, archetypeDe(c.types, c)]);
      }
    }
  });

  it("l'atelier peut passer d'autres gabarits (onglet « Archétypes », 20/12/2026) : archétype et écarts suivent la liste donnée", () => {
    const liste = ARCHETYPES.map((a) => (a.nom === 'Mage' ? { ...a, deplacement: '2 D' } : a));
    const mage = { types: ['Humain', 'Mage'], deplacement: '1 D', portee: '4 D' };
    expect(ecartsArchetype(mage)).toEqual([]);
    expect(ecartsArchetype(mage, liste)).toEqual(['Déplacement 1 D au lieu de 2 D (Mage).']);
    expect(ecartsArchetype({ ...mage, deplacement: '2 D' }, liste)).toEqual([]);
    expect(archetypeDe(mage.types, mage, liste)).toBe('Mage');
    expect(archetypeDuType('mage', liste)?.deplacement).toBe('2 D');
    expect(suitGabarit({ deplacement: '1 h v', portee: '0' }, { deplacement: '1 H V', portee: '0 H V' })).toBe(true);
  });
});
