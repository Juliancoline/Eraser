// Faces des jetons dans la scène 3D (maquette, puis jeu, 21/12/2026). Sans les effets 3D, la face d'un jeton est le
// dessin de la page (jetons.ts), posé par-dessus la toile WebGL : rien de la scène ne peut passer devant, ni le lever.
// Pour les effets des mots-clés en 3D (demande de Julian : « refaire comme la toute première maquette 3D »), la face
// est dessinée dans la scène, comme le faisait l'ancienne maquette : le SVG du jeton est rendu dans une texture, posée sur un
// carré au-dessus de son corps ; le dessin de la page devient invisible (il reste là pour les clics, le survol et le
// glisser-déposer). La face suit ainsi le corps quand un effet le lève, l'incline ou l'estompe.
//
// Le dessin du jeton prend ses dégradés et ses découpes dans les définitions communes de la page, et ses chiffres dans
// la police Barlow Semi Condensed : une image SVG ne voit ni les unes ni l'autre. On les recopie dedans (seulement les
// définitions qu'il cite), avec les illustrations et la police en données.
//
// Le liseré du joueur (demande de Julian du 21/12/2026 : « une bordure sur chaque joueur. Le joueur aura toujours le
// blanc. L'adversaire : le noir ») est tracé autour de la face, dans la texture.

import * as THREE from 'three';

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

/** La police des chiffres, en @font-face avec ses fichiers en données (lue une fois dans les feuilles de la page). */
let polices: Promise<string> | null = null;
function lirePolices(): Promise<string> {
  polices ??= (async () => {
    const regles: string[] = [];
    for (const feuille of [...document.styleSheets]) {
      let liste: CSSRuleList;
      try { liste = feuille.cssRules; } catch { continue; }
      for (const r of [...liste]) {
        if (!(r instanceof CSSFontFaceRule) || !/Barlow Semi Condensed/.test(r.style.getPropertyValue('font-family'))) continue;
        const src = r.style.getPropertyValue('src');
        const url = /url\(["']?([^"')]+)["']?\)/.exec(src)?.[1];
        if (!url) continue;
        const absolue = new URL(url, feuille.href ?? location.href).href;
        try {
          const d = await enDonnees(absolue);
          regles.push(`@font-face{font-family:'Barlow Semi Condensed';font-weight:${r.style.getPropertyValue('font-weight') || '400'};font-style:normal;src:url(${d}) format('woff2');}`);
        } catch { /* sans la police, les chiffres prennent celle par défaut */ }
      }
    }
    return regles.join('');
  })();
  return polices;
}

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

/** Marge autour du dessin (en part de sa largeur) : les pastilles de l'ATK et des PV débordent. */
const MARGE = 0.2;
/** Pixels par unité du dessin. */
const PX = 5;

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
async function dessiner(svg: SVGSVGElement, camp: 'bas' | 'haut'): Promise<Face | null> {
  const vb = svg.viewBox.baseVal;
  if (!vb || !vb.width) return null;
  const m = MARGE * vb.width, l = vb.width + 2 * m, h = vb.height + 2 * m;
  const copie = svg.cloneNode(true) as SVGSVGElement;
  for (const t of copie.querySelectorAll('.tranche')) t.remove();
  let interieur = '';
  for (const n of [...copie.childNodes]) interieur += serialiser.serializeToString(n);
  const defs = definitions(interieur);
  const [police, corps] = await Promise.all([lirePolices(), imagesEnDonnees(defs + '\u0000' + interieur)]);
  const [defsD, interieurD] = corps.split('\u0000') as [string, string];
  const texte = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="${XLINK}" viewBox="${vb.x - m} ${vb.y - m} ${l} ${h}" width="${Math.round(l * PX)}" height="${Math.round(h * PX)}"><style>${police}</style><defs>${defsD}</defs>${interieurD}</svg>`;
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

/** La face d'un jeton si elle est prête (sinon elle se prépare, et le dessin de la page reste visible en attendant). */
export function faceDe(el: HTMLElement, camp: 'bas' | 'haut'): Face | null {
  const svg = el.querySelector<SVGSVGElement>('svg.jeton');
  if (!svg) return null;
  const cle = camp + svg.outerHTML;
  const prete = pretes.get(cle);
  if (prete) return prete;
  if (!faces.has(cle)) {
    faces.set(cle, dessiner(svg, camp).then((f) => {
      if (f) pretes.set(cle, f);
      return f;
    }));
  }
  return null;
}
