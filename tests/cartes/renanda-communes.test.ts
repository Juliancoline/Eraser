// Un test par carte commune du deck Renanda : l'effet traduit (data/effets/renanda.json) fait ce que dit le texte.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { estImmobilise } from '../../src/moteur/geometrie.ts';
import { appliquer, ciblesPossibles, deplacementsPossibles } from '../../src/moteur/partie.ts';
import { DECKS, ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Etat, IdJoueur, Phase } from '../../src/moteur/types.ts';
import { choisir, donnerCarte, fixerStats, jouer, option, pion, poser, poserBatiment, positionVide, TEMOIN } from '../aide.ts';

/** Fait avancer la partie (pioche, production, passer) jusqu'à la phase demandée du joueur demandé. */
function jusqua(e: Etat, phase: Phase, joueur: IdJoueur): Etat {
  for (let garde = 0; garde < 40; garde++) {
    if (e.phase === phase && e.joueurActif === joueur && !e.decision) return e;
    const j = e.joueurActif;
    let a: Action;
    if (e.phase === 'pioche') {
      a = e.pioche ? { type: 'garder_carte', joueur: j, index: 0 } : { type: 'piocher', joueur: j };
    } else if (e.phase === 'production') {
      const p = e.productionEnAttente[0];
      a = { type: 'choisir_production', joueur: j, batiment: p.batiment, deck: p.decks[0] };
    } else a = { type: 'passer', joueur: j };
    e = appliquer(e, a).etat;
  }
  throw new Error(`Phase ${phase} du joueur ${joueur} jamais atteinte.`);
}

/** Joue une carte du joueur 0 en phase de jeu (faveurs et dollars fournis). */
function jouerCarte(e: Etat, id: string, extra: { case?: { x: number; y: number }; colonne?: number } = {}): Etat {
  for (const d of DECKS) e.joueurs[0].faveurs[d] += 10;
  e.joueurs[0].dollars += 10;
  const uid = donnerCarte(e, 0, id);
  return jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, ...extra });
}

/** Production d'un bâtiment du joueur 0 au début de son tour suivant : gain de dollars et de faveurs Renanda. */
function production(id: string, niveau: 1 | 2 | 3): { dollars: number; renanda: number } {
  let e = positionVide('actifs');
  poserBatiment(e, id, 0, 4, niveau);
  e = jusqua(e, 'actifs', 1);
  const avant = { dollars: e.joueurs[0].dollars, renanda: e.joueurs[0].faveurs.renanda };
  e = jusqua(e, 'jeu', 0);
  // +1 $ de gain de début de tour, hors production.
  const r = { dollars: e.joueurs[0].dollars - avant.dollars - 1, renanda: e.joueurs[0].faveurs.renanda - avant.renanda };
  return r;
}

const refus = (e: Etat, a: Action) => expect(() => appliquer(e, a)).toThrow(ErreurRegle);

