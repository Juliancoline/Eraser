// Decks construits (demande de Julian du 12/12/2026, seul mode de jeu depuis le même soir) : chaque joueur a son deck (3 / 2 / 1 exemplaires selon la rareté) et sa divinité, qui lui donne 1 faveur par
// tour ; 7 cartes au départ avec un mulligan, puis 1 carte par tour, toujours dans son propre deck ; deck vide :
// fatigue.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { appliquer, creerPartie, piocheARester } from '../src/moteur/partie.ts';
import { MODELES } from '../src/moteur/cartes.ts';
import { evenementsPour, vuePour } from '../src/moteur/vue.ts';
import { ErreurRegle } from '../src/moteur/types.ts';
import type { Action, DeckConstruit, Etat, OptionsRegles } from '../src/moteur/types.ts';
import { jouerPartieIA } from '../src/simulation/partie.ts';
import { REGLES_PAR_DEFAUT } from '../src/moteur/regles.ts';
import { donnerCarte, jouer, jouerAvec, poser } from './aide.ts';

/** Taille d'un deck (40 cartes depuis le 15/12/2026). */
const TAILLE = REGLES_PAR_DEFAUT.tailleDeck.max;
const fois = <T,>(n: number, id: T): T[] => Array.from({ length: n }, () => id);
/** Deck du joueur 1 : surtout Khim Tay, un peu d'Héra et 2 cartes universelles. Deck du joueur 2 : Héra seul. */
/** Complète un deck jusqu'à 40 cartes (TAILLE) avec 3 exemplaires des cartes communes de ce deck qu'il n'a pas encore. */
function completer(debut: string[], deck: string): string[] {
  const autres = [...MODELES.values()].filter((m) => m.deck === deck && m.rarete === 'Commun' && !m.recompense && !debut.includes(m.id)).map((m) => m.id).sort();
  const cartes = [...debut];
  for (const id of autres) for (let i = 0; i < 3 && cartes.length < TAILLE; i++) cartes.push(id);
  return cartes;
}
const CARTES_A = completer([
  ...['khim-tay-chevalier', 'khim-tay-guerrier', 'khim-tay-archer', 'khim-tay-mur', 'hera-guerrier', 'hera-archer'].flatMap((id) => fois(3, id)),
  ...fois(2, 'universelles-mercenaire'),
], 'khim_tay');
const CARTES_B = completer([
  ...['hera-chevalier', 'hera-guerrier', 'hera-archer', 'hera-repandeur-de-peste', 'hera-mur', 'hera-tour'].flatMap((id) => fois(3, id)),
  ...fois(2, 'hera-chair-recousue'),
], 'hera');
const DECK_A: DeckConstruit = { cartes: CARTES_A, divinite: 'khim_tay' };
const DECK_B: DeckConstruit = { cartes: CARTES_B, divinite: 'hera' };

const erreur = (etat: Etat, action: Action, message?: RegExp) => expect(() => appliquer(etat, action)).toThrow(message ?? ErreurRegle);

function nouvelle(options: Partial<OptionsRegles> = {}, graine = 3): Etat {
  return creerPartie({ graine, options: { decksConstruits: [DECK_A, DECK_B], premierJoueur: 0, ...options } });
}

/** Empereurs placés : la main de départ est distribuée, le mulligan est attendu. */
function apresPlacement(options: Partial<OptionsRegles> = {}): Etat {
  return jouer(nouvelle(options),
    { type: 'placer_empereurs', joueur: 0, vrai: { x: 3, y: 0 }, faux: { x: 4, y: 0 } },
    { type: 'placer_empereurs', joueur: 1, vrai: { x: 3, y: 7 }, faux: { x: 4, y: 7 } });
}

/** Les deux joueurs gardent leur main : le tour 1 du joueur 1 commence. */
const partieCommencee = (options: Partial<OptionsRegles> = {}) => jouer(apresPlacement(options),
  { type: 'mulligan', joueur: 0, cartes: [] }, { type: 'mulligan', joueur: 1, cartes: [] });

