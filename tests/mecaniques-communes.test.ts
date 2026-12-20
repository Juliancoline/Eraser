// Mécaniques communes ajoutées avec la mise à jour des cartes du 12/12/2026 : attaque en L, mots-clés des jetons,
// tir par-dessus la Muraille, pose des jetons « Pion bâtiment », faveurs et pioches au hasard, déclencheurs
// « fin_tour » et « subit_degats », bonus de portée, actifs utilisables deux fois, limites d'actifs et de déplacements,
// « peut agir de nouveau ». Ces tests ne dépendent d'aucune traduction de carte des decks : les capacités sont données
// aux pions par donnerCapacite() et les briques appliquées par appliquerEffets() (tests/aide.ts).

import { describe, expect, it } from 'vitest';
import jetonsBruts from '../data/cartes/jetons.json' with { type: 'json' };
import { JETONS, MODELES } from '../src/moteur/cartes.ts';
import { deplacementsMax, limiteActifs, recalculer } from '../src/moteur/derive.ts';
import { casesPortee, ciblesBatiments, ciblesPions, destinations } from '../src/moteur/geometrie.ts';
import { lireMouvement } from '../src/moteur/notation.ts';
import {
  appliquer, ciblesPossibles, deplacementsPossibles, raisonNePeutPasActiver, raisonNePeutPasBouger,
} from '../src/moteur/partie.ts';
import { etatPourIndices, vuePour } from '../src/moteur/vue.ts';
import { bataille } from '../src/simulation/armees.ts';
import { DECKS } from '../src/moteur/types.ts';
import type { Brique, Capacite, Deck, Etat, MotCle, Pion } from '../src/moteur/types.ts';
import {
  appliquerEffets, choisir, donnerCapacite, donnerCarte, fixerStats, jouer, jouerAvec, option, pion, poser, poserBatiment, positionVide, SOLIDE, TEMOIN,
} from './aide.ts';

const SOLDAT = 'universelles-mercenaire'; // la carte du Mercenaire, aucun effet
const GARDE = SOLIDE; // 1 / 5, déplacement 1 H V, portée 1 H V, sans capacité
const FORT = 'universelles-avant-poste'; // pion bâtiment immobile, longue portée
const BATIMENT = 'universelles-caserne';

/** Change la portée ou le déplacement propres d'un pion (notation des cartes). */
function mouvoir(e: Etat, p: Pion, quoi: 'portee' | 'deplacement', notation: string): void {
  p.base[quoi] = lireMouvement(notation);
  recalculer(e);
}

function donnerMotCle(e: Etat, p: Pion, mot: MotCle): void {
  p.base.motsCles.push(mot);
  recalculer(e);
}

/** Finit le tour du joueur actif (tour par phases des tests : pioche, puis les phases une à une). S'arrête sur un choix. */
function finirTour(etat: Etat): Etat {
  let e = etat;
  const j = e.joueurActif;
  const tour = e.tour;
  while (e.tour === tour && !e.decision && !e.resultat) {
    if (e.phase === 'pioche') e = jouer(e, { type: 'piocher', joueur: j });
    else e = jouer(e, { type: 'passer', joueur: j });
  }
  return e;
}

/** Amène le joueur actif à la phase demandée de son tour (tour par phases des tests). */
function jusquA(etat: Etat, phase: Etat['phase']): Etat {
  let e = etat;
  const j = e.joueurActif;
  while (e.phase !== phase) {
    if (e.phase === 'pioche') e = jouer(e, { type: 'piocher', joueur: j });
    else e = jouer(e, { type: 'passer', joueur: j });
    if (e.joueurActif !== j) throw new Error(`Phase « ${phase} » jamais atteinte.`);
  }
  return e;
}

const totalFaveurs = (e: Etat, j: 0 | 1) => DECKS.reduce((s, d) => s + e.joueurs[j].faveurs[d], 0);
const uids = (pions: Pion[]) => pions.map((p) => p.uid).sort();

// ---------------------------------------------------------------- 1. attaque en L

describe('Attaque en L (portée « L »)', () => {
  /** Un pion à portée L du joueur 0 en (3, 3), entouré de pions qui ne le gênent pas. */
  function position() {
    const e = positionVide('combat');
    const cavalier = poser(e, TEMOIN, 0, 3, 3);
    mouvoir(e, cavalier, 'portee', 'L');
    for (const [x, y] of [[3, 4], [4, 3], [4, 4], [2, 4]]) poser(e, GARDE, 1, x, y); // pions interposés, hors du saut
    return { e, cavalier };
  }

  it('vise les pions adverses à un saut de cavalier, par-dessus les pions, et pas les pions voisins', () => {
    const { e, cavalier } = position();
    const loin = poser(e, TEMOIN, 1, 4, 5);
    const cote = poser(e, TEMOIN, 1, 5, 2);
    poser(e, TEMOIN, 0, 1, 2); // un allié à un saut : jamais une cible
    poser(e, TEMOIN, 1, 3, 5); // en ligne droite à 2 cases : hors du saut
    expect(uids(ciblesPions(e, cavalier))).toEqual(uids([loin, cote]));
    expect(ciblesPossibles(e, cavalier.uid).pions.sort()).toEqual(uids([loin, cote]));
    const apres = jouer(e, { type: 'attaquer', joueur: 0, pion: cavalier.uid, cible: { pion: loin.uid } });
    expect(pion(apres, loin.uid)).toBeUndefined(); // 2 dégâts sur 2 PV
    expect(() => appliquer(e, { type: 'attaquer', joueur: 0, pion: cavalier.uid, cible: { pion: e.pions.find((p) => p.x === 3 && p.y === 4)!.uid } })).toThrow(/hors de portée/i);
  });

  it('montre au survol les 8 cases du saut qui sont sur le plateau, occupées ou non', () => {
    const { e, cavalier } = position();
    expect(casesPortee(e, cavalier)).toHaveLength(8);
    const coin = poser(e, TEMOIN, 0, 0, 0);
    mouvoir(e, coin, 'portee', 'L');
    expect(casesPortee(e, coin).map((c) => `${c.x},${c.y}`).sort()).toEqual(['1,2', '2,1']);
  });

  it('subit la Riposte de sa cible, même à distance', () => {
    const { e, cavalier } = position();
    const duelliste = poser(e, GARDE, 1, 5, 4);
    donnerMotCle(e, duelliste, 'Riposte');
    const apres = jouer(e, { type: 'attaquer', joueur: 0, pion: cavalier.uid, cible: { pion: duelliste.uid } });
    expect(pion(apres, duelliste.uid)!.pv).toBe(duelliste.pv - cavalier.atk);
    expect(pion(apres, cavalier.uid)!.pv).toBe(cavalier.pv - duelliste.atk);
  });

  it('avec Explosif, touche aussi les 4 cases en croix autour de la cible', () => {
    const e = positionVide('combat');
    const cavalier = poser(e, TEMOIN, 0, 3, 3);
    mouvoir(e, cavalier, 'portee', 'L');
    donnerMotCle(e, cavalier, 'Explosif');
    const cible = poser(e, GARDE, 1, 4, 5);
    const voisin = poser(e, GARDE, 1, 4, 6);
    const allie = poser(e, GARDE, 0, 5, 5);
    const apres = jouer(e, { type: 'attaquer', joueur: 0, pion: cavalier.uid, cible: { pion: cible.uid } });
    for (const p of [cible, voisin, allie]) expect(pion(apres, p.uid)!.pv).toBe(p.pv - cavalier.atk);
  });

  it("n'atteint pas la rangée de bâtiments depuis la dernière rangée", () => {
    const e = positionVide('combat');
    const cavalier = poser(e, TEMOIN, 0, 3, 7);
    poserBatiment(e, BATIMENT, 1, 3);
    expect(ciblesBatiments(e, cavalier)).toHaveLength(1); // portée 1 H V : le bâtiment de sa colonne
    mouvoir(e, cavalier, 'portee', 'L');
    expect(ciblesBatiments(e, cavalier)).toEqual([]);
  });

  it("n'est pas changée par un bonus de portée", () => {
    const { e, cavalier } = position();
    const { etat } = appliquerEffets(e, 0, [{ brique: 'modifier_stats', cible: { qui: 'tous', objet: 'pion', camp: 'allie' }, portee: 3 }]);
    const apres = pion(etat, cavalier.uid)!;
    expect(apres.portee).toEqual(cavalier.portee);
    expect(casesPortee(etat, apres)).toHaveLength(8);
  });

  it('« à sa portée » (effets) désigne les pions à un saut de cavalier', () => {
    const { e, cavalier } = position();
    const loin = poser(e, GARDE, 1, 4, 5);
    const { etat } = appliquerEffets(e, 0, [{ brique: 'infliger', cible: { qui: 'tous', objet: 'pion', camp: 'adverse', zone: 'portee' }, valeur: 1 }], cavalier);
    expect(pion(etat, loin.uid)!.pv).toBe(loin.pv - 1);
    for (const p of etat.pions.filter((q) => q.proprietaire === 1 && q.uid !== loin.uid)) expect(p.pv).toBe(p.pvMax);
  });

  it("l'IA des batailles d'armées s'en sert : un pion à portée L vient à bout d'un pion immobile sans défense", () => {
    // Un jeton immobile à 0 ATK ne peut ni fuir ni rendre les coups : seule l'attaque en L peut finir la bataille.
    const cible = [...JETONS.values()].find((j) => j.atk === 0 && j.deplacement.cases === 0)!;
    const cavalier = [...MODELES.values()].find((m) => m.categorie === 'Pion' && m.portee.saut && typeof m.atk === 'number' && m.atk > 0 && typeof m.pv === 'number');
    expect(cavalier, 'aucune carte de pion à portée L dans data/cartes').toBeDefined();
    for (const graine of [1, 2, 3]) expect(bataille([cavalier!.id], [cible.id], { graine }).vainqueur).toBe(0);
  });
});

// ---------------------------------------------------------------- 2. jetons

