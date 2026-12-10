// Un test par carte rare ou épique du deck Filitus : chaque effet (texte de la carte, traduit dans
// data/effets/filitus.json) produit bien ce qu'il dit dans le moteur.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { pionEn } from '../../src/moteur/geometrie.ts';
import {
  appliquer, ciblesPossibles, decksAutorises, deplacementsPossibles, joueurAttendu, raisonNePeutPasActiver, trouverPion,
} from '../../src/moteur/partie.ts';
import { ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Carte, Etat, IdJoueur } from '../../src/moteur/types.ts';
import { donnerCarte, fixerStats, jouer, jouerAvec, option, pion, poser, poserBatiment, positionVide } from '../aide.ts';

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

describe('Cartes rares de Filitus', () => {
  // ------------------------------------------------------------------ pions

  it('filitus-muraille : occupe 4 cases en largeur, Blindé, immobile', () => {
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

  it.todo('filitus-titan-d-airain : à tester après les réponses de Julian du 10/12');

  it.todo('filitus-trebuchet : à tester après les réponses de Julian du 10/12');

  it("filitus-abbesse-de-filitus : une fois par tour, quand un pion allié est soigné, piochez une carte", () => {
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
    // Au tour suivant, un soin d'un pion adverse ne fait pas piocher l'Abbesse ; le sien, si.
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

  it.todo('filitus-percepteur-de-la-dime : à tester après les réponses de Julian du 10/12');

  it('filitus-martyr : subit à leur place les dégâts des pions alliés adjacents', () => {
    let e = positionVide('combat');
    const martyr = poser(e, 'filitus-martyr', 1, 3, 5);
    expect(martyr).toMatchObject({ atk: 1, pv: 6 });
    const voisin = poser(e, 'filitus-chevalier', 1, 3, 4);
    const loin = poser(e, 'filitus-chevalier', 1, 6, 4);
    const g = poser(e, 'hera-guerrier', 0, 3, 3); // 4 ATK
    const g2 = poser(e, 'hera-guerrier', 0, 6, 3);
    const r = jouerAvec(e, { type: 'attaquer', joueur: 0, pion: g.uid, cible: { pion: voisin.uid } });
    e = r.etat;
    expect(pion(e, voisin.uid)!.pv).toBe(4);
    expect(pion(e, martyr.uid)!.pv).toBe(2);
    expect(r.evenements).toContainEqual(expect.objectContaining({ type: 'degats', victime: martyr.uid, redirige: voisin.uid, montant: 4 }));
    // Un allié non adjacent subit ses propres dégâts.
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: g2.uid, cible: { pion: loin.uid } });
    expect(pion(e, loin.uid)).toBeUndefined(); // 4 dégâts sur 4 PV
    expect(pion(e, martyr.uid)!.pv).toBe(2);
  });

  it('filitus-colosse-aux-chaines : Magnétique ; actif, attire un pion situé jusqu\'à 5 cases en ligne droite', () => {
    // Magnétique : un pion adverse adjacent ne bouge plus, un allié adjacent si.
    let e = positionVide('combat');
    const c = poser(e, 'filitus-colosse-aux-chaines', 1, 3, 4);
    expect(c).toMatchObject({ atk: 1, pv: 5 });
    expect(c.motsCles).toContain('Magnétique');
    const bloque = poser(e, 'filitus-chevalier', 0, 3, 3);
    const libre = poser(e, 'filitus-chevalier', 0, 0, 3);
    expect(deplacementsPossibles(e, bloque.uid)).toEqual([]);
    expect(deplacementsPossibles(e, libre.uid).length).toBeGreaterThan(0);
    e.joueurActif = 1;
    const allie = poser(e, 'filitus-chevalier', 1, 4, 4);
    expect(deplacementsPossibles(e, allie.uid).length).toBeGreaterThan(0);

    // Actif : attire jusqu'à être adjacent au Colosse.
    let a = positionVide('actifs');
    const col = poser(a, 'filitus-colosse-aux-chaines', 0, 3, 1);
    const cible = poser(a, 'filitus-chevalier', 1, 3, 6); // 5 cases plus haut
    const tropLoin = poser(a, 'filitus-chevalier', 1, 7, 7); // hors de toute ligne droite du Colosse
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

  it("filitus-treve-sacree : votre adversaire ne peut pas jouer de sort pendant son prochain tour", () => {
    let e = positionVide('jeu');
    const uid = donnerCarte(e, 0, 'filitus-treve-sacree');
    e.joueurs[0].faveurs.filitus = 2;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(e.decision).toBeNull();
    // Le lanceur peut encore jouer un sort ce tour-ci.
    const moisson = donnerCarte(e, 0, 'filitus-moisson');
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: moisson });
    // Tour adverse : sorts interdits, pions permis.
    e = passerJusqua(e, 'jeu', 1);
    const sort = donnerCarte(e, 1, 'filitus-moisson');
    const p = donnerCarte(e, 1, 'filitus-chevalier');
    erreur(e, { type: 'jouer_carte', joueur: 1, carte: sort });
    e = jouer(e, { type: 'jouer_carte', joueur: 1, carte: p, case: { x: 0, y: 7 } });
    // Au tour adverse suivant, l'interdiction a pris fin.
    e = passerJusqua(e, 'jeu', 0);
    const sort0 = donnerCarte(e, 0, 'filitus-moisson');
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: sort0 });
    e = passerJusqua(e, 'jeu', 1);
    e = jouer(e, { type: 'jouer_carte', joueur: 1, carte: sort });
    expect(e.joueurs[1].cimetiere.map((c) => c.uid)).toContain(sort);
  });

  it('filitus-resurrection : invoque gratuitement un pion aléatoire de votre cimetière', () => {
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

  it('filitus-reconstruction : détruit un de vos bâtiments puis pose gratuitement le premier bâtiment de même rareté du deck choisi', () => {
    let e = positionVide('jeu');
    const vieux = poserBatiment(e, 'filitus-bosquet-sacre', 0, 2, 2); // Rare
    const autre = poserBatiment(e, 'filitus-puits-benit', 0, 5); // Commun
    poserBatiment(e, 'filitus-puits-benit', 1, 2); // bâtiment adverse : pas une cible
    e.decks.hera = [
      carte('h1', 'hera-guerrier'), carte('h2', 'hera-chapelle-des-goules'), carte('h3', 'hera-ossuaire-d-hera'), carte('h4', 'hera-puits-des-engeances'),
    ];
    const uid = donnerCarte(e, 0, 'filitus-reconstruction');
    e.joueurs[0].faveurs.filitus = 2;
    const dollars = e.joueurs[0].dollars;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(e.decision?.options).toEqual(expect.arrayContaining([{ batiment: vieux.uid }, { batiment: autre.uid }]));
    expect(e.decision?.options).toHaveLength(2);
    e = repondre(e, { batiment: vieux.uid });
    expect(batiment(e, vieux.uid)).toBeUndefined();
    expect(e.joueurs[0].cimetiere.map((c) => c.modele)).toContain('filitus-bosquet-sacre');
    e = repondre(e, { deck: 'hera' });
    // Emplacement du nouveau bâtiment : une colonne libre au choix.
    if (e.decision) e = jouer(e, { type: 'choisir', joueur: 0, option: e.decision.options.findIndex((o) => 'choix' in o && o.choix === '2') });
    expect(e.decision).toBeNull();
    const nouveau = e.batiments.find((b) => b.modele === 'hera-ossuaire-d-hera');
    expect(nouveau).toMatchObject({ proprietaire: 0, colonne: 2, niveau: 1, pv: 10 });
    expect(e.decks.hera.map((c) => c.uid)).toEqual(['h1', 'h2', 'h4']);
    expect(e.joueurs[0].main.some((c) => c.uid === 'h3')).toBe(false);
    expect(e.joueurs[0].dollars).toBe(dollars); // pose gratuite
  });

  it('filitus-egide : tous vos pions gagnent Bouclier', () => {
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
    const g = poser(e, 'hera-guerrier', 1, 5, 5);
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: g.uid, cible: { pion: b.uid } });
    expect(pion(e, b.uid)!.pv).toBe(1);
    expect(pion(e, b.uid)!.motsCles).not.toContain('Bouclier');
  });

  it('filitus-repli-ordonne : téléporte un pion ou Empereur allié sur une case adjacente à un autre de vos pions', () => {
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

  // ------------------------------------------------------------------ bâtiments

  it('filitus-bosquet-sacre : produit 1 / 2 / 3 faveurs Filitus ; actif, payez 3 faveurs pour un Arbre-gardien sur votre moitié', () => {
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
    const arbre = e.pions.find((p) => p.modele === 'jeton-arbre-gardien')!;
    expect(arbre).toMatchObject({ x: 2, y: 3, proprietaire: 0, atk: 1, pv: 5, carte: null });
    expect(e.joueurs[0].faveurs.filitus).toBe(0);
  });

  it('filitus-maison-des-batisseurs : produit 1 / 2 / 3 $ ; actif, payez 3 $ pour piocher le premier bâtiment du deck choisi', () => {
    let e = positionVide('jeu');
    const m = poserBatiment(e, 'filitus-maison-des-batisseurs', 0, 0, 3);
    const avant = e.joueurs[0].dollars;
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'jeu', 0);
    expect(e.joueurs[0].dollars).toBe(avant + 1 + 3);
    e = passerJusqua(e, 'actifs', 0);
    e.decks.renanda = [carte('r1', 'renanda-pirate'), carte('r2', 'renanda-port-franc'), carte('r3', 'renanda-treuil-du-port')];
    e.joueurs[0].dollars = 2;
    erreur(e, { type: 'activer', joueur: 0, source: m.uid });
    e.joueurs[0].dollars = 4;
    e = jouer(e, { type: 'activer', joueur: 0, source: m.uid });
    e = repondre(e, { deck: 'renanda' });
    expect(e.joueurs[0].dollars).toBe(1);
    expect(e.joueurs[0].main.at(-1)).toEqual(carte('r2', 'renanda-port-franc'));
    expect(e.decks.renanda.map((c) => c.uid)).toEqual(['r1', 'r3']);
  });

  it("filitus-archives-du-cloitre : produit 1 / 2 / 3 faveurs Filitus ou Khim Tay ; actif, réordonne les 3 premières cartes d'un deck", () => {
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
    const [c1, c2, c3, c4] = e.decks.hera;
    e = jouer(e, { type: 'activer', joueur: 0, source: a.uid });
    e = repondre(e, { deck: 'hera' });
    expect(e.decision?.cartes).toHaveLength(3);
    e = repondre(e, { carte: c3.uid });
    e = repondre(e, { carte: c1.uid });
    expect(e.decision).toBeNull();
    expect(e.decks.hera.slice(0, 4)).toEqual([c3, c1, c2, c4]);
  });

  it('filitus-sanatorium-des-fievres : produit 1 / 2 / 3 faveurs Filitus ou Héra ; actif, sacrifiez un pion allié pour soigner 2 PV à vos autres pions', () => {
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

  it("filitus-le-moissonneur-d-airain : Riposte, Bouclier, Blindé ; actif, regagne Bouclier", () => {
    let e = positionVide('combat');
    const m = poser(e, 'filitus-le-moissonneur-d-airain', 0, 3, 3);
    expect(m).toMatchObject({ atk: 6, pv: 6 });
    expect(m.motsCles).toEqual(expect.arrayContaining(['Riposte', 'Bouclier', 'Blindé']));
    e.joueurActif = 1;
    const g1 = poser(e, 'filitus-golem-de-pierre', 1, 3, 4); // 1 ATK, 6 PV, Blindé
    const g2 = poser(e, 'hera-guerrier', 1, 2, 3); // 4 ATK
    // Première attaque : annulée par le Bouclier, mais la Riposte frappe (6 − 1 du Blindé).
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: g1.uid, cible: { pion: m.uid } });
    expect(pion(e, m.uid)!.pv).toBe(6);
    expect(pion(e, m.uid)!.motsCles).not.toContain('Bouclier');
    expect(pion(e, g1.uid)!.pv).toBe(1);
    // Deuxième attaque : Blindé, 4 − 1 = 3.
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: g2.uid, cible: { pion: m.uid } });
    expect(pion(e, m.uid)!.pv).toBe(3);
    expect(pion(e, g2.uid)).toBeUndefined();
    // Actif : le Bouclier revient.
    e = passerJusqua(e, 'actifs', 0);
    e = jouer(e, { type: 'activer', joueur: 0, source: m.uid });
    expect(pion(e, m.uid)!.motsCles).toContain('Bouclier');
  });

  it.todo("filitus-compagnon-d-airain : à tester après les réponses de Julian du 10/12");

  it("filitus-l-elue : ne bouge ni n'attaque ; +1 ATK / +1 PV par pion allié soigné ; à 20 / 20, élimine l'Empereur ciblé", () => {
    let e = positionVide('actifs');
    const l = poser(e, 'filitus-l-elue', 0, 3, 1);
    expect(l).toMatchObject({ atk: 0, pv: 1 });
    const golem = poser(e, 'filitus-golem-de-pierre', 0, 5, 1);
    const ennemi = poser(e, 'filitus-golem-de-pierre', 1, 5, 6);
    golem.pv = 1;
    ennemi.pv = 1;
    const vrai = poser(e, 'empereur', 1, 3, 7, 'vrai');
    const faux = poser(e, 'empereur', 1, 4, 7, 'faux');
    poser(e, 'empereur', 0, 0, 0, 'vrai');
    // Un soin allié : +1 / +1.
    e = jouer(e, { type: 'activer', joueur: 0, source: golem.uid });
    expect(pion(e, l.uid)).toMatchObject({ atk: 1, pv: 2, pvMax: 2 });
    // Sous 20 / 20, l'actif ne peut pas être utilisé.
    expect(raisonNePeutPasActiver(e, l.uid)).not.toBeNull();
    erreur(e, { type: 'activer', joueur: 0, source: l.uid });
    // Un soin adverse ne compte pas.
    let f = passerJusqua(e, 'actifs', 1);
    f = jouer(f, { type: 'activer', joueur: 1, source: ennemi.uid });
    expect(pion(f, l.uid)).toMatchObject({ atk: 1, pv: 2 });
    // Ne se déplace pas et n'attaque pas.
    f = passerJusqua(f, 'combat', 0);
    expect(deplacementsPossibles(f, l.uid)).toEqual([]);
    expect(ciblesPossibles(f, l.uid).pions).toEqual([]);
    // 19 / 20 : toujours refusé ; 20 / 20 : élimine l'Empereur choisi.
    f = passerJusqua(f, 'actifs', 0);
    fixerStats(f, pion(f, l.uid)!, { atk: 19, pv: 20 });
    expect(raisonNePeutPasActiver(f, l.uid)).not.toBeNull();
    fixerStats(f, pion(f, l.uid)!, { atk: 20, pv: 19 });
    expect(raisonNePeutPasActiver(f, l.uid)).not.toBeNull();
    fixerStats(f, pion(f, l.uid)!, { atk: 20, pv: 20 });
    expect(raisonNePeutPasActiver(f, l.uid)).toBeNull();
    f = jouer(f, { type: 'activer', joueur: 0, source: l.uid });
    expect(f.decision?.options).toEqual(expect.arrayContaining([{ pion: vrai.uid }, { pion: faux.uid }]));
    expect(f.decision?.options).toHaveLength(2);
    f = repondre(f, { pion: vrai.uid });
    expect(f.resultat?.vainqueur).toBe(0);
  });

  it("filitus-hal-go-le-batisseur : vos bâtiments ont +5 PV et Blindé ; actif, améliore gratuitement un bâtiment", () => {
    let e = positionVide('actifs');
    const puits = poserBatiment(e, 'filitus-puits-benit', 0, 2);
    const ennemi = poserBatiment(e, 'filitus-puits-benit', 1, 3);
    const h = poser(e, 'filitus-hal-go-le-batisseur', 0, 3, 1);
    expect(h).toMatchObject({ atk: 2, pv: 8 });
    expect(batiment(e, puits.uid)).toMatchObject({ pv: 10, pvMax: 10 });
    expect(batiment(e, ennemi.uid)).toMatchObject({ pv: 5, pvMax: 5 });
    // Actif : niveau 1 → 2, sans payer.
    const dollars = e.joueurs[0].dollars;
    e = jouer(e, { type: 'activer', joueur: 0, source: h.uid });
    expect(batiment(e, puits.uid)!.niveau).toBe(2);
    expect(e.joueurs[0].dollars).toBe(dollars);
    // Blindé : une attaque de 2 sur le bâtiment n'en inflige que 1 ; le bâtiment adverse subit tout.
    e.phase = 'combat';
    e.joueurActif = 1;
    const archer = poser(e, 'filitus-archer', 1, 2, 0); // dernière rangée adverse, colonne C
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: archer.uid, cible: { batiment: puits.uid } });
    expect(batiment(e, puits.uid)!.pv).toBe(9);
    e.joueurActif = 0;
    const archer0 = poser(e, 'filitus-archer', 0, 3, 7);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: archer0.uid, cible: { batiment: ennemi.uid } });
    expect(batiment(e, ennemi.uid)!.pv).toBe(3);
    // Hal-Go éliminé : le bonus disparaît.
    e.pions = e.pions.filter((p) => p.uid !== h.uid);
    e = jouer(e, { type: 'passer', joueur: 0 });
    expect(batiment(e, puits.uid)).toMatchObject({ pv: 5, pvMax: 5 });
  });

  it("filitus-tour-de-siege : Blindé ; un pion allié s'y abrite, ne subit aucun dégât et se déplace avec elle", () => {
    let e = positionVide('combat');
    const t = poser(e, 'filitus-tour-de-siege', 0, 3, 2);
    expect(t).toMatchObject({ atk: 4, pv: 12 });
    expect(t.motsCles).toContain('Blindé');
    const c = poser(e, 'filitus-chevalier', 0, 3, 1);
    const emp = poser(e, 'empereur', 0, 2, 2, 'vrai');
    const ennemi = poser(e, 'filitus-chevalier', 1, 4, 3); // à côté de la Tour, mais adverse
    expect(deplacementsPossibles(e, c.uid)).toContainEqual({ x: 3, y: 2 });
    expect(deplacementsPossibles(e, emp.uid)).not.toContainEqual({ x: 3, y: 2 }); // pas les Empereurs
    // Entrée : le pion quitte le plateau et devient le passager.
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: c.uid, vers: { x: 3, y: 2 } });
    expect(pion(e, c.uid)).toBeUndefined();
    expect(pion(e, t.uid)!.passager?.uid).toBe(c.uid);
    expect(trouverPion(e, c.uid)).toMatchObject({ x: 3, y: 2 });
    expect(e.pionsDeplaces).toContain(c.uid);
    // Il ne peut pas attaquer depuis la Tour.
    erreur(e, { type: 'attaquer', joueur: 0, pion: c.uid, cible: { pion: ennemi.uid } });
    // La Tour se déplace et l'emporte.
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: t.uid, vers: { x: 3, y: 3 } });
    expect(trouverPion(e, c.uid)).toMatchObject({ x: 3, y: 3 });
    // Tour adverse : la Tour est attaquée (Blindé), le passager ne subit rien et n'est pas ciblable.
    e = passerJusqua(e, 'combat', 1);
    expect(ciblesPossibles(e, ennemi.uid).pions).toEqual([t.uid]);
    const g = poser(e, 'hera-guerrier', 1, 2, 3); // 4 ATK
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: g.uid, cible: { pion: t.uid } });
    expect(pion(e, t.uid)!.pv).toBe(9);
    expect(pion(e, t.uid)!.passager).toMatchObject({ uid: c.uid, pv: 4 });
    // Un autre pion allié ne peut pas entrer dans une Tour déjà occupée.
    e = passerJusqua(e, 'combat', 0);
    const autre = poser(e, 'filitus-archer', 0, 3, 4);
    expect(deplacementsPossibles(e, autre.uid)).not.toContainEqual({ x: 3, y: 3 });
    // Sortie par un déplacement normal, au tour suivant.
    expect(deplacementsPossibles(e, c.uid)).toContainEqual({ x: 3, y: 2 });
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: c.uid, vers: { x: 3, y: 2 } });
    expect(pion(e, c.uid)).toMatchObject({ x: 3, y: 2 });
    expect(pion(e, t.uid)!.passager ?? null).toBeNull();

    // Tour détruite : le passager est posé sur sa case.
    let f = positionVide('combat');
    const t2 = poser(f, 'filitus-tour-de-siege', 0, 3, 3);
    const c2 = poser(f, 'filitus-chevalier', 0, 3, 2);
    f = jouer(f, { type: 'deplacer', joueur: 0, pion: c2.uid, vers: { x: 3, y: 3 } });
    f.pions.find((p) => p.uid === t2.uid)!.pv = 1;
    f.joueurActif = 1;
    const g2 = poser(f, 'hera-guerrier', 1, 3, 4);
    f = jouer(f, { type: 'attaquer', joueur: 1, pion: g2.uid, cible: { pion: t2.uid } });
    expect(pion(f, t2.uid)).toBeUndefined();
    expect(pion(f, c2.uid)).toMatchObject({ x: 3, y: 3, pv: 4 });
  });

  it('filitus-reliquaire-vivant : Camouflage ; actif, gagnez 1 faveur de chacun des 4 decks', () => {
    let e = positionVide('actifs');
    const r = poser(e, 'filitus-reliquaire-vivant', 0, 3, 1);
    expect(r).toMatchObject({ atk: 2, pv: 2 });
    expect(r.motsCles).toContain('Camouflage');
    const avant = { ...e.joueurs[0].faveurs };
    e = jouer(e, { type: 'activer', joueur: 0, source: r.uid });
    expect(e.joueurs[0].faveurs).toEqual({
      khim_tay: avant.khim_tay + 1, hera: avant.hera + 1, filitus: avant.filitus + 1, renanda: avant.renanda + 1,
    });
    // Camouflage : un sort adverse ne peut pas le cibler.
    e.phase = 'jeu';
    e.joueurActif = 1;
    const veille = donnerCarte(e, 1, 'filitus-veille-sacree');
    e.joueurs[1].faveurs.filitus = 1;
    erreur(e, { type: 'jouer_carte', joueur: 1, carte: veille });
  });

  it("filitus-paladin-de-l-aube : Bouclier ; se soigne entièrement chaque fois qu'il élimine un pion", () => {
    let e = positionVide('combat');
    const p = poser(e, 'filitus-paladin-de-l-aube', 0, 3, 3);
    expect(p).toMatchObject({ atk: 4, pv: 6 });
    expect(p.motsCles).toContain('Bouclier');
    p.pv = 2;
    const victime = poser(e, 'filitus-chevalier', 1, 3, 4);
    const solide = poser(e, 'filitus-golem-de-pierre', 1, 2, 3);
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
    const g = poser(f, 'hera-guerrier', 0, 3, 3);
    f = jouer(f, { type: 'attaquer', joueur: 0, pion: g.uid, cible: { pion: p2.uid } });
    expect(pion(f, p2.uid)!.pv).toBe(6);
    expect(pion(f, p2.uid)!.motsCles).not.toContain('Bouclier');
  });

  // ------------------------------------------------------------------ sorts

  it("filitus-couronne-d-airain : votre Empereur gagne +6 PV et +3 ATK et devient Golem", () => {
    let e = positionVide('jeu');
    const vrai = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const faux = poser(e, 'empereur', 0, 4, 0, 'faux');
    const adverse = poser(e, 'empereur', 1, 3, 7, 'vrai');
    poser(e, 'filitus-chevalier', 0, 5, 1);
    const uid = donnerCarte(e, 0, 'filitus-couronne-d-airain');
    e.joueurs[0].faveurs.filitus = 6;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(e.decision?.options).toEqual([{ pion: vrai.uid }, { pion: faux.uid }]);
    e = repondre(e, { pion: faux.uid });
    expect(pion(e, faux.uid)).toMatchObject({ atk: 4, pv: 11, pvMax: 11 });
    expect(pion(e, faux.uid)!.types).toEqual(expect.arrayContaining(['Empereur', 'Golem']));
    expect(pion(e, vrai.uid)).toMatchObject({ atk: 1, pv: 5 });
    expect(pion(e, adverse.uid)!.types).not.toContain('Golem');
    expect(e.joueurs[0].faveurs.filitus).toBe(0);
  });

  it("filitus-perfection : double l'ATK et les PV d'un de vos pions", () => {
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

  it('filitus-concile-des-trois : soigne entièrement vos pions et Empereurs ; votre adversaire défausse une carte', () => {
    let e = positionVide('jeu');
    const c = poser(e, 'filitus-chevalier', 0, 3, 1);
    const emp = poser(e, 'empereur', 0, 4, 0, 'vrai');
    const ennemi = poser(e, 'filitus-chevalier', 1, 3, 6);
    c.pv = 1; emp.pv = 1; ennemi.pv = 1;
    e.joueurs[1].main = [carte('x1', 'filitus-moisson'), carte('x2', 'filitus-archer')];
    const uid = donnerCarte(e, 0, 'filitus-concile-des-trois');
    e.joueurs[0].faveurs = { khim_tay: 2, hera: 2, filitus: 2, renanda: 0 };
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(pion(e, c.uid)!.pv).toBe(4);
    expect(pion(e, emp.uid)!.pv).toBe(5);
    expect(pion(e, ennemi.uid)!.pv).toBe(1);
    expect(e.decision?.joueur).toBe(1); // l'adversaire choisit sa carte
    e = repondre(e, { carte: 'x2' });
    expect(e.joueurs[1].main.map((k) => k.uid)).toEqual(['x1']);
    expect(e.joueurs[1].cimetiere.map((k) => k.uid)).toContain('x2');
    expect(e.joueurs[0].faveurs).toEqual({ khim_tay: 0, hera: 0, filitus: 0, renanda: 0 });
  });

  it("filitus-sanctuaire-inviolable : jusqu'à votre prochain tour, vos pions et Empereurs ne subissent ni dégâts ni déplacements forcés", () => {
    let e = positionVide('jeu');
    const c = poser(e, 'filitus-chevalier', 0, 3, 2);
    const emp = poser(e, 'empereur', 0, 0, 0, 'vrai');
    const autreAllie = poser(e, 'filitus-chevalier', 0, 6, 2);
    const ennemi = poser(e, 'filitus-chevalier', 1, 6, 5);
    const uid = donnerCarte(e, 0, 'filitus-sanctuaire-inviolable');
    e.joueurs[0].faveurs = { khim_tay: 2, hera: 0, filitus: 2, renanda: 2 };
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    // Vos pions se déplacent normalement.
    e = passerJusqua(e, 'combat', 0);
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: autreAllie.uid, vers: { x: 6, y: 3 } });
    expect(pion(e, autreAllie.uid)).toMatchObject({ x: 6, y: 3 });
    // Tour adverse : les attaques n'infligent rien, l'adversaire n'est pas protégé par la Riposte ou autre.
    e = passerJusqua(e, 'combat', 1);
    const g = poser(e, 'hera-guerrier', 1, 3, 3);
    const ge = poser(e, 'hera-guerrier', 1, 1, 0); // à côté de l'Empereur
    const r = jouerAvec(e, { type: 'attaquer', joueur: 1, pion: g.uid, cible: { pion: c.uid } });
    e = r.etat;
    expect(pion(e, c.uid)!.pv).toBe(4);
    expect(r.evenements).toContainEqual(expect.objectContaining({ type: 'degats', victime: c.uid, montant: 0, annule: 'Immunité' }));
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: ge.uid, cible: { pion: emp.uid } });
    expect(pion(e, emp.uid)!.pv).toBe(5);
    // Déplacement forcé adverse : le Colosse aux chaînes ne peut pas attirer vos pions.
    e = passerJusqua(e, 'actifs', 1);
    const colosse = poser(e, 'filitus-colosse-aux-chaines', 1, 7, 2);
    // Seule cible en ligne droite du Colosse : le Chevalier protégé, 4 cases à gauche.
    erreur(e, { type: 'activer', joueur: 1, source: colosse.uid });
    expect(ennemi.proprietaire).toBe(1);
    // À votre prochain tour, la protection a pris fin.
    e = passerJusqua(e, 'combat', 1);
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: g.uid, cible: { pion: c.uid } });
    expect(pion(e, c.uid)).toBeUndefined(); // 4 dégâts sur 4 PV
  });

  // ------------------------------------------------------------------ bâtiments

  it('filitus-soleil-des-cloitres : produit 1 / 2 / 3 faveurs Filitus ; actif, pose gratuitement un pion de votre main coûtant 4 faveurs ou moins', () => {
    let e = positionVide('jeu');
    const s = poserBatiment(e, 'filitus-soleil-des-cloitres', 0, 0, 3);
    expect(s.pv).toBe(15);
    const avant = e.joueurs[0].faveurs.filitus;
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'jeu', 0);
    expect(e.joueurs[0].faveurs.filitus).toBe(avant + 3);
    e = passerJusqua(e, 'actifs', 0);
    // Seul un pion trop cher en main : actif refusé.
    e.joueurs[0].main = [carte('cher', 'filitus-le-moissonneur-d-airain'), carte('sort', 'filitus-moisson')];
    erreur(e, { type: 'activer', joueur: 0, source: s.uid });
    e.joueurs[0].main.push(carte('ok', 'filitus-golem-de-pierre'), carte('ok2', 'filitus-colosse-aux-chaines')); // 3 et 4 faveurs
    const faveurs = { ...e.joueurs[0].faveurs };
    e = jouer(e, { type: 'activer', joueur: 0, source: s.uid });
    const cartes = e.decision!.options.map((o) => ('carte' in o ? o.carte.uid : null));
    expect(cartes.sort()).toEqual(['ok', 'ok2']);
    e = repondre(e, { carte: 'ok2' });
    e = repondre(e, { case: { x: 4, y: 1 } });
    const p = e.pions.find((q) => q.carte?.uid === 'ok2')!;
    expect(p).toMatchObject({ modele: 'filitus-colosse-aux-chaines', x: 4, y: 1, proprietaire: 0 });
    expect(e.joueurs[0].main.map((k) => k.uid)).toEqual(['cher', 'sort', 'ok']);
    expect(e.joueurs[0].faveurs).toEqual(faveurs);
    // Un seul actif par tour.
    erreur(e, { type: 'activer', joueur: 0, source: s.uid });
  });

  it('filitus-citadelle-de-filitus : produit 1 / 2 / 3 faveurs Filitus, Héra ou Khim Tay ; actif, Bouclier, Riposte ou Camouflage à tous vos pions', () => {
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
    e.joueurs[0].faveurs = { khim_tay: 3, hera: 2, filitus: 3, renanda: 0 };
    erreur(e, { type: 'activer', joueur: 0, source: cit.uid, capacite: 1 }); // Riposte : 3 faveurs Héra, il en manque une
    e.joueurs[0].faveurs.hera = 3;
    e = jouer(e, { type: 'activer', joueur: 0, source: cit.uid, capacite: 1 });
    expect(e.joueurs[0].faveurs).toEqual({ khim_tay: 3, hera: 0, filitus: 3, renanda: 0 });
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
    // Bouclier (3 faveurs Filitus) et Camouflage (3 faveurs Khim Tay).
    const filitus = e.joueurs[0].faveurs.filitus; // 3, plus la production du tour
    e = jouer(e, { type: 'activer', joueur: 0, source: cit.uid, capacite: 0 });
    expect(pion(e, a.uid)!.motsCles).toContain('Bouclier');
    expect(e.joueurs[0].faveurs.filitus).toBe(filitus - 3);
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'actifs', 0);
    e.joueurs[0].faveurs.khim_tay = 3;
    e = jouer(e, { type: 'activer', joueur: 0, source: cit.uid, capacite: 2 });
    expect(pion(e, b.uid)!.motsCles).toContain('Camouflage');
    expect(e.joueurs[0].faveurs.khim_tay).toBe(0);
  });
});
