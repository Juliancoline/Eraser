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

import { MODELES, NOMS_DECKS } from '../moteur/cartes.ts';
import { DECKS_DEPART } from '../moteur/decks-depart.ts';
import { codeDeck, DECKS_MAX, etatDeck, lireCodeDeck, maxDansDeck, NOM_MAX, TAILLE_DECK, totalListe } from '../moteur/decks-joueur.ts';
import type { DeckJoueur, ListeDeck } from '../moteur/decks-joueur.ts';
import { DECKS } from '../moteur/types.ts';
import type { Categorie, Deck, Modele } from '../moteur/types.ts';
import { carteHtml, echapper, ficheModele } from './carte.ts';
import { iconeDivinite, iconeRarete, PARCHEMIN_CLAIR, TEINTES } from './dessin.ts';
import { sessionPerdue } from './compte.ts';
import { allerA, boutonRetour, cadre, plaqueBouton, titreCentre } from './ecrans.ts';
import { collectionChargee, mesDecks, monDeck, oublierDeck, possedees, retenirDeck } from './ma-collection.ts';

// ---------------------------------------------------------------- outils

const PAR_PAGE = 8;
const COUT_MAX = 7;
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

/** Fenêtre « Nouveau deck » ouverte (choix d'un deck vide, d'une copie, d'un code). */
let creation = false;
let codeColle = '';
let messageCreation = '';

const ed = {
  /** Le deck en cours d'édition (null : la liste des decks). */
  id: null as number | null,
  liste: null as ListeDeck | null,
  page: 0,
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
};
let minuterie: number | undefined;
let envoiEnCours: Promise<void> | null = null;

export const editeurDeckOuvert = (): boolean => ed.id !== null && ed.liste !== null;

