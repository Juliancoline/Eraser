// Profils des joueurs (étape 7, 13/12/2026 ; demande de Julian : « si on clique sur son pseudo, on peut voir nombre de
// parties, et des informations générique de son profil ») : le résultat de chaque partie en ligne entre deux comptes
// (table resultats, migration 6 de base.ts), et ce qu'un joueur peut voir du profil d'un autre. Jamais l'adresse
// e-mail. La cote viendra avec les parties classées : null en attendant (« Non classé »).
// Historique (22/12/2026, demande de Julian : « Rajoute pour les joueurs, dans leurs profils, l'historique des 10
// dernières parties ») : les 10 dernières parties terminées du joueur, parties contre l'ordinateur comprises (elles
// n'entrent pas dans les chiffres). Les Empereurs et les decks n'y sont montrés qu'au joueur lui-même : un adversaire
// qui ouvrirait sa fiche avant la partie y lirait ses derniers decks, que la partie en ligne cache jusqu'à la fin.

import type { Sql } from './base.ts';
import type { FaconFin, FinDePartie } from './boutique.ts';
import { NOMS_NIVEAUX } from '../ia/niveaux.ts';
import type { Niveau } from '../ia/niveaux.ts';
import { lirePseudo } from './comptes.ts';
import { ErreurAcces } from './parties.ts';

export interface Profil {
  pseudo: string;
  inscritLe: string;
  parties: number;
  victoires: number;
  defaites: number;
  nulles: number;
  /** Parties trouvées par la file d'attente, parmi elles. */
  trouvees: number;
  /** Date de la dernière partie terminée (null : aucune). */
  derniereLe: string | null;
  /** Cote du classement : null tant que les parties classées n'existent pas (« Non classé »). */
  cote: null;
  /** Les dernières parties terminées, la plus récente d'abord (HISTORIQUE parties au plus). */
  historique: LigneHistorique[];
}

export interface LigneHistorique {
  le: string;
  issue: Issue;
  /** Pseudo de l'adversaire (null : compte supprimé, ou l'Ordinateur). */
  adversaire: string | null;
  /** Contre l'ordinateur : son niveau, en clair (« Normal »). */
  ordinateur: string | null;
  trouvee: boolean;
  /** Tours affichés (un tour = les deux joueurs ont joué) ; null pour un résultat noté avant le 22/12/2026. */
  tours: number | null;
  fin: FaconFin | null;
  /** Seulement sur sa propre fiche : son Empereur et son deck, et ceux de l'adversaire. */
  empereur?: string | null;
  deck?: string | null;
  empereurAdverse?: string | null;
  deckAdverse?: string | null;
}

/** Nombre de parties de l'historique d'un profil. */
export const HISTORIQUE = 10;

type Issue = 'victoire' | 'defaite' | 'nulle';

export class Profils {
  private readonly sql: Sql;

  constructor(sql: Sql) {
    this.sql = sql;
  }

  /**
   * Une partie en ligne vient de se terminer : son résultat est noté pour chacun des deux comptes, ou pour le joueur
   * seul contre l'ordinateur (pour son historique). Une partie en bac à sable, dont un siège n'a ni compte ni Ordinateur,
   * ou avec le même compte aux deux sièges, ne compte pas.
   */
  async enregistrer(fin: FinDePartie): Promise<void> {
    const [a, b] = fin.comptes;
    if (fin.bacASable || (a !== null && a === b)) return;
    const ordi = fin.ordinateur ?? null;
    for (const siege of [0, 1] as const) {
      const compteId = fin.comptes[siege];
      const autre = siege === 0 ? 1 : 0;
      if (compteId === null || (fin.comptes[autre] === null && ordi?.joueur !== autre)) continue;
      const issue: Issue = fin.vainqueur === null ? 'nulle' : fin.vainqueur === siege ? 'victoire' : 'defaite';
      await this.sql.requete(
        `INSERT INTO resultats (compte_id, partie, issue, adversaire_id, trouvee, code, tours, fin, ordinateur, empereur, empereur_adverse, deck, deck_adverse)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         ON CONFLICT (compte_id, partie) DO NOTHING`,
        [compteId, fin.cle, issue, fin.comptes[autre], fin.trouvee, fin.code, fin.tours, fin.fin ?? null, ordi ? ordi.niveau : null,
          fin.empereurs?.[siege] ?? null, fin.empereurs?.[autre] ?? null, fin.decks?.[siege] ?? null, fin.decks?.[autre] ?? null]);
    }
  }

