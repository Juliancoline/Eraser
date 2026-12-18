/**
 * Jetons du plateau, selon la charte de décembre 2026 (docs/direction-artistique/charte-2026-12/LISEZ-MOI.md) :
 *
 * - pion : rond, l'image de sa carte, un seul trait du métal de sa rareté (fer, cuivre, or), l'ATK à gauche et les PV
 *   à droite dans des pastilles d'encre à cheval sur le bord. Plus de mots-clés sur le pion (demande de Julian du
 *   17/12/2026) : sa carte, montrée au survol, dit son déplacement et ses effets ;
 * - tranche : le jeton a une épaisseur qui dépasse du côté de son joueur, blanche vers le bas pour le joueur du bas,
 *   noire vers le haut pour le joueur du haut (la blanche plus fine : 7 % contre 10 %) ;
 * - bâtiment : une plaque plus large que haute (0,68), de la forme de sa niche, trois losanges de niveau sur le bord
 *   du côté de l'adversaire, les PV à droite ;
 * - Empereur : un écu à la couronne d'or, au trait d'or, peint aux couleurs de sa divinité ; son propriétaire seul y
 *   voit une étoile (le vrai) ou un masque (le leurre).
 *
 * Tous sont des `<svg>` de 100 unités de large ; les pastilles et la tranche débordent de la boîte (overflow visible).
 */
import type { Famille } from './carte.ts';
import { installerDessins, svg } from './dessin.ts';
import { artJeton, CREME_NUIT, definir, installerGabarit, ENCRE_NUIT, METAUX, metalDe, NOIR_FUMEE, PAPIER, ROSE_PV, SABLE, type Metal } from './gabarit-carte.ts';

/** Côté du plateau où se tient le joueur du jeton (et donc côté de sa tranche). */
export type Cote = 'bas' | 'haut';

const LIBELLE = "font-family:'Barlow Semi Condensed',sans-serif;font-weight:600;";
const BORD_PASTILLE = '#3B3731';
const x2 = (v: number) => Number(v.toFixed(2));
const echapper = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** Couleurs des chiffres quand la valeur s'écarte de la carte : ATK accrue ou réduite, PV entamés (comme sur la carte). */
export const ATK_HAUSSE = SABLE;
export const ATK_BAISSE = '#b9ae9c';
export const PV_BLESSE = SABLE;

/** Nom court d'un jeton, coupé à sa première partie : « Mélène - Mère des Natures » devient « Mélène ». */
export const nomCourt = (nom: string) => (nom.split(/ - |, /)[0] ?? nom).trim();

/**
 * Pastille d'encre à cheval sur le bord, avec son chiffre (ATK crème, PV rose). Un peu plus à l'intérieur que sur la
 * maquette de la charte (centre à 7 % du bord au lieu de 2 %) : sinon, les pastilles de deux pions voisins se couvrent.
 */
function pastille(cx: number, cy: number, r: number, n: string | number, couleur: string): string {
  const t = String(n);
  const taille = x2(r * (t.length > 2 ? 0.95 : t.length > 1 ? 1.15 : 1.3));
  return `<circle cx="${cx}" cy="${x2(cy + r * 0.16)}" r="${r}" fill="${NOIR_FUMEE}" opacity=".5"/>`
    + `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${ENCRE_NUIT}" stroke="${BORD_PASTILLE}" stroke-width="${x2(r * 0.11)}"/>`
    + `<text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central" style="${LIBELLE}font-size:${taille}px;fill:${couleur}">${echapper(t)}</text>`;
}

/** Les dégradés et motifs que les jetons partagent avec les cartes, placés une fois dans la page. */
function preparer(): void {
  installerDessins();
  installerGabarit();
}

/** Trait de métal : le dégradé de la rareté en diagonale (les cinq arrêts du métal). */
const trait = (m: Metal) => `url(#ap-g-${m})`;

