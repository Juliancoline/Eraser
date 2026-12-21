// Animations de l'écran de jeu, jouées après chaque rendu à partir des événements du moteur et de la différence entre
// l'écran d'avant et celui d'après : déplacements fluides des pions, apparitions, cartes piochées et jouées, ressources
// gagnées ou dépensées, attaques, pouvoirs qui visent d'autres pions (projectile de la source vers la cible), soins,
// changements de statistiques et de mots-clés, cases infectées, pièges, bandeau de début de tour.
// Rien ici ne change la partie : ce ne sont que des éléments posés par-dessus l'écran, retirés à la fin.

import { DECKS } from '../moteur/types.ts';
import type { Carte, Case, Deck, Evenement, IdJoueur } from '../moteur/types.ts';
import type { Vue } from '../moteur/vue.ts';

/** L'écran tel qu'il était avant un rendu : places des pions, des bâtiments, des cartes en main et des decks. */
export interface Instantane {
  vue: Vue | null;
  pointDeVue: IdJoueur | null;
  objets: Map<string, DOMRect>;
  /** Place des mêmes dans la table de la page, sans sa transformation (pour les glissements, en 2D comme en 3D). */
  locaux?: Map<string, { x: number; y: number; l?: number; h?: number }>;
  main: Map<string, { rect: DOMRect; html: string }>;
  places: Map<string, DOMRect>;
}

export interface OutilsAnimation {
  /** Carte dessinée (face visible), pour montrer la carte jouée par l'adversaire. */
  carteHtml: (c: Carte) => string | null;
  /** Texte du bandeau de début de tour, ou null pour ne pas en montrer. */
  banniere: (joueur: IdJoueur, tour: number) => string | null;
  /** Texte du bandeau d'une quête qui apparaît ou qui se termine, ou null pour ne pas en montrer. */
  quete?: (id: string, terminee: boolean) => string | null;
  /** Ce que fait l'adversaire (ou ce que voit un spectateur) se joue plus lentement, pour qu'on le suive. */
  ralenti: boolean;
  /** Légende de la carte jouée par l'adversaire, montrée au-dessus d'elle. */
  legende: (joueur: IdJoueur, categorie: string) => string;
  /** Réglage du joueur : multiplicateur de la durée des animations ; 0 les coupe. */
  vitesse?: number;
  /** Écrit par animerChangements : durée (ms) des animations qu'il vient de lancer, pour attendre leur fin avant la suite. */
  duree?: number;
  /** Cartes posées en les glissant sur le plateau : leur jeton est déjà à sa place, la carte ne vole pas. */
  posees?: Set<string>;
  /** Légende d'une carte détruite parce que la main de son joueur est pleine. */
  legendeDetruite?: (joueur: IdJoueur) => string;
}

/**
 * Gestes des attaques en 3D (attaques3d.ts, branchés par effets-partie.ts quand l'option « Effets 3D » est allumée) :
 * un autre geste pour l'attaque d'un pion. `duree` rend le temps jusqu'au coup (ms, avant ralenti), ou null pour garder
 * l'élan du jeu ; `jouer` le lance, avec le facteur de durée. Vide en 2D ou l'option coupée.
 */
export const gesteAttaque: {
  duree?: (de: HTMLElement, cible: CibleGeste) => number | null;
  jouer?: (de: HTMLElement, cible: CibleGeste, lent: number) => void;
} = {};
/**
 * La cible d'un geste : son élément s'il est encore sur la page, son centre dans la table avant le coup, et les dégâts
 * que le moteur annonce pour ce coup (le palier du geste en dépend ; null si l'attaque n'en annonce pas).
 */
export interface CibleGeste { el: HTMLElement | null; centre: { x: number; y: number } | null; degats: number | null }

/** Les dégâts infligés par une attaque : le premier événement « degats » de son coup (0 s'il est annulé, Bouclier…). */
export function degatsDuCoup(evenements: Evenement[], i: number, de: string): number | null {
  for (let k = i + 1; k < evenements.length; k++) {
    const e = evenements[k]!;
    if (e.type === 'attaque') break;
    if (e.type === 'degats' && e.raison === 'attaque' && e.source === de) return e.annule ? 0 : e.montant;
  }
  return null;
}

/** Facteur de durée des animations en cours : 1 pour ses propres actions, plus lent pour celles de l'adversaire. */
let lent = 1;
const RALENTI = 2.2;
const d = (ms: number) => ms * lent;

