// Règles du plateau et des actifs essayées dans l'ancien mode « Beta test » (13 au 16/12/2026) et adoptées comme règles
// du jeu le 17/12/2026 (demande de Julian) : actifs sans limite par tour, plateau de 9 rangées, mal de l'invocation
// contre les Empereurs restés dans leur moitié, pions bâtiments jusqu'à la rangée du milieu.

import { describe, expect, it } from 'vitest';
import { appliquer, casesDePose, ciblesPossibles, creerPartie, raisonNePeutPasActiver, rejouer } from '../src/moteur/partie.ts';
import { LEXIQUE_MOTS_CLES } from '../src/moteur/lexique.ts';
import { MODELES } from '../src/moteur/cartes.ts';
import catalogue from '../data/effets/catalogue.json' with { type: 'json' };
import { REGLES_PAR_DEFAUT, regles } from '../src/moteur/regles.ts';
import type { Etat, OptionsRegles } from '../src/moteur/types.ts';
import { decksParDefaut } from '../src/moteur/decks-depart.ts';
import { FileAttente } from '../src/serveur/file-attente.ts';
import { lireOptionsReglables, Parties } from '../src/serveur/parties.ts';
import { decksDesTests, jouer, poser, poserBatiment, TEMOIN } from './aide.ts';
import { casesDeploiement, colonnesBatimentsAPortee, dansPlateau, destinations, hauteur, rangeeAbsolue, rangeeBatiments } from '../src/moteur/geometrie.ts';
import { dansMoitie } from '../src/moteur/selection.ts';
import { recalculer } from '../src/moteur/derive.ts';
import { lireMouvement } from '../src/moteur/notation.ts';

/** Partie aux règles du jeu (tour libre), avec les options données. */
function partie(options: Partial<OptionsRegles>): Etat {
  const e = creerPartie({ graine: 3, options: { premierJoueur: 0, decksConstruits: decksDesTests(), ...options } });
  return jouer(e,
    { type: 'placer_empereurs', joueur: 0, vrai: { x: 3, y: 0 }, faux: { x: 4, y: 0 } },
    { type: 'placer_empereurs', joueur: 1, vrai: { x: 3, y: 7 }, faux: { x: 4, y: 7 } },
    { type: 'mulligan', joueur: 0, cartes: [] }, { type: 'mulligan', joueur: 1, cartes: [] },
    { type: 'piocher', joueur: 0 });
}

const activer = (e: Etat, source: string) => {
  let s = jouer(e, { type: 'activer', joueur: 0, source });
  while (s.decision) s = jouer(s, { type: 'choisir', joueur: s.decision.joueur, option: 0 });
  return s;
};

