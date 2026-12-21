// Les amis (demande de Julian du 21/12/2026 : « On doit pouvoir se rajouter en amis avec les utilisateurs et ainsi les
// voir connectés, les défier, etc. »).
//
// - Une demande d'ami (table amis, migration 9 de base.ts) va d'un compte à un autre ; acceptée, les deux sont amis.
//   Demander quelqu'un qui vous a déjà demandé accepte sa demande. Refuser une demande reçue, annuler une demande
//   envoyée ou retirer un ami efface la ligne.
// - Présence : un compte est « en ligne » s'il a parlé au serveur depuis moins de EN_LIGNE_MS (chaque requête d'un compte
//   connecté le note ; la page interroge /api/amis toutes les 20 secondes). « En partie » ou « au salon » viennent des
//   parties où il est branché (Parties.activite). Rien de cela n'est gardé dans la base.
// - Défi : défier un ami crée une partie (comme « Avec un ami ») et la lui propose ; il la voit dans sa liste et la
//   rejoint par son code, ou la refuse. Un défi est oublié quand la partie commence, disparaît ou au bout de DEFI_MS.
//   Gardé en mémoire seulement (un redémarrage l'efface ; la partie, elle, reste dans « Vos parties en cours »).

import type { Sql } from './base.ts';
import { lirePseudo } from './comptes.ts';
import { ErreurAcces } from './parties.ts';
import type { Parties } from './parties.ts';

export const EN_LIGNE_MS = 70_000;
export const DEFI_MS = 15 * 60_000;
export const AMIS_MAX = 200;

export interface VueAmi {
  pseudo: string;
  enLigne: boolean;
  /** Ce qu'il fait : en partie, au salon, ou rien (null). */
  activite: 'partie' | 'salon' | null;
  /** Le code de la partie qu'on lui propose (défi envoyé, pas encore rejoint). */
  defiEnvoye: string | null;
}

export interface VueAmis {
  amis: VueAmi[];
  /** Pseudos qui vous ont demandé en ami. */
  recues: string[];
  /** Pseudos que vous avez demandés en ami. */
  envoyees: string[];
  /** Défis reçus : qui, et le code de sa partie. */
  defis: { pseudo: string; code: string }[];
}

interface Defi { de: number; dePseudo: string; a: number; le: number }

export class Amis {
  private readonly presence = new Map<number, number>();
  private readonly defis = new Map<string, Defi>();

  private readonly sql: Sql;
  private readonly parties: Parties;
  private readonly maintenant: () => number;

  constructor(sql: Sql, parties: Parties, maintenant: () => number = () => Date.now()) {
    this.sql = sql;
    this.parties = parties;
    this.maintenant = maintenant;
  }

  /** Le compte vient de parler au serveur. */
  vu(compteId: number): void {
    this.presence.set(compteId, this.maintenant());
  }

  enLigne(compteId: number): boolean {
    const t = this.presence.get(compteId);
    return t !== undefined && this.maintenant() - t < EN_LIGNE_MS;
  }

  /** Les défis encore valables (partie ouverte, pas trop vieille) ; les autres sont oubliés. */
  private nettoyerDefis(): void {
    for (const [code, d] of this.defis) {
      if (this.maintenant() - d.le > DEFI_MS || !this.parties.ouverte(code)) this.defis.delete(code);
    }
  }

  private async compteDuPseudo(brut: unknown): Promise<{ id: number; pseudo: string }> {
    let cle: string;
    try { cle = lirePseudo(brut).cle; } catch { throw new ErreurAcces(404, 'Aucun joueur ne porte ce pseudo.'); }
    const [c] = await this.sql.requete<{ id: number; pseudo: string }>('SELECT id, pseudo FROM comptes WHERE pseudo_cle = $1 AND email_confirme', [cle]);
    if (!c) throw new ErreurAcces(404, 'Aucun joueur ne porte ce pseudo.');
    return c;
  }

  /** Ce que la page montre : amis (avec leur présence), demandes reçues et envoyées, défis reçus. */
  async lire(id: number): Promise<VueAmis> {
    this.nettoyerDefis();
    const lignes = await this.sql.requete<{ demandeur_id: number; receveur_id: number; accepte: boolean; pseudo: string; autre: number }>(
      `SELECT a.demandeur_id, a.receveur_id, a.accepte, c.pseudo, c.id AS autre
         FROM amis a JOIN comptes c ON c.id = CASE WHEN a.demandeur_id = $1 THEN a.receveur_id ELSE a.demandeur_id END
        WHERE a.demandeur_id = $1 OR a.receveur_id = $1`, [id]);
    const tri = (a: string, b: string) => a.localeCompare(b, 'fr', { sensitivity: 'base' });
    const amis = lignes.filter((l) => l.accepte).map((l): VueAmi => {
      const defi = [...this.defis.entries()].find(([, d]) => d.de === id && d.a === l.autre);
      return { pseudo: l.pseudo, enLigne: this.enLigne(l.autre), activite: this.enLigne(l.autre) ? this.parties.activite(l.autre) : null, defiEnvoye: defi?.[0] ?? null };
    });
    // En ligne d'abord, puis par pseudo.
    amis.sort((a, b) => Number(b.enLigne) - Number(a.enLigne) || tri(a.pseudo, b.pseudo));
    const amisIds = new Set(lignes.filter((l) => l.accepte).map((l) => l.autre));
    return {
      amis,
      recues: lignes.filter((l) => !l.accepte && l.receveur_id === id).map((l) => l.pseudo).sort(tri),
      envoyees: lignes.filter((l) => !l.accepte && l.demandeur_id === id).map((l) => l.pseudo).sort(tri),
      defis: [...this.defis.entries()].filter(([, d]) => d.a === id && amisIds.has(d.de)).map(([code, d]) => ({ pseudo: d.dePseudo, code })),
    };
  }

