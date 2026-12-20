// Animations des attaques, à l'essai dans la maquette (20/12/2026, demande de Julian : « passe aux attaques (même
// modèle que la maquette d'avant) : une animation par archétype et rareté »).
//
// Comme dans l'ancienne maquette : un geste par archétype (la façon dont le pion se bat), et la rareté de sa carte
// ajoute des couches, au métal de la charte : fer pour une commune, cuivre pour une rare, or pour une épique (l'élan
// des épiques : la lumière converge vers le pion avant le coup).
//
// Tout se joue dans la table de la page : le jeton qui attaque bouge (translate, scale, rotate), et les effets sont des
// calques posés dans un calque de la table (data-hors-rendu), en pixels de la table. Ils suivent donc le plateau en 2D
// comme en 3D (la table est posée sur la scène), et le corps 3D du jeton suit son translate. Règle « Lenteurs » : seules
// l'opacité et la transformation sont animées ; dégradés et ombres sont fixes.
//
// Deux usages : l'arène de la maquette (deux jetons de démonstration, les vrais pions effacés le temps de l'essai), et
// les attaques de la partie d'essai elle-même (crochet `gesteAttaque` d'animations.ts), avec l'archétype et la rareté de
// la carte du pion qui attaque.

import { archetypeDe } from '../../src/moteur/archetypes.ts';
import { JETONS, MODELES } from '../../src/moteur/cartes.ts';
import { METAUX, type Metal } from '../../src/interface/gabarit-carte.ts';
import { B } from './bruitages.ts';

export type Niveau = 0 | 1 | 2;
export const RARETES = ['Commun', 'Rare', 'Épique'] as const;
export const NOMS_RARETES = ['Commune', 'Rare', 'Épique'] as const;
const METAL: readonly Metal[] = ['fer', 'cuivre', 'or'];

interface P { x: number; y: number }

/** Une attaque à jouer : les deux éléments, leurs centres dans la table, la taille d'une case, le facteur de durée. */
export interface Scene {
  calque: HTMLElement;
  /** Calque sous les pions (ombres, fissures, sceaux au sol). */
  sol: HTMLElement;
  A: HTMLElement;
  /** La cible, ou null si elle a été éliminée par le coup (on vise sa place). */
  C: HTMLElement | null;
  a: P;
  b: P;
  u: number;
  k: number;
  /** Arène de la maquette : la cible encaisse et affiche ses dégâts (dans la partie, le jeu le fait lui-même). */
  demo: boolean;
  degats: string;
}

// ---------------------------------------------------------------- outils

const minuteurs = new Set<number>();

/** Lance fn dans t ms (temps du geste, multiplié par le facteur de durée). */
function plus(s: Scene, t: number, fn: () => void): void {
  const id = window.setTimeout(() => { minuteurs.delete(id); if (s.calque.isConnected) fn(); }, t * s.k);
  minuteurs.add(id);
}

/** Arrête tout ce qui est en cours (minuteurs, calques, gestes des jetons). */
export function arreter(calque?: HTMLElement | null): void {
  for (const id of minuteurs) clearTimeout(id);
  minuteurs.clear();
  calque?.replaceChildren();
  calque?.parentElement?.querySelector(':scope > .atq-sol')?.replaceChildren();
  for (const an of document.getAnimations()) if (an.id === 'atq') an.cancel();
}

const dist = (s: Scene) => Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y);
const dir = (s: Scene): P => { const l = dist(s) || 1; return { x: (s.b.x - s.a.x) / l, y: (s.b.y - s.a.y) / l }; };
const angle = (s: Scene) => (Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x) * 180) / Math.PI;
/** Un point : à `f` (en cases) de a vers b, décalé de `p` cases sur le côté. */
function point(s: Scene, depuis: P, f: number, p = 0): P {
  const d = dir(s);
  return { x: depuis.x + (d.x * f - d.y * p) * s.u, y: depuis.y + (d.y * f + d.x * p) * s.u };
}
/** Distance entre les deux jetons, en cases. */
const cases = (s: Scene) => dist(s) / s.u;

/** Un calque de l'effet, centré sur p, de l x h pixels ; retiré à la fin de sa dernière animation. */
function poser(s: Scene, classe: string, p: P, l: number, h = l, html = '', sous = false): HTMLElement {
  const el = document.createElement('div');
  el.className = `atq ${classe}`;
  el.style.cssText = `left:${p.x - l / 2}px;top:${p.y - h / 2}px;width:${l}px;height:${h}px;`;
  el.innerHTML = html;
  (sous ? s.sol : s.calque).append(el);
  return el;
}

/** Anime un calque puis le retire. */
function jouerPuisRetirer(s: Scene, el: HTMLElement, frames: Keyframe[], ms: number, easing = 'ease-out'): void {
  const an = el.animate(frames, { duration: ms * s.k, easing, fill: 'both' });
  an.onfinish = () => el.remove();
}

interface Pose { o: number; f?: number; p?: number; s?: number; r?: number; op?: number; e?: string }
/** Un geste du jeton : positions successives (f cases vers la cible, p sur le côté), échelle, rotation, opacité. */
function geste(s: Scene, el: HTMLElement, t: number, ms: number, poses: Pose[], vers?: P): void {
  plus(s, t, () => {
    const d = dir(s), cible = vers ?? d;
    const frames: Keyframe[] = poses.map((q) => {
      const dx = (cible.x * (q.f ?? 0) - d.y * (q.p ?? 0)) * s.u, dy = (cible.y * (q.f ?? 0) + d.x * (q.p ?? 0)) * s.u;
      const k: Keyframe = { offset: q.o, translate: `${dx.toFixed(1)}px ${dy.toFixed(1)}px`, scale: String(q.s ?? 1), rotate: `${q.r ?? 0}deg`, opacity: q.op ?? 1 };
      if (q.e) k.easing = q.e;
      return k;
    });
    el.animate(frames, { duration: ms * s.k, easing: 'ease-in-out', id: 'atq' });
  });
}

