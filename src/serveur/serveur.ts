// Serveur arbitre : reçoit les intentions des navigateurs, les valide avec le moteur et envoie à chaque joueur sa vue ;
// tient aussi les comptes des joueurs. Les routes sont dans application.ts.
//
//   node src/serveur/serveur.ts          (après « npm run build » pour servir la page de jeu)
//
// Variables d'environnement (voir docs/mise-en-ligne.md pour Railway) :
//   PORT               port d'écoute (3000 par défaut ; Railway le donne)
//   DATABASE_URL       base Postgres (Railway) ; sans elle, PGlite dans DOSSIER_BASE
//   DOSSIER_BASE       dossier de la base locale (donnees/base par défaut), ou « memoire » pour ne rien écrire
//   DOSSIER_PARTIES    « aucun » : les parties ne sont pas sauvegardées (et la base est en mémoire sans DATABASE_URL)
//   ADRESSE_PUBLIQUE   adresse du site, pour les liens des e-mails (https://…) ; en https, le cookie est Secure.
//                      Sans elle : le domaine donné par Railway (RAILWAY_PUBLIC_DOMAIN) ou Render, sinon localhost.
//   RESEND_API_KEY     clé de Resend ; sans elle, les e-mails sont écrits dans le journal au lieu de partir
//   COURRIEL_EXPEDITEUR  expéditeur des e-mails, par exemple « ERASER <ne-pas-repondre@mon-domaine.fr> »
//   CODE_TESTEUR       code secret qui donne toutes les cartes à un compte (« Mon compte ») ; sans lui, aucun code ne marche

import { createServer } from 'node:http';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { creerApplication } from './application.ts';
import { ouvrirBase } from './base.ts';
import { Collections } from './collection.ts';
import { DecksJoueurs, Sauvegardes } from './decks.ts';
import { Boutique } from './boutique.ts';
import { Comptes } from './comptes.ts';
import { FileAttente } from './file-attente.ts';
import { Profils } from './profils.ts';
import { Amis } from './amis.ts';
import { expediteurJournal, expediteurResend } from './courriel.ts';
import { PenseurFils } from './ordinateur.ts';
import { Parties } from './parties.ts';
import { StockageBase } from './stockage.ts';

const env = process.env;
const racine = resolve(fileURLToPath(import.meta.url), '../../..');
const port = Number(env.PORT ?? 3000);
const sansSauvegarde = env.DOSSIER_PARTIES === 'aucun';

const sql = await ouvrirBase({ DATABASE_URL: env.DATABASE_URL, DOSSIER_BASE: sansSauvegarde && !env.DOSSIER_BASE ? 'memoire' : env.DOSSIER_BASE }, join(racine, 'donnees/base'));
const parties = sansSauvegarde ? new Parties(null) : await Parties.ouvrir(new StockageBase(sql));

const adresse = (env.ADRESSE_PUBLIQUE
  ?? (env.RAILWAY_PUBLIC_DOMAIN ? `https://${env.RAILWAY_PUBLIC_DOMAIN}` : env.RENDER_EXTERNAL_URL)
  ?? `http://localhost:${port}`).replace(/\/+$/, '');
if (env.RESEND_API_KEY && adresse.includes('localhost')) console.warn('ADRESSE_PUBLIQUE manque : les liens des e-mails pointeront vers localhost.');
const expediteur = env.RESEND_API_KEY
  ? expediteurResend(env.RESEND_API_KEY, env.COURRIEL_EXPEDITEUR ?? 'ERASER <onboarding@resend.dev>')
  : expediteurJournal;
const comptes = new Comptes(sql, expediteur, adresse);
const collections = new Collections(sql, env.CODE_TESTEUR);
const decks = new DecksJoueurs(sql, collections);
const sauvegardes = new Sauvegardes(sql);
const boutique = new Boutique(sql, collections);
const profils = new Profils(sql);
const amis = new Amis(sql, parties);
// L'Ordinateur réfléchit dans des fils à part (src/serveur/ordinateur.ts).
const penseur = new PenseurFils();
parties.brancherOrdinateur(penseur);
// Les parties terminées que plus personne ne regarde quittent la mémoire (relues dans la base à la demande).
parties.demarrerRangement();
const file = new FileAttente(parties);
file.demarrer();
// Fin d'une partie : son résultat pour le profil des joueurs, puis leurs gains (l'un n'empêche pas l'autre).
parties.surFin = async (fin) => {
  const [r, g] = await Promise.allSettled([profils.enregistrer(fin), boutique.recompenser(fin)]);
  for (const x of [r, g]) if (x.status === 'rejected') console.error('Fin de partie :', x.reason);
};

const serveur = createServer(creerApplication({ parties, comptes, collections, decks, sauvegardes, boutique, file, profils, amis, dossierPage: join(racine, 'dist'), cookieSecurise: adresse.startsWith('https://') }));

serveur.listen(port, () => {
  console.log(`ERASER : serveur prêt sur le port ${port}, adresse ${adresse} (base ${sql.genre}, ${parties.nombre} partie(s) chargée(s), e-mails ${env.RESEND_API_KEY ? 'par Resend' : 'dans le journal'}).`);
});

/** Arrêt demandé (nouveau déploiement sur Railway) : finir les sauvegardes en cours avant de quitter. */
let arret = false;
async function arreter(signal: string): Promise<void> {
  if (arret) return;
  arret = true;
  console.log(`ERASER : arrêt (${signal}), sauvegarde des parties…`);
  serveur.close();
  serveur.closeAllConnections();
  try {
    await parties.vider();
    await penseur.fermer();
    await sql.fermer();
  } finally {
    process.exit(0);
  }
}
process.on('SIGTERM', () => void arreter('SIGTERM'));
process.on('SIGINT', () => void arreter('SIGINT'));
