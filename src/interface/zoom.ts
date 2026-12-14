// Taille des cartes (zoom réglable, gardé dans le navigateur) et infobulles : tout élément qui porte data-info
// (mots-clés des cartes et des pions, statistiques, ressources) affiche son texte au survol.

import { echapper } from './carte.ts';

const CLE_ZOOM = 'eraser:zoom';
export const ZOOM_MIN = 0.8;
export const ZOOM_MAX = 2;
const PAS = 0.1;

let zoom = borner(Number(localStorage.getItem(CLE_ZOOM)) || 1);

function borner(z: number): number {
  return Math.round(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z)) * 10) / 10;
}

/** La variable CSS --zoom-cartes multiplie la taille des cartes lues (aperçu, pioche, choix, loupe). */
export function appliquerZoom(): void {
  document.documentElement.style.setProperty('--zoom-cartes', String(zoom));
}

export const zoomActuel = () => zoom;

/** Change le zoom d'un nombre de pas (+1, −1) ; renvoie vrai s'il a changé. */
export function changerZoom(pas: number): boolean {
  const z = borner(zoom + pas * PAS);
  if (z === zoom) return false;
  zoom = z;
  localStorage.setItem(CLE_ZOOM, String(zoom));
  appliquerZoom();
  return true;
}

/** Taille CSS d'une carte qui suit le zoom, sans dépasser l'écran. */
export const tailleZoomee = (base: string, maxVw = 90, maxVh = 60) => `min(calc(${base} * var(--zoom-cartes, 1)), ${maxVw}vw, ${maxVh}vh)`;

/** Réglage de l'en-tête : « 🔍 − 100 % + ». */
export function controleZoom(): string {
  const pct = Math.round(zoom * 100);
  return `<span class="reglage-zoom" data-info="Taille des cartes lues : aperçu au survol, pioche, choix, carte en grand (touches + et −, molette sur une carte en grand).">
    <span class="loupe-icone">🔍</span>
    <button class="bouton petit" data-action="zoom" data-pas="-1" ${zoom <= ZOOM_MIN ? 'disabled' : ''} aria-label="Réduire les cartes">−</button>
    <span class="valeur-zoom">${pct} %</span>
    <button class="bouton petit" data-action="zoom" data-pas="1" ${zoom >= ZOOM_MAX ? 'disabled' : ''} aria-label="Agrandir les cartes">+</button>
  </span>`;
}

// ---------------------------------------------------------------- infobulles

let infobulle: HTMLElement | null = null;
let porteur: HTMLElement | null = null;

function placerInfobulle(x: number, y: number): void {
  if (!infobulle) return;
  const l = infobulle.offsetWidth, h = infobulle.offsetHeight;
  let gauche = x + 14, haut = y + 18;
  if (gauche + l > innerWidth - 6) gauche = Math.max(6, x - l - 14);
  if (haut + h > innerHeight - 6) haut = Math.max(6, y - h - 14);
  infobulle.style.left = `${gauche}px`;
  infobulle.style.top = `${haut}px`;
}

export function cacherInfobulle(): void {
  porteur = null;
  infobulle?.classList.remove('visible');
}

/** Une seule infobulle pour toute la page, y compris la loupe et les surcouches. */
export function installerInfobulles(): void {
  infobulle = document.createElement('div');
  infobulle.id = 'infobulle';
  infobulle.setAttribute('role', 'tooltip');
  document.body.appendChild(infobulle);
  document.addEventListener('mouseover', (ev) => {
    const el = (ev.target as HTMLElement).closest<HTMLElement>('[data-info]');
    if (!el) return cacherInfobulle();
    if (el === porteur) return;
    porteur = el;
    const [titre, ...reste] = el.dataset.info!.split(' : ');
    // Infobulle dessinée (aperçu d'un jeton : ses grilles de déplacement et de portée), produite par carte.ts.
    infobulle!.innerHTML = el.dataset.infoHtml ?? (reste.length ? `<b>${echapper(titre)}</b> ${echapper(reste.join(' : '))}` : echapper(titre));
    infobulle!.classList.toggle('dessinee', !!el.dataset.infoHtml);
    infobulle!.classList.add('visible');
    placerInfobulle(ev.clientX, ev.clientY);
  });
  document.addEventListener('mousemove', (ev) => { if (porteur) placerInfobulle(ev.clientX, ev.clientY); });
  document.addEventListener('pointerdown', cacherInfobulle);
  document.addEventListener('scroll', cacherInfobulle, true);
}
