// Textures et matières des effets 3D de la maquette, partagées par les mots-clés (effets3d.ts) et les attaques
// (attaques3d.ts). Reprises de la toute première maquette 3D (15-16/12/2026). Les effets ne passent pas par le rendu
// des couleurs de la scène (toneMapped: false) : sinon ils sortaient ternes.

import * as THREE from 'three';

// ---------------------------------------------------------------- textures

const cacheTex = new Map<string, THREE.Texture>();
export function memo(k: string, f: () => THREE.Texture): THREE.Texture {
  let t = cacheTex.get(k);
  if (!t) { t = f(); cacheTex.set(k, t); }
  return t;
}
export function toileTex(l: number, h: number, dessin: (g: CanvasRenderingContext2D, l: number, h: number) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = l; c.height = h;
  dessin(c.getContext('2d')!, l, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export const texLueur = (coul: string) => memo('l' + coul, () => toileTex(128, 128, (g) => {
  const d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  d.addColorStop(0, coul); d.addColorStop(0.25, coul + '99'); d.addColorStop(1, coul + '00');
  g.fillStyle = d; g.fillRect(0, 0, 128, 128);
}));
export const texTrait = () => memo('trait', () => toileTex(32, 256, (g, l, h) => {
  const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, 'rgba(255,255,255,0)'); d.addColorStop(0.2, '#fff'); d.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = d; g.fillRect(0, 0, l, h);
  g.globalCompositeOperation = 'destination-in';
  const e = g.createLinearGradient(0, 0, l, 0); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(0.5, '#000'); e.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = e; g.fillRect(0, 0, l, h);
}));
export const texFumee = () => memo('fumee', () => toileTex(128, 128, (g) => {
  let a = 7;
  const alea = () => (a = (a * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 14; k++) {
    const x = 40 + alea() * 48, y = 40 + alea() * 48, r = 18 + alea() * 26, d = g.createRadialGradient(x, y, 0, x, y, r);
    d.addColorStop(0, 'rgba(255,255,255,.35)'); d.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = d; g.fillRect(0, 0, 128, 128);
  }
}));
export const texEntaille = () => memo('entaille', () => toileTex(256, 64, (g) => {
  g.shadowColor = '#fff'; g.shadowBlur = 10;
  const d = g.createLinearGradient(0, 0, 256, 0); d.addColorStop(0, 'rgba(255,255,255,0)'); d.addColorStop(0.35, '#fff'); d.addColorStop(0.75, '#fff'); d.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = d; g.beginPath(); g.moveTo(8, 40); g.quadraticCurveTo(128, 2, 248, 34); g.quadraticCurveTo(128, 22, 8, 40); g.fill();
}));
export const texAnneau = (coul: string, tirets: boolean) => memo('a' + coul + tirets, () => toileTex(256, 256, (g) => {
  g.strokeStyle = coul; g.lineWidth = 5; g.setLineDash(tirets ? [14, 10] : []); g.shadowColor = coul; g.shadowBlur = 8;
  g.beginPath(); g.arc(128, 128, 116, 0, 7); g.stroke();
  if (tirets) {
    g.setLineDash([]); g.lineWidth = 2;
    for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6; g.beginPath(); g.arc(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100, 3.5, 0, 7); g.fillStyle = coul; g.fill(); }
    g.beginPath(); g.arc(128, 128, 92, 0, 7); g.stroke();
  }
}));
export const texSpirale = () => memo('spirale', () => toileTex(256, 256, (g) => {
  g.strokeStyle = '#fff'; g.lineCap = 'round';
  for (let b = 0; b < 3; b++) for (let k = 0; k < 40; k++) {
    const a0 = b * 2.094 + k * 0.05, r0 = 40 + k * 2.1;
    g.globalAlpha = (k / 40) * 0.9; g.lineWidth = 2 + k * 0.08;
    g.beginPath(); g.arc(128, 128, r0, a0, a0 + 0.06); g.stroke();
  }
}));
export const texCarre = (coul: string) => memo('c' + coul, () => toileTex(128, 128, (g) => {
  g.strokeStyle = coul; g.lineWidth = 4; g.shadowColor = coul; g.shadowBlur = 10; g.beginPath(); g.roundRect(10, 10, 108, 108, 10); g.stroke();
}));
export const texCoins = (coul: string) => memo('coins' + coul, () => toileTex(128, 128, (g) => {
  g.strokeStyle = coul; g.lineWidth = 7; g.lineCap = 'square'; g.shadowColor = coul; g.shadowBlur = 10;
  for (const [x, y, sx, sy] of [[10, 10, 1, 1], [118, 10, -1, 1], [10, 118, 1, -1], [118, 118, -1, -1]] as const) {
    g.beginPath(); g.moveTo(x, y + sy * 30); g.lineTo(x, y); g.lineTo(x + sx * 30, y); g.stroke();
  }
}));
export const texOeil = () => memo('oeil', () => toileTex(256, 128, (g) => {
  g.shadowColor = '#C7A6C9'; g.shadowBlur = 16;
  g.fillStyle = '#EEE7DA'; g.beginPath(); g.moveTo(16, 64); g.quadraticCurveTo(128, -14, 240, 64); g.quadraticCurveTo(128, 142, 16, 64); g.fill();
  g.shadowBlur = 0;
  const d = g.createRadialGradient(128, 64, 4, 128, 64, 36); d.addColorStop(0, '#E9D3EA'); d.addColorStop(1, '#4A3557');
  g.fillStyle = d; g.beginPath(); g.arc(128, 64, 34, 0, 7); g.fill();
  g.fillStyle = '#191817'; g.beginPath(); g.arc(128, 64, 14, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(138, 54, 6, 0, 7); g.fill();
}));
export const texEmbleme = () => memo('embleme', () => toileTex(256, 160, (g) => {
  // La toile de l'étendard : l'or de la charte, une bordure sable et un losange d'encre au centre.
  const d = g.createLinearGradient(0, 0, 256, 160); d.addColorStop(0, '#E6BE7C'); d.addColorStop(0.55, '#D3A96A'); d.addColorStop(1, '#9C7440');
  g.fillStyle = d; g.fillRect(0, 0, 256, 160);
  g.strokeStyle = '#F6D49B'; g.lineWidth = 8; g.strokeRect(6, 6, 244, 148);
  g.fillStyle = '#2a2018'; g.beginPath(); g.moveTo(128, 34); g.lineTo(164, 80); g.lineTo(128, 126); g.lineTo(92, 80); g.closePath(); g.fill();
  g.strokeStyle = '#F6D49B'; g.lineWidth = 4; g.stroke();
}));

// forceSinglePass : sans lui, three.js dessine deux fois une matière transparente à deux faces (l'envers, puis l'endroit)
// et réévalue son programme à chaque fois ; pour un effet plat, cela ne change rien à l'image (29/12/2026).
export const additif = (o: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false, ...o });
export const voile = (o: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false, ...o });
/**
 * Un métal : il brille sous la lune et les feux (MeshPhongMaterial, bien moins cher que MeshStandardMaterial, et une
 * seule sorte de programme à préparer pour la carte graphique).
 */
