// Écrans hors partie, selon la direction artistique « encre et parchemin » (docs/direction-artistique, maquettes 16 à
// 22) : menu principal, jouer seul, salon d'une partie en ligne, rejoindre, fin de partie, Collection (l'ancienne
// bibliothèque des cartes, avec ce que le joueur possède), livret de règles, options ; les écrans de compte
// (connexion, inscription, choix du deck de départ…) viennent de compte.ts, qui impose la connexion avant tout. Ce fichier rend du HTML et tient l'état propre à ces écrans (écran courant, filtres de
// la bibliothèque, chapitre du livret, code en cours de saisie) ; main.ts l'insère dans la page et lui transmet les
// clics et les saisies. Les actions qui touchent la partie (créer, rejoindre, charger…) sont seulement émises ici,
// par un attribut data-action que main.ts traite. Style : ecrans.css.

import { MODELES, NOMS_DECKS } from '../moteur/cartes.ts';
import { DECKS } from '../moteur/types.ts';
import type { Categorie, Deck, Modele, MotCle, OptionsRegles } from '../moteur/types.ts';
import { ajusterTextes, carteHtml, echapper, ficheModele, infoMotCle } from './carte.ts';
import {
  iconeDivinite, iconeMotCle, iconeRarete, imageDeFond, installerDessins, jetonPion, logoSvg, MOTS_CLES, PARCHEMIN_CLAIR, PLATEAU, plateauSvg, TEINTES,
} from './dessin.ts';
import { clicChoixDeck, decksSeul, selecteurDeck } from './choix-deck.ts';
import type { ChoixDeck } from './choix-deck.ts';
import { chapitresLivret, REGLES_MOTS_CLES } from './livret.ts';
import type { BlocLivret } from './livret.ts';
import { clicCompte, ECRANS_COMPTE, ecranImpose, lienMenuCompte, oublierNote, rendreEcranCompte, soumissionCompte } from './compte.ts';
import { bilanCollection, collectionChargee, maBoutique, partiesEnCours, possedees } from './ma-collection.ts';
import { clicBoutique, ecranBoutique, ecusTexte, entrerBoutique } from './boutique.ts';
import { apresRenduMesDecks, clicMesDecks, ecranMesDecks, ouvrirMesDecks, quitterMesDecks, saisieMesDecks, soumissionMesDecks } from './mes-decks.ts';
import type { EcranCompte } from './compte.ts';
import { reglages, regler, VITESSES } from './options.ts';
import { choisirModeFile, clicTrouver, ecranTrouver, entrerTrouver, ouvrirProfil, quitterTrouver } from './mise-en-relation.ts';
import { MODE_BETA } from '../moteur/beta.ts';
import { ZOOM_MAX, ZOOM_MIN, zoomActuel } from './zoom.ts';

// ---------------------------------------------------------------- contrat avec main.ts

export type Ecran = 'menu' | 'trouver' | 'beta' | 'jouer-seul' | 'rejoindre' | 'bibliotheque' | 'mes-decks' | 'boutique' | 'regles' | 'options' | EcranCompte;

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
}

// ---------------------------------------------------------------- état des écrans

const ECRANS: readonly Ecran[] = ['menu', 'trouver', 'beta', 'jouer-seul', 'rejoindre', 'bibliotheque', 'mes-decks', 'boutique', 'regles', 'options'];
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
  biblio.curseur = null;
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

