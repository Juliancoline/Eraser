// Tutoriel, première version (21/12/2026) : le guide à l'écran. Il ouvre une partie pilotée (main.ts, « partie
// pilotée ») avec le scénario (scenario.ts), montre une bulle à chaque étape et cercle d'or ce qu'il faut cliquer ou
// regarder ; il ne laisse passer que le coup attendu, joue l'adversaire (son script, puis l'IA des simulations dans la
// partie libre) et réagit à la fin de la partie. Le jeu le charge à part (main.ts, lancerTutorielJeu) : pour un
// nouveau venu avant la connexion, et par « Tutoriel » au menu (22/12/2026) ; l'artefact du tutoriel (outils/tutoriel/)
// l'ouvre aussi, sans les sorties vers le compte.

import { attendreCalme, demarrerPilote, etatPilote, jouerPilote, type Pilote } from '../main.ts';
import { joueurAttendu } from '../../moteur/partie.ts';
import { NOMS_DECKS } from '../../moteur/cartes.ts';
import type { Action, Etat, Evenement, IdJoueur } from '../../moteur/types.ts';
import { contexteIA, prochaineAction } from '../../simulation/partie.ts';
import {
  conforme, DEBUT_LIBRE, DECKS_TUTORIEL, EMPEREUR_ADVERSAIRE, EMPEREUR_JOUEUR, ETAPES, etatPourIA, GRAINE_TUTORIEL, indexChoix,
  NOM_ADVERSAIRE, OPTIONS_TUTORIEL, pionDe, resoudre, type Choix, type Coup, type Etape, type Montrer, type Ref,
} from './scenario.ts';

const pause = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));
const CHAPITRES = ETAPES.filter((e) => e.chapitre).map((e) => e.chapitre!);

// ---------------------------------------------------------------- état du guide

let etape = 0;
/** L'étape en cours vient de recevoir son coup : apres() passe à la suivante. */
let coupFait = false;
let iaEnCours = false;
/** Fin de la partie vue par le guide (victoire, défaite), et message de la partie libre (leurre éliminé…). */
let fin: 'victoire' | 'defaite' | 'nulle' | null = null;
let remarque: string | null = null;
/** Le leurre adverse, noté au début de la partie libre pour reconnaître sa mort. */
let leurreAdverse: string | null = null;
/** Partie libre : pions posés par l'adversaire pendant son tour en cours (il n'en pose qu'un, etatPourIA). */
let pionsAdverses = { tour: -1, n: 0 };
/** La fatigue de l'adversaire (deck vide) a déjà été expliquée. */
let fatigueVue = false;
let replie = false;
/** Numéro de la partie : un script lancé pour une partie abandonnée s'arrête. */
let partie = 0;
const ctxIA = contexteIA(DECKS_TUTORIEL, GRAINE_TUTORIEL);

// ---------------------------------------------------------------- la bulle et le cercle

const racine = document.createElement('div');
racine.id = 'tuto';
racine.innerHTML = '<div class="tuto-voile" hidden></div><div class="tuto-cercle" hidden></div><section class="tuto-bulle" hidden aria-live="polite"></section>';
document.body.append(racine);
const voile = racine.querySelector<HTMLElement>('.tuto-voile')!;
const cercle = racine.querySelector<HTMLElement>('.tuto-cercle')!;
const bulle = racine.querySelector<HTMLElement>('.tuto-bulle')!;
/** Ce que le jeu branche : où mener le joueur à la fin, s'il est visiteur, et noter que le tutoriel a été vu. */
export interface SortiesTutoriel {
  /** Le joueur n'a pas de compte : la fin propose de le créer ou de se connecter. */
  visiteur(): boolean;
  /** Quitte la partie du tutoriel et ouvre cet écran du jeu. */
  vers(ecran: 'inscription' | 'connexion' | 'menu'): void;
}
let sorties: SortiesTutoriel | null = null;

