// « Mes decks » (étape 5, demande de Julian du 13/12/2026) : les decks du joueur, gardés sur son compte, et leur
// éditeur, à la manière des grands jeux de cartes en ligne.
//
// - Un joueur a 6 decks au plus ; un deck a 60 cartes pour être jouable, et l'éditeur refuse la 61e. Un deck
//   incomplet s'enregistre, mais il est grisé dans le choix du deck et ne se joue pas.
// - L'éditeur : à gauche, les cartes de la collection, page par page, avec recherche et filtres ; à droite, la liste
//   du deck (coût, nom, nombre), son total et sa courbe de coût. On glisse une carte de la collection dans la liste
//   pour l'ajouter, une ligne de la liste hors de la liste pour la retirer ; un clic sur une ligne en retire un
//   exemplaire. Un clic sur une carte l'affiche en grand (la loupe de main.ts, qu'on fait tourner à la souris), avec
//   « Ajouter au deck » et « Retirer du deck ».
// - On peut copier une liste (un deck de départ, un code de deck) sans en posséder les cartes : celles qui manquent
//   sont grisées dans la liste jusqu'à ce qu'on les possède ; on peut les retirer et les remplacer. On n'ajoute
//   depuis la collection que des cartes possédées, au nombre possédé.
// - Chaque changement est enregistré sur le compte un instant après (POST /api/decks/:id) ; rien n'est gardé dans
//   le navigateur. Pas de création de carte ni de poussière (réponse de Julian).
//
// Ajouts du 13/12/2026 (demandes de Julian) :
// - « Mes decks » : un clic sur un deck montre sa liste à droite (la carte s'affiche au survol d'une ligne) ;
//   « Modifier » ouvre l'éditeur.
// - Empereur : chaque deck choisit une carte Empereur parmi celles du joueur (onglet « Empereurs » de l'éditeur, ou
//   glissée sur le deck). La divinité ne se choisit plus.
// - Quêtes (onglet « Quêtes ») : on les voit toutes, avec leurs cartes (possédées ou non, dans le deck ou non), leur
//   récompense et les decks qui les contiennent ; on les trie (toutes mes cartes, cartes manquantes, dans ce deck) ;
//   « Ajouter les cartes au deck » y met d'un coup celles qui n'y sont pas, dans les limites du deck. Dans la partie,
//   une quête reste cachée jusqu'à ce qu'une de ses cartes soit jouée.

import { EMPEREURS, MODELES, NOMS_DECKS } from '../moteur/cartes.ts';
import { DECKS_DEPART, empereurParDefaut } from '../moteur/decks-depart.ts';
import { codeDeck, DECKS_MAX, diviniteDuDeck, etatDeck, lireCodeDeck, maxDansDeck, NOM_MAX, TAILLE_DECK, totalListe } from '../moteur/decks-joueur.ts';
import type { DeckJoueur, ListeDeck } from '../moteur/decks-joueur.ts';
import { QUETES } from '../moteur/quetes.ts';
import type { ModeleQuete } from '../moteur/quetes.ts';
import { DECKS } from '../moteur/types.ts';
import type { Categorie, Deck, Modele } from '../moteur/types.ts';
import { carteHtml, COUT_FILTRE_MAX, echapper, ficheModele } from './carte.ts';
import { iconeDivinite, iconeRarete, jetonPion, PARCHEMIN_CLAIR, TEINTES } from './dessin.ts';
import { sessionPerdue } from './compte.ts';
import { allerA, boutonRetour, cadre, plaqueBouton, retourCoin, titreCentre } from './ecrans.ts';
import { collectionChargee, mesDecks, monDeck, oublierDeck, possedees, retenirDeck } from './ma-collection.ts';

// ---------------------------------------------------------------- outils

const PAR_PAGE = 8;
const COUT_MAX = COUT_FILTRE_MAX;
const FAMILLES = [...DECKS, 'universelles'] as const;
type FamilleFiltre = (typeof FAMILLES)[number];
const CATEGORIES: Categorie[] = ['Pion', 'Sort', 'Bâtiment'];

const pluriel = (n: number, mot: string, pl = `${mot}s`) => `${n} ${n > 1 ? pl : mot}`;
const normaliser = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const nomFamille = (f: string) => (f === 'universelles' ? 'Universelles' : NOMS_DECKS[f as Deck] ?? f);

/** Coût d'une carte, PO et faveurs additionnées (X compte pour 0) : il range les cartes, comme le cristal des jeux en ligne. */
export function coutTotal(m: Modele): number {
  return (m.coutDollars || 0) + Object.values(m.coutFaveurs).reduce<number>((s, n) => s + (typeof n === 'number' ? n : 0), 0);
}

/** Cartes qu'on peut mettre dans un deck, rangées par coût puis par nom. */
const CARTES = [...MODELES.values()].filter((m) => !m.recompense && maxDansDeck(m.id) > 0)
  .sort((a, b) => coutTotal(a) - coutTotal(b) || a.nom.localeCompare(b.nom, 'fr'));

class ErreurDeck extends Error {}

/** Appel au serveur : POST en JSON s'il y a un corps, GET sinon. Une session close ramène à la connexion. */
async function appeler<T>(chemin: string, corps?: unknown): Promise<T> {
  const init: RequestInit = corps === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) };
  const r = await fetch(chemin, init).catch(() => { throw new ErreurDeck('Le serveur ne répond pas. Réessayez dans un instant.'); });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401) sessionPerdue();
  if (!r.ok) throw new ErreurDeck(d.erreur ?? `Erreur ${r.status}.`);
  return d as T;
}

// ---------------------------------------------------------------- état

let rerendreEcran: () => void = () => {};

/** Deck choisi sur l'écran « Mes decks » : sa liste s'affiche à droite. */
let choisi: number | null = null;

/** Fenêtre « Nouveau deck » ouverte (choix d'un deck vide, d'une copie, d'un code). */
let creation = false;
let codeColle = '';
let messageCreation = '';
/** Message de la page « Mes decks » (code copié, suppression refusée). */
let messageListe = '';

const ed = {
  /** Le deck en cours d'édition (null : la liste des decks). */
  id: null as number | null,
  liste: null as ListeDeck | null,
  page: 0,
  /** Ce que montre la partie gauche de l'éditeur : les cartes, les Empereurs ou les quêtes. */
  onglet: 'cartes' as 'cartes' | 'empereurs' | 'quetes',
  /** Tri des quêtes : toutes, celles dont on possède toutes les cartes, celles où il en manque, celles du deck. */
  filtreQuetes: 'toutes' as 'toutes' | 'possedees' | 'manquantes' | 'deck',
  recherche: '',
  familles: new Set<FamilleFiltre>(),
  categories: new Set<Categorie>(),
  cout: null as number | null,
  /** Montrer aussi les cartes qu'on ne possède pas (grisées, elles ne s'ajoutent pas). */
  toutes: false,
  /** Enregistrement sur le compte : à jour, en attente, en cours, ou refusé. */
  enregistrement: 'a-jour' as 'a-jour' | 'attente' | 'envoi' | 'erreur',
  /** Dernier message de l'éditeur (carte refusée, code copié…). */
  message: '',
  curseur: null as number | null,
  champ: '' as '' | 'recherche' | 'nom',
  /** Ouvert depuis le choix du deck d'une partie (salon, « Jouer seul », « Trouver un adversaire ») : y revenir. */
  retour: null as RetourEditeur | null,
};

