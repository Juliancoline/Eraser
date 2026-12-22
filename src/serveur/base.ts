// Base de données du serveur : comptes, sessions, jetons envoyés par e-mail, parties en cours, collections, decks,
// écus, paquets, gains et résultats des parties.
//
// Une seule base, Postgres, de deux façons (étape 3, choix de Julian du 13/12/2026 : hébergement Railway) :
//   - DATABASE_URL donnée (Railway, ou toute base Postgres) : le pilote pg ;
//   - sinon PGlite, Postgres compilé pour Node, sans serveur : dans le dossier DOSSIER_BASE (donnees/base par
//     défaut) pour jouer en local, ou en mémoire (DOSSIER_BASE=memoire, et dans les tests).
// Le même SQL sert partout : ce qui passe les tests passe sur Railway.

import { mkdirSync } from 'node:fs';
import { DECKS_DU_JEU, empereurParDefaut } from '../moteur/decks-depart.ts';
import { DECKS } from '../moteur/types.ts';

/** Des requêtes à paramètres ($1, $2…) qui renvoient des lignes : la base, ou une transaction en cours. */
export interface Requetes {
  requete<T = Record<string, unknown>>(texte: string, valeurs?: unknown[]): Promise<T[]>;
}

/** Ce que le serveur demande à la base. */
export interface Sql extends Requetes {
  /**
   * Fait les requêtes de f dans une transaction : toutes écrites, ou aucune si f échoue (son erreur est relancée).
   * Pendant f, n'utiliser que `tx` : avec PGlite, une requête faite à côté attendrait la fin de la transaction, qui
   * l'attendrait (relecture du 22/12/2026 : la Boutique débitait puis créait ses paquets en plusieurs écritures).
   */
  transaction<T>(f: (tx: Requetes) => Promise<T>): Promise<T>;
  /** Plusieurs instructions sans paramètre (le schéma). */
  executer(texte: string): Promise<void>;
  fermer(): Promise<void>;
  /** « postgres » ou « pglite » : affiché au démarrage. */
  readonly genre: string;
}

/** Erreur de contrainte d'unicité (code Postgres 23505), pour l'un ou l'autre pilote. */
export const estDoublon = (err: unknown) => (err as { code?: string } | null)?.code === '23505';

/** Base Postgres distante (Railway) : un réservoir de connexions. */
export async function basePostgres(adresse: string): Promise<Sql> {
  const { default: pg } = await import('pg');
  const reservoir = new pg.Pool({ connectionString: adresse, max: 5 });
  // Une connexion perdue (redémarrage de la base) ne doit pas arrêter le serveur.
  reservoir.on('error', (err) => console.error('Base Postgres : connexion perdue', err.message));
  return {
    genre: 'postgres',
    async requete(texte, valeurs = []) { return (await reservoir.query(texte, valeurs)).rows; },
    async transaction(f) {
      const client = await reservoir.connect();
      let rompue = false;
      try {
        await client.query('BEGIN');
        const r = await f({ async requete(texte, valeurs = []) { return (await client.query(texte, valeurs)).rows; } });
        await client.query('COMMIT');
        return r;
      } catch (err) {
        try { await client.query('ROLLBACK'); } catch { rompue = true; }
        throw err;
      } finally {
        // Une connexion qui n'a pas pu annuler n'est pas rendue au réservoir.
        client.release(rompue || undefined);
      }
    },
    async executer(texte) { await reservoir.query(texte); },
    async fermer() { await reservoir.end(); },
  };
}

/** Base PGlite : dans un dossier (gardée d'un lancement à l'autre) ou en mémoire (dossier null). */
export async function basePglite(dossier: string | null): Promise<Sql> {
  const { PGlite } = await import('@electric-sql/pglite');
  if (dossier) mkdirSync(dossier, { recursive: true });
  const db = dossier ? new PGlite(dossier) : new PGlite();
  await db.waitReady;
  return {
    genre: 'pglite',
    async requete(texte, valeurs = []) { return (await db.query(texte, valeurs)).rows as never[]; },
    async transaction(f) {
      return db.transaction((tx) => f({ async requete(texte, valeurs = []) { return (await tx.query(texte, valeurs)).rows as never[]; } }));
    },
    async executer(texte) { await db.exec(texte); },
    async fermer() { await db.close(); },
  };
}

/**
 * Schéma de la base, créé au démarrage s'il manque. Une évolution du schéma ajoute une version à MIGRATIONS
 * (jamais de modification d'une version déjà publiée : les bases de Railway l'ont déjà appliquée).
 */
