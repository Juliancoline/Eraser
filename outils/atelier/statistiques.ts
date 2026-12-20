// Onglet « Statistiques » de l'atelier : une vue d'ensemble des cartes (demande de Julian du 12/12/2026).
// Les graphiques sont dessinés à partir des cartes telles qu'elles sont dans l'atelier (modifications en attente
// comprises) et suivent les filtres de l'onglet « Cartes » (recherche, deck, rareté, catégorie, coût). Jetons et cartes
// Récompense ne sont pas comptés.
//
// Choix de dessin : chaque deck a sa couleur de la charte, mais ces cinq couleurs sont proches les unes des autres
// (surtout pour un œil daltonien) ; un deck est donc toujours nommé (une ligne, une colonne ou un petit graphique par
// deck), jamais reconnu à sa seule couleur. Les grandeurs sont en sépia, du clair au foncé. Chaque graphique a ses
// chiffres en tableau (« Voir les chiffres ») et une bulle au survol.

import { echapper } from '../../src/interface/carte.ts';
import type { Mouvement } from '../../src/moteur/types.ts';

export interface CarteStat {
  id: string; nom: string; deck: string; famille: string; rarete: string; categorie: string;
  /** Coût total : PO et faveurs (un coût « X » compte pour 0). */
  cout: number; po: number;
  /** ATK et PV chiffrés (null : pas un pion, ou une formule comme « X »). */
  atk: number | null; pv: number | null;
  deplacement: Mouvement | null; portee: Mouvement | null;
  types: string[]; archetype: string | null; motsCles: string[]; exemplaires: number;
  /** Nombre de decks dont il faut des faveurs (2 ou 3 : carte hybride). */
  decksDuCout: number;
}
export interface ContexteStats {
  /** Les cartes retenues par les filtres (sans les jetons ni les récompenses). */
  cartes: () => CarteStat[];
  /** Ouvre la fiche d'une carte (onglet « Cartes »). */
  ouvrir: (id: string) => void;
}

const DECKS = [
  { nom: 'Khim Tay', famille: 'khim_tay' }, { nom: 'Héra', famille: 'hera' }, { nom: 'Filitus', famille: 'filitus' },
  { nom: 'Renanda', famille: 'renanda' }, { nom: 'Universelles', famille: 'universelles' },
];
const RARETES = ['Commun', 'Rare', 'Épique'];
const NATURES = ['Pion', 'Sort', 'Bâtiment'];
const MOTS_CLES = ['Rapide', 'Riposte', 'Bouclier', 'Camouflage', 'Vol', 'Explosif', 'Double attaque', 'Voyance', 'Rayon X', 'Ancré', 'Blindé', 'Magnétique', 'Enragé', 'Hâte', 'Conquérant'];
/** Les coûts de 10 et plus partagent la dernière colonne ; la force (ATK + PV) est plafonnée de même sur le dessin. */
const COUT_MAX = 10;
const FORCE_MAX = 20;

