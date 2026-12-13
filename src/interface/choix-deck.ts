// Choix du deck avant une partie (salon, « Jouer seul ») : un des decks du joueur (« Mes decks », 6 au plus, gardés
// sur son compte) ou un des six decks de départ. Un deck ne se choisit que s'il est jouable : 60 cartes, toutes dans
// la collection du joueur (le serveur le vérifie aussi). Les autres sont grisés, avec la raison. Le deck libre de
// l'étape 4 a été retiré à l'étape 5 (demande de Julian du 13/12/2026), et plus rien n'est gardé dans le navigateur :
// les choix de « Jouer seul » ne durent que le temps de la visite.
// Ce fichier rend le sélecteur et traite ses clics ; main.ts envoie au serveur le deck choisi dans le salon.

import { MODELES, NOMS_DECKS } from '../moteur/cartes.ts';
import { DECKS_DEPART, deckDepart } from '../moteur/decks-depart.ts';
import { deckDeListe, diviniteDuDeck, etatDeck } from '../moteur/decks-joueur.ts';
import type { Deck, DeckConstruit } from '../moteur/types.ts';
import { echapper } from './carte.ts';
import { iconeDivinite } from './dessin.ts';
import { collectionChargee, manquesDepart, mesDecks, monDeck } from './ma-collection.ts';

/** Valeur d'un choix : « mien:<id> » (un deck du joueur) ou « depart:<id> » (un deck de départ). */
export type ChoixDeck = string;

const idMien = (choix: ChoixDeck): number | null => (choix.startsWith('mien:') ? Number(choix.slice(5)) : null);
const idDepart = (choix: ChoixDeck): string | null => (choix.startsWith('depart:') ? choix.slice(7) : null);

/** Pourquoi ce choix ne peut pas être joué (null : il peut l'être). */
export function raisonChoix(choix: ChoixDeck): string | null {
  const mien = idMien(choix);
  if (mien !== null) {
    const d = monDeck(mien);
    if (!d) return 'ce deck n\'existe plus';
    return etatDeck(d, collectionChargee()?.cartes ?? null).raison;
  }
  const dep = idDepart(choix);
  if (!dep || !DECKS_DEPART.some((d) => d.id === dep)) return 'deck inconnu';
  const manque = manquesDepart(dep);
  return manque ? `manque ${manque} carte${manque > 1 ? 's' : ''}` : null;
}

/** Tous les choix, dans l'ordre du sélecteur : ses decks, puis les decks de départ. */
const tousLesChoix = (): ChoixDeck[] => [...mesDecks().map((d) => `mien:${d.id}`), ...DECKS_DEPART.map((d) => `depart:${d.id}`)];

/** Le premier choix jouable (son deck de départ, le plus souvent). */
const premierJouable = (): ChoixDeck => tousLesChoix().find((c) => raisonChoix(c) === null) ?? `depart:${DECKS_DEPART[0]!.id}`;

/** Ce que le serveur attend pour ce choix. */
export function deckPourChoix(choix: ChoixDeck): { mien: number } | { depart: string } {
  const mien = idMien(choix);
  return mien !== null ? { mien } : { depart: idDepart(choix) ?? DECKS_DEPART[0]!.id };
}

/** Le deck complet de ce choix (pour « Jouer seul », où le moteur tourne dans le navigateur). */
export function deckComplet(choix: ChoixDeck): DeckConstruit {
  const mien = idMien(choix);
  const d = mien !== null ? monDeck(mien) : undefined;
  if (d) return deckDeListe(d, choix);
  const dep = idDepart(choix) ?? DECKS_DEPART[0]!.id;
  return { ...deckDepart(DECKS_DEPART.some((x) => x.id === dep) ? dep : DECKS_DEPART[0]!.id), ref: `depart:${dep}` };
}

/** Choix des deux decks de « Jouer seul », pour la visite : un choix devenu injouable revient au premier jouable. */
let seul: [ChoixDeck | null, ChoixDeck | null] = [null, null];
export const decksSeul = (): [ChoixDeck, ChoixDeck] => seul.map((c) => (c && raisonChoix(c) === null ? c : premierJouable())) as [ChoixDeck, ChoixDeck];

/** Le choix qui correspond à un deck d'une partie. */
export function choixDe(d: DeckConstruit | null | undefined): ChoixDeck | null {
  if (!d) return null;
  if (d.ref) return d.ref;
  const dep = DECKS_DEPART.find((x) => x.nom === d.nom);
  return dep ? `depart:${dep.id}` : null;
}

// ---------------------------------------------------------------- sélecteur

/**
 * Les decks proposés, en plaques : sceau de la divinité, nom, détail (archétype, nombre de cartes ou raison d'être
 * grisé). cle dit où le choix sert (« seul-0 », « seul-1 », « salon ») ; actuel est le choix en cours.
 */
export function selecteurDeck(o: { cle: string; actuel: ChoixDeck | null; desactive?: boolean }): string {
  const plaque = (choix: ChoixDeck, divinite: Deck, nom: string, detail: string, info: string) => {
    const raison = raisonChoix(choix);
    return `<button type="button" class="choix-deck-plaque deck-${divinite}${raison ? ' incomplet' : ''}"
      data-action="choisir-deck" data-cle="${o.cle}" data-deck="${choix}" aria-pressed="${o.actuel === choix}"${o.desactive || raison ? ' disabled' : ''}
      title="${echapper(raison ? `${info}\n\nCe deck ne peut pas être joué : ${raison}.` : info)}">
      ${iconeDivinite(divinite, undefined, undefined, 'choix-deck-sceau')}
      <span class="choix-deck-nom">${echapper(nom)}</span><span class="choix-deck-detail">${echapper(raison ?? detail)}</span>
    </button>`;
  };
  const miens = mesDecks().map((d) => {
    const empereur = MODELES.get(d.empereur ?? '')?.nom ?? 'sans Empereur';
    return plaque(`mien:${d.id}`, diviniteDuDeck(d), d.nom, `${empereur} · mon deck`, `Votre deck « ${d.nom} » (Empereur : ${empereur}).`);
  });
  const departs = DECKS_DEPART.map((d) => plaque(`depart:${d.id}`, d.divinite, d.nom, d.archetype ?? NOMS_DECKS[d.divinite], `${d.description ?? ''}${d.plan ? `\n\n${d.plan}` : ''}`));
  return `<div class="choix-deck" role="group">
    ${miens.length ? `<span class="choix-deck-groupe sur-titre">Mes decks</span>${miens.join('')}` : ''}
    <span class="choix-deck-groupe sur-titre">Decks de départ</span>${departs.join('')}
    ${miens.length ? '' : '<p class="meta choix-deck-aide">Composez vos propres decks depuis « Mes decks », au menu principal.</p>'}
  </div>`;
}

/**
 * Clics du sélecteur. Renvoie true si le clic est traité ici (« Jouer seul » ; rerendre est alors appelé), false
 * pour un choix du salon, que main.ts envoie au serveur.
 */
export function clicChoixDeck(el: HTMLElement, rerendre: () => void): boolean {
  const d = el.dataset;
  if (d.action !== 'choisir-deck' || !(d.cle ?? '').startsWith('seul-')) return false;
  seul[d.cle === 'seul-1' ? 1 : 0] = d.deck ?? null;
  rerendre();
  return true;
}
