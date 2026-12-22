// Comptes, base de données, collection, decks et sauvegardes (étapes 3 à 5) : les routes HTTP réelles, sur une base Postgres en mémoire (PGlite), avec un
// expéditeur d'e-mails qui garde les messages au lieu de les envoyer.

import { createServer } from 'node:http';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { creerApplication } from '../src/serveur/application.ts';
import { basePglite, migrer, MIGRATIONS } from '../src/serveur/base.ts';
import { Boutique } from '../src/serveur/boutique.ts';
import type { FinDePartie } from '../src/serveur/boutique.ts';
import { paquetsDuCadeau, REGLES_PAQUETS } from '../src/moteur/paquets.ts';
import { REGLES_EN_LIGNE } from '../src/moteur/en-ligne.ts';
import { Collections } from '../src/serveur/collection.ts';
import { DecksJoueurs, Sauvegardes } from '../src/serveur/decks.ts';
import { DECKS_MAX, LISTE_MAX, TAILLE_DECK, codeDeck, etatDeck, lireCodeDeck, lireListe, maxDansDeck, totalListe } from '../src/moteur/decks-joueur.ts';
import type { ListeDeck } from '../src/moteur/decks-joueur.ts';
import { CARTES_COLLECTION, collectionComplete, limiteExemplaires } from '../src/moteur/collection.ts';
import { EMPEREURS, MODELES } from '../src/moteur/cartes.ts';
import { DECKS_DEPART, DECKS_DU_JEU, empereurParDefaut } from '../src/moteur/decks-depart.ts';
import type { Sql } from '../src/serveur/base.ts';
import { Comptes, ECHECS_CONNEXION, hacherMotDePasse, OUBLIS_PAR_ADRESSE, RENVOIS_PAR_ADRESSE, Limiteur, lirePseudo, verifierMotDePasse } from '../src/serveur/comptes.ts';
import { expediteurMemoire, mettreEnPage } from '../src/serveur/courriel.ts';
import { GARDE_FINIE_MS, Parties } from '../src/serveur/parties.ts';
import { PenseurDirect } from '../src/serveur/ordinateur.ts';
import { actionsForcees, attente } from '../src/moteur/chrono.ts';
import type { Etat } from '../src/moteur/types.ts';
import { FileAttente } from '../src/serveur/file-attente.ts';
import { HISTORIQUE, Profils } from '../src/serveur/profils.ts';
import { Amis } from '../src/serveur/amis.ts';
import type { Message } from '../src/serveur/parties.ts';
import { StockageBase } from '../src/serveur/stockage.ts';

let sql: Sql;
let serveur: Server;
let adresse: string;
const courrier = expediteurMemoire();
let parties: Parties;
let comptes: Comptes;
let collections: Collections;
let boutique: Boutique;
let file: FileAttente;
let profils: Profils;
const CODE = 'code-des-testeurs-42';

beforeAll(async () => {
  sql = await basePglite(null);
  await migrer(sql);
  parties = await Parties.ouvrir(new StockageBase(sql));
  comptes = new Comptes(sql, courrier, 'https://eraser.exemple');
  collections = new Collections(sql, CODE);
  boutique = new Boutique(sql, collections);
  profils = new Profils(sql);
  file = new FileAttente(parties);
  parties.surFin = async (fin) => { await profils.enregistrer(fin); await boutique.recompenser(fin); };
  serveur = createServer(creerApplication({
    parties, comptes, collections, decks: new DecksJoueurs(sql, collections), sauvegardes: new Sauvegardes(sql), boutique, file, profils,
    amis: new Amis(sql, parties), dossierPage: '/nulle-part', cookieSecurise: false,
  }));
  await new Promise<void>((ok) => serveur.listen(0, '127.0.0.1', ok));
  adresse = `http://127.0.0.1:${(serveur.address() as AddressInfo).port}`;
});

afterAll(async () => {
  serveur.close();
  await parties.vider();
  await sql.fermer();
});

/** Un navigateur : garde le cookie de session d'une requête à l'autre. */
function navigateur(ip = '10.0.0.1') {
  let session = '';
  return {
    get session() { return session; },
    async appel(chemin: string, corps?: unknown) {
      const r = await fetch(`${adresse}${chemin}`, {
        method: corps === undefined ? 'GET' : 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip, ...(session ? { Cookie: `eraser_session=${session}` } : {}) },
        body: corps === undefined ? undefined : JSON.stringify(corps),
      });
      const cuit = /eraser_session=([^;]*)/.exec(r.headers.get('set-cookie') ?? '');
      if (cuit) session = cuit[1]!;
      return { statut: r.status, corps: await r.json() as Record<string, any>, cookie: r.headers.getSetCookie().find((c) => c.startsWith('eraser_session=')) ?? null };
    },
  };
}

/** Le jeton du dernier lien envoyé à cette adresse. */
function dernierJeton(email: string, genre: 'confirmer' | 'reinitialiser'): string {
  const c = [...courrier.envoyes].reverse().find((x) => x.a === email && x.lien.url.includes(`${genre}=`));
  expect(c, `e-mail « ${genre} » à ${email}`).toBeDefined();
  return new URL(c!.lien.url).searchParams.get(genre)!;
}

let numero = 0;
/** Crée et confirme un compte ; renvoie le navigateur connecté. Avec depart, le joueur prend ce deck de départ. */
async function compteConfirme(prefixe = 'joueur', depart?: string) {
  numero++;
  const n = navigateur(`10.1.0.${numero}`);
  const pseudo = `${prefixe}${numero}`;
  const email = `${pseudo}@exemple.fr`;
  expect((await n.appel('/api/compte/inscription', { pseudo, email, motDePasse: 'motdepasse1' })).statut).toBe(201);
  expect((await n.appel('/api/compte/confirmer', { jeton: dernierJeton(email, 'confirmer') })).statut).toBe(200);
  if (depart) expect((await n.appel('/api/collection/depart', { deck: depart })).statut).toBe(200);
  return { n, pseudo, email };
}

describe('Comptes : vérification des champs et secrets', () => {
  it('nettoie les pseudos et ignore accents et majuscules pour leur unicité', () => {
    expect(lirePseudo('  Élise   la  Rouge ')).toEqual({ pseudo: 'Élise la Rouge', cle: 'elise la rouge' });
    expect(() => lirePseudo('ab')).toThrow(/3 à 20/);
    expect(() => lirePseudo('<script>')).toThrow(/lettres/);
    expect(() => lirePseudo('a@b.fr')).toThrow(/lettres/);
  });

  it('hache les mots de passe (scrypt, sel aléatoire) et les vérifie', async () => {
    const a = await hacherMotDePasse('secret-123');
    const b = await hacherMotDePasse('secret-123');
    expect(a).not.toBe(b);
    expect(a).not.toContain('secret');
    expect(await verifierMotDePasse('secret-123', a)).toBe(true);
    expect(await verifierMotDePasse('secret-124', a)).toBe(false);
  });

  it('limite les tentatives sur une fenêtre glissante', () => {
    let t = 0;
    const l = new Limiteur(() => t);
    expect([1, 2, 3].map(() => l.autoriser('x', 2, 1000))).toEqual([true, true, false]);
    t = 1001;
    expect(l.autoriser('x', 2, 1000)).toBe(true);
  });

  it('met les e-mails en page sans laisser passer de HTML', () => {
    const html = mettreEnPage({ a: 'x@y.fr', sujet: 's', texte: 'Bonjour <b>Zed</b>', lien: { libelle: 'Ouvrir', url: 'https://e.fr/?a=1&b=2' } });
    expect(html).toContain('Bonjour &lt;b&gt;Zed&lt;/b&gt;');
    expect(html).toContain('https://e.fr/?a=1&amp;b=2');
  });
});