/** Un bruitage (bruitages.ts) au temps t du geste ; `fn` reçoit sec(), qui change des ms du geste en secondes ralenties. */
function son(s: Scene, t: number, fn: (sec: (ms: number) => number) => void): void {
  plus(s, t, () => fn((ms) => (ms * s.k) / 1000));
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const metal = (n: Niveau) => METAUX[METAL[n]];

// ---------------------------------------------------------------- effets

/** Éclats qui partent d'un point (dans un cône autour de `vers`, en degrés, si on le donne). */
function etincelles(s: Scene, t: number, p: P, n: number, couleur: string, portee = 0.7, taille = 0.09, cone?: { vers: number; ouverture: number }, forme: 'rond' | 'eclat' = 'rond'): void {
  plus(s, t, () => {
    for (let i = 0; i < n; i++) {
      const a = cone ? ((cone.vers + rnd(-cone.ouverture, cone.ouverture) / 2) * Math.PI) / 180 : rnd(0, Math.PI * 2);
      const r = portee * s.u * rnd(0.45, 1), l = taille * s.u * rnd(0.7, 1.3);
      const el = poser(s, `atq-etincelle ${forme}`, p, forme === 'eclat' ? l * 2.2 : l, l);
      el.style.setProperty('--c', couleur);
      const rot = `${((a * 180) / Math.PI).toFixed(0)}deg`;
      jouerPuisRetirer(s, el, [
        { translate: '0 0', rotate: rot, scale: '1', opacity: 1 },
        { translate: `${(Math.cos(a) * r).toFixed(1)}px ${(Math.sin(a) * r).toFixed(1)}px`, rotate: rot, scale: '.3', opacity: 0 },
      ], rnd(380, 640), 'cubic-bezier(.2,.75,.3,1)');
    }
  });
}

/** Onde : un anneau qui s'élargit et s'efface. */
function onde(s: Scene, t: number, p: P, r: number, couleur: string, ms = 520, epaisseur = 0.07): void {
  plus(s, t, () => {
    const l = r * 2 * s.u, el = poser(s, 'atq-onde', p, l);
    el.style.setProperty('--c', couleur);
    el.style.borderWidth = `${Math.max(1.5, epaisseur * s.u)}px`;
    jouerPuisRetirer(s, el, [{ scale: '.15', opacity: 0.95 }, { scale: '1', opacity: 0 }], ms, 'cubic-bezier(.15,.7,.35,1)');
  });
}

/** Éclair de lumière : une tache qui gonfle et s'éteint. */
function eclat(s: Scene, t: number, p: P, r: number, couleur: string, ms = 360): void {
  plus(s, t, () => {
    const el = poser(s, 'atq-eclat', p, r * 2 * s.u);
    el.style.setProperty('--c', couleur);
    jouerPuisRetirer(s, el, [{ scale: '.3', opacity: 1 }, { scale: '1', opacity: 0.85, offset: 0.3 }, { scale: '1.15', opacity: 0 }], ms);
  });
}

/** Entaille : un croissant de lumière, à l'angle donné. */
function entaille(s: Scene, t: number, p: P, deg: number, l: number, couleur: string, ms = 300): void {
  plus(s, t, () => {
    const el = poser(s, 'atq-entaille', p, l * s.u, l * s.u * 0.42, `<svg viewBox="0 0 100 42" preserveAspectRatio="none"><path d="M3 36 Q50 -10 97 36 Q50 8 3 36Z"/></svg>`);
    el.style.setProperty('--c', couleur);
    jouerPuisRetirer(s, el, [
      { transform: `rotate(${deg}deg) scale(.25, .6)`, opacity: 0 },
      { transform: `rotate(${deg}deg) scale(1, 1)`, opacity: 1, offset: 0.35 },
      { transform: `rotate(${deg + 8}deg) scale(1.1, .7)`, opacity: 0 },
    ], ms);
  });
}

/** Trait droit (tir, rayon, lance) de de à vers ; `zigzag` : une foudre brisée. */
function trait(s: Scene, t: number, de: P, vers: P, couleur: string, epaisseur: number, ms = 280, zigzag = 0): void {
  plus(s, t, () => {
    const l = Math.hypot(vers.x - de.x, vers.y - de.y), deg = (Math.atan2(vers.y - de.y, vers.x - de.x) * 180) / Math.PI;
    const h = Math.max(2, epaisseur * s.u) + zigzag * s.u * 2;
    const el = poser(s, 'atq-trait', { x: de.x + l / 2, y: de.y }, l, h);
    el.style.setProperty('--c', couleur);
    el.style.transformOrigin = '0 50%';
    el.style.left = `${de.x}px`;
    if (zigzag) {
      const n = Math.max(4, Math.round(l / (s.u * 0.45)));
      const pts = Array.from({ length: n + 1 }, (_, i) => `${((i / n) * 100).toFixed(1)},${(i === 0 || i === n ? 50 : 50 + rnd(-45, 45)).toFixed(1)}`).join(' ');
      el.classList.add('foudre');
      el.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${pts}" vector-effect="non-scaling-stroke" style="stroke-width:${Math.max(2, epaisseur * s.u)}px"/></svg>`;
      jouerPuisRetirer(s, el, [
        { transform: `rotate(${deg}deg)`, opacity: 0 }, { transform: `rotate(${deg}deg)`, opacity: 1, offset: 0.1 }, { transform: `rotate(${deg}deg)`, opacity: 0.2, offset: 0.3 },
        { transform: `rotate(${deg}deg)`, opacity: 1, offset: 0.45 }, { transform: `rotate(${deg}deg)`, opacity: 0 },
      ], ms, 'linear');
    } else {
      jouerPuisRetirer(s, el, [
        { transform: `rotate(${deg}deg) scaleX(0)`, opacity: 1 }, { transform: `rotate(${deg}deg) scaleX(1)`, opacity: 1, offset: 0.25 },
        { transform: `rotate(${deg}deg) scaleX(1) scaleY(.2)`, opacity: 0 },
      ], ms);
    }
  });
}

/** Fumée : des volutes grises qui gonflent et se dissipent. */
function fumee(s: Scene, t: number, p: P, n: number, couleur = '#6e6a63', r = 0.3, ms = 900): void {
  plus(s, t, () => {
    for (let i = 0; i < n; i++) {
      const el = poser(s, 'atq-fumee', { x: p.x + rnd(-0.15, 0.15) * s.u, y: p.y + rnd(-0.15, 0.15) * s.u }, r * 2 * s.u * rnd(0.7, 1.2));
      el.style.setProperty('--c', couleur);
      const dx = rnd(-0.35, 0.35) * s.u, dy = rnd(-0.35, 0.35) * s.u;
      jouerPuisRetirer(s, el, [{ translate: '0 0', scale: '.4', opacity: 0.75 }, { translate: `${dx.toFixed(1)}px ${dy.toFixed(1)}px`, scale: '1.5', opacity: 0 }], ms * rnd(0.8, 1.2));
    }
  });
}

/** L'élan des épiques : des grains de lumière convergent vers le pion, puis une lueur. */
function charge(s: Scene, t: number, p: P, couleur: string, ms = 520): void {
  plus(s, t, () => {
    const n = 12;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd(-0.2, 0.2), r = rnd(0.9, 1.3) * s.u;
      const el = poser(s, 'atq-etincelle rond', p, 0.09 * s.u);
      el.style.setProperty('--c', couleur);
      jouerPuisRetirer(s, el, [
        { translate: `${(Math.cos(a) * r).toFixed(1)}px ${(Math.sin(a) * r).toFixed(1)}px`, scale: '1.2', opacity: 0 },
        { offset: 0.3, opacity: 1 },
        { translate: '0 0', scale: '.4', opacity: 0.9 },
      ], ms * rnd(0.8, 1), 'cubic-bezier(.5,0,.8,.6)');
    }
    const anneau = poser(s, 'atq-onde', p, 2.6 * s.u);
    anneau.style.setProperty('--c', couleur);
    anneau.style.borderWidth = `${Math.max(1.5, 0.05 * s.u)}px`;
    jouerPuisRetirer(s, anneau, [{ scale: '1', opacity: 0 }, { scale: '.7', opacity: 0.8, offset: 0.4 }, { scale: '.3', opacity: 0 }], ms, 'ease-in');
  });
  eclat(s, t + ms * 0.85, p, 0.75, couleur, 380);
}

/** Rayons de lumière autour d'un point (impact des épiques). */
function rayons(s: Scene, t: number, p: P, r: number, couleur: string, ms = 620): void {
  plus(s, t, () => {
    const n = 14;
    let d = '';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, e = 0.07, l = i % 2 ? 34 : 48;
      d += `M${(50 + Math.cos(a - e) * 10).toFixed(1)} ${(50 + Math.sin(a - e) * 10).toFixed(1)} L${(50 + Math.cos(a) * l).toFixed(1)} ${(50 + Math.sin(a) * l).toFixed(1)} L${(50 + Math.cos(a + e) * 10).toFixed(1)} ${(50 + Math.sin(a + e) * 10).toFixed(1)}Z`;
    }
    const el = poser(s, 'atq-rayons', p, r * 2 * s.u, r * 2 * s.u, `<svg viewBox="0 0 100 100"><path d="${d}"/></svg>`);
    el.style.setProperty('--c', couleur);
    jouerPuisRetirer(s, el, [{ transform: 'rotate(0deg) scale(.4)', opacity: 0 }, { transform: 'rotate(8deg) scale(1)', opacity: 1, offset: 0.3 }, { transform: 'rotate(22deg) scale(1.15)', opacity: 0 }], ms);
  });
}