/** Fond d'un écran : le plateau incliné de 8°, assombri vers les bords ; `voile` l'assombrit encore (bibliothèque, règles). */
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
function bascule(active: boolean, libelle: string, action: string, donnees = '', desactive = false): string {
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
    ['Trouver un adversaire', 'ecran', 'trouver'], ['Créer une partie', 'creer', null], ['Rejoindre une partie', 'ecran', 'rejoindre'], ['Jouer seul (test)', 'ecran', 'jouer-seul'],
    [MODE_BETA.nom, 'ecran', 'beta'], ['Mes decks', 'mes-decks', null], ['Collection', 'ecran', 'bibliotheque'], [boutonMenuBoutique(), 'ecran', 'boutique'], ['Règles du jeu', 'ecran', 'regles'], ['Options', 'ecran', 'options'],
  ];
  const parties = partiesEnCours();
  const reprises = parties.length ? `<section class="plaque menu-parties" aria-label="Vos parties en cours">
      <h2 class="sur-titre">Vos parties en cours</h2>
      <ul>${parties.slice(0, 4).map((p) => `<li><span class="menu-partie-code">${p.code}</span>
        <span class="meta">${p.adversaire ? `contre <button type="button" class="lien" data-action="profil" data-pseudo="${echapper(p.adversaire)}">${echapper(p.adversaire)}</button>` : 'en attente d\'un adversaire'} · ${p.commencee ? `tour ${p.tour}` : 'au salon'}</span>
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
      <h2 class="sur-titre">Deck du joueur 1 (ivoire)</h2>
      ${selecteurDeck({ cle: 'seul-0', actuel: decksSeul()[0] })}
      <h2 class="sur-titre">Deck du joueur 2 (ébène)</h2>
      ${selecteurDeck({ cle: 'seul-1', actuel: decksSeul()[1] })}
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
      ${plaqueBouton('Retour', 'menu-en-ligne')}
      ${lancement}
    </div>
  </main>`, { retour: retourCoin({ action: 'menu-en-ligne' }) });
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
    ${d.gain ? `<p class="fin-gain">${echapper(d.gain)}</p>` : ''}
    <div class="fin-actions">
      ${plaqueBouton('Menu principal', 'menu-principal')}
      ${d.revanche ? plaqueBouton('Revanche', 'revanche', { principal: true }) : ''}
    </div>
    <button type="button" class="bouton discret fin-voir" data-action="masquer-surcouche">Voir le plateau</button>
  </section>`;
}

// ---------------------------------------------------------------- bibliothèque des cartes (maquette 20)

type GroupeFiltre = 'divinite' | 'type' | 'rarete' | 'cout' | 'mot';
type CleTri = 'cout' | 'nom' | 'attaque' | 'pv' | 'rarete' | 'divinite';
type FamilleCarte = Deck | 'universelles';

const GROUPES: readonly GroupeFiltre[] = ['divinite', 'type', 'rarete', 'cout', 'mot'];
const FAMILLES: readonly FamilleCarte[] = [...DECKS, 'universelles'];
const CATEGORIES: readonly Categorie[] = ['Pion', 'Sort', 'Bâtiment'];
const RARETES: readonly string[] = ['Commun', 'Rare', 'Épique'];
const COUT_MAX = 6;
const TRIS: readonly { cle: CleTri; libelle: string }[] = [
  { cle: 'cout', libelle: 'Coût' }, { cle: 'nom', libelle: 'Nom' }, { cle: 'attaque', libelle: 'Attaque' },
  { cle: 'pv', libelle: 'PV' }, { cle: 'rarete', libelle: 'Rareté' }, { cle: 'divinite', libelle: 'Divinité' },
];
/** Cartes rendues d'un coup : quatre rangées de six ; la suite vient en faisant défiler la grille. */
const LOT = 24;

const filtresVides = (): Record<GroupeFiltre, Set<string>> => ({ divinite: new Set(), type: new Set(), rarete: new Set(), cout: new Set(), mot: new Set() });

const biblio = {
  recherche: '',
  /** Position du curseur dans la recherche, pour la retrouver après un rendu complet ; null : le champ n'a pas la main. */
  curseur: null as number | null,
  filtres: filtresVides(),
  tri: 'cout' as CleTri,
  croissant: true,
  visibles: LOT,
  defilement: 0,
  /** Case « Seulement mes cartes » : ne montrer que les cartes possédées. */
  miennes: false,
};

const nomFamille = (f: FamilleCarte) => (f === 'universelles' ? 'Universelles' : NOMS_DECKS[f]);
const sansAccents = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Coût total d'une carte : pièces d'or et faveurs additionnées (un coût « X » compte pour 0). */
function coutTotal(m: Modele): number {
  let total = m.coutDollars;
  for (const v of Object.values(m.coutFaveurs)) if (typeof v === 'number') total += v;
  return total;
}

/** Divinités d'une carte : son deck et, pour une hybride, celles dont elle coûte des faveurs. */
function famillesDe(m: Modele): FamilleCarte[] {
  if (m.deck === 'universelles') return ['universelles'];
  return DECKS.filter((d) => d === m.deck || m.coutFaveurs[d] !== undefined);
}

