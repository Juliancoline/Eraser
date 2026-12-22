// Paquets et économie (étape 6) : règles de data/paquets.json, tirage, protection contre les doublons, versions, gains.

import { describe, expect, it } from 'vitest';

import { MODELES } from '../src/moteur/cartes.ts';
import { ajouterCartes, ajouterExemplaire, AUCUNE, collectionComplete, limiteExemplaires } from '../src/moteur/collection.ts';
import type { Collection } from '../src/moteur/collection.ts';
import {
  cartesDuPaquet, chanceCarte, ecus, erreursPaquets, gainPartie, jourDeParis, nomPaquet, REGLES_PAQUETS, tirerPaquet,
} from '../src/moteur/paquets.ts';
import type { ReglesPaquets, TypePaquet } from '../src/moteur/paquets.ts';

/** Hasard reproductible (mulberry32). */
function graine(n: number): () => number {
  let a = n >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const copie = (): ReglesPaquets => JSON.parse(JSON.stringify(REGLES_PAQUETS));
const type = (o: Partial<TypePaquet>): TypePaquet => ({
  id: 'essai', nom: 'Essai', description: '', prix: 1, cartes: 5, divinite: false, taux: { Commun: 74, Rare: 21, Épique: 5 }, derniere_carte: null, ...o,
});
const avec = (t: TypePaquet, o: Partial<ReglesPaquets> = {}): ReglesPaquets => ({ ...copie(), paquets: [t], ...o });

describe('Règles des paquets', () => {
  it('data/paquets.json est valable', () => {
    expect(erreursPaquets(REGLES_PAQUETS)).toEqual([]);
    expect(REGLES_PAQUETS.paquets.length).toBeGreaterThan(0);
  });

  it('signale les taux qui ne font pas 100 %, un paquet sans nom, une protection inconnue, un cadeau inconnu', () => {
    const r = copie();
    r.paquets[0]!.taux.Commun += 1;
    r.paquets[0]!.nom = '';
    r.protection = 'parfois' as never;
    r.cadeau_depart = [{ paquet: 'introuvable', nombre: 1 }];
    const e = erreursPaquets(r).join(' ');
    expect(e).toMatch(/101 %/);
    expect(e).toMatch(/nom requis/);
    expect(e).toMatch(/Protection/);
    expect(e).toMatch(/introuvable/);
  });

  it('nomme les écus et les paquets de divinité', () => {
    expect(ecus(1)).toBe(`1 ${REGLES_PAQUETS.monnaie.singulier}`);
    expect(ecus(30)).toBe(`30 ${REGLES_PAQUETS.monnaie.pluriel}`);
    expect(nomPaquet(type({ nom: 'Paquet de divinité', divinite: true }), 'hera')).toBe('Paquet de Héra');
    expect(nomPaquet(type({ nom: 'Paquet' }), null)).toBe('Paquet');
  });
});

describe('Cartes d\'un paquet', () => {
  it('toutes les cartes de la collection, sans Récompense ni carte offerte à tous', () => {
    const pool = cartesDuPaquet(type({}), null);
    const toutes = [...pool.Commun, ...pool.Rare, ...pool.Épique];
    expect(toutes.every((id) => !MODELES.get(id)!.recompense && !MODELES.get(id)!.offert)).toBe(true);
    expect(toutes).toContain('universelles-mercenaire');
    expect(toutes).not.toContain('empereur-temoin');
    for (const r of ['Commun', 'Rare', 'Épique'] as const) expect(pool[r].every((id) => MODELES.get(id)!.rarete === r)).toBe(true);
  });

  it('un paquet de divinité ne donne que les cartes de cette divinité', () => {
    const pool = cartesDuPaquet(type({ divinite: true }), 'filitus');
    const toutes = [...pool.Commun, ...pool.Rare, ...pool.Épique];
    expect(toutes.length).toBeGreaterThan(40);
    expect(toutes.every((id) => MODELES.get(id)!.deck === 'filitus')).toBe(true);
    expect(() => tirerPaquet(avec(type({ divinite: true })), 'essai', null, {}, graine(1))).toThrow(/divinité/);
  });
});

describe('Tirage', () => {
  it('suit les taux des raretés', () => {
    const regles = avec(type({ cartes: 10 }), { protection: 'aucune' });
    const compte = { Commun: 0, Rare: 0, Épique: 0 };
    const alea = graine(7);
    for (let i = 0; i < 2000; i++) for (const t of tirerPaquet(regles, 'essai', null, {}, alea)) compte[MODELES.get(t.id)!.rarete as 'Commun']++;
    expect(compte.Commun / 20000).toBeCloseTo(0.74, 1);
    expect(compte.Rare / 20000).toBeCloseTo(0.21, 1);
    expect(compte.Épique / 20000).toBeCloseTo(0.05, 1);
  });

  it('la dernière carte suit ses propres taux (rare garantie, épique garantie)', () => {
    const alea = graine(3);
    for (let i = 0; i < 300; i++) {
      const rare = tirerPaquet(avec(type({ derniere_carte: { Commun: 0, Rare: 85, Épique: 15 } })), 'essai', null, {}, alea);
      expect(MODELES.get(rare.at(-1)!.id)!.rarete).not.toBe('Commun');
      const epique = tirerPaquet(avec(type({ derniere_carte: { Commun: 0, Rare: 0, Épique: 100 } })), 'essai', null, {}, alea);
      expect(MODELES.get(epique.at(-1)!.id)!.rarete).toBe('Épique');
    }
  });

  it('protection : une carte qu\'on a au complet ne sort pas tant qu\'il en reste d\'autres de sa rareté', () => {
    const pool = cartesDuPaquet(type({}), null);
    // Toutes les épiques possédées sauf une : un paquet d'or donne forcément celle-là.
    const manquante = pool.Épique[5]!;
    const collection: Collection = Object.fromEntries(pool.Épique.filter((id) => id !== manquante).map((id) => [id, { ...AUCUNE, normal: 1 }]));
    const regles = avec(type({ cartes: 1, taux: { Commun: 0, Rare: 0, Épique: 100 } }), { protection: 'epiques' });
    for (let i = 0; i < 20; i++) expect(tirerPaquet(regles, 'essai', null, collection, graine(i))[0]!.id).toBe(manquante);
    // Sans protection, d'autres sortent.
    const sans = new Set(Array.from({ length: 40 }, (_, i) => tirerPaquet({ ...regles, protection: 'aucune' }, 'essai', null, collection, graine(i))[0]!.id));
    expect(sans.size).toBeGreaterThan(1);
    // Une collection complète : la protection ne bloque rien.
    expect(tirerPaquet(regles, 'essai', null, collectionComplete(), graine(1))).toHaveLength(1);
  });

  it('protection : pas deux fois la même épique dans un paquet tant qu\'il en manque', () => {
    const regles = avec(type({ cartes: 10, taux: { Commun: 0, Rare: 0, Épique: 100 } }), { protection: 'toutes' });
    for (let i = 0; i < 30; i++) {
      const ids = tirerPaquet(regles, 'essai', null, {}, graine(i)).map((t) => t.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('versions : chaque carte peut sortir en foil ou en full art, aux taux des règles', () => {
    const regles = avec(type({ cartes: 10 }), { versions: { foil: 20, full_art: 10, full_art_foil: 5 } });
    const v: Record<string, number> = {};
    const alea = graine(11);
    for (let i = 0; i < 1000; i++) for (const t of tirerPaquet(regles, 'essai', null, {}, alea)) v[t.version] = (v[t.version] ?? 0) + 1;
    expect(v.foil! / 10000).toBeCloseTo(0.2, 1);
    expect(v.full_art! / 10000).toBeCloseTo(0.1, 1);
    expect(v.full_art_foil! / 10000).toBeCloseTo(0.05, 1);
    expect(v.normale! / 10000).toBeCloseTo(0.65, 1);
  });

  it('chance qu\'une carte précise sorte d\'un paquet', () => {
    const t = type({});
    const n = cartesDuPaquet(t, null).Épique.length;
    expect(chanceCarte(t, 'Épique', n)).toBeCloseTo(1 - (1 - 0.05 / n) ** 5, 6);
    expect(chanceCarte(type({ cartes: 1, taux: { Commun: 0, Rare: 0, Épique: 100 } }), 'Épique', 4)).toBeCloseTo(0.25, 6);
  });
});

describe('Versions dans la collection', () => {
  it('une carte foil sous la limite se joue et marque la version ; au-delà, elle apporte sa version', () => {
    const id = 'universelles-mercenaire';
    const limite = limiteExemplaires(id);
    expect(ajouterExemplaire(AUCUNE, limite, 'foil')).toEqual({ possession: { ...AUCUNE, normal: 1, foil: true }, version: 'foil' });
    const plein = { ...AUCUNE, normal: limite };
    expect(ajouterExemplaire(plein, limite, 'full_art').possession).toEqual({ ...plein, fullArt: true });
    expect(ajouterExemplaire({ ...plein, fullArt: true }, limite, 'full_art').version).toBe('foil');
    const r = ajouterCartes({}, [{ id, version: 'foil' }, id]);
    expect(r.obtenues).toEqual([{ id, version: 'foil', nouvelle: true }, { id, version: 'normale', nouvelle: false }]);
  });
});

describe('Gains', () => {
  const g = REGLES_PAQUETS.gains;
  it('victoire, première victoire du jour, défaite, nulle', () => {
    const o = { partiesDuJour: 0, victoiresDuJour: 0, tours: g.tours_minimum };
    expect(gainPartie(REGLES_PAQUETS, 'victoire', o).montant).toBe(g.victoire + g.premiere_victoire_du_jour);
    expect(gainPartie(REGLES_PAQUETS, 'victoire', { ...o, victoiresDuJour: 1 }).montant).toBe(g.victoire);
    expect(gainPartie(REGLES_PAQUETS, 'defaite', o).montant).toBe(g.defaite);
    expect(gainPartie(REGLES_PAQUETS, 'nulle', o).montant).toBe(g.nulle);
  });
  it('rien pour une partie trop courte ou au-delà de la limite du jour', () => {
    expect(gainPartie(REGLES_PAQUETS, 'victoire', { partiesDuJour: 0, victoiresDuJour: 0, tours: g.tours_minimum - 1 }).montant).toBe(0);
    expect(gainPartie(REGLES_PAQUETS, 'victoire', { partiesDuJour: g.parties_par_jour, victoiresDuJour: 0, tours: 99 }).montant).toBe(0);
  });
  it('rien entre deux comptes du même appareil, ni au-delà de la limite contre un même adversaire', () => {
    const o = { partiesDuJour: 0, victoiresDuJour: 0, tours: 99 };
    const meme = gainPartie(REGLES_PAQUETS, 'victoire', { ...o, memeAppareil: true });
    expect(meme.montant).toBe(0);
    expect(meme.detail[0]!.raison).toMatch(/même appareil/);
    expect(gainPartie({ ...REGLES_PAQUETS, gains: { ...g, jours_meme_appareil: 0 } }, 'victoire', { ...o, memeAppareil: true }).montant).toBeGreaterThan(0);
    expect(gainPartie(REGLES_PAQUETS, 'defaite', { ...o, contreAdversaire: g.parties_par_adversaire_par_jour - 1 }).montant).toBe(g.defaite);
    const borne = gainPartie(REGLES_PAQUETS, 'victoire', { ...o, contreAdversaire: g.parties_par_adversaire_par_jour });
    expect(borne.montant).toBe(0);
    expect(borne.detail[0]!.raison).toMatch(/même adversaire/);
  });
  it('le jour se compte à l\'heure de Paris', () => {
    expect(jourDeParis(new Date('2026-12-13T23:30:00Z'))).toBe('2026-12-14');
    expect(jourDeParis(new Date('2026-12-13T22:30:00Z'))).toBe('2026-12-13');
  });
});
