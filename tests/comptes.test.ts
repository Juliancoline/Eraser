// Comptes, base de données et collection (étapes 3 et 4) : les routes HTTP réelles, sur une base Postgres en mémoire (PGlite), avec un
// expéditeur d'e-mails qui garde les messages au lieu de les envoyer.

import { createServer } from 'node:http';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { creerApplication } from '../src/serveur/application.ts';
import { basePglite, migrer } from '../src/serveur/base.ts';
import { Collections } from '../src/serveur/collection.ts';
import { CARTES_COLLECTION, limiteExemplaires } from '../src/moteur/collection.ts';
import { DECKS_DEPART, deckDepart } from '../src/moteur/decks-depart.ts';
import type { Sql } from '../src/serveur/base.ts';
import { Comptes, hacherMotDePasse, Limiteur, lirePseudo, verifierMotDePasse } from '../src/serveur/comptes.ts';
import { expediteurMemoire, mettreEnPage } from '../src/serveur/courriel.ts';
import { Parties } from '../src/serveur/parties.ts';
import type { Message } from '../src/serveur/parties.ts';
import { StockageBase } from '../src/serveur/stockage.ts';

let sql: Sql;
let serveur: Server;
let adresse: string;
const courrier = expediteurMemoire();
let parties: Parties;
let comptes: Comptes;
let collections: Collections;
const CODE = 'code-des-testeurs-42';

beforeAll(async () => {
  sql = await basePglite(null);
  await migrer(sql);
  parties = await Parties.ouvrir(new StockageBase(sql));
  comptes = new Comptes(sql, courrier, 'https://eraser.exemple');
  collections = new Collections(sql, CODE);
  serveur = createServer(creerApplication({ parties, comptes, collections, dossierPage: '/nulle-part', cookieSecurise: false }));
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
      const cuit = r.headers.get('set-cookie');
      if (cuit) session = /eraser_session=([^;]*)/.exec(cuit)![1]!;
      return { statut: r.status, corps: await r.json() as Record<string, any>, cookie: cuit };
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
    const recus: Message[] = [];
    const fin = parties.abonner(creee.corps.code, { joueur: 1, envoyer: (m) => recus.push(m) });
    fin();
    expect(recus[0]!.pseudos).toEqual([a.pseudo, b.pseudo]);
    expect(recus[0]!.vue.options.decksConstruits!.map((d) => d.nom)).toEqual([DECKS_DEPART[3]!.nom, DECKS_DEPART[4]!.nom]);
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

  it('applique le schéma une seule fois', async () => {
    await migrer(sql);
    expect(await sql.requete('SELECT version FROM schema_version')).toEqual([{ version: 2 }]);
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
    expect(Object.keys(r.corps.cartes)).toHaveLength(dep.cartes.length);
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
    // Un deck libre fait de ses cartes passe ; une carte de trop est refusée.
    const siens = deckDepart(dep.id).cartes.slice(0, 20);
    expect((await n.appel('/api/parties', { deck: { cartes: siens, divinite: dep.divinite, libre: true } })).statut).toBe(201);
    const premiere = dep.cartes[0]!;
    const deTrop = [...siens, ...Array<string>(premiere.n + 1).fill(premiere.id)];
    expect((await n.appel('/api/parties', { deck: { cartes: deTrop, divinite: dep.divinite, libre: true } })).statut).toBe(403);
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
