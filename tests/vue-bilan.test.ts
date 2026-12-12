// Dos des cartes de la main (vue filtrée) et bilan de fin de partie (moteur pur).

import { describe, expect, it } from 'vitest';
import { bilanVide, compterBilan } from '../src/moteur/bilan.ts';
import { compositionDeck, modele } from '../src/moteur/cartes.ts';
import { appliquer, creerPartie, rejouer } from '../src/moteur/partie.ts';
import { DECKS } from '../src/moteur/types.ts';
import type { Action, Deck, Etat, Evenement, OrdreBacASable } from '../src/moteur/types.ts';
import { etatPourIndices, evenementsPour, vuePour } from '../src/moteur/vue.ts';
import { donnerCarte, jouer, jouerAvec, partieLancee, poser, positionVide, REGLES_DES_TESTS } from './aide.ts';

const bac = (joueur: 0 | 1, ordre: OrdreBacASable): Action => ({ type: 'bac_a_sable', joueur, ordre });

/** Pioche du tour (tour par phases) : choisir un deck et garder la première carte. */
const piocher = (e: Etat, deck: Deck): Etat => jouer(e, { type: 'choisir_deck', joueur: e.joueurActif, deck }, { type: 'garder_carte', joueur: e.joueurActif, index: 0 });

describe('Origine des cartes', () => {
  it('chaque carte d’un deck porte ce deck, universelles comprises', () => {
    const e = creerPartie({ graine: 5 });
    for (const d of DECKS) {
      expect(e.decks[d]).toHaveLength(compositionDeck(d).length);
      expect(e.decks[d].every((c) => c.origine === d)).toBe(true);
      expect(e.decks[d].some((c) => modele(c.modele).deck === 'universelles')).toBe(true);
    }
  });

  it('ne change pas le rejeu : même graine et mêmes actions, même état', () => {
    const e = piocher(partieLancee(3, { bacASable: true }), 'renanda');
    const suite = jouer(e, bac(1, { op: 'main', modele: 'filitus-benediction', pour: 1 }));
    expect(rejouer(3, { ...REGLES_DES_TESTS, bacASable: true }, suite.historique)).toEqual(suite);
    expect(creerPartie({ graine: 9 })).toEqual(creerPartie({ graine: 9 }));
  });

  it('reste cachée avec la carte dans les évènements envoyés à l’adversaire', () => {
    const e = jouer(partieLancee(), { type: 'choisir_deck', joueur: 0, deck: 'hera' });
    const { evenements } = jouerAvec(e, { type: 'garder_carte', joueur: 0, index: 0 });
    for (const moi of [1, null] as const) {
      const garde = evenementsPour(evenements, moi).find((ev) => ev.type === 'carte_gardee');
      expect(garde).toEqual({ type: 'carte_gardee', joueur: 0, deck: 'hera', carte: { uid: '?', modele: '?' } });
    }
    const mienne = evenementsPour(evenements, 0).find((ev) => ev.type === 'carte_gardee');
    expect(mienne).toMatchObject({ carte: { origine: 'hera' } });
  });
});

describe('Vue : dos de la main (dosMain)', () => {
  it('a la longueur de la main, pour les deux joueurs et pour un spectateur', () => {
    const e = partieLancee(); // main de départ : 3 cartes de Khim Tay chacun
    for (const moi of [0, 1, null] as const) {
      const vue = vuePour(e, moi);
      for (const j of [0, 1] as const) {
        expect(vue.joueurs[j].dosMain).toHaveLength(vue.joueurs[j].tailleMain);
        expect(vue.joueurs[j].dosMain).toEqual(['khim_tay', 'khim_tay', 'khim_tay']);
      }
    }
  });

  it('gagne le deck choisi après une pioche', () => {
    const e = piocher(partieLancee(), 'renanda');
    expect(vuePour(e, 1).joueurs[0].dosMain).toEqual(['khim_tay', 'khim_tay', 'khim_tay', 'renanda']);
    expect(vuePour(e, 1).joueurs[1].dosMain).toEqual(['khim_tay', 'khim_tay', 'khim_tay']);
  });

  it('donne à une carte universelle le deck où elle a été piochée', () => {
    const e = structuredClone(partieLancee());
    const i = e.decks.hera.findIndex((c) => modele(c.modele).deck === 'universelles');
    e.decks.hera.unshift(...e.decks.hera.splice(i, 1)); // l'universelle sur le dessus du deck Héra
    const apres = piocher(e, 'hera');
    expect(modele(apres.joueurs[0].main.at(-1)!.modele).deck).toBe('universelles');
    expect(vuePour(apres, 1).joueurs[0].dosMain).toEqual(['khim_tay', 'khim_tay', 'khim_tay', 'hera']);
  });

  it('est triée dans l’ordre des decks, puis les cartes d’origine inconnue (« universelles »)', () => {
    let e = partieLancee(1, { bacASable: true, tailleMainMax: 10 });
    // Carte du bac à sable d'abord, puis pioches dans Renanda, Héra et Filitus, sur trois tours du joueur 0.
    e = jouer(e, bac(0, { op: 'main', modele: 'hera-guerrier', pour: 0 }));
    for (const deck of ['renanda', 'hera', 'filitus'] as const) {
      while (e.joueurActif !== 0 || e.phase !== 'pioche') e = e.phase === 'pioche' ? piocher(e, 'khim_tay') : jouer(e, { type: 'passer', joueur: e.joueurActif });
      e = piocher(e, deck);
    }
    const main = e.joueurs[0].main;
    expect(main.map((c) => c.origine ?? null)).toEqual(['khim_tay', 'khim_tay', 'khim_tay', null, 'renanda', 'hera', 'filitus']);
    const dos = vuePour(e, 1).joueurs[0].dosMain;
    expect(dos).toEqual(['khim_tay', 'khim_tay', 'khim_tay', 'hera', 'filitus', 'renanda', 'universelles']);
    expect(dos).toHaveLength(vuePour(e, 1).joueurs[0].tailleMain);
    // La même liste pour tous : elle ne dépend pas de celui qui regarde.
    expect(vuePour(e, 0).joueurs[0].dosMain).toEqual(dos);
    expect(vuePour(e, null).joueurs[0].dosMain).toEqual(dos);
  });

  it('ne révèle pas la main : ni modèle ni identifiant de carte dans la vue adverse', () => {
    const e = piocher(partieLancee(), 'hera');
    const texte = JSON.stringify(vuePour(e, 1).joueurs[0]);
    for (const c of e.joueurs[0].main) {
      expect(texte).not.toContain(`"${c.uid}"`);
      expect(texte).not.toContain(c.modele);
    }
  });

  it('une carte sans origine (test, ancienne sauvegarde) a le dos « universelles »', () => {
    const e = structuredClone(partieLancee());
    for (const c of e.joueurs[0].main) delete c.origine;
    donnerCarte(e, 0, 'filitus-guerrier');
    expect(vuePour(e, 1).joueurs[0].dosMain).toEqual(['universelles', 'universelles', 'universelles', 'universelles']);
  });

  it('etatPourIndices reconstruit toujours un état depuis la vue', () => {
    const e = piocher(partieLancee(), 'hera');
    const vue = vuePour(e, 0);
    const indices = etatPourIndices(vue);
    expect(indices.joueurs[0].main).toEqual(e.joueurs[0].main);
    expect(indices.joueurs[1].main).toEqual([]);
    expect(indices.decks.hera).toHaveLength(e.decks.hera.length);
    expect(vuePour(indices, 0).joueurs[0].dosMain).toEqual(vue.joueurs[0].dosMain);
  });
});

