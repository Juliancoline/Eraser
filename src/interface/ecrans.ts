// Écrans hors partie, selon la direction artistique « encre et parchemin » (docs/direction-artistique, maquettes 16 à
// 22) : menu principal, jouer seul, salon d'une partie en ligne, rejoindre, fin de partie, livret de règles, options
// (la Collection et les decks sont dans mes-decks.ts) ; les écrans de compte
// (connexion, inscription, choix du deck de départ…) viennent de compte.ts, qui impose la connexion avant tout. Ce fichier rend du HTML et tient l'état propre à ces écrans (écran courant, chapitre
// du livret, code en cours de saisie) ; main.ts l'insère dans la page et lui transmet les
// clics et les saisies. Les actions qui touchent la partie (créer, rejoindre, charger…) sont seulement émises ici,
// par un attribut data-action que main.ts traite. Style : ecrans.css.

import { MODELES } from '../moteur/cartes.ts';
import { tourAffiche } from '../moteur/derive.ts';
import type { Deck, Modele, OptionsRegles } from '../moteur/types.ts';
import { ajusterTextes, echapper } from './carte.ts';
import {
  iconeDivinite, iconeMotCle, imageDeFond, installerDessins, jetonPion, logoSvg, MOTS_CLES, PARCHEMIN_CLAIR, PLATEAU, plateauSvg,
} from './dessin.ts';
import { afficheDecks, clicChoixDeck, decksSeul, selecteurDeck } from './choix-deck.ts';
import type { ChoixDeck } from './choix-deck.ts';
import { chapitresLivret, REGLES_MOTS_CLES } from './livret.ts';
import type { BlocLivret } from './livret.ts';
import { clicCompte, ECRANS_COMPTE, ecranImpose, lienMenuCompte, oublierNote, rendreEcranCompte, soumissionCompte } from './compte.ts';
import { maBoutique, partiesEnCours } from './ma-collection.ts';
import { clicBoutique, ecranBoutique, ecusTexte, entrerBoutique } from './boutique.ts';
import { apresRenduMesDecks, clicMesDecks, ecranMesDecks, ouvrirMesDecks, quitterMesDecks, saisieMesDecks, soumissionMesDecks } from './mes-decks.ts';
import type { EcranCompte } from './compte.ts';
import { reglages, regler, VITESSES } from './options.ts';
import { choisirModeFile, clicTrouver, ecranTrouver, entrerTrouver, ouvrirProfil, quitterTrouver } from './mise-en-relation.ts';
import { clicOrdinateur, ecranOrdinateur } from './ordinateur.ts';
import { MODE_BETA } from '../moteur/beta.ts';
import { ZOOM_MAX, ZOOM_MIN, zoomActuel } from './zoom.ts';

// ---------------------------------------------------------------- contrat avec main.ts

export type Ecran = 'menu' | 'trouver' | 'ordinateur' | 'beta' | 'jouer-seul' | 'rejoindre' | 'mes-decks' | 'boutique' | 'regles' | 'options' | EcranCompte;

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
  /** Mode « Beta test » (règles de data/beta-test.json). */
  beta: boolean;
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

export interface DonneesFin {
  /** neutre : spectateur ou partie sur un seul écran. */
  issue: 'victoire' | 'defaite' | 'nulle' | 'neutre';
  /** « Victoire », « Défaite », « Partie nulle », « Victoire du joueur 2 »… */
  titre: string;
  /** Phrase d'explication, déjà rédigée par main.ts. */
  texte: string;
  /** Les Empereurs à barrer, dans l'ordre : le joueur 1 joue l'ivoire, le joueur 2 l'ébène. */
  vaincus: ('ivoire' | 'ebene')[];
  tours: number;
  pionsElimines: number;
  cartesJouees: number;
  /** Afficher le bouton « Revanche ». */
  revanche: boolean;
  /** Écus gagnés par la partie en ligne (étape 6) : « +80 écus : victoire… », ou null tant qu'on ne le sait pas. */
  gain?: string | null;
  /** Les deux decks de la partie, rédigés par main.ts (« Vous : La Garde des Hommes — Ordinateur (Normal) : Le Bosquet sacré »). */
  decks?: string | null;
  /** « Changer de deck » mène à cet écran de choix (« Jouer seul », « Jouer contre l'ordinateur », « Trouver un adversaire »). */
  changerDeck?: Ecran | null;
}

