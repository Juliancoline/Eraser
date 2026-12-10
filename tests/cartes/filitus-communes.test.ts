// Un test par carte commune du deck Filitus : chaque effet (texte de la carte, traduit dans data/effets/filitus.json)
// produit bien ce qu'il dit dans le moteur.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { pionEn } from '../../src/moteur/geometrie.ts';
import {
  appliquer, ciblesPossibles, decksAutorises, deplacementsPossibles, joueurAttendu, raisonNePeutPasActiver,
} from '../../src/moteur/partie.ts';
import { ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Etat, IdJoueur } from '../../src/moteur/types.ts';
import { donnerCarte, jouer, jouerAvec, option, pion, poser, poserBatiment, positionVide } from '../aide.ts';

const erreur = (etat: Etat, action: Action) => expect(() => appliquer(etat, action)).toThrow(ErreurRegle);

/** Répond au choix en attente s'il y en a un (une option unique est choisie automatiquement par le moteur). */
function repondre(e: Etat, quoi: Parameters<typeof option>[1]): Etat {
  if (!e.decision) return e;
  return jouer(e, { type: 'choisir', joueur: e.decision.joueur, option: option(e, quoi) });
}

/** Fait avancer la partie (pioche dans le premier deck autorisé, passe les phases) jusqu'à la phase et au joueur voulus. */
function passerJusqua(e: Etat, phase: Etat['phase'], joueur: IdJoueur): Etat {
  for (let garde = 0; garde < 40 && !(e.phase === phase && e.joueurActif === joueur); garde++) {
    const j = joueurAttendu(e);
    if (e.decision) throw new Error(`Choix inattendu : ${e.decision.consigne}`);
    if (e.phase === 'pioche') {
      if (!e.pioche) e = jouer(e, { type: 'choisir_deck', joueur: j, deck: decksAutorises(e, j)[0] });
      else e = jouer(e, { type: 'garder_carte', joueur: j, index: 0 });
    } else if (e.phase === 'defausse') {
      const n = e.joueurs[j].main.length - e.options.tailleMainMax;
      e = jouer(e, { type: 'defausser', joueur: j, cartes: e.joueurs[j].main.slice(0, n).map((c) => c.uid) });
    } else e = jouer(e, { type: 'passer', joueur: j });
  }
  expect(e.phase).toBe(phase);
  expect(e.joueurActif).toBe(joueur);
  return e;
}

const batiment = (e: Etat, uid: string) => e.batiments.find((b) => b.uid === uid);

