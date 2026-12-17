// Dessins de la direction artistique « encre et parchemin » (docs/direction-artistique) : icônes des mots-clés et des
// divinités, sceaux, pièce, médaillons, gemmes, jetons de pions et de bâtiments, plateau M4, dos des cartes, logo.
// Chaque fonction reprend la construction des sources de la charte (sources/lib.js, tok.js, kw.js, m4.js). Les
// couleurs sont celles de tokens/tokens.css (src/interface/jetons-couleurs.css) ; les dégradés communs sont placés
// une seule fois dans la page par installerDessins().

import { DECKS } from '../moteur/types.ts';
import type { Deck, MotCle } from '../moteur/types.ts';

export type Famille = Deck | 'universelles' | 'neutre';

export const ENCRE = '#1e1712';
export const PARCHEMIN = '#e4d6b6';
export const PARCHEMIN_CLAIR = '#efe5cc';
export const PARCHEMIN_FONCE = '#d9c8a2';
export const SEPIA = '#7a4b22';
export const OR = '#c9a96a';
export const OR_CLAIR = '#f4dd96';
export const VERT = '#42612a';
export const ROUGE = '#7d1f28';

export interface Teinte { base: string; fonce: string; clair: string; milieu: string }

/** Trois teintes par famille (clair, base, foncé) et la teinte intermédiaire des illustrations provisoires. */
export const TEINTES: Record<Famille, Teinte> = {
  khim_tay: { base: '#4e3570', fonce: '#2a1c3e', clair: '#b9a9b4', milieu: '#3a2a52' },
  hera: { base: '#7d1f28', fonce: '#431015', clair: '#c9a196', milieu: '#5e1820' },
  filitus: { base: '#42612a', fonce: '#233517', clair: '#b2b48e', milieu: '#33491f' },
  renanda: { base: '#1f5a5e', fonce: '#0f3033', clair: '#a9b4a2', milieu: '#184548' },
  universelles: { base: '#6b4a2e', fonce: '#3a2817', clair: '#c7ae8e', milieu: '#523822' },
  // Empereurs : or des bijoux et bronze.
  neutre: { base: '#c49a3e', fonce: '#3e2208', clair: '#f4dd96', milieu: '#7a4b22' },
};

const TITRE = "font-family:'IM Fell English SC',serif;";
const TEXTE = "font-family:'EB Garamond',serif;";
const n2 = (v: number) => Number(v.toFixed(2));

let compteur = 0;
/** Identifiant unique pour un masque ou une découpe propre à un dessin. */
const idUnique = (prefixe: string) => `${prefixe}${++compteur}`;

// ---------------------------------------------------------------- dégradés communs

/** Clé d'un ensemble de familles (cadre partagé des hybrides) : « hera+filitus ». */
export const cleFamilles = (fs: readonly Famille[]) => fs.join('-');

/** Dégradé à arrêts nets : une bande par famille. */
function bandes(fs: readonly Famille[], cle: keyof Teinte): string {
  const n = fs.length;
  return fs.map((f, i) => `<stop offset="${n2(i / n)}" stop-color="${TEINTES[f][cle]}"/><stop offset="${n2((i + 1) / n)}" stop-color="${TEINTES[f][cle]}"/>`).join('');
}

function combinaisons(): Famille[][] {
  const liste: Famille[][] = [['universelles']];
  for (let masque = 1; masque < 1 << DECKS.length; masque++) liste.push(DECKS.filter((_, i) => masque & (1 << i)));
  return liste;
}

function defsCommuns(): string {
  let s = `
<radialGradient id="e-vig" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#5a3c14" stop-opacity="0"/><stop offset="1" stop-color="#5a3c14" stop-opacity=".38"/></radialGradient>
<radialGradient id="e-vig-dos" cx=".5" cy=".5" r=".72"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
<radialGradient id="e-piece" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ecd08a"/><stop offset=".6" stop-color="#b08a3a"/><stop offset="1" stop-color="#6e4f18"/></radialGradient>
<linearGradient id="e-acier" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8f897d"/><stop offset=".45" stop-color="#ece7da"/><stop offset="1" stop-color="#7a7468"/></linearGradient>
<linearGradient id="e-fer" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a766e"/><stop offset="1" stop-color="#2a2622"/></linearGradient>
<linearGradient id="e-rouge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b84650"/><stop offset="1" stop-color="#4a0e14"/></linearGradient>
<linearGradient id="e-etain" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b4aea4"/><stop offset=".5" stop-color="#7f786e"/><stop offset="1" stop-color="#4f4a43"/></linearGradient>
<linearGradient id="e-argent" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2f4f5"/><stop offset=".5" stop-color="#b9c1c7"/><stop offset="1" stop-color="#6f7a82"/></linearGradient>
<linearGradient id="e-or" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4dd96"/><stop offset=".5" stop-color="#c49a3e"/><stop offset="1" stop-color="#6e4f18"/></linearGradient>
<linearGradient id="e-bronze" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c08a52"/><stop offset=".55" stop-color="#7a4b22"/><stop offset="1" stop-color="#3e2208"/></linearGradient>
<radialGradient id="e-halo"><stop offset="0" stop-color="#f4dd96" stop-opacity=".75"/><stop offset=".6" stop-color="#f4dd96" stop-opacity=".25"/><stop offset="1" stop-color="#f4dd96" stop-opacity="0"/></radialGradient>
<radialGradient id="e-ivoire" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#fffaf0"/><stop offset=".55" stop-color="#e8dbbb"/><stop offset="1" stop-color="#a8935f"/></radialGradient>
<radialGradient id="e-ebene" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#7a6556"/><stop offset=".55" stop-color="#33281f"/><stop offset="1" stop-color="#0c0807"/></radialGradient>
<radialGradient id="e-reflet" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
<linearGradient id="e-reflet-carre" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></linearGradient>
<linearGradient id="e-ivoire-carre" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset=".6" stop-color="#e8dbbb"/><stop offset="1" stop-color="#b9a370"/></linearGradient>
<linearGradient id="e-ebene-carre" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6a5648"/><stop offset=".6" stop-color="#33281f"/><stop offset="1" stop-color="#0c0807"/></linearGradient>
<filter id="e-rugueux" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.2"/></filter>
<linearGradient id="e-cadre-neutre" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4dd96"/><stop offset=".5" stop-color="#c49a3e"/><stop offset="1" stop-color="#6e4f18"/></linearGradient>
<linearGradient id="e-cartouche-neutre" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a4b22"/><stop offset="1" stop-color="#3e2208"/></linearGradient>
<linearGradient id="e-illus-neutre" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a4b22"/><stop offset="1" stop-color="#3e2208"/></linearGradient>`;
  for (const fs of combinaisons()) {
    const k = cleFamilles(fs);
    s += `<linearGradient id="e-cadre-${k}" x1="0" y1="0" x2="1" y2="1">${bandes(fs, 'base')}</linearGradient>`;
    s += `<linearGradient id="e-cartouche-${k}" x1="0" y1="0" x2="1" y2="0">${bandes(fs, 'base')}</linearGradient>`;
    s += `<linearGradient id="e-illus-${k}" x1="0" y1="0" x2="1" y2="1">${fs.length > 1 ? bandes(fs, 'fonce') : `<stop offset="0" stop-color="${TEINTES[fs[0]!].milieu}"/><stop offset="1" stop-color="${TEINTES[fs[0]!].fonce}"/>`}</linearGradient>`;
  }
  for (const f of Object.keys(TEINTES) as Famille[]) {
    const l = TEINTES[f].clair;
    s += `<pattern id="e-hachures-${f}" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="4" stroke="${l}" stroke-width=".55" stroke-opacity=".16"/></pattern>`;
    s += `<pattern id="e-pierres-${f}" width="24" height="12" patternUnits="userSpaceOnUse"><rect width="24" height="12" fill="none" stroke="${l}" stroke-opacity=".14" stroke-width=".8"/><line x1="12" y1="0" x2="12" y2="6" stroke="${l}" stroke-opacity=".14"/></pattern>`;
  }
  return s;
}

/** Place dans la page, une seule fois, les dégradés et motifs que tous les dessins partagent, et le grain du parchemin. */
export function installerDessins(): void {
  if (typeof document === 'undefined' || document.getElementById('dessins-eraser')) return;
  const hote = document.createElement('div');
  hote.id = 'dessins-eraser';
  hote.setAttribute('aria-hidden', 'true');
  hote.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  hote.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0"><defs>${defsCommuns()}</defs></svg>`;
  document.body.prepend(hote);
  const racine = document.documentElement.style;
  racine.setProperty('--grain-parchemin', grain(200, [82, 56, 26], 0.3, 11));
  racine.setProperty('--grain-sombre', grain(160, [255, 242, 217], 0.07, 23));
}

