// Ce que le compte d'un joueur garde de ses parties et de ses decks (étape 5, 13/12/2026 ; demande de Julian : plus rien
// du joueur n'est gardé par le navigateur) :
//
// - DecksJoueurs : ses decks (6 au plus, 40 cartes chacun pour être jouables ; règles dans src/moteur/decks-joueur.ts),
//   et le deck qu'il apporte à une partie (un de ses decks, ou un deck de départ), vérifié contre sa collection ;
// - Sauvegardes : ses parties « Jouer seul » (graine, options, actions) : celle en cours, et ses points de sauvegarde.

import { DECKS_DEPART, deckDepart } from '../moteur/decks-depart.ts';
import { DECKS_MAX, deckDeListe, diviniteDuDeck, estEmpereur, etatDeck, lireListe } from '../moteur/decks-joueur.ts';
import type { DeckJoueur, ListeDeck } from '../moteur/decks-joueur.ts';
import { ErreurRegle } from '../moteur/types.ts';
import type { DeckConstruit } from '../moteur/types.ts';
import type { Sql } from './base.ts';
import type { Collections } from './collection.ts';
import { ErreurAcces } from './parties.ts';

interface LigneDeck { id: number; nom: string; empereur: string | null; cartes: unknown; modifie_le: Date | string }

const json = (v: unknown) => (typeof v === 'string' ? JSON.parse(v) : v);
const date = (v: Date | string) => (v instanceof Date ? v.toISOString() : String(v));

/** Une erreur des règles du deck devient un refus 400, avec son message. */
function lire(brut: unknown): ListeDeck {
  try { return lireListe(brut); } catch (err) {
    if (err instanceof ErreurRegle) throw new ErreurAcces(400, err.message);
    throw err;
  }
}

export class DecksJoueurs {
  private readonly sql: Sql;
  private readonly collections: Collections;

  constructor(sql: Sql, collections: Collections) {
    this.sql = sql;
    this.collections = collections;
  }

  async lister(compteId: number): Promise<DeckJoueur[]> {
    const lignes = await this.sql.requete<LigneDeck>('SELECT id, nom, empereur, cartes, modifie_le FROM decks WHERE compte_id = $1 ORDER BY id', [compteId]);
    // Un Empereur retiré du jeu depuis : le deck n'en a plus (il est grisé jusqu'à ce qu'on en choisisse un).
    return lignes.map((l) => ({ id: l.id, nom: l.nom, empereur: estEmpereur(l.empereur) ? l.empereur : null, cartes: json(l.cartes), modifieLe: date(l.modifie_le) }));
  }

  /** Un nouveau deck (vide, copie d'un deck de départ ou d'un code), dans la limite de 6. */
  async creer(compteId: number, brut: unknown): Promise<DeckJoueur> {
    const l = lire(brut);
    // La limite est dans la requête : deux créations rapprochées ne font pas un 7e deck.
    const [ligne] = await this.sql.requete<LigneDeck>(
      `INSERT INTO decks (compte_id, nom, divinite, empereur, cartes)
       SELECT $1, $2, $3, $4, $5 WHERE (SELECT count(*) FROM decks WHERE compte_id = $1) < ${DECKS_MAX}
       RETURNING id, nom, empereur, cartes, modifie_le`,
      [compteId, l.nom, diviniteDuDeck(l), l.empereur, JSON.stringify(l.cartes)],
    );
    if (!ligne) throw new ErreurAcces(409, `Vous avez déjà ${DECKS_MAX} decks : supprimez-en un pour en créer un autre.`, 'decks_max');
    return { id: ligne.id, ...l, modifieLe: date(ligne.modifie_le) };
  }

  async modifier(compteId: number, id: number, brut: unknown): Promise<DeckJoueur> {
    const l = lire(brut);
    const [ligne] = await this.sql.requete<LigneDeck>(
      `UPDATE decks SET nom = $3, divinite = $4, empereur = $5, cartes = $6, modifie_le = now() WHERE id = $2 AND compte_id = $1
       RETURNING id, modifie_le`,
      [compteId, id, l.nom, diviniteDuDeck(l), l.empereur, JSON.stringify(l.cartes)],
    );
    if (!ligne) throw new ErreurAcces(404, 'Ce deck n\'existe plus.');
    return { id, ...l, modifieLe: date(ligne.modifie_le) };
  }

