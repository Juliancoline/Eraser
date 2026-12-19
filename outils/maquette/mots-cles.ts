// Animations des mots-clés, à l'essai dans la maquette (19/12/2026, demande de Julian : « on travaillera les animations
// de mot-clé et celles des attaques avant de les intégrer en jeu plus tard »).
//
// Une même grammaire pour les quatorze : au moment où le mot-clé agit, son sceau (médaillon d'encre au filet d'or, son
// icône en parchemin, son nom dessous) se pose au-dessus du pion, puis l'effet propre au mot-clé se joue sur le plateau.
// Rien ici ne touche à la partie : ce ne sont que des calques posés par-dessus l'écran, et des mouvements passagers des
// jetons de la page (que la scène 3D suit d'elle-même). Chaque animation rend sa durée, pour les enchaîner.
// Le module ne dépend que de la page du jeu : il pourra passer tel quel dans src/interface quand Julian l'aura validé.

import { iconeMotCle } from '../../src/interface/dessin.ts';
import type { MotCle } from '../../src/moteur/types.ts';

/** Ce que le panneau a trouvé sur le plateau pour jouer un mot-clé en situation. */
export interface Situation {
  /** Le pion qui porte le mot-clé. */
  source: HTMLElement;
  /** Un pion adverse : la cible de son attaque, ou celui qui l'attaque. */
  cible: HTMLElement | null;
  /** Une case libre où aller (Rapide, Hâte), et une case libre derrière un pion (Vol). */
  libre: HTMLElement | null;
  saut: { case: HTMLElement; survole: HTMLElement | null } | null;
  /** Les pions sur les 4 cases en croix autour de la source (Magnétique) et de la cible (Explosif). */
  voisinsSource: HTMLElement[];
  casesAutourSource: HTMLElement[];
  casesAutourCible: HTMLElement[];
  /** Les pions entre la source et la cible (Rayon X). */
  traverses: HTMLElement[];
  /** La pile du deck du joueur (Voyance) et l'Empereur adverse le plus proche (Enragé). */
  pile: HTMLElement | null;
  empereur: HTMLElement | null;
}

let vitesse = 1;
/** Multiplicateur de vitesse : 0,5 pour voir au ralenti, 2 pour le rythme d'une partie rapide. */
export function regler(v: number): void { vitesse = v; }
const ms = (n: number) => n / vitesse;

// ---------------------------------------------------------------- outils

type Point = { x: number; y: number };
const rect = (el: Element) => el.getBoundingClientRect();
const centre = (r: DOMRect): Point => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
const taille = (r: DOMRect) => Math.min(r.width, r.height);
const apres = (t: number, f: () => void) => setTimeout(f, t);

/** Élément temporaire posé par-dessus l'écran (classe `anim` du jeu : fixe, sans clic), retiré après sa durée. */
function calque(classe: string, html = '', duree = 1200): HTMLElement {
  const el = document.createElement('div');
  el.className = `anim mc ${classe}`;
  el.innerHTML = html;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), duree + 60);
  return el;
}

/** Calque centré sur un point, carré de côté `cote`. */
function rond(classe: string, p: Point, cote: number, duree: number, html = ''): HTMLElement {
  const el = calque(classe, html, duree);
  Object.assign(el.style, { left: `${p.x}px`, top: `${p.y}px`, width: `${cote}px`, height: `${cote}px` });
  return el;
}

/** Un écart à l'écran, ramené aux pixels du jeton (en 3D, la table est vue en perspective). */
function versLocal(el: HTMLElement, dx: number, dy: number): { dx: number; dy: number } {
  const r = rect(el);
  return { dx: r.width ? (dx * el.offsetWidth) / r.width : dx, dy: r.height ? (dy * el.offsetHeight) / r.height : dy };
}

/** Le sceau du mot-clé au-dessus du pion : il tombe, se pose, puis s'élève et s'efface. */
export function sceau(k: MotCle, r: DOMRect, duree = 1300): void {
  const c = centre(r);
  const cote = Math.max(58, Math.min(96, r.width * 0.8));
  const el = calque(`mc-sceau mc-${classeDe(k)}`, `<span class="mc-disque">${iconeMotCle(k, 'ebene')}</span><span class="mc-nom">${k}</span>`, ms(duree));
  Object.assign(el.style, { left: `${c.x}px`, top: `${r.top - cote * 0.15}px`, width: `${cote}px` });
  el.animate([
    { translate: '-50% -40%', scale: 1.8, opacity: 0, rotate: '-14deg' },
    { translate: '-50% -100%', scale: 0.92, opacity: 1, rotate: '0deg', offset: 0.1 },
    { translate: '-50% -100%', scale: 1, opacity: 1, offset: 0.24 },
    { translate: '-50% -100%', scale: 1, opacity: 1, offset: 0.75 },
    { translate: '-50% -150%', scale: 0.9, opacity: 0 },
  ], { duration: ms(duree), easing: 'cubic-bezier(.2,.8,.3,1)' });
}

const classeDe = (k: MotCle) => k.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '-');