  /** Demande quelqu'un en ami (ou accepte sa demande, s'il vous a déjà demandé). */
  async demander(id: number, pseudoBrut: unknown): Promise<VueAmis> {
    const c = await this.compteDuPseudo(pseudoBrut);
    if (c.id === id) throw new ErreurAcces(400, 'Vous ne pouvez pas vous ajouter vous-même.');
    const [existe] = await this.sql.requete<{ demandeur_id: number; accepte: boolean }>(
      'SELECT demandeur_id, accepte FROM amis WHERE (demandeur_id = $1 AND receveur_id = $2) OR (demandeur_id = $2 AND receveur_id = $1)', [id, c.id]);
    if (existe?.accepte) throw new ErreurAcces(409, `${c.pseudo} est déjà votre ami.`);
    if (existe && existe.demandeur_id === id) throw new ErreurAcces(409, `Vous avez déjà demandé ${c.pseudo} en ami.`);
    if (existe) {
      await this.sql.requete('UPDATE amis SET accepte = TRUE WHERE demandeur_id = $1 AND receveur_id = $2', [c.id, id]);
      return this.lire(id);
    }
    const [{ n }] = await this.sql.requete<{ n: number | string }>('SELECT count(*) AS n FROM amis WHERE demandeur_id = $1 OR receveur_id = $1', [id]) as [{ n: number | string }];
    if (Number(n) >= AMIS_MAX) throw new ErreurAcces(409, `Vous avez déjà ${AMIS_MAX} amis ou demandes.`);
    await this.sql.requete('INSERT INTO amis (demandeur_id, receveur_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [id, c.id]);
    return this.lire(id);
  }

  /** Accepte la demande d'un joueur. */
  async accepter(id: number, pseudoBrut: unknown): Promise<VueAmis> {
    const c = await this.compteDuPseudo(pseudoBrut);
    const r = await this.sql.requete<{ demandeur_id: number }>('UPDATE amis SET accepte = TRUE WHERE demandeur_id = $1 AND receveur_id = $2 RETURNING demandeur_id', [c.id, id]);
    if (!r.length) throw new ErreurAcces(404, `${c.pseudo} ne vous a pas demandé en ami.`);
    return this.lire(id);
  }

  /** Refuse une demande reçue, annule une demande envoyée ou retire un ami : la ligne disparaît, dans un sens ou l'autre. */
  async retirer(id: number, pseudoBrut: unknown): Promise<VueAmis> {
    const c = await this.compteDuPseudo(pseudoBrut);
    await this.sql.requete('DELETE FROM amis WHERE (demandeur_id = $1 AND receveur_id = $2) OR (demandeur_id = $2 AND receveur_id = $1)', [id, c.id]);
    for (const [code, d] of this.defis) if ((d.de === id && d.a === c.id) || (d.de === c.id && d.a === id)) this.defis.delete(code);
    return this.lire(id);
  }

  /** Le compte d'un ami (refus si ce n'en est pas un). */
  async ami(id: number, pseudoBrut: unknown): Promise<{ id: number; pseudo: string }> {
    const c = await this.compteDuPseudo(pseudoBrut);
    const [l] = await this.sql.requete('SELECT 1 FROM amis WHERE accepte AND ((demandeur_id = $1 AND receveur_id = $2) OR (demandeur_id = $2 AND receveur_id = $1))', [id, c.id]);
    if (!l) throw new ErreurAcces(403, `${c.pseudo} n'est pas votre ami.`);
    return c;
  }

  /** Note le défi : la partie `code`, créée par `de`, est proposée à l'ami `a`. Un ancien défi entre eux est oublié. */
  noterDefi(code: string, de: { id: number; pseudo: string }, a: number): void {
    for (const [k, d] of this.defis) if (d.de === de.id && d.a === a) this.defis.delete(k);
    this.defis.set(code, { de: de.id, dePseudo: de.pseudo, a, le: this.maintenant() });
  }

  /** Refuse (ou oublie) un défi reçu. */
  refuserDefi(id: number, code: unknown): void {
    const d = typeof code === 'string' ? this.defis.get(code.toUpperCase()) : undefined;
    if (d && (d.a === id || d.de === id)) this.defis.delete(String(code).toUpperCase());
  }
}
