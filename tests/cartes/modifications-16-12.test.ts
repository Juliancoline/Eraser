// Modifications de Julian du 16/12/2026 (atelier) : le mot-clé Hâte, les nouveaux pions universels (un représentant de
// chaque archétype, sans effet), le Porte étendard, la Fôrêt enchantée et le jeton Muraille sur 2 cases.

import { describe, expect, it } from 'vitest';
import { JETONS, modele } from '../../src/moteur/cartes.ts';
import { pionEn } from '../../src/moteur/geometrie.ts';
import { appliquer, ciblesPossibles, deplacementsPossibles, joueurAttendu } from '../../src/moteur/partie.ts';
import { ErreurRegle } from '../../src/moteur/types.ts';
import type { Etat, IdJoueur } from '../../src/moteur/types.ts';
import { TEMOIN, choisir, fixerStats, jouer, option, pion, poser, poserBatiment, positionVide } from '../aide.ts';

const cases = (l: { x: number; y: number }[]) => l.map((c) => `${c.x},${c.y}`).sort();

/** Fait avancer la partie jusqu'à la phase et au joueur voulus (tour par phases des tests). */
function passerJusqua(e: Etat, phase: Etat['phase'], joueur: IdJoueur): Etat {
  for (let garde = 0; garde < 40 && !(e.phase === phase && e.joueurActif === joueur); garde++) {
    const j = joueurAttendu(e);
    if (e.decision) throw new Error(`Choix inattendu : ${e.decision.consigne}`);
    if (e.phase === 'pioche') e = jouer(e, e.pioche ? { type: 'garder_carte', joueur: j, index: 0 } : { type: 'piocher', joueur: j });
    else if (e.phase === 'production') {
      const p = e.productionEnAttente[0];
      e = jouer(e, { type: 'choisir_production', joueur: j, batiment: p.batiment, deck: p.decks[0] });
    } else e = jouer(e, { type: 'passer', joueur: j });
  }
  expect([e.phase, e.joueurActif]).toEqual([phase, joueur]);
  return e;
}

describe('Hâte (16/12/2026)', () => {
  it('se déplacer, attaquer, se déplacer : le déplacement de plus ne compte pas dans les 3 du tour', () => {
    let e = positionVide('combat');
    const canon = poser(e, 'renanda-tourelle', 0, 3, 1); // Canon de guerre : Explosif, Hâte, 2 H, portée 4 V
    expect(canon.motsCles).toContain('Hâte');
    const cible = poser(e, TEMOIN, 1, 2, 5);
    fixerStats(e, cible, { pv: 10 });
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: canon.uid, vers: { x: 2, y: 1 } });
    // Deux autres pions se déplacent : la limite de 3 est atteinte.
    for (const x of [6, 7]) e = jouer(e, { type: 'deplacer', joueur: 0, pion: poser(e, TEMOIN, 0, x, 0).uid, vers: { x, y: 1 } });
    expect(e.pionsDeplaces).toHaveLength(3);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: canon.uid, cible: { pion: cible.uid } });
    expect(pion(e, cible.uid)!.pv).toBe(6);
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: canon.uid, vers: { x: 0, y: 1 } });
    expect(pion(e, canon.uid)).toMatchObject({ x: 0, y: 1 });
    // Un seul déplacement de plus par attaque.
    expect(() => appliquer(e, { type: 'deplacer', joueur: 0, pion: canon.uid, vers: { x: 1, y: 1 } })).toThrow(ErreurRegle);
  });

  it('sans Hâte, un pion qui a attaqué ne se déplace plus', () => {
    let e = positionVide('combat');
    const soldat = poser(e, TEMOIN, 0, 3, 3);
    const cible = poser(e, TEMOIN, 1, 3, 4);
    fixerStats(e, cible, { pv: 10 });
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: soldat.uid, cible: { pion: cible.uid } });
    expect(() => appliquer(e, { type: 'deplacer', joueur: 0, pion: soldat.uid, vers: { x: 2, y: 3 } })).toThrow(ErreurRegle);
  });
});