describe('Comptes : inscription, confirmation, connexion', () => {
  it('inscrit, envoie le lien de confirmation, refuse la connexion avant la confirmation, puis connecte', async () => {
    const n = navigateur('10.2.0.1');
    const r = await n.appel('/api/compte/inscription', { pseudo: 'Ysolde', email: 'Ysolde@Exemple.fr', motDePasse: 'motdepasse1' });
    expect(r).toMatchObject({ statut: 201, corps: { courrielEnvoye: true } });
    const courriel = courrier.envoyes.at(-1)!;
    expect(courriel.a).toBe('Ysolde@Exemple.fr');
    expect(courriel.lien.url).toMatch(/^https:\/\/eraser\.exemple\/\?confirmer=[\w-]{40,}$/);
    expect(courriel.texte).toContain('Ysolde');

    const avant = await n.appel('/api/compte/connexion', { identifiant: 'ysolde', motDePasse: 'motdepasse1' });
    expect(avant).toMatchObject({ statut: 403, corps: { raison: 'email_non_confirme' } });

    const confirme = await n.appel('/api/compte/confirmer', { jeton: dernierJeton('Ysolde@Exemple.fr', 'confirmer') });
    expect(confirme).toMatchObject({ statut: 200, corps: { compte: { pseudo: 'Ysolde', email: 'Ysolde@Exemple.fr' } } });
    expect(confirme.cookie).toMatch(/eraser_session=[\w-]+; Path=\/; HttpOnly; SameSite=Lax; Max-Age=2592000/);
    expect((await n.appel('/api/compte')).corps.compte.pseudo).toBe('Ysolde');

    // Le lien ne sert qu'une fois.
    expect((await navigateur().appel('/api/compte/confirmer', { jeton: dernierJeton('Ysolde@Exemple.fr', 'confirmer') })).statut).toBe(400);

    // Connexion par pseudo (casse ignorée) ou par e-mail, depuis un autre navigateur.
    const autre = navigateur('10.2.0.2');
    expect((await autre.appel('/api/compte/connexion', { identifiant: 'YSOLDE', motDePasse: 'motdepasse1' })).statut).toBe(200);
    expect((await autre.appel('/api/compte/connexion', { identifiant: 'ysolde@exemple.fr', motDePasse: 'motdepasse1' })).statut).toBe(200);
    expect((await autre.appel('/api/compte/connexion', { identifiant: 'Ysolde', motDePasse: 'mauvais-mdp' })).statut).toBe(401);

    // Déconnexion : la session ne vaut plus.
    const session = autre.session;
    expect((await autre.appel('/api/compte/deconnexion', {})).statut).toBe(200);
    expect(await comptes.deSession(session)).toBeNull();
    expect((await autre.appel('/api/compte')).corps.compte).toBeNull();
  });

  it('refuse un pseudo ou une adresse déjà pris, et ne garde rien en clair', async () => {
    const { pseudo, email } = await compteConfirme('double');
    const n = navigateur('10.3.0.1');
    expect((await n.appel('/api/compte/inscription', { pseudo: pseudo.toUpperCase(), email: 'autre@exemple.fr', motDePasse: 'motdepasse1' })).corps.erreur).toMatch(/pseudo est déjà pris/);
    expect((await n.appel('/api/compte/inscription', { pseudo: 'Quelquun', email: email.toUpperCase(), motDePasse: 'motdepasse1' })).corps.erreur).toMatch(/déjà un compte/);
    expect((await n.appel('/api/compte/inscription', { pseudo: 'Court', email: 'c@exemple.fr', motDePasse: 'court' })).statut).toBe(400);
    const [ligne] = await sql.requete<Record<string, string>>('SELECT mot_de_passe FROM comptes WHERE pseudo = $1', [pseudo]);
    expect(ligne!.mot_de_passe).toMatch(/^scrypt:/);
    const sessions = await sql.requete<{ jeton_hache: string }>('SELECT jeton_hache FROM sessions');
    expect(sessions.every((s) => /^[0-9a-f]{64}$/.test(s.jeton_hache))).toBe(true);
  });

  it('renvoie le lien de confirmation sans dire si l\'adresse a un compte', async () => {
    const n = navigateur('10.4.0.1');
    await n.appel('/api/compte/inscription', { pseudo: 'Renvoi', email: 'renvoi@exemple.fr', motDePasse: 'motdepasse1' });
    const premier = dernierJeton('renvoi@exemple.fr', 'confirmer');
    expect((await n.appel('/api/compte/renvoyer', { email: 'renvoi@exemple.fr' })).corps).toEqual({ ok: true });
    expect((await n.appel('/api/compte/renvoyer', { email: 'personne@exemple.fr' })).corps).toEqual({ ok: true });
    const second = dernierJeton('renvoi@exemple.fr', 'confirmer');
    expect(second).not.toBe(premier);
    // Seul le dernier lien vaut.
    expect((await n.appel('/api/compte/confirmer', { jeton: premier })).statut).toBe(400);
    expect((await n.appel('/api/compte/confirmer', { jeton: second })).statut).toBe(200);
  });

  it('renvoi de la confirmation : la limite ne bloque que l\'adresse IP qui demande (22/12/2026)', async () => {
    const email = 'attente@exemple.fr';
    expect((await navigateur('10.5.2.9').appel('/api/compte/inscription', { pseudo: 'Attente', email, motDePasse: 'motdepasse1' })).statut).toBe(201);
    const envois = () => courrier.envoyes.filter((x) => x.a === email && x.lien.url.includes('confirmer=')).length;
    const avant = envois();
    const pirate = navigateur('10.5.2.1');
    for (let i = 0; i < RENVOIS_PAR_ADRESSE; i++) expect((await pirate.appel('/api/compte/renvoyer', { email })).statut).toBe(200);
    expect((await pirate.appel('/api/compte/renvoyer', { email })).statut).toBe(429);
    expect(envois()).toBe(avant + RENVOIS_PAR_ADRESSE);
    // Le vrai joueur, ailleurs, reçoit encore son lien.
    expect((await navigateur('10.5.2.2').appel('/api/compte/renvoyer', { email })).statut).toBe(200);
    expect(envois()).toBe(avant + RENVOIS_PAR_ADRESSE + 1);
  });

  it('mot de passe oublié : la limite ne bloque que l\'adresse IP qui demande (22/12/2026)', async () => {
    const { email } = await compteConfirme('oublieux');
    const envois = () => courrier.envoyes.filter((x) => x.a === email && x.lien.url.includes('reinitialiser=')).length;
    const pirate = navigateur('10.5.1.1');
    for (let i = 0; i < OUBLIS_PAR_ADRESSE; i++) expect((await pirate.appel('/api/compte/oubli', { email })).statut).toBe(200);
    expect((await pirate.appel('/api/compte/oubli', { email })).statut).toBe(429);
    expect(envois()).toBe(OUBLIS_PAR_ADRESSE);
    // Le vrai joueur, ailleurs, reçoit encore son lien.
    expect((await navigateur('10.5.1.2').appel('/api/compte/oubli', { email })).statut).toBe(200);
    expect(envois()).toBe(OUBLIS_PAR_ADRESSE + 1);
  });

  it('mot de passe oublié : nouveau mot de passe, autres sessions fermées', async () => {
    const { n, email, pseudo } = await compteConfirme('oubli');
    const ancienneSession = n.session;
    const visiteur = navigateur('10.5.0.1');
    expect((await visiteur.appel('/api/compte/oubli', { email: 'inconnu@exemple.fr' })).corps).toEqual({ ok: true });
    expect((await visiteur.appel('/api/compte/oubli', { email })).corps).toEqual({ ok: true });
    const jeton = dernierJeton(email, 'reinitialiser');
    expect((await visiteur.appel('/api/compte/reinitialiser', { jeton, motDePasse: 'court' })).statut).toBe(400);
    const r = await visiteur.appel('/api/compte/reinitialiser', { jeton, motDePasse: 'nouveau-mdp-1' });
    expect(r).toMatchObject({ statut: 200, corps: { compte: { pseudo } } });
    expect(await comptes.deSession(ancienneSession)).toBeNull();
    expect((await visiteur.appel('/api/compte/reinitialiser', { jeton, motDePasse: 'encore-un-1' })).statut).toBe(400);
    expect((await navigateur('10.5.0.2').appel('/api/compte/connexion', { identifiant: pseudo, motDePasse: 'nouveau-mdp-1' })).statut).toBe(200);
  });

  it('change le mot de passe et supprime le compte (mot de passe exigé)', async () => {
    const { n, pseudo } = await compteConfirme('quitte');
    expect((await n.appel('/api/compte/mot-de-passe', { ancien: 'faux-mdp', nouveau: 'autre-mdp-1' })).statut).toBe(401);
    expect((await n.appel('/api/compte/mot-de-passe', { ancien: 'motdepasse1', nouveau: 'autre-mdp-1' })).statut).toBe(200);
    expect((await n.appel('/api/compte')).corps.compte.pseudo).toBe(pseudo);
    expect((await n.appel('/api/compte/supprimer', { motDePasse: 'motdepasse1' })).statut).toBe(401);
    expect((await n.appel('/api/compte/supprimer', { motDePasse: 'autre-mdp-1' })).statut).toBe(200);
    expect((await n.appel('/api/compte')).corps.compte).toBeNull();
    expect(await sql.requete('SELECT 1 FROM comptes WHERE pseudo = $1', [pseudo])).toHaveLength(0);
    expect((await navigateur().appel('/api/compte/supprimer', { motDePasse: 'x' })).statut).toBe(401);
  });

  it('limite les tentatives de connexion', async () => {
    const n = navigateur('10.6.0.1');
    const statuts: number[] = [];
    for (let i = 0; i < 9; i++) statuts.push((await n.appel('/api/compte/connexion', { identifiant: 'cible', motDePasse: `essai-${i}` })).statut);
    expect(statuts.slice(0, 8).every((s) => s === 401)).toBe(true);
    expect(statuts[8]).toBe(429);
  });

  it('les échecs ne bloquent que l\'adresse IP qui les fait, pas le compte (22/12/2026)', async () => {
    const { pseudo } = await compteConfirme('assiege');
    const pirate = navigateur('10.6.1.1');
    const statuts: number[] = [];
    for (let i = 0; i <= ECHECS_CONNEXION; i++) statuts.push((await pirate.appel('/api/compte/connexion', { identifiant: pseudo, motDePasse: `faux-${i}` })).statut);
    expect(statuts.slice(0, ECHECS_CONNEXION).every((s) => s === 401)).toBe(true);
    expect(statuts[ECHECS_CONNEXION]).toBe(429);
    // Même le bon mot de passe attend, depuis l'adresse bloquée.
    expect((await pirate.appel('/api/compte/connexion', { identifiant: pseudo, motDePasse: 'motdepasse1' })).statut).toBe(429);
    // Le vrai joueur, ailleurs, se connecte.
    expect((await navigateur('10.6.1.2').appel('/api/compte/connexion', { identifiant: pseudo, motDePasse: 'motdepasse1' })).statut).toBe(200);
  });

  it('une connexion réussie efface les échecs de son adresse', async () => {
    const { pseudo } = await compteConfirme('distrait');
    const n = navigateur('10.6.2.1');
    for (let r = 0; r < 2; r++) {
      for (let i = 0; i < ECHECS_CONNEXION - 1; i++) expect((await n.appel('/api/compte/connexion', { identifiant: pseudo, motDePasse: `faux-${i}` })).statut).toBe(401);
      expect((await n.appel('/api/compte/connexion', { identifiant: pseudo, motDePasse: 'motdepasse1' })).statut).toBe(200);
    }
  });

  it('refuse une requête POST qui n\'est pas en JSON (formulaire d\'un autre site)', async () => {
    const r = await fetch(`${adresse}/api/compte/connexion`, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '{"identifiant":"a","motDePasse":"b"}' });
    expect(r.status).toBe(415);
    expect((await fetch(`${adresse}/api/sante`)).status).toBe(200);
  });
});

