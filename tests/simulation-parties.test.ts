// Parties complètes jouées par l'IA de src/simulation/partie.ts (celle du tournoi entre decks, `npm run tournoi`).
import { describe, expect, it } from 'vitest';
import { deckDepart } from '../src/moteur/decks-depart.ts';
import { creerPartie } from '../src/moteur/partie.ts';
import { contexte, noterPosition } from '../src/ia/ia.ts';
import { valeurDuDeck } from '../src/simulation/commun.ts';
import { jouerPartieIA, noter } from '../src/simulation/partie.ts';
import type { Etat } from '../src/moteur/types.ts';
import { donnerCarte, fixerDeck, poser, positionConstruite, TEMOIN } from './aide.ts';

describe('parties complètes entre IA', () => {
  it('une partie se joue sans erreur, et la même graine redonne la même partie', () => {
    const jouer = () => jouerPartieIA({ graine: 4, decks: [deckDepart('depart-hera'), deckDepart('depart-filitus')], toursMax: 24 });
    const a = jouer();
    const b = jouer();
    expect(b).toEqual(a);
    expect(a.tours).toBeGreaterThan(10);
    // Les deux joueurs ont joué des cartes, surtout de la divinité de leur deck.
    expect(a.jouees[0].length).toBeGreaterThan(2);
    expect(a.jouees[1].length).toBeGreaterThan(2);
    expect(a.jouees[0].filter((id) => id.startsWith('hera-')).length).toBeGreaterThan(a.jouees[0].filter((id) => id.startsWith('filitus-')).length);
    if (a.vainqueur === null) expect(a.raison).toBe('limite de tours');
  }, 60000);

  it('le joueur qui commence est celui qu\'on demande, et chacun pioche dans son deck', () => {
    const r = jouerPartieIA({ graine: 11, decks: [deckDepart('depart-hera-khim-tay'), deckDepart('depart-renanda')], premier: 1, toursMax: 12, etatFinal: true });
    expect(r.premier).toBe(1);
    expect(r.etat).toBeDefined();
    expect(r.etat!.construits.piles.every((pile) => pile.length < 55)).toBe(true);
    expect(r.reserve[0].po).toBeGreaterThanOrEqual(0);
    expect(r.avantage === null || r.avantage === 0 || r.avantage === 1).toBe(true);
  }, 60000);

  it('la note d\'une position de départ est la même pour les deux joueurs', () => {
    const e = creerPartie({ graine: 3, options: { decksConstruits: [deckDepart('depart-hera'), deckDepart('depart-hera')] } });
    expect(noter(e, 0)).toBeCloseTo(noter(e, 1), 6);
  });
});

// Demande de Julian du 29/12/2026 : « corrige l'IA » (elle piochait sans compter ce qu'il lui restait, et mourait de fatigue).
describe('les deux IA ménagent leur deck', () => {
  const EMP = 'empereur-deonna-l-equilibre-et-le-chaos';
  /** Position où il reste `n` cartes au joueur 0 et 20 à l'adversaire. */
  function avecDeck(n: number, fatigue = 1): Etat {
    const e = positionConstruite('combat', { fatigue });
    for (const [j, x, y, genre] of [[0, 1, 0, 'vrai'], [0, 6, 0, 'faux'], [1, 1, 7, 'vrai'], [1, 6, 7, 'faux']] as const) poser(e, EMP, j, x, y).empereur = genre;
    fixerDeck(e, 0, Array<string>(n).fill(TEMOIN));
    fixerDeck(e, 1, Array<string>(20).fill(TEMOIN));
    return e;
  }
  /** Ce que gagne la note du joueur 0 à piocher une carte de plus, pour chaque IA. */
  function gainDUnePioche(n: number, fatigue = 1): [number, number] {
    const avant = avecDeck(n, fatigue), apres = avecDeck(n - 1, fatigue);
    donnerCarte(apres, 0, TEMOIN);
    const ordinateur = (e: Etat) => noterPosition(e, 0, contexte(e, 0, { niveau: 'normal', graine: 1 }));
    return [noter(apres, 0) - noter(avant, 0), ordinateur(apres) - ordinateur(avant)];
  }

  it('avec un deck plein, piocher une carte de plus est bon ; avec un deck presque vide, non', () => {
    for (const gain of gainDUnePioche(33)) expect(gain).toBeGreaterThan(0);
    for (const gain of gainDUnePioche(10)) expect(gain).toBeLessThan(0);
    // Les dernières cartes valent le plus.
    const [simulation, ordinateur] = gainDUnePioche(1);
    expect(simulation).toBeLessThan(gainDUnePioche(10)[0]);
    expect(ordinateur).toBeLessThan(gainDUnePioche(10)[1]);
  });

  it('sans fatigue, un deck vide ne coûte rien', () => {
    for (const gain of gainDUnePioche(1, 0)) expect(gain).toBeGreaterThan(0);
    expect(valeurDuDeck(avecDeck(10, 0), 0, 5)).toBe(0);
  });

  it('la valeur d\'un deck monte avec ses cartes, de moins en moins vite, puis plus du tout', () => {
    const v = (n: number) => valeurDuDeck(avecDeck(n), 0, 5);
    expect(v(0)).toBe(0);
    expect(v(1)).toBeCloseTo(5, 6);
    expect(v(11) - v(10)).toBeLessThan(v(2) - v(1));
    expect(v(33)).toBeGreaterThan(v(32));
    expect(v(38)).toBe(v(33));
  });
});
