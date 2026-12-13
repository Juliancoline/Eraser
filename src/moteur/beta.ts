// Mode « Beta test » (demande de Julian du 13/12/2026) : un mode de jeu à part où l'on essaie des ajustements de
// règles avant de les adopter. Les règles changées sont dans data/beta-test.json (« regles » : des options de
// OptionsRegles et leur valeur dans ce mode ; « changements » : leur explication aux joueurs). Une partie de ce mode
// porte l'option modeJeu: 'beta' ; regles() y applique ces changements à sa création, et la partie les garde dans ses
// options (une partie commencée ne change pas quand le fichier change). Le code n'en contient aucune valeur.

import donnees from '../../data/beta-test.json' with { type: 'json' };
import type { OptionsRegles } from './types.ts';

export interface ChangementBeta {
  titre: string;
  texte: string;
}

export interface ModeBeta {
  nom: string;
  description: string;
  /** Options de règles remplacées dans les parties de ce mode. */
  regles: Partial<OptionsRegles>;
  /** Ce qui change, écrit pour les joueurs (écran « Beta test », salon, livret). */
  changements: ChangementBeta[];
}

/** Options qu'un mode de jeu ne peut pas changer : elles tiennent à la partie (decks, salon, tirage), pas aux règles. */
const OPTIONS_INTERDITES = new Set(['modeJeu', 'decksConstruits', 'bacASable', 'chronoSecondes', 'premierJoueur']);

const texte = (v: unknown) => typeof v === 'string' && v.trim().length > 0;

/**
 * Ce qui ne va pas dans le mode Beta test (vide : il est bon). `defauts` : les règles du jeu (REGLES_PAR_DEFAUT),
 * pour vérifier que chaque option existe et que sa valeur a le bon genre (un nombre pour un nombre ; null est permis).
 */
export function erreursBeta(brut: unknown, defauts: OptionsRegles): string[] {
  if (typeof brut !== 'object' || brut === null) return ['Mode Beta test manquant.'];
  const m = brut as ModeBeta;
  const e: string[] = [];
  if (!texte(m.nom)) e.push('Nom du mode manquant.');
  if (typeof m.description !== 'string') e.push('Description du mode manquante.');
  if (typeof m.regles !== 'object' || m.regles === null || Array.isArray(m.regles)) e.push('« regles » : un objet.');
  else {
    for (const [cle, valeur] of Object.entries(m.regles)) {
      if (OPTIONS_INTERDITES.has(cle)) { e.push(`« ${cle} » ne se change pas par un mode de jeu.`); continue; }
      if (!(cle in defauts)) { e.push(`Option de règle inconnue : « ${cle} ».`); continue; }
      const d = (defauts as unknown as Record<string, unknown>)[cle];
      if (valeur === null || d === null) continue;
      if (typeof valeur !== typeof d || Array.isArray(valeur) !== Array.isArray(d)) e.push(`« ${cle} » : la valeur n'a pas le genre attendu.`);
    }
  }
  if (!Array.isArray(m.changements)) e.push('« changements » : une liste.');
  else m.changements.forEach((c, i) => {
    if (!texte(c?.titre) || !texte(c?.texte)) e.push(`Changement ${i + 1} : titre et texte attendus.`);
  });
  return e;
}

export const MODE_BETA = donnees as unknown as ModeBeta;
