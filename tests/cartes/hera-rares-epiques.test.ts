// Un test par carte rare ou épique du deck Héra : chaque effet (texte de la carte, traduit dans data/effets/hera.json,
// avec l'interprétation retenue dans le champ « question ») produit bien dans le moteur ce que la carte annonce.

import { describe, expect, it } from 'vitest';
import { appliquer, coutCarte } from '../../src/moteur/partie.ts';
import { pionEn } from '../../src/moteur/geometrie.ts';
import { evenementsPour, vuePour } from '../../src/moteur/vue.ts';
import { ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Case, Etat, IdJoueur, OptionDecision, Phase } from '../../src/moteur/types.ts';
import { choisir, donnerCarte, fixerStats, jouer, jouerAvec, option, pion, poser, poserBatiment, positionVide, TEMOIN } from '../aide.ts';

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

/** Les quatre Empereurs aux places habituelles (joueur 0 en rangée 0, joueur 1 en rangée 7). */
function empereurs(e: Etat) {
  return {
    vrai0: poser(e, 'empereur', 0, 3, 0, 'vrai'), faux0: poser(e, 'empereur', 0, 4, 0, 'faux'),
    vrai1: poser(e, 'empereur', 1, 3, 7, 'vrai'), faux1: poser(e, 'empereur', 1, 4, 7, 'faux'),
  };
}

// ---------------------------------------------------------------- rares