/** Image fantôme du jeton (traînée d'un geste rapide). */
function fantome(s: Scene, t: number, p: P, opacite = 0.5, ms = 380): void {
  plus(s, t, () => {
    const jeton = s.A.querySelector('.jeton');
    if (!jeton) return;
    const l = s.A.offsetWidth, el = poser(s, 'atq-fantome', p, l, s.A.offsetHeight);
    el.append(jeton.cloneNode(true));
    jouerPuisRetirer(s, el, [{ opacity: opacite, scale: '1' }, { opacity: 0, scale: '.92' }], ms);
  });
}

/** Cercle de runes (Occultiste, Mage) qui tourne en apparaissant. */
function sceau(s: Scene, t: number, p: P, r: number, couleur: string, ms = 900, sens = 1, sous = false): void {
  plus(s, t, () => {
    let etoile = '';
    for (let i = 0; i < 7; i++) {
      const a = ((i * 3) / 7) * Math.PI * 2 - Math.PI / 2;
      etoile += `${i ? 'L' : 'M'}${(50 + Math.cos(a) * 36).toFixed(1)} ${(50 + Math.sin(a) * 36).toFixed(1)} `;
    }
    const runes = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return `<rect x="${(50 + Math.cos(a) * 44 - 1.6).toFixed(1)}" y="${(50 + Math.sin(a) * 44 - 4).toFixed(1)}" width="3.2" height="8" transform="rotate(${((a * 180) / Math.PI + 90).toFixed(0)} ${(50 + Math.cos(a) * 44).toFixed(1)} ${(50 + Math.sin(a) * 44).toFixed(1)})"/>`; }).join('');
    const el = poser(s, 'atq-sceau', p, r * 2 * s.u, r * 2 * s.u, `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="47"/><circle cx="50" cy="50" r="40"/><path d="${etoile}Z"/>${runes}</svg>`, sous);
    el.style.setProperty('--c', couleur);
    jouerPuisRetirer(s, el, [
      { transform: `rotate(0deg) scale(.55)`, opacity: 0 }, { transform: `rotate(${50 * sens}deg) scale(1)`, opacity: 0.95, offset: 0.35 },
      { transform: `rotate(${110 * sens}deg) scale(1)`, opacity: 0.85, offset: 0.8 }, { transform: `rotate(${140 * sens}deg) scale(1.2)`, opacity: 0 },
    ], ms, 'ease-in-out');
  });
}

/** Réticule du tireur : il se resserre sur la cible. */
function reticule(s: Scene, t: number, p: P, couleur: string, ms = 640): void {
  plus(s, t, () => {
    const el = poser(s, 'atq-reticule', p, 1.1 * s.u, 1.1 * s.u, '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="30"/><path d="M50 4 V30 M50 70 V96 M4 50 H30 M70 50 H96"/><circle class="point" cx="50" cy="50" r="3"/></svg>');
    el.style.setProperty('--c', couleur);
    jouerPuisRetirer(s, el, [
      { transform: 'rotate(45deg) scale(1.9)', opacity: 0 }, { transform: 'rotate(0deg) scale(1)', opacity: 1, offset: 0.7 },
      { transform: 'rotate(0deg) scale(.85)', opacity: 1, offset: 0.92 }, { transform: 'rotate(0deg) scale(.85)', opacity: 0 },
    ], ms);
  });
}

/** Crocs qui se referment (Vermine). */
function crocs(s: Scene, t: number, p: P, couleur: string): void {
  plus(s, t, () => {
    const deg = angle(s) + 90, l = 0.7 * s.u;
    for (const sens of [-1, 1]) {
      const el = poser(s, 'atq-croc', p, l * 0.32, l * 0.5, '<svg viewBox="0 0 30 50"><path d="M2 0 H28 L15 50Z"/></svg>');
      el.style.setProperty('--c', couleur);
      const ecart = sens * l * 0.55;
      jouerPuisRetirer(s, el, [
        { transform: `rotate(${deg}deg) translateY(${ecart}px) rotate(${sens > 0 ? 180 : 0}deg)`, opacity: 0 },
        { transform: `rotate(${deg}deg) translateY(${ecart}px) rotate(${sens > 0 ? 180 : 0}deg)`, opacity: 1, offset: 0.3 },
        { transform: `rotate(${deg}deg) translateY(${ecart * 0.15}px) rotate(${sens > 0 ? 180 : 0}deg)`, opacity: 1, offset: 0.6 },
        { transform: `rotate(${deg}deg) translateY(${ecart * 0.15}px) rotate(${sens > 0 ? 180 : 0}deg)`, opacity: 0 },
      ], 420, 'cubic-bezier(.6,0,.4,1)');
    }
  });
}

/** Sol fendu sous un gros coup. */
function fissures(s: Scene, t: number, p: P, r: number, ms = 1300): void {
  plus(s, t, () => {
    let d = '';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + rnd(-0.3, 0.3);
      let x = 50, y = 50;
      d += `M50 50 `;
      for (let j = 1; j <= 3; j++) { x = 50 + Math.cos(a + rnd(-0.35, 0.35)) * j * 15; y = 50 + Math.sin(a + rnd(-0.35, 0.35)) * j * 15; d += `L${x.toFixed(1)} ${y.toFixed(1)} `; }
    }
    const el = poser(s, 'atq-fissures', p, r * 2 * s.u, r * 2 * s.u, `<svg viewBox="0 0 100 100"><path d="${d}"/></svg>`, true);
    jouerPuisRetirer(s, el, [{ transform: 'scale(.5)', opacity: 0 }, { transform: 'scale(1)', opacity: 0.9, offset: 0.12 }, { transform: 'scale(1)', opacity: 0.8, offset: 0.7 }, { transform: 'scale(1)', opacity: 0 }], ms);
  });
}

/**
 * Projectile de de à vers : `arc` le décale sur le côté (cases), `haut` le grossit au milieu (vu de dessus, il monte) ;
 * une ombre suit au sol si `ombre`. `trainee` : couleur des grains laissés derrière. Rend la durée du vol.
 */
function projectile(s: Scene, t: number, de: P, vers: P, html: string, o: { l: number; h?: number; ms: number; arc?: number; haut?: number; tourne?: boolean; ombre?: boolean; trainee?: string; classe?: string }): number {
  plus(s, t, () => {
    const l = o.l * s.u, h = (o.h ?? o.l) * s.u, n = 16, dx = vers.x - de.x, dy = vers.y - de.y, lg = Math.hypot(dx, dy) || 1;
    const px = -dy / lg, py = dx / lg, deg = (Math.atan2(dy, dx) * 180) / Math.PI;
    const el = poser(s, `atq-projectile ${o.classe ?? ''}`, de, l, h, html);
    const frames: Keyframe[] = [];
    for (let i = 0; i <= n; i++) {
      const f = i / n, b = 4 * f * (1 - f), x = dx * f + px * (o.arc ?? 0) * s.u * b, y = dy * f + py * (o.arc ?? 0) * s.u * b;
      const tang = o.arc ? deg + (Math.atan2((o.arc ?? 0) * (4 - 8 * f), lg / s.u) * 180) / Math.PI * (1) : deg;
      frames.push({ offset: f, transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${o.tourne === false ? 0 : tang.toFixed(1)}deg) scale(${(1 + (o.haut ?? 0) * b).toFixed(3)})` });
    }
    jouerPuisRetirer(s, el, frames, o.ms, 'linear');
    if (o.ombre) {
      const om = poser(s, 'atq-ombre', de, l * 0.9, l * 0.9, '', true);
      jouerPuisRetirer(s, om, [{ transform: 'translate(0,0) scale(.5)', opacity: 0.15 }, { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(1.1)`, opacity: 0.55 }], o.ms, 'linear');
    }
    if (o.trainee) {
      const pas = 34, nb = Math.floor(o.ms / pas);
      for (let i = 1; i < nb; i++) {
        const f = i / nb, b = 4 * f * (1 - f);
        etincelles(s, f * o.ms, { x: de.x + dx * f + px * (o.arc ?? 0) * s.u * b, y: de.y + dy * f + py * (o.arc ?? 0) * s.u * b }, 1, o.trainee, 0.18, 0.07 * (1 + (o.haut ?? 0) * b));
      }
    }
  });
  return o.ms;
}

