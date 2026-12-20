// L'adversaire « Ordinateur » (src/ia/) : il ne voit que ce qu'un joueur voit, il joue des parties complètes sans
// erreur, et ses décisions de début de partie suivent leurs règles.

import { describe, expect, it } from 'vitest';

import { actionIA, NIVEAUX } from '../src/ia/ia.ts';
import { CARTE_INCONNUE, croyances, mondePour } from '../src/ia/monde.ts';
import { deckDepart } from '../src/moteur/decks-depart.ts';
import { MODELES } from '../src/moteur/cartes.ts';
import { appliquer, creerPartie, joueurAttendu } from '../src/moteur/partie.ts';
import type { Etat, IdJoueur } from '../src/moteur/types.ts';
import { avancees, cartesAuMulligan, creerAlea, sacrifieSansContrepartie } from '../src/simulation/commun.ts';
import { jouerDuel } from '../src/simulation/duel-ia.ts';
import { contexteIA, prochaineAction } from '../src/simulation/partie.ts';
import { poser, positionConstruite, TEMOIN } from './aide.ts';

// Decks fixes (l'ordre de data/decks-depart.json a changé le 20/12/2026 : decks de départ d'abord, puis de référence).
const IDS = ['depart-hera-souffrance', 'depart-khim-tay', 'depart-renanda', 'depart-filitus', 'depart-hera-khim-tay', 'depart-khim-tay-cimetiere'];
const decks = (a: number, b: number) => [deckDepart(IDS[a]!), deckDepart(IDS[b]!)] as [ReturnType<typeof deckDepart>, ReturnType<typeof deckDepart>];

/** Une partie avancée par l'IA Facile des deux côtés jusqu'au tour donné. */
function partieAuTour(tour: number, graine = 3): Etat {
  let e = creerPartie({ graine, options: { decksConstruits: decks(0, 2) } });
  const memoires: [unknown, unknown] = [null, null];
  for (let i = 0; i < 3000 && !e.resultat && e.tour < tour; i++) {
    const j = joueurAttendu(e);
    const r = actionIA(e, j, { niveau: 'facile', graine, memoire: memoires[j] as never });
    memoires[j] = r.memoire;
    e = appliquer(e, r.action).etat;
  }
  return e;
}

describe('Ordinateur : ce qu\'il voit', () => {
  it('son monde ne contient ni la main ni le deck adverses, ni le vrai Empereur adverse, ni les pièges adverses', () => {
    const e = partieAuTour(6);
    const j = joueurAttendu(e);
    const adv: IdJoueur = j === 0 ? 1 : 0;
    e.pieges.push({ uid: 'piege-test', proprietaire: adv, x: 3, y: 4, genre: 'bombe' } as never);
    const w = mondePour(e, j, creerAlea(1));
    expect(w.joueurs[adv].main.length).toBe(e.joueurs[adv].main.length);
    expect(w.joueurs[adv].main.every((c) => c.modele === CARTE_INCONNUE)).toBe(true);
    expect(w.construits.piles[adv].every((c) => c.modele === CARTE_INCONNUE)).toBe(true);
    expect(w.pions.filter((p) => p.proprietaire === adv && p.empereur).every((p) => p.empereur === 'faux')).toBe(true);
    expect(w.pieges.some((p) => p.uid === 'piege-test')).toBe(false);
    // Ses propres cartes restent les siennes ; l'état réel n'est pas touché.
    expect(w.joueurs[j].main.map((c) => c.modele)).toEqual(e.joueurs[j].main.map((c) => c.modele));
    expect(e.pions.some((p) => p.proprietaire === adv && p.empereur === 'vrai')).toBe(true);
    // Chaque Empereur adverse a une chance sur deux d'être le vrai ; les siens sont connus.
    const c = croyances(e, j);
    for (const p of e.pions.filter((x) => x.empereur)) expect(c.get(p.uid)).toBe(p.proprietaire === adv ? 0.5 : p.empereur === 'vrai' ? 1 : 0);
  });

  it('décide de même quelle que soit la main adverse, l\'ordre de son deck, ou lequel de ses Empereurs est le vrai', () => {
    const e = partieAuTour(5, 8);
    const j = joueurAttendu(e);
    const adv: IdJoueur = j === 0 ? 1 : 0;
    const autreEtat = structuredClone(e);
    for (const p of autreEtat.pions) if (p.proprietaire === adv && p.empereur) p.empereur = p.empereur === 'vrai' ? 'faux' : 'vrai';
    autreEtat.joueurs[adv].main = autreEtat.joueurs[adv].main.map((c) => ({ ...c, modele: 'universelles-archer' }));
    autreEtat.construits.piles[adv].reverse();
    const a = actionIA(e, j, { niveau: 'normal', graine: 4 });
    const b = actionIA(autreEtat, j, { niveau: 'normal', graine: 4 });
    expect(b.action).toEqual(a.action);
  });
});

