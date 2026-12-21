// Collection et decks (demande de Julian du 14/12/2026 : « La Collection et l'éditeur de deck doivent être connectés et
// un seul et même endroit ») : un seul écran, à la manière des grands jeux de cartes en ligne.
//
// - À gauche, la collection : toutes les cartes, qu'on fait défiler (plus de pages), triées par coût puis par nom, avec
//   recherche, filtres (divinité, nature, rareté, coût, mots-clés) et tris ; les onglets « Empereurs » et « Quêtes ».
// - À droite, les decks du joueur (6 au plus) ; un clic sur un deck l'ouvre. Pendant qu'on construit un deck, la droite
//   montre sa liste, rangée par nature (Empereur, pions, sorts, bâtiments) puis par coût, avec le nombre de chaque.
// - Pendant la construction, un clic sur une carte de la collection l'ajoute au deck ; un clic sur une ligne de la liste
//   en retire un exemplaire ; on peut aussi glisser. Le clic droit montre la carte en grand, avec son histoire à côté
//   (loupe de main.ts). Hors construction, un clic montre la carte en grand.
// - Un deck a 40 cartes et un Empereur pour être jouable ; un deck incomplet s'enregistre, mais il est grisé dans le choix
//   du deck. On peut copier une liste (un deck de départ, un code de deck) sans en posséder les cartes : celles qui
//   manquent restent grisées. On n'ajoute depuis la collection que des cartes possédées, au nombre possédé.
// - Chaque changement est enregistré sur le compte un instant après (POST /api/decks/:id) ; rien n'est gardé dans le
//   navigateur. Pas de création de carte ni de poussière (réponse de Julian).
// - Quêtes (onglet « Quêtes ») : on les voit toutes, avec leurs cartes (possédées ou non, dans le deck ou non), leur
//   récompense et les decks qui les contiennent ; « Ajouter les cartes au deck » y met d'un coup celles qui manquent.

import { EMPEREURS, MODELES, NOMS_DECKS } from '../moteur/cartes.ts';
import { DECKS_DU_JEU, empereurParDefaut } from '../moteur/decks-depart.ts';
import { codeDeck, DECKS_MAX, diviniteDuDeck, etatDeck, lireCodeDeck, maxDansDeck, NOM_MAX, TAILLE_DECK, totalListe } from '../moteur/decks-joueur.ts';
import type { DeckJoueur, ListeDeck } from '../moteur/decks-joueur.ts';
import { QUETES } from '../moteur/quetes.ts';
import type { ModeleQuete } from '../moteur/quetes.ts';
import { DECKS } from '../moteur/types.ts';
import type { Categorie, Deck, Modele, MotCle } from '../moteur/types.ts';
import { ajusterTextes, carteHtml, COUT_FILTRE_MAX, echapper, ficheModele, infoMotCle } from './carte.ts';
import { grilleSeule } from './gabarit-carte.ts';
import { iconeMotCle, iconeRarete, MOTS_CLES, TEINTES } from './dessin.ts';
import type { Famille } from './dessin.ts';
import { familleEmpereur, jetonEmpereur } from './jetons.ts';
import { illustrationDe } from './illustrations.ts';
import { COULEUR_NEUTRE, COULEURS_VIVES, nomsDivinites, partsDivinites, styleAnneau } from './couleurs-deck.ts';
import { sessionPerdue } from './compte.ts';
import { allerA, cadre, retourCoin } from './ecrans.ts';
import { bilanCollection, collectionChargee, mesDecks, monDeck, oublierDeck, possedees, retenirDeck } from './ma-collection.ts';

// ---------------------------------------------------------------- outils

const COUT_MAX = COUT_FILTRE_MAX;
const FAMILLES = [...DECKS, 'universelles'] as const;
type FamilleFiltre = (typeof FAMILLES)[number];
const CATEGORIES: Categorie[] = ['Pion', 'Sort', 'Bâtiment'];
const RARETES = ['Commun', 'Rare', 'Épique'] as const;
/** Cartes rendues d'un coup dans la grille ; la suite vient quand on approche du bas en la faisant défiler. */
const LOT = 30;

type CleTri = 'cout' | 'nom' | 'attaque' | 'pv' | 'rarete' | 'divinite';
const TRIS: readonly { cle: CleTri; libelle: string }[] = [
  { cle: 'cout', libelle: 'Coût' }, { cle: 'nom', libelle: 'Nom' }, { cle: 'attaque', libelle: 'Attaque' },
  { cle: 'pv', libelle: 'PV' }, { cle: 'rarete', libelle: 'Rareté' }, { cle: 'divinite', libelle: 'Divinité' },
];

const pluriel = (n: number, mot: string, pl = `${mot}s`) => `${n} ${n > 1 ? pl : mot}`;
const normaliser = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const nomFamille = (f: string) => (f === 'universelles' ? 'Universelles' : NOMS_DECKS[f as Deck] ?? f);

/** Coût d'une carte, PO et faveurs additionnées (X compte pour 0) : il range les cartes, comme le cristal des jeux en ligne. */
export function coutTotal(m: Modele): number {
  return (m.coutDollars || 0) + Object.values(m.coutFaveurs).reduce<number>((s, n) => s + (typeof n === 'number' ? n : 0), 0);
}

/** Divinités d'une carte : son deck et, pour une hybride (ou une universelle payée en faveurs), celles dont elle coûte des faveurs. */
function famillesDe(m: Modele): FamilleFiltre[] {
  const divinites = DECKS.filter((d) => d === m.deck || m.coutFaveurs[d] !== undefined);
  return m.deck === 'universelles' ? ['universelles', ...divinites] : divinites;
}

const attaqueDe = (m: Modele) => (m.categorie === 'Pion' && typeof m.atk === 'number' ? m.atk : null);
const vieDe = (m: Modele) => (m.categorie !== 'Sort' && typeof m.pv === 'number' ? m.pv : null);

/** Cartes qu'on peut mettre dans un deck (ni Récompense, ni Empereur, ni jeton). */
const CARTES = [...MODELES.values()].filter((m) => !m.recompense && maxDansDeck(m.id) > 0);

const textesRecherche = new Map<string, string>();
/** Ce que la recherche parcourt : nom, effet, types, nature, rareté, divinités et mots-clés de la carte. */
function texteRecherche(m: Modele): string {
  let t = textesRecherche.get(m.id);
  if (t === undefined) {
    t = normaliser([m.nom, m.effet, m.types.join(' '), m.categorie, m.rarete, famillesDe(m).map(nomFamille).join(' '), m.motsCles.join(' ')].join(' '));
    textesRecherche.set(m.id, t);
  }
  return t;
}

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

/** Fenêtre « Nouveau deck » ouverte (choix d'un deck vide, d'une copie, d'un code). */
let creation = false;
let codeColle = '';
let messageCreation = '';
/** Message du panneau des decks (code copié, suppression refusée). */
let messageListe = '';

const ed = {
  /** Le deck en cours de construction (null : on regarde sa collection, les decks sont à droite). */
  id: null as number | null,
  liste: null as ListeDeck | null,
  /** Ce que montre la partie gauche : les cartes, les Empereurs ou les quêtes. */
  onglet: 'cartes' as 'cartes' | 'empereurs' | 'quetes',
  /** Tri des quêtes : toutes, celles dont on possède toutes les cartes, celles où il en manque, celles du deck. */
  filtreQuetes: 'toutes' as 'toutes' | 'possedees' | 'manquantes' | 'deck',
  recherche: '',
  familles: new Set<FamilleFiltre>(),
  categories: new Set<Categorie>(),
  raretes: new Set<string>(),
  couts: new Set<number>(),
  mots: new Set<MotCle>(),
  /** Rangée des mots-clés dépliée. */
  plus: false,
  /** Seulement les cartes possédées (sinon, celles qu'on n'a pas sont montrées éteintes). */
  miennes: true,
  tri: 'cout' as CleTri,
  croissant: true,
  /** Cartes rendues dans la grille, et sa position de défilement, gardées d'un rendu à l'autre. */
  visibles: LOT,
  defilement: 0,
  /** Enregistrement sur le compte : à jour, en attente, en cours, ou refusé. */
  enregistrement: 'a-jour' as 'a-jour' | 'attente' | 'envoi' | 'erreur',
  /** Dernier message du deck (carte refusée, code copié…). */
  message: '',
  curseur: null as number | null,
  champ: '' as '' | 'recherche' | 'nom',
  /** Ouvert depuis le choix du deck d'une partie (salon, « Jouer seul », « Trouver un adversaire ») : y revenir. */
  retour: null as RetourEditeur | null,
  /** Porte choisie dans la fenêtre « Nouveau deck ». */
  porteCreation: 'vide' as 'vide' | 'depart' | 'code',
  /** Empereur montré en grand dans l'onglet « Empereurs », quête montrée dans l'onglet « Quêtes ». */
  empVu: null as string | null,
  queVu: null as string | null,
};