describe('Decks construits', () => {
  it('crée un deck mélangé par joueur, avec sa divinité', () => {
    const e = nouvelle();
    expect(e.construits.piles[0]).toHaveLength(TAILLE);
    expect([...e.construits.piles[1].map((c) => c.modele)].sort()).toEqual([...CARTES_B].sort());
    expect([...e.construits.piles[0].map((c) => c.modele)].sort()).toEqual([...CARTES_A].sort());
    expect(e.construits.divinites).toEqual(['khim_tay', 'hera']);
    // Le mélange dépend de la graine.
    expect(nouvelle({}, 3).construits.piles[0].map((c) => c.modele)).toEqual(e.construits.piles[0].map((c) => c.modele));
  });

  it('refuse une carte inconnue, un deck vide ou sans divinité', () => {
    const avec = (a: DeckConstruit) => () => creerPartie({ graine: 1, options: { decksConstruits: [a, DECK_B] } });
    expect(avec({ cartes: ['inconnue'], divinite: 'hera' })).toThrow(/inconnue/);
    expect(avec({ cartes: [], divinite: 'hera' })).toThrow(/vide/);
    expect(avec({ cartes: CARTES_A, divinite: 'universelles' as never })).toThrow(/divinité/);
  });

  it('40 cartes exactement (décision de Julian du 15/12/2026 ; 60 depuis le 13/12/2026)', () => {
    expect(TAILLE).toBe(40);
    const avec = (cartes: string[]) => () => creerPartie({ graine: 1, options: { decksConstruits: [{ cartes, divinite: 'khim_tay' }, DECK_B] } });
    expect(avec(CARTES_A.slice(0, 39))).toThrow(/39 cartes : il en faut 40\./);
    expect(avec([...CARTES_A, ...completer([], 'renanda').slice(0, 1)])).toThrow(/41 cartes : il en faut 40\./);
    expect(avec(CARTES_A)).not.toThrow();
    // L'option garde une fourchette, pour passer à « de 40 à 60 » si Julian le décide.
    expect(() => creerPartie({ graine: 1, options: { decksConstruits: [{ cartes: CARTES_A.slice(0, 39), divinite: 'khim_tay' }, DECK_B], tailleDeck: { min: 40, max: 60 } } })).toThrow(/il en faut de 40 à 60/);
  });

  it('au plus 3 exemplaires d\'une carte commune, 2 d\'une rare, 1 d\'une épique ; aucune autre limite', () => {
    // Taille du deck libre ici, pour ne vérifier que les exemplaires.
    const avec = (cartes: string[]) => () => creerPartie({ graine: 1, options: { decksConstruits: [{ cartes, divinite: 'renanda' }, DECK_B], tailleDeck: { min: 1, max: 80 } } });
    expect(avec(fois(4, 'khim-tay-chevalier'))).toThrow(/plus de 3 exemplaires/);
    expect(avec(fois(3, 'khim-tay-interdit'))).toThrow(/plus de 2 exemplaires/);
    expect(avec(fois(2, 'universelles-conseil-de-guerre'))).toThrow(/plus de 1 exemplaire/);
    // Des épiques de toutes les divinités, chacune en un exemplaire, et une divinité qui n'est pas celle des cartes.
    expect(avec(['khim-tay-dalpha-enfant-de-la-destruction', 'khim-tay-saa-vie', 'universelles-conseil-de-guerre', ...fois(2, 'khim-tay-interdit')])).not.toThrow();
  });

  it('un deck libre (parties sauvegardées avant l\'étape 5) échappe aux limites de taille et d\'exemplaires, pas aux cartes inconnues', () => {
    const libre = (cartes: string[]): DeckConstruit => ({ cartes, divinite: 'hera', nom: 'Essai', libre: true });
    const e = creerPartie({ graine: 1, options: { decksConstruits: [libre(fois(5, 'hera-guerrier')), DECK_B] } });
    expect(e.construits.piles[0]).toHaveLength(5);
    expect(() => creerPartie({ graine: 1, options: { decksConstruits: [libre(['inconnue']), DECK_B] } })).toThrow(/inconnue/);
    expect(() => creerPartie({ graine: 1, options: { decksConstruits: [libre([]), DECK_B] } })).toThrow(/vide/);
  });

  it('distribue 7 cartes à chacun après le placement des Empereurs, puis attend le mulligan du premier joueur', () => {
    const e = apresPlacement();
    expect(e.phase).toBe('pioche_depart');
    expect(e.joueurs[0].main).toHaveLength(7);
    expect(e.joueurs[1].main).toHaveLength(7);
    expect(e.construits.piles[0]).toHaveLength(TAILLE - 7);
    expect(e.construits.mulligan).toEqual([true, true]);
    expect(e.joueurActif).toBe(0);
    erreur(e, { type: 'mulligan', joueur: 1, cartes: [] }, /pas votre tour/);
    erreur(e, { type: 'piocher', joueur: 0 });
  });

  it('mulligan : les cartes choisies retournent dans le deck, mélangé, et autant de nouvelles arrivent', () => {
    let e = apresPlacement();
    const rendues = e.joueurs[0].main.slice(0, 2).map((c) => c.uid);
    const { etat, evenements } = jouerAvec(e, { type: 'mulligan', joueur: 0, cartes: rendues });
    e = etat;
    expect(e.joueurs[0].main).toHaveLength(7);
    expect(evenements.find((ev) => ev.type === 'mulligan')).toMatchObject({ rendues: [{ uid: rendues[0] }, { uid: rendues[1] }] });
    expect(e.construits.piles[0]).toHaveLength(TAILLE - 7);
    expect(e.construits.mulligan).toEqual([false, true]);
    expect(e.joueurActif).toBe(1);
    // L'adversaire voit le nombre de cartes, pas lesquelles.
    const vu = evenementsPour(evenements, 1).find((ev) => ev.type === 'mulligan');
    expect(vu).toMatchObject({ rendues: [{ modele: '?' }, { modele: '?' }], recues: [{ modele: '?' }, { modele: '?' }] });
    // Un seul mulligan, et seulement avec ses propres cartes.
    erreur(e, { type: 'mulligan', joueur: 1, cartes: [rendues[0]] }, /pas dans votre main/);
  });

  it('faveur de la divinité de l\'Empereur au début du tour (rétablie le 15/12/2026) ; la pioche n\'en donne pas', () => {
    let e = partieCommencee();
    expect(e).toMatchObject({ phase: 'jeu', tour: 1, joueurActif: 0 });
    // Sans Empereur choisi, chaque deck a celui de sa divinité : Khim Tay pour le joueur 1, Héra pour le joueur 2.
    expect(e.joueurs[0].faveurs).toEqual({ khim_tay: 1, hera: 0, filitus: 0, renanda: 0 });
    expect(e.joueurs[0].dollars).toBe(1);
    expect(e.joueurs[1].faveurs.hera).toBe(0);
    e = jouer(e, { type: 'piocher', joueur: 0 });
    expect(e.joueurs[0].faveurs).toEqual({ khim_tay: 1, hera: 0, filitus: 0, renanda: 0 });
    e.joueurs[0].main = [];
    e = jouer(e, { type: 'passer', joueur: 0 });
    expect(e.joueurs[1].faveurs.hera).toBe(1);
  });

  it('la faveur suit la divinité de l\'Empereur, pas celle du deck', () => {
    const empereurHera = [...MODELES.values()].find((m) => m.empereur && m.deck === 'hera')!.id;
    const e = jouer(jouer(creerPartie({ graine: 3, options: { decksConstruits: [{ ...DECK_A, empereur: empereurHera }, DECK_B], premierJoueur: 0 } }),
      { type: 'placer_empereurs', joueur: 0, vrai: { x: 3, y: 0 }, faux: { x: 4, y: 0 } },
      { type: 'placer_empereurs', joueur: 1, vrai: { x: 3, y: 7 }, faux: { x: 4, y: 7 } }),
      { type: 'mulligan', joueur: 0, cartes: [] }, { type: 'mulligan', joueur: 1, cartes: [] });
    expect(e.joueurs[0].faveurs).toEqual({ khim_tay: 0, hera: 1, filitus: 0, renanda: 0 });
  });

  it('option faveurDiviniteParTour à 0 (parties du 13/12/2026 au 15/12/2026) : seuls les PO arrivent', () => {
    const e = partieCommencee({ faveurDiviniteParTour: 0 });
    expect(e.joueurs[0].faveurs).toEqual({ khim_tay: 0, hera: 0, filitus: 0, renanda: 0 });
    expect(e.joueurs[0].dollars).toBe(1);
  });

  it('deck vide : fatigue, chacun de ses Empereurs subit 1 dégât au début de son tour', () => {
    let e = jouer(partieCommencee(), { type: 'piocher', joueur: 0 });
    e.joueurs[0].main = [];
    e.construits.piles[1] = [];
    const { etat, evenements } = jouerAvec(e, { type: 'passer', joueur: 0 });
    const empereurs = (j: number) => etat.pions.filter((p) => p.empereur && p.proprietaire === j).map((p) => p.pvMax - p.pv);
    expect(empereurs(1)).toEqual([1, 1]);
    expect(empereurs(0)).toEqual([0, 0]);
    expect(evenements.filter((ev) => ev.type === 'degats' && ev.raison === 'fatigue')).toHaveLength(2);
    // La fatigue peut faire perdre la partie.
    const fin = structuredClone(e);
    for (const p of fin.pions.filter((x) => x.proprietaire === 1 && x.empereur)) p.pv = 1;
    expect(jouer(fin, { type: 'passer', joueur: 0 }).resultat?.vainqueur).toBe(0);
  });

  it('sans mulligan, le premier tour commence dès la distribution (et sa pioche se fait toute seule)', () => {
    const e = apresPlacement({ mulligan: false });
    expect(e).toMatchObject({ phase: 'jeu', tour: 1, piocheFaite: true });
    expect(e.joueurs[0].main).toHaveLength(8);
  });

  it('pioche automatique : au début de chaque tour, la carte du dessus va dans la main, sans clic', () => {
    const avant = apresPlacement({ premierJoueur: 0 });
    const dessus = avant.construits.piles[0][0];
    const { etat, evenements } = jouerAvec(jouer(avant, { type: 'mulligan', joueur: 0, cartes: [] }), { type: 'mulligan', joueur: 1, cartes: [] });
    let e = etat;
    expect(e).toMatchObject({ tour: 1, joueurActif: 0, phase: 'jeu', piocheFaite: true, pioche: null });
    expect(e.joueurs[0].main).toHaveLength(8);
    expect(e.joueurs[0].main.at(-1)).toEqual(dessus);
    expect(evenements.some((ev) => ev.type === 'carte_gardee' && ev.joueur === 0)).toBe(true);
    expect(piocheARester(e)).toBe(false);
    // Un « piocher » de trop (historique d'une partie d'avant) ne change rien.
    expect(appliquer(e, { type: 'piocher', joueur: 0 }).etat).toBe(e);
    // Le tour adverse pioche aussi tout seul, dès la fin du tour.
    e.joueurs[0].main = [];
    const dessusAdverse = e.construits.piles[1][0];
    e = jouer(e, { type: 'passer', joueur: 0 });
    expect(e).toMatchObject({ joueurActif: 1, piocheFaite: true });
    expect(e.joueurs[1].main.at(-1)).toEqual(dessusAdverse);
  });

  it('pioche automatique avec Voyance : les cartes regardées attendent qu\'on en garde une', () => {
    let e = partieCommencee({ premierJoueur: 0 });
    e.joueurs[0].main = [];
    poser(e, 'khim-tay-oracle-de-l-empire', 1, 5, 6); // Voyance pour le joueur 1
    e = jouer(e, { type: 'passer', joueur: 0 });
    expect(e.joueurActif).toBe(1);
    expect(e.pioche?.cartes).toHaveLength(3);
    expect(e.piocheFaite).toBe(false);
    e = jouer(e, { type: 'garder_carte', joueur: 1, index: 1 });
    expect(e).toMatchObject({ pioche: null, piocheFaite: true });
  });

  it('pioche au clic (option piocheAuto désactivée, parties d\'avant) : la carte du dessus de son propre deck, sans choix', () => {
    let e = partieCommencee({ piocheAuto: false });
    expect(piocheARester(e)).toBe(true);
    const dessus = e.construits.piles[0][0];
    const faveurs = { ...e.joueurs[0].faveurs };
    e = jouer(e, { type: 'piocher', joueur: 0 });
    expect(e.pioche).toBeNull();
    expect(e.joueurs[0].main.at(-1)).toEqual(dessus);
    expect(e.construits.piles[0]).toHaveLength(TAILLE - 8);
    expect(e.construits.piles[1]).toHaveLength(TAILLE - 7);
    expect(e.joueurs[0].faveurs).toEqual(faveurs);
  });

  it('un deck vide ne se pioche plus : le tour peut finir sans pioche', () => {
    const e = partieCommencee();
    e.construits.piles[0] = [];
    expect(piocheARester(e)).toBe(false);
    expect(jouer(e, { type: 'passer', joueur: 0 }).joueurActif).toBe(1);
  });

  it('« piochez 2 cartes de decks aléatoires » (Moisson) pioche dans son propre deck', () => {
    let e = jouer(partieCommencee(), { type: 'piocher', joueur: 0 });
    e.joueurs[0].faveurs.khim_tay = 10;
    const carte = donnerCarte(e, 0, 'khim-tay-presage');
    const [a, b] = e.construits.piles[0];
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte });
    expect(e.joueurs[0].main.slice(-2)).toEqual([a, b]);
    expect(e.construits.piles[0]).toHaveLength(TAILLE - 10);
    expect(e.construits.piles[1]).toHaveLength(TAILLE - 7);
  });

  describe('Main pleine (demande de Julian du 14/12/2026, comme Hearthstone)', () => {
    /** Remplit la main du joueur jusqu'à 10 cartes. */
    const remplir = (e: Etat, j: 0 | 1) => { while (e.joueurs[j].main.length < e.options.tailleMainMax) donnerCarte(e, j, 'hera-saignee'); };

    it('la carte piochée avec une main de 10 cartes est détruite, montrée aux deux joueurs, et va au cimetière', () => {
      let e = partieCommencee({ premierJoueur: 0 });
      remplir(e, 1);
      const dessus = e.construits.piles[1][0];
      const { etat, evenements } = jouerAvec(e, { type: 'passer', joueur: 0 });
      e = etat;
      expect(e).toMatchObject({ joueurActif: 1, phase: 'jeu', piocheFaite: true });
      expect(e.joueurs[1].main).toHaveLength(10);
      expect(e.joueurs[1].cimetiere.at(-1)).toEqual(dessus);
      const detruite = { type: 'carte_detruite', joueur: 1, carte: dessus, origine: 'pioche' };
      expect(evenements).toContainEqual(detruite);
      // L'adversaire voit quelle carte est détruite.
      expect(evenementsPour(evenements, 0)).toContainEqual(detruite);
      expect(evenements.some((ev) => ev.type === 'carte_gardee')).toBe(false);
    });

    it('plus de défausse à la fin du tour, même au-delà de 10 cartes', () => {
      let e = partieCommencee({ premierJoueur: 0 });
      while (e.joueurs[0].main.length < 12) donnerCarte(e, 0, 'hera-saignee');
      e = jouer(e, { type: 'passer', joueur: 0 });
      expect(e).toMatchObject({ joueurActif: 1, phase: 'jeu' });
      expect(e.joueurs[0].main).toHaveLength(12);
    });

    it('avec Voyance et une main pleine, pas de choix : la carte du dessus est détruite', () => {
      let e = partieCommencee({ premierJoueur: 0 });
      poser(e, 'khim-tay-oracle-de-l-empire', 1, 5, 6); // Voyance pour le joueur 1
      remplir(e, 1);
      const dessus = e.construits.piles[1][0];
      e = jouer(e, { type: 'passer', joueur: 0 });
      expect(e).toMatchObject({ joueurActif: 1, pioche: null, piocheFaite: true });
      expect(e.joueurs[1].cimetiere.at(-1)).toEqual(dessus);
    });

    it('une pioche d\'effet remplit la main puis détruit les cartes en trop', () => {
      let e = partieCommencee({ premierJoueur: 0 });
      e.joueurs[0].faveurs.khim_tay = 10;
      const carte = donnerCarte(e, 0, 'khim-tay-presage');
      while (e.joueurs[0].main.length < e.options.tailleMainMax) donnerCarte(e, 0, 'hera-saignee');
      const [a, b] = e.construits.piles[0];
      const { etat, evenements } = jouerAvec(e, { type: 'jouer_carte', joueur: 0, carte });
      e = etat;
      // Présage a quitté la main : la première carte y entre (10 cartes), la seconde est détruite.
      expect(e.joueurs[0].main).toHaveLength(10);
      expect(e.joueurs[0].main.at(-1)).toEqual(a);
      expect(e.joueurs[0].cimetiere).toContainEqual(b);
      expect(evenements).toContainEqual({ type: 'carte_detruite', joueur: 0, carte: b, origine: 'pioche' });
    });
  });

  it('Conseil de guerre prend le premier pion, le premier sort et le premier bâtiment de son deck', () => {
    let e = jouer(partieCommencee(), { type: 'piocher', joueur: 0 });
    e.joueurs[0].dollars = 20;
    e.joueurs[0].main = []; // la main de 8 cartes serait pleine avant la 3e carte trouvée
    const avant = e.construits.piles[0].length;
    const carte = donnerCarte(e, 0, 'universelles-conseil-de-guerre');
    const main = e.joueurs[0].main.length - 1;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte });
    expect(e.construits.piles[0]).toHaveLength(avant - 3);
    const nouvelles = e.joueurs[0].main.slice(main).map((c) => MODELES.get(c.modele)!.categorie);
    expect(nouvelles).toEqual(['Pion', 'Sort', 'Bâtiment']);
  });

  it('Interdit : l\'adversaire ne fait pas la pioche de son prochain tour, puis pioche de nouveau', () => {
    let e = jouer(partieCommencee(), { type: 'piocher', joueur: 0 });
    e.joueurs[0].faveurs.khim_tay = 10;
    const carte = donnerCarte(e, 0, 'khim-tay-interdit');
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte });
    e.joueurs[0].main = []; // pas de défausse de fin de tour
    e = jouer(e, { type: 'passer', joueur: 0 });
    expect(e.joueurActif).toBe(1);
    expect(piocheARester(e)).toBe(false);
    erreur(e, { type: 'piocher', joueur: 1 }, /empêche de piocher/);
    e.joueurs[1].main = [];
    e = jouer(e, { type: 'passer', joueur: 1 });
    e.joueurs[0].main = [];
    e = jouer(e, { type: 'passer', joueur: 0 });
    // Le tour suivant, la pioche se fait de nouveau (toute seule).
    expect(e).toMatchObject({ joueurActif: 1, piocheFaite: true });
    expect(e.joueurs[1].main).toHaveLength(1);
  });

  it('la vue donne la taille des deux decks et le dos des mains, sans rien révéler (ni la divinité adverse)', () => {
    const e = apresPlacement();
    const v = vuePour(e, 1);
    expect(v.construits).toEqual({ piles: [TAILLE - 7, TAILLE - 7], divinites: [null, 'hera'], empereurs: e.construits.empereurs, mulligan: [true, true] });
    expect(v.joueurs[0].dosMain).toEqual(fois(7, null));
    expect(v.joueurs[1].dosMain).toEqual(fois(7, 'hera'));
    expect(v.main).toHaveLength(7);
    expect(JSON.stringify(v)).not.toContain(e.joueurs[0].main[0].uid);
  });

  it('la partie se rejoue à l\'identique depuis sa graine et ses actions', () => {
    const e = jouer(partieCommencee(), { type: 'piocher', joueur: 0 });
    let r = creerPartie({ graine: e.graine, options: e.options });
    for (const a of e.historique) r = appliquer(r, a).etat;
    expect(r).toEqual(e);
  });

  it('l\'IA des simulations joue une partie avec deux decks construits, mulligan compris', () => {
    const r = jouerPartieIA({ graine: 5, decks: [DECK_A, DECK_B], toursMax: 12, etatFinal: true });
    expect(r.etat!.historique.filter((a) => a.type === 'mulligan')).toHaveLength(2);
    expect(r.etat!.construits.piles[0].length).toBeLessThan(TAILLE - 5);
    expect(r.jouees[0].length + r.jouees[1].length).toBeGreaterThan(0);
  });
});

