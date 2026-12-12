// Tournoi entre decks : des parties complètes jouées par l'IA de src/simulation/partie.ts, avec les règles par défaut.
//   npm run tournoi                    20 parties par affiche et 120 parties à deux decks, graine 1
//   npm run tournoi -- 60 200 7        60 parties par affiche, 200 parties à deux decks, graine 7
//   npm run tournoi -- 60 200 7 --rapport    écrit aussi docs/simulations-decks.md
//
// Deux séries :
// - « un deck chacun » : chaque joueur ne pioche que dans son deck. Les 10 affiches (les 6 duels entre decks et les 4
//   miroirs), le premier joueur alternant d'une partie à l'autre.
// - « deux decks chacun » : chaque joueur reçoit deux decks tirés au sort et pioche dans l'un ou l'autre ; c'est plus
//   proche d'une vraie partie, où les cartes hybrides se jouent.
// Le travail est réparti sur les cœurs de la machine (un processus par lot).

import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { MODELES, NOMS_DECKS } from '../src/moteur/cartes.ts';
import { DECKS } from '../src/moteur/types.ts';
import type { Deck, IdJoueur } from '../src/moteur/types.ts';
import { creerAlea } from '../src/simulation/duel.ts';
import { jouerPartieIA } from '../src/simulation/partie.ts';

interface Partie { serie: 'mono' | 'duo'; decks: [Deck[], Deck[]]; premier: IdJoueur; vainqueur: IdJoueur | null; tours: number; raison: string; jouees: [string[], string[]]; avantage: IdJoueur | null; pv: [number, number]; reserve: [{ po: number; faveurs: number }, { po: number; faveurs: number }] }
interface Affiche { serie: 'mono' | 'duo'; decks: [Deck[], Deck[]]; premier: IdJoueur; graine: number }

const args = process.argv.slice(2);
const nombres = args.filter((a) => /^\d+$/.test(a)).map(Number);
const [parAffiche = 20, aDeuxDecks = 120, graine = 1] = nombres;
const lot = args.includes('--lot') ? args[args.indexOf('--lot') + 1].split('/').map(Number) : null;

/** Toutes les parties à jouer, dans un ordre fixe : chaque lot en prend une sur n. */
function programme(): Affiche[] {
  const liste: Affiche[] = [];
  let g = graine * 100000;
  for (let a = 0; a < DECKS.length; a++) for (let b = a; b < DECKS.length; b++) {
    for (let i = 0; i < parAffiche; i++) liste.push({ serie: 'mono', decks: [[DECKS[a]], [DECKS[b]]], premier: (i % 2) as IdJoueur, graine: ++g });
  }
  const alea = creerAlea(graine * 31 + 5);
  const paire = (): Deck[] => {
    const a = Math.floor(alea() * 4);
    const b = (a + 1 + Math.floor(alea() * 3)) % 4;
    return [DECKS[a], DECKS[b]];
  };
  for (let i = 0; i < aDeuxDecks; i++) liste.push({ serie: 'duo', decks: [paire(), paire()], premier: (i % 2) as IdJoueur, graine: ++g });
  return liste;
}

function jouerLot(i: number, n: number): Partie[] {
  return programme().filter((_, k) => k % n === i).map((a) => {
    const r = jouerPartieIA({ graine: a.graine, decks: a.decks, premier: a.premier });
    return { serie: a.serie, decks: a.decks, premier: r.premier, vainqueur: r.vainqueur, tours: r.tours, raison: r.raison, jouees: r.jouees, avantage: r.avantage, pv: r.pvEmpereur, reserve: r.reserve };
  });
}

// ---------------------------------------------------------------- bilan

const pc = (n: number, total: number) => (total ? `${Math.round((100 * n) / total)} %` : '—');
const nom = (d: Deck) => NOMS_DECKS[d];