/** Sans sorties (artefact du tutoriel) : un bouton relance le tutoriel une fois quitté. */
let relancer: HTMLButtonElement | null = null;
function boutonRelancer(): HTMLButtonElement {
  if (relancer) return relancer;
  relancer = document.createElement('button');
  relancer.className = 'tuto-relancer';
  relancer.type = 'button';
  relancer.textContent = 'Lancer le tutoriel';
  relancer.hidden = true;
  document.body.append(relancer);
  relancer.addEventListener('click', () => lancerTutoriel());
  return relancer;
}

const enCours = () => !!etatPilote();
const libre = () => etape >= DEBUT_LIBRE;

function chapitreDe(i: number): { n: number; titre: string } {
  let n = 0;
  for (let k = 0; k <= i && k < ETAPES.length; k++) if (ETAPES[k]!.chapitre) n++;
  return { n, titre: CHAPITRES[n - 1] ?? '' };
}

function dessinerBulle(): void {
  if (!enCours() && !fin) { bulle.hidden = true; return; }
  bulle.hidden = false;
  suivreDeNouveau();
  const e = ETAPES[Math.min(etape, ETAPES.length - 1)]!;
  const ch = chapitreDe(etape);
  const puces = CHAPITRES.map((_, k) => `<i class="${k + 1 < ch.n ? 'fait' : k + 1 === ch.n ? 'courant' : ''}"></i>`).join('');
  let corps: string, boutons = '';
  if (fin) { bulle.hidden = true; return; }
  if (libre()) {
    corps = replie ? '<h2>Trouvez le vrai Empereur</h2>' : `<h2>${e.titre ?? ''}</h2><p>${remarque ?? e.texte}</p>`;
    boutons = `<button class="bouton petit" data-tuto="replier">${replie ? 'Déplier' : 'Replier'}</button>`;
  } else {
    corps = `<h2>${e.titre ?? ''}</h2><p>${e.texte}</p>`;
    if (!e.attendu && !e.adversaire) boutons = '<button class="bouton principal" data-tuto="continuer">Continuer ›</button>';
    else if (e.adversaire) boutons = '<span class="tuto-attente">L\'adversaire joue…</span>';
  }
  bulle.className = `tuto-bulle${libre() && !fin ? ' libre' : ''}${fin ? ' fin' : ''}${replie && libre() && !fin ? ' replie' : ''}`;
  bulle.innerHTML = `<header><span class="tuto-chapitre">${fin ? 'Tutoriel' : `${ch.n} · ${ch.titre}`}</span><span class="tuto-puces">${puces}</span></header>
    <div class="tuto-corps">${corps}</div>${boutons ? `<footer>${boutons}</footer>` : ''}`;
}

bulle.addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-tuto]');
  if (!b) return;
  switch (b.dataset.tuto) {
    case 'continuer': avancer(); break;
    case 'replier': replie = !replie; dessinerBulle(); break;
    case 'recommencer': lancerTutoriel(); break;
    case 'fermer': fin = null; dessinerBulle(); break;
    case 'inscription': case 'connexion': case 'menu': {
      const vers = b.dataset.tuto;
      partie++; fin = null; bulle.hidden = true;
      sorties?.vers(vers);
      break;
    }
  }
});

// ---------------------------------------------------------------- ce qu'il faut montrer

const table = (sel: string) => document.querySelector<HTMLElement>(`.table ${sel}`);
const visible = (el: Element | null): el is HTMLElement => !!el && (el as HTMLElement).getClientRects().length > 0;

function elementRef(e: Etat, r: Ref): HTMLElement | null {
  const uid = pionDe(e, r);
  if (!uid) return null;
  return 'batiment' in r ? table(`.emplacement[data-uid="${uid}"]`) : table(`.pion[data-uid="${uid}"]`);
}
const elementCase = (c: { x: number; y: number }) => table(`[data-action="case"][data-x="${c.x}"][data-y="${c.y}"]`);
const elementCarte = (e: Etat, modele: string) => {
  const uid = e.joueurs[0].main.find((k) => k.modele === modele)?.uid;
  return uid ? document.querySelector<HTMLElement>(`.main-joueur [data-uid="${uid}"]`) : null;
};
/** Un bouton de choix visible dont le libellé est celui-là (choix d'une divinité, d'une visée). */
const boutonChoix = (libelle: string) => [...document.querySelectorAll<HTMLElement>('[data-action="choisir"]')].find((b) => visible(b) && b.textContent?.trim() === libelle) ?? null;

