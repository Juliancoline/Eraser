// Parties en ligne (étape 7, 13/12/2026) : règles de la file d'attente, du chrono imposé et de la discussion, lues
// dans data/en-ligne.json. Proposées par Claude, réglées par Julian dans l'atelier (onglet « Paquets », section
// « Parties en ligne »). Le code n'en contient aucun chiffre.

import donnees from '../../data/en-ligne.json' with { type: 'json' };

export interface ReglesEnLigne {
  /** Chrono imposé aux parties trouvées par la file, en secondes. */
  chrono: {
    /** Temps d'un tour de jeu. */
    tour: number;
    /** Temps pour placer ses Empereurs. */
    placement: number;
    /** Temps pour garder sa main ou faire son mulligan. */
    mulligan: number;
    /** Temps pour répondre à un choix demandé pendant le tour de l'adversaire. */
    choix_adverse: number;
    /** Tours de suite finis par le chrono avant que le joueur perde par abandon. */
    tours_manques_abandon: number;
  };
  file: {
    /** Secondes entre « Adversaire trouvé » et l'arrivée au plateau. */
    delai_depart: number;
    /** Un joueur dont la page ne donne plus de nouvelles depuis ce temps sort de la file. */
    sans_nouvelles: number;
  };
  discussion: {
    /** Caractères d'un message. */
    longueur_max: number;
    /** Messages qu'un joueur peut envoyer par minute. */
    messages_par_minute: number;
    /** Messages gardés avec la partie (les plus anciens s'effacent). */
    messages_gardes: number;
  };
}

const entier = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;

/** Ce qui ne va pas dans ces règles (vide : elles sont bonnes). Sert au jeu, aux tests, à l'atelier et au report. */
export function erreursEnLigne(brut: unknown): string[] {
  if (typeof brut !== 'object' || brut === null) return ['Règles des parties en ligne manquantes.'];
  const r = brut as ReglesEnLigne;
  const e: string[] = [];
  const verifier = (v: unknown, nom: string, min: number, max: number) => {
    if (!entier(v, min, max)) e.push(`${nom} : un nombre entier de ${min} à ${max}.`);
  };
  verifier(r.chrono?.tour, 'Temps d\'un tour', 10, 600);
  verifier(r.chrono?.placement, 'Temps du placement des Empereurs', 10, 600);
  verifier(r.chrono?.mulligan, 'Temps du mulligan', 10, 600);
  verifier(r.chrono?.choix_adverse, 'Temps d\'un choix pendant le tour adverse', 5, 600);
  verifier(r.chrono?.tours_manques_abandon, 'Tours manqués avant l\'abandon', 1, 20);
  verifier(r.file?.delai_depart, 'Délai avant le plateau', 0, 30);
  verifier(r.file?.sans_nouvelles, 'Sortie de la file sans nouvelles', 5, 120);
  verifier(r.discussion?.longueur_max, 'Longueur d\'un message', 20, 1000);
  verifier(r.discussion?.messages_par_minute, 'Messages par minute', 1, 60);
  verifier(r.discussion?.messages_gardes, 'Messages gardés', 10, 1000);
  return e;
}

const erreurs = erreursEnLigne(donnees);
if (erreurs.length) throw new Error(`data/en-ligne.json : ${erreurs.join(' ')}`);

export const REGLES_EN_LIGNE = donnees as ReglesEnLigne;