/** Où revient l'éditeur ouvert par « Modifier » depuis le choix du deck d'une partie, et le nom de ce lieu. */
export interface RetourEditeur { libelle: string; aller: (idDeck: number) => void }
let minuterie: number | undefined;
let envoiEnCours: Promise<void> | null = null;

export const editeurDeckOuvert = (): boolean => ed.id !== null && ed.liste !== null;

/** La liste du deck en construction, ou null (carte en grand de la Collection : « dont 2 dans … »). */
export const deckEnConstruction = (): ListeDeck | null => (editeurDeckOuvert() ? ed.liste : null);

/** Ouvre ce deck : la droite de l'écran montre sa liste, et un clic sur une carte l'y ajoute. */
function editer(d: DeckJoueur): void {
  ed.id = d.id;
  ed.liste = { nom: d.nom, empereur: d.empereur, cartes: { ...d.cartes } };
  if (!d.empereur) ed.onglet = 'empereurs';
  else if (ed.onglet === 'empereurs') ed.onglet = 'cartes';
  ed.enregistrement = 'a-jour';
  ed.message = '';
  creation = false;
  reinitialiserGrille();
}

const reinitialiserGrille = () => { ed.visibles = LOT; ed.defilement = 0; };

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

/** Ferme le deck après avoir enregistré ce qui reste : la droite montre de nouveau les decks. */
async function terminer(): Promise<void> {
  await enregistrer();
  if (ed.enregistrement === 'erreur') { rerendreEcran(); return; }
  const retour = ed.retour, id = ed.id;
  ed.id = null;
  ed.liste = null;
  ed.message = '';
  ed.retour = null;
  if (ed.onglet === 'quetes' && ed.filtreQuetes === 'deck') ed.filtreQuetes = 'toutes';
  cacherApercu();
  // Ouvert depuis le choix du deck d'une partie : on y revient, avec ce deck.
  if (retour && id !== null) { retour.aller(id); return; }
  rerendreEcran();
}

/**
 * « Modifier » dans le choix du deck d'une partie : ouvre ce deck du joueur dans la Collection ; « Terminé » ramène au
 * lieu donné. L'appelant passe ensuite à l'écran de la Collection et le rend.
 */
export function modifierDepuisPartie(id: number, retour: RetourEditeur): boolean {
  const d = monDeck(id);
  if (!d) return false;
  editer(d);
  ed.retour = retour;
  return true;
}

/** Copie un deck du jeu (de départ ou de référence) dans « Mes decks » (pour le modifier) : le deck créé, ou une erreur (six decks déjà…). */
export async function copierDepart(idDepart: string): Promise<DeckJoueur> {
  const dep = DECKS_DU_JEU.find((x) => x.id === idDepart);
  if (!dep) throw new ErreurDeck('Deck inconnu.');
  if (mesDecks().length >= DECKS_MAX) throw new ErreurDeck(`Vous avez déjà ${DECKS_MAX} decks : supprimez-en un dans la Collection pour copier ce deck.`);
  const d = await appeler<DeckJoueur>('/api/decks', { nom: dep.nom, empereur: dep.empereur ?? empereurParDefaut(dep.divinite), cartes: Object.fromEntries(dep.cartes.map((c) => [c.id, c.n])) });
  retenirDeck(d);
  return d;
}

/** La liste d'un deck en lecture (choix du deck d'une partie) : son Empereur, son état, le nombre de chaque nature et ses cartes. */
export function listeEnLecture(l: ListeDeck, libre = false): string {
  return `${empereurDuDeck(l)}
    <div class="md-statut">${statutDeck(l, libre)}</div>
    ${comptesNatures(l)}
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
 * limites du deck (40 cartes). Comme une liste copiée, une carte qu'on ne possède pas entre grisée.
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

/** Sous la carte en grand (loupe de main.ts), pendant la construction d'un deck : ajouter ou retirer cette carte, ou choisir cet Empereur. */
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

// ---------------------------------------------------------------- liste d'un deck

/** Quêtes dont toutes les cartes sont dans ce deck. */
const quetesDuDeck = (l: Pick<ListeDeck, 'cartes'>): ModeleQuete[] => [...QUETES.values()].filter((q) => q.cartes.every((c) => (l.cartes[c.modele] ?? 0) > 0));

/** Le jeton de l'Empereur d'un deck (écu à l'illustration de sa carte), et son nom et ses statistiques. */
function empereurDuDeck(l: Pick<ListeDeck, 'empereur'>, action?: string): string {
  const m = l.empereur ? MODELES.get(l.empereur) : undefined;
  const contenu = m
    ? `<span class="md-empereur-jeton">${jetonEmpereur({ cote: 'bas', famille: familleEmpereur(m.deck), atk: m.atk, pv: m.pv, illustration: illustrationDe(m.id) })}</span>
      <span class="md-empereur-texte"><span class="md-empereur-nom">${echapper(m.nom)}</span><span class="md-empereur-stats meta">Empereur · ${m.atk} ATK · ${m.pv} PV</span></span>`
    : `<span class="md-empereur-jeton vide" aria-hidden="true">?</span><span class="md-empereur-texte"><span class="md-empereur-nom">Choisir un Empereur</span><span class="md-empereur-stats meta">Le deck n'est pas jouable sans Empereur.</span></span>`;
  return action
    ? `<button type="button" class="md-empereur${m ? '' : ' vide'}" data-action="${action}" data-onglet="empereurs"${m ? ` data-apercu="${m.id}"` : ''} title="Choisir l'Empereur du deck">${contenu}</button>`
    : `<div class="md-empereur${m ? '' : ' vide'}"${m ? ` data-apercu="${m.id}"` : ''}>${contenu}</div>`;
}

/** Les natures de la liste d'un deck, dans l'ordre demandé par Julian (l'Empereur est à part, au-dessus). */
const NATURES: readonly { categorie: Categorie; titre: string; un: string }[] = [
  { categorie: 'Pion', titre: 'Pions', un: 'Pion' },
  { categorie: 'Sort', titre: 'Sorts', un: 'Sort' },
  { categorie: 'Bâtiment', titre: 'Bâtiments', un: 'Bâtiment' },
];

/** Nombre de cartes de chaque nature d'un deck. */
function parNature(l: Pick<ListeDeck, 'cartes'>): Record<string, number> {
  const n: Record<string, number> = { Pion: 0, Sort: 0, 'Bâtiment': 0 };
  for (const [id, k] of Object.entries(l.cartes)) {
    const m = MODELES.get(id);
    if (m) n[m.categorie] = (n[m.categorie] ?? 0) + k;
  }
  return n;
}

/** Le nombre de chaque nature, en gros chiffres : Empereur, pions, sorts, bâtiments. */
function comptesNatures(l: ListeDeck): string {
  const n = parNature(l);
  const case_ = (nombre: number, libelle: string, classe: string, info: string) => `<span class="md-nature ${classe}${nombre ? '' : ' zero'}" data-info="${echapper(info)}"><b>${nombre}</b><small>${libelle}</small></span>`;
  return `<div class="md-natures" aria-label="Nombre de cartes de chaque nature">
    ${case_(l.empereur ? 1 : 0, 'Empereur', 'empereur', l.empereur ? 'L\'Empereur du deck : il ne compte pas dans les 40 cartes.' : 'Ce deck n\'a pas encore d\'Empereur.')}
    ${NATURES.map((x) => case_(n[x.categorie] ?? 0, (n[x.categorie] ?? 0) > 1 ? x.titre : x.un, `categorie-${x.categorie === 'Bâtiment' ? 'batiment' : x.categorie.toLowerCase()}`, `${pluriel(n[x.categorie] ?? 0, x.un.toLowerCase())} dans le deck.`)).join('')}
  </div>`;
}

