// Comptes et base de données (étape 3) : les routes HTTP réelles, sur une base Postgres en mémoire (PGlite), avec un
// expéditeur d'e-mails qui garde les messages au lieu de les envoyer.

import { createServer } from 'node:http';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { creerApplication } from '../src/serveur/application.ts';
import { basePglite, migrer } from '../src/serveur/base.ts';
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

beforeAll(async () => {
  sql = await basePglite(null);
  await migrer(sql);
  parties = await Parties.ouvrir(new StockageBase(sql));
  comptes = new Comptes(sql, courrier, 'https://eraser.exemple');
  serveur = createServer(creerApplication({ parties, comptes, dossierPage: '/nulle-part', cookieSecurise: false }));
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
/** Crée et confirme un compte ; renvoie le navigateur connecté. */
async function compteConfirme(prefixe = 'joueur') {
  numero++;
  const n = navigateur(`10.1.0.${numero}`);
  const pseudo = `${prefixe}${numero}`;
  const email = `${pseudo}@exemple.fr`;
  expect((await n.appel('/api/compte/inscription', { pseudo, email, motDePasse: 'motdepasse1' })).statut).toBe(201);
  expect((await n.appel('/api/compte/confirmer', { jeton: dernierJeton(email, 'confirmer') })).statut).toBe(200);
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
  it('inscrit le pseudo des joueurs connectés et le montre dans les messages', async () => {
    const a = await compteConfirme('ivoire');
    const invite = navigateur('10.7.0.1');
    const creee = await a.n.appel('/api/parties', {});
    expect(creee.statut).toBe(201);
    const rejointe = await invite.appel(`/api/parties/${creee.corps.code}/rejoindre`, {});
    expect(rejointe.statut).toBe(200);
    const recus: Message[] = [];
    const fin = parties.abonner(creee.corps.code, { joueur: 1, envoyer: (m) => recus.push(m) });
    fin();
    expect(recus[0]!.pseudos).toEqual([a.pseudo, null]);
  });

  it('retrouve les parties après un redémarrage (base Postgres)', async () => {
    const a = await compteConfirme('redemarre');
    const creee = await a.n.appel('/api/parties', {});
    await navigateur('10.8.0.1').appel(`/api/parties/${creee.corps.code}/rejoindre`, {});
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
    expect(await sql.requete('SELECT version FROM schema_version')).toEqual([{ version: 1 }]);
  });
});
