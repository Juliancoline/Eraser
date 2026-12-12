// Un test par carte rare et épique du deck Renanda : l'effet traduit (data/effets/renanda.json) fait ce que dit le texte.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import {
  appliquer, casesDePose, ciblesPossibles, deplacementsMax, deplacementsPossibles, limiteActifs, raisonNePeutPasActiver, raisonNePeutPasAttaquer,
} from '../../src/moteur/partie.ts';
import { evenementsPour, vuePour } from '../../src/moteur/vue.ts';
import { DECKS, ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Case, Etat, IdJoueur, Phase } from '../../src/moteur/types.ts';
import { choisir, donnerCarte, fixerStats, jouer, option, pion, poser, poserBatiment, positionVide } from '../aide.ts';

/** Fait avancer la partie (pioche, production, passer) jusqu'à la phase demandée du joueur demandé. */
function jusqua(e: Etat, phase: Phase, joueur: IdJoueur): Etat {
  for (let garde = 0; garde < 40; garde++) {
    if (e.phase === phase && e.joueurActif === joueur && !e.decision) return e;
    if (e.decision) throw new Error(`Choix inattendu : ${e.decision.consigne}`);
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
function jouerCarte(e: Etat, id: string, extra: { case?: Case; colonne?: number; x?: number } = {}): Etat {
  for (const d of DECKS) e.joueurs[0].faveurs[d] += 10;
  e.joueurs[0].dollars += 10;
  const uid = donnerCarte(e, 0, id);
  return jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, ...extra });
}

/** Joue une carte de pion du joueur 0 sur une case et renvoie aussi les événements. */
function jouerAvecCarte(e: Etat, id: string, c: Case) {
  for (const d of DECKS) e.joueurs[0].faveurs[d] += 10;
  const uid = donnerCarte(e, 0, id);
  return appliquer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: c });
}

/** Production d'un bâtiment du joueur 0 au début de son tour suivant (premier deck proposé si la production est au choix). */
function production(id: string, niveau: 1 | 2 | 3): { dollars: number } & Record<string, number> {
  let e = positionVide('actifs');
  poserBatiment(e, id, 0, 4, niveau);
  e = jusqua(e, 'actifs', 1);
  const avant = { dollars: e.joueurs[0].dollars, ...e.joueurs[0].faveurs };
  e = jusqua(e, 'jeu', 0);
  const apres = { dollars: e.joueurs[0].dollars - 1, ...e.joueurs[0].faveurs }; // +1 $ de gain de début de tour
  const gains: Record<string, number> = {};
  for (const [k, v] of Object.entries(apres)) if (v !== avant[k as keyof typeof avant]) gains[k] = v - avant[k as keyof typeof avant];
  return { dollars: 0, ...gains };
}

const refus = (e: Etat, a: Action) => expect(() => appliquer(e, a)).toThrow(ErreurRegle);
const cle = (c: Case) => `${c.x},${c.y}`;

