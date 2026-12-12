// Suivi de l'étape 4 : pour chaque carte, son effet est-il implémenté (toutes ses briques et déclencheurs existent
// dans le moteur) et testé (un test de tests/cartes/ porte son id) ?
//
//   node outils/suivi-cartes.ts             affiche le résumé
//   node outils/suivi-cartes.ts --rapport   écrit aussi docs/suivi-cartes.md

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { MODELES, NOMS_DECKS, toutesLesBriques } from '../src/moteur/cartes.ts';
import { BRIQUES_IMPLEMENTEES, DECLENCHEURS_IMPLEMENTES, GESTIONNAIRES_IMPLEMENTES } from '../src/moteur/implementees.ts';
import type { Deck, Modele } from '../src/moteur/types.ts';

const racine = join(import.meta.dirname, '..');
const dossierTests = join(racine, 'tests', 'cartes');

type EtatTest = 'testée' | 'à corriger' | 'non testée';

/** Lit les tests par carte : `it('<id> …'` = testée ; `it.todo` / `it.skip` = à corriger. */
function lireTests(): Map<string, EtatTest> {
  const etats = new Map<string, EtatTest>();
  if (!existsSync(dossierTests)) return etats;
  for (const f of readdirSync(dossierTests).filter((n) => n.endsWith('.test.ts'))) {
    const texte = readFileSync(join(dossierTests, f), 'utf8');
    for (const m of texte.matchAll(/\bit(\.todo|\.skip|\.fails)?\(\s*['"`]([a-z0-9-]+)/g)) {
      const id = m[2];
      if (!MODELES.has(id)) continue;
      const etat: EtatTest = m[1] ? 'à corriger' : 'testée';
      // Une carte avec au moins un test actif et un test en attente reste « à corriger ».
      const avant = etats.get(id);
      etats.set(id, avant === 'à corriger' || etat === 'à corriger' ? 'à corriger' : 'testée');
    }
  }
  return etats;
}

function manquants(m: Modele): string[] {
  const liste = new Set<string>();
  for (const cap of m.capacites) {
    if (!DECLENCHEURS_IMPLEMENTES.has(cap.declencheur)) liste.add(`déclencheur ${cap.declencheur}`);
    for (const b of toutesLesBriques(cap.effets)) {
      if (b.brique === 'special') { if (!GESTIONNAIRES_IMPLEMENTES.has(String(b.gestionnaire))) liste.add(`spécial ${String(b.gestionnaire)}`); } else if (!BRIQUES_IMPLEMENTEES.has(b.brique)) liste.add(b.brique);
    }
  }
  return [...liste];
}

const tests = lireTests();
const VAGUE: Record<string, number> = { Commun: 1, Rare: 2, 'Épique': 3 };
const vagueDe = (m: Modele) => (m.deck === 'universelles' ? 1 : VAGUE[m.rarete]);
// Les cartes des decks ; les cartes Récompense (obtenues par une quête) ont leur propre ligne et leur propre section.
const modeles = [...MODELES.values()].filter((m) => !m.recompense);
const recompenses = [...MODELES.values()].filter((m) => m.recompense);

const lignesResume: string[] = [];
for (const v of [1, 2, 3]) {
  const l = modeles.filter((m) => vagueDe(m) === v);
  const impl = l.filter((m) => m.implemente).length;
  const ok = l.filter((m) => tests.get(m.id) === 'testée').length;
  lignesResume.push(`| Vague ${v} | ${l.length} | ${impl} | ${ok} | ${l.filter((m) => tests.get(m.id) === 'à corriger').length} |`);
}
const total = `| Total | ${modeles.length} | ${modeles.filter((m) => m.implemente).length} | ${modeles.filter((m) => tests.get(m.id) === 'testée').length} | ${modeles.filter((m) => tests.get(m.id) === 'à corriger').length} |`;
const ligneRecompenses = `| Récompenses | ${recompenses.length} | ${recompenses.filter((m) => m.implemente).length} | ${recompenses.filter((m) => tests.get(m.id) === 'testée').length} | ${recompenses.filter((m) => tests.get(m.id) === 'à corriger').length} |`;
const resume = ['| | Cartes | Implémentées | Testées | Test en attente |', '| --- | --- | --- | --- | --- |', ...lignesResume, total, ligneRecompenses].join('\n');

console.log(resume);

if (process.argv.includes('--rapport')) {
  const ordreDecks: (Deck | 'universelles')[] = ['universelles', 'khim_tay', 'hera', 'filitus', 'renanda'];
  const ordreRarete = ['Commun', 'Rare', 'Épique'];
  const section = (titre: string, liste: Modele[]) => {
    const l = liste.slice().sort((a, b) => ordreRarete.indexOf(a.rarete) - ordreRarete.indexOf(b.rarete) || a.nom.localeCompare(b.nom, 'fr'));
    const lignes = l.map((m) => {
      const manque = manquants(m);
      const impl = m.implemente ? 'oui' : `non (${manque.join(', ')})`;
      return `| ${m.nom} | \`${m.id}\` | ${m.rarete} | ${m.categorie} | ${m.recompense ? '—' : vagueDe(m)} | ${impl} | ${tests.get(m.id) ?? 'non testée'} |`;
    });
    return `## ${titre}\n\n| Carte | Id | Rareté | Catégorie | Vague | Implémentée | Test |\n| --- | --- | --- | --- | --- | --- | --- |\n${lignes.join('\n')}`;
  };
  const sections = ordreDecks.map((d) => section(d === 'universelles' ? 'Universelles' : NOMS_DECKS[d], modeles.filter((m) => m.deck === d)));
  if (recompenses.length) sections.push(section('Récompenses (obtenues par une quête)', recompenses));
  const texte = `# Suivi des cartes (étape 4)

Produit par \`node outils/suivi-cartes.ts --rapport\` : ne pas modifier à la main.

- **Implémentée** : toutes les briques et tous les déclencheurs de sa traduction existent dans le moteur.
- **Testée** : un test de \`tests/cartes/\` vérifie son effet. « Test en attente » : le test existe mais est marqué \`todo\` ou \`skip\` (effet à corriger).
- Toutes les cartes passent en plus le test de fumée (\`tests/fumee.test.ts\`) : jouées dans une position chargée, sans erreur du moteur.

${resume}

${sections.join('\n\n')}
`;
  writeFileSync(join(racine, 'docs', 'suivi-cartes.md'), texte);
  console.log('docs/suivi-cartes.md écrit.');
}
