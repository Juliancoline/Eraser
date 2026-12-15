// L'adversaire « Ordinateur » côté serveur (demande de Julian du 15/12/2026 : « fais-la dans le serveur, même si elle
// ne rapporte pas d'écus pour l'instant »). L'IA (src/ia/ia.ts) réfléchit plusieurs secondes par tour : elle tourne
// dans des fils à part (worker_threads), pour que le serveur continue de répondre aux autres joueurs pendant ce temps.
// Les tests utilisent le penseur direct, qui réfléchit dans le fil principal.

import { availableParallelism } from 'node:os';
import { Worker } from 'node:worker_threads';

import { actionIA } from '../ia/ia.ts';
import type { MemoireIA, OptionsIA } from '../ia/ia.ts';
import type { Action, Etat, IdJoueur } from '../moteur/types.ts';

export interface Reflexion { action: Action; memoire: MemoireIA | null }

/** Ce qui fait réfléchir l'Ordinateur : une position, son siège et ses options donnent sa prochaine action. */
export interface Penseur {
  penser(etat: Etat, joueur: IdJoueur, options: OptionsIA): Promise<Reflexion>;
  fermer(): Promise<void>;
}

/** Réfléchit dans le fil principal (tests, outils) : le serveur est bloqué le temps de la réflexion. */
export class PenseurDirect implements Penseur {
  penser(etat: Etat, joueur: IdJoueur, options: OptionsIA): Promise<Reflexion> {
    return new Promise((ok, ko) => setImmediate(() => {
      try { ok(actionIA(etat, joueur, options)); } catch (err) { ko(err); }
    }));
  }
  fermer(): Promise<void> { return Promise.resolve(); }
}

interface Demande { id: number; ok: (r: Reflexion) => void; ko: (err: Error) => void }

/** Un fil de réflexion : il traite une demande à la fois, dans l'ordre. */
class Fil {
  private travailleur: Worker | null = null;
  readonly attente = new Map<number, Demande>();

  private demarrer(): Worker {
    const w = new Worker(new URL('./ordinateur-fil.ts', import.meta.url));
    w.unref();
    w.on('message', (m: { id: number; reflexion?: Reflexion; erreur?: string }) => {
      const d = this.attente.get(m.id);
      if (!d) return;
      this.attente.delete(m.id);
      if (m.reflexion) d.ok(m.reflexion); else d.ko(new Error(m.erreur ?? 'réflexion impossible'));
    });
    // Un fil qui tombe (erreur imprévue, mémoire) : ses demandes échouent, le suivant repartira d'un fil neuf.
    const tomber = (err: Error) => {
      if (this.travailleur !== w) return;
      this.travailleur = null;
      for (const d of this.attente.values()) d.ko(err);
      this.attente.clear();
    };
    w.on('error', tomber);
    w.on('exit', (code) => tomber(new Error(`fil de l'Ordinateur arrêté (${code})`)));
    return w;
  }

  envoyer(id: number, etat: Etat, joueur: IdJoueur, options: OptionsIA): Promise<Reflexion> {
    return new Promise((ok, ko) => {
      this.attente.set(id, { id, ok, ko });
      this.travailleur ??= this.demarrer();
      this.travailleur.postMessage({ id, etat, joueur, options });
    });
  }

  async fermer(): Promise<void> {
    const w = this.travailleur;
    this.travailleur = null;
    if (w) await w.terminate();
  }
}

/** Réfléchit dans des fils à part : un par cœur, moins un pour le serveur (au moins un, au plus quatre). */
export class PenseurFils implements Penseur {
  private readonly fils: Fil[];
  private suivant = 1;

  constructor(nombre = Math.max(1, Math.min(4, availableParallelism() - 1))) {
    this.fils = Array.from({ length: nombre }, () => new Fil());
  }

  penser(etat: Etat, joueur: IdJoueur, options: OptionsIA): Promise<Reflexion> {
    // Le fil le moins occupé.
    const fil = this.fils.reduce((a, b) => (b.attente.size < a.attente.size ? b : a));
    return fil.envoyer(this.suivant++, etat, joueur, options);
  }

  async fermer(): Promise<void> { await Promise.all(this.fils.map((f) => f.fermer())); }
}