export const mouvementReduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function prendreInstantane(app: HTMLElement, vue: Vue | null, pointDeVue: IdJoueur | null): Instantane {
  const objets = new Map<string, DOMRect>();
  const locaux = new Map<string, { x: number; y: number; l?: number; h?: number }>();
  for (const el of app.querySelectorAll<HTMLElement>('.pion[data-uid], .emplacement[data-uid]')) {
    objets.set(el.dataset.uid!, el.getBoundingClientRect());
    const l = placeLocale(el);
    if (l) locaux.set(el.dataset.uid!, { ...l, l: el.offsetWidth, h: el.offsetHeight });
  }
  const main = new Map<string, { rect: DOMRect; html: string }>();
  const places = new Map<string, DOMRect>();
  for (const el of app.querySelectorAll<HTMLElement>('.main-joueur .carte-jeu[data-uid]')) {
    main.set(el.dataset.uid!, { rect: el.getBoundingClientRect(), html: el.outerHTML });
    if (el.parentElement) places.set(el.dataset.uid!, el.parentElement.getBoundingClientRect());
  }
  return { vue, pointDeVue, objets, locaux, main, places };
}

// ---------------------------------------------------------------- petits outils

/**
 * Place d'un pion ou d'un bâtiment dans la table de la page, sans transformation (offsetLeft, offsetTop) : en 3D, la
 * table est posée en perspective, et un glissement se compte dans ses pixels à elle, pas dans ceux de l'écran.
 */
function placeLocale(el: HTMLElement): { x: number; y: number } | null {
  let x = 0, y = 0, e: HTMLElement | null = el;
  while (e && !e.classList.contains('table')) {
    x += e.offsetLeft; y += e.offsetTop;
    e = e.offsetParent as HTMLElement | null;
  }
  return e ? { x, y } : null;
}

/** Un écart à l'écran, ramené aux pixels de l'élément (en 3D, la table est vue en perspective). */
function versLocal(el: HTMLElement, dx: number, dy: number): { dx: number; dy: number } {
  const r = el.getBoundingClientRect();
  return { dx: r.width ? (dx * el.offsetWidth) / r.width : dx, dy: r.height ? (dy * el.offsetHeight) / r.height : dy };
}

const centre = (r: DOMRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

function rectDe(app: HTMLElement, uid: string, avant: Instantane | null): DOMRect | null {
  const el = elementDe(app, uid);
  return el ? el.getBoundingClientRect() : avant?.objets.get(uid) ?? null;
}

function elementDe(app: HTMLElement, uid: string): HTMLElement | null {
  return app.querySelector<HTMLElement>(`.pion[data-uid="${uid}"], .emplacement[data-uid="${uid}"]`);
}

function rectTable(app: HTMLElement): DOMRect | null {
  return app.querySelector('.plateau')?.getBoundingClientRect() ?? app.querySelector('.table')?.getBoundingClientRect() ?? null;
}

function rectCase(app: HTMLElement, c: Case): DOMRect | null {
  return app.querySelector(`.case[data-x="${c.x}"][data-y="${c.y}"]`)?.getBoundingClientRect() ?? null;
}

/** Élément temporaire posé par-dessus l'écran, retiré après sa durée. */
function calque(classe: string, html = '', duree = 1200): HTMLElement {
  const el = document.createElement('div');
  el.className = `anim ${classe}`;
  el.innerHTML = html;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), duree);
  return el;
}

/** Texte qui s'élève et s'efface au-dessus d'un élément : « −3 », « +1 ATK », « Bouclier »… */
export function texteFlottant(r: DOMRect, texte: string, genre: string): void {
  const el = calque(`flottant ${genre}`, texte, d(1300));
  const c = centre(r);
  Object.assign(el.style, { left: `${c.x}px`, top: `${r.top + r.height * 0.25}px` });
  el.animate([
    { opacity: 0, translate: '-50% 0', scale: 0.6 },
    { opacity: 1, translate: '-50% -60%', scale: 1.15, offset: 0.2 },
    { opacity: 1, translate: '-50% -120%', scale: 1, offset: 0.7 },
    { opacity: 0, translate: '-50% -170%', scale: 1 },
  ], { duration: d(1250), easing: 'ease-out' });
}

/** Projectile d'un point à un autre ; renvoie sa durée. */
function projectile(de: DOMRect, vers: DOMRect, genre: string): number {
  const a = centre(de), b = centre(vers);
  const distance = Math.hypot(b.x - a.x, b.y - a.y);
  const duree = d(Math.min(420, 160 + distance * 0.45));
  const el = calque(`projectile ${genre}`, '', duree + 40);
  Object.assign(el.style, { left: `${a.x}px`, top: `${a.y}px` });
  el.animate([{ translate: '-50% -50%', scale: 0.5, opacity: 0.5 }, { translate: `calc(-50% + ${b.x - a.x}px) calc(-50% + ${b.y - a.y}px)`, scale: 1.1, opacity: 1 }],
    { duration: duree, easing: 'cubic-bezier(0.4, 0, 0.8, 0.6)' });
  return duree;
}

