// Mesure de l'adversaire « Ordinateur » (src/ia/ia.ts) : parties complètes avec les decks de départ, contre l'IA des
// simulations (src/simulation/partie.ts) ou contre un autre niveau.
//   npm run ia                               10 parties, Normal contre l'ancienne IA, graine 1
//   npm run ia -- 60 3                       60 parties, graine 3
//   npm run ia -- 40 1 difficile normal      Difficile contre Normal
//   npm run ia -- 40 1 normal ancienne --beta    avec les règles du mode Beta test
// Chaque partie tire deux decks de départ ; chaque IA joue une fois premier, une fois second, avec les mêmes decks.
// Le travail est réparti sur les cœurs de la machine (un processus par lot).

import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { DECKS_DEPART, deckDepart } from '../src/moteur/decks-depart.ts';
import type { IdJoueur } from '../src/moteur/types.ts';
import { jouerDuel } from '../src/simulation/duel-ia.ts';
import type { Joueur, ResultatDuel } from '../src/simulation/duel-ia.ts';

const args = process.argv.slice(2);
const nombres = args.filter((a) => /^\d+$/.test(a)).map(Number);
const [nombre = 10, graine = 1] = nombres;
const noms = args.filter((a) => /^(facile|normal|difficile|ancienne)$/.test(a)) as Joueur[];
const [a = 'normal', b = 'ancienne'] = noms;
const beta = args.includes('--beta');
const lot = args.includes('--lot') ? args[args.indexOf('--lot') + 1]!.split('/').map(Number) : null;

interface Resultat extends ResultatDuel { /** Le joueur A était-il le joueur 0 ? */ aEnPremier: boolean; decks: [string, string] }

/** Parties à jouer, dans un ordre fixe : par paires (mêmes decks, places échangées). */
function programme() {
  const liste: { graine: number; decks: [number, number]; aEnPremier: boolean }[] = [];
  for (let i = 0; i < nombre; i++) {
    const g = graine * 100000 + Math.floor(i / 2);
    const x = (g * 7) % DECKS_DEPART.length, y = (g * 13 + 1) % DECKS_DEPART.length;
    liste.push({ graine: g, decks: i % 2 ? [y, x] : [x, y], aEnPremier: i % 2 === 0 });
  }
  return liste;
}

function jouerLot(i: number, n: number): Resultat[] {
  return programme().filter((_, k) => k % n === i).map((p) => {
    const decks = p.decks.map((d) => deckDepart(DECKS_DEPART[d]!.id)) as [ReturnType<typeof deckDepart>, ReturnType<typeof deckDepart>];
    const joueurs: [Joueur, Joueur] = p.aEnPremier ? [a, b] : [b, a];
    const r = jouerDuel({ graine: p.graine, decks, joueurs, ...(beta ? { regles: { modeJeu: 'beta' } } : {}) });
    return { ...r, aEnPremier: p.aEnPremier, decks: [DECKS_DEPART[p.decks[0]]!.id, DECKS_DEPART[p.decks[1]]!.id] };
  });
}

function bilan(parties: Resultat[]): string {
  const pour = (r: Resultat): IdJoueur => (r.aEnPremier ? 0 : 1);
  const va = parties.filter((r) => r.vainqueur === pour(r)).length;
  const vb = parties.filter((r) => r.vainqueur !== null && r.vainqueur !== pour(r)).length;
  const nulles = parties.length - va - vb;
  const pc = (x: number) => `${Math.round((100 * x) / Math.max(1, parties.length))} %`;
  const temps = (qui: 'a' | 'b') => {
    let t = 0, n = 0;
    for (const r of parties) { const k = (pour(r) === 0) === (qui === 'a') ? 0 : 1; t += r.temps[k]; n += r.actions[k]; }
    return `${Math.round(t / Math.max(1, n))} ms par action`;
  };
  const tours = parties.reduce((s, r) => s + r.tours, 0) / Math.max(1, parties.length);
  const lignes = [
    `${parties.length} parties, ${a} contre ${b}${beta ? ' (Beta test)' : ''}`,
    `  ${a} : ${va} victoires (${pc(va)}), ${temps('a')}`,
    `  ${b} : ${vb} victoires (${pc(vb)}), ${temps('b')}`,
    `  sans vainqueur (limite de 40 tours ou nulle) : ${nulles} (${pc(nulles)})`,
    `  durée moyenne : ${tours.toFixed(1)} tours`,
  ];
  // Intervalle à 95 % sur la part de victoires de A parmi les parties décidées.
  const dec = va + vb;
  if (dec) {
    const p = va / dec, e = 1.96 * Math.sqrt((p * (1 - p)) / dec);
    lignes.push(`  parties décidées gagnées par ${a} : ${Math.round(100 * p)} % (± ${Math.round(100 * e)})`);
  }
  return lignes.join('\n');
}

if (lot) {
  process.stdout.write(JSON.stringify(jouerLot(lot[0]!, lot[1]!)));
} else {
  const n = Math.min(availableParallelism(), nombre);
  console.error(`${nombre} parties sur ${n} processus…`);
  const lots = await Promise.all(Array.from({ length: n }, (_, i) => new Promise<Resultat[]>((ok, ko) => {
    const enfant = spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), ...args, '--lot', `${i}/${n}`], { stdio: ['ignore', 'pipe', 'inherit'] });
    let sortie = '';
    enfant.stdout.on('data', (d) => { sortie += d; });
    enfant.on('close', (code) => (code === 0 ? ok(JSON.parse(sortie)) : ko(new Error(`lot ${i} : code ${code}`))));
  })));
  console.log(bilan(lots.flat()));
}