/** Les lignes d'une liste de deck, rangées par nature (pions, sorts, bâtiments), puis par coût et par nom. */
function lignesDe(l: ListeDeck, interactives: boolean): string {
  const e = etatDeck(l, collectionChargee()?.cartes ?? null);
  const manque = new Map(e.manquantes.map((x) => [x.id, x.manque]));
  const entrees = Object.entries(l.cartes).filter(([id]) => MODELES.has(id));
  return NATURES.map(({ categorie, titre }) => {
    const du = entrees.filter(([id]) => MODELES.get(id)!.categorie === categorie).sort(([a], [b]) => {
      const ma = MODELES.get(a)!, mb = MODELES.get(b)!;
      return coutTotal(ma) - coutTotal(mb) || ma.nom.localeCompare(mb.nom, 'fr');
    });
    if (!du.length) return '';
    const total = du.reduce((s, [, n]) => s + n, 0);
    return `<li class="md-liste-titre" aria-hidden="true"><span>${titre}</span><b>${total}</b></li>${du.map(([id, n]) => ligneDeck(id, n, manque.get(id) ?? 0, interactives)).join('')}`;
  }).join('');
}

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
  for (const [id, n] of Object.entries(l.cartes)) {
    const m = MODELES.get(id);
    if (m) colonnes[Math.min(COUT_MAX, coutTotal(m))]! += n;
  }
  const haut = Math.max(1, ...colonnes);
  return `<div class="md-courbe" aria-label="Courbe de coût">${colonnes.map((n, c) => `<span class="md-barre" style="--h:${(n / haut).toFixed(3)}" data-info="${pluriel(n, 'carte')} de coût ${c}${c === COUT_MAX ? ' ou plus' : ''}"><b>${n || ''}</b><i></i><em>${c === COUT_MAX ? `${c}+` : c}</em></span>`).join('')}</div>`;
}

function libelleEnregistrement(): string {
  switch (ed.enregistrement) {
    case 'a-jour': return 'Enregistré sur votre compte';
    case 'attente': case 'envoi': return 'Enregistrement…';
    case 'erreur': return 'Non enregistré';
  }
}

/** libre : sans regarder la collection (le deck de l'Ordinateur). */
function statutDeck(l: ListeDeck, libre = false): string {
  const e = etatDeck(l, libre ? null : collectionChargee()?.cartes ?? null);
  return `<span class="md-total${e.total === TAILLE_DECK ? ' plein' : ''}">${e.total}/${TAILLE_DECK}</span>
    <span class="md-jouable${e.jouable ? ' oui' : ''}">${e.jouable ? 'Jouable' : `Grisé : ${echapper(e.raison ?? '')}`}</span>`;
}

// ---------------------------------------------------------------- à droite : les decks en jetons, ou le deck ouvert

/** Petit crayon : renommer un deck. */
const CRAYON = '<svg class="md-crayon" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 16l.8-3.6L13.6 3.6l2.8 2.8-8.8 8.8L4 16zM12 5.2l2.8 2.8"/></svg>';

/** Adresse absolue de l'illustration d'une carte, ou '' : elle passe dans une variable CSS lue par menu.css (servi ailleurs). */
const illustrationAbsolue = (id: string | null | undefined): string => {
  const src = illustrationDe(id);
  return src ? new URL(src, document.baseURI).href : '';
};

/**
 * À droite (maquette d'Eliot du 19/12/2026) : les decks du joueur en jetons ronds, à l'illustration de leur Empereur,
 * cerclés de la couleur de leur divinité, avec leur nombre de cartes ; un deck incomplet est éteint, le deck ouvert est
 * cerclé d'or. Pendant la construction, la colonne se ferme et la fiche du deck prend sa place (menu.css).
 */
function railDecks(): string {
  const decks = mesDecks();
  const plein = decks.length >= DECKS_MAX;
  const ouvert = editeurDeckOuvert() ? ed.id : null;
  return `<aside class="md-rail" aria-label="Mes decks">
    <p class="md-rail-titre">Mes decks<b>${decks.length} / ${DECKS_MAX}</b></p>
    ${decks.map((d) => {
      // Le deck ouvert montre sa liste en cours (nom et cartes tapés depuis l'ouverture).
      const l = ouvert === d.id && ed.liste ? ed.liste : d;
      const e = etatDeck(l, collectionChargee()?.cartes ?? null);
      const image = illustrationDe(l.empereur);
      const empereur = MODELES.get(l.empereur ?? '')?.nom ?? 'sans Empereur';
      const couleurs = nomsDivinites(partsDivinites(l));
      return `<div class="md-rail-item${ouvert === d.id ? ' choisi' : ''}"><button type="button" class="md-rail-deck${e.jouable ? '' : ' incomplet'}${ouvert === d.id ? ' choisi' : ''}" style="${styleAnneau(l)}" data-action="deck-ouvrir" data-id="${d.id}" aria-label="${echapper(l.nom)}" data-info="${echapper(`${l.nom} · ${couleurs} · ${empereur} · ${e.jouable ? 'Jouable' : `Grisé : ${e.raison ?? ''}`}`)}"><span class="md-rail-jeton"${image ? ` style="background-image:url(${image})"` : ''}></span><small>${e.total}/${TAILLE_DECK}</small></button><span class="md-rail-nom"><b>${echapper(l.nom)}</b><button type="button" class="md-rail-renommer" data-action="deck-renommer" data-id="${d.id}" aria-label="Renommer « ${echapper(l.nom)} »" data-info="Renommer ce deck">${CRAYON}</button></span></div>`;
    }).join('')}
    ${plein ? '' : '<button type="button" class="md-rail-deck nouveau" data-action="deck-creation" aria-label="Nouveau deck" data-info="Nouveau deck"><span class="md-rail-jeton">+</span></button>'}
    <p class="meta md-rail-aide">${plein ? `Vous avez ${DECKS_MAX} decks : supprimez-en un pour en créer un autre. ` : ''}Un clic sur un deck pour le construire.</p>
    ${messageListe ? `<p class="md-message" role="status">${echapper(messageListe)}</p>` : ''}
  </aside>`;
}

/**
 * La fiche du deck en construction : une ligne en tête (nom, 40/40, l'Empereur à droite, qui ouvre l'onglet
 * « Empereurs »), les lignes fines des cartes, l'illustration fondue à droite de chacune, puis en bas la courbe de coût,
 * « Copier le code », « Supprimer » et « Terminé ».
 */
function panneauDeck(): string {
  const l = ed.liste!;
  const quetes = quetesDuDeck(l);
  const m = l.empereur ? MODELES.get(l.empereur) : undefined;
  const lignes = lignesDe(l, true).replace(/data-id="([^"]+)" data-apercu/g, (_x, id: string) => {
    const ill = illustrationAbsolue(id);
    return `${ill ? `style="--ill:url(${ill})" ` : ''}data-id="${id}" data-apercu`;
  });
  return `<aside class="plaque ecran-panneau md-deck zdk deck-${diviniteDuDeck(l)}" style="${styleAnneau(l)}" data-zone="deck" aria-label="Le deck">
    <header class="zdk-ban${m ? '' : ' vide'}" style="--ill:url(${illustrationAbsolue(m?.id)})">
      <label class="md-nom-cadre" data-info="Cliquez pour renommer le deck"><input class="md-nom" type="text" maxlength="${NOM_MAX}" value="${echapper(l.nom)}" data-champ="deck-nom" aria-label="Nom du deck" spellcheck="false">${CRAYON}</label><span class="md-statut">${statutDeck(l)}</span>
      <button type="button" class="zdk-emp" data-action="deck-onglet" data-onglet="empereurs"${m ? ` data-apercu="${m.id}"` : ''} title="Choisir l'Empereur du deck"><em>${m ? echapper(m.nom) : 'Empereur à choisir'}</em></button>
    </header>
    <ul class="md-liste">${lignes || '<li class="md-liste-vide meta">Cliquez une carte de la collection pour l\'ajouter au deck, ou glissez-la ici.</li>'}</ul>
    ${quetes.length ? `<p class="md-quetes-deck meta">Quête${quetes.length > 1 ? 's' : ''} : ${quetes.map((q) => echapper(q.nom)).join(', ')}</p>` : ''}
    <p class="md-message" role="status" aria-live="polite">${echapper(ed.message)}</p>
    <footer class="zdk-bas">${courbe(l)}<button type="button" class="zdk-ico" data-action="deck-copier-code" title="Copier le code du deck" aria-label="Copier le code du deck"><svg viewBox="0 0 20 20"><rect x="6.5" y="6.5" width="9" height="10" /><path d="M4 13.5V3.5h8.5"/></svg></button><button type="button" class="zdk-ico" data-action="deck-supprimer" title="Supprimer le deck" aria-label="Supprimer le deck"><svg viewBox="0 0 20 20"><path d="M3.5 5.5h13M8 5.5V3.5h4v2M5.5 5.5l1 11h7l1-11M8.5 8.5v5.5M11.5 8.5v5.5"/></svg></button><button type="button" class="md-emp-bouton zdk-fin" data-action="deck-terminer"><i></i><span>Terminé</span></button></footer>
  </aside>`;
}

/** L'Empereur montré sur un deck du jeu (le sien, sinon celui de sa divinité). */
const empereurDepart = (d: (typeof DECKS_DU_JEU)[number]) => d.empereur ?? empereurParDefaut(d.divinite);

