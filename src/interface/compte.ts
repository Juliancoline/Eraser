// Comptes joueurs dans la page : le compte connecté, les écrans de connexion, d'inscription, de mot de passe oublié,
// de nouveau mot de passe, de confirmation de l'adresse e-mail et « Mon compte ». Le serveur tient la session dans un
// cookie HttpOnly (src/serveur/application.ts, routes /api/compte/…) : la page ne voit jamais de jeton de session.
//
// Un compte est obligatoire pour jouer (réponse de Julian du 13/12/2026) : tant que personne n'est connecté, la page
// ne montre que la connexion et ses écrans voisins (ecranImpose). Une fois connecté, le joueur qui n'a pas encore de
// deck de départ le choisit (il en reçoit toutes les cartes dans sa collection), ou donne le code des testeurs, qui
// ouvre toutes les cartes. La collection, les decks du joueur, sa partie « Jouer seul » et ses parties en ligne sont
// chargés ici à la connexion (GET /api/collection, /api/decks, /api/seul, /api/parties, /api/boutique) et gardés dans ma-collection.ts.
//
// Ces écrans sont rendus par ecrans.ts (qui fournit le cadre commun : fond, titre, boutons) ; ce fichier tient leur
// état et traite leurs formulaires. Une erreur s'écrit sur place, dans le formulaire, sans tout redessiner : ce qui a
// été tapé reste dans les champs. Les liens reçus par e-mail ouvrent la page avec ?confirmer=… ou ?reinitialiser=….

import { NOMS_DECKS } from '../moteur/cartes.ts';
import { DECKS_DEPART, DECKS_DU_JEU } from '../moteur/decks-depart.ts';
import { echapper } from './carte.ts';
import { allerA, sceneAcces } from './ecrans.ts';
import { jetonTable, tiroirAcces } from './scene-menu.ts';
import { nomsDivinites, partsDivinites } from './couleurs-deck.ts';
import { htmlChargement } from './chargement.ts';
import { historiqueHtml } from './historique.ts';
import type { LigneHistorique } from '../serveur/profils.ts';
import type { DeckJoueur } from '../moteur/decks-joueur.ts';
import { collectionChargee, retenirBoutique, retenirCollection, retenirDecks, retenirParties, retenirSeul } from './ma-collection.ts';
import type { BoutiqueVue } from '../serveur/boutique.ts';
import type { DonneesSeul, MaCollection, PartieEnCours, PointSeul } from './ma-collection.ts';

export interface CompteVu { pseudo: string; email: string; creeLe: string }

export type EcranCompte = 'connexion' | 'inscription' | 'courriel-envoye' | 'oubli' | 'reinitialiser' | 'confirmer' | 'compte';
export const ECRANS_COMPTE: readonly EcranCompte[] = ['connexion', 'inscription', 'courriel-envoye', 'oubli', 'reinitialiser', 'confirmer', 'compte'];
/**
 * Les écrans qu'on peut voir sans être connecté : ceux du compte, et depuis le 22/12/2026 le menu du visiteur, les
 * règles et les options (demande de Julian : « autorise une personne non connectée à aller sur le menu »). Le visiteur
 * y trouve le tutoriel à la place de « Jouer » ; la Collection et la Boutique demandent de se connecter.
 */
const ECRANS_SANS_COMPTE: readonly string[] = ['connexion', 'inscription', 'courriel-envoye', 'oubli', 'reinitialiser', 'confirmer', 'menu', 'regles', 'options'];

// Mêmes limites que le serveur (comptes.ts) : elles ne servent ici qu'à aider la saisie, le serveur vérifie tout.
const PSEUDO_MIN = 3, PSEUDO_MAX = 20, MDP_MIN = 8;

interface Note { texte: string; genre: 'erreur' | 'info' }

const etat = {
  /** undefined : pas encore demandé au serveur ; null : personne n'est connecté. */
  compte: undefined as CompteVu | null | undefined,
  /** Faux si le serveur ne répond pas (page ouverte sans serveur) : le menu ne propose alors pas de compte. */
  disponible: true,
  /** Message affiché en tête de l'écran courant. */
  note: null as Note | null,
  /** Adresse à laquelle l'e-mail de confirmation vient de partir. */
  emailEnvoye: '',
  /** Jeton du lien « nouveau mot de passe », lu dans l'adresse de la page. */
  jetonReinitialisation: '',
  confirmation: 'en-cours' as 'en-cours' | 'reussie' | 'echec',
  /** Deck de départ désigné sur l'écran du premier choix, pas encore confirmé. */
  departVise: null as string | null,
};

let rerendre: () => void = () => {};
let annoncer: (texte: string) => void = () => {};
/**
 * Changement de compte (22/12/2026, relecture du code) : `oublier` efface ce que les écrans gardent du compte
 * précédent (amis, decks choisis, recherche d'adversaire, paquet ouvert…), `avantDeconnexion` finit ce qui doit
 * l'être tant que la session est ouverte (deck en cours d'enregistrement, sortie de la file). Fournis par main.ts.
 */
let oublierEcrans: () => void = () => {};
let avantDeconnexion: () => Promise<void> = async () => {};
/** Change à chaque changement de compte : une réponse du serveur demandée pour le compte d'avant est ignorée. */
let generation = 0;
/** À faire une fois, quand le joueur peut jouer (connecté, collection chargée) : ouvrir le lien de partie reçu, par exemple. */
let quandPret: (() => void) | null = null;