/** Ouvre l'éditeur sur ce deck. */
function editer(d: DeckJoueur): void {
  ed.id = d.id;
  ed.liste = { nom: d.nom, divinite: d.divinite, cartes: { ...d.cartes } };
  ed.page = 0;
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
  ed.id = null;
  ed.liste = null;
  ed.message = '';
  rerendreEcran();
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

/** Sous la carte en grand (loupe de main.ts), pendant l'édition d'un deck : ajouter ou retirer cette carte. */
export function actionsLoupeDeck(id: string | undefined): string {
  if (!editeurDeckOuvert() || !id || !MODELES.has(id)) return '';
  const refus = refusAjout(id);
  const n = dansDeck(id);
  return `${refus ? `<p class="meta refus-carte">${echapper(refus)}</p>` : `<button class="bouton principal" data-action="deck-ajouter" data-id="${id}">Ajouter au deck</button>`}
    ${n ? `<button class="bouton" data-action="deck-retirer" data-id="${id}">Retirer du deck (${n} dans le deck)</button>` : ''}`;
}

// ---------------------------------------------------------------- liste des decks

function tuileDeck(d: DeckJoueur): string {
  const e = etatDeck(d, collectionChargee()?.cartes ?? null);
  return `<button type="button" class="md-tuile deck-${d.divinite}${e.jouable ? '' : ' incomplet'}" data-action="deck-ouvrir" data-id="${d.id}">
    ${iconeDivinite(d.divinite, undefined, undefined, 'md-tuile-sceau')}
    <span class="md-tuile-nom">${echapper(d.nom)}</span>
    <span class="md-tuile-detail">${NOMS_DECKS[d.divinite]} · ${e.total}/${TAILLE_DECK}</span>
    <span class="md-tuile-etat">${e.jouable ? 'Jouable' : `Grisé : ${echapper(e.raison ?? '')}`}</span>
  </button>`;
}

function fenetreCreation(): string {
  if (!creation) return '';
  const divinites = DECKS.map((d) => `<button type="button" class="choix-deck-plaque deck-${d}" data-action="deck-creer-vide" data-deck="${d}">
      ${iconeDivinite(d, undefined, undefined, 'choix-deck-sceau')}<span class="choix-deck-nom">${NOMS_DECKS[d]}</span><span class="choix-deck-detail">deck vide</span></button>`).join('');
  const departs = DECKS_DEPART.map((d) => `<button type="button" class="choix-deck-plaque deck-${d.divinite}" data-action="deck-creer-depart" data-deck="${d.id}">
      ${iconeDivinite(d.divinite, undefined, undefined, 'choix-deck-sceau')}<span class="choix-deck-nom">${echapper(d.nom)}</span><span class="choix-deck-detail">${echapper(d.archetype ?? NOMS_DECKS[d.divinite])}</span></button>`).join('');
  return `<div class="md-fenetre-fond" data-action="deck-creation-fermer"><section class="plaque ecran-panneau md-fenetre" role="dialog" aria-label="Nouveau deck">
    <h2>Nouveau deck</h2>
    <h3 class="sur-titre">Partir de rien : choisissez sa divinité</h3>
    <p class="meta">La divinité donne 1 faveur au début de chaque tour, et le dos des cartes. Les cartes de toutes les divinités peuvent entrer dans le deck.</p>
    <div class="choix-deck">${divinites}</div>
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
  const plein = decks.length >= DECKS_MAX;
  const vides = Array.from({ length: Math.max(0, DECKS_MAX - decks.length - 1) }, () => '<span class="md-tuile vide" aria-hidden="true"></span>').join('');
  return cadre('mes-decks', `<main class="ecran-contenu md">
    ${titreCentre('Mes decks')}
    <section class="plaque ecran-panneau md-panneau">
      <p class="meta">${pluriel(decks.length, 'deck')} sur ${DECKS_MAX}. Un deck a ${TAILLE_DECK} cartes pour être jouable ; un deck incomplet, ou qui contient des cartes que vous ne possédez pas, reste enregistré mais grisé. Les decks sont gardés sur votre compte.</p>
      <div class="md-tuiles">
        ${decks.map(tuileDeck).join('')}
        ${plein ? '' : `<button type="button" class="md-tuile nouveau" data-action="deck-creation"><span class="md-plus" aria-hidden="true">+</span><span class="md-tuile-nom">Nouveau deck</span></button>`}
        ${vides}
      </div>
      ${plein ? `<p class="meta">Vous avez ${DECKS_MAX} decks : supprimez-en un (dans son éditeur) pour en créer un autre.</p>` : ''}
    </section>
    <div class="ecran-pied">${boutonRetour()}</div>
  </main>${fenetreCreation()}`);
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

function carteCollection(m: Modele): string {
  const reste = Math.max(0, possedees(m.id) - dansDeck(m.id));
  const possede = possedees(m.id);
  const pastille = !possede ? 'Non possédée' : reste ? `× ${reste}` : 'Toutes dans le deck';
  return carteHtml(ficheModele(m), {
    action: 'lire-carte', donnees: { modele: m.id, possede: pastille },
    classes: ['md-carte', 'biblio-carte', ...(possede ? [] : ['absente']), ...(possede && !reste ? ['epuisee'] : [])],
    titre: possede ? 'Cliquez pour la voir en grand ; glissez-la dans la liste pour l\'ajouter.' : 'Vous ne possédez pas cette carte.',
  });
}

function filtresEditeur(): string {
  const familles = FAMILLES.map((f) => `<button type="button" class="biblio-sceau" style="--teinte:${TEINTES[f].base}" data-action="deck-filtre-famille" data-valeur="${f}" aria-pressed="${ed.familles.has(f)}" aria-label="${nomFamille(f)}" data-info="${nomFamille(f)}">${f === 'universelles' ? 'U' : iconeDivinite(f, PARCHEMIN_CLAIR, TEINTES[f].base)}</button>`).join('');
  const categories = CATEGORIES.map((c) => `<button type="button" class="puce" data-action="deck-filtre-categorie" data-valeur="${c}" aria-pressed="${ed.categories.has(c)}">${c}</button>`).join('');
  const couts = Array.from({ length: COUT_MAX + 1 }, (_, n) => `<button type="button" class="puce md-cout-filtre" data-action="deck-filtre-cout" data-valeur="${n}" aria-pressed="${ed.cout === n}" aria-label="Coût ${n}${n === COUT_MAX ? ' ou plus' : ''}">${n === COUT_MAX ? `${n}+` : n}</button>`).join('');
  return `<div class="md-filtres">
    <label class="biblio-recherche md-recherche">
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15 15 l6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>
      <input type="search" class="biblio-champ" data-champ="deck-recherche" placeholder="Rechercher une carte, un mot-clé…" aria-label="Rechercher une carte" autocomplete="off" spellcheck="false" value="${echapper(ed.recherche)}">
    </label>
    <span class="md-groupe">${familles}</span>
    <span class="md-groupe">${categories}</span>
    <span class="md-groupe md-couts" role="group" aria-label="Coût">${couts}</span>
    <label class="md-toutes"><input type="checkbox" data-champ="deck-toutes"${ed.toutes ? ' checked' : ''}> Cartes non possédées</label>
  </div>`;
}

function grilleEditeur(): string {
  const liste = cartesFiltrees();
  const pages = Math.max(1, Math.ceil(liste.length / PAR_PAGE));
  ed.page = Math.min(ed.page, pages - 1);
  const visibles = liste.slice(ed.page * PAR_PAGE, (ed.page + 1) * PAR_PAGE);
  const fleche = (sens: -1 | 1, actif: boolean) => `<button type="button" class="md-page ${sens < 0 ? 'precedente' : 'suivante'}" data-action="deck-page" data-sens="${sens}"${actif ? '' : ' disabled'} aria-label="Page ${sens < 0 ? 'précédente' : 'suivante'}">${sens < 0 ? '‹' : '›'}</button>`;
  return `<div class="md-collection" data-zone="collection">
    ${fleche(-1, ed.page > 0)}
    <div class="md-grille">${visibles.map(carteCollection).join('') || `<p class="biblio-vide">${ed.toutes ? 'Aucune carte ne correspond.' : 'Aucune carte de votre collection ne correspond.'}</p>`}</div>
    ${fleche(1, ed.page < pages - 1)}
    <p class="md-pagination meta">Page ${ed.page + 1} sur ${pages} · ${pluriel(liste.length, 'carte')}</p>
  </div>`;
}

const RANG_CATEGORIE: Record<string, number> = { Pion: 0, Sort: 1, 'Bâtiment': 2 };

function ligneDeck(id: string, n: number, manque: number): string {
  const m = MODELES.get(id)!;
  return `<li class="md-ligne deck-${m.deck}${manque ? ' manquante' : ''}" data-action="deck-ligne" data-id="${id}" data-apercu="${id}"
      role="button" tabindex="0" title="${echapper(manque ? `Il vous manque ${pluriel(manque, 'exemplaire')} de cette carte. ` : '')}Clic : retirer un exemplaire ; glisser hors de la liste : le retirer ; clic droit : la carte en grand.">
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
  const e = etatDeck(l, collectionChargee()?.cartes ?? null);
  const manque = new Map(e.manquantes.map((x) => [x.id, x.manque]));
  const lignes = Object.entries(l.cartes).sort(([a], [b]) => {
    const ma = MODELES.get(a)!, mb = MODELES.get(b)!;
    return coutTotal(ma) - coutTotal(mb) || RANG_CATEGORIE[ma.categorie]! - RANG_CATEGORIE[mb.categorie]! || ma.nom.localeCompare(mb.nom, 'fr');
  });
  const divinites = DECKS.map((d) => `<button type="button" class="md-divinite deck-${d}" data-action="deck-divinite" data-deck="${d}" aria-pressed="${l.divinite === d}" aria-label="${NOMS_DECKS[d]}" data-info="Divinité : ${NOMS_DECKS[d]} (1 faveur ${NOMS_DECKS[d]} au début de chaque tour, dos des cartes)">${iconeDivinite(d, undefined, undefined, 'choix-deck-sceau')}</button>`).join('');
  return cadre('mes-decks-editeur', `<main class="md-editeur">
    <header class="md-entete">
      <h1 class="ecran-titre-gauche">Éditeur de deck</h1>
      ${filtresEditeur()}
    </header>
    ${grilleEditeur()}
    <aside class="plaque ecran-panneau md-deck deck-${l.divinite}" data-zone="deck" aria-label="Le deck">
      <input class="md-nom" type="text" maxlength="${NOM_MAX}" value="${echapper(l.nom)}" data-champ="deck-nom" aria-label="Nom du deck" spellcheck="false">
      <div class="md-divinites" role="group" aria-label="Divinité du deck">${divinites}<span class="md-divinite-nom">${NOMS_DECKS[l.divinite]}</span></div>
      <div class="md-statut">${statutDeck(l)}</div>
      <ul class="md-liste">${lignes.map(([id, n]) => ligneDeck(id, n, manque.get(id) ?? 0)).join('') || `<li class="md-liste-vide meta">Glissez ici des cartes de votre collection${totalListe(l) ? '' : ', ou cliquez une carte puis « Ajouter au deck »'}.</li>`}</ul>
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
    case 'deck-creer-vide':
      if (DECKS.includes(d.deck as Deck)) void creer({ nom: `Deck ${NOMS_DECKS[d.deck as Deck]}`, divinite: d.deck as Deck, cartes: {} });
      return true;
    case 'deck-creer-depart': {
      const dep = DECKS_DEPART.find((x) => x.id === d.deck);
      if (dep) void creer({ nom: dep.nom, divinite: dep.divinite, cartes: Object.fromEntries(dep.cartes.map((c) => [c.id, c.n])) });
      return true;
    }
    case 'deck-ouvrir': {
      const deck = monDeck(Number(d.id));
      if (deck) { editer(deck); rerendre(); }
      return true;
    }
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
    case 'deck-divinite':
      if (ed.liste && DECKS.includes(d.deck as Deck) && ed.liste.divinite !== d.deck) { ed.liste.divinite = d.deck as Deck; enregistrerBientot(); }
      rerendre(); return true;
    case 'deck-ajouter': if (d.id) ajouter(d.id); rerendre(); return true;
    case 'deck-retirer': case 'deck-ligne': if (d.id) retirer(d.id); rerendre(); return true;
    case 'deck-copier-code': {
      if (!ed.liste) return true;
      void codeDeck(ed.liste).then((code) => navigator.clipboard?.writeText(code).then(() => {
        ed.message = 'Code du deck copié : collez-le pour le partager.'; majStatut();
      }, () => { prompt('Code du deck, à copier :', code); }) ?? prompt('Code du deck, à copier :', code));
      return true;
    }
    case 'deck-supprimer': {
      if (ed.id === null || !ed.liste) return true;
      if (!confirm(`Supprimer le deck « ${ed.liste.nom} » ? Ses cartes restent dans votre collection.`)) return true;
      const id = ed.id;
      clearTimeout(minuterie);
      void appeler(`/api/decks/${id}/supprimer`, {}).then(() => {
        oublierDeck(id);
        ed.id = null; ed.liste = null; ed.message = '';
        rerendre();
      }, (err: Error) => { ed.message = err.message; majStatut(); });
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
  zoneDeck()?.classList.toggle('md-cible', g.genre === 'carte' && dedans && refusAjout(g.id) === null);
  zoneDeck()?.classList.toggle('md-refus', g.genre === 'carte' && dedans && refusAjout(g.id) !== null);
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
  if (g.genre === 'carte' && dedans) ajouter(g.id);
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
  // Retour sur l'onglet : ce qui attend part tout de suite. Fermeture de la page : on enregistre ce qu'on peut.
  addEventListener('pagehide', () => {
    if (!editeurDeckOuvert() || ed.enregistrement === 'a-jour' || !ed.liste) return;
    navigator.sendBeacon?.(`/api/decks/${ed.id}`, new Blob([JSON.stringify(ed.liste)], { type: 'application/json' }));
  });
}

/** Ouvre « Mes decks » (menu principal). */
export function ouvrirMesDecks(): void {
  creation = false;
  allerA('mes-decks');
}