/**
 * « Nouveau deck » : trois portes illustrées (I Partir de rien, II Copier un deck du jeu, de départ ou de référence, III Coller un code), la porte
 * choisie cerclée d'or ; le bas de la fenêtre suit la porte.
 */
function fenetreCreation(): string {
  if (!creation) return '';
  const choix = ed.porteCreation;
  const porte = (cle: typeof choix, numero: string, illustration: string, titre: string, texte: string, plus = '') =>
    `<button type="button" class="znv-po${choix === cle ? ' on' : ''}" data-action="znv-choix" data-valeur="${cle}"><span class="znv-fd" style="background-image:url(${illustrationAbsolue(illustration)})"></span><span class="znv-num">${numero}</span><span class="znv-ti">${titre}</span><span class="znv-tx">${texte}</span>${plus}</button>`;
  const bas = choix === 'vide'
    ? '<div class="znv-bas"><button type="button" class="zdk-lien" data-action="deck-creation-fermer">Annuler</button><button type="button" class="md-emp-bouton" data-action="deck-creer-vide"><i></i><span>Créer le deck vide</span></button></div>'
    : choix === 'depart'
      ? `<div class="znv-departs">${DECKS_DU_JEU.map((d, i) => `${i === 0 ? '<span class="znv-groupe">Decks de départ</span>' : d.depart || DECKS_DU_JEU[i - 1]!.depart === false ? '' : '<span class="znv-groupe" title="Des decks pour mesurer l\'équilibrage, que l\'ordinateur joue aussi.">Decks de référence</span>'}<button type="button" class="znv-dep" data-action="deck-creer-depart" data-deck="${d.id}"><span class="znv-j" style="background-image:url(${illustrationAbsolue(empereurDepart(d))})"></span><span><b>${echapper(d.nom)}</b><small>${echapper(d.archetype ?? NOMS_DECKS[d.divinite])}</small></span></button>`).join('')}</div><div class="znv-bas"><span class="znv-aide">Un clic sur un deck le copie. Les cartes qui vous manquent restent grisées.</span><button type="button" class="zdk-lien" data-action="deck-creation-fermer">Annuler</button></div>`
      : `<form class="md-code znv-code" data-action="deck-creer-code" novalidate><textarea class="md-code-champ" name="code" rows="2" placeholder="ERASER1…" spellcheck="false" aria-label="Code de deck" data-champ="deck-code">${echapper(codeColle)}</textarea><div class="znv-bas"><p class="compte-message erreur" role="status">${echapper(messageCreation)}</p><button type="button" class="zdk-lien" data-action="deck-creation-fermer">Annuler</button><button type="submit" class="md-emp-bouton"><i></i><span>Créer depuis ce code</span></button></div></form>`;
  const pile = `<span class="znv-pile">${DECKS_DU_JEU.slice(0, 6).map((d) => `<i style="background-image:url(${illustrationAbsolue(empereurDepart(d))})"></i>`).join('')}</span>`;
  return `<div class="md-fenetre-fond" data-action="deck-creation-fermer"><section class="md-fenetre znv" role="dialog" aria-label="Nouveau deck">
    <h2>Nouveau deck</h2><p class="znv-sous">Votre ${mesDecks().length + 1}e deck sur ${DECKS_MAX}. Il est enregistré sur votre compte dès sa création.</p>
    <div class="znv-portes">${porte('vide', 'I', 'empereur-l-inconnue', 'Partir de rien', 'Un deck vide, avec votre premier Empereur. Vous le changez dans l\'onglet Empereurs, puis vous ajoutez vos cartes une à une.')}${porte('depart', 'II', 'empereur-hastur-la-perpetuation-l-extinction', 'Copier un deck du jeu', `Un des ${DECKS_DU_JEU.length} decks de départ ou de référence, à modifier ensuite à votre goût.`, pile)}${porte('code', 'III', 'empereur-renanda-reine-des-profondeurs', 'Coller un code', 'La liste d\'un autre joueur. Les cartes que vous n\'avez pas restent grisées.')}</div>
    ${bas}
  </section></div>`;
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

// ---------------------------------------------------------------- la collection, à gauche

function comparer(a: Modele, b: Modele): number {
  const sens = ed.croissant ? 1 : -1;
  const parNom = a.nom.localeCompare(b.nom, 'fr');
  let ecart = 0;
  switch (ed.tri) {
    case 'nom': return parNom * sens;
    case 'cout': ecart = coutTotal(a) - coutTotal(b); break;
    case 'attaque': case 'pv': {
      // Les cartes sans cette statistique (sorts, valeurs « X ») vont à la fin, dans les deux sens du tri.
      const va = ed.tri === 'attaque' ? attaqueDe(a) : vieDe(a), vb = ed.tri === 'attaque' ? attaqueDe(b) : vieDe(b);
      if (va === null || vb === null) return va === vb ? parNom : va === null ? 1 : -1;
      ecart = va - vb;
      break;
    }
    case 'rarete': ecart = RARETES.indexOf(a.rarete as typeof RARETES[number]) - RARETES.indexOf(b.rarete as typeof RARETES[number]); break;
    case 'divinite': ecart = FAMILLES.indexOf(a.deck as FamilleFiltre) - FAMILLES.indexOf(b.deck as FamilleFiltre); break;
  }
  return ecart * sens || parNom;
}

/** Les cartes qui passent la recherche et les filtres, triées (par coût puis par nom, au départ). */
function cartesFiltrees(): Modele[] {
  const mots = normaliser(ed.recherche).split(/\s+/).filter(Boolean);
  return CARTES.filter((m) => {
    if (ed.miennes && possedees(m.id) === 0 && !dansDeck(m.id)) return false;
    // Plusieurs divinités choisies : seulement les cartes qui les ont toutes (demande de Julian du 16/12/2026).
    if (ed.familles.size && ![...ed.familles].every((f) => famillesDe(m).includes(f))) return false;
    if (ed.categories.size && !ed.categories.has(m.categorie)) return false;
    if (ed.raretes.size && !ed.raretes.has(m.rarete)) return false;
    if (ed.couts.size && !ed.couts.has(Math.min(COUT_MAX, coutTotal(m)))) return false;
    if (ed.mots.size && ![...ed.mots].every((k) => m.motsCles.includes(k))) return false;
    const texte = texteRecherche(m);
    return mots.every((mot) => texte.includes(mot));
  }).sort(comparer);
}

/** Les Empereurs montrés dans l'onglet « Empereurs ». */
const empereursFiltres = (): Modele[] => EMPEREURS
  .filter((m) => !ed.miennes || possedees(m.id) > 0 || ed.liste?.empereur === m.id)
  .filter((m) => !ed.recherche.trim() || normaliser(`${m.nom} ${m.types.join(' ')} ${m.motsCles.join(' ')} ${m.effet}`).includes(normaliser(ed.recherche.trim())))
  .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));

/** Une carte de la collection, avec sa pastille : ce qu'on en possède (et, pendant la construction, ce qu'il en reste). */
function carteCollection(m: Modele): string {
  const construit = editeurDeckOuvert();
  if (m.empereur) {
    const possede = possedees(m.id) > 0, actuel = ed.liste?.empereur === m.id;
    return carteHtml(ficheModele(m), {
      action: 'lire-carte', largeur: '100%', donnees: { uid: `md-${m.id}`, modele: m.id, possede: actuel ? 'Empereur du deck' : possede ? 'Possédé' : 'Non possédé' },
      classes: ['md-carte', 'biblio-carte', 'md-carte-empereur', ...(possede ? [] : ['absente']), ...(actuel ? ['choisie'] : [])],
      titre: !possede ? 'Vous ne possédez pas cet Empereur. Clic droit : le voir en grand.'
        : construit ? 'Cliquez pour en faire l\'Empereur du deck ; clic droit : le voir en grand.' : 'Cliquez pour le voir en grand.',
    });
  }
  const possede = possedees(m.id);
  const n = dansDeck(m.id);
  const reste = Math.max(0, possede - n);
  // Versions obtenues (étape 6) : notées à la suite du nombre ; la tuile montre la plus belle (full art foil, full art, foil).
  const p = collectionChargee()?.cartes[m.id];
  const version = p?.fullArtFoil ? 'full_art_foil' : p?.fullArt ? 'full_art' : p?.foil ? 'foil' : undefined;
  const versions = p ? [p.foil && 'foil', p.fullArt && 'full art', p.fullArtFoil && 'full art foil'].filter(Boolean).join(', ') : '';
  const pastille = !possede ? 'Non possédée' : construit ? (reste ? `× ${reste}${n ? ` · ${n} dans le deck` : ''}` : 'Toutes dans le deck') : `× ${possede}${versions ? ` · ${versions}` : ''}`;
  return carteHtml(ficheModele(m), {
    action: 'lire-carte', largeur: '100%', donnees: { uid: `md-${m.id}`, modele: m.id, possede: pastille }, version,
    classes: ['md-carte', 'biblio-carte', ...(possede ? [] : ['absente']), ...(construit && possede && !reste ? ['epuisee'] : []), ...(construit && n ? ['dans-deck'] : [])],
    titre: !possede ? 'Vous ne possédez pas cette carte. Clic droit : la voir en grand.'
      : construit ? 'Cliquez pour l\'ajouter au deck ; clic droit : la voir en grand.' : 'Cliquez pour la voir en grand.',
  });
}

