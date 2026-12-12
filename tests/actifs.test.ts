// Actifs par tour (demande de Julian du 10/12/2026) : un seul actif de pion et un seul actif de bâtiment par tour,
// tous pions et bâtiments confondus. Les sorts restent sans limite.

import { describe, expect, it } from 'vitest';
import { appliquer, raisonNePeutPasActiver } from '../src/moteur/partie.ts';
import { REGLES_PAR_DEFAUT } from '../src/moteur/regles.ts';
import { vuePour } from '../src/moteur/vue.ts';
import type { Etat } from '../src/moteur/types.ts';
import { donnerCarte, jouer, partieLancee, poser, poserBatiment, TEMOIN } from './aide.ts';

const partie = () => partieLancee(1, { tourLibre: true, actifsPionsParTour: 1, actifsBatimentsParTour: 1 });
const activer = (e: Etat, source: string) => {
  let s = jouer(e, { type: 'activer', joueur: 0, source });
  while (s.decision) s = jouer(s, { type: 'choisir', joueur: s.decision.joueur, option: 0 });
  return s;
};

describe('Actifs par tour', () => {
  it('sont limités à un actif de pion et un actif de bâtiment par défaut', () => {
    expect(REGLES_PAR_DEFAUT.actifsPionsParTour).toBe(1);
    expect(REGLES_PAR_DEFAUT.actifsBatimentsParTour).toBe(1);
  });

  it('un seul actif de pion par tour, un seul de bâtiment, et le compteur repart au tour suivant', () => {
    let e = partie();
    e.joueurs[0].dollars = 20;
    const golem1 = poser(e, 'filitus-golem-de-pierre', 0, 0, 1);
    const golem2 = poser(e, 'filitus-golem-de-pierre', 0, 1, 1);
    const caserne1 = poserBatiment(e, 'universelles-caserne', 0, 0);
    const caserne2 = poserBatiment(e, 'universelles-caserne', 0, 1);
    e = jouer(e, { type: 'choisir_deck', joueur: 0, deck: 'hera' }, { type: 'garder_carte', joueur: 0, index: 0 });
    expect(raisonNePeutPasActiver(e, golem1.uid)).toBeNull();
    e = activer(e, golem1.uid);
    expect(e.actifsDuTour).toEqual({ pions: 1, batiments: 0 });
    expect(raisonNePeutPasActiver(e, golem2.uid)).toMatch(/un seul par tour/);
    expect(() => appliquer(e, { type: 'activer', joueur: 0, source: golem2.uid })).toThrow(/un seul par tour/);
    // Le bâtiment a son propre compteur.
    expect(raisonNePeutPasActiver(e, caserne1.uid)).toBeNull();
    e = activer(e, caserne1.uid);
    expect(e.actifsDuTour).toEqual({ pions: 1, batiments: 1 });
    expect(raisonNePeutPasActiver(e, caserne2.uid)).toMatch(/bâtiment ce tour/);
    // La vue le montre au navigateur, qui en tire les mêmes indications.
    expect(vuePour(e, 0).actifsDuTour).toEqual({ pions: 1, batiments: 1 });
    // Au tour suivant du joueur 0, les compteurs repartent de zéro.
    e = jouer(e, { type: 'passer', joueur: 0 });
    e = jouer(e, { type: 'choisir_deck', joueur: 1, deck: 'hera' }, { type: 'garder_carte', joueur: 1, index: 0 }, { type: 'passer', joueur: 1 });
    expect(e.actifsDuTour).toEqual({ pions: 0, batiments: 0 });
    e = jouer(e, { type: 'choisir_deck', joueur: 0, deck: 'hera' }, { type: 'garder_carte', joueur: 0, index: 0 });
    expect(raisonNePeutPasActiver(e, golem2.uid)).toBeNull();
    expect(raisonNePeutPasActiver(e, caserne2.uid)).toBeNull();
  });

  it('sans limite (null), chaque pion et chaque bâtiment garde son actif', () => {
    let e = partieLancee(1, { tourLibre: true });
    const golem1 = poser(e, 'filitus-golem-de-pierre', 0, 0, 1);
    const golem2 = poser(e, 'filitus-golem-de-pierre', 0, 1, 1);
    e = jouer(e, { type: 'choisir_deck', joueur: 0, deck: 'hera' }, { type: 'garder_carte', joueur: 0, index: 0 });
    e = activer(e, golem1.uid);
    expect(raisonNePeutPasActiver(e, golem2.uid)).toBeNull();
  });

  it('les sorts n\'ont pas de limite par tour', () => {
    let e = partie();
    e = jouer(e, { type: 'choisir_deck', joueur: 0, deck: 'hera' }, { type: 'garder_carte', joueur: 0, index: 0 });
    e.joueurs[0].dollars = 20;
    poser(e, TEMOIN, 0, 0, 1);
    for (let i = 0; i < 3; i++) {
      const c = donnerCarte(e, 0, 'universelles-butin-de-guerre');
      e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: c });
      while (e.decision) e = jouer(e, { type: 'choisir', joueur: e.decision.joueur, option: 0 });
    }
    expect(e.joueurs[0].cimetiere.filter((c) => c.modele === 'universelles-butin-de-guerre')).toHaveLength(3);
  });
});

