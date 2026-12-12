// Un test par carte rare ou épique du deck Filitus : chaque effet (texte de la carte, traduit dans
// data/effets/filitus.json) produit bien ce qu'il dit dans le moteur.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { pionEn } from '../../src/moteur/geometrie.ts';
import {
  appliquer, casesDePose, ciblesPossibles, coutCarte, decksAutorises, deplacementsPossibles, joueurAttendu, raisonNePeutPasActiver,
} from '../../src/moteur/partie.ts';
import { ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Carte, Etat, IdJoueur } from '../../src/moteur/types.ts';
import { appliquerEffets, donnerCarte, fixerStats, jouer, jouerAvec, option, pion, poser, poserBatiment, positionVide } from '../aide.ts';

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
    } else if (e.phase === 'production') {
      const p = e.productionEnAttente[0];
      e = jouer(e, { type: 'choisir_production', joueur: j, batiment: p.batiment, deck: p.decks[0] });
    } else if (e.phase === 'defausse') {
      const n = e.joueurs[j].main.length - e.options.tailleMainMax;
      e = jouer(e, { type: 'defausser', joueur: j, cartes: e.joueurs[j].main.slice(0, n).map((c) => c.uid) });
    } else e = jouer(e, { type: 'passer', joueur: j });
  }
  expect(e.phase).toBe(phase);
  expect(e.joueurActif).toBe(joueur);
  return e;
}

/** Passe au tour suivant du joueur 0 jusqu'à sa phase de production, en arrêtant avant les choix de production. */
function jusquaProduction(e: Etat): Etat {
  for (let garde = 0; garde < 40 && !(e.phase === 'production' && e.joueurActif === 0); garde++) {
    const j = joueurAttendu(e);
    if (e.phase === 'pioche') {
      if (!e.pioche) e = jouer(e, { type: 'choisir_deck', joueur: j, deck: decksAutorises(e, j)[0] });
      else e = jouer(e, { type: 'garder_carte', joueur: j, index: 0 });
    } else e = jouer(e, { type: 'passer', joueur: j });
  }
  expect(e.phase).toBe('production');
  return e;
}

const batiment = (e: Etat, uid: string) => e.batiments.find((b) => b.uid === uid);
const carte = (uid: string, id: string): Carte => ({ uid, modele: id });
const ARBRE = 'jeton-arbre-gardien';
const MILICIEN = 'jeton-milicien';
const jetons = (e: Etat, id: string, j: IdJoueur) => e.pions.filter((p) => p.modele === id && p.proprietaire === j);
const stats = (e: Etat, uid: string) => { const p = pion(e, uid)!; return [p.base.atk, p.base.pvMax]; };