describe('Comptes dans les parties, et parties gardées dans la base', () => {
  it('refuse de créer ou de rejoindre une partie sans compte, ou sans deck de départ', async () => {
    const visiteur = navigateur('10.7.0.9');
    expect((await visiteur.appel('/api/parties', {})).statut).toBe(401);
    const a = await compteConfirme('pressee');
    const refus = await a.n.appel('/api/parties', {});
    expect(refus.statut).toBe(403);
    expect(refus.corps.raison).toBe('deck_depart_requis');
    const b = await compteConfirme('hote', DECKS_DEPART[2]!.id);
    const creee = await b.n.appel('/api/parties', {});
    expect((await visiteur.appel(`/api/parties/${creee.corps.code}/rejoindre`, {})).statut).toBe(401);
  });

  it('inscrit le pseudo des joueurs connectés, chacun avec son deck de départ, et le montre dans les messages', async () => {
    const a = await compteConfirme('ivoire', DECKS_DEPART[3]!.id);
    const b = await compteConfirme('ebene', DECKS_DEPART[4]!.id);
    const creee = await a.n.appel('/api/parties', {});
    expect(creee.statut).toBe(201);
    const rejointe = await b.n.appel(`/api/parties/${creee.corps.code}/rejoindre`, {});
    expect(rejointe.statut).toBe(200);
    // Chacun voit le nom de son deck ; celui de l'adversaire est caché (étape 7).
    const noms = ([0, 1] as const).map((j) => {
      const recus: Message[] = [];
      parties.abonner(creee.corps.code, { joueur: j, envoyer: (m) => recus.push(m) })();
      expect(recus[0]!.pseudos).toEqual([a.pseudo, b.pseudo]);
      expect(recus[0]!.vue.options.decksConstruits![1 - j]).toMatchObject({ divinite: null, cartes: [] });
      expect(recus[0]!.vue.options.decksConstruits![1 - j]!.nom).toBeUndefined();
      return recus[0]!.vue.options.decksConstruits![j]!.nom;
    });
    expect(noms).toEqual([DECKS_DEPART[3]!.nom, DECKS_DEPART[4]!.nom]);
  });

  it('retrouve les parties après un redémarrage (base Postgres)', async () => {
    const a = await compteConfirme('redemarre', DECKS_DEPART[0]!.id);
    const b = await compteConfirme('revient', DECKS_DEPART[1]!.id);
    const creee = await a.n.appel('/api/parties', {});
    expect((await b.n.appel(`/api/parties/${creee.corps.code}/rejoindre`, {})).statut).toBe(200);
    await parties.vider();
    const relancees = await Parties.ouvrir(new StockageBase(sql));
    const recus: Message[] = [];
    relancees.abonner(creee.corps.code, { joueur: 0, envoyer: (m) => recus.push(m) })();
    expect(recus[0]!.sieges).toEqual([true, true]);
    expect(recus[0]!.pseudos[0]).toBe(a.pseudo);
    expect(relancees.joueurDe(creee.corps.code, creee.corps.jeton)).toBe(0);
  });

  it('version 7 : l\'Empereur témoin retiré, chaque compte reçoit l\'Empereur de son deck de départ et ses decks le prennent', async () => {
    const base = await basePglite(null);
    await base.executer('CREATE TABLE schema_version (version INTEGER NOT NULL); INSERT INTO schema_version (version) VALUES (6);');
    for (const m of MIGRATIONS.slice(0, 6)) await base.executer(m);
    const dep = DECKS_DEPART[1]!;
    const [a] = await base.requete<{ id: number }>('INSERT INTO comptes (pseudo, pseudo_cle, email, email_cle, mot_de_passe, deck_depart) VALUES (\'a\', \'a\', \'a@x\', \'a@x\', \'x\', $1) RETURNING id', [dep.id]);
    const [t] = await base.requete<{ id: number }>('INSERT INTO comptes (pseudo, pseudo_cle, email, email_cle, mot_de_passe, acces_complet) VALUES (\'t\', \'t\', \'t@x\', \'t@x\', \'x\', TRUE) RETURNING id');
    await base.requete('INSERT INTO collection (compte_id, carte, normal) VALUES ($1, \'empereur-temoin\', 1)', [a!.id]);
    await base.requete('INSERT INTO decks (compte_id, nom, divinite, empereur, cartes) VALUES ($1, \'d\', \'renanda\', \'empereur-temoin\', \'{}\')', [a!.id]);
    await base.requete('INSERT INTO decks (compte_id, nom, divinite, empereur, cartes) VALUES ($1, \'d\', \'renanda\', \'empereur-temoin\', \'{}\')', [t!.id]);
    await migrer(base);
    expect(await base.requete('SELECT version FROM schema_version')).toEqual([{ version: MIGRATIONS.length }]);
    expect(await base.requete('SELECT compte_id, carte, normal FROM collection ORDER BY compte_id')).toEqual([{ compte_id: a!.id, carte: dep.empereur, normal: 1 }]);
    expect(await base.requete('SELECT compte_id, empereur FROM decks ORDER BY compte_id')).toEqual([
      { compte_id: a!.id, empereur: dep.empereur }, { compte_id: t!.id, empereur: empereurParDefaut('renanda') }]);
  });

  it('version 8 : Sœur des feuilles change d\'id dans les collections, les decks, les sauvegardes, les parties et les paquets', async () => {
    const base = await basePglite(null);
    await base.executer('CREATE TABLE schema_version (version INTEGER NOT NULL); INSERT INTO schema_version (version) VALUES (7);');
    for (const m of MIGRATIONS.slice(0, 7)) await base.executer(m);
    const [a] = await base.requete<{ id: number }>('INSERT INTO comptes (pseudo, pseudo_cle, email, email_cle, mot_de_passe) VALUES (\'a\', \'a\', \'a@x\', \'a@x\', \'x\') RETURNING id');
    const ancien = 'khim-tay-s-ur-verte';
    await base.requete('INSERT INTO collection (compte_id, carte, normal) VALUES ($1, $2, 2), ($1, \'filitus-egide\', 1)', [a!.id, ancien]);
    await base.requete('INSERT INTO decks (compte_id, nom, divinite, empereur, cartes) VALUES ($1, \'d\', \'filitus\', NULL, $2)', [a!.id, JSON.stringify([{ id: ancien, n: 2 }, { id: 'filitus-egide', n: 1 }])]);
    await base.requete('INSERT INTO sauvegardes (compte_id, nom, donnees) VALUES ($1, NULL, $2)', [a!.id, JSON.stringify({ decks: [[ancien]] })]);
    await base.requete('INSERT INTO parties (code, donnees) VALUES (\'ABC\', $1)', [JSON.stringify({ cartes: [ancien, ancien] })]);
    await migrer(base);
    const nouveau = 'filitus-soeur-des-feuilles';
    expect(await base.requete('SELECT carte, normal FROM collection ORDER BY carte')).toEqual([{ carte: 'filitus-egide', normal: 1 }, { carte: nouveau, normal: 2 }]);
    expect((await base.requete<{ cartes: unknown }>('SELECT cartes FROM decks'))[0]!.cartes).toEqual([{ id: nouveau, n: 2 }, { id: 'filitus-egide', n: 1 }]);
    expect((await base.requete<{ donnees: unknown }>('SELECT donnees FROM sauvegardes'))[0]!.donnees).toEqual({ decks: [[nouveau]] });
    expect((await base.requete<{ donnees: unknown }>('SELECT donnees FROM parties'))[0]!.donnees).toEqual({ cartes: [nouveau, nouveau] });
  });

  it('applique le schéma une seule fois', async () => {
    await migrer(sql);
    expect(await sql.requete('SELECT version FROM schema_version')).toEqual([{ version: MIGRATIONS.length }]);
  });
});

describe('Collection des joueurs', () => {
  it('est vide avant le choix du deck de départ, puis reçoit toutes ses cartes, une seule fois', async () => {
    expect((await navigateur('10.9.0.9').appel('/api/collection')).statut).toBe(401);
    const { n } = await compteConfirme('collection');
    expect((await n.appel('/api/collection')).corps).toEqual({ deckDepart: null, accesComplet: false, cartes: {} });
    expect((await n.appel('/api/collection/depart', { deck: 'inconnu' })).statut).toBe(400);
    const dep = DECKS_DEPART[1]!;
    const r = await n.appel('/api/collection/depart', { deck: dep.id });
    expect(r.statut).toBe(200);
    expect(r.corps.deckDepart).toBe(dep.id);
    for (const c of dep.cartes) expect(r.corps.cartes[c.id]).toEqual({ normal: c.n, foil: false, fullArt: false, fullArtFoil: false });
    // Et l'Empereur du deck (plus d'Empereur offert à tous depuis le 13/12/2026).
    expect(r.corps.cartes[dep.empereur!]).toEqual({ normal: 1, foil: false, fullArt: false, fullArtFoil: false });
    expect(Object.keys(r.corps.cartes)).toHaveLength(dep.cartes.length + 1);
    expect((await n.appel('/api/collection/depart', { deck: DECKS_DEPART[2]!.id })).statut).toBe(409);
  });

  it('ne laisse jouer que les cartes possédées', async () => {
    const dep = DECKS_DEPART[0]!;
    const { n } = await compteConfirme('limite', dep.id);
    const autre = DECKS_DEPART.find((d) => d.cartes.some((c) => !dep.cartes.some((x) => x.id === c.id)))!;
    const refus = await n.appel('/api/parties', { deck: { depart: autre.id } });
    expect(refus.statut).toBe(403);
    expect(refus.corps.raison).toBe('cartes_manquantes');
    expect(refus.corps.erreur).toMatch(/Il vous manque \d+ × /);
    // Une liste de cartes envoyée par la page n'est plus lue : c'est le deck de départ du joueur qui est pris.
    const libre = await n.appel('/api/parties', { deck: { cartes: ['hera-guerrier'], divinite: 'hera', libre: true } });
    expect(libre.statut).toBe(201);
    const recus: Message[] = [];
    parties.abonner(libre.corps.code, { joueur: 0, envoyer: (m) => recus.push(m) })();
    expect(recus[0]!.vue.options.decksConstruits![0]).toMatchObject({ nom: dep.nom, ref: `depart:${dep.id}` });
    expect(recus[0]!.vue.construits.piles[0]).toBe(TAILLE_DECK);
    // Au salon aussi.
    const creee = await n.appel('/api/parties', {});
    expect((await n.appel(`/api/parties/${creee.corps.code}/deck`, { jeton: creee.corps.jeton, deck: { depart: autre.id } })).statut).toBe(403);
  });

  it('le code testeur donne toutes les cartes ; un mauvais code est refusé, et les essais sont limités', async () => {
    const { n } = await compteConfirme('testeur');
    expect((await n.appel('/api/collection/code', { code: 'mauvais' })).statut).toBe(403);
    const r = await n.appel('/api/collection/code', { code: ` ${CODE} ` });
    expect(r.statut).toBe(200);
    expect(r.corps.accesComplet).toBe(true);
    expect(Object.keys(r.corps.cartes)).toHaveLength(CARTES_COLLECTION.length);
    for (const id of CARTES_COLLECTION) expect(r.corps.cartes[id].normal).toBe(limiteExemplaires(id));
    // Sans deck de départ, un testeur joue le premier ; il peut prendre n'importe lequel.
    expect((await n.appel('/api/parties', {})).statut).toBe(201);
    expect((await n.appel('/api/parties', { deck: { depart: DECKS_DEPART[5]!.id } })).statut).toBe(201);
    const { n: m } = await compteConfirme('devine');
    const statuts: number[] = [];
    for (let i = 0; i < 6; i++) statuts.push((await m.appel('/api/collection/code', { code: `essai-${i}` })).statut);
    expect(statuts.slice(0, 5)).toEqual([403, 403, 403, 403, 403]);
    expect(statuts[5]).toBe(429);
  });

  it('un exemplaire au-delà de la limite arrive en foil, puis full art, puis full art foil, puis plus rien', async () => {
    const { n, pseudo } = await compteConfirme('foil', DECKS_DEPART[0]!.id);
    const [{ id }] = await sql.requete<{ id: number }>('SELECT id FROM comptes WHERE pseudo = $1', [pseudo]);
    const commune = DECKS_DEPART[0]!.cartes.find((c) => limiteExemplaires(c.id) === 3 && c.n === 3)!.id;
    const versions = (await collections.ajouter(id!, [commune, commune, commune, commune])).map((x) => x.version);
    expect(versions).toEqual(['foil', 'full_art', 'full_art_foil', null]);
    expect((await n.appel('/api/collection')).corps.cartes[commune]).toEqual({ normal: 3, foil: true, fullArt: true, fullArtFoil: true });
  });
});

