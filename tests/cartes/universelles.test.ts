// Un test par carte universelle (data/cartes/universelles.json) : l'effet traduit dans data/effets/universelles.json
// produit dans le moteur ce que dit le texte de la carte.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { appliquer, ciblesPossibles, coutCarte, raisonNePeutPasActiver } from '../../src/moteur/partie.ts';
import { recalculer } from '../../src/moteur/derive.ts';
import { DECKS, ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Carte, Etat, Evenement } from '../../src/moteur/types.ts';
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

const carte = (uid: string, modele: string): Carte => ({ uid, modele });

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

  it('universelles-emissaire-des-quatre-cours (Prière ouverte) : actif, 4 faveurs aléatoires, tirées une à une', () => {
    expect(modele('universelles-emissaire-des-quatre-cours')).toMatchObject({ coutDollars: 2, atk: 2, pv: 2 });
    const vus = new Set<string>();
    let melange = false;
    for (let graine = 1; graine <= 40; graine++) {
      const e = positionVide('actifs');
      e.hasard = graine * 7919;
      const em = poser(e, 'universelles-emissaire-des-quatre-cours', 0, 2, 1);
      const r = jouerAvec(e, { type: 'activer', joueur: 0, source: em.uid });
      expect(r.etat.decision).toBeNull(); // aucun choix : tout est tiré
      const gains = DECKS.map((d) => r.etat.joueurs[0].faveurs[d] - e.joueurs[0].faveurs[d]);
      expect(gains.reduce((a, b) => a + b, 0)).toBe(4);
      expect(gains.every((g) => g >= 0)).toBe(true);
      if (gains.filter((g) => g > 0).length > 1) melange = true;
      DECKS.forEach((d, i) => { if (gains[i]) vus.add(d); });
      expect(DECKS.every((d) => r.etat.joueurs[1].faveurs[d] === e.joueurs[1].faveurs[d])).toBe(true);
      expect(raisonNePeutPasActiver(r.etat, em.uid)).not.toBeNull(); // une fois par tour
    }
    expect(melange).toBe(true); // quatre tirages séparés : pas toujours le même deck
    expect([...vus].sort()).toEqual([...DECKS].sort());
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

  it("universelles-le-connetable (Père Saltim) : actif, 10 faveurs d'un deck aléatoire ; autre actif, 2 cartes de decks aléatoires ; un seul des deux par tour", () => {
    expect(modele('universelles-le-connetable')).toMatchObject({ atk: 6, pv: 6, coutDollars: 10 });
    const decksFaveurs = new Set<string>();
    let deuxDecks = false;
    for (let graine = 1; graine <= 30; graine++) {
      // Premier actif : 10 faveurs, toutes du même deck, tiré au hasard.
      const e = positionVide('actifs');
      e.hasard = graine * 7919;
      const pere = poser(e, 'universelles-le-connetable', 0, 3, 1);
      const humain = poser(e, TEMOIN, 0, 2, 1);
      expect(pion(e, humain.uid)).toMatchObject({ atk: 2, pv: 2 }); // plus de bonus aux autres Humains
      const r = jouer(e, { type: 'activer', joueur: 0, source: pere.uid, capacite: 0 });
      expect(r.decision).toBeNull();
      const gains = DECKS.map((d) => r.joueurs[0].faveurs[d] - e.joueurs[0].faveurs[d]);
      expect([...gains].sort((a, b) => a - b)).toEqual([0, 0, 0, 10]);
      decksFaveurs.add(DECKS[gains.indexOf(10)]);
      // Un seul des deux actifs par tour.
      expect(() => appliquer(r, { type: 'activer', joueur: 0, source: pere.uid, capacite: 1 })).toThrow(ErreurRegle);
      expect(raisonNePeutPasActiver(r, pere.uid, 1)).toMatch(/déjà utilisé/);

      // Second actif : 2 cartes, un deck tiré pour chacune, sans choix.
      const f = positionVide('actifs');
      f.hasard = graine * 104729;
      const p2 = poser(f, 'universelles-le-connetable', 0, 3, 1);
      const main = f.joueurs[0].main.length;
      const total = DECKS.reduce((n, d) => n + f.decks[d].length, 0);
      const s2 = jouer(f, { type: 'activer', joueur: 0, source: p2.uid, capacite: 1 });
      expect(s2.decision).toBeNull();
      expect(s2.joueurs[0].main).toHaveLength(main + 2);
      expect(DECKS.reduce((n, d) => n + s2.decks[d].length, 0)).toBe(total - 2);
      if (DECKS.filter((d) => s2.decks[d].length < f.decks[d].length).length === 2) deuxDecks = true;
      expect(DECKS.every((d) => s2.joueurs[0].faveurs[d] === f.joueurs[0].faveurs[d])).toBe(true);
    }
    expect(decksFaveurs.size).toBeGreaterThan(1); // pas toujours le même deck
    expect(deuxDecks).toBe(true); // les 2 cartes peuvent venir de 2 decks différents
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

  it('universelles-corvee-des-batisseurs : améliore gratuitement un bâtiment d\'un niveau, puis pioche une carte', () => {
    const e = positionVide('jeu');
    const bat = poserBatiment(e, 'universelles-caserne', 0, 0, 1);
    poserBatiment(e, 'universelles-caserne', 1, 0, 1); // bâtiment adverse : pas une cible
    e.joueurs[0].dollars = 1;
    const uid = donnerCarte(e, 0, 'universelles-corvee-des-batisseurs');
    const dessus = e.decks.filitus[0];
    let apres = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    // Un seul bâtiment allié : choisi d'office ; reste le deck de la pioche.
    expect(apres.decision?.options.every((o) => 'deck' in o)).toBe(true);
    apres = jouer(apres, { type: 'choisir', joueur: 0, option: option(apres, { deck: 'filitus' }) });
    expect(apres.batiments.find((b) => b.uid === bat.uid)!.niveau).toBe(2);
    expect(apres.batiments.find((b) => b.uid !== bat.uid)!.niveau).toBe(1);
    expect(apres.joueurs[0].main.at(-1)).toEqual(dessus);
    expect(apres.joueurs[0].dollars).toBe(0); // 1 $ pour la carte, rien pour l'amélioration
  });

  it('universelles-butin-de-guerre : pioche une carte d\'un deck aléatoire, jouable gratuitement ce tour', () => {
    const e = positionVide('jeu');
    e.joueurs[0].dollars = 5;
    for (const d of DECKS) e.decks[d].unshift(carte(`butin-${d}`, 'khim-tay-geolier'));
    const autre = donnerCarte(e, 0, 'khim-tay-geolier');
    const coutNormal = { dollars: 0, faveurs: modele('khim-tay-geolier').coutFaveurs }; // carte payée en faveurs
    expect(Object.keys(coutNormal.faveurs).length).toBeGreaterThan(0);
    const uid = donnerCarte(e, 0, 'universelles-butin-de-guerre');
    const r = jouerAvec(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    const piochee = r.etat.joueurs[0].main.at(-1)!;
    expect(piochee.uid).toMatch(/^butin-/);
    expect(r.evenements).toContainEqual(expect.objectContaining({ type: 'pioche_effet', joueur: 0, carte: piochee }));
    expect(r.etat.joueurs[0].dollars).toBe(0);
    // Gratuite, elle seule : l'autre exemplaire garde son coût.
    expect(coutCarte(r.etat, 0, piochee)).toEqual({ dollars: 0, faveurs: {} });
    expect(coutCarte(r.etat, 0, { uid: autre, modele: 'khim-tay-geolier' })).toEqual(coutNormal);
    const posee = jouer(r.etat, { type: 'jouer_carte', joueur: 0, carte: piochee.uid, case: { x: 0, y: 0 } });
    expect(posee.pions.some((p) => p.carte?.uid === piochee.uid)).toBe(true);
    // Pas jouée ce tour : elle retrouve son coût au tour suivant.
    const plusTard = passerJusqua(r.etat, 'jeu', 1);
    expect(coutCarte(plusTard, 0, piochee)).toEqual(coutNormal);
  });

  it('universelles-tribut-des-quatre-royaumes (Puissance divine) : gagne 2 faveurs de chacun des 4 decks, pour 2 PO', () => {
    const e = positionVide('jeu');
    e.joueurs[0].dollars = 2;
    const uid = donnerCarte(e, 0, 'universelles-tribut-des-quatre-royaumes');
    const apres = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(apres.joueurs[0].faveurs).toEqual({ khim_tay: 2, hera: 2, filitus: 2, renanda: 2 });
    expect(apres.joueurs[0].dollars).toBe(0);
    expect(apres.joueurs[1].faveurs).toEqual(e.joueurs[1].faveurs);
  });

  it('universelles-conseil-de-guerre : pioche une carte de chacun des 4 decks', () => {
    const e = positionVide('jeu');
    e.joueurs[0].dollars = 4;
    const uid = donnerCarte(e, 0, 'universelles-conseil-de-guerre');
    const dessus = DECKS.map((d) => e.decks[d][0]);
    const apres = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(apres.joueurs[0].main.slice(-4)).toEqual(dessus);
    for (const d of DECKS) expect(apres.decks[d]).toHaveLength(e.decks[d].length - 1);
    expect(apres.joueurs[0].dollars).toBe(0);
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

  it('universelles-marche-aux-armes (Marché ambulant) : produit 1 / 2 / 3 PO ; actif gratuit, 1 faveur aléatoire', () => {
    let e = positionVide('actifs');
    e.joueurActif = 1;
    poserBatiment(e, 'universelles-marche-aux-armes', 0, 3, 3);
    e.joueurs[0].dollars = 0;
    e = passerJusqua(e, 'jeu', 0);
    expect(e.joueurs[0].dollars).toBe(1 + 3);

    const vus = new Set<string>();
    for (let graine = 1; graine <= 24; graine++) {
      const a = positionVide('actifs');
      a.hasard = graine * 7919;
      const marche = poserBatiment(a, 'universelles-marche-aux-armes', 0, 3, 1);
      a.joueurs[0].dollars = 0; // l'actif ne coûte rien
      const apres = jouer(a, { type: 'activer', joueur: 0, source: marche.uid });
      expect(apres.decision).toBeNull(); // le deck est tiré, pas choisi
      const gains = DECKS.map((d) => apres.joueurs[0].faveurs[d] - a.joueurs[0].faveurs[d]);
      expect([...gains].sort((x, y) => x - y)).toEqual([0, 0, 0, 1]);
      vus.add(DECKS[gains.indexOf(1)]);
      expect(apres.joueurs[0].dollars).toBe(0);
      expect(raisonNePeutPasActiver(apres, marche.uid)).not.toBeNull(); // une fois par tour
    }
    expect(vus.size).toBeGreaterThan(1);
  });

  it('universelles-place-d-armes (Marché) : au début du tour, 1 / 2 / 3 PO et 1 Prière ; plus d\'actif', () => {
    expect(modele('universelles-place-d-armes')).toMatchObject({ coutDollars: 3, pv: 10 });
    for (const niveau of [1, 2, 3] as const) {
      let e = positionVide('actifs');
      e.joueurActif = 1;
      const marche = poserBatiment(e, 'universelles-place-d-armes', 0, 5, niveau);
      e.joueurs[0].dollars = 0;
      const prieres = e.joueurs[0].rerolls;
      const prieresAdverses = e.joueurs[1].rerolls;
      e = passerJusqua(e, 'jeu', 0);
      expect(e.joueurs[0].dollars).toBe(1 + niveau);
      expect(e.joueurs[0].rerolls).toBe(prieres + 1); // 1 Prière quel que soit le niveau
      expect(e.joueurs[1].rerolls).toBe(prieresAdverses);
      expect(raisonNePeutPasActiver(e, marche.uid)).not.toBeNull();
    }
  });

});

