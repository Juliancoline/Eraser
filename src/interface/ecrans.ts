// Écrans hors partie, selon la direction artistique « encre et parchemin » (docs/direction-artistique, maquettes 16 à
// 22) : menu principal, jouer seul, salon d'une partie en ligne, rejoindre, fin de partie, livret de règles, options
// (la Collection et les decks sont dans mes-decks.ts) ; les écrans de compte
// (connexion, inscription, choix du deck de départ…) viennent de compte.ts, qui impose la connexion avant tout. Ce fichier rend du HTML et tient l'état propre à ces écrans (écran courant, chapitre
// du livret, code en cours de saisie) ; main.ts l'insère dans la page et lui transmet les
// clics et les saisies. Les actions qui touchent la partie (créer, rejoindre, charger…) sont seulement émises ici,
// par un attribut data-action que main.ts traite. Style : ecrans.css.

import { MODELES } from '../moteur/cartes.ts';
import type { Deck, Modele, OptionsRegles } from '../moteur/types.ts';
import { ajusterTextes, echapper } from './carte.ts';
import { iconeMotCle, imageDeFond, installerDessins, MOTS_CLES, PLATEAU, plateauSvg } from './dessin.ts';
import { jetonEmpereur, jetonPion, type Cote } from './jetons.ts';
import { illustrationDe, vignetteDe } from './illustrations.ts';
import { clicChoixDeck, decksSeul, listeDuChoix, premierJouable, raisonChoix } from './choix-deck.ts';
import type { ChoixDeck } from './choix-deck.ts';
import { chapitresLivret, REGLES_MOTS_CLES } from './livret.ts';
import type { BlocLivret } from './livret.ts';
import { clicCompte, compteActuel, demanderConnexion, ECRANS_COMPTE, ecranImpose, oublierNote, rendreEcranCompte, sceneCompte, soumissionCompte } from './compte.ts';
import { partiesEnCours } from './ma-collection.ts';
import { REGLES_EN_LIGNE } from '../moteur/en-ligne.ts';
import { clicBoutique, entrerBoutique, sceneBoutique } from './boutique.ts';
import { apresRenduMesDecks, clicMesDecks, ecranMesDecks, ouvrirMesDecks, quitterMesDecks, saisieMesDecks, soumissionMesDecks } from './mes-decks.ts';
import type { EcranCompte } from './compte.ts';
import { reglages, regler, QUALITES, VITESSES, VOLUMES } from './options.ts';
import { basculerPleinEcran, enPleinEcran } from './plein-ecran.ts';
import { clicTrouver, entrerTrouver, ouvrirProfil, quitterTrouver, tableTrouver } from './mise-en-relation.ts';
import { clicOrdinateur, tableOrdinateur } from './ordinateur.ts';
import { ZOOM_MAX, ZOOM_MIN, zoomActuel } from './zoom.ts';
import { actionTable, cadreTable, enCoursTable, jetonTable, ligneDeckTable, listeDecksTable, portesJouer, reglesScene, sceneGardee, sceneMenu, sectionTable, segmentsTable, tiroirOptions } from './scene-menu.ts';
import type { SousEcran } from './scene-menu.ts';
import { empereurDuMenu } from './tirage-empereurs.ts';
import { htmlFin } from './arrivee.ts';
import type { DonneesFinScene } from './arrivee.ts';

// ---------------------------------------------------------------- contrat avec main.ts

export type Ecran = 'menu' | 'jouer' | 'trouver' | 'ordinateur' | 'jouer-seul' | 'rejoindre' | 'mes-decks' | 'boutique' | 'regles' | 'options' | EcranCompte;

export interface ContexteEcrans {
  /** Affichée discrètement en bas du menu (« Version … »). */
  version: string;
  /** Propose « Reprendre la partie en cours ». */
  partieLocaleEnCours: boolean;
  /** Points de sauvegarde de « Jouer seul », gardés sur le compte. */
  pointsSauvegarde: { id: number; nom: string; date: string; actions: number }[];
  /** Pour le livret de règles. */
  optionsRegles: OptionsRegles;
}

export interface DonneesSalon {
  code: string;
  lien: string;
  /** null : spectateur. */
  moi: 0 | 1 | null;
  sieges: [boolean, boolean];
  connectes: [boolean, boolean];
  /** Temps par tour ; null = sans limite. */
  chronoSecondes: number | null;
  bacASable: boolean;
  /** Vrai pour le créateur tant que la partie n'a pas commencé. */
  peutRegler: boolean;
  /** Nom et divinité du deck de chaque joueur. */
  /** Deck de chaque siège ; divinite null : celui de l'adversaire, caché (« Deck choisi »). */
  decks: [{ nom: string; divinite: Deck | null } | null, { nom: string; divinite: Deck | null } | null];
  /** Pseudo de chaque joueur connecté à un compte (null : joueur sans compte ou siège libre). */
  pseudos: [string | null, string | null];
  /** Deck choisi par le joueur qui regarde (null : spectateur ou deck inconnu). */
  monDeck: ChoixDeck | null;
  /** Le joueur peut encore changer de deck (la partie n'a pas commencé). */
  peutChoisirDeck: boolean;
}

export type { DonneesFinScene as DonneesFin } from './arrivee.ts';

// ---------------------------------------------------------------- état des écrans

const ECRANS: readonly Ecran[] = ['menu', 'jouer', 'trouver', 'ordinateur', 'jouer-seul', 'rejoindre', 'mes-decks', 'boutique', 'regles', 'options'];
const LONGUEUR_CODE = 6;

let ecran: Ecran = 'menu';
/** Clé du dernier écran rendu : l'animation d'entrée ne joue que lorsqu'elle change. */
let dernierRendu = '';
/** Les caractères du code en cours de saisie sur l'écran « Rejoindre ». */
let codeSaisi: string[] = Array.from({ length: LONGUEUR_CODE }, () => '');

export const ecranCourant = (): Ecran => ecran;

/** Change d'écran, sans rien rendre. */
export function allerA(e: Ecran): void {
  if (e === ecran) return;
  if (ecran === 'mes-decks') quitterMesDecks();
  if (ecran === 'trouver') quitterTrouver();
  if (e === 'rejoindre') codeSaisi = Array.from({ length: LONGUEUR_CODE }, () => '');
  oublierNote();
  ecran = e;
  if (e === 'trouver') entrerTrouver();
}

// ---------------------------------------------------------------- fond commun : la table de jeu

let fondInstalle = false;
let jetonsFond: string | null = null;

