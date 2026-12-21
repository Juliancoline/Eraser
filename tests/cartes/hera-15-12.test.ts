// Cartes d'Héra créées ou refaites dans l'atelier le 15/12/2026 (et le jeton Zal'Dry) : un test par carte, qui joue
// l'effet traduit dans data/effets/hera.json (et data/effets/jetons.json), avec l'interprétation notée dans sa question.

import { describe, expect, it } from 'vitest';
import { appliquer, coutCarte } from '../../src/moteur/partie.ts';
import { ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Case, Etat, IdJoueur, OptionDecision, Phase } from '../../src/moteur/types.ts';
import { appliquerEffets, choisir, donnerCarte, fixerStats, jouer, option, pion, poser, poserBatiment, positionVide, TEMOIN } from '../aide.ts';

// ---------------------------------------------------------------- aides

const refuse = (etat: Etat, action: Action) => expect(() => appliquer(etat, action)).toThrow(ErreurRegle);

function casesProposees(etat: Etat): Case[] {
  return (etat.decision?.options ?? []).flatMap((o: OptionDecision) => ('case' in o ? [o.case] : []));
}

function pionsProposes(etat: Etat): string[] {
  return (etat.decision?.options ?? []).flatMap((o: OptionDecision) => ('pion' in o ? [o.pion] : []));
}

/** Fait avancer la partie jusqu'à la prochaine fois que le joueur donné est dans la phase donnée. */
function avancer(etat: Etat, phase: Phase, joueur: IdJoueur): Etat {
  let e = etat;
  for (let garde = 0; garde < 60; garde++) {
    if (garde > 0 && e.phase === phase && e.joueurActif === joueur) return e;
    if (e.decision) throw new Error(`Choix inattendu : ${e.decision.consigne}`);
    const j = e.joueurActif;
    if (e.phase === 'pioche') e = jouer(e, e.pioche ? { type: 'garder_carte', joueur: j, index: 0 } : { type: 'piocher', joueur: j });
    else e = jouer(e, { type: 'passer', joueur: j });
  }
  throw new Error(`Phase ${phase} du joueur ${joueur} jamais atteinte.`);
}

/** Faveurs Héra que le joueur 0 gagne d'un tour à l'autre avec ce bâtiment au niveau 3. */
function productionHera(id: string): number {
  const e = positionVide('actifs');
  poserBatiment(e, id, 0, 4, 3);
  const avant = e.joueurs[0].faveurs.hera;
  return avancer(e, 'jeu', 0).joueurs[0].faveurs.hera - avant;
}

function empereurs(e: Etat) {
  return {
    vrai0: poser(e, 'empereur', 0, 3, 0, 'vrai'), faux0: poser(e, 'empereur', 0, 4, 0, 'faux'),
    vrai1: poser(e, 'empereur', 1, 3, 7, 'vrai'), faux1: poser(e, 'empereur', 1, 4, 7, 'faux'),
  };
}

const pvTotal = (e: Etat, uids: string[]) => uids.reduce((s, u) => s + (pion(e, u)?.pv ?? 0), 0);

// ---------------------------------------------------------------- bâtiments

