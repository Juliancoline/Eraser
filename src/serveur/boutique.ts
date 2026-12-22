// Boutique (étape 6, 13/12/2026) : les écus de chaque compte, les paquets achetés ou offerts et leur ouverture, les
// gains des parties en ligne. Les règles (types de paquets, prix, taux, versions, gains, cadeau de départ) sont dans
// data/paquets.json, lues par src/moteur/paquets.ts, qui fait aussi le tirage. Tables comptes (ecus, cadeau_recu),
// paquets et gains (migration 5 de base.ts).
//
// Transactions (22/12/2026, demande de Julian : « Mets la Boutique dans une transaction ») : chaque opération qui écrit
// plusieurs fois (achat : débit puis paquets ; ouverture : paquet marqué ouvert puis cartes ; cadeau : marque puis
// paquets ; gain : ligne du gain puis écus) se fait dans une transaction : un arrêt du serveur ou une erreur au milieu
// n'écrit rien, au lieu de laisser des pièces débitées sans paquet ou un paquet ouvert sans ses cartes.

import { createHash, randomInt } from 'node:crypto';

import { DECKS } from '../moteur/types.ts';
import type { Deck } from '../moteur/types.ts';
import {
  DIVINITES_PAQUET, gainPartie, jourDeParis, nomPaquet, paquetsDuCadeau, REGLES_PAQUETS, tirerPaquet, typePaquet,
} from '../moteur/paquets.ts';
import type { Issue, ReglesPaquets, TypePaquet } from '../moteur/paquets.ts';
import { NOMS_DECKS } from '../moteur/cartes.ts';
import type { Version } from '../moteur/collection.ts';
import type { Requetes, Sql } from './base.ts';
import type { Collections, CollectionVue } from './collection.ts';
import { ErreurAcces } from './parties.ts';

/** Un paquet pas encore ouvert. */
export interface PaquetAOuvrir { id: number; type: string; divinite: Deck | null; nom: string; origine: 'achat' | 'cadeau' }

/** Gain d'une partie pour un compte, tel que l'écran de fin de partie le montre. */
export interface Gain { issue: Issue; montant: number; detail: { raison: string; montant: number }[] }

/** Ce que la page reçoit pour la boutique. */
export interface BoutiqueVue {
  ecus: number;
  monnaie: ReglesPaquets['monnaie'];
  paquets: TypePaquet[];
  versions: ReglesPaquets['versions'];
  divinites: { id: Deck; nom: string }[];
  aOuvrir: PaquetAOuvrir[];
  gains: ReglesPaquets['gains'];
  /** Parties déjà récompensées aujourd'hui, et si la première victoire du jour est faite. */
  jour: { parties: number; victoire: boolean };
}

/** Une partie qui vient de se terminer, telle que le serveur de parties la signale. */
export interface FinDePartie {
  /** Clé unique de la partie (code et date de création : un code peut resservir des semaines plus tard). */
  cle: string;
  code: string;
  comptes: [number | null, number | null];
  vainqueur: 0 | 1 | null;
  tours: number;
  bacASable: boolean;
  /** Partie trouvée par la file d'attente (étape 7). */
  trouvee: boolean;
  /** Contre l'ordinateur : son siège et son niveau (pour l'historique du joueur ; pas de gain). */
  ordinateur?: { joueur: 0 | 1; niveau: string } | null;
  /** Comment elle a fini : Empereur éliminé, abandon, abandon au chrono, effet d'une carte, nulle. */
  fin?: FaconFin;
  /** Empereur (id de sa carte) et nom du deck de chaque siège, pour l'historique. */
  empereurs?: [string | null, string | null];
  decks?: [string | null, string | null];
}

export type FaconFin = 'empereur' | 'abandon' | 'temps' | 'effet' | 'nulle';

const ACHAT_MAX = 10;
/** L'identifiant d'un navigateur, tel que le cookie le garde : 32 chiffres hexadécimaux tirés au hasard par le serveur. */
export const FORME_APPAREIL = /^[0-9a-f]{32}$/;
/** Un navigateur déjà noté pour un compte n'est réécrit qu'une fois par heure. */
const NOTE_APPAREIL_MS = 3_600_000;
const alea = () => randomInt(0, 2 ** 32) / 2 ** 32;

export class Boutique {
  private readonly sql: Sql;
  private readonly collections: Collections;
  private readonly regles: ReglesPaquets;