const FLECHE = '<svg viewBox="0 0 100 20"><path class="hampe" d="M4 10 H80"/><path class="pointe" d="M76 3 L98 10 L76 17Z"/><path class="plumes" d="M4 10 L14 3 M4 10 L14 17 M12 10 L22 3 M12 10 L22 17"/></svg>';

/** Le coup reçu : lumière, éclats ; la rareté ajoute l'onde (cuivre) puis les rayons (or). En démo, la cible encaisse. */
function coup(s: Scene, t: number, p: P, n: Niveau, o: { force?: number; couleur?: string; eclats?: number; secondaire?: boolean } = {}): void {
  const m = metal(n), c = o.couleur ?? m.clair;
  eclat(s, t, p, 0.5 + 0.12 * n, c);
  etincelles(s, t, p, (o.eclats ?? 7) + 4 * n, n ? m.clair : c, 0.65 + 0.18 * n, 0.08, { vers: angle(s), ouverture: 200 });
  if (n >= 1) onde(s, t + 30, p, 0.85, m.plat, 480);
  if (n === 2) { rayons(s, t, p, 1.2, m.clair); onde(s, t + 120, p, 1.35, m.clair, 600, 0.05); }
  son(s, t, () => B.impact(n, o.force ?? 1, o.secondaire));
  if (s.demo) encaisser(s, t, o.force ?? 1, !o.secondaire);
}

/** Démo : la cible recule et tremble, son jeton rougit, ses dégâts s'élèvent (au premier coup seulement). */
function encaisser(s: Scene, t: number, force: number, chiffre = true): void {
  const d = dir(s), r = 0.1 * force;
  plus(s, t, () => {
    s.C?.animate([
      { translate: '0 0' }, { translate: `${(d.x * r * s.u).toFixed(1)}px ${(d.y * r * s.u).toFixed(1)}px`, offset: 0.2 },
      { translate: `${(-d.y * 0.04 * s.u).toFixed(1)}px ${(d.x * 0.04 * s.u).toFixed(1)}px`, offset: 0.45 },
      { translate: `${(d.y * 0.03 * s.u).toFixed(1)}px ${(-d.x * 0.03 * s.u).toFixed(1)}px`, offset: 0.7 }, { translate: '0 0' },
    ], { duration: 380 * s.k, easing: 'ease-out', id: 'atq' });
    const rouge = poser(s, 'atq-rouge', s.b, (s.C?.offsetWidth ?? s.u) * 0.95);
    jouerPuisRetirer(s, rouge, [{ opacity: 0.75 }, { opacity: 0 }], 460);
    if (!chiffre) return;
    const ch = poser(s, 'atq-chiffre', { x: s.b.x, y: s.b.y - 0.15 * s.u }, s.u, 0.5 * s.u, `−${s.degats}`);
    ch.style.fontSize = `${(0.42 * s.u).toFixed(1)}px`;
    jouerPuisRetirer(s, ch, [{ translate: '0 0', scale: '.6', opacity: 0 }, { translate: `0 ${(-0.25 * s.u).toFixed(1)}px`, scale: '1.15', opacity: 1, offset: 0.2 }, { translate: `0 ${(-0.7 * s.u).toFixed(1)}px`, scale: '1', opacity: 0 }], 1100, 'ease-out');
  });
}

// ---------------------------------------------------------------- les gestes

export interface Geste {
  /** Ce que fait le geste, puis ce qu'ajoutent le cuivre et l'or. */
  texte: string;
  /** Temps du premier coup (ms), pour caler les dégâts du jeu. */
  impact(s: Scene, n: Niveau): number;
  jouer(s: Scene, n: Niveau): number;
}

/** Délai de l'élan des épiques. */
const ELAN = 560;
const elan = (n: Niveau) => (n === 2 ? ELAN : 0);
/** Les épiques prennent leur élan : la lumière converge vers le pion. */
function prendreElan(s: Scene, n: Niveau): void { if (n === 2) { charge(s, 0, s.a, metal(2).clair, ELAN); son(s, 0, (sec) => B.elan(sec(ELAN))); } }

const BRUN = '#8a6a48', POISON = '#86c26a', ARCANE = '#a8b8ff', OMBRE = '#7f4fb3', FEU = '#f0a050', VENT = '#d8e6ee', FOUDRE = '#bfe2ff';

