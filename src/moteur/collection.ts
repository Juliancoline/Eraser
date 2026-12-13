// Collection d'un joueur (étape 4 du passage au jeu de cartes à collectionner, réponses de Julian du 13/12/2026).
// Fonctions pures, partagées par le serveur (qui garde les collections dans la base) et la page (qui les affiche et
// grise les decks qui ne se jouent pas) : ajout d'un exemplaire, cartes manquantes à un deck.
//
// Règle de Julian : on possède au plus autant d'exemplaires normaux qu'un deck peut en contenir (3 d'une commune,
// 2 d'une rare, 1 d'une épique : exemplairesParRarete). L'exemplaire suivant arrive en version foil, le suivant en
// full art, le suivant en full art foil ; au-delà, la carte ne s'obtient plus. Julian l'a dit pour une commune (4e en
// foil, 5e en full art, 6e en full art foil) ; la même suite vaut ici pour une rare et une épique, après leur limite
// (interprétation à confirmer). Les versions n'ont pas encore de dessin : elles ne sont que comptées. Depuis l'étape 6,
// une carte d'un paquet peut aussi sortir directement en foil ou en full art (taux de data/paquets.json).

import { MODELES } from './cartes.ts';
import { REGLES_PAR_DEFAUT } from './regles.ts';

export type Version = 'normale' | 'foil' | 'full_art' | 'full_art_foil';

/** Ce qu'un joueur possède d'une carte. Seuls les exemplaires normaux se jouent : les versions n'en sont que l'ornement. */
export interface Possession { normal: number; foil: boolean; fullArt: boolean; fullArtFoil: boolean }

/** Les cartes possédées, par id de modèle (une carte absente n'est pas possédée). */
export type Collection = Record<string, Possession>;

export const AUCUNE: Possession = Object.freeze({ normal: 0, foil: false, fullArt: false, fullArtFoil: false });

/** Les cartes qu'on peut posséder : celles des decks, les universelles et les Empereurs, pas les cartes Récompense de quête. */
export const CARTES_COLLECTION: readonly string[] = [...MODELES.values()].filter((m) => !m.recompense).map((m) => m.id);

/** Nombre d'exemplaires normaux qu'on peut posséder d'une carte : celui qu'un deck peut contenir. */
export function limiteExemplaires(id: string, parRarete: Record<string, number> = REGLES_PAR_DEFAUT.exemplairesParRarete): number {
  const m = MODELES.get(id);
  return m ? parRarete[m.rarete] ?? 1 : 0;
}

const DRAPEAU: Record<Exclude<Version, 'normale'>, keyof Omit<Possession, 'normal'>> = { foil: 'foil', full_art: 'fullArt', full_art_foil: 'fullArtFoil' };

/**
 * Un exemplaire de plus, tiré dans la version voulue (étape 6 : un paquet peut donner une carte foil ou full art) :
 * ce qu'il devient, ou null si la carte ne s'obtient plus (toutes les versions sont là).
 * Sous la limite, l'exemplaire se joue, quelle que soit sa version (la version n'est qu'un ornement, notée en plus).
 * Au-delà, il apporte sa version si on ne l'a pas encore, sinon la suivante qui manque (foil, full art, full art foil).
 */
export function ajouterExemplaire(p: Possession, limite: number, voulue: Version = 'normale'): { possession: Possession; version: Version | null } {
  if (p.normal < limite) {
    return { possession: { ...p, normal: p.normal + 1, ...(voulue !== 'normale' ? { [DRAPEAU[voulue]]: true } : {}) }, version: voulue };
  }
  if (voulue !== 'normale' && !p[DRAPEAU[voulue]]) return { possession: { ...p, [DRAPEAU[voulue]]: true }, version: voulue };
  if (!p.foil) return { possession: { ...p, foil: true }, version: 'foil' };
  if (!p.fullArt) return { possession: { ...p, fullArt: true }, version: 'full_art' };
  if (!p.fullArtFoil) return { possession: { ...p, fullArtFoil: true }, version: 'full_art_foil' };
  return { possession: p, version: null };
}

/**
 * Ajoute des cartes (un id par exemplaire, dans l'ordre, ou { id, version } pour une version tirée) à une collection.
 * Renvoie la nouvelle collection, ce que chaque exemplaire est devenu (nouvelle : la première fois qu'on l'a), et
 * les possessions changées (à écrire dans la base).
 */
export function ajouterCartes(collection: Collection, cartes: readonly (string | { id: string; version: Version })[], parRarete?: Record<string, number>): {
  collection: Collection; obtenues: { id: string; version: Version | null; nouvelle: boolean }[]; changees: Record<string, Possession>;
} {
  const suite: Collection = { ...collection };
  const changees: Record<string, Possession> = {};
  const obtenues = cartes.map((c) => {
    const { id, version } = typeof c === 'string' ? { id: c, version: 'normale' as Version } : c;
    if (!MODELES.has(id)) return { id, version: null, nouvelle: false };
    const avant = suite[id] ?? AUCUNE;
    const r = ajouterExemplaire(avant, limiteExemplaires(id, parRarete), version);
    if (r.version) suite[id] = changees[id] = r.possession;
    return { id, version: r.version, nouvelle: avant.normal === 0 && r.possession.normal > 0 };
  });
  return { collection: suite, obtenues, changees };
}

/** La collection d'un testeur (code testeur) : chaque carte au nombre qu'un deck peut contenir. */
export function collectionComplete(parRarete?: Record<string, number>): Collection {
  return Object.fromEntries(CARTES_COLLECTION.map((id) => [id, { ...AUCUNE, normal: limiteExemplaires(id, parRarete) }]));
}

/**
 * Exemplaires d'une carte qu'on peut mettre dans un deck (ou d'un Empereur qu'on peut choisir). Une carte « offerte à
 * tous » (aucune depuis le 13/12/2026) est possédée par tout compte, sans être dans la base.
 */
export const jouables = (collection: Collection, id: string): number =>
  Math.max(collection[id]?.normal ?? 0, MODELES.get(id)?.offert ? limiteExemplaires(id) : 0);

/** Les cartes d'un deck (un id par exemplaire) qui manquent à la collection, avec le nombre qui manque. */
export function cartesManquantes(collection: Collection, cartes: readonly string[]): { id: string; manque: number }[] {
  const voulues = new Map<string, number>();
  for (const id of cartes) voulues.set(id, (voulues.get(id) ?? 0) + 1);
  return [...voulues].map(([id, n]) => ({ id, manque: n - jouables(collection, id) })).filter((x) => x.manque > 0);
}

/** Phrase qui dit ce qui manque : « Il vous manque 2 × Archer, 1 × Tour. » (les 5 premières, puis « et n autres »). */
export function phraseManquantes(manquantes: readonly { id: string; manque: number }[]): string {
  const noms = manquantes.slice(0, 5).map((x) => `${x.manque} × ${MODELES.get(x.id)?.nom ?? x.id}`);
  const reste = manquantes.length - noms.length;
  return `Il vous manque ${noms.join(', ')}${reste > 0 ? ` et ${reste} autre${reste > 1 ? 's' : ''} carte${reste > 1 ? 's' : ''}` : ''}.`;
}
