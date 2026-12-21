// Effets 3D en partie (21/12/2026) : le geste d'une attaque prend son palier dans les dégâts que le moteur annonce pour
// le coup (demande de Julian : « au lieu de faire la gradation par rareté, on va la faire par 3 [dégâts] infligés » :
// 1 à 3, 4 à 6, 7 et plus).
import { describe, expect, it } from 'vitest';
import { palier } from '../src/interface/attaques3d.ts';
import { degatsDuCoup } from '../src/interface/animations.ts';
import { appliquer } from '../src/moteur/partie.ts';
import { recalculer } from '../src/moteur/derive.ts';
import type { Etat, MotCle, Pion } from '../src/moteur/types.ts';
import { fixerStats, poser, positionVide, TEMOIN } from './aide.ts';

function donnerMotCle(e: Etat, p: Pion, mot: MotCle): void {
  p.base.motsCles.push(mot);
  recalculer(e);
}

describe('gestes des attaques en 3D', () => {
  it('palier : 1 à 3 dégâts (0 compris), 4 à 6, 7 et plus', () => {
    expect([0, 1, 3, 4, 6, 7, 30].map(palier)).toEqual([0, 0, 0, 1, 1, 2, 2]);
  });

  it('lit les dégâts du coup dans les événements du moteur, Riposte et éclats mis à part', () => {
    const e = positionVide('combat');
    const a = poser(e, TEMOIN, 0, 3, 3);
    fixerStats(e, a, { atk: 8 });
    donnerMotCle(e, a, 'Explosif');
    const c = poser(e, TEMOIN, 1, 3, 4);
    fixerStats(e, c, { pv: 20 });
    donnerMotCle(e, c, 'Riposte');
    poser(e, TEMOIN, 1, 4, 4);
    const { evenements } = appliquer(e, { type: 'attaquer', joueur: 0, pion: a.uid, cible: { pion: c.uid } });
    const i = evenements.findIndex((ev) => ev.type === 'attaque');
    expect(i).toBeGreaterThanOrEqual(0);
    expect(degatsDuCoup(evenements, i, a.uid)).toBe(8);
    expect(palier(degatsDuCoup(evenements, i, a.uid)!)).toBe(2);
  });

  it('un coup annulé par Bouclier compte 0 dégât', () => {
    const e = positionVide('combat');
    const a = poser(e, TEMOIN, 0, 3, 3);
    fixerStats(e, a, { atk: 5 });
    const c = poser(e, TEMOIN, 1, 3, 4);
    donnerMotCle(e, c, 'Bouclier');
    const { evenements } = appliquer(e, { type: 'attaquer', joueur: 0, pion: a.uid, cible: { pion: c.uid } });
    expect(degatsDuCoup(evenements, evenements.findIndex((ev) => ev.type === 'attaque'), a.uid)).toBe(0);
  });
});
