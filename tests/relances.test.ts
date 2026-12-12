// Règles demandées par Julian le 10/12/2026 : faveur du deck choisi à la pioche du tour, pioche avant toute autre
// action, relances (« reroll ») de la pioche, main de départ d'un coup, Empereurs à 10 PV.
// Ces tests utilisent les règles par défaut (et non celles des tests des cartes).

import { describe, expect, it } from 'vitest';
import { appliquer, creerPartie, joueurAttendu, piocheARester } from '../src/moteur/partie.ts';
import { optionsSauvegardees, REGLES_PAR_DEFAUT } from '../src/moteur/regles.ts';
import { vuePour } from '../src/moteur/vue.ts';
import { ErreurRegle } from '../src/moteur/types.ts';
import type { Action, Etat } from '../src/moteur/types.ts';
import { donnerCapacite, donnerCarte, jouer, poser, poserBatiment, TEMOIN } from './aide.ts';

const erreur = (etat: Etat, action: Action, message?: RegExp) => expect(() => appliquer(etat, action)).toThrow(message ?? ErreurRegle);

/** Partie aux règles par défaut, Empereurs placés, mains de départ à faire (joueur 0 d'abord). */
function miseEnPlace(graine = 4): Etat {
  const e = creerPartie({ graine, options: { premierJoueur: 0 } });
  return jouer(e,
    { type: 'placer_empereurs', joueur: 0, vrai: { x: 3, y: 0 }, faux: { x: 4, y: 0 } },
    { type: 'placer_empereurs', joueur: 1, vrai: { x: 3, y: 7 }, faux: { x: 4, y: 7 } });
}

/** Mains de départ faites (Khim Tay), tour 1 du joueur 0. */
function premierTour(graine = 4): Etat {
  let e = miseEnPlace(graine);
  while (e.phase === 'pioche_depart') {
    const j = e.joueurActif;
    e = jouer(e, { type: 'choisir_deck', joueur: j, deck: 'khim_tay' }, { type: 'garder_carte', joueur: j, index: 0 });
  }
  return e;
}

describe('Règles par défaut', () => {
  it('Empereurs à 10 PV, 2 relances au départ', () => {
    expect(REGLES_PAR_DEFAUT.empereur.pv).toBe(10);
    const e = miseEnPlace();
    expect(e.pions.filter((p) => p.empereur).map((p) => [p.pv, p.pvMax])).toEqual([[10, 10], [10, 10], [10, 10], [10, 10]]);
    expect(e.joueurs.map((j) => j.rerolls)).toEqual([2, 2]);
    expect(vuePour(e, 1).joueurs.map((j) => j.rerolls)).toEqual([2, 2]);
  });

  it('main de départ : le premier joueur fait ses 3 pioches d\'un coup, puis le second', () => {
    let e = miseEnPlace();
    const ordre: number[] = [];
    while (e.phase === 'pioche_depart') {
      ordre.push(e.joueurActif);
      e = jouer(e, { type: 'choisir_deck', joueur: e.joueurActif, deck: 'renanda' }, { type: 'garder_carte', joueur: e.joueurActif, index: 0 });
    }
    expect(ordre).toEqual([0, 0, 0, 1, 1, 1]);
    // Chaque pioche de la main de départ donne aussi 1 faveur du deck choisi.
    expect(e.joueurs.map((j) => j.faveurs.renanda)).toEqual([3, 3]);
    expect(e).toMatchObject({ tour: 1, joueurActif: 0, phase: 'jeu' });
  });
});