describe('Règles adoptées le 17/12/2026', () => {
  it('sont les règles par défaut', () => {
    expect(REGLES_PAR_DEFAUT).toMatchObject({
      rangeesPlateau: 9, malInvocationEmpereurs: true, malInvocationMoitie: true,
      actifsPionsParTour: null, actifsBatimentsParTour: null, rangeesPionsBatiments: 5,
    });
  });

  it("une partie enregistrée avant ces options garde le plateau de 8 rangées, sans mal de l'invocation", () => {
    const ancienne: Partial<OptionsRegles> = { ...REGLES_PAR_DEFAUT, actifsPionsParTour: 1, actifsBatimentsParTour: 1, rangeesPionsBatiments: 4 };
    delete ancienne.rangeesPlateau; delete ancienne.malInvocationEmpereurs; delete ancienne.malInvocationMoitie;
    expect(regles(ancienne)).toMatchObject({ rangeesPlateau: 8, malInvocationEmpereurs: false, malInvocationMoitie: false, actifsPionsParTour: 1 });
    // Une partie nouvelle (options partielles) prend les règles du jeu.
    expect(regles({ bacASable: true }).rangeesPlateau).toBe(9);
  });

  it('avec la limite (parties d\'avant) : un seul actif de pion et un seul de bâtiment par tour', () => {
    const e = partie({ actifsPionsParTour: 1, actifsBatimentsParTour: 1 });
    e.joueurs[0].dollars = 20;
    const golem1 = poser(e, 'filitus-golem-de-pierre', 0, 0, 1);
    const golem2 = poser(e, 'filitus-golem-de-pierre', 0, 1, 1);
    const caserne1 = poserBatiment(e, 'universelles-caserne', 0, 0);
    const caserne2 = poserBatiment(e, 'universelles-caserne', 0, 1);
    const s = activer(activer(e, golem1.uid), caserne1.uid);
    expect(raisonNePeutPasActiver(s, golem2.uid)).toMatch(/un seul par tour/);
    expect(raisonNePeutPasActiver(s, caserne2.uid)).toMatch(/bâtiment ce tour/);
  });

  it('chaque pion et chaque bâtiment utilise son actif, une fois par tour', () => {
    let e = partie({});
    e.joueurs[0].dollars = 20;
    const golems = [0, 1, 2].map((x) => poser(e, 'filitus-golem-de-pierre', 0, x, 1));
    const casernes = [0, 1, 2].map((x) => poserBatiment(e, 'universelles-caserne', 0, x));
    for (const g of golems) e = activer(e, g.uid);
    for (const c of casernes) e = activer(e, c.uid);
    expect(e.actifsDuTour).toEqual({ pions: 3, batiments: 3 });
    // Un même pion ou bâtiment ne l'utilise toujours qu'une fois.
    expect(raisonNePeutPasActiver(e, golems[0]!.uid)).not.toBeNull();
    expect(() => appliquer(e, { type: 'activer', joueur: 0, source: casernes[0]!.uid })).toThrow();
  });

  it('une partie garde ses règles : rejouée, elle donne le même état', () => {
    const e = creerPartie({ graine: 9, options: { premierJoueur: 0, decksConstruits: decksDesTests() } });
    expect(e.options.actifsPionsParTour).toBeNull();
    const actions = [
      { type: 'placer_empereurs', joueur: 0, vrai: { x: 3, y: 0 }, faux: { x: 4, y: 0 } },
      { type: 'placer_empereurs', joueur: 1, vrai: { x: 3, y: 8 }, faux: { x: 4, y: 7 } },
    ] as const;
    const fin = jouer(e, ...actions);
    const rejouee = rejouer(9, fin.options, [...actions]);
    expect(rejouee.options.rangeesPlateau).toBe(9);
    expect(JSON.stringify(rejouee.pions)).toBe(JSON.stringify(fin.pions));
  });
});

describe('En ligne : plus de mode Beta test à part', () => {
  const compte = (id: number) => ({ id, pseudo: `joueur${id}` });
  const etatDe = (parties: Parties, code: string): Etat => (parties as unknown as { parties: Map<string, { etat: Etat }> }).parties.get(code)!.etat;

  it("une page restée ouverte peut encore envoyer le mode : il est ignoré", () => {
    expect(lireOptionsReglables({ modeJeu: 'beta', bacASable: true })).toEqual({ bacASable: true });
    const parties = new Parties(null);
    const s = parties.creer(lireOptionsReglables({ modeJeu: 'beta' }), undefined, compte(1));
    expect(etatDe(parties, s.code).options).toMatchObject({ rangeesPlateau: 9, actifsPionsParTour: null });
  });

  it("file d'attente : une seule file ; « beta » (ancienne page) y entre comme une partie amicale", () => {
    const parties = new Parties(null);
    const file = new FileAttente(parties);
    const deck = decksParDefaut()[0];
    expect(file.entrer(compte(1), deck, 'beta')).toMatchObject({ statut: 'recherche', mode: 'amicale' });
    const t = file.entrer(compte(2), deck, 'amicale');
    expect(t).toMatchObject({ statut: 'trouvee' });
    const code = (t as { code: string }).code;
    expect(etatDe(parties, code).options).toMatchObject({ rangeesPlateau: 9, actifsPionsParTour: null, bacASable: false });
    expect(() => file.entrer(compte(4), deck, 'inconnu')).toThrow(/inconnu/);
  });
});

