// Un fil de réflexion de l'Ordinateur (voir ordinateur.ts) : il reçoit une position et renvoie l'action de l'IA.

import { parentPort } from 'node:worker_threads';

import { actionIA } from '../ia/ia.ts';
import type { OptionsIA } from '../ia/ia.ts';
import type { Etat, IdJoueur } from '../moteur/types.ts';

parentPort!.on('message', (m: { id: number; etat: Etat; joueur: IdJoueur; options: OptionsIA }) => {
  try {
    parentPort!.postMessage({ id: m.id, reflexion: actionIA(m.etat, m.joueur, m.options) });
  } catch (err) {
    parentPort!.postMessage({ id: m.id, erreur: (err as Error).stack ?? String(err) });
  }
});