/** Où revient l'éditeur ouvert par « Modifier » depuis le choix du deck d'une partie, et le nom de ce lieu. */
export interface RetourEditeur { libelle: string; aller: (idDeck: number) => void }
let minuterie: number | undefined;
let envoiEnCours: Promise<void> | null = null;

export const editeurDeckOuvert = (): boolean => ed.id !== null && ed.liste !== null;

/** Ouvre l'éditeur sur ce deck. */
function editer(d: DeckJoueur): void {
  ed.id = d.id;
  ed.liste = { nom: d.nom, empereur: d.empereur, cartes: { ...d.cartes } };
  ed.page = 0;
  ed.onglet = d.empereur ? 'cartes' : 'empereurs';
  ed.enregistrement = 'a-jour';
  ed.message = '';
  creation = false;
}

/** Enregistre le deck sur le compte un instant après le dernier changement. */
function enregistrerBientot(): void {
  ed.enregistrement = 'attente';
  clearTimeout(minuterie);
  minuterie = window.setTimeout(() => void enregistrer(), 700);
}

async function enregistrer(): Promise<void> {
  clearTimeout(minuterie);
  if (ed.id === null || !ed.liste || ed.enregistrement === 'a-jour') return;
  if (envoiEnCours) await envoiEnCours;
  const id = ed.id, liste = { ...ed.liste, cartes: { ...ed.liste.cartes } };
  ed.enregistrement = 'envoi';
  majStatut();
  envoiEnCours = appeler<DeckJoueur>(`/api/decks/${id}`, liste).then((d) => {
    retenirDeck(d);
    // Un changement fait pendant l'envoi garde son attente.
    if (ed.id === id && ed.enregistrement === 'envoi') ed.enregistrement = 'a-jour';
  }, (err: Error) => {
    if (ed.id === id) { ed.enregistrement = 'erreur'; ed.message = `Enregistrement refusé : ${err.message}`; }
  }).finally(() => { envoiEnCours = null; majStatut(); });
  await envoiEnCours;
}

/** Ferme l'éditeur après avoir enregistré ce qui reste. */
async function terminer(): Promise<void> {
  await enregistrer();
  if (ed.enregistrement === 'erreur') { rerendreEcran(); return; }
  choisi = ed.id;
  const retour = ed.retour, id = ed.id;
  ed.id = null;
  ed.liste = null;
  ed.message = '';
  ed.retour = null;
  cacherApercu();
  // Ouvert depuis le choix du deck d'une partie : on y revient, avec ce deck.
  if (retour && id !== null) { retour.aller(id); return; }
  rerendreEcran();
}

/**
 * « Modifier » dans le choix du deck d'une partie : ouvre l'éditeur sur ce deck du joueur ; « Terminé » ramène au lieu
 * donné. L'appelant passe ensuite à l'écran « Mes decks » et le rend.
 */
export function modifierDepuisPartie(id: number, retour: RetourEditeur): boolean {
  const d = monDeck(id);
  if (!d) return false;
  editer(d);
  ed.retour = retour;
  return true;
}

/** Copie un deck de départ dans « Mes decks » (pour le modifier) : le deck créé, ou une erreur (six decks déjà…). */
export async function copierDepart(idDepart: string): Promise<DeckJoueur> {
  const dep = DECKS_DEPART.find((x) => x.id === idDepart);
  if (!dep) throw new ErreurDeck('Deck de départ inconnu.');
  if (mesDecks().length >= DECKS_MAX) throw new ErreurDeck(`Vous avez déjà ${DECKS_MAX} decks : supprimez-en un dans « Mes decks » pour copier ce deck de départ.`);
  const d = await appeler<DeckJoueur>('/api/decks', { nom: dep.nom, empereur: dep.empereur ?? empereurParDefaut(dep.divinite), cartes: Object.fromEntries(dep.cartes.map((c) => [c.id, c.n])) });
  retenirDeck(d);
  return d;
}

/** La liste d'un deck en lecture (choix du deck d'une partie) : son Empereur, son état et ses cartes. */
export function listeEnLecture(l: ListeDeck): string {
  return `${empereurDuDeck(l)}
    <div class="md-statut">${statutDeck(l)}</div>
    <ul class="md-liste lecture">${lignesDe(l, false) || '<li class="md-liste-vide meta">Ce deck est vide.</li>'}</ul>`;
}

// ---------------------------------------------------------------- ajouter, retirer

const dansDeck = (id: string) => ed.liste?.cartes[id] ?? 0;

/** Pourquoi on ne peut pas ajouter un exemplaire de cette carte (null : on peut). */
function refusAjout(id: string): string | null {
  const m = MODELES.get(id);
  if (!ed.liste || !m) return 'Carte inconnue.';
  if (totalListe(ed.liste) >= TAILLE_DECK) return `Un deck a ${TAILLE_DECK} cartes : retirez-en une pour en ajouter une autre.`;
  const max = maxDansDeck(id);
  if (dansDeck(id) >= max) return `${pluriel(max, 'exemplaire')} au plus d'une carte ${m.rarete.toLowerCase()} dans un deck.`;
  const n = possedees(id);
  if (dansDeck(id) >= n) return n ? `Vous n'en possédez que ${n}.` : 'Vous ne possédez pas cette carte.';
  return null;
}

function ajouter(id: string): boolean {
  const refus = refusAjout(id);
  if (refus) { ed.message = refus; return false; }
  ed.liste!.cartes[id] = dansDeck(id) + 1;
  ed.message = '';
  enregistrerBientot();
  return true;
}

function retirer(id: string): boolean {
  if (!ed.liste || !dansDeck(id)) return false;
  const n = dansDeck(id) - 1;
  if (n) ed.liste.cartes[id] = n; else delete ed.liste.cartes[id];
  ed.message = '';
  enregistrerBientot();
  return true;
}

/** Pourquoi cet Empereur ne peut pas devenir celui du deck (null : il peut). */
function refusEmpereur(id: string): string | null {
  if (!ed.liste || !MODELES.get(id)?.empereur) return 'Ce n\'est pas un Empereur.';
  if (ed.liste.empereur === id) return 'C\'est déjà l\'Empereur de ce deck.';
  if (!possedees(id)) return 'Vous ne possédez pas cet Empereur.';
  return null;
}

function choisirEmpereur(id: string): boolean {
  const refus = refusEmpereur(id);
  if (refus) { ed.message = refus; return false; }
  ed.liste!.empereur = id;
  ed.message = `${MODELES.get(id)!.nom} devient l'Empereur du deck.`;
  enregistrerBientot();
  return true;
}

/**
 * « Ajouter les cartes au deck » d'une quête : un exemplaire de chacune de ses cartes qui n'y est pas, dans les
 * limites du deck (60 cartes). Comme une liste copiée, une carte qu'on ne possède pas entre grisée.
 */
function ajouterQuete(q: ModeleQuete): void {
  if (!ed.liste) return;
  let ajoutees = 0, absentes = 0, plein = 0;
  for (const { modele: id } of q.cartes) {
    if (dansDeck(id) || !maxDansDeck(id)) continue;
    if (totalListe(ed.liste) >= TAILLE_DECK) { plein++; continue; }
    ed.liste.cartes[id] = 1;
    ajoutees++;
    if (!possedees(id)) absentes++;
  }
  ed.message = !ajoutees && !plein ? `Toutes les cartes de « ${q.nom} » sont déjà dans le deck.`
    : `${ajoutees ? `${pluriel(ajoutees, 'carte ajoutée', 'cartes ajoutées')}` : 'Aucune carte ajoutée'}${absentes ? ` (${absentes} que vous ne possédez pas : grisée${absentes > 1 ? 's' : ''})` : ''}.${plein ? ` Le deck est plein : ${pluriel(plein, 'carte n\'a pas pu entrer', 'cartes n\'ont pas pu entrer')}.` : ''}`;
  if (ajoutees) enregistrerBientot();
}

