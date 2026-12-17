// Un test par carte universelle (data/cartes/universelles.json) : l'effet traduit dans data/effets/universelles.json
// produit dans le moteur ce que dit le texte de la carte.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { appliquer, ciblesPossibles, deplacementsPossibles, raisonNePeutPasActiver } from '../../src/moteur/partie.ts';
import { recalculer } from '../../src/moteur/derive.ts';
import { DECKS, ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Etat, Evenement } from '../../src/moteur/types.ts';
import { donnerCarte, jouer, jouerAvec, option, pion, poser, poserBatiment, positionVide, TEMOIN } from '../aide.ts';

/** Applique une action en accumulant les événements. */
function avec(e: Etat, action: Action, evenements: Evenement[]): Etat {
  const r = jouerAvec(e, action);
  evenements.push(...r.evenements);
  return r.etat;
}

/** Fait passer la partie jusqu'à la phase demandée du joueur demandé (pioche : première carte du premier deck). */
function passerJusqua(e: Etat, phase: Etat['phase'], joueur: 0 | 1, evenements: Evenement[] = []): Etat {
  for (let garde = 0; garde < 40 && !(e.phase === phase && e.joueurActif === joueur); garde++) {
    const j = e.joueurActif;
    if (e.phase === 'pioche') {
      e = avec(e, e.pioche ? { type: 'garder_carte', joueur: j, index: 0 } : { type: 'piocher', joueur: j }, evenements);
    } else e = avec(e, { type: 'passer', joueur: j }, evenements);
  }
  expect(e.phase).toBe(phase);
  expect(e.joueurActif).toBe(joueur);
  return e;
}


