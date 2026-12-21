// Choix du deck avant une partie (salon, « Jouer seul », « Trouver un adversaire ») : un des decks du joueur (« Mes decks », 6 au plus, gardés
// sur son compte) ou un des decks du jeu (de départ ou de référence). Un deck ne se choisit que s'il est jouable : 40 cartes, toutes dans
// la collection du joueur (le serveur le vérifie aussi). Les autres sont grisés, avec la raison. Le deck libre de
// l'étape 4 a été retiré à l'étape 5 (demande de Julian du 13/12/2026), et plus rien n'est gardé dans le navigateur :
// les choix de « Jouer seul » ne durent que le temps de la visite.
// Depuis le 13/12/2026 (demande de Julian), les decks y sont dessinés en piles de cartes, la liste du deck regardé est
// à côté, et « Modifier » ouvre l'éditeur de « Mes decks », qui ramène au choix avec ce deck (« Copier et modifier »
// pour un deck de départ, qui en fait d'abord une copie dans « Mes decks »).
// Ce fichier rend le sélecteur et traite ses clics ; main.ts envoie au serveur le deck choisi dans le salon.

import { MODELES, NOMS_DECKS } from '../moteur/cartes.ts';
import { DECKS_DU_JEU, deckDepart, empereurParDefaut } from '../moteur/decks-depart.ts';
import { deckDeListe, diviniteDuDeck, etatDeck } from '../moteur/decks-joueur.ts';
import type { ListeDeck } from '../moteur/decks-joueur.ts';
import type { Deck, DeckConstruit } from '../moteur/types.ts';
import { echapper } from './carte.ts';
import { familleEmpereur, jetonEmpereur } from './jetons.ts';
import { illustrationDe } from './illustrations.ts';
import { pileGabarit } from './gabarit-carte.ts';
import { nomsDivinites, partsDivinites, styleAnneau } from './couleurs-deck.ts';
import { allerA } from './ecrans.ts';
import { collectionChargee, manquesDepart, mesDecks, monDeck } from './ma-collection.ts';
import { copierDepart, installerApercu, listeEnLecture, modifierDepuisPartie } from './mes-decks.ts';

/** Valeur d'un choix : « mien:<id> » (un deck du joueur) ou « depart:<id> » (un deck de départ). */
export type ChoixDeck = string;

const idMien = (choix: ChoixDeck): number | null => (choix.startsWith('mien:') ? Number(choix.slice(5)) : null);
const idDepart = (choix: ChoixDeck): string | null => (choix.startsWith('depart:') ? choix.slice(7) : null);

/** Le choix « Aléatoire » (deck de l'Ordinateur tiré au hasard parmi les decks du jeu, de départ et de référence). */
export const ALEATOIRE = 'aleatoire';

/**
 * Pourquoi ce choix ne peut pas être joué (null : il peut l'être). libre : sans regarder la collection du joueur (le
 * deck de l'Ordinateur : il suffit d'un deck de 40 cartes avec un Empereur).
 */
export function raisonChoix(choix: ChoixDeck, libre = false): string | null {
  if (choix === ALEATOIRE) return libre ? null : 'deck inconnu';
  const mien = idMien(choix);
  if (mien !== null) {
    const d = monDeck(mien);
    if (!d) return 'ce deck n\'existe plus';
    return etatDeck(d, libre ? null : collectionChargee()?.cartes ?? null).raison;
  }
  const dep = idDepart(choix);
  if (!dep || !DECKS_DU_JEU.some((d) => d.id === dep)) return 'deck inconnu';
  if (libre) return null;
  const manque = manquesDepart(dep);
  return manque ? `manque ${manque} carte${manque > 1 ? 's' : ''}` : null;
}

/** Tous les choix, dans l'ordre du sélecteur : ses decks, puis les decks de départ, puis les decks de référence. */
export const tousLesChoix = (): ChoixDeck[] => [...mesDecks().map((d) => `mien:${d.id}`), ...DECKS_DU_JEU.map((d) => `depart:${d.id}`)];