export const GESTES: Record<string, Geste> = {
  Guerrier: {
    texte: 'Il arme son coup en reculant, puis frappe d\'une grande taille. Cuivre : deux tailles en croix. Or : l\'élan, une taille d\'or plus large et des rayons.',
    impact: (_s, n) => elan(n) + 320,
    jouer(s, n) {
      prendreElan(s, n);
      const t = elan(n), m = metal(n), deg = angle(s) + 90;
      geste(s, s.A, t, 520, [{ o: 0 }, { o: 0.4, f: -0.18, r: -14 }, { o: 0.62, f: 0.5, r: 12, e: 'cubic-bezier(.2,.8,.3,1)' }, { o: 0.8, f: 0.42, r: 6 }, { o: 1 }]);
      son(s, t + 40, () => B.armer());
      son(s, t + 150, () => B.taille());
      if (n >= 1) son(s, t + 240, () => B.taille(1.2, 0.8));
      entaille(s, t + 290, s.b, deg - 25, n === 2 ? 1.6 : 1.15, n ? m.clair : '#f2eee6');
      if (n >= 1) entaille(s, t + 380, s.b, deg + 35, n === 2 ? 1.5 : 1.05, m.clair);
      coup(s, t + 320, s.b, n, { force: 1.2 });
      return t + 1100;
    },
  },
  Chevalier: {
    texte: 'Il recule, charge (lignes de vitesse) et frappe de sa lance. Cuivre : images fantômes pendant la charge. Or : l\'élan, une lance d\'or et une onde en avant.',
    impact: (_s, n) => elan(n) + 400,
    jouer(s, n) {
      prendreElan(s, n);
      const t = elan(n), m = metal(n), d = angle(s);
      geste(s, s.A, t, 740, [{ o: 0 }, { o: 0.33, f: -0.42, s: 1.04 }, { o: 0.54, f: 0.55, s: 1.08, e: 'cubic-bezier(.2,.9,.3,1)' }, { o: 0.7, f: 0.45 }, { o: 1 }]);
      son(s, t, () => B.armer());
      son(s, t + 160, (sec) => B.charge(sec(240)));
      son(s, t + 390, () => B.lance());
      for (let i = 0; i < 5; i++) trait(s, t + 270 + i * 18, point(s, s.a, -0.6, rnd(-0.35, 0.35)), point(s, s.a, -1.6, rnd(-0.35, 0.35)), n ? m.clair : '#e8e2d6', 0.025, 260);
      if (n >= 1) for (const [i, f] of [-0.25, 0.05, 0.3].entries()) fantome(s, t + 280 + i * 35, point(s, s.a, f), 0.45, 320);
      trait(s, t + 360, point(s, s.a, 0.35), point(s, s.b, 0.3), n === 2 ? m.clair : n ? m.plat : '#f2eee6', n === 2 ? 0.08 : 0.045, 260);
      if (n === 2) onde(s, t + 420, point(s, s.b, 0.4), 1.1, m.clair, 520);
      etincelles(s, t + 400, s.b, 5 + 3 * n, n ? m.clair : '#f2eee6', 0.9, 0.08, { vers: d, ouverture: 70 }, 'eclat');
      coup(s, t + 400, s.b, n, { force: 1.6 });
      return t + 1200;
    },
  },
  Colosse: {
    texte: 'Il se dresse lentement puis s\'abat : onde au sol, la cible est ébranlée et le sol se fend. Cuivre : des gravats et une seconde onde. Or : l\'élan, un double anneau d\'or et des rayons.',
    impact: (_s, n) => elan(n) + 650,
    jouer(s, n) {
      prendreElan(s, n);
      const t = elan(n), m = metal(n), sol = point(s, s.a, 0.55);
      geste(s, s.A, t, 920, [{ o: 0 }, { o: 0.45, f: -0.05, s: 1.3, e: 'ease-out' }, { o: 0.6, f: 0.1, s: 1.32, e: 'cubic-bezier(.7,0,1,.6)' }, { o: 0.71, f: 0.35, s: 0.94 }, { o: 0.8, f: 0.3, s: 1.03 }, { o: 1 }]);
      son(s, t, (sec) => B.dresser(sec(560)));
      son(s, t + 650, () => B.sol(1 + 0.2 * n));
      onde(s, t + 650, sol, 1.4, n ? m.plat : '#c9c4ba', 620, 0.09);
      fissures(s, t + 650, s.b, 0.75 + 0.15 * n);
      if (n >= 1) { etincelles(s, t + 660, sol, 10, BRUN, 1, 0.1, undefined, 'eclat'); onde(s, t + 760, sol, 1.9, m.clair, 700, 0.05); }
      if (n === 2) onde(s, t + 860, sol, 2.4, m.clair, 760, 0.04);
      coup(s, t + 660, s.b, n, { force: 2, couleur: '#e4dccd' });
      return t + 1500;
    },
  },
  'Archée': {
    texte: 'Il bande son arme et tire une flèche en cloche. Cuivre : une volée de trois flèches. Or : l\'élan, puis une flèche d\'or qui laisse une traînée et éclate en rayons.',
    impact: (s, n) => elan(n) + 330 + vol(s, 120, 70),
    jouer(s, n) {
      prendreElan(s, n);
      const t = elan(n), m = metal(n), ms = vol(s, 120, 70), depart = point(s, s.a, 0.3);
      geste(s, s.A, t, 620, [{ o: 0 }, { o: 0.5, f: -0.12, s: 1.04 }, { o: 0.56, f: 0.06 }, { o: 1 }]);
      const fleche = (d: number, decal: number, classe: string) => projectile(s, t + 330 + d, depart, point(s, s.b, -0.25, decal), FLECHE, { l: 0.75, h: 0.15, ms, arc: 0.35 + Math.abs(decal), haut: 0.35, classe, trainee: n === 2 ? m.clair : undefined });
      son(s, t + 60, () => B.armer());
      const corde = (d: number, vol: number) => { son(s, t + 330 + d, () => B.arc()); son(s, t + 330 + d, (sec) => B.sifflement(sec(ms), 1, vol)); son(s, t + 330 + d + ms, () => B.plante()); };
      corde(0, 1);
      if (n === 1) { corde(80, 0.7); corde(160, 0.7); }
      fleche(0, 0, n === 2 ? 'or' : n ? 'cuivre' : '');
      if (n === 1) { fleche(80, 0.3, 'cuivre'); fleche(160, -0.3, 'cuivre'); coup(s, t + 330 + ms + 160, point(s, s.b, 0, -0.25), 0, { eclats: 3, force: 0.5, secondaire: true }); }
      coup(s, t + 330 + ms, s.b, n);
      return t + 330 + ms + 900;
    },
  },
  "Tireur d'élite": {
    texte: 'Le réticule se resserre sur la cible, puis un tir tendu, d\'un trait. Cuivre : un trait de cuivre et la fumée du coup. Or : l\'élan, un trait d\'or qui traverse la cible et des rayons.',
    impact: (_s, n) => elan(n) + 640,
    jouer(s, n) {
      prendreElan(s, n);
      const t = elan(n), m = metal(n), bouche = point(s, s.a, 0.45);
      reticule(s, t, s.b, n ? m.clair : '#e8b0a0', 700);
      son(s, t, (sec) => B.viser(sec(620)));
      son(s, t + 620, () => B.tir(1 + 0.2 * n));
      geste(s, s.A, t + 620, 420, [{ o: 0 }, { o: 0.12, f: -0.14 }, { o: 1 }]);
      eclat(s, t + 620, bouche, 0.3, '#fff3d8', 200);
      trait(s, t + 620, bouche, n === 2 ? point(s, s.b, 2.2) : s.b, n === 2 ? m.clair : n ? m.clair : '#fff6e6', n === 2 ? 0.07 : 0.035, 360);
      if (n >= 1) fumee(s, t + 640, bouche, 3, '#7a756d', 0.2, 800);
      coup(s, t + 640, s.b, n, { eclats: 5 });
      return t + 1500;
    },
  },
  Mage: {
    texte: 'Il rassemble sa magie et lance un orbe qui sème des étincelles, qui éclate en cercle de runes. Cuivre : trois orbes tournent autour de lui avant de partir. Or : l\'élan, un grand orbe d\'or et des rayons.',
    impact: (s, n) => elan(n) + (n === 1 ? 560 : 360) + vol(s, 150, 60),
    jouer(s, n) {
      prendreElan(s, n);
      const t = elan(n), m = metal(n), ms = vol(s, 150, 60), couleur = n === 2 ? m.clair : ARCANE;
      geste(s, s.A, t, 700, [{ o: 0 }, { o: 0.4, s: 1.12 }, { o: 0.55, s: 0.97, f: 0.08 }, { o: 1 }]);
      eclat(s, t + 60, s.a, 0.7, couleur, 600);
      son(s, t, (sec) => B.magie(sec(n === 1 ? 560 : 380), n === 2 ? 0.75 : 1));
      const orbe = (d: number, depart: P) => projectile(s, t + d, depart, s.b, '', { l: n === 2 ? 0.5 : 0.34, ms, classe: `orbe${n === 2 ? ' or' : ''}`, tourne: false, trainee: couleur });
      if (n === 1) {
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * 360;
          plus(s, t + 60, () => {
            const el = poser(s, 'atq-projectile orbe cuivre', s.a, 0.24 * s.u);
            jouerPuisRetirer(s, el, [0, 0.33, 0.66, 1].map((f) => ({ transform: `rotate(${a + f * 360}deg) translateX(${(0.55 * s.u).toFixed(1)}px)` })), 500, 'linear');
          });
        }
        for (let i = 0; i < 3; i++) { orbe(560 + i * 90, point(s, s.a, 0.45, (i - 1) * 0.3)); son(s, t + 560 + i * 90, (sec) => B.orbe(sec(ms))); }
      } else { orbe(360, point(s, s.a, 0.4)); son(s, t + 360, (sec) => B.orbe(sec(ms))); }
      const tImpact = t + (n === 1 ? 560 : 360) + ms;
      sceau(s, tImpact, s.b, 0.75, couleur, 620, 1, true);
      son(s, tImpact, () => B.runes());
      coup(s, tImpact, s.b, n, { couleur });
      return tImpact + 900;
    },
  },
  Assassin: {
    texte: 'Il disparaît dans la fumée, surgit derrière sa cible, l\'entaille en croix, puis revient. Cuivre : son ombre frappe aussi de l\'autre côté. Or : l\'élan, une croix d\'or et l\'éclat du coup critique.',
    impact: (_s, n) => elan(n) + 420,
    jouer(s, n) {
      prendreElan(s, n);
      const t = elan(n), m = metal(n), derriere = point(s, s.b, 0.85);
      const vecteur = { x: (derriere.x - s.a.x) / s.u, y: (derriere.y - s.a.y) / s.u }, lg = Math.hypot(vecteur.x, vecteur.y);
      const u = { x: vecteur.x / lg, y: vecteur.y / lg };
      fumee(s, t, s.a, 4, '#86807a', 0.3, 700);
      son(s, t, () => B.fumee());
      son(s, t + 150, () => B.surgir());
      son(s, t + 240, () => B.taille(1.3, 0.8));
      son(s, t + 300, () => B.taille(1.4, 0.8));
      son(s, t + 680, () => B.fumee(0.7));
      geste(s, s.A, t, 940, [
        { o: 0, f: 0 }, { o: 0.14, f: 0, op: 0, s: 0.8 }, { o: 0.16, f: lg, op: 0, s: 0.8 }, { o: 0.3, f: lg, op: 1, s: 1 },
        { o: 0.44, f: lg - 0.35 }, { o: 0.6, f: lg }, { o: 0.72, f: lg, op: 0, s: 0.8 }, { o: 0.74, f: 0, op: 0, s: 0.8 }, { o: 0.88, f: 0, op: 1, s: 1 }, { o: 1, f: 0 },
      ], u);
      fumee(s, t + 150, derriere, 3, '#86807a', 0.25, 600);
      const x = angle(s);
      entaille(s, t + 390, s.b, x + 45, n === 2 ? 1.4 : 1, n ? m.clair : '#f2eee6', 280);
      entaille(s, t + 450, s.b, x - 45, n === 2 ? 1.4 : 1, n ? m.clair : '#f2eee6', 280);
      if (n >= 1) {
        const devant = point(s, s.b, -0.85);
        fumee(s, t + 280, devant, 2, '#6e6862', 0.22, 500);
        fantome(s, t + 300, devant, 0.6, 520);
        son(s, t + 280, () => B.fumee(0.6));
        son(s, t + 370, () => B.taille(1.1, 0.7));
        entaille(s, t + 520, s.b, x, 1.1, m.plat, 280);
      }
      if (n === 2) eclat(s, t + 440, s.b, 0.9, '#ffe9b8', 300);
      fumee(s, t + 680, derriere, 3, '#86807a', 0.25, 600);
      fumee(s, t + 700, s.a, 3, '#86807a', 0.25, 600);
      coup(s, t + 420, s.b, n, { eclats: 5 });
      return t + 1300;
    },
  },
  Eclaireur: {
    texte: 'Il fond sur sa cible, frappe au passage et revient aussitôt, en laissant des images fantômes. Cuivre : deux passages. Or : l\'élan, trois passages et un tourbillon d\'or.',
    impact: (s, n) => elan(n) + 0.4 * passe(s),
    jouer(s, n) {
      prendreElan(s, n);
      const t = elan(n), m = metal(n), ms = passe(s), c = cases(s);
      const decalages = [0, 0.45, -0.45].slice(0, n + 1);
      decalages.forEach((p, i) => {
        const t0 = t + i * ms * 0.85;
        geste(s, s.A, t0, ms, [{ o: 0 }, { o: 0.4, f: c - 0.5, p, e: 'cubic-bezier(.3,0,.2,1)' }, { o: 0.5, f: c - 0.55, p }, { o: 1 }]);
        son(s, t0, (sec) => B.passage(sec(0.42 * ms)));
        son(s, t0 + 0.38 * ms - 150, () => B.taille(1.25, 0.6));
        for (let j = 1; j <= 3; j++) fantome(s, t0 + j * ms * 0.1, point(s, s.a, (c - 0.5) * (j / 4), p * (j / 4)), 0.4, 300);
        if (i > 0) coup(s, t0 + 0.4 * ms, point(s, s.b, 0, p * 0.3), 0, { eclats: 4, force: 0.6, couleur: m.clair, secondaire: true });
        entaille(s, t0 + 0.38 * ms, s.b, angle(s) + 90 + p * 60, 0.9, n ? m.clair : '#f2eee6', 240);
      });
      if (n === 2) { onde(s, t + 3 * ms * 0.85, s.b, 1.3, m.clair, 600); rayons(s, t + 3 * ms * 0.85, s.b, 1, m.clair); }
      coup(s, t + 0.4 * ms, s.b, n === 2 ? 1 : n, { eclats: 5 });
      return t + (n + 1) * ms * 0.85 + 700;
    },
  },
  Moine: {
    texte: 'Il avance d\'un pas et enchaîne une volée de coups, puis une paume qui projette un souffle. Cuivre : plus de coups, au cuivre. Or : l\'élan, et la paume lance une vague d\'or.',
    impact: (_s, n) => elan(n) + 200 + (4 + 2 * n) * 80,
    jouer(s, n) {
      prendreElan(s, n);
      const t = elan(n), m = metal(n), coups = 4 + 2 * n, ms = 200 + coups * 80 + 320;
      const poses: Pose[] = [{ o: 0 }, { o: 200 / ms, f: 0.3 }];
      for (let i = 0; i < coups; i++) {
        poses.push({ o: (200 + i * 80 + 40) / ms, f: 0.46, p: (i % 2 ? 0.08 : -0.08) });
        poses.push({ o: (200 + i * 80 + 80) / ms, f: 0.32 });
        const ici = point(s, s.b, -0.25, rnd(-0.25, 0.25));
        eclat(s, t + 200 + i * 80 + 40, ici, 0.22, n ? m.clair : VENT, 220);
        etincelles(s, t + 200 + i * 80 + 40, ici, 2, n ? m.clair : VENT, 0.35, 0.06);
        son(s, t + 200 + i * 80 + 40, () => B.poing());
      }
      const paume = 200 + coups * 80;
      poses.push({ o: (paume + 60) / ms, f: 0.55, s: 1.08 }, { o: 1 });
      geste(s, s.A, t, ms, poses);
      son(s, t + paume + 20, () => B.souffle(n === 2));
      onde(s, t + paume + 60, point(s, s.b, -0.2), n === 2 ? 1.6 : 1.05, n === 2 ? m.clair : VENT, 560, 0.08);
      if (n === 2) { onde(s, t + paume + 160, point(s, s.b, 0.6), 1.3, m.clair, 560, 0.06); rayons(s, t + paume + 60, s.b, 1.2, m.clair); }
      coup(s, t + paume + 60, s.b, n === 2 ? 1 : n, { force: 1.5, couleur: VENT });
      return t + ms + 700;
    },
  },
  Occultiste: {
    texte: 'Un sceau s\'ouvre sous la cible, une brume sombre s\'y engouffre, puis éclate. Cuivre : un second sceau en sens inverse et une chaîne d\'ombre depuis l\'Occultiste. Or : l\'élan, un sceau d\'or et des rayons.',
    impact: (_s, n) => elan(n) + 760,
    jouer(s, n) {
      prendreElan(s, n);
      const t = elan(n), m = metal(n), couleur = n === 2 ? m.clair : OMBRE;
      geste(s, s.A, t, 900, [{ o: 0 }, { o: 0.4, s: 1.1, f: -0.05 }, { o: 0.8, s: 1.1 }, { o: 1 }]);
      eclat(s, t, s.a, 0.6, OMBRE, 800);
      son(s, t, (sec) => B.occulte(sec(760)));
      if (n >= 1) son(s, t + 300, (sec) => B.chaine(sec(600)));
      sceau(s, t + 80, s.b, 0.85, couleur, 1000, 1, true);
      if (n >= 1) { sceau(s, t + 160, s.b, 1.15, m.plat, 960, -1, true); trait(s, t + 300, point(s, s.a, 0.4), s.b, OMBRE, 0.05, 700, 0.12); }
      plus(s, t + 220, () => {
        for (let i = 0; i < 12; i++) {
          const a = rnd(0, Math.PI * 2), r = rnd(1, 1.5) * s.u;
          const el = poser(s, 'atq-fumee', s.b, 0.42 * s.u);
          el.style.setProperty('--c', '#2a1638');
          jouerPuisRetirer(s, el, [{ translate: `${(Math.cos(a) * r).toFixed(1)}px ${(Math.sin(a) * r).toFixed(1)}px`, scale: '1.3', opacity: 0 }, { opacity: 0.8, offset: 0.4 }, { translate: '0 0', scale: '.3', opacity: 0.6 }], 540 * rnd(0.85, 1), 'ease-in');
        }
      });
      eclat(s, t + 760, s.b, 0.8, '#1d0f27', 500);
      coup(s, t + 760, s.b, n, { couleur });
      return t + 1600;
    },
  },
  Vermine: {
    texte: 'Il file en zigzag jusqu\'à sa cible et la mord, en laissant du venin. Cuivre : un nuage de poison qui s\'attarde. Or : l\'élan, et un essaim de petites vermines se jette sur la cible.',
    impact: (_s, n) => elan(n) + 360,
    jouer(s, n) {
      prendreElan(s, n);
      const t = elan(n), m = metal(n);
      geste(s, s.A, t, 520, [{ o: 0 }, { o: 0.22, f: 0.15, p: 0.2 }, { o: 0.45, f: 0.3, p: -0.2 }, { o: 0.69, f: 0.5, s: 1.06 }, { o: 0.8, f: 0.42 }, { o: 1 }]);
      son(s, t, (sec) => B.pattes(sec(300)));
      son(s, t + 290, () => B.morsure());
      son(s, t + 380, (sec) => B.venin(n >= 1 ? sec(1200) : 0.5));
      if (n === 2) son(s, t + 120, (sec) => B.essaim(sec(560)));
      crocs(s, t + 300, s.b, n === 2 ? m.clair : '#ece4d4');
      etincelles(s, t + 380, s.b, 6, POISON, 0.5, 0.08);
      if (n >= 1) fumee(s, t + 380, s.b, 5, '#5d8a45', 0.35, 1400);
      if (n === 2) {
        for (let i = 0; i < 7; i++) {
          const p = rnd(-0.5, 0.5);
          plus(s, t + 120 + i * 45, () => {
            const el = poser(s, 'atq-vermine', s.a, 0.16 * s.u);
            const pts = [0, 0.25, 0.5, 0.75, 1].map((f, j) => point(s, { x: 0, y: 0 }, cases(s) * f, j % 2 ? p : -p));
            jouerPuisRetirer(s, el, pts.map((q, j) => ({ offset: j / 4, translate: `${q.x.toFixed(1)}px ${q.y.toFixed(1)}px`, opacity: j === 4 ? 0 : 1 })), 340, 'linear');
          });
        }
      }
      coup(s, t + 360, s.b, n, { couleur: POISON, eclats: 4 });
      return t + 1300;
    },
  },
  Canon: {
    texte: 'Le recul, la flamme et la fumée à la bouche, un boulet en cloche, puis l\'explosion. Cuivre : deux coups de suite. Or : l\'élan, un obus d\'or et une explosion plus large.',
    impact: (s, n) => elan(n) + vol(s, 160, 60),
    jouer(s, n) {
      prendreElan(s, n);
      const t = elan(n), m = metal(n), ms = vol(s, 160, 60), bouche = point(s, s.a, 0.5);
      const tir = (d: number, decal: number, classe: string) => {
        geste(s, s.A, t + d, 520, [{ o: 0 }, { o: 0.1, f: -0.28 }, { o: 1 }]);
        eclat(s, t + d, bouche, 0.42, FEU, 240);
        son(s, t + d, () => B.canon());
        son(s, t + d, (sec) => B.sifflement(sec(ms), 0.55, 0.8));
        son(s, t + d + ms, () => B.explosion(1 + 0.25 * n));
        fumee(s, t + d, bouche, 4, '#6c665e', 0.25, 900);
        projectile(s, t + d, bouche, point(s, s.b, 0, decal), '', { l: n === 2 ? 0.34 : 0.28, ms, arc: 0.2, haut: 0.5, tourne: false, ombre: true, classe });
        const ici = point(s, s.b, 0, decal);
        eclat(s, t + d + ms, ici, 0.75 + 0.15 * n, FEU, 420);
        fumee(s, t + d + ms, ici, 5, '#5a544d', 0.35, 1100);
        onde(s, t + d + ms, ici, 1.1 + 0.3 * n, n ? m.clair : '#f0c090', 520);
      };
      tir(0, 0, `boulet${n === 2 ? ' or' : ''}`);
      if (n === 1) tir(300, 0.25, 'boulet');
      if (n === 2) rayons(s, t + ms, s.b, 1.4, m.clair);
      coup(s, t + ms, s.b, n, { force: 1.6, couleur: FEU });
      return t + ms + (n === 1 ? 300 : 0) + 1100;
    },
  },
  'Bélier': {
    texte: 'Il recule pour prendre de l\'élan et enfonce sa cible : éclats de bois, la cible est repoussée. Cuivre : deux coups de bélier. Or : l\'élan, une onde d\'or et des rayons.',
    impact: (_s, n) => elan(n) + 560,
    jouer(s, n) {
      prendreElan(s, n);
      const t = elan(n), m = metal(n), coups = n === 1 ? 2 : 1;
      for (let i = 0; i < coups; i++) {
        const t0 = t + i * 620;
        geste(s, s.A, t0, 900, [{ o: 0 }, { o: 0.45, f: -0.4, e: 'ease-out' }, { o: 0.62, f: 0.45, s: 1.04, e: 'cubic-bezier(.6,0,1,.6)' }, { o: 0.72, f: 0.35 }, { o: 1 }]);
        son(s, t0, (sec) => B.grincement(sec(400)));
        son(s, t0 + 420, (sec) => B.passage(sec(150)));
        son(s, t0 + 560, () => B.bois());
        etincelles(s, t0 + 560, point(s, s.b, -0.35), 9, BRUN, 0.9, 0.1, { vers: angle(s), ouverture: 150 }, 'eclat');
        if (i) coup(s, t0 + 560, s.b, 0, { force: 1.5, couleur: '#e4dccd', secondaire: true });
      }
      if (n === 2) onde(s, t + 560, point(s, s.b, -0.3), 1.6, m.clair, 620);
      coup(s, t + 560, s.b, n, { force: 2.4, couleur: '#e4dccd' });
      return t + coups * 620 + 900;
    },
  },
  'Engin de siège': {
    texte: 'L\'engin bascule et lance un rocher très haut (il grossit en montant, son ombre file au sol), qui s\'écrase : onde, poussière, sol fendu. Cuivre : un rocher en feu. Or : l\'élan, et le rocher d\'or éclate en trois.',
    impact: (s, n) => elan(n) + 280 + vol(s, 420, 45),
    jouer(s, n) {
      prendreElan(s, n);
      const t = elan(n), m = metal(n), ms = vol(s, 420, 45), depart = point(s, s.a, 0.3);
      geste(s, s.A, t, 760, [{ o: 0 }, { o: 0.3, f: -0.1, r: -9 }, { o: 0.4, f: 0.06, r: 7 }, { o: 0.6, r: -3 }, { o: 1 }]);
      son(s, t, (sec) => B.grincement(sec(260)));
      son(s, t + 280, () => B.catapulte());
      son(s, t + 280, (sec) => B.sifflement(sec(ms), 0.45, 1.3));
      if (n === 1) son(s, t + 280, (sec) => B.flammes(sec(ms)));
      son(s, t + 280 + ms, () => B.sol(1.3));
      if (n === 2) son(s, t + 280 + ms + 360, () => B.explosion(0.5));
      projectile(s, t + 280, depart, s.b, '', { l: 0.42, ms, arc: 0.4, haut: 1.5, tourne: false, ombre: true, classe: `rocher${n === 1 ? ' feu' : n === 2 ? ' or' : ''}`, trainee: n === 1 ? FEU : n === 2 ? m.clair : undefined });
      const ti = t + 280 + ms;
      onde(s, ti, s.b, 1.8, n ? m.clair : '#d9d0c0', 700, 0.1);
      fumee(s, ti, s.b, 7, '#7b7266', 0.4, 1300);
      etincelles(s, ti, s.b, 10, BRUN, 1.1, 0.11, undefined, 'eclat');
      fissures(s, ti, s.b, 1);
      if (n === 1) eclat(s, ti, s.b, 0.9, FEU, 500);
      if (n === 2) {
        for (const [f, p] of [[0.9, 0.7], [0.9, -0.7], [-0.9, 0]] as const) {
          const ici = point(s, s.b, f, p);
          projectile(s, ti + 40, s.b, ici, '', { l: 0.22, ms: 320, arc: 0.3, haut: 0.6, tourne: false, classe: 'rocher or' });
          eclat(s, ti + 360, ici, 0.4, m.clair, 360);
          onde(s, ti + 360, ici, 0.7, m.clair, 420);
        }
        rayons(s, ti, s.b, 1.5, m.clair);
      }
      coup(s, ti, s.b, n === 2 ? 1 : n, { force: 2.2, couleur: '#e4dccd' });
      return ti + 1400;
    },
  },
  Tour: {
    texte: 'La tour se charge de lumière et frappe d\'un éclair qui crépite. Cuivre : deux éclairs qui se croisent. Or : l\'élan, un éclair d\'or et des rayons.',
    impact: (_s, n) => elan(n) + 420,
    jouer(s, n) {
      prendreElan(s, n);
      const t = elan(n), m = metal(n), couleur = n === 2 ? m.clair : FOUDRE, haut = point(s, s.a, 0.2);
      geste(s, s.A, t, 700, [{ o: 0 }, { o: 0.5, s: 1.08 }, { o: 0.62, s: 0.98 }, { o: 1 }]);
      eclat(s, t, s.a, 0.65, couleur, 520);
      etincelles(s, t + 120, s.a, 6, couleur, 0.5, 0.06);
      son(s, t, (sec) => B.chargeFoudre(sec(400)));
      son(s, t + 400, () => B.foudre());
      if (n >= 1) son(s, t + 460, () => B.foudre(0.3));
      trait(s, t + 400, haut, s.b, couleur, n === 2 ? 0.06 : 0.04, 460, 0.2);
      if (n >= 1) trait(s, t + 460, haut, s.b, m.clair, 0.03, 420, 0.28);
      coup(s, t + 420, s.b, n, { couleur });
      return t + 1300;
    },
  },
};

