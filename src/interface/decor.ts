// Le décor du champ de bataille (demande de Julian du 19/12/2026 : « Je ne veux plus de plateau, mais un vrai décor
// où les cases et les zones font partie de l'environnement, dans un style de battlemap. Avec les chiffres sur les
// cases, ça fait trop échecs ou jeu de société »).
//
// Une place dallée au milieu d'une lande, vue de dessus, dessinée par le code (aucune image) :
// - chaque case est une dalle de pierre usée, séparée des autres par un joint de terre et de mousse ;
// - le camp du joueur du bas (ses 2 premières rangées) est dallé de calcaire clair, celui du haut de basalte sombre,
//   comme la tranche de leurs jetons ; une rigole bordée de bronze les sépare du centre ;
// - le centre est fait de vieilles dalles grises, plus abîmées et envahies d'herbe sur la rangée du milieu ;
// - une bordure de pierres entoure la place ; derrière chaque camp, une terrasse pavée porte les 8 fondations des
//   bâtiments (une par colonne, à la place des niches de l'ancienne table) ;
// - autour, la terre, l'herbe, et des cailloux, qui se fondent dans le sol du plateau 3D.
//
// Trois toiles de même dessin : la couleur, le relief (carte de relief du plateau 3D) et la rugosité (dalles mates,
// boue). Le plateau 2D (sans WebGL) en prend la couleur, éclairée d'avance (decor2d).
// Les mesures sont celles de mesuresPlateau (dessin.ts : 36 unités par case) : la table HTML qui reçoit les clics
// tombe exactement sur les dalles.

import { mesuresPlateau } from './dessin.ts';

export interface Decor {
  couleur: HTMLCanvasElement;
  relief: HTMLCanvasElement;
  rugosite: HTMLCanvasElement;
  /** Pixels par case de la toile de couleur ; marge autour de la table, en cases. */
  px: number;
  marge: number;
  /** Taille de toute la toile, en cases (table et marges). */
  largeur: number;
  hauteur: number;
}

type Ctx = CanvasRenderingContext2D;
/** Les trois couches : couleur, relief (gris), rugosité (gris). */
type Trois = [Ctx, Ctx, Ctx];
type Styles = [string | CanvasGradient | CanvasPattern, string, string];

/** Générateur à graine (mulberry32) : le décor est le même à chaque partie. */
function alea(graine: number): () => number {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bruit doux (valeurs entre −1 et 1), sans période. */
function bruitDoux(graine: number): (x: number, y: number) => number {
  const h = (i: number, j: number) => {
    let n = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(graine, 1442695041)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return (((n ^ (n >>> 16)) >>> 0) / 4294967296) * 2 - 1;
  };
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
  };
}

/** Bruit sur plusieurs échelles. */
function fbm(b: (x: number, y: number) => number, x: number, y: number, octaves: number): number {
  let s = 0, p = 0.5, f = 1;
  for (let o = 0; o < octaves; o++) { s += b(x * f, y * f) * p; p *= 0.5; f *= 2; }
  return s;
}

/** Une tuile de grain (256 pixels, qui se répète), en gris sur fond transparent : sert de motif aux pierres et à la terre. */
function tuileGrain(graine: number, octaves: number, contraste: number): HTMLCanvasElement {
  const l = 256, t = document.createElement('canvas');
  t.width = t.height = l;
  const g = t.getContext('2d')!, img = g.createImageData(l, l), r = alea(graine);
  // Bruit périodique : un tableau de valeurs tirées une fois, lu en boucle.
  const tables: Float32Array[] = [];
  for (let P = 2; P <= l; P *= 2) tables[P] = Float32Array.from({ length: P * P }, () => r() * 2 - 1);
  const doux = (x: number, y: number, P: number) => {
    const tb = tables[P]!, m = P - 1, i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), i0 = i & m, j0 = j & m, i1 = (i0 + 1) & m, j1 = (j0 + 1) & m;
    return (tb[j0 * P + i0]! * (1 - u) + tb[j0 * P + i1]! * u) * (1 - v) + (tb[j1 * P + i0]! * (1 - u) + tb[j1 * P + i1]! * u) * v;
  };
  for (let y = 0; y < l; y++) for (let x = 0; x < l; x++) {
    let s = 0, p = 0.55;
    for (let o = 0, P = 4; o < octaves && P <= l; o++, P *= 2) { s += doux((x * P) / l, (y * P) / l, P) * p; p *= 0.55; }
    const v = Math.max(0, Math.min(255, 128 + s * 255 * contraste)), i = (y * l + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return t;
}

const toile = (l: number, h: number): HTMLCanvasElement => { const c = document.createElement('canvas'); c.width = Math.round(l); c.height = Math.round(h); return c; };

/** Remplit un chemin sur les trois couches. */
function remplir(t: Trois, chemin: Path2D, s: Styles): void {
  for (let i = 0; i < 3; i++) { t[i]!.fillStyle = s[i]!; t[i]!.fill(chemin); }
}

/** Polygone d'après une liste de points. */
function polygone(pts: number[][]): Path2D {
  const p = new Path2D();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x!, y!) : p.moveTo(x!, y!)));
  p.closePath();
  return p;
}

