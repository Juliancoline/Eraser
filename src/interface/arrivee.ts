// Arrivée sur le plateau, retour au menu et fin de partie (consignes d'Eliot du 19/12/2026, dossier
// « ERASER-interface ») : les mêmes deux moitiés d'écran, coupées par la couture d'or, chacune avec l'Empereur d'un
// joueur.
//
// - L'arrivée est l'écran de chargement : les moitiés se referment, la partie se prépare dessous, et elles ne
//   s'écartent sur le plateau qu'une fois la partie prête, au moins 1,5 seconde après le début.
// - Le retour au menu montre l'écran de chargement du menu (« La couture »), depuis le 21/12/2026.
// - La fin de partie pose les deux Empereurs de part et d'autre du fil d'or (le vaincu en gris), le bilan, les pièces
//   d'or de la partie et la suite (revanche, changer de deck, menu).
//
// Rien ici ne touche la partie : main.ts dit quoi montrer et quand la partie est prête. Style : menu.css (.zp, .zf).

import { MODELES } from '../moteur/cartes.ts';
import { echapper } from './carte.ts';
import { illustrationDe } from './illustrations.ts';
import { animationsPermises } from './options.ts';
import { figerChargement, fondreChargement, htmlChargement } from './chargement.ts';

/** Un joueur sur l'écran d'arrivée : libellé, nom, ligne du dessous, Empereur (caché : un « ? »). */
export interface JoueurArrivee { lab: string; nom: string; sous: string; emp: string | null; cache?: boolean }

/** Ce que l'arrivée montre ; gardé pour le retour au menu et la fin de partie. */
export interface DonneesArrivee {
  /** Numéro de la porte de Jouer (I à IV). */
  num: string;
  /** « Contre l'ordinateur · Normal »… */
  mode: string;
  /** Sous le « contre » : « Préparation du plateau », « Reprise de la partie »… */
  statut: string;
  moi: JoueurArrivee;
  adv: JoueurArrivee;
  /** La partie se joue seul, les deux camps sur le même écran. */
  solo?: boolean;
}

const attendre = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function moitie(c: JoueurArrivee, cote: 'g' | 'd', extra: string): string {
  const image = c.emp && !c.cache ? illustrationDe(c.emp) : undefined;
  return `<div class="zp-m zp-${cote}"><div class="zp-im${image ? '' : ' zp-inc'}"${image ? ` style="background-image:url('${image}')"` : ''}>${image ? '' : '<span aria-hidden="true">?</span>'}</div><i class="zp-voile"></i>
 <div class="zp-id"><span class="zp-lab">${echapper(c.lab)}</span><b>${echapper(c.nom)}</b><em>${echapper(c.sous)}</em></div>${extra}</div>`;
}

function htmlArrivee(d: DonneesArrivee): string {
  return `${moitie(d.moi, 'g', `<p class="zp-mode"><span>${d.num}</span>${echapper(d.mode)}</p>`)}${moitie(d.adv, 'd', '<p class="zp-marque">ERASER <span>Game Card</span></p>')}
 <i class="zp-cou"></i><i class="zp-cou zp-prog"></i>
 <div class="zp-contre"><span>contre</span></div>
 <p class="zp-statut">${echapper(d.statut)}</p>`;
}

function voile(d: DonneesArrivee, classe: string): HTMLElement {
  const o = document.createElement('div');
  o.className = `zp ${classe}`;
  o.setAttribute('role', 'status');
  o.setAttribute('aria-label', d.statut);
  o.innerHTML = htmlArrivee(d);
  document.body.append(o);
  return o;
}

let occupe = false;

/** Une arrivée ou un retour se joue (les clics de la page attendent). */
export const transitionEnCours = (): boolean => occupe;

/**
 * Arrivée sur le plateau : `demarrer` ouvre la partie (sous le voile), `prete` dit quand le plateau est là (au plus
 * 20 secondes d'attente : au-delà, ou si la partie n'a pas pu s'ouvrir, les moitiés s'écartent quand même).
 * `quandPrete` peut mettre à jour le voile (pseudo de l'ami arrivé) juste avant qu'il s'ouvre.
 */
