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

export const additif = (o: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, ...o });
export const voile = (o: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, ...o });
export const aPlat = <T extends THREE.Object3D>(m: T, y: number): T => { m.rotation.x = -Math.PI / 2; m.position.y = y; return m; };
export function lumiere(coul: string, taille: number): THREE.Sprite {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texLueur(coul), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  s.scale.setScalar(taille);
  return s;
}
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
