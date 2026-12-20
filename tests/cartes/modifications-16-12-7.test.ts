// Septième report de l'atelier du 16/12/2026 au soir : cartes nouvelles, « Ressuscitez » (un pion ressuscité ne
// retourne pas au cimetière), Empereurs nouveaux, fatigue croissante.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { recalculer } from '../../src/moteur/derive.ts';
import { retirerMorts } from '../../src/moteur/effets.ts';
import { appliquer, casesDePose } from '../../src/moteur/partie.ts';
import type { Action, Carte, Etat, Evenement, IdJoueur, Phase } from '../../src/moteur/types.ts';
import { donnerCarte, fixerStats, jouer, option, choisir, pion, poser, poserBatiment, positionVide, TEMOIN } from '../aide.ts';

const carte = (uid: string, m: string): Carte => ({ uid, modele: m });

/** Passe les phases sans rien faire jusqu'à la phase donnée du joueur donné. */
function jusqua(e: Etat, phase: Phase, joueur: IdJoueur): Etat {
  for (let garde = 0; garde < 60; garde++) {
    if (e.phase === phase && e.joueurActif === joueur && !e.decision) return e;
    if (e.decision) throw new Error(`Choix inattendu : ${e.decision.consigne}`);
    const j = e.joueurActif;
    let a: Action;
    if (e.phase === 'pioche') a = e.pioche ? { type: 'garder_carte', joueur: j, index: 0 } : e.construits.piles[j].length ? { type: 'piocher', joueur: j } : { type: 'passer', joueur: j };
    else if (e.phase === 'production') {
      const p = e.productionEnAttente[0];
      a = { type: 'choisir_production', joueur: j, batiment: p.batiment, deck: p.decks[0] };
    } else a = { type: 'passer', joueur: j };
    e = appliquer(e, a).etat;
  }
  throw new Error('Phase jamais atteinte');
}

/** Pose un Empereur du joueur avec la carte Empereur donnée. */
function empereur(e: Etat, j: IdJoueur, id: string, x: number, y: number, nature: 'vrai' | 'faux' = 'vrai') {
  e.options.empereur = null;
  e.construits.empereurs![j] = id;
  return poser(e, 'empereur', j, x, y, nature);
}

describe('Ressuscitez (16/12/2026 au soir)', () => {
  it('jeton-tombe (Tombe) : le pion ressuscité porte la marque, et à sa mort il est exilé au lieu de retourner au cimetière', () => {
    let e = positionVide('jeu');
    e.joueurs[0].cimetiere = [carte('m1', 'khim-tay-mage-de-la-mort')];
    const tombe = poser(e, 'jeton-tombe', 0, 2, 1);
    e = jusqua(jusqua(e, 'jeu', 1), 'jeu', 0);
    expect(pion(e, tombe.uid)).toBeUndefined();
    const r = e.pions.find((p) => p.carte?.uid === 'm1')!;
    expect(r).toMatchObject({ x: 2, y: 1, ressuscite: true });
    expect(e.joueurs[0].cimetiere).toEqual([]);
    r.pv = 0;
    const ev: Evenement[] = [];
    retirerMorts(e, ev);
    expect(e.joueurs[0].cimetiere).toEqual([]);
    expect(ev).toContainEqual(expect.objectContaining({ type: 'elimination', victime: r.uid, exil: true }));
    // Un pion joué depuis la main retourne au cimetière, comme avant.
    const f = positionVide('jeu');
    const normal = poser(f, 'khim-tay-mage-de-la-mort', 0, 3, 1);
    normal.carte = carte('m2', 'khim-tay-mage-de-la-mort');
    normal.pv = 0;
    const ev2: Evenement[] = [];
    retirerMorts(f, ev2);
    expect(f.joueurs[0].cimetiere.map((c) => c.uid)).toEqual(['m2']);
    expect(ev2.find((x) => x.type === 'elimination')).not.toHaveProperty('exil');
  });

  it('khim-tay-spectre-du-vaal (Spectre du Väal) : Vol ; à son arrivée, s\'il a été ressuscité, gagne +5 ATK et +5 PV', () => {
    expect(modele('khim-tay-spectre-du-vaal')).toMatchObject({ atk: 1, pv: 1, coutFaveurs: { khim_tay: 2 } });
    // Joué depuis la main : 1/1.
    let e = positionVide('jeu');
    const uid = donnerCarte(e, 0, 'khim-tay-spectre-du-vaal');
    e.joueurs[0].faveurs.khim_tay = 2;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 2, y: 1 } });
    const joue = e.pions.find((p) => p.modele === 'khim-tay-spectre-du-vaal')!;
    expect(joue).toMatchObject({ atk: 1, pv: 1 });
    expect(joue.motsCles).toContain('Vol');
    expect(joue.ressuscite).toBeFalsy();
    // Ressuscité par une Tombe : 6/6.
    let f = positionVide('jeu');
    f.joueurs[0].cimetiere = [carte('s1', 'khim-tay-spectre-du-vaal')];
    poser(f, 'jeton-tombe', 0, 4, 1);
    f = jusqua(jusqua(f, 'jeu', 1), 'jeu', 0);
    expect(f.pions.find((p) => p.carte?.uid === 's1')).toMatchObject({ atk: 6, pv: 6, ressuscite: true });
  });
});

