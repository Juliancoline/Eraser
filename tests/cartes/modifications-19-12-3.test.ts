// Troisième report de l'atelier du 19/12/2026 et règles des cases demandées par Julian le même soir :
// les cases infectées blessent à la fin du tour, et une case n'a qu'un effet à la fois (le dernier posé l'emporte,
// sauf un piège, caché). Ces tests remplacent ceux des anciennes versions des cartes changées (Fléau des rois, Âpreté,
// Umsurg, Port des bandits, Eraserias - Créateur de monde), retirés des fichiers de leur deck.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { recalculer } from '../../src/moteur/derive.ts';
import { appliquer, deplacementsPossibles, raisonNePeutPasAttaquer } from '../../src/moteur/partie.ts';
import { ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Brique, Case, Etat, IdJoueur, MotCle, OptionsRegles } from '../../src/moteur/types.ts';
import { TEMOIN, appliquerEffets, choisir, donnerCarte, fixerStats, jouer, jouerAvec, option, pion, poser, poserBatiment, positionVide } from '../aide.ts';

const refus = (e: Etat, a: Action) => expect(() => appliquer(e, a)).toThrow(ErreurRegle);
const D12: MotCle[] = ['Rapide', 'Riposte', 'Bouclier', 'Camouflage', 'Vol', 'Explosif', 'Double attaque', 'Voyance', 'Rayon X', 'Ancré', 'Blindé', 'Magnétique'];
const memeCase = (a: Case) => (b: Case) => a.x === b.x && a.y === b.y;

/** Les quatre Empereurs aux places habituelles (joueur 0 en rangée 0, joueur 1 en rangée 7). */
function empereurs(e: Etat) {
  return {
    vrai0: poser(e, 'empereur', 0, 3, 0, 'vrai'), faux0: poser(e, 'empereur', 0, 4, 0, 'faux'),
    vrai1: poser(e, 'empereur', 1, 3, 7, 'vrai'), faux1: poser(e, 'empereur', 1, 4, 7, 'faux'),
  };
}

/** Pose un Empereur du joueur avec la carte Empereur donnée (et non les statistiques communes des tests). */
function empereur(e: Etat, j: IdJoueur, id: string, x: number, y: number, nature: 'vrai' | 'faux' = 'vrai') {
  e.options.empereur = null;
  e.construits.empereurs![j] = id;
  return poser(e, 'empereur', j, x, y, nature);
}

/** Passe les phases sans rien faire jusqu'à ce que le joueur j soit actif, après le tour en cours (et sa pioche). */
function jusquAuTourDe(e: Etat, j: IdJoueur): Etat {
  const depart = e.tour;
  let f = e;
  for (let garde = 0; garde < 60 && !(f.tour > depart && f.joueurActif === j && f.phase !== 'pioche'); garde++) {
    const a = f.joueurActif;
    f = jouer(f, f.phase === 'pioche' && f.construits.piles[a].length ? { type: 'piocher', joueur: a } : { type: 'passer', joueur: a });
  }
  return f;
}

/** Passe les phases du joueur actif jusqu'à la fin de son tour (le joueur suivant vient de commencer le sien). */
function finirLeTour(e: Etat): Etat {
  const j = e.joueurActif;
  let f = e;
  for (let garde = 0; garde < 20 && f.joueurActif === j && !f.resultat; garde++) {
    f = jouer(f, f.phase === 'pioche' && f.construits.piles[j].length ? { type: 'piocher', joueur: j } : { type: 'passer', joueur: j });
  }
  if (!f.resultat) expect(f.joueurActif).not.toBe(j);
  return f;
}

/** Applique un effet de case au choix sur la case donnée. */
function surLaCase(e: Etat, j: IdJoueur, brique: string, c: Case, extra: Partial<Brique> = {}): Etat {
  let s = appliquerEffets(e, j, [{ brique, cases: { qui: 'choix', objet: 'case' }, ...extra } as Brique]).etat;
  if (s.decision) s = choisir(s, option(s, { case: c }));
  return s;
}