function ongletsCollection(): string {
  const onglet = (cle: typeof ed.onglet, libelle: string, detail = '') => `<button type="button" class="md-onglet" data-action="deck-onglet" data-onglet="${cle}" aria-pressed="${ed.onglet === cle}">${libelle}${detail ? ` <small>${detail}</small>` : ''}</button>`;
  return `<nav class="md-onglets" aria-label="Ce que montre la collection">
    ${onglet('cartes', 'Cartes', String(CARTES.filter((m) => possedees(m.id) > 0).length))}${onglet('empereurs', 'Empereurs', String(EMPEREURS.filter((m) => possedees(m.id) > 0).length))}${onglet('quetes', 'Quêtes', String(QUETES.size))}
  </nav>`;
}

const rechercheCollection = (aide: string) => `<label class="biblio-recherche md-recherche">
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15 15 l6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>
      <input type="search" class="biblio-champ" data-champ="deck-recherche" placeholder="${aide}" aria-label="Rechercher" autocomplete="off" spellcheck="false" value="${echapper(ed.recherche)}">
    </label>`;
const caseMiennes = (libelle: string) => `<label class="md-toutes"><input type="checkbox" data-champ="deck-miennes"${ed.miennes ? ' checked' : ''}> ${libelle}</label>`;

function filtresCollection(): string {
  if (ed.onglet === 'empereurs') return `<div class="md-filtres">${rechercheCollection('Rechercher un Empereur…')}${caseMiennes('Seulement mes Empereurs')}</div>`;
  if (ed.onglet === 'quetes') {
    const tri = (cle: typeof ed.filtreQuetes, libelle: string) => `<button type="button" class="puce" data-action="deck-filtre-quetes" data-valeur="${cle}" aria-pressed="${ed.filtreQuetes === cle}">${libelle}</button>`;
    return `<div class="md-filtres">${rechercheCollection('Rechercher une quête, une carte…')}
      <span class="md-groupe" role="group" aria-label="Trier les quêtes">${tri('toutes', 'Toutes')}${tri('possedees', 'J\'ai toutes les cartes')}${tri('manquantes', 'Cartes manquantes')}${editeurDeckOuvert() ? tri('deck', 'Dans ce deck') : ''}</span></div>`;
  }
  const bouton = (groupe: string, valeur: string, presse: boolean, classe: string, contenu: string, attributs = '') =>
    `<button type="button" class="${classe}" data-action="deck-filtre" data-groupe="${groupe}" data-valeur="${echapper(valeur)}" aria-pressed="${presse}"${attributs}>${contenu}</button>`;
  // De simples ronds de couleur, sans icône ni lettre (demande d'Eliot du 19/12/2026) : le nom vient au survol.
  const familles = FAMILLES.map((f) => bouton('famille', f, ed.familles.has(f), 'biblio-sceau', '',
    ` style="--teinte:${TEINTES[f].base}" aria-label="${nomFamille(f)}" data-info="${nomFamille(f)} (plusieurs divinités : les cartes qui les ont toutes)"`)).join('');
  const categories = CATEGORIES.map((c) => bouton('categorie', c, ed.categories.has(c), 'puce', c)).join('');
  const raretes = RARETES.map((r) => bouton('rarete', r, ed.raretes.has(r), 'puce biblio-rarete', iconeRarete(r), ` aria-label="${r}" data-info="${r}"`)).join('');
  const couts = Array.from({ length: COUT_MAX + 1 }, (_, n) => bouton('cout', String(n), ed.couts.has(n), 'puce md-cout-filtre', n === COUT_MAX ? `${n}+` : String(n), ` aria-label="Coût ${n}${n === COUT_MAX ? ' ou plus' : ''}"`)).join('');
  const mots = MOTS_CLES.map((k) => bouton('mot', k, ed.mots.has(k), 'biblio-mot-cle', iconeMotCle(k, 'ebene'), ` aria-label="${k}" data-info="${echapper(infoMotCle(k))}"`)).join('');
  const actifs = ed.familles.size + ed.categories.size + ed.raretes.size + ed.couts.size + ed.mots.size;
  return `<div class="md-filtres">
    ${rechercheCollection('Rechercher une carte…')}
    <span class="md-groupe">${familles}</span>
    <span class="md-groupe">${categories}</span>
    <span class="md-groupe md-raretes">${raretes}</span>
    <span class="md-groupe md-couts" role="group" aria-label="Coût">${couts}</span>
    <button type="button" class="puce" data-action="deck-plus" aria-pressed="${ed.plus}">Mots-clés${ed.mots.size ? ` (${ed.mots.size})` : ''}</button>
    ${actifs ? '<button type="button" class="biblio-reinitialiser" data-action="deck-reinitialiser">Réinitialiser les filtres</button>' : ''}
  </div>
  ${ed.plus ? `<div class="md-mots-cles" role="group" aria-label="Mots-clés : les cartes montrées les ont tous">${mots}</div>` : ''}`;
}

function trisCollection(n: number): string {
  if (ed.onglet === 'quetes') return '';
  const tris = ed.onglet === 'cartes' ? TRIS.map(({ cle, libelle }) => {
    const actif = cle === ed.tri;
    return `<button type="button" class="puce" data-action="deck-tri" data-tri="${cle}" aria-pressed="${actif}"${actif ? ` aria-label="${libelle}, ordre ${ed.croissant ? 'croissant' : 'décroissant'} : cliquer pour l'inverser"` : ''}>${libelle}${actif ? `<svg class="biblio-fleche${ed.croissant ? '' : ' bas'}" viewBox="0 0 10 10" aria-hidden="true" focusable="false"><path d="M5 1 L9.5 9 H.5Z" fill="currentColor"/></svg>` : ''}</button>`;
  }).join('') : '';
  const total = ed.onglet === 'cartes' ? CARTES.length : EMPEREURS.length;
  return `<div class="md-tri">${tris ? `<span class="sur-titre">Tri</span><span class="biblio-tris" role="group" aria-label="Trier par">${tris}</span>` : ''}
    ${ed.onglet === 'cartes' ? caseMiennes('Mes cartes') : ''}
    <span class="biblio-compte" role="status">${pluriel(n, ed.onglet === 'cartes' ? 'carte' : 'Empereur')} sur ${total}</span></div>`;
}

const listeCourante = (): Modele[] => (ed.onglet === 'empereurs' ? empereursFiltres() : cartesFiltrees());
const libelleSuite = (reste: number) => `Afficher la suite · ${pluriel(reste, 'carte')}`;

function grilleCollection(liste: Modele[]): string {
  if (ed.onglet === 'quetes') return ongletQuetes();
  if (ed.onglet === 'empereurs') return ongletEmpereurs(liste);
  const vide = ed.miennes ? 'Aucune carte de votre collection ne correspond à cette recherche et à ces filtres.' : 'Aucune carte ne correspond à cette recherche et à ces filtres.';
  const visibles = Math.min(ed.visibles, liste.length);
  return `<div class="md-grille biblio-grille" data-zone="collection" tabindex="-1">${liste.slice(0, visibles).map(carteCollection).join('') || `<p class="biblio-vide">${vide}</p>`}${visibles < liste.length ? `<button type="button" class="bouton biblio-suite" data-action="deck-suite">${libelleSuite(liste.length - visibles)}</button>` : ''}</div>`;
}

/** Petit voile d'une liste d'adresses : un jeton rond à l'illustration d'une carte. */
const fondImage = (id: string | null | undefined) => {
  const ill = illustrationAbsolue(id);
  return ill ? ` style="background-image:url(${ill})"` : '';
};

/**
 * Onglet « Empereurs » (maquette d'Eliot du 19/12/2026) : un Empereur à la fois, en grand, coupé par la couture d'or
 * comme le menu (couleur à gauche avec le texte, reflet à droite) ; les jetons de tous les Empereurs à droite pour
 * passer de l'un à l'autre, ceux qu'on n'a pas éteints.
 */