describe('Decks du joueur (étape 5)', () => {
  /** Une liste de 40 cartes tirée d'un deck de départ. */
  const listeDe = (i: number) => {
    const d = DECKS_DEPART[i]!;
    return { nom: `Copie de ${d.nom}`, empereur: d.empereur!, cartes: Object.fromEntries(d.cartes.map((c) => [c.id, c.n])) };
  };

  it('garde 6 decks au plus sur le compte, les modifie et les supprime ; un autre compte ne les voit pas', async () => {
    expect((await navigateur('10.11.0.9').appel('/api/decks')).statut).toBe(401);
    const { n } = await compteConfirme('deckeur', DECKS_DEPART[0]!.id);
    expect((await n.appel('/api/decks')).corps).toEqual({ decks: [] });
    const ids: number[] = [];
    for (let i = 0; i < DECKS_MAX; i++) {
      const r = await n.appel('/api/decks', { nom: `Deck ${i}`, empereur: null, cartes: {} });
      expect(r.statut).toBe(201);
      ids.push(r.corps.id);
    }
    const septieme = await n.appel('/api/decks', { nom: 'De trop', empereur: null, cartes: {} });
    expect(septieme.statut).toBe(409);
    expect(septieme.corps.raison).toBe('decks_max');
    const modifie = await n.appel(`/api/decks/${ids[0]}`, listeDe(0));
    expect(modifie.statut).toBe(200);
    expect(modifie.corps).toMatchObject(listeDe(0));
    expect((await n.appel(`/api/decks/${ids[1]}/supprimer`, {})).statut).toBe(200);
    const { decks } = (await n.appel('/api/decks')).corps;
    expect(decks).toHaveLength(DECKS_MAX - 1);
    expect(decks[0]).toMatchObject({ id: ids[0], nom: listeDe(0).nom });
    // Un autre compte ne peut ni lire ni modifier ces decks.
    const { n: autre } = await compteConfirme('voisin', DECKS_DEPART[1]!.id);
    expect((await autre.appel('/api/decks')).corps.decks).toEqual([]);
    expect((await autre.appel(`/api/decks/${ids[0]}`, listeDe(1))).statut).toBe(404);
    expect((await autre.appel('/api/parties', { deck: { mien: ids[0] } })).statut).toBe(404);
  });

  it('refuse un deck de plus de 60 cartes, un exemplaire de trop, une carte inconnue ou Récompense ; garde un deck trop grand le temps de le réduire', async () => {
    const { n } = await compteConfirme('regles', DECKS_DEPART[0]!.id);
    const l = listeDe(0);
    const commune = Object.keys(l.cartes).find((id) => maxDansDeck(id) === 3 && l.cartes[id] === 3)!;
    const autre = CARTES_COLLECTION.find((id) => !(id in l.cartes) && maxDansDeck(id) >= 1)!;
    // 41 cartes : enregistré (un deck de 60 d'avant le 15/12/2026 doit pouvoir se réduire carte par carte), mais grisé.
    const trop = await n.appel('/api/decks', { ...l, cartes: { ...l.cartes, [autre]: 1 } });
    expect(trop.statut).toBe(201);
    expect(etatDeck(trop.corps as ListeDeck, null)).toMatchObject({ total: 41, jouable: false, raison: '41 cartes sur 40 : retirez-en 1' });
    // Au-delà de LISTE_MAX (60) : refusé.
    const deux = { ...l, cartes: { ...l.cartes, ...listeDe(1).cartes } };
    expect(LISTE_MAX).toBe(60);
    expect((await n.appel('/api/decks', deux)).corps.erreur).toMatch(/Un deck a 40 cartes \(celui-ci en a 80\)/);
    expect((await n.appel('/api/decks', { ...l, cartes: { ...l.cartes, [commune]: 4 } })).corps.erreur).toMatch(/3 exemplaires au plus/);
    expect((await n.appel('/api/decks', { ...l, cartes: { inconnue: 1 } })).statut).toBe(400);
    expect((await n.appel('/api/decks', { ...l, cartes: { 'recompense-isunis-la-darpha-perdue': 1 } })).statut).toBe(400);
    expect((await n.appel('/api/decks', { ...l, empereur: 'khim-tay-geolier' })).statut).toBe(400);
    expect((await n.appel('/api/decks', { ...l, cartes: { [EMPEREURS[0]!.id]: 1 } })).statut).toBe(400);
  });

  it('enregistre un deck incomplet ou fait de cartes non possédées, mais ne le laisse pas jouer', async () => {
    const { n } = await compteConfirme('joueurdeck', DECKS_DEPART[0]!.id);
    // Le sien, complet : il se joue, et la partie garde d'où il vient.
    const sien = (await n.appel('/api/decks', listeDe(0))).corps;
    const creee = await n.appel('/api/parties', { deck: { mien: sien.id } });
    expect(creee.statut).toBe(201);
    const recus: Message[] = [];
    parties.abonner(creee.corps.code, { joueur: 0, envoyer: (m) => recus.push(m) })();
    expect(recus[0]!.vue.options.decksConstruits![0]).toMatchObject({ nom: sien.nom, ref: `mien:${sien.id}` });
    // Incomplet : enregistré, refusé en partie.
    const court = (await n.appel('/api/decks', { ...listeDe(0), cartes: { [Object.keys(listeDe(0).cartes)[0]!]: 1 } })).corps;
    const refus = await n.appel('/api/parties', { deck: { mien: court.id } });
    expect(refus.statut).toBe(400);
    expect(refus.corps.raison).toBe('deck_incomplet');
    expect(refus.corps.erreur).toMatch(/1 carte sur 40/);
    // Copié sans en avoir les cartes : enregistré, refusé en partie (cartes manquantes), au salon aussi.
    const autreDepart = DECKS_DEPART.findIndex((d) => d.cartes.some((c) => !DECKS_DEPART[0]!.cartes.some((x) => x.id === c.id)));
    const copie = (await n.appel('/api/decks', listeDe(autreDepart))).corps;
    expect(Object.keys(copie.cartes)).toHaveLength(DECKS_DEPART[autreDepart]!.cartes.length);
    const manque = await n.appel('/api/parties', { deck: { mien: copie.id } });
    expect(manque.statut).toBe(403);
    expect(manque.corps.raison).toBe('cartes_manquantes');
    expect((await n.appel(`/api/parties/${creee.corps.code}/deck`, { jeton: creee.corps.jeton, deck: { mien: copie.id } })).statut).toBe(403);
  });

  it('les règles des decks et les codes de deck (copier, coller une liste)', async () => {
    const l = listeDe(2);
    expect(etatDeck(l, null)).toMatchObject({ total: 40, jouable: true, raison: null });
    expect(etatDeck({ ...l, cartes: {} }, null)).toMatchObject({ total: 0, jouable: false, raison: '0 carte sur 40' });
    expect(etatDeck(l, {})).toMatchObject({ manque: 40, jouable: false, raison: 'il vous manque 40 cartes et son Empereur' });
    expect(etatDeck({ ...l, empereur: null }, null)).toMatchObject({ jouable: false, raison: 'choisissez son Empereur' });
    // Plus d'Empereur offert à tous : il faut le posséder.
    expect(etatDeck(l, collectionComplete())).toMatchObject({ jouable: true, empereurManquant: false });
    expect(etatDeck(l, {}).empereurManquant).toBe(true);
    const sansEmpereur = Object.fromEntries(Object.entries(collectionComplete()).filter(([id]) => id !== l.empereur));
    expect(etatDeck(l, sansEmpereur)).toMatchObject({ jouable: false, raison: 'il vous manque son Empereur' });
    const code = await codeDeck(l);
    expect(code).toMatch(/^ERASER1[A-Za-z0-9_-]+$/);
    expect(await lireCodeDeck(`  ${code.slice(0, 30)}\n${code.slice(30)} `)).toEqual({ liste: lireListe(l), ecartees: 0 });
    await expect(lireCodeDeck('bonjour')).rejects.toThrow(/code de deck ERASER/);
    await expect(lireCodeDeck('ERASER1abc')).rejects.toThrow(/abîmé/);
    expect(TAILLE_DECK).toBe(40);
    // Un code de deck de 60 cartes (d'avant le 15/12/2026) se colle en entier, grisé jusqu'à ce qu'on le réduise.
    const ancien = { ...l, cartes: { ...l.cartes } };
    for (const [id, nb] of Object.entries(listeDe(3).cartes)) { if (totalListe(ancien) >= 60) break; ancien.cartes[id] = Math.min(nb, 60 - totalListe(ancien)); }
    const relu = (await lireCodeDeck(await codeDeck(ancien))).liste;
    expect(etatDeck(relu, null)).toMatchObject({ total: 60, jouable: false, raison: '60 cartes sur 40 : retirez-en 20' });
  });
});

describe('Rien n\'est gardé dans le navigateur (étape 5)', () => {
  it('« Jouer seul » : la partie en cours et les points de sauvegarde sont sur le compte', async () => {
    expect((await navigateur('10.12.0.9').appel('/api/seul')).statut).toBe(401);
    const { n } = await compteConfirme('solitaire', DECKS_DEPART[0]!.id);
    expect((await n.appel('/api/seul')).corps).toEqual({ enCours: null, points: [] });
    const donnees = { graine: 42, options: { bacASable: true }, actions: [{ type: 'finir_tour', joueur: 0 }] };
    expect((await n.appel('/api/seul/en-cours', { donnees })).statut).toBe(200);
    expect((await n.appel('/api/seul/en-cours', { donnees: { ...donnees, actions: [] } })).statut).toBe(200);
    expect((await n.appel('/api/seul')).corps.enCours).toEqual({ ...donnees, actions: [] });
    expect((await n.appel('/api/seul/en-cours', { donnees: { graine: 'x' } })).statut).toBe(400);
    const point = await n.appel('/api/seul/points', { nom: 'Avant le combat', donnees });
    expect(point.statut).toBe(201);
    expect(point.corps).toMatchObject({ nom: 'Avant le combat', actions: 1 });
    expect((await n.appel(`/api/seul/points/${point.corps.id}`)).corps).toEqual({ donnees });
    const { n: autre } = await compteConfirme('curieux', DECKS_DEPART[0]!.id);
    expect((await autre.appel(`/api/seul/points/${point.corps.id}`)).statut).toBe(404);
    expect((await n.appel(`/api/seul/points/${point.corps.id}/supprimer`, {})).statut).toBe(200);
    expect((await n.appel('/api/seul/en-cours', { donnees: null })).statut).toBe(200);
    expect((await n.appel('/api/seul')).corps).toEqual({ enCours: null, points: [] });
  });

  it('les parties en cours du compte se retrouvent depuis un autre appareil, avec le même siège', async () => {
    const a = await compteConfirme('nomade', DECKS_DEPART[0]!.id);
    const b = await compteConfirme('hotesse', DECKS_DEPART[1]!.id);
    const creee = (await b.n.appel('/api/parties', {})).corps;
    const rejointe = (await a.n.appel(`/api/parties/${creee.code}/rejoindre`, {})).corps;
    // Un deuxième appareil du même compte.
    const ailleurs = navigateur('10.12.0.50');
    expect((await ailleurs.appel('/api/compte/connexion', { identifiant: a.pseudo, motDePasse: 'motdepasse1' })).statut).toBe(200);
    const { parties: liste } = (await ailleurs.appel('/api/parties')).corps;
    expect(liste).toHaveLength(1);
    expect(liste[0]).toMatchObject({ code: creee.code, jeton: rejointe.jeton, joueur: 1, adversaire: b.pseudo, commencee: false });
    // Rejoindre de nouveau rend le même siège, sans prendre la place d'un spectateur.
    expect((await ailleurs.appel(`/api/parties/${creee.code}/rejoindre`, {})).corps).toMatchObject({ jeton: rejointe.jeton, joueur: 1 });
    expect((await b.n.appel('/api/parties')).corps.parties.map((p: { code: string }) => p.code)).toContain(creee.code);
  });

  it('le lien de confirmation d\'une inscription faite depuis une invitation ramène à la partie', async () => {
    const n = navigateur('10.12.0.60');
    expect((await n.appel('/api/compte/inscription', { pseudo: 'Invitee', email: 'invitee@exemple.fr', motDePasse: 'motdepasse1', partie: 'ab12cd' })).statut).toBe(201);
    const c = [...courrier.envoyes].reverse().find((x) => x.a === 'invitee@exemple.fr')!;
    expect(new URL(c.lien.url).searchParams.get('partie')).toBe('AB12CD');
    expect((await navigateur('10.12.0.61').appel('/api/compte/inscription', { pseudo: 'Pirate', email: 'p@exemple.fr', motDePasse: 'motdepasse1', partie: '"><script>' })).statut).toBe(201);
    const d = [...courrier.envoyes].reverse().find((x) => x.a === 'p@exemple.fr')!;
    expect(new URL(d.lien.url).searchParams.get('partie')).toBeNull();
  });

  it('n\'accepte à la création d\'une partie que les options réglables', async () => {
    const { n } = await compteConfirme('regleur', DECKS_DEPART[0]!.id);
    expect((await n.appel('/api/parties', { options: { tailleDeck: { min: 1, max: 1 } } })).statut).toBe(400);
    expect((await n.appel('/api/parties', { options: { bacASable: true, chronoSecondes: 120 } })).statut).toBe(201);
    // L'ancien mode « Beta test » (devenu les règles du jeu le 17/12/2026) : une page restée ouverte l'envoie encore, il est ignoré.
    expect((await n.appel('/api/parties', { options: { modeJeu: 'beta' } })).statut).toBe(201);
  });
});

