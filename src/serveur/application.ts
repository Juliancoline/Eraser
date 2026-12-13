// Les routes HTTP du serveur, séparées de son démarrage (serveur.ts) pour être testées sans réseau ni base réelle.
//
// Routes (JSON ; une erreur répond { erreur, raison? } avec son code). Toute requête POST doit être envoyée en
// application/json : un formulaire d'un autre site ne peut donc pas agir à la place du joueur.
//
// Parties :
//   POST /api/parties                 { options?, deck? }   → 201 { code, jeton, joueur: 0 }
//                                                             (deck : { depart: id } ou { cartes, divinite, nom?, libre? })
//   GET  /api/parties/:code?jeton=…                         → { code, joueur } (joueur null : spectateur)
//   POST /api/parties/:code/rejoindre { deck? }             → { code, jeton, joueur: 1 }
//   POST /api/parties/:code/deck      { jeton, deck }       → { ok: true } (salon, avant la première action)
//   GET  /api/parties/:code/flux?jeton=…                    → flux d'évènements (un Message par changement)
//   POST /api/parties/:code/actions   { jeton, action }     → { ok: true }
//   POST /api/parties/:code/annuler   { jeton }             → { ok: true } (bac à sable)
//   POST /api/parties/:code/options   { jeton, options }    → { ok: true } (créateur, avant la première action ;
//                                                             options : chronoSecondes et bacASable seulement)
//   POST /api/parties/:code/revanche  { jeton }             → { code, jeton, joueur } dans la nouvelle partie
// Créer, rejoindre une partie ou y changer de deck demande d'être connecté (décision de Julian du 13/12/2026 : sans
// compte, on ne joue pas) ; le joueur y est inscrit sous son pseudo. Le deck doit être fait de cartes de sa collection ;
// sans deck envoyé, c'est son deck de départ.
//
// Comptes (comptes.ts) ; la session est un cookie HttpOnly « eraser_session » :
//   GET  /api/compte                                        → { compte } (null : pas connecté)
//   POST /api/compte/inscription      { pseudo, email, motDePasse } → 201 { courrielEnvoye }
//   POST /api/compte/confirmer        { jeton }             → { compte } et la session
//   POST /api/compte/renvoyer         { email }             → { ok: true }
//   POST /api/compte/connexion        { identifiant, motDePasse } → { compte } et la session
//   POST /api/compte/deconnexion                            → { ok: true }
//   POST /api/compte/oubli            { email }             → { ok: true }
//   POST /api/compte/reinitialiser    { jeton, motDePasse } → { compte } et la session
//   POST /api/compte/mot-de-passe     { ancien, nouveau }   → { ok: true } (connecté)
//   POST /api/compte/supprimer        { motDePasse }        → { ok: true } (connecté)
//
// Collection (collection.ts), joueur connecté :
//   GET  /api/collection                                    → { deckDepart, accesComplet, cartes }
//   POST /api/collection/depart       { deck }              → la collection (une fois : le deck de départ et ses cartes)
//   POST /api/collection/code         { code }              → la collection (code testeur : toutes les cartes)
//
//   GET  /api/sante                                         → { ok: true } (vérification de Railway)

import { createReadStream, existsSync, statSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join, normalize } from 'node:path';

import { lireDeck } from '../moteur/decks-depart.ts';
import type { Action } from '../moteur/types.ts';
import type { Collections } from './collection.ts';
import { DUREE_SESSION_JOURS } from './comptes.ts';
import type { CompteConnecte, Comptes, Connexion } from './comptes.ts';
import { ErreurAcces } from './parties.ts';
import type { JoueurCompte, Parties } from './parties.ts';

export interface ContexteApplication {
  parties: Parties;
  comptes: Comptes;
  collections: Collections;
  /** Dossier de la page construite (dist). */
  dossierPage: string;
  /** Cookie de session réservé au https (en ligne) ; faux en local, en http. */
  cookieSecurise: boolean;
}

const COOKIE = 'eraser_session';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf',
};

function repondre(res: ServerResponse, statut: number, corps: unknown, entetes: Record<string, string | string[]> = {}): void {
  res.writeHead(statut, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...entetes });
  res.end(JSON.stringify(corps));
}

async function lireCorps(req: IncomingMessage): Promise<Record<string, unknown>> {
  if (!String(req.headers['content-type'] ?? '').startsWith('application/json')) throw new ErreurAcces(415, 'Requête JSON attendue.');
  let texte = '';
  for await (const morceau of req) {
    texte += morceau;
    if (texte.length > 100_000) throw new ErreurAcces(413, 'Requête trop grande.');
  }
  if (!texte) return {};
  try {
    const valeur = JSON.parse(texte);
    if (typeof valeur !== 'object' || valeur === null || Array.isArray(valeur)) throw new Error();
    return valeur;
  } catch {
    throw new ErreurAcces(400, 'JSON invalide.');
  }
}

/** Valeur d'un cookie de la requête. */
function cookie(req: IncomingMessage, nom: string): string | null {
  for (const morceau of String(req.headers.cookie ?? '').split(';')) {
    const i = morceau.indexOf('=');
    if (i > 0 && morceau.slice(0, i).trim() === nom) return decodeURIComponent(morceau.slice(i + 1).trim());
  }
  return null;
}