function ongletEmpereurs(liste: Modele[]): string {
  if (!liste.length) return '<div class="md-grille biblio-grille" data-zone="collection"><p class="biblio-vide">Aucun Empereur ne correspond.</p></div>';
  const construit = editeurDeckOuvert();
  const id = liste.some((m) => m.id === ed.empVu) ? ed.empVu!
    : construit && liste.some((m) => m.id === ed.liste!.empereur) ? ed.liste!.empereur!
      : (liste.find((m) => possedees(m.id) > 0) ?? liste[0]!).id;
  const e = MODELES.get(id)!;
  const possede = possedees(id) > 0;
  const [nom, ...titre] = e.nom.split(' - ');
  // Couleurs vives (demande de Julian du 21/12/2026 : « on ne distingue pas assez de quelles couleurs sont les Empereurs »).
  const couleurDe = (m: Modele) => (m.deck === 'universelles' ? COULEUR_NEUTRE : COULEURS_VIVES[m.deck as Deck] ?? COULEUR_NEUTRE);
  const couleur = couleurDe(e);
  const ill = illustrationAbsolue(id);
  const divinite = e.deck === 'universelles' ? 'Universel' : NOMS_DECKS[e.deck as Deck] ?? '';
  const decks = mesDecks()
    .filter((d) => (construit && d.id === ed.id ? ed.liste!.empereur : d.empereur) === id)
    .map((d) => echapper(construit && d.id === ed.id ? ed.liste!.nom : d.nom));
  const capacites = (e.effet || '').split('\n').filter(Boolean).map((x) => {
    const r = /^(Passif|Actif)\s*:\s*(.*)$/.exec(x);
    return r ? `<p><strong>${r[1]}</strong>${echapper(r[2]!)}</p>` : `<p>${echapper(x)}</p>`;
  }).join('');
  const famille = (Object.keys(e.coutFaveurs)[0] ?? e.deck) as Famille;
  const actuel = construit && ed.liste!.empereur === id;
  const bouton = construit
    ? actuel ? `<span class="md-emp-bouton fait"><span>Empereur de « ${echapper(ed.liste!.nom)} »</span></span>`
      : possede ? `<button type="button" class="md-emp-bouton" data-action="deck-empereur" data-id="${id}"><i></i><span>Choisir cet Empereur</span></button>`
        : '<span class="md-emp-bouton fait"><span>Non possédé</span></span>'
    : possede ? `<button type="button" class="md-emp-bouton" data-action="emp-nouveau" data-id="${id}"><i></i><span>Nouveau deck avec cet Empereur</span></button>`
      : '<span class="md-emp-bouton fait"><span>Non possédé</span></span>';
  // Les jetons rangés par divinité, sous le nom de chacune, à sa couleur.
  const groupes = [...DECKS, 'universelles' as const].map((g) => [g, liste.filter((x) => x.deck === g)] as const).filter(([, l]) => l.length);
  const jetons = groupes.map(([g, l]) => `<p class="md-emp-groupe" style="--c:${g === 'universelles' ? COULEUR_NEUTRE : COULEURS_VIVES[g]}"><i></i>${g === 'universelles' ? 'Sans divinité' : NOMS_DECKS[g]}</p>${l.map((x) => `<button type="button" class="md-emp-item${possedees(x.id) > 0 ? '' : ' absent'}${x.id === id ? ' vu' : ''}" data-action="emp-voir" data-id="${x.id}" style="--c:${couleurDe(x)}"><span class="md-emp-jeton"${fondImage(x.id)}></span><span>${echapper(x.nom.split(' - ')[0]!)}</span></button>`).join('')}`).join('');
  return `<div class="md-grille md-emp" data-zone="collection">
    <section class="md-emp-scene${possede ? '' : ' absent'}" style="--c:${couleur}${ill ? `;--ill:url(${ill})` : ''}">
      <div class="md-emp-im"></div><div class="md-emp-reflet"></div><div class="md-emp-voile"></div><i class="md-emp-couture"></i>
      <div class="md-emp-fiche">
        <p class="md-emp-sur"><span class="md-emp-sphere"></span><b class="md-emp-div">${echapper(divinite)}</b>${echapper(e.types.join(', '))}</p>
        <h2>${echapper(nom!)}</h2>${titre.length ? `<p class="md-emp-titre">${echapper(titre.join(' - '))}</p>` : ''}
        <div class="md-emp-chiffres"><span><small>ATK</small><b>${e.atk}</b></span><span class="pv"><small>PV</small><b>${e.pv}</b></span><span class="dp zg"><small>Déplacement</small>${grilleSeule(e.deplacement, 'dep', famille)}</span><span class="dp zg"><small>Portée</small>${grilleSeule(e.portee, 'por', famille)}</span></div>
        <div class="md-emp-capa">${capacites || '<p>Aucun effet.</p>'}</div>
        <p class="md-emp-dans">Dans vos decks : <b>${decks.length ? decks.join(', ') : 'aucun'}</b></p>
      </div>
      <div class="md-emp-actions">${bouton}<button type="button" class="md-emp-lien" data-action="lire-carte" data-modele="${id}">Voir la carte ›</button></div>
    </section>
    <aside class="md-emp-liste"><p class="md-emp-k">${pluriel(liste.length, 'Empereur')}</p><div class="md-emp-jetons">${jetons}</div></aside>
  </div>`;
}

/**
 * Onglet « Quêtes » : les quêtes en liste à gauche (jeton de la récompense, un tiret par carte, cartes possédées), la
 * quête choisie en fiche à droite : sa carte Récompense, ce qu'il faut faire, ses cartes avec leur état, les decks qui la
 * contiennent, les cartes qui manquent, et « Ajouter N cartes » pendant la construction.
 */
function ongletQuetes(): string {
  const recherche = normaliser(ed.recherche.trim());
  const construit = editeurDeckOuvert();
  const quetes = [...QUETES.values()].filter((q) => {
    const toutesPossedees = q.cartes.every((c) => possedees(c.modele) > 0);
    if (ed.filtreQuetes === 'possedees' && !toutesPossedees) return false;
    if (ed.filtreQuetes === 'manquantes' && toutesPossedees) return false;
    if (ed.filtreQuetes === 'deck' && !q.cartes.some((c) => dansDeck(c.modele))) return false;
    if (recherche && !normaliser(`${q.nom} ${q.texte} ${q.cartes.map((c) => MODELES.get(c.modele)?.nom ?? '').join(' ')} ${q.recompenses.map((id) => MODELES.get(id)?.nom ?? '').join(' ')}`).includes(recherche)) return false;
    return true;
  });
  if (!quetes.length) return '<div class="md-grille md-quetes zq" data-zone="collection"><p class="biblio-vide">Aucune quête ne correspond.</p></div>';
  const q = quetes.find((x) => x.id === ed.queVu) ?? quetes[0]!;
  const etat = (m: string): 'deck' | 'pos' | 'non' => (construit && dansDeck(m) ? 'deck' : possedees(m) > 0 ? 'pos' : 'non');
  const libelles = { deck: ['✓', 'Dans ce deck'], pos: ['•', 'Possédée'], non: ['✕', 'Non possédée'] } as const;
  const liste = quetes.map((x) => {
    const possedes = x.cartes.filter((c) => possedees(c.modele) > 0).length;
    return `<button type="button" class="zq-it${x.id === q.id ? ' on' : ''}" data-action="que-voir" data-id="${x.id}"><span class="zq-j"${fondImage(x.recompenses[0])}></span><span class="zq-it-tx"><b>${echapper(x.nom)}</b><span class="zq-av">${x.cartes.map((c) => `<i class="${etat(c.modele)}"></i>`).join('')}</span><small>${possedes} / ${x.cartes.length} cartes possédées</small></span></button>`;
  }).join('') + '<p class="zq-vide">Les autres quêtes apparaîtront ici.</p>';
  const recompense = MODELES.get(q.recompenses[0] ?? '');
  const n = q.cartes.length;
  const dans = q.cartes.filter((c) => construit && dansDeck(c.modele)).length;
  const manquantes = q.cartes.filter((c) => !(possedees(c.modele) > 0)).map((c) => echapper(MODELES.get(c.modele)?.nom ?? ''));
  const l = ed.liste;
  const decks = mesDecks().filter((d) => q.cartes.every((c) => (l && d.id === ed.id ? l.cartes : d.cartes)[c.modele]));
  const nature = recompense ? `${recompense.categorie} ${(recompense.rarete || '').toLowerCase()}` : '';
  const carte = (id: string) => carteHtml(ficheModele(MODELES.get(id)!), { action: 'lire-carte', largeur: '100%', donnees: { modele: id }, classes: ['md-carte'] });
  const cases = q.cartes.map(({ modele: id }) => {
    const e = etat(id);
    return `<div class="zq-cs ${e}">${carte(id)}<span class="zq-badge">${libelles[e][0]} ${libelles[e][1]}</span></div>`;
  }).join('');
  const nomDeck = (d: DeckJoueur) => echapper(l && d.id === ed.id ? l.nom : d.nom);
  const pied = `<span class="zq-dk">${decks.length ? `${decks.map((d) => `<span class="zq-mj"${fondImage(d.empereur)}></span>`).join('')}Dans ${decks.map((d) => `« ${nomDeck(d)} »`).join(', ')}` : 'Dans aucun de vos decks'}${manquantes.length ? ` · il manque ${manquantes.join(', ')} à votre collection` : ''}</span>${construit && l
    ? `<button type="button" class="zq-btn md-emp-bouton" data-action="deck-quete-ajouter" data-id="${q.id}"${dans === n ? ' disabled' : ''}><span>${dans === n ? `Toutes ses cartes sont dans « ${echapper(l.nom)} »` : `Ajouter ${pluriel(n - dans, 'carte')} à « ${echapper(l.nom)} »`}</span></button>`
    : '<span class="zq-astuce">Ouvrez un deck à droite pour y ajouter ces cartes.</span>'}`;
  return `<div class="md-grille md-quetes zq" data-zone="collection"><nav class="zq-liste">${liste}</nav><section class="zq-det"><div class="zq-haut"><div class="zq-rec">${recompense ? carte(recompense.id) : ''}</div><div class="zq-tx"><span class="zq-lp">★ Récompense · ${echapper(nature)}</span><h2>${echapper(q.nom)}</h2><p>Jouez ces <b>${pluriel(n, 'carte')}</b> au cours d'une même partie. Une fois la dernière jouée, la carte <b>${echapper(recompense?.nom ?? '')}</b> arrive dans votre main. La quête reste cachée à l'adversaire jusqu'à ce que vous jouiez la première.</p>${q.texte ? `<p class="zq-note">${echapper(q.texte)}</p>` : ''}</div></div><div class="zq-cases">${cases}</div><div class="zq-pied">${pied}</div></section></div>`;
}