export const MIGRATIONS: readonly string[] = [
  // Version 1 (13/12/2026) : comptes, sessions, jetons envoyés par e-mail, parties en cours.
  `CREATE TABLE comptes (
     id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
     pseudo TEXT NOT NULL,
     pseudo_cle TEXT NOT NULL UNIQUE,
     email TEXT NOT NULL,
     email_cle TEXT NOT NULL UNIQUE,
     mot_de_passe TEXT NOT NULL,
     email_confirme BOOLEAN NOT NULL DEFAULT FALSE,
     cree_le TIMESTAMPTZ NOT NULL DEFAULT now()
   );
   CREATE TABLE sessions (
     jeton_hache TEXT PRIMARY KEY,
     compte_id INTEGER NOT NULL REFERENCES comptes(id) ON DELETE CASCADE,
     cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
     expire_le TIMESTAMPTZ NOT NULL
   );
   CREATE INDEX sessions_compte ON sessions(compte_id);
   CREATE TABLE jetons_courriel (
     jeton_hache TEXT PRIMARY KEY,
     compte_id INTEGER NOT NULL REFERENCES comptes(id) ON DELETE CASCADE,
     genre TEXT NOT NULL,
     expire_le TIMESTAMPTZ NOT NULL
   );
   CREATE INDEX jetons_courriel_compte ON jetons_courriel(compte_id);
   CREATE TABLE parties (
     code TEXT PRIMARY KEY,
     donnees JSONB NOT NULL,
     maj TIMESTAMPTZ NOT NULL DEFAULT now()
   );`,
  // Version 2 (13/12/2026, étape 4) : collection des joueurs, deck de départ choisi, accès complet des testeurs.
  `ALTER TABLE comptes ADD COLUMN deck_depart TEXT;
   ALTER TABLE comptes ADD COLUMN acces_complet BOOLEAN NOT NULL DEFAULT FALSE;
   CREATE TABLE collection (
     compte_id INTEGER NOT NULL REFERENCES comptes(id) ON DELETE CASCADE,
     carte TEXT NOT NULL,
     normal INTEGER NOT NULL DEFAULT 0,
     foil BOOLEAN NOT NULL DEFAULT FALSE,
     full_art BOOLEAN NOT NULL DEFAULT FALSE,
     full_art_foil BOOLEAN NOT NULL DEFAULT FALSE,
     PRIMARY KEY (compte_id, carte)
   );`,
  // Version 3 (13/12/2026, étape 5) : decks des joueurs (6 au plus) et parties « Jouer seul » gardées sur le compte
  // (la partie en cours, nom NULL, et les points de sauvegarde nommés). Plus rien du joueur n'est gardé par le navigateur.
  `CREATE TABLE decks (
     id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
     compte_id INTEGER NOT NULL REFERENCES comptes(id) ON DELETE CASCADE,
     nom TEXT NOT NULL,
     divinite TEXT NOT NULL,
     cartes JSONB NOT NULL,
     cree_le TIMESTAMPTZ NOT NULL DEFAULT now(),
     modifie_le TIMESTAMPTZ NOT NULL DEFAULT now()
   );
   CREATE INDEX decks_compte ON decks(compte_id);
   CREATE TABLE sauvegardes (
     id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
     compte_id INTEGER NOT NULL REFERENCES comptes(id) ON DELETE CASCADE,
     nom TEXT,
     donnees JSONB NOT NULL,
     actions INTEGER NOT NULL DEFAULT 0,
     modifie_le TIMESTAMPTZ NOT NULL DEFAULT now()
   );
   CREATE INDEX sauvegardes_compte ON sauvegardes(compte_id);
   CREATE UNIQUE INDEX sauvegardes_en_cours ON sauvegardes(compte_id) WHERE nom IS NULL;`,
  // Version 4 (13/12/2026) : l'Empereur de chaque deck (une carte de data/cartes/empereurs.json). La divinité n'est
  // plus choisie : elle est déduite des cartes et ne sert plus qu'au dos des cartes.
  `ALTER TABLE decks ADD COLUMN empereur TEXT;`,
  // Version 5 (13/12/2026, étape 6) : écus des joueurs, paquets achetés ou offerts (ouverts ou non, avec les cartes
  // qu'ils ont données), gains des parties en ligne (un par compte et par partie, pour la limite du jour).
  `ALTER TABLE comptes ADD COLUMN ecus INTEGER NOT NULL DEFAULT 0;
   ALTER TABLE comptes ADD COLUMN cadeau_recu BOOLEAN NOT NULL DEFAULT FALSE;
   CREATE TABLE paquets (
     id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
     compte_id INTEGER NOT NULL REFERENCES comptes(id) ON DELETE CASCADE,
     type TEXT NOT NULL,
     divinite TEXT,
     origine TEXT NOT NULL,
     recu_le TIMESTAMPTZ NOT NULL DEFAULT now(),
     ouvert_le TIMESTAMPTZ,
     cartes JSONB
   );
   CREATE INDEX paquets_compte ON paquets(compte_id);
   CREATE TABLE gains (
     id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
     compte_id INTEGER NOT NULL REFERENCES comptes(id) ON DELETE CASCADE,
     partie TEXT NOT NULL,
     code TEXT NOT NULL,
     jour TEXT NOT NULL,
     issue TEXT NOT NULL,
     montant INTEGER NOT NULL,
     detail JSONB NOT NULL,
     le TIMESTAMPTZ NOT NULL DEFAULT now(),
     UNIQUE (compte_id, partie)
   );
   CREATE INDEX gains_jour ON gains(compte_id, jour);`,
  // Version 6 (13/12/2026, étape 7) : résultat de chaque partie en ligne pour chaque compte (profil du joueur : parties,
  // victoires, défaites, nulles). Une ligne par compte et par partie ; l'adversaire supprimé devient NULL.
  `CREATE TABLE resultats (
     id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
     compte_id INTEGER NOT NULL REFERENCES comptes(id) ON DELETE CASCADE,
     partie TEXT NOT NULL,
     issue TEXT NOT NULL,
     adversaire_id INTEGER REFERENCES comptes(id) ON DELETE SET NULL,
     trouvee BOOLEAN NOT NULL DEFAULT FALSE,
     le TIMESTAMPTZ NOT NULL DEFAULT now(),
     UNIQUE (compte_id, partie)
   );
   CREATE INDEX resultats_compte ON resultats(compte_id);`,
  // Version 7 (13/12/2026) : l'Empereur témoin, offert à tous, est retiré du jeu (demande de Julian). Chaque compte qui a
  // choisi son deck de départ reçoit l'Empereur de ce deck ; un deck enregistré avec le témoin prend cet Empereur (celui
  // de sa divinité pour un testeur sans deck de départ, qui possède tout). Les ids viennent de data/decks-depart.json.
  `INSERT INTO collection (compte_id, carte, normal)
     SELECT id, ${casDepart('deck_depart')}, 1 FROM comptes WHERE ${casDepart('deck_depart')} IS NOT NULL
   ON CONFLICT (compte_id, carte) DO UPDATE SET normal = GREATEST(collection.normal, 1);
   UPDATE decks SET empereur = COALESCE((SELECT ${casDepart('c.deck_depart')} FROM comptes c WHERE c.id = decks.compte_id), ${casDivinite('decks.divinite')})
     WHERE empereur = 'empereur-temoin';
   DELETE FROM collection WHERE carte = 'empereur-temoin';`,
  // Version 8 (16/12/2026) : Sœur des feuilles, carte Filitus créée dans l'atelier sous l'id « khim-tay-s-ur-verte »,
  // prend l'id « filitus-soeur-des-feuilles » (demande de Julian). Le nouvel id n'existait pas : aucun conflit possible.
  `UPDATE collection SET carte = 'filitus-soeur-des-feuilles' WHERE carte = 'khim-tay-s-ur-verte';
   UPDATE decks SET cartes = replace(cartes::text, '"khim-tay-s-ur-verte"', '"filitus-soeur-des-feuilles"')::jsonb
     WHERE cartes::text LIKE '%khim-tay-s-ur-verte%';
   UPDATE sauvegardes SET donnees = replace(donnees::text, '"khim-tay-s-ur-verte"', '"filitus-soeur-des-feuilles"')::jsonb
     WHERE donnees::text LIKE '%khim-tay-s-ur-verte%';
   UPDATE parties SET donnees = replace(donnees::text, '"khim-tay-s-ur-verte"', '"filitus-soeur-des-feuilles"')::jsonb
     WHERE donnees::text LIKE '%khim-tay-s-ur-verte%';
   UPDATE paquets SET cartes = replace(cartes::text, '"khim-tay-s-ur-verte"', '"filitus-soeur-des-feuilles"')::jsonb
     WHERE cartes::text LIKE '%khim-tay-s-ur-verte%';`,
  // Version 9 (21/12/2026) : les amis (demande de Julian). Une ligne par paire : la demande va de demandeur à receveur ;
  // acceptée, les deux sont amis. Un compte supprimé emporte ses lignes.
  `CREATE TABLE amis (
     demandeur_id INTEGER NOT NULL REFERENCES comptes(id) ON DELETE CASCADE,
     receveur_id INTEGER NOT NULL REFERENCES comptes(id) ON DELETE CASCADE,
     accepte BOOLEAN NOT NULL DEFAULT FALSE,
     le TIMESTAMPTZ NOT NULL DEFAULT now(),
     PRIMARY KEY (demandeur_id, receveur_id),
     CHECK (demandeur_id <> receveur_id)
   );
   CREATE INDEX amis_receveur ON amis(receveur_id);`,
  // Version 10 (22/12/2026) : contre les gains entre deux comptes d'un même joueur (demande de Julian). L'adversaire de
  // chaque gain (pour borner les parties récompensées contre un même adversaire), et les navigateurs où chaque compte a
  // été ouvert (empreinte d'un identifiant tiré au hasard, gardé dans un cookie ; rien d'autre sur l'appareil), oubliés
  // passé le délai des règles.
  `ALTER TABLE gains ADD COLUMN adversaire_id INTEGER REFERENCES comptes(id) ON DELETE SET NULL;
   CREATE INDEX gains_adversaire ON gains(compte_id, jour, adversaire_id);
   CREATE TABLE appareils (
     compte_id INTEGER NOT NULL REFERENCES comptes(id) ON DELETE CASCADE,
     empreinte TEXT NOT NULL,
     vu_le TIMESTAMPTZ NOT NULL DEFAULT now(),
     PRIMARY KEY (compte_id, empreinte)
   );
   CREATE INDEX appareils_empreinte ON appareils(empreinte);`,
  // Version 11 (22/12/2026, demandes de Julian : « Garde les parties terminées hors de la mémoire du serveur », et
  // « l'historique des 10 dernières parties » dans le profil) : les parties terminées sont marquées (le serveur ne les
  // charge plus au démarrage, il les relit à la demande), et chaque résultat garde de quoi l'écrire dans l'historique :
  // code de la partie, tours, façon dont elle a fini, niveau de l'Ordinateur, Empereur et nom du deck de chaque camp.
  `ALTER TABLE parties ADD COLUMN finie BOOLEAN NOT NULL DEFAULT FALSE;
   UPDATE parties SET finie = COALESCE(jsonb_typeof(donnees->'etat'->'resultat') = 'object', FALSE);
   ALTER TABLE resultats ADD COLUMN code TEXT, ADD COLUMN tours INTEGER, ADD COLUMN fin TEXT, ADD COLUMN ordinateur TEXT,
     ADD COLUMN empereur TEXT, ADD COLUMN empereur_adverse TEXT, ADD COLUMN deck TEXT, ADD COLUMN deck_adverse TEXT;
   CREATE INDEX resultats_compte_le ON resultats(compte_id, le DESC);`,
];

