// Écrit dist-atelier/cartes.json : les 224 cartes et les jetons tels que l'export du tableur les donne (data/cartes), avec ce que
// l'atelier lit dans les traductions pour les dessiner comme en jeu (largeur des pions bâtiments, mots-clés), puis les cartes
// « Récompense » de data/cartes/recompenses.json s'il existe (cartes obtenues par les quêtes), les Empereurs de
// data/cartes/empereurs.json (13/12/2026), les decks de départ et les cartes à revoir.
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const racine = fileURLToPath(new URL('../../', import.meta.url));
const lire = (chemin: string) => JSON.parse(readFileSync(racine + chemin, 'utf8'));

/** Fichier de data/cartes → famille utilisée par le dessin des cartes. */
const FICHIERS = { 'khim-tay': 'khim_tay', hera: 'hera', filitus: 'filitus', renanda: 'renanda', universelles: 'universelles' } as const;

interface Capacite { declencheur: string; effets: { brique: string; cases?: number }[] }

const cartes = Object.entries(FICHIERS).flatMap(([fichier, famille]) => {
  const traductions = lire(`data/effets/${fichier}.json`) as Record<string, { mots_cles?: string[]; capacites?: Capacite[] }>;
  return (lire(`data/cartes/${fichier}.json`) as Record<string, unknown>[]).map((c) => {
    const t = traductions[c.id as string];
    const largeur = (t?.capacites ?? []).flatMap((cap) => (cap.declencheur === 'aura' ? cap.effets : []))
      .find((e) => e.brique === 'largeur' && typeof e.cases === 'number')?.cases ?? 1;
    return { ...c, ambiance: c.ambiance ?? '', lore: c.lore ?? '', description_image: c.description_image ?? '', _fichier: fichier, _famille: famille, _largeur: largeur, _mots_cles: t?.mots_cles ?? [] };
  });
});

// Les jetons (data/cartes/jetons.json) : mêmes outils, mais leurs propres champs ; « categorie » ne sert qu'au tri.
const FAMILLE_DU_DECK: Record<string, string> = { 'Khim Tay': 'khim_tay', Héra: 'hera', Filitus: 'filitus', Renanda: 'renanda', Universelles: 'universelles' };
const jetons = (lire('data/cartes/jetons.json') as Record<string, unknown>[]).map((j) => ({
  ...j, effet: j.effet ?? '', ambiance: j.ambiance ?? '', description_image: j.description_image ?? '', categorie: 'Jeton', _jeton: true, _fichier: 'jetons', _famille: FAMILLE_DU_DECK[j.deck as string] ?? 'universelles', _largeur: 1, _mots_cles: [],
}));

// Les cartes « Récompense » : sans traduction, l'atelier lit leurs mots-clés dans leur texte.
const recompenses = (existsSync(racine + 'data/cartes/recompenses.json') ? lire('data/cartes/recompenses.json') as Record<string, unknown>[] : []).map((c) => ({
  ...c, ambiance: c.ambiance ?? '', lore: c.lore ?? '', description_image: c.description_image ?? '', _recompense: true, _fichier: 'recompenses', _famille: FAMILLE_DU_DECK[c.deck as string] ?? 'universelles', _largeur: 1, _mots_cles: [],
}));

// Les Empereurs : leurs mots-clés viennent de leur traduction, comme pour une carte.
const traductionsEmpereurs = existsSync(racine + 'data/effets/empereurs.json') ? lire('data/effets/empereurs.json') as Record<string, { mots_cles?: string[] }> : {};
const empereurs = (existsSync(racine + 'data/cartes/empereurs.json') ? lire('data/cartes/empereurs.json') as Record<string, unknown>[] : []).map((c) => ({
  ...c, ambiance: c.ambiance ?? '', lore: c.lore ?? '', description_image: c.description_image ?? '', _empereur: true, _fichier: 'empereurs', _famille: FAMILLE_DU_DECK[c.deck as string] ?? 'universelles', _largeur: 1,
  _mots_cles: traductionsEmpereurs[c.id as string]?.mots_cles ?? [],
}));

let commit = 'inconnu';
try { commit = execSync('git rev-parse --short HEAD', { cwd: racine, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { /* hors dépôt */ }
// Les documents « modifs » déjà reportés dans le jeu (id → date du document) : la page les ignore au lieu de les montrer
// comme des modifications en attente (ils ne peuvent pas toujours être effacés de la base, voir LISEZMOI.md).
const reportees = existsSync(racine + 'outils/atelier/reportees.json') ? lire('outils/atelier/reportees.json') as Record<string, string> : {};
// Les decks de départ du mode « un deck par joueur » et les cartes à revoir pour ce mode (onglet « Decks » de l'atelier).
const decksDepart = existsSync(racine + 'data/decks-depart.json') ? (lire('data/decks-depart.json') as { decks: unknown[] }).decks : [];
const aRevoir = existsSync(racine + 'data/mode-deck-a-revoir.json') ? lire('data/mode-deck-a-revoir.json') as { groupes: unknown[]; cartes: unknown[] } : { groupes: [], cartes: [] };
// Consignes communes aux images des cartes (17/12/2026) : l'atelier les ajoute à la description de chaque carte.
const images = existsSync(racine + 'data/images-cartes.json') ? lire('data/images-cartes.json') : null;
const sortie = { images, genere_le: new Date().toISOString(), commit, cartes: [...cartes, ...recompenses, ...empereurs, ...jetons], reportees, decks_depart: decksDepart, a_revoir: { groupes: aRevoir.groupes, cartes: aRevoir.cartes } };
writeFileSync(racine + 'dist-atelier/cartes.json', JSON.stringify(sortie));
console.log(`dist-atelier/cartes.json : ${cartes.length} cartes, ${recompenses.length} récompense(s), ${empereurs.length} Empereur(s) et ${jetons.length} jetons, ${decksDepart.length} decks du jeu (${decksDepart.filter((d: { depart?: boolean }) => d.depart).length} de départ), ${aRevoir.cartes.length} cartes à revoir, ${Object.keys(reportees).length} document(s) déjà reporté(s) (commit ${commit}).`);