/** Une pierre taillée et usée : rectangle aux coins rognés et aux bords légèrement de travers. */
function dalle(x: number, y: number, l: number, h: number, jeu: number, r: () => number): number[][] {
  const j = () => (r() - 0.5) * jeu, k = Math.min(l, h) * (0.06 + r() * 0.08);
  const x0 = x + j(), x1 = x + l + j(), y0 = y + j(), y1 = y + h + j();
  return [[x0 + k, y0], [x1 - k, y0 + j() * 0.5], [x1, y0 + k], [x1 + j() * 0.5, y1 - k], [x1 - k, y1], [x0 + k, y1 + j() * 0.5], [x0, y1 - k], [x0 + j() * 0.5, y0 + k]];
}

/** Teinte un peu changée : ±n sur chaque canal, avec le même décalage (la pierre garde sa couleur). */
function nuance(hex: string, d: number): string {
  const v = parseInt(hex.slice(1), 16), c = (s: number) => Math.max(0, Math.min(255, ((v >> s) & 255) + d));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}

/** Les pierres des trois parties de la place, et leur grain. */
/** Les teintes des dalles du centre, par région : ocre chaud, gris, gris vert, gris froid, brun. */
const REGIONS = [
  ['#7a6a55', '#71614d', '#826f58'],
  ['#6f695f', '#665f56', '#787267'],
  ['#5f6656', '#58604f', '#666d5c'],
  ['#5d6068', '#565961', '#64676e'],
  ['#6a5a4c', '#615246', '#716152'],
];

const PIERRES = {
  calcaire: { teintes: ['#9b9384', '#91897a', '#a59d8d', '#898273'], ecart: 9 },
  basalte: { teintes: ['#45454b', '#4c4b50', '#3e3e44', '#515055'], ecart: 6 },
  dalle: { teintes: ['#6f695f', '#665f56', '#787267', '#5f5a51'], ecart: 12 },
};
type Pierre = keyof typeof PIERRES;

/**
 * Dessine le décor pour un nombre de rangées. px : pixels par case de la couleur (le relief et la rugosité en ont
 * autant et la moitié) ; marge : terrain autour de la table, en cases (le bord de la toile s'efface dans la
 * transparence, pour se fondre dans le sol du plateau 3D).
 */
