// Attaques en 3D (21/12/2026). Demande de Julian, après les mots-clés en 3D : « Passer aux attaques 3D ». Il avait
// demandé de tout reprendre « comme la toute première maquette 3D » : ce sont donc les combats par archétype de cette
// maquette (la page three.js du 15-16/12/2026, « Combats par archétype »), repris dans la scène du plateau 3D du jeu
// (plateau3d.ts, point d'extension `etendre`), essayés dans la maquette puis mis dans le jeu le même jour (« tentons
// une intégration dans le jeu sur la base de ces modèles », effets-partie.ts).
//
// Un geste par façon de se battre, et la force du coup ajoute des couches, au métal de la charte : fer de 1 à 3 dégâts
// infligés, cuivre de 4 à 6 (traînées, poussière, lueur), or à 7 et plus (l'élan : la lumière converge vers le pion,
// puis le temps ralentit à l'impact, le plateau se fend). Demande de Julian du 21/12/2026 : « au lieu de faire la
// gradation par rareté, on va la faire par 3 [dégâts] infligés » ; la rareté de la carte ne compte plus. Les douze
// gestes de la première maquette servent les quinze archétypes du jeu :
//
// - Guerrier : le coup de taille, de haut en bas (il recule, se dresse et abat son arme) ;
// - Chevalier : la charge en ligne droite ;
// - Colosse : le saut écrasant, le sol tremble et les pions voisins sautent ;
// - Archée et Tour : le tir en cloche (flèches ; une pluie de flèches pour une épique) ;
// - Tireur d'élite : le tir tendu, un point rouge sur la cible, puis un tir sec (un rayon d'or pour une épique) ;
// - Mage et Occultiste : le sort, un orbe à la couleur de sa divinité (la foudre pour une épique) ;
// - Assassin : l'ombre, il disparaît et frappe dans le dos (trois ombres de lui pour une épique) ;
// - Eclaireur : le bond par-dessus les pions et le coup en piqué (le Cavalier de la première maquette) ;
// - Moine : l'escrime, feinte puis estocade (le Duelliste) ;
// - Vermine : la frénésie, plusieurs morsures de suite (le Berserker) ;
// - Bélier : le coup de bouclier qui pousse la cible (le Gardien) ;
// - Canon et Engin de siège : le boulet ou la bombe en cloche, qui touche en croix (le Bombardier ; plus tendu pour un
//   Canon, plus haut pour un Engin de siège) ;
// - un Empereur frappe comme un Guerrier.
//
// Deux usages : les attaques des parties (crochet `gesteAttaque` d'animations.ts : le geste du pion qui attaque, au
// palier des dégâts que le moteur annonce pour ce coup ; le jeu écrit les dégâts au moment du coup), et le panneau de la
// maquette, qui fait jouer un geste choisi au pion choisi contre le pion adverse le plus proche, sans rien changer à la
// partie.
//
// Unités : celles de la scène, 1 = une case ; le dessus de la table est à y = 0.

import * as THREE from 'three';
import type { Jeton3d } from './plateau3d.ts';
import { archetypeDe } from '../moteur/archetypes.ts';
import { JETONS, MODELES } from '../moteur/cartes.ts';
import { TEINTE_FACE } from './effets3d.ts';
import { additif, aPlat, FRAGMENT_DOME, memo, texAnneau, texEntaille, texFumee, texLueur, toileTex, VERTEX_DOME } from './textures3d.ts';

export type Niveau = 0 | 1 | 2;
/** Les trois paliers, par dégâts infligés (demande de Julian du 21/12/2026). */
export const NOMS_NIVEAUX = ['1 à 3 dégâts', '4 à 6 dégâts', '7 dégâts et plus'] as const;
/** Le palier d'un coup : 1 à 3 dégâts (0 compris, un coup annulé), 4 à 6, 7 et plus. */
export const palier = (degats: number): Niveau => (degats >= 7 ? 2 : degats >= 4 ? 1 : 0);
/** Les dégâts montrés par un geste joué depuis le panneau, quand on force un palier que l'ATK du pion n'atteint pas. */
const DEGATS_TYPE = [2, 5, 8] as const;

const V3 = THREE.Vector3;
type V3 = THREE.Vector3;
const HAUT = new V3(0, 1, 0);
/** Fer clair, cuivre, or : la couleur des éclats selon le palier. */
const ECLAT = ['#D9D4CA', '#E08A5C', '#F2CF8E'] as const;
const ROUGE = '#E89186';
const LUMIERE_DECK: Record<string, string> = { khim_tay: '#C7A6C9', hera: '#E0A06E', filitus: '#C8C27A', renanda: '#A9CDB8', universelles: '#D6A65E' };

// ---------------------------------------------------------------- l'horloge des gestes

interface Anim { e: number; duree: number; f: (t: number) => void; ok?: () => void; reel?: boolean }
let anims: Anim[] = [];
/** Ralenti en cours (1 : temps normal). */
let vitesseTemps = 1;
/** Facteur de durée du geste en cours : 1 pour ses propres actions, plus lent pour l'adversaire (animations.ts). */
let lent = 1;
/** Vitesse choisie dans le panneau. */
let vitesse = 1;
const rien = () => {};

function anime(ms: number, f: (t: number) => void): Promise<void> {
  return new Promise((ok) => { anims.push({ e: 0, duree: Math.max(1, ms), f, ok }); });
}
const attendre = (ms: number) => anime(ms, rien);
const plusTard = (ms: number, f: () => void) => { void attendre(ms).then(f); };
/** Le temps ralentit pendant ms (temps réel). */
function ralenti(fac: number, ms: number): void {
  vitesseTemps = fac;
  anims.push({ e: 0, duree: ms, f: rien, ok: () => { vitesseTemps = 1; }, reel: true });
}
/** Une fonction appelée à chaque image jusqu'à ce qu'on l'arrête. */
function continu(f: () => void): () => void {
  const a: Anim = { e: 0, duree: Infinity, f };
  anims.push(a);
  return () => { anims = anims.filter((x) => x !== a); };
}
const alea = (a: number, b: number) => a + Math.random() * (b - a);
const lisse = (t: number) => t * t * (3 - 2 * t);

// ---------------------------------------------------------------- la scène

let monde: THREE.Group | null = null;
const lumieres: THREE.PointLight[] = [];
let secousseAmp = 0;
/** Épaisseur des jetons (scène), lue à chaque image. */
let H = 0.16;
let jetonsVus: Jeton3d[] = [];

/** Branche les attaques sur la scène du plateau 3D. */
export function brancher(scene: THREE.Scene): void {
  if (monde) return;
  monde = new THREE.Group();
  scene.add(monde);
  // Deux lueurs posées une fois pour toutes, éteintes : en ajouter une au moment du coup referait tous les shaders.
  for (let k = 0; k < 2; k++) {
    const l = new THREE.PointLight('#ffffff', 0, 7, 2);
    l.position.set(0, -50, 0);
    scene.add(l);
    lumieres.push(l);
  }
}

function ajouter<T extends THREE.Object3D>(o: T): T {
  o.traverse((x) => { x.raycast = () => {}; x.renderOrder = Math.max(x.renderOrder, 6); });
  monde?.add(o);
  return o;
}
function retirer(o: THREE.Object3D): void {
  o.removeFromParent();
  o.traverse((x) => {
    const m = x as THREE.Mesh;
    if (m.geometry && !(m.geometry as THREE.BufferGeometry & { partagee?: boolean }).partagee) m.geometry.dispose();
    for (const mat of [m.material].flat()) if (mat && 'dispose' in mat) (mat as THREE.Material).dispose();
  });
}
const secouer = (f: number) => { secousseAmp = Math.max(secousseAmp, f); };

// ---------------------------------------------------------------- les jetons qui bougent

/** Un jeton pendant un geste : sa place dans la scène (sa place de départ en `base`), son inclinaison, etc. */
interface Corps {
  el: HTMLElement | null;
  base: V3;
  position: V3;
  quaternion: THREE.Quaternion;
  op: number;
  rouge: number;
  /** Corps du jeton (pour les ombres de l'Assassin), s'il est dans la scène. */
  mesh: THREE.Mesh | null;
}
const poses = new Map<HTMLElement, Corps>();

