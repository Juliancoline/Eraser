// Un test par carte commune du deck Khim Tay : chaque effet (data/effets/khim-tay.json) produit ce que dit la carte.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import {
  appliquer, ciblesPossibles, coutCarte, deplacementsPossibles, joueurAttendu, raisonNePeutPasActiver,
} from '../../src/moteur/partie.ts';
import { DECKS, ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Etat, Evenement, IdJoueur, Phase } from '../../src/moteur/types.ts';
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
  for (const [d, n] of Object.entries(modele(id).coutFaveurs)) e.joueurs[0].faveurs[d as keyof typeof e.joueurs[0]['faveurs']] += Number(n);
  return jouerAvec(e, { type: 'jouer_carte', joueur: 0, carte: uid, ...extra });
}

const stats = (id: string) => { const m = modele(id); return { atk: m.atk, pv: m.pv, dep: m.deplacement, portee: m.portee }; };

describe('Khim Tay : cartes communes', () => {
  it('khim-tay-chevalier : à sa mort, invoque une Araignée sur la zone de déploiement de son propriétaire', () => {
    expect(stats('khim-tay-chevalier')).toMatchObject({ atk: 2, pv: 4 });
    const e = positionVide('combat');
    const chevalier = poser(e, 'khim-tay-chevalier', 1, 3, 4);
    const guerrier = poser(e, 'khim-tay-guerrier', 0, 3, 3);
    let r = jouer(e, { type: 'attaquer', joueur: 0, pion: guerrier.uid, cible: { pion: chevalier.uid } });
    expect(pion(r, chevalier.uid)).toBeUndefined();
    // Le propriétaire du Chevalier choisit la case, dans sa zone de déploiement.
    expect(r.decision?.joueur).toBe(1);
    expect(r.decision!.options.every((o) => 'case' in o && o.case.y >= 6)).toBe(true);
    r = choisir(r, option(r, { case: { x: 0, y: 7 } }));
    const araignee = r.pions.find((p) => p.modele === 'jeton-araignee');
    expect(araignee).toMatchObject({ proprietaire: 1, x: 0, y: 7, atk: 1, pv: 1 });
  });

  it('khim-tay-guerrier : à sa mort, son propriétaire gagne 2 faveurs Khim Tay', () => {
    expect(stats('khim-tay-guerrier')).toMatchObject({ atk: 4, pv: 3 });
    const e = positionVide('combat');
    const cible = poser(e, 'khim-tay-guerrier', 1, 3, 4);
    const attaquant = poser(e, 'khim-tay-guerrier', 0, 3, 3);
    const avant = e.joueurs.map((j) => j.faveurs.khim_tay);
    const r = jouer(e, { type: 'attaquer', joueur: 0, pion: attaquant.uid, cible: { pion: cible.uid } });
    expect(pion(r, cible.uid)).toBeUndefined();
    expect(r.joueurs[1].faveurs.khim_tay).toBe(avant[1] + 2);
    expect(r.joueurs[0].faveurs.khim_tay).toBe(avant[0]);
  });

  it('khim-tay-archer : Rayon X, ses tirs traversent les pions interposés', () => {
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

  it("khim-tay-oracle-de-l-empire : Scan à la pioche ; actif : défausser une carte pour en piocher une", () => {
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

  it('khim-tay-mur : occupe 3 cases et bloque les tirs Rayon X adverses (pas ceux de son camp)', () => {
    let e = positionVide('jeu');
    const { etat } = jouerCarte(e, 'khim-tay-mur', { case: { x: 2, y: 1 } });
    const mur = etat.pions.find((p) => p.modele === 'khim-tay-mur')!;
    expect(mur).toMatchObject({ largeur: 3, pv: 10, atk: 0 });
    expect(mur.deplacement.cases).toBe(0);
    // Les 3 cases (2,1), (3,1), (4,1) sont occupées.
    const pose = donnerCarte(etat, 0, 'khim-tay-archer');
    for (const x of [2, 3, 4]) refus(etat, { type: 'jouer_carte', joueur: 0, carte: pose, case: { x, y: 1 } });

    // Mur adverse : l'archer à Rayon X ne tire plus au travers.
    e = positionVide('combat');
    const archer = poser(e, 'khim-tay-archer', 0, 3, 1);
    const murAdverse = poser(e, 'khim-tay-mur', 1, 2, 4); // cases (2,4) à (4,4)
    poser(e, 'jeton-araignee', 1, 3, 5); // derrière le Mur
    expect(ciblesPossibles(e, archer.uid).pions).toEqual([murAdverse.uid]);

    // Mur allié : le Rayon X traverse.
    e = positionVide('combat');
    const archer2 = poser(e, 'khim-tay-archer', 0, 3, 1);
    poser(e, 'khim-tay-mur', 0, 2, 3);
    const cible = poser(e, 'jeton-araignee', 1, 3, 4);
    expect(ciblesPossibles(e, archer2.uid).pions).toEqual([cible.uid]);
  });

  it("khim-tay-tour : Rayon X ; actif : Double attaque pour ce tour, signalé sans effet utile", () => {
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

  it('khim-tay-mage-de-la-mort : actif, invoque une Araignée sur votre zone de déploiement', () => {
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

  it('khim-tay-inquisiteur : gagne 3 $ pour chaque pion qu\'il élimine', () => {
    expect(stats('khim-tay-inquisiteur')).toMatchObject({ atk: 3, pv: 2 });
    // Blesser sans éliminer ne rapporte rien.
    const e = positionVide('combat');
    const inq = poser(e, 'khim-tay-inquisiteur', 0, 3, 3);
    const solide = poser(e, 'khim-tay-mur', 1, 0, 6); // case (0,6), en diagonale à 3 cases
    let r = jouer(e, { type: 'attaquer', joueur: 0, pion: inq.uid, cible: { pion: solide.uid } });
    expect(pion(r, solide.uid)!.pv).toBe(7);
    expect(r.joueurs[0].dollars).toBe(e.joueurs[0].dollars);
    // Éliminer un pion rapporte 3 $.
    const f = positionVide('combat');
    const inq2 = poser(f, 'khim-tay-inquisiteur', 0, 3, 3);
    const faible = poser(f, 'jeton-araignee', 1, 5, 5);
    r = jouer(f, { type: 'attaquer', joueur: 0, pion: inq2.uid, cible: { pion: faible.uid } });
    expect(pion(r, faible.uid)).toBeUndefined();
    expect(r.joueurs[0].dollars).toBe(f.joueurs[0].dollars + 3);
  });

  it('khim-tay-chroniqueur : pioche une carte pour chaque pion qu\'il élimine', () => {
    expect(stats('khim-tay-chroniqueur')).toMatchObject({ atk: 3, pv: 2 });
    const e = positionVide('combat');
    const chro = poser(e, 'khim-tay-chroniqueur', 0, 3, 3);
    const cible = poser(e, 'jeton-araignee', 1, 1, 5);
    const main = e.joueurs[0].main.length;
    const dessus = e.decks.filitus[0];
    let r = jouer(e, { type: 'attaquer', joueur: 0, pion: chro.uid, cible: { pion: cible.uid } });
    expect(pion(r, cible.uid)).toBeUndefined();
    r = choisir(r, option(r, { deck: 'filitus' }));
    expect(r.joueurs[0].main).toHaveLength(main + 1);
    expect(r.joueurs[0].main.at(-1)).toEqual(dessus);
  });

  it('khim-tay-geolier : Magnétique (les pions adverses adjacents ne bougent pas) et Riposte', () => {
    expect(stats('khim-tay-geolier')).toMatchObject({ atk: 1, pv: 5 });
    const e = positionVide('combat');
    const geolier = poser(e, 'khim-tay-geolier', 1, 3, 4);
    const colle = poser(e, 'khim-tay-guerrier', 0, 3, 3);
    const libre = poser(e, 'khim-tay-guerrier', 0, 6, 3);
    const allie = poser(e, 'jeton-araignee', 1, 4, 4);
    expect(deplacementsPossibles(e, colle.uid)).toEqual([]);
    expect(deplacementsPossibles(e, libre.uid).length).toBeGreaterThan(0);
    // Ses alliés adjacents ne sont pas bloqués.
    expect(deplacementsPossibles({ ...e, joueurActif: 1 }, allie.uid).length).toBeGreaterThan(0);
    // Riposte : l'attaquant subit l'ATK du Geôlier.
    const r = jouer(e, { type: 'attaquer', joueur: 0, pion: colle.uid, cible: { pion: geolier.uid } });
    expect(pion(r, geolier.uid)!.pv).toBe(1);
    expect(pion(r, colle.uid)!.pv).toBe(2);
  });

  it('khim-tay-revelation : montre la main adverse au joueur', () => {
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

  it("khim-tay-oubli : l'adversaire défausse une carte de son choix", () => {
    const e = positionVide('jeu');
    const main = structuredClone(e.joueurs[1].main);
    let { etat } = jouerCarte(e, 'khim-tay-oubli');
    expect(etat.decision?.joueur).toBe(1);
    expect(etat.decision!.options).toHaveLength(main.length);
    etat = choisir(etat, option(etat, { carte: main[1].uid }));
    expect(etat.joueurs[1].main.map((c) => c.uid)).toEqual(main.filter((_, i) => i !== 1).map((c) => c.uid));
    expect(etat.joueurs[1].cimetiere.at(-1)).toEqual(main[1]);
    // Sans carte dans la main adverse, le sort est refusé.
    const vide = positionVide('jeu');
    vide.joueurs[1].main = [];
    const uid = donnerCarte(vide, 0, 'khim-tay-oubli');
    vide.joueurs[0].faveurs.khim_tay = 5;
    refus(vide, { type: 'jouer_carte', joueur: 0, carte: uid });
  });

  it('khim-tay-tribut : la prochaine carte jouée ce tour coûte 2 faveurs de moins, de n\'importe quel deck', () => {
    let e = positionVide('jeu');
    e.joueurs[0].faveurs.khim_tay = 1;
    const tribut = donnerCarte(e, 0, 'khim-tay-tribut');
    const geolier = donnerCarte(e, 0, 'khim-tay-geolier'); // 1 Khim Tay + 1 Filitus
    const oracle = donnerCarte(e, 0, 'khim-tay-oracle-de-l-empire'); // 1 Khim Tay
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: tribut });
    expect(e.joueurs[0].faveurs.khim_tay).toBe(0);
    const carte = (uid: string) => e.joueurs[0].main.find((c) => c.uid === uid)!;
    expect(coutCarte(e, 0, carte(geolier)).faveurs).toEqual({ khim_tay: 0, filitus: 0 });
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: geolier, case: { x: 0, y: 0 } });
    expect(e.pions.some((p) => p.modele === 'khim-tay-geolier')).toBe(true);
    // Seule la carte suivante en profite.
    expect(coutCarte(e, 0, carte(oracle)).faveurs).toEqual({ khim_tay: 1 });

    // La réduction s'arrête à la fin du tour si elle n'a pas servi.
    let f = positionVide('jeu');
    f.joueurs[0].faveurs.khim_tay = 1;
    const t2 = donnerCarte(f, 0, 'khim-tay-tribut');
    const o2 = donnerCarte(f, 0, 'khim-tay-oracle-de-l-empire');
    f = jouer(f, { type: 'jouer_carte', joueur: 0, carte: t2 });
    expect(coutCarte(f, 0, f.joueurs[0].main.find((c) => c.uid === o2)!).faveurs).toEqual({ khim_tay: 0 });
    f = passerJusqua(f, 'jeu', 1);
    expect(coutCarte(f, 0, f.joueurs[0].main.find((c) => c.uid === o2)!).faveurs).toEqual({ khim_tay: 1 });
  });

  it('khim-tay-exhumation : reprend en main une carte de votre cimetière (pas elle-même)', () => {
    const e = positionVide('jeu');
    e.joueurs[0].cimetiere = [{ uid: 'cim1', modele: 'khim-tay-guerrier' }, { uid: 'cim2', modele: 'khim-tay-toile' }];
    let { etat } = jouerCarte(e, 'khim-tay-exhumation');
    expect(etat.decision?.options).toHaveLength(2);
    etat = choisir(etat, option(etat, { carte: 'cim2' }));
    expect(etat.joueurs[0].main.at(-1)).toEqual({ uid: 'cim2', modele: 'khim-tay-toile' });
    expect(etat.joueurs[0].cimetiere.map((c) => c.modele)).toEqual(['khim-tay-guerrier', 'khim-tay-exhumation']);
    // Cimetière vide : rien à reprendre, le sort est refusé.
    const vide = positionVide('jeu');
    vide.joueurs[0].cimetiere = [];
    const uid = donnerCarte(vide, 0, 'khim-tay-exhumation');
    vide.joueurs[0].faveurs.khim_tay = 2;
    refus(vide, { type: 'jouer_carte', joueur: 0, carte: uid });
  });

  it('khim-tay-presage : regarde les 4 premières cartes d\'un deck et les remet dans l\'ordre choisi', () => {
    const e = positionVide('jeu');
    const dessus = e.decks.hera.slice(0, 4);
    const suite = e.decks.hera.slice(4);
    let { etat } = jouerCarte(e, 'khim-tay-presage');
    etat = choisir(etat, option(etat, { deck: 'hera' }));
    expect(etat.decision?.cartes).toEqual(dessus);
    // Ordre inverse.
    etat = choisir(etat, option(etat, { carte: dessus[3].uid }));
    etat = choisir(etat, option(etat, { carte: dessus[2].uid }));
    etat = choisir(etat, option(etat, { carte: dessus[1].uid }));
    expect(etat.decision).toBeNull();
    expect(etat.decks.hera.slice(0, 4)).toEqual([dessus[3], dessus[2], dessus[1], dessus[0]]);
    expect(etat.decks.hera.slice(4)).toEqual(suite);
  });

  it('khim-tay-toile : invoque 2 Araignées sur votre zone de déploiement', () => {
    const e = positionVide('jeu');
    let { etat } = jouerCarte(e, 'khim-tay-toile');
    etat = choisir(etat, option(etat, { case: { x: 1, y: 0 } }));
    expect(etat.decision!.options.some((o) => 'case' in o && o.case.x === 1 && o.case.y === 0)).toBe(false);
    etat = choisir(etat, option(etat, { case: { x: 5, y: 1 } }));
    const araignees = etat.pions.filter((p) => p.modele === 'jeton-araignee');
    expect(araignees.map((p) => [p.proprietaire, p.x, p.y])).toEqual([[0, 1, 0], [0, 5, 1]]);
  });

  it("khim-tay-silence : le pion ciblé perd passifs, actifs et mots-clés innés jusqu'à votre prochain tour", () => {
    let e = positionVide('jeu');
    const geolier = poser(e, 'khim-tay-geolier', 1, 3, 4);
    const guerrier = poser(e, 'khim-tay-guerrier', 0, 3, 3);
    let { etat } = jouerCarte(e, 'khim-tay-silence');
    etat = choisir(etat, option(etat, { pion: geolier.uid }));
    expect(pion(etat, geolier.uid)).toMatchObject({ silence: true, motsCles: [] });
    e = jouer(etat, { type: 'passer', joueur: 0 });
    // Plus de Magnétique : le guerrier adjacent peut bouger ; plus de Riposte.
    expect(deplacementsPossibles(e, guerrier.uid).length).toBeGreaterThan(0);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: guerrier.uid, cible: { pion: geolier.uid } });
    expect(pion(e, guerrier.uid)!.pv).toBe(3);
    // Toujours silencieux pendant le tour adverse, rétabli au début du prochain tour du joueur 0.
    e = passerJusqua(e, 'jeu', 1);
    expect(pion(e, geolier.uid)!.silence).toBe(true);
    e = passerJusqua(e, 'pioche', 0);
    expect(pion(e, geolier.uid)).toMatchObject({ silence: false });
    expect(pion(e, geolier.uid)!.motsCles).toEqual(expect.arrayContaining(['Magnétique', 'Riposte']));

    // Un pion réduit au silence perd aussi ses capacités « à sa mort ».
    const f = positionVide('jeu');
    const chevalier = poser(f, 'khim-tay-chevalier', 1, 3, 4);
    chevalier.pv = 1;
    const attaquant = poser(f, 'khim-tay-guerrier', 0, 3, 3);
    let g = jouerCarte(f, 'khim-tay-silence').etat;
    g = choisir(g, option(g, { pion: chevalier.uid }));
    g = jouer(g, { type: 'passer', joueur: 0 }, { type: 'attaquer', joueur: 0, pion: attaquant.uid, cible: { pion: chevalier.uid } });
    expect(pion(g, chevalier.uid)).toBeUndefined();
    expect(g.decision).toBeNull();
    expect(g.pions.some((p) => p.modele === 'jeton-araignee')).toBe(false);
  });

  it('khim-tay-fil-du-destin : échange la position de deux pions adverses, Empereurs exclus', () => {
    const e = positionVide('jeu');
    const a = poser(e, 'khim-tay-guerrier', 1, 1, 5);
    const b = poser(e, 'khim-tay-archer', 1, 6, 4);
    const empereur = poser(e, 'empereur', 1, 3, 7, 'vrai');
    poser(e, 'khim-tay-guerrier', 0, 2, 2); // pion allié : non ciblable
    let { etat } = jouerCarte(e, 'khim-tay-fil-du-destin');
    expect(etat.decision!.options.map((o) => ('pion' in o ? o.pion : null)).sort()).toEqual([a.uid, b.uid].sort());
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

  it('khim-tay-temple-de-khim-tay : produit 1 / 2 / 3 faveurs Khim Tay ; actif sans effet utile', () => {
    for (const niveau of [1, 2, 3] as const) {
      const e = positionVide('jeu');
      poserBatiment(e, 'khim-tay-temple-de-khim-tay', 0, 2, niveau);
      expect(production(e)).toMatchObject({ khim_tay: niveau, dollars: 0 });
    }
    // Actif : réduit de 1 faveur le coût d'une carte de la main, pour ce tour (après la phase de jeu).
    const e = positionVide('actifs');
    const temple = poserBatiment(e, 'khim-tay-temple-de-khim-tay', 0, 2);
    e.joueurs[0].main = [];
    const carte = donnerCarte(e, 0, 'khim-tay-toile');
    const r = jouerAvec(e, { type: 'activer', joueur: 0, source: temple.uid });
    expect(r.evenements).toContainEqual(expect.objectContaining({ type: 'sans_effet_utile', modele: 'khim-tay-temple-de-khim-tay' }));
    expect(coutCarte(r.etat, 0, { uid: carte, modele: 'khim-tay-toile' }).faveurs).toEqual({ khim_tay: 1 });
    const suite = passerJusqua(r.etat, 'jeu', 1);
    expect(coutCarte(suite, 0, { uid: carte, modele: 'khim-tay-toile' }).faveurs).toEqual({ khim_tay: 2 });
  });

  it('khim-tay-bibliotheque-interdite : produit 1 / 2 / 3 faveurs Khim Tay et donne Scan à son propriétaire', () => {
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

  it("khim-tay-nid-d-araignees : produit des faveurs Khim Tay ; actif : payer 2 faveurs Khim Tay pour une Araignée", () => {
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

  it("khim-tay-ossuaire : 1 reroll au début du tour ; actif : payer 2 $ pour reprendre un pion aléatoire du cimetière", () => {
    const e = positionVide('jeu');
    poserBatiment(e, 'khim-tay-ossuaire', 0, 6, 2);
    expect(production(e)).toMatchObject({ dollars: 0, khim_tay: 0, rerolls: 1 });

    const f = positionVide('actifs');
    const ossuaire = poserBatiment(f, 'khim-tay-ossuaire', 0, 6);
    f.joueurs[0].cimetiere = [{ uid: 'cim1', modele: 'khim-tay-toile' }, { uid: 'cim2', modele: 'khim-tay-chevalier' }, { uid: 'cim3', modele: 'khim-tay-mur' }];
    f.joueurs[0].dollars = 1;
    refus(f, { type: 'activer', joueur: 0, source: ossuaire.uid });
    f.joueurs[0].dollars = 5;
    const r = jouer(f, { type: 'activer', joueur: 0, source: ossuaire.uid });
    expect(r.decision).toBeNull();
    expect(r.joueurs[0].dollars).toBe(3);
    const reprise = r.joueurs[0].main.at(-1)!;
    expect(['cim2', 'cim3']).toContain(reprise.uid); // un pion, jamais le sort
    expect(r.joueurs[0].cimetiere.map((c) => c.uid)).not.toContain(reprise.uid);
    // Aucun pion au cimetière : refusé.
    const g = positionVide('actifs');
    const o2 = poserBatiment(g, 'khim-tay-ossuaire', 0, 6);
    g.joueurs[0].cimetiere = [{ uid: 'cim1', modele: 'khim-tay-toile' }];
    g.joueurs[0].dollars = 5;
    refus(g, { type: 'activer', joueur: 0, source: o2.uid });
  });

  it("khim-tay-comptoir-des-augures : 1 reroll au début du tour, quel que soit le niveau ; actif : défausser une carte pour en piocher une", () => {
    const e = positionVide('jeu');
    poserBatiment(e, 'khim-tay-comptoir-des-augures', 0, 1, 3);
    expect(production(e)).toMatchObject({ dollars: 0, khim_tay: 0, rerolls: 1 });

    const f = positionVide('actifs');
    const comptoir = poserBatiment(f, 'khim-tay-comptoir-des-augures', 0, 1);
    f.joueurs[0].main = [];
    refus(f, { type: 'activer', joueur: 0, source: comptoir.uid });
    const carte = donnerCarte(f, 0, 'khim-tay-toile');
    const dessus = f.decks.khim_tay[0];
    let r = jouer(f, { type: 'activer', joueur: 0, source: comptoir.uid }); // une seule carte : défaussée d'office
    r = choisir(r, option(r, { deck: 'khim_tay' }));
    expect(r.joueurs[0].main).toEqual([dessus]);
    expect(r.joueurs[0].cimetiere.map((c) => c.uid)).toContain(carte);
  });
});
