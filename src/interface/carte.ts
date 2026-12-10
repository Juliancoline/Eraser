// Dessin des cartes, sur le gabarit des anciennes cartes de Julian (sans illustration pendant les tests) : bandeau du
// nom aux couleurs du deck, pastilles de rareté et de catégorie, ATK et PV, grilles de déplacement et de portée, texte
// de règles, bandeau des coûts. Tout vient des données des cartes : aucun texte ni statistique de carte n'est écrit ici.

import { NOMS_DECKS } from '../moteur/cartes.ts';
import { REGLES_PAR_DEFAUT } from '../moteur/regles.ts';
import type { Deck, Modele, MotCle, Mouvement } from '../moteur/types.ts';
import type { VuePion } from '../moteur/vue.ts';

export type Famille = Deck | 'universelles' | 'neutre';

export const echapper = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** Emblème de chaque deck : dos des cartes, pions du plateau, filigrane du texte. */
export const EMBLEMES: Record<Famille, string> = {
  khim_tay: '◉', hera: '☣', filitus: '✠', renanda: '⚙', universelles: '⚔', neutre: '♔',
};

/** Identité des decks (CLAUDE.md, « Univers et identité des decks »), affichée sur les piles. */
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

/** Rappel de règle des mots-clés (tableau « Mots-clés » de CLAUDE.md), en italique sur les cartes lues en grand. */
export const RAPPELS_MOTS_CLES: Record<MotCle, string> = {
  Rapide: 'se déplace sans consommer un des déplacements du tour',
  Riposte: "quand il reçoit une attaque, même à distance, il inflige son ATK à l'attaquant",
  Bouclier: 'la première instance de dégâts reçue est annulée',
  Camouflage: 'ne peut être ciblé ni par les sorts ni par les actifs adverses',
  Vol: 'traverse les autres pions pendant son déplacement',
  Explosif: 'chaque attaque touche aussi les 4 cases en croix autour de la cible',
  'Double attaque': 'peut attaquer deux fois par tour',
  Scan: 'à la pioche, regardez une carte de plus',
  'Rayon X': 'les attaques traversent les pions interposés',
  Ancré: 'ne peut pas être déplacé, repoussé ou attiré par les effets adverses',
  Blindé: 'dégâts reçus réduits de 1 (minimum 1)',
  Magnétique: 'les pions adverses adjacents ne peuvent pas se déplacer',
};

/** Texte de l'infobulle d'un mot-clé : « Vol : traverse les autres pions… ». */
export function infoMotCle(mot: string): string {
  const k = mot.replace(/\s/, ' ') as MotCle;
  const r = RAPPELS_MOTS_CLES[k];
  return r ? `${SYMBOLES_MOTS_CLES[k] ?? ''} ${k} : ${r.charAt(0).toUpperCase()}${r.slice(1)}.`.trim() : k;
}

/** Abréviation d'un deck sur les pastilles de coût (« KHI 2 »), tirée de son nom. */
export const abreviation = (d: Deck) => NOMS_DECKS[d].slice(0, 3).toUpperCase();

export function notation(m: Mouvement): string {
  if (m.saut) return 'L';
  if (m.cases === 0) return '—';
  const a = (dx: number, dy: number) => m.directions.some(([x, y]) => x === dx && y === dy);
  const lettres = [a(1, 0) ? 'H' : '', a(0, 1) ? 'V' : '', a(1, 1) ? 'D' : ''].filter(Boolean).join(' ');
  return `${m.cases} ${lettres}`;
}

