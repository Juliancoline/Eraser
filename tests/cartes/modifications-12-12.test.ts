// Cartes modifiées par Julian dans l'atelier le 12/12/2026 au soir (45 documents reportés) : un test par carte dont
// l'effet a changé. Ces cartes sont pensées pour le mode « un deck par joueur » (« piochez 1 carte » = la carte du
// dessus de son deck, « de votre choix » = la divinité choisie) : leurs tests jouent dans ce mode.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { appliquer, cartesAPiocher, raisonNePeutPasActiver } from '../../src/moteur/partie.ts';
import { ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Deck, Etat, IdJoueur, Phase } from '../../src/moteur/types.ts';
import {
  choisir, deckDe, donnerCarte, fixerDeck, jouer, mainDe, option, pion, poser, poserBatiment, positionConstruite, TEMOIN,
} from '../aide.ts';

const erreur = (etat: Etat, action: Action, message?: RegExp) => expect(() => appliquer(etat, action)).toThrow(message ?? ErreurRegle);
const sansFaveurs = (): Record<Deck, number> => ({ khim_tay: 0, hera: 0, filitus: 0, renanda: 0 });

/** Donne la carte au joueur 0 avec juste de quoi la payer, puis la joue. */
function jouerCarte(e: Etat, id: string, extra: { case?: { x: number; y: number }; colonne?: number; x?: number } = {}): Etat {
  const uid = donnerCarte(e, 0, id);
  const m = modele(id);
  for (const [d, n] of Object.entries(m.coutFaveurs)) if (n !== 'X') e.joueurs[0].faveurs[d as Deck] += Number(n);
  e.joueurs[0].dollars += m.coutDollars;
  return jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, ...extra });
}

const activer = (e: Etat, source: string, index = 0): Etat => jouer(e, { type: 'activer', joueur: 0, source, capacite: index });

/** Avance la partie (tour par phases des tests) jusqu'à la phase demandée du joueur demandé, en répondant 0 aux choix. */
function avancer(e: Etat, phase: Phase, joueur: IdJoueur): Etat {
  for (let garde = 0; garde < 60 && !e.resultat && !(e.phase === phase && e.joueurActif === joueur && !e.decision); garde++) {
    if (e.decision) { e = choisir(e, 0); continue; }
    const j = e.joueurActif;
    if (e.phase === 'pioche') e = jouer(e, e.pioche ? { type: 'garder_carte', joueur: j, index: 0 } : { type: 'piocher', joueur: j });
    else e = jouer(e, { type: 'passer', joueur: j });
  }
  return e;
}

/** Deck neutre (des pions communs témoins) pour qu'une pioche ne tombe sur rien de particulier. */
const neutre = (n: number) => Array.from({ length: n }, () => 'universelles-mercenaire');

describe('Pioche et Voyance en mode « un deck par joueur » (règles du 12/12/2026 et du 16/12/2026)', () => {
  it('Voyance : la pioche du tour se fait parmi 2 cartes, 3 avec deux sources de Voyance (16/12/2026 au soir) ; les autres vont au cimetière', () => {
    let e = positionConstruite('pioche');
    expect(cartesAPiocher(e, 0)).toBe(1);
    poser(e, 'khim-tay-oracle-de-l-empire', 0, 0, 1); // Voyance
    expect(cartesAPiocher(e, 0)).toBe(2);
    poser(e, 'khim-tay-anemos', 0, 1, 1); // Voyance aussi
    expect(cartesAPiocher(e, 0)).toBe(3);
    // Avant le 16/12/2026 au soir (option voyanceDeuxCartes absente) : 3 cartes, 4 avec deux sources.
    expect(cartesAPiocher({ ...e, options: { ...e.options, voyanceDeuxCartes: undefined } }, 0)).toBe(4);
    fixerDeck(e, 0, ['khim-tay-chevalier', 'khim-tay-guerrier', 'khim-tay-archer', 'khim-tay-mur', 'hera-guerrier', 'hera-archer']);
    e = jouer(e, { type: 'piocher', joueur: 0 });
    expect(e.pioche!.cartes.map((c) => c.modele)).toEqual(['khim-tay-chevalier', 'khim-tay-guerrier', 'khim-tay-archer']);
    e = jouer(e, { type: 'garder_carte', joueur: 0, index: 2 });
    expect(mainDe(e, 0)).toEqual(['khim-tay-archer']);
    // Depuis le 16/12/2026 (option voyanceCimetiere), les cartes regardées qu'on ne garde pas vont au cimetière.
    expect(deckDe(e, 0)).toEqual(['khim-tay-mur', 'hera-guerrier', 'hera-archer']);
    expect(e.joueurs[0].cimetiere.map((c) => c.modele)).toEqual(['khim-tay-chevalier', 'khim-tay-guerrier']);
    // Sans l'option (parties d'avant) : elles passent sous le deck.
    let f = positionConstruite('pioche', { voyanceCimetiere: false, voyanceDeuxCartes: false });
    poser(f, 'khim-tay-oracle-de-l-empire', 0, 0, 1);
    fixerDeck(f, 0, ['khim-tay-chevalier', 'khim-tay-guerrier', 'khim-tay-archer', 'hera-guerrier']);
    f = jouer(f, { type: 'piocher', joueur: 0 }, { type: 'garder_carte', joueur: 0, index: 1 });
    expect(deckDe(f, 0)).toEqual(['hera-guerrier', 'khim-tay-chevalier', 'khim-tay-archer']);
    expect(f.joueurs[0].cimetiere).toEqual([]);
  });

  it('Voyance ne s\'applique plus aux cartes piochées par un effet (Moisson : les 2 cartes du dessus, règle du 16/12/2026)', () => {
    let e = positionConstruite('jeu');
    poser(e, 'khim-tay-oracle-de-l-empire', 0, 0, 1);
    fixerDeck(e, 0, ['khim-tay-chevalier', 'khim-tay-guerrier', 'khim-tay-archer', 'khim-tay-mur', 'hera-guerrier']);
    e = jouerCarte(e, 'khim-tay-presage');
    expect(e.decision).toBeNull();
    expect(mainDe(e, 0)).toEqual(['khim-tay-chevalier', 'khim-tay-guerrier']);
    expect(deckDe(e, 0)).toEqual(['khim-tay-archer', 'khim-tay-mur', 'hera-guerrier']);
    // Sans l'option voyanceCimetiere (parties d'avant) : chaque carte se choisit parmi 3.
    let f = positionConstruite('jeu', { voyanceCimetiere: false });
    poser(f, 'khim-tay-oracle-de-l-empire', 0, 0, 1);
    fixerDeck(f, 0, ['khim-tay-chevalier', 'khim-tay-guerrier', 'khim-tay-archer', 'khim-tay-mur', 'hera-guerrier']);
    f = jouerCarte(f, 'khim-tay-presage');
    expect(f.decision!.options.map((o) => ('carte' in o ? o.carte.modele : ''))).toEqual(['khim-tay-chevalier', 'khim-tay-guerrier', 'khim-tay-archer']);
  });
});