describe('Cartes rares de Filitus', () => {
  // ------------------------------------------------------------------ pions

  it('filitus-muraille (Muraille) : occupe 4 cases en largeur, Blindé, immobile', () => {
    let e = positionVide('jeu');
    const uid = donnerCarte(e, 0, 'filitus-muraille');
    e.joueurs[0].faveurs.filitus = 3;
    erreur(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 5, y: 0 } }); // déborderait du plateau
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 4, y: 0 } });
    const m = e.pions.find((p) => p.modele === 'filitus-muraille')!;
    expect(m).toMatchObject({ largeur: 4, atk: 0, pv: 12 });
    expect(m.motsCles).toContain('Blindé');
    for (let x = 4; x < 8; x++) expect(pionEn(e, x, 0)?.uid).toBe(m.uid);
    expect(pionEn(e, 3, 0)).toBeUndefined();
    expect(e.joueurs[0].faveurs.filitus).toBe(0);
    // Immobile, et Blindé contre une attaque sur n'importe laquelle de ses cases.
    e.phase = 'combat';
    expect(deplacementsPossibles(e, m.uid)).toEqual([]);
    const archer = poser(e, 'filitus-archer', 1, 7, 4); // vise la colonne H, 4e case de la Muraille
    e.joueurActif = 1;
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: archer.uid, cible: { pion: m.uid } });
    expect(pion(e, m.uid)!.pv).toBe(11);
  });

  it('filitus-titan-d-airain (Moxya des larmes) : vos jetons Arbre ont +3 PV ; actif, invoque un jeton Arbre', () => {
    let e = positionVide('actifs');
    const arbre = poser(e, ARBRE, 0, 0, 2);
    const adverse = poser(e, ARBRE, 1, 0, 6);
    const chevalier = poser(e, 'filitus-chevalier', 0, 1, 0);
    expect(pion(e, arbre.uid)).toMatchObject({ pv: 5, pvMax: 5 });
    const m = poser(e, 'filitus-titan-d-airain', 0, 3, 1);
    expect(m).toMatchObject({ atk: 2, pv: 2 });
    // Passif : seulement vos Arbres.
    expect(pion(e, arbre.uid)).toMatchObject({ pv: 8, pvMax: 8 });
    expect(pion(e, adverse.uid)).toMatchObject({ pv: 5, pvMax: 5 });
    expect(pion(e, chevalier.uid)!.pvMax).toBe(4);
    // Actif : un Arbre sur une case libre des 4 premières rangées, au choix (réponse de Julian) ; il a aussi +3 PV.
    e = jouer(e, { type: 'activer', joueur: 0, source: m.uid });
    const cases = e.decision!.options.map((o) => ('case' in o ? o.case : null));
    expect(cases).toHaveLength(32 - 3);
    expect(cases.every((c) => c !== null && c.y <= 3)).toBe(true);
    e = repondre(e, { case: { x: 6, y: 3 } });
    expect(pionEn(e, 6, 3)).toMatchObject({ modele: ARBRE, proprietaire: 0, atk: 0, pv: 8, pvMax: 8, carte: null });
    expect(jetons(e, ARBRE, 0)).toHaveLength(2);
    // Moxya éliminée : le bonus disparaît.
    e.pions = e.pions.filter((p) => p.uid !== m.uid);
    e = jouer(e, { type: 'passer', joueur: 0 });
    expect(pion(e, arbre.uid)).toMatchObject({ pv: 5, pvMax: 5 });
  });

  it('filitus-trebuchet (Trébuchet) : Rayon X, portée de 7 à 8 cases ; ses dégâts aux bâtiments et aux pions bâtiments sont doublés', () => {
    let e = positionVide('combat');
    const t = poser(e, 'filitus-trebuchet', 0, 3, 0);
    expect(t).toMatchObject({ atk: 2, pv: 1 });
    expect(t.motsCles).toContain('Rayon X');
    const muraille = poser(e, 'filitus-muraille', 1, 2, 7); // colonnes C à F, à 7 cases
    const proche = poser(e, 'filitus-chevalier', 1, 3, 5); // à 5 cases : trop près, et le Rayon X tire par-dessus
    expect(ciblesPossibles(e, t.uid).pions).toEqual([muraille.uid]);
    erreur(e, { type: 'attaquer', joueur: 0, pion: t.uid, cible: { pion: proche.uid } });
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: t.uid, cible: { pion: muraille.uid } });
    expect(pion(e, muraille.uid)!.pv).toBe(12 - (2 * 2 - 1)); // doublé, moins 1 pour le Blindé de la Muraille
    // Contre un pion ordinaire, pas de doublement ; il ne se déplace que d'une case sur sa rangée.
    let f = positionVide('combat');
    const t2 = poser(f, 'filitus-trebuchet', 0, 5, 0);
    const c = poser(f, 'filitus-chevalier', 1, 5, 7);
    const bat = poserBatiment(f, 'filitus-soleil-des-cloitres', 1, 5);
    expect(deplacementsPossibles(f, t2.uid)).toEqual(expect.arrayContaining([{ x: 4, y: 0 }, { x: 6, y: 0 }]));
    expect(deplacementsPossibles(f, t2.uid)).toHaveLength(2);
    // La rangée de bâtiments compte comme une rangée de plus : depuis sa rangée 1, le bâtiment de sa colonne est à 8 cases.
    expect(ciblesPossibles(f, t2.uid).batiments).toEqual([bat.uid]);
    f = jouer(f, { type: 'attaquer', joueur: 0, pion: t2.uid, cible: { pion: c.uid } });
    expect(pion(f, c.uid)!.pv).toBe(2);
    expect(batiment(f, bat.uid)!.pv).toBe(15);
    // Depuis sa rangée 2 (à 7 cases), il double ses dégâts contre le bâtiment de sa colonne, par-dessus les pions.
    let g = positionVide('combat');
    const t3 = poser(g, 'filitus-trebuchet', 0, 2, 1);
    poser(g, 'filitus-chevalier', 1, 2, 5);
    const bat2 = poserBatiment(g, 'filitus-soleil-des-cloitres', 1, 2);
    g = jouer(g, { type: 'attaquer', joueur: 0, pion: t3.uid, cible: { batiment: bat2.uid } });
    expect(batiment(g, bat2.uid)!.pv).toBe(15 - 4);
    // Porté sur la dernière rangée adverse par un effet, il est trop près du bâtiment (portée de 7 à 8 cases).
    const h = positionVide('combat');
    const t4 = poser(h, 'filitus-trebuchet', 0, 2, 7);
    poserBatiment(h, 'filitus-soleil-des-cloitres', 1, 2);
    expect(ciblesPossibles(h, t4.uid).batiments).toEqual([]);
  });

  it('filitus-abbesse-de-filitus (Tehual - Messager des dieux) : une fois par tour, quand un pion allié est soigné, piochez une carte', () => {
    let e = positionVide('actifs');
    poser(e, 'filitus-abbesse-de-filitus', 0, 0, 0);
    const g1 = poser(e, 'filitus-golem-de-pierre', 0, 3, 3);
    const g2 = poser(e, 'filitus-golem-de-pierre', 0, 5, 3);
    const ennemi = poser(e, 'filitus-golem-de-pierre', 1, 5, 6);
    g1.pv = 2; g2.pv = 2; ennemi.pv = 2;
    expect(modele('filitus-abbesse-de-filitus')).toMatchObject({ atk: 1, pv: 5 });
    const taille = e.joueurs[0].main.length;
    const dessus = e.decks.renanda[0];
    e = jouer(e, { type: 'activer', joueur: 0, source: g1.uid });
    expect(pion(e, g1.uid)!.pv).toBe(4);
    expect(e.decision?.joueur).toBe(0); // choix du deck
    e = repondre(e, { deck: 'renanda' });
    expect(e.joueurs[0].main).toHaveLength(taille + 1);
    expect(e.joueurs[0].main.at(-1)).toEqual(dessus);
    // Deuxième soin du même tour : pas de pioche.
    e = jouer(e, { type: 'activer', joueur: 0, source: g2.uid });
    expect(e.decision).toBeNull();
    expect(pion(e, g2.uid)!.pv).toBe(4);
    expect(e.joueurs[0].main).toHaveLength(taille + 1);
    // Au tour suivant, un soin d'un pion adverse ne fait pas piocher ; le sien, si.
    e = passerJusqua(e, 'actifs', 1);
    const mainAvant = e.joueurs[0].main.length;
    e = jouer(e, { type: 'activer', joueur: 1, source: ennemi.uid });
    expect(e.decision).toBeNull();
    expect(e.joueurs[0].main).toHaveLength(mainAvant);
    e = passerJusqua(e, 'actifs', 0);
    e.pions.find((p) => p.uid === g1.uid)!.pv = 1;
    const mainTour3 = e.joueurs[0].main.length;
    e = jouer(e, { type: 'activer', joueur: 0, source: g1.uid });
    e = repondre(e, { deck: 'hera' });
    expect(e.joueurs[0].main).toHaveLength(mainTour3 + 1);
  });

  it('filitus-percepteur-de-la-dime (Erik De Fontaine) : les cartes de votre adversaire coûtent 1 $ de plus', () => {
    let e = positionVide('jeu');
    const erik = poser(e, 'filitus-percepteur-de-la-dime', 1, 3, 6);
    expect(erik).toMatchObject({ atk: 2, pv: 2 });
    const chevalier = carte('x1', 'filitus-chevalier');
    expect(coutCarte(e, 0, chevalier)).toEqual({ dollars: 1, faveurs: { filitus: 1 } });
    expect(coutCarte(e, 0, carte('x2', 'filitus-forge-sacree'))).toEqual({ dollars: 2, faveurs: {} });
    // Les cartes de son propriétaire ne changent pas.
    expect(coutCarte(e, 1, chevalier)).toEqual({ dollars: 0, faveurs: { filitus: 1 } });
    // Sans le dollar, la carte ne se joue pas.
    const uid = donnerCarte(e, 0, 'filitus-chevalier');
    e.joueurs[0].faveurs.filitus = 1;
    e.joueurs[0].dollars = 0;
    erreur(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 0, y: 0 } });
    e.joueurs[0].dollars = 1;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 0, y: 0 } });
    expect(e.joueurs[0].dollars).toBe(0);
    // Erik éliminé : le surcoût disparaît.
    e.pions = e.pions.filter((p) => p.uid !== erik.uid);
    e = jouer(e, { type: 'passer', joueur: 0 });
    expect(coutCarte(e, 0, chevalier)).toEqual({ dollars: 0, faveurs: { filitus: 1 } });
  });

  it('filitus-martyr (Grâce) : subit à leur place les dégâts des pions alliés adjacents', () => {
    let e = positionVide('combat');
    const grace = poser(e, 'filitus-martyr', 1, 3, 5);
    expect(grace).toMatchObject({ atk: 1, pv: 6 });
    const voisin = poser(e, 'filitus-chevalier', 1, 3, 4);
    const loin = poser(e, 'filitus-chevalier', 1, 6, 4);
    const g = poser(e, 'filitus-guerrier', 0, 3, 3); // 4 ATK
    const g2 = poser(e, 'filitus-guerrier', 0, 6, 3);
    const r = jouerAvec(e, { type: 'attaquer', joueur: 0, pion: g.uid, cible: { pion: voisin.uid } });
    e = r.etat;
    expect(pion(e, voisin.uid)!.pv).toBe(4);
    expect(pion(e, grace.uid)!.pv).toBe(2);
    expect(r.evenements).toContainEqual(expect.objectContaining({ type: 'degats', victime: grace.uid, redirige: voisin.uid, montant: 4 }));
    // Un allié non adjacent subit ses propres dégâts.
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: g2.uid, cible: { pion: loin.uid } });
    expect(pion(e, loin.uid)).toBeUndefined(); // 4 dégâts sur 4 PV
    expect(pion(e, grace.uid)!.pv).toBe(2);
  });

  it("filitus-colosse-aux-chaines (Capitaine Kraes Miakrevi) : Magnétique ; actif, attire un pion situé jusqu'à 5 cases en ligne droite", () => {
    // Magnétique : un pion adverse adjacent ne bouge plus, un allié adjacent si.
    const e = positionVide('combat');
    const c = poser(e, 'filitus-colosse-aux-chaines', 1, 3, 4);
    expect(c).toMatchObject({ atk: 2, pv: 5 });
    expect(c.motsCles).toContain('Magnétique');
    const bloque = poser(e, 'filitus-chevalier', 0, 3, 3);
    const libre = poser(e, 'filitus-chevalier', 0, 0, 3);
    expect(deplacementsPossibles(e, bloque.uid)).toEqual([]);
    expect(deplacementsPossibles(e, libre.uid).length).toBeGreaterThan(0);
    e.joueurActif = 1;
    const allie = poser(e, 'filitus-chevalier', 1, 4, 4);
    expect(deplacementsPossibles(e, allie.uid).length).toBeGreaterThan(0);

    // Actif : attire jusqu'à être adjacent au Capitaine.
    let a = positionVide('actifs');
    const col = poser(a, 'filitus-colosse-aux-chaines', 0, 3, 1);
    const cible = poser(a, 'filitus-chevalier', 1, 3, 6); // 5 cases plus haut
    const tropLoin = poser(a, 'filitus-chevalier', 1, 7, 7); // hors de toute ligne droite
    const derriere = poser(a, 'filitus-chevalier', 1, 3, 7); // masqué par la cible
    a = jouer(a, { type: 'activer', joueur: 0, source: col.uid });
    if (a.decision) {
      const options = a.decision.options.map((o) => ('pion' in o ? o.pion : null));
      expect(options).not.toContain(tropLoin.uid);
      expect(options).not.toContain(derriere.uid);
      a = repondre(a, { pion: cible.uid });
    }
    expect(pion(a, cible.uid)).toMatchObject({ x: 3, y: 2 });
    expect(pion(a, derriere.uid)).toMatchObject({ x: 3, y: 7 });
    // À 6 cases, aucune cible : l'actif est refusé.
    const b = positionVide('actifs');
    const col2 = poser(b, 'filitus-colosse-aux-chaines', 0, 0, 0);
    poser(b, 'filitus-chevalier', 1, 0, 6);
    erreur(b, { type: 'activer', joueur: 0, source: col2.uid });
  });

  // ------------------------------------------------------------------ sorts

  it('filitus-treve-sacree (Trêve) : votre adversaire ne peut pas jouer de sort pendant son prochain tour', () => {
    let e = positionVide('jeu');
    const uid = donnerCarte(e, 0, 'filitus-treve-sacree');
    e.joueurs[0].faveurs.filitus = 4;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(e.decision).toBeNull();
    // Le lanceur peut encore jouer un sort ce tour-ci.
    const sort0 = donnerCarte(e, 0, 'filitus-moisson');
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: sort0 });
    // Tour adverse : sorts interdits, pions permis.
    e = passerJusqua(e, 'jeu', 1);
    e.joueurs[1].faveurs.filitus = 3;
    const sort = donnerCarte(e, 1, 'filitus-moisson');
    const p = donnerCarte(e, 1, 'filitus-chevalier');
    erreur(e, { type: 'jouer_carte', joueur: 1, carte: sort });
    e = jouer(e, { type: 'jouer_carte', joueur: 1, carte: p, case: { x: 0, y: 7 } });
    // Au tour adverse suivant, l'interdiction a pris fin.
    e = passerJusqua(passerJusqua(e, 'jeu', 0), 'jeu', 1);
    e.joueurs[1].faveurs.filitus = 2;
    e = jouer(e, { type: 'jouer_carte', joueur: 1, carte: sort });
    expect(e.joueurs[1].cimetiere.map((c) => c.uid)).toContain(sort);
  });

  it('filitus-resurrection (Résurrection) : invoque gratuitement un pion aléatoire de votre cimetière', () => {
    let e = positionVide('jeu');
    e.joueurs[0].cimetiere = [carte('m1', 'filitus-moisson'), carte('m2', 'filitus-chevalier'), carte('m3', 'filitus-benediction')];
    const uid = donnerCarte(e, 0, 'filitus-resurrection');
    e.joueurs[0].faveurs.filitus = 3;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(e.decision?.options.every((o) => 'case' in o && o.case.y <= 1)).toBe(true); // zone de déploiement
    e = repondre(e, { case: { x: 2, y: 1 } });
    const p = pion(e, e.pions.find((q) => q.carte?.uid === 'm2')!.uid)!;
    expect(p).toMatchObject({ modele: 'filitus-chevalier', x: 2, y: 1, proprietaire: 0, pv: 4 });
    expect(e.joueurs[0].cimetiere.map((c) => c.uid)).toEqual(['m1', 'm3', uid]);
    expect(e.joueurs[0].faveurs.filitus).toBe(0); // seul le sort est payé
    // Tirage aléatoire parmi plusieurs pions.
    let f = positionVide('jeu');
    f.joueurs[0].cimetiere = [carte('a', 'filitus-chevalier'), carte('b', 'filitus-archer'), carte('c', 'filitus-guerrier')];
    const r = donnerCarte(f, 0, 'filitus-resurrection');
    f.joueurs[0].faveurs.filitus = 3;
    f = jouer(f, { type: 'jouer_carte', joueur: 0, carte: r });
    f = repondre(f, { case: { x: 0, y: 0 } });
    expect(f.pions).toHaveLength(1);
    expect(f.joueurs[0].cimetiere.filter((c) => ['a', 'b', 'c'].includes(c.uid))).toHaveLength(2);
    // Sans pion au cimetière, le sort est refusé.
    const g = positionVide('jeu');
    g.joueurs[0].cimetiere = [carte('s', 'filitus-moisson')];
    const r2 = donnerCarte(g, 0, 'filitus-resurrection');
    g.joueurs[0].faveurs.filitus = 3;
    erreur(g, { type: 'jouer_carte', joueur: 0, carte: r2 });
  });

  it('filitus-egide (Égide) : tous vos pions gagnent Bouclier', () => {
    let e = positionVide('jeu');
    const a = poser(e, 'filitus-chevalier', 0, 0, 0);
    const b = poser(e, 'filitus-archer', 0, 5, 4);
    const emp = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const ennemi = poser(e, 'filitus-chevalier', 1, 3, 6);
    const uid = donnerCarte(e, 0, 'filitus-egide');
    e.joueurs[0].faveurs.filitus = 4;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(pion(e, a.uid)!.motsCles).toContain('Bouclier');
    expect(pion(e, b.uid)!.motsCles).toContain('Bouclier');
    expect(pion(e, emp.uid)!.motsCles).not.toContain('Bouclier'); // « pions » : sans les Empereurs
    expect(pion(e, ennemi.uid)!.motsCles).not.toContain('Bouclier');
    // Le Bouclier annule la première attaque reçue, puis disparaît.
    e = passerJusqua(e, 'combat', 1);
    const g = poser(e, 'filitus-guerrier', 1, 5, 5);
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: g.uid, cible: { pion: b.uid } });
    expect(pion(e, b.uid)!.pv).toBe(1);
    expect(pion(e, b.uid)!.motsCles).not.toContain('Bouclier');
  });

  it('filitus-repli-ordonne (Repli ordonné) : téléporte un pion ou Empereur allié sur une case adjacente à un autre de vos pions', () => {
    let e = positionVide('jeu');
    const emp = poser(e, 'empereur', 0, 0, 0, 'vrai');
    const a = poser(e, 'filitus-chevalier', 0, 7, 0);
    const ancre = poser(e, 'filitus-chevalier', 0, 4, 5);
    poser(e, 'filitus-chevalier', 1, 4, 6); // case (4,6) occupée
    const uid = donnerCarte(e, 0, 'filitus-repli-ordonne');
    e.joueurs[0].faveurs.filitus = 1;
    e.joueurs[0].faveurs.renanda = 1;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(e.decision?.options).toEqual(expect.arrayContaining([{ pion: emp.uid }, { pion: a.uid }]));
    e = repondre(e, { pion: a.uid });
    const cases = e.decision!.options.map((o) => ('case' in o ? `${o.case.x},${o.case.y}` : '?'));
    // Cases libres autour de l'autre pion et de l'ancre, jamais autour du pion téléporté lui-même.
    expect(cases).toEqual(expect.arrayContaining(['3,5', '5,5', '4,4']));
    expect(cases).not.toContain('4,6');
    expect(cases).not.toContain('6,0');
    expect(cases).not.toContain('7,1');
    e = repondre(e, { case: { x: 3, y: 5 } });
    expect(pion(e, a.uid)).toMatchObject({ x: 3, y: 5 });
    expect(pion(e, ancre.uid)).toMatchObject({ x: 4, y: 5 });
    // Un Empereur peut aussi être replié.
    let f = positionVide('jeu');
    const emp2 = poser(f, 'empereur', 0, 0, 0, 'vrai');
    poser(f, 'filitus-chevalier', 0, 4, 5);
    const u2 = donnerCarte(f, 0, 'filitus-repli-ordonne');
    f.joueurs[0].faveurs.filitus = 1;
    f.joueurs[0].faveurs.renanda = 1;
    f = jouer(f, { type: 'jouer_carte', joueur: 0, carte: u2 });
    f = repondre(f, { pion: emp2.uid });
    f = repondre(f, { case: { x: 4, y: 4 } });
    expect(pion(f, emp2.uid)).toMatchObject({ x: 4, y: 4 });
  });

  it("filitus-paix-de-filitus (L'ère de Filitus) : pendant 2 tours globaux (4 tours de joueur), les joueurs doivent piocher dans le deck Filitus", () => {
    let e = positionVide('jeu');
    const uid = donnerCarte(e, 0, 'filitus-paix-de-filitus');
    e.joueurs[0].faveurs.filitus = 2;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(e.joueurs[0].faveurs.filitus).toBe(0);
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

  // ------------------------------------------------------------------ bâtiments

  it('filitus-bosquet-sacre (Premier Arbre) : produit 1 / 2 / 3 faveurs Filitus ; actif, payez 3 faveurs pour un jeton Arbre sur votre moitié du plateau', () => {
    let e = positionVide('jeu');
    const b = poserBatiment(e, 'filitus-bosquet-sacre', 0, 0, 2);
    expect(b.pv).toBe(10);
    const avant = e.joueurs[0].faveurs.filitus;
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'jeu', 0);
    expect(e.joueurs[0].faveurs.filitus).toBe(avant + 2);
    e = passerJusqua(e, 'actifs', 0);
    e.joueurs[0].faveurs.filitus = 2;
    erreur(e, { type: 'activer', joueur: 0, source: b.uid });
    e.joueurs[0].faveurs.filitus = 3;
    e = jouer(e, { type: 'activer', joueur: 0, source: b.uid });
    const cases = e.decision!.options.map((o) => ('case' in o ? o.case : null));
    expect(cases.every((c) => c !== null && c.y <= 3)).toBe(true);
    expect(cases).toHaveLength(32);
    e = repondre(e, { case: { x: 2, y: 3 } });
    const arbre = e.pions.find((p) => p.modele === ARBRE)!;
    expect(arbre).toMatchObject({ x: 2, y: 3, proprietaire: 0, atk: 0, pv: 5, carte: null });
    expect(e.joueurs[0].faveurs.filitus).toBe(0);
  });

  it('filitus-maison-des-batisseurs (Belleville) : produit 1 / 2 / 3 $ ; actif, payez 3 $ pour piocher le premier bâtiment du deck choisi', () => {
    let e = positionVide('jeu');
    const m = poserBatiment(e, 'filitus-maison-des-batisseurs', 0, 0, 3);
    const avant = e.joueurs[0].dollars;
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'jeu', 0);
    expect(e.joueurs[0].dollars).toBe(avant + 1 + 3);
    e = passerJusqua(e, 'actifs', 0);
    e.decks.filitus = [carte('f1', 'filitus-chevalier'), carte('f2', 'filitus-hospice-de-filitus'), carte('f3', 'filitus-jardin-du-cloitre')];
    e.joueurs[0].dollars = 2;
    erreur(e, { type: 'activer', joueur: 0, source: m.uid });
    e.joueurs[0].dollars = 4;
    e = jouer(e, { type: 'activer', joueur: 0, source: m.uid });
    e = repondre(e, { deck: 'filitus' });
    expect(e.joueurs[0].dollars).toBe(1);
    expect(e.joueurs[0].main.at(-1)).toEqual(carte('f2', 'filitus-hospice-de-filitus'));
    expect(e.decks.filitus.map((c) => c.uid)).toEqual(['f1', 'f3']);
  });

  it('filitus-archives-du-cloitre (Mer des Hommes) : produit 1 / 2 / 3 faveurs Filitus ou Khim Tay ; actif, défaussez une carte pour en faire défausser une au hasard à votre adversaire', () => {
    let e = positionVide('jeu');
    const a = poserBatiment(e, 'filitus-archives-du-cloitre', 0, 0, 2);
    e = jusquaProduction(e);
    expect(e.productionEnAttente).toEqual([{ batiment: a.uid, valeur: 2, decks: ['filitus', 'khim_tay'] }]);
    erreur(e, { type: 'choisir_production', joueur: 0, batiment: a.uid, deck: 'hera' });
    const kt = e.joueurs[0].faveurs.khim_tay;
    e = jouer(e, { type: 'choisir_production', joueur: 0, batiment: a.uid, deck: 'khim_tay' });
    expect(e.joueurs[0].faveurs.khim_tay).toBe(kt + 2);
    expect(e.phase).toBe('jeu');
    e = passerJusqua(e, 'actifs', 0);
    // Sans carte en main, le coût ne peut pas être payé : l'actif est refusé.
    e.joueurs[0].main = [];
    e.joueurs[1].main = [carte('a1', 'filitus-chevalier'), carte('a2', 'filitus-archer'), carte('a3', 'filitus-moisson')];
    e.joueurs[1].cimetiere = [];
    erreur(e, { type: 'activer', joueur: 0, source: a.uid });
    // Vous choisissez votre carte ; celle de l'adversaire est tirée au hasard.
    e.joueurs[0].main = [carte('m1', 'filitus-chevalier'), carte('m2', 'filitus-archer')];
    e.joueurs[0].cimetiere = [];
    e = jouer(e, { type: 'activer', joueur: 0, source: a.uid });
    expect(e.decision?.joueur).toBe(0);
    expect(e.decision!.options.map((o) => ('carte' in o ? o.carte.uid : null))).toEqual(['m1', 'm2']);
    e = repondre(e, { carte: 'm2' });
    expect(e.decision).toBeNull();
    expect(e.joueurs[0].main.map((c) => c.uid)).toEqual(['m1']);
    expect(e.joueurs[0].cimetiere.map((c) => c.uid)).toEqual(['m2']);
    expect(e.joueurs[1].main).toHaveLength(2);
    expect(e.joueurs[1].cimetiere).toHaveLength(1);
    expect(['a1', 'a2', 'a3']).toContain(e.joueurs[1].cimetiere[0].uid);
  });

  it('filitus-sanatorium-des-fievres (SangRoyal) : produit 1 / 2 / 3 faveurs Filitus ou Héra ; actif, sacrifiez un pion allié pour soigner 2 PV à vos autres pions', () => {
    let e = positionVide('jeu');
    const s = poserBatiment(e, 'filitus-sanatorium-des-fievres', 0, 0, 1);
    e = jusquaProduction(e);
    expect(e.productionEnAttente[0]).toMatchObject({ batiment: s.uid, valeur: 1, decks: ['filitus', 'hera'] });
    const hera = e.joueurs[0].faveurs.hera;
    e = jouer(e, { type: 'choisir_production', joueur: 0, batiment: s.uid, deck: 'hera' });
    expect(e.joueurs[0].faveurs.hera).toBe(hera + 1);
    e = passerJusqua(e, 'actifs', 0);
    const sacrifie = poser(e, 'filitus-archer', 0, 0, 0);
    const a = poser(e, 'filitus-chevalier', 0, 3, 3);
    const b = poser(e, 'filitus-golem-de-pierre', 0, 5, 3);
    const emp = poser(e, 'empereur', 0, 4, 0, 'vrai');
    const ennemi = poser(e, 'filitus-chevalier', 1, 3, 6);
    for (const p of [a, b, ennemi]) p.pv = 1;
    emp.pv = 1;
    e = jouer(e, { type: 'activer', joueur: 0, source: s.uid });
    e = repondre(e, { pion: sacrifie.uid });
    expect(e.decision).toBeNull();
    expect(pion(e, sacrifie.uid)).toBeUndefined();
    expect(pion(e, a.uid)!.pv).toBe(3);
    expect(pion(e, b.uid)!.pv).toBe(3);
    expect(pion(e, emp.uid)!.pv).toBe(1); // « pions » : sans les Empereurs
    expect(pion(e, ennemi.uid)!.pv).toBe(1);
  });
});

