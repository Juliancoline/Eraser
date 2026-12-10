// Un test par carte rare ou épique du deck Héra : chaque effet (texte de la carte, traduit dans data/effets/hera.json,
// avec l'interprétation retenue dans le champ « question ») produit bien dans le moteur ce que la carte annonce.

import { describe, expect, it } from 'vitest';
import { appliquer, coutCarte, decksAutorises, joueurAttendu } from '../../src/moteur/partie.ts';
import { pionEn } from '../../src/moteur/geometrie.ts';
import { vuePour } from '../../src/moteur/vue.ts';
import { ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Case, Etat, IdJoueur, MotCle, OptionDecision, Phase } from '../../src/moteur/types.ts';
import { choisir, donnerCarte, fixerStats, jouer, jouerAvec, option, pion, poser, poserBatiment, positionVide } from '../aide.ts';

// ---------------------------------------------------------------- aides propres à ce fichier

const refuse = (etat: Etat, action: Action) => expect(() => appliquer(etat, action)).toThrow(ErreurRegle);

/** Cases proposées par le choix en attente. */
function casesProposees(etat: Etat): Case[] {
  return (etat.decision?.options ?? []).flatMap((o: OptionDecision) => ('case' in o ? [o.case] : []));
}

/** Pions proposés par le choix en attente. */
function pionsProposes(etat: Etat): string[] {
  return (etat.decision?.options ?? []).flatMap((o: OptionDecision) => ('pion' in o ? [o.pion] : []));
}

/**
 * Fait avancer la partie (pioche dans le premier deck autorisé, phases passées) jusqu'à la prochaine fois
 * que le joueur donné est dans la phase donnée.
 */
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

/** Production d'un bâtiment au niveau 3 : ce que le joueur 0 gagne entre la fin de son tour et le début du suivant. */
function gainProduction(id: string, ressource: 'dollars' | 'hera'): number {
  const e = positionVide('actifs');
  poserBatiment(e, id, 0, 4, 3);
  const lire = (s: Etat) => (ressource === 'dollars' ? s.joueurs[0].dollars : s.joueurs[0].faveurs.hera);
  const avant = lire(e);
  const s = avancer(e, 'jeu', 0);
  return lire(s) - avant - (ressource === 'dollars' ? s.options.gainParTour : 0);
}

/** Remet à zéro les déplacements du tour (pour enchaîner plusieurs déplacements d'un même pion). */
function nouveauTour(s: Etat): void {
  for (const p of s.pions) { p.aBouge = false; p.attaques = 0; }
  s.pionsDeplaces = [];
}

/** Ordre du d12 des mots-clés aléatoires (CLAUDE.md, « Mots-clés »). */
const D12 = ['Rapide', 'Riposte', 'Bouclier', 'Camouflage', 'Vol', 'Explosif', 'Double attaque', 'Scan', 'Rayon X', 'Ancré', 'Blindé', 'Magnétique'];

/** Les quatre Empereurs aux places habituelles (joueur 0 en rangée 0, joueur 1 en rangée 7). */
function empereurs(e: Etat) {
  return {
    vrai0: poser(e, 'empereur', 0, 3, 0, 'vrai'), faux0: poser(e, 'empereur', 0, 4, 0, 'faux'),
    vrai1: poser(e, 'empereur', 1, 3, 7, 'vrai'), faux1: poser(e, 'empereur', 1, 4, 7, 'faux'),
  };
}

// ---------------------------------------------------------------- rares