describe('Renanda : cartes communes', () => {
  it('renanda-chevalier (Pirate de la Baie) : Rapide ; après avoir attaqué, repousse sa cible d\'une case (pas un pion Ancré adverse)', () => {
    let e = positionVide('combat');
    const chevalier = poser(e, 'renanda-chevalier', 0, 3, 1);
    expect(chevalier).toMatchObject({ atk: 2, pv: 4, motsCles: ['Rapide'] });
    const cible = poser(e, TEMOIN, 1, 3, 4);
    fixerStats(e, cible, { pv: 5 });
    // Rapide : son déplacement ne compte pas dans la limite du tour.
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: chevalier.uid, vers: { x: 3, y: 3 } });
    expect(e.pionsDeplaces).not.toContain(chevalier.uid);
    let r = jouer(e, { type: 'attaquer', joueur: 0, pion: chevalier.uid, cible: { pion: cible.uid } });
    expect(pion(r, cible.uid)).toMatchObject({ x: 3, y: 5, pv: 3 });

    // Contre un obstacle, la cible reste en place et subit 1 dégât de poussée bloquée (règle du 14/12/2026) ; le pion
    // derrière elle en subit 1 de moins, donc aucun.
    const e2 = positionVide('combat');
    const c2 = poser(e2, 'renanda-chevalier', 0, 3, 3);
    const v2 = poser(e2, TEMOIN, 1, 3, 4);
    fixerStats(e2, v2, { pv: 5 });
    const derriere2 = poser(e2, TEMOIN, 1, 3, 5);
    r = jouer(e2, { type: 'attaquer', joueur: 0, pion: c2.uid, cible: { pion: v2.uid } });
    expect(pion(r, v2.uid)).toMatchObject({ x: 3, y: 4, pv: 2 });
    expect(pion(r, derriere2.uid)).toMatchObject({ pv: 2 });

    // Ancré : un pion adverse Ancré n'est pas repoussé.
    const e3 = positionVide('combat');
    const c3 = poser(e3, 'renanda-chevalier', 0, 3, 3);
    const v3 = poser(e3, TEMOIN, 1, 3, 4);
    v3.base.motsCles.push('Ancré');
    fixerStats(e3, v3, { pv: 5 });
    r = jouer(e3, { type: 'attaquer', joueur: 0, pion: c3.uid, cible: { pion: v3.uid } });
    expect(pion(r, v3.uid)).toMatchObject({ x: 3, y: 4, pv: 3 });
  });

  it('renanda-guerrier (Roublard) : à sa mort, son propriétaire pose un piège Bombe sur la case de son choix', () => {
    let e = positionVide('combat');
    const attaquant = poser(e, 'renanda-chevalier', 0, 3, 3);
    fixerStats(e, attaquant, { atk: 5 });
    const guerrier = poser(e, 'renanda-guerrier', 1, 3, 4);
    expect(guerrier).toMatchObject({ atk: 4, pv: 3 });
    const passant = poser(e, TEMOIN, 0, 1, 2);
    fixerStats(e, passant, { pv: 5 });
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: attaquant.uid, cible: { pion: guerrier.uid } });
    expect(pion(e, guerrier.uid)).toBeUndefined();
    // Le propriétaire du Roublard choisit : toute case libre du plateau (zones de déploiement comprises depuis le
    // 13/12/2026), la sienne comprise.
    expect(e.decision).toMatchObject({ joueur: 1 });
    expect(e.decision!.options).toHaveLength(64 - 2);
    option(e, { case: { x: 3, y: 4 } });
    e = choisir(e, option(e, { case: { x: 1, y: 3 } }));
    expect(e.pieges).toEqual([expect.objectContaining({ x: 1, y: 3, type: 'bombe', proprietaire: 1 })]);
    // Le premier pion qui y entre subit 3 dégâts et le piège disparaît.
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: passant.uid, vers: { x: 1, y: 3 } });
    expect(pion(e, passant.uid)!.pv).toBe(2);
    expect(e.pieges).toEqual([]);
  });

  it('renanda-archer (Arquebusier de la Baie) : portée 2 à 4 H V ; Double attaque ; peut se déplacer d\'une case après avoir attaqué, sans compter dans les 3 déplacements', () => {
    let e = positionVide('combat');
    const archer = poser(e, 'renanda-archer', 0, 3, 2);
    expect(archer).toMatchObject({ atk: 2, pv: 1, motsCles: ['Double attaque'] });
    const cible = poser(e, TEMOIN, 1, 3, 6);
    fixerStats(e, cible, { pv: 10 });
    const autres = [0, 1, 2].map((x) => poser(e, TEMOIN, 0, x, 0));
    for (const p of autres) e = jouer(e, { type: 'deplacer', joueur: 0, pion: p.uid, vers: { x: p.x, y: 1 } });
    expect(deplacementsPossibles(e, archer.uid)).toEqual([]); // 3 pions déjà déplacés
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: archer.uid, cible: { pion: cible.uid } });
    expect(pion(e, cible.uid)!.pv).toBe(8);
    // Après l'attaque : une case, pas plus.
    refus(e, { type: 'deplacer', joueur: 0, pion: archer.uid, vers: { x: 3, y: 4 } });
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: archer.uid, vers: { x: 3, y: 3 } });
    expect(pion(e, archer.uid)).toMatchObject({ x: 3, y: 3 });
    expect(e.pionsDeplaces).toHaveLength(3);
    // Une seule fois par tour.
    refus(e, { type: 'deplacer', joueur: 0, pion: archer.uid, vers: { x: 3, y: 4 } });
    // Double attaque : sa seconde attaque reste possible après ce déplacement.
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: archer.uid, cible: { pion: cible.uid } });
    expect(pion(e, cible.uid)!.pv).toBe(6);
    refus(e, { type: 'attaquer', joueur: 0, pion: archer.uid, cible: { pion: cible.uid } });
    refus(e, { type: 'deplacer', joueur: 0, pion: archer.uid, vers: { x: 3, y: 4 } });

    // Portée 2-4 H V (15/12/2026) : un pion adjacent est trop près.
    const p = positionVide('combat');
    const a2 = poser(p, 'renanda-archer', 0, 3, 2);
    poser(p, TEMOIN, 1, 4, 2);
    const loin = poser(p, TEMOIN, 1, 3, 5);
    expect(ciblesPossibles(p, a2.uid).pions).toEqual([loin.uid]);
  });

  it('renanda-mecanicienne-de-bord (Piston sur patte) : un Eclaireur (4 H V D, portée 1 H V) ; actif, déplace d\'une case un pion ou un Empereur allié, où qu\'il soit', () => {
    let e = positionVide('actifs');
    const meca = poser(e, 'renanda-mecanicienne-de-bord', 0, 3, 3);
    expect(meca).toMatchObject({ atk: 1, pv: 1 });
    const c = positionVide('combat');
    const piston = poser(c, 'renanda-mecanicienne-de-bord', 0, 3, 3);
    const sauts = deplacementsPossibles(c, piston.uid).map((k) => `${k.x},${k.y}`);
    expect(sauts).toEqual(expect.arrayContaining(['3,4', '3,7', '7,7', '0,0', '7,3']));
    expect(sauts).not.toContain('4,5'); // plus de saut en L
    const allie = poser(e, TEMOIN, 0, 6, 5); // loin : pas de limite de portée
    const empereur = poser(e, 'empereur', 0, 0, 0, 'vrai');
    const adverse = poser(e, TEMOIN, 1, 3, 4);
    e = jouer(e, { type: 'activer', joueur: 0, source: meca.uid });
    const proposes = e.decision!.options.map((o) => ('pion' in o ? o.pion : ''));
    expect(proposes.sort()).toEqual([meca.uid, allie.uid, empereur.uid].sort());
    expect(proposes).not.toContain(adverse.uid);
    e = choisir(e, option(e, { pion: allie.uid }));
    expect(e.decision!.options).toHaveLength(4); // les 4 cases en croix
    e = choisir(e, option(e, { case: { x: 7, y: 5 } }));
    expect(pion(e, allie.uid)).toMatchObject({ x: 7, y: 5 });

    // Un Empereur allié se déplace aussi.
    let e2 = positionVide('actifs');
    const m2 = poser(e2, 'renanda-mecanicienne-de-bord', 0, 3, 3);
    const emp = poser(e2, 'empereur', 0, 0, 0, 'faux');
    e2 = jouer(e2, { type: 'activer', joueur: 0, source: m2.uid });
    e2 = choisir(e2, option(e2, { pion: emp.uid }));
    e2 = choisir(e2, option(e2, { case: { x: 1, y: 0 } }));
    expect(pion(e2, emp.uid)).toMatchObject({ x: 1, y: 0 });
  });

  it('renanda-danseuse-mecanique (Danseuse mécanique) : Rapide, Hâte ; saute et attaque en L par-dessus les pions ; peut se déplacer après avoir attaqué', () => {
    let e = positionVide('combat');
    const danseuse = poser(e, 'renanda-danseuse-mecanique', 0, 3, 1);
    expect(danseuse).toMatchObject({ atk: 3, pv: 2, motsCles: ['Rapide', 'Hâte'] });
    expect(modele('renanda-danseuse-mecanique').capacites).toEqual([]);
    for (const [x, y] of [[2, 1], [4, 1], [3, 0], [4, 2], [2, 2]]) poser(e, TEMOIN, 0, x, y);
    const voisin = poser(e, TEMOIN, 1, 3, 2); // au contact : hors de sa portée en L
    const cible = poser(e, TEMOIN, 1, 4, 3); // à un saut de cavalier, derrière des pions
    fixerStats(e, cible, { pv: 10 });
    const arrivees = deplacementsPossibles(e, danseuse.uid).map((c) => `${c.x},${c.y}`).sort();
    expect(arrivees).toEqual(['1,0', '1,2', '2,3', '5,0', '5,2']);
    expect(ciblesPossibles(e, danseuse.uid).pions).toEqual([cible.uid]);
    expect(ciblesPossibles(e, danseuse.uid).pions).not.toContain(voisin.uid);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: danseuse.uid, cible: { pion: cible.uid } });
    expect(pion(e, cible.uid)!.pv).toBe(7);
    // Elle a attaqué et peut encore se déplacer, sans compter dans la limite du tour (Rapide).
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: danseuse.uid, vers: { x: 2, y: 3 } });
    expect(pion(e, danseuse.uid)).toMatchObject({ x: 2, y: 3 });
    expect(e.pionsDeplaces).not.toContain(danseuse.uid);
  });

  it('renanda-bombe-vivante (Bombe vivante) : actif, se sacrifie ; à sa mort, 2 dégâts sur les 8 cases autour, Empereurs compris', () => {
    let e = positionVide('actifs');
    const bombe = poser(e, 'renanda-bombe-vivante', 0, 3, 3);
    expect(bombe).toMatchObject({ atk: 1, pv: 1 });
    const diag = poser(e, TEMOIN, 1, 4, 4);
    const allie = poser(e, TEMOIN, 0, 3, 2);
    const loin = poser(e, TEMOIN, 1, 3, 5);
    const empereur = poser(e, 'empereur', 1, 2, 3, 'faux');
    for (const p of [diag, allie, loin]) fixerStats(e, p, { pv: 5 });
    e = jouer(e, { type: 'activer', joueur: 0, source: bombe.uid });
    expect(pion(e, bombe.uid)).toBeUndefined();
    expect(pion(e, diag.uid)!.pv).toBe(3);
    expect(pion(e, allie.uid)!.pv).toBe(3);
    expect(pion(e, loin.uid)!.pv).toBe(5);
    expect(pion(e, empereur.uid)!.pv).toBe(3);
  });

  it('renanda-tourelle (Canon de guerre) : Explosif, Hâte, 4 ATK, 2 cases de côté, portée 4 V ; ce n\'est plus un pion bâtiment', () => {
    let e = positionVide('combat');
    const tourelle = poser(e, 'renanda-tourelle', 0, 3, 1);
    expect(tourelle).toMatchObject({ atk: 4, pv: 2, motsCles: ['Explosif', 'Hâte'] });
    expect(tourelle.types).not.toContain('Pion bâtiment');
    expect(deplacementsPossibles(e, tourelle.uid).map((c) => `${c.x},${c.y}`).sort()).toEqual(['1,1', '2,1', '4,1', '5,1']);
    const cible = poser(e, TEMOIN, 1, 3, 5);
    const voisin = poser(e, TEMOIN, 1, 2, 5);
    const allie = poser(e, TEMOIN, 0, 4, 5);
    for (const p of [cible, voisin, allie]) fixerStats(e, p, { pv: 10 });
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: tourelle.uid, cible: { pion: cible.uid } });
    expect([cible, voisin, allie].map((p) => pion(e, p.uid)!.pv)).toEqual([6, 6, 6]);
  });

  it('renanda-abordeur (Propulseur) : Rapide ; chacune de ses attaques repousse sa cible de 3 cases', () => {
    let e = positionVide('combat');
    const abordeur = poser(e, 'renanda-abordeur', 0, 5, 1);
    expect(abordeur).toMatchObject({ atk: 1, pv: 3, motsCles: ['Rapide'] });
    for (const x of [0, 1, 2]) e = jouer(e, { type: 'deplacer', joueur: 0, pion: poser(e, TEMOIN, 0, x, 0).uid, vers: { x, y: 1 } });
    // Rapide : il se déplace encore (2 cases de côté), hors de la limite du tour.
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: abordeur.uid, vers: { x: 3, y: 1 } });
    expect(pion(e, abordeur.uid)).toMatchObject({ x: 3, y: 1 });
    expect(e.pionsDeplaces).not.toContain(abordeur.uid);
    const cible = poser(e, TEMOIN, 1, 3, 3);
    fixerStats(e, cible, { pv: 5 });
    const r = jouer(e, { type: 'attaquer', joueur: 0, pion: abordeur.uid, cible: { pion: cible.uid } });
    expect(pion(r, cible.uid)).toMatchObject({ x: 3, y: 6, pv: 4 });

    // Arrêtée devant un obstacle après 1 case : 2 cases manquantes, 2 dégâts de poussée bloquée ; 1 au pion derrière.
    const derriere = poser(e, TEMOIN, 1, 3, 5);
    const r2 = jouer(e, { type: 'attaquer', joueur: 0, pion: abordeur.uid, cible: { pion: cible.uid } });
    expect(pion(r2, cible.uid)).toMatchObject({ x: 3, y: 4, pv: 2 });
    expect(pion(r2, derriere.uid)).toMatchObject({ pv: 1 });
  });

  it('renanda-grappin (Sirène de l\'Océan Nash) : Magnétique, Bouclier ; après avoir attaqué, attire sa cible jusqu\'à elle', () => {
    let e = positionVide('combat');
    const grappin = poser(e, 'renanda-grappin', 0, 3, 2);
    expect(grappin).toMatchObject({ atk: 1, pv: 3, motsCles: ['Magnétique', 'Bouclier'] });
    expect(grappin.portee.cases).toBe(4);
    const proie = poser(e, TEMOIN, 1, 3, 5);
    expect(estImmobilise(e, pion(e, proie.uid)!)).toBe(false);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: grappin.uid, cible: { pion: proie.uid } });
    expect(pion(e, proie.uid)).toMatchObject({ x: 3, y: 3, pv: 1 });
    // Magnétique : le pion adverse amené à son contact ne peut plus se déplacer.
    expect(estImmobilise(e, pion(e, proie.uid)!)).toBe(true);

    // Un pion Ancré adverse résiste.
    let h = positionVide('combat');
    const g3 = poser(h, 'renanda-grappin', 0, 3, 2);
    const ancre = poser(h, TEMOIN, 1, 3, 5);
    ancre.base.motsCles = ['Ancré'];
    h = jouer(h, { type: 'attaquer', joueur: 0, pion: g3.uid, cible: { pion: ancre.uid } });
    expect(pion(h, ancre.uid)).toMatchObject({ x: 3, y: 5 });
  });

  it('renanda-contrebandiere (Contrebandière) : Camouflage ; actif, chaque joueur défausse les 3 cartes du dessus de son deck', () => {
    let e = positionVide('actifs');
    const contre = poser(e, 'renanda-contrebandiere', 0, 3, 3);
    expect(contre.motsCles).toContain('Camouflage');
    const dessus0 = e.construits.piles[0].slice(0, 3);
    const dessus1 = e.construits.piles[1].slice(0, 3);
    const tailles = [e.construits.piles[0].length, e.construits.piles[1].length];
    const main = e.joueurs[0].main.length;
    e = jouer(e, { type: 'activer', joueur: 0, source: contre.uid });
    expect(e.decision).toBeNull();
    expect(e.construits.piles[0]).toHaveLength(tailles[0] - 3);
    expect(e.construits.piles[1]).toHaveLength(tailles[1] - 3);
    expect(e.joueurs[0].cimetiere.slice(-3)).toEqual(dessus0);
    expect(e.joueurs[1].cimetiere.slice(-3)).toEqual(dessus1);
    expect(e.joueurs[0].main).toHaveLength(main);
    // Un deck presque vide : il défausse ce qu'il reste.
    let f = positionVide('actifs');
    const c2 = poser(f, 'renanda-contrebandiere', 0, 3, 3);
    f.construits.piles[1] = f.construits.piles[1].slice(0, 1);
    f = jouer(f, { type: 'activer', joueur: 0, source: c2.uid });
    expect(f.construits.piles[1]).toEqual([]);

    // Camouflage : un sort adverse ne peut pas la cibler.
    let e2 = positionVide('jeu');
    const cachee = poser(e2, 'renanda-contrebandiere', 1, 3, 4);
    const visible = poser(e2, TEMOIN, 1, 5, 4);
    e2 = jouerCarte(e2, 'renanda-chaine-d-ancre');
    expect(pion(e2, visible.uid)!.interdits).toContain('deplacer');
    expect(pion(e2, cachee.uid)!.interdits).not.toContain('deplacer');
  });

  it('renanda-chaine-d-ancre (Chaîne d\'ancre) : le pion ciblé ne peut plus du tout se déplacer jusqu\'à la fin de son prochain tour (réponse de Julian)', () => {
    let e = positionVide('jeu');
    const cible = poser(e, 'renanda-chevalier', 1, 3, 4);
    e = jouerCarte(e, 'renanda-chaine-d-ancre');
    expect(pion(e, cible.uid)!.interdits).toContain('deplacer');
    // Pendant son tour, aucun déplacement.
    e = jusqua(e, 'combat', 1);
    expect(deplacementsPossibles(e, cible.uid)).toEqual([]);
    // Fin de son prochain tour : l'effet s'arrête.
    e = jusqua(e, 'jeu', 0);
    expect(pion(e, cible.uid)!.interdits).not.toContain('deplacer');
    expect(pion(e, cible.uid)!.deplacement.cases).toBe(3);
  });

  it('renanda-poudre-noire (Poudre noire) : un pion allié gagne +2 ATK, puis piochez une carte', () => {
    let e = positionVide('jeu');
    const allie = poser(e, TEMOIN, 0, 3, 1);
    poser(e, TEMOIN, 1, 3, 6);
    const dessus = e.construits.piles[0][0]!;
    const main = e.joueurs[0].main.length;
    e = jouerCarte(e, 'renanda-poudre-noire');
    expect(pion(e, allie.uid)!.atk).toBe(4);
    expect(pion(e, allie.uid)!.base.atk).toBe(4); // permanent
    expect(e.joueurs[0].main).toHaveLength(main + 1); // une carte piochée (la Poudre noire, donnée puis jouée, ne compte pas)
    expect(e.joueurs[0].main.at(-1)).toEqual(dessus);
  });

  it('renanda-bombe (Bombe) : piège Bombe sur la case de votre choix, 3 dégâts au premier pion qui y entre', () => {
    let e = positionVide('jeu');
    e = jouerCarte(e, 'renanda-bombe');
    expect(e.decision!.options).toHaveLength(64); // tout le plateau, zones de déploiement comprises
    e = choisir(e, option(e, { case: { x: 3, y: 4 } }));
    expect(e.pieges).toEqual([expect.objectContaining({ x: 3, y: 4, type: 'bombe', proprietaire: 0 })]);
    // Un pion adverse traverse la case : il la déclenche.
    const passant = poser(e, 'renanda-chevalier', 1, 3, 5);
    e = jusqua(e, 'combat', 1);
    e = jouer(e, { type: 'deplacer', joueur: 1, pion: passant.uid, vers: { x: 3, y: 3 } });
    expect(pion(e, passant.uid)!.pv).toBe(1);
    expect(e.pieges).toEqual([]);
  });

  it('renanda-jet-de-vapeur (Jet de vapeur) : repousse tous les pions adverses de 2 cases vers leur camp', () => {
    let e = positionVide('jeu');
    const a = poser(e, TEMOIN, 1, 3, 4);
    const b = poser(e, TEMOIN, 1, 3, 5);
    const c = poser(e, TEMOIN, 1, 6, 6);
    const ancre = poser(e, TEMOIN, 1, 1, 3);
    ancre.base.motsCles.push('Ancré');
    const allie = poser(e, TEMOIN, 0, 5, 3);
    e = jouerCarte(e, 'renanda-jet-de-vapeur');
    expect(pion(e, a.uid)).toMatchObject({ x: 3, y: 6 });
    expect(pion(e, b.uid)).toMatchObject({ x: 3, y: 7 });
    expect(pion(e, c.uid)).toMatchObject({ x: 6, y: 7 }); // bord du plateau
    expect(pion(e, ancre.uid)).toMatchObject({ x: 1, y: 3 });
    expect(pion(e, allie.uid)).toMatchObject({ x: 5, y: 3 });
  });

  it('renanda-telepherique (Téléphérique) : échange la position de vos deux Empereurs', () => {
    let e = positionVide('jeu');
    const vrai = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const faux = poser(e, 'empereur', 0, 6, 1, 'faux');
    poser(e, 'empereur', 1, 3, 7, 'vrai');
    e = jouerCarte(e, 'renanda-telepherique');
    expect(e.decision!.options).toEqual([{ pion: vrai.uid }, { pion: faux.uid }]); // les Empereurs adverses ne sont pas proposés
    e = choisir(e, option(e, { pion: vrai.uid }));
    expect(pion(e, vrai.uid)).toMatchObject({ x: 6, y: 1 });
    expect(pion(e, faux.uid)).toMatchObject({ x: 3, y: 0 });
  });

  it('renanda-harnais-volant (Harnais volant) : un pion allié gagne Vol et +1 déplacement, puis piochez une carte', () => {
    let e = positionVide('jeu');
    const allie = poser(e, TEMOIN, 0, 3, 1); // déplacement 2 V
    poser(e, TEMOIN, 0, 3, 2);
    const main = e.joueurs[0].main.length;
    e = jouerCarte(e, 'renanda-harnais-volant');
    e = choisir(e, option(e, { pion: allie.uid }));
    expect(pion(e, allie.uid)!.motsCles).toContain('Vol');
    expect(pion(e, allie.uid)!.deplacement.cases).toBe(3);
    expect(e.joueurs[0].main).toHaveLength(main + 1);
    e = jusqua(e, 'combat', 0);
    expect(deplacementsPossibles(e, allie.uid)).toContainEqual({ x: 3, y: 4 }); // par-dessus le pion en (3,2)
  });

  it('renanda-dynamite (Dynamite) : inflige 5 dégâts à un bâtiment adverse', () => {
    let e = positionVide('jeu');
    const adverse = poserBatiment(e, 'renanda-port-franc', 1, 2);
    const allie = poserBatiment(e, 'renanda-port-franc', 0, 2);
    expect(adverse.pv).toBe(10);
    e = jouerCarte(e, 'renanda-dynamite');
    expect(e.batiments.find((b) => b.uid === adverse.uid)!.pv).toBe(5);
    expect(e.batiments.find((b) => b.uid === allie.uid)!.pv).toBe(10);
  });

  it('renanda-baril-de-peste (Décharge) : 1 dégât à un pion ou à un Empereur, puis piochez 1 carte ; le sort va au cimetière', () => {
    const depart = positionVide('jeu');
    const soldat = poser(depart, TEMOIN, 1, 3, 5);
    const empereur = poser(depart, 'empereur', 1, 4, 7, 'vrai');
    const decharges = (e: Etat, ou: 'main' | 'cimetiere') => e.joueurs[0][ou].filter((c) => c.modele === 'renanda-baril-de-peste').length;

    let e = jouerCarte(structuredClone(depart), 'renanda-baril-de-peste');
    expect(e.decision!.options).toHaveLength(2); // le pion et l'Empereur adverses
    const main = e.joueurs[0].main.length;
    const deck = e.construits.piles[0].length;
    e = choisir(e, option(e, { pion: soldat.uid }));
    while (e.decision) e = choisir(e, 0);
    expect(pion(e, soldat.uid)!.pv).toBe(1);
    expect(e.joueurs[0].main.length).toBe(main + 1);
    expect(e.construits.piles[0].length).toBe(deck - 1);
    expect([decharges(e, 'main'), decharges(e, 'cimetiere')]).toEqual([0, 1]);

    // Sur un Empereur : 1 dégât, et le sort ne revient plus en main (ce n'est plus Poison).
    e = jouerCarte(structuredClone(depart), 'renanda-baril-de-peste');
    e = choisir(e, option(e, { pion: empereur.uid }));
    while (e.decision) e = choisir(e, 0);
    expect(pion(e, empereur.uid)!.pv).toBe(4);
    e = jusqua(e, 'pioche', 1);
    expect([decharges(e, 'main'), decharges(e, 'cimetiere')]).toEqual([0, 1]);
  });

  it('renanda-treuil-du-port (Kraken) : production 1 / 2 / 3 faveurs Renanda ; actif, attire ou repousse de 2 cases un pion de sa colonne', () => {
    expect(production('renanda-treuil-du-port', 1)).toEqual({ dollars: 0, renanda: 1 });
    expect(production('renanda-treuil-du-port', 3)).toEqual({ dollars: 0, renanda: 3 });
    let e = positionVide('actifs');
    const treuil = poserBatiment(e, 'renanda-treuil-du-port', 0, 2);
    const cible = poser(e, TEMOIN, 1, 2, 4);
    poser(e, TEMOIN, 1, 3, 4); // autre colonne
    const avant = e;
    e = jouer(e, { type: 'activer', joueur: 0, source: treuil.uid });
    expect(e.decision!.options).toHaveLength(2); // vers votre camp ou vers le camp adverse
    e = choisir(e, option(e, { choix: 'Repousser (vers le camp adverse)' }));
    expect(pion(e, cible.uid)).toMatchObject({ x: 2, y: 6 });
    e = jouer(avant, { type: 'activer', joueur: 0, source: treuil.uid });
    e = choisir(e, option(e, { choix: 'Attirer (vers votre camp)' }));
    expect(pion(e, cible.uid)).toMatchObject({ x: 2, y: 2 });
    // Attirer n'inflige pas de dégâts de poussée bloquée (audit du 16/12/2026) : collé à un pion, la cible ne subit rien,
    // et le Siphon des abysses ne la blesse pas.
    let f = positionVide('actifs');
    const treuil2 = poserBatiment(f, 'renanda-treuil-du-port', 0, 2);
    const siphon = poser(f, 'renanda-archiviste-chrono', 0, 2, 3);
    const attiree = poser(f, TEMOIN, 1, 2, 4);
    f = jouer(f, { type: 'activer', joueur: 0, source: treuil2.uid });
    f = choisir(f, option(f, { pion: attiree.uid })); // deux pions dans la colonne : on choisit la cible
    f = choisir(f, option(f, { choix: 'Attirer (vers votre camp)' }));
    expect(pion(f, attiree.uid)).toMatchObject({ x: 2, y: 4, pv: 2 });
    expect(pion(f, siphon.uid)!.pv).toBe(8);
    // Repoussée contre un pion, elle subit la poussée bloquée comme avant.
    let g = positionVide('actifs');
    const treuil3 = poserBatiment(g, 'renanda-treuil-du-port', 0, 2);
    const poussee = poser(g, TEMOIN, 1, 2, 4);
    poser(g, TEMOIN, 1, 2, 5);
    g = jouer(g, { type: 'activer', joueur: 0, source: treuil3.uid });
    g = choisir(g, option(g, { pion: poussee.uid }));
    g = choisir(g, option(g, { choix: 'Repousser (vers le camp adverse)' }));
    expect(pion(g, poussee.uid)).toBeUndefined(); // 2 cases manquantes : 2 dégâts, un TEMOIN à 2 PV meurt
  });

  it('renanda-batterie-cotiere (Bateau pirate) : production 1 / 2 / 3 faveurs Renanda ; actif, 1 dégât au premier pion adverse de sa colonne', () => {
    expect(production('renanda-batterie-cotiere', 2)).toEqual({ dollars: 0, renanda: 2 });
    let e = positionVide('actifs');
    const batterie = poserBatiment(e, 'renanda-batterie-cotiere', 0, 2);
    const allie = poser(e, TEMOIN, 0, 2, 1);
    const premier = poser(e, TEMOIN, 1, 2, 3);
    const second = poser(e, TEMOIN, 1, 2, 6);
    const ailleurs = poser(e, TEMOIN, 1, 3, 2);
    e = jouer(e, { type: 'activer', joueur: 0, source: batterie.uid });
    expect([allie, premier, second, ailleurs].map((p) => pion(e, p.uid)!.pv)).toEqual([2, 1, 2, 2]);

    // Aucun pion adverse dans la colonne : actif refusé.
    const e2 = positionVide('actifs');
    const b2 = poserBatiment(e2, 'renanda-batterie-cotiere', 0, 2);
    poser(e2, TEMOIN, 1, 3, 3);
    refus(e2, { type: 'activer', joueur: 0, source: b2.uid });
  });

  it('renanda-arsenal-du-port (Poi) : production 1 / 2 / 3 faveurs Renanda ; actif, payez 2 faveurs Renanda pour poser un piège Bombe', () => {
    expect(production('renanda-arsenal-du-port', 1)).toEqual({ dollars: 0, renanda: 1 });
    let e = positionVide('actifs');
    const arsenal = poserBatiment(e, 'renanda-arsenal-du-port', 0, 5);
    e.joueurs[0].faveurs.renanda = 1;
    refus(e, { type: 'activer', joueur: 0, source: arsenal.uid });
    e.joueurs[0].faveurs.renanda = 3;
    e = jouer(e, { type: 'activer', joueur: 0, source: arsenal.uid });
    expect(e.joueurs[0].faveurs.renanda).toBe(1);
    expect(e.decision!.options).toHaveLength(64); // toute case libre du plateau
    e = choisir(e, option(e, { case: { x: 1, y: 4 } }));
    expect(e.pieges).toEqual([expect.objectContaining({ x: 1, y: 4, type: 'bombe', proprietaire: 0 })]);
  });

  it('renanda-chantier-naval (Citadelle des Nuages) : production 1 / 2 / 3 faveurs Renanda ; actif, un pion allié gagne Vol jusqu\'à votre prochain tour', () => {
    expect(production('renanda-chantier-naval', 2)).toEqual({ dollars: 0, renanda: 2 });
    let e = positionVide('actifs');
    const chantier = poserBatiment(e, 'renanda-chantier-naval', 0, 4);
    const allie = poser(e, TEMOIN, 0, 0, 2); // hors de la colonne du bâtiment : n'importe quel pion allié
    const autre = poser(e, TEMOIN, 0, 5, 2);
    poser(e, TEMOIN, 1, 4, 5);
    e = jouer(e, { type: 'activer', joueur: 0, source: chantier.uid });
    expect(e.decision!.options).toHaveLength(2); // vos pions seulement
    e = choisir(e, option(e, { pion: allie.uid }));
    expect(pion(e, allie.uid)!.motsCles).toContain('Vol');
    expect(pion(e, autre.uid)!.motsCles).not.toContain('Vol');
    e = jusqua(e, 'combat', 1);
    expect(pion(e, allie.uid)!.motsCles).toContain('Vol');
    e = jusqua(e, 'jeu', 0);
    expect(pion(e, allie.uid)!.motsCles).not.toContain('Vol');
  });
});
