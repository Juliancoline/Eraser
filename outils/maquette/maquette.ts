// Maquette, espace d'essai (19/12/2026, demande de Julian : « reprends l'artefact Maquette et remets-le à jour sur la
// base du jeu pour reprendre un espace d'essai ») : le vrai client du jeu, avec son moteur, sans serveur ni compte.
// La page s'ouvre sur une partie d'essai (scene.ts). On y essaie les animations des mots-clés en 3D (effets3d.ts,
// 21/12/2026, demande de Julian : « recommence d'abord avec les animations 3D des mots-clés », comme dans la toute
// première maquette) : les faces des jetons sont dessinées dans la scène (faces3d.ts), et chaque mot-clé y pose ses
// objets autour du jeton. Puis les attaques en 3D (attaques3d.ts, même jour, « Passer aux attaques 3D ») : les
// combats par archétype de la première maquette, joués aux attaques de la partie d'essai et depuis le panneau. Les
// bruitages ne sont pas encore repris (les sons, sous CC0, restent dans sons/).

import './faux-serveur.ts';
import '../../src/interface/main.ts';
import { gesteAttaque } from '../../src/interface/animations.ts';
import { iconeMotCle, MOTS_CLES } from '../../src/interface/dessin.ts';
import { motCle } from '../../src/moteur/lexique.ts';
import type { MotCle } from '../../src/moteur/types.ts';


/** Les archétypes du panneau des attaques (ceux du jeu ; le module des gestes se charge avec la 3D). */
const ARCHETYPES_PANNEAU = ['Guerrier', 'Chevalier', 'Colosse', 'Archée', "Tireur d'élite", 'Mage', 'Occultiste', 'Assassin', 'Eclaireur', 'Moine', 'Vermine', 'Bélier', 'Canon', 'Engin de siège', 'Tour'];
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
    <section class="maquette-section">
      <h3>Attaques en 3D</h3>
      <div class="maquette-ligne">
        <label><input type="checkbox" data-maquette="gestes" checked> Pendant la partie</label>
      </div>
      <p class="maquette-regle maquette-texte-attaque">Les attaques de la partie jouent le geste de l'archétype du pion qui attaque ; la rareté de sa carte ajoute le cuivre ou l'or. Ou bien choisissez un geste et une rareté ici : le pion choisi (ou un des vôtres) attaque le pion adverse le plus proche, pour voir, sans rien changer à la partie.</p>
      <div class="maquette-archetypes">
        <button type="button" data-archetype="" aria-pressed="true">Le sien</button>
        ${ARCHETYPES_PANNEAU.map((a) => `<button type="button" data-archetype="${echapper(a)}" aria-pressed="false">${echapper(a)}</button>`).join('')}
      </div>
      <div class="maquette-ligne maquette-raretes">
        <button type="button" data-niveau="" aria-pressed="true">La sienne</button>
        <button type="button" data-niveau="0" aria-pressed="false">Commune</button>
        <button type="button" data-niveau="1" aria-pressed="false">Rare</button>
        <button type="button" data-niveau="2" aria-pressed="false">Épique</button>
      </div>
      <div class="maquette-ligne">
        <button class="bouton petit" type="button" data-maquette="attaquer">Jouer l'attaque</button>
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
void Promise.all([import('../../src/interface/plateau3d.ts'), import('./effets3d.ts'), import('./attaques3d.ts')]).then(([p3d, fx, atq]) => {
  p3d.reglerEssai({ epaisseur: 0.16, vue: { zoom: 1.45 } });
  fx.choisirMots(motsDe);
  // Pour les captures de vérification : les mots-clés montrés par un pion.
  (window as unknown as { motsMaquette?: typeof motsDe }).motsMaquette = motsDe;
  const scene = p3d.etendre((s, dt, jetons) => { fx.image(s, dt, jetons); atq.image(dt, jetons); });
  (window as unknown as { sceneMaquette?: unknown }).sceneMaquette = scene;
  atq.brancher(scene);
  attaques = atq;
  vitesseEffets = (v) => { fx.reglerVitesse(v); atq.reglerVitesse(v); };
  // Les attaques de la partie d'essai : le geste 3D du pion qui attaque, à la place de celui du jeu ; le jeu écrit
  // les dégâts au moment du coup.
  gesteAttaque.duree = (de, cible) => (caseGestes.checked ? atq.dureeCoup(de, cible) : null);
  gesteAttaque.jouer = (de, cible, lent) => { atq.jouer(de, cible, { k: lent }); };
});
let vitesseEffets: (v: number) => void = () => {};
panneau.querySelector<HTMLSelectElement>('[data-maquette="vitesse"]')!.addEventListener('change', (ev) => vitesseEffets(Number((ev.target as HTMLSelectElement).value)));

