import { describe, expect, it } from 'vitest';
import { MODELES, compositionDeck, modele } from '../src/moteur/cartes.ts';
import { peutEtreCibleParEffet, peutEtreDeplaceParEffet } from '../src/moteur/geometrie.ts';
import { lireMouvement } from '../src/moteur/notation.ts';
import { recalculer } from '../src/moteur/derive.ts';
import {
  appliquer, ciblesPossibles, creerPartie, deplacementsPossibles, raisonNePeutPasActiver, rejouer,
} from '../src/moteur/partie.ts';
import { evenementsPour, vuePour } from '../src/moteur/vue.ts';
import { ErreurRegle } from '../src/moteur/types.ts';
import type { Action, Etat } from '../src/moteur/types.ts';
import { autre, decksDesTests, donnerCarte, fixerStats, jouer, mainsDe3, nouvellePartie, partieLancee, poser, poserBatiment, positionVide, REGLES_DES_TESTS, TEMOIN } from './aide.ts';

const cases = (liste: { x: number; y: number }[]) => liste.map((c) => `${c.x},${c.y}`).sort();
const erreur = (etat: Etat, action: Action) => expect(() => appliquer(etat, action)).toThrow(ErreurRegle);

describe('Données et notation', () => {
  it('charge les 285 modèles des decks (et les cartes Récompense et les Empereurs, hors des decks) et compose les decks partagés selon les exemplaires', () => {
    const modeles = [...MODELES.values()].filter((m) => !m.empereur);
    expect(modeles.filter((m) => !m.recompense)).toHaveLength(285);
    expect([...MODELES.values()].filter((m) => m.empereur).every((m) => m.categorie === 'Empereur' && !m.recompense)).toBe(true);
    expect(modeles.filter((m) => m.recompense).length).toBeGreaterThan(0);
    for (const d of ['khim_tay', 'hera', 'filitus', 'renanda'] as const) {
      // Exemplaires de chaque carte du deck (3 / 2 / 1 selon la rareté) et 1 de chaque universelle.
      const attendu = modeles.filter((m) => !m.recompense && (m.deck === d || m.deck === 'universelles')).reduce((n, m) => n + (m.deck === d ? m.exemplaires : 1), 0);
      expect(compositionDeck(d)).toHaveLength(attendu);
      expect(compositionDeck(d).some((id) => MODELES.get(id)!.recompense)).toBe(false);
    }
  });

  it('lit la notation des déplacements et portées', () => {
    expect(lireMouvement('3 H V')).toMatchObject({ cases: 3, saut: false });
    expect(lireMouvement('3 H V').directions).toHaveLength(4);
    expect(lireMouvement('1 H V D').directions).toHaveLength(8);
    expect(lireMouvement('2 V').directions).toEqual([[0, 1], [0, -1]]);
    expect(lireMouvement('L')).toMatchObject({ saut: true });
    expect(lireMouvement('0').cases).toBe(0);
    expect(() => lireMouvement('3 Z')).toThrow();
  });

  it('lit une distance « de 2 à 4 cases »', () => {
    expect(lireMouvement('2-4 H V')).toMatchObject({ cases: 4, min: 2, saut: false });
    expect(lireMouvement('2 à 4 H V')).toMatchObject({ cases: 4, min: 2 });
    expect(lireMouvement('de 2 à 4 D').directions).toHaveLength(4);
    expect(lireMouvement('1-3 H')).toEqual(lireMouvement('3 H'));
    expect(() => lireMouvement('4-2 H V')).toThrow();
    expect(() => lireMouvement('0-2 H V')).toThrow();
  });

  it('applique la distance minimale au déplacement et à la portée', () => {
    const e = positionVide('combat');
    const p = poser(e, 'filitus-archer', 0, 3, 3);
    p.base.deplacement = p.deplacement = lireMouvement('2-3 H V');
    p.base.portee = p.portee = lireMouvement('2-4 H V');
    const proche = poser(e, 'hera-guerrier', 1, 3, 4);
    const loin = poser(e, 'hera-guerrier', 1, 6, 3);
    // Déplacement : pas d'arrêt à 1 case ; vers le haut, le pion voisin bloque tout.
    expect(cases(deplacementsPossibles(e, p.uid))).toEqual(cases([{ x: 5, y: 3 }, { x: 1, y: 3 }, { x: 0, y: 3 }, { x: 3, y: 1 }, { x: 3, y: 0 }]));
    // Portée : le pion à 1 case n'est pas une cible, celui à 3 cases l'est.
    expect(ciblesPossibles(e, p.uid).pions).toEqual([loin.uid]);
    // Un pion à 1 case arrête la ligne de tir vers ceux qui sont derrière lui.
    const derriere = poser(e, 'hera-guerrier', 1, 3, 6);
    expect(ciblesPossibles(e, p.uid).pions).toEqual([loin.uid]);
    expect(proche.pv).toBeGreaterThan(0);
    expect(derriere.pv).toBeGreaterThan(0);
  });

  it('lit la largeur, les mots-clés et la production depuis les traductions', () => {
    expect(modele('khim-tay-mur').largeur).toBe(3);
    expect(modele('khim-tay-geolier').motsCles).toEqual(['Magnétique', 'Riposte']);
    expect(modele('khim-tay-bibliotheque-interdite').production).toEqual({ ressource: 'faveur', decks: ['khim_tay'] });
    expect(modele('khim-tay-temple-de-khim-tay').production).toEqual({ ressource: 'dollars', decks: [] });
    expect(modele('universelles-caserne').production).toEqual({ ressource: 'dollars', decks: [] });
    expect(modele('khim-tay-sanctuaire-des-voiles').production?.decks).toEqual(['khim_tay', 'filitus']);
  });
});