/** Sous la carte en grand (loupe de main.ts), pendant l'édition d'un deck : ajouter ou retirer cette carte, ou choisir cet Empereur. */
export function actionsLoupeDeck(id: string | undefined): string {
  if (!editeurDeckOuvert() || !id || !MODELES.has(id)) return '';
  if (MODELES.get(id)!.empereur) {
    const refus = refusEmpereur(id);
    return refus ? `<p class="meta refus-carte">${echapper(refus)}</p>` : `<button class="bouton principal" data-action="deck-empereur" data-id="${id}">Choisir comme Empereur du deck</button>`;
  }
  if (MODELES.get(id)!.recompense) return '<p class="meta">Carte Récompense : elle ne va dans aucun deck ; on l\'obtient en terminant sa quête.</p>';
  const refus = refusAjout(id);
  const n = dansDeck(id);
  return `${refus ? `<p class="meta refus-carte">${echapper(refus)}</p>` : `<button class="bouton principal" data-action="deck-ajouter" data-id="${id}">Ajouter au deck</button>`}
    ${n ? `<button class="bouton" data-action="deck-retirer" data-id="${id}">Retirer du deck (${n} dans le deck)</button>` : ''}`;
}

// ---------------------------------------------------------------- liste des decks

/** Quêtes dont toutes les cartes sont dans ce deck. */
const quetesDuDeck = (l: Pick<ListeDeck, 'cartes'>): ModeleQuete[] => [...QUETES.values()].filter((q) => q.cartes.every((c) => (l.cartes[c.modele] ?? 0) > 0));

/** Le jeton de l'Empereur d'un deck (couronne d'or), et son nom et ses statistiques. */
function empereurDuDeck(l: Pick<ListeDeck, 'empereur'>, action?: string): string {
  const m = l.empereur ? MODELES.get(l.empereur) : undefined;
  const contenu = m
    ? `<span class="md-empereur-jeton">${jetonPion({ camp: 'ivoire', familles: ['neutre'], atk: m.atk, pv: m.pv, motsCles: m.motsCles, couronne: true })}</span>
      <span class="md-empereur-texte"><span class="md-empereur-nom">${echapper(m.nom)}</span><span class="md-empereur-stats meta">Empereur · ${m.atk} ATK · ${m.pv} PV</span></span>`
    : `<span class="md-empereur-jeton vide" aria-hidden="true">?</span><span class="md-empereur-texte"><span class="md-empereur-nom">Choisir un Empereur</span><span class="md-empereur-stats meta">Le deck n'est pas jouable sans Empereur.</span></span>`;
  return action
    ? `<button type="button" class="md-empereur${m ? '' : ' vide'}" data-action="${action}" data-onglet="empereurs"${m ? ` data-apercu="${m.id}"` : ''} title="Choisir l'Empereur du deck">${contenu}</button>`
    : `<div class="md-empereur${m ? '' : ' vide'}"${m ? ` data-apercu="${m.id}"` : ''}>${contenu}</div>`;
}

function tuileDeck(d: DeckJoueur): string {
  const e = etatDeck(d, collectionChargee()?.cartes ?? null);
  const divinite = diviniteDuDeck(d);
  const empereur = MODELES.get(d.empereur ?? '')?.nom ?? 'sans Empereur';
  return `<button type="button" class="md-tuile deck-${divinite}${e.jouable ? '' : ' incomplet'}" data-action="deck-choisir" data-id="${d.id}" aria-pressed="${choisi === d.id}"
      title="Un clic : voir sa liste ; « Modifier » ouvre l'éditeur.">
    ${iconeDivinite(divinite, undefined, undefined, 'md-tuile-sceau')}
    <span class="md-tuile-nom">${echapper(d.nom)}</span>
    <span class="md-tuile-detail">${echapper(empereur)} · ${e.total}/${TAILLE_DECK}</span>
    <span class="md-tuile-etat">${e.jouable ? 'Jouable' : `Grisé : ${echapper(e.raison ?? '')}`}</span>
    ${choisi === d.id ? '<span class="md-tuile-indice">Cliquez de nouveau pour le modifier</span>' : ''}
  </button>`;
}

/** Les lignes d'une liste de deck, rangées par coût, nature et nom. */
function lignesDe(l: ListeDeck, interactives: boolean): string {
  const e = etatDeck(l, collectionChargee()?.cartes ?? null);
  const manque = new Map(e.manquantes.map((x) => [x.id, x.manque]));
  return Object.entries(l.cartes).sort(([a], [b]) => {
    const ma = MODELES.get(a)!, mb = MODELES.get(b)!;
    return coutTotal(ma) - coutTotal(mb) || RANG_CATEGORIE[ma.categorie]! - RANG_CATEGORIE[mb.categorie]! || ma.nom.localeCompare(mb.nom, 'fr');
  }).map(([id, n]) => ligneDeck(id, n, manque.get(id) ?? 0, interactives)).join('');
}

/** À droite de « Mes decks » : la liste du deck choisi, sa carte au survol, et « Modifier ». */
function detailDeck(): string {
  const d = choisi !== null ? monDeck(choisi) : undefined;
  if (!d) return `<aside class="plaque ecran-panneau md-detail vide"><p class="meta">Cliquez un deck pour voir sa liste ici. Survolez une carte de la liste pour la voir en grand.</p></aside>`;
  const quetes = quetesDuDeck(d);
  return `<aside class="plaque ecran-panneau md-detail md-deck-lu deck-${diviniteDuDeck(d)}" aria-label="Liste du deck ${echapper(d.nom)}">
    <h2 class="md-detail-nom">${echapper(d.nom)}</h2>
    ${empereurDuDeck(d)}
    <div class="md-statut">${statutDeck(d)}</div>
    <ul class="md-liste lecture">${lignesDe(d, false) || '<li class="md-liste-vide meta">Ce deck est vide.</li>'}</ul>
    ${quetes.length ? `<p class="md-quetes-deck meta">Quête${quetes.length > 1 ? 's' : ''} : ${quetes.map((q) => echapper(q.nom)).join(', ')}</p>` : ''}
    <div class="md-actions">
      <button type="button" class="bouton petit" data-action="deck-copier-code" data-id="${d.id}">Copier le code</button>
      <button type="button" class="bouton petit discret" data-action="deck-supprimer" data-id="${d.id}">Supprimer</button>
    </div>
    ${plaqueBouton('Modifier', 'deck-ouvrir', { principal: true, donnees: { id: String(d.id) } })}
  </aside>`;
}