describe('Cartes nouvelles du 16/12/2026 au soir', () => {
  it('khim-tay-aarakis-le-tueur-de-dieux (Aärakis - Le tueur de Dieux) : 5/5, Vol, Enragé, Bouclier', () => {
    expect(modele('khim-tay-aarakis-le-tueur-de-dieux')).toMatchObject({ atk: 5, pv: 5, coutFaveurs: { khim_tay: 12 } });
    const e = positionVide('combat');
    const a = poser(e, 'khim-tay-aarakis-le-tueur-de-dieux', 0, 3, 1);
    expect(a.motsCles).toEqual(expect.arrayContaining(['Vol', 'Enragé', 'Bouclier']));
  });

  it('khim-tay-mage-de-la-mort (Mage de la Mort) : un seul actif depuis le 17/12/2026 (la Hâte donnée à une Araignée est retirée)', () => {
    let e = positionVide('actifs');
    const mage = poser(e, 'khim-tay-mage-de-la-mort', 0, 3, 1);
    poser(e, 'jeton-araignee', 0, 5, 2);
    expect(() => appliquer(e, { type: 'activer', joueur: 0, source: mage.uid, capacite: 1 })).toThrow();
    e = jouer(e, { type: 'activer', joueur: 0, source: mage.uid, capacite: 0 });
    expect(e.decision?.joueur).toBe(0); // la case de l'Araignée invoquée
  });

  it('universelles-chemin-de-la-victoire (Chemin de la victoire) : produit 1 / 2 / 3 PO ; vos pions infligent +3 dégâts aux pions bâtiments et au bâtiment de sa colonne', () => {
    expect(modele('universelles-chemin-de-la-victoire')).toMatchObject({ coutDollars: 1, categorie: 'Bâtiment' });
    let e = positionVide('combat');
    poserBatiment(e, 'universelles-chemin-de-la-victoire', 0, 3);
    const adv = poserBatiment(e, 'universelles-chemin-de-la-victoire', 1, 3);
    // Contre le bâtiment adverse de sa colonne : +3.
    const tireur = poser(e, TEMOIN, 0, 3, 7);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: tireur.uid, cible: { batiment: adv.uid } });
    expect(e.batiments.find((b) => b.uid === adv.uid)).toBeUndefined(); // 2 + 3 dégâts : ses 5 PV
    // Contre un bâtiment d'une autre colonne : rien de plus.
    let f = positionVide('combat');
    poserBatiment(f, 'universelles-chemin-de-la-victoire', 0, 3);
    const b2 = poserBatiment(f, 'universelles-chemin-de-la-victoire', 1, 5);
    const t2 = poser(f, TEMOIN, 0, 5, 7);
    f = jouer(f, { type: 'attaquer', joueur: 0, pion: t2.uid, cible: { batiment: b2.uid } });
    expect(f.batiments.find((b) => b.uid === b2.uid)!.pv).toBe(5 - 2);
  });

  it('universelles-dresseur-de-bete (Dresseur de bête) : vos pions Bête ont +1 ATK', () => {
    expect(modele('universelles-dresseur-de-bete')).toMatchObject({ atk: 1, pv: 5, coutDollars: 4 });
    const e = positionVide('combat');
    poser(e, 'universelles-dresseur-de-bete', 0, 0, 0);
    const bete = poser(e, 'renanda-bombe-vivante', 0, 2, 1); // Bête
    const autre = poser(e, TEMOIN, 0, 3, 1);
    const adverse = poser(e, 'renanda-bombe-vivante', 1, 2, 6);
    expect([bete, autre, adverse].map((q) => pion(e, q.uid)!.atk)).toEqual([1, 2, 0]);
  });

  it('renanda-docks-avances (Hodora) : votre 3e rangée est une zone de déploiement pour vos pions, et votre 6e rangée pour vos pions bâtiments', () => {
    const e = positionVide('jeu');
    poserBatiment(e, 'renanda-docks-avances', 0, 2);
    const pionsOrd = casesDePose(e, 0, modele('universelles-mercenaire'));
    expect(pionsOrd).toContainEqual({ x: 0, y: 2 });
    expect(pionsOrd).not.toContainEqual({ x: 0, y: 5 });
    const tour = casesDePose(e, 0, modele('universelles-avant-poste'));
    expect(tour).toContainEqual({ x: 0, y: 5 });
    expect(tour).not.toContainEqual({ x: 0, y: 6 });
    // L'adversaire n'en profite pas.
    expect(casesDePose(e, 1, modele('universelles-avant-poste'))).not.toContainEqual({ x: 0, y: 2 });
  });

  it('recompense-eraserias-destructeur-de-planete (Eraserias - Destructeur de planète) : 10/10, Vol, Explosif, Blindé (19/12/2026 : ATK fixe)', () => {
    expect(modele('recompense-eraserias-destructeur-de-planete')).toMatchObject({ atk: 10, pv: 10, categorie: 'Pion' });
    const e = positionVide('combat');
    const d = poser(e, 'recompense-eraserias-destructeur-de-planete', 0, 3, 1);
    expect(d).toMatchObject({ atk: 10, pv: 10 });
    expect(d.motsCles).toEqual(expect.arrayContaining(['Vol', 'Explosif', 'Blindé']));
    // L'ATK ne suit plus les PV.
    fixerStats(e, d, { pv: 4 });
    recalculer(e);
    expect(pion(e, d.uid)).toMatchObject({ atk: 10, pv: 4 });
  });
});