export const metal = (coul: string, side: THREE.Side = THREE.FrontSide, braise?: string) => new THREE.MeshPhongMaterial({
  color: coul, specular: new THREE.Color(coul).multiplyScalar(0.6), shininess: 40, side, ...(braise ? { emissive: braise, emissiveIntensity: 0.3 } : {}),
});
export const aPlat = <T extends THREE.Object3D>(m: T, y: number): T => { m.rotation.x = -Math.PI / 2; m.position.y = y; return m; };
/**
 * Une petite lueur ronde tournée vers la caméra (braise, éclat, poussière). Allègement du 29/12/2026 : chacune était un
 * objet dessiné à part (Sprite), et une partie chargée en montrait plus de soixante ; ce n'est plus qu'une place dans la
 * scène, et toutes sont dessinées d'un seul coup (dessinerLueurs). Elle garde ce dont les effets se servent : position,
 * échelle, opacité, `depthTest`.
 */
export class Lueur extends THREE.Object3D {
  readonly material: { opacity: number; depthTest: boolean; couleur: THREE.Color; dispose: () => void };
  constructor(coul: string) {
    super();
    // La couleur telle qu'écrite (sRGB) : elle va droit à l'image, sans rendu des couleurs.
    this.material = { opacity: 1, depthTest: true, couleur: new THREE.Color().setStyle(coul, THREE.LinearSRGBColorSpace), dispose: () => {} };
  }
}
export function lumiere(coul: string, taille: number): Lueur {
  const s = new Lueur(coul);
  s.scale.setScalar(taille);
  return s;
}

