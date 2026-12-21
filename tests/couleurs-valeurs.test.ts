// Couleurs de l'ATK et des PV des pions (demande de Julian du 21/12/2026 : « un pion blessé doit avoir sa vie en rouge,
// un pion au-delà de son ATK ou PV doit l'avoir en vert »).
import { describe, expect, it } from 'vitest';
import { statsBase } from '../src/interface/carte.ts';
import { BAISSE, couleurAtk, couleurPv, HAUSSE } from '../src/interface/jetons.ts';

describe('couleurs des valeurs des pions', () => {
  it('PV : rouge si blessé, vert au-dessus de la carte, sinon la couleur de la carte', () => {
    expect(couleurPv(4, 4, 4)).toBeUndefined();
    expect(couleurPv(2, 4, 4)).toBe(BAISSE);
    expect(couleurPv(6, 6, 4)).toBe(HAUSSE);
    // Renforcé puis blessé : blessé d'abord.
    expect(couleurPv(5, 6, 4)).toBe(BAISSE);
  });
  it('ATK : vert au-dessus de la carte, rouge en dessous', () => {
    expect(couleurAtk(2, 2)).toBeUndefined();
    expect(couleurAtk(3, 2)).toBe(HAUSSE);
    expect(couleurAtk(0, 2)).toBe(BAISSE);
  });
  it('valeurs de base : la carte, le jeton, sinon les valeurs du moment', () => {
    expect(statsBase({ modele: 'universelles-chevalier', atk: 9, pvMax: 9 })).toEqual({ atk: 2, pv: 4 });
    expect(statsBase({ modele: 'jeton-araignee', atk: 5, pvMax: 5 })).toEqual({ atk: 2, pv: 2 });
    expect(statsBase({ modele: 'inconnu', atk: 3, pvMax: 7 })).toEqual({ atk: 3, pv: 7 });
  });
});