/** Texte qui s'élève au-dessus d'un pion : « −3 », « Esquivé », « Ancré »… */
function flottant(r: DOMRect, texte: string, genre: string, retard = 0): void {
  apres(retard, () => {
    const el = calque(`flottant ${genre}`, texte, ms(1300));
    const c = centre(r);
    Object.assign(el.style, { left: `${c.x}px`, top: `${r.top + r.height * 0.3}px` });
    el.animate([
      { opacity: 0, translate: '-50% 0', scale: 0.6 },
      { opacity: 1, translate: '-50% -60%', scale: 1.15, offset: 0.2 },
      { opacity: 1, translate: '-50% -120%', scale: 1, offset: 0.7 },
      { opacity: 0, translate: '-50% -170%', scale: 1 },
    ], { duration: ms(1250), easing: 'ease-out' });
  });
}

/** Éclat au point d'impact. */
function impact(r: DOMRect, genre: string, echelle = 1): void {
  const el = rond(`mc-impact ${genre}`, centre(r), taille(r) * 0.95 * echelle, ms(520));
  el.animate([{ scale: 0.3, opacity: 1 }, { scale: 1.35, opacity: 0 }], { duration: ms(500), easing: 'ease-out' });
}

/** Anneau qui s'élargit autour d'un point. */
function onde(p: Point, cote: number, genre: string, duree = 700, jusqua = 1.8): void {
  const el = rond(`mc-onde ${genre}`, p, cote, ms(duree));
  el.animate([{ scale: 0.5, opacity: 1 }, { scale: jusqua, opacity: 0 }], { duration: ms(duree), easing: 'ease-out' });
}

/** Le pion tremble (et prend une teinte, s'il y en a une). */
function secouer(el: HTMLElement, filtre = 'brightness(1.6) sepia(1) saturate(6) hue-rotate(-35deg)', force = 4): void {
  el.animate([
    { translate: '0 0', filter: 'none' },
    { translate: `${-force}px 1px`, filter: filtre, offset: 0.15 },
    { translate: `${force}px -1px`, offset: 0.35 },
    { translate: `${-force * 0.7}px 0`, offset: 0.55 },
    { translate: `${force * 0.5}px 0`, offset: 0.75 },
    { translate: '0 0', filter: 'none' },
  ], { duration: ms(420), easing: 'ease-out' });
}

/** Coup reçu : éclat, secousse, dégâts. */
function touche(el: HTMLElement, degats: string, genre = 'degats'): void {
  const r = rect(el);
  impact(r, genre);
  secouer(el);
  flottant(r, degats, genre);
}

/** Élan d'un pion vers un autre (corps à corps) ; rend le moment du contact. */
function elan(el: HTMLElement, vers: HTMLElement, part = 0.4, duree = 300): number {
  const a = centre(rect(el)), b = centre(rect(vers));
  const l = versLocal(el, (b.x - a.x) * part, (b.y - a.y) * part);
  el.animate([{ translate: '0 0' }, { translate: `${l.dx}px ${l.dy}px`, offset: 0.45 }, { translate: '0 0' }], { duration: ms(duree), easing: 'ease-in-out' });
  return ms(duree * 0.45);
}

/** Projectile d'un point à un autre ; rend sa durée. */
function projectile(a: Point, b: Point, genre: string, cote = 16): number {
  const duree = ms(Math.min(460, 180 + Math.hypot(b.x - a.x, b.y - a.y) * 0.45));
  const el = rond(`mc-projectile ${genre}`, a, cote, duree);
  el.animate([{ translate: '-50% -50%', scale: 0.5, opacity: 0.6 }, { translate: `calc(-50% + ${b.x - a.x}px) calc(-50% + ${b.y - a.y}px)`, scale: 1.1, opacity: 1 }],
    { duration: duree, easing: 'cubic-bezier(0.4, 0, 0.8, 0.6)' });
  return duree;
}

/** Attaque ordinaire d'un pion sur un autre : élan au contact, projectile à distance ; rend le moment du coup. */
function attaquer(de: HTMLElement, vers: HTMLElement, genre = 'attaque'): number {
  const ra = rect(de), rb = rect(vers);
  const a = centre(ra), b = centre(rb);
  if (Math.hypot(b.x - a.x, b.y - a.y) < Math.max(ra.width, ra.height) * 1.6) return elan(de, vers);
  de.animate([{ scale: 1 }, { scale: 1.1, offset: 0.3 }, { scale: 1 }], { duration: ms(240) });
  return projectile(a, b, genre);
}

/** Trait de lumière d'un point à un autre, qui se déroule puis s'éteint (rayon, éclair, ligne de force). */
function trait(a: Point, b: Point, genre: string, epaisseur: number, duree: number, deroule = 0.25): HTMLElement {
  const l = Math.hypot(b.x - a.x, b.y - a.y);
  const el = calque(`mc-trait ${genre}`, '', ms(duree));
  Object.assign(el.style, { left: `${a.x}px`, top: `${a.y}px`, width: `${l}px`, height: `${epaisseur}px`, rotate: `${Math.atan2(b.y - a.y, b.x - a.x)}rad` });
  el.animate([
    { scale: '0 1', opacity: 1 },
    { scale: '1 1', opacity: 1, offset: deroule },
    { scale: '1 1', opacity: 1, offset: 0.7 },
    { scale: '1 0.2', opacity: 0 },
  ], { duration: ms(duree), easing: 'ease-out' });
  return el;
}