const attaqueDe = (m: Modele) => (m.categorie === 'Pion' && typeof m.atk === 'number' ? m.atk : null);
const vieDe = (m: Modele) => (m.categorie !== 'Sort' && typeof m.pv === 'number' ? m.pv : null);

const textesRecherche = new Map<string, string>();
/** Ce que la recherche parcourt : nom, effet, types, catégorie, rareté, divinités et mots-clés de la carte. */
function texteRecherche(m: Modele): string {
  let t = textesRecherche.get(m.id);
  if (t === undefined) {
    t = sansAccents([m.nom, m.effet, m.types.join(' '), m.categorie, m.rarete, famillesDe(m).map(nomFamille).join(' '), m.motsCles.join(' ')].join(' '));
    textesRecherche.set(m.id, t);
  }
  return t;
}

function comparerCartes(a: Modele, b: Modele): number {
  const sens = biblio.croissant ? 1 : -1;
  const parNom = a.nom.localeCompare(b.nom, 'fr');
  let ecart = 0;
  switch (biblio.tri) {
    case 'nom': return parNom * sens;
    case 'cout': ecart = coutTotal(a) - coutTotal(b); break;
    case 'attaque': case 'pv': {
      // Les cartes sans cette statistique (sorts, valeurs « X ») vont à la fin, dans les deux sens du tri.
      const va = biblio.tri === 'attaque' ? attaqueDe(a) : vieDe(a), vb = biblio.tri === 'attaque' ? attaqueDe(b) : vieDe(b);
      if (va === null || vb === null) return va === vb ? parNom : va === null ? 1 : -1;
      ecart = va - vb;
      break;
    }
    case 'rarete': ecart = RARETES.indexOf(a.rarete) - RARETES.indexOf(b.rarete); break;
    case 'divinite': ecart = FAMILLES.indexOf(a.deck) - FAMILLES.indexOf(b.deck); break;
  }
  return ecart * sens || parNom;
}

/** La bibliothèque montre les cartes des decks ; les cartes Récompense ne se découvrent qu'en jeu, avec leur quête. */
const CARTES_BIBLIO: Modele[] = [...MODELES.values()].filter((m) => !m.recompense);

/** Les cartes qui passent la recherche et les filtres, triées. Dans un groupe, une valeur cochée suffit ; les mots-clés cochés doivent tous y être. */
function resultatsBiblio(): Modele[] {
  const mots = sansAccents(biblio.recherche).split(/\s+/).filter(Boolean);
  const f = biblio.filtres;
  return CARTES_BIBLIO.filter((m) => {
    if (biblio.miennes && !possedees(m.id)) return false;
    if (f.divinite.size && !famillesDe(m).some((d) => f.divinite.has(d))) return false;
    if (f.type.size && !f.type.has(m.categorie)) return false;
    if (f.rarete.size && !f.rarete.has(m.rarete)) return false;
    if (f.cout.size && !f.cout.has(String(Math.min(coutTotal(m), COUT_MAX)))) return false;
    if (f.mot.size && ![...f.mot].every((k) => m.motsCles.includes(k as MotCle))) return false;
    if (!mots.length) return true;
    const texte = texteRecherche(m);
    return mots.every((mot) => texte.includes(mot));
  }).sort(comparerCartes);
}

/** Les cartes de la grille. Chacune porte le nombre d'exemplaires possédés (pastille dessinée en CSS) ; une carte qu'on n'a pas est éteinte. */
const cartesBiblio = (liste: Modele[], debut: number, fin: number) => liste.slice(debut, fin).map((m) => {
  const n = possedees(m.id);
  // Versions obtenues (étape 6) : notées à la suite du nombre, en attendant leur dessin.
  const p = collectionChargee()?.cartes[m.id];
  const versions = p ? [p.foil && 'foil', p.fullArt && 'full art', p.fullArtFoil && 'full art foil'].filter(Boolean).join(', ') : '';
  return carteHtml(ficheModele(m), {
    action: 'lire-carte', donnees: { modele: m.id, possede: n ? `× ${n}${versions ? ` · ${versions}` : ''}` : 'Non possédée' }, largeur: '100%',
    classes: ['biblio-carte', ...(n ? [] : ['absente'])], titre: n ? `Vous en possédez ${n}${versions ? ` (et en ${versions})` : ''}.` : 'Vous ne possédez pas cette carte.',
  });
}).join('');

