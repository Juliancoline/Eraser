// Choix du deck avant une partie (étape 2 du passage au jeu en decks construits, accord de Julian du 12/12/2026) :
// un des six decks de départ, ou le « deck libre », outil de test où l'on met n'importe quelles cartes, sans limite de
// taille ni d'exemplaires. Le deck libre et les choix de « Jouer seul » sont gardés dans le navigateur.
// Ce fichier rend le sélecteur (salon, « Jouer seul ») et l'éditeur du deck libre, et traite leurs clics et saisies ;
// main.ts envoie au serveur le deck choisi dans le salon.

import { MODELES, NOMS_DECKS } from '../moteur/cartes.ts';
import { DECKS_DEPART } from '../moteur/decks-depart.ts';
import { DECKS } from '../moteur/types.ts';
import type { Deck, DeckConstruit, Modele } from '../moteur/types.ts';
import { echapper } from './carte.ts';
import { iconeDivinite, iconeRarete } from './dessin.ts';

/** Valeur d'un choix : l'id d'un deck de départ, ou « libre ». */
export type ChoixDeck = string;
export const LIBRE = 'libre';

const CLE_LIBRE = 'eraser:deck-libre';
const CLE_SEUL = 'eraser:decks-seul';
const NOM_LIBRE = 'Deck libre';

interface DeckLibre { divinite: Deck; cartes: Record<string, number> }

function lire<T>(cle: string, defaut: T): T {
  try { return (JSON.parse(localStorage.getItem(cle) ?? 'null') as T | null) ?? defaut; } catch { return defaut; }
}

let libre: DeckLibre = lire<DeckLibre>(CLE_LIBRE, { divinite: 'khim_tay', cartes: {} });
if (!DECKS.includes(libre.divinite) || typeof libre.cartes !== 'object' || libre.cartes === null) libre = { divinite: 'khim_tay', cartes: {} };
for (const id of Object.keys(libre.cartes)) if (!MODELES.get(id) || MODELES.get(id)!.recompense) delete libre.cartes[id];

const parDefaut: [ChoixDeck, ChoixDeck] = [DECKS_DEPART[0]!.id, DECKS_DEPART[1]!.id];
let seul = lire<[ChoixDeck, ChoixDeck]>(CLE_SEUL, parDefaut);
if (!Array.isArray(seul) || seul.length !== 2) seul = parDefaut;

const sauverLibre = () => localStorage.setItem(CLE_LIBRE, JSON.stringify(libre));

/** Nombre de cartes du deck libre. */
export const tailleLibre = (): number => Object.values(libre.cartes).reduce((s, n) => s + n, 0);

/** Le deck à envoyer au moteur pour ce choix. */
export function deckPourChoix(choix: ChoixDeck): DeckConstruit | { depart: string } {
  if (choix !== LIBRE) return { depart: choix };
  return { nom: NOM_LIBRE, divinite: libre.divinite, libre: true, cartes: Object.entries(libre.cartes).flatMap(([id, n]) => Array<string>(n).fill(id)) };
}

/** Le deck complet de ce choix (pour « Jouer seul », où le moteur tourne dans le navigateur). */
export function deckComplet(choix: ChoixDeck): DeckConstruit {
  const d = deckPourChoix(choix);
  if (!('depart' in d)) return d;
  const dep = DECKS_DEPART.find((x) => x.id === d.depart) ?? DECKS_DEPART[0]!;
  return { nom: dep.nom, divinite: dep.divinite, cartes: dep.cartes.flatMap((c) => Array<string>(c.n).fill(c.id)) };
}

/** Choix des deux decks de « Jouer seul » (gardé dans le navigateur). */
export const decksSeul = (): [ChoixDeck, ChoixDeck] => [...seul] as [ChoixDeck, ChoixDeck];

/** Le choix qui correspond à un deck d'une partie (par son nom ou sa nature). */
export function choixDe(d: DeckConstruit | null | undefined): ChoixDeck | null {
  if (!d) return null;
  if (d.libre) return LIBRE;
  return DECKS_DEPART.find((x) => x.nom === d.nom)?.id ?? null;
}

// ---------------------------------------------------------------- sélecteur

/**
 * Les decks proposés, en plaques : sceau de la divinité, nom, archétype. cle dit où le choix sert (« seul-0 »,
 * « seul-1 », « salon ») ; actuel est le choix en cours.
 */
