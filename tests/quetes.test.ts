// Quêtes (src/moteur/quetes.ts, data/quetes.json) : une quête reste cachée jusqu'à ce qu'une de ses cartes
// révélatrices soit jouée depuis la main, apparaît alors aux deux joueurs, et donne ses cartes Récompense à celui qui
// a joué toutes ses cartes.

import { afterEach, describe, expect, it } from 'vitest';
import { MODELES } from '../src/moteur/cartes.ts';
import { appliquer, casesDePose, colonnesLibres } from '../src/moteur/partie.ts';
import { QUETES } from '../src/moteur/quetes.ts';
import type { ModeleQuete } from '../src/moteur/quetes.ts';
import { optionsSauvegardees, REGLES_PAR_DEFAUT } from '../src/moteur/regles.ts';
import { DECKS, ErreurRegle } from '../src/moteur/types.ts';
import type { Action, Etat, Evenement, IdJoueur, Modele, OptionsRegles } from '../src/moteur/types.ts';
import { evenementsPour, vuePour } from '../src/moteur/vue.ts';
import { donnerCarte, poser, positionVide, TEMOIN } from './aide.ts';

const RECOMPENSE = [...MODELES.values()].find((m) => m.recompense)!.id;

/** Quête de test, indépendante de celles de Julian : deux cartes sans effet, dont une seule fait apparaître la quête. */
const QUETE_TEST: ModeleQuete = {
  id: 'quete-de-test', nom: 'Quête de test', texte: '',
  cartes: [{ modele: 'universelles-mercenaire', revele: false }, { modele: 'universelles-garde-du-corps', revele: true }],
  recompenses: [RECOMPENSE],
};
const registre = QUETES as Map<string, ModeleQuete>;
afterEach(() => { registre.delete(QUETE_TEST.id); });

/** Position où toute carte se joue : Empereurs, un pion de chaque camp, des ressources en abondance. */
function position(options: Partial<OptionsRegles> = {}): Etat {
  const e = positionVide('jeu', options);
  poser(e, 'empereur', 0, 3, 0, 'vrai');
  poser(e, 'empereur', 0, 4, 0, 'faux');
  poser(e, 'empereur', 1, 3, 7, 'vrai');
  poser(e, 'empereur', 1, 4, 7, 'faux');
  poser(e, TEMOIN, 0, 0, 3);
  poser(e, TEMOIN, 1, 7, 4);
  for (const j of [0, 1] as const) {
    e.joueurs[j].dollars = 99;
    for (const d of DECKS) e.joueurs[j].faveurs[d] = 99;
  }
  return e;
}

interface Suite { etat: Etat; evenements: Evenement[] }

/** Met la carte dans la main du joueur, la joue (première case ou colonne permise) et répond aux choix par la première option. */
function jouerDepuisLaMain(s: Suite, j: IdJoueur, id: string): void {
  const e = structuredClone(s.etat);
  e.joueurActif = j;
  e.phase = 'jeu';
  const m = MODELES.get(id)!;
  const carte = donnerCarte(e, j, id);
  const lieu = m.categorie === 'Pion' ? { case: casesDePose(e, j, m)[0] } : m.categorie === 'Bâtiment' ? { colonne: colonnesLibres(e, j)[0] } : {};
  const x = Object.values(m.coutFaveurs).includes('X') ? { x: 1 } : {};
  let r = appliquer(e, { type: 'jouer_carte', joueur: j, carte, ...lieu, ...x });
  s.evenements.push(...r.evenements);
  for (let garde = 0; r.etat.decision && garde < 20; garde++) {
    r = appliquer(r.etat, { type: 'choisir', joueur: r.etat.decision.joueur, option: 0 });
    s.evenements.push(...r.evenements);
  }
  expect(r.etat.decision).toBeNull();
  s.etat = r.etat;
}

const quetesDe = (ev: Evenement[]) => ev.filter((x) => x.type === 'quete_revelee' || x.type === 'quete_avancee' || x.type === 'quete_terminee');
const recompensesEnMain = (e: Etat, j: IdJoueur) => e.joueurs[j].main.filter((c) => MODELES.get(c.modele)?.recompense).map((c) => c.modele);