function fenetreCreation(): string {
  if (!creation) return '';
  const departs = DECKS_DEPART.map((d) => `<button type="button" class="choix-deck-plaque deck-${d.divinite}" data-action="deck-creer-depart" data-deck="${d.id}">
      ${iconeDivinite(d.divinite, undefined, undefined, 'choix-deck-sceau')}<span class="choix-deck-nom">${echapper(d.nom)}</span><span class="choix-deck-detail">${echapper(d.archetype ?? NOMS_DECKS[d.divinite])}</span></button>`).join('');
  return `<div class="md-fenetre-fond" data-action="deck-creation-fermer"><section class="plaque ecran-panneau md-fenetre" role="dialog" aria-label="Nouveau deck">
    <h2>Nouveau deck</h2>
    <h3 class="sur-titre">Partir de rien</h3>
    <p class="meta">Un deck vide, avec votre premier Empereur ; vous le changerez dans l'éditeur. Les cartes de toutes les divinités peuvent y entrer.</p>
    <div class="choix-deck"><button type="button" class="choix-deck-plaque deck-vide" data-action="deck-creer-vide"><span class="md-plus" aria-hidden="true">+</span><span class="choix-deck-nom">Deck vide</span><span class="choix-deck-detail">0 / ${TAILLE_DECK} cartes</span></button></div>
    <h3 class="sur-titre">Copier un deck de départ</h3>
    <p class="meta">La liste est copiée même si vous n'en possédez pas toutes les cartes : celles qui vous manquent restent grisées, et le deck ne se joue pas tant qu'il en manque.</p>
    <div class="choix-deck">${departs}</div>
    <h3 class="sur-titre">Coller un code de deck</h3>
    <form class="md-code" data-action="deck-creer-code" novalidate>
      <textarea class="md-code-champ" name="code" rows="2" placeholder="ERASER1…" spellcheck="false" aria-label="Code de deck" data-champ="deck-code">${echapper(codeColle)}</textarea>
      <button type="submit" class="bouton">Créer depuis ce code</button>
    </form>
    <p class="compte-message erreur" role="status">${echapper(messageCreation)}</p>
    <div class="ecran-pied"><button type="button" class="bouton ecran-bouton" data-action="deck-creation-fermer">Annuler</button></div>
  </section></div>`;
}

function ecranListe(): string {
  const decks = mesDecks();
  if (choisi !== null && !monDeck(choisi)) choisi = null;
  if (choisi === null && decks.length) choisi = decks[0]!.id;
  const plein = decks.length >= DECKS_MAX;
  const vides = Array.from({ length: Math.max(0, DECKS_MAX - decks.length - 1) }, () => '<span class="md-tuile vide" aria-hidden="true"></span>').join('');
  return cadre('mes-decks', `<main class="ecran-contenu md md-accueil">
    ${titreCentre('Mes decks')}
    <div class="md-colonnes">
      <section class="plaque ecran-panneau md-panneau">
        <p class="meta">${pluriel(decks.length, 'deck')} sur ${DECKS_MAX}. Un deck a ${TAILLE_DECK} cartes et un Empereur pour être jouable ; un deck incomplet, ou qui contient des cartes que vous ne possédez pas, reste enregistré mais grisé. Les decks sont gardés sur votre compte.</p>
        <div class="md-tuiles">
          ${decks.map(tuileDeck).join('')}
          ${plein ? '' : `<button type="button" class="md-tuile nouveau" data-action="deck-creation"><span class="md-plus" aria-hidden="true">+</span><span class="md-tuile-nom">Nouveau deck</span></button>`}
          ${vides}
        </div>
        ${plein ? `<p class="meta">Vous avez ${DECKS_MAX} decks : supprimez-en un pour en créer un autre.</p>` : ''}
      </section>
      ${detailDeck()}
    </div>
    ${messageListe ? `<p class="md-message" role="status">${echapper(messageListe)}</p>` : ''}
    <div class="ecran-pied">${boutonRetour()}</div>
  </main>${fenetreCreation()}`, { retour: retourCoin() });
}

async function creer(liste: ListeDeck): Promise<void> {
  try {
    const d = await appeler<DeckJoueur>('/api/decks', liste);
    retenirDeck(d);
    codeColle = '';
    messageCreation = '';
    editer(d);
  } catch (err) {
    messageCreation = (err as Error).message;
  }
  rerendreEcran();
}

// ---------------------------------------------------------------- éditeur

function cartesFiltrees(): Modele[] {
  const q = normaliser(ed.recherche.trim());
  return CARTES.filter((m) => {
    if (!ed.toutes && possedees(m.id) === 0 && !dansDeck(m.id)) return false;
    if (ed.familles.size && !ed.familles.has(m.deck as FamilleFiltre)) return false;
    if (ed.categories.size && !ed.categories.has(m.categorie)) return false;
    if (ed.cout !== null && Math.min(COUT_MAX, coutTotal(m)) !== ed.cout) return false;
    if (q && !normaliser(`${m.nom} ${nomFamille(m.deck)} ${m.categorie} ${m.rarete} ${m.types.join(' ')} ${m.motsCles.join(' ')} ${m.effet}`).includes(q)) return false;
    return true;
  });
}

/** Les Empereurs montrés dans l'onglet « Empereurs » : ceux qu'on possède (tous, avec « non possédés »). */
const empereursFiltres = (): Modele[] => EMPEREURS
  .filter((m) => ed.toutes || possedees(m.id) > 0 || ed.liste?.empereur === m.id)
  .filter((m) => !ed.recherche.trim() || normaliser(`${m.nom} ${m.types.join(' ')} ${m.motsCles.join(' ')} ${m.effet}`).includes(normaliser(ed.recherche.trim())))
  .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));

function carteCollection(m: Modele): string {
  if (m.empereur) {
    const possede = possedees(m.id) > 0, actuel = ed.liste?.empereur === m.id;
    return carteHtml(ficheModele(m), {
      action: 'lire-carte', donnees: { modele: m.id, possede: actuel ? 'Empereur du deck' : possede ? 'Possédé' : 'Non possédé' },
      classes: ['md-carte', 'biblio-carte', 'md-carte-empereur', ...(possede ? [] : ['absente']), ...(actuel ? ['choisie'] : [])],
      titre: possede ? 'Cliquez pour le voir en grand ; glissez-le sur le deck pour en faire son Empereur.' : 'Vous ne possédez pas cet Empereur.',
    });
  }
  const reste = Math.max(0, possedees(m.id) - dansDeck(m.id));
  const possede = possedees(m.id);
  const pastille = !possede ? 'Non possédée' : reste ? `× ${reste}` : 'Toutes dans le deck';
  return carteHtml(ficheModele(m), {
    action: 'lire-carte', donnees: { modele: m.id, possede: pastille },
    classes: ['md-carte', 'biblio-carte', ...(possede ? [] : ['absente']), ...(possede && !reste ? ['epuisee'] : [])],
    titre: possede ? 'Cliquez pour la voir en grand ; glissez-la dans la liste pour l\'ajouter.' : 'Vous ne possédez pas cette carte.',
  });
}

function ongletsEditeur(): string {
  const onglet = (cle: typeof ed.onglet, libelle: string, detail = '') => `<button type="button" class="md-onglet" data-action="deck-onglet" data-onglet="${cle}" aria-pressed="${ed.onglet === cle}">${libelle}${detail ? ` <small>${detail}</small>` : ''}</button>`;
  return `<nav class="md-onglets" aria-label="Ce que montre l'éditeur">
    ${onglet('cartes', 'Cartes')}${onglet('empereurs', 'Empereurs', String(EMPEREURS.filter((m) => possedees(m.id) > 0).length))}${onglet('quetes', 'Quêtes', String(QUETES.size))}
  </nav>`;
}

const rechercheEditeur = (aide: string) => `<label class="biblio-recherche md-recherche">
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15 15 l6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>
      <input type="search" class="biblio-champ" data-champ="deck-recherche" placeholder="${aide}" aria-label="Rechercher" autocomplete="off" spellcheck="false" value="${echapper(ed.recherche)}">
    </label>`;
const caseToutes = (libelle: string) => `<label class="md-toutes"><input type="checkbox" data-champ="deck-toutes"${ed.toutes ? ' checked' : ''}> ${libelle}</label>`;

