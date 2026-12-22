// Le monde de l'IA (adversaire « Ordinateur », 15/12/2026) : une copie de la partie où tout ce que le joueur ne voit pas
// est remplacé par une supposition. L'IA ne réfléchit que dans ce monde : elle essaie ses coups avec le vrai moteur,
// sans jamais regarder ce qu'un joueur humain ne verrait pas à sa place (même liste que vue.ts) :
// - la main et le deck adverses : des cartes neutres, en même nombre (sauf main révélée par un effet) ;
// - l'ordre de son propre deck : mélangé (elle en connaît la liste, pas l'ordre) ;
// - les pièges adverses : retirés (sauf si un effet les lui montre) ;
// - le vrai Empereur adverse : aucun des Empereurs adverses n'est « vrai » dans le monde ; ce que l'IA en sait est une
//   probabilité (croyance), dont la note tient compte ;
// - le vrai et le faux Leopold adverses : tirés au hasard ;
// - un pion adverse sous un ciel cendré : un pion quelconque de 2 ATK et 3 PV, sans capacité ;
// - le hasard de la partie : un autre dé (elle ne prévoit pas les tirages).

import { copieProfonde } from '../moteur/partie.ts';
import { lireMouvement } from '../moteur/notation.ts';
import { auras, cacheA } from '../moteur/derive.ts';
import type { Carte, Etat, IdJoueur, Pion } from '../moteur/types.ts';

/** Carte neutre qui tient la place d'une carte inconnue (main ou deck adverses). */
export const CARTE_INCONNUE = 'universelles-mercenaire';

export const autre = (j: IdJoueur): IdJoueur => (j === 0 ? 1 : 0);

/** Le joueur voit-il les pièges adverses (aura voir_pieges) ? Même règle que vue.ts. */
function voitPieges(e: Etat, moi: IdJoueur): boolean {
  return auras(e, 'voir_pieges').some((a) => a.porteur.proprietaire === moi);
}

/** La main de `j` est-elle montrée à son adversaire (aura reveler_main) ? Même règle que vue.ts. */
function mainMontree(e: Etat, j: IdJoueur): boolean {
  return auras(e, 'reveler_main').some((a) => (a.b.joueur === 'adversaire' ? a.porteur.proprietaire !== j : a.porteur.proprietaire === j));
}

/**
 * Probabilité, pour le joueur `j`, que chacun des Empereurs encore en jeu soit le vrai : les siens sont connus (1 ou 0) ;
 * ceux de l'adversaire valent autant les uns que les autres, sauf s'il n'en reste qu'un ou que le vrai a été révélé
 * (Vérité nue). Les Empereurs éliminés gardent la valeur qu'ils avaient (la note s'en sert : en éliminer un qui avait
 * une chance d'être le vrai, c'est avoir cette chance d'avoir gagné).
 */
export function croyances(e: Etat, j: IdJoueur, anciennes?: Map<string, number>): Map<string, number> {
  const r = new Map(anciennes ?? []);
  for (const camp of [0, 1] as IdJoueur[]) {
    const emp = e.pions.filter((p) => p.empereur && p.proprietaire === camp);
    const connu = camp === j || e.empereurRevele?.[camp] || emp.length <= 1;
    // Un Empereur adverse sous un ciel cendré n'est qu'un pion caché : pas de croyance sur lui (le nombre d'Empereurs en
    // jeu, lui, se sait).
    for (const p of emp) if (camp === j || !cacheA(e, p, j)) r.set(p.uid, connu ? (p.empereur === 'vrai' || emp.length === 1 ? 1 : 0) : 1 / emp.length);
  }
  return r;
}

/** Les mêmes croyances, vues par l'adversaire de `j` : il ignore lequel des Empereurs de `j` est le vrai. */
export function croyancesAdverses(e: Etat, j: IdJoueur, miennes: Map<string, number>): Map<string, number> {
  const r = new Map(miennes);
  const emp = e.pions.filter((p) => p.empereur && p.proprietaire === j);
  const connu = e.empereurRevele?.[j] || emp.length <= 1;
  for (const p of emp) r.set(p.uid, connu ? (p.empereur === 'vrai' || emp.length === 1 ? 1 : 0) : 1 / emp.length);
  return r;
}