/** Adresse du visiteur ; derrière le relais de Railway, la première de X-Forwarded-For. */
function ipDe(req: IncomingMessage): string {
  const relayee = String(req.headers['x-forwarded-for'] ?? '').split(',')[0]?.trim();
  return relayee || req.socket.remoteAddress || 'inconnue';
}

export function creerApplication(ctx: ContexteApplication): (req: IncomingMessage, res: ServerResponse) => Promise<void> {
  const { parties, comptes, collections } = ctx;

  const cookieSession = (valeur: string, ageSecondes: number) =>
    `${COOKIE}=${encodeURIComponent(valeur)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${ageSecondes}${ctx.cookieSecurise ? '; Secure' : ''}`;
  const avecSession = (c: Connexion) => ({ 'Set-Cookie': cookieSession(c.session, DUREE_SESSION_JOURS * 86_400) });
  const sansSession = { 'Set-Cookie': cookieSession('', 0) };

  async function compteDe(req: IncomingMessage): Promise<CompteConnecte | null> {
    return comptes.deSession(cookie(req, COOKIE));
  }
  async function exigerCompte(req: IncomingMessage): Promise<CompteConnecte> {
    const c = await compteDe(req);
    if (!c) throw new ErreurAcces(401, 'Connectez-vous d\'abord.');
    return c;
  }

  /** Le deck qu'un joueur apporte : celui qu'il envoie, sinon son deck de départ ; refusé s'il lui manque des cartes. */
  async function deckDuJoueur(c: CompteConnecte, brut: unknown): Promise<unknown> {
    const deck = brut === undefined || brut === null ? await collections.deckParDefaut(c.id) : brut;
    let lu;
    try { lu = lireDeck(deck); } catch (err) { throw new ErreurAcces(400, (err as Error).message); }
    await collections.verifierDeck(c.id, lu);
    return deck;
  }
  const joueur = (c: CompteConnecte): JoueurCompte => ({ id: c.id, pseudo: c.pseudo });

  async function routeCollection(req: IncomingMessage, res: ServerResponse, quoi: string | undefined): Promise<void> {
    const c = await exigerCompte(req);
    if (req.method === 'GET' && !quoi) return repondre(res, 200, await collections.lire(c.id));
    if (req.method !== 'POST') return repondre(res, 404, { erreur: 'Adresse inconnue.' });
    const corps = await lireCorps(req);
    if (quoi === 'depart') return repondre(res, 200, await collections.choisirDepart(c.id, corps.deck));
    if (quoi === 'code') return repondre(res, 200, await collections.debloquer(c.id, corps.code, ipDe(req)));
    return repondre(res, 404, { erreur: 'Adresse inconnue.' });
  }

  function servirPage(req: IncomingMessage, res: ServerResponse, chemin: string): void {
    if (!existsSync(ctx.dossierPage)) {
      res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('La page de jeu n\'est pas construite : lancez « npm run build ».');
      return;
    }
    let fichier = normalize(join(ctx.dossierPage, decodeURIComponent(chemin)));
    if (!fichier.startsWith(ctx.dossierPage) || !existsSync(fichier) || statSync(fichier).isDirectory()) fichier = join(ctx.dossierPage, 'index.html');
    res.writeHead(200, {
      'Content-Type': TYPES[extname(fichier)] ?? 'application/octet-stream',
      'Cache-Control': fichier.endsWith('index.html') ? 'no-cache' : 'public, max-age=3600',
      // Les liens des e-mails portent un jeton : il ne doit pas partir vers un autre site.
      'Referrer-Policy': 'same-origin',
      'X-Content-Type-Options': 'nosniff',
    });
    if (req.method === 'HEAD') { res.end(); return; }
    createReadStream(fichier).pipe(res);
  }

  function flux(req: IncomingMessage, res: ServerResponse, code: string, jeton: string | null): void {
    const joueur = parties.joueurDe(code, jeton);
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-store',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write('retry: 2000\n\n');
    const desabonner = parties.abonner(code, { joueur, envoyer: (m) => res.write(`data: ${JSON.stringify(m)}\n\n`) });
    const battement = setInterval(() => res.write(': battement\n\n'), 25_000);
    req.on('close', () => { clearInterval(battement); desabonner(); });
  }

  async function routeCompte(req: IncomingMessage, res: ServerResponse, quoi: string | undefined): Promise<void> {
    const ip = ipDe(req);
    if (req.method === 'GET' && !quoi) {
      const c = await compteDe(req);
      return repondre(res, 200, { compte: c ? { pseudo: c.pseudo, email: c.email, creeLe: c.creeLe } : null });
    }
    if (req.method !== 'POST') return repondre(res, 404, { erreur: 'Adresse inconnue.' });
    const corps = await lireCorps(req);
    switch (quoi) {
      case 'inscription':
        return repondre(res, 201, await comptes.inscrire(corps, ip));
      case 'confirmer': {
        const c = await comptes.confirmer(corps.jeton);
        return repondre(res, 200, { compte: c.compte }, avecSession(c));
      }
      case 'renvoyer':
        await comptes.renvoyerConfirmation(corps.email, ip);
        return repondre(res, 200, { ok: true });
      case 'connexion': {
        const c = await comptes.connecter(corps.identifiant, corps.motDePasse, ip);
        return repondre(res, 200, { compte: c.compte }, avecSession(c));
      }
      case 'deconnexion':
        await comptes.deconnecter(cookie(req, COOKIE));
        return repondre(res, 200, { ok: true }, sansSession);
      case 'oubli':
        await comptes.oublie(corps.email, ip);
        return repondre(res, 200, { ok: true });
      case 'reinitialiser': {
        const c = await comptes.reinitialiser(corps.jeton, corps.motDePasse);
        return repondre(res, 200, { compte: c.compte }, avecSession(c));
      }
      case 'mot-de-passe': {
        const c = await exigerCompte(req);
        await comptes.changerMotDePasse(c.id, corps.ancien, corps.nouveau, cookie(req, COOKIE)!);
        return repondre(res, 200, { ok: true });
      }
      case 'supprimer': {
        const c = await exigerCompte(req);
        await comptes.supprimer(c.id, corps.motDePasse);
        return repondre(res, 200, { ok: true }, sansSession);
      }
    }
    return repondre(res, 404, { erreur: 'Adresse inconnue.' });
  }

  async function routePartie(req: IncomingMessage, res: ServerResponse, morceaux: string[], url: URL): Promise<void> {
    // POST /api/parties
    if (req.method === 'POST' && morceaux.length === 2) {
      const corps = await lireCorps(req);
      const c = await exigerCompte(req);
      return repondre(res, 201, parties.creer(typeof corps.options === 'object' && corps.options ? corps.options : {}, await deckDuJoueur(c, corps.deck), joueur(c)));
    }
    const code = (morceaux[2] ?? '').toUpperCase();
    // GET /api/parties/:code?jeton=… : la partie existe-t-elle encore, et ce jeton y a-t-il un siège ?
    if (req.method === 'GET' && morceaux.length === 3) return repondre(res, 200, { code, joueur: parties.joueurDe(code, url.searchParams.get('jeton')) });
    if (morceaux.length !== 4) return repondre(res, 404, { erreur: 'Adresse inconnue.' });
    if (req.method === 'GET' && morceaux[3] === 'flux') return flux(req, res, code, url.searchParams.get('jeton'));
    if (req.method !== 'POST') return repondre(res, 404, { erreur: 'Adresse inconnue.' });
    const corps = await lireCorps(req);
    const jeton = typeof corps.jeton === 'string' ? corps.jeton : null;
    const exigerJeton = () => { if (!jeton) throw new ErreurAcces(400, 'Jeton requis.'); return jeton; };
    switch (morceaux[3]) {
      case 'rejoindre': {
        const c = await exigerCompte(req);
        return repondre(res, 200, parties.rejoindre(code, await deckDuJoueur(c, corps.deck), joueur(c)));
      }
      case 'deck': {
        const c = await exigerCompte(req);
        parties.choisirDeck(code, exigerJeton(), await deckDuJoueur(c, corps.deck));
        return repondre(res, 200, { ok: true });
      }
      case 'annuler':
        parties.annuler(code, exigerJeton());
        return repondre(res, 200, { ok: true });
      case 'options':
        parties.regler(code, exigerJeton(), corps.options);
        return repondre(res, 200, { ok: true });
      case 'revanche':
        return repondre(res, 200, parties.revanche(code, jeton));
      case 'actions':
        if (typeof corps.action !== 'object' || !corps.action) throw new ErreurAcces(400, 'Jeton et action requis.');
        parties.agir(code, exigerJeton(), corps.action as Action);
        return repondre(res, 200, { ok: true });
    }
    return repondre(res, 404, { erreur: 'Adresse inconnue.' });
  }

  return async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const morceaux = url.pathname.split('/').filter(Boolean);
    try {
      if (morceaux[0] !== 'api') {
        if (req.method !== 'GET' && req.method !== 'HEAD') return repondre(res, 405, { erreur: 'Méthode non autorisée.' });
        return servirPage(req, res, url.pathname);
      }
      if (morceaux[1] === 'sante' && req.method === 'GET') return repondre(res, 200, { ok: true });
      if (morceaux[1] === 'compte' && morceaux.length <= 3) return await routeCompte(req, res, morceaux[2]);
      if (morceaux[1] === 'collection' && morceaux.length <= 3) return await routeCollection(req, res, morceaux[2]);
      if (morceaux[1] === 'parties') return await routePartie(req, res, morceaux, url);
      repondre(res, 404, { erreur: 'Adresse inconnue.' });
    } catch (err) {
      if (err instanceof ErreurAcces) return repondre(res, err.statut, { erreur: err.message, ...(err.raison ? { raison: err.raison } : {}) });
      console.error(err);
      if (!res.headersSent) repondre(res, 500, { erreur: 'Erreur interne du serveur.' });
    }
  };
}
