// Parties en ligne (étape 7) : paires de la file d'attente, chrono imposé des parties trouvées (temps écoulé, tours
// manqués, abandon), avec une horloge simulée.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { decksParDefaut } from '../src/moteur/decks-depart.ts';
import { REGLES_EN_LIGNE } from '../src/moteur/en-ligne.ts';
import { erreursEnLigne } from '../src/moteur/en-ligne.ts';
import type { Etat } from '../src/moteur/types.ts';
import { FileAttente, formerPaires } from '../src/serveur/file-attente.ts';
import type { Entree } from '../src/serveur/file-attente.ts';
import { Parties } from '../src/serveur/parties.ts';
import type { Message } from '../src/serveur/parties.ts';

const C = REGLES_EN_LIGNE.chrono;
const decks = () => decksParDefaut();
const compte = (id: number) => ({ id, pseudo: `joueur${id}` });
const entree = (id: number, depuis: number): Entree => ({ compte: compte(id), deck: decks()[0], mode: 'amicale', depuis, vu: depuis });

/** L'état d'une partie gardée par le serveur. */
const etatDe = (parties: Parties, code: string): Etat => (parties as unknown as { parties: Map<string, { etat: Etat }> }).parties.get(code)!.etat;

describe('File d\'attente : formation des paires', () => {
  it('apparie d\'abord ceux qui attendent depuis le plus longtemps', () => {
    const paires = formerPaires([entree(3, 30), entree(1, 10), entree(2, 20)], new Map());
    expect(paires.map(([a, b]) => [a.compte.id, b.compte.id])).toEqual([[1, 2]]);
  });

  it('évite le dernier adversaire quand un autre joueur attend, sinon l\'accepte', () => {
    const derniers = new Map([[1, 2], [2, 1]]);
    expect(formerPaires([entree(1, 10), entree(2, 20), entree(3, 30)], derniers).map(([a, b]) => [a.compte.id, b.compte.id])).toEqual([[1, 3]]);
    expect(formerPaires([entree(1, 10), entree(2, 20)], derniers).map(([a, b]) => [a.compte.id, b.compte.id])).toEqual([[1, 2]]);
  });

  it('ne garde pas un joueur dont la page ne donne plus de nouvelles', () => {
    vi.useFakeTimers();
    try {
      const parties = new Parties(null);
      const file = new FileAttente(parties);
      file.entrer(compte(1), decks()[0], 'amicale');
      vi.advanceTimersByTime((REGLES_EN_LIGNE.file.sans_nouvelles + 1) * 1000);
      expect(file.etat(1)).toEqual({ statut: 'absent' });
      file.entrer(compte(1), decks()[0], 'amicale');
      file.entrer(compte(2), decks()[1], undefined);
      expect(file.etat(1)).toMatchObject({ statut: 'trouvee', dans: REGLES_EN_LIGNE.file.delai_depart * 1000 });
    } finally {
      vi.useRealTimers();
    }
  });

  it('les règles de data/en-ligne.json sont valides', () => {
    expect(erreursEnLigne(REGLES_EN_LIGNE)).toEqual([]);
    expect(erreursEnLigne({ ...REGLES_EN_LIGNE, chrono: { ...C, tour: 2 } }).length).toBeGreaterThan(0);
  });
});

