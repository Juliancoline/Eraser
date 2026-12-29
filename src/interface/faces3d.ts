// Faces des jetons dans la scène 3D (maquette, puis jeu, 21/12/2026). Sans les effets 3D, la face d'un jeton est le
// dessin de la page (jetons.ts), posé par-dessus la toile WebGL : rien de la scène ne peut passer devant, ni le lever.
// Pour les effets des mots-clés en 3D (demande de Julian : « refaire comme la toute première maquette 3D »), la face
// est dessinée dans la scène, comme le faisait l'ancienne maquette : le SVG du jeton est rendu dans une texture, posée sur un
// carré au-dessus de son corps ; le dessin de la page devient invisible (il reste là pour les clics, le survol et le
// glisser-déposer). La face suit ainsi le corps quand un effet le lève, l'incline ou l'estompe.
//
// Le dessin du jeton prend ses dégradés et ses découpes dans les définitions communes de la page : une image SVG ne
// les voit pas. On les recopie dedans (seulement celles qu'il cite), avec les illustrations en données. Ses chiffres,
// eux, sont retirés de l'image et écrits ensuite sur la toile, avec la police de la page : une police en données dans
// une image SVG n'est pas toujours prête quand l'image est rendue, et les chiffres manquaient alors (Empereurs, 21/12/2026).
//
// Le liseré du joueur (demande de Julian du 21/12/2026 : « une bordure sur chaque joueur. Le joueur aura toujours le
// blanc. L'adversaire : le noir ») est tracé autour de la face, dans la texture.

import * as THREE from 'three';
import { imagesEntieres } from './illustrations.ts';

const XLINK = 'http://www.w3.org/1999/xlink';
let serialiseur: XMLSerializer | null = null;
const serialiser = { serializeToString: (n: Node) => (serialiseur ??= new XMLSerializer()).serializeToString(n) };

/** Une adresse en données (data:), gardée : chaque illustration n'est lue qu'une fois. */
const donnees = new Map<string, Promise<string>>();
function enDonnees(url: string): Promise<string> {
  let p = donnees.get(url);
  if (!p) {
    p = fetch(url).then((r) => r.blob()).then((b) => new Promise<string>((ok, ko) => {
      const f = new FileReader();
      f.onload = () => ok(String(f.result));
      f.onerror = () => ko(f.error);
      f.readAsDataURL(b);
    }));
    donnees.set(url, p);
  }
  return p;
}

/** Un chiffre du dessin (ATK, PV), dessiné sur la toile avec la police de la page. */
interface Chiffre { x: number; y: number; texte: string; taille: number; fond: string; trait: string; epaisseur: number; ancre: string }
const POLICE = "'Barlow Semi Condensed'";
let policePrete: Promise<unknown> | null = null;