describe('Mise en place', () => {
  it('place les Empereurs dans la zone de déploiement, le premier joueur commençant', () => {
    let e = nouvellePartie(5, { premierJoueur: 1 });
    expect(e.phase).toBe('placement');
    expect(e.joueurActif).toBe(1);
    erreur(e, { type: 'placer_empereurs', joueur: 1, vrai: { x: 0, y: 3 }, faux: { x: 1, y: 7 } });
    erreur(e, { type: 'placer_empereurs', joueur: 0, vrai: { x: 0, y: 0 }, faux: { x: 1, y: 0 } });
    e = jouer(e, { type: 'placer_empereurs', joueur: 1, vrai: { x: 0, y: 6 }, faux: { x: 1, y: 7 } });
    expect(e.joueurActif).toBe(0);
    e = jouer(e, { type: 'placer_empereurs', joueur: 0, vrai: { x: 0, y: 1 }, faux: { x: 1, y: 0 } });
    expect(e.phase).toBe('pioche_depart');
    expect(e.joueurActif).toBe(1);
    expect(e.pions.filter((p) => p.empereur === 'vrai')).toHaveLength(2);
  });

  it('refuse une partie sans deck pour chacun des deux joueurs', () => {
    expect(() => creerPartie({ graine: 1, options: { premierJoueur: 0 } })).toThrow(/Choisissez un deck/);
  });

  it('main de départ : 7 cartes du dessus de son deck, puis le mulligan, puis le tour 1', () => {
    let e = jouer(nouvellePartie(5),
      { type: 'placer_empereurs', joueur: 0, vrai: { x: 0, y: 0 }, faux: { x: 1, y: 0 } },
      { type: 'placer_empereurs', joueur: 1, vrai: { x: 0, y: 7 }, faux: { x: 1, y: 7 } });
    expect(e.joueurs.map((j) => j.main.length)).toEqual([7, 7]);
    e = jouer(e, { type: 'mulligan', joueur: 0, cartes: [] }, { type: 'mulligan', joueur: 1, cartes: [] });
    expect(e).toMatchObject({ phase: 'pioche', tour: 1, joueurActif: 0 });
    expect(e.joueurs[0].dollars).toBe(1); // aucune PO de départ, 1 PO de gain
    expect(e.joueurs[1].dollars).toBe(0);
  });
});

describe('Pioche', () => {
  it('prend la carte du dessus de son deck', () => {
    let e = partieLancee();
    const dessus = e.construits.piles[0][0];
    e = jouer(e, { type: 'piocher', joueur: 0 });
    expect(e.joueurs[0].main.at(-1)).toEqual(dessus);
    expect(e.construits.piles[0][0]).not.toEqual(dessus);
    expect(e.pioche).toBeNull();
    expect(e.phase).toBe('jeu');
  });

  it('Voyance : la carte se choisit parmi 2 (3 avant le 16/12/2026 au soir), l\'autre repasse sous le deck (demande de Julian du 20/12/2026)', () => {
    let e = partieLancee();
    poser(e, 'khim-tay-oracle-de-l-empire', 0, 5, 1);
    const avant = e.construits.piles[0].slice(0, 2);
    const taille = e.construits.piles[0].length;
    const cimetiere = e.joueurs[0].cimetiere.length;
    e = jouer(e, { type: 'piocher', joueur: 0 });
    expect(e.pioche?.cartes).toHaveLength(2);
    e = jouer(e, { type: 'garder_carte', joueur: 0, index: 1 });
    expect(e.joueurs[0].main.at(-1)).toEqual(avant[1]);
    expect(e.construits.piles[0].at(-1)).toEqual(avant[0]);
    expect(e.construits.piles[0]).toHaveLength(taille - 1);
    expect(e.joueurs[0].cimetiere).toHaveLength(cimetiere);
    expect(e.phase).toBe('jeu');
  });

  it('Voyance : une partie du 16 au 20/12/2026 (sans voyanceSousLeDeck) met encore les autres cartes au cimetière', () => {
    let e = partieLancee();
    e.options.voyanceSousLeDeck = false;
    poser(e, 'khim-tay-oracle-de-l-empire', 0, 5, 1);
    const avant = e.construits.piles[0].slice(0, 2);
    e = jouer(e, { type: 'piocher', joueur: 0 });
    e = jouer(e, { type: 'garder_carte', joueur: 0, index: 1 });
    expect(e.joueurs[0].cimetiere.slice(-1)).toEqual([avant[0]]);
  });

  it("refuse un deck vide, une deuxième pioche et l'action d'un joueur qui n'est pas actif", () => {
    const e = structuredClone(partieLancee());
    erreur(e, { type: 'piocher', joueur: 1 });
    erreur(jouer(e, { type: 'piocher', joueur: 0 }), { type: 'piocher', joueur: 0 });
    e.construits.piles[0] = [];
    erreur(e, { type: 'piocher', joueur: 0 });
  });
});

