/**
 * Rendu partiel de la page (src/interface/morph.ts) : après morpher(), la page est exactement celle qu'aurait donnée
 * innerHTML, les éléments qui restent sont les mêmes objets (pas recréés), et ce que la page ajoute elle-même
 * (data-hors-rendu, data-garde-style) reste. Joué dans Chromium (Playwright), qui a un vrai DOM ; le test est sauté si
 * Playwright n'est pas installé.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
// Playwright n'est pas une dépendance du projet (il est installé à part sur la machine) : types réduits au nécessaire.
interface Page { setContent(h: string): Promise<void>; addScriptTag(o: { content: string }): Promise<unknown>; evaluate<T>(f: () => T): Promise<T> }
interface Navigateur { newPage(): Promise<Page>; close(): Promise<void> }
let playwright: { chromium: { launch(): Promise<Navigateur> } } | null = null;
try { playwright = require('playwright'); } catch { playwright = null; }

const code = stripTypeScriptTypes(readFileSync(new URL('../src/interface/morph.ts', import.meta.url), 'utf8'))
  .replace(/^export /gm, '');

describe.skipIf(!playwright)('rendu partiel (morph)', () => {
  let navigateur: Navigateur;
  let page: Page;
  beforeAll(async () => {
    navigateur = await playwright!.chromium.launch();
    page = await navigateur.newPage();
    await page.setContent('<!DOCTYPE html><div id="app"></div>');
    await page.addScriptTag({ content: `${code}\nwindow.morpher = morpher; window.garde = garde;` });
  }, 30000);
  afterAll(async () => { await navigateur?.close(); });

  it('donne la même page qu\'innerHTML, sur des pages tirées au hasard', async () => {
    const echecs = await page.evaluate(() => {
      const w = window as unknown as { morpher: (r: Element, h: string) => void };
      let graine = 7;
      const hasard = (n: number) => { graine = (graine * 1103515245 + 12345) % 2147483648; return graine % n; };
      const balises = ['div', 'span', 'p', 'button', 'section'];
      const classes = ['a', 'b', 'c', 'pion', 'case', ''];
      const arbre = (prof: number): string => {
        let s = '';
        const n = hasard(prof > 0 ? 6 : 3);
        for (let i = 0; i < n; i++) {
          const t = hasard(10);
          if (t < 2) { s += `texte ${hasard(4)} `; continue; }
          if (t === 2) { s += `<svg viewBox="0 0 10 10"><circle r="${hasard(5)}" class="${classes[hasard(6)]}"/></svg>`; continue; }
          if (t === 3) { s += `<input class="champ" value="${hasard(3)}">`; continue; }
          const b = balises[hasard(balises.length)];
          const uid = hasard(3) === 0 ? ` data-uid="u${hasard(5)}"` : '';
          const cl = classes[hasard(classes.length)];
          const attr = hasard(3) === 0 ? ` data-x="${hasard(4)}"` : '';
          s += `<${b}${cl ? ` class="${cl} ${classes[hasard(6)]}"` : ''}${uid}${attr}>${prof > 0 ? arbre(prof - 1) : 'x'}</${b}>`;
        }
        return s;
      };
      const app = document.getElementById('app')!;
      const temoin = document.createElement('div');
      const echecs: string[] = [];
      for (let essai = 0; essai < 400; essai++) {
        const avant = arbre(3), apres = arbre(3);
        app.innerHTML = avant;
        w.morpher(app, apres);
        temoin.innerHTML = apres;
        if (!app.isEqualNode(temoin) && app.innerHTML !== temoin.innerHTML) echecs.push(`${avant}\n→ ${apres}\n= ${app.innerHTML}`);
        // Les champs suivent la valeur écrite, même après une saisie.
        for (const [i, c] of [...app.querySelectorAll('input')].entries()) {
          if (c.value !== (temoin.querySelectorAll('input')[i] as HTMLInputElement).value) echecs.push(`valeur du champ ${i}`);
        }
      }
      return echecs.slice(0, 3);
    });
    expect(echecs).toEqual([]);
  });

  it('garde les éléments qui restent, retrouve les pions par data-uid, laisse ce que la page ajoute', async () => {
    const r = await page.evaluate(() => {
      const w = window as unknown as { morpher: (r: Element, h: string) => void };
      const app = document.getElementById('app')!;
      app.innerHTML = '<div class="partie"><header class="barre">Tour 1</header><div class="table"><div class="case"><div class="pion" data-uid="p1">A</div></div><div class="case"><div class="pion" data-uid="p2">B</div><div class="pion" data-uid="p3">C</div></div></div></div>';
      const partie = app.querySelector('.partie')!, barre = app.querySelector('.barre')!, table = app.querySelector<HTMLElement>('.table')!;
      const p3 = app.querySelector('[data-uid="p3"]')!;
      const toile = document.createElement('canvas');
      toile.setAttribute('data-hors-rendu', '');
      partie.prepend(toile);
      table.setAttribute('data-garde-style', '');
      table.style.transform = 'translateX(3px)';
      w.morpher(app, '<div class="partie"><header class="barre">Tour 2</header><div class="table"><div class="case"></div><div class="case"><div class="pion" data-uid="p3">C</div><div class="pion" data-uid="p4">D</div></div></div></div>');
      return {
        memePartie: app.querySelector('.partie') === partie,
        memeBarre: app.querySelector('.barre') === barre,
        texte: barre.textContent,
        memeP3: app.querySelector('[data-uid="p3"]') === p3,
        p3EnTete: app.querySelectorAll('.case')[1].firstElementChild === p3,
        toile: toile.parentElement === partie && partie.firstElementChild === toile,
        style: table.style.transform,
        pions: [...app.querySelectorAll('.pion')].map((p) => p.getAttribute('data-uid')).join(','),
      };
    });
    expect(r).toEqual({ memePartie: true, memeBarre: true, texte: 'Tour 2', memeP3: true, p3EnTete: true, toile: true, style: 'translateX(3px)', pions: 'p3,p4' });
  });

  it('fragments : même page qu\'innerHTML, un morceau inchangé n\'est ni recréé ni relu, ses attributs sont remis', async () => {
    const r = await page.evaluate(() => {
      const w = window as unknown as { morpher: (r: Element, h: string) => void; garde: (h: string) => string };
      const app = document.getElementById('app')!;
      let graine = 11;
      const hasard = (n: number) => { graine = (graine * 1103515245 + 12345) % 2147483648; return graine % n; };
      const echecs: string[] = [];
      const temoin = document.createElement('div');
      app.innerHTML = '';
      // Des cases, des pions et des cartes tirés au hasard, certains gardés, dans des conteneurs qui vont et viennent.
      for (let essai = 0; essai < 500; essai++) {
        const ecrire = (f: (h: string) => string) => {
          let s = '';
          for (let g = 0, n = 1 + hasard(3); g < n; g++) {
            s += `<section class="${['gauche', 'centre', 'droite'][hasard(3)]}">`;
            for (let i = 0, k = hasard(6); i < k; i++) {
              const uid = hasard(6), pv = hasard(3);
              const el = [`<button class="pion${hasard(2) ? ' cible' : ''}" data-uid="p${uid}"><svg><text>${pv}</text></svg><b>${pv}</b></button>`, `<button class="case${hasard(3) ? '' : ' pose'}" data-x="${uid}"></button>`, `<div class="place">${pv} <i>x</i></div>`][hasard(3)];
              s += hasard(4) ? f(el) : el;
            }
            s += '</section>';
          }
          return s;
        };
        const depart = graine;
        const avec = ecrire(w.garde);
        graine = depart;
        const sans = ecrire((h) => h);
        w.morpher(app, avec);
        temoin.innerHTML = sans;
        if (app.innerHTML !== temoin.innerHTML) echecs.push(`${sans}\n= ${app.innerHTML}`);
        // La page pose des classes de survol : le rendu suivant les retire, même d'un morceau inchangé.
        for (const el of app.querySelectorAll('.pion, .case')) if (hasard(3) === 0) el.classList.add('survol');
      }
      app.innerHTML = '';
      const page = (x: string) => `<div class="partie">${w.garde('<div class="carte deja" data-uid="c1"><p>texte</p></div>')}<p>${x}</p></div>`;
      w.morpher(app, page('1'));
      const carte = app.querySelector<HTMLElement>('.carte')!, p = carte.querySelector('p')!;
      p.style.fontSize = '9px';
      carte.classList.add('survol');
      app.querySelector('.partie')!.classList.add('deja-la');
      let touches = 0;
      const vu = new MutationObserver(() => {});
      vu.observe(app, { subtree: true, attributes: true, childList: true, characterData: true });
      w.morpher(app, page('1'));
      touches = vu.takeRecords().length;
      return { echecs: echecs.slice(0, 2), meme: app.querySelector('.carte') === carte && carte.querySelector('p') === p, taille: p.style.fontSize, classe: carte.className, marque: app.querySelector('.partie')!.className, touches };
    });
    // Un seul changement : la classe de survol retirée. La marque des animations déjà jouées reste.
    expect(r).toEqual({ echecs: [], meme: true, taille: '9px', classe: 'carte deja', marque: 'partie deja-la', touches: 1 });
  });
});
