// Archétypes des pions (demande de Julian du 16/12/2026) : l'archétype d'un pion est celui de ses types qui dit comment
// il se déplace et attaque (Guerrier, Mage, Assassin…) ; ses autres types disent sa race ou son peuple. La liste et le
// gabarit de chaque archétype sont dans data/archetypes.json. Rien ici ne change les règles : le moteur lit toujours le
// déplacement et la portée de la carte. Sert à l'atelier (tri, filtre, pions hors gabarit) et aux données (champ
// archetype des cartes, recalculé au report de l'atelier).

import donnees from '../../data/archetypes.json' with { type: 'json' };

export interface Archetype {
  nom: string;
  /** Gabarit : déplacement et portée attendus, dans la notation des cartes. */
  deplacement: string;
  portee: string;
  /** Carte universelle qui représente l'archétype (son déplacement et sa portée font le gabarit), ou null. */
  representant: string | null;
}

export const ARCHETYPES: readonly Archetype[] = (donnees as { archetypes: Archetype[] }).archetypes;

/** Forme comparable d'un nom : sans accent, sans espace en trop, en minuscules (« Éclaireur » = « eclaireur »). */
export const formeArchetype = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

const PAR_FORME = new Map(ARCHETYPES.map((a) => [formeArchetype(a.nom), a]));

/** L'archétype désigné par ce type, ou undefined (type de race ou de peuple). Accents, casse et espaces ne comptent pas. */
export const archetypeDuType = (type: string) => PAR_FORME.get(formeArchetype(type));

/** Les archétypes d'un pion, dans l'ordre de ses types (normalement un seul). */
export const archetypesDe = (types: readonly string[] | undefined | null) =>
  (types ?? []).map(archetypeDuType).filter((a): a is Archetype => !!a).filter((a, i, l) => l.indexOf(a) === i);

/** L'archétype d'un pion (le premier de ses types qui en est un), ou null. */
export const archetypeDe = (types: readonly string[] | undefined | null) => archetypesDe(types)[0]?.nom ?? null;

/** Notation comparable d'un déplacement ou d'une portée (« 2-2 H V » et « 2 H V » restent différents). */
const notation = (v: unknown) => String(v ?? '0').replace(/\s+/g, ' ').trim().toUpperCase().replace(/^0 .*$/, '0');

/**
 * Écarts d'un pion à son gabarit : ses types qui ne sont pas écrits comme l'archétype (accent, majuscule, espace),
 * plusieurs archétypes, pas d'archétype, déplacement ou portée différents. Liste vide : le pion suit son archétype.
 */
export function ecartsArchetype(c: { types?: readonly string[] | null; deplacement?: unknown; portee?: unknown }): string[] {
  const ecarts: string[] = [];
  const types = c.types ?? [];
  const liste = archetypesDe(types);
  if (!liste.length) return ['Aucun archétype dans ses types.'];
  if (liste.length > 1) ecarts.push(`Plusieurs archétypes : ${liste.map((a) => a.nom).join(', ')}.`);
  for (const t of types) {
    const a = archetypeDuType(t);
    if (a && t !== a.nom) ecarts.push(`Type « ${t} » écrit autrement que l'archétype « ${a.nom} ».`);
  }
  const a = liste[0];
  if (notation(c.deplacement) !== notation(a.deplacement)) ecarts.push(`Déplacement ${notation(c.deplacement)} au lieu de ${a.deplacement} (${a.nom}).`);
  if (notation(c.portee) !== notation(a.portee)) ecarts.push(`Portée ${notation(c.portee)} au lieu de ${a.portee} (${a.nom}).`);
  return ecarts;
}