describe('Pions universels du 16/12/2026 : un représentant de chaque archétype', () => {
  it('universelles-assassin (Assassin) : 3 PO, 3/1, Enragé, déplacement et portée en L', () => {
    const m = modele('universelles-assassin');
    expect(m).toMatchObject({ coutDollars: 3, atk: 3, pv: 2 });
    const e = positionVide('combat');
    const a = poser(e, 'universelles-assassin', 0, 3, 3);
    expect(a.motsCles).toEqual(['Enragé']);
    expect(cases(deplacementsPossibles(e, a.uid))).toEqual(['1,2', '1,4', '2,1', '2,5', '4,1', '4,5', '5,2', '5,4']);
    const loin = poser(e, TEMOIN, 1, 4, 5);
    poser(e, TEMOIN, 1, 3, 4); // au contact : hors de sa portée
    expect(ciblesPossibles(e, a.uid).pions).toEqual([loin.uid]);
  });

  it('universelles-colosse (Colosse) : 3 PO (5 jusqu\'au 20/12/2026), 2/8, Blindé, 1 H V D (1 H V jusqu\'au 20/12/2026 au soir)', () => {
    expect(modele('universelles-colosse')).toMatchObject({ coutDollars: 3, atk: 2, pv: 8 });
    const e = positionVide('combat');
    const c = poser(e, 'universelles-colosse', 0, 3, 3);
    expect(c.motsCles).toEqual(['Blindé']);
    expect(cases(deplacementsPossibles(e, c.uid))).toEqual(['2,2', '2,3', '2,4', '3,2', '3,4', '4,2', '4,3', '4,4']);
  });

  it('universelles-eclaireur (Eclaireur) : 2 PO (1 jusqu\'au 16/12/2026 au soir), 1/1, Vol, 4 H V D', () => {
    expect(modele('universelles-eclaireur')).toMatchObject({ coutDollars: 2, atk: 1, pv: 1 });
    const e = positionVide('combat');
    const c = poser(e, 'universelles-eclaireur', 0, 3, 3);
    expect(c.motsCles).toEqual(['Vol']);
    poser(e, TEMOIN, 1, 3, 4);
    // Vol : il passe par-dessus le pion de la colonne et va jusqu'à 4 cases, diagonales comprises.
    const arrivees = cases(deplacementsPossibles(e, c.uid));
    expect(arrivees).toContain('3,7');
    expect(arrivees).toContain('7,7');
    expect(arrivees).not.toContain('3,4');
  });

  it('universelles-moine-2 (Moine) : 3 PO, 3/3, Hâte, Vol (Double attaque jusqu\'au 16/12/2026), exactement 3 cases H V, portée 1 H V D', () => {
    expect(modele('universelles-moine-2')).toMatchObject({ coutDollars: 3, atk: 3, pv: 3 });
    let e = positionVide('combat');
    const m = poser(e, 'universelles-moine-2', 0, 3, 3);
    expect(m.motsCles).toEqual(expect.arrayContaining(['Hâte', 'Vol']));
    expect(m.motsCles).not.toContain('Double attaque');
    poser(e, TEMOIN, 0, 3, 4); // Vol : il passe par-dessus
    expect(cases(deplacementsPossibles(e, m.uid))).toEqual(['0,3', '3,0', '3,6', '6,3']);
    const cible = poser(e, TEMOIN, 1, 4, 4);
    fixerStats(e, cible, { pv: 10 });
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: m.uid, cible: { pion: cible.uid } });
    expect(pion(e, cible.uid)!.pv).toBe(7);
    expect(() => jouer(e, { type: 'attaquer', joueur: 0, pion: m.uid, cible: { pion: cible.uid } })).toThrow(); // une seule attaque
    // Hâte : il se déplace encore après avoir attaqué.
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: m.uid, vers: { x: 0, y: 3 } });
    expect(pion(e, m.uid)).toMatchObject({ x: 0, y: 3 });
  });

  it("universelles-tireur-d-elite (Tireur d'élite) : 5 PO, 2/1, Rayon X, portée 4 à 6 H V D (3 à 6 H V jusqu'au 16/12/2026)", () => {
    expect(modele('universelles-tireur-d-elite')).toMatchObject({ coutDollars: 5, atk: 2, pv: 2 });
    const e = positionVide('combat');
    const t = poser(e, 'universelles-tireur-d-elite', 0, 3, 0);
    expect(t.motsCles).toEqual(['Rayon X']);
    const proche = poser(e, TEMOIN, 1, 3, 3); // à 3 cases : trop près
    const loin = poser(e, TEMOIN, 1, 3, 6); // derrière lui : Rayon X
    const diagonale = poser(e, TEMOIN, 1, 7, 4); // en diagonale, à 4 cases
    expect(ciblesPossibles(e, t.uid).pions.sort()).toEqual([loin.uid, diagonale.uid].sort());
    expect(ciblesPossibles(e, t.uid).pions).not.toContain(proche.uid);
  });

  it('universelles-porte-etendard (Porte étendard) : 5 PO, 1/1 ; vos pions Humain ont +1 ATK et +1 PV, lui compris', () => {
    expect(modele('universelles-porte-etendard')).toMatchObject({ coutDollars: 5, atk: 1, pv: 2 });
    const e = positionVide('combat');
    const humain = poser(e, TEMOIN, 0, 2, 2); // le témoin est Humain
    const adverse = poser(e, TEMOIN, 1, 2, 5);
    const araignee = poser(e, 'jeton-araignee', 0, 5, 2);
    const p = poser(e, 'universelles-porte-etendard', 0, 3, 2);
    expect(p).toMatchObject({ atk: 2, pv: 3 });
    expect(pion(e, humain.uid)).toMatchObject({ atk: 3, pv: 3 });
    expect(pion(e, adverse.uid)).toMatchObject({ atk: 2, pv: 2 });
    expect(pion(e, araignee.uid)).toMatchObject({ atk: 2, pv: 2 });
  });
});

