// Plein écran (demande d'Eliot du 19/12/2026) : un petit losange d'or, toujours au même endroit, en haut à droite de
// la fenêtre, sur tous les écrans (menu, tables, Collection, partie…), et la touche F. On en sort par le même bouton,
// la même touche ou Échap (le navigateur s'en charge). L'interrupteur des Options fait la même chose.
//
// Le bouton est dans index.html, hors de #app : aucun rendu ne le recrée. Il reste caché si le navigateur ne permet
// pas le plein écran (iPhone). Style : .plein-ecran de style.css.

export const enPleinEcran = (): boolean => typeof document !== 'undefined' && !!document.fullscreenElement;

/** Entre en plein écran ou en sort. Le navigateur peut refuser : rien ne change alors. */
export function basculerPleinEcran(): void {
  const demande = enPleinEcran() ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  demande.catch(() => { /* refusé par le navigateur */ });
}

/** Met à jour le bouton du coin et l'interrupteur des Options (on peut sortir par Échap ou F11). */
function suivre(): void {
  const actif = String(enPleinEcran());
  for (const b of document.querySelectorAll('#plein-ecran, [data-action="plein-ecran"]')) b.setAttribute('aria-pressed', actif);
  const bouton = document.getElementById('plein-ecran');
  if (bouton) bouton.title = enPleinEcran() ? 'Quitter le plein écran (F ou Échap)' : 'Plein écran (F)';
}

/** À appeler une fois, au démarrage de la page. */
export function installerPleinEcran(): void {
  const bouton = document.getElementById('plein-ecran');
  if (!bouton || !document.fullscreenEnabled) return;
  bouton.hidden = false;
  document.documentElement.classList.add('avec-plein-ecran');
  // Le bouton ne garde pas le focus : Espace (« Fin du tour ») ne doit pas le rappuyer.
  bouton.addEventListener('mousedown', (ev) => ev.preventDefault());
  bouton.addEventListener('click', () => { basculerPleinEcran(); bouton.blur(); });
  document.addEventListener('fullscreenchange', suivre);
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'f' && ev.key !== 'F') return;
    if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const cible = ev.target as HTMLElement | null;
    if (cible?.closest?.('input, textarea, select, [contenteditable]')) return;
    ev.preventDefault();
    basculerPleinEcran();
  });
  suivre();
}
