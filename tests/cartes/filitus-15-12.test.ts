// Cartes de Filitus créées ou refaites par Julian dans l'atelier le 15/12/2026, et le jeton Tombe : un test par carte,
// qui joue l'effet traduit dans data/effets/ (filitus.json, jetons.json).

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { pionEn } from '../../src/moteur/geometrie.ts';
import { appliquer, ciblesPossibles, deplacementsPossibles, joueurAttendu, raisonNePeutPasActiver } from '../../src/moteur/partie.ts';
import { ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Carte, Etat, IdJoueur } from '../../src/moteur/types.ts';
import { TEMOIN, donnerCarte, jouer, option, pion, poser, poserBatiment, positionVide } from '../aide.ts';

const erreur = (etat: Etat, action: Action) => expect(() => appliquer(etat, action)).toThrow(ErreurRegle);

/** Répond au choix en attente s'il y en a un (une option unique est choisie automatiquement par le moteur). */
function repondre(e: Etat, quoi: Parameters<typeof option>[1]): Etat {
  if (!e.decision) return e;
  return jouer(e, { type: 'choisir', joueur: e.decision.joueur, option: option(e, quoi) });
}

/** Fait avancer la partie jusqu'à la phase et au joueur voulus ; s'arrête sur un choix si `arretChoix`. */
function passerJusqua(e: Etat, phase: Etat['phase'], joueur: IdJoueur, arretChoix = false): Etat {
  for (let garde = 0; garde < 40 && !(e.phase === phase && e.joueurActif === joueur); garde++) {
    const j = joueurAttendu(e);
    if (e.decision) {
      if (arretChoix) return e;
      throw new Error(`Choix inattendu : ${e.decision.consigne}`);
    }
    if (e.phase === 'pioche') {
      if (!e.pioche) e = jouer(e, { type: 'piocher', joueur: j });
      else e = jouer(e, { type: 'garder_carte', joueur: j, index: 0 });
    } else if (e.phase === 'production') {
      const p = e.productionEnAttente[0];
      e = jouer(e, { type: 'choisir_production', joueur: j, batiment: p.batiment, deck: p.decks[0] });
    } else e = jouer(e, { type: 'passer', joueur: j });
  }
  if (!(arretChoix && e.decision)) {
    expect(e.phase).toBe(phase);
    expect(e.joueurActif).toBe(joueur);
  }
  return e;
}

const carte = (uid: string, id: string): Carte => ({ uid, modele: id });
const ARBRE = 'jeton-arbre-gardien';
const DRYADE = 'jeton-dryade';
const TOMBE = 'jeton-tombe';
const jetons = (e: Etat, id: string, j: IdJoueur) => e.pions.filter((p) => p.modele === id && p.proprietaire === j);
const fleurie = (e: Etat, x: number, y: number) => (e.casesFleuries ?? []).some((c) => c.x === x && c.y === y);

