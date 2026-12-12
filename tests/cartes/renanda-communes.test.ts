// Un test par carte commune du deck Renanda : l'effet traduit (data/effets/renanda.json) fait ce que dit le texte.

import { describe, expect, it } from 'vitest';
import { estImmobilise } from '../../src/moteur/geometrie.ts';
import { appliquer, ciblesPossibles, deplacementsPossibles, raisonNePeutPasActiver } from '../../src/moteur/partie.ts';
import { DECKS, ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Etat, IdJoueur, Phase } from '../../src/moteur/types.ts';
import { choisir, donnerCarte, fixerStats, jouer, option, pion, poser, poserBatiment, positionVide } from '../aide.ts';

/** Fait avancer la partie (pioche, production, passer) jusqu'à la phase demandée du joueur demandé. */
function jusqua(e: Etat, phase: Phase, joueur: IdJoueur): Etat {
  for (let garde = 0; garde < 40; garde++) {
    if (e.phase === phase && e.joueurActif === joueur && !e.decision) return e;
    const j = e.joueurActif;
    let a: Action;
    if (e.phase === 'pioche') {
      a = e.pioche ? { type: 'garder_carte', joueur: j, index: 0 } : { type: 'choisir_deck', joueur: j, deck: DECKS.find((d) => e.decks[d].length)! };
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
function production(id: string, niveau: 1 | 2 | 3): { dollars: number; renanda: number; rerolls?: number } {
  let e = positionVide('actifs');
  poserBatiment(e, id, 0, 4, niveau);
  e = jusqua(e, 'actifs', 1);
  const avant = { dollars: e.joueurs[0].dollars, renanda: e.joueurs[0].faveurs.renanda, rerolls: e.joueurs[0].rerolls };
  e = jusqua(e, 'jeu', 0);
  // +1 $ de gain de début de tour, hors production.
  const r = { dollars: e.joueurs[0].dollars - avant.dollars - 1, renanda: e.joueurs[0].faveurs.renanda - avant.renanda };
  const rerolls = e.joueurs[0].rerolls - avant.rerolls;
  return rerolls ? { ...r, rerolls } : r;
}

const refus = (e: Etat, a: Action) => expect(() => appliquer(e, a)).toThrow(ErreurRegle);

describe('Renanda : cartes communes', () => {
  it('renanda-chevalier (Pirate de la Baie) : Rapide ; après avoir attaqué, repousse sa cible d\'une case (pas un pion Ancré adverse)', () => {
    let e = positionVide('combat');
    const chevalier = poser(e, 'renanda-chevalier', 0, 3, 1);
    expect(chevalier).toMatchObject({ atk: 2, pv: 4, motsCles: ['Rapide'] });
    const cible = poser(e, 'universelles-mercenaire', 1, 3, 4);
    fixerStats(e, cible, { pv: 5 });
    // Rapide : son déplacement ne compte pas dans la limite du tour.
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: chevalier.uid, vers: { x: 3, y: 3 } });
    expect(e.pionsDeplaces).not.toContain(chevalier.uid);
    let r = jouer(e, { type: 'attaquer', joueur: 0, pion: chevalier.uid, cible: { pion: cible.uid } });
    expect(pion(r, cible.uid)).toMatchObject({ x: 3, y: 5, pv: 3 });

    // Contre un obstacle, la cible reste en place.
    const e2 = positionVide('combat');
    const c2 = poser(e2, 'renanda-chevalier', 0, 3, 3);
    const v2 = poser(e2, 'universelles-mercenaire', 1, 3, 4);
    fixerStats(e2, v2, { pv: 5 });
    poser(e2, 'universelles-mercenaire', 1, 3, 5);
    r = jouer(e2, { type: 'attaquer', joueur: 0, pion: c2.uid, cible: { pion: v2.uid } });
    expect(pion(r, v2.uid)).toMatchObject({ x: 3, y: 4, pv: 3 });

    // Ancré : un pion adverse Ancré n'est pas repoussé.
    const e3 = positionVide('combat');
    const c3 = poser(e3, 'renanda-chevalier', 0, 3, 3);
    const v3 = poser(e3, 'universelles-mercenaire', 1, 3, 4);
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
    const passant = poser(e, 'universelles-mercenaire', 0, 1, 2);
    fixerStats(e, passant, { pv: 5 });
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: attaquant.uid, cible: { pion: guerrier.uid } });
    expect(pion(e, guerrier.uid)).toBeUndefined();
    // Le propriétaire du Roublard choisit : toute case libre hors des zones de déploiement, la sienne comprise.
    expect(e.decision).toMatchObject({ joueur: 1 });
    expect(e.decision!.options).toHaveLength(32 - 2);
    option(e, { case: { x: 3, y: 4 } });
    e = choisir(e, option(e, { case: { x: 1, y: 3 } }));
    expect(e.pieges).toEqual([expect.objectContaining({ x: 1, y: 3, type: 'bombe', proprietaire: 1 })]);
    // Le premier pion qui y entre subit 3 dégâts et le piège disparaît.
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: passant.uid, vers: { x: 1, y: 3 } });
    expect(pion(e, passant.uid)!.pv).toBe(2);
    expect(e.pieges).toEqual([]);
  });

  it('renanda-archer (Arquebusier de la Baie) : Double attaque ; peut se déplacer d\'une case après avoir attaqué, sans compter dans les 3 déplacements', () => {
    let e = positionVide('combat');
    const archer = poser(e, 'renanda-archer', 0, 3, 2);
    expect(archer).toMatchObject({ atk: 2, pv: 1, motsCles: ['Double attaque'] });
    const cible = poser(e, 'universelles-mercenaire', 1, 3, 6);
    fixerStats(e, cible, { pv: 10 });
    const autres = [0, 1, 2].map((x) => poser(e, 'universelles-mercenaire', 0, x, 0));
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
  });

  it('renanda-mecanicienne-de-bord (Mécanicienne de bord) : actif, déplace d\'une case un pion ou un Empereur allié, où qu\'il soit', () => {
    let e = positionVide('actifs');
    const meca = poser(e, 'renanda-mecanicienne-de-bord', 0, 3, 3);
    expect(meca).toMatchObject({ atk: 1, pv: 1 });
    const allie = poser(e, 'universelles-mercenaire', 0, 6, 5); // loin : pas de limite de portée
    const empereur = poser(e, 'empereur', 0, 0, 0, 'vrai');
    const adverse = poser(e, 'universelles-mercenaire', 1, 3, 4);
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

  it('renanda-danseuse-mecanique (Danseuse mécanique) : Rapide ; saute et attaque en L par-dessus les pions ; peut se déplacer après avoir attaqué', () => {
    let e = positionVide('combat');
    const danseuse = poser(e, 'renanda-danseuse-mecanique', 0, 3, 1);
    expect(danseuse).toMatchObject({ atk: 3, pv: 2, motsCles: ['Rapide'] });
    for (const [x, y] of [[2, 1], [4, 1], [3, 0], [4, 2], [2, 2]]) poser(e, 'universelles-mercenaire', 0, x, y);
    const voisin = poser(e, 'universelles-mercenaire', 1, 3, 2); // au contact : hors de sa portée en L
    const cible = poser(e, 'universelles-mercenaire', 1, 4, 3); // à un saut de cavalier, derrière des pions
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

  it('renanda-bombe-vivante (Bombe vivante) : actif, se détruit ; à sa mort, 3 dégâts sur les 8 cases autour, Empereurs compris', () => {
    let e = positionVide('actifs');
    const bombe = poser(e, 'renanda-bombe-vivante', 0, 3, 3);
    expect(bombe).toMatchObject({ atk: 1, pv: 1 });
    const diag = poser(e, 'universelles-mercenaire', 1, 4, 4);
    const allie = poser(e, 'universelles-mercenaire', 0, 3, 2);
    const loin = poser(e, 'universelles-mercenaire', 1, 3, 5);
    const empereur = poser(e, 'empereur', 1, 2, 3, 'faux');
    for (const p of [diag, allie, loin]) fixerStats(e, p, { pv: 5 });
    e = jouer(e, { type: 'activer', joueur: 0, source: bombe.uid });
    expect(pion(e, bombe.uid)).toBeUndefined();
    expect(pion(e, diag.uid)!.pv).toBe(2);
    expect(pion(e, allie.uid)!.pv).toBe(2);
    expect(pion(e, loin.uid)!.pv).toBe(5);
    expect(pion(e, empereur.uid)!.pv).toBe(2);
  });

  it('renanda-tourelle (Canon de guerre) : Explosif, 4 ATK, 1 case de côté, portée 4 V ; ce n\'est plus un pion bâtiment', () => {
    let e = positionVide('combat');
    const tourelle = poser(e, 'renanda-tourelle', 0, 3, 1);
    expect(tourelle).toMatchObject({ atk: 4, pv: 2, motsCles: ['Explosif'] });
    expect(tourelle.types).not.toContain('Pion bâtiment');
    expect(deplacementsPossibles(e, tourelle.uid).map((c) => `${c.x},${c.y}`).sort()).toEqual(['2,1', '4,1']);
    const cible = poser(e, 'universelles-mercenaire', 1, 3, 5);
    const voisin = poser(e, 'universelles-mercenaire', 1, 2, 5);
    const allie = poser(e, 'universelles-mercenaire', 0, 4, 5);
    for (const p of [cible, voisin, allie]) fixerStats(e, p, { pv: 10 });
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: tourelle.uid, cible: { pion: cible.uid } });
    expect([cible, voisin, allie].map((p) => pion(e, p.uid)!.pv)).toEqual([6, 6, 6]);
  });

  it('renanda-abordeur (Abordeur) : Rapide ; chacune de ses attaques repousse sa cible de 3 cases', () => {
    let e = positionVide('combat');
    const abordeur = poser(e, 'renanda-abordeur', 0, 6, 1);
    expect(abordeur).toMatchObject({ atk: 1, pv: 6, motsCles: ['Rapide'] });
    for (const x of [0, 1, 2]) e = jouer(e, { type: 'deplacer', joueur: 0, pion: poser(e, 'universelles-mercenaire', 0, x, 0).uid, vers: { x, y: 1 } });
    // Rapide : il se déplace encore (3 cases de côté), hors de la limite du tour.
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: abordeur.uid, vers: { x: 3, y: 1 } });
    expect(pion(e, abordeur.uid)).toMatchObject({ x: 3, y: 1 });
    expect(e.pionsDeplaces).not.toContain(abordeur.uid);
    const cible = poser(e, 'universelles-mercenaire', 1, 3, 3);
    fixerStats(e, cible, { pv: 5 });
    const r = jouer(e, { type: 'attaquer', joueur: 0, pion: abordeur.uid, cible: { pion: cible.uid } });
    expect(pion(r, cible.uid)).toMatchObject({ x: 3, y: 6, pv: 4 });

    // Arrêtée devant un obstacle.
    poser(e, 'universelles-mercenaire', 1, 3, 5);
    const r2 = jouer(e, { type: 'attaquer', joueur: 0, pion: abordeur.uid, cible: { pion: cible.uid } });
    expect(pion(r2, cible.uid)).toMatchObject({ x: 3, y: 4, pv: 4 });
  });

  it('renanda-grappin (Sirène de l\'Océan Nash) : Magnétique ; actif, attire vers elle un pion adverse en ligne droite à 3 cases ou moins', () => {
    let e = positionVide('actifs');
    const grappin = poser(e, 'renanda-grappin', 0, 3, 2);
    expect(grappin).toMatchObject({ atk: 1, pv: 3, motsCles: ['Magnétique'] });
    const proie = poser(e, 'universelles-mercenaire', 1, 3, 5);
    const cote = poser(e, 'universelles-mercenaire', 1, 6, 2);
    poser(e, 'universelles-mercenaire', 1, 0, 5); // hors ligne
    expect(estImmobilise(e, pion(e, proie.uid)!)).toBe(false);
    e = jouer(e, { type: 'activer', joueur: 0, source: grappin.uid });
    expect(e.decision?.options).toHaveLength(2);
    e = choisir(e, option(e, { pion: proie.uid }));
    expect(pion(e, proie.uid)).toMatchObject({ x: 3, y: 3 });
    expect(pion(e, cote.uid)).toMatchObject({ x: 6, y: 2 });
    // Magnétique : le pion adverse amené à son contact ne peut plus se déplacer.
    expect(estImmobilise(e, pion(e, proie.uid)!)).toBe(true);

    // À 4 cases, hors d'atteinte : actif refusé.
    const e2 = positionVide('actifs');
    const g2 = poser(e2, 'renanda-grappin', 0, 3, 2);
    poser(e2, 'universelles-mercenaire', 1, 3, 6);
    refus(e2, { type: 'activer', joueur: 0, source: g2.uid });
  });

  it('renanda-contrebandiere (Contrebandière) : Camouflage ; actif, échange une carte de sa main contre une carte au hasard de la main adverse', () => {
    let e = positionVide('actifs');
    const contre = poser(e, 'renanda-contrebandiere', 0, 3, 3);
    expect(contre.motsCles).toContain('Camouflage');
    e.joueurs[0].main = [{ uid: 'a', modele: 'renanda-bombe' }, { uid: 'b', modele: 'renanda-dynamite' }];
    e.joueurs[1].main = [{ uid: 'c', modele: 'renanda-telepherique' }];
    e = jouer(e, { type: 'activer', joueur: 0, source: contre.uid });
    e = choisir(e, option(e, { carte: 'a' }));
    expect(e.joueurs[0].main.map((c) => c.uid).sort()).toEqual(['b', 'c']);
    expect(e.joueurs[1].main.map((c) => c.uid)).toEqual(['a']);

    // Camouflage : un sort adverse ne peut pas la cibler.
    let e2 = positionVide('jeu');
    const cachee = poser(e2, 'renanda-contrebandiere', 1, 3, 4);
    const visible = poser(e2, 'universelles-mercenaire', 1, 5, 4);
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
    const allie = poser(e, 'universelles-mercenaire', 0, 3, 1);
    poser(e, 'universelles-mercenaire', 1, 3, 6);
    const dessus = e.decks.hera[0];
    const main = e.joueurs[0].main.length;
    e = jouerCarte(e, 'renanda-poudre-noire');
    e = choisir(e, option(e, { deck: 'hera' }));
    expect(pion(e, allie.uid)!.atk).toBe(4);
    expect(pion(e, allie.uid)!.base.atk).toBe(4); // permanent
    expect(e.joueurs[0].main).toHaveLength(main + 1); // une carte piochée (la Poudre noire, donnée puis jouée, ne compte pas)
    expect(e.joueurs[0].main.at(-1)).toEqual(dessus);
  });

  it('renanda-bombe (Bombe) : piège Bombe hors des zones de déploiement, 3 dégâts au premier pion qui y entre', () => {
    let e = positionVide('jeu');
    e = jouerCarte(e, 'renanda-bombe');
    expect(e.decision!.options).toHaveLength(32); // rangées 3 à 6 seulement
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
    const a = poser(e, 'universelles-mercenaire', 1, 3, 4);
    const b = poser(e, 'universelles-mercenaire', 1, 3, 5);
    const c = poser(e, 'universelles-mercenaire', 1, 6, 6);
    const ancre = poser(e, 'universelles-mercenaire', 1, 1, 3);
    ancre.base.motsCles.push('Ancré');
    const allie = poser(e, 'universelles-mercenaire', 0, 5, 3);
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
    const allie = poser(e, 'universelles-mercenaire', 0, 3, 1); // déplacement 2 V
    poser(e, 'universelles-mercenaire', 0, 3, 2);
    const main = e.joueurs[0].main.length;
    e = jouerCarte(e, 'renanda-harnais-volant');
    e = choisir(e, option(e, { pion: allie.uid }));
    e = choisir(e, option(e, { deck: 'filitus' }));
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

  it('renanda-baril-de-peste (Poison) : 1 dégât à un pion ou à un Empereur ; s\'il a visé un Empereur, le sort revient en main à la fin du tour', () => {
    const depart = positionVide('jeu');
    const soldat = poser(depart, 'universelles-mercenaire', 1, 3, 5);
    const empereur = poser(depart, 'empereur', 1, 4, 7, 'vrai');
    const poisons = (e: Etat, ou: 'main' | 'cimetiere') => e.joueurs[0][ou].filter((c) => c.modele === 'renanda-baril-de-peste').length;

    // Sur un pion : le sort reste au cimetière.
    let e = jouerCarte(structuredClone(depart), 'renanda-baril-de-peste');
    expect(e.decision!.options).toHaveLength(2);
    e = choisir(e, option(e, { pion: soldat.uid }));
    expect(pion(e, soldat.uid)!.pv).toBe(1);
    e = jusqua(e, 'pioche', 1);
    expect([poisons(e, 'main'), poisons(e, 'cimetiere')]).toEqual([0, 1]);

    // Sur un Empereur : au cimetière pendant le tour, de retour en main à la fin du tour.
    e = jouerCarte(structuredClone(depart), 'renanda-baril-de-peste');
    e = choisir(e, option(e, { pion: empereur.uid }));
    expect(pion(e, empereur.uid)!.pv).toBe(4);
    expect([poisons(e, 'main'), poisons(e, 'cimetiere')]).toEqual([0, 1]);
    e = jusqua(e, 'pioche', 1);
    expect([poisons(e, 'main'), poisons(e, 'cimetiere')]).toEqual([1, 0]);
    // Il se rejoue au tour suivant, et ne revient qu'une fois par lancer.
    e = jusqua(e, 'pioche', 0);
    expect([poisons(e, 'main'), poisons(e, 'cimetiere')]).toEqual([1, 0]);
  });

  it('renanda-treuil-du-port (Kraken) : production 1 / 2 / 3 faveurs Renanda ; actif, attire ou repousse de 2 cases un pion de sa colonne', () => {
    expect(production('renanda-treuil-du-port', 1)).toEqual({ dollars: 0, renanda: 1 });
    expect(production('renanda-treuil-du-port', 3)).toEqual({ dollars: 0, renanda: 3 });
    let e = positionVide('actifs');
    const treuil = poserBatiment(e, 'renanda-treuil-du-port', 0, 2);
    const cible = poser(e, 'universelles-mercenaire', 1, 2, 4);
    poser(e, 'universelles-mercenaire', 1, 3, 4); // autre colonne
    const avant = e;
    e = jouer(e, { type: 'activer', joueur: 0, source: treuil.uid });
    expect(e.decision!.options).toHaveLength(2); // vers votre camp ou vers le camp adverse
    e = choisir(e, option(e, { choix: 'Vers le camp adverse' }));
    expect(pion(e, cible.uid)).toMatchObject({ x: 2, y: 6 });
    e = jouer(avant, { type: 'activer', joueur: 0, source: treuil.uid });
    e = choisir(e, option(e, { choix: 'Vers votre camp' }));
    expect(pion(e, cible.uid)).toMatchObject({ x: 2, y: 2 });
  });

  it('renanda-batterie-cotiere (Bateau pirate) : production 1 / 2 / 3 faveurs Renanda ; actif, 1 dégât au premier pion adverse de sa colonne', () => {
    expect(production('renanda-batterie-cotiere', 2)).toEqual({ dollars: 0, renanda: 2 });
    let e = positionVide('actifs');
    const batterie = poserBatiment(e, 'renanda-batterie-cotiere', 0, 2);
    const allie = poser(e, 'universelles-mercenaire', 0, 2, 1);
    const premier = poser(e, 'universelles-mercenaire', 1, 2, 3);
    const second = poser(e, 'universelles-mercenaire', 1, 2, 6);
    const ailleurs = poser(e, 'universelles-mercenaire', 1, 3, 2);
    e = jouer(e, { type: 'activer', joueur: 0, source: batterie.uid });
    expect([allie, premier, second, ailleurs].map((p) => pion(e, p.uid)!.pv)).toEqual([2, 1, 2, 2]);

    // Aucun pion adverse dans la colonne : actif refusé.
    const e2 = positionVide('actifs');
    const b2 = poserBatiment(e2, 'renanda-batterie-cotiere', 0, 2);
    poser(e2, 'universelles-mercenaire', 1, 3, 3);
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
    expect(e.decision!.options).toHaveLength(32); // toute case libre hors des zones de déploiement
    e = choisir(e, option(e, { case: { x: 1, y: 4 } }));
    expect(e.pieges).toEqual([expect.objectContaining({ x: 1, y: 4, type: 'bombe', proprietaire: 0 })]);
  });

  it('renanda-salle-des-machines (Baie des confédérés) : 1 reroll au début du tour ; actif, un pion allié utilise son actif une seconde fois', () => {
    expect(production('renanda-salle-des-machines', 3)).toEqual({ dollars: 0, renanda: 0, rerolls: 1 });
    let e = positionVide('actifs');
    const salle = poserBatiment(e, 'renanda-salle-des-machines', 0, 0);
    const meca = poser(e, 'renanda-mecanicienne-de-bord', 0, 3, 3);
    const a = poser(e, 'universelles-mercenaire', 0, 4, 3);
    const b = poser(e, 'universelles-mercenaire', 0, 2, 3);
    e = jouer(e, { type: 'activer', joueur: 0, source: meca.uid });
    e = choisir(e, option(e, { pion: a.uid }));
    e = choisir(e, option(e, { case: { x: 5, y: 3 } }));
    expect(raisonNePeutPasActiver(e, meca.uid)).not.toBeNull(); // actif déjà utilisé
    e = jouer(e, { type: 'activer', joueur: 0, source: salle.uid });
    // Seule la Mécanicienne a un actif : choisie d'office. Restent le pion à déplacer et sa case.
    e = choisir(e, option(e, { pion: b.uid }));
    e = choisir(e, option(e, { case: { x: 1, y: 3 } }));
    expect(pion(e, b.uid)).toMatchObject({ x: 1, y: 3 });
    expect(pion(e, a.uid)).toMatchObject({ x: 5, y: 3 });
  });

  it('renanda-chantier-naval (Citadelle des Nuages) : production 1 / 2 / 3 $ ; actif, un pion allié gagne Vol jusqu\'à votre prochain tour', () => {
    expect(production('renanda-chantier-naval', 2)).toEqual({ dollars: 2, renanda: 0 });
    let e = positionVide('actifs');
    const chantier = poserBatiment(e, 'renanda-chantier-naval', 0, 4);
    const allie = poser(e, 'universelles-mercenaire', 0, 0, 2); // hors de la colonne du bâtiment : n'importe quel pion allié
    const autre = poser(e, 'universelles-mercenaire', 0, 5, 2);
    poser(e, 'universelles-mercenaire', 1, 4, 5);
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