export const compteActuel = (): CompteVu | null | undefined => etat.compte;
export const comptesDisponibles = (): boolean => etat.disponible;

/** Appelé par ecrans.ts à chaque changement d'écran : le message de l'écran quitté ne suit pas. */
export function oublierNote(): void { etat.note = null; }

// ---------------------------------------------------------------- réseau

class ErreurCompte extends Error {
  raison: string | undefined;
  constructor(message: string, raison?: string) { super(message); this.raison = raison; }
}

/** Appel au serveur : POST en JSON s'il y a un corps, GET sinon. */
async function appeler<T>(chemin: string, corps?: Record<string, unknown>): Promise<T> {
  const init: RequestInit = corps ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) } : {};
  const r = await fetch(chemin, init).catch(() => { throw new ErreurCompte('Le serveur ne répond pas. Réessayez dans un instant.'); });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new ErreurCompte(d.erreur ?? `Erreur ${r.status}.`, d.raison);
  return d as T;
}

const poster = <T>(route: string, corps: Record<string, unknown> = {}): Promise<T> => appeler<T>(`/api/compte/${route}`, corps);

/** Où en est le joueur : on attend le serveur, il doit se connecter, choisir son deck de départ, ou il peut jouer. */
export function etatAcces(): 'chargement' | 'connexion' | 'collection-perdue' | 'depart' | 'pret' {
  if (etat.compte === undefined) return 'chargement';
  if (etat.compte === null) return 'connexion';
  const c = collectionChargee();
  if (c === undefined) return 'chargement';
  if (c === null) return 'collection-perdue';
  return c.deckDepart || c.accesComplet ? 'pret' : 'depart';
}

/** Le joueur peut jouer : la tâche en attente (lien de partie) est faite, une seule fois. */
function signalerSiPret(): void {
  if (etatAcces() !== 'pret' || !quandPret) return;
  const f = quandPret;
  quandPret = null;
  f();
}

let chargementCollection: Promise<void> | null = null;

/** Charge ce que le compte garde (collection, decks, « Jouer seul », parties en cours), puis redessine. */
function chargerCollection(): Promise<void> {
  const g = generation;
  chargementCollection ??= Promise.all([
    appeler<MaCollection>('/api/collection'),
    appeler<{ decks: DeckJoueur[] }>('/api/decks'),
    appeler<{ enCours: DonneesSeul | null; points: PointSeul[] }>('/api/seul'),
    appeler<{ parties: PartieEnCours[] }>('/api/parties'),
    appeler<BoutiqueVue>('/api/boutique'),
  ]).then(([c, d, seul, p, b]) => {
    if (g !== generation) return;
    retenirCollection(c);
    retenirBoutique(b);
    retenirDecks(d.decks);
    retenirSeul(seul);
    retenirParties(p.parties);
  }, () => { if (g === generation) retenirCollection(etat.compte ? null : undefined); })
    .finally(() => {
      if (g !== generation) return;
      chargementCollection = null;
      rerendre();
      signalerSiPret();
    });
  return chargementCollection;
}

/** Remet à jour la liste des parties en ligne du compte et ses écus (retour au menu après une partie). */
export function actualiserParties(): void {
  if (!etat.compte) return;
  const g = generation;
  void appeler<{ parties: PartieEnCours[] }>('/api/parties').then((p) => { if (g === generation) { retenirParties(p.parties); rerendre(); } }, () => { /* la liste reste celle d'avant */ });
  actualiserBoutique();
}

/** Remet à jour les écus et les paquets à ouvrir (cadeau de départ, gains d'une partie). */
export function actualiserBoutique(): void {
  if (!etat.compte) return;
  const g = generation;
  void appeler<BoutiqueVue>('/api/boutique').then((b) => { if (g === generation) { retenirBoutique(b); rerendre(); } }, () => { /* les écus restent ceux d'avant */ });
}

/** Code de la partie d'un lien d'invitation ouvert sans compte : envoyé avec l'inscription, il revient dans le lien de confirmation. */
let invitation: string | null = null;

/** Un joueur vient de se connecter (connexion, confirmation de l'adresse, nouveau mot de passe). */
function connecte(c: CompteVu): void {
  changerCompte(c);
  void chargerCollection();
}

/**
 * Le compte change (connexion, déconnexion, suppression, session perdue) : rien de ce que la page gardait du compte
 * précédent ne reste, ni à l'écran ni dans une réponse du serveur encore en route.
 */
function changerCompte(c: CompteVu | null): void {
  generation++;
  chargementCollection = null;
  etat.compte = c;
  etat.departVise = null;
  statsPseudo = null;
  stats = null;
  retenirCollection(undefined);
  oublierEcrans();
}

/** Le serveur ne reconnaît plus la session (401) : retour à la connexion. */
export function sessionPerdue(): void {
  if (!etat.compte) return;
  changerCompte(null);
  allerA('connexion');
  etat.note = { texte: 'Votre session a pris fin : reconnectez-vous.', genre: 'info' };
  rerendre();
}