describe('Bâtiments d\'Héra refaits le 15/12/2026', () => {
  it('hera-autel-du-sacrifice : produit 1 / 2 / 3 faveurs Héra ; actif, 1 dégât à un de vos Empereurs pour 2 faveurs Héra', () => {
    expect(productionHera('hera-autel-du-sacrifice')).toBe(3);
    const e = positionVide('actifs');
    const b = poserBatiment(e, 'hera-autel-du-sacrifice', 0, 2);
    const { vrai0, faux0, vrai1 } = empereurs(e);
    const hera = e.joueurs[0].faveurs.hera;
    let s = jouer(e, { type: 'activer', joueur: 0, source: b.uid });
    expect(pionsProposes(s).sort()).toEqual([vrai0.uid, faux0.uid].sort()); // un de vos Empereurs, au choix
    expect(pionsProposes(s)).not.toContain(vrai1.uid);
    s = choisir(s, option(s, { pion: faux0.uid }));
    expect(pion(s, faux0.uid)!.pv).toBe(4);
    expect(pion(s, vrai0.uid)!.pv).toBe(5);
    expect(s.joueurs[0].faveurs.hera).toBe(hera + 2);
    // Sans Empereur : rien à blesser, l'actif est refusé.
    const e2 = positionVide('actifs');
    const b2 = poserBatiment(e2, 'hera-autel-du-sacrifice', 0, 2);
    refuse(e2, { type: 'activer', joueur: 0, source: b2.uid });
  });

  it('hera-puits-des-engeances (Portail de Morgul) : produit des faveurs Héra ; actif, 3 faveurs Héra pour un Être du néant dans la colonne du bâtiment', () => {
    expect(productionHera('hera-puits-des-engeances')).toBe(3);
    const e = positionVide('actifs');
    const b = poserBatiment(e, 'hera-puits-des-engeances', 0, 4);
    e.joueurs[0].faveurs.hera = 3;
    let s = jouer(e, { type: 'activer', joueur: 0, source: b.uid });
    expect(casesProposees(s).sort((a, z) => a.y - z.y)).toEqual([{ x: 4, y: 0 }, { x: 4, y: 1 }]);
    s = choisir(s, option(s, { case: { x: 4, y: 1 } }));
    expect(s.joueurs[0].faveurs.hera).toBe(0);
    const etre = s.pions.find((p) => p.modele === 'jeton-engeance')!;
    expect(etre).toMatchObject({ x: 4, y: 1, proprietaire: 0, atk: 5, pv: 2 });
    expect([...etre.motsCles].sort()).toEqual(['Bouclier', 'Vol']);
    // 2 faveurs : refusé.
    const e2 = positionVide('actifs');
    const b2 = poserBatiment(e2, 'hera-puits-des-engeances', 0, 4);
    e2.joueurs[0].faveurs.hera = 2;
    refuse(e2, { type: 'activer', joueur: 0, source: b2.uid });
  });

  it('hera-gibet-des-rois (Cité de Sang) : produit des faveurs Héra ; actif, 5 dégâts au premier pion ou Empereur de la colonne de ce bâtiment, allié ou adverse', () => {
    expect(productionHera('hera-gibet-des-rois')).toBe(3);
    const e = positionVide('actifs');
    const b = poserBatiment(e, 'hera-gibet-des-rois', 0, 2);
    const allie = poser(e, TEMOIN, 0, 2, 3);
    fixerStats(e, allie, { pv: 9 });
    const adverse = poser(e, TEMOIN, 1, 2, 5);
    fixerStats(e, adverse, { pv: 9 });
    let s = jouer(e, { type: 'activer', joueur: 0, source: b.uid });
    expect(s.decision).toBeNull(); // pas de choix : le premier de la colonne, vu du bâtiment
    expect(pion(s, allie.uid)!.pv).toBe(4);
    expect(pion(s, adverse.uid)!.pv).toBe(9);
    // Le premier est un Empereur adverse : il est touché.
    const e2 = positionVide('actifs');
    const b2 = poserBatiment(e2, 'hera-gibet-des-rois', 0, 3);
    const vrai1 = poser(e2, 'empereur', 1, 3, 7, 'vrai');
    fixerStats(e2, vrai1, { pv: 8 });
    s = jouer(e2, { type: 'activer', joueur: 0, source: b2.uid });
    expect(pion(s, vrai1.uid)!.pv).toBe(3);
    // Le premier est un de vos Empereurs : c'est lui qui est touché.
    const e4 = positionVide('actifs');
    const b4 = poserBatiment(e4, 'hera-gibet-des-rois', 0, 3);
    const em4 = empereurs(e4);
    fixerStats(e4, em4.vrai0, { pv: 8 });
    s = jouer(e4, { type: 'activer', joueur: 0, source: b4.uid });
    expect(pion(s, em4.vrai0.uid)!.pv).toBe(3);
    expect(pion(s, em4.vrai1.uid)!.pv).toBe(5);
    // Colonne vide : rien à toucher, l'actif est refusé.
    const e3 = positionVide('actifs');
    const b3 = poserBatiment(e3, 'hera-gibet-des-rois', 0, 6);
    refuse(e3, { type: 'activer', joueur: 0, source: b3.uid });
  });

  it('hera-pluie-de-sang : bâtiment commun à 1 PO ; produit des faveurs Héra ; actif, 1 dégât au premier pion ou Empereur de sa colonne', () => {
    expect(productionHera('hera-pluie-de-sang')).toBe(3);
    const e = positionVide('jeu');
    e.joueurs[0].dollars = 1;
    expect(coutCarte(e, 0, { uid: 'x', modele: 'hera-pluie-de-sang' })).toEqual({ dollars: 1, faveurs: {} });
    const e2 = positionVide('actifs');
    const b = poserBatiment(e2, 'hera-pluie-de-sang', 0, 5);
    expect(b.pv).toBe(5);
    const premier = poser(e2, TEMOIN, 1, 5, 4);
    const second = poser(e2, TEMOIN, 1, 5, 6);
    const s = jouer(e2, { type: 'activer', joueur: 0, source: b.uid });
    expect(pion(s, premier.uid)!.pv).toBe(1);
    expect(pion(s, second.uid)!.pv).toBe(2);
  });
});

