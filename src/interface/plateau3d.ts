// Plateau en 3D : une scène three.js qui remplit l'écran derrière l'interface.
//
// Le décor (demande de Julian du 19/12/2026 : « Je ne veux plus de plateau, mais un vrai décor où les cases et les
// zones font partie de l'environnement, dans un style de battlemap ») : plus de table ni de filet d'or, mais une place
// dallée au milieu d'une lande, la nuit (decor.ts) : les cases sont ses dalles, les camps ses dallages de calcaire
// (en bas) et de basalte (en haut), les niches des bâtiments des fondations sur une terrasse derrière chaque camp.
// Autour, la terre et l'herbe se perdent dans la brume ; quelques rochers et menhirs donnent de la profondeur.
//
// L'éclairage, refait le même jour : la lune, froide, porte les ombres ; une lumière douce et chaude tombe sur la
// place (elle reste plus claire que la lande, on la lit bien) ; derrière chaque camp, hors du cadre, un feu de camp
// vacille, et celui du joueur dont c'est le tour brûle plus fort.
//
// Construction : la page garde sa table HTML (cases, jetons dessinés par jetons.ts, fondations), qui reçoit les
// clics, les survols, le glisser-déposer et les animations. En 3D, elle est posée exactement sur le dessus des jetons
// de la scène par une matrice CSS (matrix3d) tirée de la caméra : chaque face de jeton dessinée par la page tombe sur
// son corps 3D, et chaque case sur sa dalle. Les corps suivent les jetons de la page à chaque image (glissements,
// survol).
//
// Lenteurs (demandes de Julian du 18 et du 29/12/2026) : la toile ne se redessine que si quelque chose a changé (caméra,
// jetons, taille), et les feux vacillent à 30 images par seconde au plus ; les ombres ne se recalculent que quand un
// jeton bouge ; la toile ne couvre que ce qu'on voit entre les colonnes ; le sol, mat, a un relief calculé d'avance et
// n'est peint qu'une fois ; la finesse de l'image, les ombres et le rythme suivent la machine (qualite3d.ts) ; les
// mesures de la page sont gardées tant qu'elle ne change pas.
//
// Caméra : molette pour zoomer vers le pointeur (de × 0,85 à × 32 : on ne recule pas plus loin, demande de Julian du
// 19/12/2026) ; glisser sur le sol pour basculer entre la vue du joueur et la vue de dessus (seul axe permis) ;
// Maj + glisser, ou le bouton du milieu, pour déplacer la vue ; double-clic hors des cases pour la vue de départ.
//
// Sans WebGL (ou option « Plateau en 3D » coupée, options.ts), main.ts garde le plateau 2D, qui montre le même décor
// éclairé d'avance (decor2d de decor.ts).

import * as THREE from 'three';
import { dessinerDecor } from './decor.ts';
import { mesuresPlateau } from './dessin.ts';
import { finesse, garderNiveau, NIVEAUX, niveauDe, niveauGarde, Regulateur, sansCarteGraphique, type Niveau, type Qualite3d } from './qualite3d.ts';

/** Vue du joueur : angle de la caméra depuis la verticale, en degrés (0 : vue de dessus). Maquette : 41°. */
export const PIVOT_JOUEUR = 42;
/** Grossissement : 1 montre toute la place dans la place du plateau ; on recule à peine plus loin, on approche jusqu'à × 32. */
export const ZOOM_MIN = 0.85, ZOOM_MAX = 32;
/** Hauteur des jetons, en cases (ils sont posés sur les dalles, au niveau 0). */
export const HAUT_JETON = 0.08;
/** Champ de la caméra, en degrés. */
const FOV = 30;
/** La nuit et sa brume. */
const BRUME = '#0c0e13';
const NUIT = '#191817';
const TRANCHE_BAS = '#EDE6D6', TRANCHE_HAUT = '#0d0c0b';

/** Ce que voit la caméra : bascule (degrés), grossissement, point visé sur la table (en cases, x vers la droite, z vers le joueur). */
export interface Vue3d { pivot: number; zoom: number; cx: number; cz: number }
/** L'écran : taille de la toile, et la place où la table doit tenir au grossissement 1 (en pixels de la toile). */
export interface Ecran { W: number; H: number; zone: { x: number; y: number; l: number; h: number } }
export const VUE_DEPART: Vue3d = { pivot: PIVOT_JOUEUR, zoom: 1, cx: 0, cz: 0 };
/**
 * Hauteur des jetons et vue de départ en cours : celles du jeu, sauf si la maquette (espace d'essai) les change avec
 * reglerEssai avant la première partie (demande de Julian du 21/12/2026 : « agrandir la taille de toutes les cases,
 * et épaissir les pions » pour juger les animations).
 */
let hautJeton = HAUT_JETON, vueDepart: Vue3d = { ...VUE_DEPART };
export function reglerEssai(o: { epaisseur?: number; vue?: Partial<Vue3d> }): void {
  if (o.epaisseur) { hautJeton = o.epaisseur; for (const g of formes.values()) g.dispose(); formes.clear(); }
  if (o.vue) { vueDepart = { ...VUE_DEPART, ...o.vue }; but = { ...vueDepart }; vue = { ...vueDepart }; }
  derniereMatrice = ''; sale = true; ombresAJour = false;
}

const RAD = Math.PI / 180;

/** Taille de la table en cases (le dessin du plateau compte 36 unités par case). */
export function tailleTable(rangees: number): { L: number; P: number } {
  const m = mesuresPlateau(rangees);
  return { L: m.largeur / 36, P: m.hauteur / 36 };
}

/** Pose la caméra à une distance d du point visé, basculée de pivot degrés depuis la verticale, côté joueur. */
function placer(cam: THREE.PerspectiveCamera, pivot: number, d: number, cx: number, cz: number): void {
  const a = pivot * RAD;
  cam.up.set(0, 0, -1);
  cam.position.set(cx, d * Math.cos(a), cz + d * Math.sin(a));
  cam.lookAt(cx, 0, cz);
  cam.updateMatrixWorld(true);
}

/** Règle l'objectif : le centre de l'image tombe au centre de la place de la table, décalé de (dx, dy) pixels. */
function objectif(cam: THREE.PerspectiveCamera, e: Ecran, near: number, far: number, dx = 0, dy = 0): void {
  cam.fov = FOV;
  cam.aspect = e.W / e.H;
  cam.near = near;
  cam.far = far;
  cam.setViewOffset(e.W, e.H, e.W / 2 - (e.zone.x + e.zone.l / 2 + dx), e.H / 2 - (e.zone.y + e.zone.h / 2 + dy), e.W, e.H);
  cam.updateProjectionMatrix();
}

const v3 = new THREE.Vector3();
/**
 * L'enveloppe à l'écran de la table (ses coins, du dessus des jetons au bas de la tranche) vue de la distance d ; null
 * si un coin passe derrière la caméra.
 */
function enveloppe(cam: THREE.PerspectiveCamera, e: Ecran, pivot: number, d: number, L: number, P: number): { x0: number; x1: number; y0: number; y1: number } | null {
  placer(cam, pivot, d, 0, 0);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const x of [-L / 2, L / 2]) for (const z of [-P / 2, P / 2]) for (const y of [hautJeton, 0]) {
    v3.set(x, y, z).applyMatrix4(cam.matrixWorldInverse);
    if (v3.z > -cam.near) return null;
    v3.applyMatrix4(cam.projectionMatrix);
    const sx = ((v3.x + 1) / 2) * e.W, sy = ((1 - v3.y) / 2) * e.H;
    x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
  }
  return { x0, x1, y0, y1 };
}

/** La table tient-elle dans la place, à cette distance (avec une petite marge) ? */
function tient(cam: THREE.PerspectiveCamera, e: Ecran, pivot: number, d: number, L: number, P: number): boolean {
  const b = enveloppe(cam, e, pivot, d, L, P), marge = 0.015 * Math.min(e.zone.l, e.zone.h);
  return !!b && b.x0 >= e.zone.x + marge && b.x1 <= e.zone.x + e.zone.l - marge && b.y0 >= e.zone.y + marge && b.y1 <= e.zone.y + e.zone.h - marge;
}

/** Plus courte distance où la table tient, l'objectif étant déjà réglé. */
function plusPres(cam: THREE.PerspectiveCamera, e: Ecran, pivot: number, L: number, P: number): number {
  let bas = 0.5, haut = 400;
  if (!tient(cam, e, pivot, haut, L, P)) return haut;
  for (let i = 0; i < 30; i++) {
    const m = (bas + haut) / 2;
    if (tient(cam, e, pivot, m, L, P)) haut = m; else bas = m;
  }
  return haut;
}

const ajustements = new Map<string, { d: number; dx: number; dy: number }>();
/**
 * Le cadrage de la table entière (grossissement 1) pour une bascule : la distance où elle tient juste dans sa place,
 * et le décalage du centre de l'image qui l'y centre (vue en perspective, son bord proche paraît plus grand).
 */