function corpsDe(el: HTMLElement | null, place: V3): Corps {
  if (el) { const c = poses.get(el); if (c) return c; }
  const j = el ? jetonsVus.find((x) => x.el === el) : undefined;
  const c: Corps = { el, base: place.clone(), position: place.clone(), quaternion: new THREE.Quaternion(), op: 1, rouge: 0, mesh: j?.corps ?? null };
  if (el) poses.set(el, c);
  return c;
}
function inclinaison(c: Corps, d: V3, angle: number): void { c.quaternion.setFromAxisAngle(new V3(d.z, 0, -d.x).normalize(), angle); }
const opacite = (c: Corps, v: number) => { c.op = v; };

const dirXZ = (a: V3, b: V3) => { const v = new V3(b.x - a.x, 0, b.z - a.z); return v.lengthSq() ? v.normalize() : new V3(0, 0, -1); };
const distXZ = (a: V3, b: V3) => Math.hypot(b.x - a.x, b.z - a.z);
const contactDe = (a0: V3, c0: V3, ecart = 0.62) => new V3().copy(a0).addScaledVector(dirXZ(a0, c0), Math.max(0, distXZ(a0, c0) - ecart));
/** Un point au-dessus d'une place : le dessus du jeton, plus dy. */
const dessus = (p: V3, dy = 0) => p.clone().add(new V3(0, H + dy, 0));

// ---------------------------------------------------------------- les effets (repris de la première maquette)

function sprite(coul: string, taille: number, add = true, tex: THREE.Texture = texLueur(coul)): THREE.Sprite {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: add && tex === texLueur(coul) ? '#fff' : coul, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false }));
  s.scale.setScalar(taille);
  return ajouter(s);
}
function eclats(p: V3, coul: string, n: number, vit: number, duree: number, taille = 0.07, grav = 5): void {
  for (let k = 0; k < n; k++) {
    const s = sprite(coul, taille * alea(0.7, 1.3));
    s.position.copy(p);
    const v = new V3(alea(-1, 1), alea(0.3, 1.5), alea(-1, 1)).normalize().multiplyScalar(vit * alea(0.5, 1.2)), d = duree * alea(0.6, 1.2);
    void anime(d, (t) => {
      const sec = (t * d) / 1000;
      s.position.set(p.x + v.x * sec, Math.max(0.01, p.y + v.y * sec - (grav * sec * sec) / 2), p.z + v.z * sec);
      s.material.opacity = 1 - t;
      if (t >= 1) retirer(s);
    });
  }
}
function ondeSol(p: V3, coul: string, rFin: number, duree: number, larg = 0.07, add = true): Promise<void> {
  const o = ajouter(aPlat(new THREE.Mesh(new THREE.RingGeometry(0.4, 0.4 + larg, 64), add ? additif({ color: coul }) : new THREE.MeshBasicMaterial({ color: coul, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })), 0.012));
  o.position.x = p.x; o.position.z = p.z;
  return anime(duree, (t) => {
    o.scale.setScalar(1 + (rFin / 0.4 - 1) * (1 - (1 - t) ** 2));
    o.material.opacity = (1 - t) * (add ? 1 : 0.7);
    if (t >= 1) retirer(o);
  });
}
let lumiereSuivante = 0;
function eclair(p: V3, coul: string, intensite: number, duree: number): void {
  const l = lumieres[lumiereSuivante++ % lumieres.length];
  if (!l) return;
  l.color.set(coul);
  l.position.copy(p).add(new V3(0, 0.4, 0));
  void anime(duree, (t) => {
    l.intensity = intensite * (t < 0.15 ? t / 0.15 : (1 - (t - 0.15) / 0.85) ** 2);
    if (t >= 1) { l.intensity = 0; l.position.y = -50; }
  });
}
const texFissures = (coul: string) => memo('f' + coul, () => toileTex(256, 256, (g) => {
  const branche = (x: number, y: number, a: number, l: number, w: number, n: number): void => {
    if (n <= 0 || l < 6) return;
    let px = x, py = y;
    g.beginPath(); g.moveTo(px, py);
    for (let k = 0; k < 5; k++) { a += alea(-0.45, 0.45); px += (Math.cos(a) * l) / 5; py += (Math.sin(a) * l) / 5; g.lineTo(px, py); }
    g.lineWidth = w; g.stroke();
    branche(px, py, a + alea(-0.6, 0.6), l * 0.6, w * 0.7, n - 1);
    if (Math.random() < 0.6) branche(px, py, a + alea(-1.2, 1.2), l * 0.45, w * 0.6, n - 1);
  };
  g.strokeStyle = coul; g.shadowColor = coul; g.shadowBlur = 8; g.lineCap = 'round';
  for (let k = 0; k < 8; k++) branche(128, 128, (k * Math.PI) / 4 + alea(-0.3, 0.3), alea(50, 80), 3.4, 3);
}));
function fissures(p: V3, coul: string, taille: number, duree = 2400): void {
  const f = ajouter(aPlat(new THREE.Mesh(new THREE.PlaneGeometry(taille, taille), additif({ map: texFissures(coul), side: THREE.FrontSide })), 0.008));
  f.position.x = p.x; f.position.z = p.z; f.rotation.z = alea(0, 6);
  void anime(duree, (t) => {
    f.material.opacity = t < 0.1 ? t / 0.1 : t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4;
    if (t >= 1) retirer(f);
  });
}
function fumees(p: V3, n: number, coul: string, taille: number, monte = 0.5, duree = 1000): void {
  for (let k = 0; k < n; k++) {
    const s = sprite(coul, taille, false, texFumee());
    const a = alea(0, 6.3), r = alea(0.05, 0.35), d = duree * alea(0.7, 1.2);
    void anime(d, (t) => {
      s.position.set(p.x + Math.cos(a) * (r + t * 0.3), p.y + 0.05 + H * 0.5 + t * monte, p.z + Math.sin(a) * (r + t * 0.3));
      s.scale.setScalar(taille * (0.6 + t));
      s.material.opacity = 0.85 * Math.sin(t * Math.PI);
      if (t >= 1) retirer(s);
    });
  }
}
function croissant(p: V3, angle: number, coul: string, taille: number, duree = 280): Promise<void> {
  const s = sprite(coul, 1, true, texEntaille());
  s.material.rotation = angle;
  s.position.copy(p);
  return anime(duree, (t) => {
    s.scale.set(taille * Math.min(1, t * 3.5), taille * 0.3, 1);
    s.material.opacity = t < 0.35 ? 1 : 1 - (t - 0.35) / 0.65;
    if (t >= 1) retirer(s);
  });
}
function faisceau(de: V3, a: V3, coul: string, larg: number, duree: number, depthTest = true): Promise<void> {
  const v = new V3().subVectors(a, de);
  const m = ajouter(new THREE.Mesh(new THREE.CylinderGeometry(larg, larg, 1, 12, 1, true), additif({ color: coul, depthTest })));
  m.position.copy(de).addScaledVector(v, 0.5);
  m.quaternion.setFromUnitVectors(HAUT, v.clone().normalize());
  m.scale.y = v.length();
  return anime(duree, (t) => {
    m.material.opacity = (1 - t) * (0.75 + 0.25 * Math.sin(t * 60));
    if (t >= 1) retirer(m);
  });
}
function foudre(haut: V3, bas: V3, coul: string): void {
  const pts = [haut.clone()];
  for (let k = 1; k < 8; k++) { const p = new V3().lerpVectors(haut, bas, k / 8); p.x += alea(-0.22, 0.22); p.z += alea(-0.22, 0.22); pts.push(p); }
  pts.push(bas.clone());
  for (let k = 0; k < pts.length - 1; k++) { void faisceau(pts[k]!, pts[k + 1]!, '#ffffff', 0.018, 320); void faisceau(pts[k]!, pts[k + 1]!, coul, 0.07, 320); }
}
/** Une traînée derrière un objet de la scène, ou derrière un jeton qui bouge. */
function trainee(o: THREE.Object3D | Corps, coul: string, taille: number, duree: number, add = true): Promise<void> {
  const w = new V3();
  return anime(duree, () => {
    if (o instanceof THREE.Object3D) o.getWorldPosition(w); else w.copy(dessus(o.position));
    const s = add ? sprite(coul, taille) : sprite(coul, taille, false, texFumee());
    s.position.copy(w).add(new V3(0, 0.07, 0));
    void anime(300, (t) => {
      s.material.opacity = (1 - t) * (add ? 0.8 : 0.6);
      s.scale.setScalar(taille * (1 - t * 0.5));
      if (t >= 1) retirer(s);
    });
  });
}
async function sautille(c: Corps, h: number, duree: number, delai = 0): Promise<void> {
  if (delai) await attendre(delai);
  const y0 = c.position.y;
  await anime(duree, (t) => { c.position.y = y0 + Math.sin(t * Math.PI) * h; });
}
/** Dégâts montrés : le nombre (dans l'essai du panneau : dans la partie, le jeu l'écrit), un recul, une rougeur. */
function degats(c: Corps, n: number | null, d: V3, force: number): void {
  if (n !== null && demo) texteFlottant(`−${n}`, c.position);
  const p0 = c.position.clone();
  void anime(260 + force * 120, (t) => {
    const k = Math.sin(t * Math.PI) * (0.08 + 0.1 * force);
    c.position.set(p0.x + d.x * k + Math.sin(t * 50) * 0.025 * (1 - t), p0.y, p0.z + d.z * k);
    c.rouge = (1 - t) * 1.3;
  });
}
function texteFlottant(texte: string, p: V3): void {
  const tex = toileTex(256, 128, (g) => {
    g.font = '700 84px "Barlow Semi Condensed", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 10; g.strokeStyle = '#191817'; g.strokeText(texte, 128, 64);
    g.fillStyle = ROUGE; g.fillText(texte, 128, 64);
  });
  const s = ajouter(new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false })));
  s.scale.set(0.9, 0.45, 1);
  const b = dessus(p, 0.4);
  void anime(1100, (t) => {
    s.position.set(b.x, b.y + t * 0.6, b.z);
    s.material.opacity = t < 0.15 ? t / 0.15 : 1 - Math.max(0, (t - 0.6) / 0.4);
    if (t >= 1) { tex.dispose(); retirer(s); }
  });
}
/** L'impact, gradué : fer (commune), cuivre (rare), or (épique). */
function impact(C: Corps, d: V3, niv: Niveau, n: number | null, coul: string = ECLAT[niv]): void {
  const p = dessus(C.position, 0.06);
  const k = [{ n: 7, v: 1.3, r: 0.9, sh: 0.02, l: 0 }, { n: 16, v: 1.9, r: 1.4, sh: 0.05, l: 14 }, { n: 30, v: 2.7, r: 2.2, sh: 0.12, l: 34 }][niv]!;
  eclats(p, coul, k.n, k.v, 650);
  void ondeSol(C.position, coul, k.r, 480 + niv * 160);
  if (niv >= 1) { eclair(p, coul, k.l, 420); fumees(C.position, 2 + niv * 3, '#8a8075', 0.45); }
  if (niv === 2) {
    ralenti(0.28, 420);
    fissures(C.position, coul, 1.6);
    plusTard(120, () => void ondeSol(C.position, '#ffffff', 1.5, 500, 0.04));
    eclats(p, '#ffd9a0', 10, 0.6, 1600, 0.05, -0.4);
  }
  secouer(k.sh);
  degats(C, n, d, niv);
}
function coupLeger(C: Corps, d: V3, coul: string): void {
  eclats(dessus(C.position, 0.06), coul, 5, 1.1, 450);
  degats(C, null, d, 0);
  secouer(0.015);
}
/** L'élan des épiques : la lumière converge vers le pion. */
async function charge(A: Corps, coul: string): Promise<void> {
  const c = dessus(A.position, 0.1), col = sprite(coul, 0.2);
  col.position.copy(c);
  for (let k = 0; k < 18; k++) {
    const s = sprite(coul, 0.08), a = alea(0, 6.3), h = alea(0, 0.8), dl = alea(0, 250);
    void anime(650, (t) => {
      const u = Math.max(0, (t * 650 - dl) / (650 - dl));
      s.position.set(c.x + Math.cos(a) * 1.1 * (1 - u), c.y + h * (1 - u), c.z + Math.sin(a) * 1.1 * (1 - u));
      s.material.opacity = Math.sin(u * Math.PI);
      if (t >= 1) retirer(s);
    });
  }
  eclair(c, coul, 18, 800);
  await anime(650, (t) => { col.scale.set(0.4 + t * 0.5, 0.4 + t * 1.4, 1); col.material.opacity = t; });
  void anime(250, (t) => { col.material.opacity = 1 - t; if (t >= 1) retirer(col); });
}
function fleche(coul: string): THREE.Group {
  const g = new THREE.Group();
  const fut = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 6), new THREE.MeshStandardMaterial({ color: '#C9B79A', roughness: 0.6 }));
  const pointe = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.09, 8), new THREE.MeshStandardMaterial({ color: coul, metalness: 0.5, roughness: 0.3, emissive: coul, emissiveIntensity: 0.3 }));
  pointe.position.y = 0.25;
  const plume = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.004), new THREE.MeshStandardMaterial({ color: '#EEE7DA' }));
  plume.position.y = -0.18;
  g.add(fut, pointe, plume);
  // Un peu plus grande que dans la première maquette : la vue du plateau est plus lointaine.
  g.scale.setScalar(1.6);
  return ajouter(g);
}
async function trajectoire(obj: THREE.Object3D, de: V3, a: V3, hauteur: number, duree: number, orienter = true): Promise<void> {
  const prec = de.clone(), v = new V3();
  await anime(duree, (t) => {
    const p = new V3().lerpVectors(de, a, t);
    p.y += Math.sin(t * Math.PI) * hauteur;
    if (orienter) { v.subVectors(p, prec); if (v.lengthSq() > 1e-7) obj.quaternion.setFromUnitVectors(HAUT, v.normalize()); }
    prec.copy(p);
    obj.position.copy(p);
  });
}
/** Les jetons proches d'un point (sauf ceux donnés), comme corps du geste. */
function proches(p: V3, r: number, sauf: Corps[]): Corps[] {
  const exclus = new Set(sauf.map((c) => c.el));
  return jetonsVus
    .filter((j) => j.forme !== 'batiment' && !exclus.has(j.el) && distXZ(j.ancre.position, p) < r)
    .map((j) => corpsDe(j.el, j.ancre.position));
}