describe('Pioches : la carte du dessus de son deck', () => {
  it('khim-tay-presage (Moisson) : 3 faveurs Khim Tay, piochez 2 cartes', () => {
    expect(modele('khim-tay-presage').coutFaveurs).toEqual({ khim_tay: 3 });
    let e = positionConstruite('jeu');
    fixerDeck(e, 0, ['khim-tay-chevalier', 'khim-tay-guerrier', 'khim-tay-archer']);
    e = jouerCarte(e, 'khim-tay-presage');
    expect(mainDe(e, 0)).toEqual(['khim-tay-chevalier', 'khim-tay-guerrier']);
    expect(deckDe(e, 0)).toEqual(['khim-tay-archer']);
  });

  it('khim-tay-lame-furtive (Loup Le Baud) : actif, piochez 1 carte ; il gagne +1 ATK par carte piochée', () => {
    let e = positionConstruite('actifs');
    const loup = poser(e, 'khim-tay-lame-furtive', 0, 2, 1);
    fixerDeck(e, 0, ['khim-tay-chevalier', 'khim-tay-guerrier']);
    e = activer(e, loup.uid);
    expect(mainDe(e, 0)).toEqual(['khim-tay-chevalier']);
    expect(pion(e, loup.uid)!.atk).toBe(loup.atk + 1);
  });

  it('khim-tay-tisseuse-de-toile (Umis Grise) : Voyance ; actif, piochez 2 cartes (les 2 du dessus : la Voyance ne joue qu\'à la pioche du tour)', () => {
    let e = positionConstruite('actifs');
    const umis = poser(e, 'khim-tay-tisseuse-de-toile', 0, 2, 1);
    expect(modele('khim-tay-tisseuse-de-toile').coutFaveurs).toEqual({ khim_tay: 2, renanda: 2 });
    fixerDeck(e, 0, ['khim-tay-chevalier', 'khim-tay-guerrier', 'khim-tay-archer', 'khim-tay-mur']);
    fixerDeck(e, 1, ['hera-guerrier']);
    e = activer(e, umis.uid);
    expect(mainDe(e, 0)).toEqual(['khim-tay-chevalier', 'khim-tay-guerrier']);
    expect(mainDe(e, 1)).toEqual([]); // l'adversaire ne pioche plus
  });

  it('renanda-desespoir (Neona Raxh) : actif, chaque joueur défausse 1 carte de sa main, au choix de chacun', () => {
    expect(modele('renanda-desespoir')).toMatchObject({ atk: 3, pv: 2, coutFaveurs: { khim_tay: 1, renanda: 2 } });
    let e = positionConstruite('actifs');
    const neona = poser(e, 'renanda-desespoir', 0, 2, 1);
    e.joueurs[0].main = [];
    e.joueurs[1].main = [];
    donnerCarte(e, 0, 'renanda-archer'); donnerCarte(e, 0, 'renanda-chevalier');
    donnerCarte(e, 1, 'hera-guerrier'); donnerCarte(e, 1, 'hera-archer');
    e = activer(e, neona.uid, 0);
    const joueurs = new Set<number>();
    for (let n = 0; e.decision && n < 4; n++) {
      joueurs.add(e.decision.joueur);
      const j = e.decision.joueur;
      e = jouer(e, { type: 'choisir', joueur: j, option: option(e, { carte: j === 0 ? 'renanda-chevalier' : 'hera-archer' }) });
    }
    expect([...joueurs].sort()).toEqual([0, 1]); // chacun choisit dans sa main
    expect(mainDe(e, 0)).toEqual(['renanda-archer']);
    expect(mainDe(e, 1)).toEqual(['hera-guerrier']);
    expect(e.joueurs[0].cimetiere.map((c) => c.modele)).toContain('renanda-chevalier');
    expect(e.joueurs[1].cimetiere.map((c) => c.modele)).toContain('hera-archer');
    // Un joueur sans carte n'en défausse pas : l'actif sert quand même.
    let f = positionConstruite('actifs');
    const n2 = poser(f, 'renanda-desespoir', 0, 2, 1);
    f.joueurs[0].main = [];
    f.joueurs[1].main = [];
    donnerCarte(f, 1, 'hera-guerrier');
    f = activer(f, n2.uid, 0);
    expect(f.decision).toBeNull(); // une seule carte : choisie d'office
    expect(mainDe(f, 1)).toEqual([]);
  });

  it('renanda-desespoir (Neona Raxh) : actif, chaque joueur pioche 1 carte ; une carte détruite par une main pleine part au cimetière', () => {
    let e = positionConstruite('actifs');
    const neona = poser(e, 'renanda-desespoir', 0, 2, 1);
    e.joueurs[0].main = [];
    e.joueurs[1].main = [];
    fixerDeck(e, 0, ['renanda-chevalier']);
    fixerDeck(e, 1, ['hera-guerrier']);
    e = activer(e, neona.uid, 1);
    expect(mainDe(e, 0)).toEqual(['renanda-chevalier']);
    expect(mainDe(e, 1)).toEqual(['hera-guerrier']);
    // Main pleine : la carte piochée est détruite.
    let f = positionConstruite('actifs');
    const n2 = poser(f, 'renanda-desespoir', 0, 2, 1);
    fixerDeck(f, 0, ['renanda-chevalier']);
    for (let i = f.joueurs[0].main.length; i < f.options.tailleMainMax; i++) donnerCarte(f, 0, 'renanda-archer');
    f = activer(f, n2.uid, 1);
    expect(f.joueurs[0].cimetiere.map((c) => c.modele)).toContain('renanda-chevalier');
    expect(f.joueurs[0].main).toHaveLength(f.options.tailleMainMax);
  });

  it('hera-fosse-aux-cadavres : produit des faveurs Héra ; actif, sacrifiez un pion allié pour piocher 1 carte', () => {
    let e = positionConstruite('actifs');
    const fosse = poserBatiment(e, 'hera-fosse-aux-cadavres', 0, 2);
    const allie = poser(e, TEMOIN, 0, 1, 1);
    fixerDeck(e, 0, ['hera-guerrier', 'hera-archer']);
    e = activer(e, fosse.uid);
    expect(pion(e, allie.uid)).toBeUndefined();
    expect(mainDe(e, 0)).toEqual(['hera-guerrier']);
  });

  it('renanda-rail (Nouveau départ) : chaque joueur défausse sa main puis pioche 5 cartes de son deck', () => {
    let e = positionConstruite('jeu');
    fixerDeck(e, 0, neutre(6));
    fixerDeck(e, 1, ['hera-guerrier', 'hera-archer', 'hera-chevalier', 'hera-mur', 'hera-tour', 'hera-guerrier']);
    donnerCarte(e, 0, 'khim-tay-chevalier');
    donnerCarte(e, 1, 'hera-chevalier');
    e = jouerCarte(e, 'renanda-rail');
    expect(mainDe(e, 0)).toEqual(neutre(5));
    expect(mainDe(e, 1)).toEqual(['hera-guerrier', 'hera-archer', 'hera-chevalier', 'hera-mur', 'hera-tour']);
    expect(e.joueurs[0].cimetiere.map((c) => c.modele)).toContain('khim-tay-chevalier');
    expect(e.joueurs[1].cimetiere.map((c) => c.modele)).toEqual(['hera-chevalier']);
  });

  it('universelles-butin-de-guerre : épique ; piochez 1 carte, que vous pouvez jouer gratuitement ce tour', () => {
    expect(modele('universelles-butin-de-guerre').rarete).toBe('Épique');
    let e = positionConstruite('jeu');
    fixerDeck(e, 0, ['khim-tay-chevalier']);
    e = jouerCarte(e, 'universelles-butin-de-guerre');
    const pioche = e.joueurs[0].main.find((c) => c.modele === 'khim-tay-chevalier')!;
    e.joueurs[0].faveurs = sansFaveurs();
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: pioche.uid, case: { x: 0, y: 0 } });
    expect(e.pions.some((p) => p.modele === 'khim-tay-chevalier')).toBe(true);
  });

  it('khim-tay-interdit (Pris dans la toile, 16/12/2026) : Rare, 5 faveurs Khim Tay ; vos pions Araignée gagnent +2 déplacement jusqu\'à la fin du tour', () => {
    expect(modele('khim-tay-interdit')).toMatchObject({ nom: 'Pris dans la toile', rarete: 'Rare', coutFaveurs: { khim_tay: 5 } });
    let e = positionConstruite('jeu');
    poser(e, 'empereur', 0, 3, 0, 'vrai'); poser(e, 'empereur', 1, 3, 7, 'vrai');
    const araignee = poser(e, 'khim-tay-araignee-du-val-hemu', 0, 1, 1); // 4 H V
    const jeton = poser(e, 'jeton-araignee', 0, 5, 1);
    const autre = poser(e, TEMOIN, 0, 6, 1); // 2 V, pas une Araignée
    const adverse = poser(e, 'khim-tay-tiseuse-de-toile', 1, 2, 6);
    expect(pion(e, araignee.uid)!.deplacement.cases).toBe(4);
    e = jouerCarte(e, 'khim-tay-interdit');
    expect(e.joueurs[0].faveurs.khim_tay).toBe(0);
    expect(pion(e, araignee.uid)!.deplacement.cases).toBe(6);
    expect(pion(e, jeton.uid)!.deplacement.cases).toBe(6);
    expect(pion(e, autre.uid)!.deplacement.cases).toBe(2);
    expect(pion(e, adverse.uid)!.deplacement.cases).toBe(4);
    e = avancer(e, 'jeu', 1);
    expect(pion(e, araignee.uid)!.deplacement.cases).toBe(4); // jusqu'à la fin du tour
  });
});

