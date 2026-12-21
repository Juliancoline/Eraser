// Animations des mots-clés, à l'essai dans la maquette (19/12/2026 ; neuf refaites le 21/12/2026, demande de Julian :
// Rapide, Riposte, Vol, Explosif, Rayon X, Ancré, Blindé, Enragé et Conquérant, « en t'inspirant » des six qu'il garde,
// Bouclier, Camouflage, Double attaque, Voyance, Magnétique et Hâte : un seul motif qui dit le mot-clé, net et lisible
// autour du jeton, d'une seule couleur, au mouvement lent).
//
// Première version (19/12/2026) : des effets joués au moment où le mot-clé agit (attaque, coup reçu…). Retour de
// Julian le même jour : « les animations de mot-clé doivent être passives sur le pion, pas lorsqu'il attaque ».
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

/** Langues de feu autour du haut du jeton (Enragé) : 7 flammes sur l'arc supérieur. */
const FLAMMES = Array.from({ length: 7 }, (_, i) => {
  const a = Math.PI * (1.08 + (i / 6) * 0.84); // de la gauche à la droite, par le haut
  const x = 50 + Math.cos(a) * 46, y = 50 + Math.sin(a) * 46;
  const h = i === 3 ? 24 : i === 2 || i === 4 ? 20 : 15;
  const deg = (a * 180) / Math.PI + 90;
  return `<path class="f${i % 3}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg.toFixed(1)})" d="M-6 2 C-7 -${(h * 0.45).toFixed(1)} -2 -${(h * 0.7).toFixed(1)} 0 -${h} C2 -${(h * 0.7).toFixed(1)} 7 -${(h * 0.45).toFixed(1)} 6 2 Z"/>`;
}).join('');

/** Rivets aux 6 coins d'une plaque hexagonale (Blindé). */
const HEXA = [[50, 1], [93, 25.5], [93, 74.5], [50, 99], [7, 74.5], [7, 25.5]];
const RIVETS = HEXA.map(([x, y]) => `<circle cx="${(50 + (x! - 50) * 0.86).toFixed(1)}" cy="${(50 + (y! - 50) * 0.86).toFixed(1)}" r="2.6"/>`).join('');

/** Une aile de plumes (Vol), racine à droite (contre le jeton). */
const AILE = '<path d="M60 34 C46 12 24 4 2 6 C12 10 17 14 19 18 C10 18 5 21 1 25 C11 27 17 29 21 31 C13 33 8 37 6 42 C20 43 32 42 44 39 C36 44 32 48 30 52 C42 50 52 44 60 38 Z"/><path class="nervure" d="M58 35 C44 22 28 14 8 10 M56 36 C40 31 26 29 6 27 M54 38 C42 39 30 41 12 42"/>';

