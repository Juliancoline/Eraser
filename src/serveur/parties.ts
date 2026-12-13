// Parties en cours : état complet côté serveur, sièges protégés par jeton, abonnés en direct, sauvegarde dans la base
// de données ou dans un dossier (stockage.ts).

import { randomBytes, randomInt } from 'node:crypto';

import { bilanVide, compterBilan } from '../moteur/bilan.ts';
import type { Bilan } from '../moteur/bilan.ts';
import { appliquer, creerPartie } from '../moteur/partie.ts';
import { decksParDefaut, lireDeck } from '../moteur/decks-depart.ts';
import { evenementsPour, vuePour } from '../moteur/vue.ts';
import { ErreurRegle } from '../moteur/types.ts';
import type { Action, Etat, Evenement, IdJoueur, OptionsRegles } from '../moteur/types.ts';
import type { Vue } from '../moteur/vue.ts';
import { StockageFichiers } from './stockage.ts';
import type { StockageParties } from './stockage.ts';
import type { FinDePartie } from './boutique.ts';

/** Compte connecté qui occupe un siège (étape 3) : son pseudo est montré aux deux joueurs. */
export interface JoueurCompte { id: number; pseudo: string }

/** Ce que reçoit un joueur à chaque changement. */
export interface Message {
  vue: Vue;
  evenements: Evenement[];
  /** Sièges occupés et joueurs actuellement connectés. */
  sieges: [boolean, boolean];
  connectes: [boolean, boolean];
  code: string;
  /** Premier message d'une connexion : evenements contient alors l'historique récent, et noms les pions déjà vus. */
  initial?: boolean;
  noms?: Record<string, string>;
  /** Bilan de la partie depuis son début (pions éliminés, cartes jouées), tenu à jour à chaque action. */
  bilan: Bilan;
  /** Code de la partie de revanche, dès qu'un des deux joueurs l'a demandée (la partie est alors terminée). */
  revanche?: string;
  /** Pseudo du compte de chaque siège (null : siège libre, ou joueur sans compte). */
  pseudos: [string | null, string | null];
}

/** Une partie en cours d'un compte, pour la reprendre de n'importe quel appareil. */
export interface PartieDuCompte extends Siege { adversaire: string | null; commencee: boolean; tour: number; creeeLe: string }

/** Siège d'un joueur : ce que renvoient creer, rejoindre et revanche. */
export interface Siege { code: string; jeton: string; joueur: IdJoueur }

/** Options qu'un créateur peut régler avant la première action (les autres se fixent à la création). */
export type OptionsReglables = Partial<Pick<OptionsRegles, 'chronoSecondes' | 'bacASable'>>;

export interface Abonne { joueur: IdJoueur | null; envoyer: (m: Message) => void }

interface Partie {
  code: string;
  etat: Etat;
  jetons: [string | null, string | null];
  /** Compte connecté de chaque siège, s'il y en a un. */
  comptes: [JoueurCompte | null, JoueurCompte | null];
  creeeLe: string;
  abonnes: Set<Abonne>;
  /** Événements récents (non filtrés) et noms des pions, pour qu'un joueur qui se reconnecte retrouve le journal. */
  evenements: Evenement[];
  noms: Record<string, string>;
  /** Bilan de toute la partie (les événements gardés ne remontent pas forcément au début). */
  bilan: Bilan;
  /** Revanche demandée : code de la nouvelle partie et siège qu'y a pris chaque joueur de celle-ci (par ancien siège). */
  revanche: { code: string; sieges: [Siege | null, Siege | null] } | null;
}

const EVENEMENTS_GARDES = 400;
const CHRONO_MIN = 10;
const CHRONO_MAX = 600;