describe('Jetons : mots-clés innés et tir par-dessus la Muraille', () => {
  const jetons = jetonsBruts as { id: string; mots_cles?: string[]; tir_allie_par_dessus?: boolean }[];

  it('un jeton invoqué par un effet arrive avec les mots-clés de jetons.json', () => {
    for (const j of jetons) {
      const e = positionVide('jeu');
      let s = appliquerEffets(e, 0, [{ brique: 'invoquer', quoi: j.id, nombre: 1, ou: 'zone_deploiement' }]).etat;
      s = choisir(s, option(s, { case: { x: 2, y: 1 } }));
      const p = s.pions.find((q) => q.modele === j.id)!;
      expect([...p.motsCles].sort()).toEqual([...(j.mots_cles ?? [])].sort());
      expect([...p.base.motsCles].sort()).toEqual([...(j.mots_cles ?? [])].sort());
    }
    // Au moins un jeton a des mots-clés : le test vérifie bien quelque chose.
    expect(jetons.some((j) => (j.mots_cles ?? []).length > 0)).toBe(true);
  });

  it('un jeton posé par le bac à sable aussi', () => {
    const j = jetons.find((x) => (x.mots_cles ?? []).length > 0)!;
    const e = positionVide('jeu', { bacASable: true });
    const s = jouer(e, { type: 'bac_a_sable', joueur: 0, ordre: { op: 'poser', modele: j.id, pour: 1, case: { x: 4, y: 4 } } });
    expect([...s.pions[0].motsCles].sort()).toEqual([...j.mots_cles!].sort());
  });

  it('un Bouclier inné annule la première instance de dégâts, comme tout Bouclier', () => {
    const j = jetons.find((x) => (x.mots_cles ?? []).includes('Bouclier'))!;
    const e = positionVide('combat');
    const jeton = poser(e, j.id, 1, 3, 4);
    const soldat = poser(e, TEMOIN, 0, 3, 3);
    const r = jouerAvec(e, { type: 'attaquer', joueur: 0, pion: soldat.uid, cible: { pion: jeton.uid } });
    expect(r.evenements).toContainEqual(expect.objectContaining({ type: 'degats', victime: jeton.uid, montant: 0, annule: 'Bouclier' }));
    expect(pion(r.etat, jeton.uid)!.motsCles).not.toContain('Bouclier');
  });

  describe('jeton à « tir_allie_par_dessus » (Muraille)', () => {
    const muraille = jetons.find((x) => x.tir_allie_par_dessus)!;

    function position() {
      const e = positionVide('combat');
      const tireur = poser(e, TEMOIN, 0, 3, 1);
      mouvoir(e, tireur, 'portee', '5 H V');
      const mur = poser(e, muraille.id, 0, 3, 2);
      const adverse = poser(e, TEMOIN, 1, 3, 4);
      mouvoir(e, adverse, 'portee', '5 H V');
      return { e, tireur, mur, adverse };
    }

    it('existe dans jetons.json et le moteur le lit', () => {
      expect(muraille).toBeDefined();
      expect(JETONS.get(muraille.id)!.tirAllieParDessus).toBe(true);
      expect([...JETONS.values()].filter((j) => j.tirAllieParDessus)).toHaveLength(jetons.filter((x) => x.tir_allie_par_dessus).length);
    });

    it('les pions de son propriétaire tirent par-dessus, comme avec Rayon X', () => {
      const { e, tireur, adverse } = position();
      expect(ciblesPions(e, tireur)).toEqual([adverse]);
      // Sa ligne de tir passe la Muraille et s'arrête au pion adverse, comme toute ligne de tir.
      const enColonne = casesPortee(e, tireur).filter((c) => c.x === 3 && c.y > tireur.y).map((c) => c.y).sort();
      expect(enColonne).toEqual([2, 3, 4]);
      const apres = jouer(e, { type: 'attaquer', joueur: 0, pion: tireur.uid, cible: { pion: adverse.uid } });
      expect(pion(apres, adverse.uid)).toBeUndefined();
    });

    it("elle arrête le tir de l'adversaire, qui ne peut viser qu'elle", () => {
      const { e, mur, adverse } = position();
      expect(ciblesPions(e, adverse)).toEqual([mur]);
    });

    it('elle bloque les déplacements des deux camps', () => {
      const { e, tireur, adverse } = position();
      mouvoir(e, tireur, 'deplacement', '5 H V');
      mouvoir(e, adverse, 'deplacement', '5 H V');
      expect(destinations(e, tireur).some((c) => c.x === 3 && c.y >= 2)).toBe(false);
      expect(destinations(e, adverse).some((c) => c.x === 3 && c.y <= 2)).toBe(false);
    });

    it("un autre pion allié interposé arrête toujours le tir, et un pion ordinaire n'a pas ce pouvoir", () => {
      const { e, tireur, mur } = position();
      const ecran = poser(e, GARDE, 0, 3, 3);
      expect(ciblesPions(e, tireur)).toEqual([]);
      e.pions = e.pions.filter((p) => p !== ecran && p !== mur);
      poser(e, FORT, 0, 3, 2); // un pion bâtiment qui n'est pas une Muraille
      expect(ciblesPions(e, tireur)).toEqual([]);
    });
  });
});

// ---------------------------------------------------------------- 3. pose des jetons « Pion bâtiment »

describe('Emplacement « premieres_rangees » (jetons Pion bâtiment)', () => {
  const arbre = [...JETONS.values()].find((j) => j.types.includes('Pion bâtiment'))!;
  const invoquer: Brique[] = [{ brique: 'invoquer', quoi: arbre.id, nombre: 1, ou: 'premieres_rangees' }];

  it('propose au joueur les cases libres des 4 premières rangées de son camp', () => {
    const e = positionVide('jeu');
    poser(e, TEMOIN, 0, 0, 3);
    let s = appliquerEffets(e, 0, invoquer).etat;
    const cases = s.decision!.options.map((o) => ('case' in o ? o.case : null)!);
    expect(cases).toHaveLength(4 * 8 - 1);
    expect(cases.every((c) => c.y <= 3)).toBe(true);
    expect(cases.some((c) => c.x === 0 && c.y === 3)).toBe(false);
    s = choisir(s, option(s, { case: { x: 5, y: 3 } }));
    expect(s.pions.find((p) => p.modele === arbre.id)).toMatchObject({ x: 5, y: 3, proprietaire: 0 });
  });

  it('pour le joueur 2, ses 4 rangées sont de son côté', () => {
    const s = appliquerEffets(positionVide('jeu'), 1, invoquer).etat;
    expect(s.decision!.joueur).toBe(1);
    expect(s.decision!.options.every((o) => 'case' in o && o.case.y >= 4)).toBe(true);
  });

  it("suit l'option rangeesPionsBatiments ; sans elle, c'est la zone de déploiement", () => {
    const six = appliquerEffets(positionVide('jeu', { rangeesPionsBatiments: 6 }), 0, invoquer).etat;
    expect(six.decision!.options).toHaveLength(6 * 8);
    const sans = appliquerEffets(positionVide('jeu', { rangeesPionsBatiments: null }), 0, invoquer).etat;
    expect(sans.decision!.options).toHaveLength(2 * 8);
  });

  it('un jeton Pion bâtiment invoqué en « zone_deploiement » reste dans la zone de déploiement (le lieu écrit fait foi)', () => {
    const s = appliquerEffets(positionVide('jeu'), 0, [{ brique: 'invoquer', quoi: arbre.id, nombre: 1, ou: 'zone_deploiement' }]).etat;
    expect(s.decision!.options).toHaveLength(2 * 8);
  });
});

// ---------------------------------------------------------------- 4. faveurs et valeurs au hasard

describe('Faveurs au hasard et valeurs au hasard', () => {
  /** Applique les briques avec 40 états différents du générateur aléatoire. */
  const essais = (effets: Brique[]) => Array.from({ length: 40 }, (_, i) => {
    const e = positionVide('jeu');
    e.hasard = 1000 + 7919 * i;
    return { avant: e, apres: appliquerEffets(e, 0, effets).etat };
  });

  it('deck « aleatoire » : chaque faveur est tirée séparément parmi les 4 decks', () => {
    const resultats = essais([{ brique: 'gagner', ressource: 'faveur', deck: 'aleatoire', valeur: 4 }]);
    for (const { avant, apres } of resultats) expect(totalFaveurs(apres, 0) - totalFaveurs(avant, 0)).toBe(4);
    const decksTouches = resultats.map(({ avant, apres }) => DECKS.filter((d) => apres.joueurs[0].faveurs[d] > avant.joueurs[0].faveurs[d]).length);
    expect(Math.max(...decksTouches)).toBeGreaterThan(1); // plusieurs decks pour un même sort : des tirages séparés
    for (const d of DECKS) expect(resultats.some(({ avant, apres }) => apres.joueurs[0].faveurs[d] > avant.joueurs[0].faveurs[d])).toBe(true);
  });

  it('deck « aleatoire_unique » : un seul deck pour toute la valeur, jamais un deck de sauf_decks', () => {
    const resultats = essais([{ brique: 'gagner', ressource: 'faveur', deck: 'aleatoire_unique', valeur: 3, sauf_decks: ['filitus'] }]);
    const tires = new Set<Deck>();
    for (const { avant, apres } of resultats) {
      const gagnes = DECKS.filter((d) => apres.joueurs[0].faveurs[d] > avant.joueurs[0].faveurs[d]);
      expect(gagnes).toHaveLength(1);
      expect(apres.joueurs[0].faveurs[gagnes[0]] - avant.joueurs[0].faveurs[gagnes[0]]).toBe(3);
      tires.add(gagnes[0]);
    }
    expect([...tires].sort()).toEqual(['hera', 'khim_tay', 'renanda']);
  });

  it('sauf_decks vaut aussi pour les tirages séparés, et pour chaque joueur visé', () => {
    for (const { avant, apres } of essais([{ brique: 'gagner', ressource: 'faveur', deck: 'aleatoire', valeur: 5, sauf_decks: ['hera', 'renanda'], joueur: 'tous' }])) {
      for (const j of [0, 1] as const) {
        expect(totalFaveurs(apres, j) - totalFaveurs(avant, j)).toBe(5);
        expect(apres.joueurs[j].faveurs.hera).toBe(avant.joueurs[j].faveurs.hera);
        expect(apres.joueurs[j].faveurs.renanda).toBe(avant.joueurs[j].faveurs.renanda);
      }
    }
  });

  it('valeur {"hasard": [1, 2]} : un entier entre les deux bornes, tiré avec la graine de la partie', () => {
    const resultats = essais([{ brique: 'gagner', ressource: 'dollars', valeur: { hasard: [1, 2] } }]);
    const gains = resultats.map(({ avant, apres }) => apres.joueurs[0].dollars - avant.joueurs[0].dollars);
    expect([...new Set(gains)].sort()).toEqual([1, 2]);
    // Même état, même tirage : la partie se rejoue à l'identique.
    const e = positionVide('jeu');
    const brique: Brique[] = [{ brique: 'gagner', ressource: 'faveur', deck: 'hera', valeur: { hasard: [1, 6] } }];
    expect(appliquerEffets(e, 0, brique).etat.joueurs[0].faveurs).toEqual(appliquerEffets(e, 0, brique).etat.joueurs[0].faveurs);
    expect(appliquerEffets(e, 0, brique).etat.hasard).not.toBe(e.hasard);
  });

  it('une valeur au hasard sert aussi aux dégâts', () => {
    const subis = new Set<number>();
    for (let i = 0; i < 40; i++) {
      const e = positionVide('jeu');
      e.hasard = 1000 + 7919 * i;
      const cible = poser(e, GARDE, 1, 4, 4);
      const apres = appliquerEffets(e, 0, [{ brique: 'infliger', cible: { qui: 'tous', objet: 'pion', camp: 'adverse' }, valeur: { hasard: [2, 3] } }]).etat;
      subis.add(cible.pv - pion(apres, cible.uid)!.pv);
    }
    expect([...subis].sort()).toEqual([2, 3]);
  });
});