/** Anneau lumineux qui s'élargit autour d'un élément (pouvoir utilisé, amélioration, soin). */
function anneau(r: DOMRect, genre: string): void {
  const el = calque(`anneau ${genre}`, '', d(800));
  const c = centre(r);
  const taille = Math.max(r.width, r.height);
  Object.assign(el.style, { left: `${c.x}px`, top: `${c.y}px`, width: `${taille}px`, height: `${taille}px` });
  el.animate([{ scale: 0.6, opacity: 1 }, { scale: 1.7, opacity: 0 }], { duration: d(750), easing: 'ease-out' });
}

/** Le pion touché tremble et rougit. */
function secousse(el: HTMLElement | null, genre: 'degats' | 'bouclier' | 'soin'): void {
  if (!el) return;
  if (genre === 'soin') {
    el.animate([{ filter: 'none' }, { filter: 'brightness(1.5) drop-shadow(0 0 0.6rem #b2b48e)' }, { filter: 'none' }], { duration: d(650), easing: 'ease-out' });
    return;
  }
  const filtre = genre === 'bouclier' ? 'brightness(1.6) drop-shadow(0 0 0.6rem #f2f4f5)' : 'brightness(1.6) sepia(1) saturate(6) hue-rotate(-35deg)';
  el.animate([
    { translate: '0 0', filter: 'none' },
    { translate: '-4px 1px', filter: filtre, offset: 0.15 },
    { translate: '4px -1px', offset: 0.35 },
    { translate: '-3px 0', offset: 0.55 },
    { translate: '2px 0', offset: 0.75 },
    { translate: '0 0', filter: 'none' },
  ], { duration: d(420), easing: 'ease-out' });
}

/** Éclat au point d'impact. */
function impact(r: DOMRect, genre: string): void {
  const el = calque(`impact ${genre}`, '', d(520));
  const c = centre(r);
  const taille = Math.min(r.width, r.height) * 0.9;
  Object.assign(el.style, { left: `${c.x}px`, top: `${c.y}px`, width: `${taille}px`, height: `${taille}px` });
  el.animate([{ scale: 0.3, opacity: 1 }, { scale: 1.3, opacity: 0 }], { duration: d(480), easing: 'ease-out' });
}

const signe = (n: number) => (n > 0 ? `+${n}` : `−${-n}`);

// ---------------------------------------------------------------- après un rendu

/**
 * Joue les animations d'un nouveau rendu. Renvoie le délai (ms) au bout duquel les éliminations doivent se jouer,
 * pour qu'un pion meure après le coup qui l'achève.
 */