describe('Boutique : écus, paquets, gains (étape 6)', () => {
  const idDe = async (pseudo: string) => (await sql.requete<{ id: number }>('SELECT id FROM comptes WHERE pseudo = $1', [pseudo]))[0]!.id;

  it('offre le cadeau de départ une seule fois, après le choix du deck de départ', async () => {
    const { n } = await compteConfirme('cadeau');
    expect((await n.appel('/api/boutique')).corps.aOuvrir).toEqual([]);
    await n.appel('/api/collection/depart', { deck: DECKS_DEPART[0]!.id });
    const b = (await n.appel('/api/boutique')).corps;
    expect(b.aOuvrir).toHaveLength(paquetsDuCadeau().length);
    expect(b.aOuvrir.every((p: { origine: string }) => p.origine === 'cadeau')).toBe(true);
    expect((await n.appel('/api/boutique')).corps.aOuvrir).toHaveLength(paquetsDuCadeau().length);
    expect(b.ecus).toBe(0);
    expect(b.paquets.map((p: { id: string }) => p.id)).toEqual(REGLES_PAQUETS.paquets.map((p) => p.id));
  });

  it('un paquet de divinité offert se choisit à l\'ouverture : sa divinité est demandée, puis toutes ses cartes en viennent', async () => {
    const { n } = await compteConfirme('cadeau-divin', DECKS_DEPART[1]!.id);
    const b = (await n.appel('/api/boutique')).corps;
    const divins = REGLES_PAQUETS.paquets.filter((p) => p.divinite).map((p) => p.id);
    const paquet = b.aOuvrir.find((p: { type: string; divinite: string | null }) => divins.includes(p.type) && !p.divinite);
    if (!paquet) return; // le cadeau du moment n'a pas de paquet de divinité
    const sans = await n.appel('/api/boutique/ouvrir', { id: paquet.id });
    expect(sans.statut).toBe(400);
    expect(sans.corps.raison).toBe('divinite_a_choisir');
    expect((await n.appel('/api/boutique/ouvrir', { id: paquet.id, divinite: 'universelles' })).statut).toBe(400);
    const r = await n.appel('/api/boutique/ouvrir', { id: paquet.id, divinite: 'renanda' });
    expect(r.statut).toBe(200);
    expect(r.corps.nom).toMatch(/Renanda/);
    for (const c of r.corps.cartes) expect(MODELES.get(c.id)!.deck).toBe('renanda');
    expect(r.corps.boutique.aOuvrir.some((p: { id: number }) => p.id === paquet.id)).toBe(false);
  });

  it('refuse un achat sans assez d\'écus, débite le prix et crée les paquets', async () => {
    const { n, pseudo } = await compteConfirme('acheteur', DECKS_DEPART[2]!.id);
    const melange = REGLES_PAQUETS.paquets.find((p) => !p.divinite)!;
    const divin = REGLES_PAQUETS.paquets.find((p) => p.divinite)!;
    const refus = await n.appel('/api/boutique/acheter', { paquet: melange.id });
    expect(refus.statut).toBe(402);
    expect(refus.corps.raison).toBe('ecus_insuffisants');
    await sql.requete('UPDATE comptes SET ecus = $2 WHERE id = $1', [await idDe(pseudo), melange.prix * 2 + divin.prix]);
    expect((await n.appel('/api/boutique/acheter', { paquet: 'inconnu' })).statut).toBe(400);
    expect((await n.appel('/api/boutique/acheter', { paquet: divin.id })).statut).toBe(400); // divinité manquante
    expect((await n.appel('/api/boutique/acheter', { paquet: melange.id, nombre: 11 })).statut).toBe(400);
    const r = await n.appel('/api/boutique/acheter', { paquet: melange.id, nombre: 2 });
    expect(r.statut).toBe(200);
    expect(r.corps.ecus).toBe(divin.prix);
    const d = await n.appel('/api/boutique/acheter', { paquet: divin.id, divinite: 'hera' });
    expect(d.corps.ecus).toBe(0);
    const achetes = d.corps.aOuvrir.filter((p: { origine: string }) => p.origine === 'achat');
    expect(achetes.map((p: { type: string }) => p.type)).toEqual([melange.id, melange.id, divin.id]);
    expect(achetes[2].nom).toMatch(/Héra/);
  });

  it('ouvre un paquet une seule fois et ajoute ses cartes à la collection', async () => {
    const { n } = await compteConfirme('ouvreur', DECKS_DEPART[3]!.id);
    const avant = (await n.appel('/api/collection')).corps.cartes as Record<string, { normal: number }>;
    const [paquet] = (await n.appel('/api/boutique')).corps.aOuvrir;
    const r = await n.appel('/api/boutique/ouvrir', { id: paquet.id, divinite: 'hera' }); // divinite : si c'est un paquet de divinité offert
    expect(r.statut).toBe(200);
    const type = REGLES_PAQUETS.paquets.find((p) => p.id === paquet.type)!;
    expect(r.corps.cartes).toHaveLength(type.cartes);
    const apres = r.corps.collection.cartes as Record<string, { normal: number }>;
    let gagnees = 0;
    for (const c of r.corps.cartes) {
      expect(MODELES.get(c.id)?.recompense).toBe(false);
      gagnees += (apres[c.id]?.normal ?? 0) > (avant[c.id]?.normal ?? 0) ? 1 : 0;
    }
    expect(gagnees).toBeGreaterThan(0);
    expect(r.corps.boutique.aOuvrir.some((p: { id: number }) => p.id === paquet.id)).toBe(false);
    expect((await n.appel('/api/boutique/ouvrir', { id: paquet.id })).statut).toBe(404);
    const autre = await compteConfirme('voleur', DECKS_DEPART[3]!.id);
    const [sien] = (await autre.n.appel('/api/boutique')).corps.aOuvrir;
    expect((await n.appel('/api/boutique/ouvrir', { id: sien.id })).statut).toBe(404);
  });

  it('donne les gains d\'une partie en ligne terminée, une seule fois, dans la limite du jour', async () => {
    const a = await compteConfirme('gagnant', DECKS_DEPART[0]!.id);
    const b = await compteConfirme('perdant', DECKS_DEPART[1]!.id);
    const ia = await idDe(a.pseudo);
    const ib = await idDe(b.pseudo);
    // Sans limite contre le même adversaire : ce test-ci compte la limite du jour (l'autre est essayée plus bas).
    const g = { ...REGLES_PAQUETS.gains, parties_par_adversaire_par_jour: 10_000 };
    const boutique = new Boutique(sql, collections, { ...REGLES_PAQUETS, gains: g });
    const fin = (n: number, o: Partial<FinDePartie> = {}): FinDePartie =>
      ({ cle: `P${n}:x`, code: `P${n}`, comptes: [ia, ib], vainqueur: 0, tours: g.tours_minimum, bacASable: false, trouvee: false, ...o });
    await boutique.recompenser(fin(1));
    await boutique.recompenser(fin(1)); // comptée une seule fois
    const ga = (await a.n.appel('/api/boutique/gain?partie=P1')).corps;
    expect(ga.gain.montant).toBe(g.victoire + g.premiere_victoire_du_jour);
    expect(ga.ecus).toBe(g.victoire + g.premiere_victoire_du_jour);
    expect((await b.n.appel('/api/boutique/gain?partie=p1')).corps.gain).toMatchObject({ issue: 'defaite', montant: g.defaite });
    await boutique.recompenser(fin(2));
    expect((await a.n.appel('/api/boutique/gain?partie=P2')).corps.gain.montant).toBe(g.victoire);
    await boutique.recompenser(fin(3, { vainqueur: null }));
    expect((await b.n.appel('/api/boutique/gain?partie=P3')).corps.gain).toMatchObject({ issue: 'nulle', montant: g.nulle });
    await boutique.recompenser(fin(4, { tours: g.tours_minimum - 1 }));
    expect((await a.n.appel('/api/boutique/gain?partie=P4')).corps.gain.montant).toBe(0);
    await boutique.recompenser(fin(5, { bacASable: true }));
    expect((await a.n.appel('/api/boutique/gain?partie=P5')).corps.gain.detail[0].raison).toMatch(/bac à sable/);
    for (let i = 6; i < 6 + g.parties_par_jour; i++) await boutique.recompenser(fin(i));
    const derniere = (await a.n.appel(`/api/boutique/gain?partie=P${5 + g.parties_par_jour}`)).corps.gain;
    expect(derniere.montant).toBe(0);
    expect(derniere.detail[0].raison).toMatch(/limite/);
    expect((await a.n.appel('/api/boutique')).corps.jour).toEqual({ parties: g.parties_par_jour, victoire: true });
  });

  it('contre le même adversaire, les parties récompensées du jour sont limitées ; un autre adversaire rapporte encore', async () => {
    const a = await compteConfirme('rival', DECKS_DEPART[0]!.id);
    const b = await compteConfirme('rivale', DECKS_DEPART[1]!.id);
    const c = await compteConfirme('tiers', DECKS_DEPART[2]!.id);
    const [ia, ib, ic] = [await idDe(a.pseudo), await idDe(b.pseudo), await idDe(c.pseudo)];
    const n = REGLES_PAQUETS.gains.parties_par_adversaire_par_jour;
    const fin = (code: string, comptes: [number, number]): FinDePartie =>
      ({ cle: `${code}:x`, code, comptes, vainqueur: 1, tours: REGLES_PAQUETS.gains.tours_minimum, bacASable: false, trouvee: true });
    for (let i = 0; i <= n; i++) await boutique.recompenser(fin(`RIV${i}`, [ia, ib]));
    const gainB = async (code: string) => (await b.n.appel(`/api/boutique/gain?partie=${code}`)).corps.gain;
    expect((await gainB(`RIV${n - 1}`)).montant).toBeGreaterThan(0);
    const borne = await gainB(`RIV${n}`);
    expect(borne.montant).toBe(0);
    expect(borne.detail[0].raison).toMatch(/même adversaire/);
    await boutique.recompenser(fin('RIVT', [ic, ib]));
    expect((await gainB('RIVT')).montant).toBeGreaterThan(0);
  });

  it('deux comptes ouverts sur le même navigateur ne gagnent rien l\'un contre l\'autre', async () => {
    // Le serveur donne un identifiant au navigateur, et le note pour le compte qui s'y connecte.
    const premier = await fetch(`${adresse}/api/compte`);
    const pose = premier.headers.getSetCookie().find((c) => c.startsWith('eraser_appareil='))!;
    expect(pose).toMatch(/^eraser_appareil=[0-9a-f]{32}; Path=\/; HttpOnly; SameSite=Lax; Max-Age=\d+/);
    const appareil = pose.split(';')[0]!.split('=')[1]!;
    const a = await compteConfirme('jumeau', DECKS_DEPART[0]!.id);
    const b = await compteConfirme('jumelle', DECKS_DEPART[1]!.id);
    const c = await compteConfirme('voisin', DECKS_DEPART[2]!.id);
    const [ia, ib, ic] = [await idDe(a.pseudo), await idDe(b.pseudo), await idDe(c.pseudo)];
    for (const n of [a.n, b.n]) {
      const r = await fetch(`${adresse}/api/boutique`, { headers: { Cookie: `eraser_session=${n.session}; eraser_appareil=${appareil}` } });
      expect(r.status).toBe(200);
      // Un navigateur qui a déjà son identifiant n'en reçoit pas d'autre.
      expect(r.headers.getSetCookie().some((x) => x.startsWith('eraser_appareil='))).toBe(false);
    }
    expect((await sql.requete('SELECT compte_id FROM appareils WHERE compte_id = ANY($1)', [[ia, ib]])).length).toBe(2);
    const fin = (code: string, comptes: [number, number]): FinDePartie =>
      ({ cle: `${code}:x`, code, comptes, vainqueur: 0, tours: REGLES_PAQUETS.gains.tours_minimum, bacASable: false, trouvee: true });
    await boutique.recompenser(fin('JUM1', [ia, ib]));
    const g = (await a.n.appel('/api/boutique/gain?partie=JUM1')).corps.gain;
    expect(g.montant).toBe(0);
    expect(g.detail[0].raison).toMatch(/même appareil/);
    expect((await b.n.appel('/api/boutique/gain?partie=JUM1')).corps.gain.montant).toBe(0);
    // Contre un compte ouvert ailleurs, le gain est normal.
    await boutique.recompenser(fin('JUM2', [ia, ic]));
    expect((await a.n.appel('/api/boutique/gain?partie=JUM2')).corps.gain.montant).toBeGreaterThan(0);
    // La connexion (qui pose aussi le cookie de session) garde l'identifiant du navigateur.
    const r = await fetch(`${adresse}/api/compte/connexion`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '10.9.9.9' }, body: JSON.stringify({ identifiant: c.pseudo, motDePasse: 'motdepasse1' }) });
    const noms = r.headers.getSetCookie().map((x) => x.split('=')[0]);
    expect(noms).toContain('eraser_appareil');
    expect(r.status).toBe(200);
    expect(noms).toContain('eraser_session');
  });

  /** La base, dont les transactions échouent à la n-ième requête qui commence par `debut` (pour simuler un arrêt au milieu). */
  const enPanne = (debut: string, n = 1): Sql => ({
    ...sql,
    requete: sql.requete.bind(sql),
    transaction: (f) => sql.transaction((tx) => {
      let vues = 0;
      return f({ requete: async (texte, valeurs) => {
        if (texte.trimStart().startsWith(debut) && ++vues === n) throw new Error('panne simulée');
        return tx.requete(texte, valeurs);
      } } as typeof tx);
    }),
  });

  it('une transaction échouée n\'écrit rien', async () => {
    const { pseudo } = await compteConfirme('annule');
    const id = await idDe(pseudo);
    await expect(sql.transaction(async (tx) => {
      await tx.requete('UPDATE comptes SET ecus = 999 WHERE id = $1', [id]);
      throw new Error('arrêt');
    })).rejects.toThrow('arrêt');
    expect((await sql.requete<{ ecus: number }>('SELECT ecus FROM comptes WHERE id = $1', [id]))[0]!.ecus).toBe(0);
    expect(await sql.transaction(async (tx) => (await tx.requete<{ n: number }>('SELECT 41 + 1 AS n'))[0]!.n)).toBe(42);
  });

  it('achat, ouverture et gain : une panne au milieu ne débite rien, n\'ouvre rien et ne donne rien', async () => {
    const { n, pseudo } = await compteConfirme('panne', DECKS_DEPART[4]!.id);
    const id = await idDe(pseudo);
    const melange = REGLES_PAQUETS.paquets.find((p) => !p.divinite)!;
    await sql.requete('UPDATE comptes SET ecus = $2 WHERE id = $1', [id, melange.prix * 3]);
    const paquetsDe = async () => (await sql.requete('SELECT id FROM paquets WHERE compte_id = $1 AND ouvert_le IS NULL', [id])).length;
    const avantPaquets = await paquetsDe();
    // Achat de 3 paquets : le 2e n'est pas créé. Ni débit ni paquet.
    await expect(new Boutique(enPanne('INSERT INTO paquets', 2), collections).acheter(id, { paquet: melange.id, nombre: 3 })).rejects.toThrow('panne');
    expect((await sql.requete<{ ecus: number }>('SELECT ecus FROM comptes WHERE id = $1', [id]))[0]!.ecus).toBe(melange.prix * 3);
    expect(await paquetsDe()).toBe(avantPaquets);
    // Ouverture : les cartes ne s'écrivent pas. Le paquet reste à ouvrir, la collection ne change pas.
    const vue = await boutique.acheter(id, { paquet: melange.id });
    const paquet = vue.aOuvrir.at(-1)!;
    const avant = JSON.stringify((await collections.lire(id)).cartes);
    await expect(new Boutique(enPanne('INSERT INTO collection'), collections).ouvrir(id, paquet.id)).rejects.toThrow('panne');
    expect((await boutique.lire(id)).aOuvrir.some((p) => p.id === paquet.id)).toBe(true);
    expect(JSON.stringify((await collections.lire(id)).cartes)).toBe(avant);
    expect((await n.appel('/api/boutique/ouvrir', { id: paquet.id })).statut).toBe(200);
    // Gain : les écus ne sont pas versés, et la partie n'est pas notée comme récompensée (elle le sera la fois suivante).
    const b = await compteConfirme('panne-b', DECKS_DEPART[5]!.id);
    const fin: FinDePartie = { cle: 'PANNE:x', code: 'PANNE', comptes: [id, await idDe(b.pseudo)], vainqueur: 0, tours: REGLES_PAQUETS.gains.tours_minimum, bacASable: false, trouvee: false };
    const ecusAvant = (await sql.requete<{ ecus: number }>('SELECT ecus FROM comptes WHERE id = $1', [id]))[0]!.ecus;
    await expect(new Boutique(enPanne('UPDATE comptes'), collections).recompenser(fin)).rejects.toThrow('panne');
    expect((await sql.requete('SELECT id FROM gains WHERE compte_id = $1 AND partie = $2', [id, fin.cle])).length).toBe(0);
    await boutique.recompenser(fin);
    expect((await sql.requete<{ ecus: number }>('SELECT ecus FROM comptes WHERE id = $1', [id]))[0]!.ecus).toBeGreaterThan(ecusAvant);
  });

  it('le choix du deck de départ et ses cartes vont ensemble', async () => {
    const { pseudo } = await compteConfirme('depart-panne');
    const id = await idDe(pseudo);
    await expect(new Collections(enPanne('INSERT INTO collection'), CODE).choisirDepart(id, DECKS_DEPART[0]!.id)).rejects.toThrow('panne');
    expect((await collections.lire(id)).deckDepart).toBeNull();
    expect((await collections.choisirDepart(id, DECKS_DEPART[0]!.id)).deckDepart).toBe(DECKS_DEPART[0]!.id);
  });

  it('le serveur de parties signale la fin d\'une partie à la boutique', async () => {
    const a = await compteConfirme('fin', DECKS_DEPART[0]!.id);
    const b = await compteConfirme('fine', DECKS_DEPART[1]!.id);
    const creee = await a.n.appel('/api/parties', {});
    await b.n.appel(`/api/parties/${creee.corps.code}/rejoindre`, {});
    const p = (parties as unknown as { parties: Map<string, { etat: { resultat: unknown; tour: number } }> }).parties.get(creee.corps.code)!;
    p.etat = { ...p.etat, resultat: { vainqueur: 1, raison: 'test' }, tour: 40 };
    (parties as unknown as { signalerFin(p: unknown): void }).signalerFin(p);
    await vi.waitFor(async () => expect((await b.n.appel(`/api/boutique/gain?partie=${creee.corps.code}`)).corps.gain?.issue).toBe('victoire'));
    expect((await a.n.appel(`/api/boutique/gain?partie=${creee.corps.code}`)).corps.gain.montant).toBe(REGLES_PAQUETS.gains.defaite);
  });
});