// ---------------------------------------------------------------- pions

describe('Pions d\'Héra créés ou refaits le 15/12/2026', () => {
  it('hera-mage-de-sang-2 (Mage de sang) : actif, 1 dégât à un de vos pions ou Empereurs, qui gagne +1 ATK', () => {
    const e = positionVide('actifs');
    const mage = poser(e, 'hera-mage-de-sang-2', 0, 3, 2);
    expect([mage.atk, mage.pv]).toEqual([3, 2]);
    const allie = poser(e, TEMOIN, 0, 6, 2);
    const { vrai0, vrai1 } = empereurs(e);
    const adverse = poser(e, TEMOIN, 1, 2, 5);
    let s = jouer(e, { type: 'activer', joueur: 0, source: mage.uid });
    // Le choix nomme le pion dont l'actif le demande (filet de visée de l'interface, 15/12/2026).
    expect(s.decision?.source).toBe(mage.uid);
    expect(pionsProposes(s)).toEqual(expect.arrayContaining([allie.uid, vrai0.uid]));
    expect(pionsProposes(s)).not.toContain(adverse.uid);
    expect(pionsProposes(s)).not.toContain(vrai1.uid);
    s = choisir(s, option(s, { pion: allie.uid }));
    expect([pion(s, allie.uid)!.atk, pion(s, allie.uid)!.pv]).toEqual([3, 1]);
    // Sur un Empereur.
    const e2 = positionVide('actifs');
    const m2 = poser(e2, 'hera-mage-de-sang-2', 0, 3, 2);
    const em = empereurs(e2);
    s = jouer(e2, { type: 'activer', joueur: 0, source: m2.uid });
    s = choisir(s, option(s, { pion: em.faux0.uid }));
    expect([pion(s, em.faux0.uid)!.atk, pion(s, em.faux0.uid)!.pv]).toEqual([2, 4]);
    // Le bonus est permanent.
    s = jouer(s, { type: 'passer', joueur: 0 });
    expect(pion(s, em.faux0.uid)!.atk).toBe(2);
  });

  it('hera-ba-hal-traitre-zal-dry (Z\'bela - le Traître) : actif, sacrifiez un jeton Zal\'Dry pour 1 dégât à un Empereur adverse aléatoire', () => {
    const e = positionVide('actifs');
    const b = poser(e, 'hera-ba-hal-traitre-zal-dry', 0, 3, 2);
    expect([b.atk, b.pv]).toEqual([4, 2]);
    expect(coutCarte(e, 0, { uid: 'x', modele: 'hera-ba-hal-traitre-zal-dry' }).faveurs).toEqual({ hera: 2, khim_tay: 2 });
    const goule = poser(e, 'jeton-goule', 0, 5, 2);
    const autre = poser(e, TEMOIN, 0, 6, 2);
    const em = empereurs(e);
    const adverses = [em.vrai1.uid, em.faux1.uid];
    let s = jouer(e, { type: 'activer', joueur: 0, source: b.uid });
    expect(s.decision).toBeNull(); // un seul Zal'Dry : choisi d'office (pas le témoin)
    expect(pion(s, goule.uid)).toBeUndefined();
    expect(pion(s, autre.uid)).toBeDefined();
    expect(pvTotal(s, adverses)).toBe(10 - 1); // le Zal'Dry n'a plus d'effet à sa mort (16/12/2026)
    expect(pvTotal(s, [em.vrai0.uid, em.faux0.uid])).toBe(10); // jamais vos Empereurs
    // Sans Zal'Dry : refusé.
    const e2 = positionVide('actifs');
    const b2 = poser(e2, 'hera-ba-hal-traitre-zal-dry', 0, 3, 2);
    poser(e2, TEMOIN, 0, 6, 2);
    empereurs(e2);
    refuse(e2, { type: 'activer', joueur: 0, source: b2.uid });
  });

  it('hera-kysos (Kysös) : Vol ; +5 ATK dès qu\'un de vos Faux-Empereurs a été éliminé', () => {
    const e = positionVide('combat');
    const k = poser(e, 'hera-kysos', 0, 3, 2);
    expect([k.atk, k.pv, k.motsCles]).toEqual([1, 1, ['Vol']]);
    const em = empereurs(e);
    // Le Faux-Empereur adverse éliminé ne compte pas.
    pion(e, em.faux1.uid)!.pv = 0;
    let s = jouer(e, { type: 'passer', joueur: 0 });
    expect(pion(s, em.faux1.uid)).toBeUndefined();
    expect(pion(s, k.uid)!.atk).toBe(1);
    // Le vôtre éliminé : +5 ATK, jusqu'à la fin de la partie.
    pion(s, em.faux0.uid)!.pv = 0;
    s = jouer(s, { type: 'passer', joueur: 0 });
    expect(pion(s, em.faux0.uid)).toBeUndefined();
    expect(pion(s, k.uid)!.atk).toBe(6);
    s = avancer(s, 'combat', 0);
    expect(pion(s, k.uid)!.atk).toBe(6);
  });

  it('hera-mirenred-l-opportunite (Mirenred) : chaque carte que vous piochez rapporte 1 faveur Héra', () => {
    const e = positionVide('pioche');
    e.piocheFaite = false;
    poser(e, 'hera-mirenred-l-opportunite', 0, 3, 2);
    const hera = e.joueurs[0].faveurs.hera;
    // Pioche du tour.
    let s = jouer(e, { type: 'piocher', joueur: 0 });
    if (s.pioche) s = jouer(s, { type: 'garder_carte', joueur: 0, index: 0 });
    expect(s.joueurs[0].faveurs.hera).toBe(hera + 1);
    // Pioche par un effet : 1 faveur par carte.
    const r = appliquerEffets(s, 0, [{ brique: 'piocher', nombre: 2, deck: 'choix' }]);
    let t = r.etat;
    while (t.decision) t = choisir(t, 0);
    expect(t.joueurs[0].faveurs.hera).toBe(hera + 3);
    // L'adversaire pioche : rien.
    const r2 = appliquerEffets(t, 1, [{ brique: 'piocher', nombre: 1, deck: 'choix' }]);
    let u = r2.etat;
    while (u.decision) u = choisir(u, 0);
    expect(u.joueurs[0].faveurs.hera).toBe(hera + 3);
  });

  it('hera-sangsue-geante (Sangsue Géante) : Magnétique ; coûte 0 si un de vos Empereurs a subi des dégâts ce tour', () => {
    const e = positionVide('actifs');
    const carte = donnerCarte(e, 0, 'hera-sangsue-geante');
    expect(coutCarte(e, 0, e.joueurs[0].main.find((c) => c.uid === carte)!).faveurs).toEqual({ hera: 4 });
    const em = empereurs(e);
    // Un Empereur adverse blessé ne compte pas.
    let s = appliquerEffets(e, 0, [{ brique: 'infliger', cible: { qui: 'choix', objet: 'empereur', camp: 'adverse' }, valeur: 1 }]).etat;
    s = choisir(s, 0);
    expect(coutCarte(s, 0, s.joueurs[0].main.find((c) => c.uid === carte)!).faveurs).toEqual({ hera: 4 });
    // Un des vôtres blessé (le Faux-Empereur suffit) : gratuite.
    const b = poserBatiment(s, 'hera-autel-du-sacrifice', 0, 1);
    s = jouer(s, { type: 'activer', joueur: 0, source: b.uid });
    s = choisir(s, option(s, { pion: em.faux0.uid }));
    expect(coutCarte(s, 0, s.joueurs[0].main.find((c) => c.uid === carte)!)).toEqual({ dollars: 0, faveurs: { hera: 0 } });
    s = avancer(s, 'jeu', 0);
    // Au tour suivant, plus de blessure ce tour : le prix revient.
    expect(coutCarte(s, 0, s.joueurs[0].main.find((c) => c.uid === carte)!).faveurs).toEqual({ hera: 4 });
    // Ce tour-ci, blessé puis joué sans aucune faveur.
    s.joueurs[0].faveurs.hera = 0;
    s = appliquerEffets(s, 0, [{ brique: 'infliger', cible: { qui: 'choix', objet: 'empereur', camp: 'allie' }, valeur: 1 }]).etat;
    s = choisir(s, option(s, { pion: em.vrai0.uid }));
    s = jouer(s, { type: 'jouer_carte', joueur: 0, carte, case: { x: 6, y: 1 } });
    const sangsue = s.pions.find((p) => p.carte?.uid === carte)!;
    expect(sangsue).toMatchObject({ atk: 3, pv: 4 });
    expect(sangsue.motsCles).toContain('Magnétique');
    // Note de Julian du 16/12/2026 : blessé pendant le tour adverse, la Sangsue est gratuite au tour suivant (tour 1 compris).
    const autre = donnerCarte(s, 0, 'hera-sangsue-geante');
    let t = avancer(s, 'jeu', 1);
    t = appliquerEffets(t, 1, [{ brique: 'infliger', cible: { qui: 'choix', objet: 'empereur', camp: 'adverse' }, valeur: 1 }]).etat;
    t = choisir(t, option(t, { pion: em.faux0.uid }));
    t = avancer(t, 'jeu', 0);
    expect(coutCarte(t, 0, t.joueurs[0].main.find((c) => c.uid === autre)!).faveurs).toEqual({ hera: 0 });
    // Un tour de plus sans blessure : le prix revient.
    t = avancer(avancer(t, 'jeu', 1), 'jeu', 0);
    expect(coutCarte(t, 0, t.joueurs[0].main.find((c) => c.uid === autre)!).faveurs).toEqual({ hera: 4 });
    // Parties d'avant : seulement le tour en cours.
    const v = avancer(s, 'jeu', 1);
    v.options.empereurBlesseManche = undefined;
    let w = appliquerEffets(v, 1, [{ brique: 'infliger', cible: { qui: 'choix', objet: 'empereur', camp: 'adverse' }, valeur: 1 }]).etat;
    w = choisir(w, option(w, { pion: em.faux0.uid }));
    w = avancer(w, 'jeu', 0);
    expect(coutCarte(w, 0, w.joueurs[0].main.find((c) => c.uid === autre)!).faveurs).toEqual({ hera: 4 });
  });

  it("hera-unathamas (Destruction, 21/12/2026) : Bouclier, Conquérant ; actif, sacrifiez un autre pion allié, ce pion gagne +2 ATK et +2 PV puis avance de 1 case vers l'Empereur adverse le plus proche, qu'il attaque s'il le bloque, autant de fois que voulu", () => {
    const e = positionVide('actifs');
    expect(coutCarte(e, 0, { uid: 'x', modele: 'hera-unathamas' }).faveurs).toEqual({ filitus: 7, hera: 7 });
    const u = poser(e, 'hera-unathamas', 0, 3, 2);
    expect([u.atk, u.pv]).toEqual([1, 1]);
    expect(u.motsCles).toEqual(['Bouclier', 'Conquérant']);
    const a = poser(e, TEMOIN, 0, 1, 2);
    const b = poser(e, 'jeton-goule', 0, 5, 2); // un jeton se sacrifie aussi
    const c = poser(e, TEMOIN, 0, 6, 2);
    const proche = poser(e, 'empereur', 1, 3, 5, 'vrai');
    poser(e, 'empereur', 1, 7, 7, 'faux');
    const mien = poser(e, 'empereur', 0, 0, 0, 'vrai');
    let s = jouer(e, { type: 'activer', joueur: 0, source: u.uid });
    expect(pionsProposes(s).sort()).toEqual([a.uid, b.uid, c.uid].sort()); // ni lui-même, ni un Empereur, ni un adverse
    expect(pionsProposes(s)).not.toContain(mien.uid);
    s = choisir(s, option(s, { pion: a.uid }));
    expect(pion(s, a.uid)).toBeUndefined();
    // +2 ATK et +2 PV, puis 1 case vers l'Empereur adverse le plus proche (en 3,5), sans choix.
    expect(s.decision).toBeNull();
    expect(pion(s, u.uid)).toMatchObject({ atk: 3, pv: 3, x: 3, y: 3 });
    s = jouer(s, { type: 'activer', joueur: 0, source: u.uid });
    s = choisir(s, option(s, { pion: b.uid }));
    expect(pion(s, u.uid)).toMatchObject({ atk: 5, pv: 5, x: 3, y: 4 });
    // Bloqué par l'Empereur adverse : il l'attaque.
    const pvAvant = pion(s, proche.uid)!.pv;
    s = jouer(s, { type: 'activer', joueur: 0, source: u.uid }); // un seul pion restant : choisi d'office
    expect(s.decision).toBeNull();
    expect(pion(s, u.uid)).toMatchObject({ atk: 7, pv: 7, x: 3, y: 4 });
    expect(pion(s, proche.uid)?.pv ?? 0).toBe(Math.max(0, pvAvant - 7));
    // Plus d'autre pion allié : refusé.
    refuse(s, { type: 'activer', joueur: 0, source: u.uid });
  });

  it('hera-unathamas (Destruction) : bloqué par un allié, il ne bouge pas et n\'attaque pas', () => {
    const e = positionVide('actifs');
    const u = poser(e, 'hera-unathamas', 0, 3, 2);
    const a = poser(e, TEMOIN, 0, 1, 2);
    const allie = poser(e, TEMOIN, 0, 3, 3);
    poser(e, 'empereur', 1, 3, 6, 'vrai');
    let s = jouer(e, { type: 'activer', joueur: 0, source: u.uid });
    s = choisir(s, option(s, { pion: a.uid }));
    expect(pion(s, u.uid)).toMatchObject({ atk: 3, pv: 3, x: 3, y: 2 });
    expect(pion(s, allie.uid)!.pv).toBe(allie.pv);
  });
});

