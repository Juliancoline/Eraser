// Étape 5 : ordres du bac à sable (moteur), annulation en ligne (serveur), survol des zones (géométrie).

import { describe, expect, it } from 'vitest';
import { appliquer, rejouer } from '../src/moteur/partie.ts';
import { casesPortee } from '../src/moteur/geometrie.ts';
import { evenementsPour } from '../src/moteur/vue.ts';
import { Parties } from '../src/serveur/parties.ts';
import type { Message } from '../src/serveur/parties.ts';
import type { Action, Etat, OrdreBacASable } from '../src/moteur/types.ts';
import { jouer, partieLancee, pion, poser, positionVide } from './aide.ts';
import { TEMOIN } from './aide.ts';
import { lireMouvement } from '../src/moteur/notation.ts';
import { recalculer } from '../src/moteur/derive.ts';

const bac = (joueur: 0 | 1, ordre: OrdreBacASable): Action => ({ type: 'bac_a_sable', joueur, ordre });

describe('Bac à sable : ordres du moteur', () => {
  it("est refusé si la partie n'a pas été créée avec l'option", () => {
    const e = partieLancee();
    expect(() => appliquer(e, bac(0, { op: 'ressources', pour: 0, dollars: 5 }))).toThrow(/bac à sable/);
  });

  it('donne et retire des ressources, sans descendre sous 0', () => {
    let e = partieLancee(1, { bacASable: true });
    const avant = e.joueurs[1].dollars;
    e = jouer(e, bac(0, { op: 'ressources', pour: 1, dollars: 4, faveurs: { hera: 3, filitus: 2 } }));
    expect(e.joueurs[1].dollars).toBe(avant + 4);
    expect(e.joueurs[1].faveurs.hera).toBe(3);
    e = jouer(e, bac(0, { op: 'ressources', pour: 1, faveurs: { hera: -10 } }));
    expect(e.joueurs[1].faveurs.hera).toBe(0);
  });

  it("fonctionne hors de son tour, mais pas pendant un choix en attente", () => {
    const e = partieLancee(1, { bacASable: true });
    expect(e.joueurActif).toBe(0);
    const r = appliquer(e, bac(1, { op: 'main', modele: 'filitus-benediction', pour: 1 }));
    expect(r.etat.joueurs[1].main.at(-1)?.modele).toBe('filitus-benediction');
    const attente = structuredClone(e);
    attente.decision = { joueur: 0, options: [], modele: 'x' } as unknown as Etat['decision'];
    expect(() => appliquer(attente, bac(1, { op: 'main', modele: 'filitus-benediction', pour: 1 }))).toThrow();
  });

  it("pose un pion de n'importe quelle carte n'importe où, pour l'un ou l'autre joueur", () => {
    let e = positionVide('combat', { bacASable: true });
    e = jouer(e, bac(0, { op: 'poser', modele: 'filitus-guerrier', pour: 1, case: { x: 2, y: 4 } }));
    const p = e.pions.find((x) => x.modele === 'filitus-guerrier')!;
    expect(p.proprietaire).toBe(1);
    expect([p.x, p.y]).toEqual([2, 4]);
    expect(() => jouer(e, bac(0, { op: 'poser', modele: 'filitus-archer', pour: 0, case: { x: 2, y: 4 } }))).toThrow(/case libre/);
    expect(() => jouer(e, bac(0, { op: 'poser', modele: 'filitus-benediction', pour: 0, case: { x: 0, y: 4 } }))).toThrow(/sort/);
  });

  it('pose un jeton et un bâtiment, puis change son niveau', () => {
    let e = positionVide('jeu', { bacASable: true });
    e = jouer(e,
      bac(0, { op: 'poser', modele: 'jeton-goule', pour: 0, case: { x: 5, y: 5 } }),
      bac(0, { op: 'poser', modele: 'filitus-hospice-de-filitus', pour: 1, colonne: 3 }));
    expect(e.pions.find((p) => p.modele === 'jeton-goule')?.carte).toBeNull();
    const b = e.batiments.find((x) => x.modele === 'filitus-hospice-de-filitus')!;
    expect([b.proprietaire, b.colonne, b.niveau]).toEqual([1, 3, 1]);
    expect(() => jouer(e, bac(0, { op: 'poser', modele: 'filitus-hospice-de-filitus', pour: 1, colonne: 3 }))).toThrow(/occupé/);
    e = jouer(e, bac(0, { op: 'niveau', batiment: b.uid, niveau: 3 }));
    expect(e.batiments.find((x) => x.uid === b.uid)?.niveau).toBe(3);
  });

  it("déclenche l'effet d'arrivée sur demande (pion à statistiques X)", () => {
    let e = positionVide('jeu', { bacASable: true });
    e.casesInfectees = [{ x: 0, y: 3 }, { x: 1, y: 3 }, { x: 2, y: 3 }];
    e = jouer(e, bac(0, { op: 'poser', modele: 'hera-enfant-de-la-fange', pour: 0, case: { x: 4, y: 4 }, arrivee: true }));
    const p = e.pions.find((x) => x.modele === 'hera-enfant-de-la-fange')!;
    expect([p.atk, p.pv]).toEqual([3, 3]);
  });

  it('fixe les PV (au-delà du maximum, le maximum monte) et retire un pion, mais pas un Empereur', () => {
    let e = positionVide('combat', { bacASable: true });
    const g = poser(e, 'filitus-guerrier', 0, 1, 1);
    const emp = poser(e, 'empereur', 1, 4, 7, 'vrai');
    e = jouer(e, bac(1, { op: 'pv', cible: g.uid, pv: 9 }));
    expect([pion(e, g.uid)!.pv, pion(e, g.uid)!.pvMax]).toEqual([9, 9]);
    e = jouer(e, bac(1, { op: 'pv', cible: g.uid, pv: 2 }));
    expect([pion(e, g.uid)!.pv, pion(e, g.uid)!.pvMax]).toEqual([2, 9]);
    e = jouer(e, bac(1, { op: 'retirer', cible: g.uid }));
    expect(pion(e, g.uid)).toBeUndefined();
    expect(e.joueurs[0].cimetiere).toHaveLength(0);
    expect(() => jouer(e, bac(0, { op: 'retirer', cible: emp.uid }))).toThrow(/Empereurs/);
  });

  it("est enregistré dans l'historique : la partie se rejoue à l'identique", () => {
    let e = partieLancee(7, { bacASable: true });
    e = jouer(e,
      bac(0, { op: 'poser', modele: 'filitus-chevalier', pour: 0, case: { x: 0, y: 3 } }),
      bac(1, { op: 'ressources', pour: 1, dollars: 3 }));
    const r = rejouer(e.graine, e.options, e.historique);
    expect(r.pions).toEqual(e.pions);
    expect(r.joueurs).toEqual(e.joueurs);
  });

  it("cache à l'adversaire la carte mise en main", () => {
    const e = partieLancee(1, { bacASable: true });
    const { evenements } = appliquer(e, bac(0, { op: 'main', modele: 'filitus-benediction', pour: 0 }));
    const vus = evenementsPour(evenements, 1).filter((x) => x.type === 'bac_a_sable');
    expect(vus).toHaveLength(1);
    expect(JSON.stringify(vus)).not.toContain('filitus-benediction');
    expect(JSON.stringify(evenementsPour(evenements, 0))).toContain('filitus-benediction');
  });
});