describe('Cartes épiques de Filitus', () => {
  // ------------------------------------------------------------------ pions

  it('filitus-le-moissonneur-d-airain (Rodrygue IV Roi des hommes) : Riposte, Bouclier, Blindé ; actif, regagne Bouclier', () => {
    let e = positionVide('combat');
    const m = poser(e, 'filitus-le-moissonneur-d-airain', 0, 3, 3);
    expect(m).toMatchObject({ atk: 6, pv: 6 });
    expect(m.motsCles).toEqual(expect.arrayContaining(['Riposte', 'Bouclier', 'Blindé']));
    e.joueurActif = 1;
    const g1 = poser(e, 'filitus-golem-de-pierre', 1, 3, 4); // 1 ATK, 6 PV, Blindé
    const g2 = poser(e, 'filitus-guerrier', 1, 2, 3); // 4 ATK, 3 PV, Blindé
    // Première attaque : annulée par le Bouclier, mais la Riposte frappe (6 − 1 du Blindé).
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: g1.uid, cible: { pion: m.uid } });
    expect(pion(e, m.uid)!.pv).toBe(6);
    expect(pion(e, m.uid)!.motsCles).not.toContain('Bouclier');
    expect(pion(e, g1.uid)!.pv).toBe(1);
    // Deuxième attaque : Blindé, 4 − 1 = 3 ; la Riposte élimine l'attaquant.
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: g2.uid, cible: { pion: m.uid } });
    expect(pion(e, m.uid)!.pv).toBe(3);
    expect(pion(e, g2.uid)).toBeUndefined();
    // Actif : le Bouclier revient.
    e = passerJusqua(e, 'actifs', 0);
    e = jouer(e, { type: 'activer', joueur: 0, source: m.uid });
    expect(pion(e, m.uid)!.motsCles).toContain('Bouclier');
  });

  it("filitus-compagnon-d-airain (Colette du bois) : +1 ATK et +1 PV dès qu'un autre pion allié reçoit un bonus ; actif, transfère ses bonus à un pion allié adjacent", () => {
    let e = positionVide('actifs');
    const col = poser(e, 'filitus-compagnon-d-airain', 0, 3, 1);
    expect(col).toMatchObject({ atk: 1, pv: 1 });
    const voisin = poser(e, 'filitus-chevalier', 0, 3, 0);
    const loin = poser(e, 'filitus-golem-de-pierre', 0, 6, 3);
    const emp = poser(e, 'empereur', 0, 0, 0, 'vrai');
    const ennemi = poser(e, 'filitus-chevalier', 1, 3, 6);
    const honneur = poserBatiment(e, 'filitus-forge-sacree', 0, 0);
    const bonus = (effet: Record<string, unknown>) => appliquerEffets(e, 0, [{ brique: 'modifier_stats', cible: { qui: 'choix', objet: 'pion_ou_empereur', camp: 'tous' }, ...effet }]).etat;
    const sur = (etat: Etat, uid: string) => repondre(etat, { pion: uid });
    // Sans bonus à transférer, l'actif est refusé.
    erreur(e, { type: 'activer', joueur: 0, source: col.uid });
    // Un bonus d'ATK et de PV sur un autre pion allié (actif d'Honneur) : +1 / +1, une seule fois.
    e = jouer(e, { type: 'activer', joueur: 0, source: honneur.uid });
    e = sur(e, voisin.uid);
    expect(stats(e, voisin.uid)).toEqual([3, 5]);
    expect(pion(e, col.uid)).toMatchObject({ atk: 2, pv: 2, pvMax: 2 });
    // Un bonus de PV seul, puis un bonus temporaire d'ATK : +1 / +1 chacun.
    e = sur(bonus({ pv: 2 }), loin.uid);
    expect(stats(e, col.uid)).toEqual([3, 3]);
    e = sur(bonus({ atk: 2, duree: 'ce_tour' }), loin.uid);
    expect(stats(e, col.uid)).toEqual([4, 4]);
    // Réponse de Julian : ni un soin ni une aura ne comptent ; ni un bonus à un Empereur, à un pion adverse ou à elle-même.
    pion(e, loin.uid)!.pv = 2;
    e = jouer(e, { type: 'activer', joueur: 0, source: loin.uid }); // le Paladin de lumière se soigne
    expect(pion(e, loin.uid)!.pv).toBe(4);
    poser(e, 'filitus-porte-etendard', 0, 7, 0); // aura : +2 PV à vos autres pions
    expect(pion(e, voisin.uid)!.pvMax).toBe(7);
    e = sur(bonus({ atk: 1, pv: 1 }), emp.uid);
    e = sur(bonus({ atk: 1, pv: 1 }), ennemi.uid);
    expect(stats(e, col.uid)).toEqual([4, 4]);
    e = sur(bonus({ atk: 1 }), col.uid);
    expect(stats(e, col.uid)).toEqual([5, 4]);
    // Un malus n'est pas un gain.
    e = sur(bonus({ atk: -1 }), loin.uid);
    expect(stats(e, col.uid)).toEqual([5, 4]);
    // Actif : tout ce qu'elle a au-delà de sa carte (1 / 1) passe au pion allié adjacent choisi ; ce n'est pas un nouveau bonus.
    e = jouer(e, { type: 'activer', joueur: 0, source: col.uid });
    expect(e.decision).toBeNull(); // un seul pion allié adjacent (l'Empereur n'est pas un pion)
    expect(stats(e, voisin.uid)).toEqual([3 + 4, 5 + 3]);
    expect(stats(e, col.uid)).toEqual([1, 1]);
    expect(pion(e, col.uid)!.pv).toBe(pion(e, col.uid)!.pvMax);

    // Deux Colette : chacune gagne +1 / +1 du même bonus, sans se répondre l'une à l'autre.
    const f = positionVide('actifs');
    const c1 = poser(f, 'filitus-compagnon-d-airain', 0, 0, 0);
    const c2 = poser(f, 'filitus-compagnon-d-airain', 0, 7, 0);
    const tiers = poser(f, 'filitus-chevalier', 0, 3, 3);
    const g = appliquerEffets(f, 0, [{ brique: 'multiplier_stats', cible: { qui: 'choix', objet: 'pion', camp: 'allie', filtre: { type: 'Chevalier' } }, facteur: 2 }]).etat;
    expect(stats(g, tiers.uid)).toEqual([4, 8]);
    expect(stats(g, c1.uid)).toEqual([2, 2]);
    expect(stats(g, c2.uid)).toEqual([2, 2]);
  });

  it("filitus-l-elue (Eraserias - Père des Gardiens) : ne bouge ni n'attaque ; +1 PV par soin d'un pion ou Empereur allié ; à 20 PV, élimine l'Empereur ciblé puis meurt", () => {
    let e = positionVide('actifs');
    const l = poser(e, 'filitus-l-elue', 0, 3, 1);
    expect(l).toMatchObject({ atk: 0, pv: 1 });
    const golem = poser(e, 'filitus-golem-de-pierre', 0, 5, 1);
    const ennemi = poser(e, 'filitus-golem-de-pierre', 1, 5, 6);
    const frere = poser(e, 'filitus-frere-soigneur', 0, 1, 0);
    const emp = poser(e, 'empereur', 0, 0, 0, 'vrai');
    golem.pv = 1; ennemi.pv = 1; emp.pv = 1;
    const vrai = poser(e, 'empereur', 1, 3, 7, 'vrai');
    const faux = poser(e, 'empereur', 1, 4, 7, 'faux');
    // Un pion allié soigné : +1 PV, sans ATK.
    e = jouer(e, { type: 'activer', joueur: 0, source: golem.uid });
    expect(pion(e, l.uid)).toMatchObject({ atk: 0, pv: 2, pvMax: 2 });
    // Un Empereur allié soigné : +1 PV aussi.
    e = jouer(e, { type: 'activer', joueur: 0, source: frere.uid });
    e = repondre(e, { pion: emp.uid });
    expect(pion(e, emp.uid)!.pv).toBe(3);
    expect(pion(e, l.uid)).toMatchObject({ atk: 0, pv: 3, pvMax: 3 });
    // Sous 20 PV, l'actif ne peut pas être utilisé.
    expect(raisonNePeutPasActiver(e, l.uid)).not.toBeNull();
    erreur(e, { type: 'activer', joueur: 0, source: l.uid });
    // Un soin adverse ne compte pas.
    let f = passerJusqua(e, 'actifs', 1);
    f = jouer(f, { type: 'activer', joueur: 1, source: ennemi.uid });
    expect(pion(f, l.uid)).toMatchObject({ pv: 3 });
    // Ne se déplace pas et n'attaque pas.
    f = passerJusqua(f, 'combat', 0);
    expect(deplacementsPossibles(f, l.uid)).toEqual([]);
    expect(ciblesPossibles(f, l.uid).pions).toEqual([]);
    // 19 PV : toujours refusé ; 20 PV, quelle que soit son ATK : un Empereur adverse au choix est éliminé, puis Eraserias meurt.
    f = passerJusqua(f, 'actifs', 0);
    fixerStats(f, pion(f, l.uid)!, { pv: 19 });
    expect(raisonNePeutPasActiver(f, l.uid)).not.toBeNull();
    fixerStats(f, pion(f, l.uid)!, { pv: 20 });
    expect(raisonNePeutPasActiver(f, l.uid)).toBeNull();
    f = jouer(f, { type: 'activer', joueur: 0, source: l.uid });
    expect(f.decision?.options).toEqual(expect.arrayContaining([{ pion: vrai.uid }, { pion: faux.uid }]));
    expect(f.decision?.options).toHaveLength(2);
    // Le leurre : la partie continue, et Eraserias est morte.
    const leurre = repondre(f, { pion: faux.uid });
    expect(pion(leurre, faux.uid)).toBeUndefined();
    expect(pion(leurre, l.uid)).toBeUndefined();
    expect(leurre.resultat).toBeNull();
    // Le vrai Empereur : la partie est gagnée.
    const victoire = repondre(f, { pion: vrai.uid });
    expect(victoire.resultat?.vainqueur).toBe(0);
  });

  it('filitus-hal-go-le-batisseur (Mélène - Mère des Natures.) : actif, invoque deux jetons Arbre ; actif, 3 dégâts aux pions et Empereurs adverses autour de vos Arbres', () => {
    let e = positionVide('actifs');
    const m = poser(e, 'filitus-hal-go-le-batisseur', 0, 3, 1);
    expect(m).toMatchObject({ atk: 2, pv: 8 });
    // Premier actif : deux Arbres, chacun sur une case libre des 4 premières rangées (réponse de Julian).
    e = jouer(e, { type: 'activer', joueur: 0, source: m.uid, capacite: 0 });
    expect(e.decision!.options.every((o) => 'case' in o && o.case.y <= 3)).toBe(true);
    e = repondre(e, { case: { x: 2, y: 3 } });
    e = repondre(e, { case: { x: 4, y: 3 } });
    expect(e.decision).toBeNull();
    expect(jetons(e, ARBRE, 0).map((p) => `${p.x},${p.y}`).sort()).toEqual(['2,3', '4,3']);
    // Interprétation à confirmer : un seul des deux actifs par tour.
    erreur(e, { type: 'activer', joueur: 0, source: m.uid, capacite: 1 });
    // Second actif, au tour suivant : les 8 cases autour de chaque Arbre, adversaires seulement.
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'actifs', 0);
    const entre = poser(e, 'filitus-chevalier', 1, 3, 4); // en diagonale des deux Arbres : touché une seule fois
    const blinde = poser(e, 'filitus-golem-de-pierre', 1, 5, 4); // en diagonale d'un Arbre
    const empAdverse = poser(e, 'empereur', 1, 1, 3, 'vrai'); // à côté d'un Arbre
    const loin = poser(e, 'filitus-chevalier', 1, 6, 5); // à 2 cases
    const allie = poser(e, 'filitus-chevalier', 0, 3, 3); // entre les deux Arbres
    const arbreAdverse = poser(e, ARBRE, 1, 7, 6);
    const presDeLAdverse = poser(e, 'filitus-chevalier', 1, 7, 5); // près d'un Arbre adverse seulement
    const r = jouerAvec(e, { type: 'activer', joueur: 0, source: m.uid, capacite: 1 });
    e = r.etat;
    expect(e.decision).toBeNull();
    expect(pion(e, entre.uid)!.pv).toBe(1);
    expect(pion(e, blinde.uid)!.pv).toBe(4); // 3 − 1 (Blindé)
    expect(pion(e, empAdverse.uid)!.pv).toBe(2);
    expect(pion(e, loin.uid)!.pv).toBe(4);
    expect(pion(e, allie.uid)!.pv).toBe(4);
    expect(pion(e, presDeLAdverse.uid)!.pv).toBe(4);
    expect(pion(e, arbreAdverse.uid)!.pv).toBe(5);
    expect(jetons(e, ARBRE, 0).every((p) => p.pv === 5)).toBe(true);
    expect(r.evenements.filter((ev) => ev.type === 'degats')).toHaveLength(3);
  });

  it("filitus-tour-de-siege (L'Humanité) : Blindé, Vol ; ses cases adjacentes sont pour vous des cases de déploiement", () => {
    let e = positionVide('jeu');
    const h = poser(e, 'filitus-tour-de-siege', 0, 4, 4);
    expect(h).toMatchObject({ atk: 0, pv: 12 });
    expect(h.motsCles).toEqual(expect.arrayContaining(['Blindé', 'Vol']));
    const chevalier = modele('filitus-chevalier');
    const occupant = poser(e, 'filitus-archer', 0, 3, 4);
    // Les 4 cases en croix, si elles sont libres ; pas les diagonales, et pas pour l'adversaire.
    const cases = casesDePose(e, 0, chevalier);
    for (const c of [{ x: 4, y: 5 }, { x: 5, y: 4 }, { x: 4, y: 3 }]) expect(cases).toContainEqual(c);
    expect(cases).not.toContainEqual({ x: 3, y: 4 });
    expect(cases).not.toContainEqual({ x: 5, y: 5 });
    expect(cases).toHaveLength(16 + 3);
    expect(casesDePose(e, 1, chevalier)).toHaveLength(16);
    // Un pion se pose à côté d'elle, loin de votre zone de déploiement.
    const uid = donnerCarte(e, 0, 'filitus-chevalier');
    e.joueurs[0].faveurs.filitus = 1;
    erreur(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 5, y: 5 } });
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 4, y: 5 } });
    const pose = pionEn(e, 4, 5)!;
    expect(pose).toMatchObject({ modele: 'filitus-chevalier', proprietaire: 0 });
    // Vol : elle passe par-dessus le pion posé ; un pion allié n'entre plus dans sa case (ancien abri retiré).
    e = passerJusqua(e, 'combat', 0);
    expect(deplacementsPossibles(e, h.uid)).toEqual(expect.arrayContaining([{ x: 4, y: 6 }, { x: 4, y: 7 }, { x: 0, y: 0 }]));
    expect(deplacementsPossibles(e, h.uid)).not.toContainEqual({ x: 4, y: 5 });
    expect(deplacementsPossibles(e, occupant.uid)).not.toContainEqual({ x: 4, y: 4 });
    expect(deplacementsPossibles(e, pose.uid)).not.toContainEqual({ x: 4, y: 4 });
    // Les cases de déploiement la suivent.
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: h.uid, vers: { x: 4, y: 6 } });
    expect(casesDePose(e, 0, chevalier)).toContainEqual({ x: 4, y: 7 });
    expect(casesDePose(e, 0, chevalier)).not.toContainEqual({ x: 4, y: 3 });
    // Blindé : 4 dégâts deviennent 3.
    e = passerJusqua(e, 'combat', 1);
    const g = poser(e, 'filitus-guerrier', 1, 5, 6);
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: g.uid, cible: { pion: h.uid } });
    expect(pion(e, h.uid)!.pv).toBe(9);
  });

  it('filitus-reliquaire-vivant (Constante Desäng) : Camouflage ; actif, gagnez 1 ou 2 faveurs de chacun des 4 decks', () => {
    const tirages = new Set<string>();
    for (const hasard of [1, 2, 3, 4, 5, 6]) {
      let e = positionVide('actifs');
      e.hasard = hasard;
      const r = poser(e, 'filitus-reliquaire-vivant', 0, 3, 1);
      expect(r).toMatchObject({ atk: 2, pv: 2 });
      expect(r.motsCles).toContain('Camouflage');
      e.joueurs[0].faveurs = { khim_tay: 0, hera: 0, filitus: 0, renanda: 0 };
      e = jouer(e, { type: 'activer', joueur: 0, source: r.uid });
      expect(e.decision).toBeNull();
      for (const n of Object.values(e.joueurs[0].faveurs)) expect([1, 2]).toContain(n); // un tirage par deck
      tirages.add(JSON.stringify(e.joueurs[0].faveurs));
    }
    expect(tirages.size).toBeGreaterThan(1);
    // Camouflage : un sort adverse ne peut pas la cibler.
    const e = positionVide('jeu');
    poser(e, 'filitus-reliquaire-vivant', 0, 3, 1);
    e.joueurActif = 1;
    const veille = donnerCarte(e, 1, 'filitus-veille-sacree');
    e.joueurs[1].faveurs.filitus = 1;
    erreur(e, { type: 'jouer_carte', joueur: 1, carte: veille });
  });

  it("filitus-paladin-de-l-aube (Ahvaïn) : Bouclier, Rapide ; se soigne entièrement chaque fois qu'il élimine un pion", () => {
    let e = positionVide('combat');
    const p = poser(e, 'filitus-paladin-de-l-aube', 0, 3, 2);
    expect(p).toMatchObject({ atk: 4, pv: 6 });
    expect(p.motsCles).toEqual(expect.arrayContaining(['Bouclier', 'Rapide']));
    p.pv = 2;
    const victime = poser(e, 'filitus-chevalier', 1, 3, 4);
    const solide = poser(e, 'filitus-golem-de-pierre', 1, 2, 3);
    // Rapide : son déplacement ne compte pas dans les 3 déplacements du tour.
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: p.uid, vers: { x: 3, y: 3 } });
    expect(e.pionsDeplaces).not.toContain(p.uid);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: p.uid, cible: { pion: victime.uid } });
    expect(pion(e, victime.uid)).toBeUndefined();
    expect(pion(e, p.uid)!.pv).toBe(6);
    // Sans élimination, pas de soin.
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'combat', 0);
    e.pions.find((q) => q.uid === p.uid)!.pv = 2;
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: p.uid, cible: { pion: solide.uid } });
    expect(pion(e, solide.uid)!.pv).toBe(3);
    expect(pion(e, p.uid)!.pv).toBe(2);
    // Le Bouclier annule la première attaque reçue.
    let f = positionVide('combat');
    const p2 = poser(f, 'filitus-paladin-de-l-aube', 1, 3, 4);
    const g = poser(f, 'filitus-guerrier', 0, 3, 3);
    f = jouer(f, { type: 'attaquer', joueur: 0, pion: g.uid, cible: { pion: p2.uid } });
    expect(pion(f, p2.uid)!.pv).toBe(6);
    expect(pion(f, p2.uid)!.motsCles).not.toContain('Bouclier');
  });

  // ------------------------------------------------------------------ sorts

  it("filitus-couronne-d-airain (L'épée Vie) : votre Empereur gagne +6 PV et +3 ATK et devient de type Dieu", () => {
    let e = positionVide('jeu');
    const vrai = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const faux = poser(e, 'empereur', 0, 4, 0, 'faux');
    const adverse = poser(e, 'empereur', 1, 3, 7, 'vrai');
    poser(e, 'filitus-chevalier', 0, 5, 1);
    const uid = donnerCarte(e, 0, 'filitus-couronne-d-airain');
    e.joueurs[0].faveurs.filitus = 6;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    // « Votre Empereur » : l'un des deux, au choix (bluff possible).
    expect(e.decision?.options).toEqual([{ pion: vrai.uid }, { pion: faux.uid }]);
    e = repondre(e, { pion: faux.uid });
    expect(pion(e, faux.uid)).toMatchObject({ atk: 4, pv: 11, pvMax: 11 });
    expect(pion(e, faux.uid)!.types).toEqual(expect.arrayContaining(['Empereur', 'Dieu']));
    expect(pion(e, vrai.uid)).toMatchObject({ atk: 1, pv: 5 });
    expect(pion(e, vrai.uid)!.types).not.toContain('Dieu');
    expect(pion(e, adverse.uid)!.types).not.toContain('Dieu');
    expect(e.joueurs[0].faveurs.filitus).toBe(0);
  });

  it("filitus-perfection (Croissance) : double l'ATK et les PV d'un de vos pions", () => {
    let e = positionVide('jeu');
    const c = poser(e, 'filitus-chevalier', 0, 3, 1);
    const emp = poser(e, 'empereur', 0, 4, 0, 'vrai');
    const ennemi = poser(e, 'filitus-chevalier', 1, 3, 6);
    c.pv = 3; // blessé
    const uid = donnerCarte(e, 0, 'filitus-perfection');
    e.joueurs[0].faveurs.filitus = 5;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(e.decision).toBeNull(); // seul pion allié (l'Empereur n'est pas un pion) : choisi d'office
    expect(pion(e, c.uid)).toMatchObject({ atk: 4, pv: 6, pvMax: 8 });
    expect(pion(e, emp.uid)).toMatchObject({ atk: 1, pv: 5 });
    expect(pion(e, ennemi.uid)).toMatchObject({ atk: 2, pv: 4 });
  });

  it('filitus-concile-des-trois (Souffle de vie) : soigne entièrement tous vos pions et Empereurs', () => {
    let e = positionVide('jeu');
    const c = poser(e, 'filitus-chevalier', 0, 3, 1);
    const emp = poser(e, 'empereur', 0, 4, 0, 'vrai');
    const leurre = poser(e, 'empereur', 0, 5, 0, 'faux');
    const ennemi = poser(e, 'filitus-chevalier', 1, 3, 6);
    c.pv = 1; emp.pv = 1; leurre.pv = 2; ennemi.pv = 1;
    const mainAdverse = e.joueurs[1].main.length;
    const uid = donnerCarte(e, 0, 'filitus-concile-des-trois');
    e.joueurs[0].faveurs = { khim_tay: 1, hera: 0, filitus: 1, renanda: 0 };
    erreur(e, { type: 'jouer_carte', joueur: 0, carte: uid }); // il manque la faveur Renanda
    e.joueurs[0].faveurs.renanda = 1;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(e.decision).toBeNull(); // plus de défausse adverse
    expect(pion(e, c.uid)!.pv).toBe(4);
    expect(pion(e, emp.uid)!.pv).toBe(5);
    expect(pion(e, leurre.uid)!.pv).toBe(5);
    expect(pion(e, ennemi.uid)!.pv).toBe(1);
    expect(e.joueurs[1].main).toHaveLength(mainAdverse);
    expect(e.joueurs[0].faveurs).toEqual({ khim_tay: 0, hera: 0, filitus: 0, renanda: 0 });
  });

  it('filitus-sanctuaire-inviolable (Sanctuaire inviolable) : double vos jetons, les nouveaux apparaissent sur votre zone de déploiement', () => {
    const payer = (etat: Etat) => { etat.joueurs[0].faveurs = { khim_tay: 2, hera: 2, filitus: 2, renanda: 0 }; return donnerCarte(etat, 0, 'filitus-sanctuaire-inviolable'); };
    let e = positionVide('jeu');
    const arbre = poser(e, ARBRE, 0, 2, 3);
    const milicien = poser(e, MILICIEN, 0, 5, 2);
    fixerStats(e, milicien, { atk: 4, pv: 6 }); // un jeton renforcé…
    pion(e, arbre.uid)!.pv = 1; // … et un jeton blessé : les nouveaux sont neufs
    poser(e, ARBRE, 1, 0, 6); // jeton adverse : pas doublé
    poser(e, 'filitus-chevalier', 0, 0, 0); // un pion de carte n'est pas un jeton
    const uid = payer(e);
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    // Réponse de Julian : des jetons neufs, sur des cases libres de la zone de déploiement, au choix.
    expect(e.decision!.options).toHaveLength(15);
    expect(e.decision!.options.every((o) => 'case' in o && o.case.y <= 1)).toBe(true);
    e = repondre(e, { case: { x: 1, y: 0 } });
    expect(e.decision!.options).toHaveLength(14);
    e = repondre(e, { case: { x: 6, y: 1 } });
    expect(e.decision).toBeNull();
    expect(jetons(e, ARBRE, 0)).toHaveLength(2);
    expect(jetons(e, MILICIEN, 0)).toHaveLength(2);
    expect(jetons(e, ARBRE, 1)).toHaveLength(1);
    expect(e.pions.filter((p) => p.modele === 'filitus-chevalier')).toHaveLength(1);
    const nouveaux = [pionEn(e, 1, 0)!, pionEn(e, 6, 1)!];
    expect(nouveaux.map((p) => p.modele).sort()).toEqual([ARBRE, MILICIEN].sort());
    expect(nouveaux.find((p) => p.modele === ARBRE)).toMatchObject({ atk: 0, pv: 5, pvMax: 5, proprietaire: 0, carte: null });
    expect(nouveaux.find((p) => p.modele === MILICIEN)).toMatchObject({ atk: 1, pv: 2, pvMax: 2, proprietaire: 0, carte: null });
    expect(e.joueurs[0].faveurs).toEqual({ khim_tay: 0, hera: 0, filitus: 0, renanda: 0 });
    // Pas assez de place : autant de jetons qu'il y a de cases libres.
    let f = positionVide('jeu');
    poser(f, ARBRE, 0, 0, 2);
    poser(f, ARBRE, 0, 1, 2);
    poser(f, ARBRE, 0, 2, 2);
    for (let i = 0; i < 14; i++) poser(f, 'filitus-chevalier', 0, i % 8, Math.floor(i / 8)); // 2 cases libres : (6,1) et (7,1)
    const u2 = payer(f);
    f = jouer(f, { type: 'jouer_carte', joueur: 0, carte: u2 });
    f = repondre(f, { case: { x: 6, y: 1 } });
    expect(f.decision).toBeNull(); // dernière case : choisie d'office
    expect(jetons(f, ARBRE, 0)).toHaveLength(5);
    expect(pionEn(f, 7, 1)).toMatchObject({ modele: ARBRE });
    // Sans jeton, ou sans case libre, le sort est refusé.
    const g = positionVide('jeu');
    poser(g, 'filitus-chevalier', 0, 0, 0);
    erreur(g, { type: 'jouer_carte', joueur: 0, carte: payer(g) });
    const h = positionVide('jeu');
    poser(h, ARBRE, 0, 0, 2);
    for (let i = 0; i < 16; i++) poser(h, 'filitus-chevalier', 0, i % 8, Math.floor(i / 8));
    erreur(h, { type: 'jouer_carte', joueur: 0, carte: payer(h) });
  });

  // ------------------------------------------------------------------ bâtiments

  it("filitus-soleil-des-cloitres (Filitu'Hoi) : produit 1 / 2 / 3 faveurs Filitus ; au début de votre tour, vos Empereurs gagnent +2 PV", () => {
    let e = positionVide('jeu');
    const s = poserBatiment(e, 'filitus-soleil-des-cloitres', 0, 0, 3);
    expect(s.pv).toBe(15);
    const vrai = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const faux = poser(e, 'empereur', 0, 4, 0, 'faux');
    const adverse = poser(e, 'empereur', 1, 3, 7, 'vrai');
    const c = poser(e, 'filitus-chevalier', 0, 0, 0);
    faux.pv = 2;
    const avant = e.joueurs[0].faveurs.filitus;
    e = passerJusqua(e, 'jeu', 1);
    expect(pion(e, vrai.uid)!.pvMax).toBe(5); // rien au tour adverse
    e = passerJusqua(e, 'jeu', 0);
    expect(e.joueurs[0].faveurs.filitus).toBe(avant + 3);
    // Interprétation à confirmer : un gain permanent (PV et maximum), pour vos deux Empereurs, quel que soit le niveau.
    expect(pion(e, vrai.uid)).toMatchObject({ pv: 7, pvMax: 7 });
    expect(pion(e, faux.uid)).toMatchObject({ pv: 4, pvMax: 7 });
    expect(pion(e, adverse.uid)).toMatchObject({ pv: 5, pvMax: 5 });
    expect(pion(e, c.uid)).toMatchObject({ pv: 4, pvMax: 4 });
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'jeu', 0);
    expect(pion(e, vrai.uid)).toMatchObject({ pv: 9, pvMax: 9 });
  });

  it('filitus-citadelle-de-filitus (Agiastiada) : produit 1 / 2 / 3 faveurs Filitus, Héra ou Khim Tay ; actif, Bouclier, Riposte ou Camouflage à tous vos pions pour 1 faveur', () => {
    let e = positionVide('jeu');
    const cit = poserBatiment(e, 'filitus-citadelle-de-filitus', 0, 0, 2);
    e = jusquaProduction(e);
    expect(e.productionEnAttente[0]).toMatchObject({ batiment: cit.uid, valeur: 2, decks: ['filitus', 'hera', 'khim_tay'] });
    e = jouer(e, { type: 'choisir_production', joueur: 0, batiment: cit.uid, deck: 'hera' });
    e = passerJusqua(e, 'actifs', 0);
    const a = poser(e, 'filitus-chevalier', 0, 3, 3);
    const b = poser(e, 'filitus-archer', 0, 5, 3);
    const emp = poser(e, 'empereur', 0, 4, 0, 'vrai');
    const ennemi = poser(e, 'filitus-chevalier', 1, 3, 6);
    e.joueurs[0].faveurs = { khim_tay: 1, hera: 0, filitus: 1, renanda: 0 };
    erreur(e, { type: 'activer', joueur: 0, source: cit.uid, capacite: 1 }); // Riposte : 1 faveur Héra, il n'y en a pas
    e.joueurs[0].faveurs.hera = 1;
    e = jouer(e, { type: 'activer', joueur: 0, source: cit.uid, capacite: 1 });
    expect(e.joueurs[0].faveurs).toEqual({ khim_tay: 1, hera: 0, filitus: 1, renanda: 0 });
    for (const p of [a, b]) expect(pion(e, p.uid)!.motsCles).toContain('Riposte');
    expect(pion(e, emp.uid)!.motsCles).not.toContain('Riposte');
    expect(pion(e, ennemi.uid)!.motsCles).not.toContain('Riposte');
    // Une seule des trois options par tour.
    erreur(e, { type: 'activer', joueur: 0, source: cit.uid, capacite: 0 });
    // La Riposte dure pendant le tour adverse, puis prend fin au début de votre tour.
    e = passerJusqua(e, 'combat', 1);
    expect(pion(e, a.uid)!.motsCles).toContain('Riposte');
    e = passerJusqua(e, 'actifs', 0);
    expect(pion(e, a.uid)!.motsCles).not.toContain('Riposte');
    // Bouclier (1 faveur Filitus) et Camouflage (1 faveur Khim Tay).
    const filitus = e.joueurs[0].faveurs.filitus; // 1, plus la production du tour
    e = jouer(e, { type: 'activer', joueur: 0, source: cit.uid, capacite: 0 });
    expect(pion(e, a.uid)!.motsCles).toContain('Bouclier');
    expect(e.joueurs[0].faveurs.filitus).toBe(filitus - 1);
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'actifs', 0);
    e.joueurs[0].faveurs.khim_tay = 1;
    e = jouer(e, { type: 'activer', joueur: 0, source: cit.uid, capacite: 2 });
    expect(pion(e, b.uid)!.motsCles).toContain('Camouflage');
    expect(e.joueurs[0].faveurs.khim_tay).toBe(0);
  });
});
