// Cartes changées par les réponses de Julian du 10/12/2026 (docs/relecture-effets.md, section « Réponses de Julian ») :
// un test par carte dont la règle a changé, plus les règles générales qui touchent plusieurs cartes (G2 : « perd X PV »
// inflige des dégâts ordinaires).

import { describe, expect, it } from 'vitest';
import { appliquer, coutCarte, deplacementsPossibles } from '../../src/moteur/partie.ts';
import { infliger } from '../../src/moteur/combat.ts';
import { recalculer } from '../../src/moteur/derive.ts';
import { ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Etat, IdJoueur, Phase, Pion } from '../../src/moteur/types.ts';
import { choisir, donnerCarte, fixerStats, jouer, jouerAvec, option, pion, poser, poserBatiment, positionVide, TEMOIN } from '../aide.ts';

const refuse = (etat: Etat, action: Action) => expect(() => appliquer(etat, action)).toThrow(ErreurRegle);

/** Fait avancer la partie (pioche dans le premier deck autorisé, phases passées) jusqu'à la phase donnée du joueur donné. */
function avancer(etat: Etat, phase: Phase, joueur: IdJoueur): Etat {
  let e = etat;
  for (let garde = 0; garde < 60; garde++) {
    if (garde > 0 && e.phase === phase && e.joueurActif === joueur) return e;
    if (e.decision) throw new Error(`Choix inattendu : ${e.decision.consigne}`);
    const j = e.joueurActif;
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
  it('khim-tay-silence (Privation) : le pion perd tous ses mots-clés, y compris ceux donnés par d\'autres cartes', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.khim_tay = 3;
    const cible = poser(e, 'filitus-chevalier', 1, 3, 4);
    cible.base.motsCles.push('Riposte');
    e.modificateurs.push({ id: 'mtest', cible: { pion: cible.uid }, effet: { genre: 'mot_cle', mot: 'Bouclier' }, source: 'test', joueur: 1, expire: null });
    recalculer(e);
    expect(pion(e, cible.uid)!.motsCles.sort()).toEqual(['Bouclier', 'Riposte']);
    const s = jouerCarte(e, 'khim-tay-silence').etat;
    expect(pion(s, cible.uid)!.motsCles).toEqual([]);
    // Sans durée écrite sur la carte : la perte est définitive.
    const t = avancer(s, 'jeu', 0);
    expect(pion(t, cible.uid)!.motsCles).toEqual([]);
    // Sans aucun pion à viser, le sort est refusé.
    const vide = positionVide('jeu');
    vide.joueurs[0].faveurs.khim_tay = 3;
    refuse(vide, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(vide, 0, 'khim-tay-silence') });
  });

  it('khim-tay-premiere-epee-de-naa-dry (Jathot - le Libérateur, deck Filitus depuis le 16/12/2026) : en cas d\'égalité de PV, l\'ATK est prise au hasard parmi les ex æquo', () => {
    const atks = new Set<number>();
    for (let hasard = 1; hasard <= 12; hasard++) {
      const e = positionVide('jeu');
      e.hasard = hasard * 7919;
      e.joueurs[0].faveurs.filitus = 6;
      poser(e, 'filitus-chevalier', 1, 2, 5); // 2 ATK, 4 PV
      const m = poser(e, TEMOIN, 1, 5, 5);
      fixerStats(e, m, { atk: 5, pv: 4 });
      poser(e, TEMOIN, 1, 6, 5); // 2 PV : jamais retenu
      const { etat, carte } = jouerCarte(e, 'khim-tay-premiere-epee-de-naa-dry', { x: 2, y: 1 });
      const p = pionDeCarte(etat, carte);
      expect(p.pv).toBe(4);
      expect([2, 5]).toContain(p.atk);
      atks.add(p.atk);
    }
    expect([...atks].sort()).toEqual([2, 5]);
  });
});