describe('Cartes universelles', () => {
  it('universelles-mercenaire : pion sans effet (4 ATK, 3 PV, 2 H V, 1 H V), posé en zone de déploiement pour 1 PO', () => {
    const m = modele('universelles-mercenaire');
    expect(m).toMatchObject({ atk: 4, pv: 3, coutDollars: 1, coutFaveurs: {}, capacites: [], motsCles: [] });
    expect(m.deplacement.directions).toHaveLength(4);
    expect(m.deplacement.cases).toBe(2);
    expect(m.portee.cases).toBe(1);
    const e = positionVide('jeu');
    e.joueurs[0].dollars = 1;
    const uid = donnerCarte(e, 0, 'universelles-mercenaire');
    expect(() => appliquer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 2, y: 3 } })).toThrow(ErreurRegle);
    const apres = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 2, y: 1 } });
    const p = apres.pions.find((q) => q.carte?.uid === uid)!;
    expect(p).toMatchObject({ x: 2, y: 1, atk: 4, pv: 3, proprietaire: 0 });
    expect(p.types).toEqual(['Humain', 'Guerrier']); // le représentant des Guerriers (16/12/2026)
    expect(apres.joueurs[0].dollars).toBe(0);
    // Sans assez de PO, la carte ne se joue pas (aucune faveur ne la paie).
    const pauvre = structuredClone(e);
    pauvre.joueurs[0].dollars = 0;
    for (const d of DECKS) pauvre.joueurs[0].faveurs[d] = 5;
    expect(() => appliquer(pauvre, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 2, y: 1 } })).toThrow(ErreurRegle);
  });

  it('universelles-garde-du-corps : adjacent à un Empereur allié, il subit les dégâts à sa place', () => {
    const e = positionVide('combat');
    const vrai = poser(e, 'empereur', 1, 3, 7, 'vrai');
    const faux = poser(e, 'empereur', 1, 6, 7, 'faux');
    const garde = poser(e, 'universelles-garde-du-corps', 1, 2, 7);
    const a = poser(e, TEMOIN, 0, 3, 6);
    const b = poser(e, TEMOIN, 0, 6, 6);
    // Empereur gardé : le Garde du corps prend les 2 dégâts.
    const r = jouerAvec(e, { type: 'attaquer', joueur: 0, pion: a.uid, cible: { pion: vrai.uid } });
    expect(pion(r.etat, vrai.uid)!.pv).toBe(5);
    expect(pion(r.etat, garde.uid)!.pv).toBe(3);
    expect(r.evenements).toContainEqual(expect.objectContaining({ type: 'degats', victime: garde.uid, montant: 2, redirige: vrai.uid }));
    // Empereur non adjacent au Garde : il subit les dégâts lui-même.
    const r2 = jouerAvec(r.etat, { type: 'attaquer', joueur: 0, pion: b.uid, cible: { pion: faux.uid } });
    expect(pion(r2.etat, faux.uid)!.pv).toBe(3);
    expect(pion(r2.etat, garde.uid)!.pv).toBe(3);
  });

  it('universelles-avant-poste : vos pions peuvent être déployés sur les cases adjacentes à ce pion', () => {
    const m = modele('universelles-avant-poste');
    expect(m.deplacement.cases).toBe(0);
    expect(m.portee.cases).toBe(8);
    expect(m.portee.directions).toHaveLength(8); // 8 H V D
    const e = positionVide('jeu');
    const poste = poser(e, 'universelles-avant-poste', 0, 3, 3);
    poser(e, 'universelles-avant-poste', 1, 6, 4); // celui de l'adversaire n'ouvre aucune case
    e.joueurs[0].dollars = 10;
    const uid = donnerCarte(e, 0, 'universelles-mercenaire');
    const poserEn = (x: number, y: number): Action => ({ type: 'jouer_carte', joueur: 0, carte: uid, case: { x, y } });
    expect(() => appliquer(e, poserEn(4, 4))).toThrow(ErreurRegle); // en diagonale : pas adjacent
    expect(() => appliquer(e, poserEn(6, 3))).toThrow(ErreurRegle); // à côté de l'Avant-poste adverse
    for (const [x, y] of [[3, 4], [3, 2], [2, 3], [4, 3]]) {
      const apres = jouer(e, poserEn(x, y));
      expect(apres.pions.find((q) => q.carte?.uid === uid)).toMatchObject({ x, y, proprietaire: 0 });
    }
    // La zone de déploiement reste permise.
    expect(jouer(e, poserEn(0, 1)).pions.some((q) => q.carte?.uid === uid)).toBe(true);
    // L'Avant-poste disparu, ses cases ne sont plus permises.
    const sans = structuredClone(e);
    sans.pions = sans.pions.filter((p) => p.uid !== poste.uid);
    recalculer(sans);
    expect(() => appliquer(sans, poserEn(3, 4))).toThrow(ErreurRegle);
  });

  it('universelles-catapulte : Rayon X, Explosif, déplacement 1 H, portée de 7 à 9 cases en vertical (16/12/2026)', () => {
    const e = positionVide('combat');
    const cata = poser(e, 'universelles-catapulte', 0, 3, 0);
    const proche = poser(e, TEMOIN, 1, 4, 1);
    const cible = poser(e, TEMOIN, 1, 3, 7); // à 7 cases
    const voisin = poser(e, TEMOIN, 1, 2, 7);
    const allie = poser(e, 'universelles-garde-du-corps', 0, 4, 7); // 5 PV
    expect(pion(e, cata.uid)!.motsCles).toEqual(expect.arrayContaining(['Rayon X', 'Explosif']));
    const cibles = ciblesPossibles(e, cata.uid).pions;
    expect(cibles).toEqual([cible.uid]);
    expect(() => appliquer(e, { type: 'attaquer', joueur: 0, pion: cata.uid, cible: { pion: proche.uid } })).toThrow(ErreurRegle);
    const apres = jouer(e, { type: 'attaquer', joueur: 0, pion: cata.uid, cible: { pion: cible.uid } });
    expect(pion(apres, cible.uid)).toBeUndefined(); // 2 PV, 2 dégâts
    expect(pion(apres, voisin.uid)).toBeUndefined(); // explosion
    expect(pion(apres, allie.uid)!.pv).toBe(3); // les alliés aussi
    expect(pion(apres, proche.uid)!.pv).toBe(2);
    const m = modele('universelles-catapulte');
    expect(m.portee).toMatchObject({ cases: 9, min: 7 });
    expect(m.portee.directions).toHaveLength(2);
    expect(m.deplacement.cases).toBe(1);
    expect(m.deplacement.directions).toHaveLength(2);
    // Depuis sa rangée 2, un pion à 6 cases est trop près ; la rangée de bâtiments adverse (à 7 cases) est à portée.
    const e2 = positionVide('combat');
    const c2 = poser(e2, 'universelles-catapulte', 0, 3, 1);
    const bat = poserBatiment(e2, 'universelles-caserne', 1, 3);
    expect(ciblesPossibles(e2, c2.uid)).toMatchObject({ pions: [], batiments: [bat.uid] });
    poser(e2, TEMOIN, 1, 3, 7); // ce pion trop proche ne coupe pas sa ligne de tir : Rayon X (16/12/2026 au soir)
    expect(ciblesPossibles(e2, c2.uid)).toMatchObject({ pions: [], batiments: [bat.uid] });
    // Plateau de 9 rangées (Beta test) : un pion à 8 cases est à portée.
    const e3 = positionVide('combat', { rangeesPlateau: 9 });
    const c3 = poser(e3, 'universelles-catapulte', 0, 3, 0);
    const a8 = poser(e3, TEMOIN, 1, 3, 8);
    expect(ciblesPossibles(e3, c3.uid).pions).toEqual([a8.uid]);
  });

  it('universelles-assassin-royal : inflige +9 dégâts aux Empereurs, et seulement à eux', () => {
    const e = positionVide('combat');
    const assassin = poser(e, 'universelles-assassin-royal', 0, 4, 4); // il attaque en L (16/12/2026)
    const faux = poser(e, 'empereur', 1, 3, 6, 'faux');
    poser(e, 'empereur', 1, 0, 7, 'vrai');
    const merc = poser(e, TEMOIN, 1, 2, 5);
    const r = jouerAvec(e, { type: 'attaquer', joueur: 0, pion: assassin.uid, cible: { pion: faux.uid } });
    expect(r.evenements).toContainEqual(expect.objectContaining({ type: 'degats', victime: faux.uid, montant: 10 }));
    expect(pion(r.etat, faux.uid)).toBeUndefined();
    expect(r.etat.resultat).toBeNull(); // c'était le Faux-Empereur
    // Contre un pion ordinaire : son ATK seule.
    const e2 = structuredClone(e);
    const r2 = jouerAvec(e2, { type: 'attaquer', joueur: 0, pion: assassin.uid, cible: { pion: merc.uid } });
    expect(pion(r2.etat, merc.uid)!.pv).toBe(1);
    // Contre le vrai Empereur : un coup suffit et la partie est gagnée.
    const e3 = positionVide('combat');
    const a3 = poser(e3, 'universelles-assassin-royal', 0, 4, 4);
    const vrai = poser(e3, 'empereur', 1, 3, 6, 'vrai');
    poser(e3, 'empereur', 1, 0, 7, 'faux');
    const fin = jouer(e3, { type: 'attaquer', joueur: 0, pion: a3.uid, cible: { pion: vrai.uid } });
    expect(fin.resultat?.vainqueur).toBe(0);
  });

  it('universelles-belier-de-siege : Blindé, 3 V et portée 1 V, +4 dégâts aux bâtiments et aux pions bâtiments', () => {
    const m = modele('universelles-belier-de-siege');
    expect(m).toMatchObject({ atk: 2, pv: 5, coutDollars: 3 });
    expect(m.deplacement).toMatchObject({ cases: 3 });
    expect(m.deplacement.directions).toHaveLength(2);
    expect(m.portee).toMatchObject({ cases: 1 });
    expect(m.portee.directions).toHaveLength(2);
    const e = positionVide('combat');
    const belier = poser(e, 'universelles-belier-de-siege', 0, 2, 7); // dernière rangée adverse
    const bat = poserBatiment(e, 'universelles-place-d-armes', 1, 2);
    const pvBat = bat.pv;
    const r = jouerAvec(e, { type: 'attaquer', joueur: 0, pion: belier.uid, cible: { batiment: bat.uid } });
    expect(r.etat.batiments.find((b) => b.uid === bat.uid)!.pv).toBe(pvBat - 6); // 2 + 4
    // Pion bâtiment (Avant-poste, 5 PV) : 2 + 4 = 6 dégâts.
    const e2 = positionVide('combat');
    const b2 = poser(e2, 'universelles-belier-de-siege', 0, 5, 4);
    const poste = poser(e2, 'universelles-avant-poste', 1, 5, 5);
    const merc = poser(e2, TEMOIN, 1, 5, 3);
    const cote = poser(e2, TEMOIN, 1, 4, 4);
    const r2 = jouerAvec(e2, { type: 'attaquer', joueur: 0, pion: b2.uid, cible: { pion: poste.uid } });
    expect(r2.evenements).toContainEqual(expect.objectContaining({ type: 'degats', victime: poste.uid, montant: 6 }));
    expect(pion(r2.etat, poste.uid)).toBeUndefined();
    // Portée verticale seulement : le pion à côté de lui n'est pas une cible.
    expect(ciblesPossibles(e2, b2.uid).pions.sort()).toEqual([poste.uid, merc.uid].sort());
    expect(() => appliquer(e2, { type: 'attaquer', joueur: 0, pion: b2.uid, cible: { pion: cote.uid } })).toThrow(ErreurRegle);
    // Contre un pion ordinaire : son ATK seule (2).
    const e3 = structuredClone(e2);
    const r3 = jouerAvec(e3, { type: 'attaquer', joueur: 0, pion: b2.uid, cible: { pion: merc.uid } });
    expect(r3.evenements).toContainEqual(expect.objectContaining({ type: 'degats', victime: merc.uid, montant: 2 }));
    // Blindé : les 2 dégâts du pion témoin deviennent 1.
    const e4 = structuredClone(e2);
    e4.joueurActif = 1;
    const r4 = jouerAvec(e4, { type: 'attaquer', joueur: 1, pion: merc.uid, cible: { pion: b2.uid } });
    expect(pion(r4.etat, b2.uid)!.pv).toBe(4);
    expect(r4.evenements).toContainEqual(expect.objectContaining({ type: 'degats', victime: b2.uid, montant: 1, reduit: 'Blindé' }));
  });

  it('universelles-bandages-de-campagne (Bandages) : soigne de 3 PV un de vos pions ou Empereurs, puis pioche une carte', () => {
    const e = positionVide('jeu');
    const vrai = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const faux = poser(e, 'empereur', 0, 4, 0, 'faux');
    const garde = poser(e, 'universelles-garde-du-corps', 0, 0, 1);
    const adverse = poser(e, 'universelles-garde-du-corps', 1, 0, 6);
    vrai.pv = 1;
    faux.pv = 4;
    garde.pv = 1;
    adverse.pv = 1;
    e.joueurs[0].dollars = 1;
    const uid = donnerCarte(e, 0, 'universelles-bandages-de-campagne');
    const dessus = e.construits.piles[0][0]!;
    const taille = e.joueurs[0].main.length;
    let apres = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(apres.decision?.options).toHaveLength(3); // ses deux Empereurs et son pion, jamais un pion adverse
    apres = jouer(apres, { type: 'choisir', joueur: 0, option: option(apres, { pion: vrai.uid }) });
    expect(apres.decision).toBeNull();
    expect(pion(apres, vrai.uid)!.pv).toBe(4);
    expect(pion(apres, faux.uid)!.pv).toBe(4);
    expect(pion(apres, adverse.uid)!.pv).toBe(1);
    expect(apres.joueurs[0].main).toHaveLength(taille); // la carte jouée remplacée par la carte piochée
    expect(apres.joueurs[0].main.at(-1)).toEqual(dessus);
    expect(apres.joueurs[0].dollars).toBe(0); // 1 PO
    expect(apres.joueurs[0].cimetiere.at(-1)?.uid).toBe(uid);
    // Sur un pion allié.
    let e3 = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    e3 = jouer(e3, { type: 'choisir', joueur: 0, option: option(e3, { pion: garde.uid }) });
    expect(pion(e3, garde.uid)!.pv).toBe(4);
    // Le soin ne dépasse pas les PV maximum.
    let e2 = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    e2 = jouer(e2, { type: 'choisir', joueur: 0, option: option(e2, { pion: faux.uid }) });
    expect(pion(e2, faux.uid)!.pv).toBe(5);
  });

  it('universelles-caserne : 3 PO, produit 1 / 2 / 3 PO au début du tour ; actif, invoquez 1 jeton Guerrier (ex-Milicien, 4/3) sur votre zone de déploiement', () => {
    // Production au niveau 2 : +1 PO de gain du tour, +2 PO de la Caserne.
    let e = positionVide('actifs');
    e.joueurActif = 1;
    const bat = poserBatiment(e, 'universelles-caserne', 0, 0, 2);
    e.joueurs[0].dollars = 0;
    const ev: Evenement[] = [];
    e = passerJusqua(e, 'jeu', 0, ev);
    expect(e.joueurs[0].dollars).toBe(3);
    expect(ev).toContainEqual(expect.objectContaining({ type: 'gain', joueur: 0, ressource: 'dollars', valeur: 2, source: bat.uid }));

    // Actif, gratuit.
    const a = positionVide('actifs');
    const caserne = poserBatiment(a, 'universelles-caserne', 0, 0, 1);
    a.joueurs[0].dollars = 0;
    let apres = jouer(a, { type: 'activer', joueur: 0, source: caserne.uid });
    expect(apres.decision?.options.every((o) => 'case' in o && o.case.y <= 1)).toBe(true);
    expect(apres.decision?.options).toHaveLength(16);
    apres = jouer(apres, { type: 'choisir', joueur: 0, option: option(apres, { case: { x: 5, y: 1 } }) });
    const milicien = apres.pions.find((p) => p.modele === 'jeton-milicien')!;
    expect(milicien).toMatchObject({ x: 5, y: 1, proprietaire: 0, atk: 4, pv: 3, carte: null });
    expect(apres.joueurs[0].dollars).toBe(0);
    expect(raisonNePeutPasActiver(apres, caserne.uid)).not.toBeNull(); // une fois par tour

    // Zone de déploiement pleine : l'actif est refusé.
    const pleine = structuredClone(a);
    for (let x = 0; x < 8; x++) for (let y = 0; y < 2; y++) poser(pleine, 'jeton-milicien', 0, x, y);
    expect(() => appliquer(pleine, { type: 'activer', joueur: 0, source: caserne.uid })).toThrow(ErreurRegle);
  });

  it('khim-tay-temple-de-khim-tay (Antiquaire, universelle) : produit 1 / 2 / 3 PO ; actif, payez 2 PO pour piocher 1 carte', () => {
    expect(modele('khim-tay-temple-de-khim-tay')).toMatchObject({ deck: 'universelles', coutDollars: 1, coutFaveurs: {} });
    let e = positionVide('actifs');
    e.joueurActif = 1;
    poserBatiment(e, 'khim-tay-temple-de-khim-tay', 0, 0, 3);
    e.joueurs[0].dollars = 0;
    e = passerJusqua(e, 'actifs', 0);
    expect(e.joueurs[0].dollars).toBe(1 + 3);
    const temple = e.batiments[0]!;
    e.joueurs[0].dollars = 1;
    expect(() => appliquer(e, { type: 'activer', joueur: 0, source: temple.uid })).toThrow(ErreurRegle);
    e.joueurs[0].dollars = 2;
    const dessus = e.construits.piles[0][0]!;
    const taille = e.joueurs[0].main.length;
    e = jouer(e, { type: 'activer', joueur: 0, source: temple.uid });
    expect(e.joueurs[0].dollars).toBe(0);
    expect(e.joueurs[0].main).toHaveLength(taille + 1);
    expect(e.joueurs[0].main.at(-1)).toEqual(dessus);
  });

  it('hera-cuves-de-sang (École de Guerre, universelle) : produit 1 / 2 / 3 PO ; actif, un pion ou Empereur allié aléatoire gagne +1 ATK', () => {
    expect(modele('hera-cuves-de-sang')).toMatchObject({ deck: 'universelles', coutDollars: 1 });
    let e = positionVide('actifs');
    e.joueurActif = 1;
    poserBatiment(e, 'hera-cuves-de-sang', 0, 0, 2);
    e.joueurs[0].dollars = 0;
    e = passerJusqua(e, 'actifs', 0);
    expect(e.joueurs[0].dollars).toBe(1 + 2);
    const ecole = e.batiments[0]!;
    const touches = new Set<string>();
    for (let hasard = 1; hasard <= 16; hasard++) {
      let g = structuredClone(e);
      g.hasard = hasard * 7919;
      const emp = poser(g, 'empereur', 0, 3, 0, 'vrai');
      const t = poser(g, TEMOIN, 0, 4, 1);
      const ennemi = poser(g, TEMOIN, 1, 4, 6);
      g = jouer(g, { type: 'activer', joueur: 0, source: ecole.uid });
      expect(g.decision).toBeNull(); // aléatoire : aucun choix
      expect(pion(g, ennemi.uid)!.atk).toBe(2);
      const gagnant = [emp, t].find((x) => pion(g, x.uid)!.atk === x.atk + 1)!;
      expect(gagnant).toBeDefined();
      touches.add(gagnant === emp ? 'emp' : 't');
      // Permanent.
      g = passerJusqua(g, 'jeu', 1);
      expect(pion(g, gagnant.uid)!.atk).toBe(gagnant.atk + 1);
    }
    expect([...touches].sort()).toEqual(['emp', 't']);
  });

  it('renanda-chaudiere-centrale (Port des bandits, universelle) : produit 1 / 2 / 3 PO ; actif, volez 1 PO à votre adversaire', () => {
    expect(modele('renanda-chaudiere-centrale')).toMatchObject({ deck: 'universelles', coutDollars: 3, coutFaveurs: {} });
    let e = positionVide('actifs');
    e.joueurActif = 1;
    poserBatiment(e, 'renanda-chaudiere-centrale', 0, 0, 1);
    e.joueurs[0].dollars = 0;
    e = passerJusqua(e, 'actifs', 0);
    expect(e.joueurs[0].dollars).toBe(1 + 1);
    const port = e.batiments[0]!;
    e.joueurs[1].dollars = 3;
    e = jouer(e, { type: 'activer', joueur: 0, source: port.uid });
    expect(e.joueurs[0].dollars).toBe(3);
    expect(e.joueurs[1].dollars).toBe(2);
  });

  it('filitus-remparts-de-la-cite (Remparts de la cité, universelle) : produit 1 / 2 / 3 PO ; vos Engins de siège de la colonne de ce bâtiment ont +1 ATK (17/12/2026)', () => {
    expect(modele('filitus-remparts-de-la-cite')).toMatchObject({ deck: 'universelles' });
    let e = positionVide('actifs');
    e.joueurActif = 1;
    poserBatiment(e, 'filitus-remparts-de-la-cite', 0, 3, 2);
    const dans = poser(e, 'universelles-catapulte', 0, 3, 2); // Engin de siège, colonne D
    const ailleurs = poser(e, 'universelles-catapulte', 0, 5, 2); // autre colonne
    const pasEngin = poser(e, TEMOIN, 0, 3, 4); // colonne D, mais pas un Engin de siège
    const adverse = poser(e, 'universelles-catapulte', 1, 3, 6);
    expect(pion(e, dans.uid)!.atk).toBe(3);
    expect(pion(e, ailleurs.uid)!.atk).toBe(2);
    expect(pion(e, pasEngin.uid)!.atk).toBe(2);
    expect(pion(e, adverse.uid)!.atk).toBe(2);
    // Il suit sa colonne : déplacé hors de la colonne, l'Engin perd le bonus.
    e.joueurs[0].dollars = 0;
    e = passerJusqua(e, 'combat', 0);
    expect(e.joueurs[0].dollars).toBe(1 + 2);
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: dans.uid, vers: { x: 2, y: 2 } });
    expect(pion(e, dans.uid)!.atk).toBe(2);
  });

  it('filitus-trebuchet (Trébuchet, universelle) : Commun, 5 PO, 0 ATK, Rayon X, déplacement 1 H, portée de 7 à 9 cases ; +4 dégâts contre les bâtiments et les pions bâtiments (17/12/2026)', () => {
    const m = modele('filitus-trebuchet');
    expect(m).toMatchObject({ deck: 'universelles', rarete: 'Commun', atk: 0, pv: 1, coutDollars: 5 });
    expect(m.portee).toMatchObject({ cases: 9, min: 7 });
    // Plateau de 8 rangées : depuis sa rangée 1, un pion à 7 cases et le bâtiment de sa colonne (à 8 cases, la rangée de
    // bâtiments compte comme une rangée de plus) sont à portée, par-dessus les pions (Rayon X).
    let e = positionVide('combat');
    const t = poser(e, 'filitus-trebuchet', 0, 2, 0);
    expect(pion(e, t.uid)!.motsCles).toContain('Rayon X');
    poser(e, TEMOIN, 1, 2, 5); // à 5 cases : trop près
    const loin = poser(e, TEMOIN, 1, 2, 7); // à 7 cases
    const bat = poserBatiment(e, 'filitus-soleil-des-cloitres', 1, 2);
    expect(ciblesPossibles(e, t.uid)).toMatchObject({ pions: [loin.uid], batiments: [bat.uid] });
    expect(deplacementsPossibles(e, t.uid).sort((a, b) => a.x - b.x)).toEqual([{ x: 1, y: 0 }, { x: 3, y: 0 }]);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: t.uid, cible: { batiment: bat.uid } });
    expect(e.batiments.find((b) => b.uid === bat.uid)!.pv).toBe(15 - 4); // 0 + 4
    // Depuis sa rangée 2, le bâtiment est à 7 cases : à portée ; un pion à 6 cases ne l'est pas.
    const f = positionVide('combat');
    const t2 = poser(f, 'filitus-trebuchet', 0, 2, 1);
    poser(f, TEMOIN, 1, 2, 7);
    const bat2 = poserBatiment(f, 'filitus-soleil-des-cloitres', 1, 2);
    expect(ciblesPossibles(f, t2.uid)).toMatchObject({ pions: [], batiments: [bat2.uid] });
    // Plateau de 9 rangées (Beta test) : la 9e rangée est à 8 cases ; un pion bâtiment y subit 4 dégâts, un pion ordinaire aucun.
    let g = positionVide('combat', { rangeesPlateau: 9 });
    const t3 = poser(g, 'filitus-trebuchet', 0, 2, 0);
    const t4 = poser(g, 'filitus-trebuchet', 0, 5, 0);
    const rempart = poser(g, 'filitus-rempart', 1, 2, 8); // 6 PV
    const temoin = poser(g, TEMOIN, 1, 5, 8);
    g = jouer(g, { type: 'attaquer', joueur: 0, pion: t3.uid, cible: { pion: rempart.uid } });
    expect(pion(g, rempart.uid)!.pv).toBe(6 - 4);
    g = jouer(g, { type: 'attaquer', joueur: 0, pion: t4.uid, cible: { pion: temoin.uid } });
    expect(pion(g, temoin.uid)!.pv).toBe(2); // 0 ATK : rien contre un pion ordinaire (ni contre un Empereur)
  });

  it('universelles-fortesse (Fortesse) : vos bâtiments ont +2 PV et Blindé', () => {
    let e = positionVide('combat');
    const fort = poserBatiment(e, 'universelles-fortesse', 1, 4);
    const autre = poserBatiment(e, 'universelles-caserne', 1, 2);
    const mien = poserBatiment(e, 'universelles-caserne', 0, 2);
    const bat = (uid: string) => e.batiments.find((b) => b.uid === uid)!;
    expect(bat(fort.uid)).toMatchObject({ pv: 12, pvMax: 12 });
    expect(bat(autre.uid)).toMatchObject({ pv: 7, pvMax: 7 });
    expect(bat(mien.uid)).toMatchObject({ pv: 5, pvMax: 5 });
    // Blindé : les 2 dégâts du pion témoin, depuis la dernière rangée, n'en font que 1.
    const t = poser(e, TEMOIN, 0, 2, 7);
    expect(ciblesPossibles(e, t.uid).batiments).toEqual([autre.uid]);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: t.uid, cible: { batiment: autre.uid } });
    expect(bat(autre.uid).pv).toBe(6);
    // La Fortesse détruite : plus de bonus.
    e.batiments = e.batiments.filter((b) => b.uid !== fort.uid);
    recalculer(e);
    expect(bat(autre.uid).pvMax).toBe(5);
  });

  it('universelles-precheur-de-la-bonne-parole (Prêcheur de la bonne parole) : actif, gagnez 2 faveurs de la divinité de votre choix', () => {
    let e = positionVide('actifs');
    const p = poser(e, 'universelles-precheur-de-la-bonne-parole', 0, 3, 1);
    expect(p).toMatchObject({ atk: 0, pv: 2 });
    expect(modele('universelles-precheur-de-la-bonne-parole').coutDollars).toBe(2);
    const avant = { ...e.joueurs[0].faveurs };
    e = jouer(e, { type: 'activer', joueur: 0, source: p.uid });
    e = jouer(e, { type: 'choisir', joueur: 0, option: option(e, { deck: 'hera' }) });
    expect(e.joueurs[0].faveurs).toEqual({ ...avant, hera: avant.hera + 2 });
  });

  it('universelles-archer, universelles-chevalier, universelles-mage : pions sans effet, payés en PO', () => {
    const archer = modele('universelles-archer');
    expect(archer).toMatchObject({ atk: 2, pv: 1, coutDollars: 1, coutFaveurs: {}, capacites: [], motsCles: [] });
    expect(archer.deplacement).toMatchObject({ cases: 1 });
    expect(archer.portee).toMatchObject({ cases: 4, min: 2 });
    const chevalier = modele('universelles-chevalier');
    expect(chevalier).toMatchObject({ atk: 2, pv: 4, coutDollars: 1, capacites: [] });
    expect(chevalier.deplacement).toMatchObject({ cases: 3 });
    expect(chevalier.deplacement.directions).toHaveLength(4);
    const mage = modele('universelles-mage');
    expect(mage).toMatchObject({ atk: 3, pv: 1, coutDollars: 1, capacites: [] });
    expect(mage.portee).toMatchObject({ cases: 4 });
    expect(mage.portee.directions).toHaveLength(4); // diagonales
    // L'Archer tire de 2 à 4 cases, pas au contact.
    const e = positionVide('combat');
    const a = poser(e, 'universelles-archer', 0, 3, 1);
    poser(e, TEMOIN, 1, 3, 2);
    const loin = poser(e, TEMOIN, 1, 6, 1);
    expect(ciblesPossibles(e, a.uid).pions).toEqual([loin.uid]);
    // Le Mage tire en diagonale.
    const f = positionVide('combat');
    const m = poser(f, 'universelles-mage', 0, 3, 1);
    const diag = poser(f, TEMOIN, 1, 5, 3);
    poser(f, TEMOIN, 1, 3, 3);
    expect(ciblesPossibles(f, m.uid).pions).toEqual([diag.uid]);
    // Un Archer se joue pour 1 PO, en zone de déploiement.
    const g = positionVide('jeu');
    g.joueurs[0].dollars = 1;
    const uid = donnerCarte(g, 0, 'universelles-archer');
    const apres = jouer(g, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 0, y: 0 } });
    expect(apres.joueurs[0].dollars).toBe(0);
    expect(apres.pions.find((q) => q.carte?.uid === uid)).toMatchObject({ modele: 'universelles-archer', atk: 2, pv: 1 });
  });

  it('universelles-chevalier : 2 ATK, 4 PV, se déplace de 3 cases H V (réponse de Julian du 16/12/2026) et frappe au contact', () => {
    const e = positionVide('combat');
    const c = poser(e, 'universelles-chevalier', 0, 3, 1);
    expect(c).toMatchObject({ atk: 2, pv: 4 });
    const contact = poser(e, TEMOIN, 1, 3, 2);
    poser(e, TEMOIN, 1, 5, 1);
    expect(ciblesPossibles(e, c.uid).pions).toEqual([contact.uid]);
  });

  it('universelles-mage : 3 ATK, 1 PV, tire en diagonale jusqu\'à 3 cases', () => {
    const e = positionVide('combat');
    const m = poser(e, 'universelles-mage', 0, 3, 1);
    expect(m).toMatchObject({ atk: 3, pv: 1 });
    const loin = poser(e, TEMOIN, 1, 6, 4);
    poser(e, TEMOIN, 1, 3, 4);
    expect(ciblesPossibles(e, m.uid).pions).toEqual([loin.uid]);
  });

});

