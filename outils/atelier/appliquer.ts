// Reporte dans le jeu les modifications faites dans l'atelier des cartes.
//
//   node --experimental-strip-types outils/atelier/appliquer.ts modifs.json            applique les modifications
//   node --experimental-strip-types outils/atelier/appliquer.ts --quetes quetes.json   copie les quêtes dans data/quetes.json
//   node --experimental-strip-types outils/atelier/appliquer.ts --decks decks.json     reporte les decks dans data/decks-depart.json
//   node --experimental-strip-types outils/atelier/appliquer.ts --lexique lexique.json reporte les mots-clés et effets dans data/lexique.json
//   node --experimental-strip-types outils/atelier/appliquer.ts --paquets paquets.json reporte les règles des paquets dans data/paquets.json
//   node --experimental-strip-types outils/atelier/appliquer.ts --avis avis.json       reporte les avis sur les illustrations dans data/illustrations.json
//   node --experimental-strip-types outils/atelier/appliquer.ts --archetypes a.json    reporte les gabarits des archétypes (data/archetypes.json) et les pions qui les suivaient
//   node --experimental-strip-types outils/atelier/appliquer.ts --csv                  réécrit seulement le CSV
//
// modifs.json : un tableau de { id, champs, modifie_le } (les documents de la collection « modifs » de l'atelier), cartes
// et jetons. Chaque document appliqué est noté dans outils/atelier/reportees.json (id → modifie_le) : un document déjà
// noté avec la même date est sauté, et la page de l'atelier ne le montre plus comme une modification en attente.
// Un document { id, nouvelle: true, genre, champs } est une carte créée dans l'atelier : « carte » va dans le fichier de
// son deck, « jeton » dans jetons.json, « recompense » dans data/cartes/recompenses.json (créé au besoin ; le jeu le lit
// depuis le 12/12/2026 : sa traduction va dans data/effets/recompenses.json ; il n'est pas dans le CSV), « empereur » dans
// data/cartes/empereurs.json (13/12/2026 ; traduction dans data/effets/empereurs.json ; pas dans le CSV non plus).
// Les fichiers data/cartes/*.json sont mis à jour, puis data/toutes-les-cartes.csv est réécrit à partir d'eux.
// Le rapport liste les cartes dont l'effet a changé et les cartes ajoutées : leur traduction (data/effets) est à écrire
// ou à revoir à la main.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ARCHETYPES, archetypeDe, notationArchetype, suitGabarit } from '../../src/moteur/archetypes.ts';
import { lireMouvement } from '../../src/moteur/notation.ts';

const racine = fileURLToPath(new URL('../../', import.meta.url));
const FICHIERS = ['khim-tay', 'hera', 'filitus', 'renanda', 'universelles'] as const;
const FICHIER_DU_DECK: Record<string, (typeof FICHIERS)[number]> = {
  'Khim Tay': 'khim-tay', Héra: 'hera', Filitus: 'filitus', Renanda: 'renanda', Universelles: 'universelles',
};
const CHAMPS_PERMIS = new Set(['nom', 'deck', 'rarete', 'categorie', 'cout_dollars', 'cout_faveurs', 'cout_faveurs_texte', 'atk', 'pv',
  'deplacement', 'portee', 'effet', 'ambiance', 'lore', 'description_image', 'types', 'archetype', 'decks', 'exemplaires', 'statut', 'note']);

const CHAMPS_JETON = new Set(['nom', 'deck', 'atk', 'pv', 'deplacement', 'portee', 'types', 'mots_cles', 'effet', 'invoque_par', 'ambiance', 'description_image']);

/** Champs d'une carte, dans l'ordre des fichiers de data/cartes. */
const ORDRE = ['nom', 'deck', 'rarete', 'categorie', 'cout_dollars', 'cout_faveurs', 'cout_faveurs_texte', 'atk', 'pv', 'deplacement', 'portee',
  'effet', 'ambiance', 'lore', 'description_image', 'types', 'archetype', 'decks', 'exemplaires', 'statut', 'note'];
const ORDRE_JETON = ['nom', 'deck', 'atk', 'pv', 'deplacement', 'portee', 'types', 'mots_cles', 'effet', 'invoque_par', 'ambiance', 'description_image'];

/** Champs de texte facultatifs, absents du fichier quand ils sont vides. */
const FACULTATIFS = new Set(['ambiance', 'lore', 'description_image']);

/**
 * Texte d'ambiance, histoire (lore) et description de l'image (17/12/2026 : ce que l'illustration de la carte doit
 * montrer, pour Claude, qui y ajoutera le style commun de data/images-cartes.json) : facultatifs.
 */
function poser(carte: Carte, k: string, v: unknown): void {
  if (!FACULTATIFS.has(k)) carte[k] = v;
  else if (String(v ?? '').trim()) carte[k] = String(v).trim();
  else delete carte[k];
}

type Carte = Record<string, unknown> & { id: string };