/** Le premier choix jouable (son deck de départ, le plus souvent). */
export const premierJouable = (): ChoixDeck => tousLesChoix().find((c) => raisonChoix(c) === null) ?? `depart:${DECKS_DU_JEU[0]!.id}`;

/** Ce que le serveur attend pour ce choix. */
export function deckPourChoix(choix: ChoixDeck): { mien: number } | { depart: string } {
  const mien = idMien(choix);
  return mien !== null ? { mien } : { depart: idDepart(choix) ?? DECKS_DU_JEU[0]!.id };
}

/** Le deck complet de ce choix (pour « Jouer seul », où le moteur tourne dans le navigateur). */
export function deckComplet(choix: ChoixDeck): DeckConstruit {
  const mien = idMien(choix);
  const d = mien !== null ? monDeck(mien) : undefined;
  if (d) return deckDeListe(d, choix);
  const dep = idDepart(choix) ?? DECKS_DU_JEU[0]!.id;
  return { ...deckDepart(DECKS_DU_JEU.some((x) => x.id === dep) ? dep : DECKS_DU_JEU[0]!.id), ref: `depart:${dep}` };
}

/** Choix des deux decks de « Jouer seul », pour la visite : un choix devenu injouable revient au premier jouable. */
let seul: [ChoixDeck | null, ChoixDeck | null] = [null, null];
export const decksSeul = (): [ChoixDeck, ChoixDeck] => seul.map((c) => (c && raisonChoix(c) === null ? c : premierJouable())) as [ChoixDeck, ChoixDeck];

/** Le choix qui correspond à un deck d'une partie. */
export function choixDe(d: DeckConstruit | null | undefined): ChoixDeck | null {
  if (!d) return null;
  if (d.ref) return d.ref;
  const dep = DECKS_DU_JEU.find((x) => x.nom === d.nom);
  return dep ? `depart:${dep.id}` : null;
}

// ---------------------------------------------------------------- sélecteur

/** Le deck regardé dans chaque sélecteur (sa liste est à droite), et le message de chacun. */
const vus = new Map<string, ChoixDeck>();
const messages = new Map<string, string>();

/** La liste d'un choix : celle d'un deck du joueur, ou celle d'un deck du jeu (de départ ou de référence). */
export function listeDuChoix(choix: ChoixDeck): (ListeDeck & { divinite: Deck }) | null {
  const mien = idMien(choix);
  if (mien !== null) {
    const d = monDeck(mien);
    return d ? { nom: d.nom, empereur: d.empereur, cartes: { ...d.cartes }, divinite: diviniteDuDeck(d) } : null;
  }
  const dep = DECKS_DU_JEU.find((x) => x.id === idDepart(choix));
  return dep ? { nom: dep.nom, empereur: dep.empereur ?? empereurParDefaut(dep.divinite), cartes: Object.fromEntries(dep.cartes.map((c) => [c.id, c.n])), divinite: dep.divinite } : null;
}

/**
 * Les decks proposés, dessinés en piles de cartes (le dos de leur divinité, leur Empereur posé dessus), et à droite la
 * liste du deck regardé, avec « Modifier » (l'éditeur de « Mes decks », qui ramène ici avec ce deck). Un clic sur un
 * deck jouable le choisit ; un deck grisé ne se choisit pas, mais sa liste se lit. cle dit où le choix sert
 * (« seul-0 », « seul-1 », « salon », « file », « ordinateur », « ordinateur-adverse ») ; actuel est le choix en cours.
 * libre : le deck de l'Ordinateur (sans regarder la collection, sans « Modifier »), avec la pile « Aléatoire » en tête.
 */
