// Un test par carte universelle (data/cartes/universelles.json) : l'effet traduit dans data/effets/universelles.json
// produit dans le moteur ce que dit le texte de la carte.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { appliquer, ciblesPossibles, coutCarte, raisonNePeutPasActiver } from '../../src/moteur/partie.ts';
import { recalculer } from '../../src/moteur/derive.ts';
import { DECKS, ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Carte, Etat, Evenement, MotCle } from '../../src/moteur/types.ts';
import { donnerCarte, jouer, jouerAvec, option, pion, poser, poserBatiment, positionVide } from '../aide.ts';

/** Ajoute un mot-clé propre à un pion (comme s'il était inné) et recalcule les valeurs en vigueur. */
function donnerMotCle(e: Etat, uid: string, mot: MotCle): void {
  pion(e, uid)!.base.motsCles.push(mot);
  recalculer(e);
}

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
  it('universelles-mercenaire : pion sans effet (2 ATK, 2 PV, 2 V, 1 H V), posé en zone de déploiement pour 2 $', () => {
    const m = modele('universelles-mercenaire');
    expect(m).toMatchObject({ atk: 2, pv: 2, coutDollars: 2, coutFaveurs: {}, capacites: [], motsCles: [] });
    expect(m.deplacement.directions).toEqual([[0, 1], [0, -1]]);
    expect(m.deplacement.cases).toBe(2);
    expect(m.portee.cases).toBe(1);
    const e = positionVide('jeu');
    e.joueurs[0].dollars = 2;
    const uid = donnerCarte(e, 0, 'universelles-mercenaire');
    expect(() => appliquer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 2, y: 3 } })).toThrow(ErreurRegle);
    const apres = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 2, y: 1 } });
    const p = apres.pions.find((q) => q.carte?.uid === uid)!;
    expect(p).toMatchObject({ x: 2, y: 1, atk: 2, pv: 2, proprietaire: 0 });
    expect(p.types).toEqual(['Humain', 'Mercenaire']);
    expect(apres.joueurs[0].dollars).toBe(0);
    // Sans assez de dollars, la carte ne se joue pas (aucune faveur ne la paie).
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
    const a = poser(e, 'universelles-mercenaire', 0, 3, 6);
    const b = poser(e, 'universelles-mercenaire', 0, 6, 6);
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

  it('universelles-avant-poste : les pions adverses à sa portée perdent Camouflage', () => {
    const e = positionVide('jeu');
    poser(e, 'universelles-avant-poste', 0, 3, 1);
    const vise = poser(e, 'universelles-mercenaire', 1, 3, 5); // même colonne : à portée (8 H V)
    const loin = poser(e, 'universelles-mercenaire', 1, 5, 5); // hors de ses lignes
    const allie = poser(e, 'universelles-mercenaire', 0, 0, 1); // même rangée, mais allié
    for (const p of [vise, loin, allie]) donnerMotCle(e, p.uid, 'Camouflage');
    expect(pion(e, vise.uid)!.motsCles).not.toContain('Camouflage');
    expect(pion(e, loin.uid)!.motsCles).toContain('Camouflage');
    expect(pion(e, allie.uid)!.motsCles).toContain('Camouflage');
    expect(modele('universelles-avant-poste').deplacement.cases).toBe(0);
  });

  it('universelles-catapulte : Explosif, et ne peut pas attaquer un pion adjacent', () => {
    const e = positionVide('combat');
    const cata = poser(e, 'universelles-catapulte', 0, 3, 2);
    const contact = poser(e, 'universelles-mercenaire', 1, 4, 2);
    const cible = poser(e, 'universelles-mercenaire', 1, 3, 5);
    const voisin = poser(e, 'universelles-mercenaire', 1, 2, 5);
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
  });

  it('universelles-assassin-royal : inflige +5 dégâts aux Empereurs, et seulement à eux', () => {
    const e = positionVide('combat');
    const assassin = poser(e, 'universelles-assassin-royal', 0, 3, 5);
    const faux = poser(e, 'empereur', 1, 3, 6, 'faux');
    poser(e, 'empereur', 1, 0, 7, 'vrai');
    const merc = poser(e, 'universelles-mercenaire', 1, 4, 5);
    const r = jouerAvec(e, { type: 'attaquer', joueur: 0, pion: assassin.uid, cible: { pion: faux.uid } });
    expect(r.evenements).toContainEqual(expect.objectContaining({ type: 'degats', victime: faux.uid, montant: 6 }));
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

  it('universelles-emissaire-des-quatre-cours : actif, 1d4 donne 1 faveur du deck correspondant', () => {
    const vus = new Set<number>();
    for (let graine = 1; graine <= 40; graine++) {
      const e = positionVide('actifs');
      e.hasard = graine;
      const em = poser(e, 'universelles-emissaire-des-quatre-cours', 0, 2, 1);
      const r = jouerAvec(e, { type: 'activer', joueur: 0, source: em.uid });
      const de = r.evenements.find((ev) => ev.type === 'de') as Extract<Evenement, { type: 'de' }>;
      expect(de).toMatchObject({ faces: 4 });
      vus.add(de.resultat);
      const ordre = ['khim_tay', 'hera', 'filitus', 'renanda'] as const; // 1 Khim Tay, 2 Héra, 3 Filitus, 4 Renanda
      for (const d of ordre) {
        expect(r.etat.joueurs[0].faveurs[d] - e.joueurs[0].faveurs[d]).toBe(d === ordre[de.resultat - 1] ? 1 : 0);
      }
      expect(raisonNePeutPasActiver(r.etat, em.uid)).not.toBeNull(); // une fois par tour
    }
    expect([...vus].sort()).toEqual([1, 2, 3, 4]);
  });

  it('universelles-belier-de-siege : Blindé, et +4 dégâts aux bâtiments et aux pions bâtiments', () => {
    const e = positionVide('combat');
    const belier = poser(e, 'universelles-belier-de-siege', 0, 2, 7); // dernière rangée adverse
    const bat = poserBatiment(e, 'universelles-place-d-armes', 1, 2);
    const r = jouerAvec(e, { type: 'attaquer', joueur: 0, pion: belier.uid, cible: { batiment: bat.uid } });
    expect(r.etat.batiments.find((b) => b.uid === bat.uid)!.pv).toBe(10 - 7);
    // Pion bâtiment (Avant-poste, 5 PV) : 3 + 4 = 7 dégâts.
    const e2 = positionVide('combat');
    const b2 = poser(e2, 'universelles-belier-de-siege', 0, 5, 4);
    const poste = poser(e2, 'universelles-avant-poste', 1, 5, 5);
    const merc = poser(e2, 'universelles-mercenaire', 1, 4, 4);
    const r2 = jouerAvec(e2, { type: 'attaquer', joueur: 0, pion: b2.uid, cible: { pion: poste.uid } });
    expect(r2.evenements).toContainEqual(expect.objectContaining({ type: 'degats', victime: poste.uid, montant: 7 }));
    expect(pion(r2.etat, poste.uid)).toBeUndefined();
    // Contre un pion ordinaire : son ATK seule (3).
    const e3 = structuredClone(e2);
    const r3 = jouerAvec(e3, { type: 'attaquer', joueur: 0, pion: b2.uid, cible: { pion: merc.uid } });
    expect(r3.evenements).toContainEqual(expect.objectContaining({ type: 'degats', victime: merc.uid, montant: 3 }));
    // Blindé : les 2 dégâts du Mercenaire deviennent 1.
    const e4 = structuredClone(e2);
    e4.joueurActif = 1;
    const r4 = jouerAvec(e4, { type: 'attaquer', joueur: 1, pion: merc.uid, cible: { pion: b2.uid } });
    expect(pion(r4.etat, b2.uid)!.pv).toBe(5);
    expect(r4.evenements).toContainEqual(expect.objectContaining({ type: 'degats', victime: b2.uid, montant: 1, reduit: 'Blindé' }));
  });

  it('universelles-le-connetable : +1 ATK / +1 PV à vos autres Humains ; actif, Riposte à un allié adjacent jusqu\'à votre prochain tour', () => {
    let e = positionVide('combat');
    const conn = poser(e, 'universelles-le-connetable', 0, 3, 1);
    const humain = poser(e, 'universelles-mercenaire', 0, 2, 1);
    const machine = poser(e, 'universelles-catapulte', 0, 6, 0);
    const empereur = poser(e, 'empereur', 0, 7, 0, 'vrai');
    poser(e, 'empereur', 1, 7, 7, 'vrai');
    const ennemi = poser(e, 'universelles-mercenaire', 1, 2, 2);
    expect(pion(e, conn.uid)).toMatchObject({ atk: 4, pv: 6 });
    expect(pion(e, humain.uid)).toMatchObject({ atk: 3, pv: 3, pvMax: 3 });
    expect(pion(e, machine.uid)).toMatchObject({ atk: 2, pv: 3 });
    expect(pion(e, empereur.uid)).toMatchObject({ atk: 1, pv: 5 });
    expect(pion(e, ennemi.uid)).toMatchObject({ atk: 2, pv: 2 });

    // Actif : le seul allié adjacent reçoit Riposte.
    e = jouer(e, { type: 'passer', joueur: 0 }, { type: 'activer', joueur: 0, source: conn.uid });
    expect(pion(e, humain.uid)!.motsCles).toContain('Riposte');
    expect(pion(e, machine.uid)!.motsCles).not.toContain('Riposte');

    // Tour adverse : la Riposte tient toujours.
    e = passerJusqua(e, 'combat', 1);
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: ennemi.uid, cible: { pion: humain.uid } });
    expect(pion(e, humain.uid)!.pv).toBe(1);
    expect(pion(e, ennemi.uid)).toBeUndefined(); // 3 de Riposte sur 2 PV

    // Au début de votre tour suivant, elle a disparu.
    e = passerJusqua(e, 'jeu', 0);
    expect(pion(e, humain.uid)!.motsCles).not.toContain('Riposte');

    // Le Connétable mort, le bonus disparaît.
    const sans = structuredClone(e);
    sans.pions = sans.pions.filter((p) => p.uid !== conn.uid);
    recalculer(sans);
    expect(pion(sans, humain.uid)).toMatchObject({ atk: 2, pv: 1, pvMax: 2 });
  });

  it('universelles-bandages-de-campagne : soigne 3 PV à l\'Empereur choisi puis pioche une carte', () => {
    const e = positionVide('jeu');
    const vrai = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const faux = poser(e, 'empereur', 0, 4, 0, 'faux');
    vrai.pv = 1;
    faux.pv = 4;
    e.joueurs[0].dollars = 2;
    const uid = donnerCarte(e, 0, 'universelles-bandages-de-campagne');
    const dessus = e.decks.hera[0];
    const taille = e.joueurs[0].main.length;
    let apres = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(apres.decision?.options).toHaveLength(2); // l'un ou l'autre Empereur
    apres = jouer(apres, { type: 'choisir', joueur: 0, option: option(apres, { pion: vrai.uid }) });
    apres = jouer(apres, { type: 'choisir', joueur: 0, option: option(apres, { deck: 'hera' }) });
    expect(apres.decision).toBeNull();
    expect(pion(apres, vrai.uid)!.pv).toBe(4);
    expect(pion(apres, faux.uid)!.pv).toBe(4);
    expect(apres.joueurs[0].main).toHaveLength(taille); // la carte jouée remplacée par la carte piochée
    expect(apres.joueurs[0].main.at(-1)).toEqual(dessus);
    expect(apres.joueurs[0].dollars).toBe(0);
    expect(apres.joueurs[0].cimetiere.at(-1)?.uid).toBe(uid);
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

  it('universelles-tribut-des-quatre-royaumes : gagne 1 faveur de chacun des 4 decks', () => {
    const e = positionVide('jeu');
    e.joueurs[0].dollars = 4;
    const uid = donnerCarte(e, 0, 'universelles-tribut-des-quatre-royaumes');
    const apres = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(apres.joueurs[0].faveurs).toEqual({ khim_tay: 1, hera: 1, filitus: 1, renanda: 1 });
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

  it('universelles-marche-aux-armes : produit 1 / 2 / 3 $ ; actif, 2 $ pour 1 faveur du deck choisi', () => {
    let e = positionVide('actifs');
    e.joueurActif = 1;
    poserBatiment(e, 'universelles-marche-aux-armes', 0, 3, 3);
    e.joueurs[0].dollars = 0;
    e = passerJusqua(e, 'jeu', 0);
    expect(e.joueurs[0].dollars).toBe(1 + 3);

    const a = positionVide('actifs');
    const marche = poserBatiment(a, 'universelles-marche-aux-armes', 0, 3, 1);
    a.joueurs[0].dollars = 1;
    expect(() => appliquer(a, { type: 'activer', joueur: 0, source: marche.uid })).toThrow(ErreurRegle);
    a.joueurs[0].dollars = 3;
    let apres = jouer(a, { type: 'activer', joueur: 0, source: marche.uid });
    expect(apres.decision?.options).toHaveLength(4);
    apres = jouer(apres, { type: 'choisir', joueur: 0, option: option(apres, { deck: 'renanda' }) });
    expect(apres.joueurs[0].faveurs).toEqual({ khim_tay: 0, hera: 0, filitus: 0, renanda: 1 });
    expect(apres.joueurs[0].dollars).toBe(1);
  });

  it('universelles-place-d-armes : produit 1 / 2 / 3 $ ; actif, pioche le premier pion Humain du deck choisi', () => {
    let e = positionVide('actifs');
    e.joueurActif = 1;
    poserBatiment(e, 'universelles-place-d-armes', 0, 5, 1);
    e.joueurs[0].dollars = 0;
    e = passerJusqua(e, 'jeu', 0);
    expect(e.joueurs[0].dollars).toBe(1 + 1);

    const a = positionVide('actifs');
    const place = poserBatiment(a, 'universelles-place-d-armes', 0, 5, 1);
    const dessus = [
      carte('pa-sort', 'universelles-butin-de-guerre'), // sort
      carte('pa-mur', 'universelles-avant-poste'), // pion bâtiment
      carte('pa-engin', 'universelles-catapulte'), // pion Engin de siège, pas Humain
      carte('pa-humain', 'universelles-garde-du-corps'), // premier pion Humain
      carte('pa-autre', 'universelles-mercenaire'), // Humain aussi, mais plus bas dans le deck
    ];
    expect(dessus.map((c) => modele(c.modele).types.includes('Humain'))).toEqual([false, false, false, true, true]);
    a.decks.khim_tay.unshift(...dessus);
    const taille = a.decks.khim_tay.length;
    let apres = jouer(a, { type: 'activer', joueur: 0, source: place.uid });
    apres = jouer(apres, { type: 'choisir', joueur: 0, option: option(apres, { deck: 'khim_tay' }) });
    expect(apres.joueurs[0].main.at(-1)?.uid).toBe('pa-humain');
    expect(apres.decks.khim_tay).toHaveLength(taille - 1);
    expect(apres.decks.khim_tay.slice(0, 4).map((c) => c.uid)).toEqual(['pa-sort', 'pa-mur', 'pa-engin', 'pa-autre']);
    expect(apres.joueurs[0].dollars).toBe(a.joueurs[0].dollars); // actif gratuit
  });
});