export async function lancerArrivee(d: DonneesArrivee, demarrer: () => void | Promise<void>, prete: () => boolean, quandPrete?: (voile: HTMLElement) => void): Promise<void> {
  if (occupe) { await demarrer(); return; }
  occupe = true;
  const lent = animationsPermises();
  const o = voile(d, 'zp-arrive');
  try {
    await attendre(lent ? 760 : 60);
    const debut = Date.now();
    await demarrer();
    for (let i = 0; i < 400 && !prete(); i++) await attendre(50);
    await attendre(Math.max(0, (lent ? 1500 : 100) - (Date.now() - debut)));
    quandPrete?.(o);
    o.classList.add('zp-part');
    await attendre(lent ? 1100 : 10);
  } finally {
    o.remove();
    occupe = false;
  }
}

/**
 * Retour au menu (ou à une table de « Jouer ») : plus les deux moitiés de l'arrivée, qui faisaient croire à l'entrée
 * d'une nouvelle partie (demande de Julian du 21/12/2026), mais l'écran de chargement du menu, « La couture »
 * (chargement.ts) : il se pose en fondu sur le plateau, `suite` prépare l'écran suivant dessous, le fil finit sa course
 * sur la couture et le tout se fond dans le menu. `statut` est écrit en bas à gauche.
 */
export async function lancerRetour(statut: string, suite: () => void): Promise<void> {
  if (occupe) { suite(); return; }
  occupe = true;
  const lent = animationsPermises();
  const hote = document.createElement('div');
  hote.innerHTML = htmlChargement(statut);
  const ecran = hote.firstElementChild as HTMLElement;
  ecran.classList.add('zch-retour');
  document.body.append(ecran);
  try {
    if (lent) await ecran.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: 'ease-out', fill: 'both' }).finished.catch(() => undefined);
    suite();
    await attendre(lent ? 520 : 10);
    const app = document.getElementById('app');
    const fige = app ? figerChargement(ecran) : null;
    if (app && fige) fondreChargement(app, fige);
    else ecran.remove();
  } finally {
    occupe = false;
  }
}

/** La ligne du dessous d'un joueur : « La Garde des Hommes · Filitus - Vie Éternelle ». */
export function sousDeck(nom: string | null | undefined, empereur: string | null | undefined): string {
  const e = empereur ? MODELES.get(empereur)?.nom : undefined;
  return [nom ?? '', e ?? ''].filter(Boolean).join(' · ');
}

// ---------------------------------------------------------------- fin de partie

/** Un joueur sur l'écran de fin : à gauche vous (ou le joueur 1), à droite l'adversaire. */
export interface JoueurFin { lab: string; nom: string; deck: string; emp: string | null; empNom: string }

export interface DonneesFinScene {
  issue: 'victoire' | 'defaite' | 'nulle' | 'neutre';
  titre: string;
  texte: string;
  tours: number;
  pionsElimines: number;
  cartesJouees: number;
  /** [gauche, droite]. */
  joueurs: [JoueurFin, JoueurFin];
  /** 0 : le joueur de gauche a gagné ; 1 : celui de droite ; null : partie nulle (les deux en gris). */
  vainqueur: 0 | 1 | null;
  /** Les pièces d'or gagnées ; null : la partie n'en rapporte pas (`sansGain` dit pourquoi) ; undefined : sans objet. */
  gain?: { montant: number; detail: string } | null;
  sansGain?: string;
  /** Intitulé de la section des gains (« Pièces d'or »). */
  monnaie?: string;
  revanche: boolean;
  /** « Changer de deck » mène à cet écran ; null : pas de bouton. */
  changerDeck: string | null;
  /** Le choix du deck de la revanche, posé par-dessus l'écran de fin (vide : fermé). */
  choixRevanche?: string;
  /** Fin du tutoriel (22/12/2026) : sa phrase à la place des gains, et ses suites à la place de la revanche et du menu. */
  tutoriel?: FinTutoriel;
}

/** Ce que le tutoriel met sur l'écran de fin ; `vers` : inscription, connexion, menu ou recommencer. */
export interface FinTutoriel { texte: string; actions: { libelle: string; vers: string }[] }

/** Abscisse du fil d'or de la fin, à la hauteur y (sur 900). */
const xFil = (y: number) => (1077.7 - 0.3307 * y).toFixed(1);

function panneau(c: JoueurFin, classe: string, i: number): string {
  const image = c.emp ? illustrationDe(c.emp) : undefined;
  const fond = image ? ` style="background-image:url('${image}')"` : '';
  return `<div class="zf-pan zf-p${i}${classe}"><div class="zf-im"${fond}></div><div class="zf-im zf-gris"${fond}></div></div>
 <div class="zf-cap zf-c${i}"><span>${echapper(c.lab)}</span><b>${echapper(c.nom)}</b><em>${echapper(c.deck)}</em><small>${echapper(c.empNom)}</small></div>`;
}

