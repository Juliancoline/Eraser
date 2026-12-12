// Un test par carte commune du deck Filitus : chaque effet (texte de la carte, traduit dans data/effets/filitus.json)
// produit bien ce qu'il dit dans le moteur.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { pionEn } from '../../src/moteur/geometrie.ts';
import {
  appliquer, casesDePose, ciblesPossibles, coutCarte, decksAutorises, deplacementsPossibles, joueurAttendu, raisonNePeutPasActiver,
} from '../../src/moteur/partie.ts';
import { ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Carte, Etat, IdJoueur } from '../../src/moteur/types.ts';
import { donnerCarte, jouer, option, pion, poser, poserBatiment, positionVide } from '../aide.ts';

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
const carte = (uid: string, id: string): Carte => ({ uid, modele: id });
const ARBRE = 'jeton-arbre-gardien';
const arbres = (e: Etat, j: IdJoueur) => e.pions.filter((p) => p.modele === ARBRE && p.proprietaire === j);
const total = (f: Record<string, number>) => Object.values(f).reduce((s, v) => s + v, 0);

describe('Cartes communes de Filitus', () => {
  // ------------------------------------------------------------------ pions

  it('filitus-chevalier (Chevalier) : à sa mort, un jeton Arbre apparaît sur sa case', () => {
    let e = positionVide('combat');
    // Rangée 5 de son camp : l'Arbre du Chevalier apparaît sur sa case, même hors des 4 premières rangées.
    const c = poser(e, 'filitus-chevalier', 1, 3, 3);
    expect(c).toMatchObject({ atk: 2, pv: 4, pvMax: 4 });
    const g = poser(e, 'filitus-guerrier', 0, 3, 2); // 4 ATK
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: g.uid, cible: { pion: c.uid } });
    expect(e.decision).toBeNull();
    expect(pion(e, c.uid)).toBeUndefined();
    const arbre = pionEn(e, 3, 3)!;
    expect(arbre).toMatchObject({ modele: ARBRE, proprietaire: 1, atk: 0, pv: 5, carte: null });
    expect(arbre.types).toContain('Pion bâtiment');
    expect(arbres(e, 1)).toHaveLength(1);
    // L'Arbre est immobile et n'attaque pas.
    e = passerJusqua(e, 'combat', 1);
    expect(deplacementsPossibles(e, arbre.uid)).toEqual([]);
    expect(ciblesPossibles(e, arbre.uid).pions).toEqual([]);
    // Un Chevalier qui survit ne laisse rien.
    let f = positionVide('combat');
    const c2 = poser(f, 'filitus-chevalier', 1, 3, 3);
    const a = poser(f, 'filitus-archer', 0, 3, 2); // 2 ATK
    f = jouer(f, { type: 'attaquer', joueur: 0, pion: a.uid, cible: { pion: c2.uid } });
    expect(pion(f, c2.uid)!.pv).toBe(2);
    expect(arbres(f, 1)).toHaveLength(0);
  });

  it('filitus-guerrier (Guerrier) : Blindé', () => {
    let e = positionVide('combat');
    const g = poser(e, 'filitus-guerrier', 1, 3, 4);
    expect(g).toMatchObject({ atk: 4, pv: 3 });
    expect(g.motsCles).toContain('Blindé');
    expect(modele('filitus-guerrier').capacites).toEqual([]);
    // Blindé : une attaque de 2 n'en inflige que 1.
    const a = poser(e, 'filitus-archer', 0, 3, 1);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: a.uid, cible: { pion: g.uid } });
    expect(pion(e, g.uid)!.pv).toBe(2);
  });

  it('filitus-archer (Archer) : actif, soigne 1 PV à un pion ou Empereur allié, à n\'importe quelle distance', () => {
    let e = positionVide('actifs');
    const a = poser(e, 'filitus-archer', 0, 0, 0);
    expect(a).toMatchObject({ atk: 2, pv: 1 });
    const loin = poser(e, 'filitus-chevalier', 0, 5, 5); // hors de sa portée d'attaque
    const emp = poser(e, 'empereur', 0, 7, 1, 'vrai');
    const ennemi = poser(e, 'filitus-chevalier', 1, 0, 3);
    loin.pv = 1; emp.pv = 1; ennemi.pv = 1;
    e = jouer(e, { type: 'activer', joueur: 0, source: a.uid });
    const candidats = e.decision!.options.map((o) => ('pion' in o ? o.pion : null));
    expect(candidats).toEqual(expect.arrayContaining([loin.uid, emp.uid]));
    expect(candidats).not.toContain(ennemi.uid);
    e = repondre(e, { pion: loin.uid });
    expect(pion(e, loin.uid)!.pv).toBe(2);
    expect(pion(e, emp.uid)!.pv).toBe(1);
    // Un Empereur allié peut aussi être soigné.
    let f = positionVide('actifs');
    const a2 = poser(f, 'filitus-archer', 0, 0, 0);
    const emp2 = poser(f, 'empereur', 0, 7, 1, 'vrai');
    emp2.pv = 1;
    f = jouer(f, { type: 'activer', joueur: 0, source: a2.uid });
    f = repondre(f, { pion: emp2.uid });
    expect(pion(f, emp2.uid)!.pv).toBe(2);
  });

  it('filitus-frere-soigneur (Frère soigneur) : actif, soigne 2 PV à un pion ou Empereur allié adjacent', () => {
    let e = positionVide('actifs');
    const f = poser(e, 'filitus-frere-soigneur', 0, 3, 3);
    expect(f).toMatchObject({ atk: 0, pv: 2 });
    const emp = poser(e, 'empereur', 0, 3, 4, 'vrai');
    emp.pv = 2;
    e = jouer(e, { type: 'activer', joueur: 0, source: f.uid });
    e = repondre(e, { pion: emp.uid });
    expect(pion(e, emp.uid)!.pv).toBe(4);
  });

  it('filitus-rempart (Rempart) : occupe 2 cases en largeur et a Blindé', () => {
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

  it('filitus-baliste (Baliste) : pion bâtiment immobile, Magnétique', () => {
    const e = positionVide('combat');
    const b = poser(e, 'filitus-baliste', 1, 3, 4);
    expect(b).toMatchObject({ atk: 0, pv: 8 });
    expect(b.motsCles).toContain('Magnétique');
    expect(b.types).toContain('Pion bâtiment');
    expect(modele('filitus-baliste').capacites).toEqual([]);
    // Magnétique : un pion adverse adjacent ne bouge plus ; plus loin, il bouge.
    const bloque = poser(e, 'filitus-chevalier', 0, 3, 3);
    const libre = poser(e, 'filitus-chevalier', 0, 0, 3);
    expect(deplacementsPossibles(e, bloque.uid)).toEqual([]);
    expect(deplacementsPossibles(e, libre.uid).length).toBeGreaterThan(0);
    // Un pion allié adjacent n'est pas retenu ; la Baliste elle-même ne se déplace pas.
    e.joueurActif = 1;
    const allie = poser(e, 'filitus-chevalier', 1, 4, 4);
    expect(deplacementsPossibles(e, allie.uid).length).toBeGreaterThan(0);
    expect(deplacementsPossibles(e, b.uid)).toEqual([]);
    // Pion bâtiment : elle se pose sur les 4 premières rangées de son camp.
    expect(casesDePose(e, 0, modele('filitus-baliste'))).toContainEqual({ x: 6, y: 3 });
    expect(casesDePose(e, 0, modele('filitus-baliste'))).not.toContainEqual({ x: 6, y: 4 });
  });

  it('filitus-golem-de-pierre (Paladin de lumière) : Blindé, et actif qui le soigne de 2 PV', () => {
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
    const guerrier = poser(e3, 'filitus-guerrier', 0, 3, 3);
    e3 = jouer(e3, { type: 'attaquer', joueur: 0, pion: guerrier.uid, cible: { pion: g3.uid } });
    expect(pion(e3, g3.uid)!.pv).toBe(3);
  });

  it("filitus-maitre-d-armes (Maître d'armes) : Bouclier", () => {
    let e = positionVide('combat');
    const m = poser(e, 'filitus-maitre-d-armes', 1, 3, 4);
    expect(m).toMatchObject({ atk: 2, pv: 3 });
    expect(m.motsCles).toEqual(['Bouclier']);
    const g1 = poser(e, 'filitus-guerrier', 0, 3, 3); // 4 ATK
    const g2 = poser(e, 'filitus-guerrier', 0, 2, 4);
    // La première attaque est annulée par le Bouclier, qui disparaît ; pas de Riposte.
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: g1.uid, cible: { pion: m.uid } });
    expect(pion(e, m.uid)!.pv).toBe(3);
    expect(pion(e, m.uid)!.motsCles).not.toContain('Bouclier');
    expect(pion(e, g1.uid)!.pv).toBe(3);
    // La suivante passe.
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: g2.uid, cible: { pion: m.uid } });
    expect(pion(e, m.uid)).toBeUndefined();
  });

  it('filitus-porte-etendard (Porte-étendard) : vos autres pions et Empereurs ont +2 PV', () => {
    const e = positionVide('jeu');
    const pe = poser(e, 'filitus-porte-etendard', 0, 0, 0);
    expect(pe).toMatchObject({ atk: 0, pv: 3, pvMax: 3 });
    const c = poser(e, 'filitus-chevalier', 0, 3, 3);
    const emp = poser(e, 'empereur', 0, 4, 0, 'vrai');
    const ennemi = poser(e, 'filitus-chevalier', 1, 3, 6);
    const empAdverse = poser(e, 'empereur', 1, 4, 7, 'vrai');
    expect(pion(e, c.uid)).toMatchObject({ pv: 6, pvMax: 6 });
    expect(pion(e, emp.uid)).toMatchObject({ pv: 7, pvMax: 7 }); // « et empereurs »
    expect(pion(e, ennemi.uid)!.pvMax).toBe(4);
    expect(pion(e, empAdverse.uid)!.pvMax).toBe(5);
    expect(pion(e, pe.uid)!.pvMax).toBe(3); // « vos autres pions »
    // Interprétation à confirmer : deux Porte-étendards se cumulent.
    const pe2 = poser(e, 'filitus-porte-etendard', 0, 1, 0);
    expect(pion(e, c.uid)!.pvMax).toBe(8);
    expect(pion(e, pe.uid)!.pvMax).toBe(5);
    expect(pion(e, pe2.uid)!.pvMax).toBe(5);
  });

  it("filitus-medecin-de-peste (Nouveau Huvry'Or) : +1 ATK et +1 PV pour chaque pion allié qui meurt", () => {
    let e = positionVide('combat');
    const h = poser(e, 'filitus-medecin-de-peste', 1, 0, 7);
    expect(h).toMatchObject({ atk: 1, pv: 1 });
    const temoin = poser(e, 'filitus-medecin-de-peste', 0, 0, 0); // celui de l'adversaire ne gagne rien
    const victime = poser(e, 'filitus-archer', 1, 3, 4); // 1 PV
    const victime2 = poser(e, 'filitus-archer', 1, 5, 4);
    const g1 = poser(e, 'filitus-guerrier', 0, 3, 3);
    const g2 = poser(e, 'filitus-guerrier', 0, 5, 3);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: g1.uid, cible: { pion: victime.uid } });
    expect(pion(e, victime.uid)).toBeUndefined();
    expect(pion(e, h.uid)).toMatchObject({ atk: 2, pv: 2, pvMax: 2 });
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: g2.uid, cible: { pion: victime2.uid } });
    expect(pion(e, h.uid)).toMatchObject({ atk: 3, pv: 3, pvMax: 3 });
    expect(pion(e, temoin.uid)).toMatchObject({ atk: 1, pv: 1 });
    // La mort d'un pion adverse ne lui donne rien.
    e = passerJusqua(e, 'combat', 1);
    const g3 = poser(e, 'filitus-guerrier', 1, 4, 3);
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: g3.uid, cible: { pion: g1.uid } }); // 4 − 1 (Blindé) sur 3 PV
    expect(pion(e, g1.uid)).toBeUndefined();
    expect(pion(e, h.uid)).toMatchObject({ atk: 3, pv: 3 });
    expect(pion(e, temoin.uid)).toMatchObject({ atk: 2, pv: 2 });
  });

  // ------------------------------------------------------------------ sorts

  it('filitus-benediction (Bénédiction) : un pion ou Empereur allié gagne +2 PV et Bouclier', () => {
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

  it('filitus-priere-de-guerison (Forêt) : invoque deux jetons Arbre sur des cases libres de vos 4 premières rangées', () => {
    let e = positionVide('jeu');
    poser(e, 'filitus-chevalier', 0, 2, 2);
    const uid = donnerCarte(e, 0, 'filitus-priere-de-guerison');
    e.joueurs[0].faveurs.filitus = 2;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    // Réponse de Julian : comme des pions bâtiments, sur une case libre des 4 premières rangées, au choix.
    const cases = e.decision!.options.map((o) => ('case' in o ? o.case : null));
    expect(cases).toHaveLength(31);
    expect(cases.every((c) => c !== null && c.y <= 3)).toBe(true);
    expect(cases).not.toContainEqual({ x: 2, y: 2 });
    e = repondre(e, { case: { x: 2, y: 3 } });
    expect(e.decision!.options).toHaveLength(30);
    e = repondre(e, { case: { x: 5, y: 0 } });
    expect(e.decision).toBeNull();
    expect(arbres(e, 0)).toHaveLength(2);
    expect(pionEn(e, 2, 3)).toMatchObject({ modele: ARBRE, proprietaire: 0, atk: 0, pv: 5, carte: null });
    expect(pionEn(e, 5, 0)).toMatchObject({ modele: ARBRE, proprietaire: 0 });
    expect(e.joueurs[0].faveurs.filitus).toBe(0);
  });

  it('filitus-veille-sacree (Veille sacrée) : le pion ciblé ne peut ni bouger, ni attaquer, ni utiliser son actif pendant son prochain tour', () => {
    let e = positionVide('jeu');
    const cible = poser(e, 'filitus-archer', 1, 3, 6);
    const temoin = poser(e, 'filitus-archer', 1, 6, 6);
    const appat = poser(e, 'filitus-chevalier', 0, 3, 4); // à portée de l'archer adverse
    poser(e, 'filitus-chevalier', 0, 6, 3);
    appat.pv = 3;
    pion(e, temoin.uid)!.pv = 1;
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

  it('filitus-moisson (Floraison) : gagnez 4 faveurs aléatoires', () => {
    expect(modele('filitus-moisson').coutFaveurs).toEqual({ filitus: 2 });
    const tirages = new Set<string>();
    for (const hasard of [1, 2, 3, 4, 5, 6]) {
      let e = positionVide('jeu');
      e.hasard = hasard;
      const uid = donnerCarte(e, 0, 'filitus-moisson');
      e.joueurs[0].faveurs = { khim_tay: 0, hera: 0, filitus: 2, renanda: 0 };
      e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
      expect(e.decision).toBeNull();
      // Les 2 faveurs Filitus sont payées, puis 4 faveurs sont tirées, chacune séparément parmi les 4 decks.
      expect(total(e.joueurs[0].faveurs)).toBe(4);
      tirages.add(JSON.stringify(e.joueurs[0].faveurs));
    }
    expect(tirages.size).toBeGreaterThan(1); // le tirage dépend du hasard de la partie
  });

  it('filitus-grace-collective (Grâce collective) : soigne 2 PV à vos pions, bâtiments et Empereurs, puis pioche une carte', () => {
    let e = positionVide('jeu');
    const a = poser(e, 'filitus-chevalier', 0, 0, 1);
    const b = poser(e, 'filitus-golem-de-pierre', 0, 5, 1);
    const emp = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const leurre = poser(e, 'empereur', 0, 4, 0, 'faux');
    const ennemi = poser(e, 'filitus-chevalier', 1, 0, 6);
    a.pv = 1;
    b.pv = 5; // soin plafonné à 6
    emp.pv = 1; leurre.pv = 2;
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
    // Interprétation à confirmer : « et empereur », vos deux Empereurs.
    expect(pion(e, emp.uid)!.pv).toBe(3);
    expect(pion(e, leurre.uid)!.pv).toBe(4);
    expect(pion(e, ennemi.uid)!.pv).toBe(1);
    expect(batiment(e, bat.uid)!.pv).toBe(4);
    expect(batiment(e, batEnnemi.uid)!.pv).toBe(2);
    expect(e.joueurs[0].main).toHaveLength(taille); // − la Grâce, + la carte piochée
    expect(e.joueurs[0].main.at(-1)).toEqual(dessus);
    expect(e.joueurs[0].faveurs.filitus).toBe(0);
  });

  it('filitus-sceau-de-garde (Sceau de garde) : un pion ou Empereur allié gagne Blindé et Magnétique', () => {
    let e = positionVide('jeu');
    const emp = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const c = poser(e, 'filitus-chevalier', 0, 4, 3);
    const ennemi = poser(e, 'filitus-chevalier', 1, 4, 4);
    const uid = donnerCarte(e, 0, 'filitus-sceau-de-garde');
    e.joueurs[0].faveurs.filitus = 2;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(e.decision?.options).toEqual(expect.arrayContaining([{ pion: emp.uid }, { pion: c.uid }]));
    expect(e.decision?.options).toHaveLength(2);
    e = repondre(e, { pion: c.uid });
    expect(e.decision).toBeNull(); // un seul choix pour les deux mots-clés
    expect(pion(e, c.uid)!.motsCles).toEqual(expect.arrayContaining(['Blindé', 'Magnétique']));
    expect(pion(e, emp.uid)!.motsCles).toEqual([]);
    expect(e.joueurs[0].faveurs.filitus).toBe(0);
    // Magnétique : le pion adverse adjacent ne bouge plus ; Blindé : son attaque de 2 n'inflige que 1.
    e = passerJusqua(e, 'combat', 1);
    expect(deplacementsPossibles(e, ennemi.uid)).toEqual([]);
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: ennemi.uid, cible: { pion: c.uid } });
    expect(pion(e, c.uid)!.pv).toBe(3);
    // Les mots-clés sont permanents.
    e = passerJusqua(passerJusqua(e, 'combat', 0), 'combat', 1);
    expect(pion(e, c.uid)!.motsCles).toEqual(expect.arrayContaining(['Blindé', 'Magnétique']));
  });

  it("filitus-vu-de-silence (Inflation) : les cartes adverses coûtent 2 $ de plus jusqu'à votre prochain tour", () => {
    let e = positionVide('jeu');
    const uid = donnerCarte(e, 0, 'filitus-vu-de-silence');
    e.joueurs[0].faveurs = { khim_tay: 1, hera: 0, filitus: 1, renanda: 0 };
    const chevalier = carte('x1', 'filitus-chevalier');
    const honneur = carte('x2', 'filitus-forge-sacree');
    expect(coutCarte(e, 1, chevalier)).toEqual({ dollars: 0, faveurs: { filitus: 1 } });
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(e.decision).toBeNull();
    expect(e.joueurs[0].faveurs).toMatchObject({ filitus: 0, khim_tay: 0 });
    // Toutes les cartes adverses : +2 $, en plus de leur coût ; les vôtres ne changent pas.
    expect(coutCarte(e, 1, chevalier)).toEqual({ dollars: 2, faveurs: { filitus: 1 } });
    expect(coutCarte(e, 1, honneur)).toEqual({ dollars: 3, faveurs: {} });
    expect(coutCarte(e, 0, chevalier)).toEqual({ dollars: 0, faveurs: { filitus: 1 } });
    // Tour adverse : la carte ne se joue pas sans les 2 $.
    e = passerJusqua(e, 'jeu', 1);
    const p = donnerCarte(e, 1, 'filitus-chevalier');
    e.joueurs[1].faveurs.filitus = 1;
    e.joueurs[1].dollars = 1;
    erreur(e, { type: 'jouer_carte', joueur: 1, carte: p, case: { x: 0, y: 7 } });
    e.joueurs[1].dollars = 2;
    e = jouer(e, { type: 'jouer_carte', joueur: 1, carte: p, case: { x: 0, y: 7 } });
    expect(e.joueurs[1].dollars).toBe(0);
    expect(e.joueurs[1].faveurs.filitus).toBe(0);
    // Le surcoût s'ajoute à celui d'Erik De Fontaine.
    poser(e, 'filitus-percepteur-de-la-dime', 0, 7, 0);
    expect(coutCarte(e, 1, chevalier)).toEqual({ dollars: 3, faveurs: { filitus: 1 } });
    // À votre prochain tour, l'Inflation a pris fin (interprétation à confirmer).
    e = passerJusqua(e, 'jeu', 0);
    expect(coutCarte(e, 1, chevalier)).toEqual({ dollars: 1, faveurs: { filitus: 1 } });
    e = passerJusqua(e, 'jeu', 1);
    expect(coutCarte(e, 1, chevalier)).toEqual({ dollars: 1, faveurs: { filitus: 1 } });
  });

  it('filitus-reconstruction (Reconstruction) : détruit un de vos bâtiments puis pose gratuitement le premier bâtiment de même rareté du deck choisi', () => {
    let e = positionVide('jeu');
    const vieux = poserBatiment(e, 'filitus-bosquet-sacre', 0, 2, 2); // Rare
    const autre = poserBatiment(e, 'filitus-puits-benit', 0, 5); // Commun
    poserBatiment(e, 'filitus-puits-benit', 1, 2); // bâtiment adverse : pas une cible
    // Deck choisi : un pion, un bâtiment commun, puis un bâtiment rare (le premier de la rareté du bâtiment détruit).
    e.decks.filitus = [
      carte('f1', 'filitus-chevalier'), carte('f2', 'filitus-hospice-de-filitus'), carte('f3', 'filitus-maison-des-batisseurs'), carte('f4', 'filitus-archives-du-cloitre'),
    ];
    expect(modele('filitus-reconstruction').coutFaveurs).toEqual({ filitus: 4 });
    const uid = donnerCarte(e, 0, 'filitus-reconstruction');
    e.joueurs[0].faveurs.filitus = 4;
    const dollars = e.joueurs[0].dollars;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(e.decision?.options).toEqual(expect.arrayContaining([{ batiment: vieux.uid }, { batiment: autre.uid }]));
    expect(e.decision?.options).toHaveLength(2);
    e = repondre(e, { batiment: vieux.uid });
    expect(batiment(e, vieux.uid)).toBeUndefined();
    expect(e.joueurs[0].cimetiere.map((c) => c.modele)).toContain('filitus-bosquet-sacre');
    e = repondre(e, { deck: 'filitus' });
    // Emplacement du nouveau bâtiment : une colonne libre au choix.
    if (e.decision) e = jouer(e, { type: 'choisir', joueur: 0, option: e.decision.options.findIndex((o) => 'choix' in o && o.choix === '2') });
    expect(e.decision).toBeNull();
    const nouveau = e.batiments.find((b) => b.modele === 'filitus-maison-des-batisseurs');
    expect(nouveau).toMatchObject({ proprietaire: 0, colonne: 2, niveau: 1, pv: 10 });
    expect(e.decks.filitus.map((c) => c.uid)).toEqual(['f1', 'f2', 'f4']);
    expect(e.joueurs[0].main.some((c) => c.uid === 'f3')).toBe(false);
    expect(e.joueurs[0].dollars).toBe(dollars); // pose gratuite
    expect(e.joueurs[0].faveurs.filitus).toBe(0);
  });

  // ------------------------------------------------------------------ bâtiments

  it('filitus-hospice-de-filitus (Arfia) : produit 1 / 2 / 3 faveurs Filitus ; actif, payez X faveurs pour soigner X PV à un pion ou Empereur allié', () => {
    let e = positionVide('jeu');
    const h = poserBatiment(e, 'filitus-hospice-de-filitus', 0, 0, 2);
    const avant = e.joueurs[0].faveurs.filitus;
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'jeu', 0);
    expect(e.joueurs[0].faveurs.filitus).toBe(avant + 2);
    // Actif : X = 3, sur un Empereur allié.
    e = passerJusqua(e, 'actifs', 0);
    e.joueurs[0].faveurs.filitus = 5;
    const g = poser(e, 'filitus-golem-de-pierre', 0, 3, 3);
    const emp = poser(e, 'empereur', 0, 4, 0, 'vrai');
    const ennemi = poser(e, 'filitus-golem-de-pierre', 1, 3, 6);
    g.pv = 1; emp.pv = 1; ennemi.pv = 1;
    e = jouer(e, { type: 'activer', joueur: 0, source: h.uid });
    e = repondre(e, { nombre: 3 });
    const candidats = e.decision!.options.map((o) => ('pion' in o ? o.pion : null));
    expect(candidats.sort()).toEqual([g.uid, emp.uid].sort());
    e = repondre(e, { pion: emp.uid });
    expect(e.decision).toBeNull();
    expect(e.joueurs[0].faveurs.filitus).toBe(2);
    expect(pion(e, emp.uid)!.pv).toBe(4);
    expect(pion(e, g.uid)!.pv).toBe(1);
  });

  it('filitus-jardin-du-cloitre (Staria) : produit 1 / 2 / 3 faveurs Filitus ; actif, payez 2 faveurs pour piocher', () => {
    let e = positionVide('jeu');
    const j = poserBatiment(e, 'filitus-jardin-du-cloitre', 0, 0, 3);
    const avant = e.joueurs[0].faveurs.filitus;
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'jeu', 0);
    expect(e.joueurs[0].faveurs.filitus).toBe(avant + 3);
    e = passerJusqua(e, 'actifs', 0);
    e.joueurs[0].faveurs.filitus = 1;
    erreur(e, { type: 'activer', joueur: 0, source: j.uid }); // pas assez de faveurs
    e.joueurs[0].faveurs.filitus = 3;
    const taille = e.joueurs[0].main.length;
    const dessus = e.decks.hera[0];
    e = jouer(e, { type: 'activer', joueur: 0, source: j.uid });
    e = repondre(e, { deck: 'hera' });
    expect(e.joueurs[0].faveurs.filitus).toBe(1);
    expect(e.joueurs[0].main).toHaveLength(taille + 1);
    expect(e.joueurs[0].main.at(-1)).toEqual(dessus);
  });

  it("filitus-puits-benit (Temple des Dix) : produit 1 / 2 / 3 faveurs Filitus ; actif, payez 1, 2 ou 3 faveurs Filitus pour autant de faveurs d'un autre deck au hasard", () => {
    let e = positionVide('jeu');
    const p = poserBatiment(e, 'filitus-puits-benit', 0, 0, 1);
    const avant = e.joueurs[0].faveurs.filitus;
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'jeu', 0);
    expect(e.joueurs[0].faveurs.filitus).toBe(avant + 1);
    e = passerJusqua(e, 'actifs', 0);
    // Sans faveur Filitus, l'actif est refusé.
    e.joueurs[0].faveurs = { khim_tay: 0, hera: 0, filitus: 0, renanda: 0 };
    erreur(e, { type: 'activer', joueur: 0, source: p.uid });
    // Interprétation à confirmer : on paie 1, 2 ou 3 faveurs Filitus et on reçoit autant de faveurs d'un seul autre deck.
    e.joueurs[0].faveurs.filitus = 5;
    e = jouer(e, { type: 'activer', joueur: 0, source: p.uid });
    expect(e.decision!.options).toEqual([{ nombre: 1 }, { nombre: 2 }, { nombre: 3 }]);
    e = repondre(e, { nombre: 3 });
    expect(e.decision).toBeNull();
    const f = e.joueurs[0].faveurs;
    expect(f.filitus).toBe(2);
    expect([f.khim_tay, f.hera, f.renanda].sort()).toEqual([0, 0, 3]);
    // Avec 2 faveurs Filitus, on ne peut en payer que 1 ou 2.
    let g = positionVide('actifs');
    const p2 = poserBatiment(g, 'filitus-puits-benit', 0, 0, 1);
    g.joueurs[0].faveurs = { khim_tay: 0, hera: 0, filitus: 2, renanda: 0 };
    g = jouer(g, { type: 'activer', joueur: 0, source: p2.uid });
    expect(g.decision!.options).toEqual([{ nombre: 1 }, { nombre: 2 }]);
    g = repondre(g, { nombre: 1 });
    expect(g.joueurs[0].faveurs.filitus).toBe(1);
    expect(total(g.joueurs[0].faveurs)).toBe(2);
  });

  it('filitus-forge-sacree (Honneur) : produit 1 / 2 / 3 $ ; actif, un pion ou Empereur allié gagne +1 ATK et +1 PV', () => {
    let e = positionVide('jeu');
    const f = poserBatiment(e, 'filitus-forge-sacree', 0, 0, 2);
    const avant = e.joueurs[0].dollars;
    const rerolls = e.joueurs[0].rerolls;
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'jeu', 0);
    expect(e.joueurs[0].dollars).toBe(avant + 1 + 2); // gain du tour, plus 2 $ au niveau 2
    expect(e.joueurs[0].rerolls).toBe(rerolls);
    e = passerJusqua(e, 'actifs', 0);
    const emp = poser(e, 'empereur', 0, 3, 0, 'vrai');
    poser(e, 'filitus-chevalier', 0, 4, 1);
    e = jouer(e, { type: 'activer', joueur: 0, source: f.uid });
    e = repondre(e, { pion: emp.uid });
    expect(pion(e, emp.uid)).toMatchObject({ atk: 2, pv: 6, pvMax: 6 });
    // « Octroie » : le bonus est permanent, il reste au tour suivant.
    e = passerJusqua(e, 'jeu', 1);
    expect(pion(e, emp.uid)).toMatchObject({ atk: 2, pvMax: 6 });
  });

  it('filitus-remparts-de-la-cite (Remparts de la cité) : au début de votre tour, 1 reroll, et vos bâtiments sont soignés de 2 PV', () => {
    let e = positionVide('jeu');
    const autre = poserBatiment(e, 'filitus-puits-benit', 0, 1);
    const ennemi = poserBatiment(e, 'filitus-puits-benit', 1, 1);
    e.joueurs[0].dollars = 1;
    const uid = donnerCarte(e, 0, 'filitus-remparts-de-la-cite');
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, colonne: 0 });
    const r = e.batiments.find((b) => b.modele === 'filitus-remparts-de-la-cite')!;
    expect(r).toMatchObject({ pv: 5, pvMax: 5 });
    expect(batiment(e, autre.uid)).toMatchObject({ pv: 5, pvMax: 5 }); // plus de bonus de PV
    batiment(e, autre.uid)!.pv = 1;
    batiment(e, ennemi.uid)!.pv = 1;
    batiment(e, r.uid)!.pv = 4;
    const avant = e.joueurs[0].dollars;
    const rerolls = e.joueurs[0].rerolls;
    e = passerJusqua(e, 'jeu', 1);
    expect(batiment(e, autre.uid)!.pv).toBe(1); // rien au tour adverse
    e = passerJusqua(e, 'jeu', 0);
    expect(e.joueurs[0].dollars).toBe(avant + 1);
    expect(e.joueurs[0].rerolls).toBe(rerolls + 1);
    expect(batiment(e, autre.uid)!.pv).toBe(3);
    expect(batiment(e, r.uid)!.pv).toBe(5); // soin plafonné au maximum
    expect(batiment(e, ennemi.uid)!.pv).toBe(1);
  });
});