/** L'image de la carte, recadrée : la zone [x, y, côté] de l'illustration (262 × 196, à partir de x = 58) posée dans [bx, by, largeur]. */
function image(familles: readonly Famille[], metal: Metal, decoupe: string, zone: [number, number, number], boite: [number, number, number], illustration?: string): string {
  const [zx, zy, zl] = zone, [bx, by, bl] = boite, k = x2(bl / zl);
  return `<g clip-path="url(#${decoupe})"><rect x="${bx}" y="${by}" width="${bl}" height="${bl * 2}" fill="${ENCRE_NUIT}"/><g transform="translate(${bx} ${by}) scale(${k}) translate(${-zx} ${-zy})">${artJeton(familles, metal, illustration)}</g></g>`;
}

export interface OptionsPion {
  cote: Cote;
  /** Divinité de la carte (plusieurs pour une hybride : bandes obliques, comme sur la carte). */
  familles: readonly Famille[];
  /** Rareté de la carte (le métal du trait) ; « Jeton » ou rien : fer. */
  rarete?: string;
  atk: number | string | null;
  pv: number | string | null;
  /** Nombre de cases en largeur (pions bâtiments larges : Muraille) : une plaque étirée sur toutes ses cases. */
  cases?: number;
  couleurAtk?: string;
  couleurPv?: string;
  /** Adresse de l'illustration de sa carte (illustrations.ts) ; sans elle, les rubans de sa divinité. */
  illustration?: string;
}

/** Un pion : l'image de sa carte dans un cercle, le trait de sa rareté, sa tranche, l'ATK et les PV. */
export function jetonPion(o: OptionsPion): string {
  preparer();
  const n = Math.max(1, o.cases ?? 1), metal = metalDe(o.rarete ?? '');
  if (n > 1) return plaque(o, n, metal);
  const decoupe = 'jt-decoupe-rond';
  const defs = definir(decoupe, () => `<clipPath id="${decoupe}"><circle cx="50" cy="50" r="45.5"/></clipPath>`);
  const tranche = o.cote === 'bas' ? `<circle class="tranche" cx="50" cy="57" r="48" fill="${PAPIER}"/>` : '<circle class="tranche" cx="50" cy="40" r="48" fill="#000"/>';
  let s = `${defs}${tranche}<circle cx="50" cy="50" r="48" fill="${trait(metal)}"/>${image(o.familles, metal, decoupe, [104, 8, 169], [4.5, 4.5, 91], o.illustration)}`;
  if (o.atk !== null) s += pastille(7, 50, 12, o.atk, o.couleurAtk ?? CREME_NUIT);
  if (o.pv !== null) s += pastille(93, 50, 12, o.pv, o.couleurPv ?? ROSE_PV);
  return svg('0 0 100 100', s, 'jeton jeton-pion', 'overflow="visible"');
}

/** Pion large : une plaque aux coins arrondis sur toutes ses cases, même matière. */
function plaque(o: OptionsPion, n: number, metal: Metal): string {
  const L = 100 * n, decoupe = `jt-decoupe-large-${n}`;
  const defs = definir(decoupe, () => `<clipPath id="${decoupe}"><rect x="4.5" y="4.5" width="${L - 9}" height="91" rx="15"/></clipPath>`);
  const tranche = o.cote === 'bas' ? `<rect class="tranche" x="2" y="9" width="${L - 4}" height="96" rx="17" fill="${PAPIER}"/>` : `<rect class="tranche" x="2" y="-8" width="${L - 4}" height="96" rx="17" fill="#000"/>`;
  let s = `${defs}${tranche}<rect x="2" y="2" width="${L - 4}" height="96" rx="17" fill="${trait(metal)}"/>${image(o.familles, metal, decoupe, [58, 6, 262], [4.5, 4.5, L - 9], o.illustration)}`;
  if (o.atk !== null) s += pastille(7, 50, 12, o.atk, o.couleurAtk ?? CREME_NUIT);
  if (o.pv !== null) s += pastille(L - 7, 50, 12, o.pv, o.couleurPv ?? ROSE_PV);
  return svg(`0 0 ${L} 100`, s, 'jeton jeton-pion jeton-large', 'overflow="visible"');
}

