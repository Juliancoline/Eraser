// Le prompt d'image complet d'une carte (18/12/2026) : partagé par l'atelier (section « Description de l'image » des
// fiches, onglet « Images ») et par l'outil qui génère les illustrations (outils/illustrations.ts), pour que l'image
// générée suive exactement le prompt que Julian lit dans l'atelier.

/** Consignes communes aux images, telles que data/images-cartes.json les donne (sans sa note). */
/**
 * Variations (demande de Julian du 18/12/2026 : que les cartes d'une divinité ne se ressemblent pas) : chaque carte reçoit
 * un rendu, des tons, une lumière et un cadrage de ces listes, tirés de son id, donc toujours les mêmes pour elle.
 * Rendu et tons ajoutés le soir même (« varier les tons, les degrés de réalisme, la lumière ») ; facultatifs.
 */
export interface VariationsImages {
  rendus?: string[]; tons?: string[]; lumieres: string[]; cadrages: string[]; cadrages_lointains?: string[];
  /** Styles nommés qui remplacent tout ou partie du tirage d'une carte (19/12/2026 : celui d'Œil de Khim Tay, que Julian
   *  préfère « parce qu'elle détonne », donné aux moches à refaire), et la carte qui en porte un (id → nom du style). */
  styles?: Record<string, VariationCarte>; par_carte?: Record<string, string>;
}
/** Les listes des variations, dans l'ordre de la ligne « Pour cette carte » du prompt, avec leur libellé. */
const LISTES_VARIATIONS = [
  { cle: 'rendus', champ: 'rendu', libelle: 'rendu' }, { cle: 'tons', champ: 'tons', libelle: 'tons' },
  { cle: 'lumieres', champ: 'lumiere', libelle: 'lumière' }, { cle: 'cadrages', champ: 'cadrage', libelle: 'cadrage' },
] as const;
export type VariationCarte = { rendu?: string; tons?: string; lumiere?: string; cadrage?: string };
export interface ConsignesImages { style: string; a_eviter: string; formats: Record<string, string>; couleurs: Record<string, string>; types: Record<string, string>; variations?: VariationsImages }

/** La forme d'un type pour le comparer : sans accents, majuscules, espaces ni apostrophes (« Zal' Dry » = « Zal'Dry », « Nash'Mur » = « Nash Mur »). */
export const formeType = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
/** Les descriptions des types d'une carte, dans l'ordre de ses types, une fois chacune (le nom est celui des consignes). */
export function typesDecrits(types: readonly unknown[] | null | undefined, k: ConsignesImages): { nom: string; texte: string }[] {
  const parForme = new Map(Object.entries(k.types ?? {}).filter(([, v]) => v.trim()).map(([nom, v]) => [formeType(nom), { nom, texte: v.trim() }]));
  const vus = new Set<string>();
  return (types ?? []).flatMap((t) => {
    const f = formeType(String(t)), d = parForme.get(f);
    if (!d || vus.has(f)) return [];
    vus.add(f);
    return [d];
  });
}

/** Les quatre divinités dont une carte peut coûter des faveurs : nom lisible et clé de `cout_faveurs`. */
const DIVINITES_FAVEURS = [
  { nom: 'Khim Tay', famille: 'khim_tay' }, { nom: 'Héra', famille: 'hera' },
  { nom: 'Filitus', famille: 'filitus' }, { nom: 'Renanda', famille: 'renanda' },
] as const;

/** Ce que le prompt lit d'une carte, d'un Empereur ou d'un jeton, tels que data/cartes/*.json les donnent. */
export interface CartePrompt {
  id?: unknown;
  nom?: unknown;
  deck: string;
  rarete?: unknown;
  categorie?: unknown;
  cout_faveurs?: Record<string, unknown> | null;
  types?: unknown;
  description_image?: unknown;
  /** Un jeton (data/cartes/jetons.json) ou un Empereur (data/cartes/empereurs.json). */
  _jeton?: boolean;
  _empereur?: boolean;
}

