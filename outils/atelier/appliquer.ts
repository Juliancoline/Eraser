// Reporte dans le jeu les modifications faites dans l'atelier des cartes.
//
//   node --experimental-strip-types outils/atelier/appliquer.ts modifs.json   applique les modifications
//   node --experimental-strip-types outils/atelier/appliquer.ts --csv         réécrit seulement le CSV
//
// modifs.json : un tableau de { id, champs } (les documents de la collection « modifs » de l'atelier), cartes et jetons.
// Les fichiers data/cartes/*.json sont mis à jour, puis data/toutes-les-cartes.csv est réécrit à partir d'eux.
// Le rapport liste les cartes dont l'effet a changé : leur traduction (data/effets) est à revoir à la main.

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const racine = fileURLToPath(new URL('../../', import.meta.url));
const FICHIERS = ['khim-tay', 'hera', 'filitus', 'renanda', 'universelles'] as const;
const FICHIER_DU_DECK: Record<string, (typeof FICHIERS)[number]> = {
  'Khim Tay': 'khim-tay', Héra: 'hera', Filitus: 'filitus', Renanda: 'renanda', Universelles: 'universelles',
};
const CHAMPS_PERMIS = new Set(['nom', 'deck', 'rarete', 'categorie', 'cout_dollars', 'cout_faveurs', 'cout_faveurs_texte', 'atk', 'pv',
  'deplacement', 'portee', 'effet', 'types', 'archetype', 'decks', 'exemplaires', 'statut', 'note']);

const CHAMPS_JETON = new Set(['nom', 'deck', 'atk', 'pv', 'deplacement', 'portee', 'types', 'invoque_par']);

type Carte = Record<string, unknown> & { id: string };
const chemin = (f: string) => `${racine}data/cartes/${f}.json`;
const lire = (f: string) => JSON.parse(readFileSync(chemin(f), 'utf8')) as Carte[];
const ecrire = (f: string, cartes: Carte[]) => writeFileSync(chemin(f), JSON.stringify(cartes, null, 2));

/** Réécrit data/toutes-les-cartes.csv à partir des fichiers JSON (même format que l'export : « ; », UTF-8 avec BOM, lignes terminées par CRLF). */
export function ecrireCsv(): void {
  const colonnes = ['id', 'deck', 'nom', 'rarete', 'categorie', 'cout_dollars', 'cout_faveurs', 'atk', 'pv', 'deplacement', 'portee',
    'effet', 'types', 'archetype', 'decks', 'exemplaires', 'statut', 'note'];
  const cellule = (v: unknown, k: string) => {
    const t = v === null || v === undefined ? '' : Array.isArray(v) ? v.join(k === 'decks' ? ' + ' : ', ') : String(v);
    return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  const lignes = FICHIERS.flatMap((f) => lire(f)).map((c) => colonnes.map((k) => cellule(k === 'cout_faveurs' ? c.cout_faveurs_texte : c[k], k)).join(';'));
  writeFileSync(`${racine}data/toutes-les-cartes.csv`, `\uFEFF${[colonnes.join(';'), ...lignes].join('\r\n')}\r\n`);
}

function appliquer(modifs: { id: string; champs: Record<string, unknown> }[]): void {
  const fichiers = Object.fromEntries(FICHIERS.map((f) => [f, lire(f)])) as Record<string, Carte[]>;
  const jetons = lire('jetons');
  const effetsChanges: string[] = [];
  const nomsChanges: string[] = [];
  for (const m of modifs) {
    // Jeton : son propre fichier, ses propres champs, et il n'est pas dans le CSV.
    const jeton = jetons.find((j) => j.id === m.id);
    if (jeton) {
      const lignes: string[] = [];
      for (const [k, v] of Object.entries(m.champs)) {
        if (!CHAMPS_JETON.has(k)) { lignes.push(`  ? champ inconnu « ${k} » ignoré`); continue; }
        lignes.push(`  ${k} : ${JSON.stringify(jeton[k])} → ${JSON.stringify(v)}`);
        if (k === 'nom') nomsChanges.push(`${jeton[k]} → ${v}`);
        jeton[k] = v;
      }
      console.log(`✓ jeton ${jeton.nom} (${m.id})\n${lignes.join('\n')}`);
      continue;
    }
    const f = FICHIERS.find((x) => fichiers[x].some((c) => c.id === m.id));
    if (!f) { console.log(`✗ ${m.id} : carte introuvable, ignorée.`); continue; }
    const carte = fichiers[f].find((c) => c.id === m.id)!;
    const lignes: string[] = [];
    for (const [k, v] of Object.entries(m.champs)) {
      if (!CHAMPS_PERMIS.has(k)) { lignes.push(`  ? champ inconnu « ${k} » ignoré`); continue; }
      lignes.push(`  ${k} : ${JSON.stringify(carte[k])} → ${JSON.stringify(v)}`);
      carte[k] = v;
      if (k === 'effet') effetsChanges.push(m.id);
    }
    // Changement de deck : la carte passe dans le fichier de son nouveau deck (son id ne change pas).
    const cible = FICHIER_DU_DECK[String(carte.deck)];
    if (cible && cible !== f) {
      fichiers[f] = fichiers[f].filter((c) => c.id !== m.id);
      fichiers[cible].push(carte);
      lignes.push(`  déplacée de data/cartes/${f}.json vers data/cartes/${cible}.json (traduction à déplacer aussi)`);
    }
    console.log(`✓ ${carte.nom} (${m.id})\n${lignes.join('\n')}`);
  }
  for (const f of FICHIERS) ecrire(f, fichiers[f]);
  ecrire('jetons', jetons);
  ecrireCsv();
  console.log(`\n${modifs.length} carte(s) traitée(s) ; data/cartes et data/toutes-les-cartes.csv mis à jour.`);
  if (nomsChanges.length) console.log(`Jeton renommé (${nomsChanges.join(' ; ')}) : revoir le texte des cartes qui le citent et leur champ invoque_par.`);
  if (effetsChanges.length) console.log(`Effet changé, traduction à revoir dans data/effets : ${effetsChanges.join(', ')}`);
}

const arg = process.argv[2];
if (arg === '--csv') { ecrireCsv(); console.log('data/toutes-les-cartes.csv réécrit.'); }
else if (arg) appliquer(JSON.parse(readFileSync(arg, 'utf8')));
else console.log('Usage : appliquer.ts modifs.json | --csv');
