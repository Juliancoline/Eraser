// Maquette, espace d'essai (19/12/2026, demande de Julian : « reprends l'artefact Maquette et remets-le à jour sur la
// base du jeu pour reprendre un espace d'essai ») : le vrai client du jeu, avec son moteur, sans serveur ni compte.
// La page s'ouvre sur une partie d'essai (scene.ts) ; on y essaiera les animations des mots-clés et des attaques
// avant de les mettre dans le jeu. Les figurines 3D et les jetons par archétype de l'ancienne maquette sont abandonnés.

import './faux-serveur.ts';
import '../../src/interface/main.ts';

const panneau = document.createElement('aside');
panneau.className = 'maquette-panneau';
panneau.setAttribute('aria-label', 'Espace d\'essai');
panneau.innerHTML = `
  <button class="maquette-titre" type="button" aria-expanded="true">Maquette · espace d'essai</button>
  <div class="maquette-corps">
    <p>Le client du jeu, sans serveur. Chaque chargement rouvre la scène d'essai ; « ↶ Annuler » et le bac à sable marchent comme dans « Jouer seul ».</p>
    <div class="maquette-boutons">
      <button class="bouton petit" type="button" data-maquette="recommencer">Recommencer la scène</button>
      <button class="bouton petit" type="button" data-maquette="bac">Bac à sable</button>
    </div>
  </div>`;
document.body.append(panneau);

panneau.addEventListener('click', (ev) => {
  const bouton = (ev.target as HTMLElement).closest<HTMLElement>('button');
  if (!bouton) return;
  if (bouton.classList.contains('maquette-titre')) {
    const ouvert = panneau.classList.toggle('replie') === false;
    bouton.setAttribute('aria-expanded', String(ouvert));
  } else if (bouton.dataset.maquette === 'recommencer') {
    location.reload();
  } else if (bouton.dataset.maquette === 'bac') {
    // Le bouton du menu ☰ de la partie : il ouvre ou ferme le panneau du bac à sable.
    document.querySelector<HTMLElement>('#app [data-action="basculer-bac"]')?.click();
  }
});
