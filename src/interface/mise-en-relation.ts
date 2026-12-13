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

import { echapper, dosHtml } from './carte.ts';
import { compteActuel } from './compte.ts';
import { deckPourChoix, modifierChoix, raisonChoix, selecteurDeck } from './choix-deck.ts';
import type { ChoixDeck } from './choix-deck.ts';
import { mesDecks } from './ma-collection.ts';
import { DECKS_DEPART } from '../moteur/decks-depart.ts';
import { allerA, cadre, plaqueBouton, retourCoin, titreCentre } from './ecrans.ts';
import { REGLES_EN_LIGNE } from '../moteur/en-ligne.ts';
import { MODE_BETA } from '../moteur/beta.ts';
import type { IdJoueur } from '../moteur/types.ts';

/** Ce que GET /api/file répond (src/serveur/file-attente.ts). */
type EtatServeur =
  | { statut: 'absent' }
  | { statut: 'recherche'; mode: ModeFile; attente: number }
  | { statut: 'trouvee'; code: string; jeton: string; joueur: IdJoueur; adversaire: { pseudo: string; cote: number | null }; dans: number };

type Recherche =
  | { statut: 'choix' }
  | { statut: 'recherche'; debut: number }
  | { statut: 'trouvee'; code: string; jeton: string; joueur: IdJoueur; adversaire: { pseudo: string; cote: number | null }; depart: number };

/** Type de partie cherché : amicale, ou « Beta test » (file à part, règles de data/beta-test.json). */
type ModeFile = 'amicale' | 'beta';

export interface SiegeTrouve { code: string; jeton: string; joueur: IdJoueur }

let recherche: Recherche = { statut: 'choix' };
let choix: ChoixDeck | null = null;
let interrogation: number | undefined;
let horloge: number | undefined;
let envoiEnCours = false;
let erreur: string | null = null;
let mode: ModeFile = 'amicale';

/** Choisit le type de partie avant d'arriver sur l'écran (bouton « Trouver un adversaire » de l'écran Beta test). */
export function choisirModeFile(m: ModeFile): void {
  if (recherche.statut === 'choix') mode = m;
}

/** « Partie amicale » ou « Beta test ». */
const nomMode = () => (mode === 'beta' ? `Partie ${MODE_BETA.nom}` : 'Partie amicale');
/** Ce que main.ts fournit : redessiner la page, et ouvrir la partie trouvée. */
let branche: { rerendre: () => void; ouvrirPartie: (s: SiegeTrouve) => void } | null = null;

export function brancherMiseEnRelation(b: { rerendre: () => void; ouvrirPartie: (s: SiegeTrouve) => void }): void {
  branche = b;
}

const rerendre = () => branche?.rerendre();