/** Les effets d'une case : infectée, fleurie, cendrée, détruite, piège. */
function effetsDe(e: Etat, c: Case): string[] {
  const m = memeCase(c);
  return [
    ...(e.casesInfectees.some(m) ? ['infectee'] : []), ...((e.casesFleuries ?? []).some(m) ? ['fleurie'] : []),
    ...((e.casesCendrees ?? []).some(m) ? ['cendree'] : []), ...(e.casesDetruites.some(m) ? ['detruite'] : []),
    ...(e.pieges.some(m) ? ['piege'] : []),
  ];
}

describe('Cartes du 19/12/2026 (troisième report)', () => {
  it('hera-adlmarad-la-domination (Adlmarad - la Domination) : 6 / 3, 8 faveurs Héra ; chaque carte que vous piochez inflige 1 dégât à un pion ou Empereur adverse aléatoire', () => {
    expect(modele('hera-adlmarad-la-domination')).toMatchObject({ deck: 'hera', rarete: 'Épique', atk: 6, pv: 3, coutFaveurs: { hera: 8 } });
    let e = positionVide('pioche');
    poser(e, 'hera-adlmarad-la-domination', 0, 2, 1);
    const cible = poser(e, TEMOIN, 1, 5, 5);
    fixerStats(e, cible, { pv: 6 });
    const allie = poser(e, TEMOIN, 0, 5, 2);
    // La pioche du tour : 1 dégât au seul pion adverse ; vos pions ne sont pas touchés.
    e = jouer(e, { type: 'piocher', joueur: 0 });
    if (e.pioche) e = jouer(e, { type: 'garder_carte', joueur: 0, index: 0 });
    expect(pion(e, cible.uid)!.pv).toBe(5);
    expect(pion(e, allie.uid)!.pv).toBe(2);
    // Une carte piochée par un effet compte aussi, une par carte.
    e = appliquerEffets(e, 0, [{ brique: 'piocher', nombre: 2 }]).etat;
    expect(pion(e, cible.uid)!.pv).toBe(3);
    // Les cartes que pioche l'adversaire ne comptent pas.
    e = appliquerEffets(e, 1, [{ brique: 'piocher', nombre: 1 }]).etat;
    expect(pion(e, cible.uid)!.pv).toBe(3);
  });

  it("hera-cauchemar (Âpreté) : actif, gagne 1 mot-clé tiré au d12 ; s'il l'a déjà, il gagne +1 ATK et +1 PV", () => {
    const e = positionVide('actifs');
    const aprete = poser(e, 'hera-cauchemar', 0, 3, 1);
    expect(aprete.motsCles).toEqual([]);
    const r = jouerAvec(e, { type: 'activer', joueur: 0, source: aprete.uid });
    const mots = pion(r.etat, aprete.uid)!.motsCles;
    expect(mots).toHaveLength(1);
    expect(D12).toContain(mots[0]);
    expect(r.evenements.some((v) => v.type === 'de' && v.faces === 12)).toBe(true);
    expect(pion(r.etat, aprete.uid)).toMatchObject({ atk: 3, pv: 8 });
    // Avec les 12 mots-clés, le mot-clé tiré est déjà là : +1 ATK et +1 PV, pour de bon.
    const g = positionVide('actifs');
    const comblee = poser(g, 'hera-cauchemar', 0, 3, 1);
    comblee.base.motsCles.push(...D12);
    recalculer(g);
    const s = jouer(g, { type: 'activer', joueur: 0, source: comblee.uid });
    expect(pion(s, comblee.uid)).toMatchObject({ atk: 4, pv: 9 });
    expect(pion(s, comblee.uid)!.motsCles).toHaveLength(12);
    refus(s, { type: 'activer', joueur: 0, source: comblee.uid }); // une fois par tour
  });

  it('hera-elu-d-hera (Umsurg - la Contagion) : actif, infectez 1 case ; passif, les cases infectées infligent 1 dégât de plus aux pions adverses', () => {
    const m = modele('hera-elu-d-hera');
    expect(m.capacites.filter((c) => c.declencheur === 'actif')).toHaveLength(1);
    const e = positionVide('combat');
    const u = poser(e, 'hera-elu-d-hera', 0, 0, 1);
    e.casesInfectees = [{ x: 5, y: 4 }];
    const t = poser(e, TEMOIN, 1, 5, 6);
    fixerStats(e, t, { pv: 6 });
    e.joueurActif = 1;
    // Un pion adverse qui entre sur la case infectée perd 1 + 1 PV, sans que l'actif ait servi.
    let s = jouer(e, { type: 'deplacer', joueur: 1, pion: t.uid, vers: { x: 5, y: 4 } });
    expect(pion(s, t.uid)!.pv).toBe(4);
    // Sans Umsurg en jeu, plus de bonus.
    const f = structuredClone(e);
    f.pions = f.pions.filter((p) => p.uid !== u.uid);
    s = jouer(f, { type: 'deplacer', joueur: 1, pion: t.uid, vers: { x: 5, y: 4 } });
    expect(pion(s, t.uid)!.pv).toBe(5);
    // Vos propres pions subissent les dégâts normaux.
    const g = positionVide('combat');
    poser(g, 'hera-elu-d-hera', 0, 0, 1);
    g.casesInfectees = [{ x: 5, y: 3 }];
    const a = poser(g, TEMOIN, 0, 5, 1);
    fixerStats(g, a, { pv: 6 });
    s = jouer(g, { type: 'deplacer', joueur: 0, pion: a.uid, vers: { x: 5, y: 3 } });
    expect(pion(s, a.uid)!.pv).toBe(5);
  });

  it('hera-fleau-des-rois (19/12/2026) : 1 dégât à un de vos Empereurs et à un Empereur adverse, choisis ; deux vrais Empereurs tombés = partie nulle', () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 3;
    const { vrai0, faux0, vrai1, faux1 } = empereurs(e);
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, 'hera-fleau-des-rois') });
    s = choisir(s, option(s, { pion: faux0.uid }));
    s = choisir(s, option(s, { pion: vrai1.uid }));
    expect([vrai0, faux0, vrai1, faux1].map((q) => pion(s, q.uid)!.pv)).toEqual([5, 4, 4, 5]);
    expect(s.resultat).toBeNull();

    const f = positionVide('jeu');
    const emp = empereurs(f);
    emp.vrai0.pv = 1; emp.vrai1.pv = 1;
    f.joueurs[0].faveurs.hera = 3;
    let t = jouer(f, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(f, 0, 'hera-fleau-des-rois') });
    t = choisir(t, option(t, { pion: emp.vrai0.uid }));
    t = choisir(t, option(t, { pion: emp.vrai1.uid }));
    expect(t.resultat?.vainqueur).toBeNull();
  });

  it('khim-tay-mage-des-cendres (Etel Lefeuvre-Lelenya) : Hâte', () => {
    const e = positionVide('combat');
    expect(poser(e, 'khim-tay-mage-des-cendres', 0, 2, 1).motsCles).toContain('Hâte');
  });

  it('filitus-remparts-de-la-cite (Remparts de la cité) : 3 PO', () => {
    expect(modele('filitus-remparts-de-la-cite').coutDollars).toBe(3);
  });

  it('renanda-chaudiere-centrale (Port des bandits, universelle) : produit 1 / 2 / 3 PO ; actif, gagnez 1 PO', () => {
    expect(modele('renanda-chaudiere-centrale')).toMatchObject({ deck: 'universelles', coutDollars: 3, coutFaveurs: {} });
    let e = positionVide('actifs');
    const port = poserBatiment(e, 'renanda-chaudiere-centrale', 0, 0);
    e.joueurs[0].dollars = 4;
    e.joueurs[1].dollars = 0; // rien n'est pris à l'adversaire : l'actif sert même s'il n'a rien
    e = jouer(e, { type: 'activer', joueur: 0, source: port.uid });
    expect([e.joueurs[0].dollars, e.joueurs[1].dollars]).toEqual([5, 0]);
    refus(e, { type: 'activer', joueur: 0, source: port.uid }); // une fois par tour
  });

  it("empereur-eraserias-createur-de-monde (Eraserias) : Ancré, immobile, n'attaque pas ; au tour 10, se transforme en Eraserias - Destructeur de planète", () => {
    let e = positionVide('combat');
    const era = empereur(e, 0, 'empereur-eraserias-createur-de-monde', 3, 1, 'vrai');
    expect(era.motsCles).toContain('Ancré');
    expect(deplacementsPossibles(e, era.uid)).toEqual([]);
    expect(raisonNePeutPasAttaquer(e, pion(e, era.uid)!)).not.toBeNull();
    // Tour 9 à l'écran (17e tour de joueur) : rien.
    e.tour = 15;
    e = jusquAuTourDe(e, 0);
    expect(e.tour).toBe(17);
    expect(pion(e, era.uid)!.modele).toBe('empereur-eraserias-createur-de-monde');
    // Tour 10 : il se réveille, garde ses PV et prend 10 ATK.
    e = jusquAuTourDe(e, 0);
    expect(e.tour).toBe(19);
    const d = pion(e, era.uid)!;
    expect(d).toMatchObject({ modele: 'recompense-eraserias-destructeur-de-planete', empereur: 'vrai', pv: 10, atk: 10 });
    expect(d.motsCles).toEqual(expect.arrayContaining(['Vol', 'Explosif', 'Blindé']));
    expect(d.motsCles).not.toContain('Ancré');
  });
});

