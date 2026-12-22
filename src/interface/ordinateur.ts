// « Jouer contre l'ordinateur » (demande de Julian du 15/12/2026) : choix des decks et du niveau,
// puis la partie, tout de suite sur le plateau. L'Ordinateur joue sur le serveur (src/serveur/ordinateur.ts) avec un
// deck de départ tiré au hasard, ou celui que le joueur lui donne (demande de Julian du 16/12/2026 : « choisir le deck
// que l'ordinateur va jouer pour tester des affiches » : un deck de départ ou un de ses decks, sans regarder sa
// collection) ; la partie ne rapporte rien. Style : ecrans.css.

import { MODELES } from '../moteur/cartes.ts';
import { echapper } from './carte.ts';
import { ALEATOIRE, deckPourChoix, listeDuChoix, modifierChoix, premierJouable, raisonChoix } from './choix-deck.ts';
import type { ChoixDeck } from './choix-deck.ts';
import { allerA } from './ecrans.ts';
import { partiesEnCours } from './ma-collection.ts';
import { actionTable, cadreTable, enCoursTable, jetonTable, listeDecksTable, sectionTable, segmentsTable } from './scene-menu.ts';
import { NIVEAUX, NOMS_NIVEAUX } from '../ia/niveaux.ts';
import type { Niveau } from '../ia/niveaux.ts';
import type { IdJoueur } from '../moteur/types.ts';

const DESCRIPTIONS: Record<Niveau, string> = {
  facile: 'Il joue ses cartes et attaque, mais se trompe souvent.',
  normal: 'Il prépare son tour entier et regarde votre réponse.',
  difficile: 'Il réfléchit plus longtemps, à plus de suites de coups.',
};

let choix: ChoixDeck | null = null;
/** Le deck de l'Ordinateur : « aleatoire », ou un choix (deck de départ, un de ses decks), gardé le temps de la visite. */
let choixOrdinateur: ChoixDeck = 'aleatoire';
let niveau: Niveau = 'normal';
/** Le côté de l'affiche dont le sélecteur est ouvert : 0, votre deck ; 1, celui de l'ordinateur. */
let cote: 0 | 1 = 0;
let envoi = false;
let erreur: string | null = null;

/** La partie créée, avec ce que l'arrivée au plateau montre : les deux decks (null : aléatoire) et le niveau. */
export interface PartieOrdinateur { code: string; jeton: string; joueur: IdJoueur; deck: ChoixDeck; deckOrdinateur: ChoixDeck | null; niveau: string }

let branche: { rerendre: () => void; ouvrirPartie: (s: PartieOrdinateur) => void } | null = null;

/** Le compte change : les decks choisis (les siens et celui de l'Ordinateur) ne le suivent pas. */
export function oublierOrdinateur(): void {
  choix = null;
  choixOrdinateur = 'aleatoire';
  cote = 0;
  erreur = null;
}

/** Ce que main.ts fournit : redessiner la page, et ouvrir la partie créée. */
export function brancherOrdinateur(b: NonNullable<typeof branche>): void { branche = b; }

/** Le deck choisi, ou le premier jouable (ses decks, puis les decks de départ). */
function deckChoisi(): ChoixDeck | null {
  if (choix && raisonChoix(choix) === null) return choix;
  const premier = premierJouable();
  return raisonChoix(premier) === null ? premier : null;
}

/**
 * La table II de Jouer (consignes d'Eliot du 19/12/2026) : à gauche votre deck (ou, en changeant de côté, celui de
 * l'ordinateur, « Aléatoire » en tête), à droite son deck, le niveau et « Commencer ». L'image du centre montre l'Empereur du deck en cours de choix (le vôtre, ou le sien).
 */