/** Grain du papier : une tuile de bruit fabriquée une fois (un filtre par carte coûterait cher à chaque rendu). */
function grain(taille: number, [r, v, b]: [number, number, number], force: number, graine: number): string {
  const toile = document.createElement('canvas');
  toile.width = toile.height = taille;
  const ctx = toile.getContext('2d');
  if (!ctx) return 'none';
  const image = ctx.createImageData(taille, taille);
  let etat = graine;
  const hasard = () => { etat = (etat * 16807) % 2147483647; return (etat - 1) / 2147483646; };
  for (let i = 0; i < taille * taille; i++) {
    image.data[i * 4] = r; image.data[i * 4 + 1] = v; image.data[i * 4 + 2] = b;
    image.data[i * 4 + 3] = Math.round(255 * force * hasard() * hasard() * 2);
  }
  ctx.putImageData(image, 0, 0);
  return `url(${toile.toDataURL('image/png')})`;
}

/** Un dessin autonome : `<svg viewBox>` qui prend la taille de son conteneur. */
export function svg(vue: string, contenu: string, classe = '', attributs = ''): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vue}"${classe ? ` class="${classe}"` : ''}${attributs ? ` ${attributs}` : ''} aria-hidden="true" focusable="false">${contenu}</svg>`;
}

/** Image de fond CSS à partir d'un dessin autonome (plateau). */
export const imageDeFond = (dessin: string) => `url("data:image/svg+xml,${encodeURIComponent(dessin)}")`;

// ---------------------------------------------------------------- icônes des mots-clés (grille 100 × 100)

type Trace = (c: string, fond: string) => string;

const epeeCroisee = (c: string, a: number) => `<g transform="translate(50 54) rotate(${a})"><path d="M-6.5 12 L-6.5 -34 L0 -46 L6.5 -34 L6.5 12Z" fill="${c}"/><path d="M-18 11 H18 V19 H-18Z" fill="${c}"/><rect x="-4" y="19" width="8" height="13" fill="${c}"/><circle cx="0" cy="36" r="6" fill="${c}"/></g>`;

