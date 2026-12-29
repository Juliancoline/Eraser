// Les routes HTTP du serveur, séparées de son démarrage (serveur.ts) pour être testées sans réseau ni base réelle.
//
// Routes (JSON ; une erreur répond { erreur, raison? } avec son code). Toute requête POST doit être envoyée en
// application/json : un formulaire d'un autre site ne peut donc pas agir à la place du joueur.
//
// Parties :
//   GET  /api/parties                                       → { parties } : les parties en cours du compte, avec le
//                                                             jeton de son siège (reprise depuis n'importe quel appareil)
//   POST /api/parties                 { options?, deck? }   → 201 { code, jeton, joueur: 0 }
//                                                             (deck : { mien: id } un de ses decks, { depart: id })
//   GET  /api/parties/:code?jeton=…                         → { code, joueur } (joueur null : spectateur)
//   POST /api/parties/:code/rejoindre { deck? }             → { code, jeton, joueur } (siège libre, ou celui que le
//                                                             compte occupe déjà dans cette partie)
//   POST /api/parties/:code/deck      { jeton, deck }       → { ok: true } (salon, avant la première action)
//   GET  /api/parties/:code/flux?jeton=…                    → flux d'évènements (un Message par changement)
//   POST /api/parties/:code/actions   { jeton, action }     → { ok: true }
//   POST /api/parties/:code/annuler   { jeton }             → { ok: true } (bac à sable)
//   POST /api/parties/:code/quitter   { jeton }             → { ok: true } (salon, avant la première action : le
//                                                             créateur supprime la partie, l'autre libère son siège)
//   POST /api/parties/:code/options   { jeton, options }    → { ok: true } (créateur, avant la première action ;
//                                                             options : chronoSecondes et bacASable seulement)
//   POST /api/parties/:code/revanche  { jeton, deck? }      → { code, jeton, joueur } dans la nouvelle partie (deck : en changer)
//   POST /api/parties/:code/chat      { jeton, texte }      → { ok: true } (discussion ; les deux joueurs seulement)
// Créer, rejoindre une partie ou y changer de deck demande d'être connecté (décision de Julian du 13/12/2026 : sans
// compte, on ne joue pas) ; le joueur y est inscrit sous son pseudo. Le deck est un de ses decks (40 cartes) ou un deck
// de départ, fait de cartes de sa collection ; sans deck envoyé, c'est son deck de départ. Le navigateur n'envoie plus
// de liste de cartes (le deck libre a été retiré à l'étape 5).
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
// Decks du joueur (decks.ts, règles dans src/moteur/decks-joueur.ts), joueur connecté :
//   GET  /api/decks                                         → { decks }
//   POST /api/decks                   { nom, divinite, cartes } → 201 le deck (6 au plus : 409 sinon)
//   POST /api/decks/:id               { nom, divinite, cartes } → le deck
//   POST /api/decks/:id/supprimer                           → { ok: true }
//
// « Jouer seul » (decks.ts, Sauvegardes) : la partie en cours et les points de sauvegarde, sur le compte :
//   GET  /api/seul                                          → { enCours, points } (enCours : { graine, options, actions } ou null)
//   POST /api/seul/en-cours           { donnees }           → { ok: true } (donnees null : plus de partie en cours)
//   POST /api/seul/points             { nom, donnees }      → 201 le point
//   GET  /api/seul/points/:id                               → { donnees }
//   POST /api/seul/points/:id/supprimer                     → { ok: true }
//
// Amis (amis.ts, 21/12/2026), joueur connecté :
//   GET  /api/amis                                          → { amis: [{ pseudo, enLigne, activite, defiEnvoye }], recues, envoyees, defis }
//   POST /api/amis/demander           { pseudo }            → la liste (demande, ou acceptation si l'autre vous a demandé)
//   POST /api/amis/accepter           { pseudo }            → la liste
//   POST /api/amis/retirer            { pseudo }            → la liste (refuser, annuler une demande, retirer un ami)
//   POST /api/amis/defier             { pseudo, deck?, options? } → 201 { code, jeton, joueur: 0 } (partie proposée à l'ami)
//   POST /api/amis/refuser-defi       { code }              → la liste
//
// Boutique (boutique.ts, règles dans data/paquets.json et src/moteur/paquets.ts), joueur connecté :
//   GET  /api/boutique                                      → { ecus, monnaie, paquets, versions, divinites, aOuvrir,
//                                                             gains, jour } (donne d'abord le cadeau de départ, une fois)
//   POST /api/boutique/acheter        { paquet, divinite?, nombre? } → la boutique (402 si les écus manquent)
//   POST /api/boutique/ouvrir         { id, divinite? }     → { cartes, nom, collection, boutique } (divinite : paquet de divinité offert)
//   GET  /api/boutique/gain?partie=CODE                     → { gain, ecus } (gain d'une partie en ligne terminée)
//
// File d'attente (file-attente.ts, étape 7 ; règles dans data/en-ligne.json), joueur connecté :
//   POST /api/file/entrer             { deck, mode? }       → l'état de la recherche (mode « amicale » ; « classee » : 400)
//   POST /api/file/quitter                                  → { ok: true }
//   GET  /api/file                                          → { statut: 'absent' } | { statut: 'recherche', attente }
//                                                             | { statut: 'trouvee', code, jeton, joueur, adversaire, dans }
//
// Profils (profils.ts, étape 7), joueur connecté :
//   GET  /api/profil?pseudo=…                               → { pseudo, inscritLe, parties, victoires, defaites, nulles,
//                                                             trouvees, derniereLe, cote } (jamais l'adresse e-mail)
//
// Contre l'ordinateur (src/serveur/ordinateur.ts, src/ia/ia.ts), joueur connecté :
//   POST /api/ordinateur              { deck, niveau, deckOrdinateur? } → 201 { code, jeton, joueur: 0 } (niveau :
//                                                             facile, normal ou difficile ; deckOrdinateur : {depart} ou
//                                                             {mien}, sans lui un deck de départ au hasard ; pas d'écus,
//                                                             pas de résultat au profil)
//
//   GET  /api/sante                                         → { ok: true } (vérification de Railway)

