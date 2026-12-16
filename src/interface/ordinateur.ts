// « Jouer contre l'ordinateur » (demande de Julian du 15/12/2026) : choix du deck, du niveau et du mode Beta test,
// puis la partie, tout de suite sur le plateau. L'Ordinateur joue sur le serveur (src/serveur/ordinateur.ts) avec un
// deck de départ tiré au hasard ; la partie ne rapporte pas d'écus. Style : ecrans.css.

import { echapper } from './carte.ts';
import { deckPourChoix, modifierChoix, raisonChoix, selecteurDeck } from './choix-deck.ts';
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
let niveau: Niveau = 'normal';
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
      <h2 class="sur-titre">Votre deck</h2>
      ${selecteurDeck({ cle: 'ordinateur', actuel })}
      <hr class="ecran-separateur">
      <h2 class="sur-titre" id="ordinateur-niveau">Niveau de l'ordinateur</h2>
      <div class="file-types" role="group" aria-labelledby="ordinateur-niveau">
        ${NIVEAUX.map((n) => `<button type="button" class="puce file-type" aria-pressed="${n === niveau}" data-action="ordinateur-niveau" data-niveau="${n}">${NOMS_NIVEAUX[n]}<span class="meta">${DESCRIPTIONS[n]}</span></button>`).join('')}
      </div>
      <div class="salon-reglage seul-beta">
        <span class="salon-reglage-texte"><span class="sur-titre">${echapper(MODE_BETA.nom)}</span><span class="meta">Jouer avec les règles à l'essai : ${echapper(titresBeta())}.</span></span>
        ${bascule(beta, MODE_BETA.nom, 'ordinateur-beta')}
      </div>
      <p class="meta file-regles">L'ordinateur joue un des onze decks de départ, tiré au hasard. Il ne voit ni votre main, ni votre deck, ni lequel de vos Empereurs est le vrai. Pas de chrono ; la partie ne rapporte pas d'écus et ne compte pas dans votre profil.</p>
      ${erreur ? `<p class="note erreur">${echapper(erreur)}</p>` : ''}
    </section>
    <div class="ecran-pied">${plaqueBouton('Retour', 'ordinateur-retour')}${plaqueBouton('Commencer la partie', 'ordinateur-commencer', { principal: true, desactive: !actuel || envoi })}</div>
  </main>`, { retour: retourCoin({ action: 'ordinateur-retour' }) });
}

async function commencer(): Promise<void> {
  const deck = deckChoisi();
  if (!deck || envoi) return;
  envoi = true;
  erreur = null;
  branche?.rerendre();
  try {
    const r = await fetch('/api/ordinateur', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deck: deckPourChoix(deck), niveau, beta }) });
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