/** Bilan d'une partie rejouée depuis sa graine, ses options et son historique. */
function bilanRejoue(etat: Etat): Bilan {
  let rejoue = creerPartie({ graine: etat.graine, options: etat.options });
  let bilan = bilanVide();
  for (const a of etat.historique) {
    const r = appliquer(rejoue, a);
    rejoue = r.etat;
    bilan = compterBilan(bilan, r.evenements);
  }
  return bilan;
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sans I, O, 0, 1 : codes faciles à dicter

export class ErreurAcces extends Error {
  readonly statut: number;
  /** Mot que l'interface reconnaît pour proposer une suite (email_non_confirme : « Renvoyer l'e-mail »). */
  readonly raison?: string;
  constructor(statut: number, message: string, raison?: string) {
    super(message);
    this.statut = statut;
    if (raison) this.raison = raison;
  }
}

/**
 * Les options qu'un joueur règle depuis la page (création, salon) : le chrono et le bac à sable, rien d'autre ; les
 * règles du jeu et les decks ne viennent jamais de la page.
 */
export function lireOptionsReglables(options: unknown): OptionsReglables {
  const reglees: OptionsReglables = {};
  if (typeof options !== 'object' || options === null || Array.isArray(options)) return reglees;
  for (const [cle, valeur] of Object.entries(options)) {
    if (cle === 'chronoSecondes') {
      if (valeur !== null && !(typeof valeur === 'number' && Number.isInteger(valeur) && valeur >= CHRONO_MIN && valeur <= CHRONO_MAX)) {
        throw new ErreurAcces(400, `Chrono invalide : un nombre entier de secondes de ${CHRONO_MIN} à ${CHRONO_MAX}, ou aucun chrono.`);
      }
      reglees.chronoSecondes = valeur;
    } else if (cle === 'bacASable') {
      if (typeof valeur !== 'boolean') throw new ErreurAcces(400, 'Bac à sable invalide : vrai ou faux attendu.');
      reglees.bacASable = valeur;
    } else throw new ErreurAcces(400, `Option non réglable : « ${cle} ».`);
  }
  return reglees;
}

export class Parties {
  private readonly parties = new Map<string, Partie>();
  private readonly stockage: StockageParties | null;

  /**
   * source : un dossier de fichiers (chemin), aucun stockage (null), ou un stockage avec les parties déjà lues
   * (la base de données, voir Parties.ouvrir).
   */
  constructor(source: string | StockageParties | null = null, sauvees?: unknown[]) {
    if (typeof source === 'string') {
      const fichiers = new StockageFichiers(source);
      this.stockage = fichiers;
      sauvees = fichiers.lire();
    } else this.stockage = source;
    for (const d of (sauvees ?? []) as Record<string, any>[]) this.charger(d);
  }

  /** Parties gardées dans la base de données. */
  static async ouvrir(stockage: StockageParties & { lire(): Promise<unknown[]> }): Promise<Parties> {
    return new Parties(stockage, await stockage.lire());
  }

  /** Attend la fin des sauvegardes en cours (arrêt du serveur). */
  vider(): Promise<void> { return this.stockage?.vider() ?? Promise.resolve(); }

  private charger(d: Record<string, any>): void {
    try {
      // Les parties sauvegardées avant le jeu en decks construits seul (version 1) ne se rejouent plus (accord de
      // Julian du 12/12/2026) : elles sont ignorées.
      if (d.etat?.version !== 2) return;
      const evenements: Evenement[] = d.evenements ?? [];
      // Le bilan est recalculé en rejouant la partie. Si elle ne se rejoue plus (règles changées depuis), on garde
      // le bilan sauvegardé, ou à défaut celui des événements gardés.
      let bilan: Bilan;
      try {
        bilan = bilanRejoue(d.etat);
      } catch {
        bilan = d.bilan ?? compterBilan(bilanVide(), evenements);
      }
      this.parties.set(d.code, {
        code: d.code, etat: d.etat, jetons: d.jetons, comptes: d.comptes ?? [null, null], creeeLe: d.creeeLe, abonnes: new Set(), evenements,
        noms: d.noms ?? {}, bilan, revanche: d.revanche ?? null,
      });
    } catch (err) {
      console.error(`Partie illisible ignorée : ${d?.code}`, err);
    }
  }

  get nombre(): number { return this.parties.size; }

  /**
   * Crée une partie. Chaque joueur a un deck : celui que le créateur envoie (deck), sinon un deck de départ donné
   * d'office ; chacun peut changer le sien dans le salon, tant que la partie n'a pas commencé (choisirDeck).
   */
  creer(options: Partial<OptionsRegles> = {}, deck?: unknown, compte: JoueurCompte | null = null): Siege {
    let code: string;
    do code = Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
    while (this.parties.has(code));
    const jeton = randomBytes(24).toString('hex');
    let etat: Etat;
    try {
      const decks = [...(options.decksConstruits ?? decksParDefaut())] as NonNullable<OptionsRegles['decksConstruits']>;
      if (deck !== undefined) decks[0] = lireDeck(deck);
      etat = creerPartie({ graine: randomInt(2 ** 32), options: { ...options, decksConstruits: decks } });
    } catch (err) {
      // Options ou deck refusés par le moteur (deck invalide…).
      if (err instanceof ErreurRegle) throw new ErreurAcces(400, err.message);
      throw err;
    }
    const partie: Partie = {
      code,
      etat,
      jetons: [jeton, null],
      comptes: [compte, null],
      creeeLe: new Date().toISOString(),
      abonnes: new Set(),
      evenements: [],
      noms: {},
      bilan: bilanVide(),
      revanche: null,
    };
    this.parties.set(code, partie);
    this.sauver(partie);
    return { code, jeton, joueur: 0 };
  }

  rejoindre(code: string, deck?: unknown, compte: JoueurCompte | null = null): Siege {
    const p = this.partie(code);
    // Un compte qui a déjà un siège dans cette partie le retrouve (autre appareil, page rechargée) : le navigateur ne
    // garde plus les jetons des sièges (étape 5).
    const sien = compte ? p.comptes.findIndex((c) => c?.id === compte.id) : -1;
    if (sien >= 0 && p.jetons[sien]) return { code: p.code, jeton: p.jetons[sien]!, joueur: sien as IdJoueur };
    if (p.jetons[1]) throw new ErreurAcces(409, 'Cette partie a déjà deux joueurs.');
    if (deck !== undefined && !p.etat.historique.length) this.recreer(p, { decksConstruits: this.avecDeck(p, 1, deck) });
    const jeton = randomBytes(24).toString('hex');
    p.jetons[1] = jeton;
    p.comptes[1] = compte;
    this.sauver(p);
    this.diffuser(p, []);
    return { code: p.code, jeton, joueur: 1 };
  }

  /** Les parties pas encore terminées où ce compte a un siège, les plus récentes d'abord (menu « Reprendre »). */
  miennes(compteId: number): PartieDuCompte[] {
    const liste: PartieDuCompte[] = [];
    for (const p of this.parties.values()) {
      const joueur = p.comptes.findIndex((c) => c?.id === compteId);
      if (joueur < 0 || !p.jetons[joueur] || p.etat.resultat) continue;
      liste.push({
        code: p.code, jeton: p.jetons[joueur]!, joueur: joueur as IdJoueur, adversaire: p.comptes[joueur === 0 ? 1 : 0]?.pseudo ?? null,
        commencee: p.etat.historique.length > 0, tour: p.etat.tour, creeeLe: p.creeeLe,
      });
    }
    return liste.sort((a, b) => b.creeeLe.localeCompare(a.creeeLe));
  }

  /** Joueur correspondant au jeton (null pour un spectateur sans jeton). */
  joueurDe(code: string, jeton: string | null): IdJoueur | null {
    const p = this.partie(code);
    if (!jeton) return null;
    const i = p.jetons.indexOf(jeton);
    if (i < 0) throw new ErreurAcces(403, 'Jeton inconnu pour cette partie.');
    return i as IdJoueur;
  }

  abonner(code: string, abonne: Abonne): () => void {
    const p = this.partie(code);
    abonne.envoyer({ ...this.message(p, abonne.joueur, evenementsPour(p.evenements, abonne.joueur)), initial: true, noms: p.noms });
    p.abonnes.add(abonne);
    this.diffuser(p, []);
    return () => {
      p.abonnes.delete(abonne);
      this.diffuser(p, []);
    };
  }

  /** Applique une action au nom du joueur du jeton ; le champ joueur envoyé par le navigateur est ignoré. */
  agir(code: string, jeton: string, action: Action): void {
    const p = this.partie(code);
    const joueur = this.joueurDe(code, jeton);
    if (joueur === null) throw new ErreurAcces(403, 'Jeton requis.');
    if (!p.jetons[1]) throw new ErreurAcces(409, "En attente du second joueur.");
    try {
      const dejaFinie = p.etat.resultat !== null;
      const r = appliquer(p.etat, { ...action, joueur } as Action);
      p.etat = r.etat;
      if (!dejaFinie && p.etat.resultat) this.signalerFin(p);
      for (const pion of p.etat.pions) p.noms[pion.uid] = pion.nom;
      p.evenements.push(...r.evenements);
      p.bilan = compterBilan(p.bilan, r.evenements);
      if (p.evenements.length > EVENEMENTS_GARDES) p.evenements.splice(0, p.evenements.length - EVENEMENTS_GARDES);
      this.sauver(p);
      this.diffuser(p, r.evenements);
    } catch (err) {
      if (err instanceof ErreurRegle) throw new ErreurAcces(400, err.message);
      throw err;
    }
  }

  /**
   * Bac à sable : annule la dernière action de la partie (de l'un ou l'autre joueur) en la rejouant depuis sa graine.
   * Chaque abonné reçoit un message initial : son journal est reconstruit.
   */
  annuler(code: string, jeton: string): void {
    const p = this.partie(code);
    if (this.joueurDe(code, jeton) === null) throw new ErreurAcces(403, 'Jeton requis.');
    if (!p.etat.options.bacASable) throw new ErreurAcces(403, 'L\'annulation n\'est permise que dans une partie en bac à sable.');
    if (!p.etat.historique.length) throw new ErreurAcces(400, 'Rien à annuler.');
    let etat = creerPartie({ graine: p.etat.graine, options: p.etat.options });
    const evenements: Evenement[] = [];
    const noms: Record<string, string> = {};
    for (const a of p.etat.historique.slice(0, -1)) {
      const r = appliquer(etat, a);
      etat = r.etat;
      evenements.push(...r.evenements);
      for (const pion of etat.pions) noms[pion.uid] = pion.nom;
    }
    p.etat = etat;
    p.bilan = compterBilan(bilanVide(), evenements); // tous les événements du rejeu, avant de n'en garder que les derniers
    p.evenements = evenements.slice(-EVENEMENTS_GARDES);
    p.noms = noms;
    this.sauver(p);
    for (const a of p.abonnes) a.envoyer({ ...this.message(p, a.joueur, evenementsPour(p.evenements, a.joueur)), initial: true, noms: p.noms });
  }

  /**
   * Réglages d'avant-partie : le créateur (siège 0) change le chrono ou le bac à sable tant qu'aucune action n'a été
   * jouée. La partie est recréée avec la même graine et les options fusionnées, puis envoyée à tous les abonnés.
   */
  regler(code: string, jeton: string, options: unknown): void {
    const p = this.partie(code);
    if (this.joueurDe(code, jeton) !== 0) throw new ErreurAcces(403, 'Seul le créateur de la partie peut en régler les options.');
    if (p.etat.historique.length) throw new ErreurAcces(400, 'La partie a commencé : ses options ne peuvent plus changer.');
    if (typeof options !== 'object' || options === null || Array.isArray(options)) throw new ErreurAcces(400, 'Options requises.');
    this.recreer(p, lireOptionsReglables(options));
    this.sauver(p);
    this.diffuser(p, []);
  }

  /**
   * Salon : un joueur choisit son deck (un deck de départ, { depart: id }, ou un deck complet) tant qu'aucune action
   * n'a été jouée. La partie est recréée avec la même graine.
   */
  choisirDeck(code: string, jeton: string, deck: unknown): void {
    const p = this.partie(code);
    const joueur = this.joueurDe(code, jeton);
    if (joueur === null) throw new ErreurAcces(403, 'Jeton requis.');
    if (p.etat.historique.length) throw new ErreurAcces(400, 'La partie a commencé : les decks ne peuvent plus changer.');
    this.recreer(p, { decksConstruits: this.avecDeck(p, joueur, deck) });
    this.sauver(p);
    this.diffuser(p, []);
  }

  /** Decks de la partie, celui du joueur remplacé par le deck envoyé (vérifié par lireDeck, puis par le moteur). */
  private avecDeck(p: Partie, joueur: IdJoueur, deck: unknown): NonNullable<OptionsRegles['decksConstruits']> {
    const decks = [...(p.etat.options.decksConstruits ?? decksParDefaut())] as NonNullable<OptionsRegles['decksConstruits']>;
    try {
      decks[joueur] = lireDeck(deck);
    } catch (err) {
      if (err instanceof ErreurRegle) throw new ErreurAcces(400, err.message);
      throw err;
    }
    return decks;
  }

  /** Recrée une partie pas encore commencée avec la même graine et les options changées. */
  private recreer(p: Partie, options: Partial<OptionsRegles>): void {
    try {
      p.etat = creerPartie({ graine: p.etat.graine, options: { ...p.etat.options, ...options } });
    } catch (err) {
      if (err instanceof ErreurRegle) throw new ErreurAcces(400, err.message);
      throw err;
    }
    p.evenements = [];
    p.noms = {};
    p.bilan = bilanVide();
  }

  /**
   * Revanche, une fois la partie terminée. Le premier joueur qui la demande crée une nouvelle partie (mêmes options,
   * nouvelle graine) où il prend le siège 0 ; l'autre joueur, en la demandant à son tour, y prend le siège 1. Un joueur
   * qui la redemande retrouve son siège. Les abonnés de l'ancienne partie reçoivent le code dans le champ revanche.
   */
  revanche(code: string, jeton: string | null): Siege {
    const p = this.partie(code);
    const joueur = this.joueurDe(code, jeton);
    if (joueur === null) throw new ErreurAcces(403, 'Seuls les deux joueurs de cette partie peuvent demander une revanche.');
    if (!p.etat.resultat) throw new ErreurAcces(400, 'La partie n\'est pas terminée.');
    const deja = p.revanche?.sieges[joueur];
    if (deja) return deja;
    if (!p.revanche) {
      // Chacun garde son deck : celui qui demande la revanche le premier prend le siège 0.
      const anciens = p.etat.options.decksConstruits ?? decksParDefaut();
      // Chaque siège garde aussi son compte.
      const siege = this.creer({ ...p.etat.options, decksConstruits: [anciens[joueur], anciens[joueur === 0 ? 1 : 0]] }, undefined, p.comptes[joueur]);
      p.revanche = { code: siege.code, sieges: [null, null] };
      p.revanche.sieges[joueur] = siege;
    } else {
      p.revanche.sieges[joueur] = this.rejoindre(p.revanche.code, undefined, p.comptes[joueur]);
    }
    this.sauver(p);
    this.diffuser(p, []);
    return p.revanche.sieges[joueur]!;
  }

  /**
   * Prévenu quand une partie se termine (étape 6 : la boutique donne leurs gains aux joueurs). Une erreur de ce côté
   * n'empêche pas la partie de continuer.
   */
  surFin: ((fin: FinDePartie) => Promise<void>) | null = null;

  private signalerFin(p: Partie): void {
    if (!this.surFin) return;
    const fin: FinDePartie = {
      cle: `${p.code}:${p.creeeLe}`, code: p.code, comptes: [p.comptes[0]?.id ?? null, p.comptes[1]?.id ?? null],
      vainqueur: p.etat.resultat!.vainqueur, tours: p.etat.tour, bacASable: !!p.etat.options.bacASable,
    };
    this.surFin(fin).catch((err) => console.error('Gains de fin de partie :', err));
  }

  private partie(code: string): Partie {
    const p = this.parties.get(String(code).toUpperCase());
    if (!p) throw new ErreurAcces(404, 'Partie introuvable.');
    return p;
  }

  private message(p: Partie, joueur: IdJoueur | null, evenements: Evenement[]): Message {
    const connectes: [boolean, boolean] = [false, false];
    for (const a of p.abonnes) if (a.joueur !== null) connectes[a.joueur] = true;
    return {
      vue: vuePour(p.etat, joueur), evenements, sieges: [p.jetons[0] !== null, p.jetons[1] !== null], connectes, code: p.code,
      bilan: p.bilan, ...(p.revanche ? { revanche: p.revanche.code } : {}),
      pseudos: [p.comptes[0]?.pseudo ?? null, p.comptes[1]?.pseudo ?? null],
    };
  }

  private diffuser(p: Partie, evenements: Evenement[]): void {
    for (const a of p.abonnes) a.envoyer(this.message(p, a.joueur, evenementsPour(evenements, a.joueur)));
  }

  private sauver(p: Partie): void {
    this.stockage?.ecrire(p.code, {
      code: p.code, creeeLe: p.creeeLe, jetons: p.jetons, comptes: p.comptes, etat: p.etat, evenements: p.evenements, noms: p.noms, bilan: p.bilan,
      revanche: p.revanche,
    });
  }
}