  /**
   * Le profil public d'un joueur, par son pseudo (accents et majuscules ignorés). lecteur : le compte qui le lit (il
   * voit ses propres Empereurs et decks dans son historique, jamais ceux d'un autre).
   */
  async lire(pseudoBrut: unknown, lecteur: number | null = null): Promise<Profil> {
    let cle: string;
    try { cle = lirePseudo(pseudoBrut).cle; } catch { throw new ErreurAcces(404, 'Joueur introuvable.'); }
    const [c] = await this.sql.requete<{ id: number; pseudo: string; cree_le: Date | string }>(
      'SELECT id, pseudo, cree_le FROM comptes WHERE pseudo_cle = $1 AND email_confirme', [cle]);
    if (!c) throw new ErreurAcces(404, 'Joueur introuvable.');
    const lignes = await this.sql.requete<{ issue: Issue; trouvee: boolean; n: number | string; derniere: Date | string | null }>(
      'SELECT issue, trouvee, count(*) AS n, max(le) AS derniere FROM resultats WHERE compte_id = $1 AND ordinateur IS NULL GROUP BY issue, trouvee', [c.id]);
    const soi = lecteur === c.id;
    const parties = await this.sql.requete<{
      le: Date | string; issue: Issue; trouvee: boolean; tours: number | null; fin: FaconFin | null; ordinateur: string | null;
      adversaire: string | null; empereur: string | null; empereur_adverse: string | null; deck: string | null; deck_adverse: string | null;
    }>(
      `SELECT r.le, r.issue, r.trouvee, r.tours, r.fin, r.ordinateur, a.pseudo AS adversaire, r.empereur, r.empereur_adverse, r.deck, r.deck_adverse
       FROM resultats r LEFT JOIN comptes a ON a.id = r.adversaire_id
       WHERE r.compte_id = $1 ORDER BY r.le DESC, r.id DESC LIMIT $2`, [c.id, HISTORIQUE]);
    const historique = parties.map((l): LigneHistorique => ({
      le: new Date(l.le).toISOString(), issue: l.issue, adversaire: l.ordinateur ? null : l.adversaire, trouvee: l.trouvee,
      ordinateur: l.ordinateur ? NOMS_NIVEAUX[l.ordinateur as Niveau] ?? l.ordinateur : null,
      // Le moteur compte chaque tour de joueur ; l'écran compte un tour quand les deux ont joué.
      tours: l.tours === null ? null : Math.ceil(l.tours / 2), fin: l.fin,
      ...(soi ? { empereur: l.empereur, deck: l.deck, empereurAdverse: l.empereur_adverse, deckAdverse: l.deck_adverse } : {}),
    }));
    const somme = (f: (l: (typeof lignes)[number]) => boolean) => lignes.filter(f).reduce((t, l) => t + Number(l.n), 0);
    const dates = lignes.map((l) => l.derniere).filter((d): d is Date | string => d !== null).map((d) => new Date(d).toISOString()).sort();
    return {
      pseudo: c.pseudo,
      inscritLe: new Date(c.cree_le).toISOString(),
      parties: somme(() => true),
      victoires: somme((l) => l.issue === 'victoire'),
      defaites: somme((l) => l.issue === 'defaite'),
      nulles: somme((l) => l.issue === 'nulle'),
      trouvees: somme((l) => l.trouvee),
      derniereLe: dates.at(-1) ?? null,
      cote: null,
      historique,
    };
  }
}