/**
 * À appeler une fois au chargement de la page : demande au serveur qui est connecté, et suit un lien reçu par e-mail
 * (?confirmer=… ou ?reinitialiser=…). Renvoie vrai si un de ces liens a ouvert un écran de compte.
 */
export function demarrerComptes(parametres: URLSearchParams, o: { rerendre: () => void; annoncer: (texte: string) => void; quandPret?: () => void; sansCompte?: () => void; oublier?: () => void; avantDeconnexion?: () => Promise<void> }): boolean {
  rerendre = o.rerendre;
  annoncer = o.annoncer;
  if (o.oublier) oublierEcrans = o.oublier;
  if (o.avantDeconnexion) avantDeconnexion = o.avantDeconnexion;
  quandPret = o.quandPret ?? null;
  invitation = /^[A-Za-z0-9]{6}$/.test(parametres.get('partie') ?? '') ? parametres.get('partie')!.toUpperCase() : null;
  const confirmer = parametres.get('confirmer');
  const reinitialiser = parametres.get('reinitialiser');
  // Le jeton n'a rien à faire dans l'historique du navigateur ni dans une adresse copiée.
  if (confirmer || reinitialiser) history.replaceState(null, '', location.pathname);
  void fetch('/api/compte').then(async (r) => {
    if (!r.ok) throw new Error();
    const d = await r.json();
    // Une confirmation en cours a pu connecter le joueur avant cette réponse.
    if (etat.compte !== undefined) return;
    if (d.compte) connecte(d.compte);
    else { etat.compte = null; if (!confirmer && !reinitialiser) o.sansCompte?.(); }
  }).catch(() => {
    etat.disponible = false;
    if (etat.compte === undefined) etat.compte = null;
    if (!confirmer && !reinitialiser) allerA('connexion');
  }).finally(() => rerendre());
  if (confirmer) {
    allerA('confirmer');
    etat.confirmation = 'en-cours';
    poster<{ compte: CompteVu }>('confirmer', { jeton: confirmer }).then((r) => {
      connecte(r.compte);
      etat.confirmation = 'reussie';
      allerA('menu');
      annoncer(`Adresse confirmée. Bienvenue, ${r.compte.pseudo} : vous êtes connecté.`);
    }).catch((err: Error) => {
      etat.confirmation = 'echec';
      etat.note = { texte: err.message, genre: 'erreur' };
    }).finally(() => rerendre());
    return true;
  }
  if (reinitialiser) {
    etat.jetonReinitialisation = reinitialiser;
    allerA('reinitialiser');
    return true;
  }
  return false;
}

// ---------------------------------------------------------------- briques

const note = () => `<p class="compte-message${etat.note ? ` ${etat.note.genre}` : ''}" role="status" aria-live="polite">${etat.note ? echapper(etat.note.texte) : ''}</p>`;

function champ(o: { nom: string; libelle: string; type?: string; autocomplete: string; aide?: string; valeur?: string; min?: number; max?: number }): string {
  const id = `compte-${o.nom}`;
  const bornes = `${o.min ? ` minlength="${o.min}"` : ''}${o.max ? ` maxlength="${o.max}"` : ''}`;
  return `<label class="compte-champ" for="${id}">
    <span class="sur-titre">${o.libelle}</span>
    <input class="compte-saisie" id="${id}" name="${o.nom}" type="${o.type ?? 'text'}" autocomplete="${o.autocomplete}" required${bornes} spellcheck="false" autocapitalize="off"${o.valeur ? ` value="${echapper(o.valeur)}"` : ''}>
    ${o.aide ? `<span class="meta">${o.aide}</span>` : ''}
  </label>`;
}

const soumettre = (libelle: string, principal = true) => `<button type="submit" class="zj-bt${principal ? '' : ' leger'}"><i></i><span>${libelle}</span></button>`;
const lien = (libelle: string, vers: EcranCompte | 'menu') => `<button type="button" class="zk-lien" data-action="ecran" data-ecran="${vers}">${libelle}</button>`;
const bouton = (libelle: string, action: string, o: { leger?: boolean; donnees?: Record<string, string> } = {}) =>
  `<button type="button" class="zj-bt${o.leger ? ' leger' : ''}" data-action="${action}"${Object.entries(o.donnees ?? {}).map(([k, v]) => ` data-${k}="${echapper(v)}"`).join('')}><i></i><span>${libelle}</span></button>`;
const texte = (html: string, classe = 'zk-texte') => `<p class="${classe}">${html}</p>`;

/**
 * Un écran de compte : le tiroir de la scène du menu (tiroirAcces, 22/12/2026), son sur-titre, son titre et son contenu.
 * `fermer` : l'écran où mène la croix (aucun quand l'écran est imposé : deck de départ, collection perdue).
 */
function ecranCompte(sur: string, titre: string, contenu: string, fermer: string | null): string {
  return sceneAcces(tiroirAcces({ sur, titre, contenu, fermer }));
}
/** La croix ramène le visiteur au menu (sauf si le serveur ne répond pas : le menu n'a alors rien pour lui). */
const versMenu = (): string | null => (etat.disponible ? 'menu' : null);

