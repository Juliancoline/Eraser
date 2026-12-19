// Maquette, espace d'essai (19/12/2026, demande de Julian : « reprends l'artefact Maquette et remets-le à jour sur la
// base du jeu pour reprendre un espace d'essai ») : le vrai client du jeu, avec son moteur, sans serveur ni compte.
// La page s'ouvre sur une partie d'essai (scene.ts) ; on y essaie les animations des mots-clés (mots-cles.ts, demande
// de Julian : « Mots-clés d'abord ») puis des attaques, avant de les mettre dans le jeu. Les figurines 3D et les jetons
// par archétype de l'ancienne maquette sont abandonnés.

import './faux-serveur.ts';
import '../../src/interface/main.ts';
import { iconeMotCle, MOTS_CLES } from '../../src/interface/dessin.ts';
import { motCle } from '../../src/moteur/lexique.ts';
import type { MotCle } from '../../src/moteur/types.ts';
import { jouer, regler, situationPour, type Situation } from './mots-cles.ts';

const echapper = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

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
    <section class="maquette-section">
      <h3>Animations des mots-clés</h3>
      <div class="maquette-mots-cles">${MOTS_CLES.map((k) => `<button type="button" data-mot-cle="${echapper(k)}" title="${echapper(k)}" aria-label="Jouer ${echapper(k)}">${iconeMotCle(k, 'ebene')}</button>`).join('')}</div>
      <p class="maquette-regle">Cliquez un mot-clé : il se joue en situation sur le plateau. Survolez-en un pour lire sa règle.</p>
      <div class="maquette-ligne">
        <label>Vitesse <select data-maquette="vitesse"><option value="0.4">× 0,4</option><option value="0.7">× 0,7</option><option value="1" selected>× 1</option><option value="1.6">× 1,6</option></select></label>
        <button class="bouton petit" type="button" data-maquette="tout">Tout enchaîner</button>
      </div>
      <p class="maquette-source">Pion : <span data-maquette="pion">choisi pour chaque mot-clé</span>. Cliquez un pion du plateau pour le jouer sur lui. <button class="bouton petit discret" type="button" data-maquette="auto" hidden>Choix automatique</button></p>
    </section>
  </div>`;
document.body.append(panneau);

const regle = panneau.querySelector<HTMLElement>('.maquette-regle')!;
const nomPion = panneau.querySelector<HTMLElement>('[data-maquette="pion"]')!;
const boutonAuto = panneau.querySelector<HTMLElement>('[data-maquette="auto"]')!;
const texteRegle = (k: MotCle) => `<strong>${echapper(k)}</strong> : ${echapper(motCle(k)?.regle ?? '')}`;

// ---------------------------------------------------------------- le pion sur lequel jouer

/** Le pion choisi en cliquant le plateau (son identifiant, car le rendu recrée les éléments). */
let choisi: string | null = null;
const pionDe = (uid: string) => document.querySelector<HTMLElement>(`.table .pion[data-uid="${uid}"]`);
const nom = (p: HTMLElement) => (p.getAttribute('aria-label') ?? 'Pion').replace(/\s*\(.*$/, '');

document.addEventListener('pointerdown', (ev) => {
  const p = (ev.target as HTMLElement).closest<HTMLElement>('.table .pion[data-uid]');
  if (!p || p.classList.contains('provisoire')) return;
  choisi = p.dataset.uid!;
  nomPion.textContent = nom(p);
  boutonAuto.hidden = false;
}, true);

/** Sans pion choisi, le meilleur pion du joueur du bas pour montrer ce mot-clé. */
function pionPour(k: MotCle): HTMLElement | null {
  if (choisi) { const p = pionDe(choisi); if (p) return p; }
  const miens = [...document.querySelectorAll<HTMLElement>('.table .pion.moi[data-uid]')];
  if (k === 'Voyance') return miens.find((p) => p.classList.contains('empereur')) ?? miens[0] ?? null;
  const pions = miens.filter((p) => !p.classList.contains('empereur'));
  const essais = pions.map((p) => ({ p, s: situationPour(k, p) }));
  const proche = (s: Situation) => {
    if (!s.cible) return Infinity;
    const a = s.source.getBoundingClientRect(), b = s.cible.getBoundingClientRect();
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const bon = (s: Situation) => {
    switch (k) {
      case 'Vol': return !!s.saut;
      case 'Rapide': case 'Hâte': return !!s.libre;
      case 'Rayon X': return s.traverses.length > 0;
      case 'Magnétique': return s.voisinsSource.some((v) => v.classList.contains('lui'));
      case 'Explosif': return s.casesAutourCible.length > 0;
      default: return !!s.cible;
    }
  };
  essais.sort((a, b) => proche(a.s) - proche(b.s));
  return (essais.find((e) => bon(e.s)) ?? essais[0])?.p ?? null;
}

// ---------------------------------------------------------------- jouer

let occupe = false;
async function jouerMotCle(k: MotCle): Promise<void> {
  const p = pionPour(k);
  if (!p) { regle.textContent = 'Aucun pion sur le plateau.'; return; }
  regle.innerHTML = texteRegle(k);
  const bouton = panneau.querySelector(`[data-mot-cle="${CSS.escape(k)}"]`);
  bouton?.classList.add('en-cours');
  // Repère pour les captures d'essai : le pion joué (sans effet à l'écran).
  document.body.dataset.mcSource = p.dataset.uid;
  const duree = jouer(k, situationPour(k, p));
  await new Promise((r) => setTimeout(r, duree));
  bouton?.classList.remove('en-cours');
}

async function toutEnchainer(): Promise<void> {
  for (const k of MOTS_CLES) {
    await jouerMotCle(k);
    await new Promise((r) => setTimeout(r, 300));
  }
}

panneau.addEventListener('click', async (ev) => {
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
  } else if (bouton.dataset.maquette === 'auto') {
    choisi = null;
    nomPion.textContent = 'choisi pour chaque mot-clé';
    boutonAuto.hidden = true;
  } else if (bouton.dataset.motCle && !occupe) {
    occupe = true;
    try { await jouerMotCle(bouton.dataset.motCle as MotCle); } finally { occupe = false; }
  } else if (bouton.dataset.maquette === 'tout' && !occupe) {
    occupe = true;
    try { await toutEnchainer(); } finally { occupe = false; }
  }
});

panneau.addEventListener('pointerover', (ev) => {
  const k = (ev.target as HTMLElement).closest<HTMLElement>('[data-mot-cle]')?.dataset.motCle as MotCle | undefined;
  if (k && !occupe) regle.innerHTML = texteRegle(k);
});

panneau.querySelector<HTMLSelectElement>('[data-maquette="vitesse"]')!.addEventListener('change', (ev) => regler(Number((ev.target as HTMLSelectElement).value)));
