// Où le serveur garde les parties en cours, pour les retrouver après un redémarrage : la base de données (Railway,
// ou PGlite en local), ou un dossier de fichiers JSON (tests et ancien fonctionnement).

import { mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

import type { Sql } from './base.ts';

export interface StockageParties {
  /** Enregistre l'état d'une partie. Peut se faire plus tard (base) : vider() attend la fin des écritures. */
  ecrire(code: string, donnees: object): void;
  /** Attend que toutes les écritures demandées soient faites (arrêt du serveur, tests). */
  vider(): Promise<void>;
  /** Efface une partie (partie quittée par son créateur avant d'avoir commencé). */
  effacer?(code: string): void;
  /**
   * Relit une partie gardée (null : inconnue). Un stockage qui sait le faire n'a pas à garder les parties terminées en
   * mémoire : le serveur les oublie et les relit quand on les redemande (Parties.assurer).
   */
  lireUne?(code: string): Promise<unknown | null>;
}

/** Une partie sauvegardée est-elle terminée ? */
export const estFinie = (d: unknown): boolean => {
  const r = (d as { etat?: { resultat?: unknown } } | null)?.etat?.resultat;
  return typeof r === 'object' && r !== null;
};

/** Un fichier JSON par partie, écrit aussitôt (écriture dans un fichier temporaire puis renommage). */
export class StockageFichiers implements StockageParties {
  private readonly dossier: string;

  constructor(dossier: string) {
    this.dossier = dossier;
    mkdirSync(dossier, { recursive: true });
  }

  /** Les parties du dossier ; un fichier illisible est signalé et ignoré. */
  lire(): unknown[] {
    const sauvees: unknown[] = [];
    for (const f of readdirSync(this.dossier).filter((x) => x.endsWith('.json'))) {
      try {
        sauvees.push(JSON.parse(readFileSync(join(this.dossier, f), 'utf8')));
      } catch (err) {
        console.error(`Partie illisible ignorée : ${f}`, err);
      }
    }
    return sauvees;
  }

  async lireUne(code: string): Promise<unknown | null> {
    if (!/^[A-Z0-9]{1,12}$/.test(code)) return null;
    try { return JSON.parse(readFileSync(join(this.dossier, `${code}.json`), 'utf8')); } catch { return null; }
  }

  ecrire(code: string, donnees: object): void {
    const chemin = join(this.dossier, `${code}.json`);
    writeFileSync(`${chemin}.tmp`, JSON.stringify(donnees));
    renameSync(`${chemin}.tmp`, chemin);
  }

  effacer(code: string): void {
    rmSync(join(this.dossier, `${code}.json`), { force: true });
  }

  async vider(): Promise<void> {}
}

/** Durée après laquelle une partie sans action est oubliée, au démarrage du serveur. */
export const JOURS_CONSERVATION = 30;

/**
 * Une ligne par partie dans la table parties. Les écritures partent en arrière-plan, l'une après l'autre ; si une
 * partie change plusieurs fois avant que son écriture parte, seule la dernière version est écrite.
 */
export class StockageBase implements StockageParties {
  private readonly enAttente = new Map<string, object>();
  private chaine: Promise<void> = Promise.resolve();
  private readonly sql: Sql;

  constructor(sql: Sql) {
    this.sql = sql;
  }

  /**
   * Les parties pas encore terminées, après avoir effacé celles qui n'ont pas bougé depuis JOURS_CONSERVATION jours.
   * Les parties terminées restent dans la base, relues à la demande (lireUne).
   */
  async lire(): Promise<unknown[]> {
    await this.sql.requete(`DELETE FROM parties WHERE maj < now() - make_interval(days => $1)`, [JOURS_CONSERVATION]);
    const lignes = await this.sql.requete<{ donnees: unknown }>('SELECT donnees FROM parties WHERE NOT finie');
    return lignes.map((l) => (typeof l.donnees === 'string' ? JSON.parse(l.donnees) : l.donnees));
  }

  async lireUne(code: string): Promise<unknown | null> {
    // Une écriture qui attend encore son tour est la version la plus récente.
    const attente = this.enAttente.get(code);
    if (attente) return attente;
    const [l] = await this.sql.requete<{ donnees: unknown }>('SELECT donnees FROM parties WHERE code = $1', [code]);
    if (!l) return null;
    return typeof l.donnees === 'string' ? JSON.parse(l.donnees) : l.donnees;
  }

  ecrire(code: string, donnees: object): void {
    const dejaPrevue = this.enAttente.has(code);
    this.enAttente.set(code, donnees);
    if (dejaPrevue) return;
    this.chaine = this.chaine.then(async () => {
      const d = this.enAttente.get(code);
      this.enAttente.delete(code);
      if (!d) return;
      try {
        await this.sql.requete(
          `INSERT INTO parties (code, donnees, maj, finie) VALUES ($1, $2, now(), $3)
           ON CONFLICT (code) DO UPDATE SET donnees = EXCLUDED.donnees, maj = now(), finie = EXCLUDED.finie`,
          [code, JSON.stringify(d), estFinie(d)],
        );
      } catch (err) {
        console.error(`Partie ${code} : sauvegarde impossible`, err);
      }
    });
  }

  effacer(code: string): void {
    this.enAttente.delete(code);
    this.chaine = this.chaine.then(async () => {
      // Une écriture demandée entre-temps (code réutilisé) l'emporte.
      if (this.enAttente.has(code)) return;
      try {
        await this.sql.requete('DELETE FROM parties WHERE code = $1', [code]);
      } catch (err) {
        console.error(`Partie ${code} : effacement impossible`, err);
      }
    });
  }

  vider(): Promise<void> { return this.chaine; }
}
