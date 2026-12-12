// Tour libre (demande de Julian du 10/12/2026) : après le gain et la production, la pioche, les cartes, les
// déplacements, les attaques, les actifs et les améliorations se font dans l'ordre choisi par le joueur.

import { describe, expect, it } from 'vitest';
import { appliquer, joueurAttendu, piocheARester, raisonNePeutPasActiver } from '../src/moteur/partie.ts';
import { vuePour } from '../src/moteur/vue.ts';
import { ErreurRegle } from '../src/moteur/types.ts';
import type { Action, Etat } from '../src/moteur/types.ts';
import { donnerCarte, jouer, jouerAvec, partieLancee, poser, poserBatiment } from './aide.ts';

const erreur = (etat: Etat, action: Action, message?: RegExp) => expect(() => appliquer(etat, action)).toThrow(message ?? ErreurRegle);
const pion = (e: Etat, uid: string) => e.pions.find((p) => p.uid === uid);

/** Partie en tour libre, tour 1 du joueur 0 (pioche permise à tout moment : option piocheAvantTout désactivée, voir tests/relances.test.ts). */
const partieLibre = () => partieLancee(1, { tourLibre: true });

describe('Tour libre', () => {
  it('commence le tour par le gain et la production, puis laisse la pioche à faire', () => {
    const e = partieLibre();
    expect(e).toMatchObject({ tour: 1, joueurActif: 0, phase: 'jeu', piocheFaite: false });
    expect(e.joueurs[0].dollars).toBe(3);
    expect(piocheARester(e)).toBe(true);
    expect(vuePour(e, 0).piocheFaite).toBe(false);
  });

  it('la production des bâtiments a lieu au début du tour, avant la pioche', () => {
    let e = partieLibre();
    poserBatiment(e, 'universelles-caserne', 1, 2);
    e = jouer(e, { type: 'choisir_deck', joueur: 0, deck: 'hera' }, { type: 'garder_carte', joueur: 0, index: 0 }, { type: 'passer', joueur: 0 });
    expect(e).toMatchObject({ joueurActif: 1, phase: 'jeu', piocheFaite: false });
    expect(e.joueurs[1].dollars).toBe(2 + 1 + 1); // départ, gain, Caserne
  });

  it('les actions se font dans n\'importe quel ordre, la pioche comprise', () => {
    let e = partieLibre();
    e.joueurs[0].dollars = 10;
    e.joueurs[0].faveurs.khim_tay = 4;
    const merc = poser(e, 'universelles-mercenaire', 0, 0, 1);
    const mage = poser(e, 'khim-tay-mage-de-la-mort', 0, 7, 0);
    const caserne = poserBatiment(e, 'universelles-caserne', 0, 6);
    const ennemi = poser(e, 'universelles-mercenaire', 1, 0, 4);
    // Déplacement, puis carte, puis actif, puis pioche, puis attaque, puis amélioration.
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: merc.uid, vers: { x: 0, y: 3 } });
    const carte = donnerCarte(e, 0, 'universelles-mercenaire');
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte, case: { x: 1, y: 0 } });
    expect(e.pions.filter((p) => p.modele === 'universelles-mercenaire' && p.proprietaire === 0)).toHaveLength(2);
    e = jouer(e, { type: 'activer', joueur: 0, source: mage.uid });
    if (e.decision) e = jouer(e, { type: 'choisir', joueur: 0, option: 0 });
    e = jouer(e, { type: 'choisir_deck', joueur: 0, deck: 'filitus' });
    expect(e.pioche?.cartes).toHaveLength(3);
    e = jouer(e, { type: 'garder_carte', joueur: 0, index: 0 });
    expect(e).toMatchObject({ phase: 'jeu', piocheFaite: true });
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: merc.uid, cible: { pion: ennemi.uid } });
    expect(pion(e, ennemi.uid)).toBeUndefined();
    e = jouer(e, { type: 'ameliorer', joueur: 0, batiment: caserne.uid });
    expect(e.batiments.find((b) => b.uid === caserne.uid)!.niveau).toBe(2);
    e = jouer(e, { type: 'activer', joueur: 0, source: caserne.uid });
    if (e.decision) e = jouer(e, { type: 'choisir', joueur: 0, option: 0 });
    e = jouer(e, { type: 'passer', joueur: 0 });
    expect(e).toMatchObject({ joueurActif: 1, phase: 'jeu', tour: 2 });
  });

  it('la pioche est obligatoire avant la fin du tour, et unique', () => {
    let e = partieLibre();
    erreur(e, { type: 'passer', joueur: 0 }, /Piochez/);
    e = jouer(e, { type: 'choisir_deck', joueur: 0, deck: 'renanda' });
    // Pendant la pioche, rien d'autre ne peut se faire.
    erreur(e, { type: 'passer', joueur: 0 }, /Gardez/);
    e = jouer(e, { type: 'garder_carte', joueur: 0, index: 2 });
    erreur(e, { type: 'choisir_deck', joueur: 0, deck: 'hera' }, /déjà pioché/);
    expect(piocheARester(e)).toBe(false);
    e = jouer(e, { type: 'passer', joueur: 0 });
    expect(e.joueurActif).toBe(1);
  });

  it('sans deck à piocher, le tour peut finir sans pioche', () => {
    const e = partieLibre();
    e.decks = { khim_tay: [], hera: [], filitus: [], renanda: [] };
    expect(piocheARester(e)).toBe(false);
    expect(jouer(e, { type: 'passer', joueur: 0 }).joueurActif).toBe(1);
  });

  it('un pion qui a attaqué n\'utilise plus son actif, et inversement ; il peut se déplacer après son actif', () => {
    let e = partieLibre();
    e.decks = { khim_tay: [], hera: [], filitus: [], renanda: [] };
    const mage = poser(e, 'khim-tay-mage-de-la-mort', 0, 7, 0);
    const autreMage = poser(e, 'khim-tay-mage-de-la-mort', 0, 5, 1);
    poser(e, 'jeton-araignee', 1, 6, 2);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: autreMage.uid, cible: { pion: e.pions.find((p) => p.modele === 'jeton-araignee')!.uid } });
    expect(raisonNePeutPasActiver(e, autreMage.uid)).toMatch(/a attaqué/);
    e = jouer(e, { type: 'activer', joueur: 0, source: mage.uid });
    if (e.decision) e = jouer(e, { type: 'choisir', joueur: 0, option: 0 });
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: mage.uid, vers: { x: 6, y: 1 } });
    expect(pion(e, mage.uid)).toMatchObject({ x: 6, y: 1 });
  });

  it('les actifs « pour ce tour » deviennent utiles : la Tour attaque deux fois après son actif', () => {
    let e = partieLibre();
    e.decks = { khim_tay: [], hera: [], filitus: [], renanda: [] };
    const tour = poser(e, 'khim-tay-tour', 0, 3, 1);
    const cible = poser(e, 'universelles-mercenaire', 1, 3, 5);
    const r = jouerAvec(e, { type: 'activer', joueur: 0, source: tour.uid });
    expect(r.evenements).not.toContainEqual(expect.objectContaining({ type: 'sans_effet_utile' }));
    e = jouer(r.etat, { type: 'attaquer', joueur: 0, pion: tour.uid, cible: { pion: cible.uid } }, { type: 'attaquer', joueur: 0, pion: tour.uid, cible: { pion: cible.uid } });
    expect(pion(e, cible.uid)).toBeUndefined();
  });

  it('impose la défausse au-delà de 10 cartes quand le joueur finit son tour', () => {
    let e = partieLibre();
    e.decks = { khim_tay: [], hera: [], filitus: [], renanda: [] };
    while (e.joueurs[0].main.length < 12) donnerCarte(e, 0, 'hera-saignee');
    e = jouer(e, { type: 'passer', joueur: 0 });
    expect(e.phase).toBe('defausse');
    e = jouer(e, { type: 'defausser', joueur: 0, cartes: e.joueurs[0].main.slice(0, 2).map((c) => c.uid) });
    expect(e).toMatchObject({ joueurActif: 1, phase: 'jeu' });
  });

  it('Marionnettes de chair : au début du tour adverse, le lanceur fait les déplacements, puis rend la main', () => {
    let e = partieLibre();
    const a = poser(e, 'universelles-mercenaire', 1, 2, 6);
    const b = poser(e, 'universelles-mercenaire', 1, 5, 6);
    const cible = poser(e, 'universelles-mercenaire', 0, 2, 4);
    // La carte Marionnettes de chair a changé d'effet (vos pions avancent de 3 cases) : le contrôle des déplacements
    // adverses, gardé dans le moteur, est armé ici directement pour le prochain tour adverse.
    e.marionnettes = { lanceur: 0, tour: e.tour + 1, fini: false };
    e = jouer(e,
      { type: 'choisir_deck', joueur: 0, deck: 'hera' }, { type: 'garder_carte', joueur: 0, index: 0 },
      { type: 'passer', joueur: 0 });
    // Tour du joueur 1 : le lanceur joue d'abord.
    expect(e).toMatchObject({ joueurActif: 1, phase: 'jeu' });
    expect(joueurAttendu(e)).toBe(0);
    erreur(e, { type: 'choisir_deck', joueur: 0, deck: 'hera' }, /Marionnettes/);
    erreur(e, { type: 'jouer_carte', joueur: 0, carte: e.joueurs[0].main[0].uid }, /Marionnettes/);
    erreur(e, { type: 'choisir_deck', joueur: 1, deck: 'hera' });
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: a.uid, vers: { x: 2, y: 5 } });
    e = jouer(e, { type: 'passer', joueur: 0 });
    // L'adversaire reprend la main : il pioche, attaque, mais ne se déplace plus.
    expect(joueurAttendu(e)).toBe(1);
    erreur(e, { type: 'deplacer', joueur: 1, pion: b.uid, vers: { x: 5, y: 5 } });
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: a.uid, cible: { pion: cible.uid } });
    e = jouer(e, { type: 'choisir_deck', joueur: 1, deck: 'hera' }, { type: 'garder_carte', joueur: 1, index: 0 }, { type: 'passer', joueur: 1 });
    expect(e.joueurActif).toBe(0);
  });
});