const TRACES_MOTS_CLES: Record<MotCle, Trace> = {
  Rapide: (c) => `<path d="M14 22 L46 50 L14 78 L14 62 L28 50 L14 38Z M44 22 L76 50 L44 78 L44 62 L58 50 L44 38Z" fill="${c}"/><path d="M74 22 L90 50 L74 78 L74 66 L82 50 L74 34Z" fill="${c}" opacity=".55"/>`,
  Riposte: (c) => `<path d="M30 78 L70 38 L80 30 L72 42 L36 84Z" fill="${c}"/><path d="M24 72 L42 90" stroke="${c}" stroke-width="7" stroke-linecap="round"/><path d="M30 84 L18 96" stroke="${c}" stroke-width="7" stroke-linecap="round"/><path d="M86 52 C92 30 78 12 56 12 C42 12 30 20 26 32" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/><path d="M12 28 L36 24 L28 46Z" fill="${c}"/>`,
  Bouclier: (c, bg) => `<path d="M50 8 L86 20 V44 C86 68 70 84 50 94 C30 84 14 68 14 44 V20Z" fill="${c}"/><path d="M50 18 L76 27 V44 C76 62 65 75 50 83Z" fill="${bg}" opacity=".35"/>`,
  Camouflage: (c) => `<path d="M10 48 C28 72 72 72 90 48" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"/><path d="M22 62 L14 74 M38 69 L34 83 M62 69 L66 83 M78 62 L86 74" stroke="${c}" stroke-width="6" stroke-linecap="round"/><path d="M14 30 L86 30" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity=".5" stroke-dasharray="8 7"/>`,
  Vol: (c, bg) => `<path d="M10 70 C20 40 44 22 90 14 C80 24 74 30 70 34 C78 34 84 34 88 36 C80 42 72 46 64 48 C70 50 76 52 80 54 C70 60 58 62 48 62 C40 70 28 76 10 70Z" fill="${c}"/><path d="M24 64 C38 54 52 46 76 26" stroke="${bg}" stroke-width="2" fill="none" opacity=".5"/>`,
  Explosif: (c, bg) => `<circle cx="44" cy="58" r="30" fill="${c}"/><rect x="50" y="22" width="16" height="12" rx="2" transform="rotate(35 58 28)" fill="${c}"/><path d="M64 22 C68 14 74 12 80 14" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/><path d="M84 4 L86 12 L94 12 L88 17 L91 25 L84 20 L77 25 L80 17 L74 12 L82 12Z" fill="${c}"/><ellipse cx="34" cy="48" rx="8" ry="5" fill="${bg}" opacity=".4" transform="rotate(-35 34 48)"/>`,
  'Double attaque': (c) => epeeCroisee(c, -35) + epeeCroisee(c, 35),
  Voyance: (c, bg) => `<path d="M6 50 C24 22 76 22 94 50 C76 78 24 78 6 50Z" fill="${c}"/><circle cx="50" cy="50" r="17" fill="${bg}"/><circle cx="50" cy="50" r="10" fill="${c}"/><circle cx="45" cy="45" r="3.5" fill="${bg}"/>`,
  'Rayon X': (c, bg) => `<path d="M6 50 C18 32 38 26 50 26 C62 26 82 32 94 50 C82 68 62 74 50 74 C38 74 18 68 6 50Z" fill="${c}"/><circle cx="50" cy="50" r="13" fill="${bg}"/><circle cx="50" cy="50" r="6" fill="${c}"/><path d="M50 4 V18 M50 82 V96 M18 12 L26 24 M82 12 L74 24 M18 88 L26 76 M82 88 L74 76" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`,
  Ancré: (c) => `<circle cx="50" cy="16" r="8" fill="none" stroke="${c}" stroke-width="6"/><rect x="46" y="24" width="8" height="58" fill="${c}"/><rect x="30" y="34" width="40" height="7" rx="2" fill="${c}"/><path d="M14 58 L24 52 L26 62 C28 76 38 84 50 84 C62 84 72 76 74 62 L76 52 L86 58 L82 64 C78 82 66 94 50 94 C34 94 22 82 18 64Z" fill="${c}"/>`,
  Blindé: (c, bg) => `<path d="M18 12 H82 L90 24 V76 L82 88 H18 L10 76 V24Z" fill="${c}"/><path d="M22 44 H78 M22 58 H78" stroke="${bg}" stroke-width="3" opacity=".55"/>`
    + [[22, 22], [78, 22], [22, 78], [78, 78], [50, 22], [50, 78]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="${bg}" opacity=".75"/>`).join(''),
  Magnétique: (c, bg) => `<path d="M20 12 H40 V52 C40 58 44 62 50 62 C56 62 60 58 60 52 V12 H80 V52 C80 70 66 84 50 84 C34 84 20 70 20 52Z" fill="${c}"/><rect x="20" y="12" width="20" height="12" fill="${bg}" opacity=".55"/><rect x="60" y="12" width="20" height="12" fill="${bg}" opacity=".55"/><path d="M8 92 L16 84 M92 92 L84 84 M50 98 V90" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`,
  // Enragé (14/12/2026) : une tête cornue au regard furieux, crocs serrés.
  Enragé: (c, bg) => `<path d="M26 40 C14 32 10 18 14 6 C22 18 30 24 40 28Z M74 40 C86 32 90 18 86 6 C78 18 70 24 60 28Z" fill="${c}"/><path d="M50 24 C70 24 82 38 82 56 C82 76 68 92 50 92 C32 92 18 76 18 56 C18 38 30 24 50 24Z" fill="${c}"/><path d="M28 46 L44 54 L30 58Z M72 46 L56 54 L70 58Z" fill="${bg}"/><path d="M34 70 H66 L62 80 L56 72 L50 82 L44 72 L38 80Z" fill="${bg}" opacity=".85"/>`,
  // Hâte (16/12/2026) : une botte ailée.
  Hâte: (c, bg) => `<path d="M36 12 H58 V54 L80 62 C90 65 94 72 92 84 H32 V74 L36 70Z" fill="${c}"/><path d="M36 76 H90" stroke="${bg}" stroke-width="3" opacity=".55"/><path d="M36 26 C24 22 14 14 8 4 C20 8 28 10 36 12Z M36 40 C22 38 12 32 6 24 C18 26 28 28 36 28Z M36 54 C24 54 16 48 10 42 C20 44 28 44 36 42Z" fill="${c}"/>`,
};

export const MOTS_CLES = Object.keys(TRACES_MOTS_CLES) as MotCle[];

/** Encre et fond d'une icône selon son support : encre sur l'ivoire, parchemin sur l'ébène. */
const ENCRES = { ivoire: ['#2a2018', '#efe5cc'], ebene: ['#e4d6b6', '#33281f'] } as const;
export type Camp = keyof typeof ENCRES;

const traceMotCle = (k: MotCle, x: number, y: number, t: number, c: string, bg: string) =>
  `<g transform="translate(${n2(x - t / 2)} ${n2(y - t / 2)}) scale(${t / 100})">${TRACES_MOTS_CLES[k](c, bg)}</g>`;

/** Icône d'un mot-clé, seule (dans un texte, une liste, une légende). */
export function iconeMotCle(k: MotCle, support: Camp = 'ivoire', classe = 'icone-mot-cle'): string {
  const [c, bg] = ENCRES[support];
  return TRACES_MOTS_CLES[k] ? svg('0 0 100 100', TRACES_MOTS_CLES[k](c, bg), classe) : '';
}

/** Icônes au centre d'un jeton : 1 en grand, 2 côte à côte, 3 en triangle, 4 en carré ; au-delà, 3 et « +n ». */
function centreMotsCles(liste: readonly MotCle[], camp: Camp, cx = 50): string {
  const [c, bg] = ENCRES[camp];
  const l = liste.filter((k) => TRACES_MOTS_CLES[k]);
  const d = cx - 50;
  if (!l.length) return '';
  if (l.length === 1) return traceMotCle(l[0]!, cx, 50, 38, c, bg);
  if (l.length === 2) return traceMotCle(l[0]!, 38 + d, 50, 25, c, bg) + traceMotCle(l[1]!, 62 + d, 50, 25, c, bg);
  if (l.length === 3) return traceMotCle(l[0]!, cx, 37, 22, c, bg) + traceMotCle(l[1]!, 38 + d, 60, 22, c, bg) + traceMotCle(l[2]!, 62 + d, 60, 22, c, bg);
  const places = [[39, 39], [61, 39], [39, 61], [61, 61]] as const;
  let s = places.slice(0, l.length > 4 ? 3 : 4).map(([x, y], i) => traceMotCle(l[i]!, x + d, y, 19, c, bg)).join('');
  if (l.length > 4) s += `<text x="${61 + d}" y="66" text-anchor="middle" style="${TEXTE}font-weight:700;font-size:15px;fill:${c}">+${l.length - 3}</text>`;
  return s;
}

// ---------------------------------------------------------------- icônes des divinités (grille 100 × 100)

const doigt = (x: number, y: number, l: number, w: number, a: number) =>
  `<path transform="translate(${x} ${y}) rotate(${a})" d="M${-w / 2} 4 C${-w / 2} ${-l * 0.5} ${-w * 0.46} ${-l * 0.85} ${-w * 0.32} ${-l + w * 0.3} C${-w * 0.22} ${-l - w * 0.12} ${w * 0.22} ${-l - w * 0.12} ${w * 0.32} ${-l + w * 0.3} C${w * 0.46} ${-l * 0.85} ${w / 2} ${-l * 0.5} ${w / 2} 4Z"/>`;
const pli = (x: number, y: number, l: number, a: number, t: number, c: string) =>
  `<line transform="translate(${x} ${y}) rotate(${a})" x1="-6" y1="${-l * t}" x2="6" y2="${-l * t}" stroke="${c}" stroke-width="1.4"/>`;
const DOIGTS: [number, number, number, number, number][] = [[66.5, 53, 23, 7.8, 26], [59, 48.5, 31, 8.6, 10], [50.5, 47.5, 35, 9, -1], [42, 48.5, 31, 8.8, -13], [34.5, 66, 22, 10, -62]];
const main = (c: string, bg: string) => `<g fill="${c}"><path d="M31 61 C30 52 34 47 41 46.5 H60 C67 47 71 51 71 58 L69.5 74 C67.5 82.5 60 87.5 50 87.5 C40 87.5 33 83.5 32 75Z"/>`
  + DOIGTS.map((f) => doigt(...f)).join('') + '</g>' + DOIGTS.map((f) => pli(f[0], f[1], f[2], f[4], 0.38, bg) + pli(f[0], f[1], f[2], f[4], 0.02, bg)).join('');
const coulure = (x: number, y: number, l: number, w: number, c: string) =>
  `<path d="M${x - w / 2} ${y} C${x - w / 2} ${y + l * 0.5} ${x - w * 0.35} ${y + l * 0.8} ${x - w * 0.35} ${y + l} a${w * 0.35} ${w * 0.35} 0 0 0 ${w * 0.7} 0 C${x + w * 0.35} ${y + l * 0.8} ${x + w / 2} ${y + l * 0.5} ${x + w / 2} ${y}Z" fill="${c}"/><ellipse cx="${x}" cy="${y + l + w * 0.15}" rx="${w * 0.55}" ry="${w * 0.65}" fill="${c}"/>`;
const eclaboussures = (c: string) => [[18, 30, 2], [84, 20, 1.6], [82, 62, 2.4], [14, 72, 1.3], [88, 44, 1.1], [24, 18, 1], [76, 86, 1.4]]
  .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');
const crane = (c: string, bg: string) => `<path d="M50 6 L77 15 L88 38 L83 60 L73 67 L71 83 L59 92 H41 L29 83 L27 67 L17 60 L12 38 L23 15Z" fill="${c}"/><path d="M27 40 L44 37 L45 52 L33 56 L26 49Z" fill="${bg}"/><path d="M73 40 L56 37 L55 52 L67 56 L74 49Z" fill="${bg}"/><path d="M50 57 L55 67 L50 70 L45 67Z" fill="${bg}"/><path d="M36 75 H64" stroke="${bg}" stroke-width="1.6"/><path d="M41 75 V88 M47 75 V91 M53 75 V91 M59 75 V88" stroke="${bg}" stroke-width="1.8"/><path d="M50 6 L47 15 L52 20 L48 29 M77 15 L70 22 L72 28" stroke="${bg}" stroke-width="1.3" fill="none"/><path d="M23 15 L30 20" stroke="${bg}" stroke-width="1.3"/>`;
const ronds = (l: number[][], c: string) => l.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');
const chene = (c: string, bg: string) => ronds([[50, 28, 19], [32, 34, 14], [68, 34, 14], [38, 20, 12], [62, 20, 12], [24, 47, 11], [76, 47, 11], [50, 44, 16], [36, 50, 11], [64, 50, 11]], c)
  + `<path d="M44 52 C45 63 44 72 40 81 C36 86 30 88 24 90 H76 C70 88 64 86 60 81 C56 72 55 63 56 52Z" fill="${c}"/><path d="M50 60 V36 M50 48 L37 36 M50 44 L63 32 M44 54 L30 46 M56 54 L70 46" stroke="${bg}" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M14 92 H86" stroke="${c}" stroke-width="3"/><path d="M40 84 C34 88 26 90 18 92 M60 84 C66 88 74 90 82 92" stroke="${c}" stroke-width="2.5" fill="none"/>`;
function roue(c: string, bg: string): string {
  let s = '';
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, cs = Math.cos(a), sn = Math.sin(a);
    s += `<line x1="${n2(50 + 10 * cs)}" y1="${n2(50 + 10 * sn)}" x2="${n2(50 + 38 * cs)}" y2="${n2(50 + 38 * sn)}" stroke="${c}" stroke-width="3.6"/><g transform="translate(${n2(50 + 43 * cs)} ${n2(50 + 43 * sn)}) rotate(${i * 45 + 90})"><path d="M0 -7 C3 -5 3.2 -2 2 0 C3.2 2 3 5 0 7 C-3 5 -3.2 2 -2 0 C-3.2 -2 -3 -5 0 -7Z" fill="${c}"/></g>`;
  }
  const pts: string[] = [];
  for (let i = 0; i < 24; i++) {
    const a = (i * 2 * Math.PI) / 24;
    for (const [f, r] of [[0, 30], [0.15, 30], [0.25, 35], [0.55, 35], [0.65, 30]] as const) {
      const b = a + (f * 2 * Math.PI) / 24;
      pts.push(`${(50 + r * Math.cos(b)).toFixed(1)} ${(50 + r * Math.sin(b)).toFixed(1)}`);
    }
  }
  return `${s}<path fill-rule="evenodd" fill="${c}" d="M${pts.join(' L')}Z M25 50 a25 25 0 1 0 50 0 a25 25 0 1 0 -50 0Z"/><circle cx="50" cy="50" r="11" fill="${c}"/><circle cx="50" cy="50" r="5" fill="none" stroke="${bg}" stroke-width="1.4"/><circle cx="50" cy="50" r="1.6" fill="${bg}"/>`;
}

/** Crâne (Khim Tay), main qui coule (Héra), chêne (Filitus), roue de gouvernail (Renanda). */
const TRACES_DIVINITES: Record<Deck, Trace> = {
  khim_tay: crane,
  hera: (c, bg) => `<g filter="url(#e-rugueux)">${main(c, bg)}${coulure(43, 84, 9, 4, c)}${coulure(53, 86, 13, 4.6, c)}${coulure(62, 80, 7, 3.4, c)}</g>${eclaboussures(c)}`,
  filitus: chene,
  renanda: roue,
};

/** Icône d'une divinité, seule. Sans couleur donnée : la teinte de base du deck, pour un fond de parchemin. */
export function iconeDivinite(d: Deck, couleur?: string, fond: string = PARCHEMIN, classe = 'icone-divinite'): string {
  return svg('0 0 100 100', TRACES_DIVINITES[d](couleur ?? TEINTES[d].base, fond), classe);
}

// ---------------------------------------------------------------- éléments de carte

const chiffre = (x: number, y: number, n: string | number, taille: number, couleur: string = PARCHEMIN_CLAIR) =>
  `<text x="${x}" y="${n2(y + taille * 0.36)}" text-anchor="middle" style="${TEXTE}font-weight:700;font-size:${n2(String(n).length > 2 ? taille * 0.78 : taille)}px;fill:${couleur};font-feature-settings:'lnum'">${n}</text>`;

/** Sceau de cire à la couleur d'une divinité, avec le nombre de faveurs. */
export function sceau(cx: number, cy: number, r: number, d: Deck, n: string | number): string {
  const p = TEINTES[d];
  return `<path d="M${cx} ${cy - r} C${n2(cx + r * 0.6)} ${n2(cy - r * 1.02)} ${n2(cx + r * 1.05)} ${n2(cy - r * 0.5)} ${cx + r} ${n2(cy + r * 0.05)} C${n2(cx + r * 1.02)} ${n2(cy + r * 0.6)} ${n2(cx + r * 0.5)} ${n2(cy + r * 1.02)} ${n2(cx - r * 0.05)} ${cy + r} C${n2(cx - r * 0.62)} ${n2(cy + r * 1.02)} ${n2(cx - r * 1.02)} ${n2(cy + r * 0.55)} ${cx - r} ${cy} C${n2(cx - r * 1.03)} ${n2(cy - r * 0.55)} ${n2(cx - r * 0.55)} ${n2(cy - r * 0.98)} ${cx} ${cy - r}Z" fill="${p.base}" stroke="${ENCRE}"/><circle cx="${cx}" cy="${cy}" r="${n2(r * 0.68)}" fill="none" stroke="${p.clair}" stroke-opacity=".6" stroke-width=".7"/>${chiffre(cx, cy, n, r * 1.05)}`;
}

/** Pièce d'Or (PO) à bord crénelé, avec son nombre. */
export function piece(cx: number, cy: number, r: number, n: string | number): string {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#e-piece)" stroke="#5a3e12"/><circle cx="${cx}" cy="${cy}" r="${n2(r * 0.78)}" fill="none" stroke="#f3dc9a" stroke-opacity=".7" stroke-width=".8" stroke-dasharray="1.2 1.4"/>${chiffre(cx, cy, n, r * 1.05, '#3a2508')}`;
}

const GEMMES: Record<string, string> = {
  Commun: `<circle cx="20" cy="20" r="11" fill="url(#e-etain)" stroke="${ENCRE}" stroke-width="1.4"/><ellipse cx="16.5" cy="15.5" rx="4" ry="2.6" fill="#fff" opacity=".35"/>`,
  Rare: `<path d="M20 5 L33 20 L20 35 L7 20Z" fill="url(#e-argent)" stroke="${ENCRE}" stroke-width="1.4"/><path d="M20 5 L20 35 M7 20 L33 20" stroke="${ENCRE}" stroke-opacity=".35" stroke-width=".8"/><path d="M20 5 L26 20 L20 35 L14 20Z" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".8"/>`,
  Épique: `<path d="M20 2 L24.5 15.5 L38 20 L24.5 24.5 L20 38 L15.5 24.5 L2 20 L15.5 15.5Z" fill="url(#e-or)" stroke="${ENCRE}" stroke-width="1.4"/><path d="M20 2 L20 38 M2 20 L38 20" stroke="${ENCRE}" stroke-opacity=".3" stroke-width=".8"/><circle cx="20" cy="20" r="3" fill="#fff4cc" stroke="${ENCRE}" stroke-width=".8"/>`,
};

/** Gemme de rareté dans une carte : étain rond (Commun), losange d'argent (Rare), étoile d'or (Épique). */
/**
 * Liseré de rareté d'une carte, dans l'épaisseur de son cadre (demande de Julian du 12/12/2026 : lire la rareté d'un
 * coup d'œil) : rien pour une carte commune, un filet d'argent pour une rare, un double filet d'or et quatre étoiles
 * aux coins pour une épique. Les métaux sont ceux des gemmes de rareté (charte, section 6).
 */
export function lisereRarete(rarete: string): string {
  if (rarete === 'Rare') {
    return `<g class="lisere rare"><rect x="5" y="5" width="310" height="438" rx="10.5" fill="none" stroke="${ENCRE}" stroke-opacity=".55" stroke-width="4.8"/>`
      + `<rect x="5" y="5" width="310" height="438" rx="10.5" fill="none" stroke="url(#e-argent)" stroke-width="3.2"/></g>`;
  }
  if (rarete === 'Épique') {
    const etoile = (x: number, y: number) => `<path transform="translate(${x} ${y})" d="M0 -8.5 L2.3 -2.3 L8.5 0 L2.3 2.3 L0 8.5 L-2.3 2.3 L-8.5 0 L-2.3 -2.3Z" fill="url(#e-or)" stroke="${ENCRE}" stroke-width=".9" stroke-linejoin="round"/>`;
    return `<g class="lisere epique"><rect x="5" y="5" width="310" height="438" rx="10.5" fill="none" stroke="${ENCRE}" stroke-opacity=".6" stroke-width="8"/>`
      + `<rect x="3.1" y="3.1" width="313.8" height="441.8" rx="12.4" fill="none" stroke="url(#e-or)" stroke-width="2.6"/>`
      + `<rect x="7.4" y="7.4" width="305.2" height="433.2" rx="8.2" fill="none" stroke="url(#e-or)" stroke-width="1.8"/>`
      + etoile(9.5, 9.5) + etoile(310.5, 9.5) + etoile(9.5, 438.5) + etoile(310.5, 438.5) + '</g>';
  }
  return '';
}

export const gemme = (x: number, y: number, rarete: string) => (GEMMES[rarete] ? `<g transform="translate(${x - 8} ${y - 8}) scale(.4)">${GEMMES[rarete]}</g>` : '');

/** Gemme de rareté seule (filtres, légendes). */
export const iconeRarete = (rarete: string, classe = 'icone-rarete') => (GEMMES[rarete] ? svg('0 0 40 40', GEMMES[rarete]!, classe) : '');

const epee = (cx: number, cy: number, angle: number, k: number) =>
  `<g transform="translate(${cx} ${cy}) rotate(${angle}) scale(${k})" stroke="${ENCRE}" stroke-width="${n2(0.9 / k)}"><path d="M-4 12 L-4 -40 L0 -50 L4 -40 L4 12Z" fill="url(#e-acier)"/><line x1="0" y1="-42" x2="0" y2="8" stroke="#6e685c" stroke-width="${n2(0.7 / k)}"/><path d="M-15 12 Q-17 14 -15 17 L15 17 Q17 14 15 12Z" fill="${SEPIA}"/><circle cx="-16" cy="14.5" r="2.4" fill="${SEPIA}"/><circle cx="16" cy="14.5" r="2.4" fill="${SEPIA}"/><rect x="-2.6" y="17" width="5.2" height="14" rx="1.2" fill="#3a2212"/><circle cx="0" cy="34" r="4" fill="${SEPIA}"/></g>`;

function medaille(cx: number, cy: number, r: number, fond: string, rivets: string, n: string | number, couleur?: string): string {
  let s = `<circle cx="${cx}" cy="${cy}" r="${n2(r * 1.1)}" fill="${ENCRE}"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="${fond}" stroke="${PARCHEMIN}" stroke-width="${n2(r * 0.1)}"/><circle cx="${cx}" cy="${cy}" r="${n2(r * 0.77)}" fill="none" stroke="#f0d2a4" stroke-opacity=".35" stroke-width="${n2(r * 0.036)}"/>`;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    s += `<circle cx="${(cx + Math.cos(a) * r * 0.89).toFixed(2)}" cy="${(cy + Math.sin(a) * r * 0.89).toFixed(2)}" r="${n2(r * 0.056)}" fill="${rivets}"/>`;
  }
  return s + chiffre(cx, cy, n, r * 1.18, couleur);
}