/** Durée d'un vol : une part fixe, puis tant par case. */
function vol(s: Scene, fixe: number, parCase: number): number { return Math.round(fixe + parCase * cases(s)); }
/** Durée d'un passage de l'Éclaireur. */
function passe(s: Scene): number { return Math.round(380 + 30 * cases(s)); }

export const ARCHETYPES_ATTAQUE = Object.keys(GESTES);

// ---------------------------------------------------------------- les cartes de l'arène

/** Une carte par archétype et par rareté, quand elle existe (sinon une autre du même archétype, au métal demandé). */
export const CARTES: Record<string, [string, string, string]> = {
  Guerrier: ['universelles-mercenaire', 'hera-revenant', 'hera-zajaex-us'],
  Chevalier: ['universelles-chevalier', 'khim-tay-chevalier-des-ombres', 'filitus-paladin-de-l-aube'],
  Colosse: ['universelles-colosse', 'khim-tay-colosse-de-l-oracle', 'renanda-rotas-qhat'],
  'Archée': ['universelles-archer', 'renanda-saboteuse', 'khim-tay-sarar'],
  "Tireur d'élite": ['universelles-tireur-d-elite', 'filitus-soeur-des-feuilles', 'khim-tay-vigie-de-l-empire'],
  Mage: ['universelles-mage', 'hera-flagellant', 'khim-tay-lila-l-enfant-perdue'],
  Assassin: ['universelles-assassin', 'universelles-assassin-royal', 'khim-tay-zarenror-rith'],
  Eclaireur: ['universelles-eclaireur', 'hera-porteur-d-hepo', 'khim-tay-calamite'],
  Moine: ['universelles-moine-2', 'renanda-navigatrice-des-brumes', 'hera-traqueur-de-la-meute'],
  Occultiste: ['filitus-l-ensorceleuse', 'khim-tay-tisseuse-de-toile', 'khim-tay-saa-vie'],
  Vermine: ['khim-tay-araignee-du-val-hemu', 'khim-tay-mere-pondeuse', 'khim-tay-tiseuse-de-toile'],
  Canon: ['universelles-canon', 'renanda-belier-a-vapeur', 'renanda-tourelle'],
  'Bélier': ['universelles-belier-de-siege', 'universelles-belier-de-siege', 'universelles-belier-de-siege'],
  'Engin de siège': ['filitus-trebuchet', 'universelles-catapulte', 'universelles-catapulte'],
  Tour: ['khim-tay-tour', 'hera-tour', 'renanda-tour-a-vapeur'],
};