export function animerChangements(app: HTMLElement, avant: Instantane | null, vue: Vue, evenements: Evenement[], pointDeVue: IdJoueur | null, outils: OutilsAnimation): number {
  outils.duree = 0;
  if (mouvementReduit() || outils.vitesse === 0) { outils.posees?.clear(); return 0; }
  lent = (outils.ralenti ? RALENTI : 1) * (outils.vitesse ?? 1);
  const memeEcran = !!avant && avant.pointDeVue === pointDeVue;
  const plan: { t: number; f: () => void }[] = [];
  const a = (t: number, f: () => void) => plan.push({ t, f });
  /** Délai propre à un pion ou un bâtiment : il se déplace ou apparaît au moment de son événement. */
  const delaiObjet = new Map<string, number>();
  /** Deck d'où vient une carte piochée (null : celui de l'adversaire, dont la divinité est cachée). */
  const origineCarte = new Map<string, Deck | null>();
  const delaiRessource = new Map<string, number>();
  const sourceRessource = new Map<string, string>();
  let t = 0;
  /** Fin du bandeau « Tour N » : une carte détruite ne se montre qu'après. */
  let finBanniere = 0;
  let mort = 0;
  let finBandeauQuete = 0;
  /** Origine du pouvoir en cours : un pion, un bâtiment, ou le centre du plateau pour un sort. */
  let source: string | null = null;

  /** Effet d'un pouvoir sur une cible : projectile depuis la source, puis l'effet à l'arrivée. */
  const viser = (cible: string, genre: string, effet: () => void) => {
    const depart = t;
    const s = source;
    a(depart, () => {
      const de = s === 'sort' ? rectTable(app) : s ? rectDe(app, s, avant) : null;
      const vers = rectDe(app, cible, avant);
      if (de && vers && s !== cible) setTimeout(effet, projectile(de, vers, genre));
      else effet();
    });
    t += d(150);
  };

  for (const [i, ev] of evenements.entries()) {
    switch (ev.type) {
      case 'debut_tour': {
        const texte = outils.banniere(ev.joueur, ev.tour);
        if (texte) { a(t, () => banniere(texte)); finBanniere = t + 1500; }
        source = null;
        break;
      }
      case 'quete_revelee': case 'quete_terminee': {
        // Le bandeau passe après la carte qui vient d'être jouée ; deux bandeaux de suite ne se recouvrent pas.
        const texte = outils.quete?.(ev.quete, ev.type === 'quete_terminee');
        if (texte) {
          const quand = Math.max(t, finBandeauQuete);
          a(quand, () => banniere(texte));
          finBandeauQuete = quand + 1700;
        }
        break;
      }
      case 'carte_gardee': case 'pioche_effet': origineCarte.set(ev.carte.uid, ev.deck); break;
      case 'carte_detruite': {
        // Main pleine : la carte sort du deck (ou du côté de son joueur), se montre au milieu, puis brûle vers le cimetière.
        const e = ev;
        // Après le bandeau « Tour N », qui la cacherait.
        t = Math.max(t, finBanniere);
        a(t, () => carteDetruite(app, e, pointDeVue, outils));
        t += d(DUREE_DETRUITE * 0.8);
        break;
      }
      case 'carte_jouee': {
        const depart = t;
        if (ev.categorie !== 'Sort' && outils.posees?.delete(ev.carte.uid)) {
          // Posée en la glissant : rien à montrer, son jeton est déjà sur sa case.
          source = ev.pion ?? ev.batiment ?? null;
          for (const k of ['dollars', ...DECKS]) if (!delaiRessource.has(`${ev.joueur}:${k}`)) delaiRessource.set(`${ev.joueur}:${k}`, depart);
          break;
        }
        // Sa propre carte file vers sa case (ou le plateau, pour un sort) ; celle de l'adversaire se montre d'abord en grand.
        const mode: ModeCarte = memeEcran && avant!.main.has(ev.carte.uid) ? (ev.categorie === 'Sort' ? 'sort' : 'directe')
          : ev.categorie === 'Sort' ? 'sort_montre' : 'montree';
        a(depart, () => carteJouee(app, avant, ev, outils, mode));
        // L'effet d'un sort adverse commence quand la carte s'est effacée ; un pion adverse apparaît quand elle l'atteint.
        const arrivee = DUREES_CARTE[mode] * (mode === 'montree' ? 0.9 : mode === 'sort_montre' ? 0.85 : 0.8);
        t += arrivee;
        source = ev.categorie === 'Sort' ? 'sort' : ev.pion ?? ev.batiment ?? null;
        if (ev.pion) delaiObjet.set(ev.pion, t - 60);
        if (ev.batiment) delaiObjet.set(ev.batiment, t - 60);
        for (const k of ['dollars', ...DECKS]) if (!delaiRessource.has(`${ev.joueur}:${k}`)) delaiRessource.set(`${ev.joueur}:${k}`, depart);
        break;
      }
      case 'capacite':
        if (ev.source && ev.declencheur !== 'jeu') {
          const s = ev.source;
          a(t, () => { const r = rectDe(app, s, avant); if (r) anneau(r, 'pouvoir'); });
          source = s;
          t += d(220);
        } else if (!ev.source) source = 'sort';
        break;
      case 'deplacement': case 'deplacement_force':
        delaiObjet.set(ev.pion, t);
        t += d(ev.type === 'deplacement' ? 300 : 260);
        break;
      case 'echange_position':
        delaiObjet.set(ev.a, t); delaiObjet.set(ev.b, t);
        t += d(300);
        break;
      case 'invocation':
        delaiObjet.set(ev.pion, t);
        t += d(180);
        break;
      case 'attaque': {
        const de = ev.pion;
        const cible = 'pion' in ev.cible ? ev.cible.pion : ev.cible.batiment;
        // Un geste en 3D remplace l'élan du jeu, s'il en propose un : les dégâts tombent à son coup. La cible éliminée
        // par le coup n'est plus sur la page : on lui donne sa place d'avant.
        const elDe = elementDe(app, de), loc = avant?.locaux?.get(cible);
        const centre = loc ? { x: loc.x + (loc.l ?? 0) / 2, y: loc.y + (loc.h ?? 0) / 2 } : null;
        const degats = degatsDuCoup(evenements, i, de);
        const visee = (): CibleGeste => ({ el: elementDe(app, cible), centre, degats });
        const essai = elDe && gesteAttaque.duree ? gesteAttaque.duree(elDe, visee()) : null;
        if (essai !== null) {
          const l = lent;
          a(t, () => { const x = elementDe(app, de); if (x) gesteAttaque.jouer?.(x, visee(), l); });
          t += d(essai);
        } else {
          a(t, () => attaque(app, avant, de, cible));
          t += d(230);
        }
        source = de;
        break;
      }
      case 'degats': {
        const v = ev.victime;
        const texte = ev.annule ? ev.annule : `${signe(-ev.montant)}`;
        const genre = ev.annule ? 'bouclier' : 'degats';
        const effet = () => {
          const r = rectDe(app, v, avant);
          if (!r) return;
          impact(r, genre);
          secousse(elementDe(app, v), genre);
          texteFlottant(r, texte, genre);
        };
        // Coup direct (attaque, Riposte, explosion, case infectée, piège) : l'effet tombe sur place ; un pouvoir vise.
        if (ev.raison === 'effet' && source && source !== v) viser(v, 'pouvoir', effet);
        else { a(t, effet); t += d(120); }
        break;
      }
      case 'perte_pv': {
        const v = ev.cible;
        a(t, () => { const r = rectDe(app, v, avant); if (r) { secousse(elementDe(app, v), 'degats'); texteFlottant(r, signe(-ev.montant), 'degats'); } });
        t += d(120);
        break;
      }
      case 'soin': {
        const v = ev.cible;
        viser(v, 'soin', () => { const r = rectDe(app, v, avant); if (r) { anneau(r, 'soin'); secousse(elementDe(app, v), 'soin'); texteFlottant(r, `+${ev.montant} PV`, 'soin'); } });
        break;
      }
      case 'stats': {
        const v = ev.cible;
        const parts = [ev.atk ? `${signe(ev.atk)} ATK` : '', ev.pv ? `${signe(ev.pv)} PV` : '', ev.deplacement ? `${signe(ev.deplacement)} dépl.` : '', ev.portee ? `${signe(ev.portee)} portée` : ''].filter(Boolean);
        if (!parts.length) break;
        const negatif = (ev.atk ?? 0) + (ev.pv ?? 0) + (ev.deplacement ?? 0) + (ev.portee ?? 0) < 0;
        viser(v, negatif ? 'malus' : 'pouvoir', () => { const r = rectDe(app, v, avant); if (r) { anneau(r, negatif ? 'malus' : 'bonus'); texteFlottant(r, parts.join(' '), negatif ? 'malus' : 'bonus'); } });
        break;
      }
      case 'mot_cle': {
        const v = ev.cible;
        viser(v, ev.retire ? 'malus' : 'pouvoir', () => { const r = rectDe(app, v, avant); if (r) { anneau(r, ev.retire ? 'malus' : 'bonus'); texteFlottant(r, `${ev.retire ? '−' : '+'} ${ev.mot}`, ev.retire ? 'malus' : 'bonus'); } });
        break;
      }
      case 'infection': {
        const cases = ev.cases;
        a(t, () => {
          for (const c of cases) {
            app.querySelector<HTMLElement>(`.case[data-x="${c.x}"][data-y="${c.y}"]`)?.animate(
              [{ boxShadow: 'inset 0 0 0 100vmax rgba(176, 64, 74, 0.8)' }, { boxShadow: 'inset 0 0 0 100vmax rgba(176, 64, 74, 0)' }], { duration: 900, easing: 'ease-out' });
          }
        });
        t += d(150);
        break;
      }
      case 'piege_declenche': {
        const c = ev.case;
        a(t, () => { const r = rectCase(app, c); if (r) { impact(r, 'piege'); texteFlottant(r, '✸ Piège', 'degats'); } });
        t += d(200);
        break;
      }
      case 'amelioration': {
        const b = ev.batiment;
        a(t, () => { const r = rectDe(app, b, avant); if (r) { anneau(r, 'bonus'); texteFlottant(r, `Niveau ${ev.niveau}`, 'bonus'); } });
        delaiRessource.set(`${ev.joueur}:dollars`, t);
        t += d(150);
        break;
      }
      case 'gain': {
        const k = `${ev.joueur}:${ev.ressource}`;
        if (!delaiRessource.has(k)) delaiRessource.set(k, t);
        if (ev.source && !sourceRessource.has(k)) sourceRessource.set(k, ev.source);
        break;
      }
      case 'elimination':
        mort = Math.max(mort, t);
        t += d(120);
        break;
      default:
        break;
    }
  }

  // Pions et bâtiments : glissement de leur ancienne place à la nouvelle, apparition des nouveaux.
  if (memeEcran) {
    for (const el of app.querySelectorAll<HTMLElement>('.pion[data-uid], .emplacement[data-uid]')) {
      const uid = el.dataset.uid!;
      const r = el.getBoundingClientRect();
      const ancien = avant!.objets.get(uid);
      const delai = delaiObjet.get(uid) ?? 0;
      if (ancien) {
        const l0 = avant!.locaux?.get(uid), l1 = placeLocale(el);
        const dx = l0 && l1 ? l0.x - l1.x : ancien.left - r.left, dy = l0 && l1 ? l0.y - l1.y : ancien.top - r.top;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
          el.animate([{ translate: `${dx}px ${dy}px`, zIndex: 5 }, { translate: '0 0', zIndex: 5 }],
            { duration: d(Math.min(520, 220 + Math.hypot(dx, dy) * 0.5)), delay: delai, easing: 'cubic-bezier(0.25, 0.8, 0.3, 1)', fill: 'backwards' });
        }
      } else if (avant!.objets.size || evenements.length) {
        el.animate([{ scale: 0.2, opacity: 0, filter: 'brightness(2.2)' }, { scale: 1.12, opacity: 1, offset: 0.65 }, { scale: 1, opacity: 1, filter: 'none' }],
          { duration: d(460), delay: delai, easing: 'ease-out', fill: 'backwards' });
      }
    }
    // Main : la carte piochée arrive de son deck, l'éventail se resserre en douceur.
    for (const el of app.querySelectorAll<HTMLElement>('.main-joueur .carte-jeu[data-uid]')) {
      const place = el.parentElement;
      if (!place) continue;
      const uid = el.dataset.uid!;
      const r = place.getBoundingClientRect();
      const ancien = avant!.places.get(uid);
      if (ancien) {
        const dx = ancien.left - r.left, dy = ancien.top - r.top;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) place.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], { duration: 300, easing: 'ease-out' });
        continue;
      }
      const deck = origineCarte.get(uid);
      // La carte vient du deck de son joueur (la pile « à moi » de la colonne de droite).
      const pile = origineCarte.has(uid) ? (app.querySelector('.pile.a-moi') ?? app.querySelector(`.pile.deck-${deck}`))?.getBoundingClientRect() : null;
      const de = pile ? centre(pile) : { x: r.left + r.width / 2, y: innerHeight + r.height };
      const c = centre(r);
      place.animate([
        { translate: `${de.x - c.x}px ${de.y - c.y}px`, scale: 0.35, opacity: 0.2 },
        { translate: '0 0', scale: 1, opacity: 1 },
      ], { duration: 560, delay: 120, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)', fill: 'backwards' });
    }
  }

  // Ressources : la pastille pulse, « +n » ou « −n » s'élève ; un gain venu d'un bâtiment y vole en pièce.
  const av = avant?.vue;
  if (av) {
    for (const j of [0, 1] as IdJoueur[]) {
      const ra = av.joueurs[j], rb = vue.joueurs[j];
      const diffs: [string, number][] = [['dollars', rb.dollars - ra.dollars], ...DECKS.map((d) => [d, rb.faveurs[d] - ra.faveurs[d]] as [string, number])];
      for (const [cle, n] of diffs) {
        if (!n) continue;
        const k = `${j}:${cle}`;
        const delai = delaiRessource.get(k) ?? 0;
        const src = sourceRessource.get(k);
        a(delai, () => {
          // Les ressources sont affichées à droite du plateau, ou dans le portrait sur un écran étroit : celle qui est visible.
          const pastille = [...app.querySelectorAll<HTMLElement>(`[data-joueur="${j}"] .ressource[data-res="${cle}"]`)].find((el) => el.offsetParent !== null);
          if (!pastille) return;
          const arrivee = () => {
            const r = pastille.getBoundingClientRect();
            pastille.animate([{ scale: 1 }, { scale: 1.35, filter: n > 0 ? 'brightness(1.7)' : 'brightness(0.7)', offset: 0.35 }, { scale: 1 }], { duration: 520, easing: 'ease-out' });
            texteFlottant(r, signe(n), n > 0 ? 'gain' : 'perte');
          };
          const de = src && n > 0 ? rectDe(app, src, avant) : null;
          if (de) {
            const piece = calque(`piece res-${cle}`, '', 900);
            const a1 = centre(de), b1 = centre(pastille.getBoundingClientRect());
            Object.assign(piece.style, { left: `${a1.x}px`, top: `${a1.y}px` });
            piece.animate([
              { translate: '-50% -50%', scale: 0.5, opacity: 0 },
              { translate: `calc(-50% + ${(b1.x - a1.x) * 0.3}px) calc(-50% + ${(b1.y - a1.y) * 0.3 - 40}px)`, scale: 1.2, opacity: 1, offset: 0.35 },
              { translate: `calc(-50% + ${b1.x - a1.x}px) calc(-50% + ${b1.y - a1.y}px)`, scale: 0.8, opacity: 1 },
            ], { duration: 650, easing: 'ease-in' });
            setTimeout(arrivee, 640);
          } else arrivee();
        });
      }
    }
  }

  for (const { t: quand, f } of plan) {
    if (quand <= 0) f();
    else setTimeout(f, quand);
  }
  // Fin du dernier geste lancé (le dernier élan dure un peu plus que le pas du plan), ou des éliminations.
  outils.duree = Math.max(t + d(220), mort + (mort ? 900 : 0));
  return mort;
}