/** Le plateau M4 sert d'image de fond à tous les écrans : il est placé une seule fois dans une variable CSS. */
function installerFond(): void {
  if (fondInstalle || typeof document === 'undefined') return;
  fondInstalle = true;
  installerDessins();
  document.documentElement.style.setProperty('--ecran-plateau', imageDeFond(plateauSvg()));
}

/** Quelques jetons posés sur la table, comme sur la maquette : les Empereurs et un pion à mots-clés par divinité. */
function jetonsDuFond(): string {
  if (jetonsFond !== null) return jetonsFond;
  const pions = new Map<Deck, Modele>();
  for (const m of MODELES.values()) {
    if (m.deck === 'universelles' || m.recompense || pions.has(m.deck)) continue;
    if (m.categorie === 'Pion' && m.largeur === 1 && m.motsCles.length >= 1 && m.motsCles.length <= 2 && typeof m.atk === 'number' && typeof m.pv === 'number') pions.set(m.deck, m);
  }
  const places: [number, number, Cote, Deck | null][] = [
    [3, 7, 'bas', null], [5, 6, 'bas', null], [1, 6, 'bas', 'khim_tay'], [6, 7, 'bas', 'filitus'], [2, 4, 'bas', 'renanda'],
    [4, 0, 'haut', null], [1, 1, 'haut', null], [3, 1, 'haut', 'hera'], [6, 0, 'haut', 'khim_tay'], [5, 3, 'haut', 'hera'],
  ];
  const taille = PLATEAU.c * 0.9;
  const pct = (v: number, total: number) => `${((v / total) * 100).toFixed(2)}%`;
  jetonsFond = places.map(([i, j, cote, deck]) => {
    const m = deck ? pions.get(deck) : undefined;
    if (deck && !m) return '';
    const dessin = m
      ? jetonPion({ cote, familles: [m.deck], rarete: m.rarete, atk: m.atk, pv: m.pv, illustration: vignetteDe(m.id) })
      : jetonEmpereur({ cote, famille: cote === 'bas' ? 'filitus' : 'renanda', atk: null, pv: null });
    const x = PLATEAU.x + i * PLATEAU.c + (PLATEAU.c - taille) / 2, y = PLATEAU.y + j * PLATEAU.c + (PLATEAU.c - taille) / 2;
    return `<span class="ecran-jeton" style="left:${pct(x, PLATEAU.largeur)};top:${pct(y, PLATEAU.hauteur)};width:${pct(taille, PLATEAU.largeur)}">${dessin}</span>`;
  }).join('');
  return jetonsFond;
}

/** Fond d'un écran : le plateau incliné de 8°, assombri vers les bords ; `voile` l'assombrit encore (Collection, règles). */
function fond(o: { voile?: boolean; braises?: boolean } = {}): string {
  installerFond();
  return `<div class="ecran-fond${o.voile ? ' voile' : ''}" aria-hidden="true">
    <div class="ecran-scene"><div class="ecran-plateau" style="aspect-ratio:${PLATEAU.largeur}/${PLATEAU.hauteur}">${jetonsDuFond()}</div></div>
    <div class="ecran-ombre"></div>${o.braises ? `<div class="ecran-braises">${'<i></i>'.repeat(14)}</div>` : ''}
  </div>`;
}

// cadre, titreCentre, plaqueBouton et boutonRetour servent aussi aux écrans de compte (compte.ts).

/** Cadre d'un écran complet. L'animation d'entrée (classe « entree ») ne joue qu'au changement d'écran. */
export function cadre(cle: string, contenu: string, o: { voile?: boolean; braises?: boolean; retour?: string; sansFond?: boolean } = {}): string {
  const entree = cle !== dernierRendu;
  dernierRendu = cle;
  return `<div class="ecran ecran-${cle}${entree ? ' entree' : ''}">${o.sansFond ? '' : fond(o)}${contenu}${o.retour ?? ''}</div>`;
}

/**
 * Retour toujours visible, en haut à gauche de l'écran (demande de Julian du 13/12/2026 : le bouton « Retour » du bas
 * sortait de l'écran sur les pages longues). Vers un écran, ou une action (salon, éditeur de decks).
 */
export function retourCoin(vers: Ecran | { action: string; libelle?: string } = 'menu', libelle = 'Retour'): string {
  const [action, donnees, texte] = typeof vers === 'string' ? ['ecran', ` data-ecran="${vers}"`, libelle] : [vers.action, '', vers.libelle ?? libelle];
  return `<button type="button" class="ecran-coin-retour" data-action="${action}"${donnees} aria-label="${echapper(texte)}"><span aria-hidden="true">‹</span> ${echapper(texte)}</button>`;
}

// ---------------------------------------------------------------- briques communes

/** Titre centré, souligné d'un filet doré à losange. */
export const titreCentre = (texte: string) => `<header class="ecran-titre"><h1>${texte}</h1><span class="ecran-filet" aria-hidden="true"><i></i></span></header>`;

/** Bouton en plaque de pierre bordée d'or. */
export function plaqueBouton(libelle: string, action: string, o: { principal?: boolean; desactive?: boolean; donnees?: Record<string, string | number>; rang?: number } = {}): string {
  const donnees = Object.entries(o.donnees ?? {}).map(([k, v]) => ` data-${k}="${echapper(String(v))}"`).join('');
  return `<button type="button" class="bouton ecran-bouton${o.principal ? ' principal' : ''}" data-action="${action}"${donnees}${o.desactive ? ' disabled' : ''}${o.rang !== undefined ? ` style="--i:${o.rang}"` : ''}>${libelle}</button>`;
}

export const boutonRetour = (versEcran: Ecran = 'menu') => plaqueBouton('Retour', 'ecran', { donnees: { ecran: versEcran } });

/** Interrupteur : bronze et pastille dorée quand il est actif. */
export function bascule(active: boolean, libelle: string, action: string, donnees = '', desactive = false): string {
  return `<button type="button" class="ecran-bascule" aria-pressed="${active}" aria-label="${echapper(libelle)}" data-action="${action}"${donnees}${desactive ? ' disabled' : ''}><i></i></button>`;
}

const pluriel = (n: number, mot: string, pl = `${mot}s`) => `${n} ${n > 1 ? pl : mot}`;

// ---------------------------------------------------------------- la scène du menu

/**
 * Le menu et ce qui s'ouvre dans sa scène (Jouer et ses tables, Règles, Boutique, Mon compte, Options) : tout se rend
 * sous la même clé « menu », pour que le rendu partiel garde la scène et que ses transitions jouent (scene-menu.ts).
 * L'Empereur n'est tiré de nouveau qu'en arrivant au menu d'ailleurs (Collection, partie, connexion).
 */
