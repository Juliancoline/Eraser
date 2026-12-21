// Maquette, espace d'essai (19/12/2026, demande de Julian : « reprends l'artefact Maquette et remets-le à jour sur la
// base du jeu pour reprendre un espace d'essai ») : le vrai client du jeu, avec son moteur, sans serveur ni compte.
// La page s'ouvre sur une partie d'essai (scene.ts) ; on y essaie les animations des mots-clés, passives sur les
// pions (mots-cles.ts, demande de Julian : « Mots-clés d'abord ») puis celles des attaques (attaques.ts : un geste par
// archétype, des couches par rareté), avant de les mettre dans le jeu. Les figurines 3D et les jetons
// par archétype de l'ancienne maquette sont abandonnés.

import './faux-serveur.ts';
import '../../src/interface/main.ts';
import { iconeMotCle, MOTS_CLES } from '../../src/interface/dessin.ts';
import { motCle } from '../../src/moteur/lexique.ts';
import type { MotCle } from '../../src/moteur/types.ts';
import { motsReels, regler, synchroniser } from './mots-cles.ts';
import { MODELES } from '../../src/moteur/cartes.ts';
import { famillesCadre } from '../../src/interface/carte.ts';
import { jetonPion } from '../../src/interface/jetons.ts';
import { illustrationDe } from '../../src/interface/illustrations.ts';
import { gesteAttaque } from '../../src/interface/animations.ts';
import { ARCHETYPES_ATTAQUE, arreter, CARTES, GESTES, lirePion, NOMS_RARETES, PLACES, RARETES, scene, type Niveau } from './attaques.ts';
import { prechargerBruitages, reglerBruitages } from './bruitages.ts';

