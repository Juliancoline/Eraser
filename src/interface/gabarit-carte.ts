// Gabarit des cartes de la charte de décembre 2026 (docs/direction-artistique/charte-2026-12, fichier da.json) :
// colonne d'encre à gauche (coûts, ATK, PV), filet du métal de rareté (fer pour une commune, cuivre pour une rare, or
// pour une épique), illustration en haut, nom en blanc sur l'image, panneau de papier pour les grilles et le texte,
// bannière de rareté en haut à droite. Versions full art (l'image couvre toute la carte) et foil (reflets irisés).
// Porté du dessin « application » de l'aperçu de la charte. Tant que les cartes n'ont pas d'image, l'illustration
// est faite de rubans au camaïeu de la divinité (une bande par divinité pour une carte hybride).
// Tout vient des données des cartes : aucun texte ni statistique de carte n'est écrit ici.

import logoEraser from './logo-eraser.webp?inline';
import { DECKS } from '../moteur/types.ts';
import type { Deck, Mouvement } from '../moteur/types.ts';
import { installerDessins, svg } from './dessin.ts';
import type { Famille } from './dessin.ts';

// ---------------------------------------------------------------- couleurs (da.json)

export const ENCRE_NUIT = '#191817';
export const HACHURES = '#2C2925';
export const NOIR_FUMEE = '#0D0B0A';
export const PAPIER = '#FAF7EF';
export const CASES = '#E6DDCC';
export const ENCRE_TEXTE = '#211E1A';
export const BORDEAUX = '#7F3430';
export const BRONZE = '#927640';
export const MENTION = '#6D645A';
export const CREME_NUIT = '#EEE7DA';
export const OR_DA = '#D3A96A';
export const SABLE = '#F6D49B';
export const ROSE_PV = '#E89186';
export const LAITON = '#9A7A3E';
/** Chiffres de l'ATK et des PV qui s'écartent de la carte : vert au-dessus, rouge en dessous (repris par jetons.ts). */
export const HAUSSE_CARTE = '#8FDB6E';
export const BAISSE_CARTE = '#FF5E52';

/** Couleur pleine d'une divinité : sphères des coûts, cases de déplacement, niveau actuel d'un bâtiment. */
export const COULEUR_DIVINITE: Record<Famille, string> = {
  khim_tay: '#7c5a8c', hera: '#9a4430', filitus: '#6f7a3a', renanda: '#4f7f78', universelles: '#8a5f33', neutre: '#8a5f33',
};

/** Camaïeu de chaque divinité : fond, ombre, milieu et lumière des rubans de l'illustration et des dos. */
export interface Camaieu { fond: string; ombre: string; milieu: string; lumiere: string }
export const CAMAIEUX: Record<Famille, Camaieu> = {
  khim_tay: { fond: '#2a2030', ombre: '#4a3557', milieu: '#7c5a8c', lumiere: '#c7a6c9' },
  hera: { fond: '#2c1814', ombre: '#5a241b', milieu: '#9a4430', lumiere: '#e0a06e' },
  filitus: { fond: '#22261a', ombre: '#3e4624', milieu: '#6f7a3a', lumiere: '#c8c27a' },
  renanda: { fond: '#172625', ombre: '#2a4744', milieu: '#4f7f78', lumiere: '#a9cdb8' },
  universelles: { fond: '#2a2019', ombre: '#4d3522', milieu: '#8a5f33', lumiere: '#d6a65e' },
  neutre: { fond: '#2a2019', ombre: '#4d3522', milieu: '#8a5f33', lumiere: '#d6a65e' },
};

/**
 * Teinte de la colonne de gauche (demande de Julian du 21/12/2026 : « change la couleur noire du côté gauche des cartes
 * en la couleur de la divinité de la carte ; les bicolores ou tricolores, tu les feras dorées ») : un dégradé sombre de la
 * divinité, du haut (coûts) vers le bas (ATK et PV), assez sombre pour que les chiffres clairs restent lisibles.
 * `or` : carte qui coûte des faveurs de plusieurs divinités.
 */
export type TeinteColonne = Famille | 'or';
export const TEINTES_COLONNE: Record<TeinteColonne, { haut: string; bas: string }> = {
  khim_tay: { haut: '#5a3f6a', bas: '#2a1f31' },
  hera: { haut: '#6e2a1e', bas: '#2e1511' },
  filitus: { haut: '#4c5529', bas: '#22261a' },
  renanda: { haut: '#2f5450', bas: '#152423' },
  universelles: { haut: '#5a4029', bas: '#281d15' },
  neutre: { haut: '#5a4029', bas: '#281d15' },
  or: { haut: '#b38b3c', bas: '#4a3615' },
};
/** Teinte de la colonne d'une carte : l'or si elle coûte des faveurs de plusieurs divinités, sinon sa divinité. */
export function teinteColonne(familles: readonly Famille[], coutFaveurs: Partial<Record<Deck, unknown>> = {}): TeinteColonne {
  const divinites = new Set<string>([...familles.filter((f) => f !== 'universelles' && f !== 'neutre'), ...DECKS.filter((d) => coutFaveurs[d] !== undefined)]);
  return divinites.size > 1 ? 'or' : familles[0] ?? 'neutre';
}

/** Les trois métaux de rareté, en cinq arrêts. */
export type Metal = 'fer' | 'cuivre' | 'or';
export const METAUX: Record<Metal, { plat: string; clair: string; stops: string[] }> = {
  fer: { plat: '#9C978E', clair: '#C9C4BA', stops: ['#DAD5CB', '#77726A', '#BCB7AD', '#5E5A54', '#D0CBC1'] },
  cuivre: { plat: '#B8643E', clair: '#E39A74', stops: ['#F3AE88', '#93452A', '#DA8460', '#74311A', '#EBA27C'] },
  or: { plat: OR_DA, clair: SABLE, stops: ['#F7E2A4', '#A9802F', '#E6C27A', '#8C6620', '#F4DA98'] },
};
/** Variante plus sombre des métaux, pour les filets sur le papier. */
const METAUX_PAPIER: Record<Metal, string[]> = {
  fer: ['#77726A', '#BCB7AD', '#5E5A54', '#9C978E', '#77726A'],
  cuivre: ['#93452A', '#DA8460', '#74311A', '#B8643E', '#93452A'],
  or: ['#A9802F', '#E6C27A', '#8C6620', '#D3A96A', '#A9802F'],
};
const ARRETS = [0, 0.3, 0.5, 0.72, 1];

/** Métal d'une rareté : or pour une épique, cuivre pour une rare, fer pour le reste (commune, jeton). */
export const metalDe = (rarete: string): Metal => (rarete === 'Épique' ? 'or' : rarete === 'Rare' ? 'cuivre' : 'fer');