function elementChoix(e: Etat, c: Choix): HTMLElement | null {
  if ('deck' in c) return boutonChoix(NOMS_DECKS[c.deck]);
  if ('case' in c) return elementCase(c.case);
  return elementRef(e, c.cible);
}

function elementMontre(e: Etat, m: Montrer): HTMLElement | null {
  if ('element' in m) return document.querySelector<HTMLElement>(m.element);
  if ('ref' in m) return elementRef(e, m.ref);
  if ('case' in m) return elementCase(m.case);
  if ('emplacement' in m) return table(`.emplacement[data-joueur="${m.emplacement.joueur}"][data-colonne="${m.emplacement.colonne}"]`);
  return elementCarte(e, m.carte);
}

function elementAttendu(e: Etat, c: Coup): HTMLElement | null {
  switch (c.type) {
    case 'placer_empereurs': return elementCase(document.querySelector('.table .pion.provisoire') ? c.faux : c.vrai);
    case 'mulligan': return document.querySelector<HTMLElement>('[data-action="mulligan"]');
    case 'passer': return document.querySelector<HTMLElement>('.bouton-tour');
    case 'jouer_carte': {
      // La carte lue en grand : son bouton « Poser… » ou « Jouer ce sort ».
      const poser = [...document.querySelectorAll<HTMLElement>('[data-action="choisir-carte"], [data-action="jouer-carte"], [data-action="jouer-sort"]')].find(visible);
      if (poser) return poser;
      const choisie = document.querySelector('.main-joueur .selection');
      if (choisie && c.case) return elementCase(c.case);
      if (choisie && c.colonne !== undefined) return table(`.emplacement[data-joueur="0"][data-colonne="${c.colonne}"]`);
      return elementCarte(e, c.carte);
    }
    case 'deplacer': {
      const uid = pionDe(e, c.pion);
      return document.querySelector(`.table .pion.selection[data-uid="${uid}"]`) ? elementCase(c.vers) : elementRef(e, c.pion);
    }
    case 'attaquer': {
      const uid = pionDe(e, c.pion);
      return document.querySelector(`.table .pion.selection[data-uid="${uid}"]`) ? elementRef(e, c.cible) : elementRef(e, c.pion);
    }
    case 'activer': {
      const choix = c.choix && elementChoix(e, c.choix);
      if (visible(choix ?? null)) return choix!;
      const bouton = [...document.querySelectorAll<HTMLElement>('[data-action="activer"]')].find(visible);
      return bouton ?? elementRef(e, c.source);
    }
    case 'choisir': return elementChoix(e, c.choix);
    case 'ameliorer': {
      const bouton = [...document.querySelectorAll<HTMLElement>('[data-action="ameliorer"]')].find(visible);
      return bouton ?? elementRef(e, c.batiment);
    }
  }
}

/** Un élément qu'une surcouche ouverte (main de départ, choix, fin) recouvre : ni cercle ni voile dessus. */
function recouvert(el: HTMLElement): boolean {
  const s = document.querySelector('#app .surcouche');
  return !!s && !s.contains(el);
}

function cibleCourante(): { el: HTMLElement; voile: boolean } | null {
  const e = etatPilote();
  if (!e || fin || libre()) return null;
  const et = ETAPES[etape]!;
  const el = et.attendu ? elementAttendu(e, et.attendu) : et.montrer ? elementMontre(e, et.montrer) : null;
  if (!visible(el) || recouvert(el)) return null;
  return { el, voile: !et.attendu };
}

