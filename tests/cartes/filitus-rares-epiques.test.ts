// Un test par carte rare ou épique du deck Filitus : chaque effet (texte de la carte, traduit dans
// data/effets/filitus.json) produit bien ce qu'il dit dans le moteur.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { pionEn } from '../../src/moteur/geometrie.ts';
import { recalculer } from '../../src/moteur/derive.ts';
import {
  appliquer, casesDePose, coutCarte, deplacementsPossibles, joueurAttendu,
} from '../../src/moteur/partie.ts';
import { ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Carte, Etat, IdJoueur } from '../../src/moteur/types.ts';
import { TEMOIN, appliquerEffets, donnerCarte, fixerStats, jouer, jouerAvec, option, pion, poser, poserBatiment, positionVide } from '../aide.ts';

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
      if (!e.pioche) e = jouer(e, { type: 'piocher', joueur: j });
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

const carte = (uid: string, id: string): Carte => ({ uid, modele: id });
const ARBRE = 'jeton-arbre-gardien';
const MILICIEN = 'jeton-milicien';
const DRYADE = 'jeton-dryade';
const TOMBE = 'jeton-tombe';
const jetons = (e: Etat, id: string, j: IdJoueur) => e.pions.filter((p) => p.modele === id && p.proprietaire === j);
const stats = (e: Etat, uid: string) => { const p = pion(e, uid)!; return [p.base.atk, p.base.pvMax]; };