describe('Fôrêt enchantée et jeton Muraille (16/12/2026)', () => {
  it('filitus-foret-enchante (Fôrêt enchantée) : produit 1 / 2 / 3 faveurs Filitus ; actif : sacrifie un de vos Arbres (21/12/2026 : où qu\'il soit) pour une Dryade sur sa case', () => {
    for (const niveau of [1, 2, 3] as const) {
      let e = positionVide('jeu');
      poserBatiment(e, 'filitus-foret-enchante', 0, 3, niveau);
      const avant = e.joueurs[0].faveurs.filitus;
      e = passerJusqua(passerJusqua(e, 'jeu', 1), 'jeu', 0);
      expect(e.joueurs[0].faveurs.filitus).toBe(avant + niveau);
    }

    let e = positionVide('actifs');
    const foret = poserBatiment(e, 'filitus-foret-enchante', 0, 3);
    poser(e, 'jeton-arbre-gardien', 1, 5, 6); // adverse
    // Sans Arbre allié, l'actif n'a pas de cible.
    expect(() => appliquer(e, { type: 'activer', joueur: 0, source: foret.uid })).toThrow(ErreurRegle);
    const ailleurs = poser(e, 'jeton-arbre-gardien', 0, 3, 2);
    const arbre = poser(e, 'jeton-arbre-gardien', 0, 6, 3); // hors de sa colonne
    e = jouer(e, { type: 'activer', joueur: 0, source: foret.uid });
    e = choisir(e, option(e, { pion: arbre.uid }));
    expect(pion(e, arbre.uid)).toBeUndefined();
    expect(pion(e, ailleurs.uid)).toBeDefined();
    expect(pionEn(e, 6, 3)).toMatchObject({ modele: 'jeton-dryade', atk: 2, pv: 5 });
  });

  it('jeton-muraille (Muraille) : occupe 2 cases en largeur, posé où les deux sont libres', () => {
    expect(JETONS.get('jeton-muraille')!.largeur).toBe(2);
    let e = positionVide('actifs');
    const batiment = poserBatiment(e, 'khim-tay-observatoire-de-khim-tay', 0, 1);
    e.joueurs[0].faveurs.khim_tay = 10;
    poser(e, TEMOIN, 0, 4, 3);
    e = jouer(e, { type: 'activer', joueur: 0, source: batiment.uid });
    const proposees = e.decision!.options.map((o) => ('case' in o ? `${o.case.x},${o.case.y}` : ''));
    // Ni sur la case du témoin, ni juste à sa gauche, ni sur la dernière colonne (la 2e case sortirait du plateau).
    expect(proposees).not.toContain('4,3');
    expect(proposees).not.toContain('3,3');
    expect(proposees.some((c) => c.startsWith('7,'))).toBe(false);
    e = choisir(e, option(e, { case: { x: 1, y: 3 } }));
    const muraille = pionEn(e, 1, 3)!;
    expect(muraille).toMatchObject({ modele: 'jeton-muraille', largeur: 2 });
    expect(pionEn(e, 2, 3)).toBe(muraille);
  });
});