/** Ce que la bulle ne doit pas couvrir : les cartes d'une surcouche (main de départ, choix de cartes), la main levée. */
function obstacles(): DOMRect[] {
  return [...document.querySelectorAll<HTMLElement>('#app .surcouche .carte-jeu, #app .surcouche [data-action="mulligan"], #app .surcouche [data-action="choisir"]')]
    .filter(visible).map((x) => x.getBoundingClientRect());
}
const recouvrement = (a: { x: number; y: number; w: number; h: number }, b: DOMRect) =>
  Math.max(0, Math.min(a.x + a.w, b.right) - Math.max(a.x, b.left)) * Math.max(0, Math.min(a.y + a.h, b.bottom) - Math.max(a.y, b.top));

/**
 * Où la bulle peut se ranger : le bas de la colonne de l'adversaire (au-dessus du bouton du tour), puis le bas de la
 * vôtre, à 12 px du bord de l'écran et 40 px du plateau. Rien si les colonnes sont masquées ou trop étroites.
 */
function colonnes(): { x: number; w: number; bas: number }[] {
  const res: { x: number; w: number; bas: number }[] = [];
  for (const j of ['1', '0']) {
    const col = document.querySelector<HTMLElement>(`.cote-joueur[data-joueur="${j}"]`);
    if (!visible(col)) continue;
    const k = col.getBoundingClientRect();
    const gauche = j === '0' ? k.left + 12 : k.left + 40, droite = j === '0' ? k.right - 40 : k.right - 12;
    if (droite - gauche < 260) continue;
    let bas = Math.min(k.bottom, innerHeight) - 16;
    const bouton = document.querySelector<HTMLElement>('.bouton-tour');
    if (visible(bouton)) {
      const b = bouton.getBoundingClientRect();
      if (b.left < droite && b.right > gauche && b.top < bas) bas = Math.min(bas, b.top - 14);
    }
    res.push({ x: gauche, w: droite - gauche, bas });
  }
  return res;
}

