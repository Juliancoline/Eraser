// Un test par carte commune du deck Héra : chaque effet (texte de la carte, traduit dans data/effets/hera.json)
// produit bien dans le moteur ce que la carte annonce.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { pionEn } from '../../src/moteur/geometrie.ts';
import { appliquer, casesDePose, ciblesPossibles, decksAutorises } from '../../src/moteur/partie.ts';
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
function gainProduction(id: string, ressource: 'dollars' | 'hera' | 'rerolls'): number {
  const e = positionVide('actifs');
  poserBatiment(e, id, 0, 4, 3);
  const lire = (s: Etat) => (ressource === 'dollars' ? s.joueurs[0].dollars : ressource === 'rerolls' ? s.joueurs[0].rerolls : s.joueurs[0].faveurs.hera);
  const avant = lire(e);
  const s = avancer(e, 'jeu', 0);
  return lire(s) - avant - (ressource === 'dollars' ? s.options.gainParTour : 0);
}

/** Ordre du d12 des mots-clés aléatoires (CLAUDE.md, « Mots-clés »). */
const D12 = ['Rapide', 'Riposte', 'Bouclier', 'Camouflage', 'Vol', 'Explosif', 'Double attaque', 'Scan', 'Rayon X', 'Ancré', 'Blindé', 'Magnétique'];

// ---------------------------------------------------------------- tests

