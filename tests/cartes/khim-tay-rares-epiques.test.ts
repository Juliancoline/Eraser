// Un test par carte rare ou épique du deck Khim Tay : chaque effet (data/effets/khim-tay.json) produit ce que dit la carte.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { recalculer } from '../../src/moteur/derive.ts';
import {
  appliquer, ciblesPossibles, coutCarte, decksAutorises, deplacementsPossibles, joueurAttendu, raisonNePeutPasActiver,
} from '../../src/moteur/partie.ts';
import { vuePour } from '../../src/moteur/vue.ts';
import { ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Carte, Deck, Etat, Evenement, IdJoueur, Phase } from '../../src/moteur/types.ts';
import { choisir, donnerCarte, fixerStats, jouer, jouerAvec, option, pion, poser, poserBatiment, positionVide } from '../aide.ts';

const refus = (etat: Etat, action: Action) => expect(() => appliquer(etat, action)).toThrow(ErreurRegle);

/** Fait avancer la partie (pioche dans le premier deck autorisé, carte 0, passer) jusqu'à la phase et au joueur demandés. */
function passerJusqua(e: Etat, phase: Phase, joueur: IdJoueur): Etat {
  for (let garde = 0; garde < 60 && !(e.phase === phase && e.joueurActif === joueur); garde++) {
    if (e.decision) throw new Error(`Choix inattendu : ${e.decision.consigne}`);
    const j = joueurAttendu(e);
    if (e.phase === 'pioche') {
      e = jouer(e, e.pioche ? { type: 'garder_carte', joueur: j, index: 0 } : { type: 'choisir_deck', joueur: j, deck: decksAutorises(e, j)[0] });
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

/** Mène la partie jusqu'au prochain tour du joueur 0 et mesure ce que sa pioche (deck Héra) et sa production lui rapportent. */
function production(e: Etat): { dollars: number; khim_tay: number; etat: Etat } {
  e = passerJusqua(e, 'pioche', 0);
  const avant = structuredClone(e.joueurs[0]);
  e = jouer(e, { type: 'choisir_deck', joueur: 0, deck: 'hera' }, { type: 'garder_carte', joueur: 0, index: 0 });
  return { dollars: e.joueurs[0].dollars - avant.dollars, khim_tay: e.joueurs[0].faveurs.khim_tay - avant.faveurs.khim_tay, etat: e };
}

/** Donne au joueur 0 la carte et les faveurs (et dollars) qu'elle coûte, puis la joue. */
function jouerCarte(e: Etat, id: string, extra: { case?: { x: number; y: number }; colonne?: number } = {}): { etat: Etat; evenements: Evenement[] } {
  const uid = donnerCarte(e, 0, id);
  const m = modele(id);
  for (const [d, n] of Object.entries(m.coutFaveurs)) e.joueurs[0].faveurs[d as Deck] += Number(n);
  e.joueurs[0].dollars += m.coutDollars;
  return jouerAvec(e, { type: 'jouer_carte', joueur: 0, carte: uid, ...extra });
}

/** Répond à tous les choix en attente en prenant la première option. */
function premieresOptions(e: Etat): Etat {
  while (e.decision) e = choisir(e, 0);
  return e;
}

const stats = (id: string) => { const m = modele(id); return { atk: m.atk, pv: m.pv, dep: m.deplacement, portee: m.portee }; };
const pionsDe = (e: Etat, id: string, j?: IdJoueur) => e.pions.filter((p) => p.modele === id && (j === undefined || p.proprietaire === j));
const totalFaveurs = (c: { faveurs: Partial<Record<Deck, number>> }) => Object.values(c.faveurs).reduce<number>((s, n) => s + (n ?? 0), 0);
const carte = (uid: string, id: string): Carte => ({ uid, modele: id });

describe('Khim Tay : cartes rares', () => {
  it.todo('khim-tay-premiere-epee-de-naa-dry : à tester après les réponses de Julian du 10/12');

  it("khim-tay-douaniere-de-naa-dry : actif, impose le deck de la prochaine pioche adverse", () => {
    expect(stats('khim-tay-douaniere-de-naa-dry')).toMatchObject({ atk: 1, pv: 3 });
    let e = positionVide('actifs');
    const douaniere = poser(e, 'khim-tay-douaniere-de-naa-dry', 0, 2, 1);
    e = jouer(e, { type: 'activer', joueur: 0, source: douaniere.uid });
    expect(e.decision?.joueur).toBe(0);
    e = choisir(e, option(e, { deck: 'filitus' }));
    expect(decksAutorises(e, 1)).toEqual(['filitus']);
    expect(decksAutorises(e, 0)).toHaveLength(4); // le lanceur n'est pas concerné
    e = passerJusqua(e, 'pioche', 1);
    refus(e, { type: 'choisir_deck', joueur: 1, deck: 'khim_tay' });
    e = jouer(e, { type: 'choisir_deck', joueur: 1, deck: 'filitus' }, { type: 'garder_carte', joueur: 1, index: 0 });
    // Seule la prochaine pioche est imposée.
    e = passerJusqua(e, 'pioche', 1);
    expect(decksAutorises(e, 1)).toHaveLength(4);
  });

  it('khim-tay-lame-furtive : gagne +1 ATK pour chaque carte que son propriétaire pioche', () => {
    expect(stats('khim-tay-lame-furtive')).toMatchObject({ atk: 2, pv: 1 });
    let e = positionVide('pioche');
    const lame = poser(e, 'khim-tay-lame-furtive', 0, 2, 1);
    const lameAdverse = poser(e, 'khim-tay-lame-furtive', 1, 2, 6);
    const oracle = poser(e, 'khim-tay-oracle-de-l-empire', 0, 5, 1);
    // Pioche de la phase 1 : une carte gardée = +1 ATK (les cartes seulement regardées ne comptent pas).
    e = jouer(e, { type: 'choisir_deck', joueur: 0, deck: 'hera' }, { type: 'garder_carte', joueur: 0, index: 0 });
    expect(pion(e, lame.uid)!.atk).toBe(3);
    // Pioche par un effet (actif de l'Oracle : défausser une carte, en piocher une).
    e = passerJusqua(e, 'actifs', 0);
    e = jouer(e, { type: 'activer', joueur: 0, source: oracle.uid });
    e = choisir(e, 0);
    e = choisir(e, option(e, { deck: 'renanda' }));
    expect(pion(e, lame.uid)!.atk).toBe(4);
    expect(pion(e, lameAdverse.uid)!.atk).toBe(2);
    // Les pioches adverses ne comptent que pour la Lame adverse.
    e = passerJusqua(e, 'jeu', 1);
    expect(pion(e, lame.uid)!.atk).toBe(4);
    expect(pion(e, lameAdverse.uid)!.atk).toBe(3);
  });

  it('khim-tay-chevalier-des-ombres : à sa mort, sa case est détruite (bloque les déplacements, pas les tirs)', () => {
    expect(stats('khim-tay-chevalier-des-ombres')).toMatchObject({ atk: 2, pv: 4 });
    let e = positionVide('combat');
    const chevalier = poser(e, 'khim-tay-chevalier-des-ombres', 1, 3, 4);
    const tueur = poser(e, 'khim-tay-guerrier', 0, 4, 4);
    const marcheur = poser(e, 'khim-tay-chevalier', 0, 0, 4);
    const archer = poser(e, 'khim-tay-archer', 0, 3, 1);
    const cible = poser(e, 'jeton-araignee', 1, 3, 5);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: tueur.uid, cible: { pion: chevalier.uid } });
    expect(pion(e, chevalier.uid)).toBeUndefined();
    expect(e.casesDetruites).toEqual([{ x: 3, y: 4 }]);
    const dest = deplacementsPossibles(e, marcheur.uid);
    expect(dest).toContainEqual({ x: 2, y: 4 });
    expect(dest).not.toContainEqual({ x: 3, y: 4 });
    expect(ciblesPossibles(e, archer.uid).pions).toEqual([cible.uid]);
  });

  it("khim-tay-mage-des-cendres : +1 ATK à chaque mort d'un pion allié ; actif : sacrifier un pion allié", () => {
    expect(stats('khim-tay-mage-des-cendres')).toMatchObject({ atk: 3, pv: 2 });
    let e = positionVide('actifs');
    const mage = poser(e, 'khim-tay-mage-des-cendres', 0, 3, 3);
    const guerrier = poser(e, 'khim-tay-guerrier', 0, 1, 1);
    const araignee = poser(e, 'jeton-araignee', 0, 5, 1);
    poser(e, 'empereur', 0, 3, 0, 'vrai');
    poser(e, 'jeton-araignee', 1, 5, 6);
    e = jouer(e, { type: 'activer', joueur: 0, source: mage.uid });
    // Ni lui-même, ni un Empereur, ni un pion adverse.
    expect(e.decision!.options.map((o) => ('pion' in o ? o.pion : null)).sort()).toEqual([guerrier.uid, araignee.uid].sort());
    e = choisir(e, option(e, { pion: guerrier.uid }));
    expect(pion(e, guerrier.uid)).toBeUndefined();
    expect(pion(e, mage.uid)!.atk).toBe(4);

    // Un allié tué par une Riposte compte ; un pion adverse éliminé, non.
    let f = positionVide('combat');
    const mage2 = poser(f, 'khim-tay-mage-des-cendres', 0, 0, 0);
    const fragile = poser(f, 'khim-tay-guerrier', 0, 3, 3);
    fixerStats(f, fragile, { pv: 1 });
    const geolier = poser(f, 'khim-tay-geolier', 1, 3, 4);
    const proie = poser(f, 'jeton-araignee', 1, 2, 2);
    f = jouer(f, { type: 'attaquer', joueur: 0, pion: fragile.uid, cible: { pion: geolier.uid } });
    expect(pion(f, fragile.uid)).toBeUndefined();
    expect(pion(f, mage2.uid)!.atk).toBe(4);
    f = jouer(f, { type: 'attaquer', joueur: 0, pion: mage2.uid, cible: { pion: proie.uid } });
    expect(pion(f, proie.uid)).toBeUndefined();
    expect(pion(f, mage2.uid)!.atk).toBe(4);
  });

  it("khim-tay-colosse-de-l-oracle : Blindé, Ancré ; tant qu'il vit, l'adversaire joue main révélée", () => {
    expect(stats('khim-tay-colosse-de-l-oracle')).toMatchObject({ atk: 1, pv: 8 });
    const e = positionVide('jeu');
    const colosse = poser(e, 'khim-tay-colosse-de-l-oracle', 0, 2, 1);
    expect(colosse.motsCles).toEqual(expect.arrayContaining(['Blindé', 'Ancré']));
    expect(vuePour(e, 0).joueurs[1].mainRevelee).toEqual(e.joueurs[1].main);
    expect(vuePour(e, 1).joueurs[0].mainRevelee).toBeNull(); // sa propre main n'est pas révélée
    expect(vuePour(e, null).joueurs[1].mainRevelee).toEqual(e.joueurs[1].main);
    e.pions = e.pions.filter((p) => p.uid !== colosse.uid);
    recalculer(e);
    expect(vuePour(e, 0).joueurs[1].mainRevelee).toBeNull();

    // Blindé : 4 dégâts deviennent 3.
    let f = positionVide('combat');
    const adverse = poser(f, 'khim-tay-colosse-de-l-oracle', 1, 3, 4);
    const guerrier = poser(f, 'khim-tay-guerrier', 0, 3, 3);
    f = jouer(f, { type: 'attaquer', joueur: 0, pion: guerrier.uid, cible: { pion: adverse.uid } });
    expect(pion(f, adverse.uid)!.pv).toBe(5);
    // Ancré : un effet adverse ne peut pas le déplacer (Fil du destin).
    const g = positionVide('jeu');
    const ancre = poser(g, 'khim-tay-colosse-de-l-oracle', 1, 3, 4);
    const a = poser(g, 'jeton-araignee', 1, 1, 5);
    const b = poser(g, 'khim-tay-archer', 1, 6, 4);
    const { etat } = jouerCarte(g, 'khim-tay-fil-du-destin');
    expect(etat.decision!.options).not.toContainEqual({ pion: ancre.uid });
    expect(etat.decision!.options.map((o) => ('pion' in o ? o.pion : null)).sort()).toEqual([a.uid, b.uid].sort());
  });

  it('khim-tay-tisseuse-de-toile : actif, échange de place avec une Araignée alliée, n\'importe où', () => {
    expect(stats('khim-tay-tisseuse-de-toile')).toMatchObject({ atk: 3, pv: 3 });
    let e = positionVide('actifs');
    const tisseuse = poser(e, 'khim-tay-tisseuse-de-toile', 0, 1, 1);
    const loin = poser(e, 'jeton-araignee', 0, 6, 5);
    const autre = poser(e, 'jeton-araignee', 0, 0, 6);
    poser(e, 'jeton-araignee', 1, 2, 5); // Araignée adverse
    poser(e, 'jeton-goule', 0, 4, 4); // autre jeton allié
    e = jouer(e, { type: 'activer', joueur: 0, source: tisseuse.uid });
    expect(e.decision!.options.map((o) => ('pion' in o ? o.pion : null)).sort()).toEqual([loin.uid, autre.uid].sort());
    e = choisir(e, option(e, { pion: loin.uid }));
    expect(pion(e, tisseuse.uid)).toMatchObject({ x: 6, y: 5 });
    expect(pion(e, loin.uid)).toMatchObject({ x: 1, y: 1 });
    // Sans Araignée alliée : refusé.
    const f = positionVide('actifs');
    const t2 = poser(f, 'khim-tay-tisseuse-de-toile', 0, 1, 1);
    refus(f, { type: 'activer', joueur: 0, source: t2.uid });
  });

  it("khim-tay-interdit : l'adversaire ne peut pas piocher dans le deck choisi pendant ses 2 prochains tours", () => {
    let { etat: e } = jouerCarte(positionVide('jeu'), 'khim-tay-interdit');
    expect(e.decision?.joueur).toBe(0);
    e = choisir(e, option(e, { deck: 'hera' }));
    expect(decksAutorises(e, 1)).not.toContain('hera');
    expect(decksAutorises(e, 0)).toContain('hera');
    e = passerJusqua(e, 'pioche', 1);
    refus(e, { type: 'choisir_deck', joueur: 1, deck: 'hera' });
    e = passerJusqua(e, 'pioche', 0);
    expect(decksAutorises(e, 0)).toContain('hera');
    e = passerJusqua(e, 'pioche', 1); // 2e tour adverse
    refus(e, { type: 'choisir_deck', joueur: 1, deck: 'hera' });
    e = passerJusqua(passerJusqua(e, 'pioche', 0), 'pioche', 1); // 3e tour adverse : de nouveau permis
    expect(decksAutorises(e, 1)).toContain('hera');
    jouer(e, { type: 'choisir_deck', joueur: 1, deck: 'hera' });
  });

  it("khim-tay-effacement : l'adversaire défausse 2 cartes au hasard", () => {
    const e = positionVide('jeu');
    const main = structuredClone(e.joueurs[1].main);
    expect(main).toHaveLength(3);
    const { etat } = jouerCarte(e, 'khim-tay-effacement');
    expect(etat.decision).toBeNull();
    expect(etat.joueurs[1].main).toHaveLength(1);
    const defaussees = etat.joueurs[1].cimetiere;
    expect(defaussees).toHaveLength(2);
    expect([...defaussees, ...etat.joueurs[1].main].map((c) => c.uid).sort()).toEqual(main.map((c) => c.uid).sort());
    // Main adverse vide : refusé.
    const vide = positionVide('jeu');
    vide.joueurs[1].main = [];
    const uid = donnerCarte(vide, 0, 'khim-tay-effacement');
    vide.joueurs[0].faveurs.khim_tay = 3;
    refus(vide, { type: 'jouer_carte', joueur: 0, carte: uid });
  });

  it('khim-tay-grand-tribut : la prochaine carte jouée ce tour coûte 3 faveurs de moins, de n\'importe quel deck', () => {
    let e = positionVide('jeu');
    const colosse = donnerCarte(e, 0, 'khim-tay-colosse-de-l-oracle'); // 2 Khim Tay + 2 Filitus
    const douaniere = donnerCarte(e, 0, 'khim-tay-douaniere-de-naa-dry'); // 2 Khim Tay
    const mage = donnerCarte(e, 0, 'khim-tay-mage-de-la-mort'); // 4 Khim Tay
    e = jouerCarte(e, 'khim-tay-grand-tribut').etat;
    const c = (uid: string) => e.joueurs[0].main.find((x) => x.uid === uid)!;
    expect(totalFaveurs(coutCarte(e, 0, c(colosse)))).toBe(1);
    expect(coutCarte(e, 0, c(douaniere)).faveurs).toEqual({ khim_tay: 0 }); // minimum 0
    const cout = coutCarte(e, 0, c(colosse));
    e.joueurs[0].faveurs = { khim_tay: 0, hera: 0, filitus: 0, renanda: 0, ...cout.faveurs };
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: colosse, case: { x: 0, y: 0 } });
    expect(pionsDe(e, 'khim-tay-colosse-de-l-oracle')).toHaveLength(1);
    expect(coutCarte(e, 0, c(mage)).faveurs).toEqual({ khim_tay: 4 }); // seule la carte suivante en profite
    // Non utilisée, la réduction s'arrête à la fin du tour.
    let f = jouerCarte(positionVide('jeu'), 'khim-tay-grand-tribut').etat;
    const m2 = donnerCarte(f, 0, 'khim-tay-mage-de-la-mort');
    expect(coutCarte(f, 0, carte(m2, 'khim-tay-mage-de-la-mort')).faveurs).toEqual({ khim_tay: 1 });
    f = passerJusqua(f, 'jeu', 1);
    expect(coutCarte(f, 0, carte(m2, 'khim-tay-mage-de-la-mort')).faveurs).toEqual({ khim_tay: 4 });
  });

  it('khim-tay-resurrection-noire : invoque gratuitement un pion de votre cimetière sur votre zone de déploiement', () => {
    const e = positionVide('jeu');
    e.joueurs[0].cimetiere = [carte('cim1', 'khim-tay-toile'), carte('cim2', 'khim-tay-guerrier'), carte('cim3', 'khim-tay-archer')];
    e.joueurs[1].cimetiere = [carte('adv1', 'khim-tay-chevalier')];
    let { etat } = jouerCarte(e, 'khim-tay-resurrection-noire');
    expect(etat.joueurs[0].faveurs.khim_tay).toBe(0);
    // Les pions de son propre cimetière seulement (pas le sort, pas le cimetière adverse).
    expect(etat.decision!.options.map((o) => ('carte' in o ? o.carte.uid : null))).toEqual(['cim2', 'cim3']);
    etat = choisir(etat, option(etat, { carte: 'cim3' }));
    expect(etat.decision!.options.every((o) => 'case' in o && o.case.y <= 1)).toBe(true);
    etat = choisir(etat, option(etat, { case: { x: 5, y: 0 } }));
    const archer = pionsDe(etat, 'khim-tay-archer', 0);
    expect(archer).toEqual([expect.objectContaining({ x: 5, y: 0, atk: 2, pv: 1, carte: { uid: 'cim3', modele: 'khim-tay-archer' } })]);
    expect(etat.joueurs[0].cimetiere.map((c) => c.uid)).not.toContain('cim3');
    expect(etat.joueurs[0].cimetiere.map((c) => c.modele)).toContain('khim-tay-resurrection-noire');
    // Aucun pion au cimetière : refusé.
    const vide = positionVide('jeu');
    vide.joueurs[0].cimetiere = [carte('cim1', 'khim-tay-toile')];
    const uid = donnerCarte(vide, 0, 'khim-tay-resurrection-noire');
    vide.joueurs[0].faveurs.khim_tay = 4;
    refus(vide, { type: 'jouer_carte', joueur: 0, carte: uid });
  });

  it('khim-tay-couvee : invoque 4 Araignées sur votre zone de déploiement', () => {
    const e = positionVide('jeu');
    let { etat } = jouerCarte(e, 'khim-tay-couvee'); // 2 Khim Tay + 2 Héra
    expect(etat.joueurs[0].faveurs).toMatchObject({ khim_tay: 0, hera: 0 });
    etat = premieresOptions(etat);
    const araignees = pionsDe(etat, 'jeton-araignee');
    expect(araignees).toHaveLength(4);
    expect(araignees.every((p) => p.proprietaire === 0 && p.y <= 1)).toBe(true);
    expect(new Set(araignees.map((p) => `${p.x},${p.y}`)).size).toBe(4);
  });

  it('khim-tay-observatoire-de-khim-tay : produit 1 / 2 / 3 faveurs Khim Tay et montre la main adverse au début du tour', () => {
    for (const niveau of [1, 2, 3] as const) {
      let e = positionVide('jeu');
      poserBatiment(e, 'khim-tay-observatoire-de-khim-tay', 0, 3, niveau);
      e = passerJusqua(e, 'pioche', 0);
      const avant = e.joueurs[0].faveurs.khim_tay;
      e = jouer(e, { type: 'choisir_deck', joueur: 0, deck: 'hera' }, { type: 'garder_carte', joueur: 0, index: 0 });
      expect(e.joueurs[0].faveurs.khim_tay).toBe(avant + niveau);
      expect(e.decision).toMatchObject({ joueur: 0, cartes: e.joueurs[1].main });
      const { etat, evenements } = jouerAvec(e, { type: 'choisir', joueur: 0, option: 0 });
      expect(evenements).toContainEqual({ type: 'main_regardee', joueur: 0, cible: 1 });
      expect(etat.phase).toBe('jeu');
      expect(etat.decision).toBeNull();
    }
  });

  it('khim-tay-archives-de-naa-dry : produit 1 / 2 / 3 $ ; actif : payer 3 $ pour reprendre la dernière carte du cimetière', () => {
    for (const niveau of [1, 2, 3] as const) {
      const e = positionVide('jeu');
      poserBatiment(e, 'khim-tay-archives-de-naa-dry', 0, 1, niveau);
      expect(production(e)).toMatchObject({ dollars: niveau, khim_tay: 0 });
    }
    const f = positionVide('actifs');
    const archives = poserBatiment(f, 'khim-tay-archives-de-naa-dry', 0, 1);
    f.joueurs[0].cimetiere = [carte('cim1', 'khim-tay-toile'), carte('cim2', 'khim-tay-guerrier')];
    f.joueurs[0].dollars = 2;
    refus(f, { type: 'activer', joueur: 0, source: archives.uid });
    f.joueurs[0].dollars = 5;
    const r = jouer(f, { type: 'activer', joueur: 0, source: archives.uid });
    expect(r.decision).toBeNull();
    expect(r.joueurs[0].dollars).toBe(2);
    expect(r.joueurs[0].main.at(-1)).toEqual(carte('cim2', 'khim-tay-guerrier'));
    expect(r.joueurs[0].cimetiere).toEqual([carte('cim1', 'khim-tay-toile')]);
    // Cimetière vide : refusé.
    const g = positionVide('actifs');
    const a2 = poserBatiment(g, 'khim-tay-archives-de-naa-dry', 0, 1);
    g.joueurs[0].cimetiere = [];
    g.joueurs[0].dollars = 5;
    refus(g, { type: 'activer', joueur: 0, source: a2.uid });
  });

  it("khim-tay-sanctuaire-des-voiles : produit des faveurs Khim Tay ou Filitus ; actif : Camouflage jusqu'à votre prochain tour", () => {
    let e = positionVide('jeu');
    const sanctuaire = poserBatiment(e, 'khim-tay-sanctuaire-des-voiles', 0, 5, 2);
    e = passerJusqua(e, 'pioche', 0);
    e = jouer(e, { type: 'choisir_deck', joueur: 0, deck: 'hera' }, { type: 'garder_carte', joueur: 0, index: 0 });
    expect(e.phase).toBe('production');
    expect(e.productionEnAttente).toEqual([{ batiment: sanctuaire.uid, valeur: 2, decks: ['khim_tay', 'filitus'] }]);
    const avant = e.joueurs[0].faveurs.filitus;
    e = jouer(e, { type: 'choisir_production', joueur: 0, batiment: sanctuaire.uid, deck: 'filitus' });
    expect(e.joueurs[0].faveurs.filitus).toBe(avant + 2);

    let f = positionVide('actifs');
    const s2 = poserBatiment(f, 'khim-tay-sanctuaire-des-voiles', 0, 5);
    const guerrier = poser(f, 'khim-tay-guerrier', 0, 2, 1);
    const araignee = poser(f, 'jeton-araignee', 0, 6, 1);
    f = jouer(f, { type: 'activer', joueur: 0, source: s2.uid });
    f = choisir(f, option(f, { pion: guerrier.uid }));
    expect(pion(f, guerrier.uid)!.motsCles).toContain('Camouflage');
    // Pendant le tour adverse, le pion camouflé ne peut pas être visé par un sort adverse.
    f = passerJusqua(f, 'jeu', 1);
    expect(pion(f, guerrier.uid)!.motsCles).toContain('Camouflage');
    const silence = donnerCarte(f, 1, 'khim-tay-silence');
    f.joueurs[1].faveurs.khim_tay = 5;
    f = jouer(f, { type: 'jouer_carte', joueur: 1, carte: silence });
    expect(f.decision).toBeNull(); // seule cible possible : l'Araignée
    expect(pion(f, araignee.uid)!.silence).toBe(true);
    expect(pion(f, guerrier.uid)!.silence).toBe(false);
    f = passerJusqua(f, 'pioche', 0);
    expect(pion(f, guerrier.uid)!.motsCles).not.toContain('Camouflage');
  });

  it('khim-tay-carrefour-des-destins : produit des faveurs Khim Tay ou Renanda ; actif : échange la position de deux de vos pions', () => {
    let e = positionVide('jeu');
    const carrefour = poserBatiment(e, 'khim-tay-carrefour-des-destins', 0, 2, 3);
    e = passerJusqua(e, 'pioche', 0);
    e = jouer(e, { type: 'choisir_deck', joueur: 0, deck: 'hera' }, { type: 'garder_carte', joueur: 0, index: 0 });
    expect(e.productionEnAttente).toEqual([{ batiment: carrefour.uid, valeur: 3, decks: ['khim_tay', 'renanda'] }]);
    const avant = e.joueurs[0].faveurs.renanda;
    e = jouer(e, { type: 'choisir_production', joueur: 0, batiment: carrefour.uid, deck: 'renanda' });
    expect(e.joueurs[0].faveurs.renanda).toBe(avant + 3);

    let f = positionVide('actifs');
    const c2 = poserBatiment(f, 'khim-tay-carrefour-des-destins', 0, 2);
    const guerrier = poser(f, 'khim-tay-guerrier', 0, 1, 1);
    const archer = poser(f, 'khim-tay-archer', 0, 5, 3);
    const empereur = poser(f, 'empereur', 0, 3, 0, 'vrai');
    poser(f, 'jeton-araignee', 1, 4, 6);
    f = jouer(f, { type: 'activer', joueur: 0, source: c2.uid });
    expect(f.decision!.options.map((o) => ('pion' in o ? o.pion : null)).sort()).toEqual([guerrier.uid, archer.uid].sort());
    expect(f.decision!.options).not.toContainEqual({ pion: empereur.uid });
    f = choisir(f, option(f, { pion: guerrier.uid }));
    expect(f.decision).toBeNull();
    expect(pion(f, guerrier.uid)).toMatchObject({ x: 5, y: 3 });
    expect(pion(f, archer.uid)).toMatchObject({ x: 1, y: 1 });
  });
});

