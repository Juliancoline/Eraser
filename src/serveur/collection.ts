// Collections des joueurs, gardées dans la base (table collection, migration 2) : le deck de départ que le joueur
// choisit une fois et dont il reçoit toutes les cartes, le code testeur qui ouvre l'accès à toutes les cartes, et la
// vérification d'un deck avant une partie (on ne joue que les cartes qu'on possède). Les règles d'ajout des
// exemplaires (versions foil et full art au-delà de la limite) sont dans src/moteur/collection.ts.

import { createHash, timingSafeEqual } from 'node:crypto';

import { ajouterCartes, cartesManquantes, collectionComplete, phraseManquantes } from '../moteur/collection.ts';
import type { Collection, Possession, Version } from '../moteur/collection.ts';
import { MODELES } from '../moteur/cartes.ts';
import { DECKS_DEPART, deckDepart, empereurParDefaut } from '../moteur/decks-depart.ts';
import type { DeckConstruit } from '../moteur/types.ts';
import type { Requetes, Sql } from './base.ts';
import { Limiteur } from './comptes.ts';
import { ErreurAcces } from './parties.ts';

/** Ce que la page reçoit : le deck de départ choisi (null : pas encore), l'accès des testeurs, les cartes. */
export interface CollectionVue { deckDepart: string | null; accesComplet: boolean; cartes: Collection }

interface LigneCollection { carte: string; normal: number; foil: boolean; full_art: boolean; full_art_foil: boolean }

const MINUTE = 60_000;
const empreinte = (texte: string) => createHash('sha256').update(texte.trim()).digest();

export class Collections {
  private readonly sql: Sql;
  /** Empreinte du code testeur (variable CODE_TESTEUR) ; null : aucun code n'ouvre l'accès complet. */
  private readonly codeTesteur: Buffer | null;
  private readonly limites: Limiteur;

  constructor(sql: Sql, codeTesteur: string | undefined, limites = new Limiteur()) {
    this.sql = sql;
    this.codeTesteur = codeTesteur?.trim() ? empreinte(codeTesteur) : null;
    this.limites = limites;
  }

  /** La collection d'un compte. Un testeur possède toutes les cartes, au nombre qu'un deck peut en contenir. */
  async lire(compteId: number, sql: Requetes = this.sql): Promise<CollectionVue> {
    const [c] = await sql.requete<{ deck_depart: string | null; acces_complet: boolean }>('SELECT deck_depart, acces_complet FROM comptes WHERE id = $1', [compteId]);
    if (!c) throw new ErreurAcces(401, 'Connectez-vous d\'abord.');
    const lignes = await sql.requete<LigneCollection>('SELECT carte, normal, foil, full_art, full_art_foil FROM collection WHERE compte_id = $1', [compteId]);
    const cartes: Collection = Object.fromEntries(lignes.map((l) => [l.carte, { normal: l.normal, foil: l.foil, fullArt: l.full_art, fullArtFoil: l.full_art_foil }]));
    if (c.acces_complet) {
      // Les versions déjà obtenues restent ; les exemplaires normaux sont au complet.
      for (const [id, p] of Object.entries(collectionComplete())) cartes[id] = { ...(cartes[id] ?? p), normal: p.normal };
    }
    return { deckDepart: c.deck_depart, accesComplet: c.acces_complet, cartes };
  }

  /** Ajoute des cartes à la collection (un id par exemplaire) : ce que chacune est devenue (version, ou null si plus rien à gagner). */
  /**
   * Ajouts à la collection d'un compte faits l'un après l'autre (le serveur n'a qu'un processus) : chacun lit la
   * collection puis écrit des nombres ; deux paquets ouverts en même temps avec la même carte en perdaient un exemplaire.
   */
  private readonly verrous = new Map<number, Promise<unknown>>();

  /** Fait f quand les ajouts précédents à la collection de ce compte sont finis (f ne doit pas rappeler `ajouter`). */
  verrouiller<T>(compteId: number, f: () => Promise<T>): Promise<T> {
    const avant = this.verrous.get(compteId) ?? Promise.resolve();
    const suite = avant.then(f);
    const fin = suite.catch(() => undefined);
    this.verrous.set(compteId, fin);
    void fin.then(() => { if (this.verrous.get(compteId) === fin) this.verrous.delete(compteId); });
    return suite;
  }

  ajouter(compteId: number, ids: readonly (string | { id: string; version: Version })[]): Promise<{ id: string; version: Version | null; nouvelle: boolean }[]> {
    return this.verrouiller(compteId, () => this.sql.transaction((tx) => this.ajouterDans(tx, compteId, ids)));
  }

