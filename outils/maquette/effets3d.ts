// Effets des mots-clés en 3D, à l'essai dans la maquette (21/12/2026). Demande de Julian, après deux séries d'effets
// dessinés en CSS autour des jetons : « Pourquoi tu n'arrives pas à me refaire comme la toute première maquette 3D
// pour les animations ? Supprime toutes les animations (même celles des attaques) et recommence d'abord avec les
// animations 3D des mots-clés. »
//
// Ce sont donc les effets de la toute première maquette (la page three.js du 15-16/12/2026), repris tels quels, dans la
// scène du plateau 3D du jeu (plateau3d.ts, point d'extension `etendre`) : de vrais objets 3D posés autour de chaque
// jeton, éclairés par la scène, qui passent devant et derrière lui, et qui peuvent le lever, l'incliner, le faire
// trembler ou l'estomper. Chacun a sa forme et sa place, pour qu'on les lise d'un coup d'œil même cumulés :
//
// - Rapide : des traînées de vitesse filent derrière le jeton, qui se penche vers l'avant ;
// - Riposte : deux lames tournent en sens contraires autour du jeton et s'entrechoquent devant lui ;
// - Bouclier : un dôme d'or translucide, maillé d'hexagones, parcouru d'une onde qui monte ;
// - Camouflage : le jeton s'efface et revient, dans une brume qui tourne à ses pieds ;
// - Vol : le jeton plane et se balance ; son ombre reste au sol, un tourbillon d'air tourne dessous ;
// - Explosif : une mèche brûle sur le bord ; une onde de choc part en croix, vers les 4 cases que touche son attaque ;
// - Double attaque : deux entailles claquent l'une après l'autre et dessinent un X au-dessus du jeton ;
// - Voyance : un œil flotte au-dessus du jeton, cligne et regarde ; un cercle de runes tourne sous lui ;
// - Rayon X : un rayon part vers l'adversaire et traverse les pions sur 3 cases ; un anneau balaie le jeton ;
// - Ancré : quatre chaînes de fer le tiennent au plateau ; une onde sombre s'enfonce sous lui ;
// - Blindé : une couronne de plaques d'acier rivetées cerne le jeton ; un reflet en fait le tour ;
// - Magnétique : des lignes de champ tirent vers lui depuis les 4 cases voisines, où les pions adverses ne bougent plus ;
// - Enragé : il bat comme un cœur, rougeoie et tremble, une vapeur rouge monte de lui ;
// et deux mots-clés venus après la première maquette, faits dans le même esprit :
// - Hâte : trois rubans de vent tournent vite autour de lui, des poussières montent en spirale ;
// - Conquérant : un étendard d'or planté sur son bord claque au vent, et les quatre coins de sa case luisent d'or.
//
// Toutes les unités sont celles du jeton : 1 = sa largeur (rayon d'un pion 0,48), `haut` son épaisseur, `pas` une case.

import * as THREE from 'three';
import type { Forme, Jeton3d } from '../../src/interface/plateau3d.ts';
import type { MotCle } from '../../src/moteur/types.ts';
import { faceDe, type Face } from './faces3d.ts';

type Genre = 'pion' | 'empereur' | 'batiment';
/** Ce que les effets ajoutent au corps du jeton à chaque image (unités du jeton), remis à zéro avant eux. */
interface Decor { x: number; y: number; z: number; rx: number; ry: number; rz: number; s: number; opacite: number }
interface Contexte { fx: THREE.Group; d: Decor; haut: number; genre: Genre; avant: number; pas: number; el: HTMLElement }
type Maj = (s: number, f: number) => void;

const rien: Maj = () => {};
const fract = (x: number) => x - Math.floor(x);

// ---------------------------------------------------------------- textures