/** Médaillon d'attaque : fer, deux épées croisées derrière (sur les cartes), rivets. */
export function medaillonAttaque(cx: number, cy: number, r: number, n: string | number, epees = true, couleur?: string): string {
  return (epees ? epee(cx, cy, -38, r / 31.5) + epee(cx, cy, 38, r / 31.5) : '') + medaille(cx, cy, r, 'url(#e-fer)', '#d9c8a2', n, couleur);
}

/** Médaillon des points de vie : rouge sang. */
export const medaillonVie = (cx: number, cy: number, r: number, n: string | number, couleur?: string) => medaille(cx, cy, r, 'url(#e-rouge)', '#e8b4a8', n, couleur);

/** Ornement d'angle des filets d'une carte. */
export function ornement(x: number, y: number, sx: number, sy: number, couleur: string, epaisseur = 0.9): string {
  return `<g transform="translate(${x} ${y}) scale(${sx} ${sy})" fill="none" stroke="${couleur}" stroke-width="${epaisseur}"><path d="M0 14 L0 0 L14 0"/><path d="M3 10 Q3 3 10 3"/><path d="M0 0 L5 5"/><circle cx="6.5" cy="6.5" r="1.3" fill="${couleur}"/></g>`;
}

const TRACES_PASTILLES = {
  passif: (c: string) => `<path d="M50 22 A28 28 0 1 1 26 36" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round"/><path d="M12 30 L34 24 L32 46Z" fill="${c}"/>`,
  actif: (c: string) => `<path d="M58 6 L24 56 H46 L38 94 L76 40 H54 L64 6Z" fill="${c}"/>`,
};

