// Un test par carte commune du deck Khim Tay : chaque effet (data/effets/khim-tay.json) produit ce que dit la carte.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import {
  appliquer, ciblesPossibles, deplacementsPossibles, joueurAttendu, raisonNePeutPasActiver,
} from '../../src/moteur/partie.ts';
import { ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Deck, Etat, Evenement, IdJoueur, Phase } from '../../src/moteur/types.ts';
import { TEMOIN, appliquerEffets, choisir, donnerCarte, fixerStats, jouer, jouerAvec, option, pion, poser, poserBatiment, positionVide } from '../aide.ts';
import { vuePour } from '../../src/moteur/vue.ts';

const refus = (etat: Etat, action: Action) => expect(() => appliquer(etat, action)).toThrow(ErreurRegle);

/** Fait avancer la partie (pioche du premier deck, carte 0, passer) jusqu'à la phase et au joueur demandés. */
function passerJusqua(e: Etat, phase: Phase, joueur: IdJoueur): Etat {
  for (let garde = 0; garde < 40 && !(e.phase === phase && e.joueurActif === joueur); garde++) {
    if (e.decision) throw new Error(`Choix inattendu : ${e.decision.consigne}`);
    const j = joueurAttendu(e);
    if (e.phase === 'pioche') {
      e = jouer(e, e.pioche ? { type: 'garder_carte', joueur: j, index: 0 } : { type: 'piocher', joueur: j });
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

/** Mène la partie jusqu'au tour suivant du joueur 0, au même moment du tour (un tour complet de chaque joueur). */
const tourSuivant = (e: Etat, phase: Phase): Etat => passerJusqua(passerJusqua(e, 'pioche', 1), phase, 0);

/**
 * Production d'un bâtiment du joueur 0 : on mène la partie jusqu'à son prochain tour et on mesure ce que la phase
 * de production (après la pioche) lui rapporte.
 */
function production(e: Etat): { dollars: number; khim_tay: number; etat: Etat } {
  e = passerJusqua(e, 'pioche', 0);
  const avant = structuredClone(e.joueurs[0]);
  e = jouer(e, { type: 'piocher', joueur: 0 });
  if (e.pioche) e = jouer(e, { type: 'garder_carte', joueur: 0, index: 0 }); // Voyance
  expect(e.phase).toBe('jeu');
  return { dollars: e.joueurs[0].dollars - avant.dollars, khim_tay: e.joueurs[0].faveurs.khim_tay - avant.faveurs.khim_tay, etat: e };
}

/** Joue une carte de la main du joueur 0 (faveurs fournies) et renvoie l'état et les événements. */
function jouerCarte(e: Etat, id: string, extra: { case?: { x: number; y: number }; colonne?: number } = {}): { etat: Etat; evenements: Evenement[] } {
  const uid = donnerCarte(e, 0, id);
  for (const [d, n] of Object.entries(modele(id).coutFaveurs)) e.joueurs[0].faveurs[d as Deck] += Number(n);
  return jouerAvec(e, { type: 'jouer_carte', joueur: 0, carte: uid, ...extra });
}

const stats = (id: string) => { const m = modele(id); return { atk: m.atk, pv: m.pv, dep: m.deplacement, portee: m.portee }; };
const pionsVises = (e: Etat) => e.decision!.options.map((o) => ('pion' in o ? o.pion : null)).sort();

describe('Khim Tay : cartes communes', () => {
  it("khim-tay-chevalier (Chevaucheur d'araignée) : à sa mort, une Araignée apparaît sur sa case", () => {
    expect(stats('khim-tay-chevalier')).toMatchObject({ atk: 2, pv: 4 });
    const e = positionVide('combat');
    const chevaucheur = poser(e, 'khim-tay-chevalier', 1, 3, 4);
    chevaucheur.pv = 1;
    const attaquant = poser(e, 'jeton-araignee', 0, 3, 3);
    const r = jouer(e, { type: 'attaquer', joueur: 0, pion: attaquant.uid, cible: { pion: chevaucheur.uid } });
    expect(pion(r, chevaucheur.uid)).toBeUndefined();
    // Aucun choix : l'Araignée prend la case du Chevaucheur, pour son propriétaire.
    expect(r.decision).toBeNull();
    expect(r.pions.filter((p) => p.modele === 'jeton-araignee' && p.proprietaire === 1)).toEqual([expect.objectContaining({ x: 3, y: 4, atk: 2, pv: 1 })]);
  });

  it('khim-tay-guerrier (Soldat des cendres) : à sa mort dans votre moitié du plateau, sa case devient Ciel cendré pour vous', () => {
    expect(stats('khim-tay-guerrier')).toMatchObject({ atk: 4, pv: 3 });
    let e = positionVide('combat');
    const soldat = poser(e, 'khim-tay-guerrier', 0, 3, 3); // rangée 4 : votre moitié
    fixerStats(e, soldat, { pv: 1 });
    const tueur = poser(e, TEMOIN, 1, 3, 4);
    e.joueurActif = 1;
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: tueur.uid, cible: { pion: soldat.uid } });
    expect(pion(e, soldat.uid)).toBeUndefined();
    expect(e.decision).toBeNull();
    // Jusqu'à la fin de la partie : pas de tour de fin.
    expect(e.casesCendrees).toEqual([{ x: 3, y: 3, joueur: 0 }]);
    // Un de vos pions sur cette case est caché à l'adversaire, et ses sorts ne peuvent pas le viser.
    const cache = poser(e, TEMOIN, 0, 3, 3);
    const visible = poser(e, TEMOIN, 0, 6, 2);
    expect(vuePour(e, 1).pions.find((p) => p.uid === cache.uid)).toMatchObject({ cache: true, modele: '?', nom: 'Pion caché' });
    expect(vuePour(e, 0).pions.find((p) => p.uid === cache.uid)!.cache).toBeFalsy();
    const sort = appliquerEffets(e, 1, [{ brique: 'eliminer', cible: { qui: 'choix', objet: 'pion', camp: 'adverse' } }]).etat;
    expect(sort.decision).toBeNull(); // une seule cible possible : le pion visible
    expect(pion(sort, visible.uid)).toBeUndefined();
    expect(pion(sort, cache.uid)).toBeDefined();
    // Un pion adverse sur cette case n'est pas caché.
    const g = structuredClone(e);
    g.pions = g.pions.filter((p) => p.uid !== cache.uid);
    const intrus = poser(g, TEMOIN, 1, 3, 3);
    expect(vuePour(g, 0).pions.find((p) => p.uid === intrus.uid)!.cache).toBeFalsy();

    // Mort hors de votre moitié : rien.
    let f = positionVide('combat');
    const loin = poser(f, 'khim-tay-guerrier', 0, 3, 5);
    fixerStats(f, loin, { pv: 1 });
    const t2 = poser(f, TEMOIN, 1, 3, 6);
    f.joueurActif = 1;
    f = jouer(f, { type: 'attaquer', joueur: 1, pion: t2.uid, cible: { pion: loin.uid } });
    expect(pion(f, loin.uid)).toBeUndefined();
    expect(f.casesCendrees ?? []).toEqual([]);
  });

  it("khim-tay-archer (Archer du Val'Helm) : Rayon X, ses tirs traversent les pions interposés", () => {
    expect(stats('khim-tay-archer')).toMatchObject({ atk: 2, pv: 1 });
    const e = positionVide('combat');
    const archer = poser(e, 'khim-tay-archer', 0, 3, 1);
    expect(archer.motsCles).toContain('Rayon X');
    poser(e, 'khim-tay-guerrier', 0, 3, 2); // allié interposé
    const proche = poser(e, 'jeton-araignee', 1, 3, 3);
    const loin = poser(e, 'khim-tay-guerrier', 1, 3, 5);
    expect(ciblesPossibles(e, archer.uid).pions.sort()).toEqual([proche.uid, loin.uid].sort());
    // Portée 2-4 H V : un pion adjacent est trop proche.
    const f = positionVide('combat');
    const a2 = poser(f, 'khim-tay-archer', 0, 3, 1);
    poser(f, 'jeton-araignee', 1, 3, 2);
    expect(ciblesPossibles(f, a2.uid).pions).toEqual([]);
    const r = jouer(e, { type: 'attaquer', joueur: 0, pion: archer.uid, cible: { pion: loin.uid } });
    expect(pion(r, loin.uid)!.pv).toBe(1);
  });

  it("khim-tay-oracle-de-l-empire (Oracle de l'Empire) : Voyance à la pioche ; actif : défausser une carte pour en piocher une", () => {
    // Voyance : la carte de la pioche du tour se choisit parmi 2.
    let e = positionVide('pioche');
    poser(e, 'khim-tay-oracle-de-l-empire', 0, 5, 1);
    expect(jouer(e, { type: 'piocher', joueur: 0 }).pioche?.cartes).toHaveLength(2);

    // Actif.
    e = positionVide('actifs');
    const oracle = poser(e, 'khim-tay-oracle-de-l-empire', 0, 5, 1);
    e.joueurs[0].main = [];
    refus(e, { type: 'activer', joueur: 0, source: oracle.uid }); // rien à défausser
    const a = donnerCarte(e, 0, 'khim-tay-toile');
    donnerCarte(e, 0, 'khim-tay-oubli');
    const dessus = e.construits.piles[0][0]!;
    let r = jouer(e, { type: 'activer', joueur: 0, source: oracle.uid });
    r = choisir(r, option(r, { carte: a }));
    // Depuis le 16/12/2026, la Voyance ne joue qu'à la pioche du tour : la carte piochée par l'actif est celle du dessus.
    expect(r.joueurs[0].main.map((c) => c.modele)).toEqual(['khim-tay-oubli', dessus.modele]);
    expect(r.joueurs[0].main[1]).toEqual(dessus);
    expect(r.joueurs[0].cimetiere.map((c) => c.uid)).toContain(a);
    expect(r.construits.piles[0][0]).not.toEqual(dessus);
  });

  it('khim-tay-mur (Voile noire) : Ancré, occupe 2 cases ; vos pions tirent à travers, et leur attaque inflige alors +2 dégâts', () => {
    const e = positionVide('jeu');
    const { etat } = jouerCarte(e, 'khim-tay-mur', { case: { x: 2, y: 1 } });
    const mur = etat.pions.find((p) => p.modele === 'khim-tay-mur')!;
    expect(mur).toMatchObject({ largeur: 2, pv: 3, atk: 0 });
    expect(mur.motsCles).toEqual(['Ancré']);
    expect(mur.deplacement.cases).toBe(0);
    // Les 2 cases (2,1) et (3,1) sont occupées.
    const pose = donnerCarte(etat, 0, 'khim-tay-archer');
    etat.joueurs[0].faveurs.khim_tay += 1;
    for (const x of [2, 3]) refus(etat, { type: 'jouer_carte', joueur: 0, carte: pose, case: { x, y: 1 } });

    // Un Archer allié tire à travers la Voile : 2 + 2 dégâts ; la Voile n'est pas touchée.
    const f = positionVide('combat');
    const voile = poser(f, 'khim-tay-mur', 0, 2, 2); // (2,2) et (3,2)
    const archer = poser(f, 'universelles-archer', 0, 3, 0);
    const cible = poser(f, TEMOIN, 1, 3, 4);
    fixerStats(f, cible, { pv: 9 });
    expect(ciblesPossibles(f, archer.uid).pions).toEqual([cible.uid]);
    const r = jouer(f, { type: 'attaquer', joueur: 0, pion: archer.uid, cible: { pion: cible.uid } });
    expect(pion(r, cible.uid)!.pv).toBe(9 - 4);
    expect(pion(r, voile.uid)!.pv).toBe(3);
    // Sans la Voile entre eux : 2 dégâts.
    const g = positionVide('combat');
    poser(g, 'khim-tay-mur', 0, 5, 2);
    const a2 = poser(g, 'universelles-archer', 0, 3, 0);
    const c2 = poser(g, TEMOIN, 1, 3, 4);
    fixerStats(g, c2, { pv: 9 });
    expect(pion(jouer(g, { type: 'attaquer', joueur: 0, pion: a2.uid, cible: { pion: c2.uid } }), c2.uid)!.pv).toBe(7);
    // L'adversaire ne tire pas à travers : la Voile arrête sa ligne de tir.
    const h = positionVide('combat');
    const v3 = poser(h, 'khim-tay-mur', 0, 2, 2);
    const allieDerriere = poser(h, TEMOIN, 0, 3, 1);
    const archerAdverse = poser(h, 'universelles-archer', 1, 3, 4);
    h.joueurActif = 1;
    expect(ciblesPossibles(h, archerAdverse.uid).pions).toEqual([v3.uid]);
    expect(ciblesPossibles(h, archerAdverse.uid).pions).not.toContain(allieDerriere.uid);
  });

  it('khim-tay-tour (Tour des corbeaux) : Ancré, Rayon X, Double attaque, portée 2-8 dans les 8 directions', () => {
    expect(stats('khim-tay-tour')).toMatchObject({ atk: 1, pv: 5 });
    let e = positionVide('combat');
    const tour = poser(e, 'khim-tay-tour', 0, 3, 0);
    expect(tour.deplacement.cases).toBe(0);
    expect([...tour.motsCles].sort()).toEqual(['Ancré', 'Double attaque', 'Rayon X']);
    expect(modele('khim-tay-tour').capacites.some((c) => c.declencheur === 'actif')).toBe(false);
    const contact = structuredClone(e);
    poser(contact, 'jeton-araignee', 1, 4, 1); // en diagonale, à 1 case : trop proche
    expect(ciblesPossibles(contact, tour.uid).pions).toEqual([]);
    poser(e, 'khim-tay-guerrier', 0, 3, 1);
    const cible = poser(e, 'khim-tay-guerrier', 1, 3, 7); // portée 8, au travers d'un allié
    const diag = poser(e, 'jeton-araignee', 1, 6, 3); // diagonale
    expect(ciblesPossibles(e, tour.uid).pions.sort()).toEqual([cible.uid, diag.uid].sort());
    // Double attaque : deux tirs dans le même tour.
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: tour.uid, cible: { pion: cible.uid } });
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: tour.uid, cible: { pion: cible.uid } });
    expect(pion(e, cible.uid)!.pv).toBe(1);
    refus(e, { type: 'attaquer', joueur: 0, pion: tour.uid, cible: { pion: cible.uid } });
  });

  it('khim-tay-mage-de-la-mort (Mage de la Mort) : actif, invoque une Araignée sur votre zone de déploiement', () => {
    expect(stats('khim-tay-mage-de-la-mort')).toMatchObject({ atk: 1, pv: 3 });
    const e = positionVide('actifs');
    const mage = poser(e, 'khim-tay-mage-de-la-mort', 0, 3, 3);
    let r = jouer(e, { type: 'activer', joueur: 0, source: mage.uid });
    expect(r.decision?.joueur).toBe(0);
    expect(r.decision!.options).toHaveLength(16);
    expect(r.decision!.options.every((o) => 'case' in o && o.case.y <= 1)).toBe(true);
    r = choisir(r, option(r, { case: { x: 6, y: 1 } }));
    expect(r.pions.find((p) => p.modele === 'jeton-araignee')).toMatchObject({ proprietaire: 0, x: 6, y: 1 });
    expect(raisonNePeutPasActiver(r, mage.uid)).toMatch(/déjà utilisé/);
  });

  it('khim-tay-inquisiteur (Bourreau) : quand il élimine un pion ou un Empereur, un jeton Tombe arrive sur la case de sa victime', () => {
    expect(stats('khim-tay-inquisiteur')).toMatchObject({ atk: 4, pv: 2 });
    // Blesser sans éliminer : rien.
    const e = positionVide('combat');
    const bourreau = poser(e, 'khim-tay-inquisiteur', 0, 3, 3);
    const solide = poser(e, TEMOIN, 1, 0, 6); // case (0,6), en diagonale à 3 cases
    fixerStats(e, solide, { pv: 10 });
    let r = jouer(e, { type: 'attaquer', joueur: 0, pion: bourreau.uid, cible: { pion: solide.uid } });
    expect(pion(r, solide.uid)!.pv).toBe(6);
    expect(r.pions.filter((p) => p.modele === 'jeton-tombe')).toEqual([]);
    // Éliminer un pion : la Tombe, au joueur du Bourreau, prend la case de la victime (sans choix).
    let f = positionVide('combat');
    const b2 = poser(f, 'khim-tay-inquisiteur', 0, 3, 3);
    const faible = poser(f, 'jeton-araignee', 1, 5, 5);
    f = jouer(f, { type: 'attaquer', joueur: 0, pion: b2.uid, cible: { pion: faible.uid } });
    expect(pion(f, faible.uid)).toBeUndefined();
    expect(f.decision).toBeNull();
    expect(f.pions.filter((p) => p.modele === 'jeton-tombe')).toEqual([expect.objectContaining({ proprietaire: 0, x: 5, y: 5, atk: 0, pv: 1 })]);
    // Un Empereur aussi (ici le leurre).
    let g = positionVide('combat');
    const b3 = poser(g, 'khim-tay-inquisiteur', 0, 3, 3);
    const leurre = poser(g, 'empereur', 1, 5, 5, 'faux');
    leurre.pv = 3;
    g = jouer(g, { type: 'attaquer', joueur: 0, pion: b3.uid, cible: { pion: leurre.uid } });
    expect(pion(g, leurre.uid)).toBeUndefined();
    expect(g.pions.filter((p) => p.modele === 'jeton-tombe')).toEqual([expect.objectContaining({ proprietaire: 0, x: 5, y: 5 })]);
  });

  it('khim-tay-chroniqueur (Tueur à gage) : pioche une carte quand il élimine un pion ou un Empereur', () => {
    expect(stats('khim-tay-chroniqueur')).toMatchObject({ atk: 4, pv: 2 });
    const e = positionVide('combat');
    const tueur = poser(e, 'khim-tay-chroniqueur', 0, 3, 3);
    const cible = poser(e, 'jeton-araignee', 1, 1, 5);
    const main = e.joueurs[0].main.length;
    const dessus = e.construits.piles[0][0]!;
    let r = jouer(e, { type: 'attaquer', joueur: 0, pion: tueur.uid, cible: { pion: cible.uid } });
    expect(pion(r, cible.uid)).toBeUndefined();
    expect(r.joueurs[0].main).toHaveLength(main + 1);
    expect(r.joueurs[0].main.at(-1)).toEqual(dessus);
    // Un Empereur aussi (ici le leurre).
    const f = positionVide('combat');
    const t2 = poser(f, 'khim-tay-chroniqueur', 0, 3, 3);
    const leurre = poser(f, 'empereur', 1, 1, 5, 'faux');
    leurre.pv = 3;
    r = jouer(f, { type: 'attaquer', joueur: 0, pion: t2.uid, cible: { pion: leurre.uid } });
    expect(r.joueurs[0].main).toHaveLength(f.joueurs[0].main.length + 1);
  });

  it('khim-tay-geolier (Ancien Agan) : Magnétique, les pions adverses adjacents ne bougent pas ; plus de Riposte', () => {
    expect(stats('khim-tay-geolier')).toMatchObject({ atk: 1, pv: 8 });
    const e = positionVide('combat');
    const agan = poser(e, 'khim-tay-geolier', 1, 3, 4);
    expect(agan.motsCles).toEqual(['Magnétique']);
    const colle = poser(e, 'khim-tay-guerrier', 0, 3, 3);
    const libre = poser(e, 'khim-tay-guerrier', 0, 6, 3);
    const allie = poser(e, 'jeton-araignee', 1, 4, 4);
    expect(deplacementsPossibles(e, colle.uid)).toEqual([]);
    expect(deplacementsPossibles(e, libre.uid).length).toBeGreaterThan(0);
    // Ses alliés adjacents ne sont pas bloqués.
    expect(deplacementsPossibles({ ...e, joueurActif: 1 }, allie.uid).length).toBeGreaterThan(0);
    // Il ne riposte pas : l'attaquant ne subit rien.
    const r = jouer(e, { type: 'attaquer', joueur: 0, pion: colle.uid, cible: { pion: agan.uid } });
    expect(pion(r, agan.uid)!.pv).toBe(4);
    expect(pion(r, colle.uid)!.pv).toBe(3);
  });

  it('khim-tay-revelation (Révélation) : montre la main adverse au joueur', () => {
    const e = positionVide('jeu');
    const main = structuredClone(e.joueurs[1].main);
    expect(main.length).toBeGreaterThan(0);
    const { etat } = jouerCarte(e, 'khim-tay-revelation');
    expect(etat.decision).toMatchObject({ joueur: 0, cartes: main });
    const { etat: fin, evenements } = jouerAvec(etat, { type: 'choisir', joueur: 0, option: 0 });
    expect(evenements).toContainEqual({ type: 'main_regardee', joueur: 0, cible: 1 });
    expect(fin.decision).toBeNull();
    expect(fin.joueurs[1].main).toEqual(main);
  });

  it("khim-tay-oubli (Oubli) : l'adversaire défausse une carte tirée au hasard", () => {
    const e = positionVide('jeu');
    const main = structuredClone(e.joueurs[1].main);
    expect(main.length).toBeGreaterThan(1);
    const { etat } = jouerCarte(e, 'khim-tay-oubli');
    expect(etat.decision).toBeNull(); // personne ne choisit
    expect(etat.joueurs[1].main).toHaveLength(main.length - 1);
    const defaussee = etat.joueurs[1].cimetiere.at(-1)!;
    expect(main.map((c) => c.uid)).toContain(defaussee.uid);
    expect(etat.joueurs[1].main.map((c) => c.uid)).not.toContain(defaussee.uid);
    // Sans carte dans la main adverse, le sort est refusé.
    const vide = positionVide('jeu');
    vide.joueurs[1].main = [];
    const uid = donnerCarte(vide, 0, 'khim-tay-oubli');
    vide.joueurs[0].faveurs.khim_tay = 5;
    refus(vide, { type: 'jouer_carte', joueur: 0, carte: uid });
  });

  it('khim-tay-tribut (Don de portée) : +1 de portée à un pion ou Empereur allié, sans durée', () => {
    const e = positionVide('jeu');
    const guerrier = poser(e, 'khim-tay-guerrier', 0, 3, 3);
    const empereur = poser(e, 'empereur', 0, 4, 0, 'vrai');
    const adverse = poser(e, 'jeton-araignee', 1, 3, 5); // à 2 cases du Guerrier
    expect(ciblesPossibles({ ...e, phase: 'combat' }, guerrier.uid).pions).toEqual([]);
    let { etat } = jouerCarte(e, 'khim-tay-tribut');
    expect(pionsVises(etat)).toEqual([guerrier.uid, empereur.uid].sort());
    etat = choisir(etat, option(etat, { pion: guerrier.uid }));
    expect(pion(etat, guerrier.uid)!.portee.cases).toBe(guerrier.portee.cases + 1);
    expect(pion(etat, empereur.uid)!.portee.cases).toBe(empereur.portee.cases);
    etat = jouer(etat, { type: 'passer', joueur: 0 });
    expect(ciblesPossibles(etat, guerrier.uid).pions).toEqual([adverse.uid]);
    // Le bonus reste aux tours suivants.
    etat = tourSuivant(etat, 'combat');
    expect(pion(etat, guerrier.uid)!.portee.cases).toBe(guerrier.portee.cases + 1);
    // Sans pion ni Empereur allié : refusé.
    const vide = positionVide('jeu');
    poser(vide, 'jeton-araignee', 1, 3, 5);
    const uid = donnerCarte(vide, 0, 'khim-tay-tribut');
    vide.joueurs[0].faveurs.khim_tay = 5;
    refus(vide, { type: 'jouer_carte', joueur: 0, carte: uid });
  });

  it("khim-tay-exhumation (Terres des nuits Éternelles, ex-Nécromancie, 17/12/2026) : 2 faveurs Khim Tay, cendrez vos 5 premières rangées jusqu'au début de votre prochain tour", () => {
    expect(modele('khim-tay-exhumation')).toMatchObject({ categorie: 'Sort', coutFaveurs: { khim_tay: 2 } });
    let e = positionVide('jeu');
    const mien = poser(e, TEMOIN, 0, 2, 2);
    const avance = poser(e, TEMOIN, 0, 3, 4); // 5e rangée du joueur 0 : dans la moitié adverse, cendrée quand même
    const loin = poser(e, TEMOIN, 0, 3, 5); // 6e rangée : non
    // Une case que vous aviez cendrée pour toute la partie le reste ; une case cendrée par l'adversaire ne change pas.
    e.casesCendrees = [{ x: 0, y: 0, joueur: 0 }, { x: 7, y: 4, joueur: 1 }];
    const r = jouerCarte(e, 'khim-tay-exhumation');
    e = r.etat;
    expect(e.decision).toBeNull();
    expect(e.joueurs[0].faveurs.khim_tay).toBe(0);
    const miennes = e.casesCendrees!.filter((c) => c.joueur === 0);
    expect(miennes).toHaveLength(39); // 5 rangées de 8 cases, moins celle de l'adversaire (la case permanente comprise)
    expect(miennes.every((c) => c.y <= 4)).toBe(true);
    expect(miennes.find((c) => c.x === 0 && c.y === 0)!.jusqua).toBeUndefined();
    expect(miennes.filter((c) => c.jusqua === e.tour + 2)).toHaveLength(38);
    expect(e.casesCendrees).toContainEqual({ x: 7, y: 4, joueur: 1 });
    const vue1 = vuePour(e, 1);
    expect(vue1.pions.find((p) => p.uid === mien.uid)).toMatchObject({ cache: true, modele: '?' });
    expect(vue1.pions.find((p) => p.uid === avance.uid)).toMatchObject({ cache: true });
    expect(vue1.pions.find((p) => p.uid === loin.uid)!.cache).toBeFalsy();
    // Toujours cendrées pendant le tour adverse, dissipées au début du prochain tour du joueur 0 (sauf la case permanente).
    e = passerJusqua(e, 'jeu', 1);
    expect(e.casesCendrees!.filter((c) => c.joueur === 0)).toHaveLength(39);
    e = passerJusqua(e, 'jeu', 0);
    expect(e.casesCendrees).toEqual([{ x: 0, y: 0, joueur: 0 }, { x: 7, y: 4, joueur: 1 }]);
  });

  it('khim-tay-toile (Toile) : invoque 2 Araignées sur votre zone de déploiement', () => {
    const e = positionVide('jeu');
    let { etat } = jouerCarte(e, 'khim-tay-toile');
    etat = choisir(etat, option(etat, { case: { x: 1, y: 0 } }));
    expect(etat.decision!.options.some((o) => 'case' in o && o.case.x === 1 && o.case.y === 0)).toBe(false);
    etat = choisir(etat, option(etat, { case: { x: 5, y: 1 } }));
    const araignees = etat.pions.filter((p) => p.modele === 'jeton-araignee');
    expect(araignees.map((p) => [p.proprietaire, p.x, p.y])).toEqual([[0, 1, 0], [0, 5, 1]]);
  });

  it('khim-tay-silence (Privation) : le pion ciblé perd pour de bon ses passifs, ses actifs et ses mots-clés', () => {
    let e = positionVide('jeu');
    const agan = poser(e, 'khim-tay-geolier', 1, 3, 4);
    const guerrier = poser(e, 'khim-tay-guerrier', 0, 3, 3);
    let { etat } = jouerCarte(e, 'khim-tay-silence');
    expect(pionsVises(etat)).toEqual([agan.uid, guerrier.uid].sort()); // un pion de l'un ou l'autre camp
    etat = choisir(etat, option(etat, { pion: agan.uid }));
    expect(pion(etat, agan.uid)).toMatchObject({ silence: true, motsCles: [] });
    // Plus de Magnétique : le Guerrier adjacent peut bouger.
    e = jouer(etat, { type: 'passer', joueur: 0 });
    expect(deplacementsPossibles(e, guerrier.uid).length).toBeGreaterThan(0);
    // Aucune durée : toujours vrai aux tours suivants.
    e = tourSuivant(e, 'combat');
    expect(pion(e, agan.uid)).toMatchObject({ silence: true, motsCles: [] });
    expect(deplacementsPossibles(e, guerrier.uid).length).toBeGreaterThan(0);

    // Actif perdu.
    const f = positionVide('jeu');
    const mage = poser(f, 'khim-tay-mage-de-la-mort', 0, 3, 1);
    expect(raisonNePeutPasActiver({ ...f, phase: 'actifs' }, mage.uid)).toBeNull();
    const g = jouerCarte(f, 'khim-tay-silence').etat; // seul pion : visé d'office
    expect(pion(g, mage.uid)!.silence).toBe(true);
    expect(raisonNePeutPasActiver({ ...g, phase: 'actifs' }, mage.uid)).not.toBeNull();

    // Passif « à sa mort » perdu.
    const h = positionVide('jeu');
    const chevaucheur = poser(h, 'khim-tay-chevalier', 1, 3, 4);
    chevaucheur.pv = 1;
    const attaquant = poser(h, 'jeton-araignee', 0, 3, 3);
    let k = jouerCarte(h, 'khim-tay-silence').etat;
    k = choisir(k, option(k, { pion: chevaucheur.uid }));
    k = jouer(k, { type: 'passer', joueur: 0 }, { type: 'attaquer', joueur: 0, pion: attaquant.uid, cible: { pion: chevaucheur.uid } });
    expect(pion(k, chevaucheur.uid)).toBeUndefined();
    expect(k.decision).toBeNull();
    expect(k.pions.some((p) => p.modele === 'jeton-araignee' && p.proprietaire === 1)).toBe(false);
  });

  it('khim-tay-fil-du-destin (Tour de passe-passe) : échange la position de deux pions adverses, Empereurs exclus', () => {
    const e = positionVide('jeu');
    const a = poser(e, 'khim-tay-guerrier', 1, 1, 5);
    const b = poser(e, 'khim-tay-archer', 1, 6, 4);
    const empereur = poser(e, 'empereur', 1, 3, 7, 'vrai');
    poser(e, 'khim-tay-guerrier', 0, 2, 2); // pion allié : non ciblable
    let { etat } = jouerCarte(e, 'khim-tay-fil-du-destin');
    expect(pionsVises(etat)).toEqual([a.uid, b.uid].sort());
    expect(etat.decision!.options).not.toContainEqual({ pion: empereur.uid });
    etat = choisir(etat, option(etat, { pion: a.uid }));
    expect(etat.decision).toBeNull(); // le second pion est le seul restant
    expect(pion(etat, a.uid)).toMatchObject({ x: 6, y: 4 });
    expect(pion(etat, b.uid)).toMatchObject({ x: 1, y: 5 });
    // Un seul pion adverse (hors Empereurs) : le sort est refusé.
    const seul = positionVide('jeu');
    poser(seul, 'khim-tay-guerrier', 1, 1, 5);
    poser(seul, 'empereur', 1, 3, 7, 'vrai');
    const uid = donnerCarte(seul, 0, 'khim-tay-fil-du-destin');
    seul.joueurs[0].faveurs.khim_tay = 1;
    seul.joueurs[0].faveurs.renanda = 1;
    refus(seul, { type: 'jouer_carte', joueur: 0, carte: uid });
  });

  it("khim-tay-bibliotheque-interdite (Bibliothèque interdite) : produit 1 / 2 / 3 faveurs Khim Tay ; actif : 2 faveurs Khim Tay, Voyance à un pion allié jusqu'à la fin de votre prochain tour", () => {
    for (const niveau of [1, 2, 3] as const) {
      const e = positionVide('jeu');
      poserBatiment(e, 'khim-tay-bibliotheque-interdite', 0, 4, niveau);
      expect(production(e)).toMatchObject({ khim_tay: niveau, dollars: 0 });
    }
    // Le bâtiment seul ne donne plus Voyance.
    const p = positionVide('pioche');
    poserBatiment(p, 'khim-tay-bibliotheque-interdite', 0, 4);
    expect(jouer(p, { type: 'piocher', joueur: 0 }).pioche).toBeNull();

    let f = positionVide('actifs');
    const biblio = poserBatiment(f, 'khim-tay-bibliotheque-interdite', 0, 4);
    const allie = poser(f, TEMOIN, 0, 2, 1);
    const adverse = poser(f, TEMOIN, 1, 2, 6);
    poser(f, 'empereur', 0, 3, 0, 'vrai');
    f.joueurs[0].faveurs.khim_tay = 1;
    refus(f, { type: 'activer', joueur: 0, source: biblio.uid });
    f.joueurs[0].faveurs.khim_tay = 2;
    f = jouer(f, { type: 'activer', joueur: 0, source: biblio.uid });
    // Un pion allié seulement (ni l'Empereur, ni un pion adverse) : choisi d'office.
    expect(f.decision).toBeNull();
    expect(f.joueurs[0].faveurs.khim_tay).toBe(0);
    expect(pion(f, allie.uid)!.motsCles).toContain('Voyance');
    expect(pion(f, adverse.uid)!.motsCles).not.toContain('Voyance');
    // La pioche de votre prochain tour se fait parmi 2 cartes.
    f = passerJusqua(f, 'pioche', 0);
    f = jouer(f, { type: 'piocher', joueur: 0 });
    expect(f.pioche?.cartes).toHaveLength(2);
    f = jouer(f, { type: 'garder_carte', joueur: 0, index: 0 });
    expect(pion(f, allie.uid)!.motsCles).toContain('Voyance');
    // Fini à la fin de ce tour.
    f = passerJusqua(f, 'pioche', 1);
    expect(pion(f, allie.uid)!.motsCles).not.toContain('Voyance');
  });

  it("khim-tay-nid-d-araignees (Nid d'araignées) : produit des faveurs Khim Tay ; actif : payer 2 faveurs Khim Tay pour une Araignée", () => {
    const e = positionVide('jeu');
    poserBatiment(e, 'khim-tay-nid-d-araignees', 0, 0, 3);
    expect(production(e)).toMatchObject({ khim_tay: 3 });

    const f = positionVide('actifs');
    const nid = poserBatiment(f, 'khim-tay-nid-d-araignees', 0, 0);
    f.joueurs[0].faveurs.khim_tay = 1;
    refus(f, { type: 'activer', joueur: 0, source: nid.uid });
    f.joueurs[0].faveurs.khim_tay = 3;
    let r = jouer(f, { type: 'activer', joueur: 0, source: nid.uid });
    expect(r.joueurs[0].faveurs.khim_tay).toBe(1);
    r = choisir(r, option(r, { case: { x: 0, y: 1 } }));
    expect(r.pions.filter((p) => p.modele === 'jeton-araignee')).toEqual([expect.objectContaining({ proprietaire: 0, x: 0, y: 1 })]);
  });

  it('khim-tay-ossuaire (Pâturage éternel) : produit 1 / 2 / 3 faveurs Khim Tay ; actif : 3 faveurs Khim Tay, 1 jeton Tombe (pion bâtiment, 16/12/2026)', () => {
    for (const niveau of [1, 2, 3] as const) {
      const e = positionVide('jeu');
      poserBatiment(e, 'khim-tay-ossuaire', 0, 6, niveau);
      expect(production(e)).toMatchObject({ dollars: 0, khim_tay: niveau });
    }

    let f = positionVide('actifs');
    const paturage = poserBatiment(f, 'khim-tay-ossuaire', 0, 6);
    f.joueurs[0].faveurs.khim_tay = 2;
    refus(f, { type: 'activer', joueur: 0, source: paturage.uid });
    f.joueurs[0].faveurs.khim_tay = 3;
    f = jouer(f, { type: 'activer', joueur: 0, source: paturage.uid });
    expect(f.joueurs[0].faveurs.khim_tay).toBe(0);
    expect(f.decision!.options.every((o) => 'case' in o && o.case.y <= 3)).toBe(true); // 4 premières rangées
    f = choisir(f, option(f, { case: { x: 6, y: 3 } }));
    const tombe = f.pions.find((p) => p.modele === 'jeton-tombe')!;
    expect(tombe).toMatchObject({ proprietaire: 0, x: 6, y: 3, atk: 0, pv: 1 });
    expect(tombe.types).toContain('Pion bâtiment');
    expect(deplacementsPossibles(f, tombe.uid)).toEqual([]);

    // Au début de votre prochain tour, la Tombe est éliminée et un pion Khim Tay de votre cimetière, tiré au hasard,
    // arrive sur sa case, gratuitement (16/12/2026) : ni un sort, ni un pion d'une autre divinité.
    f.joueurs[0].cimetiere = [{ uid: 'cim1', modele: 'khim-tay-toile' }, { uid: 'cim2', modele: 'filitus-chevalier' }, { uid: 'cim3', modele: 'khim-tay-mage-de-la-mort' }];
    f = passerJusqua(f, 'pioche', 1);
    expect(pion(f, tombe.uid)).toBeDefined(); // pas au tour adverse
    f = passerJusqua(f, 'pioche', 0);
    const ressources = structuredClone({ dollars: f.joueurs[0].dollars, faveurs: f.joueurs[0].faveurs });
    f = jouer(f, { type: 'piocher', joueur: 0 });
    expect(f.decision).toBeNull(); // rien à choisir
    expect(pion(f, tombe.uid)).toBeUndefined();
    expect(f.pions.find((p) => p.x === 6 && p.y === 3)).toMatchObject({ modele: 'khim-tay-mage-de-la-mort', proprietaire: 0 });
    expect(f.joueurs[0].cimetiere.map((c) => c.uid)).toEqual(['cim1', 'cim2']);
    expect(f.joueurs[0].faveurs.khim_tay).toBeGreaterThanOrEqual(ressources.faveurs.khim_tay);
    expect(f.joueurs[0].dollars).toBeGreaterThanOrEqual(ressources.dollars);
  });

  it('jeton-tombe (Tombe) : sans pion au cimetière, elle disparaît sans rien invoquer', () => {
    let f = positionVide('actifs');
    const tombe = poser(f, 'jeton-tombe', 0, 2, 1);
    f.joueurs[0].cimetiere = [{ uid: 'cim1', modele: 'khim-tay-toile' }];
    f = passerJusqua(f, 'pioche', 0);
    f = jouer(f, { type: 'piocher', joueur: 0 });
    expect(f.decision).toBeNull();
    expect(pion(f, tombe.uid)).toBeUndefined();
    expect(f.pions.filter((p) => p.x === 2 && p.y === 1)).toEqual([]);
    expect(f.joueurs[0].cimetiere).toHaveLength(1); // un jeton ne va pas au cimetière
  });

});