export function ajustement(cam: THREE.PerspectiveCamera, e: Ecran, pivot: number, L: number, P: number): { d: number; dx: number; dy: number } {
  const cle = [pivot.toFixed(3), e.W, e.H, e.zone.x, e.zone.y, e.zone.l, e.zone.h, L, P].join('|');
  const deja = ajustements.get(cle);
  if (deja) return deja;
  let dx = 0, dy = 0, d = 400;
  for (let i = 0; i < 4; i++) {
    objectif(cam, e, 0.01, 5000, dx, dy);
    d = plusPres(cam, e, pivot, L, P);
    const b = enveloppe(cam, e, pivot, d, L, P);
    if (!b) break;
    dx += e.zone.x + e.zone.l / 2 - (b.x0 + b.x1) / 2;
    dy += e.zone.y + e.zone.h / 2 - (b.y0 + b.y1) / 2;
  }
  objectif(cam, e, 0.01, 5000, dx, dy);
  d = plusPres(cam, e, pivot, L, P);
  const r = { d, dx, dy };
  if (ajustements.size > 400) ajustements.clear();
  ajustements.set(cle, r);
  return r;
}

/**
 * Garde la vue dans ses bornes : bascule entre la vue de dessus et celle du joueur, grossissement entre ZOOM_MIN et
 * ZOOM_MAX, et point visé sur la table ; au grossissement 1 ou moins, la table reste au centre.
 */
export function borner(v: Vue3d, L: number, P: number): Vue3d {
  const zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, v.zoom));
  const libre = Math.min(1, Math.max(0, 1 - 1 / zoom));
  const mx = (L / 2) * libre, mz = (P / 2) * libre;
  return {
    pivot: Math.min(PIVOT_JOUEUR, Math.max(0, v.pivot)),
    zoom,
    cx: Math.min(mx, Math.max(-mx, v.cx)),
    cz: Math.min(mz, Math.max(-mz, v.cz)),
  };
}

/** Pose la caméra pour une vue (objectif et place) ; rend la distance du point visé. */
export function poserCamera(cam: THREE.PerspectiveCamera, e: Ecran, v: Vue3d, L: number, P: number): number {
  const a = ajustement(cam, e, v.pivot, L, P), d = a.d / v.zoom;
  objectif(cam, e, Math.max(0.01, d * 0.02), d * 6 + 260, a.dx, a.dy);
  placer(cam, v.pivot, d, v.cx, v.cz);
  return d;
}

const A = new THREE.Matrix4(), S = new THREE.Matrix4(), F = new THREE.Matrix4();
/**
 * La matrice CSS (matrix3d, origine en haut à gauche) qui pose la table HTML, de Lt pixels de large, sur le dessus des
 * jetons de la scène vue par cam : un point (u, v) de la table tombe à l'écran là où la caméra voit le point
 * (u·k − L/2, HAUT_JETON, v·k − P/2) de la scène, avec k = L / Lt. o : coin de la toile dans la page ; b : coin de la
 * table avant sa transformation. La troisième ligne garde la matrice inversible (la page y retrouve les clics).
 */
export function matriceTable(cam: THREE.PerspectiveCamera, e: Ecran, o: { x: number; y: number }, b: { x: number; y: number }, Lt: number, L: number, P: number): number[] {
  const k = L / Lt;
  A.set(k, 0, 0, -L / 2, 0, 0, k, hautJeton, 0, k, 0, -P / 2, 0, 0, 0, 1);
  S.set(e.W / 2, 0, 0, e.W / 2 + o.x - b.x, 0, -e.H / 2, 0, e.H / 2 + o.y - b.y, 0, 0, 0, 0, 0, 0, 0, 1);
  F.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).premultiply(S).multiply(A);
  const m = F.elements;
  m[2] = 0; m[6] = 0; m[10] = 1; m[14] = 0;
  // Mise à l'échelle par un nombre positif (le signe de w compte), pour des nombres lisibles par la page.
  const n = Math.hypot(m[3], m[7], m[11], m[15]) || 1;
  return m.map((x, i) => (i % 4 === 2 ? x : x / n));
}

// ---------------------------------------------------------------- la scène

let rendu: THREE.WebGLRenderer | null = null;
let echec = false;
/** Qualité demandée (options.ts), régulateur de l'automatique (qualite3d.ts) et niveau en cours. */
let qualite: Qualite3d = 'auto';
let regulateur: Regulateur | null = null;
let niveau: Niveau = NIVEAUX[0]!;
let logiciel = false;
/** Le navigateur n'a pas de carte graphique pour la 3D : en automatique, le plateau 2D la remplace. */
export const sansCarte = (): boolean => logiciel;
/** Change la qualité (Options) ; sans effet si elle ne change pas. */
export function reglerQualite(q: Qualite3d): void {
  if (q === qualite && regulateur) return;
  qualite = q;
  // Choisie à la main, la 3D s'essaie même sans carte graphique.
  if (logiciel && q !== 'auto') echec = false;
  if (logiciel && q === 'auto') echec = true;
  const n = niveauDe(q);
  regulateur = new Regulateur(n ?? niveauGarde());
  regulateur.fini = n !== null;
  poserNiveau();
}
function poserNiveau(): void {
  niveau = NIVEAUX[regulateur?.niveau ?? 0]!;
  tailleToile = '';
  if (lune && lune.shadow.mapSize.x !== niveau.ombres) {
    lune.shadow.mapSize.set(niveau.ombres, niveau.ombres);
    lune.shadow.radius = niveau.ombres >= 2048 ? 5 : 2.5;
    lune.shadow.map?.dispose();
    lune.shadow.map = null;
  }
  ombresAJour = false;
  mesurer();
}
/** Ce qui bouge : jetons, effets, et l'image du sol derrière eux. */
const scene = new THREE.Scene();
/**
 * Le sol et ce qui y est posé pour toujours (place, lande, rochers), avec les ombres des jetons (29/12/2026). C'est ce
 * qui coûte le plus à la carte graphique, et rien n'y change tant que ni la caméra ni un jeton ne bouge : il est dessiné
 * dans une image gardée (imageSol), que chaque image de la scène reprend telle quelle. Les flammes, elles, vacillent
 * toujours : l'image garde pour chaque pixel la part de lumière qui vient des feux, et la règle à leur force du moment.
 */
const sceneSol = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400);
const tables = new Map<number, THREE.Group | 'chargement'>();
let tableActive: THREE.Group | null = null;
const reduit = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Un feu de camp hors du cadre : sa lumière dans chaque scène (et sa force dans l'image gardée du sol), sa place, sa force au repos et le camp qu'il éclaire (bas : le vôtre). */
interface Feu { lumieres: THREE.PointLight[]; cuite: number; x: number; y: number; z: number; force: number; graine: number; camp: 'bas' | 'haut'; vif: number }
const feux: Feu[] = [];

function creerRendu(): THREE.WebGLRenderer | null {
  if (echec) return null;
  if (rendu) return rendu;
  try {
    const toile = document.createElement('canvas');
    toile.className = 'toile-3d';
    // Le rendu partiel de la page (morph.ts) ne la retire pas : elle n'est pas dans le HTML écrit par le rendu.
    toile.setAttribute('data-hors-rendu', '');
    toile.setAttribute('aria-hidden', 'true');
    rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, alpha: false, powerPreference: 'high-performance' });
    const gl = rendu.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
    logiciel = sansCarteGraphique(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? ''));
    if (logiciel && qualite === 'auto') {
      // Dessinée par le processeur, la scène prendrait une seconde par image : le plateau 2D, lui, reste fluide.
      echec = true;
      rendu.forceContextLoss();
      rendu.dispose();
      rendu = null;
      return null;
    }
    rendu.setClearColor(BRUME, 0);
    rendu.shadowMap.enabled = true;
    rendu.shadowMap.type = THREE.PCFShadowMap;
    rendu.toneMapping = THREE.ACESFilmicToneMapping;
    rendu.toneMappingExposure = 1.3;
    toile.addEventListener('webglcontextlost', (e) => { e.preventDefault(); });
    construireMonde();
  } catch {
    echec = true;
    rendu = null;
  }
  return rendu;
}