// Essai du 21/12/2026 (demande de Julian : « agrandir la taille de toutes les cases, et d'épaissir les pions ») : en
// 3D, la vue de départ est plus proche (cases plus grandes) et les jetons deux fois plus épais.
void import('../../src/interface/plateau3d.ts').then((m) => m.reglerEssai({ epaisseur: 0.16, vue: { zoom: 1.3 } }));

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
      <p class="maquette-regle">Chaque pion montre en continu les mots-clés qu'il a. Cliquez un pion du plateau, puis un mot-clé pour le lui ajouter ou le retirer. Survolez un mot-clé pour lire sa règle.</p>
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
      <h3>Attaques</h3>
      <p>Un geste par archétype ; la rareté ajoute des couches (fer, cuivre, or). L'arène efface les pions de la partie le temps de l'essai.</p>
      <div class="maquette-archetypes">${ARCHETYPES_ATTAQUE.map((a, i) => `<button type="button" data-archetype="${echapper(a)}" aria-pressed="${i === 0}">${echapper(a)}</button>`).join('')}</div>
      <div class="maquette-raretes">${NOMS_RARETES.map((r, i) => `<button type="button" data-niveau="${i}" aria-pressed="${i === 0}">${r}</button>`).join('')}</div>
      <div class="maquette-ligne">
        <button class="bouton petit" type="button" data-maquette="rejouer">Rejouer</button>
        <button class="bouton petit" type="button" data-maquette="trois">Les 3 raretés</button>
        <button class="bouton petit" type="button" data-maquette="quitter-arene">Quitter l'arène</button>
      </div>
      <div class="maquette-ligne">
        <label>Ralenti <select data-maquette="ralenti"><option value="1" selected>× 1</option><option value="2">× 2</option><option value="4">× 4</option></select></label>
        <label><input type="checkbox" data-maquette="gestes-partie" checked> Gestes dans la partie</label>
      </div>
      <div class="maquette-ligne">
        <label><input type="checkbox" data-maquette="bruitages" checked> Bruitages</label>
        <label>Volume <input type="range" data-maquette="volume" min="0" max="1" step="0.05" value="0.8"></label>
      </div>
      <p class="maquette-texte-attaque">Choisissez un archétype : son geste se joue dans l'arène. Les attaques de la partie d'essai jouent aussi le geste de leur pion.</p>
    </section>
  </div>`;
document.body.append(panneau);

const regle = panneau.querySelector<HTMLElement>('.maquette-regle')!;
const consigne = regle.innerHTML;
const nomPion = panneau.querySelector<HTMLElement>('[data-maquette="pion"]')!;
const caseReels = panneau.querySelector<HTMLInputElement>('[data-maquette="reels"]')!;
const texteRegle = (k: MotCle) => `<strong>${echapper(k)}</strong> : ${echapper(motCle(k)?.regle ?? '')}`;

// ---------------------------------------------------------------- les mots-clés de chaque pion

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

let prevu = 0;
function rafraichir(): void {
  if (prevu) return;
  prevu = requestAnimationFrame(() => { prevu = 0; synchroniser(motsDe); boutons(); });
}
// Le rendu de la partie réécrit le plateau à chaque action : on repose les effets après lui.
// Les calques des mots-clés et des attaques sont à nous : ils ne demandent pas de reposer les effets.
const nous = (n: Node) => !!(n as Element).classList && ['mc-passifs', 'atq', 'atq-calque', 'atq-pion'].some((c) => (n as Element).classList.contains(c));
new MutationObserver((liste) => {
  if (liste.some((m) => m.type === 'attributes' || (!(m.target as Element).closest?.('.mc-passifs, .atq-calque') && ![...m.addedNodes, ...m.removedNodes].every(nous)))) rafraichir();
}).observe(document.getElementById('app') ?? document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-mots-cles', 'data-uid'] });
rafraichir();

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

panneau.querySelector<HTMLSelectElement>('[data-maquette="vitesse"]')!.addEventListener('change', (ev) => regler(Number((ev.target as HTMLSelectElement).value)));

// ---------------------------------------------------------------- attaques

let archetype = ARCHETYPES_ATTAQUE[0]!;
let niveau: Niveau = 0;
/** Chaque essai lancé a son numéro : « Les 3 raretés » s'arrête si on en lance un autre. */
let essai = 0;
const texteAttaque = panneau.querySelector<HTMLElement>('.maquette-texte-attaque')!;
const ralenti = panneau.querySelector<HTMLSelectElement>('[data-maquette="ralenti"]')!;
const gestesPartie = panneau.querySelector<HTMLInputElement>('[data-maquette="gestes-partie"]')!;
const CIBLE = 'universelles-colosse';
const caseBruitages = panneau.querySelector<HTMLInputElement>('[data-maquette="bruitages"]')!;
const curseurVolume = panneau.querySelector<HTMLInputElement>('[data-maquette="volume"]')!;
caseBruitages.addEventListener('change', () => reglerBruitages({ actif: caseBruitages.checked }));
curseurVolume.addEventListener('input', () => reglerBruitages({ volume: Number(curseurVolume.value) }));
// Les sons enregistrés se chargent dès l'ouverture, pour que la première attaque ne soit pas muette.
void prechargerBruitages();

/** Les corps 3D des jetons suivent la table : on leur signale les jetons ajoutés ou retirés hors du rendu. */
function releverCorps(): void {
  if (document.documentElement.classList.contains('plateau-3d')) void import('../../src/interface/plateau3d.ts').then((m) => m.releverJetons());
}

/** Un jeton de démonstration, à la case donnée de la grille du plateau. */
function jetonArene(id: string, cote: 'bas' | 'haut', rarete: string, ligne: number, colonne: number): HTMLElement {
  const m = MODELES.get(id)!;
  const el = document.createElement('div');
  el.className = `pion ${cote === 'bas' ? 'moi' : 'lui'} atq-pion`;
  el.setAttribute('data-hors-rendu', '');
  el.style.cssText = `grid-row:${ligne};grid-column:${colonne}`;
  el.innerHTML = jetonPion({ cote, familles: famillesCadre({ famille: m.deck, coutFaveurs: m.coutFaveurs }), rarete, atk: m.atk, pv: m.pv, illustration: illustrationDe(m.id) });
  return el;
}

/** Ouvre l'arène : les pions de la partie s'effacent, l'attaquant et sa cible sont posés à la bonne distance. */
function poserArene(): { A: HTMLElement; C: HTMLElement } | null {
  const plateau = document.querySelector<HTMLElement>('#app .table .plateau');
  if (!plateau) return null;
  arreter(document.querySelector<HTMLElement>('#app .table .atq-calque'));
  for (const e of plateau.querySelectorAll('.atq-pion')) e.remove();
  document.documentElement.classList.add('maquette-arene');
  const rangees = getComputedStyle(plateau).gridTemplateRows.split(' ').length || 9;
  const [[ra, ca], [rb, cb]] = PLACES[archetype]!;
  const A = jetonArene(CARTES[archetype]![niveau], 'bas', RARETES[niveau], rangees + 1 - ra, ca);
  const C = jetonArene(CIBLE, 'haut', 'Commun', rangees + 1 - rb, cb);
  plateau.append(A, C);
  releverCorps();
  return { A, C };
}

function quitterArene(): void {
  essai++;
  arreter(document.querySelector<HTMLElement>('#app .table .atq-calque'));
  for (const e of document.querySelectorAll('#app .atq-pion')) e.remove();
  document.documentElement.classList.remove('maquette-arene');
  releverCorps();
}

function boutonsAttaque(): void {
  for (const b of panneau.querySelectorAll<HTMLElement>('[data-archetype]')) b.setAttribute('aria-pressed', String(b.dataset.archetype === archetype));
  for (const b of panneau.querySelectorAll<HTMLElement>('[data-niveau]')) b.setAttribute('aria-pressed', String(Number(b.dataset.niveau) === niveau));
}

/** Joue le geste choisi dans l'arène ; rend sa durée (ms), ou 0 s'il n'y a pas de plateau. */
function jouerAttaque(): Promise<number> {
  const n = ++essai;
  boutonsAttaque();
  const places = poserArene();
  const m = MODELES.get(CARTES[archetype]![niveau])!;
  const autre = m.rarete !== RARETES[niveau] ? ` (carte ${m.rarete.toLowerCase()}, cerclée du métal ${NOMS_RARETES[niveau].toLowerCase()})` : '';
  texteAttaque.innerHTML = `<strong>${echapper(archetype)} · ${NOMS_RARETES[niveau]}</strong> : ${echapper(m.nom)}${echapper(autre)}.<br>${echapper(GESTES[archetype]!.texte)}`;
  if (!places) { texteAttaque.innerHTML += '<br><em>Ouvrez d\'abord la partie d\'essai.</em>'; return Promise.resolve(0); }
  // Deux images : le temps que la grille place les jetons.
  return new Promise((fin) => requestAnimationFrame(() => requestAnimationFrame(() => {
    const s = n === essai ? scene(places.A, places.C, { k: Number(ralenti.value), demo: true, degats: String(m.atk) }) : null;
    fin(s ? GESTES[archetype]!.jouer(s, niveau) * s.k : 0);
  })));
}

async function troisRaretes(): Promise<void> {
  const n = essai + 1;
  for (const r of [0, 1, 2] as Niveau[]) {
    niveau = r;
    const duree = await jouerAttaque();
    if (essai !== n + r || !duree) return;
    await new Promise((ok) => setTimeout(ok, duree + 350));
    if (essai !== n + r) return;
  }
}

panneau.addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement).closest<HTMLElement>('button');
  if (!b) return;
  if (b.dataset.archetype) { archetype = b.dataset.archetype; void jouerAttaque(); }
  else if (b.dataset.niveau) { niveau = Number(b.dataset.niveau) as Niveau; void jouerAttaque(); }
  else if (b.dataset.maquette === 'rejouer') void jouerAttaque();
  else if (b.dataset.maquette === 'trois') void troisRaretes();
  else if (b.dataset.maquette === 'quitter-arene') quitterArene();
});

// Les attaques de la partie d'essai jouent le geste de l'archétype et de la rareté du pion qui attaque.
gesteAttaque.duree = (de, cible) => {
  const info = gestesPartie.checked ? lirePion(de) : null;
  const s = info ? scene(de, cible, { k: 1, demo: false, degats: '' }) : null;
  return info && s ? GESTES[info.archetype]!.impact(s, info.niveau) : null;
};
gesteAttaque.jouer = (de, cible, lent) => {
  const info = lirePion(de);
  const s = info ? scene(de, cible, { k: lent, demo: false, degats: '' }) : null;
  if (info && s) GESTES[info.archetype]!.jouer(s, info.niveau);
};