export function selecteurDeck(o: { cle: string; actuel: ChoixDeck | null; desactive?: boolean }): string {
  const plaque = (id: ChoixDeck, divinite: Deck, nom: string, detail: string, info: string) => `<button type="button" class="choix-deck-plaque deck-${divinite}"
      data-action="choisir-deck" data-cle="${o.cle}" data-deck="${id}" aria-pressed="${o.actuel === id}"${o.desactive ? ' disabled' : ''} title="${echapper(info)}">
      ${iconeDivinite(divinite, undefined, undefined, 'choix-deck-sceau')}
      <span class="choix-deck-nom">${echapper(nom)}</span><span class="choix-deck-detail">${echapper(detail)}</span>
    </button>`;
  const departs = DECKS_DEPART.map((d) => plaque(d.id, d.divinite, d.nom, d.archetype ?? NOMS_DECKS[d.divinite], `${d.description ?? ''}${d.plan ? `\n\n${d.plan}` : ''}`));
  const n = tailleLibre();
  const libreHtml = plaque(LIBRE, libre.divinite, NOM_LIBRE, n ? `${n} carte${n > 1 ? 's' : ''} · test` : 'vide : ouvrez-le pour le remplir',
    'Outil de test : n\'importe quelles cartes, sans limite de taille ni d\'exemplaires.');
  return `<div class="choix-deck" role="group">${departs.join('')}${libreHtml}
    <button type="button" class="puce choix-deck-editer" data-action="ouvrir-deck-libre"${o.desactive ? ' disabled' : ''}>Modifier le deck libre</button></div>`;
}

/** Clic sur un choix de « Jouer seul » : traité ici. Renvoie false pour un choix du salon, que main.ts envoie au serveur. */
function choisir(cle: string, deck: ChoixDeck): boolean {
  if (!cle.startsWith('seul-')) return false;
  seul[Number(cle.slice(5)) === 1 ? 1 : 0] = deck;
  localStorage.setItem(CLE_SEUL, JSON.stringify(seul));
  return true;
}

// ---------------------------------------------------------------- éditeur du deck libre

let editeurOuvert = false;
let recherche = '';
/** Position du curseur dans la recherche, pour la lui rendre après un rendu. */
let curseur: number | null = null;

export const editeurDeckLibreOuvert = (): boolean => editeurOuvert;

/** Appelée à la fermeture de l'éditeur : main.ts y renvoie le deck libre au serveur s'il est le deck choisi au salon. */
let apresFermeture: (() => void) | null = null;
export function quandEditeurFerme(f: (() => void) | null): void { apresFermeture = f; }

const RANG_RARETE: Record<string, number> = { Commun: 0, Rare: 1, Épique: 2 };
const famille = (m: Modele) => (m.deck === 'universelles' ? 'Universelles' : NOMS_DECKS[m.deck as Deck]);
const coutCourt = (m: Modele) => [m.coutDollars ? `${m.coutDollars} PO` : '', ...Object.entries(m.coutFaveurs).map(([d, n]) => `${n} ${NOMS_DECKS[d as Deck] ?? d}`)].filter(Boolean).join(' + ') || 'gratuit';
const normaliser = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

function resultats(): Modele[] {
  const q = normaliser(recherche.trim());
  const toutes = [...MODELES.values()].filter((m) => !m.recompense);
  const trouvees = q ? toutes.filter((m) => normaliser(`${m.nom} ${famille(m)} ${m.categorie} ${m.rarete} ${m.types.join(' ')}`).includes(q)) : toutes;
  return trouvees.sort((a, b) => a.nom.localeCompare(b.nom, 'fr')).slice(0, 80);
}

/** L'éditeur du deck libre, par-dessus l'écran : divinité, recherche et ajout des cartes, liste du deck. */
export function rendreEditeurDeckLibre(): string {
  if (!editeurOuvert) return '';
  const ligneResultat = (m: Modele) => `<li class="deck-libre-ligne deck-${m.deck}">
      ${iconeRarete(m.rarete)}<span class="deck-libre-nom">${echapper(m.nom)}</span>
      <span class="meta">${famille(m)} · ${m.categorie.toLowerCase()} · ${coutCourt(m)}</span>
      <button type="button" class="puce" data-action="deck-libre-ajouter" data-id="${m.id}" aria-label="Ajouter ${echapper(m.nom)}">+</button></li>`;
  const contenu = Object.entries(libre.cartes).map(([id, n]) => ({ m: MODELES.get(id)!, n }))
    .sort((a, b) => a.m.categorie.localeCompare(b.m.categorie, 'fr') || RANG_RARETE[a.m.rarete]! - RANG_RARETE[b.m.rarete]! || a.m.nom.localeCompare(b.m.nom, 'fr'));
  const ligneDeck = ({ m, n }: { m: Modele; n: number }) => `<li class="deck-libre-ligne deck-${m.deck}">
      <b class="deck-libre-nombre">${n}×</b><span class="deck-libre-nom">${echapper(m.nom)}</span><span class="meta">${m.categorie.toLowerCase()}</span>
      <button type="button" class="puce" data-action="deck-libre-retirer" data-id="${m.id}" aria-label="Retirer un exemplaire de ${echapper(m.nom)}">−</button>
      <button type="button" class="puce" data-action="deck-libre-ajouter" data-id="${m.id}" aria-label="Ajouter un exemplaire de ${echapper(m.nom)}">+</button></li>`;
  const n = tailleLibre();
  return `<div class="deck-libre-fond" data-action="fermer-deck-libre"><section class="plaque deck-libre" role="dialog" aria-label="${NOM_LIBRE}">
    <header class="deck-libre-entete">
      <h2>${NOM_LIBRE}</h2>
      <p class="meta">Outil de test : n'importe quelles cartes, en n'importe quel nombre. La divinité donne 1 faveur au début de chaque tour et le dos des cartes.</p>
      <div class="deck-libre-divinites" role="group" aria-label="Divinité du deck">${DECKS.map((d) => `<button type="button" class="puce deck-${d}" data-action="deck-libre-divinite" data-deck="${d}" aria-pressed="${libre.divinite === d}">${iconeDivinite(d, undefined, undefined, 'choix-deck-sceau')} ${NOMS_DECKS[d]}</button>`).join('')}</div>
    </header>
    <div class="deck-libre-corps">
      <div class="deck-libre-colonne">
        <input class="deck-libre-champ" type="search" placeholder="Chercher une carte (nom, divinité, type…)" value="${echapper(recherche)}" data-champ="deck-libre-recherche" aria-label="Chercher une carte">
        <ul class="deck-libre-liste">${resultats().map(ligneResultat).join('') || '<li class="meta">Aucune carte trouvée.</li>'}</ul>
      </div>
      <div class="deck-libre-colonne">
        <div class="deck-libre-total"><span class="sur-titre">Dans le deck : ${n} carte${n > 1 ? 's' : ''}</span>
          <select class="deck-libre-depart" data-champ="deck-libre-depart" aria-label="Partir d'un deck de départ"><option value="">Partir d'un deck de départ…</option>${DECKS_DEPART.map((d) => `<option value="${d.id}">${echapper(d.nom)}</option>`).join('')}</select>
          <button type="button" class="puce" data-action="deck-libre-vider"${n ? '' : ' disabled'}>Vider</button></div>
        <ul class="deck-libre-liste">${contenu.map(ligneDeck).join('') || '<li class="meta">Le deck est vide : ajoutez des cartes depuis la liste de gauche.</li>'}</ul>
      </div>
    </div>
    <footer class="deck-libre-pied"><button type="button" class="bouton principal" data-action="fermer-deck-libre">Fermer</button></footer>
  </section></div>`;
}