describe('Khim Tay : cartes épiques', () => {
  it('khim-tay-dalpha-enfant-de-la-destruction : Rayon X, Camouflage, Explosif', () => {
    expect(stats('khim-tay-dalpha-enfant-de-la-destruction')).toMatchObject({ atk: 5, pv: 3 });
    let e = positionVide('combat');
    const dalpha = poser(e, 'khim-tay-dalpha-enfant-de-la-destruction', 0, 0, 0);
    expect(dalpha.motsCles).toEqual(expect.arrayContaining(['Rayon X', 'Camouflage', 'Explosif']));
    const interpose = poser(e, 'jeton-araignee', 0, 1, 1);
    const cible = poser(e, 'khim-tay-guerrier', 1, 4, 4);
    const voisinAdverse = poser(e, 'jeton-araignee', 1, 4, 5);
    const voisinAllie = poser(e, 'jeton-araignee', 0, 5, 4);
    const loin = poser(e, 'jeton-araignee', 1, 6, 6);
    expect(ciblesPossibles(e, dalpha.uid).pions.sort()).toEqual([cible.uid, loin.uid].sort());
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: dalpha.uid, cible: { pion: cible.uid } });
    expect(pion(e, cible.uid)).toBeUndefined();
    expect(pion(e, voisinAdverse.uid)).toBeUndefined();
    expect(pion(e, voisinAllie.uid)).toBeUndefined(); // Explosif touche aussi les alliés
    expect(pion(e, interpose.uid)).toBeDefined();
    expect(pion(e, loin.uid)).toBeDefined();
    // Camouflage : un sort adverse ne peut pas la viser.
    const f = positionVide('jeu');
    const d2 = poser(f, 'khim-tay-dalpha-enfant-de-la-destruction', 1, 3, 5);
    const a = poser(f, 'jeton-araignee', 1, 2, 5);
    const allie = poser(f, 'khim-tay-guerrier', 0, 1, 1);
    const { etat } = jouerCarte(f, 'khim-tay-silence');
    expect(etat.decision!.options.map((o) => ('pion' in o ? o.pion : null)).sort()).toEqual([a.uid, allie.uid].sort());
    expect(etat.decision!.options).not.toContainEqual({ pion: d2.uid });
  });

  it("khim-tay-lila-l-enfant-perdue : vos pions Créature ont +2 ATK ; actif : 3 Araignées sur votre zone de déploiement", () => {
    expect(stats('khim-tay-lila-l-enfant-perdue')).toMatchObject({ atk: 1, pv: 2 });
    let e = positionVide('actifs');
    const lila = poser(e, 'khim-tay-lila-l-enfant-perdue', 0, 2, 1);
    const allie = poser(e, 'jeton-araignee', 0, 5, 1);
    const adverse = poser(e, 'jeton-araignee', 1, 5, 6);
    const guerrier = poser(e, 'khim-tay-guerrier', 0, 6, 1);
    expect(pion(e, allie.uid)!.atk).toBe(3);
    expect(pion(e, adverse.uid)!.atk).toBe(1);
    expect(pion(e, guerrier.uid)!.atk).toBe(4);
    expect(pion(e, lila.uid)!.atk).toBe(1);
    e = jouer(e, { type: 'activer', joueur: 0, source: lila.uid });
    e = premieresOptions(e);
    const araignees = pionsDe(e, 'jeton-araignee', 0);
    expect(araignees).toHaveLength(4);
    expect(araignees.every((p) => p.atk === 3 && p.y <= 1)).toBe(true);
    // Sans Lila, le bonus disparaît.
    e.pions = e.pions.filter((p) => p.uid !== lila.uid);
    recalculer(e);
    expect(pionsDe(e, 'jeton-araignee', 0).every((p) => p.atk === 1)).toBe(true);
  });

  it('khim-tay-saa-vie : coûte 1 faveur de moins par carte de votre cimetière ; actif : reprendre une carte du cimetière', () => {
    expect(stats('khim-tay-saa-vie')).toMatchObject({ atk: 5, pv: 6 });
    let e = positionVide('jeu');
    const saa = donnerCarte(e, 0, 'khim-tay-saa-vie');
    const c = carte(saa, 'khim-tay-saa-vie');
    e.joueurs[0].cimetiere = [];
    expect(coutCarte(e, 0, c).faveurs).toEqual({ khim_tay: 8 });
    e.joueurs[0].cimetiere = [carte('cim1', 'khim-tay-toile'), carte('cim2', 'khim-tay-guerrier'), carte('cim3', 'khim-tay-archer')];
    expect(coutCarte(e, 0, c).faveurs).toEqual({ khim_tay: 5 });
    // Le cimetière adverse ne compte pas.
    e.joueurs[1].cimetiere = [carte('adv1', 'khim-tay-toile')];
    expect(coutCarte(e, 0, c).faveurs).toEqual({ khim_tay: 5 });
    e.joueurs[0].faveurs.khim_tay = 4;
    refus(e, { type: 'jouer_carte', joueur: 0, carte: saa, case: { x: 2, y: 1 } });
    e.joueurs[0].faveurs.khim_tay = 5;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: saa, case: { x: 2, y: 1 } });
    expect(e.joueurs[0].faveurs.khim_tay).toBe(0);
    // Minimum 0.
    const f = positionVide('jeu');
    f.joueurs[0].cimetiere = Array.from({ length: 10 }, (_, i) => carte(`cim${i}`, 'khim-tay-toile'));
    expect(coutCarte(f, 0, carte('x', 'khim-tay-saa-vie')).faveurs).toEqual({ khim_tay: 0 });

    // Actif.
    let g = positionVide('actifs');
    const pionSaa = poser(g, 'khim-tay-saa-vie', 0, 2, 1);
    g.joueurs[0].cimetiere = [carte('cim1', 'khim-tay-toile'), carte('cim2', 'khim-tay-guerrier')];
    g = jouer(g, { type: 'activer', joueur: 0, source: pionSaa.uid });
    g = choisir(g, option(g, { carte: 'cim1' }));
    expect(g.joueurs[0].main.at(-1)).toEqual(carte('cim1', 'khim-tay-toile'));
    expect(g.joueurs[0].cimetiere).toEqual([carte('cim2', 'khim-tay-guerrier')]);
  });

  it("khim-tay-za-lelelele : vos pions ignorent les cases infectées ; actif : infecte les 4 cases autour d'un pion adverse à portée", () => {
    expect(stats('khim-tay-za-lelelele')).toMatchObject({ atk: 4, pv: 4 });
    let e = positionVide('actifs');
    const za = poser(e, 'khim-tay-za-lelelele', 0, 3, 3);
    const visee = poser(e, 'khim-tay-guerrier', 1, 3, 5); // à 2 cases
    const autre = poser(e, 'khim-tay-archer', 1, 1, 3); // à 2 cases
    poser(e, 'jeton-araignee', 1, 6, 3); // hors de portée
    poser(e, 'khim-tay-guerrier', 0, 5, 3); // allié à portée
    e = jouer(e, { type: 'activer', joueur: 0, source: za.uid });
    expect(e.decision!.options.map((o) => ('pion' in o ? o.pion : null)).sort()).toEqual([visee.uid, autre.uid].sort());
    e = choisir(e, option(e, { pion: visee.uid }));
    // La case (3,6) est dans la zone de déploiement adverse : elle ne peut pas être infectée.
    const tri = (cs: { x: number; y: number }[]) => [...cs].sort((a, b) => a.x - b.x || a.y - b.y);
    expect(tri(e.casesInfectees)).toEqual(tri([{ x: 2, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 4 }]));

    // Immunité : un pion allié entre sur une case infectée sans perdre de PV, contrairement à un pion sans Za'lelelele.
    for (const avecZa of [true, false]) {
      let f = positionVide('combat');
      if (avecZa) poser(f, 'khim-tay-za-lelelele', 0, 0, 3);
      const guerrier = poser(f, 'khim-tay-guerrier', 0, 2, 1);
      f.casesInfectees = [{ x: 2, y: 2 }];
      f = jouer(f, { type: 'deplacer', joueur: 0, pion: guerrier.uid, vers: { x: 2, y: 2 } });
      expect(pion(f, guerrier.uid)!.pv).toBe(avecZa ? 3 : 2);
    }
  });

  it("khim-tay-sarar : Camouflage ; actif : la prochaine carte jouée ce tour est gratuite, signalé sans effet utile", () => {
    expect(stats('khim-tay-sarar')).toMatchObject({ atk: 3, pv: 3 });
    const e = positionVide('actifs');
    const sarar = poser(e, 'khim-tay-sarar', 0, 3, 1);
    expect(sarar.motsCles).toContain('Camouflage');
    e.joueurs[0].main = [];
    const geolier = carte(donnerCarte(e, 0, 'khim-tay-geolier'), 'khim-tay-geolier');
    const mercenaire = carte(donnerCarte(e, 0, 'universelles-mercenaire'), 'universelles-mercenaire');
    const r = jouerAvec(e, { type: 'activer', joueur: 0, source: sarar.uid });
    expect(r.evenements).toContainEqual(expect.objectContaining({ type: 'sans_effet_utile', modele: 'khim-tay-sarar' }));
    expect(coutCarte(r.etat, 0, geolier)).toEqual({ dollars: 0, faveurs: {} });
    expect(coutCarte(r.etat, 0, mercenaire)).toEqual({ dollars: 0, faveurs: {} });
    const suite = passerJusqua(r.etat, 'jeu', 1);
    expect(coutCarte(suite, 0, geolier)).toEqual({ dollars: 0, faveurs: { khim_tay: 1, filitus: 1 } });
    expect(coutCarte(suite, 0, mercenaire)).toEqual({ dollars: 2, faveurs: {} });
  });

  it("khim-tay-servitrice-de-khim-tay : à son arrivée, gagne les passifs et l'actif d'un pion allié ou adverse", () => {
    expect(stats('khim-tay-servitrice-de-khim-tay')).toMatchObject({ atk: 6, pv: 1 });
    // Copie de Lila (adverse) : son aura profite aux Créatures de la Servitrice, et son actif devient le sien.
    let e = positionVide('jeu');
    const lila = poser(e, 'khim-tay-lila-l-enfant-perdue', 1, 2, 6);
    const araignee = poser(e, 'jeton-araignee', 0, 5, 1);
    const araigneeAdverse = poser(e, 'jeton-araignee', 1, 6, 6);
    expect(pion(e, araignee.uid)!.atk).toBe(1);
    e = jouerCarte(e, 'khim-tay-servitrice-de-khim-tay', { case: { x: 3, y: 1 } }).etat;
    const servitrice = pionsDe(e, 'khim-tay-servitrice-de-khim-tay')[0];
    expect(e.decision!.options.map((o) => ('pion' in o ? o.pion : null)).sort()).toEqual([lila.uid, araignee.uid, araigneeAdverse.uid].sort());
    e = choisir(e, option(e, { pion: lila.uid }));
    expect(pion(e, araignee.uid)!.atk).toBe(3);
    expect(pion(e, araigneeAdverse.uid)!.atk).toBe(3); // aura de la vraie Lila
    expect(raisonNePeutPasActiver({ ...e, phase: 'actifs' }, servitrice.uid)).toBeNull();
    e = jouer(e, { type: 'passer', joueur: 0 }, { type: 'passer', joueur: 0 }, { type: 'activer', joueur: 0, source: servitrice.uid });
    e = premieresOptions(e);
    expect(pionsDe(e, 'jeton-araignee', 0)).toHaveLength(4);
    // La copie est permanente : elle reste quand Lila disparaît.
    e.pions = e.pions.filter((p) => p.uid !== lila.uid);
    recalculer(e);
    expect(pion(e, araignee.uid)!.atk).toBe(3);

    // Copie des mots-clés innés (Geôlier : Magnétique, Riposte).
    let f = positionVide('jeu');
    const geolier = poser(f, 'khim-tay-geolier', 1, 3, 5);
    f = jouerCarte(f, 'khim-tay-servitrice-de-khim-tay', { case: { x: 3, y: 1 } }).etat;
    expect(f.decision).toBeNull(); // un seul autre pion : choisi d'office
    const s2 = pionsDe(f, 'khim-tay-servitrice-de-khim-tay')[0];
    expect(s2.motsCles).toEqual(expect.arrayContaining(['Magnétique', 'Riposte']));
    expect(pion(f, geolier.uid)!.motsCles).toEqual(expect.arrayContaining(['Magnétique', 'Riposte']));

    // Copie d'un passif « quand il élimine » (Inquisiteur : +3 $).
    let g = positionVide('jeu');
    poser(g, 'khim-tay-inquisiteur', 0, 0, 0);
    g = jouerCarte(g, 'khim-tay-servitrice-de-khim-tay', { case: { x: 3, y: 1 } }).etat;
    const s3 = pionsDe(g, 'khim-tay-servitrice-de-khim-tay')[0];
    const proie = poser(g, 'jeton-araignee', 1, 3, 2);
    g = jouer(g, { type: 'passer', joueur: 0 });
    const dollars = g.joueurs[0].dollars;
    g = jouer(g, { type: 'attaquer', joueur: 0, pion: s3.uid, cible: { pion: proie.uid } });
    expect(pion(g, proie.uid)).toBeUndefined();
    expect(g.joueurs[0].dollars).toBe(dollars + 3);

    // Copie d'un passif « à sa mort » (Chevalier des ombres : sa case est détruite).
    let h = positionVide('jeu');
    poser(h, 'khim-tay-chevalier-des-ombres', 0, 0, 0);
    h = jouerCarte(h, 'khim-tay-servitrice-de-khim-tay', { case: { x: 3, y: 1 } }).etat;
    const s4 = pionsDe(h, 'khim-tay-servitrice-de-khim-tay')[0];
    const riposteur = poser(h, 'khim-tay-geolier', 1, 3, 2);
    h = jouer(h, { type: 'passer', joueur: 0 }, { type: 'attaquer', joueur: 0, pion: s4.uid, cible: { pion: riposteur.uid } });
    expect(pion(h, s4.uid)).toBeUndefined(); // tuée par la Riposte (1 PV)
    expect(h.casesDetruites).toContainEqual({ x: 3, y: 1 });
  });

  it("khim-tay-vigie-de-l-empire : Rayon X ; peut attaquer une case vide, qui est alors détruite", () => {
    expect(stats('khim-tay-vigie-de-l-empire')).toMatchObject({ atk: 4, pv: 1 });
    let e = positionVide('combat');
    const vigie = poser(e, 'khim-tay-vigie-de-l-empire', 0, 3, 1);
    expect(vigie.motsCles).toContain('Rayon X');
    const allie = poser(e, 'khim-tay-guerrier', 0, 3, 2);
    const adverse = poser(e, 'jeton-araignee', 1, 3, 5);
    const archer = poser(e, 'khim-tay-archer', 0, 5, 4);
    const cibleArcher = poser(e, 'jeton-araignee', 1, 1, 4);
    const cibles = ciblesPossibles(e, vigie.uid);
    expect(cibles.pions).toEqual([adverse.uid]); // au travers de l'allié
    const tri = (cs: { x: number; y: number }[]) => [...cs].sort((a, b) => a.x - b.x || a.y - b.y);
    expect(tri(cibles.cases)).toEqual(tri([
      { x: 3, y: 0 }, { x: 3, y: 3 }, { x: 3, y: 4 }, { x: 3, y: 6 }, { x: 3, y: 7 },
      { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }, { x: 4, y: 1 }, { x: 5, y: 1 }, { x: 6, y: 1 }, { x: 7, y: 1 },
    ]));
    refus(e, { type: 'attaquer', joueur: 0, pion: vigie.uid, cible: { case: { x: 3, y: 5 } } }); // case occupée
    refus(e, { type: 'attaquer', joueur: 0, pion: vigie.uid, cible: { case: { x: 4, y: 4 } } }); // hors de la ligne de tir
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: vigie.uid, cible: { case: { x: 3, y: 4 } } });
    expect(e.casesDetruites).toEqual([{ x: 3, y: 4 }]);
    expect(pion(e, vigie.uid)!.attaques).toBe(1);
    refus(e, { type: 'attaquer', joueur: 0, pion: vigie.uid, cible: { case: { x: 3, y: 3 } } }); // une seule attaque
    // La case détruite bloque les déplacements, pas la ligne de tir.
    expect(deplacementsPossibles(e, allie.uid)).toContainEqual({ x: 3, y: 3 });
    expect(deplacementsPossibles(e, allie.uid)).not.toContainEqual({ x: 3, y: 4 });
    expect(ciblesPossibles(e, archer.uid).pions).toEqual([cibleArcher.uid]);
    // Une case déjà détruite n'est plus une cible.
    const f = structuredClone(e);
    f.pions.find((p) => p.uid === vigie.uid)!.attaques = 0;
    expect(ciblesPossibles(f, vigie.uid).cases).not.toContainEqual({ x: 3, y: 4 });
  });

  it("khim-tay-verite-nue : l'adversaire révèle lequel de ses Empereurs est le vrai", () => {
    const e = positionVide('jeu');
    const vrai = poser(e, 'empereur', 1, 3, 7, 'vrai');
    const faux = poser(e, 'empereur', 1, 4, 7, 'faux');
    const monVrai = poser(e, 'empereur', 0, 3, 0, 'vrai');
    poser(e, 'empereur', 0, 4, 0, 'faux');
    const vue = (etat: Etat, moi: IdJoueur | null, uid: string) => vuePour(etat, moi).pions.find((p) => p.uid === uid)!.empereur;
    expect(vue(e, 0, vrai.uid)).toBe('inconnu');
    const { etat, evenements } = jouerCarte(e, 'khim-tay-verite-nue');
    expect(evenements).toContainEqual({ type: 'empereur_revele', joueur: 1, pion: vrai.uid });
    expect(vue(etat, 0, vrai.uid)).toBe('vrai');
    expect(vue(etat, 0, faux.uid)).toBe('faux');
    // Les Empereurs du lanceur restent cachés à l'adversaire.
    expect(vue(etat, 1, monVrai.uid)).toBe('inconnu');
  });

  it("khim-tay-grand-oubli : l'adversaire défausse toute sa main, puis pioche 3 cartes dans des decks aléatoires", () => {
    const e = positionVide('jeu');
    donnerCarte(e, 1, 'khim-tay-toile');
    const main = structuredClone(e.joueurs[1].main);
    expect(main).toHaveLength(4);
    const tailleDecks = Object.values(e.decks).reduce((s, d) => s + d.length, 0);
    const { etat } = jouerCarte(e, 'khim-tay-grand-oubli');
    expect(etat.decision).toBeNull();
    expect(etat.joueurs[1].cimetiere.map((c) => c.uid).sort()).toEqual(main.map((c) => c.uid).sort());
    expect(etat.joueurs[1].main).toHaveLength(3);
    expect(etat.joueurs[1].main.some((c) => main.some((m) => m.uid === c.uid))).toBe(false);
    expect(Object.values(etat.decks).reduce((s, d) => s + d.length, 0)).toBe(tailleDecks - 3);
  });

  it('khim-tay-eclipse : plus personne ne peut piocher dans le deck choisi, jusqu\'à la fin de la partie', () => {
    let { etat: e } = jouerCarte(positionVide('jeu'), 'khim-tay-eclipse'); // 2 Khim Tay + 2 Héra + 2 Renanda
    expect(e.joueurs[0].faveurs).toMatchObject({ khim_tay: 0, hera: 0, renanda: 0 });
    e = choisir(e, option(e, { deck: 'filitus' }));
    for (let i = 0; i < 3; i++) {
      e = passerJusqua(e, 'pioche', 1);
      refus(e, { type: 'choisir_deck', joueur: 1, deck: 'filitus' });
      e = passerJusqua(e, 'pioche', 0);
      refus(e, { type: 'choisir_deck', joueur: 0, deck: 'filitus' });
      expect(decksAutorises(e, 0)).toEqual(['khim_tay', 'hera', 'renanda']);
    }
  });

  it.todo('khim-tay-pacte-des-trois : à tester après les réponses de Julian du 10/12');

  it('khim-tay-trone-de-khim-tay : produit 1 / 2 / 3 faveurs Khim Tay ; vos cartes Khim Tay coûtent 1 faveur de moins', () => {
    for (const niveau of [1, 2, 3] as const) {
      const e = positionVide('jeu');
      poserBatiment(e, 'khim-tay-trone-de-khim-tay', 0, 4, niveau);
      expect(production(e)).toMatchObject({ khim_tay: niveau, dollars: 0 });
    }
    const e = positionVide('jeu');
    poserBatiment(e, 'khim-tay-trone-de-khim-tay', 0, 4);
    const cout = (j: IdJoueur, id: string) => coutCarte(e, j, carte(`t-${id}`, id));
    expect(cout(0, 'khim-tay-mage-de-la-mort').faveurs).toEqual({ khim_tay: 3 });
    expect(cout(0, 'khim-tay-geolier').faveurs).toEqual({ khim_tay: 0, filitus: 1 });
    expect(cout(0, 'khim-tay-observatoire-de-khim-tay')).toEqual({ dollars: 2, faveurs: { khim_tay: 1 } });
    // Hybride d'un autre deck qui coûte une faveur Khim Tay : réduit aussi (interprétation retenue).
    expect(cout(0, 'hera-charnier').faveurs).toEqual({ hera: 1, khim_tay: 0 });
    // Sans faveur Khim Tay dans son coût : inchangé. Les cartes adverses : inchangées.
    expect(cout(0, 'hera-saignee').faveurs).toEqual({ hera: 1 });
    expect(cout(0, 'khim-tay-guerrier').faveurs).toEqual({});
    expect(cout(1, 'khim-tay-mage-de-la-mort').faveurs).toEqual({ khim_tay: 4 });
    // Le coût réduit est bien celui payé.
    const uid = donnerCarte(e, 0, 'khim-tay-mage-de-la-mort');
    e.joueurs[0].faveurs.khim_tay = 3;
    const r = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 0, y: 0 } });
    expect(r.joueurs[0].faveurs.khim_tay).toBe(0);
  });

  it('khim-tay-pantheon-des-cendres : produit 1 / 2 / 3 $ ; actif : invoque un pion du cimetière coûtant au plus 2 × le niveau', () => {
    for (const niveau of [1, 2, 3] as const) {
      const e = positionVide('jeu');
      poserBatiment(e, 'khim-tay-pantheon-des-cendres', 0, 6, niveau);
      expect(production(e)).toMatchObject({ dollars: niveau, khim_tay: 0 });
    }
    const cimetiere = [
      carte('cim1', 'khim-tay-toile'), carte('cim2', 'khim-tay-guerrier'), carte('cim3', 'khim-tay-geolier'),
      carte('cim4', 'khim-tay-mage-de-la-mort'), carte('cim5', 'khim-tay-dalpha-enfant-de-la-destruction'),
    ];
    // Niveau 1 : coût 2 au plus (Guerrier 0, Geôlier 1 + 1).
    let e = positionVide('actifs');
    const p1 = poserBatiment(e, 'khim-tay-pantheon-des-cendres', 0, 6);
    e.joueurs[0].cimetiere = structuredClone(cimetiere);
    e = jouer(e, { type: 'activer', joueur: 0, source: p1.uid });
    expect(e.decision!.options.map((o) => ('carte' in o ? o.carte.uid : null))).toEqual(['cim2', 'cim3']);
    e = choisir(e, option(e, { carte: 'cim3' }));
    e = choisir(e, option(e, { case: { x: 6, y: 1 } }));
    expect(pionsDe(e, 'khim-tay-geolier', 0)).toEqual([expect.objectContaining({ x: 6, y: 1, carte: { uid: 'cim3', modele: 'khim-tay-geolier' } })]);
    expect(e.joueurs[0].cimetiere.map((c) => c.uid)).toEqual(['cim1', 'cim2', 'cim4', 'cim5']);
    expect(raisonNePeutPasActiver(e, p1.uid)).toMatch(/déjà utilisé/);
    // Niveau 2 : coût 4 au plus (Mage de la mort compris, pas Dalpha).
    let f = positionVide('actifs');
    const p2 = poserBatiment(f, 'khim-tay-pantheon-des-cendres', 0, 6, 2);
    f.joueurs[0].cimetiere = structuredClone(cimetiere);
    f = jouer(f, { type: 'activer', joueur: 0, source: p2.uid });
    expect(f.decision!.options.map((o) => ('carte' in o ? o.carte.uid : null))).toEqual(['cim2', 'cim3', 'cim4']);
    // Aucun pion assez bon marché : refusé.
    const g = positionVide('actifs');
    const p3 = poserBatiment(g, 'khim-tay-pantheon-des-cendres', 0, 6);
    g.joueurs[0].cimetiere = [carte('cim4', 'khim-tay-mage-de-la-mort'), carte('cim1', 'khim-tay-toile')];
    refus(g, { type: 'activer', joueur: 0, source: p3.uid });
  });
});