describe('Bac à sable : annulation par le serveur', () => {
  it("annule la dernière action et renvoie à chacun un journal reconstruit ; refusée sans l'option", () => {
    const parties = new Parties(null);
    const a = parties.creer({ premierJoueur: 0, bacASable: true });
    const b = parties.rejoindre(a.code);
    const recus: Message[] = [];
    parties.abonner(a.code, { joueur: 1, envoyer: (m) => recus.push(m) });
    parties.agir(a.code, a.jeton, { type: 'placer_empereurs', joueur: 0, vrai: { x: 0, y: 0 }, faux: { x: 1, y: 0 } });
    parties.agir(a.code, b.jeton, { type: 'bac_a_sable', joueur: 1, ordre: { op: 'ressources', pour: 1, dollars: 10 } });
    expect(recus.at(-1)!.vue.joueurs[1].dollars).toBe(10);
    parties.annuler(a.code, b.jeton);
    const dernier = recus.at(-1)!;
    expect(dernier.initial).toBe(true);
    expect(dernier.vue.joueurs[1].dollars).toBe(0);
    expect(dernier.evenements.some((x) => x.type === 'empereurs_places')).toBe(true);
    expect(dernier.evenements.some((x) => x.type === 'bac_a_sable')).toBe(false);
    // Annuler aussi le placement : retour au début.
    parties.annuler(a.code, a.jeton);
    expect(recus.at(-1)!.vue.empereursPlaces).toEqual([false, false]);
    expect(() => parties.annuler(a.code, a.jeton)).toThrow(/Rien/);
    expect(() => parties.annuler(a.code, 'faux')).toThrow();

    const sans = parties.creer({ premierJoueur: 0 });
    parties.rejoindre(sans.code);
    expect(() => parties.annuler(sans.code, sans.jeton)).toThrow(/bac à sable/);
  });
});

describe('Survol des zones : cases à portée', () => {
  it("suit la ligne de tir jusqu'au premier pion compris, sauf Rayon X", () => {
    const e = positionVide('combat');
    const archer = poser(e, TEMOIN, 0, 3, 1);
    archer.base.portee = lireMouvement('4 H V');
    recalculer(e);
    poser(e, 'filitus-guerrier', 1, 3, 3);
    const cases = casesPortee(e, archer).map((c) => `${c.x},${c.y}`);
    expect(cases).toContain('3,2');
    expect(cases).toContain('3,3');
    expect(cases).not.toContain('3,4');
    expect(cases).toContain('7,1');
    expect(cases).toContain('3,0');
    archer.motsCles.push('Rayon X');
    expect(casesPortee(e, archer).map((c) => `${c.x},${c.y}`)).toContain('3,5');
  });
});