import { randomBytes } from 'node:crypto';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join, normalize, relative, sep } from 'node:path';
import { pipeline } from 'node:stream';
import { promisify } from 'node:util';
import { brotliCompress, constants, createGzip, gzip, gzipSync } from 'node:zlib';

import type { Action } from '../moteur/types.ts';
import { FORME_APPAREIL } from './boutique.ts';
import type { Boutique } from './boutique.ts';
import type { Collections } from './collection.ts';
import { TAILLE_SAUVEGARDE_MAX } from './decks.ts';
import type { DecksJoueurs, Sauvegardes } from './decks.ts';
import type { FileAttente } from './file-attente.ts';
import type { Profils } from './profils.ts';
import type { Amis } from './amis.ts';
import { DUREE_SESSION_JOURS } from './comptes.ts';
import type { CompteConnecte, Comptes, Connexion } from './comptes.ts';
import { ErreurAcces, lireOptionsReglables } from './parties.ts';
import type { JoueurCompte, Parties } from './parties.ts';

export interface ContexteApplication {
  parties: Parties;
  comptes: Comptes;
  collections: Collections;
  decks: DecksJoueurs;
  sauvegardes: Sauvegardes;
  boutique: Boutique;
  file: FileAttente;
  profils: Profils;
  amis: Amis;
  /** Dossier de la page construite (dist). */
  dossierPage: string;
  /** Cookie de session réservé au https (en ligne) ; faux en local, en http. */
  cookieSecurise: boolean;
}

const COOKIE = 'eraser_session';
/**
 * Identifiant du navigateur (22/12/2026, contre les gains entre deux comptes d'un même joueur) : tiré au hasard à la
 * première requête de l'API, gardé un an. La Boutique note sur quels navigateurs chaque compte est ouvert.
 */
const COOKIE_APPAREIL = 'eraser_appareil';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg',
};