describe('Empereurs du 16/12/2026 au soir', () => {
  it('empereur-l-inconnue (L\'inconnue) : 1/10 ; actif, gagnez 1 faveur au choix', () => {
    let e = positionVide('actifs');
    const i = empereur(e, 0, 'empereur-l-inconnue', 3, 1);
    expect(i).toMatchObject({ atk: 1, pv: 10 });
    const avant = { ...e.joueurs[0].faveurs };
    e = jouer(e, { type: 'activer', joueur: 0, source: i.uid });
    if (e.decision) e = choisir(e, option(e, { deck: 'hera' }));
    const gains = Object.entries(e.joueurs[0].faveurs).filter(([k, v]) => v !== avant[k as keyof typeof avant]);
    expect(gains).toEqual([['hera', avant.hera + 1]]);
  });

  it('empereur-rakrygma-le-pouvoir-et-l-impuissance (Rakrygma) : vos pions Humain, Hesh\'Lir et Nash Mur ont +1 ATK et +1 PV, sans cumul entre ses deux Empereurs', () => {
    const e = positionVide('combat');
    empereur(e, 0, 'empereur-rakrygma-le-pouvoir-et-l-impuissance', 3, 0, 'vrai');
    poser(e, 'empereur', 0, 4, 0, 'faux');
    const humain = poser(e, 'renanda-chevalier', 0, 2, 1); // Humain 2/4
    const nash = poser(e, 'renanda-mecanicienne-de-bord', 0, 5, 1); // Nash Mur 1/1 (Méduse de Nash)
    const bete = poser(e, 'renanda-bombe-vivante', 0, 6, 1); // Bête 1/1
    const adverse = poser(e, 'renanda-chevalier', 1, 2, 6);
    recalculer(e);
    expect(pion(e, humain.uid)).toMatchObject({ atk: 3, pv: 5 });
    expect(pion(e, nash.uid)).toMatchObject({ atk: 2, pv: 2 });
    expect(pion(e, bete.uid)).toMatchObject({ atk: 0, pv: 2 });
    expect(pion(e, adverse.uid)).toMatchObject({ atk: 2, pv: 4 });
  });
});

describe('Fatigue croissante (16/12/2026 au soir)', () => {
  it('deck vide : au début de chacun de ses tours, tous ses pions et Empereurs perdent 1, puis 2, 4, 8…', () => {
    let e = positionVide('jeu', { fatigueCroissante: true });
    const emp = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const p = poser(e, TEMOIN, 0, 2, 1);
    const adv = poser(e, TEMOIN, 1, 2, 6);
    fixerStats(e, pion(e, emp.uid)!, { pv: 30 });
    fixerStats(e, pion(e, p.uid)!, { pv: 30 });
    fixerStats(e, pion(e, adv.uid)!, { pv: 30 });
    e.construits.piles[0] = [];
    const pertes: number[] = [];
    for (let n = 0; n < 4; n++) {
      const avant = pion(e, p.uid)!.pv;
      e = jusqua(jusqua(e, 'jeu', 1), 'jeu', 0);
      pertes.push(avant - pion(e, p.uid)!.pv);
      expect(pion(e, emp.uid)!.pv).toBe(pion(e, p.uid)!.pv);
    }
    expect(pertes).toEqual([1, 2, 4, 8]);
    expect(pion(e, adv.uid)!.pv).toBe(30); // son deck n'est pas vide
    // Sans l'option (parties sauvegardées avant) : 1 dégât à chaque Empereur, les pions épargnés.
    let f = positionVide('jeu', { fatigueCroissante: false });
    const emp2 = poser(f, 'empereur', 0, 3, 0, 'vrai');
    const p2 = poser(f, TEMOIN, 0, 2, 1);
    f.construits.piles[0] = [];
    f = jusqua(jusqua(f, 'jeu', 1), 'jeu', 0);
    f = jusqua(jusqua(f, 'jeu', 1), 'jeu', 0);
    expect(pion(f, emp2.uid)!.pv).toBe(5 - 2);
    expect(pion(f, p2.uid)!.pv).toBe(2);
  });
});
