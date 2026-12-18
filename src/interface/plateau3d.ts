// Plateau en 3D (charte de décembre 2026, étape 5, 18/12/2026), d'après la maquette 3D de la charte : la table
// d'encre a une épaisseur, un filet d'or sur la tranche, des cases en léger relief et des niches creusées ; une lampe
// chaude au-dessus du centre et deux bougies l'éclairent, et chaque jeton y projette son ombre. Pas d'animation ni de
// figurine (demande de Julian) : les jetons restent ceux de la charte (jetons.ts), dessinés par la page.
//
// Construction : la page garde sa table HTML (cases, jetons, niches, repères), qui reçoit tous les clics, les survols,
// le glisser-déposer et les animations. En 3D, cette table est inclinée en CSS (perspective sur .cadre-table,
// rotateX sur .table) ; une toile WebGL glissée sous elle dessine le plateau avec une caméra réglée exactement sur la
// même perspective : les cases du dessin tombent sous les cases HTML. La toile ne se redessine qu'à la demande (rendu
// de la page, taille changée), jamais en boucle.
//
// Sans WebGL (ou option « Plateau en 3D » coupée, options.ts), main.ts garde le plateau 2D (plateauSvg de dessin.ts).

import * as THREE from 'three';
import { mesuresPlateau, plateauRelief, plateauSvg } from './dessin.ts';

/** Inclinaison du plateau, en degrés (0 : vu de dessus). */
const INCLINAISON = 30;
/** Distance de l'œil, en largeurs de la table HTML (perspective CSS). */
const RECUL = 2.6;
/** Épaisseur de la table, en cases (maquette : 0,22). */
const EPAISSEUR = 0.22;
/** Hauteur des jetons pour leur ombre, en cases : plus que leur tranche, pour qu'une ombre se lise. */
const HAUTEUR_JETON = 0.3;
/** Marge de la toile autour du cadre (ombres, tranche du bord proche), en fraction de sa taille. */
const MARGE_TOILE = 0.07;
/** Jeu laissé autour du plateau projeté dans son cadre (tranche visible, ombre). */
const JEU_LARGEUR = 1.012, JEU_HAUTEUR = 1.03;

const RAD = (INCLINAISON * Math.PI) / 180;
const COS = Math.cos(RAD), SIN = Math.sin(RAD);

/**
 * Projection d'une table de largeur 1 (hauteur hp / 328) inclinée de INCLINAISON et vue à RECUL, centrée dans son
 * cadre : décalage vertical qui la centre, enveloppe (largeur et hauteur), position d'une ligne du dessin.
 */
export function projection(hp: number) {
  const P = RECUL, h = hp / 328 / 2;
  const a = P / (P + h * SIN), b = P / (P - h * SIN), c = h * COS;
  const ty = (c * (a - b)) / (a + b);
  const haut = (-c + ty) * a, bas = (c + ty) * b;
  const largeur = b * JEU_LARGEUR, hauteur = (bas - haut) * JEU_HAUTEUR;
  /** Ordonnée à l'écran (depuis le centre du cadre, vers le bas) de la ligne v du dessin (0 à hp, en unités). */
  const ligne = (v: number) => { const y = v / 328 - h; return ((y * COS + ty) * P) / (P - y * SIN); };
  return { ty, largeur, hauteur, ligne };
}

/**
 * Mesures que la feuille de style lit en 3D (partie.css, :root.plateau-3d) : proportion du cadre (--ratio-3d), et
 * place des rangées de bâtiments à l'écran, en fraction de sa hauteur, pour y aligner les ressources des joueurs.
 */
function poserMesures(rangees: number): void {
  const m = mesuresPlateau(rangees), p = projection(m.hauteur);
  const depuisHaut = (v: number) => (p.hauteur / 2 + p.ligne(v)) / p.hauteur;
  const racine = document.documentElement.style;
  const f = (x: number) => x.toFixed(4);
  racine.setProperty('--ratio-3d', f(p.largeur / p.hauteur));
  racine.setProperty('--r3-haut', f(depuisHaut(m.nichesHaut)));
  racine.setProperty('--r3-h-haut', f(depuisHaut(m.nichesHaut + m.c) - depuisHaut(m.nichesHaut)));
  racine.setProperty('--r3-bas', f(1 - depuisHaut(m.nichesBas + m.c)));
  racine.setProperty('--r3-h-bas', f(depuisHaut(m.nichesBas + m.c) - depuisHaut(m.nichesBas)));
}

