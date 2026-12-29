// Illustrations des cartes (18/12/2026, demande de Julian : « On attaque les illustrations ») : génère l'image de chaque
// carte, Empereur et jeton avec l'API d'images d'OpenAI (gpt-image-2), à partir du prompt complet de l'atelier
// (outils/atelier/prompt-image.ts : style commun, format de sa nature, couleurs, types, description de l'image).
//
// Usage :
//   npm run illustrations -- --deck depart-khim-tay      les cartes d'un deck de départ, son Empereur et les jetons qu'elles invoquent
//   npm run illustrations -- --carte id1,id2             des cartes précises (cartes, récompenses, Empereurs, jetons)
//   npm run illustrations -- --tout                      toute la collection
//   npm run illustrations -- --avis moche                les images notées « moche » dans l'atelier (avis reportés par appliquer.ts --avis)
// Options : --essai (n'appelle pas l'API : liste ce qui serait généré et le premier prompt), --forcer (refait même une
// image à jour), --qualite low|medium|high (medium par défaut), --modele gpt-image-2, --paralleles 3.
//
// Une image est refaite quand le prompt de sa carte a changé (description, consignes…) ; sinon elle est gardée. Une image
// marquée « garder » dans data/illustrations.json (une des plus belles, choisie avec Julian), ou notée « belle » par Julian
// dans l'atelier, n'est refaite qu'avec --forcer ; une image notée « moche » l'est si son prompt a changé (--avis moche : toutes les moches à la description réécrite). Une image refaite
// perd son avis.
// Écrit src/interface/public/illustrations/<id>.webp (1024 px de large au plus, servie avec la page) et
// data/illustrations.json (une entrée par image : empreinte du fichier pour le cache, empreinte du prompt, modèle,
// qualité, date). L'original en PNG est gardé hors du dépôt, dans donnees/illustrations-originales/.
// La clé de l'API n'est jamais lue ici : le proxy de la session l'ajoute aux requêtes vers api.openai.com (secret de
// l'environnement) ; ailleurs, la variable OPENAI_API_KEY sert.

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { faireVignette } from './vignettes.ts';
import { natureImage, promptComplet, type CartePrompt, type ConsignesImages } from './atelier/prompt-image.ts';

const racine = new URL('..', import.meta.url).pathname;
const lire = (chemin: string) => JSON.parse(readFileSync(join(racine, chemin), 'utf8'));
const DOSSIER_IMAGES = join(racine, 'src/interface/public/illustrations');
const DOSSIER_ORIGINAUX = join(racine, 'donnees/illustrations-originales');
const MANIFESTE = join(racine, 'data/illustrations.json');
const LARGEUR_MAX = 1024;

type Carte = CartePrompt & { id: string; invoque_par?: string[] };
interface Entree { fichier: string; empreinte: string; prompt: string; modele: string; qualite: string; le: string; garder?: boolean; avis?: 'belle' | 'moyenne' | 'moche' }
interface Manifeste { _note: string; images: Record<string, Entree> }

// ---------------------------------------------------------------- arguments

const args = process.argv.slice(2);
const option = (nom: string) => { const i = args.indexOf(`--${nom}`); return i < 0 ? undefined : args[i + 1]; };
const drapeau = (nom: string) => args.includes(`--${nom}`);
const essai = drapeau('essai'), forcer = drapeau('forcer');
const qualite = option('qualite') ?? 'medium', modele = option('modele') ?? 'gpt-image-2';
const paralleles = Math.max(1, Number(option('paralleles') ?? 3));
if (!['low', 'medium', 'high'].includes(qualite)) throw new Error('--qualite : low, medium ou high.');

// ---------------------------------------------------------------- cartes

const FICHIERS = ['khim-tay', 'hera', 'filitus', 'renanda', 'universelles', 'recompenses'];
const cartes: Carte[] = [
  ...FICHIERS.flatMap((f) => lire(`data/cartes/${f}.json`) as Carte[]),
  ...(lire('data/cartes/empereurs.json') as Carte[]).map((c) => ({ ...c, _empereur: true })),
  ...(lire('data/cartes/jetons.json') as Carte[]).map((c) => ({ ...c, _jeton: true })),
];
const parId = new Map(cartes.map((c) => [c.id, c]));
const consignes = lire('data/images-cartes.json') as ConsignesImages;

