// Un test par carte rare ou épique du deck Khim Tay : chaque effet (data/effets/khim-tay.json) produit ce que dit la carte.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { recalculer } from '../../src/moteur/derive.ts';
import {
  appliquer, ciblesPossibles, coutCarte, deplacementsPossibles, joueurAttendu, raisonNePeutPasActiver,
} from '../../src/moteur/partie.ts';
import { vuePour } from '../../src/moteur/vue.ts';
import { retirerMorts } from '../../src/moteur/effets.ts';
import { ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Carte, Deck, Etat, Evenement, IdJoueur, MotCle, Phase } from '../../src/moteur/types.ts';
import { TEMOIN, choisir, donnerCarte, fixerStats, jouer, jouerAvec, option, pion, poser, poserBatiment, positionVide } from '../aide.ts';

const refus = (etat: Etat, action: Action) => expect(() => appliquer(etat, action)).toThrow(ErreurRegle);

/** Fait avancer la partie (pioche dans le premier deck autorisé, carte 0, passer) jusqu'à la phase et au joueur demandés. */
function passerJusqua(e: Etat, phase: Phase, joueur: IdJoueur): Etat {
  for (let garde = 0; garde < 60 && !(e.phase === phase && e.joueurActif === joueur); garde++) {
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

/** Mène la partie jusqu'au prochain tour du joueur 0 et mesure ce que sa pioche (deck Héra) et sa production lui rapportent. */
function production(e: Etat): { dollars: number; khim_tay: number; etat: Etat } {
  e = passerJusqua(e, 'pioche', 0);
  const avant = structuredClone(e.joueurs[0]);
  e = jouer(e, { type: 'piocher', joueur: 0 });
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
const carte = (uid: string, id: string): Carte => ({ uid, modele: id });
const pionsVises = (e: Etat) => e.decision!.options.map((o) => ('pion' in o ? o.pion : null)).sort();
/** Mène la partie jusqu'au tour suivant du joueur 0, au même moment du tour (un tour complet de chaque joueur). */
const tourSuivant = (e: Etat, phase: Phase): Etat => passerJusqua(passerJusqua(e, 'pioche', 1), phase, 0);
/** Donne Riposte à un pion posé pour le test. */
const avecRiposte = (e: Etat, uid: string) => { e.pions.find((p) => p.uid === uid)!.base.motsCles.push('Riposte'); recalculer(e); };
/** Les 12 mots-clés du jeu (tableau « Mots-clés » des règles). */
const MOTS_CLES: MotCle[] = ['Rapide', 'Riposte', 'Bouclier', 'Camouflage', 'Vol', 'Explosif', 'Double attaque', 'Voyance', 'Rayon X', 'Ancré', 'Blindé', 'Magnétique'];

describe('Khim Tay : cartes rares', () => {
  it("khim-tay-premiere-epee-de-naa-dry (Ruth) : à son arrivée, prend l'ATK et les PV du pion qui a le plus de PV, Empereurs exclus", () => {
    const e = positionVide('jeu');
    const empereur = poser(e, 'empereur', 1, 3, 7, 'vrai');
    fixerStats(e, empereur, { pv: 20 });
    const sirius = poser(e, 'khim-tay-colosse-de-l-oracle', 1, 3, 5);
    poser(e, 'khim-tay-guerrier', 0, 1, 1);
    const { etat } = jouerCarte(e, 'khim-tay-premiere-epee-de-naa-dry', { case: { x: 2, y: 1 } });
    expect(etat.decision).toBeNull();
    expect(pionsDe(etat, 'khim-tay-premiere-epee-de-naa-dry', 0)).toEqual([expect.objectContaining({ atk: sirius.atk, pv: sirius.pv })]);
    // Fixé à l'arrivée : la mort du modèle n'y change rien.
    etat.pions = etat.pions.filter((p) => p.uid !== sirius.uid);
    recalculer(etat);
    expect(pionsDe(etat, 'khim-tay-premiere-epee-de-naa-dry', 0)).toEqual([expect.objectContaining({ atk: sirius.atk, pv: sirius.pv })]);
  });

  it('khim-tay-chevalier-des-ombres (Amon Akar) : à sa mort, sa case est détruite (bloque les déplacements, pas les tirs)', () => {
    expect(stats('khim-tay-chevalier-des-ombres')).toMatchObject({ atk: 4, pv: 5 });
    let e = positionVide('combat');
    const amon = poser(e, 'khim-tay-chevalier-des-ombres', 1, 3, 4);
    amon.pv = 1;
    const tueur = poser(e, 'jeton-araignee', 0, 4, 4);
    const marcheur = poser(e, 'khim-tay-chevalier', 0, 0, 4);
    const archer = poser(e, 'khim-tay-archer', 0, 3, 1);
    const cible = poser(e, 'jeton-araignee', 1, 3, 5);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: tueur.uid, cible: { pion: amon.uid } });
    expect(pion(e, amon.uid)).toBeUndefined();
    expect(e.casesDetruites).toEqual([{ x: 3, y: 4 }]);
    const dest = deplacementsPossibles(e, marcheur.uid);
    expect(dest).toContainEqual({ x: 2, y: 4 });
    expect(dest).not.toContainEqual({ x: 3, y: 4 });
    expect(ciblesPossibles(e, archer.uid).pions).toEqual([cible.uid]);
  });

  it("khim-tay-mage-des-cendres (Etel Lefeuvre-Lelenya) : attaque au saut du cavalier ; +1 ATK à chaque mort d'un pion allié ; actif : sacrifier un pion allié", () => {
    expect(stats('khim-tay-mage-des-cendres')).toMatchObject({ atk: 3, pv: 2 });
    let e = positionVide('actifs');
    const etel = poser(e, 'khim-tay-mage-des-cendres', 0, 3, 3);
    const guerrier = poser(e, TEMOIN, 0, 1, 1); // pion sans effet à sa mort
    const araignee = poser(e, 'jeton-araignee', 0, 5, 1);
    poser(e, 'empereur', 0, 3, 0, 'vrai');
    poser(e, 'jeton-araignee', 1, 5, 6);
    e = jouer(e, { type: 'activer', joueur: 0, source: etel.uid });
    // Ni lui-même, ni un Empereur, ni un pion adverse.
    expect(pionsVises(e)).toEqual([guerrier.uid, araignee.uid].sort());
    e = choisir(e, option(e, { pion: guerrier.uid }));
    expect(pion(e, guerrier.uid)).toBeUndefined();
    expect(pion(e, etel.uid)!.atk).toBe(4);

    // Un allié tué par une Riposte compte ; un pion adverse éliminé, non.
    let f = positionVide('combat');
    const etel2 = poser(f, 'khim-tay-mage-des-cendres', 0, 0, 0);
    const fragile = poser(f, TEMOIN, 0, 3, 3);
    fixerStats(f, fragile, { pv: 1 });
    const riposteur = poser(f, 'khim-tay-geolier', 1, 3, 4);
    avecRiposte(f, riposteur.uid);
    fixerStats(f, riposteur, { atk: 1 });
    // Portée L : la proie est à un saut de cavalier, par-dessus les pions voisins ; un pion en ligne droite est hors d'atteinte.
    poser(f, 'jeton-araignee', 0, 0, 1);
    poser(f, 'jeton-araignee', 0, 1, 1);
    const proie = poser(f, 'jeton-araignee', 1, 1, 2);
    poser(f, 'jeton-araignee', 1, 2, 0);
    expect(ciblesPossibles(f, etel2.uid).pions).toEqual([proie.uid]);
    f = jouer(f, { type: 'attaquer', joueur: 0, pion: fragile.uid, cible: { pion: riposteur.uid } });
    expect(pion(f, fragile.uid)).toBeUndefined();
    expect(pion(f, etel2.uid)!.atk).toBe(4);
    f = jouer(f, { type: 'attaquer', joueur: 0, pion: etel2.uid, cible: { pion: proie.uid } });
    expect(pion(f, proie.uid)).toBeUndefined();
    expect(pion(f, etel2.uid)!.atk).toBe(4);
  });

  it('khim-tay-colosse-de-l-oracle (Sirius Brimstone) : Blindé, Ancré ; se soigne de 2 PV à la fin du tour de son propriétaire', () => {
    expect(stats('khim-tay-colosse-de-l-oracle')).toMatchObject({ atk: 2, pv: 8 });
    // La main adverse n'est plus révélée.
    const e = positionVide('jeu');
    const sirius = poser(e, 'khim-tay-colosse-de-l-oracle', 0, 2, 1);
    expect(sirius.motsCles).toEqual(expect.arrayContaining(['Blindé', 'Ancré']));
    expect(vuePour(e, 0).joueurs[1].mainRevelee).toBeNull();

    // Blindé : 4 dégâts deviennent 3. Soin de 2 PV à la fin du tour de son propriétaire seulement, sans dépasser ses PV de départ.
    let f = positionVide('combat');
    const adverse = poser(f, 'khim-tay-colosse-de-l-oracle', 1, 3, 4);
    const guerrier = poser(f, 'khim-tay-guerrier', 0, 3, 3);
    f = jouer(f, { type: 'attaquer', joueur: 0, pion: guerrier.uid, cible: { pion: adverse.uid } });
    expect(pion(f, adverse.uid)!.pv).toBe(5);
    f = passerJusqua(f, 'pioche', 1); // fin du tour du joueur 0
    expect(pion(f, adverse.uid)!.pv).toBe(5);
    f = passerJusqua(f, 'pioche', 0); // fin du tour du joueur 1
    expect(pion(f, adverse.uid)!.pv).toBe(7);
    f = passerJusqua(passerJusqua(f, 'pioche', 1), 'pioche', 0);
    expect(pion(f, adverse.uid)!.pv).toBe(8);

    // Ancré : un effet adverse ne peut pas le déplacer (Tour de passe-passe).
    const g = positionVide('jeu');
    const ancre = poser(g, 'khim-tay-colosse-de-l-oracle', 1, 3, 4);
    const a = poser(g, 'jeton-araignee', 1, 1, 5);
    const b = poser(g, 'khim-tay-archer', 1, 6, 4);
    const { etat } = jouerCarte(g, 'khim-tay-fil-du-destin');
    expect(etat.decision!.options).not.toContainEqual({ pion: ancre.uid });
    expect(pionsVises(etat)).toEqual([a.uid, b.uid].sort());
  });

  it("khim-tay-effacement (Bénédiction Zal'Dry) : octroie Double attaque et Hâte à un pion ou Empereur allié, sans durée", () => {
    const e = positionVide('jeu');
    const guerrier = poser(e, 'khim-tay-guerrier', 0, 2, 1);
    const empereur = poser(e, 'empereur', 0, 3, 0, 'vrai');
    poser(e, 'jeton-araignee', 1, 5, 6);
    let { etat } = jouerCarte(e, 'khim-tay-effacement');
    expect(pionsVises(etat)).toEqual([guerrier.uid, empereur.uid].sort());
    etat = choisir(etat, option(etat, { pion: empereur.uid }));
    expect(etat.decision).toBeNull(); // un seul choix pour les deux mots-clés
    expect(pion(etat, empereur.uid)!.motsCles).toEqual(expect.arrayContaining(['Double attaque', 'Hâte']));
    expect(pion(etat, guerrier.uid)!.motsCles).toEqual([]);
    // Les mots-clés restent aux tours suivants.
    etat = tourSuivant(etat, 'combat');
    expect(pion(etat, empereur.uid)!.motsCles).toEqual(expect.arrayContaining(['Double attaque', 'Hâte']));
    // Sans pion ni Empereur allié : refusé.
    const vide = positionVide('jeu');
    poser(vide, 'jeton-araignee', 1, 5, 6);
    const uid = donnerCarte(vide, 0, 'khim-tay-effacement');
    vide.joueurs[0].faveurs.khim_tay = 5;
    refus(vide, { type: 'jouer_carte', joueur: 0, carte: uid });
  });

  it('khim-tay-grand-tribut (Don de mort) : tue un pion adverse, pas un Empereur', () => {
    const e = positionVide('jeu');
    const cible = poser(e, 'khim-tay-geolier', 1, 3, 5);
    const autre = poser(e, 'jeton-araignee', 1, 5, 5);
    const empereur = poser(e, 'empereur', 1, 3, 7, 'vrai');
    const camoufle = poser(e, 'khim-tay-dalpha-enfant-de-la-destruction', 1, 6, 6);
    const chasseur = poser(e, 'khim-tay-inquisiteur', 0, 1, 1);
    cible.blessePar = chasseur.uid; // blessé plus tôt par un pion qui gagne à éliminer
    let { etat } = jouerCarte(e, 'khim-tay-grand-tribut');
    expect(etat.joueurs[0].faveurs.khim_tay).toBe(e.joueurs[0].faveurs.khim_tay - 6);
    expect(pionsVises(etat)).toEqual([cible.uid, autre.uid].sort());
    expect(etat.decision!.options).not.toContainEqual({ pion: empereur.uid });
    expect(etat.decision!.options).not.toContainEqual({ pion: camoufle.uid }); // Camouflage
    etat = choisir(etat, option(etat, { pion: cible.uid }));
    expect(pion(etat, cible.uid)).toBeUndefined();
    expect(pion(etat, autre.uid)).toBeDefined();
    // C'est le sort qui tue : aucun pion n'en est crédité.
    expect(etat.joueurs[0].dollars).toBe(e.joueurs[0].dollars);
    // Sans pion adverse (un Empereur ne compte pas) : refusé.
    const vide = positionVide('jeu');
    poser(vide, 'empereur', 1, 3, 7, 'vrai');
    const uid = donnerCarte(vide, 0, 'khim-tay-grand-tribut');
    vide.joueurs[0].faveurs.khim_tay = 5;
    refus(vide, { type: 'jouer_carte', joueur: 0, carte: uid });
  });

  it('khim-tay-resurrection-noire (Démolition) : détruit un bâtiment ou un pion bâtiment adverse', () => {
    const e = positionVide('jeu');
    const a = poserBatiment(e, 'khim-tay-temple-de-khim-tay', 1, 2);
    const b = poserBatiment(e, 'khim-tay-trone-de-khim-tay', 1, 5, 3);
    const mien = poserBatiment(e, 'khim-tay-nid-d-araignees', 0, 2);
    const mur = poser(e, 'khim-tay-mur', 1, 2, 5); // un pion bâtiment adverse (réponse de Julian du 17/12/2026)
    const monMur = poser(e, 'khim-tay-mur', 0, 4, 2);
    const fantassin = poser(e, TEMOIN, 1, 6, 5); // un pion ordinaire : non
    let { etat } = jouerCarte(e, 'khim-tay-resurrection-noire');
    const cles = (x: Etat) => x.decision!.options.map((o) => ('batiment' in o ? o.batiment : 'pion' in o ? o.pion : null)).sort();
    expect(cles(etat)).toEqual([a.uid, b.uid, mur.uid].sort());
    let bat = choisir(etat, option(etat, { batiment: b.uid }));
    expect(bat.batiments.map((x) => x.uid).sort()).toEqual([a.uid, mien.uid].sort());
    expect(bat.joueurs[1].cimetiere).toContainEqual(b.carte);
    expect(pion(bat, mur.uid)).toBeDefined();
    // Le pion bâtiment adverse.
    bat = choisir(etat, option(etat, { pion: mur.uid }));
    expect(pion(bat, mur.uid)).toBeUndefined();
    expect(bat.batiments).toHaveLength(3);
    expect(pion(bat, monMur.uid)).toBeDefined();
    expect(pion(bat, fantassin.uid)).toBeDefined();
    // Sans bâtiment ni pion bâtiment adverse : refusé.
    const vide = positionVide('jeu');
    poserBatiment(vide, 'khim-tay-nid-d-araignees', 0, 2);
    poser(vide, 'khim-tay-mur', 0, 2, 2);
    poser(vide, TEMOIN, 1, 2, 5);
    const uid = donnerCarte(vide, 0, 'khim-tay-resurrection-noire');
    vide.joueurs[0].faveurs.khim_tay = 5;
    refus(vide, { type: 'jouer_carte', joueur: 0, carte: uid });
  });

  it('khim-tay-couvee (Couvée) : invoque 4 Araignées sur votre zone de déploiement', () => {
    const e = positionVide('jeu');
    let { etat } = jouerCarte(e, 'khim-tay-couvee'); // 2 Khim Tay + 2 Héra
    expect(etat.joueurs[0].faveurs).toMatchObject({ khim_tay: 0, hera: 0 });
    etat = premieresOptions(etat);
    const araignees = pionsDe(etat, 'jeton-araignee');
    expect(araignees).toHaveLength(4);
    expect(araignees.every((p) => p.proprietaire === 0 && p.y <= 1)).toBe(true);
    expect(new Set(araignees.map((p) => `${p.x},${p.y}`)).size).toBe(4);
  });

  it('khim-tay-observatoire-de-khim-tay (Muraille noire) : produit 1 / 2 / 3 faveurs Khim Tay ; actif : 3 faveurs Khim Tay pour une Muraille par-dessus laquelle vos pions tirent', () => {
    for (const niveau of [1, 2, 3] as const) {
      const e = positionVide('jeu');
      poserBatiment(e, 'khim-tay-observatoire-de-khim-tay', 0, 3, niveau);
      const p = production(e);
      expect(p).toMatchObject({ khim_tay: niveau, dollars: 0 });
      expect(p.etat.decision).toBeNull(); // la main adverse n'est plus montrée
    }
    let f = positionVide('actifs');
    const batiment = poserBatiment(f, 'khim-tay-observatoire-de-khim-tay', 0, 3);
    f.joueurs[0].faveurs.khim_tay = 2;
    refus(f, { type: 'activer', joueur: 0, source: batiment.uid });
    f.joueurs[0].faveurs.khim_tay = 3;
    const mage = poser(f, 'khim-tay-mage-de-la-mort', 0, 2, 2); // portée 3 en diagonale, sans Rayon X
    const mageAdverse = poser(f, 'khim-tay-mage-de-la-mort', 1, 4, 4);
    f = jouer(f, { type: 'activer', joueur: 0, source: batiment.uid });
    expect(f.joueurs[0].faveurs.khim_tay).toBe(0);
    // Posée comme un pion bâtiment : sur les 4 premières rangées de son camp.
    expect(f.decision!.options.every((o) => 'case' in o && o.case.y <= 3)).toBe(true);
    expect(f.decision!.options.some((o) => 'case' in o && o.case.y === 3)).toBe(true);
    f = choisir(f, option(f, { case: { x: 3, y: 3 } }));
    const muraille = pionsDe(f, 'jeton-muraille', 0)[0];
    expect(muraille).toMatchObject({ x: 3, y: 3, pv: 5, atk: 0 });
    expect(muraille.deplacement.cases).toBe(0);
    // Vos pions tirent par-dessus ; ceux de l'adversaire sont arrêtés par elle.
    const combat = { ...f, phase: 'combat' as const };
    expect(ciblesPossibles(combat, mage.uid).pions).toEqual([mageAdverse.uid]);
    expect(ciblesPossibles({ ...combat, joueurActif: 1 }, mageAdverse.uid).pions).toEqual([muraille.uid]);
  });

  it("khim-tay-archives-de-naa-dry (Cité des corbeaux) : produit 1 / 2 / 3 faveurs Khim Tay ; actif : copie l'actif d'un bâtiment adverse en payant son coût", () => {
    for (const niveau of [1, 2, 3] as const) {
      const e = positionVide('jeu');
      poserBatiment(e, 'khim-tay-archives-de-naa-dry', 0, 1, niveau);
      expect(production(e)).toMatchObject({ dollars: 0, khim_tay: niveau });
    }
    // Un bâtiment adverse sans actif ne se copie pas ; il faut pouvoir payer le coût de l'actif copié.
    let f = positionVide('actifs');
    const cite = poserBatiment(f, 'khim-tay-archives-de-naa-dry', 0, 1);
    poserBatiment(f, 'universelles-fortesse', 1, 0);
    refus(f, { type: 'activer', joueur: 0, source: cite.uid });
    const nid = poserBatiment(f, 'khim-tay-nid-d-araignees', 1, 4);
    f.joueurs[0].faveurs.khim_tay = 1;
    refus(f, { type: 'activer', joueur: 0, source: cite.uid });
    f.joueurs[0].faveurs.khim_tay = 2;
    // L'actif du Nid se joue comme si c'était le vôtre : vous payez, l'Araignée est à vous, sur votre zone.
    f = jouer(f, { type: 'activer', joueur: 0, source: cite.uid }); // seul bâtiment copiable : choisi d'office
    expect(f.joueurs[0].faveurs.khim_tay).toBe(0);
    expect(f.decision?.joueur).toBe(0);
    expect(f.decision!.options.every((o) => 'case' in o && o.case.y <= 1)).toBe(true);
    f = choisir(f, option(f, { case: { x: 4, y: 1 } }));
    expect(pionsDe(f, 'jeton-araignee', 0)).toEqual([expect.objectContaining({ x: 4, y: 1 })]);
    expect(pionsDe(f, 'jeton-araignee', 1)).toHaveLength(0);
    // Le bâtiment copié garde son actif ; celui de la Cité est utilisé.
    expect(f.batiments.find((b) => b.uid === nid.uid)!.actifUtilise).toBe(false);
    expect(raisonNePeutPasActiver(f, cite.uid)).toMatch(/déjà utilisé/);

    // Plusieurs bâtiments adverses à actif : on choisit lequel copier.
    let g = positionVide('actifs');
    const c2 = poserBatiment(g, 'khim-tay-archives-de-naa-dry', 0, 1);
    const temple = poserBatiment(g, 'khim-tay-temple-de-khim-tay', 1, 2); // actif : 2 PO pour piocher 1 carte
    const nid2 = poserBatiment(g, 'khim-tay-nid-d-araignees', 1, 5);
    g.joueurs[0].dollars = 2;
    g.joueurs[0].faveurs.khim_tay = 2;
    const main = g.joueurs[0].main.length;
    const mainAdverse = g.joueurs[1].main.length;
    g = jouer(g, { type: 'activer', joueur: 0, source: c2.uid });
    expect(g.decision!.options.map((o) => ('batiment' in o ? o.batiment : null)).sort()).toEqual([temple.uid, nid2.uid].sort());
    g = choisir(g, option(g, { batiment: temple.uid }));
    // Copié « comme soi » : le propriétaire de la Cité paie et pioche dans son deck.
    expect(g.joueurs[0].dollars).toBe(0);
    expect(g.joueurs[0].faveurs.khim_tay).toBe(2);
    expect(g.joueurs[0].main).toHaveLength(main + 1);
    expect(g.joueurs[1].main).toHaveLength(mainAdverse);

    // Deux Cités face à face ne se copient pas.
    const h = positionVide('actifs');
    const c3 = poserBatiment(h, 'khim-tay-archives-de-naa-dry', 0, 1);
    poserBatiment(h, 'khim-tay-archives-de-naa-dry', 1, 1);
    refus(h, { type: 'activer', joueur: 0, source: c3.uid });
  });

  it('khim-tay-sanctuaire-des-voiles (Slaviri) : produit des faveurs Khim Tay et Filitus ; actif : 1 faveur Khim Tay et 1 faveur Filitus, Bouclier à un pion ou Empereur allié', () => {
    for (const niveau of [1, 2, 3] as const) {
      let e = positionVide('jeu');
      poserBatiment(e, 'khim-tay-sanctuaire-des-voiles', 0, 5, niveau);
      e = passerJusqua(e, 'pioche', 0);
      const avant = structuredClone(e.joueurs[0].faveurs);
      e = jouer(e, { type: 'piocher', joueur: 0 });
      // Les deux à la fois, sans choix.
      expect(e.phase).toBe('jeu');
      expect(e.joueurs[0].faveurs).toEqual({ ...avant, khim_tay: avant.khim_tay + niveau, filitus: avant.filitus + niveau });
    }

    let f = positionVide('actifs');
    const s2 = poserBatiment(f, 'khim-tay-sanctuaire-des-voiles', 0, 5);
    f.joueurs[0].faveurs = { khim_tay: 1, hera: 0, filitus: 0, renanda: 0 };
    refus(f, { type: 'activer', joueur: 0, source: s2.uid }); // il faut aussi 1 faveur Filitus
    f.joueurs[0].faveurs.filitus = 1;
    const guerrier = poser(f, 'khim-tay-guerrier', 0, 3, 3);
    const empereur = poser(f, 'empereur', 0, 3, 0, 'vrai');
    const adverse = poser(f, 'jeton-araignee', 1, 3, 4);
    f = jouer(f, { type: 'activer', joueur: 0, source: s2.uid });
    expect(pionsVises(f)).toEqual([guerrier.uid, empereur.uid].sort());
    f = choisir(f, option(f, { pion: guerrier.uid }));
    expect(f.joueurs[0].faveurs).toMatchObject({ khim_tay: 0, filitus: 0 });
    expect(pion(f, guerrier.uid)!.motsCles).toContain('Bouclier');
    // Sans durée : le Bouclier attend la première attaque, qu'il annule, puis disparaît.
    f = passerJusqua(f, 'combat', 1);
    expect(pion(f, guerrier.uid)!.motsCles).toContain('Bouclier');
    f = jouer(f, { type: 'attaquer', joueur: 1, pion: adverse.uid, cible: { pion: guerrier.uid } });
    expect(pion(f, guerrier.uid)!.pv).toBe(guerrier.pv);
    expect(pion(f, guerrier.uid)!.motsCles).not.toContain('Bouclier');
  });

  it('khim-tay-carrefour-des-destins (Cité turquoise) : produit des faveurs Khim Tay et Renanda ; actif : 2 faveurs Khim Tay, Rayon X ce tour à un pion ou Empereur allié', () => {
    let e = positionVide('jeu');
    poserBatiment(e, 'khim-tay-carrefour-des-destins', 0, 2, 3);
    e = passerJusqua(e, 'pioche', 0);
    const avant = structuredClone(e.joueurs[0].faveurs);
    e = jouer(e, { type: 'piocher', joueur: 0 });
    expect(e.phase).toBe('jeu');
    expect(e.joueurs[0].faveurs).toEqual({ ...avant, khim_tay: avant.khim_tay + 3, renanda: avant.renanda + 3 });

    let f = positionVide('actifs');
    const c2 = poserBatiment(f, 'khim-tay-carrefour-des-destins', 0, 2);
    f.joueurs[0].faveurs.khim_tay = 1;
    refus(f, { type: 'activer', joueur: 0, source: c2.uid });
    f.joueurs[0].faveurs.khim_tay = 2;
    const mage = poser(f, 'khim-tay-mage-de-la-mort', 0, 1, 1); // portée 3 en diagonale
    const empereur = poser(f, 'empereur', 0, 3, 0, 'vrai');
    poser(f, 'jeton-araignee', 0, 2, 2); // allié interposé
    const cible = poser(f, 'jeton-araignee', 1, 3, 3);
    expect(ciblesPossibles({ ...f, phase: 'combat' }, mage.uid).pions).toEqual([]);
    f = jouer(f, { type: 'activer', joueur: 0, source: c2.uid });
    expect(f.decision!.options).toContainEqual({ pion: empereur.uid });
    expect(f.decision!.options).not.toContainEqual({ pion: cible.uid });
    f = choisir(f, option(f, { pion: mage.uid }));
    expect(f.joueurs[0].faveurs.khim_tay).toBe(0);
    expect(pion(f, mage.uid)!.motsCles).toContain('Rayon X');
    expect(ciblesPossibles({ ...f, phase: 'combat' }, mage.uid).pions).toEqual([cible.uid]);
    // Ce tour seulement.
    f = tourSuivant(f, 'combat');
    expect(pion(f, mage.uid)!.motsCles).not.toContain('Rayon X');
  });
});

describe('Khim Tay : cartes épiques', () => {
  it('khim-tay-dalpha-enfant-de-la-destruction (Dalpha - Enfant de la destruction) : Rayon X, Camouflage, Explosif ; -3 portée ; actif, +1 portée', () => {
    expect(stats('khim-tay-dalpha-enfant-de-la-destruction')).toMatchObject({ atk: 5, pv: 1 });
    // Portée 3 H V D, moins 3 : elle arrive sans pouvoir attaquer.
    let e = positionVide('actifs');
    const dalpha = poser(e, 'khim-tay-dalpha-enfant-de-la-destruction', 0, 3, 1);
    expect(dalpha.motsCles).toEqual(expect.arrayContaining(['Rayon X', 'Camouflage', 'Explosif']));
    expect(dalpha.portee.cases).toBe(0);
    const cible = poser(e, 'khim-tay-guerrier', 1, 4, 2);
    const voisinAdverse = poser(e, 'jeton-araignee', 1, 4, 3);
    const voisinAllie = poser(e, 'jeton-araignee', 0, 5, 2);
    const loin = poser(e, 'jeton-araignee', 1, 3, 3); // à 2 cases
    expect(ciblesPossibles({ ...e, phase: 'combat' }, dalpha.uid).pions).toEqual([]);
    // Actif : +1 portée, définitive (interprétation à confirmer).
    e = jouer(e, { type: 'activer', joueur: 0, source: dalpha.uid });
    expect(pion(e, dalpha.uid)!.portee.cases).toBe(1);
    expect(ciblesPossibles({ ...e, phase: 'combat' }, dalpha.uid).pions).toEqual([cible.uid]);
    e = tourSuivant(e, 'actifs');
    expect(pion(e, dalpha.uid)!.portee.cases).toBe(1);
    e = jouer(e, { type: 'activer', joueur: 0, source: dalpha.uid });
    expect(pion(e, dalpha.uid)!.portee.cases).toBe(2);
    expect(ciblesPossibles({ ...e, phase: 'combat' }, dalpha.uid).pions.sort()).toEqual([cible.uid, loin.uid].sort());
    // Explosif : les cases autour de la cible, alliés compris.
    e = tourSuivant(e, 'combat');
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: dalpha.uid, cible: { pion: cible.uid } });
    expect(pion(e, cible.uid)).toBeUndefined();
    expect(pion(e, voisinAdverse.uid)).toBeUndefined();
    expect(pion(e, voisinAllie.uid)).toBeUndefined();
    // Camouflage : un sort adverse ne peut pas la viser.
    const f = positionVide('jeu');
    const d2 = poser(f, 'khim-tay-dalpha-enfant-de-la-destruction', 1, 3, 5);
    const a = poser(f, 'jeton-araignee', 1, 2, 5);
    const allie = poser(f, 'khim-tay-guerrier', 0, 1, 1);
    const { etat } = jouerCarte(f, 'khim-tay-silence');
    expect(pionsVises(etat)).toEqual([a.uid, allie.uid].sort());
    expect(etat.decision!.options).not.toContainEqual({ pion: d2.uid });
  });

  it("khim-tay-lila-l-enfant-perdue (Lila, l'enfant perdue) : tous vos pions Araignée (jetons, Mère pondeuse, Tiseuse, Araignée du Val'Helm) ont +2 ATK ; actif : 3 Araignées sur votre zone de déploiement", () => {
    expect(stats('khim-tay-lila-l-enfant-perdue')).toMatchObject({ atk: 1, pv: 1 });
    let e = positionVide('actifs');
    const autreCreature = poser(e, 'jeton-araignee', 0, 7, 1);
    autreCreature.modele = 'jeton-milicien'; // une Créature qui n'est pas une Araignée
    autreCreature.base.types = ['Créature'];
    const lila = poser(e, 'khim-tay-lila-l-enfant-perdue', 0, 2, 1);
    const allie = poser(e, 'jeton-araignee', 0, 5, 1);
    const adverse = poser(e, 'jeton-araignee', 1, 5, 6);
    const guerrier = poser(e, 'khim-tay-guerrier', 0, 6, 1);
    expect(pion(e, allie.uid)!.atk).toBe(4); // jeton Araignée à 2 ATK depuis le 17/12/2026
    expect(pion(e, adverse.uid)!.atk).toBe(2);
    expect(pion(e, guerrier.uid)!.atk).toBe(4);
    expect(pion(e, lila.uid)!.atk).toBe(1);
    expect(pion(e, autreCreature.uid)).toMatchObject({ atk: 2, types: ['Créature'] });
    // Toutes vos Araignées en profitent, pas seulement les jetons (réponse de Julian du 17/12/2026, D4).
    const mere = poser(e, 'khim-tay-mere-pondeuse', 0, 0, 2);
    const tiseuse = poser(e, 'khim-tay-tiseuse-de-toile', 0, 1, 2);
    const valHelm = poser(e, 'khim-tay-araignee-du-val-hemu', 0, 3, 2);
    expect([mere, tiseuse, valHelm].map((p) => pion(e, p.uid)!.atk)).toEqual([2 + 2, 3 + 2, 2 + 2]);
    e = jouer(e, { type: 'activer', joueur: 0, source: lila.uid });
    e = premieresOptions(e);
    const araignees = pionsDe(e, 'jeton-araignee', 0);
    expect(araignees).toHaveLength(4);
    expect(araignees.every((p) => p.atk === 4 && p.y <= 1)).toBe(true);
    // Sans Lila, le bonus disparaît.
    e.pions = e.pions.filter((p) => p.uid !== lila.uid);
    recalculer(e);
    expect(pionsDe(e, 'jeton-araignee', 0).every((p) => p.atk === 2)).toBe(true);
  });

  it('khim-tay-saa-vie (Saa Vie) : 15/15 ; coûte 1 faveur de moins par carte de votre cimetière ; actif : ressuscite un pion aléatoire de votre cimetière', () => {
    expect(stats('khim-tay-saa-vie')).toMatchObject({ atk: 15, pv: 15 });
    let e = positionVide('jeu');
    const saa = donnerCarte(e, 0, 'khim-tay-saa-vie');
    const c = carte(saa, 'khim-tay-saa-vie');
    e.joueurs[0].cimetiere = [];
    expect(coutCarte(e, 0, c).faveurs).toEqual({ khim_tay: 15 }); // 15 depuis le 16/12/2026
    e.joueurs[0].cimetiere = [carte('cim1', 'khim-tay-toile'), carte('cim2', 'khim-tay-guerrier'), carte('cim3', 'khim-tay-archer')];
    expect(coutCarte(e, 0, c).faveurs).toEqual({ khim_tay: 12 });
    // Le cimetière adverse ne compte pas.
    e.joueurs[1].cimetiere = [carte('adv1', 'khim-tay-toile')];
    expect(coutCarte(e, 0, c).faveurs).toEqual({ khim_tay: 12 });
    e.joueurs[0].faveurs.khim_tay = 11;
    refus(e, { type: 'jouer_carte', joueur: 0, carte: saa, case: { x: 2, y: 1 } });
    e.joueurs[0].faveurs.khim_tay = 12;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: saa, case: { x: 2, y: 1 } });
    expect(e.joueurs[0].faveurs.khim_tay).toBe(0);
    // Minimum 0.
    const f = positionVide('jeu');
    f.joueurs[0].cimetiere = Array.from({ length: 17 }, (_, i) => carte(`cim${i}`, 'khim-tay-toile'));
    expect(coutCarte(f, 0, carte('x', 'khim-tay-saa-vie')).faveurs).toEqual({ khim_tay: 0 });

    // Actif : un pion du cimetière, tiré au hasard, posé gratuitement sur la zone de déploiement.
    const invoques = new Set<string>();
    for (let hasard = 1; hasard <= 12; hasard++) {
      let g = positionVide('actifs');
      g.hasard = hasard * 7919;
      const pionSaa = poser(g, 'khim-tay-saa-vie', 0, 2, 1);
      g.joueurs[0].cimetiere = [carte('cim1', 'khim-tay-toile'), carte('cim2', 'khim-tay-guerrier'), carte('cim3', 'khim-tay-archer')];
      g.joueurs[1].cimetiere = [carte('adv1', 'khim-tay-chevalier')];
      const ressources = structuredClone({ dollars: g.joueurs[0].dollars, faveurs: g.joueurs[0].faveurs });
      g = jouer(g, { type: 'activer', joueur: 0, source: pionSaa.uid });
      // Le joueur ne choisit que la case, pas la carte.
      expect(g.decision!.options.every((o) => 'case' in o && o.case.y <= 1)).toBe(true);
      const annonce = g.decision!.consigne;
      g = choisir(g, option(g, { case: { x: 5, y: 0 } }));
      const invoque = g.pions.find((p) => p.x === 5 && p.y === 0)!;
      expect(['cim2', 'cim3']).toContain(invoque.carte!.uid); // un pion, jamais le sort ni une carte adverse
      expect(annonce).toContain(invoque.nom); // le pion tiré avant le choix de la case est bien celui qui arrive
      expect(invoque.proprietaire).toBe(0);
      expect(invoque.ressuscite).toBe(true); // « ressuscitez » (16/12/2026)
      expect(g.joueurs[0].cimetiere.map((x) => x.uid)).not.toContain(invoque.carte!.uid);
      expect({ dollars: g.joueurs[0].dollars, faveurs: g.joueurs[0].faveurs }).toEqual(ressources);
      invoques.add(invoque.carte!.uid);
    }
    expect([...invoques].sort()).toEqual(['cim2', 'cim3']);
    // Ressuscité, il ne retourne pas au cimetière à sa mort : il est exilé.
    {
      let g = positionVide('actifs');
      const pionSaa = poser(g, 'khim-tay-saa-vie', 0, 2, 1);
      g.joueurs[0].cimetiere = [carte('cim2', 'khim-tay-guerrier')];
      g = jouer(g, { type: 'activer', joueur: 0, source: pionSaa.uid });
      g = choisir(g, option(g, { case: { x: 5, y: 0 } }));
      const r = g.pions.find((p) => p.x === 5 && p.y === 0)!;
      r.pv = 0;
      const evenements: Evenement[] = [];
      retirerMorts(g, evenements);
      expect(g.pions.find((p) => p.uid === r.uid)).toBeUndefined();
      expect(g.joueurs[0].cimetiere.map((x) => x.uid)).not.toContain('cim2');
      expect(evenements).toContainEqual(expect.objectContaining({ type: 'elimination', victime: r.uid, exil: true }));
    }
    // Aucun pion au cimetière : refusé.
    const h = positionVide('actifs');
    const s2 = poser(h, 'khim-tay-saa-vie', 0, 2, 1);
    h.joueurs[0].cimetiere = [carte('cim1', 'khim-tay-toile')];
    refus(h, { type: 'activer', joueur: 0, source: s2.uid });
  });

  it('khim-tay-sarar (Sarar) : Camouflage ; actif : la prochaine carte jouée ce tour est gratuite, signalé sans effet utile', () => {
    expect(stats('khim-tay-sarar')).toMatchObject({ atk: 1, pv: 3 });
    const e = positionVide('actifs');
    const sarar = poser(e, 'khim-tay-sarar', 0, 3, 1);
    expect(sarar.motsCles).toContain('Camouflage');
    e.joueurs[0].main = [];
    const agan = carte(donnerCarte(e, 0, 'khim-tay-geolier'), 'khim-tay-geolier');
    const mercenaire = carte(donnerCarte(e, 0, 'universelles-mercenaire'), 'universelles-mercenaire');
    const r = jouerAvec(e, { type: 'activer', joueur: 0, source: sarar.uid });
    expect(r.evenements).toContainEqual(expect.objectContaining({ type: 'sans_effet_utile', modele: 'khim-tay-sarar' }));
    expect(coutCarte(r.etat, 0, agan)).toEqual({ dollars: 0, faveurs: {} });
    expect(coutCarte(r.etat, 0, mercenaire)).toEqual({ dollars: 0, faveurs: {} });
    const suite = passerJusqua(r.etat, 'jeu', 1);
    expect(coutCarte(suite, 0, agan)).toEqual({ dollars: 0, faveurs: modele('khim-tay-geolier').coutFaveurs });
    expect(coutCarte(suite, 0, mercenaire)).toEqual({ dollars: modele('universelles-mercenaire').coutDollars, faveurs: {} });
  });

  it("khim-tay-servitrice-de-khim-tay (Kalvan - La justice et le crime) : à son arrivée, gagne les passifs et l'actif d'un pion allié ou adverse ; attaque au saut du cavalier", () => {
    expect(stats('khim-tay-servitrice-de-khim-tay')).toMatchObject({ atk: 6, pv: 1 });
    // Copie de Lila (adverse) : son aura profite aux Araignées de Kalvan, et son actif devient le sien.
    let e = positionVide('jeu');
    const lila = poser(e, 'khim-tay-lila-l-enfant-perdue', 1, 2, 6);
    const araignee = poser(e, 'jeton-araignee', 0, 5, 1);
    const araigneeAdverse = poser(e, 'jeton-araignee', 1, 6, 6);
    expect(pion(e, araignee.uid)!.atk).toBe(2);
    e = jouerCarte(e, 'khim-tay-servitrice-de-khim-tay', { case: { x: 3, y: 1 } }).etat;
    const kalvan = pionsDe(e, 'khim-tay-servitrice-de-khim-tay')[0];
    expect(pionsVises(e)).toEqual([lila.uid, araignee.uid, araigneeAdverse.uid].sort());
    e = choisir(e, option(e, { pion: lila.uid }));
    expect(pion(e, araignee.uid)!.atk).toBe(4);
    expect(pion(e, araigneeAdverse.uid)!.atk).toBe(4); // aura de la vraie Lila
    expect(raisonNePeutPasActiver({ ...e, phase: 'actifs' }, kalvan.uid)).toBeNull();
    const apresCopie = e;
    e = jouer(e, { type: 'passer', joueur: 0 }, { type: 'passer', joueur: 0 }, { type: 'activer', joueur: 0, source: kalvan.uid });
    e = premieresOptions(e);
    expect(pionsDe(e, 'jeton-araignee', 0)).toHaveLength(4);
    // La copie est permanente : elle reste quand Lila disparaît.
    e.pions = e.pions.filter((p) => p.uid !== lila.uid);
    recalculer(e);
    expect(pion(e, araignee.uid)!.atk).toBe(4);
    // Privation lui retire aussi ce qu'elle a copié.
    let prive = jouerCarte(apresCopie, 'khim-tay-silence').etat;
    prive = choisir(prive, option(prive, { pion: kalvan.uid }));
    expect(pion(prive, araignee.uid)!.atk).toBe(2);
    expect(raisonNePeutPasActiver({ ...prive, phase: 'actifs' }, kalvan.uid)).not.toBeNull();

    // Copie des mots-clés innés (Ancien Agan : Magnétique).
    let f = positionVide('jeu');
    const agan = poser(f, 'khim-tay-geolier', 1, 3, 5);
    f = jouerCarte(f, 'khim-tay-servitrice-de-khim-tay', { case: { x: 3, y: 1 } }).etat;
    expect(f.decision).toBeNull(); // un seul autre pion : choisi d'office
    const k2 = pionsDe(f, 'khim-tay-servitrice-de-khim-tay')[0];
    expect(k2.motsCles).toContain('Magnétique');
    expect(pion(f, agan.uid)!.motsCles).toContain('Magnétique');

    // Copie d'un passif « quand il élimine » (Tueur à gage : piochez 1 carte). Portée L : la proie est à un saut de cavalier.
    let g = positionVide('jeu');
    poser(g, 'khim-tay-chroniqueur', 0, 0, 0);
    g = jouerCarte(g, 'khim-tay-servitrice-de-khim-tay', { case: { x: 3, y: 1 } }).etat;
    const k3 = pionsDe(g, 'khim-tay-servitrice-de-khim-tay')[0];
    poser(g, 'jeton-araignee', 1, 3, 2); // en ligne droite : hors d'atteinte
    poser(g, 'jeton-araignee', 0, 4, 2); // les pions voisins ne gênent pas le saut
    const proie = poser(g, 'jeton-araignee', 1, 4, 3);
    g = jouer(g, { type: 'passer', joueur: 0 });
    expect(ciblesPossibles(g, k3.uid).pions).toEqual([proie.uid]);
    const main = g.joueurs[0].main.length;
    g = jouer(g, { type: 'attaquer', joueur: 0, pion: k3.uid, cible: { pion: proie.uid } });
    expect(pion(g, proie.uid)).toBeUndefined();
    expect(g.joueurs[0].main).toHaveLength(main + 1);

    // Copie d'un passif « à sa mort » (Amon Akar : sa case est détruite).
    let h = positionVide('jeu');
    poser(h, 'khim-tay-chevalier-des-ombres', 0, 0, 0);
    h = jouerCarte(h, 'khim-tay-servitrice-de-khim-tay', { case: { x: 3, y: 1 } }).etat;
    const k4 = pionsDe(h, 'khim-tay-servitrice-de-khim-tay')[0];
    const riposteur = poser(h, 'jeton-araignee', 1, 4, 3);
    avecRiposte(h, riposteur.uid);
    h = jouer(h, { type: 'passer', joueur: 0 }, { type: 'attaquer', joueur: 0, pion: k4.uid, cible: { pion: riposteur.uid } });
    expect(pion(h, k4.uid)).toBeUndefined(); // tuée par la Riposte (1 PV)
    expect(h.casesDetruites).toContainEqual({ x: 3, y: 1 });
  });

  it("khim-tay-vigie-de-l-empire (Amrar'Ga) : Rayon X ; peut attaquer une case vide, qui est alors détruite", () => {
    expect(stats('khim-tay-vigie-de-l-empire')).toMatchObject({ atk: 5, pv: 1 });
    let e = positionVide('combat');
    const amrarga = poser(e, 'khim-tay-vigie-de-l-empire', 0, 3, 0);
    expect(amrarga.motsCles).toContain('Rayon X');
    const allie = poser(e, 'khim-tay-guerrier', 0, 3, 2);
    const adverse = poser(e, 'jeton-araignee', 1, 3, 5);
    const archer = poser(e, 'khim-tay-archer', 0, 5, 4);
    const cibleArcher = poser(e, 'jeton-araignee', 1, 1, 4);
    const cibles = ciblesPossibles(e, amrarga.uid);
    expect(cibles.pions).toEqual([adverse.uid]); // au travers de l'allié
    const tri = (cs: { x: number; y: number }[]) => [...cs].sort((a, b) => a.x - b.x || a.y - b.y);
    // Portée 4-6 H V D (16/12/2026) : les cases à moins de 4 cases ne sont pas des cibles.
    expect(tri(cibles.cases)).toEqual(tri([{ x: 3, y: 4 }, { x: 3, y: 6 }, { x: 7, y: 0 }, { x: 7, y: 4 }]));
    refus(e, { type: 'attaquer', joueur: 0, pion: amrarga.uid, cible: { case: { x: 3, y: 3 } } }); // trop proche
    refus(e, { type: 'attaquer', joueur: 0, pion: amrarga.uid, cible: { case: { x: 3, y: 5 } } }); // case occupée
    refus(e, { type: 'attaquer', joueur: 0, pion: amrarga.uid, cible: { case: { x: 4, y: 4 } } }); // hors de la ligne de tir
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: amrarga.uid, cible: { case: { x: 3, y: 4 } } });
    expect(e.casesDetruites).toEqual([{ x: 3, y: 4 }]);
    expect(pion(e, amrarga.uid)!.attaques).toBe(1);
    refus(e, { type: 'attaquer', joueur: 0, pion: amrarga.uid, cible: { case: { x: 3, y: 3 } } }); // une seule attaque
    // La case détruite bloque les déplacements, pas la ligne de tir.
    expect(deplacementsPossibles(e, allie.uid)).toContainEqual({ x: 3, y: 3 });
    expect(deplacementsPossibles(e, allie.uid)).not.toContainEqual({ x: 3, y: 4 });
    expect(ciblesPossibles(e, archer.uid).pions).toEqual([cibleArcher.uid]);
    // Une case déjà détruite n'est plus une cible.
    const f = structuredClone(e);
    f.pions.find((p) => p.uid === amrarga.uid)!.attaques = 0;
    expect(ciblesPossibles(f, amrarga.uid).cases).not.toContainEqual({ x: 3, y: 4 });
  });

  it("khim-tay-verite-nue (Vérité) : l'adversaire révèle lequel de ses Empereurs est le vrai", () => {
    const e = positionVide('jeu');
    const vrai = poser(e, 'empereur', 1, 3, 7, 'vrai');
    const faux = poser(e, 'empereur', 1, 4, 7, 'faux');
    const monVrai = poser(e, 'empereur', 0, 3, 0, 'vrai');
    poser(e, 'empereur', 0, 4, 0, 'faux');
    const vue = (etat: Etat, moi: IdJoueur | null, uid: string) => vuePour(etat, moi).pions.find((p) => p.uid === uid)!.empereur;
    expect(vue(e, 0, vrai.uid)).toBe('inconnu');
    const { etat, evenements } = jouerCarte(e, 'khim-tay-verite-nue');
    expect(modele('khim-tay-verite-nue').coutFaveurs).toEqual({ khim_tay: 6 });
    expect(etat.joueurs[0].faveurs.khim_tay).toBe(e.joueurs[0].faveurs.khim_tay - 6);
    expect(evenements).toContainEqual({ type: 'empereur_revele', joueur: 1, pion: vrai.uid });
    expect(vue(etat, 0, vrai.uid)).toBe('vrai');
    expect(vue(etat, 0, faux.uid)).toBe('faux');
    // Les Empereurs du lanceur restent cachés à l'adversaire.
    expect(vue(etat, 1, monVrai.uid)).toBe('inconnu');
  });

  it('khim-tay-grand-oubli (Puissance de Darpha) : coûte X faveurs Khim Tay ; octroie +X ATK et +X PV à un pion ou Empereur', () => {
    let e = positionVide('jeu');
    const guerrier = poser(e, 'khim-tay-guerrier', 0, 2, 1);
    const adverse = poser(e, 'jeton-araignee', 1, 5, 6);
    const empereur = poser(e, 'empereur', 1, 3, 7, 'vrai');
    const uid = donnerCarte(e, 0, 'khim-tay-grand-oubli');
    e.joueurs[0].faveurs.khim_tay = 5;
    refus(e, { type: 'jouer_carte', joueur: 0, carte: uid, x: 6 }); // X plus grand que ses faveurs
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, x: 3 });
    expect(e.joueurs[0].faveurs.khim_tay).toBe(2);
    // N'importe quel pion ou Empereur, allié ou adverse.
    expect(pionsVises(e)).toEqual([guerrier.uid, adverse.uid, empereur.uid].sort());
    e = choisir(e, option(e, { pion: guerrier.uid }));
    expect(pion(e, guerrier.uid)).toMatchObject({ atk: guerrier.atk + 3, pv: guerrier.pv + 3 });
    // Sans durée : toujours là aux tours suivants.
    e = tourSuivant(e, 'jeu');
    expect(pion(e, guerrier.uid)).toMatchObject({ atk: guerrier.atk + 3, pv: guerrier.pv + 3 });

    // Sur un Empereur.
    let f = positionVide('jeu');
    const mien = poser(f, 'empereur', 0, 3, 0, 'vrai');
    const u2 = donnerCarte(f, 0, 'khim-tay-grand-oubli');
    f.joueurs[0].faveurs.khim_tay = 2;
    f = jouer(f, { type: 'jouer_carte', joueur: 0, carte: u2, x: 2 }); // seule cible : choisie d'office
    expect(pion(f, mien.uid)).toMatchObject({ atk: mien.atk + 2, pv: mien.pv + 2 });
  });

  it('khim-tay-eclipse (Éclipse) : piochez 1 carte par pion que vous avez en jeu (jetons compris, Empereurs exclus)', () => {
    expect(modele('khim-tay-eclipse').coutFaveurs).toEqual({ filitus: 2, hera: 2, khim_tay: 2 });
    const e = positionVide('jeu');
    poser(e, 'empereur', 0, 3, 0, 'vrai');
    poser(e, 'empereur', 0, 4, 0, 'faux');
    poser(e, TEMOIN, 0, 1, 1);
    poser(e, 'jeton-araignee', 0, 2, 1);
    poser(e, 'khim-tay-mur', 0, 4, 2); // pion bâtiment
    poser(e, TEMOIN, 1, 3, 5); // pion adverse : ne compte pas
    const main = e.joueurs[0].main.length;
    const dessus = e.construits.piles[0].slice(0, 3).map((c) => c.uid);
    const { etat } = jouerCarte(e, 'khim-tay-eclipse');
    expect(etat.decision).toBeNull();
    expect(etat.joueurs[0].faveurs).toMatchObject({ khim_tay: e.joueurs[0].faveurs.khim_tay - 2, hera: e.joueurs[0].faveurs.hera - 2, filitus: e.joueurs[0].faveurs.filitus - 2 });
    // Main : - Éclipse + 3 cartes, celles du dessus du deck.
    expect(etat.joueurs[0].main).toHaveLength(main + 3);
    expect(etat.joueurs[0].main.slice(-3).map((c) => c.uid)).toEqual(dessus);
    // Aucun pion : aucune carte.
    const vide = positionVide('jeu');
    poser(vide, 'empereur', 0, 3, 0, 'vrai');
    const m2 = vide.joueurs[0].main.length;
    const r = jouerCarte(vide, 'khim-tay-eclipse').etat;
    expect(r.joueurs[0].main).toHaveLength(m2);
  });

  it("khim-tay-pacte-des-trois (Possession) : prend pour de bon le contrôle d'un pion adverse, pas d'un Empereur", () => {
    let e = positionVide('jeu');
    const proie = poser(e, 'khim-tay-chroniqueur', 1, 3, 5);
    proie.carte = carte('c-proie', 'khim-tay-chroniqueur');
    proie.pv = 1; // il garde son état
    const autre = poser(e, 'jeton-araignee', 1, 5, 7); // en diagonale de la proie, à 2 cases
    const vengeur = poser(e, 'jeton-araignee', 1, 3, 6);
    const empereur = poser(e, 'empereur', 1, 0, 7, 'vrai');
    const camoufle = poser(e, 'khim-tay-sarar', 1, 7, 7);
    poser(e, 'jeton-araignee', 0, 1, 1);
    const r = jouerCarte(e, 'khim-tay-pacte-des-trois');
    expect(pionsVises(r.etat)).toEqual([proie.uid, autre.uid, vengeur.uid].sort());
    expect(r.etat.decision!.options).not.toContainEqual({ pion: empereur.uid });
    expect(r.etat.decision!.options).not.toContainEqual({ pion: camoufle.uid }); // Camouflage
    const s = jouerAvec(r.etat, { type: 'choisir', joueur: 0, option: option(r.etat, { pion: proie.uid }) });
    e = s.etat;
    expect(s.evenements).toContainEqual(expect.objectContaining({ type: 'modificateur', joueur: 0, cible: { pion: proie.uid }, genre: 'prise_de_controle' }));
    // Le pion reste sur sa case, avec ses PV ; il est désormais au joueur 0.
    expect(pion(e, proie.uid)).toMatchObject({ proprietaire: 0, x: 3, y: 5, pv: 1 });
    expect(vuePour(e, 1).pions.find((p) => p.uid === proie.uid)!.proprietaire).toBe(0);
    // Il agit pour son nouveau camp dès ce tour, et ses passifs profitent à celui qui le contrôle.
    e = jouer(e, { type: 'passer', joueur: 0 });
    expect(ciblesPossibles(e, proie.uid).pions).toEqual([autre.uid]);
    const mains = e.joueurs.map((j) => j.main.length);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: proie.uid, cible: { pion: autre.uid } });
    expect(pion(e, autre.uid)).toBeUndefined();
    expect(e.joueurs.map((j) => j.main.length)).toEqual([mains[0] + 1, mains[1]]);
    // Sans durée : il ne revient pas à son ancien propriétaire, qui peut l'attaquer.
    e = passerJusqua(e, 'combat', 1);
    expect(pion(e, proie.uid)!.proprietaire).toBe(0);
    refus(e, { type: 'deplacer', joueur: 1, pion: proie.uid, vers: { x: 3, y: 4 } });
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: vengeur.uid, cible: { pion: proie.uid } });
    expect(pion(e, proie.uid)).toBeUndefined();
    // À sa mort, sa carte va au cimetière de celui qui le contrôlait.
    expect(e.joueurs[0].cimetiere).toContainEqual(carte('c-proie', 'khim-tay-chroniqueur'));
    expect(e.joueurs[1].cimetiere).not.toContainEqual(carte('c-proie', 'khim-tay-chroniqueur'));

    // Les auras suivent le nouveau propriétaire (Lila : vos Araignées ont +2 ATK).
    let f = positionVide('jeu');
    const lila = poser(f, 'khim-tay-lila-l-enfant-perdue', 1, 2, 6);
    const mienne = poser(f, 'jeton-araignee', 0, 1, 1);
    const sienne = poser(f, 'jeton-araignee', 1, 6, 6);
    expect([mienne, sienne].map((p) => pion(f, p.uid)!.atk)).toEqual([2, 4]);
    f = jouerCarte(f, 'khim-tay-pacte-des-trois').etat;
    f = choisir(f, option(f, { pion: lila.uid }));
    expect([mienne, sienne].map((p) => pion(f, p.uid)!.atk)).toEqual([4, 2]);

    // Sans pion adverse (un Empereur ne compte pas) : refusé.
    const vide = positionVide('jeu');
    poser(vide, 'empereur', 1, 3, 7, 'vrai');
    const uid = donnerCarte(vide, 0, 'khim-tay-pacte-des-trois');
    vide.joueurs[0].faveurs = { khim_tay: 3, hera: 3, filitus: 0, renanda: 3 };
    refus(vide, { type: 'jouer_carte', joueur: 0, carte: uid });
  });

  it("khim-tay-trone-de-khim-tay (Les trois cœurs d'Animenor) : produit 1 / 2 / 3 faveurs Khim Tay ; actif : 5 faveurs Khim Tay, Ciel cendré sur vos 5 premières rangées jusqu'au début de votre prochain tour (réponse de Julian du 17/12/2026, C3)", () => {
    for (const niveau of [1, 2, 3] as const) {
      const e = positionVide('jeu');
      poserBatiment(e, 'khim-tay-trone-de-khim-tay', 0, 4, niveau);
      expect(production(e)).toMatchObject({ khim_tay: niveau, dollars: 0 });
    }

    let f = positionVide('actifs');
    const coeurs = poserBatiment(f, 'khim-tay-trone-de-khim-tay', 0, 4);
    const mien = poser(f, TEMOIN, 0, 2, 2);
    const avance = poser(f, TEMOIN, 0, 2, 5); // au-delà de la 5e rangée
    const adverse = poser(f, TEMOIN, 1, 5, 3); // un pion adverse dans votre moitié
    f.joueurs[0].faveurs.khim_tay = 4;
    refus(f, { type: 'activer', joueur: 0, source: coeurs.uid });
    f.joueurs[0].faveurs.khim_tay = 5;
    f = jouer(f, { type: 'activer', joueur: 0, source: coeurs.uid });
    expect(f.decision).toBeNull();
    expect(f.joueurs[0].faveurs.khim_tay).toBe(0);
    // Les 40 cases des rangées 1 à 5 du joueur 0 (au-delà de sa moitié), cendrées pour lui jusqu'au début de son prochain tour.
    expect(f.casesCendrees).toHaveLength(40);
    expect(f.casesCendrees!.every((c) => c.joueur === 0 && c.y <= 4 && c.jusqua === f.tour + 2)).toBe(true);
    // Ses pions y sont cachés à l'adversaire ; le pion adverse et ceux de l'autre moitié, non.
    const vue1 = vuePour(f, 1);
    expect(vue1.pions.find((p) => p.uid === mien.uid)).toMatchObject({ cache: true, modele: '?' });
    expect(vue1.pions.find((p) => p.uid === avance.uid)!.cache).toBeFalsy();
    expect(vuePour(f, 0).pions.find((p) => p.uid === mien.uid)!.cache).toBeFalsy();
    expect(vuePour(f, 0).pions.find((p) => p.uid === adverse.uid)!.cache).toBeFalsy();
    // Pendant le tour adverse, un sort adverse ne peut pas viser ses pions cachés.
    f = passerJusqua(f, 'jeu', 1);
    expect(f.casesCendrees).toHaveLength(40);
    const uid = donnerCarte(f, 1, 'khim-tay-grand-tribut'); // Don de mort
    f.joueurs[1].faveurs.khim_tay = 8;
    f = jouer(f, { type: 'jouer_carte', joueur: 1, carte: uid });
    expect(f.decision).toBeNull(); // seule cible : le pion de la moitié adverse
    expect(pion(f, avance.uid)).toBeUndefined();
    expect(pion(f, mien.uid)).toBeDefined();
    // Au début du prochain tour du joueur 0, le ciel se dissipe.
    f = passerJusqua(f, 'jeu', 0);
    expect(f.casesCendrees).toEqual([]);
    expect(vuePour(f, 1).pions.find((p) => p.uid === mien.uid)!.cache).toBeFalsy();
  });

  it('khim-tay-pantheon-des-cendres (Crypte de la Cité Éternelle) : produit 1 / 2 / 3 faveurs Khim Tay ; vos pions ressuscités gagnent +2 ATK, +2 PV et +1 déplacement à leur arrivée', () => {
    for (const niveau of [1, 2, 3] as const) {
      const e = positionVide('jeu');
      poserBatiment(e, 'khim-tay-pantheon-des-cendres', 0, 6, niveau);
      expect(production(e)).toMatchObject({ dollars: 0, khim_tay: niveau });
    }
    // Plus d'actif depuis le 17/12/2026.
    expect(modele('khim-tay-pantheon-des-cendres').capacites.some((c) => c.declencheur === 'actif')).toBe(false);
    // Une Tombe ressuscite le Soldat des cendres (4/3, 2 H V) : avec la Crypte en jeu, il arrive à 6/5 en 3 H V.
    const ressusciter = (avecCrypte: boolean, id = 'khim-tay-guerrier') => {
      let e = positionVide('jeu');
      if (avecCrypte) poserBatiment(e, 'khim-tay-pantheon-des-cendres', 0, 6);
      e.joueurs[0].cimetiere = [carte('s1', id)];
      poser(e, 'jeton-tombe', 0, 4, 1);
      e = passerJusqua(passerJusqua(e, 'jeu', 1), 'jeu', 0);
      return e.pions.find((p) => p.carte?.uid === 's1')!;
    };
    const sans = ressusciter(false);
    expect(sans).toMatchObject({ atk: 4, pv: 3, ressuscite: true });
    expect(sans.deplacement).toMatchObject({ cases: 2 });
    const avec = ressusciter(true);
    expect(avec).toMatchObject({ atk: 6, pv: 5, ressuscite: true });
    expect(avec.deplacement).toMatchObject({ cases: 3 });
    // Le Spectre du Väal (1/1) ressuscité gagne ses +5 / +5, puis les +2 / +2 de la Crypte : 8/8.
    expect(ressusciter(false, 'khim-tay-spectre-du-vaal')).toMatchObject({ atk: 6, pv: 6 });
    expect(ressusciter(true, 'khim-tay-spectre-du-vaal')).toMatchObject({ atk: 8, pv: 8 });
    // Un pion posé depuis la main n'a rien.
    let f = positionVide('jeu');
    poserBatiment(f, 'khim-tay-pantheon-des-cendres', 0, 6);
    const uid = donnerCarte(f, 0, 'khim-tay-guerrier');
    f.joueurs[0].faveurs.khim_tay = 5;
    f = jouer(f, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 2, y: 1 } });
    expect(f.pions.find((p) => p.carte?.uid === uid)).toMatchObject({ atk: 4, pv: 3 });
  });

  it("hera-cauchemar (Âpreté) : actif, gagne pour de bon un mot-clé tiré au hasard parmi ceux qu'elle n'a pas", () => {
    expect(stats('hera-cauchemar')).toMatchObject({ atk: 3, pv: 8 });
    const e = positionVide('actifs');
    const aprete = poser(e, 'hera-cauchemar', 0, 3, 1);
    expect(aprete.motsCles).toEqual([]);
    const r = jouerAvec(e, { type: 'activer', joueur: 0, source: aprete.uid });
    const premier = pion(r.etat, aprete.uid)!.motsCles;
    expect(premier).toHaveLength(1);
    expect(MOTS_CLES).toContain(premier[0]);
    expect(r.evenements).toContainEqual({ type: 'mot_cle', cible: aprete.uid, mot: premier[0] });
    expect(raisonNePeutPasActiver(r.etat, aprete.uid)).toMatch(/déjà utilisé/);
    // Tour après tour : un mot-clé de plus à chaque fois, jamais un qu'elle a déjà ; les précédents restent.
    let f = r.etat;
    for (let n = 2; n <= 5; n++) {
      f = tourSuivant(f, 'actifs');
      f = jouer(f, { type: 'activer', joueur: 0, source: aprete.uid });
      const mots = pion(f, aprete.uid)!.motsCles;
      expect(new Set(mots).size).toBe(n);
      expect(mots).toEqual(expect.arrayContaining(premier));
    }
    // Les 12 mots-clés acquis : plus rien à gagner, l'actif est refusé.
    const g = positionVide('actifs');
    const comblee = poser(g, 'hera-cauchemar', 0, 3, 1);
    comblee.base.motsCles.push(...MOTS_CLES);
    recalculer(g);
    refus(g, { type: 'activer', joueur: 0, source: comblee.uid });
  });
});