function scene(ctx: Pick<ContexteEcrans, 'version'>, sous: SousEcran, contenu: (empereur: string | null) => string = () => ''): string {
  const empereur = empereurDuMenu(!(sous || dernierRendu === 'menu' || sceneGardee()));
  return cadre('menu', sceneMenu({ empereur, sous, contenu: contenu(empereur), version: ctx.version }), { sansFond: true });
}

/** La version de la page, gardée au rendu pour les écrans de compte (compte.ts), qui n'ont pas le contexte. */
let versionEcrans = '';
/** Un écran de compte dans la scène du menu (tiroirAcces de scene-menu.ts). */
export const sceneAcces = (tiroir: string): string => scene({ version: versionEcrans }, 'acces', () => tiroir);

// ---------------------------------------------------------------- tables III et IV : avec un ami, seul

/** « Avec un ami » : le deck et les réglages du salon de la partie que l'on crée (gardés le temps de la visite). */
const ami: { deck: ChoixDeck | null; chrono: number | null; bac: boolean } = { deck: null, chrono: null, bac: false };

/** Le deck choisi pour « Avec un ami » (le premier jouable s'il n'y en a pas), et les réglages du salon. */
export function reglagesAmi(): { deck: ChoixDeck; chronoSecondes: number | null; bacASable: boolean } {
  if (!ami.deck || raisonChoix(ami.deck) !== null) ami.deck = premierJouable();
  return { deck: ami.deck, chronoSecondes: ami.chrono, bacASable: ami.bac };
}

/** Table III : créer une partie (deck, chrono, bac à sable), ou en rejoindre une par son code. */
function tableAmi(): string {
  const { deck } = reglagesAmi();
  const cases = codeSaisi.map((c, i) => `<span class="rejoindre-boite"><input class="rejoindre-case" type="text" inputmode="text" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" placeholder=" " data-rang="${i}" aria-label="Caractère ${i + 1} sur ${LONGUEUR_CODE}" value="${echapper(c)}"></span>`).join('');
  const gauche = `<div class="zx-reg"><span>Chrono par tour</span>${segmentsTable(CHRONOS.map((v) => [libelleChrono(v), v === ami.chrono, 'zx-ami-chrono', ` data-secondes="${v ?? ''}"`]))}</div>`
    + `<div class="zx-reg"><span>Bac à sable</span><button type="button" class="zx-tg${ami.bac ? ' on' : ''}" data-action="zx-ami-bac" aria-pressed="${ami.bac}"></button><span class="zx-sous">${ami.bac ? 'annulation et outils de test' : 'désactivé'}</span></div>`
    + `<h3 class="zx-gk2">Votre deck</h3>${listeDecksTable(deck, 'zx-ami-deck', 'ami')}`;
  const droite = sectionTable(150, 'Créer une partie', `<p class="zx-sous">Vous recevez un code et un lien à envoyer.</p>${actionTable('Créer', 'zx-creer')}`, true)
    + sectionTable(400, 'Rejoindre', `<form class="zx-rej" data-action="rejoindre-form" autocomplete="off" novalidate><div class="rejoindre-cases zx-code">${cases}</div><input type="hidden" name="code" value="${echapper(codeSaisi.join(''))}"><button type="submit" class="zx-act l"${codeSaisi.every(Boolean) ? '' : ' disabled'}><b>Rejoindre</b><u aria-hidden="true">›</u></button></form>`)
    + sectionTable(740, '', enCoursTable(partiesEnCours().filter((p) => !p.ordinateur && !p.trouvee)));
  return cadreTable({ porte: 3, empereur: listeDuChoix(deck)?.empereur, titre: 'Avec un ami', legende: ['III', 'Par un code'], retour: 'data-action="ecran" data-ecran="jouer"', intitule: 'Réglages du salon', gauche, droite });
}

/** Table IV : les deux camps (un clic sur l'un ouvre ses decks), les points de sauvegarde, la partie seule en cours. */
function tableSeul(ctx: ContexteEcrans): string {
  const decks = decksSeul();
  const camps = decks.map((k, i) => {
    const l = listeDuChoix(k);
    return `<button type="button" class="zx-row${coteSeul === i ? ' on' : ''}" data-action="seul-cote" data-cote="${i}">${jetonTable(l?.empereur, false, l)}<span class="zx-n"><b>${echapper(l?.nom ?? 'Aucun deck')}</b><span>Joueur ${i + 1} · camp du ${i ? 'haut' : 'bas'}</span><em>${coteSeul === i ? 'choix en cours' : 'changer'}</em></span></button>`;
  }).join('');
  const points = ctx.pointsSauvegarde.length
    ? ctx.pointsSauvegarde.map((p) => `<div class="zx-row zx-pt"><span class="zx-ls"></span><span class="zx-n"><b>${echapper(p.nom)}</b><span>${echapper(p.date)} · ${pluriel(p.actions, 'action')}</span></span><button type="button" class="zx-lien" data-action="charger-point" data-id="${p.id}">Charger</button><button type="button" class="zx-lien x" data-action="supprimer-point" data-id="${p.id}" data-nom="${echapper(p.nom)}" aria-label="Supprimer">✕</button></div>`).join('')
    : '<p class="zx-vide">Aucun point. Pendant une partie, le menu « Sauvegarde » en crée.</p>';
  const gauche = `${camps}<h3 class="zx-gk2">Deck du joueur ${coteSeul + 1}</h3>${listeDecksTable(decks[coteSeul], 'choisir-deck', coteSeul ? 'seul-1' : 'seul-0')}<h3 class="zx-gk2">Points de sauvegarde</h3>${points}`;
  const enCours = ctx.partieLocaleEnCours;
  const droite = (enCours ? sectionTable(150, 'Partie en cours', `<p class="zx-titre">Partie seule</p><p class="zx-sous">gardée sur votre compte</p>${actionTable('Reprendre', 'reprendre-local')}`, true) : '')
    + sectionTable(enCours ? 450 : 150, 'Nouvelle partie', `<p class="zx-sous">Bac à sable toujours actif.</p>${actionTable('Nouvelle partie', 'local', { leger: enCours })}<label class="zx-lien zx-fic" tabindex="0" role="button">Charger un fichier<input type="file" accept=".json,application/json" data-action="importer" hidden></label>`, !enCours);
  return cadreTable({ porte: 4, empereur: listeDuChoix(decks[coteSeul])?.empereur, titre: 'Jouer seul', legende: ['IV', 'Les deux camps, bac à sable'], retour: 'data-action="ecran" data-ecran="jouer"', intitule: 'Les deux camps', gauche, droite });
}