// ---------------------------------------------------------------- les attaques du panneau

let attaques: typeof import('./attaques3d.ts') | null = null;
const caseGestes = panneau.querySelector<HTMLInputElement>('[data-maquette="gestes"]')!;
const texteAttaque = panneau.querySelector<HTMLElement>('.maquette-texte-attaque')!;
let archetypeChoisi = '', niveauChoisi = '';

function presser(attribut: string, valeur: string): void {
  for (const b of panneau.querySelectorAll<HTMLElement>(`[${attribut}]`)) b.setAttribute('aria-pressed', String(b.getAttribute(attribut) === valeur));
}
/** Le texte du geste choisi (ou de celui du pion choisi). */
function decrireAttaque(): void {
  if (!attaques) return;
  const p = choisi ? pionDe(choisi) : null;
  const info = p ? attaques.lirePion(p) : null;
  const arch = archetypeChoisi || info?.archetype;
  const niv = (niveauChoisi === '' ? info?.niveau ?? 0 : Number(niveauChoisi)) as 0 | 1 | 2;
  const g = arch ? attaques.GESTES[arch] : null;
  if (!g || !arch) return;
  const origine = attaques.ORIGINE[arch];
  texteAttaque.innerHTML = `<strong>${echapper(arch)} · ${attaques.NOMS_NIVEAUX[niv]}</strong> : ${echapper(g.texte[0])} ${echapper(g.texte[niv + 1]!)}.${origine && origine !== arch ? ` <em>(geste du ${echapper(origine)} de la première maquette)</em>` : ''}`;
}

/** Le pion qui attaque (le pion choisi, sinon un des vôtres) et le pion de l'autre camp le plus proche. */
function duel(): { de: HTMLElement; cible: HTMLElement } | null {
  const tous = [...document.querySelectorAll<HTMLElement>('.table .plateau > .pion[data-uid]:not(.provisoire)')];
  const choix = choisi ? pionDe(choisi) : null;
  const de = choix && !choix.classList.contains('empereur') ? choix : tous.find((p) => p.classList.contains('moi') && !p.classList.contains('empereur'));
  if (!de) return null;
  const camp = de.classList.contains('lui') ? 'moi' : 'lui';
  const r = de.getBoundingClientRect();
  const loin = (p: HTMLElement) => { const q = p.getBoundingClientRect(); return Math.hypot(q.x - r.x, q.y - r.y); };
  const cible = tous.filter((p) => p.classList.contains(camp) && !p.classList.contains('empereur')).sort((a, b) => loin(a) - loin(b))[0];
  return cible ? { de, cible } : null;
}

panneau.addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement).closest<HTMLElement>('button');
  if (!b) return;
  if (b.dataset.archetype !== undefined) { archetypeChoisi = b.dataset.archetype; presser('data-archetype', archetypeChoisi); decrireAttaque(); }
  else if (b.dataset.niveau !== undefined) { niveauChoisi = b.dataset.niveau; presser('data-niveau', niveauChoisi); decrireAttaque(); }
  else if (b.dataset.maquette === 'attaquer' && attaques) {
    const d = duel();
    if (!d) { texteAttaque.textContent = 'Il faut un pion de chaque camp sur le plateau (le plateau en 3D).'; return; }
    const info = attaques.lirePion(d.de);
    const archetype = archetypeChoisi || info?.archetype || 'Guerrier';
    const niveau = (niveauChoisi === '' ? info?.niveau ?? 0 : Number(niveauChoisi)) as 0 | 1 | 2;
    if (!attaques.jouer(d.de, { el: d.cible, centre: null }, { choix: { archetype, niveau }, essai: true })) texteAttaque.textContent = 'Le plateau en 3D n\'est pas prêt (Options : Plateau en 3D).';
  }
});
document.addEventListener('pointerdown', () => requestAnimationFrame(decrireAttaque), true);
