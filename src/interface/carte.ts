// Dessin des cartes, à la manière d'un jeu de cartes en ligne : cadre aux couleurs du deck, coûts en gemmes,
// diagrammes de déplacement et de portée à la place d'une illustration, texte de règles, ATK et PV.
// Tout vient des données des cartes : aucun texte ni statistique de carte n'est écrit ici.

import { NOMS_DECKS } from '../moteur/cartes.ts';
import type { Deck, Modele, MotCle, Mouvement } from '../moteur/types.ts';
import type { VuePion } from '../moteur/vue.ts';

export type Famille = Deck | 'universelles' | 'neutre';

export const echapper = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** Emblème de chaque deck, dessiné à la place d'une illustration. */
export const EMBLEMES: Record<Famille, string> = {
  khim_tay: '◉', hera: '☣', filitus: '✠', renanda: '⚙', universelles: '⚔', neutre: '♔',
};

/** Identité des decks (CLAUDE.md, « Univers et identité des decks »), affichée sur le dos des piles. */
export const THEMES: Record<Deck, string> = {
  khim_tay: 'Contrôle · vision, défausse, cimetière',
  hera: 'Agressif · infection, sacrifices, Goules',
  filitus: 'Défensif · soins, Bouclier, golems',
  renanda: 'Déplacements · repousser, pièges, vapeur',
};

/** Symbole court de chaque mot-clé, sur les pions du plateau. */
export const SYMBOLES_MOTS_CLES: Record<MotCle, string> = {
  Rapide: '»', Riposte: '↺', Bouclier: '◈', Camouflage: '◌', Vol: '⇡', Explosif: '✸',
  'Double attaque': '×2', Scan: '⊙', 'Rayon X': '⟿', Ancré: '⚓', Blindé: '▣', Magnétique: '∩',
};

const MOTS_CLES = Object.keys(SYMBOLES_MOTS_CLES) as MotCle[];

export function notation(m: Mouvement): string {
  if (m.saut) return 'L';
  if (m.cases === 0) return '—';
  const a = (dx: number, dy: number) => m.directions.some(([x, y]) => x === dx && y === dy);
  const lettres = [a(1, 0) ? 'H' : '', a(0, 1) ? 'V' : '', a(1, 1) ? 'D' : ''].filter(Boolean).join(' ');
  return `${m.cases} ${lettres}`;
}

/**
 * Petit plateau 7 × 7 centré sur le pion : cases atteintes par le déplacement ou la portée (3 cases au plus ;
 * au-delà, le nombre de cases est écrit dessous).
 */
export function diagramme(m: Mouvement, genre: 'deplacement' | 'portee'): string {
  const R = 3;
  const marquees = new Set<string>();
  if (m.saut) for (const [dx, dy] of m.directions) marquees.add(`${dx},${dy}`);
  else for (const [dx, dy] of m.directions) for (let i = 1; i <= Math.min(m.cases, R); i++) marquees.add(`${dx * i},${dy * i}`);
  const cellules: string[] = [];
  for (let dy = R; dy >= -R; dy--) {
    for (let dx = -R; dx <= R; dx++) {
      const classe = dx === 0 && dy === 0 ? 'centre' : marquees.has(`${dx},${dy}`) ? 'on' : '';
      cellules.push(`<i${classe ? ` class="${classe}"` : ''}></i>`);
    }
  }
  const titre = genre === 'deplacement' ? 'Déplacement' : 'Portée';
  return `<span class="diagramme ${genre}" title="${titre} : ${notation(m)}"><span class="grille">${cellules.join('')}</span><span class="legende">${genre === 'deplacement' ? '➜' : '◎'} ${notation(m)}</span></span>`;
}

/** Texte de règles : « Passif : » et « Actif : » en tête de ligne, mots-clés en gras. */
export function texteRegles(effet: string): string {
  const motif = new RegExp(`\\b(${MOTS_CLES.map((m) => m.replace(' ', '\\s')).join('|')})\\b`, 'g');
  return effet.split('\n').filter((l) => l.trim()).map((ligne) => {
    let html = echapper(ligne.trim()).replace(motif, '<b>$1</b>');
    html = html.replace(/^(Passif|Actif)\s*:/i, (_, t: string) => `<span class="etiquette-${t.toLowerCase()}">${t}</span>`);
    return `<p>${html}</p>`;
  }).join('');
}

/** Ce qu'il faut pour dessiner une carte : un modèle, ou un pion du plateau avec ses valeurs actuelles. */
export interface Fiche {
  nom: string;
  famille: Famille;
  rarete: string;
  categorie: string;
  coutDollars: number;
  coutFaveurs: Partial<Record<Deck, number | 'X'>>;
  atk: number | string | null;
  pv: number | string | null;
  pvMax?: number;
  deplacement?: Mouvement;
  portee?: Mouvement;
  types: string[];
  motsCles: string[];
  effet: string;
  largeur: number;
  /** Écart avec la carte d'origine (pion du plateau) : +1 vert, -1 rouge. */
  ecartAtk?: number;
}

export function ficheModele(m: Modele): Fiche {
  return {
    nom: m.nom, famille: m.deck, rarete: m.rarete, categorie: m.categorie, coutDollars: m.coutDollars, coutFaveurs: m.coutFaveurs,
    atk: m.categorie === 'Pion' ? m.atk : null, pv: m.categorie === 'Sort' ? null : m.pv,
    deplacement: m.categorie === 'Pion' ? m.deplacement : undefined, portee: m.categorie === 'Pion' ? m.portee : undefined,
    types: m.types, motsCles: m.motsCles, effet: m.effet, largeur: m.largeur,
  };
}