const cacheTex = new Map<string, THREE.Texture>();
function memo(k: string, f: () => THREE.Texture): THREE.Texture {
  let t = cacheTex.get(k);
  if (!t) { t = f(); cacheTex.set(k, t); }
  return t;
}
function toileTex(l: number, h: number, dessin: (g: CanvasRenderingContext2D, l: number, h: number) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = l; c.height = h;
  dessin(c.getContext('2d')!, l, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const texLueur = (coul: string) => memo('l' + coul, () => toileTex(128, 128, (g) => {
  const d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  d.addColorStop(0, coul); d.addColorStop(0.25, coul + '99'); d.addColorStop(1, coul + '00');
  g.fillStyle = d; g.fillRect(0, 0, 128, 128);
}));
const texTrait = () => memo('trait', () => toileTex(32, 256, (g, l, h) => {
  const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, 'rgba(255,255,255,0)'); d.addColorStop(0.2, '#fff'); d.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = d; g.fillRect(0, 0, l, h);
  g.globalCompositeOperation = 'destination-in';
  const e = g.createLinearGradient(0, 0, l, 0); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(0.5, '#000'); e.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = e; g.fillRect(0, 0, l, h);
}));
const texFumee = () => memo('fumee', () => toileTex(128, 128, (g) => {
  let a = 7;
  const alea = () => (a = (a * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 14; k++) {
    const x = 40 + alea() * 48, y = 40 + alea() * 48, r = 18 + alea() * 26, d = g.createRadialGradient(x, y, 0, x, y, r);
    d.addColorStop(0, 'rgba(255,255,255,.35)'); d.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = d; g.fillRect(0, 0, 128, 128);
  }
}));
const texEntaille = () => memo('entaille', () => toileTex(256, 64, (g) => {
  g.shadowColor = '#fff'; g.shadowBlur = 10;
  const d = g.createLinearGradient(0, 0, 256, 0); d.addColorStop(0, 'rgba(255,255,255,0)'); d.addColorStop(0.35, '#fff'); d.addColorStop(0.75, '#fff'); d.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = d; g.beginPath(); g.moveTo(8, 40); g.quadraticCurveTo(128, 2, 248, 34); g.quadraticCurveTo(128, 22, 8, 40); g.fill();
}));
const texAnneau = (coul: string, tirets: boolean) => memo('a' + coul + tirets, () => toileTex(256, 256, (g) => {
  g.strokeStyle = coul; g.lineWidth = 5; g.setLineDash(tirets ? [14, 10] : []); g.shadowColor = coul; g.shadowBlur = 8;
  g.beginPath(); g.arc(128, 128, 116, 0, 7); g.stroke();
  if (tirets) {
    g.setLineDash([]); g.lineWidth = 2;
    for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6; g.beginPath(); g.arc(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100, 3.5, 0, 7); g.fillStyle = coul; g.fill(); }
    g.beginPath(); g.arc(128, 128, 92, 0, 7); g.stroke();
  }
}));
const texSpirale = () => memo('spirale', () => toileTex(256, 256, (g) => {
  g.strokeStyle = '#fff'; g.lineCap = 'round';
  for (let b = 0; b < 3; b++) for (let k = 0; k < 40; k++) {
    const a0 = b * 2.094 + k * 0.05, r0 = 40 + k * 2.1;
    g.globalAlpha = (k / 40) * 0.9; g.lineWidth = 2 + k * 0.08;
    g.beginPath(); g.arc(128, 128, r0, a0, a0 + 0.06); g.stroke();
  }
}));
const texCarre = (coul: string) => memo('c' + coul, () => toileTex(128, 128, (g) => {
  g.strokeStyle = coul; g.lineWidth = 4; g.shadowColor = coul; g.shadowBlur = 10; g.beginPath(); g.roundRect(10, 10, 108, 108, 10); g.stroke();
}));
const texCoins = (coul: string) => memo('coins' + coul, () => toileTex(128, 128, (g) => {
  g.strokeStyle = coul; g.lineWidth = 7; g.lineCap = 'square'; g.shadowColor = coul; g.shadowBlur = 10;
  for (const [x, y, sx, sy] of [[10, 10, 1, 1], [118, 10, -1, 1], [10, 118, 1, -1], [118, 118, -1, -1]] as const) {
    g.beginPath(); g.moveTo(x, y + sy * 30); g.lineTo(x, y); g.lineTo(x + sx * 30, y); g.stroke();
  }
}));
const texOeil = () => memo('oeil', () => toileTex(256, 128, (g) => {
  g.shadowColor = '#C7A6C9'; g.shadowBlur = 16;
  g.fillStyle = '#EEE7DA'; g.beginPath(); g.moveTo(16, 64); g.quadraticCurveTo(128, -14, 240, 64); g.quadraticCurveTo(128, 142, 16, 64); g.fill();
  g.shadowBlur = 0;
  const d = g.createRadialGradient(128, 64, 4, 128, 64, 36); d.addColorStop(0, '#E9D3EA'); d.addColorStop(1, '#4A3557');
  g.fillStyle = d; g.beginPath(); g.arc(128, 64, 34, 0, 7); g.fill();
  g.fillStyle = '#191817'; g.beginPath(); g.arc(128, 64, 14, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(138, 54, 6, 0, 7); g.fill();
}));
const texEmbleme = () => memo('embleme', () => toileTex(256, 160, (g) => {
  // La toile de l'étendard : l'or de la charte, une bordure sable et un losange d'encre au centre.
  const d = g.createLinearGradient(0, 0, 256, 160); d.addColorStop(0, '#E6BE7C'); d.addColorStop(0.55, '#D3A96A'); d.addColorStop(1, '#9C7440');
  g.fillStyle = d; g.fillRect(0, 0, 256, 160);
  g.strokeStyle = '#F6D49B'; g.lineWidth = 8; g.strokeRect(6, 6, 244, 148);
  g.fillStyle = '#2a2018'; g.beginPath(); g.moveTo(128, 34); g.lineTo(164, 80); g.lineTo(128, 126); g.lineTo(92, 80); g.closePath(); g.fill();
  g.strokeStyle = '#F6D49B'; g.lineWidth = 4; g.stroke();
}));

const additif = (o: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, ...o });
const voile = (o: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, ...o });
const aPlat = <T extends THREE.Object3D>(m: T, y: number): T => { m.rotation.x = -Math.PI / 2; m.position.y = y; return m; };
function lumiere(coul: string, taille: number): THREE.Sprite {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texLueur(coul), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  s.scale.setScalar(taille);
  return s;
}
const RAYON: Record<Genre, number> = { pion: 0.49, empereur: 0.47, batiment: 0.47 };