describe('Cartes qui cherchent dans le deck', () => {
  it('filitus-paix-de-filitus (L\'ère de Filitus) : 6 faveurs Filitus, piochez les 2 premières cartes épiques Filitus de votre deck', () => {
    expect(modele('filitus-paix-de-filitus').coutFaveurs).toEqual({ filitus: 6 });
    let e = positionConstruite('jeu');
    fixerDeck(e, 0, ['filitus-chevalier', 'hera-zajaex-us', 'filitus-l-elue', 'filitus-archer', 'filitus-reliquaire-vivant', 'filitus-perfection']);
    expect(['hera-zajaex-us', 'filitus-l-elue', 'filitus-reliquaire-vivant', 'filitus-perfection'].map((id) => modele(id).rarete)).toEqual(['Épique', 'Épique', 'Épique', 'Épique']);
    e = jouerCarte(e, 'filitus-paix-de-filitus');
    // Le Reliquaire vivant est universel depuis le 16/12/2026 : ce n'est plus une épique Filitus.
    expect(mainDe(e, 0)).toEqual(['filitus-l-elue', 'filitus-perfection']);
    expect(deckDe(e, 0)).toEqual(['filitus-chevalier', 'hera-zajaex-us', 'filitus-archer', 'filitus-reliquaire-vivant']);
  });

  it('hera-edit-d-hera (L\'ère d\'Héra) : rare, 6 faveurs Héra, piochez les 2 premières cartes épiques Héra de votre deck', () => {
    expect(modele('hera-edit-d-hera')).toMatchObject({ rarete: 'Rare', exemplaires: 2, coutFaveurs: { hera: 6 } });
    let e = positionConstruite('jeu');
    fixerDeck(e, 0, ['hera-guerrier', 'hera-zajaex-us']);
    e = jouerCarte(e, 'hera-edit-d-hera');
    expect(mainDe(e, 0)).toEqual(['hera-zajaex-us']); // une seule épique Héra : il prend ce qu'il trouve
  });

  it('renanda-savoir-multiple (Polythéiste) : piochez 1 carte de chaque divinité de votre deck (la première de chacune)', () => {
    expect(modele('renanda-savoir-multiple')).toMatchObject({ nom: 'Polythéiste', coutFaveurs: { filitus: 1, khim_tay: 1, renanda: 1 } });
    let e = positionConstruite('jeu');
    fixerDeck(e, 0, ['universelles-mercenaire', 'hera-guerrier', 'hera-archer', 'khim-tay-chevalier', 'filitus-archer']);
    e = jouerCarte(e, 'renanda-savoir-multiple');
    expect(mainDe(e, 0).sort()).toEqual(['filitus-archer', 'hera-guerrier', 'khim-tay-chevalier']);
    expect(deckDe(e, 0)).toEqual(['universelles-mercenaire', 'hera-archer']);
  });

  it('universelles-conseil-de-guerre : 6 PO, piochez le premier pion, le premier sort et le premier bâtiment de votre deck', () => {
    expect(modele('universelles-conseil-de-guerre').coutDollars).toBe(6);
    let e = positionConstruite('jeu');
    fixerDeck(e, 0, ['khim-tay-presage', 'khim-tay-mur', 'khim-tay-temple-de-khim-tay', 'khim-tay-oubli', 'khim-tay-chevalier']);
    e = jouerCarte(e, 'universelles-conseil-de-guerre');
    expect(mainDe(e, 0)).toEqual(['khim-tay-mur', 'khim-tay-presage', 'khim-tay-temple-de-khim-tay']);
    expect(deckDe(e, 0)).toEqual(['khim-tay-oubli', 'khim-tay-chevalier']);
  });

  it('universelles-corvee-des-batisseurs (Plan de la ville) : 2 PO, piochez le premier bâtiment de votre deck', () => {
    expect(modele('universelles-corvee-des-batisseurs')).toMatchObject({ nom: 'Plan de la ville', coutDollars: 2 });
    let e = positionConstruite('jeu');
    fixerDeck(e, 0, ['khim-tay-chevalier', 'khim-tay-temple-de-khim-tay']);
    e = jouerCarte(e, 'universelles-corvee-des-batisseurs');
    expect(mainDe(e, 0)).toEqual(['khim-tay-temple-de-khim-tay']);
  });

  it('filitus-maison-des-batisseurs (Belleville) : produit des PO ; actif, payez 2 PO pour piocher le premier bâtiment de votre deck', () => {
    let e = positionConstruite('actifs');
    const b = poserBatiment(e, 'filitus-maison-des-batisseurs', 0, 2);
    fixerDeck(e, 0, ['filitus-chevalier', 'filitus-puits-benit']);
    e.joueurs[0].dollars = 1;
    expect(raisonNePeutPasActiver(e, b.uid, 0)).toBe('Ressources insuffisantes.');
    e.joueurs[0].dollars = 2;
    e = activer(e, b.uid);
    expect(e.joueurs[0].dollars).toBe(0);
    expect(mainDe(e, 0)).toEqual(['filitus-puits-benit']);
    expect(deckDe(e, 0)).toEqual(['filitus-chevalier']);
  });

  it('filitus-reconstruction : détruisez un de vos bâtiments, puis posez gratuitement le premier bâtiment de votre deck', () => {
    let e = positionConstruite('jeu');
    const vieux = poserBatiment(e, 'filitus-maison-des-batisseurs', 0, 2);
    fixerDeck(e, 0, ['filitus-chevalier', 'filitus-citadelle-de-filitus']);
    e = jouerCarte(e, 'filitus-reconstruction');
    e = choisir(e, option(e, { choix: '2' })); // l'emplacement libéré
    expect(e.batiments.some((b) => b.uid === vieux.uid)).toBe(false);
    expect(e.batiments.find((b) => b.proprietaire === 0)).toMatchObject({ modele: 'filitus-citadelle-de-filitus', colonne: 2, niveau: 1 });
    expect(deckDe(e, 0)).toEqual(['filitus-chevalier']);
  });

  it('hera-ossuaire-d-hera (Plaine de la Victoire) : produit des faveurs Filitus ; actif, 5 faveurs Filitus pour invoquer gratuitement le premier pion de votre deck', () => {
    let e = positionConstruite('actifs');
    const b = poserBatiment(e, 'hera-ossuaire-d-hera', 0, 2);
    fixerDeck(e, 0, ['hera-edit-d-hera', 'hera-guerrier']); // un sort, puis un pion
    e.joueurs[0].faveurs.filitus = 4;
    expect(raisonNePeutPasActiver(e, b.uid, 0)).toBe('Ressources insuffisantes.');
    e.joueurs[0].faveurs.filitus = 5;
    e = activer(e, b.uid);
    e = choisir(e, option(e, { case: { x: 5, y: 1 } }));
    expect(e.joueurs[0].faveurs.filitus).toBe(0);
    expect(e.pions.find((p) => p.modele === 'hera-guerrier')).toMatchObject({ x: 5, y: 1, proprietaire: 0 });
    expect(deckDe(e, 0)).toEqual(['hera-edit-d-hera']);
  });

  it('universelles-place-d-armes (Marché) : plus de production ; trois actifs à 5 / 4 / 2, 10 / 9 / 7 et 15 / 14 / 12 PO pour la première carte commune, rare ou épique', () => {
    let e = positionConstruite('actifs');
    const marche = poserBatiment(e, 'universelles-place-d-armes', 0, 2);
    fixerDeck(e, 0, ['khim-tay-dalpha-enfant-de-la-destruction', 'khim-tay-lame-furtive', 'khim-tay-chevalier']);
    expect(['khim-tay-dalpha-enfant-de-la-destruction', 'khim-tay-lame-furtive', 'khim-tay-chevalier'].map((id) => modele(id).rarete)).toEqual(['Épique', 'Rare', 'Commun']);
    e.joueurs[0].dollars = 4;
    expect(raisonNePeutPasActiver(e, marche.uid, 0)).toBe('Ressources insuffisantes.');
    e.joueurs[0].dollars = 5;
    e = activer(e, marche.uid, 0);
    expect(e.joueurs[0].dollars).toBe(0);
    expect(mainDe(e, 0)).toEqual(['khim-tay-chevalier']);
    // Niveau 3 : 3 PO de moins.
    let f = positionConstruite('actifs');
    const m3 = poserBatiment(f, 'universelles-place-d-armes', 0, 2, 3);
    fixerDeck(f, 0, ['khim-tay-dalpha-enfant-de-la-destruction', 'khim-tay-lame-furtive']);
    f.joueurs[0].dollars = 12;
    f = activer(f, m3.uid, 2);
    expect(f.joueurs[0].dollars).toBe(0);
    expect(mainDe(f, 0)).toEqual(['khim-tay-dalpha-enfant-de-la-destruction']);
    // Niveau 2 : la rare coûte 9 PO.
    let g = positionConstruite('actifs');
    const m2 = poserBatiment(g, 'universelles-place-d-armes', 0, 2, 2);
    fixerDeck(g, 0, ['khim-tay-lame-furtive']);
    g.joueurs[0].dollars = 9;
    g = activer(g, m2.uid, 1);
    expect(g.joueurs[0].dollars).toBe(0);
    expect(mainDe(g, 0)).toEqual(['khim-tay-lame-furtive']);
  });
});