/**
 * Place de l'attaquant et de sa cible dans l'arène, en rangées comptées depuis le bas (1 = votre première) et en
 * colonnes (1 à 8) : au contact pour les pions de mêlée, à leur portée pour les autres.
 */
export const PLACES: Record<string, [[number, number], [number, number]]> = {
  Guerrier: [[4, 4], [5, 4]], Chevalier: [[4, 4], [5, 4]], Colosse: [[4, 4], [5, 4]], Moine: [[4, 4], [5, 4]],
  Eclaireur: [[3, 4], [4, 4]], Vermine: [[4, 4], [5, 4]], 'Bélier': [[4, 4], [5, 4]],
  Assassin: [[3, 4], [5, 5]], 'Archée': [[2, 4], [5, 4]], "Tireur d'élite": [[1, 4], [6, 4]], Mage: [[2, 2], [5, 5]],
  Occultiste: [[3, 4], [6, 4]], Canon: [[2, 4], [6, 4]], 'Engin de siège': [[1, 4], [8, 4]], Tour: [[2, 3], [6, 7]],
};

/** L'archétype et la rareté du pion d'un élément du plateau (data-modele), pour les attaques de la partie. */
export function lirePion(el: HTMLElement): { archetype: string; niveau: Niveau } | null {
  const id = el.dataset.modele;
  if (!id) return null;
  const m = MODELES.get(id), j = m ? null : JETONS.get(id);
  const archetype = m ? (m.empereur ? null : archetypeDe(m.types, m)) : j ? archetypeDe(j.types, j) : null;
  if (!archetype || !GESTES[archetype]) return null;
  const r = RARETES.indexOf((m?.rarete ?? 'Commun') as (typeof RARETES)[number]);
  return { archetype, niveau: (r < 0 ? 0 : r) as Niveau };
}

