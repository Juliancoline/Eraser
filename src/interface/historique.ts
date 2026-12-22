// Historique des dernières parties d'un joueur (22/12/2026, demande de Julian : « l'historique des 10 dernières
// parties » dans le profil), lu dans son profil (GET /api/profil) : fiche d'un joueur (mise-en-relation.ts) et « Mon
// compte » (compte.ts). Les Empereurs ne sont envoyés par le serveur que pour son propre profil.

import { MODELES } from '../moteur/cartes.ts';
import type { LigneHistorique } from '../serveur/profils.ts';
import { echapper } from './carte.ts';

const ISSUES = { victoire: 'Victoire', defaite: 'Défaite', nulle: 'Nulle' } as const;

const nomEmpereur = (id: string | null | undefined) => (id ? (MODELES.get(id)?.nom ?? '?').split(' - ')[0]!.trim() : '?');

/** Comment la partie a fini, vue du joueur, puis sa durée. */
function detail(l: LigneHistorique): string {
  const morceaux: string[] = [];
  if (l.fin === 'abandon') morceaux.push(l.issue === 'victoire' ? 'adversaire parti' : 'abandon');
  else if (l.fin === 'temps') morceaux.push(l.issue === 'victoire' ? 'adversaire au chrono' : 'perdue au chrono');
  else if (l.fin === 'effet') morceaux.push('effet d\'une carte');
  if (l.tours) morceaux.push(`${l.tours} tour${l.tours > 1 ? 's' : ''}`);
  return morceaux.join(' · ');
}

/** La liste des dernières parties (vide : une phrase). */
export function historiqueHtml(h: readonly LigneHistorique[] | undefined): string {
  if (!h?.length) return '<p class="historique-vide">Aucune partie terminée pour l\'instant.</p>';
  return `<ol class="historique">${h.map((l) => {
    const adversaire = l.ordinateur ? `Ordinateur (${l.ordinateur})` : l.adversaire ?? 'Compte supprimé';
    const empereurs = l.empereur !== undefined ? `${nomEmpereur(l.empereur)} contre ${nomEmpereur(l.empereurAdverse)}` : '';
    const decks = l.deck !== undefined ? [l.deck, l.deckAdverse].map((d) => d ?? '?').join(' contre ') : '';
    const quand = new Date(l.le);
    const titre = [`${ISSUES[l.issue]} contre ${adversaire}`, l.trouvee ? 'partie trouvée par « Trouver un adversaire »' : '',
      empereurs ? `Empereurs : ${empereurs}` : '', decks ? `Decks : ${decks}` : '', quand.toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })]
      .filter(Boolean).join('\n');
    return `<li class="h-${l.issue}" title="${echapper(titre)}"><b>${ISSUES[l.issue]}</b><span class="h-adv">${echapper(adversaire)}${empereurs ? `<small>${echapper(empereurs)}</small>` : ''}</span><span class="h-det">${echapper(detail(l))}</span><time datetime="${echapper(l.le)}">${quand.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</time></li>`;
  }).join('')}</ol>`;
}