describe('Faveurs de la divinité de votre choix', () => {
  it('filitus-moisson (Trésor, 16/12/2026) : gagnez 4 PO', () => {
    expect(modele('filitus-moisson').nom).toBe('Trésor');
    let e = positionConstruite('jeu');
    const po = e.joueurs[0].dollars;
    e = jouerCarte(e, 'filitus-moisson');
    expect(e.decision).toBeNull();
    expect(e.joueurs[0].dollars).toBe(po + 4);
    expect(e.joueurs[0].faveurs).toEqual(sansFaveurs());
  });

  it('universelles-emissaire-des-quatre-cours (Prière ouverte) : sort (16/12/2026), gagnez 4 faveurs de la divinité de votre choix', () => {
    expect(modele('universelles-emissaire-des-quatre-cours')).toMatchObject({ categorie: 'Sort', coutDollars: 2 });
    let e = positionConstruite('jeu');
    e = jouerCarte(e, 'universelles-emissaire-des-quatre-cours');
    e = choisir(e, option(e, { deck: 'hera' }));
    expect(e.joueurs[0].faveurs).toEqual({ ...sansFaveurs(), hera: 4 });
    expect(e.joueurs[0].dollars).toBe(0);
    expect(e.pions.some((p) => p.modele === 'universelles-emissaire-des-quatre-cours')).toBe(false);
  });

  it('universelles-le-connetable (Père Saltim) : Dieu ; actif, 10 faveurs de la divinité de votre choix, ou piochez 2 cartes ; un seul des deux par tour', () => {
    expect(modele('universelles-le-connetable').types).toEqual(['Dieu', 'Guerrier']);
    let e = positionConstruite('actifs');
    const p = poser(e, 'universelles-le-connetable', 0, 2, 1);
    fixerDeck(e, 0, ['khim-tay-chevalier', 'khim-tay-guerrier', 'khim-tay-archer']);
    const avant = structuredClone(e);
    e = activer(e, p.uid, 0);
    e = choisir(e, option(e, { deck: 'filitus' }));
    expect(e.joueurs[0].faveurs.filitus).toBe(10);
    erreur(e, { type: 'activer', joueur: 0, source: p.uid, capacite: 1 });
    e = activer(avant, p.uid, 1);
    expect(mainDe(e, 0)).toEqual(['khim-tay-chevalier', 'khim-tay-guerrier']);
  });

  it('universelles-marche-aux-armes (Marché ambulant) : produit 1 / 2 / 3 PO ; actif, 1 faveur de la divinité de votre choix', () => {
    let e = positionConstruite('actifs');
    const b = poserBatiment(e, 'universelles-marche-aux-armes', 0, 2);
    e = activer(e, b.uid);
    e = choisir(e, option(e, { deck: 'khim_tay' }));
    expect(e.joueurs[0].faveurs).toEqual({ ...sansFaveurs(), khim_tay: 1 });
  });

  it('khim-tay-temple-de-khim-tay (Antiquaire) : produit des PO ; actif, payez 2 PO pour piocher 1 carte', () => {
    let e = positionConstruite('actifs');
    const b = poserBatiment(e, 'khim-tay-temple-de-khim-tay', 0, 2);
    fixerDeck(e, 0, ['khim-tay-chevalier', 'khim-tay-guerrier']);
    e.joueurs[0].dollars = 1;
    expect(raisonNePeutPasActiver(e, b.uid, 0)).toBe('Ressources insuffisantes.');
    e.joueurs[0].dollars = 2;
    e = activer(e, b.uid);
    expect(e.joueurs[0].dollars).toBe(0);
    expect(mainDe(e, 0)).toEqual(['khim-tay-chevalier']);
  });

  it('khim-tay-douaniere-de-naa-dry (Kal\'Go) : actif, 1 faveur Khim Tay ; autre actif, +1 ATK et +1 PV à un allié aléatoire', () => {
    let e = positionConstruite('actifs');
    const p = poser(e, 'khim-tay-douaniere-de-naa-dry', 0, 2, 1);
    e = activer(e, p.uid, 0);
    expect(e.decision).toBeNull(); // plus de choix de divinité (16/12/2026)
    expect(e.joueurs[0].faveurs).toEqual({ ...sansFaveurs(), khim_tay: 1 });
  });

  it('filitus-puits-benit (Temple des Dix) : produit des faveurs Filitus ; actif, gagnez 1 faveur Filitus', () => {
    let e = positionConstruite('actifs');
    const b = poserBatiment(e, 'filitus-puits-benit', 0, 2);
    e = activer(e, b.uid);
    expect(e.joueurs[0].faveurs).toEqual({ ...sansFaveurs(), filitus: 1 });
  });

  it('hera-autel-du-sacrifice : produit des faveurs Héra ; actif, 1 dégât à un de vos Empereurs pour 2 faveurs Héra', () => {
    let e = positionConstruite('actifs');
    const b = poserBatiment(e, 'hera-autel-du-sacrifice', 0, 2);
    const emp = poser(e, 'empereur', 0, 3, 0, 'vrai');
    e = activer(e, b.uid);
    if (e.decision?.options.some((o) => 'pion' in o)) e = choisir(e, option(e, { pion: emp.uid }));
    expect(pion(e, emp.uid)!.pv).toBe(emp.pv - 1);
    expect(e.joueurs[0].faveurs).toEqual({ ...sansFaveurs(), hera: 2 });
  });

  it('filitus-reliquaire-vivant (Constante Desäng) : 1 faveur de chaque divinité ; actif, 1 à 4 faveurs aléatoires de chacune des 4 divinités', () => {
    expect(modele('filitus-reliquaire-vivant').coutFaveurs).toEqual({ filitus: 1, hera: 1, khim_tay: 1, renanda: 1 });
    const vus = new Set<number>();
    for (let graine = 0; graine < 30; graine++) {
      let e = positionConstruite('actifs');
      e.hasard = graine * 7919 + 1;
      const p = poser(e, 'filitus-reliquaire-vivant', 0, 2, 1);
      e = activer(e, p.uid);
      for (const n of Object.values(e.joueurs[0].faveurs)) { expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(4); vus.add(n); }
    }
    expect([...vus].sort()).toEqual([1, 2, 3, 4]);
  });

  it('universelles-tribut-des-quatre-royaumes (Athéisme) : épique, coûte X faveurs de chaque divinité ; gagnez X PO', () => {
    expect(modele('universelles-tribut-des-quatre-royaumes')).toMatchObject({ nom: 'Athéisme', rarete: 'Épique', coutDollars: 0 });
    let e = positionConstruite('jeu');
    e.joueurs[0].faveurs = { khim_tay: 3, hera: 3, filitus: 3, renanda: 5 };
    e.joueurs[0].dollars = 0;
    e = jouerCarte(e, 'universelles-tribut-des-quatre-royaumes', { x: 3 });
    expect(e.joueurs[0].faveurs).toEqual({ ...sansFaveurs(), renanda: 2 });
    expect(e.joueurs[0].dollars).toBe(3);
  });
});