  async supprimer(compteId: number, id: number): Promise<void> {
    await this.sql.requete('DELETE FROM decks WHERE id = $2 AND compte_id = $1', [compteId, id]);
  }

  /**
   * Le deck qu'un joueur apporte à une partie : { mien: id } (un de ses decks), { depart: id } (un deck de départ),
   * ou rien (son deck de départ ; le premier des six pour un testeur qui n'en a pas choisi). Refusé s'il n'a pas
   * 40 cartes ou s'il y manque des cartes de la collection du joueur.
   */
  async pourPartie(compteId: number, brut: unknown): Promise<DeckConstruit> {
    const choix = (typeof brut === 'object' && brut !== null ? brut : {}) as { mien?: unknown; depart?: unknown };
    let deck: DeckConstruit;
    if (choix.mien !== undefined) {
      const l = (await this.lister(compteId)).find((d) => d.id === Number(choix.mien));
      if (!l) throw new ErreurAcces(404, 'Ce deck n\'existe plus.');
      const etat = etatDeck(l, null);
      if (!etat.jouable) throw new ErreurAcces(400, `« ${l.nom} » ne peut pas être joué : ${etat.raison}.`, 'deck_incomplet');
      deck = deckDeListe(l, `mien:${l.id}`);
    } else {
      const id = typeof choix.depart === 'string' ? choix.depart : (await this.collections.deckParDefaut(compteId)).depart;
      if (!DECKS_DEPART.some((d) => d.id === id)) throw new ErreurAcces(400, 'Deck de départ inconnu.');
      deck = { ...deckDepart(id), ref: `depart:${id}` };
    }
    await this.collections.verifierDeck(compteId, deck);
    return deck;
  }

  /**
   * Le deck de l'Ordinateur, choisi par le joueur pour tester une affiche (demande de Julian du 16/12/2026) : un deck de
   * départ ({depart}) ou un des decks du joueur ({mien}, 40 cartes et un Empereur), sans vérifier la collection (ce
   * n'est pas le joueur qui le joue). Rien, ou « aleatoire » : undefined, l'Ordinateur tire un deck de départ au hasard.
   */
  async pourOrdinateur(compteId: number, brut: unknown): Promise<DeckConstruit | undefined> {
    if (brut === undefined || brut === null || brut === 'aleatoire') return undefined;
    const choix = (typeof brut === 'object' ? brut : {}) as { mien?: unknown; depart?: unknown };
    if (choix.mien !== undefined) {
      const l = (await this.lister(compteId)).find((d) => d.id === Number(choix.mien));
      if (!l) throw new ErreurAcces(404, 'Le deck de l\'ordinateur n\'existe plus.');
      const etat = etatDeck(l, null);
      if (!etat.jouable) throw new ErreurAcces(400, `L'ordinateur ne peut pas jouer « ${l.nom} » : ${etat.raison}.`, 'deck_incomplet');
      return deckDeListe(l, `mien:${l.id}`);
    }
    if (typeof choix.depart !== 'string' || !DECKS_DEPART.some((d) => d.id === choix.depart)) throw new ErreurAcces(400, 'Deck de l\'ordinateur inconnu.');
    return { ...deckDepart(choix.depart), ref: `depart:${choix.depart}` };
  }
}

/** Taille d'une sauvegarde : une longue partie fait quelques centaines de kilo-octets. */
export const TAILLE_SAUVEGARDE_MAX = 2_000_000;
const POINTS_MAX = 30;

export interface DonneesLocales { graine: number; options: Record<string, unknown>; actions: unknown[] }
export interface PointSauvegarde { id: number; nom: string; date: string; actions: number }