describe('Cases infectées : dégâts à la fin du tour (demande de Julian du 19/12/2026)', () => {
  function pionInfecte(options: Partial<OptionsRegles> = {}) {
    const e = positionVide('combat', options);
    const p = poser(e, TEMOIN, 0, 2, 3);
    fixerStats(e, p, { pv: 10 });
    e.casesInfectees = [{ x: 2, y: 3 }];
    return { e, p };
  }

  it("un pion qui finit le tour de son joueur sur une case infectée perd 2 PV, puis 3… ; rien au début de son tour", () => {
    const { e, p } = pionInfecte();
    let s = finirLeTour(e); // fin du tour du joueur 0
    expect(pion(s, p.uid)!.pv).toBe(8);
    s = jusquAuTourDe(s, 0); // fin du tour du joueur 1, puis début du tour du joueur 0 : rien
    expect(pion(s, p.uid)!.pv).toBe(8);
    s = finirLeTour(s);
    expect(pion(s, p.uid)!.pv).toBe(5);
  });

  it("les pions de l'adversaire ne sont pas touchés à la fin de votre tour", () => {
    const e = positionVide('combat');
    const q = poser(e, TEMOIN, 1, 2, 4);
    fixerStats(e, q, { pv: 10 });
    e.casesInfectees = [{ x: 2, y: 4 }];
    const s = finirLeTour(e);
    expect(pion(s, q.uid)!.pv).toBe(10);
    expect(pion(finirLeTour(s), q.uid)!.pv).toBe(8);
  });

  it('un Empereur tué par une case infectée à la fin de son tour fait perdre la partie', () => {
    const e = positionVide('combat');
    const { vrai0 } = empereurs(e);
    vrai0.pv = 2;
    e.casesInfectees = [{ x: 3, y: 0 }];
    const s = finirLeTour(e);
    expect(s.resultat?.vainqueur).toBe(1);
  });

  it("le tour où il entre sur la case, il ne perd que le PV de l'entrée (demande de Julian du 20/12/2026)", () => {
    const e = positionVide('combat');
    const p = poser(e, TEMOIN, 0, 2, 2);
    fixerStats(e, p, { pv: 10 });
    e.casesInfectees = [{ x: 2, y: 3 }];
    let s = jouer(e, { type: 'deplacer', joueur: 0, pion: p.uid, vers: { x: 2, y: 3 } });
    expect(pion(s, p.uid)!.pv).toBe(9);
    s = finirLeTour(s); // fin du tour où il est entré : rien de plus
    expect(pion(s, p.uid)!.pv).toBe(9);
    s = jusquAuTourDe(s, 0);
    s = finirLeTour(s); // il y est resté un tour : 2 PV
    expect(pion(s, p.uid)!.pv).toBe(7);
  });

  it("une partie d'avant (sans l'option du 20/12/2026) garde 1 PV à l'entrée et 2 à la fin du même tour", () => {
    const e = positionVide('combat', { infectionEpargneTourEntree: false });
    const p = poser(e, TEMOIN, 0, 2, 2);
    fixerStats(e, p, { pv: 10 });
    e.casesInfectees = [{ x: 2, y: 3 }];
    const s = finirLeTour(jouer(e, { type: 'deplacer', joueur: 0, pion: p.uid, vers: { x: 2, y: 3 } }));
    expect(pion(s, p.uid)!.pv).toBe(7);
  });

  it("une partie d'avant (sans l'option) garde les dégâts au début du tour", () => {
    const { e, p } = pionInfecte({ infectionFinDeTour: false });
    let s = finirLeTour(e);
    expect(pion(s, p.uid)!.pv).toBe(10);
    s = jusquAuTourDe(s, 0);
    expect(pion(s, p.uid)!.pv).toBe(8);
  });
});