// ---------------------------------------------------------------- 5. pioche par un effet

describe('Pioche par un effet : toujours dans son propre deck', () => {
  it('« un deck aléatoire » : les cartes du dessus de son deck, sans choix', () => {
    const e = positionVide('jeu');
    const dessus = e.construits.piles[0].slice(0, 3);
    const r = appliquerEffets(e, 0, [{ brique: 'piocher', nombre: 3, deck: 'aleatoire' }]);
    const pioches = r.evenements.filter((ev) => ev.type === 'pioche_effet');
    expect(pioches).toHaveLength(3);
    expect(pioches.every((ev) => ev.type === 'pioche_effet' && ev.joueur === 0)).toBe(true);
    expect(r.etat.joueurs[0].main.slice(-3)).toEqual(dessus);
    expect(r.etat.decision).toBeNull(); // aucun choix de deck n'est demandé
  });

  it('« chacun des 4 decks » : 4 cartes de son deck', () => {
    const e = positionVide('jeu');
    const r = appliquerEffets(e, 0, [{ brique: 'piocher', nombre: 1, deck: 'tous' }]);
    expect(r.etat.joueurs[0].main).toHaveLength(e.joueurs[0].main.length + 4);
  });

  it("joueur « adversaire » ou « tous » : chacun pioche dans son deck", () => {
    const e = positionVide('jeu');
    const tous = appliquerEffets(e, 0, [{ brique: 'piocher', nombre: 1, deck: 'aleatoire', joueur: 'tous' }]);
    expect(tous.etat.joueurs[0].main).toHaveLength(e.joueurs[0].main.length + 1);
    expect(tous.etat.joueurs[1].main).toHaveLength(e.joueurs[1].main.length + 1);
    expect(tous.etat.joueurs[1].main.at(-1)).toEqual(e.construits.piles[1][0]);
    const adv = appliquerEffets(e, 0, [{ brique: 'piocher', nombre: 2, deck: 'aleatoire', joueur: 'adversaire' }]);
    expect(adv.etat.joueurs[0].main).toHaveLength(e.joueurs[0].main.length);
    expect(adv.etat.joueurs[1].main).toHaveLength(e.joueurs[1].main.length + 2);
  });

  it('sans carte dans son deck, rien ne se passe', () => {
    const e = positionVide('jeu');
    e.construits.piles = [[], []];
    const r = appliquerEffets(e, 0, [{ brique: 'piocher', nombre: 2, deck: 'aleatoire' }]);
    expect(r.etat.joueurs[0].main).toHaveLength(e.joueurs[0].main.length);
  });

  it('« chercher » dans son deck, et pose gratuite du pion trouvé', () => {
    const e = positionVide('jeu');
    e.construits.piles[0] = [{ uid: 'c-sort', modele: 'universelles-bandages-de-campagne' }, { uid: 'c-pion', modele: SOLDAT }];
    let s = appliquerEffets(e, 0, [{ brique: 'chercher', deck: 'aleatoire', filtre: { categorie: 'Pion' }, destination: 'pose_gratuite' }]).etat;
    s = choisir(s, option(s, { case: { x: 6, y: 1 } }));
    expect(s.pions.find((p) => p.modele === SOLDAT)).toMatchObject({ x: 6, y: 1, proprietaire: 0, carte: { uid: 'c-pion' } });
    expect(s.construits.piles[0].map((c) => c.uid)).toEqual(['c-sort']);
    expect(s.joueurs[0].main).toHaveLength(e.joueurs[0].main.length);
  });
});

// ---------------------------------------------------------------- 6. déclencheurs

describe('Déclencheur « fin_tour »', () => {
  const soin: Capacite = { declencheur: 'fin_tour', effets: [{ brique: 'soigner', cible: 'soi', valeur: 2 }] };

  it("agit à la fin du tour de son propriétaire, pas à la fin du tour de l'adversaire", () => {
    const e = positionVide('actifs');
    const mien = poser(e, GARDE, 0, 1, 1);
    const sien = poser(e, GARDE, 1, 1, 6);
    for (const p of [mien, sien]) { donnerCapacite(e, p, soin); p.pv = 1; }
    const r = jouerAvec(e, { type: 'passer', joueur: 0 });
    expect(pion(r.etat, mien.uid)!.pv).toBe(3);
    expect(pion(r.etat, sien.uid)!.pv).toBe(1);
    expect(r.etat.joueurActif).toBe(1);
    // Le soin a lieu avant la fin du tour.
    const types = r.evenements.map((ev) => ev.type);
    expect(types.indexOf('soin')).toBeGreaterThanOrEqual(0);
    expect(types.indexOf('soin')).toBeLessThan(types.indexOf('fin_tour'));
    const suivant = finirTour(r.etat);
    expect(pion(suivant, sien.uid)!.pv).toBe(3);
    expect(pion(suivant, mien.uid)!.pv).toBe(3);
  });

  it('vaut aussi pour un bâtiment, et en tour libre', () => {
    const e = positionVide('jeu', { tourLibre: true });
    e.piocheFaite = true;
    const b = poserBatiment(e, BATIMENT, 0, 2);
    donnerCapacite(e, b, { declencheur: 'fin_tour', effets: [{ brique: 'gagner', ressource: 'dollars', valeur: 5 }] });
    const dollars = e.joueurs[0].dollars;
    const apres = jouer(e, { type: 'passer', joueur: 0 });
    expect(apres.joueurs[0].dollars).toBe(dollars + 5);
    expect(apres.joueurActif).toBe(1);
  });

  it('une capacité donnée « ce tour » agit à la fin de ce tour, puis disparaît', () => {
    const e = positionVide('actifs');
    const p = poser(e, GARDE, 0, 1, 1);
    let s = appliquerEffets(e, 0, [{
      brique: 'donner_capacite', cible: { qui: 'tous', objet: 'pion', camp: 'allie' }, duree: 'ce_tour',
      capacite: { declencheur: 'fin_tour', effets: [{ brique: 'gagner', ressource: 'faveur', deck: 'renanda', valeur: 2 }] },
    }]).etat;
    const faveurs = s.joueurs[0].faveurs.renanda;
    s = jouer(s, { type: 'passer', joueur: 0 });
    expect(s.joueurs[0].faveurs.renanda).toBe(faveurs + 2);
    expect(s.modificateurs.some((m) => 'pion' in m.cible && m.cible.pion === p.uid)).toBe(false);
    s = finirTour(finirTour(s)); // le tour de l'adversaire, puis un nouveau tour du joueur
    expect(s.joueurs[0].faveurs.renanda).toBe(faveurs + 2);
  });

  it('si elle demande un choix, le tour ne finit qu\'après la réponse', () => {
    const e = positionVide('actifs');
    const p = poser(e, GARDE, 0, 1, 1);
    const a = poser(e, GARDE, 1, 2, 6);
    const b = poser(e, GARDE, 1, 5, 6);
    donnerCapacite(e, p, { declencheur: 'fin_tour', effets: [{ brique: 'infliger', cible: { qui: 'choix', objet: 'pion', camp: 'adverse' }, valeur: 2 }] });
    let s = jouer(e, { type: 'passer', joueur: 0 });
    expect(s.decision).toMatchObject({ joueur: 0 });
    expect(s).toMatchObject({ joueurActif: 0, tour: e.tour, finTourEnCours: true });
    expect(() => appliquer(s, { type: 'passer', joueur: 0 })).toThrow(/choix est en attente/);
    s = choisir(s, option(s, { pion: b.uid }));
    expect(pion(s, b.uid)!.pv).toBe(b.pv - 2);
    expect(pion(s, a.uid)!.pv).toBe(a.pv);
    expect(s).toMatchObject({ joueurActif: 1, tour: e.tour + 1, decision: null });
    expect(s.finTourEnCours).toBeUndefined();
  });

  it('vient avant la défausse de fin de tour', () => {
    const e = positionVide('actifs');
    e.options.mainPleineDetruite = false; // l'ancienne règle : défausse à la fin du tour
    const p = poser(e, GARDE, 0, 1, 1);
    donnerCapacite(e, p, { declencheur: 'fin_tour', effets: [{ brique: 'piocher', nombre: 1, deck: 'khim_tay' }] });
    while (e.joueurs[0].main.length < e.options.tailleMainMax) e.joueurs[0].main.push({ uid: `x${e.prochainUid++}`, modele: SOLDAT });
    const s = jouer(e, { type: 'passer', joueur: 0 });
    expect(s.joueurs[0].main).toHaveLength(e.options.tailleMainMax + 1);
    expect(s).toMatchObject({ phase: 'defausse', joueurActif: 0 });
  });
});