/** Le formulaire du code des testeurs (écran du deck de départ). */
const formulaireCode = () => `<form class="compte-formulaire zk-form" data-action="compte-code" novalidate>
    <div class="zk-ligne">${champ({ nom: 'code', libelle: 'Code des testeurs', type: 'password', autocomplete: 'off' })}${soumettre('Débloquer', false)}</div>
    <p class="zk-meta">Donné par l'auteur du jeu à ses testeurs : il ouvre toutes les cartes, au nombre qu'un deck peut en contenir.</p>
  </form>`;

// ---------------------------------------------------------------- écrans

/** Le visiteur demande ce qui exige un compte (Collection, Boutique…) : la connexion, avec la raison en tête. */
export function demanderConnexion(texte: string): void {
  allerA('connexion');
  etat.note = { texte, genre: 'info' };
  rerendre();
}

/** Lien des écrans de connexion et d'inscription vers le menu du visiteur (le tutoriel, les règles, les options). */
const sansCompte = () => (etat.disponible && !etat.compte ? lien('Continuer sans compte', 'menu') : '');

function ecranConnexion(): string {
  return ecranCompte('Votre compte', 'Se connecter', `<form class="compte-formulaire zk-form" data-action="compte-connexion" novalidate>
      ${texte("Un compte garde votre collection et vos decks, et ouvre les parties en ligne et contre l'ordinateur. Pas encore de compte ? Créez-le en une minute.")}
      ${note()}
      ${champ({ nom: 'identifiant', libelle: 'Pseudo ou adresse e-mail', autocomplete: 'username' })}
      ${champ({ nom: 'motDePasse', libelle: 'Mot de passe', type: 'password', autocomplete: 'current-password' })}
      <div class="zk-actions">${soumettre('Se connecter')}<button type="button" class="zj-bt leger compte-renvoi" data-action="compte-renvoi" hidden><i></i><span>Renvoyer l'e-mail</span></button></div>
      <div class="zk-liens">${lien('Créer un compte', 'inscription')}${lien('Mot de passe oublié ?', 'oubli')}${sansCompte()}</div>
    </form>`, versMenu());
}

function ecranInscription(): string {
  return ecranCompte('Nouveau joueur', 'Créer un compte', `<form class="compte-formulaire zk-form" data-action="compte-inscription" novalidate>
      ${note()}
      ${champ({ nom: 'pseudo', libelle: 'Pseudo', autocomplete: 'username', min: PSEUDO_MIN, max: PSEUDO_MAX, aide: `De ${PSEUDO_MIN} à ${PSEUDO_MAX} caractères : lettres, chiffres, espace, tiret, apostrophe. Vos adversaires le verront.` })}
      ${champ({ nom: 'email', libelle: 'Adresse e-mail', type: 'email', autocomplete: 'email', aide: 'Pour confirmer le compte et retrouver un mot de passe oublié. Elle n\'est montrée à personne.' })}
      <div class="zk-deux">${champ({ nom: 'motDePasse', libelle: 'Mot de passe', type: 'password', autocomplete: 'new-password', min: MDP_MIN })}${champ({ nom: 'motDePasse2', libelle: 'Encore une fois', type: 'password', autocomplete: 'new-password', min: MDP_MIN })}</div>
      <p class="zk-meta">${MDP_MIN} caractères au moins.</p>
      <div class="zk-actions">${soumettre('Créer mon compte')}</div>
      <div class="zk-liens">${lien("J'ai déjà un compte", 'connexion')}${sansCompte()}</div>
    </form>`, versMenu());
}

