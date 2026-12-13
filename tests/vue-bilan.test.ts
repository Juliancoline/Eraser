// Dos des cartes de la main (vue filtrée) et bilan de fin de partie (moteur pur).

import { describe, expect, it } from 'vitest';
import { bilanVide, compterBilan } from '../src/moteur/bilan.ts';
import { modele } from '../src/moteur/cartes.ts';
import { appliquer, rejouer } from '../src/moteur/partie.ts';
import type { Action, Deck, Evenement, OrdreBacASable } from '../src/moteur/types.ts';
import { etatPourIndices, evenementsPour, vuePour } from '../src/moteur/vue.ts';
import { decksDesTests, donnerCarte, jouer, jouerAvec, nouvellePartie, partieLancee, poser, positionVide, REGLES_DES_TESTS } from './aide.ts';

const bac = (joueur: 0 | 1, ordre: OrdreBacASable): Action => ({ type: 'bac_a_sable', joueur, ordre });

describe('Vue : main et deck de chaque joueur', () => {
  it('le dos de chaque carte en main porte la divinité de son deck pour son propriétaire, et aucune couleur pour les autres', () => {
    const e = partieLancee(); // decks de départ Khim Tay (joueur 1) et Héra (joueur 2), 7 cartes chacun
    const divinites = ['khim_tay', 'hera'] as const;
    for (const moi of [0, 1, null] as const) {
      const vue = vuePour(e, moi);
      for (const j of [0, 1] as const) {
        expect(vue.joueurs[j].dosMain).toEqual(Array(7).fill(j === moi ? divinites[j] : null));
        expect(vue.construits.divinites[j]).toBe(j === moi ? divinites[j] : null);
      }
    }
    // La partie finie, tout se révèle.
    const finie = vuePour(jouer(e, { type: 'abandonner', joueur: 0 }), 1);
    expect(finie.construits.divinites).toEqual(['khim_tay', 'hera']);
    expect(finie.options.decksConstruits![0].nom).toBeTruthy();
  });

  it('se rejoue à l’identique : même graine et mêmes actions, même état', () => {
    const e = jouer(partieLancee(3, { bacASable: true }), { type: 'piocher', joueur: 0 });
    const suite = jouer(e, bac(1, { op: 'main', modele: 'filitus-benediction', pour: 1 }));
    expect(rejouer(3, { ...REGLES_DES_TESTS, decksConstruits: decksDesTests(), bacASable: true }, suite.historique)).toEqual(suite);
    expect(nouvellePartie(9)).toEqual(nouvellePartie(9));
  });

  it('la carte piochée reste cachée dans les évènements envoyés à l’adversaire', () => {
    const { evenements } = jouerAvec(partieLancee(), { type: 'piocher', joueur: 0 });
    for (const moi of [1, null] as const) {
      const garde = evenementsPour(evenements, moi).find((ev) => ev.type === 'carte_gardee');
      expect(garde).toEqual({ type: 'carte_gardee', joueur: 0, deck: null, carte: { uid: '?', modele: '?' } });
    }
    expect(evenementsPour(evenements, 0).find((ev) => ev.type === 'carte_gardee')).not.toMatchObject({ carte: { modele: '?' } });
  });

  it('ne révèle ni la main ni le deck : ni modèle ni identifiant de carte dans la vue adverse', () => {
    const e = jouer(partieLancee(), { type: 'piocher', joueur: 0 });
    const vue = vuePour(e, 1);
    const texte = JSON.stringify(vue.joueurs[0]);
    for (const c of e.joueurs[0].main) {
      expect(texte).not.toContain(`"${c.uid}"`);
      expect(texte).not.toContain(c.modele);
    }
    const tout = JSON.stringify(vue);
    for (const c of e.construits.piles[0].slice(0, 10)) expect(tout).not.toContain(`"${c.uid}"`);
    expect(vue.construits.piles).toEqual([e.construits.piles[0].length, e.construits.piles[1].length]);
    // Ni la liste des cartes du deck adverse, ni son nom, ni sa divinité (étape 7).
    expect(vue.options.decksConstruits![0]).toMatchObject({ cartes: [], divinite: null });
    expect(vue.options.decksConstruits![0].nom).toBeUndefined();
    expect(vue.options.decksConstruits![1].cartes.length).toBeGreaterThan(0);
  });

  it('etatPourIndices reconstruit toujours un état depuis la vue', () => {
    const e = jouer(partieLancee(), { type: 'piocher', joueur: 0 });
    const vue = vuePour(e, 0);
    const indices = etatPourIndices(vue);
    expect(indices.joueurs[0].main).toEqual(e.joueurs[0].main);
    expect(indices.joueurs[1].main).toEqual([]);
    expect(indices.construits.piles[0]).toHaveLength(e.construits.piles[0].length);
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