const NOMS: Record<Deck, string> = { khim_tay: 'Khim Tay', hera: 'Héra', filitus: 'Filitus', renanda: 'Renanda' };
const TITRE = "font-family:'IM Fell English SC',serif;";
const LIBELLE = "font-family:'Barlow Semi Condensed',sans-serif;font-weight:600;";
const x2 = (v: number) => Number(v.toFixed(2));
const echapper = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** Largeur de la colonne d'encre, épaisseur du filet de métal, place des sphères de coût. */
const COLONNE = 58;
const FILET = 4;
const PREMIER_COUT = 52;
const ECART_COUTS = 34;
/** Haut du panneau de papier selon le gabarit. */
export type Gabarit = 'grilles' | 'sort' | 'plein';
const HAUT_PANNEAU: Record<Gabarit, number> = { grilles: 196, sort: 196, plein: 196 };
const GRILLES_X = [78, 194] as const;
const GRILLES_DY = 30;
const CASE_GRILLE = 9;

const metalUrl = (m: Metal) => `url(#ap-m-${m})`;
/** Métal d'un filet : sur le papier, sa variante sombre ; sur une carte full art, le métal même. */
const metalFilet = (m: Metal, fullArt = false) => (fullArt ? metalUrl(m) : `url(#ap-mp-${m})`);

/** Petit libellé en capitales (Barlow Semi Condensed). */
const libelle = (x: number, y: number, t: string, couleur: string, ancre = 'middle', taille = 7.6, espace = 1.8) =>
  `<text x="${x}" y="${y}" text-anchor="${ancre}" style="${LIBELLE}font-size:${taille}px;letter-spacing:${espace}px;fill:${couleur}">${t}</text>`;