function bilan(parties: Partie[]): string {
  const lignes: string[] = [];
  const mono = parties.filter((p) => p.serie === 'mono');
  const duo = parties.filter((p) => p.serie === 'duo');
  const tours = (l: Partie[]) => (l.length ? (l.reduce((s, p) => s + p.tours, 0) / l.length / 2).toFixed(1) : '—');
  lignes.push('# Simulations : decks, premier et second joueur', '',
    `Produit par \`npm run tournoi -- ${parAffiche} ${aDeuxDecks} ${graine} --rapport\` : ${parties.length} parties complètes jouées par l'IA de \`src/simulation/partie.ts\`, avec les règles par défaut.`,
    '', 'L\'IA ne regarde qu\'un coup en avant, ne bluffe pas et sous-joue les cartes dont l\'intérêt est indirect : ces chiffres comparent les decks entre eux, ils ne remplacent pas des parties entre joueurs.', '');

  // Un deck chacun.
  lignes.push('## Un deck chacun', '', `${mono.length} parties, ${parAffiche} par affiche ; ${tours(mono)} tours par joueur en moyenne ; ${pc(mono.filter((p) => p.vainqueur === null).length, mono.length)} de parties arrêtées à la limite de tours.`, '');
  const duel = (a: Deck, b: Deck) => {
    const l = mono.filter((p) => (p.decks[0][0] === a && p.decks[1][0] === b) || (p.decks[0][0] === b && p.decks[1][0] === a));
    const gagne = l.filter((p) => p.vainqueur !== null && p.decks[p.vainqueur][0] === a).length;
    const perd = l.filter((p) => p.vainqueur !== null && p.decks[p.vainqueur][0] === b).length;
    const points = l.filter((p) => p.avantage !== null && p.decks[p.avantage][0] === a).length;
    return { n: l.length, gagne, perd, points };
  };
  lignes.push('Victoires du deck de la ligne contre celui de la colonne : pourcentage des parties, puis victoires et défaites (le reste : parties arrêtées à la limite de tours). « Aux points » ajoute les parties arrêtées où ce deck dominait nettement.', '',
    `| | ${DECKS.map(nom).join(' | ')} | Total | Aux points |`, `| --- | ${DECKS.map(() => '---').join(' | ')} | --- | --- |`);
  const totaux: { deck: Deck; gagne: number; perd: number; points: number; n: number }[] = [];
  for (const a of DECKS) {
    let g = 0, pd = 0, pts = 0, n = 0;
    const cases = DECKS.map((b) => {
      if (a === b) return '—';
      const d = duel(a, b);
      g += d.gagne; pd += d.perd; pts += d.points; n += d.n;
      return `${pc(d.gagne, d.n)} (${d.gagne}-${d.perd})`;
    });
    totaux.push({ deck: a, gagne: g, perd: pd, points: pts, n });
    lignes.push(`| **${nom(a)}** | ${cases.join(' | ')} | **${pc(g, n)}** (${g}-${pd}) | ${pc(pts, n)} |`);
  }
  totaux.sort((x, y) => y.gagne / y.n - x.gagne / x.n);
  lignes.push('', `Classement (victoires) : ${totaux.map((t) => `${nom(t.deck)} ${pc(t.gagne, t.n)}`).join(', ')}.`);
  totaux.sort((x, y) => y.points / y.n - x.points / x.n);
  lignes.push('', `Classement aux points : ${totaux.map((t) => `${nom(t.deck)} ${pc(t.points, t.n)}`).join(', ')}.`, '');

  // Premier et second joueur.
  const ordre = (l: Partie[]) => {
    const premier = l.filter((p) => p.vainqueur === p.premier).length;
    const nuls = l.filter((p) => p.vainqueur === null).length;
    const ptsPremier = l.filter((p) => p.avantage === p.premier).length;
    const ptsSecond = l.filter((p) => p.avantage !== null && p.avantage !== p.premier).length;
    return `${l.length} | ${pc(premier, l.length)} | ${pc(l.length - premier - nuls, l.length)} | ${pc(nuls, l.length)} | ${pc(ptsPremier, l.length)} | ${pc(ptsSecond, l.length)} |`;
  };
  const miroirs = mono.filter((p) => p.decks[0][0] === p.decks[1][0]);
  lignes.push('## Premier et second joueur', '', '| Parties | Nombre | Le premier gagne | Le second gagne | Arrêtées à la limite | Premier, aux points | Second, aux points |', '| --- | --- | --- | --- | --- | --- | --- |',
    `| Toutes | ${ordre(parties)}`, `| Un deck chacun | ${ordre(mono)}`,
    `| Miroirs (même deck des deux côtés) | ${ordre(miroirs)}`, `| Deux decks chacun | ${ordre(duo)}`,
    ...DECKS.map((d) => `| Miroir ${nom(d)} | ${ordre(miroirs.filter((p) => p.decks[0][0] === d))}`), '');
  const conclues = parties.filter((p) => p.vainqueur !== null);
  const courtes = conclues.filter((p) => p.tours <= 40);
  lignes.push(`Parties conclues en 20 tours par joueur ou moins (${courtes.length}) : le premier joueur en gagne ${pc(courtes.filter((p) => p.vainqueur === p.premier).length, courtes.length)}.`, '');

  // Fins de partie.
  const moyenne = (l: number[]) => (l.length ? (l.reduce((s, x) => s + x, 0) / l.length).toFixed(1) : '—');
  const raisons = new Map<string, number>();
  for (const p of parties) raisons.set(p.raison, (raisons.get(p.raison) ?? 0) + 1);
  const tranches = [[0, 20], [21, 40], [41, 60], [61, 80], [81, 999]].map(([a, b]) => parties.filter((p) => p.tours >= a && p.tours <= b).length);
  lignes.push('## Fins de partie', '',
    ...[...raisons].sort((a, b) => b[1] - a[1]).map(([r, n]) => `- ${r} : ${n} (${pc(n, parties.length)}).`), '',
    `Durée, en tours de joueur : ${tranches[0]} parties de 20 tours ou moins, ${tranches[1]} de 21 à 40, ${tranches[2]} de 41 à 60, ${tranches[3]} de 61 à 80, ${tranches[4]} arrêtées à la limite.`, '',
    `Vrai Empereur du vainqueur : ${moyenne(conclues.map((p) => p.pv[p.vainqueur!]))} PV restants en moyenne (10 au départ). Parties arrêtées : ${moyenne(parties.filter((p) => p.vainqueur === null).flatMap((p) => p.pv))} PV en moyenne, ${Math.max(0, ...parties.flatMap((p) => p.pv))} au plus haut.`, '',
    `Ressources non dépensées à la fin, par joueur : ${moyenne(parties.flatMap((p) => p.reserve.map((r) => r.po)))} PO et ${moyenne(parties.flatMap((p) => p.reserve.map((r) => r.faveurs)))} faveurs en moyenne (parties de 40 tours ou moins : ${moyenne(parties.filter((p) => p.tours <= 40).flatMap((p) => p.reserve.map((r) => r.po)))} PO et ${moyenne(parties.filter((p) => p.tours <= 40).flatMap((p) => p.reserve.map((r) => r.faveurs)))} faveurs).`, '');

  // Deux decks chacun.
  if (duo.length) {
    lignes.push('## Deux decks chacun', '', `${duo.length} parties ; ${tours(duo)} tours par joueur en moyenne ; ${pc(duo.filter((p) => p.vainqueur === null).length, duo.length)} de parties arrêtées à la limite.`, '',
      'Taux de victoire d\'un joueur selon les decks où il pioche (les parties où les deux joueurs ont le deck comptent des deux côtés) :', '',
      '| Deck | Parties | Victoires | Défaites | Arrêtées | Aux points |', '| --- | --- | --- | --- | --- | --- |');
    for (const d of DECKS) {
      let n = 0, g = 0, pd = 0, pts = 0;
      for (const p of duo) for (const j of [0, 1] as const) {
        if (!p.decks[j].includes(d)) continue;
        n++;
        if (p.vainqueur === j) g++; else if (p.vainqueur !== null) pd++;
        if (p.avantage === j) pts++;
      }
      lignes.push(`| ${nom(d)} | ${n} | ${pc(g, n)} | ${pc(pd, n)} | ${pc(n - g - pd, n)} | ${pc(pts, n)} |`);
    }
    lignes.push('');
  }

  // Cartes : taux de victoire du joueur qui a joué la carte.
  const cartes = new Map<string, { n: number; g: number }>();
  let decisives = 0, gagnees = 0;
  for (const p of parties) {
    if (p.vainqueur === null) continue;
    decisives += 2; gagnees += 1;
    for (const j of [0, 1] as const) for (const id of new Set(p.jouees[j])) {
      const c = cartes.get(id) ?? { n: 0, g: 0 };
      c.n++; if (p.vainqueur === j) c.g++;
      cartes.set(id, c);
    }
  }
  const seuil = Math.max(12, Math.round(parties.length / 40));
  const classees = [...cartes].filter(([, c]) => c.n >= seuil).map(([id, c]) => ({ id, ...c, taux: c.g / c.n })).sort((a, b) => b.taux - a.taux);
  const ligne = (c: (typeof classees)[number]) => {
    const m = MODELES.get(c.id)!;
    return `| ${m.nom} | ${m.deck === 'universelles' ? 'Universelles' : nom(m.deck as Deck)} | ${m.rarete} ${m.categorie.toLowerCase()} | ${c.n} | ${Math.round(100 * c.taux)} % |`;
  };
  const entete = ['| Carte | Deck | Nature | Parties | Victoires |', '| --- | --- | --- | --- | --- |'];
  lignes.push('## Cartes', '', `Taux de victoire du joueur qui a joué la carte au moins une fois dans la partie (parties arrêtées à la limite exclues ; cartes jouées dans ${seuil} parties ou plus : ${classees.length} sur ${cartes.size} jouées). La moyenne est de ${pc(gagnees, decisives)} par construction. Une carte chère est jouée tard, donc plus souvent par le joueur qui a tenu : à lire avec prudence.`, '',
    '### Les 20 plus hautes', '', ...entete, ...classees.slice(0, 20).map(ligne), '', '### Les 20 plus basses', '', ...entete, ...classees.slice(-20).reverse().map(ligne), '');
  const jamais = [...MODELES.values()].filter((m) => !m.recompense && !cartes.has(m.id)).map((m) => m.nom);
  lignes.push(`Cartes jamais jouées par l'IA dans une partie décidée (${jamais.length}) : ${jamais.join(', ') || 'aucune'}.`, '');
  return lignes.join('\n');
}

