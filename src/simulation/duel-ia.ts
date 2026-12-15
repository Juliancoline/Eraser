// Parties complètes entre l'adversaire « Ordinateur » (src/ia/ia.ts) et l'IA des simulations (src/simulation/partie.ts),
// ou entre deux niveaux de l'Ordinateur, avec les decks de départ : sert à mesurer l'Ordinateur (npm run ia).

import { actionIA } from '../ia/ia.ts';
import type { MemoireIA, Niveau } from '../ia/ia.ts';
import { appliquer, creerPartie, joueurAttendu } from '../moteur/partie.ts';
import { ErreurRegle } from '../moteur/types.ts';
import type { Action, DeckConstruit, Etat, IdJoueur } from '../moteur/types.ts';
import { contexteIA, prochaineAction } from './partie.ts';

/** Un joueur : un niveau de l'Ordinateur, ou « ancienne » (l'IA des simulations). */
export type Joueur = Niveau | 'ancienne';

export interface OptionsDuel {
  graine: number;
  decks: [DeckConstruit, DeckConstruit];
  joueurs: [Joueur, Joueur];
  toursMax?: number;
  /** Options de règles en plus (Beta test…). */
  regles?: Record<string, unknown>;
}

export interface ResultatDuel {
  vainqueur: IdJoueur | null;
  raison: string;
  tours: number;
  /** Temps de réflexion en millisecondes de chaque joueur, et nombre de ses actions. */
  temps: [number, number];
  actions: [number, number];
  /** Actions refusées par le moteur, de chaque joueur (0 attendu). */
  refus: [number, number];
}

export function jouerDuel(o: OptionsDuel): ResultatDuel {
  const toursMax = o.toursMax ?? 40;
  const ancienne = contexteIA(o.decks, o.graine);
  let e: Etat = creerPartie({ graine: o.graine, options: { decksConstruits: o.decks, ...(o.regles ?? {}) } });
  const memoires: [MemoireIA | null, MemoireIA | null] = [null, null];
  const temps: [number, number] = [0, 0], actions: [number, number] = [0, 0], refuses: [number, number] = [0, 0];
  let tour = e.tour, actif = e.joueurActif, refus = 0;
  for (let pas = 0; !e.resultat && e.tour <= toursMax && pas < 8000; pas++) {
    if (e.tour !== tour || e.joueurActif !== actif) { tour = e.tour; actif = e.joueurActif; ancienne.essais = 0; }
    const j = joueurAttendu(e);
    const qui = o.joueurs[j];
    const debut = performance.now();
    let a: Action;
    if (qui === 'ancienne') a = prochaineAction(e, j, ancienne);
    else {
      const r = actionIA(e, j, { niveau: qui, graine: o.graine * 31 + j, memoire: memoires[j] });
      a = r.action; memoires[j] = r.memoire;
    }
    temps[j] += performance.now() - debut;
    actions[j]++;
    if (refus >= 2) { a = e.decision ? { type: 'choisir', joueur: j, option: e.decision.facultatif ? -1 : 0 } : { type: 'passer', joueur: j }; memoires[j] = null; }
    try {
      e = appliquer(e, a).etat;
      refus = 0;
    } catch (err) {
      if (!(err instanceof ErreurRegle)) throw new Error(`graine ${o.graine}, action ${JSON.stringify(a)} : ${(err as Error).stack}`);
      memoires[j] = null;
      refuses[j]++;
      if (++refus > 6) break;
    }
  }
  return {
    vainqueur: e.resultat?.vainqueur ?? null, raison: e.resultat?.raison ?? 'limite de tours', tours: e.tour,
    temps: [Math.round(temps[0]), Math.round(temps[1])], actions, refus: refuses,
  };
}