function repondre(res: ServerResponse, statut: number, corps: unknown, entetes: Record<string, string | string[]> = {}): void {
  // Un cookie déjà posé (celui du navigateur) s'ajoute à celui de la réponse (la session) au lieu d'être remplacé.
  const deja = res.getHeader('Set-Cookie');
  if (deja !== undefined && entetes['Set-Cookie']) entetes = { ...entetes, 'Set-Cookie': [...[deja].flat().map(String), ...[entetes['Set-Cookie']].flat()] };
  const base = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...entetes };
  const texte = JSON.stringify(corps);
  if (texte.length > 2000 && accepte(res.req, 'gzip')) {
    res.writeHead(statut, { ...base, 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' });
    res.end(gzipSync(texte, { level: 4 }));
    return;
  }
  res.writeHead(statut, base);
  res.end(texte);
}

// ---------------------------------------------------------------- compression (29/12/2026, « le jeu lag énormément »)

/** Le navigateur lit-il ce format compressé ? */
const accepte = (req: IncomingMessage, format: 'br' | 'gzip'): boolean =>
  String(req.headers['accept-encoding'] ?? '').split(',').some((x) => { const [nom, q] = x.trim().split(';'); return nom === format && !/q=0(\.0*)?$/.test(q ?? ''); });
/** Fichiers de la page qui gagnent à être compressés (les images, les polices et la musique le sont déjà). */
const COMPRESSIBLES = new Set(['.html', '.js', '.css', '.svg', '.json']);
const brotli = promisify(brotliCompress), gz = promisify(gzip);
/** Fichiers compressés, gardés en mémoire : la page n'en a qu'une poignée. La clé porte la date du fichier. */
const compresses = new Map<string, Promise<Buffer>>();
function compresse(fichier: string, date: number, format: 'br' | 'gzip'): Promise<Buffer> {
  const cle = `${format}|${date}|${fichier}`;
  let c = compresses.get(cle);
  if (!c) {
    c = readFile(fichier).then((b) => (format === 'br' ? brotli(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 9, [constants.BROTLI_PARAM_SIZE_HINT]: b.length } }) : gz(b, { level: 7 })));
    compresses.set(cle, c);
    c.catch(() => compresses.delete(cle));
  }
  return c;
}

