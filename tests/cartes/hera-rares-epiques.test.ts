// Un test par carte rare ou épique du deck Héra : chaque effet (texte de la carte, traduit dans data/effets/hera.json,
// avec l'interprétation retenue dans le champ « question ») produit bien dans le moteur ce que la carte annonce.

import { describe, expect, it } from 'vitest';
import { appliquer, coutCarte, decksAutorises } from '../../src/moteur/partie.ts';
import { pionEn } from '../../src/moteur/geometrie.ts';
import { vuePour } from '../../src/moteur/vue.ts';
import { ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Case, Etat, IdJoueur, OptionDecision, Phase } from '../../src/moteur/types.ts';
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

/** Les quatre Empereurs aux places habituelles (joueur 0 en rangée 0, joueur 1 en rangée 7). */
function empereurs(e: Etat) {
  return {
    vrai0: poser(e, 'empereur', 0, 3, 0, 'vrai'), faux0: poser(e, 'empereur', 0, 4, 0, 'faux'),
    vrai1: poser(e, 'empereur', 1, 3, 7, 'vrai'), faux1: poser(e, 'empereur', 1, 4, 7, 'faux'),
  };
}

// ---------------------------------------------------------------- rares

describe('Cartes rares du deck Héra', () => {
  it('hera-porteur-d-hepo (Porteur d\'hépo) : Vol ; les cases par lesquelles il passe deviennent infectées (hors zones de déploiement)', () => {
    const e = positionVide('combat');
    const p = poser(e, 'hera-porteur-d-hepo', 0, 2, 1);
    expect([p.atk, p.pv, p.deplacement.cases]).toEqual([1, 3, 4]);
    expect(p.motsCles).toContain('Vol');
    expect(coutCarte(e, 0, { uid: 'x', modele: 'hera-porteur-d-hepo' }).faveurs).toEqual({ hera: 6 });
    const obstacle = poser(e, 'universelles-mercenaire', 1, 4, 3);
    let s = jouer(e, { type: 'deplacer', joueur: 0, pion: p.uid, vers: { x: 5, y: 4 } }); // diagonale de 3 cases, par-dessus un pion (Vol)
    expect(s.casesInfectees).toEqual([{ x: 3, y: 2 }, { x: 4, y: 3 }, { x: 5, y: 4 }]);
    expect(pion(s, p.uid)!.pv).toBe(3); // Corrompu : pas de perte de PV
    expect(pion(s, obstacle.uid)!.pv).toBe(2); // l'infection d'une case n'affecte pas le pion qui y est déjà
    nouveauTour(s);
    s = jouer(s, { type: 'deplacer', joueur: 0, pion: p.uid, vers: { x: 5, y: 7 } }); // finit dans la zone adverse
    expect(s.casesInfectees).toContainEqual({ x: 5, y: 5 });
    expect(s.casesInfectees).not.toContainEqual({ x: 5, y: 6 });
    expect(s.casesInfectees).not.toContainEqual({ x: 5, y: 7 });
    expect(s.casesInfectees).not.toContainEqual({ x: 2, y: 1 }); // case de départ
  });

  it('hera-molosse-pestilent (Bête d\'Hépo) : Rapide, Vol ; actif, peut se déplacer de nouveau', () => {
    const e = positionVide('jeu', { tourLibre: true });
    e.piocheFaite = true;
    const bete = poser(e, 'hera-molosse-pestilent', 0, 3, 1);
    expect([bete.atk, bete.pv, bete.deplacement.cases]).toEqual([2, 4, 3]);
    expect(bete.motsCles).toEqual(expect.arrayContaining(['Rapide', 'Vol']));
    poser(e, 'universelles-mercenaire', 0, 3, 2);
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


  it('hera-enfant-de-la-fange (Le fléau - Maladie vivante) : à son arrivée, ATK et PV égaux au nombre de cases infectées, sans plafond', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 5;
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
    e2.joueurs[0].faveurs.hera = 5;
    for (let x = 0; x < 8; x++) e2.casesInfectees.push({ x, y: 3 }, { x, y: 4 });
    const uid2 = donnerCarte(e2, 0, 'hera-enfant-de-la-fange');
    const s2 = jouer(e2, { type: 'jouer_carte', joueur: 0, carte: uid2, case: { x: 2, y: 1 } });
    const fleau2 = s2.pions.find((p) => p.carte?.uid === uid2)!;
    expect([fleau2.atk, fleau2.pv]).toEqual([16, 16]);

    // Aucune case infectée : 0 PV, il meurt aussitôt.
    const e3 = positionVide('jeu');
    e3.joueurs[0].faveurs.hera = 5;
    const uid3 = donnerCarte(e3, 0, 'hera-enfant-de-la-fange');
    const s3 = jouer(e3, { type: 'jouer_carte', joueur: 0, carte: uid3, case: { x: 2, y: 1 } });
    expect(s3.pions.find((p) => p.carte?.uid === uid3)).toBeUndefined();
    expect(s3.joueurs[0].cimetiere.map((c) => c.uid)).toContain(uid3);
  });

  it('hera-flagellant (Amélia Rasdera) : actif, 3 dégâts à l\'un de vos Empereurs pour gagner +3 ATK et +3 PV', () => {
    const e = positionVide('actifs');
    const f = poser(e, 'hera-flagellant', 0, 2, 2);
    expect([f.atk, f.pv, f.deplacement.cases, f.portee.cases]).toEqual([1, 1, 2, 3]);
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

  it('hera-traqueur-de-la-meute : Double attaque ; chaque attaque repousse la cible d\'une case et le fait avancer d\'une case', () => {
    const e = positionVide('combat');
    const t = poser(e, 'hera-traqueur-de-la-meute', 0, 3, 3);
    expect([t.atk, t.pv]).toEqual([2, 2]);
    expect(t.motsCles).toContain('Double attaque');
    const a = poser(e, 'universelles-mercenaire', 1, 3, 4);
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
    const b = poser(e2, 'universelles-mercenaire', 1, 4, 3);
    fixerStats(e2, b, { pv: 5 });
    s = jouer(e2, { type: 'attaquer', joueur: 0, pion: t2.uid, cible: { pion: b.uid } });
    expect(pion(s, b.uid)).toMatchObject({ x: 5, y: 3, pv: 3 });
    expect(pion(s, t2.uid)).toMatchObject({ x: 4, y: 3 });

    // Cible bloquée par un pion : elle ne bouge pas, et le Traqueur non plus (la case devant lui reste occupée).
    const e3 = positionVide('combat');
    const t3 = poser(e3, 'hera-traqueur-de-la-meute', 0, 3, 3);
    const c = poser(e3, 'universelles-mercenaire', 1, 3, 4);
    fixerStats(e3, c, { pv: 5 });
    poser(e3, 'universelles-mercenaire', 1, 3, 5);
    s = jouer(e3, { type: 'attaquer', joueur: 0, pion: t3.uid, cible: { pion: c.uid } });
    expect(pion(s, c.uid)).toMatchObject({ x: 3, y: 4, pv: 3 });
    expect(pion(s, t3.uid)).toMatchObject({ x: 3, y: 3 });

    // Cible Ancrée : même chose.
    const e4 = positionVide('combat');
    const t4 = poser(e4, 'hera-traqueur-de-la-meute', 0, 3, 3);
    const ancre = poser(e4, 'universelles-mercenaire', 1, 3, 4);
    fixerStats(e4, ancre, { pv: 5 });
    ancre.base.motsCles.push('Ancré');
    s = jouer(e4, { type: 'attaquer', joueur: 0, pion: t4.uid, cible: { pion: ancre.uid } });
    expect(pion(s, ancre.uid)).toMatchObject({ x: 3, y: 4, pv: 3 });
    expect(pion(s, t4.uid)).toMatchObject({ x: 3, y: 3 });

    // Cible éliminée : le Traqueur avance sur la case qu'elle occupait.
    const e5 = positionVide('combat');
    const t5 = poser(e5, 'hera-traqueur-de-la-meute', 0, 3, 3);
    const fragile = poser(e5, 'universelles-mercenaire', 1, 3, 4);
    s = jouer(e5, { type: 'attaquer', joueur: 0, pion: t5.uid, cible: { pion: fragile.uid } });
    expect(pion(s, fragile.uid)).toBeUndefined();
    expect(pion(s, t5.uid)).toMatchObject({ x: 3, y: 4 });
  });

  it('hera-augure-des-charognes (Ba\'Hal, lieutenant Zal\'Dry) : actif, invoque un jeton Zal\'Dry dans votre zone de déploiement', () => {
    const e = positionVide('actifs');
    const b = poser(e, 'hera-augure-des-charognes', 0, 3, 3);
    expect([b.atk, b.pv, b.deplacement.cases, b.portee.cases]).toEqual([1, 3, 1, 3]);
    poser(e, 'universelles-mercenaire', 0, 0, 0);
    let s = jouer(e, { type: 'activer', joueur: 0, source: b.uid });
    const cases = casesProposees(s);
    expect(cases).toHaveLength(15); // les cases libres de la zone de déploiement
    expect(cases.every((c) => c.y <= 1)).toBe(true);
    s = choisir(s, option(s, { case: { x: 4, y: 0 } }));
    expect(pionEn(s, 4, 0)).toMatchObject({ modele: 'jeton-goule', proprietaire: 0, atk: 2, pv: 1 });
    expect(s.joueurs[0].main).toHaveLength(e.joueurs[0].main.length); // un jeton n'est pas une carte
    refuse(s, { type: 'activer', joueur: 0, source: b.uid }); // un actif par tour

    // Zone de déploiement pleine : l'actif est refusé.
    const e2 = positionVide('actifs');
    const b2 = poser(e2, 'hera-augure-des-charognes', 0, 3, 3);
    for (let x = 0; x < 8; x++) for (let y = 0; y < 2; y++) poser(e2, 'universelles-mercenaire', 0, x, y);
    refuse(e2, { type: 'activer', joueur: 0, source: b2.uid });

    // L'ancien passif a disparu : un pion qui meurt sur une case infectée ne fait plus piocher.
    const e3 = positionVide('combat');
    poser(e3, 'hera-augure-des-charognes', 0, 0, 3);
    e3.casesInfectees.push({ x: 3, y: 4 });
    const victime = poser(e3, 'universelles-mercenaire', 1, 3, 4);
    const tueur = poser(e3, 'universelles-mercenaire', 0, 3, 3);
    s = jouer(e3, { type: 'attaquer', joueur: 0, pion: tueur.uid, cible: { pion: victime.uid } });
    expect(pion(s, victime.uid)).toBeUndefined();
    expect(s.decision).toBeNull();
    expect(s.joueurs[0].main).toHaveLength(e3.joueurs[0].main.length);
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
    const a1 = poser(s, 'universelles-mercenaire', 1, 4, 1);
    const a2 = poser(s, 'universelles-mercenaire', 1, 5, 0);
    const a3 = poser(s, 'universelles-mercenaire', 1, 3, 1);
    s.phase = 'combat';
    s.joueurActif = 1;
    const main = s.joueurs[0].main.length;
    const dessus = s.decks.renanda[0];
    s = jouer(s, { type: 'attaquer', joueur: 1, pion: a1.uid, cible: { pion: faux0.uid } });
    expect(pion(s, faux0.uid)!.pv).toBe(3);
    expect(s.decision?.joueur).toBe(0);
    s = choisir(s, option(s, { deck: 'renanda' }));
    expect(s.joueurs[0].main).toHaveLength(main + 1);
    expect(s.joueurs[0].main.at(-1)).toEqual(dessus);
    // Chaque blessure fait piocher : le passif est permanent et n'a pas de limite par tour.
    s = jouer(s, { type: 'attaquer', joueur: 1, pion: a2.uid, cible: { pion: faux0.uid } });
    expect(s.decision?.joueur).toBe(0);
    s = choisir(s, option(s, { deck: 'hera' }));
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
    const b1 = poser(s2, 'universelles-mercenaire', 1, 3, 1);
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


  it('hera-marionnettes-de-chair : tous vos pions, même immobiles, avancent de 3 cases et s\'arrêtent au premier obstacle', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 2;
    e.joueurs[0].faveurs.renanda = 2;
    const libre = poser(e, 'universelles-mercenaire', 0, 0, 1);
    const mur = poser(e, 'hera-mur', 0, 2, 1); // immobile, 2 cases de large
    const tour = poser(e, 'hera-tour', 0, 5, 0); // immobile
    const devant = poser(e, 'hera-guerrier', 0, 6, 2);
    const derriere = poser(e, 'hera-guerrier', 0, 6, 1);
    const obstacle = poser(e, 'universelles-mercenaire', 1, 6, 4);
    const marcheur = poser(e, 'universelles-mercenaire', 0, 7, 1);
    e.casesInfectees.push({ x: 7, y: 3 });
    const empereur = poser(e, 'empereur', 0, 4, 0, 'vrai');
    const adverse = poser(e, 'universelles-mercenaire', 1, 1, 6);
    const r = jouerAvec(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, 'hera-marionnettes-de-chair') });
    const s = r.etat;
    expect(s.joueurs[0].faveurs).toMatchObject({ hera: 0, renanda: 0 });
    expect(s.decision).toBeNull();
    expect(pion(s, libre.uid)).toMatchObject({ x: 0, y: 4 });
    expect(pion(s, mur.uid)).toMatchObject({ x: 2, y: 4 }); // les pions bâtiments aussi
    expect(pion(s, tour.uid)).toMatchObject({ x: 5, y: 3 });
    expect(pion(s, devant.uid)).toMatchObject({ x: 6, y: 3 }); // arrêté par le pion adverse
    expect(pion(s, derriere.uid)).toMatchObject({ x: 6, y: 2 }); // arrêté par son allié
    expect(pion(s, marcheur.uid)).toMatchObject({ x: 7, y: 4, pv: 1 }); // a traversé une case infectée
    expect(pion(s, empereur.uid)).toMatchObject({ x: 4, y: 0 }); // un Empereur n'est pas un pion
    expect(pion(s, adverse.uid)).toMatchObject({ x: 1, y: 6 });
    expect(pion(s, obstacle.uid)).toMatchObject({ x: 6, y: 4 });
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
    const sien = poser(e2, 'universelles-mercenaire', 1, 3, 6);
    const bord = poser(e2, 'universelles-mercenaire', 1, 5, 2);
    const s2 = jouer(e2, { type: 'jouer_carte', joueur: 1, carte: donnerCarte(e2, 1, 'hera-marionnettes-de-chair') });
    expect(pion(s2, sien.uid)).toMatchObject({ x: 3, y: 3 });
    expect(pion(s2, bord.uid)).toMatchObject({ x: 5, y: 0 }); // arrêté par le bord du plateau
  });

  it('hera-puits-des-engeances (Portail de Morgul) : produit 1 / 2 / 3 $ ; actif, un Être du néant 4/3 avec Vol et Bouclier, dans sa colonne', () => {
    expect(gainProduction('hera-puits-des-engeances', 'dollars')).toBe(3);
    const e = positionVide('actifs');
    const b = poserBatiment(e, 'hera-puits-des-engeances', 0, 5);
    let s = jouer(e, { type: 'activer', joueur: 0, source: b.uid });
    expect(casesProposees(s).sort((p, q) => p.y - q.y)).toEqual([{ x: 5, y: 0 }, { x: 5, y: 1 }]);
    s = choisir(s, option(s, { case: { x: 5, y: 1 } }));
    const etre = pionEn(s, 5, 1)!;
    expect(etre).toMatchObject({ modele: 'jeton-engeance', proprietaire: 0, atk: 4, pv: 3 });
    expect(etre.motsCles).toEqual(expect.arrayContaining(['Vol', 'Bouclier']));
    refuse(s, { type: 'activer', joueur: 0, source: b.uid }); // un actif par tour
    // Bouclier : la première attaque reçue est annulée, la suivante porte.
    const a1 = poser(s, 'universelles-mercenaire', 1, 5, 2);
    const a2 = poser(s, 'universelles-mercenaire', 1, 4, 1);
    s.phase = 'combat';
    s.joueurActif = 1;
    s = jouer(s, { type: 'attaquer', joueur: 1, pion: a1.uid, cible: { pion: etre.uid } });
    expect(pion(s, etre.uid)!.pv).toBe(3);
    s = jouer(s, { type: 'attaquer', joueur: 1, pion: a2.uid, cible: { pion: etre.uid } });
    expect(pion(s, etre.uid)!.pv).toBe(1);

    // Les deux cases de la colonne sont occupées : l'actif est refusé.
    const e2 = positionVide('actifs');
    const b2 = poserBatiment(e2, 'hera-puits-des-engeances', 0, 5);
    poser(e2, 'universelles-mercenaire', 0, 5, 0);
    poser(e2, 'universelles-mercenaire', 0, 5, 1);
    refuse(e2, { type: 'activer', joueur: 0, source: b2.uid });
  });

  it('hera-ossuaire-d-hera (Portail de Rasdanar) : produit des faveurs Héra ; actif, 8 faveurs Héra pour invoquer gratuitement le premier pion d\'un deck aléatoire', () => {
    expect(gainProduction('hera-ossuaire-d-hera', 'hera')).toBe(3);
    const e = positionVide('actifs');
    const b = poserBatiment(e, 'hera-ossuaire-d-hera', 0, 2);
    e.decks = {
      khim_tay: [], filitus: [], renanda: [],
      hera: [{ uid: 'd-sort', modele: 'hera-saignee' }, { uid: 'd-fleau', modele: 'hera-enfant-de-la-fange' }, { uid: 'd-archer', modele: 'hera-archer' }],
    };
    e.casesInfectees.push({ x: 0, y: 3 }, { x: 1, y: 3 }, { x: 2, y: 4 });
    e.joueurs[0].faveurs.hera = 7;
    refuse(e, { type: 'activer', joueur: 0, source: b.uid }); // pas assez de faveurs
    e.joueurs[0].faveurs.hera = 8;
    let s = jouer(e, { type: 'activer', joueur: 0, source: b.uid });
    expect(s.joueurs[0].faveurs.hera).toBe(0);
    const cases = casesProposees(s);
    expect(cases).toHaveLength(16);
    expect(cases.every((c) => c.y <= 1)).toBe(true);
    s = choisir(s, option(s, { case: { x: 6, y: 1 } }));
    // Le premier pion du deck (pas le sort du dessus), posé sans payer son coût ; son effet « à l'arrivée » a lieu.
    expect(pionEn(s, 6, 1)).toMatchObject({ modele: 'hera-enfant-de-la-fange', proprietaire: 0, atk: 3, pv: 3, carte: { uid: 'd-fleau' } });
    expect(s.decks.hera.map((c) => c.uid)).toEqual(['d-sort', 'd-archer']);
    expect(s.joueurs[0].main).toHaveLength(e.joueurs[0].main.length);

    // Le deck est tiré au hasard parmi ceux où l'on peut piocher, et le pion annoncé est bien celui qui est posé.
    const decksVus = new Set<string>();
    const premiers = { khim_tay: 'khim-tay-guerrier', hera: 'hera-guerrier', filitus: 'filitus-guerrier', renanda: 'renanda-guerrier' } as const;
    for (let hasard = 1; hasard <= 16; hasard++) {
      const e2 = positionVide('actifs');
      e2.hasard = hasard * 7919;
      const b2 = poserBatiment(e2, 'hera-ossuaire-d-hera', 0, 2);
      e2.joueurs[0].faveurs.hera = 8;
      e2.decks = {
        khim_tay: [{ uid: 'k', modele: premiers.khim_tay }], hera: [{ uid: 'h', modele: premiers.hera }],
        filitus: [{ uid: 'f', modele: premiers.filitus }], renanda: [{ uid: 'r', modele: premiers.renanda }],
      };
      let s2 = jouer(e2, { type: 'activer', joueur: 0, source: b2.uid });
      const consigne = s2.decision!.consigne;
      s2 = choisir(s2, option(s2, { case: { x: 0, y: 0 } }));
      const pose = pionEn(s2, 0, 0)!;
      expect(consigne).toContain(pose.nom);
      const deck = (Object.keys(premiers) as (keyof typeof premiers)[]).find((d) => premiers[d] === pose.modele)!;
      expect(s2.decks[deck]).toEqual([]);
      decksVus.add(deck);
    }
    expect(decksVus.size).toBeGreaterThan(1);

    // Zone de déploiement pleine : l'actif est refusé, les faveurs ne sont pas dépensées.
    const e3 = positionVide('actifs');
    const b3 = poserBatiment(e3, 'hera-ossuaire-d-hera', 0, 2);
    e3.joueurs[0].faveurs.hera = 8;
    for (let x = 0; x < 8; x++) for (let y = 0; y < 2; y++) poser(e3, 'universelles-mercenaire', 0, x, y);
    refuse(e3, { type: 'activer', joueur: 0, source: b3.uid });
  });

  it('hera-scriptorium-pestifere (Cité Rouge) : produit des faveurs Héra ou Khim Tay ; actif, un pion aléatoire du cimetière revient en main et coûte 1 faveur de plus', () => {
    const e = positionVide('actifs');
    const b = poserBatiment(e, 'hera-scriptorium-pestifere', 0, 2, 2);
    let s = avancer(e, 'production', 0);
    expect(s.productionEnAttente[0]).toMatchObject({ batiment: b.uid, decks: ['hera', 'khim_tay'] });
    const avant = s.joueurs[0].faveurs.khim_tay;
    s = jouer(s, { type: 'choisir_production', joueur: 0, batiment: b.uid, deck: 'khim_tay' });
    expect(s.joueurs[0].faveurs.khim_tay).toBe(avant + 2);

    // Seul pion du cimetière (les sorts et les bâtiments ne comptent pas) : c'est lui qui revient.
    const e2 = positionVide('actifs');
    const b2 = poserBatiment(e2, 'hera-scriptorium-pestifere', 0, 2);
    e2.joueurs[0].cimetiere.push(
      { uid: 'cim-sort', modele: 'hera-saignee' }, { uid: 'cim-arpenteur', modele: 'hera-arpenteur-de-la-fange' },
      { uid: 'cim-batiment', modele: 'hera-cuves-de-sang' },
    );
    e2.joueurs[1].cimetiere.push({ uid: 'cim-adverse', modele: 'hera-guerrier' });
    s = jouer(e2, { type: 'activer', joueur: 0, source: b2.uid });
    expect(s.decision).toBeNull(); // pas de choix : le pion est tiré au hasard
    const carte = s.joueurs[0].main.find((c) => c.uid === 'cim-arpenteur')!;
    expect(carte).toBeDefined();
    expect(s.joueurs[0].cimetiere.map((c) => c.uid)).toEqual(['cim-sort', 'cim-batiment']);
    expect(s.joueurs[1].cimetiere.map((c) => c.uid)).toEqual(['cim-adverse']);
    expect(coutCarte(s, 0, carte).faveurs).toEqual({ hera: 4 }); // 3 + 1
    // Jouée au tour suivant : le surcoût est payé, puis disparaît.
    s = avancer(s, 'jeu', 0);
    s.joueurs[0].faveurs.hera = 3;
    refuse(s, { type: 'jouer_carte', joueur: 0, carte: carte.uid, case: { x: 2, y: 1 } });
    s.joueurs[0].faveurs.hera = 4;
    s = jouer(s, { type: 'jouer_carte', joueur: 0, carte: carte.uid, case: { x: 2, y: 1 } });
    expect(s.joueurs[0].faveurs.hera).toBe(0);
    expect(s.modificateurs.filter((m) => m.effet.genre === 'reduction')).toEqual([]);

    // Plusieurs pions au cimetière, de tous types : l'un d'eux, au hasard.
    const repris = new Set<string>();
    for (let hasard = 1; hasard <= 16; hasard++) {
      const e3 = positionVide('actifs');
      e3.hasard = hasard * 7919;
      const b3 = poserBatiment(e3, 'hera-scriptorium-pestifere', 0, 2);
      e3.joueurs[0].cimetiere.push(
        { uid: 'cim-guerrier', modele: 'hera-guerrier' }, { uid: 'cim-sort', modele: 'hera-saignee' },
        { uid: 'cim-humain', modele: 'universelles-mercenaire' }, { uid: 'cim-archer', modele: 'filitus-archer' },
      );
      const main = e3.joueurs[0].main.length;
      const s3 = jouer(e3, { type: 'activer', joueur: 0, source: b3.uid });
      expect(s3.joueurs[0].main).toHaveLength(main + 1);
      const c = s3.joueurs[0].main.at(-1)!;
      expect(c.uid).not.toBe('cim-sort');
      repris.add(c.uid);
      if (c.uid === 'cim-guerrier') expect(coutCarte(s3, 0, c)).toEqual({ dollars: 0, faveurs: { hera: 2 } }); // 1 + 1
    }
    expect(repris.size).toBeGreaterThan(1);
    expect(repris).toContain('cim-guerrier');

    // Aucun pion au cimetière : actif refusé.
    const e4 = positionVide('actifs');
    const b4 = poserBatiment(e4, 'hera-scriptorium-pestifere', 0, 2);
    e4.joueurs[0].cimetiere.push({ uid: 'cim-sort', modele: 'hera-saignee' });
    refuse(e4, { type: 'activer', joueur: 0, source: b4.uid });
  });

  it('hera-hospice-des-lepreux (Framansia) : produit des faveurs Héra ou Filitus ; actif, soigne un pion ou Empereur d\'autant de PV que vous avez de pions', () => {
    expect(gainProduction('hera-hospice-des-lepreux', 'hera')).toBe(3);
    const e = positionVide('actifs');
    const b = poserBatiment(e, 'hera-hospice-des-lepreux', 0, 2);
    const empereur = poser(e, 'empereur', 0, 3, 0, 'vrai');
    empereur.pv = 1;
    const g = poser(e, 'hera-guerrier', 0, 2, 2);
    const humain = poser(e, 'universelles-mercenaire', 0, 4, 2);
    const jeton = poser(e, 'jeton-goule', 0, 6, 1); // les jetons comptent comme des pions
    const adverse = poser(e, 'hera-guerrier', 1, 2, 5);
    poser(e, 'universelles-mercenaire', 1, 5, 5);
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
    const blesse = poser(e2, 'universelles-mercenaire', 0, 4, 2);
    fixerStats(e2, blesse, { pv: 9 });
    blesse.pv = 1;
    for (const x of [0, 1, 2, 3, 5]) poser(e2, 'universelles-mercenaire', 0, x, 1);
    s = jouer(e2, { type: 'activer', joueur: 0, source: b2.uid });
    s = choisir(s, option(s, { pion: blesse.uid }));
    expect(pion(s, blesse.uid)!.pv).toBe(7); // 6 pions : 6 PV
    const e3 = positionVide('actifs');
    const b3 = poserBatiment(e3, 'hera-hospice-des-lepreux', 0, 2);
    const a3 = poser(e3, 'hera-archer', 0, 4, 2);
    fixerStats(e3, a3, { pv: 3 });
    a3.pv = 2;
    poser(e3, 'universelles-mercenaire', 0, 1, 1);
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

  it('hera-rosariel-mere-des-goules (Za\'Lelelele) : vos jetons Zal\'Dry ont +1 ATK et +1 PV ; actif, invoque 2 jetons Zal\'Dry', () => {
    const e = positionVide('actifs');
    const r = poser(e, 'hera-rosariel-mere-des-goules', 0, 3, 2);
    expect([r.atk, r.pv, r.deplacement.cases, r.portee.cases]).toEqual([1, 7, 2, 1]);
    const jeton = poser(e, 'jeton-goule', 0, 1, 2);
    const jetonAdverse = poser(e, 'jeton-goule', 1, 1, 5);
    expect([pion(e, jeton.uid)!.atk, pion(e, jeton.uid)!.pv]).toEqual([3, 2]);
    expect([pion(e, jetonAdverse.uid)!.atk, pion(e, jetonAdverse.uid)!.pv]).toEqual([2, 1]);
    let s = jouer(e, { type: 'activer', joueur: 0, source: r.uid });
    expect(casesProposees(s).every((c) => c.y <= 1)).toBe(true);
    s = choisir(s, option(s, { case: { x: 0, y: 0 } }));
    s = choisir(s, option(s, { case: { x: 7, y: 1 } }));
    expect(s.decision).toBeNull();
    for (const c of [{ x: 0, y: 0 }, { x: 7, y: 1 }]) {
      expect(pionEn(s, c.x, c.y)).toMatchObject({ modele: 'jeton-goule', proprietaire: 0, atk: 3, pv: 2 });
    }
    // Za'Lelelele morte : les jetons reviennent à 2 / 1.
    pion(s, r.uid)!.pv = 0;
    s = jouer(s, { type: 'passer', joueur: 0 });
    expect(pion(s, r.uid)).toBeUndefined();
    expect([pion(s, jeton.uid)!.atk, pion(s, jeton.uid)!.pv]).toEqual([2, 1]);
  });


  it('hera-la-bete-de-la-lande (Ymrid - Roi de l\'ancien Empire Huvry\'Or) : Rapide, Vol, Riposte', () => {
    const e = positionVide('combat');
    const y = poser(e, 'hera-la-bete-de-la-lande', 0, 3, 2);
    expect([y.atk, y.pv, y.deplacement.cases]).toEqual([4, 3, 4]);
    expect([...y.motsCles].sort()).toEqual(['Rapide', 'Riposte', 'Vol']);
    expect(coutCarte(e, 0, { uid: 'x', modele: 'hera-la-bete-de-la-lande' }).faveurs).toEqual({ filitus: 1, hera: 1, renanda: 1 });
    const obstacle = poser(e, 'universelles-mercenaire', 1, 3, 3);
    let s = jouer(e, { type: 'deplacer', joueur: 0, pion: y.uid, vers: { x: 3, y: 5 } }); // vole par-dessus le pion
    expect(pion(s, y.uid)).toMatchObject({ x: 3, y: 5, pv: 3 });
    expect(s.casesInfectees).toEqual([]); // il n'infecte plus les cases qu'il traverse
    expect(s.pionsDeplaces).toEqual([]); // Rapide
    // Riposte : attaqué, il rend son ATK à l'attaquant.
    const agresseur = poser(s, 'universelles-mercenaire', 1, 3, 6);
    fixerStats(s, agresseur, { pv: 6 });
    s.joueurActif = 1;
    s = jouer(s, { type: 'attaquer', joueur: 1, pion: agresseur.uid, cible: { pion: y.uid } });
    expect(pion(s, y.uid)!.pv).toBe(1);
    expect(pion(s, agresseur.uid)!.pv).toBe(2);
    expect(pion(s, obstacle.uid)!.pv).toBe(2);
  });

  it('hera-elu-d-hera (Umburz, la contagion) : actif, infecte une case du plateau ; utilisable deux fois par tour', () => {
    const e = positionVide('actifs');
    const u = poser(e, 'hera-elu-d-hera', 0, 3, 2);
    expect([u.atk, u.pv]).toEqual([3, 6]);
    e.casesInfectees.push({ x: 0, y: 2 });
    const occupant = poser(e, 'universelles-mercenaire', 1, 4, 4);
    let s = jouer(e, { type: 'activer', joueur: 0, source: u.uid });
    const cases = casesProposees(s);
    expect(cases).toHaveLength(31); // tout le plateau hors zones de déploiement, moins la case déjà infectée
    expect(cases.every((c) => c.y >= 2 && c.y <= 5)).toBe(true);
    s = choisir(s, option(s, { case: { x: 4, y: 4 } })); // à n'importe quelle distance, même sous un pion
    expect(s.casesInfectees).toEqual([{ x: 0, y: 2 }, { x: 4, y: 4 }]);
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
    expect([r0.atk, r0.pv, r0.deplacement.cases, r0.portee.cases]).toEqual([5, 2, 2, 2]);

    const touches = new Set<string>();
    for (let hasard = 1; hasard <= 40; hasard++) {
      const e = positionVide('actifs');
      e.hasard = hasard * 7919;
      const r = poser(e, 'khim-tay-za-lelelele', 0, 3, 2);
      const candidats = {
        empereurAllie: poser(e, 'empereur', 0, 3, 0, 'vrai'), empereurAdverse: poser(e, 'empereur', 1, 3, 7, 'vrai'),
        pionAllie: poser(e, 'universelles-mercenaire', 0, 1, 1), pionCamoufle: poser(e, 'universelles-mercenaire', 1, 6, 6),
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

  it('hera-cathedrale-d-hera (Lune rouge) : produit des faveurs Héra ; vos pions Corrompus ont +1 ATK, +1 PV et +1 déplacement', () => {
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

  it('hera-gibet-des-rois (Cité de Sang) : produit 1 / 2 / 3 $ ; actif, 2 dégâts à un Empereur au choix', () => {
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