const libelleSuite = (reste: number) => `Afficher la suite · ${pluriel(reste, 'carte')}`;
const libelleCompte = (n: number) => `${pluriel(n, 'carte')} sur ${CARTES_BIBLIO.length}`;

/** Ce que le joueur possède, sous le titre de la Collection. */
function resumeCollection(): string {
  const { modeles, exemplaires } = bilanCollection();
  return `Vous possédez ${pluriel(modeles, 'carte')} sur ${CARTES_BIBLIO.length}, ${pluriel(exemplaires, 'exemplaire')} en tout.`;
}

function grilleBiblio(liste: Modele[]): string {
  if (!liste.length) return `<p class="biblio-vide">${biblio.miennes ? 'Aucune carte de votre collection ne correspond à cette recherche et à ces filtres.' : 'Aucune carte ne correspond à cette recherche et à ces filtres.'}</p>`;
  const visibles = Math.min(biblio.visibles, liste.length);
  return cartesBiblio(liste, 0, visibles) + (visibles < liste.length ? `<button type="button" class="bouton biblio-suite" data-action="biblio-suite">${libelleSuite(liste.length - visibles)}</button>` : '');
}

const boutonFiltre = (groupe: GroupeFiltre, valeur: string, classe: string, contenu: string, attributs = '') =>
  `<button type="button" class="${classe}" data-action="biblio-filtre" data-groupe="${groupe}" data-valeur="${echapper(valeur)}" aria-pressed="${biblio.filtres[groupe].has(valeur)}"${attributs}>${contenu}</button>`;

function filtresBiblio(): string {
  const divinites = FAMILLES.map((f) => boutonFiltre('divinite', f, 'biblio-sceau', f === 'universelles' ? 'U' : iconeDivinite(f, PARCHEMIN_CLAIR, TEINTES[f].base),
    ` style="--teinte:${TEINTES[f].base}" aria-label="${nomFamille(f)}" data-info="${nomFamille(f)}"`)).join('');
  const types = CATEGORIES.map((c) => boutonFiltre('type', c, 'puce', c)).join('');
  const raretes = RARETES.map((r) => boutonFiltre('rarete', r, 'puce biblio-rarete', `${iconeRarete(r)}${r}`)).join('');
  const couts = Array.from({ length: COUT_MAX + 1 }, (_, n) => boutonFiltre('cout', String(n), 'puce biblio-cout', n === COUT_MAX ? `${n}+` : String(n),
    ` aria-label="Coût ${n}${n === COUT_MAX ? ' ou plus' : ''}"`)).join('');
  const mots = MOTS_CLES.map((k) => boutonFiltre('mot', k, 'biblio-mot-cle', iconeMotCle(k, 'ebene'), ` aria-label="${k}" data-info="${echapper(infoMotCle(k))}"`)).join('');
  return `<div class="biblio-miennes"><span class="sur-titre" id="biblio-miennes">Seulement mes cartes</span>${bascule(biblio.miennes, 'Seulement mes cartes', 'biblio-miennes')}</div>
    <h2 class="sur-titre">Divinité</h2><div class="biblio-groupe biblio-divinites">${divinites}</div>
    <h2 class="sur-titre">Type</h2><div class="biblio-groupe">${types}</div>
    <h2 class="sur-titre">Rareté</h2><div class="biblio-groupe biblio-raretes">${raretes}</div>
    <h2 class="sur-titre" data-info="Coût : Pièces d'Or (PO) et faveurs additionnées.">Coût</h2><div class="biblio-groupe biblio-couts">${couts}</div>
    <h2 class="sur-titre" data-info="Mots-clés : les cartes affichées ont tous les mots-clés cochés.">Mots-clés</h2><div class="biblio-groupe biblio-mots-cles">${mots}</div>
    <button type="button" class="biblio-reinitialiser" data-action="biblio-reinitialiser">Réinitialiser les filtres</button>`;
}