// ---------------------------------------------------------------- sort

describe('Sort d\'Héra créé le 15/12/2026', () => {
  it('hera-baiser-d-hera (Baiser d\'Héra) : 3 dégâts à un de vos Empereurs pour éliminer un pion adverse', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 4;
    const em = empereurs(e);
    const cible = poser(e, TEMOIN, 1, 2, 5);
    fixerStats(e, cible, { pv: 20 });
    cible.base.motsCles.push('Bouclier');
    const autre = poser(e, TEMOIN, 1, 5, 5);
    const allie = poser(e, TEMOIN, 0, 5, 2);
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, 'hera-baiser-d-hera') });
    expect(s.joueurs[0].faveurs.hera).toBe(0);
    // Le prix d'abord : un de vos Empereurs.
    expect(pionsProposes(s).sort()).toEqual([em.vrai0.uid, em.faux0.uid].sort());
    s = choisir(s, option(s, { pion: em.faux0.uid }));
    expect(pion(s, em.faux0.uid)!.pv).toBe(2);
    // Puis un pion adverse, pas un Empereur, pas un allié.
    expect(pionsProposes(s).sort()).toEqual([cible.uid, autre.uid].sort());
    s = choisir(s, option(s, { pion: cible.uid }));
    expect(pion(s, cible.uid)).toBeUndefined(); // éliminé, malgré ses PV et son Bouclier
    expect(pion(s, autre.uid)).toBeDefined();
    expect(pion(s, allie.uid)).toBeDefined();
  });

  // Bug du moteur (15/12/2026) : un sort sans cible pour son effet devrait être refusé avant d'être payé (CLAUDE.md,
  // « Un sort ou un actif sans aucune cible possible est refusé avant d'être payé »). Avec un coût en effets (« infligez
  // 3 dégâts à un de vos Empereurs pour… »), seule la cible du coût est vérifiée : le sort est joué, les 4 faveurs
  // payées, l'Empereur blessé de 3, puis « sans_cible ». À réactiver quand le moteur vérifiera aussi les effets.
  it('hera-baiser-d-hera : sans pion adverse, le sort est refusé (et l\'Empereur n\'est pas blessé)', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 4;
    empereurs(e);
    refuse(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, 'hera-baiser-d-hera') });
  });
});

// ---------------------------------------------------------------- jeton

describe('Jeton Zal\'Dry (15/12/2026)', () => {
  it('jeton-goule (Zal\'Dry) : 4 ATK, 3 PV, Enragé ; plus d\'effet à sa mort (16/12/2026)', () => {
    const e = positionVide('combat');
    const em = empereurs(e);
    const goule = poser(e, 'jeton-goule', 1, 3, 4);
    expect(goule.motsCles).toEqual(['Conquérant']);
    expect([goule.atk, goule.pv]).toEqual([4, 3]);
    const tueur = poser(e, TEMOIN, 0, 3, 3);
    fixerStats(e, tueur, { atk: 3 });
    const s = jouer(e, { type: 'attaquer', joueur: 0, pion: tueur.uid, cible: { pion: goule.uid } });
    expect(pion(s, goule.uid)).toBeUndefined();
    expect(pvTotal(s, [em.vrai0.uid, em.faux0.uid])).toBe(10);
    expect(pvTotal(s, [em.vrai1.uid, em.faux1.uid])).toBe(10);
  });
});