function filtresEditeur(): string {
  if (ed.onglet === 'empereurs') return `<div class="md-filtres">${rechercheEditeur('Rechercher un Empereur…')}${caseToutes('Empereurs non possédés')}</div>`;
  if (ed.onglet === 'quetes') {
    const tri = (cle: typeof ed.filtreQuetes, libelle: string) => `<button type="button" class="puce" data-action="deck-filtre-quetes" data-valeur="${cle}" aria-pressed="${ed.filtreQuetes === cle}">${libelle}</button>`;
    return `<div class="md-filtres">${rechercheEditeur('Rechercher une quête, une carte…')}
      <span class="md-groupe" role="group" aria-label="Trier les quêtes">${tri('toutes', 'Toutes')}${tri('possedees', 'J\'ai toutes les cartes')}${tri('manquantes', 'Cartes manquantes')}${tri('deck', 'Dans ce deck')}</span></div>`;
  }
  const familles = FAMILLES.map((f) => `<button type="button" class="biblio-sceau" style="--teinte:${TEINTES[f].base}" data-action="deck-filtre-famille" data-valeur="${f}" aria-pressed="${ed.familles.has(f)}" aria-label="${nomFamille(f)}" data-info="${nomFamille(f)}">${f === 'universelles' ? 'U' : iconeDivinite(f, PARCHEMIN_CLAIR, TEINTES[f].base)}</button>`).join('');
  const categories = CATEGORIES.map((c) => `<button type="button" class="puce" data-action="deck-filtre-categorie" data-valeur="${c}" aria-pressed="${ed.categories.has(c)}">${c}</button>`).join('');
  const couts = Array.from({ length: COUT_MAX + 1 }, (_, n) => `<button type="button" class="puce md-cout-filtre" data-action="deck-filtre-cout" data-valeur="${n}" aria-pressed="${ed.cout === n}" aria-label="Coût ${n}${n === COUT_MAX ? ' ou plus' : ''}">${n === COUT_MAX ? `${n}+` : n}</button>`).join('');
  return `<div class="md-filtres">
    ${rechercheEditeur('Rechercher une carte, un mot-clé…')}
    <span class="md-groupe">${familles}</span>
    <span class="md-groupe">${categories}</span>
    <span class="md-groupe md-couts" role="group" aria-label="Coût">${couts}</span>
    ${caseToutes('Cartes non possédées')}
  </div>`;
}

function grilleEditeur(): string {
  if (ed.onglet === 'quetes') return listeQuetes();
  const liste = ed.onglet === 'empereurs' ? empereursFiltres() : cartesFiltrees();
  const pages = Math.max(1, Math.ceil(liste.length / PAR_PAGE));
  ed.page = Math.min(ed.page, pages - 1);
  const visibles = liste.slice(ed.page * PAR_PAGE, (ed.page + 1) * PAR_PAGE);
  const fleche = (sens: -1 | 1, actif: boolean) => `<button type="button" class="md-page ${sens < 0 ? 'precedente' : 'suivante'}" data-action="deck-page" data-sens="${sens}"${actif ? '' : ' disabled'} aria-label="Page ${sens < 0 ? 'précédente' : 'suivante'}">${sens < 0 ? '‹' : '›'}</button>`;
  const vide = ed.onglet === 'empereurs' ? 'Aucun Empereur ne correspond.' : ed.toutes ? 'Aucune carte ne correspond.' : 'Aucune carte de votre collection ne correspond.';
  return `<div class="md-collection" data-zone="collection">
    ${fleche(-1, ed.page > 0)}
    <div class="md-grille">${visibles.map(carteCollection).join('') || `<p class="biblio-vide">${vide}</p>`}</div>
    ${fleche(1, ed.page < pages - 1)}
    <p class="md-pagination meta">${ed.onglet === 'empereurs' ? 'Cliquez un Empereur puis « Choisir comme Empereur du deck », ou glissez-le sur le deck. · ' : ''}Page ${ed.page + 1} sur ${pages} · ${pluriel(liste.length, ed.onglet === 'empereurs' ? 'Empereur' : 'carte')}</p>
  </div>`;
}

/** Une quête dans l'éditeur : ses cartes (possédées ou non, dans le deck ou non), sa récompense, les decks qui la contiennent. */
function plaqueQuete(q: ModeleQuete): string {
  const l = ed.liste!;
  const dans = q.cartes.filter((c) => dansDeck(c.modele)).length;
  const possedes = q.cartes.filter((c) => possedees(c.modele) > 0).length;
  const decks = mesDecks().filter((d) => q.cartes.every((c) => (d.id === ed.id ? l.cartes : d.cartes)[c.modele]));
  const cartes = q.cartes.map(({ modele: id }) => {
    const m = MODELES.get(id)!;
    const etat = dansDeck(id) ? 'dans' : possedees(id) ? 'possedee' : 'absente';
    const libelle = etat === 'dans' ? 'dans le deck' : etat === 'possedee' ? 'possédée' : 'non possédée';
    return `<li class="md-quete-carte ${etat} deck-${m.deck}" data-action="lire-carte" data-modele="${id}" data-apercu="${id}" title="Cliquez pour la voir en grand.">
      <span class="md-quete-marque" aria-hidden="true">${etat === 'dans' ? '✓' : etat === 'possedee' ? '•' : '✕'}</span>
      <span class="md-quete-carte-nom">${echapper(m.nom)}</span><span class="md-quete-carte-deck meta">${m.deck === 'universelles' ? 'universelle' : NOMS_DECKS[m.deck]}</span>
      <span class="md-quete-carte-etat">${libelle}</span></li>`;
  }).join('');
  const recompenses = q.recompenses.map((id) => `<button type="button" class="md-quete-recompense" data-action="lire-carte" data-modele="${id}" data-apercu="${id}">★ ${echapper(MODELES.get(id)?.nom ?? id)}</button>`).join(' ');
  const complete = dans === q.cartes.length;
  return `<article class="md-quete${complete ? ' complete' : ''}">
    <header class="md-quete-entete">
      <h3>${echapper(q.nom)}</h3>
      <span class="md-quete-bilan meta">${dans}/${q.cartes.length} dans ce deck · ${possedes}/${q.cartes.length} possédées</span>
    </header>
    ${q.texte ? `<p class="md-quete-texte meta">${echapper(q.texte)}</p>` : ''}
    <ul class="md-quete-cartes">${cartes}</ul>
    <p class="md-quete-pied"><span class="sur-titre">Récompense</span> ${recompenses}</p>
    <p class="md-quete-decks meta">${decks.length ? `Dans vos decks : ${decks.map((d) => echapper(d.id === ed.id ? l.nom : d.nom)).join(', ')}` : 'Dans aucun de vos decks.'}</p>
    <button type="button" class="bouton petit${complete ? '' : ' principal'}" data-action="deck-quete-ajouter" data-id="${q.id}"${complete ? ' disabled' : ''}>${complete ? 'Toutes ses cartes sont dans le deck' : 'Ajouter les cartes au deck'}</button>
  </article>`;
}

