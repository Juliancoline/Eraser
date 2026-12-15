// Chrono imposé (étape 7) : les actions que le serveur joue à la place d'un joueur dont le temps est écoulé.

import { describe, expect, it } from 'vitest';

import { actionsForcees, attente, forcer } from '../src/moteur/chrono.ts';
import { creerPartie, rejouer } from '../src/moteur/partie.ts';
import type { Etat } from '../src/moteur/types.ts';
import { decksDesTests, jouer } from './aide.ts';

/** Partie aux règles du jeu (tour libre), le joueur 1 commence. */
const partie = (): Etat => creerPartie({ graine: 7, options: { decksConstruits: decksDesTests(), premierJoueur: 0 } });

/** Hasard fixe pour les tests : toujours le premier élément. */
const premier = () => 0;

describe('Chrono imposé : actions forcées', () => {
  it('place les Empereurs, garde les mains, puis pioche, finit le tour et défausse à la place du joueur', () => {
    let e = partie();
    const attendus: string[] = [];
    // Placement des deux joueurs, puis mulligans.
    for (let i = 0; i < 4; i++) {
      const r = forcer(e, premier)!;
      attendus.push(r.action.type);
      e = r.etat;
    }
    expect(attendus).toEqual(['placer_empereurs', 'placer_empereurs', 'mulligan', 'mulligan']);
    expect(e.pions.filter((p) => p.empereur)).toHaveLength(4);
    // La pioche du premier tour s'est faite toute seule (8 cartes).
    expect(e.joueurs.map((j) => j.main.length)).toEqual([8, 7]);
    // Tour 1 du joueur 1 : fin du tour (8 cartes : pas de défausse, la main va jusqu'à 10).
    expect(attente(e)).toMatchObject({ joueur: 0, genre: 'tour', adverse: false });
    const types: string[] = [];
    while (e.joueurActif === 0 && !e.resultat) {
      const r = forcer(e, premier)!;
      types.push(r.action.type);
      e = r.etat;
    }
    expect(types).toEqual(['passer']);
    expect(e.joueurs[0].main).toHaveLength(8);
    expect(e.joueurActif).toBe(1);
    // Ces actions sont ordinaires : la partie se rejoue à l'identique.
    expect(rejouer(e.graine, e.options, e.historique)).toEqual(e);
  });

  it('ne place jamais les deux Empereurs sur la même case, et tire le vrai au hasard', () => {
    const e = partie();
    const [a] = actionsForcees(e, (n) => n - 1);
    expect(a).toMatchObject({ type: 'placer_empereurs', joueur: 0 });
    if (a.type !== 'placer_empereurs') return;
    expect(a.vrai).not.toEqual(a.faux);
    expect([a.vrai.y, a.faux!.y].every((y) => y < 2)).toBe(true);
  });

  it('répond à un choix en attente : refusé s\'il est facultatif, sinon la première option', () => {
    const e = partie();
    e.decision = { joueur: 1, modele: 'x', consigne: '', options: [{ nombre: 1 }, { nombre: 2 }], facultatif: true };
    expect(actionsForcees(e, premier)).toEqual([{ type: 'choisir', joueur: 1, option: -1 }, { type: 'choisir', joueur: 1, option: 0 }]);
    e.decision.facultatif = false;
    expect(actionsForcees(e, premier)).toEqual([{ type: 'choisir', joueur: 1, option: 0 }]);
    // Un choix demandé à l'autre joueur pendant le tour a son propre délai.
    e.phase = 'jeu';
    expect(attente(e)).toMatchObject({ joueur: 1, adverse: true });
  });

  it("l'abandon pour le temps le dit dans le résultat ; rien n'est forcé dans une partie terminée", () => {
    const e = jouer(partie(), { type: 'abandonner', joueur: 0, motif: 'temps' });
    expect(e.resultat).toEqual({ vainqueur: 1, raison: 'Abandon : trop de tours finis par le chrono.' });
    expect(forcer(e, premier)).toBeNull();
    expect(attente(e)).toBeNull();
  });
});