describe('Déclencheur « subit_degats »', () => {
  const prime: Capacite = { declencheur: 'subit_degats', effets: [{ brique: 'gagner', ressource: 'dollars', valeur: 1 }] };

  function position() {
    const e = positionVide('combat');
    const blesse = poser(e, GARDE, 1, 3, 4);
    donnerCapacite(e, blesse, prime);
    const soldat = poser(e, TEMOIN, 0, 3, 3);
    return { e, blesse, soldat, dollars: e.joueurs[1].dollars };
  }

  it('agit quand le pion subit les dégâts d\'une attaque', () => {
    const { e, blesse, soldat, dollars } = position();
    const s = jouer(e, { type: 'attaquer', joueur: 0, pion: soldat.uid, cible: { pion: blesse.uid } });
    expect(pion(s, blesse.uid)!.pv).toBe(blesse.pv - soldat.atk);
    expect(s.joueurs[1].dollars).toBe(dollars + 1);
    expect(s.degatsATraiter).toBeUndefined();
  });

  it('agit pour chaque instance de dégâts, effets et cases infectées compris', () => {
    const { e, blesse, dollars } = position();
    let s = appliquerEffets(e, 0, [
      { brique: 'infliger', cible: { qui: 'tous', objet: 'pion', camp: 'adverse' }, valeur: 1 },
      { brique: 'perdre_pv', cible: { qui: 'tous', objet: 'pion', camp: 'adverse' }, valeur: 1 },
    ]).etat;
    expect(s.joueurs[1].dollars).toBe(dollars + 2);
    // Case infectée : 1 dégât en y entrant.
    s.casesInfectees.push({ x: 3, y: 5 });
    s.joueurActif = 1;
    s = jouer(s, { type: 'deplacer', joueur: 1, pion: blesse.uid, vers: { x: 3, y: 5 } });
    expect(s.joueurs[1].dollars).toBe(dollars + 3);
  });

  it("n'agit pas si un Bouclier annule les dégâts, ni pour des dégâts de 0", () => {
    const { e, blesse, soldat, dollars } = position();
    donnerMotCle(e, blesse, 'Bouclier');
    let s = jouer(e, { type: 'attaquer', joueur: 0, pion: soldat.uid, cible: { pion: blesse.uid } });
    expect(s.joueurs[1].dollars).toBe(dollars);
    s = appliquerEffets(s, 0, [{ brique: 'infliger', cible: { qui: 'tous', objet: 'pion', camp: 'adverse' }, valeur: 0 }]).etat;
    expect(s.joueurs[1].dollars).toBe(dollars);
  });

  it('agit même si le pion meurt de ces dégâts, et l\'auteur des dégâts est « evenement »', () => {
    const { e, blesse, soldat } = position();
    donnerCapacite(e, blesse, { declencheur: 'subit_degats', effets: [{ brique: 'infliger', cible: { qui: 'evenement' }, valeur: 1 }] });
    fixerStats(e, soldat, { atk: 9 });
    const s = jouer(e, { type: 'attaquer', joueur: 0, pion: soldat.uid, cible: { pion: blesse.uid } });
    expect(pion(s, blesse.uid)).toBeUndefined();
    expect(s.joueurs[1].dollars).toBe(e.joueurs[1].dollars + 1);
    expect(pion(s, soldat.uid)!.pv).toBe(soldat.pv - 1);
  });

  it('se donne à un Empereur par donner_capacite : « chaque fois qu\'il subit des dégâts, piochez une carte »', () => {
    const e = positionVide('combat');
    const vrai = poser(e, 'empereur', 1, 3, 7, 'vrai');
    const faux = poser(e, 'empereur', 1, 4, 7, 'faux');
    poser(e, 'empereur', 0, 3, 0, 'vrai');
    const soldat = poser(e, TEMOIN, 0, 4, 6);
    let s = appliquerEffets(e, 1, [{
      brique: 'donner_capacite', cible: { qui: 'choix', objet: 'empereur', camp: 'allie' },
      capacite: { declencheur: 'subit_degats', effets: [{ brique: 'piocher', nombre: 1, deck: 'renanda' }] },
    }]).etat;
    expect(s.decision!.options).toHaveLength(2); // l'un de ses deux Empereurs, au choix
    s = choisir(s, option(s, { pion: faux.uid }));
    const main = s.joueurs[1].main.length;
    s = jouer(s, { type: 'attaquer', joueur: 0, pion: soldat.uid, cible: { pion: faux.uid } });
    expect(s.joueurs[1].main).toHaveLength(main + 1);
    expect(pion(s, faux.uid)!.pv).toBe(faux.pv - soldat.atk);
    // L'autre Empereur n'a pas reçu le passif.
    s = appliquerEffets(s, 0, [{ brique: 'infliger', cible: { qui: 'tous', objet: 'empereur', camp: 'adverse' }, valeur: 1 }]).etat;
    expect(pion(s, vrai.uid)!.pv).toBe(vrai.pv - 1);
    expect(s.joueurs[1].main).toHaveLength(main + 2); // une carte pour le faux, aucune pour le vrai
  });

  it('vaut pour la Riposte subie par un attaquant et pour un bâtiment', () => {
    const e = positionVide('combat');
    const attaquant = poser(e, GARDE, 0, 3, 7);
    donnerCapacite(e, attaquant, { declencheur: 'subit_degats', effets: [{ brique: 'gagner', ressource: 'dollars', valeur: 1 }] });
    const duelliste = poser(e, GARDE, 1, 4, 7);
    donnerMotCle(e, duelliste, 'Riposte');
    const b = poserBatiment(e, BATIMENT, 1, 3);
    donnerCapacite(e, b, { declencheur: 'subit_degats', effets: [{ brique: 'gagner', ressource: 'faveur', deck: 'renanda', valeur: 1 }] });
    const dollars = e.joueurs[0].dollars, renanda = e.joueurs[1].faveurs.renanda;
    let s = jouer(e, { type: 'attaquer', joueur: 0, pion: attaquant.uid, cible: { pion: duelliste.uid } });
    expect(s.joueurs[0].dollars).toBe(dollars + 1);
    s = appliquerEffets(s, 0, [{ brique: 'infliger', cible: { qui: 'tous', objet: 'batiment', camp: 'adverse' }, valeur: 1 }]).etat;
    expect(s.joueurs[1].faveurs.renanda).toBe(renanda + 1);
  });
});

// ---------------------------------------------------------------- 7. bonus de portée et de déplacement

describe('Bonus de portée (modifier_stats « portee »)', () => {
  it('permanent, sur un pion : il attaque une case plus loin', () => {
    const e = positionVide('combat');
    const soldat = poser(e, TEMOIN, 0, 3, 3);
    const cible = poser(e, GARDE, 1, 3, 5);
    expect(ciblesPions(e, soldat)).toEqual([]);
    const r = appliquerEffets(e, 0, [{ brique: 'modifier_stats', cible: { qui: 'choix', objet: 'pion_ou_empereur', camp: 'allie' }, portee: 1 }]);
    expect(r.evenements).toContainEqual({ type: 'stats', cible: soldat.uid, portee: 1 });
    let s = r.etat;
    expect(pion(s, soldat.uid)!.portee.cases).toBe(soldat.portee.cases + 1);
    s = jouer(s, { type: 'attaquer', joueur: 0, pion: soldat.uid, cible: { pion: cible.uid } });
    expect(pion(s, cible.uid)!.pv).toBe(cible.pv - soldat.atk);
    // Permanent : toujours là deux tours plus tard.
    s = finirTour(finirTour(s));
    expect(pion(s, soldat.uid)!.portee.cases).toBe(soldat.portee.cases + 1);
  });

  it('avec une durée, sur un Empereur : le bonus tombe à la fin du tour', () => {
    const e = positionVide('combat');
    const empereur = poser(e, 'empereur', 0, 3, 0, 'vrai');
    poser(e, 'empereur', 1, 3, 7, 'vrai');
    let s = appliquerEffets(e, 0, [{ brique: 'modifier_stats', cible: { qui: 'choix', objet: 'empereur', camp: 'allie' }, portee: 1, duree: 'ce_tour' }]).etat;
    expect(pion(s, empereur.uid)!.portee.cases).toBe(empereur.portee.cases + 1);
    expect(pion(s, empereur.uid)!.base.portee.cases).toBe(empereur.portee.cases);
    s = finirTour(s);
    expect(pion(s, empereur.uid)!.portee.cases).toBe(empereur.portee.cases);
  });

  it('« tous vos pions gagnent +3 de portée ce tour » ; un pion sans portée n\'en gagne pas', () => {
    const e = positionVide('combat');
    const a = poser(e, TEMOIN, 0, 1, 1), b = poser(e, GARDE, 0, 5, 1);
    const sansPortee = poser(e, [...JETONS.values()].find((j) => j.portee.cases === 0)!.id, 0, 6, 1);
    const adverse = poser(e, TEMOIN, 1, 1, 6);
    const s = appliquerEffets(e, 0, [{ brique: 'modifier_stats', cible: { qui: 'tous', objet: 'pion', camp: 'allie' }, portee: 3, duree: 'ce_tour' }]).etat;
    expect(pion(s, a.uid)!.portee.cases).toBe(a.portee.cases + 3);
    expect(pion(s, b.uid)!.portee.cases).toBe(b.portee.cases + 3);
    expect(pion(s, sansPortee.uid)!.portee.cases).toBe(0);
    expect(pion(s, adverse.uid)!.portee.cases).toBe(adverse.portee.cases);
    // La vue transmet la portée en vigueur : l'interface en tire les cibles avec les fonctions du moteur.
    const indices = etatPourIndices(vuePour(s, 0));
    expect(casesPortee(indices, indices.pions.find((p) => p.uid === a.uid)!).some((c) => c.x === 1 && c.y === 5)).toBe(true);
  });

  it('en aura : bonus continu, perdu quand le porteur quitte le jeu', () => {
    const e = positionVide('combat');
    const chef = poser(e, GARDE, 0, 0, 0);
    donnerCapacite(e, chef, { declencheur: 'aura', effets: [{ brique: 'modifier_stats', cible: { qui: 'tous', objet: 'pion_ou_empereur', camp: 'allie', filtre: { sauf_soi: true } }, portee: 2 }] });
    const soldat = poser(e, TEMOIN, 0, 3, 3);
    const empereur = poser(e, 'empereur', 0, 5, 0, 'faux');
    expect(soldat.portee.cases).toBe(3);
    expect(empereur.portee.cases).toBe(3);
    expect(chef.portee.cases).toBe(1);
    const s = appliquerEffets(e, 1, [{ brique: 'infliger', cible: { qui: 'tous', objet: 'pion', camp: 'adverse', zone: 'adjacent' }, valeur: 9 }], poser(e, TEMOIN, 1, 1, 0)).etat;
    expect(pion(s, chef.uid)).toBeUndefined();
    expect(pion(s, soldat.uid)!.portee.cases).toBe(1);
    expect(s.pions.find((p) => p.uid === empereur.uid)!.portee.cases).toBe(1);
  });
});

describe('« +1 déplacement » en aura limitée à la colonne d\'un bâtiment', () => {
  it('vos pions situés dans la colonne du bâtiment vont une case plus loin, les autres non', () => {
    const e = positionVide('combat');
    const port = poserBatiment(e, BATIMENT, 0, 2);
    donnerCapacite(e, port, { declencheur: 'aura', effets: [{ brique: 'modifier_stats', cible: { qui: 'tous', objet: 'pion', camp: 'allie', zone: 'colonne_batiment' }, deplacement: 1 }] });
    const dedans = poser(e, TEMOIN, 0, 2, 1);
    const dehors = poser(e, TEMOIN, 0, 6, 1);
    const adverse = poser(e, TEMOIN, 1, 2, 6);
    const immobile = poser(e, FORT, 0, 2, 0);
    expect(dedans.deplacement.cases).toBe(dehors.deplacement.cases + 1);
    expect(adverse.deplacement.cases).toBe(dehors.deplacement.cases);
    expect(immobile.deplacement.cases).toBe(0); // un pion immobile le reste
    expect(deplacementsPossibles(e, dedans.uid).some((c) => c.x === 2 && c.y === 4)).toBe(true);
    expect(deplacementsPossibles(e, dehors.uid).some((c) => c.y === 4)).toBe(false);
    // Hors de la colonne, le bonus disparaît ; il revient en y rentrant.
    mouvoir(e, dedans, 'deplacement', '2 H V');
    expect(dedans.deplacement.cases).toBe(3);
    let s = jouer(e, { type: 'deplacer', joueur: 0, pion: dedans.uid, vers: { x: 5, y: 1 } });
    expect(pion(s, dedans.uid)!.deplacement.cases).toBe(2);
    s = jusquA(finirTour(finirTour(s)), 'combat');
    expect(deplacementsPossibles(s, dedans.uid).some((c) => c.x === 2)).toBe(false); // 3 cases : hors d'atteinte sans le bonus
    s = jouer(s, { type: 'deplacer', joueur: 0, pion: dedans.uid, vers: { x: 3, y: 1 } });
    s = jusquA(finirTour(finirTour(s)), 'combat');
    s = jouer(s, { type: 'deplacer', joueur: 0, pion: dedans.uid, vers: { x: 2, y: 1 } });
    expect(pion(s, dedans.uid)!.deplacement.cases).toBe(3);
  });
});