// ---------------------------------------------------------------- la scène

let rendu: THREE.WebGLRenderer | null = null;
let echec = false;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
/** Le plan de la table : ses coordonnées sont celles du dessin, 1 unité par case, origine au centre, y vers le haut. */
const plan = new THREE.Group();
scene.add(plan);
const tables = new Map<number, THREE.Group | 'chargement'>();
let tableActive: THREE.Group | null = null;

function creerRendu(): THREE.WebGLRenderer | null {
  if (rendu || echec) return rendu;
  try {
    const toile = document.createElement('canvas');
    toile.className = 'toile-3d';
    toile.setAttribute('aria-hidden', 'true');
    rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, alpha: true, premultipliedAlpha: true });
    rendu.setClearColor(0x000000, 0);
    rendu.shadowMap.enabled = true;
    rendu.shadowMap.type = THREE.PCFSoftShadowMap;
    rendu.toneMapping = THREE.ACESFilmicToneMapping;
    rendu.toneMappingExposure = 1.12;
    toile.addEventListener('webglcontextlost', (e) => { e.preventDefault(); });
    eclairer();
  } catch {
    echec = true;
    rendu = null;
  }
  return rendu;
}

/**
 * La lumière : une lampe chaude au-dessus de la table, vers le fond et la gauche (les ombres des jetons tombent vers
 * le joueur du bas et la droite, le coin opposé de la table reste dans l'ombre), deux bougies de part et
 * d'autre (maquette) et un peu de lumière ambiante. Toutes sont posées dans le plan de la table.
 */
function eclairer(): void {
  plan.add(new THREE.AmbientLight('#fff4e2', 0.22));
  plan.add(new THREE.HemisphereLight('#fff3df', '#14110e', 0.25));
  const lampe = new THREE.SpotLight('#ffe7c4', 2.1, 0, 0.62, 0.85, 0);
  lampe.position.set(-4.6, 5.2, 9.5);
  lampe.target.position.set(0.4, -0.8, 0);
  lampe.castShadow = true;
  lampe.shadow.mapSize.set(2048, 2048);
  lampe.shadow.bias = -0.0004;
  lampe.shadow.normalBias = 0.02;
  lampe.shadow.radius = 5;
  lampe.shadow.intensity = 0.72;
  lampe.shadow.camera.near = 4;
  lampe.shadow.camera.far = 26;
  plan.add(lampe, lampe.target);
  for (const [x, y] of [[-6.4, -3.2], [6.6, 4.2]]) {
    const bougie = new THREE.PointLight('#ffb466', 5, 0, 1.4);
    bougie.position.set(x, y, 1.6);
    plan.add(bougie);
  }
}