describe('Plateau de 9 rangées', () => {
  it('zones de déploiement aux deux bouts, rangée du milieu à personne', () => {
    const ancien = partie({ rangeesPlateau: 8 });
    expect(hauteur(ancien)).toBe(8);
    expect(dansPlateau(ancien, 0, 8)).toBe(false);
    const e = partie({});
    expect(hauteur(e)).toBe(9);
    expect(dansPlateau(e, 7, 8)).toBe(true);
    expect(dansPlateau(e, 0, 9)).toBe(false);
    expect(new Set(casesDeploiement(e, 0).map((c) => c.y))).toEqual(new Set([0, 1]));
    expect(new Set(casesDeploiement(e, 1).map((c) => c.y))).toEqual(new Set([7, 8]));
    expect(rangeeAbsolue(e, 1, 1)).toBe(8);
    expect(rangeeBatiments(e, 1)).toBe(9);
    // La rangée du milieu (y = 4) n'est dans la moitié d'aucun joueur.
    expect([dansMoitie(e, 0, 3), dansMoitie(e, 0, 4), dansMoitie(e, 1, 4), dansMoitie(e, 1, 5)]).toEqual([true, false, false, true]);
  });

  it('un pion avance jusqu\'à la 9e rangée et tire sur les bâtiments derrière elle', () => {
    const e = partie({});
    const p = poser(e, TEMOIN, 0, 2, 6);
    expect(destinations(e, p).some((c) => c.x === 2 && c.y === 8)).toBe(true);
    // Portée 4 V : depuis la rangée 6 (y = 5), la rangée de bâtiments adverse (y = 9) est à 4 cases ; depuis y = 4, à 5.
    p.base.portee = lireMouvement('4 V');
    p.y = 5;
    recalculer(e);
    expect(colonnesBatimentsAPortee(e, p)).toEqual([2]);
    p.y = 4;
    expect(colonnesBatimentsAPortee(e, p)).toEqual([]);
  });

  it('les Empereurs du second joueur se placent sur les rangées 8 et 9 du plateau', () => {
    const e = creerPartie({ graine: 3, options: { premierJoueur: 0, decksConstruits: decksDesTests() } });
    const s = jouer(e, { type: 'placer_empereurs', joueur: 0, vrai: { x: 3, y: 0 }, faux: { x: 4, y: 1 } });
    expect(() => appliquer(s, { type: 'placer_empereurs', joueur: 1, vrai: { x: 3, y: 6 }, faux: { x: 4, y: 8 } })).toThrow(/zone de déploiement/);
    const t = jouer(s, { type: 'placer_empereurs', joueur: 1, vrai: { x: 3, y: 8 }, faux: { x: 4, y: 7 } });
    expect(t.pions.filter((x) => x.proprietaire === 1).map((x) => x.y).sort()).toEqual([7, 8]);
  });
});

