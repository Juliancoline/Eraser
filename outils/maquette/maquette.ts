// Maquette, espace d'essai (19/12/2026, demande de Julian : « reprends l'artefact Maquette et remets-le à jour sur la
// base du jeu pour reprendre un espace d'essai ») : le vrai client du jeu, avec son moteur, sans serveur ni compte.
// La page s'ouvre sur une partie d'essai (scene.ts). On y essaie les animations des mots-clés en 3D (effets3d.ts,
// 21/12/2026, demande de Julian : « recommence d'abord avec les animations 3D des mots-clés », comme dans la toute
// première maquette) : les faces des jetons sont dessinées dans la scène (faces3d.ts), et chaque mot-clé y pose ses
// objets autour du jeton. Les animations des attaques et leurs bruitages sont retirés en attendant (les sons, sous
// CC0, restent dans sons/).

import './faux-serveur.ts';
import '../../src/interface/main.ts';
import { iconeMotCle, MOTS_CLES } from '../../src/interface/dessin.ts';
import { motCle } from '../../src/moteur/lexique.ts';
import type { MotCle } from '../../src/moteur/types.ts';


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
      <h3>Mots-clés sur les pions</h3>
      <div class="maquette-mots-cles">${MOTS_CLES.map((k) => `<button type="button" data-mot-cle="${echapper(k)}" title="${echapper(k)}" aria-label="${echapper(k)}" aria-pressed="false">${iconeMotCle(k, 'ebene')}</button>`).join('')}</div>
      <p class="maquette-regle">Chaque pion montre en 3D, en continu, les mots-clés qu'il a. Cliquez un pion du plateau, puis un mot-clé pour le lui ajouter ou le retirer. Survolez un mot-clé pour lire sa règle.</p>
      <p class="maquette-source">Pion : <span data-maquette="pion">aucun (cliquez-en un sur le plateau)</span></p>
      <div class="maquette-ligne">
        <label><input type="checkbox" data-maquette="reels" checked> Mots-clés réels des pions</label>
      </div>
      <div class="maquette-ligne">
        <button class="bouton petit" type="button" data-maquette="un-par-pion">Un mot-clé par pion</button>
        <button class="bouton petit" type="button" data-maquette="retirer">Tout retirer</button>
        <label>Vitesse <select data-maquette="vitesse"><option value="0.4">× 0,4</option><option value="0.7">× 0,7</option><option value="1" selected>× 1</option><option value="1.6">× 1,6</option></select></label>
      </div>
    </section>
  </div>`;
document.body.append(panneau);

const regle = panneau.querySelector<HTMLElement>('.maquette-regle')!;
const consigne = regle.innerHTML;
const nomPion = panneau.querySelector<HTMLElement>('[data-maquette="pion"]')!;
const caseReels = panneau.querySelector<HTMLInputElement>('[data-maquette="reels"]')!;
const texteRegle = (k: MotCle) => `<strong>${echapper(k)}</strong> : ${echapper(motCle(k)?.regle ?? '')}`;

// ---------------------------------------------------------------- les mots-clés de chaque pion

/** Les mots-clés que le moteur donne à un pion (écrits par le rendu dans data-mots-cles). */
const motsReels = (p: HTMLElement): MotCle[] => (p.dataset.motsCles ? (p.dataset.motsCles.split(',') as MotCle[]) : []);

/** Mots-clés ajoutés à l'essai, par pion (son identifiant : le rendu peut recréer l'élément). */
const essais = new Map<string, Set<MotCle>>();
/** Mots-clés réels retirés à l'essai, par pion. */
const retires = new Map<string, Set<MotCle>>();
let choisi: string | null = null;
const pionDe = (uid: string) => document.querySelector<HTMLElement>(`.table .pion[data-uid="${uid}"]`);
const nom = (p: HTMLElement) => (p.getAttribute('aria-label') ?? 'Pion').replace(/\s*\(.*$/, '');
const ens = (m: Map<string, Set<MotCle>>, uid: string) => { let e = m.get(uid); if (!e) m.set(uid, (e = new Set())); return e; };

function motsDe(p: HTMLElement): MotCle[] {
  const uid = p.dataset.uid!;
  const reels = caseReels.checked ? motsReels(p).filter((k) => !retires.get(uid)?.has(k)) : [];
  return [...new Set([...reels, ...(essais.get(uid) ?? [])])];
}

/** Boutons enfoncés : les mots-clés du pion choisi (en pointillé : ceux que le moteur lui donne). */
function boutons(): void {
  const p = choisi ? pionDe(choisi) : null;
  const mots = p ? motsDe(p) : [];
  const reels = p ? motsReels(p) : [];
  for (const b of panneau.querySelectorAll<HTMLElement>('[data-mot-cle]')) {
    const k = b.dataset.motCle as MotCle;
    b.setAttribute('aria-pressed', String(mots.includes(k)));
    b.classList.toggle('reel', reels.includes(k));
  }
}

// La scène 3D relit les mots-clés de chaque pion à chaque image (motsDe) : seuls les boutons sont à remettre.
let prevu = 0;
function rafraichir(): void {
  if (prevu) return;
  prevu = requestAnimationFrame(() => { prevu = 0; boutons(); });
}

document.addEventListener('pointerdown', (ev) => {
  const p = (ev.target as HTMLElement).closest<HTMLElement>('.table .pion[data-uid]');
  if (!p || p.classList.contains('provisoire')) return;
  choisi = p.dataset.uid!;
  nomPion.textContent = nom(p);
  boutons();
}, true);

/** Ajoute ou retire un mot-clé au pion choisi. */
function basculer(k: MotCle): void {
  const p = choisi ? pionDe(choisi) : null;
  if (!p) { regle.innerHTML = `${texteRegle(k)}<br><em>Cliquez d'abord un pion du plateau.</em>`; return; }
  const uid = p.dataset.uid!;
  if (motsDe(p).includes(k)) {
    essais.get(uid)?.delete(k);
    if (motsReels(p).includes(k)) ens(retires, uid).add(k);
  } else {
    retires.get(uid)?.delete(k);
    if (!(caseReels.checked && motsReels(p).includes(k))) ens(essais, uid).add(k);
  }
  regle.innerHTML = texteRegle(k);
  rafraichir();
}