  constructor(sql: Sql, collections: Collections, regles: ReglesPaquets = REGLES_PAQUETS) {
    this.sql = sql;
    this.collections = collections;
    this.regles = regles;
  }

  /**
   * Paquets offerts une fois, dès que le joueur a choisi son deck de départ (ou qu'il est testeur). Un paquet de
   * divinité offert n'a pas encore de divinité : le joueur la choisit en l'ouvrant (choix de Julian du 13/12/2026 :
   * 5 paquets de divinité en cadeau).
   */
  async donnerCadeau(compteId: number): Promise<void> {
    await this.sql.transaction(async (tx) => {
      const pris = await tx.requete(
        'UPDATE comptes SET cadeau_recu = TRUE WHERE id = $1 AND NOT cadeau_recu AND (deck_depart IS NOT NULL OR acces_complet) RETURNING id', [compteId]);
      if (!pris.length) return;
      for (const type of paquetsDuCadeau(this.regles)) {
        if (!typePaquet(this.regles, type)) continue;
        await tx.requete('INSERT INTO paquets (compte_id, type, origine) VALUES ($1, $2, \'cadeau\')', [compteId, type]);
      }
    });
  }

  /** Dernière note de chaque navigateur pour chaque compte (en mémoire : seulement pour ne pas réécrire à chaque requête). */
  private readonly notes = new Map<string, number>();

  /**
   * Le compte est ouvert sur ce navigateur (identifiant du cookie « eraser_appareil »). Seule son empreinte est gardée,
   * le temps des règles (`jours_meme_appareil`) ; rien n'est noté si la règle est coupée.
   */
  async noterAppareil(compteId: number, appareil: string | null, maintenant = Date.now()): Promise<void> {
    const jours = this.regles.gains.jours_meme_appareil;
    if (!jours || !appareil || !FORME_APPAREIL.test(appareil)) return;
    const empreinte = createHash('sha256').update(appareil).digest('hex');
    const cle = `${compteId}:${empreinte}`;
    if (maintenant - (this.notes.get(cle) ?? -Infinity) < NOTE_APPAREIL_MS) return;
    this.notes.set(cle, maintenant);
    if (this.notes.size > 50_000) this.notes.clear();
    await this.sql.requete(
      'INSERT INTO appareils (compte_id, empreinte) VALUES ($1, $2) ON CONFLICT (compte_id, empreinte) DO UPDATE SET vu_le = now()', [compteId, empreinte]);
    await this.sql.requete('DELETE FROM appareils WHERE compte_id = $1 AND vu_le < now() - make_interval(days => $2)', [compteId, jours]);
  }

  /** Les deux comptes ont-ils été ouverts sur un même navigateur pendant les derniers jours des règles ? */
  private async memeAppareil(a: number, b: number): Promise<boolean> {
    const jours = this.regles.gains.jours_meme_appareil;
    if (!jours) return false;
    const r = await this.sql.requete(
      `SELECT 1 FROM appareils x JOIN appareils y ON y.empreinte = x.empreinte
       WHERE x.compte_id = $1 AND y.compte_id = $2 AND x.vu_le > now() - make_interval(days => $3) AND y.vu_le > now() - make_interval(days => $3) LIMIT 1`,
      [a, b, jours]);
    return r.length > 0;
  }

  async lire(compteId: number): Promise<BoutiqueVue> {
    await this.donnerCadeau(compteId);
    const [c] = await this.sql.requete<{ ecus: number }>('SELECT ecus FROM comptes WHERE id = $1', [compteId]);
    if (!c) throw new ErreurAcces(401, 'Connectez-vous d\'abord.');
    const jour = await this.sql.requete<{ issue: string }>('SELECT issue FROM gains WHERE compte_id = $1 AND jour = $2 AND montant > 0', [compteId, jourDeParis()]);
    return {
      ecus: c.ecus,
      monnaie: this.regles.monnaie,
      paquets: this.regles.paquets,
      versions: this.regles.versions,
      divinites: DIVINITES_PAQUET.map((id) => ({ id, nom: NOMS_DECKS[id] })),
      aOuvrir: await this.aOuvrir(compteId),
      gains: this.regles.gains,
      jour: { parties: jour.length, victoire: jour.some((g) => g.issue === 'victoire') },
    };
  }