// Mal de l'invocation contre les Empereurs (demande de Julian du 14/12/2026) : un pion arrivé ce tour
// attaque les pions et les bâtiments, pas les Empereurs ; ses éclats d'Explosif les épargnent ; Enragé y échappe.
describe("Mal de l'invocation contre les Empereurs, et Enragé", () => {
  const avecMal = () => partie({});
  /** Le pion est en jeu depuis un tour précédent. */
  const ancien = (e: Etat, p: { arriveTour?: number }) => { p.arriveTour = e.tour - 1; };
  const empereurAdverse = (e: Etat) => e.pions.find((p) => p.empereur && p.proprietaire === 1 && p.x === 3)!;

  it('un pion arrivé ce tour ne peut pas viser un Empereur, mais attaque un pion ; au tour suivant, il vise l\'Empereur', () => {
    const e = avecMal();
    const emp = empereurAdverse(e);
    const p = poser(e, TEMOIN, 0, 3, 6); // juste devant l'Empereur adverse en (3, 7)
    const voisin = poser(e, TEMOIN, 1, 2, 6);
    expect(ciblesPossibles(e, p.uid).pions).toContain(voisin.uid);
    expect(ciblesPossibles(e, p.uid).pions).not.toContain(emp.uid);
    expect(() => appliquer(e, { type: 'attaquer', joueur: 0, pion: p.uid, cible: { pion: emp.uid } })).toThrow(/hors de portée/);
    const apres = jouer(e, { type: 'attaquer', joueur: 0, pion: p.uid, cible: { pion: voisin.uid } });
    expect(apres.pions.find((x) => x.uid === voisin.uid)).toBeUndefined();
    // En jeu depuis un tour précédent : l'Empereur est une cible.
    const f = avecMal();
    const q = poser(f, TEMOIN, 0, 3, 6);
    ancien(f, q);
    const empF = empereurAdverse(f);
    const pv = empF.pv;
    const g = jouer(f, { type: 'attaquer', joueur: 0, pion: q.uid, cible: { pion: empF.uid } });
    expect(g.pions.find((x) => x.uid === empF.uid)!.pv).toBe(pv - 2);
  });

  it("l'Empereur arrête toujours la ligne de tir", () => {
    const e = avecMal();
    const archer = poser(e, TEMOIN, 0, 3, 3);
    archer.base.portee = lireMouvement('4 H V');
    recalculer(e);
    const derriere = poser(e, TEMOIN, 1, 3, 4);
    // Rien entre l'archer et le pion : il le vise. L'Empereur adverse, plus loin, n'est pas une cible.
    expect(ciblesPossibles(e, archer.uid).pions).toEqual([derriere.uid]);
  });

  it("les éclats d'Explosif d'un pion arrivé ce tour épargnent les Empereurs, pas les pions", () => {
    const e = avecMal();
    const emp = empereurAdverse(e);
    const p = poser(e, TEMOIN, 0, 2, 6);
    p.base.motsCles.push('Explosif');
    recalculer(e);
    const cible = poser(e, TEMOIN, 1, 2, 7); // à côté de l'Empereur en (3, 7)
    const autre = poser(e, TEMOIN, 1, 1, 7);
    const pvEmp = emp.pv;
    const apres = jouer(e, { type: 'attaquer', joueur: 0, pion: p.uid, cible: { pion: cible.uid } });
    expect(apres.pions.find((x) => x.uid === emp.uid)!.pv).toBe(pvEmp);
    expect(apres.pions.find((x) => x.uid === autre.uid)).toBeUndefined();
  });

  it('un pion Enragé attaque un Empereur dès son arrivée', () => {
    const e = avecMal();
    const emp = empereurAdverse(e);
    const p = poser(e, TEMOIN, 0, 3, 6);
    p.base.motsCles.push('Enragé');
    recalculer(e);
    expect(ciblesPossibles(e, p.uid).pions).toContain(emp.uid);
  });

  it('sans la règle (parties d\'avant), un pion qui vient d\'arriver attaque un Empereur', () => {
    const e = partie({ malInvocationEmpereurs: false });
    const p = poser(e, TEMOIN, 0, 3, 6);
    expect(ciblesPossibles(e, p.uid).pions).toContain(empereurAdverse(e).uid);
  });

  it('un pion passé sous votre contrôle ce tour (Possession) compte comme arrivé ce tour', () => {
    const e = avecMal();
    const p = poser(e, TEMOIN, 1, 3, 6);
    ancien(e, p);
    p.proprietaire = 0;
    p.arriveTour = e.tour; // ce que fait la prise de contrôle (effets.ts)
    expect(ciblesPossibles(e, p.uid).pions).not.toContain(empereurAdverse(e).uid);
  });

  // Demande de Julian du 16/12/2026 : le mal de l'invocation ne protège un Empereur que dans sa moitié du plateau.
  it("un Empereur sorti de sa moitié n'est plus protégé (malInvocationMoitie)", () => {
    const e = partie({});
    const emp = e.pions.find((p) => p.empereur && p.proprietaire === 1 && p.x === 3)!;
    // Plateau de 9 : la moitié du joueur 2 est y 5 à 8 ; il est en (3, 7), dans sa moitié : protégé.
    expect(emp.y).toBe(7);
    const p = poser(e, TEMOIN, 0, 3, 6);
    expect(ciblesPossibles(e, p.uid).pions).not.toContain(emp.uid);
    // Sur la rangée du milieu (y 4), il n'est plus dans sa moitié : le pion arrivé ce tour l'attaque.
    const f = partie({});
    const empF = f.pions.find((x) => x.empereur && x.proprietaire === 1 && x.x === 3)!;
    empF.y = 4;
    const q = poser(f, TEMOIN, 0, 3, 3);
    expect(ciblesPossibles(f, q.uid).pions).toContain(empF.uid);
    const pv = empF.pv;
    const g = jouer(f, { type: 'attaquer', joueur: 0, pion: q.uid, cible: { pion: empF.uid } });
    expect(g.pions.find((x) => x.uid === empF.uid)!.pv).toBe(pv - 2);
    // Dans la moitié adverse, de même ; sans l'option (parties d'avant), il reste protégé partout.
    const h = partie({ malInvocationMoitie: false });
    const empH = h.pions.find((x) => x.empereur && x.proprietaire === 1 && x.x === 3)!;
    empH.y = 1;
    const r = poser(h, TEMOIN, 0, 3, 0);
    expect(ciblesPossibles(h, r.uid).pions).not.toContain(empH.uid);
  });

  it("les éclats d'Explosif touchent un Empereur sorti de sa moitié", () => {
    const e = partie({});
    const emp = e.pions.find((x) => x.empereur && x.proprietaire === 1 && x.x === 3)!;
    emp.y = 3; // moitié du joueur 1
    const p = poser(e, TEMOIN, 0, 2, 2);
    p.base.motsCles.push('Explosif');
    recalculer(e);
    const cible = poser(e, TEMOIN, 1, 2, 3);
    const pv = emp.pv;
    const apres = jouer(e, { type: 'attaquer', joueur: 0, pion: p.uid, cible: { pion: cible.uid } });
    expect(apres.pions.find((x) => x.uid === emp.uid)!.pv).toBe(pv - 2);
  });

  it("Enragé est un mot-clé du lexique, hors du d12", () => {
    expect(LEXIQUE_MOTS_CLES.map((m) => m.nom)).toContain('Enragé');
    expect((catalogue as { mots_cles: string[] }).mots_cles.indexOf('Enragé')).toBe(12);
  });
});

// Pions bâtiments sur la rangée du milieu (demande de Julian du 16/12/2026) : les 5 premières rangées de chaque camp,
// la rangée commune comprise ; les deux joueurs peuvent y poser.
describe('Pions bâtiments jusqu\'à la rangée du milieu', () => {
  const muraille = [...MODELES.values()].find((m) => m.types.includes('Pion bâtiment') && m.largeur === 1 && m.categorie === 'Pion')!;
  it('les deux joueurs posent un pion bâtiment sur la 5e rangée d\'un plateau de 9', () => {
    const e = partie({});
    for (const j of [0, 1] as const) {
      const ys = new Set(casesDePose(e, j, muraille).map((c) => c.y));
      expect(ys.has(4)).toBe(true);
      expect(ys.size).toBe(5);
    }
    // Les pions ordinaires restent dans la zone de déploiement.
    const ordinaire = [...MODELES.values()].find((m) => m.categorie === 'Pion' && !m.types.includes('Pion bâtiment') && m.largeur === 1)!;
    expect(new Set(casesDePose(e, 0, ordinaire).map((c) => c.y))).toEqual(new Set([0, 1]));
  });
});