describe('Ressources, cartes et bâtiments', () => {
  it('pose un pion dans la zone de déploiement en payant ses faveurs', () => {
    const e = positionVide('jeu');
    const uid = donnerCarte(e, 0, 'khim-tay-geolier');
    const m = modele('khim-tay-geolier');
    const cout = m.coutFaveurs; // hybride : des faveurs de Khim Tay et de Filitus
    erreur(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 2, y: 1 } }); // pas de faveurs
    e.joueurs[0].faveurs.khim_tay = (cout.khim_tay as number) + 1;
    erreur(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 2, y: 1 } }); // il manque la faveur Filitus
    e.joueurs[0].faveurs.filitus = cout.filitus as number;
    erreur(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 2, y: 4 } }); // hors zone
    const apres = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 2, y: 1 } });
    expect(apres.pions.find((p) => p.modele === 'khim-tay-geolier')).toMatchObject({ x: 2, y: 1, atk: m.atk, pv: m.pv });
    expect(apres.joueurs[0].faveurs).toMatchObject({ khim_tay: 1, filitus: 0 });
    expect(apres.joueurs[0].main.some((c) => c.uid === uid)).toBe(false);
  });

  it('un pion large occupe plusieurs cases et doit tenir dans la zone', () => {
    const e = positionVide('jeu');
    const uid = donnerCarte(e, 0, 'khim-tay-mur');
    e.joueurs[0].faveurs.khim_tay = 20;
    erreur(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 6, y: 0 } });
    const apres = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 5, y: 0 } });
    const mur = apres.pions.find((p) => p.modele === 'khim-tay-mur')!;
    expect(mur.largeur).toBe(3);
    poser(apres, 'hera-guerrier', 1, 7, 3);
    expect(ciblesPossibles({ ...apres, phase: 'combat' }, mur.uid).pions).toEqual([]); // portée 0
  });

  it('un sort payé applique son effet puis va au cimetière ; sans cible, il est refusé', () => {
    const e = positionVide('jeu');
    // Don de mort : tue un pion adverse (un Empereur n'est pas un pion).
    const uid = donnerCarte(e, 0, 'khim-tay-grand-tribut');
    e.joueurs[0].faveurs.khim_tay = 6;
    poser(e, 'empereur', 1, 3, 7, 'vrai');
    poser(e, TEMOIN, 0, 2, 2); // un pion allié n'est pas une cible
    erreur(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(e.joueurs[0].main.map((c) => c.uid)).toContain(uid); // refusé avant d'être payé
    const cible = poser(e, TEMOIN, 1, 2, 5);
    const r = appliquer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(r.etat.joueurs[0].faveurs.khim_tay).toBe(0);
    expect(r.etat.joueurs[0].main.map((c) => c.uid)).not.toContain(uid);
    expect(r.etat.joueurs[0].cimetiere.map((c) => c.uid)).toContain(uid);
    expect(r.etat.pions.some((p) => p.uid === cible.uid)).toBe(false);
  });

  it('un pion aux statistiques variables (X) suit son compteur : Le fléau = cases infectées', () => {
    const e = positionVide('jeu');
    e.casesInfectees.push({ x: 0, y: 3 }, { x: 1, y: 3 });
    const uid = donnerCarte(e, 0, 'hera-enfant-de-la-fange');
    e.joueurs[0].faveurs.hera = 10;
    const apres = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 0, y: 0 } });
    const fleau = apres.pions.find((p) => p.modele === 'hera-enfant-de-la-fange')!;
    expect([fleau.atk, fleau.pv, fleau.pvMax]).toEqual([2, 2, 2]);
    // Sans case infectée, X = 0 : il est éliminé dès son arrivée.
    const e2 = positionVide('jeu');
    const uid2 = donnerCarte(e2, 0, 'hera-enfant-de-la-fange');
    e2.joueurs[0].faveurs.hera = 10;
    const apres2 = jouer(e2, { type: 'jouer_carte', joueur: 0, carte: uid2, case: { x: 0, y: 0 } });
    expect(apres2.pions.some((p) => p.modele === 'hera-enfant-de-la-fange')).toBe(false);
  });

  it('pose, améliore et fait produire un bâtiment', () => {
    let e = positionVide('jeu');
    e.joueurs[0].dollars = 10;
    const uid = donnerCarte(e, 0, 'khim-tay-bibliotheque-interdite');
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, colonne: 2 });
    const b = e.batiments[0];
    expect(b).toMatchObject({ colonne: 2, niveau: 1, pv: 5 });
    expect(e.joueurs[0].dollars).toBe(9);
    e = jouer(e, { type: 'ameliorer', joueur: 0, batiment: b.uid });
    expect(e.joueurs[0].dollars).toBe(7);
    e = jouer(e, { type: 'ameliorer', joueur: 0, batiment: b.uid });
    expect(e.joueurs[0].dollars).toBe(3);
    erreur(e, { type: 'ameliorer', joueur: 0, batiment: b.uid });
    // Fin du tour du joueur 0, tour du joueur 1, puis retour au joueur 0 : production de 3 faveurs Khim Tay.
    e = jouer(e, { type: 'passer', joueur: 0 }, { type: 'passer', joueur: 0 }, { type: 'passer', joueur: 0 });
    e = jouer(e, { type: 'piocher', joueur: 1 },
      { type: 'passer', joueur: 1 }, { type: 'passer', joueur: 1 }, { type: 'passer', joueur: 1 });
    const faveurs = e.joueurs[0].faveurs.khim_tay;
    e = jouer(e, { type: 'piocher', joueur: 0 });
    expect(e.joueurs[0].faveurs.khim_tay).toBe(faveurs + 3);
    expect(e.phase).toBe('jeu');
  });

  it('un bâtiment qui produit des faveurs de plusieurs divinités les donne toutes (Agiastiada, 16/12/2026)', () => {
    let e = positionVide('jeu');
    e.joueurs[0].dollars = 10;
    e.joueurs[0].faveurs.filitus = 5;
    e.joueurs[0].faveurs.hera = 5;
    e.joueurs[0].faveurs.khim_tay = 5;
    const uid = donnerCarte(e, 0, 'filitus-citadelle-de-filitus'); // 1 / 2 / 3 faveurs Filitus, Héra et Khim Tay
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, colonne: 0 });
    e = jouer(e, { type: 'passer', joueur: 0 }, { type: 'passer', joueur: 0 }, { type: 'passer', joueur: 0 });
    e = jouer(e, { type: 'piocher', joueur: 1 },
      { type: 'passer', joueur: 1 }, { type: 'passer', joueur: 1 }, { type: 'passer', joueur: 1 });
    const avant = { ...e.joueurs[0].faveurs };
    e = jouer(e, { type: 'piocher', joueur: 0 });
    expect(e.phase).toBe('jeu');
    for (const d of ['filitus', 'hera', 'khim_tay'] as const) expect(e.joueurs[0].faveurs[d]).toBe(avant[d] + 1);
    expect(e.joueurs[0].faveurs.renanda).toBe(avant.renanda);
  });

});