// ---------------------------------------------------------------- état des écrans

const ECRANS: readonly Ecran[] = ['menu', 'trouver', 'ordinateur', 'beta', 'jouer-seul', 'rejoindre', 'mes-decks', 'boutique', 'regles', 'options'];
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
  const places: [number, number, 'ivoire' | 'ebene', Deck | null][] = [
    [3, 7, 'ivoire', null], [5, 6, 'ivoire', null], [1, 6, 'ivoire', 'khim_tay'], [6, 7, 'ivoire', 'filitus'], [2, 4, 'ivoire', 'renanda'],
    [4, 0, 'ebene', null], [1, 1, 'ebene', null], [3, 1, 'ebene', 'hera'], [6, 0, 'ebene', 'khim_tay'], [5, 3, 'ebene', 'hera'],
  ];
  const taille = PLATEAU.c * 0.9;
  const pct = (v: number, total: number) => `${((v / total) * 100).toFixed(2)}%`;
  jetonsFond = places.map(([i, j, camp, deck]) => {
    const m = deck ? pions.get(deck) : undefined;
    if (deck && !m) return '';
    const dessin = m
      ? jetonPion({ camp, familles: [m.deck], atk: m.atk, pv: m.pv, motsCles: m.motsCles })
      : jetonPion({ camp, familles: ['neutre'], atk: null, pv: null, motsCles: [], couronne: true });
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
export function cadre(cle: string, contenu: string, o: { voile?: boolean; braises?: boolean; retour?: string } = {}): string {
  const entree = cle !== dernierRendu;
  dernierRendu = cle;
  return `<div class="ecran ecran-${cle}${entree ? ' entree' : ''}">${fond(o)}${contenu}${o.retour ?? ''}</div>`;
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

// ---------------------------------------------------------------- menu principal (maquette 16)

/** Entrée « Boutique » du menu : le nombre de paquets à ouvrir dans une pastille, et les écus en dessous. */
function boutonMenuBoutique(): string {
  const b = maBoutique();
  if (!b) return 'Boutique';
  const n = b.aOuvrir.length;
  return `Boutique${n ? ` <span class="menu-pastille" aria-label="${n} paquet${n > 1 ? 's' : ''} à ouvrir">${n}</span>` : ''}<span class="menu-ecus">${ecusTexte(b.ecus, b)}</span>`;
}

function ecranMenu(ctx: ContexteEcrans): string {
  const entrees: [string, string, Ecran | null][] = [
    ['Trouver un adversaire', 'ecran', 'trouver'], ['Jouer contre l\'ordinateur', 'ecran', 'ordinateur'], ['Créer une partie', 'creer', null], ['Rejoindre une partie', 'ecran', 'rejoindre'], ['Jouer seul (test)', 'ecran', 'jouer-seul'],
    [MODE_BETA.nom, 'ecran', 'beta'], ['Collection', 'mes-decks', null], [boutonMenuBoutique(), 'ecran', 'boutique'], ['Règles du jeu', 'ecran', 'regles'], ['Options', 'ecran', 'options'],
  ];
  const parties = partiesEnCours();
  const reprises = parties.length ? `<section class="plaque menu-parties" aria-label="Vos parties en cours">
      <h2 class="sur-titre">Vos parties en cours</h2>
      <ul>${parties.slice(0, 4).map((p) => `<li><span class="menu-partie-code">${p.code}</span>
        <span class="meta">${p.adversaire ? p.ordinateur ? `contre ${echapper(p.adversaire)}` : `contre <button type="button" class="lien" data-action="profil" data-pseudo="${echapper(p.adversaire)}">${echapper(p.adversaire)}</button>` : 'en attente d\'un adversaire'} · ${p.commencee ? `tour ${tourAffiche(p.tour)}` : 'au salon'}</span>
        <button type="button" class="bouton petit" data-action="reprendre-partie" data-code="${p.code}">Reprendre</button></li>`).join('')}</ul>
    </section>` : '';
  return cadre('menu', `<main class="ecran-contenu menu">
    <header class="menu-entete">
      <span class="menu-lueur" aria-hidden="true"></span>
      <h1 class="menu-logo">${logoSvg(PARCHEMIN_CLAIR)}</h1>
      <span class="ecran-filet menu-filet" aria-hidden="true"><i></i></span>
      <p class="menu-sous-titre">game card</p>
    </header>
    <nav class="menu-entrees" aria-label="Menu principal">
      ${entrees.map(([libelle, action, vers], i) => plaqueBouton(libelle, action, { rang: i, donnees: vers ? { ecran: vers } : {} })).join('')}
    </nav>
    ${reprises}
  </main>
  ${lienMenuCompte()}
  <p class="menu-version">Version ${echapper(ctx.version)}</p>`, { braises: true });
}

// ---------------------------------------------------------------- jouer seul

function ecranJouerSeul(ctx: ContexteEcrans): string {
  const points = ctx.pointsSauvegarde;
  const liste = points.length
    ? `<ul class="seul-points">${points.map((p) => `<li>
        <span class="seul-point-nom">${echapper(p.nom)}</span>
        <span class="meta">${echapper(p.date)} · ${pluriel(p.actions, 'action')}</span>
        <button type="button" class="bouton petit" data-action="charger-point" data-id="${p.id}" aria-label="Charger le point « ${echapper(p.nom)} »">Charger</button>
        <button type="button" class="bouton petit discret" data-action="supprimer-point" data-id="${p.id}" data-nom="${echapper(p.nom)}" aria-label="Supprimer le point « ${echapper(p.nom)} »">Supprimer</button>
      </li>`).join('')}</ul>`
    : '<p class="meta seul-vide">Aucun point de sauvegarde. Pendant une partie, le menu « Sauvegarde » en crée ; ils sont gardés sur votre compte.</p>';
  return cadre('jouer-seul', `<main class="ecran-contenu seul">
    ${titreCentre('Jouer seul')}
    <section class="plaque ecran-panneau seul-panneau">
      <p class="seul-intro">Une seule personne joue les deux camps dans la même fenêtre, pour essayer les cartes et leurs interactions. Le bac à sable est toujours actif : poser n'importe quelle carte, se donner des ressources, annuler un coup.</p>
      ${afficheDecks([{ cle: 'seul-0', titre: 'Joueur 1 (ivoire)', choix: decksSeul()[0] }, { cle: 'seul-1', titre: 'Joueur 2 (ébène)', choix: decksSeul()[1] }], coteSeul, 'seul-cote')}
      ${selecteurDeck({ cle: coteSeul ? 'seul-1' : 'seul-0', actuel: decksSeul()[coteSeul] })}
      <div class="salon-reglage seul-beta">
        <span class="salon-reglage-texte"><span class="sur-titre">${echapper(MODE_BETA.nom)}</span><span class="meta">Jouer avec les règles à l'essai : ${echapper(titresBeta())}.</span></span>
        ${bascule(seulBeta, MODE_BETA.nom, 'seul-beta')}
      </div>
      <div class="seul-actions">
        ${ctx.partieLocaleEnCours ? plaqueBouton('Reprendre la partie en cours', 'reprendre-local', { principal: true }) : ''}
        ${plaqueBouton('Nouvelle partie', 'local', { principal: !ctx.partieLocaleEnCours })}
        <label class="bouton ecran-bouton seul-fichier" tabindex="0" role="button">Charger un fichier<input type="file" accept=".json,application/json" data-action="importer" hidden></label>
      </div>
      <hr class="ecran-separateur">
      <h2 class="sur-titre">Points de sauvegarde</h2>
      ${liste}
    </section>
    <div class="ecran-pied seul-pied">${boutonRetour()}</div>
  </main>`, { retour: retourCoin() });
}

// ---------------------------------------------------------------- Beta test

/**
 * Mode « Beta test » (demande de Julian du 13/12/2026) : on y essaie les ajustements de règles avant de les adopter.
 * L'écran dit ce qui change (data/beta-test.json) et mène aux trois façons de jouer, le mode déjà choisi.
 */
let seulBeta = false;
/** « Jouer seul » : le côté de l'affiche dont le sélecteur est ouvert (0 : joueur 1, 1 : joueur 2). */
let coteSeul: 0 | 1 = 0;

/** « Jouer seul » avec les règles du mode Beta test (interrupteur de l'écran ; lu par main.ts, action « local »). */
export const jouerSeulBeta = (): boolean => seulBeta;

/** Les titres des changements, en une phrase : « Actifs sans limite par tour ». */
export const titresBeta = (): string => MODE_BETA.changements.map((c) => c.titre.charAt(0).toLowerCase() + c.titre.slice(1)).join(' ; ') || 'aucun changement pour l\'instant';

/** La liste des changements du mode, pour l'écran « Beta test » et le salon. */
export function listeChangementsBeta(): string {
  if (!MODE_BETA.changements.length) return '<p class="meta">Aucun changement à l\'essai pour l\'instant : les parties suivent les règles du jeu.</p>';
  return `<ul class="beta-changements">${MODE_BETA.changements.map((c) => `<li><strong>${echapper(c.titre)}</strong><span>${echapper(c.texte)}</span></li>`).join('')}</ul>`;
}

function ecranBeta(): string {
  return cadre('beta', `<main class="ecran-contenu beta">
    ${titreCentre(MODE_BETA.nom)}
    <section class="plaque ecran-panneau beta-panneau">
      <p class="beta-intro">${echapper(MODE_BETA.description)}</p>
      <h2 class="sur-titre">Règles à l'essai</h2>
      ${listeChangementsBeta()}
      <hr class="ecran-separateur">
      <h2 class="sur-titre">Jouer en ${echapper(MODE_BETA.nom)}</h2>
      <div class="beta-actions">
        ${plaqueBouton('Trouver un adversaire', 'beta-trouver', { principal: true })}
        ${plaqueBouton('Créer une partie', 'creer', { donnees: { beta: 1 } })}
        ${plaqueBouton('Jouer seul', 'beta-seul')}
      </div>
      <p class="meta">Une partie garde les règles du moment où elle a été créée.</p>
    </section>
    <div class="ecran-pied">${boutonRetour()}</div>
  </main>`, { retour: retourCoin() });
}

// ---------------------------------------------------------------- rejoindre une partie (maquette 18)

function ecranRejoindre(): string {
  const complet = codeSaisi.every(Boolean);
  const cases = codeSaisi.map((c, i) => `<span class="rejoindre-boite${i === 3 ? ' ecart' : ''}"><input class="rejoindre-case" type="text" inputmode="text" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" placeholder=" " data-rang="${i}" aria-label="Caractère ${i + 1} sur ${LONGUEUR_CODE}" value="${echapper(c)}"><i aria-hidden="true"></i></span>`).join('');
  return cadre('rejoindre', `<main class="ecran-contenu rejoindre">
    ${titreCentre('Rejoindre une partie')}
    <form class="rejoindre-formulaire" data-action="rejoindre-form" autocomplete="off" novalidate>
      <section class="plaque ecran-panneau rejoindre-panneau">
        <span class="sur-titre" id="rejoindre-libelle">Code reçu de votre adversaire</span>
        <div class="rejoindre-cases" role="group" aria-labelledby="rejoindre-libelle">${cases}</div>
        <input type="hidden" name="code" value="${echapper(codeSaisi.join(''))}">
        <p class="meta">${LONGUEUR_CODE} caractères, sans tenir compte des majuscules.</p>
      </section>
      <div class="ecran-pied">
        ${boutonRetour()}
        <button type="submit" class="bouton ecran-bouton principal"${complet ? '' : ' disabled'}>Rejoindre</button>
      </div>
    </form>
  </main>`, { retour: retourCoin() });
}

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

/** Disque du camp d'un joueur : ivoire pour le joueur 1, ébène pour le joueur 2 ; cercle pointillé pour un siège libre. */
const pastilleCamp = (siege: 0 | 1, present: boolean) => `<span class="salon-camp ${present ? (siege === 0 ? 'ivoire' : 'ebene') : 'libre'}" aria-hidden="true"></span>`;

function ligneJoueur(d: DonneesSalon, siege: 0 | 1): string {
  const camp = siege === 0 ? 'ivoire' : 'ébène';
  const pseudo = d.pseudos[siege];
  const nom = pseudo
    ? d.moi === siege ? `${echapper(pseudo)} <span class="salon-couleur">(vous)</span>`
      : `<button type="button" class="lien" data-action="profil" data-pseudo="${echapper(pseudo)}" data-info="Voir le profil de ${echapper(pseudo)}.">${echapper(pseudo)}</button>`
    : d.moi === null ? `Joueur ${siege + 1}` : d.moi === siege ? 'Vous' : 'Adversaire';
  if (!d.sieges[siege]) {
    return `<li class="salon-joueur attente">${pastilleCamp(siege, false)}<span class="salon-attente">En attente ${d.moi === null ? `du joueur ${siege + 1}` : "d'un adversaire"}…</span></li>`;
  }
  const etat = d.connectes[siege] ? '<span class="salon-etat pret">prêt</span>' : '<span class="salon-etat absent">déconnecté</span>';
  const deck = d.decks[siege];
  const deckHtml = !deck ? '' : deck.divinite
    ? `<span class="salon-deck deck-${deck.divinite}">${iconeDivinite(deck.divinite, undefined, undefined, 'choix-deck-sceau')}${echapper(deck.nom)}</span>`
    : `<span class="salon-deck deck-cache">${echapper(deck.nom)}</span>`;
  return `<li class="salon-joueur">${pastilleCamp(siege, true)}<span class="salon-nom">${nom} <span class="salon-couleur">· ${camp}</span></span>${deckHtml}${etat}</li>`;
}

/** Écran « Créer une partie » : code à transmettre, joueurs présents, temps par tour, bac à sable, lancement. */
export function rendreSalon(d: DonneesSalon): string {
  const code = d.code.length === LONGUEUR_CODE ? `${d.code.slice(0, 3)}<span class="salon-point" aria-hidden="true">·</span>${d.code.slice(3)}` : echapper(d.code);
  const chronos = CHRONOS.includes(d.chronoSecondes) ? CHRONOS : [...CHRONOS, d.chronoSecondes];
  const complet = d.sieges[0] && d.sieges[1];
  const titre = d.moi === 1 ? 'Rejoindre une partie' : d.moi === null ? 'Partie en préparation' : 'Créer une partie';
  const consigne = complet ? 'Les deux joueurs sont là.' : d.moi === null ? 'La partie attend encore un joueur.' : 'Envoyez ce code ou ce lien à votre adversaire pour qu\'il vous rejoigne.';
  const lancement = d.peutRegler
    ? plaqueBouton('Lancer la partie', 'lancer-partie', { principal: complet, desactive: !complet })
    : d.moi === null
      ? '<p class="salon-patience">Vous regardez cette partie : elle commencera quand son créateur la lancera.</p>'
      // Le joueur qui a rejoint choisit son deck, puis va au plateau (il peut avoir à placer ses Empereurs le premier).
      : `<p class="salon-patience">Choisissez votre deck, puis allez au plateau : le premier joueur y place ses Empereurs.</p>${plaqueBouton('Aller au plateau', 'lancer-partie', { principal: complet, desactive: !complet })}`;
  return cadre('salon', `<main class="ecran-contenu salon">
    ${titreCentre(titre)}
    <section class="plaque ecran-panneau salon-panneau">
      <div class="salon-code">
        <div>
          <span class="sur-titre">Code de la partie</span>
          <p class="salon-code-valeur" aria-label="${echapper([...d.code].join(' '))}">${code}</p>
        </div>
        <button type="button" class="puce salon-copier" data-action="copier" data-lien="${echapper(d.lien)}">Copier le lien</button>
      </div>
      <p class="salon-lien" title="${echapper(d.lien)}">${echapper(d.lien)}</p>
      <p class="meta">${consigne}</p>
      <hr class="ecran-separateur">
      <h2 class="sur-titre">Joueurs</h2>
      <ul class="salon-joueurs">${ligneJoueur(d, 0)}${ligneJoueur(d, 1)}</ul>
      ${d.moi === null ? '' : `<hr class="ecran-separateur">
      <h2 class="sur-titre">Votre deck</h2>
      ${selecteurDeck({ cle: 'salon', actuel: d.monDeck, desactive: !d.peutChoisirDeck })}`}
      <hr class="ecran-separateur">
      <div class="salon-reglage">
        <span class="sur-titre" id="salon-chrono">Temps par tour</span>
        <div class="salon-puces" role="group" aria-labelledby="salon-chrono">
          ${chronos.map((s) => `<button type="button" class="puce" data-action="regler-chrono" data-secondes="${s ?? ''}" aria-pressed="${s === d.chronoSecondes}"${d.peutRegler ? '' : ' disabled'}>${libelleChrono(s)}</button>`).join('')}
        </div>
      </div>
      <div class="salon-reglage">
        <span class="salon-reglage-texte"><span class="sur-titre">Bac à sable</span><span class="meta">Outils de test et annulation pour les deux joueurs.</span></span>
        ${bascule(d.bacASable, 'Bac à sable', 'regler-bac', '', !d.peutRegler)}
      </div>
      <div class="salon-reglage">
        <span class="salon-reglage-texte"><span class="sur-titre">${echapper(MODE_BETA.nom)}</span><span class="meta">Les règles à l'essai : ${echapper(titresBeta())}.</span></span>
        ${bascule(d.beta, MODE_BETA.nom, 'regler-beta', '', !d.peutRegler)}
      </div>
    </section>
    <div class="ecran-pied">
      ${plaqueBouton('Retour', 'quitter-salon')}
      ${lancement}
    </div>
  </main>`, { retour: retourCoin({ action: 'quitter-salon' }) });
}

// ---------------------------------------------------------------- fin de partie (maquette 19)

/** Jeton d'Empereur barré d'un trait : l'Empereur vaincu. */
function empereurBarre(camp: 'ivoire' | 'ebene'): string {
  return `<span class="fin-empereur">${jetonPion({ camp, familles: ['neutre'], atk: null, pv: null, motsCles: [], couronne: true })}
    <svg class="fin-barre" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><path class="fin-trait" d="M-3.3 3.3 L103.3 96.7" pathLength="1"/><path class="fin-reflet" d="M4.7 10 L98 91.3" pathLength="1"/></svg>
  </span>`;
}

/** Panneau de fin de partie, à placer dans une surcouche : Empereur vaincu, issue, trois chiffres, suite à donner. */
export function rendreFinDePartie(d: DonneesFin): string {
  installerDessins();
  const entree = dernierRendu !== 'fin';
  dernierRendu = 'fin';
  // Les camps suivent les joueurs (joueur 1 ivoire, joueur 2 ébène) : main.ts dit quels Empereurs sont tombés.
  const empereurs = d.vaincus.map(empereurBarre).join('');
  const chiffres: [number, string][] = [[d.tours, d.tours > 1 ? 'Tours' : 'Tour'], [d.pionsElimines, d.pionsElimines > 1 ? 'Pions éliminés' : 'Pion éliminé'], [d.cartesJouees, d.cartesJouees > 1 ? 'Cartes jouées' : 'Carte jouée']];
  return `<section class="fin-partie fin-${d.issue}${d.vaincus.length > 1 ? ' fin-plusieurs' : ''}${entree ? ' entree' : ''}" aria-labelledby="fin-titre">
    <span class="fin-halo" aria-hidden="true"></span>
    ${empereurs ? `<div class="fin-empereurs" aria-hidden="true">${empereurs}</div>` : ''}
    <h2 class="fin-titre${d.titre.length > 14 ? ' long' : ''}" id="fin-titre">${echapper(d.titre)}</h2>
    <p class="fin-texte">${echapper(d.texte)}</p>
    <dl class="plaque ecran-panneau fin-chiffres">${chiffres.map(([n, libelle]) => `<div><dt>${libelle}</dt><dd>${n}</dd></div>`).join('')}</dl>
    ${d.decks ? `<p class="fin-decks">${echapper(d.decks)}</p>` : ''}
    ${d.gain ? `<p class="fin-gain">${echapper(d.gain)}</p>` : ''}
    <div class="fin-actions">
      ${plaqueBouton('Menu principal', 'menu-principal')}
      ${d.changerDeck ? plaqueBouton('Changer de deck', 'changer-deck', { donnees: { ecran: d.changerDeck } }) : ''}
      ${d.revanche ? plaqueBouton('Revanche', 'revanche', { principal: true }) : ''}
    </div>
    <button type="button" class="bouton discret fin-voir" data-action="masquer-surcouche">Voir le plateau</button>
  </section>`;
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
      ${chapitres.map((ch, i) => `<li><button type="button" class="livret-chapitre" data-action="livret-chapitre" data-index="${i}"${i === livret.chapitre ? ' aria-current="true"' : ''}>${i + 1}. ${ch.titre}</button></li>`).join('')}
    </ol></nav>
    <article class="livret-feuille" aria-label="Chapitre ${livret.chapitre + 1} : ${echapper(c.titre.replace(/<[^>]+>/g, ''))}">
      ${coins}
      <div class="livret-fenetre"><div class="livret-colonnes" data-page="${page}" style="--page:${page}">
        <h2 class="livret-titre">${livret.chapitre + 1}. ${typo(c.titre)}</h2>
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

function ecranRegles(ctx: ContexteEcrans): string {
  return cadre('regles', `<main class="regles">
    <h1 class="ecran-titre-gauche">Règles du jeu</h1>
    ${rendreLivret(ctx.optionsRegles)}
    <footer class="regles-pied">${boutonRetour()}<p class="meta">Les flèches ← et → du clavier tournent les pages.</p></footer>
  </main>`, { voile: true });
}

// ---------------------------------------------------------------- options (maquette 22)

type ReglageBascule = 'son' | 'confirmerFinTour' | 'aidesSurvol';
const BASCULES: readonly ReglageBascule[] = ['son', 'confirmerFinTour', 'aidesSurvol'];
let pleinEcranSuivi = false;

const enPleinEcran = () => typeof document !== 'undefined' && !!document.fullscreenElement;

/** Tient l'interrupteur « Plein écran » à jour quand on en sort par la touche Échap. */
function suivrePleinEcran(): void {
  if (pleinEcranSuivi || typeof document === 'undefined') return;
  pleinEcranSuivi = true;
  document.addEventListener('fullscreenchange', () => {
    for (const b of document.querySelectorAll('[data-action="plein-ecran"]')) b.setAttribute('aria-pressed', String(enPleinEcran()));
  });
}

const ligneOption = (libelle: string, controle: string, classe = '') => `<div class="options-ligne${classe ? ` ${classe}` : ''}"><span class="options-libelle">${libelle}</span>${controle}</div>`;

/** Le contenu de l'écran Options, sans le cadre d'écran : il sert aussi en surcouche pendant une partie. */
export function rendrePanneauOptions(): string {
  suivrePleinEcran();
  const r = reglages();
  const zoom = zoomActuel();
  const pleinEcranPossible = typeof document !== 'undefined' && document.fullscreenEnabled;
  const vitesses = VITESSES.map((v) => `<button type="button" class="puce" data-action="option-vitesse" data-valeur="${v.valeur}" aria-pressed="${v.valeur === r.vitesseAnimations}">${echapper(v.libelle)}</button>`).join('');
  return `<div class="plaque ecran-panneau options-panneau">
    <section aria-labelledby="options-son">
      <h2 class="sur-titre options-section" id="options-son">Son</h2>
      ${ligneOption('Musique <em class="meta">à venir</em>', '<span class="options-curseur" aria-hidden="true"><i></i></span>', 'inactive')}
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
      ${ligneOption('Taille des cartes lues', `<span class="options-zoom" role="group" aria-label="Taille des cartes lues">
        <button type="button" class="bouton petit" data-action="zoom" data-pas="-1" aria-label="Réduire les cartes"${zoom <= ZOOM_MIN ? ' disabled' : ''}>−</button>
        <span class="options-zoom-valeur">${Math.round(zoom * 100)} %</span>
        <button type="button" class="bouton petit" data-action="zoom" data-pas="1" aria-label="Agrandir les cartes"${zoom >= ZOOM_MAX ? ' disabled' : ''}>+</button>
      </span>`)}
      ${ligneOption('Langue', '<span class="options-langue" aria-disabled="true" data-info="Le jeu n\'existe qu\'en français pour l\'instant.">Français<svg viewBox="0 0 12 8" aria-hidden="true" focusable="false"><path d="M1 1.5 l5 5 5 -5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></span>', 'inactive')}
    </section>
  </div>`;
}

function ecranOptions(): string {
  return cadre('options', `<main class="ecran-contenu options">
    ${titreCentre('Options')}
    ${rendrePanneauOptions()}
    <div class="ecran-pied options-pied">${boutonRetour()}<p class="meta">Chaque réglage est enregistré aussitôt, dans ce navigateur.</p></div>
  </main>`, { retour: retourCoin() });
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
    case 'plein-ecran': {
      // L'interrupteur suit l'évènement fullscreenchange : le navigateur peut refuser.
      const demande = enPleinEcran() ? document.exitFullscreen() : document.documentElement.requestFullscreen();
      demande.catch(() => { /* refusé par le navigateur : l'interrupteur reste où il est */ });
      return true;
    }
    default: return false;
  }
}

// ---------------------------------------------------------------- rendu et évènements

/** HTML complet de l'écran courant, à mettre dans #app. */
export function rendreEcran(ctx: ContexteEcrans): string {
  const impose = ecranImpose(ecran);
  if (impose !== null) return impose;
  switch (ecran) {
    case 'menu': return ecranMenu(ctx);
    case 'trouver': return ecranTrouver();
    case 'ordinateur': return ecranOrdinateur();
    case 'beta': return ecranBeta();
    case 'jouer-seul': return ecranJouerSeul(ctx);
    case 'rejoindre': return ecranRejoindre();
    case 'mes-decks': return ecranMesDecks();
    case 'boutique': return ecranBoutique();
    case 'regles': return ecranRegles(ctx);
    case 'options': return ecranOptions();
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
  if (ecran === 'trouver' && clicTrouver(el, () => { allerA('menu'); rerendre(); })) return true;
  if (ecran === 'ordinateur' && clicOrdinateur(el, () => { allerA('menu'); rerendre(); })) return true;
  switch (el.dataset.action) {
    case 'profil': if (el.dataset.pseudo) void ouvrirProfil(el.dataset.pseudo); return true;
    case 'seul-beta': seulBeta = !seulBeta; rerendre(); return true;
    case 'seul-cote': coteSeul = el.dataset.cote === '1' ? 1 : 0; rerendre(); return true;
    case 'beta-seul': seulBeta = true; allerA('jouer-seul'); rerendre(); return true;
    case 'beta-trouver': choisirModeFile('beta'); allerA('trouver'); rerendre(); return true;
    case 'mes-decks': ouvrirMesDecks(); rerendre(); return true;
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
    case 'option': case 'option-vitesse': case 'plein-ecran': return clicOptions(el);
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