/** Un bruit doux (valeurs entre −1 et 1), pour le vacillement des flammes. */
function bruit(t: number, graine: number): number {
  const h = (n: number) => { const s = Math.sin(n * 127.1 + graine * 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
  const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f);
  return h(i) * (1 - u) + h(i + 1) * u;
}

/**
 * La lande autour de la place : terre sombre, herbe rase et boue, en une toile de 512 pixels qui se répète tous les
 * LANDE cases ; ses teintes sont celles du bord du décor (decor.ts), qui s'y fond. La brume cache la répétition.
 */
const LANDE = 8;
function textureLande(): THREE.CanvasTexture {
  const l = 512, c = document.createElement('canvas');
  c.width = c.height = l;
  const g = c.getContext('2d')!, img = g.createImageData(l, l);
  let graine = 41;
  const alea = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
  const tables: Float32Array[] = [];
  for (let P = 1; P <= l; P *= 2) tables[P] = Float32Array.from({ length: P * P }, () => alea() * 2 - 1);
  const doux = (x: number, y: number, P: number) => {
    const t = tables[P]!, m = P - 1;
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const i0 = i & m, j0 = j & m, i1 = (i0 + 1) & m, j1 = (j0 + 1) & m;
    return (t[j0 * P + i0]! * (1 - u) + t[j0 * P + i1]! * u) * (1 - v) + (t[j1 * P + i0]! * (1 - u) + t[j1 * P + i1]! * u) * v;
  };
  const fbm = (x: number, y: number, depart: number, octaves: number) => {
    let somme = 0, poids = 0.5, s = depart;
    for (let o = 0; o < octaves; o++) { somme += doux(x / s, y / s, l / s) * poids; poids *= 0.5; s /= 2; }
    return somme;
  };
  for (let y = 0; y < l; y++) for (let x = 0; x < l; x++) {
    const herbe = Math.max(0, Math.min(1, fbm(x, y, 128, 4) * 1.8 + 0.35)), grain = fbm(x + 50, y + 70, 8, 3);
    const boue = Math.max(0, fbm(x + 300, y + 11, 64, 3) - 0.18) * 2;
    const k = 1 + grain * 0.35 - boue * 0.4;
    const o = (y * l + x) * 4;
    img.data[o] = Math.round((45 * (1 - herbe) + 50 * herbe) * k);
    img.data[o + 1] = Math.round((39 * (1 - herbe) + 58 * herbe) * k);
    img.data[o + 2] = Math.round((31 * (1 - herbe) + 36 * herbe) * k);
    img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = ANISOTROPIE;
  t.repeat.set(SOL / LANDE, SOL / LANDE);
  return t;
}

/** Taille du sol, en cases (il se perd dans la brume bien avant son bord). */
const SOL = 400;
/**
 * Une matière du sol, mate, qui écrit à la place de son opacité la part de sa lumière venue des feux de camp (voir
 * sceneSol). `bord` : la place se fond dans la lande à son bord (l'opacité du décor dit où).
 */
function matiereSol(o: THREE.MeshLambertMaterialParameters, bord: THREE.Texture | null = null): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial(o);
  m.customProgramCacheKey = () => `sol${bord ? '-bord' : ''}`;
  m.onBeforeCompile = (p) => {
    p.fragmentShader = p.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 feux = vec3(0.);
      for (int i = 0; i < ${FEUX}; i++) {
        IncidentLight l;
        getPointLightInfo(pointLights[i], geometryPosition, l);
        feux += saturate(dot(normal, l.direction)) * l.color;
      }
      feux *= BRDF_Lambert(diffuseColor.rgb);
      gl_FragColor = vec4(outgoingLight, clamp(dot(feux, vec3(1.)) / max(1e-5, dot(outgoingLight, vec3(1.))), 0., 1.));`);
    if (!bord) return;
    p.uniforms.lande = { value: bord };
    p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLande;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvLande = position.xy / ${LANDE.toFixed(1)};`);
    p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D lande; varying vec2 vLande;')
      .replace('#include <map_fragment>', `#include <map_fragment>
      float dansPlace = diffuseColor.a;
      if (dansPlace < .999) { diffuseColor.rgb = mix(texture2D(lande, vLande).rgb, diffuseColor.rgb, dansPlace); diffuseColor.a = 1.; }`)
      .replace('#include <normal_fragment_maps>', `vec3 aPlat = normal;
      #include <normal_fragment_maps>
      normal = normalize(mix(aPlat, normal, dansPlace));`);
  };
  return m;
}
/** Feux de camp : les premières lumières ponctuelles de la scène du sol. */
const FEUX = 2;

let matiereLande: THREE.MeshLambertMaterial | null = null;
/**
 * La lande autour d'une place de l × h cases, percée à cet endroit : la place, opaque, fait elle-même le mélange à son
 * bord, et aucun pixel du sol n'est peint deux fois.
 */
function lande(l: number, h: number): THREE.Mesh {
  matiereLande ??= matiereSol({ map: textureLande() });
  const s = new THREE.Shape(), trou = new THREE.Path(), d = SOL / 2;
  s.moveTo(-d, -d); s.lineTo(d, -d); s.lineTo(d, d); s.lineTo(-d, d); s.closePath();
  trou.moveTo(-l / 2, -h / 2); trou.lineTo(-l / 2, h / 2); trou.lineTo(l / 2, h / 2); trou.lineTo(l / 2, -h / 2); trou.closePath();
  s.holes.push(trou);
  const g = new THREE.ShapeGeometry(s), pos = g.attributes.position!, uv = g.attributes.uv!;
  // La toile de la lande se répète tous les LANDE cases, comme sur un plan entier.
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / SOL + 0.5, pos.getY(i) / SOL + 0.5);
  const m = new THREE.Mesh(g, matiereLande);
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  return m;
}

/**
 * Les pentes du relief du décor, calculées une fois pour toutes dans une texture de normales (repère de l'objet). Le
 * relief lui-même (bumpMap) coûtait trois lectures et des dérivées par pixel, à chaque image.
 */
