// Écran de chargement « La couture » (piste choisie par Eliot le 19/12/2026, parmi trois maquettes) : sur l'encre, « ERASER »
// et « Game Card » à la place qu'ils ont dans le menu, et la couture d'or du menu qui se trace de haut en bas pendant
// le chargement. Quand l'écran suivant arrive, le fil finit sa course sur la couture, puis le chargement se fond dans
// l'écran suivant (le menu : son Empereur apparaît autour du fil).
//
// Le même dessin sert trois fois, sans saut :
// - dans index.html, avant que le code du jeu soit arrivé (htmlChargement() y est recopié tel quel : un test le vérifie) ;
// - pendant la lecture du compte (ecranChargement de compte.ts) : même racine, le rendu partiel garde les éléments et
//   leurs animations ;
// - à l'ouverture d'un lien de partie (« Connexion à la partie … », main.ts).
// Style : .zch de menu.css. Animations : transform et opacity seulement, coupées comme celles du menu.

import { animationsPermises } from './options.ts';

const echapper = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** L'écran de chargement complet ; `statut` est écrit en bas à gauche, à la place du nom de l'Empereur du menu. */
export function htmlChargement(statut = 'Chargement'): string {
  return `<div class="ecran ecran-chargement"><div class="zm zch"><div class="zm-scene">`
    + `<div class="zch-ombre"></div>`
    + `<svg class="zm-couture zch-trace" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true"><line x1="1290" y1="-900" x2="396" y2="1800"/></svg>`
    + `<div class="zch-fil" aria-hidden="true"></div><div class="zch-etincelle" aria-hidden="true"></div>`
    + `<header class="zm-titre"><h1>ERASER</h1><p class="zm-sous">Game Card</p></header>`
    + `<p class="zm-nom zch-statut" role="status"><i aria-hidden="true"></i>${echapper(statut)}</p>`
    + `</div></div></div>`;
}

/**
 * Juste avant que l'écran de chargement soit remplacé : fige le fil, l'étincelle et le titre où ils en sont (leurs
 * animations repartiraient de zéro une fois l'écran reposé par-dessus le suivant). Rien sans animations.
 */
export function figerChargement(ecran: Element): HTMLElement | null {
  if (!animationsPermises() || !ecran.classList.contains('ecran-chargement')) return null;
  for (const el of ecran.querySelectorAll<HTMLElement>('.zch-fil, .zch-etincelle, .zm-titre')) {
    const style = getComputedStyle(el);
    el.style.transform = style.transform === 'none' ? '' : style.transform;
    el.style.opacity = style.opacity;
    el.style.animation = 'none';
  }
  return ecran as HTMLElement;
}

/** Durée de la fin de course du fil, puis du fondu du chargement dans l'écran suivant (ms). */
const FIN_FIL = 420, FONDU = 700;

/**
 * Juste après : l'écran de chargement figé revient par-dessus le nouvel écran, le fil finit sa course jusqu'en bas
 * (pile sur la couture du menu), puis le tout s'efface. Il ne reçoit pas la souris et le rendu partiel l'ignore.
 */
export function fondreChargement(app: HTMLElement, voile: HTMLElement): void {
  voile.classList.add('zch-sortie');
  voile.setAttribute('data-hors-rendu', '');
  voile.setAttribute('aria-hidden', 'true');
  voile.querySelector('[role="status"]')?.removeAttribute('role');
  app.append(voile);
  const fil = voile.querySelector<HTMLElement>('.zch-fil');
  const etincelle = voile.querySelector<HTMLElement>('.zch-etincelle');
  const aisance = 'cubic-bezier(0.3, 0.7, 0.2, 1)';
  if (fil) fil.animate([{ transform: fil.style.transform || 'skewX(-18.3deg) scaleY(0)' }, { transform: 'skewX(-18.3deg) scaleY(1)' }], { duration: FIN_FIL, easing: aisance, fill: 'forwards' });
  if (fil && etincelle) {
    const h = fil.offsetHeight;
    etincelle.animate([{ transform: etincelle.style.transform || 'none', opacity: 1 }, { transform: `translate(${-0.3307 * h}px, ${h}px)`, opacity: 0 }], { duration: FIN_FIL, easing: aisance, fill: 'forwards' });
  }
  // Le statut s'efface avant le fondu : le nom de l'Empereur du menu prend sa place sans s'y mêler.
  voile.querySelector('.zch-statut')?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, delay: FIN_FIL - 150, fill: 'forwards' });
  // Le titre du nouvel écran (le menu) est à la même place : il ne refait pas son entrée sous le chargement.
  for (const titre of app.firstElementChild?.querySelectorAll('.zm-titre') ?? []) for (const a of titre.getAnimations()) a.finish();
  const fondu = voile.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FONDU, delay: FIN_FIL, easing: 'ease-in-out', fill: 'forwards' });
  fondu.finished.then(() => voile.remove(), () => voile.remove());
}