async function lireCorps(req: IncomingMessage, tailleMax = 100_000): Promise<Record<string, unknown>> {
  if (!String(req.headers['content-type'] ?? '').startsWith('application/json')) throw new ErreurAcces(415, 'Requête JSON attendue.');
  // Les morceaux sont gardés en octets et décodés d'un coup : un caractère accentué coupé entre deux morceaux
  // devenait « � » quand ils étaient ajoutés un à un à une chaîne.
  const morceaux: Buffer[] = [];
  let taille = 0;
  for await (const morceau of req) {
    taille += (morceau as Buffer).length;
    if (taille > tailleMax) throw new ErreurAcces(413, 'Requête trop grande.');
    morceaux.push(morceau as Buffer);
  }
  const texte = Buffer.concat(morceaux).toString('utf8');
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

/** Adresse privée ou locale (un relais de l'hébergeur, pas un visiteur). */
const adressePrivee = (ip: string) => /^(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|::1$|f[cd][0-9a-f]{2}:|fe80:|::ffff:(10|127|192\.168)\.)/i.test(ip);

/**
 * Adresse du visiteur, pour les limites d'essais. Derrière le relais de Railway, X-Forwarded-For : chaque relais
 * ajoute à la fin l'adresse qui lui parle, et le visiteur peut écrire ce qu'il veut au début. On prend donc la
 * dernière adresse publique (la première servait à contourner les limites en changeant l'en-tête à chaque requête).
 */
function ipDe(req: IncomingMessage): string {
  const chaine = String(req.headers['x-forwarded-for'] ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  for (let i = chaine.length - 1; i >= 0; i--) if (!adressePrivee(chaine[i]!)) return chaine[i]!;
  return chaine[0] || req.socket.remoteAddress || 'inconnue';
}

export function creerApplication(ctx: ContexteApplication): (req: IncomingMessage, res: ServerResponse) => Promise<void> {
  const { parties, comptes, collections, decks, sauvegardes, boutique, file, profils, amis } = ctx;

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
    // Présence pour les amis : le compte vient de parler au serveur.
    amis.vu(c.id);
    await boutique.noterAppareil(c.id, cookie(req, COOKIE_APPAREIL));
    return c;
  }
  /** Donne un identifiant au navigateur qui n'en a pas (ajouté aux en-têtes de la réponse, même avec un autre cookie). */
  function poserAppareil(req: IncomingMessage, res: ServerResponse): void {
    if (FORME_APPAREIL.test(cookie(req, COOKIE_APPAREIL) ?? '')) return;
    res.appendHeader('Set-Cookie', `${COOKIE_APPAREIL}=${randomBytes(16).toString('hex')}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${365 * 86_400}${ctx.cookieSecurise ? '; Secure' : ''}`);
  }

  /** Le deck qu'un joueur apporte : un de ses decks ou un deck de départ, sinon son deck de départ ; refusé s'il lui manque des cartes. */
  const deckDuJoueur = (c: CompteConnecte, brut: unknown) => decks.pourPartie(c.id, brut);
  const joueur = (c: CompteConnecte): JoueurCompte => ({ id: c.id, pseudo: c.pseudo });

  async function routeCollection(req: IncomingMessage, res: ServerResponse, quoi: string | undefined): Promise<void> {
    const c = await exigerCompte(req);
    if (req.method === 'GET' && !quoi) return repondre(res, 200, await collections.lire(c.id));
    if (req.method !== 'POST') return repondre(res, 404, { erreur: 'Adresse inconnue.' });
    const corps = await lireCorps(req);
    if (quoi === 'depart') {
      const vue = await collections.choisirDepart(c.id, corps.deck);
      await boutique.donnerCadeau(c.id);
      return repondre(res, 200, vue);
    }
    if (quoi === 'code') return repondre(res, 200, await collections.debloquer(c.id, corps.code, ipDe(req)));
    return repondre(res, 404, { erreur: 'Adresse inconnue.' });
  }

  async function routeBoutique(req: IncomingMessage, res: ServerResponse, quoi: string | undefined, url: URL): Promise<void> {
    const c = await exigerCompte(req);
    if (req.method === 'GET' && !quoi) return repondre(res, 200, await boutique.lire(c.id));
    if (req.method === 'GET' && quoi === 'gain') return repondre(res, 200, await boutique.gainDe(c.id, url.searchParams.get('partie')));
    if (req.method !== 'POST') return repondre(res, 404, { erreur: 'Adresse inconnue.' });
    const corps = await lireCorps(req);
    if (quoi === 'acheter') return repondre(res, 200, await boutique.acheter(c.id, corps));
    if (quoi === 'ouvrir') return repondre(res, 200, await boutique.ouvrir(c.id, corps.id, corps.divinite));
    return repondre(res, 404, { erreur: 'Adresse inconnue.' });
  }

  async function routeFile(req: IncomingMessage, res: ServerResponse, quoi: string | undefined): Promise<void> {
    const c = await exigerCompte(req);
    if (req.method === 'GET' && !quoi) return repondre(res, 200, file.etat(c.id));
    if (req.method !== 'POST') return repondre(res, 404, { erreur: 'Adresse inconnue.' });
    const corps = await lireCorps(req);
    if (quoi === 'entrer') {
      if (corps.mode === 'classee') throw new ErreurAcces(400, 'Les parties classées arrivent prochainement.');
      return repondre(res, 200, file.entrer(joueur(c), await deckDuJoueur(c, corps.deck), corps.mode));
    }
    if (quoi === 'quitter') { file.quitter(c.id); return repondre(res, 200, { ok: true }); }
    return repondre(res, 404, { erreur: 'Adresse inconnue.' });
  }

  async function routeDecks(req: IncomingMessage, res: ServerResponse, morceaux: string[]): Promise<void> {
    const c = await exigerCompte(req);
    const id = Number(morceaux[2]);
    if (req.method === 'GET' && morceaux.length === 2) return repondre(res, 200, { decks: await decks.lister(c.id) });
    if (req.method !== 'POST') return repondre(res, 404, { erreur: 'Adresse inconnue.' });
    const corps = await lireCorps(req);
    if (morceaux.length === 2) return repondre(res, 201, await decks.creer(c.id, corps));
    if (!Number.isInteger(id)) return repondre(res, 404, { erreur: 'Adresse inconnue.' });
    if (morceaux.length === 3) return repondre(res, 200, await decks.modifier(c.id, id, corps));
    if (morceaux.length === 4 && morceaux[3] === 'supprimer') { await decks.supprimer(c.id, id); return repondre(res, 200, { ok: true }); }
    return repondre(res, 404, { erreur: 'Adresse inconnue.' });
  }

  async function routeSeul(req: IncomingMessage, res: ServerResponse, morceaux: string[]): Promise<void> {
    const c = await exigerCompte(req);
    const [, , quoi, idBrut, suite] = morceaux;
    const id = Number(idBrut);
    if (req.method === 'GET') {
      if (!quoi) return repondre(res, 200, { enCours: await sauvegardes.enCours(c.id), points: await sauvegardes.points(c.id) });
      if (quoi === 'points' && Number.isInteger(id) && !suite) return repondre(res, 200, { donnees: await sauvegardes.lirePoint(c.id, id) });
      return repondre(res, 404, { erreur: 'Adresse inconnue.' });
    }
    if (req.method !== 'POST') return repondre(res, 404, { erreur: 'Adresse inconnue.' });
    const corps = await lireCorps(req, TAILLE_SAUVEGARDE_MAX);
    if (quoi === 'en-cours' && !idBrut) {
      if (corps.donnees === null) await sauvegardes.effacerEnCours(c.id);
      else await sauvegardes.ecrireEnCours(c.id, corps.donnees);
      return repondre(res, 200, { ok: true });
    }
    if (quoi === 'points' && !idBrut) return repondre(res, 201, await sauvegardes.creerPoint(c.id, corps.nom, corps.donnees));
    if (quoi === 'points' && Number.isInteger(id) && suite === 'supprimer') { await sauvegardes.supprimerPoint(c.id, id); return repondre(res, 200, { ok: true }); }
    return repondre(res, 404, { erreur: 'Adresse inconnue.' });
  }

  async function servirPage(req: IncomingMessage, res: ServerResponse, url: URL): Promise<void> {
    if (!existsSync(ctx.dossierPage)) {
      res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('La page de jeu n\'est pas construite : lancez « npm run build ».');
      return;
    }
    let decode: string;
    try { decode = decodeURIComponent(url.pathname); } catch { decode = '/'; } // « % » mal formé : la page d'accueil
    const racine = ctx.dossierPage.endsWith(sep) ? ctx.dossierPage : ctx.dossierPage + sep;
    let fichier = normalize(join(ctx.dossierPage, decode));
    // Le dossier de la page lui-même, pas un voisin dont le nom commence pareil (dist-atelier…).
    if (!fichier.startsWith(racine) || !existsSync(fichier) || statSync(fichier).isDirectory()) fichier = join(ctx.dossierPage, 'index.html');
    const { size: taille, mtimeMs } = statSync(fichier);
    // Un fichier dont l'adresse change avec son contenu (nom à empreinte de Vite, « ?v= » des illustrations) se garde un an.
    const fige = relative(ctx.dossierPage, fichier).startsWith(`assets${sep}`) || (url.searchParams.has('v') && extname(fichier) === '.webp');
    const entetes: Record<string, string | number> = {
      'Content-Type': TYPES[extname(fichier)] ?? 'application/octet-stream',
      'Cache-Control': fichier.endsWith('index.html') ? 'no-cache' : fige ? 'public, max-age=31536000, immutable' : 'public, max-age=3600',
      // Les liens des e-mails portent un jeton : il ne doit pas partir vers un autre site.
      'Referrer-Policy': 'same-origin',
      'X-Content-Type-Options': 'nosniff',
      'Accept-Ranges': 'bytes',
    };
    // Morceaux d'un fichier (« Range ») : la musique (musique.ts) se lit en flux et reprend au début de sa boucle.
    const plage = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range ?? ''));
    if (plage && (plage[1] || plage[2])) {
      const debut = plage[1] ? Number(plage[1]) : Math.max(0, taille - Number(plage[2]));
      const fin = plage[1] && plage[2] ? Math.min(Number(plage[2]), taille - 1) : taille - 1;
      if (debut >= taille || debut > fin) {
        res.writeHead(416, { 'Content-Range': `bytes */${taille}` });
        res.end();
        return;
      }
      res.writeHead(206, { ...entetes, 'Content-Range': `bytes ${debut}-${fin}/${taille}`, 'Content-Length': fin - debut + 1 });
      if (req.method === 'HEAD') { res.end(); return; }
      envoyerFichier(createReadStream(fichier, { start: debut, end: fin }), res);
      return;
    }
    if (COMPRESSIBLES.has(extname(fichier))) {
      entetes.Vary = 'Accept-Encoding';
      const format = accepte(req, 'br') ? 'br' : accepte(req, 'gzip') ? 'gzip' : null;
      if (format) {
        const corps = await compresse(fichier, mtimeMs, format);
        delete entetes['Accept-Ranges'];
        res.writeHead(200, { ...entetes, 'Content-Encoding': format, 'Content-Length': corps.length });
        res.end(req.method === 'HEAD' ? undefined : corps);
        return;
      }
    }
    res.writeHead(200, { ...entetes, 'Content-Length': taille });
    if (req.method === 'HEAD') { res.end(); return; }
    envoyerFichier(createReadStream(fichier), res);
  }

  /**
   * Envoie un fichier ; pipeline ferme le fichier si le visiteur coupe la requête (le lecteur audio le fait sans
   * cesse : avec pipe, chaque coupure laissait un fichier ouvert) et rattrape une erreur de lecture.
   */
  function envoyerFichier(lecture: ReturnType<typeof createReadStream>, res: ServerResponse): void {
    pipeline(lecture, res, (err) => { if (err && err.code !== 'ERR_STREAM_PREMATURE_CLOSE') console.error('Fichier :', err.message); });
  }

  function flux(req: IncomingMessage, res: ServerResponse, code: string, jeton: string | null): void {
    const joueur = parties.joueurDe(code, jeton);
    if (joueur === null && !parties.placeSpectateur(code)) throw new ErreurAcces(429, 'Trop de spectateurs pour cette partie.');
    const comprime = accepte(req, 'gzip');
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-store',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
      ...(comprime ? { 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' } : {}),
    });
    // Compressé message par message (Z_SYNC_FLUSH : rien n'attend dans le tampon) ; chaque message porte toute la vue de
    // la partie, presque la même que la précédente : elle se réduit à très peu.
    const sortie = comprime ? createGzip({ level: 4, flush: constants.Z_SYNC_FLUSH }) : null;
    if (sortie) { sortie.on('error', () => res.destroy()); sortie.pipe(res); }
    const ecrire = (s: string) => { if (!res.destroyed) (sortie ?? res).write(s); };
    ecrire('retry: 2000\n\n');
    const desabonner = parties.abonner(code, { joueur, envoyer: (m) => ecrire(`data: ${JSON.stringify(m)}\n\n`) });
    const battement = setInterval(() => ecrire(': battement\n\n'), 25_000);
    req.on('close', () => { clearInterval(battement); desabonner(); sortie?.destroy(); });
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

  /** Amis (amis.ts) : liste et présence, demandes, défis. */
  async function routeAmis(req: IncomingMessage, res: ServerResponse, quoi: string | undefined): Promise<void> {
    const c = await exigerCompte(req);
    if (req.method === 'GET' && !quoi) return repondre(res, 200, await amis.lire(c.id));
    if (req.method !== 'POST') return repondre(res, 404, { erreur: 'Adresse inconnue.' });
    const corps = await lireCorps(req);
    switch (quoi) {
      case 'demander': return repondre(res, 200, await amis.demander(c.id, corps.pseudo));
      case 'accepter': return repondre(res, 200, await amis.accepter(c.id, corps.pseudo));
      case 'retirer': return repondre(res, 200, await amis.retirer(c.id, corps.pseudo));
      case 'defier': {
        // Une partie comme « Avec un ami » (deck et réglages du salon), proposée à l'ami, qui la rejoint par son code.
        const ami = await amis.ami(c.id, corps.pseudo);
        const siege = parties.creer(lireOptionsReglables(corps.options), await deckDuJoueur(c, corps.deck), joueur(c));
        amis.noterDefi(siege.code, { id: c.id, pseudo: c.pseudo }, ami.id);
        return repondre(res, 201, siege);
      }
      case 'refuser-defi':
        amis.refuserDefi(c.id, corps.code);
        return repondre(res, 200, await amis.lire(c.id));
    }
    return repondre(res, 404, { erreur: 'Adresse inconnue.' });
  }

  async function routePartie(req: IncomingMessage, res: ServerResponse, morceaux: string[], url: URL): Promise<void> {
    // GET /api/parties : les parties en cours du compte.
    if (req.method === 'GET' && morceaux.length === 2) return repondre(res, 200, { parties: parties.miennes((await exigerCompte(req)).id) });
    // POST /api/parties
    if (req.method === 'POST' && morceaux.length === 2) {
      const corps = await lireCorps(req);
      const c = await exigerCompte(req);
      return repondre(res, 201, parties.creer(lireOptionsReglables(corps.options), await deckDuJoueur(c, corps.deck), joueur(c)));
    }
    const code = (morceaux[2] ?? '').toUpperCase();
    // Une partie terminée n'est plus en mémoire (parties.ranger) : elle est relue dans la base si on la redemande.
    if (/^[A-Z0-9]{1,12}$/.test(code)) await parties.assurer(code);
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
      case 'quitter':
        parties.quitter(code, exigerJeton());
        return repondre(res, 200, { ok: true });
      case 'options':
        parties.regler(code, exigerJeton(), corps.options);
        return repondre(res, 200, { ok: true });
      case 'revanche': {
        // { jeton, deck? } : sans deck, chacun garde le sien ; avec, il est vérifié comme à la création (collection).
        const deck = corps.deck === undefined || corps.deck === null ? undefined : await deckDuJoueur(await exigerCompte(req), corps.deck);
        return repondre(res, 200, parties.revanche(code, jeton, deck));
      }
      case 'chat':
        parties.discuter(code, exigerJeton(), corps.texte);
        return repondre(res, 200, { ok: true });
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
        return await servirPage(req, res, url);
      }
      if (morceaux[1] === 'sante' && req.method === 'GET') return repondre(res, 200, { ok: true });
      poserAppareil(req, res);
      if (morceaux[1] === 'compte' && morceaux.length <= 3) return await routeCompte(req, res, morceaux[2]);
      if (morceaux[1] === 'collection' && morceaux.length <= 3) return await routeCollection(req, res, morceaux[2]);
      if (morceaux[1] === 'boutique' && morceaux.length <= 3) return await routeBoutique(req, res, morceaux[2], url);
      if (morceaux[1] === 'file' && morceaux.length <= 3) return await routeFile(req, res, morceaux[2]);
      if (morceaux[1] === 'ordinateur' && morceaux.length === 2 && req.method === 'POST') {
        const corps = await lireCorps(req);
        const c = await exigerCompte(req);
        return repondre(res, 201, parties.creerContreOrdinateur(await deckDuJoueur(c, corps.deck), joueur(c), corps.niveau, await decks.pourOrdinateur(c.id, corps.deckOrdinateur)));
      }
      if (morceaux[1] === 'profil' && morceaux.length === 2 && req.method === 'GET') {
        const c = await exigerCompte(req);
        return repondre(res, 200, await profils.lire(url.searchParams.get('pseudo'), c.id));
      }
      if (morceaux[1] === 'decks' && morceaux.length <= 4) return await routeDecks(req, res, morceaux);
      if (morceaux[1] === 'amis' && morceaux.length <= 3) return await routeAmis(req, res, morceaux[2]);
      if (morceaux[1] === 'seul' && morceaux.length <= 5) return await routeSeul(req, res, morceaux);
      if (morceaux[1] === 'parties') return await routePartie(req, res, morceaux, url);
      repondre(res, 404, { erreur: 'Adresse inconnue.' });
    } catch (err) {
      if (err instanceof ErreurAcces) return repondre(res, err.statut, { erreur: err.message, ...(err.raison ? { raison: err.raison } : {}) });
      console.error(err);
      if (!res.headersSent) repondre(res, 500, { erreur: 'Erreur interne du serveur.' });
    }
  };
}