describe('Tour et phases', () => {
  it('enchaîne jeu, combat, actifs puis passe la main avec +1 $', () => {
    let e = jouer(mainsDe3(partieLancee()), { type: 'piocher', joueur: 0 });
    expect(e.phase).toBe('jeu');
    e = jouer(e, { type: 'passer', joueur: 0 });
    expect(e.phase).toBe('combat');
    e = jouer(e, { type: 'passer', joueur: 0 });
    expect(e.phase).toBe('actifs');
    const dollars = e.joueurs[1].dollars;
    e = jouer(e, { type: 'passer', joueur: 0 });
    expect(e).toMatchObject({ joueurActif: 1, phase: 'pioche', tour: 2 });
    expect(e.joueurs[1].dollars).toBe(dollars + 1);
  });

  it('impose de défausser jusqu’à 10 cartes en fin de tour (parties d\'avant la main pleine)', () => {
    let e = positionVide('actifs');
    e.options.mainPleineDetruite = false;
    expect(e.options.tailleMainMax).toBe(10);
    while (e.joueurs[0].main.length < 12) donnerCarte(e, 0, 'hera-saignee');
    e = jouer(e, { type: 'passer', joueur: 0 });
    expect(e.phase).toBe('defausse');
    erreur(e, { type: 'defausser', joueur: 0, cartes: [e.joueurs[0].main[0].uid] });
    e = jouer(e, { type: 'defausser', joueur: 0, cartes: e.joueurs[0].main.slice(0, 2).map((c) => c.uid) });
    expect(e.joueurs[0].main).toHaveLength(10);
    expect(e.joueurActif).toBe(1);
  });

  it("un actif s'utilise une fois, pas après avoir attaqué", () => {
    const e = positionVide('actifs');
    const mage = poser(e, 'khim-tay-mage-de-la-mort', 0, 0, 0);
    const soldat = poser(e, TEMOIN, 0, 1, 0);
    expect(raisonNePeutPasActiver(e, soldat.uid)).toMatch(/pas d'actif/i);
    const apres = jouer(e, { type: 'activer', joueur: 0, source: mage.uid });
    expect(raisonNePeutPasActiver(apres, mage.uid)).toMatch(/déjà utilisé/);
    const e2 = positionVide('actifs');
    const m2 = poser(e2, 'khim-tay-mage-de-la-mort', 0, 0, 0);
    m2.attaques = 1;
    expect(raisonNePeutPasActiver(e2, m2.uid)).toMatch(/a attaqué/);
  });
});

describe('Déplacements', () => {
  it('glisse en ligne droite, bloqué par les pions', () => {
    const e = positionVide();
    const c = poser(e, 'khim-tay-chevalier', 0, 3, 3); // 3 H V
    poser(e, 'hera-guerrier', 1, 3, 5);
    expect(cases(deplacementsPossibles(e, c.uid))).toEqual(cases([
      { x: 3, y: 4 }, { x: 3, y: 2 }, { x: 3, y: 1 }, { x: 3, y: 0 },
      { x: 4, y: 3 }, { x: 5, y: 3 }, { x: 6, y: 3 }, { x: 2, y: 3 }, { x: 1, y: 3 }, { x: 0, y: 3 },
    ]));
  });

  it('saute en L par-dessus les pions, vers une case libre', () => {
    const e = positionVide();
    const d = poser(e, 'renanda-danseuse-mecanique', 0, 0, 0);
    poser(e, 'hera-guerrier', 1, 0, 1);
    poser(e, 'hera-guerrier', 1, 1, 2);
    expect(cases(deplacementsPossibles(e, d.uid))).toEqual(cases([{ x: 2, y: 1 }]));
  });

  it('Vol traverse les pions et les cases détruites', () => {
    const e = positionVide();
    const bete = poser(e, 'hera-la-bete-de-la-lande', 0, 0, 3); // 4 H V D, Vol
    poser(e, TEMOIN, 1, 1, 3);
    e.casesDetruites.push({ x: 0, y: 4 });
    const dest = cases(deplacementsPossibles(e, bete.uid));
    expect(dest).toContain('2,3');
    expect(dest).not.toContain('1,3');
    expect(dest).toContain('0,4');
    const sans = positionVide();
    const c = poser(sans, 'khim-tay-chevalier', 0, 0, 3);
    sans.casesDetruites.push({ x: 0, y: 4 });
    expect(cases(deplacementsPossibles(sans, c.uid))).not.toContain('0,5');
  });

  it('limite à 3 pions déplacés par tour, chacun une fois ; Rapide ne compte pas', () => {
    let e = positionVide();
    const p = [0, 1, 2, 3].map((x) => poser(e, TEMOIN, 0, x, 1)); // 2 V
    const rapide = poser(e, 'renanda-abordeur', 0, 5, 1); // Rapide, se déplace en H
    for (const pion of p.slice(0, 3)) e = jouer(e, { type: 'deplacer', joueur: 0, pion: pion.uid, vers: { x: pion.x, y: 2 } });
    erreur(e, { type: 'deplacer', joueur: 0, pion: p[0].uid, vers: { x: 0, y: 3 } });
    erreur(e, { type: 'deplacer', joueur: 0, pion: p[3].uid, vers: { x: 3, y: 2 } });
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: rapide.uid, vers: { x: 6, y: 1 } });
    expect(e.pionsDeplaces).toHaveLength(3);
  });

  it('les Empereurs comptent dans la limite et se déplacent dans les 8 directions', () => {
    const e = positionVide();
    const emp = poser(e, 'empereur', 0, 3, 3, 'vrai');
    expect(deplacementsPossibles(e, emp.uid)).toHaveLength(8);
    const apres = jouer(e, { type: 'deplacer', joueur: 0, pion: emp.uid, vers: { x: 4, y: 4 } });
    expect(apres.pionsDeplaces).toEqual([emp.uid]);
  });

  it('un pion qui a attaqué ne peut plus se déplacer', () => {
    let e = positionVide();
    const g = poser(e, 'hera-guerrier', 0, 3, 3);
    poser(e, 'khim-tay-chevalier', 1, 3, 4);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: g.uid, cible: { pion: e.pions[1].uid } });
    expect(deplacementsPossibles(e, g.uid)).toEqual([]);
  });
});