  /** Les ajouts eux-mêmes, dans la transaction donnée, sous le verrou du compte (`verrouiller`). */
  async ajouterDans(sql: Requetes, compteId: number, ids: readonly (string | { id: string; version: Version })[]): Promise<{ id: string; version: Version | null; nouvelle: boolean }[]> {
    const lignes = await sql.requete<LigneCollection>('SELECT carte, normal, foil, full_art, full_art_foil FROM collection WHERE compte_id = $1', [compteId]);
    const actuelle: Collection = Object.fromEntries(lignes.map((l) => [l.carte, { normal: l.normal, foil: l.foil, fullArt: l.full_art, fullArtFoil: l.full_art_foil }]));
    const r = ajouterCartes(actuelle, ids);
    for (const [id, p] of Object.entries(r.changees) as [string, Possession][]) {
      await sql.requete(
        `INSERT INTO collection (compte_id, carte, normal, foil, full_art, full_art_foil) VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (compte_id, carte) DO UPDATE SET normal = $3, foil = $4, full_art = $5, full_art_foil = $6`,
        [compteId, id, p.normal, p.foil, p.fullArt, p.fullArtFoil],
      );
    }
    return r.obtenues;
  }

  /** Premier choix du joueur : un des decks de départ (pas un deck de référence), dont il reçoit toutes les cartes. Une seule fois par compte. */
  async choisirDepart(compteId: number, idDeck: unknown): Promise<CollectionVue> {
    const deck = DECKS_DEPART.find((d) => d.id === idDeck);
    if (!deck) throw new ErreurAcces(400, 'Deck de départ inconnu.');
    const d = deckDepart(deck.id);
    // Le choix et les cartes dans une même transaction : un arrêt entre les deux ne laisse plus un deck choisi sans ses cartes.
    await this.verrouiller(compteId, () => this.sql.transaction(async (tx) => {
      // La condition « pas encore choisi » est dans la requête : deux clics rapprochés ne donnent pas deux fois les cartes.
      const pris = await tx.requete('UPDATE comptes SET deck_depart = $2 WHERE id = $1 AND deck_depart IS NULL RETURNING id', [compteId, deck.id]);
      if (!pris.length) throw new ErreurAcces(409, 'Vous avez déjà choisi votre deck de départ.');
      // Ses 40 cartes et son Empereur (depuis le retrait de l'Empereur témoin, le 13/12/2026, personne n'en a d'office).
      await this.ajouterDans(tx, compteId, [...d.cartes, d.empereur ?? empereurParDefaut(d.divinite)]);
    }));
    return this.lire(compteId);
  }

  /** Code testeur : un bon code ouvre l'accès à toutes les cartes. Les essais sont limités. */
  async debloquer(compteId: number, code: unknown, ip: string): Promise<CollectionVue> {
    if (!this.limites.autoriser(`code:${ip}`, 10, 15 * MINUTE) || !this.limites.autoriser(`code:${compteId}`, 5, 15 * MINUTE)) {
      throw new ErreurAcces(429, 'Trop de tentatives : réessayez dans quelques minutes.');
    }
    const ok = this.codeTesteur !== null && typeof code === 'string' && timingSafeEqual(empreinte(code), this.codeTesteur);
    if (!ok) throw new ErreurAcces(403, 'Ce code n\'est pas valable.');
    await this.sql.requete('UPDATE comptes SET acces_complet = TRUE WHERE id = $1', [compteId]);
    return this.lire(compteId);
  }

  /** Le deck donné d'office à un joueur qui n'en envoie pas : son deck de départ (le premier deck de départ pour un testeur qui n'en a pas ; un deck de référence reçu avant le 20/12/2026 reste le sien). */
  async deckParDefaut(compteId: number): Promise<{ depart: string }> {
    const vue = await this.lire(compteId);
    if (vue.deckDepart) return { depart: vue.deckDepart };
    if (vue.accesComplet) return { depart: DECKS_DEPART[0]!.id };
    throw new ErreurAcces(403, 'Choisissez d\'abord votre deck de départ.', 'deck_depart_requis');
  }

  /** Refuse un deck dont le joueur ne possède pas toutes les cartes, en disant lesquelles manquent. */
  async verifierDeck(compteId: number, deck: DeckConstruit): Promise<void> {
    const cartes = (await this.lire(compteId)).cartes;
    const manquantes = cartesManquantes(cartes, deck.cartes);
    if (manquantes.length) throw new ErreurAcces(403, `Ce deck contient des cartes que vous ne possédez pas. ${phraseManquantes(manquantes)}`, 'cartes_manquantes');
    if (deck.empereur && cartesManquantes(cartes, [deck.empereur]).length) {
      throw new ErreurAcces(403, `Vous ne possédez pas l'Empereur de ce deck (${MODELES.get(deck.empereur)?.nom ?? deck.empereur}).`, 'cartes_manquantes');
    }
  }
}