describe('Pions bâtiments', () => {
  it('se posent sur les 4 premières rangées de leur camp, toutes leurs cases libres', () => {
    for (const j of [0, 1] as const) {
      let e = partieLancee(1, { tourLibre: true, piocheAvantTout: false });
      e.joueurActif = j;
      e.joueurs[j].faveurs = { khim_tay: 20, hera: 20, filitus: 20, renanda: 20 };
      const rangee = (r: number) => (j === 0 ? r - 1 : 8 - r);
      const mur = donnerCarte(e, j, 'filitus-muraille'); // 4 cases de large
      e = jouer(e, { type: 'jouer_carte', joueur: j, carte: mur, case: { x: 2, y: rangee(4) } });
      const p = e.pions.find((q) => q.modele === 'filitus-muraille')!;
      expect([p.x, p.y, p.largeur]).toEqual([2, rangee(4), 4]);
      const tour = donnerCarte(e, j, 'hera-tour');
      expect(() => appliquer(e, { type: 'jouer_carte', joueur: j, carte: tour, case: { x: 0, y: rangee(5) } })).toThrow(/4 premières rangées/);
      e = jouer(e, { type: 'jouer_carte', joueur: j, carte: tour, case: { x: 0, y: rangee(3) } });
      // Un pion ordinaire reste dans la zone de déploiement.
      const merc = donnerCarte(e, j, 'universelles-mercenaire');
      e.joueurs[j].dollars = 10;
      expect(() => appliquer(e, { type: 'jouer_carte', joueur: j, carte: merc, case: { x: 7, y: rangee(3) } })).toThrow(/zone de déploiement/);
      // Les cases occupées comptent pour toute la largeur.
      const rempart = donnerCarte(e, j, 'filitus-rempart');
      expect(() => appliquer(e, { type: 'jouer_carte', joueur: j, carte: rempart, case: { x: 1, y: rangee(4) } })).toThrow(/4 premières rangées/);
      e = jouer(e, { type: 'jouer_carte', joueur: j, carte: rempart, case: { x: 6, y: rangee(4) } });
    }
  });

  it('un actif dont on ne peut pas payer le coût n\'est pas utilisable (l\'interface ne le fait pas briller)', () => {
    let e = partie();
    const caserne = poserBatiment(e, 'universelles-caserne', 0, 0); // actif : 2 PO
    e = jouer(e, { type: 'choisir_deck', joueur: 0, deck: 'hera' }, { type: 'garder_carte', joueur: 0, index: 0 });
    e.joueurs[0].dollars = 1;
    expect(raisonNePeutPasActiver(e, caserne.uid)).toMatch(/Ressources insuffisantes/);
    expect(() => appliquer(e, { type: 'activer', joueur: 0, source: caserne.uid })).toThrow(/Ressources insuffisantes/);
    e.joueurs[0].dollars = 2;
    expect(raisonNePeutPasActiver(e, caserne.uid)).toBeNull();
  });

  it('une partie sauvegardée avant ces règles les garde (pas de limite d\'actifs, pions bâtiments en zone de déploiement)', async () => {
    const { optionsSauvegardees } = await import('../src/moteur/regles.ts');
    expect(optionsSauvegardees({ tourLibre: true })).toMatchObject({ actifsPionsParTour: null, actifsBatimentsParTour: null, rangeesPionsBatiments: null });
  });
});
