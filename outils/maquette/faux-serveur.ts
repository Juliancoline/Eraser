// Maquette (espace d'essai) : un faux serveur dans la page. Le client du jeu (src/interface/main.ts) tourne tel quel,
// sans compte ni réseau : ses appels à /api sont servis ici, avec un compte de testeur qui possède toutes les cartes,
// et la partie « Jouer seul » en cours est la scène d'essai (scene.ts), rouverte à chaque chargement de la page.
// Ce module doit être importé avant main.ts : il remplace fetch et met « ?local » dans l'adresse.

import { collectionComplete } from '../../src/moteur/collection.ts';
import { REGLES_PAQUETS } from '../../src/moteur/paquets.ts';
import { NOMS_DECKS } from '../../src/moteur/cartes.ts';
import { sceneDeDepart, type Scene } from './scene.ts';

/** La partie d'essai en cours (graine et actions) : la scène de départ, puis ce que le testeur y a joué. */
let enCours: Scene | null = sceneDeDepart();
const points: { id: number; nom: string; date: string; actions: number; donnees: unknown }[] = [];

/** Recommence la scène de départ (le panneau d'essai recharge ensuite la page). */
export function recommencerScene(): void { enCours = sceneDeDepart(); }

const json = (corps: unknown, statut = 200) => new Response(JSON.stringify(corps), { status: statut, headers: { 'content-type': 'application/json' } });

function servir(chemin: string, corps: Record<string, unknown>): Response {
  switch (chemin) {
    case '/api/compte': return json({ compte: { pseudo: 'Essai', email: '', creeLe: '2026-12-19' } });
    case '/api/collection': return json({ deckDepart: null, accesComplet: true, cartes: collectionComplete() });
    case '/api/decks': return json({ decks: [] });
    case '/api/seul': return json({ enCours, points: points.map(({ donnees: _d, ...p }) => p) });
    case '/api/seul/en-cours': enCours = (corps.donnees as Scene | null) ?? null; return json({ ok: true });
    case '/api/seul/points': {
      const p = { id: points.length + 1, nom: String(corps.nom ?? 'Point'), date: new Date().toISOString(), actions: ((corps.donnees as Scene)?.actions ?? []).length, donnees: corps.donnees };
      points.unshift(p);
      return json({ id: p.id, nom: p.nom, date: p.date, actions: p.actions });
    }
    case '/api/parties': return json({ parties: [] });
    case '/api/boutique': return json({
      ecus: 0, monnaie: REGLES_PAQUETS.monnaie, paquets: REGLES_PAQUETS.paquets, versions: REGLES_PAQUETS.versions,
      divinites: (['khim_tay', 'hera', 'filitus', 'renanda'] as const).map((id) => ({ id, nom: NOMS_DECKS[id] })),
      aOuvrir: [], gains: REGLES_PAQUETS.gains, jour: { parties: 0, victoire: false },
    });
  }
  const point = /^\/api\/seul\/points\/(\d+)(\/supprimer)?$/.exec(chemin);
  if (point) {
    const i = points.findIndex((p) => p.id === Number(point[1]));
    if (point[2]) { if (i >= 0) points.splice(i, 1); return json({ ok: true }); }
    return i >= 0 ? json({ donnees: points[i]!.donnees }) : json({ erreur: 'Point introuvable.' }, 404);
  }
  return json({ erreur: 'La maquette n\'a pas de serveur : seule la partie d\'essai est disponible.' }, 503);
}

const fetchDuNavigateur = globalThis.fetch.bind(globalThis);
globalThis.fetch = (async (entree: RequestInfo | URL, init?: RequestInit) => {
  const adresse = new URL(typeof entree === 'string' || entree instanceof URL ? entree : entree.url, location.href);
  if (!adresse.pathname.includes('/api/')) return fetchDuNavigateur(entree, init);
  let corps: Record<string, unknown> = {};
  if (typeof init?.body === 'string') { try { corps = JSON.parse(init.body); } catch { /* corps vide */ } }
  return servir(adresse.pathname.slice(adresse.pathname.indexOf('/api/')), corps);
}) as typeof fetch;
// Fermeture de la page : rien à envoyer.
if (navigator.sendBeacon) navigator.sendBeacon = () => true;
// La page s'ouvre sur la partie d'essai (main.ts reprend la partie « Jouer seul » quand l'adresse porte « ?local »).
if (!new URLSearchParams(location.search).has('local')) history.replaceState(null, '', `${location.pathname}?local`);