/** Le pion attaquant s'élance vers sa cible (corps à corps) ou tire un projectile (à distance). */
function attaque(app: HTMLElement, avant: Instantane | null, de: string, vers: string): void {
  const el = elementDe(app, de);
  const ra = rectDe(app, de, avant), rb = rectDe(app, vers, avant);
  if (!ra || !rb) return;
  const a = centre(ra), b = centre(rb);
  const dx = b.x - a.x, dy = b.y - a.y;
  const contact = Math.hypot(dx, dy) < Math.max(ra.width, ra.height) * 1.6;
  if (contact && el) {
    const l = versLocal(el, dx, dy);
    el.animate([{ translate: '0 0' }, { translate: `${l.dx * 0.38}px ${l.dy * 0.38}px`, offset: 0.45 }, { translate: '0 0' }], { duration: d(260), easing: 'ease-in-out' });
  } else {
    el?.animate([{ scale: 1 }, { scale: 1.1, offset: 0.3 }, { scale: 1 }], { duration: d(240) });
    projectile(ra, rb, 'attaque');
  }
}

type ModeCarte = 'directe' | 'sort' | 'montree' | 'sort_montre';
const DUREES_CARTE: Record<ModeCarte, number> = { directe: 420, sort: 700, montree: 2600, sort_montre: 3400 };