function ecranCourrielEnvoye(): string {
  // Sans adresse connue (connexion par pseudo d'un compte pas encore confirmé), le joueur la donne.
  const adresse = etat.emailEnvoye
    ? `${texte(`Un e-mail vient de partir à <strong>${echapper(etat.emailEnvoye)}</strong>. Cliquez le lien qu'il contient pour confirmer votre adresse : votre compte sera alors ouvert et vous serez connecté. Le lien est valable 48 heures.`)}
      ${texte('Rien reçu après quelques minutes ? Regardez dans les indésirables, ou demandez un nouvel e-mail.', 'zk-meta')}
      ${note()}
      <input type="hidden" name="email" value="${echapper(etat.emailEnvoye)}">`
    : `${texte("Indiquez l'adresse e-mail de votre compte : un nouveau lien de confirmation part aussitôt, valable 48 heures.")}
      ${note()}
      ${champ({ nom: 'email', libelle: 'Adresse e-mail', type: 'email', autocomplete: 'email' })}`;
  return ecranCompte('Inscription', 'Vérifiez vos e-mails', `<form class="compte-formulaire zk-form" data-action="compte-renvoyer" novalidate>
      ${adresse}
      <div class="zk-actions">${soumettre("Renvoyer l'e-mail", !etat.emailEnvoye)}</div>
      <div class="zk-liens">${lien('Se connecter', 'connexion')}</div>
    </form>`, versMenu());
}

function ecranOubli(): string {
  return ecranCompte('Votre compte', 'Mot de passe oublié', `<form class="compte-formulaire zk-form" data-action="compte-oubli" novalidate>
      ${texte("Indiquez l'adresse e-mail de votre compte : vous recevrez un lien pour choisir un nouveau mot de passe, valable 1 heure.")}
      ${note()}
      ${champ({ nom: 'email', libelle: 'Adresse e-mail', type: 'email', autocomplete: 'email' })}
      <div class="zk-actions">${soumettre('Recevoir le lien')}</div>
      <div class="zk-liens">${lien('Se connecter', 'connexion')}</div>
    </form>`, versMenu());
}

function ecranReinitialiser(): string {
  return ecranCompte('Votre compte', 'Nouveau mot de passe', `<form class="compte-formulaire zk-form" data-action="compte-reinitialiser" novalidate>
      ${note()}
      ${champ({ nom: 'motDePasse', libelle: 'Nouveau mot de passe', type: 'password', autocomplete: 'new-password', min: MDP_MIN, aide: `${MDP_MIN} caractères au moins. Vos autres appareils seront déconnectés.` })}
      ${champ({ nom: 'motDePasse2', libelle: 'Encore une fois', type: 'password', autocomplete: 'new-password', min: MDP_MIN })}
      <div class="zk-actions">${soumettre('Enregistrer et me connecter')}</div>
    </form>`, versMenu());
}

function ecranConfirmer(): string {
  const contenu = etat.confirmation === 'en-cours'
    ? texte('Confirmation de votre adresse…')
    : etat.confirmation === 'reussie'
      ? texte(`Votre adresse est confirmée. Bienvenue, <strong>${echapper(etat.compte?.pseudo ?? '')}</strong> : vous êtes connecté.`)
      : `${note()}${texte('Un lien sert une seule fois et vaut 48 heures. Connectez-vous pour en demander un nouveau.', 'zk-meta')}`;
  const actions = etat.confirmation === 'echec'
    ? `${bouton('Se connecter', 'ecran', { donnees: { ecran: 'connexion' } })}${bouton('Menu principal', 'ecran', { leger: true, donnees: { ecran: 'menu' } })}`
    : etat.confirmation === 'reussie' ? bouton('Menu principal', 'ecran', { donnees: { ecran: 'menu' } }) : '';
  return ecranCompte('Inscription', 'Confirmation', `<section class="zk-form">${contenu}${actions ? `<div class="zk-actions">${actions}</div>` : ''}</section>`, null);
}

// « Mon compte » dans la scène du menu (consignes d'Eliot du 19/12/2026) : à gauche, le sceau du pseudo et ses
// chiffres (lus dans son profil, GET /api/profil) ; à droite, l'adresse, la collection et les formulaires.
let statsPseudo: string | null = null;
let stats: Record<string, unknown> | null = null;

/** Écrit les chiffres du profil arrivés après le rendu, sans redessiner l'écran. */
function remplirStats(): void {
  if (!stats || typeof document === 'undefined') return;
  for (const b of document.querySelectorAll<HTMLElement>('.zc [data-zc]')) b.textContent = String(stats[b.dataset.zc ?? ''] ?? '—');
  const h = document.querySelector<HTMLElement>('.zc .zc-hist');
  if (h) h.innerHTML = historiqueHtml(stats.historique as LigneHistorique[] | undefined);
}

/** Le contenu de « Mon compte » posé sur la scène du menu ; `fond` : l'illustration de l'Empereur du menu. */
export function sceneCompte(fond: string | null): string {
  const c = etat.compte;
  if (!c) return '';
  const d = new Date(c.creeLe);
  const date = Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const co = collectionChargee();
  const depart = co ? DECKS_DU_JEU.find((x) => x.id === co.deckDepart) : undefined;
  if (statsPseudo !== c.pseudo && typeof fetch === 'function') {
    const pseudo = c.pseudo;
    statsPseudo = pseudo;
    stats = null;
    fetch(`/api/profil?pseudo=${encodeURIComponent(pseudo)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j: Record<string, unknown> | null) => { if (j && statsPseudo === pseudo) { stats = j; remplirStats(); } })
      .catch(() => undefined);
  }
  const chiffre = (cle: string, libelle: string, classe = '') => `<div${classe ? ` class="${classe}"` : ''}><b data-zc="${cle}">${echapper(String(stats?.[cle] ?? '—'))}</b><span>${libelle}</span></div>`;
  const collection = [depart ? 'deck de départ' : '', co?.accesComplet ? 'toutes les cartes (testeur)' : ''].filter(Boolean).join(' · ');
  const bouton = (libelle: string, o = '') => `<button type="submit" class="zj-bt${o}"><i></i><span>${libelle}</span></button>`;
  return `<div class="zc"><div class="zc-fond"${fond ? ` style="background-image:url('${fond}')"` : ''}></div>
<button type="button" class="zj-retour" data-action="ecran" data-ecran="menu" aria-label="Retour au menu"></button><header class="zc-titre"><h1>Mon compte</h1></header>
<section class="zc-g"><div class="zc-sceau" aria-hidden="true"><span>${echapper(c.pseudo.charAt(0).toUpperCase())}</span></div><h2>${echapper(c.pseudo)}</h2><p class="zc-it">${date ? `Inscrit le ${date} · ` : ''}non classé</p>
<div class="zc-stats">${chiffre('parties', 'Parties')}${chiffre('victoires', 'Victoires', 'v')}${chiffre('defaites', 'Défaites')}${chiffre('nulles', 'Nulles')}</div>
<h3 class="zc-sec zc-sec-hist">Dernières parties</h3><div class="zc-hist">${stats ? historiqueHtml(stats.historique as LigneHistorique[] | undefined) : '<p class="historique-vide">Chargement…</p>'}</div></section>
<section class="zc-d">${note()}<h3 class="zc-sec">Compte</h3><dl class="zc-fiche"><div><dt>Adresse</dt><dd>${echapper(c.email)}</dd></div>${collection ? `<div><dt>Collection</dt><dd>${depart ? echapper(depart.nom) : 'Toutes les cartes'}<span>${collection}</span></dd></div>` : ''}</dl>
<form class="compte-formulaire zc-form" data-action="compte-mot-de-passe" novalidate><h3 class="zc-sec">Changer de mot de passe</h3><input type="text" name="pseudo" autocomplete="username" value="${echapper(c.pseudo)}" hidden><div class="zc-deux">${champ({ nom: 'ancien', libelle: 'Actuel', type: 'password', autocomplete: 'current-password' })}${champ({ nom: 'nouveau', libelle: 'Nouveau', type: 'password', autocomplete: 'new-password', min: MDP_MIN })}</div>${bouton('Changer', ' leger')}</form>
${co?.accesComplet ? '' : `<form class="compte-formulaire zc-form" data-action="compte-code" novalidate><h3 class="zc-sec">Code des testeurs</h3><div class="zc-ligne">${champ({ nom: 'code', libelle: 'Le code donné par l\'auteur', type: 'password', autocomplete: 'off' })}${bouton('Débloquer', ' leger')}</div></form>`}
<div class="zc-pied"><button type="button" class="zj-bt" data-action="compte-deconnexion"><i></i><span>Se déconnecter</span></button><details class="zc-sup"><summary>Supprimer mon compte</summary><form class="compte-formulaire zc-form" data-action="compte-supprimer" novalidate><p>Le compte, son adresse et ses sessions sont effacés pour de bon. Les parties en cours restent jouables, sans votre pseudo.</p><div class="zc-ligne">${champ({ nom: 'motDePasse', libelle: 'Mot de passe', type: 'password', autocomplete: 'current-password' })}${bouton('Supprimer', ' zc-danger')}</div></form></details></div></section></div>`;
}