function listeQuetes(): string {
  const recherche = normaliser(ed.recherche.trim());
  const quetes = [...QUETES.values()].filter((q) => {
    const toutesPossedees = q.cartes.every((c) => possedees(c.modele) > 0);
    if (ed.filtreQuetes === 'possedees' && !toutesPossedees) return false;
    if (ed.filtreQuetes === 'manquantes' && toutesPossedees) return false;
    if (ed.filtreQuetes === 'deck' && !q.cartes.some((c) => dansDeck(c.modele))) return false;
    if (recherche && !normaliser(`${q.nom} ${q.texte} ${q.cartes.map((c) => MODELES.get(c.modele)?.nom ?? '').join(' ')} ${q.recompenses.map((id) => MODELES.get(id)?.nom ?? '').join(' ')}`).includes(recherche)) return false;
    return true;
  });
  return `<div class="md-collection md-quetes" data-zone="collection">
    <p class="meta md-quetes-aide">Une quête demande de jouer ses cartes au cours de la partie ; elle reste cachée jusqu'à ce qu'une d'elles soit jouée, puis celui qui les a toutes jouées reçoit sa carte Récompense en main. Mettez dans votre deck autant de quêtes que vous voulez, dans les limites du deck. Votre adversaire peut suivre les mêmes.</p>
    <div class="md-quetes-liste">${quetes.map(plaqueQuete).join('') || '<p class="biblio-vide">Aucune quête ne correspond.</p>'}</div>
  </div>`;
}

const RANG_CATEGORIE: Record<string, number> = { Pion: 0, Sort: 1, 'Bâtiment': 2 };

function ligneDeck(id: string, n: number, manque: number, interactive = true): string {
  const m = MODELES.get(id)!;
  const aide = interactive ? 'Clic : retirer un exemplaire ; glisser hors de la liste : le retirer ; clic droit : la carte en grand.' : 'Clic droit : la carte en grand.';
  return `<li class="md-ligne deck-${m.deck}${manque ? ' manquante' : ''}"${interactive ? ` data-action="deck-ligne" role="button" tabindex="0"` : ''} data-id="${id}" data-apercu="${id}"
      title="${echapper(manque ? `Il vous manque ${pluriel(manque, 'exemplaire')} de cette carte. ` : '')}${aide}">
    <span class="md-ligne-cout">${Object.values(m.coutFaveurs).includes('X') ? 'X' : coutTotal(m)}</span>${iconeRarete(m.rarete, 'md-ligne-rarete')}
    <span class="md-ligne-nom">${echapper(m.nom)}</span>
    ${manque ? `<span class="md-ligne-manque">manque ${manque}</span>` : ''}
    <span class="md-ligne-nombre">${n > 1 ? `× ${n}` : m.rarete === 'Épique' ? '★' : ''}</span>
  </li>`;
}

function courbe(l: ListeDeck): string {
  const colonnes = Array.from({ length: COUT_MAX + 1 }, () => 0);
  const parCategorie: Record<string, number> = { Pion: 0, Sort: 0, 'Bâtiment': 0 };
  for (const [id, n] of Object.entries(l.cartes)) {
    const m = MODELES.get(id)!;
    colonnes[Math.min(COUT_MAX, coutTotal(m))]! += n;
    parCategorie[m.categorie] = (parCategorie[m.categorie] ?? 0) + n;
  }
  const haut = Math.max(1, ...colonnes);
  return `<div class="md-courbe" aria-label="Courbe de coût">${colonnes.map((n, c) => `<span class="md-barre" style="--h:${(n / haut).toFixed(3)}" data-info="${pluriel(n, 'carte')} de coût ${c}${c === COUT_MAX ? ' ou plus' : ''}"><b>${n || ''}</b><i></i><em>${c === COUT_MAX ? `${c}+` : c}</em></span>`).join('')}</div>
    <p class="md-repartition meta">${pluriel(parCategorie.Pion!, 'pion')} · ${pluriel(parCategorie.Sort!, 'sort')} · ${pluriel(parCategorie['Bâtiment']!, 'bâtiment')}</p>`;
}

function libelleEnregistrement(): string {
  switch (ed.enregistrement) {
    case 'a-jour': return 'Enregistré sur votre compte';
    case 'attente': case 'envoi': return 'Enregistrement…';
    case 'erreur': return 'Non enregistré';
  }
}

function statutDeck(l: ListeDeck): string {
  const e = etatDeck(l, collectionChargee()?.cartes ?? null);
  return `<span class="md-total${e.total === TAILLE_DECK ? ' plein' : ''}">${e.total}/${TAILLE_DECK}</span>
    <span class="md-jouable${e.jouable ? ' oui' : ''}">${e.jouable ? 'Jouable' : `Grisé : ${echapper(e.raison ?? '')}`}</span>`;
}

function ecranEditeur(): string {
  const l = ed.liste!;
  return cadre('mes-decks-editeur', `<main class="md-editeur">
    <header class="md-entete">
      <div class="md-titre-ligne">${retourCoin({ action: 'deck-terminer', libelle: ed.retour?.libelle ?? 'Mes decks' })}<h1 class="ecran-titre-gauche">Éditeur de deck</h1></div>
      ${ongletsEditeur()}
      ${filtresEditeur()}
    </header>
    ${grilleEditeur()}
    <aside class="plaque ecran-panneau md-deck deck-${diviniteDuDeck(l)}" data-zone="deck" aria-label="Le deck">
      <input class="md-nom" type="text" maxlength="${NOM_MAX}" value="${echapper(l.nom)}" data-champ="deck-nom" aria-label="Nom du deck" spellcheck="false">
      ${empereurDuDeck(l, 'deck-onglet')}
      <div class="md-statut">${statutDeck(l)}</div>
      <ul class="md-liste">${lignesDe(l, true) || `<li class="md-liste-vide meta">Glissez ici des cartes de votre collection${totalListe(l) ? '' : ', ou cliquez une carte puis « Ajouter au deck »'}.</li>`}</ul>
      ${courbe(l)}
      <p class="md-message" role="status" aria-live="polite">${echapper(ed.message)}</p>
      <div class="md-actions">
        <button type="button" class="bouton petit" data-action="deck-copier-code">Copier le code</button>
        <button type="button" class="bouton petit discret" data-action="deck-supprimer">Supprimer</button>
      </div>
      <p class="md-enregistrement meta ${ed.enregistrement}" role="status">${libelleEnregistrement()}</p>
      ${plaqueBouton('Terminé', 'deck-terminer', { principal: true })}
    </aside>
  </main>`, { voile: true });
}

/** Met à jour le statut d'enregistrement sans tout redessiner (un glisser en cours ne doit pas être coupé). */
function majStatut(): void {
  const el = document.querySelector<HTMLElement>('.md-enregistrement');
  if (el) { el.className = `md-enregistrement meta ${ed.enregistrement}`; el.textContent = libelleEnregistrement(); }
  const m = document.querySelector<HTMLElement>('.md-message');
  if (m) m.textContent = ed.message;
}

/** L'écran « Mes decks » : la liste des decks, ou l'éditeur du deck ouvert. */
export function ecranMesDecks(): string {
  if (ed.id !== null && !monDeck(ed.id)) { ed.id = null; ed.liste = null; }
  return editeurDeckOuvert() ? ecranEditeur() : ecranListe();
}

// ---------------------------------------------------------------- clics et saisies

