// Parties complètes jouées par l'IA de src/simulation/partie.ts (celle du tournoi entre decks, `npm run tournoi`).
import { describe, expect, it } from 'vitest';
import { deckDepart } from '../src/moteur/decks-depart.ts';
import { creerPartie } from '../src/moteur/partie.ts';
import { jouerPartieIA, noter } from '../src/simulation/partie.ts';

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