/** L'écran de chargement « La couture » (chargement.ts), le même que celui de index.html : rien ne saute. */
const ecranChargement = (): string => htmlChargement();

function ecranCollectionPerdue(): string {
  return ecranCompte('Votre compte', 'Collection', `<section class="zk-form">
      ${texte("Votre collection n'a pas pu être chargée. Le serveur est peut-être en train de redémarrer : réessayez dans un instant.")}
      <div class="zk-actions">${bouton('Réessayer', 'compte-recharger')}${bouton('Se déconnecter', 'compte-deconnexion', { leger: true })}</div>
    </section>`, null);
}

/** Premier choix du joueur : un des decks de départ (pas un deck de référence), dont il reçoit toutes les cartes. */
function ecranDepart(): string {
  const vise = DECKS_DEPART.find((d) => d.id === etat.departVise) ?? null;
  const lignes = DECKS_DEPART.map((d) => ({ d, l: { cartes: Object.fromEntries(d.cartes.map((c) => [c.id, c.n])), empereur: d.empereur ?? null } })).map(({ d, l }) => `<button type="button" class="zk-deck" data-action="compte-depart-viser" data-deck="${d.id}" aria-pressed="${vise?.id === d.id}">
      ${jetonTable(d.empereur, false, l)}
      <span class="zk-deck-nom"><b>${echapper(d.nom)}</b><small>${echapper(d.archetype ?? NOMS_DECKS[d.divinite])}</small></span>
    </button>${vise?.id === d.id ? `<div class="zk-deck-detail">
        ${texte(`${d.cartes.reduce((n, c) => n + c.n, 0)} cartes, ${echapper(nomsDivinites(partsDivinites(l)))}.${d.description ? ` ${echapper(d.description)}` : ''}`)}
        ${d.plan ? texte(`Plan de jeu : ${echapper(d.plan)}`, 'zk-meta') : ''}
        ${texte('Ce choix est définitif : ses cartes entrent dans votre collection. Les autres viendront avec les paquets.', 'zk-meta zk-avert')}
        <div class="zk-actions">${bouton(`Recevoir ce deck`, 'compte-depart-recevoir')}</div>
      </div>` : ''}`).join('');
  return ecranCompte(`Bienvenue, ${etat.compte?.pseudo ?? ''}`, 'Votre deck de départ', `<section class="zk-form zk-depart">
      ${texte(`Choisissez un des ${DECKS_DEPART.length} decks de départ : vous recevrez toutes ses cartes.`)}
      ${note()}
      <div class="zk-decks" role="group" aria-label="Decks de départ">${lignes}</div>
      <details class="zk-testeurs"><summary>Vous êtes testeur ?</summary>${formulaireCode()}</details>
      <div class="zk-liens"><button type="button" class="zk-lien" data-action="compte-deconnexion">Se déconnecter</button></div>
    </section>`, null);
}

/**
 * L'écran que le joueur doit voir avant tout autre, s'il y en a un : chargement, connexion (personne n'est connecté),
 * collection introuvable ou choix du deck de départ. ecrans.ts le rend à la place de l'écran demandé.
 */