  private async aOuvrir(compteId: number): Promise<PaquetAOuvrir[]> {
    const lignes = await this.sql.requete<{ id: number; type: string; divinite: Deck | null; origine: 'achat' | 'cadeau' }>(
      'SELECT id, type, divinite, origine FROM paquets WHERE compte_id = $1 AND ouvert_le IS NULL ORDER BY id', [compteId]);
    return lignes.flatMap((l) => {
      const type = typePaquet(this.regles, l.type);
      // Un type de paquet retiré des règles reste dans la base, mais ne s'affiche plus (il ne s'ouvrirait pas).
      return type ? [{ id: l.id, type: l.type, divinite: l.divinite, nom: nomPaquet(type, l.divinite), origine: l.origine }] : [];
    });
  }

  /** Achète un ou plusieurs paquets d'un type (et d'une divinité, pour un paquet de divinité). */
  async acheter(compteId: number, corps: Record<string, unknown>): Promise<BoutiqueVue> {
    const type = typeof corps.paquet === 'string' ? typePaquet(this.regles, corps.paquet) : undefined;
    if (!type) throw new ErreurAcces(400, 'Paquet inconnu.');
    const divinite = type.divinite ? corps.divinite : null;
    if (type.divinite && !DECKS.includes(divinite as Deck)) throw new ErreurAcces(400, 'Choisissez la divinité du paquet.');
    const nombre = corps.nombre === undefined ? 1 : corps.nombre;
    if (typeof nombre !== 'number' || !Number.isInteger(nombre) || nombre < 1 || nombre > ACHAT_MAX) throw new ErreurAcces(400, `De 1 à ${ACHAT_MAX} paquets à la fois.`);
    const prix = type.prix * nombre;
    await this.sql.transaction(async (tx) => {
      // Le solde est vérifié et débité d'une seule requête : deux achats simultanés ne peuvent pas le rendre négatif.
      const debit = await tx.requete('UPDATE comptes SET ecus = ecus - $2 WHERE id = $1 AND ecus >= $2 RETURNING ecus', [compteId, prix]);
      if (!debit.length) throw new ErreurAcces(402, `Il vous faut ${prix} ${prix > 1 ? this.regles.monnaie.pluriel : this.regles.monnaie.singulier}.`, 'ecus_insuffisants');
      for (let i = 0; i < nombre; i++) {
        await tx.requete('INSERT INTO paquets (compte_id, type, divinite, origine) VALUES ($1, $2, $3, \'achat\')', [compteId, type.id, divinite]);
      }
    });
    return this.lire(compteId);
  }

  /**
   * Ouvre un paquet : tire ses cartes pour la collection du joueur et les y ajoute. Un paquet ne s'ouvre qu'une fois.
   * Un paquet de divinité sans divinité (offert) demande la divinité choisie (400 « divinite_a_choisir » sinon).
   */
  async ouvrir(compteId: number, idBrut: unknown, diviniteBrute?: unknown): Promise<{ cartes: { id: string; version: Version | null; nouvelle: boolean }[]; nom: string; collection: CollectionVue; boutique: BoutiqueVue }> {
    const id = Number(idBrut);
    if (!Number.isInteger(id)) throw new ErreurAcces(400, 'Paquet inconnu.');
    // Sous le verrou de la collection du compte (le tirage lit la collection, l'ajout l'écrit), dans une transaction.
    const { cartes, nom } = await this.collections.verrouiller(compteId, () => this.sql.transaction((tx) => this.ouvrirDans(tx, compteId, id, diviniteBrute)));
    return { cartes, nom, collection: await this.collections.lire(compteId), boutique: await this.lire(compteId) };
  }