/** Texte SQL sûr d'un id de data/ (lettres, chiffres, tirets, soulignés). */
function litteral(id: string): string {
  if (!/^[a-z0-9_-]+$/.test(id)) throw new Error(`Id inattendu dans une migration : ${id}`);
  return `'${id}'`;
}

/** CASE SQL : l'Empereur du deck de départ nommé par la colonne (NULL si aucun). */
function casDepart(colonne: string): string {
  const cas = DECKS_DU_JEU.filter((d) => d.empereur).map((d) => `WHEN ${litteral(d.id)} THEN ${litteral(d.empereur!)}`).join(' ');
  return cas ? `(CASE ${colonne} ${cas} END)` : 'NULL';
}

/** CASE SQL : l'Empereur par défaut de la divinité nommée par la colonne. */
function casDivinite(colonne: string): string {
  return `(CASE ${colonne} ${DECKS.map((d) => `WHEN ${litteral(d)} THEN ${litteral(empereurParDefaut(d))}`).join(' ')} END)`;
}

/** Applique les migrations qui manquent, dans l'ordre. */
export async function migrer(sql: Sql): Promise<void> {
  await sql.executer('CREATE TABLE IF NOT EXISTS schema_version (version INTEGER NOT NULL)');
  const lignes = await sql.requete<{ version: number }>('SELECT version FROM schema_version');
  let version = lignes[0]?.version ?? 0;
  if (!lignes.length) await sql.requete('INSERT INTO schema_version (version) VALUES (0)');
  for (; version < MIGRATIONS.length; version++) {
    // Une seule requête à plusieurs instructions : Postgres l'exécute d'un bloc (tout ou rien).
    await sql.executer(`${MIGRATIONS[version]} UPDATE schema_version SET version = ${version + 1};`);
  }
}

/** Ouvre la base choisie par l'environnement et la met au dernier schéma. */
export async function ouvrirBase(env: { DATABASE_URL?: string; DOSSIER_BASE?: string }, dossierParDefaut: string): Promise<Sql> {
  const sql = env.DATABASE_URL
    ? await basePostgres(env.DATABASE_URL)
    : await basePglite(env.DOSSIER_BASE === 'memoire' ? null : env.DOSSIER_BASE ?? dossierParDefaut);
  await migrer(sql);
  return sql;
}
