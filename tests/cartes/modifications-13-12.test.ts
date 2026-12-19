// Cartes et Empereurs créés ou refaits par Julian dans l'atelier le 13/12/2026 : un test par carte nouvelle, et un
// par Empereur (les Empereurs sont des cartes : leurs capacités passent à leurs deux pions, voir tests/empereurs.test.ts).

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { capacitesDe, recalculer, tailleMainMaxDe } from '../../src/moteur/derive.ts';
import { appliquer, cartesAPiocher, casesDePose, ciblesPossibles, deplacementsPossibles, raisonNePeutPasAttaquer } from '../../src/moteur/partie.ts';
import { ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Etat, IdJoueur } from '../../src/moteur/types.ts';
import { sansFauxEmpereur } from '../../src/moteur/effets.ts';
import {
  appliquerEffets, choisir, decksDesTests, fixerStats, jouer, nouvellePartie, option, pion, poser, positionVide, TEMOIN,
} from '../aide.ts';

const refus = (e: Etat, a: Action) => expect(() => appliquer(e, a)).toThrow(ErreurRegle);
const activer = (e: Etat, source: string, capacite = 0): Etat => jouer(e, { type: 'activer', joueur: 0, source, capacite });

/** Pose un Empereur du joueur avec la carte Empereur donnée (et non les statistiques communes des tests). */
function empereur(e: Etat, j: IdJoueur, id: string, x: number, y: number, nature: 'vrai' | 'faux' = 'vrai') {
  e.options.empereur = null;
  e.construits.empereurs![j] = id;
  return poser(e, 'empereur', j, x, y, nature);
}

/** Pose un pion témoin du joueur 1 et le fait attaquer la cible (tour du joueur 1). */
function frapper(e: Etat, cible: string, x: number, y: number, atk = 2): Etat {
  const t = poser(e, TEMOIN, 1, x, y);
  fixerStats(e, t, { atk });
  e.joueurActif = 1;
  e.pionsDeplaces = [];
  return jouer(e, { type: 'attaquer', joueur: 1, pion: t.uid, cible: { pion: cible } });
}

/** Passe les tours (phases sans rien faire) jusqu'au début du prochain tour du joueur j, après sa pioche. */
function jusquAuTourDe(e: Etat, j: IdJoueur): Etat {
  const depart = e.tour;
  let f = e;
  for (let garde = 0; garde < 60 && !(f.tour > depart && f.joueurActif === j && f.phase !== 'pioche'); garde++) {
    const a = f.joueurActif;
    f = jouer(f, f.phase === 'pioche' && f.construits.piles[a].length ? { type: 'piocher', joueur: a } : { type: 'passer', joueur: a });
  }
  return f;
}

