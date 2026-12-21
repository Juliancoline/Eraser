// Tutoriel, première version (21/12/2026) : le client du jeu (src/interface/main.ts) avec un faux serveur dans la page
// (faux-serveur.ts), ouvert sur la partie du tutoriel (src/interface/tutoriel/). Publié hors du jeu, comme la maquette,
// en attendant que Julian le valide ; `npm run tutoriel`.
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const ici = (chemin: string) => fileURLToPath(new URL(chemin, import.meta.url));

export default defineConfig({
  root: ici('.'),
  base: './',
  // Les illustrations des cartes, servies à côté de la page comme dans le jeu.
  publicDir: ici('../../src/interface/public'),
  define: { __VERSION__: JSON.stringify('tutoriel') },
  build: { outDir: ici('../../dist-tutoriel'), emptyOutDir: true },
  server: { fs: { allow: [ici('../..')] } },
});
