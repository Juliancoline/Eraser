// Mots-clés et effets spéciaux (data/lexique.json, onglet « Mots-clés et effets » de l'atelier) : le fichier doit rester
// d'accord avec le moteur (ordre du d12, types de pièges des traductions, valeurs lues).

import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { definitionPiege, EFFETS_SPECIAUX, LEXIQUE, LEXIQUE_MOTS_CLES, valeurEffet } from '../src/moteur/lexique.ts';
import { REGLES_PAR_DEFAUT } from '../src/moteur/regles.ts';
import { RAPPELS_MOTS_CLES } from '../src/interface/carte.ts';
import { REGLES_MOTS_CLES } from '../src/interface/livret.ts';
import { MOTS_CLES } from '../src/interface/dessin.ts';

const catalogue = JSON.parse(readFileSync('data/effets/catalogue.json', 'utf8')) as { mots_cles: string[] };

describe('mots-clés et effets spéciaux (data/lexique.json)', () => {
  it('les mots-clés joués suivent l\'ordre du d12 du catalogue et ont tous une icône', () => {
    expect(LEXIQUE_MOTS_CLES.map((m) => m.nom)).toEqual(catalogue.mots_cles);
    expect([...MOTS_CLES]).toEqual(catalogue.mots_cles);
  });

  it('chaque mot-clé et chaque effet a une règle et un rappel sans point final', () => {
    for (const x of [...LEXIQUE.mots_cles, ...LEXIQUE.effets]) {
      expect(x.regle.trim(), x.nom).not.toBe('');
      expect(x.rappel.trim(), x.nom).not.toBe('');
      expect(x.rappel.endsWith('.'), x.nom).toBe(false);
    }
  });

  it('le livret et les infobulles lisent le fichier', () => {
    for (const m of LEXIQUE_MOTS_CLES) {
      expect(REGLES_MOTS_CLES[m.nom]).toBe(m.regle);
      expect(RAPPELS_MOTS_CLES[m.nom]).toBe(m.rappel);
    }
  });

  it('les effets ont des ids uniques et des motifs valides', () => {
    const ids = LEXIQUE.effets.map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const x of LEXIQUE.effets) if (x.motif) expect(() => new RegExp(x.motif!, 'i')).not.toThrow();
  });

  it('chaque type de piège posé par une carte a son entrée, avec ses dégâts', () => {
    const types = new Set<string>();
    for (const f of readdirSync('data/effets').filter((n) => n !== 'catalogue.json')) {
      for (const m of readFileSync(`data/effets/${f}`, 'utf8').matchAll(/"piege":\s*"([a-z_]+)"/g)) types.add(m[1]!);
    }
    expect(types.size).toBeGreaterThan(0);
    for (const t of types) {
      expect(EFFETS_SPECIAUX.some((x) => x.id === `piege-${t}`), t).toBe(true);
      expect(definitionPiege(t).degats, t).toBeGreaterThan(0);
    }
  });

  it('le moteur lit les valeurs : case infectée, fatigue', () => {
    expect(valeurEffet('case-infectee', 'degats')).toBeGreaterThan(0);
    expect(REGLES_PAR_DEFAUT.fatigue).toBe(valeurEffet('fatigue', 'degats'));
    expect(definitionPiege('baril').infecter).toBe(true);
  });
});
