// Consignes des images des cartes (data/images-cartes.json, onglet « Images » de l'atelier) : elles sont valides, et la
// description d'un type est retrouvée quelle que soit son écriture dans les cartes (accents, espaces, apostrophes).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { erreursImages, formeType, typesDecrits, type ConsignesImages } from '../outils/atelier/images.ts';

const consignes = JSON.parse(readFileSync(new URL('../data/images-cartes.json', import.meta.url), 'utf8')) as ConsignesImages;

describe('Consignes des images', () => {
  it('sont valides', () => {
    expect(erreursImages(consignes)).toEqual([]);
  });

  it('décrivent les peuples propres au jeu', () => {
    for (const t of ['Naä Dry', "Zal'Dry", 'Nash Mur', "Huvry'Or", "Nim'Or"]) expect(consignes.types[t]?.trim(), t).toBeTruthy();
  });

  it('retrouvent un type écrit autrement', () => {
    expect(formeType("Zal' Dry")).toBe(formeType("Zal'Dry"));
    expect(formeType("Nash'Mur")).toBe(formeType('Nash Mur'));
    expect(formeType('naa dry')).toBe(formeType('Naä Dry'));
    const d = typesDecrits(["Zal' Dry", 'Guerrier', "Zal'Dry", 'Inconnu'], consignes);
    expect(d.map((x) => x.nom)).toEqual(["Zal'Dry"]);
    expect(d[0].texte).toBe(consignes.types["Zal'Dry"]);
  });

  it('ignorent un type laissé vide', () => {
    expect(typesDecrits(['Humain'], { ...consignes, types: { Humain: '  ' } })).toEqual([]);
  });
});
