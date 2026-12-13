// Profils des joueurs (étape 7, 13/12/2026 ; demande de Julian : « si on clique sur son pseudo, on peut voir nombre de
// parties, et des informations générique de son profil ») : le résultat de chaque partie en ligne entre deux comptes
// (table resultats, migration 6 de base.ts), et ce qu'un joueur peut voir du profil d'un autre. Jamais l'adresse
// e-mail. La cote viendra avec les parties classées : null en attendant (« Non classé »).

import type { Sql } from './base.ts';
import type { FinDePartie } from './boutique.ts';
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
}

type Issue = 'victoire' | 'defaite' | 'nulle';

export class Profils {
  private readonly sql: Sql;

  constructor(sql: Sql) {
    this.sql = sql;
  }

  /**
   * Une partie en ligne vient de se terminer : son résultat est noté pour chacun des deux comptes. Une partie en bac à
   * sable, ou dont un siège n'a pas de compte (ou le même compte aux deux sièges), ne compte pas.
   */
  async enregistrer(fin: FinDePartie): Promise<void> {
    const [a, b] = fin.comptes;
    if (a === null || b === null || a === b || fin.bacASable) return;
    for (const [siege, compteId] of [a, b].entries()) {
      const issue: Issue = fin.vainqueur === null ? 'nulle' : fin.vainqueur === siege ? 'victoire' : 'defaite';
      await this.sql.requete(
        `INSERT INTO resultats (compte_id, partie, issue, adversaire_id, trouvee) VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (compte_id, partie) DO NOTHING`,
        [compteId, fin.cle, issue, siege === 0 ? b : a, fin.trouvee]);
    }
  }

  /** Le profil public d'un joueur, par son pseudo (accents et majuscules ignorés). */
  async lire(pseudoBrut: unknown): Promise<Profil> {
    let cle: string;
    try { cle = lirePseudo(pseudoBrut).cle; } catch { throw new ErreurAcces(404, 'Joueur introuvable.'); }
    const [c] = await this.sql.requete<{ id: number; pseudo: string; cree_le: Date | string }>(
      'SELECT id, pseudo, cree_le FROM comptes WHERE pseudo_cle = $1 AND email_confirme', [cle]);
    if (!c) throw new ErreurAcces(404, 'Joueur introuvable.');
    const lignes = await this.sql.requete<{ issue: Issue; trouvee: boolean; n: number | string; derniere: Date | string | null }>(
      'SELECT issue, trouvee, count(*) AS n, max(le) AS derniere FROM resultats WHERE compte_id = $1 GROUP BY issue, trouvee', [c.id]);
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
    };
  }
}