/** Champ archetype d'une carte : l'archétype tiré de ses types pour un pion, null sinon (data/archetypes.json). */
function poserArchetype(c: Carte): void {
  c.archetype = c.categorie === 'Pion' ? archetypeDe(c.types as string[] | undefined, c as { deplacement?: unknown; portee?: unknown }) : null;
}
interface Modif { id: string; champs: Record<string, unknown>; nouvelle?: boolean; genre?: 'carte' | 'recompense' | 'empereur' | 'jeton'; modifie_le?: string }
const CHEMIN_REPORTEES = `${racine}outils/atelier/reportees.json`;
/** Les documents déjà reportés dans le jeu : id → date (« modifie_le ») du document reporté. */
const lireReportees = () => (existsSync(CHEMIN_REPORTEES) ? JSON.parse(readFileSync(CHEMIN_REPORTEES, 'utf8')) : {}) as Record<string, string>;
const chemin = (f: string) => `${racine}data/cartes/${f}.json`;
const lire = (f: string) => JSON.parse(readFileSync(chemin(f), 'utf8')) as Carte[];
const ecrire = (f: string, cartes: Carte[]) => writeFileSync(chemin(f), `${JSON.stringify(cartes, null, 2)}\n`);

/** Réécrit data/toutes-les-cartes.csv à partir des fichiers JSON (même format que l'export : « ; », UTF-8 avec BOM, lignes terminées par CRLF). */
export function ecrireCsv(): void {
  const colonnes = ['id', 'deck', 'nom', 'rarete', 'categorie', 'cout_dollars', 'cout_faveurs', 'atk', 'pv', 'deplacement', 'portee',
    'effet', 'types', 'archetype', 'decks', 'exemplaires', 'statut', 'note', 'ambiance', 'lore', 'description_image'];
  const cellule = (v: unknown, k: string) => {
    const t = v === null || v === undefined ? '' : Array.isArray(v) ? v.join(k === 'decks' ? ' + ' : ', ') : String(v);
    return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  const lignes = FICHIERS.flatMap((f) => lire(f)).map((c) => colonnes.map((k) => cellule(k === 'cout_faveurs' ? c.cout_faveurs_texte : c[k], k)).join(';'));
  writeFileSync(`${racine}data/toutes-les-cartes.csv`, `\uFEFF${[colonnes.join(';'), ...lignes].join('\r\n')}\r\n`);
}

function appliquer(tous: Modif[]): void {
  const reportees = lireReportees();
  const modifs = tous.filter((m) => !(m.modifie_le && reportees[m.id] === m.modifie_le));
  if (modifs.length < tous.length) console.log(`${tous.length - modifs.length} document(s) déjà reporté(s) (outils/atelier/reportees.json), sauté(s).\n`);
  const fichiers = Object.fromEntries(FICHIERS.map((f) => [f, lire(f)])) as Record<string, Carte[]>;
  const jetons = lire('jetons');
  // Cartes « Récompense » : un fichier à part, créé à la première récompense.
  const recompenses = existsSync(chemin('recompenses')) ? lire('recompenses') : [];
  // Cartes Empereur (13/12/2026) : un fichier à part, data/cartes/empereurs.json.
  const empereurs = existsSync(chemin('empereurs')) ? lire('empereurs') : [];
  const effetsChanges: string[] = [];
  const nomsChanges: string[] = [];
  const ajoutees: string[] = [];
  const recompensesARevoir: string[] = [];
  const empereursARevoir: string[] = [];
  const existe = (id: string) => jetons.some((j) => j.id === id) || recompenses.some((c) => c.id === id) || empereurs.some((c) => c.id === id) || FICHIERS.some((f) => fichiers[f].some((c) => c.id === id));
  for (const m of modifs) {
    // Carte créée dans l'atelier : ajoutée telle quelle, avec les seuls champs connus, dans l'ordre des fichiers.
    if (m.nouvelle && !existe(m.id)) {
      const genre = m.genre ?? 'carte';
      const inconnus = Object.keys(m.champs).filter((k) => !(genre === 'jeton' ? CHAMPS_JETON : CHAMPS_PERMIS).has(k));
      const carte: Carte = { id: m.id };
      for (const k of genre === 'jeton' ? ORDRE_JETON : ORDRE) if (k in m.champs) poser(carte, k, m.champs[k]);
      const cible = genre === 'jeton' ? 'jetons' : genre === 'recompense' ? 'recompenses' : genre === 'empereur' ? 'empereurs' : FICHIER_DU_DECK[String(carte.deck)];
      if (!cible) { console.log(`✗ ${m.id} : deck inconnu « ${carte.deck} », carte ignorée.`); continue; }
      if (genre === 'empereur') { carte.categorie = 'Empereur'; carte.exemplaires = 0; }
      (genre === 'jeton' ? jetons : genre === 'recompense' ? recompenses : genre === 'empereur' ? empereurs : fichiers[cible]).push(carte);
      if (genre === 'carte') ajoutees.push(m.id);
      if (genre === 'recompense') recompensesARevoir.push(m.id);
      if (genre === 'empereur') empereursARevoir.push(m.id);
      console.log(`+ ${carte.nom} (${m.id}) : ${genre === 'jeton' ? 'nouveau jeton' : genre === 'recompense' ? 'nouvelle carte Récompense' : genre === 'empereur' ? 'nouvel Empereur' : 'nouvelle carte'}, ajoutée à data/cartes/${cible}.json`
        + (inconnus.length ? `\n  ? champ(s) inconnu(s) ignoré(s) : ${inconnus.join(', ')}` : ''));
      continue;
    }
    // Carte Récompense déjà dans son fichier : mêmes champs qu'une carte ; elle n'est pas dans le CSV.
    const recompense = recompenses.find((c) => c.id === m.id);
    if (recompense) {
      const lignes: string[] = [];
      for (const [k, v] of Object.entries(m.champs)) {
        if (!CHAMPS_PERMIS.has(k)) { lignes.push(`  ? champ inconnu « ${k} » ignoré`); continue; }
        lignes.push(`  ${k} : ${JSON.stringify(recompense[k])} → ${JSON.stringify(v)}`);
        if (k === 'effet' && recompense[k] !== v) recompensesARevoir.push(m.id);
        poser(recompense, k, v);
      }
      console.log(`✓ récompense ${recompense.nom} (${m.id})\n${lignes.join('\n')}`);
      continue;
    }
    // Empereur déjà dans son fichier : mêmes champs qu'une carte ; il n'est pas dans le CSV.
    const empereur = empereurs.find((c) => c.id === m.id);
    if (empereur) {
      const lignes: string[] = [];
      for (const [k, v] of Object.entries(m.champs)) {
        if (!CHAMPS_PERMIS.has(k)) { lignes.push(`  ? champ inconnu « ${k} » ignoré`); continue; }
        if (k === 'categorie' && v !== 'Empereur') { lignes.push(`  ? catégorie « ${String(v)} » ignorée : un Empereur reste un Empereur`); continue; }
        lignes.push(`  ${k} : ${JSON.stringify(empereur[k])} → ${JSON.stringify(v)}`);
        if (k === 'effet' && empereur[k] !== v) empereursARevoir.push(m.id);
        poser(empereur, k, v);
      }
      console.log(`✓ Empereur ${empereur.nom} (${m.id})\n${lignes.join('\n')}`);
      continue;
    }
    // Jeton : son propre fichier, ses propres champs, et il n'est pas dans le CSV.
    const jeton = jetons.find((j) => j.id === m.id);
    if (jeton) {
      const lignes: string[] = [];
      for (const [k, v] of Object.entries(m.champs)) {
        if (!CHAMPS_JETON.has(k)) { lignes.push(`  ? champ inconnu « ${k} » ignoré`); continue; }
        lignes.push(`  ${k} : ${JSON.stringify(jeton[k])} → ${JSON.stringify(v)}`);
        if (k === 'nom') nomsChanges.push(`${jeton[k]} → ${v}`);
        poser(jeton, k, v);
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
      poser(carte, k, v);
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
  // Archétype (16/12/2026) : il se lit dans les types du pion (data/archetypes.json) ; le champ n'est qu'un rappel.
  for (const c of [...FICHIERS.flatMap((f) => fichiers[f]), ...recompenses]) poserArchetype(c);
  for (const f of FICHIERS) ecrire(f, fichiers[f]);
  ecrire('jetons', jetons);
  if (recompenses.length) ecrire('recompenses', recompenses);
  if (empereurs.length) ecrire('empereurs', empereurs);
  ecrireCsv();
  for (const m of modifs) if (m.modifie_le) reportees[m.id] = m.modifie_le;
  writeFileSync(CHEMIN_REPORTEES, `${JSON.stringify(Object.fromEntries(Object.entries(reportees).sort(([a], [b]) => a.localeCompare(b))), null, 2)}\n`);
  console.log(`\n${modifs.length} carte(s) traitée(s) ; data/cartes, data/toutes-les-cartes.csv et outils/atelier/reportees.json mis à jour.`);
  if (nomsChanges.length) console.log(`Jeton renommé (${nomsChanges.join(' ; ')}) : revoir le texte des cartes qui le citent et leur champ invoque_par.`);
  if (effetsChanges.length) console.log(`Effet changé, traduction à revoir dans data/effets : ${effetsChanges.join(', ')}`);
  if (empereursARevoir.length) {
    console.log(`Empereur créé ou changé : ${[...new Set(empereursARevoir)].join(', ')}. Le jeu le lit : écrire ou revoir sa traduction dans`
      + ' data/effets/empereurs.json (« au début de votre tour » ne joue qu\'une fois par tour, voir derive.ts) et ses tests dans tests/empereurs.test.ts.');
  }
  if (recompensesARevoir.length) {
    console.log(`Carte Récompense créée ou changée : ${[...new Set(recompensesARevoir)].join(', ')}. Le jeu la lit : écrire ou revoir sa traduction dans`
      + ' data/effets/recompenses.json (texte selon « Rédaction des cartes ») et son test dans tests/cartes/recompenses.test.ts.');
  }
  if (ajoutees.length) {
    console.log(`Carte ajoutée à un deck : ${ajoutees.join(', ')}. Le jeu la lit dès maintenant : écrire sa traduction dans data/effets et son test dans tests/cartes/,`
      + ' et revoir ce qui compte les cartes (224 modèles, 52 par deck, 130 cartes par deck en partie : tests, CLAUDE.md, livret).');
  }
}

/**
 * Copie les quêtes de l'atelier dans data/quetes.json, triées par id. Le jeu lit ce fichier (src/moteur/quetes.ts) ;
 * `node outils/verifier-effets.mjs` signale une quête qu'il ne sait pas suivre (carte inconnue, condition en texte libre).
 */
function ecrireQuetes(quetes: { id: string }[]): void {
  const tri = [...quetes].sort((a, b) => a.id.localeCompare(b.id));
  writeFileSync(`${racine}data/quetes.json`, `${JSON.stringify(tri, null, 2)}\n`);
  console.log(`data/quetes.json : ${tri.length} quête(s).`);
}

/**
 * Reporte les decks de l'atelier (documents de la collection « decks ») dans data/decks-depart.json : un deck proposé est
 * remplacé, un deck créé est ajouté à la fin. Chaque document reporté est noté dans reportees.json sous « decks/<id> »,
 * comme les cartes. Les decks sont ensuite vérifiés par tests/deck-par-joueur.test.ts (taille, exemplaires, ids).
 */
function ecrireDecks(docs: { id: string; nom?: string; depart?: boolean; divinite?: string; empereur?: string; archetype?: string; description?: string; plan?: string; note?: string; cartes?: { id: string; n: number }[]; modifie_le?: string }[]): void {
  const chemin = `${racine}data/decks-depart.json`;
  const fichier = JSON.parse(readFileSync(chemin, 'utf8')) as { decks: Record<string, unknown>[] };
  const reportees = lireReportees();
  let n = 0;
  for (const d of docs) {
    if (d.modifie_le && reportees[`decks/${d.id}`] === d.modifie_le) { console.log(`Deck ${d.id} : déjà reporté, sauté.`); continue; }
    const propre = {
      id: d.id, nom: (d.nom ?? '').trim(), depart: d.depart === true, divinite: d.divinite, ...((d.empereur ?? '').trim() ? { empereur: d.empereur!.trim() } : {}), archetype: (d.archetype ?? '').trim(), description: (d.description ?? '').trim(), plan: (d.plan ?? '').trim(),
      ...((d.note ?? '').trim() ? { note: d.note!.trim() } : {}),
      cartes: (d.cartes ?? []).filter((c) => c.n > 0).map((c) => ({ id: c.id, n: c.n })),
    };
    const i = fichier.decks.findIndex((x) => x.id === d.id);
    if (i >= 0) fichier.decks[i] = propre; else fichier.decks.push(propre);
    console.log(`Deck ${d.id} (${propre.nom}) : ${i >= 0 ? 'remplacé' : 'ajouté'}, ${propre.cartes.reduce((t, c) => t + c.n, 0)} cartes.`);
    if (d.modifie_le) reportees[`decks/${d.id}`] = d.modifie_le;
    n++;
  }
  const texte = JSON.stringify(fichier, null, 2).replace(/\{\s+"id": ("[^"]+"),\s+"n": (\d+)\s+\}/g, '{ "id": $1, "n": $2 }');
  writeFileSync(chemin, `${texte}\n`);
  writeFileSync(CHEMIN_REPORTEES, `${JSON.stringify(Object.fromEntries(Object.entries(reportees).sort(([a], [b]) => a.localeCompare(b))), null, 2)}\n`);
  console.log(`${n} deck(s) reporté(s) dans data/decks-depart.json. Lancer npm test (tests/deck-par-joueur.test.ts vérifie les decks).`);
}

/**
 * Mots-clés et effets spéciaux (onglet « Mots-clés et effets ») : chaque document remplace le texte et les valeurs de son
 * entrée de data/lexique.json (repérée par « cle » : nom du mot-clé ou id de l'effet) ; une entrée créée dans l'atelier
 * est ajoutée avec « a_implementer » (le jeu l'ignore tant que le moteur ne la joue pas). Les notes sont affichées, pas
 * écrites : ce sont des demandes à Claude. Chaque document reporté est noté dans reportees.json sous « lexique/<id> ».
 */
function ecrireLexique(docs: { id: string; genre?: string; cle?: string; nom?: string; famille?: string; regle?: string; rappel?: string; valeurs?: Record<string, number | boolean>; motif?: string; note?: string; modifie_le?: string }[]): void {
  const chemin = `${racine}data/lexique.json`;
  const fichier = JSON.parse(readFileSync(chemin, 'utf8')) as { mots_cles: Record<string, unknown>[]; effets: Record<string, unknown>[] };
  const reportees = lireReportees();
  let n = 0;
  for (const d of docs) {
    if (d.modifie_le && reportees[`lexique/${d.id}`] === d.modifie_le) { console.log(`${d.id} : déjà reporté, sauté.`); continue; }
    const nom = (d.nom ?? '').trim(), regle = (d.regle ?? '').trim(), rappel = (d.rappel ?? '').trim().replace(/\.$/, '');
    if (d.genre === 'effet') {
      const i = fichier.effets.findIndex((x) => x.id === d.cle);
      const ancien = i >= 0 ? fichier.effets[i]! : { id: d.id.replace(/^effet-/, ''), a_implementer: true };
      const propre: Record<string, unknown> = { ...ancien, nom, famille: (d.famille ?? '').trim() || ancien.famille || 'Plateau', regle, rappel };
      if (d.valeurs && Object.keys(d.valeurs).length) propre.valeurs = { ...(ancien.valeurs as object ?? {}), ...d.valeurs };
      if (d.motif !== undefined) propre.motif = d.motif.trim();
      if (i >= 0) fichier.effets[i] = propre; else fichier.effets.push(propre);
      console.log(`Effet ${propre.id} (${nom}) : ${i >= 0 ? 'remplacé' : 'ajouté, à implémenter'}.`);
    } else {
      const i = fichier.mots_cles.findIndex((x) => x.nom === d.cle);
      const ancien = i >= 0 ? fichier.mots_cles[i]! : { a_implementer: true };
      const propre = { ...ancien, nom, regle, rappel };
      if (i >= 0) fichier.mots_cles[i] = propre; else fichier.mots_cles.push(propre);
      console.log(`Mot-clé ${nom} : ${i >= 0 ? (d.cle !== nom ? `renommé (ancien nom ${d.cle} : réécrire les cartes, le type MotCle, dessin.ts et le d12 du catalogue)` : 'remplacé') : 'ajouté, à implémenter'}.`);
    }
    if ((d.note ?? '').trim()) console.log(`  Note de Julian : ${d.note!.trim()}`);
    if (d.modifie_le) reportees[`lexique/${d.id}`] = d.modifie_le;
    n++;
  }
  writeFileSync(chemin, `${JSON.stringify(fichier, null, 2)}\n`);
  writeFileSync(CHEMIN_REPORTEES, `${JSON.stringify(Object.fromEntries(Object.entries(reportees).sort(([a], [b]) => a.localeCompare(b))), null, 2)}\n`);
  console.log(`${n} entrée(s) reportée(s) dans data/lexique.json. Revoir le moteur si une règle change de sens, puis npm test.`);
}

/**
 * Règles des paquets (onglet « Paquets ») : le document « regles » de la collection « paquets » (seul, ou dans une
 * liste) remplace data/paquets.json, qui garde son texte d'explication. Les règles sont d'abord vérifiées par
 * erreursPaquets (src/moteur/paquets.ts) : rien n'est écrit si elles ne sont pas bonnes. Noté sous « paquets/regles ».
 */
async function ecrirePaquets(brut: unknown): Promise<void> {
  const { erreursPaquets } = await import('../../src/moteur/paquets.ts');
  const d = (Array.isArray(brut) ? brut.find((x) => (x as { id?: string })?.id === 'regles') ?? brut.find((x) => !['en-ligne', 'style-images'].includes((x as { id?: string })?.id ?? '')) : brut) as Record<string, unknown> | undefined;
  if (!d) { console.log('Aucun document « regles ».'); return; }
  const reportees = lireReportees();
  const modifie = typeof d.modifie_le === 'string' ? d.modifie_le : '';
  if (modifie && reportees['paquets/regles'] === modifie) { console.log('Règles des paquets : déjà reportées, sautées.'); return; }
  const chemin = `${racine}data/paquets.json`;
  const ancien = JSON.parse(readFileSync(chemin, 'utf8')) as { _lisezmoi?: string; paquets: { id: string }[]; gains: Record<string, number> };
  // Un réglage de gain apparu après l'enregistrement du document (22/12/2026 : contre les seconds comptes) garde la valeur du jeu.
  const gains = d.gains && typeof d.gains === 'object' ? { ...ancien.gains, ...(d.gains as Record<string, number>) } : d.gains;
  const regles = { monnaie: d.monnaie, paquets: d.paquets, versions: d.versions, protection: d.protection, gains, cadeau_depart: d.cadeau_depart };
  const erreurs = erreursPaquets(regles);
  if (erreurs.length) { console.log(`Règles des paquets refusées :\n  - ${erreurs.join('\n  - ')}`); process.exitCode = 1; return; }
  const ids = new Set((regles.paquets as { id: string }[]).map((p) => p.id));
  const retires = ancien.paquets.filter((p) => !ids.has(p.id)).map((p) => p.id);
  if (retires.length) console.log(`Attention : paquets retirés (${retires.join(', ')}) ; ceux que des joueurs ont déjà, pas encore ouverts, ne s'ouvriront plus.`);
  writeFileSync(chemin, `${JSON.stringify({ _lisezmoi: ancien._lisezmoi, ...regles }, null, 2)}\n`);
  if (typeof d.note === 'string' && d.note.trim()) console.log(`Note de Julian : ${d.note.trim()}`);
  if (modifie) reportees['paquets/regles'] = modifie;
  writeFileSync(CHEMIN_REPORTEES, `${JSON.stringify(Object.fromEntries(Object.entries(reportees).sort(([a], [b]) => a.localeCompare(b))), null, 2)}\n`);
  console.log('Règles des paquets reportées dans data/paquets.json. Lancer npm test (tests/paquets.test.ts), puis relire les textes de la boutique.');
}

/**
 * Règles des parties en ligne (onglet « Paquets », section « Parties en ligne ») : le document « en-ligne » de la
 * collection « paquets » (seul, ou dans une liste) remplace data/en-ligne.json, après vérification par erreursEnLigne
 * (src/moteur/en-ligne.ts) : rien n'est écrit si elles ne sont pas bonnes. Noté sous « paquets/en-ligne ».
 */
async function ecrireEnLigne(brut: unknown): Promise<void> {
  const { erreursEnLigne } = await import('../../src/moteur/en-ligne.ts');
  const d = (Array.isArray(brut) ? brut.find((x) => (x as { id?: string })?.id === 'en-ligne') : brut) as Record<string, unknown> | undefined;
  if (!d) { console.log('Aucun document « en-ligne ».'); return; }
  const reportees = lireReportees();
  const modifie = typeof d.modifie_le === 'string' ? d.modifie_le : '';
  if (modifie && reportees['paquets/en-ligne'] === modifie) { console.log('Règles des parties en ligne : déjà reportées, sautées.'); return; }
  const regles = { chrono: d.chrono, file: d.file, discussion: d.discussion };
  const erreurs = erreursEnLigne(regles);
  if (erreurs.length) { console.log(`Règles des parties en ligne refusées :\n  - ${erreurs.join('\n  - ')}`); process.exitCode = 1; return; }
  const chemin = `${racine}data/en-ligne.json`;
  const ancien = JSON.parse(readFileSync(chemin, 'utf8')) as { _lisezmoi?: string };
  writeFileSync(chemin, `${JSON.stringify({ _lisezmoi: ancien._lisezmoi, ...regles }, null, 2)}\n`);
  if (typeof d.note === 'string' && d.note.trim()) console.log(`Note de Julian : ${d.note.trim()}`);
  if (modifie) reportees['paquets/en-ligne'] = modifie;
  writeFileSync(CHEMIN_REPORTEES, `${JSON.stringify(Object.fromEntries(Object.entries(reportees).sort(([a], [b]) => a.localeCompare(b))), null, 2)}\n`);
  console.log('Règles des parties en ligne reportées dans data/en-ligne.json. Lancer npm test (tests/en-ligne.test.ts).');
}

/**
 * Style des images (onglet « Images ») : le document « style-images » de la collection « paquets » (seul, ou dans une
 * liste) remplace les consignes de data/images-cartes.json, qui garde sa note. Vérifié par erreursImages
 * (outils/atelier/images.ts) : rien n'est écrit si un texte manque. Noté sous « paquets/style-images ».
 */
function ecrireImages(brut: unknown): void {
  const NATURES = ['Pion', 'Sort', 'Bâtiment', 'Empereur', 'Jeton'], DIVINITES = ['Khim Tay', 'Héra', 'Filitus', 'Renanda', 'Universelles'];
  const d = (Array.isArray(brut) ? brut.find((x) => (x as { id?: string })?.id === 'style-images') : brut) as Record<string, unknown> | undefined;
  if (!d) { console.log('Aucun document « style-images ».'); return; }
  const reportees = lireReportees();
  const modifie = typeof d.modifie_le === 'string' ? d.modifie_le : '';
  if (modifie && reportees['paquets/style-images'] === modifie) { console.log('Style des images : déjà reporté, sauté.'); return; }
  const texte = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  const groupe = (v: unknown, cles: string[]) => Object.fromEntries(cles.map((c) => [c, texte((v as Record<string, unknown> | undefined)?.[c])]));
  // Types : un texte par type (peuple, nature, archétype), les vides sont laissés de côté ; un document d'avant les types garde ceux du jeu.
  const chemin = `${racine}data/images-cartes.json`;
  const ancien = JSON.parse(readFileSync(chemin, 'utf8')) as { _note?: string; types?: Record<string, string>; variations?: unknown };
  const brutTypes = d.types && typeof d.types === 'object' ? Object.entries(d.types as Record<string, unknown>) : Object.entries(ancien.types ?? {});
  const types = Object.fromEntries(brutTypes.map(([t, v]) => [t.trim().replace(/\s+/g, ' '), texte(v)] as const).filter(([t, v]) => t && v));
  const typesRefuses = Object.entries(types).filter(([t, v]) => t.length > 60 || v.length > 3000).map(([t]) => `types.${t}`);
  const consignes = { style: texte(d.style), a_eviter: texte(d.a_eviter), formats: groupe(d.formats, NATURES), couleurs: groupe(d.couleurs, DIVINITES), types };
  const manquants = [...typesRefuses, ['style', consignes.style], ['a_eviter', consignes.a_eviter], ...Object.entries(consignes.formats).map(([k, v]) => [`formats.${k}`, v]), ...Object.entries(consignes.couleurs).map(([k, v]) => [`couleurs.${k}`, v])]
    .filter(([, v]) => !v || v.length > 3000).map(([k]) => k);
  if (manquants.length) { console.log(`Style des images refusé (texte vide ou trop long) : ${manquants.join(', ')}`); process.exitCode = 1; return; }
  // Les variations (rendus, tons, lumières, cadrages) ne se règlent pas encore dans l'onglet : celles du jeu sont gardées.
  writeFileSync(chemin, `${JSON.stringify({ _note: ancien._note, ...consignes, ...(ancien.variations ? { variations: ancien.variations } : {}) }, null, 2)}\n`);
  if (texte(d.note)) console.log(`Note de Julian : ${texte(d.note)}`);
  if (modifie) reportees['paquets/style-images'] = modifie;
  writeFileSync(CHEMIN_REPORTEES, `${JSON.stringify(Object.fromEntries(Object.entries(reportees).sort(([a], [b]) => a.localeCompare(b))), null, 2)}\n`);
  console.log('Style des images reporté dans data/images-cartes.json. Relancer npm run atelier, puis publier.');
}

/**
 * Avis de Julian sur les illustrations (18/12/2026, collection « avis-illustrations » de l'atelier : un document par carte,
 * { avis: belle | moyenne | moche, empreinte, modifie_le }). Ils sont recopiés dans data/illustrations.json (champ « avis »
 * de chaque image) ; un avis donné sur une image refaite depuis (empreinte différente) est ignoré, et une image sans avis
 * dans la base perd le sien. Les documents restent dans la base, qui en garde la trace : rien n'est noté dans reportees.json.
 * Accepte un tableau ou un fichier de db_list (une ligne JSON par document, { id, data }).
 */
function ecrireAvis(chemin: string): void {
  const texte = readFileSync(chemin, 'utf8').trim();
  const brut: unknown[] = texte.startsWith('[') ? JSON.parse(texte) : texte.split('\n').filter((l) => l.trim().startsWith('{')).map((l) => JSON.parse(l));
  const docs = brut.map((x) => x as { id?: string; data?: Record<string, unknown> } & Record<string, unknown>)
    .map((x) => ({ id: String(x.id ?? ''), ...(x.data ?? x) } as { id: string; avis?: unknown; empreinte?: unknown }));
  const cheminManifeste = `${racine}data/illustrations.json`;
  const manifeste = JSON.parse(readFileSync(cheminManifeste, 'utf8')) as { images: Record<string, { empreinte: string; avis?: string }> };
  const compte: Record<string, number> = { belle: 0, moyenne: 0, moche: 0 };
  const perimes: string[] = [];
  for (const e of Object.values(manifeste.images)) delete e.avis;
  for (const d of docs) {
    const e = manifeste.images[d.id];
    if (!e || !['belle', 'moyenne', 'moche'].includes(String(d.avis))) continue;
    if (d.empreinte !== e.empreinte) { perimes.push(d.id); continue; }
    e.avis = String(d.avis);
    compte[e.avis]++;
  }
  writeFileSync(cheminManifeste, `${JSON.stringify(manifeste, null, 2)}\n`);
  const total = Object.keys(manifeste.images).length;
  console.log(`Avis reportés : ${compte.belle} belles, ${compte.moyenne} moyennes, ${compte.moche} moches, ${total - compte.belle - compte.moyenne - compte.moche} à noter (sur ${total} images).`);
  if (perimes.length) console.log(`Avis sur une image refaite depuis, ignorés : ${perimes.join(', ')}.`);
  if (compte.moche) console.log(`Moches : ${Object.entries(manifeste.images).filter(([, e]) => e.avis === 'moche').map(([id]) => id).join(', ')}.`);
}

/**
 * Gabarits des archétypes (onglet « Archétypes », 20/12/2026) : le document « archetypes » de la collection « paquets »
 * (seul, ou dans une liste), { gabarits: { <archétype>: { deplacement, portee } }, note, modifie_le }. Chaque gabarit
 * changé remplace celui de data/archetypes.json, et le déplacement et la portée de chaque pion, jeton ou Empereur de cet
 * archétype qui suivait l'ancien gabarit (data/cartes/*.json) ; les pions hors gabarit gardent les leurs et sont listés.
 * À lancer avant le report des modifications des cartes (une fiche qui change le déplacement ou la portée prime).
 * Noté sous « paquets/archetypes ».
 */
function ecrireArchetypes(brut: unknown): void {
  const d = (Array.isArray(brut) ? brut.find((x) => (x as { id?: string })?.id === 'archetypes') : brut) as Record<string, unknown> | undefined;
  if (!d) { console.log('Aucun document « archetypes ».'); return; }
  const reportees = lireReportees();
  const modifie = typeof d.modifie_le === 'string' ? d.modifie_le : '';
  if (modifie && reportees['paquets/archetypes'] === modifie) { console.log('Archétypes : déjà reportés, sautés.'); return; }
  const propre = (v: unknown) => String(v ?? '').replace(/\s+/g, ' ').trim().toUpperCase().replace(/^0 .*$/, '0');
  const anciens = new Map(ARCHETYPES.map((a) => [a.nom, { ...a }]));
  const gabarits = new Map<string, { deplacement: string; portee: string }>();
  const erreurs: string[] = [];
  for (const [nom, g] of Object.entries((d.gabarits ?? {}) as Record<string, Record<string, unknown>>)) {
    const a = anciens.get(nom);
    if (!a) { erreurs.push(`archétype inconnu : ${nom}`); continue; }
    const x = { deplacement: propre(g?.deplacement), portee: propre(g?.portee) };
    for (const [cle, v] of Object.entries(x)) {
      try { if (!v || v.length > 20) throw new Error('vide ou trop long'); lireMouvement(v); } catch (e) { erreurs.push(`${nom}, ${cle} « ${v} » : ${(e as Error).message}`); }
    }
    if (notationArchetype(x.deplacement) !== notationArchetype(a.deplacement) || notationArchetype(x.portee) !== notationArchetype(a.portee)) gabarits.set(nom, x);
  }
  if (erreurs.length) { console.log(`Archétypes refusés : ${erreurs.join(' ; ')}`); process.exitCode = 1; return; }
  // Les pions qui suivaient l'ancien gabarit prennent le nouveau ; les autres sont listés.
  const fichiers = [...FICHIERS, 'jetons', 'recompenses', 'empereurs'].filter((f) => existsSync(chemin(f)));
  const suivis: string[] = [], ecartes: string[] = [];
  for (const f of fichiers) {
    const cartes = lire(f);
    let change = false;
    for (const c of cartes) {
      if (!Array.isArray(c.types)) continue;
      const nom = archetypeDe(c.types as string[], c as { deplacement?: unknown; portee?: unknown });
      const g = nom ? gabarits.get(nom) : undefined;
      if (!nom || !g) continue;
      if (!suitGabarit(anciens.get(nom)!, c as { deplacement?: unknown; portee?: unknown })) { ecartes.push(`${c.nom} (${c.id}) : ${c.deplacement} | ${c.portee}`); continue; }
      c.deplacement = g.deplacement; c.portee = g.portee; change = true;
      suivis.push(`${c.nom} (${c.id})`);
    }
    if (change) ecrire(f, cartes);
  }
  // data/archetypes.json : une ligne par archétype, comme le fichier d'origine.
  const cheminArch = `${racine}data/archetypes.json`;
  const fichier = JSON.parse(readFileSync(cheminArch, 'utf8')) as { description: string; archetypes: { nom: string; deplacement: string; portee: string; representant: string | null }[] };
  for (const a of fichier.archetypes) { const g = gabarits.get(a.nom); if (g) { a.deplacement = g.deplacement; a.portee = g.portee; } }
  writeFileSync(cheminArch, `{\n  "description": ${JSON.stringify(fichier.description)},\n  "archetypes": [\n${fichier.archetypes.map((a) => `    { "nom": ${JSON.stringify(a.nom)}, "deplacement": ${JSON.stringify(a.deplacement)}, "portee": ${JSON.stringify(a.portee)}, "representant": ${JSON.stringify(a.representant)} }`).join(',\n')}\n  ]\n}\n`);
  ecrireCsv();
  for (const [nom, g] of gabarits) { const a = anciens.get(nom)!; console.log(`${nom} : déplacement ${a.deplacement} → ${g.deplacement}, portée ${a.portee} → ${g.portee}`); }
  console.log(`${suivis.length} pion(s) prennent leur nouveau gabarit${suivis.length ? ` : ${suivis.join(', ')}` : ''}.`);
  if (ecartes.length) console.log(`Hors gabarit, inchangés : ${ecartes.join(' ; ')}.`);
  if (typeof d.note === 'string' && d.note.trim()) console.log(`Note de Julian : ${d.note.trim()}`);
  if (modifie) reportees['paquets/archetypes'] = modifie;
  writeFileSync(CHEMIN_REPORTEES, `${JSON.stringify(Object.fromEntries(Object.entries(reportees).sort(([a], [b]) => a.localeCompare(b))), null, 2)}\n`);
  console.log('Archétypes reportés dans data/archetypes.json et data/cartes. Puis : tests des cartes touchées, npm run atelier, publier.');
}

const arg = process.argv[2];
if (arg === '--csv') { ecrireCsv(); console.log('data/toutes-les-cartes.csv réécrit.'); }
else if (arg === '--quetes' && process.argv[3]) ecrireQuetes(JSON.parse(readFileSync(process.argv[3], 'utf8')));
else if (arg === '--decks' && process.argv[3]) ecrireDecks(JSON.parse(readFileSync(process.argv[3], 'utf8')));
else if (arg === '--lexique' && process.argv[3]) ecrireLexique(JSON.parse(readFileSync(process.argv[3], 'utf8')));
else if (arg === '--paquets' && process.argv[3]) await ecrirePaquets(JSON.parse(readFileSync(process.argv[3], 'utf8')));
else if (arg === '--en-ligne' && process.argv[3]) await ecrireEnLigne(JSON.parse(readFileSync(process.argv[3], 'utf8')));
else if (arg === '--avis' && process.argv[3]) ecrireAvis(process.argv[3]);
else if (arg === '--images' && process.argv[3]) ecrireImages(JSON.parse(readFileSync(process.argv[3], 'utf8')));
else if (arg === '--archetypes' && process.argv[3]) ecrireArchetypes(JSON.parse(readFileSync(process.argv[3], 'utf8')));
else if (arg) appliquer(JSON.parse(readFileSync(arg, 'utf8')));
else console.log('Usage : appliquer.ts modifs.json | --quetes quetes.json | --decks decks.json | --lexique lexique.json | --paquets paquets.json | --en-ligne en-ligne.json | --images style-images.json | --avis avis.json | --archetypes archetypes.json | --csv');