describe('Cartes communes du deck Héra', () => {
  it('hera-chevalier : vos autres pions Corrompus ont +1 ATK, sans cumul entre Chevaliers d\'Héra', () => {
    const e = positionVide('combat');
    const chevalier = poser(e, 'hera-chevalier', 0, 1, 3);
    const guerrier = poser(e, 'hera-guerrier', 0, 3, 3);
    const humain = poser(e, 'universelles-mercenaire', 0, 5, 3);
    const adverse = poser(e, 'hera-guerrier', 1, 3, 5);
    expect(chevalier.atk).toBe(2); // pas de bonus pour lui-même
    expect(guerrier.atk).toBe(5);
    expect(humain.atk).toBe(2); // pas Corrompu
    expect(adverse.atk).toBe(4); // pion adverse
    const second = poser(e, 'hera-chevalier', 0, 1, 4);
    expect(guerrier.atk).toBe(5); // le bonus ne se cumule pas
    expect(chevalier.atk).toBe(3); // chaque Chevalier renforce l'autre
    expect(second.atk).toBe(3);
    // Le bonus sert en attaque.
    adverse.y = 4;
    const s = jouer(e, { type: 'attaquer', joueur: 0, pion: guerrier.uid, cible: { pion: adverse.uid } });
    expect(pion(s, adverse.uid)).toBeUndefined();
  });

  it('hera-guerrier : à sa mort, sa case devient infectée (hors zone de déploiement)', () => {
    const e = positionVide('combat');
    const g = poser(e, 'hera-guerrier', 1, 3, 4);
    expect([g.atk, g.pv]).toEqual([4, 3]);
    const tueur = poser(e, 'universelles-mercenaire', 0, 3, 3);
    fixerStats(e, tueur, { atk: 5 });
    const s = jouer(e, { type: 'attaquer', joueur: 0, pion: tueur.uid, cible: { pion: g.uid } });
    expect(pion(s, g.uid)).toBeUndefined();
    expect(s.casesInfectees).toContainEqual({ x: 3, y: 4 });

    // Mort dans une zone de déploiement : la case ne peut pas être infectée.
    const e2 = positionVide('combat');
    const g2 = poser(e2, 'hera-guerrier', 1, 3, 6);
    const t2 = poser(e2, 'universelles-mercenaire', 0, 3, 5);
    fixerStats(e2, t2, { atk: 5 });
    const s2 = jouer(e2, { type: 'attaquer', joueur: 0, pion: t2.uid, cible: { pion: g2.uid } });
    expect(pion(s2, g2.uid)).toBeUndefined();
    expect(s2.casesInfectees).toEqual([]);
  });

  it('hera-archer : Explosif, l\'attaque touche aussi les 4 cases en croix autour de la cible, alliés compris', () => {
    const e = positionVide('combat');
    const archer = poser(e, 'hera-archer', 0, 3, 1);
    expect(archer.motsCles).toContain('Explosif');
    expect([archer.atk, archer.pv, archer.portee.cases]).toEqual([2, 1, 4]);
    const cible = poser(e, 'universelles-mercenaire', 1, 3, 5);
    const gauche = poser(e, 'universelles-mercenaire', 1, 2, 5);
    const allie = poser(e, 'universelles-mercenaire', 0, 4, 5);
    const derriere = poser(e, 'universelles-mercenaire', 1, 3, 6);
    const loin = poser(e, 'universelles-mercenaire', 1, 5, 5);
    for (const p of [cible, gauche, allie, derriere, loin]) fixerStats(e, p, { pv: 5 });
    const s = jouer(e, { type: 'attaquer', joueur: 0, pion: archer.uid, cible: { pion: cible.uid } });
    expect(pion(s, cible.uid)!.pv).toBe(3);
    expect(pion(s, gauche.uid)!.pv).toBe(3);
    expect(pion(s, allie.uid)!.pv).toBe(3);
    expect(pion(s, derriere.uid)!.pv).toBe(3);
    expect(pion(s, loin.uid)!.pv).toBe(5);
    expect(pion(s, archer.uid)!.pv).toBe(1);
  });

  it('hera-repandeur-de-peste : actif, infecte une case à 3 cases ou moins', () => {
    const e = positionVide('actifs');
    const r = poser(e, 'hera-repandeur-de-peste', 0, 3, 3);
    e.casesInfectees.push({ x: 2, y: 3 });
    let s = jouer(e, { type: 'activer', joueur: 0, source: r.uid });
    const cases = casesProposees(s);
    expect(cases.length).toBeGreaterThan(0);
    for (const c of cases) {
      expect(Math.abs(c.x - 3) + Math.abs(c.y - 3)).toBeLessThanOrEqual(3);
      expect(c.y >= 2 && c.y <= 5).toBe(true); // jamais dans une zone de déploiement
    }
    expect(cases).not.toContainEqual({ x: 3, y: 3 });
    expect(cases).not.toContainEqual({ x: 2, y: 3 }); // déjà infectée
    expect(cases).toContainEqual({ x: 6, y: 3 });
    expect(cases).not.toContainEqual({ x: 7, y: 3 }); // à 4 cases
    s = choisir(s, option(s, { case: { x: 3, y: 5 } }));
    expect(s.casesInfectees).toContainEqual({ x: 3, y: 5 });
    refuse(s, { type: 'activer', joueur: 0, source: r.uid }); // un actif par tour
  });

  it('hera-mur : occupe 2 cases, ne peut pas attaquer, Riposte', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 2;
    const uid = donnerCarte(e, 0, 'hera-mur');
    const poses = casesDePose(e, 0, modele('hera-mur'));
    expect(poses.every((c) => c.x <= 6)).toBe(true);
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 6, y: 1 } });
    const mur = s.pions.find((p) => p.carte?.uid === uid)!;
    expect(mur.largeur).toBe(2);
    expect(pionEn(s, 7, 1)?.uid).toBe(mur.uid);
    expect(s.joueurs[0].faveurs.hera).toBe(0);
    expect(mur.motsCles).toContain('Riposte');

    // Au combat : il ne peut pas attaquer, mais riposte.
    const e2 = positionVide('combat');
    const m2 = poser(e2, 'hera-mur', 0, 3, 3);
    const adverse = poser(e2, 'universelles-mercenaire', 1, 4, 4); // sous la 2e case du Mur
    fixerStats(e2, adverse, { pv: 5 });
    expect(ciblesPossibles(e2, m2.uid).pions).toEqual([]);
    refuse(e2, { type: 'attaquer', joueur: 0, pion: m2.uid, cible: { pion: adverse.uid } });
    e2.joueurActif = 1;
    s = jouer(e2, { type: 'attaquer', joueur: 1, pion: adverse.uid, cible: { pion: m2.uid } });
    expect(pion(s, m2.uid)!.pv).toBe(8);
    expect(pion(s, adverse.uid)!.pv).toBe(4);
  });

  it('hera-tour : Riposte et Explosif ; la Riposte n\'explose pas', () => {
    const e = positionVide('combat');
    const tour = poser(e, 'hera-tour', 0, 3, 2);
    expect(tour.motsCles).toEqual(expect.arrayContaining(['Riposte', 'Explosif']));
    expect(tour.deplacement.cases).toBe(0);
    const cible = poser(e, 'universelles-mercenaire', 1, 6, 5); // diagonale, 3 cases
    const voisinAdverse = poser(e, 'universelles-mercenaire', 1, 7, 5);
    const voisinAllie = poser(e, 'universelles-mercenaire', 0, 6, 4);
    for (const p of [cible, voisinAdverse, voisinAllie]) fixerStats(e, p, { pv: 3 });
    let s = jouer(e, { type: 'attaquer', joueur: 0, pion: tour.uid, cible: { pion: cible.uid } });
    expect(pion(s, cible.uid)!.pv).toBe(2);
    expect(pion(s, voisinAdverse.uid)!.pv).toBe(2);
    expect(pion(s, voisinAllie.uid)!.pv).toBe(2);

    // Riposte : l'attaquant prend 1 dégât, ses voisins rien (interprétation de la traduction).
    const e2 = positionVide('combat');
    const t2 = poser(e2, 'hera-tour', 0, 3, 2);
    const attaquant = poser(e2, 'universelles-mercenaire', 1, 3, 3);
    const derriere = poser(e2, 'universelles-mercenaire', 1, 3, 4);
    const cote = poser(e2, 'universelles-mercenaire', 0, 2, 3);
    for (const p of [attaquant, derriere, cote]) fixerStats(e2, p, { pv: 3 });
    e2.joueurActif = 1;
    s = jouer(e2, { type: 'attaquer', joueur: 1, pion: attaquant.uid, cible: { pion: t2.uid } });
    expect(pion(s, t2.uid)!.pv).toBe(3);
    expect(pion(s, attaquant.uid)!.pv).toBe(2);
    expect(pion(s, derriere.uid)!.pv).toBe(3);
    expect(pion(s, cote.uid)!.pv).toBe(3);
  });

  it('hera-arpenteur-de-la-fange : +1 ATK et +1 PV par case infectée où il entre, au plus +4', () => {
    const e = positionVide('combat');
    const a = poser(e, 'hera-arpenteur-de-la-fange', 0, 0, 2);
    expect([a.atk, a.pv]).toEqual([3, 2]);
    e.casesInfectees.push({ x: 1, y: 2 }, { x: 2, y: 3 }, { x: 2, y: 4 }, { x: 3, y: 4 }, { x: 4, y: 4 });
    const nouveauTour = (s: Etat) => { for (const p of s.pions) p.aBouge = false; s.pionsDeplaces = []; };

    let s = jouer(e, { type: 'deplacer', joueur: 0, pion: a.uid, vers: { x: 1, y: 2 } });
    let p = pion(s, a.uid)!;
    expect([p.atk, p.pv, p.pvMax]).toEqual([4, 3, 3]); // Corrompu : pas de perte de PV
    nouveauTour(s);
    s = jouer(s, { type: 'deplacer', joueur: 0, pion: a.uid, vers: { x: 2, y: 2 } }); // case saine
    expect(pion(s, a.uid)!.atk).toBe(4);
    nouveauTour(s);
    s = jouer(s, { type: 'deplacer', joueur: 0, pion: a.uid, vers: { x: 2, y: 4 } }); // traverse 2 cases infectées
    p = pion(s, a.uid)!;
    expect([p.atk, p.pv, p.pvMax]).toEqual([6, 5, 5]);
    nouveauTour(s);
    s = jouer(s, { type: 'deplacer', joueur: 0, pion: a.uid, vers: { x: 4, y: 4 } }); // 2 de plus : plafond à +4
    p = pion(s, a.uid)!;
    expect([p.atk, p.pv, p.pvMax]).toEqual([7, 6, 6]);
  });

  it('hera-assassin-rouge : peut être déployé sur une case infectée libre ; Riposte', () => {
    const e = positionVide('jeu');
    e.casesInfectees.push({ x: 4, y: 4 }, { x: 5, y: 4 });
    const occupant = poser(e, 'universelles-mercenaire', 1, 5, 4);
    fixerStats(e, occupant, { pv: 5 });
    e.joueurs[0].faveurs.hera = 3;
    const poses = casesDePose(e, 0, modele('hera-assassin-rouge'));
    expect(poses).toContainEqual({ x: 4, y: 4 });
    expect(poses).not.toContainEqual({ x: 5, y: 4 }); // occupée
    expect(poses).toContainEqual({ x: 0, y: 0 }); // zone de déploiement normale
    expect(casesDePose(e, 0, modele('hera-guerrier'))).not.toContainEqual({ x: 4, y: 4 });
    const uid = donnerCarte(e, 0, 'hera-assassin-rouge');
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 4, y: 4 } });
    const a = s.pions.find((p) => p.carte?.uid === uid)!;
    expect([a.x, a.y, a.pv]).toEqual([4, 4, 1]);
    expect(a.motsCles).toContain('Riposte');
    expect(a.deplacement.saut).toBe(true);
    // Riposte même s'il meurt de l'attaque.
    s = jouer(s, { type: 'passer', joueur: 0 });
    s.joueurActif = 1;
    s = jouer(s, { type: 'attaquer', joueur: 1, pion: occupant.uid, cible: { pion: a.uid } });
    expect(pion(s, a.uid)).toBeUndefined();
    expect(pion(s, occupant.uid)!.pv).toBe(2);
  });

  it('hera-mage-de-sang : actif, 3 dégâts à un pion allié pour soigner 3 PV à un autre pion allié', () => {
    const e = positionVide('actifs');
    const mage = poser(e, 'hera-mage-de-sang', 0, 2, 2);
    const donneur = poser(e, 'universelles-mercenaire', 0, 4, 3);
    fixerStats(e, donneur, { pv: 6 });
    const blesse = poser(e, 'universelles-mercenaire', 0, 5, 3);
    fixerStats(e, blesse, { pv: 5 });
    blesse.pv = 1;
    const empereur = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const adverse = poser(e, 'universelles-mercenaire', 1, 4, 5);
    let s = jouer(e, { type: 'activer', joueur: 0, source: mage.uid });
    expect(pionsProposes(s).sort()).toEqual([mage.uid, donneur.uid, blesse.uid].sort());
    expect(pionsProposes(s)).not.toContain(empereur.uid);
    expect(pionsProposes(s)).not.toContain(adverse.uid);
    s = choisir(s, option(s, { pion: donneur.uid }));
    expect(pion(s, donneur.uid)!.pv).toBe(3);
    expect(pionsProposes(s)).not.toContain(donneur.uid); // un autre pion allié
    s = choisir(s, option(s, { pion: blesse.uid }));
    expect(pion(s, blesse.uid)!.pv).toBe(4);
    expect(s.decision).toBeNull();
  });

  it('hera-chair-recousue : Riposte ; se soigne de 1 PV au début de votre tour', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 1;
    e.joueurs[0].faveurs.filitus = 1;
    const uid = donnerCarte(e, 0, 'hera-chair-recousue');
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 2, y: 1 } });
    expect(s.joueurs[0].faveurs).toMatchObject({ hera: 0, filitus: 0 });
    const c = s.pions.find((p) => p.carte?.uid === uid)!;
    expect([c.atk, c.pvMax]).toEqual([2, 3]);
    expect(c.motsCles).toContain('Riposte');
    c.pv = 1;
    s = avancer(s, 'jeu', 1);
    expect(pion(s, c.uid)!.pv).toBe(1); // pas au tour adverse
    s = avancer(s, 'jeu', 0);
    expect(pion(s, c.uid)!.pv).toBe(2);
    s = avancer(s, 'jeu', 0);
    expect(pion(s, c.uid)!.pv).toBe(3);
    s = avancer(s, 'jeu', 0);
    expect(pion(s, c.uid)!.pv).toBe(3); // pas au-delà du maximum
  });

  it('hera-saignee : 3 dégâts à un pion non Corrompu, et sa case devient infectée', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 2;
    const cible = poser(e, 'universelles-mercenaire', 1, 3, 4);
    fixerStats(e, cible, { pv: 5 });
    const fragile = poser(e, 'universelles-mercenaire', 1, 6, 4);
    const corrompu = poser(e, 'hera-guerrier', 1, 5, 4);
    const allieHumain = poser(e, 'universelles-mercenaire', 0, 2, 3);
    const allieCorrompu = poser(e, 'hera-guerrier', 0, 6, 3);
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, 'hera-saignee') });
    expect(s.joueurs[0].faveurs.hera).toBe(1);
    expect(pionsProposes(s).sort()).toEqual([cible.uid, fragile.uid, allieHumain.uid].sort());
    expect(pionsProposes(s)).not.toContain(corrompu.uid);
    expect(pionsProposes(s)).not.toContain(allieCorrompu.uid);
    s = choisir(s, option(s, { pion: cible.uid }));
    expect(pion(s, cible.uid)!.pv).toBe(2);
    expect(s.casesInfectees).toContainEqual({ x: 3, y: 4 });

    // Un pion tué par la Saignée laisse aussi sa case infectée.
    s = jouer(s, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(s, 0, 'hera-saignee') });
    s = choisir(s, option(s, { pion: fragile.uid }));
    expect(pion(s, fragile.uid)).toBeUndefined();
    expect(s.casesInfectees).toContainEqual({ x: 6, y: 4 });
  });

  it('hera-fievre : le pion adverse perd 1 PV au début de chacun de ses 3 prochains tours', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 1;
    const cible = poser(e, 'universelles-mercenaire', 1, 3, 5);
    fixerStats(e, cible, { pv: 6 });
    const allie = poser(e, 'universelles-mercenaire', 0, 3, 3);
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, 'hera-fievre') }); // seule cible : choisie d'office
    expect(pion(s, cible.uid)!.pv).toBe(6);
    const releves: number[] = [];
    for (let i = 0; i < 4; i++) {
      s = avancer(s, 'jeu', 1);
      releves.push(pion(s, cible.uid)!.pv);
      s = avancer(s, 'jeu', 0);
      expect(pion(s, cible.uid)!.pv).toBe(releves.at(-1)); // rien au tour du lanceur
    }
    expect(releves).toEqual([5, 4, 3, 3]);
    expect(pion(s, allie.uid)!.pv).toBe(2);
  });

  it('hera-rite-de-vigueur : un pion ou Empereur allié gagne Rapide', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 1;
    const empereur = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const allies = [0, 1, 2].map((x) => poser(e, 'universelles-mercenaire', 0, x, 2));
    const guerrier = poser(e, 'hera-guerrier', 0, 5, 1);
    const adverse = poser(e, 'hera-guerrier', 1, 4, 6);
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, 'hera-rite-de-vigueur') });
    expect(pionsProposes(s)).toContain(empereur.uid);
    expect(pionsProposes(s)).toContain(guerrier.uid);
    expect(pionsProposes(s)).not.toContain(adverse.uid);
    s = choisir(s, option(s, { pion: empereur.uid }));
    expect(pion(s, empereur.uid)!.motsCles).toContain('Rapide');
    // Rapide : l'Empereur bouge sans consommer l'un des 3 déplacements du tour.
    s = jouer(s, { type: 'passer', joueur: 0 });
    for (const a of allies) s = jouer(s, { type: 'deplacer', joueur: 0, pion: a.uid, vers: { x: a.x, y: 3 } });
    refuse(s, { type: 'deplacer', joueur: 0, pion: guerrier.uid, vers: { x: 5, y: 2 } });
    s = jouer(s, { type: 'deplacer', joueur: 0, pion: empereur.uid, vers: { x: 4, y: 1 } });
    expect(pion(s, empereur.uid)).toMatchObject({ x: 4, y: 1 });
  });

  it('hera-elixir-de-corruption : mot-clé du d12, le pion devient Corrompu et perd ses autres types', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 4;
    const cible = poser(e, 'universelles-mercenaire', 1, 3, 5);
    const allie = poser(e, 'universelles-mercenaire', 0, 3, 3);
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, 'hera-elixir-de-corruption') });
    expect(s.joueurs[0].faveurs.hera).toBe(2);
    expect(pionsProposes(s).sort()).toEqual([cible.uid, allie.uid].sort()); // n'importe quel pion
    const r = jouerAvec(s, { type: 'choisir', joueur: 0, option: option(s, { pion: cible.uid }) });
    s = r.etat;
    const de = r.evenements.find((ev) => ev.type === 'de');
    expect(de).toMatchObject({ faces: 12 });
    const mot = D12[(de as { resultat: number }).resultat - 1];
    const p = pion(s, cible.uid)!;
    expect(p.motsCles).toContain(mot);
    expect(p.types).toEqual(['Corrompu']);
    expect([p.atk, p.pvMax]).toEqual([2, 2]);

    // S'il a déjà le mot-clé tiré : +1 ATK et +1 PV à la place (pion allié : Camouflage ne le protège pas de vos sorts).
    const blinde = poser(s, 'universelles-mercenaire', 0, 5, 3);
    blinde.base.motsCles = [...D12] as typeof blinde.base.motsCles;
    s = jouer(s, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(s, 0, 'hera-elixir-de-corruption') });
    s = choisir(s, option(s, { pion: blinde.uid }));
    const q = pion(s, blinde.uid)!;
    expect([q.atk, q.pv, q.pvMax]).toEqual([3, 3, 3]);
    expect(q.types).toEqual(['Corrompu']);
  });

  it('hera-edit-d-hera : pendant 2 tours globaux (4 tours de joueur), les joueurs doivent piocher dans le deck Héra', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 2;
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, 'hera-edit-d-hera') });
    expect(decksAutorises(s, 0)).toEqual(['hera']);
    expect(decksAutorises(s, 1)).toEqual(['hera']);
    s = jouer(s, { type: 'passer', joueur: 0 }, { type: 'passer', joueur: 0 }, { type: 'passer', joueur: 0 });
    // Tour adverse : pioche imposée.
    expect([s.phase, s.joueurActif]).toEqual(['pioche', 1]);
    refuse(s, { type: 'choisir_deck', joueur: 1, deck: 'khim_tay' });
    s = jouer(s, { type: 'choisir_deck', joueur: 1, deck: 'hera' }, { type: 'garder_carte', joueur: 1, index: 0 });
    s = jouer(s, { type: 'passer', joueur: 1 }, { type: 'passer', joueur: 1 }, { type: 'passer', joueur: 1 });
    // Tour suivant du lanceur : pioche imposée aussi.
    expect([s.phase, s.joueurActif]).toEqual(['pioche', 0]);
    refuse(s, { type: 'choisir_deck', joueur: 0, deck: 'renanda' });
    s = jouer(s, { type: 'choisir_deck', joueur: 0, deck: 'hera' }, { type: 'garder_carte', joueur: 0, index: 0 });
    s = jouer(s, { type: 'passer', joueur: 0 }, { type: 'passer', joueur: 0 }, { type: 'passer', joueur: 0 });
    // Réponse de Julian : un tour est un tour global (vous + l'adversaire) ; deuxième tour global, encore imposé.
    for (const j of [1, 0] as const) {
      expect([s.phase, s.joueurActif]).toEqual(['pioche', j]);
      expect(decksAutorises(s, j)).toEqual(['hera']);
      s = jouer(s, { type: 'choisir_deck', joueur: j, deck: 'hera' }, { type: 'garder_carte', joueur: j, index: 0 });
      s = jouer(s, { type: 'passer', joueur: j }, { type: 'passer', joueur: j }, { type: 'passer', joueur: j });
    }
    // Ensuite, libre.
    expect([s.phase, s.joueurActif]).toEqual(['pioche', 1]);
    expect(decksAutorises(s, 1)).toHaveLength(4);
    s = jouer(s, { type: 'choisir_deck', joueur: 1, deck: 'khim_tay' });
    expect(s.pioche?.deck).toBe('khim_tay');
  });

  it('hera-offrande-sanglante : sacrifiez un pion allié, ses PV restants en dégâts à un pion adverse', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 2;
    const sacrifie = poser(e, 'hera-guerrier', 0, 3, 3);
    sacrifie.pv = 2;
    const autreAllie = poser(e, 'universelles-mercenaire', 0, 5, 2);
    const empereur = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const cible = poser(e, 'universelles-mercenaire', 1, 3, 5);
    fixerStats(e, cible, { pv: 5 });
    const autreAdverse = poser(e, 'universelles-mercenaire', 1, 4, 5);
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, 'hera-offrande-sanglante') });
    expect(pionsProposes(s).sort()).toEqual([sacrifie.uid, autreAllie.uid].sort());
    expect(pionsProposes(s)).not.toContain(empereur.uid);
    s = choisir(s, option(s, { pion: sacrifie.uid }));
    expect(pion(s, sacrifie.uid)).toBeUndefined();
    expect(pionsProposes(s).sort()).toEqual([cible.uid, autreAdverse.uid].sort());
    s = choisir(s, option(s, { pion: cible.uid }));
    expect(pion(s, cible.uid)!.pv).toBe(3); // 2 PV restants infligés
    expect(pion(s, autreAdverse.uid)!.pv).toBe(2);
    expect(s.casesInfectees).toContainEqual({ x: 3, y: 3 }); // la mort du Guerrier d'Héra se déclenche
  });

  it('hera-maree-de-goules : invoque 2 jetons Goule sur votre zone de déploiement', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 2;
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, 'hera-maree-de-goules') });
    const cases = casesProposees(s);
    expect(cases).toHaveLength(16);
    expect(cases.every((c) => c.y <= 1)).toBe(true);
    s = choisir(s, option(s, { case: { x: 0, y: 0 } }));
    expect(casesProposees(s)).not.toContainEqual({ x: 0, y: 0 });
    s = choisir(s, option(s, { case: { x: 7, y: 1 } }));
    const goules = s.pions.filter((p) => p.modele === 'jeton-goule');
    expect(goules).toHaveLength(2);
    for (const g of goules) {
      expect(g.proprietaire).toBe(0);
      expect(g.types).toContain('Corrompu');
      expect([g.atk, g.pv]).toEqual([1, 1]);
    }
    expect(goules.map((g) => [g.x, g.y])).toEqual([[0, 0], [7, 1]]);
  });

  it('hera-charnier : reprenez en main un pion Corrompu de votre cimetière, puis infectez une case', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 1;
    e.joueurs[0].faveurs.khim_tay = 1;
    e.joueurs[0].cimetiere.push(
      { uid: 'cim-guerrier', modele: 'hera-guerrier' },
      { uid: 'cim-archer', modele: 'hera-archer' },
      { uid: 'cim-humain', modele: 'universelles-mercenaire' },
      { uid: 'cim-sort', modele: 'hera-saignee' },
    );
    e.joueurs[1].cimetiere.push({ uid: 'cim-adverse', modele: 'hera-chevalier' });
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, 'hera-charnier') });
    expect(s.joueurs[0].faveurs).toMatchObject({ hera: 0, khim_tay: 0 });
    const proposees = (s.decision?.options ?? []).flatMap((o) => ('carte' in o ? [o.carte.uid] : []));
    expect(proposees.sort()).toEqual(['cim-archer', 'cim-guerrier']);
    s = choisir(s, option(s, { carte: 'cim-archer' }));
    expect(s.joueurs[0].main.map((c) => c.uid)).toContain('cim-archer');
    expect(s.joueurs[0].cimetiere.map((c) => c.uid)).not.toContain('cim-archer');
    const cases = casesProposees(s);
    expect(cases.every((c) => c.y >= 2 && c.y <= 5)).toBe(true);
    s = choisir(s, option(s, { case: { x: 2, y: 4 } }));
    expect(s.casesInfectees).toContainEqual({ x: 2, y: 4 });
  });

  it('hera-chapelle-des-goules : produit 1 / 2 / 3 faveurs Héra ; actif, 2 faveurs Héra pour une Goule', () => {
    const e = positionVide('jeu');
    e.joueurs[0].dollars = 1;
    const uid = donnerCarte(e, 0, 'hera-chapelle-des-goules');
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, colonne: 2 });
    expect(s.joueurs[0].dollars).toBe(0);
    const b = s.batiments.find((x) => x.carte.uid === uid)!;
    expect(b.pv).toBe(5);
    s = jouer(s, { type: 'passer', joueur: 0 }, { type: 'passer', joueur: 0 });
    refuse(s, { type: 'activer', joueur: 0, source: b.uid }); // pas de faveur Héra
    s.joueurs[0].faveurs.hera = 2;
    s = jouer(s, { type: 'activer', joueur: 0, source: b.uid });
    expect(casesProposees(s).every((c) => c.y <= 1)).toBe(true);
    s = choisir(s, option(s, { case: { x: 2, y: 1 } }));
    expect(s.joueurs[0].faveurs.hera).toBe(0);
    expect(pionEn(s, 2, 1)).toMatchObject({ modele: 'jeton-goule', proprietaire: 0 });
    // Production au niveau 1 au tour suivant.
    s = avancer(s, 'jeu', 0);
    expect(s.joueurs[0].faveurs.hera).toBe(1);
    expect(gainProduction('hera-chapelle-des-goules', 'hera')).toBe(3);

    // Zone de déploiement pleine : l'actif est refusé (les faveurs ne sont pas perdues).
    const e2 = positionVide('actifs');
    const b2 = poserBatiment(e2, 'hera-chapelle-des-goules', 0, 2);
    for (let x = 0; x < 8; x++) for (let y = 0; y < 2; y++) poser(e2, 'universelles-mercenaire', 0, x, y);
    e2.joueurs[0].faveurs.hera = 2;
    refuse(e2, { type: 'activer', joueur: 0, source: b2.uid });
  });

  it('hera-fosse-aux-cadavres : produit des faveurs Héra ; actif, sacrifiez un pion pour piocher dans le deck choisi', () => {
    expect(gainProduction('hera-fosse-aux-cadavres', 'hera')).toBe(3);
    const e = positionVide('actifs');
    const b = poserBatiment(e, 'hera-fosse-aux-cadavres', 0, 3);
    const empereur = poser(e, 'empereur', 0, 3, 0, 'vrai');
    refuse(e, { type: 'activer', joueur: 0, source: b.uid }); // aucun pion à sacrifier (les Empereurs ne sont pas des pions)
    const sacrifie = poser(e, 'universelles-mercenaire', 0, 2, 2);
    const main = e.joueurs[0].main.length;
    const dessus = e.decks.renanda[0];
    let s = jouer(e, { type: 'activer', joueur: 0, source: b.uid }); // seul pion allié : choisi d'office
    expect(pion(s, sacrifie.uid)).toBeUndefined();
    expect(pion(s, empereur.uid)).toBeDefined();
    s = choisir(s, option(s, { deck: 'renanda' }));
    expect(s.joueurs[0].main).toHaveLength(main + 1);
    expect(s.joueurs[0].main.at(-1)).toEqual(dessus);
    expect(s.decks.renanda).toHaveLength(e.decks.renanda.length - 1);
  });

  it('hera-champ-pestifere : produit des faveurs Héra ; actif, infecte une case de sa colonne', () => {
    expect(gainProduction('hera-champ-pestifere', 'hera')).toBe(3);
    const e = positionVide('actifs');
    const b = poserBatiment(e, 'hera-champ-pestifere', 0, 5);
    let s = jouer(e, { type: 'activer', joueur: 0, source: b.uid });
    const cases = casesProposees(s);
    expect(cases.map((c) => `${c.x},${c.y}`).sort()).toEqual(['5,2', '5,3', '5,4', '5,5']);
    s = choisir(s, option(s, { case: { x: 5, y: 4 } }));
    expect(s.casesInfectees).toEqual([{ x: 5, y: 4 }]);
  });

  it('hera-cuves-de-sang : 1 reroll au début du tour ; actif, un pion ou Empereur allié gagne +1 ATK', () => {
    expect(gainProduction('hera-cuves-de-sang', 'dollars')).toBe(0);
    expect(gainProduction('hera-cuves-de-sang', 'rerolls')).toBe(1);
    const e = positionVide('actifs');
    const b = poserBatiment(e, 'hera-cuves-de-sang', 0, 1);
    const empereur = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const guerrier = poser(e, 'hera-guerrier', 0, 2, 2);
    const adverse = poser(e, 'hera-guerrier', 1, 2, 5);
    let s = jouer(e, { type: 'activer', joueur: 0, source: b.uid });
    expect(pionsProposes(s).sort()).toEqual([empereur.uid, guerrier.uid].sort());
    expect(pionsProposes(s)).not.toContain(adverse.uid);
    s = choisir(s, option(s, { pion: empereur.uid }));
    expect(pion(s, empereur.uid)!.atk).toBe(2);
    s = avancer(s, 'actifs', 0); // permanent
    expect(pion(s, empereur.uid)!.atk).toBe(2);
  });

  it('hera-autel-du-sacrifice : 1 reroll au début du tour ; actif, 1 dégât à un Empereur au choix pour 2 faveurs Héra', () => {
    expect(gainProduction('hera-autel-du-sacrifice', 'dollars')).toBe(0);
    expect(gainProduction('hera-autel-du-sacrifice', 'rerolls')).toBe(1);
    const e = positionVide('actifs');
    const b = poserBatiment(e, 'hera-autel-du-sacrifice', 0, 0);
    const empereurs = [
      poser(e, 'empereur', 0, 3, 0, 'vrai'), poser(e, 'empereur', 0, 4, 0, 'faux'),
      poser(e, 'empereur', 1, 3, 7, 'vrai'), poser(e, 'empereur', 1, 4, 7, 'faux'),
    ];
    const g = poser(e, 'hera-guerrier', 1, 2, 5);
    e.joueurs[0].faveurs.hera = 0;
    let s = jouer(e, { type: 'activer', joueur: 0, source: b.uid });
    expect(pionsProposes(s).sort()).toEqual(empereurs.map((p) => p.uid).sort());
    expect(pionsProposes(s)).not.toContain(g.uid);
    s = choisir(s, option(s, { pion: empereurs[3].uid }));
    expect(pion(s, empereurs[3].uid)!.pv).toBe(4);
    expect(s.joueurs[0].faveurs.hera).toBe(2);
  });
});