/**
 * Grille 7 × 7 centrée sur le pion (case blanche) : cases atteintes par le déplacement (vert) ou la portée (rouge),
 * 3 cases au plus ; au-delà, la légende donne le nombre de cases.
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
  const titre = genre === 'deplacement' ? 'Dépl.' : 'Portée';
  return `<span class="diagramme ${genre}"><span class="titre-grille">${titre}</span><span class="grille">${cellules.join('')}</span><span class="legende">${notation(m)}</span></span>`;
}

/** Texte de règles : étiquettes « Passif : », « Actif : » (« Effet : » pour un sort), mots-clés en gras avec leur rappel. */
export function texteRegles(effet: string, categorie = ''): string {
  const motif = new RegExp(`\\b(${MOTS_CLES.map((m) => m.replace(' ', '\\s')).join('|')})\\b`, 'g');
  return effet.split('\n').filter((l) => l.trim()).map((ligne, i) => {
    let html = echapper(ligne.trim()).replace(motif, (mot: string) => {
      const rappel = RAPPELS_MOTS_CLES[mot.replace(/\s/, ' ') as MotCle];
      return `<b class="mot-cle"${rappel ? ` data-info="${echapper(infoMotCle(mot))}"` : ''}>${mot}</b>${rappel ? `<i class="rappel"> (${echapper(rappel)})</i>` : ''}`;
    });
    if (/^(Passif|Actif)\s*:/i.test(ligne.trim())) {
      html = html.replace(/^(Passif|Actif)\s*:\s*/i, (_, t: string) => `<span class="etiq etiq-${t.toLowerCase()}">${t} :</span> `);
    } else if (i === 0 && categorie === 'Sort') html = `<span class="etiq etiq-effet">Effet :</span> ${html}`;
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
  /** Bâtiment : niveau actuel (une fois posé) et coûts d'amélioration. */
  niveau?: number;
  coutAmelioration?: { 2: number; 3: number };
}

export function ficheModele(m: Modele, coutAmelioration = REGLES_PAR_DEFAUT.coutAmelioration): Fiche {
  return {
    nom: m.nom, famille: m.deck, rarete: m.rarete, categorie: m.categorie, coutDollars: m.coutDollars, coutFaveurs: m.coutFaveurs,
    atk: m.categorie === 'Pion' ? m.atk : null, pv: m.categorie === 'Sort' ? null : m.pv,
    deplacement: m.categorie === 'Pion' ? m.deplacement : undefined, portee: m.categorie === 'Pion' ? m.portee : undefined,
    types: m.types, motsCles: m.motsCles, effet: m.effet, largeur: m.largeur,
    ...(m.categorie === 'Bâtiment' ? { coutAmelioration } : {}),
  };
}

/** Fiche d'un pion du plateau : valeurs actuelles, effet de sa carte s'il en a une. */
export function fichePion(p: VuePion, m: Modele | undefined, nomJeton?: string): Fiche {
  const base = m ? ficheModele(m) : null;
  const atkBase = typeof m?.atk === 'number' ? m.atk : p.atk;
  let effet = base?.effet ?? (p.empereur ? 'Si votre vrai Empereur est éliminé, vous perdez la partie.' : '');
  // Mots-clés gagnés en jeu, absents du texte de la carte.
  const gagnes = p.motsCles.filter((k) => !effet.includes(k));
  if (gagnes.length) effet += `${effet ? '\n' : ''}Passif : ${gagnes.join(', ')}.`;
  return {
    nom: p.nom || nomJeton || 'Pion', famille: p.empereur ? 'neutre' : base?.famille ?? 'neutre', rarete: base?.rarete ?? (p.empereur ? 'Empereur' : 'Jeton'),
    categorie: p.empereur ? 'Empereur' : base ? 'Pion' : 'Jeton', coutDollars: base?.coutDollars ?? 0, coutFaveurs: base?.coutFaveurs ?? {},
    atk: p.atk, pv: p.pv, pvMax: p.pvMax, deplacement: p.deplacement, portee: p.portee, types: p.types, motsCles: p.motsCles,
    effet, largeur: p.largeur, ecartAtk: Math.sign(p.atk - atkBase),
  };
}

/** Pastilles du bandeau des coûts : « $ 2 », « KHI 1 »… */
function couts(f: Fiche): string {
  const g: string[] = [];
  if (f.coutDollars) g.push(`<span class="cout dollar" title="${f.coutDollars} $">$ ${f.coutDollars}</span>`);
  for (const [d, n] of Object.entries(f.coutFaveurs)) g.push(`<span class="cout deck-${d}" title="${n} faveur(s) ${NOMS_DECKS[d as Deck]}">${abreviation(d as Deck)} ${n}</span>`);
  if (!g.length && f.categorie !== 'Empereur' && f.categorie !== 'Jeton') g.push('<span class="cout gratuit">Gratuit</span>');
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
  const donnees = Object.entries(o.donnees ?? {}).map(([k, v]) => ` data-${k}="${echapper(String(v))}"`).join('');
  const action = o.action ? ` data-action="${o.action}" role="button" tabindex="0"` : '';
  const style = o.largeur ? ` style="--l:${o.largeur}"` : '';
  const pastilles = [f.rarete, f.categorie].filter((t, i, l) => t && l.indexOf(t) === i)
    .map((t) => `<span class="pastille-carte">${echapper(t)}</span>`).join('');
  const blesse = f.pvMax !== undefined && typeof f.pv === 'number' && f.pv < f.pvMax;
  const pv = f.pv !== null ? `<span class="stat pv${blesse ? ' blesse' : ''}" data-info="Points de vie${f.pvMax !== undefined ? ` (maximum ${f.pvMax})` : ''} : à 0, le pion est éliminé."><span class="icone">♥</span>${echapper(String(f.pv))}</span>` : '';
  const types = f.types.filter((t) => t !== f.categorie);
  let corps = '';
  if (f.deplacement && f.portee) {
    const atk = `<span class="stat atk${f.ecartAtk ? (f.ecartAtk > 0 ? ' plus' : ' moins') : ''}" data-info="Attaque : dégâts infligés par chaque attaque."><span class="icone">⚔</span>${echapper(String(f.atk))}</span>`;
    corps = `<span class="ligne-stats">${atk}${pv}<span class="types">${echapper(types.join(' · ') || f.categorie)}${f.largeur > 1 ? ` · ${f.largeur} cases` : ''}</span></span>
      <span class="mouvements">${diagramme(f.deplacement, 'deplacement')}${diagramme(f.portee, 'portee')}</span>`;
  } else if (f.coutAmelioration) {
    const c = f.coutAmelioration;
    const niv = (n: 2 | 3) => `<span class="niv${f.niveau && f.niveau >= n ? ' atteint' : ''}">Nv ${n} → ${c[n]} $</span>`;
    corps = `<span class="ligne-stats"><span class="niveaux">${niv(2)}${niv(3)}</span>${pv}</span>`;
  }
  return `<div class="${classes.join(' ')}"${action}${donnees}${style}${o.titre ? ` title="${echapper(o.titre)}"` : ''}>
    <span class="bandeau"><span class="nom${f.nom.length > 22 ? ' tres-long' : f.nom.length > 15 ? ' long' : ''}">${echapper(f.nom)}</span><span class="pastilles">${pastilles}</span></span>
    <span class="corps"><span class="filigrane">${EMBLEMES[f.famille]}</span>${corps}<span class="texte">${texteRegles(f.effet, f.categorie)}</span></span>
    <span class="bandeau-couts">${couts(f)}</span>
  </div>`;
}

/**
 * Réduit le texte des cartes qui débordent jusqu'à ce qu'il tienne (au plus petit, 45 % de la taille normale).
 * À appeler une fois les cartes dans la page.
 */
export function ajusterTextes(racine: ParentNode): void {
  for (const t of racine.querySelectorAll<HTMLElement>('.carte-jeu .texte')) {
    let taille = 1;
    while (t.scrollHeight > t.clientHeight + 1 && taille > 0.45) {
      taille -= 0.06;
      t.style.setProperty('--ajuste', taille.toFixed(2));
    }
  }
}

/** Dos de carte : celui d'un deck (pile, pioche adverse) ou un dos neutre (main adverse). */
export function dosHtml(famille: Famille | null, o: { largeur?: string; classes?: string[] } = {}): string {
  const style = o.largeur ? ` style="--l:${o.largeur}"` : '';
  return `<div class="dos-carte ${famille ? `deck-${famille}` : 'neutre'} ${(o.classes ?? []).join(' ')}"${style}><span class="embleme">${famille ? EMBLEMES[famille] : '✦'}</span><span class="marque-dos">ERASER</span></div>`;
}