/** L'avancement de la collection, sous le titre : cartes possédées sur toutes, exemplaires, sur un filet d'or. */
function progressionCollection(): string {
  const { exemplaires } = bilanCollection();
  const possedes = CARTES.filter((m) => possedees(m.id) > 0).length;
  return `<div class="md-prog"><p class="md-resume"><b>${possedes}</b> / ${CARTES.length} cartes · ${pluriel(exemplaires, 'exemplaire')}</p><i style="--part:${Math.min(1, possedes / CARTES.length).toFixed(3)}"></i></div>`;
}

/** L'écran « Collection » : la collection à gauche ; à droite les decks, ou la liste du deck qu'on construit. */
export function ecranMesDecks(): string {
  if (ed.id !== null && !monDeck(ed.id)) { ed.id = null; ed.liste = null; }
  const construit = editeurDeckOuvert();
  const liste = ed.onglet === 'quetes' ? [] : listeCourante();
  // Pendant la construction, plus de phrase sous la grille (demande de Julian du 21/12/2026).
  const aide = construit ? '' : 'Cliquez une carte pour la voir en grand, ou un deck à droite pour le construire.';
  return cadre('collection', `<main class="md-editeur col${construit ? ' construction' : ''}">
    <header class="md-entete">
      <div class="md-titre-ligne">
        ${construit ? retourCoin({ action: 'deck-terminer', libelle: ed.retour?.libelle ?? 'Mes decks' }) : retourCoin()}
        <h1 class="ecran-titre-gauche">Collection</h1>
        ${progressionCollection()}
        ${ongletsCollection()}
      </div>
      <div class="md-outils">${filtresCollection()}${trisCollection(liste.length)}</div>
    </header>
    ${grilleCollection(liste)}
    ${aide ? `<p class="md-aide meta">${aide}</p>` : ''}
    ${construit ? panneauDeck() : ''}${railDecks()}
  </main>${fenetreCreation()}`, { voile: true });
}

/** Met à jour le statut d'enregistrement sans tout redessiner (un glisser en cours ne doit pas être coupé). */
function majStatut(): void {
  const el = document.querySelector<HTMLElement>('.md-enregistrement');
  if (el) { el.className = `md-enregistrement meta ${ed.enregistrement}`; el.textContent = libelleEnregistrement(); }
  const m = document.querySelector<HTMLElement>('.md-deck .md-message');
  if (m) m.textContent = ed.message;
}

/**
 * Après un ajout ou un retrait : redessine la liste du deck et la carte touchée dans la grille, sans tout rendre (la
 * grille garde son défilement et ses cartes déjà dessinées). `refus` : la carte n'a pas pu entrer, elle tremble.
 */
function majApres(ids: string[], effet: 'ajout' | 'retrait' | 'refus' | null = null): void {
  const panneau = document.querySelector<HTMLElement>('.md-deck');
  const grille = document.querySelector<HTMLElement>('.md-grille.biblio-grille');
  if (!panneau || !grille || !editeurDeckOuvert()) { rerendreEcran(); return; }
  const defile = panneau.querySelector<HTMLElement>('.md-liste')?.scrollTop ?? 0;
  const tmp = document.createElement('div');
  tmp.innerHTML = panneauDeck();
  const nouveau = tmp.firstElementChild as HTMLElement;
  panneau.replaceWith(nouveau);
  const liste = nouveau.querySelector<HTMLElement>('.md-liste');
  if (liste) liste.scrollTop = defile;
  for (const id of ids) {
    const m = MODELES.get(id);
    nouveau.querySelector<HTMLElement>(`.md-ligne[data-id="${CSS.escape(id)}"]`)?.classList.add(effet === 'ajout' ? 'arrivee' : 'touchee');
    for (const ancienne of grille.querySelectorAll<HTMLElement>(`.md-carte[data-modele="${CSS.escape(id)}"]`)) {
      if (!m) continue;
      tmp.innerHTML = carteCollection(m);
      const carte = tmp.firstElementChild as HTMLElement;
      carte.classList.add('deja');
      if (effet) carte.classList.add(effet === 'refus' ? 'refusee' : 'pulsee');
      ancienne.replaceWith(carte);
      ajusterTextes(carte.parentElement ?? grille);
    }
  }
  const tri = document.querySelector<HTMLElement>('.md-tri .biblio-compte');
  if (tri && ed.onglet !== 'quetes') tri.textContent = `${pluriel(listeCourante().length, ed.onglet === 'cartes' ? 'carte' : 'Empereur')} sur ${ed.onglet === 'cartes' ? CARTES.length : EMPEREURS.length}`;
  if (ed.onglet === 'empereurs') rerendreEcran();
}

// ---------------------------------------------------------------- clics et saisies