// Les onze decks de départ (data/decks-depart.json, refaits le 16/12/2026 : dix decks, 8 à 15 bâtiments selon le
// deck ; un onzième, L'Aube d'Eraserias, le soir même), que Julian ajuste dans l'atelier, et la liste des cartes à revoir pour ce mode (data/mode-deck-a-revoir.json).
describe('decks de départ et cartes à revoir', () => {
  const lire = (chemin: string) => JSON.parse(readFileSync(new URL(`../${chemin}`, import.meta.url), 'utf8'));
  const decks = (lire('data/decks-depart.json') as { decks: { id: string; nom: string; divinite: DeckConstruit['divinite']; cartes: { id: string; n: number }[] }[] }).decks;
  const construit = (d: (typeof decks)[number]): DeckConstruit => ({ divinite: d.divinite, cartes: d.cartes.flatMap((c) => fois(c.n, c.id)) });

  it('onze decks aux noms et aux ids distincts, au moins un d\'une seule divinité pour chacune', () => {
    expect(decks).toHaveLength(11);
    expect(new Set(decks.map((d) => d.id)).size).toBe(11);
    expect(new Set(decks.map((d) => d.nom)).size).toBe(11);
    const divinitesDu = (d: (typeof decks)[number]) => new Set(d.cartes.flatMap((c) => Object.keys(MODELES.get(c.id)!.coutFaveurs)));
    const seules = decks.filter((d) => divinitesDu(d).size === 1).map((d) => [...divinitesDu(d)][0]);
    expect(new Set(seules)).toEqual(new Set(['khim_tay', 'hera', 'filitus', 'renanda']));
    // Les six ids d'avant le 16/12/2026 restent : les comptes désignent leur deck de départ par son id.
    for (const id of ['depart-khim-tay', 'depart-hera', 'depart-filitus', 'depart-renanda', 'depart-hera-khim-tay', 'depart-filitus-renanda'])
      expect(decks.some((d) => d.id === id), id).toBe(true);
  });

  it.each(decks.map((d) => [d.nom, d] as const))('%s : accepté par le moteur, 40 cartes, des pions, des sorts et 8 à 15 bâtiments', (_, d) => {
    const e = creerPartie({ graine: 3, options: { decksConstruits: [construit(d), construit(d)] } });
    expect(e.construits.piles[0]).toHaveLength(TAILLE);
    const nombre = (cat: string) => d.cartes.filter((c) => MODELES.get(c.id)!.categorie === cat).reduce((t, c) => t + c.n, 0);
    expect(nombre('Pion')).toBeGreaterThanOrEqual(15);
    expect(nombre('Sort')).toBeGreaterThanOrEqual(4);
    // Demande de Julian du 16/12/2026 : « un peu plus de bâtiments, entre 8 et 15 en fonction du build ».
    expect(nombre('Bâtiment')).toBeGreaterThanOrEqual(8);
    expect(nombre('Bâtiment')).toBeLessThanOrEqual(15);
  });

  it('offerts, les onze decks ont la même composition : 26 communes, 10 rares, 4 épiques (demandes de Julian du 15 et du 16/12/2026)', () => {
    for (const d of decks) {
      const rarete: Record<string, number> = {};
      for (const c of d.cartes) rarete[MODELES.get(c.id)!.rarete] = (rarete[MODELES.get(c.id)!.rarete] ?? 0) + c.n;
      expect(rarete, d.nom).toEqual({ Commun: 26, Rare: 10, 'Épique': 4 });
      expect(MODELES.get((d as { empereur?: string }).empereur ?? '')?.empereur, d.nom).toBe(true);
    }
  });

  it('la liste des cartes à revoir ne cite que des cartes et des groupes connus', () => {
    const revoir = lire('data/mode-deck-a-revoir.json') as { groupes: { id: string }[]; cartes: { id: string; groupe: string; raison: string; piste: string }[] };
    const groupes = new Set(revoir.groupes.map((g) => g.id));
    for (const r of revoir.cartes) {
      expect(MODELES.has(r.id), r.id).toBe(true);
      expect(groupes.has(r.groupe), r.groupe).toBe(true);
      expect(r.raison.length).toBeGreaterThan(0);
    }
    // Liste vide depuis le 12/12/2026 au soir : Julian a revu toutes les cartes.
    expect(revoir.cartes).toEqual([]);
  });
});