describe('Héra', () => {
  it('hera-resurrection-impie (Clonage) : la copie récupère aussi les effets temporaires du pion copié', () => {
    let e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 7;
    const m = poser(e, TEMOIN, 0, 3, 3);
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
    e.joueurs[0].faveurs.hera = 8;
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

  it('hera-amalgame-des-damnes (Huacoàlt) : Ancré ; ATK et PV égaux au nombre de pions des deux cimetières, fixés à son arrivée', () => {
    const e = positionVide('jeu');
    e.joueurs[0].cimetiere = [
      { uid: 'k1', modele: 'hera-guerrier' }, { uid: 'k2', modele: 'universelles-mercenaire' },
      { uid: 'k3', modele: 'filitus-chevalier' }, { uid: 'k4', modele: 'hera-fievre' }, // un sort ne compte pas
    ];
    // Le cimetière adverse compte aussi, et il n'y a pas de plafond.
    e.joueurs[1].cimetiere = [
      ...[1, 2, 3, 4, 5, 6, 7].map((n) => ({ uid: `a${n}`, modele: 'hera-guerrier' })),
      { uid: 'a8', modele: 'hera-cuves-de-sang' }, // un bâtiment ne compte pas
    ];
    e.joueurs[0].faveurs.khim_tay = 7;
    refuse(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, 'hera-amalgame-des-damnes'), case: { x: 2, y: 1 } }); // coûte 8 faveurs Khim Tay
    e.joueurs[0].faveurs.khim_tay = 8;
    let { etat, carte } = jouerCarte(e, 'hera-amalgame-des-damnes', { x: 2, y: 1 });
    expect(etat.joueurs[0].faveurs.khim_tay).toBe(0);
    expect([pionDeCarte(etat, carte).atk, pionDeCarte(etat, carte).pv]).toEqual([10, 10]);
    expect(pionDeCarte(etat, carte).motsCles).toEqual(['Ancré']); // plus de Camouflage
    etat.joueurs[0].cimetiere.push({ uid: 'k5', modele: 'hera-guerrier' }, { uid: 'k6', modele: 'hera-guerrier' });
    etat = avancer(etat, 'jeu', 1);
    expect([pionDeCarte(etat, carte).atk, pionDeCarte(etat, carte).pv]).toEqual([10, 10]);
  });

  it('hera-eveil-des-pierres : les bâtiments deviennent des pions mobiles (comme un Guerrier) qui gardent production et actif', () => {
    let e = positionVide('jeu');
    e.joueurs[0].faveurs = { khim_tay: 0, hera: 2, filitus: 2, renanda: 2 };
    const bat = poserBatiment(e, 'khim-tay-temple-de-khim-tay', 0, 2, 2); // Antiquaire : produit des PO, actif à 2 PO
    e = jouerCarte(e, 'hera-eveil-des-pierres').etat;
    expect(e.batiments).toHaveLength(0);
    const p = e.pions.find((q) => q.modele === 'khim-tay-temple-de-khim-tay')!;
    expect(p).toMatchObject({ x: 2, y: 1, atk: bat.pv, pv: bat.pv, niveau: 2 });
    expect(p.types).toContain('Pion bâtiment');
    expect([p.deplacement.cases, p.portee.cases]).toEqual([2, 1]);
    // Il se déplace de 2 cases en ligne droite, verticalement seulement depuis le 16/12/2026 (2 V, portée 1 V).
    e = jouer(e, { type: 'passer', joueur: 0 });
    expect(deplacementsPossibles(e, p.uid)).toContainEqual({ x: 2, y: 3 });
    expect(deplacementsPossibles(e, p.uid)).not.toContainEqual({ x: 4, y: 1 });
    expect(p.portee.directions).toHaveLength(2);
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: p.uid, vers: { x: 2, y: 3 } });
    // Production au début de votre tour : 2 PO au niveau 2 (en plus du gain du tour).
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
  it('filitus-trebuchet (Trébuchet) : +4 dégâts contre les bâtiments et les pions bâtiments, 0 ATK (17/12/2026, au lieu du doublement)', () => {
    // Portée 8-9 V : sur le plateau de 8 rangées, il n'atteint que la rangée de bâtiments adverse, depuis sa rangée 1.
    let e = positionVide('combat');
    const t = poser(e, 'filitus-trebuchet', 0, 3, 0);
    const bat = poserBatiment(e, 'khim-tay-temple-de-khim-tay', 1, 3); // 5 PV
    poser(e, TEMOIN, 1, 3, 4); // Rayon X : par-dessus les pions
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: t.uid, cible: { batiment: bat.uid } });
    expect(e.batiments.find((b) => b.uid === bat.uid)!.pv).toBe(5 - 4);

    // Plateau de 9 rangées (règle du jeu depuis le 17/12/2026) : un pion bâtiment à 8 cases, puis un pion ordinaire.
    let f = positionVide('combat', { rangeesPlateau: 9 });
    const t2 = poser(f, 'filitus-trebuchet', 0, 3, 0);
    const muraille = poser(f, 'filitus-muraille', 1, 2, 8);
    f = jouer(f, { type: 'attaquer', joueur: 0, pion: t2.uid, cible: { pion: muraille.uid } });
    // 0 + 4 = 4, moins 1 pour Blindé (la Muraille est Blindée).
    expect(pion(f, muraille.uid)!.motsCles).toContain('Blindé');
    expect(pion(f, muraille.uid)!.pv).toBe(10 - 3);
    let g = positionVide('combat', { rangeesPlateau: 9 });
    const t3 = poser(g, 'filitus-trebuchet', 0, 5, 0);
    const chevalier = poser(g, TEMOIN, 1, 5, 8);
    fixerStats(g, chevalier, { pv: 10 });
    g = jouer(g, { type: 'attaquer', joueur: 0, pion: t3.uid, cible: { pion: chevalier.uid } });
    expect(pion(g, chevalier.uid)!.pv).toBe(10); // 0 ATK : rien contre un pion ordinaire
  });

  it('filitus-percepteur-de-la-dime (Erik De Fontaine) : les cartes adverses coûtent 1 faveur de plus (atelier du 16/12/2026, qui remplace la réponse « +1 $ »)', () => {
    const e = positionVide('jeu');
    poser(e, 'filitus-percepteur-de-la-dime', 1, 3, 6);
    expect(coutCarte(e, 0, { uid: 'x1', modele: 'filitus-forge-sacree' })).toEqual({ dollars: 1, faveurs: {} });
    expect(coutCarte(e, 0, { uid: 'x2', modele: 'filitus-chevalier' })).toEqual({ dollars: 0, faveurs: { filitus: 2 } });
    // Les cartes de son propriétaire ne changent pas.
    expect(coutCarte(e, 1, { uid: 'x3', modele: 'filitus-chevalier' })).toEqual({ dollars: 0, faveurs: { filitus: 1 } });
  });
});