const REFS = /url\(#([^)"'\s]+)\)|href="#([^"]+)"/g;
/** Les définitions de la page que cite un dessin, et celles qu'elles citent à leur tour. */
function definitions(dessin: string): string {
  const vus = new Set<string>(), pile: string[] = [];
  const citer = (s: string) => { for (const m of s.matchAll(REFS)) pile.push((m[1] ?? m[2])!); };
  citer(dessin);
  let sortie = '';
  while (pile.length) {
    const id = pile.pop()!;
    if (vus.has(id)) continue;
    vus.add(id);
    const el = document.getElementById(id);
    if (!el || dessin.includes(`id="${id}"`)) continue;
    const s = serialiser.serializeToString(el);
    sortie += s;
    citer(s);
  }
  return sortie;
}

/** Remplace les images d'un dessin (illustrations) par leurs données. */
async function imagesEnDonnees(dessin: string): Promise<string> {
  const urls = new Set<string>();
  for (const m of dessin.matchAll(/href="([^"#][^"]*)"/g)) if (!m[1]!.startsWith('data:')) urls.add(m[1]!);
  let s = dessin;
  for (const u of urls) {
    try {
      const d = await enDonnees(new URL(u.replace(/&amp;/g, '&'), location.href).href);
      s = s.split(`href="${u}"`).join(`href="${d}"`);
    } catch { /* l'image manque : la face garde son fond */ }
  }
  return s;
}

/** La face d'un jeton : sa texture et la taille du carré qui la porte (unités du dessin, marge comprise). */
export interface Face { texture: THREE.CanvasTexture; l: number; h: number }

/**
 * Taille des faces (allègement du 22/12/2026, demande de Julian : « Réduis aussi la taille des faces 3D des jetons ») :
 * elles étaient toutes de 700 × 700 pixels (5 pixels par unité du dessin, marge de 20 % de chaque côté), environ 2,6 Mo
 * de carte graphique chacune avec ses réductions. La face est maintenant peinte à la taille où le jeton est vu à
 * l'écran (avec un quart de plus, pour le survol), arrondie à la puissance de 2 au-dessus, de 128 à 1024 pixels de
 * large : 128 ou 256 pixels dans la vue de départ (plus de 10 fois moins de mémoire), plus en zoomant de près (plus
 * nette qu'avant au plus près). Un jeton hors de la vue garde la taille qu'il avait. Une face plus fine est peinte quand on s'approche ; quand on s'éloigne, la face ne redescend
 * qu'à moins de 40 % de sa taille, pour ne pas en repeindre à chaque coup de molette. La marge suit le dessin : ce qui
 * déborde vraiment (pastilles, liseré de l'Empereur), et non plus 20 %.
 */
const TAILLE_MIN = 128, TAILLE_MAX = 1024;
/** Marge de secours (part de la largeur), si le dessin ne peut pas être mesuré. */
const MARGE_SECOURS = 0.2;
/** Ce qu'on ajoute à ce qui déborde : la moitié des traits (que la mesure ignore) et le liseré du joueur. */
const MARGE_TRAITS = 5;
/** Taille de face (largeur en pixels) choisie pour chaque jeton. */
const tailles = new WeakMap<Element, number>();
/** La largeur de la face qu'il faut pour un jeton vu sur `pixels` pixels de large (marge comprise : `part`). */
function tailleVoulue(el: Element, pixels: number, part: number): number {
  const avant = tailles.get(el);
  if (pixels <= 0 && avant) return avant;
  const besoin = Math.max(1, pixels) * 1.25 * part;
  let t = tailles.get(el) ?? 0;
  if (t < besoin || besoin < t * 0.4) t = Math.min(TAILLE_MAX, Math.max(TAILLE_MIN, 2 ** Math.ceil(Math.log2(besoin))));
  tailles.set(el, t);
  return t;
}

/**
 * Ce qui déborde de la boîte du dessin, en unités du dessin : la réunion des boîtes de ses éléments, sans sa tranche
 * (effacée dans la scène) ni l'image découpée (sa boîte ignore la découpe, et le trait du jeton l'entoure de toute façon).
 */
function debord(svg: SVGSVGElement, vb: DOMRect): number {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  try {
    for (const el of svg.children) {
      if (!(el instanceof SVGGraphicsElement) || el.classList.contains('tranche') || el.hasAttribute('clip-path')) continue;
      const b = el.getBBox();
      if (!b.width && !b.height) continue;
      const m = el.transform.baseVal.consolidate()?.matrix;
      for (const [x, y] of [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]] as const) {
        const p = m ? new DOMPoint(x, y).matrixTransform(m) : { x, y };
        x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
      }
    }
  } catch {
    return MARGE_SECOURS * vb.width;
  }
  if (!(x1 > x0)) return MARGE_SECOURS * vb.width;
  return Math.max(0, vb.x - x0, x1 - vb.x - vb.width, vb.y - y0, y1 - vb.y - vb.height) + MARGE_TRAITS;
}

const faces = new Map<string, Promise<Face | null>>();
const pretes = new Map<string, Face>();
/** Dernière image (secondes de la scène) où chaque face a servi. */
const vues = new Map<Face, number>();
let maintenant = 0, dernierMenage = 0;
/** Une face sert à cette image. */
export function toucher(f: Face): void { vues.set(f, maintenant); }
/**
 * Chaque état d'un jeton (PV, ATK, nouvelle illustration) a sa face : au fil d'une partie, elles s'accumuleraient dans
 * la carte graphique. Une face qui n'a plus servi depuis 20 secondes est oubliée (refaite si l'état revient).
 */
export function menageFaces(s: number): void {
  maintenant = s;
  if (s - dernierMenage < 5) return;
  dernierMenage = s;
  for (const [cle, f] of pretes) {
    if (s - (vues.get(f) ?? s) < 20) { if (!vues.has(f)) vues.set(f, s); continue; }
    f.texture.dispose();
    pretes.delete(cle); faces.delete(cle); vues.delete(f);
  }
}

/** Rend la face d'un jeton dans une toile, avec le liseré de son joueur. */
async function dessiner(svg: SVGSVGElement, camp: 'bas' | 'haut', m: number, taille: number): Promise<Face | null> {
  const vb = svg.viewBox.baseVal;
  if (!vb || !vb.width) return null;
  const l = vb.width + 2 * m, h = vb.height + 2 * m, PX = taille / l;
  const copie = svg.cloneNode(true) as SVGSVGElement;
  for (const t of copie.querySelectorAll('.tranche')) t.remove();
  const chiffres: Chiffre[] = [];
  for (const t of copie.querySelectorAll<SVGTextElement>('text')) {
    const st = t.style;
    chiffres.push({
      x: parseFloat(t.getAttribute('x') ?? '0'), y: parseFloat(t.getAttribute('y') ?? '0'), texte: t.textContent ?? '',
      taille: parseFloat(st.fontSize) || 10, fond: st.fill || '#fff', trait: st.stroke || 'none', epaisseur: parseFloat(st.strokeWidth) || 0,
      ancre: t.getAttribute('text-anchor') ?? 'start',
    });
    t.remove();
  }
  let interieur = '';
  for (const n of [...copie.childNodes]) interieur += serialiser.serializeToString(n);
  const defs = definitions(interieur);
  // De près, l'image entière ; sinon sa vignette (illustrations.ts), bien plus vite lue et réduite.
  const vue = (s: string) => (taille >= 512 ? imagesEntieres(s) : s);
  policePrete ??= document.fonts.load(`700 20px ${POLICE}`).catch(() => null);
  const [, corps] = await Promise.all([policePrete, imagesEnDonnees(vue(defs + '\u0000' + interieur))]);
  const [defsD, interieurD] = corps.split('\u0000') as [string, string];
  const texte = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="${XLINK}" viewBox="${vb.x - m} ${vb.y - m} ${l} ${h}" width="${Math.round(l * PX)}" height="${Math.round(h * PX)}"><defs>${defsD}</defs>${interieurD}</svg>`;
  const url = URL.createObjectURL(new Blob([texte], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const toile = document.createElement('canvas');
    toile.width = Math.round(l * PX); toile.height = Math.round(h * PX);
    const g = toile.getContext('2d')!;
    // Le liseré du joueur : la silhouette du dessin, débordée de tous côtés, à la couleur du camp, puis le dessin dessus.
    const e = 1.6 * PX, coul = camp === 'bas' ? '#F3EFE6' : '#0B0A09';
    g.filter = `drop-shadow(${e}px 0 0 ${coul}) drop-shadow(-${e}px 0 0 ${coul}) drop-shadow(0 ${e}px 0 ${coul}) drop-shadow(0 -${e}px 0 ${coul})`;
    g.drawImage(img, 0, 0, toile.width, toile.height);
    g.filter = 'none';
    g.drawImage(img, 0, 0, toile.width, toile.height);
    // Les chiffres, comme le dessin les écrit : centrés, trait noir sous la couleur.
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    for (const c of chiffres) {
      const x = (c.x - vb.x + m) * PX, y = (c.y - vb.y + m) * PX;
      g.font = `700 ${c.taille * PX}px ${POLICE}, sans-serif`;
      g.textAlign = c.ancre === 'middle' ? 'center' : c.ancre === 'end' ? 'right' : 'left';
      if (c.trait !== 'none' && c.epaisseur > 0) { g.strokeStyle = c.trait; g.lineWidth = c.epaisseur * PX; g.strokeText(c.texte, x, y); }
      g.fillStyle = c.fond;
      g.fillText(c.texte, x, y);
    }
    const t = new THREE.CanvasTexture(toile);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return { texture: t, l, h };
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Ce qui déborde de chaque dessin (le même pour tous les jetons au même dessin). */
const debords = new Map<string, number>();

/**
 * Le dessin d'un jeton, relu seulement quand la page a changé (`version`, plateau3d.ts) : l'écrire en texte à chaque
 * image, pour chaque jeton, prenait une bonne part du temps du navigateur.
 */
interface Lu { version: number; svg: SVGSVGElement; vb: DOMRect; dessin: string; m: number; taille: number; face: Face | null }
const lus = new WeakMap<HTMLElement, Lu>();

/**
 * La face d'un jeton vu sur `pixels` pixels de large, si elle est prête (sinon elle se prépare, et le dessin de la page,
 * ou la face d'avant, reste visible en attendant).
 */
export function faceDe(el: HTMLElement, camp: 'bas' | 'haut', pixels: number, version: number): Face | null {
  const deja = lus.get(el);
  if (deja && deja.version === version) return faceLue(el, camp, pixels, deja);
  const svg = el.querySelector<SVGSVGElement>('svg.jeton');
  if (!svg) return null;
  const vb = svg.viewBox.baseVal;
  if (!vb || !vb.width) return null;
  // Sans l'attribut style du dessin, que les effets 3D changent (sinon chaque jeton aurait deux faces identiques).
  const dessin = `${camp}${svg.getAttribute('viewBox')}${svg.innerHTML}`;
  let m = debords.get(dessin);
  if (m === undefined) {
    m = debord(svg, vb);
    debords.set(dessin, m);
    if (debords.size > 400) debords.delete(debords.keys().next().value!);
  }
  const lu: Lu = { version, svg, vb, dessin, m, taille: 0, face: null };
  lus.set(el, lu);
  return faceLue(el, camp, pixels, lu);
}

function faceLue(el: HTMLElement, camp: 'bas' | 'haut', pixels: number, lu: Lu): Face | null {
  const { svg, vb, dessin, m } = lu;
  const taille = tailleVoulue(el, pixels, (vb.width + 2 * m) / vb.width);
  if (lu.face && lu.taille === taille && vues.has(lu.face)) return lu.face;
  lu.face = null;
  const cle = `${taille}|${dessin}`;
  const prete = pretes.get(cle);
  if (prete) { lu.taille = taille; lu.face = prete; vues.set(prete, maintenant); return prete; }
  if (!faces.has(cle)) {
    faces.set(cle, dessiner(svg, camp, m, taille).then((f) => {
      if (f) pretes.set(cle, f);
      return f;
    }));
  }
  return null;
}
