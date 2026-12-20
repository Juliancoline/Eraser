// Animations des mots-clés, à l'essai dans la maquette (19/12/2026). Première version : des effets joués au moment où
// le mot-clé agit (attaque, coup reçu…). Retour de Julian le même jour : « les animations de mot-clé doivent être
// passives sur le pion, pas lorsqu'il attaque ».
//
// Chaque mot-clé est donc un effet qui tourne en boucle sur le jeton tant que le pion l'a, comme un état : on lit d'un
// coup d'œil ce que le pion sait faire, sans ouvrir sa carte. Le jeton lui-même reste celui de la charte (aucun mot ni
// icône dessus) : les effets sont posés autour de lui, derrière ou devant, et plusieurs se superposent.
//
// Règles de lenteur du jeu (« Lenteurs ») : les boucles n'animent que l'opacité et la position, la taille ou la
// rotation des calques ; les ombres, dégradés et filtres sont fixes. Les calques sont des enfants du pion, avec
// data-hors-rendu (le rendu partiel ne les retire pas) : ils suivent le pion dans la table, en 2D comme en 3D. Le module
// ne dépend que de la page du jeu ; en jeu, `passifsHtml` pourra être écrit directement par le rendu du pion.

import type { MotCle } from '../../src/moteur/types.ts';
import { MOTS_CLES } from '../../src/interface/dessin.ts';

const classeDe = (k: MotCle) => k.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '-');

// ---------------------------------------------------------------- dessins

/** Couronne d'épines (Riposte) : 14 pointes autour du bord du jeton. */
const EPINES = (() => {
  const n = 14;
  let d = '';
  const p = (r: number, t: number) => `${(50 + Math.cos(t) * r).toFixed(2)} ${(50 + Math.sin(t) * r).toFixed(2)}`;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, e = (Math.PI / n) * 0.42;
    d += `M${p(44, a - e)} L${p(56, a)} L${p(44, a + e)}Z `;
  }
  return d.trim();
})();

/** Rivets d'un collier d'acier (Blindé). */
const RIVETS = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2;
  return `<circle cx="${(50 + Math.cos(a) * 47).toFixed(2)}" cy="${(50 + Math.sin(a) * 47).toFixed(2)}" r="1.9"/>`;
}).join('');