/** Chiffre (Barlow Semi Condensed) : ATK, PV, coûts, distances des grilles. */
const chiffre = (x: number, y: number, n: string, couleur: string, taille = 28, ancre = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${ancre}" style="${LIBELLE}font-size:${taille}px;fill:${couleur}">${echapper(n)}</text>`;

// ---------------------------------------------------------------- dessins partagés

/** Dégradés et motifs du gabarit, placés une fois dans la page (voir installerDessins). */
export function defsGabarit(): string {
  const degrade = (id: string, stops: string[], attributs: string) =>
    `<linearGradient id="${id}" ${attributs}>${stops.map((c, i) => `<stop offset="${ARRETS[i]}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  let s = '<clipPath id="ap-carte"><rect width="320" height="448" rx="16"/></clipPath>';
  for (const [m, stops] of Object.entries(METAUX_PAPIER)) s += degrade(`ap-mp-${m}`, stops, 'gradientUnits="userSpaceOnUse" x1="76" y1="0" x2="304" y2="0"');
  for (const [m, v] of Object.entries(METAUX)) s += degrade(`ap-g-${m}`, v.stops, 'x1="0" y1="0" x2="1" y2="1"');
  for (const [m, v] of Object.entries(METAUX)) s += degrade(`ap-m-${m}`, v.stops, 'gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="320" y2="448"');
  s += `<pattern id="ap-hachures-nuit" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><rect width=".7" height="5" fill="${HACHURES}"/></pattern>`;
  s += '<pattern id="ap-hachures-teinte" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><rect width=".8" height="5" fill="#000" fill-opacity=".26"/></pattern>';
  for (const [t, c] of Object.entries(TEINTES_COLONNE)) s += `<linearGradient id="ap-col-${t}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="448"><stop offset="0" stop-color="${c.haut}"/><stop offset=".55" stop-color="${c.bas}"/><stop offset="1" stop-color="${c.bas}"/></linearGradient>`;
  s += '<linearGradient id="ap-col-or-reflet" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="58" y2="0"><stop offset="0" stop-color="#F7E2A4" stop-opacity="0"/><stop offset=".45" stop-color="#F7E2A4" stop-opacity=".22"/><stop offset=".7" stop-color="#F7E2A4" stop-opacity="0"/></linearGradient>';
  s += '<linearGradient id="ap-voile-image" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".18"/><stop offset=".3" stop-color="#000" stop-opacity="0"/><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".62"/></linearGradient>';
  s += '<linearGradient id="ap-voile-image-fa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".2"/><stop offset=".25" stop-color="#000" stop-opacity="0"/></linearGradient>';
  s += '<linearGradient id="ap-voile" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>';
  s += '<filter id="ap-grain-f" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="13"/><feColorMatrix values="0 0 0 0 .95  0 0 0 0 .85  0 0 0 0 .65  0 0 0 -1.7 1.05"/></filter>';
  s += '<pattern id="ap-grain" width="160" height="160" patternUnits="userSpaceOnUse"><rect width="160" height="160" filter="url(#ap-grain-f)" opacity=".22"/></pattern>';
  return s;
}

/** Place les dégradés et motifs du gabarit dans les définitions communes de la page (une fois). */
export function installerGabarit(): void {
  if (typeof document === 'undefined' || document.getElementById('defs-gabarit')) return;
  const defs = document.querySelector('#dessins-eraser defs');
  if (!defs) return;
  const modele = document.createElement('template');
  modele.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg"><g id="defs-gabarit">${defsGabarit()}</g></svg>`;
  const g = modele.content.querySelector('g');
  if (g) defs.append(...g.childNodes, Object.assign(document.createElementNS('http://www.w3.org/2000/svg', 'g'), { id: 'defs-gabarit' }));
}

/**
 * Dessin partagé : la première fois, il est rangé dans les définitions de la page sous `id` ; ensuite, chaque carte
 * n'y fait que référence (`<use>`). Hors navigateur (tests), il est écrit en entier.
 */
function partage(id: string, dessin: () => string): string {
  if (typeof document === 'undefined') return dessin();
  if (!document.getElementById(id)) {
    const defs = document.querySelector('#dessins-eraser defs');
    if (!defs) return dessin();
    const modele = document.createElement('template');
    modele.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg"><g id="${id}">${dessin()}</g></svg>`;
    const g = modele.content.querySelector('g');
    if (g) defs.append(g);
  }
  return `<use href="#${id}"/>`;
}
const empreinte = (s: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
};
const partageParContenu = (prefixe: string, dessin: string) => partage(`${prefixe}-${empreinte(dessin)}`, () => dessin);

/** Hasard reproductible (même graine, mêmes rubans) : chaque divinité garde la même image provisoire. */
function hasard(graine: string): () => number {
  let h = 0x811c9dc5;
  for (let i = 0; i < graine.length; i++) h = Math.imul(h ^ graine.charCodeAt(i), 16777619);
  let n = h >>> 0;
  return () => {
    n = (n + 0x6d2b79f5) >>> 0;
    let e = n;
    e = Math.imul(e ^ (e >>> 15), e | 1);
    e ^= e + Math.imul(e ^ (e >>> 7), e | 61);
    return ((e ^ (e >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- illustration provisoire

/** Fond de l'illustration : la couleur sombre de la divinité et un voile qui assombrit le haut et le bas. */
const fondIllustration = (f: Famille, h: number) =>
  `<rect x="-16" y="-4" width="352" height="${h - 36 + 80}" fill="${CAMAIEUX[f].fond}"/><rect x="-16" y="36" width="352" height="${h - 36}" fill="url(#ap-voile)"/>`;

/** Rubans au camaïeu de la divinité ; `masque` : en blanc seulement (masque des reflets foil). */
function rubans(f: Famille, h: number, alea: () => number, nombre = 4, haut = 56, masque = false): string {
  const c = CAMAIEUX[f];
  let s = '';
  for (let i = 0; i < nombre; i++) {
    const y = haut + alea() * (h - 20 - haut), ep = 8 + alea() * 12, sens = alea() > 0.5 ? 1 : -1;
    const d = `M4 ${x2(y)} C${x2(70 + alea() * 40)} ${x2(y - sens * (30 + alea() * 40))} ${x2(150 + alea() * 40)} ${x2(y + sens * (40 + alea() * 40))} ${x2(220 + alea() * 30)} ${x2(y - sens * 10)} S316 ${x2(y + sens * (20 + alea() * 30))} 326 ${x2(y - sens * 20)}`;
    if (masque) { s += `<path d="${d}" fill="none" stroke="#fff" stroke-width="${x2(ep + 3)}"/>`; continue; }
    s += `<path d="${d}" fill="none" stroke="${c.ombre}" stroke-width="${x2(ep + 3)}" opacity=".9"/><path d="${d}" fill="none" stroke="${i % 2 ? c.milieu : c.ombre}" stroke-width="${x2(ep)}"/>`;
    s += `<path d="${d}" fill="none" stroke="${c.lumiere}" stroke-width="1.1" opacity=".75" transform="translate(0 ${x2(-ep / 2 + 1)})"/><path d="${d}" fill="none" stroke="${NOIR_FUMEE}" stroke-width="1" opacity=".6" transform="translate(0 ${x2(ep / 2 - 0.5)})"/>`;
  }
  return s;
}

/** Rayons de lumière qui tombent du haut de l'image. */
function rayons(cx: number, cy: number, longueur: number, couleur: string): string {
  let s = '';
  for (let i = 0; i < 52; i++) {
    const a = Math.PI * (0.06 + (i / 52) * 0.88), b = Math.PI * (0.06 + ((i + 0.5) / 52) * 0.88);
    s += `<path d="M${cx} ${cy} L${x2(cx + Math.cos(a) * longueur)} ${x2(cy + Math.sin(a) * longueur)} L${x2(cx + Math.cos(b) * longueur)} ${x2(cy + Math.sin(b) * longueur)}Z" fill="${couleur}" opacity=".07"/>`;
  }
  return s;
}

/** Tracé de la bande `k` sur `n` d'une carte hybride : des bandes obliques séparées par un filet de métal. */
function bandeOblique(k: number, n: number, x0: number, h: number): string {
  const largeur = 320 - x0, bord = (i: number) => x0 + (largeur * i) / n;
  const hautGauche = k === 0 ? `${x0} 0` : `${x2(bord(k) + 46)} 0`, basGauche = k === 0 ? `${x0} ${h}` : `${x2(bord(k) - 46)} ${h}`;
  const hautDroit = k === n - 1 ? '330 0' : `${x2(bord(k + 1) + 46)} 0`, basDroit = k === n - 1 ? `330 ${h}` : `${x2(bord(k + 1) - 46)} ${h}`;
  return `M${hautGauche} L${hautDroit} L${basDroit} L${basGauche}Z`;
}

/** Illustration provisoire, de `x0` au bord droit et sur la hauteur `h`. */
function illustration(familles: readonly Famille[], h: number, id: string, x0: number, fullArt: boolean, metal: Metal, image?: string): string {
  const n = familles.length, largeur = 320 - x0, decoupe = `ap-bloc-${id}`;
  // Image générée (18/12/2026) : posée sur la zone, recadrée au centre, sous un voile qui assombrit le bas (le nom y est
  // écrit) ; le fond de la divinité reste dessous le temps qu'elle arrive.
  if (image) {
    return `<clipPath id="${decoupe}"><rect x="${x0}" y="0" width="${largeur}" height="${h}"/></clipPath><g clip-path="url(#${decoupe})">`
      + `<rect x="${x0}" width="${largeur}" height="${h}" fill="${CAMAIEUX[familles[0]!].fond}"/>`
      + `<image href="${image}" x="${x0}" y="0" width="${largeur}" height="${h}" preserveAspectRatio="xMidYMid slice"/>`
      + `<rect x="${x0}" width="${largeur}" height="${h}" fill="url(#ap-voile-image${fullArt ? '-fa' : ''})"/></g>`;
  }
  const kx = largeur / 272, hauteurRubans = fullArt ? 36 + h / kx : 206, ky = fullArt ? kx : h / (hauteurRubans - 36);
  const repere = `transform="translate(${x0} 0) scale(${x2(kx)} ${x2(ky)}) translate(-24 -36)"`;
  let g = `<clipPath id="${decoupe}"><rect x="${x0}" y="0" width="${largeur}" height="${h}"/></clipPath><g clip-path="url(#${decoupe})">`;
  familles.forEach((f, k) => {
    const image = `<g ${repere}>${fondIllustration(f, hauteurRubans)}</g>${rayons(x2(x0 + largeur / 2), -150, h + 420, CAMAIEUX[f].lumiere)}<g ${repere}>${rubans(f, hauteurRubans, hasard(`${f}|${h}`), fullArt ? 8 : 4)}</g>`;
    g += n === 1 ? image : `<clipPath id="${decoupe}-${k}"><path d="${bandeOblique(k, n, x0, h)}"/></clipPath><g clip-path="url(#${decoupe}-${k})">${image}</g>`;
  });
  for (let k = 1; k < n; k++) {
    const b = x0 + (largeur * k) / n;
    g += `<path d="M${x2(b + 46)} 0 L${x2(b - 46)} ${h}" stroke="${metalUrl(metal)}" stroke-width="1.4"/>`;
  }
  return `${g}<rect x="${x0}" width="${largeur}" height="${h}" fill="url(#ap-grain)" opacity=".6"/></g>`;
}

/**
 * Illustration d'une carte pour un jeton du plateau : la même image que sur la carte (zone de l'illustration d'un pion,
 * 262 × 196 à partir de x = 58), rangée une fois dans la page ; le jeton n'y fait que référence et la recadre.
 */
export function artJeton(familles: readonly Famille[], metal: Metal, image?: string): string {
  const cle = `${familles.join('-')}-${metal}${image ? `-${empreinte(image)}` : ''}`.replace(/[^\w-]/g, '_');
  return partage(`jt-art-${cle}`, () => illustration(familles, 196, `jt-${cle}`, COLONNE, false, metal, image));
}

/**
 * Définition partagée (découpe, dégradé) rangée une fois dans les définitions de la page sous `id`. Hors navigateur
 * (tests), elle est renvoyée pour être écrite dans le dessin même.
 */
export function definir(id: string, dessin: () => string): string {
  if (typeof document === 'undefined') return `<defs>${dessin()}</defs>`;
  if (document.getElementById(id)) return '';
  const defs = document.querySelector('#dessins-eraser defs');
  if (!defs) return `<defs>${dessin()}</defs>`;
  const modele = document.createElement('template');
  modele.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg">${dessin()}</svg>`;
  const el = modele.content.querySelector('svg')?.firstElementChild;
  if (el) defs.append(el);
  return '';
}

// ---------------------------------------------------------------- fond de la carte

/** Fond d'une carte : colonne d'encre, filet de métal, illustration, panneau de papier et libellés fixes. */
/** Colonne de gauche teinte (voir TEINTES_COLONNE), hachurée ; l'or a un reflet. */
function colonne(teinte: TeinteColonne, opacite = 1): string {
  return `<rect width="${COLONNE}" height="448" fill="url(#ap-col-${teinte})"${opacite < 1 ? ` opacity="${opacite}"` : ''}/>`
    + (teinte === 'or' ? `<rect width="${COLONNE}" height="448" fill="url(#ap-col-or-reflet)"/>` : '')
    + `<rect width="${COLONNE}" height="448" fill="url(#ap-hachures-teinte)"/>`;
}

/** Plaque sombre sous l'ATK et les PV, pour qu'ils restent lisibles sur toutes les teintes. */
function plaqueStats(gabarit: Gabarit): string {
  const y = gabarit === 'grilles' ? 330 : 384;
  return `<rect x="5" y="${y}" width="${COLONNE - 10}" height="${440 - y}" rx="5" fill="${NOIR_FUMEE}" fill-opacity=".62"/>`;
}

function fond(familles: readonly Famille[], gabarit: Gabarit, ambiance: boolean, fullArt: boolean, metal: Metal, teinte: TeinteColonne, image?: string, sansCout = false): string {
  const filet = metalFilet(metal, fullArt), cle = `${familles.join('-')}-${gabarit}`.replace(/[^\w-]/g, '_'), haut = HAUT_PANNEAU[gabarit];
  let s = '<g clip-path="url(#ap-carte)">';
  if (fullArt) {
    s += illustration(familles, 448, `${cle}-fa-${metal}${image ? `-${empreinte(image)}` : ''}`, 0, true, metal, image);
    s += `<rect x="${COLONNE}" y="${haut}" width="262" height="${448 - haut}" fill="${ENCRE_NUIT}" opacity=".76"/><rect x="${COLONNE}" y="${haut}" width="262" height="1" fill="${metalUrl(metal)}" opacity=".85"/>`;
    s += `${colonne(teinte, 0.8)}<rect x="${COLONNE}" width="${FILET}" height="448" fill="${metalUrl(metal)}"/>`;
  } else {
    s += `<rect x="${COLONNE}" y="${haut}" width="262" height="${448 - haut}" fill="${PAPIER}"/>${illustration(familles, haut, `${cle}-${metal}${image ? `-${empreinte(image)}` : ''}`, COLONNE, false, metal, image)}`;
    s += `${colonne(teinte)}<rect x="${COLONNE}" width="${FILET}" height="448" fill="${metalUrl(metal)}"/>`;
  }
  if (gabarit !== 'sort') s += plaqueStats(gabarit);
  // Un jeton et un Empereur ne se paient pas : pas de libellé « COÛT » sans rien dessous.
  if (!sansCout) s += `<rect x="9" y="20" width="${COLONNE - 18}" height="14" rx="3" fill="${NOIR_FUMEE}" fill-opacity=".55"/>` + libelle(29, 30.5, 'COÛT', metalUrl(metal));
  if (gabarit === 'grilles') {
    s += libelle(29, 344, 'ATK', metalUrl(metal)) + libelle(29, 398, 'PV', metalUrl(metal));
    s += libelle(GRILLES_X[0] + 31.5, haut + 19, 'DÉPLACEMENT', filet) + libelle(GRILLES_X[1] + 31.5, haut + 19, 'PORTÉE', filet);
    s += `<path d="M76 ${haut + 110} H304" stroke="${filet}" stroke-width="1.6"/>`;
  } else if (gabarit === 'plein') s += libelle(29, 398, 'PV', metalUrl(metal));
  if (ambiance) s += `<path d="M76 400 H112" stroke="${filet}" stroke-width="1.6"/>`;
  if (!fullArt) s += `<rect x="${COLONNE}" y="${haut - 0.8}" width="262" height="1.6" fill="${metalUrl(metal)}"/>`;
  return `${s}</g>`;
}

// ---------------------------------------------------------------- éléments variables

/** Couleurs du panneau : papier (normal) ou encre transparente (full art). */
interface Palette { encre: string; portee: string; case: string }
const PALETTE_PAPIER: Palette = { encre: ENCRE_TEXTE, portee: BORDEAUX, case: CASES };
const PALETTE_FULL_ART: Palette = { encre: CREME_NUIT, portee: ROSE_PV, case: 'rgba(238,231,218,.14)' };

/** Cases marquées d'une grille 7 × 7 et flèches des directions qui continuent au-delà. */
export function motif(m: Mouvement): { marquee: (dx: number, dy: number) => boolean; fleches: readonly (readonly [number, number])[]; nombre: string } {
  const cases = new Set<string>();
  if (m.saut) for (const [dx, dy] of m.directions) cases.add(`${dx},${dy}`);
  else for (const [dx, dy] of m.directions) for (let i = m.min ?? 1; i <= Math.min(m.cases, 3); i++) cases.add(`${dx * i},${dy * i}`);
  const nombre = m.saut ? 'L' : m.min && m.min > 1 ? `${m.min}-${m.cases}` : String(m.cases);
  return { marquee: (dx, dy) => cases.has(`${dx},${dy}`), fleches: !m.saut && m.cases > 3 ? m.directions : [], nombre };
}

/** Grille de déplacement (cases pleines à la couleur de la divinité) ou de portée (cases cerclées de bordeaux). */
/** Place du chiffre d'une grille : un peu plus loin quand une flèche (plus de 3 cases) dépasse de la grille à droite. */
const ecartChiffre = (m: ReturnType<typeof motif>) => (m.fleches.some(([dx]) => dx > 0) ? 76 : 70);

function grilleCarte(x: number, y: number, c: number, m: ReturnType<typeof motif>, genre: 'dep' | 'por', couleur: string, p: Palette): string {
  let s = '';
  for (let j = 0; j < 7; j++) {
    for (let i = 0; i < 7; i++) {
      const dx = i - 3, dy = 3 - j, X = x2(x + i * c), Y = x2(y + j * c);
      if (!dx && !dy) s += `<circle cx="${x2(X + c / 2)}" cy="${x2(Y + c / 2)}" r="${x2(c * 0.38)}" fill="${p.encre}"/>`;
      else if (m.marquee(dx, dy)) {
        s += genre === 'dep'
          ? `<rect x="${x2(X + 0.6)}" y="${x2(Y + 0.6)}" width="${x2(c - 1.2)}" height="${x2(c - 1.2)}" fill="${couleur}"/>`
          : `<rect x="${x2(X + 0.9)}" y="${x2(Y + 0.9)}" width="${x2(c - 1.8)}" height="${x2(c - 1.8)}" fill="none" stroke="${p.portee}" stroke-width="1.1"/><circle cx="${x2(X + c / 2)}" cy="${x2(Y + c / 2)}" r="1.1" fill="${p.portee}"/>`;
      } else s += `<rect x="${x2(X + 1)}" y="${x2(Y + 1)}" width="${x2(c - 2)}" height="${x2(c - 2)}" fill="${p.case}"/>`;
    }
  }
  for (const [dx, dy] of m.fleches) {
    const k = dx && dy ? 3.95 : 4.2, cx = x + 3.5 * c + dx * k * c, cy = y + 3.5 * c - dy * k * c, a = (Math.atan2(-dy, dx) * 180) / Math.PI;
    s += `<path transform="translate(${x2(cx)} ${x2(cy)}) rotate(${x2(a)}) scale(${x2(c / 6.4)})" d="M-2.2 -2.8 L2.4 0 L-2.2 2.8Z" fill="${genre === 'dep' ? p.encre : p.portee}"/>`;
  }
  return s;
}

/**
 * Petite grille de déplacement ou de portée posée hors d'une carte, sur l'encre (fiche d'un Empereur de la Collection,
 * maquette d'Eliot du 19/12/2026), avec son chiffre à côté. `famille` : la couleur des cases de déplacement.
 */
export function grilleSeule(m: Mouvement | null | undefined, genre: 'dep' | 'por', famille: Famille): string {
  if (!m) return '<b>0</b>';
  const mo = motif(m);
  return `<span class="zg-l"><svg viewBox="-9 -9 67 67" class="zg-svg" aria-hidden="true">${grilleCarte(0, 0, 7, mo, genre, COULEUR_DIVINITE[famille] ?? OR_DA, PALETTE_FULL_ART)}</svg><b>${echapper(mo.nombre)}</b></span>`;
}

const losange = (cx: number, cy: number, r: number) => `M${cx} ${x2(cy - r)} L${x2(cx + r * 0.78)} ${cy} L${cx} ${x2(cy + r)} L${x2(cx - r * 0.78)} ${cy}Z`;

/** Bannière de rareté en haut à droite : un losange creux de fer, plein de cuivre, plein et cerclé d'or. `masque` : en blanc. */
export function banniereRarete(rarete: string, masque = false): string {
  const m = metalDe(rarete), remplissage = masque ? '#fff' : `url(#ap-g-${m})`, trait = masque ? '#fff' : metalUrl(m), trace = 'M270 0 V38 L284 49 L298 38 V0';
  let s = masque ? '' : `<path d="${trace}Z" fill="${ENCRE_NUIT}"/><path d="${trace}Z" fill="url(#ap-hachures-nuit)"/>`;
  s += `<path d="${trace}" fill="none" stroke="${trait}" stroke-width="1.4" stroke-linejoin="miter"/>`;
  if (m === 'fer') s += `<path d="${losange(284, 23, 6.55)}" fill="none" stroke="${remplissage}" stroke-width="1.9" stroke-linejoin="miter"/>`;
  else if (m === 'cuivre') s += `<path d="${losange(284, 23, 7.5)}" fill="${remplissage}"/>`;
  else s += `<path d="M273 0 V36.4 L284 45 L295 36.4 V0" fill="none" stroke="${trait}" stroke-width=".7" stroke-linejoin="miter"/><path d="${losange(284, 23, 6)}" fill="${remplissage}"/><path d="${losange(284, 23, 10.5)}" fill="none" stroke="${remplissage}" stroke-width="1"/>`;
  return masque ? s : `<g data-info="Rareté : ${echapper(rarete)}.">${s}</g>`;
}

/** Ce qu'il faut savoir d'une carte pour la dessiner (voir Fiche dans carte.ts). */
export interface DonneesGabarit {
  familles: readonly Famille[];
  rarete: string;
  categorie: string;
  coutDollars: number;
  coutFaveurs: Partial<Record<Deck, number | 'X'>>;
  coutReel?: { dollars: number; faveurs: Partial<Record<Deck, number>> };
  atk: number | string | null;
  pv: number | string | null;
  pvMax?: number;
  ecartAtk?: number;
  ecartPv?: number;
  deplacement?: Mouvement;
  portee?: Mouvement;
  ambiance: boolean;
  niveau?: number;
  coutAmelioration?: { 2: number; 3: number };
  /** Adresse de l'illustration générée de la carte (illustrations.ts) ; sans elle, les rubans de sa divinité. */
  illustration?: string;
}

/** Interactions de la carte lue (bâtiment posé) : le niveau suivant devient cliquable, ou dit pourquoi il ne l'est pas. */
export interface AmeliorationCarte { etat: 'disponible' | 'refuse'; mention?: string; action?: string; donnees?: Record<string, string | number> }

/**
 * Marque d'un coût changé (demande de Julian du 16/12/2026) : un anneau autour de la sphère (vert s'il baisse, rouge
 * s'il monte) et, dessous, l'ancienne valeur barrée.
 */
function coutChange(y: number, avant: number, baisse: boolean): string {
  const teinte = baisse ? '#8fbf6a' : ROSE_PV;
  return `<circle cx="29" cy="${y}" r="15.5" fill="none" stroke="${teinte}" stroke-width="2"/>`
    + `<text x="29" y="${y + 27}" text-anchor="middle" style="${LIBELLE}font-size:12px;fill:${CREME_NUIT}">${avant}</text>`
    + `<line x1="22" y1="${y + 26}" x2="36" y2="${y + 18}" stroke="${teinte}" stroke-width="1.6" stroke-linecap="round"/>`;
}

/** Sphères des coûts dans la colonne d'encre : une par divinité payée, puis la pièce des PO. */
function couts(d: DonneesGabarit): string {
  let y = PREMIER_COUT, s = '';
  const reel = d.coutReel;
  const sphere = (n: string, couleur: string, info: string, avant?: number) => {
    s += `<g data-info="${info}"><circle cx="29" cy="${y}" r="15.2" fill="${NOIR_FUMEE}" fill-opacity=".7"/><circle cx="29" cy="${y}" r="13" fill="${couleur}" stroke="${PAPIER}" stroke-opacity=".55" stroke-width="1"/>${chiffre(29, y + 6.3, n, PAPIER, n.length > 1 ? 15 : 18)}`;
    if (avant !== undefined) s += coutChange(y, avant, Number(n) < avant);
    s += '</g>';
    y += avant !== undefined ? ECART_COUTS + 16 : ECART_COUTS;
  };
  for (const deck of DECKS) {
    const n = d.coutFaveurs[deck];
    const r = reel && typeof n !== 'string' ? reel.faveurs[deck] ?? (n === undefined ? undefined : 0) : undefined;
    if (r !== undefined && r !== (n ?? 0)) sphere(String(r), COULEUR_DIVINITE[deck], `Coût changé : ${r} faveur${r === 1 ? '' : 's'} ${NOMS[deck]} au lieu de ${typeof n === 'number' ? n : 0}.`, typeof n === 'number' ? n : 0);
    else if (n !== undefined) sphere(String(n), COULEUR_DIVINITE[deck], `${n} faveur${n === 1 ? '' : 's'} ${NOMS[deck]}.`);
  }
  const po = reel && reel.dollars !== d.coutDollars ? reel.dollars : d.coutDollars;
  if (po || (reel && reel.dollars !== d.coutDollars)) {
    const n = String(po), change = reel && reel.dollars !== d.coutDollars;
    s += `<g data-info="${change ? `Coût changé : ${po} PO au lieu de ${d.coutDollars}.` : `${po} PO (Pièces d'Or).`}"><circle cx="29" cy="${y}" r="15.2" fill="${NOIR_FUMEE}" fill-opacity=".7"/><circle cx="29" cy="${y}" r="13" fill="${SABLE}"/>`
      + `<text x="29" y="${y + 4.6}" text-anchor="middle" style="${LIBELLE}font-size:${n.length > 1 ? 11 : 13}px;fill:${ENCRE_NUIT}">${n}<tspan style="font-size:6.5px" dx="1">PO</tspan></text>`
      + `${change ? coutChange(y, d.coutDollars, po < d.coutDollars) : ''}</g>`;
  }
  return s;
}

const attributs = (donnees: Record<string, string | number> | undefined) => Object.entries(donnees ?? {}).map(([k, v]) => ` data-${k}="${echapper(String(v))}"`).join('');

/** Les trois niveaux d'un bâtiment, le niveau actuel à la couleur de la divinité ; le suivant peut être cliquable. */
function niveaux(d: DonneesGabarit, haut: number, couleur: string, p: Palette, metal: Metal, fullArt: boolean, am?: AmeliorationCarte): string {
  const couts = d.coutAmelioration!, y = haut + 16;
  let s = '';
  ['I', 'II', 'III'].forEach((chiffreRomain, i) => {
    const x = 76 + i * 78, actuel = (d.niveau ?? 1) === i + 1, suivant = d.niveau !== undefined && i + 1 === d.niveau + 1;
    let g = `<rect class="case-niveau" x="${x}" y="${y}" width="72" height="38" fill="${actuel ? couleur : p.case}"/>`;
    g += chiffre(x + 36, y + 19, chiffreRomain, actuel ? PAPIER : p.encre, 16)
      + libelle(x + 36, y + 31, i === 0 ? 'BASE' : `${couts[(i + 1) as 2 | 3]} PO`, actuel ? SABLE : metalFilet(metal, fullArt), 'middle', 7.4, 1.4);
    const a = suivant ? am : undefined;
    if (a?.etat === 'disponible' && a.action) {
      g += `<rect class="halo-niveau" x="${x + 1}" y="${y + 1}" width="70" height="36" fill="none" stroke="${OR_DA}" stroke-width="2"/>`;
      g += `<g class="bulle-ameliorer"><rect x="${x - 6}" y="${y - 24}" width="84" height="20" rx="3" fill="${ENCRE_NUIT}"/><text x="${x + 36}" y="${y - 10}" text-anchor="middle" style="font-family:'EB Garamond',serif;font-size:12px;fill:${SABLE}">Améliorer</text></g>`;
      s += `<g class="niveau ameliorable" data-action="${a.action}" role="button" tabindex="0"${attributs(a.donnees)}>${g}</g>`;
    } else if (a?.mention) s += `<g class="niveau refuse" data-info="${echapper(a.mention)}">${g}</g>`;
    else s += `<g class="niveau">${g}</g>`;
  });
  return `<g data-info="Niveaux : amélioration au niveau 2 pour ${couts[2]} PO, au niveau 3 pour ${couts[3]} PO.">${s}<path d="M76 ${y + 50} H304" stroke="${metalFilet(metal, fullArt)}" stroke-width="1.6"/></g>`;
}

/** Notation lisible d'un déplacement ou d'une portée (infobulle des grilles). */
function notation(m: Mouvement): string {
  if (m.saut) return 'L';
  if (m.cases === 0) return '0';
  const a = (dx: number, dy: number) => m.directions.some(([x, y]) => x === dx && y === dy);
  const sens = [a(1, 0) ? 'H' : '', a(0, 1) ? 'V' : '', a(1, 1) ? 'D' : ''].filter(Boolean).join(' ');
  return `${m.min && m.min > 1 ? `${m.min}-${m.cases}` : m.cases} ${sens}`;
}

export const gabaritDe = (d: Pick<DonneesGabarit, 'categorie' | 'deplacement' | 'portee'>): Gabarit =>
  (d.categorie === 'Sort' ? 'sort' : d.deplacement && d.portee ? 'grilles' : 'plein');

/** Le dessin de la carte (sans le nom, le type ni le texte, posés par-dessus en HTML). */
export function dessinGabarit(d: DonneesGabarit, fullArt = false, amelioration?: AmeliorationCarte): string {
  const familles = d.familles, gabarit = gabaritDe(d), couleur = COULEUR_DIVINITE[familles[0]!], haut = HAUT_PANNEAU[gabarit];
  const p = fullArt ? PALETTE_FULL_ART : PALETTE_PAPIER, metal = metalDe(d.rarete), prefixe = fullArt ? 'apfa' : 'ap';
  const teinte = teinteColonne(familles, d.coutFaveurs);
  const sansCout = d.categorie === 'Jeton' || d.categorie === 'Empereur';
  let s = partage(`${prefixe}-fond-${familles.join('-')}-${teinte}-${gabarit}-${d.ambiance ? 'a' : ''}-${metal}${sansCout ? '-sc' : ''}${d.illustration ? `-${empreinte(d.illustration)}` : ''}`.replace(/[^\w-]/g, '_'), () => fond(familles, gabarit, d.ambiance, fullArt, metal, teinte, d.illustration, sansCout));
  s += couts(d) + banniereRarete(d.rarete);
  const blesse = d.pvMax !== undefined && typeof d.pv === 'number' && d.pv < d.pvMax;
  // Comme sur les jetons du plateau : rouge pour des PV entamés ou une ATK réduite, vert au-dessus de la carte.
  const couleurVie = blesse || (d.ecartPv ?? 0) < 0 ? BAISSE_CARTE : (d.ecartPv ?? 0) > 0 ? HAUSSE_CARTE : ROSE_PV;
  const vie = d.pv === null ? '' : `<g data-info="Points de vie${d.pvMax !== undefined ? ` (maximum ${d.pvMax})` : ''} : à 0, ${d.categorie === 'Bâtiment' ? 'le bâtiment est détruit' : 'le pion est éliminé'}.">${chiffre(29, 428, String(d.pv), couleurVie)}</g>`;
  if (gabarit === 'grilles') {
    const dep = motif(d.deplacement!), por = motif(d.portee!), y = haut + GRILLES_DY;
    s += `<g data-info="Déplacement : ${notation(d.deplacement!)} (H V = horizontal et vertical, D = diagonale, L = saut du cavalier).">${partageParContenu(`${prefixe}-gd`, grilleCarte(GRILLES_X[0], y, CASE_GRILLE, dep, 'dep', fullArt ? CAMAIEUX[familles[0]!].lumiere : couleur, p))}${chiffre(GRILLES_X[0] + ecartChiffre(dep), y + 41, dep.nombre, p.encre, 26, 'start')}</g>`;
    s += `<g data-info="Portée : ${notation(d.portee!)} (${d.portee!.saut ? 'saut du cavalier, par-dessus les pions' : "la ligne de tir s'arrête au premier pion"}).">${partageParContenu(`${prefixe}-gp`, grilleCarte(GRILLES_X[1], y, CASE_GRILLE, por, 'por', couleur, p))}${chiffre(GRILLES_X[1] + ecartChiffre(por), y + 41, por.nombre, p.portee, 26, 'start')}</g>`;
    const couleurAtk = d.ecartAtk ? (d.ecartAtk > 0 ? HAUSSE_CARTE : BAISSE_CARTE) : CREME_NUIT;
    s += `<g data-info="Attaque : dégâts infligés par chaque attaque.">${chiffre(29, 374, String(d.atk), couleurAtk)}</g>${vie}`;
  } else if (gabarit === 'plein') {
    if (d.coutAmelioration) s += niveaux(d, haut, couleur, p, metal, fullArt, amelioration);
    s += vie;
  }
  return svg('0 0 320 448', s, 'dessin-carte');
}

// ---------------------------------------------------------------- pastilles du texte

/** Pastille en tête d'une ligne : Passif (cercle en pointillé) ou Actif (éclair ; grisé une fois utilisé). */
export function pastilleCarte(genre: 'passif' | 'actif', etat: 'neutre' | 'disponible' | 'utilise' = 'neutre'): string {
  if (genre === 'passif') return svg('0 0 100 100', '<circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" stroke-width="8" stroke-dasharray="13 9.5"/><circle cx="50" cy="50" r="11" fill="currentColor"/>', 'pastille pastille-passif');
  const utilise = etat === 'utilise';
  return svg('0 0 100 100', `<circle cx="50" cy="50" r="48" fill="${utilise ? CASES : '#E9E2D4'}"/><path d="M56 14 L28 56 H49 L43 86 L72 42 H51Z" fill="none" stroke="${utilise ? '#a49a8c' : ENCRE_TEXTE}" stroke-width="7" stroke-linejoin="round"/>`, `pastille pastille-actif etat-${etat}`);
}

// ---------------------------------------------------------------- versions foil

/** Les reflets de chaque version foil : sur quelles parties ils jouent. */
const VARIANTES_FOIL: Record<string, string[]> = {
  laiton: ['laiton'], 'laiton-creme': ['laiton', 'creme'], 'laiton-vagues': ['laiton', 'vagues'], vagues: ['vagues'],
  colonne: ['colonne', 'laiton'], liquide: ['laiton', 'vagues'], fusion: ['carte'], trio: ['colonne', 'laiton'],
};
/** Version foil retenue pour les cartes foil de la collection. */
export const FOIL_PAR_DEFAUT = 'liquide';
const LIQUIDES = ['vagues', 'liquide', 'colonne', 'fusion'];
const texture = (variante: string, partie: string) => (variante === 'trio' ? (partie === 'colonne' ? 'liquide' : 'bandes') : LIQUIDES.includes(variante) ? 'liquide' : 'bandes');

function rubansMasque(familles: readonly Famille[], h: number, x0: number, fullArt: boolean): string {
  const n = familles.length, largeur = 320 - x0, kx = largeur / 272, hauteurRubans = fullArt ? 36 + h / kx : 206, ky = fullArt ? kx : h / (hauteurRubans - 36);
  const repere = `transform="translate(${x0} 0) scale(${x2(kx)} ${x2(ky)}) translate(-24 -36)"`;
  let s = `<clipPath id="i"><rect x="${x0}" width="${largeur}" height="${h}"/></clipPath><g clip-path="url(#i)">`;
  familles.forEach((f, k) => {
    const r = `<g ${repere}>${rubans(f, hauteurRubans, hasard(`${f}|${h}`), fullArt ? 8 : 4, 56, true)}</g>`;
    s += n === 1 ? r : `<clipPath id="b${k}"><path d="${bandeOblique(k, n, x0, h)}"/></clipPath><g clip-path="url(#b${k})">${r}</g>`;
  });
  return `${s}</g>`;
}

/** Masque (en blanc) de la partie d'une carte où joue un reflet foil. */
function masqueFoil(d: DonneesGabarit, fullArt: boolean, partie: string): string {
  const familles = d.familles, haut = HAUT_PANNEAU[gabaritDe(d)], n = familles.length;
  let s = '';
  if (partie === 'carte') s = '<rect width="320" height="448" fill="#fff"/>';
  else if (partie === 'colonne') {
    const nb = DECKS.filter((k) => d.coutFaveurs[k] !== undefined).length + (d.coutDollars ? 1 : 0);
    let trous = '';
    for (let i = 0; i < nb; i++) trous += `<circle cx="29" cy="${PREMIER_COUT + i * ECART_COUTS}" r="14.5" fill="#000"/>`;
    s = `<mask id="t"><rect width="${COLONNE}" height="448" fill="#fff"/>${trous}</mask><rect width="${COLONNE}" height="448" fill="#fff" mask="url(#t)"/>`;
  } else if (partie === 'creme') {
    if (fullArt) return '';
    s = `<rect x="62" y="${haut}" width="258" height="${448 - haut}" fill="#fff"/>`;
  } else if (partie === 'vagues') {
    // Une carte illustrée n'a plus de vagues : le foil ne se pose pas sur son image (demande du 19/12/2026).
    if (d.illustration) return '';
    s =rubansMasque(familles, fullArt ? 448 : haut, fullArt ? 0 : COLONNE, fullArt);
    if (fullArt) s = `<clipPath id="v"><rect x="62" width="258" height="${haut}"/></clipPath><g clip-path="url(#v)">${s}</g>`;
  } else if (partie === 'laiton') {
    s = `<rect x="${COLONNE}" width="${FILET}" height="448" fill="#fff"/>`;
    const x0 = fullArt ? 0 : COLONNE, largeur = 320 - x0, h = fullArt ? 448 : haut;
    for (let k = 1; k < n; k++) {
      const b = x0 + (largeur * k) / n;
      s += `<path d="M${x2(b + 46)} 0 L${x2(b - 46)} ${h}" stroke="#fff" stroke-width="1.6"/>`;
    }
    s += banniereRarete(d.rarete, true);
    if (d.coutDollars) s += `<circle cx="29" cy="${PREMIER_COUT + DECKS.filter((k) => d.coutFaveurs[k] !== undefined).length * ECART_COUTS}" r="13" fill="#fff"/>`;
    if (fullArt) s += `<rect x="${COLONNE}" y="${haut}" width="262" height="1.6" fill="#fff"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 448" preserveAspectRatio="none">${s}</svg>`;
}

/**
 * Ce qui se pose par-dessus la carte : le reflet qui suit le pointeur, la lueur et, pour une carte foil (`foil`, nom
 * d'une variante de VARIANTES_FOIL), les reflets irisés masqués sur leurs parties.
 */
export function surcoucheGabarit(d: DonneesGabarit, fullArt: boolean, foil: string | null): string {
  const marque = '<span class="m-degrade" hidden></span>';
  if (!foil || !(foil in VARIANTES_FOIL)) return `${marque}<span class="reflet reflet-simple"></span><span class="lueur"></span>`;
  let s = '';
  for (const partie of VARIANTES_FOIL[foil]!) {
    const masque = masqueFoil(d, fullArt, partie);
    if (!masque) continue;
    const url = `url(&quot;data:image/svg+xml,${encodeURIComponent(masque)}&quot;)`;
    s += `<span class="foil foil-${partie} tex-${texture(foil, partie)}" style="-webkit-mask-image:${url};mask-image:${url}"></span>`;
  }
  return `${marque}${s}${foil === 'fusion' ? '<span class="reflet eclats"></span>' : ''}<span class="reflet reflet-simple"></span><span class="lueur"></span>`;
}

// ---------------------------------------------------------------- dos

/**
 * Dos d'une carte : encre, rubans de la divinité sous des rayons de lumière, cadre de laiton, « Eraser » et le nom de
 * la divinité. `neutre` : le dos du jeu, sans divinité (logo au centre), pour le deck et la main de l'adversaire.
 */
export function dosGabarit(famille: Famille, titre: string): string {
  return svg('0 0 320 448', contenuDos(famille, titre), 'dessin-dos');
}

/**
 * Un deck vu de face, en pile (choix du deck avant une partie) : le dos de sa divinité sur le dessus, et dessous
 * des tranches de papier, d'autant plus nombreuses que `epaisseur` est grand (de 1 à 6).
 */
export function pileGabarit(famille: Famille, titre: string, epaisseur = 5): string {
  installerDessins();
  installerGabarit();
  const n = Math.max(1, Math.min(6, Math.round(epaisseur)));
  let tranches = '';
  for (let k = n; k >= 1; k--) {
    tranches += `<rect x="${x2(k * 2.4)}" y="${x2(k * 3.4)}" width="320" height="448" rx="15" fill="${k % 2 ? CASES : PAPIER}" stroke="${ENCRE_NUIT}" stroke-opacity=".6" stroke-width="1.2"/>`;
  }
  const ombre = `<rect x="${x2(n * 2.4 + 4)}" y="${x2(n * 3.4 + 8)}" width="320" height="448" rx="15" fill="#000" opacity=".45"/>`;
  return svg(`0 0 ${x2(328 + n * 2.4)} ${x2(460 + n * 3.4)}`, `${ombre}${tranches}<g>${contenuDos(famille, titre)}</g>`, 'dessin-pile');
}

function contenuDos(famille: Famille, titre: string): string {
  const neutre = famille === 'neutre', f: Famille = neutre ? 'universelles' : famille;
  let s = `<rect width="320" height="448" rx="15" fill="${ENCRE_NUIT}"/><rect width="320" height="448" rx="15" fill="url(#ap-hachures-nuit)"/>`;
  if (neutre) s += '<rect x="12" y="12" width="296" height="424" rx="4" fill="url(#ap-hachures-nuit)"/>';
  else {
    s += partage(`ap-dos-int-${f}`, () => {
      const h = 36 + 115328 / 296, repere = `transform="translate(12 12) scale(${x2(296 / 272)}) translate(-24 -36)"`;
      return `<clipPath id="ap-dos-int-${f}-d"><rect x="12" y="12" width="296" height="424" rx="4"/></clipPath><g clip-path="url(#ap-dos-int-${f}-d)"><g ${repere}>${fondIllustration(f, h)}</g>${rayons(160, -150, 900, CAMAIEUX[f].lumiere)}<g ${repere}>${rubans(f, h, hasard(`${f}|dos`), 7, 205)}</g><rect x="12" y="12" width="296" height="424" fill="url(#ap-grain)" opacity=".6"/></g>`;
    });
  }
  s += `<rect x="12" y="12" width="296" height="424" rx="4" fill="none" stroke="${LAITON}" stroke-width="3.4"/><rect x="20" y="20" width="280" height="408" rx="2" fill="none" stroke="${OR_DA}" stroke-width=".8" opacity=".55"/>`;
  if (neutre) {
    s += `<circle cx="160" cy="190" r="98" fill="none" stroke="#B78B55" stroke-width=".9" stroke-dasharray="2 4" opacity=".8"/><image href="${logoEraser}" x="72" y="99" width="176" height="182"/>`;
    s += `<text x="160" y="342" text-anchor="middle" style="${TITRE}font-size:38px;letter-spacing:2.5px;fill:${CREME_NUIT}">Eraser</text>`;
    s += `<path d="M96 360 H150 M170 360 H224" stroke="${OR_DA}" stroke-width=".9" opacity=".8"/><path d="M160 354 L166 360 L160 366 L154 360Z" fill="${ENCRE_NUIT}" stroke="${OR_DA}" stroke-width="1"/>`;
  } else {
    const t = echapper(titre.toUpperCase()), n = Math.max(titre.length, 1), taille = x2(Math.min(12, 250 / (n * 0.95))), espace = x2(Math.min(4.4, taille * 0.37));
    s += `<text x="160" y="84" text-anchor="middle" style="${TITRE}font-size:44px;letter-spacing:2.8px;fill:${CREME_NUIT}">Eraser</text>`;
    s += `<path d="M92 104 H150 M170 104 H228" stroke="${OR_DA}" stroke-width=".9" opacity=".8"/><path d="M160 98 L166 104 L160 110 L154 104Z" fill="${COULEUR_DIVINITE[f]}" stroke="${OR_DA}" stroke-width="1"/>`;
    s += `<text x="160" y="134" text-anchor="middle" style="${LIBELLE}font-size:${taille}px;letter-spacing:${espace}px;fill:${OR_DA}">${t}</text>`;
  }
  return s;
}
