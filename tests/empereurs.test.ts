// Empereurs-cartes (demande de Julian du 13/12/2026) : chaque deck choisit une carte Empereur, hors de ses 60 cartes ;
// elle donne ses statistiques, ses mots-clés et ses capacités à ses deux Empereurs (le vrai et le Faux-Empereur, clone
// exact). Les capacités « au début de votre tour » et « à la fin de votre tour » ne jouent qu'une fois par tour.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { EMPEREURS, MODELES } from '../src/moteur/cartes.ts';
import { DECKS_DEPART, deckDepart, empereurParDefaut } from '../src/moteur/decks-depart.ts';
import { creerPartie } from '../src/moteur/partie.ts';
import { vuePour } from '../src/moteur/vue.ts';
import { lireMouvement } from '../src/moteur/notation.ts';
import type { DeckConstruit, Etat, Modele, OptionsRegles } from '../src/moteur/types.ts';
import { jouer } from './aide.ts';

// Un Empereur d'essai, ajouté au catalogue le temps de ces tests : 3 ATK, 7 PV, Vol, et « au début de votre tour,
// gagnez 1 faveur Héra ».
const ESSAI = 'empereur-essai-des-tests';
const modeleEssai: Modele = {
  ...EMPEREURS[0]!, id: ESSAI, nom: 'Empereur d\'essai', atk: 3, pv: 7,
  deplacement: lireMouvement('2 H V'), portee: lireMouvement('2 H V'), motsCles: ['Vol'], offert: false,
  capacites: [{ declencheur: 'debut_tour', effets: [{ brique: 'gagner', ressource: 'faveur', valeur: 1, deck: 'hera' }] }],
};
beforeAll(() => { (MODELES as Map<string, Modele>).set(ESSAI, modeleEssai); });
afterAll(() => { (MODELES as Map<string, Modele>).delete(ESSAI); });

const deck = (id: string, empereur?: string): DeckConstruit => ({ ...deckDepart(id), ...(empereur ? { empereur } : {}) });

// Sans la faveur de la divinité de l'Empereur au début du tour (rétablie le 15/12/2026) : ces tests comptent les
// faveurs que donnent les capacités des Empereurs, seules.
function partie(empereurs: [string?, string?] = [], options: Partial<OptionsRegles> = {}): Etat {
  return creerPartie({ graine: 5, options: { decksConstruits: [deck('depart-khim-tay', empereurs[0]), deck('depart-hera', empereurs[1])], premierJoueur: 0, faveurDiviniteParTour: 0, ...options } });
}

/** Empereurs placés (vrai en colonne 3, faux en colonne 4) et mains gardées : tour 1 du joueur 1. */
const commencee = (e: Etat) => jouer(e,
  { type: 'placer_empereurs', joueur: 0, vrai: { x: 3, y: 0 }, faux: { x: 4, y: 0 } },
  { type: 'placer_empereurs', joueur: 1, vrai: { x: 3, y: 7 }, faux: { x: 4, y: 7 } },
  { type: 'mulligan', joueur: 0, cartes: [] }, { type: 'mulligan', joueur: 1, cartes: [] });

/** Fin du tour du joueur actif (pioche faite, main vidée pour ne pas avoir à défausser). */
function finDeTour(e: Etat): Etat {
  const j = e.joueurActif;
  if (!e.piocheFaite) e = jouer(e, { type: 'piocher', joueur: j });
  e.joueurs[j].main = [];
  return jouer(e, { type: 'passer', joueur: j });
}