export function selecteurDeck(o: { cle: string; actuel: ChoixDeck | null; desactive?: boolean; libre?: boolean }): string {
  installerApercu();
  const libre = !!o.libre;
  const lisible = (c: ChoixDeck | null | undefined): c is ChoixDeck => !!c && (listeDuChoix(c) !== null || (libre && c === ALEATOIRE));
  const vu = (() => {
    const v = vus.get(o.cle);
    return lisible(v) ? v : lisible(o.actuel) ? o.actuel : tousLesChoix()[0] ?? null;
  })();
  const pile = (choix: ChoixDeck, divinite: Deck | 'neutre', nom: string, detail: string, info: string, empereur: string | null) => {
    const raison = raisonChoix(choix, libre);
    const choisissable = !o.desactive && !raison;
    const m = empereur ? MODELES.get(empereur) : undefined;
    return `<button type="button" class="choix-deck-pile${divinite === 'neutre' ? '' : ` deck-${divinite}`}${raison ? ' incomplet' : ''}${vu === choix ? ' vu' : ''}"
      data-action="${choisissable ? 'choisir-deck' : 'voir-deck'}" data-cle="${o.cle}" data-deck="${choix}" aria-pressed="${o.actuel === choix}"
      title="${echapper(`${info}${raison ? `\n\nCe deck ne peut pas être joué : ${raison}.` : ''}`)}">
      <span class="choix-deck-dessin">${pileGabarit(divinite, '', 5)}
        ${divinite === 'neutre' ? '<span class="choix-deck-hasard" aria-hidden="true">?</span>' : ''}
        ${m ? `<span class="choix-deck-empereur" title="${echapper(`Empereur : ${m.nom}`)}">${jetonEmpereur({ cote: 'bas', famille: familleEmpereur(m.deck), atk: m.atk, pv: m.pv, illustration: illustrationDe(m.id) })}</span>` : ''}
        ${o.actuel === choix ? '<span class="choix-deck-coche" aria-hidden="true">✓</span>' : ''}</span>
      <span class="choix-deck-nom">${echapper(nom)}</span>
      <span class="choix-deck-detail">${echapper(raison ? `Grisé : ${raison}` : detail)}</span>
    </button>`;
  };
  const miens = mesDecks().map((d) => {
    const empereur = MODELES.get(d.empereur ?? '')?.nom ?? 'sans Empereur';
    return pile(`mien:${d.id}`, diviniteDuDeck(d), d.nom, empereur, `Votre deck « ${d.nom} » (Empereur : ${empereur}).`, d.empereur);
  });
  const duJeu = (d: (typeof DECKS_DU_JEU)[number]) => pile(`depart:${d.id}`, d.divinite, d.nom, d.archetype ?? NOMS_DECKS[d.divinite],
    `${d.description ?? ''}${d.plan ? `\n\n${d.plan}` : ''}`, d.empereur ?? empereurParDefaut(d.divinite));
  const departs = DECKS_DU_JEU.filter((d) => d.depart).map(duJeu);
  const references = DECKS_DU_JEU.filter((d) => !d.depart).map(duJeu);
  const hasard = libre ? `${pile(ALEATOIRE, 'neutre', 'Aléatoire', `Un des ${DECKS_DU_JEU.length} decks du jeu`, `L'ordinateur tire au hasard un des ${DECKS_DU_JEU.length} decks du jeu (de départ ou de référence).`, null)}` : '';
  return `<div class="choix-deck-cadre">
    <div class="choix-deck" role="group">
      ${miens.length ? `<span class="choix-deck-groupe sur-titre">Mes decks</span>${miens.join('')}` : ''}
      <span class="choix-deck-groupe sur-titre">Decks de départ</span>${hasard}${departs.join('')}
      ${references.length ? `<span class="choix-deck-groupe sur-titre" title="Des decks pour mesurer l'équilibrage : l'ordinateur les joue ; vous les copiez, et les jouez si vous en possédez toutes les cartes.">Decks de référence</span>${references.join('')}` : ''}
      ${miens.length || libre ? '' : '<p class="meta choix-deck-aide">Composez vos propres decks depuis « Collection », au menu principal, ou copiez un deck du jeu avec « Copier et modifier ».</p>'}
    </div>
    ${vu ? panneauListe(o.cle, vu, o.actuel, !!o.desactive, libre) : ''}
  </div>`;
}