// Le cercle et la bulle suivent leur cible à chaque image (la caméra 3D, la main qui se lève, les animations), tant
// que la bulle est montrée : cachée, la boucle s'arrête (elle tournait sans fin, au menu compris), et la bulle qui
// réapparaît la relance (suivreDeNouveau).
let derniere = '';
let boucleSuivi = 0;
function suivreDeNouveau(): void {
  if (!boucleSuivi) boucleSuivi = requestAnimationFrame(suivre);
}
function suivre(): void {
  boucleSuivi = 0;
  if (bulle.hidden) { cercle.hidden = true; voile.hidden = true; return; }
  boucleSuivi = requestAnimationFrame(suivre);
  // Un panneau de la partie (Options, Règles, cimetière…) ouvert par-dessus : la bulle s'efface le temps qu'il reste.
  const panneau = document.querySelector('#app .panneau-partie') !== null;
  bulle.classList.toggle('sous-panneau', panneau);
  if (panneau) { cercle.hidden = true; voile.hidden = true; return; }
  const c = cibleCourante();
  const r = c?.el.getBoundingClientRect();
  const W = innerWidth, H = innerHeight;
  const obs = obstacles();
  // Rangée dans une colonne des joueurs (demande de Julian du 22/12/2026 : « certaines fenêtres se mettent devant le
  // plateau et gênent le nouveau joueur ») : la bulle prend la largeur de la colonne, puis se pose en bas de celle de
  // l'adversaire (au-dessus de « Fin du tour »), sinon de la vôtre, là où elle ne couvre ni la cible ni les cartes
  // d'une surcouche. Sur un écran étroit (colonnes masquées), elle se pose près de la cible comme avant.
  const cols = colonnes();
  bulle.classList.toggle('rangee', cols.length > 0);
  bulle.style.width = cols.length ? `${Math.round(cols[0]!.w)}px` : '';
  const bw = bulle.offsetWidth, bh = bulle.offsetHeight;
  let x: number, y: number;
  const borne = (v: number, max: number) => Math.max(8, Math.min(max - 8, v));
  const rangee = cols.map((k) => ({ x: k.x, y: k.bas - bh })).find((p) => {
    const boite = { x: p.x, y: p.y, w: bw, h: bh };
    return p.y >= 8 && (!r || recouvrement(boite, r) === 0) && obs.every((o) => recouvrement(boite, o) === 0);
  });
  if (rangee) {
    x = rangee.x; y = rangee.y;
  } else if (r) {
    const m = 18;
    // À droite, à gauche, au-dessus ou au-dessous de la cible, ramenée dans l'écran ; on garde la place qui ne couvre ni
    // la cible ni les cartes d'une surcouche, puis la plus large.
    const places = [
      { x: r.right + m, y: borne(r.top + r.height / 2 - bh / 2, H - bh), libre: W - r.right },
      { x: r.left - m - bw, y: borne(r.top + r.height / 2 - bh / 2, H - bh), libre: r.left },
      { x: borne(r.left + r.width / 2 - bw / 2, W - bw), y: r.top - m - bh, libre: r.top * (bw / bh) },
      { x: borne(r.left + r.width / 2 - bw / 2, W - bw), y: r.bottom + m, libre: (H - r.bottom) * (bw / bh) },
      // Loin de la cible, en haut de l'écran : seulement si les autres places couvrent des cartes.
      { x: W / 2 - bw / 2, y: 8, libre: -1 },
    ].map((p) => {
      const boite = { x: p.x, y: p.y, w: bw, h: bh };
      const dedans = p.x >= 8 && p.x + bw <= W - 8 && p.y >= 8 && p.y + bh <= H - 8;
      return { ...p, cout: (dedans ? 0 : 1e9) + recouvrement(boite, r) * 4 + obs.reduce((t, o) => t + recouvrement(boite, o), 0) };
    });
    const p = places.sort((a, b) => a.cout - b.cout || b.libre - a.libre)[0]!;
    x = p.x; y = p.y;
  } else if (obs.length && !fin) {
    // Pas de cible, mais une surcouche : au-dessus de ses cartes (sur son titre), sinon en haut de l'écran.
    const haut = Math.min(...obs.map((o) => o.top));
    x = W / 2 - bw / 2; y = haut - bh - 12 >= 8 ? haut - bh - 12 : 8;
  } else if (libre() && !fin) {
    // Écran étroit : en bas à gauche.
    x = 16; y = H - bh - 16;
  } else {
    x = W / 2 - bw / 2; y = fin ? H / 2 - bh / 2 : 72;
  }
  x = Math.max(8, Math.min(W - bw - 8, x)); y = Math.max(8, Math.min(H - bh - 8, y));
  const cle = `${Math.round(x)},${Math.round(y)},${r ? [r.left, r.top, r.width, r.height].map(Math.round).join(',') : ''},${c?.voile}`;
  if (cle === derniere) return;
  derniere = cle;
  bulle.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  cercle.hidden = !r;
  voile.hidden = !(r && c?.voile);
  if (r) {
    const rond = c!.el.matches('.pion') ;
    const pad = rond ? 6 : 5;
    const s = cercle.style;
    s.transform = `translate(${Math.round(r.left - pad)}px, ${Math.round(r.top - pad)}px)`;
    s.width = `${Math.round(r.width + pad * 2)}px`; s.height = `${Math.round(r.height + pad * 2)}px`;
    s.borderRadius = rond ? '50%' : '8px';
    const v = voile.style;
    v.transform = s.transform; v.width = s.width; v.height = s.height; v.borderRadius = s.borderRadius;
  }
}

// ---------------------------------------------------------------- les étapes

function avancer(): void {
  etape++;
  coupFait = false;
  remarque = null;
  entrer();
}

function entrer(): void {
  dessinerBulle();
  derniere = '';
  const e = ETAPES[etape];
  if (!e) return;
  if (e.adversaire) void jouerScript(e.adversaire);
  if (e.libre) {
    const s = etatPilote();
    leurreAdverse = s ? pionDe(s, { empereur: 'faux', joueur: 1 }) : null;
    void tourIA();
  }
}

