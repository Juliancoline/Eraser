// Outils communs aux simulations : hasard propre à l'IA et partie vide pour les batailles d'armées.

import { MODELES } from '../moteur/cartes.ts';
import { suivant } from '../moteur/hasard.ts';
import { ciblesBatiments, ciblesPions } from '../moteur/geometrie.ts';
import { creerPartie, deplacementsPossibles } from '../moteur/partie.ts';
import type { Action, Carte, Deck, Etat, IdJoueur } from '../moteur/types.ts';

/** Générateur aléatoire à graine propre à la simulation (le hasard de la partie reste celui de l'état). */
export function creerAlea(graine: number): () => number {
  let etatAlea = graine >>> 0;
  return () => { const [v, n] = suivant(etatAlea); etatAlea = n; return v; };
}

/** Partie de simulation : decks et mains vides, en phase de combat, le joueur 0 commence. */
export function partieDeSimulation(graine: number): Etat {
  // Tour par phases : l'IA joue ses déplacements et attaques, puis passe ; l'ordre libre n'y change rien.
  // La partie demande un deck à chaque joueur : un deck libre d'une carte, vidé aussitôt. Sans fatigue : ces decks
  // vides ne sont qu'un artifice (la fatigue croissante du 16/12/2026 blesserait toute l'armée).
  const deck = { cartes: ['universelles-mercenaire'], divinite: 'filitus' as const, libre: true };
  const e = creerPartie({ graine, options: { premierJoueur: 0, tourLibre: false, decksConstruits: [deck, deck], fatigue: 0 } });
  e.construits.piles = [[], []];
  e.joueurs.forEach((j) => { j.main = []; });
  e.phase = 'combat';
  return e;
}

/**
 * Cartes qu'une IA rend au mulligan. Les faveurs viennent des bâtiments et, depuis le 15/12/2026, de 1 faveur de la
 * divinité de l'Empereur par tour (`divinite`, null sans cette faveur). Avec un bâtiment à poser tout de suite, les
 * cartes trop chères pour les premiers tours (plus de 4 en tout) repartent. Sans bâtiment mais avec la faveur de
 * l'Empereur, repartent celles qu'elle ne paiera pas dans les 3 premiers tours (autre divinité, ou plus de 3 faveurs).
 * Sans l'une ni l'autre, la main ne jouerait rien et se remplirait jusqu'à détruire ses pioches : elle ne garde que ses
 * 2 cartes les moins chères.
 */
export function cartesAuMulligan(main: readonly Carte[], divinite: Deck | null = null): Carte[] {
  const cout = (id: string) => { const m = MODELES.get(id)!; return m.coutDollars + Object.values(m.coutFaveurs).reduce<number>((t, v) => t + (typeof v === 'number' ? v : 2), 0); };
  const producteur = (id: string) => { const m = MODELES.get(id)!; return m.categorie === 'Bâtiment' && m.coutDollars <= 3 && !Object.keys(m.coutFaveurs).length; };
  if (main.some((c) => producteur(c.modele))) return main.filter((c) => cout(c.modele) > 4);
  if (divinite) {
    const bientot = (id: string) => {
      const m = MODELES.get(id)!;
      return m.coutDollars <= 3 && Object.entries(m.coutFaveurs).every(([d, v]) => d === divinite && typeof v === 'number' && v <= 3);
    };
    return main.filter((c) => !bientot(c.modele));
  }
  const gardees = new Set([...main].sort((a, b) => cout(a.modele) - cout(b.modele)).slice(0, 2).map((c) => c.uid));
  return main.filter((c) => !gardees.has(c.uid));
}

// ---------------------------------------------------------------- ménager son deck

/** Cartes qui restent dans un deck de 40 après la main de départ : une pioche en plus n'y coûte presque rien. */
const DECK_LARGE = 33;

/**
 * Ce que valent, pour la note d'une position, les cartes qui restent dans le deck de `j` (29/12/2026, demande de Julian :
 * « corrige l'IA »). Chaque carte est un tour de vie avant la fatigue, qui tue en quatre ou cinq tours (1, 2, 4, 8…
 * dégâts à tous ses pions et Empereurs). Les deux IA comptaient les cartes en main et rien pour celles du deck : piocher
 * leur paraissait toujours bon, et plus d'une partie sur quatre finissait par la fatigue. La dernière carte du deck vaut
 * `carte`, chaque carte au-dessus un peu moins, jusqu'à rien au-delà de DECK_LARGE. Le nombre de cartes de chaque deck
 * se voit : l'Ordinateur ne triche pas en le lisant. Rien dans une partie sans fatigue.
 */
export function valeurDuDeck(e: Etat, j: IdJoueur, carte: number): number {
  if (!e.options.fatigue) return 0;
  const n = Math.min(e.construits.piles[j].length, DECK_LARGE);
  // Somme de carte × (1 − (i − 1) / DECK_LARGE), pour i de 1 à n.
  return carte * (n - (n * (n - 1)) / (2 * DECK_LARGE));
}

// ---------------------------------------------------------------- avancer malgré tout

const ecart = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

/**
 * Déplacements qui rapprochent un pion de `j` (pas un Empereur, ni un pion sans ATK) de l'Empereur adverse le plus
 * proche : les deux meilleurs de chaque pion, les plus grands pas d'abord (16/12/2026 : l'IA ne doit plus rester des
 * tours entiers sans bouger).
 */
export function avancees(e: Etat, j: IdJoueur, max = 12): (Action & { type: 'deplacer' })[] {
  const empereurs = e.pions.filter((p) => p.empereur && p.proprietaire !== j);
  if (!empereurs.length) return [];
  const proche = (c: { x: number; y: number }) => Math.min(...empereurs.map((q) => ecart(c, q)));
  const liste: { a: Action & { type: 'deplacer' }; gain: number }[] = [];
  for (const p of e.pions) {
    if (p.proprietaire !== j || p.empereur || p.atk <= 0 || p.deplacement.cases === 0 || e.pionsDeplaces.includes(p.uid)) continue;
    let possibles: { x: number; y: number }[];
    try { possibles = deplacementsPossibles(e, p.uid); } catch { continue; }
    const ici = proche(p);
    const siens = possibles.map((vers) => ({ a: { type: 'deplacer' as const, joueur: j, pion: p.uid, vers }, gain: ici - proche(vers) }))
      .filter((d) => d.gain > 0).sort((a, b) => b.gain - a.gain).slice(0, 2);
    liste.push(...siens);
  }
  return liste.sort((a, b) => b.gain - a.gain).slice(0, max).map((d) => d.a);
}

/**
 * Le pion `uid` de `j`, dans la position `s`, est-il perdu pour rien ? Éliminé (piège…), ou à la merci de l'adversaire
 * (ses menaces le tuent) sans rien menacer lui-même depuis sa case.
 */
export function sacrifieSansContrepartie(
  s: Etat, j: IdJoueur, uid: string,
  menaces: (e: Etat, camp: IdJoueur) => Map<string, { degats: number; tireurs: number }>,
): boolean {
  const p = s.pions.find((x) => x.uid === uid);
  if (!p) return true;
  const m = menaces(s, j === 0 ? 1 : 0).get(uid);
  if (!m || m.degats < p.pv || (p.motsCles.includes('Bouclier') && m.tireurs === 1)) return false;
  try { return !ciblesPions(s, p).length && !ciblesBatiments(s, p).length; } catch { return true; }
}
