// Serveur arbitre : reçoit les intentions des navigateurs, les valide avec le moteur et envoie à chaque joueur sa vue.
//
//   node src/serveur/serveur.ts          (après « npm run build » pour servir la page de jeu)
//
// Variables d'environnement : PORT (3000 par défaut), DOSSIER_PARTIES (donnees/parties par défaut ; « aucun » pour
// ne rien écrire sur disque).
//
// Routes (JSON ; une erreur répond { erreur } avec son code) :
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
//                                                             (joueurs de la partie, une fois celle-ci terminée)

import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { ErreurAcces, Parties } from './parties.ts';
import type { Action } from '../moteur/types.ts';

const racine = resolve(fileURLToPath(import.meta.url), '../../..');
const dossierPage = join(racine, 'dist');
const dossierParties = process.env.DOSSIER_PARTIES === 'aucun' ? null : resolve(process.env.DOSSIER_PARTIES ?? join(racine, 'donnees/parties'));
const parties = new Parties(dossierParties);

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json; charset=utf-8',
};

function repondre(res: ServerResponse, statut: number, corps: unknown): void {
  res.writeHead(statut, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(corps));
}

async function lireCorps(req: IncomingMessage): Promise<Record<string, unknown>> {
  let texte = '';
  for await (const morceau of req) {
    texte += morceau;
    if (texte.length > 100_000) throw new ErreurAcces(413, 'Requête trop grande.');
  }
  if (!texte) return {};
  try {
    const valeur = JSON.parse(texte);
    if (typeof valeur !== 'object' || valeur === null) throw new Error();
    return valeur;
  } catch {
    throw new ErreurAcces(400, 'JSON invalide.');
  }
}

function servirPage(req: IncomingMessage, res: ServerResponse, chemin: string): void {
  if (!existsSync(dossierPage)) {
    res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('La page de jeu n\'est pas construite : lancez « npm run build ».');
    return;
  }
  let fichier = normalize(join(dossierPage, decodeURIComponent(chemin)));
  if (!fichier.startsWith(dossierPage) || !existsSync(fichier) || statSync(fichier).isDirectory()) fichier = join(dossierPage, 'index.html');
  res.writeHead(200, { 'Content-Type': TYPES[extname(fichier)] ?? 'application/octet-stream', 'Cache-Control': fichier.endsWith('index.html') ? 'no-cache' : 'public, max-age=3600' });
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

const serveur = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const morceaux = url.pathname.split('/').filter(Boolean);
  try {
    if (morceaux[0] !== 'api') {
      if (req.method !== 'GET' && req.method !== 'HEAD') return repondre(res, 405, { erreur: 'Méthode non autorisée.' });
      return servirPage(req, res, url.pathname);
    }
    // POST /api/parties
    if (req.method === 'POST' && morceaux.length === 2 && morceaux[1] === 'parties') {
      const corps = await lireCorps(req);
      return repondre(res, 201, parties.creer(typeof corps.options === 'object' && corps.options ? corps.options : {}, corps.deck));
    }
    // GET /api/parties/:code?jeton=… : la partie existe-t-elle encore, et ce jeton y a-t-il un siège ?
    if (req.method === 'GET' && morceaux[1] === 'parties' && morceaux.length === 3) {
      const code = morceaux[2].toUpperCase();
      return repondre(res, 200, { code, joueur: parties.joueurDe(code, url.searchParams.get('jeton')) });
    }
    if (morceaux[1] === 'parties' && morceaux.length >= 4) {
      const code = morceaux[2].toUpperCase();
      // POST /api/parties/:code/rejoindre
      if (req.method === 'POST' && morceaux[3] === 'rejoindre') {
        const corps = await lireCorps(req);
        return repondre(res, 200, parties.rejoindre(code, corps.deck));
      }
      // POST /api/parties/:code/deck { jeton, deck } (salon, avant la première action)
      if (req.method === 'POST' && morceaux[3] === 'deck') {
        const corps = await lireCorps(req);
        if (typeof corps.jeton !== 'string') throw new ErreurAcces(400, 'Jeton requis.');
        parties.choisirDeck(code, corps.jeton, corps.deck);
        return repondre(res, 200, { ok: true });
      }
      // GET /api/parties/:code/flux?jeton=…
      if (req.method === 'GET' && morceaux[3] === 'flux') return flux(req, res, code, url.searchParams.get('jeton'));
      // POST /api/parties/:code/annuler { jeton } (bac à sable)
      if (req.method === 'POST' && morceaux[3] === 'annuler') {
        const corps = await lireCorps(req);
        if (typeof corps.jeton !== 'string') throw new ErreurAcces(400, 'Jeton requis.');
        parties.annuler(code, corps.jeton);
        return repondre(res, 200, { ok: true });
      }
      // POST /api/parties/:code/options { jeton, options } (créateur, avant la première action)
      if (req.method === 'POST' && morceaux[3] === 'options') {
        const corps = await lireCorps(req);
        if (typeof corps.jeton !== 'string') throw new ErreurAcces(400, 'Jeton requis.');
        parties.regler(code, corps.jeton, corps.options);
        return repondre(res, 200, { ok: true });
      }
      // POST /api/parties/:code/revanche { jeton } (partie terminée) : siège dans la nouvelle partie
      if (req.method === 'POST' && morceaux[3] === 'revanche') {
        const corps = await lireCorps(req);
        return repondre(res, 200, parties.revanche(code, typeof corps.jeton === 'string' ? corps.jeton : null));
      }
      // POST /api/parties/:code/actions { jeton, action }
      if (req.method === 'POST' && morceaux[3] === 'actions') {
        const corps = await lireCorps(req);
        if (typeof corps.jeton !== 'string' || typeof corps.action !== 'object' || !corps.action) throw new ErreurAcces(400, 'Jeton et action requis.');
        parties.agir(code, corps.jeton, corps.action as Action);
        return repondre(res, 200, { ok: true });
      }
    }
    repondre(res, 404, { erreur: 'Adresse inconnue.' });
  } catch (err) {
    if (err instanceof ErreurAcces) return repondre(res, err.statut, { erreur: err.message });
    console.error(err);
    repondre(res, 500, { erreur: 'Erreur interne du serveur.' });
  }
});

const port = Number(process.env.PORT ?? 3000);
serveur.listen(port, () => {
  console.log(`ERASER : serveur prêt sur http://localhost:${port} (${parties.nombre} partie(s) chargée(s)).`);
});