describe('Cartes rares du deck Héra', () => {
  it('hera-porteur-d-hepo : les cases par lesquelles il passe deviennent infectées (hors zones de déploiement)', () => {
    const e = positionVide('combat');
    const p = poser(e, 'hera-porteur-d-hepo', 0, 2, 1);
    expect([p.atk, p.pv, p.deplacement.cases]).toEqual([1, 3, 4]);
    let s = jouer(e, { type: 'deplacer', joueur: 0, pion: p.uid, vers: { x: 5, y: 4 } }); // diagonale de 3 cases
    expect(s.casesInfectees).toEqual([{ x: 3, y: 2 }, { x: 4, y: 3 }, { x: 5, y: 4 }]);
    expect(pion(s, p.uid)!.pv).toBe(3); // Corrompu : pas de perte de PV
    nouveauTour(s);
    s = jouer(s, { type: 'deplacer', joueur: 0, pion: p.uid, vers: { x: 5, y: 7 } }); // finit dans la zone adverse
    expect(s.casesInfectees).toContainEqual({ x: 5, y: 5 });
    expect(s.casesInfectees).not.toContainEqual({ x: 5, y: 6 });
    expect(s.casesInfectees).not.toContainEqual({ x: 5, y: 7 });
    expect(s.casesInfectees).not.toContainEqual({ x: 2, y: 1 }); // case de départ
  });

  it.todo('hera-molosse-pestilent : à tester après les réponses de Julian du 10/12');

  it('hera-enfant-de-la-fange : à son arrivée, ATK et PV égaux au nombre de cases infectées (maximum 8)', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 5;
    e.casesInfectees.push({ x: 0, y: 3 }, { x: 1, y: 3 }, { x: 2, y: 4 });
    const uid = donnerCarte(e, 0, 'hera-enfant-de-la-fange');
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 2, y: 1 } });
    expect(s.joueurs[0].faveurs.hera).toBe(0);
    const enfant = s.pions.find((p) => p.carte?.uid === uid)!;
    expect([enfant.atk, enfant.pv, enfant.pvMax]).toEqual([3, 3, 3]);
    // Fixé à l'arrivée seulement : une infection plus tard ne change rien.
    s.casesInfectees.push({ x: 5, y: 4 });
    s = jouer(s, { type: 'passer', joueur: 0 });
    expect([pion(s, enfant.uid)!.atk, pion(s, enfant.uid)!.pvMax]).toEqual([3, 3]);

    // Plafond de 8.
    const e2 = positionVide('jeu');
    e2.joueurs[0].faveurs.hera = 5;
    for (let x = 0; x < 8; x++) e2.casesInfectees.push({ x, y: 3 }, { x, y: 4 });
    const uid2 = donnerCarte(e2, 0, 'hera-enfant-de-la-fange');
    const s2 = jouer(e2, { type: 'jouer_carte', joueur: 0, carte: uid2, case: { x: 2, y: 1 } });
    const enfant2 = s2.pions.find((p) => p.carte?.uid === uid2)!;
    expect([enfant2.atk, enfant2.pv]).toEqual([8, 8]);

    // Aucune case infectée : 0 PV, il meurt aussitôt.
    const e3 = positionVide('jeu');
    e3.joueurs[0].faveurs.hera = 5;
    const uid3 = donnerCarte(e3, 0, 'hera-enfant-de-la-fange');
    const s3 = jouer(e3, { type: 'jouer_carte', joueur: 0, carte: uid3, case: { x: 2, y: 1 } });
    expect(s3.pions.find((p) => p.carte?.uid === uid3)).toBeUndefined();
    expect(s3.joueurs[0].cimetiere.map((c) => c.uid)).toContain(uid3);
  });

  it('hera-flagellant : actif, 2 dégâts à l\'un de vos Empereurs pour gagner +3 ATK et +3 PV', () => {
    const e = positionVide('actifs');
    const f = poser(e, 'hera-flagellant', 0, 2, 2);
    expect([f.atk, f.pv]).toEqual([1, 3]);
    const { vrai0, faux0, vrai1, faux1 } = empereurs(e);
    let s = jouer(e, { type: 'activer', joueur: 0, source: f.uid });
    expect(pionsProposes(s).sort()).toEqual([vrai0.uid, faux0.uid].sort());
    s = choisir(s, option(s, { pion: faux0.uid }));
    expect(pion(s, faux0.uid)!.pv).toBe(3);
    expect(pion(s, vrai0.uid)!.pv).toBe(5);
    expect([pion(s, vrai1.uid)!.pv, pion(s, faux1.uid)!.pv]).toEqual([5, 5]);
    const p = pion(s, f.uid)!;
    expect([p.atk, p.pv, p.pvMax]).toEqual([4, 6, 6]);
    s = avancer(s, 'actifs', 0); // permanent
    expect([pion(s, f.uid)!.atk, pion(s, f.uid)!.pvMax]).toEqual([4, 6]);

    // Sans Empereur allié, le coût ne peut pas être payé : l'actif est refusé.
    const e2 = positionVide('actifs');
    const f2 = poser(e2, 'hera-flagellant', 0, 2, 2);
    poser(e2, 'empereur', 1, 3, 7, 'vrai');
    refuse(e2, { type: 'activer', joueur: 0, source: f2.uid });
  });

  it('hera-revenant : lorsqu\'il meurt, il retourne dans la main de son propriétaire', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 1;
    e.joueurs[0].faveurs.filitus = 1;
    const uid = donnerCarte(e, 0, 'hera-revenant');
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 3, y: 1 } });
    const r = s.pions.find((p) => p.carte?.uid === uid)!;
    expect([r.atk, r.pv]).toEqual([4, 3]);
    expect(s.joueurs[0].main.map((c) => c.uid)).not.toContain(uid);
    const tueur = poser(s, 'universelles-mercenaire', 1, 3, 2);
    fixerStats(s, tueur, { atk: 5, pv: 9 });
    s.phase = 'combat';
    s.joueurActif = 1;
    s = jouer(s, { type: 'attaquer', joueur: 1, pion: tueur.uid, cible: { pion: r.uid } });
    expect(pion(s, r.uid)).toBeUndefined();
    expect(s.joueurs[0].main.map((c) => c.uid)).toContain(uid);
    expect(s.joueurs[0].cimetiere.map((c) => c.uid)).not.toContain(uid);
    expect(s.joueurs[1].main.map((c) => c.uid)).not.toContain(uid);
  });

  it('hera-traqueur-de-la-meute : Double attaque, chaque attaque repousse sa cible d\'une case', () => {
    const e = positionVide('combat');
    const t = poser(e, 'hera-traqueur-de-la-meute', 0, 3, 3);
    expect(t.motsCles).toContain('Double attaque');
    const a = poser(e, 'universelles-mercenaire', 1, 3, 4);
    const b = poser(e, 'universelles-mercenaire', 1, 4, 3);
    for (const p of [a, b]) fixerStats(e, p, { pv: 5 });
    let s = jouer(e, { type: 'attaquer', joueur: 0, pion: t.uid, cible: { pion: a.uid } });
    expect(pion(s, a.uid)).toMatchObject({ x: 3, y: 5, pv: 3 });
    s = jouer(s, { type: 'attaquer', joueur: 0, pion: t.uid, cible: { pion: b.uid } });
    expect(pion(s, b.uid)).toMatchObject({ x: 5, y: 3, pv: 3 });
    expect(pion(s, t.uid)).toMatchObject({ x: 3, y: 3 });
    refuse(s, { type: 'attaquer', joueur: 0, pion: t.uid, cible: { pion: b.uid } }); // pas de troisième attaque

    // Cible bloquée par un pion : elle ne bouge pas.
    const e2 = positionVide('combat');
    const t2 = poser(e2, 'hera-traqueur-de-la-meute', 0, 3, 3);
    const c = poser(e2, 'universelles-mercenaire', 1, 3, 4);
    fixerStats(e2, c, { pv: 5 });
    poser(e2, 'universelles-mercenaire', 1, 3, 5);
    s = jouer(e2, { type: 'attaquer', joueur: 0, pion: t2.uid, cible: { pion: c.uid } });
    expect(pion(s, c.uid)).toMatchObject({ x: 3, y: 4, pv: 3 });
  });

  it('hera-augure-des-charognes : une fois par tour, quand un pion meurt sur une case infectée, piochez une carte', () => {
    const e = positionVide('combat');
    poser(e, 'hera-augure-des-charognes', 0, 0, 3);
    e.casesInfectees.push({ x: 3, y: 4 }, { x: 5, y: 4 });
    const v1 = poser(e, 'universelles-mercenaire', 1, 3, 4);
    const v2 = poser(e, 'universelles-mercenaire', 1, 5, 4);
    const sain = poser(e, 'universelles-mercenaire', 1, 6, 4);
    const k1 = poser(e, 'universelles-mercenaire', 0, 3, 3);
    const k2 = poser(e, 'universelles-mercenaire', 0, 5, 3);
    const k3 = poser(e, 'universelles-mercenaire', 0, 6, 3);
    const main = e.joueurs[0].main.length;
    const dessus = e.decks.renanda[0];

    // Mort sur une case saine : rien.
    let s = jouer(e, { type: 'attaquer', joueur: 0, pion: k3.uid, cible: { pion: sain.uid } });
    expect(pion(s, sain.uid)).toBeUndefined();
    expect(s.decision).toBeNull();
    // Mort sur une case infectée : pioche dans le deck choisi.
    s = jouer(s, { type: 'attaquer', joueur: 0, pion: k1.uid, cible: { pion: v1.uid } });
    expect(pion(s, v1.uid)).toBeUndefined();
    expect(s.decision?.joueur).toBe(0);
    s = choisir(s, option(s, { deck: 'renanda' }));
    expect(s.joueurs[0].main).toHaveLength(main + 1);
    expect(s.joueurs[0].main.at(-1)).toEqual(dessus);
    // Une seule fois par tour.
    s = jouer(s, { type: 'attaquer', joueur: 0, pion: k2.uid, cible: { pion: v2.uid } });
    expect(pion(s, v2.uid)).toBeUndefined();
    expect(s.decision).toBeNull();
    expect(s.joueurs[0].main).toHaveLength(main + 1);
  });

  it('hera-peste-noire : 2 dégâts à tous les pions non Corrompus, des deux camps', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 4;
    const allie = poser(e, 'universelles-mercenaire', 0, 2, 2);
    const adverse = poser(e, 'universelles-mercenaire', 1, 2, 5);
    for (const p of [allie, adverse]) fixerStats(e, p, { pv: 3 });
    const fragile = poser(e, 'universelles-mercenaire', 1, 4, 5);
    const corrompuAllie = poser(e, 'hera-guerrier', 0, 5, 2);
    const corrompuAdverse = poser(e, 'hera-guerrier', 1, 5, 5);
    const empereur = poser(e, 'empereur', 1, 3, 7, 'vrai');
    const s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, 'hera-peste-noire') });
    expect(s.joueurs[0].faveurs.hera).toBe(0);
    expect(pion(s, allie.uid)!.pv).toBe(1);
    expect(pion(s, adverse.uid)!.pv).toBe(1);
    expect(pion(s, fragile.uid)).toBeUndefined();
    expect(pion(s, corrompuAllie.uid)!.pv).toBe(3);
    expect(pion(s, corrompuAdverse.uid)!.pv).toBe(3);
    expect(pion(s, empereur.uid)!.pv).toBe(5); // un Empereur n'est pas un pion
  });

  it.todo('hera-resurrection-impie : à tester après les réponses de Julian du 10/12');

  it('hera-fleau-des-rois : 2 dégâts à tous les Empereurs, les vôtres compris ; deux vrais Empereurs tombés = partie nulle', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 3;
    const emp = empereurs(e);
    const p = poser(e, 'universelles-mercenaire', 1, 2, 5);
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, 'hera-fleau-des-rois') });
    expect(s.joueurs[0].faveurs.hera).toBe(0);
    for (const q of Object.values(emp)) expect(pion(s, q.uid)!.pv).toBe(3);
    expect(pion(s, p.uid)!.pv).toBe(2);
    expect(s.resultat).toBeNull();

    // Les deux vrais Empereurs tombent en même temps : partie nulle.
    s.joueurs[0].faveurs.hera = 3;
    s = jouer(s, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(s, 0, 'hera-fleau-des-rois') });
    expect(s.resultat).toBeNull(); // 1 PV chacun
    s.joueurs[0].faveurs.hera = 3;
    s = jouer(s, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(s, 0, 'hera-fleau-des-rois') });
    expect(s.resultat?.vainqueur).toBeNull();
    expect(s.phase).toBe('terminee');
  });

  it.todo('hera-pacte-de-sang : à tester après les réponses de Julian du 10/12');

  it('hera-marionnettes-de-chair : au prochain tour adverse, le lanceur fait les déplacements de l\'adversaire, qui garde ses attaques', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 2;
    e.joueurs[0].faveurs.renanda = 2;
    const a = poser(e, 'universelles-mercenaire', 1, 2, 6);
    const b = poser(e, 'universelles-mercenaire', 1, 5, 6);
    const d = poser(e, 'universelles-mercenaire', 1, 7, 6);
    const empereur1 = poser(e, 'empereur', 1, 3, 7, 'vrai');
    const mien = poser(e, 'universelles-mercenaire', 0, 2, 1);
    const cible = poser(e, 'universelles-mercenaire', 0, 2, 3);
    fixerStats(e, cible, { pv: 9 });
    a.pv = 2;
    e.casesInfectees.push({ x: 2, y: 5 });
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, 'hera-marionnettes-de-chair') });
    expect(s.joueurs[0].faveurs).toMatchObject({ hera: 0, renanda: 0 });

    // Le tour du lanceur n'est pas touché.
    s = jouer(s, { type: 'passer', joueur: 0 });
    expect(joueurAttendu(s)).toBe(0);
    s = jouer(s, { type: 'deplacer', joueur: 0, pion: mien.uid, vers: { x: 2, y: 2 } });

    // Tour adverse : pioche et jeu normaux, puis la phase de combat revient au lanceur.
    s = avancer(s, 'jeu', 1);
    expect(joueurAttendu(s)).toBe(1);
    s = jouer(s, { type: 'passer', joueur: 1 });
    expect(s.phase).toBe('combat');
    expect(joueurAttendu(s)).toBe(0);
    expect(vuePour(s, 0).controle).toBe(true);
    expect(vuePour(s, 1).controle).toBe(false);
    refuse(s, { type: 'deplacer', joueur: 1, pion: a.uid, vers: { x: 2, y: 4 } }); // l'adversaire ne bouge pas
    refuse(s, { type: 'attaquer', joueur: 1, pion: a.uid, cible: { pion: cible.uid } }); // ni n'attaque pendant ce temps
    refuse(s, { type: 'deplacer', joueur: 0, pion: mien.uid, vers: { x: 2, y: 1 } }); // le lanceur ne bouge que les pions adverses
    // Le lanceur fait les déplacements, dans la limite de 3 pions, Empereurs compris (et peut les faire passer sur une case infectée).
    s = jouer(s, { type: 'deplacer', joueur: 0, pion: a.uid, vers: { x: 2, y: 4 } });
    expect(pion(s, a.uid)).toMatchObject({ x: 2, y: 4, pv: 1 });
    s = jouer(s, { type: 'deplacer', joueur: 0, pion: empereur1.uid, vers: { x: 3, y: 6 } });
    s = jouer(s, { type: 'deplacer', joueur: 0, pion: b.uid, vers: { x: 5, y: 5 } });
    refuse(s, { type: 'deplacer', joueur: 0, pion: d.uid, vers: { x: 7, y: 5 } });
    expect(pion(s, empereur1.uid)).toMatchObject({ x: 3, y: 6 });
    // Le lanceur rend la main : l'adversaire attaque, mais ne se déplace plus.
    s = jouer(s, { type: 'passer', joueur: 0 });
    expect(s.phase).toBe('combat');
    expect(joueurAttendu(s)).toBe(1);
    expect(vuePour(s, 0).controle).toBe(false);
    refuse(s, { type: 'deplacer', joueur: 1, pion: d.uid, vers: { x: 7, y: 5 } });
    s = jouer(s, { type: 'attaquer', joueur: 1, pion: a.uid, cible: { pion: cible.uid } });
    expect(pion(s, cible.uid)!.pv).toBe(7);
    s = jouer(s, { type: 'passer', joueur: 1 });
    expect(s.phase).toBe('actifs');

    // Au tour adverse suivant, tout redevient normal.
    s = avancer(s, 'combat', 1);
    expect(joueurAttendu(s)).toBe(1);
    s = jouer(s, { type: 'deplacer', joueur: 1, pion: d.uid, vers: { x: 7, y: 5 } });
    expect(pion(s, d.uid)).toMatchObject({ x: 7, y: 5 });
  });

  it('hera-puits-des-engeances : produit 1 / 2 / 3 $ ; actif, une Engeance sur votre zone de déploiement, dans sa colonne', () => {
    expect(gainProduction('hera-puits-des-engeances', 'dollars')).toBe(3);
    const e = positionVide('actifs');
    const b = poserBatiment(e, 'hera-puits-des-engeances', 0, 5);
    let s = jouer(e, { type: 'activer', joueur: 0, source: b.uid });
    expect(casesProposees(s).sort((p, q) => p.y - q.y)).toEqual([{ x: 5, y: 0 }, { x: 5, y: 1 }]);
    s = choisir(s, option(s, { case: { x: 5, y: 1 } }));
    expect(pionEn(s, 5, 1)).toMatchObject({ modele: 'jeton-engeance', proprietaire: 0, atk: 3, pv: 3 });
    refuse(s, { type: 'activer', joueur: 0, source: b.uid }); // un actif par tour

    // Les deux cases de la colonne sont occupées : l'actif est refusé.
    const e2 = positionVide('actifs');
    const b2 = poserBatiment(e2, 'hera-puits-des-engeances', 0, 5);
    poser(e2, 'universelles-mercenaire', 0, 5, 0);
    poser(e2, 'universelles-mercenaire', 0, 5, 1);
    refuse(e2, { type: 'activer', joueur: 0, source: b2.uid });
  });

  it('hera-ossuaire-d-hera : produit des faveurs Héra ; actif, 3 faveurs Héra pour le premier pion Corrompu du deck Héra', () => {
    expect(gainProduction('hera-ossuaire-d-hera', 'hera')).toBe(3);
    const e = positionVide('actifs');
    const b = poserBatiment(e, 'hera-ossuaire-d-hera', 0, 2);
    e.decks.hera = [
      { uid: 'd-sort', modele: 'hera-saignee' }, { uid: 'd-humain', modele: 'universelles-mercenaire' },
      { uid: 'd-guerrier', modele: 'hera-guerrier' }, { uid: 'd-archer', modele: 'hera-archer' },
    ];
    e.joueurs[0].faveurs.hera = 2;
    refuse(e, { type: 'activer', joueur: 0, source: b.uid }); // pas assez de faveurs
    e.joueurs[0].faveurs.hera = 3;
    const s = jouer(e, { type: 'activer', joueur: 0, source: b.uid });
    expect(s.joueurs[0].faveurs.hera).toBe(0);
    expect(s.joueurs[0].main.at(-1)).toEqual({ uid: 'd-guerrier', modele: 'hera-guerrier' });
    expect(s.decks.hera.map((c) => c.uid)).toEqual(['d-sort', 'd-humain', 'd-archer']);
  });

  it('hera-scriptorium-pestifere : produit des faveurs Héra ou Khim Tay ; actif, un pion Corrompu du cimetière revient en main et coûte 1 faveur de plus', () => {
    const e = positionVide('actifs');
    const b = poserBatiment(e, 'hera-scriptorium-pestifere', 0, 2, 2);
    let s = avancer(e, 'production', 0);
    expect(s.productionEnAttente[0]).toMatchObject({ batiment: b.uid, decks: ['hera', 'khim_tay'] });
    const avant = s.joueurs[0].faveurs.khim_tay;
    s = jouer(s, { type: 'choisir_production', joueur: 0, batiment: b.uid, deck: 'khim_tay' });
    expect(s.joueurs[0].faveurs.khim_tay).toBe(avant + 2);

    const e2 = positionVide('actifs');
    const b2 = poserBatiment(e2, 'hera-scriptorium-pestifere', 0, 2);
    e2.joueurs[0].cimetiere.push(
      { uid: 'cim-arpenteur', modele: 'hera-arpenteur-de-la-fange' }, { uid: 'cim-humain', modele: 'universelles-mercenaire' },
      { uid: 'cim-sort', modele: 'hera-saignee' },
    );
    s = jouer(e2, { type: 'activer', joueur: 0, source: b2.uid }); // seul pion Corrompu : choisi d'office
    const carte = s.joueurs[0].main.find((c) => c.uid === 'cim-arpenteur')!;
    expect(carte).toBeDefined();
    expect(s.joueurs[0].cimetiere.map((c) => c.uid)).toEqual(['cim-humain', 'cim-sort']);
    expect(coutCarte(s, 0, carte).faveurs).toEqual({ hera: 4 }); // 3 + 1
    // Jouée au tour suivant : le surcoût est payé, puis disparaît.
    s = avancer(s, 'jeu', 0);
    s.joueurs[0].faveurs.hera = 3;
    refuse(s, { type: 'jouer_carte', joueur: 0, carte: carte.uid, case: { x: 2, y: 1 } });
    s.joueurs[0].faveurs.hera = 4;
    s = jouer(s, { type: 'jouer_carte', joueur: 0, carte: carte.uid, case: { x: 2, y: 1 } });
    expect(s.joueurs[0].faveurs.hera).toBe(0);
    expect(s.modificateurs.filter((m) => m.effet.genre === 'reduction')).toEqual([]);
    // Un pion gratuit repris coûte 1 faveur Héra.
    const e3 = positionVide('actifs');
    const b3 = poserBatiment(e3, 'hera-scriptorium-pestifere', 0, 2);
    e3.joueurs[0].cimetiere.push({ uid: 'cim-guerrier', modele: 'hera-guerrier' });
    s = jouer(e3, { type: 'activer', joueur: 0, source: b3.uid });
    expect(coutCarte(s, 0, { uid: 'cim-guerrier', modele: 'hera-guerrier' })).toEqual({ dollars: 0, faveurs: { hera: 1 } });
    // Aucun pion Corrompu au cimetière : actif refusé.
    const e4 = positionVide('actifs');
    const b4 = poserBatiment(e4, 'hera-scriptorium-pestifere', 0, 2);
    e4.joueurs[0].cimetiere.push({ uid: 'cim-humain', modele: 'universelles-mercenaire' });
    refuse(e4, { type: 'activer', joueur: 0, source: b4.uid });
  });

  it('hera-hospice-des-lepreux : produit des faveurs Héra ou Filitus ; actif, soigne 2 PV à un pion Corrompu allié', () => {
    expect(gainProduction('hera-hospice-des-lepreux', 'hera')).toBe(3);
    const e = positionVide('actifs');
    const b = poserBatiment(e, 'hera-hospice-des-lepreux', 0, 2);
    const g = poser(e, 'hera-guerrier', 0, 2, 2);
    g.pv = 1;
    const presque = poser(e, 'hera-archer', 0, 4, 2);
    fixerStats(e, presque, { pv: 3 });
    presque.pv = 2;
    const humain = poser(e, 'universelles-mercenaire', 0, 3, 2);
    humain.pv = 1;
    const adverse = poser(e, 'hera-guerrier', 1, 2, 5);
    adverse.pv = 1;
    let s = jouer(e, { type: 'activer', joueur: 0, source: b.uid });
    expect(pionsProposes(s).sort()).toEqual([g.uid, presque.uid].sort());
    s = choisir(s, option(s, { pion: g.uid }));
    expect(pion(s, g.uid)!.pv).toBe(3);
    // Le soin ne dépasse pas le maximum.
    const e2 = positionVide('actifs');
    const b2 = poserBatiment(e2, 'hera-hospice-des-lepreux', 0, 2);
    const a2 = poser(e2, 'hera-archer', 0, 4, 2);
    fixerStats(e2, a2, { pv: 3 });
    a2.pv = 2;
    s = jouer(e2, { type: 'activer', joueur: 0, source: b2.uid });
    expect(pion(s, a2.uid)!.pv).toBe(3);
  });
});