/** Un côté de l'affiche : la clé de son sélecteur, son titre (« Vous », « Ordinateur »…) et son choix. */
/** La liste du deck regardé, à droite des piles. */
function panneauListe(cle: string, choix: ChoixDeck, actuel: ChoixDeck | null, desactive: boolean, libre = false): string {
  const raison = raisonChoix(choix, libre);
  const choisir = choix === actuel
    ? '<span class="choix-deck-etat meta">✓ Deck choisi</span>'
    : !desactive && !raison ? `<button type="button" class="bouton petit principal" data-action="choisir-deck" data-cle="${cle}" data-deck="${choix}">Choisir ce deck</button>` : '';
  if (choix === ALEATOIRE) {
    return `<aside class="choix-deck-liste plaque" aria-label="Deck aléatoire">
      <div class="choix-deck-liste-tete"><span class="sur-titre">Au hasard</span><h3 class="choix-deck-liste-nom">Aléatoire</h3></div>
      <p class="meta choix-deck-hasard-texte">L'ordinateur jouera un des ${DECKS_DU_JEU.length} decks du jeu (de départ ou de référence), tiré au hasard au début de la partie. Choisissez un deck précis pour tester une affiche.</p>
      <div class="choix-deck-liste-actions">${choisir}</div>
    </aside>`;
  }
  const l = listeDuChoix(choix)!;
  const mien = idMien(choix) !== null;
  const modifier = desactive || libre ? '' : `<button type="button" class="bouton petit" data-action="modifier-deck" data-cle="${cle}" data-deck="${choix}"
      title="${mien ? 'Ouvre ce deck dans l\'éditeur de « Mes decks » ; « Terminé » vous ramène ici.' : 'Copie ce deck dans « Mes decks » et l\'ouvre dans l\'éditeur ; « Terminé » vous ramène ici avec la copie.'}">${mien ? 'Modifier' : 'Copier et modifier'}</button>`;
  const message = messages.get(cle);
  return `<aside class="choix-deck-liste plaque deck-${l.divinite}" aria-label="Liste du deck ${echapper(l.nom)}">
    <div class="choix-deck-liste-tete">
      <span class="sur-titre">${mien ? 'Mon deck' : DECKS_DU_JEU.find((x) => x.id === idDepart(choix))?.depart ? 'Deck de départ' : 'Deck de référence'}</span>
      <h3 class="choix-deck-liste-nom">${echapper(l.nom)}</h3>
    </div>
    ${listeEnLecture(l, libre)}
    <div class="choix-deck-liste-actions">${choisir}${modifier}</div>
    ${message ? `<p class="choix-deck-message" role="status">${echapper(message)}</p>` : ''}
  </aside>`;
}

/**
 * Ouvre l'éditeur de « Mes decks » sur le deck de ce choix (un deck de départ est d'abord copié dans « Mes decks ») ;
 * « Terminé » appelle apres avec l'id du deck. avant est appelé juste avant de quitter l'écran (le salon y quitte la
 * partie). Une erreur (six decks déjà…) reste écrite sous la liste ; renvoie false dans ce cas.
 */
export async function modifierChoix(cle: string, choix: ChoixDeck, libelle: string, apres: (id: number) => void, avant?: () => void): Promise<boolean> {
  messages.delete(cle);
  let id = idMien(choix);
  if (id === null) {
    try { id = (await copierDepart(idDepart(choix) ?? '')).id; } catch (err) { messages.set(cle, (err as Error).message); return false; }
  }
  if (!monDeck(id)) { messages.set(cle, 'Ce deck n\'existe plus.'); return false; }
  vus.set(cle, `mien:${id}`);
  avant?.();
  allerA('mes-decks');
  modifierDepuisPartie(id, { libelle, aller: apres });
  return true;
}