describe('Attaques et ligne de tir', () => {
  it("la ligne de tir s'arrête au premier pion, allié compris", () => {
    const e = positionVide();
    const a = poser(e, 'filitus-archer', 0, 0, 0); // portée 4 H V
    const allie = poser(e, TEMOIN, 0, 0, 2);
    const loin = poser(e, 'hera-guerrier', 1, 0, 3);
    const cote = poser(e, 'hera-guerrier', 1, 3, 0);
    const horsPortee = poser(e, 'hera-guerrier', 1, 5, 0);
    const c = ciblesPossibles(e, a.uid).pions;
    expect(c).toContain(cote.uid);
    expect(c).not.toContain(loin.uid);
    expect(c).not.toContain(horsPortee.uid);
    expect(c).not.toContain(allie.uid);
  });

  it('Rayon X traverse les pions interposés', () => {
    const e = positionVide();
    const a = poser(e, 'khim-tay-archer', 0, 0, 0);
    poser(e, TEMOIN, 0, 0, 1);
    const g = poser(e, 'hera-guerrier', 1, 0, 3);
    expect(ciblesPossibles(e, a.uid).pions).toEqual([g.uid]);
  });

  it("une case détruite ne bloque pas la ligne de tir (option réglable)", () => {
    const e = positionVide();
    const a = poser(e, 'filitus-archer', 0, 0, 0);
    const g = poser(e, 'hera-guerrier', 1, 0, 3);
    e.casesDetruites.push({ x: 0, y: 1 });
    expect(ciblesPossibles(e, a.uid).pions).toEqual([g.uid]);
    const bloque = { ...e, options: { ...e.options, caseDetruiteBloqueTir: true } };
    expect(ciblesPossibles(bloque, a.uid).pions).toEqual([]);
  });

  it('attaque le bâtiment de sa colonne depuis la dernière rangée adverse', () => {
    let e = positionVide();
    const bat = poserBatiment(e, 'hera-chapelle-des-goules', 1, 2);
    bat.pv = 4;
    const g = poser(e, 'hera-guerrier', 0, 2, 7);
    const ailleurs = poser(e, 'hera-guerrier', 0, 3, 7);
    expect(ciblesPossibles(e, g.uid).batiments).toEqual([bat.uid]);
    expect(ciblesPossibles(e, ailleurs.uid).batiments).toEqual([]);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: g.uid, cible: { batiment: bat.uid } });
    expect(e.batiments).toEqual([]);
    expect(e.joueurs[1].cimetiere.map((c) => c.modele)).toContain('hera-chapelle-des-goules');
  });

  it('attaque un bâtiment à sa portée : la rangée de bâtiments compte comme une rangée de plus', () => {
    const e = positionVide();
    const bat = poserBatiment(e, 'hera-chapelle-des-goules', 1, 2);
    // Archer (portée 4 H V) : à 4 rangées du bâtiment (rangée 5), dans sa colonne ; trop loin d'une rangée plus bas.
    const archer = poser(e, 'filitus-archer', 0, 2, 4);
    expect(ciblesPossibles(e, archer.uid).batiments).toEqual([bat.uid]);
    const loin = poser(e, 'filitus-archer', 0, 2, 3);
    expect(ciblesPossibles(e, loin.uid).batiments).toEqual([]);
    // Un pion sur la ligne de tir l'arrête (ici l'autre archer, qui est devant).
    const derriere = structuredClone(e);
    derriere.pions.find((p) => p.uid === loin.uid)!.portee.cases = 5;
    expect(ciblesPossibles(derriere, loin.uid).batiments).toEqual([]);
    // Une autre colonne n'est pas à portée d'un tir vertical.
    const cote = poser(e, 'filitus-archer', 0, 3, 7);
    expect(ciblesPossibles(e, cote.uid).batiments).toEqual([]);
    // Ancienne règle (option à false) : seulement depuis la dernière rangée adverse.
    const ancienne = { ...e, options: { ...e.options, batimentsAPortee: false } };
    expect(ciblesPossibles(ancienne, archer.uid).batiments).toEqual([]);
  });

  it('atteint un bâtiment en diagonale, par un saut en L et à distance minimale, dans les deux sens du plateau', () => {
    const e = positionVide();
    const bat = poserBatiment(e, 'hera-chapelle-des-goules', 1, 2);
    const mien = poserBatiment(e, 'hera-chapelle-des-goules', 0, 5);
    // Diagonale : le Chasseur de prime (4 D) en D5 atteint la niche de la colonne C, 3 rangées plus haut... et 3 colonnes à côté.
    const diag = poser(e, 'khim-tay-inquisiteur', 0, 5, 5);
    expect(ciblesPossibles(e, diag.uid).batiments).toEqual([bat.uid]);
    // Saut en L : depuis la dernière rangée, deux colonnes à côté ; depuis l'avant-dernière, une colonne à côté.
    const cavalier = poser(e, TEMOIN, 0, 4, 7);
    cavalier.portee = { cases: 1, directions: [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]], saut: true };
    expect(ciblesPossibles(e, cavalier.uid).batiments).toEqual([bat.uid]);
    cavalier.x = 3; cavalier.y = 6;
    expect(ciblesPossibles(e, cavalier.uid).batiments).toEqual([bat.uid]);
    cavalier.x = 6;
    expect(ciblesPossibles(e, cavalier.uid).batiments).toEqual([]);
    // Distance minimale (7-8 H V, Rayon X, l'ancien Trébuchet) : depuis les rangées 1 et 2, par-dessus les pions ; plus
    // près, le bâtiment est trop proche.
    const treb = poser(e, TEMOIN, 0, 2, 0);
    treb.base.portee = lireMouvement('7-8 H V'); treb.base.motsCles = ['Rayon X'];
    recalculer(e);
    expect(ciblesPossibles(e, treb.uid).batiments).toEqual([bat.uid]);
    treb.y = 1;
    expect(ciblesPossibles(e, treb.uid).batiments).toEqual([bat.uid]);
    treb.y = 2;
    expect(ciblesPossibles(e, treb.uid).batiments).toEqual([]);
    // Le joueur 2 attaque vers le bas du plateau : sa rangée de bâtiments adverse est derrière la rangée 1 du joueur 1.
    const adverse = poser(e, TEMOIN, 1, 5, 3);
    adverse.base.portee = lireMouvement('4 H V');
    recalculer(e);
    e.joueurActif = 1;
    expect(ciblesPossibles(e, adverse.uid).batiments).toEqual([mien.uid]);
    adverse.y = 4;
    expect(ciblesPossibles(e, adverse.uid).batiments).toEqual([]);
  });

  it("un pion éliminé part au cimetière de son propriétaire", () => {
    let e = positionVide();
    const g = poser(e, 'hera-guerrier', 0, 3, 3);
    const c = poser(e, 'khim-tay-archer', 1, 3, 4); // sans effet à sa mort
    c.carte = { uid: 'carteC', modele: 'khim-tay-archer' };
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: g.uid, cible: { pion: c.uid } });
    expect(e.pions.map((p) => p.uid)).toEqual([g.uid]);
    expect(e.joueurs[1].cimetiere.map((x) => x.uid)).toEqual(['carteC']);
  });
});

