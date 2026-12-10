// Taux de victoire de batailles entre petites armées (src/simulation/armees.ts).
//   npm run armees                                  compositions de référence, 100 batailles chacune
//   npm run armees -- <armée A> <armée B> [n] [graine]
// Une armée est une liste d'ids de pions séparés par des virgules ; « id*3 » répète un pion. Exemple :
//   npm run armees -- filitus-chevalier,filitus-archer hera-guerrier*2 200

import { erreurArmee, nomArmee, serieDeBatailles } from '../src/simulation/armees.ts';

function lireArmee(texte: string): string[] {
  return texte.split(',').map((s) => s.trim()).filter(Boolean).flatMap((morceau) => {
    const [id, fois] = morceau.split('*');
    const n = fois === undefined ? 1 : Number(fois);
    if (!Number.isInteger(n) || n < 1) throw new Error(`Nombre de pions invalide dans « ${morceau} ».`);
    return Array.from({ length: n }, () => id.trim());
  });
}

function afficher(armeeA: string[], armeeB: string[], n: number, graine: number): void {
  const debut = Date.now();
  const r = serieDeBatailles(armeeA, armeeB, n, graine);
  const pc = (x: number) => `${x} (${Math.round((100 * x) / r.parties)} %)`.padEnd(10);
  console.log(`  A : ${nomArmee(armeeA)}  (${armeeA.join(', ')})`);
  console.log(`  B : ${nomArmee(armeeB)}  (${armeeB.join(', ')})`);
  console.log(`      sur ${n} batailles : A gagne ${pc(r.victoiresA)} B gagne ${pc(r.victoiresB)} nuls ${pc(r.nuls)}`
    + ` ${r.toursMoyens.toFixed(1)} tours en moyenne (${((Date.now() - debut) / 1000).toFixed(1)} s)\n`);
}

const [texteA, texteB, texteN, texteGraine] = process.argv.slice(2);
const n = Number(texteN ?? 100);
const graine = Number(texteGraine ?? 1);

if (texteA !== undefined) {
  if (texteB === undefined || !Number.isInteger(n) || n < 1 || !Number.isInteger(graine)) {
    console.error('Usage : npm run armees -- <armée A> <armée B> [nombre de batailles] [graine]');
    console.error('Exemple : npm run armees -- filitus-chevalier,filitus-archer hera-guerrier*2 200');
    process.exit(1);
  }
  let armees: [string[], string[]];
  try {
    armees = [lireArmee(texteA), lireArmee(texteB)];
  } catch (err) {
    console.error((err as Error).message);
    process.exit(1);
  }
  for (const [nom, a] of [['A', armees[0]], ['B', armees[1]]] as const) {
    const erreur = erreurArmee(a);
    if (erreur) { console.error(`Armée ${nom} : ${erreur}`); process.exit(1); }
  }
  console.log(`\nBataille entre deux armées (les camps commencent à tour de rôle) :\n`);
  afficher(armees[0], armees[1], n, graine);
} else {
  const triangle = (deck: string) => [`${deck}-chevalier`, `${deck}-guerrier`, `${deck}-archer`];
  const trois = (id: string) => [id, id, id];
  const compositions: [string, string[], string[]][] = [
    ['Triangle contre triangle (miroir, attendu proche de 50/50)', triangle('filitus'), triangle('filitus')],
    ['3 Guerriers contre 3 Chevaliers', trois('filitus-guerrier'), trois('filitus-chevalier')],
    ['3 Chevaliers contre 3 Archers', trois('filitus-chevalier'), trois('filitus-archer')],
    ['3 Archers contre 3 Guerriers', trois('filitus-archer'), trois('filitus-guerrier')],
    ['2 Guerriers et 1 Archer contre 2 Chevaliers et 1 Archer',
      ['filitus-guerrier', 'filitus-guerrier', 'filitus-archer'], ['filitus-chevalier', 'filitus-chevalier', 'filitus-archer']],
    ['Triangle de Filitus contre triangle de Héra', triangle('filitus'), triangle('hera')],
    ['Triangle de Filitus contre triangle de Khim Tay', triangle('filitus'), triangle('khim-tay')],
    ['Triangle de Filitus contre triangle de Renanda', triangle('filitus'), triangle('renanda')],
  ];
  console.log(`\nBatailles entre petites armées (${n} batailles par composition, les camps commencent à tour de rôle) :\n`);
  for (const [titre, a, b] of compositions) {
    console.log(`${titre}`);
    afficher(a, b, n, graine);
  }
  console.log('Vos propres armées : npm run armees -- <armée A> <armée B> [n] [graine], ids séparés par des virgules, « id*3 » pour répéter.');
}