// ---------------------------------------------------------------- 8. actifs et déplacements

describe('Actif utilisable plusieurs fois par tour (utilisations_par_tour)', () => {
  const actif = (n?: number): Capacite => ({ declencheur: 'actif', ...(n ? { utilisations_par_tour: n } : {}), effets: [{ brique: 'gagner', ressource: 'dollars', valeur: 1 }] });
  const REGLES = { actifsPionsParTour: 1, actifsBatimentsParTour: 1 };

  it('deux fois par tour pour ce pion ; la seconde ne compte pas dans la limite d\'un actif de pion par tour', () => {
    const e = positionVide('actifs', REGLES);
    const double = poser(e, GARDE, 0, 1, 1);
    donnerCapacite(e, double, actif(2));
    const autre = poser(e, GARDE, 0, 4, 1);
    donnerCapacite(e, autre, actif());
    const dollars = e.joueurs[0].dollars;
    let s = jouer(e, { type: 'activer', joueur: 0, source: double.uid });
    expect(s.actifsDuTour.pions).toBe(1);
    expect(pion(s, double.uid)).toMatchObject({ actifUtilise: false, actifsUtilises: 1 });
    expect(raisonNePeutPasActiver(s, double.uid)).toBeNull(); // la limite du tour est atteinte, mais pas pour lui
    expect(raisonNePeutPasActiver(s, autre.uid)).toMatch(/un seul par tour/);
    s = jouer(s, { type: 'activer', joueur: 0, source: double.uid });
    expect(s.joueurs[0].dollars).toBe(dollars + 2);
    expect(s.actifsDuTour.pions).toBe(1);
    expect(pion(s, double.uid)).toMatchObject({ actifUtilise: true, actifsUtilises: 2 });
    expect(raisonNePeutPasActiver(s, double.uid)).toMatch(/déjà utilisé/);
    expect(() => appliquer(s, { type: 'activer', joueur: 0, source: double.uid })).toThrow(/déjà utilisé/);
    // La vue transmet le compte : le navigateur en tire les mêmes indications.
    const indices = etatPourIndices(vuePour(jouer(e, { type: 'activer', joueur: 0, source: double.uid }), 0));
    expect(raisonNePeutPasActiver(indices, double.uid)).toBeNull();
    expect(raisonNePeutPasActiver(indices, autre.uid)).toMatch(/un seul par tour/);
  });

  it('si un autre pion a déjà utilisé l\'actif du tour, sa première utilisation est refusée', () => {
    const e = positionVide('actifs', REGLES);
    const double = poser(e, GARDE, 0, 1, 1);
    donnerCapacite(e, double, actif(2));
    const autre = poser(e, GARDE, 0, 4, 1);
    donnerCapacite(e, autre, actif());
    const s = jouer(e, { type: 'activer', joueur: 0, source: autre.uid });
    expect(raisonNePeutPasActiver(s, double.uid)).toMatch(/un seul par tour/);
  });

  it('le compte repart à son tour suivant ; sans limite de tour, deux fois aussi, pas trois', () => {
    const e = positionVide('actifs');
    const double = poser(e, GARDE, 0, 1, 1);
    donnerCapacite(e, double, actif(2));
    let s = jouer(e, { type: 'activer', joueur: 0, source: double.uid }, { type: 'activer', joueur: 0, source: double.uid });
    expect(() => appliquer(s, { type: 'activer', joueur: 0, source: double.uid })).toThrow(/déjà utilisé/);
    s = finirTour(finirTour(s));
    expect(pion(s, double.uid)).toMatchObject({ actifUtilise: false, actifsUtilises: 0 });
    expect(raisonNePeutPasActiver(jusquA(s, 'actifs'), double.uid)).toBeNull();
  });

  it('vaut aussi pour un bâtiment', () => {
    const e = positionVide('actifs', REGLES);
    const b = poserBatiment(e, BATIMENT, 0, 0);
    // Le bâtiment a déjà l'actif de sa carte (le premier) : on lui en donne un second, utilisable deux fois.
    donnerCapacite(e, b, actif(2));
    const index = 1;
    const dollars = e.joueurs[0].dollars;
    let s = jouer(e, { type: 'activer', joueur: 0, source: b.uid, capacite: index }, { type: 'activer', joueur: 0, source: b.uid, capacite: index });
    expect(s.joueurs[0].dollars).toBe(dollars + 2);
    expect(s.actifsDuTour.batiments).toBe(1);
    expect(s.batiments[0]).toMatchObject({ actifUtilise: true, actifsUtilises: 2 });
    s = finirTour(finirTour(s));
    expect(s.batiments[0]).toMatchObject({ actifUtilise: false, actifsUtilises: 0 });
  });
});

describe('Deux actifs sur un même pion', () => {
  const premier: Capacite = { declencheur: 'actif', cout: { dollars: 1 }, effets: [{ brique: 'gagner', ressource: 'faveur', deck: 'khim_tay', valeur: 1 }] };
  const second: Capacite = { declencheur: 'actif', cout: { faveurs: { hera: 2 } }, condition: { atk_min: 5 }, effets: [{ brique: 'gagner', ressource: 'faveur', deck: 'renanda', valeur: 1 }] };

  function position() {
    const e = positionVide('actifs');
    const p = poser(e, GARDE, 0, 1, 1);
    donnerCapacite(e, p, premier);
    donnerCapacite(e, p, second);
    e.joueurs[0].dollars = 3;
    e.joueurs[0].faveurs = { khim_tay: 0, hera: 2, filitus: 0, renanda: 0 };
    return { e, p };
  }

  it('la condition est évaluée pour chaque actif', () => {
    const { e, p } = position();
    expect(raisonNePeutPasActiver(e, p.uid)).toBeNull(); // l'un des deux au moins est utilisable
    expect(raisonNePeutPasActiver(e, p.uid, 0)).toBeNull();
    expect(raisonNePeutPasActiver(e, p.uid, 1)).toMatch(/condition/);
    expect(raisonNePeutPasActiver(e, p.uid, 2)).toMatch(/inconnu/);
    expect(() => appliquer(e, { type: 'activer', joueur: 0, source: p.uid, capacite: 1 })).toThrow(/condition/);
    fixerStats(e, p, { atk: 5 });
    expect(raisonNePeutPasActiver(e, p.uid, 1)).toBeNull();
  });

  it('chaque actif a son coût, et un seul des deux sert par tour', () => {
    const { e, p } = position();
    let s = jouer(e, { type: 'activer', joueur: 0, source: p.uid, capacite: 0 });
    expect(s.joueurs[0]).toMatchObject({ dollars: 2, faveurs: { khim_tay: 1, hera: 2 } });
    fixerStats(s, pion(s, p.uid)!, { atk: 5 });
    expect(raisonNePeutPasActiver(s, p.uid, 1)).toMatch(/déjà utilisé/);
    expect(() => appliquer(s, { type: 'activer', joueur: 0, source: p.uid, capacite: 1 })).toThrow(/déjà utilisé/);

    fixerStats(e, p, { atk: 5 });
    s = jouer(e, { type: 'activer', joueur: 0, source: p.uid, capacite: 1 });
    expect(s.joueurs[0]).toMatchObject({ dollars: 3, faveurs: { khim_tay: 0, hera: 0, renanda: e.joueurs[0].faveurs.renanda + 1 } });
    expect(() => appliquer(s, { type: 'activer', joueur: 0, source: p.uid, capacite: 0 })).toThrow(/déjà utilisé/);
  });

  it('un actif impayable est refusé sans consommer l\'actif du pion', () => {
    const { e, p } = position();
    e.joueurs[0].dollars = 0;
    expect(() => appliquer(e, { type: 'activer', joueur: 0, source: p.uid, capacite: 0 })).toThrow(/Ressources insuffisantes/);
    expect(pion(e, p.uid)!.actifUtilise).toBe(false);
  });

  it('un actif utilisable deux fois à côté d\'un actif ordinaire : le second usage ne vaut que pour lui', () => {
    const e = positionVide('actifs');
    const p = poser(e, GARDE, 0, 1, 1);
    donnerCapacite(e, p, { ...premier, cout: undefined, utilisations_par_tour: 2 });
    donnerCapacite(e, p, { ...second, cout: undefined, condition: undefined });
    const s = jouer(e, { type: 'activer', joueur: 0, source: p.uid, capacite: 0 });
    expect(raisonNePeutPasActiver(s, p.uid, 0)).toBeNull();
    expect(raisonNePeutPasActiver(s, p.uid, 1)).toMatch(/déjà utilisé/);
  });
});

describe('Coût « X faveurs » borné (x_min, x_max)', () => {
  it('« payez 1, 2 ou 3 faveurs » : le joueur choisit X entre les bornes, selon ce qu\'il possède', () => {
    const e = positionVide('actifs');
    const b = poserBatiment(e, BATIMENT, 0, 0);
    donnerCapacite(e, b, { declencheur: 'actif', cout: { faveurs_x: 'filitus', x_min: 1, x_max: 3 }, effets: [{ brique: 'gagner', ressource: 'dollars', valeur: { compteur: 'x_choisi' } }] });
    expect(() => appliquer(e, { type: 'activer', joueur: 0, source: b.uid, capacite: 1 })).toThrow(/Ressources insuffisantes/);
    e.joueurs[0].faveurs.filitus = 5;
    let s = jouer(e, { type: 'activer', joueur: 0, source: b.uid, capacite: 1 });
    expect(s.decision!.options).toEqual([{ nombre: 1 }, { nombre: 2 }, { nombre: 3 }]);
    s = choisir(s, option(s, { nombre: 2 }));
    expect(s.joueurs[0]).toMatchObject({ dollars: e.joueurs[0].dollars + 2, faveurs: { filitus: 3 } });
    // Avec 2 faveurs seulement : 1 ou 2.
    e.joueurs[0].faveurs.filitus = 2;
    expect(jouer(e, { type: 'activer', joueur: 0, source: b.uid, capacite: 1 }).decision!.options).toEqual([{ nombre: 1 }, { nombre: 2 }]);
  });
});