export function dessinerDecor(rangees: number, { px = 96, marge = 4, fondu = true }: { px?: number; marge?: number; fondu?: boolean } = {}): Decor {
  const M = mesuresPlateau(rangees), c = M.c;
  const largeur = M.largeur / c + 2 * marge, hauteur = M.hauteur / c + 2 * marge;
  const couleur = toile(largeur * px, hauteur * px), relief = toile(largeur * px, hauteur * px), rugosite = toile((largeur * px) / 2, (hauteur * px) / 2);
  const t: Trois = [couleur.getContext('2d')!, relief.getContext('2d')!, rugosite.getContext('2d')!];
  // On dessine en unités de la table (36 par case), l'origine au coin de la table.
  t.forEach((g, i) => { const k = (px / c) * (i === 2 ? 0.5 : 1); g.setTransform(k, 0, 0, k, marge * c * k, marge * c * k); });
  const X0 = -marge * c, Y0 = -marge * c, XL = M.largeur + marge * c, YL = M.hauteur + marge * c;
  const r = alea(7), b1 = bruitDoux(11);
  const grainFin = tuileGrain(3, 5, 0.9), grainLarge = tuileGrain(5, 3, 1.1);
  const motif = (tuile: HTMLCanvasElement, unites: number, g: Ctx) => {
    const p = g.createPattern(tuile, 'repeat')!;
    p.setTransform(new DOMMatrix().scale(unites / 256));
    return p;
  };
  const toutLeTerrain = new Path2D();
  toutLeTerrain.rect(X0, Y0, XL - X0, YL - Y0);

  // ---------------------------------------------------------------- 1. La lande : terre, herbe, cailloux
  remplir(t, toutLeTerrain, ['#2d271f', '#6a6a6a', '#e6e6e6']);
  // Grandes taches : terre plus claire, boue, herbe rase.
  for (let i = 0; i < 260; i++) {
    const x = X0 + r() * (XL - X0), y = Y0 + r() * (YL - Y0), rr = 14 + r() * 46, g = t[0];
    const teinte = r() < 0.45 ? 'rgba(62,70,44,' : r() < 0.6 ? 'rgba(22,19,15,' : 'rgba(78,66,50,';
    const d = g.createRadialGradient(x, y, 0, x, y, rr);
    d.addColorStop(0, `${teinte}.55)`); d.addColorStop(1, `${teinte}0)`);
    g.fillStyle = d;
    g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
  // Grain de la terre.
  for (const [g, a, mode] of [[t[0], 0.38, 'multiply'], [t[1], 0.5, 'source-over']] as const) {
    g.save(); g.globalAlpha = a; g.globalCompositeOperation = mode;
    g.fillStyle = motif(grainLarge, 90, g); g.fill(toutLeTerrain);
    g.fillStyle = motif(grainFin, 22, g); g.fill(toutLeTerrain);
    g.restore();
  }
  // Cailloux.
  const cailloux = (x0: number, y0: number, l: number, h: number, n: number, gros = 1) => {
    for (let i = 0; i < n; i++) {
      const x = x0 + r() * l, y = y0 + r() * h, rx = (0.5 + r() * 1.6) * gros, ry = rx * (0.6 + r() * 0.4), a = r() * Math.PI;
      const p = new Path2D(); p.ellipse(x, y, rx, ry, a, 0, Math.PI * 2);
      const v = 44 + Math.floor(r() * 40);
      remplir(t, p, [`rgb(${v},${v - 4},${v - 10})`, '#b4b4b4', '#cfcfcf']);
      const o = new Path2D(); o.ellipse(x + rx * 0.25, y + ry * 0.35, rx, ry, a, 0, Math.PI * 2);
      t[0].fillStyle = 'rgba(0,0,0,.28)'; t[0].globalCompositeOperation = 'destination-over'; t[0].fill(o); t[0].globalCompositeOperation = 'source-over';
    }
  };
  cailloux(X0, Y0, XL - X0, YL - Y0, 900);
  // L'herbe : des brins, plus denses là où le bruit le veut, jamais sur les pierres (dessinée avant elles).
  const herbe = (zone: (x: number, y: number) => number, n: number, longueur = 1) => {
    const teintes = ['#3c4a2b', '#465433', '#33402a', '#56603a', '#2c3622'];
    const chemins = teintes.map(() => new Path2D());
    for (let i = 0; i < n; i++) {
      const x = X0 + r() * (XL - X0), y = Y0 + r() * (YL - Y0);
      if (r() > zone(x, y)) continue;
      const p = chemins[Math.floor(r() * teintes.length)]!, l = (1.4 + r() * 2.6) * longueur, a = -Math.PI / 2 + (r() - 0.5) * 1.6;
      p.moveTo(x, y);
      p.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (r() - 0.5), y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    }
    t[0].lineCap = 'round';
    chemins.forEach((p, i) => { t[0].strokeStyle = teintes[i]!; t[0].lineWidth = 0.45; t[0].stroke(p); });
    t[1].strokeStyle = '#8c8c8c'; t[1].lineWidth = 0.45;
    chemins.forEach((p) => t[1].stroke(p));
  };
  herbe((x, y) => Math.max(0, fbm(b1, x / 60, y / 60, 3) * 1.6 + 0.35), 60000);

  // ---------------------------------------------------------------- 2. Les terrasses et les fondations des bâtiments
  const bx = M.x, by = M.y, W = M.W, H = M.H;
  const terrasses: [number, number, Pierre][] = [[M.nichesHaut - 6, M.nichesHaut + c + 6, 'basalte'], [M.nichesBas - 6, M.nichesBas + c + 6, 'calcaire']];
  for (const [ya, yb, pierre] of terrasses) {
    const fond = new Path2D(); fond.rect(bx - 8, ya, W + 16, yb - ya);
    remplir(t, fond, ['#211e19', '#3c3c3c', '#e0e0e0']);
    // Pavés : petites pierres serrées.
    const P = PIERRES[pierre];
    for (let y = ya + 1; y < yb - 2; y += 5.2) {
      let x = bx - 7 + (r() * 3);
      // Vers l'extérieur (loin de la place), les pavés se font rares : la terrasse s'effrite dans la lande.
      const exterieur = pierre === 'basalte' ? (yb - y) / (yb - ya) : (y - ya) / (yb - ya);
      while (x < bx + W + 7) {
        const l = 4 + r() * 4;
        if (r() > Math.max(0, exterieur - 0.72) * 2.4) {
          const pts = dalle(x, y, Math.min(l, bx + W + 7 - x), 4.4, 0.9, r);
          remplir(t, polygone(pts), [nuance(P.teintes[Math.floor(r() * 4)]!, -14 + Math.round((r() - 0.5) * P.ecart * 2)), '#a8a8a8', '#d8d8d8']);
        }
        x += l + 0.9;
      }
    }
  }
  // Les fondations : une margelle de pierre taillée, un fond creusé, sous chaque niche de l'ancienne table.
  for (const [y, pierre] of [[M.nichesHaut, 'basalte'], [M.nichesBas, 'calcaire']] as [number, Pierre][]) {
    const hn = 0.74 * c, yy = y + (c - hn) / 2;
    for (let i = 0; i < 8; i++) {
      const x = bx + i * c + 1.6, l = c - 3.2, P = PIERRES[pierre];
      const bord = new Path2D(); bord.roundRect(x - 1.2, yy - 1.6, l + 2.4, hn + 3.2, 3);
      remplir(t, bord, [nuance(P.teintes[i % 4]!, 6), '#d2d2d2', '#c8c8c8']);
      const creux = new Path2D(); creux.roundRect(x + 1.8, yy + 1.6, l - 3.6, hn - 3.2, 2);
      remplir(t, creux, [nuance(P.teintes[(i + 2) % 4]!, -26), '#7a7a7a', '#d0d0d0']);
      t[0].save(); t[0].clip(creux); t[0].globalAlpha = 0.4; t[0].globalCompositeOperation = 'multiply'; t[0].fillStyle = motif(grainLarge, 40, t[0]); t[0].fill(creux); t[0].restore();
      // Quatre blocs d'angle, plus hauts, dont certains manquent ou ont glissé.
      for (const [ax, ay] of [[x - 1.6, yy - 2], [x + l - 3.4, yy - 2], [x - 1.6, yy + hn - 3], [x + l - 3.4, yy + hn - 3]] as const) {
        if (r() < 0.18) continue;
        const bloc = polygone(dalle(ax + (r() - 0.5), ay + (r() - 0.5), 5, 5, 0.8, r));
        remplir(t, bloc, [nuance(P.teintes[(i + 1) % 4]!, 14), '#e8e8e8', '#c0c0c0']);
      }
      // Arête éclairée en haut, ombre en bas, sur la couleur seulement.
      const g = t[0];
      g.lineWidth = 0.8;
      g.strokeStyle = 'rgba(255,240,215,.18)'; g.beginPath(); g.moveTo(x - 0.6, yy - 1); g.lineTo(x + l + 0.6, yy - 1); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.moveTo(x + 1.8, yy + 2); g.lineTo(x + l - 1.8, yy + 2); g.stroke();
    }
  }

  // ---------------------------------------------------------------- 3. La place : bordure, joints, dalles
  const bord = 6;
  const place = new Path2D(); place.rect(bx - bord, by - bord, W + 2 * bord, H + 2 * bord);
  remplir(t, place, ['#1d1a15', '#363636', '#ececec']);
  // La bordure : de longues pierres posées autour de la place.
  const bordure = (x0: number, y0: number, longueur: number, vertical: boolean) => {
    let s = 0;
    while (s < longueur - 1) {
      const l = Math.min(longueur - s, 16 + r() * 18);
      if (r() > 0.12) {
        const dec = r() < 0.15 ? (r() - 0.5) * 3 : 0;
        const pts = vertical ? dalle(x0 + dec, y0 + s, bord - 1, l - 1, 1.4, r) : dalle(x0 + s, y0 + dec, l - 1, bord - 1, 1.4, r);
        remplir(t, polygone(pts), [nuance('#57534b', Math.round((r() - 0.5) * 18)), '#bdbdbd', '#d6d6d6']);
      }
      s += l;
    }
  };
  bordure(bx - bord, by - bord + 0.5, W + 2 * bord, false);
  bordure(bx - bord, by + H + 0.5, W + 2 * bord, false);
  bordure(bx - bord + 0.5, by, H, true);
  bordure(bx + W + 0.5, by, H, true);
  // Les dalles, une par case.
  const milieu = rangees % 2 ? (rangees - 1) / 2 : -1;
  const dalles: { pts: number[][]; chemin: Path2D; pierre: Pierre; j: number }[] = [];
  const manquantes: [number, number][] = [];
  for (let j = 0; j < rangees; j++) for (let i = 0; i < 8; i++) {
    const pierre: Pierre = j < 2 ? 'basalte' : j >= rangees - 2 ? 'calcaire' : 'dalle';
    const P = PIERRES[pierre], fonce = j === milieu ? -10 : 0, jeu = 1.3 + r() * 1.3;
    const x0 = bx + i * c + jeu + (r() - 0.5) * 0.8, y0 = by + j * c + jeu + (r() - 0.5) * 0.8, l = c - 2 * jeu;
    // Au centre, une case sur trois n'est pas une seule dalle : deux pierres, quatre pavés, ou plus de pierre du tout.
    const tirage = pierre === 'dalle' ? r() : 1;
    let morceaux: [number, number, number, number][];
    if (tirage < (j === milieu ? 0.16 : 0.05)) { manquantes.push([i, j]); continue; }
    else if (tirage < 0.2) morceaux = [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]];
    else if (tirage < 0.32) morceaux = [[0, 0, 1, 0.5], [0, 0.5, 1, 0.5]];
    else if (tirage < 0.42) morceaux = [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]];
    else morceaux = [[0, 0, 1, 1]];
    // La teinte suit de grandes régions (une pierre plus chaude ici, plus verte là), pas un damier.
    const region = fbm(b1, (i + 0.5) / 3.2, (j + 0.5) / 3.2, 2);
    const teinte = pierre === 'dalle' ? REGIONS[Math.min(REGIONS.length - 1, Math.max(0, Math.floor((region + 0.5) * REGIONS.length)))]![Math.floor(r() * 3)]! : P.teintes[Math.floor(r() * 4)]!;
    for (const [a, b, la, lb] of morceaux) {
      const e = morceaux.length > 1 ? 0.7 : 0;
      const pts = dalle(x0 + a * l + e, y0 + b * l + e, la * l - 2 * e, lb * l - 2 * e, morceaux.length > 1 ? 0.9 : 1.3, r);
      const chemin = polygone(pts);
      remplir(t, chemin, [nuance(teinte, Math.round((r() - 0.5) * 2 * P.ecart) + fonce), '#cfcfcf', pierre === 'basalte' ? '#bcbcbc' : '#d4d4d4']);
      dalles.push({ pts, chemin, pierre, j });
    }
  }
  // Dalles arrachées : la terre, quelques éclats et de l'herbe.
  for (const [i, j] of manquantes) {
    const x = bx + i * c, y = by + j * c, trou = new Path2D(), n = 11;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2, d = c * (0.36 + r() * 0.1);
      const px2 = x + c / 2 + Math.cos(a) * d, py2 = y + c / 2 + Math.sin(a) * d;
      k ? trou.lineTo(px2, py2) : trou.moveTo(px2, py2);
    }
    trou.closePath();
    remplir(t, trou, ['#2a241c', '#4c4c4c', '#e8e8e8']);
    t[0].save(); t[0].clip(trou); t[0].globalAlpha = 0.5; t[0].globalCompositeOperation = 'multiply'; t[0].fillStyle = motif(grainFin, 20, t[0]); t[0].fill(trou); t[0].restore();
    cailloux(x + 4, y + 4, c - 8, c - 8, 26, 1.3);
    for (let k = 0; k < 3; k++) {
      const e = new Path2D(), ex = x + 6 + r() * (c - 12), ey = y + 6 + r() * (c - 12), s = 2 + r() * 3;
      e.moveTo(ex, ey); e.lineTo(ex + s, ey + r() * 2); e.lineTo(ex + s * 0.7, ey + s); e.lineTo(ex - r(), ey + s * 0.8); e.closePath();
      remplir(t, e, [nuance(PIERRES.dalle.teintes[k % 4]!, -6), '#c8c8c8', '#d0d0d0']);
    }
  }
  // Grain, usure et arêtes de chaque dalle.
  for (const d of dalles) {
    const [g, gr] = t;
    for (const x of [g, gr]) { x.save(); x.clip(d.chemin); }
    g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.28;
    g.fillStyle = motif(grainLarge, 46 + r() * 30, g); g.fill(d.chemin);
    g.globalAlpha = 0.55; g.fillStyle = motif(grainFin, 9, g); g.fill(d.chemin);
    g.globalAlpha = 0.35; g.fillStyle = motif(grainFin, 23, g); g.fill(d.chemin);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    // Usure : un creux plus clair, poli par les pas.
    const [cx, cy] = d.pts[0]!, ux = cx + 6 + r() * 20, uy = cy + 6 + r() * 20, ur = 8 + r() * 10;
    const u = g.createRadialGradient(ux, uy, 0, ux, uy, ur);
    u.addColorStop(0, d.pierre === 'basalte' ? 'rgba(150,150,160,.14)' : 'rgba(255,246,228,.13)'); u.addColorStop(1, 'rgba(255,246,228,0)');
    g.fillStyle = u; g.fillRect(ux - ur, uy - ur, ur * 2, ur * 2);
    gr.globalAlpha = 0.35; gr.fillStyle = motif(grainFin, 16, gr); gr.fill(d.chemin); gr.globalAlpha = 1;
    // Arêtes : la lumière accroche le haut, l'ombre tient le bas (sur la couleur), le bord s'arrondit (relief).
    g.lineWidth = 1.6;
    const ar = g.createLinearGradient(d.pts[0]![0]!, d.pts[0]![1]!, d.pts[4]![0]!, d.pts[4]![1]!);
    ar.addColorStop(0, 'rgba(255,244,222,.2)'); ar.addColorStop(0.5, 'rgba(0,0,0,0)'); ar.addColorStop(1, 'rgba(0,0,0,.35)');
    g.strokeStyle = ar; g.stroke(d.chemin);
    gr.lineWidth = 2.4; gr.strokeStyle = 'rgba(70,70,70,.55)'; gr.stroke(d.chemin);
    // Fissures, plus nombreuses au centre et sur la rangée du milieu.
    if (r() < (d.j === milieu ? 0.85 : d.pierre === 'dalle' ? 0.45 : 0.25)) {
      const f = new Path2D();
      let x = d.pts[Math.floor(r() * 8)]![0]!, y = d.pts[Math.floor(r() * 8)]![1]!;
      f.moveTo(x, y);
      const ax = cx + 15 - x, ay = cy + 15 - y;
      for (let k = 0; k < 4; k++) { x += ax * 0.22 + (r() - 0.5) * 6; y += ay * 0.22 + (r() - 0.5) * 6; f.lineTo(x, y); }
      g.lineWidth = 0.55; g.strokeStyle = 'rgba(18,16,13,.85)'; g.stroke(f);
      gr.lineWidth = 0.9; gr.strokeStyle = '#3a3a3a'; gr.stroke(f);
    }
    for (const x of [g, gr]) x.restore();
  }
  // De grandes taches qui passent d'une dalle à l'autre : suie, mousse, terre apportée par les pas. La place n'est
  // plus un damier de pierres identiques.
  {
    const g = t[0];
    g.save(); g.clip(place);
    for (let k = 0; k < 90; k++) {
      const x = bx + r() * W, y = by + r() * H, rr = 18 + r() * 42, s = r();
      const teinte = s < 0.4 ? '22,20,16' : s < 0.7 ? '46,58,32' : s < 0.85 ? '70,56,40' : '210,200,180';
      const a = s < 0.85 ? 0.26 + r() * 0.2 : 0.07;
      const d = g.createRadialGradient(x, y, 0, x, y, rr);
      d.addColorStop(0, `rgba(${teinte},${a})`); d.addColorStop(1, `rgba(${teinte},0)`);
      g.fillStyle = d; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
    g.restore();
  }
  // L'herbe reprend la place par endroits : des touffes qui mordent sur les dalles, surtout au centre.
  herbe((x, y) => {
    if (x < bx || x > bx + W || y < by || y > by + H) return 0;
    const centre = y > by + 2 * c && y < by + (rangees - 2) * c ? 1 : 0.35;
    return Math.max(0, fbm(b1, x / 34 + 9, y / 34 + 4, 3) - 0.18) * 1.4 * centre;
  }, 30000, 0.8);
  // Mousse et herbe dans les joints, plus drues vers le milieu de la place.
  const mousse = new Path2D(), brins = new Path2D();
  for (let j = 0; j <= rangees; j++) for (let i = 0; i <= 8; i++) {
    const dens = j === milieu || j === milieu + 1 ? 1 : (j >= 2 && j <= rangees - 2) ? 0.55 : 0.2;
    for (let k = 0; k < 18 * dens; k++) {
      // Le long des joints horizontaux et verticaux de ce coin.
      const horiz = r() < 0.5, s = r() * c;
      const x = bx + i * c + (horiz ? s : 0) + (r() - 0.5) * 1.6, y = by + j * c + (horiz ? 0 : s) + (r() - 0.5) * 1.6;
      if (x < bx || x > bx + W || y < by || y > by + H) continue;
      mousse.moveTo(x + 1, y); mousse.arc(x, y, 0.5 + r() * 1.1, 0, Math.PI * 2);
      if (r() < 0.5) { brins.moveTo(x, y); brins.lineTo(x + (r() - 0.5) * 2, y - 1 - r() * 2.4); }
    }
  }
  t[0].fillStyle = 'rgba(52,64,36,.85)'; t[0].fill(mousse);
  t[0].strokeStyle = 'rgba(78,92,52,.9)'; t[0].lineWidth = 0.4; t[0].stroke(brins);
  t[1].fillStyle = '#5a5a5a'; t[1].fill(mousse);
  // La rigole des camps : entre les 2 premières rangées de chaque camp et le centre, un fil de bronze et ses clous.
  for (const y of [by + 2 * c, by + (rangees - 2) * c]) {
    const rigole = new Path2D(); rigole.rect(bx - bord, y - 1.7, W + 2 * bord, 3.4);
    remplir(t, rigole, ['#17140f', '#2a2a2a', '#f0f0f0']);
    const fil = new Path2D(); fil.rect(bx - bord, y - 0.55, W + 2 * bord, 1.1);
    remplir(t, fil, ['#6d5733', '#9e9e9e', '#7a7a7a']);
    const clous = new Path2D();
    for (let x = bx; x <= bx + W + 0.1; x += c / 2) { clous.moveTo(x + 1.1, y); clous.arc(x, y, 1.1, 0, Math.PI * 2); }
    remplir(t, clous, ['#8c7344', '#e0e0e0', '#6a6a6a']);
    t[0].fillStyle = 'rgba(255,236,190,.25)';
    const reflets = new Path2D();
    for (let x = bx; x <= bx + W + 0.1; x += c / 2) { reflets.moveTo(x, y - 0.4); reflets.arc(x - 0.3, y - 0.4, 0.45, 0, Math.PI * 2); }
    t[0].fill(reflets);
  }
  // Gravats au pied de la bordure, et l'herbe qui la mord.
  cailloux(bx - bord - 6, by - bord - 4, 8, H + 2 * bord + 8, 120, 1.2);
  cailloux(bx + W + bord - 2, by - bord - 4, 8, H + 2 * bord + 8, 120, 1.2);
  herbe((x, y) => {
    const dx = Math.max(bx - bord - x, x - (bx + W + bord), 0), dy = Math.max(by - bord - y, y - (by + H + bord), 0);
    const hors = dx > 0 || dy > 0, d = Math.hypot(dx, dy);
    const dansTerrasse = (y > M.nichesHaut - 6 && y < M.nichesHaut + c + 6) || (y > M.nichesBas - 6 && y < M.nichesBas + c + 6);
    return hors && !dansTerrasse && d < 5 ? 0.9 : 0;
  }, 26000, 0.9);

  // Le grain du relief, adouci : les arêtes deviennent des pentes.
  const doux = toile(relief.width, relief.height), dg = doux.getContext('2d')!;
  dg.filter = `blur(${Math.max(1, px / 64)}px)`;
  dg.drawImage(relief, 0, 0);
  t[1].setTransform(1, 0, 0, 1, 0, 0);
  t[1].clearRect(0, 0, relief.width, relief.height);
  t[1].drawImage(doux, 0, 0);

  // Le bord de la toile s'efface : le décor se fond dans le sol du plateau 3D.
  if (fondu) {
    const g = t[0], f = marge * c * 0.55;
    g.save();
    g.globalCompositeOperation = 'destination-in';
    const h = g.createLinearGradient(X0, 0, XL, 0);
    h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(f / (XL - X0), '#000'); h.addColorStop(1 - f / (XL - X0), '#000'); h.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = h; g.fill(toutLeTerrain);
    const v = g.createLinearGradient(0, Y0, 0, YL);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(f / (YL - Y0), '#000'); v.addColorStop(1 - f / (YL - Y0), '#000'); v.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = v; g.fill(toutLeTerrain);
    g.restore();
  }
  return { couleur, relief, rugosite, px, marge, largeur, hauteur };
}

