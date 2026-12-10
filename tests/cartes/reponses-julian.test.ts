// Cartes changées par les réponses de Julian du 10/12/2026 (docs/relecture-effets.md, section « Réponses de Julian ») :
// un test par carte dont la règle a changé, plus les règles générales qui touchent plusieurs cartes (G2 : « perd X PV »
// inflige des dégâts ordinaires).

import { describe, expect, it } from 'vitest';
import { appliquer, coutCarte, decksAutorises, deplacementsPossibles } from '../../src/moteur/partie.ts';
import { infliger } from '../../src/moteur/combat.ts';
import { recalculer } from '../../src/moteur/derive.ts';
import { ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Etat, IdJoueur, Phase, Pion } from '../../src/moteur/types.ts';
import { choisir, donnerCarte, fixerStats, jouer, jouerAvec, option, pion, poser, poserBatiment, positionVide } from '../aide.ts';

const refuse = (etat: Etat, action: Action) => expect(() => appliquer(etat, action)).toThrow(ErreurRegle);

/** Fait avancer la partie (pioche dans le premier deck autorisé, phases passées) jusqu'à la phase donnée du joueur donné. */
function avancer(etat: Etat, phase: Phase, joueur: IdJoueur): Etat {
  let e = etat;
  for (let garde = 0; garde < 60; garde++) {
    if (garde > 0 && e.phase === phase && e.joueurActif === joueur) return e;
    if (e.decision) throw new Error(`Choix inattendu : ${e.decision.consigne}`);
    const j = e.joueurActif;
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
  throw new Error(`Phase ${phase} du joueur ${joueur} jamais atteinte.`);
}

/** Joue une carte du joueur 0 (pion : sur la case donnée) et répond « première option » aux choix de pioche éventuels. */
function jouerCarte(e: Etat, modele: string, c?: { x: number; y: number }): { etat: Etat; carte: string } {
  const carte = donnerCarte(e, 0, modele);
  return { etat: jouer(e, { type: 'jouer_carte', joueur: 0, carte, ...(c ? { case: c } : {}) }), carte };
}

const pionDeCarte = (e: Etat, carte: string): Pion => e.pions.find((p) => p.carte?.uid === carte)!;

describe('Règles générales (réponses de Julian)', () => {
  it('G2 : la perte de PV d\'une case infectée est une instance de dégâts (le Bouclier l\'annule)', () => {
    let e = positionVide('combat');
    const p = poser(e, 'filitus-chevalier', 0, 3, 2);
    p.base.motsCles.push('Bouclier');
    recalculer(e);
    e.casesInfectees.push({ x: 3, y: 3 });
    const r = jouerAvec(e, { type: 'deplacer', joueur: 0, pion: p.uid, vers: { x: 3, y: 3 } });
    e = r.etat;
    expect(pion(e, p.uid)!.pv).toBe(4);
    expect(pion(e, p.uid)!.motsCles).not.toContain('Bouclier');
    expect(r.evenements).toContainEqual(expect.objectContaining({ type: 'degats', victime: p.uid, annule: 'Bouclier', raison: 'infection' }));
  });
});

describe('Khim Tay', () => {
  it('khim-tay-silence : le pion perd tous ses mots-clés, y compris ceux donnés par d\'autres cartes', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.khim_tay = 2;
    const cible = poser(e, 'filitus-chevalier', 1, 3, 4);
    cible.base.motsCles.push('Riposte');
    e.modificateurs.push({ id: 'mtest', cible: { pion: cible.uid }, effet: { genre: 'mot_cle', mot: 'Bouclier' }, source: 'test', joueur: 1, expire: null });
    recalculer(e);
    expect(pion(e, cible.uid)!.motsCles.sort()).toEqual(['Bouclier', 'Riposte']);
    const s = jouerCarte(e, 'khim-tay-silence').etat;
    expect(pion(s, cible.uid)!.motsCles).toEqual([]);
    // Jusqu'à votre prochain tour seulement.
    const t = avancer(s, 'jeu', 0);
    expect(pion(t, cible.uid)!.motsCles.sort()).toEqual(['Bouclier', 'Riposte']);
  });

  it('khim-tay-premiere-epee-de-naa-dry : en cas d\'égalité de PV, l\'ATK est prise au hasard parmi les ex æquo', () => {
    const atks = new Set<number>();
    for (let hasard = 1; hasard <= 12; hasard++) {
      const e = positionVide('jeu');
      e.hasard = hasard * 7919;
      e.joueurs[0].faveurs.khim_tay = 4;
      poser(e, 'filitus-chevalier', 1, 2, 5); // 2 ATK, 4 PV
      const m = poser(e, 'universelles-mercenaire', 1, 5, 5);
      fixerStats(e, m, { atk: 5, pv: 4 });
      poser(e, 'universelles-mercenaire', 1, 6, 5); // 2 PV : jamais retenu
      const { etat, carte } = jouerCarte(e, 'khim-tay-premiere-epee-de-naa-dry', { x: 2, y: 1 });
      const p = pionDeCarte(etat, carte);
      expect(p.pv).toBe(4);
      expect([2, 5]).toContain(p.atk);
      atks.add(p.atk);
    }
    expect([...atks].sort()).toEqual([2, 5]);
  });

  it('khim-tay-pacte-des-trois : seulement les cartes en main au moment du sort coûtent 0 faveur ce tour', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs = { khim_tay: 2, hera: 2, filitus: 2, renanda: 0 };
    const avant = donnerCarte(e, 0, 'hera-molosse-pestilent');
    const s = jouerCarte(e, 'khim-tay-pacte-des-trois').etat;
    expect(coutCarte(s, 0, { uid: avant, modele: 'hera-molosse-pestilent' }).faveurs).toEqual({});
    // Une carte arrivée en main après le sort garde son coût.
    const apres = donnerCarte(s, 0, 'hera-molosse-pestilent');
    expect(coutCarte(s, 0, { uid: apres, modele: 'hera-molosse-pestilent' }).faveurs).toEqual({ hera: 2 });
    const t = jouer(s, { type: 'jouer_carte', joueur: 0, carte: avant, case: { x: 2, y: 1 } });
    expect(t.joueurs[0].faveurs.hera).toBe(0);
    refuse(t, { type: 'jouer_carte', joueur: 0, carte: apres, case: { x: 3, y: 1 } });
  });
});