// ---------------------------------------------------------------- les gestes

/** Ce que le geste reçoit : l'attaquant, la cible, le palier, les dégâts, la couleur de sa divinité. */
interface Coup { A: Corps; C: Corps; niv: Niveau; n: number | null; coul: string }
interface Geste {
  /** Ce que fait le geste, puis ce qu'ajoutent le cuivre et l'or. */
  texte: readonly [string, string, string, string];
  /** Temps jusqu'au coup (ms, temps du geste), pour que le jeu écrive les dégâts au bon moment. */
  coup(niv: Niveau, cases: number): number;
  jouer(c: Coup): Promise<void>;
}

const guerrier: Geste = {
  texte: ['Le coup de taille, de haut en bas.', 'il recule, se dresse et abat son arme', 'une traînée de cuivre suit le coup, une entaille éclate sur la cible', 'il tourne sur lui-même dans un halo d\'or avant de frapper ; le temps ralentit à l\'impact et le plateau se fend'],
  coup: (niv) => [510, 500, 1800][niv]!,
  async jouer({ A, C, niv, n }) {
    const a0 = A.position.clone(), d = dirXZ(a0, C.position), recul = a0.clone().addScaledVector(d, -0.15), contact = contactDe(a0, C.position);
    if (niv === 2) {
      await charge(A, ECLAT[2]);
      void trainee(A, ECLAT[2], 0.16, 650);
      await anime(650, (t) => { A.quaternion.setFromAxisAngle(HAUT, lisse(t) * Math.PI * 2); A.position.y = Math.sin(t * Math.PI) * 0.3 + lisse(t) * 0.2; });
      A.quaternion.identity();
    }
    const y0 = A.position.y;
    await anime(niv ? 360 : 340, (t) => { const k = lisse(t); A.position.set(a0.x + (recul.x - a0.x) * k, y0 + k * (0.3 + 0.1 * niv), a0.z + (recul.z - a0.z) * k); inclinaison(A, d, -0.4 * k); });
    const yh = A.position.y;
    if (niv >= 1) void trainee(A, ECLAT[niv], 0.12 + 0.04 * niv, 170);
    await anime(niv ? 140 : 170, (t) => { A.position.lerpVectors(recul, contact, t * t); A.position.y = yh * (1 - t * t); inclinaison(A, d, -0.4 + 0.9 * t); });
    if (niv >= 1) void croissant(dessus(new V3().lerpVectors(contact, C.position, 0.6), 0.2), -0.9, ECLAT[niv], 0.9 + 0.4 * niv);
    impact(C, d, niv, n);
    await anime(400, (t) => { A.position.lerpVectors(contact, a0, lisse(t)); inclinaison(A, d, 0.5 * (1 - lisse(t))); });
  },
};