/**
 * Pastille en tête d'une ligne de texte : Passif (parchemin, flèche en boucle) ou Actif (bronze, éclair).
 * Un actif disponible porte un halo doré ; utilisé, il est gris.
 */
export function pastille(genre: 'passif' | 'actif', etat: 'neutre' | 'disponible' | 'utilise' = 'neutre'): string {
  const icone = (c: string) => `<g transform="translate(19 19) scale(.62)">${TRACES_PASTILLES[genre](c)}</g>`;
  if (genre === 'passif') return svg('0 0 100 100', `<circle cx="50" cy="50" r="46" fill="${PARCHEMIN_CLAIR}" stroke="${SEPIA}" stroke-width="7"/>${icone(SEPIA)}`, 'pastille pastille-passif');
  const halo = etat === 'disponible' ? '<circle class="halo" cx="50" cy="50" r="85" fill="url(#e-halo)"/>' : '';
  return svg('0 0 100 100', `${halo}<circle cx="50" cy="50" r="47" fill="${etat === 'utilise' ? '#8a7f70' : 'url(#e-bronze)'}" stroke="${ENCRE}" stroke-width="5"/>${icone(etat === 'utilise' ? '#cfc5b2' : PARCHEMIN_CLAIR)}`, `pastille pastille-actif etat-${etat}`);
}

/** Silhouette de pion au centre des grilles de déplacement et de portée. */
function silhouette(cx: number, cy: number, s: number, couleur: string): string {
  return `<g fill="${couleur}"><circle cx="${cx}" cy="${n2(cy - s * 0.28)}" r="${n2(s * 0.15)}"/><path d="M${n2(cx - s * 0.12)} ${n2(cy - s * 0.12)} h${n2(s * 0.24)} l${n2(s * 0.06)} ${n2(s * 0.06)} h${n2(-s * 0.36)}z"/><path d="M${n2(cx - s * 0.08)} ${n2(cy - s * 0.06)} C${n2(cx - s * 0.09)} ${n2(cy + s * 0.12)} ${n2(cx - s * 0.2)} ${n2(cy + s * 0.22)} ${n2(cx - s * 0.24)} ${n2(cy + s * 0.28)} h${n2(s * 0.48)} C${n2(cx + s * 0.2)} ${n2(cy + s * 0.22)} ${n2(cx + s * 0.09)} ${n2(cy + s * 0.12)} ${n2(cx + s * 0.08)} ${n2(cy - s * 0.06)}z"/><rect x="${n2(cx - s * 0.3)}" y="${n2(cy + s * 0.28)}" width="${n2(s * 0.6)}" height="${n2(s * 0.08)}"/></g>`;
}

/**
 * Grille 7 × 7 d'une carte de pion : cases marquées dans la couleur donnée, pion au centre sur une case d'encre,
 * flèches au bord pour les directions qui continuent au-delà de la grille.
 */
export function grille(x: number, y: number, c: number, marquee: (dx: number, dy: number) => boolean, couleur: string, fleches: readonly (readonly [number, number])[] = []): string {
  let s = '';
  for (let j = 0; j < 7; j++) {
    for (let i = 0; i < 7; i++) {
      const dx = i - 3, dy = 3 - j, X = x + i * c, Y = y + j * c, on = marquee(dx, dy);
      if (!dx && !dy) s += `<rect x="${X + 0.5}" y="${Y + 0.5}" width="${c - 1}" height="${c - 1}" fill="${ENCRE}"/>${silhouette(X + c / 2, Y + c / 2, c, PARCHEMIN_CLAIR)}`;
      else s += `<rect x="${X + 0.5}" y="${Y + 0.5}" width="${c - 1}" height="${c - 1}" fill="${on ? couleur : '#e8dcbf'}" stroke="${on ? ENCRE : '#c2ae84'}" stroke-width="${on ? 0.6 : 0.5}"/>`;
    }
  }
  for (const [dx, dy] of fleches) {
    const k = dx && dy ? 3.95 : 4.15, cx = x + 3.5 * c + dx * k * c, cy = y + 3.5 * c - dy * k * c, a = (Math.atan2(-dy, dx) * 180) / Math.PI;
    s += `<path transform="translate(${n2(cx)} ${n2(cy)}) rotate(${n2(a)})" d="M-3 -4 L3 0 L-3 4Z" fill="${couleur}"/>`;
  }
  return `<rect x="${x - 2}" y="${y - 2}" width="${7 * c + 4}" height="${7 * c + 4}" fill="none" stroke="${ENCRE}" stroke-width=".8"/>${s}`;
}

// ---------------------------------------------------------------- logo

/** Le mot ERASER, dont une lettre est à demi effacée. `x`, `y` : centre et ligne de base ; `taille` en unités du dessin. */
export function logo(x: number, y: number, taille: number, couleur: string, sousTitre = false): string {
  const k = taille / 48, id = idUnique('e-logo');
  return `<defs><mask id="${id}" maskUnits="userSpaceOnUse" x="${x - 400}" y="${y - 120}" width="800" height="200"><rect x="${x - 400}" y="${y - 120}" width="800" height="200" fill="#fff"/><g transform="translate(${x} ${y}) scale(${n2(k)}) translate(-160 -88)"><path d="M114 72 Q125 63 138 68 Q147 74 143 84 Q130 92 118 86 Q109 80 114 72Z" fill="#555"/><path d="M120 76 Q128 72 135 75 Q138 79 134 82 Q127 84 121 81Z" fill="#111"/></g></mask></defs>`
    + `<text x="${x}" y="${y}" text-anchor="middle" mask="url(#${id})" style="${TITRE}font-size:${taille}px;letter-spacing:${n2(5 * k)}px;fill:${couleur}">ERASER</text>`
    + (sousTitre ? `<g transform="translate(${x} ${y}) scale(${n2(k)}) translate(-160 -88)"><path d="M120 102 q3 -3 6 0 q-3 3 -6 0Z M133 106 q2 -2 5 0 q-2 3 -5 0Z M145 101 q2 -2 4 0 q-2 2 -4 0Z" fill="#b9a57c"/><line x1="80" y1="112" x2="240" y2="112" stroke="${couleur === PARCHEMIN || couleur === PARCHEMIN_CLAIR ? OR : SEPIA}" stroke-width=".8"/><text x="160" y="130" text-anchor="middle" style="${TEXTE}font-style:italic;font-size:16px;fill:${couleur === PARCHEMIN || couleur === PARCHEMIN_CLAIR ? OR : SEPIA}">game card</text></g>` : '');
}

/** Logo seul, pour un en-tête ou un écran de menu. */
export function logoSvg(couleur: string = PARCHEMIN, sousTitre = false, classe = 'logo-eraser'): string {
  return svg(sousTitre ? '28 46 264 92' : '28 46 264 50', logo(160, 88, 48, couleur, sousTitre), classe, 'role="img" aria-label="ERASER"');
}

// ---------------------------------------------------------------- jetons du plateau

/** Couronne d'un Empereur. `creuse` : celle d'un leurre, réduite à son contour en pointillé. */
function couronne(cx: number, cy: number, w: number, creuse: Camp | null = null): string {
  const forme = 'M-17 10 L-19 -12 L-8.5 -2 L0 -16 L8.5 -2 L19 -12 L17 10 Q0 14 -17 10Z';
  if (creuse) {
    const trait = creuse === 'ivoire' ? ENCRE : PARCHEMIN;
    return `<g transform="translate(${cx} ${cy}) scale(${w / 40})" opacity=".7"><path d="${forme}" fill="${trait}" fill-opacity=".1" stroke="${trait}" stroke-width="1.7" stroke-linejoin="round" stroke-dasharray="3.2 2.6"/></g>`;
  }
  return `<g transform="translate(${cx} ${cy}) scale(${w / 40})"><path d="${forme}" fill="url(#e-or)" stroke="${ENCRE}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="0" cy="-16.5" r="2.6" fill="url(#e-or)" stroke="${ENCRE}"/><circle cx="-19" cy="-12.5" r="2.2" fill="url(#e-or)" stroke="${ENCRE}"/><circle cx="19" cy="-12.5" r="2.2" fill="url(#e-or)" stroke="${ENCRE}"/><rect x="-15" y="3" width="30" height="3.5" fill="${SEPIA}" opacity=".6"/></g>`;
}

