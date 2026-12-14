// Chrono imposé (étape 7, parties trouvées par la file d'attente) : quand le temps du joueur attendu est écoulé, le
// serveur joue à sa place l'action qui fait avancer la partie sans rien décider pour lui. Le moteur ne lit pas
// l'heure : c'est le serveur qui décide que le temps est écoulé, puis applique ces actions ordinaires, enregistrées
// dans l'historique comme les autres (la partie se rejoue à l'identique).

import { tailleMainMaxDe } from './derive.ts';
import { TAILLE, dansPlateau, dansZoneDeploiement, pionEn } from './geometrie.ts';
import { appliquer, joueurAttendu, marionnettesActives, piocheARester } from './partie.ts';
import type { Resolution } from './partie.ts';
import { ErreurRegle } from './types.ts';
import type { Action, Case, Etat, IdJoueur } from './types.ts';

/**
 * Actions possibles, de la plus douce à la plus franche, pour le joueur attendu :
 * - un choix en attente : refusé s'il est facultatif, sinon la première option ;
 * - une pioche à la Voyance : la première carte regardée ;
 * - le placement des Empereurs : deux cases libres tirées au hasard de sa zone de déploiement, le vrai au hasard ;
 * - le mulligan : la main est gardée ;
 * - une production au choix : la première divinité proposée ;
 * - la défausse : les dernières cartes de la main ;
 * - sinon : la pioche du tour si elle reste à faire, puis la fin du tour.
 * hasard rend un entier de 0 à n − 1 (le serveur passe crypto.randomInt).
 */
export function actionsForcees(e: Etat, hasard: (n: number) => number): Action[] {
  if (e.resultat) return [];
  const j = joueurAttendu(e);
  const d = e.decision;
  if (d) return [...(d.facultatif ? [{ type: 'choisir', joueur: d.joueur, option: -1 } as Action] : []), { type: 'choisir', joueur: d.joueur, option: 0 }];
  if (e.pioche) return [{ type: 'garder_carte', joueur: e.pioche.joueur, index: 0 }];
  switch (e.phase) {
    case 'placement': {
      const libres: Case[] = [];
      for (let y = 0; y < TAILLE; y++) {
        for (let x = 0; x < TAILLE; x++) if (dansPlateau(x, y) && dansZoneDeploiement(e, j, y) && !pionEn(e, x, y)) libres.push({ x, y });
      }
      if (libres.length < 2) return [];
      const a = libres.splice(hasard(libres.length), 1)[0];
      const b = libres.splice(hasard(libres.length), 1)[0];
      return [{ type: 'placer_empereurs', joueur: j, vrai: a, faux: b }];
    }
    case 'pioche_depart': return [{ type: 'mulligan', joueur: j, cartes: [] }];
    case 'production': {
      const p = e.productionEnAttente[0];
      return p ? [{ type: 'choisir_production', joueur: j, batiment: p.batiment, deck: p.decks[0] }] : [];
    }
    case 'defausse': {
      const main = e.joueurs[j].main;
      const n = main.length - tailleMainMaxDe(e, j);
      return [{ type: 'defausser', joueur: j, cartes: main.slice(main.length - Math.max(0, n)).map((c) => c.uid) }];
    }
    default:
      if (marionnettesActives(e)) return [{ type: 'passer', joueur: j }];
      // La pioche du tour ne se fait au clic que dans les parties d'avant la pioche automatique (option piocheAuto).
      return [...(piocheARester(e) ? [{ type: 'piocher', joueur: j } as Action] : []), { type: 'passer', joueur: j }];
  }
}

/** Applique la première action forcée que le moteur accepte ; null si aucune ne l'est (ou partie terminée). */
export function forcer(e: Etat, hasard: (n: number) => number): (Resolution & { action: Action }) | null {
  for (const action of actionsForcees(e, hasard)) {
    try {
      return { ...appliquer(e, action), action };
    } catch (err) {
      if (!(err instanceof ErreurRegle)) throw err;
    }
  }
  return null;
}

/** Ce que mesure le chrono : la mise en place (placement, mulligan) ou un tour de jeu. */
export type GenreAttente = 'placement' | 'mulligan' | 'tour';

/**
 * L'attente en cours : qui doit jouer, et à quel titre. La clé change quand une nouvelle attente commence (nouveau
 * tour, autre joueur attendu) : le serveur repart alors d'un temps plein.
 */
export function attente(e: Etat): { joueur: IdJoueur; genre: GenreAttente; adverse: boolean; cle: string } | null {
  if (e.resultat) return null;
  const joueur = joueurAttendu(e);
  const genre: GenreAttente = e.phase === 'placement' ? 'placement' : e.phase === 'pioche_depart' ? 'mulligan' : 'tour';
  // Un choix demandé à l'adversaire du joueur actif pendant son tour (adverse) a son propre délai.
  const adverse = genre === 'tour' && joueur !== e.joueurActif;
  return { joueur, genre, adverse, cle: `${genre}:${e.tour}:${e.joueurActif}:${joueur}${adverse ? `:${e.historique.length}` : ''}` };
}