const chevalier: Geste = {
  texte: ['La charge en ligne droite.', 'il prend du recul et charge', 'la poussière vole au départ, une traînée de cuivre suit la charge et la pointe perce la cible', 'il se charge de lumière, et une lance d\'or transperce la cible et file au-delà'],
  coup: (niv) => [530, 530, 1140][niv]!,
  async jouer({ A, C, niv, n }) {
    const a0 = A.position.clone(), d = dirXZ(a0, C.position), depart = a0.clone().addScaledVector(d, niv === 2 ? -0.55 : -0.35), contact = contactDe(a0, C.position);
    await anime(320, (t) => { A.position.lerpVectors(a0, depart, lisse(t)); A.position.y = Math.sin(t * Math.PI) * 0.12; inclinaison(A, d, -0.2 * lisse(t)); });
    if (niv === 2) await charge(A, ECLAT[2]);
    fumees(depart, 2 + niv * 2, '#8a8075', 0.35, 0.25);
    if (niv >= 1) void trainee(A, ECLAT[niv], 0.14 + 0.03 * niv, niv === 2 ? 170 : 210);
    await anime(niv === 2 ? 170 : 210, (t) => { A.position.lerpVectors(depart, contact, t * t); A.position.y = 0.04; inclinaison(A, d, 0.3); });
    if (niv === 2) void faisceau(dessus(C.position.clone().addScaledVector(d, -0.4), 0.05), dessus(C.position.clone().addScaledVector(d, 1.8), 0.05), ECLAT[2], 0.05, 520);
    if (niv >= 1) void faisceau(dessus(contact, 0.05), dessus(C.position.clone().addScaledVector(d, 0.35), 0.05), '#ffffff', 0.02, 200);
    impact(C, d, niv, n);
    await anime(450, (t) => { A.position.lerpVectors(contact, a0, lisse(t)); A.position.y = 0; inclinaison(A, d, 0.3 * (1 - t)); });
  },
};

const colosse: Geste = {
  texte: ['Le saut écrasant : le sol tremble.', 'il se soulève lentement et retombe ; l\'onde atteint la cible', 'plus haut, il perd des gravats ; le sol se fend et les pions voisins sautent', 'il s\'élève très haut, retombe au ralenti, le plateau se fend d\'or et tous les pions proches sautent'],
  coup: (niv, cases) => [690, 870, 2185][niv]! + 110 * Math.max(0, cases - 0.25),
  async jouer({ A, C, niv, n }) {
    const a0 = A.position.clone(), d = dirXZ(a0, C.position), point = a0.clone().addScaledVector(d, 0.25);
    if (niv === 2) await charge(A, ECLAT[2]);
    const h = [0.45, 0.75, 1.25][niv]!, monte = [520, 700, 950][niv]!;
    if (niv >= 1) fumees(a0, 3 + niv * 2, '#8a8075', 0.45, 0.2);
    await anime(monte, (t) => {
      const k = lisse(t);
      A.position.set(a0.x + (point.x - a0.x) * k, h * k, a0.z + (point.z - a0.z) * k);
      A.quaternion.setFromEuler(new THREE.Euler(Math.sin(t * 9) * 0.03 * k, 0, Math.cos(t * 7) * 0.03 * k));
      if (niv >= 1 && Math.random() < 0.3) eclats(A.position.clone(), '#8a8075', 1, 0.1, 500, 0.05, 3);
    });
    if (niv === 2) ralenti(0.35, 500);
    await anime(niv === 2 ? 260 : 170, (t) => { A.position.y = h * (1 - t * t * t); });
    A.quaternion.identity();
    secouer([0.04, 0.09, 0.18][niv]!);
    void ondeSol(point, ECLAT[niv], 1.3 + niv * 0.9, 700, 0.1);
    void ondeSol(point, '#8a8075', 1.6 + niv, 900, 0.12, false);
    fumees(point, 4 + niv * 3, '#8a8075', 0.5, 0.3);
    if (niv >= 1) fissures(point, niv === 2 ? ECLAT[2] : '#6b5a44', 0.9 + niv * 0.6);
    if (niv >= 1) for (const j of proches(point, niv === 1 ? 1.6 : 2.6, [A, C])) void sautille(j, 0.12 + 0.08 * niv, 300, distXZ(j.position, point) * 110);
    await attendre(distXZ(C.position, point) * 110);
    impact(C, d, niv, n);
    void sautille(C, 0.12 + 0.1 * niv, 300);
    await anime(500, (t) => { A.position.lerpVectors(point, a0, lisse(t)); });
  },
};

const frenesie: Geste = {
  texte: ['La frénésie : plusieurs coups de suite.', '2 coups', '3 coups, avec des traînées et des entailles rouges', '5 coups dans un tourbillon rouge, le dernier au ralenti'],
  coup: (niv) => [335, 540, 1600][niv]!,
  async jouer({ A, C, niv, n }) {
    const a0 = A.position.clone(), d = dirXZ(a0, C.position), cote = new V3(d.z, 0, -d.x), contact = contactDe(a0, C.position, 0.66);
    const coups = [2, 3, 5][niv]!;
    if (niv === 2) { await charge(A, ROUGE); void ondeSol(a0, ROUGE, 1.2, 1400, 0.05); }
    for (let k = 0; k < coups; k++) {
      const s = (k % 2 ? 1 : -1) * 0.14, p = contact.clone().addScaledVector(cote, s), dern = k === coups - 1;
      if (niv >= 1) void trainee(A, ROUGE, 0.11, 120);
      await anime(dern ? 130 : 105, (t) => {
        A.position.lerpVectors(a0, p, t * t);
        inclinaison(A, d, 0.35 * t);
        if (niv === 2) A.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(HAUT, t * 6.3));
      });
      void croissant(dessus(p.clone().addScaledVector(d, 0.3), 0.15), s > 0 ? 0.8 : -0.8, niv ? ROUGE : ECLAT[0], 0.7 + 0.15 * niv, 220);
      if (dern) impact(C, d, niv, n, niv ? ROUGE : ECLAT[0]); else coupLeger(C, d, niv ? ROUGE : ECLAT[0]);
      const retour = dern ? a0 : contact.clone().addScaledVector(d, -0.2);
      await anime(dern ? 380 : 100, (t) => { A.position.lerpVectors(p, retour, lisse(t)); inclinaison(A, d, 0.35 * (1 - t)); });
    }
  },
};

const escrime: Geste = {
  texte: ['L\'escrime : feinte, puis estocade.', 'une feinte, puis une estocade fine', 'une parade étincelante, puis deux estocades', 'il disparaît, réapparaît derrière la cible et la taille en croix d\'or, au ralenti'],
  coup: (niv) => [295, 690, 1123][niv]!,
  async jouer({ A, C, niv, n }) {
    const a0 = A.position.clone(), d = dirXZ(a0, C.position), feinte = a0.clone().addScaledVector(d, -0.14), contact = contactDe(a0, C.position, 0.7);
    if (niv === 2) {
      await charge(A, ECLAT[2]);
      fumees(a0, 4, '#8a8075', 0.35, 0.3);
      eclats(dessus(a0, 0.1), ECLAT[2], 10, 1, 400);
      await anime(150, (t) => opacite(A, 1 - t));
      A.position.copy(C.position.clone().addScaledVector(d, 0.72));
      await anime(90, (t) => opacite(A, t));
      ralenti(0.3, 520);
      void croissant(dessus(C.position, 0.2), 0.8, ECLAT[2], 1.6, 320);
      await attendre(70);
      void croissant(dessus(C.position, 0.2), -0.8, ECLAT[2], 1.6, 320);
      impact(C, d.clone().negate(), 2, n);
      await attendre(380);
      await anime(150, (t) => opacite(A, 1 - t));
      A.position.copy(a0);
      await anime(150, (t) => opacite(A, t));
      return;
    }
    await anime(200, (t) => { A.position.lerpVectors(a0, feinte, lisse(t)); inclinaison(A, d, -0.15 * t); });
    if (niv === 1) {
      const s = sprite('#ffffff', 0.4);
      s.position.copy(dessus(feinte.clone().addScaledVector(d, 0.45), 0.08));
      void anime(220, (t) => { s.material.opacity = 1 - t; if (t >= 1) retirer(s); });
      eclats(s.position.clone(), ECLAT[1], 6, 0.9, 350);
      await attendre(160);
    }
    for (let k = 0; k <= niv; k++) {
      await anime(95, (t) => { A.position.lerpVectors(feinte, contact, t); inclinaison(A, d, 0.2 * t); });
      void faisceau(dessus(contact.clone().addScaledVector(d, 0.3), 0.08), dessus(C.position.clone().addScaledVector(d, 0.2), 0.08), '#ffffff', 0.012, 180);
      if (k === niv) impact(C, d, niv, n); else coupLeger(C, d, ECLAT[1]);
      await anime(k === niv ? 320 : 140, (t) => { A.position.lerpVectors(contact, k === niv ? a0 : feinte, lisse(t)); inclinaison(A, d, 0.2 * (1 - t)); });
    }
  },
};