/** Éclats qui partent d'un point dans toutes les directions. */
function eclats(p: Point, n: number, genre: string, portee: number, duree = 650, cote = 7): void {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
    const d = portee * (0.6 + Math.random() * 0.5);
    const el = rond(`mc-eclat ${genre}`, p, cote * (0.7 + Math.random() * 0.6), ms(duree));
    el.animate([
      { translate: '-50% -50%', opacity: 1, rotate: '0deg' },
      { translate: `calc(-50% + ${Math.cos(a) * d}px) calc(-50% + ${Math.sin(a) * d + portee * 0.25}px)`, opacity: 0, rotate: `${(Math.random() - 0.5) * 540}deg` },
    ], { duration: ms(duree * (0.8 + Math.random() * 0.4)), easing: 'cubic-bezier(.15,.7,.4,1)' });
  }
}

/** Traînée de lignes de vitesse derrière un mouvement de a vers b. */
function trainee(a: Point, b: Point, genre: string, n = 5, ecart = 14, duree = 500): void {
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const nx = -Math.sin(ang), ny = Math.cos(ang);
  for (let i = 0; i < n; i++) {
    const o = (i - (n - 1) / 2) * ecart;
    apres(ms(i * 25), () => trait({ x: a.x + nx * o, y: a.y + ny * o }, { x: b.x + nx * o * 0.4, y: b.y + ny * o * 0.4 }, genre, 2.5, duree, 0.35));
  }
}

/** Le pion se rend sur une autre case et revient à sa place (démonstration : la partie ne change pas). */
function allerRetour(el: HTMLElement, vers: HTMLElement, aller: number, tenue: number, keyframesAller?: (l: { dx: number; dy: number }) => Keyframe[]): number {
  const a = centre(rect(el)), b = centre(rect(vers));
  const l = versLocal(el, b.x - a.x, b.y - a.y);
  const total = aller + tenue + 520;
  const frames = keyframesAller?.(l) ?? [{ translate: '0 0' }, { translate: `${l.dx}px ${l.dy}px` }];
  const fin = aller / total, garde = (aller + tenue) / total;
  el.animate([
    ...frames.map((f, i) => ({ ...f, offset: (i / (frames.length - 1)) * fin })),
    { translate: `${l.dx}px ${l.dy}px`, opacity: 1, offset: garde },
    { translate: `${l.dx}px ${l.dy}px`, opacity: 0, offset: garde + (1 - garde) * 0.45 },
    { translate: '0 0', opacity: 0, offset: garde + (1 - garde) * 0.5 },
    { translate: '0 0', opacity: 1 },
  ], { duration: total, easing: 'linear' });
  return total;
}

// ---------------------------------------------------------------- les quatorze

/**
 * Joue le mot-clé en situation et rend la durée de l'animation. Le moment où il agit est celui de la règle : au
 * déplacement (Rapide, Vol, Hâte), au coup reçu (Riposte, Bouclier, Blindé), au coup donné (Explosif, Double attaque,
 * Rayon X), devant un effet adverse (Camouflage, Ancré), à la pioche (Voyance), à son arrivée (Enragé), en continu
 * (Magnétique, montré quand un pion adverse voudrait bouger).
 */