describe('Production des anciens bâtiments à Prière (PO, ou faveurs depuis le 15/12/2026)', () => {
  it.each([
    ['filitus-remparts-de-la-cite', 'dollars'], ['hera-autel-du-sacrifice', 'hera'], ['khim-tay-comptoir-des-augures', 'khim_tay'],
    ['renanda-salle-des-machines', 'renanda'],
  ] as const)('%s : au début de votre tour, gagnez 1 / 2 / 3 (%s)', (id, ressource) => {
    let e = positionConstruite('jeu');
    poser(e, 'empereur', 0, 3, 0, 'vrai'); poser(e, 'empereur', 1, 3, 7, 'vrai');
    poserBatiment(e, id, 0, 2, 2);
    e = avancer(e, 'jeu', 1);
    const lire = (x: Etat) => (ressource === 'dollars' ? x.joueurs[0].dollars : x.joueurs[0].faveurs[ressource]);
    const avant = lire(e);
    e = avancer(e, 'jeu', 0);
    // Niveau 2 : 2 de production (plus le gain de PO du début du tour).
    expect(lire(e) - avant - (ressource === 'dollars' ? e.options.gainParTour : 0)).toBe(2);
  });

  it('filitus-remparts-de-la-cite : vos Engins de siège de la colonne de ce bâtiment ont +1 ATK (17/12/2026)', () => {
    const e = positionConstruite('jeu');
    poserBatiment(e, 'filitus-remparts-de-la-cite', 0, 2);
    const dedans = poser(e, 'universelles-catapulte', 0, 2, 1); // Engin de siège, 2 ATK
    const ailleurs = poser(e, 'universelles-catapulte', 0, 4, 1);
    const autre = poser(e, TEMOIN, 0, 2, 3); // pas un Engin de siège
    const adverse = poser(e, 'universelles-catapulte', 1, 2, 6);
    expect([dedans, ailleurs, autre, adverse].map((p) => pion(e, p.uid)!.atk)).toEqual([3, 2, 2, 2]);
  });

  it('khim-tay-comptoir-des-augures (Cité des exilés) : actif, défaussez 1 carte pour piocher 1 carte', () => {
    let e = positionConstruite('actifs');
    const b = poserBatiment(e, 'khim-tay-comptoir-des-augures', 0, 2);
    donnerCarte(e, 0, 'hera-guerrier');
    fixerDeck(e, 0, ['khim-tay-chevalier']);
    e = activer(e, b.uid);
    expect(mainDe(e, 0)).toEqual(['khim-tay-chevalier']);
    expect(e.joueurs[0].cimetiere.map((c) => c.modele)).toEqual(['hera-guerrier']);
  });

  it('renanda-salle-des-machines (Baie des confédérés) : actif, un pion allié utilise son actif une seconde fois', () => {
    let e = positionConstruite('actifs');
    const b = poserBatiment(e, 'renanda-salle-des-machines', 0, 2);
    const loup = poser(e, 'khim-tay-lame-furtive', 0, 1, 1);
    fixerDeck(e, 0, ['khim-tay-chevalier', 'khim-tay-guerrier']);
    e = activer(e, loup.uid);
    e = activer(e, b.uid);
    expect(mainDe(e, 0)).toEqual(['khim-tay-chevalier', 'khim-tay-guerrier']);
  });
});