/**
 * Pastille au sommet d'un Empereur, vue par son propriétaire seulement, de la taille des médaillons d'attaque et de PV :
 * étoile d'or sur fond sombre pour le vrai, masque pâle pour le leurre.
 */
function marqueEmpereur(cx: number, cy: number, genre: 'vrai' | 'leurre'): string {
  const fond = `<circle cx="${cx}" cy="${cy + 1}" r="11.5" fill="#000" opacity=".35"/><circle cx="${cx}" cy="${cy}" r="11.5" fill="${ENCRE}" stroke="${genre === 'vrai' ? OR_CLAIR : PARCHEMIN_FONCE}" stroke-width="1.5"/>`;
  if (genre === 'vrai') {
    return `${fond}<circle cx="${cx}" cy="${cy}" r="8.6" fill="none" stroke="${OR}" stroke-opacity=".55" stroke-width=".7"/>`
      + `<path transform="translate(${cx} ${cy + 0.4}) scale(1.28)" d="M0 -6 L1.8 -1.9 L6 -1.5 L2.8 1.4 L3.8 5.6 L0 3.3 L-3.8 5.6 L-2.8 1.4 L-6 -1.5 L-1.8 -1.9Z" fill="url(#e-or)" stroke="${OR_CLAIR}" stroke-width=".5" stroke-linejoin="round"/>`;
  }
  return `${fond}<g transform="translate(${cx} ${cy + 0.2}) scale(1.12)"><path d="M-7 -1.6 Q-7 -4 -4.2 -4 Q-1.6 -4 0 -2.4 Q1.6 -4 4.2 -4 Q7 -4 7 -1.6 Q7 3 3.7 3 Q1.5 3 0 1 Q-1.5 3 -3.7 3 Q-7 3 -7 -1.6Z" fill="${PARCHEMIN_CLAIR}" stroke="${PARCHEMIN_FONCE}" stroke-width=".5"/>`
    + `<ellipse cx="-3.5" cy="-.7" rx="1.9" ry="1.3" fill="${ENCRE}"/><ellipse cx="3.5" cy="-.7" rx="1.9" ry="1.3" fill="${ENCRE}"/></g>`;
}

/** Remplissage de la bordure d'un jeton : la teinte de base de sa divinité, partagée pour un hybride, or pour un Empereur. */
function bordure(familles: readonly Famille[]): string {
  if (familles.length === 1 && familles[0] !== 'neutre') return TEINTES[familles[0]!].base;
  if (familles.includes('neutre') || !familles.length) return 'url(#e-or)';
  return `url(#e-cadre-${cleFamilles(familles)})`;
}

export interface OptionsJeton {
  camp: Camp;
  familles: readonly Famille[];
  atk: number | string | null;
  pv: number | string | null;
  motsCles: readonly MotCle[];
  /** Empereur : bordure dorée et couronne. */
  couronne?: boolean;
  etoile?: 'vrai' | 'leurre' | null;
  /** Nombre de cases en largeur (pions bâtiments larges). */
  cases?: number;
  /** Couleur du chiffre de l'attaque ou des PV quand la valeur s'écarte de la carte. */
  couleurAtk?: string;
  couleurPv?: string;
}

/**
 * Jeton rond vu du dessus : bordure de la divinité, intérieur ivoire ou ébène, mots-clés au centre, attaque à 9 h
 * et PV à 3 h. Un pion large (Muraille) s'étire en plaque aux coins arrondis sur toutes ses cases.
 */
export function jetonPion(o: OptionsJeton): string {
  const n = Math.max(1, o.cases ?? 1), L = 100 * n;
  const interieur = o.camp === 'ivoire' ? 'e-ivoire' : 'e-ebene', filet = o.camp === 'ivoire' ? '#4a3a24' : '#000';
  const bord = o.couronne ? 'url(#e-or)' : bordure(o.familles);
  let s: string;
  if (n === 1) {
    s = `<circle cx="52.5" cy="54" r="45" fill="#000" opacity=".3"/><circle cx="50" cy="50" r="45" fill="${bord}" stroke="${ENCRE}" stroke-width="1.4"/><circle cx="50" cy="50" r="45" fill="url(#e-reflet)"/><circle cx="50" cy="50" r="41.5" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width=".9"/>`
      + `<circle cx="50" cy="50" r="35.5" fill="${ENCRE}"/><circle cx="50" cy="50" r="34" fill="url(#${interieur})"/><circle cx="50" cy="50" r="34" fill="none" stroke="${filet}" stroke-width="1"/>`;
  } else {
    s = `<rect x="7.5" y="9" width="${L - 10}" height="90" rx="16" fill="#000" opacity=".3"/><rect x="5" y="5" width="${L - 10}" height="90" rx="16" fill="${bord}" stroke="${ENCRE}" stroke-width="1.4"/><rect x="5" y="5" width="${L - 10}" height="90" rx="16" fill="url(#e-reflet-carre)"/><rect x="8.5" y="8.5" width="${L - 17}" height="83" rx="13" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width=".9"/>`
      + `<rect x="14.5" y="14.5" width="${L - 29}" height="71" rx="8" fill="${ENCRE}"/><rect x="16" y="16" width="${L - 32}" height="68" rx="7" fill="url(#${interieur}-carre)"/>`;
    for (let i = 1; i < n; i++) s += `<line x1="${100 * i}" y1="20" x2="${100 * i}" y2="80" stroke="${filet}" stroke-opacity=".35" stroke-width="1" stroke-dasharray="3 4"/>`;
  }
  s += o.couronne ? couronne(L / 2, 51, 36, o.etoile === 'leurre' ? o.camp : null) : centreMotsCles(o.motsCles, o.camp, L / 2);
  if (o.etoile) s += marqueEmpereur(L / 2, 11, o.etoile);
  if (o.atk !== null) s += medaillonAttaque(11, 50, 11.5, o.atk, false, o.couleurAtk);
  if (o.pv !== null) s += medaillonVie(L - 11, 50, 11.5, o.pv, o.couleurPv);
  return svg(`0 0 ${L} 100`, s, 'jeton jeton-pion');
}

/**
 * Jeton carré d'un bâtiment : bordure de la divinité, intérieur ivoire ou ébène, trois losanges de niveau en haut
 * (bronze = atteint), PV à droite.
 */
export function jetonBatiment(o: { camp: Camp; familles: readonly Famille[]; niveau: number; pv: number | string; motsCles: readonly MotCle[]; couleurPv?: string }): string {
  const interieur = o.camp === 'ivoire' ? 'e-ivoire-carre' : 'e-ebene-carre';
  let s = `<rect x="7.5" y="9" width="88" height="88" rx="11" fill="#000" opacity=".3"/><rect x="5" y="5" width="90" height="90" rx="11" fill="${bordure(o.familles)}" stroke="${ENCRE}" stroke-width="1.4"/><rect x="5" y="5" width="90" height="90" rx="11" fill="url(#e-reflet-carre)"/><rect x="8.5" y="8.5" width="83" height="83" rx="8.5" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width=".9"/>`
    + `<rect x="15.5" y="15.5" width="69" height="69" rx="5" fill="${ENCRE}"/><rect x="17" y="17" width="66" height="66" rx="4" fill="url(#${interieur})"/>`
    + `<path d="M17 21 V17 H21 M79 17 H83 V21 M83 79 V83 H79 M21 83 H17 V79" fill="none" stroke="${o.camp === 'ivoire' ? '#a8935f' : '#6a5648'}" stroke-width="1"/>`
    + centreMotsCles(o.motsCles, o.camp);
  for (let i = 0; i < 3; i++) {
    const x = 38 + i * 12, atteint = i < o.niveau;
    s += `<path d="M${x} 1.5 L${x + 4.5} 6 L${x} 10.5 L${x - 4.5} 6Z" fill="${atteint ? 'url(#e-bronze)' : PARCHEMIN_CLAIR}" fill-opacity="${atteint ? 1 : 0.35}" stroke="${ENCRE}" stroke-width="1"/>`;
  }
  return svg('0 0 100 100', s + medaillonVie(91, 50, 11.5, o.pv, o.couleurPv), 'jeton jeton-batiment');
}

// ---------------------------------------------------------------- plateau M4 « dalles sombres gravées »

/**
 * Mesures du plateau, dans les unités de son dessin : case, marge, hauteur d'une rangée de niches. W est la largeur
 * des 8 colonnes, H la hauteur des rangées (9, ou 8 pour une partie d'avant le 17/12/2026 : 456 de haut pour 9 rangées, 420 pour 8).
 */