const bouclier: Geste = {
  texte: ['Le coup de bouclier.', 'il se cabre et pousse la cible', 'un bouclier de runes le précède et frappe', 'il attire la cible à lui, puis un dôme d\'or s\'ouvre et la rejette'],
  coup: (niv) => [380, 380, 1625][niv]!,
  async jouer({ A, C, niv, n }) {
    const a0 = A.position.clone(), d = dirXZ(a0, C.position), c0 = C.position.clone();
    if (niv === 2) {
      const vert = '#A9CDB8';
      await charge(A, vert);
      for (let k = 0; k < 14; k++) {
        const s = sprite(vert, 0.09), dl = k * 40;
        void anime(600, (t) => {
          const u = Math.max(0, Math.min(1, (t * 600 - dl) / 300));
          s.position.lerpVectors(dessus(c0, 0.05), dessus(a0, 0.05), u);
          s.material.opacity = Math.sin(u * Math.PI);
          if (t >= 1) retirer(s);
        });
      }
      const tire = c0.clone().addScaledVector(d, -0.25);
      await anime(550, (t) => { C.position.lerpVectors(c0, tire, lisse(t)); });
      const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, f: { value: 1 }, coul: { value: new THREE.Color('#F2CF8E') } }, vertexShader: VERTEX_DOME, fragmentShader: FRAGMENT_DOME, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
      const dome = ajouter(new THREE.Mesh(new THREE.SphereGeometry(0.5, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat));
      dome.position.copy(a0);
      ralenti(0.4, 450);
      void anime(800, (t) => { dome.scale.set(1 + t * 2.4, (1 + t * 2.4) * 0.6, 1 + t * 2.4); mat.uniforms.t!.value = t * 3; mat.uniforms.f!.value = 1 - t; if (t >= 1) retirer(dome); });
      await attendre(170);
      impact(C, d, 2, n);
      const loin = c0.clone().addScaledVector(d, 0.35);
      await anime(350, (t) => { C.position.lerpVectors(tire, loin, lisse(t)); });
      await anime(400, (t) => { C.position.lerpVectors(loin, c0, lisse(t)); });
      return;
    }
    const contact = contactDe(a0, c0, 0.58);
    const runes = niv === 1 ? ajouter(new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.75), additif({ map: texAnneau('#E08A5C', true) }))) : null;
    runes?.quaternion.setFromUnitVectors(new V3(0, 0, 1), d);
    const place = () => { runes?.position.copy(dessus(A.position.clone().addScaledVector(d, 0.48), 0.15)); };
    await anime(260, (t) => { inclinaison(A, d, -0.45 * lisse(t)); A.position.y = 0.1 * t; place(); if (runes) runes.material.opacity = t; });
    await anime(120, (t) => { A.position.lerpVectors(a0, contact, t * t); A.position.y = 0.1 * (1 - t); inclinaison(A, d, -0.45 + 0.55 * t); place(); });
    impact(C, d, niv, n);
    const pousse = c0.clone().addScaledVector(d, 0.2 + 0.1 * niv);
    void anime(260, (t) => { C.position.lerpVectors(c0, pousse, Math.sin(t * Math.PI)); });
    if (runes) void anime(300, (t) => { runes.material.opacity = 1 - t; runes.scale.setScalar(1 + t * 0.6); if (t >= 1) retirer(runes); });
    await anime(380, (t) => { A.position.lerpVectors(contact, a0, lisse(t)); inclinaison(A, d, 0.1 * (1 - t)); });
  },
};

const bond: Geste = {
  texte: ['Le bond par-dessus les pions et le coup en piqué.', 'un bond par-dessus les pions et un coup en piqué', 'poussière au départ et à l\'arrivée, traînée de cuivre', 'un saut très haut avec une vrille, un piqué au ralenti et une onde de choc'],
  coup: (niv) => [660, 660, 1837][niv]!,
  async jouer({ A, C, niv, n }) {
    const a0 = A.position.clone(), d = dirXZ(a0, C.position), atterrit = contactDe(a0, C.position, 0.55), h = [0.8, 1.0, 1.7][niv]!;
    if (niv === 2) await charge(A, ECLAT[2]);
    if (niv >= 1) { fumees(a0, 3 + niv * 2, '#8a8075', 0.4, 0.2); void trainee(A, ECLAT[niv], 0.13 + 0.03 * niv, niv === 2 ? 820 : 520); }
    await anime(140, (t) => { A.position.y = -0.03 * Math.sin(t * Math.PI); });
    const axe = new V3(d.z, 0, -d.x).normalize();
    if (niv === 2) plusTard(520, () => ralenti(0.35, 380));
    await anime(niv === 2 ? 800 : 520, (t) => {
      const p = new V3().lerpVectors(a0, atterrit, t);
      p.y = Math.sin(t * Math.PI) * h;
      A.position.copy(p);
      A.quaternion.setFromAxisAngle(axe, niv === 2 ? lisse(t) * Math.PI * 2 + 0.4 * t : 0.5 * Math.sin(t * Math.PI) * (t > 0.5 ? 1 : -0.6));
    });
    if (niv >= 1) fumees(atterrit, 2 + niv * 2, '#8a8075', 0.4, 0.2);
    if (niv === 2) void ondeSol(atterrit, ECLAT[2], 2, 700, 0.08);
    impact(C, d, niv, n);
    await attendre(120);
    await anime(480, (t) => { const p = new V3().lerpVectors(atterrit, a0, t); p.y = Math.sin(t * Math.PI) * 0.5; A.position.copy(p); A.quaternion.identity(); });
  },
};