// ---------------------------------------------------------------- lancement

if (lot) {
  process.stdout.write(JSON.stringify(jouerLot(lot[0], lot[1])));
} else {
  const n = Math.max(1, Math.min(availableParallelism(), 8));
  const debut = Date.now();
  const total = programme().length;
  console.error(`${total} parties sur ${n} processus…`);
  const lots = await Promise.all(Array.from({ length: n }, (_, i) => new Promise<Partie[]>((ok, ko) => {
    const enfant = spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), ...nombres.map(String), '--lot', `${i}/${n}`], { stdio: ['ignore', 'pipe', 'inherit'] });
    let sortie = '';
    enfant.stdout.on('data', (d) => { sortie += d; });
    enfant.on('close', (code) => (code === 0 ? ok(JSON.parse(sortie)) : ko(new Error(`lot ${i} : code ${code}`))));
  })));
  const parties = lots.flat();
  const texte = bilan(parties);
  console.log(texte);
  console.error(`${parties.length} parties en ${Math.round((Date.now() - debut) / 1000)} s.`);
  if (args.includes('--rapport')) writeFileSync(new URL('../docs/simulations-decks.md', import.meta.url), texte);
  const json = args.indexOf('--json');
  if (json >= 0) writeFileSync(args[json + 1], JSON.stringify(parties));
}