function texturePentes(relief: HTMLCanvasElement): THREE.Texture {
  const r = rendu!, h = new THREE.CanvasTexture(relief);
  h.generateMipmaps = false;
  h.minFilter = THREE.LinearFilter;
  const cible = new THREE.WebGLRenderTarget(relief.width, relief.height, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: ANISOTROPIE });
  const mat = new THREE.ShaderMaterial({
    uniforms: { h: { value: h }, pas: { value: new THREE.Vector2(1 / relief.width, 1 / relief.height) }, force: { value: FORCE_RELIEF } },
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D h; uniform vec2 pas; uniform float force; varying vec2 u;
      float a(float x, float y){ return texture2D(h, u + vec2(x, y) * pas).r; }
      void main(){ vec3 n = normalize(vec3((a(-1., 0.) - a(1., 0.)) * force, (a(0., -1.) - a(0., 1.)) * force, 1.)); gl_FragColor = vec4(n * .5 + .5, 1.); }`,
    depthTest: false, depthWrite: false, toneMapped: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), s = new THREE.Scene();
  quad.frustumCulled = false;
  s.add(quad);
  const avantCible = r.getRenderTarget(), ombres = r.shadowMap.needsUpdate;
  r.setRenderTarget(cible);
  r.render(s, new THREE.Camera());
  r.setRenderTarget(avantCible);
  r.shadowMap.needsUpdate = ombres;
  h.dispose(); mat.dispose(); quad.geometry.dispose();
  return cible.texture;
}
/** Force du relief du décor, et finesse des textures du sol vues de biais (au-delà de 4, l'œil ne voit rien, la carte graphique si). */
const FORCE_RELIEF = 1.0, ANISOTROPIE = 4;
let lune: THREE.DirectionalLight | null = null;
export const lueursDesCoups: THREE.PointLight[] = [];

/**
 * Le monde, la nuit (éclairage refait le 19/12/2026) : la lande et sa brume ; la lune, froide, qui porte les ombres ;
 * le ciel et le sol, qui débouchent les ombres sans les effacer ; une lumière chaude et douce au-dessus de la place,
 * pour qu'elle reste plus claire que la lande ; un feu de camp derrière chaque camp, hors du cadre.
 */
function construireMonde(): void {
  sceneSol.fog = new THREE.Fog(BRUME, 14, 40);
  // Les feux de camp, hors du cadre : derrière la terrasse de chaque camp, un peu de côté. Avant toute autre lumière
  // ponctuelle (matiereSol compte sur les deux premières).
  const places: [number, number, number, number, 'bas' | 'haut'][] = [[-2.6, 1.5, 9.6, 78, 'bas'], [2.4, 1.5, -9.6, 78, 'haut']];
  places.forEach(([x, y, z, force, camp], i) => feux.push({ lumieres: [], cuite: 1, x, y, z, force, graine: i * 7.3 + 1, camp, vif: 1 }));
  // Les deux scènes ont le même éclairage ; seul le sol reçoit des ombres.
  for (const s of [scene, sceneSol]) {
    s.add(new THREE.AmbientLight('#cdd5e6', 0.18));
    s.add(new THREE.HemisphereLight('#8090b4', '#2c2219', 0.88));
    const l = new THREE.DirectionalLight('#c6d2f2', 1.2);
    l.position.set(-8, 15, -9);
    s.add(l, l.target);
    // La place : une grande lumière douce, un peu chaude, presque à la verticale.
    const place = new THREE.SpotLight('#ffe3bf', 450, 0, 0.55, 0.9, 2);
    place.position.set(0, 15, 1.2);
    s.add(place, place.target);
    for (const f of feux) {
      const lumiere = new THREE.PointLight('#ff9a52', f.force, 18, 1.6);
      lumiere.position.set(f.x, f.y, f.z);
      s.add(lumiere);
      f.lumieres.push(lumiere);
    }
    if (s === scene) continue;
    lune = l;
    l.castShadow = true;
    Object.assign(l.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 50 });
    l.shadow.mapSize.set(niveau.ombres, niveau.ombres);
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = 0.02;
    l.shadow.radius = niveau.ombres >= 2048 ? 5 : 2.5;
  }
  // Deux lueurs éteintes, pour les coups des attaques (attaques3d.ts), sur le sol : posées dès le début, car changer le
  // nombre de lumières fait refaire tous les programmes de la carte graphique (la partie se figeait à l'arrivée des effets).
  for (let k = 0; k < 2; k++) {
    const l = new THREE.PointLight('#ffffff', 0, 7, 2);
    l.position.set(0, -50, 0);
    sceneSol.add(l);
    lueursDesCoups.push(l);
  }
  sceneSol.add(porteurs);
  // Les ombres ne se recalculent que quand un jeton bouge (image(), ombresAJour).
  rendu!.shadowMap.autoUpdate = false;
  // Les places de la scène sont mises à jour une fois par image, par image() ou par l'extension.
  scene.matrixWorldAutoUpdate = false;
  scene.add(fondSol);
}

/** L'image gardée du sol, et le fond de la scène qui la montre. */
let imageSol: THREE.WebGLRenderTarget | null = null;
const reglagesSol = { sol: { value: null as THREE.Texture | null }, taille: { value: new THREE.Vector2(1, 1) }, bas: { value: 1 }, haut: { value: 1 } };
const fondSol = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: reglagesSol,
  vertexShader: 'void main(){ gl_Position = vec4(position.xy, 1., 1.); }',
  // La part des feux (canal alpha) suit leur force : celui du bas en bas de l'image, celui du haut en haut.
  fragmentShader: `uniform sampler2D sol; uniform vec2 taille; uniform float bas; uniform float haut;
    void main(){ vec2 u = gl_FragCoord.xy / taille; vec4 c = texture2D(sol, u); gl_FragColor = vec4(c.rgb * (1. + c.a * (mix(bas, haut, smoothstep(.35, .7, u.y)) - 1.)), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  depthTest: false, depthWrite: false,
}));
fondSol.frustumCulled = false;
fondSol.renderOrder = -1000;
fondSol.raycast = () => {};
/** Les jetons dans la scène du sol : invisibles, ils n'y portent que leur ombre. */
const porteurs = new THREE.Group();
const INVISIBLE = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
function suivrePorteurs(): void {
  while (porteurs.children.length > corps.children.length) porteurs.remove(porteurs.children[porteurs.children.length - 1]!);
  corps.children.forEach((c, i) => {
    let m = porteurs.children[i] as THREE.Mesh | undefined;
    if (!m) { m = new THREE.Mesh((c as THREE.Mesh).geometry, INVISIBLE); m.castShadow = true; m.matrixAutoUpdate = false; porteurs.add(m); }
    m.geometry = (c as THREE.Mesh).geometry;
    m.visible = c.visible;
    m.matrix.copy(c.matrixWorld);
    m.matrixWorldNeedsUpdate = true;
  });
}
/** Dessine le sol dans son image, à la force du moment des feux. */
function dessinerSol(): void {
  if (!rendu || !imageSol) return;
  if (!ombresAJour) { suivrePorteurs(); rendu.shadowMap.needsUpdate = true; ombresAJour = true; }
  for (const f of feux) { f.cuite = Math.max(1e-3, f.lumieres[1]!.intensity); }
  rendu.setRenderTarget(imageSol);
  rendu.render(sceneSol, camera);
  rendu.setRenderTarget(null);
}

/**
 * Les feux vacillent (leur force) ; celui du camp dont c'est le tour brûle plus fort (vif, qui
 * rejoint sa valeur en douceur). Rend la force moyenne (1 au repos).
 */
function vaciller(t: number, campDuTour: 'bas' | 'haut' | null): number {
  let total = 0;
  for (const b of feux) {
    const k = reduit ? 0.25 : 1;
    const n1 = bruit(t * 2.1, b.graine), n2 = bruit(t * 7.3, b.graine + 3);
    const voulu = campDuTour === null ? 1 : campDuTour === b.camp ? 1.45 : 0.75;
    b.vif += (voulu - b.vif) * 0.06;
    const f = 1 + k * (0.18 * n1 + 0.09 * n2);
    for (const l of b.lumieres) l.intensity = b.force * f * b.vif;
    total += f;
  }
  return total / Math.max(1, feux.length);
}


/** Rectangle à coins arrondis, centré. */
function rectangleArrondi(l: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape(), x = -l / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + l - r, y); s.quadraticCurveTo(x + l, y, x + l, y + r);
  s.lineTo(x + l, y + h - r); s.quadraticCurveTo(x + l, y + h, x + l - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/**
 * Le décor d'un nombre de rangées (decor.ts) posé au sol, la table HTML tombant sur ses dalles, avec ce qui l'entoure
 * en relief : des rochers dans la lande et trois menhirs au loin, derrière le camp du haut. Construit à plat, puis
 * couché dans la scène (y en haut, z vers le joueur).
 */
async function construireTable(rangees: number): Promise<THREE.Group> {
  // Laisser la page respirer avant de dessiner le décor (un quart de seconde de calcul).
  await new Promise((ok) => setTimeout(ok, 0));
  const d = dessinerDecor(rangees, { px: 96, marge: 4 });
  const couleur = new THREE.CanvasTexture(d.couleur);
  couleur.colorSpace = THREE.SRGBColorSpace;
  couleur.anisotropy = ANISOTROPIE;
  const g = new THREE.Group();
  // Mat (MeshLambertMaterial) : la pierre et la terre ne brillent pas, et la matière d'avant (MeshStandardMaterial, un
  // reflet calculé par lumière et par pixel) coûtait à elle seule plus de la moitié de l'image.
  const matiere = { map: couleur, normalMap: texturePentes(d.relief), normalMapType: THREE.ObjectSpaceNormalMap };
  const sol = lande(d.largeur, d.hauteur);
  const place = new THREE.Mesh(new THREE.PlaneGeometry(d.largeur, d.hauteur), matiereSol(matiere, (sol.material as THREE.MeshLambertMaterial).map));
  place.rotation.x = -Math.PI / 2;
  place.receiveShadow = true;
  g.add(sol, place);
  g.add(rochers(rangees), menhirs(rangees));
  // Rien de tout cela ne bouge : ses places sont calculées une fois.
  g.traverse((o) => { o.updateMatrix(); o.matrixAutoUpdate = false; });
  // Les programmes de la carte graphique se préparent pendant que le plateau 2D est encore là (ils figeaient la première image).
  await preparer(g, sceneSol);
  return g;
}

/** Prépare les programmes des matières d'un groupe (hors de la scène), sans figer la page quand le navigateur le permet. */
export async function preparer(g: THREE.Object3D, dans: THREE.Scene = scene): Promise<void> {
  const attente = new Promise((ok) => setTimeout(ok, 4000));
  try { await Promise.race([rendu?.compileAsync(g, camera, dans), attente]); } catch { /* ils se feront à la première image */ }
}

/** Une pierre brute : un icosaèdre bosselé, toujours le même pour une même graine. */
function pierreBrute(graine: number): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, 1), pos = geo.attributes.position, h = (n: number) => { const x = Math.sin(n * 91.7 + graine * 13.1) * 43758.5; return x - Math.floor(x); };
  for (let i = 0; i < pos.count; i++) {
    const k = 0.78 + h(Math.round(pos.getX(i) * 7) * 3 + Math.round(pos.getY(i) * 7) * 5 + Math.round(pos.getZ(i) * 7) * 11) * 0.38;
    pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) * k, pos.getZ(i) * k);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Rochers dans la lande, autour de la place, jamais sur elle ni sur les terrasses ; plus gros et plus hauts au loin. */