export function mesuresPlateau(rangees = 8) {
  const c = 36, m = 20, bh = 42, W = 8 * c, H = rangees * c;
  const largeur = W + 2 * m, hauteur = H + 2 * m + 2 * bh + 8;
  return { c, m, bh, W, H, rangees, largeur, hauteur, x: m, y: m + bh + 4, nichesHaut: m - 2, nichesBas: m + bh + 4 + H + 10, nicheL: c - 6, nicheH: bh - 6 };
}
export const PLATEAU = mesuresPlateau(8);

/** Le plateau entier (cadre, dalles, gravures à l'or, niches des bâtiments), en dessin autonome. */
export function plateauSvg(rangees = 8): string {
  const { c, W, H, largeur: FW, hauteur: FH, x: bx, y: by, nichesHaut, nichesBas, nicheL, nicheH } = mesuresPlateau(rangees);
  let etat = 7;
  const hasard = () => { etat = (etat * 16807) % 2147483647; return (etat - 1) / 2147483646; };
  const dalle = (x: number, y: number, w: number, h: number, couleur: string) => {
    const rot = (hasard() - 0.5) * 2.2, ins = 1.6 + hasard() * 1.2;
    return `<g transform="rotate(${rot.toFixed(2)} ${x + w / 2} ${y + h / 2})"><rect x="${n2(x + ins)}" y="${n2(y + ins)}" width="${n2(w - 2 * ins)}" height="${n2(h - 2 * ins)}" rx="${n2(2 + hasard() * 3)}" fill="${couleur}"/><path d="M${n2(x + ins)} ${n2(y + h - ins - 3)} V${n2(y + ins + 3)} Q${n2(x + ins)} ${n2(y + ins)} ${n2(x + ins + 3)} ${n2(y + ins)} H${n2(x + w - ins - 3)}" stroke="#fff" stroke-opacity=".25" fill="none"/></g>`;
  };
  let s = `<defs><filter id="pierre" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="4" seed="9"/><feColorMatrix values="0 0 0 0 .1 0 0 0 0 .08 0 0 0 0 .06 0 0 0 .45 0"/></filter></defs>`;
  s += `<rect width="${FW}" height="${FH}" rx="6" fill="#1e1b18"/>`;
  // Rangées du haut (adversaire) un peu plus sombres, rangées du bas (joueur) un peu plus claires.
  for (let j = 0; j < rangees; j++) {
    for (let i = 0; i < 8; i++) {
      const v = [78, 86, 72, 82, 90][Math.floor(hasard() * 5)]!, dz = j < 2 ? -8 : j >= rangees - 2 ? 8 : 0;
      s += dalle(bx + i * c, by + j * c, c, c, `rgb(${v + dz},${v - 4 + dz},${v - 10 + dz})`);
    }
  }
  s += `<rect x="${bx}" y="${by}" width="${W}" height="${H}" filter="url(#pierre)"/>`;
  // Courbes de relief d'une carte d'état-major.
  for (let k = 0; k < Math.floor(H / 42); k++) {
    let d = `M${bx} ${by + 30 + k * 42}`;
    for (let x = 0; x <= W - 40; x += 40) d += ` Q${bx + x + 20} ${n2(by + 30 + k * 42 + (hasard() * 24 - 12))} ${bx + x + 40} ${n2(by + 30 + k * 42 + (hasard() * 16 - 8))}`;
    s += `<path d="${d}" fill="none" stroke="${OR}" stroke-opacity=".22" stroke-width="1"/>`;
  }
  for (let j = 1; j < rangees; j++) for (let i = 1; i < 8; i++) s += `<path d="M${bx + i * c - 3} ${by + j * c} h6 M${bx + i * c} ${by + j * c - 3} v6" stroke="${OR}" stroke-width="1" opacity=".6"/>`;
  s += `<path d="M${bx - 2} ${by + 2 * c} H${bx + W + 2} M${bx - 2} ${by + (rangees - 2) * c} H${bx + W + 2}" stroke="${OR}" stroke-width="1.4" stroke-dasharray="6 3"/>`;
  s += `<rect x="1.5" y="1.5" width="${FW - 3}" height="${FH - 3}" rx="6" fill="none" stroke="#4a4038" stroke-width="3"/><rect x="6" y="6" width="${FW - 12}" height="${FH - 12}" rx="4" fill="none" stroke="${OR}" stroke-opacity=".4" stroke-width=".8"/>`;
  for (const y of [nichesHaut, nichesBas]) for (let i = 0; i < 8; i++) s += `<rect x="${bx + i * c + 3}" y="${y}" width="${nicheL}" height="${nicheH}" rx="3" fill="#141210" stroke="${OR}" stroke-opacity=".7" stroke-width="1"/>`;
  s += `<g transform="translate(${FW - 11} ${FH - 11}) scale(.62)" fill="${OR}" opacity=".7"><path d="M0 -12 L3 0 L0 12 L-3 0Z"/><path d="M-12 0 L0 -3 L12 0 L0 3Z" opacity=".6"/><circle r="2" fill="#1e1b18" stroke="${OR}"/></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${FW * 3}" height="${FH * 3}" viewBox="0 0 ${FW} ${FH}">${s}</svg>`;
}

// ---------------------------------------------------------------- dos des cartes

/** Dos d'une carte (320 × 448) : fond à la couleur de la divinité, médaillon de parchemin et son icône, nom, logo. */
export function dosSvg(famille: Famille, nom: string): string {
  return svg('0 0 320 448', dosContenu(famille, nom), 'dessin-dos');
}

/**
 * Un deck vu de face, en pile (choix du deck avant une partie, 13/12/2026) : le dos de sa divinité sur le dessus, et
 * sous lui la tranche des cartes, en parchemin filé d'encre, plus épaisse pour un deck plus fourni (1 à 6 tranches).
 */
export function pileSvg(famille: Famille, nom: string, epaisseur = 5): string {
  const n = Math.max(1, Math.min(6, Math.round(epaisseur)));
  let tranches = '';
  for (let k = n; k >= 1; k--) {
    tranches += `<rect x="${n2(k * 2.4)}" y="${n2(k * 3.4)}" width="320" height="448" rx="15" fill="${k % 2 ? PARCHEMIN_FONCE : PARCHEMIN}" stroke="${ENCRE}" stroke-opacity=".55" stroke-width="1.2"/>`;
  }
  const ombre = `<rect x="${n2(n * 2.4 + 4)}" y="${n2(n * 3.4 + 8)}" width="320" height="448" rx="15" fill="${ENCRE}" opacity=".45"/>`;
  return svg(`0 0 ${n2(328 + n * 2.4)} ${n2(460 + n * 3.4)}`, `${ombre}${tranches}<g>${dosContenu(famille, nom)}</g>`, 'dessin-pile');
}

function dosContenu(famille: Famille, nom: string): string {
  const d = TEINTES[famille === 'neutre' ? 'universelles' : famille], P = PARCHEMIN;
  const decoupe = idUnique('e-dos');
  let s = `<defs><clipPath id="${decoupe}"><rect width="320" height="448" rx="15"/></clipPath></defs><g clip-path="url(#${decoupe})"><rect width="320" height="448" fill="${d.base}"/><rect width="320" height="448" fill="url(#e-vig-dos)"/></g>`;
  s += `<rect x="14" y="14" width="292" height="420" rx="6" fill="none" stroke="${P}" stroke-opacity=".85" stroke-width="1.2"/><rect x="19" y="19" width="282" height="410" rx="4" fill="none" stroke="${P}" stroke-opacity=".5" stroke-width=".6"/>`
    + ornement(14, 14, 1.25, 1.25, P, 1.1) + ornement(306, 14, -1.25, 1.25, P, 1.1) + ornement(14, 434, 1.25, -1.25, P, 1.1) + ornement(306, 434, -1.25, -1.25, P, 1.1);
  s += `<circle cx="160" cy="196" r="86" fill="${d.fonce}"/><circle cx="160" cy="196" r="80" fill="${P}"/><circle cx="160" cy="196" r="80" fill="url(#e-vig)"/><circle cx="160" cy="196" r="80" fill="none" stroke="${d.fonce}" stroke-width="2"/><circle cx="160" cy="196" r="73" fill="none" stroke="${d.base}" stroke-width="1"/>`;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 - Math.PI / 2;
    s += `<path transform="translate(${n2(160 + 92 * Math.cos(a))} ${n2(196 + 92 * Math.sin(a))}) rotate(${i * 90})" d="M0 -6 L5 0 L0 6 L-5 0Z" fill="${P}"/>`;
  }
  if (famille !== 'universelles' && famille !== 'neutre') s += `<g transform="translate(108 144) scale(1.04)">${TRACES_DIVINITES[famille](d.base, P)}</g>`;
  else s += logo(160, 208, 23, d.base);
  s += `<path d="M110 312 H210" stroke="${P}" stroke-opacity=".7" stroke-width=".8"/><text x="160" y="342" text-anchor="middle" style="${TITRE}font-size:22px;letter-spacing:2px;fill:${PARCHEMIN_CLAIR}">${nom}</text>` + logo(160, 404, 22, P);
  return s;
}

