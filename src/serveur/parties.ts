// Parties en cours : état complet côté serveur, sièges protégés par jeton, abonnés en direct, sauvegarde dans la base
// de données ou dans un dossier (stockage.ts).

import { randomBytes, randomInt } from 'node:crypto';

import { bilanVide, compterBilan } from '../moteur/bilan.ts';
import { attente, forcer } from '../moteur/chrono.ts';
import type { GenreAttente } from '../moteur/chrono.ts';
import { REGLES_EN_LIGNE } from '../moteur/en-ligne.ts';
import type { ReglesEnLigne } from '../moteur/en-ligne.ts';
import type { Bilan } from '../moteur/bilan.ts';
import { appliquer, creerPartie } from '../moteur/partie.ts';
import { DECKS_DU_JEU, deckDepart, decksParDefaut, lireDeck } from '../moteur/decks-depart.ts';
import { NIVEAUX, NOMS_NIVEAUX } from '../ia/ia.ts';
import type { MemoireIA, Niveau } from '../ia/ia.ts';
import { evenementsPour, vuePour } from '../moteur/vue.ts';
import { ErreurRegle } from '../moteur/types.ts';
import type { Action, DeckConstruit, Etat, Evenement, IdJoueur, OptionsRegles } from '../moteur/types.ts';
import type { Resolution } from '../moteur/partie.ts';
import type { Vue } from '../moteur/vue.ts';
import { estFinie, StockageFichiers } from './stockage.ts';
import type { StockageParties } from './stockage.ts';
import type { FinDePartie } from './boutique.ts';
import type { Penseur } from './ordinateur.ts';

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
  /** Partie trouvée par la file d'attente (étape 7) : chrono imposé, ni salon, ni bac à sable, ni annulation. */
  trouvee?: true;
  /** Chrono imposé en cours : temps restant (ms) du joueur attendu, sur une limite de limite secondes. */
  chrono?: ChronoMessage;
  /** Partie contre l'ordinateur : son siège et son niveau (son pseudo est dans pseudos). */
  ordinateur?: { joueur: IdJoueur; niveau: Niveau };
  /** Discussion : toutes les lignes gardées dans un message initial, sinon les lignes nouvelles seulement. */
  chat?: LigneChat[];
  /** La partie n'existe plus : son créateur l'a quittée avant qu'elle commence (salon, « Retour »). */
  fermee?: true;
}

/** Une ligne de la discussion d'une partie. */
export interface LigneChat { joueur: IdJoueur; texte: string; le: string }

export interface ChronoMessage { restant: number; limite: number; joueur: IdJoueur; genre: GenreAttente; adverse: boolean }

/** Le chrono imposé d'une partie trouvée : fin est une heure (ms depuis 1970). */
interface ChronoPartie {
  cle: string;
  joueur: IdJoueur;
  genre: GenreAttente;
  adverse: boolean;
  limite: number;
  fin: number;
  /** Le temps du tour, mis de côté pendant un choix demandé à l'adversaire. */
  suspendu?: { cle: string; joueur: IdJoueur; limite: number; restant: number };
}

/** Une partie en cours d'un compte, pour la reprendre de n'importe quel appareil. */
export interface PartieDuCompte extends Siege { adversaire: string | null; commencee: boolean; tour: number; creeeLe: string; ordinateur?: true; trouvee?: true }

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
  /** Partie trouvée par la file d'attente (étape 7). */
  trouvee: boolean;
  /** Discussion entre les joueurs (les dernières lignes). */
  chat: LigneChat[];
  /** Chrono imposé (parties trouvées seulement). */
  chrono: ChronoPartie | null;
  /** Tours de suite que chaque joueur a laissé finir par le chrono. */
  manques: [number, number];
  /** Partie contre l'ordinateur : son siège, son niveau et la graine de son hasard (sauvegardés). */
  ordinateur: { joueur: IdJoueur; niveau: Niveau; graine: number } | null;
  /** Pas sauvegardés : le reste du plan de son tour, et s'il réfléchit en ce moment (et depuis combien d'échecs). */
  memoire?: MemoireIA | null;
  pense?: boolean;
  echecs?: number;
  /**
   * Revanche : le compte de l'ancien adversaire, seul à pouvoir prendre le siège 1 (gardé en mémoire ; sans lui,
   * un spectateur qui aurait lu le code pouvait prendre la place).
   */
  reservee?: number;
  /** Pas sauvegardés : la minuterie du chrono, et l'heure des derniers messages de chaque joueur (limite par minute). */
  minuterie?: ReturnType<typeof setTimeout>;
  envois: [number[], number[]];
  /** Pas sauvegardé : heure de la dernière activité (action, message, abonné qui arrive ou part), pour ranger(). */
  vu: number;
}