/** « Jouer seul » : le côté dont les decks sont ouverts (0 : joueur 1, 1 : joueur 2). */
let coteSeul: 0 | 1 = 0;

/** Le compte change : le deck et les réglages d'« Avec un ami », le code saisi et le camp de « Jouer seul » s'effacent. */
export function oublierTables(): void {
  ami.deck = null;
  ami.chrono = null;
  ami.bac = false;
  codeSaisi = codeSaisi.map(() => '');
  coteSeul = 0;
}

// ---------------------------------------------------------------- rejoindre une partie (code)

/** Garde les lettres et les chiffres, en majuscules. Un lien d'invitation collé donne son code. */
function nettoyerCode(brut: string): string {
  const lien = /[?&]partie=([A-Za-z0-9]+)/.exec(brut);
  return (lien ? lien[1]! : brut).toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** Recopie le code saisi dans les six cases, le champ caché lu par main.ts et l'état du bouton « Rejoindre ». */
function synchroniserCode(formulaire: HTMLElement, cases: HTMLInputElement[]): void {
  cases.forEach((c, i) => { if (c.value !== codeSaisi[i]) c.value = codeSaisi[i] ?? ''; });
  const cache = formulaire.querySelector<HTMLInputElement>('input[name="code"]');
  if (cache) cache.value = codeSaisi.join('');
  const bouton = formulaire.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (bouton) bouton.disabled = !codeSaisi.every(Boolean);
}

function viser(c: HTMLInputElement | undefined): void {
  if (!c) return;
  c.focus();
  c.select();
}

function saisieCode(ev: Event, cible: HTMLInputElement): boolean {
  const formulaire = cible.closest<HTMLElement>('form');
  if (!formulaire) return false;
  const cases = [...formulaire.querySelectorAll<HTMLInputElement>('.rejoindre-case')];
  const rang = cases.indexOf(cible);
  if (ev.type === 'input') {
    let texte = nettoyerCode(cible.value);
    // Frappe ou collage dans une case déjà remplie : l'ancien caractère laisse la place.
    const ancien = codeSaisi[rang] ?? '';
    if (ancien && texte.length > 1) texte = texte.startsWith(ancien) ? texte.slice(1) : texte.endsWith(ancien) ? texte.slice(0, -1) : texte;
    if (!texte) codeSaisi[rang] = '';
    else {
      // Un code complet collé remplit tout ; sinon les caractères se rangent à partir de la case visée.
      const debut = texte.length >= LONGUEUR_CODE ? 0 : rang;
      [...texte].slice(0, LONGUEUR_CODE - debut).forEach((c, i) => { codeSaisi[debut + i] = c; });
      viser(cases[Math.min(debut + texte.length, LONGUEUR_CODE - 1)]);
    }
    synchroniserCode(formulaire, cases);
    return true;
  }
  if (ev.type !== 'keydown') return ev.type === 'change';
  const touche = ev as KeyboardEvent;
  switch (touche.key) {
    case 'Backspace':
      if (cible.value === '' && rang > 0) {
        touche.preventDefault();
        codeSaisi[rang - 1] = '';
        synchroniserCode(formulaire, cases);
        viser(cases[rang - 1]);
      }
      return true;
    case 'ArrowLeft': touche.preventDefault(); viser(cases[rang - 1]); return true;
    case 'ArrowRight': touche.preventDefault(); viser(cases[rang + 1]); return true;
    case 'Enter':
      touche.preventDefault();
      if (codeSaisi.every(Boolean)) (formulaire as HTMLFormElement).requestSubmit();
      return true;
    case 'Escape': case 'Tab': return false;
    // Les autres touches ne sont que de la saisie : elles ne doivent pas déclencher un raccourci de la page.
    default: return true;
  }
}

// ---------------------------------------------------------------- salon d'une partie en ligne (maquette 17)

const CHRONOS: readonly (number | null)[] = [null, 30, 60, 90, 120];
const libelleChrono = (s: number | null) => (s === null ? 'Sans limite' : `${s} s`);

/**
 * Un siège du salon, en ligne de table : le jeton de l'Empereur du deck cerclé de ses couleurs (le deck adverse reste
 * caché : « ? »), le pseudo (qui ouvre son profil), son deck et son état.
 */
function siegeSalon(d: DonneesSalon, siege: 0 | 1): string {
  const pseudo = d.pseudos[siege];
  const moi = d.moi === siege;
  if (!d.sieges[siege]) {
    return `<div class="zx-row zx-pt zs-siege libre"><span class="zx-jt hasard">…</span><span class="zx-n"><b>En attente ${d.moi === null ? `du joueur ${siege + 1}` : 'de votre ami'}</b><span>Il rejoint avec le code ou le lien.</span><em>Joueur ${siege + 1}</em></span></div>`;
  }
  const nom = pseudo
    ? moi ? `${echapper(pseudo)} <small>(vous)</small>` : `<button type="button" class="lien" data-action="profil" data-pseudo="${echapper(pseudo)}" data-info="Voir le profil de ${echapper(pseudo)}.">${echapper(pseudo)}</button>`
    : d.moi === null ? `Joueur ${siege + 1}` : moi ? 'Vous' : 'Votre ami';
  const l = moi && d.monDeck ? listeDuChoix(d.monDeck) : null;
  const deck = d.decks[siege];
  const jeton = l ? jetonTable(l.empereur, false, l) : '<span class="zx-jt hasard">?</span>';
  const deckTexte = l ? l.nom : deck ? (deck.divinite ? deck.nom : 'Deck choisi, caché jusqu\'à la fin') : 'Pas encore de deck';
  const etat = d.connectes[siege] ? '<i class="zs-etat pret">connecté</i>' : '<i class="zs-etat absent">déconnecté</i>';
  return `<div class="zx-row zx-pt zs-siege${moi ? ' moi' : ''}">${jeton}<span class="zx-n"><b>${nom}</b><span>${echapper(deckTexte)}</span><em>Joueur ${siege + 1}</em></span>${etat}</div>`;
}

/**
 * Le salon d'une partie entre amis (refait le 21/12/2026, demande de Julian : « la partie créer une partie n'a pas du
 * tout été mise à jour avec le reste du site ») : la table III de « Jouer », comme « Avec un ami ». À gauche, votre deck
 * parmi les vôtres (jeton cerclé de ses couleurs) ; à droite, sur le fil d'or, le code à envoyer, les deux joueurs, les
 * réglages et le lancement. Les actions restent celles que main.ts traite (choisir-deck, regler-*, lancer-partie,
 * quitter-salon, copier).
 */
export function rendreSalon(d: DonneesSalon, version: string): string {
  const empereur = empereurDuMenu(false);
  return cadre('menu', sceneMenu({ empereur, sous: 'rejoindre', contenu: tableSalon(d), version }), { sansFond: true });
}

function tableSalon(d: DonneesSalon): string {
  const code = d.code.length === LONGUEUR_CODE ? `${echapper(d.code.slice(0, 3))}<span aria-hidden="true">·</span>${echapper(d.code.slice(3))}` : echapper(d.code);
  const chronos = CHRONOS.includes(d.chronoSecondes) ? CHRONOS : [...CHRONOS, d.chronoSecondes];
  const complet = d.sieges[0] && d.sieges[1];
  const createur = d.moi === 0;
  // À gauche : les decks du joueur (un clic le choisit, le serveur recrée la partie) ; figé une fois la partie commencée.
  const gauche = d.moi === null
    ? '<p class="zx-vide">Vous regardez cette partie : elle commencera quand son créateur la lancera.</p>'
    : d.peutChoisirDeck
      ? listeDecksTable(d.monDeck, 'choisir-deck', 'salon')
      : d.monDeck ? ligneDeckTable(d.monDeck, true, 'voir-deck', 'salon') : '';
  const consigne = complet ? 'Les deux joueurs sont là.' : d.moi === null ? 'La partie attend encore un joueur.' : 'Envoyez ce code ou le lien à votre ami.';
  const reglages = `<div class="zx-reg"><span>Chrono par tour</span>${segmentsTable(chronos.map((s) => [libelleChrono(s), s === d.chronoSecondes, d.peutRegler ? 'regler-chrono' : null, ` data-secondes="${s ?? ''}"`]))}</div>`
    + `<div class="zx-reg"><span>Bac à sable</span><button type="button" class="zx-tg${d.bacASable ? ' on' : ''}" data-action="regler-bac" aria-pressed="${d.bacASable}"${d.peutRegler ? '' : ' disabled'}></button><span class="zx-sous">${d.bacASable ? 'annulation et outils de test' : 'désactivé'}</span></div>`
    + (d.peutRegler ? '' : '<p class="zx-sous">Seul le créateur de la partie règle le salon.</p>');
  const lancement = createur
    ? actionTable('Lancer la partie', complet ? 'lancer-partie' : 'attendre-ami', complet ? {} : { attributs: ' disabled', leger: true })
    : d.moi === null ? '' : actionTable('Aller au plateau', complet ? 'lancer-partie' : 'attendre-ami', complet ? {} : { attributs: ' disabled', leger: true });
  const droite = sectionTable(120, 'Code de la partie', `<p class="zs-code" aria-label="${echapper([...d.code].join(' '))}">${code}</p><p class="zx-sous">${consigne}</p><button type="button" class="zx-lien" data-action="copier" data-lien="${echapper(d.lien)}">Copier le lien</button>`, true)
    + sectionTable(330, 'Joueurs', `${siegeSalon(d, 0)}${siegeSalon(d, 1)}`)
    + sectionTable(530, 'Réglages', reglages)
    + sectionTable(740, '', lancement);
  return cadreTable({ porte: 3, empereur: d.moi !== null && d.monDeck ? listeDuChoix(d.monDeck)?.empereur : null, titre: 'Avec un ami', legende: ['III', `Salon · partie ${echapper(d.code)}`], retour: 'data-action="quitter-salon"', intitule: d.moi === null ? 'Spectateur' : 'Votre deck', gauche, droite });
}

// ---------------------------------------------------------------- fin de partie (maquette 19)

/** Jeton d'Empereur barré d'un trait : l'Empereur vaincu. */
/** Fin de partie (consignes d'Eliot du 19/12/2026), à placer dans la surcouche de la partie : voir arrivee.ts. */
export function rendreFinDePartie(d: DonneesFinScene): string {
  dernierRendu = 'fin';
  return htmlFin(d);
}

// ---------------------------------------------------------------- livret de règles (maquette 21)

const livret = { chapitre: 0, page: 0, pages: 1, chapitres: 1, options: null as Omit<OptionsRegles, 'decksConstruits'> | null };
let livretSuivi = false;

const ORNEMENT = '<path d="M0 14 L0 0 L14 0 M3 10 Q3 3 10 3 M0 0 L5 5" fill="none" stroke="currentColor"/><circle cx="6.5" cy="6.5" r="1.3" fill="currentColor"/>';

/** Espaces insécables de la typographie française, pour qu'un guillemet ou un deux-points ne passe pas seul à la ligne. */
const typo = (texte: string) => texte.replace(/« /g, '«\u00a0').replace(/ ([»:;?!])/g, '\u00a0$1');

/** Un tableau de plus de six lignes peut se partager entre deux colonnes (ses lignes restent entières). */
const TABLEAU_LONG = 6;

function blocLivret(b: BlocLivret): string {
  switch (b.genre) {
    case 'p': return `<p>${typo(b.texte)}</p>`;
    case 'titre': return `<h3>${typo(b.texte)}</h3>`;
    case 'note': return `<p class="livret-note">${typo(b.texte)}</p>`;
    case 'liste': return `<ul>${b.elements.map((e) => `<li>${typo(e)}</li>`).join('')}</ul>`;
    case 'tableau': return `<table${b.lignes.length > TABLEAU_LONG ? ' class="long"' : ''}><thead><tr>${b.entetes.map((e) => `<th scope="col">${typo(e)}</th>`).join('')}</tr></thead><tbody>${b.lignes.map((l) => `<tr>${l.map((c) => `<td>${typo(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    case 'mots-cles': return `<ul class="livret-mots-cles">${MOTS_CLES.map((k) => `<li><span class="livret-medaillon">${iconeMotCle(k, 'ivoire')}</span><span class="livret-mot-cle"><b>${k}</b>${typo(REGLES_MOTS_CLES[k])}</span></li>`).join('')}</ul>`;
  }
}

/** Numéros des chapitres du livret, écrits au-dessus du titre (« Chapitre IV »). */
const ROMAINS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

/**
 * Le livret : sommaire à gauche, chapitre ouvert sur une double page de parchemin. Le texte coule en colonnes ; un
 * chapitre plus long que la double page se feuillette (« Suivant »), puis on passe au chapitre suivant.
 */
export function rendreLivret(o: Omit<OptionsRegles, 'decksConstruits'>): string {
  livret.options = o;
  const chapitres = chapitresLivret(o);
  livret.chapitres = chapitres.length;
  livret.chapitre = Math.min(Math.max(livret.chapitre, 0), chapitres.length - 1);
  const c = chapitres[livret.chapitre]!;
  const page = Math.max(livret.page, 0);
  const coins = ['hg', 'hd', 'bg', 'bd'].map((p) => `<svg class="livret-coin ${p}" viewBox="0 0 14 14" aria-hidden="true" focusable="false">${ORNEMENT}</svg>`).join('');
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(mesurerLivret);
  return `<div class="livret">
    <nav class="plaque ecran-panneau livret-sommaire" aria-label="Sommaire des règles"><ol>
      ${chapitres.map((ch, i) => `<li><button type="button" class="livret-chapitre" data-action="livret-chapitre" data-index="${i}"${i === livret.chapitre ? ' aria-current="true"' : ''}>${ch.titre}</button></li>`).join('')}
    </ol></nav>
    <article class="livret-feuille" aria-label="Chapitre ${livret.chapitre + 1} : ${echapper(c.titre.replace(/<[^>]+>/g, ''))}">
      ${coins}
      <div class="livret-fenetre"><div class="livret-colonnes" data-page="${page}" style="--page:${page}">
        <p class="zr-k">Chapitre ${ROMAINS[livret.chapitre] ?? livret.chapitre + 1}</p><h2 class="livret-titre">${typo(c.titre)}</h2>
        <p class="livret-sous-titre">${typo(c.sousTitre)}</p>
        ${c.blocs.map(blocLivret).join('')}
      </div></div>
      <footer class="livret-bas">
        <button type="button" class="livret-tourner" data-action="livret-page" data-pas="-1"${livret.chapitre === 0 && page === 0 ? ' disabled' : ''}><span aria-hidden="true">‹</span> Précédent</button>
        <span class="livret-folio" role="status">— ${livret.chapitre + 1} —</span>
        <button type="button" class="livret-tourner" data-action="livret-page" data-pas="1">Suivant <span aria-hidden="true">›</span></button>
      </footer>
    </article>
  </div>`;
}

/** Compte les doubles pages du chapitre affiché, borne la page courante et met à jour le folio et les boutons. */
function mesurerLivret(): void {
  if (typeof document === 'undefined') return;
  const colonnes = document.querySelector<HTMLElement>('.livret-colonnes');
  const fenetre = colonnes?.parentElement;
  if (!colonnes || !fenetre || !fenetre.clientWidth) return;
  if (!livretSuivi) {
    // Le nombre de pages dépend de la taille de la fenêtre et des polices, une fois chargées.
    livretSuivi = true;
    window.addEventListener('resize', mesurerLivret);
    void document.fonts?.ready.then(mesurerLivret);
  }
  const ecart = parseFloat(getComputedStyle(colonnes).columnGap) || 0;
  livret.pages = Math.max(1, Math.ceil((colonnes.scrollWidth + ecart) / (fenetre.clientWidth + ecart) - 0.02));
  // Une page négative demande la dernière (retour depuis le chapitre suivant).
  livret.page = livret.page < 0 ? livret.pages - 1 : Math.min(livret.page, livret.pages - 1);
  colonnes.style.setProperty('--page', String(livret.page));
  colonnes.dataset.page = String(livret.page);
  const feuille = colonnes.closest('.livret-feuille');
  const folio = feuille?.querySelector('.livret-folio');
  const numero = livret.chapitre + 1;
  if (folio) folio.textContent = livret.pages > 1 ? `— ${numero} · page ${livret.page + 1} sur ${livret.pages} —` : `— ${numero} —`;
  const [precedent, suivant] = feuille ? [...feuille.querySelectorAll<HTMLButtonElement>('.livret-tourner')] : [];
  if (precedent) precedent.disabled = livret.chapitre === 0 && livret.page === 0;
  if (suivant) suivant.disabled = livret.chapitre >= livret.chapitres - 1 && livret.page >= livret.pages - 1;
}

/** Remplace le livret affiché par le chapitre courant, sans rendre le reste de la page. */
function majLivret(depuis: Element | null, aViser: (l: HTMLElement) => HTMLElement | null | undefined): void {
  const ancien = depuis?.closest<HTMLElement>('.livret') ?? document.querySelector<HTMLElement>('.livret');
  if (!ancien || !livret.options) return;
  const parent = ancien.parentElement;
  ancien.outerHTML = rendreLivret(livret.options);
  mesurerLivret();
  const nouveau = parent?.querySelector<HTMLElement>('.livret');
  if (nouveau) aViser(nouveau)?.focus({ preventScroll: true });
}

/** Tourne les pages : la double page suivante du chapitre, puis le chapitre suivant ; de même en arrière. */
function tournerLivret(pas: number, depuis: Element | null): void {
  mesurerLivret();
  // Le bouton qui garde la main : celui qu'on vient d'utiliser, ou l'autre s'il n'y a plus de page de ce côté.
  const bouton = (l: Element) => l.querySelector<HTMLElement>(`.livret-tourner[data-pas="${pas}"]:not(:disabled)`) ?? l.querySelector<HTMLElement>('.livret-tourner:not(:disabled)');
  const surBouton = !!depuis?.closest('.livret-tourner');
  const page = livret.page + pas;
  if (page >= 0 && page < livret.pages) {
    livret.page = page;
    mesurerLivret();
    const l = depuis?.closest('.livret');
    if (l && surBouton) bouton(l)?.focus({ preventScroll: true });
    return;
  }
  const chapitre = livret.chapitre + pas;
  if (chapitre < 0 || chapitre >= livret.chapitres) return;
  livret.chapitre = chapitre;
  livret.page = pas > 0 ? 0 : -1;
  // Au clavier depuis le sommaire, la main reste sur le chapitre ouvert ; hors du livret, elle ne bouge pas.
  const dansLivret = !!depuis?.closest('.livret');
  majLivret(depuis, (l) => (!dansLivret ? null : surBouton ? bouton(l) : l.querySelector<HTMLElement>('.livret-chapitre[aria-current="true"]')));
}

function clicLivret(el: HTMLElement): boolean {
  if (el.dataset.action === 'livret-page') {
    tournerLivret(Number(el.dataset.pas) < 0 ? -1 : 1, el);
    return true;
  }
  const index = Number(el.dataset.index);
  if (!Number.isInteger(index) || index === livret.chapitre) return true;
  livret.chapitre = index;
  livret.page = 0;
  majLivret(el, (l) => l.querySelector<HTMLElement>('.livret-chapitre[aria-current="true"]'));
  return true;
}


// ---------------------------------------------------------------- options (maquette 22)

type ReglageBascule = 'son' | 'confirmerFinTour' | 'aidesSurvol' | 'plateau3d' | 'effets3d';
const BASCULES: readonly ReglageBascule[] = ['son', 'confirmerFinTour', 'aidesSurvol', 'plateau3d', 'effets3d'];
const ligneOption = (libelle: string, controle: string, classe = '') => `<div class="options-ligne${classe ? ` ${classe}` : ''}"><span class="options-libelle">${libelle}</span>${controle}</div>`;

/** Le contenu de l'écran Options, sans le cadre d'écran : il sert aussi en surcouche pendant une partie. */
export function rendrePanneauOptions(): string {
  const r = reglages();
  const zoom = zoomActuel();
  const pleinEcranPossible = typeof document !== 'undefined' && document.fullscreenEnabled;
  const vitesses = VITESSES.map((v) => `<button type="button" class="puce" data-action="option-vitesse" data-valeur="${v.valeur}" aria-pressed="${v.valeur === r.vitesseAnimations}">${echapper(v.libelle)}</button>`).join('');
  return `<div class="plaque ecran-panneau options-panneau">
    <section aria-labelledby="options-son">
      <h2 class="sur-titre options-section" id="options-son">Son</h2>
      ${ligneOption('Musique', `<span class="options-puces" role="group" aria-label="Volume de la musique">${VOLUMES.map((v) => `<button type="button" class="puce" data-action="option-musique" data-valeur="${v.valeur}" aria-pressed="${v.valeur === r.musique}">${echapper(v.libelle)}</button>`).join('')}</span>`)}
      ${ligneOption('Effets sonores', bascule(r.son, 'Effets sonores', 'option', ' data-cle="son"'))}
    </section>
    <section aria-labelledby="options-jeu">
      <h2 class="sur-titre options-section" id="options-jeu">Jeu</h2>
      ${ligneOption('Confirmer avant « Fin du tour »', bascule(r.confirmerFinTour, 'Confirmer avant « Fin du tour »', 'option', ' data-cle="confirmerFinTour"'))}
      ${ligneOption('Afficher les aides au survol', bascule(r.aidesSurvol, 'Afficher les aides au survol', 'option', ' data-cle="aidesSurvol"'))}
      ${ligneOption('Vitesse des animations', `<span class="options-puces" role="group" aria-label="Vitesse des animations">${vitesses}</span>`)}
    </section>
    <section aria-labelledby="options-affichage">
      <h2 class="sur-titre options-section" id="options-affichage">Affichage</h2>
      ${ligneOption('Plein écran', bascule(enPleinEcran(), 'Plein écran', 'plein-ecran', '', !pleinEcranPossible))}
      ${ligneOption('Plateau en 3D', bascule(r.plateau3d, 'Plateau en 3D', 'option', ' data-cle="plateau3d"'))}
      ${ligneOption('Effets 3D <em class="meta">mots-clés, attaques</em>', bascule(r.effets3d, 'Effets 3D des mots-clés et des attaques', 'option', ' data-cle="effets3d"', !r.plateau3d))}
      ${ligneOption('Qualité 3D', `<span class="options-puces" role="group" aria-label="Qualité de la 3D">${QUALITES.map((q) => `<button type="button" class="puce" data-action="option-qualite" data-valeur="${q.valeur}" aria-pressed="${q.valeur === r.qualite3d}"${r.plateau3d ? '' : ' disabled'}>${echapper(q.libelle)}</button>`).join('')}</span>`)}
      ${ligneOption('Taille des cartes lues', `<span class="options-zoom" role="group" aria-label="Taille des cartes lues">
        <button type="button" class="bouton petit" data-action="zoom" data-pas="-1" aria-label="Réduire les cartes"${zoom <= ZOOM_MIN ? ' disabled' : ''}>−</button>
        <span class="options-zoom-valeur">${Math.round(zoom * 100)} %</span>
        <button type="button" class="bouton petit" data-action="zoom" data-pas="1" aria-label="Agrandir les cartes"${zoom >= ZOOM_MAX ? ' disabled' : ''}>+</button>
      </span>`)}
      ${ligneOption('Langue', '<span class="options-langue" aria-disabled="true" data-info="Le jeu n\'existe qu\'en français pour l\'instant.">Français<svg viewBox="0 0 12 8" aria-hidden="true" focusable="false"><path d="M1 1.5 l5 5 5 -5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></span>', 'inactive')}
    </section>
  </div>`;
}


function clicOptions(el: HTMLElement): boolean {
  const d = el.dataset;
  switch (d.action) {
    case 'option': {
      const cle = BASCULES.find((c) => c === d.cle);
      if (!cle) return true;
      const valeur = !reglages()[cle];
      regler(cle, valeur);
      // Sur place : l'interrupteur glisse, et tous ceux du même réglage (écran et surcouche) suivent.
      for (const b of document.querySelectorAll(`[data-action="option"][data-cle="${cle}"]`)) b.setAttribute('aria-pressed', String(valeur));
      return true;
    }
    case 'option-vitesse': {
      const vitesse = VITESSES.find((v) => String(v.valeur) === d.valeur);
      if (!vitesse) return true;
      regler('vitesseAnimations', vitesse.valeur);
      for (const b of document.querySelectorAll<HTMLElement>('[data-action="option-vitesse"]')) b.setAttribute('aria-pressed', String(b.dataset.valeur === d.valeur));
      return true;
    }
    case 'option-qualite': {
      const qualite = QUALITES.find((q) => q.valeur === d.valeur);
      if (!qualite) return true;
      regler('qualite3d', qualite.valeur);
      for (const b of document.querySelectorAll<HTMLElement>('[data-action="option-qualite"]')) b.setAttribute('aria-pressed', String(b.dataset.valeur === d.valeur));
      return true;
    }
    case 'option-musique': {
      const volume = VOLUMES.find((v) => String(v.valeur) === d.valeur);
      if (!volume) return true;
      regler('musique', volume.valeur);
      for (const b of document.querySelectorAll<HTMLElement>('[data-action="option-musique"]')) b.setAttribute('aria-pressed', String(b.dataset.valeur === d.valeur));
      return true;
    }
    case 'plein-ecran':
      // L'interrupteur suit l'évènement fullscreenchange (plein-ecran.ts) : le navigateur peut refuser.
      basculerPleinEcran();
      return true;
    default: return false;
  }
}

// ---------------------------------------------------------------- rendu et évènements

/** HTML complet de l'écran courant, à mettre dans #app. */
export function rendreEcran(ctx: ContexteEcrans): string {
  versionEcrans = ctx.version;
  const impose = ecranImpose(ecran);
  if (impose !== null) return impose;
  switch (ecran) {
    case 'menu': return scene(ctx, '');
    case 'options': return scene(ctx, 'options', () => tiroirOptions(rendrePanneauOptions()));
    case 'jouer': return scene(ctx, 'jouer', () => portesJouer({ partieLocaleEnCours: ctx.partieLocaleEnCours, tempsTour: REGLES_EN_LIGNE.chrono.tour }));
    case 'trouver': return scene(ctx, 'trouver', tableTrouver);
    case 'ordinateur': return scene(ctx, 'ordinateur', tableOrdinateur);
    case 'rejoindre': return scene(ctx, 'rejoindre', tableAmi);
    case 'jouer-seul': return scene(ctx, 'jouer-seul', () => tableSeul(ctx));
    case 'boutique': return scene(ctx, 'boutique', () => sceneBoutique());
    case 'regles': return scene(ctx, 'regles', () => reglesScene(rendreLivret(ctx.optionsRegles)));
    case 'connexion':
    case 'compte': return compteActuel() ? scene(ctx, 'compte', (e) => sceneCompte(e ? illustrationDe(e) ?? null : null)) : rendreEcranCompte('compte');
    case 'mes-decks': return ecranMesDecks();
    default: return rendreEcranCompte(ecran);
  }
}

/** À appeler une fois l'écran dans la page : ajuste les cartes, retrouve le défilement et la main des champs. */
export function apresRenduEcran(racine: HTMLElement): void {
  ajusterTextes(racine);
  if (racine.querySelector('.livret')) mesurerLivret();
  if (ecran === 'mes-decks') apresRenduMesDecks(racine);
  const cases = racine.querySelector<HTMLElement>('.rejoindre-cases');
  if (cases && !cases.contains(document.activeElement)) {
    const liste = [...cases.querySelectorAll<HTMLInputElement>('.rejoindre-case')];
    viser(liste.find((c) => !c.value) ?? liste[liste.length - 1]);
  }
}

/**
 * Clic sur un élément [data-action] : renvoie true si l'action est interne aux écrans (elle est alors traitée, et
 * `rerendre` appelé si l'écran change). Les actions que main.ts traite (creer, local, copier, zoom…) renvoient false.
 */
export function clicEcran(cible: HTMLElement, rerendre: () => void): boolean {
  const el = cible.closest<HTMLElement>('[data-action]');
  if (!el) return false;
  if (clicChoixDeck(el, rerendre)) return true;
  if (ecran === 'mes-decks' && clicMesDecks(el, cible, rerendre)) return true;
  if (ecran === 'boutique' && clicBoutique(el)) return true;
  if (ecran === 'trouver' && clicTrouver(el, () => { allerA('jouer'); rerendre(); })) return true;
  if (ecran === 'ordinateur' && clicOrdinateur(el, () => { allerA('jouer'); rerendre(); })) return true;
  switch (el.dataset.action) {
    case 'profil': if (el.dataset.pseudo) void ouvrirProfil(el.dataset.pseudo); return true;
    case 'seul-cote': coteSeul = el.dataset.cote === '1' ? 1 : 0; rerendre(); return true;
    case 'zx-ami-deck': if (el.dataset.deck) ami.deck = el.dataset.deck; rerendre(); return true;
    case 'zx-ami-chrono': ami.chrono = el.dataset.secondes ? Number(el.dataset.secondes) : null; rerendre(); return true;
    case 'zx-ami-bac': ami.bac = !ami.bac; rerendre(); return true;
    case 'mes-decks': ouvrirMesDecks(); rerendre(); return true;
    case 'connexion-requise': demanderConnexion(`Connectez-vous pour ouvrir la ${(el.dataset.quoi ?? 'page').toLowerCase()} : un compte garde vos cartes et vos decks.`); return true;
    case 'ecran': {
      // ECRANS_COMPTE est lu ici, pas au chargement : compte.ts et ce fichier s'importent l'un l'autre.
      const vers = [...ECRANS, ...ECRANS_COMPTE].find((e) => e === el.dataset.ecran);
      if (vers) {
        allerA(vers);
        if (vers === 'boutique') entrerBoutique(rerendre);
        rerendre();
      }
      return true;
    }
    case 'option': case 'option-vitesse': case 'option-musique': case 'plein-ecran': return clicOptions(el);
    case 'livret-chapitre': case 'livret-page': return clicLivret(el);
    case 'compte-deconnexion': case 'compte-renvoi': case 'compte-depart-viser': case 'compte-depart-recevoir': case 'compte-recharger': return clicCompte(el);
    default: return false;
  }
}

/** Envoi d'un formulaire de ces écrans (comptes) : vrai s'il a été traité. Le formulaire « Rejoindre » reste à main.ts. */
export const soumissionEcran = (form: HTMLFormElement): boolean => soumissionCompte(form) || soumissionMesDecks(form);

const estChampDeTexte = (el: HTMLElement) => el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement || el.isContentEditable;

/** Évènements input, change et keydown venant de #app : renvoie true si l'évènement concernait ces écrans et a été traité. */
export function saisieEcran(ev: Event, rerendre: () => void): boolean {
  const cible = ev.target;
  if (!(cible instanceof HTMLElement)) return false;
  if (ecran === 'mes-decks' && saisieMesDecks(ev, rerendre)) return true;
  if (cible instanceof HTMLInputElement && cible.classList.contains('rejoindre-case')) return saisieCode(ev, cible);
  if (ev.type !== 'keydown') return false;
  const touche = ev as KeyboardEvent;
  if (touche.altKey || touche.ctrlKey || touche.metaKey) return false;
  // Entrée ou Espace sur un élément qui tient lieu de bouton (carte de la bibliothèque, choix d'un fichier).
  if ((touche.key === 'Enter' || touche.key === ' ') && cible.closest('.ecran') && cible.matches('label.ecran-bouton, .carte-jeu[role="button"]')) {
    touche.preventDefault();
    (cible.querySelector<HTMLElement>('input[type="file"]') ?? cible).click();
    return true;
  }
  if ((touche.key === 'ArrowLeft' || touche.key === 'ArrowRight') && !estChampDeTexte(cible) && document.querySelector('.livret')) {
    touche.preventDefault();
    tournerLivret(touche.key === 'ArrowLeft' ? -1 : 1, document.activeElement);
    return true;
  }
  return false;
}
