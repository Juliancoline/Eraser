// Maquette, espace d'essai : le client du jeu (src/interface/main.ts) avec un faux serveur dans la page
// (faux-serveur.ts) et une partie d'essai (scene.ts). Publiée hors du jeu, comme l'atelier ; `npm run maquette`.
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const ici = (chemin: string) => fileURLToPath(new URL(chemin, import.meta.url));

export default defineConfig({
  root: ici('.'),
  base: './',
  // Les illustrations des cartes, servies à côté de la page comme dans le jeu.
  publicDir: ici('../../src/interface/public'),
  define: { __VERSION__: JSON.stringify('maquette') },
  build: { outDir: ici('../../dist-maquette'), emptyOutDir: true },
  server: { fs: { allow: [ici('../..')] } },
});