/** Charge un dessin SVG dans une toile, pour en faire une texture. */
async function texture(dessin: string, largeur: number, couleur: boolean): Promise<THREE.CanvasTexture> {
  const url = URL.createObjectURL(new Blob([dessin], { type: 'image/svg+xml' }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const toile = document.createElement('canvas');
    toile.width = largeur;
    toile.height = Math.round((largeur * image.naturalHeight) / image.naturalWidth);
    toile.getContext('2d')!.drawImage(image, 0, 0, toile.width, toile.height);
    const t = new THREE.CanvasTexture(toile);
    if (couleur) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = rendu?.capabilities.getMaxAnisotropy() ?? 1;
    return t;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Rectangle à coins arrondis, centré, pour l'extrusion de la table. */
function rectangleArrondi(l: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape(), x = -l / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + l - r, y); s.quadraticCurveTo(x + l, y, x + l, y + r);
  s.lineTo(x + l, y + h - r); s.quadraticCurveTo(x + l, y + h, x + l - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** Extrusion d'un rectangle arrondi, le dessus à z = haut ; les coordonnées de texture suivent le dessus entier. */
function dalle(l: number, h: number, r: number, epaisseur: number, haut: number): THREE.ExtrudeGeometry {
  const g = new THREE.ExtrudeGeometry(rectangleArrondi(l, h, r), { depth: epaisseur, bevelEnabled: false, curveSegments: 10 });
  g.translate(0, 0, haut - epaisseur);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / l + 0.5, pos.getY(i) / h + 0.5);
  uv.needsUpdate = true;
  return g;
}

/** La table d'un nombre de rangées : dessus dessiné et en relief, tranche d'encre, filet d'or, ombre portée. */
async function construireTable(rangees: number): Promise<THREE.Group> {
  const m = mesuresPlateau(rangees);
  const L = m.largeur / 36, H = m.hauteur / 36, r = (10 * 36) / 78 / 36;
  const [dessus, relief] = await Promise.all([
    texture(plateauSvg(rangees, { eclairage: false }), 2304, true),
    texture(plateauRelief(rangees), 1152, false),
  ]);
  const g = new THREE.Group();
  const tranche = new THREE.MeshStandardMaterial({ color: '#141312', roughness: 0.62, metalness: 0.1 });
  const table = new THREE.Mesh(dalle(L, H, r, EPAISSEUR, 0), [
    new THREE.MeshStandardMaterial({ map: dessus, bumpMap: relief, bumpScale: 2.2, roughness: 0.8, metalness: 0.02 }),
    tranche,
  ]);
  table.receiveShadow = true;
  table.castShadow = true;
  // Le filet d'or de la tranche, juste sous le dessus (maquette).
  const filet = new THREE.Mesh(dalle(L + 0.035, H + 0.035, r + 0.0175, 0.03, -0.035), new THREE.MeshStandardMaterial({ color: '#D3A96A', roughness: 0.34, metalness: 0.55, emissive: '#3a2a10', emissiveIntensity: 0.35 }));
  // L'ombre de la table sur la page : un plan qui ne montre que l'ombre.
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(L + 4, H + 4), new THREE.ShadowMaterial({ opacity: 0.5 }));
  sol.position.z = -EPAISSEUR - 0.002;
  sol.receiveShadow = true;
  g.add(table, filet, sol);
  return g;
}

// ---------------------------------------------------------------- ombres des jetons

/** Des jetons invisibles, à la place de ceux de la page : ils ne servent qu'à porter leur ombre sur la table. */
const ombres = new THREE.Group();
plan.add(ombres);
const INVISIBLE = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const DISQUE = new THREE.CylinderGeometry(0.5, 0.5, 1, 40).rotateX(Math.PI / 2).translate(0, 0, 0.5);
const PLAQUE = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5);

interface Jeton { x: number; y: number; l: number; h: number; forme: 'disque' | 'plaque' }

/** Place d'un élément dans la table HTML, sans tenir compte de l'inclinaison (offsetLeft, offsetTop). */
function boite(el: HTMLElement, table: HTMLElement): { x: number; y: number; l: number; h: number } | null {
  let x = 0, y = 0, e: HTMLElement | null = el;
  while (e && e !== table) {
    x += e.offsetLeft; y += e.offsetTop;
    e = e.offsetParent as HTMLElement | null;
  }
  return e === table ? { x, y, l: el.offsetWidth, h: el.offsetHeight } : null;
}

function jetonsDe(table: HTMLElement): Jeton[] {
  const liste: Jeton[] = [];
  for (const el of table.querySelectorAll<HTMLElement>('.plateau > .pion')) {
    const b = boite(el, table);
    if (b) liste.push({ ...b, forme: el.classList.contains('large') ? 'plaque' : 'disque' });
  }
  for (const el of table.querySelectorAll<HTMLElement>('.rangee-batiments .emplacement.occupe')) {
    const b = boite(el, table);
    // Bâtiment : plaque de 0,68 de sa largeur, au milieu de sa niche.
    if (b) liste.push({ x: b.x + b.l * 0.04, y: b.y + (b.h - b.l * 0.92 * 0.68) / 2, l: b.l * 0.92, h: b.l * 0.92 * 0.68, forme: 'plaque' });
  }
  return liste;
}

function poserOmbres(jetons: Jeton[], k: number, Lt: number, Ht: number): void {
  while (ombres.children.length > jetons.length) ombres.remove(ombres.children[ombres.children.length - 1]);
  jetons.forEach((j, i) => {
    const forme = j.forme === 'disque' ? DISQUE : PLAQUE;
    let m = ombres.children[i] as THREE.Mesh | undefined;
    if (!m) { m = new THREE.Mesh(forme, INVISIBLE); m.castShadow = true; ombres.add(m); }
    m.geometry = forme;
    // De la page (pixels, y vers le bas) au plan (cases, y vers le haut) ; 92 % de la place, comme les jetons.
    const unite = 36 * k, d = j.forme === 'disque' ? Math.min(j.l, j.h) * 0.92 : 0;
    m.position.set((j.x + j.l / 2 - Lt / 2) / unite, -(j.y + j.h / 2 - Ht / 2) / unite, 0);
    if (j.forme === 'disque') m.scale.set(d / unite, d / unite, HAUTEUR_JETON);
    else m.scale.set((j.l * 0.94) / unite, (j.h * 0.94) / unite, HAUTEUR_JETON * 0.8);
  });
}

// ---------------------------------------------------------------- branchement à la page

let observateur: ResizeObserver | null = null;
let cadreSuivi: HTMLElement | null = null;
let rangeesActives = 0;

/**
 * Le plateau 3D est-il prêt pour ce nombre de rangées ? Crée le rendu WebGL au premier appel (false pour de bon s'il
 * échoue : le 2D reste), charge la table (relancer est rappelé quand elle est prête) et pose les mesures de la feuille
 * de style. À appeler avant de mettre la classe plateau-3d sur la racine.
 */
export function disponible(rangees: number, relancer: () => void): boolean {
  if (!creerRendu()) return false;
  const t = tables.get(rangees);
  if (t === undefined) {
    tables.set(rangees, 'chargement');
    construireTable(rangees).then((g) => { tables.set(rangees, g); relancer(); }, () => { tables.delete(rangees); echec = true; relancer(); });
    return false;
  }
  if (t === 'chargement') return false;
  if (t !== tableActive) {
    if (tableActive) plan.remove(tableActive);
    plan.add(t);
    tableActive = t;
  }
  if (rangees !== rangeesActives) { rangeesActives = rangees; poserMesures(rangees); }
  return true;
}

/** Le 3D cesse (option coupée, écran sans plateau) : la toile quitte la page. */
export function detacher(): void {
  observateur?.disconnect();
  observateur = null;
  cadreSuivi = null;
  rendu?.domElement.remove();
}

/**
 * Pose la 3D sous la table de la page qui vient d'être rendue (le rendu réécrit la page : la toile, gardée d'un
 * rendu à l'autre, y est remise) : taille et place de la table HTML, perspective, inclinaison, toile, caméra, ombres
 * des jetons, puis une image.
 */
export function brancher(cadre: HTMLElement, table: HTMLElement): void {
  if (!rendu || !tableActive) return;
  const toile = rendu.domElement;
  if (toile.parentElement !== cadre) cadre.prepend(toile);
  if (cadreSuivi !== cadre) {
    observateur?.disconnect();
    observateur = new ResizeObserver(() => { if (cadreSuivi && cadreSuivi.isConnected) poser(cadreSuivi); });
    observateur.observe(cadre);
    cadreSuivi = cadre;
  }
  poser(cadre, table);
}

function poser(cadre: HTMLElement, table = cadre.querySelector<HTMLElement>('.table')): void {
  if (!rendu || !table) return;
  const Lc = cadre.clientWidth, Hc = cadre.clientHeight;
  if (!Lc || !Hc) return;
  const m = mesuresPlateau(rangeesActives), p = projection(m.hauteur);
  // La table HTML garde les proportions du dessin ; inclinée, elle remplit le cadre.
  const Lt = Lc / p.largeur, Ht = (Lt * m.hauteur) / m.largeur, P = RECUL * Lt, ty = p.ty * Lt;
  Object.assign(table.style, {
    width: `${Lt}px`, height: `${Ht}px`, left: `${(Lc - Lt) / 2}px`, top: `${(Hc - Ht) / 2}px`,
    transform: `translateY(${ty}px) rotateX(${INCLINAISON}deg)`,
  });
  cadre.style.perspective = `${P}px`;
  // La toile déborde un peu du cadre ; la caméra, au centre du cadre, voit avec la perspective de la page.
  const mx = Lc * MARGE_TOILE, my = Hc * MARGE_TOILE, Lw = Lc + 2 * mx, Hw = Hc + 2 * my;
  Object.assign(rendu.domElement.style, { left: `${-mx}px`, top: `${-my}px`, width: `${Lw}px`, height: `${Hw}px` });
  rendu.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  rendu.setSize(Lw, Hw, false);
  const k = Lt / m.largeur, unite = 36 * k;
  camera.fov = (2 * Math.atan(Hw / 2 / P) * 180) / Math.PI;
  camera.aspect = Lw / Hw;
  camera.near = P / unite / 4;
  camera.far = P / unite * 3;
  camera.position.set(0, 0, P / unite);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  plan.position.set(0, -ty / unite, 0);
  plan.rotation.set(-RAD, 0, 0);
  poserOmbres(jetonsDe(table), k, Lt, Ht);
  rendu.render(scene, camera);
}
