// Collection (étape 4) : règles pures d'ajout des exemplaires et de vérification d'un deck (src/moteur/collection.ts).
// Les routes et la base sont testées dans tests/comptes.test.ts.

import { describe, expect, it } from 'vitest';

import {
  AUCUNE, ajouterCartes, ajouterExemplaire, CARTES_COLLECTION, cartesManquantes, collectionComplete, limiteExemplaires, phraseManquantes,
} from '../src/moteur/collection.ts';
import { MODELES } from '../src/moteur/cartes.ts';
import { DECKS_DEPART, deckDepart } from '../src/moteur/decks-depart.ts';

const premiere = (rarete: string) => [...MODELES.values()].find((m) => m.rarete === rarete && !m.recompense)!.id;

describe('Collection', () => {
  it('limite les exemplaires normaux à ce qu\'un deck peut contenir : 3, 2, 1', () => {
    expect(limiteExemplaires(premiere('Commun'))).toBe(3);
    expect(limiteExemplaires(premiere('Rare'))).toBe(2);
    expect(limiteExemplaires(premiere('Épique'))).toBe(1);
    expect(limiteExemplaires('inconnue')).toBe(0);
  });

  it('une commune : 3 normales, puis foil, full art, full art foil, puis plus rien (règle de Julian)', () => {
    let p = AUCUNE;
    const versions = [];
    for (let i = 0; i < 7; i++) {
      const r = ajouterExemplaire(p, 3);
      p = r.possession;
      versions.push(r.version);
    }
    expect(versions).toEqual(['normale', 'normale', 'normale', 'foil', 'full_art', 'full_art_foil', null]);
    expect(p).toEqual({ normal: 3, foil: true, fullArt: true, fullArtFoil: true });
  });

  it('une épique : la deuxième arrive en foil', () => {
    const id = premiere('Épique');
    const r = ajouterCartes({}, [id, id, id]);
    expect(r.obtenues.map((x) => x.version)).toEqual(['normale', 'foil', 'full_art']);
    expect(r.collection[id]).toEqual({ normal: 1, foil: true, fullArt: true, fullArtFoil: false });
  });

  it('ajoute un deck de départ entier, sans changer la collection d\'origine, et ignore une carte inconnue', () => {
    const dep = DECKS_DEPART[0]!;
    const avant = {};
    const r = ajouterCartes(avant, [...deckDepart(dep.id).cartes, 'inconnue']);
    expect(avant).toEqual({});
    expect(Object.keys(r.changees)).toHaveLength(dep.cartes.length);
    expect(r.obtenues.at(-1)).toEqual({ id: 'inconnue', version: null, nouvelle: false });
    expect(cartesManquantes(r.collection, deckDepart(dep.id).cartes)).toEqual([]);
  });

  it('dit les cartes qui manquent à un deck', () => {
    const dep = DECKS_DEPART[0]!;
    const c = dep.cartes[0]!;
    const manquantes = cartesManquantes({ [c.id]: { ...AUCUNE, normal: 1 } }, Array<string>(c.n).fill(c.id));
    expect(manquantes).toEqual(c.n > 1 ? [{ id: c.id, manque: c.n - 1 }] : []);
    const phrase = phraseManquantes(cartesManquantes({}, deckDepart(dep.id).cartes));
    expect(phrase).toMatch(/^Il vous manque \d+ × .+ et \d+ autres cartes\.$/);
  });

  it('la collection d\'un testeur contient toutes les cartes à leur limite, sans les cartes Récompense', () => {
    const c = collectionComplete();
    expect(Object.keys(c)).toHaveLength(CARTES_COLLECTION.length);
    expect(CARTES_COLLECTION.some((id) => MODELES.get(id)!.recompense)).toBe(false);
    for (const d of DECKS_DEPART) expect(cartesManquantes(c, deckDepart(d.id).cartes)).toEqual([]);
  });
});