/** Un calque des effets dans une table (créé au besoin) : `atq-calque` au-dessus des pions, `atq-sol` dessous. */
export function calqueDe(table: HTMLElement, classe: 'atq-calque' | 'atq-sol' = 'atq-calque'): HTMLElement {
  let c = table.querySelector<HTMLElement>(`:scope > .${classe}`);
  if (!c) {
    c = document.createElement('div');
    c.className = classe;
    c.setAttribute('data-hors-rendu', '');
    c.setAttribute('aria-hidden', 'true');
    table.append(c);
  }
  return c;
}

/** Centre d'un élément dans la table (pixels de la table, sans sa transformation). */
export function centreDans(el: HTMLElement): P | null {
  let x = 0, y = 0, e: HTMLElement | null = el;
  while (e && !e.classList.contains('table')) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent as HTMLElement | null; }
  return e ? { x: x + el.offsetWidth / 2, y: y + el.offsetHeight / 2 } : null;
}

/**
 * Une scène d'attaque dans la table de A, ou null. La cible est un élément de la même table, ou seulement sa place
 * (centre dans la table) quand elle a été éliminée.
 */
export function scene(A: HTMLElement, cible: HTMLElement | { el: HTMLElement | null; centre: P | null }, o: { k: number; demo: boolean; degats: string }): Scene | null {
  const table = A.closest<HTMLElement>('.table');
  const el = cible instanceof HTMLElement ? cible : cible.el;
  const C = el && el.closest('.table') === table ? el : null;
  const a = centreDans(A), b = C ? centreDans(C) : cible instanceof HTMLElement ? null : cible.centre;
  if (!table || !a || !b) return null;
  const caseEl = table.querySelector<HTMLElement>('.plateau > .case');
  const u = caseEl?.offsetWidth || A.offsetWidth / 0.92;
  return { calque: calqueDe(table), sol: calqueDe(table, 'atq-sol'), A, C, a, b, u, ...o };
}