/** Ce que chaque mot-clé pose autour du jeton : `fond` derrière lui, `dessus` devant. */
const CALQUES: Record<MotCle, { fond?: string; dessus?: string }> = {
  // Trois chevrons d'or derrière lui, qui s'allument l'un après l'autre vers l'avant, et des traits de vitesse le long de
  // ses flancs : il fonce (comme les chevrons de Magnétique, mais vers l'avant).
  Rapide: { fond: '<svg class="chevrons" viewBox="0 0 100 70"><path class="c3" d="M22 62 L50 46 L78 62"/><path class="c2" d="M22 42 L50 26 L78 42"/><path class="c1" d="M22 22 L50 6 L78 22"/></svg><i></i><i></i><i></i><i></i>' },
  // Deux flèches de retour rouges autour du jeton, qui reculent puis renvoient le coup (un aller-retour, comme une
  // parade), et un éclair rouge sur le bord au moment du renvoi.
  Riposte: { fond: '<svg class="fleches" viewBox="0 0 100 100"><path d="M18 30 A40 40 0 0 1 70 13"/><path class="pointe" d="M64 5 L77 15 L63 22Z"/><path d="M82 70 A40 40 0 0 1 30 87"/><path class="pointe" d="M36 95 L23 85 L37 78Z"/></svg><b class="eclair"></b>' },
  // Bulle d'argent qui respire, un reflet en fait le tour.
  Bouclier: { dessus: '<b class="bulle"></b><b class="reflet"></b>' },
  // Brume qui dérive sur lui ; le jeton s'estompe (animé par le script, voir JETON).
  Camouflage: { dessus: '<i></i><i></i><i></i>' },
  // Deux ailes de plumes ivoire derrière lui, qui battent lentement ; il plane avec elles (le script le soulève), son
  // ombre reste au sol.
  Vol: { fond: `<b class="ombre"></b><span class="ailes"><svg class="g" viewBox="0 0 62 56">${AILE}</svg><svg class="d" viewBox="0 0 62 56">${AILE}</svg></span>` },
  // Une mèche brûle ; à chaque détonation, une onde de feu part de lui et quatre gerbes jaillissent vers ses 4 cases
  // en croix, celles que ses attaques touchent aussi.
  Explosif: { fond: '<b class="onde"></b><b class="braise"></b>', dessus: '<i class="n"></i><i class="s"></i><i class="e"></i><i class="o"></i>' },
  // Deux lames croisées derrière lui, qui brillent l'une après l'autre.
  'Double attaque': { fond: '<svg class="l1" viewBox="0 0 100 100"><path d="M10 90 L82 18 L90 6 L78 14 L6 86Z"/><path class="garde" d="M8 70 L30 92 L25 97 L3 75Z"/></svg><svg class="l2" viewBox="0 0 100 100"><path d="M90 90 L18 18 L10 6 L22 14 L94 86Z"/><path class="garde" d="M92 70 L70 92 L75 97 L97 75Z"/></svg>' },
  // Un œil violet au-dessus de lui, qui cligne ; halo violet.
  Voyance: { fond: '<b class="halo"></b>', dessus: '<svg class="oeil" viewBox="0 0 100 60"><path class="paupiere" d="M4 30 C26 4 74 4 96 30 C74 56 26 56 4 30Z"/><circle class="iris" cx="50" cy="30" r="15"/><circle class="pupille" cx="50" cy="30" r="6"/></svg>' },
  // Un rayon de lumière violette le traverse de part en part, sur sa ligne de tir : des éclats y filent à travers lui
  // (on les voit passer derrière puis sur le jeton) ; une lentille fine l'entoure.
  'Rayon X': { fond: '<b class="rayon"></b><i></i><i></i>', dessus: '<b class="lentille"></b><b class="travers"><i></i></b>' },
  // Une grande ancre de bronze derrière lui : l'anneau dépasse en haut, les bras en bas ; de temps en temps elle pèse,
  // et une onde de poussière court au sol.
  Ancré: { fond: '<b class="poussiere"></b><svg class="ancre" viewBox="0 0 100 120"><circle cx="50" cy="10" r="7.5"/><path d="M50 17.5 V108 M30 28 H70 M10 76 C14 100 34 110 50 110 C66 110 86 100 90 76 M10 76 L4 86 M10 76 L19 82 M90 76 L96 86 M90 76 L81 82"/></svg>' },
  // Une plaque d'acier hexagonale, rivetée, derrière lui ; un reflet de lumière la balaie de temps en temps.
  Blindé: { fond: `<span class="plaque"><b class="reflet"></b></span><svg class="contour" viewBox="0 0 100 100"><path d="M50 1 L93 25.5 L93 74.5 L50 99 L7 74.5 L7 25.5Z"/><g class="rivets">${RIVETS}</g></svg>` },
  // Champ sarcelle : des ondes partent de lui, des chevrons sur ses 4 cases voisines pointent vers lui.
  Magnétique: { fond: '<b class="onde"></b><b class="onde"></b><b class="onde"></b><i class="n"></i><i class="s"></i><i class="e"></i><i class="o"></i>' },
  // Un tourbillon de vent tourne autour de lui.
  Hâte: { fond: '<svg viewBox="0 0 100 100"><path d="M50 3 A47 47 0 0 1 94 36"/><path d="M50 97 A47 47 0 0 1 6 64"/><path class="fin" d="M88 70 A43 43 0 0 1 62 93"/><path class="fin" d="M12 30 A43 43 0 0 1 38 7"/></svg>' },
  // Une couronne de flammes rouge sombre sur le haut du jeton, qui bat comme un cœur en colère.
  Enragé: { fond: `<b class="coeur"></b><svg class="flammes" viewBox="0 0 100 100">${FLAMMES}</svg>` },
  // Un grand étendard d'or planté derrière lui, qui claque au vent, et les quatre coins de sa case marqués d'or : il
  // prend la place de ce qu'il abat.
  Conquérant: { fond: '<i class="no"></i><i class="ne"></i><i class="so"></i><i class="se"></i><svg class="etendard" viewBox="0 0 60 110"><path class="hampe" d="M8 4 V108"/><circle class="pommeau" cx="8" cy="4" r="3.5"/><g class="toile"><path class="drapeau" d="M9 10 C24 4 36 18 56 10 V50 C36 58 24 44 9 50Z"/><path class="embleme" d="M32 20 L40 30 L32 40 L24 30Z"/></g></svg>' },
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
  // Les ailes montent avec lui.
  const ailes = pion.querySelector(':scope > .mc-passifs .mc-vol .ailes');
  if (ailes && !calme()) boucle(ailes, 'mc-ailes', JETON.Vol!.images, JETON.Vol!.duree);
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