describe('Héra', () => {
  it('hera-molosse-pestilent : la perte de PV au début du tour suivant est un dégât ordinaire (Bouclier)', () => {
    let e = positionVide('combat');
    const molosse = poser(e, 'hera-molosse-pestilent', 0, 3, 3);
    const cible = poser(e, 'filitus-chevalier', 1, 3, 4);
    // Sans Bouclier, la perte de PV a bien lieu (1 dégât).
    let t = positionVide('combat');
    const m2 = poser(t, 'hera-molosse-pestilent', 0, 3, 3);
    const c2 = poser(t, 'filitus-chevalier', 1, 3, 4);
    t = jouer(t, { type: 'attaquer', joueur: 0, pion: m2.uid, cible: { pion: c2.uid } });
    t = avancer(t, 'jeu', 1);
    expect(pion(t, c2.uid)!.pv).toBe(1);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: molosse.uid, cible: { pion: cible.uid } });
    expect(pion(e, cible.uid)!.pv).toBe(2);
    // La cible reçoit un Bouclier avant son tour : il absorbe la perte de PV.
    pion(e, cible.uid)!.base.motsCles.push('Bouclier');
    recalculer(e);
    e = avancer(e, 'jeu', 1);
    expect(pion(e, cible.uid)!.pv).toBe(2);
    expect(pion(e, cible.uid)!.motsCles).not.toContain('Bouclier');
  });

  it('hera-resurrection-impie : la copie récupère aussi les effets temporaires du pion copié', () => {
    let e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 5;
    const m = poser(e, 'universelles-mercenaire', 0, 3, 3);
    e.modificateurs.push({ id: 'mtest', cible: { pion: m.uid }, effet: { genre: 'stats', atk: 3, pv: 2 }, source: 'test', joueur: 0, expire: { finTour: e.tour } });
    recalculer(e);
    pion(e, m.uid)!.pv = 3; // 2 PV + 2 de bonus, 1 dégât subi
    e = jouerCarte(e, 'hera-resurrection-impie').etat;
    e = choisir(e, option(e, { case: { x: 5, y: 1 } }));
    const copie = e.pions.find((p) => p.uid !== m.uid && p.modele === 'universelles-mercenaire')!;
    expect([copie.atk, copie.pv, copie.pvMax]).toEqual([5, 3, 4]);
    expect(copie.carte).toBeNull();
    expect(e.modificateurs.some((x) => 'pion' in x.cible && x.cible.pion === copie.uid && x.effet.genre === 'stats')).toBe(true);
    // Le bonus copié expire en même temps que l'original.
    e = avancer(e, 'combat', 1);
    expect([pion(e, copie.uid)!.atk, pion(e, m.uid)!.atk]).toEqual([2, 2]);
  });

  it('hera-pacte-de-sang : on choisit un de ses Empereurs et un Empereur adverse, qui subit ses dégâts ce tour', () => {
    let e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 6;
    const vrai0 = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const faux0 = poser(e, 'empereur', 0, 4, 0, 'faux');
    const vrai1 = poser(e, 'empereur', 1, 3, 7, 'vrai');
    poser(e, 'empereur', 1, 4, 7, 'faux');
    e = jouerCarte(e, 'hera-pacte-de-sang').etat;
    // On peut bluffer : protéger le Faux-Empereur.
    expect(e.decision?.options).toHaveLength(2);
    e = choisir(e, option(e, { pion: faux0.uid }));
    e = choisir(e, option(e, { pion: vrai1.uid }));
    const s = structuredClone(e);
    const ev = infliger(s, { victime: pion(s, faux0.uid)!, montant: 2, source: 'test', raison: 'effet' });
    expect(ev).toMatchObject({ victime: vrai1.uid, redirige: faux0.uid });
    expect([pion(s, faux0.uid)!.pv, pion(s, vrai1.uid)!.pv]).toEqual([5, 3]);
    // L'autre Empereur n'est pas protégé.
    infliger(s, { victime: pion(s, vrai0.uid)!, montant: 1, source: 'test', raison: 'effet' });
    expect(pion(s, vrai0.uid)!.pv).toBe(4);
    // Fin du tour : la protection s'arrête.
    e = avancer(e, 'jeu', 1);
    infliger(e, { victime: pion(e, faux0.uid)!, montant: 2, source: 'test', raison: 'effet' });
    expect([pion(e, faux0.uid)!.pv, pion(e, vrai1.uid)!.pv]).toEqual([3, 5]);
  });

  it('hera-amalgame-des-damnes : ATK et PV fixés à son arrivée, sans mise à jour ensuite', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 5;
    e.joueurs[0].cimetiere = [
      { uid: 'k1', modele: 'hera-guerrier' }, { uid: 'k2', modele: 'universelles-mercenaire' },
      { uid: 'k3', modele: 'filitus-chevalier' }, { uid: 'k4', modele: 'hera-fievre' },
    ];
    let { etat, carte } = jouerCarte(e, 'hera-amalgame-des-damnes', { x: 2, y: 1 });
    expect([pionDeCarte(etat, carte).atk, pionDeCarte(etat, carte).pv]).toEqual([3, 3]);
    expect(pionDeCarte(etat, carte).motsCles).toContain('Camouflage');
    etat.joueurs[0].cimetiere.push({ uid: 'k5', modele: 'hera-guerrier' }, { uid: 'k6', modele: 'hera-guerrier' });
    etat = avancer(etat, 'jeu', 1);
    expect([pionDeCarte(etat, carte).atk, pionDeCarte(etat, carte).pv]).toEqual([3, 3]);
  });

  it('hera-eveil-des-pierres : les bâtiments deviennent des pions mobiles (comme un Guerrier) qui gardent production et actif', () => {
    let e = positionVide('jeu');
    e.joueurs[0].faveurs = { khim_tay: 0, hera: 2, filitus: 2, renanda: 2 };
    const bat = poserBatiment(e, 'renanda-salle-des-machines', 0, 2, 2);
    e = jouerCarte(e, 'hera-eveil-des-pierres').etat;
    expect(e.batiments).toHaveLength(0);
    const p = e.pions.find((q) => q.modele === 'renanda-salle-des-machines')!;
    expect(p).toMatchObject({ x: 2, y: 1, atk: bat.pv, pv: bat.pv, niveau: 2 });
    expect(p.types).toContain('Pion bâtiment');
    expect([p.deplacement.cases, p.portee.cases]).toEqual([2, 1]);
    // Il se déplace (2 cases en ligne droite H V).
    e = jouer(e, { type: 'passer', joueur: 0 });
    expect(deplacementsPossibles(e, p.uid)).toContainEqual({ x: 2, y: 3 });
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: p.uid, vers: { x: 2, y: 3 } });
    // Production au début de votre tour : 2 $ au niveau 2.
    const avant = e.joueurs[0].dollars;
    e = avancer(e, 'jeu', 0);
    expect(e.joueurs[0].dollars - avant).toBe(e.options.gainParTour + 2);
    // Il garde son actif.
    e = avancer(e, 'actifs', 0);
    const allie = poser(e, 'renanda-contrebandiere', 0, 5, 1);
    expect(() => appliquer(e, { type: 'activer', joueur: 0, source: p.uid })).not.toThrow(/Pas d'actif/);
    expect(allie).toBeDefined();
  });
});

