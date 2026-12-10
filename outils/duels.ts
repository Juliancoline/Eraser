// Taux de victoire des duels du triangle de base, pour les deux styles d'IA.
//   node outils/duels.ts [nombre de duels par paire, 100 par défaut]

import { serieDeDuels } from '../src/simulation/duel.ts';
import type { StyleIA } from '../src/simulation/duel.ts';

const n = Number(process.argv[2] ?? 100);
const paires = [['guerrier', 'chevalier'], ['chevalier', 'archer'], ['archer', 'guerrier']];
for (const ia of ['agressive', 'prudente'] as StyleIA[]) {
  console.log(`\nIA ${ia} (${n} duels par paire, cartes de Filitus) :`);
  for (const [a, b] of paires) {
    const r = serieDeDuels(`filitus-${a}`, `filitus-${b}`, n, ia);
    const pc = (x: number) => `${Math.round((100 * x) / r.parties)} %`;
    console.log(`  ${a.padEnd(9)} contre ${b.padEnd(9)} : ${pc(r.victoiresA)} / ${pc(r.victoiresB)} (nuls ${pc(r.nuls)})`);
  }
}