describe('Renanda : cartes rares', () => {
  it('renanda-belier-a-vapeur (Canon supérieur) : Double attaque et Rapide, portée 4 V', () => {
    let e = positionVide('combat');
    const canon = poser(e, 'renanda-belier-a-vapeur', 0, 1, 1);
    expect(canon).toMatchObject({ atk: 3, pv: 3 });
    expect(canon.motsCles).toEqual(expect.arrayContaining(['Double attaque', 'Rapide']));
    const cible = poser(e, 'universelles-mercenaire', 1, 3, 5);
    fixerStats(e, cible, { pv: 10 });
    // Rapide : 2 cases de côté, sans compter dans la limite du tour.
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: canon.uid, vers: { x: 3, y: 1 } });
    expect(e.pionsDeplaces).not.toContain(canon.uid);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: canon.uid, cible: { pion: cible.uid } },
      { type: 'attaquer', joueur: 0, pion: canon.uid, cible: { pion: cible.uid } });
    expect(pion(e, cible.uid)).toMatchObject({ x: 3, y: 5, pv: 4 }); // plus de poussée
    refus(e, { type: 'attaquer', joueur: 0, pion: canon.uid, cible: { pion: cible.uid } });
  });

  it('renanda-grenouille-mecanique (Le pirate aux fleurs) : après son attaque, il passe sur la case opposée de sa cible si elle est libre', () => {
    const attaque = (cx: number, cy: number, pv: number, obstacle?: Case) => {
      let e = positionVide('combat');
      const pirate = poser(e, 'renanda-grenouille-mecanique', 0, 3, 3);
      expect(pirate).toMatchObject({ atk: 4, pv: 3 });
      const cible = poser(e, 'universelles-mercenaire', 1, cx, cy);
      fixerStats(e, cible, { pv });
      if (obstacle) poser(e, 'universelles-mercenaire', 1, obstacle.x, obstacle.y);
      e = jouer(e, { type: 'attaquer', joueur: 0, pion: pirate.uid, cible: { pion: cible.uid } });
      return { ici: cle(pion(e, pirate.uid)!), pvCible: pion(e, cible.uid)?.pv };
    };
    expect(attaque(3, 4, 10)).toEqual({ ici: '3,5', pvCible: 6 }); // de l'autre côté de sa cible
    expect(attaque(4, 4, 10)).toEqual({ ici: '5,5', pvCible: 6 }); // en diagonale aussi
    expect(attaque(3, 4, 10, { x: 3, y: 5 })).toEqual({ ici: '3,3', pvCible: 6 }); // case opposée occupée : il reste en place
    expect(attaque(3, 4, 2)).toEqual({ ici: '3,5', pvCible: undefined }); // même si sa cible en meurt

    // Au bord du plateau, pas de case opposée.
    let b = positionVide('combat');
    const p2 = poser(b, 'renanda-grenouille-mecanique', 0, 1, 3);
    const c2 = poser(b, 'universelles-mercenaire', 1, 0, 3);
    b = jouer(b, { type: 'attaquer', joueur: 0, pion: p2.uid, cible: { pion: c2.uid } });
    expect(pion(b, p2.uid)).toMatchObject({ x: 1, y: 3 });
  });

  it('renanda-ferrailleur (Le Sinathesïa) : Blindé ; vos pions peuvent être déployés sur les cases adjacentes au Sinathesïa', () => {
    let e = positionVide('jeu');
    const merc = modele('universelles-mercenaire');
    expect(casesDePose(e, 0, merc).map(cle)).not.toContain('3,5');
    const ferrailleur = poser(e, 'renanda-ferrailleur', 0, 3, 4);
    expect(ferrailleur).toMatchObject({ atk: 0, pv: 5, motsCles: ['Blindé'] });
    expect(ferrailleur.types).toContain('Pion bâtiment');
    expect(ferrailleur.deplacement.cases).toBe(1);
    poser(e, 'renanda-ferrailleur', 1, 6, 4); // celui de l'adversaire ne donne rien au joueur 0
    const cases = casesDePose(e, 0, merc).map(cle);
    expect(cases).toEqual(expect.arrayContaining(['3,5', '3,3', '2,4', '4,4']));
    expect(cases).not.toContain('4,5'); // diagonale
    expect(cases).not.toContain('5,4'); // à côté du Sinathesïa adverse
    e = jouerCarte(e, 'universelles-mercenaire', { case: { x: 3, y: 5 } });
    expect(e.pions.some((p) => p.modele === 'universelles-mercenaire' && p.x === 3 && p.y === 5 && p.proprietaire === 0)).toBe(true);

    // Blindé : 2 dégâts réduits à 1.
    let b = positionVide('combat');
    const f2 = poser(b, 'renanda-ferrailleur', 0, 3, 3);
    const attaquant = poser(b, 'universelles-mercenaire', 1, 3, 4);
    b.joueurActif = 1;
    b = jouer(b, { type: 'attaquer', joueur: 1, pion: attaquant.uid, cible: { pion: f2.uid } });
    expect(pion(b, f2.uid)!.pv).toBe(4);
  });

  it('renanda-navigatrice-des-brumes (Sieg Korvin) : Double attaque et Rapide ; peut se déplacer après avoir attaqué', () => {
    let e = positionVide('combat');
    const sieg = poser(e, 'renanda-navigatrice-des-brumes', 0, 3, 3);
    expect(sieg).toMatchObject({ atk: 5, pv: 3 });
    expect(sieg.motsCles).toEqual(expect.arrayContaining(['Double attaque', 'Rapide']));
    const a = poser(e, 'universelles-mercenaire', 1, 3, 4);
    const b = poser(e, 'universelles-mercenaire', 1, 5, 6);
    for (const p of [a, b]) fixerStats(e, p, { pv: 20 });
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: sieg.uid, cible: { pion: a.uid } });
    // Il a attaqué : il se déplace quand même (3 cases en diagonale), hors de la limite du tour, puis attaque de nouveau.
    refus(e, { type: 'deplacer', joueur: 0, pion: sieg.uid, vers: { x: 3, y: 5 } }); // pas en ligne droite
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: sieg.uid, vers: { x: 5, y: 5 } });
    expect(e.pionsDeplaces).not.toContain(sieg.uid);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: sieg.uid, cible: { pion: b.uid } });
    expect([a, b].map((p) => pion(e, p.uid)!.pv)).toEqual([15, 15]);
    expect(raisonNePeutPasAttaquer(e, pion(e, sieg.uid)!)).not.toBeNull();
  });

  it('renanda-cavalier-mutagene (Vasile Davorin) : deux actifs, un seul par tour : infecter une case, ou poser un piège Bombe', () => {
    const depart = positionVide('actifs');
    const vasile = poser(depart, 'renanda-cavalier-mutagene', 0, 3, 1);
    expect(vasile).toMatchObject({ atk: 1, pv: 3 });
    expect(vasile.types).toContain('Corrompu');

    let e = jouer(depart, { type: 'activer', joueur: 0, source: vasile.uid, capacite: 0 });
    expect(e.decision!.options).toHaveLength(32); // toute case hors des zones de déploiement
    e = choisir(e, option(e, { case: { x: 4, y: 4 } }));
    expect(e.casesInfectees).toContainEqual({ x: 4, y: 4 });
    // Un seul des deux actifs par tour.
    expect(raisonNePeutPasActiver(e, vasile.uid, 1)).not.toBeNull();
    refus(e, { type: 'activer', joueur: 0, source: vasile.uid, capacite: 1 });

    e = jouer(depart, { type: 'activer', joueur: 0, source: vasile.uid, capacite: 1 });
    e = choisir(e, option(e, { case: { x: 2, y: 3 } }));
    expect(e.pieges).toEqual([expect.objectContaining({ x: 2, y: 3, type: 'bombe', proprietaire: 0 })]);
    expect(e.casesInfectees).toEqual([]);
    refus(e, { type: 'activer', joueur: 0, source: vasile.uid, capacite: 0 });
  });

  it('renanda-scaphandrier (Ymrid, premier Huvry\'Or) : en arrivant sur la dernière rangée, +15 ATK et +15 PV, une seule fois', () => {
    let e = positionVide('combat');
    const ymrid = poser(e, 'renanda-scaphandrier', 0, 3, 5);
    expect(ymrid).toMatchObject({ atk: 2, pv: 2, motsCles: [] });
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: ymrid.uid, vers: { x: 3, y: 6 } });
    expect(pion(e, ymrid.uid)).toMatchObject({ atk: 2, pv: 2 }); // avant-dernière rangée : rien
    const p = pion(e, ymrid.uid)!;
    p.aBouge = false; e.pionsDeplaces = [];
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: ymrid.uid, vers: { x: 3, y: 7 } });
    expect(pion(e, ymrid.uid)).toMatchObject({ atk: 17, pv: 17, pvMax: 17 });
    // Il en sort et y revient : pas de second bonus.
    const q = pion(e, ymrid.uid)!;
    q.y = 6; q.aBouge = false; e.pionsDeplaces = [];
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: ymrid.uid, vers: { x: 3, y: 7 } });
    expect(pion(e, ymrid.uid)).toMatchObject({ atk: 17, pv: 17 });

    // Pour le joueur 1, la dernière rangée est celle du joueur 0.
    let b = positionVide('combat');
    const y2 = poser(b, 'renanda-scaphandrier', 1, 3, 1);
    b.joueurActif = 1;
    b = jouer(b, { type: 'deplacer', joueur: 1, pion: y2.uid, vers: { x: 3, y: 0 } });
    expect(pion(b, y2.uid)).toMatchObject({ atk: 17, pv: 17 });
  });

  it('renanda-rail (Nouveau départ) : chaque joueur défausse sa main et pioche cinq cartes de decks tirés au hasard', () => {
    let e = positionVide('jeu');
    e.joueurs[0].main = [{ uid: 'a', modele: 'renanda-bombe' }, { uid: 'b', modele: 'renanda-dynamite' }];
    e.joueurs[1].main = [{ uid: 'c', modele: 'renanda-telepherique' }];
    e.joueurs[0].cimetiere = []; e.joueurs[1].cimetiere = [];
    const cartes = DECKS.reduce((n, d) => n + e.decks[d].length, 0);
    e = jouerCarte(e, 'renanda-rail');
    expect(e.decision).toBeNull(); // aucun choix : les decks sont tirés au hasard
    expect(e.joueurs[0].main).toHaveLength(5);
    expect(e.joueurs[1].main).toHaveLength(5);
    expect(e.joueurs[0].main.map((c) => c.uid)).not.toEqual(expect.arrayContaining(['a']));
    expect(e.joueurs[0].cimetiere.map((c) => c.uid)).toEqual(expect.arrayContaining(['a', 'b']));
    expect(e.joueurs[0].cimetiere).toHaveLength(3); // sa main et le sort lui-même
    expect(e.joueurs[1].cimetiere.map((c) => c.uid)).toEqual(['c']);
    expect(DECKS.reduce((n, d) => n + e.decks[d].length, 0)).toBe(cartes - 10);

    // Une main vide n'empêche pas de jouer le sort.
    let v = positionVide('jeu');
    v.joueurs[0].main = []; v.joueurs[1].main = [];
    v = jouerCarte(v, 'renanda-rail');
    expect([v.joueurs[0].main.length, v.joueurs[1].main.length]).toEqual([5, 5]);
  });

  it('renanda-dereglement (Dérèglement) : échange votre main avec celle de votre adversaire', () => {
    let e = positionVide('jeu');
    e.joueurs[0].main = [{ uid: 'a', modele: 'renanda-bombe' }, { uid: 'b', modele: 'renanda-dynamite' }];
    e.joueurs[1].main = [{ uid: 'c', modele: 'renanda-telepherique' }];
    e = jouerCarte(e, 'renanda-dereglement');
    expect(e.joueurs[0].main.map((c) => c.uid)).toEqual(['c']);
    expect(e.joueurs[1].main.map((c) => c.uid)).toEqual(['a', 'b']);
  });

  it('renanda-surchauffe (Surchauffe) : X dégâts à un pion ; si X vaut 5 ou plus, aussi aux 4 cases voisines', () => {
    const depart = positionVide('jeu');
    const cible = poser(depart, 'universelles-mercenaire', 1, 3, 4);
    const voisin = poser(depart, 'universelles-mercenaire', 1, 3, 5);
    const allie = poser(depart, 'universelles-mercenaire', 0, 2, 4);
    const diag = poser(depart, 'universelles-mercenaire', 1, 4, 5);
    for (const p of [cible, voisin, allie, diag]) fixerStats(depart, p, { pv: 10 });
    const pvs = (e: Etat) => [cible, voisin, allie, diag].map((p) => pion(e, p.uid)!.pv);

    let e = jouerCarte(structuredClone(depart), 'renanda-surchauffe', { x: 3 });
    expect(e.joueurs[0].faveurs.renanda).toBe(7); // X = 3 payé en faveurs Renanda
    e = choisir(e, option(e, { pion: cible.uid }));
    expect(pvs(e)).toEqual([7, 10, 10, 10]);

    e = jouerCarte(structuredClone(depart), 'renanda-surchauffe', { x: 5 });
    e = choisir(e, option(e, { pion: cible.uid }));
    expect(pvs(e)).toEqual([5, 5, 5, 10]);
  });

  it('renanda-abordage (Inversement) : échange l\'ATK et les PV d\'un pion ; à 0 PV, il meurt', () => {
    const depart = positionVide('jeu');
    const allie = poser(depart, 'universelles-mercenaire', 0, 3, 1);
    fixerStats(depart, allie, { atk: 2, pv: 5 });
    const adverse = poser(depart, 'universelles-mercenaire', 1, 5, 5);
    fixerStats(depart, adverse, { atk: 0, pv: 6 });
    poser(depart, 'empereur', 1, 4, 7, 'vrai'); // un Empereur n'est pas un pion : pas proposé

    let e = jouerCarte(structuredClone(depart), 'renanda-abordage');
    expect(e.decision!.options).toHaveLength(2);
    e = choisir(e, option(e, { pion: allie.uid }));
    expect(pion(e, allie.uid)).toMatchObject({ atk: 5, pv: 2, pvMax: 2 });
    e = jusqua(e, 'jeu', 1);
    expect(pion(e, allie.uid)).toMatchObject({ atk: 5, pv: 2 }); // sans durée

    // Un pion à 0 ATK tombe à 0 PV : il est éliminé.
    e = jouerCarte(structuredClone(depart), 'renanda-abordage');
    e = choisir(e, option(e, { pion: adverse.uid }));
    expect(pion(e, adverse.uid)).toBeUndefined();
  });

  it('renanda-repechage (Repêchage) : ramène un pion allié sur votre zone de déploiement et le soigne entièrement', () => {
    let e = positionVide('jeu');
    const allie = poser(e, 'renanda-chevalier', 0, 4, 5);
    allie.pv = 1;
    e = jouerCarte(e, 'renanda-repechage');
    expect(e.decision!.options.every((o) => 'case' in o && o.case.y <= 1)).toBe(true);
    e = choisir(e, option(e, { case: { x: 2, y: 1 } }));
    expect(pion(e, allie.uid)).toMatchObject({ x: 2, y: 1, pv: 4 });
  });

  it('renanda-chaudiere-centrale (Port des bandits) : production 1 / 2 / 3 $ ; actif, vole 1 $ à votre adversaire', () => {
    expect(production('renanda-chaudiere-centrale', 2)).toEqual({ dollars: 2 });
    let e = positionVide('actifs');
    const port = poserBatiment(e, 'renanda-chaudiere-centrale', 0, 0);
    e.joueurs[0].dollars = 4;
    e.joueurs[1].dollars = 3;
    e = jouer(e, { type: 'activer', joueur: 0, source: port.uid });
    expect([e.joueurs[0].dollars, e.joueurs[1].dollars]).toEqual([5, 2]);
    refus(e, { type: 'activer', joueur: 0, source: port.uid }); // une fois par tour

    // Un adversaire sans dollar : rien à voler, l'actif est refusé.
    const e2 = positionVide('actifs');
    const p2 = poserBatiment(e2, 'renanda-chaudiere-centrale', 0, 0);
    e2.joueurs[1].dollars = 0;
    refus(e2, { type: 'activer', joueur: 0, source: p2.uid });
  });

  it('renanda-port-franc (Port des aventuriers) : production 1 / 2 / 3 faveurs Renanda ; vos pions de sa colonne ont +1 déplacement', () => {
    expect(production('renanda-port-franc', 3)).toEqual({ dollars: 0, renanda: 3 });
    const e = positionVide('combat');
    poserBatiment(e, 'renanda-port-franc', 0, 2);
    const dans = poser(e, 'universelles-mercenaire', 0, 2, 1); // déplacement 2 V
    const hors = poser(e, 'universelles-mercenaire', 0, 3, 3);
    const adverse = poser(e, 'universelles-mercenaire', 1, 2, 6);
    expect(pion(e, dans.uid)!.deplacement.cases).toBe(3);
    expect(pion(e, dans.uid)!.motsCles).not.toContain('Vol');
    expect(pion(e, hors.uid)!.deplacement.cases).toBe(2);
    expect(pion(e, adverse.uid)!.deplacement.cases).toBe(2);
    expect(deplacementsPossibles(e, dans.uid)).toContainEqual({ x: 2, y: 4 });
  });

  it('renanda-phare-des-naufrageurs (Mer des sirènes) : production Renanda ou Khim Tay ; actif, attire de 2 cases un pion adverse de sa colonne, qui perd Camouflage', () => {
    expect(production('renanda-phare-des-naufrageurs', 2)).toEqual({ dollars: 0, renanda: 2 });
    let p = positionVide('actifs');
    poserBatiment(p, 'renanda-phare-des-naufrageurs', 0, 4);
    p = jusqua(p, 'actifs', 1);
    p = jusqua(p, 'production', 0);
    expect(p.productionEnAttente[0].decks).toEqual(['renanda', 'khim_tay']);

    let e = positionVide('actifs');
    const phare = poserBatiment(e, 'renanda-phare-des-naufrageurs', 0, 2);
    const cache = poser(e, 'universelles-mercenaire', 1, 2, 5);
    cache.base.motsCles.push('Camouflage');
    const ailleurs = poser(e, 'universelles-mercenaire', 1, 3, 5);
    fixerStats(e, cache, {});
    e = jouer(e, { type: 'activer', joueur: 0, source: phare.uid }); // seul pion adverse de la colonne
    expect(pion(e, cache.uid)).toMatchObject({ x: 2, y: 3 });
    expect(pion(e, cache.uid)!.motsCles).not.toContain('Camouflage');
    expect(pion(e, ailleurs.uid)).toMatchObject({ x: 3, y: 5 });
    e = jusqua(e, 'combat', 1);
    expect(pion(e, cache.uid)!.motsCles).not.toContain('Camouflage'); // définitivement
  });

  it('renanda-cale-des-pestiferes (Silence) : production Renanda ou Héra ; actif, votre limite de déplacements passe à 6 pendant ce tour', () => {
    expect(production('renanda-cale-des-pestiferes', 1)).toEqual({ dollars: 0, renanda: 1 });
    let e = positionVide('actifs');
    const silence = poserBatiment(e, 'renanda-cale-des-pestiferes', 0, 3);
    expect(deplacementsMax(e, 0)).toBe(3);
    e = jouer(e, { type: 'activer', joueur: 0, source: silence.uid });
    expect(deplacementsMax(e, 0)).toBe(6);
    expect(deplacementsMax(e, 1)).toBe(3);
    e = jusqua(e, 'jeu', 1);
    expect(deplacementsMax(e, 0)).toBe(3); // ce tour seulement

    // En tour libre, l'actif sert avant les déplacements : un quatrième pion se déplace.
    let l = positionVide('jeu', { tourLibre: true });
    l.piocheFaite = true;
    const s2 = poserBatiment(l, 'renanda-cale-des-pestiferes', 0, 3);
    const pions = [0, 1, 2, 4].map((x) => poser(l, 'universelles-mercenaire', 0, x, 0));
    for (const p of pions.slice(0, 3)) l = jouer(l, { type: 'deplacer', joueur: 0, pion: p.uid, vers: { x: p.x, y: 1 } });
    refus(l, { type: 'deplacer', joueur: 0, pion: pions[3].uid, vers: { x: 4, y: 1 } });
    l = jouer(l, { type: 'activer', joueur: 0, source: s2.uid });
    l = jouer(l, { type: 'deplacer', joueur: 0, pion: pions[3].uid, vers: { x: 4, y: 1 } });
    expect(l.pionsDeplaces).toHaveLength(4);
  });

  it('renanda-saboteuse (Errol) : actif utilisable deux fois par tour, pose un piège Bombe sur une case', () => {
    let e = positionVide('actifs', { actifsPionsParTour: 1 });
    const errol = poser(e, 'renanda-saboteuse', 0, 3, 1);
    expect(errol).toMatchObject({ atk: 3, pv: 4, motsCles: [] });
    e = jouer(e, { type: 'activer', joueur: 0, source: errol.uid });
    expect(e.decision!.options).toHaveLength(32); // toute case libre hors des zones de déploiement
    e = choisir(e, option(e, { case: { x: 3, y: 5 } }));
    // Une fois supplémentaire, même avec la règle d'un seul actif de pion par tour.
    e = jouer(e, { type: 'activer', joueur: 0, source: errol.uid });
    expect(e.decision!.options).toHaveLength(31);
    e = choisir(e, option(e, { case: { x: 6, y: 2 } }));
    expect(e.pieges.map(cle).sort()).toEqual(['3,5', '6,2']);
    refus(e, { type: 'activer', joueur: 0, source: errol.uid });
    // Le piège : 3 dégâts.
    const passant = poser(e, 'universelles-mercenaire', 1, 3, 6);
    fixerStats(e, passant, { pv: 10 });
    e = jusqua(e, 'combat', 1);
    e = jouer(e, { type: 'deplacer', joueur: 1, pion: passant.uid, vers: { x: 3, y: 5 } });
    expect(pion(e, passant.uid)!.pv).toBe(7);
  });
});