describe('Ordinateur : début de partie', () => {
  it('place ses deux Empereurs sur sa rangée du fond, éloignés', () => {
    const e = creerPartie({ graine: 2, options: { decksConstruits: decks(1, 3) } });
    const j = joueurAttendu(e);
    const { action } = actionIA(e, j, { niveau: 'normal', graine: 1 });
    expect(action.type).toBe('placer_empereurs');
    if (action.type !== 'placer_empereurs') return;
    expect(action.vrai.y).toBe(action.faux!.y);
    expect(Math.abs(action.vrai.x - action.faux!.x)).toBeGreaterThanOrEqual(3);
    expect(() => appliquer(e, action)).not.toThrow();
  });

  it('au mulligan, une main sans bâtiment à poser tout de suite ne garde que ses 2 cartes les moins chères', () => {
    const carte = (modele: string, i: number) => ({ uid: `c${i}`, modele });
    const pions = [...MODELES.values()].filter((m) => m.deck === 'hera' && m.categorie === 'Pion').slice(0, 7);
    const sansBatiment = pions.map((m, i) => carte(m.id, i));
    expect(cartesAuMulligan(sansBatiment)).toHaveLength(5);
    const batiment = [...MODELES.values()].find((m) => m.categorie === 'Bâtiment' && m.coutDollars === 1 && !Object.keys(m.coutFaveurs).length)!;
    expect(cartesAuMulligan([...sansBatiment.slice(0, 6), carte(batiment.id, 9)]).length).toBeLessThan(5);
  });

  it('au mulligan, avec la faveur de l\'Empereur, une main sans bâtiment garde ce que cette faveur paiera vite', () => {
    const carte = (modele: string, i: number) => ({ uid: `c${i}`, modele });
    const pions = (d: string, bon: boolean) => [...MODELES.values()].filter((m) => m.deck === d && m.categorie === 'Pion' && m.coutDollars === 0
      && Object.keys(m.coutFaveurs).length === 1 && (bon ? (m.coutFaveurs[d as 'hera'] as number) <= 2 : (m.coutFaveurs[d as 'hera'] as number) >= 5));
    const main = [...pions('hera', true).slice(0, 3), ...pions('hera', false).slice(0, 2), ...pions('filitus', true).slice(0, 2)].map((m, i) => carte(m.id, i));
    expect(main).toHaveLength(7);
    expect(cartesAuMulligan(main, 'hera').map((c) => c.uid)).toEqual(['c3', 'c4', 'c5', 'c6']);
  });
});

describe('Ordinateur : parties complètes', () => {
  it.each(NIVEAUX)('niveau %s : une partie contre l\'IA des simulations, sans action refusée', (niveau) => {
    const r = jouerDuel({ graine: 11, decks: decks(4, 5), joueurs: [niveau, 'ancienne'], toursMax: niveau === 'facile' ? 30 : 8 });
    expect(r.tours).toBeGreaterThan(2);
    expect(r.actions[0]).toBeGreaterThan(5);
    expect(r.refus[0]).toBe(0);
  }, 120_000);

  it('aux règles d\'avant le 17/12/2026 (plateau de 8 rangées) aussi', () => {
    const r = jouerDuel({ graine: 12, decks: decks(1, 0), joueurs: ['facile', 'facile'], toursMax: 30, regles: { rangeesPlateau: 8, malInvocationEmpereurs: false, actifsPionsParTour: 1, actifsBatimentsParTour: 1 } });
    expect(r.tours).toBeGreaterThan(2);
    expect(r.refus).toEqual([0, 0]);
  }, 120_000);
});

// Demande de Julian du 16/12/2026 : « ton IA est trop craintive ; force-la à quand même bouger des pions, même sur
// la ligne ; il faut qu'elle fasse plus humaine ».
describe('IA moins craintive', () => {
  const EMP = 'empereur-deonna-l-equilibre-et-le-chaos';
  function position(): Etat {
    const e = positionConstruite();
    for (const [j, x, y, genre] of [[0, 1, 0, 'vrai'], [0, 6, 0, 'faux'], [1, 1, 7, 'vrai'], [1, 6, 7, 'faux']] as const) poser(e, EMP, j, x, y).empereur = genre;
    return e;
  }

  it('propose des déplacements qui rapprochent ses pions des Empereurs adverses, pas ses Empereurs', () => {
    const e = position();
    const t = poser(e, TEMOIN, 0, 3, 1);
    const av = avancees(e, 0);
    expect(av.length).toBeGreaterThan(0);
    expect(av.every((a) => a.pion === t.uid && a.vers.y > 1)).toBe(true);
  });

  it('un pion à la merci de l\'adversaire sans rien menacer est sacrifié pour rien ; au contact, c\'est un échange', () => {
    const e = position();
    const t = poser(e, TEMOIN, 0, 3, 3);
    const tireur = poser(e, 'universelles-archer', 1, 3, 6);
    const menacesDe = (_s: Etat, camp: IdJoueur) => {
      const m = new Map<string, { degats: number; tireurs: number }>();
      if (camp === 1) m.set(t.uid, { degats: tireur.atk + t.pv, tireurs: 1 });
      return m;
    };
    expect(sacrifieSansContrepartie(e, 0, t.uid, menacesDe)).toBe(true);
    t.y = 5;
    expect(sacrifieSansContrepartie(e, 0, t.uid, menacesDe)).toBe(false);
  });

  it('l\'IA des simulations ne finit pas son tour sans avancer un pion qui le peut', () => {
    const e = position();
    poser(e, TEMOIN, 0, 3, 1);
    const ctx = contexteIA(decks(0, 1), 5);
    const a = prochaineAction(e, 0, ctx);
    expect(a.type).toBe('deplacer');
  });

  it('l\'Ordinateur non plus', () => {
    const e = position();
    poser(e, TEMOIN, 0, 3, 1);
    const a = actionIA(e, 0, { niveau: 'normal', graine: 5 }).action;
    expect(a.type).toBe('deplacer');
  });
});