describe('Cartes nouvelles du 13/12/2026', () => {
  it('khim-tay-araignee-du-val-hemu (Araignée du Val\'Helm) : se déploie aussi à côté de vos Araignées', () => {
    const e = positionVide('jeu');
    const m = modele('khim-tay-araignee-du-val-hemu');
    expect(m).toMatchObject({ atk: 2, pv: 1 });
    poser(e, 'jeton-araignee', 0, 4, 4);
    poser(e, TEMOIN, 0, 1, 4); // pas une Araignée
    poser(e, 'jeton-araignee', 1, 6, 5); // Araignée adverse
    const cases = casesDePose(e, 0, m);
    for (const c of [{ x: 4, y: 5 }, { x: 4, y: 3 }, { x: 3, y: 4 }, { x: 5, y: 4 }]) expect(cases).toContainEqual(c);
    expect(cases).not.toContainEqual({ x: 1, y: 5 });
    expect(cases).not.toContainEqual({ x: 6, y: 4 });
    expect(cases).not.toContainEqual({ x: 5, y: 5 }); // diagonale : pas adjacente
    expect(cases).toContainEqual({ x: 0, y: 0 }); // sa zone de déploiement reste permise
    // Un Empereur de type Araignée (Dirakäs) compte aussi.
    const f = positionVide('jeu');
    empereur(f, 0, 'empereur-dirakas-reine-des-chuchotements-mere-des-araignees', 2, 3);
    expect(casesDePose(f, 0, m)).toContainEqual({ x: 2, y: 4 });
  });

  it('khim-tay-tireur-d-elite (Tireur d\'élite) : Rayon X, ses tirs traversent les pions', () => {
    const e = positionVide('combat');
    const tireur = poser(e, 'khim-tay-tireur-d-elite', 0, 3, 1);
    expect(tireur).toMatchObject({ atk: 2, pv: 1, motsCles: ['Rayon X'] });
    poser(e, TEMOIN, 1, 3, 3);
    const derriere = poser(e, TEMOIN, 1, 3, 6);
    expect(ciblesPossibles(e, tireur.uid).pions).toContain(derriere.uid);
  });

  it('hera-mage-de-sang-2 (Mage de sang) : actif, 1 dégât à un de vos pions, qui gagne +1 ATK', () => {
    let e = positionVide('actifs');
    const mage = poser(e, 'hera-mage-de-sang-2', 0, 3, 1);
    expect(mage).toMatchObject({ atk: 3, pv: 2 });
    const allie = poser(e, TEMOIN, 0, 5, 1);
    poser(e, TEMOIN, 1, 5, 5);
    e = activer(e, mage.uid);
    expect(e.decision!.options.every((o) => 'pion' in o && pion(e, o.pion)!.proprietaire === 0)).toBe(true);
    e = choisir(e, option(e, { pion: allie.uid }));
    expect(pion(e, allie.uid)).toMatchObject({ pv: 1, atk: 3 });
  });

  it('hera-vampire-des-beants (Vampire des Béants) : Double attaque, Hâte', () => {
    const e = positionVide('combat');
    const v = poser(e, 'hera-vampire-des-beants', 0, 3, 1);
    expect(v).toMatchObject({ atk: 2, pv: 1 });
    expect(v.motsCles).toEqual(expect.arrayContaining(['Double attaque', 'Hâte']));
    expect(v.motsCles).not.toContain('Rapide');
    expect(modele('hera-vampire-des-beants').coutFaveurs).toEqual({ hera: 1, renanda: 1 });
  });

  it('filitus-sorciere-cir-hoi (Sorcière Cir\'Hoi) : +1 ATK par jeton Arbre que vous contrôlez', () => {
    const e = positionVide('combat');
    const s = poser(e, 'filitus-sorciere-cir-hoi', 0, 3, 1);
    expect(s.atk).toBe(2);
    poser(e, 'jeton-arbre-gardien', 0, 0, 2);
    poser(e, 'jeton-arbre-gardien', 0, 1, 2);
    poser(e, 'jeton-arbre-gardien', 1, 0, 5); // Arbre adverse : ne compte pas
    expect(pion(e, s.uid)!.atk).toBe(4);
  });

  it('filitus-sorciere-du-dieu-sans-nom (Sorcière Yül) : 5 faveurs Khim Tay pour +5 ATK, ou 5 faveurs Filitus pour +5 PV (un des deux par tour)', () => {
    let e = positionVide('actifs');
    const y = poser(e, 'filitus-sorciere-du-dieu-sans-nom', 0, 3, 1);
    expect(y).toMatchObject({ atk: 1, pv: 1 });
    refus(e, { type: 'activer', joueur: 0, source: y.uid, capacite: 0 });
    e.joueurs[0].faveurs.khim_tay = 5;
    e.joueurs[0].faveurs.filitus = 5;
    const avant = structuredClone(e);
    e = activer(e, y.uid, 0);
    expect(pion(e, y.uid)).toMatchObject({ atk: 6, pv: 1 });
    expect(e.joueurs[0].faveurs.khim_tay).toBe(0);
    // Deux actifs sur un pion : un seul des deux par tour.
    refus(e, { type: 'activer', joueur: 0, source: y.uid, capacite: 1 });
    e = activer(avant, y.uid, 1);
    expect(pion(e, y.uid)).toMatchObject({ atk: 1, pv: 6 });
    expect(e.joueurs[0].faveurs.filitus).toBe(0);
  });

  it('renanda-assassin-hesh-lir (Assassin Hesh\'Lir) : se déploie aussi à côté de vos pions et Empereurs', () => {
    const e = positionVide('jeu');
    const m = modele('renanda-assassin-hesh-lir');
    expect(m).toMatchObject({ atk: 3, pv: 1 });
    poser(e, TEMOIN, 0, 4, 5);
    poser(e, 'empereur', 0, 0, 3, 'vrai');
    poser(e, TEMOIN, 1, 6, 4); // pion adverse : non
    const cases = casesDePose(e, 0, m);
    for (const c of [{ x: 4, y: 6 }, { x: 3, y: 5 }, { x: 5, y: 5 }, { x: 4, y: 4 }, { x: 0, y: 4 }, { x: 1, y: 3 }]) expect(cases).toContainEqual(c);
    expect(cases).not.toContainEqual({ x: 6, y: 5 });
  });

  it('renanda-tour-a-vapeur (Tour à vapeur) : Ancré ; après avoir attaqué, repousse ou attire sa cible de 1 case, au choix', () => {
    const depart = positionVide('combat');
    const tour = poser(depart, 'renanda-tour-a-vapeur', 0, 3, 2);
    expect(tour).toMatchObject({ atk: 1, pv: 5, motsCles: ['Ancré'] });
    expect(tour.types).toContain('Pion bâtiment');
    const cible = poser(depart, TEMOIN, 1, 3, 5);
    fixerStats(depart, cible, { pv: 9 });
    let e = jouer(depart, { type: 'attaquer', joueur: 0, pion: tour.uid, cible: { pion: cible.uid } });
    expect(e.decision!.options).toHaveLength(2);
    const loin = choisir(structuredClone(e), 0);
    expect(pion(loin, cible.uid)).toMatchObject({ x: 3, y: 6, pv: 8 });
    e = choisir(e, 1);
    expect(pion(e, cible.uid)).toMatchObject({ x: 3, y: 4, pv: 8 });
  });
});