describe('Renanda : Leopold De Ponce', () => {
  const LEOPOLD = 'renanda-ecureuil-mecanique';
  /** Leopold joué en (3,0), son double en (5,1) ; « vraiSurDouble » : le joueur désigne en secret la case (5,1) comme celle du vrai. */
  function poserLeopold(vraiSurDouble: boolean) {
    let e = positionVide('jeu');
    const adverse = poser(e, 'universelles-mercenaire', 1, 3, 2);
    fixerStats(e, adverse, { pv: 10 });
    e = jouerCarte(e, LEOPOLD, { case: { x: 3, y: 0 } });
    expect(e.decision!.options).toHaveLength(15); // une case libre de la zone de déploiement, au choix
    e = choisir(e, option(e, { case: { x: 5, y: 1 } }));
    expect(e.decision).toMatchObject({ joueur: 0, secret: true });
    expect(e.decision!.options).toEqual([{ case: { x: 3, y: 0 } }, { case: { x: 5, y: 1 } }]);
    const r = appliquer(e, { type: 'choisir', joueur: 0, option: vraiSurDouble ? 1 : 0 });
    e = r.etat;
    const deux = e.pions.filter((p) => p.modele === LEOPOLD);
    expect(deux).toHaveLength(2);
    const vrai = deux.find((p) => !p.leurre)!, faux = deux.find((p) => p.leurre)!;
    return { e, evenements: r.evenements, vrai, faux, adverse };
  }

  it('renanda-ecureuil-mecanique (Leopold De Ponce) : à son arrivée, un faux Leopold arrive aussi ; le joueur choisit en secret lequel est le vrai', () => {
    const { e, vrai, faux } = poserLeopold(true);
    expect(vrai).toMatchObject({ x: 5, y: 1, atk: 4, pv: 3, double: faux.uid });
    expect(faux).toMatchObject({ x: 3, y: 0, atk: 4, pv: 3, double: vrai.uid, carte: null });
    expect(vrai.carte?.modele).toBe(LEOPOLD); // le vrai porte la carte, où qu'il soit
    expect(e.joueurs[0].cimetiere.some((c) => c.modele === LEOPOLD)).toBe(false);
    // L'autre choix : le vrai reste sur la case où la carte a été jouée.
    const autre = poserLeopold(false);
    expect(autre.vrai).toMatchObject({ x: 3, y: 0 });
    expect(autre.faux).toMatchObject({ x: 5, y: 1 });
  });

  it('renanda-ecureuil-mecanique (Leopold De Ponce) : vue filtrée, l\'adversaire ne distingue pas le vrai du faux', () => {
    for (const vraiSurDouble of [true, false]) {
      const { e, evenements, vrai, faux } = poserLeopold(vraiSurDouble);
      const sansLieu = (p: object) => { const { uid: _u, x: _x, y: _y, double: _d, ...reste } = p as Record<string, unknown>; return reste; };
      for (const moi of [1, null] as const) {
        const vus = vuePour(e, moi).pions.filter((p) => p.modele === LEOPOLD);
        expect(vus).toHaveLength(2);
        expect(vus.map((p) => p.leurre)).toEqual(['inconnu', 'inconnu']);
        expect(vus.map((p) => p.carte)).toEqual([null, null]);
        expect(sansLieu(vus[0])).toEqual(sansLieu(vus[1])); // mêmes champs visibles, même nom, mêmes statistiques
        // L'ordre des pions et leurs uid ne dépendent pas du choix : le premier est toujours celui de la carte jouée.
        expect(vus.map((p) => cle(p))).toEqual(['3,0', '5,1']);
        // Le choix secret n'apparaît pas dans les événements de l'adversaire.
        const choix = evenementsPour(evenements, moi).filter((ev) => ev.type === 'choix');
        expect(choix).toEqual([expect.objectContaining({ option: null, secret: true })]);
        expect(JSON.stringify(vuePour(e, moi).decision)).toBe('null');
      }
      // Son propriétaire, lui, sait lequel est le faux et voit son choix.
      const miens = vuePour(e, 0).pions.filter((p) => p.modele === LEOPOLD);
      expect(miens.find((p) => p.uid === faux.uid)!.leurre).toBe(true);
      expect(miens.find((p) => p.uid === vrai.uid)!.leurre).toBeFalsy();
      expect(miens.find((p) => p.uid === vrai.uid)!.carte).not.toBeNull();
      expect(evenementsPour(evenements, 0).find((ev) => ev.type === 'choix')).toMatchObject({ option: { case: vraiSurDouble ? { x: 5, y: 1 } : { x: 3, y: 0 } } });
    }
    // Les deux vues adverses sont les mêmes quel que soit le choix (uid compris).
    const vue = (b: boolean) => JSON.stringify(vuePour(poserLeopold(b).e, 1).pions);
    expect(vue(true)).toBe(vue(false));
    // La partie finie, tout est montré.
    const { e } = poserLeopold(true);
    e.resultat = { vainqueur: 0, raison: 'test' };
    expect(vuePour(e, 1).pions.filter((p) => p.modele === LEOPOLD).map((p) => p.leurre).sort()).toEqual([true, undefined]);
  });

  it('renanda-ecureuil-mecanique (Leopold De Ponce) : le faux attaque et utilise l\'actif comme le vrai ; actif, ils échangent leurs places', () => {
    let { e, vrai, faux, adverse } = poserLeopold(true);
    e = jouer(e, { type: 'passer', joueur: 0 });
    // Le faux inflige de vrais dégâts.
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: faux.uid, cible: { pion: adverse.uid } });
    expect(pion(e, adverse.uid)!.pv).toBe(6);
    // L'actif, depuis le vrai : échange de place (le faux a attaqué, il ne peut plus activer ce tour).
    e = jouer(e, { type: 'passer', joueur: 0 });
    e = jouer(e, { type: 'activer', joueur: 0, source: vrai.uid });
    expect(pion(e, vrai.uid)).toMatchObject({ x: 3, y: 0 });
    expect(pion(e, faux.uid)).toMatchObject({ x: 5, y: 1 });
    expect(vuePour(e, 1).pions.filter((p) => p.modele === LEOPOLD).map((p) => p.leurre)).toEqual(['inconnu', 'inconnu']);

    // L'actif se lance aussi depuis le faux.
    const autre = poserLeopold(false);
    let a = jusqua(autre.e, 'actifs', 0);
    a = jouer(a, { type: 'activer', joueur: 0, source: autre.faux.uid });
    expect(pion(a, autre.faux.uid)).toMatchObject({ x: 3, y: 0 });
    expect(pion(a, autre.vrai.uid)).toMatchObject({ x: 5, y: 1 });
  });

  it('renanda-ecureuil-mecanique (Leopold De Ponce) : le faux disparaît aux premiers dégâts subis ; si le vrai meurt, le faux meurt aussi', () => {
    // Le faux (en 3,0) reçoit 2 dégâts : il disparaît, sans aller au cimetière ; le vrai reste.
    let { e, vrai, faux, adverse } = poserLeopold(true);
    pion(e, adverse.uid)!.y = 1;
    e.phase = 'combat'; e.joueurActif = 1;
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: adverse.uid, cible: { pion: faux.uid } });
    expect(pion(e, faux.uid)).toBeUndefined();
    expect(pion(e, vrai.uid)).toMatchObject({ pv: 3, double: null });
    expect(e.joueurs[0].cimetiere.some((c) => c.modele === LEOPOLD)).toBe(false);
    // Il ne reste qu'un Leopold : l'adversaire le voit comme un pion ordinaire, et son actif n'a plus de double.
    const vu = vuePour(e, 1).pions.find((p) => p.uid === vrai.uid)!;
    expect(vu.leurre).not.toBe('inconnu');
    expect(vu.carte).not.toBeNull();
    e.phase = 'actifs'; e.joueurActif = 0;
    refus(e, { type: 'activer', joueur: 0, source: vrai.uid });

    // Un Bouclier annule les dégâts : le faux reste.
    const b = poserLeopold(true);
    pion(b.e, b.adverse.uid)!.y = 1;
    pion(b.e, b.faux.uid)!.base.motsCles.push('Bouclier');
    fixerStats(b.e, pion(b.e, b.faux.uid)!, {});
    b.e.phase = 'combat'; b.e.joueurActif = 1;
    const eb = jouer(b.e, { type: 'attaquer', joueur: 1, pion: b.adverse.uid, cible: { pion: b.faux.uid } });
    expect(pion(eb, b.faux.uid)).toMatchObject({ pv: 3 });

    // Le vrai meurt (en 3,0 cette fois) : le faux disparaît avec lui, la carte va au cimetière une seule fois.
    const c = poserLeopold(false);
    pion(c.e, c.adverse.uid)!.y = 1;
    fixerStats(c.e, pion(c.e, c.adverse.uid)!, { atk: 10, pv: 10 });
    c.e.phase = 'combat'; c.e.joueurActif = 1;
    const ec = jouer(c.e, { type: 'attaquer', joueur: 1, pion: c.adverse.uid, cible: { pion: c.vrai.uid } });
    expect(ec.pions.filter((p) => p.modele === LEOPOLD)).toEqual([]);
    expect(ec.joueurs[0].cimetiere.filter((x) => x.modele === LEOPOLD)).toHaveLength(1);
  });
});