/** Le deck choisi, ou le premier jouable (ses decks, puis les decks de départ). */
function deckChoisi(): ChoixDeck | null {
  if (choix && raisonChoix(choix) === null) return choix;
  const tous = [...mesDecks().map((d) => `mien:${d.id}`), ...DECKS_DEPART.map((d) => `depart:${d.id}`)];
  return tous.find((c) => raisonChoix(c) === null) ?? null;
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

// ---------------------------------------------------------------- écran

/** Plaque d'un joueur sur l'écran « Adversaire trouvé » : dos de carte (sans divinité), pseudo, cote. */
function plaqueJoueur(pseudo: string, cote: number | null, soi: boolean): string {
  const nom = soi ? `${echapper(pseudo)} <span class="meta">(vous)</span>`
    : `<button type="button" class="lien trouve-pseudo" data-action="profil" data-pseudo="${echapper(pseudo)}" data-info="Voir le profil de ${echapper(pseudo)}.">${echapper(pseudo)}</button>`;
  return `<div class="trouve-joueur${soi ? ' soi' : ''}">
    ${dosHtml('neutre', { largeur: '8.5rem', classes: ['trouve-dos'] })}
    <span class="trouve-nom">${nom}</span>
    <span class="trouve-cote">${cote === null ? 'Non classé' : `Cote ${cote}`}</span>
  </div>`;
}

export function ecranTrouver(): string {
  let contenu: string;
  let pied: string;
  if (recherche.statut === 'trouvee') {
    const moi = compteActuel()?.pseudo ?? 'Vous';
    contenu = `<section class="plaque ecran-panneau trouve-panneau" aria-live="polite">
      <p class="sur-titre">Adversaire trouvé</p>
      <div class="trouve-duel">
        ${plaqueJoueur(moi, null, true)}
        <span class="trouve-contre" aria-hidden="true">contre</span>
        ${plaqueJoueur(recherche.adversaire.pseudo, recherche.adversaire.cote, false)}
      </div>
      <p class="trouve-depart">Arrivée au plateau dans <b data-file-compte>${Math.max(0, Math.ceil((recherche.depart - Date.now()) / 1000))}</b> s</p>
      <p class="meta">${nomMode()} · ${tempsTour()} par tour, imposé : à la fin du temps, le tour se termine tout seul.</p>
    </section>`;
    pied = '';
  } else if (recherche.statut === 'recherche') {
    contenu = `<section class="plaque ecran-panneau file-panneau" aria-live="polite">
      <span class="file-sablier" aria-hidden="true"></span>
      <p class="file-titre">Recherche d'un adversaire…</p>
      <p class="file-temps">Temps écoulé : <b data-file-temps>${formatTemps(Date.now() - recherche.debut)}</b></p>
      <p class="meta">${nomMode()}. Vous pouvez laisser cette page ouverte : la partie s'ouvrira d'elle-même.</p>
    </section>`;
    pied = plaqueBouton('Annuler la recherche', 'file-annuler', { principal: true });
  } else {
    const actuel = deckChoisi();
    contenu = `<section class="plaque ecran-panneau file-panneau choix">
      <h2 class="sur-titre">Votre deck</h2>
      ${selecteurDeck({ cle: 'file', actuel })}
      <hr class="ecran-separateur">
      <h2 class="sur-titre" id="file-type">Type de partie</h2>
      <div class="file-types" role="group" aria-labelledby="file-type">
        <button type="button" class="puce file-type" aria-pressed="${mode === 'amicale'}" data-action="file-type" data-type="amicale">Partie amicale<span class="meta">sans classement</span></button>
        <button type="button" class="puce file-type" aria-pressed="${mode === 'beta'}" data-action="file-type" data-type="beta" data-info="Les règles à l'essai. Vous ne rencontrez que des joueurs qui cherchent aussi une partie ${echapper(MODE_BETA.nom)}.">${echapper(MODE_BETA.nom)}<span class="meta">règles à l'essai</span></button>
        <button type="button" class="puce file-type" disabled aria-disabled="true" data-info="Les parties classées arrivent prochainement.">Partie classée<span class="meta">Prochainement</span></button>
      </div>
      ${mode === 'beta' ? `<p class="meta file-regles">${echapper(MODE_BETA.nom)} : ${echapper(MODE_BETA.changements.map((c) => c.titre).join(' ; ') || 'aucun changement pour l\'instant')}.</p>` : ''}
      <p class="meta file-regles">Votre adversaire voit votre pseudo et votre dos de carte, pas la divinité de votre deck. Le temps est imposé : ${tempsTour()} par tour.</p>
      ${erreur ? `<p class="note erreur">${echapper(erreur)}</p>` : ''}
    </section>`;
    pied = plaqueBouton('Chercher un adversaire', 'file-chercher', { principal: true, desactive: !actuel || envoiEnCours });
  }
  return cadre(`trouver-${recherche.statut}`, `<main class="ecran-contenu trouver">
    ${titreCentre('Trouver un adversaire')}
    ${contenu}
    <div class="ecran-pied">${recherche.statut === 'trouvee' ? '' : plaqueBouton('Retour', 'file-retour')}${pied}</div>
  </main>`, recherche.statut === 'trouvee' ? {} : { retour: retourCoin({ action: 'file-retour' }) });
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
  arreter();
  recherche = { statut: 'choix' };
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
      const { code, jeton, joueur } = recherche;
      arreter();
      recherche = { statut: 'choix' };
      branche?.ouvrirPartie({ code, jeton, joueur });
    }
  } else arreter();
}

async function interroger(): Promise<void> {
  let r: EtatServeur;
  try { r = await appel<EtatServeur>('/api/file'); } catch { return; }
  appliquer(r);
}

function appliquer(r: EtatServeur): void {
  const avant = recherche.statut;
  if (r.statut === 'trouvee') {
    if (recherche.statut !== 'trouvee') recherche = { statut: 'trouvee', code: r.code, jeton: r.jeton, joueur: r.joueur, adversaire: r.adversaire, depart: Date.now() + r.dans };
    suivre();
  } else if (r.statut === 'recherche') {
    if (recherche.statut !== 'recherche') recherche = { statut: 'recherche', debut: Date.now() - r.attente };
    mode = r.mode;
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
  try {
    appliquer(await appel<EtatServeur>('/api/file/entrer', { deck: deckPourChoix(deck), mode }));
  } catch (err) {
    erreur = (err as Error).message;
    arreter();
    recherche = { statut: 'choix' };
  } finally {
    envoiEnCours = false;
    rerendre();
  }
}

/** Clics de l'écran ; vrai si le clic est traité ici. retour : revenir au menu. */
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
    case 'file-type':
      if (recherche.statut === 'choix' && (d.type === 'amicale' || d.type === 'beta')) mode = d.type;
      rerendre();
      return true;
    case 'file-chercher': void chercher(); return true;
    case 'file-annuler':
      void appel('/api/file/quitter', {}).catch(() => undefined);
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
  derniereLe: string | null; cote: number | null;
}

let fiche: HTMLElement | null = null;

const date = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

export function fermerProfil(): boolean {
  if (!fiche) return false;
  fiche.remove();
  fiche = null;
  return true;
}

/** Ouvre la fiche du profil d'un joueur, par-dessus la page (elle survit aux rendus de la partie). */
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
    <p class="meta">Parties en ligne terminées entre deux comptes, hors bac à sable.</p>
    <button type="button" class="bouton petit" data-fermer-profil>Fermer</button>`;
  el.querySelector<HTMLElement>('[data-fermer-profil]')?.focus();
}

// Échap ferme la fiche avant tout le reste (loupe, panneaux de la partie).
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && fermerProfil()) { ev.stopImmediatePropagation(); ev.preventDefault(); }
  }, true);
}