describe('Un seul effet par case (demande de Julian du 19/12/2026)', () => {
  const c = { x: 2, y: 2 };

  it('fleurir une case infectée la désinfecte, et infecter une case fleurie la défleurit', () => {
    let e = positionVide('jeu');
    e.casesInfectees = [{ ...c }];
    e = surLaCase(e, 0, 'fleurir', c);
    expect(effetsDe(e, c)).toEqual(['fleurie']);
    e = surLaCase(e, 1, 'infecter', c);
    expect(effetsDe(e, c)).toEqual(['infectee']);
  });

  it('cendrer et détruire retirent aussi le dernier effet de la case', () => {
    let e = positionVide('jeu');
    e.casesInfectees = [{ ...c }];
    e = surLaCase(e, 0, 'cendrer', c);
    expect(effetsDe(e, c)).toEqual(['cendree']);
    e = surLaCase(e, 0, 'detruire_case', c);
    expect(effetsDe(e, c)).toEqual(['detruite']);
  });

  it("une case détruite le reste : on ne peut plus l'infecter, la fleurir ni la cendrer (réponse de Julian du 19/12/2026)", () => {
    const e = positionVide('jeu');
    e.casesDetruites = [{ ...c }];
    e.casesInfectees = [{ x: 5, y: 2 }]; // une autre case, pour que l'effet ait une cible
    for (const brique of ['fleurir', 'infecter', 'cendrer']) {
      const s = appliquerEffets(e, 0, [{ brique, cases: { qui: 'choix', objet: 'case' } } as Brique]).etat;
      if (s.decision) expect(s.decision.options.some((o) => 'case' in o && memeCase(c)(o.case))).toBe(false);
      expect(effetsDe(s, c)).toEqual(['detruite']);
    }
  });

  it("un piège, caché, ne retire pas l'effet de sa case et ne le perd pas", () => {
    let e = positionVide('jeu');
    e.casesInfectees = [{ ...c }];
    e.pieges.push({ uid: 'g1', proprietaire: 1, x: c.x, y: c.y, type: 'bombe', source: 'test' });
    e = surLaCase(e, 0, 'fleurir', c);
    expect(effetsDe(e, c)).toEqual(['fleurie', 'piege']);
  });

  it("une partie d'avant (sans l'option) cumule les effets", () => {
    let e = positionVide('jeu', { effetCaseUnique: false });
    e.casesInfectees = [{ ...c }];
    e = surLaCase(e, 0, 'fleurir', c);
    expect(effetsDe(e, c)).toEqual(['infectee', 'fleurie']);
  });
});
