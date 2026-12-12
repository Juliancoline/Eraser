// Mots-clés et effets spéciaux du plateau (data/lexique.json, modifiés par Julian dans l'atelier, onglet « Mots-clés et
// effets ») : règle complète et rappel court de chacun, et les valeurs que le moteur applique (dégâts de la case
// infectée, des pièges, de la fatigue). Aucun texte ni aucune valeur de ces règles n'est écrit ailleurs dans le code.

import lexique from '../../data/lexique.json' with { type: 'json' };
import type { MotCle } from './types.ts';

/** « a_implementer » : créé par Julian dans l'atelier, reporté dans data/ mais pas encore joué par le moteur. */
export interface EntreeMotCle { nom: MotCle; regle: string; rappel: string; a_implementer?: boolean }
export interface EffetSpecial {
  id: string; nom: string; famille: string; deck?: string; regle: string; rappel: string;
  valeurs?: Record<string, number | boolean>; motif?: string; a_implementer?: boolean;
}

/** Tout le fichier, entrées à implémenter comprises (atelier). */
export const LEXIQUE = lexique as unknown as { mots_cles: EntreeMotCle[]; effets: EffetSpecial[] };

/** Les mots-clés du jeu, dans l'ordre du d12. */
export const LEXIQUE_MOTS_CLES: readonly EntreeMotCle[] = LEXIQUE.mots_cles.filter((m) => !m.a_implementer);
export const EFFETS_SPECIAUX: readonly EffetSpecial[] = LEXIQUE.effets.filter((x) => !x.a_implementer);

export const motCle = (nom: string): EntreeMotCle | undefined => LEXIQUE_MOTS_CLES.find((m) => m.nom === nom);
export const effetSpecial = (id: string): EffetSpecial | undefined => EFFETS_SPECIAUX.find((e) => e.id === id);

/** Valeur chiffrée d'un effet spécial (« degats » de « piege-bombe ») ; repli si elle manque. */
export function valeurEffet(id: string, cle: string, repli = 0): number {
  const v = effetSpecial(id)?.valeurs?.[cle];
  return typeof v === 'number' ? v : repli;
}

/** Un piège posé par une carte (« bombe », « baril ») : ses dégâts et s'il infecte sa case. */
export function definitionPiege(type: string): { degats: number; infecter: boolean } {
  const v = effetSpecial(`piege-${type}`)?.valeurs ?? {};
  return { degats: typeof v.degats === 'number' ? v.degats : 0, infecter: v.infecter === true };
}