describe('Empereurs du 13/12/2026', () => {
  it('empereur-deonna-l-equilibre-et-le-chaos (Deonna) : à la mort du Faux-Empereur, le vrai gagne +5 ATK, +5 PV, +1 déplacement et +1 portée', () => {
    let e = positionVide('combat');
    const vrai = empereur(e, 0, 'empereur-deonna-l-equilibre-et-le-chaos', 3, 1, 'vrai');
    const faux = poser(e, 'empereur', 0, 6, 1, 'faux');
    const soldat = poser(e, TEMOIN, 0, 0, 3);
    expect(vrai).toMatchObject({ atk: 3, pv: 5 });
    // La mort d'un pion allié ne fait rien.
    e = frapper(e, soldat.uid, 0, 4);
    expect(pion(e, vrai.uid)).toMatchObject({ atk: 3, pv: 5 });
    e = frapper(e, faux.uid, 6, 2, 5);
    expect(pion(e, faux.uid)).toBeUndefined();
    const v = pion(e, vrai.uid)!;
    expect(v).toMatchObject({ atk: 8, pv: 10 });
    expect(v.deplacement.cases).toBe(2);
    expect(v.portee.cases).toBe(2);
  });

  it('empereur-dirakas-reine-des-chuchotements-mere-des-araignees (Dirakäs) : Vol ; vos pions Araignée ont Rapide', () => {
    const e = positionVide('combat');
    const d = empereur(e, 0, 'empereur-dirakas-reine-des-chuchotements-mere-des-araignees', 3, 0);
    expect(d.motsCles).toContain('Vol');
    const a = poser(e, 'jeton-araignee', 0, 2, 2);
    const autre = poser(e, TEMOIN, 0, 4, 2);
    const adverse = poser(e, 'jeton-araignee', 1, 2, 5);
    expect(pion(e, a.uid)!.motsCles).toContain('Rapide');
    expect(pion(e, autre.uid)!.motsCles).not.toContain('Rapide');
    expect(pion(e, adverse.uid)!.motsCles).not.toContain('Rapide');
  });

  it('empereur-eraserias-createur-de-monde (Eraserias) : Ancré, immobile, n\'attaque pas ; au tour 15, se transforme en Eraserias - Destructeur de planète (16/12/2026)', () => {
    let e = positionVide('combat');
    const era = empereur(e, 0, 'empereur-eraserias-createur-de-monde', 3, 1, 'vrai');
    expect(era).toMatchObject({ atk: 0, pv: 10 });
    expect(era.motsCles).toContain('Ancré');
    expect(deplacementsPossibles(e, era.uid)).toEqual([]);
    expect(raisonNePeutPasAttaquer(e, pion(e, era.uid)!)).not.toBeNull();
    e = appliquerEffets(e, 0, [{ brique: 'modifier_stats', cible: 'soi', pv: 3 }], pion(e, era.uid)!).etat; // les PV gagnés sont gardés
    // Tour 14 à l'écran (27e tour de joueur) : rien.
    e.tour = 25;
    e = jusquAuTourDe(e, 0);
    expect(e.tour).toBe(27);
    expect(pion(e, era.uid)!.modele).toBe('empereur-eraserias-createur-de-monde');
    // Tour 15 : il se réveille.
    e = jusquAuTourDe(e, 0);
    expect(e.tour).toBe(29);
    const d = pion(e, era.uid)!;
    expect(d).toMatchObject({ modele: 'recompense-eraserias-destructeur-de-planete', empereur: 'vrai', pv: 13, atk: 10 });
    expect(d.motsCles).toEqual(expect.arrayContaining(['Vol', 'Explosif', 'Blindé']));
    expect(d.motsCles).not.toContain('Ancré');
    expect(d.types).toContain('Empereur');
    expect(d.deplacement.cases).toBe(4);
    const combat = { ...structuredClone(e), phase: 'combat' as const };
    expect(deplacementsPossibles(combat, d.uid).length).toBeGreaterThan(0);
    // ATK fixe (19/12/2026) : elle ne suit plus les PV.
    e = appliquerEffets(e, 0, [{ brique: 'modifier_stats', cible: 'soi', pv: 4 }], pion(e, era.uid)!).etat;
    expect(pion(e, era.uid)).toMatchObject({ pv: 17, atk: 10 });
    // Une seule fois : il ne se transforme plus.
    e = jusquAuTourDe(e, 0);
    expect(pion(e, era.uid)!.modele).toBe('recompense-eraserias-destructeur-de-planete');
  });

  it('empereur-eraserias-createur-de-monde (Eraserias) : pas de Faux-Empereur, son joueur ne place que le vrai ; l\'éliminer fait gagner', () => {
    const decks = decksDesTests();
    decks[0] = { ...decks[0], empereur: 'empereur-eraserias-createur-de-monde' };
    let e = nouvellePartie(1, { decksConstruits: decks, empereur: null });
    expect(sansFauxEmpereur(e, 0)).toBe(true);
    expect(sansFauxEmpereur(e, 1)).toBe(false);
    e = jouer(e, { type: 'placer_empereurs', joueur: 0, vrai: { x: 3, y: 0 } });
    expect(e.pions.filter((p) => p.proprietaire === 0 && p.empereur)).toEqual([expect.objectContaining({ x: 3, y: 0, empereur: 'vrai', pv: 10 })]);
    // L'adversaire, lui, doit placer ses deux Empereurs.
    refus(e, { type: 'placer_empereurs', joueur: 1, vrai: { x: 3, y: 7 } });
    e = jouer(e, { type: 'placer_empereurs', joueur: 1, vrai: { x: 3, y: 7 }, faux: { x: 4, y: 7 } });
    expect(e.pions.filter((p) => p.proprietaire === 1 && p.empereur)).toHaveLength(2);
    // La case d'un Faux-Empereur donnée pour Eraserias est ignorée.
    let f = nouvellePartie(1, { decksConstruits: decks, empereur: null });
    f = jouer(f, { type: 'placer_empereurs', joueur: 0, vrai: { x: 3, y: 0 }, faux: { x: 4, y: 0 } });
    expect(f.pions.filter((p) => p.proprietaire === 0 && p.empereur)).toHaveLength(1);
  });

  it('empereur-filitus-vie-eternelle (Filitus) : actif, se soigne de 1 PV (2 jusqu\'au 16/12/2026 au soir)', () => {
    let e = positionVide('actifs');
    const f = empereur(e, 0, 'empereur-filitus-vie-eternelle', 3, 1);
    expect(f).toMatchObject({ atk: 1, pv: 8 });
    pion(e, f.uid)!.pv = 2;
    e = activer(e, f.uid);
    expect(pion(e, f.uid)!.pv).toBe(3);
  });

  it('empereur-hastur-la-perpetuation-l-extinction (Hastur) : Rapide ; infecte les cases où il entre ; Corrompu, il n\'en souffre pas', () => {
    let e = positionVide('combat');
    const h = empereur(e, 0, 'empereur-hastur-la-perpetuation-l-extinction', 3, 1);
    expect(h).toMatchObject({ atk: 2, pv: 5 });
    expect(h.motsCles).toContain('Rapide');
    // Correction de Julian du 13/12/2026 : Hastur est Corrompu.
    expect(h.types).toContain('Corrompu');
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: h.uid, vers: { x: 4, y: 2 } });
    expect(e.casesInfectees).toContainEqual({ x: 4, y: 2 });
    expect(e.casesInfectees).not.toContainEqual({ x: 3, y: 1 });
    // Il entre sur une case déjà infectée sans perdre de PV.
    let f = positionVide('combat');
    const g = empereur(f, 0, 'empereur-hastur-la-perpetuation-l-extinction', 3, 1);
    f.casesInfectees.push({ x: 3, y: 2 });
    f = jouer(f, { type: 'deplacer', joueur: 0, pion: g.uid, vers: { x: 3, y: 2 } });
    expect(pion(f, g.uid)!.pv).toBe(5);
  });

  it('empereur-hera (Héra) : chaque fois qu\'elle subit des dégâts, piochez 1 carte (une par coup, pas par point de dégât : Julian, 15/12/2026)', () => {
    let e = positionVide('combat');
    const h = empereur(e, 0, 'empereur-hera', 3, 3);
    expect(h).toMatchObject({ atk: 1, pv: 8 });
    expect(h.types).toContain('Corrompu');
    const main = e.joueurs[0].main.length;
    e = frapper(e, h.uid, 3, 4, 3);
    if (e.decision) e = choisir(e, 0, 0, 0);
    expect(pion(e, h.uid)!.pv).toBe(5);
    expect(e.joueurs[0].main).toHaveLength(main + 1);
  });

  it('empereur-khim-tay (Khim Tay) : Voyance ; si votre deck est vide, a +5 ATK et +5 déplacement (16/12/2026 au soir)', () => {
    const e = positionVide('actifs');
    const k = empereur(e, 0, 'empereur-khim-tay', 3, 1);
    expect(k).toMatchObject({ atk: 1, pv: 6 });
    expect(k.motsCles).toContain('Voyance');
    expect(k.portee).toMatchObject({ cases: 3 });
    expect(k.deplacement).toMatchObject({ cases: 1 });
    expect(cartesAPiocher(e, 0)).toBe(2);
    // Deck vide : +5 ATK et +5 déplacement, tant qu'il est vide.
    const pile = e.construits.piles[0];
    e.construits.piles[0] = [];
    recalculer(e);
    expect(pion(e, k.uid)).toMatchObject({ atk: 6 });
    expect(pion(e, k.uid)!.deplacement.cases).toBe(6);
    // Le deck adverse vide ne compte pas.
    const f = positionVide('actifs');
    const k2 = empereur(f, 0, 'empereur-khim-tay', 3, 1);
    f.construits.piles[1] = [];
    recalculer(f);
    expect(pion(f, k2.uid)).toMatchObject({ atk: 1 });
    e.construits.piles[0] = pile;
    recalculer(e);
    expect(pion(e, k.uid)).toMatchObject({ atk: 1 });
    // Il subit de nouveau la fatigue (« sans fatigue » retiré par Julian).
    expect(capacitesDe(e, pion(e, k.uid)!).some((c) => c.effets.some((b) => b.brique === 'sans_fatigue'))).toBe(false);
  });

  it('empereur-mazmur-la-paix-et-la-guerre (Mazmur) : actif, 1 faveur Filitus (2 au choix jusqu\'au 16/12/2026)', () => {
    let e = positionVide('actifs');
    const m = empereur(e, 0, 'empereur-mazmur-la-paix-et-la-guerre', 3, 1);
    const avant = { ...e.joueurs[0].faveurs };
    e = activer(e, m.uid);
    expect(e.decision).toBeNull();
    expect(e.joueurs[0].faveurs).toEqual({ ...avant, filitus: avant.filitus + 1 });
  });

  it('empereur-naas-gardienne-de-la-lune (Naäs) : 1 / 3, Tireur d\'élite (portée 4-6 H V D), Rayon X, Camouflage ; plus de Voyance ni de main sans limite (16/12/2026)', () => {
    const e = positionVide('combat');
    const n = empereur(e, 0, 'empereur-naas-gardienne-de-la-lune', 3, 1);
    expect(n).toMatchObject({ atk: 1, pv: 3 });
    expect(n.motsCles).toEqual(expect.arrayContaining(['Rayon X', 'Camouflage']));
    expect(n.motsCles).not.toContain('Voyance');
    expect(cartesAPiocher(e, 0)).toBe(1);
    expect(tailleMainMaxDe(e, 0)).toBe(e.options.tailleMainMax);
    const pres = poser(e, TEMOIN, 1, 3, 4); // à 3 cases : trop près
    const loin = poser(e, TEMOIN, 1, 7, 5); // en diagonale, à 4 cases
    const derriere = poser(e, TEMOIN, 1, 3, 6); // à 5 cases, derrière l'autre : Rayon X
    const cibles = ciblesPossibles(e, n.uid).pions;
    expect(cibles).not.toContain(pres.uid);
    expect(cibles).toEqual(expect.arrayContaining([loin.uid, derriere.uid]));
  });

  it('empereur-renanda-reine-des-profondeurs (Renanda) : Ancré ; après avoir attaqué, repousse ou attire sa cible de 1 case', () => {
    let e = positionVide('combat');
    const r = empereur(e, 0, 'empereur-renanda-reine-des-profondeurs', 3, 1);
    expect(r).toMatchObject({ atk: 1, pv: 8 });
    expect(r.motsCles).toContain('Ancré');
    expect(r.portee.cases).toBe(4);
    const cible = poser(e, TEMOIN, 1, 3, 4);
    fixerStats(e, cible, { pv: 5 });
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: r.uid, cible: { pion: cible.uid } });
    e = choisir(e, 1);
    expect(pion(e, cible.uid)).toMatchObject({ x: 3, y: 3, pv: 4 });
  });

  it('empereur-saalafaiil-la-chance-et-le-controle (Saälafaiïl) : actif, échange sa place avec un de vos pions ou Empereurs', () => {
    let e = positionVide('actifs');
    const s = empereur(e, 0, 'empereur-saalafaiil-la-chance-et-le-controle', 3, 1);
    expect(s).toMatchObject({ atk: 1, pv: 5 });
    expect(s.deplacement.cases).toBe(2);
    const allie = poser(e, TEMOIN, 0, 6, 3);
    poser(e, TEMOIN, 1, 5, 5);
    e = activer(e, s.uid);
    if (e.decision) e = choisir(e, option(e, { pion: allie.uid }));
    expect(pion(e, s.uid)).toMatchObject({ x: 6, y: 3 });
    expect(pion(e, allie.uid)).toMatchObject({ x: 3, y: 1 });
  });

  it('empereur-zemo-le-silence-ou-la-musique (Zemo) : 3 ATK, 3 PV, Rapide, Vol, Bouclier', () => {
    const e = positionVide('combat');
    const z = empereur(e, 0, 'empereur-zemo-le-silence-ou-la-musique', 3, 1);
    expect(z).toMatchObject({ atk: 3, pv: 3 });
    expect(z.motsCles).toEqual(expect.arrayContaining(['Rapide', 'Vol', 'Bouclier']));
    expect(z.deplacement.cases).toBe(4);
  });
});