describe('Cartes rares du deck Héra', () => {
  it('hera-porteur-d-hepo (Porteur d\'hépo) : 1 / 5, 5 faveurs Héra ; Vol ; les cases où il entre deviennent infectées (zones de déploiement comprises)', () => {
    const e = positionVide('combat');
    const p = poser(e, 'hera-porteur-d-hepo', 0, 2, 1);
    expect([p.atk, p.pv, p.deplacement.cases]).toEqual([1, 5, 4]);
    expect(p.motsCles).toContain('Vol');
    expect(coutCarte(e, 0, { uid: 'x', modele: 'hera-porteur-d-hepo' }).faveurs).toEqual({ hera: 5 });
    const obstacle = poser(e, TEMOIN, 1, 4, 3);
    let s = jouer(e, { type: 'deplacer', joueur: 0, pion: p.uid, vers: { x: 5, y: 4 } }); // diagonale de 3 cases, par-dessus un pion (Vol)
    expect(s.casesInfectees).toEqual([{ x: 3, y: 2 }, { x: 5, y: 4 }]); // pas la case du pion survolé (16/12/2026 : case occupée)
    expect(pion(s, p.uid)!.pv).toBe(5); // Corrompu : pas de perte de PV
    expect(pion(s, obstacle.uid)!.pv).toBe(2); // l'infection d'une case n'affecte pas le pion qui y est déjà
    nouveauTour(s);
    s = jouer(s, { type: 'deplacer', joueur: 0, pion: p.uid, vers: { x: 5, y: 7 } }); // finit dans la zone adverse
    expect(s.casesInfectees).toContainEqual({ x: 5, y: 5 });
    expect(s.casesInfectees).toContainEqual({ x: 5, y: 6 });
    expect(s.casesInfectees).toContainEqual({ x: 5, y: 7 });
    expect(s.casesInfectees).not.toContainEqual({ x: 2, y: 1 }); // case de départ
  });

  it('hera-molosse-pestilent (Bête d\'Hépo) : 2 / 4, Rapide, Vol ; actif, peut se déplacer de nouveau', () => {
    const e = positionVide('jeu', { tourLibre: true });
    e.piocheFaite = true;
    const bete = poser(e, 'hera-molosse-pestilent', 0, 3, 1);
    expect([bete.atk, bete.pv, bete.deplacement.cases]).toEqual([2, 4, 3]);
    expect(bete.motsCles).toEqual(expect.arrayContaining(['Rapide', 'Vol']));
    poser(e, TEMOIN, 0, 3, 2);
    let s = jouer(e, { type: 'deplacer', joueur: 0, pion: bete.uid, vers: { x: 3, y: 4 } }); // par-dessus un pion (Vol)
    expect(pion(s, bete.uid)).toMatchObject({ x: 3, y: 4 });
    expect(s.pionsDeplaces).toEqual([]); // Rapide
    refuse(s, { type: 'deplacer', joueur: 0, pion: bete.uid, vers: { x: 5, y: 4 } }); // un seul déplacement par tour
    s = jouer(s, { type: 'activer', joueur: 0, source: bete.uid });
    expect(s.decision).toBeNull();
    s = jouer(s, { type: 'deplacer', joueur: 0, pion: bete.uid, vers: { x: 6, y: 4 } }); // l'actif lui rend un déplacement
    expect(pion(s, bete.uid)).toMatchObject({ x: 6, y: 4 });
    refuse(s, { type: 'deplacer', joueur: 0, pion: bete.uid, vers: { x: 6, y: 5 } }); // un seul de plus
    refuse(s, { type: 'activer', joueur: 0, source: bete.uid }); // actif déjà utilisé ce tour

    // Actif utilisé d'abord : deux déplacements ensuite.
    const e2 = positionVide('jeu', { tourLibre: true });
    e2.piocheFaite = true;
    const b2 = poser(e2, 'hera-molosse-pestilent', 0, 3, 1);
    let s2 = jouer(e2, { type: 'activer', joueur: 0, source: b2.uid },
      { type: 'deplacer', joueur: 0, pion: b2.uid, vers: { x: 3, y: 4 } },
      { type: 'deplacer', joueur: 0, pion: b2.uid, vers: { x: 0, y: 4 } });
    expect(pion(s2, b2.uid)).toMatchObject({ x: 0, y: 4 });
    refuse(s2, { type: 'deplacer', joueur: 0, pion: b2.uid, vers: { x: 0, y: 5 } });
    // Le déplacement gagné ne dure que ce tour.
    s2 = jouer(s2, { type: 'passer', joueur: 0 });
    s2.piocheFaite = true;
    s2 = jouer(s2, { type: 'passer', joueur: 1 });
    s2.piocheFaite = true;
    expect(s2.joueurActif).toBe(0);
    s2 = jouer(s2, { type: 'deplacer', joueur: 0, pion: b2.uid, vers: { x: 0, y: 5 } });
    refuse(s2, { type: 'deplacer', joueur: 0, pion: b2.uid, vers: { x: 0, y: 6 } });
  });


  it('hera-enfant-de-la-fange (Le fléau - Maladie vivante) : 6 faveurs Héra ; à son arrivée, ATK et PV égaux au nombre de cases infectées, sans plafond', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 6;
    e.casesInfectees.push({ x: 0, y: 3 }, { x: 1, y: 3 }, { x: 2, y: 4 });
    const uid = donnerCarte(e, 0, 'hera-enfant-de-la-fange');
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 2, y: 1 } });
    expect(s.joueurs[0].faveurs.hera).toBe(0);
    const fleau = s.pions.find((p) => p.carte?.uid === uid)!;
    expect([fleau.atk, fleau.pv, fleau.pvMax]).toEqual([3, 3, 3]);
    // Fixé à l'arrivée seulement : une infection plus tard ne change rien.
    s.casesInfectees.push({ x: 5, y: 4 });
    s = jouer(s, { type: 'passer', joueur: 0 });
    expect([pion(s, fleau.uid)!.atk, pion(s, fleau.uid)!.pvMax]).toEqual([3, 3]);

    // Plus de plafond : 16 cases infectées, 16 / 16.
    const e2 = positionVide('jeu');
    e2.joueurs[0].faveurs.hera = 6;
    for (let x = 0; x < 8; x++) e2.casesInfectees.push({ x, y: 3 }, { x, y: 4 });
    const uid2 = donnerCarte(e2, 0, 'hera-enfant-de-la-fange');
    const s2 = jouer(e2, { type: 'jouer_carte', joueur: 0, carte: uid2, case: { x: 2, y: 1 } });
    const fleau2 = s2.pions.find((p) => p.carte?.uid === uid2)!;
    expect([fleau2.atk, fleau2.pv]).toEqual([16, 16]);

    // Aucune case infectée : 0 PV, il meurt aussitôt.
    const e3 = positionVide('jeu');
    e3.joueurs[0].faveurs.hera = 6;
    const uid3 = donnerCarte(e3, 0, 'hera-enfant-de-la-fange');
    const s3 = jouer(e3, { type: 'jouer_carte', joueur: 0, carte: uid3, case: { x: 2, y: 1 } });
    expect(s3.pions.find((p) => p.carte?.uid === uid3)).toBeUndefined();
    expect(s3.joueurs[0].cimetiere.map((c) => c.uid)).toContain(uid3);
  });

  it('hera-flagellant (Amélia Rasdera) : actif, 3 dégâts à l\'un de vos Empereurs pour gagner +3 ATK et +3 PV', () => {
    const e = positionVide('actifs');
    const f = poser(e, 'hera-flagellant', 0, 2, 2);
    expect([f.atk, f.pv, f.deplacement.cases, f.portee.cases]).toEqual([1, 1, 1, 4]);
    const { vrai0, faux0, vrai1, faux1 } = empereurs(e);
    let s = jouer(e, { type: 'activer', joueur: 0, source: f.uid });
    expect(pionsProposes(s).sort()).toEqual([vrai0.uid, faux0.uid].sort());
    s = choisir(s, option(s, { pion: faux0.uid }));
    expect(pion(s, faux0.uid)!.pv).toBe(2);
    expect(pion(s, vrai0.uid)!.pv).toBe(5);
    expect([pion(s, vrai1.uid)!.pv, pion(s, faux1.uid)!.pv]).toEqual([5, 5]);
    const p = pion(s, f.uid)!;
    expect([p.atk, p.pv, p.pvMax]).toEqual([4, 4, 4]);
    s = avancer(s, 'actifs', 0); // permanent
    expect([pion(s, f.uid)!.atk, pion(s, f.uid)!.pvMax]).toEqual([4, 4]);

    // Sans Empereur allié, le coût ne peut pas être payé : l'actif est refusé.
    const e2 = positionVide('actifs');
    const f2 = poser(e2, 'hera-flagellant', 0, 2, 2);
    poser(e2, 'empereur', 1, 3, 7, 'vrai');
    refuse(e2, { type: 'activer', joueur: 0, source: f2.uid });
  });

  it('hera-revenant (Recousue) : lorsqu\'elle meurt, elle retourne dans la main de son propriétaire', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 1;
    e.joueurs[0].faveurs.filitus = 1;
    const uid = donnerCarte(e, 0, 'hera-revenant');
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 3, y: 1 } });
    const r = s.pions.find((p) => p.carte?.uid === uid)!;
    expect([r.atk, r.pv]).toEqual([4, 3]);
    expect(s.joueurs[0].main.map((c) => c.uid)).not.toContain(uid);
    const tueur = poser(s, TEMOIN, 1, 3, 2);
    fixerStats(s, tueur, { atk: 5, pv: 9 });
    s.phase = 'combat';
    s.joueurActif = 1;
    s = jouer(s, { type: 'attaquer', joueur: 1, pion: tueur.uid, cible: { pion: r.uid } });
    expect(pion(s, r.uid)).toBeUndefined();
    expect(s.joueurs[0].main.map((c) => c.uid)).toContain(uid);
    expect(s.joueurs[0].cimetiere.map((c) => c.uid)).not.toContain(uid);
    expect(s.joueurs[1].main.map((c) => c.uid)).not.toContain(uid);
  });

  it('hera-traqueur-de-la-meute (Moine Maïk, deck Renanda depuis le 16/12/2026) : Double attaque, Vol, se déplace d\'exactement 3 cases ; chaque attaque repousse la cible d\'une case et le fait avancer d\'une case', () => {
    const e = positionVide('combat');
    const t = poser(e, 'hera-traqueur-de-la-meute', 0, 3, 3);
    expect([t.atk, t.pv]).toEqual([2, 2]);
    expect([...t.motsCles].sort()).toEqual(['Double attaque', 'Vol']);
    expect(coutCarte(e, 0, { uid: 'x', modele: 'hera-traqueur-de-la-meute' }).faveurs).toEqual({ renanda: 2 });
    // Déplacement « 3-3 H V » : exactement 3 cases, par-dessus un pion (Vol).
    const ev = structuredClone(e);
    const tv = ev.pions.find((q) => q.uid === t.uid)!;
    poser(ev, TEMOIN, 0, 3, 2);
    refuse(ev, { type: 'deplacer', joueur: 0, pion: tv.uid, vers: { x: 4, y: 3 } }); // 1 case : trop près
    refuse(ev, { type: 'deplacer', joueur: 0, pion: tv.uid, vers: { x: 3, y: 1 } }); // 2 cases : trop près
    expect(pion(jouer(ev, { type: 'deplacer', joueur: 0, pion: tv.uid, vers: { x: 3, y: 0 } }), tv.uid)).toMatchObject({ x: 3, y: 0 });
    const a = poser(e, TEMOIN, 1, 3, 4);
    fixerStats(e, a, { pv: 9 });
    e.casesInfectees.push({ x: 3, y: 6 });
    let s = jouer(e, { type: 'attaquer', joueur: 0, pion: t.uid, cible: { pion: a.uid } });
    expect(pion(s, a.uid)).toMatchObject({ x: 3, y: 5, pv: 7 }); // repoussée d'une case
    expect(pion(s, t.uid)).toMatchObject({ x: 3, y: 4 }); // le Traqueur la suit
    s = jouer(s, { type: 'attaquer', joueur: 0, pion: t.uid, cible: { pion: a.uid } }); // de nouveau à portée
    expect(pion(s, a.uid)).toMatchObject({ x: 3, y: 6, pv: 4 }); // poussée sur une case infectée : 1 PV de moins
    expect(pion(s, t.uid)).toMatchObject({ x: 3, y: 5, pv: 2 });
    refuse(s, { type: 'attaquer', joueur: 0, pion: t.uid, cible: { pion: a.uid } }); // pas de troisième attaque

    // Sur le côté : la cible part à l'opposé du Traqueur, il avance vers elle.
    const e2 = positionVide('combat');
    const t2 = poser(e2, 'hera-traqueur-de-la-meute', 0, 3, 3);
    const b = poser(e2, TEMOIN, 1, 4, 3);
    fixerStats(e2, b, { pv: 5 });
    s = jouer(e2, { type: 'attaquer', joueur: 0, pion: t2.uid, cible: { pion: b.uid } });
    expect(pion(s, b.uid)).toMatchObject({ x: 5, y: 3, pv: 3 });
    expect(pion(s, t2.uid)).toMatchObject({ x: 4, y: 3 });

    // Cible bloquée par un pion : elle ne bouge pas (1 dégât de poussée bloquée), et le Traqueur non plus (la case
    // devant lui reste occupée).
    const e3 = positionVide('combat');
    const t3 = poser(e3, 'hera-traqueur-de-la-meute', 0, 3, 3);
    const c = poser(e3, TEMOIN, 1, 3, 4);
    fixerStats(e3, c, { pv: 5 });
    poser(e3, TEMOIN, 1, 3, 5);
    s = jouer(e3, { type: 'attaquer', joueur: 0, pion: t3.uid, cible: { pion: c.uid } });
    expect(pion(s, c.uid)).toMatchObject({ x: 3, y: 4, pv: 2 });
    expect(pion(s, t3.uid)).toMatchObject({ x: 3, y: 3 });

    // Cible Ancrée : même chose.
    const e4 = positionVide('combat');
    const t4 = poser(e4, 'hera-traqueur-de-la-meute', 0, 3, 3);
    const ancre = poser(e4, TEMOIN, 1, 3, 4);
    fixerStats(e4, ancre, { pv: 5 });
    ancre.base.motsCles.push('Ancré');
    s = jouer(e4, { type: 'attaquer', joueur: 0, pion: t4.uid, cible: { pion: ancre.uid } });
    expect(pion(s, ancre.uid)).toMatchObject({ x: 3, y: 4, pv: 3 });
    expect(pion(s, t4.uid)).toMatchObject({ x: 3, y: 3 });

    // Cible éliminée : le Traqueur avance sur la case qu'elle occupait.
    const e5 = positionVide('combat');
    const t5 = poser(e5, 'hera-traqueur-de-la-meute', 0, 3, 3);
    const fragile = poser(e5, TEMOIN, 1, 3, 4);
    s = jouer(e5, { type: 'attaquer', joueur: 0, pion: t5.uid, cible: { pion: fragile.uid } });
    expect(pion(s, fragile.uid)).toBeUndefined();
    expect(pion(s, t5.uid)).toMatchObject({ x: 3, y: 4 });
  });

  it('hera-augure-des-charognes (Bel\'Gu - Garde royale) : actif, invoque un jeton Zal\'Dry ; actif, vos pions Zal\'Dry gagnent +1 ATK', () => {
    const e = positionVide('actifs');
    const b = poser(e, 'hera-augure-des-charognes', 0, 3, 3);
    expect([b.atk, b.pv, b.deplacement.cases, b.portee.cases]).toEqual([1, 3, 1, 4]);
    poser(e, TEMOIN, 0, 0, 0);
    let s = jouer(e, { type: 'activer', joueur: 0, source: b.uid });
    const cases = casesProposees(s);
    expect(cases).toHaveLength(15); // les cases libres de la zone de déploiement
    expect(cases.every((c) => c.y <= 1)).toBe(true);
    s = choisir(s, option(s, { case: { x: 4, y: 0 } }));
    expect(pionEn(s, 4, 0)).toMatchObject({ modele: 'jeton-goule', proprietaire: 0, atk: 4, pv: 3 });
    expect(s.joueurs[0].main).toHaveLength(e.joueurs[0].main.length); // un jeton n'est pas une carte
    refuse(s, { type: 'activer', joueur: 0, source: b.uid }); // un actif par tour

    // Zone de déploiement pleine : l'actif est refusé.
    const e2 = positionVide('actifs');
    const b2 = poser(e2, 'hera-augure-des-charognes', 0, 3, 3);
    for (let x = 0; x < 8; x++) for (let y = 0; y < 2; y++) poser(e2, TEMOIN, 0, x, y);
    refuse(e2, { type: 'activer', joueur: 0, source: b2.uid });

    // L'ancien passif a disparu : un pion qui meurt sur une case infectée ne fait plus piocher.
    const e3 = positionVide('combat');
    poser(e3, 'hera-augure-des-charognes', 0, 0, 3);
    e3.casesInfectees.push({ x: 3, y: 4 });
    const victime = poser(e3, TEMOIN, 1, 3, 4);
    const tueur = poser(e3, TEMOIN, 0, 3, 3);
    s = jouer(e3, { type: 'attaquer', joueur: 0, pion: tueur.uid, cible: { pion: victime.uid } });
    expect(pion(s, victime.uid)).toBeUndefined();
    expect(s.decision).toBeNull();
    expect(s.joueurs[0].main).toHaveLength(e3.joueurs[0].main.length);

    // Second actif (16/12/2026) : +1 ATK permanent aux pions Zal'Dry présents, lui compris (il est Zal'Dry).
    const e4 = positionVide('actifs');
    const b4 = poser(e4, 'hera-augure-des-charognes', 0, 3, 3);
    const z = poser(e4, 'jeton-goule', 0, 1, 1);
    const zAdverse = poser(e4, 'jeton-goule', 1, 1, 6);
    const autre = poser(e4, TEMOIN, 0, 5, 1);
    let s4 = jouer(e4, { type: 'activer', joueur: 0, source: b4.uid, capacite: 1 });
    expect(pion(s4, z.uid)!.atk).toBe(5);
    expect(pion(s4, b4.uid)!.atk).toBe(2);
    expect(pion(s4, zAdverse.uid)!.atk).toBe(4);
    expect(pion(s4, autre.uid)!.atk).toBe(2);
    refuse(s4, { type: 'activer', joueur: 0, source: b4.uid, capacite: 0 }); // un seul des deux actifs par tour
    s4 = avancer(s4, 'actifs', 0);
    expect(pion(s4, z.uid)!.atk).toBe(5); // permanent
  });

  it('hera-peste-noire (Scarification) : un de vos Empereurs fait piocher une carte chaque fois qu\'il subit des dégâts', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 3;
    const { vrai0, faux0, vrai1 } = empereurs(e);
    poser(e, 'hera-guerrier', 0, 6, 1);
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, 'hera-peste-noire') });
    expect(s.joueurs[0].faveurs.hera).toBe(0);
    expect(pionsProposes(s).sort()).toEqual([vrai0.uid, faux0.uid].sort()); // un de vos Empereurs, au choix
    s = choisir(s, option(s, { pion: faux0.uid }));
    expect(s.decision).toBeNull();

    // Pendant le tour adverse : l'Empereur marqué est blessé, son propriétaire pioche dans le deck de son choix.
    const a1 = poser(s, TEMOIN, 1, 4, 1);
    const a2 = poser(s, TEMOIN, 1, 5, 0);
    const a3 = poser(s, TEMOIN, 1, 3, 1);
    s.phase = 'combat';
    s.joueurActif = 1;
    const main = s.joueurs[0].main.length;
    const dessus = s.construits.piles[0][0]!;
    s = jouer(s, { type: 'attaquer', joueur: 1, pion: a1.uid, cible: { pion: faux0.uid } });
    expect(pion(s, faux0.uid)!.pv).toBe(3);
    expect(s.joueurs[0].main).toHaveLength(main + 1);
    expect(s.joueurs[0].main.at(-1)).toEqual(dessus);
    // Chaque blessure fait piocher : le passif est permanent et n'a pas de limite par tour.
    s = jouer(s, { type: 'attaquer', joueur: 1, pion: a2.uid, cible: { pion: faux0.uid } });
    expect(s.joueurs[0].main).toHaveLength(main + 2);
    // L'autre Empereur n'a pas reçu le passif.
    s = jouer(s, { type: 'attaquer', joueur: 1, pion: a3.uid, cible: { pion: vrai0.uid } });
    expect(pion(s, vrai0.uid)!.pv).toBe(3);
    expect(s.decision).toBeNull();
    expect(s.joueurs[0].main).toHaveLength(main + 2);
    expect(s.joueurs[1].main).toHaveLength(e.joueurs[1].main.length);
    expect(pion(s, vrai1.uid)!.pv).toBe(5);

    // Des dégâts annulés par un Bouclier ne font pas piocher.
    const e2 = positionVide('jeu');
    e2.joueurs[0].faveurs.hera = 3;
    const seul = poser(e2, 'empereur', 0, 3, 0, 'vrai');
    seul.base.motsCles.push('Bouclier');
    let s2 = jouer(e2, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e2, 0, 'hera-peste-noire') }); // seul Empereur : choisi d'office
    const b1 = poser(s2, TEMOIN, 1, 3, 1);
    s2.phase = 'combat';
    s2.joueurActif = 1;
    const main2 = s2.joueurs[0].main.length;
    s2 = jouer(s2, { type: 'attaquer', joueur: 1, pion: b1.uid, cible: { pion: seul.uid } });
    expect(pion(s2, seul.uid)!.pv).toBe(5);
    expect(s2.decision).toBeNull();
    expect(s2.joueurs[0].main).toHaveLength(main2);

    // Sans Empereur allié en jeu, le sort est refusé.
    const e3 = positionVide('jeu');
    e3.joueurs[0].faveurs.hera = 3;
    refuse(e3, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e3, 0, 'hera-peste-noire') });
  });


  it("hera-fleau-des-rois (17/12/2026) : 2 dégâts à un de vos Empereurs et à un Empereur adverse, choisis ; deux vrais Empereurs tombés = partie nulle", () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 3;
    const { vrai0, faux0, vrai1, faux1 } = empereurs(e);
    const p = poser(e, TEMOIN, 1, 2, 5);
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, 'hera-fleau-des-rois') });
    expect(s.joueurs[0].faveurs.hera).toBe(0);
    // D'abord un de vos Empereurs (le Faux, pour bluffer), puis un Empereur adverse.
    expect(pionsProposes(s).sort()).toEqual([vrai0.uid, faux0.uid].sort());
    s = choisir(s, option(s, { pion: faux0.uid }));
    expect(pionsProposes(s).sort()).toEqual([vrai1.uid, faux1.uid].sort());
    s = choisir(s, option(s, { pion: vrai1.uid }));
    expect([vrai0, faux0, vrai1, faux1].map((q) => pion(s, q.uid)!.pv)).toEqual([5, 3, 3, 5]);
    expect(pion(s, p.uid)!.pv).toBe(2);
    expect(s.resultat).toBeNull();

    // Les deux vrais Empereurs tombent en même temps : partie nulle.
    const f = positionVide('jeu');
    const emp = empereurs(f);
    emp.vrai0.pv = 2; emp.vrai1.pv = 2;
    f.joueurs[0].faveurs.hera = 3;
    let t = jouer(f, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(f, 0, 'hera-fleau-des-rois') });
    t = choisir(t, option(t, { pion: emp.vrai0.uid }));
    t = choisir(t, option(t, { pion: emp.vrai1.uid }));
    expect(t.resultat?.vainqueur).toBeNull();
    expect(t.phase).toBe('terminee');
  });


  it('hera-marionnettes-de-chair : tous vos pions, même immobiles, avancent de 3 cases ; un pion arrêté par un autre pion échange de place avec lui', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 2;
    e.joueurs[0].faveurs.renanda = 2;
    const libre = poser(e, TEMOIN, 0, 0, 1);
    const mur = poser(e, 'hera-mur', 0, 2, 1); // immobile, 2 cases de large
    const tour = poser(e, 'hera-tour', 0, 5, 0); // immobile
    const devant = poser(e, 'hera-guerrier', 0, 6, 2);
    const derriere = poser(e, 'hera-guerrier', 0, 6, 1);
    const obstacle = poser(e, TEMOIN, 1, 6, 4);
    const marcheur = poser(e, TEMOIN, 0, 7, 1);
    e.casesInfectees.push({ x: 7, y: 3 });
    const empereur = poser(e, 'empereur', 0, 4, 0, 'vrai');
    const adverse = poser(e, TEMOIN, 1, 1, 6);
    const r = jouerAvec(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, 'hera-marionnettes-de-chair') });
    const s = r.etat;
    expect(s.joueurs[0].faveurs).toMatchObject({ hera: 0, renanda: 0 });
    expect(s.decision).toBeNull();
    expect(pion(s, libre.uid)).toMatchObject({ x: 0, y: 4 });
    expect(pion(s, mur.uid)).toMatchObject({ x: 2, y: 4 }); // les pions bâtiments aussi
    expect(pion(s, tour.uid)).toMatchObject({ x: 5, y: 3 });
    // Depuis le 16/12/2026 : arrêté par le pion adverse, il échange de place avec lui puis continue (6,2 → 6,3, échange en
    // 6,4, puis 6,5) ; le pion de derrière fait de même avec ce pion adverse, qui recule deux fois.
    expect(pion(s, devant.uid)).toMatchObject({ x: 6, y: 5 });
    expect(pion(s, derriere.uid)).toMatchObject({ x: 6, y: 4 });
    expect(pion(s, marcheur.uid)).toMatchObject({ x: 7, y: 4, pv: 1 }); // a traversé une case infectée
    expect(pion(s, empereur.uid)).toMatchObject({ x: 4, y: 0 }); // un Empereur n'est pas un pion
    expect(pion(s, adverse.uid)).toMatchObject({ x: 1, y: 6 });
    expect(pion(s, obstacle.uid)).toMatchObject({ x: 6, y: 2 });
    expect(r.evenements.filter((ev) => ev.type === 'echange_position')).toHaveLength(2);
    // L'ancien effet a disparu : le lanceur ne joue pas les déplacements adverses.
    expect(s.marionnettes ?? null).toBeNull();
    expect(r.evenements.some((ev) => ev.type === 'controle')).toBe(false);
    // Ces déplacements ne sont pas ceux du tour : les pions peuvent encore se déplacer.
    expect(s.pionsDeplaces).toEqual([]);
    const t = jouer(s, { type: 'passer', joueur: 0 }, { type: 'deplacer', joueur: 0, pion: libre.uid, vers: { x: 0, y: 6 } });
    expect(pion(t, libre.uid)).toMatchObject({ x: 0, y: 6 });

    // Joué par le second joueur : ses pions avancent vers le camp d'en face.
    const e2 = positionVide('jeu');
    e2.joueurActif = 1;
    e2.joueurs[1].faveurs.hera = 2;
    e2.joueurs[1].faveurs.renanda = 2;
    const sien = poser(e2, TEMOIN, 1, 3, 6);
    const bord = poser(e2, TEMOIN, 1, 5, 2);
    const s2 = jouer(e2, { type: 'jouer_carte', joueur: 1, carte: donnerCarte(e2, 1, 'hera-marionnettes-de-chair') });
    expect(pion(s2, sien.uid)).toMatchObject({ x: 3, y: 3 });
    expect(pion(s2, bord.uid)).toMatchObject({ x: 5, y: 0 }); // arrêté par le bord du plateau

    // Pas d'échange avec un pion adverse Ancré ni avec un Empereur (ce n'est pas un pion) : le pion s'arrête devant.
    const e3 = positionVide('jeu');
    e3.joueurs[0].faveurs.hera = 2;
    e3.joueurs[0].faveurs.renanda = 2;
    const contreArbre = poser(e3, TEMOIN, 0, 3, 1);
    poser(e3, 'jeton-arbre-gardien', 1, 3, 3); // Ancré
    const contreEmpereur = poser(e3, TEMOIN, 0, 5, 1);
    poser(e3, 'empereur', 0, 5, 2, 'vrai');
    const s3 = jouer(e3, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e3, 0, 'hera-marionnettes-de-chair') });
    expect(pion(s3, contreArbre.uid)).toMatchObject({ x: 3, y: 2 });
    expect(pion(s3, contreEmpereur.uid)).toMatchObject({ x: 5, y: 1 });
  });

  it('hera-scriptorium-pestifere (Cité Rouge) : produit 1 / 2 / 3 faveurs Héra et autant de faveurs Khim Tay ; vos pions ont +1 ATK', () => {
    const e = positionVide('actifs');
    poserBatiment(e, 'hera-scriptorium-pestifere', 0, 2, 2);
    const avant = { ...e.joueurs[0].faveurs };
    const s = avancer(e, 'jeu', 0);
    expect(s.productionEnAttente).toEqual([]); // plus de choix de divinité : les deux à la fois
    expect(s.joueurs[0].faveurs.hera - avant.hera).toBe(2);
    expect(s.joueurs[0].faveurs.khim_tay - avant.khim_tay).toBe(2);
    expect(s.joueurs[0].faveurs.filitus - avant.filitus).toBe(0);

    // Aura : vos pions (jetons compris) ont +1 ATK ; ni vos Empereurs, ni les pions adverses.
    const e2 = positionVide('combat');
    const allie = poser(e2, TEMOIN, 0, 2, 2);
    const jeton = poser(e2, 'jeton-goule', 0, 4, 2);
    const empereur = poser(e2, 'empereur', 0, 3, 0, 'vrai');
    const adverse = poser(e2, TEMOIN, 1, 2, 5);
    const b = poserBatiment(e2, 'hera-scriptorium-pestifere', 0, 2);
    expect([pion(e2, allie.uid)!.atk, pion(e2, jeton.uid)!.atk, pion(e2, empereur.uid)!.atk, pion(e2, adverse.uid)!.atk]).toEqual([3, 5, 1, 2]);
    expect(pion(e2, allie.uid)!.pvMax).toBe(2);
    // Le bâtiment détruit : le bonus disparaît.
    e2.batiments = e2.batiments.filter((x) => x.uid !== b.uid);
    const s2 = jouer(e2, { type: 'passer', joueur: 0 });
    expect(pion(s2, allie.uid)!.atk).toBe(2);
  });

  it('hera-hospice-des-lepreux (Framansia) : produit 1 / 2 / 3 faveurs Héra et autant de faveurs Filitus ; actif, soigne un pion ou Empereur d\'autant de PV que vous avez de pions', () => {
    expect(gainProduction('hera-hospice-des-lepreux', 'hera')).toBe(3);
    const ep = positionVide('actifs');
    poserBatiment(ep, 'hera-hospice-des-lepreux', 0, 4, 3);
    const filitus = ep.joueurs[0].faveurs.filitus;
    const sp = avancer(ep, 'jeu', 0);
    expect(sp.productionEnAttente).toEqual([]);
    expect(sp.joueurs[0].faveurs.filitus - filitus).toBe(3);
    const e = positionVide('actifs');
    const b = poserBatiment(e, 'hera-hospice-des-lepreux', 0, 2);
    const empereur = poser(e, 'empereur', 0, 3, 0, 'vrai');
    empereur.pv = 1;
    const g = poser(e, 'hera-guerrier', 0, 2, 2);
    const humain = poser(e, TEMOIN, 0, 4, 2);
    const jeton = poser(e, 'jeton-goule', 0, 6, 1); // les jetons comptent comme des pions
    const adverse = poser(e, 'hera-guerrier', 1, 2, 5);
    poser(e, TEMOIN, 1, 5, 5);
    const empereurAdverse = poser(e, 'empereur', 1, 3, 7, 'vrai');
    let s = jouer(e, { type: 'activer', joueur: 0, source: b.uid });
    expect(pionsProposes(s).sort()).toEqual([empereur, g, humain, jeton].map((p) => p.uid).sort()); // plus seulement les Corrompus
    expect(pionsProposes(s)).not.toContain(adverse.uid);
    expect(pionsProposes(s)).not.toContain(empereurAdverse.uid);
    s = choisir(s, option(s, { pion: empereur.uid }));
    expect(pion(s, empereur.uid)!.pv).toBe(4); // 3 pions alliés (l'Empereur n'en est pas un) : 3 PV
    refuse(s, { type: 'activer', joueur: 0, source: b.uid });

    // Le soin ne dépasse pas le maximum.
    const e2 = positionVide('actifs');
    const b2 = poserBatiment(e2, 'hera-hospice-des-lepreux', 0, 2);
    const blesse = poser(e2, TEMOIN, 0, 4, 2);
    fixerStats(e2, blesse, { pv: 9 });
    blesse.pv = 1;
    for (const x of [0, 1, 2, 3, 5]) poser(e2, TEMOIN, 0, x, 1);
    s = jouer(e2, { type: 'activer', joueur: 0, source: b2.uid });
    s = choisir(s, option(s, { pion: blesse.uid }));
    expect(pion(s, blesse.uid)!.pv).toBe(7); // 6 pions : 6 PV
    const e3 = positionVide('actifs');
    const b3 = poserBatiment(e3, 'hera-hospice-des-lepreux', 0, 2);
    const a3 = poser(e3, 'hera-archer', 0, 4, 2);
    fixerStats(e3, a3, { pv: 3 });
    a3.pv = 2;
    poser(e3, TEMOIN, 0, 1, 1);
    s = jouer(e3, { type: 'activer', joueur: 0, source: b3.uid });
    s = choisir(s, option(s, { pion: a3.uid }));
    expect(pion(s, a3.uid)!.pv).toBe(3);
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

  it('hera-lisvall-ba-la-peste-vivante : vos jetons ont +X ATK (X = cases infectées) ; actif, retire toutes les cases infectées et gagne +1 ATK et +1 PV par case', () => {
    const e = positionVide('actifs');
    expect(coutCarte(e, 0, { uid: 'x', modele: 'hera-lisvall-ba-la-peste-vivante' }).faveurs).toEqual({ hera: 10 });
    e.casesInfectees.push({ x: 0, y: 3 }, { x: 1, y: 4 }, { x: 6, y: 5 });
    const l = poser(e, 'hera-lisvall-ba-la-peste-vivante', 0, 2, 1);
    expect([l.atk, l.pv]).toEqual([1, 6]);
    const jeton = poser(e, 'jeton-goule', 0, 4, 2);
    const autreJeton = poser(e, 'jeton-araignee', 0, 5, 2);
    const pionAllie = poser(e, TEMOIN, 0, 6, 2);
    const jetonAdverse = poser(e, 'jeton-goule', 1, 4, 6);
    const empereur = poser(e, 'empereur', 0, 3, 0, 'vrai');
    // X = 3 : tous vos jetons, et seulement eux.
    expect(pion(e, jeton.uid)!.atk).toBe(4 + 3);
    expect(pion(e, autreJeton.uid)!.atk).toBe(Number(pion(e, autreJeton.uid)!.base.atk) + 3);
    expect(pion(e, pionAllie.uid)!.atk).toBe(2);
    expect(pion(e, jetonAdverse.uid)!.atk).toBe(4);
    expect(pion(e, empereur.uid)!.atk).toBe(1);
    expect(pion(e, l.uid)!.atk).toBe(1);
    // X se relit en continu.
    e.casesInfectees.push({ x: 7, y: 6 });
    let s = jouer(e, { type: 'passer', joueur: 0 }); // le recalcul suit
    expect(pion(s, jeton.uid)!.atk).toBe(4 + 4);
    // Actif : les 4 cases infectées sont retirées, Lisvall'Ba gagne +4 ATK et +4 PV pour toujours ; les jetons perdent leur bonus.
    s = positionVide('actifs');
    s.casesInfectees.push({ x: 0, y: 3 }, { x: 1, y: 4 }, { x: 6, y: 5 }, { x: 7, y: 6 });
    const l2 = poser(s, 'hera-lisvall-ba-la-peste-vivante', 0, 2, 1);
    const j2 = poser(s, 'jeton-goule', 0, 4, 2);
    s = jouer(s, { type: 'activer', joueur: 0, source: l2.uid });
    expect(s.casesInfectees).toEqual([]);
    expect([pion(s, l2.uid)!.atk, pion(s, l2.uid)!.pv, pion(s, l2.uid)!.pvMax]).toEqual([5, 10, 10]);
    expect(pion(s, j2.uid)!.atk).toBe(4);
    // Une nouvelle infection redonne +1 aux jetons, le gain de Lisvall'Ba reste.
    s.casesInfectees.push({ x: 4, y: 4 });
    s = jouer(s, { type: 'passer', joueur: 0 });
    expect(pion(s, j2.uid)!.atk).toBe(5);
    expect(pion(s, l2.uid)!.atk).toBe(5);
    // Aucune case infectée : il gagne 0.
    const e3 = positionVide('actifs');
    const l3 = poser(e3, 'hera-lisvall-ba-la-peste-vivante', 0, 2, 1);
    const s3 = jouer(e3, { type: 'activer', joueur: 0, source: l3.uid });
    expect([pion(s3, l3.uid)!.atk, pion(s3, l3.uid)!.pv]).toEqual([1, 6]);
  });

  it('hera-rosariel-mere-des-goules (Za\'Lelelele) : vos pions Zal\'Dry ont +2 déplacement ; actif, invoque 2 jetons Zal\'Dry', () => {
    const e = positionVide('actifs');
    const r = poser(e, 'hera-rosariel-mere-des-goules', 0, 3, 2);
    expect([r.atk, r.pv, r.deplacement.cases, r.portee.cases]).toEqual([1, 7, 1, 4]);
    expect(pion(e, r.uid)!.deplacement.cases).toBe(1); // Naä Dry : pas de bonus pour elle
    const jeton = poser(e, 'jeton-goule', 0, 1, 2);
    const jetonAdverse = poser(e, 'jeton-goule', 1, 1, 5);
    expect([pion(e, jeton.uid)!.atk, pion(e, jeton.uid)!.pv, pion(e, jeton.uid)!.deplacement.cases]).toEqual([4, 3, 4]);
    expect(pion(e, jetonAdverse.uid)!.deplacement.cases).toBe(2);
    let s = jouer(e, { type: 'activer', joueur: 0, source: r.uid });
    expect(casesProposees(s).every((c) => c.y <= 1)).toBe(true);
    s = choisir(s, option(s, { case: { x: 0, y: 0 } }));
    s = choisir(s, option(s, { case: { x: 7, y: 1 } }));
    expect(s.decision).toBeNull();
    for (const c of [{ x: 0, y: 0 }, { x: 7, y: 1 }]) {
      expect(pionEn(s, c.x, c.y)).toMatchObject({ modele: 'jeton-goule', proprietaire: 0, atk: 4, pv: 3 });
      expect(pionEn(s, c.x, c.y)!.deplacement.cases).toBe(4);
    }
    // Za'Lelelele morte : les jetons reviennent à 2 H V.
    pion(s, r.uid)!.pv = 0;
    s = jouer(s, { type: 'passer', joueur: 0 });
    expect(pion(s, r.uid)).toBeUndefined();
    expect(pion(s, jeton.uid)!.deplacement.cases).toBe(2);
  });


  it('hera-la-bete-de-la-lande (Ymrid - Roi de l\'ancien Empire Huvry\'Or) : Rapide, Vol, Bouclier', () => {
    const e = positionVide('combat');
    const y = poser(e, 'hera-la-bete-de-la-lande', 0, 3, 2);
    expect([y.atk, y.pv, y.deplacement.cases]).toEqual([4, 3, 4]);
    expect([...y.motsCles].sort()).toEqual(['Bouclier', 'Rapide', 'Vol']);
    expect(coutCarte(e, 0, { uid: 'x', modele: 'hera-la-bete-de-la-lande' }).faveurs).toEqual({ filitus: 1, hera: 1, renanda: 1 });
    const obstacle = poser(e, TEMOIN, 1, 3, 3);
    let s = jouer(e, { type: 'deplacer', joueur: 0, pion: y.uid, vers: { x: 3, y: 5 } }); // vole par-dessus le pion
    expect(pion(s, y.uid)).toMatchObject({ x: 3, y: 5, pv: 3 });
    expect(s.casesInfectees).toEqual([]);
    expect(s.pionsDeplaces).toEqual([]); // Rapide
    // Bouclier : la première attaque est annulée, sans Riposte ; la seconde le blesse.
    const agresseur = poser(s, TEMOIN, 1, 3, 6);
    fixerStats(s, agresseur, { pv: 6 });
    s.joueurActif = 1;
    s = jouer(s, { type: 'attaquer', joueur: 1, pion: agresseur.uid, cible: { pion: y.uid } });
    expect(pion(s, y.uid)!.pv).toBe(3);
    expect(pion(s, y.uid)!.motsCles).not.toContain('Bouclier');
    expect(pion(s, agresseur.uid)!.pv).toBe(6); // plus de Riposte
    for (const q of s.pions) q.attaques = 0;
    s = jouer(s, { type: 'attaquer', joueur: 1, pion: agresseur.uid, cible: { pion: y.uid } });
    expect(pion(s, y.uid)!.pv).toBe(1);
    expect(pion(s, obstacle.uid)!.pv).toBe(2);
  });

  it('hera-elu-d-hera (Umburz, la contagion) : actif, infecte une case du plateau ; utilisable deux fois par tour', () => {
    const e = positionVide('actifs');
    const u = poser(e, 'hera-elu-d-hera', 0, 3, 2);
    expect([u.atk, u.pv]).toEqual([5, 4]);
    e.casesInfectees.push({ x: 0, y: 2 });
    const occupant = poser(e, TEMOIN, 1, 4, 4);
    let s = jouer(e, { type: 'activer', joueur: 0, source: u.uid });
    const cases = casesProposees(s);
    expect(cases).toHaveLength(62); // tout le plateau, zones de déploiement comprises, moins la case déjà infectée et celle de l'occupant
    expect(cases).not.toContainEqual({ x: 4, y: 4 }); // pas sous un pion (16/12/2026)
    s = choisir(s, option(s, { case: { x: 4, y: 3 } })); // à n'importe quelle distance
    expect(s.casesInfectees).toEqual([{ x: 0, y: 2 }, { x: 4, y: 3 }]);
    expect(pion(s, occupant.uid)!.pv).toBe(2);
    // Une fois supplémentaire dans le même tour, pas davantage.
    s = jouer(s, { type: 'activer', joueur: 0, source: u.uid });
    s = choisir(s, option(s, { case: { x: 7, y: 5 } }));
    expect(s.casesInfectees).toHaveLength(3);
    refuse(s, { type: 'activer', joueur: 0, source: u.uid });
    // Au tour suivant, il en retrouve deux.
    s = avancer(s, 'actifs', 0);
    s = jouer(s, { type: 'activer', joueur: 0, source: u.uid });
    s = choisir(s, option(s, { case: { x: 1, y: 3 } }));
    s = jouer(s, { type: 'activer', joueur: 0, source: u.uid });
    s = choisir(s, option(s, { case: { x: 2, y: 3 } }));
    expect(s.casesInfectees).toHaveLength(5);
    refuse(s, { type: 'activer', joueur: 0, source: u.uid });

    // Avec « un seul actif de pion par tour » : ses deux utilisations passent, celle d'un autre pion est refusée.
    const e2 = positionVide('actifs', { actifsPionsParTour: 1 });
    const u2 = poser(e2, 'hera-elu-d-hera', 0, 3, 2);
    const autre = poser(e2, 'hera-augure-des-charognes', 0, 5, 2);
    let s2 = jouer(e2, { type: 'activer', joueur: 0, source: u2.uid });
    s2 = choisir(s2, option(s2, { case: { x: 1, y: 3 } }));
    s2 = jouer(s2, { type: 'activer', joueur: 0, source: u2.uid });
    s2 = choisir(s2, option(s2, { case: { x: 2, y: 3 } }));
    expect(s2.casesInfectees).toHaveLength(2);
    refuse(s2, { type: 'activer', joueur: 0, source: autre.uid });
  });

  it('khim-tay-za-lelelele (Rosariel, l\'enfant maudit) : actif, 3 dégâts à un pion ou Empereur aléatoire, les vôtres compris, sauf elle', () => {
    // Carte du deck Héra (son id date de son ancien deck) : elle se paie en faveurs Héra.
    const e0 = positionVide('jeu');
    e0.joueurs[0].faveurs = { khim_tay: 0, hera: 4, filitus: 0, renanda: 0 };
    const uid = donnerCarte(e0, 0, 'khim-tay-za-lelelele');
    const pose = jouer(e0, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 3, y: 1 } });
    expect(pose.joueurs[0].faveurs.hera).toBe(0);
    const r0 = pose.pions.find((p) => p.carte?.uid === uid)!;
    expect([r0.atk, r0.pv, r0.deplacement.cases, r0.portee.cases]).toEqual([5, 2, 1, 4]);

    const touches = new Set<string>();
    for (let hasard = 1; hasard <= 40; hasard++) {
      const e = positionVide('actifs');
      e.hasard = hasard * 7919;
      const r = poser(e, 'khim-tay-za-lelelele', 0, 3, 2);
      const candidats = {
        empereurAllie: poser(e, 'empereur', 0, 3, 0, 'vrai'), empereurAdverse: poser(e, 'empereur', 1, 3, 7, 'vrai'),
        pionAllie: poser(e, TEMOIN, 0, 1, 1), pionCamoufle: poser(e, TEMOIN, 1, 6, 6),
      };
      for (const p of [candidats.pionAllie, candidats.pionCamoufle]) fixerStats(e, p, { pv: 5 });
      candidats.pionCamoufle.base.motsCles.push('Camouflage');
      const s = jouer(e, { type: 'activer', joueur: 0, source: r.uid });
      expect(s.decision).toBeNull(); // aucune cible à choisir
      const blesses = Object.entries(candidats).filter(([, p]) => pion(s, p.uid)!.pv !== 5);
      expect(blesses).toHaveLength(1); // une seule victime
      expect(pion(s, blesses[0][1].uid)!.pv).toBe(2);
      expect(pion(s, r.uid)!.pv).toBe(2); // jamais elle-même
      touches.add(blesses[0][0]);
      refuse(s, { type: 'activer', joueur: 0, source: r.uid }); // un actif par tour
    }
    // Tout le monde peut être tiré : vos pions et vos Empereurs, et même un pion Camouflé (un tirage n'est pas un ciblage).
    expect([...touches].sort()).toEqual(['empereurAdverse', 'empereurAllie', 'pionAllie', 'pionCamoufle']);

    // Seule sur le plateau : aucune victime possible, l'actif est refusé.
    const e2 = positionVide('actifs');
    const seule = poser(e2, 'khim-tay-za-lelelele', 0, 3, 2);
    refuse(e2, { type: 'activer', joueur: 0, source: seule.uid });
  });

  it('hera-grande-peste : 8 dégâts à tous les pions, pas aux Empereurs (16/12/2026)', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 7;
    const emp = empereurs(e);
    const allie = poser(e, 'hera-guerrier', 0, 2, 2);
    const adverse = poser(e, TEMOIN, 1, 2, 5);
    fixerStats(e, allie, { pv: 9 });
    fixerStats(e, adverse, { pv: 10 });
    const fragile = poser(e, TEMOIN, 1, 5, 5);
    const pvEmpereurs = Object.values(emp).map((q) => q.pv);
    const s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, 'hera-grande-peste') });
    expect(s.joueurs[0].faveurs.hera).toBe(0);
    expect(Object.values(emp).map((q) => pion(s, q.uid)!.pv)).toEqual(pvEmpereurs);
    expect(pion(s, allie.uid)!.pv).toBe(1); // Corrompus compris
    expect(pion(s, adverse.uid)!.pv).toBe(2);
    expect(pion(s, fragile.uid)).toBeUndefined();
    expect(s.resultat).toBeNull();
  });

  it('hera-usurpation : copie d\'un de vos Empereurs sur votre zone de déploiement, puis choix secret du vrai', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 5;
    const { vrai0, faux0, vrai1 } = empereurs(e);
    faux0.pv = 3; // la copie reprend l'état actuel de l'Empereur copié
    e.empereurRevele = [true, false]; // l'adversaire connaissait le vrai (Vérité)
    expect(vuePour(e, 1).pions.find((p) => p.uid === vrai0.uid)!.empereur).toBe('vrai');
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, 'hera-usurpation') });
    expect(s.joueurs[0].faveurs.hera).toBe(0);
    // 1. L'Empereur à copier : un des vôtres seulement.
    expect(pionsProposes(s).sort()).toEqual([vrai0.uid, faux0.uid].sort());
    expect(pionsProposes(s)).not.toContain(vrai1.uid);
    s = choisir(s, option(s, { pion: faux0.uid }));
    // 2. La case : une case libre de votre zone de déploiement.
    const cases = casesProposees(s);
    expect(cases.every((c) => c.y <= 1)).toBe(true);
    expect(cases).not.toContainEqual({ x: 3, y: 0 });
    expect(cases).not.toContainEqual({ x: 4, y: 0 });
    s = choisir(s, option(s, { case: { x: 6, y: 1 } }));
    // 3. Le vrai, parmi les trois, en secret : l'adversaire ne voit ni la question ni la réponse.
    expect(s.decision).toMatchObject({ joueur: 0, secret: true });
    expect(casesProposees(s)).toEqual([{ x: 3, y: 0 }, { x: 4, y: 0 }, { x: 6, y: 1 }]);
    expect(vuePour(s, 1).decision).toBeNull();
    expect(pionEn(s, 6, 1)).toBeUndefined(); // la copie n'arrive qu'avec la réponse
    const r = jouerAvec(s, { type: 'choisir', joueur: 0, option: option(s, { case: { x: 6, y: 1 } }) });
    s = r.etat;
    const copie = pionEn(s, 6, 1)!;
    expect(copie).toMatchObject({ modele: faux0.modele, proprietaire: 0, atk: 1, pv: 3, carte: null });
    // La copie devient le vrai Empereur ; les deux autres sont des Faux-Empereurs.
    expect(copie.empereur).toBe('vrai');
    expect(pion(s, vrai0.uid)!.empereur).toBe('faux');
    expect(pion(s, faux0.uid)!.empereur).toBe('faux');
    expect(s.pions.filter((p) => p.proprietaire === 0 && p.empereur === 'vrai')).toHaveLength(1);
    // L'adversaire ne sait plus lequel est le vrai, même après Vérité ; le lanceur, si.
    expect(s.empereurRevele?.[0]).toBe(false);
    for (const p of vuePour(s, 1).pions.filter((q) => q.proprietaire === 0)) expect(p.empereur).toBe('inconnu');
    expect(vuePour(s, 0).pions.find((p) => p.uid === copie.uid)!.empereur).toBe('vrai');
    expect(r.evenements.find((ev) => ev.type === 'choix' && ev.secret)).toBeDefined();
    expect(evenementsPour(r.evenements, 1).find((ev) => ev.type === 'choix' && ev.secret)).toMatchObject({ option: null });
    // Éliminer l'ancien vrai Empereur ne fait plus gagner.
    pion(s, vrai0.uid)!.pv = 0;
    s = jouer(s, { type: 'passer', joueur: 0 });
    expect(s.resultat).toBeNull();

    // Garder le même vrai : rien ne change pour lui.
    const e2 = positionVide('jeu');
    e2.joueurs[0].faveurs.hera = 5;
    const em2 = empereurs(e2);
    let s2 = jouer(e2, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e2, 0, 'hera-usurpation') });
    s2 = choisir(s2, option(s2, { pion: em2.vrai0.uid }));
    s2 = choisir(s2, option(s2, { case: { x: 0, y: 0 } }));
    s2 = choisir(s2, option(s2, { case: { x: 3, y: 0 } }));
    expect(pion(s2, em2.vrai0.uid)!.empereur).toBe('vrai');
    expect(pionEn(s2, 0, 0)).toMatchObject({ empereur: 'faux', pv: 5 });

    // Zone de déploiement pleine : la carte est refusée.
    const e3 = positionVide('jeu');
    e3.joueurs[0].faveurs.hera = 5;
    empereurs(e3);
    for (let x = 0; x < 8; x++) for (let y = 0; y < 2; y++) if (!pionEn(e3, x, y)) poser(e3, TEMOIN, 0, x, y);
    refuse(e3, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e3, 0, 'hera-usurpation') });
  });

  it('hera-echange-des-ames : échange les PV actuels d\'un de vos Empereurs et d\'un Empereur adverse', () => {
    const e = positionVide('jeu');
    Object.assign(e.joueurs[0].faveurs, { hera: 4, khim_tay: 4, filitus: 4 }); // 4 faveurs de chaque depuis le 17/12/2026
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
    Object.assign(e2.joueurs[0].faveurs, { hera: 4, khim_tay: 4, filitus: 4 });
    const m = poser(e2, 'empereur', 0, 3, 0, 'vrai');
    const a = poser(e2, 'empereur', 1, 3, 7, 'vrai');
    fixerStats(e2, a, { pv: 8 });
    s = jouer(e2, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e2, 0, 'hera-echange-des-ames') });
    expect([pion(s, m.uid)!.pv, pion(s, m.uid)!.pvMax]).toEqual([8, 8]);
    expect(pion(s, a.uid)!.pv).toBe(5);
    s = jouer(s, { type: 'passer', joueur: 0 });
    expect(pion(s, m.uid)!.pv).toBe(8); // le recalcul ne les retire pas

    // Aucun Empereur adverse ciblable (Camouflage) : le sort est refusé avant d'être payé (audit du 16/12/2026).
    const e3 = positionVide('jeu');
    Object.assign(e3.joueurs[0].faveurs, { hera: 4, khim_tay: 4, filitus: 4 });
    for (const p of e3.pions.filter((q) => q.empereur && q.proprietaire === 1)) p.base.motsCles = [...p.base.motsCles, 'Camouflage'];
    const c3 = donnerCarte(e3, 0, 'hera-echange-des-ames');
    expect(() => jouer(e3, { type: 'jouer_carte', joueur: 0, carte: c3 })).toThrow(/Aucune cible/);
  });

  it('hera-cathedrale-d-hera (Lune rouge) : produit des faveurs Héra ; vos pions ont +1 ATK, +1 PV et +1 déplacement', () => {
    expect(gainProduction('hera-cathedrale-d-hera', 'hera')).toBe(3);
    const e = positionVide('combat');
    const g = poser(e, 'hera-guerrier', 0, 2, 2);
    const gBase = [g.atk, g.pvMax, g.deplacement.cases];
    const humain = poser(e, TEMOIN, 0, 4, 2);
    const empereur = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const adverse = poser(e, 'hera-guerrier', 1, 2, 5);
    const adverseBase = [adverse.atk, adverse.pv];
    poserBatiment(e, 'hera-cathedrale-d-hera', 0, 3);
    const p = pion(e, g.uid)!;
    expect([p.atk, p.pvMax, p.deplacement.cases]).toEqual([gBase[0]! + 1, gBase[1]! + 1, gBase[2]! + 1]);
    // Plus seulement les Corrompus : tous vos pions.
    expect([pion(e, humain.uid)!.atk, pion(e, humain.uid)!.pvMax, pion(e, humain.uid)!.deplacement.cases]).toEqual([3, 3, 3]);
    expect(pion(e, empereur.uid)!.atk).toBe(1); // pas les Empereurs
    expect([pion(e, adverse.uid)!.atk, pion(e, adverse.uid)!.pv]).toEqual(adverseBase);
    // Le témoin (2 V) se déplace de 3 cases au lieu de 2.
    const e2 = positionVide('combat');
    const t2 = poser(e2, TEMOIN, 0, 2, 1);
    poserBatiment(e2, 'hera-cathedrale-d-hera', 0, 3);
    expect(jouer(e2, { type: 'deplacer', joueur: 0, pion: t2.uid, vers: { x: 2, y: 4 } }).pions.find((q) => q.uid === t2.uid)).toMatchObject({ x: 2, y: 4 });
  });

});