/** Fiche d'un pion du plateau : valeurs actuelles, effet de sa carte s'il en a une. */
export function fichePion(p: VuePion, m: Modele | undefined, nomJeton?: string): Fiche {
  const base = m ? ficheModele(m) : null;
  const atkBase = typeof m?.atk === 'number' ? m.atk : p.atk;
  return {
    nom: p.nom || nomJeton || 'Pion', famille: p.empereur ? 'neutre' : base?.famille ?? 'neutre', rarete: base?.rarete ?? (p.empereur ? 'Empereur' : 'Jeton'),
    categorie: p.empereur ? 'Empereur' : base ? 'Pion' : 'Jeton', coutDollars: base?.coutDollars ?? 0, coutFaveurs: base?.coutFaveurs ?? {},
    atk: p.atk, pv: p.pv, pvMax: p.pvMax, deplacement: p.deplacement, portee: p.portee, types: p.types, motsCles: p.motsCles,
    effet: base?.effet ?? (p.empereur ? 'Si votre vrai Empereur est éliminé, vous perdez la partie.' : ''), largeur: p.largeur,
    ecartAtk: Math.sign(p.atk - atkBase),
  };
}

function gemmes(f: Fiche): string {
  const g: string[] = [];
  for (const [d, n] of Object.entries(f.coutFaveurs)) g.push(`<span class="gemme deck-${d}" title="${n} faveur(s) ${NOMS_DECKS[d as Deck]}">${n}</span>`);
  if (f.coutDollars) g.push(`<span class="gemme dollar" title="${f.coutDollars} $">${f.coutDollars}</span>`);
  if (!g.length && f.categorie !== 'Empereur' && f.categorie !== 'Jeton') g.push('<span class="gemme gratuit" title="Gratuit">0</span>');
  return g.join('');
}

const classeRarete = (r: string) => r.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export interface OptionsCarte {
  /** data-action de la carte, et attributs data-* supplémentaires. */
  action?: string;
  donnees?: Record<string, string | number>;
  classes?: string[];
  /** Largeur de la carte (CSS), par exemple « 9rem ». */
  largeur?: string;
  titre?: string;
}

/** Une carte complète. Toutes les mesures internes sont en em : la carte se dessine à n'importe quelle taille. */
export function carteHtml(f: Fiche, o: OptionsCarte = {}): string {
  const classes = ['carte-jeu', `deck-${f.famille}`, `rarete-${classeRarete(f.rarete)}`, `categorie-${classeRarete(f.categorie)}`, ...(o.classes ?? [])];
  // Place du texte : moindre pour un pion (diagrammes, ATK et PV).
  const longueur = f.effet.length + (f.deplacement ? 40 : 0);
  if (longueur > 120) classes.push('texte-long');
  if (longueur > 210) classes.push('texte-tres-long');
  const donnees = Object.entries(o.donnees ?? {}).map(([k, v]) => ` data-${k}="${echapper(String(v))}"`).join('');
  const action = o.action ? ` data-action="${o.action}" role="button" tabindex="0"` : '';
  const style = o.largeur ? ` style="--l:${o.largeur}"` : '';
  const illustration = f.deplacement && f.portee
    ? `<span class="diagrammes">${diagramme(f.deplacement, 'deplacement')}${diagramme(f.portee, 'portee')}</span>`
    : `<span class="embleme">${EMBLEMES[f.famille]}</span>`;
  const ligneType = [f.categorie, ...f.types.filter((t) => t !== f.categorie)].join(' · ') + (f.largeur > 1 ? ` · ${f.largeur} cases` : '');
  const blesse = f.pvMax !== undefined && typeof f.pv === 'number' && f.pv < f.pvMax;
  const pied = f.atk !== null || f.pv !== null ? `<span class="pied">
      ${f.atk !== null ? `<span class="stat atk${f.ecartAtk ? (f.ecartAtk > 0 ? ' plus' : ' moins') : ''}" title="ATK">${echapper(String(f.atk))}</span>` : '<span></span>'}
      ${f.motsCles.length ? `<span class="mots">${f.motsCles.map((m) => echapper(m)).join(' · ')}</span>` : '<span></span>'}
      ${f.pv !== null ? `<span class="stat pv${blesse ? ' blesse' : ''}" title="PV${f.pvMax !== undefined ? ` (max ${f.pvMax})` : ''}">${echapper(String(f.pv))}</span>` : '<span></span>'}
    </span>` : '';
  return `<div class="${classes.join(' ')}"${action}${donnees}${style}${o.titre ? ` title="${echapper(o.titre)}"` : ''}>
    <span class="cadre">
      <span class="entete"><span class="couts">${gemmes(f)}</span><span class="nom">${echapper(f.nom)}</span></span>
      <span class="illustration">${illustration}<span class="joyau" title="${echapper(f.rarete)}"></span></span>
      <span class="ligne-type">${echapper(ligneType)}</span>
      <span class="texte">${texteRegles(f.effet)}</span>
      ${pied}
    </span>
  </div>`;
}

/** Dos de carte : celui d'un deck (pile, pioche adverse) ou un dos neutre (main adverse). */
export function dosHtml(famille: Famille | null, o: { largeur?: string; classes?: string[] } = {}): string {
  const style = o.largeur ? ` style="--l:${o.largeur}"` : '';
  return `<div class="dos-carte ${famille ? `deck-${famille}` : 'neutre'} ${(o.classes ?? []).join(' ')}"${style}><span class="embleme">${famille ? EMBLEMES[famille] : '✦'}</span></div>`;
}