/** Après un rendu : rend la main au champ de recherche s'il l'avait. */
export function apresRenduChoixDeck(racine: HTMLElement): void {
  const champ = racine.querySelector<HTMLInputElement>('.deck-libre-champ');
  if (champ && curseur !== null) {
    champ.focus({ preventScroll: true });
    const c = Math.min(curseur, champ.value.length);
    champ.setSelectionRange(c, c);
  }
}

/**
 * Clics du sélecteur et de l'éditeur. Renvoie true si le clic est traité ici (rerendre est alors appelé), false pour
 * un choix du salon, que main.ts envoie au serveur.
 */
export function clicChoixDeck(el: HTMLElement, cible: EventTarget | null, rerendre: () => void): boolean {
  const d = el.dataset;
  switch (d.action) {
    case 'choisir-deck':
      if (!choisir(d.cle ?? '', d.deck ?? '')) return false;
      rerendre();
      return true;
    case 'ouvrir-deck-libre': editeurOuvert = true; curseur = null; rerendre(); return true;
    case 'fermer-deck-libre':
      // Le fond ferme l'éditeur ; un clic à l'intérieur ne le ferme pas.
      if (el.classList.contains('deck-libre-fond') && cible !== el) return true;
      editeurOuvert = false; curseur = null; rerendre(); apresFermeture?.(); return true;
    case 'deck-libre-divinite':
      if (DECKS.includes(d.deck as Deck)) { libre.divinite = d.deck as Deck; sauverLibre(); }
      curseur = null; rerendre(); return true;
    case 'deck-libre-ajouter':
      if (d.id && MODELES.has(d.id)) { libre.cartes[d.id] = (libre.cartes[d.id] ?? 0) + 1; sauverLibre(); }
      curseur = null; rerendre(); return true;
    case 'deck-libre-retirer':
      if (d.id && libre.cartes[d.id]) { libre.cartes[d.id]! -= 1; if (!libre.cartes[d.id]) delete libre.cartes[d.id]; sauverLibre(); }
      curseur = null; rerendre(); return true;
    case 'deck-libre-vider': libre.cartes = {}; sauverLibre(); curseur = null; rerendre(); return true;
    default: return false;
  }
}

/** Saisies de l'éditeur (recherche, deck de départ à copier). Renvoie true si l'évènement est traité ici. */
export function saisieChoixDeck(ev: Event, rerendre: () => void): boolean {
  const cible = ev.target;
  if (cible instanceof HTMLInputElement && cible.dataset.champ === 'deck-libre-recherche') {
    if (ev.type === 'keydown') return (ev as KeyboardEvent).key !== 'Escape' ? true : false;
    if (cible.value !== recherche) {
      recherche = cible.value;
      curseur = cible.selectionStart ?? cible.value.length;
      rerendre();
    }
    return true;
  }
  if (cible instanceof HTMLSelectElement && cible.dataset.champ === 'deck-libre-depart' && ev.type === 'change') {
    const dep = DECKS_DEPART.find((x) => x.id === cible.value);
    if (dep) {
      libre = { divinite: dep.divinite, cartes: Object.fromEntries(dep.cartes.map((c) => [c.id, c.n])) };
      sauverLibre();
    }
    curseur = null;
    rerendre();
    return true;
  }
  return false;
}