function trisBiblio(): string {
  return TRIS.map(({ cle, libelle }) => {
    const actif = cle === biblio.tri;
    const ordre = actif ? (biblio.croissant ? 'croissant' : 'décroissant') : '';
    return `<button type="button" class="puce" data-action="biblio-tri" data-tri="${cle}" aria-pressed="${actif}"${actif ? ` aria-label="${libelle}, ordre ${ordre} : cliquer pour l'inverser"` : ''}>${libelle}${actif ? `<svg class="biblio-fleche${biblio.croissant ? '' : ' bas'}" viewBox="0 0 10 10" aria-hidden="true" focusable="false"><path d="M5 1 L9.5 9 H.5Z" fill="currentColor"/></svg>` : ''}</button>`;
  }).join('');
}

function ecranBibliotheque(): string {
  const liste = resultatsBiblio();
  return cadre('bibliotheque', `<main class="biblio">
    <header class="biblio-entete">
      <div class="biblio-titre"><h1 class="ecran-titre-gauche">Collection</h1><p class="meta biblio-resume">${resumeCollection()}</p></div>
      <label class="biblio-recherche">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15 15 l6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>
        <input type="search" class="biblio-champ" data-champ="biblio-recherche" placeholder="Rechercher une carte, un mot-clé…" aria-label="Rechercher une carte par son nom, son texte, son type ou un mot-clé" autocomplete="off" spellcheck="false" value="${echapper(biblio.recherche)}">
      </label>
    </header>
    <aside class="plaque ecran-panneau biblio-filtres" aria-label="Filtres">${filtresBiblio()}</aside>
    <div class="biblio-tri"><span class="sur-titre">Trier par</span><span class="biblio-tris" role="group" aria-label="Trier par">${trisBiblio()}</span><span class="biblio-compte" role="status">${libelleCompte(liste.length)}</span></div>
    <div class="biblio-grille" tabindex="-1">${grilleBiblio(liste)}</div>
    <footer class="biblio-pied">${boutonRetour()}<p class="meta">Cliquez sur une carte pour l'afficher en grand.</p></footer>
  </main>`, { voile: true });
}

let observateurSuite: IntersectionObserver | null = null;

/** Ajoute à la grille le lot de cartes suivant, sans la rendre de nouveau. */
function chargerSuite(grille: HTMLElement): void {
  const liste = resultatsBiblio(), debut = Math.min(biblio.visibles, liste.length);
  const bouton = grille.querySelector<HTMLElement>('.biblio-suite');
  if (debut >= liste.length) return bouton?.remove();
  biblio.visibles = Math.min(liste.length, debut + LOT);
  const html = cartesBiblio(liste, debut, biblio.visibles);
  if (bouton) bouton.insertAdjacentHTML('beforebegin', html);
  else grille.insertAdjacentHTML('beforeend', html);
  ajusterTextes(grille);
  if (!bouton) return;
  if (biblio.visibles >= liste.length) bouton.remove();
  else {
    bouton.textContent = libelleSuite(liste.length - biblio.visibles);
    // Observé de nouveau : si le bouton est encore en vue, le lot suivant vient aussitôt.
    observateurSuite?.unobserve(bouton);
    observateurSuite?.observe(bouton);
  }
}

/** Suit le défilement de la grille (pour le retrouver après un rendu) et charge la suite quand on approche du bas. */
function brancherGrille(grille: HTMLElement): void {
  observateurSuite?.disconnect();
  observateurSuite = null;
  if (!grille.dataset.branchee) {
    grille.dataset.branchee = '1';
    grille.addEventListener('scroll', () => { biblio.defilement = grille.scrollTop; }, { passive: true });
  }
  const bouton = grille.querySelector('.biblio-suite');
  if (!bouton || typeof IntersectionObserver === 'undefined') return;
  observateurSuite = new IntersectionObserver((entrees) => {
    if (entrees.some((e) => e.isIntersecting)) chargerSuite(grille);
  }, { root: grille, rootMargin: '0px 0px 600px 0px' });
  observateurSuite.observe(bouton);
}

/** Rend de nouveau la grille et le compteur, sans toucher au reste de l'écran (la recherche garde la main). */
function majGrille(racine: HTMLElement): void {
  const grille = racine.querySelector<HTMLElement>('.biblio-grille');
  if (!grille) return;
  const liste = resultatsBiblio();
  biblio.visibles = LOT;
  biblio.defilement = 0;
  grille.innerHTML = grilleBiblio(liste);
  grille.scrollTop = 0;
  const compte = racine.querySelector('.biblio-compte');
  if (compte) compte.textContent = libelleCompte(liste.length);
  ajusterTextes(grille);
  brancherGrille(grille);
}

