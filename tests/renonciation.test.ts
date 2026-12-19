// Renoncer à un actif engagé pendant le choix de sa cible (demande de Julian du 19/12/2026 : « il faut qu'on puisse
// annuler lorsqu'on active un actif de bâtiment ou de pion, avec le clic droit, si on change d'avis »).

import { describe, expect, it } from 'vitest';
import { appliquer, peutRenoncer } from '../src/moteur/partie.ts';
import { vuePour } from '../src/moteur/vue.ts';
import { choisir, jouer, option, poser, poserBatiment, positionVide, TEMOIN } from './aide.ts';

const sansHistorique = (e: object) => ({ ...e, historique: [], renonciation: undefined });

describe('Renoncer à un actif', () => {
  it('pendant le choix de la cible : tout revient comme avant, coût compris', () => {
    let e = positionVide('actifs');
    const bib = poserBatiment(e, 'khim-tay-bibliotheque-interdite', 0, 1);
    poser(e, TEMOIN, 0, 2, 1);
    poser(e, TEMOIN, 0, 4, 1);
    e.joueurs[0].faveurs.khim_tay = 3;
    const avant = structuredClone(e);
    e = jouer(e, { type: 'activer', joueur: 0, source: bib.uid });
    expect(e.decision?.joueur).toBe(0);
    expect(e.joueurs[0].faveurs.khim_tay).toBe(1);
    expect(peutRenoncer(e, 0)).toBe(true);
    expect(peutRenoncer(e, 1)).toBe(false);
    expect(vuePour(e, 0).peutRenoncer).toBe(true);
    expect(vuePour(e, 1).peutRenoncer).toBe(false);
    const r = appliquer(e, { type: 'renoncer', joueur: 0 });
    expect(r.evenements).toEqual([{ type: 'actif_annule', joueur: 0, source: bib.uid }]);
    expect(sansHistorique(r.etat)).toEqual(sansHistorique(avant));
    expect(r.etat.joueurs[0].faveurs.khim_tay).toBe(3);
    expect(r.etat.decision).toBeNull();
    // L'actif n'est pas compté comme utilisé : on peut le relancer.
    expect(() => jouer(r.etat, { type: 'activer', joueur: 0, source: bib.uid })).not.toThrow();
  });

  it('encore possible après un premier choix, plus après le dernier', () => {
    let e = positionVide('actifs');
    const treuil = poserBatiment(e, 'renanda-treuil-du-port', 0, 2);
    const cible = poser(e, TEMOIN, 1, 2, 4);
    poser(e, TEMOIN, 1, 2, 6);
    e = jouer(e, { type: 'activer', joueur: 0, source: treuil.uid });
    e = choisir(e, option(e, { pion: cible.uid }));
    expect(e.decision).not.toBeNull();
    expect(peutRenoncer(e, 0)).toBe(true);
    const annule = jouer(e, { type: 'renoncer', joueur: 0 });
    expect(annule.pions.find((p) => p.uid === cible.uid)).toMatchObject({ x: 2, y: 4 });
    e = choisir(e, option(e, { choix: 'Repousser (vers le camp adverse)' }));
    expect(e.decision).toBeNull();
    expect(e.renonciation).toBeUndefined();
    expect(() => jouer(e, { type: 'renoncer', joueur: 0 })).toThrow('Aucun actif à annuler');
  });

  it("l'historique se rejoue à l'identique", () => {
    let e = positionVide('actifs');
    const treuil = poserBatiment(e, 'renanda-treuil-du-port', 0, 2);
    poser(e, TEMOIN, 1, 2, 4);
    poser(e, TEMOIN, 1, 2, 6);
    const depart = structuredClone(e);
    e = jouer(e, { type: 'activer', joueur: 0, source: treuil.uid }, { type: 'renoncer', joueur: 0 });
    let f = depart;
    for (const a of e.historique.slice(depart.historique.length)) f = appliquer(f, a).etat;
    expect(f).toEqual(e);
  });

  it('impossible sans actif en cours, ou pour l\'autre joueur', () => {
    let e = positionVide('actifs');
    expect(() => jouer(e, { type: 'renoncer', joueur: 0 })).toThrow('Aucun actif à annuler');
    const treuil = poserBatiment(e, 'renanda-treuil-du-port', 0, 2);
    poser(e, TEMOIN, 1, 2, 4);
    poser(e, TEMOIN, 1, 2, 6);
    e = jouer(e, { type: 'activer', joueur: 0, source: treuil.uid });
    expect(() => jouer(e, { type: 'renoncer', joueur: 1 })).toThrow('Aucun actif à annuler');
  });

  it('impossible une fois le hasard tiré ou une carte vue', () => {
    let e = positionVide('actifs');
    const treuil = poserBatiment(e, 'renanda-treuil-du-port', 0, 2);
    poser(e, TEMOIN, 1, 2, 4);
    poser(e, TEMOIN, 1, 2, 6);
    e = jouer(e, { type: 'activer', joueur: 0, source: treuil.uid });
    // Le hasard a avancé depuis le lancement de l'actif (dé, tirage) : le choix suivant efface la renonciation.
    e.hasard += 1;
    e = choisir(e, 0);
    expect(e.renonciation).toBeUndefined();
  });
});