describe('Renanda', () => {
  it('renanda-rouage-sacre (Rouage sacré) : seul le prochain sort est joué deux fois ; un pion joué entre-temps ne le consomme pas', () => {
    let e = positionVide('jeu');
    e.joueurs[0].faveurs.renanda = 9;
    e.joueurs[0].dollars = 10;
    const adverse = poser(e, TEMOIN, 1, 3, 2);
    e = jouerCarte(e, 'renanda-rouage-sacre').etat;
    const { etat, carte } = jouerCarte(e, 'universelles-mercenaire', { x: 2, y: 1 });
    e = etat;
    expect(e.pions.filter((p) => p.modele === 'universelles-mercenaire' && p.proprietaire === 0)).toHaveLength(1);
    expect(pionDeCarte(e, carte)).toBeDefined();
    // Jet de vapeur (repousse les pions adverses de 2 cases) joué deux fois : 4 cases.
    e = jouerCarte(e, 'renanda-jet-de-vapeur').etat;
    expect(pion(e, adverse.uid)).toMatchObject({ x: 3, y: 6 });
    // Consommé : le sort suivant n'est joué qu'une fois.
    pion(e, adverse.uid)!.y = 2;
    e = jouerCarte(e, 'renanda-jet-de-vapeur').etat;
    expect(pion(e, adverse.uid)).toMatchObject({ x: 3, y: 4 });
  });
});
