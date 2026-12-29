// Vignettes des illustrations (29/12/2026, « le jeu lag énormément ») : une petite version de chaque image, pour les
// cartes de la main, les jetons et les grilles. L'image entière (1024 px) y était réduite par le navigateur à chaque
// dessin, et tenait 2,7 Mo de mémoire ; la vignette en prend cinq fois moins. La carte lue en grand garde l'image entière.
//
//   npm run vignettes          refait celles qui manquent (npm run illustrations fait la sienne pour chaque image)
//   npm run vignettes -- --tout

import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const DOSSIER = fileURLToPath(new URL('../src/interface/public/illustrations/', import.meta.url));
const VIGNETTES = join(DOSSIER, 'petites');
const LARGEUR = 448;

/** Écrit la vignette d'une image (« <id>.webp ») du dossier des illustrations. */
export async function faireVignette(fichier: string): Promise<void> {
  mkdirSync(VIGNETTES, { recursive: true });
  await sharp(join(DOSSIER, fichier)).resize({ width: LARGEUR, withoutEnlargement: true }).webp({ quality: 80 }).toFile(join(VIGNETTES, fichier));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tout = process.argv.includes('--tout');
  const aFaire = readdirSync(DOSSIER).filter((f) => f.endsWith('.webp') && (tout || !existsSync(join(VIGNETTES, f))));
  await Promise.all(aFaire.map(faireVignette));
  console.log(`${aFaire.length} vignette${aFaire.length > 1 ? 's' : ''} écrite${aFaire.length > 1 ? 's' : ''}.`);
}