/** Un bâtiment : plaque de 100 × 68, image de sa carte, trait de rareté, tranche, losanges de niveau, PV à droite. */
export function jetonBatiment(o: { cote: Cote; familles: readonly Famille[]; rarete?: string; niveau: number; pv: number | string; couleurPv?: string; illustration?: string }): string {
  preparer();
  const metal = metalDe(o.rarete ?? ''), decoupe = 'jt-decoupe-plaque';
  const defs = definir(decoupe, () => `<clipPath id="${decoupe}"><rect x="4.5" y="4.5" width="91" height="59" rx="13" ry="13"/></clipPath>`);
  const tranche = o.cote === 'bas' ? `<rect class="tranche" x="2" y="6.8" width="96" height="64" rx="16" ry="15.4" fill="${PAPIER}"/>` : `<rect class="tranche" x="2" y="-4.8" width="96" height="64" rx="16" ry="15.4" fill="#000"/>`;
  let s = `${defs}${tranche}<rect x="2" y="2" width="96" height="64" rx="16" ry="15.4" fill="${trait(metal)}"/>${image(o.familles, metal, decoupe, [80, 20, 210], [4.5, 4.5, 91], o.illustration)}`;
  // Les losanges du niveau, sur le bord du côté de l'adversaire : en haut pour le joueur du bas, en bas pour celui du haut.
  const y = o.cote === 'bas' ? 1.4 : 66.6, r = 6, plein = METAUX[metal].stops[2]!;
  for (let i = 0; i < 3; i++) {
    const cx = 50 + (i - 1) * 15.5, atteint = i < o.niveau;
    s += `<path d="M${cx} ${x2(y - r)} L${x2(cx + r)} ${y} L${cx} ${x2(y + r)} L${x2(cx - r)} ${y}Z" fill="${atteint ? trait(metal) : ENCRE_NUIT}" stroke="${atteint ? ENCRE_NUIT : plein}" stroke-width="1.4" stroke-linejoin="round"/>`;
  }
  s += pastille(100, 34, 12.5, o.pv, o.couleurPv ?? ROSE_PV);
  return svg('0 0 100 68', s, 'jeton jeton-batiment', 'overflow="visible"');
}

// ---------------------------------------------------------------- l'Empereur

/** L'écu, dans la boîte [a, 100 − a] (charte : polygon(0 0,100% 0,100% 48%,93% 70%,76% 87%,50% 100%,24% 87%,7% 70%,0 48%)). */
function ecu(a: number, dy = 0): string {
  const l = 100 - 2 * a, p = (x: number, y: number) => `${x2(a + (x * l) / 100)},${x2(a + dy + (y * l) / 100)}`;
  return [p(0, 0), p(100, 0), p(100, 48), p(93, 70), p(76, 87), p(50, 100), p(24, 87), p(7, 70), p(0, 48)].join(' ');
}

const COURONNE = 'M-17 10 L-19 -12 L-8.5 -2 L0 -16 L8.5 -2 L19 -12 L17 10 Q0 14 -17 10Z';
function couronne(cx: number, cy: number, largeur: number): string {
  const k = x2(largeur / 46), or = METAUX.or.stops;
  return `<g transform="translate(${cx} ${cy}) scale(${k})"><g stroke="${NOIR_FUMEE}" stroke-width="3.4" stroke-linejoin="round" fill="${NOIR_FUMEE}"><path d="${COURONNE}"/><circle cx="0" cy="-16.5" r="2.6"/><circle cx="-19" cy="-12.5" r="2.2"/><circle cx="19" cy="-12.5" r="2.2"/></g>`
    + `<g fill="url(#ap-g-or)" stroke="${ENCRE_NUIT}" stroke-width="1.6" stroke-linejoin="round"><path d="${COURONNE}"/><circle cx="0" cy="-16.5" r="2.6" stroke-width="1"/><circle cx="-19" cy="-12.5" r="2.2" stroke-width="1"/><circle cx="19" cy="-12.5" r="2.2" stroke-width="1"/></g>`
    + `<rect x="-15" y="3" width="30" height="3.5" fill="${or[3]}" opacity=".7"/></g>`;
}