export function clicMesDecks(el: HTMLElement, cible: EventTarget | null, rerendre: () => void): boolean {
  rerendreEcran = rerendre;
  const d = el.dataset;
  switch (d.action) {
    case 'deck-creation': creation = true; messageCreation = ''; rerendre(); return true;
    case 'deck-creation-fermer':
      if (el.classList.contains('md-fenetre-fond') && cible !== el) return true;
      creation = false; messageCreation = ''; rerendre(); return true;
    case 'deck-creer-vide': {
      const empereur = EMPEREURS.find((m) => possedees(m.id) > 0)?.id ?? null;
      void creer({ nom: 'Nouveau deck', empereur, cartes: {} });
      return true;
    }
    case 'deck-creer-depart': {
      const dep = DECKS_DEPART.find((x) => x.id === d.deck);
      if (dep) void creer({ nom: dep.nom, empereur: dep.empereur ?? empereurParDefaut(dep.divinite), cartes: Object.fromEntries(dep.cartes.map((c) => [c.id, c.n])) });
      return true;
    }
    case 'deck-choisir': {
      // Premier clic : sa liste s'affiche à droite ; un second clic sur le même deck ouvre l'éditeur.
      const id = Number(d.id);
      const deck = monDeck(id);
      if (!deck) return true;
      if (choisi === id) editer(deck); else choisi = id;
      cacherApercu();
      rerendre(); return true;
    }
    case 'deck-ouvrir': {
      const deck = monDeck(Number(d.id));
      if (deck) { editer(deck); cacherApercu(); rerendre(); }
      return true;
    }
    case 'deck-onglet':
      if (d.onglet === 'cartes' || d.onglet === 'empereurs' || d.onglet === 'quetes') {
        if (ed.onglet !== d.onglet) { ed.onglet = d.onglet; ed.page = 0; ed.recherche = ''; }
      }
      cacherApercu(); rerendre(); return true;
    case 'deck-empereur': if (d.id) choisirEmpereur(d.id); rerendre(); return true;
    case 'deck-quete-ajouter': {
      const q = QUETES.get(d.id ?? '');
      if (q) ajouterQuete(q);
      rerendre(); return true;
    }
    case 'deck-filtre-quetes':
      if (['toutes', 'possedees', 'manquantes', 'deck'].includes(d.valeur ?? '')) ed.filtreQuetes = d.valeur as typeof ed.filtreQuetes;
      rerendre(); return true;
    case 'deck-terminer': void terminer(); return true;
    case 'deck-page': ed.page = Math.max(0, ed.page + Number(d.sens)); rerendre(); return true;
    case 'deck-filtre-famille': case 'deck-filtre-categorie': {
      const ens = (d.action === 'deck-filtre-famille' ? ed.familles : ed.categories) as Set<string>;
      if (!ens.delete(d.valeur ?? '')) ens.add(d.valeur ?? '');
      ed.page = 0; rerendre(); return true;
    }
    case 'deck-filtre-cout': {
      const n = Number(d.valeur);
      ed.cout = ed.cout === n ? null : n;
      ed.page = 0; rerendre(); return true;
    }
    case 'deck-ajouter': if (d.id) ajouter(d.id); rerendre(); return true;
    case 'deck-retirer': case 'deck-ligne': if (d.id) retirer(d.id); rerendre(); return true;
    case 'deck-copier-code': {
      const l = d.id ? monDeck(Number(d.id)) : ed.liste;
      if (!l) return true;
      const dire = (texte: string) => { if (editeurDeckOuvert()) { ed.message = texte; majStatut(); } else { messageListe = texte; rerendre(); } };
      void codeDeck({ nom: l.nom, empereur: l.empereur, cartes: l.cartes }).then((code) => navigator.clipboard?.writeText(code).then(
        () => dire('Code du deck copié : collez-le pour le partager.'),
        () => { prompt('Code du deck, à copier :', code); }) ?? prompt('Code du deck, à copier :', code));
      return true;
    }
    case 'deck-supprimer': {
      const id = d.id ? Number(d.id) : ed.id;
      const deck = id === null ? undefined : monDeck(id);
      if (id === null || !deck) return true;
      const nom = editeurDeckOuvert() && ed.liste ? ed.liste.nom : deck.nom;
      if (!confirm(`Supprimer le deck « ${nom} » ? Ses cartes restent dans votre collection.`)) return true;
      if (ed.id === id) clearTimeout(minuterie);
      void appeler(`/api/decks/${id}/supprimer`, {}).then(() => {
        oublierDeck(id);
        if (ed.id === id) { ed.id = null; ed.liste = null; ed.message = ''; }
        if (choisi === id) choisi = null;
        messageListe = '';
        rerendre();
      }, (err: Error) => { if (editeurDeckOuvert()) { ed.message = err.message; majStatut(); } else { messageListe = err.message; rerendre(); } });
      return true;
    }
    default: return false;
  }
}

/** Saisies : recherche, nom du deck, cartes non possédées, code collé. Vrai si l'évènement est traité ici. */
export function saisieMesDecks(ev: Event, rerendre: () => void): boolean {
  rerendreEcran = rerendre;
  const c = ev.target;
  if (!(c instanceof HTMLInputElement || c instanceof HTMLTextAreaElement)) return false;
  switch (c.dataset.champ) {
    case 'deck-recherche': {
      if (ev.type === 'keydown') return (ev as KeyboardEvent).key !== 'Escape' && (ev as KeyboardEvent).key !== 'Tab';
      if (c.value !== ed.recherche) {
        ed.recherche = c.value;
        ed.page = 0;
        ed.champ = 'recherche';
        ed.curseur = c.selectionStart ?? c.value.length;
        rerendre();
      }
      return true;
    }
    case 'deck-nom': {
      if (ev.type === 'keydown') {
        if ((ev as KeyboardEvent).key === 'Enter') c.blur();
        return (ev as KeyboardEvent).key !== 'Escape' && (ev as KeyboardEvent).key !== 'Tab';
      }
      if (ed.liste && ev.type === 'input') {
        // Sans redessiner : le nom se tape tranquillement, il est enregistré un instant après.
        ed.liste.nom = c.value.slice(0, NOM_MAX);
        enregistrerBientot();
        majStatut();
      }
      if (ed.liste && ev.type === 'change' && !c.value.trim()) { ed.liste.nom = 'Nouveau deck'; c.value = ed.liste.nom; enregistrerBientot(); }
      return true;
    }
    case 'deck-toutes':
      if (ev.type === 'change') { ed.toutes = (c as HTMLInputElement).checked; ed.page = 0; rerendre(); }
      return true;
    case 'deck-code':
      if (ev.type === 'input') codeColle = c.value;
      return ev.type !== 'keydown' || ((ev as KeyboardEvent).key !== 'Escape' && (ev as KeyboardEvent).key !== 'Tab');
    default: return false;
  }
}

/** Formulaire « Coller un code de deck ». */
export function soumissionMesDecks(form: HTMLFormElement): boolean {
  if (form.dataset.action !== 'deck-creer-code') return false;
  codeColle = String(new FormData(form).get('code') ?? '');
  void lireCodeDeck(codeColle).then(({ liste, ecartees }) => {
    if (ecartees) messageCreation = `${pluriel(ecartees, 'carte')} de ce code n'existe plus : elle${ecartees > 1 ? 's sont écartées' : ' est écartée'}.`;
    return creer(liste);
  }, (err: Error) => { messageCreation = err.message; rerendreEcran(); });
  return true;
}

/** Après un rendu : rend la main au champ qui l'avait. */
export function apresRenduMesDecks(racine: HTMLElement): void {
  installerGlisser();
  if (apercuDe && !apercuDe.isConnected) cacherApercu();
  if (ed.champ === 'recherche' && ed.curseur !== null) {
    const champ = racine.querySelector<HTMLInputElement>('[data-champ="deck-recherche"]');
    if (champ) {
      champ.focus({ preventScroll: true });
      const n = Math.min(ed.curseur, champ.value.length);
      champ.setSelectionRange(n, n);
    }
  }
  ed.champ = '';
  ed.curseur = null;
}

/** Quitte « Mes decks » (Retour, déconnexion) : enregistre ce qui reste. */
export function quitterMesDecks(): void {
  if (editeurDeckOuvert()) void enregistrer();
  ed.retour = null;
  cacherApercu();
  messageListe = '';
  creation = false;
}