const ombre: Geste = {
  texte: ['L\'ombre : il disparaît et frappe dans le dos.', 'il s\'efface, frappe de dos, puis revient', 'fumée noire à chaque disparition, traînée d\'ombre, entaille rouge', 'trois ombres de lui frappent de trois côtés, puis il tranche en croix d\'or'],
  coup: (niv) => [370, 370, 1520][niv]!,
  async jouer({ A, C, niv, n }) {
    const a0 = A.position.clone(), d = dirXZ(a0, C.position), c0 = C.position.clone();
    const disparaitre = async (p: V3) => { if (niv >= 1) fumees(p, 3 + niv * 2, '#3a3236', 0.45, 0.3); await anime(160, (t) => opacite(A, 1 - t)); };
    const apparaitre = async (p: V3) => { A.position.copy(p); if (niv >= 1) fumees(p, 3, '#3a3236', 0.4, 0.2); await anime(110, (t) => opacite(A, t)); };
    if (niv === 2) {
      await charge(A, '#C7A6C9');
      await disparaitre(a0);
      const clones: THREE.Mesh[] = [];
      for (const ang of [2.3, -2.3, 0]) {
        const p = c0.clone().addScaledVector(d.clone().applyAxisAngle(HAUT, ang), 0.75);
        // Une ombre du jeton : son corps, d'encre, à sa taille.
        const geo = A.mesh?.geometry ?? new THREE.CylinderGeometry(0.43, 0.43, H, 32).translate(0, H / 2, 0);
        const g = ajouter(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#120e12', transparent: true, opacity: 0, depthWrite: false })));
        (geo as THREE.BufferGeometry & { partagee?: boolean }).partagee = !!A.mesh;
        if (A.mesh) g.scale.copy(A.mesh.scale);
        g.position.copy(p);
        clones.push(g);
        await anime(110, (t) => { (g.material as THREE.MeshBasicMaterial).opacity = t * 0.8; });
        const dd = dirXZ(p, c0);
        await anime(90, (t) => { g.position.lerpVectors(p, c0.clone().addScaledVector(dd, -0.55), t); });
        void croissant(dessus(c0, 0.1), alea(-1, 1), '#C7A6C9', 1, 220);
        coupLeger(C, dd, '#C7A6C9');
      }
      await apparaitre(c0.clone().addScaledVector(d, 0.72));
      ralenti(0.3, 450);
      void croissant(dessus(c0, 0.1), 0.8, ECLAT[2], 1.6, 320);
      void croissant(dessus(c0, 0.1), -0.8, ECLAT[2], 1.6, 320);
      impact(C, d.clone().negate(), 2, n);
      for (const g of clones) { fumees(g.position, 3, '#3a3236', 0.4, 0.3); void anime(400, (t) => { (g.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - t); if (t >= 1) retirer(g); }); }
      await attendre(380);
      await disparaitre(A.position.clone());
      await apparaitre(a0);
      return;
    }
    if (niv === 1) void trainee(A, '#2b2128', 0.3, 200, false);
    await disparaitre(a0);
    const derriere = c0.clone().addScaledVector(d, 0.72);
    await apparaitre(derriere);
    await anime(100, (t) => { A.position.lerpVectors(derriere, c0.clone().addScaledVector(d, 0.55), t); });
    if (niv === 1) void croissant(dessus(c0, 0.1), -0.7, ROUGE, 1.0, 240);
    impact(C, d.clone().negate(), niv, n);
    await attendre(250);
    await disparaitre(A.position.clone());
    await apparaitre(a0);
  },
};

const tirEnCloche: Geste = {
  texte: ['Le tir en cloche.', 'il bande son arc : une flèche', 'deux flèches à traînée de cuivre', 'une flèche d\'or monte au ciel, puis une pluie de flèches s\'abat sur la cible'],
  coup: (niv) => [730, 1060, 2485][niv]!,
  async jouer({ A, C, niv, n }) {
    const a0 = A.position.clone(), d = dirXZ(a0, C.position), c0 = C.position.clone();
    const tirer = async (de: V3, a: V3, haut: number, duree: number, coul: string, avecTrainee: boolean) => {
      const f = fleche(coul);
      if (avecTrainee) void trainee(f, coul, 0.1, duree);
      await trajectoire(f, de, a, haut, duree);
      retirer(f);
    };
    if (niv === 2) await charge(A, ECLAT[2]);
    await anime(300, (t) => inclinaison(A, d, -0.3 * lisse(t)));
    if (niv === 2) {
      const f = fleche(ECLAT[2]);
      void trainee(f, ECLAT[2], 0.14, 420);
      void anime(160, (t) => inclinaison(A, d, -0.3 * (1 - t)));
      await trajectoire(f, dessus(a0, 0.05), a0.clone().add(new V3(0, 4, 0)), 0, 420);
      retirer(f);
      await attendre(260);
      const plantees: THREE.Group[] = [];
      for (let k = 0; k < 8; k++) {
        const cible = k === 7 ? dessus(c0, -0.02) : c0.clone().add(new V3(alea(-0.75, 0.75), 0.02, alea(-0.75, 0.75)));
        const fk = fleche(ECLAT[2]);
        void trainee(fk, ECLAT[2], 0.08, 330);
        const depart = cible.clone().add(new V3(-d.x * 1.2, 3.4, -d.z * 1.2));
        void (async () => {
          await trajectoire(fk, depart, cible, 0, 330);
          plantees.push(fk);
          eclats(cible, ECLAT[2], 4, 0.7, 350);
          if (k === 7) { ralenti(0.3, 380); impact(C, d, 2, n); }
        })();
        await attendre(75);
      }
      await attendre(900);
      for (const f2 of plantees) void anime(400, (t) => { f2.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) { m.transparent = true; m.opacity = 1 - t; } }); if (t >= 1) retirer(f2); });
      return;
    }
    for (let k = 0; k <= niv; k++) {
      void anime(120, (t) => inclinaison(A, d, -0.3 * (1 - t)));
      const dern = k === niv, t0 = tirer(dessus(a0, 0.05), dessus(c0, 0.03), 0.55 + 0.1 * distXZ(a0, c0), 430, ECLAT[niv], niv >= 1);
      if (!dern) {
        await attendre(160);
        void anime(160, (t) => inclinaison(A, d, -0.3 * t));
        void t0.then(() => coupLeger(C, d, ECLAT[1]));
        await attendre(170);
      } else {
        await t0;
        impact(C, d, niv, n);
      }
    }
    await attendre(300);
  },
};

const tirTendu: Geste = {
  texte: ['Le tir tendu, de très loin.', 'un point rouge se pose sur la cible, puis un tir sec', 'la ligne de visée apparaît, la lunette brille avant le tir', 'il se charge de lumière ; un rayon d\'or traverse la cible et file au-delà, au ralenti'],
  coup: (niv) => [550, 770, 1570][niv]!,
  async jouer({ A, C, niv, n }) {
    const a0 = A.position.clone(), d = dirXZ(a0, C.position), c0 = C.position.clone();
    if (niv === 2) await charge(A, ECLAT[2]);
    const point = sprite(ROUGE, 0.18);
    point.position.copy(dessus(c0, 0.02));
    let ligne: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial> | null = null;
    if (niv >= 1) {
      ligne = ajouter(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 6, 1, true), additif({ color: ROUGE })));
      const de = dessus(a0, 0.08), v = new V3().subVectors(dessus(c0, 0.08), de);
      ligne.position.copy(de).addScaledVector(v, 0.5);
      ligne.quaternion.setFromUnitVectors(HAUT, v.clone().normalize());
      ligne.scale.y = v.length();
    }
    await anime(niv === 2 ? 700 : 550, (t) => { point.material.opacity = 0.6 + 0.4 * Math.sin(t * 30); point.scale.setScalar(0.25 - t * 0.1); if (ligne) ligne.material.opacity = 0.35 * t; inclinaison(A, d, -0.08 * t); });
    if (niv >= 1) {
      const g = sprite('#ffffff', 0.1);
      g.position.copy(dessus(a0, 0.08)).addScaledVector(d, 0.35);
      await anime(220, (t) => { g.scale.setScalar(0.1 + Math.sin(t * Math.PI) * (niv === 2 ? 1.6 : 0.7)); g.material.opacity = Math.sin(t * Math.PI); if (t >= 1) retirer(g); });
    }
    retirer(point);
    if (ligne) retirer(ligne);
    const recul = a0.clone().addScaledVector(d, -0.1 - 0.05 * niv);
    void anime(260, (t) => { A.position.lerpVectors(recul, a0, lisse(t)); inclinaison(A, d, -0.15 * (1 - t)); });
    const de = dessus(a0, 0.08);
    if (niv === 2) {
      ralenti(0.3, 520);
      const loin = dessus(c0.clone().addScaledVector(d, 2.2), 0.08);
      void faisceau(de, loin, ECLAT[2], 0.09, 700, false);
      void faisceau(de, loin, '#ffffff', 0.025, 700, false);
    } else void faisceau(de, dessus(c0, 0.08), niv ? ECLAT[1] : '#ffffff', 0.015 + 0.01 * niv, 160);
    eclats(de.clone().addScaledVector(d, 0.4), '#ffd9a0', 4 + niv * 3, 0.8, 300);
    impact(C, d, niv, n);
    await attendre(400);
  },
};

