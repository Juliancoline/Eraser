import { defineConfig } from 'vitest/config';

// La page de jeu est dans src/interface ; les données des cartes sont importées depuis data/.
export default defineConfig({
  root: 'src/interface',
  base: './',
  build: { outDir: '../../dist', emptyOutDir: true },
  server: { fs: { allow: ['../..'] }, proxy: { '/api': 'http://localhost:3000' } },
  test: { root: '.', include: ['tests/**/*.test.ts'] },
});
