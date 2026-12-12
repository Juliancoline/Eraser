// Un test par carte universelle (data/cartes/universelles.json) : l'effet traduit dans data/effets/universelles.json
// produit dans le moteur ce que dit le texte de la carte.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { appliquer, ciblesPossibles, raisonNePeutPasActiver } from '../../src/moteur/partie.ts';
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
      const deck = DECKS.find((d) => e.decks[d].length)!;
      e = avec(e, e.pioche ? { type: 'garder_carte', joueur: j, index: 0 } : { type: 'choisir_deck', joueur: j, deck }, evenements);
    } else e = avec(e, { type: 'passer', joueur: j }, evenements);
  }
  expect(e.phase).toBe(phase);
  expect(e.joueurActif).toBe(joueur);
  return e;
}


describe('Cartes universelles', () => {
  it('universelles-mercenaire : pion sans effet (4 ATK, 3 PV, 2 H V, 1 H V), posé en zone de déploiement pour 2 PO', () => {
    const m = modele('universelles-mercenaire');
    expect(m).toMatchObject({ atk: 4, pv: 3, coutDollars: 2, coutFaveurs: {}, capacites: [], motsCles: [] });
    expect(m.deplacement.directions).toHaveLength(4);
    expect(m.deplacement.cases).toBe(2);
    expect(m.portee.cases).toBe(1);
    const e = positionVide('jeu');
    e.joueurs[0].dollars = 2;
    const uid = donnerCarte(e, 0, 'universelles-mercenaire');
    expect(() => appliquer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 2, y: 3 } })).toThrow(ErreurRegle);
    const apres = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 2, y: 1 } });
    const p = apres.pions.find((q) => q.carte?.uid === uid)!;
    expect(p).toMatchObject({ x: 2, y: 1, atk: 4, pv: 3, proprietaire: 0 });
    expect(p.types).toEqual(['Humain', 'Mercenaire']);
    expect(apres.joueurs[0].dollars).toBe(0);
    // Sans assez de PO, la carte ne se joue pas (aucune faveur ne la paie).
    const pauvre = structuredClone(e);
    pauvre.joueurs[0].dollars = 1;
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

  it('universelles-catapulte : Explosif, portée de 3 à 6 cases en vertical, ne peut pas attaquer un pion adjacent', () => {
    const e = positionVide('combat');
    const cata = poser(e, 'universelles-catapulte', 0, 3, 2);
    const contact = poser(e, TEMOIN, 1, 4, 2);
    const cible = poser(e, TEMOIN, 1, 3, 5);
    const voisin = poser(e, TEMOIN, 1, 2, 5);
    const allie = poser(e, 'universelles-garde-du-corps', 0, 4, 5);
    expect(pion(e, cata.uid)!.motsCles).toContain('Explosif');
    const cibles = ciblesPossibles(e, cata.uid).pions;
    expect(cibles).toContain(cible.uid);
    expect(cibles).not.toContain(contact.uid);
    expect(() => appliquer(e, { type: 'attaquer', joueur: 0, pion: cata.uid, cible: { pion: contact.uid } })).toThrow(ErreurRegle);
    const apres = jouer(e, { type: 'attaquer', joueur: 0, pion: cata.uid, cible: { pion: cible.uid } });
    expect(pion(apres, cible.uid)).toBeUndefined(); // 2 PV, 2 dégâts
    expect(pion(apres, voisin.uid)).toBeUndefined(); // explosion
    expect(pion(apres, allie.uid)!.pv).toBe(3); // les alliés aussi
    expect(pion(apres, contact.uid)!.pv).toBe(2);
    // Portée 3-6 V, déplacement 1 H : trop près à 2 cases, hors de ses lignes sur sa rangée, à portée jusqu'à 6 cases.
    const m = modele('universelles-catapulte');
    expect(m.portee).toMatchObject({ cases: 6, min: 3 });
    expect(m.portee.directions).toHaveLength(2);
    expect(m.deplacement.cases).toBe(1);
    expect(m.deplacement.directions).toHaveLength(2);
    const e2 = positionVide('combat');
    const c2 = poser(e2, 'universelles-catapulte', 0, 3, 1);
    poser(e2, TEMOIN, 1, 3, 3); // à 2 cases : trop près
    poser(e2, TEMOIN, 1, 6, 1); // sur sa rangée
    expect(ciblesPossibles(e2, c2.uid).pions).toEqual([]);
    const e3 = positionVide('combat');
    const c3 = poser(e3, 'universelles-catapulte', 0, 3, 1);
    const a6 = poser(e3, TEMOIN, 1, 3, 7); // à 6 cases
    expect(ciblesPossibles(e3, c3.uid).pions).toEqual([a6.uid]);
    const e4 = positionVide('combat');
    const c4 = poser(e4, 'universelles-catapulte', 0, 3, 0);
    poser(e4, TEMOIN, 1, 3, 7); // à 7 cases : trop loin
    expect(ciblesPossibles(e4, c4.uid).pions).toEqual([]);
  });

  it('universelles-assassin-royal : inflige +9 dégâts aux Empereurs, et seulement à eux', () => {
    const e = positionVide('combat');
    const assassin = poser(e, 'universelles-assassin-royal', 0, 3, 5);
    const faux = poser(e, 'empereur', 1, 3, 6, 'faux');
    poser(e, 'empereur', 1, 0, 7, 'vrai');
    const merc = poser(e, TEMOIN, 1, 4, 5);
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
    const a3 = poser(e3, 'universelles-assassin-royal', 0, 3, 5);
    const vrai = poser(e3, 'empereur', 1, 3, 6, 'vrai');
    poser(e3, 'empereur', 1, 0, 7, 'faux');
    const fin = jouer(e3, { type: 'attaquer', joueur: 0, pion: a3.uid, cible: { pion: vrai.uid } });
    expect(fin.resultat?.vainqueur).toBe(0);
  });

  it('universelles-belier-de-siege : Blindé, 3 V et portée 1 V, +4 dégâts aux bâtiments et aux pions bâtiments', () => {
    const m = modele('universelles-belier-de-siege');
    expect(m).toMatchObject({ atk: 2, pv: 5 });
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
    const dessus = e.decks.hera[0];
    const taille = e.joueurs[0].main.length;
    let apres = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(apres.decision?.options).toHaveLength(3); // ses deux Empereurs et son pion, jamais un pion adverse
    apres = jouer(apres, { type: 'choisir', joueur: 0, option: option(apres, { pion: vrai.uid }) });
    apres = jouer(apres, { type: 'choisir', joueur: 0, option: option(apres, { deck: 'hera' }) });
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
    e3 = jouer(e3, { type: 'choisir', joueur: 0, option: option(e3, { pion: garde.uid }) }, { type: 'choisir', joueur: 0, option: 0 });
    expect(pion(e3, garde.uid)!.pv).toBe(4);
    // Le soin ne dépasse pas les PV maximum.
    let e2 = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    e2 = jouer(e2, { type: 'choisir', joueur: 0, option: option(e2, { pion: faux.uid }) }, { type: 'choisir', joueur: 0, option: 0 });
    expect(pion(e2, faux.uid)!.pv).toBe(5);
  });

  it('universelles-caserne : produit 1 / 2 / 3 $ au début du tour ; actif, 2 $ pour un Milicien en zone de déploiement', () => {
    // Production au niveau 2 : +1 $ de gain du tour, +2 $ de la Caserne.
    let e = positionVide('actifs');
    e.joueurActif = 1;
    const bat = poserBatiment(e, 'universelles-caserne', 0, 0, 2);
    e.joueurs[0].dollars = 0;
    const ev: Evenement[] = [];
    e = passerJusqua(e, 'jeu', 0, ev);
    expect(e.joueurs[0].dollars).toBe(3);
    expect(ev).toContainEqual(expect.objectContaining({ type: 'gain', joueur: 0, ressource: 'dollars', valeur: 2, source: bat.uid }));

    // Actif.
    const a = positionVide('actifs');
    const caserne = poserBatiment(a, 'universelles-caserne', 0, 0, 1);
    a.joueurs[0].dollars = 1;
    expect(() => appliquer(a, { type: 'activer', joueur: 0, source: caserne.uid })).toThrow(ErreurRegle);
    a.joueurs[0].dollars = 2;
    let apres = jouer(a, { type: 'activer', joueur: 0, source: caserne.uid });
    expect(apres.decision?.options.every((o) => 'case' in o && o.case.y <= 1)).toBe(true);
    expect(apres.decision?.options).toHaveLength(16);
    apres = jouer(apres, { type: 'choisir', joueur: 0, option: option(apres, { case: { x: 5, y: 1 } }) });
    const milicien = apres.pions.find((p) => p.modele === 'jeton-milicien')!;
    expect(milicien).toMatchObject({ x: 5, y: 1, proprietaire: 0, atk: 1, pv: 2, carte: null });
    expect(apres.joueurs[0].dollars).toBe(0);
    expect(raisonNePeutPasActiver(apres, caserne.uid)).not.toBeNull();

    // Zone de déploiement pleine : l'actif est refusé au lieu de prendre les 2 $ pour rien.
    const pleine = structuredClone(a);
    for (let x = 0; x < 8; x++) for (let y = 0; y < 2; y++) poser(pleine, 'jeton-milicien', 0, x, y);
    expect(() => appliquer(pleine, { type: 'activer', joueur: 0, source: caserne.uid })).toThrow(ErreurRegle);
  });

});