// ---------------------------------------------------------------- paquets de la boutique (étape 6)

/**
 * Paquet de la boutique (320 × 448, la taille d'une carte) : un pli scellé aux bords dentelés, à la couleur de sa
 * divinité (étain des universelles pour un paquet de toutes les divinités), barré d'une bande de parchemin, d'argent
 * (rare garantie) ou d'or (épique garantie) qui porte son nom, et fermé d'un sceau de cire. Les métaux sont ceux des
 * gemmes de rareté.
 */
export function paquetSvg(famille: Famille, metal: 'parchemin' | 'argent' | 'or', nom: string): string {
  const d = TEINTES[famille === 'neutre' ? 'universelles' : famille], P = PARCHEMIN;
  const decoupe = idUnique('e-paquet');
  // Bords haut et bas dentelés, comme un sachet scellé à chaud.
  const dents = (y: number, sens: number) => Array.from({ length: 21 }, (_, i) => `${n2(i * 16)} ${y + (i % 2 ? sens * 9 : 0)}`).join(' L');
  const contour = `M0 0 L${dents(0, 1)} L320 0 L320 448 L${dents(448, -1).split(' L').reverse().join(' L')} L0 448Z`;
  let s = `<defs><clipPath id="${decoupe}"><path d="${contour}"/></clipPath></defs><g clip-path="url(#${decoupe})">`
    + `<rect width="320" height="448" fill="${d.base}"/><rect width="320" height="448" fill="url(#e-vig-dos)"/>`
    + `<path d="M0 22 H320 M0 426 H320" stroke="${d.fonce}" stroke-width="10" stroke-opacity=".7"/>`
    + `<path d="M0 32 H320 M0 416 H320" stroke="${P}" stroke-opacity=".55" stroke-width=".8"/>`
    + `<path d="M40 40 L160 112 L280 40" fill="none" stroke="${d.fonce}" stroke-opacity=".55" stroke-width="2"/></g>`;
  // Médaillon de la divinité, ou le logo pour un paquet de toutes les divinités.
  s += `<circle cx="160" cy="150" r="62" fill="${d.fonce}"/><circle cx="160" cy="150" r="57" fill="${P}"/><circle cx="160" cy="150" r="57" fill="url(#e-vig)"/><circle cx="160" cy="150" r="51" fill="none" stroke="${d.base}"/>`;
  if (famille !== 'universelles' && famille !== 'neutre') s += `<g transform="translate(122.5 112.5) scale(.75)">${TRACES_DIVINITES[famille](d.base, P)}</g>`;
  else s += logo(160, 160, 17, d.base);
  // La bande et son nom.
  const bande = metal === 'or' ? 'url(#e-or)' : metal === 'argent' ? 'url(#e-argent)' : P;
  s += `<rect x="-2" y="262" width="324" height="78" fill="${bande}" stroke="${ENCRE}" stroke-width="1.4"/><rect x="-2" y="262" width="324" height="78" fill="url(#e-vig)" opacity=".5"/>`
    + `<path d="M0 270 H320 M0 332 H320" stroke="${ENCRE}" stroke-opacity=".35" stroke-width=".8"/>`
    + `<text x="160" y="${nom.length > 18 ? 314 : 316}" text-anchor="middle" style="${TITRE}font-size:${nom.length > 18 ? 21 : 25}px;letter-spacing:1px;fill:${ENCRE}">${nom}</text>`;
  // Le sceau de cire, à cheval sur le haut de la bande.
  s += `<circle cx="160" cy="258" r="25" fill="${ROUGE}" stroke="${ENCRE}"/><circle cx="160" cy="258" r="18" fill="none" stroke="#e8b4a8" stroke-opacity=".6" stroke-width=".8"/>`
    + `<g transform="translate(148 246) scale(.6)">${GEMMES[metal === 'or' ? 'Épique' : metal === 'argent' ? 'Rare' : 'Commun']}</g>`;
  s += logo(160, 396, 20, P);
  return svg('0 0 320 448', s, 'dessin-paquet');
}

// ---------------------------------------------------------------- quêtes

/** Quête : un parchemin roulé marqué d'une étoile d'or (l'étoile du liseré des cartes épiques). */
export function iconeQuete(classe = 'icone-quete'): string {
  return svg('0 0 40 40',
    `<path d="M9 7 H28 a4 4 0 0 1 4 4 V29 a4 4 0 0 1 -4 4 H12.5 a4 4 0 0 1 -4 -4 V12" fill="${PARCHEMIN}" stroke="${SEPIA}" stroke-width="1.6" stroke-linejoin="round"/>`
    + `<path d="M9 7 a3.6 3.6 0 0 0 0 7.2 H12.6 V11 a4 4 0 0 0 -3.6 -4Z" fill="${PARCHEMIN_FONCE}" stroke="${SEPIA}" stroke-width="1.4" stroke-linejoin="round"/>`
    + `<path d="M20.5 13 L22.5 18.6 L28.1 20.6 L22.5 22.6 L20.5 28.2 L18.5 22.6 L12.9 20.6 L18.5 18.6Z" fill="${OR}" stroke="${SEPIA}" stroke-width=".9" stroke-linejoin="round"/>`, classe);
}

// ---------------------------------------------------------------- options

/** Options : une roue dentée d'or, percée au centre (bouton du coin du menu principal, 17/12/2026). */
export function iconeOptions(classe = 'icone-options'): string {
  return svg('0 0 40 40',
    `<path d="M31.4 16.9 L35.3 17.5 L35.3 22.5 L31.4 23.1 L30.3 25.8 L32.6 29.0 L29.0 32.6 L25.8 30.3 L23.1 31.4 L22.5 35.3 L17.5 35.3 L16.9 31.4 L14.2 30.3 L11.0 32.6 L7.4 29.0 L9.7 25.8 L8.6 23.1 L4.7 22.5 L4.7 17.5 L8.6 16.9 L9.7 14.2 L7.4 11.0 L11.0 7.4 L14.2 9.7 L16.9 8.6 L17.5 4.7 L22.5 4.7 L23.1 8.6 L25.8 9.7 L29.0 7.4 L32.6 11.0 L30.3 14.2Z" fill="currentColor" stroke="${SEPIA}" stroke-width="1.2" stroke-linejoin="round"/>`
    + `<circle cx="20" cy="20" r="5" fill="${ENCRE}" stroke="${SEPIA}" stroke-width="1.2"/>`, classe);
}

// ---------------------------------------------------------------- pastilles des ressources

/** Ressource en pastille (barre des joueurs, coûts dans un bouton) : sceau d'une divinité ou Pièce d'Or. */
export function iconeRessource(genre: Deck | 'dollars', n: string | number | null = null, classe = 'icone-ressource'): string {
  const dessin = genre === 'dollars' ? piece(20, 20, 17, n ?? '') : sceau(20, 20, 17, genre, n ?? '');
  return svg('0 0 40 40', dessin, classe);
}

// ---------------------------------------------------------------- marques des cases du plateau

/** Case infectée : trois cercles de spores (couleur donnée par la classe marque-infection). */
export const MARQUE_INFECTION = '<svg class="marque-infection" viewBox="0 0 20 20" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10" cy="6.4" r="3.6"/><circle cx="6.2" cy="12.6" r="3.6"/><circle cx="13.8" cy="12.6" r="3.6"/></g><circle cx="10" cy="10.6" r="1.6" fill="currentColor"/></svg>';
/** Case fleurie (15/12/2026) : une fleur à cinq pétales (classe marque-fleur). */
export const MARQUE_FLEUR = '<svg class="marque-fleur" viewBox="0 0 20 20" aria-hidden="true"><g fill="currentColor" fill-opacity=".85">'
  + [0, 72, 144, 216, 288].map((a) => `<ellipse cx="10" cy="5.6" rx="2.6" ry="4" transform="rotate(${a} 10 10)"/>`).join('')
  + '</g><circle cx="10" cy="10" r="2" fill="#F4DD96"/></svg>';
/**
 * Ciel cendré (15/12/2026) : voile de fumée sur la case (classe voile-cendre). Chez l'adversaire, il passe devant le
 * pion ; chez le joueur qui a cendré la case (« mien »), derrière, pour qu'il voie son pion.
 */
export const voileCendre = (mien: boolean) => `<span class="voile-cendre${mien ? ' mien' : ''}" aria-hidden="true"></span>`;
/** Piège : une étoile à huit branches (classe marque-piege). */
export const MARQUE_PIEGE = '<svg class="marque-piege" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5 L12 7.2 L18 5 L14.4 10 L18 15 L12 12.8 L10 18.5 L8 12.8 L2 15 L5.6 10 L2 5 L8 7.2Z" fill="currentColor"/></svg>';