describe('Pioche du tour', () => {
  it('donne 1 faveur du deck choisi', () => {
    let e = premierTour();
    const avant = structuredClone(e.joueurs[0].faveurs);
    e = jouer(e, { type: 'choisir_deck', joueur: 0, deck: 'filitus' });
    expect(e.joueurs[0].faveurs).toEqual(avant); // gagnée en gardant la carte
    const { etat, evenements } = appliquer(e, { type: 'garder_carte', joueur: 0, index: 1 });
    expect(etat.joueurs[0].faveurs).toEqual({ ...avant, filitus: avant.filitus + 1 });
    expect(evenements).toContainEqual({ type: 'gain', joueur: 0, ressource: 'filitus', valeur: 1 });
  });

  it('se fait avant toute autre action du tour', () => {
    let e = premierTour();
    const merc = poser(e, TEMOIN, 0, 0, 1);
    e.joueurs[0].dollars = 10;
    const carte = donnerCarte(e, 0, 'universelles-mercenaire');
    const caserne = poserBatiment(e, 'universelles-caserne', 0, 6);
    expect(piocheARester(e)).toBe(true);
    erreur(e, { type: 'deplacer', joueur: 0, pion: merc.uid, vers: { x: 0, y: 3 } }, /Piochez d'abord/);
    erreur(e, { type: 'jouer_carte', joueur: 0, carte, case: { x: 1, y: 0 } }, /Piochez d'abord/);
    erreur(e, { type: 'ameliorer', joueur: 0, batiment: caserne.uid }, /Piochez d'abord/);
    erreur(e, { type: 'activer', joueur: 0, source: caserne.uid }, /Piochez d'abord/);
    erreur(e, { type: 'passer', joueur: 0 }, /Piochez d'abord/);
    e = jouer(e, { type: 'choisir_deck', joueur: 0, deck: 'hera' }, { type: 'garder_carte', joueur: 0, index: 0 });
    e = jouer(e,
      { type: 'deplacer', joueur: 0, pion: merc.uid, vers: { x: 0, y: 3 } },
      { type: 'jouer_carte', joueur: 0, carte, case: { x: 1, y: 0 } },
      { type: 'ameliorer', joueur: 0, batiment: caserne.uid },
      { type: 'passer', joueur: 0 });
    expect(e).toMatchObject({ joueurActif: 1, tour: 2 });
  });

  it('les bâtiments produisent avant la pioche : une relance produite sert dès ce tour', () => {
    let e = premierTour();
    const b = poserBatiment(e, 'khim-tay-comptoir-des-augures', 1, 0);
    donnerCapacite(e, b, { declencheur: 'debut_tour', effets: [{ brique: 'gagner', ressource: 'reroll', valeur: 1 }] });
    e.joueurs[1].rerolls = 0;
    e = jouer(e, { type: 'choisir_deck', joueur: 0, deck: 'hera' }, { type: 'garder_carte', joueur: 0, index: 0 }, { type: 'passer', joueur: 0 });
    expect(e.joueurs[1].rerolls).toBe(1);
    e = jouer(e, { type: 'choisir_deck', joueur: 1, deck: 'hera' }, { type: 'relancer', joueur: 1 });
    expect(e.joueurs[1].rerolls).toBe(0);
  });

  it('Marionnettes de chair : le lanceur déplace d\'abord, puis l\'adversaire pioche avant le reste', () => {
    let e = premierTour();
    const a = poser(e, TEMOIN, 1, 2, 6);
    const cible = poser(e, TEMOIN, 0, 2, 4);
    e = jouer(e, { type: 'choisir_deck', joueur: 0, deck: 'hera' }, { type: 'garder_carte', joueur: 0, index: 0 });
    // La carte Marionnettes de chair a changé d'effet (vos pions avancent de 3 cases) : le contrôle des déplacements
    // adverses, gardé dans le moteur, est armé ici directement pour le prochain tour adverse.
    e.marionnettes = { lanceur: 0, tour: e.tour + 1, fini: false };
    e = jouer(e, { type: 'passer', joueur: 0 });
    expect(joueurAttendu(e)).toBe(0);
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: a.uid, vers: { x: 2, y: 5 } }, { type: 'passer', joueur: 0 });
    expect(joueurAttendu(e)).toBe(1);
    erreur(e, { type: 'attaquer', joueur: 1, pion: a.uid, cible: { pion: cible.uid } }, /Piochez d'abord/);
    e = jouer(e, { type: 'choisir_deck', joueur: 1, deck: 'hera' }, { type: 'garder_carte', joueur: 1, index: 0 });
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: a.uid, cible: { pion: cible.uid } });
    expect(e.pions.find((p) => p.uid === cible.uid)?.pv ?? 0).toBeLessThan(cible.pv);
  });
});

describe('Relances (reroll)', () => {
  it('pendant la main de départ : les cartes regardées vont sous le deck, trois nouvelles sont tirées', () => {
    let e = miseEnPlace();
    e = jouer(e, { type: 'choisir_deck', joueur: 0, deck: 'hera' });
    const premieres = e.pioche!.cartes.map((c) => c.uid);
    const suivantes = e.decks.hera.slice(0, 3).map((c) => c.uid);
    const { etat, evenements } = appliquer(e, { type: 'relancer', joueur: 0 });
    expect(etat.pioche!.cartes.map((c) => c.uid)).toEqual(suivantes);
    expect(etat.decks.hera.slice(-3).map((c) => c.uid)).toEqual(premieres);
    expect(etat.decks.hera.length + etat.pioche!.cartes.length).toBe(e.decks.hera.length + 3);
    expect(etat.joueurs[0].rerolls).toBe(1);
    expect(evenements).toEqual([{ type: 'relance', joueur: 0, deck: 'hera', nombre: 3 }]);
    // L'adversaire ne voit pas les nouvelles cartes.
    expect(vuePour(etat, 1).pioche).toMatchObject({ nombre: 3, cartes: null });
  });

  it('se cumulent, se dépensent une à une, et sont refusées sans pioche en cours ou sans relance', () => {
    let e = premierTour();
    erreur(e, { type: 'relancer', joueur: 0 }, /Aucune pioche/);
    e = jouer(e, { type: 'choisir_deck', joueur: 0, deck: 'renanda' }, { type: 'relancer', joueur: 0 }, { type: 'relancer', joueur: 0 });
    expect(e.joueurs[0].rerolls).toBe(0);
    erreur(e, { type: 'relancer', joueur: 0 }, /plus de Prière/);
    erreur(e, { type: 'relancer', joueur: 1 });
    // Garder une carte après une relance donne toujours la faveur du deck.
    const avant = e.joueurs[0].faveurs.renanda;
    e = jouer(e, { type: 'garder_carte', joueur: 0, index: 2 });
    expect(e.joueurs[0].faveurs.renanda).toBe(avant + 1);
    // Bac à sable : on peut s'en donner.
    let f = creerPartie({ graine: 2, options: { bacASable: true } });
    f = jouer(f, { type: 'bac_a_sable', joueur: 0, ordre: { op: 'ressources', pour: 1, rerolls: 3 } });
    expect(f.joueurs[1].rerolls).toBe(5);
  });

  it('une partie sauvegardée avant ces règles les garde comme avant', () => {
    const anciennes = optionsSauvegardees({ ...REGLES_PAR_DEFAUT, empereur: { ...REGLES_PAR_DEFAUT.empereur, pv: 5 } } as never);
    expect(anciennes).toMatchObject({ empereur: { pv: 5 } });
    const sansCles = optionsSauvegardees({ tourLibre: true });
    expect(sansCles).toMatchObject({ faveurALaPioche: 0, faveurMainDepart: false, rerollsDepart: 0, piocheDepartALaSuite: false, piocheAvantTout: false });
  });
});
