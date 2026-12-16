// Un test par carte rare et épique du deck Renanda : l'effet traduit (data/effets/renanda.json) fait ce que dit le texte.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import {
  appliquer, casesDePose, ciblesPossibles, deplacementsMax, deplacementsPossibles, raisonNePeutPasActiver, raisonNePeutPasAttaquer,
} from '../../src/moteur/partie.ts';
import { evenementsPour, vuePour } from '../../src/moteur/vue.ts';
import { DECKS, ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Case, Etat, IdJoueur, Phase } from '../../src/moteur/types.ts';
import { appliquerEffets, choisir, donnerCarte, fixerStats, jouer, option, pion, poser, poserBatiment, positionVide, TEMOIN } from '../aide.ts';

/** Fait avancer la partie (pioche, production, passer) jusqu'à la phase demandée du joueur demandé. */
function jusqua(e: Etat, phase: Phase, joueur: IdJoueur): Etat {
  for (let garde = 0; garde < 40; garde++) {
    if (e.phase === phase && e.joueurActif === joueur && !e.decision) return e;
    if (e.decision) throw new Error(`Choix inattendu : ${e.decision.consigne}`);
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
function jouerCarte(e: Etat, id: string, extra: { case?: Case; colonne?: number; x?: number } = {}): Etat {
  for (const d of DECKS) e.joueurs[0].faveurs[d] += 10;
  e.joueurs[0].dollars += 10;
  const uid = donnerCarte(e, 0, id);
  return jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, ...extra });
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
  it('renanda-belier-a-vapeur (Canon supérieur, universel depuis le 16/12/2026 au soir) : Double attaque et Hâte, portée 4 V', () => {
    let e = positionVide('combat');
    const canon = poser(e, 'renanda-belier-a-vapeur', 0, 1, 1);
    expect(canon).toMatchObject({ atk: 3, pv: 3 });
    expect(modele('renanda-belier-a-vapeur')).toMatchObject({ deck: 'universelles', coutDollars: 3 });
    expect(canon.motsCles).toEqual(expect.arrayContaining(['Double attaque', 'Hâte']));
    expect(canon.motsCles).not.toContain('Rapide');
    const cible = poser(e, TEMOIN, 1, 3, 5);
    fixerStats(e, cible, { pv: 10 });
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: canon.uid, vers: { x: 3, y: 1 } });
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: canon.uid, cible: { pion: cible.uid } },
      { type: 'attaquer', joueur: 0, pion: canon.uid, cible: { pion: cible.uid } });
    expect(pion(e, cible.uid)).toMatchObject({ x: 3, y: 5, pv: 4 }); // plus de poussée
    refus(e, { type: 'attaquer', joueur: 0, pion: canon.uid, cible: { pion: cible.uid } });
    // Hâte : il se déplace de nouveau après avoir attaqué.
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: canon.uid, vers: { x: 5, y: 1 } });
    expect(pion(e, canon.uid)).toMatchObject({ x: 5, y: 1 });
  });

  it('renanda-grenouille-mecanique (Homme de fer) : après avoir attaqué, téléporte sa cible sur la case symétrique ; échange si la case est occupée ou hors du plateau', () => {
    const attaque = (cx: number, cy: number, opts: { pv?: number; obstacle?: Case; ancre?: boolean; soi?: Case } = {}) => {
      let e = positionVide('combat');
      const soi = opts.soi ?? { x: 3, y: 3 };
      const homme = poser(e, 'renanda-grenouille-mecanique', 0, soi.x, soi.y);
      expect(homme).toMatchObject({ atk: 4, pv: 3 });
      const cible = poser(e, TEMOIN, 1, cx, cy);
      if (opts.ancre) cible.base.motsCles.push('Ancré');
      fixerStats(e, cible, { pv: opts.pv ?? 10 });
      const obstacle = opts.obstacle ? poser(e, TEMOIN, 1, opts.obstacle.x, opts.obstacle.y) : undefined;
      e = jouer(e, { type: 'attaquer', joueur: 0, pion: homme.uid, cible: { pion: cible.uid } });
      const c = pion(e, cible.uid);
      return {
        homme: cle(pion(e, homme.uid)!), cible: c ? cle(c) : null, pvCible: c?.pv ?? null,
        ...(obstacle ? { obstacle: cle(pion(e, obstacle.uid)!) } : {}),
      };
    };
    // Il attaque en L (16/12/2026) ; la cible passe de l'autre côté de l'Homme de fer, qui reste en place.
    expect(attaque(4, 5)).toEqual({ homme: '3,3', cible: '2,1', pvCible: 6 });
    expect(attaque(5, 4)).toEqual({ homme: '3,3', cible: '1,2', pvCible: 6 });
    // Case symétrique occupée : la cible et le pion qui s'y trouve échangent leurs places.
    expect(attaque(4, 5, { obstacle: { x: 2, y: 1 } })).toEqual({ homme: '3,3', cible: '2,1', pvCible: 6, obstacle: '4,5' });
    // Case symétrique hors du plateau : la cible échange sa place avec l'Homme de fer.
    expect(attaque(4, 2, { soi: { x: 3, y: 0 } })).toEqual({ homme: '4,2', cible: '3,0', pvCible: 6 });
    // Cible morte, ou Ancrée : rien ne bouge.
    expect(attaque(4, 5, { pv: 2 })).toEqual({ homme: '3,3', cible: null, pvCible: null });
    expect(attaque(4, 5, { ancre: true })).toEqual({ homme: '3,3', cible: '4,5', pvCible: 6 });
  });

  it('renanda-ferrailleur (Le Sinathesïa) : Blindé ; vos pions peuvent être déployés sur les cases adjacentes au Sinathesïa', () => {
    let e = positionVide('jeu');
    const merc = modele('universelles-mercenaire');
    expect(casesDePose(e, 0, merc).map(cle)).not.toContain('3,5');
    const ferrailleur = poser(e, 'renanda-ferrailleur', 0, 3, 4);
    expect(ferrailleur).toMatchObject({ atk: 0, pv: 5, motsCles: ['Blindé'] });
    expect(ferrailleur.types).toContain('Pion bâtiment');
    expect(ferrailleur.deplacement.cases).toBe(3);
    expect(ciblesPossibles(e, ferrailleur.uid).pions).toEqual([]); // portée 0 : il n'attaque pas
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
    const attaquant = poser(b, TEMOIN, 1, 3, 4);
    b.joueurActif = 1;
    b = jouer(b, { type: 'attaquer', joueur: 1, pion: attaquant.uid, cible: { pion: f2.uid } });
    expect(pion(b, f2.uid)!.pv).toBe(4);
  });

  it('renanda-navigatrice-des-brumes (Sieg Korvin) : Double attaque, Rapide, Hâte ; peut se déplacer après avoir attaqué', () => {
    let e = positionVide('combat');
    const sieg = poser(e, 'renanda-navigatrice-des-brumes', 0, 3, 3);
    expect(sieg).toMatchObject({ atk: 5, pv: 3 });
    expect([...sieg.motsCles].sort()).toEqual(['Double attaque', 'Hâte', 'Rapide']);
    expect(modele('renanda-navigatrice-des-brumes').capacites).toEqual([]);
    const a = poser(e, TEMOIN, 1, 3, 4);
    const b = poser(e, TEMOIN, 1, 7, 4);
    for (const p of [a, b]) fixerStats(e, p, { pv: 20 });
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: sieg.uid, cible: { pion: a.uid } });
    // Il a attaqué : Hâte le laisse se déplacer (exactement 3 cases en ligne), hors de la limite du tour, puis attaquer de nouveau.
    refus(e, { type: 'deplacer', joueur: 0, pion: sieg.uid, vers: { x: 4, y: 3 } }); // 1 case : trop près
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: sieg.uid, vers: { x: 6, y: 3 } });
    expect(e.pionsDeplaces).not.toContain(sieg.uid);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: sieg.uid, cible: { pion: b.uid } }); // en diagonale, à 1 case
    expect([a, b].map((p) => pion(e, p.uid)!.pv)).toEqual([15, 15]);
    expect(raisonNePeutPasAttaquer(e, pion(e, sieg.uid)!)).not.toBeNull();
  });

  it('renanda-cavalier-mutagene (Vasile Davorin) : deux actifs, un seul par tour : infecter une case, ou poser un piège Bombe', () => {
    const depart = positionVide('actifs');
    const vasile = poser(depart, 'renanda-cavalier-mutagene', 0, 3, 1);
    expect(vasile).toMatchObject({ atk: 4, pv: 3 });
    expect(vasile.types).toContain('Corrompu');

    let e = jouer(depart, { type: 'activer', joueur: 0, source: vasile.uid, capacite: 0 });
    expect(e.decision!.options).toHaveLength(64); // toute case, zones de déploiement comprises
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

  it('renanda-dereglement (Explosif, ex-Dérèglement, 16/12/2026) : 1 dégât à tous les pions et Empereurs', () => {
    let e = positionVide('jeu');
    const allie = poser(e, TEMOIN, 0, 2, 2);
    const adverse = poser(e, TEMOIN, 1, 4, 5);
    const vrai = poser(e, 'empereur', 1, 3, 7, 'vrai');
    const sien = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const main = e.joueurs[1].main.map((c) => c.uid);
    e = jouerCarte(e, 'renanda-dereglement');
    expect(pion(e, allie.uid)!.pv).toBe(1);
    expect(pion(e, adverse.uid)!.pv).toBe(1);
    expect(pion(e, vrai.uid)!.pv).toBe(vrai.pv - 1);
    expect(pion(e, sien.uid)!.pv).toBe(sien.pv - 1);
    expect(e.joueurs[1].main.map((c) => c.uid)).toEqual(main); // plus d'échange de mains
  });

  it('renanda-surchauffe (Surchauffe) : 5 dégâts à un pion et aux pions des 4 cases adjacentes, alliés compris, jamais aux Empereurs', () => {
    let e = positionVide('jeu');
    const cible = poser(e, TEMOIN, 1, 3, 4);
    const voisin = poser(e, TEMOIN, 1, 3, 5);
    const allie = poser(e, TEMOIN, 0, 2, 4);
    const diag = poser(e, TEMOIN, 1, 4, 5);
    const empereur = poser(e, 'empereur', 1, 4, 4, 'faux');
    for (const p of [cible, voisin, allie, diag]) fixerStats(e, p, { pv: 10 });
    e = jouerCarte(e, 'renanda-surchauffe');
    expect(e.joueurs[0].faveurs.renanda).toBe(5); // 5 faveurs Renanda
    // On vise un pion : pas un Empereur.
    expect(e.decision!.options.some((o) => 'pion' in o && o.pion === empereur.uid)).toBe(false);
    e = choisir(e, option(e, { pion: cible.uid }));
    expect([cible, voisin, allie, diag].map((p) => pion(e, p.uid)!.pv)).toEqual([5, 5, 5, 10]);
    expect(pion(e, empereur.uid)!.pv).toBe(5); // adjacent, mais épargné
  });

  it('renanda-abordage (Inversement) : échange l\'ATK et les PV d\'un pion ; à 0 PV, il meurt', () => {
    const depart = positionVide('jeu');
    const allie = poser(depart, TEMOIN, 0, 3, 1);
    fixerStats(depart, allie, { atk: 2, pv: 5 });
    const adverse = poser(depart, TEMOIN, 1, 5, 5);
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

  it('renanda-port-franc (Port des aventuriers) : production 1 / 2 / 3 faveurs Renanda ; vos pions de sa colonne ont Hâte (16/12/2026 au soir)', () => {
    expect(production('renanda-port-franc', 3)).toEqual({ dollars: 0, renanda: 3 });
    const e = positionVide('combat');
    poserBatiment(e, 'renanda-port-franc', 0, 2);
    const dans = poser(e, TEMOIN, 0, 2, 1);
    const hors = poser(e, TEMOIN, 0, 3, 3);
    const adverse = poser(e, TEMOIN, 1, 2, 6);
    expect(pion(e, dans.uid)!.motsCles).toContain('Hâte');
    expect(pion(e, dans.uid)!.deplacement.cases).toBe(2);
    expect(pion(e, hors.uid)!.motsCles).not.toContain('Hâte');
    expect(pion(e, adverse.uid)!.motsCles).not.toContain('Hâte');
  });

  it('renanda-phare-des-naufrageurs (Mer des sirènes) : production Renanda et Khim Tay ; actif, chaque joueur défausse les 2 premières cartes de son deck', () => {
    expect(production('renanda-phare-des-naufrageurs', 2)).toEqual({ dollars: 0, renanda: 2, khim_tay: 2 });
    let e = positionVide('actifs');
    const phare = poserBatiment(e, 'renanda-phare-des-naufrageurs', 0, 2);
    const tailles = [0, 1].map((j) => e.construits.piles[j].length);
    const cimetieres = [0, 1].map((j) => e.joueurs[j].cimetiere.length);
    e = jouer(e, { type: 'activer', joueur: 0, source: phare.uid });
    for (const j of [0, 1] as const) {
      expect(e.construits.piles[j].length).toBe(tailles[j] - 2);
      expect(e.joueurs[j].cimetiere.length).toBe(cimetieres[j] + 2);
    }
  });

  it('renanda-cale-des-pestiferes (Silence) : production Renanda et Héra ; vos pions ont +1 déplacement', () => {
    expect(production('renanda-cale-des-pestiferes', 1)).toEqual({ dollars: 0, renanda: 1, hera: 1 });
    const e = positionVide('combat');
    const mien = poser(e, TEMOIN, 0, 3, 1); // 2 V
    const sien = poser(e, TEMOIN, 1, 5, 6);
    const portee = (uid: string) => deplacementsPossibles(e, uid).map(cle).sort();
    expect(portee(mien.uid)).toEqual(['3,0', '3,2', '3,3']);
    poserBatiment(e, 'renanda-cale-des-pestiferes', 0, 3);
    expect(pion(e, mien.uid)!.deplacement.cases).toBe(3);
    expect(portee(mien.uid)).toEqual(['3,0', '3,2', '3,3', '3,4']);
    expect(pion(e, sien.uid)!.deplacement.cases).toBe(2); // pas les pions adverses
    expect(deplacementsMax(e, 0)).toBe(3); // ni un pion de plus déplacé par tour
  });

  it('renanda-saboteuse (Errol) : actif utilisable deux fois par tour, pose un piège Bombe sur une case', () => {
    let e = positionVide('actifs', { actifsPionsParTour: 1 });
    const errol = poser(e, 'renanda-saboteuse', 0, 3, 1);
    expect(errol).toMatchObject({ atk: 3, pv: 2, motsCles: [] });
    e = jouer(e, { type: 'activer', joueur: 0, source: errol.uid });
    expect(e.decision!.options).toHaveLength(63); // toute case libre, zones de déploiement comprises
    e = choisir(e, option(e, { case: { x: 3, y: 5 } }));
    // Une fois supplémentaire, même avec la règle d'un seul actif de pion par tour.
    e = jouer(e, { type: 'activer', joueur: 0, source: errol.uid });
    expect(e.decision!.options).toHaveLength(62);
    e = choisir(e, option(e, { case: { x: 6, y: 2 } }));
    expect(e.pieges.map(cle).sort()).toEqual(['3,5', '6,2']);
    refus(e, { type: 'activer', joueur: 0, source: errol.uid });
    // Le piège : 3 dégâts.
    const passant = poser(e, TEMOIN, 1, 3, 6);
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
    const adverse = poser(e, TEMOIN, 1, 3, 2);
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
    expect(vrai).toMatchObject({ x: 5, y: 1, atk: 3, pv: 3, double: faux.uid });
    expect(faux).toMatchObject({ x: 3, y: 0, atk: 3, pv: 3, double: vrai.uid, carte: null });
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
    pion(e, adverse.uid)!.y = 1; // au contact du faux (portée 1 H V D depuis le 16/12/2026)
    e = jouer(e, { type: 'passer', joueur: 0 });
    // Le faux inflige de vrais dégâts.
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: faux.uid, cible: { pion: adverse.uid } });
    expect(pion(e, adverse.uid)!.pv).toBe(7); // 3 ATK depuis le 16/12/2026 au soir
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
  it('renanda-meerymah-tueuse-de-dieu (Meerymah, tueuse de dieu) : Camouflage, Bouclier, Rapide ; chaque pion adverse tué lui rend un déplacement et une attaque', () => {
    let e = positionVide('combat');
    const m = poser(e, 'renanda-meerymah-tueuse-de-dieu', 0, 3, 3);
    expect(m).toMatchObject({ atk: 6, pv: 3 });
    expect(m.motsCles).toEqual(expect.arrayContaining(['Camouflage', 'Bouclier', 'Rapide']));
    // Quatre victimes, chacune à un saut de cavalier de la case où elle se trouvera.
    const v1 = poser(e, TEMOIN, 1, 4, 5);
    const v2 = poser(e, TEMOIN, 1, 6, 6);
    const v3 = poser(e, TEMOIN, 1, 2, 7);
    const v4 = poser(e, TEMOIN, 1, 6, 5);
    poser(e, TEMOIN, 1, 3, 4); // au contact : hors de sa portée en L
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
    const solide = poser(s, TEMOIN, 1, 4, 5);
    fixerStats(s, solide, { pv: 20 });
    s = jouer(s, { type: 'attaquer', joueur: 0, pion: m2.uid, cible: { pion: solide.uid } });
    expect(deplacementsPossibles(s, m2.uid)).toEqual([]);
    expect(raisonNePeutPasAttaquer(s, pion(s, m2.uid)!)).not.toBeNull();
  });

  it('renanda-rotas-qhat (Rotas Qhat) : Blindé ; chaque fois qu\'un Empereur adverse se déplace, il avance de 1 case vers lui', () => {
    let e = positionVide('combat');
    const rotas = poser(e, 'renanda-rotas-qhat', 0, 3, 1);
    expect(rotas).toMatchObject({ atk: 5, pv: 10, motsCles: ['Blindé'] });
    const empereur = poser(e, 'empereur', 1, 3, 6, 'faux');
    const soldat = poser(e, TEMOIN, 1, 6, 6);
    e.joueurActif = 1;
    // Un pion adverse qui se déplace ne le fait pas bouger.
    e = jouer(e, { type: 'deplacer', joueur: 1, pion: soldat.uid, vers: { x: 6, y: 5 } });
    expect(pion(e, rotas.uid)).toMatchObject({ x: 3, y: 1 });
    // L'Empereur adverse se déplace : Rotas avance d'une case vers lui, même pendant le tour adverse.
    e = jouer(e, { type: 'deplacer', joueur: 1, pion: empereur.uid, vers: { x: 3, y: 5 } });
    expect(pion(e, rotas.uid)).toMatchObject({ x: 3, y: 2 });
    // Ses propres Empereurs ne comptent pas.
    let f = positionVide('combat');
    const r3 = poser(f, 'renanda-rotas-qhat', 0, 3, 1);
    const sien = poser(f, 'empereur', 0, 6, 1, 'faux');
    f = jouer(f, { type: 'deplacer', joueur: 0, pion: sien.uid, vers: { x: 6, y: 2 } });
    expect(pion(f, r3.uid)).toMatchObject({ x: 3, y: 1 });

    // Blindé : 2 dégâts réduits à 1.
    let b = positionVide('combat');
    const r2 = poser(b, 'renanda-rotas-qhat', 0, 3, 3);
    const attaquant = poser(b, TEMOIN, 1, 3, 4);
    b.joueurActif = 1;
    b = jouer(b, { type: 'attaquer', joueur: 1, pion: attaquant.uid, cible: { pion: r2.uid } });
    expect(pion(b, r2.uid)!.pv).toBe(9);
  });

  it('renanda-archiviste-chrono (Gouffre de la mer) : 10 faveurs Renanda ; Ancré, Blindé ; un pion ou Empereur repoussé contre lui subit 30 dégâts', () => {
    expect(modele('renanda-archiviste-chrono').coutFaveurs).toEqual({ renanda: 10 });
    let e = positionVide('jeu');
    const gouffre = poser(e, 'renanda-archiviste-chrono', 0, 3, 4);
    expect(gouffre).toMatchObject({ atk: 0, pv: 8, motsCles: ['Ancré', 'Blindé'] });
    expect(gouffre.types).toContain('Pion bâtiment');
    expect(gouffre.deplacement.cases).toBe(0);
    const contre = poser(e, TEMOIN, 1, 3, 3); // repoussé vers son camp, droit dans le Gouffre
    const libre = poser(e, TEMOIN, 1, 5, 3); // repoussé sans obstacle
    const bloque = poser(e, TEMOIN, 1, 6, 3); // bloqué par un pion ordinaire
    const mur = poser(e, TEMOIN, 0, 6, 4);
    for (const p of [contre, libre, bloque, mur]) fixerStats(e, p, { pv: 40 });
    e = jouerCarte(e, 'renanda-jet-de-vapeur'); // repousse les pions adverses de 2 cases vers leur camp
    expect(pion(e, contre.uid)).toMatchObject({ x: 3, y: 3, pv: 10 }); // 30 dégâts au lieu de 2
    expect(pion(e, gouffre.uid)!.pv).toBe(7); // le Gouffre subit les dégâts ordinaires (1), Blindé n'y change rien
    expect(pion(e, libre.uid)).toMatchObject({ x: 5, y: 5, pv: 40 });
    expect(pion(e, bloque.uid)).toMatchObject({ x: 6, y: 3, pv: 38 }); // poussée bloquée ordinaire
    expect(pion(e, mur.uid)!.pv).toBe(39);

    // Ancré : un effet adverse ne le déplace pas. Blindé : 2 dégâts réduits à 1.
    let b = positionVide('combat');
    const g2 = poser(b, 'renanda-archiviste-chrono', 0, 3, 3);
    const attaquant = poser(b, TEMOIN, 1, 3, 4);
    b.joueurActif = 1;
    b = jouer(b, { type: 'attaquer', joueur: 1, pion: attaquant.uid, cible: { pion: g2.uid } });
    expect(pion(b, g2.uid)!.pv).toBe(7);

    // Julian, 15/12/2026 : un Empereur repoussé contre le Gouffre subit aussi les 30 dégâts.
    let c = positionVide('combat');
    const g3 = poser(c, 'renanda-archiviste-chrono', 0, 3, 4);
    const emp = poser(c, 'empereur', 1, 3, 3, 'faux');
    fixerStats(c, emp, { pv: 40 });
    const pousseur = poser(c, TEMOIN, 0, 3, 2);
    c = appliquerEffets(c, 0, [{ brique: 'repousser', cible: { qui: 'tous', objet: 'pion_ou_empereur', camp: 'adverse' }, cases: 1 }], pion(c, pousseur.uid)!).etat;
    expect(pion(c, emp.uid)).toMatchObject({ x: 3, y: 3, pv: 10 });
    expect(pion(c, g3.uid)!.pv).toBe(8); // 1 case manquante : le Gouffre subit 1 - 1 = 0 dégât
  });

  it('renanda-leviathan-d-acier (Ödos - Père des titans) : un seul actif, tous vos pions avancent d\'une case et tous les pions adverses reculent d\'une case', () => {
    let e = positionVide('actifs');
    const odos = poser(e, 'renanda-leviathan-d-acier', 0, 3, 1);
    expect(odos).toMatchObject({ atk: 6, pv: 6 });
    expect(modele('renanda-leviathan-d-acier').capacites.filter((c) => c.declencheur === 'actif')).toHaveLength(1);
    const allie = poser(e, TEMOIN, 0, 1, 2);
    const face = poser(e, TEMOIN, 1, 1, 3); // juste devant l'allié : il recule d'abord
    const bord = poser(e, TEMOIN, 1, 5, 7); // au bord : ne peut pas reculer
    const ancre = poser(e, TEMOIN, 1, 6, 4);
    ancre.base.motsCles.push('Ancré');
    fixerStats(e, ancre, {});
    const bloque = poser(e, TEMOIN, 0, 6, 3); // derrière le pion Ancré : ne peut pas avancer
    e = jouer(e, { type: 'activer', joueur: 0, source: odos.uid });
    expect(pion(e, face.uid)).toMatchObject({ x: 1, y: 4 });
    expect(pion(e, allie.uid)).toMatchObject({ x: 1, y: 3 });
    expect(pion(e, odos.uid)).toMatchObject({ x: 3, y: 2 });
    // Poussée bloquée (réponse de Julian du 14/12/2026) : 1 dégât au pion qui ne peut pas reculer, 1 au pion allié qui
    // ne peut pas avancer ; rien au pion qui les arrête (1 - 1).
    expect(pion(e, bord.uid)).toMatchObject({ x: 5, y: 7, pv: 1 });
    expect(pion(e, ancre.uid)).toMatchObject({ x: 6, y: 4, pv: 2 });
    expect(pion(e, bloque.uid)).toMatchObject({ x: 6, y: 3, pv: 1 });
    expect(pion(e, face.uid)!.pv).toBe(2);
    expect(pion(e, allie.uid)!.pv).toBe(2);
  });

  it('renanda-rouage-sacre (Rouage sacré) : le prochain sort que vous jouez ce tour est joué deux fois', () => {
    let e = positionVide('jeu');
    const allie = poser(e, TEMOIN, 0, 3, 1);
    e = jouerCarte(e, 'renanda-rouage-sacre');
    const main = e.joueurs[0].main.length;
    e = jouerCarte(e, 'renanda-poudre-noire'); // +2 ATK puis une pioche, deux fois
    expect(pion(e, allie.uid)!.atk).toBe(6);
    expect(e.joueurs[0].main).toHaveLength(main + 2);
    // Le sort suivant n'est joué qu'une fois.
    e = jouerCarte(e, 'renanda-poudre-noire');
    expect(pion(e, allie.uid)!.atk).toBe(8);
  });

  it('renanda-bordee (Longue vue) : tous vos pions gagnent +3 de portée ce tour', () => {
    let e = positionVide('jeu');
    const a = poser(e, TEMOIN, 0, 2, 1); // portée 1 H V
    const sauteuse = poser(e, 'renanda-danseuse-mecanique', 0, 6, 1); // portée L : inchangée
    const cible = poser(e, TEMOIN, 1, 2, 5);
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

  it('renanda-grande-maree (Grande marée) : repousse tous les pions adverses de 3 cases vers leur camp, puis vos pions avancent de 2 cases', () => {
    let e = positionVide('jeu');
    const e1 = poser(e, TEMOIN, 1, 3, 4);
    const e2 = poser(e, TEMOIN, 1, 5, 5);
    const ancre = poser(e, TEMOIN, 1, 1, 3);
    ancre.base.motsCles.push('Ancré');
    fixerStats(e, ancre, {});
    const a = poser(e, TEMOIN, 0, 3, 1);
    const b = poser(e, TEMOIN, 0, 1, 1);
    e = jouerCarte(e, 'renanda-grande-maree');
    expect(pion(e, e1.uid)).toMatchObject({ x: 3, y: 7, pv: 2 });
    expect(pion(e, e2.uid)).toMatchObject({ x: 5, y: 7, pv: 1 }); // 1 case manquante : poussée bloquée
    expect(pion(e, ancre.uid)).toMatchObject({ x: 1, y: 3, pv: 2 });
    expect(pion(e, a.uid)).toMatchObject({ x: 3, y: 3, pv: 2 });
    expect(pion(e, b.uid)).toMatchObject({ x: 1, y: 2, pv: 1 }); // arrêté devant le pion Ancré : 1 dégât, 0 au pion Ancré

    // Vos pions aussi subissent la poussée bloquée (réponse de Julian du 14/12/2026) : collé à un pion adverse Ancré,
    // votre pion ne fait aucune de ses 2 cases (2 dégâts) et le pion Ancré en subit 1.
    let f = positionVide('jeu');
    const mur = poser(f, TEMOIN, 1, 4, 2);
    mur.base.motsCles.push('Ancré');
    fixerStats(f, mur, { pv: 5 });
    const colle = poser(f, TEMOIN, 0, 4, 1);
    fixerStats(f, colle, { pv: 5 });
    f = jouerCarte(f, 'renanda-grande-maree');
    expect(pion(f, colle.uid)).toMatchObject({ x: 4, y: 1, pv: 3 });
    expect(pion(f, mur.uid)).toMatchObject({ x: 4, y: 2, pv: 4 });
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

  it('renanda-horloge-du-monde (La Bourde) : production 1 / 2 / 3 PO ; actif, 2 dégâts aux pions et Empereurs adverses de votre moitié du plateau', () => {
    expect(production('renanda-horloge-du-monde', 1)).toEqual({ dollars: 1 });
    let e = positionVide('actifs');
    const bourde = poserBatiment(e, 'renanda-horloge-du-monde', 0, 0);
    const avance = poser(e, TEMOIN, 1, 3, 2);
    const limite = poser(e, TEMOIN, 1, 5, 3); // rangée 4 : encore votre moitié
    const loin = poser(e, TEMOIN, 1, 3, 4); // moitié adverse
    const allie = poser(e, TEMOIN, 0, 2, 2);
    const empereur = poser(e, 'empereur', 1, 4, 3, 'faux');
    for (const p of [avance, limite, loin, allie]) fixerStats(e, p, { pv: 5 });
    e = jouer(e, { type: 'activer', joueur: 0, source: bourde.uid });
    expect([avance, limite, loin, allie, empereur].map((p) => pion(e, p.uid)!.pv)).toEqual([3, 3, 5, 5, 3]);
  });
});