/**
 * Clics du sélecteur. Renvoie true si le clic est traité ici (rerendre est alors appelé), false pour ce que d'autres
 * traitent : le choix du salon (main.ts l'envoie au serveur), celui de « Trouver un adversaire » (mise-en-relation.ts),
 * et « Modifier » dans le salon (main.ts quitte d'abord la partie) et dans « Trouver un adversaire ».
 */
export function clicChoixDeck(el: HTMLElement, rerendre: () => void): boolean {
  const d = el.dataset;
  const cle = d.cle ?? '';
  switch (d.action) {
    case 'voir-deck':
      if (d.deck) vus.set(cle, d.deck);
      messages.delete(cle);
      rerendre();
      return true;
    case 'choisir-deck':
      if (d.deck) vus.set(cle, d.deck);
      messages.delete(cle);
      if (!cle.startsWith('seul-')) return false;
      seul[cle === 'seul-1' ? 1 : 0] = d.deck ?? null;
      rerendre();
      return true;
    case 'modifier-deck': {
      if (!cle.startsWith('seul-') || !d.deck) return false;
      const k = cle === 'seul-1' ? 1 : 0;
      void modifierChoix(cle, d.deck, 'Jouer seul', (id) => {
        seul[k] = `mien:${id}`;
        allerA('jouer-seul');
        rerendre();
      }).then(rerendre);
      return true;
    }
    default: return false;
  }
}

// ---------------------------------------------------------------- liste compacte (revanche)

/**
 * Les decks du joueur puis ceux du jeu, en lignes compactes : le jeton de l'Empereur cerclé du camembert des
 * divinités du deck (couleurs-deck.ts), son nom, ses couleurs et son Empereur ; un deck injouable est grisé avec sa
 * raison. Sert au choix du deck de la revanche (demande de Julian du 21/12/2026), posé sur l'écran de fin.
 */
export function lignesDecksCompactes(o: { actuel: ChoixDeck | null; action: string; cle: string }): string {
  const groupes: [string, ChoixDeck[]][] = [
    ['Mes decks', mesDecks().map((d) => `mien:${d.id}`)],
    ['Decks de départ', DECKS_DU_JEU.filter((d) => d.depart).map((d) => `depart:${d.id}`)],
    ['Decks de référence', DECKS_DU_JEU.filter((d) => !d.depart).map((d) => `depart:${d.id}`)],
  ];
  const ligne = (c: ChoixDeck) => {
    const l = listeDuChoix(c);
    if (!l) return '';
    const raison = raisonChoix(c);
    const image = illustrationDe(l.empereur);
    const empereur = l.empereur ? MODELES.get(l.empereur)?.nom ?? '' : '';
    const sous = raison ? `Grisé : ${raison}` : [nomsDivinites(partsDivinites(l)), empereur].filter(Boolean).join(' · ');
    return `<button type="button" class="cdc-ligne${c === o.actuel ? ' on' : ''}${raison ? ' off' : ''}"${raison ? ' disabled' : ` data-action="${o.action}"`} data-cle="${o.cle}" data-deck="${c}"><span class="cdc-anneau" style="${styleAnneau(l)}"><span class="cdc-jeton"${image ? ` style="background-image:url('${image}')"` : ''}></span></span><span class="cdc-n"><b>${echapper(l.nom)}</b><small>${echapper(sous)}</small></span>${c === o.actuel ? '<i class="cdc-coche" aria-hidden="true">✓</i>' : ''}</button>`;
  };
  return groupes.filter(([, l]) => l.length).map(([titre, l]) => `<p class="cdc-groupe">${titre}</p>${l.map(ligne).join('')}`).join('');
}