describe('Chrono imposé des parties trouvées', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  /** Une partie trouvée entre les comptes 1 et 2, et les messages reçus par le joueur 0. */
  function partieTrouvee() {
    const parties = new Parties(null);
    const [a, b] = parties.creerTrouvee([{ compte: compte(1), deck: decks()[0] }, { compte: compte(2), deck: decks()[1] }]);
    const recus: Message[] = [];
    parties.abonner(a.code, { joueur: 0, envoyer: (m) => recus.push(m) });
    return { parties, a, b, recus, etat: () => etatDe(parties, a.code) };
  }

  it('place les Empereurs et garde la main d\'un joueur absent, après le délai de l\'écran « Adversaire trouvé »', () => {
    const { etat, recus } = partieTrouvee();
    expect(recus[0]!.trouvee).toBe(true);
    expect(recus[0]!.chrono).toMatchObject({ genre: 'placement', limite: C.placement });
    expect(recus[0]!.chrono!.restant).toBe((C.placement + REGLES_EN_LIGNE.file.delai_depart) * 1000);
    vi.advanceTimersByTime(C.placement * 1000);
    expect(etat().phase).toBe('placement'); // le délai de départ n'est pas encore écoulé
    vi.advanceTimersByTime(REGLES_EN_LIGNE.file.delai_depart * 1000);
    expect(etat().empereursPlaces.filter(Boolean)).toHaveLength(1);
    vi.advanceTimersByTime(C.placement * 1000);
    expect(etat().phase).toBe('pioche_depart');
    vi.advanceTimersByTime(2 * C.mulligan * 1000);
    expect(etat().phase).not.toBe('pioche_depart');
    // La pioche du premier tour se fait toute seule : le premier joueur a 8 cartes.
    expect(etat().joueurs.map((j) => j.main.length).sort()).toEqual([7, 8]);
    expect(etat().historique.map((x) => x.type)).toEqual(["placer_empereurs", "placer_empereurs", "mulligan", "mulligan"]);
  });

  /** Un tour joué par le joueur lui-même (la pioche s'est faite toute seule) : fin du tour, défausse s'il le faut. */
  function jouerSonTour(parties: Parties, code: string, jeton: string, etat: () => Etat): void {
    const j = etat().joueurActif;
    parties.agir(code, jeton, { type: 'passer', joueur: j });
    if (etat().phase === 'defausse') {
      const main = etat().joueurs[j].main;
      parties.agir(code, jeton, { type: 'defausser', joueur: j, cartes: main.slice(etat().options.tailleMainMax).map((c) => c.uid) });
    }
    expect(etat().joueurActif).not.toBe(j);
  }

  it('finit le tour d\'un joueur absent, et le fait perdre par abandon après trop de tours manqués de suite', () => {
    const { parties, a, b, etat } = partieTrouvee();
    vi.advanceTimersByTime((C.placement * 2 + REGLES_EN_LIGNE.file.delai_depart + C.mulligan * 2) * 1000);
    const premier = etat().premierJoueur;
    const second = premier === 0 ? 1 : 0;
    const jetons = [a.jeton, b.jeton];
    // Le second joueur joue ses tours lui-même ; le premier est absent.
    for (let tour = 1; tour <= C.tours_manques_abandon; tour++) {
      expect(etat().joueurActif).toBe(premier);
      expect(etat().resultat).toBeNull();
      vi.advanceTimersByTime(C.tour * 1000 - 1);
      expect(etat().joueurActif).toBe(premier);
      vi.advanceTimersByTime(1);
      if (tour === C.tours_manques_abandon) break;
      expect(etat().joueurActif).toBe(second);
      jouerSonTour(parties, a.code, jetons[second]!, etat);
    }
    expect(etat().resultat).toEqual({ vainqueur: second, raison: 'Abandon : trop de tours finis par le chrono.' });
    expect(etat().historique.at(-1)).toMatchObject({ type: 'abandonner', joueur: premier, motif: 'temps' });
    // Rien n'est plus programmé : la partie est finie.
    const n = etat().historique.length;
    vi.advanceTimersByTime(C.tour * 5000);
    expect(etat().historique).toHaveLength(n);
  });

  it('un tour joué par le joueur remet ses tours manqués à zéro', () => {
    const { parties, a, b, etat } = partieTrouvee();
    vi.advanceTimersByTime((C.placement * 2 + REGLES_EN_LIGNE.file.delai_depart + C.mulligan * 2) * 1000);
    const premier = etat().premierJoueur;
    const second = premier === 0 ? 1 : 0;
    const jetons = [a.jeton, b.jeton];
    // Le premier joueur manque tous ses tours sauf le 2e, joué lui-même ; le second joue tous les siens.
    for (let tour = 1; tour <= C.tours_manques_abandon + 1; tour++) {
      if (tour === 2) jouerSonTour(parties, a.code, jetons[premier]!, etat);
      else vi.advanceTimersByTime(C.tour * 1000);
      jouerSonTour(parties, a.code, jetons[second]!, etat);
    }
    expect(etat().resultat).toBeNull();
    // Le tour suivant manqué est le 3e de suite : abandon.
    vi.advanceTimersByTime(C.tour * 1000);
    expect(etat().resultat?.vainqueur).toBe(second);
  });

  it('le temps d\'un tour est mis de côté pendant un choix demandé à l\'adversaire', async () => {
    const { parties, a, etat, recus } = partieTrouvee();
    vi.advanceTimersByTime((C.placement * 2 + REGLES_EN_LIGNE.file.delai_depart + C.mulligan * 2) * 1000);
    expect(recus.at(-1)!.chrono).toMatchObject({ genre: 'tour', joueur: etat().joueurActif, limite: C.tour, restant: C.tour * 1000 });
    vi.advanceTimersByTime(10_000);
    // Un choix demandé à l'adversaire : le chrono passe à lui, le tour est suspendu.
    const p = (parties as unknown as { parties: Map<string, { etat: Etat }> }).parties.get(a.code)!;
    const actif = etat().joueurActif;
    const autre = actif === 0 ? 1 : 0;
    p.etat = { ...p.etat, decision: { joueur: autre, question: 'test', options: [{ libelle: 'oui' }], facultatif: false } as unknown as Etat['decision'] };
    (parties as unknown as { armer(p: unknown): void }).armer(p);
    const c = (parties as unknown as { parties: Map<string, { chrono: { joueur: number; adverse: boolean; suspendu?: { restant: number } } }> }).parties.get(a.code)!.chrono;
    expect(c).toMatchObject({ joueur: autre, adverse: true, suspendu: { restant: (C.tour - 10) * 1000 } });
    // Réponse de l'adversaire : le tour reprend où il en était.
    vi.advanceTimersByTime(3000);
    p.etat = { ...p.etat, decision: null };
    (parties as unknown as { armer(p: unknown): void }).armer(p);
    const repris = (parties as unknown as { parties: Map<string, { chrono: { joueur: number; fin: number } }> }).parties.get(a.code)!.chrono;
    expect(repris.joueur).toBe(actif);
    expect(repris.fin - Date.now()).toBe((C.tour - 10) * 1000);
  });
});
