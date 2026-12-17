// Report de l'atelier du 17/12/2026 : retouches de Julian après la chasse aux combos (artillerie, Fléau des rois,
// Échange des âmes) et petits changements. Les cartes dont l'effet a changé ont aussi leur test dans le fichier de leur
// deck (Fléau des rois, Terres des nuits Éternelles, L'épée Vie, Porte verte, Remparts de la cité, Trébuchet, Honneur,
// Bénédiction Zal'Dry) ; ici, les coûts, les raretés et les statistiques.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { ciblesPossibles } from '../../src/moteur/partie.ts';
import { JETONS } from '../../src/moteur/cartes.ts';
import { jouer, pion, poser, positionVide, TEMOIN } from '../aide.ts';

describe("Report de l'atelier du 17/12/2026", () => {
  it('universelles-catapulte (Catapulte) : Rare, 6 PO ; Rayon X et Explosif inchangés', () => {
    const m = modele('universelles-catapulte');
    expect(m).toMatchObject({ rarete: 'Rare', coutDollars: 6, atk: 2, pv: 3 });
    expect(m.motsCles).toEqual(expect.arrayContaining(['Rayon X', 'Explosif']));
  });

  it('filitus-trebuchet (Trébuchet) : Commun, 5 PO, 0 ATK', () => {
    expect(modele('filitus-trebuchet')).toMatchObject({ rarete: 'Commun', coutDollars: 5, atk: 0 });
  });

  it('hera-echange-des-ames (Échange des âmes) : 4 faveurs Héra, Khim Tay et Filitus', () => {
    expect(modele('hera-echange-des-ames').coutFaveurs).toEqual({ hera: 4, khim_tay: 4, filitus: 4 });
  });

  it('khim-tay-mere-pondeuse (Mère pondeuse) : 4 faveurs Khim Tay', () => {
    expect(modele('khim-tay-mere-pondeuse').coutFaveurs).toEqual({ khim_tay: 4 });
  });

  it('jeton-araignee (Araignée) : 2 ATK, 1 PV', () => {
    expect(JETONS.get('jeton-araignee')).toMatchObject({ atk: 2, pv: 1 });
    const e = positionVide('combat');
    const a = poser(e, 'jeton-araignee', 0, 3, 3);
    const cible = poser(e, TEMOIN, 1, 3, 4);
    const r = jouer(e, { type: 'attaquer', joueur: 0, pion: a.uid, cible: { pion: cible.uid } });
    expect(pion(r, cible.uid)).toBeUndefined(); // 2 dégâts sur 2 PV
  });

  it('filitus-sorciere-du-dieu-sans-nom (Sorcière Yül) : Rayon X, elle tire par-dessus les pions', () => {
    const e = positionVide('combat');
    const s = poser(e, 'filitus-sorciere-du-dieu-sans-nom', 0, 1, 1); // portée 4 D
    expect(s.motsCles).toEqual(['Rayon X']);
    poser(e, TEMOIN, 1, 2, 2); // en travers de la diagonale
    const loin = poser(e, TEMOIN, 1, 4, 4);
    expect(ciblesPossibles(e, s.uid).pions).toContain(loin.uid);
  });
});
