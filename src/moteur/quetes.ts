// Quêtes (demande de Julian du 12/12/2026). Une quête demande de jouer certaines cartes au cours de la partie ; elle
// reste cachée jusqu'à ce qu'une de ses cartes révélatrices soit jouée, apparaît alors aux deux joueurs avec ce qu'il
// reste à jouer, et donne ses cartes Récompense à celui qui la termine. Les quêtes sont écrites par Julian dans
// l'atelier et exportées dans data/quetes.json ; rien n'est écrit ici en dur.

import quetes from '../../data/quetes.json' with { type: 'json' };

import { MODELES } from './cartes.ts';
import { prendreEnMain } from './derive.ts';
import type { Carte, Etat, EtatQuete, Evenement, IdJoueur } from './types.ts';

export interface ModeleQuete {
  id: string;
  nom: string;
  /** Texte libre écrit par Julian (ambiance ou précision), affiché sous le nom. */
  texte: string;
  /** Cartes à jouer depuis la main ; « revele » : jouer cette carte fait apparaître la quête. */
  cartes: { modele: string; revele: boolean }[];
  /** Cartes Récompense données à celui qui termine la quête. */
  recompenses: string[];
}

interface QueteExport {
  id?: string; nom?: string; texte?: string; condition?: string;
  cartes?: { id?: string; revele?: boolean }[];
  recompenses?: { id?: string }[];
}

/**
 * Une quête n'est suivie par le jeu que s'il sait la vérifier : au moins une carte à jouer, toutes connues, au moins
 * une carte Récompense, toutes connues, et aucune condition en texte libre. Les autres sont ignorées
 * (outils/verifier-effets.mjs les signale).
 */
function lireQuete(q: QueteExport): ModeleQuete | null {
  const cartes = (q.cartes ?? []).map((c) => ({ modele: String(c.id ?? ''), revele: c.revele !== false }));
  const recompenses = (q.recompenses ?? []).map((r) => String(r.id ?? ''));
  if (!q.id || !cartes.length || !recompenses.length || (q.condition ?? '').trim()) return null;
  if (!cartes.every((c) => MODELES.get(c.modele)?.recompense === false)) return null;
  if (!recompenses.every((id) => MODELES.get(id)?.recompense === true)) return null;
  // Une même carte citée deux fois ne compte qu'une fois.
  const uniques = cartes.filter((c, i) => cartes.findIndex((d) => d.modele === c.modele) === i);
  return { id: q.id, nom: (q.nom ?? '').trim() || q.id, texte: (q.texte ?? '').trim(), cartes: uniques, recompenses };
}

export const QUETES: ReadonlyMap<string, ModeleQuete> = new Map(
  (quetes as unknown as QueteExport[]).map(lireQuete).filter((q): q is ModeleQuete => !!q).map((q) => [q.id, q] as const),
);

const neuve = (): EtatQuete => ({ revelee: false, jouees: [[], []], terminee: [false, false] });

/** Cartes de la quête que ce joueur a déjà jouées (quêtes communes : jouées par l'un ou l'autre). */
export function cartesJouees(e: Etat, q: ModeleQuete, j: IdJoueur): string[] {
  const etat = e.quetes?.[q.id];
  if (!etat) return [];
  return e.options.quetes === 'commune' ? [...new Set([...etat.jouees[0], ...etat.jouees[1]])] : etat.jouees[j];
}

/**
 * Une carte vient d'être jouée depuis la main : elle fait avancer les quêtes qui la demandent. Une quête terminée met
 * ses cartes Récompense dans la main du joueur (une seule fois par joueur ; une seule fois par partie si les quêtes
 * sont communes). Tant qu'une quête n'est pas apparue, son avancement reste secret : aucun événement n'en parle.
 */
export function avancerQuetes(e: Etat, j: IdJoueur, modele: string, ev: Evenement[]): void {
  if (!e.options.quetes) return;
  for (const q of QUETES.values()) {
    const demandee = q.cartes.find((c) => c.modele === modele);
    if (!demandee) continue;
    const etat = (e.quetes ??= {})[q.id] ??= neuve();
    const commune = e.options.quetes === 'commune';
    if (commune ? etat.terminee.some(Boolean) : etat.terminee[j]) continue;
    const nouvelle = !cartesJouees(e, q, j).includes(modele);
    if (!etat.jouees[j].includes(modele)) etat.jouees[j].push(modele);
    if (!etat.revelee && demandee.revele) {
      etat.revelee = true;
      ev.push({ type: 'quete_revelee', joueur: j, quete: q.id });
    }
    if (nouvelle && etat.revelee) ev.push({ type: 'quete_avancee', joueur: j, quete: q.id, modele });
    const jouees = cartesJouees(e, q, j);
    if (!q.cartes.every((c) => jouees.includes(c.modele))) continue;
    etat.terminee[j] = true;
    // Une quête terminée est toujours montrée, même si aucune de ses cartes ne la faisait apparaître.
    etat.revelee = true;
    const cartes: Carte[] = q.recompenses.map((id) => ({ uid: `c${e.prochainUid++}`, modele: id }));
    // Main pleine (option mainPleineDetruite) : la carte Récompense est détruite, comme toute carte qui arrive en main.
    ev.push({ type: 'quete_terminee', joueur: j, quete: q.id, cartes });
    for (const c of cartes) prendreEnMain(e, j, c, ev, 'quete');
  }
}