const sort: Geste = {
  texte: ['Le sort, à la couleur de sa divinité.', 'un orbe se forme au-dessus de lui et file sur la cible', 'un cercle de runes s\'allume sous lui, il lévite ; l\'orbe file en spirale', 'deux cercles de runes, trois orbes tournent autour de lui puis appellent la foudre sur la cible'],
  coup: (niv) => [1280, 1280, 2507][niv]!,
  async jouer({ A, C, niv, n, coul }) {
    const a0 = A.position.clone(), d = dirXZ(a0, C.position), c0 = C.position.clone();
    const cercle = (p: V3, taille: number) => {
      const m = ajouter(aPlat(new THREE.Mesh(new THREE.PlaneGeometry(taille, taille), additif({ map: texAnneau(coul, true), opacity: 0 })), 0.014));
      m.position.x = p.x; m.position.z = p.z;
      return m;
    };
    const cercles: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
    if (niv >= 1) { cercles.push(cercle(a0, niv === 2 ? 1.8 : 1.3)); if (niv === 2) cercles.push(cercle(c0, 1.6)); }
    const lev = [0, 0.22, 0.42][niv]!;
    const arreter = continu(() => { for (const [k, c] of cercles.entries()) c.rotation.z += (k ? -0.02 : 0.015) * vitesseTemps; });
    await anime(450, (t) => { A.position.y = lev * lisse(t); for (const c of cercles) c.material.opacity = t; });
    if (niv < 2) {
      const orbe = sprite(coul, 0.1), coeur = sprite('#ffffff', 0.05), haut = dessus(a0, 0.45 + lev);
      orbe.position.copy(haut);
      await anime(350, (t) => { orbe.scale.setScalar(0.1 + t * (0.35 + 0.15 * niv)); coeur.scale.setScalar(0.05 + t * 0.15); coeur.position.copy(orbe.position); });
      void trainee(orbe, coul, 0.16 + 0.05 * niv, 480);
      const cote = new V3(d.z, 0, -d.x);
      await anime(480, (t) => {
        const p = new V3().lerpVectors(haut, dessus(c0, 0.05), t);
        p.y += Math.sin(t * Math.PI) * 0.4;
        if (niv === 1) { p.addScaledVector(cote, Math.sin(t * 14) * 0.18 * (1 - t)); p.y += Math.cos(t * 14) * 0.18 * (1 - t); }
        orbe.position.copy(p); coeur.position.copy(p);
      });
      retirer(orbe); retirer(coeur);
      eclats(dessus(c0, 0.05), coul, 10 + niv * 8, 1.4, 600);
      impact(C, d, niv, n, coul);
    } else {
      await charge(A, coul);
      const orbes = [0, 1, 2].map(() => sprite(coul, 0.3));
      const centre = dessus(a0, 0.5 + lev), haut = c0.clone().add(new V3(0, 2.4, 0));
      await anime(700, (t) => orbes.forEach((o, k) => { const a = t * 9 + k * 2.09; o.position.set(centre.x + Math.cos(a) * 0.45, centre.y + Math.sin(t * 6 + k) * 0.08, centre.z + Math.sin(a) * 0.45); }));
      await anime(450, (t) => orbes.forEach((o, k) => {
        const a = 9 + t * 6 + k * 2.09, r = 0.45 * (1 - t);
        o.position.set(centre.x + (haut.x - centre.x) * lisse(t) + Math.cos(a) * r, centre.y + (haut.y - centre.y) * lisse(t), centre.z + (haut.z - centre.z) * lisse(t) + Math.sin(a) * r);
      }));
      for (const o of orbes) retirer(o);
      const boule = sprite(coul, 0.9);
      boule.position.copy(haut);
      eclair(haut, coul, 20, 600);
      ralenti(0.35, 600);
      foudre(haut, dessus(c0, 0), coul);
      await attendre(90);
      foudre(haut, dessus(c0, 0), coul);
      void anime(500, (t) => { boule.material.opacity = 1 - t; if (t >= 1) retirer(boule); });
      impact(C, d, 2, n, coul);
      void ondeSol(c0, coul, 2.4, 800, 0.05);
    }
    await attendre(300);
    await anime(400, (t) => { A.position.y = lev * (1 - lisse(t)); for (const c of cercles) c.material.opacity = 1 - t; });
    for (const c of cercles) retirer(c);
    arreter();
  },
};

/** La bombe en cloche, qui touche en croix ; `arc` : hauteur de la cloche (par case), `vol` : durée (ms). */
function bombarde(arc: number, vol: (cases: number) => number, nom: string): Geste {
  return {
    texte: [nom, 'une bombe : la cible et les 4 cases en croix sont touchées', 'explosion plus grande, braises et fumée ; les voisins encaissent et sautent', 'trois bombes, une tempête de feu, le plateau se fend'],
    coup: (niv, cases) => (niv === 2 ? 650 + 2 * 410 + 180 : 180) + vol(cases),
    async jouer({ A, C, niv, n }) {
      const a0 = A.position.clone(), d = dirXZ(a0, C.position), c0 = C.position.clone(), voisins = proches(c0, 1.2, [A, C]);
      const explosion = (p: V3, force: number, dern: boolean) => {
        const flash = sprite('#ffb070', 1);
        flash.position.copy(dessus(p, 0.1));
        void anime(380, (t) => { flash.scale.setScalar((0.6 + t * 1.2) * (1 + force * 0.5)); flash.material.opacity = (1 - t) ** 1.5; if (t >= 1) retirer(flash); });
        eclats(dessus(p, 0.05), '#E0A06E', 10 + force * 10, 1.6 + force * 0.6, 700);
        eclats(dessus(p, 0.05), '#ffd9a0', 6 + force * 4, 1.1, 500);
        fumees(p, 3 + force * 3, '#5a524a', 0.55 + force * 0.15, 0.6 + force * 0.3, 1400);
        eclair(p, '#E0A06E', 12 + force * 14, 500);
        secouer(0.04 + 0.05 * force);
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const q = p.clone().add(new V3(dx, 0, dz));
          void ondeSol(q, '#E0A06E', 0.55, 380, 0.08);
          eclats(dessus(q, 0), '#E0A06E', 3 + force * 2, 0.7, 400);
        }
        if (dern) {
          impact(C, d, niv, n, '#E0A06E');
          for (const v of voisins) { degats(v, n, dirXZ(c0, v.position), 0); if (niv >= 1) void sautille(v, 0.15, 280); }
        }
      };
      const bombe = () => {
        const b = ajouter(new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), new THREE.MeshStandardMaterial({ color: '#2a2622', metalness: 0.4, roughness: 0.5 })));
        const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: texLueur('#ffd9a0'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
        m.scale.setScalar(0.14); m.position.y = 0.1; m.renderOrder = 6;
        b.add(m);
        return b;
      };
      if (niv === 2) await charge(A, '#E0A06E');
      const cote = new V3(d.z, 0, -d.x);
      const cibles = niv === 2 ? [c0.clone().addScaledVector(cote, 1), c0.clone().addScaledVector(cote, -1), c0] : [c0];
      for (const [k, cible] of cibles.entries()) {
        await anime(180, (t) => inclinaison(A, d, -0.25 * Math.sin(t * Math.PI)));
        fumees(a0.clone().addScaledVector(d, 0.3), 2, '#8a8075', 0.3, 0.3);
        const b = bombe(), dern = k === cibles.length - 1, cases = distXZ(a0, cible);
        void (async () => {
          await trajectoire(b, dessus(a0, 0.1), dessus(cible, 0), arc * Math.max(1, cases), vol(cases), false);
          retirer(b);
          if (dern && niv === 2) ralenti(0.3, 450);
          explosion(cible, niv === 2 && dern ? 2 : niv, dern);
          if (niv === 2) fissures(cible, '#E0A06E', 1.2);
        })();
        await attendre(niv === 2 ? 230 : 0);
      }
      await attendre(vol(distXZ(a0, c0)) + 1400);
    },
  };
}

/** Le geste de chaque archétype du jeu. */
export const GESTES: Record<string, Geste> = {
  Guerrier: guerrier,
  Chevalier: chevalier,
  Colosse: colosse,
  'Archée': tirEnCloche,
  "Tireur d'élite": tirTendu,
  Mage: sort,
  Occultiste: sort,
  Assassin: ombre,
  Eclaireur: bond,
  Moine: escrime,
  Vermine: frenesie,
  'Bélier': bouclier,
  Canon: bombarde(0.18, (c) => 300 + 40 * c, 'Le boulet tendu, qui touche en croix.'),
  'Engin de siège': bombarde(0.45, (c) => 450 + 60 * c, 'La pierre lancée très haut, qui retombe et touche en croix.'),
  Tour: tirEnCloche,
};
/** De quel geste de la première maquette vient celui d'un archétype (pour le panneau). */
export const ORIGINE: Record<string, string> = {
  'Archée': 'Archer', Tour: 'Archer', "Tireur d'élite": 'Tireur d\'élite', Mage: 'Mage', Occultiste: 'Mage', Assassin: 'Assassin',
  Eclaireur: 'Cavalier', Moine: 'Duelliste', Vermine: 'Berserker', 'Bélier': 'Gardien', Canon: 'Bombardier', 'Engin de siège': 'Bombardier',
  Guerrier: 'Guerrier', Chevalier: 'Chevalier', Colosse: 'Colosse',
};

// ---------------------------------------------------------------- lancer un geste

let demo = false;
let enCours = 0;

