// Musique de fond (demande de Julian du 22/12/2026 : « voici les deux musiques pour le combat et le menu ») : une piste
// pour les écrans hors partie (menu.mp3), une pour la partie (combat.mp3), dans public/musique. Elles tournent en
// boucle et passent de l'une à l'autre en fondu. Le volume est celui des Options (réglage `musique`, 0 la coupe).
//
// Un navigateur refuse de jouer un son avant le premier geste du joueur : la musique attend alors son premier clic ou
// sa première touche. Elle se tait quand la page est cachée (autre onglet, fenêtre réduite) et reprend à son retour.

import { reglages } from './options.ts';

export type Piste = 'menu' | 'combat';

const FONDU_MS = 1200;
const lecteurs = new Map<Piste, HTMLAudioElement>();
// Le volume de chaque piste est suivi ici : sur iPhone et iPad, `volume` est en lecture seule (toujours 1), et le
// fondu qui le relisait n'arrivait jamais au bout (les deux pistes jouaient ensemble, le minuteur ne s'arrêtait pas).
const niveaux = new Map<Piste, number>();
let voulue: Piste | null = null;
let bloquee = false;
let minuteur: ReturnType<typeof setInterval> | null = null;

function lecteur(p: Piste): HTMLAudioElement {
  let a = lecteurs.get(p);
  if (!a) {
    a = new Audio(`musique/${p}.mp3`);
    a.loop = true;
    a.preload = 'none';
    a.volume = 0;
    lecteurs.set(p, a);
    niveaux.set(p, 0);
  }
  return a;
}

const volumeVoulu = (): number => (typeof document !== 'undefined' && document.hidden ? 0 : reglages().musique);

/** Lance la piste voulue si besoin, puis rapproche à chaque pas le volume de chaque piste de sa cible. */
function suivre(): void {
  const cible = volumeVoulu();
  if (voulue && cible > 0) {
    const a = lecteur(voulue);
    if (a.paused && !bloquee) {
      a.play().catch(() => { bloquee = true; });
    }
  }
  let calme = true;
  const pas = 50 / FONDU_MS;
  for (const [p, a] of lecteurs) {
    const but = p === voulue && !bloquee ? cible : 0;
    const avant = niveaux.get(p) ?? 0;
    const v = Math.max(0, Math.min(1, avant + Math.max(-pas, Math.min(pas, but - avant))));
    niveaux.set(p, v);
    a.volume = v;
    if (Math.abs(v - but) > 0.001) calme = false;
    else if (but === 0 && !a.paused) a.pause();
  }
  if (calme && minuteur) { clearInterval(minuteur); minuteur = null; }
}

function animer(): void {
  if (!minuteur) minuteur = setInterval(suivre, 50);
  suivre();
}

/** La piste qui doit jouer (null : silence) ; sans effet si c'est déjà elle. */
export function jouerMusique(p: Piste | null): void {
  if (typeof Audio === 'undefined') return;
  if (p === voulue) return;
  voulue = p;
  animer();
}

if (typeof window !== 'undefined') {
  // Premier geste du joueur : le navigateur permet enfin de jouer.
  const debloquer = () => { if (!bloquee) return; bloquee = false; animer(); };
  window.addEventListener('pointerdown', debloquer, true);
  window.addEventListener('keydown', debloquer, true);
  window.addEventListener('eraser:reglage', (e) => { if ((e as CustomEvent).detail === 'musique') { bloquee = false; animer(); } });
  document.addEventListener('visibilitychange', animer);
}