/**
 * La carte jouée vole de la main à sa case (« directe »), au plateau (« sort »), ou, jouée par l'adversaire, de sa
 * main au milieu du plateau où elle se montre avant de rejoindre sa cible (« montree »).
 */
function carteJouee(app: HTMLElement, avant: Instantane | null, ev: Extract<Evenement, { type: 'carte_jouee' }>, outils: OutilsAnimation, mode: ModeCarte): void {
  const table = rectTable(app);
  if (!table) return;
  const dansMain = avant?.main.get(ev.carte.uid);
  const html = dansMain?.html ?? outils.carteHtml(ev.carte);
  if (!html) return;
  const depart = dansMain?.rect ?? app.querySelector('.main-adverse')?.getBoundingClientRect() ?? table;
  const duree = DUREES_CARTE[mode];
  const adverse = mode === 'montree' || mode === 'sort_montre';
  const el = calque(`carte-volante${adverse ? ' adverse' : ''}`, html, duree + 60);
  const carte = el.firstElementChild as HTMLElement | null;
  if (adverse) el.insertAdjacentHTML('afterbegin', `<div class="legende-carte">${outils.legende(ev.joueur, ev.categorie)}</div>`);
  carte?.classList.remove('jouable', 'selection', 'en-main');
  const l = dansMain?.rect.width ?? 150;
  Object.assign(el.style, { width: `${l}px` });
  carte?.style.setProperty('--l', `${l}px`);
  const a = centre(depart), c = centre(table);
  const cible = ev.pion ?? ev.batiment;
  const fin = cible ? rectDe(app, cible, null) : null;
  const f = fin ? centre(fin) : c;
  const echelle = Math.min(1.7, (table.height * 0.55) / (l * 1.4));
  Object.assign(el.style, { left: `${a.x}px`, top: `${a.y}px` });
  const aller = (p: { x: number; y: number }) => `calc(-50% + ${p.x - a.x}px) calc(-50% + ${p.y - a.y}px)`;
  if (mode === 'sort_montre') {
    // Sort adverse : il vient au milieu du plateau, reste lisible, puis se dissout sur place avant son effet.
    el.animate([
      { translate: '-50% -50%', scale: 0.6, opacity: 0.6, rotate: '0deg', filter: 'none' },
      { translate: aller(c), scale: echelle, opacity: 1, rotate: '-2deg', filter: 'none', offset: 0.15 },
      { translate: aller(c), scale: echelle, opacity: 1, rotate: '0deg', filter: 'none', offset: 0.72 },
      { translate: aller(c), scale: echelle * 1.08, opacity: 1, rotate: '0deg', filter: 'brightness(1.8) drop-shadow(0 0 2rem #f4dd96)', offset: 0.82 },
      { translate: aller(c), scale: echelle * 1.25, opacity: 0, rotate: '0deg', filter: 'brightness(2.5) blur(4px)' },
    ], { duration: duree, easing: 'ease-out' });
    return;
  }
  if (mode !== 'montree') {
    el.animate([
      { translate: '-50% -50%', scale: 1, opacity: 1 },
      { translate: aller(mode === 'sort' ? c : f), scale: mode === 'sort' ? 1.2 : 0.5, opacity: 1, offset: 0.6 },
      { translate: aller(mode === 'sort' ? c : f), scale: mode === 'sort' ? 1.4 : 0.2, opacity: 0, filter: 'brightness(2)' },
    ], { duration: duree, easing: 'cubic-bezier(0.3, 0.7, 0.3, 1)' });
    return;
  }
  el.animate([
    { translate: '-50% -50%', scale: 1, opacity: 1, rotate: '0deg' },
    { translate: `calc(-50% + ${c.x - a.x}px) calc(-50% + ${c.y - a.y}px)`, scale: echelle, opacity: 1, rotate: '-2deg', offset: 0.2 },
    { translate: `calc(-50% + ${c.x - a.x}px) calc(-50% + ${c.y - a.y}px)`, scale: echelle, opacity: 1, rotate: '0deg', offset: 0.78 },
    { translate: `calc(-50% + ${f.x - a.x}px) calc(-50% + ${f.y - a.y}px)`, scale: 0.15, opacity: 0, rotate: '0deg' },
  ], { duration: duree, easing: 'cubic-bezier(0.3, 0.7, 0.3, 1)' });
}