/** L'archétype, le palier de son ATK et la couleur du pion d'un élément du plateau (data-modele). */
export function lirePion(el: HTMLElement): { archetype: string; niveau: Niveau; coul: string; atk: number } | null {
  const id = el.dataset.modele;
  if (!id) return null;
  const m = MODELES.get(id), j = m ? null : JETONS.get(id);
  let archetype = m ? (m.empereur ? 'Guerrier' : archetypeDe(m.types, m)) : j ? archetypeDe(j.types, j) : null;
  if (archetype && !GESTES[archetype]) archetype = null;
  if (!archetype) return null;
  // L'ATK lue sur le jeton (pastille de la page) : celle du moment, bonus compris ; sinon celle de la carte.
  const lue = Number(el.querySelector('svg.jeton text.atk')?.textContent ?? NaN);
  const atk = Number.isFinite(lue) ? lue : Number(m?.atk ?? j?.atk ?? 0);
  const a = Number.isFinite(atk) ? atk : 0;
  return { archetype, niveau: palier(a), coul: LUMIERE_DECK[m?.deck ?? 'universelles'] ?? LUMIERE_DECK.universelles!, atk: a };
}

/** Centre d'un élément dans la table de la page (pixels de la table, sans sa transformation). */
function centreDans(el: HTMLElement): { x: number; y: number } | null {
  let x = 0, y = 0, e: HTMLElement | null = el;
  while (e && !e.classList.contains('table')) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent as HTMLElement | null; }
  return e ? { x: x + el.offsetWidth / 2, y: y + el.offsetHeight / 2 } : null;
}

/** La place dans la scène d'un point de la table, mesurée sur un jeton de la scène (le pion qui attaque). */
function placeDepuis(j: Jeton3d, el: HTMLElement, centre: { x: number; y: number }): V3 | null {
  const c = centreDans(el);
  if (!c || !el.offsetWidth) return null;
  const k = j.unite / el.offsetWidth;
  return new V3(j.ancre.position.x + (centre.x - c.x) * k, 0, j.ancre.position.z + (centre.y - c.y) * k);
}

/** La cible d'un geste ; `degats` : ce que le moteur annonce pour ce coup (le palier du geste en dépend). */
export interface Cible { el: HTMLElement | null; centre: { x: number; y: number } | null; degats?: number | null }

/** Le geste et le palier d'un coup : choisis (panneau), sinon l'archétype du pion et les dégâts du coup (ou son ATK). */
function geste(de: HTMLElement, cible: Cible, choix?: { archetype: string; niveau: Niveau }): { archetype: string; niveau: Niveau } | null {
  if (choix) return choix;
  const info = lirePion(de);
  if (!info) return null;
  return { archetype: info.archetype, niveau: cible.degats != null ? palier(cible.degats) : info.niveau };
}

/** Temps jusqu'au coup d'un geste (ms, avant le facteur de durée), ou null si le pion n'en a pas. */
export function dureeCoup(de: HTMLElement, cible: Cible, choix?: { archetype: string; niveau: Niveau }): number | null {
  const info = geste(de, cible, choix);
  const a = jetonsVus.find((j) => j.el === de);
  if (!info || !a || !monde) return null;
  const b = cible.el ? jetonsVus.find((j) => j.el === cible.el)?.ancre.position : cible.centre ? placeDepuis(a, de, cible.centre) : null;
  if (!b) return null;
  return GESTES[info.archetype]!.coup(info.niveau, distXZ(a.ancre.position, b)) / vitesse;
}

/**
 * Joue le geste du pion `de` contre sa cible. `k` : facteur de durée du jeu (1, ou plus lent pour l'adversaire) ;
 * `choix` force un archétype et un palier (panneau) ; `essai` : sans partie derrière, le geste écrit lui-même les dégâts.
 */
export function jouer(de: HTMLElement, cible: Cible, o: { k?: number; choix?: { archetype: string; niveau: Niveau }; essai?: boolean } = {}): boolean {
  const info = lirePion(de);
  const choix = geste(de, cible, o.choix);
  const a = jetonsVus.find((j) => j.el === de);
  if (!choix || !a || !monde) return false;
  const b = cible.el ? jetonsVus.find((j) => j.el === cible.el)?.ancre.position : cible.centre ? placeDepuis(a, de, cible.centre) : null;
  if (!b) return false;
  lent = o.k ?? 1;
  demo = !!o.essai;
  const A = corpsDe(de, a.ancre.position), C = corpsDe(cible.el, b);
  // Les dégâts écrits par le geste (panneau seulement) : l'ATK du pion, ou un nombre du palier forcé.
  const n = cible.degats ?? (info && palier(info.atk) === choix.niveau ? info.atk : DEGATS_TYPE[choix.niveau]);
  const coup: Coup = { A, C, niv: choix.niveau, n, coul: info?.coul ?? LUMIERE_DECK.universelles! };
  enCours++;
  void GESTES[choix.archetype]!.jouer(coup).finally(() => {
    enCours--;
    if (!enCours) { for (const c of poses.values()) remettre(c); poses.clear(); }
  });
  return true;
}
export const occupe = () => enCours > 0;
/** Un geste, un ralenti ou une secousse est en cours : la scène a besoin de toutes les images. */
export const enMouvement = (): boolean => enCours > 0 || anims.length > 0 || secousseAmp > 0.001 || !!toile?.style.translate;
export function reglerVitesse(v: number): void { vitesse = v; }

function remettre(c: Corps): void {
  const j = c.el ? jetonsVus.find((x) => x.el === c.el) : undefined;
  const face = j ? faceDuCorps(j.corps) : null;
  face?.color.setScalar(TEINTE_FACE);
}
function faceDuCorps(m: THREE.Mesh): THREE.MeshBasicMaterial | null {
  for (const x of m.children) {
    const mat = (x as THREE.Mesh).material;
    if (mat instanceof THREE.MeshBasicMaterial && mat.map) return mat;
  }
  return null;
}

// ---------------------------------------------------------------- à chaque image

let toile: HTMLElement | null = null;

/** Une image : l'horloge des gestes, les jetons qui bougent, la secousse. Après les effets des mots-clés. */
export function image(dt: number, jetons: Jeton3d[]): void {
  jetonsVus = jetons;
  const j0 = jetons[0];
  if (j0) H = j0.haut * j0.unite;
  // L'horloge : le temps du geste avance au ralenti, et plus lentement pendant le tour adverse.
  const ms = (dt * 1000 * vitesse) / lent;
  for (const a of [...anims]) {
    a.e += a.reel ? ms : ms * vitesseTemps;
    const t = a.duree === Infinity ? 0 : Math.min(1, a.e / a.duree);
    a.f(t);
    if (t >= 1) { anims = anims.filter((x) => x !== a); a.ok?.(); }
  }
  // Les jetons : leur place, leur inclinaison, leur opacité et leur rougeur pendant le geste.
  for (const c of poses.values()) {
    const j = c.el ? jetons.find((x) => x.el === c.el) : undefined;
    if (!j) continue;
    const dx = c.position.x - c.base.x, dy = c.position.y - c.base.y, dz = c.position.z - c.base.z;
    j.corps.position.x += dx; j.corps.position.y += dy; j.corps.position.z += dz;
    j.ancre.position.x += dx; j.ancre.position.y += dy; j.ancre.position.z += dz;
    j.corps.quaternion.premultiply(c.quaternion);
    const face = faceDuCorps(j.corps);
    const mats = [...(j.corps.material as THREE.Material[]), ...(face ? [face] : [])];
    if (c.op < 0.999) for (const m of mats) { m.opacity *= c.op; m.transparent = true; m.depthWrite = false; }
    if (face) {
      const r = Math.min(1, c.rouge);
      face.color.setRGB(TEINTE_FACE + (1.25 - TEINTE_FACE) * r, TEINTE_FACE * (1 - 0.55 * r), TEINTE_FACE * (1 - 0.6 * r));
    }
  }
  // La secousse : la toile de la scène tremble (la page, transparente, reste où elle est).
  toile = toile?.isConnected ? toile : document.querySelector<HTMLElement>('.toile-3d');
  if (toile) {
    if (secousseAmp > 0.001) {
      const px = secousseAmp * 160;
      toile.style.translate = `${(Math.random() * 2 - 1) * px}px ${(Math.random() * 2 - 1) * px}px`;
      secousseAmp *= Math.exp(-dt * 9);
    } else if (toile.style.translate) { toile.style.translate = ''; secousseAmp = 0; }
  }
}