describe('Quêtes', () => {
  it('les quêtes de data/quetes.json sont lues : cartes des decks à jouer, cartes Récompense à gagner', () => {
    expect(QUETES.size).toBeGreaterThan(0);
    for (const q of QUETES.values()) {
      expect(q.cartes.length).toBeGreaterThan(0);
      expect(q.cartes.some((c) => c.revele)).toBe(true);
      for (const c of q.cartes) expect(MODELES.get(c.modele)).toMatchObject({ recompense: false });
      for (const id of q.recompenses) expect(MODELES.get(id)).toMatchObject({ recompense: true, exemplaires: 0 });
    }
    // Les cartes Récompense ne sont dans aucun deck.
    const e = position();
    const dansLesDecks = DECKS.flatMap((d) => e.decks[d]).filter((c) => MODELES.get(c.modele)?.recompense);
    expect(dansLesDecks).toEqual([]);
  });

  it.each([...QUETES.values()].map((q) => [q.nom, q] as const))('« %s » : cachée, puis visible des deux joueurs, puis terminée par celui qui a joué toutes ses cartes', (_nom, q) => {
    const s: Suite = { etat: position(), evenements: [] };
    expect(vuePour(s.etat, 0).quetes).toEqual([]);
    const [premiere, ...suite] = [...q.cartes].sort((a, b) => Number(b.revele) - Number(a.revele));
    jouerDepuisLaMain(s, 0, premiere.modele);
    expect(quetesDe(s.evenements).slice(0, 2)).toEqual([
      { type: 'quete_revelee', joueur: 0, quete: q.id },
      { type: 'quete_avancee', joueur: 0, quete: q.id, modele: premiere.modele },
    ]);
    // Les deux joueurs et les spectateurs voient la quête et qui a joué quoi.
    for (const moi of [0, 1, null] as const) {
      expect(vuePour(s.etat, moi).quetes).toEqual([{ id: q.id, jouees: [[premiere.modele], []], terminee: [suite.length === 0, false] }]);
    }
    expect(evenementsPour(quetesDe(s.evenements), 1)).toEqual(quetesDe(s.evenements));
    // Rejouer la même carte n'avance rien.
    if (suite.length) {
      const avant = quetesDe(s.evenements).length;
      jouerDepuisLaMain(s, 0, premiere.modele);
      expect(quetesDe(s.evenements)).toHaveLength(avant);
      expect(recompensesEnMain(s.etat, 0)).toEqual([]);
    }
    for (const c of suite) jouerDepuisLaMain(s, 0, c.modele);
    const fin = quetesDe(s.evenements).filter((x) => x.type === 'quete_terminee');
    expect(fin).toHaveLength(1);
    expect(fin[0]).toMatchObject({ joueur: 0, quete: q.id });
    expect(recompensesEnMain(s.etat, 0)).toEqual(q.recompenses);
    expect(recompensesEnMain(s.etat, 1)).toEqual([]);
    expect(s.etat.quetes![q.id].terminee).toEqual([true, false]);
    // Une quête ne se termine qu'une fois par joueur.
    for (const c of q.cartes) jouerDepuisLaMain(s, 0, c.modele);
    expect(recompensesEnMain(s.etat, 0)).toEqual(q.recompenses);
    // L'adversaire avance pour lui-même et peut la terminer à son tour.
    for (const c of q.cartes) jouerDepuisLaMain(s, 1, c.modele);
    expect(recompensesEnMain(s.etat, 1)).toEqual(q.recompenses);
    expect(s.etat.quetes![q.id].terminee).toEqual([true, true]);
  });

  it("l'avancement reste secret tant qu'aucune carte révélatrice n'est jouée", () => {
    registre.set(QUETE_TEST.id, QUETE_TEST);
    const s: Suite = { etat: position(), evenements: [] };
    jouerDepuisLaMain(s, 0, 'universelles-mercenaire'); // ne fait pas apparaître la quête
    expect(quetesDe(s.evenements)).toEqual([]);
    expect(vuePour(s.etat, 0).quetes).toEqual([]);
    expect(vuePour(s.etat, 1).quetes).toEqual([]);
    expect(s.etat.quetes![QUETE_TEST.id]).toMatchObject({ revelee: false, jouees: [['universelles-mercenaire'], []] });
    jouerDepuisLaMain(s, 0, 'universelles-garde-du-corps');
    expect(quetesDe(s.evenements).map((x) => x.type)).toEqual(['quete_revelee', 'quete_avancee', 'quete_terminee']);
    expect(vuePour(s.etat, 1).quetes).toEqual([{ id: QUETE_TEST.id, jouees: [['universelles-mercenaire', 'universelles-garde-du-corps'], []], terminee: [true, false] }]);
    expect(recompensesEnMain(s.etat, 0)).toEqual([RECOMPENSE]);
  });

  it('chacun avance pour lui-même : les cartes jouées par l\'adversaire ne comptent pas', () => {
    registre.set(QUETE_TEST.id, QUETE_TEST);
    const s: Suite = { etat: position(), evenements: [] };
    jouerDepuisLaMain(s, 0, 'universelles-garde-du-corps');
    jouerDepuisLaMain(s, 1, 'universelles-mercenaire');
    expect(s.etat.quetes![QUETE_TEST.id]).toMatchObject({ jouees: [['universelles-garde-du-corps'], ['universelles-mercenaire']], terminee: [false, false] });
    expect(recompensesEnMain(s.etat, 0)).toEqual([]);
    expect(recompensesEnMain(s.etat, 1)).toEqual([]);
  });

  it('option « commune » : les cartes des deux joueurs comptent, la récompense va à celui qui joue la dernière, une seule fois', () => {
    registre.set(QUETE_TEST.id, QUETE_TEST);
    const s: Suite = { etat: position({ quetes: 'commune' }), evenements: [] };
    jouerDepuisLaMain(s, 0, 'universelles-garde-du-corps');
    jouerDepuisLaMain(s, 1, 'universelles-mercenaire');
    expect(recompensesEnMain(s.etat, 0)).toEqual([]);
    expect(recompensesEnMain(s.etat, 1)).toEqual([RECOMPENSE]);
    expect(s.etat.quetes![QUETE_TEST.id].terminee).toEqual([false, true]);
    for (const j of [0, 1] as const) for (const c of QUETE_TEST.cartes) jouerDepuisLaMain(s, j, c.modele);
    expect(recompensesEnMain(s.etat, 0)).toEqual([]);
    expect(recompensesEnMain(s.etat, 1)).toEqual([RECOMPENSE]);
  });

  it('seule une carte jouée depuis la main compte : ni une pose du bac à sable, ni une invocation', () => {
    registre.set(QUETE_TEST.id, QUETE_TEST);
    const e = position({ bacASable: true });
    const r = appliquer(e, { type: 'bac_a_sable', joueur: 0, ordre: { op: 'poser', modele: 'universelles-garde-du-corps', pour: 0, case: { x: 6, y: 1 } } });
    expect(quetesDe(r.evenements)).toEqual([]);
    expect(r.etat.quetes ?? {}).toEqual({});
    expect(vuePour(r.etat, 0).quetes).toEqual([]);
  });

  it('sans l\'option, aucune quête ; une partie sauvegardée avant les quêtes se rejoue sans', () => {
    registre.set(QUETE_TEST.id, QUETE_TEST);
    const s: Suite = { etat: position({ quetes: null }), evenements: [] };
    for (const c of QUETE_TEST.cartes) jouerDepuisLaMain(s, 0, c.modele);
    expect(quetesDe(s.evenements)).toEqual([]);
    expect(recompensesEnMain(s.etat, 0)).toEqual([]);
    expect(s.etat.quetes).toBeUndefined();
    expect(REGLES_PAR_DEFAUT.quetes).toBe('joueur');
    expect(optionsSauvegardees({}).quetes).toBeNull();
    expect(optionsSauvegardees({ quetes: 'joueur' }).quetes).toBe('joueur');
  });
});