function rochers(rangees: number): THREE.InstancedMesh {
  const { L, P } = tailleTable(rangees), n = 70;
  const m = new THREE.InstancedMesh(pierreBrute(3), matiereSol({ color: '#6b665c', flatShading: true }), n);
  let graine = 17;
  const alea = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
  const o = new THREE.Object3D();
  let k = 0;
  for (let essai = 0; essai < 2000 && k < n; essai++) {
    const x = (alea() - 0.5) * (L + 14), z = (alea() - 0.5) * (P + 14);
    const dx = Math.max(0, Math.abs(x) - L / 2), dz = Math.max(0, Math.abs(z) - P / 2), d = Math.hypot(dx, dz);
    if (d < 1.1) continue;
    // Devant le camp du bas (côté caméra), seulement des cailloux : rien ne doit cacher les bâtiments du joueur.
    const proche = z > P / 2;
    const taille = (0.07 + alea() * 0.18) * (proche ? 0.7 : 1 + Math.min(2.6, d * 0.45));
    o.position.set(x, taille * 0.08, z);
    o.rotation.set(alea() * 0.6, alea() * Math.PI * 2, alea() * 0.6);
    o.scale.set(taille * (1 + alea() * 0.6), taille * (0.45 + alea() * 0.35), taille);
    o.updateMatrix();
    m.setMatrixAt(k++, o.matrix);
  }
  m.count = k;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** Trois menhirs au loin, derrière le camp du haut : de la profondeur, et de longues ombres sous la lune. */
function menhirs(rangees: number): THREE.Group {
  const { L, P } = tailleTable(rangees), g = new THREE.Group();
  const mat = matiereSol({ color: '#4d4a45', flatShading: true });
  for (const [x, z, h, a] of [[-L / 2 - 1.6, -P / 2 - 2.2, 2.2, 0.2], [L / 2 + 2.3, -P / 2 - 1.4, 1.6, -0.35], [L / 2 + 3.4, -P / 2 - 3.2, 2.6, 0.5]] as const) {
    const geo = pierreBrute(x * 3 + z);
    const menhir = new THREE.Mesh(geo, mat);
    menhir.scale.set(0.32, h / 2, 0.22);
    menhir.position.set(x, h / 2 - 0.12, z);
    menhir.rotation.set(0.04, a, -0.05);
    menhir.castShadow = true;
    menhir.receiveShadow = true;
    g.add(menhir);
  }
  return g;
}


// ---------------------------------------------------------------- corps des jetons

export type Forme = 'disque' | 'ecu' | 'batiment' | `large-${number}`;
const formes = new Map<Forme, THREE.ExtrudeGeometry>();

/** Le contour d'un jeton, dans les unités de son dessin (jetons.ts : 100 de large ; 100 × n pour un pion large). */
function geometrie(forme: Forme): THREE.ExtrudeGeometry {
  const deja = formes.get(forme);
  if (deja) return deja;
  let s: THREE.Shape, l = 100, h = 100;
  if (forme === 'disque') {
    s = new THREE.Shape();
    s.absarc(0, 0, 48, 0, Math.PI * 2, false);
  } else if (forme === 'ecu') {
    const a = 2, k = (100 - 2 * a) / 100;
    const pts = [[0, 0], [100, 0], [100, 48], [93, 70], [76, 87], [50, 100], [24, 87], [7, 70], [0, 48]].map(([x, y]) => new THREE.Vector2(a + x * k - 50, a + y * k - 50));
    s = new THREE.Shape(pts);
  } else if (forme === 'batiment') {
    h = 68;
    s = rectangleArrondi(96, 64, 15.5);
  } else {
    const n = Number(forme.slice(6));
    l = 100 * n;
    s = rectangleArrondi(l - 4, 96, 17);
  }
  // Extrusion vers le bas : le dessus du jeton à y = HAUT_JETON, son pied sur la table (y = 0) ; le contour suit le
  // dessin (y du dessin vers le joueur).
  const g = new THREE.ExtrudeGeometry(s, { depth: hautJeton, bevelEnabled: false, curveSegments: 40 });
  g.rotateX(Math.PI / 2);
  g.translate(0, hautJeton, 0);
  g.userData = { l, h };
  formes.set(forme, g);
  return g;
}

const CHAPEAU = new THREE.MeshLambertMaterial({ color: NUIT });
export const TRANCHES = {
  bas: new THREE.MeshLambertMaterial({ color: TRANCHE_BAS }),
  haut: new THREE.MeshLambertMaterial({ color: TRANCHE_HAUT }),
};
const corps = new THREE.Group();
scene.add(corps);
/** Matières communes à plusieurs jetons : jamais libérées avec l'un d'eux. */
export const PARTAGEES = new Set<THREE.Material>([CHAPEAU, TRANCHES.bas, TRANCHES.haut]);
/**
 * Retire un corps ou une ancre et libère ce qu'une extension y a mis (face peinte, matières clonées, effets) : retirés
 * seulement, ils restaient dans la carte graphique (relecture du 22/12/2026). La géométrie du corps est commune.
 */
function jeter(o: THREE.Object3D): void {
  o.removeFromParent();
  o.traverse((x) => {
    const m = x as THREE.Mesh;
    if (x !== o) m.geometry?.dispose();
    for (const mat of [m.material].flat()) if (mat && !PARTAGEES.has(mat)) mat.dispose();
  });
}
const viderGroupe = (g: THREE.Group) => { for (const o of [...g.children]) jeter(o); };
/** Une ancre par jeton, à sa place, à l'échelle de sa largeur : les effets d'une extension s'y posent. */
const ancres = new THREE.Group();
scene.add(ancres);

/**
 * Un jeton de la scène, tel qu'une extension (la maquette, demande de Julian du 21/12/2026 : les effets des mots-clés
 * en 3D, comme dans la toute première maquette) le reçoit à chaque image, après que les corps ont suivi la page.
 * `corps` est posé à plat sur la table à chaque image : l'extension peut le lever, l'incliner, le grossir, changer ses
 * matières. `ancre` est à sa place, à l'échelle de sa largeur (1 = la largeur du jeton) ; `haut` est son épaisseur et
 * `pas` le pas d'une case, dans cette unité.
 */
/**
 * `opacite` : celle que la page donne au jeton (0,3 pour un pion pris en main, estompé tant que son double est en l'air).
 * `version` change quand la page a changé (rendu, dessin d'un jeton) : ce qu'on y a lu est à relire.
 * `pixels` : sa largeur à l'écran, en pixels de la toile, 0 s'il est hors de la vue (la taille de sa face peinte en dépend).
 */
export interface Jeton3d { el: HTMLElement; forme: Forme; camp: 'bas' | 'haut'; corps: THREE.Mesh; ancre: THREE.Group; haut: number; pas: number; unite: number; opacite: number; pixels: number; version: number }
/**
 * Une extension, appelée avant chaque image dessinée (et seulement alors : `dt` est le temps depuis son dernier appel).
 * Elle rend true si des objets qu'elle anime portent une ombre qui bouge (les ombres sont alors recalculées, 15 fois
 * par seconde au plus).
 */
export type Extension3d = (s: number, dt: number, jetons: Jeton3d[]) => boolean | void;
let extension: Extension3d | null = null;
/** L'extension a-t-elle besoin de toutes les images (un geste, une apparition) ? Sinon, celles des feux lui suffisent. */
let enMouvement: () => boolean = () => true;
/**
 * Branche (ou retire) une extension. Rend la scène. Allègement du 22/12/2026 (demande de Julian : « Allège les effets 3D
 * pour qu'ils ne redessinent que si besoin ») : la scène n'est plus redessinée à chaque image tant que l'extension est
 * là, mais à chaque image seulement quand `mouvement()` le demande ; sinon au rythme du vacillement des feux (30 images
 * par seconde au plus), ou quand la vue ou un jeton bouge, comme sans extension.
 * Les corps des jetons et leurs ancres sont refaits : une extension change leurs matières et leur ajoute des objets
 * (la face peinte des effets 3D), qui ne doivent pas rester quand elle s'en va.
 */
export function etendre(f: Extension3d | null, mouvement: () => boolean = () => true): THREE.Scene {
  if (f !== extension) { viderGroupe(corps); viderGroupe(ancres); }
  extension = f;
  enMouvement = mouvement;
  jetons = [];
  opaciteVoile = '';
  sale = true;
  ombresAJour = false;
  return scene;
}

interface Releve { forme: Forme; camp: 'bas' | 'haut'; x: number; y: number; l: number; h: number; el: HTMLElement; mv: Mouvement; empreinte: string; ombre: Mouvement | null; mobile: number }
interface Mouvement { dx: number; dy: number; k: number; opacite: number }
const IMMOBILE: Mouvement = { dx: 0, dy: 0, k: 1, opacite: 1 };

/** Place d'un élément dans la table HTML, sans sa transformation (offsetLeft, offsetTop). */
function boite(el: HTMLElement, table: HTMLElement): { x: number; y: number; l: number; h: number } | null {
  let x = 0, y = 0, e: HTMLElement | null = el;
  while (e && e !== table) {
    x += e.offsetLeft; y += e.offsetTop;
    e = e.offsetParent as HTMLElement | null;
  }
  return e === table ? { x, y, l: el.offsetWidth, h: el.offsetHeight } : null;
}

/** Les jetons de la page : pions (et Empereurs) du plateau, bâtiments des niches. */
function relever(table: HTMLElement): Releve[] {
  const liste: Releve[] = [];
  for (const el of table.querySelectorAll<HTMLElement>('.plateau > .pion')) {
    const b = boite(el, table);
    if (!b) continue;
    const n = Math.round(b.l / Math.max(1, b.h));
    const forme: Forme = el.classList.contains('empereur') ? 'ecu' : el.classList.contains('large') ? `large-${Math.max(2, n)}` : 'disque';
    liste.push({ ...b, forme, camp: el.classList.contains('lui') ? 'haut' : 'bas', el, mv: IMMOBILE, empreinte: '', ombre: null, mobile: 0 });
  }
  for (const el of table.querySelectorAll<HTMLElement>('.rangee-batiments .emplacement.occupe')) {
    const b = boite(el, table);
    if (b) liste.push({ x: b.x, y: b.y + (b.h - b.l * 0.68) / 2, l: b.l, h: b.l * 0.68, forme: 'batiment', camp: el.classList.contains('lui') ? 'haut' : 'bas', el, mv: IMMOBILE, empreinte: '', ombre: null, mobile: 0 });
  }
  return liste;
}

/** Le déplacement et l'échelle que la page donne en ce moment à un jeton (glissement, survol, apparition). */
function mouvement(el: HTMLElement): Mouvement {
  const st = getComputedStyle(el);
  let dx = 0, dy = 0, k = 1;
  if (st.translate && st.translate !== 'none') {
    const [a, b] = st.translate.split(' ');
    dx += parseFloat(a) || 0; dy += parseFloat(b ?? '0') || 0;
  }
  if (st.transform && st.transform !== 'none') {
    const m = new DOMMatrixReadOnly(st.transform);
    dx += m.e; dy += m.f; k *= Math.hypot(m.a, m.b);
  }
  if (st.scale && st.scale !== 'none') k *= parseFloat(st.scale) || 1;
  return { dx, dy, k, opacite: st.visibility === 'hidden' ? 0 : parseFloat(st.opacity) };
}

/**
 * Un jeton estompé (pion pris en main) est caché : ses matières sont communes à tous les jetons. Une extension, qui
 * habille chaque corps de ses propres matières, le montre estompé (sans quoi le pion pris disparaissait du plateau).
 */
function visibleA(o: number): boolean {
  return o > (extension ? 0.02 : 0.35);
}

/**
 * Lit où en est chaque jeton de la page (glissement, survol, opacité). `bouge` : l'un a bougé ; `ombre` : assez pour que
 * son ombre change (un jeton survolé ou choisi grossit de 5 % : redessiner tout le sol pour cela figeait l'image à
 * chaque survol, 30/12/2026). `tous` : tous les jetons, sinon seulement ceux qui viennent de bouger (lire le style de chaque jeton à chaque image coûte cher).
 */
function lireMouvements(liste: Releve[], tous: boolean, t: number): { bouge: boolean; ombre: boolean } {
  let bouge = false, ombre = false;
  for (const r of liste) {
    if (!tous && r.mobile < t) continue;
    r.mv = mouvement(r.el);
    const e = `${r.mv.opacite.toFixed(2)}:${Math.round(r.x + r.mv.dx)},${Math.round(r.y + r.mv.dy)},${(r.l * r.mv.k).toFixed(1)}`;
    if (e === r.empreinte) continue;
    r.empreinte = e; r.mobile = t + 200; bouge = true;
    // Au repos, l'ombre retombe juste ; en mouvement, elle suit à 6 % de la largeur du jeton près.
    const o = r.ombre, m = r.mv, repos = Math.abs(m.dx) + Math.abs(m.dy) < 0.5 && Math.abs(m.k - 1) < 0.01, tolere = repos ? 0.01 : 0.06;
    if (!o || visibleA(o.opacite) !== visibleA(m.opacite) || Math.hypot(o.dx - m.dx, o.dy - m.dy) > r.l * tolere || Math.abs(o.k - m.k) > (repos ? 0.02 : 0.12)) { r.ombre = m; ombre = true; }
  }
  return { bouge, ombre };
}

/** Pose les corps 3D (et les ancres des effets) là où sont les jetons de la page. */
function poserCorps(liste: Releve[], Lt: number, L: number, P: number): void {
  while (corps.children.length > liste.length) jeter(corps.children[corps.children.length - 1]!);
  while (ancres.children.length > liste.length) jeter(ancres.children[ancres.children.length - 1]!);
  const k = L / Lt;
  liste.forEach((r, i) => {
    let m = corps.children[i] as THREE.Mesh | undefined;
    if (!m) { m = new THREE.Mesh(geometrie('disque'), [CHAPEAU, TRANCHES.bas]); corps.add(m); }
    const g = geometrie(r.forme), mv = r.mv;
    m.geometry = g;
    if (Array.isArray(m.material)) m.material[1] = TRANCHES[r.camp];
    m.visible = visibleA(mv.opacite);
    const cx = r.x + r.l / 2 + mv.dx, cy = r.y + r.h / 2 + mv.dy;
    m.position.set(cx * k - L / 2, 0, cy * k - P / 2);
    const e = ((r.l * k) / g.userData.l) * mv.k;
    m.scale.set(e, 1, e);
    m.rotation.set(0, 0, 0);
    let a = ancres.children[i] as THREE.Group | undefined;
    if (!a) { a = new THREE.Group(); ancres.add(a); }
    a.position.copy(m.position);
    a.scale.setScalar(Math.max(1e-6, e * g.userData.l));
    a.visible = m.visible;
  });
}

// ---------------------------------------------------------------- branchement à la page

let partieActive: HTMLElement | null = null, cadreActif: HTMLElement | null = null, tableHtml: HTMLElement | null = null;
let rangeesActives = 0;
let observateur: ResizeObserver | null = null;
/** Change à chaque changement de la table de la page (rendu, dessin d'un jeton, classe) : tout ce qu'on y a lu est à relire. */
let versionPage = 0, versionRelevee = -1;
const observateurTable = typeof MutationObserver === 'function' ? new MutationObserver((notes) => {
  let relire = false, bouge = false;
  for (const n of notes) {
    const el = n.target as HTMLElement;
    // Une case qui s'éclaire, la table posée par la caméra, le voile des feux : rien à relire sur les jetons.
    if (n.type === 'attributes' && (el === tableHtml || el === voile || el.classList.contains('case'))) continue;
    // Une classe posée sur un jeton (choisi, visé, estompé) peut le faire bouger, elle ne change pas son dessin.
    if (n.type === 'attributes' && n.attributeName === 'class' && el.matches('.pion, .emplacement')) bouge = true;
    else relire = true;
  }
  if (relire) versionPage++;
  if (relire || bouge) reveiller();
}) : null;
let tableObservee: HTMLElement | null = null;
/** Les jetons vont peut-être bouger : leur style est relu à l'image suivante. */
function reveiller(): void { derniereLecture = 0; }
let boucle = 0;
let releves: Releve[] = [];
/** Vue voulue (commandes) et vue montrée, qui la rejoint en douceur. */
let but: Vue3d = { ...VUE_DEPART }, vue: Vue3d = { ...VUE_DEPART };
let ecran: Ecran | null = null;
let derniereMatrice = '';
let Lt = 1000;

/**
 * Le plateau 3D est-il prêt pour ce nombre de rangées ? Crée le rendu WebGL au premier appel (false pour de bon s'il
 * échoue : le 2D reste) et charge la table (relancer est rappelé quand elle est prête). À appeler avant de mettre la
 * classe plateau-3d sur la racine.
 */
export function disponible(rangees: number, relancer: () => void): boolean {
  if (!regulateur) reglerQualite(qualite);
  if (!creerRendu()) return false;
  const t = tables.get(rangees);
  if (t === undefined) {
    tables.set(rangees, 'chargement');
    construireTable(rangees).then((g) => { tables.set(rangees, g); relancer(); }, () => { tables.delete(rangees); echec = true; relancer(); });
    return false;
  }
  if (t === 'chargement') return false;
  if (t !== tableActive) {
    if (tableActive) sceneSol.remove(tableActive);
    sceneSol.add(t);
    solAJour = false;
    tableActive = t;
  }
  if (rangees !== rangeesActives) {
    rangeesActives = rangees;
    ombresAJour = false;
    but = { ...vueDepart }; vue = { ...vueDepart };
  }
  return true;
}

/** Le 3D cesse (option coupée, écran sans plateau) : la toile quitte la page, la boucle s'arrête. */
export function detacher(): void {
  observateur?.disconnect();
  observateur = null;
  observateurTable?.disconnect();
  tableObservee = null;
  mesures = [];
  partieActive = cadreActif = tableHtml = null;
  cancelAnimationFrame(boucle);
  boucle = 0;
  rendu?.domElement.remove();
  voile?.remove();
  voile = null;
  derniereMatrice = '';
  tailleToile = '';
}

/**
 * Pose la 3D derrière la partie qui vient d'être rendue (le rendu réécrit la page : la toile, gardée d'un rendu à
 * l'autre, y est remise), branche les commandes de la caméra et lance la boucle d'images.
 */
export function brancher(partie: HTMLElement, cadre: HTMLElement, table: HTMLElement): void {
  if (!rendu || !tableActive) return;
  const toile = rendu.domElement;
  if (toile.parentElement !== partie) partie.prepend(toile);
  const nouvellePartie = partie !== partieActive;
  partieActive = partie; cadreActif = cadre; tableHtml = table;
  // Les mesures de la page ne sont reprises que si elle a vraiment changé de taille ou de morceaux : les relire à chaque
  // rendu forçait la mise en page au milieu de chaque clic.
  const morceaux = [partie, ...MORCEAUX.map((m) => partie.querySelector<HTMLElement>(m))];
  const aMesurer = !ecran || table !== tableObservee || morceaux.some((m, i) => m !== mesures[i]);
  if (aMesurer) {
    mesures = morceaux;
    observateur?.disconnect();
    observateur = new ResizeObserver(() => { mesurer(); });
    for (const m of morceaux) if (m) observateur.observe(m);
  }
  if (nouvellePartie) regulateur?.recommencer();
  if (table !== tableObservee) {
    observateurTable?.disconnect();
    observateurTable?.observe(table, { subtree: true, childList: true, characterData: true, attributes: true });
    table.addEventListener('pointerover', reveiller, { passive: true });
    tableObservee = table;
    versionPage++;
  }
  // Ensuite, c'est la page qui dit ce qui a changé (observateurTable) : un clic qui ne change aucun jeton ne relit rien.
  reveiller();
  brancherCommandes();
  // La lueur des feux sur les faces des jetons : un voile posé sur la table, dont seule l'opacité change
  // (le navigateur la règle sans repeindre la page).
  // Le rendu partiel garde la table d'un rendu à l'autre : le voile aussi, s'il y est encore.
  if (!voile || voile.parentElement !== table) {
    voile = document.createElement('div');
    voile.className = 'voile-bougie';
    voile.setAttribute('aria-hidden', 'true');
    voile.setAttribute('data-hors-rendu', '');
    table.append(voile);
    opaciteVoile = '';
  }
  // La place de la table (taille, matrice) est posée ici, pas par le rendu : il la garde.
  table.setAttribute('data-garde-style', '');
  if (aMesurer) {
    derniereMatrice = '';
    mesurer();
    // Une image tout de suite, pour que la table de la page ne paraisse jamais à plat.
    image(performance.now(), true);
  }
  if (!boucle) boucle = requestAnimationFrame(image);
}

let tailleToile = '';
/** Coin de la toile dans la page, et coin de la table de la page avant sa transformation (gardés entre deux mesures). */
let coinToile = { x: 0, y: 0 }, coinTable = { x: 0, y: 0 };
let voile: HTMLElement | null = null, opaciteVoile = '';

/** Ce qui entoure la table : les colonnes des joueurs et les barres du haut et du bas. */
const MORCEAUX = ['.colonne.gauche', '.colonne.droite', '.barre-adverse', '.barre-joueur'];
let mesures: (HTMLElement | null)[] = [];
/** La place de la table à l'écran : entre les colonnes et les barres. */
function mesurer(): void {
  if (!rendu || !partieActive || !tableHtml) return;
  const p = partieActive.getBoundingClientRect();
  if (!p.width || !p.height) return;
  const rect = (s: string) => { const el = partieActive!.querySelector<HTMLElement>(s); const r = el?.getBoundingClientRect(); return r && r.width && r.height ? r : null; };
  const [g, d, h, b] = MORCEAUX.map(rect);
  let x0 = g ? g.right - p.left : 0, x1 = d ? d.left - p.left : p.width;
  const y0 = h ? h.bottom - p.top : 0, y1 = b ? b.top - p.top : p.height;
  if (x1 - x0 < 120) { x0 = 0; x1 = p.width; }
  ecran = { W: p.width, H: p.height, zone: { x: x0, y: y0, l: x1 - x0, h: Math.max(80, y1 - y0) } };
  // La toile ne couvre que ce qu'on voit : les colonnes des joueurs sont opaques, et la scène dessinée derrière elles
  // était perdue (près de la moitié de l'écran). Un petit débord passe dessous. La caméra garde les mesures de la
  // partie entière : seule la fenêtre du dessin est décalée (setViewport).
  const debord = 16, tx = Math.max(0, Math.floor(x0 - debord)), tl = Math.min(p.width, Math.ceil(x1 + debord)) - tx;
  // Elle ne change de taille (ce qui la vide et la recrée) que si la fenêtre ou la qualité a changé.
  const ratio = finesse(niveau, window.devicePixelRatio, tl, p.height), taille = `${tx}+${tl}/${p.width}x${p.height}@${ratio}`;
  if (taille !== tailleToile) {
    tailleToile = taille;
    rendu.setPixelRatio(ratio);
    rendu.setSize(tl, p.height, false);
    rendu.setViewport(-tx, 0, p.width, p.height);
    const lt = rendu.domElement.width, ht = rendu.domElement.height;
    imageSol?.dispose();
    // Huit bits par couleur, écrits en sRGB par la carte graphique : assez fins dans le sombre.
    imageSol = new THREE.WebGLRenderTarget(lt, ht, { samples: 4, colorSpace: THREE.SRGBColorSpace, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    imageSol.viewport.set(-tx * ratio, 0, p.width * ratio, p.height * ratio);
    reglagesSol.sol.value = imageSol.texture;
    reglagesSol.taille.value.set(lt, ht);
    Object.assign(rendu.domElement.style, { left: `${tx}px`, width: `${tl}px` });
  }
  // La table HTML : assez grande pour rester nette de près, aux proportions du dessin.
  const m = mesuresPlateau(rangeesActives);
  Lt = Math.max(900, Math.round(Math.min(p.width, 1600)));
  Object.assign(tableHtml.style, { width: `${Lt}px`, height: `${(Lt * m.hauteur) / m.largeur}px`, left: '0px', top: '0px' });
  const c = cadreActif!.getBoundingClientRect();
  coinToile = { x: p.left, y: p.top };
  coinTable = { x: c.left + tableHtml.offsetLeft, y: c.top + tableHtml.offsetTop };
  derniereMatrice = '';
  versionRelevee = -1;
  sale = true;
  solAJour = false;
}

let avant = 0, avantExtension = 0;
const g1 = new THREE.Vector3(), g2 = new THREE.Vector3();
/** La toile doit être redessinée ; les ombres sont-elles à jour ; dernier vacillement. */
let sale = true, ombresAJour = false, dernierVacillement = 0, derniereOmbre = 0, ombresVivantes = false;
/** Dernière lecture du style de tous les jetons. */
let derniereLecture = 0;
/** L'image gardée du sol est-elle à jour, quand a-t-elle été dessinée, l'était-elle sous l'éclair d'un coup ? */
let solAJour = false, dernierSol = 0, eclaire = false;
/** Les jetons donnés à l'extension, gardés d'une image à l'autre. */
let jetons: Jeton3d[] = [];
/**
 * Une image : vacillement des feux, vue qui rejoint la vue voulue, table HTML posée, corps des jetons ; la toile n'est
 * redessinée que si l'un d'eux a changé. Le style de tous les jetons (glissement, survol) est lu dix fois par seconde et
 * dès que la page change ou qu'on en survole un ; à toutes les images, seulement pour ceux qui bougent.
 */
function image(t: number, seule = false): void {
  if (!seule) boucle = requestAnimationFrame(image);
  if (!rendu || !tableActive || !ecran || !tableHtml || !partieActive || !tableHtml.isConnected) return;
  if (!seule && avant && regulateur?.image(t - avant)) { garderNiveau(regulateur.niveau); poserNiveau(); }
  const dt = Math.min(0.1, Math.max(0, (t - (avant || t)) / 1000));
  avant = t;
  const { L, P } = tailleTable(rangeesActives);
  // La vue rejoint la vue voulue (le grossissement en échelle logarithmique), puis s'y arrête.
  const ecart = Math.abs(but.pivot - vue.pivot) + Math.abs(Math.log(but.zoom / vue.zoom)) + Math.abs(but.cx - vue.cx) + Math.abs(but.cz - vue.cz);
  if (ecart > 1e-4) {
    const a = seule ? 0 : 1 - Math.exp(-dt * 14);
    vue = ecart < 2e-3 ? { ...but } : {
      pivot: vue.pivot + (but.pivot - vue.pivot) * a,
      zoom: Math.exp(Math.log(vue.zoom) + (Math.log(but.zoom) - Math.log(vue.zoom)) * a),
      cx: vue.cx + (but.cx - vue.cx) * a,
      cz: vue.cz + (but.cz - vue.cz) * a,
    };
    sale = true;
  }
  if (sale || !derniereMatrice) {
    const d = poserCamera(camera, ecran, vue, L, P);
    const brume = sceneSol.fog as THREE.Fog;
    brume.near = d * 1.15 + 6;
    brume.far = d * 3.2 + 30;
    const mat = matriceTable(camera, ecran, coinToile, coinTable, Lt, L, P);
    const css = `matrix3d(${mat.map((x) => +x.toPrecision(10)).join(',')})`;
    if (css !== derniereMatrice) { tableHtml.style.transform = css; derniereMatrice = css; solAJour = false; }
  }
  if (t - dernierVacillement > niveau.rythme || seule) {
    dernierVacillement = t;
    const campDuTour = partieActive.classList.contains('mon-tour') ? 'bas' : partieActive.classList.contains('tour-adverse') ? 'haut' : null;
    const lueur = vaciller(t / 1000, campDuTour);
    // Le voile assombrit un peu les faces des jetons de la page quand les flammes baissent (celles des effets 3D sont
    // dans la scène : il ne leur sert à rien).
    const o = extension ? '0' : Math.min(0.1, Math.max(0, 0.02 + (1 - lueur) * 0.3)).toFixed(2);
    if (voile && o !== opaciteVoile) { voile.style.opacity = o; opaciteVoile = o; }
    sale = true;
  }
  if (extension && enMouvement()) sale = true;
  if (versionRelevee !== versionPage || releves.some((r) => !r.el.isConnected)) {
    const deja = new Map(releves.map((r) => [r.el, r]));
    releves = relever(tableHtml);
    // Un jeton resté là garde ce qu'on savait de lui, s'il n'a pas changé de place : ses ombres restent justes.
    for (const r of releves) { const v = deja.get(r.el); if (v && v.forme === r.forme && v.camp === r.camp) { r.empreinte = v.empreinte; r.mv = v.mv; if (v.x === r.x && v.y === r.y && v.l === r.l) r.ombre = v.ombre; } }
    if (deja.size !== releves.length) ombresAJour = false;
    versionRelevee = versionPage; derniereLecture = 0; jetons = []; sale = true;
  }
  const tous = seule || t - derniereLecture > 100;
  if (tous) derniereLecture = t;
  const mv = lireMouvements(releves, tous, t);
  if (mv.bouge) sale = true;
  if (mv.ombre) ombresAJour = false;
  if (!sale) return;
  // Les corps sont remis à leur place à chaque image dessinée (l'extension ajoute ses mouvements par-dessus).
  poserCorps(releves, Lt, L, P);
  if (extension) {
    const dtExt = Math.min(0.1, Math.max(0, (t - (avantExtension || t)) / 1000));
    avantExtension = t;
    const px = (ecran.W / 2) * rendu.getPixelRatio();
    releves.forEach((r, i) => {
      const m = corps.children[i] as THREE.Mesh, a = ancres.children[i] as THREE.Group, u = a.scale.x;
      // Largeur à l'écran : ses deux bords projetés par la caméra (0 pour un jeton hors de la vue).
      g1.copy(a.position).setX(a.position.x - u / 2).project(camera);
      g2.copy(a.position).setX(a.position.x + u / 2).project(camera);
      const cx = (g1.x + g2.x) / 2, cy = (g1.y + g2.y) / 2, vu = Math.abs(cx) < 1.15 && Math.abs(cy) < 1.15 && g1.z < 1 && g2.z < 1;
      const pixels = vu ? Math.hypot(g2.x - g1.x, g2.y - g1.y) * px : 0;
      const j = jetons[i];
      if (j && j.corps === m && j.ancre === a) Object.assign(j, { haut: hautJeton / u, pas: 1 / u, unite: u, opacite: r.mv.opacite, pixels });
      else jetons[i] = { el: r.el, forme: r.forme, camp: r.camp, corps: m, ancre: a, haut: hautJeton / u, pas: 1 / u, unite: u, opacite: r.mv.opacite, pixels, version: versionPage };
    });
    // Les ombres suivent les jetons qu'un geste lève ou déplace, 15 fois par seconde au plus (les recalculer à chaque
    // image coûte cher), et une dernière fois quand il finit.
    const vivantes = extension(t / 1000, dtExt, jetons) === true;
    if ((vivantes && t - derniereOmbre > 66) || (ombresVivantes && !vivantes)) { ombresAJour = false; derniereOmbre = t; }
    ombresVivantes = vivantes;
  } else scene.updateMatrixWorld();
  // Le sol n'est redessiné que si la vue ou une ombre a changé, ou sous l'éclair d'un coup (20 fois par seconde au plus).
  const eclair = lueursDesCoups.some((l) => l.intensity > 0);
  if (eclair ? t - dernierSol > 50 : eclaire) solAJour = false;
  if (!solAJour || !ombresAJour) { dessinerSol(); solAJour = true; dernierSol = t; eclaire = eclair; }
  for (const f of feux) reglagesSol[f.camp].value = f.lumieres[1]!.intensity / f.cuite;
  rendu.render(scene, camera);
  sale = false;
}

// ---------------------------------------------------------------- commandes de la caméra

const rayon = new THREE.Raycaster();
const camTemp = new THREE.PerspectiveCamera();
const sol0 = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

/** Le point de la table (y = 0) sous un point de la toile, vu dans une vue donnée. */
function pointSous(v: Vue3d, sx: number, sy: number): THREE.Vector3 | null {
  if (!ecran) return null;
  const { L, P } = tailleTable(rangeesActives);
  poserCamera(camTemp, ecran, v, L, P);
  rayon.setFromCamera(new THREE.Vector2((sx / ecran.W) * 2 - 1, 1 - (sy / ecran.H) * 2), camTemp);
  return rayon.ray.intersectPlane(sol0, new THREE.Vector3());
}

function actif(): boolean {
  return !!partieActive?.isConnected && document.documentElement.classList.contains('plateau-3d');
}

/** Coordonnées d'un événement dans la toile. */
function dansToile(ev: MouseEvent): { x: number; y: number } {
  const r = partieActive!.getBoundingClientRect();
  return { x: ev.clientX - r.left, y: ev.clientY - r.top };
}

/** Le grossissement change, le point sous le pointeur reste sous le pointeur. */
function zoomer(facteur: number, sx: number, sy: number): void {
  const { L, P } = tailleTable(rangeesActives);
  const avantZoom = pointSous(but, sx, sy);
  let v = borner({ ...but, zoom: but.zoom * facteur }, L, P);
  const apres = pointSous(v, sx, sy);
  if (avantZoom && apres && facteur > 1) v = borner({ ...v, cx: v.cx + avantZoom.x - apres.x, cz: v.cz + avantZoom.z - apres.z }, L, P);
  but = v;
}

/** Le point visé suit le pointeur (Maj + glisser, bouton du milieu). */
function deplacerVue(depart: Vue3d, de: { x: number; y: number }, a: { x: number; y: number }): void {
  const { L, P } = tailleTable(rangeesActives);
  const p0 = pointSous(depart, de.x, de.y), p1 = pointSous(depart, a.x, a.y);
  if (p0 && p1) but = borner({ ...depart, cx: depart.cx - (p1.x - p0.x), cz: depart.cz - (p1.z - p0.z) }, L, P);
}

/** Bascule entre la vue du joueur et la vue de dessus : glisser vers le bas relève la caméra. */
function pivoter(depart: Vue3d, dy: number): void {
  const { L, P } = tailleTable(rangeesActives);
  but = borner({ ...but, pivot: depart.pivot - dy * 0.22 }, L, P);
}

/** On peut prendre la caméra ici : sur le plateau ou le sol, pas sur un jeton ou un bouton. */
function libre(cible: EventTarget | null): boolean {
  const el = cible instanceof Element ? cible : null;
  if (!el || !cadreActif?.contains(el)) return false;
  return !el.closest('.pion, .emplacement.occupe, a, input');
}

let commandes = false;
let prise: { id: number; x: number; y: number; vue: Vue3d; mode: 'pivot' | 'deplacer'; parti: boolean } | null = null;
let avalerClic = false;

function brancherCommandes(): void {
  if (commandes) return;
  commandes = true;
  window.addEventListener('wheel', (ev) => {
    if (!actif() || ev.ctrlKey || !cadreActif?.contains(ev.target as Node)) return;
    ev.preventDefault();
    ev.stopPropagation();
    const pas = ev.deltaMode === 1 ? ev.deltaY * 16 : ev.deltaMode === 2 ? ev.deltaY * 400 : ev.deltaY;
    const p = dansToile(ev);
    zoomer(Math.exp(-Math.max(-300, Math.min(300, pas)) * 0.0016), p.x, p.y);
  }, { passive: false, capture: true });
  window.addEventListener('pointerdown', (ev) => {
    if (!actif() || prise || document.body.classList.contains('glisse-en-cours')) return;
    const milieu = ev.button === 1;
    if (!(ev.button === 0 || milieu) || !libre(ev.target)) return;
    if (milieu) ev.preventDefault();
    const p = dansToile(ev);
    prise = { id: ev.pointerId, x: p.x, y: p.y, vue: { ...but }, mode: milieu || ev.shiftKey ? 'deplacer' : 'pivot', parti: false };
  }, true);
  window.addEventListener('pointermove', (ev) => {
    if (!prise || ev.pointerId !== prise.id || !actif()) return;
    const p = dansToile(ev);
    if (!prise.parti && Math.hypot(p.x - prise.x, p.y - prise.y) < 6) return;
    if (!prise.parti) { prise.parti = true; document.body.classList.add('camera-en-cours'); }
    if (prise.mode === 'pivot') pivoter(prise.vue, p.y - prise.y);
    else deplacerVue(prise.vue, prise, p);
  }, true);
  const lacher = (ev: PointerEvent) => {
    if (!prise || ev.pointerId !== prise.id) return;
    if (prise.parti) avalerClic = true;
    prise = null;
    document.body.classList.remove('camera-en-cours');
    // Le clic qui suit un mouvement de caméra ne choisit rien.
    setTimeout(() => { avalerClic = false; }, 0);
  };
  window.addEventListener('pointerup', lacher, true);
  window.addEventListener('pointercancel', lacher, true);
  // Double-clic hors des cases : retour à la vue de départ. Compté à la main (comme main.ts pour les pions) : le
  // rendu qui suit chaque clic remplace la page, et le navigateur ne voit alors pas toujours un double-clic.
  let dernier = { t: 0, x: 0, y: 0 };
  window.addEventListener('click', (ev) => {
    if (avalerClic) { ev.preventDefault(); ev.stopPropagation(); avalerClic = false; return; }
    if (!actif() || !libre(ev.target) || (ev.target as Element).closest('.case')) { dernier.t = 0; return; }
    const t = performance.now();
    if (t - dernier.t < 400 && Math.hypot(ev.clientX - dernier.x, ev.clientY - dernier.y) < 8) { but = { ...vueDepart }; dernier.t = 0; }
    else dernier = { t, x: ev.clientX, y: ev.clientY };
  }, true);
  window.addEventListener('auxclick', (ev) => { if (actif() && ev.button === 1 && libre(ev.target)) ev.preventDefault(); }, true);
}
