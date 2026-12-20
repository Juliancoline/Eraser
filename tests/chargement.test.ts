import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { htmlChargement } from '../src/interface/chargement.ts';

// L'écran de chargement est écrit deux fois : dans index.html (avant que le code du jeu arrive) et par le jeu pendant
// la lecture du compte. Les deux doivent être identiques, pour que le rendu partiel garde les éléments et que le fil
// d'or continue sans repartir de zéro.
describe('Écran de chargement « La couture »', () => {
  const index = readFileSync(new URL('../src/interface/index.html', import.meta.url), 'utf8');

  it('index.html contient exactement le dessin de htmlChargement()', () => {
    expect(index).toContain(`<div id="app">${htmlChargement()}</div>`);
  });

  it('garde le titre en entier et la couture du menu', () => {
    const html = htmlChargement();
    expect(html).toContain('<h1>ERASER</h1><p class="zm-sous">Game Card</p>');
    expect(html).toContain('x1="1290" y1="-900" x2="396" y2="1800"');
  });

  it('écrit le statut demandé, échappé', () => {
    expect(htmlChargement('Connexion à la partie AB<12')).toContain('Connexion à la partie AB&lt;12</p>');
  });

  it('a le bouton plein écran hors de #app, caché tant que le jeu ne l\'a pas permis', () => {
    expect(index).toMatch(/<button id="plein-ecran"[^>]* hidden>/);
    expect(index.indexOf('id="plein-ecran"')).toBeGreaterThan(index.indexOf('<div id="app">'));
  });
});