describe('Mise en relation (étape 7) : file amicale, profils, discussion', () => {
  const PARTIES = () => (parties as unknown as { parties: Map<string, { etat: { resultat: unknown; tour: number; options: { chronoSecondes: number | null; bacASable?: boolean } }; trouvee: boolean }> }).parties;

  it('forme une partie entre deux joueurs de la file, avec chrono imposé et sans bac à sable', async () => {
    const a = await compteConfirme('file', DECKS_DEPART[0]!.id);
    const b = await compteConfirme('fila', DECKS_DEPART[1]!.id);
    expect((await a.n.appel('/api/file')).corps).toEqual({ statut: 'absent' });
    expect((await a.n.appel('/api/file/entrer', { deck: { depart: DECKS_DEPART[0]!.id }, mode: 'classee' })).statut).toBe(400);
    const ea = await a.n.appel('/api/file/entrer', { deck: { depart: DECKS_DEPART[0]!.id }, mode: 'amicale' });
    expect(ea.corps.statut).toBe('recherche');
    // Un compte seul dans la file attend : jamais contre lui-même, même s'il entre deux fois.
    expect((await a.n.appel('/api/file/entrer', { deck: { depart: DECKS_DEPART[0]!.id } })).corps.statut).toBe('recherche');
    expect(file.taille).toBe(1);
    const eb = await b.n.appel('/api/file/entrer', { deck: { depart: DECKS_DEPART[1]!.id } });
    expect(eb.corps).toMatchObject({ statut: 'trouvee', adversaire: { pseudo: a.pseudo, cote: null }, joueur: 1 });
    const ta = (await a.n.appel('/api/file')).corps;
    expect(ta).toMatchObject({ statut: 'trouvee', code: eb.corps.code, joueur: 0, adversaire: { pseudo: b.pseudo, cote: null } });
    expect(ta.dans).toBeGreaterThan(0);
    const p = PARTIES().get(ta.code)!;
    expect(p.trouvee).toBe(true);
    expect(p.etat.options.chronoSecondes).toBe(REGLES_EN_LIGNE.chrono.tour);
    expect(p.etat.options.bacASable).toBe(false);
    // Ni réglages, ni changement de deck, ni annulation.
    expect((await a.n.appel(`/api/parties/${ta.code}/options`, { jeton: ta.jeton, options: { bacASable: true } })).statut).toBe(403);
    expect((await a.n.appel(`/api/parties/${ta.code}/deck`, { jeton: ta.jeton, deck: { depart: DECKS_DEPART[0]!.id } })).statut).toBe(403);
    expect((await a.n.appel(`/api/parties/${ta.code}/annuler`, { jeton: ta.jeton })).statut).toBe(403);
    // La partie est dans « Vos parties en cours » des deux comptes.
    expect((await b.n.appel('/api/parties')).corps.parties.map((x: { code: string }) => x.code)).toContain(ta.code);
    // Quitter la file après coup n'annule pas la partie trouvée.
    await a.n.appel('/api/file/quitter', {});
    expect((await a.n.appel('/api/file')).corps.statut).toBe('trouvee');
  });

  it('un joueur qui quitte la file ou ne donne plus de nouvelles en sort ; le deck est vérifié', async () => {
    const a = await compteConfirme('sortie', DECKS_DEPART[0]!.id);
    expect((await a.n.appel('/api/file/entrer', { deck: { depart: DECKS_DEPART[1]!.id } })).statut).toBe(403);
    await a.n.appel('/api/file/entrer', { deck: { depart: DECKS_DEPART[0]!.id } });
    await a.n.appel('/api/file/quitter', {});
    expect((await a.n.appel('/api/file')).corps.statut).toBe('absent');
    const anonyme = navigateur('10.9.9.9');
    expect((await anonyme.appel('/api/file')).statut).toBe(401);
  });

  it('profil d\'un joueur : parties, victoires, défaites, sans adresse e-mail ; la discussion de la partie', async () => {
    const a = await compteConfirme('profil', DECKS_DEPART[0]!.id);
    const b = await compteConfirme('profile', DECKS_DEPART[1]!.id);
    const creee = await a.n.appel('/api/parties', {});
    const rejoint = await b.n.appel(`/api/parties/${creee.corps.code}/rejoindre`, {});
    // Discussion : les deux joueurs écrivent, un spectateur non ; texte nettoyé, longueur limitée.
    expect((await a.n.appel(`/api/parties/${creee.corps.code}/chat`, { jeton: creee.corps.jeton, texte: '  Bonne   partie !\u0007 ' })).statut).toBe(200);
    expect((await b.n.appel(`/api/parties/${creee.corps.code}/chat`, { jeton: rejoint.corps.jeton, texte: 'x'.repeat(REGLES_EN_LIGNE.discussion.longueur_max + 1) })).statut).toBe(400);
    expect((await b.n.appel(`/api/parties/${creee.corps.code}/chat`, { jeton: rejoint.corps.jeton, texte: '   ' })).statut).toBe(400);
    expect((await b.n.appel(`/api/parties/${creee.corps.code}/chat`, { texte: 'spectateur' })).statut).toBe(400);
    const recus: Message[] = [];
    const fin = parties.abonner(creee.corps.code, { joueur: null, envoyer: (m) => recus.push(m) });
    expect(recus[0]!.chat).toEqual([expect.objectContaining({ joueur: 0, texte: 'Bonne partie !' })]);
    expect((await b.n.appel(`/api/parties/${creee.corps.code}/chat`, { jeton: rejoint.corps.jeton, texte: 'Merci' })).statut).toBe(200);
    expect(recus.at(-1)!.chat).toEqual([expect.objectContaining({ joueur: 1, texte: 'Merci' })]);
    fin();
    // Fin de partie : le résultat va au profil des deux joueurs.
    const p = (parties as unknown as { parties: Map<string, { etat: { resultat: unknown; tour: number } }> }).parties.get(creee.corps.code)!;
    p.etat = { ...p.etat, resultat: { vainqueur: 0, raison: 'test' }, tour: 40 };
    (parties as unknown as { signalerFin(p: unknown): void }).signalerFin(p);
    await vi.waitFor(async () => expect((await b.n.appel(`/api/profil?pseudo=${a.pseudo.toUpperCase()}`)).corps.victoires).toBe(1));
    const pb = (await a.n.appel(`/api/profil?pseudo=${encodeURIComponent(b.pseudo)}`)).corps;
    expect(pb).toMatchObject({ pseudo: b.pseudo, parties: 1, victoires: 0, defaites: 1, nulles: 0, trouvees: 0, cote: null });
    expect(JSON.stringify(pb)).not.toContain('@');
    // Historique : sur sa propre fiche, les Empereurs et les decks ; sur celle d'un autre, jamais.
    expect(pb.historique).toEqual([expect.objectContaining({ issue: 'defaite', adversaire: a.pseudo, ordinateur: null, tours: 20, fin: 'empereur', trouvee: false })]);
    expect(pb.historique[0]).not.toHaveProperty('empereur');
    const soi = (await b.n.appel(`/api/profil?pseudo=${encodeURIComponent(b.pseudo)}`)).corps.historique[0];
    expect(soi.empereur).toBe(DECKS_DEPART[1]!.empereur);
    expect(soi.empereurAdverse).toBe(DECKS_DEPART[0]!.empereur);
    expect(soi.deck).toBe(DECKS_DEPART[1]!.nom);
    expect((await a.n.appel('/api/profil?pseudo=personne-ici')).statut).toBe(404);
    expect((await navigateur('10.9.9.8').appel(`/api/profil?pseudo=${a.pseudo}`)).statut).toBe(401);
  });
});

