// Atelier des cartes : page à part, publiée hors du jeu, pour lire et modifier les cartes (voir outils/atelier/LISEZMOI.md).
// Elle dessine les cartes avec le code du jeu (src/interface/carte.ts) ; les données sont écrites à côté par exporter.ts.
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const ici = (chemin: string) => fileURLToPath(new URL(chemin, import.meta.url));

export default defineConfig({
  root: ici('.'),
  base: './',
  // Les illustrations des cartes (src/interface/public/illustrations), servies à côté de la page comme dans le jeu.
  publicDir: ici('../../src/interface/public'),
  // carte.ts ne lit que les noms des decks : on lui évite de charger tout le catalogue et ses traductions.
  resolve: { alias: [{ find: /^\.\.\/moteur\/cartes\.ts$/, replacement: ici('./noms-decks.ts') }] },
  build: { outDir: ici('../../dist-atelier'), emptyOutDir: true },
});