export function ecranImpose(ecran: string): string | null {
  switch (etatAcces()) {
    case 'chargement': return ecranChargement();
    case 'connexion':
      if (!etat.disponible && !etat.note) etat.note = { texte: 'Le serveur ne répond pas : la connexion est impossible pour l\'instant. Rechargez la page dans un instant.', genre: 'erreur' };
      return ECRANS_SANS_COMPTE.includes(ecran) ? null : ecranConnexion();
    case 'collection-perdue': return ecran === 'compte' ? null : ecranCollectionPerdue();
    case 'depart': return ecran === 'compte' ? null : ecranDepart();
    case 'pret': return null;
  }
}

/** HTML d'un écran de compte (ecrans.ts l'insère comme ses autres écrans). */
export function rendreEcranCompte(e: EcranCompte): string {
  switch (e) {
    case 'connexion': return ecranConnexion();
    case 'inscription': return ecranInscription();
    case 'courriel-envoye': return ecranCourrielEnvoye();
    case 'oubli': return ecranOubli();
    case 'reinitialiser': return ecranReinitialiser();
    case 'confirmer': return ecranConfirmer();
    case 'compte': return ecranConnexion();
  }
}

/** Le lien discret du menu principal : « Se connecter », ou le pseudo du joueur connecté. */
export function lienMenuCompte(): string {
  if (!etat.disponible || etat.compte === undefined) return '';
  return etat.compte
    ? `<button type="button" class="menu-compte connecte" data-action="ecran" data-ecran="compte" aria-label="Mon compte : ${echapper(etat.compte.pseudo)}"><span class="menu-compte-sceau" aria-hidden="true">${echapper(etat.compte.pseudo.charAt(0).toUpperCase())}</span>${echapper(etat.compte.pseudo)}</button>`
    : '<button type="button" class="menu-compte" data-action="ecran" data-ecran="connexion">Se connecter</button>';
}

// ---------------------------------------------------------------- évènements

/** Écrit un message dans le formulaire, sans redessiner l'écran (les champs gardent ce qui a été tapé). */
function noterSurPlace(form: HTMLElement, texte: string, genre: Note['genre']): void {
  etat.note = { texte, genre };
  const p = form.querySelector<HTMLElement>('.compte-message') ?? form.closest('.zk')?.querySelector<HTMLElement>('.compte-message');
  if (!p) return;
  p.textContent = texte;
  p.className = `compte-message ${genre}`;
}

function verifierMotsDePasse(d: FormData): string | null {
  const mdp = String(d.get('motDePasse') ?? '');
  if (mdp.length < MDP_MIN) return `Le mot de passe doit avoir au moins ${MDP_MIN} caractères.`;
  if (d.has('motDePasse2') && mdp !== d.get('motDePasse2')) return 'Les deux mots de passe ne sont pas identiques.';
  return null;
}

/** Clic sur un bouton des écrans de compte : vrai s'il a été traité. */
export function clicCompte(el: HTMLElement): boolean {
  if (el.dataset.action === 'compte-renvoi') {
    allerA('courriel-envoye');
    rerendre();
    return true;
  }
  if (el.dataset.action === 'compte-depart-viser') {
    etat.departVise = el.dataset.deck ?? null;
    etat.note = null;
    rerendre();
    return true;
  }
  if (el.dataset.action === 'compte-depart-recevoir') {
    const deck = etat.departVise;
    if (!deck || !(el instanceof HTMLButtonElement) || el.disabled) return true;
    el.disabled = true;
    void appeler<MaCollection>('/api/collection/depart', { deck }).then((c) => {
      retenirCollection(c);
      actualiserBoutique();
      etat.departVise = null;
      allerA('menu');
      rerendre();
      annoncer(`Les cartes de « ${DECKS_DU_JEU.find((d) => d.id === deck)?.nom ?? deck} » sont dans votre collection.`);
      signalerSiPret();
    }).catch((err: Error) => {
      // Déjà choisi (autre onglet) : la collection à jour dit ce qu'il en est.
      etat.note = { texte: err.message, genre: 'erreur' };
      void chargerCollection();
    });
    return true;
  }
  if (el.dataset.action === 'compte-recharger') {
    retenirCollection(undefined);
    rerendre();
    void chargerCollection();
    return true;
  }
  if (el.dataset.action !== 'compte-deconnexion') return false;
  if (deconnexionEnCours) return true;
  deconnexionEnCours = true;
  void avantDeconnexion().catch(() => undefined)
    .then(() => poster('deconnexion'))
    .catch(() => { /* la session est déjà close côté serveur : rien à dire */ }).finally(() => {
    deconnexionEnCours = false;
    changerCompte(null);
    allerA('menu');
    rerendre();
    annoncer('Vous êtes déconnecté.');
  });
  return true;
}

let deconnexionEnCours = false;