const actionFin = (texte: string, action: string, attributs = '', leger = false) =>
  `<button type="button" class="zf-act${leger ? ' l' : ''}" data-action="${action}"${attributs}><b>${texte}</b><u aria-hidden="true">›</u></button>`;

/**
 * Taille du titre de la fin : 118 unités pour « Victoire » ou « Défaite » ; plus petit pour un titre plus long (« Partie
 * nulle », « Joueur 2 l'emporte » en « Jouer seul »), qui sortait de l'écran. Il reste environ 480 unités entre le fil
 * d'or et le bord, et une lettre de ces capitales fait à peu près une demi-hauteur de police.
 */
function tailleTitre(titre: string): string {
  const taille = Math.min(118, Math.floor(940 / Math.max(1, titre.length)));
  return taille < 118 ? ` style="font-size:calc(${taille} * var(--q))"` : '';
}

/** L'écran de fin, posé dans la surcouche de la partie. */
export function htmlFin(d: DonneesFinScene): string {
  let rang = 0;
  const section = (y: number, libelle: string, html: string, principal = false) =>
    `<section class="zf-s" style="top:calc(${y} * var(--q));left:calc(${xFil(y)} * var(--q));--i:${rang++}">${libelle ? `<h3 class="zf-lab${principal ? ' p' : ''}"><i></i>${libelle}</h3>` : ''}${html}</section>`;
  const v = d.vainqueur;
  const panneaux = ([0, 1] as const).map((i) => panneau(d.joueurs[i], v === null ? ' zf-vaincu' : i === v ? ' zf-gagne' : ' zf-vaincu', i)).join('');
  const chiffres: [number, string][] = [
    [d.tours, d.tours > 1 ? 'Tours' : 'Tour'],
    [d.pionsElimines, d.pionsElimines > 1 ? 'Pions éliminés' : 'Pion éliminé'],
    [d.cartesJouees, d.cartesJouees > 1 ? 'Cartes jouées' : 'Carte jouée'],
  ];
  const gain = d.gain
    ? `<p class="zf-gain"><i aria-hidden="true"></i><b>+${d.gain.montant}</b><span>${echapper(d.gain.detail)}</span></p>`
    : d.gain === null ? `<p class="zf-sans">${echapper(d.sansGain ?? 'Cette partie ne rapporte rien.')}</p>` : '';
  const t = d.tutoriel;
  const suite = t ? `${t.actions[0] ? actionFin(echapper(t.actions[0].libelle), 'tutoriel-fin', ` data-vers="${t.actions[0].vers}"`) : ''}<div class="zf-duo">${t.actions.slice(1).map((a) => actionFin(echapper(a.libelle), 'tutoriel-fin', ` data-vers="${a.vers}"`, true)).join('')}</div>`
    : `${d.revanche ? actionFin('Revanche', 'revanche') : ''}<div class="zf-duo">${d.changerDeck ? actionFin('Changer de deck', 'changer-deck', ` data-ecran="${d.changerDeck}"`, true) : ''}${actionFin('Menu principal', 'menu-principal', '', true)}</div>`;
  return `<section class="zf zf-${d.issue}" aria-labelledby="zf-titre"><div class="zf-scene">${panneaux}<i class="zf-fil"></i>
 ${section(64, 'Fin de partie', `<h2 class="zf-titre"${tailleTitre(d.titre)} id="zf-titre">${echapper(d.titre)}</h2><p class="zf-texte">${echapper(d.texte)}</p>`, true)}
 ${section(350, 'Bilan', `<dl class="zf-ch">${chiffres.map(([n, l]) => `<div><dt>${l}</dt><dd>${n}</dd></div>`).join('')}</dl>`)}
 ${t ? section(500, 'Tutoriel', `<p class="zf-sans zf-tuto">${t.texte}</p>`) : section(500, d.gain === undefined ? '' : echapper(d.monnaie ?? 'Pièces d\'or'), gain)}
 ${section(640, 'Suite', suite, true)}
 <button type="button" class="zf-voir" data-action="masquer-surcouche">Voir le plateau</button></div>${d.choixRevanche ?? ''}</section>`;
}