/** Ce que chaque mot-clé pose autour du jeton : `fond` derrière lui, `dessus` devant. */
const CALQUES: Record<MotCle, { fond?: string; dessus?: string }> = {
  // Lignes d'or qui filent derrière lui : il va vite.
  Rapide: { fond: '<i></i><i></i><i></i><i></i>' },
  // Couronne d'épines rouges qui tourne lentement : qui le frappe s'y pique.
  Riposte: { fond: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45"/><path d="${EPINES}"/></svg>` },
  // Bulle d'argent qui respire, un reflet en fait le tour.
  Bouclier: { dessus: '<b class="bulle"></b><b class="reflet"></b>' },
  // Brume qui dérive sur lui ; le jeton s'estompe (animé par le script, voir JETON).
  Camouflage: { dessus: '<i></i><i></i><i></i>' },
  // Ombre au sol, le jeton plane au-dessus (animé par le script) ; deux volutes d'air.
  Vol: { fond: '<b class="ombre"></b><svg viewBox="0 0 100 100"><path d="M4 52 C-8 38 6 22 18 32"/><path d="M96 52 C108 38 94 22 82 32"/></svg>' },
  // Braises qui montent, lueur de feu qui vacille.
  Explosif: { fond: '<b class="lueur"></b>', dessus: '<i></i><i></i><i></i><i></i><i></i><i></i>' },
  // Deux lames croisées derrière lui, qui brillent l'une après l'autre.
  'Double attaque': { fond: '<svg class="l1" viewBox="0 0 100 100"><path d="M10 90 L82 18 L90 6 L78 14 L6 86Z"/><path class="garde" d="M8 70 L30 92 L25 97 L3 75Z"/></svg><svg class="l2" viewBox="0 0 100 100"><path d="M90 90 L18 18 L10 6 L22 14 L94 86Z"/><path class="garde" d="M92 70 L70 92 L75 97 L97 75Z"/></svg>' },
  // Un œil violet au-dessus de lui, qui cligne ; halo violet.
  Voyance: { fond: '<b class="halo"></b>', dessus: '<svg class="oeil" viewBox="0 0 100 60"><path class="paupiere" d="M4 30 C26 4 74 4 96 30 C74 56 26 56 4 30Z"/><circle class="iris" cx="50" cy="30" r="15"/><circle class="pupille" cx="50" cy="30" r="6"/></svg>' },
  // Un balayage violet pâle tourne autour de lui, une ligne traverse le jeton : il voit à travers.
  'Rayon X': { dessus: '<b class="radar"></b><b class="face"><i></i></b>' },
  // Une ancre de bronze pend sous lui, le sol est fendu.
  Ancré: { fond: '<svg class="sol" viewBox="0 0 100 100"><path d="M50 50 L28 30 L14 33 M50 50 L72 26 L78 12 M50 50 L82 60 L96 56 M50 50 L46 78 L52 96 M50 50 L20 64 L6 72"/></svg>', dessus: '<svg class="ancre" viewBox="0 0 40 50"><circle cx="20" cy="6" r="4.5"/><path d="M20 10.5 V44 M11 18 H29 M4 32 C6 44 14 47 20 47 C26 47 34 44 36 32 M4 32 L1 37 M4 32 L9 35 M36 32 L39 37 M36 32 L31 35"/></svg>' },
  // Collier d'acier riveté, un éclat de lumière en fait le tour.
  Blindé: { fond: `<svg viewBox="0 0 100 100"><circle class="plaque" cx="50" cy="50" r="47"/><g class="rivets">${RIVETS}</g></svg><b class="eclat"></b>` },
  // Champ sarcelle : des ondes partent de lui, des chevrons sur ses 4 cases voisines pointent vers lui.
  Magnétique: { fond: '<b class="onde"></b><b class="onde"></b><b class="onde"></b><i class="n"></i><i class="s"></i><i class="e"></i><i class="o"></i>' },
  // Un tourbillon de vent tourne autour de lui.
  Hâte: { fond: '<svg viewBox="0 0 100 100"><path d="M50 3 A47 47 0 0 1 94 36"/><path d="M50 97 A47 47 0 0 1 6 64"/><path class="fin" d="M88 70 A43 43 0 0 1 62 93"/><path class="fin" d="M12 30 A43 43 0 0 1 38 7"/></svg>' },
  // Lueur rouge qui bat comme un cœur en colère.
  Enragé: { fond: '<b class="coeur"></b>', dessus: '<b class="cerne"></b>' },
  // Un étendard d'or planté au bord du jeton, qui claque au vent : il prend la place de ce qu'il abat.
  Conquérant: { dessus: '<svg class="etendard" viewBox="0 0 40 60"><path class="hampe" d="M6 4 V58"/><path class="drapeau" d="M7 6 C17 2 25 12 36 7 V27 C25 32 17 22 7 27Z"/></svg>' },
};

/** Le HTML des effets d'une liste de mots-clés, dans l'ordre du d12 (le rendu d'un pion pourra l'écrire tel quel). */
export function passifsHtml(mots: readonly MotCle[]): string {
  const liste = MOTS_CLES.filter((k) => mots.includes(k));
  const calque = (k: MotCle, ou: 'fond' | 'dessus') => (CALQUES[k][ou] ? `<span class="mc-p mc-${ou} mc-${classeDe(k)}">${CALQUES[k][ou]}</span>` : '');
  return `<span class="mc-passifs" data-hors-rendu data-mots="${liste.join(',')}" aria-hidden="true">${liste.map((k) => calque(k, 'fond')).join('')}${liste.map((k) => calque(k, 'dessus')).join('')}</span>`;
}

// ---------------------------------------------------------------- le jeton lui-même (Vol, Camouflage)

/** Deux effets bougent le jeton : il plane (Vol), il s'estompe (Camouflage). Animations du script, sur des propriétés distinctes. */
const JETON: Partial<Record<MotCle, { images: Keyframe[]; duree: number }>> = {
  Vol: { images: [{ translate: '0 0', scale: 1 }, { translate: '0 -11%', scale: 1.1 }, { translate: '0 0', scale: 1 }], duree: 2600 },
  Camouflage: { images: [{ opacity: 0.8 }, { opacity: 0.3 }, { opacity: 0.8 }], duree: 3600 },
};

let vitesse = 1;
const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** L'ombre d'un pion qui vole rétrécit quand il monte : même durée, même départ que le jeton. */
const OMBRE: Keyframe[] = [{ scale: 1, opacity: 0.9 }, { scale: 0.7, opacity: 0.45 }, { scale: 1, opacity: 0.9 }];

/** Lance (ou garde) une boucle du script ; toutes partent du début de la page, pour rester en phase entre elles. */
function boucle(el: Element, id: string, images: Keyframe[], duree: number): void {
  const en = el.getAnimations().find((x) => x.id === id);
  if (en) { en.playbackRate = vitesse; return; }
  const anim = el.animate(images, { duration: duree, iterations: Infinity, easing: 'ease-in-out' });
  anim.id = id;
  anim.playbackRate = vitesse;
  anim.startTime = 0;
}

function animerJeton(pion: HTMLElement, mots: readonly MotCle[]): void {
  const jeton = pion.querySelector<HTMLElement>(':scope > .jeton');
  if (!jeton) return;
  for (const [k, a] of Object.entries(JETON) as [MotCle, { images: Keyframe[]; duree: number }][]) {
    const id = `mc-${classeDe(k)}`;
    if (mots.includes(k) && !calme()) boucle(jeton, id, a.images, a.duree);
    else jeton.getAnimations().find((x) => x.id === id)?.cancel();
  }
  const ombre = pion.querySelector(':scope > .mc-passifs .mc-vol .ombre');
  if (ombre && !calme()) boucle(ombre, 'mc-ombre', OMBRE, JETON.Vol!.duree);
}

// ---------------------------------------------------------------- synchronisation avec le plateau

/** Les mots-clés que le moteur donne à un pion (écrits par le rendu dans data-mots-cles). */
export const motsReels = (p: HTMLElement): MotCle[] => (p.dataset.motsCles ? (p.dataset.motsCles.split(',') as MotCle[]) : []);

/** Pose sur chaque pion du plateau les effets des mots-clés que `mots` lui donne ; ne touche qu'aux pions qui changent. */
export function synchroniser(mots: (p: HTMLElement) => readonly MotCle[]): void {
  for (const p of document.querySelectorAll<HTMLElement>('.table .pion[data-uid]')) {
    const voulus = MOTS_CLES.filter((k) => mots(p).includes(k));
    const bloc = p.querySelector<HTMLElement>(':scope > .mc-passifs');
    if ((bloc?.dataset.mots ?? '') !== voulus.join(',')) {
      bloc?.remove();
      if (voulus.length) p.insertAdjacentHTML('beforeend', passifsHtml(voulus));
    }
    animerJeton(p, voulus);
  }
}

/** Multiplicateur de vitesse des boucles (× 0,4 à × 1,6). */
export function regler(v: number): void {
  vitesse = v;
  document.documentElement.style.setProperty('--mc-vitesse', String(v));
  for (const a of document.getAnimations()) if (typeof a.id === 'string' && a.id.startsWith('mc-')) a.playbackRate = v;
}
