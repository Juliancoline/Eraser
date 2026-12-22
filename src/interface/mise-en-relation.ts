// Mise en relation (étape 7, 13/12/2026 ; réponses de Julian : « que la file amicale pour l'instant », le bouton
// « Classée » grisé avec « Prochainement », l'adversaire montré avec « son pseudo, sa cote, son dos de carte », sans
// la divinité de son deck, et « si on clique sur son pseudo, on peut voir nombre de parties, et des informations
// générique de son profil ») :
//
// - l'écran « Trouver un adversaire » : choix du deck, type de partie, recherche (temps écoulé, « Annuler la
//   recherche »), puis « Adversaire trouvé » (les deux joueurs, compte à rebours) et l'arrivée au plateau ;
// - la fiche du profil d'un joueur, ouverte par un clic sur son pseudo (menu, salon, partie, adversaire trouvé).
//
// La page interroge le serveur toutes les 2 secondes (GET /api/file) ; si le serveur a perdu la recherche
// (redémarrage), elle la relance toute seule. Style : ecrans.css.

import { MODELES } from '../moteur/cartes.ts';
import { echapper, dosHtml } from './carte.ts';
import { compteActuel } from './compte.ts';
import { relationAvec } from './amis.ts';
import { historiqueHtml } from './historique.ts';
import type { LigneHistorique } from '../serveur/profils.ts';
import { deckPourChoix, listeDuChoix, modifierChoix, premierJouable, raisonChoix } from './choix-deck.ts';
import type { ChoixDeck } from './choix-deck.ts';
import { partiesEnCours } from './ma-collection.ts';
import { allerA } from './ecrans.ts';
import { actionTable, cadreTable, enCoursTable, ligneDeckTable, listeDecksTable, sectionTable, segmentsTable } from './scene-menu.ts';
import { REGLES_EN_LIGNE } from '../moteur/en-ligne.ts';
import type { IdJoueur } from '../moteur/types.ts';

/** Ce que GET /api/file répond (src/serveur/file-attente.ts). */
type EtatServeur =
  | { statut: 'absent' }
  | { statut: 'recherche'; attente: number }
  | { statut: 'trouvee'; code: string; jeton: string; joueur: IdJoueur; adversaire: { pseudo: string; cote: number | null }; dans: number };

type Recherche =
  | { statut: 'choix' }
  | { statut: 'recherche'; debut: number }
  | { statut: 'trouvee'; code: string; jeton: string; joueur: IdJoueur; adversaire: { pseudo: string; cote: number | null }; depart: number };

/** Le siège de la partie trouvée, avec ce que l'arrivée au plateau montre : le pseudo de l'adversaire et votre deck. */
export interface SiegeTrouve { code: string; jeton: string; joueur: IdJoueur; adversaire?: string; deck?: ChoixDeck | null }

let recherche: Recherche = { statut: 'choix' };
let choix: ChoixDeck | null = null;
let interrogation: number | undefined;
let horloge: number | undefined;
let envoiEnCours = false;
/**
 * Change à chaque abandon de la recherche (annulée, écran quitté) : une réponse du serveur partie avant n'est plus
 * appliquée. Sans cela, un « GET /api/file » encore en route relançait la recherche annulée, qui pouvait tirer le
 * joueur dans une partie depuis un autre écran (relecture du 22/12/2026).
 */
let generation = 0;
let erreur: string | null = null;
/** Ce que main.ts fournit : redessiner la page, et ouvrir la partie trouvée. */
let branche: { rerendre: () => void; ouvrirPartie: (s: SiegeTrouve) => void } | null = null;

export function brancherMiseEnRelation(b: { rerendre: () => void; ouvrirPartie: (s: SiegeTrouve) => void }): void {
  branche = b;
}

const rerendre = () => branche?.rerendre();

/** Le deck choisi, ou le premier jouable (ses decks, puis les decks de départ). */
function deckChoisi(): ChoixDeck | null {
  if (choix && raisonChoix(choix) === null) return choix;
  const premier = premierJouable();
  return raisonChoix(premier) === null ? premier : null;
}

