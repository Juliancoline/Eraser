// Tutoriel (artefact) : un faux serveur dans la page, comme celui de la maquette. Le client du jeu tourne tel quel,
// sans compte ni réseau : ses appels à /api sont servis ici, avec un compte « Essai » qui possède toutes les cartes.
// Rien n'est gardé. Ce module doit être importé avant main.ts : il remplace fetch.

import { collectionComplete } from '../../src/moteur/collection.ts';
import { REGLES_PAQUETS } from '../../src/moteur/paquets.ts';
import { NOMS_DECKS } from '../../src/moteur/cartes.ts';

const json = (corps: unknown, statut = 200) => new Response(JSON.stringify(corps), { status: statut, headers: { 'content-type': 'application/json' } });

function servir(chemin: string): Response {
  switch (chemin) {
    case '/api/compte': return json({ compte: { pseudo: 'Apprenti', email: '', creeLe: '2026-12-21' } });
    case '/api/collection': return json({ deckDepart: null, accesComplet: true, cartes: collectionComplete() });
    case '/api/decks': return json({ decks: [] });
    case '/api/seul': return json({ enCours: null, points: [] });
    case '/api/seul/en-cours': return json({ ok: true });
    case '/api/parties': return json({ parties: [] });
    case '/api/amis': return json({ amis: [], recues: [], envoyees: [], defis: [] });
    case '/api/boutique': return json({
      ecus: 0, monnaie: REGLES_PAQUETS.monnaie, paquets: REGLES_PAQUETS.paquets, versions: REGLES_PAQUETS.versions,
      divinites: (['khim_tay', 'hera', 'filitus', 'renanda'] as const).map((id) => ({ id, nom: NOMS_DECKS[id] })),
      aOuvrir: [], gains: REGLES_PAQUETS.gains, jour: { parties: 0, victoire: false },
    });
  }
  return json({ erreur: 'Le tutoriel n\'a pas de serveur.' }, 503);
}

const fetchDuNavigateur = globalThis.fetch.bind(globalThis);
globalThis.fetch = (async (entree: RequestInfo | URL, init?: RequestInit) => {
  const adresse = new URL(typeof entree === 'string' || entree instanceof URL ? entree : entree.url, location.href);
  if (!adresse.pathname.includes('/api/')) return fetchDuNavigateur(entree, init);
  return servir(adresse.pathname.slice(adresse.pathname.indexOf('/api/')));
}) as typeof fetch;
if (navigator.sendBeacon) navigator.sendBeacon = () => true;