describe('Bilan de fin de partie', () => {
  it('compte les pions éliminés (Empereurs et jetons compris, pas les bâtiments) et les cartes jouées', () => {
    const evenements: Evenement[] = [
      { type: 'elimination', victime: 'p1', modele: 'filitus-guerrier', proprietaire: 0 },
      { type: 'elimination', victime: 'p2', modele: 'empereur', proprietaire: 1 },
      { type: 'elimination', victime: 'p3', modele: 'jeton-goule', proprietaire: 1 },
      { type: 'elimination', victime: 'b4', modele: 'filitus-forge-sacree', proprietaire: 0, batiment: true },
      { type: 'carte_jouee', joueur: 0, carte: { uid: 'c1', modele: 'filitus-guerrier' }, categorie: 'Pion', pion: 'p1' },
      { type: 'carte_jouee', joueur: 1, carte: { uid: 'c2', modele: 'filitus-benediction' }, categorie: 'Sort' },
      { type: 'carte_jouee', joueur: 1, carte: { uid: 'c3', modele: 'filitus-forge-sacree' }, categorie: 'Bâtiment', batiment: 'b4' },
      { type: 'fin_tour', joueur: 0 },
    ];
    const depart = bilanVide();
    const bilan = compterBilan(depart, evenements);
    expect(bilan).toEqual({ pionsElimines: 3, cartesJouees: 3 });
    expect(depart).toEqual({ pionsElimines: 0, cartesJouees: 0 }); // le bilan reçu n'est pas modifié
    expect(compterBilan(bilan, evenements)).toEqual({ pionsElimines: 6, cartesJouees: 6 });
    expect(compterBilan(bilan, [])).toEqual(bilan);
  });

  it('suit les évènements du moteur : un pion joué, puis éliminé avec un bâtiment', () => {
    const e = positionVide('jeu');
    const carte = donnerCarte(e, 0, 'filitus-guerrier');
    for (const [deck, n] of Object.entries(modele('filitus-guerrier').coutFaveurs)) e.joueurs[0].faveurs[deck as Deck] = Number(n);
    const pose = jouerAvec(e, { type: 'jouer_carte', joueur: 0, carte, case: { x: 0, y: 0 } });
    let bilan = compterBilan(bilanVide(), pose.evenements);
    expect(bilan).toEqual({ pionsElimines: 0, cartesJouees: 1 });

    // Un Guerrier (4 ATK) élimine une Goule (jeton, 1 PV) : une élimination de pion.
    const combat = positionVide('combat');
    const guerrier = poser(combat, 'filitus-guerrier', 0, 3, 3);
    const goule = poser(combat, 'jeton-goule', 1, 3, 4);
    const attaque = appliquer(combat, { type: 'attaquer', joueur: 0, pion: guerrier.uid, cible: { pion: goule.uid } });
    expect(attaque.evenements.some((ev) => ev.type === 'elimination')).toBe(true);
    bilan = compterBilan(bilan, attaque.evenements);
    expect(bilan).toEqual({ pionsElimines: 1, cartesJouees: 1 });
  });
});