/** Les cartes d'un deck de départ, son Empereur, puis les jetons qu'invoque une de ses cartes (par son nom). */
function cartesDuDeck(idDeck: string): Carte[] {
  const deck = (lire('data/decks-depart.json').decks as { id: string; empereur?: string; cartes: { id: string }[] }[]).find((d) => d.id === idDeck);
  if (!deck) throw new Error(`Deck de départ inconnu : ${idDeck}.`);
  const liste = [...deck.cartes.map((c) => c.id), ...(deck.empereur ? [deck.empereur] : [])].map((id) => parId.get(id)).filter((c): c is Carte => !!c);
  const noms = new Set(liste.map((c) => String(c.nom).trim()));
  const jetons = cartes.filter((c) => c._jeton && (c.invoque_par ?? []).some((n) => noms.has(n.trim())));
  return [...liste, ...jetons];
}

function aGenerer(): Carte[] {
  if (drapeau('tout')) return cartes;
  const deck = option('deck'), ids = option('carte'), avis = option('avis');
  if (avis) {
    if (!['belle', 'moyenne', 'moche'].includes(avis)) throw new Error('--avis : belle, moyenne ou moche.');
    const images = existsSync(MANIFESTE) ? (JSON.parse(readFileSync(MANIFESTE, 'utf8')) as Manifeste).images : {};
    return cartes.filter((c) => images[c.id]?.avis === avis);
  }
  if (deck) return cartesDuDeck(deck);
  if (ids) return ids.split(',').map((id) => { const c = parId.get(id.trim()); if (!c) throw new Error(`Carte inconnue : ${id}.`); return c; });
  throw new Error('Choisir --deck <id d\'un deck de départ>, --carte <ids>, --avis moche ou --tout.');
}

// ---------------------------------------------------------------- génération

/** Taille demandée à l'API : paysage 3:2 pour un pion, un jeton, un bâtiment ou un Empereur, carré pour un sort. */
const tailleDe = (c: Carte) => (natureImage(c) === 'Sort' ? '1024x1024' : '1536x1024');
const empreinte = (texte: string | Buffer) => createHash('sha256').update(texte).digest('hex').slice(0, 10);