export function tableOrdinateur(): string {
  const k = deckChoisi();
  const a = deckOrdinateur();
  const la = a === ALEATOIRE ? null : listeDuChoix(a);
  const ea = la?.empereur ? MODELES.get(la.empereur) : undefined;
  const [intitule, gauche] = cote === 0
    ? ['Votre deck', listeDecksTable(k, 'choisir-deck', 'ordinateur')]
    : ['Deck de l\'ordinateur <button type="button" class="zx-lien" data-action="ordinateur-cote" data-cote="0">‹ le vôtre</button>', listeDecksTable(a, 'choisir-deck', 'ordinateur-adverse', true)];
  const droite = sectionTable(150, 'Son deck', `<div class="zx-son">${jetonTable(la?.empereur, false, la)}<div><p class="zx-titre">${a === ALEATOIRE ? 'Aléatoire' : echapper(la?.nom ?? '')}</p><p class="zx-sous">${a === ALEATOIRE ? 'un deck de départ' : echapper(ea?.nom ?? '')} · <button type="button" class="zx-lien" data-action="ordinateur-cote" data-cote="${cote ? 0 : 1}">${cote ? 'fini' : 'changer'}</button></p></div></div>`, true)
    + sectionTable(330, 'Niveau', segmentsTable(NIVEAUX.map((n) => [NOMS_NIVEAUX[n], n === niveau, 'ordinateur-niveau', ` data-niveau="${n}"`])) + `<p class="zx-sous">${echapper(DESCRIPTIONS[niveau])}</p>`)
    + sectionTable(520, 'Partie', actionTable('Commencer', 'ordinateur-commencer', { attributs: !k || envoi ? ' disabled' : '' }) + (erreur ? `<p class="zx-err">${echapper(erreur)}</p>` : '') + '<p class="zx-meta"><span>Pas de chrono</span><span>ne compte pas au profil</span></p>', true)
    + sectionTable(740, '', enCoursTable(partiesEnCours().filter((p) => p.ordinateur)));
  return cadreTable({ porte: 2, empereur: cote === 0 ? (k ? listeDuChoix(k)?.empereur : null) : la?.empereur, titre: 'Contre l\'ordinateur', legende: ['II', 'Facile, Normal ou Difficile'], retour: 'data-action="ordinateur-retour"', intitule, gauche, droite });
}

/** Le deck de l'Ordinateur, s'il peut toujours être joué (sinon : aléatoire). */
function deckOrdinateur(): ChoixDeck {
  return raisonChoix(choixOrdinateur, true) === null ? choixOrdinateur : ALEATOIRE;
}

async function commencer(): Promise<void> {
  const deck = deckChoisi();
  if (!deck || envoi) return;
  envoi = true;
  erreur = null;
  branche?.rerendre();
  try {
    const r = await fetch('/api/ordinateur', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deck: deckPourChoix(deck), niveau, ...(deckOrdinateur() === ALEATOIRE ? {} : { deckOrdinateur: deckPourChoix(deckOrdinateur()) }) }) });
    const donnees = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(donnees.erreur ?? `Erreur ${r.status}`);
    const adverse = deckOrdinateur();
    branche?.ouvrirPartie({ ...(donnees as { code: string; jeton: string; joueur: IdJoueur }), deck, deckOrdinateur: adverse === ALEATOIRE ? null : adverse, niveau: NOMS_NIVEAUX[niveau] });
  } catch (err) {
    erreur = (err as Error).message;
  } finally {
    envoi = false;
    branche?.rerendre();
  }
}

/** Clics de l'écran ; vrai si le clic est traité ici. retour : revenir à l'écran « Jouer ». */
export function clicOrdinateur(el: HTMLElement, retour: () => void): boolean {
  const d = el.dataset;
  switch (d.action) {
    case 'choisir-deck':
      if (d.cle === 'ordinateur-adverse') {
        choixOrdinateur = d.deck ?? ALEATOIRE;
        branche?.rerendre();
        return true;
      }
      if (d.cle !== 'ordinateur') return false;
      choix = d.deck ?? null;
      branche?.rerendre();
      return true;
    case 'modifier-deck':
      if (d.cle !== 'ordinateur' || !d.deck) return false;
      void modifierChoix('ordinateur', d.deck, 'Jouer contre l\'ordinateur', (id) => {
        allerA('ordinateur');
        if (raisonChoix(`mien:${id}`) === null) choix = `mien:${id}`;
        branche?.rerendre();
      }).then(() => branche?.rerendre());
      return true;
    case 'ordinateur-cote': cote = d.cote === '1' ? 1 : 0; branche?.rerendre(); return true;
    case 'ordinateur-niveau':
      if (NIVEAUX.includes(d.niveau as Niveau)) niveau = d.niveau as Niveau;
      branche?.rerendre();
      return true;
    case 'ordinateur-commencer': void commencer(); return true;
    case 'ordinateur-retour': erreur = null; retour(); return true;
    default: return false;
  }
}