/** Une partie terminée sans personne qui la regarde quitte la mémoire au bout de ce temps sans activité (ranger). */
export const GARDE_FINIE_MS = 10 * 60_000;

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
    } else if (cle === 'modeJeu') {
      // Ancien mode « Beta test », devenu les règles du jeu le 17/12/2026 : une page restée ouverte peut encore l'envoyer.
      continue;
    } else throw new ErreurAcces(400, `Option non réglable : « ${cle} ».`);
  }
  return reglees;
}

/** L'Ordinateur d'une partie sauvegardée (null si ce n'en est pas une, ou s'il est illisible). */
function lireOrdinateur(o: unknown): Partie['ordinateur'] {
  const x = o as Partie['ordinateur'];
  if (!x || (x.joueur !== 0 && x.joueur !== 1) || !NIVEAUX.includes(x.niveau) || typeof x.graine !== 'number') return null;
  return { joueur: x.joueur, niveau: x.niveau, graine: x.graine };
}

export class Parties {
  private readonly parties = new Map<string, Partie>();
  private readonly stockage: StockageParties | null;
  /** Parties en cours de relecture (assurer), pour ne pas les relire deux fois à la fois. */
  private readonly relectures = new Map<string, Promise<void>>();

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
    // Les parties terminées ne sont pas gardées en mémoire quand le stockage sait les relire (demande de Julian du
    // 22/12/2026) : elles reviennent si on les redemande (écran de fin, revanche, lien), voir assurer.
    for (const d of (sauvees ?? []) as Record<string, any>[]) if (!this.stockage?.lireUne || !estFinie(d)) this.charger(d);
  }

  /**
   * Remet en mémoire une partie gardée dans le stockage, si elle n'y est plus (partie terminée rangée, ou pas chargée au
   * démarrage), avec la revanche qu'elle désigne. À appeler avant toute route qui nomme une partie par son code.
   */
  async assurer(brut: string, revanche = true): Promise<void> {
    const code = String(brut).toUpperCase();
    if (!this.parties.has(code) && this.stockage?.lireUne) {
      let r = this.relectures.get(code);
      if (!r) {
        r = (async () => {
          try {
            const d = await this.stockage!.lireUne!(code);
            if (d && !this.parties.has(code)) this.charger(d as Record<string, any>);
          } catch (err) {
            console.error(`Partie ${code} : relecture impossible`, err);
          }
        })().finally(() => this.relectures.delete(code));
        this.relectures.set(code, r);
      }
      await r;
    }
    const p = this.parties.get(code);
    if (p && revanche && p.revanche) await this.assurer(p.revanche.code, false);
  }

  /**
   * Retire de la mémoire les parties terminées que personne ne regarde depuis GARDE_FINIE_MS (elles restent dans le
   * stockage, relues par assurer). Rien n'est rangé sans stockage qui sache relire. Rend le nombre de parties rangées.
   */
  ranger(maintenant = Date.now()): number {
    if (!this.stockage?.lireUne) return 0;
    let n = 0;
    for (const p of this.parties.values()) {
      if (!p.etat.resultat || p.abonnes.size || p.pense || maintenant - p.vu < GARDE_FINIE_MS) continue;
      clearTimeout(p.minuterie);
      this.parties.delete(p.code);
      n++;
    }
    return n;
  }

  /** Range les parties terminées toutes les minutes (serveur en service ; les tests appellent ranger eux-mêmes). */
  demarrerRangement(): void {
    const t = setInterval(() => this.ranger(), 60_000);
    (t as { unref?: () => void }).unref?.();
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
        noms: d.noms ?? {}, bilan, revanche: d.revanche ?? null, trouvee: !!d.trouvee, chat: d.chat ?? [],
        // Après un redémarrage, le joueur attendu repart d'un temps plein (il a pu perdre la connexion).
        chrono: null, manques: d.manques ?? [0, 0], envois: [[], []], ordinateur: lireOrdinateur(d.ordinateur), vu: Date.now(),
      });
      this.armer(this.parties.get(d.code)!);
    } catch (err) {
      console.error(`Partie illisible ignorée : ${d?.code}`, err);
    }
  }

  get nombre(): number { return this.parties.size; }

  /**
   * Crée une partie. Chaque joueur a un deck : celui que le créateur envoie (deck), sinon un deck de départ donné
   * d'office ; chacun peut changer le sien dans le salon, tant que la partie n'a pas commencé (choisirDeck).
   */
  creer(reglees: OptionsReglables | Partial<OptionsRegles> = {}, deck?: unknown, compte: JoueurCompte | null = null, trouvee = false): Siege {
    const options: Partial<OptionsRegles> = { ...reglees };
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
      trouvee,
      chat: [],
      chrono: null,
      manques: [0, 0],
      envois: [[], []],
      ordinateur: null,
      vu: Date.now(),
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
    if (p.reservee !== undefined && compte?.id !== p.reservee) throw new ErreurAcces(403, 'Cette revanche est réservée à l\'adversaire de la partie.');
    if (deck !== undefined && !p.etat.historique.length) this.recreer(p, { decksConstruits: this.avecDeck(p, 1, deck) });
    const jeton = randomBytes(24).toString('hex');
    p.jetons[1] = jeton;
    p.comptes[1] = compte;
    this.armer(p);
    this.sauver(p);
    this.diffuser(p, []);
    return { code: p.code, jeton, joueur: 1 };
  }

  /**
   * Partie trouvée par la file d'attente (étape 7) : les deux joueurs, chacun avec son deck, assis d'office ; chrono
   * imposé, sans bac à sable. Le premier joueur est tiré au hasard par le moteur (graine). Le chrono du placement
   * attend en plus le délai de l'écran « Adversaire trouvé ».
   */
  creerTrouvee(joueurs: [{ compte: JoueurCompte; deck: DeckConstruit }, { compte: JoueurCompte; deck: DeckConstruit }]): [Siege, Siege] {
    const options: Partial<OptionsRegles> = {
      chronoSecondes: this.reglesEnLigne.chrono.tour, bacASable: false, decksConstruits: [joueurs[0].deck, joueurs[1].deck],
    };
    const premier = this.creer(options, undefined, joueurs[0].compte, true);
    const second = this.rejoindre(premier.code, undefined, joueurs[1].compte);
    const p = this.partie(premier.code);
    if (p.chrono) {
      p.chrono.fin += this.reglesEnLigne.file.delai_depart * 1000;
      this.armer(p);
    }
    return [premier, second];
  }

  /**
   * Partie contre l'ordinateur (demande de Julian du 15/12/2026) : le joueur prend le siège 0 avec son deck,
   * l'Ordinateur le siège 1 avec un deck de départ tiré au hasard (ou celui donné). Pas de salon, pas de chrono ; elle
   * ne rapporte pas d'écus et ne compte pas dans le profil (le siège de l'Ordinateur n'a pas de compte).
   */
  creerContreOrdinateur(deck: DeckConstruit, compte: JoueurCompte, niveau: unknown, deckOrdinateur?: DeckConstruit): Siege {
    if (!NIVEAUX.includes(niveau as Niveau)) throw new ErreurAcces(400, `Niveau inconnu : ${String(niveau)}.`);
    const sien = deckOrdinateur ?? deckDepart(DECKS_DU_JEU[randomInt(DECKS_DU_JEU.length)]!.id);
    const siege = this.creer({ bacASable: false, decksConstruits: [deck, sien] }, undefined, compte);
    const p = this.partie(siege.code);
    p.jetons[1] = randomBytes(24).toString('hex');
    p.ordinateur = { joueur: 1, niveau: niveau as Niveau, graine: randomInt(2 ** 31) };
    this.sauver(p);
    this.relancer(p);
    return siege;
  }

  /** Penseur de l'Ordinateur (des fils à part en service, direct dans les tests) ; sans lui, l'Ordinateur ne joue pas. */
  private penseur: Penseur | null = null;

  /** Branche le penseur de l'Ordinateur ; les parties rechargées où c'est à lui de jouer reprennent aussitôt. */
  brancherOrdinateur(penseur: Penseur): void {
    this.penseur = penseur;
    for (const p of this.parties.values()) this.relancer(p);
  }
  /** Temps minimal entre deux actions de l'Ordinateur (ms), pour que le joueur voie chacune jouer. */
  delaiOrdinateur = 900;

  /** S'il revient à l'Ordinateur de jouer, il réfléchit, puis joue (une action à la fois ; relancé après chacune). */
  private relancer(p: Partie): void {
    const o = p.ordinateur;
    if (!o || !this.penseur || p.pense || p.etat.resultat) return;
    const a = attente(p.etat);
    if (!a || a.joueur !== o.joueur) return;
    p.pense = true;
    const longueur = p.etat.historique.length;
    const debut = Date.now();
    const jouer = (action: Action | null, memoire: MemoireIA | null) => {
      p.pense = false;
      // La partie a changé pendant la réflexion (abandon, partie oubliée) : on recommence sur la position du moment.
      if (this.parties.get(p.code) !== p || p.etat.resultat) return;
      if (p.etat.historique.length !== longueur) { p.memoire = null; this.relancer(p); return; }
      let r: Resolution | null = null;
      if (action) {
        // Toute erreur est rattrapée : levée dans une minuterie, elle ferait tomber le serveur.
        try { r = appliquer(p.etat, { ...action, joueur: o.joueur } as Action); } catch (err) {
          console.error(`Ordinateur (${p.code}) : action refusée, ${err instanceof Error ? err.message : err}`, JSON.stringify(action));
        }
      }
      p.memoire = r ? memoire : null;
      // Une action refusée (ou une réflexion en échec) : le serveur joue l'action la plus simple, comme le chrono.
      if (!r) {
        p.echecs = (p.echecs ?? 0) + 1;
        try { r = forcer(p.etat, (n) => randomInt(n)); } catch (err) { console.error(`Ordinateur (${p.code}) :`, err); r = null; }
        if (!r || p.echecs > 20) {
          // Bloqué : il abandonne, plutôt que de laisser la partie sans fin.
          console.error(`Ordinateur (${p.code}) : bloqué, il abandonne.`);
          try { this.enregistrer(p, appliquer(p.etat, { type: 'abandonner', joueur: o.joueur })); } catch (err) { console.error(err); }
          return;
        }
      } else p.echecs = 0;
      this.enregistrer(p, r);
    };
    this.penseur.penser(p.etat, o.joueur, { niveau: o.niveau, graine: o.graine, memoire: p.memoire ?? null }).then(
      (reflexion) => {
        const t = setTimeout(() => jouer(reflexion.action, reflexion.memoire), Math.max(0, this.delaiOrdinateur - (Date.now() - debut)));
        (t as { unref?: () => void }).unref?.();
      },
      (err) => {
        console.error(`Ordinateur (${p.code}) :`, err);
        jouer(null, null);
      },
    );
  }

  /** Les parties pas encore terminées où ce compte a un siège, les plus récentes d'abord (menu « Reprendre »). */
  miennes(compteId: number): PartieDuCompte[] {
    const liste: PartieDuCompte[] = [];
    for (const p of this.parties.values()) {
      const joueur = p.comptes.findIndex((c) => c?.id === compteId);
      if (joueur < 0 || !p.jetons[joueur] || p.etat.resultat) continue;
      liste.push({
        code: p.code, jeton: p.jetons[joueur]!, joueur: joueur as IdJoueur, adversaire: this.pseudos(p)[joueur === 0 ? 1 : 0],
        commencee: p.etat.historique.length > 0 || p.trouvee || !!p.ordinateur, tour: p.etat.tour, creeeLe: p.creeeLe,
        ...(p.ordinateur ? { ordinateur: true as const } : {}),
        ...(p.trouvee ? { trouvee: true as const } : {}),
      });
    }
    return liste.sort((a, b) => b.creeeLe.localeCompare(a.creeeLe));
  }

  /**
   * Ce que fait un compte en ce moment, pour ses amis : « en partie » s'il est branché sur une partie commencée et pas
   * finie, « au salon » s'il est branché sur une partie pas encore commencée, sinon null.
   */
  activite(compteId: number): 'partie' | 'salon' | null {
    let salon = false;
    for (const p of this.parties.values()) {
      const joueur = p.comptes.findIndex((c) => c?.id === compteId);
      if (joueur < 0 || p.etat.resultat) continue;
      if (![...p.abonnes].some((a) => a.joueur === joueur)) continue;
      if (p.etat.historique.length > 0 || p.trouvee || p.ordinateur) return 'partie';
      salon = true;
    }
    return salon ? 'salon' : null;
  }

  /** La partie existe-t-elle encore, pas commencée, avec un siège libre ? (un défi d'ami qui attend) */
  ouverte(code: string): boolean {
    const p = this.parties.get(code);
    return !!p && !p.etat.resultat && !p.etat.historique.length && !p.jetons[1];
  }

  /** Joueur correspondant au jeton (null pour un spectateur sans jeton). */
  joueurDe(code: string, jeton: string | null): IdJoueur | null {
    const p = this.partie(code);
    if (!jeton) return null;
    const i = p.jetons.indexOf(jeton);
    if (i < 0) throw new ErreurAcces(403, 'Jeton inconnu pour cette partie.');
    return i as IdJoueur;
  }

  /** Nombre de spectateurs d'une partie au-delà duquel un nouveau est refusé. */
  static readonly SPECTATEURS_MAX = 30;

  /** Un spectateur de plus peut-il regarder cette partie ? */
  placeSpectateur(code: string): boolean {
    let n = 0;
    for (const a of this.partie(code).abonnes) if (a.joueur === null) n++;
    return n < Parties.SPECTATEURS_MAX;
  }

  abonner(code: string, abonne: Abonne): () => void {
    const p = this.partie(code);
    abonne.envoyer({ ...this.message(p, abonne.joueur, evenementsPour(p.evenements, abonne.joueur, p.etat)), initial: true, noms: p.noms, chat: p.chat });
    p.abonnes.add(abonne);
    p.vu = Date.now();
    // Seul un joueur qui se branche ou se débranche change ce que voient les autres (« connecté ») : un spectateur
    // ne rediffuse rien (sans quoi 400 spectateurs faisaient envoyer des centaines de mégaoctets).
    if (abonne.joueur !== null) this.diffuser(p, []);
    return () => {
      p.abonnes.delete(abonne);
      p.vu = Date.now();
      if (abonne.joueur !== null) this.diffuser(p, []);
    };
  }

  /** Applique une action au nom du joueur du jeton ; le champ joueur envoyé par le navigateur est ignoré. */
  agir(code: string, jeton: string, action: Action): void {
    const p = this.partie(code);
    const joueur = this.joueurDe(code, jeton);
    if (joueur === null) throw new ErreurAcces(403, 'Jeton requis.');
    if (!p.jetons[1]) throw new ErreurAcces(409, "En attente du second joueur.");
    let r: Resolution;
    try {
      // Le motif « temps » d'un abandon n'est donné que par le chrono du serveur.
      const { motif: _motif, ...sansMotif } = action as Action & { motif?: unknown };
      r = appliquer(p.etat, { ...(action.type === 'abandonner' ? sansMotif : action), joueur } as Action);
    } catch (err) {
      if (err instanceof ErreurRegle) throw new ErreurAcces(400, err.message);
      throw err;
    }
    // Un joueur qui finit lui-même son tour remet à zéro ses tours manqués.
    if (p.etat.phase !== 'placement' && p.etat.joueurActif === joueur && r.etat.joueurActif !== joueur) p.manques[joueur] = 0;
    this.enregistrer(p, r);
  }

  /** Une action acceptée par le moteur (d'un joueur, ou forcée par le chrono) : état, journal, bilan, envoi. */
  private enregistrer(p: Partie, r: Resolution): void {
    const dejaFinie = p.etat.resultat !== null;
    p.etat = r.etat;
    p.vu = Date.now();
    if (!dejaFinie && p.etat.resultat) this.signalerFin(p);
    for (const pion of p.etat.pions) p.noms[pion.uid] = pion.nom;
    p.evenements.push(...r.evenements);
    p.bilan = compterBilan(p.bilan, r.evenements);
    if (p.evenements.length > EVENEMENTS_GARDES) p.evenements.splice(0, p.evenements.length - EVENEMENTS_GARDES);
    this.armer(p);
    this.sauver(p);
    this.diffuser(p, r.evenements);
    this.relancer(p);
  }

  /** Règles de la file, du chrono et de la discussion (data/en-ligne.json ; remplaçables dans les tests). */
  reglesEnLigne: ReglesEnLigne = REGLES_EN_LIGNE;

  /**
   * Chrono imposé (parties trouvées) : repart d'un temps plein à chaque nouvelle attente (placement, mulligan, tour,
   * choix demandé à l'adversaire), et programme l'expiration. Le temps d'un tour est mis de côté pendant un choix de
   * l'adversaire, puis repris.
   */
  private armer(p: Partie): void {
    if (p.minuterie) clearTimeout(p.minuterie);
    p.minuterie = undefined;
    const a = p.trouvee && p.jetons[1] ? attente(p.etat) : null;
    if (!a) { p.chrono = null; return; }
    const maintenant = Date.now();
    const c = this.reglesEnLigne.chrono;
    const ancien = p.chrono;
    if (ancien?.cle !== a.cle) {
      const limite = a.genre === 'placement' ? c.placement : a.genre === 'mulligan' ? c.mulligan : a.adverse ? c.choix_adverse : c.tour;
      let fin = maintenant + limite * 1000;
      let suspendu: ChronoPartie['suspendu'];
      if (a.adverse && ancien) {
        // Le tour en cours (ou un tour déjà mis de côté) attend la réponse de l'adversaire.
        suspendu = ancien.suspendu ?? (ancien.adverse ? undefined : { cle: ancien.cle, joueur: ancien.joueur, limite: ancien.limite, restant: ancien.fin - maintenant });
      } else if (ancien?.suspendu?.cle === a.cle) fin = maintenant + ancien.suspendu.restant;
      p.chrono = { cle: a.cle, joueur: a.joueur, genre: a.genre, adverse: a.adverse, limite, fin, ...(suspendu ? { suspendu } : {}) };
      if (ancien?.suspendu?.cle === a.cle) p.chrono.limite = ancien.suspendu.limite;
    }
    const t = setTimeout(() => this.expirer(p), Math.max(0, p.chrono!.fin - maintenant));
    (t as { unref?: () => void }).unref?.();
    p.minuterie = t;
  }

  /**
   * Temps écoulé : le serveur joue pour le joueur attendu les actions qui font avancer la partie sans rien décider pour
   * lui (src/moteur/chrono.ts), jusqu'à la fin de son attente. Un tour fini ainsi compte comme manqué ; après
   * tours_manques_abandon tours manqués de suite, le joueur perd par abandon.
   */
  private expirer(p: Partie): void {
    // Levée dans une minuterie, une erreur ferait tomber le serveur : elle est écrite au journal, et le chrono repart.
    try { this.expirerSansErreur(p); } catch (err) {
      console.error(`Chrono (${p.code}) :`, err);
      if (p.chrono) p.chrono.fin = Date.now() + p.chrono.limite * 1000;
      if (!p.minuterie) this.armer(p);
    }
  }

  private expirerSansErreur(p: Partie): void {
    p.minuterie = undefined;
    if (this.parties.get(p.code) !== p) return;
    const a = attente(p.etat);
    if (!a || !p.chrono || p.chrono.cle !== a.cle || Date.now() < p.chrono.fin) { this.armer(p); return; }
    const finDeTour = a.genre === 'tour' && !a.adverse;
    const tour = p.etat.tour;
    const longueur = p.etat.historique.length;
    for (let i = 0; i < 200; i++) {
      const b = attente(p.etat);
      if (!b || b.joueur !== a.joueur || b.genre !== a.genre || b.adverse !== a.adverse) break;
      if (b.adverse && b.cle !== a.cle) break;
      const r = forcer(p.etat, (n) => randomInt(n));
      if (!r) break;
      this.enregistrer(p, r);
    }
    if (finDeTour && !p.etat.resultat && (p.etat.joueurActif !== a.joueur || p.etat.tour !== tour)) {
      p.manques[a.joueur] += 1;
      if (p.manques[a.joueur] >= this.reglesEnLigne.chrono.tours_manques_abandon) {
        this.enregistrer(p, appliquer(p.etat, { type: 'abandonner', joueur: a.joueur, motif: 'temps' }));
      } else this.sauver(p);
    }
    // Rien n'a pu être joué à sa place : le chrono repart pour une durée entière (sinon il expirait aussitôt, en boucle).
    if (p.etat.historique.length === longueur && p.chrono?.cle === a.cle) {
      console.error(`Chrono (${p.code}) : aucune action à jouer pour le joueur ${a.joueur + 1}.`);
      p.chrono.fin = Date.now() + p.chrono.limite * 1000;
    }
    if (!p.minuterie) this.armer(p);
  }

  /** Discussion : un joueur (pas un spectateur) écrit une ligne, envoyée à tous ceux qui regardent la partie. */
  discuter(code: string, jeton: string, texte: unknown): void {
    const p = this.partie(code);
    const joueur = this.joueurDe(code, jeton);
    if (joueur === null) throw new ErreurAcces(403, 'Seuls les deux joueurs peuvent écrire.');
    const r = this.reglesEnLigne.discussion;
    if (typeof texte !== 'string') throw new ErreurAcces(400, 'Message requis.');
    // eslint-disable-next-line no-control-regex
    const propre = texte.normalize('NFC').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!propre) throw new ErreurAcces(400, 'Message vide.');
    if ([...propre].length > r.longueur_max) throw new ErreurAcces(400, `Message trop long : ${r.longueur_max} caractères au plus.`);
    const maintenant = Date.now();
    const recents = p.envois[joueur] = p.envois[joueur].filter((t) => t > maintenant - 60_000);
    if (recents.length >= r.messages_par_minute) throw new ErreurAcces(429, 'Trop de messages : attendez un peu.');
    recents.push(maintenant);
    const ligne: LigneChat = { joueur, texte: propre, le: new Date(maintenant).toISOString() };
    p.chat.push(ligne);
    p.vu = Date.now();
    if (p.chat.length > r.messages_gardes) p.chat.splice(0, p.chat.length - r.messages_gardes);
    this.sauver(p);
    for (const a of p.abonnes) a.envoyer({ ...this.message(p, a.joueur, []), chat: [ligne] });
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
    if (!etat.resultat) p.revanche = null; // la fin de partie annulée emporte sa revanche
    p.bilan = compterBilan(bilanVide(), evenements); // tous les événements du rejeu, avant de n'en garder que les derniers
    p.evenements = evenements.slice(-EVENEMENTS_GARDES);
    p.noms = noms;
    this.sauver(p);
    for (const a of p.abonnes) a.envoyer({ ...this.message(p, a.joueur, evenementsPour(p.evenements, a.joueur, p.etat)), initial: true, noms: p.noms });
  }

  /**
   * Quitter le salon d'une partie pas encore commencée (demande de Julian du 15/12/2026 : « Retour » ne doit plus
   * laisser la partie dans « Vos parties en cours »). Le créateur la supprime : les autres abonnés reçoivent un dernier
   * message (fermee) ; le joueur qui l'avait rejointe libère son siège. Une partie commencée, trouvée par la file ou
   * contre l'ordinateur ne se quitte pas ainsi (on l'abandonne).
   */
  quitter(code: string, jeton: string): void {
    const p = this.partie(code);
    const joueur = this.joueurDe(code, jeton);
    if (joueur === null) throw new ErreurAcces(403, 'Jeton requis.');
    if (p.trouvee || p.ordinateur || p.etat.historique.length) throw new ErreurAcces(400, 'La partie a commencé : elle ne peut plus être quittée ainsi.');
    if (joueur === 0) {
      clearTimeout(p.minuterie);
      this.parties.delete(p.code);
      this.stockage?.effacer?.(p.code);
      for (const a of p.abonnes) a.envoyer({ ...this.message(p, a.joueur, []), fermee: true });
      p.abonnes.clear();
      return;
    }
    p.jetons[1] = null;
    p.comptes[1] = null;
    // Le flux encore ouvert de celui qui part ne doit plus recevoir la vue du siège 1 (la main et le deck du suivant).
    for (const a of p.abonnes) if (a.joueur === 1) a.joueur = null;
    this.sauver(p);
    this.diffuser(p, []);
  }

  /**
   * Réglages d'avant-partie : le créateur (siège 0) change le chrono ou le bac à sable tant qu'aucune action n'a été
   * jouée. La partie est recréée avec la même graine et les options fusionnées, puis envoyée à tous les abonnés.
   */
  regler(code: string, jeton: string, options: unknown): void {
    const p = this.partie(code);
    if (this.joueurDe(code, jeton) !== 0) throw new ErreurAcces(403, 'Seul le créateur de la partie peut en régler les options.');
    if (p.trouvee || p.ordinateur) throw new ErreurAcces(403, 'Les options de cette partie sont fixes.');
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
    if (p.trouvee || p.ordinateur) throw new ErreurAcces(403, 'Les decks de cette partie sont fixes.');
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
  private recreer(p: Partie, options: OptionsReglables | Partial<OptionsRegles>): void {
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
  revanche(code: string, jeton: string | null, deck?: DeckConstruit): Siege {
    const p = this.partie(code);
    const joueur = this.joueurDe(code, jeton);
    if (joueur === null) throw new ErreurAcces(403, 'Seuls les deux joueurs de cette partie peuvent demander une revanche.');
    if (!p.etat.resultat) throw new ErreurAcces(400, 'La partie n\'est pas terminée.');
    p.vu = Date.now();
    // La revanche a été effacée (son créateur a quitté son salon) : une nouvelle se crée.
    if (p.revanche && !this.parties.has(p.revanche.code)) p.revanche = null;
    const deja = p.revanche?.sieges[joueur];
    if (deja) {
      // Redemandée avec un autre deck (demande de Julian du 21/12/2026 : « revanche doit nous fournir la possibilité
      // de changer de deck ») : tant que la revanche n'a pas commencé, le deck du joueur change.
      const r = this.parties.get(deja.code);
      if (deck && r && !r.etat.historique.length && !r.ordinateur) {
        this.recreer(r, { decksConstruits: this.avecDeck(r, deja.joueur, deck) });
        this.sauver(r);
        this.diffuser(r, []);
      }
      return deja;
    }
    if (p.ordinateur) {
      // Contre l'ordinateur : une nouvelle partie, même niveau, même deck pour lui ; le joueur peut changer le sien.
      const decks = p.etat.options.decksConstruits ?? decksParDefaut();
      const humain = joueur;
      if (!p.comptes[humain]) throw new ErreurAcces(403, 'Connectez-vous d\'abord.');
      const siege = this.creerContreOrdinateur(deck ?? decks[humain], p.comptes[humain]!, p.ordinateur.niveau, decks[p.ordinateur.joueur]);
      p.revanche = { code: siege.code, sieges: [null, null] };
      p.revanche.sieges[humain] = siege;
      this.sauver(p);
      this.diffuser(p, []);
      return siege;
    }
    if (!p.revanche) {
      // Chacun garde son deck, sauf s'il en choisit un autre : celui qui demande la revanche le premier prend le siège 0.
      const anciens = p.etat.options.decksConstruits ?? decksParDefaut();
      // Chaque siège garde aussi son compte.
      // Les règles du jeu du moment, avec le chrono, le bac à sable et le premier joueur de la partie (null : tiré au sort).
      const { chronoSecondes, bacASable, premierJoueur } = p.etat.options;
      const siege = this.creer({ chronoSecondes, bacASable, premierJoueur, decksConstruits: [deck ?? anciens[joueur], anciens[joueur === 0 ? 1 : 0]] }, undefined, p.comptes[joueur], p.trouvee);
      p.revanche = { code: siege.code, sieges: [null, null] };
      p.revanche.sieges[joueur] = siege;
      const autre = p.comptes[joueur === 0 ? 1 : 0];
      const r = this.parties.get(siege.code);
      if (r && autre) r.reservee = autre.id;
    } else {
      p.revanche.sieges[joueur] = this.rejoindre(p.revanche.code, deck, p.comptes[joueur]);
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
    const r = p.etat.resultat!;
    const decks = p.etat.options.decksConstruits;
    const empereur = (j: IdJoueur) => p.etat.construits?.empereurs?.[j] ?? decks?.[j]?.empereur ?? null;
    const fin: FinDePartie = {
      cle: `${p.code}:${p.creeeLe}`, code: p.code, comptes: [p.comptes[0]?.id ?? null, p.comptes[1]?.id ?? null],
      vainqueur: r.vainqueur, tours: p.etat.tour, bacASable: !!p.etat.options.bacASable, trouvee: p.trouvee,
      ordinateur: p.ordinateur ? { joueur: p.ordinateur.joueur, niveau: p.ordinateur.niveau } : null,
      fin: r.vainqueur === null ? 'nulle' : r.raison.startsWith('Abandon : trop') ? 'temps' : r.raison.startsWith('Abandon') ? 'abandon'
        : r.raison.includes('gagne la partie') ? 'effet' : 'empereur',
      empereurs: [empereur(0), empereur(1)],
      decks: [decks?.[0]?.nom ?? null, decks?.[1]?.nom ?? null],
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
    if (p.ordinateur) connectes[p.ordinateur.joueur] = true;
    return {
      vue: vuePour(p.etat, joueur), evenements, sieges: [p.jetons[0] !== null, p.jetons[1] !== null], connectes, code: p.code,
      bilan: p.bilan, ...(p.revanche && joueur !== null ? { revanche: p.revanche.code } : {}),
      pseudos: this.pseudos(p),
      ...(p.trouvee ? { trouvee: true as const } : {}),
      ...(p.ordinateur ? { ordinateur: { joueur: p.ordinateur.joueur, niveau: p.ordinateur.niveau } } : {}),
      ...(p.chrono ? { chrono: {
        restant: Math.max(0, p.chrono.fin - Date.now()), limite: p.chrono.limite, joueur: p.chrono.joueur, genre: p.chrono.genre, adverse: p.chrono.adverse,
      } } : {}),
    };
  }

  /** Pseudo de chaque siège : celui de son compte, ou « Ordinateur (Normal) ». */
  private pseudos(p: Partie): [string | null, string | null] {
    const nom = (j: IdJoueur) => (p.ordinateur?.joueur === j ? `Ordinateur (${NOMS_NIVEAUX[p.ordinateur.niveau]})` : p.comptes[j]?.pseudo ?? null);
    return [nom(0), nom(1)];
  }

  private diffuser(p: Partie, evenements: Evenement[]): void {
    for (const a of p.abonnes) a.envoyer(this.message(p, a.joueur, evenementsPour(evenements, a.joueur, p.etat)));
  }

  private sauver(p: Partie): void {
    this.stockage?.ecrire(p.code, {
      code: p.code, creeeLe: p.creeeLe, jetons: p.jetons, comptes: p.comptes, etat: p.etat, evenements: p.evenements, noms: p.noms, bilan: p.bilan,
      revanche: p.revanche, trouvee: p.trouvee, chat: p.chat, manques: p.manques, ordinateur: p.ordinateur,
    });
  }
}