describe('Les 12 mots-clés', () => {
  it('Rapide : se déplace sans consommer de déplacement', () => {
    let e = positionVide();
    const r = poser(e, 'renanda-abordeur', 0, 0, 1); // se déplace en H
    expect(r.motsCles).toContain('Rapide');
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: r.uid, vers: { x: 1, y: 1 } });
    expect(e.pionsDeplaces).toEqual([]);
  });

  it('Riposte : renvoie son ATK, même à distance et même si le défenseur meurt', () => {
    let e = positionVide();
    const a = poser(e, 'filitus-archer', 0, 0, 0); // 2 ATK, 1 PV
    const m = poser(e, 'hera-assassin-rouge', 1, 0, 3); // Riposte, 3 ATK, 1 PV
    expect(m.motsCles).toContain('Riposte');
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: a.uid, cible: { pion: m.uid } });
    expect(e.pions).toEqual([]); // les deux meurent
    let sansMort = positionVide('combat', { riposteSiMort: false });
    const a2 = poser(sansMort, 'filitus-archer', 0, 0, 0);
    const m2 = poser(sansMort, 'hera-assassin-rouge', 1, 0, 3);
    sansMort = jouer(sansMort, { type: 'attaquer', joueur: 0, pion: a2.uid, cible: { pion: m2.uid } });
    expect(sansMort.pions.map((p) => p.uid)).toEqual([a2.uid]);
  });

  it('Bouclier : annule la première instance de dégâts puis disparaît', () => {
    let e = positionVide();
    const g = poser(e, 'hera-guerrier', 0, 3, 3);
    const g2 = poser(e, 'hera-guerrier', 0, 4, 4);
    const p = poser(e, 'filitus-paladin-de-l-aube', 1, 3, 4); // Bouclier
    fixerStats(e, p, { pv: 4 });
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: g.uid, cible: { pion: p.uid } });
    const paladin = e.pions.find((x) => x.uid === p.uid)!;
    expect(paladin.pv).toBe(4);
    expect(paladin.motsCles).not.toContain('Bouclier');
    // Plus de Bouclier : la seconde attaque (4 ATK) l'élimine.
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: g2.uid, cible: { pion: p.uid } });
    expect(e.pions.some((x) => x.uid === p.uid)).toBe(false);
  });

  it('Camouflage : ne peut être ciblé par les sorts et actifs adverses, mais peut être attaqué', () => {
    const e = positionVide();
    const g = poser(e, 'hera-guerrier', 0, 3, 3);
    const d = poser(e, 'khim-tay-dalpha-enfant-de-la-destruction', 1, 3, 4);
    expect(peutEtreCibleParEffet(d, 0)).toBe(false);
    expect(peutEtreCibleParEffet(d, 1)).toBe(true);
    expect(ciblesPossibles(e, g.uid).pions).toEqual([d.uid]);
  });

  it('Vol : voir les déplacements', () => {
    expect(modele('hera-la-bete-de-la-lande').motsCles).toContain('Vol');
  });

  it('Explosif : touche les 4 cases en croix autour de la cible, alliés compris, pas l’attaquant', () => {
    let e = positionVide();
    const a = poser(e, TEMOIN, 0, 3, 3); // 2 ATK, 2 PV, Explosif, adjacent à la cible
    a.base.motsCles = ['Explosif'];
    recalculer(e);
    const cible = poser(e, 'jeton-muraille', 1, 3, 4); // 2 cases de large : (3,4) et (4,4), 0 ATK, 5 PV
    const voisinAdverse = poser(e, TEMOIN, 1, 2, 4);
    const voisinAllie = poser(e, TEMOIN, 0, 3, 5);
    const voisinDeuxiemeCase = poser(e, TEMOIN, 1, 4, 5);
    const diagonale = poser(e, TEMOIN, 1, 2, 5);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: a.uid, cible: { pion: cible.uid } });
    const pv = (uid: string) => e.pions.find((p) => p.uid === uid)?.pv;
    expect(pv(cible.uid)).toBe(3);
    expect(pv(voisinAdverse.uid)).toBeUndefined(); // 2 PV - 2 : éliminé
    expect(pv(voisinAllie.uid)).toBeUndefined();
    expect(pv(voisinDeuxiemeCase.uid)).toBeUndefined();
    expect(pv(diagonale.uid)).toBe(2);
    expect(pv(a.uid)).toBe(2); // l'attaquant, pourtant adjacent à la cible, n'est pas touché
  });

  it('Double attaque : deux attaques par phase', () => {
    let e = positionVide();
    // La Muraille est contre le bord : le repoussement du Traqueur ne l'éloigne pas.
    const t = poser(e, 'hera-traqueur-de-la-meute', 0, 3, 6);
    const c = poser(e, 'filitus-muraille', 1, 0, 7);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: t.uid, cible: { pion: c.uid } });
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: t.uid, cible: { pion: c.uid } });
    erreur(e, { type: 'attaquer', joueur: 0, pion: t.uid, cible: { pion: c.uid } });
  });

  it('Voyance : voir la pioche', () => {
    expect(modele('khim-tay-oracle-de-l-empire').motsCles).toContain('Voyance');
  });

  it('Ancré : ne peut être déplacé par les effets adverses', () => {
    const e = positionVide();
    const s = poser(e, 'khim-tay-colosse-de-l-oracle', 1, 0, 5);
    expect(s.motsCles).toContain('Ancré');
    expect(peutEtreDeplaceParEffet(s, 0)).toBe(false);
    expect(peutEtreDeplaceParEffet(s, 1)).toBe(true);
  });

  it('Blindé : dégâts réduits de 1, minimum 1, une attaque à 0 reste à 0', () => {
    let e = positionVide();
    const g = poser(e, 'hera-guerrier', 0, 3, 3);
    const a = poser(e, 'filitus-archer', 0, 0, 4);
    const zero = poser(e, 'filitus-rempart', 0, 5, 3); // 0 ATK
    const r = poser(e, 'filitus-golem-de-pierre', 1, 3, 4); // Blindé, 6 PV
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: g.uid, cible: { pion: r.uid } });
    expect(e.pions.find((p) => p.uid === r.uid)!.pv).toBe(3);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: a.uid, cible: { pion: r.uid } });
    expect(e.pions.find((p) => p.uid === r.uid)!.pv).toBe(2);
    expect(zero.atk).toBe(0);
  });

  it('Magnétique : les pions adverses adjacents ne peuvent pas se déplacer, les alliés oui', () => {
    const e = positionVide();
    poser(e, 'khim-tay-geolier', 1, 3, 4);
    const colle = poser(e, TEMOIN, 0, 3, 3);
    const diagonale = poser(e, TEMOIN, 0, 4, 3);
    expect(deplacementsPossibles(e, colle.uid)).toEqual([]);
    expect(deplacementsPossibles(e, diagonale.uid).length).toBeGreaterThan(0);
    const e2 = positionVide();
    poser(e2, 'khim-tay-geolier', 0, 3, 4);
    const allie = poser(e2, TEMOIN, 0, 3, 3);
    expect(deplacementsPossibles(e2, allie.uid).length).toBeGreaterThan(0);
  });
});