function lireDonnees(brut: unknown): DonneesLocales {
  const d = (typeof brut === 'object' && brut !== null ? brut : {}) as Partial<DonneesLocales>;
  if (typeof d.graine !== 'number' || !Array.isArray(d.actions) || typeof d.options !== 'object' || d.options === null) {
    throw new ErreurAcces(400, 'Sauvegarde invalide : graine, options et actions attendues.');
  }
  return { graine: d.graine, options: d.options, actions: d.actions };
}

export class Sauvegardes {
  private readonly sql: Sql;
  constructor(sql: Sql) { this.sql = sql; }

  /** La partie « Jouer seul » en cours (null : aucune). */
  async enCours(compteId: number): Promise<DonneesLocales | null> {
    const [l] = await this.sql.requete<{ donnees: unknown }>('SELECT donnees FROM sauvegardes WHERE compte_id = $1 AND nom IS NULL', [compteId]);
    return l ? json(l.donnees) as DonneesLocales : null;
  }

  async ecrireEnCours(compteId: number, brut: unknown): Promise<void> {
    const d = lireDonnees(brut);
    await this.sql.requete(
      `INSERT INTO sauvegardes (compte_id, nom, donnees, actions) VALUES ($1, NULL, $2, $3)
       ON CONFLICT (compte_id) WHERE nom IS NULL DO UPDATE SET donnees = EXCLUDED.donnees, actions = EXCLUDED.actions, modifie_le = now()`,
      [compteId, JSON.stringify(d), d.actions.length],
    );
  }

  async effacerEnCours(compteId: number): Promise<void> {
    await this.sql.requete('DELETE FROM sauvegardes WHERE compte_id = $1 AND nom IS NULL', [compteId]);
  }

  async points(compteId: number): Promise<PointSauvegarde[]> {
    const lignes = await this.sql.requete<{ id: number; nom: string; modifie_le: Date | string; actions: number }>(
      'SELECT id, nom, modifie_le, actions FROM sauvegardes WHERE compte_id = $1 AND nom IS NOT NULL ORDER BY modifie_le DESC, id DESC', [compteId],
    );
    return lignes.map((l) => ({ id: l.id, nom: l.nom, date: date(l.modifie_le), actions: l.actions }));
  }

  /** Un point de sauvegarde nommé ; au-delà de 30, les plus anciens s'effacent. */
  async creerPoint(compteId: number, nomBrut: unknown, brut: unknown): Promise<PointSauvegarde> {
    const d = lireDonnees(brut);
    const nom = (typeof nomBrut === 'string' ? nomBrut.trim() : '').slice(0, 60) || 'Point de sauvegarde';
    const [l] = await this.sql.requete<{ id: number; modifie_le: Date | string }>(
      'INSERT INTO sauvegardes (compte_id, nom, donnees, actions) VALUES ($1, $2, $3, $4) RETURNING id, modifie_le',
      [compteId, nom, JSON.stringify(d), d.actions.length],
    );
    await this.sql.requete(
      `DELETE FROM sauvegardes WHERE compte_id = $1 AND nom IS NOT NULL AND id NOT IN (
         SELECT id FROM sauvegardes WHERE compte_id = $1 AND nom IS NOT NULL ORDER BY modifie_le DESC, id DESC LIMIT ${POINTS_MAX})`,
      [compteId],
    );
    return { id: l!.id, nom, date: date(l!.modifie_le), actions: d.actions.length };
  }

  async lirePoint(compteId: number, id: number): Promise<DonneesLocales> {
    const [l] = await this.sql.requete<{ donnees: unknown }>('SELECT donnees FROM sauvegardes WHERE compte_id = $1 AND id = $2 AND nom IS NOT NULL', [compteId, id]);
    if (!l) throw new ErreurAcces(404, 'Ce point de sauvegarde n\'existe plus.');
    return json(l.donnees) as DonneesLocales;
  }

  async supprimerPoint(compteId: number, id: number): Promise<void> {
    await this.sql.requete('DELETE FROM sauvegardes WHERE compte_id = $1 AND id = $2 AND nom IS NOT NULL', [compteId, id]);
  }
}
