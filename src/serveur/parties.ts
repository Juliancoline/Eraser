// Parties en cours : état complet côté serveur, sièges protégés par jeton, abonnés en direct, sauvegarde sur disque.

import { randomBytes, randomInt } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { appliquer, creerPartie } from '../moteur/partie.ts';
import { optionsSauvegardees, regles } from '../moteur/regles.ts';
import { evenementsPour, vuePour } from '../moteur/vue.ts';
import { ErreurRegle } from '../moteur/types.ts';
import type { Action, Etat, Evenement, IdJoueur, OptionsRegles } from '../moteur/types.ts';
import type { Vue } from '../moteur/vue.ts';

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
}

export interface Abonne { joueur: IdJoueur | null; envoyer: (m: Message) => void }

interface Partie {
  code: string;
  etat: Etat;
  jetons: [string | null, string | null];
  creeeLe: string;
  abonnes: Set<Abonne>;
  /** Événements récents (non filtrés) et noms des pions, pour qu'un joueur qui se reconnecte retrouve le journal. */
  evenements: Evenement[];
  noms: Record<string, string>;
}

const EVENEMENTS_GARDES = 400;

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sans I, O, 0, 1 : codes faciles à dicter

export class ErreurAcces extends Error {
  readonly statut: number;
  constructor(statut: number, message: string) {
    super(message);
    this.statut = statut;
  }
}

export class Parties {
  private readonly parties = new Map<string, Partie>();
  private readonly dossier: string | null;

  constructor(dossier: string | null) {
    this.dossier = dossier;
    if (dossier) {
      mkdirSync(dossier, { recursive: true });
      for (const f of readdirSync(dossier).filter((x) => x.endsWith('.json'))) {
        try {
          const d = JSON.parse(readFileSync(join(dossier, f), 'utf8'));
          // Partie sauvegardée avant les relances : les règles ajoutées depuis gardent leur ancienne valeur.
          d.etat.options = regles(optionsSauvegardees(d.etat.options));
          for (const j of d.etat.joueurs) j.rerolls ??= 0;
          d.etat.actifsDuTour ??= { pions: 0, batiments: 0 };
          this.parties.set(d.code, { code: d.code, etat: d.etat, jetons: d.jetons, creeeLe: d.creeeLe, abonnes: new Set(), evenements: d.evenements ?? [], noms: d.noms ?? {} });
        } catch (err) {
          console.error(`Partie illisible ignorée : ${f}`, err);
        }
      }
    }
  }

  get nombre(): number { return this.parties.size; }

  creer(options: Partial<OptionsRegles> = {}): { code: string; jeton: string; joueur: IdJoueur } {
    let code: string;
    do code = Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
    while (this.parties.has(code));
    const jeton = randomBytes(24).toString('hex');
    const partie: Partie = {
      code,
      etat: creerPartie({ graine: randomInt(2 ** 32), options }),
      jetons: [jeton, null],
      creeeLe: new Date().toISOString(),
      abonnes: new Set(),
      evenements: [],
      noms: {},
    };
    this.parties.set(code, partie);
    this.sauver(partie);
    return { code, jeton, joueur: 0 };
  }

  rejoindre(code: string): { code: string; jeton: string; joueur: IdJoueur } {
    const p = this.partie(code);
    if (p.jetons[1]) throw new ErreurAcces(409, 'Cette partie a déjà deux joueurs.');
    const jeton = randomBytes(24).toString('hex');
    p.jetons[1] = jeton;
    this.sauver(p);
    this.diffuser(p, []);
    return { code: p.code, jeton, joueur: 1 };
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
      const r = appliquer(p.etat, { ...action, joueur } as Action);
      p.etat = r.etat;
      for (const pion of p.etat.pions) p.noms[pion.uid] = pion.nom;
      p.evenements.push(...r.evenements);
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
    p.evenements = evenements.slice(-EVENEMENTS_GARDES);
    p.noms = noms;
    this.sauver(p);
    for (const a of p.abonnes) a.envoyer({ ...this.message(p, a.joueur, evenementsPour(p.evenements, a.joueur)), initial: true, noms: p.noms });
  }

  private partie(code: string): Partie {
    const p = this.parties.get(String(code).toUpperCase());
    if (!p) throw new ErreurAcces(404, 'Partie introuvable.');
    return p;
  }

  private message(p: Partie, joueur: IdJoueur | null, evenements: Evenement[]): Message {
    const connectes: [boolean, boolean] = [false, false];
    for (const a of p.abonnes) if (a.joueur !== null) connectes[a.joueur] = true;
    return { vue: vuePour(p.etat, joueur), evenements, sieges: [p.jetons[0] !== null, p.jetons[1] !== null], connectes, code: p.code };
  }

  private diffuser(p: Partie, evenements: Evenement[]): void {
    for (const a of p.abonnes) a.envoyer(this.message(p, a.joueur, evenementsPour(evenements, a.joueur)));
  }

  private sauver(p: Partie): void {
    if (!this.dossier) return;
    const chemin = join(this.dossier, `${p.code}.json`);
    const temporaire = `${chemin}.tmp`;
    writeFileSync(temporaire, JSON.stringify({ code: p.code, creeeLe: p.creeeLe, jetons: p.jetons, etat: p.etat, evenements: p.evenements, noms: p.noms }));
    renameSync(temporaire, chemin);
  }
}