/**
 * Règle de Julian du 12/12/2026 : la récompense d'une quête va dans la main de celui qui la termine ; elle n'est pas
 * gratuite, il la joue ensuite en payant son coût ; ce peut être un pion, un sort ou un bâtiment. Les cartes Récompense
 * de test reprennent une carte d'un deck (Moisson pour le sort, Honneur pour le bâtiment), marquée Récompense.
 */
describe('Récompenses de quête : pion, sort ou bâtiment, mises dans la main, jouées en payant leur coût', () => {
  const modeles = MODELES as Map<string, Modele>;
  const NATURES = [['Pion', 'khim-tay-geolier'], ['Sort', 'khim-tay-presage'], ['Bâtiment', 'filitus-forge-sacree']] as const;

  it.each(NATURES)('récompense « %s »', (nature, base) => {
    const id = `recompense-de-test-${nature.toLowerCase()}`;
    const m: Modele = { ...MODELES.get(base)!, id, nom: `Récompense de test (${nature})`, recompense: true, exemplaires: 0 };
    expect(m.categorie).toBe(nature);
    modeles.set(id, m);
    registre.set(QUETE_TEST.id, { ...QUETE_TEST, recompenses: [id] });
    try {
      const s: Suite = { etat: position(), evenements: [] };
      for (const c of QUETE_TEST.cartes) jouerDepuisLaMain(s, 0, c.modele);
      // En main, et rien d'autre : ni posée, ni lancée, ni payée.
      expect(recompensesEnMain(s.etat, 0)).toEqual([id]);
      expect(s.etat.pions.some((p) => p.modele === id)).toBe(false);
      expect(s.etat.batiments.some((b) => b.modele === id)).toBe(false);
      expect(s.evenements.some((x) => x.type === 'carte_jouee' && x.carte.modele === id)).toBe(false);

      // Elle se joue comme une autre carte, au prix de son coût : avec exactement ce coût, elle passe ; avec moins, non.
      const e = structuredClone(s.etat);
      e.joueurActif = 0;
      e.phase = 'jeu';
      const carte = e.joueurs[0].main.find((c) => c.modele === id)!.uid;
      const cout = Object.entries(m.coutFaveurs).filter(([, v]) => typeof v === 'number') as [keyof Etat['joueurs'][0]['faveurs'], number][];
      expect(m.coutDollars + cout.reduce((t, [, v]) => t + v, 0)).toBeGreaterThan(0);
      e.joueurs[0].dollars = m.coutDollars;
      for (const d of DECKS) e.joueurs[0].faveurs[d] = 0;
      for (const [d, v] of cout) e.joueurs[0].faveurs[d] = v;
      const lieu = nature === 'Pion' ? { case: casesDePose(e, 0, m)[0] } : nature === 'Bâtiment' ? { colonne: colonnesLibres(e, 0)[0] } : {};
      const action = { type: 'jouer_carte', joueur: 0, carte, ...lieu } as Action;

      const pauvre = structuredClone(e);
      if (m.coutDollars > 0) pauvre.joueurs[0].dollars -= 1; else pauvre.joueurs[0].faveurs[cout[0]![0]] -= 1;
      expect(() => appliquer(pauvre, action)).toThrow(ErreurRegle);

      let r = appliquer(e, action);
      for (let garde = 0; r.etat.decision && garde < 20; garde++) r = appliquer(r.etat, { type: 'choisir', joueur: r.etat.decision.joueur, option: 0 });
      expect(r.etat.joueurs[0].dollars).toBe(0);
      for (const [d] of cout) expect(r.etat.joueurs[0].faveurs[d]).toBe(0);
      expect(recompensesEnMain(r.etat, 0)).toEqual([]);
      if (nature === 'Pion') expect(r.etat.pions.some((p) => p.modele === id)).toBe(true);
      if (nature === 'Bâtiment') expect(r.etat.batiments.some((b) => b.modele === id)).toBe(true);
      if (nature === 'Sort') expect(r.etat.joueurs[0].cimetiere.some((c) => c.modele === id)).toBe(true);
    } finally {
      modeles.delete(id);
    }
  });
});

