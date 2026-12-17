// Modifications de Julian du 16/12/2026 (quatrième report de l'atelier) : la Porte verte, les Sœurs (camp des pions
// traversés), les cartes nouvelles (Sœur des feuilles, Abordage, Canon, Flèche des Hommes, Meneur de troupe),
// Polythéiste devenu universel, le Kraken, la Sorcière Cir'Hoi.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { ciblesPossibles, deplacementsPossibles } from '../../src/moteur/partie.ts';
import type { Etat } from '../../src/moteur/types.ts';
import { TEMOIN, choisir, donnerCarte, fixerStats, jouer, option, pion, poser, poserBatiment, positionVide } from '../aide.ts';

const jouerSort = (e: Etat, id: string): Etat => jouer(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, id) });

describe('Quatrième report du 16/12/2026', () => {
  it('filitus-rempart (Porte verte) : vos pions le traversent ; chaque traversée donne +1 ATK et +1 PV', () => {
    let e = positionVide('combat');
    poser(e, 'filitus-rempart', 0, 4, 3); // une seule case depuis le 17/12/2026
    const allie = poser(e, TEMOIN, 0, 4, 2); // 2 V
    const atk = allie.atk, pv = allie.pv;
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: allie.uid, vers: { x: 4, y: 4 } });
    expect(pion(e, allie.uid)).toMatchObject({ x: 4, y: 4, atk: atk + 1, pv: pv + 1, pvMax: pv + 1 });
    // Sans la traverser, rien : un autre pion qui avance à côté.
    const cote = poser(e, TEMOIN, 0, 6, 2);
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: cote.uid, vers: { x: 6, y: 4 } });
    expect(pion(e, cote.uid)).toMatchObject({ atk, pv });
    // Le bonus reste au tour suivant.
    const ennemi = poser(e, TEMOIN, 1, 0, 7);
    expect(pion(e, allie.uid)!.atk).toBe(atk + 1);
    expect(ennemi.atk).toBe(atk);
  });

  it('filitus-soeur-des-feuilles (Sœur des feuilles) : Filitus, Rare, 5 faveurs Filitus, 2/1, portée 4-6 H V D, Rayon X ; +1 dégât par pion ou Empereur allié traversé', () => {
    expect(modele('filitus-soeur-des-feuilles')).toMatchObject({ deck: 'filitus', rarete: 'Rare', coutFaveurs: { filitus: 5 }, atk: 2, pv: 1 });
    const e = positionVide('combat');
    const s = poser(e, 'filitus-soeur-des-feuilles', 0, 3, 1);
    expect(s.motsCles).toEqual(['Rayon X']);
    const allie = poser(e, TEMOIN, 0, 3, 2);
    const empereur = poser(e, 'empereur', 0, 3, 3, 'vrai');
    const adverse = poser(e, TEMOIN, 1, 3, 4);
    const cible = poser(e, TEMOIN, 1, 3, 5);
    fixerStats(e, cible, { pv: 9 });
    expect(ciblesPossibles(e, s.uid).pions).toContain(cible.uid);
    expect(ciblesPossibles(e, s.uid).pions).not.toContain(adverse.uid); // à 3 cases : trop près
    const f = jouer(e, { type: 'attaquer', joueur: 0, pion: s.uid, cible: { pion: cible.uid } });
    // 2 + 2 (un pion et un Empereur alliés traversés ; l'adverse ne compte pas).
    expect(pion(f, cible.uid)!.pv).toBe(9 - 4);
    expect(pion(f, allie.uid)!.pv).toBe(allie.pv);
    expect(pion(f, empereur.uid)!.pv).toBe(empereur.pv);
  });

  it('renanda-abordage-2 (Abordage) : Épique, 6 faveurs Renanda ; vos pions gagnent +3 déplacement pour ce tour', () => {
    expect(modele('renanda-abordage-2')).toMatchObject({ deck: 'renanda', rarete: 'Épique', coutFaveurs: { renanda: 6 } });
    let e = positionVide('jeu', { tourLibre: true });
    e.piocheFaite = true;
    e.joueurs[0].faveurs.renanda = 6;
    const allie = poser(e, TEMOIN, 0, 3, 1); // 2 V
    const immobile = poser(e, 'filitus-rempart', 0, 5, 1);
    const adverse = poser(e, TEMOIN, 1, 0, 6);
    e = jouerSort(e, 'renanda-abordage-2');
    expect(e.joueurs[0].faveurs.renanda).toBe(0);
    expect(pion(e, allie.uid)!.deplacement.cases).toBe(5);
    expect(pion(e, immobile.uid)!.deplacement.cases).toBe(0);
    expect(pion(e, adverse.uid)!.deplacement.cases).toBe(2);
    expect(deplacementsPossibles(e, allie.uid)).toContainEqual({ x: 3, y: 6 });
    e = jouer(e, { type: 'passer', joueur: 0 });
    expect(pion(e, allie.uid)!.deplacement.cases).toBe(2);
  });

  it('universelles-canon (Canon) : Commun, 4 PO, 3/2, 2 H, portée 4 V, Explosif', () => {
    expect(modele('universelles-canon')).toMatchObject({ deck: 'universelles', rarete: 'Commun', coutDollars: 4, atk: 3, pv: 2 });
    const e = positionVide('combat');
    const c = poser(e, 'universelles-canon', 0, 3, 1);
    expect(c.motsCles).toEqual(['Explosif']);
    expect(deplacementsPossibles(e, c.uid).every((k) => k.y === 1)).toBe(true);
    const cible = poser(e, TEMOIN, 1, 3, 5);
    const voisin = poser(e, TEMOIN, 1, 4, 5);
    fixerStats(e, cible, { pv: 9 });
    fixerStats(e, voisin, { pv: 9 });
    const f = jouer(e, { type: 'attaquer', joueur: 0, pion: c.uid, cible: { pion: cible.uid } });
    expect(pion(f, cible.uid)!.pv).toBe(6);
    expect(pion(f, voisin.uid)!.pv).toBe(6);
  });

  it('universelles-fleche-des-hommes (Flèche des Hommes) : 4 PO, 2/1, Archée ; vos pions Archée ont +1 portée, lui compris', () => {
    expect(modele('universelles-fleche-des-hommes')).toMatchObject({ deck: 'universelles', coutDollars: 4, atk: 2, pv: 1 });
    const e = positionVide('combat');
    const archer = poser(e, 'universelles-archer', 0, 1, 1);
    const portee = archer.portee.cases;
    const f = poser(e, 'universelles-fleche-des-hommes', 0, 3, 1);
    const autre = poser(e, 'universelles-mercenaire', 0, 5, 1);
    const adverse = poser(e, 'universelles-archer', 1, 6, 6);
    expect(pion(e, archer.uid)!.portee.cases).toBe(portee + 1);
    expect(pion(e, f.uid)!.portee.cases).toBe(5);
    expect(pion(e, autre.uid)!.portee.cases).toBe(1);
    expect(pion(e, adverse.uid)!.portee.cases).toBe(portee);
  });

  it('universelles-meneur-de-troupe (Meneur de troupe) : Rare, 6 PO, 4/3, Guerrier ; vos pions Guerrier ont +1 déplacement, lui compris', () => {
    expect(modele('universelles-meneur-de-troupe')).toMatchObject({ deck: 'universelles', rarete: 'Rare', coutDollars: 6, atk: 4, pv: 3 });
    const e = positionVide('combat');
    const guerrier = poser(e, 'universelles-mercenaire', 0, 1, 1); // Guerrier, 2 H V
    const m = poser(e, 'universelles-meneur-de-troupe', 0, 3, 1);
    const chevalier = poser(e, 'universelles-chevalier', 0, 5, 1);
    expect(pion(e, guerrier.uid)!.deplacement.cases).toBe(3);
    expect(pion(e, m.uid)!.deplacement.cases).toBe(3);
    expect(pion(e, chevalier.uid)!.deplacement.cases).toBe(3); // Chevalier : pas Guerrier, reste à 3
    const jeton = poser(e, 'jeton-milicien', 0, 6, 0); // le jeton Guerrier
    expect(pion(e, jeton.uid)!.deplacement.cases).toBe(3);
  });

  it('renanda-savoir-multiple (Polythéiste) : universelle, 1 faveur de chaque divinité', () => {
    expect(modele('renanda-savoir-multiple')).toMatchObject({ deck: 'universelles', rarete: 'Épique', coutDollars: 0, coutFaveurs: { filitus: 1, hera: 1, khim_tay: 1, renanda: 1 } });
  });

  it("renanda-treuil-du-port (Kraken) : l'actif peut aussi attirer ou repousser un Empereur de sa colonne", () => {
    let e = positionVide('actifs');
    const k = poserBatiment(e, 'renanda-treuil-du-port', 0, 2);
    const emp = poser(e, 'empereur', 1, 2, 5, 'vrai');
    e = jouer(e, { type: 'activer', joueur: 0, source: k.uid });
    if (e.decision && e.decision.options.some((o) => 'pion' in o)) e = choisir(e, option(e, { pion: emp.uid }));
    const directions = e.decision!.options;
    expect(directions.length).toBeGreaterThan(0);
    e = choisir(e, 0);
    expect(pion(e, emp.uid)!.y).not.toBe(5);
  });

  it("filitus-sorciere-cir-hoi (Sorcière Cir'Hoi) : Rayon X", () => {
    const e = positionVide('combat');
    const s = poser(e, 'filitus-sorciere-cir-hoi', 0, 3, 1);
    expect(s.motsCles).toContain('Rayon X');
  });
});