describe('Limite d\'actifs de bâtiment relevée par une aura (limite_actifs)', () => {
  const actif: Capacite = { declencheur: 'actif', effets: [{ brique: 'gagner', ressource: 'faveur', deck: 'renanda', valeur: 1 }] };

  function position() {
    const e = positionVide('actifs', { actifsPionsParTour: 1, actifsBatimentsParTour: 1 });
    const batiments = [0, 1, 2, 3].map((col) => poserBatiment(e, BATIMENT, 0, col));
    for (const b of batiments) donnerCapacite(e, b, actif);
    return { e, batiments };
  }
  /** L'actif donné par le test est le second du bâtiment (après celui de sa carte). */
  const activer = (e: Etat, uid: string) => jouer(e, { type: 'activer', joueur: 0, source: uid, capacite: 1 });

  it('tant que la carte est en jeu : jusqu\'à trois actifs de bâtiment par tour, chaque bâtiment une seule fois', () => {
    const { e, batiments } = position();
    expect(limiteActifs(e, 0, 'batiments')).toBe(1);
    donnerCapacite(e, batiments[3], { declencheur: 'aura', effets: [{ brique: 'limite_actifs', batiments: 3 }] });
    expect(limiteActifs(e, 0, 'batiments')).toBe(3);
    expect(limiteActifs(e, 1, 'batiments')).toBe(1);
    expect(limiteActifs(e, 0, 'pions')).toBe(1);
    let s = activer(e, batiments[0].uid);
    expect(raisonNePeutPasActiver(s, batiments[0].uid)).toMatch(/déjà utilisé/);
    s = activer(activer(s, batiments[1].uid), batiments[2].uid);
    expect(s.actifsDuTour.batiments).toBe(3);
    expect(s.joueurs[0].faveurs.renanda).toBe(e.joueurs[0].faveurs.renanda + 3);
    expect(raisonNePeutPasActiver(s, batiments[3].uid)).toMatch(/3 actifs de bâtiments déjà utilisés/);
    // Sans la carte, on retombe à un actif de bâtiment par tour.
    const sans = structuredClone(s);
    sans.modificateurs = sans.modificateurs.filter((m) => !(m.effet.genre === 'capacite' && m.effet.capacite.declencheur === 'aura'));
    sans.actifsDuTour.batiments = 1;
    expect(raisonNePeutPasActiver(sans, batiments[3].uid)).toMatch(/un seul par tour/);
    // La vue suffit au navigateur pour le savoir.
    expect(limiteActifs(etatPourIndices(vuePour(s, 0)), 0, 'batiments')).toBe(3);
  });

  it('ne lève pas une absence de limite, et ne baisse jamais la règle', () => {
    const e = positionVide('actifs');
    const b = poserBatiment(e, BATIMENT, 0, 0);
    donnerCapacite(e, b, { declencheur: 'aura', effets: [{ brique: 'limite_actifs', batiments: 3, pions: 0 }] });
    expect(limiteActifs(e, 0, 'batiments')).toBeNull();
    const f = positionVide('actifs', { actifsPionsParTour: 2, actifsBatimentsParTour: 1 });
    donnerCapacite(f, poserBatiment(f, BATIMENT, 0, 0), { declencheur: 'aura', effets: [{ brique: 'limite_actifs', batiments: 3, pions: 0 }] });
    expect(limiteActifs(f, 0, 'pions')).toBe(2);
  });
});

describe('Limite de pions déplacés (limite_deplacements)', () => {
  function position() {
    const e = positionVide('combat');
    const soldats = [0, 1, 2, 3, 4, 5, 6].map((x) => poser(e, TEMOIN, 0, x, 1));
    return { e, soldats };
  }
  const avancer = (e: Etat, p: Pion) => jouer(e, { type: 'deplacer', joueur: 0, pion: p.uid, vers: { x: p.x, y: p.y + 1 } });

  it('« votre limite de déplacement est de 6 pendant ce tour »', () => {
    const { e, soldats } = position();
    expect(deplacementsMax(e, 0)).toBe(3);
    let s = soldats.slice(0, 3).reduce(avancer, e);
    expect(raisonNePeutPasBouger(s, pion(s, soldats[3].uid)!)).toMatch(/3 pions déjà déplacés/);
    s = appliquerEffets(s, 0, [{ brique: 'limite_deplacements', valeur: 6 }]).etat;
    expect(deplacementsMax(s, 0)).toBe(6);
    expect(deplacementsMax(s, 1)).toBe(3);
    s = soldats.slice(3, 6).reduce(avancer, s);
    expect(s.pionsDeplaces).toHaveLength(6);
    expect(() => avancer(s, soldats[6])).toThrow(/6 pions déjà déplacés/);
    // La vue suffit au navigateur pour connaître la limite du tour.
    expect(deplacementsMax(etatPourIndices(vuePour(s, 0)), 0)).toBe(6);
    // Au tour suivant du joueur, la limite est revenue à 3.
    s = finirTour(finirTour(s));
    expect(deplacementsMax(s, 0)).toBe(3);
  });

  it('en aura : tant que la carte est en jeu, pour son propriétaire', () => {
    const { e } = position();
    const b = poserBatiment(e, BATIMENT, 0, 0);
    donnerCapacite(e, b, { declencheur: 'aura', effets: [{ brique: 'limite_deplacements', valeur: 5 }] });
    expect(deplacementsMax(e, 0)).toBe(5);
    expect(deplacementsMax(e, 1)).toBe(3);
  });

  it('jouée en phase des actifs du tour par phases, elle est signalée sans effet utile', () => {
    const e = positionVide('actifs');
    expect(appliquerEffets(e, 0, [{ brique: 'limite_deplacements', valeur: 6 }]).evenements).toContainEqual(expect.objectContaining({ type: 'sans_effet_utile' }));
    expect(appliquerEffets(positionVide('combat'), 0, [{ brique: 'limite_deplacements', valeur: 6 }]).evenements).not.toContainEqual(expect.objectContaining({ type: 'sans_effet_utile' }));
  });
});

describe('« Peut agir de nouveau » (agir_de_nouveau)', () => {
  const encore = (quoi: { deplacement?: boolean | number; attaque?: boolean | number }): Brique[] => [{ brique: 'agir_de_nouveau', cible: 'soi', ...quoi }];

  it('se déplacer de nouveau : un second déplacement, qui ne compte pas dans les 3 du tour', () => {
    const e = positionVide('combat');
    const p = poser(e, TEMOIN, 0, 3, 1);
    let s = jouer(e, { type: 'deplacer', joueur: 0, pion: p.uid, vers: { x: 3, y: 3 } });
    expect(raisonNePeutPasBouger(s, pion(s, p.uid)!)).toMatch(/Déjà déplacé/);
    s = appliquerEffets(s, 0, encore({ deplacement: true }), pion(s, p.uid)).etat;
    expect(raisonNePeutPasBouger(s, pion(s, p.uid)!)).toBeNull();
    s = jouer(s, { type: 'deplacer', joueur: 0, pion: p.uid, vers: { x: 3, y: 5 } });
    expect(pion(s, p.uid)).toMatchObject({ x: 3, y: 5 });
    expect(s.pionsDeplaces).toEqual([p.uid]);
    expect(raisonNePeutPasBouger(s, pion(s, p.uid)!)).toMatch(/Déjà déplacé/);
  });

  it('utilisé avant de bouger, il donne quand même deux déplacements ce tour', () => {
    const e = positionVide('combat');
    const p = poser(e, TEMOIN, 0, 3, 1);
    let s = appliquerEffets(e, 0, encore({ deplacement: true }), p).etat;
    s = jouer(s, { type: 'deplacer', joueur: 0, pion: p.uid, vers: { x: 3, y: 2 } }, { type: 'deplacer', joueur: 0, pion: p.uid, vers: { x: 3, y: 3 } });
    expect(pion(s, p.uid)).toMatchObject({ x: 3, y: 3 });
    expect(() => appliquer(s, { type: 'deplacer', joueur: 0, pion: p.uid, vers: { x: 3, y: 4 } })).toThrow(/Déjà déplacé/);
  });

  it('quand 3 autres pions ont déjà bougé, le déplacement gagné reste utilisable', () => {
    const e = positionVide('combat');
    const autres = [0, 1, 2].map((x) => poser(e, TEMOIN, 0, x, 1));
    const p = poser(e, TEMOIN, 0, 5, 1);
    let s = autres.reduce((etat, q) => jouer(etat, { type: 'deplacer', joueur: 0, pion: q.uid, vers: { x: q.x, y: 2 } }), e);
    expect(raisonNePeutPasBouger(s, pion(s, p.uid)!)).toMatch(/3 pions déjà déplacés/);
    s = appliquerEffets(s, 0, encore({ deplacement: true }), pion(s, p.uid)).etat;
    s = jouer(s, { type: 'deplacer', joueur: 0, pion: p.uid, vers: { x: 5, y: 2 } });
    expect(s.pionsDeplaces).toHaveLength(3);
    expect(raisonNePeutPasBouger(s, pion(s, p.uid)!)).not.toBeNull();
  });

  it('se déplacer et attaquer de nouveau après une élimination (capacité « elimine »)', () => {
    const e = positionVide('combat');
    const tueuse = poser(e, TEMOIN, 0, 3, 1);
    mouvoir(e, tueuse, 'deplacement', '2 H V');
    donnerCapacite(e, tueuse, { declencheur: 'elimine', condition: { objet: 'pion' }, effets: encore({ deplacement: true, attaque: true }) });
    const a = poser(e, TEMOIN, 1, 3, 4), b = poser(e, TEMOIN, 1, 5, 4), c = poser(e, GARDE, 1, 5, 6);
    let s = jouer(e,
      { type: 'deplacer', joueur: 0, pion: tueuse.uid, vers: { x: 3, y: 3 } },
      { type: 'attaquer', joueur: 0, pion: tueuse.uid, cible: { pion: a.uid } });
    expect(pion(s, a.uid)).toBeUndefined();
    // Elle a bougé et attaqué : elle recommence.
    s = jouer(s,
      { type: 'deplacer', joueur: 0, pion: tueuse.uid, vers: { x: 5, y: 3 } },
      { type: 'attaquer', joueur: 0, pion: tueuse.uid, cible: { pion: b.uid } });
    expect(pion(s, b.uid)).toBeUndefined();
    // Et encore, tant qu'elle élimine ; une attaque qui n'élimine pas met fin à la série.
    s = jouer(s,
      { type: 'deplacer', joueur: 0, pion: tueuse.uid, vers: { x: 5, y: 5 } },
      { type: 'attaquer', joueur: 0, pion: tueuse.uid, cible: { pion: c.uid } });
    expect(pion(s, c.uid)!.pv).toBe(c.pv - tueuse.atk);
    expect(ciblesPossibles(s, tueuse.uid).pions).toEqual([]);
    expect(raisonNePeutPasBouger(s, pion(s, tueuse.uid)!)).not.toBeNull();
    expect(s.pionsDeplaces).toEqual([tueuse.uid]);
  });

  it('attaquer de nouveau : une attaque de plus, pas de déplacement', () => {
    const e = positionVide('combat');
    const p = poser(e, TEMOIN, 0, 3, 3);
    const cible = poser(e, GARDE, 1, 3, 4);
    let s = jouer(e, { type: 'attaquer', joueur: 0, pion: p.uid, cible: { pion: cible.uid } });
    expect(ciblesPossibles(s, p.uid).pions).toEqual([]);
    s = appliquerEffets(s, 0, encore({ attaque: true }), pion(s, p.uid)).etat;
    expect(raisonNePeutPasBouger(s, pion(s, p.uid)!)).toMatch(/attaqué/);
    s = jouer(s, { type: 'attaquer', joueur: 0, pion: p.uid, cible: { pion: cible.uid } });
    expect(pion(s, cible.uid)!.pv).toBe(cible.pv - 2 * p.atk);
    // Le gain ne dure que ce tour.
    s = finirTour(finirTour(s));
    expect(pion(s, p.uid)).toMatchObject({ attaquesBonus: 0, deplacementsBonus: 0 });
  });
});