describe('Empereurs et victoire', () => {
  it('éliminer le Faux-Empereur ne change rien, le vrai fait gagner', () => {
    let e = positionVide();
    const g = poser(e, 'hera-guerrier', 0, 3, 3);
    const g2 = poser(e, 'hera-guerrier', 0, 5, 3);
    const faux = poser(e, 'empereur', 1, 3, 4, 'faux');
    const vrai = poser(e, 'empereur', 1, 5, 4, 'vrai');
    poser(e, 'empereur', 0, 0, 0, 'vrai');
    fixerStats(e, g, { atk: 5 }); fixerStats(e, g2, { atk: 5 });
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: g.uid, cible: { pion: faux.uid } });
    expect(e.resultat).toBeNull();
    const r = appliquer(e, { type: 'attaquer', joueur: 0, pion: g2.uid, cible: { pion: vrai.uid } });
    expect(r.etat.resultat?.vainqueur).toBe(0);
    expect(r.etat.phase).toBe('terminee');
    expect(() => appliquer(r.etat, { type: 'passer', joueur: 0 })).toThrow(ErreurRegle);
  });

  it('les deux vrais Empereurs tombés en même temps : partie nulle (réglable)', () => {
    const preparer = (options = {}) => {
      const e = positionVide('combat', options);
      const a = poser(e, 'empereur', 0, 3, 3, 'vrai');
      const b = poser(e, 'empereur', 1, 3, 4, 'vrai');
      a.pv = 1; b.pv = 1;
      b.motsCles.push('Riposte');
      return jouer(e, { type: 'attaquer', joueur: 0, pion: a.uid, cible: { pion: b.uid } });
    };
    expect(preparer().resultat?.vainqueur).toBeNull();
    expect(preparer({ doubleMortEmpereurs: 'joueur_actif' }).resultat?.vainqueur).toBe(0);
  });

  it("l'abandon donne la victoire à l'adversaire", () => {
    const e = jouer(partieLancee(), { type: 'abandonner', joueur: 1 });
    expect(e.resultat?.vainqueur).toBe(0);
  });
});

