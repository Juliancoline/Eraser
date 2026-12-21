// Les couleurs d'un deck (demande de Julian du 21/12/2026 : « entouré de la couleur des decks qu'il compose. Tu feras une
// sorte de camembert pour les decks avec plusieurs couleurs ») : la part de chaque divinité dans ses cartes, et un anneau
// en camembert (conic-gradient) qui entoure le jeton de son Empereur, dans la Collection, les tables de « Jouer », le
// salon et le choix des decks. Une carte hybride compte pour chacune des divinités dont elle coûte des faveurs ; une carte
// universelle payée en PO ne compte pas. Un deck sans carte d'une divinité prend celle de son Empereur, sinon un anneau
// neutre (bronze).

import { MODELES, NOMS_DECKS } from '../moteur/cartes.ts';
import type { ListeDeck } from '../moteur/decks-joueur.ts';
import { DECKS } from '../moteur/types.ts';
import type { Deck } from '../moteur/types.ts';

/** Couleurs vives des divinités, pour un anneau qui se lise sur l'encre (les teintes des cartes sont trop sombres). */
export const COULEURS_VIVES: Record<Deck, string> = {
  khim_tay: '#9a6ad6',
  hera: '#d23a3f',
  filitus: '#80ad3f',
  renanda: '#2fb0b0',
};
/** Anneau d'un deck sans divinité (cartes universelles et Empereur universel). */
export const COULEUR_NEUTRE = '#b08a52';

/** Une divinité qui pèse moins que cela dans le deck ne fait pas de part (une carte isolée d'une autre couleur). */
const PART_MIN = 0.1;

export interface PartDivinite { divinite: Deck; part: number }

/** Les divinités d'un deck et leur part (somme 1), de la plus présente à la moins présente. */
export function partsDivinites(l: Pick<ListeDeck, 'cartes' | 'empereur'>): PartDivinite[] {
  const poids = new Map<Deck, number>();
  for (const [id, n] of Object.entries(l.cartes)) {
    const m = MODELES.get(id);
    if (!m || !n) continue;
    const divs = DECKS.filter((d) => m.deck === d || m.coutFaveurs[d] !== undefined);
    for (const d of divs) poids.set(d, (poids.get(d) ?? 0) + n / divs.length);
  }
  let total = [...poids.values()].reduce((a, b) => a + b, 0);
  if (!total) {
    const e = l.empereur ? MODELES.get(l.empereur)?.deck : undefined;
    return e && e !== 'universelles' ? [{ divinite: e, part: 1 }] : [];
  }
  for (const [d, p] of poids) if (p / total < PART_MIN) poids.delete(d);
  total = [...poids.values()].reduce((a, b) => a + b, 0);
  return DECKS.filter((d) => poids.has(d))
    .map((d) => ({ divinite: d, part: poids.get(d)! / total }))
    .sort((a, b) => b.part - a.part);
}

/** Le camembert d'un deck : un conic-gradient, une part par divinité, séparées d'un fin trait d'encre. */
export function camembert(parts: readonly PartDivinite[]): string {
  if (!parts.length) return COULEUR_NEUTRE;
  if (parts.length === 1) return COULEURS_VIVES[parts[0]!.divinite];
  let debut = 0;
  const arrets: string[] = [];
  for (const { divinite, part } of parts) {
    const fin = debut + part * 360;
    const c = COULEURS_VIVES[divinite];
    // Un trait d'encre de 2° entre deux parts, pour qu'on compte les couleurs.
    arrets.push(`#0d0b0a ${debut.toFixed(1)}deg ${(debut + 2).toFixed(1)}deg`, `${c} ${(debut + 2).toFixed(1)}deg ${fin.toFixed(1)}deg`);
    debut = fin;
  }
  return `conic-gradient(from -90deg, ${arrets.join(', ')})`;
}

/** La même chose en bande horizontale (un liseré sous le nom d'un deck), une couleur par divinité. */
export function bande(parts: readonly PartDivinite[]): string {
  if (!parts.length) return COULEUR_NEUTRE;
  if (parts.length === 1) return COULEURS_VIVES[parts[0]!.divinite];
  let debut = 0;
  const arrets = parts.map(({ divinite, part }) => {
    const fin = debut + part * 100;
    const a = `${COULEURS_VIVES[divinite]} ${debut.toFixed(1)}% ${fin.toFixed(1)}%`;
    debut = fin;
    return a;
  });
  return `linear-gradient(90deg, ${arrets.join(', ')})`;
}

/** Les noms des divinités d'un deck (« Khim Tay et Héra »), ou « Sans divinité ». */
export function nomsDivinites(parts: readonly PartDivinite[]): string {
  const noms = parts.map((p) => NOMS_DECKS[p.divinite]);
  if (!noms.length) return 'Sans divinité';
  return noms.length === 1 ? noms[0]! : `${noms.slice(0, -1).join(', ')} et ${noms.at(-1)}`;
}

/** Les variables CSS `--anneau` (camembert) et `--bande` (liseré) d'un deck, à poser dans un attribut style. */
export function styleAnneau(l: Pick<ListeDeck, 'cartes' | 'empereur'> | null | undefined): string {
  if (!l) return `--anneau:${COULEUR_NEUTRE};--bande:${COULEUR_NEUTRE}`;
  const parts = partsDivinites(l);
  return `--anneau:${camembert(parts)};--bande:${bande(parts)}`;
}

/** Petites pastilles de couleur des divinités d'un deck, avec leur nom au survol. */
export function pastillesDivinites(l: Pick<ListeDeck, 'cartes' | 'empereur'>): string {
  const parts = partsDivinites(l);
  if (!parts.length) return `<span class="deck-pastilles" title="Sans divinité"><i style="background:${COULEUR_NEUTRE}"></i></span>`;
  return `<span class="deck-pastilles" title="${nomsDivinites(parts)}">${parts.map((p) => `<i style="background:${COULEURS_VIVES[p.divinite]}"></i>`).join('')}</span>`;
}