const moyenne = (l: number[]) => (l.length ? l.reduce((s, x) => s + x, 0) / l.length : null);
const mediane = (l: number[]) => {
  if (!l.length) return null;
  const t = [...l].sort((a, b) => a - b);
  return t.length % 2 ? t[(t.length - 1) / 2]! : (t[t.length / 2 - 1]! + t[t.length / 2]!) / 2;
};
const fr = (n: number | null, decimales = 1) => (n === null ? '—' : n.toLocaleString('fr-FR', { minimumFractionDigits: decimales, maximumFractionDigits: decimales }));
const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`;
const force = (c: CarteStat) => (c.atk === null || c.pv === null ? null : c.atk + c.pv);
/** Graduation ronde juste au-dessus de n (1, 2, 5, 10, 20…). */
function plafond(n: number): number {
  if (n <= 4) return Math.max(2, n);
  const p = 10 ** Math.floor(Math.log10(n));
  return [1, 2, 5, 10].map((k) => k * p).find((v) => v >= n)!;
}
/** Attributs de la bulle d'un élément : un titre et des lignes de détail. */
const bulle = (titre: string, detail: string[] = []) => `data-bulle="${echapper(titre)}" data-detail="${echapper(detail.join('\n'))}"`;
/** Noms pour une bulle : les premiers, puis « et n autres ». */
function noms(l: CarteStat[], max = 7): string[] {
  const t = l.slice(0, max).map((c) => c.nom);
  return l.length > max ? [...t, `et ${l.length - max} autres`] : t;
}
/** Teinte d'une case de tableau selon sa valeur (du parchemin au sépia). */
const teinte = (v: number, max: number) => (max > 0 && v > 0 ? ` style="--force:${Math.round((100 * v) / max)}%"` : '');

// ------------------------------------------------------------------ tuiles et tableaux

function tuiles(l: CarteStat[]): string {
  const pions = l.filter((c) => c.categorie === 'Pion');
  const t: [string, string, string][] = [
    ['Modèles de cartes', String(l.length), `${l.reduce((s, c) => s + c.exemplaires, 0)} exemplaires`],
    ['Pions', String(pions.length), `${l.filter((c) => c.categorie === 'Sort').length} sorts, ${l.filter((c) => c.categorie === 'Bâtiment').length} bâtiments`],
    ['Coût moyen', fr(moyenne(l.map((c) => c.cout))), `médiane ${fr(mediane(l.map((c) => c.cout)), 0)}`],
    ['ATK moyenne d\'un pion', fr(moyenne(pions.flatMap((c) => (c.atk === null ? [] : [c.atk])))), `médiane ${fr(mediane(pions.flatMap((c) => (c.atk === null ? [] : [c.atk]))), 0)}`],
    ['PV moyens d\'un pion', fr(moyenne(pions.flatMap((c) => (c.pv === null ? [] : [c.pv])))), `médiane ${fr(mediane(pions.flatMap((c) => (c.pv === null ? [] : [c.pv]))), 0)}`],
    ['Cartes hybrides', String(l.filter((c) => c.decksDuCout > 1).length), `${l.filter((c) => c.decksDuCout > 2).length} à trois decks`],
  ];
  return `<div class="stat-tuiles">${t.map(([nom, valeur, note]) => `<div class="stat-tuile"><span class="nom">${nom}</span><b>${valeur}</b><span class="note">${note}</span></div>`).join('')}</div>`;
}

/** Les decks qui ont au moins une carte affichée. */
const presents = (l: CarteStat[]) => DECKS.filter((d) => l.some((c) => c.famille === d.famille));

/** Pastille à la couleur d'un deck, devant son nom. */
const nomDeck = (d: { nom: string; famille: string }) => `<span class="stat-deck d-${d.famille}"><i></i>${d.nom}</span>`;

function repartition(l: CarteStat[]): string {
  const colonnes: [string, (c: CarteStat) => boolean][] = [
    ...NATURES.map((n) => [n === 'Pion' ? 'Pions' : n === 'Sort' ? 'Sorts' : 'Bâtiments', (c: CarteStat) => c.categorie === n] as [string, (c: CarteStat) => boolean]),
    ...RARETES.map((r) => [r === 'Commun' ? 'Communes' : r === 'Rare' ? 'Rares' : 'Épiques', (c: CarteStat) => c.rarete === r] as [string, (c: CarteStat) => boolean]),
    ['Hybrides', (c) => c.decksDuCout > 1],
  ];
  const max = Math.max(1, ...DECKS.flatMap((d) => colonnes.map(([, f]) => l.filter((c) => c.famille === d.famille && f(c)).length)));
  const ligne = (nom: string, cartes: CarteStat[], total = false) => `<tr${total ? ' class="total"' : ''}><th scope="row">${nom}</th>${colonnes.map(([, f]) => {
    const n = cartes.filter(f).length;
    return `<td${total ? '' : teinte(n, max)}>${n}</td>`;
  }).join('')}<td class="somme">${cartes.length}</td><td class="somme">${cartes.reduce((s, c) => s + c.exemplaires, 0)}</td></tr>`;
  return `<table class="stat-grille"><thead><tr><th scope="col">Deck</th>${colonnes.map(([n]) => `<th scope="col">${n}</th>`).join('')}<th scope="col">Modèles</th><th scope="col">Exemplaires</th></tr></thead>
    <tbody>${presents(l).map((d) => ligne(nomDeck(d), l.filter((c) => c.famille === d.famille))).join('')}${ligne('Ensemble', l, true)}</tbody></table>`;
}

function moyennes(l: CarteStat[]): string {
  const mesures: [string, (c: CarteStat) => number | null, (c: CarteStat) => boolean][] = [
    ['Coût moyen', (c) => c.cout, () => true],
    ['ATK moyenne (pions)', (c) => c.atk, (c) => c.categorie === 'Pion'],
    ['PV moyens (pions)', (c) => c.pv, (c) => c.categorie === 'Pion'],
  ];
  const valeur = (cartes: CarteStat[], m: (typeof mesures)[number], r: string) => moyenne(cartes.filter((c) => c.rarete === r && m[2](c)).flatMap((c) => { const v = m[1](c); return v === null ? [] : [v]; }));
  const maxima = mesures.map((m) => Math.max(0.001, ...DECKS.flatMap((d) => RARETES.map((r) => valeur(l.filter((c) => c.famille === d.famille), m, r) ?? 0))));
  const ligne = (nom: string, cartes: CarteStat[], total = false) => `<tr${total ? ' class="total"' : ''}><th scope="row">${nom}</th>${mesures.map((m, i) => RARETES.map((r, k) => {
    const v = valeur(cartes, m, r);
    return `<td class="${k === 0 ? 'debut' : ''}"${total || v === null ? '' : teinte(v, maxima[i]!)}>${fr(v)}</td>`;
  }).join('')).join('')}</tr>`;
  return `<table class="stat-grille"><thead>
    <tr><th rowspan="2" scope="col">Deck</th>${mesures.map(([n]) => `<th colspan="3" scope="colgroup" class="debut">${n}</th>`).join('')}</tr>
    <tr>${mesures.map(() => RARETES.map((r, k) => `<th scope="col" class="${k === 0 ? 'debut' : ''}">${r}</th>`).join('')).join('')}</tr></thead>
    <tbody>${presents(l).map((d) => ligne(nomDeck(d), l.filter((c) => c.famille === d.famille))).join('')}${ligne('Ensemble', l, true)}</tbody></table>`;
}

function motsCles(l: CarteStat[]): string {
  const compte = (mot: string, cartes: CarteStat[]) => cartes.filter((c) => c.motsCles.includes(mot));
  const decks = presents(l);
  const max = Math.max(1, ...MOTS_CLES.flatMap((m) => decks.map((d) => compte(m, l.filter((c) => c.famille === d.famille)).length)));
  const lignes = MOTS_CLES.map((m) => ({ m, total: compte(m, l).length })).sort((a, b) => b.total - a.total);
  return `<table class="stat-grille"><thead><tr><th scope="col">Mot-clé</th>${decks.map((d) => `<th scope="col">${nomDeck(d)}</th>`).join('')}<th scope="col">Ensemble</th></tr></thead>
    <tbody>${lignes.map(({ m, total }) => `<tr><th scope="row">${m}</th>${decks.map((d) => {
      const avec = compte(m, l.filter((c) => c.famille === d.famille));
      return `<td${teinte(avec.length, max)}${avec.length ? ` tabindex="0" ${bulle(`${m} · ${d.nom}`, noms(avec))}` : ''}>${avec.length || '·'}</td>`;
    }).join('')}<td class="somme">${total}</td></tr>`).join('')}</tbody></table>`;
}

// ------------------------------------------------------------------ colonnes (histogrammes)

interface Colonne { libelle: string; cartes: CarteStat[] }

/** Colonnes fines sur une ligne de base, graduations discrètes, valeur écrite sur la plus haute seulement. */
function colonnes(barres: Colonne[], o: { max?: number; axe: string; unite: string; classe?: string }): string {
  const L = 280, H = 190, g = 30, d = 10, h = 14, b = 34;
  const max = plafond(o.max ?? Math.max(1, ...barres.map((x) => x.cartes.length)));
  const pas = (L - g - d) / barres.length;
  const largeur = Math.min(24, pas - 4);
  const y = (n: number) => h + (H - h - b) * (1 - n / max);
  const sommet = Math.max(...barres.map((x) => x.cartes.length));
  const graduations = [0, max / 2, max].filter((v) => Number.isInteger(v));
  return `<svg class="stat-svg ${o.classe ?? ''}" viewBox="0 0 ${L} ${H}" role="img" aria-label="${echapper(o.axe)} : ${barres.map((x) => `${x.libelle} ${x.cartes.length}`).join(', ')}">
    ${graduations.map((v) => `<line class="grille" x1="${g}" x2="${L - d}" y1="${y(v)}" y2="${y(v)}"/><text class="axe" x="${g - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('')}
    ${barres.map((x, i) => {
      const cx = g + pas * (i + 0.5), n = x.cartes.length, haut = y(n), r = Math.min(4, largeur / 2, (H - b - haut));
      const forme = n ? `<path class="barre" d="M${cx - largeur / 2} ${H - b}V${haut + r}q0 ${-r} ${r} ${-r}h${largeur - 2 * r}q${r} 0 ${r} ${r}V${H - b}Z"/>` : '';
      const valeur = n && n === sommet ? `<text class="valeur" x="${cx}" y="${haut - 4}" text-anchor="middle">${n}</text>` : '';
      return `<g class="marque"${n ? ' tabindex="0"' : ''} ${bulle(`${o.unite} ${x.libelle} : ${pluriel(n, 'carte')}`, noms(x.cartes))}><rect class="zone" x="${cx - pas / 2}" y="${h}" width="${pas}" height="${H - h - b}"/>${forme}${valeur}</g>
        <text class="axe" x="${cx}" y="${H - b + 15}" text-anchor="middle">${x.libelle}</text>`;
    }).join('')}
    <line class="base" x1="${g}" x2="${L - d}" y1="${H - b}" y2="${H - b}"/>
    <text class="titre-axe" x="${(g + L - d) / 2}" y="${H - 3}" text-anchor="middle">${o.axe}</text>
  </svg>`;
}

const parCout = (l: CarteStat[]): Colonne[] => Array.from({ length: COUT_MAX + 1 }, (_, k) => ({
  libelle: k === COUT_MAX ? `${COUT_MAX}+` : String(k), cartes: l.filter((c) => (k === COUT_MAX ? c.cout >= COUT_MAX : c.cout === k)),
}));

function courbesDeCout(l: CarteStat[]): string {
  const series = DECKS.map((d) => ({ d, barres: parCout(l.filter((c) => c.famille === d.famille)) })).filter((s) => s.barres.some((x) => x.cartes.length));
  const max = Math.max(1, ...series.flatMap((s) => s.barres.map((x) => x.cartes.length)));
  return `<div class="stat-multiples">${series.map((s) => `<figure><figcaption>${nomDeck(s.d)}</figcaption>${colonnes(s.barres, { max, axe: 'Coût total (PO et faveurs)', unite: 'Coût', classe: `d-${s.d.famille}` })}</figure>`).join('')}</div>
    ${chiffres(['Coût', ...series.map((s) => s.d.nom)], parCout(l).map((x, k) => [x.libelle, ...series.map((s) => String(s.barres[k]!.cartes.length))]))}`;
}

function distributions(l: CarteStat[]): string {
  const pions = l.filter((c) => c.categorie === 'Pion');
  const tranche = (valeur: (c: CarteStat) => number | null, max: number): Colonne[] => Array.from({ length: max + 1 }, (_, k) => ({
    libelle: k === max ? `${max}+` : String(k), cartes: pions.filter((c) => { const v = valeur(c); return v !== null && (k === max ? v >= max : v === k); }),
  }));
  const series: [string, string, Colonne[]][] = [
    ['ATK', 'ATK', tranche((c) => c.atk, 7)],
    ['PV', 'PV', tranche((c) => c.pv, 12)],
    ['Déplacement (cases ; L = saut du cavalier)', 'Déplacement', mouvements(pions, (c) => c.deplacement)],
    ['Portée (cases ; L = saut du cavalier)', 'Portée', mouvements(pions, (c) => c.portee)],
  ];
  return `<div class="stat-multiples">${series.map(([axe, unite, barres]) => `<figure><figcaption>${unite}</figcaption>${colonnes(barres, { axe, unite })}</figure>`).join('')}</div>
    <div class="stat-rangee">${series.map(([, unite, barres]) => chiffres([unite, ...barres.map((x) => x.libelle)], [['Pions', ...barres.map((x) => String(x.cartes.length))]], `Chiffres : ${unite}`)).join('')}</div>`;
}

/** Pions rangés par distance de déplacement ou de portée : 0 à 8 cases, puis le saut en L. */
function mouvements(pions: CarteStat[], lire: (c: CarteStat) => Mouvement | null): Colonne[] {
  const cases = Array.from({ length: 9 }, (_, k) => ({ libelle: String(k), cartes: pions.filter((c) => { const m = lire(c); return !!m && !m.saut && m.cases === k; }) }));
  return [...cases, { libelle: 'L', cartes: pions.filter((c) => lire(c)?.saut) }];
}

// ------------------------------------------------------------------ force des pions selon leur coût

/** Médiane de la force (ATK + PV) des pions de chaque coût, là où il y a au moins 3 pions. */
function medianesParCout(pions: CarteStat[]): Map<number, number> {
  const m = new Map<number, number>();
  for (let k = 0; k <= COUT_MAX; k++) {
    const f = pions.filter((c) => Math.min(c.cout, COUT_MAX) === k).flatMap((c) => { const v = force(c); return v === null ? [] : [v]; });
    if (f.length >= 3) m.set(k, mediane(f)!);
  }
  return m;
}

function nuage(pions: CarteStat[], ref: Map<number, number>, classe: string): string {
  const L = 280, H = 210, g = 30, d = 12, h = 12, b = 34;
  const x = (k: number) => g + ((L - g - d) * (Math.min(k, COUT_MAX) + 0.5)) / (COUT_MAX + 1);
  const y = (v: number) => h + (H - h - b) * (1 - Math.min(v, FORCE_MAX) / FORCE_MAX);
  // Les pions de mêmes coût et force sont écartés côte à côte.
  const groupes = new Map<string, CarteStat[]>();
  for (const c of pions) { const k = `${Math.min(c.cout, COUT_MAX)}/${Math.min(force(c)!, FORCE_MAX)}`; groupes.set(k, [...(groupes.get(k) ?? []), c]); }
  const points = [...groupes.values()].flatMap((gr) => gr.map((c, i) => {
    const ecart = Math.min(6, 18 / gr.length);
    const cx = x(c.cout) + (i - (gr.length - 1) / 2) * ecart, cy = y(force(c)!);
    return `<g class="marque point" data-action="stat-ouvrir" data-id="${echapper(c.id)}" ${bulle(c.nom, [`Coût ${c.cout} · ${c.atk} ATK · ${c.pv} PV`, `${c.rarete}${c.motsCles.length ? ` · ${c.motsCles.join(', ')}` : ''}`, 'Clic : ouvrir la fiche'])}><circle class="zone" cx="${cx}" cy="${cy}" r="11"/><circle class="rond" cx="${cx}" cy="${cy}" r="4.2"/></g>`;
  }));
  const trace = [...ref].sort((a, b) => a[0] - b[0]);
  const fin = trace[trace.length - 1];
  return `<svg class="stat-svg ${classe}" viewBox="0 0 ${L} ${H}" role="img" aria-label="Force des pions (ATK + PV) selon leur coût : ${pluriel(pions.length, 'pion')}">
    ${[0, 5, 10, 15, 20].map((v) => `<line class="grille" x1="${g}" x2="${L - d}" y1="${y(v)}" y2="${y(v)}"/><text class="axe" x="${g - 6}" y="${y(v) + 4}" text-anchor="end">${v === FORCE_MAX ? `${v}+` : v}</text>`).join('')}
    ${Array.from({ length: COUT_MAX + 1 }, (_, k) => `<text class="axe" x="${x(k)}" y="${H - b + 15}" text-anchor="middle">${k === COUT_MAX ? `${k}+` : k}</text>`).join('')}
    ${trace.length > 1 ? `<polyline class="reference" points="${trace.map(([k, v]) => `${x(k)},${y(v)}`).join(' ')}"/><text class="note-reference" x="${Math.min(x(fin![0]) + 6, L - d)}" y="${y(fin![1]) - 6}" text-anchor="end">médiane</text>` : ''}
    <line class="base" x1="${g}" x2="${L - d}" y1="${H - b}" y2="${H - b}"/>
    ${points.join('')}
    <text class="titre-axe" x="${(g + L - d) / 2}" y="${H - 3}" text-anchor="middle">Coût total (PO et faveurs)</text>
  </svg>`;
}

function forceDesPions(l: CarteStat[]): string {
  const tous = l.filter((c) => c.categorie === 'Pion');
  const pions = tous.filter((c) => force(c) !== null);
  const ref = medianesParCout(pions);
  const series = DECKS.map((d) => ({ d, pions: pions.filter((c) => c.famille === d.famille) })).filter((s) => s.pions.length);
  const formules = tous.length - pions.length;
  // Écart à la médiane des pions de même coût : les plus forts et les plus faibles pour leur prix.
  const ecarts = pions.flatMap((c) => { const m = ref.get(Math.min(c.cout, COUT_MAX)); return m === undefined ? [] : [{ c, ecart: force(c)! - m, m }]; }).sort((a, b) => b.ecart - a.ecart);
  const ligne = (e: (typeof ecarts)[number]) => `<tr data-action="stat-ouvrir" data-id="${echapper(e.c.id)}" tabindex="0" title="Ouvrir la fiche"><th scope="row">${echapper(e.c.nom)}</th><td>${nomDeck(DECKS.find((d) => d.famille === e.c.famille) ?? DECKS[4]!)}</td><td>${e.c.cout}</td><td>${e.c.atk} / ${e.c.pv}</td><td>${fr(e.m, e.m % 1 ? 1 : 0)}</td><td class="somme">${e.ecart > 0 ? '+' : e.ecart < 0 ? '−' : ''}${fr(Math.abs(e.ecart), e.ecart % 1 ? 1 : 0)}</td></tr>`;
  const entete = '<thead><tr><th scope="col">Pion</th><th scope="col">Deck</th><th scope="col">Coût</th><th scope="col">ATK / PV</th><th scope="col">Médiane du coût</th><th scope="col">Écart</th></tr></thead>';
  const hauts = ecarts.filter((e) => e.ecart > 0).slice(0, 8), bas = ecarts.filter((e) => e.ecart < 0).slice(-8).reverse();
  return `<div class="stat-multiples">${series.map((s) => `<figure><figcaption>${nomDeck(s.d)} <small>${pluriel(s.pions.length, 'pion')}</small></figcaption>${nuage(s.pions, ref, `d-${s.d.famille}`)}</figure>`).join('')}</div>
    <p class="stat-note">Chaque point est un pion : son coût total en abscisse, sa force (ATK + PV) en ordonnée. Le trait pointillé est la médiane de tous les pions affichés, coût par coût : un point très au-dessus est fort pour son prix, un point très au-dessous compte sur son effet.${formules ? ` ${pluriel(formules, 'pion')} à statistiques « X » ${formules > 1 ? 'ne sont pas placés' : 'n\'est pas placé'}.` : ''}</p>
    ${ecarts.length ? `<div class="stat-deux"><div><h3>Les plus forts pour leur coût</h3><table class="stat-grille cliquable">${entete}<tbody>${hauts.map(ligne).join('')}</tbody></table></div>
      <div><h3>Les plus faibles pour leur coût</h3><table class="stat-grille cliquable">${entete}<tbody>${bas.map(ligne).join('')}</tbody></table></div></div>` : ''}
    ${chiffres(['Pion', 'Deck', 'Rareté', 'Coût', 'ATK', 'PV'], [...pions].sort((a, b) => a.cout - b.cout || a.nom.localeCompare(b.nom, 'fr')).map((c) => [c.nom, c.deck, c.rarete, String(c.cout), String(c.atk), String(c.pv)]), 'Voir tous les pions en tableau')}`;
}

// ------------------------------------------------------------------ barres classées

/** Barres horizontales classées, une teinte, la valeur au bout de chaque barre. */
function classement(lignes: { nom: string; cartes: CarteStat[] }[], vide: string): string {
  const l = lignes.filter((x) => x.cartes.length).sort((a, b) => b.cartes.length - a.cartes.length || a.nom.localeCompare(b.nom, 'fr'));
  if (!l.length) return `<p class="stat-note">${vide}</p>`;
  const garde = l.slice(0, 14), reste = l.slice(14);
  const max = garde[0]!.cartes.length;
  return `<ul class="stat-barres">${garde.map((x) => `<li tabindex="0" ${bulle(`${x.nom} : ${pluriel(x.cartes.length, 'carte')}`, noms(x.cartes))}><span class="nom">${echapper(x.nom)}</span><span class="piste"><i style="width:${(100 * x.cartes.length) / max}%"></i></span><b>${x.cartes.length}</b></li>`).join('')}</ul>
    ${reste.length ? `<p class="stat-note">Et aussi : ${reste.map((x) => `${echapper(x.nom)} (${x.cartes.length})`).join(', ')}.</p>` : ''}`;
}

const groupes = (l: CarteStat[], cles: (c: CarteStat) => string[]) => {
  const m = new Map<string, CarteStat[]>();
  for (const c of l) for (const k of cles(c)) m.set(k, [...(m.get(k) ?? []), c]);
  return [...m].map(([nom, cartes]) => ({ nom, cartes }));
};

/** Les chiffres d'un graphique, en tableau replié. */
function chiffres(entetes: string[], lignes: string[][], titre = 'Voir les chiffres'): string {
  return `<details class="stat-chiffres"><summary>${titre}</summary><div class="defile"><table class="stat-grille"><thead><tr>${entetes.map((e) => `<th scope="col">${echapper(e)}</th>`).join('')}</tr></thead>
    <tbody>${lignes.map((l) => `<tr>${l.map((v, i) => (i === 0 ? `<th scope="row">${echapper(v)}</th>` : `<td>${echapper(v)}</td>`)).join('')}</tr>`).join('')}</tbody></table></div></details>`;
}

// ------------------------------------------------------------------ installation

export function installerStatistiques(ctx: ContexteStats) {
  const vue = document.getElementById('vue-stats')!;
  const bulleEl = document.createElement('div');
  bulleEl.id = 'stat-bulle';
  bulleEl.hidden = true;
  bulleEl.append(document.createElement('b'), document.createElement('span'));
  document.body.append(bulleEl);

  function rafraichir(): void {
    const l = ctx.cartes();
    if (!l.length) { vue.innerHTML = '<p class="vide">Aucune carte ne correspond à ces filtres.</p>'; return; }
    const pions = l.filter((c) => c.categorie === 'Pion');
    const section = (titre: string, sous: string, corps: string, large = true) => `<section class="stat-plaque${large ? ' large' : ''}"><header><h2>${titre}</h2><p>${sous}</p></header>${corps}</section>`;
    vue.innerHTML = `${tuiles(l)}
      ${section('Répartition', 'Nombre de modèles de cartes par deck, par nature et par rareté.', repartition(l))}
      ${section('Courbe de coût', 'Nombre de cartes à chaque coût total (PO et faveurs additionnées), deck par deck, à la même échelle.', courbesDeCout(l))}
      ${pions.length ? section('Force des pions selon leur coût', 'Ce qu\'un pion apporte en ATK et en PV pour ce qu\'il coûte.', forceDesPions(l)) : ''}
      ${section('Moyennes par deck et par rareté', 'Coût de toutes les cartes ; ATK et PV des pions seulement.', moyennes(l))}
      ${pions.length ? section('Statistiques des pions', 'Combien de pions ont chaque valeur d\'ATK, de PV, de déplacement et de portée.', distributions(l)) : ''}
      ${section('Mots-clés', 'Nombre de cartes qui portent chaque mot-clé, par deck.', motsCles(l))}
      ${section('Types', 'Les types les plus fréquents (une carte peut en avoir plusieurs).', classement(groupes(l, (c) => c.types), 'Aucune carte affichée n\'a de type.'), false)}
      ${pions.length ? section('Archétypes', 'Les archétypes des pions.', classement(groupes(pions, (c) => [c.archetype ?? 'Sans archétype']), 'Aucun pion affiché.'), false) : ''}
      <p class="stat-note pied">Jetons et cartes Récompense ne sont pas comptés. Les chiffres suivent les filtres ci-dessus et tiennent compte des modifications en attente.</p>`;
  }

  // Bulle au survol et au clavier : le texte est posé tel quel (jamais interprété).
  function montrer(el: HTMLElement, x: number, y: number): void {
    (bulleEl.firstChild as HTMLElement).textContent = el.dataset.bulle ?? '';
    (bulleEl.lastChild as HTMLElement).textContent = el.dataset.detail ?? '';
    bulleEl.hidden = false;
    const r = bulleEl.getBoundingClientRect();
    bulleEl.style.left = `${Math.max(8, Math.min(x + 14, innerWidth - r.width - 8))}px`;
    bulleEl.style.top = `${y + 18 + r.height > innerHeight ? Math.max(8, y - r.height - 12) : y + 18}px`;
  }
  const cible = (ev: Event) => (ev.target as Element).closest?.<HTMLElement>('[data-bulle]') ?? null;
  vue.addEventListener('pointermove', (ev) => { const el = cible(ev); if (el) montrer(el, ev.clientX, ev.clientY); else bulleEl.hidden = true; });
  vue.addEventListener('pointerleave', () => { bulleEl.hidden = true; });
  vue.addEventListener('focusin', (ev) => { const el = cible(ev); if (el) { const r = el.getBoundingClientRect(); montrer(el, r.left + r.width / 2, r.bottom - 8); } });
  vue.addEventListener('focusout', () => { bulleEl.hidden = true; });
  const ouvrir = (ev: Event) => { const el = (ev.target as Element).closest?.<HTMLElement>('[data-action="stat-ouvrir"]'); if (el?.dataset.id) { bulleEl.hidden = true; ctx.ouvrir(el.dataset.id); } };
  vue.addEventListener('click', ouvrir);
  vue.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') ouvrir(ev); });

  return { rafraichir };
}