/** Marque du propriétaire, en bas de l'écu : étoile d'or (le vrai) ou masque (le leurre). */
function marque(cx: number, cy: number, r: number, genre: 'vrai' | 'leurre'): string {
  const k = x2(r / 12), or = METAUX.or.stops;
  if (genre === 'vrai') {
    return `<g transform="translate(${cx} ${cy}) scale(${k})"><circle r="11" fill="${ENCRE_NUIT}" stroke="${or[0]}" stroke-width="1.5"/><path transform="scale(1.28) translate(0 .4)" d="M0 -6 L1.8 -1.9 L6 -1.5 L2.8 1.4 L3.8 5.6 L0 3.3 L-3.8 5.6 L-2.8 1.4 L-6 -1.5 L-1.8 -1.9Z" fill="${or[2]}" stroke="${or[0]}" stroke-width=".5"/></g>`;
  }
  return `<g transform="translate(${cx} ${cy}) scale(${k})"><circle r="11" fill="${ENCRE_NUIT}" stroke="#D1C6B4" stroke-width="1.5"/><g transform="scale(1.12)"><path d="M-7 -1.6 Q-7 -4 -4.2 -4 Q-1.6 -4 0 -2.4 Q1.6 -4 4.2 -4 Q7 -4 7 -1.6 Q7 3 3.7 3 Q1.5 3 0 1 Q-1.5 3 -3.7 3 Q-7 3 -7 -1.6Z" fill="${PAPIER}" stroke="#D1C6B4" stroke-width=".5"/><ellipse cx="-3.5" cy="-.7" rx="1.9" ry="1.3" fill="${ENCRE_NUIT}"/><ellipse cx="3.5" cy="-.7" rx="1.9" ry="1.3" fill="${ENCRE_NUIT}"/></g></g>`;
}

export interface OptionsEmpereur {
  cote: Cote;
  /**
   * Couleurs du fond de l'écu. La charte laisse ce choix ouvert (« garder un paramètre ») : le jeu prend la divinité
   * de la carte Empereur, l'étain des universelles pour un Empereur sans divinité.
   */
  famille: Famille;
  atk: number | string | null;
  pv: number | string | null;
  /** Pour son propriétaire seulement : le vrai (étoile) ou le leurre (masque). */
  marque?: 'vrai' | 'leurre' | null;
  couleurAtk?: string;
  couleurPv?: string;
  /** Adresse de l'illustration de sa carte d'Empereur (illustrations.ts). */
  illustration?: string;
}

/** Un Empereur : l'écu peint aux couleurs de sa divinité, la couronne d'or, le trait d'or, la tranche de son joueur. */
export function jetonEmpereur(o: OptionsEmpereur): string {
  preparer();
  const decoupe = 'jt-decoupe-ecu';
  const defs = definir(decoupe, () => `<clipPath id="${decoupe}"><polygon points="${ecu(6)}"/></clipPath>`);
  const tranche = o.cote === 'bas' ? `<polygon class="tranche" points="${ecu(2, 7)}" fill="${PAPIER}"/>` : `<polygon class="tranche" points="${ecu(2, -10)}" fill="#000"/>`;
  let s = `${defs}${tranche}<polygon points="${ecu(2)}" fill="${trait('or')}"/>${image([o.famille], 'or', decoupe, [111, 17, 139], [6, 6, 88], o.illustration)}`;
  s += couronne(50, 42, 60);
  if (o.marque) s += marque(50, 76, 11, o.marque);
  if (o.atk !== null) s += pastille(7, 50, 12, o.atk, o.couleurAtk ?? CREME_NUIT);
  if (o.pv !== null) s += pastille(93, 50, 12, o.pv, o.couleurPv ?? ROSE_PV);
  return svg('0 0 100 100', s, 'jeton jeton-empereur', 'overflow="visible"');
}

/** Divinité du fond d'un Empereur, d'après sa carte (universelles pour un Empereur sans divinité). */
export const familleEmpereur = (deck: string | undefined): Famille =>
  (deck === 'khim_tay' || deck === 'hera' || deck === 'filitus' || deck === 'renanda' ? deck : 'universelles');
