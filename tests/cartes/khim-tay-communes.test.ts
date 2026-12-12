// Un test par carte commune du deck Khim Tay : chaque effet (data/effets/khim-tay.json) produit ce que dit la carte.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import {
  appliquer, ciblesPossibles, deplacementsPossibles, joueurAttendu, raisonNePeutPasActiver,
} from '../../src/moteur/partie.ts';
import { DECKS, ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Deck, Etat, Evenement, IdJoueur, Phase } from '../../src/moteur/types.ts';
import { choisir, donnerCarte, jouer, jouerAvec, option, pion, poser, poserBatiment, positionVide } from '../aide.ts';

const refus = (etat: Etat, action: Action) => expect(() => appliquer(etat, action)).toThrow(ErreurRegle);

/** Fait avancer la partie (pioche du premier deck, carte 0, passer) jusqu'à la phase et au joueur demandés. */
function passerJusqua(e: Etat, phase: Phase, joueur: IdJoueur): Etat {
  for (let garde = 0; garde < 40 && !(e.phase === phase && e.joueurActif === joueur); garde++) {
    if (e.decision) throw new Error(`Choix inattendu : ${e.decision.consigne}`);
    const j = joueurAttendu(e);
    if (e.phase === 'pioche') {
      const deck = DECKS.find((d) => e.decks[d].length)!;
      e = jouer(e, e.pioche ? { type: 'garder_carte', joueur: j, index: 0 } : { type: 'choisir_deck', joueur: j, deck });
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
function production(e: Etat): { dollars: number; khim_tay: number; rerolls: number; etat: Etat } {
  e = passerJusqua(e, 'pioche', 0);
  const avant = structuredClone(e.joueurs[0]);
  e = jouer(e, { type: 'choisir_deck', joueur: 0, deck: 'hera' }, { type: 'garder_carte', joueur: 0, index: 0 });
  expect(e.phase).toBe('jeu');
  return { dollars: e.joueurs[0].dollars - avant.dollars, khim_tay: e.joueurs[0].faveurs.khim_tay - avant.faveurs.khim_tay, rerolls: e.joueurs[0].rerolls - avant.rerolls, etat: e };
}

/** Joue une carte de la main du joueur 0 (faveurs fournies) et renvoie l'état et les événements. */
function jouerCarte(e: Etat, id: string, extra: { case?: { x: number; y: number }; colonne?: number } = {}): { etat: Etat; evenements: Evenement[] } {
  const uid = donnerCarte(e, 0, id);
  for (const [d, n] of Object.entries(modele(id).coutFaveurs)) e.joueurs[0].faveurs[d as Deck] += Number(n);
  return jouerAvec(e, { type: 'jouer_carte', joueur: 0, carte: uid, ...extra });
}

const stats = (id: string) => { const m = modele(id); return { atk: m.atk, pv: m.pv, dep: m.deplacement, portee: m.portee }; };
const totalFaveurs = (e: Etat, j: IdJoueur) => DECKS.reduce((s, d) => s + e.joueurs[j].faveurs[d], 0);
const tailleDecks = (e: Etat) => DECKS.reduce((s, d) => s + e.decks[d].length, 0);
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
    expect(r.pions.filter((p) => p.modele === 'jeton-araignee' && p.proprietaire === 1)).toEqual([expect.objectContaining({ x: 3, y: 4, atk: 1, pv: 1 })]);
  });

  it("khim-tay-guerrier (Guerrier du Val'Helm) : gagne 2 faveurs au choix quand il élimine un pion, un bâtiment ou un Empereur", () => {
    expect(stats('khim-tay-guerrier')).toMatchObject({ atk: 4, pv: 3 });
    // Un pion : deux choix de deck, une faveur à chaque fois.
    const e = positionVide('combat');
    const cible = poser(e, 'jeton-araignee', 1, 3, 4);
    const guerrier = poser(e, 'khim-tay-guerrier', 0, 3, 3);
    const avant = structuredClone(e.joueurs[0].faveurs);
    let r = jouer(e, { type: 'attaquer', joueur: 0, pion: guerrier.uid, cible: { pion: cible.uid } });
    expect(pion(r, cible.uid)).toBeUndefined();
    expect(r.decision?.joueur).toBe(0);
    r = choisir(r, option(r, { deck: 'hera' }));
    r = choisir(r, option(r, { deck: 'renanda' }));
    expect(r.decision).toBeNull();
    expect(r.joueurs[0].faveurs).toEqual({ ...avant, hera: avant.hera + 1, renanda: avant.renanda + 1 });

    // Un bâtiment, depuis la dernière rangée.
    const f = positionVide('combat');
    const g2 = poser(f, 'khim-tay-guerrier', 0, 2, 7);
    const temple = poserBatiment(f, 'khim-tay-temple-de-khim-tay', 1, 2);
    temple.pv = 4;
    let s = jouer(f, { type: 'attaquer', joueur: 0, pion: g2.uid, cible: { batiment: temple.uid } });
    expect(s.batiments).toHaveLength(0);
    s = choisir(s, option(s, { deck: 'filitus' }));
    s = choisir(s, option(s, { deck: 'filitus' }));
    expect(s.joueurs[0].faveurs.filitus).toBe(f.joueurs[0].faveurs.filitus + 2);

    // Un Empereur (ici le leurre).
    const g = positionVide('combat');
    const g3 = poser(g, 'khim-tay-guerrier', 0, 3, 3);
    const leurre = poser(g, 'empereur', 1, 3, 4, 'faux');
    leurre.pv = 4;
    let t = jouer(g, { type: 'attaquer', joueur: 0, pion: g3.uid, cible: { pion: leurre.uid } });
    expect(pion(t, leurre.uid)).toBeUndefined();
    t = choisir(t, option(t, { deck: 'khim_tay' }));
    t = choisir(t, option(t, { deck: 'khim_tay' }));
    expect(t.joueurs[0].faveurs.khim_tay).toBe(g.joueurs[0].faveurs.khim_tay + 2);

    // Blesser sans éliminer, ou mourir, ne rapporte rien.
    const h = positionVide('combat');
    const g4 = poser(h, 'khim-tay-guerrier', 0, 3, 3);
    const victime = poser(h, 'khim-tay-guerrier', 1, 3, 4);
    victime.pv = 5;
    const u = jouer(h, { type: 'attaquer', joueur: 0, pion: g4.uid, cible: { pion: victime.uid } });
    expect(u.decision).toBeNull();
    expect(u.joueurs.map((j) => j.faveurs)).toEqual(h.joueurs.map((j) => j.faveurs));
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
    const r = jouer(e, { type: 'attaquer', joueur: 0, pion: archer.uid, cible: { pion: loin.uid } });
    expect(pion(r, loin.uid)!.pv).toBe(1);
  });

  it("khim-tay-oracle-de-l-empire (Oracle de l'Empire) : Scan à la pioche ; actif : défausser une carte pour en piocher une", () => {
    // Scan : 4 cartes regardées au lieu de 3.
    let e = positionVide('pioche');
    poser(e, 'khim-tay-oracle-de-l-empire', 0, 5, 1);
    expect(jouer(e, { type: 'choisir_deck', joueur: 0, deck: 'filitus' }).pioche?.cartes).toHaveLength(4);

    // Actif.
    e = positionVide('actifs');
    const oracle = poser(e, 'khim-tay-oracle-de-l-empire', 0, 5, 1);
    e.joueurs[0].main = [];
    refus(e, { type: 'activer', joueur: 0, source: oracle.uid }); // rien à défausser
    const a = donnerCarte(e, 0, 'khim-tay-toile');
    donnerCarte(e, 0, 'khim-tay-oubli');
    const dessus = e.decks.renanda[0];
    let r = jouer(e, { type: 'activer', joueur: 0, source: oracle.uid });
    r = choisir(r, option(r, { carte: a }));
    r = choisir(r, option(r, { deck: 'renanda' }));
    expect(r.joueurs[0].main.map((c) => c.modele)).toEqual(['khim-tay-oubli', dessus.modele]);
    expect(r.joueurs[0].main[1]).toEqual(dessus);
    expect(r.joueurs[0].cimetiere.map((c) => c.uid)).toContain(a);
    expect(r.decks.renanda[0]).not.toEqual(dessus);
  });

  it('khim-tay-mur (Mur) : occupe 3 cases et se soigne de 1 PV à la fin du tour de son propriétaire', () => {
    let e = positionVide('jeu');
    const { etat } = jouerCarte(e, 'khim-tay-mur', { case: { x: 2, y: 1 } });
    const mur = etat.pions.find((p) => p.modele === 'khim-tay-mur')!;
    expect(mur).toMatchObject({ largeur: 3, pv: 10, atk: 0 });
    expect(mur.deplacement.cases).toBe(0);
    // Les 3 cases (2,1), (3,1), (4,1) sont occupées.
    const pose = donnerCarte(etat, 0, 'khim-tay-archer');
    etat.joueurs[0].faveurs.khim_tay += 1;
    for (const x of [2, 3, 4]) refus(etat, { type: 'jouer_carte', joueur: 0, carte: pose, case: { x, y: 1 } });

    // Soin : à la fin du tour de son propriétaire seulement, sans dépasser ses PV de départ.
    e = positionVide('combat');
    const blesse = poser(e, 'khim-tay-mur', 0, 0, 1);
    const intact = poser(e, 'khim-tay-mur', 0, 4, 1);
    const adverse = poser(e, 'khim-tay-mur', 1, 2, 6);
    blesse.pv = 7;
    adverse.pv = 7;
    e = passerJusqua(e, 'pioche', 1); // fin du tour du joueur 0
    expect([blesse, intact, adverse].map((p) => pion(e, p.uid)!.pv)).toEqual([8, 10, 7]);
    e = passerJusqua(e, 'pioche', 0); // fin du tour du joueur 1
    expect([blesse, intact, adverse].map((p) => pion(e, p.uid)!.pv)).toEqual([8, 10, 8]);

    // Il n'arrête plus les tirs Rayon X adverses.
    const f = positionVide('combat');
    const archer = poser(f, 'khim-tay-archer', 0, 3, 1);
    const murAdverse = poser(f, 'khim-tay-mur', 1, 2, 4); // cases (2,4) à (4,4)
    const derriere = poser(f, 'jeton-araignee', 1, 3, 5);
    expect(ciblesPossibles(f, archer.uid).pions.sort()).toEqual([murAdverse.uid, derriere.uid].sort());
  });

  it('khim-tay-tour (Tour) : Rayon X ; actif : Double attaque pour ce tour, signalé sans effet utile', () => {
    expect(stats('khim-tay-tour')).toMatchObject({ atk: 1, pv: 5 });
    let e = positionVide('combat');
    const tour = poser(e, 'khim-tay-tour', 0, 3, 0);
    expect(tour.deplacement.cases).toBe(0);
    expect(tour.motsCles).toContain('Rayon X');
    poser(e, 'khim-tay-guerrier', 0, 3, 1);
    const cible = poser(e, 'khim-tay-guerrier', 1, 3, 7); // portée 8, au travers d'un allié
    const diag = poser(e, 'jeton-araignee', 1, 6, 3); // diagonale
    expect(ciblesPossibles(e, tour.uid).pions.sort()).toEqual([cible.uid, diag.uid].sort());

    e = jouer(e, { type: 'passer', joueur: 0 });
    const { etat, evenements } = jouerAvec(e, { type: 'activer', joueur: 0, source: tour.uid });
    expect(pion(etat, tour.uid)!.motsCles).toContain('Double attaque');
    expect(evenements).toContainEqual(expect.objectContaining({ type: 'sans_effet_utile', modele: 'khim-tay-tour' }));
    // L'effet s'arrête à la fin du tour.
    const suite = passerJusqua(etat, 'jeu', 1);
    expect(pion(suite, tour.uid)!.motsCles).not.toContain('Double attaque');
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

  it('khim-tay-inquisiteur (Chasseur de prime) : gagne 3 $ quand il élimine un pion ou un Empereur', () => {
    expect(stats('khim-tay-inquisiteur')).toMatchObject({ atk: 3, pv: 2 });
    // Blesser sans éliminer ne rapporte rien.
    const e = positionVide('combat');
    const chasseur = poser(e, 'khim-tay-inquisiteur', 0, 3, 3);
    const solide = poser(e, 'khim-tay-mur', 1, 0, 6); // case (0,6), en diagonale à 3 cases
    let r = jouer(e, { type: 'attaquer', joueur: 0, pion: chasseur.uid, cible: { pion: solide.uid } });
    expect(pion(r, solide.uid)!.pv).toBe(7);
    expect(r.joueurs[0].dollars).toBe(e.joueurs[0].dollars);
    // Éliminer un pion rapporte 3 $.
    const f = positionVide('combat');
    const c2 = poser(f, 'khim-tay-inquisiteur', 0, 3, 3);
    const faible = poser(f, 'jeton-araignee', 1, 5, 5);
    r = jouer(f, { type: 'attaquer', joueur: 0, pion: c2.uid, cible: { pion: faible.uid } });
    expect(pion(r, faible.uid)).toBeUndefined();
    expect(r.joueurs[0].dollars).toBe(f.joueurs[0].dollars + 3);
    // Un Empereur aussi (ici le leurre).
    const g = positionVide('combat');
    const c3 = poser(g, 'khim-tay-inquisiteur', 0, 3, 3);
    const leurre = poser(g, 'empereur', 1, 5, 5, 'faux');
    leurre.pv = 3;
    r = jouer(g, { type: 'attaquer', joueur: 0, pion: c3.uid, cible: { pion: leurre.uid } });
    expect(pion(r, leurre.uid)).toBeUndefined();
    expect(r.joueurs[0].dollars).toBe(g.joueurs[0].dollars + 3);
  });

  it('khim-tay-chroniqueur (Tueur à gage) : pioche une carte quand il élimine un pion ou un Empereur', () => {
    expect(stats('khim-tay-chroniqueur')).toMatchObject({ atk: 3, pv: 2 });
    const e = positionVide('combat');
    const tueur = poser(e, 'khim-tay-chroniqueur', 0, 3, 3);
    const cible = poser(e, 'jeton-araignee', 1, 1, 5);
    const main = e.joueurs[0].main.length;
    const dessus = e.decks.filitus[0];
    let r = jouer(e, { type: 'attaquer', joueur: 0, pion: tueur.uid, cible: { pion: cible.uid } });
    expect(pion(r, cible.uid)).toBeUndefined();
    r = choisir(r, option(r, { deck: 'filitus' }));
    expect(r.joueurs[0].main).toHaveLength(main + 1);
    expect(r.joueurs[0].main.at(-1)).toEqual(dessus);
    // Un Empereur aussi (ici le leurre).
    const f = positionVide('combat');
    const t2 = poser(f, 'khim-tay-chroniqueur', 0, 3, 3);
    const leurre = poser(f, 'empereur', 1, 1, 5, 'faux');
    leurre.pv = 3;
    r = jouer(f, { type: 'attaquer', joueur: 0, pion: t2.uid, cible: { pion: leurre.uid } });
    r = choisir(r, option(r, { deck: 'hera' }));
    expect(r.joueurs[0].main).toHaveLength(f.joueurs[0].main.length + 1);
  });

  it('khim-tay-geolier (Ancien Agan) : Magnétique, les pions adverses adjacents ne bougent pas ; plus de Riposte', () => {
    expect(stats('khim-tay-geolier')).toMatchObject({ atk: 0, pv: 8 });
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

  it('khim-tay-exhumation (Nécromancie) : reprend en main une carte tirée au hasard dans votre cimetière', () => {
    const reprises = new Set<string>();
    for (let hasard = 1; hasard <= 12; hasard++) {
      const e = positionVide('jeu');
      e.hasard = hasard * 7919;
      e.joueurs[0].cimetiere = [{ uid: 'cim1', modele: 'khim-tay-guerrier' }, { uid: 'cim2', modele: 'khim-tay-toile' }];
      const { etat } = jouerCarte(e, 'khim-tay-exhumation');
      expect(etat.decision).toBeNull(); // personne ne choisit
      const reprise = etat.joueurs[0].main.at(-1)!;
      expect(['cim1', 'cim2']).toContain(reprise.uid);
      // Restent au cimetière l'autre carte et le sort lui-même.
      expect(etat.joueurs[0].cimetiere.map((c) => c.uid)).not.toContain(reprise.uid);
      expect(etat.joueurs[0].cimetiere).toHaveLength(2);
      expect(etat.joueurs[0].cimetiere.at(-1)!.modele).toBe('khim-tay-exhumation');
      reprises.add(reprise.uid);
    }
    expect([...reprises].sort()).toEqual(['cim1', 'cim2']);
    // Cimetière vide : rien à reprendre, le sort est refusé.
    const vide = positionVide('jeu');
    vide.joueurs[0].cimetiere = [];
    const uid = donnerCarte(vide, 0, 'khim-tay-exhumation');
    vide.joueurs[0].faveurs.khim_tay = 2;
    refus(vide, { type: 'jouer_carte', joueur: 0, carte: uid });
  });

  it('khim-tay-presage (Moisson) : pioche 2 cartes, chacune dans un deck tiré au hasard', () => {
    const e = positionVide('jeu');
    const main = e.joueurs[0].main.length;
    const { etat } = jouerCarte(e, 'khim-tay-presage');
    expect(etat.decision).toBeNull(); // personne ne choisit le deck
    expect(etat.joueurs[0].main).toHaveLength(main + 2);
    expect(tailleDecks(etat)).toBe(tailleDecks(e) - 2);
    // Un deck vide n'est jamais tiré.
    const f = positionVide('jeu');
    f.decks.hera = [];
    f.decks.filitus = [];
    f.decks.renanda = [];
    const dessus = f.decks.khim_tay.slice(0, 2);
    const r = jouerCarte(f, 'khim-tay-presage').etat;
    expect(r.joueurs[0].main.slice(-2)).toEqual(dessus);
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

  it('khim-tay-temple-de-khim-tay (Temple de Khim Tay) : produit 1 / 2 / 3 faveurs Khim Tay ; actif : 1 faveur tirée au hasard', () => {
    for (const niveau of [1, 2, 3] as const) {
      const e = positionVide('jeu');
      poserBatiment(e, 'khim-tay-temple-de-khim-tay', 0, 2, niveau);
      expect(production(e)).toMatchObject({ khim_tay: niveau, dollars: 0 });
    }
    const gagnees = new Set<string>();
    for (let hasard = 1; hasard <= 16; hasard++) {
      const e = positionVide('actifs');
      e.hasard = hasard * 7919;
      const temple = poserBatiment(e, 'khim-tay-temple-de-khim-tay', 0, 2);
      const r = jouer(e, { type: 'activer', joueur: 0, source: temple.uid });
      expect(r.decision).toBeNull(); // personne ne choisit
      expect(totalFaveurs(r, 0)).toBe(totalFaveurs(e, 0) + 1);
      expect(raisonNePeutPasActiver(r, temple.uid)).toMatch(/déjà utilisé/);
      gagnees.add(DECKS.find((d) => r.joueurs[0].faveurs[d] > e.joueurs[0].faveurs[d])!);
    }
    expect(gagnees.size).toBeGreaterThan(1); // pas toujours la même divinité
  });

  it('khim-tay-bibliotheque-interdite (Bibliothèque interdite) : produit 1 / 2 / 3 faveurs Khim Tay et donne Scan à son propriétaire', () => {
    const e = positionVide('jeu');
    poserBatiment(e, 'khim-tay-bibliotheque-interdite', 0, 4, 2);
    expect(production(e)).toMatchObject({ khim_tay: 2, dollars: 0 });
    const p = positionVide('pioche');
    poserBatiment(p, 'khim-tay-bibliotheque-interdite', 0, 4);
    expect(jouer(p, { type: 'choisir_deck', joueur: 0, deck: 'hera' }).pioche?.cartes).toHaveLength(4);
    // L'adversaire n'en profite pas.
    const q = positionVide('pioche');
    poserBatiment(q, 'khim-tay-bibliotheque-interdite', 1, 4);
    expect(jouer(q, { type: 'choisir_deck', joueur: 0, deck: 'hera' }).pioche?.cartes).toHaveLength(3);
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

  it('khim-tay-ossuaire (Pâturage éternel) : produit 1 / 2 / 3 $ ; actif : payer 2 $ pour reprendre un pion aléatoire du cimetière', () => {
    for (const niveau of [1, 2, 3] as const) {
      const e = positionVide('jeu');
      poserBatiment(e, 'khim-tay-ossuaire', 0, 6, niveau);
      expect(production(e)).toMatchObject({ dollars: niveau, khim_tay: 0, rerolls: 0 });
    }

    const f = positionVide('actifs');
    const paturage = poserBatiment(f, 'khim-tay-ossuaire', 0, 6);
    f.joueurs[0].cimetiere = [{ uid: 'cim1', modele: 'khim-tay-toile' }, { uid: 'cim2', modele: 'khim-tay-chevalier' }, { uid: 'cim3', modele: 'khim-tay-mur' }];
    f.joueurs[0].dollars = 1;
    refus(f, { type: 'activer', joueur: 0, source: paturage.uid });
    f.joueurs[0].dollars = 5;
    const r = jouer(f, { type: 'activer', joueur: 0, source: paturage.uid });
    expect(r.decision).toBeNull();
    expect(r.joueurs[0].dollars).toBe(3);
    const reprise = r.joueurs[0].main.at(-1)!;
    expect(['cim2', 'cim3']).toContain(reprise.uid); // un pion, jamais le sort
    expect(r.joueurs[0].cimetiere.map((c) => c.uid)).not.toContain(reprise.uid);
    // Aucun pion au cimetière : refusé.
    const g = positionVide('actifs');
    const p2 = poserBatiment(g, 'khim-tay-ossuaire', 0, 6);
    g.joueurs[0].cimetiere = [{ uid: 'cim1', modele: 'khim-tay-toile' }];
    g.joueurs[0].dollars = 5;
    refus(g, { type: 'activer', joueur: 0, source: p2.uid });
  });

  it('khim-tay-comptoir-des-augures (Cité des exilés) : 1 reroll au début du tour, quel que soit le niveau ; actif : défausser une carte pour en piocher une', () => {
    const e = positionVide('jeu');
    poserBatiment(e, 'khim-tay-comptoir-des-augures', 0, 1, 3);
    expect(production(e)).toMatchObject({ dollars: 0, khim_tay: 0, rerolls: 1 });

    const f = positionVide('actifs');
    const cite = poserBatiment(f, 'khim-tay-comptoir-des-augures', 0, 1);
    f.joueurs[0].main = [];
    refus(f, { type: 'activer', joueur: 0, source: cite.uid });
    const carte = donnerCarte(f, 0, 'khim-tay-toile');
    const dessus = f.decks.khim_tay[0];
    let r = jouer(f, { type: 'activer', joueur: 0, source: cite.uid }); // une seule carte : défaussée d'office
    r = choisir(r, option(r, { deck: 'khim_tay' }));
    expect(r.joueurs[0].main).toEqual([dessus]);
    expect(r.joueurs[0].cimetiere.map((c) => c.uid)).toContain(carte);
  });
});