describe('Filitus : cartes du 15/12/2026', () => {
  it('filitus-golem-de-pierre-2 (Golem de pierre) : 5 ATK, 5 PV, Blindé', () => {
    expect(modele('filitus-golem-de-pierre-2')).toMatchObject({ atk: 5, pv: 5, coutFaveurs: { filitus: 5 }, capacites: [] });
    let e = positionVide('combat');
    const g = poser(e, 'filitus-golem-de-pierre-2', 1, 3, 4);
    expect(g.motsCles).toEqual(['Blindé']);
    const t = poser(e, TEMOIN, 0, 3, 3);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: t.uid, cible: { pion: g.uid } });
    expect(pion(e, g.uid)!.pv).toBe(4); // 2 − 1
  });

  it('filitus-puits-benit (Temple des Dix) : produit 1 / 2 / 3 faveurs Filitus ; actif, gagnez 1 faveur Filitus', () => {
    let e = positionVide('jeu');
    const t = poserBatiment(e, 'filitus-puits-benit', 0, 0, 2);
    const avant = e.joueurs[0].faveurs.filitus;
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'actifs', 0);
    expect(e.joueurs[0].faveurs.filitus).toBe(avant + 2);
    const { hera, khim_tay: kt, renanda } = e.joueurs[0].faveurs;
    e = jouer(e, { type: 'activer', joueur: 0, source: t.uid });
    expect(e.decision).toBeNull(); // sans coût et sans choix
    expect(e.joueurs[0].faveurs).toEqual({ filitus: avant + 3, hera, khim_tay: kt, renanda });
    expect(raisonNePeutPasActiver(e, t.uid)).not.toBeNull();
  });

  it('filitus-cernutolt (Ernutholt - Marin du Sinathesïa) : actif, sacrifiez un de vos jetons Arbre pour piocher 2 cartes', () => {
    let e = positionVide('actifs');
    const c = poser(e, 'filitus-cernutolt', 0, 3, 2);
    expect(c).toMatchObject({ atk: 2, pv: 4, nom: 'Ernutholt - Marin du Sinathesïa' });
    // Un Arbre adverse ne se sacrifie pas : l'actif est refusé.
    poser(e, ARBRE, 1, 3, 3);
    erreur(e, { type: 'activer', joueur: 0, source: c.uid });
    // 21/12/2026 : n'importe lequel de vos jetons Arbre, même loin de lui.
    const arbre = poser(e, ARBRE, 0, 7, 0);
    const autre = poser(e, TEMOIN, 0, 3, 1); // pion allié adjacent, mais pas un Arbre
    const taille = e.joueurs[0].main.length;
    const dessus = e.construits.piles[0].slice(0, 2);
    e = jouer(e, { type: 'activer', joueur: 0, source: c.uid });
    expect(e.decision).toBeNull(); // un seul Arbre allié
    expect(pion(e, arbre.uid)).toBeUndefined();
    expect(pion(e, autre.uid)).toBeDefined();
    expect(e.joueurs[0].main).toHaveLength(taille + 2);
    expect(e.joueurs[0].main.slice(-2)).toEqual(dessus);
  });

  it("filitus-ifloris-reine-des-fleurs (Iflöris - Reine des fleurs) : Vol, Bouclier ; les cases où elle entre deviennent fleuries", () => {
    let e = positionVide('combat');
    const f = poser(e, 'filitus-ifloris-reine-des-fleurs', 0, 0, 0);
    expect(f).toMatchObject({ atk: 3, pv: 3 });
    expect(f.motsCles).toEqual(expect.arrayContaining(['Vol', 'Bouclier']));
    expect(fleurie(e, 0, 0)).toBe(false); // posée : elle n'est pas « entrée » sur sa case
    poser(e, TEMOIN, 1, 0, 2); // Vol : elle passe par-dessus
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: f.uid, vers: { x: 0, y: 4 } });
    expect(pion(e, f.uid)).toMatchObject({ x: 0, y: 4 });
    // Chaque case traversée puis la case d'arrivée (règle « par case traversée »), sauf celle du pion survolé.
    for (const y of [1, 3, 4]) expect(fleurie(e, 0, y)).toBe(true);
    expect(fleurie(e, 0, 0)).toBe(false);
    // Un pion blessé qui entre ensuite sur une case fleurie se soigne de 1 PV.
    const blesse = poser(e, TEMOIN, 0, 1, 1);
    pion(e, blesse.uid)!.pv = 1;
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: blesse.uid, vers: { x: 1, y: 3 } });
    expect(pion(e, blesse.uid)!.pv).toBe(1); // (1, 2) et (1, 3) ne sont pas fleuries
    let g = positionVide('combat');
    const b2 = poser(g, TEMOIN, 0, 1, 1);
    pion(g, b2.uid)!.pv = 1;
    g.casesFleuries = [{ x: 1, y: 2 }];
    g = jouer(g, { type: 'deplacer', joueur: 0, pion: b2.uid, vers: { x: 1, y: 2 } });
    expect(pion(g, b2.uid)!.pv).toBe(2);
  });

  it("filitus-valee-des-pardonnees (Valée des pardonnées) : produit 1 / 2 / 3 faveurs Filitus ; actif, fleurissez 1 case", () => {
    let e = positionVide('jeu');
    const v = poserBatiment(e, 'filitus-valee-des-pardonnees', 0, 0, 1);
    expect(v.pv).toBe(5);
    const avant = e.joueurs[0].faveurs.filitus;
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'actifs', 0);
    expect(e.joueurs[0].faveurs.filitus).toBe(avant + 1);
    const allie = poser(e, TEMOIN, 0, 3, 3);
    const adverse = poser(e, TEMOIN, 1, 5, 5);
    pion(e, allie.uid)!.pv = 1;
    pion(e, adverse.uid)!.pv = 1;
    e = jouer(e, { type: 'activer', joueur: 0, source: v.uid });
    // N'importe quelle case du plateau, occupée ou non.
    expect(e.decision!.options).toHaveLength(64);
    e = repondre(e, { case: { x: 3, y: 3 } });
    expect(fleurie(e, 3, 3)).toBe(true);
    expect(pion(e, allie.uid)!.pv).toBe(1); // fleurir sa case ne le soigne pas aussitôt
    // Au début de son tour, un pion sur une case fleurie se soigne de 1 PV ; une case déjà fleurie n'est plus proposée.
    e = passerJusqua(e, 'actifs', 1);
    expect(pion(e, allie.uid)!.pv).toBe(1);
    e = passerJusqua(e, 'actifs', 0);
    expect(pion(e, allie.uid)!.pv).toBe(2);
    e = jouer(e, { type: 'activer', joueur: 0, source: v.uid });
    expect(e.decision!.options).toHaveLength(63);
    e = repondre(e, { case: { x: 5, y: 5 } });
    // Une case fleurie soigne aussi les pions adverses, au début de leur tour.
    e = passerJusqua(e, 'actifs', 1);
    expect(pion(e, adverse.uid)!.pv).toBe(2);
  });

  it("filitus-l-ensorceleuse (L'ensorceleuse) : actif, invoquez 1 jeton Arbre ; actif, sacrifiez un jeton Arbre (21/12/2026 : n'importe lequel) pour invoquer 1 jeton Dryade sur sa case", () => {
    let e = positionVide('actifs');
    const s = poser(e, 'filitus-l-ensorceleuse', 0, 3, 2);
    expect(s).toMatchObject({ atk: 4, pv: 4 });
    // Premier actif (16/12/2026) : un jeton Arbre, posé comme un pion bâtiment.
    const avant = positionVide('actifs');
    const s0 = poser(avant, 'filitus-l-ensorceleuse', 0, 3, 2);
    let f = jouer(avant, { type: 'activer', joueur: 0, source: s0.uid, capacite: 0 });
    if (f.decision) f = repondre(f, { case: { x: 6, y: 3 } });
    expect(jetons(f, ARBRE, 0)).toHaveLength(1);
    erreur(e, { type: 'activer', joueur: 0, source: s.uid, capacite: 1 }); // aucun Arbre
    const a1 = poser(e, ARBRE, 0, 3, 3);
    const a2 = poser(e, ARBRE, 0, 2, 2);
    const a3 = poser(e, ARBRE, 0, 7, 0); // loin : il compte aussi (21/12/2026)
    poser(e, ARBRE, 1, 5, 6); // adverse : non
    e = jouer(e, { type: 'activer', joueur: 0, source: s.uid, capacite: 1 });
    expect(e.decision!.options.map((o) => ('pion' in o ? o.pion : null)).sort()).toEqual([a1.uid, a2.uid, a3.uid].sort());
    e = repondre(e, { pion: a1.uid });
    expect(e.decision).toBeNull();
    expect(pion(e, a1.uid)).toBeUndefined();
    expect(pionEn(e, 3, 3)).toMatchObject({ modele: DRYADE, proprietaire: 0, atk: 2, pv: 5, carte: null });
    expect(jetons(e, ARBRE, 0)).toHaveLength(2);
  });

  it('filitus-marche-de-la-foret (Marche de la forêt) : vos jetons Arbre deviennent des jetons Dryade ; vos Dryades gagnent Rapide', () => {
    let e = positionVide('jeu');
    const a1 = poser(e, ARBRE, 0, 2, 3);
    const a2 = poser(e, ARBRE, 0, 5, 1);
    pion(e, a2.uid)!.pv = 2; // blessé : la Dryade est neuve
    const d = poser(e, DRYADE, 0, 0, 0);
    const adverse = poser(e, ARBRE, 1, 4, 6);
    const autre = poser(e, TEMOIN, 0, 7, 0);
    const uid = donnerCarte(e, 0, 'filitus-marche-de-la-foret');
    // Julian, 15/12/2026 : des faveurs Filitus (et non des PO) ; 9 depuis le 21/12/2026.
    expect(modele('filitus-marche-de-la-foret')).toMatchObject({ coutDollars: 0, coutFaveurs: { filitus: 9 } });
    e.joueurs[0].faveurs.filitus = 9;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(e.decision).toBeNull();
    expect(e.joueurs[0].faveurs.filitus).toBe(0);
    for (const [p, x, y] of [[a1, 2, 3], [a2, 5, 1]] as const) {
      expect(pion(e, p.uid)).toMatchObject({ modele: DRYADE, x, y, atk: 2, pv: 5, pvMax: 5 });
      expect(pion(e, p.uid)!.motsCles).toContain('Rapide');
      expect(pion(e, p.uid)!.motsCles).not.toContain('Ancré');
    }
    expect(pion(e, d.uid)!.motsCles).toContain('Rapide');
    expect(pion(e, adverse.uid)).toMatchObject({ modele: ARBRE });
    expect(pion(e, autre.uid)!.motsCles).not.toContain('Rapide');
    expect(jetons(e, ARBRE, 0)).toHaveLength(0);
    // Transformés, pas éliminés : rien au cimetière, et Rapide : déplacée sans compter dans les 3 déplacements.
    expect(e.joueurs[0].cimetiere.map((c) => c.uid)).toEqual([uid]);
    e.phase = 'combat';
    expect(deplacementsPossibles(e, a1.uid)).toContainEqual({ x: 2, y: 4 });
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: a1.uid, vers: { x: 2, y: 4 } });
    expect(e.pionsDeplaces).not.toContain(a1.uid);
  });

  it("filitus-pousse-du-premiere-arbre (Pousse de Golem) : tant que vous avez un autre pion d'au moins 5 ATK et 5 PV, ce pion a +5 ATK et +5 PV", () => {
    let e = positionVide('combat');
    const p = poser(e, 'filitus-pousse-du-premiere-arbre', 0, 0, 0);
    expect(pion(e, p.uid)).toMatchObject({ atk: 1, pv: 1, pvMax: 1 });
    // Un pion adverse, un Empereur ou un pion trop faible ne comptent pas.
    poser(e, 'filitus-golem-de-pierre-2', 1, 3, 6);
    const emp = poser(e, 'empereur', 0, 4, 0, 'vrai');
    pion(e, emp.uid)!.base.atk = 6;
    const presque = poser(e, 'filitus-golem-de-pierre', 0, 6, 0); // 2 ATK, 6 PV
    expect(pion(jouer(e, { type: 'passer', joueur: 0 }), p.uid)).toMatchObject({ atk: 1, pvMax: 1 });
    // Une autre Pousse non plus.
    poser(e, 'filitus-pousse-du-premiere-arbre', 0, 1, 0);
    expect(pion(jouer(e, { type: 'passer', joueur: 0 }), p.uid)).toMatchObject({ atk: 1, pvMax: 1 });
    // Un Golem de pierre (5 / 5) suffit.
    const golem = poser(e, 'filitus-golem-de-pierre-2', 0, 3, 3);
    expect(pion(e, p.uid)).toMatchObject({ atk: 6, pv: 6, pvMax: 6 });
    // Le Golem blessé (4 PV) ne suffit plus : le bonus disparaît.
    const t = poser(e, TEMOIN, 1, 3, 4);
    e.joueurActif = 1;
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: t.uid, cible: { pion: golem.uid } });
    expect(pion(e, golem.uid)!.pv).toBe(4);
    expect(pion(e, p.uid)).toMatchObject({ atk: 1, pvMax: 1 });
    expect(pion(e, presque.uid)).toBeDefined();
  });

  it("hera-ossuaire-d-hera (Plaine de la Victoire, Filitus) : produit 1 / 2 / 3 faveurs Filitus ; actif, payez 5 faveurs Filitus pour poser gratuitement le premier pion de votre deck", () => {
    expect(modele('hera-ossuaire-d-hera')).toMatchObject({ deck: 'filitus', coutDollars: 4, coutFaveurs: { filitus: 1 } });
    let e = positionVide('jeu');
    const b = poserBatiment(e, 'hera-ossuaire-d-hera', 0, 0, 2);
    const avant = e.joueurs[0].faveurs.filitus;
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'actifs', 0);
    expect(e.joueurs[0].faveurs.filitus).toBe(avant + 2);
    e.construits.piles[0] = [carte('s1', 'filitus-moisson'), carte('p1', 'filitus-golem-de-pierre-2'), carte('p2', 'filitus-chevalier')];
    e.joueurs[0].faveurs.filitus = 4;
    erreur(e, { type: 'activer', joueur: 0, source: b.uid });
    e.joueurs[0].faveurs.filitus = 5;
    e = jouer(e, { type: 'activer', joueur: 0, source: b.uid });
    expect(e.decision!.options.every((o) => 'case' in o && o.case.y <= 1)).toBe(true);
    e = repondre(e, { case: { x: 4, y: 1 } });
    expect(pionEn(e, 4, 1)).toMatchObject({ modele: 'filitus-golem-de-pierre-2', proprietaire: 0, carte: { uid: 'p1' } });
    expect(e.joueurs[0].faveurs.filitus).toBe(0);
    expect(e.construits.piles[0].map((c) => c.uid)).toEqual(['s1', 'p2']);
  });

  it("jeton-tombe (Tombe), avec Funérailles : au début du prochain tour de son joueur, la Tombe est éliminée et un pion Khim Tay aléatoire du cimetière arrive gratuitement sur sa case (16/12/2026)", () => {
    let e = positionVide('jeu');
    e.joueurs[0].cimetiere = [carte('s1', 'filitus-moisson'), carte('m1', 'khim-tay-mage-de-la-mort'), carte('m2', 'khim-tay-chevalier'), carte('f1', 'filitus-chevalier')];
    const uid = donnerCarte(e, 0, 'filitus-resurrection'); // Funérailles
    e.joueurs[0].faveurs.khim_tay = 4;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    e = repondre(e, { case: { x: 2, y: 1 } });
    e = repondre(e, { case: { x: 6, y: 0 } });
    expect(jetons(e, TOMBE, 0)).toHaveLength(2);
    const tombe = pionEn(e, 2, 1)!;
    expect(tombe).toMatchObject({ modele: TOMBE, atk: 0, pv: 1 });
    expect(deplacementsPossibles(e, tombe.uid)).toEqual([]);
    expect(ciblesPossibles(e, tombe.uid).pions).toEqual([]);
    // Rien au début du tour adverse.
    e = passerJusqua(e, 'jeu', 1);
    expect(jetons(e, TOMBE, 0)).toHaveLength(2);
    // Début du prochain tour du joueur : chaque Tombe tire un pion Khim Tay de son cimetière (ni un sort, ni un pion
    // d'une autre divinité), sans choix.
    e = passerJusqua(e, 'jeu', 0);
    expect(jetons(e, TOMBE, 0)).toHaveLength(0);
    const arrives = e.pions.filter((p) => p.proprietaire === 0).map((p) => `${p.modele}@${p.x},${p.y}`).sort();
    expect(arrives).toHaveLength(2);
    expect(arrives.every((a) => a.endsWith('@2,1') || a.endsWith('@6,0'))).toBe(true);
    expect(e.pions.find((p) => p.carte?.uid === 'm1')).toMatchObject({ modele: 'khim-tay-mage-de-la-mort' });
    expect(e.pions.find((p) => p.carte?.uid === 'm2')).toMatchObject({ modele: 'khim-tay-chevalier' });
    expect(e.joueurs[0].cimetiere.map((c) => c.uid)).toEqual(['s1', 'f1', uid]);
    expect(e.joueurs[0].faveurs.khim_tay).toBe(0); // gratuit
    // Cimetière sans pion : la Tombe disparaît sans rien invoquer.
    let f = positionVide('jeu');
    f.joueurs[0].cimetiere = [carte('s2', 'filitus-moisson')];
    const u2 = donnerCarte(f, 0, 'filitus-resurrection');
    f.joueurs[0].faveurs.khim_tay = 4;
    f = jouer(f, { type: 'jouer_carte', joueur: 0, carte: u2 });
    f = repondre(f, { case: { x: 2, y: 1 } });
    f = repondre(f, { case: { x: 6, y: 0 } });
    f = passerJusqua(passerJusqua(f, 'jeu', 1), 'jeu', 0);
    expect(f.pions.filter((p) => p.proprietaire === 0)).toHaveLength(0);
  });
});
