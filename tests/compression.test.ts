// Envois compressés du serveur (29/12/2026, « le jeu lag énormément ») : fichiers de la page, réponses et flux d'une partie.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, get } from 'node:http';
import type { IncomingMessage, Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { brotliDecompressSync, createGunzip, gunzipSync } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { creerApplication } from '../src/serveur/application.ts';
import type { ContexteApplication } from '../src/serveur/application.ts';
import { Parties } from '../src/serveur/parties.ts';

const CODE = `/* page */ ${'const carte = 1;\n'.repeat(2000)}`;
let dossier: string, serveur: Server, port: number;
const parties = new Parties(null);

beforeAll(async () => {
  dossier = mkdtempSync(join(tmpdir(), 'eraser-page-'));
  mkdirSync(join(dossier, 'assets'));
  mkdirSync(join(dossier, 'illustrations'));
  writeFileSync(join(dossier, 'index.html'), '<!doctype html>');
  writeFileSync(join(dossier, 'assets', 'index-abc.js'), CODE);
  writeFileSync(join(dossier, 'illustrations', 'x.webp'), 'image');
  // Les fichiers et le flux n'ont besoin ni de la base ni des comptes.
  serveur = createServer(creerApplication({ parties, dossierPage: dossier, cookieSecurise: false } as unknown as ContexteApplication));
  await new Promise<void>((ok) => serveur.listen(0, '127.0.0.1', ok));
  port = (serveur.address() as AddressInfo).port;
});
afterAll(() => { serveur.closeAllConnections(); serveur.close(); rmSync(dossier, { recursive: true }); });

const demander = (chemin: string, headers: Record<string, string> = {}) =>
  new Promise<IncomingMessage>((ok, non) => { get({ port, host: '127.0.0.1', path: chemin, headers }, ok).on('error', non); });
const lire = async (r: IncomingMessage) => { const m: Buffer[] = []; for await (const x of r) m.push(x as Buffer); return Buffer.concat(m); };

describe('Envois compressés', () => {
  it('le code de la page part compressé, dans le format que le navigateur lit', async () => {
    for (const [accepte, format, ouvrir] of [['gzip, deflate, br', 'br', brotliDecompressSync], ['gzip, br;q=0', 'gzip', gunzipSync]] as const) {
      const r = await demander('/assets/index-abc.js', { 'Accept-Encoding': accepte });
      const corps = await lire(r);
      expect(r.headers['content-encoding']).toBe(format);
      expect(Number(r.headers['content-length'])).toBe(corps.length);
      expect(corps.length).toBeLessThan(CODE.length / 10);
      expect(ouvrir(corps).toString()).toBe(CODE);
    }
    const nu = await demander('/assets/index-abc.js');
    expect(nu.headers['content-encoding']).toBeUndefined();
    expect((await lire(nu)).toString()).toBe(CODE);
  });

  it('un fichier dont l\'adresse suit le contenu se garde longtemps, la page jamais', async () => {
    const cache = async (c: string) => { const r = await demander(c); r.resume(); return r.headers['cache-control']; };
    expect(await cache('/assets/index-abc.js')).toContain('immutable');
    expect(await cache('/illustrations/x.webp?v=1')).toContain('immutable');
    expect(await cache('/illustrations/x.webp')).not.toContain('immutable');
    expect(await cache('/')).toBe('no-cache');
    expect(await cache('/assets/disparu.js')).toBe('no-cache');
  });

  it('chaque message d\'une partie arrive tout de suite, compressé', async () => {
    const a = parties.creer({ premierJoueur: 0 });
    const r = await demander(`/api/parties/${a.code}/flux?jeton=${a.jeton}`, { 'Accept-Encoding': 'gzip' });
    expect(r.headers['content-encoding']).toBe('gzip');
    let texte = '', recus = 0;
    r.on('data', (x: Buffer) => { recus += x.length; });
    r.pipe(createGunzip()).on('data', (x: Buffer) => { texte += x.toString(); }).on('error', () => { /* coupé à la fin */ });
    const attendre = async (vrai: () => boolean) => { for (let i = 0; i < 200 && !vrai(); i++) await new Promise((ok) => setTimeout(ok, 10)); expect(vrai()).toBe(true); };
    const messages = () => texte.split('\n\n').filter((l) => l.startsWith('data: '));
    await attendre(() => messages().length >= 1);
    expect(JSON.parse(messages()[0]!.slice(6)).code).toBe(a.code);
    const avant = recus, deja = messages().length;
    parties.rejoindre(a.code);
    await attendre(() => messages().length > deja);
    // Un message presque pareil au précédent : quelques centaines d'octets.
    expect(recus - avant).toBeLessThan(messages().at(-1)!.length / 3);
    r.destroy();
  });
});