/** Envoi d'un formulaire des écrans de compte : vrai s'il a été traité. */
export function soumissionCompte(form: HTMLFormElement): boolean {
  const action = form.dataset.action ?? '';
  if (!action.startsWith('compte-')) return false;
  const d = new FormData(form);
  const texte = (nom: string) => String(d.get(nom) ?? '').trim();
  const brut = (nom: string) => String(d.get(nom) ?? '');
  const bouton = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const occuper = (oui: boolean) => { if (bouton) bouton.disabled = oui; form.setAttribute('aria-busy', String(oui)); };
  const echec = (err: unknown) => noterSurPlace(form, (err as Error).message, 'erreur');

  const envoyer = async (): Promise<void> => {
    switch (action) {
      case 'compte-connexion': {
        if (!texte('identifiant') || !brut('motDePasse')) return noterSurPlace(form, 'Indiquez votre pseudo (ou votre adresse e-mail) et votre mot de passe.', 'erreur');
        try {
          const r = await poster<{ compte: CompteVu }>('connexion', { identifiant: texte('identifiant'), motDePasse: brut('motDePasse') });
          connecte(r.compte);
          allerA('menu');
          rerendre();
          annoncer(`Bienvenue, ${r.compte.pseudo}.`);
        } catch (err) {
          echec(err);
          // Adresse pas encore confirmée : proposer un nouvel e-mail, à l'adresse tapée s'il s'agit d'elle.
          if (err instanceof ErreurCompte && err.raison === 'email_non_confirme') {
            etat.emailEnvoye = texte('identifiant').includes('@') ? texte('identifiant') : '';
            const renvoi = form.querySelector<HTMLElement>('.compte-renvoi');
            if (renvoi) renvoi.hidden = false;
          }
        }
        return;
      }
      case 'compte-inscription': {
        const pseudo = texte('pseudo');
        if (pseudo.length < PSEUDO_MIN || pseudo.length > PSEUDO_MAX) return noterSurPlace(form, `Le pseudo doit avoir de ${PSEUDO_MIN} à ${PSEUDO_MAX} caractères.`, 'erreur');
        if (!texte('email').includes('@')) return noterSurPlace(form, 'Indiquez une adresse e-mail valable.', 'erreur');
        const probleme = verifierMotsDePasse(d);
        if (probleme) return noterSurPlace(form, probleme, 'erreur');
        try {
          await poster('inscription', { pseudo, email: texte('email'), motDePasse: brut('motDePasse'), ...(invitation ? { partie: invitation } : {}) });
          etat.emailEnvoye = texte('email');
          allerA('courriel-envoye');
          rerendre();
        } catch (err) { echec(err); }
        return;
      }
      case 'compte-renvoyer': {
        if (!texte('email').includes('@')) return noterSurPlace(form, 'Indiquez une adresse e-mail valable.', 'erreur');
        try {
          await poster('renvoyer', { email: texte('email') });
          noterSurPlace(form, 'Si cette adresse attend une confirmation, un nouvel e-mail vient de partir.', 'info');
        } catch (err) { echec(err); }
        return;
      }
      case 'compte-oubli': {
        if (!texte('email').includes('@')) return noterSurPlace(form, 'Indiquez une adresse e-mail valable.', 'erreur');
        try {
          await poster('oubli', { email: texte('email') });
          noterSurPlace(form, 'Si un compte utilise cette adresse, un e-mail vient de partir avec un lien pour choisir un nouveau mot de passe.', 'info');
        } catch (err) { echec(err); }
        return;
      }
      case 'compte-reinitialiser': {
        const probleme = verifierMotsDePasse(d);
        if (probleme) return noterSurPlace(form, probleme, 'erreur');
        try {
          const r = await poster<{ compte: CompteVu }>('reinitialiser', { jeton: etat.jetonReinitialisation, motDePasse: brut('motDePasse') });
          connecte(r.compte);
          etat.jetonReinitialisation = '';
          allerA('menu');
          rerendre();
          annoncer('Mot de passe changé : vous êtes connecté.');
        } catch (err) { echec(err); }
        return;
      }
      case 'compte-mot-de-passe': {
        if (brut('nouveau').length < MDP_MIN) return noterSurPlace(form, `Le nouveau mot de passe doit avoir au moins ${MDP_MIN} caractères.`, 'erreur');
        try {
          await poster('mot-de-passe', { ancien: brut('ancien'), nouveau: brut('nouveau') });
          form.reset();
          noterSurPlace(form, 'Mot de passe changé. Vos autres appareils sont déconnectés.', 'info');
        } catch (err) { echec(err); }
        return;
      }
      case 'compte-code': {
        if (!texte('code')) return noterSurPlace(form, 'Indiquez le code des testeurs.', 'erreur');
        try {
          const c = await appeler<MaCollection>('/api/collection/code', { code: texte('code') });
          retenirCollection(c);
          actualiserBoutique();
          allerA('menu');
          rerendre();
          annoncer('Code accepté : toutes les cartes sont dans votre collection.');
          signalerSiPret();
        } catch (err) { echec(err); }
        return;
      }
      case 'compte-supprimer': {
        if (!brut('motDePasse')) return noterSurPlace(form, 'Indiquez votre mot de passe pour supprimer le compte.', 'erreur');
        if (!confirm('Supprimer votre compte pour de bon ? Rien ne pourra être récupéré.')) return;
        try {
          await poster('supprimer', { motDePasse: brut('motDePasse') });
          changerCompte(null);
          allerA('menu');
          rerendre();
          annoncer('Votre compte est supprimé.');
        } catch (err) { echec(err); }
        return;
      }
    }
  };
  occuper(true);
  void envoyer().finally(() => { if (form.isConnected) occuper(false); });
  return true;
}
