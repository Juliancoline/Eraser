import { execSync } from 'node:child_process';
import { defineConfig } from 'vitest/config';

/** Version affichée en bas du menu : commit construit (Render le donne dans RENDER_GIT_COMMIT) et date de construction. */
function version(): string {
  let commit = process.env.RENDER_GIT_COMMIT ?? '';
  if (!commit) {
    try { commit = execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { commit = 'inconnue'; }
  }
  const date = new Date().toLocaleString('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'short', timeStyle: 'short' });
  return `${commit.slice(0, 7)} du ${date}`;
}

// La page de jeu est dans src/interface ; les données des cartes sont importées depuis data/.
export default defineConfig({
  root: 'src/interface',
  base: './',
  define: { __VERSION__: JSON.stringify(version()) },
  build: { outDir: '../../dist', emptyOutDir: true },
  server: { fs: { allow: ['../..'] }, proxy: { '/api': 'http://localhost:3000' } },
  test: { root: '.', include: ['tests/**/*.test.ts'] },
});