// ---------------------------------------------------------------- épiques

describe('Cartes épiques du deck Héra', () => {
  it('hera-zajaex-us : à son arrivée, sacrifie votre Faux-Empereur pour +6 ATK et +6 PV ; sans Faux-Empereur, reste 6/6', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 5;
    const { vrai0, faux0, faux1 } = empereurs(e);
    const uid = donnerCarte(e, 0, 'hera-zajaex-us');
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 2, y: 1 } });
    expect(s.decision).toBeNull();
    const z = s.pions.find((p) => p.carte?.uid === uid)!;
    expect([z.atk, z.pv, z.pvMax]).toEqual([12, 12, 12]);
    expect(pion(s, faux0.uid)).toBeUndefined();
    expect(pion(s, vrai0.uid)).toBeDefined();
    expect(pion(s, faux1.uid)).toBeDefined();
    expect(s.resultat).toBeNull();

    // Faux-Empereur déjà mort : pas de bonus, et le vrai Empereur n'est pas sacrifié.
    const e2 = positionVide('jeu');
    e2.joueurs[0].faveurs.hera = 5;
    const v2 = poser(e2, 'empereur', 0, 3, 0, 'vrai');
    const uid2 = donnerCarte(e2, 0, 'hera-zajaex-us');
    s = jouer(e2, { type: 'jouer_carte', joueur: 0, carte: uid2, case: { x: 2, y: 1 } });
    const z2 = s.pions.find((p) => p.carte?.uid === uid2)!;
    expect([z2.atk, z2.pv]).toEqual([6, 6]);
    expect(pion(s, v2.uid)!.pv).toBe(5);
    expect(s.resultat).toBeNull();
  });

  it('hera-lisvall-ba-la-peste-vivante : retire les cases infectées à son arrivée ; à sa mort, 1 dégât par case retirée aux non-Corrompus', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 10;
    e.casesInfectees.push({ x: 0, y: 3 }, { x: 1, y: 4 }, { x: 6, y: 2 });
    const allie = poser(e, 'universelles-mercenaire', 0, 5, 2);
    const adverse = poser(e, 'universelles-mercenaire', 1, 5, 5);
    for (const p of [allie, adverse]) fixerStats(e, p, { pv: 5 });
    const corrompu = poser(e, 'hera-guerrier', 1, 2, 5);
    const empereur = poser(e, 'empereur', 1, 3, 7, 'vrai');
    const uid = donnerCarte(e, 0, 'hera-lisvall-ba-la-peste-vivante');
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 2, y: 1 } });
    const l = s.pions.find((p) => p.carte?.uid === uid)!;
    expect([l.atk, l.pv]).toEqual([1, 6]);
    expect(s.casesInfectees).toEqual([]);
    // De nouvelles infections ne changent pas le compte.
    s.casesInfectees.push({ x: 4, y: 4 });
    s = jouer(s, { type: 'passer', joueur: 0 }, { type: 'passer', joueur: 0 });
    // Actif : il se sacrifie.
    s = jouer(s, { type: 'activer', joueur: 0, source: l.uid });
    expect(pion(s, l.uid)).toBeUndefined();
    expect(s.joueurs[0].cimetiere.map((c) => c.uid)).toContain(uid);
    expect(pion(s, allie.uid)!.pv).toBe(2);
    expect(pion(s, adverse.uid)!.pv).toBe(2);
    expect(pion(s, corrompu.uid)!.pv).toBe(3);
    expect(pion(s, empereur.uid)!.pv).toBe(5);
  });

  it('hera-rosariel-mere-des-goules : vos Goules ont +1 ATK et +1 PV ; actif, invoque 2 Goules', () => {
    const e = positionVide('actifs');
    const r = poser(e, 'hera-rosariel-mere-des-goules', 0, 3, 2);
    expect([r.atk, r.pv]).toEqual([2, 5]);
    const goule = poser(e, 'jeton-goule', 0, 1, 2);
    const gouleAdverse = poser(e, 'jeton-goule', 1, 1, 5);
    expect([pion(e, goule.uid)!.atk, pion(e, goule.uid)!.pv]).toEqual([2, 2]);
    expect([pion(e, gouleAdverse.uid)!.atk, pion(e, gouleAdverse.uid)!.pv]).toEqual([1, 1]);
    let s = jouer(e, { type: 'activer', joueur: 0, source: r.uid });
    expect(casesProposees(s).every((c) => c.y <= 1)).toBe(true);
    s = choisir(s, option(s, { case: { x: 0, y: 0 } }));
    s = choisir(s, option(s, { case: { x: 7, y: 1 } }));
    expect(s.decision).toBeNull();
    for (const c of [{ x: 0, y: 0 }, { x: 7, y: 1 }]) {
      expect(pionEn(s, c.x, c.y)).toMatchObject({ modele: 'jeton-goule', proprietaire: 0, atk: 2, pv: 2 });
    }
    // Rosariel morte : les Goules reviennent à 1 / 1.
    pion(s, r.uid)!.pv = 0;
    s = jouer(s, { type: 'passer', joueur: 0 });
    expect(pion(s, r.uid)).toBeUndefined();
    expect([pion(s, goule.uid)!.atk, pion(s, goule.uid)!.pv]).toEqual([1, 1]);
  });

  it.todo('hera-amalgame-des-damnes : à tester après les réponses de Julian du 10/12');

  it('hera-la-bete-de-la-lande : Rapide, Vol ; les cases qu\'elle traverse deviennent infectées', () => {
    const e = positionVide('combat');
    const b = poser(e, 'hera-la-bete-de-la-lande', 0, 3, 2);
    expect(b.motsCles).toEqual(expect.arrayContaining(['Rapide', 'Vol']));
    const obstacle = poser(e, 'universelles-mercenaire', 1, 3, 3);
    let s = jouer(e, { type: 'deplacer', joueur: 0, pion: b.uid, vers: { x: 3, y: 5 } }); // vole par-dessus le pion
    expect(pion(s, b.uid)).toMatchObject({ x: 3, y: 5, pv: 3 });
    expect(s.casesInfectees).toEqual([{ x: 3, y: 3 }, { x: 3, y: 4 }, { x: 3, y: 5 }]);
    expect(pion(s, obstacle.uid)!.pv).toBe(2); // l'infection d'une case n'affecte pas le pion qui y est déjà
    expect(s.pionsDeplaces).toEqual([]); // Rapide
  });

  it('hera-cauchemar : Camouflage ; actif, échange de place avec un pion adverse situé sur une case infectée', () => {
    const e = positionVide('actifs');
    const c = poser(e, 'hera-cauchemar', 0, 3, 3);
    expect(c.motsCles).toContain('Camouflage');
    expect(c.deplacement.saut).toBe(true);
    e.casesInfectees.push({ x: 5, y: 5 });
    const sain = poser(e, 'universelles-mercenaire', 1, 2, 5);
    refuse(e, { type: 'activer', joueur: 0, source: c.uid }); // aucun pion adverse sur une case infectée
    const infecte = poser(e, 'universelles-mercenaire', 1, 5, 5);
    const allieInfecte = poser(e, 'universelles-mercenaire', 0, 6, 4);
    e.casesInfectees.push({ x: 6, y: 4 });
    const s = jouer(e, { type: 'activer', joueur: 0, source: c.uid }); // seul candidat : choisi d'office
    expect(pion(s, c.uid)).toMatchObject({ x: 5, y: 5 });
    expect(pion(s, infecte.uid)).toMatchObject({ x: 3, y: 3 });
    expect(pion(s, sain.uid)).toMatchObject({ x: 2, y: 5 });
    expect(pion(s, allieInfecte.uid)).toMatchObject({ x: 6, y: 4 });
  });

  it('hera-elu-d-hera : actif, mot-clé du d12 ; s\'il est déjà acquis, +1 ATK et +1 PV', () => {
    const e = positionVide('actifs');
    const elu = poser(e, 'hera-elu-d-hera', 0, 3, 2);
    expect([elu.atk, elu.pv]).toEqual([2, 6]);
    const r = jouerAvec(e, { type: 'activer', joueur: 0, source: elu.uid });
    const de = r.evenements.find((ev) => ev.type === 'de');
    expect(de).toMatchObject({ faces: 12 });
    const mot = D12[(de as { resultat: number }).resultat - 1];
    expect(pion(r.etat, elu.uid)!.motsCles).toContain(mot);
    expect([pion(r.etat, elu.uid)!.atk, pion(r.etat, elu.uid)!.pvMax]).toEqual([2, 6]);
    refuse(r.etat, { type: 'activer', joueur: 0, source: elu.uid }); // un actif par tour

    // Tous les mots-clés déjà acquis : +1 ATK et +1 PV.
    const e2 = positionVide('actifs');
    const elu2 = poser(e2, 'hera-elu-d-hera', 0, 3, 2);
    elu2.base.motsCles = [...D12] as MotCle[];
    const s = jouer(e2, { type: 'activer', joueur: 0, source: elu2.uid });
    expect([pion(s, elu2.uid)!.atk, pion(s, elu2.uid)!.pv, pion(s, elu2.uid)!.pvMax]).toEqual([3, 7, 7]);
  });

  it('hera-grande-peste : 4 dégâts à tous les pions et Empereurs du plateau', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 7;
    const emp = empereurs(e);
    const allie = poser(e, 'hera-guerrier', 0, 2, 2);
    const adverse = poser(e, 'universelles-mercenaire', 1, 2, 5);
    fixerStats(e, allie, { pv: 5 });
    fixerStats(e, adverse, { pv: 6 });
    const fragile = poser(e, 'universelles-mercenaire', 1, 5, 5);
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, 'hera-grande-peste') });
    expect(s.joueurs[0].faveurs.hera).toBe(0);
    for (const q of Object.values(emp)) expect(pion(s, q.uid)!.pv).toBe(1);
    expect(pion(s, allie.uid)!.pv).toBe(1); // Corrompus compris
    expect(pion(s, adverse.uid)!.pv).toBe(2);
    expect(pion(s, fragile.uid)).toBeUndefined();
    expect(s.resultat).toBeNull();
    // Une seconde fois : les deux vrais Empereurs tombent ensemble, partie nulle.
    s.joueurs[0].faveurs.hera = 7;
    s = jouer(s, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(s, 0, 'hera-grande-peste') });
    expect(s.resultat?.vainqueur).toBeNull();
  });

  it('hera-usurpation : invoque un Faux-Empereur, puis les Empereurs sont cachés à l\'adversaire', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 5;
    const { vrai0, faux0 } = empereurs(e);
    e.empereurRevele = [true, false]; // l'adversaire connaissait le vrai (Vérité nue)
    expect(vuePour(e, 1).pions.find((p) => p.uid === vrai0.uid)!.empereur).toBe('vrai');
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, 'hera-usurpation') });
    expect(s.joueurs[0].faveurs.hera).toBe(0);
    const cases = casesProposees(s);
    expect(cases.every((c) => c.y <= 1)).toBe(true);
    expect(cases).not.toContainEqual({ x: 3, y: 0 });
    s = choisir(s, option(s, { case: { x: 6, y: 1 } }));
    const nouveau = pionEn(s, 6, 1)!;
    expect(nouveau).toMatchObject({ modele: 'empereur', proprietaire: 0, empereur: 'faux', atk: 1, pv: 5 });
    const miens = s.pions.filter((p) => p.proprietaire === 0 && p.empereur);
    expect(miens.map((p) => p.uid).sort()).toEqual([vrai0.uid, faux0.uid, nouveau.uid].sort());
    // L'adversaire ne sait plus lequel est le vrai ; le lanceur, si.
    for (const p of vuePour(s, 1).pions.filter((q) => q.proprietaire === 0)) expect(p.empereur).toBe('inconnu');
    expect(vuePour(s, 0).pions.find((p) => p.uid === vrai0.uid)!.empereur).toBe('vrai');

    // Zone de déploiement pleine : la carte est refusée.
    const e2 = positionVide('jeu');
    e2.joueurs[0].faveurs.hera = 5;
    for (let x = 0; x < 8; x++) for (let y = 0; y < 2; y++) poser(e2, 'universelles-mercenaire', 0, x, y);
    refuse(e2, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e2, 0, 'hera-usurpation') });
  });

  it.todo('hera-eveil-des-pierres : à tester après les réponses de Julian du 10/12');

  it('hera-echange-des-ames : échange les PV actuels d\'un de vos Empereurs et d\'un Empereur adverse', () => {
    const e = positionVide('jeu');
    Object.assign(e.joueurs[0].faveurs, { hera: 2, khim_tay: 2, filitus: 2 });
    const { vrai0, faux0, vrai1, faux1 } = empereurs(e);
    vrai0.pv = 1;
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, 'hera-echange-des-ames') });
    expect(s.joueurs[0].faveurs).toMatchObject({ hera: 0, khim_tay: 0, filitus: 0 });
    expect(pionsProposes(s).sort()).toEqual([vrai0.uid, faux0.uid].sort());
    s = choisir(s, option(s, { pion: vrai0.uid }));
    expect(pionsProposes(s).sort()).toEqual([vrai1.uid, faux1.uid].sort());
    s = choisir(s, option(s, { pion: faux1.uid }));
    expect(pion(s, vrai0.uid)!.pv).toBe(5);
    expect(pion(s, faux1.uid)!.pv).toBe(1);
    expect(pion(s, faux0.uid)!.pv).toBe(5);

    // PV reçus au-delà du maximum : le maximum est relevé.
    const e2 = positionVide('jeu');
    Object.assign(e2.joueurs[0].faveurs, { hera: 2, khim_tay: 2, filitus: 2 });
    const m = poser(e2, 'empereur', 0, 3, 0, 'vrai');
    const a = poser(e2, 'empereur', 1, 3, 7, 'vrai');
    fixerStats(e2, a, { pv: 8 });
    s = jouer(e2, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e2, 0, 'hera-echange-des-ames') });
    expect([pion(s, m.uid)!.pv, pion(s, m.uid)!.pvMax]).toEqual([8, 8]);
    expect(pion(s, a.uid)!.pv).toBe(5);
    s = jouer(s, { type: 'passer', joueur: 0 });
    expect(pion(s, m.uid)!.pv).toBe(8); // le recalcul ne les retire pas
  });

  it('hera-cathedrale-d-hera : produit des faveurs Héra ; vos pions Corrompus ont +1 ATK, +1 PV et +1 déplacement', () => {
    expect(gainProduction('hera-cathedrale-d-hera', 'hera')).toBe(3);
    const e = positionVide('combat');
    const g = poser(e, 'hera-guerrier', 0, 2, 2);
    const humain = poser(e, 'universelles-mercenaire', 0, 4, 2);
    const adverse = poser(e, 'hera-guerrier', 1, 2, 5);
    poserBatiment(e, 'hera-cathedrale-d-hera', 0, 3);
    const p = pion(e, g.uid)!;
    expect([p.atk, p.pv, p.pvMax, p.deplacement.cases]).toEqual([5, 4, 4, 3]);
    expect([pion(e, humain.uid)!.atk, pion(e, humain.uid)!.deplacement.cases]).toEqual([2, 2]);
    expect([pion(e, adverse.uid)!.atk, pion(e, adverse.uid)!.pv]).toEqual([4, 3]);
    // 3 cases de déplacement au lieu de 2.
    const e2 = positionVide('combat');
    const g2 = poser(e2, 'hera-guerrier', 0, 2, 1);
    poserBatiment(e2, 'hera-cathedrale-d-hera', 0, 3);
    expect(jouer(e2, { type: 'deplacer', joueur: 0, pion: g2.uid, vers: { x: 2, y: 4 } }).pions.find((q) => q.uid === g2.uid)).toMatchObject({ x: 2, y: 4 });
  });

  it('hera-gibet-des-rois : produit 1 / 2 / 3 $ ; actif, 2 dégâts à un Empereur au choix', () => {
    expect(gainProduction('hera-gibet-des-rois', 'dollars')).toBe(3);
    const e = positionVide('actifs');
    const b = poserBatiment(e, 'hera-gibet-des-rois', 0, 0);
    const emp = empereurs(e);
    const g = poser(e, 'hera-guerrier', 1, 2, 5);
    let s = jouer(e, { type: 'activer', joueur: 0, source: b.uid });
    expect(pionsProposes(s).sort()).toEqual(Object.values(emp).map((p) => p.uid).sort());
    expect(pionsProposes(s)).not.toContain(g.uid);
    s = choisir(s, option(s, { pion: emp.faux1.uid }));
    expect(pion(s, emp.faux1.uid)!.pv).toBe(3);
    refuse(s, { type: 'activer', joueur: 0, source: b.uid });
  });
});