describe('Renanda : cartes épiques', () => {
  /** Avance comme jusqua(), mais s'arrête dès que la partie est finie. */
  function jusquaFinOu(e: Etat, phase: Phase, joueur: IdJoueur): Etat {
    for (let garde = 0; garde < 40 && !e.resultat; garde++) {
      if (e.phase === phase && e.joueurActif === joueur && !e.decision) return e;
      const j = e.joueurActif;
      const a: Action = e.phase === 'pioche'
        ? (e.pioche ? { type: 'garder_carte', joueur: j, index: 0 } : { type: 'choisir_deck', joueur: j, deck: DECKS.find((d) => e.decks[d].length)! })
        : { type: 'passer', joueur: j };
      e = appliquer(e, a).etat;
    }
    return e;
  }

  it('renanda-meerymah-tueuse-de-dieu (Meerymah, tueuse de dieu) : Camouflage, Bouclier, Rapide ; chaque pion adverse tué lui rend un déplacement et une attaque', () => {
    let e = positionVide('combat');
    const m = poser(e, 'renanda-meerymah-tueuse-de-dieu', 0, 3, 3);
    expect(m).toMatchObject({ atk: 6, pv: 3 });
    expect(m.motsCles).toEqual(expect.arrayContaining(['Camouflage', 'Bouclier', 'Rapide']));
    // Quatre victimes, chacune à un saut de cavalier de la case où elle se trouvera.
    const v1 = poser(e, 'universelles-mercenaire', 1, 4, 5);
    const v2 = poser(e, 'universelles-mercenaire', 1, 6, 6);
    const v3 = poser(e, 'universelles-mercenaire', 1, 2, 7);
    const v4 = poser(e, 'universelles-mercenaire', 1, 6, 5);
    poser(e, 'universelles-mercenaire', 1, 3, 4); // au contact : hors de sa portée en L
    expect(ciblesPossibles(e, m.uid).pions).toEqual([v1.uid]);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: m.uid, cible: { pion: v1.uid } });
    // Elle a attaqué, mais peut encore sauter en L, hors de la limite de déplacements, puis attaquer de nouveau.
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: m.uid, vers: { x: 5, y: 4 } });
    expect(e.pionsDeplaces).not.toContain(m.uid);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: m.uid, cible: { pion: v2.uid } });
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: m.uid, vers: { x: 4, y: 6 } });
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: m.uid, cible: { pion: v3.uid } });
    // Plus de plafond : la troisième élimination donne encore une attaque.
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: m.uid, cible: { pion: v4.uid } });
    expect([v1, v2, v3, v4].map((p) => pion(e, p.uid))).toEqual([undefined, undefined, undefined, undefined]);
    expect(raisonNePeutPasAttaquer(e, pion(e, m.uid)!)).toBeNull();

    // Sans élimination, pas de bonus.
    let s = positionVide('combat');
    const m2 = poser(s, 'renanda-meerymah-tueuse-de-dieu', 0, 3, 3);
    const solide = poser(s, 'universelles-mercenaire', 1, 4, 5);
    fixerStats(s, solide, { pv: 20 });
    s = jouer(s, { type: 'attaquer', joueur: 0, pion: m2.uid, cible: { pion: solide.uid } });
    expect(deplacementsPossibles(s, m2.uid)).toEqual([]);
    expect(raisonNePeutPasAttaquer(s, pion(s, m2.uid)!)).not.toBeNull();
  });

  it('renanda-errol-capitaine-du-leviathan (Désespoir) : son propriétaire gagne la partie au début de son prochain tour, s\'il est encore en jeu', () => {
    let e = positionVide('actifs');
    const desespoir = poser(e, 'renanda-errol-capitaine-du-leviathan', 0, 3, 1);
    expect(desespoir).toMatchObject({ atk: 30, pv: 30 });
    expect(modele('renanda-errol-capitaine-du-leviathan').coutFaveurs).toEqual({ renanda: 30 });
    e = jusqua(e, 'actifs', 1);
    expect(e.resultat).toBeNull(); // rien pendant le tour adverse
    const fin = jusquaFinOu(e, 'jeu', 0);
    expect(fin.resultat).toMatchObject({ vainqueur: 0 });
    expect(fin.phase).toBe('terminee');

    // Éliminé avant son prochain tour : pas de victoire.
    e.pions = e.pions.filter((p) => p.uid !== desespoir.uid);
    const suite = jusquaFinOu(e, 'jeu', 0);
    expect(suite.resultat).toBeNull();
    expect(suite.phase).toBe('jeu');
  });

  it('renanda-rotas-qhat (Rotas Qhat) : Blindé ; après chacun de ses déplacements, repousse d\'une case les pions adverses adjacents', () => {
    let e = positionVide('combat');
    const rotas = poser(e, 'renanda-rotas-qhat', 0, 3, 1);
    expect(rotas).toMatchObject({ atk: 5, pv: 8, motsCles: ['Blindé'] });
    const devant = poser(e, 'universelles-mercenaire', 1, 3, 4);
    const gauche = poser(e, 'universelles-mercenaire', 1, 2, 3);
    const ancre = poser(e, 'universelles-mercenaire', 1, 4, 3);
    ancre.base.motsCles.push('Ancré');
    fixerStats(e, ancre, {});
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: rotas.uid, vers: { x: 3, y: 3 } });
    expect(pion(e, devant.uid)).toMatchObject({ x: 3, y: 5 });
    expect(pion(e, gauche.uid)).toMatchObject({ x: 1, y: 3 });
    expect(pion(e, ancre.uid)).toMatchObject({ x: 4, y: 3 });

    // Blindé : 2 dégâts réduits à 1.
    let b = positionVide('combat');
    const r2 = poser(b, 'renanda-rotas-qhat', 0, 3, 3);
    const attaquant = poser(b, 'universelles-mercenaire', 1, 3, 4);
    b.joueurActif = 1;
    b = jouer(b, { type: 'attaquer', joueur: 1, pion: attaquant.uid, cible: { pion: r2.uid } });
    expect(pion(b, r2.uid)!.pv).toBe(7);
  });

  it('renanda-desespoir (Neona Raxh) : quand vous piochez, 1 dégât à un pion ou Empereur adverse de votre choix ; actif, pioche une carte d\'un deck aléatoire', () => {
    let e = positionVide('actifs');
    const neona = poser(e, 'renanda-desespoir', 0, 3, 1);
    expect(neona).toMatchObject({ atk: 3, pv: 3, motsCles: [] });
    const soldat = poser(e, 'universelles-mercenaire', 1, 3, 5);
    const empereur = poser(e, 'empereur', 1, 4, 7, 'vrai');
    poser(e, 'universelles-mercenaire', 0, 0, 0); // un allié n'est pas proposé
    const main = e.joueurs[0].main.length;
    const cartes = DECKS.reduce((n, d) => n + e.decks[d].length, 0);
    e = jouer(e, { type: 'activer', joueur: 0, source: neona.uid });
    // La carte est piochée sans choix de deck ; reste à choisir qui subit le dégât.
    expect(e.joueurs[0].main).toHaveLength(main + 1);
    expect(DECKS.reduce((n, d) => n + e.decks[d].length, 0)).toBe(cartes - 1);
    expect(e.decision).toMatchObject({ joueur: 0 });
    expect(e.decision!.options).toHaveLength(2);
    e = choisir(e, option(e, { pion: empereur.uid }));
    expect(pion(e, empereur.uid)!.pv).toBe(4);
    expect(pion(e, soldat.uid)!.pv).toBe(2);

    // La pioche du tour compte aussi.
    e = jusqua(e, 'pioche', 0);
    e = jouer(e, { type: 'choisir_deck', joueur: 0, deck: 'hera' }, { type: 'garder_carte', joueur: 0, index: 0 });
    e = choisir(e, option(e, { pion: soldat.uid }));
    expect(pion(e, soldat.uid)!.pv).toBe(1);
  });

  it('renanda-archiviste-chrono (Piston de mort) : Blindé, immobile ; 30 dégâts aux pions adverses adjacents, dès qu\'ils s\'y trouvent', () => {
    // Un pion adverse vient à côté : il meurt aussitôt.
    let e = positionVide('combat');
    const piston = poser(e, 'renanda-archiviste-chrono', 0, 3, 3);
    expect(piston).toMatchObject({ atk: 0, pv: 8, motsCles: ['Blindé'] });
    expect(piston.types).toContain('Pion bâtiment');
    expect(piston.deplacement.cases).toBe(0);
    const marcheur = poser(e, 'universelles-mercenaire', 1, 3, 6);
    fixerStats(e, marcheur, { pv: 25 });
    const diagonale = poser(e, 'universelles-mercenaire', 1, 4, 4); // en diagonale : pas adjacent
    const allie = poser(e, 'universelles-mercenaire', 0, 2, 3);
    const empereur = poser(e, 'empereur', 1, 4, 3, 'faux'); // « pions » : pas les Empereurs
    e.joueurActif = 1;
    e = jouer(e, { type: 'deplacer', joueur: 1, pion: marcheur.uid, vers: { x: 3, y: 4 } });
    expect(pion(e, marcheur.uid)).toBeUndefined();
    expect([diagonale, allie, empereur].map((p) => pion(e, p.uid)!.pv)).toEqual([2, 2, 5]);

    // À la pose du Piston : le pion adverse voisin meurt ; son Bouclier n'arrête que la première instance.
    let p = positionVide('jeu');
    const voisin = poser(p, 'universelles-mercenaire', 1, 3, 2);
    voisin.base.motsCles.push('Bouclier');
    fixerStats(p, voisin, { pv: 25 });
    const r = jouerAvecCarte(p, 'renanda-archiviste-chrono', { x: 3, y: 1 });
    expect(pion(r.etat, voisin.uid)).toBeUndefined();
    const coups = r.evenements.filter((ev) => ev.type === 'degats' && ev.victime === voisin.uid);
    expect(coups).toEqual([expect.objectContaining({ montant: 0, annule: 'Bouclier' }), expect.objectContaining({ montant: 30 })]);

    // Un déplacement forcé qui amène un pion adverse à côté le tue aussi (Jet de vapeur le repousse contre le Piston).
    let f = positionVide('jeu');
    poser(f, 'renanda-archiviste-chrono', 0, 3, 5);
    const pousse = poser(f, 'universelles-mercenaire', 1, 2, 3);
    fixerStats(f, pousse, { pv: 25 });
    f = jouerCarte(f, 'renanda-jet-de-vapeur');
    expect(pion(f, pousse.uid)).toBeUndefined();

    // Blindé : 2 dégâts réduits à 1.
    let b = positionVide('combat');
    const p2 = poser(b, 'renanda-archiviste-chrono', 0, 3, 3);
    const tireur = poser(b, 'renanda-archer', 1, 3, 6);
    b.joueurActif = 1;
    b = jouer(b, { type: 'attaquer', joueur: 1, pion: tireur.uid, cible: { pion: p2.uid } });
    expect(pion(b, p2.uid)!.pv).toBe(7);
  });

  it('renanda-leviathan-d-acier (Ödos - Père des titans) : un seul actif, tous vos pions avancent d\'une case et tous les pions adverses reculent d\'une case', () => {
    let e = positionVide('actifs');
    const odos = poser(e, 'renanda-leviathan-d-acier', 0, 3, 1);
    expect(odos).toMatchObject({ atk: 6, pv: 6 });
    expect(modele('renanda-leviathan-d-acier').capacites.filter((c) => c.declencheur === 'actif')).toHaveLength(1);
    const allie = poser(e, 'universelles-mercenaire', 0, 1, 2);
    const face = poser(e, 'universelles-mercenaire', 1, 1, 3); // juste devant l'allié : il recule d'abord
    const bord = poser(e, 'universelles-mercenaire', 1, 5, 7); // au bord : ne peut pas reculer
    const ancre = poser(e, 'universelles-mercenaire', 1, 6, 4);
    ancre.base.motsCles.push('Ancré');
    fixerStats(e, ancre, {});
    const bloque = poser(e, 'universelles-mercenaire', 0, 6, 3); // derrière le pion Ancré : ne peut pas avancer
    e = jouer(e, { type: 'activer', joueur: 0, source: odos.uid });
    expect(pion(e, face.uid)).toMatchObject({ x: 1, y: 4 });
    expect(pion(e, allie.uid)).toMatchObject({ x: 1, y: 3 });
    expect(pion(e, odos.uid)).toMatchObject({ x: 3, y: 2 });
    expect(pion(e, bord.uid)).toMatchObject({ x: 5, y: 7 });
    expect(pion(e, ancre.uid)).toMatchObject({ x: 6, y: 4 });
    expect(pion(e, bloque.uid)).toMatchObject({ x: 6, y: 3 });
  });

  it('renanda-rouage-sacre (Rouage sacré) : le prochain sort que vous jouez ce tour est joué deux fois', () => {
    let e = positionVide('jeu');
    const allie = poser(e, 'universelles-mercenaire', 0, 3, 1);
    e = jouerCarte(e, 'renanda-rouage-sacre');
    const main = e.joueurs[0].main.length;
    e = jouerCarte(e, 'renanda-poudre-noire'); // +2 ATK puis une pioche, deux fois
    e = choisir(e, option(e, { deck: 'hera' }));
    e = choisir(e, option(e, { deck: 'filitus' }));
    expect(pion(e, allie.uid)!.atk).toBe(6);
    expect(e.joueurs[0].main).toHaveLength(main + 2);
    // Le sort suivant n'est joué qu'une fois.
    e = jouerCarte(e, 'renanda-poudre-noire');
    e = choisir(e, option(e, { deck: 'hera' }));
    expect(pion(e, allie.uid)!.atk).toBe(8);
  });

  it('renanda-bordee (Longue vue) : tous vos pions gagnent +3 de portée ce tour', () => {
    let e = positionVide('jeu');
    const a = poser(e, 'universelles-mercenaire', 0, 2, 1); // portée 1 H V
    const sauteuse = poser(e, 'renanda-danseuse-mecanique', 0, 6, 1); // portée L : inchangée
    const cible = poser(e, 'universelles-mercenaire', 1, 2, 5);
    fixerStats(e, cible, { pv: 10 });
    e = jouerCarte(e, 'renanda-bordee');
    expect(pion(e, a.uid)!.portee.cases).toBe(4);
    expect(pion(e, cible.uid)!.portee.cases).toBe(1);
    expect(pion(e, sauteuse.uid)!.portee).toEqual(sauteuse.portee);
    e = jouer(e, { type: 'passer', joueur: 0 });
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: a.uid, cible: { pion: cible.uid } }); // à 4 cases
    expect(pion(e, cible.uid)!.pv).toBe(8);
    e = jusqua(e, 'combat', 1);
    expect(pion(e, a.uid)!.portee.cases).toBe(1);
  });

  it('renanda-savoir-multiple (Savoir multiple) : piochez une carte par type de faveur possédé (4 au maximum)', () => {
    expect(modele('renanda-savoir-multiple').coutFaveurs).toEqual({ filitus: 1, khim_tay: 1, renanda: 1 });
    const jouerAvec = (faveurs: Record<string, number>) => {
      let e = positionVide('jeu');
      Object.assign(e.joueurs[0].faveurs, faveurs);
      const uid = donnerCarte(e, 0, 'renanda-savoir-multiple');
      const main = e.joueurs[0].main.length - 1;
      e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
      let pioches = 0;
      while (e.decision) { e = choisir(e, option(e, { deck: 'hera' })); pioches++; }
      return { pioches, main: e.joueurs[0].main.length - main };
    };
    // Faveurs après paiement (1 Renanda, 1 Khim Tay, 1 Filitus) : comptées une fois la carte payée.
    expect(jouerAvec({ renanda: 1, khim_tay: 1, filitus: 1, hera: 0 })).toEqual({ pioches: 0, main: 0 });
    expect(jouerAvec({ renanda: 2, khim_tay: 1, filitus: 1, hera: 0 })).toEqual({ pioches: 1, main: 1 });
    expect(jouerAvec({ renanda: 2, khim_tay: 2, filitus: 2, hera: 5 })).toEqual({ pioches: 4, main: 4 });
  });

  it('renanda-grande-maree (Grande marée) : repousse tous les pions adverses de 3 cases vers leur camp, puis vos pions avancent de 2 cases', () => {
    let e = positionVide('jeu');
    const e1 = poser(e, 'universelles-mercenaire', 1, 3, 4);
    const e2 = poser(e, 'universelles-mercenaire', 1, 5, 5);
    const ancre = poser(e, 'universelles-mercenaire', 1, 1, 3);
    ancre.base.motsCles.push('Ancré');
    fixerStats(e, ancre, {});
    const a = poser(e, 'universelles-mercenaire', 0, 3, 1);
    const b = poser(e, 'universelles-mercenaire', 0, 1, 1);
    e = jouerCarte(e, 'renanda-grande-maree');
    expect(pion(e, e1.uid)).toMatchObject({ x: 3, y: 7 });
    expect(pion(e, e2.uid)).toMatchObject({ x: 5, y: 7 });
    expect(pion(e, ancre.uid)).toMatchObject({ x: 1, y: 3 });
    expect(pion(e, a.uid)).toMatchObject({ x: 3, y: 3 });
    expect(pion(e, b.uid)).toMatchObject({ x: 1, y: 2 }); // arrêté devant le pion Ancré
  });

  it('renanda-docks-avances (Hodora) : production 1 / 2 / 3 faveurs Renanda ; votre 3e rangée devient une zone de déploiement', () => {
    expect(production('renanda-docks-avances', 2)).toEqual({ dollars: 0, renanda: 2 });
    let e = positionVide('jeu');
    const merc = modele('universelles-mercenaire');
    expect(casesDePose(e, 0, merc).some((c) => c.y === 2)).toBe(false);
    poserBatiment(e, 'renanda-docks-avances', 0, 1);
    poserBatiment(e, 'renanda-docks-avances', 1, 1);
    expect(casesDePose(e, 0, merc).filter((c) => c.y === 2)).toHaveLength(8);
    expect(casesDePose(e, 0, merc).some((c) => c.y === 5)).toBe(false); // la 3e rangée adverse reste à l'adversaire
    e = jouerCarte(e, 'universelles-mercenaire', { case: { x: 4, y: 2 } });
    expect(e.pions.some((p) => p.x === 4 && p.y === 2 && p.proprietaire === 0)).toBe(true);
  });

  it('renanda-horloge-du-monde (La Bourde) : production 1 / 2 / 3 $ ; jusqu\'à trois actifs de bâtiment par tour, chaque bâtiment une seule fois', () => {
    expect(production('renanda-horloge-du-monde', 1)).toEqual({ dollars: 1 });
    const preparer = (avecLaBourde: boolean) => {
      const e = positionVide('actifs', { actifsBatimentsParTour: 1 });
      if (avecLaBourde) poserBatiment(e, 'renanda-horloge-du-monde', 0, 0);
      const bandits = poserBatiment(e, 'renanda-chaudiere-centrale', 0, 1);
      const silence = poserBatiment(e, 'renanda-cale-des-pestiferes', 0, 2);
      const poi = poserBatiment(e, 'renanda-arsenal-du-port', 0, 3);
      const citadelle = poserBatiment(e, 'renanda-chantier-naval', 0, 4);
      poser(e, 'universelles-mercenaire', 0, 0, 1);
      e.joueurs[0].faveurs.renanda = 5;
      e.joueurs[1].dollars = 5;
      return { e, bandits, silence, poi, citadelle };
    };

    // Règle ordinaire : un seul actif de bâtiment par tour.
    const sans = preparer(false);
    expect(limiteActifs(sans.e, 0, 'batiments')).toBe(1);
    const s = jouer(sans.e, { type: 'activer', joueur: 0, source: sans.bandits.uid });
    refus(s, { type: 'activer', joueur: 0, source: sans.silence.uid });

    // Avec La Bourde : trois, pas quatre, et jamais deux fois le même bâtiment.
    const avec = preparer(true);
    expect(limiteActifs(avec.e, 0, 'batiments')).toBe(3);
    expect(limiteActifs(avec.e, 1, 'batiments')).toBe(1); // pas pour l'adversaire
    let e = jouer(avec.e, { type: 'activer', joueur: 0, source: avec.bandits.uid });
    refus(e, { type: 'activer', joueur: 0, source: avec.bandits.uid });
    e = jouer(e, { type: 'activer', joueur: 0, source: avec.silence.uid });
    e = jouer(e, { type: 'activer', joueur: 0, source: avec.poi.uid });
    e = choisir(e, option(e, { case: { x: 4, y: 4 } }));
    expect(e.actifsDuTour.batiments).toBe(3);
    refus(e, { type: 'activer', joueur: 0, source: avec.citadelle.uid });
  });
});
