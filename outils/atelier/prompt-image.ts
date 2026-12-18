// Le prompt d'image complet d'une carte (18/12/2026) : partagé par l'atelier (section « Description de l'image » des
// fiches, onglet « Images ») et par l'outil qui génère les illustrations (outils/illustrations.ts), pour que l'image
// générée suive exactement le prompt que Julian lit dans l'atelier.

/** Consignes communes aux images, telles que data/images-cartes.json les donne (sans sa note). */
export interface ConsignesImages { style: string; a_eviter: string; formats: Record<string, string>; couleurs: Record<string, string>; types: Record<string, string> }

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
  return [`Carte « ${String(c.nom).trim()} » (${nature}${c._jeton ? '' : `, ${c.rarete}`}, ${c.deck}).`, k.style, k.formats[nature] ?? '',
    couleur ? `Couleurs de la divinité : ${couleur}.` : '', sesTypes, `À montrer : ${description}`, k.a_eviter].filter(Boolean).join('\n\n');
}
