// « Jouer contre l'ordinateur » (demande de Julian du 15/12/2026) : choix du deck, du niveau et du mode Beta test,
// puis la partie, tout de suite sur le plateau. L'Ordinateur joue sur le serveur (src/serveur/ordinateur.ts) avec un
// deck de départ tiré au hasard, ou celui que le joueur lui donne (demande de Julian du 16/12/2026 : « choisir le deck
// que l'ordinateur va jouer pour tester des affiches » : un deck de départ ou un de ses decks, sans regarder sa
// collection) ; la partie ne rapporte pas d'écus. Style : ecrans.css.

import { echapper } from './carte.ts';
import { afficheDecks, ALEATOIRE, deckPourChoix, modifierChoix, raisonChoix, selecteurDeck } from './choix-deck.ts';
import type { ChoixDeck } from './choix-deck.ts';
import { allerA, bascule, cadre, plaqueBouton, retourCoin, titreCentre, titresBeta } from './ecrans.ts';
import { mesDecks } from './ma-collection.ts';
import { DECKS_DEPART } from '../moteur/decks-depart.ts';
import { MODE_BETA } from '../moteur/beta.ts';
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
// Valeur écrite en clair : ALEATOIRE vient de choix-deck.ts, qui importe ce fichier par ecrans.ts (import circulaire).
let choixOrdinateur: ChoixDeck = 'aleatoire';
let niveau: Niveau = 'normal';
/** Le côté de l'affiche dont le sélecteur est ouvert : 0, votre deck ; 1, celui de l'ordinateur. */
let cote: 0 | 1 = 0;
let beta = false;
let envoi = false;
let erreur: string | null = null;

let branche: { rerendre: () => void; ouvrirPartie: (s: { code: string; jeton: string; joueur: IdJoueur }) => void } | null = null;

/** Ce que main.ts fournit : redessiner la page, et ouvrir la partie créée. */
export function brancherOrdinateur(b: NonNullable<typeof branche>): void { branche = b; }

/** Le deck choisi, ou le premier jouable (ses decks, puis les decks de départ). */
function deckChoisi(): ChoixDeck | null {
  if (choix && raisonChoix(choix) === null) return choix;
  const tous = [...mesDecks().map((d) => `mien:${d.id}`), ...DECKS_DEPART.map((d) => `depart:${d.id}`)];
  return tous.find((c) => raisonChoix(c) === null) ?? null;
}

export function ecranOrdinateur(): string {
  const actuel = deckChoisi();
  return cadre('ordinateur', `<main class="ecran-contenu ordinateur">
    ${titreCentre('Jouer contre l\'ordinateur')}
    <section class="plaque ecran-panneau file-panneau choix">
      ${afficheDecks([{ cle: 'ordinateur', titre: 'Votre deck', choix: actuel }, { cle: 'ordinateur-adverse', titre: 'Deck de l\'ordinateur', choix: deckOrdinateur(), libre: true }], cote, 'ordinateur-cote')}
      ${cote === 0
        ? selecteurDeck({ cle: 'ordinateur', actuel })
        : `<p class="meta affiche-aide">Choisissez un deck précis pour tester une affiche : l'ordinateur peut jouer n'importe quel deck de départ ou un de vos decks, même si vous n'en avez pas les cartes.</p>
          ${selecteurDeck({ cle: 'ordinateur-adverse', actuel: deckOrdinateur(), libre: true })}`}
      <hr class="ecran-separateur">
      <h2 class="sur-titre" id="ordinateur-niveau">Niveau de l'ordinateur</h2>
      <div class="file-types" role="group" aria-labelledby="ordinateur-niveau">
        ${NIVEAUX.map((n) => `<button type="button" class="puce file-type" aria-pressed="${n === niveau}" data-action="ordinateur-niveau" data-niveau="${n}">${NOMS_NIVEAUX[n]}<span class="meta">${DESCRIPTIONS[n]}</span></button>`).join('')}
      </div>
      <div class="salon-reglage seul-beta">
        <span class="salon-reglage-texte"><span class="sur-titre">${echapper(MODE_BETA.nom)}</span><span class="meta">Jouer avec les règles à l'essai : ${echapper(titresBeta())}.</span></span>
        ${bascule(beta, MODE_BETA.nom, 'ordinateur-beta')}
      </div>
      <p class="meta file-regles">L'ordinateur ne voit ni votre main, ni votre deck, ni lequel de vos Empereurs est le vrai. Pas de chrono ; la partie ne rapporte pas d'écus et ne compte pas dans votre profil.</p>
      ${erreur ? `<p class="note erreur">${echapper(erreur)}</p>` : ''}
    </section>
    <div class="ecran-pied">${plaqueBouton('Retour', 'ordinateur-retour')}${plaqueBouton('Commencer la partie', 'ordinateur-commencer', { principal: true, desactive: !actuel || envoi })}</div>
  </main>`, { retour: retourCoin({ action: 'ordinateur-retour' }) });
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
    const r = await fetch('/api/ordinateur', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deck: deckPourChoix(deck), niveau, beta, ...(deckOrdinateur() === ALEATOIRE ? {} : { deckOrdinateur: deckPourChoix(deckOrdinateur()) }) }) });
    const donnees = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(donnees.erreur ?? `Erreur ${r.status}`);
    branche?.ouvrirPartie(donnees as { code: string; jeton: string; joueur: IdJoueur });
  } catch (err) {
    erreur = (err as Error).message;
  } finally {
    envoi = false;
    branche?.rerendre();
  }
}

/** Clics de l'écran ; vrai si le clic est traité ici. retour : revenir au menu. */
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
    case 'ordinateur-beta': beta = !beta; branche?.rerendre(); return true;
    case 'ordinateur-commencer': void commencer(); return true;
    case 'ordinateur-retour': erreur = null; retour(); return true;
    default: return false;
  }
}