const VERTEX_DOME = `varying vec3 vN; varying vec3 vV; varying vec2 vUv;
void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vV = -mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }`;
const FRAGMENT_DOME = `uniform float t; uniform float f; uniform vec3 coul; varying vec3 vN; varying vec3 vV; varying vec2 vUv;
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

// ---------------------------------------------------------------- les effets

const EFFETS: Record<MotCle, (c: Contexte) => Maj> = {
  Rapide(c) {
    const traits = [-0.3, -0.15, 0, 0.15, 0.3].map((x, k) => {
      const m = aPlat(new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.9), additif({ map: texTrait(), color: '#FAF7EF' })), 0.012);
      c.fx.add(m);
      return { m, x, ph: [0, 0.55, 0.2, 0.75, 0.4][k]! };
    });
    return (s, f) => {
      for (const t of traits) {
        const p = fract(s * 1.5 + t.ph), bord = Math.sqrt(Math.max(0, 0.49 * 0.49 - t.x * t.x));
        t.m.position.set(t.x, 0.012, -c.avant * (bord + 0.25 + p * 0.75));
        t.m.scale.y = 0.5 + p * 0.8;
        (t.m.material as THREE.MeshBasicMaterial).opacity = f * Math.sin(p * Math.PI);
      }
      c.d.rx += f * c.avant * -0.05 * (0.6 + 0.4 * Math.sin(s * 9));
    };
  },
  Riposte(c) {
    const R = 0.64, y = c.haut * 0.6 + 0.02;
    const lames = [0, 1].map(() => {
      const m = aPlat(new THREE.Mesh(new THREE.TorusGeometry(R, 0.02, 6, 40, 1.1), additif({ color: '#E89186' })), y);
      m.add(new THREE.Mesh(new THREE.TorusGeometry(R, 0.007, 4, 40, 1.1), additif({ color: '#FAF7EF' })));
      c.fx.add(m);
      return m;
    });
    const eclat = lumiere('#ffd9a0', 0.6);
    eclat.position.y = y;
    c.fx.add(eclat);
    return (s, f) => {
      const a = s * 2.2;
      lames[0]!.rotation.z = a; lames[1]!.rotation.z = -a + Math.PI;
      const c0 = a + 0.55, c1 = -a + Math.PI + 0.55;
      const d = Math.abs(Math.atan2(Math.sin(c0 - c1), Math.cos(c0 - c1)));
      const choc = Math.max(0, 1 - d / 0.7) ** 2, m = (c0 + c1) / 2 + (Math.cos((c0 - c1) / 2) < 0 ? Math.PI : 0);
      for (const l of lames) {
        (l.material as THREE.MeshBasicMaterial).opacity = f * (0.55 + 0.45 * choc);
        ((l.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = f;
      }
      eclat.position.set(Math.cos(m) * R, y, -Math.sin(m) * R);
      eclat.material.opacity = f * choc;
      eclat.scale.setScalar(0.25 + choc * 0.6);
    };
  },
  Bouclier(c) {
    const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, f: { value: 1 }, coul: { value: new THREE.Color('#F2CF8E') } }, vertexShader: VERTEX_DOME, fragmentShader: FRAGMENT_DOME, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const r = c.genre === 'batiment' ? 0.6 : 0.58;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), mat);
    dome.scale.set(1, 0.66, c.genre === 'batiment' ? 0.78 : 1);
    c.fx.add(dome);
    const sol = aPlat(new THREE.Mesh(new THREE.RingGeometry(r - 0.03, r + 0.01, 64), additif({ color: '#D3A96A' })), 0.01);
    sol.scale.y = dome.scale.z;
    c.fx.add(sol);
    return (s, f) => {
      mat.uniforms.t!.value = s; mat.uniforms.f!.value = f;
      sol.material.opacity = f * (0.5 + 0.2 * Math.sin(s * 3.1));
    };
  },
  Camouflage(c) {
    const brumes = Array.from({ length: 10 }, (_, k) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texFumee(), color: '#9a9082', transparent: true, depthWrite: false }));
      c.fx.add(sp);
      return { sp, ph: k / 10, a: k * 2.4 };
    });
    return (s, f) => {
      c.d.opacite *= 1 - f * (0.3 + 0.28 * (0.5 + 0.5 * Math.sin(s * 1.9)) + 0.06 * Math.sin(s * 15.7));
      for (const b of brumes) {
        const p = fract(s * 0.2 + b.ph), a = b.a + s * 0.55 + p * 1.4, r = 0.4 + p * 0.3;
        b.sp.position.set(Math.cos(a) * r, 0.04 + p * 0.4, Math.sin(a) * r);
        b.sp.scale.setScalar(0.35 + p * 0.5);
        b.sp.material.opacity = f * 0.5 * Math.sin(p * Math.PI);
      }
    };
  },
  Vol(c) {
    const ombre = aPlat(new THREE.Mesh(new THREE.CircleGeometry(0.58, 40), voile({ map: texLueur('#000000'), color: '#000', opacity: 0.7 })), 0.008);
    const tourbillons = [0.7, 0.5].map((r, k) => {
      const m = aPlat(new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), additif({ map: texSpirale(), color: '#EEE7DA' })), 0.02 + k * 0.05);
      c.fx.add(m);
      return m;
    });
    const poussieres = Array.from({ length: 6 }, (_, k) => { const p = lumiere('#EEE7DA', 0.06); c.fx.add(p); return { p, ph: k / 6, a: k * 1.05 }; });
    c.fx.add(ombre);
    return (s, f) => {
      const h = 0.17 + 0.035 * Math.sin(s * 2.2);
      c.d.y += f * h; c.d.rz += f * 0.05 * Math.sin(s * 1.3); c.d.rx += f * 0.04 * Math.sin(s * 1.7 + 1);
      ombre.material.opacity = f * (0.75 - h); ombre.scale.setScalar(0.9 + h * 0.6);
      tourbillons[0]!.rotation.z = s * 1.6; tourbillons[1]!.rotation.z = -s * 2.3;
      tourbillons[0]!.material.opacity = f * 0.35; tourbillons[1]!.material.opacity = f * 0.25;
      for (const q of poussieres) {
        const p = fract(s * 0.5 + q.ph), a = q.a + s * 2.5;
        q.p.position.set(Math.cos(a) * (0.3 + p * 0.25), 0.03 + p * 0.18, Math.sin(a) * (0.3 + p * 0.25));
        q.p.material.opacity = f * Math.sin(p * Math.PI) * 0.9;
      }
    };
  },
  Explosif(c) {
    const R = RAYON[c.genre], y = c.haut + 0.02;
    const meche = lumiere('#ffd9a0', 0.3), coeur = lumiere('#ffffff', 0.12);
    c.fx.add(meche, coeur);
    const braises = Array.from({ length: 12 }, (_, k) => { const e = lumiere('#E0A06E', 0.08); c.fx.add(e); return { e, ph: k / 12, dx: Math.sin(k * 7.1) * 0.08, dz: Math.cos(k * 3.3) * 0.08 }; });
    const onde = aPlat(new THREE.Mesh(new THREE.RingGeometry(0.5, 0.58, 64), additif({ color: '#E0A06E' })), 0.012);
    const flash = aPlat(new THREE.Mesh(new THREE.CircleGeometry(1, 48), additif({ map: texLueur('#E0A06E') })), 0.014);
    const croix = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).map((d) => { const l = lumiere('#ffb070', 0.3); c.fx.add(l); return { l, d }; });
    c.fx.add(onde, flash);
    return (s, f) => {
      const a = s * 3.2, pos = (ang: number) => [Math.cos(ang) * R, Math.sin(ang) * R] as const;
      const [mx, mz] = pos(a), vac = 0.75 + 0.25 * Math.sin(s * 47) * Math.sin(s * 31);
      meche.position.set(mx, y, mz); coeur.position.set(mx, y, mz); meche.scale.setScalar(0.3 * vac);
      meche.material.opacity = coeur.material.opacity = f;
      for (const b of braises) {
        const p = fract(s * 0.9 + b.ph), [bx, bz] = pos(3.2 * (s - p / 0.9));
        b.e.position.set(bx + b.dx * p, y + p * 0.55, bz + b.dz * p);
        b.e.material.opacity = f * (1 - p);
        b.e.scale.setScalar(0.09 * (1 - p * 0.6));
      }
      const q = fract(s / 2.6), portee = c.pas * 0.5;
      if (q < 0.4) {
        const k = q / 0.4;
        onde.scale.setScalar(1 + k * 1.6); onde.material.opacity = f * (1 - k);
        flash.scale.setScalar(0.7 + k * 0.5); flash.material.opacity = f * 0.8 * (1 - k) ** 2;
        for (const { l, d } of croix) { l.position.set(d[0] * (0.5 + k * portee * 1.6), 0.06, d[1] * (0.5 + k * portee * 1.6)); l.material.opacity = f * (1 - k); }
      } else {
        onde.material.opacity = flash.material.opacity = 0;
        for (const { l } of croix) l.material.opacity = 0;
      }
    };
  },
  'Double attaque'(c) {
    const lames = [1, -1].map((sg) => {
      const fond = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.34), additif({ map: texEntaille(), color: '#E89186' }));
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.24), additif({ map: texEntaille(), color: '#FAF0DC' }));
      for (const x of [fond, m]) { x.rotation.set(-Math.PI / 2, 0, (sg * Math.PI) / 4); x.position.y = c.haut + 0.1; c.fx.add(x); }
      return [m, fond] as const;
    });
    return (s, f) => {
      const q = fract(s / 2.2) * 2.2;
      lames.forEach(([m, fond], k) => {
        const u = (q - k * 0.24) / 0.5;
        if (u >= 0 && u <= 1) {
          const op = f * (u < 0.25 ? 1 : 1 - (u - 0.25) / 0.75);
          m.scale.x = fond.scale.x = Math.min(1, u * 4);
          m.material.opacity = op; fond.material.opacity = op * 0.7;
        } else m.material.opacity = fond.material.opacity = 0;
      });
    };
  },
  Voyance(c) {
    const oeil = new THREE.Sprite(new THREE.SpriteMaterial({ map: texOeil(), transparent: true, depthWrite: false, toneMapped: false }));
    const halo = lumiere('#C7A6C9', 1.0);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.64, 40, 1, true), additif({ color: '#C7A6C9', opacity: 0.14 }));
    const runes = aPlat(new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), additif({ map: texAnneau('#C7A6C9', true) })), c.haut + 0.03);
    cone.position.y = c.haut + 0.32;
    c.fx.add(cone, halo, oeil, runes);
    return (s, f) => {
      const y = c.haut + 0.72 + 0.04 * Math.sin(s * 1.8), q = fract(s / 3.4) * 3.4;
      const cligne = q < 0.16 ? Math.abs(q - 0.08) / 0.08 : 1;
      oeil.position.set(Math.sin(s * 0.9) * 0.03, y, 0); oeil.scale.set(0.8, 0.4 * Math.max(0.06, cligne), 1); oeil.material.opacity = f;
      halo.position.copy(oeil.position); halo.material.opacity = f * 0.55;
      cone.material.opacity = f * 0.14; runes.rotation.z = s * 0.5; runes.material.opacity = f * 0.75;
    };
  },
  'Rayon X'(c) {
    const L = 3.3 * c.pas, gr = new THREE.Group();
    gr.position.y = c.haut * 0.6 + 0.03;
    c.fx.add(gr);
    const coeur = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 10, 1, true), additif({ color: '#F4F1C8', depthTest: false }));
    const gaine = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1, 16, 1, true), additif({ color: '#C8C27A', depthTest: false }));
    for (const m of [coeur, gaine]) { m.rotation.x = Math.PI / 2; m.renderOrder = 10; gr.add(m); }
    const tete = lumiere('#E8E2A0', 0.55);
    tete.material.depthTest = false; tete.renderOrder = 11;
    gr.add(tete);
    const scan = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.012, 6, 64), additif({ color: '#C8C27A' }));
    scan.rotation.x = Math.PI / 2;
    c.fx.add(scan);
    return (s, f) => {
      const q = fract(s / 2.4) * 2.4;
      const long = q < 0.45 ? q / 0.45 : 1, op = q < 0.8 ? 1 : q < 1.1 ? 1 - (q - 0.8) / 0.3 : 0, lz = long * L;
      for (const m of [coeur, gaine]) { m.scale.y = Math.max(0.001, lz); m.position.z = c.avant * (0.45 + lz / 2); }
      coeur.material.opacity = f * op; gaine.material.opacity = f * op * 0.3;
      tete.position.z = c.avant * (0.45 + lz); tete.material.opacity = f * (q < 0.8 ? 1 : op);
      scan.position.y = (0.5 + 0.5 * Math.sin(s * 2.6)) * (c.haut + 0.14); scan.material.opacity = f * 0.8;
    };
  },
  'Ancré'(c) {
    const fer = new THREE.MeshStandardMaterial({ color: '#B5B0A6', metalness: 0.5, roughness: 0.38 });
    const maillon = new THREE.TorusGeometry(0.03, 0.009, 6, 14), X = new THREE.Vector3(1, 0, 0);
    const chaines = [1, 3, 5, 7].map((k) => {
      const a = (k * Math.PI) / 4;
      const maillons = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(maillon, fer); m.scale.set(1.5, 1, 1); m.castShadow = true; c.fx.add(m); return m; });
      const piton = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.03, 12), fer);
      piton.position.set(Math.cos(a) * 0.86, 0.015, Math.sin(a) * 0.86);
      c.fx.add(piton);
      return { a, maillons };
    });
    const pesee = aPlat(new THREE.Mesh(new THREE.RingGeometry(0.5, 0.6, 64), voile({ color: '#000', opacity: 0.5 })), 0.009);
    const bronze = aPlat(new THREE.Mesh(new THREE.RingGeometry(0.52, 0.55, 64), additif({ color: '#927640' })), 0.01);
    c.fx.add(pesee, bronze);
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Vector3(), d = new THREE.Vector3(), q2 = new THREE.Quaternion();
    return (s, f) => {
      const tension = 0.5 + 0.5 * Math.sin(s * 1.6);
      for (const ch of chaines) {
        const ca = Math.cos(ch.a), sa = Math.sin(ch.a);
        A.set(ca * 0.46, c.haut * 0.55, sa * 0.46); B.set(ca * 0.86, 0.03, sa * 0.86);
        C.set(ca * (0.66 + 0.05 * (1 - tension)), c.haut * 0.55 * 0.35 - 0.02 * (1 - tension), sa * (0.66 + 0.05 * (1 - tension)));
        const bez = (t: number, out: THREE.Vector3) => out.set(0, 0, 0).addScaledVector(A, (1 - t) ** 2).addScaledVector(C, 2 * t * (1 - t)).addScaledVector(B, t * t);
        ch.maillons.forEach((m, k) => {
          const t = (k + 0.5) / ch.maillons.length;
          bez(t, P); bez(Math.min(1, t + 0.05), Q);
          m.position.copy(P); d.subVectors(Q, P).normalize(); m.quaternion.setFromUnitVectors(X, d);
          if (k % 2) { q2.setFromAxisAngle(d, Math.PI / 2); m.quaternion.premultiply(q2); }
        });
      }
      const p = fract(s / 2.2);
      pesee.scale.setScalar(1 + p * 0.55); pesee.material.opacity = f * 0.6 * (1 - p);
      bronze.material.opacity = f * (0.35 + 0.25 * tension);
      fer.opacity = f; fer.transparent = f < 1;
    };
  },
  'Blindé'(c) {
    if (c.genre !== 'pion') return rien;
    const h = c.haut, n = 8, part = (Math.PI * 2) / n;
    const acier = new THREE.MeshStandardMaterial({ color: '#D8D3C8', metalness: 0.45, roughness: 0.32, side: THREE.DoubleSide });
    const sombre = new THREE.MeshStandardMaterial({ color: '#6E6A62', metalness: 0.4, roughness: 0.45, side: THREE.DoubleSide });
    for (let k = 0; k < n; k++) {
      const t0 = k * part + 0.045, tl = part - 0.09;
      const dessus = aPlat(new THREE.Mesh(new THREE.RingGeometry(0.5, 0.61, 6, 1, t0, tl), acier), h + 0.006);
      const jupe = new THREE.Mesh(new THREE.CylinderGeometry(0.61, 0.63, h, 8, 1, true, Math.PI / 2 + t0, tl), sombre);
      jupe.position.y = h / 2;
      jupe.castShadow = true;
      c.fx.add(dessus, jupe);
      for (const dt of [0.22, 0.78]) {
        const th = t0 + tl * dt, rivet = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), sombre);
        rivet.scale.y = 0.6; rivet.position.set(Math.cos(th) * 0.555, h + 0.012, -Math.sin(th) * 0.555);
        c.fx.add(rivet);
      }
    }
    const reflet = aPlat(new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 24, 1, 0, 0.5), additif({ color: '#FFFFFF' })), h + 0.012);
    c.fx.add(reflet);
    return (s, f) => { reflet.rotation.z = s * 1.5; reflet.material.opacity = f * (0.35 + 0.45 * Math.max(0, Math.sin(s * 1.5 + 1))); };
  },
  'Magnétique'(c) {
    const D = c.pas, coul = '#A9CDB8';
    const [col, rang, nRang] = placeDe(c.el);
    const sources = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).map(([dx, dz]) => {
      const g = new THREE.Group();
      c.fx.add(g);
      const carre = aPlat(new THREE.Mesh(new THREE.PlaneGeometry(0.92 * D, 0.92 * D), additif({ map: texCarre(coul), color: coul })), 0.012);
      carre.position.x = dx * D; carre.position.z = dz * D;
      const courbe = new THREE.QuadraticBezierCurve3(new THREE.Vector3(dx * D * 0.82, 0.03, dz * D * 0.82), new THREE.Vector3(dx * D * 0.55, 0.42, dz * D * 0.55), new THREE.Vector3(dx * 0.5, c.haut, dz * 0.5));
      const ligne = new THREE.Mesh(new THREE.TubeGeometry(courbe, 24, 0.006, 4), additif({ color: coul }));
      const grains = Array.from({ length: 4 }, (_, k) => { const p = lumiere(coul, 0.1); g.add(p); return { p, ph: k / 4 }; });
      g.add(carre, ligne);
      // Pas de case voisine hors du plateau.
      g.visible = col + dx >= 1 && col + dx <= 8 && rang + dz >= 1 && rang + dz <= nRang;
      return { g, carre, ligne, courbe, grains };
    });
    const noyau = aPlat(new THREE.Mesh(new THREE.CircleGeometry(0.7, 40), additif({ map: texLueur('#4F7F78') })), 0.011);
    c.fx.add(noyau);
    return (s, f) => {
      for (const src of sources) {
        src.carre.material.opacity = f * (0.28 + 0.14 * Math.sin(s * 3)); src.ligne.material.opacity = f * 0.3;
        for (const gn of src.grains) { const p = fract(s * 0.65 + gn.ph); src.courbe.getPoint(p, gn.p.position); gn.p.material.opacity = f * Math.sin(p * Math.PI); }
      }
      noyau.material.opacity = f * (0.5 + 0.2 * Math.sin(s * 3)); noyau.scale.setScalar(0.9 + 0.1 * Math.sin(s * 3));
    };
  },
  'Enragé'(c) {
    const aura = aPlat(new THREE.Mesh(new THREE.CircleGeometry(1, 48), additif({ map: texLueur('#E89186') })), 0.011);
    const anneau = aPlat(new THREE.Mesh(new THREE.RingGeometry(0.5, 0.56, 64), additif({ color: '#E89186' })), 0.013);
    const vapeurs = Array.from({ length: 7 }, (_, k) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texFumee(), color: '#b0473a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      c.fx.add(sp);
      return { sp, ph: k / 7, a: k * 2.7 };
    });
    c.fx.add(aura, anneau);
    return (s, f) => {
      const q = fract(s / 1.1) * 1.1, bat = Math.exp(-(((q - 0.05) / 0.06) ** 2)) + 0.7 * Math.exp(-(((q - 0.27) / 0.06) ** 2));
      aura.scale.setScalar(0.85 + 0.25 * bat); aura.material.opacity = f * (0.22 + 0.55 * bat);
      const k = Math.min(1, q / 0.75);
      anneau.scale.setScalar(1 + k * 0.9); anneau.material.opacity = f * 0.8 * (1 - k);
      c.d.x += f * 0.014 * bat * Math.sin(s * 95); c.d.rz += f * 0.03 * bat * Math.sin(s * 71);
      c.d.s *= 1 + f * 0.035 * bat;
      for (const v of vapeurs) {
        const p = fract(s * 0.5 + v.ph);
        v.sp.position.set(Math.cos(v.a) * 0.34, c.haut + p * 0.6, Math.sin(v.a) * 0.34);
        v.sp.scale.setScalar(0.18 + p * 0.35);
        v.sp.material.opacity = f * 0.55 * Math.sin(p * Math.PI);
      }
    };
  },
  // Hâte : il peut se déplacer de nouveau après avoir attaqué. Trois rubans de vent tournent vite autour de lui, à des
  // hauteurs et des pentes différentes, des poussières montent en spirale ; il se tourne d'un quart de tour, revient.
  'Hâte'(c) {
    const rubans = [0, 1, 2].map((k) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(0.6 + k * 0.05, 0.012, 6, 48, 2.1), additif({ color: '#EEE7DA' }));
      m.add(new THREE.Mesh(new THREE.TorusGeometry(0.6 + k * 0.05, 0.035, 6, 48, 1.4), additif({ color: '#A9CDB8', opacity: 0.35 })));
      const pivot = new THREE.Group();
      pivot.rotation.set(-Math.PI / 2 + (k - 1) * 0.28, 0, 0);
      pivot.position.y = c.haut * 0.5 + k * 0.07;
      pivot.add(m);
      c.fx.add(pivot);
      return { m, ph: (k * Math.PI * 2) / 3 };
    });
    const grains = Array.from({ length: 10 }, (_, k) => { const p = lumiere('#EEE7DA', 0.07); c.fx.add(p); return { p, ph: k / 10, a: k * 0.63 }; });
    return (s, f) => {
      for (const r of rubans) {
        r.m.rotation.z = -s * 5.2 + r.ph;
        (r.m.material as THREE.MeshBasicMaterial).opacity = f * 0.85;
        ((r.m.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = f * 0.3;
      }
      for (const g of grains) {
        const p = fract(s * 0.8 + g.ph), a = g.a - s * 5;
        g.p.position.set(Math.cos(a) * (0.62 - p * 0.15), 0.03 + p * 0.55, Math.sin(a) * (0.62 - p * 0.15));
        g.p.material.opacity = f * Math.sin(p * Math.PI);
      }
      // Toutes les 2,6 s, un pivot vif d'un quart de tour, aller et retour.
      const q = fract(s / 2.6);
      c.d.ry += f * (q < 0.25 ? Math.sin((q / 0.25) * Math.PI) * 0.45 : 0);
    };
  },
  // Conquérant : quand il élimine un pion par son attaque, il prend sa place. Un étendard d'or planté sur son bord
  // claque au vent (la toile ondule), et les quatre coins de sa case luisent d'or, comme une case prise.
  'Conquérant'(c) {
    const or = new THREE.MeshStandardMaterial({ color: '#8f6a36', metalness: 0.75, roughness: 0.32 });
    const hampe = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 1.05, 10), or);
    const bout = new THREE.Mesh(new THREE.OctahedronGeometry(0.04), new THREE.MeshStandardMaterial({ color: '#F6D49B', metalness: 0.8, roughness: 0.25 }));
    const toile = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.31, 16, 4), new THREE.MeshStandardMaterial({ map: texEmbleme(), side: THREE.DoubleSide, roughness: 0.7, metalness: 0.1 }));
    const base = toile.geometry.attributes.position!.array.slice() as Float32Array;
    const x0 = 0.36, z0 = -0.24 * (c.avant < 0 ? 1 : -1);
    hampe.position.set(x0, c.haut + 0.525, z0); hampe.castShadow = true;
    bout.position.set(x0, c.haut + 1.07, z0);
    toile.position.set(x0 + 0.25, c.haut + 0.86, z0);
    toile.castShadow = true;
    const coins = aPlat(new THREE.Mesh(new THREE.PlaneGeometry(c.pas * 0.98, c.pas * 0.98), additif({ map: texCoins('#D3A96A'), color: '#F6D49B' })), 0.012);
    const lueur = aPlat(new THREE.Mesh(new THREE.CircleGeometry(0.75, 40), additif({ map: texLueur('#D3A96A') })), 0.011);
    c.fx.add(hampe, bout, toile, coins, lueur);
    const pos = toile.geometry.attributes.position as THREE.BufferAttribute;
    return (s, f) => {
      // La toile ondule depuis la hampe : plus elle s'en éloigne, plus elle claque.
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3]!, y = base[i * 3 + 1]!, u = (x + 0.25) / 0.5;
        pos.setZ(i, u * (0.06 * Math.sin(s * 6 - u * 5) + 0.025 * Math.sin(s * 11 + y * 9 - u * 3)));
        pos.setY(i, y - u * u * 0.03);
      }
      pos.needsUpdate = true;
      toile.geometry.computeVertexNormals();
      (toile.material as THREE.MeshStandardMaterial).opacity = f;
      or.opacity = f;
      const b = 0.5 + 0.5 * Math.sin(s * 2.2);
      coins.material.opacity = f * (0.45 + 0.4 * b);
      lueur.material.opacity = f * (0.12 + 0.12 * b);
      for (const m of [toile.material as THREE.MeshStandardMaterial, or]) m.transparent = f < 1;
    };
  },
};

/** Colonne (1 à 8), rangée (1 en haut) et nombre de rangées d'un pion, lus dans sa place sur la grille du plateau. */
function placeDe(el: HTMLElement): [number, number, number] {
  const col = parseInt(el.style.gridColumnStart || el.style.gridColumn, 10) || 1;
  const rang = parseInt(el.style.gridRowStart || el.style.gridRow, 10) || 1;
  const plateau = el.closest<HTMLElement>('.plateau');
  const n = plateau ? getComputedStyle(plateau).gridTemplateRows.split(' ').length : 9;
  return [col, rang, n];
}

// ---------------------------------------------------------------- l'extension branchée sur la scène

interface Etat { cle: string; fx: THREE.Group; effets: Maj[]; force: number; d: Decor }
const etats = new WeakMap<HTMLElement, Etat>();
/** Les mots-clés montrés pour chaque pion (la maquette les choisit : réels, ajoutés ou retirés à l'essai). */
let motsPour: (el: HTMLElement) => readonly MotCle[] = () => [];
let vitesse = 1;
let temps = 0;
const calme = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const ORDRE: MotCle[] = ['Rapide', 'Riposte', 'Bouclier', 'Camouflage', 'Vol', 'Explosif', 'Double attaque', 'Voyance', 'Rayon X', 'Ancré', 'Blindé', 'Magnétique', 'Hâte', 'Enragé', 'Conquérant'];

export function choisirMots(f: (el: HTMLElement) => readonly MotCle[]): void { motsPour = f; }
export function reglerVitesse(v: number): void { vitesse = v; }

const genreDe = (f: Forme): Genre => (f === 'ecu' ? 'empereur' : f === 'disque' ? 'pion' : 'batiment');

function vider(g: THREE.Object3D): void {
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    for (const x of [m.material].flat()) if (x && 'dispose' in x) (x as THREE.Material).dispose();
  });
  g.removeFromParent();
}

/** Matières propres à un jeton (pour l'estomper seul) et le carré de sa face. */
interface Habit { chapeau: THREE.MeshStandardMaterial; tranche: THREE.MeshStandardMaterial; face: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; cle: string; derniere: Face | null }
const habits = new WeakMap<THREE.Mesh, Habit>();
/** Assombrissement des faces (1 : les couleurs exactes du dessin). */
const TEINTE_FACE = 0.92;
const FACE_VIDE = new THREE.MeshBasicMaterial({ visible: false });

function habiller(j: Jeton3d): Habit {
  let h = habits.get(j.corps);
  const mats = j.corps.material as THREE.MeshStandardMaterial[];
  if (!h) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), FACE_VIDE.clone());
    face.rotation.x = -Math.PI / 2;
    face.receiveShadow = true;
    j.corps.add(face);
    h = { chapeau: mats[0]!.clone(), tranche: mats[1]!.clone(), face: face as Habit['face'], cle: '', derniere: null };
    habits.set(j.corps, h);
  }
  const cle = j.camp;
  if (h.cle !== cle) {
    h.tranche.copy(mats[1]!);
    // Les jetons de la maquette sont deux fois plus épais : la tranche ivoire du joueur du bas, mate et un peu plus
    // sourde que celle du jeu, ne fait plus sous chaque pion une grande bande pâle qui délave le jeton.
    if (cle === 'bas') { h.tranche.color.multiplyScalar(0.72); h.tranche.roughness = 0.85; }
    h.cle = cle;
  }
  return h;
}

/** Une image : faces, effets de chaque jeton, puis ce qu'ils font à son corps. */
export function image(sReel: number, dt: number, jetons: Jeton3d[]): void {
  temps += dt * vitesse;
  const s = calme ? 2.05 : temps;
  const vus = new Set<THREE.Group>();
  for (const j of jetons) {
    // La face dans la scène ; le dessin de la page s'efface dès qu'elle est prête.
    const h = habiller(j);
    const face = faceDe(j.el, j.camp) ?? h.derniere;
    const svg = j.el.querySelector<SVGElement>('svg.jeton');
    if (face) {
      if (h.derniere !== face) {
        // Ni éclairée ni passée par le rendu des couleurs de la scène : éclairée par la lumière chaude de la place et
        // ternie par ce rendu (ACES, exposition 1,3), l'illustration sortait pâle et voilée. La face garde donc les
        // couleurs de son dessin, à peine assombrie pour rester dans la nuit.
        const m = new THREE.MeshBasicMaterial({ map: face.texture, color: new THREE.Color(TEINTE_FACE, TEINTE_FACE, TEINTE_FACE), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
        h.face.material.dispose();
        h.face.material = m;
        h.derniere = face;
      }
      // Le carré de la face, en unités du dessin du jeton (le corps est à l'échelle de son dessin).
      h.face.scale.set(face.l, face.h, 1);
      h.face.position.y = j.haut * j.unite + 0.002;
      if (svg && svg.style.opacity !== '0') svg.style.opacity = '0';
    }
    // Les effets des mots-clés.
    const mots = j.forme === 'batiment' ? [] : ORDRE.filter((k) => motsPour(j.el).includes(k));
    // La taille d'un jeton bouge d'un rien d'une image à l'autre (au fond de la vue surtout) : la clé l'arrondit, sans
    // quoi ses effets seraient refaits à chaque image et resteraient à peine visibles (leur force repartant de zéro).
    const cle = `${mots.join(',')}|${j.forme}|${j.camp}|${Math.round(j.pas * 10) / 10}|${Math.round(j.haut * 50) / 50}`;
    let e = etats.get(j.el);
    let force = 0;
    if (e && e.cle !== cle) { force = e.force; vider(e.fx); e = undefined; }
    if (!e && mots.length) {
      const fx = new THREE.Group(), d: Decor = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1, opacite: 1 };
      const c: Contexte = { fx, d, haut: j.haut, genre: genreDe(j.forme), avant: j.camp === 'bas' ? -1 : 1, pas: j.pas, el: j.el };
      e = { cle, fx, effets: mots.map((k) => EFFETS[k](c)), force: mots.length ? force : 0, d };
      // Dessinés après le reste de la scène : le sol et les faces, transparents, sont triés avec eux, et le sol, plus proche
      // de la caméra par son centre que les jetons du fond, passait après eux et effaçait leurs lueurs.
      fx.traverse((o) => { o.raycast = () => {}; o.renderOrder = Math.max(o.renderOrder, 5); });
      etats.set(j.el, e);
    }
    if (e && !mots.length) { vider(e.fx); etats.delete(j.el); e = undefined; }
    const d: Decor = e?.d ?? { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1, opacite: 1 };
    Object.assign(d, { x: 0, y: 0, z: 0, rx: 0, rz: 0, ry: 0, s: 1, opacite: 1 });
    if (e) {
      if (e.fx.parent !== j.ancre) j.ancre.add(e.fx);
      vus.add(e.fx);
      e.force += (1 - e.force) * Math.min(1, dt * 4);
      for (const f of e.effets) f(s, e.force);
    }
    // Survol : le jeton se soulève un peu (le cerne d'or du dessin de la page est effacé avec lui).
    if (j.el.matches(':hover')) { d.y += 0.06; d.s *= 1.04; }
    // Ce que les effets font au corps (et à sa face, qui en est l'enfant).
    const u = j.unite;
    j.corps.position.x += d.x * u; j.corps.position.y += d.y * u; j.corps.position.z += d.z * u;
    j.corps.rotation.set(d.rx, d.ry, d.rz);
    j.corps.scale.multiplyScalar(d.s);
    j.corps.material = [h.chapeau, h.tranche];
    const transparent = d.opacite < 0.999;
    for (const m of [h.chapeau, h.tranche, h.face.material]) { m.opacity = d.opacite; m.transparent = m === h.face.material || transparent; m.depthWrite = !transparent && m !== h.face.material; }
  }
  // Effets des jetons qui ne sont plus là.
  for (const j of jetons) for (const g of [...j.ancre.children]) if (!vus.has(g as THREE.Group)) g.removeFromParent();
  void sReel;
}
