// Mode « Beta test » (demande de Julian du 13/12/2026) : les parties de ce mode suivent les règles du jeu, avec les
// changements de data/beta-test.json. Premier changement : plus de limite d'actif de pion ni de bâtiment par tour.

import { describe, expect, it } from 'vitest';
import { appliquer, creerPartie, raisonNePeutPasActiver, rejouer } from '../src/moteur/partie.ts';
import { REGLES_PAR_DEFAUT, regles } from '../src/moteur/regles.ts';
import { erreursBeta, MODE_BETA } from '../src/moteur/beta.ts';
import type { Etat, OptionsRegles } from '../src/moteur/types.ts';
import { decksParDefaut } from '../src/moteur/decks-depart.ts';
import { FileAttente } from '../src/serveur/file-attente.ts';
import { lireOptionsReglables, Parties } from '../src/serveur/parties.ts';
import { decksDesTests, jouer, poser, poserBatiment, TEMOIN } from './aide.ts';
import { casesDeploiement, colonnesBatimentsAPortee, dansPlateau, destinations, hauteur, rangeeAbsolue, rangeeBatiments } from '../src/moteur/geometrie.ts';
import { dansMoitie } from '../src/moteur/selection.ts';
import { recalculer } from '../src/moteur/derive.ts';
import { lireMouvement } from '../src/moteur/notation.ts';

/** Partie aux règles du jeu (tour libre, un actif de chaque par tour), ou du mode Beta test. */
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