async function appel<T>(chemin: string, corps?: unknown): Promise<T> {
  const r = await fetch(chemin, corps === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
  const donnees = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(donnees.erreur ?? `Erreur ${r.status}`);
  return donnees as T;
}

const formatTemps = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

// ---------------------------------------------------------------- table « Trouver un adversaire »

/**
 * La table I de Jouer (consignes d'Eliot du 19/12/2026) : à gauche les decks, à droite le deck choisi, le type de
 * partie et la recherche ; puis « Recherche d'un adversaire… » et « Adversaire trouvé », avec le compte à rebours du
 * serveur avant l'arrivée au plateau. L'image du centre montre l'Empereur du deck choisi.
 */
export function tableTrouver(): string {
  const k = deckChoisi();
  const l = k ? listeDuChoix(k) : null;
  const empereur = l?.empereur ? MODELES.get(l.empereur) : undefined;
  let gauche: string;
  let droite: string;
  if (recherche.statut === 'choix') {
    gauche = listeDecksTable(k, 'choisir-deck', 'file');
    droite = sectionTable(150, 'Deck choisi', l ? `<p class="zx-titre">${echapper(l.nom)}</p><p class="zx-sous">${empereur ? `${echapper(empereur.nom)} · ` : ''}40 cartes</p>` : '<p class="zx-sous">Aucun deck jouable.</p>', true)
      + sectionTable(330, 'Type de partie', segmentsTable([['Amicale', true, null], ['Classée · bientôt', false, null]]))
      + sectionTable(470, 'Recherche', actionTable('Chercher un adversaire', 'file-chercher', { attributs: !k || envoiEnCours ? ' disabled' : '' })
        + `<p class="zx-meta"><span><b>${REGLES_EN_LIGNE.chrono.tour} s</b>par tour</span><span>imposé</span></p>${erreur ? `<p class="zx-err">${echapper(erreur)}</p>` : ''}`, true)
      + sectionTable(740, '', enCoursTable(partiesEnCours().filter((p) => !p.ordinateur && p.trouvee)));
  } else {
    gauche = k ? ligneDeckTable(k, true, 'voir-deck', 'file') : '';
    droite = recherche.statut === 'recherche'
      ? sectionTable(150, 'Recherche', `<p class="zx-titre">Recherche d'un adversaire…</p><p class="zx-sous">Temps écoulé : <b data-file-temps>${formatTemps(Date.now() - recherche.debut)}</b></p><span class="zx-sablier" aria-hidden="true"></span>`, true)
        + sectionTable(470, '', actionTable('Annuler la recherche', 'file-annuler', { leger: true }))
      : sectionTable(150, 'Adversaire trouvé', `<p class="zx-titre">${echapper(compteActuel()?.pseudo ?? 'Vous')} <i class="zx-contre">contre</i> ${echapper(recherche.adversaire.pseudo)}</p><p class="zx-sous">Arrivée au plateau dans <b data-file-compte>${Math.max(0, Math.ceil((recherche.depart - Date.now()) / 1000))}</b> s</p>`, true);
  }
  return cadreTable({
    porte: 1, empereur: l?.empereur, titre: 'Trouver un adversaire', legende: ['I', `En ligne, ${tempsTour()} par tour`],
    retour: recherche.statut === 'trouvee' ? '' : 'data-action="file-retour"', intitule: 'Votre deck', gauche, droite,
  });
}

/** Le temps d'un tour imposé (data/en-ligne.json). */
const tempsTour = () => `${REGLES_EN_LIGNE.chrono.tour} secondes`;

// ---------------------------------------------------------------- recherche

/** En arrivant sur l'écran : reprendre une recherche en cours (page rechargée). */
export function entrerTrouver(): void {
  erreur = null;
  void interroger();
}

/** En quittant l'écran : la recherche s'arrête (une partie déjà trouvée reste dans « Vos parties en cours »). */
export function quitterTrouver(): void {
  if (recherche.statut === 'recherche') void appel('/api/file/quitter', {}).catch(() => undefined);
  generation++;
  arreter();
  recherche = { statut: 'choix' };
}

/** Avant la déconnexion, tant que la session est ouverte : sortir de la file d'attente. */
export async function quitterFile(): Promise<void> {
  const enFile = recherche.statut === 'recherche' || envoiEnCours;
  oublierFile();
  if (enFile) await appel('/api/file/quitter', {}).catch(() => undefined);
}

/** Le compte change : plus de recherche, de deck choisi ni de fiche de profil ouverte. */
export function oublierFile(): void {
  generation++;
  arreter();
  recherche = { statut: 'choix' };
  choix = null;
  erreur = null;
  fiche?.remove();
  fiche = null;
}

function arreter(): void {
  clearInterval(interrogation);
  clearInterval(horloge);
  interrogation = undefined;
  horloge = undefined;
}

function suivre(): void {
  if (interrogation === undefined) interrogation = window.setInterval(() => void interroger(), 2000);
  if (horloge === undefined) horloge = window.setInterval(battre, 250);
}

/** Met à jour le temps écoulé et le compte à rebours sans redessiner la page ; ouvre la partie à zéro. */
function battre(): void {
  if (recherche.statut === 'recherche') {
    const el = document.querySelector('[data-file-temps]');
    if (el) el.textContent = formatTemps(Date.now() - recherche.debut);
  } else if (recherche.statut === 'trouvee') {
    const reste = recherche.depart - Date.now();
    const el = document.querySelector('[data-file-compte]');
    if (el) el.textContent = String(Math.max(0, Math.ceil(reste / 1000)));
    if (reste <= 0) {
      const { code, jeton, joueur, adversaire } = recherche;
      arreter();
      recherche = { statut: 'choix' };
      branche?.ouvrirPartie({ code, jeton, joueur, adversaire: adversaire.pseudo, deck: deckChoisi() });
    }
  } else arreter();
}

async function interroger(): Promise<void> {
  const g = generation;
  let r: EtatServeur;
  try { r = await appel<EtatServeur>('/api/file'); } catch { return; }
  if (g === generation) appliquer(r);
}

function appliquer(r: EtatServeur): void {
  const avant = recherche.statut;
  if (r.statut === 'trouvee') {
    if (recherche.statut !== 'trouvee') recherche = { statut: 'trouvee', code: r.code, jeton: r.jeton, joueur: r.joueur, adversaire: r.adversaire, depart: Date.now() + r.dans };
    suivre();
  } else if (r.statut === 'recherche') {
    if (recherche.statut !== 'recherche') recherche = { statut: 'recherche', debut: Date.now() - r.attente };
    suivre();
  } else if (recherche.statut === 'recherche') {
    // Le serveur a oublié la recherche (redémarrage) : la page la relance.
    void chercher(true);
    return;
  } else arreter();
  if (recherche.statut !== avant) rerendre();
}

async function chercher(relance = false): Promise<void> {
  const deck = deckChoisi();
  if (!deck || envoiEnCours) return;
  envoiEnCours = true;
  erreur = null;
  if (!relance) rerendre();
  const g = generation;
  try {
    const r = await appel<EtatServeur>('/api/file/entrer', { deck: deckPourChoix(deck), mode: 'amicale' });
    // Annulée pendant l'envoi : le serveur l'a peut-être déjà mise dans la file ; on l'en retire.
    if (g === generation) appliquer(r);
    else if (r.statut === 'recherche') void appel('/api/file/quitter', {}).catch(() => undefined);
  } catch (err) {
    if (g !== generation) return;
    erreur = (err as Error).message;
    arreter();
    recherche = { statut: 'choix' };
  } finally {
    envoiEnCours = false;
    rerendre();
  }
}

/** Clics de l'écran ; vrai si le clic est traité ici. retour : revenir à l'écran « Jouer ». */
export function clicTrouver(el: HTMLElement, retour: () => void): boolean {
  const d = el.dataset;
  switch (d.action) {
    case 'choisir-deck':
      if (d.cle !== 'file') return false;
      choix = d.deck ?? null;
      rerendre();
      return true;
    case 'modifier-deck':
      if (d.cle !== 'file' || !d.deck || recherche.statut !== 'choix') return false;
      void modifierChoix('file', d.deck, 'Trouver un adversaire', (id) => {
        allerA('trouver');
        if (raisonChoix(`mien:${id}`) === null) choix = `mien:${id}`;
        rerendre();
      }).then(rerendre);
      return true;
    case 'file-chercher': void chercher(); return true;
    case 'file-annuler':
      void appel('/api/file/quitter', {}).catch(() => undefined);
      generation++;
      arreter();
      recherche = { statut: 'choix' };
      rerendre();
      return true;
    case 'file-retour': quitterTrouver(); retour(); return true;
    default: return false;
  }
}

// ---------------------------------------------------------------- profil d'un joueur

interface Profil {
  pseudo: string; inscritLe: string; parties: number; victoires: number; defaites: number; nulles: number; trouvees: number;
  derniereLe: string | null; cote: number | null; historique?: LigneHistorique[];
}

let fiche: HTMLElement | null = null;

const date = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

export function fermerProfil(): boolean {
  // Une fiche retirée d'ailleurs (amis.ts, qui la ferme en ouvrant le tiroir) ne compte plus : Échap la « refermait »,
  // et il fallait l'appuyer deux fois pour fermer le tiroir.
  const ouverte = !!fiche?.isConnected;
  fiche?.remove();
  fiche = null;
  return ouverte;
}

/** Ouvre la fiche du profil d'un joueur, par-dessus la page (elle survit aux rendus de la partie). */
/** Sur la fiche d'un autre joueur : l'ajouter en ami, ou ce qu'il est déjà (amis.ts). */
function boutonAmiProfil(pseudo: string): string {
  if (compteActuel()?.pseudo.toLocaleLowerCase('fr') === pseudo.toLocaleLowerCase('fr')) return '';
  const r = relationAvec(pseudo);
  if (r === 'ami') return '<span class="profil-ami">Votre ami</span>';
  if (r === 'envoyee') return '<span class="profil-ami">Demande envoyée</span>';
  return `<button type="button" class="bouton petit" data-amis="${r === 'recue' ? 'accepter' : 'demander'}" data-pseudo="${echapper(pseudo)}" data-fermer-profil>${r === 'recue' ? 'Accepter sa demande' : 'Ajouter en ami'}</button>`;
}

export async function ouvrirProfil(pseudo: string): Promise<void> {
  fermerProfil();
  const el = document.createElement('div');
  el.className = 'profil-voile';
  el.innerHTML = `<section class="plaque profil-fiche" role="dialog" aria-modal="true" aria-label="Profil de ${echapper(pseudo)}"><p class="meta">Chargement du profil…</p></section>`;
  el.addEventListener('click', (ev) => {
    if (ev.target === el || (ev.target as HTMLElement).closest('[data-fermer-profil]')) fermerProfil();
  });
  document.body.append(el);
  fiche = el;
  let p: Profil;
  try {
    p = await appel<Profil>(`/api/profil?pseudo=${encodeURIComponent(pseudo)}`);
  } catch (err) {
    if (fiche === el) el.firstElementChild!.innerHTML = `<p class="note erreur">${echapper((err as Error).message)}</p><button type="button" class="bouton petit" data-fermer-profil>Fermer</button>`;
    return;
  }
  if (fiche !== el) return;
  const taux = p.parties ? Math.round((p.victoires / p.parties) * 100) : null;
  const chiffre = (n: number, libelle: string) => `<div><dt>${libelle}</dt><dd>${n}</dd></div>`;
  el.firstElementChild!.innerHTML = `
    <header class="profil-entete">
      ${dosHtml('neutre', { largeur: '4.2rem', classes: ['profil-dos'] })}
      <div><h2 class="profil-pseudo">${echapper(p.pseudo)}</h2>
      <p class="profil-cote">${p.cote === null ? 'Non classé' : `Cote ${p.cote}`}</p></div>
    </header>
    <dl class="profil-chiffres">
      ${chiffre(p.parties, p.parties > 1 ? 'Parties' : 'Partie')}${chiffre(p.victoires, p.victoires > 1 ? 'Victoires' : 'Victoire')}
      ${chiffre(p.defaites, p.defaites > 1 ? 'Défaites' : 'Défaite')}${chiffre(p.nulles, p.nulles > 1 ? 'Nulles' : 'Nulle')}
    </dl>
    <ul class="profil-details">
      ${taux === null ? '' : `<li>${taux} % de victoires</li>`}
      <li>${p.trouvees} partie${p.trouvees > 1 ? 's' : ''} trouvée${p.trouvees > 1 ? 's' : ''} par « Trouver un adversaire »</li>
      <li>Inscrit le ${date(p.inscritLe)}</li>
      <li>${p.derniereLe ? `Dernière partie le ${date(p.derniereLe)}` : 'Aucune partie en ligne terminée'}</li>
    </ul>
    <p class="meta">Chiffres : parties en ligne terminées entre deux comptes, hors bac à sable.</p>
    <h3 class="profil-sous-titre">Dernières parties</h3>
    ${historiqueHtml(p.historique)}
    <div class="profil-bas">${boutonAmiProfil(p.pseudo)}<button type="button" class="bouton petit" data-fermer-profil>Fermer</button></div>`;
  el.querySelector<HTMLElement>('[data-fermer-profil]')?.focus();
}

// Échap ferme la fiche avant tout le reste (loupe, panneaux de la partie).
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && fermerProfil()) { ev.stopImmediatePropagation(); ev.preventDefault(); }
  }, true);
}