describe('Autres cartes modifiées', () => {
  it('hera-puits-des-engeances (Portail de Morgul) : l\'actif coûte maintenant 3 faveurs Héra', () => {
    let e = positionConstruite('actifs');
    const b = poserBatiment(e, 'hera-puits-des-engeances', 0, 2);
    e.joueurs[0].faveurs.hera = 2;
    expect(raisonNePeutPasActiver(e, b.uid, 0)).toBe('Ressources insuffisantes.');
    e.joueurs[0].faveurs.hera = 3;
    e = activer(e, b.uid);
    e = choisir(e, option(e, { case: { x: 2, y: 1 } }));
    expect(e.joueurs[0].faveurs.hera).toBe(0);
    expect(e.pions.find((p) => p.modele === 'jeton-engeance')).toMatchObject({ x: 2, y: 1, proprietaire: 0 });
  });

  it('hera-gibet-des-rois (Cité de Sang) : produit des faveurs Héra ; actif, 5 dégâts au premier pion ou Empereur de la colonne de ce bâtiment', () => {
    let e = positionConstruite('actifs');
    const b = poserBatiment(e, 'hera-gibet-des-rois', 0, 2);
    const devant = poser(e, TEMOIN, 1, 2, 3);
    fixerStats(e, devant, { pv: 9 });
    const loin = poser(e, 'empereur', 1, 2, 7, 'faux');
    fixerStats(e, loin, { pv: 9 });
    poser(e, TEMOIN, 1, 3, 1); // autre colonne : pas une cible
    const avant = structuredClone(e);
    e = activer(e, b.uid);
    expect(e.decision).toBeNull(); // pas de choix : le premier de la colonne
    expect(pion(e, devant.uid)!.pv).toBe(4);
    expect(pion(e, loin.uid)!.pv).toBe(9);
    // Le premier de la colonne, même allié.
    const allie = poser(avant, TEMOIN, 0, 2, 1);
    fixerStats(avant, allie, { pv: 9 });
    e = activer(avant, b.uid);
    expect(pion(e, allie.uid)!.pv).toBe(4);
    expect(pion(e, devant.uid)!.pv).toBe(9);
  });

  it('renanda-errol-capitaine-du-leviathan (Désespoir) : 15 ATK, 15 PV ; à son arrivée, élimine tous les autres pions, pas les Empereurs', () => {
    expect(modele('renanda-errol-capitaine-du-leviathan')).toMatchObject({ atk: 15, pv: 15, coutFaveurs: { renanda: 15 } });
    let e = positionConstruite('jeu');
    const vrai0 = poser(e, 'empereur', 0, 3, 0, 'vrai'); const vrai1 = poser(e, 'empereur', 1, 3, 7, 'vrai');
    fixerDeck(e, 0, neutre(10)); fixerDeck(e, 1, neutre(10));
    const allie = poser(e, TEMOIN, 0, 5, 3);
    const adverse = poser(e, TEMOIN, 1, 2, 5);
    const jeton = poser(e, 'jeton-araignee', 1, 6, 6);
    const arbre = poser(e, 'jeton-arbre-gardien', 0, 7, 2);
    e = jouerCarte(e, 'renanda-errol-capitaine-du-leviathan', { case: { x: 0, y: 1 } });
    const d = e.pions.find((p) => p.modele === 'renanda-errol-capitaine-du-leviathan')!;
    expect(d).toMatchObject({ x: 0, y: 1, pv: 15 });
    for (const p of [allie, adverse, jeton, arbre]) expect(pion(e, p.uid)).toBeUndefined();
    expect(pion(e, vrai0.uid)).toBeDefined();
    expect(pion(e, vrai1.uid)).toBeDefined();
    // Un pion posé ensuite reste en jeu, et plus de victoire par son effet.
    const apres = poser(e, TEMOIN, 1, 2, 5);
    e = avancer(e, 'jeu', 1);
    e = avancer(e, 'jeu', 0);
    e = avancer(e, 'jeu', 1);
    e = avancer(e, 'jeu', 0);
    expect(pion(e, apres.uid)).toBeDefined();
    expect(e.resultat).toBeNull();
  });
});

/** Change les PV d'un pion posé (aide locale : les états sont copiés à chaque action). */
function fixerStats(e: Etat, p: { uid: string }, stats: { pv: number }): void {
  const q = e.pions.find((x) => x.uid === p.uid)!;
  q.base.pvMax = stats.pv; q.pv = stats.pv; q.pvMax = stats.pv;
}