/**
 * Le décor du plateau 2D (sans WebGL) : la table seule, éclairée d'avance (la lune froide par-dessus, une lumière
 * chaude sur le centre de la place, les bords dans l'ombre). Rend l'adresse d'une image (blob), gardée par rangées.
 */
const images2d = new Map<number, Promise<string>>();
export function decor2d(rangees: number): Promise<string> {
  const deja = images2d.get(rangees);
  if (deja) return deja;
  const p = new Promise<string>((ok, ko) => {
    const M = mesuresPlateau(rangees), px = 84;
    const d = dessinerDecor(rangees, { px, marge: 0.5, fondu: false });
    const l = (M.largeur / M.c) * px, h = (M.hauteur / M.c) * px, o = 0.5 * px;
    const sortie = toile(l, h), g = sortie.getContext('2d')!;
    g.drawImage(d.couleur, o, o, l, h, 0, 0, l, h);
    // Lune : un voile froid ; lumière chaude au centre ; ombre sur les bords.
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = '#b9c2d6'; g.fillRect(0, 0, l, h);
    g.globalCompositeOperation = 'screen';
    const chaud = g.createRadialGradient(l / 2, h * 0.52, 0, l / 2, h * 0.52, h * 0.55);
    chaud.addColorStop(0, 'rgba(255,214,160,.22)'); chaud.addColorStop(0.6, 'rgba(255,190,120,.08)'); chaud.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = chaud; g.fillRect(0, 0, l, h);
    g.globalCompositeOperation = 'multiply';
    const ombre = g.createRadialGradient(l / 2, h / 2, h * 0.3, l / 2, h / 2, h * 0.75);
    ombre.addColorStop(0, '#fff'); ombre.addColorStop(1, '#5a5a66');
    g.fillStyle = ombre; g.fillRect(0, 0, l, h);
    sortie.toBlob((b) => (b ? ok(URL.createObjectURL(b)) : ko(new Error('décor 2D'))), 'image/jpeg', 0.9);
  });
  images2d.set(rangees, p);
  p.catch(() => images2d.delete(rangees));
  return p;
}