/** Les quatorze mots-clés répartis sur les pions du plateau (un chacun, d'abord ceux du bas), pour les comparer. */
function unParPion(): void {
  essais.clear();
  retires.clear();
  caseReels.checked = false;
  const pions = [...document.querySelectorAll<HTMLElement>('.table .pion[data-uid]:not(.provisoire)')]
    .sort((a, b) => Number(b.classList.contains('moi')) - Number(a.classList.contains('moi')) || Number(a.classList.contains('empereur')) - Number(b.classList.contains('empereur')));
  MOTS_CLES.forEach((k, i) => { const p = pions[i]; if (p) essais.set(p.dataset.uid!, new Set([k])); });
  rafraichir();
}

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
  } else if (bouton.dataset.maquette === 'un-par-pion') {
    unParPion();
  } else if (bouton.dataset.maquette === 'retirer') {
    essais.clear();
    retires.clear();
    caseReels.checked = false;
    rafraichir();
  } else if (bouton.dataset.motCle) {
    basculer(bouton.dataset.motCle as MotCle);
  }
});

caseReels.addEventListener('change', () => { retires.clear(); rafraichir(); });

panneau.addEventListener('pointerover', (ev) => {
  const k = (ev.target as HTMLElement).closest<HTMLElement>('[data-mot-cle]')?.dataset.motCle as MotCle | undefined;
  regle.innerHTML = k ? texteRegle(k) : regle.innerHTML;
});
panneau.addEventListener('pointerleave', () => { regle.innerHTML = consigne; });


// ---------------------------------------------------------------- la scène 3D

// Les effets se branchent sur le plateau 3D dès qu'il est chargé (il l'est à l'ouverture de la partie d'essai).
// Essai du 21/12/2026 (demande de Julian : « agrandir la taille de toutes les cases, et d'épaissir les pions ») :
// les jetons sont deux fois plus épais, et la vue de départ plus proche (les cases, plus grandes que les jetons dans
// la maquette, voir maquette.css, gardent ainsi des jetons de taille lisible).
void Promise.all([import('../../src/interface/plateau3d.ts'), import('./effets3d.ts')]).then(([p3d, fx]) => {
  p3d.reglerEssai({ epaisseur: 0.16, vue: { zoom: 1.45 } });
  fx.choisirMots(motsDe);
  // Pour les captures de vérification : les mots-clés montrés par un pion.
  (window as unknown as { motsMaquette?: typeof motsDe }).motsMaquette = motsDe;
  (window as unknown as { sceneMaquette?: unknown }).sceneMaquette = p3d.etendre(fx.image);
  vitesseEffets = fx.reglerVitesse;
});
let vitesseEffets: (v: number) => void = () => {};
panneau.querySelector<HTMLSelectElement>('[data-maquette="vitesse"]')!.addEventListener('change', (ev) => vitesseEffets(Number((ev.target as HTMLSelectElement).value)));