const DUREE_DETRUITE = 2600;

/**
 * Main pleine (demande de Julian du 14/12/2026, comme Hearthstone) : la carte qui devait arriver en main sort du deck de
 * son joueur, se montre au milieu du plateau aux deux joueurs, rougit, se consume et part en cendres vers son cimetière.
 */
function carteDetruite(app: HTMLElement, ev: Extract<Evenement, { type: 'carte_detruite' }>, pointDeVue: IdJoueur | null, outils: OutilsAnimation): void {
  const table = rectTable(app);
  const html = outils.carteHtml(ev.carte);
  if (!table || !html) return;
  const mien = ev.joueur === pointDeVue || (pointDeVue === null && ev.joueur === 0);
  const pile = app.querySelector(mien ? '.pile.a-moi' : '.pile.a-lui')?.getBoundingClientRect()
    ?? app.querySelector(mien ? '.main-joueur' : '.main-adverse')?.getBoundingClientRect() ?? table;
  const cimetiere = app.querySelector(`.cimetiere[data-joueur="${ev.joueur}"]`)?.getBoundingClientRect() ?? pile;
  const duree = d(DUREE_DETRUITE);
  const el = calque('carte-volante adverse detruite', html, duree + 60);
  el.insertAdjacentHTML('afterbegin', `<div class="legende-carte">${outils.legendeDetruite?.(ev.joueur) ?? 'Main pleine : carte détruite'}</div>`);
  el.insertAdjacentHTML('beforeend', '<div class="braises" aria-hidden="true"></div>');
  (el.querySelector('.carte-jeu') as HTMLElement | null)?.classList.remove('jouable', 'selection', 'en-main');
  const l = 150;
  el.style.width = `${l}px`;
  const a0 = centre(pile), c = centre(table), f = centre(cimetiere);
  const echelle = Math.min(1.6, (table.height * 0.5) / (l * 1.4));
  Object.assign(el.style, { left: `${a0.x}px`, top: `${a0.y}px` });
  const aller = (p: { x: number; y: number }) => `calc(-50% + ${p.x - a0.x}px) calc(-50% + ${p.y - a0.y}px)`;
  el.animate([
    { translate: '-50% -50%', scale: 0.3, opacity: 0, rotate: '0deg', filter: 'none' },
    { translate: aller(c), scale: echelle, opacity: 1, rotate: '-2deg', filter: 'none', offset: 0.16 },
    { translate: aller(c), scale: echelle, opacity: 1, rotate: '0deg', filter: 'none', offset: 0.55 },
    { translate: aller(c), scale: echelle * 1.03, opacity: 1, rotate: '1deg', filter: 'sepia(1) saturate(2.6) hue-rotate(-25deg) brightness(1.15)', offset: 0.7 },
    { translate: aller(c), scale: echelle * 0.96, opacity: 0.85, rotate: '-1deg', filter: 'sepia(1) saturate(1.5) brightness(.45) contrast(1.4)', offset: 0.82 },
    { translate: aller(f), scale: 0.12, opacity: 0, rotate: '0deg', filter: 'grayscale(1) brightness(.2) blur(3px)' },
  ], { duration: duree, easing: 'ease-in-out' });
  el.querySelector('.braises')?.animate([
    { opacity: 0 }, { opacity: 0, offset: 0.52 }, { opacity: 1, offset: 0.7 }, { opacity: 0.8, offset: 0.82 }, { opacity: 0 },
  ], { duration: duree, easing: 'ease-in-out' });
}

/** Bandeau du début de tour, au milieu de l'écran. */
function banniere(texte: string): void {
  document.querySelector('.anim.banniere')?.remove();
  const el = calque('banniere', `<span>${texte}</span>`, 1700);
  el.animate([
    { opacity: 0, scale: 0.85 },
    { opacity: 1, scale: 1, offset: 0.18 },
    { opacity: 1, scale: 1, offset: 0.75 },
    { opacity: 0, scale: 1.05 },
  ], { duration: 1650, easing: 'ease-out' });
}