describe('Cases infectées et pièges dans les zones de déploiement (lexique du 13/12/2026)', () => {
  const infecterTout: Brique[] = [{ brique: 'infecter', cases: { qui: 'tous', objet: 'case', zone: 'plateau' } } as unknown as Brique];

  it('par défaut, les zones de déploiement peuvent être infectées et piégées', () => {
    const e = positionVide('jeu');
    expect(e.options.infectionZonesDeploiement).toBe(true);
    expect(e.options.piegesZonesDeploiement).toBe(true);
    const f = appliquerEffets(e, 0, infecterTout).etat;
    expect(f.casesInfectees).toHaveLength(64);
    let g = appliquerEffets(positionVide('jeu'), 0, [{ brique: 'poser_piege', piege: 'bombe', ou: 'plateau' } as unknown as Brique]).etat;
    expect(g.decision!.options).toHaveLength(64);
    g = choisir(g, option(g, { case: { x: 2, y: 0 } }));
    expect(g.pieges.map((p) => ({ x: p.x, y: p.y }))).toContainEqual({ x: 2, y: 0 });
  });

  it('avec les options à false, l\'ancienne règle revient : ni infection ni piège dans les zones de déploiement', () => {
    const e = positionVide('jeu', { infectionZonesDeploiement: false, piegesZonesDeploiement: false });
    const f = appliquerEffets(e, 0, infecterTout).etat;
    expect(f.casesInfectees).toHaveLength(32);
    expect(f.casesInfectees.every((c) => c.y >= 2 && c.y <= 5)).toBe(true);
    const g = appliquerEffets(e, 0, [{ brique: 'poser_piege', piege: 'bombe', ou: 'plateau' } as unknown as Brique]).etat;
    expect(g.decision!.options).toHaveLength(32);
  });
});

// ---------------------------------------------------------------- poussée bloquée

describe('Poussée bloquée : dégâts au pion repoussé et au pion derrière lui (règle du 14/12/2026)', () => {
  const repousser = (cases: number): Brique[] => [{ brique: 'repousser', cible: { qui: 'tous', objet: 'pion', camp: 'adverse' }, cases, direction: 'vers_son_camp' }];

  it('contre le bord : 1 dégât par case non parcourue', () => {
    const e = positionVide('jeu');
    const p = poser(e, TEMOIN, 1, 3, 6);
    fixerStats(e, p, { pv: 5 });
    const { etat, evenements } = appliquerEffets(e, 0, repousser(3));
    expect(pion(etat, p.uid)).toMatchObject({ x: 3, y: 7, pv: 3 });
    expect(evenements.filter((x) => x.type === 'degats' && x.raison === 'poussee')).toHaveLength(1);
  });

  it('contre un pion : le pion repoussé subit les dégâts, le pion derrière 1 de moins, même allié de celui qui pousse', () => {
    const e = positionVide('jeu');
    const p = poser(e, TEMOIN, 1, 3, 4);
    fixerStats(e, p, { pv: 5 });
    const derriere = poser(e, TEMOIN, 0, 3, 6);
    fixerStats(e, derriere, { pv: 5 });
    const { etat } = appliquerEffets(e, 0, repousser(3));
    expect(pion(etat, p.uid)).toMatchObject({ x: 3, y: 5, pv: 3 }); // 1 case parcourue, 2 manquantes
    expect(pion(etat, derriere.uid)).toMatchObject({ x: 3, y: 6, pv: 4 }); // 2 - 1
  });

  it('repoussé de 1 case contre un pion : 1 dégât, rien pour le pion derrière ; un Empereur derrière est touché aussi', () => {
    let e = positionVide('jeu');
    const p = poser(e, TEMOIN, 1, 3, 5);
    fixerStats(e, p, { pv: 5 });
    const derriere = poser(e, TEMOIN, 1, 3, 6);
    fixerStats(e, derriere, { pv: 5 });
    let r = appliquerEffets(e, 0, [{ brique: 'repousser', cible: { qui: 'choix', objet: 'pion', camp: 'adverse' }, cases: 1, direction: 'vers_son_camp' }]).etat;
    if (r.decision) r = choisir(r, option(r, { pion: p.uid }));
    expect(pion(r, p.uid)).toMatchObject({ x: 3, y: 5, pv: 4 });
    expect(pion(r, derriere.uid)).toMatchObject({ pv: 5 });

    e = positionVide('jeu');
    const q = poser(e, TEMOIN, 1, 3, 4);
    fixerStats(e, q, { pv: 5 });
    const empereur = poser(e, 'empereur', 1, 3, 6, 'faux');
    const pvEmpereur = empereur.pv;
    r = appliquerEffets(e, 0, repousser(3)).etat;
    expect(pion(r, q.uid)).toMatchObject({ y: 5, pv: 3 });
    expect(pion(r, empereur.uid)!.pv).toBe(pvEmpereur - 1);
  });

  it('contre une case détruite : dégâts au pion repoussé seulement', () => {
    const e = positionVide('jeu');
    const p = poser(e, TEMOIN, 1, 3, 4);
    fixerStats(e, p, { pv: 5 });
    e.casesDetruites.push({ x: 3, y: 5 });
    const { etat } = appliquerEffets(e, 0, repousser(2));
    expect(pion(etat, p.uid)).toMatchObject({ x: 3, y: 4, pv: 3 });
  });

  it('chaîne de pions repoussés ensemble : le plus avancé bouge d\'abord, puis chacun bute sur le suivant', () => {
    const e = positionVide('jeu');
    const a = poser(e, TEMOIN, 1, 3, 5);
    const b = poser(e, TEMOIN, 1, 3, 6);
    fixerStats(e, a, { pv: 9 });
    fixerStats(e, b, { pv: 9 });
    const { etat } = appliquerEffets(e, 0, repousser(3));
    // b : 1 case vers le bord, 2 manquantes (2 dégâts). a : 1 case, bute sur b, 2 manquantes (2 dégâts, et 1 à b).
    expect(pion(etat, b.uid)).toMatchObject({ x: 3, y: 7, pv: 6 });
    expect(pion(etat, a.uid)).toMatchObject({ x: 3, y: 6, pv: 7 });
  });

  it('un pion qui parcourt toutes ses cases ne subit rien ; une partie d\'avant la règle non plus', () => {
    let e = positionVide('jeu');
    const p = poser(e, TEMOIN, 1, 3, 3);
    fixerStats(e, p, { pv: 5 });
    expect(pion(appliquerEffets(e, 0, repousser(2)).etat, p.uid)).toMatchObject({ y: 5, pv: 5 });

    e = positionVide('jeu', { degatsPoussee: null });
    const q = poser(e, TEMOIN, 1, 3, 6);
    fixerStats(e, q, { pv: 5 });
    expect(pion(appliquerEffets(e, 0, repousser(3)).etat, q.uid)).toMatchObject({ y: 7, pv: 5 });
  });
});

// ---------------------------------------------------------------- mécaniques du 15/12/2026

describe('Ciel cendré (15/12/2026)', () => {
  const cendrer = (duree?: string): Brique[] => [{ brique: 'cendrer', cases: { qui: 'tous', objet: 'case' }, ...(duree ? { duree } : {}) }];

  it('ne cendre que la moitié du plateau de son joueur', () => {
    const e = positionVide('jeu');
    const { etat } = appliquerEffets(e, 0, cendrer());
    expect(etat.casesCendrees).toHaveLength(32);
    expect(etat.casesCendrees!.every((c) => c.y <= 3 && c.joueur === 0)).toBe(true);
  });

  it("protège ses pions des sorts et des actifs adverses, pas des attaques ; l'adversaire ne voit pas ce qu'ils sont", () => {
    const e = positionVide('jeu');
    const mien = poser(e, TEMOIN, 0, 3, 3);
    const adverse = poser(e, TEMOIN, 1, 3, 4);
    const cendre = appliquerEffets(e, 0, cendrer()).etat;
    // Un sort de l'adversaire ne peut pas le viser.
    const sort = appliquerEffets(cendre, 1, [{ brique: 'infliger', cible: { qui: 'choix', objet: 'pion', camp: 'adverse' }, valeur: 1 }]).etat;
    expect(pion(sort, mien.uid)!.pv).toBe(2);
    // Une attaque, si.
    const attaque = structuredClone(cendre);
    attaque.joueurActif = 1;
    attaque.phase = 'combat';
    expect(ciblesPossibles(attaque, adverse.uid).pions).toContain(mien.uid);
    // La vue de l'adversaire montre un pion caché, la sienne le vrai pion.
    const vueAdverse = vuePour(cendre, 1).pions.find((p) => p.uid === mien.uid)!;
    expect(vueAdverse).toMatchObject({ cache: true, modele: '?', motsCles: [] });
    expect(vuePour(cendre, 0).pions.find((p) => p.uid === mien.uid)!.modele).toBe(mien.modele);
    // Un pion adverse sur une case cendrée n'est pas caché (seuls les pions du joueur qui a cendré).
    const intrus = structuredClone(cendre);
    pion(intrus, adverse.uid)!.y = 2;
    expect(vuePour(intrus, 0).pions.find((p) => p.uid === adverse.uid)!.cache).toBeFalsy();
  });

  it("« jusqu'à votre prochain tour » : la case se dissipe au début du prochain tour de son joueur", () => {
    const e = positionVide('jeu');
    let r = appliquerEffets(e, 0, cendrer('jusqu_a_votre_prochain_tour')).etat;
    r = finirTour(r);
    expect(r.casesCendrees).toHaveLength(32);
    r = finirTour(r);
    expect(r.casesCendrees ?? []).toHaveLength(0);
  });
});