/** Déplacement et portée supposés d'un pion caché : ceux d'un Guerrier. */
const DEPLACEMENT_SUPPOSE = lireMouvement('2 H V');
const PORTEE_SUPPOSEE = lireMouvement('1 H V');

/**
 * Pion adverse caché (ciel cendré) : sa place et sa largeur restent, le reste est supposé, comme pour un joueur qui
 * ne voit qu'un nuage (vue.ts) : ce n'est pas un Empereur, ni un double de Leopold, et il se déplace et frappe comme un
 * Guerrier (il gardait son vrai déplacement, sa vraie portée et sa qualité d'Empereur : l'Ordinateur savait où était un
 * Empereur caché, relecture du 22/12/2026).
 */
function pionSuppose(p: Pion): Pion {
  const { double: _d, ...reste } = p;
  return {
    ...reste, modele: CARTE_INCONNUE, nom: 'Pion caché', atk: 2, pv: 3, pvMax: 3, motsCles: [], types: [], carte: null, silence: true,
    empereur: null, leurre: false, deplacement: DEPLACEMENT_SUPPOSE, portee: PORTEE_SUPPOSEE,
    base: { ...p.base, atk: 2, pvMax: 3, motsCles: [], types: [], deplacement: DEPLACEMENT_SUPPOSE, portee: PORTEE_SUPPOSEE },
  };
}

/** Le monde du joueur `j` : la partie telle qu'il peut la supposer (voir en tête du fichier). `alea` rend un nombre de [0, 1[. */
export function mondePour(e: Etat, j: IdJoueur, alea: () => number): Etat {
  const w: Etat = copieProfonde({ ...e, historique: [] });
  const adv = autre(j);
  w.hasard = Math.floor(alea() * 2 ** 32) >>> 0;
  const neutres = (cartes: Carte[]) => cartes.map((c) => ({ uid: c.uid, modele: CARTE_INCONNUE }));
  if (!mainMontree(e, adv)) w.joueurs[adv].main = neutres(w.joueurs[adv].main);
  w.construits.piles[adv] = neutres(w.construits.piles[adv]);
  // La liste du deck adverse, gardée dans les options de la partie : vidée (le moteur ne la lit qu'à la création).
  const listes = w.options.decksConstruits;
  if (listes?.[adv]) {
    const copie = [...listes] as typeof listes;
    copie[adv] = { ...listes[adv]!, cartes: [] };
    w.options = { ...w.options, decksConstruits: copie };
  }
  if (w.pioche && w.pioche.joueur === adv) w.pioche.cartes = neutres(w.pioche.cartes);
  // Son propre deck : mélangé.
  const pile = w.construits.piles[j];
  for (let i = pile.length - 1; i > 0; i--) {
    const k = Math.floor(alea() * (i + 1));
    [pile[i], pile[k]] = [pile[k]!, pile[i]!];
  }
  if (!voitPieges(e, j)) w.pieges = w.pieges.filter((p) => p.proprietaire === j);
  // Empereurs adverses : aucun n'est le vrai, tant que l'IA ne peut pas le savoir.
  const empAdv = w.pions.filter((p) => p.empereur && p.proprietaire === adv);
  if (!e.empereurRevele?.[adv] && empAdv.length > 1) for (const p of empAdv) p.empereur = 'faux';
  // Paires de Leopold adverses : le faux est tiré au hasard.
  for (const p of w.pions) {
    if (p.proprietaire !== adv || !p.double || p.uid > p.double) continue;
    const q = w.pions.find((x) => x.uid === p.double);
    if (!q) continue;
    const pFaux = alea() < 0.5;
    p.leurre = pFaux; q.leurre = !pFaux;
  }
  w.pions = w.pions.map((p) => (cacheA(e, e.pions.find((x) => x.uid === p.uid) ?? p, j) ? pionSuppose(p) : p));
  return w;
}