describe('Hasard reproductible et vue filtrée', () => {
  it('la même graine donne les mêmes decks ; une autre graine, d’autres decks', () => {
    expect(nouvellePartie(7).construits.piles).toEqual(nouvellePartie(7).construits.piles);
    expect(nouvellePartie(7).construits.piles[1]).not.toEqual(nouvellePartie(8).construits.piles[1]);
  });

  it("rejoue une partie à l'identique depuis la graine et l'historique", () => {
    const e = jouer(partieLancee(3), { type: 'piocher', joueur: 0 }, { type: 'passer', joueur: 0 });
    const copie = rejouer(3, { ...REGLES_DES_TESTS, decksConstruits: decksDesTests() }, e.historique);
    expect(copie).toEqual(e);
  });

  it("ne montre ni la main, ni le vrai Empereur, ni la pioche, ni les decks de l'adversaire", () => {
    const depart = partieLancee();
    poser(depart, 'khim-tay-oracle-de-l-empire', 0, 5, 1); // Voyance : la pioche se choisit parmi 2 cartes
    const e = jouer(depart, { type: 'piocher', joueur: 0 });
    const vue1 = vuePour(e, 1);
    expect(vue1.main).toEqual(e.joueurs[1].main);
    expect(vue1.joueurs[0].tailleMain).toBe(e.joueurs[0].main.length);
    expect(JSON.stringify(vue1)).not.toContain(e.joueurs[0].main[0].uid);
    expect(vue1.pioche?.cartes).toBeNull();
    expect(vuePour(e, 0).pioche?.cartes).toHaveLength(2);
    expect(vue1.pions.filter((p) => p.proprietaire === 0 && p.empereur).map((p) => p.empereur)).toEqual(['inconnu', 'inconnu']);
    expect(vue1.pions.filter((p) => p.proprietaire === 1).map((p) => p.empereur)).toEqual(['vrai', 'faux']);
    expect(vue1).not.toHaveProperty('decks');
    expect(vue1.construits.piles).toEqual([e.construits.piles[0].length, e.construits.piles[1].length]);
    expect(JSON.stringify(vue1)).not.toContain(e.construits.piles[0][0].uid);
    expect(vue1).not.toHaveProperty('hasard');
    expect(vue1).not.toHaveProperty('historique');
    const { evenements } = appliquer(e, { type: 'garder_carte', joueur: 0, index: 0 });
    const garde = evenementsPour(evenements, 1).find((ev) => ev.type === 'carte_gardee');
    expect(garde).toMatchObject({ carte: { modele: '?' } });
    expect(autre(0)).toBe(1);
  });
});