  private async ouvrirDans(tx: Requetes, compteId: number, id: number, diviniteBrute: unknown): Promise<{ cartes: { id: string; version: Version | null; nouvelle: boolean }[]; nom: string }> {
    const [p] = await tx.requete<{ type: string; divinite: Deck | null }>(
      'SELECT type, divinite FROM paquets WHERE id = $1 AND compte_id = $2 AND ouvert_le IS NULL', [id, compteId]);
    if (!p) throw new ErreurAcces(404, 'Ce paquet n\'existe pas ou a déjà été ouvert.');
    const type = typePaquet(this.regles, p.type);
    if (!type) throw new ErreurAcces(400, 'Ce type de paquet n\'existe plus.');
    let divinite = p.divinite;
    if (type.divinite && !divinite) {
      if (!DIVINITES_PAQUET.includes(diviniteBrute as Deck)) throw new ErreurAcces(400, 'Choisissez la divinité du paquet.', 'divinite_a_choisir');
      divinite = diviniteBrute as Deck;
    }
    const tirees = tirerPaquet(this.regles, p.type, divinite, (await this.collections.lire(compteId, tx)).cartes, alea);
    // La condition « pas encore ouvert » est dans la requête : deux clics rapprochés n'ouvrent pas deux fois le paquet.
    const pris = await tx.requete('UPDATE paquets SET ouvert_le = now(), cartes = $3, divinite = $4 WHERE id = $1 AND compte_id = $2 AND ouvert_le IS NULL RETURNING id',
      [id, compteId, JSON.stringify(tirees), divinite]);
    if (!pris.length) throw new ErreurAcces(409, 'Ce paquet a déjà été ouvert.');
    const cartes = await this.collections.ajouterDans(tx, compteId, tirees);
    return { cartes, nom: nomPaquet(type, divinite) };
  }

  /** Gain d'une partie pour ce compte (null : pas encore compté, ou pas de gain pour cette partie). */
  async gainDe(compteId: number, code: unknown): Promise<{ gain: Gain | null; ecus: number }> {
    if (typeof code !== 'string') throw new ErreurAcces(400, 'Code de partie requis.');
    const [g] = await this.sql.requete<{ issue: Issue; montant: number; detail: Gain['detail'] | string }>(
      'SELECT issue, montant, detail FROM gains WHERE compte_id = $1 AND code = $2 ORDER BY id DESC LIMIT 1', [compteId, code.toUpperCase()]);
    const [c] = await this.sql.requete<{ ecus: number }>('SELECT ecus FROM comptes WHERE id = $1', [compteId]);
    return { gain: g ? { issue: g.issue, montant: g.montant, detail: typeof g.detail === 'string' ? JSON.parse(g.detail) : g.detail } : null, ecus: c?.ecus ?? 0 };
  }

  /**
   * Une partie en ligne vient de se terminer : chaque joueur reçoit son gain (victoire, défaite ou nulle, première
   * victoire du jour), dans la limite des parties récompensées par jour, et contre un même adversaire. Une partie en bac
   * à sable, dont un siège n'a pas de compte, ou entre deux comptes ouverts sur le même navigateur (un joueur et son
   * second compte), ne rapporte rien. Une partie n'est comptée qu'une fois par compte (même rejouée après une annulation).
   */
  async recompenser(fin: FinDePartie): Promise<void> {
    const [a, b] = fin.comptes;
    if (a === null || b === null || a === b) return;
    const jour = jourDeParis();
    const memeAppareil = fin.bacASable ? false : await this.memeAppareil(a, b);
    for (const [siege, compteId] of [a, b].entries()) {
      const adversaire = siege === 0 ? b : a;
      const issue: Issue = fin.vainqueur === null ? 'nulle' : fin.vainqueur === siege ? 'victoire' : 'defaite';
      let gain: { montant: number; detail: Gain['detail'] };
      if (fin.bacASable) gain = { montant: 0, detail: [{ raison: 'partie en bac à sable', montant: 0 }] };
      else {
        const dujour = await this.sql.requete<{ issue: string; adversaire_id: number | null }>(
          'SELECT issue, adversaire_id FROM gains WHERE compte_id = $1 AND jour = $2 AND montant > 0', [compteId, jour]);
        gain = gainPartie(this.regles, issue, {
          partiesDuJour: dujour.length, victoiresDuJour: dujour.filter((g) => g.issue === 'victoire').length, tours: fin.tours,
          contreAdversaire: dujour.filter((g) => g.adversaire_id === adversaire).length, memeAppareil,
        });
      }
      await this.sql.transaction(async (tx) => {
        const ecrit = await tx.requete(
          `INSERT INTO gains (compte_id, partie, code, jour, issue, montant, detail, adversaire_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (compte_id, partie) DO NOTHING RETURNING id`,
          [compteId, fin.cle, fin.code, jour, issue, gain.montant, JSON.stringify(gain.detail), adversaire]);
        if (ecrit.length && gain.montant > 0) await tx.requete('UPDATE comptes SET ecus = ecus + $2 WHERE id = $1', [compteId, gain.montant]);
      });
    }
  }
}