/** Un lot de lueurs : un carré répété, avec pour chacune son centre, sa taille, sa couleur et son opacité. */
class Lot {
  readonly mesh: THREE.Mesh;
  private places = new Float32Array(0);
  private teintes = new Float32Array(0);
  private readonly geo = new THREE.InstancedBufferGeometry();
  n = 0;
  constructor(depthTest: boolean) {
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
    this.geo.setIndex([0, 1, 2, 0, 2, 3]);
    this.agrandir(128);
    this.mesh = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({
      vertexShader: `attribute vec4 place; attribute vec4 teinte; varying vec2 u; varying vec4 c;
        void main(){ u = position.xy * 2.; c = teinte; vec4 m = viewMatrix * vec4(place.xyz, 1.); m.xy += position.xy * place.w; gl_Position = projectionMatrix * m; }`,
      // Le dégradé de texLueur : plein au centre, 0,6 au quart du rayon, rien au bord.
      fragmentShader: `varying vec2 u; varying vec4 c;
        void main(){ float r = length(u); if (r >= 1.) discard; float a = r < .25 ? 1. - r * 1.6 : .6 * (1. - r) / .75; gl_FragColor = vec4(c.rgb, c.a * a); }`,
      transparent: true, depthWrite: false, depthTest, blending: THREE.AdditiveBlending, toneMapped: false,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = depthTest ? 6 : 11;
    this.mesh.raycast = () => {};
  }
  private agrandir(n: number): void {
    const p = new Float32Array(n * 4), t = new Float32Array(n * 4);
    p.set(this.places); t.set(this.teintes);
    this.places = p; this.teintes = t;
    // Des tampons neufs : les anciens sont rendus à la carte graphique.
    this.geo.dispose();
    this.geo.setAttribute('place', new THREE.InstancedBufferAttribute(p, 4).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('teinte', new THREE.InstancedBufferAttribute(t, 4).setUsage(THREE.DynamicDrawUsage));
  }
  ajouter(l: Lueur): void {
    if ((this.n + 1) * 4 > this.places.length) this.agrandir((this.places.length / 4) * 2);
    const m = l.matrixWorld.elements, i = this.n++ * 4, c = l.material.couleur;
    this.places[i] = m[12]!; this.places[i + 1] = m[13]!; this.places[i + 2] = m[14]!; this.places[i + 3] = Math.hypot(m[0]!, m[1]!, m[2]!);
    this.teintes[i] = c.r; this.teintes[i + 1] = c.g; this.teintes[i + 2] = c.b; this.teintes[i + 3] = Math.min(1, l.material.opacity);
  }
  finir(): void {
    this.mesh.visible = this.n > 0;
    this.geo.instanceCount = this.n;
    if (this.n) for (const nom of ['place', 'teinte']) {
      const a = this.geo.getAttribute(nom) as THREE.InstancedBufferAttribute;
      a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true;
    }
  }
}
let lots: [Lot, Lot] | null = null;
/** Réunit les lueurs visibles de la scène dans leurs deux lots. À appeler quand les places de la scène sont à jour (updateMatrixWorld). */
export function dessinerLueurs(scene: THREE.Scene): void {
  lots ??= [new Lot(true), new Lot(false)];
  for (const l of lots) { l.n = 0; if (l.mesh.parent !== scene) scene.add(l.mesh); }
  scene.traverseVisible((o) => {
    if (o instanceof Lueur && o.material.opacity > 0.004) lots![o.material.depthTest ? 0 : 1].ajouter(o);
  });
  for (const l of lots) l.finir();
}
/** Les effets sont coupés : plus de lueur. */
export function retirerLueurs(): void { for (const l of lots ?? []) l.mesh.removeFromParent(); }
export const VERTEX_DOME = `varying vec3 vN; varying vec3 vV; varying vec2 vUv;
void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vV = -mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }`;
export const FRAGMENT_DOME = `uniform float t; uniform float f; uniform vec3 coul; varying vec3 vN; varying vec3 vV; varying vec2 vUv;
float hexd(vec2 p){ p = abs(p); return max(dot(p, vec2(.5, .866)), p.x); }
void main(){
  float fr = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.2);
  vec2 u = vUv * vec2(30., 6.); vec2 r = vec2(1., 1.732); vec2 h = r * .5;
  vec2 a = mod(u, r) - h; vec2 b = mod(u - h, r) - h; vec2 g = dot(a, a) < dot(b, b) ? a : b;
  float bord = smoothstep(.40, .49, hexd(g));
  float bande = exp(-pow((vUv.y - fract(t * .42)) * 9., 2.));
  float al = (fr * .95 + bord * (.10 + fr * .5) + bande * (.18 + bord * .5)) * (.85 + .15 * sin(t * 3.1)) * f;
  gl_FragColor = vec4(coul, al);
}`;