describe('Parties terminées hors de la mémoire, historique du profil (22/12/2026)', () => {
  const memoire = () => (parties as unknown as { parties: Map<string, unknown> }).parties;

  it('une partie terminée que personne ne regarde quitte la mémoire, et revient quand on la redemande', async () => {
    const a = await compteConfirme('rangee', DECKS_DEPART[0]!.id);
    const b = await compteConfirme('rangeur', DECKS_DEPART[1]!.id);
    const creee = await a.n.appel('/api/parties', {});
    const code = creee.corps.code as string;
    const rejoint = await b.n.appel(`/api/parties/${code}/rejoindre`, {});
    // Une partie en cours ne quitte jamais la mémoire.
    parties.ranger(Date.now() + GARDE_FINIE_MS * 10);
    expect(memoire().has(code)).toBe(true);
    expect((await b.n.appel(`/api/parties/${code}/actions`, { jeton: rejoint.corps.jeton, action: { type: 'abandonner' } })).statut).toBe(200);
    // Terminée, mais regardée : elle reste.
    const recus: Message[] = [];
    const desabonner = parties.abonner(code, { joueur: 0, envoyer: (m) => recus.push(m) });
    parties.ranger(Date.now() + GARDE_FINIE_MS * 10);
    expect(memoire().has(code)).toBe(true);
    desabonner();
    // Juste terminée : elle reste le temps de l'écran de fin.
    parties.ranger();
    expect(memoire().has(code)).toBe(true);
    parties.ranger(Date.now() + GARDE_FINIE_MS + 1000);
    expect(memoire().has(code)).toBe(false);
    // Redemandée (écran de fin rechargé, lien) : elle est relue dans la base, avec son résultat.
    await parties.vider();
    const lue = await a.n.appel(`/api/parties/${code}?jeton=${creee.corps.jeton}`);
    expect(lue.corps).toEqual({ code, joueur: 0 });
    expect(memoire().has(code)).toBe(true);
    const flux: Message[] = [];
    parties.abonner(code, { joueur: 0, envoyer: (m) => flux.push(m) })();
    expect(flux[0]!.vue.resultat?.vainqueur).toBe(0);
    // La revanche marche encore sur une partie relue.
    parties.ranger(Date.now() + GARDE_FINIE_MS + 1000);
    const rev = await a.n.appel(`/api/parties/${code}/revanche`, { jeton: creee.corps.jeton });
    expect(rev.statut).toBe(200);
    parties.ranger(Date.now() + GARDE_FINIE_MS + 1000);
    expect((await b.n.appel(`/api/parties/${code}/revanche`, { jeton: rejoint.corps.jeton })).corps.code).toBe(rev.corps.code);
    // Au redémarrage, les parties terminées ne sont plus chargées ; elles se relisent à la demande.
    await parties.vider();
    const relancees = await Parties.ouvrir(new StockageBase(sql));
    const interne = (relancees as unknown as { parties: Map<string, unknown> }).parties;
    expect(interne.has(code)).toBe(false);
    expect(interne.has(rev.corps.code)).toBe(true);
    await relancees.assurer(code);
    expect(interne.has(code)).toBe(true);
    expect((await sql.requete<{ finie: boolean }>('SELECT finie FROM parties WHERE code = $1', [code]))[0]!.finie).toBe(true);
    // Une partie inconnue ne se relit pas.
    await relancees.assurer('ZZZZZZ');
    expect(interne.has('ZZZZZZ')).toBe(false);
  });

  it('l\'historique garde les 10 dernières parties, la plus récente d\'abord', async () => {
    const a = await compteConfirme('histoire', DECKS_DEPART[0]!.id);
    const b = await compteConfirme('histoires', DECKS_DEPART[1]!.id);
    const idDe = async (pseudo: string) => (await sql.requete<{ id: number }>('SELECT id FROM comptes WHERE pseudo = $1', [pseudo]))[0]!.id;
    const [ia, ib] = [await idDe(a.pseudo), await idDe(b.pseudo)];
    for (let i = 0; i < 12; i++) {
      await profils.enregistrer({ cle: `H${i}:x`, code: `H${i}`, comptes: [ia, ib], vainqueur: i % 2 ? 1 : 0, tours: 2 * i + 1, bacASable: false, trouvee: i === 11, fin: 'empereur' });
      await sql.requete('UPDATE resultats SET le = now() + make_interval(secs => $1) WHERE partie = $2', [i, `H${i}:x`]);
    }
    // En bac à sable, rien n'est noté.
    await profils.enregistrer({ cle: 'HB:x', code: 'HB', comptes: [ia, ib], vainqueur: 0, tours: 99, bacASable: true, trouvee: false });
    const h = (await b.n.appel(`/api/profil?pseudo=${a.pseudo}`)).corps.historique as { issue: string; tours: number; trouvee: boolean }[];
    expect(h).toHaveLength(HISTORIQUE);
    expect(h[0]).toMatchObject({ issue: 'defaite', tours: 12, trouvee: true });
    expect(h.at(-1)).toMatchObject({ issue: 'victoire', tours: 3 });
  });
});