/** Empreinte stable d'un texte (FNV-1a sur 32 bits), pour tirer la variation d'une carte. */
function empreinteTexte(t: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193) >>> 0;
  // Brassage final (celui de MurmurHash3), pour que des ids proches donnent des tirages bien répartis.
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

/** Le rendu, les tons, la lumière et le cadrage d'une carte, toujours les mêmes pour son id (un tirage par liste) ; rien sans id ni listes.
 *  Un jeton n'a pas de cadrage tiré : il devient un pion du plateau, son format le veut seul au centre sur un fond uni.
 *  Les cadrages vus de très loin (cadrages_lointains) ne sont tirés que pour un sort ou un bâtiment : un pion ou un
 *  Empereur devient aussi un jeton rond du plateau, où une silhouette lointaine ne se lit plus (18/12/2026). */
export function variationDe(c: CartePrompt, k: ConsignesImages | null): VariationCarte {
  const v = k?.variations, id = typeof c.id === 'string' ? c.id : '';
  if (!v || !id) return {};
  const r: VariationCarte = {};
  for (const { cle, champ } of LISTES_VARIATIONS) {
    if (cle === 'cadrages' && c._jeton) continue;
    const lointains = cle === 'cadrages' && ['Sort', 'Bâtiment'].includes(natureImage(c)) ? v.cadrages_lointains ?? [] : [];
    const l = [...(v[cle] ?? []), ...lointains].filter((x) => x.trim());
    if (l.length) r[champ] = l[empreinteTexte(`${id}|${cle}`) % l.length];
  }
  const impose = v.styles?.[v.par_carte?.[id] ?? ''];
  for (const { champ } of LISTES_VARIATIONS) if (impose?.[champ]?.trim() && !(champ === 'cadrage' && c._jeton)) r[champ] = impose[champ];
  return r;
}

/** La nature d'une carte pour les consignes : « Jeton », « Empereur », ou sa catégorie (Pion, Sort, Bâtiment). */
export const natureImage = (c: CartePrompt): string => (c._jeton ? 'Jeton' : c._empereur ? 'Empereur' : String(c.categorie ?? ''));

/** Le prompt d'image d'une carte : style commun, format de sa nature, couleur de sa divinité, ce que sont ses types, puis sa description. */
export function promptComplet(c: CartePrompt, k: ConsignesImages | null): string {
  const description = String(c.description_image ?? '').trim() || '(description à écrire)';
  if (!k) return description;
  const nature = natureImage(c);
  // Couleurs comme celles du cadre de la carte : les divinités dont elle coûte des faveurs, la sienne d'abord (le champ `decks`
  // n'est pas toujours à jour après un changement de deck) ; une carte payée en PO prend celle de son deck.
  const payees = DIVINITES_FAVEURS.filter((d) => d.famille in (c.cout_faveurs ?? {})).map((d) => d.nom as string).sort((a, b) => Number(b === c.deck) - Number(a === c.deck));
  const couleurs = c._jeton || c._empereur || c.deck === 'Universelles' || !payees.length ? [c.deck] : payees;
  const couleur = couleurs.map((d) => k.couleurs[d] ? `${d} : ${k.couleurs[d]}` : '').filter(Boolean).join(' ; ');
  const types = typesDecrits(Array.isArray(c.types) ? c.types : [], k);
  const sesTypes = types.length ? `Ce que sont ses types (la description de la carte prime en cas de différence) :\n${types.map((t) => `- ${t.nom} : ${t.texte}`).join('\n')}` : '';
  const v = variationDe(c, k);
  const parties = LISTES_VARIATIONS.filter((l) => v[l.champ]).map((l) => `${l.libelle} : ${v[l.champ]}`);
  const variation = parties.length ? `Pour cette carte (sauf si la description dit autre chose) : ${parties.join(' ; ')}.` : '';
  return [`Carte « ${String(c.nom).trim()} » (${nature}${c._jeton ? '' : `, ${c.rarete}`}, ${c.deck}).`, k.style, k.formats[nature] ?? '',
    couleur ? `Couleurs de la divinité : ${couleur}.` : '', variation, sesTypes, `À montrer : ${description}`, k.a_eviter].filter(Boolean).join('\n\n');
}