describe('Case fleurie, et infection au début du tour (15/12/2026)', () => {
  it('un pion qui entre sur une case fleurie, ou y commence son tour, se soigne de 1 PV', () => {
    const e = positionVide('combat');
    const p = poser(e, TEMOIN, 0, 3, 1);
    fixerStats(e, p, { pv: 5 });
    p.pv = 2;
    e.casesFleuries = [{ x: 3, y: 2 }];
    let r = jouer(e, { type: 'deplacer', joueur: 0, pion: p.uid, vers: { x: 3, y: 2 } });
    expect(pion(r, p.uid)!.pv).toBe(3);
    r = finirTour(finirTour(r));
    expect(pion(r, p.uid)!.pv).toBe(4);
  });

  it("un pion non Corrompu qui commence son tour sur une case infectée perd des PV (2 au premier tour depuis le 16/12/2026), et n'y est pas soigné", () => {
    const e = positionVide('jeu');
    const p = poser(e, TEMOIN, 0, 3, 1);
    fixerStats(e, p, { pv: 5 });
    p.pv = 3;
    e.casesInfectees = [{ x: 3, y: 1 }];
    const soin = appliquerEffets(e, 0, [{ brique: 'soigner', cible: { qui: 'tous', objet: 'pion', camp: 'allie' }, valeur: 2 }]).etat;
    expect(pion(soin, p.uid)!.pv).toBe(3);
    const bonus = appliquerEffets(e, 0, [{ brique: 'modifier_stats', cible: { qui: 'tous', objet: 'pion', camp: 'allie' }, atk: 1, pv: 2 }]).etat;
    expect(pion(bonus, p.uid)).toMatchObject({ pv: 3, atk: 3 }); // l'ATK, oui ; les PV, non
    const r = finirTour(finirTour(e));
    expect(pion(r, p.uid)!.pv).toBe(1);
    // Un Corrompu n'en souffre pas.
    const c = structuredClone(e);
    pion(c, p.uid)!.base.types = ['Corrompu'];
    recalculer(c);
    expect(pion(finirTour(finirTour(c)), p.uid)!.pv).toBe(3);
  });
});

describe('Infection croissante et cases occupées (note de Julian du 16/12/2026)', () => {
  it('un pion qui reste sur une case infectée perd 2, puis 3, 4 PV ; se déplacer remet le compte à zéro', () => {
    let e = positionVide('jeu');
    const p = poser(e, TEMOIN, 0, 3, 2);
    fixerStats(e, p, { pv: 30 });
    e.casesInfectees = [{ x: 3, y: 2 }, { x: 3, y: 3 }];
    const pertes: number[] = [];
    for (let n = 0; n < 3; n++) {
      const avant = pion(e, p.uid)!.pv;
      e = finirTour(finirTour(e));
      pertes.push(avant - pion(e, p.uid)!.pv);
    }
    expect(pertes).toEqual([2, 3, 4]);
    // Il sort puis revient sur une case infectée : 1 PV en y entrant, rien de plus à la fin de ce tour-là
    // (demande de Julian du 20/12/2026), et le compte repart à 2 au tour suivant.
    e.phase = 'combat';
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: p.uid, vers: { x: 3, y: 3 } });
    expect(pion(e, p.uid)!.pv).toBe(30 - 9 - 1);
    e = finirTour(finirTour(e));
    expect(pion(e, p.uid)!.pv).toBe(30 - 9 - 1);
    e = finirTour(finirTour(e));
    expect(pion(e, p.uid)!.pv).toBe(30 - 9 - 1 - 2);
    // Partie d'avant la règle : 1 PV à chaque tour.
    let f = positionVide('jeu', { infectionCroissante: false });
    const q = poser(f, TEMOIN, 0, 3, 2);
    fixerStats(f, q, { pv: 30 });
    f.casesInfectees = [{ x: 3, y: 2 }];
    f = finirTour(finirTour(finirTour(finirTour(f))));
    expect(pion(f, q.uid)!.pv).toBe(28);
  });

  it("une case occupée par un pion, allié ou adverse, ne peut pas être infectée (sauf la sienne par Hastur ou le piège Baril)", () => {
    const e = positionVide('jeu');
    poser(e, TEMOIN, 0, 3, 2);
    poser(e, TEMOIN, 1, 4, 5);
    const f = appliquerEffets(e, 0, [{ brique: 'infecter', cases: { qui: 'tous', objet: 'case', zone: 'plateau' } } as unknown as Brique]).etat;
    expect(f.casesInfectees).toHaveLength(62);
    expect(f.casesInfectees).not.toContainEqual({ x: 3, y: 2 });
    expect(f.casesInfectees).not.toContainEqual({ x: 4, y: 5 });
    // Partie d'avant la règle : toutes les cases.
    const g = appliquerEffets(positionVide('jeu', { infectionCasesLibres: false }), 0, [{ brique: 'infecter', cases: { qui: 'tous', objet: 'case', zone: 'plateau' } } as unknown as Brique]).etat;
    expect(g.casesInfectees).toHaveLength(64);
  });
});

describe('Effets de case à l\'arrivée (demande de Julian du 16/12/2026)', () => {
  it('un pion posé ou invoqué sur un piège le déclenche, et subit sa case infectée ou fleurie', () => {
    // Un pion joué depuis la main sur un piège Bombe adverse.
    let e = positionVide('jeu');
    e.pieges.push({ uid: 'g1', proprietaire: 1, x: 2, y: 1, type: 'bombe', source: 'test' });
    e.casesInfectees = [{ x: 4, y: 1 }];
    const uid = donnerCarte(e, 0, 'universelles-mercenaire');
    e.joueurs[0].dollars = 10;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 2, y: 1 } });
    // Le Mercenaire (3 PV) meurt de la Bombe (3 dégâts) dès son arrivée.
    expect(e.pions.find((p) => p.modele === 'universelles-mercenaire')).toBeUndefined();
    expect(e.joueurs[0].cimetiere.map((c) => c.uid)).toContain(uid);
    expect(e.pieges).toEqual([]);
    // Un jeton qui apparaît sur une case infectée (bac à sable) : 1 PV ; sur une case fleurie, soigné.
    e.options.bacASable = true;
    e = jouer(e, { type: 'bac_a_sable', joueur: 0, ordre: { op: 'poser', modele: 'jeton-milicien', pour: 0, case: { x: 4, y: 1 } } });
    const a = e.pions.find((p) => p.x === 4 && p.y === 1)!;
    expect(a.pv).toBe(a.base.pvMax - 1);
    // Partie d'avant la règle : rien à l'arrivée.
    let f = positionVide('jeu', { effetsCaseArrivee: false });
    f.pieges.push({ uid: 'g1', proprietaire: 1, x: 2, y: 1, type: 'bombe', source: 'test' });
    const u2 = donnerCarte(f, 0, 'universelles-mercenaire');
    f.joueurs[0].dollars = 10;
    f = jouer(f, { type: 'jouer_carte', joueur: 0, carte: u2, case: { x: 2, y: 1 } });
    expect(f.pieges).toHaveLength(1);
  });
});

describe('Production de deux divinités (« 1 / 2 / 3 faveurs Khim Tay et 1 / 2 / 3 faveurs Filitus »)', () => {
  it('chaque divinité reçoit toute la production, sans choix', () => {
    const e = positionVide('jeu');
    poserBatiment(e, 'khim-tay-sanctuaire-des-voiles', 0, 0, 2);
    const r = jouer(finirTour(finirTour(e)), { type: 'piocher', joueur: 0 });
    expect(r.decision).toBeFalsy();
    expect(r.joueurs[0].faveurs.khim_tay).toBe(e.joueurs[0].faveurs.khim_tay + 2);
    expect(r.joueurs[0].faveurs.filitus).toBe(e.joueurs[0].faveurs.filitus + 2);
  });
});

describe('Transformer un jeton (Marche de la forêt)', () => {
  it("l'Arbre devient une Dryade neuve sur sa case, sans mourir", () => {
    const e = positionVide('jeu');
    const arbre = poser(e, 'jeton-arbre-gardien', 0, 3, 2);
    const etat = e;
    const r = appliquerEffets(etat, 0, [{ brique: 'transformer', cible: { qui: 'tous', objet: 'pion', camp: 'allie', filtre: { jeton: 'jeton-arbre-gardien' } }, en: 'jeton-dryade' }]);
    const dryade = pion(r.etat, arbre.uid)!;
    expect(dryade).toMatchObject({ modele: 'jeton-dryade', x: arbre.x, y: arbre.y, pv: JETONS.get('jeton-dryade')!.pv });
    expect(r.evenements.some((x) => x.type === 'elimination')).toBe(false);
  });
});

describe('Soins et PV max (règle rappelée par Julian le 16/12/2026)', () => {
  it('un soin ne dépasse pas les PV max ; un gain de PV relève le maximum, que le soin peut ensuite remplir', () => {
    const e = positionVide('combat');
    const p = poser(e, TEMOIN, 0, 3, 2);
    expect([p.pv, p.pvMax]).toEqual([2, 2]);
    // Blessé à 1, soigné de 5 : il revient à 2, pas au-delà.
    p.pv = 1;
    let s = appliquerEffets(e, 0, [{ brique: 'soigner', cible: 'soi', valeur: 5 }], p).etat;
    expect([pion(s, p.uid)!.pv, pion(s, p.uid)!.pvMax]).toEqual([2, 2]);
    // « Gagne +3 PV » : 5 / 5.
    s = appliquerEffets(s, 0, [{ brique: 'modifier_stats', cible: 'soi', pv: 3 }], pion(s, p.uid)!).etat;
    expect([pion(s, p.uid)!.pv, pion(s, p.uid)!.pvMax]).toEqual([5, 5]);
    // Blessé à 1, soigné de 10 : il revient au nouveau maximum, 5.
    pion(s, p.uid)!.pv = 1;
    s = appliquerEffets(s, 0, [{ brique: 'soigner', cible: 'soi', valeur: 10 }], pion(s, p.uid)!).etat;
    expect(pion(s, p.uid)!.pv).toBe(5);
  });
});