describe('Contre l\'ordinateur', () => {
  type PartieInterne = { etat: Etat; ordinateur: { joueur: number; niveau: string } | null; comptes: unknown[] };
  const interne = (code: string) => (parties as unknown as { parties: Map<string, PartieInterne> }).parties.get(code)!;

  /** Le joueur humain joue l'action la plus simple chaque fois qu'il est attendu, jusqu'à ce que cond soit vraie. */
  async function jouerJusqua(n: ReturnType<typeof navigateur>, code: string, jeton: string, cond: (e: Etat) => boolean) {
    await vi.waitFor(async () => {
      const e = interne(code).etat;
      if (cond(e)) return;
      const a = attente(e);
      if (a?.joueur === 0) {
        const action = actionsForcees(e, () => 0)[0]!;
        await n.appel(`/api/parties/${code}/actions`, { jeton, action });
      }
      throw new Error('pas encore');
    }, { timeout: 60_000, interval: 20 });
  }

  it('crée la partie : siège de l\'Ordinateur, deck de départ, ni écus ni profil ; il place, fait son mulligan et joue', async () => {
    parties.delaiOrdinateur = 0;
    parties.brancherOrdinateur(new PenseurDirect());
    const a = await compteConfirme('contre', DECKS_DEPART[2]!.id);
    expect((await navigateur('10.9.9.7').appel('/api/ordinateur', { deck: { depart: DECKS_DEPART[2]!.id }, niveau: 'facile' })).statut).toBe(401);
    expect((await a.n.appel('/api/ordinateur', { deck: { depart: DECKS_DEPART[2]!.id }, niveau: 'impossible' })).statut).toBe(400);
    expect((await a.n.appel('/api/ordinateur', { deck: { depart: DECKS_DEPART[0]!.id }, niveau: 'facile' })).statut).toBe(403);
    const r = await a.n.appel('/api/ordinateur', { deck: { depart: DECKS_DEPART[2]!.id }, niveau: 'facile' });
    expect(r.statut).toBe(201);
    const { code, jeton } = r.corps as { code: string; jeton: string };
    const p = interne(code);
    expect(p.ordinateur).toMatchObject({ joueur: 1, niveau: 'facile' });
    expect(p.comptes[1]).toBeNull();
    expect(DECKS_DU_JEU.map((d) => d.nom)).toContain(p.etat.options.decksConstruits![1]!.nom);
    // Ni salon, ni réglages, ni changement de deck.
    expect((await a.n.appel(`/api/parties/${code}/options`, { jeton, options: { bacASable: true } })).statut).toBe(403);
    expect((await a.n.appel(`/api/parties/${code}/deck`, { jeton, deck: { depart: DECKS_DEPART[2]!.id } })).statut).toBe(403);
    expect((await a.n.appel('/api/parties')).corps.parties.find((x: { code: string }) => x.code === code).adversaire).toBe('Ordinateur (Facile)');
    // Deux tours complets : l'Ordinateur a placé ses Empereurs, fait son mulligan et joué son tour.
    await jouerJusqua(a.n, code, jeton, (e) => e.tour >= 3 || !!e.resultat);
    const siennes = interne(code).etat.historique.filter((x) => x.joueur === 1).map((x) => x.type);
    expect(siennes).toContain('placer_empereurs');
    expect(siennes).toContain('mulligan');
    expect(siennes).toContain('passer');
    // Il reprend après un redémarrage du serveur : un nouveau tour de l'humain, puis le sien.
    await parties.vider();
    const relue = await Parties.ouvrir(new StockageBase(sql));
    expect((relue as unknown as { parties: Map<string, PartieInterne> }).parties.get(code)!.ordinateur).toMatchObject({ joueur: 1, niveau: 'facile' });
    // L'abandon de l'humain finit la partie, sans écus ni ligne au profil.
    expect((await a.n.appel(`/api/parties/${code}/actions`, { jeton, action: { type: 'abandonner' } })).statut).toBe(200);
    expect(interne(code).etat.resultat?.vainqueur).toBe(1);
    await new Promise((ok) => setTimeout(ok, 50));
    expect((await a.n.appel(`/api/profil?pseudo=${a.pseudo}`)).corps.parties).toBe(0);
    // Mais elle entre dans son historique.
    expect((await a.n.appel(`/api/profil?pseudo=${a.pseudo}`)).corps.historique).toEqual([
      expect.objectContaining({ issue: 'defaite', adversaire: null, ordinateur: 'Facile', fin: 'abandon', empereur: DECKS_DEPART[2]!.empereur }),
    ]);
    expect((await a.n.appel(`/api/boutique/gain?partie=${code}`)).corps.gain).toBeNull();
  });

  // Demande de Julian du 16/12/2026 : choisir le deck de l'Ordinateur pour tester une affiche, même sans en avoir les cartes.
  it('le joueur choisit le deck de l\'Ordinateur (deck de départ ou un de ses decks), sans regarder sa collection', async () => {
    const a = await compteConfirme('affiche', DECKS_DEPART[2]!.id);
    const sien = DECKS_DU_JEU[6]!; // un deck de référence : l'Ordinateur joue aussi ceux-là
    const r = await a.n.appel('/api/ordinateur', { deck: { depart: DECKS_DEPART[2]!.id }, niveau: 'facile', deckOrdinateur: { depart: sien.id } });
    expect(r.statut).toBe(201);
    expect(interne((r.corps as { code: string }).code).etat.options.decksConstruits![1]!.nom).toBe(sien.nom);
    // « aleatoire » ou rien : un deck de départ au hasard ; un deck inconnu est refusé.
    expect((await a.n.appel('/api/ordinateur', { deck: { depart: DECKS_DEPART[2]!.id }, niveau: 'facile', deckOrdinateur: 'aleatoire' })).statut).toBe(201);
    expect((await a.n.appel('/api/ordinateur', { deck: { depart: DECKS_DEPART[2]!.id }, niveau: 'facile', deckOrdinateur: { depart: 'inconnu' } })).statut).toBe(400);
    // Un de ses decks, même s'il n'en possède pas les cartes ; un deck incomplet est refusé.
    const cartes = Object.fromEntries(sien.cartes.map((c) => [c.id, c.n]));
    const complet = await a.n.appel('/api/decks', { nom: 'Pour l\'ordinateur', empereur: sien.empereur, cartes });
    expect(complet.statut).toBe(201);
    const id = (complet.corps as { id: number }).id;
    const r2 = await a.n.appel('/api/ordinateur', { deck: { depart: DECKS_DEPART[2]!.id }, niveau: 'facile', deckOrdinateur: { mien: id } });
    expect(r2.statut).toBe(201);
    expect(interne((r2.corps as { code: string }).code).etat.options.decksConstruits![1]!.nom).toBe('Pour l\'ordinateur');
    const vide = await a.n.appel('/api/decks', { nom: 'Vide', cartes: {} });
    expect((await a.n.appel('/api/ordinateur', { deck: { depart: DECKS_DEPART[2]!.id }, niveau: 'facile', deckOrdinateur: { mien: (vide.corps as { id: number }).id } })).statut).toBe(400);
  });

  it('l\'Ordinateur rejoue la partie rechargée là où c\'était à lui de jouer', async () => {
    const a = await compteConfirme('reprise', DECKS_DEPART[3]!.id);
    // Sans penseur, l'Ordinateur attend.
    const muette = await Parties.ouvrir(new StockageBase(sql));
    const siege = muette.creerContreOrdinateur((await import('../src/moteur/decks-depart.ts')).deckDepart(DECKS_DEPART[3]!.id), { id: 999, pseudo: a.pseudo }, 'facile');
    const e0 = (muette as unknown as { parties: Map<string, PartieInterne> }).parties.get(siege.code)!.etat;
    await muette.vider();
    const relue = await Parties.ouvrir(new StockageBase(sql));
    relue.delaiOrdinateur = 0;
    const interneRelue = () => (relue as unknown as { parties: Map<string, PartieInterne> }).parties.get(siege.code)!;
    expect(interneRelue().etat.historique.length).toBe(e0.historique.length);
    relue.brancherOrdinateur(new PenseurDirect());
    // S'il devait jouer le premier (placement), il le fait dès que le penseur est branché.
    if (attente(e0)?.joueur === 1) await vi.waitFor(() => expect(interneRelue().etat.historique.length).toBeGreaterThan(0), { timeout: 20_000 });
    else expect(attente(interneRelue().etat)?.joueur).toBe(0);
    await relue.vider();
  });
});

describe('Amis (21/12/2026) et revanche avec un autre deck', () => {
  const internes = () => (parties as unknown as { parties: Map<string, { etat: { resultat: unknown; tour: number; options: { decksConstruits?: { nom: string }[] } } }> }).parties;

  it('demande, acceptation, présence, défi relevé ou refusé, retrait', async () => {
    const a = await compteConfirme('ami', DECKS_DEPART[0]!.id);
    const b = await compteConfirme('amie', DECKS_DEPART[1]!.id);
    const c = await compteConfirme('inconnu', DECKS_DEPART[2]!.id);
    expect((await navigateur('10.9.9.7').appel('/api/amis')).statut).toBe(401);
    // Demande (le pseudo sans tenir compte des majuscules), refus de soi-même, d'un inconnu, d'un doublon.
    expect((await a.n.appel('/api/amis/demander', { pseudo: b.pseudo.toUpperCase() })).corps.envoyees).toEqual([b.pseudo]);
    expect((await a.n.appel('/api/amis/demander', { pseudo: a.pseudo })).statut).toBe(400);
    expect((await a.n.appel('/api/amis/demander', { pseudo: 'personne-ici' })).statut).toBe(404);
    expect((await a.n.appel('/api/amis/demander', { pseudo: b.pseudo })).statut).toBeGreaterThanOrEqual(400);
    expect((await b.n.appel('/api/amis')).corps.recues).toEqual([a.pseudo]);
    // Demander en retour accepte : les deux sont amis, et en ligne (ils viennent de parler au serveur).
    const vb = (await b.n.appel('/api/amis/demander', { pseudo: a.pseudo })).corps;
    expect(vb.recues).toEqual([]);
    expect(vb.amis).toEqual([{ pseudo: a.pseudo, enLigne: true, activite: null, defiEnvoye: null }]);
    expect((await a.n.appel('/api/amis')).corps.amis).toEqual([expect.objectContaining({ pseudo: b.pseudo, enLigne: true })]);
    // On ne défie qu'un ami.
    expect((await a.n.appel('/api/amis/defier', { pseudo: c.pseudo })).statut).toBe(403);
    // Défi : la partie est créée avec le deck choisi ; l'ami la voit, la refuse.
    const d1 = await a.n.appel('/api/amis/defier', { pseudo: b.pseudo, deck: { depart: DECKS_DEPART[0]!.id } });
    expect(d1.statut).toBe(201);
    expect((await b.n.appel('/api/amis')).corps.defis).toEqual([{ pseudo: a.pseudo, code: d1.corps.code }]);
    expect((await a.n.appel('/api/amis')).corps.amis[0].defiEnvoye).toBe(d1.corps.code);
    expect((await b.n.appel('/api/amis/refuser-defi', { code: d1.corps.code })).corps.defis).toEqual([]);
    // Second défi : l'ami le relève (rejoint la partie par son code), le défi disparaît ; au salon, puis en partie.
    const d2 = await a.n.appel('/api/amis/defier', { pseudo: b.pseudo, deck: { depart: DECKS_DEPART[0]!.id } });
    const fin = parties.abonner(d2.corps.code, { joueur: 0, envoyer: () => {} });
    expect((await b.n.appel('/api/amis')).corps.amis[0].activite).toBe('salon');
    expect((await b.n.appel(`/api/parties/${d2.corps.code}/rejoindre`, { deck: { depart: DECKS_DEPART[1]!.id } })).statut).toBe(200);
    expect((await b.n.appel('/api/amis')).corps.defis).toEqual([]);
    fin();
    // Retirer : plus amis, des deux côtés.
    expect((await b.n.appel('/api/amis/retirer', { pseudo: a.pseudo })).corps.amis).toEqual([]);
    expect((await a.n.appel('/api/amis')).corps.amis).toEqual([]);
  });

  it('la revanche se demande avec un autre deck, même après l\'avoir demandée', async () => {
    const a = await compteConfirme('revanche', DECKS_DEPART[0]!.id);
    const b = await compteConfirme('revanchee', DECKS_DEPART[1]!.id);
    expect((await a.n.appel('/api/collection/code', { code: CODE })).statut).toBe(200);
    const creee = await a.n.appel('/api/parties', { deck: { depart: DECKS_DEPART[0]!.id } });
    const rejoint = await b.n.appel(`/api/parties/${creee.corps.code}/rejoindre`, { deck: { depart: DECKS_DEPART[1]!.id } });
    const p = internes().get(creee.corps.code)!;
    p.etat = { ...p.etat, resultat: { vainqueur: 0, raison: 'test' }, tour: 20 };
    const r1 = await a.n.appel(`/api/parties/${creee.corps.code}/revanche`, { jeton: creee.corps.jeton, deck: { depart: DECKS_DEPART[2]!.id } });
    expect(r1.statut).toBe(200);
    const decks = () => internes().get(r1.corps.code)!.etat.options.decksConstruits!.map((d) => d.nom);
    expect(decks()).toEqual([DECKS_DEPART[2]!.nom, DECKS_DEPART[1]!.nom]);
    // Il change encore d'avis : même partie, autre deck.
    const r2 = await a.n.appel(`/api/parties/${creee.corps.code}/revanche`, { jeton: creee.corps.jeton, deck: { depart: DECKS_DEPART[3]!.id } });
    expect(r2.corps.code).toBe(r1.corps.code);
    expect(decks()[0]).toBe(DECKS_DEPART[3]!.nom);
    // L'adversaire la rejoint sans rien dire : il garde son deck. Un deck qu'il n'a pas est refusé.
    expect((await b.n.appel(`/api/parties/${creee.corps.code}/revanche`, { jeton: rejoint.corps.jeton, deck: { depart: DECKS_DEPART[4]!.id } })).statut).toBe(403);
    expect((await b.n.appel(`/api/parties/${creee.corps.code}/revanche`, { jeton: rejoint.corps.jeton })).statut).toBe(200);
    expect(decks()).toEqual([DECKS_DEPART[3]!.nom, DECKS_DEPART[1]!.nom]);
  });
});