describe('Filitus', () => {
  it('filitus-titan-d-airain : X fixé à son arrivée (bâtiments et pions bâtiments), sans mise à jour ensuite', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.filitus = 4;
    poserBatiment(e, 'renanda-salle-des-machines', 0, 0);
    poser(e, 'filitus-rempart', 0, 6, 1);
    let { etat, carte } = jouerCarte(e, 'filitus-titan-d-airain', { x: 2, y: 1 });
    expect([pionDeCarte(etat, carte).atk, pionDeCarte(etat, carte).pv]).toEqual([2, 4]);
    poserBatiment(etat, 'renanda-salle-des-machines', 0, 5);
    etat = avancer(etat, 'jeu', 1);
    expect([pionDeCarte(etat, carte).atk, pionDeCarte(etat, carte).pv]).toEqual([2, 4]);
  });

  it('filitus-trebuchet : ses dégâts sont doublés contre les bâtiments et les pions bâtiments', () => {
    let e = positionVide('combat');
    const t = poser(e, 'filitus-trebuchet', 0, 3, 1);
    const muraille = poser(e, 'filitus-muraille', 1, 3, 6);

    e = jouer(e, { type: 'attaquer', joueur: 0, pion: t.uid, cible: { pion: muraille.uid } });
    // 4 ATK doublés = 8, moins 1 pour Blindé (la Muraille est Blindée).
    expect(pion(e, muraille.uid)!.motsCles).toContain('Blindé');
    expect(pion(e, muraille.uid)!.pv).toBe(12 - 7);
    // Contre un pion ordinaire, pas de doublement.
    let f = positionVide('combat');
    const t2 = poser(f, 'filitus-trebuchet', 0, 5, 1);
    const merc = poser(f, 'filitus-chevalier', 1, 5, 6);
    fixerStats(f, merc, { pv: 10 });
    f = jouer(f, { type: 'attaquer', joueur: 0, pion: t2.uid, cible: { pion: merc.uid } });
    expect(pion(f, merc.uid)!.pv).toBe(10 - 4);
  });

  it('filitus-percepteur-de-la-dime : les cartes adverses coûtent 1 $ de plus', () => {
    const e = positionVide('jeu');
    poser(e, 'filitus-percepteur-de-la-dime', 1, 3, 6);
    expect(coutCarte(e, 0, { uid: 'x1', modele: 'universelles-mercenaire' })).toEqual({ dollars: 3, faveurs: {} });
    expect(coutCarte(e, 0, { uid: 'x2', modele: 'hera-molosse-pestilent' })).toEqual({ dollars: 1, faveurs: { hera: 2 } });
    // Les cartes de son propriétaire ne changent pas.
    expect(coutCarte(e, 1, { uid: 'x3', modele: 'hera-molosse-pestilent' })).toEqual({ dollars: 0, faveurs: { hera: 2 } });
  });

  it('filitus-compagnon-d-airain : ses bonus n\'ont plus de plafond, et son actif les transfère tous', () => {
    let e = positionVide('jeu');
    e.joueurs[0].faveurs.filitus = 10;
    const comp = poser(e, 'filitus-compagnon-d-airain', 0, 3, 1);
    const voisin = poser(e, 'universelles-mercenaire', 0, 3, 0);
    const blesses = [voisin];
    for (const [x, y] of [[0, 0], [1, 0], [2, 0], [4, 0], [5, 0], [6, 0], [7, 0], [0, 1], [7, 1]]) blesses.push(poser(e, 'universelles-mercenaire', 0, x, y));
    for (const b of blesses) pion(e, b.uid)!.pv = 1;
    e = jouerCarte(e, 'filitus-grace-collective').etat;
    while (e.decision) e = choisir(e, 0);
    // 10 pions alliés soignés : +10 / +10, au-delà de l'ancien plafond de +8.
    expect([pion(e, comp.uid)!.atk, pion(e, comp.uid)!.pvMax]).toEqual([11, 11]);
    e = avancer(e, 'actifs', 0);
    e = jouer(e, { type: 'activer', joueur: 0, source: comp.uid });
    if (e.decision) e = choisir(e, option(e, { pion: voisin.uid }));
    expect([pion(e, voisin.uid)!.atk, pion(e, voisin.uid)!.pvMax]).toEqual([12, 12]);
    expect([pion(e, comp.uid)!.atk, pion(e, comp.uid)!.pvMax]).toEqual([1, 1]);
  });
});

