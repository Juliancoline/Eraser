// Les six decks de départ du mode « un deck par joueur » (data/decks-depart.json), joués entre eux par l'IA de
// src/simulation/partie.ts.
//   npm run decks-depart                 10 parties par affiche (les 15 duels et les 6 miroirs), graine 1
//   npm run decks-depart -- 30 7         30 parties par affiche, graine 7
//   npm run decks-depart -- 10 1 --deck depart-hera    seulement les affiches de ce deck (après l'avoir modifié)
// Les decks sont d'abord vérifiés par le moteur (taille, exemplaires, ids) : un deck refusé arrête tout.
// Le travail est réparti sur les cœurs de la machine (un processus par lot), comme npm run tournoi.

import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { MODELES } from '../src/moteur/cartes.ts';
import { creerPartie } from '../src/moteur/partie.ts';
import { reglesDecksConstruits } from '../src/moteur/regles.ts';
import { DECKS } from '../src/moteur/types.ts';
import type { Deck, DeckConstruit, IdJoueur } from '../src/moteur/types.ts';
import { jouerPartieIA } from '../src/simulation/partie.ts';

interface DeckDepart { id: string; nom: string; divinite: Deck; cartes: { id: string; n: number }[] }
interface Partie { a: number; b: number; premier: IdJoueur; vainqueur: IdJoueur | null; tours: number; raison: string; avantage: IdJoueur | null }

const DEPART = (JSON.parse(readFileSync(fileURLToPath(new URL('../data/decks-depart.json', import.meta.url)), 'utf8')) as { decks: DeckDepart[] }).decks;

/** Le deck tel que le moteur le reçoit : un id par exemplaire. */
export const construit = (d: DeckDepart): DeckConstruit => ({ divinite: d.divinite, cartes: d.cartes.flatMap((c) => Array<string>(c.n).fill(c.id)) });
/** Les faveurs que le deck demande, la divinité d'abord : l'IA s'en sert pour choisir ses faveurs « au choix ». */
const faveurs = (d: DeckDepart): Deck[] => {
  const l = new Set<Deck>([d.divinite]);
  for (const c of d.cartes) for (const k of Object.keys(MODELES.get(c.id)?.coutFaveurs ?? {})) if ((DECKS as string[]).includes(k)) l.add(k as Deck);
  return [...l];
};

const args = process.argv.slice(2);
const nombres = args.filter((a) => /^\d+$/.test(a)).map(Number);
const [parAffiche = 10, graine = 1] = nombres;
const lot = args.includes('--lot') ? args[args.indexOf('--lot') + 1].split('/').map(Number) : null;
const seul = args.includes('--deck') ? DEPART.findIndex((d) => d.id === args[args.indexOf('--deck') + 1]) : -1;

function programme() {
  const liste: { a: number; b: number; premier: IdJoueur; graine: number }[] = [];
  let g = graine * 100000;
  for (let a = 0; a < DEPART.length; a++) for (let b = a; b < DEPART.length; b++) {
    if (seul >= 0 && a !== seul && b !== seul) { g += parAffiche; continue; }
    for (let i = 0; i < parAffiche; i++) liste.push({ a, b, premier: (i % 2) as IdJoueur, graine: ++g });
  }
  return liste;
}

function jouerLot(i: number, n: number): Partie[] {
  return programme().filter((_, k) => k % n === i).map((p) => {
    const da = DEPART[p.a]!, db = DEPART[p.b]!;
    const r = jouerPartieIA({ graine: p.graine, decks: [faveurs(da), faveurs(db)], decksConstruits: [construit(da), construit(db)], premier: p.premier });
    return { a: p.a, b: p.b, premier: r.premier, vainqueur: r.vainqueur, tours: r.tours, raison: r.raison, avantage: r.avantage };
  });
}

if (lot) {
  process.stdout.write(JSON.stringify(jouerLot(lot[0]!, lot[1]!)));
} else {
  // Vérification par le moteur : il refuse un deck mal construit.
  for (const d of DEPART) {
    creerPartie({ graine: 1, options: reglesDecksConstruits([construit(d), construit(d)]) });
    const compte = (cat: string) => d.cartes.filter((c) => MODELES.get(c.id)?.categorie === cat).reduce((s, c) => s + c.n, 0);
    console.log(`${d.nom} (${d.id}) : ${d.cartes.reduce((s, c) => s + c.n, 0)} cartes, ${compte('Pion')} pions, ${compte('Sort')} sorts, ${compte('Bâtiment')} bâtiments.`);
  }
  if (parAffiche === 0) process.exit(0);
  const n = Math.max(1, Math.min(availableParallelism(), 8));
  const lots = await Promise.all(Array.from({ length: n }, (_, i) => new Promise<Partie[]>((ok, ko) => {
    const enfant = spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), ...nombres.map(String), ...(seul >= 0 ? ['--deck', DEPART[seul]!.id] : []), '--lot', `${i}/${n}`], { stdio: ['ignore', 'pipe', 'inherit'] });
    let sortie = '';
    enfant.stdout.on('data', (d) => { sortie += d; });
    enfant.on('close', (code) => (code === 0 ? ok(JSON.parse(sortie)) : ko(new Error(`lot ${i} : code ${code}`))));
  })));
  const parties = lots.flat();
  const pc = (x: number, t: number) => (t ? `${Math.round((100 * x) / t)} %` : '—');
  console.log(`\n${parties.length} parties, ${parAffiche} par affiche, graine ${graine}. Victoires du deck de la ligne contre celui de la colonne (victoires-défaites ; le reste : limite de tours).\n`);
  const court = DEPART.map((d) => d.nom);
  console.log(`| | ${court.join(' | ')} | Total |`);
  console.log(`| --- | ${court.map(() => '---').join(' | ')} | --- |`);
  for (let a = 0; a < DEPART.length; a++) {
    if (seul >= 0 && a !== seul) continue;
    let g = 0, p = 0, t = 0;
    const cases = DEPART.map((_, b) => {
      const l = parties.filter((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));
      if (a === b) {
        const fin = l.filter((x) => x.vainqueur !== null).length;
        return `miroir : ${fin}/${l.length} conclues`;
      }
      const cote = (x: Partie) => (x.a === a ? 0 : 1);
      const gg = l.filter((x) => x.vainqueur !== null && x.vainqueur === cote(x)).length;
      const pp = l.filter((x) => x.vainqueur !== null && x.vainqueur !== cote(x)).length;
      g += gg; p += pp; t += l.length;
      return `${pc(gg, l.length)} (${gg}-${pp})`;
    });
    console.log(`| **${court[a]}** | ${cases.join(' | ')} | **${pc(g, t)}** (${g}-${p}) |`);
  }
  const conclues = parties.filter((x) => x.vainqueur !== null);
  const raisons = new Map<string, number>();
  for (const x of parties) raisons.set(x.raison, (raisons.get(x.raison) ?? 0) + 1);
  console.log(`\nPremier joueur : ${pc(conclues.filter((x) => x.vainqueur === x.premier).length, conclues.length)} des parties conclues. Durée moyenne : ${(parties.reduce((s, x) => s + x.tours, 0) / parties.length / 2).toFixed(1)} tours par joueur.`);
  console.log(`Fins : ${[...raisons].sort((x, y) => y[1] - x[1]).map(([r, k]) => `${r} ${k}`).join(', ')}.`);
}