describe('Cartes rares de Filitus', () => {
  // ------------------------------------------------------------------ pions

  it('filitus-muraille (Muraille) : occupe 4 cases en largeur, Ancré, Blindé, immobile ; vos pions peuvent la traverser', () => {
    let e = positionVide('jeu');
    const uid = donnerCarte(e, 0, 'filitus-muraille');
    e.joueurs[0].faveurs.filitus = 5;
    erreur(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 5, y: 0 } }); // déborderait du plateau
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 4, y: 0 } });
    const m = e.pions.find((p) => p.modele === 'filitus-muraille')!;
    expect(m).toMatchObject({ largeur: 4, atk: 0, pv: 10 });
    expect(m.motsCles).toEqual(expect.arrayContaining(['Ancré', 'Blindé']));
    for (let x = 4; x < 8; x++) expect(pionEn(e, x, 0)?.uid).toBe(m.uid);
    expect(pionEn(e, 3, 0)).toBeUndefined();
    expect(e.joueurs[0].faveurs.filitus).toBe(0);
    // Immobile, et Blindé contre une attaque sur n'importe laquelle de ses cases.
    e.phase = 'combat';
    expect(deplacementsPossibles(e, m.uid)).toEqual([]);
    const archer = poser(e, 'filitus-archer', 1, 7, 4); // vise la colonne H, 4e case de la Muraille
    e.joueurActif = 1;
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: archer.uid, cible: { pion: m.uid } });
    expect(pion(e, m.uid)!.pv).toBe(9);
    // Vos pions la traversent (16/12/2026), pas ceux de l'adversaire.
    const t = positionVide('combat');
    poser(t, 'filitus-muraille', 0, 2, 3); // de (2,3) à (5,3)
    const allie = poser(t, TEMOIN, 0, 3, 2);
    expect(deplacementsPossibles(t, allie.uid)).toContainEqual({ x: 3, y: 4 });
    const ennemi = poser(t, TEMOIN, 1, 4, 4);
    t.joueurActif = 1;
    expect(deplacementsPossibles(t, ennemi.uid)).not.toContainEqual({ x: 4, y: 2 });
  });

  it('filitus-titan-d-airain (Moxya des larmes) : vos jetons Arbre ont +1 PV, vos jetons Dryade +1 ATK', () => {
    let e = positionVide('actifs');
    const arbre = poser(e, ARBRE, 0, 0, 2);
    const dryade = poser(e, DRYADE, 0, 1, 2);
    const adverse = poser(e, ARBRE, 1, 0, 6);
    const chevalier = poser(e, 'filitus-chevalier', 0, 1, 0);
    expect(pion(e, arbre.uid)).toMatchObject({ pv: 4, pvMax: 4 });
    expect(pion(e, dryade.uid)).toMatchObject({ atk: 2, pv: 4 });
    const m = poser(e, 'filitus-titan-d-airain', 0, 3, 1);
    expect(m).toMatchObject({ atk: 2, pv: 2 });
    expect(modele('filitus-titan-d-airain').capacites.some((c) => c.declencheur === 'actif')).toBe(false);
    // Passif : seulement vos jetons.
    expect(pion(e, arbre.uid)).toMatchObject({ atk: 0, pv: 5, pvMax: 5 });
    expect(pion(e, dryade.uid)).toMatchObject({ atk: 3, pv: 4, pvMax: 4 });
    expect(pion(e, adverse.uid)).toMatchObject({ pv: 4, pvMax: 4 });
    expect(pion(e, chevalier.uid)).toMatchObject({ atk: 2, pvMax: 4 });
    // Moxya éliminée : le bonus disparaît.
    e.pions = e.pions.filter((p) => p.uid !== m.uid);
    e = jouer(e, { type: 'passer', joueur: 0 });
    expect(pion(e, arbre.uid)).toMatchObject({ pv: 4, pvMax: 4 });
    expect(pion(e, dryade.uid)!.atk).toBe(2);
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
    const dessus = e.construits.piles[0][0]!;
    e = jouer(e, { type: 'activer', joueur: 0, source: g1.uid });
    expect(pion(e, g1.uid)!.pv).toBe(4);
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

  it('filitus-percepteur-de-la-dime (Erik De Fontaine) : les cartes de votre adversaire coûtent 1 faveur de plus (16/12/2026)', () => {
    let e = positionVide('jeu');
    const erik = poser(e, 'filitus-percepteur-de-la-dime', 1, 3, 6);
    expect(erik).toMatchObject({ atk: 2, pv: 2 });
    const chevalier = carte('x1', 'filitus-chevalier');
    expect(coutCarte(e, 0, chevalier)).toEqual({ dollars: 0, faveurs: { filitus: 2 } });
    // Une carte payée seulement en PO ne coûte rien de plus (interprétation à confirmer).
    expect(coutCarte(e, 0, carte('x2', 'filitus-forge-sacree'))).toEqual({ dollars: 1, faveurs: {} });
    // Hybride : sur la première divinité de son coût.
    expect(coutCarte(e, 0, carte('x3', 'filitus-percepteur-de-la-dime'))).toEqual({ dollars: 0, faveurs: { filitus: 2, khim_tay: 1 } });
    // Les cartes de son propriétaire ne changent pas.
    expect(coutCarte(e, 1, chevalier)).toEqual({ dollars: 0, faveurs: { filitus: 1 } });
    // Sans la faveur de plus, la carte ne se joue pas.
    const uid = donnerCarte(e, 0, 'filitus-chevalier');
    e.joueurs[0].faveurs.filitus = 1;
    erreur(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 0, y: 0 } });
    e.joueurs[0].faveurs.filitus = 2;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 0, y: 0 } });
    expect(e.joueurs[0].faveurs.filitus).toBe(0);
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
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: sort0 }); // Trésor : 4 PO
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

  it('filitus-resurrection (Funérailles, Khim Tay) : invoquez 2 jetons Tombe (pions bâtiments, 16/12/2026)', () => {
    let e = positionVide('jeu');
    const uid = donnerCarte(e, 0, 'filitus-resurrection');
    expect(modele('filitus-resurrection')).toMatchObject({ deck: 'khim_tay', coutFaveurs: { khim_tay: 4 } });
    e.joueurs[0].faveurs.khim_tay = 4;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(e.decision!.options.every((o) => 'case' in o && o.case.y <= 3)).toBe(true); // 4 premières rangées
    expect(e.decision!.options.some((o) => 'case' in o && o.case.y === 3)).toBe(true);
    e = repondre(e, { case: { x: 2, y: 3 } });
    e = repondre(e, { case: { x: 5, y: 0 } });
    expect(e.decision).toBeNull();
    expect(jetons(e, TOMBE, 0).map((p) => `${p.x},${p.y}`).sort()).toEqual(['2,3', '5,0']);
    expect(pionEn(e, 2, 3)).toMatchObject({ modele: TOMBE, atk: 0, pv: 1, carte: null });
    expect(e.joueurs[0].faveurs.khim_tay).toBe(0);
  });

  it('filitus-egide (Enraciné) : Rare, 6 faveurs Filitus ; tous vos pions gagnent Magnétique (16/12/2026)', () => {
    expect(modele('filitus-egide')).toMatchObject({ nom: 'Enraciné', rarete: 'Rare', coutFaveurs: { filitus: 6 } });
    let e = positionVide('jeu');
    const a = poser(e, 'filitus-chevalier', 0, 3, 3);
    const b = poser(e, 'filitus-archer', 0, 6, 2);
    const emp = poser(e, 'empereur', 0, 0, 0, 'vrai');
    const ennemi = poser(e, TEMOIN, 1, 3, 4); // adjacent au Chevalier
    const libre = poser(e, TEMOIN, 1, 1, 6);
    const uid = donnerCarte(e, 0, 'filitus-egide');
    e.joueurs[0].faveurs.filitus = 6;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(e.joueurs[0].faveurs.filitus).toBe(0);
    expect(pion(e, a.uid)!.motsCles).toContain('Magnétique');
    expect(pion(e, b.uid)!.motsCles).toContain('Magnétique');
    expect(pion(e, emp.uid)!.motsCles).not.toContain('Magnétique'); // « pions » : sans les Empereurs
    expect(pion(e, ennemi.uid)!.motsCles).not.toContain('Magnétique');
    // Le pion adverse collé au Chevalier ne peut plus se déplacer ; l'autre, si.
    e = passerJusqua(e, 'combat', 1);
    erreur(e, { type: 'deplacer', joueur: 1, pion: ennemi.uid, vers: { x: 3, y: 5 } });
    e = jouer(e, { type: 'deplacer', joueur: 1, pion: libre.uid, vers: { x: 1, y: 5 } });
    expect(pion(e, libre.uid)).toMatchObject({ x: 1, y: 5 });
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
    expect(arbre).toMatchObject({ x: 2, y: 3, proprietaire: 0, atk: 0, pv: 4, carte: null });
    expect(e.joueurs[0].faveurs.filitus).toBe(0);
  });

  it('filitus-maison-des-batisseurs (Belleville, universelle depuis le 16/12/2026) : produit 1 / 2 / 3 PO ; actif, payez 2 PO pour piocher le premier bâtiment de votre deck', () => {
    let e = positionVide('jeu');
    expect(modele('filitus-maison-des-batisseurs')).toMatchObject({ deck: 'universelles', coutDollars: 3, coutFaveurs: {} });
    const m = poserBatiment(e, 'filitus-maison-des-batisseurs', 0, 0, 3);
    const sans = positionVide('jeu');
    const avantSans = sans.joueurs[0].dollars;
    const dollarsSans = passerJusqua(passerJusqua(sans, 'jeu', 1), 'jeu', 0).joueurs[0].dollars - avantSans;
    const avant = e.joueurs[0].dollars;
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'jeu', 0);
    expect(e.joueurs[0].dollars - avant).toBe(dollarsSans + 3);
    e = passerJusqua(e, 'actifs', 0);
    e.construits.piles[0] = [carte('f1', 'filitus-chevalier'), carte('f2', 'filitus-hospice-de-filitus'), carte('f3', 'filitus-jardin-du-cloitre')];
    e.joueurs[0].dollars = 1;
    erreur(e, { type: 'activer', joueur: 0, source: m.uid });
    e.joueurs[0].dollars = 3;
    const faveurs = { ...e.joueurs[0].faveurs };
    e = jouer(e, { type: 'activer', joueur: 0, source: m.uid });
    expect(e.joueurs[0].dollars).toBe(1);
    expect(e.joueurs[0].faveurs).toEqual(faveurs);
    expect(e.joueurs[0].main.at(-1)).toEqual(carte('f2', 'filitus-hospice-de-filitus'));
    expect(e.construits.piles[0].map((c) => c.uid)).toEqual(['f1', 'f3']);
  });

  it('filitus-archives-du-cloitre (Mer des Hommes) : produit 1 / 2 / 3 faveurs Filitus et autant de faveurs Khim Tay ; vos pions ont +1 PV', () => {
    let e = positionVide('jeu');
    poserBatiment(e, 'filitus-archives-du-cloitre', 0, 0, 2);
    const c = poser(e, 'filitus-chevalier', 0, 3, 3); // 4 PV
    const emp = poser(e, 'empereur', 0, 4, 0, 'vrai');
    const ennemi = poser(e, 'filitus-chevalier', 1, 3, 6);
    // Aura : vos pions (pas vos Empereurs, pas les pions adverses).
    expect(pion(e, c.uid)).toMatchObject({ pv: 5, pvMax: 5 });
    expect(pion(e, emp.uid)!.pvMax).toBe(5);
    expect(pion(e, ennemi.uid)!.pvMax).toBe(4);
    // Production : les deux divinités, sans choix.
    const { filitus, khim_tay: kt } = e.joueurs[0].faveurs;
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'jeu', 0);
    expect(e.joueurs[0].faveurs.filitus).toBe(filitus + 2);
    expect(e.joueurs[0].faveurs.khim_tay).toBe(kt + 2);
  });

  it('filitus-sanatorium-des-fievres (SangRoyal, Héra) : produit 1 / 2 / 3 faveurs Filitus et autant de faveurs Héra ; actif, sacrifiez un pion allié pour soigner vos autres pions de 2 PV', () => {
    let e = positionVide('jeu');
    const s = poserBatiment(e, 'filitus-sanatorium-des-fievres', 0, 0, 1);
    const { filitus, hera } = e.joueurs[0].faveurs;
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'jeu', 0);
    expect(e.joueurs[0].faveurs.filitus).toBe(filitus + 1);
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
    const g2 = poser(e, 'universelles-mercenaire', 1, 2, 3); // 4 ATK, 3 PV, sans effet
    // Première attaque : annulée par le Bouclier, mais la Riposte frappe (6 − 1 du Blindé).
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: g1.uid, cible: { pion: m.uid } });
    expect(pion(e, m.uid)!.pv).toBe(6);
    expect(pion(e, m.uid)!.motsCles).not.toContain('Bouclier');
    expect(pion(e, g1.uid)!.pv).toBe(1);
    // Deuxième attaque : Blindé, 4 − 1 = 3 ; la Riposte (6) élimine l'attaquant.
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: g2.uid, cible: { pion: m.uid } });
    expect(pion(e, m.uid)!.pv).toBe(3);
    expect(pion(e, g2.uid)).toBeUndefined();
    // Actif : le Bouclier revient.
    e = passerJusqua(e, 'actifs', 0);
    e = jouer(e, { type: 'activer', joueur: 0, source: m.uid });
    expect(pion(e, m.uid)!.motsCles).toContain('Bouclier');
  });

  it("filitus-compagnon-d-airain (Colette du bois) : +1 ATK et +1 PV chaque fois qu'un autre pion allié est soigné ; actif, transfère ses bonus à un pion allié adjacent", () => {
    let e = positionVide('actifs');
    const col = poser(e, 'filitus-compagnon-d-airain', 0, 3, 1);
    expect(col).toMatchObject({ atk: 1, pv: 1 });
    const voisin = poser(e, 'filitus-chevalier', 0, 3, 0);
    const paladin = poser(e, 'filitus-golem-de-pierre', 0, 6, 3); // actif : se soigne de 2 PV
    const emp = poser(e, 'empereur', 0, 0, 0, 'vrai');
    const ennemi = poser(e, 'filitus-golem-de-pierre', 1, 3, 6);
    const soin = (etat: Etat, uid: string) => {
      const r = appliquerEffets(etat, 0, [{ brique: 'soigner', cible: { qui: 'choix', objet: 'pion_ou_empereur', camp: 'tous' }, valeur: 1 }]).etat;
      return repondre(r, { pion: uid });
    };
    // Sans bonus à transférer, l'actif est refusé.
    erreur(e, { type: 'activer', joueur: 0, source: col.uid });
    // Un autre pion allié se soigne (actif du Paladin) : +1 / +1.
    pion(e, paladin.uid)!.pv = 2;
    e = jouer(e, { type: 'activer', joueur: 0, source: paladin.uid });
    expect(pion(e, paladin.uid)!.pv).toBe(4);
    expect(pion(e, col.uid)).toMatchObject({ atk: 2, pv: 2, pvMax: 2 });
    // Un soin par un sort ou un effet compte aussi.
    pion(e, voisin.uid)!.pv = 1;
    e = soin(e, voisin.uid);
    expect(stats(e, col.uid)).toEqual([3, 3]);
    // Un soin qui ne rend aucun PV ne compte pas (pion déjà au maximum).
    e = soin(e, paladin.uid);
    expect(pion(e, paladin.uid)!.pv).toBe(5);
    expect(stats(e, col.uid)).toEqual([4, 4]);
    e = soin(e, paladin.uid);
    expect(pion(e, paladin.uid)!.pv).toBe(6);
    expect(stats(e, col.uid)).toEqual([5, 5]);
    e = soin(e, paladin.uid); // déjà à 6 / 6
    expect(stats(e, col.uid)).toEqual([5, 5]);
    // Ni un Empereur, ni un pion adverse, ni elle-même.
    pion(e, emp.uid)!.pv = 1;
    e = soin(e, emp.uid);
    expect(pion(e, emp.uid)!.pv).toBe(2);
    pion(e, ennemi.uid)!.pv = 1;
    e = soin(e, ennemi.uid);
    pion(e, col.uid)!.pv = 1;
    e = soin(e, col.uid);
    expect(stats(e, col.uid)).toEqual([5, 5]);
    // Actif : tout ce qu'elle a au-delà de sa carte (1 / 1) passe au pion allié adjacent choisi.
    e = jouer(e, { type: 'activer', joueur: 0, source: col.uid });
    expect(e.decision).toBeNull(); // un seul pion allié adjacent (l'Empereur n'est pas un pion)
    expect(stats(e, voisin.uid)).toEqual([2 + 4, 4 + 4]);
    expect(stats(e, col.uid)).toEqual([1, 1]);
  });

  it("filitus-l-elue (Hyndarr - Reine des montagnes) : 16 ATK, 16 PV, Ancré ; à sa mort, invoque 1 jeton Colosse sur la zone de déploiement", () => {
    let e = positionVide('combat');
    const l = poser(e, 'filitus-l-elue', 0, 3, 3);
    expect(l).toMatchObject({ atk: 16, pv: 16 });
    expect(l.motsCles).toEqual(['Ancré']);
    // Il se déplace (1 H V) et attaque (1 H V) comme un pion ordinaire.
    expect(deplacementsPossibles(e, l.uid)).toEqual(expect.arrayContaining([{ x: 3, y: 4 }, { x: 2, y: 3 }]));
    const cible = poser(e, 'filitus-golem-de-pierre', 1, 3, 4);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: l.uid, cible: { pion: cible.uid } });
    expect(pion(e, cible.uid)).toBeUndefined();
    // Ancré : un effet adverse ne le déplace pas.
    const r = appliquerEffets(e, 1, [{ brique: 'repousser', cible: { qui: 'tous', objet: 'pion', camp: 'adverse' }, cases: 2, direction: 'vers_son_camp' }]);
    expect(pion(r.etat, l.uid)).toMatchObject({ x: 3, y: 3 });
    // À sa mort : un jeton Colosse (8 ATK, 8 PV, Ancré) sur une case libre de sa zone de déploiement, au choix.
    let f = positionVide('combat');
    const h = poser(f, 'filitus-l-elue', 1, 3, 3);
    pion(f, h.uid)!.pv = 1;
    const tueur = poser(f, TEMOIN, 0, 3, 2);
    f = jouer(f, { type: 'attaquer', joueur: 0, pion: tueur.uid, cible: { pion: h.uid } });
    expect(pion(f, h.uid)).toBeUndefined();
    if (f.decision) {
      expect(f.decision.options.every((o) => 'case' in o && o.case.y >= 6)).toBe(true);
      f = repondre(f, { case: { x: 4, y: 7 } });
    }
    const colosse = f.pions.find((p) => p.modele === 'jeton-colosse')!;
    expect(colosse).toMatchObject({ proprietaire: 1, atk: 8, pv: 8, carte: null });
    expect(colosse.y).toBeGreaterThanOrEqual(6);
    expect(colosse.motsCles).toContain('Ancré');
  });

  it('filitus-hal-go-le-batisseur (Mélène - Mère des Natures) : vos jetons Arbre et Dryade ont +3 ATK et Riposte ; actif, invoque deux jetons Arbre', () => {
    let e = positionVide('actifs');
    const m = poser(e, 'filitus-hal-go-le-batisseur', 0, 3, 1);
    expect(m).toMatchObject({ atk: 2, pv: 8 });
    // Actif : deux Arbres, chacun sur une case libre des 4 premières rangées (réponse de Julian).
    e = jouer(e, { type: 'activer', joueur: 0, source: m.uid });
    expect(e.decision!.options.every((o) => 'case' in o && o.case.y <= 3)).toBe(true);
    e = repondre(e, { case: { x: 2, y: 3 } });
    e = repondre(e, { case: { x: 4, y: 3 } });
    expect(e.decision).toBeNull();
    const arbres = jetons(e, ARBRE, 0);
    expect(arbres.map((p) => `${p.x},${p.y}`).sort()).toEqual(['2,3', '4,3']);
    // Aura : +3 ATK et Riposte à vos Arbres et à vos Dryades, pas à ceux de l'adversaire.
    expect(arbres.every((p) => p.atk === 3 && p.motsCles.includes('Riposte'))).toBe(true);
    const dryade = poser(e, DRYADE, 0, 6, 2);
    expect(pion(e, dryade.uid)).toMatchObject({ atk: 2 + 3 });
    expect(pion(e, dryade.uid)!.motsCles).toContain('Riposte');
    const arbreAdverse = poser(e, ARBRE, 1, 7, 6);
    expect(pion(e, arbreAdverse.uid)).toMatchObject({ atk: 0 });
    expect(pion(e, arbreAdverse.uid)!.motsCles).not.toContain('Riposte');
    const autre = poser(e, TEMOIN, 0, 0, 1);
    expect(pion(e, autre.uid)!.motsCles).not.toContain('Riposte');
    // Un pion qui attaque un de vos Arbres subit sa Riposte (3 dégâts).
    e = passerJusqua(e, 'combat', 1);
    const assaillant = poser(e, 'filitus-golem-de-pierre', 1, 2, 4);
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: assaillant.uid, cible: { pion: arbres[0].uid } });
    expect(pion(e, assaillant.uid)!.pv).toBe(4); // 6 PV, 3 dégâts − 1 (Blindé)
    // Mélène morte : les jetons perdent le bonus.
    e.pions = e.pions.filter((p) => p.uid !== m.uid);
    const r = appliquerEffets(e, 0, []);
    expect(jetons(r.etat, ARBRE, 0).every((p) => p.atk === 0 && !p.motsCles.includes('Riposte'))).toBe(true);
    expect(pion(r.etat, dryade.uid)!.atk).toBe(2);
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
    expect(pion(e, solide.uid)!.pv).toBe(3); // 4 dégâts − 1 (Blindé)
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

  it("filitus-couronne-d-airain (L'épée Vie, 17/12/2026) : votre Empereur gagne +3 ATK, +6 PV et +1 déplacement", () => {
    let e = positionVide('jeu');
    const vrai = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const faux = poser(e, 'empereur', 0, 4, 0, 'faux');
    const adverse = poser(e, 'empereur', 1, 3, 7, 'vrai');
    poser(e, 'filitus-chevalier', 0, 5, 1);
    const avant = vrai.deplacement.cases;
    const uid = donnerCarte(e, 0, 'filitus-couronne-d-airain');
    e.joueurs[0].faveurs.filitus = 6;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    // « Votre Empereur » : l'un des deux, au choix (bluff possible).
    expect(e.decision?.options).toEqual([{ pion: vrai.uid }, { pion: faux.uid }]);
    e = repondre(e, { pion: faux.uid });
    expect(pion(e, faux.uid)).toMatchObject({ atk: 4, pv: 11, pvMax: 11 });
    expect(pion(e, faux.uid)!.deplacement.cases).toBe(avant + 1);
    expect(pion(e, faux.uid)!.types).not.toContain('Dieu'); // il ne devient plus Dieu
    expect(pion(e, vrai.uid)).toMatchObject({ atk: 1, pv: 5 });
    expect(pion(e, vrai.uid)!.deplacement.cases).toBe(avant);
    expect(pion(e, adverse.uid)!.deplacement.cases).toBe(avant);
    expect(e.joueurs[0].faveurs.filitus).toBe(0);
    // Le bonus est permanent.
    e.phase = 'combat';
    recalculer(e);
    expect(pion(e, faux.uid)!.deplacement.cases).toBe(avant + 1);
  });

  it("filitus-perfection (Œil de Filitus) : 15 faveurs Filitus (16/12/2026) ; double l'ATK et les PV d'un de vos pions", () => {
    expect(modele('filitus-perfection').coutFaveurs).toEqual({ filitus: 15 });
    let e = positionVide('jeu');
    const c = poser(e, 'filitus-chevalier', 0, 3, 1);
    const emp = poser(e, 'empereur', 0, 4, 0, 'vrai');
    const ennemi = poser(e, 'filitus-chevalier', 1, 3, 6);
    c.pv = 3; // blessé
    const uid = donnerCarte(e, 0, 'filitus-perfection');
    e.joueurs[0].faveurs.filitus = 15;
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
    const payer = (etat: Etat) => { etat.joueurs[0].faveurs = { khim_tay: 4, hera: 4, filitus: 4, renanda: 0 }; return donnerCarte(etat, 0, 'filitus-sanctuaire-inviolable'); };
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
    expect(nouveaux.find((p) => p.modele === ARBRE)).toMatchObject({ atk: 0, pv: 4, pvMax: 4, proprietaire: 0, carte: null });
    expect(nouveaux.find((p) => p.modele === MILICIEN)).toMatchObject({ atk: 4, pv: 3, pvMax: 3, proprietaire: 0, carte: null });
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

  it('filitus-citadelle-de-filitus (Agiastiada) : produit 1 / 2 / 3 faveurs Filitus, Héra et Khim Tay ; actif, Bouclier, Rapide ou Camouflage à tous vos pions pour 1 faveur', () => {
    let e = positionVide('jeu');
    const cit = poserBatiment(e, 'filitus-citadelle-de-filitus', 0, 0, 2);
    const production = { ...e.joueurs[0].faveurs };
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'jeu', 0);
    // Depuis le 16/12/2026, chacune des trois divinités (et non plus une au choix).
    for (const d of ['filitus', 'hera', 'khim_tay'] as const) expect(e.joueurs[0].faveurs[d]).toBe(production[d] + 2);
    expect(e.joueurs[0].faveurs.renanda).toBe(production.renanda);
    e = passerJusqua(e, 'actifs', 0);
    const a = poser(e, 'filitus-chevalier', 0, 3, 3);
    const b = poser(e, 'filitus-archer', 0, 5, 3);
    const emp = poser(e, 'empereur', 0, 4, 0, 'vrai');
    const ennemi = poser(e, 'filitus-chevalier', 1, 3, 6);
    e.joueurs[0].faveurs = { khim_tay: 1, hera: 0, filitus: 1, renanda: 0 };
    erreur(e, { type: 'activer', joueur: 0, source: cit.uid, capacite: 1 }); // Rapide : 1 faveur Héra, il n'y en a pas
    e.joueurs[0].faveurs.hera = 1;
    e = jouer(e, { type: 'activer', joueur: 0, source: cit.uid, capacite: 1 });
    expect(e.joueurs[0].faveurs).toEqual({ khim_tay: 1, hera: 0, filitus: 1, renanda: 0 });
    for (const p of [a, b]) expect(pion(e, p.uid)!.motsCles).toContain('Rapide');
    expect(pion(e, emp.uid)!.motsCles).not.toContain('Rapide');
    expect(pion(e, ennemi.uid)!.motsCles).not.toContain('Rapide');
    // Une seule des trois options par tour.
    erreur(e, { type: 'activer', joueur: 0, source: cit.uid, capacite: 0 });
    // Rapide dure pendant le tour adverse, puis prend fin au début de votre tour.
    e = passerJusqua(e, 'combat', 1);
    expect(pion(e, a.uid)!.motsCles).toContain('Rapide');
    e = passerJusqua(e, 'actifs', 0);
    expect(pion(e, a.uid)!.motsCles).not.toContain('Rapide');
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