describe('Renanda', () => {
  it('renanda-danseuse-mecanique : elle peut se déplacer après avoir attaqué', () => {
    let e = positionVide('combat');
    const d = poser(e, 'renanda-danseuse-mecanique', 0, 3, 3);
    const cible = poser(e, 'universelles-mercenaire', 1, 3, 4);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: d.uid, cible: { pion: cible.uid } });
    expect(pion(e, cible.uid)).toBeUndefined();
    expect(deplacementsPossibles(e, d.uid)).toContainEqual({ x: 5, y: 2 });
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: d.uid, vers: { x: 5, y: 2 } });
    expect(pion(e, d.uid)).toMatchObject({ x: 5, y: 2 });
    // Un seul déplacement : il ne peut plus bouger ensuite.
    expect(deplacementsPossibles(e, d.uid)).toEqual([]);
  });

  it('renanda-rouage-sacre : seul le prochain sort est joué deux fois ; un pion joué entre-temps ne le consomme pas', () => {
    let e = positionVide('jeu');
    e.joueurs[0].faveurs.renanda = 5;
    e.joueurs[0].dollars = 10;
    e = jouerCarte(e, 'renanda-rouage-sacre').etat;
    const { etat, carte } = jouerCarte(e, 'universelles-mercenaire', { x: 2, y: 1 });
    e = etat;
    expect(e.pions.filter((p) => p.modele === 'universelles-mercenaire')).toHaveLength(1);
    expect(pionDeCarte(e, carte)).toBeDefined();
    const avant = e.joueurs[0].faveurs.filitus;
    e = jouerCarte(e, 'filitus-moisson').etat;
    expect(e.joueurs[0].faveurs.filitus - avant).toBe(4);
    // Consommé : le sort suivant n'est joué qu'une fois.
    e = jouerCarte(e, 'filitus-moisson').etat;
    expect(e.joueurs[0].faveurs.filitus - avant).toBe(6);
  });
});