// ---------------------------------------------------------------- glisser-déposer

// Une carte de la collection glissée dans la liste du deck y entre ; une ligne de la liste glissée hors de la liste
// en sort. Le double suit le pointeur ; la liste s'éclaire quand on peut y lâcher. Un clic (sans glisser) garde son
// sens : la carte en grand, ou un exemplaire retiré.

interface Glisse { genre: 'carte' | 'ligne'; id: string; x0: number; y0: number; actif: boolean; double: HTMLElement | null; source: HTMLElement }
let glisse: Glisse | null = null;
/** Le clic qui suit un glisser ne doit rien faire. */
let ignorerClic = false;
let glisserInstalle = false;

const zoneDeck = () => document.querySelector<HTMLElement>('.md-deck');
const dansZone = (z: HTMLElement | null, x: number, y: number) => {
  if (!z) return false;
  const r = z.getBoundingClientRect();
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
};

function commencer(g: Glisse, ev: PointerEvent): void {
  g.actif = true;
  cacherApercu();
  const double = document.createElement('div');
  double.className = `md-double ${g.genre}`;
  if (g.genre === 'carte') {
    const carte = g.source.cloneNode(true) as HTMLElement;
    carte.removeAttribute('data-action');
    double.appendChild(carte);
  } else double.innerHTML = g.source.outerHTML.replace(/data-action="[^"]*"/, '');
  document.body.appendChild(double);
  g.double = double;
  g.source.classList.add('md-source');
  document.body.classList.add('md-glisse');
  deplacer(g, ev);
}

function deplacer(g: Glisse, ev: PointerEvent): void {
  if (!g.double) return;
  g.double.style.translate = `${ev.clientX}px ${ev.clientY}px`;
  const dedans = dansZone(zoneDeck(), ev.clientX, ev.clientY);
  const vise = g.genre === 'carte' ? dedans : !dedans;
  const refus = MODELES.get(g.id)?.empereur ? refusEmpereur(g.id) : refusAjout(g.id);
  zoneDeck()?.classList.toggle('md-cible', g.genre === 'carte' && dedans && refus === null);
  zoneDeck()?.classList.toggle('md-refus', g.genre === 'carte' && dedans && refus !== null);
  g.double.classList.toggle('retrait', g.genre === 'ligne' && vise);
}

function finir(ev: PointerEvent | null): void {
  const g = glisse;
  glisse = null;
  if (!g) return;
  if (!g.actif) return;
  g.double?.remove();
  g.source.classList.remove('md-source');
  document.body.classList.remove('md-glisse');
  zoneDeck()?.classList.remove('md-cible', 'md-refus');
  ignorerClic = true;
  setTimeout(() => { ignorerClic = false; }, 0);
  if (!ev) return;
  const dedans = dansZone(zoneDeck(), ev.clientX, ev.clientY);
  if (g.genre === 'carte' && dedans) { if (MODELES.get(g.id)?.empereur) choisirEmpereur(g.id); else ajouter(g.id); }
  else if (g.genre === 'ligne' && !dedans) retirer(g.id);
  else return;
  rerendreEcran();
}

function installerGlisser(): void {
  if (glisserInstalle) return;
  glisserInstalle = true;
  document.addEventListener('pointerdown', (ev) => {
    if (!editeurDeckOuvert() || ev.button !== 0) return;
    const t = ev.target as HTMLElement;
    const carte = t.closest<HTMLElement>('.md-grille .md-carte');
    const ligne = t.closest<HTMLElement>('.md-liste .md-ligne');
    const source = carte ?? ligne;
    const id = carte?.dataset.modele ?? ligne?.dataset.id;
    if (!source || !id) return;
    glisse = { genre: carte ? 'carte' : 'ligne', id, x0: ev.clientX, y0: ev.clientY, actif: false, double: null, source };
  });
  document.addEventListener('pointermove', (ev) => {
    const g = glisse;
    if (!g) return;
    if (!g.actif) {
      if (Math.hypot(ev.clientX - g.x0, ev.clientY - g.y0) < 7) return;
      commencer(g, ev);
    }
    ev.preventDefault();
    deplacer(g, ev);
  });
  document.addEventListener('pointerup', (ev) => finir(ev));
  document.addEventListener('pointercancel', () => finir(null));
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && glisse?.actif) finir(null); });
  // Le clic qui termine un glisser ne doit ni ouvrir la loupe ni retirer une carte.
  document.addEventListener('click', (ev) => {
    if (!ignorerClic) return;
    ignorerClic = false;
    ev.stopPropagation();
    ev.preventDefault();
  }, true);
  installerApercu();
  // Retour sur l'onglet : ce qui attend part tout de suite. Fermeture de la page : on enregistre ce qu'on peut.
  addEventListener('pagehide', () => {
    if (!editeurDeckOuvert() || ed.enregistrement === 'a-jour' || !ed.liste) return;
    navigator.sendBeacon?.(`/api/decks/${ed.id}`, new Blob([JSON.stringify(ed.liste)], { type: 'application/json' }));
  });
}

// ---------------------------------------------------------------- carte au survol

let apercuDe: HTMLElement | null = null;
let apercuInstalle = false;

/**
 * La carte au survol d'une ligne de liste, d'un Empereur ou d'une carte de quête : dans « Mes decks », l'éditeur et
 * la liste du choix du deck d'une partie (choix-deck.ts l'installe aussi).
 */
export function installerApercu(): void {
  if (apercuInstalle) return;
  apercuInstalle = true;
  document.addEventListener('mouseover', (ev) => {
    if (glisse?.actif) return;
    const el = (ev.target as HTMLElement).closest?.<HTMLElement>('.md [data-apercu], .md-editeur [data-apercu], .choix-deck-liste [data-apercu]');
    if (el) montrerApercu(el); else cacherApercu();
  });
  document.addEventListener('scroll', cacherApercu, true);
}

export function cacherApercu(): void {
  apercuDe = null;
  document.getElementById('md-apercu')?.remove();
}

/** La carte d'une ligne survolée, en grand à côté : à gauche de la liste du deck, sinon du côté où elle tient. */
function montrerApercu(el: HTMLElement): void {
  if (apercuDe === el && document.getElementById('md-apercu')) return;
  const m = MODELES.get(el.dataset.apercu ?? '');
  if (!m) { cacherApercu(); return; }
  apercuDe = el;
  let boite = document.getElementById('md-apercu');
  if (!boite) {
    boite = document.createElement('div');
    boite.id = 'md-apercu';
    boite.setAttribute('aria-hidden', 'true');
    document.body.appendChild(boite);
  }
  boite.innerHTML = carteHtml(ficheModele(m));
  const largeur = Math.min(300, innerWidth * .32), hauteur = largeur * 448 / 320;
  boite.style.width = `${largeur}px`;
  const panneau = el.closest<HTMLElement>('.md-deck, .md-detail, .choix-deck-liste');
  const r = (panneau ?? el).getBoundingClientRect(), re = el.getBoundingClientRect();
  const marge = 14;
  let x = r.left - largeur - marge;
  if (x < 8) x = Math.min(innerWidth - largeur - 8, r.right + marge);
  const y = Math.max(8, Math.min(innerHeight - hauteur - 8, re.top + re.height / 2 - hauteur / 2));
  boite.style.translate = `${Math.round(x)}px ${Math.round(y)}px`;
}

/** Ouvre « Mes decks » (menu principal). */
export function ouvrirMesDecks(): void {
  creation = false;
  allerA('mes-decks');
}