describe('Mode Beta test', () => {
  it('le fichier data/beta-test.json est bon et lève la limite des actifs', () => {
    expect(erreursBeta(MODE_BETA, REGLES_PAR_DEFAUT)).toEqual([]);
    expect(MODE_BETA.nom).toBe('Beta test');
    expect(MODE_BETA.regles).toMatchObject({ actifsPionsParTour: null, actifsBatimentsParTour: null });
  });

  it('refuse une option inconnue, une option de la partie et une valeur du mauvais genre', () => {
    const base = { nom: 'Beta test', description: '', changements: [] };
    expect(erreursBeta({ ...base, regles: { inconnue: 1 } }, REGLES_PAR_DEFAUT).join(' ')).toMatch(/inconnue/);
    expect(erreursBeta({ ...base, regles: { decksConstruits: null } }, REGLES_PAR_DEFAUT).join(' ')).toMatch(/ne se change pas/);
    expect(erreursBeta({ ...base, regles: { tailleMainMax: 'sept' } }, REGLES_PAR_DEFAUT).join(' ')).toMatch(/genre/);
    expect(erreursBeta({ ...base, regles: {}, changements: [{ titre: '' }] }, REGLES_PAR_DEFAUT).join(' ')).toMatch(/Changement 1/);
  });

  it('regles() applique les changements en mode Beta test seulement, et les options données passent après', () => {
    expect(regles().actifsPionsParTour).toBe(1);
    expect(regles({ modeJeu: 'beta' })).toMatchObject({ modeJeu: 'beta', actifsPionsParTour: null, actifsBatimentsParTour: null });
    expect(regles({ modeJeu: 'beta', actifsPionsParTour: 2 }).actifsPionsParTour).toBe(2);
  });

  it('jeu normal : un seul actif de pion et un seul de bâtiment par tour', () => {
    const e = partie({});
    e.joueurs[0].dollars = 20;
    const golem1 = poser(e, 'filitus-golem-de-pierre', 0, 0, 1);
    const golem2 = poser(e, 'filitus-golem-de-pierre', 0, 1, 1);
    const caserne1 = poserBatiment(e, 'universelles-caserne', 0, 0);
    const caserne2 = poserBatiment(e, 'universelles-caserne', 0, 1);
    const s = activer(activer(e, golem1.uid), caserne1.uid);
    expect(raisonNePeutPasActiver(s, golem2.uid)).toMatch(/un seul par tour/);
    expect(raisonNePeutPasActiver(s, caserne2.uid)).toMatch(/bâtiment ce tour/);
  });

  it('Beta test : chaque pion et chaque bâtiment utilise son actif, une fois par tour', () => {
    let e = partie({ modeJeu: 'beta' });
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

  it('une partie Beta test garde ses règles : rejouée, elle donne le même état', () => {
    const e = creerPartie({ graine: 9, options: { premierJoueur: 0, decksConstruits: decksDesTests(), modeJeu: 'beta' } });
    expect(e.options.actifsPionsParTour).toBeNull();
    const actions = [
      { type: 'placer_empereurs', joueur: 0, vrai: { x: 3, y: 0 }, faux: { x: 4, y: 0 } },
      { type: 'placer_empereurs', joueur: 1, vrai: { x: 3, y: 7 }, faux: { x: 4, y: 7 } },
    ] as const;
    const fin = jouer(e, ...actions);
    // Les options gardées suffisent, même si le mode venait à changer : elles portent déjà les valeurs du mode.
    const rejouee = rejouer(9, { ...fin.options, modeJeu: undefined }, [...actions]);
    expect(rejouee.options.actifsPionsParTour).toBeNull();
    expect(JSON.stringify(rejouee.pions)).toBe(JSON.stringify(fin.pions));
  });
});

describe('Mode Beta test en ligne', () => {
  const compte = (id: number) => ({ id, pseudo: `joueur${id}` });
  const etatDe = (parties: Parties, code: string): Etat => (parties as unknown as { parties: Map<string, { etat: Etat }> }).parties.get(code)!.etat;

  it('la page peut demander le mode, et seulement « beta » ou aucun', () => {
    expect(lireOptionsReglables({ modeJeu: 'beta' })).toEqual({ modeJeu: 'beta' });
    expect(lireOptionsReglables({ modeJeu: null })).toEqual({ modeJeu: null });
    expect(() => lireOptionsReglables({ modeJeu: 'classee' })).toThrow(/Mode de jeu invalide/);
  });

  it('salon : le créateur passe la partie en Beta test et l\'en sort ; les règles suivent', () => {
    const parties = new Parties(null);
    const s = parties.creer(lireOptionsReglables({ modeJeu: null }), undefined, compte(1));
    expect(etatDe(parties, s.code).options).toMatchObject({ actifsPionsParTour: 1 });
    expect(etatDe(parties, s.code).options.modeJeu).toBeUndefined();
    parties.regler(s.code, s.jeton, { modeJeu: 'beta' });
    expect(etatDe(parties, s.code).options).toMatchObject({ modeJeu: 'beta', actifsPionsParTour: null, actifsBatimentsParTour: null });
    // Un autre réglage garde le mode.
    parties.regler(s.code, s.jeton, { bacASable: true });
    expect(etatDe(parties, s.code).options).toMatchObject({ modeJeu: 'beta', bacASable: true, actifsPionsParTour: null });
    parties.regler(s.code, s.jeton, { modeJeu: null });
    expect(etatDe(parties, s.code).options).toMatchObject({ bacASable: true, actifsPionsParTour: 1, actifsBatimentsParTour: 1 });
    expect(etatDe(parties, s.code).options.modeJeu).toBeUndefined();
    const b = parties.creer({ modeJeu: 'beta' }, undefined, compte(2));
    expect(etatDe(parties, b.code).options).toMatchObject({ modeJeu: 'beta', actifsPionsParTour: null });
  });

  it('file d\'attente : les joueurs Beta test ne rencontrent que des joueurs Beta test, dans une partie Beta test', () => {
    const parties = new Parties(null);
    const file = new FileAttente(parties);
    const deck = decksParDefaut()[0];
    expect(file.entrer(compte(1), deck, 'beta')).toMatchObject({ statut: 'recherche', mode: 'beta' });
    expect(file.entrer(compte(2), deck, 'amicale')).toMatchObject({ statut: 'recherche', mode: 'amicale' });
    const t = file.entrer(compte(3), deck, 'beta');
    expect(t).toMatchObject({ statut: 'trouvee' });
    expect(file.etat(2)).toMatchObject({ statut: 'recherche' });
    const code = (t as { code: string }).code;
    expect(etatDe(parties, code).options).toMatchObject({ modeJeu: 'beta', actifsPionsParTour: null, bacASable: false });
    expect(() => file.entrer(compte(4), deck, 'inconnu')).toThrow(/inconnu/);
  });

  it('Beta test : plateau de 9 rangées, zones de déploiement aux deux bouts, rangée du milieu à personne', () => {
    expect(regles({ modeJeu: 'beta' }).rangeesPlateau).toBe(9);
    expect(regles({}).rangeesPlateau).toBe(8);
    const normal = partie({});
    expect(hauteur(normal)).toBe(8);
    expect(dansPlateau(normal, 0, 8)).toBe(false);
    const e = partie({ modeJeu: 'beta' });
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

  it('Beta test : un pion avance jusqu\'à la 9e rangée et tire sur les bâtiments derrière elle', () => {
    const e = partie({ modeJeu: 'beta' });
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

  it('Beta test : les Empereurs du second joueur se placent sur les rangées 8 et 9 du plateau', () => {
    const e = creerPartie({ graine: 3, options: { premierJoueur: 0, decksConstruits: decksDesTests(), modeJeu: 'beta' } });
    const s = jouer(e, { type: 'placer_empereurs', joueur: 0, vrai: { x: 3, y: 0 }, faux: { x: 4, y: 1 } });
    expect(() => appliquer(s, { type: 'placer_empereurs', joueur: 1, vrai: { x: 3, y: 6 }, faux: { x: 4, y: 8 } })).toThrow(/zone de déploiement/);
    const t = jouer(s, { type: 'placer_empereurs', joueur: 1, vrai: { x: 3, y: 8 }, faux: { x: 4, y: 7 } });
    expect(t.pions.filter((x) => x.proprietaire === 1).map((x) => x.y).sort()).toEqual([7, 8]);
  });
});