async function generer(c: Carte, prompt: string): Promise<Buffer> {
  // Pas de clé ici : le proxy de la session remplace cette valeur par le secret de l'environnement.
  const cle = process.env.OPENAI_API_KEY ?? 'cle-ajoutee-par-le-proxy';
  for (let essaiN = 1; ; essaiN++) {
    const r = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cle}` },
      body: JSON.stringify({ model: modele, prompt, size: tailleDe(c), quality: qualite, n: 1 }),
    });
    const texte = await r.text();
    if (r.ok) {
      const b64 = JSON.parse(texte)?.data?.[0]?.b64_json;
      if (!b64) throw new Error(`${c.id} : réponse sans image.`);
      return Buffer.from(b64, 'base64');
    }
    // Trop de requêtes ou serveur occupé : on attend et on recommence (4 fois au plus).
    if ((r.status === 429 || r.status >= 500) && essaiN < 5) { await new Promise((ok) => setTimeout(ok, 4000 * essaiN)); continue; }
    throw new Error(`${c.id} : ${r.status} ${texte.slice(0, 400)}`);
  }
}

async function main(): Promise<void> {
  const manifeste: Manifeste = existsSync(MANIFESTE) ? JSON.parse(readFileSync(MANIFESTE, 'utf8')) : { _note: '', images: {} };
  manifeste._note = 'Illustrations des cartes, générées par outils/illustrations.ts (gpt-image-2) à partir du prompt complet de l\'atelier. Une entrée par image de src/interface/public/illustrations/ : empreinte du fichier (cache des navigateurs), empreinte du prompt (une image dont le prompt change est refaite), modèle, qualité, date ; « garder » : une image retenue parmi les plus belles, refaite seulement avec --forcer ; « avis » : la note de Julian dans l\'atelier (belle, moyenne, moche ; appliquer.ts --avis), perdue quand l\'image est refaite. Lu par src/interface/illustrations.ts.';
  const liste = aGenerer().map((c) => ({ c, prompt: promptComplet(c, consignes) }));
  const sansDescription = liste.filter(({ c }) => !String(c.description_image ?? '').trim());
  const perimee = (c: Carte, prompt: string) => {
    const e = manifeste.images[c.id];
    if (!existsSync(join(DOSSIER_IMAGES, `${c.id}.webp`))) return true;
    // Une belle, comme une image gardée, n'est refaite qu'avec --forcer. Une moche ne l'est que si son prompt a changé :
    // le modèle rend presque la même image pour le même prompt (constaté le 19/12/2026 sur 50 moches relancées telles quelles).
    if (forcer) return true;
    // L'avis de Julian l'emporte sur « garder » : une image gardée puis notée « moche » se refait comme une autre.
    return (!e?.garder || e?.avis === 'moche') && e?.avis !== 'belle' && e?.prompt !== empreinte(prompt);
  };
  const afaire = liste.filter(({ c, prompt }) => String(c.description_image ?? '').trim() && perimee(c, prompt));
  const mochesIntactes = liste.filter(({ c, prompt }) => manifeste.images[c.id]?.avis === 'moche' && !afaire.some((a) => a.c.id === c.id) && manifeste.images[c.id]?.prompt === empreinte(prompt));
  if (mochesIntactes.length) console.log(`Moches non refaites, leur prompt n'a pas changé (réécrire leur description, ou --forcer) : ${mochesIntactes.map(({ c }) => c.id).join(', ')}.`);
  console.log(`${liste.length} cartes, ${afaire.length} image${afaire.length > 1 ? 's' : ''} à générer (${qualite}, ${modele})${sansDescription.length ? ` ; sans description, sautées : ${sansDescription.map(({ c }) => c.id).join(', ')}` : ''}.`);
  if (essai) {
    for (const { c } of afaire) console.log(`  ${c.id} (${natureImage(c)}, ${tailleDe(c)})`);
    if (afaire[0]) console.log(`\nPremier prompt :\n\n${afaire[0].prompt}`);
    return;
  }
  mkdirSync(DOSSIER_IMAGES, { recursive: true });
  mkdirSync(DOSSIER_ORIGINAUX, { recursive: true });
  const erreurs: string[] = [];
  let suivant = 0, faites = 0;
  const ouvrier = async () => {
    while (suivant < afaire.length) {
      const { c, prompt } = afaire[suivant++]!;
      try {
        const png = await generer(c, prompt);
        writeFileSync(join(DOSSIER_ORIGINAUX, `${c.id}.png`), png);
        const webp = await sharp(png).resize({ width: LARGEUR_MAX, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
        writeFileSync(join(DOSSIER_IMAGES, `${c.id}.webp`), webp);
        await faireVignette(`${c.id}.webp`);
        manifeste.images[c.id] = { fichier: `${c.id}.webp`, empreinte: empreinte(webp), prompt: empreinte(prompt), modele, qualite, le: new Date().toISOString() };
        // Écrit après chaque image : une interruption ne perd rien de ce qui est fait.
        manifeste.images = Object.fromEntries(Object.entries(manifeste.images).sort(([a], [b]) => a.localeCompare(b)));
        writeFileSync(MANIFESTE, `${JSON.stringify(manifeste, null, 2)}\n`);
        console.log(`  ✓ ${++faites}/${afaire.length} ${c.id} (${Math.round(webp.length / 1024)} Ko)`);
      } catch (e) {
        erreurs.push(String((e as Error).message));
        console.log(`  ✗ ${c.id} : ${(e as Error).message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(paralleles, afaire.length) }, ouvrier));
  console.log(`${faites} image${faites > 1 ? 's' : ''} générée${faites > 1 ? 's' : ''}${erreurs.length ? `, ${erreurs.length} en erreur` : ''}.`);
  if (erreurs.length) process.exitCode = 1;
}

await main();