export function jouer(k: MotCle, s: Situation): number {
  const src = s.source;
  const rs = rect(src);
  switch (k) {
    case 'Rapide': {
      // Une course éclair, sans consommer de déplacement : lignes d'or derrière, une pastille « gratuit ».
      const vers = s.libre;
      sceau(k, rs);
      if (!vers) return ms(1300);
      const a = centre(rs), b = centre(rect(vers));
      const aller = ms(200);
      apres(ms(380), () => {
        trainee(a, b, 'rapide', 5, taille(rs) * 0.16, 520);
        allerRetour(src, vers, aller, ms(900), (l) => [{ translate: '0 0', scale: 1 }, { translate: `${l.dx * 0.9}px ${l.dy * 0.9}px`, scale: 0.94 }, { translate: `${l.dx}px ${l.dy}px`, scale: 1 }]);
        apres(aller, () => { onde(b, taille(rs), 'rapide', 500, 1.5); flottant(rect(vers), 'Déplacement gratuit', 'mc-or'); });
      });
      return ms(380) + aller + ms(1500);
    }
    case 'Riposte': {
      // L'adversaire frappe ; le pion encaisse, puis renvoie le coup d'un croissant de lame rouge.
      const att = s.cible;
      if (!att) { sceau(k, rs); return ms(1300); }
      const coup = attaquer(att, src);
      apres(coup, () => touche(src, '−2'));
      const t = coup + ms(260);
      apres(t, () => {
        sceau(k, rect(src), 1100);
        const a = centre(rect(src)), b = centre(rect(att));
        const duree = ms(380);
        const lame = rond('mc-croissant', a, taille(rs) * 0.9, duree, '<svg viewBox="0 0 100 100"><path d="M10 50 A40 40 0 0 1 90 50 A46 34 0 0 0 10 50Z"/></svg>');
        const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI + 90;
        lame.animate([
          { translate: '-50% -50%', rotate: `${ang - 50}deg`, scale: 0.6, opacity: 0.4 },
          { translate: `calc(-50% + ${b.x - a.x}px) calc(-50% + ${b.y - a.y}px)`, rotate: `${ang + 20}deg`, scale: 1.1, opacity: 1 },
        ], { duration: duree, easing: 'cubic-bezier(.3,0,.7,1)' });
        apres(duree, () => { touche(att, '−3', 'riposte'); trait(a, b, 'riposte', 3, 420, 0.1); });
      });
      return t + ms(1700);
    }
    case 'Bouclier': {
      // Une bulle d'argent se lève ; le coup s'y écrase, elle s'illumine puis vole en éclats. Le pion n'a rien.
      const att = s.cible;
      const c = centre(rs);
      const bulle = rond('mc-bulle', c, taille(rs) * 1.35, ms(2200));
      bulle.animate([{ scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, offset: 0.12 }, { scale: 1, opacity: 1, offset: 0.62 }, { scale: 1.25, opacity: 0, offset: 0.7 }, { scale: 1.25, opacity: 0 }],
        { duration: ms(2200), easing: 'ease-out' });
      sceau(k, rs);
      const coup = att ? ms(500) + attaquer(att, src) : ms(900);
      apres(coup, () => {
        bulle.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(2.4)' }, { filter: 'brightness(1)' }], { duration: ms(260) });
        onde(c, taille(rs) * 1.35, 'bouclier', 420, 1.25);
        src.animate([{ filter: 'brightness(1.6) drop-shadow(0 0 .5rem #f2f4f5)' }, { filter: 'none' }], { duration: ms(420) });
      });
      apres(ms(2200) * 0.62, () => { eclats(c, 14, 'bouclier', taille(rs) * 1.1, 700, 9); flottant(rect(src), 'Annulé', 'bouclier'); });
      return ms(2400);
    }
    case 'Camouflage': {
      // Un sort adverse le vise : le pion se fond dans une brume, le trait passe à travers et se perd.
      const c = centre(rs);
      sceau(k, rs);
      const de = s.cible ? centre(rect(s.cible)) : { x: c.x, y: c.y - taille(rs) * 3 };
      const t = ms(450);
      apres(t, () => {
        src.animate([
          { opacity: 1, filter: 'none' },
          { opacity: 0.18, filter: 'blur(1.5px) saturate(.3)', offset: 0.25 },
          { opacity: 0.18, filter: 'blur(1.5px) saturate(.3)', offset: 0.75 },
          { opacity: 1, filter: 'none' },
        ], { duration: ms(1500), easing: 'ease-in-out' });
        for (let i = 0; i < 3; i++) apres(ms(i * 140), () => onde({ x: c.x + (i - 1) * taille(rs) * 0.2, y: c.y }, taille(rs) * 0.9, 'brume', 1100, 1.5));
        // Le trait traverse sa case sans s'arrêter et se dissout plus loin.
        const loin = { x: c.x + (c.x - de.x) * 0.6, y: c.y + (c.y - de.y) * 0.6 };
        apres(ms(300), () => {
          const d = projectile(de, loin, 'sort', 14);
          apres(d * 0.6, () => flottant(rect(src), 'Hors d\'atteinte', 'mc-brume'));
        });
      });
      return t + ms(1700);
    }
    case 'Vol': {
      // Le pion s'envole par-dessus un autre : il grandit (plus haut), son ombre reste au sol, des volutes le suivent.
      // Sans pion à survoler, il s'envole quand même vers une case libre.
      const saut = s.saut ?? (s.libre ? { case: s.libre, survole: null } : null);
      sceau(k, rs);
      if (!saut) return ms(1300);
      const a = centre(rs), b = centre(rect(saut.case));
      const aller = ms(620);
      apres(ms(380), () => {
        // L'ombre glisse au sol, sous le pion.
        const ombre = rond('mc-ombre', a, taille(rs) * 0.9, aller + ms(300));
        ombre.animate([{ translate: '-50% -50%', scale: 1, opacity: 0.7 }, { translate: `calc(-50% + ${(b.x - a.x) / 2}px) calc(-50% + ${(b.y - a.y) / 2}px)`, scale: 0.75, opacity: 0.4 }, { translate: `calc(-50% + ${b.x - a.x}px) calc(-50% + ${b.y - a.y}px)`, scale: 1, opacity: 0 }],
          { duration: aller + ms(100), easing: 'ease-in-out' });
        allerRetour(src, saut.case, aller, ms(800), (l) => [
          { translate: '0 0', scale: 1 },
          { translate: `${l.dx * 0.15}px ${l.dy * 0.15 - 6}px`, scale: 1.22 },
          { translate: `${l.dx * 0.5}px ${l.dy * 0.5 - 14}px`, scale: 1.32 },
          { translate: `${l.dx * 0.85}px ${l.dy * 0.85 - 6}px`, scale: 1.22 },
          { translate: `${l.dx}px ${l.dy}px`, scale: 1 },
        ]);
        for (let i = 0; i < 4; i++) apres(aller * (0.15 + i * 0.2), () => {
          const f = 0.15 + i * 0.2;
          volute({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f - taille(rs) * 0.3 }, taille(rs));
        });
        // Le pion survolé s'assombrit un instant sous son passage.
        apres(aller * 0.35, () => saut.survole?.animate([{ filter: 'none' }, { filter: 'brightness(.55)' }, { filter: 'none' }], { duration: aller * 0.6 }));
        apres(aller, () => onde(b, taille(rs), 'vol', 520, 1.4));
      });
      return ms(380) + aller + ms(1400);
    }
    case 'Explosif': {
      // L'attaque éclate sur la cible ; une onde de feu court sur les 4 cases en croix et touche ce qui s'y trouve.
      const cible = s.cible;
      sceau(k, rs, 1100);
      if (!cible) return ms(1300);
      const coup = ms(350) + attaquer(src, cible, 'feu');
      apres(coup, () => {
        const rc = rect(cible), c = centre(rc);
        touche(cible, '−3');
        rond('mc-boule', c, taille(rc) * 1.7, ms(700)).animate([{ scale: 0.2, opacity: 1 }, { scale: 1.1, opacity: 0.9, offset: 0.3 }, { scale: 1.4, opacity: 0 }], { duration: ms(700), easing: 'ease-out' });
        eclats(c, 12, 'feu', taille(rc) * 1.2, 650, 8);
        for (const cas of s.casesAutourCible) {
          const d = centre(rect(cas));
          apres(ms(140), () => {
            trait(c, d, 'feu', taille(rc) * 0.22, 380, 0.5);
            apres(ms(160), () => {
              rond('mc-boule petite', d, taille(rect(cas)) * 1.1, ms(600)).animate([{ scale: 0.2, opacity: 1 }, { scale: 1.2, opacity: 0 }], { duration: ms(600), easing: 'ease-out' });
              const pion = pionSurCase(cas);
              if (pion) touche(pion, '−3');
            });
          });
        }
      });
      return coup + ms(1500);
    }
    case 'Double attaque': {
      // Deux coups coup sur coup ; le second porte un « ×2 ».
      const cible = s.cible;
      sceau(k, rs, 1400);
      if (!cible) return ms(1400);
      const t1 = ms(350) + attaquer(src, cible);
      apres(t1, () => { touche(cible, '−2'); lames(centre(rect(cible)), taille(rect(cible)), -1); });
      // Le second élan part dès que le premier est revenu.
      const depart2 = t1 + ms(260);
      apres(depart2, () => {
        const t = attaquer(src, cible);
        apres(t, () => { touche(cible, '−2'); lames(centre(rect(cible)), taille(rect(cible)), 1); flottant(rect(cible), '×2', 'mc-or', ms(120)); });
      });
      return depart2 + ms(1700);
    }
    case 'Voyance': {
      // Un œil s'ouvre au-dessus du pion, un rayon violet file jusqu'à son deck, qui s'éclaire : 2 cartes à choisir.
      sceau(k, rs, 1100);
      const c = centre(rs);
      const oeil = rond('mc-oeil', { x: c.x, y: rs.top - taille(rs) * 0.25 }, taille(rs) * 1.2, ms(1900),
        '<svg viewBox="0 0 100 60"><path class="paupiere" d="M4 30 C26 4 74 4 96 30 C74 56 26 56 4 30Z"/><circle class="iris" cx="50" cy="30" r="15"/><circle class="pupille" cx="50" cy="30" r="6"/></svg>');
      oeil.animate([{ scale: '1 0', opacity: 0 }, { scale: '1 1', opacity: 1, offset: 0.25 }, { scale: '1 1', opacity: 1, offset: 0.7 }, { scale: '1 0', opacity: 0 }],
        { duration: ms(1900), easing: 'ease-in-out', delay: 0 });
      const pile = s.pile;
      if (pile) apres(ms(700), () => {
        const rp = rect(pile), p = centre(rp);
        trait({ x: c.x, y: rs.top - taille(rs) * 0.25 }, p, 'voyance', 4, 900, 0.3);
        apres(ms(300), () => {
          onde(p, taille(rp) * 1.1, 'voyance', 800, 1.6);
          pile.animate([{ filter: 'none' }, { filter: 'brightness(1.7) drop-shadow(0 0 .8rem #b9a9b4)' }, { filter: 'none' }], { duration: ms(900) });
          for (const i of [-1, 1]) {
            const dos = rond('mc-dos', p, taille(rp) * 0.7, ms(1100));
            dos.animate([{ translate: '-50% -50%', rotate: '0deg', opacity: 0 }, { translate: `calc(-50% + ${i * taille(rp) * 0.5}px) calc(-50% - ${taille(rp) * 0.6}px)`, rotate: `${i * 12}deg`, opacity: 1, offset: 0.4 }, { translate: `calc(-50% + ${i * taille(rp) * 0.5}px) calc(-50% - ${taille(rp) * 0.7}px)`, rotate: `${i * 12}deg`, opacity: 0 }],
              { duration: ms(1100), easing: 'ease-out' });
          }
          flottant(rp, 'Choisissez parmi 2 cartes', 'mc-voyance', ms(200));
        });
      });
      return ms(2300);
    }
    case 'Rayon X': {
      // Un rayon traverse les pions interposés (ils deviennent transparents un instant) et frappe la cible.
      const cible = s.cible;
      sceau(k, rs, 1100);
      if (!cible) return ms(1300);
      const a = centre(rs), b = centre(rect(cible));
      apres(ms(450), () => {
        src.animate([{ scale: 1 }, { scale: 1.08, offset: 0.3 }, { scale: 1 }], { duration: ms(300) });
        trait(a, b, 'rayon-x', taille(rs) * 0.2, 800, 0.22);
        trait(a, b, 'rayon-x coeur', taille(rs) * 0.06, 800, 0.22);
        for (const p of s.traverses) {
          apres(ms(120), () => {
            p.animate([{ opacity: 1, filter: 'none' }, { opacity: 0.35, filter: 'grayscale(1) brightness(1.8)', offset: 0.3 }, { opacity: 0.35, offset: 0.7 }, { opacity: 1, filter: 'none' }], { duration: ms(700) });
            onde(centre(rect(p)), taille(rect(p)) * 0.8, 'rayon-x', 500, 1.3);
          });
        }
        apres(ms(200), () => touche(cible, '−2'));
      });
      return ms(450) + ms(1400);
    }
    case 'Ancré': {
      // Une poussée adverse s'abat sur le pion : l'ancre tombe, le sol se fend autour de lui, il ne bouge pas.
      const c = centre(rs);
      const de = s.cible ? centre(rect(s.cible)) : { x: c.x, y: c.y - taille(rs) * 2 };
      const t = projectile(de, c, 'poussee', 22);
      apres(t, () => {
        const ang = Math.atan2(c.y - de.y, c.x - de.x);
        const l = versLocal(src, Math.cos(ang) * 6, Math.sin(ang) * 6);
        src.animate([{ translate: '0 0' }, { translate: `${l.dx}px ${l.dy}px`, offset: 0.2 }, { translate: '0 0' }], { duration: ms(260), easing: 'ease-out' });
        const ancre = rond('mc-ancre', { x: c.x, y: c.y }, taille(rs) * 0.7, ms(1300), iconeMotCle('Ancré', 'ebene'));
        ancre.animate([{ translate: '-50% -260%', opacity: 0, scale: 0.8 }, { translate: '-50% -50%', opacity: 1, scale: 1, offset: 0.25 }, { translate: '-50% -50%', opacity: 1, offset: 0.7 }, { translate: '-50% -50%', opacity: 0 }],
          { duration: ms(1300), easing: 'cubic-bezier(.5,0,.9,.6)' });
        apres(ms(320), () => {
          onde(c, taille(rs) * 1.1, 'ancre', 700, 1.6);
          rond('mc-fissure', c, taille(rs) * 1.5, ms(1100), '<svg viewBox="0 0 100 100"><path d="M50 50 L30 34 L18 36 M50 50 L66 28 L70 14 M50 50 L76 58 L90 54 M50 50 L44 74 L50 88 M50 50 L22 60 L10 70"/></svg>')
            .animate([{ opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, offset: 0.2 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: ms(1100) });
          sceau(k, rs, 1100);
          flottant(rs, 'Ne bouge pas', 'mc-or', ms(250));
        });
      });
      return t + ms(1500);
    }
    case 'Blindé': {
      // Le coup sonne sur le métal : plaque d'acier, gerbe d'étincelles, et un dégât de moins.
      const att = s.cible;
      if (!att) { sceau(k, rs); return ms(1300); }
      const coup = attaquer(att, src);
      apres(coup, () => {
        const c = centre(rs);
        rond('mc-plaque', c, taille(rs) * 1.05, ms(500)).animate([{ opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, offset: 0.15 }, { opacity: 0, scale: 1.05 }], { duration: ms(500) });
        eclats(c, 10, 'etincelle', taille(rs) * 0.9, 450, 4);
        secouer(src, 'brightness(1.5) grayscale(.6)', 2);
        flottant(rs, '<s>−3</s> −2', 'mc-blinde');
        sceau(k, rs, 1100);
      });
      return coup + ms(1400);
    }
    case 'Magnétique': {
      // Un champ bat autour du pion ; des arcs le relient aux pions adverses collés à lui, qui restent figés.
      const c = centre(rs);
      sceau(k, rs, 1200);
      for (let i = 0; i < 3; i++) apres(ms(250 + i * 260), () => onde(c, taille(rs) * 1.1, 'magnetique', 900, 2.1));
      const proies = s.voisinsSource.filter((p) => p.classList.contains('lui') !== src.classList.contains('lui'));
      apres(ms(650), () => {
        for (const p of proies) {
          const d = centre(rect(p));
          arc(c, d, taille(rs));
          apres(ms(300), () => {
            const l = versLocal(p, (c.x - d.x) * 0.06, (c.y - d.y) * 0.06);
            p.animate([{ translate: '0 0', filter: 'none' }, { translate: `${l.dx}px ${l.dy}px`, filter: 'brightness(.8) sepia(.6) hue-rotate(130deg)', offset: 0.3 }, { translate: `${l.dx}px ${l.dy}px`, offset: 0.8 }, { translate: '0 0', filter: 'none' }],
              { duration: ms(1100), easing: 'ease-out' });
            flottant(rect(p), 'Ne peut pas bouger', 'mc-magnetique');
          });
        }
        // Sans pion adverse collé à lui : le champ prend les 4 cases en croix, où un pion adverse resterait figé.
        if (!proies.length) {
          for (const cas of s.casesAutourSource) {
            const d = centre(rect(cas));
            arc(c, d, taille(rs) * 0.7);
            apres(ms(250), () => onde(d, taille(rect(cas)) * 0.8, 'magnetique', 800, 1.1));
          }
          flottant(rs, 'Les pions adverses collés à lui ne bougent plus', 'mc-magnetique', ms(300));
        }
      });
      return ms(2200);
    }
    case 'Hâte': {
      // Il frappe, puis un coup de vent le relance : il repart d'une case sans dépenser de déplacement.
      const cible = s.cible;
      sceau(k, rs, 1000);
      let t = ms(300);
      if (cible) {
        t += attaquer(src, cible);
        apres(t, () => touche(cible, '−2'));
        t += ms(380);
      }
      const vers = s.libre;
      if (vers) apres(t, () => {
        const a = centre(rect(src)), b = centre(rect(vers));
        rond('mc-bourrasque', a, taille(rs) * 1.3, ms(600), '<svg viewBox="0 0 100 100"><path d="M10 40 C40 30 60 30 80 40 C92 46 88 60 76 56 M14 56 C40 50 56 52 70 60 M20 70 C36 66 48 68 58 74"/></svg>')
          .animate([{ opacity: 0, scale: 0.6, rotate: `${Math.atan2(b.y - a.y, b.x - a.x)}rad` }, { opacity: 1, scale: 1, offset: 0.3 }, { opacity: 0, scale: 1.3 }], { duration: ms(600) });
        apres(ms(150), () => {
          trainee(a, b, 'hate', 3, taille(rs) * 0.2, 450);
          allerRetour(src, vers, ms(260), ms(700));
          apres(ms(260), () => flottant(rect(vers), 'Encore un déplacement', 'mc-hate'));
        });
      });
      return t + ms(1700);
    }
    case 'Enragé': {
      // Il arrive en fureur : flammes rouges, rugissement, puis il désigne l'Empereur adverse, à sa portée dès ce tour.
      const c = centre(rs);
      src.animate([{ scale: 0.2, opacity: 0, filter: 'brightness(2.2)' }, { scale: 1.15, opacity: 1, offset: 0.6 }, { scale: 1, filter: 'none' }], { duration: ms(460), easing: 'ease-out' });
      apres(ms(380), () => {
        sceau(k, rs, 1300);
        rond('mc-fureur', c, taille(rs) * 1.5, ms(1400)).animate([{ scale: 0.6, opacity: 0 }, { scale: 1.05, opacity: 1, offset: 0.2 }, { scale: 0.95, opacity: 0.9, offset: 0.5 }, { scale: 1.1, opacity: 0 }], { duration: ms(1400) });
        for (let i = 0; i < 2; i++) apres(ms(i * 180), () => onde(c, taille(rs), 'enrage', 600, 2));
        secouer(src, 'brightness(1.3) sepia(1) saturate(5) hue-rotate(-40deg)', 3);
      });
      const emp = s.empereur;
      if (emp) apres(ms(1100), () => {
        const e = centre(rect(emp));
        trait(c, e, 'enrage', 3, 900, 0.35);
        onde(e, taille(rect(emp)), 'enrage', 700, 1.4);
        flottant(rect(emp), 'À sa portée dès ce tour', 'mc-enrage');
      });
      return ms(2300);
    }
    default:
      sceau(k, rs);
      return ms(1300);
  }
}

/** Deux lames croisées qui balaient la cible (Double attaque), une par coup. */
function lames(p: Point, cote: number, sens: number): void {
  const el = rond('mc-lame', p, cote * 1.2, ms(420), '<svg viewBox="0 0 100 100"><path d="M8 92 L82 18 L92 8 L86 22 L14 96Z"/></svg>');
  el.animate([{ rotate: `${sens * 30}deg`, scale: `${sens} 1`, opacity: 0, clipPath: 'inset(0 0 100% 0)' }, { opacity: 1, clipPath: 'inset(0 0 0 0)', offset: 0.4 }, { rotate: `${sens * 30}deg`, scale: `${sens} 1`, opacity: 0 }],
    { duration: ms(420), easing: 'ease-out' });
}

/** Volute d'air laissée par un pion qui vole. */
function volute(p: Point, cote: number): void {
  const el = rond('mc-volute', p, cote * 0.7, ms(700), '<svg viewBox="0 0 100 60"><path d="M6 40 C30 10 60 10 70 30 C76 44 60 50 54 40"/></svg>');
  el.animate([{ opacity: 0.9, scale: 0.7, translate: '-50% -50%' }, { opacity: 0, scale: 1.2, translate: '-50% -10%' }], { duration: ms(700), easing: 'ease-out' });
}

/** Arc électrique qui tremble entre deux points (Magnétique). */
function arc(a: Point, b: Point, cote: number): void {
  const l = Math.hypot(b.x - a.x, b.y - a.y);
  const el = calque('mc-arc', '', ms(1300));
  Object.assign(el.style, { left: `${a.x}px`, top: `${a.y}px`, width: `${l}px`, height: `${cote * 0.5}px`, rotate: `${Math.atan2(b.y - a.y, b.x - a.x)}rad` });
  const zig = (graine: number) => {
    let d = 'M0 50';
    for (let i = 1; i < 10; i++) d += ` L${i * 10} ${50 + Math.sin(i * 2.1 + graine) * 26}`;
    return `${d} L100 50`;
  };
  el.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${zig(0)}"/><path class="fin" d="${zig(2)}"/></svg>`;
  el.animate([{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 0.6, offset: 0.3 }, { opacity: 1, offset: 0.5 }, { opacity: 0.7, offset: 0.8 }, { opacity: 0 }], { duration: ms(1300) });
}

// ---------------------------------------------------------------- lecture du plateau

/** La case de la table sous le centre d'un pion. */
export function caseDe(el: HTMLElement): HTMLElement | null {
  const c = centre(rect(el));
  for (const k of document.querySelectorAll<HTMLElement>('.table .case[data-x]')) {
    const r = rect(k);
    if (c.x >= r.left && c.x <= r.right && c.y >= r.top && c.y <= r.bottom) return k;
  }
  return null;
}

export function pionSurCase(k: HTMLElement): HTMLElement | null {
  const r = rect(k);
  for (const p of document.querySelectorAll<HTMLElement>('.table .pion[data-uid]')) {
    const c = centre(rect(p));
    if (c.x >= r.left && c.x <= r.right && c.y >= r.top && c.y <= r.bottom) return p;
  }
  return null;
}

const caseEn = (x: number, y: number) => document.querySelector<HTMLElement>(`.table .case[data-x="${x}"][data-y="${y}"]`);
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/** Trouve sur le plateau tout ce qu'il faut pour jouer un mot-clé autour d'un pion. */
export function situation(source: HTMLElement): Situation {
  const adverse = (p: HTMLElement) => p !== source && p.classList.contains('lui') !== source.classList.contains('lui');
  const pions = [...document.querySelectorAll<HTMLElement>('.table .pion[data-uid]')];
  const cs = centre(rect(source));
  const dist = (p: HTMLElement) => { const c = centre(rect(p)); return Math.hypot(c.x - cs.x, c.y - cs.y); };
  const ennemis = pions.filter(adverse).filter((p) => !p.classList.contains('empereur')).sort((a, b) => dist(a) - dist(b));
  const cible = ennemis[0] ?? null;
  const k0 = caseDe(source);
  const x0 = Number(k0?.dataset.x), y0 = Number(k0?.dataset.y);
  const libreEn = (x: number, y: number) => { const k = caseEn(x, y); return k && !pionSurCase(k) ? k : null; };
  // Case libre à 2 pas (ou 1), la plus proche de la cible à l'écran.
  const versCible = (k: HTMLElement) => { const c = centre(rect(k)), t = cible ? centre(rect(cible)) : cs; return Math.hypot(c.x - t.x, c.y - t.y); };
  let libre: HTMLElement | null = null;
  let saut: Situation['saut'] = null;
  if (k0) {
    const candidats: HTMLElement[] = [];
    for (const [dx, dy] of DIRS) {
      const un = libreEn(x0 + dx, y0 + dy), deux = un ? libreEn(x0 + 2 * dx, y0 + 2 * dy) : null;
      if (deux) candidats.push(deux); else if (un) candidats.push(un);
      // Vol : une case libre à 2 ou 3 pas, avec un pion sur le chemin.
      for (const n of [2, 3]) {
        const derriere = libreEn(x0 + n * dx, y0 + n * dy);
        const survole = [...Array(n - 1).keys()].map((i) => caseEn(x0 + (i + 1) * dx, y0 + (i + 1) * dy)).map((c) => (c ? pionSurCase(c) : null)).find((p) => p);
        if (survole && derriere && (!saut || versCible(derriere) < versCible(saut.case))) saut = { case: derriere, survole };
      }
    }
    libre = candidats.sort((a, b) => versCible(a) - versCible(b))[0] ?? null;
  }
  const autour = (k: HTMLElement | null) => {
    if (!k) return [];
    const x = Number(k.dataset.x), y = Number(k.dataset.y);
    return DIRS.map(([dx, dy]) => caseEn(x + dx, y + dy)).filter((c): c is HTMLElement => !!c);
  };
  const casesAutourSource = autour(k0);
  const voisinsSource = casesAutourSource.map(pionSurCase).filter((p): p is HTMLElement => !!p);
  const casesAutourCible = cible ? autour(caseDe(cible)) : [];
  // Rayon X : de préférence une cible avec des pions entre elle et la source.
  const entre = (t: HTMLElement) => {
    const a = cs, b = centre(rect(t));
    const l2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
    return pions.filter((p) => p !== source && p !== t).filter((p) => {
      const c = centre(rect(p));
      const u = ((c.x - a.x) * (b.x - a.x) + (c.y - a.y) * (b.y - a.y)) / l2;
      if (u <= 0.05 || u >= 0.95) return false;
      const px = a.x + u * (b.x - a.x), py = a.y + u * (b.y - a.y);
      return Math.hypot(c.x - px, c.y - py) < taille(rect(p)) * 0.45;
    });
  };
  const avecTraverses = ennemis.map((t) => ({ t, n: entre(t) })).find((x) => x.n.length);
  const empereur = pions.filter(adverse).filter((p) => p.classList.contains('empereur')).sort((a, b) => dist(a) - dist(b))[0] ?? null;
  const pile = document.querySelector<HTMLElement>(source.classList.contains('lui') ? '.pile.a-lui' : '.pile.a-moi');
  return {
    source, cible, libre, saut, voisinsSource, casesAutourSource, casesAutourCible,
    traverses: avecTraverses?.n ?? [],
    pile, empereur,
    ...(avecTraverses ? { cibleRayon: avecTraverses.t } : {}),
  } as Situation;
}

/** Pour Rayon X, la cible qui a des pions devant elle, si le plateau en offre une. */
export function situationPour(k: MotCle, source: HTMLElement): Situation {
  const s = situation(source) as Situation & { cibleRayon?: HTMLElement };
  if (k === 'Rayon X' && s.cibleRayon) s.cible = s.cibleRayon;
  if (k !== 'Rayon X') s.traverses = [];
  return s;
}