describe('Cartes communes de Filitus', () => {
  // ------------------------------------------------------------------ pions

  it("filitus-chevalier : se soigne de 2 PV quand il élimine un pion", () => {
    let e = positionVide('combat');
    const c = poser(e, 'filitus-chevalier', 0, 3, 3);
    expect(c).toMatchObject({ atk: 2, pv: 4, pvMax: 4 });
    c.pv = 1;
    const cible = poser(e, 'filitus-archer', 1, 3, 4); // 1 PV
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: c.uid, cible: { pion: cible.uid } });
    expect(pion(e, cible.uid)).toBeUndefined();
    expect(pion(e, c.uid)!.pv).toBe(3);
    // Sans élimination, pas de soin.
    let e2 = positionVide('combat');
    const c2 = poser(e2, 'filitus-chevalier', 0, 3, 3);
    c2.pv = 1;
    const solide = poser(e2, 'filitus-golem-de-pierre', 1, 3, 4);
    e2 = jouer(e2, { type: 'attaquer', joueur: 0, pion: c2.uid, cible: { pion: solide.uid } });
    expect(pion(e2, c2.uid)!.pv).toBe(1);
  });

  it('filitus-guerrier : à sa mort, soigne 2 PV à un pion allié adjacent', () => {
    let e = positionVide('combat');
    const attaquant = poser(e, 'hera-guerrier', 0, 3, 3); // 4 ATK
    const g = poser(e, 'filitus-guerrier', 1, 3, 4);
    expect(g).toMatchObject({ atk: 4, pv: 3 });
    const gauche = poser(e, 'filitus-chevalier', 1, 2, 4);
    const droite = poser(e, 'filitus-chevalier', 1, 4, 4);
    const loin = poser(e, 'filitus-chevalier', 1, 6, 6);
    for (const p of [gauche, droite, loin]) p.pv = 1;
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: attaquant.uid, cible: { pion: g.uid } });
    expect(pion(e, g.uid)).toBeUndefined();
    expect(e.decision?.joueur).toBe(1);
    const candidats = e.decision!.options.map((o) => ('pion' in o ? o.pion : null));
    expect(candidats).not.toContain(loin.uid);
    e = repondre(e, { pion: droite.uid });
    expect(pion(e, droite.uid)!.pv).toBe(3);
    expect(pion(e, gauche.uid)!.pv).toBe(1);
    expect(pion(e, loin.uid)!.pv).toBe(1);
  });

  it('filitus-archer : actif, soigne 1 PV à un pion allié à portée', () => {
    let e = positionVide('actifs');
    const a = poser(e, 'filitus-archer', 0, 0, 0);
    expect(a).toMatchObject({ atk: 2, pv: 1 });
    const proche = poser(e, 'filitus-chevalier', 0, 0, 3); // portée 4 H V
    const horsPortee = poser(e, 'filitus-chevalier', 0, 5, 5);
    proche.pv = 1;
    horsPortee.pv = 1;
    e = jouer(e, { type: 'activer', joueur: 0, source: a.uid });
    e = repondre(e, { pion: proche.uid });
    expect(pion(e, proche.uid)!.pv).toBe(2);
    expect(pion(e, horsPortee.uid)!.pv).toBe(1);
  });

  it('filitus-frere-soigneur : actif, soigne 2 PV à un pion ou Empereur allié adjacent', () => {
    let e = positionVide('actifs');
    const f = poser(e, 'filitus-frere-soigneur', 0, 3, 3);
    expect(f).toMatchObject({ atk: 0, pv: 2 });
    const emp = poser(e, 'empereur', 0, 3, 4, 'vrai');
    emp.pv = 2;
    e = jouer(e, { type: 'activer', joueur: 0, source: f.uid });
    e = repondre(e, { pion: emp.uid });
    expect(pion(e, emp.uid)!.pv).toBe(4);
  });

  it('filitus-rempart : occupe 2 cases en largeur et a Blindé', () => {
    let e = positionVide('jeu');
    const uid = donnerCarte(e, 0, 'filitus-rempart');
    e.joueurs[0].faveurs.filitus = 2;
    erreur(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 7, y: 0 } }); // déborde du plateau
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 6, y: 0 } });
    const r = e.pions.find((p) => p.modele === 'filitus-rempart')!;
    expect(r).toMatchObject({ largeur: 2, atk: 0, pv: 8 });
    expect(r.motsCles).toContain('Blindé');
    expect(pionEn(e, 7, 0)?.uid).toBe(r.uid);
    // Blindé : une attaque de 2 n'en inflige que 1.
    e.phase = 'combat';
    const archer = poser(e, 'filitus-archer', 1, 7, 4);
    e.joueurActif = 1;
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: archer.uid, cible: { pion: r.uid } });
    expect(pion(e, r.uid)!.pv).toBe(7);
  });

  it('filitus-baliste : +2 dégâts contre les bâtiments et les pions bâtiments', () => {
    // Contre un pion ordinaire : ATK seule.
    let e = positionVide('combat');
    const b = poser(e, 'filitus-baliste', 0, 0, 1);
    expect(b).toMatchObject({ atk: 3, pv: 3 });
    const chevalier = poser(e, 'filitus-chevalier', 1, 0, 6);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: b.uid, cible: { pion: chevalier.uid } });
    expect(pion(e, chevalier.uid)!.pv).toBe(1);
    // Contre un pion bâtiment : 3 + 2 = 5, moins 1 pour le Blindé du Rempart.
    let e2 = positionVide('combat');
    const b2 = poser(e2, 'filitus-baliste', 0, 3, 1);
    const rempart = poser(e2, 'filitus-rempart', 1, 3, 6);
    e2 = jouer(e2, { type: 'attaquer', joueur: 0, pion: b2.uid, cible: { pion: rempart.uid } });
    expect(pion(e2, rempart.uid)!.pv).toBe(4);
    // Contre un bâtiment, depuis la dernière rangée adverse : 5 dégâts.
    let e3 = positionVide('combat');
    const b3 = poser(e3, 'filitus-baliste', 0, 2, 7);
    const bat = poserBatiment(e3, 'filitus-forge-sacree', 1, 2, 2);
    bat.pv = 6;
    e3 = jouer(e3, { type: 'attaquer', joueur: 0, pion: b3.uid, cible: { batiment: bat.uid } });
    expect(batiment(e3, bat.uid)!.pv).toBe(1);
  });

  it('filitus-golem-de-pierre : Blindé, et actif qui le soigne de 2 PV', () => {
    let e = positionVide('actifs');
    const g = poser(e, 'filitus-golem-de-pierre', 0, 3, 3);
    expect(g).toMatchObject({ atk: 1, pv: 6 });
    expect(g.motsCles).toContain('Blindé');
    g.pv = 2;
    e = jouer(e, { type: 'activer', joueur: 0, source: g.uid });
    expect(pion(e, g.uid)!.pv).toBe(4);
    // Le soin ne dépasse pas le maximum.
    let e2 = positionVide('actifs');
    const g2 = poser(e2, 'filitus-golem-de-pierre', 0, 3, 3);
    g2.pv = 5;
    e2 = jouer(e2, { type: 'activer', joueur: 0, source: g2.uid });
    expect(pion(e2, g2.uid)!.pv).toBe(6);
    // Blindé : 4 dégâts deviennent 3.
    let e3 = positionVide('combat');
    const g3 = poser(e3, 'filitus-golem-de-pierre', 1, 3, 4);
    const guerrier = poser(e3, 'hera-guerrier', 0, 3, 3);
    e3 = jouer(e3, { type: 'attaquer', joueur: 0, pion: guerrier.uid, cible: { pion: g3.uid } });
    expect(pion(e3, g3.uid)!.pv).toBe(3);
  });

  it("filitus-maitre-d-armes : Riposte", () => {
    let e = positionVide('combat');
    const m = poser(e, 'filitus-maitre-d-armes', 1, 3, 4);
    expect(m).toMatchObject({ atk: 2, pv: 3 });
    expect(m.motsCles).toContain('Riposte');
    const g = poser(e, 'hera-guerrier', 0, 3, 3);
    const pvAvant = g.pv;
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: g.uid, cible: { pion: m.uid } });
    expect(pion(e, m.uid)).toBeUndefined();
    expect(pion(e, g.uid)!.pv).toBe(pvAvant - 2);
  });

  it("filitus-porte-etendard : vos autres pions ont +1 PV, sans cumul entre Porte-étendards", () => {
    const e = positionVide('jeu');
    const pe = poser(e, 'filitus-porte-etendard', 0, 0, 0);
    expect(pe).toMatchObject({ atk: 0, pv: 3, pvMax: 3 });
    const c = poser(e, 'filitus-chevalier', 0, 3, 3);
    const emp = poser(e, 'empereur', 0, 4, 0, 'vrai');
    const ennemi = poser(e, 'filitus-chevalier', 1, 3, 6);
    expect(pion(e, c.uid)).toMatchObject({ pv: 5, pvMax: 5 });
    expect(pion(e, emp.uid)!.pvMax).toBe(5); // les Empereurs ne sont pas des pions
    expect(pion(e, ennemi.uid)!.pvMax).toBe(4);
    expect(pion(e, pe.uid)!.pvMax).toBe(3); // « vos autres pions »
    const pe2 = poser(e, 'filitus-porte-etendard', 0, 1, 0);
    expect(pion(e, c.uid)!.pvMax).toBe(5); // pas de cumul
    expect(pion(e, pe.uid)!.pvMax).toBe(4);
    expect(pion(e, pe2.uid)!.pvMax).toBe(4);
  });

  it("filitus-medecin-de-peste : actif, désinfecte une case adjacente et soigne 2 PV à un pion allié", () => {
    let e = positionVide('actifs');
    const m = poser(e, 'filitus-medecin-de-peste', 0, 3, 3);
    expect(m).toMatchObject({ atk: 1, pv: 3 });
    const blesse = poser(e, 'filitus-chevalier', 0, 0, 5);
    blesse.pv = 1;
    e.casesInfectees.push({ x: 3, y: 4 }, { x: 2, y: 3 }, { x: 5, y: 5 });
    e = jouer(e, { type: 'activer', joueur: 0, source: m.uid });
    e = repondre(e, { case: { x: 3, y: 4 } });
    e = repondre(e, { pion: blesse.uid });
    expect(e.decision).toBeNull();
    expect(e.casesInfectees).toEqual([{ x: 2, y: 3 }, { x: 5, y: 5 }]);
    expect(pion(e, blesse.uid)!.pv).toBe(3);
  });

  // ------------------------------------------------------------------ sorts

  it('filitus-benediction : un pion ou Empereur allié gagne +2 PV et Bouclier', () => {
    let e = positionVide('jeu');
    const emp = poser(e, 'empereur', 0, 3, 0, 'vrai');
    poser(e, 'filitus-chevalier', 0, 4, 1);
    const uid = donnerCarte(e, 0, 'filitus-benediction');
    e.joueurs[0].faveurs.filitus = 1;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    e = repondre(e, { pion: emp.uid });
    const apres = pion(e, emp.uid)!;
    expect(apres).toMatchObject({ pv: 7, pvMax: 7 });
    expect(apres.motsCles).toContain('Bouclier');
    expect(e.joueurs[0].faveurs.filitus).toBe(0);
    expect(e.joueurs[0].cimetiere.map((c) => c.uid)).toContain(uid);
  });

  it('filitus-priere-de-guerison : soigne 3 PV à un pion ou Empereur allié', () => {
    let e = positionVide('jeu');
    const emp = poser(e, 'empereur', 0, 3, 0, 'vrai');
    emp.pv = 1;
    const c = poser(e, 'filitus-chevalier', 0, 4, 1);
    c.pv = 3;
    const uid = donnerCarte(e, 0, 'filitus-priere-de-guerison');
    e.joueurs[0].faveurs.filitus = 1;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    e = repondre(e, { pion: emp.uid });
    expect(pion(e, emp.uid)!.pv).toBe(4);
    expect(pion(e, c.uid)!.pv).toBe(3);
  });

  it('filitus-veille-sacree : le pion ciblé ne peut ni bouger, ni attaquer, ni utiliser son actif pendant son prochain tour', () => {
    let e = positionVide('jeu');
    const cible = poser(e, 'filitus-archer', 1, 3, 6);
    const temoin = poser(e, 'filitus-archer', 1, 6, 6);
    const appat = poser(e, 'filitus-chevalier', 0, 3, 4); // à portée de l'archer adverse
    poser(e, 'filitus-chevalier', 0, 6, 3);
    appat.pv = 3; // blessé : l'actif de soin a une cible
    const uid = donnerCarte(e, 0, 'filitus-veille-sacree');
    e.joueurs[0].faveurs.filitus = 1;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    e = repondre(e, { pion: cible.uid });
    // Tour suivant de l'adversaire : le pion ciblé est bloqué, l'autre non.
    e = passerJusqua(e, 'combat', 1);
    expect(deplacementsPossibles(e, cible.uid)).toEqual([]);
    expect(deplacementsPossibles(e, temoin.uid).length).toBeGreaterThan(0);
    erreur(e, { type: 'attaquer', joueur: 1, pion: cible.uid, cible: { pion: appat.uid } });
    e = passerJusqua(e, 'actifs', 1);
    expect(raisonNePeutPasActiver(e, cible.uid)).not.toBeNull();
    expect(raisonNePeutPasActiver(e, temoin.uid)).toBeNull();
    // Au tour adverse suivant, l'effet a pris fin.
    e = passerJusqua(e, 'combat', 1);
    expect(deplacementsPossibles(e, cible.uid).length).toBeGreaterThan(0);
    expect(ciblesPossibles(e, cible.uid).pions).toContain(appat.uid);
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: cible.uid, cible: { pion: appat.uid } });
    expect(pion(e, appat.uid)!.pv).toBe(1);
  });

  it('filitus-moisson : gagnez 2 faveurs Filitus', () => {
    let e = positionVide('jeu');
    expect(modele('filitus-moisson').coutFaveurs).toEqual({});
    const uid = donnerCarte(e, 0, 'filitus-moisson');
    const avant = e.joueurs[0].faveurs.filitus;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(e.joueurs[0].faveurs.filitus).toBe(avant + 2);
  });

  it('filitus-paix-de-filitus : pendant 2 tours globaux (4 tours de joueur), les joueurs doivent piocher dans le deck Filitus', () => {
    let e = positionVide('jeu');
    const uid = donnerCarte(e, 0, 'filitus-paix-de-filitus');
    e.joueurs[0].faveurs.filitus = 2;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    // Tour de l'adversaire : Filitus imposé.
    e = passerJusqua(e, 'pioche', 1);
    erreur(e, { type: 'choisir_deck', joueur: 1, deck: 'hera' });
    e = jouer(e, { type: 'choisir_deck', joueur: 1, deck: 'filitus' }, { type: 'garder_carte', joueur: 1, index: 0 });
    // Puis le vôtre.
    e = passerJusqua(e, 'pioche', 0);
    erreur(e, { type: 'choisir_deck', joueur: 0, deck: 'hera' });
    e = jouer(e, { type: 'choisir_deck', joueur: 0, deck: 'filitus' }, { type: 'garder_carte', joueur: 0, index: 0 });
    // Réponse de Julian : un tour est un tour global (vous + l'adversaire) ; le deuxième tour global est encore imposé.
    for (const j of [1, 0] as const) {
      e = passerJusqua(e, 'pioche', j);
      erreur(e, { type: 'choisir_deck', joueur: j, deck: 'hera' });
      e = jouer(e, { type: 'choisir_deck', joueur: j, deck: 'filitus' }, { type: 'garder_carte', joueur: j, index: 0 });
    }
    // Ensuite, pioche libre.
    e = passerJusqua(e, 'pioche', 1);
    expect(decksAutorises(e, 1)).toContain('hera');
    e = jouer(e, { type: 'choisir_deck', joueur: 1, deck: 'hera' });
    expect(e.pioche).not.toBeNull();
  });

  it('filitus-grace-collective : soigne 2 PV à tous vos pions et bâtiments, puis pioche une carte', () => {
    let e = positionVide('jeu');
    const a = poser(e, 'filitus-chevalier', 0, 0, 1);
    const b = poser(e, 'filitus-golem-de-pierre', 0, 5, 1);
    const ennemi = poser(e, 'filitus-chevalier', 1, 0, 6);
    a.pv = 1;
    b.pv = 5; // soin plafonné à 6
    ennemi.pv = 1;
    const bat = poserBatiment(e, 'filitus-puits-benit', 0, 2);
    bat.pv = 2;
    const batEnnemi = poserBatiment(e, 'filitus-puits-benit', 1, 2);
    batEnnemi.pv = 2;
    const uid = donnerCarte(e, 0, 'filitus-grace-collective');
    e.joueurs[0].faveurs.filitus = 3;
    const dessus = e.decks.renanda[0];
    const taille = e.joueurs[0].main.length;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    e = repondre(e, { deck: 'renanda' });
    expect(e.decision).toBeNull();
    expect(pion(e, a.uid)!.pv).toBe(3);
    expect(pion(e, b.uid)!.pv).toBe(6);
    expect(pion(e, ennemi.uid)!.pv).toBe(1);
    expect(batiment(e, bat.uid)!.pv).toBe(4);
    expect(batiment(e, batEnnemi.uid)!.pv).toBe(2);
    expect(e.joueurs[0].main).toHaveLength(taille); // − la Grâce, + la carte piochée
    expect(e.joueurs[0].main.at(-1)).toEqual(dessus);
  });

  it('filitus-sceau-de-garde : un pion ou Empereur allié gagne Camouflage', () => {
    let e = positionVide('jeu');
    const emp = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const c = poser(e, 'filitus-chevalier', 0, 4, 1);
    const uid = donnerCarte(e, 0, 'filitus-sceau-de-garde');
    e.joueurs[0].faveurs.filitus = 2;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(e.decision?.options).toEqual(expect.arrayContaining([{ pion: emp.uid }, { pion: c.uid }]));
    e = repondre(e, { pion: c.uid });
    expect(pion(e, c.uid)!.motsCles).toContain('Camouflage');
    expect(pion(e, emp.uid)!.motsCles).not.toContain('Camouflage');
    // Un sort adverse ne peut plus le cibler (Veille sacrée vise n'importe quel pion).
    e.joueurActif = 1;
    const veille = donnerCarte(e, 1, 'filitus-veille-sacree');
    e.joueurs[1].faveurs.filitus = 1;
    erreur(e, { type: 'jouer_carte', joueur: 1, carte: veille });
    const allieAdverse = poser(e, 'filitus-chevalier', 1, 4, 6);
    e = jouer(e, { type: 'jouer_carte', joueur: 1, carte: veille });
    expect(e.decision).toBeNull(); // seule cible possible : son propre pion, choisi d'office
    expect(e.modificateurs.some((m) => 'pion' in m.cible && m.cible.pion === allieAdverse.uid)).toBe(true);
    expect(e.modificateurs.some((m) => 'pion' in m.cible && m.cible.pion === c.uid)).toBe(false);
  });

  it('filitus-vu-de-silence : regardez la main adverse, puis un de vos pions gagne Bouclier', () => {
    let e = positionVide('jeu');
    const c = poser(e, 'filitus-chevalier', 0, 3, 1);
    const autreAllie = poser(e, 'filitus-golem-de-pierre', 0, 5, 1);
    const uid = donnerCarte(e, 0, 'filitus-vu-de-silence');
    e.joueurs[0].faveurs.filitus = 1;
    e.joueurs[0].faveurs.khim_tay = 1;
    const r = jouerAvec(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    e = r.etat;
    // Le joueur voit la main adverse avant de continuer.
    expect(e.decision?.joueur).toBe(0);
    expect(e.decision?.cartes).toEqual(e.joueurs[1].main);
    const suite = jouerAvec(e, { type: 'choisir', joueur: 0, option: 0 });
    e = suite.etat;
    expect([...r.evenements, ...suite.evenements].some((ev) => ev.type === 'main_regardee')).toBe(true);
    e = repondre(e, { pion: c.uid });
    expect(pion(e, c.uid)!.motsCles).toContain('Bouclier');
    expect(pion(e, autreAllie.uid)!.motsCles).not.toContain('Bouclier');
    expect(e.joueurs[0].faveurs).toMatchObject({ filitus: 0, khim_tay: 0 });
  });

  // ------------------------------------------------------------------ bâtiments

  it('filitus-hospice-de-filitus : produit 1 / 2 / 3 faveurs Filitus ; actif, payez X faveurs pour soigner X PV', () => {
    let e = positionVide('jeu');
    const h = poserBatiment(e, 'filitus-hospice-de-filitus', 0, 0, 2);
    const avant = e.joueurs[0].faveurs.filitus;
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'jeu', 0);
    expect(e.joueurs[0].faveurs.filitus).toBe(avant + 2);
    // Actif : X = 3.
    e = passerJusqua(e, 'actifs', 0);
    e.joueurs[0].faveurs.filitus = 5;
    const g = poser(e, 'filitus-golem-de-pierre', 0, 3, 3);
    g.pv = 1;
    e = jouer(e, { type: 'activer', joueur: 0, source: h.uid });
    e = repondre(e, { nombre: 3 });
    e = repondre(e, { pion: g.uid });
    expect(e.decision).toBeNull();
    expect(e.joueurs[0].faveurs.filitus).toBe(2);
    expect(pion(e, g.uid)!.pv).toBe(4);
  });

  it('filitus-jardin-du-cloitre : produit 1 / 2 / 3 faveurs Filitus ; actif, payez 3 faveurs pour piocher', () => {
    let e = positionVide('jeu');
    const j = poserBatiment(e, 'filitus-jardin-du-cloitre', 0, 0, 3);
    const avant = e.joueurs[0].faveurs.filitus;
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'jeu', 0);
    expect(e.joueurs[0].faveurs.filitus).toBe(avant + 3);
    e = passerJusqua(e, 'actifs', 0);
    e.joueurs[0].faveurs.filitus = 2;
    erreur(e, { type: 'activer', joueur: 0, source: j.uid }); // pas assez de faveurs
    e.joueurs[0].faveurs.filitus = 4;
    const taille = e.joueurs[0].main.length;
    const dessus = e.decks.hera[0];
    e = jouer(e, { type: 'activer', joueur: 0, source: j.uid });
    e = repondre(e, { deck: 'hera' });
    expect(e.joueurs[0].faveurs.filitus).toBe(1);
    expect(e.joueurs[0].main).toHaveLength(taille + 1);
    expect(e.joueurs[0].main.at(-1)).toEqual(dessus);
  });

  it('filitus-puits-benit : produit 1 / 2 / 3 faveurs Filitus ; actif, soigne 1 PV à votre Empereur', () => {
    let e = positionVide('jeu');
    const p = poserBatiment(e, 'filitus-puits-benit', 0, 0, 1);
    const vrai = poser(e, 'empereur', 0, 3, 0, 'vrai');
    poser(e, 'empereur', 0, 4, 0, 'faux');
    const ennemi = poser(e, 'empereur', 1, 3, 7, 'vrai');
    const avant = e.joueurs[0].faveurs.filitus;
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'jeu', 0);
    expect(e.joueurs[0].faveurs.filitus).toBe(avant + 1);
    e = passerJusqua(e, 'actifs', 0);
    e.pions.find((q) => q.uid === vrai.uid)!.pv = 3;
    e.pions.find((q) => q.uid === ennemi.uid)!.pv = 3;
    e = jouer(e, { type: 'activer', joueur: 0, source: p.uid });
    if (e.decision) {
      const candidats = e.decision.options.map((o) => ('pion' in o ? o.pion : null));
      expect(candidats).not.toContain(ennemi.uid);
    }
    e = repondre(e, { pion: vrai.uid });
    expect(pion(e, vrai.uid)!.pv).toBe(4);
    expect(pion(e, ennemi.uid)!.pv).toBe(3);
  });

  it('filitus-forge-sacree : 1 reroll au début du tour ; actif, un pion ou Empereur allié gagne +1 ATK et +1 PV', () => {
    let e = positionVide('jeu');
    const f = poserBatiment(e, 'filitus-forge-sacree', 0, 0, 2);
    const avant = e.joueurs[0].dollars;
    const rerolls = e.joueurs[0].rerolls;
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'jeu', 0);
    expect(e.joueurs[0].dollars).toBe(avant + 1); // gain du tour seulement
    expect(e.joueurs[0].rerolls).toBe(rerolls + 1); // 1 reroll, même au niveau 2
    e = passerJusqua(e, 'actifs', 0);
    const emp = poser(e, 'empereur', 0, 3, 0, 'vrai');
    poser(e, 'filitus-chevalier', 0, 4, 1);
    e = jouer(e, { type: 'activer', joueur: 0, source: f.uid });
    e = repondre(e, { pion: emp.uid });
    expect(pion(e, emp.uid)).toMatchObject({ atk: 2, pv: 6, pvMax: 6 });
    // Permanent : le bonus reste au tour suivant.
    e = passerJusqua(e, 'jeu', 1);
    expect(pion(e, emp.uid)).toMatchObject({ atk: 2, pvMax: 6 });
  });

  it('filitus-remparts-de-la-cite : 1 reroll au début du tour ; vos bâtiments ont +3 PV', () => {
    let e = positionVide('jeu');
    const autre = poserBatiment(e, 'filitus-puits-benit', 0, 1);
    const ennemi = poserBatiment(e, 'filitus-puits-benit', 1, 1);
    e.joueurs[0].dollars = 1;
    const uid = donnerCarte(e, 0, 'filitus-remparts-de-la-cite');
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, colonne: 0 });
    const r = e.batiments.find((b) => b.modele === 'filitus-remparts-de-la-cite')!;
    expect(r).toMatchObject({ pv: 8, pvMax: 8 });
    expect(batiment(e, autre.uid)).toMatchObject({ pv: 8, pvMax: 8 });
    expect(batiment(e, ennemi.uid)).toMatchObject({ pv: 5, pvMax: 5 });
    const avant = e.joueurs[0].dollars;
    const rerolls = e.joueurs[0].rerolls;
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'jeu', 0);
    expect(e.joueurs[0].dollars).toBe(avant + 1);
    expect(e.joueurs[0].rerolls).toBe(rerolls + 1);
  });
});