async function jouerScript(coups: Coup[]): Promise<void> {
  const n = partie;
  for (const c of coups) {
    await attendreCalme();
    await pause(450);
    if (n !== partie) return;
    const e = etatPilote();
    if (!e) return;
    const a = resoudre(e, 1, c);
    if (!a || !jouerPilote(a)) { console.warn('Tutoriel : coup de l\'adversaire impossible', c); continue; }
    if (c.type === 'activer' && c.choix) {
      await attendreCalme();
      const s = etatPilote();
      if (s?.decision) {
        await pause(400);
        jouerPilote({ type: 'choisir', joueur: 1, option: Math.max(0, indexChoix(s.decision.options, s, c.choix)) });
      }
    }
  }
  await attendreCalme();
  if (n === partie) avancer();
}

/** Partie libre : l'IA des simulations joue l'adversaire, une action à la fois, tant que c'est à lui. */
async function tourIA(): Promise<void> {
  if (iaEnCours) return;
  iaEnCours = true;
  const n = partie;
  let tour = -1;
  try {
    for (let garde = 0; garde < 300; garde++) {
      await attendreCalme();
      await pause(380);
      const e = etatPilote();
      if (n !== partie || !e || e.resultat || joueurAttendu(e) !== 1) break;
      if (e.tour !== tour) { tour = e.tour; ctxIA.essais = 0; }
      let a: Action;
      const poses = pionsAdverses.tour === e.tour ? pionsAdverses.n : 0;
      try { a = prochaineAction(etatPourIA(e, poses), 1, ctxIA); } catch { a = { type: 'passer', joueur: 1 }; }
      if (!jouerPilote(a) && !jouerPilote({ type: 'passer', joueur: 1 })) break;
    }
  } finally {
    iaEnCours = false;
  }
}

// ---------------------------------------------------------------- le pilote

function refus(et: Etape | undefined): string {
  if (!et) return 'Le tutoriel est terminé.';
  if (et.adversaire) return 'Patience : c\'est au tour de l\'adversaire.';
  if (!et.attendu) return 'Lisez la bulle, puis cliquez « Continuer ».';
  return 'Pas tout de suite : suivez la bulle, ce qu\'il faut faire est cerclé d\'or.';
}