describe('Empereurs-cartes', () => {
  it('les Empereurs sont des cartes Épiques hors des decks ; l\'Empereur témoin est retiré, aucun n\'est offert à tous', () => {
    expect(EMPEREURS.length).toBeGreaterThan(0);
    for (const m of EMPEREURS) expect(m).toMatchObject({ categorie: 'Empereur', empereur: true, rarete: 'Épique', offert: false, recompense: false });
    expect(MODELES.has('empereur-temoin')).toBe(false);
    // Chaque deck de départ a son Empereur.
    for (const d of DECKS_DEPART) expect(MODELES.get(d.empereur ?? '')?.empereur).toBe(true);
  });

  it('sans Empereur nommé, ou avec l\'ancien Empereur témoin, le deck prend celui de son deck de départ ; ses deux pions en sont des clones', () => {
    const attendu = empereurParDefaut('khim_tay');
    expect(attendu).toBe(DECKS_DEPART.find((d) => d.divinite === 'khim_tay')!.empereur);
    const m = MODELES.get(attendu)!;
    for (const sansEmpereur of [{ ...deckDepart('depart-khim-tay'), empereur: undefined }, { ...deckDepart('depart-khim-tay'), empereur: 'empereur-temoin' }]) {
      const e = commencee(creerPartie({ graine: 5, options: { decksConstruits: [sansEmpereur, deck('depart-hera')], premierJoueur: 0 } }));
      const miens = e.pions.filter((p) => p.empereur && p.proprietaire === 0);
      expect(miens).toHaveLength(2);
      for (const p of miens) expect(p).toMatchObject({ modele: attendu, atk: m.atk, pv: m.pv, pvMax: m.pv });
    }
  });

  it('une partie sauvegardée avec l\'Empereur témoin se lit encore : ses Empereurs n\'ont aucune capacité', () => {
    const e = commencee(partie());
    e.construits.empereurs = ['empereur-temoin', 'empereur-temoin'];
    const f = finDeTour(e);
    expect(f.pions.filter((p) => p.empereur)).toHaveLength(4);
    expect(vuePour(f, 0).construits.empereurs).toEqual(['empereur-temoin', 'empereur-temoin']);
  });

  it('l\'Empereur du deck donne ses statistiques et ses mots-clés au vrai comme au faux', () => {
    const e = commencee(partie([ESSAI]));
    const miens = e.pions.filter((p) => p.empereur && p.proprietaire === 0);
    for (const p of miens) expect(p).toMatchObject({ modele: ESSAI, nom: 'Empereur d\'essai', atk: 3, pv: 7, motsCles: ['Vol'] });
    expect(miens.map((p) => p.empereur).sort()).toEqual(['faux', 'vrai']);
    // L'adversaire voit deux Empereurs identiques, et la carte Empereur (publique).
    const v = vuePour(e, 1);
    expect(v.pions.filter((p) => p.proprietaire === 0 && p.empereur).map((p) => p.empereur)).toEqual(['inconnu', 'inconnu']);
    expect(v.construits.empereurs).toEqual([ESSAI, deckDepart('depart-hera').empereur]);
  });

  it('« au début de votre tour » ne joue qu\'une fois par tour pour les deux Empereurs', () => {
    let e = commencee(partie([ESSAI]));
    expect(e.joueurs[0].faveurs.hera).toBe(1);
    e = finDeTour(finDeTour(e));
    expect(e.joueurs[0].faveurs.hera).toBe(2);
    // L'adversaire, avec un autre Empereur, ne gagne rien.
    expect(e.joueurs[1].faveurs.hera).toBe(0);
  });

  it('le premier Empereur réduit au silence ou éliminé, le second porte la capacité ; rien ne dit lequel est le vrai', () => {
    let e = commencee(partie([ESSAI]));
    const [premier, second] = e.pions.filter((p) => p.empereur && p.proprietaire === 0);
    e.modificateurs.push({ id: 'm-essai', cible: { pion: premier!.uid }, effet: { genre: 'silence' }, source: 'essai', joueur: 1, expire: null });
    e = finDeTour(finDeTour(e));
    expect(e.joueurs[0].faveurs.hera).toBe(2);
    // Le faux (colonne 4) éliminé : le vrai continue seul.
    e.modificateurs = e.modificateurs.filter((m) => m.id !== 'm-essai');
    e.pions = e.pions.filter((p) => p.uid !== second!.uid);
    e = finDeTour(finDeTour(e));
    expect(e.joueurs[0].faveurs.hera).toBe(3);
  });

  it('refuse un Empereur parmi les cartes du deck, et un Empereur inconnu', () => {
    const avecEmpereur = deck('depart-khim-tay');
    avecEmpereur.cartes = [...avecEmpereur.cartes.slice(1), EMPEREURS[0]!.id];
    expect(() => creerPartie({ graine: 1, options: { decksConstruits: [avecEmpereur, deck('depart-hera')] } })).toThrow(/Empereur/);
    expect(() => partie(['khim-tay-geolier'])).toThrow(/Empereur du deck du joueur 1 est inconnu/);
  });

  it('options.empereur impose ses statistiques (tests, parties d\'avant les Empereurs-cartes)', () => {
    const e = commencee(partie([ESSAI], { empereur: { atk: 1, pv: 5, deplacement: '1 H V D', portee: '1 H V D' } }));
    for (const p of e.pions.filter((x) => x.empereur && x.proprietaire === 0)) expect(p).toMatchObject({ atk: 1, pv: 5, motsCles: [] });
  });
});