function clicBiblio(el: HTMLElement): boolean {
  const racine = el.closest<HTMLElement>('.biblio');
  if (!racine) return false;
  const d = el.dataset;
  switch (d.action) {
    case 'biblio-filtre': {
      const groupe = GROUPES.find((g) => g === d.groupe), valeur = d.valeur ?? '';
      if (!groupe) return true;
      const coches = biblio.filtres[groupe];
      if (!coches.delete(valeur)) coches.add(valeur);
      el.setAttribute('aria-pressed', String(coches.has(valeur)));
      break;
    }
    case 'biblio-tri': {
      const tri = TRIS.find((t) => t.cle === d.tri);
      if (!tri) return true;
      if (tri.cle === biblio.tri) biblio.croissant = !biblio.croissant;
      else { biblio.tri = tri.cle; biblio.croissant = true; }
      const tris = racine.querySelector<HTMLElement>('.biblio-tris');
      if (tris) {
        tris.innerHTML = trisBiblio();
        tris.querySelector<HTMLElement>(`[data-tri="${tri.cle}"]`)?.focus({ preventScroll: true });
      }
      break;
    }
    case 'biblio-miennes': {
      biblio.miennes = !biblio.miennes;
      el.setAttribute('aria-pressed', String(biblio.miennes));
      break;
    }
    case 'biblio-reinitialiser': {
      biblio.filtres = filtresVides();
      for (const b of racine.querySelectorAll('[data-action="biblio-filtre"]')) b.setAttribute('aria-pressed', 'false');
      break;
    }
    case 'biblio-suite': {
      const grille = racine.querySelector<HTMLElement>('.biblio-grille');
      if (grille) chargerSuite(grille);
      return true;
    }
    default: return false;
  }
  majGrille(racine);
  return true;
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
    case 'beta': return ecranBeta();
    case 'jouer-seul': return ecranJouerSeul(ctx);
    case 'rejoindre': return ecranRejoindre();
    case 'bibliotheque': return ecranBibliotheque();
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
  const grille = racine.querySelector<HTMLElement>('.biblio-grille');
  if (grille) {
    grille.scrollTop = biblio.defilement;
    brancherGrille(grille);
    const champ = racine.querySelector<HTMLInputElement>('.biblio-champ');
    if (champ && biblio.curseur !== null) {
      champ.focus({ preventScroll: true });
      const c = Math.min(biblio.curseur, champ.value.length);
      champ.setSelectionRange(c, c);
    }
  }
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
  if (!(el instanceof HTMLInputElement)) biblio.curseur = null;
  if (clicChoixDeck(el, rerendre)) return true;
  if (ecran === 'mes-decks' && clicMesDecks(el, cible, rerendre)) return true;
  if (ecran === 'boutique' && clicBoutique(el)) return true;
  if (ecran === 'trouver' && clicTrouver(el, () => { allerA('menu'); rerendre(); })) return true;
  switch (el.dataset.action) {
    case 'profil': if (el.dataset.pseudo) void ouvrirProfil(el.dataset.pseudo); return true;
    case 'seul-beta': seulBeta = !seulBeta; rerendre(); return true;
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
    case 'biblio-filtre': case 'biblio-tri': case 'biblio-miennes': case 'biblio-reinitialiser': case 'biblio-suite': return clicBiblio(el);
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
  if (cible instanceof HTMLInputElement && cible.dataset.champ === 'biblio-recherche') {
    const racine = cible.closest<HTMLElement>('.biblio');
    if (!racine) return false;
    if (ev.type === 'keydown') {
      const touche = (ev as KeyboardEvent).key;
      if (touche === 'Tab') { biblio.curseur = null; return false; }
      if (touche !== 'Escape') return true;
      // Échap vide la recherche ; sur un champ déjà vide, la touche revient à la page.
      if (!cible.value) return false;
      cible.value = '';
    }
    if (cible.value !== biblio.recherche) {
      biblio.recherche = cible.value;
      majGrille(racine);
    }
    // Un évènement change vient quand le champ perd la main : il ne faut pas la lui rendre au prochain rendu.
    biblio.curseur = ev.type === 'change' ? null : cible.selectionStart ?? cible.value.length;
    return true;
  }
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