const pilote: Pilote = {
  adversaire: NOM_ADVERSAIRE,
  quitterLibelle: 'Quitter le tutoriel',
  sansGain: 'Tutoriel : partie d\'entraînement.',
  autoriser(a: Action, e: Etat): string | null {
    if (a.type === 'renoncer' || a.type === 'piocher') return null;
    if (libre()) return null;
    const et = ETAPES[etape];
    if (et?.attendu && !coupFait && conforme(a, e, et.attendu)) { coupFait = true; return null; }
    return refus(et);
  },
  refuse: () => { coupFait = false; },
  apres(e: Etat, evenements: Evenement[], joueur: IdJoueur): void {
    if (joueur === 0 && coupFait && !libre()) { avancer(); return; }
    if (!libre()) return;
    const fini = evenements.find((v) => v.type === 'fin_partie');
    if (fini && fini.type === 'fin_partie') {
      // La fin du tutoriel est écrite sur l'écran de fin lui-même (pilote.fin) : plus de bulle par-dessus.
      fin = fini.resultat.vainqueur === 0 ? 'victoire' : fini.resultat.vainqueur === 1 ? 'defaite' : 'nulle';
      bulle.hidden = true;
      return;
    }
    for (const v of evenements) {
      if (v.type !== 'carte_jouee' || v.joueur !== 1 || v.categorie !== 'Pion') continue;
      pionsAdverses = pionsAdverses.tour === e.tour ? { tour: e.tour, n: pionsAdverses.n + 1 } : { tour: e.tour, n: 1 };
    }
    if (!fatigueVue && evenements.some((v) => v.type === 'degats' && v.raison === 'fatigue')) {
      fatigueVue = true;
      remarque = `<b>Son deck est vide.</b> Un joueur qui ne peut plus piocher subit la <b>fatigue</b> : au début de chacun de ses tours, tous ses pions et ses Empereurs perdent 1 PV, puis 2, puis 4… Le Culte s'épuise : achevez-le.`;
      replie = false;
      dessinerBulle();
    }
    if (leurreAdverse && evenements.some((v) => v.type === 'elimination' && v.victime === leurreAdverse)) {
      remarque = `<b>C'était le leurre !</b> Le Faux-Empereur tombe sans rien changer… sauf que vous savez maintenant où est le vrai. Finissez-en.`;
      replie = false;
      leurreAdverse = null;
      dessinerBulle();
    }
    if (joueurAttendu(e) === 1 && !e.resultat) void tourIA();
  },
  rendu: () => { derniere = ''; if (bulle.hidden && !fin) dessinerBulle(); },
  // Pendant les étapes guidées, la carte du survol prolongé cachait la case ou la cible cerclée d'or (22/12/2026).
  sansSurvolLong: () => !libre(),
  quitter: () => {
    partie++; fin = null; bulle.hidden = true;
    if (!sorties) boutonRelancer().hidden = false;
  },
  // L'écran de fin (22/12/2026, d'après une capture de Julian : la bulle de fin couvrait le bilan) : une phrase à la
  // place des gains, et les suites à la place de la revanche et du menu.
  fin: (vainqueur) => {
    const texte = vainqueur === 0
      ? 'Vous savez jouer à ERASER. À découvrir ensuite : vos <b>decks</b>, les <b>mots-clés</b>, les <b>pièges</b>, les <b>quêtes</b> et des adversaires en ligne.'
      : vainqueur === 1 ? 'Votre vrai Empereur est tombé : protégez-le, il ne se remplace pas. Une autre partie ?'
        : 'Les deux vrais Empereurs sont tombés en même temps.';
    const visiteur = sorties?.visiteur() ?? false;
    return {
      texte: visiteur ? `${texte} Créez votre compte pour recevoir votre <b>deck de départ</b>.` : texte,
      actions: !sorties ? [{ libelle: 'Recommencer le tutoriel', vers: 'recommencer' }]
        : visiteur ? [{ libelle: 'Créer mon compte', vers: 'inscription' }, { libelle: 'Se connecter', vers: 'connexion' }, { libelle: 'Recommencer', vers: 'recommencer' }]
          : [{ libelle: 'Menu principal', vers: 'menu' }, { libelle: 'Recommencer', vers: 'recommencer' }],
    };
  },
  finAction: (vers) => {
    if (vers === 'recommencer') { lancerTutoriel(); return; }
    partie++; fin = null; bulle.hidden = true;
    if (vers === 'inscription' || vers === 'connexion' || vers === 'menu') sorties?.vers(vers);
  },
};

/** Ouvre (ou rouvre) la partie du tutoriel, après l'écran d'arrivée ; le jeu donne ses sorties (une fois suffit). */
export function lancerTutoriel(s?: SortiesTutoriel): void {
  if (s) sorties = s;
  partie++;
  etape = 0; coupFait = false; fin = null; remarque = null; replie = false; leurreAdverse = null;
  pionsAdverses = { tour: -1, n: 0 }; fatigueVue = false;
  if (relancer) relancer.hidden = true;
  demarrerPilote(GRAINE_TUTORIEL, OPTIONS_TUTORIEL, pilote, {
    num: 'I', mode: 'Tutoriel', statut: 'Préparation du plateau',
    moi: { lab: 'Vous', nom: 'La Garde', sous: 'Tutoriel', emp: EMPEREUR_JOUEUR },
    adv: { lab: 'Adversaire', nom: NOM_ADVERSAIRE, sous: 'Héra', emp: EMPEREUR_ADVERSAIRE },
  });
  entrer();
}