export function clicMesDecks(el: HTMLElement, cible: EventTarget | null, rerendre: () => void): boolean {
  rerendreEcran = rerendre;
  const d = el.dataset;
  switch (d.action) {
    case 'lire-carte': {
      // Pendant la construction, un clic sur une carte de la collection l'ajoute (un Empereur devient celui du deck) ;
      // sinon, comme ailleurs, la carte s'affiche en grand (main.ts).
      if (!editeurDeckOuvert() || !el.classList.contains('md-carte') || !d.modele) return false;
      if (MODELES.get(d.modele)?.empereur) {
        if (choisirEmpereur(d.modele)) rerendre(); else majApres([d.modele], 'refus');
        return true;
      }
      const ok = ajouter(d.modele);
      majApres([d.modele], ok ? 'ajout' : 'refus');
      return true;
    }
    case 'deck-creation': creation = true; messageCreation = ''; rerendre(); return true;
    case 'znv-choix':
      if (d.valeur === 'vide' || d.valeur === 'depart' || d.valeur === 'code') ed.porteCreation = d.valeur;
      rerendre(); return true;
    case 'que-voir': ed.queVu = d.id ?? null; rerendre(); return true;
    case 'emp-voir': ed.empVu = d.id ?? null; rerendre(); return true;
    case 'emp-nouveau': if (d.id) void creer({ nom: 'Nouveau deck', empereur: d.id, cartes: {} }); return true;
    case 'deck-creation-fermer':
      if (el.classList.contains('md-fenetre-fond') && cible !== el) return true;
      creation = false; messageCreation = ''; rerendre(); return true;
    case 'deck-creer-vide': {
      const empereur = EMPEREURS.find((m) => possedees(m.id) > 0)?.id ?? null;
      void creer({ nom: 'Nouveau deck', empereur, cartes: {} });
      return true;
    }
    case 'deck-creer-depart': {
      const dep = DECKS_DU_JEU.find((x) => x.id === d.deck);
      if (dep) void creer({ nom: dep.nom, empereur: dep.empereur ?? empereurParDefaut(dep.divinite), cartes: Object.fromEntries(dep.cartes.map((c) => [c.id, c.n])) });
      return true;
    }
    case 'deck-ouvrir': case 'deck-renommer': {
      const deck = monDeck(Number(d.id));
      if (!deck) return true;
      messageListe = '';
      if (ed.id !== deck.id || !editeurDeckOuvert()) editer(deck);
      cacherApercu();
      // « Renommer » ouvre le deck, son nom choisi dans le champ, prêt à être tapé.
      if (d.action === 'deck-renommer') ed.champ = 'nom';
      rerendre();
      return true;
    }
    case 'deck-onglet':
      if (d.onglet === 'cartes' || d.onglet === 'empereurs' || d.onglet === 'quetes') {
        if (ed.onglet !== d.onglet) { ed.onglet = d.onglet; ed.recherche = ''; reinitialiserGrille(); }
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
    case 'deck-filtre': {
      const v = d.valeur ?? '';
      const ens: Set<unknown> | undefined = d.groupe === 'famille' ? ed.familles : d.groupe === 'categorie' ? ed.categories : d.groupe === 'rarete' ? ed.raretes : d.groupe === 'mot' ? ed.mots : d.groupe === 'cout' ? ed.couts : undefined;
      if (!ens) return true;
      const valeur = d.groupe === 'cout' ? Number(v) : v;
      if (!ens.delete(valeur)) ens.add(valeur);
      reinitialiserGrille(); rerendre(); return true;
    }
    case 'deck-plus': ed.plus = !ed.plus; rerendre(); return true;
    case 'deck-reinitialiser':
      for (const ens of [ed.familles, ed.categories, ed.raretes, ed.couts, ed.mots] as Set<unknown>[]) ens.clear();
      reinitialiserGrille(); rerendre(); return true;
    case 'deck-tri': {
      const tri = TRIS.find((t) => t.cle === d.tri);
      if (!tri) return true;
      if (tri.cle === ed.tri) ed.croissant = !ed.croissant;
      else { ed.tri = tri.cle; ed.croissant = true; }
      reinitialiserGrille(); rerendre(); return true;
    }
    case 'deck-suite': {
      const grille = el.closest<HTMLElement>('.md-grille');
      if (grille) chargerSuite(grille);
      return true;
    }
    case 'deck-ajouter': if (d.id) { const ok = ajouter(d.id); majApres([d.id], ok ? 'ajout' : 'refus'); } return true;
    case 'deck-retirer': case 'deck-ligne': if (d.id && retirer(d.id)) majApres([d.id], 'retrait'); return true;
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
        if (ed.id === id) { ed.id = null; ed.liste = null; ed.message = ''; ed.retour = null; }
        messageListe = `Le deck « ${nom} » est supprimé.`;
        rerendre();
      }, (err: Error) => { if (editeurDeckOuvert()) { ed.message = err.message; majStatut(); } else { messageListe = err.message; rerendre(); } });
      return true;
    }
    default: return false;
  }
}

/** Saisies : recherche, nom du deck, cartes possédées seulement, code collé. Vrai si l'évènement est traité ici. */
export function saisieMesDecks(ev: Event, rerendre: () => void): boolean {
  rerendreEcran = rerendre;
  const c = ev.target;
  if (!(c instanceof HTMLInputElement || c instanceof HTMLTextAreaElement)) return false;
  switch (c.dataset.champ) {
    case 'deck-recherche': {
      if (ev.type === 'keydown') {
        const touche = (ev as KeyboardEvent).key;
        if (touche === 'Tab') return false;
        if (touche !== 'Escape') return true;
        // Échap vide la recherche ; sur un champ déjà vide, la touche revient à la page.
        if (!c.value) return false;
        c.value = '';
      }
      if (c.value !== ed.recherche) {
        ed.recherche = c.value;
        reinitialiserGrille();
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
    case 'deck-miennes':
      if (ev.type === 'change') { ed.miennes = (c as HTMLInputElement).checked; reinitialiserGrille(); rerendre(); }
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

// ---------------------------------------------------------------- défilement de la grille

let observateurSuite: IntersectionObserver | null = null;
const grillesSuivies = new WeakSet<HTMLElement>();

/** Ajoute à la grille le lot de cartes suivant, sans la rendre de nouveau. */
function chargerSuite(grille: HTMLElement): void {
  const liste = listeCourante(), debut = Math.min(ed.visibles, liste.length);
  const bouton = grille.querySelector<HTMLElement>('.biblio-suite');
  if (debut >= liste.length) { bouton?.remove(); return; }
  ed.visibles = Math.min(liste.length, debut + LOT);
  const html = liste.slice(debut, ed.visibles).map(carteCollection).join('');
  if (bouton) bouton.insertAdjacentHTML('beforebegin', html);
  else grille.insertAdjacentHTML('beforeend', html);
  ajusterTextes(grille);
  if (!bouton) return;
  if (ed.visibles >= liste.length) bouton.remove();
  else {
    bouton.textContent = libelleSuite(liste.length - ed.visibles);
    // Observé de nouveau : si le bouton est encore en vue, le lot suivant vient aussitôt.
    observateurSuite?.unobserve(bouton);
    observateurSuite?.observe(bouton);
  }
}

/** Suit le défilement de la grille (pour le retrouver après un rendu) et charge la suite quand on approche du bas. */
function brancherGrille(grille: HTMLElement): void {
  observateurSuite?.disconnect();
  observateurSuite = null;
  grille.scrollTop = ed.defilement;
  // Le rendu partiel garde la grille d'un rendu à l'autre : elle n'est suivie qu'une fois.
  if (!grillesSuivies.has(grille)) {
    grillesSuivies.add(grille);
    grille.addEventListener('scroll', () => { ed.defilement = grille.scrollTop; }, { passive: true });
  }
  const bouton = grille.querySelector('.biblio-suite');
  if (!bouton || typeof IntersectionObserver === 'undefined') return;
  observateurSuite = new IntersectionObserver((entrees) => {
    if (entrees.some((e) => e.isIntersecting)) chargerSuite(grille);
  }, { root: grille, rootMargin: '0px 0px 700px 0px' });
  observateurSuite.observe(bouton);
}

/** Après un rendu : la grille retrouve son défilement, et la main revient au champ qui l'avait. */
export function apresRenduMesDecks(racine: HTMLElement): void {
  installerGlisser();
  if (apercuDe && !apercuDe.isConnected) cacherApercu();
  const grille = racine.querySelector<HTMLElement>('.md-grille.biblio-grille');
  if (grille) brancherGrille(grille);
  if (ed.champ === 'recherche' && ed.curseur !== null) {
    const champ = racine.querySelector<HTMLInputElement>('[data-champ="deck-recherche"]');
    if (champ) {
      champ.focus({ preventScroll: true });
      const n = Math.min(ed.curseur, champ.value.length);
      champ.setSelectionRange(n, n);
    }
  }
  if (ed.champ === 'nom') {
    const champ = racine.querySelector<HTMLInputElement>('[data-champ="deck-nom"]');
    if (champ) { champ.focus({ preventScroll: true }); champ.select(); }
  }
  ed.champ = '';
  ed.curseur = null;
}

/** Quitte la Collection (Retour, déconnexion) : enregistre ce qui reste. */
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

const zoneDeck = () => document.querySelector<HTMLElement>('.md-deck[data-zone="deck"]');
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
    carte.style.removeProperty('--l');
    carte.classList.remove('pulsee', 'refusee');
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
  if (g.genre === 'carte' && dedans) {
    if (MODELES.get(g.id)?.empereur) { choisirEmpereur(g.id); rerendreEcran(); return; }
    const ok = ajouter(g.id);
    majApres([g.id], ok ? 'ajout' : 'refus');
  } else if (g.genre === 'ligne' && !dedans) { if (retirer(g.id)) majApres([g.id], 'retrait'); }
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
    const el = (ev.target as HTMLElement).closest?.<HTMLElement>('.md-editeur .md-deck [data-apercu], .md-editeur .md-quetes [data-apercu], .choix-deck-liste [data-apercu]');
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
  ajusterTextes(boite);
  const panneau = el.closest<HTMLElement>('.md-deck, .choix-deck-liste');
  const r = (panneau ?? el).getBoundingClientRect(), re = el.getBoundingClientRect();
  const marge = 14;
  let x = r.left - largeur - marge;
  if (x < 8) x = Math.min(innerWidth - largeur - 8, r.right + marge);
  const y = Math.max(8, Math.min(innerHeight - hauteur - 8, re.top + re.height / 2 - hauteur / 2));
  boite.style.translate = `${Math.round(x)}px ${Math.round(y)}px`;
}

/** Ouvre la Collection (menu principal). */
export function ouvrirMesDecks(): void {
  creation = false;
  allerA('mes-decks');
}
