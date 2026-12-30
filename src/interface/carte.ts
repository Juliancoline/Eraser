// Dessin des cartes selon la direction artistique « encre et parchemin » (docs/direction-artistique, maquettes 07 à
// 09) : cadre à la couleur de la divinité (partagé pour les hybrides), cartouche du nom, type et gemme de rareté,
// colonne des coûts (sceaux puis pièce), illustration provisoire en aplat, grilles de déplacement et de portée,
// bande des niveaux d'un bâtiment, texte avec pastilles Passif et Actif, médaillons d'attaque et de points de vie,
// texte d'ambiance en italique au bas de la carte (demande de Julian du 12/12/2026).
// Tout vient des données des cartes : aucun texte ni statistique de carte n'est écrit ici.

import { JETONS, MODELES, NOMS_DECKS } from '../moteur/cartes.ts';
import { effetSpecial, LEXIQUE_MOTS_CLES } from '../moteur/lexique.ts';
import { REGLES_PAR_DEFAUT } from '../moteur/regles.ts';
import { DECKS } from '../moteur/types.ts';
import type { Deck, Modele, MotCle, Mouvement } from '../moteur/types.ts';
import type { VuePion } from '../moteur/vue.ts';
import { grille, installerDessins, MOTS_CLES, PARCHEMIN_CLAIR, ROUGE, VERT } from './dessin.ts';
import { dessinGabarit, dosGabarit, FOIL_PAR_DEFAUT, installerGabarit, motif, pastilleCarte, surcoucheGabarit } from './gabarit-carte.ts';
import type { Famille } from './dessin.ts';
import { illustrationDe, vignetteDe } from './illustrations.ts';

export type { Famille } from './dessin.ts';

export const echapper = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** Rappel de règle des mots-clés (data/lexique.json, modifiable dans l'atelier), affiché en infobulle. */
export const RAPPELS_MOTS_CLES = Object.fromEntries(LEXIQUE_MOTS_CLES.map((m) => [m.nom, m.rappel])) as Record<MotCle, string>;

/** Texte de l'infobulle d'un mot-clé : « Vol : traverse les autres pions… ». */
export function infoMotCle(mot: string): string {
  const k = mot.replace(/\s/, ' ') as MotCle;
  const r = RAPPELS_MOTS_CLES[k];
  return r ? `${k} : ${r.charAt(0).toUpperCase()}${r.slice(1)}.` : k;
}

export function notation(m: Mouvement): string {
  if (m.saut) return 'L';
  if (m.cases === 0) return '0';
  const a = (dx: number, dy: number) => m.directions.some(([x, y]) => x === dx && y === dy);
  const lettres = [a(1, 0) ? 'H' : '', a(0, 1) ? 'V' : '', a(1, 1) ? 'D' : ''].filter(Boolean).join(' ');
  return `${m.min && m.min > 1 ? `${m.min}-${m.cases}` : m.cases} ${lettres}`;
}

// ---------------------------------------------------------------- texte de règles

const estMotCle = (t: string) => (MOTS_CLES as string[]).includes(t.replace(/\s+/g, ' ').trim());

/**
 * Termes du texte des cartes qui portent une infobulle (demande de Julian du 14/12/2026, « le même principe que pour
 * les mots-clés ») : les mots-clés, les jetons (« jeton Araignée » : ATK, PV, mots-clés, grilles de déplacement et de
 * portée) et les effets spéciaux du plateau de data/lexique.json (case infectée, case détruite, pièges, déplacement
 * forcé, fatigue), avec leur rappel. L'initiale de chaque terme accepte la majuscule (début de phrase).
 */
const initiale = (mot: string) => `[${mot[0]!.toLowerCase()}${mot[0]!.toUpperCase()}]${mot.slice(1)}`;
const TERMES_LEXIQUE: readonly [string, string][] = [
  ['piege-bombe', `${initiale('pièges?')} [Bb]ombe`],
  ['piege-baril', `${initiale('pièges?')} [Bb]aril`],
  ['piege', initiale('pièges?')],
  ['case-infectee', `${initiale('infect')}[a-zéè]*`],
  ['case-detruite', `${initiale('cases?')} (?:est |sont )?détruites?|la détruire`],
  ['deplacement-force', `${initiale('repouss')}[a-zéè]*|${initiale('attir')}[a-zéè]*|${initiale('échang')}[a-zéè]* (?:la position|de place)`],
  ['fatigue', initiale('fatigue')],
  // Cases fleuries et ciel cendré (15/12/2026) : « Fleurie une case », « cases fleuries », « Ciel Cendré », « Cendre trois cases ».
  ['case-fleurie', `${initiale('fleuri')}[a-zéè]*`],
  ['ciel-cendre', `${initiale('ciel')} [Cc]endré|${initiale('cendr')}[a-zéè]*`],
];
const echapperMotif = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Noms des jetons, les plus longs d'abord (« Être du néant » avant un nom plus court qu'il contiendrait). */
const NOMS_JETONS = [...JETONS.values()].map((j) => j.nom).sort((a, b) => b.length - a.length);
/**
 * Faveurs en sphères de couleur (demande de Julian du 15/12/2026 : « Khim Tay, Renanda, Héra ou Filitus ne doivent
 * plus apparaître sur les cartes ») : « 2 faveurs Héra » s'écrit « 2 » suivi d'une sphère rouge, « faveurs Filitus,
 * Héra ou Khim Tay » trois sphères, « faveurs au choix » une sphère aux quatre couleurs, « faveurs de chaque
 * divinité » les quatre sphères, et le nom seul d'une divinité (« cartes épiques Filitus ») sa sphère. Les données
 * gardent les mots ; l'infobulle de la sphère les redonne, avec la couleur.
 */
const DECK_DU_NOM = new Map<string, Deck>([...DECKS.map((d) => [NOMS_DECKS[d], d] as [string, Deck]), ['Hera', 'hera']]);
const NOMS_DIVINITES = [...DECK_DU_NOM.keys()].map(echapperMotif).join('|');
const COULEURS_SPHERES: Record<Deck, string> = { khim_tay: 'violette', hera: 'rouge', filitus: 'verte', renanda: 'bleue' };
const MOTIF_NOM_DIVINITE = new RegExp(`(?<![\\wÀ-ÿ])(?:${NOMS_DIVINITES})(?![\\wÀ-ÿ])`, 'g');
const sphereHtml = (d: Deck | 'choix') => `<span class="sphere sphere-${d}" aria-hidden="true"></span>`;

/** Sphères d'un groupe de termes « faveurs … », avec l'infobulle et le texte d'origine (lu par les lecteurs d'écran). */
function spheres(genre: string, texte: string): string {
  const groupe = (corps: string, info: string) => `<span class="spheres" role="img" aria-label="${echapper(texte)}" data-texte="${echapper(texte)}" data-info="${echapper(info)}">${corps}</span>`;
  if (genre === 'faveur_choix') return groupe(sphereHtml('choix'), `Faveur${/s au/.test(texte) ? 's' : ''} au choix (sphère aux quatre couleurs) : toutes de la même divinité, choisie quand vous les gagnez.`);
  if (genre === 'faveur_toutes') return groupe(DECKS.map(sphereHtml).join(''), `Faveurs de chaque divinité : ${DECKS.map((d) => `${NOMS_DECKS[d]} (${COULEURS_SPHERES[d]})`).join(', ').replace(/, ([^,]*)$/, ' et $1')}.`);
  // « faveurs Filitus, Héra ou Khim Tay » ou « Filitus » seul : une sphère par divinité, les mots de liaison gardés.
  const reste = genre === 'divinite' ? texte : texte.replace(/^[Ff]aveurs?\s+/, '');
  const corps = echapper(reste).replace(new RegExp(NOMS_DIVINITES, 'g'), (n) => sphereHtml(DECK_DU_NOM.get(n)!));
  const decks = [...reste.matchAll(MOTIF_NOM_DIVINITE)].map((m) => DECK_DU_NOM.get(m[0])!);
  const info = genre === 'divinite'
    ? `Cartes ${NOMS_DECKS[decks[0]!]} (sphère ${COULEURS_SPHERES[decks[0]!]}) : celles qui se paient en faveurs ${NOMS_DECKS[decks[0]!]}.`
    : `${texte.charAt(0).toUpperCase()}${texte.slice(1).replace(MOTIF_NOM_DIVINITE, (n) => `${n} (${COULEURS_SPHERES[DECK_DU_NOM.get(n)!]})`)} : ${decks.length > 1 ? 'les monnaies' : 'la monnaie'} des cartes au sceau de cette couleur.`;
  return groupe(corps, info);
}

const MOTIF_TERMES = new RegExp(`(?<![\\wÀ-ÿ])(?:${[
  `(?<faveur_choix>${initiale('faveurs?')} au choix)`,
  `(?<faveur_toutes>${initiale('faveurs?')} de chaque divinité)`,
  `(?<faveur>${initiale('faveurs?')} (?:${NOMS_DIVINITES})(?:(?:, | ou | et )(?:${NOMS_DIVINITES}))*)`,
  `(?<divinite>${NOMS_DIVINITES})`,
  `(?<jeton>${initiale('jetons?')} (?:${NOMS_JETONS.map(echapperMotif).join('|')}))`,
  `(?<motcle>${MOTS_CLES.map((m) => m.replace(' ', '\\s')).join('|')})`,
  ...TERMES_LEXIQUE.map(([id, motif]) => `(?<${id.replace(/-/g, '_')}>${motif})`),
].join('|')})(?![\\wÀ-ÿ])`, 'g');

/** Infobulle d'un effet spécial du plateau : « Case infectée : un pion non Corrompu… » (data/lexique.json). */
export function infoEffetSpecial(id: string): string | null {
  const x = effetSpecial(id);
  return x ? `${x.nom} : ${x.rappel.charAt(0).toUpperCase()}${x.rappel.slice(1).replace(/\.$/, '')}.` : null;
}

/** Ligne de statistiques d'un jeton : « Jeton · 1 ATK · 1 PV · Vol, Bouclier ». */
function statsJeton(id: string): string {
  const j = JETONS.get(id)!;
  return [`${j.atk} ATK`, `${j.pv} PV`, ...(j.motsCles.length ? [j.motsCles.join(', ')] : [])].join(' · ');
}

/** Infobulle d'un jeton, en texte (repli) : « Araignée : jeton, 1 ATK · 1 PV ; déplacement 4 H V, portée 1 H V. » */
export function infoJeton(id: string): string {
  const j = JETONS.get(id)!;
  const mouvement = (m: Mouvement, rien: string) => (m.cases === 0 && !m.saut ? rien : notation(m));
  return `${j.nom} : jeton, ${statsJeton(id)} ; déplacement ${mouvement(j.deplacement, 'aucun')}, portée ${mouvement(j.portee, 'aucune')}.`;
}

/** Infobulle d'un jeton, dessinée : son nom, ses statistiques, et ses grilles de déplacement et de portée. */
export function apercuJeton(id: string): string {
  const j = JETONS.get(id)!;
  const dep = motif(j.deplacement), por = motif(j.portee);
  const titre = (x: number, libelle: string, m: Mouvement, valeur: string, couleur: string) =>
    `<text x="${x}" y="11" text-anchor="middle" style="font-family:var(--police-titre);font-size:10px;letter-spacing:.6px;fill:currentColor">${libelle} <tspan style="font-family:var(--police-texte);font-weight:700;font-size:11.5px;fill:${couleur}">${m.cases === 0 && !m.saut ? '0' : valeur}</tspan></text>`;
  const grilles = `<svg class="grilles-jeton" viewBox="0 0 172 96" aria-hidden="true">${titre(43, 'Déplacement', j.deplacement, dep.nombre, 'var(--filitus-clair)')}${titre(129, 'Portée', j.portee, por.nombre, 'var(--hera-clair)')}`
    + `<g transform="translate(8 22)">${grille(0, 0, 10, dep.marquee, VERT, dep.fleches)}</g><g transform="translate(94 22)">${grille(0, 0, 10, por.marquee, ROUGE, por.fleches)}</g></svg>`;
  const effet = j.effet ? `<span class="effet-jeton">${echapper(j.effet)}</span>` : '';
  return `<b>${echapper(j.nom)}</b> jeton<span class="stats-jeton">${echapper(statsJeton(id))}</span>${effet}${grilles}`;
}

const ID_JETON = new Map([...JETONS.values()].map((j) => [j.nom, j.id]));

/** Texte d'une ligne de carte, échappé, ses termes balisés avec leur infobulle. */
export function texteEnrichi(texte: string): string {
  let html = '', i = 0;
  for (const m of texte.matchAll(MOTIF_TERMES)) {
    html += echapper(texte.slice(i, m.index));
    i = m.index! + m[0].length;
    const g = Object.entries(m.groups ?? {}).find(([, v]) => v !== undefined)!;
    const mot = echapper(m[0]);
    if (g[0] === 'faveur' || g[0] === 'faveur_choix' || g[0] === 'faveur_toutes' || g[0] === 'divinite') { html += spheres(g[0], m[0]); continue; }
    if (g[0] === 'motcle') { html += `<b class="mot-cle" data-info="${echapper(infoMotCle(m[0]))}">${mot}</b>`; continue; }
    if (g[0] === 'jeton') {
      const id = ID_JETON.get(NOMS_JETONS.find((n) => m[0].endsWith(n))!)!;
      html += `<span class="terme terme-jeton" data-info="${echapper(infoJeton(id))}" data-info-html="${echapper(apercuJeton(id))}">${mot}</span>`;
      continue;
    }
    const info = infoEffetSpecial(g[0].replace(/_/g, '-'));
    html += info ? `<span class="terme" data-info="${echapper(info)}">${mot}</span>` : mot;
  }
  return html + echapper(texte.slice(i));
}

/** État d'un actif sur une carte lue en grand : disponible (cliquable), déjà utilisé, ou refusé avec sa raison. */
export interface EtatActif {
  etat: 'disponible' | 'utilise' | 'refuse';
  /** Raison du refus, ou coût à payer : affichée sous la ligne. */
  mention?: string;
  action?: string;
  donnees?: Record<string, string | number>;
}

const attributs = (d: Record<string, string | number> | undefined) => Object.entries(d ?? {}).map(([k, v]) => ` data-${k}="${echapper(String(v))}"`).join('');

/**
 * Texte de règles : une pastille en tête des lignes « Passif : » et « Actif : » à la place du libellé, les mots-clés
 * en gras avec leur rappel en infobulle. Une ligne « Passif : » qui ne contient que des mots-clés s'écrit sans
 * pastille (« Riposte. Explosif. »), comme sur les maquettes.
 */
export function texteRegles(effet: string, _categorie = '', actifs: readonly EtatActif[] = []): string {
  let rangActif = 0;
  return effet.split('\n').map((l) => l.trim()).filter(Boolean).map((ligne) => {
    const etiquette = /^(Passif|Actif)\s*:\s*(.*)$/i.exec(ligne);
    const genre = etiquette ? etiquette[1]!.toLowerCase() as 'passif' | 'actif' : null;
    const corps = etiquette ? etiquette[2]! : ligne;
    const mots = corps.replace(/\.$/, '').split(/\s*[,.]\s*/).filter(Boolean);
    const gras = (mot: string, suffixe = '') => `<b class="mot-cle" data-info="${echapper(infoMotCle(mot))}">${mot}${suffixe}</b>`;
    if (genre === 'passif' && mots.length && mots.every(estMotCle)) return `<p class="ligne mots-cles">${mots.map((m) => gras(echapper(m), '.')).join(' ')}</p>`;
    const propre = corps.charAt(0).toUpperCase() + corps.slice(1);
    const html = texteEnrichi(propre);
    if (genre === 'passif') return `<p class="ligne passif">${pastilleCarte('passif')}${html}</p>`;
    if (genre === 'actif') {
      const e = actifs[rangActif++];
      if (!e) return `<p class="ligne actif">${pastilleCarte('actif')}${html}</p>`;
      const cliquable = e.etat === 'disponible' && e.action;
      const mention = e.etat === 'utilise' ? e.mention ?? 'déjà utilisé ce tour' : e.mention;
      return `<p class="ligne actif etat-${e.etat}"${cliquable ? ` data-action="${e.action}" role="button" tabindex="0"${attributs(e.donnees)}` : ''}>${pastilleCarte('actif', e.etat === 'disponible' ? 'disponible' : 'utilise')}${html}`
        + `${cliquable ? '<span class="bulle-activer">Activer</span>' : ''}${mention ? `<span class="mention">${echapper(mention)}</span>` : ''}</p>`;
    }
    return `<p class="ligne">${html}</p>`;
  }).join('');
}

// ---------------------------------------------------------------- fiches

/** Ce qu'il faut pour dessiner une carte : un modèle, ou un pion du plateau avec ses valeurs actuelles. */
export interface Fiche {
  /** Id de la carte, de l'Empereur ou du jeton (son illustration, illustrations.ts) ; absent pour un pion caché. */
  id?: string;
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
  /** Texte d'ambiance, en italique au bas de la carte (vide ou absent : rien). */
  ambiance?: string;
  largeur: number;
  /** Écart avec la carte d'origine (pion du plateau) : +1 ou −1. */
  ecartAtk?: number;
  /** -1 : PV entamés ; 1 : au-dessus des PV de la carte. */
  ecartPv?: number;
  /**
   * Coût réel d'une carte de la main quand un effet le change (Sangsue Géante, Erik De Fontaine, Inflation, auras de
   * réduction…) : la valeur réelle est dans le sceau, l'ancienne barrée à côté (demande de Julian du 16/12/2026).
   */
  coutReel?: { dollars: number; faveurs: Partial<Record<Deck, number>> };
  /** Bâtiment : niveau actuel (une fois posé) et coûts d'amélioration. */
  niveau?: number;
  coutAmelioration?: { 2: number; 3: number };
}

export function ficheModele(m: Modele, coutAmelioration = REGLES_PAR_DEFAUT.coutAmelioration): Fiche {
  // Un Empereur se dessine comme un pion ; un Empereur sans divinité a le cadre d'or des Empereurs.
  const pion = m.categorie === 'Pion' || m.empereur;
  return {
    id: m.id, nom: m.nom, famille: m.empereur && m.deck === 'universelles' ? 'neutre' : m.deck, rarete: m.rarete, categorie: m.categorie, coutDollars: m.coutDollars, coutFaveurs: m.coutFaveurs,
    atk: pion ? m.atk : null, pv: m.categorie === 'Sort' ? null : m.pv,
    deplacement: pion ? m.deplacement : undefined, portee: pion ? m.portee : undefined,
    types: m.types, motsCles: m.motsCles, effet: m.effet, ambiance: m.ambiance, largeur: m.largeur,
    ...(m.categorie === 'Bâtiment' ? { coutAmelioration } : {}),
  };
}

/**
 * ATK et PV de la carte (ou du jeton) d'un pion, auxquels comparer ses valeurs du moment. Une carte à statistiques X,
 * ou un pion sans modèle connu, se compare à ses valeurs du moment (ATK) et à ses PV max.
 */
export function statsBase(p: Pick<VuePion, 'modele' | 'atk' | 'pvMax'>): { atk: number; pv: number } {
  const m: { atk: unknown; pv: unknown } | undefined = MODELES.get(p.modele) ?? JETONS.get(p.modele);
  return { atk: typeof m?.atk === 'number' ? m.atk : p.atk, pv: typeof m?.pv === 'number' ? m.pv : p.pvMax };
}

/** Fiche d'un pion du plateau : valeurs actuelles, effet de sa carte s'il en a une. `familleJeton`, `ambianceJeton` : deck et texte d'ambiance d'un jeton. */
export function fichePion(p: VuePion, m: Modele | undefined, nomJeton?: string, familleJeton?: Famille, ambianceJeton?: string, effetJeton?: string): Fiche {
  // Pion caché par le Ciel cendré (15/12/2026) : l'adversaire n'en sait rien de plus que sa place.
  if (p.cache) {
    return {
      nom: 'Pion caché', famille: 'neutre', rarete: 'Jeton', categorie: 'Pion', coutDollars: 0, coutFaveurs: {}, atk: '?', pv: '?', types: [], motsCles: [],
      effet: 'Ciel cendré : un nuage noir couvre cette case. Vous ne voyez ni la carte de ce pion, ni ses caractéristiques. Vos pions peuvent l\'attaquer, mais vos sorts et vos actifs ne peuvent pas le cibler.', largeur: p.largeur,
    };
  }
  const base = m ? ficheModele(m) : null;
  const stats = statsBase(p);
  const rappelEmpereur = 'Si votre vrai Empereur est éliminé, vous perdez la partie.';
  let effet = p.empereur && (!base || /^Aucun effet/.test(base.effet)) ? rappelEmpereur : base?.effet ?? effetJeton ?? '';
  // Mots-clés gagnés en jeu, absents du texte de la carte.
  const gagnes = p.motsCles.filter((k) => !effet.includes(k));
  if (gagnes.length) effet += `${effet ? '\n' : ''}Passif : ${gagnes.join(', ')}.`;
  return {
    id: p.modele, nom: p.nom || nomJeton || 'Pion', famille: p.empereur ? 'neutre' : base?.famille ?? familleJeton ?? 'universelles', rarete: base?.rarete ?? (p.empereur ? 'Empereur' : 'Jeton'),
    categorie: p.empereur ? 'Empereur' : base ? 'Pion' : 'Jeton', coutDollars: base?.coutDollars ?? 0, coutFaveurs: base?.coutFaveurs ?? {},
    atk: p.atk, pv: p.pv, pvMax: p.pvMax, deplacement: p.deplacement, portee: p.portee, types: p.types, motsCles: p.motsCles,
    effet, ambiance: base?.ambiance ?? ambianceJeton, largeur: p.largeur, ecartAtk: Math.sign(p.atk - stats.atk), ecartPv: p.pv < p.pvMax ? -1 : Math.sign(p.pv - stats.pv),
  };
}

/** Familles du cadre d'une carte : les decks dont elle coûte des faveurs (hybride), sinon son deck. */
export function famillesCadre(f: Pick<Fiche, 'famille' | 'coutFaveurs'>): Famille[] {
  if (f.famille === 'neutre' || f.famille === 'universelles') return [f.famille];
  const payes = DECKS.filter((d) => f.coutFaveurs[d] !== undefined);
  if (payes.length > 1 && payes.includes(f.famille)) return [f.famille, ...payes.filter((d) => d !== f.famille)].sort((a, b) => DECKS.indexOf(a as Deck) - DECKS.indexOf(b as Deck));
  return [f.famille];
}

// ---------------------------------------------------------------- dessin

const classeSimple = (r: string) => r.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export interface OptionsCarte {
  /** data-action de la carte, et attributs data-* supplémentaires. */
  action?: string;
  donnees?: Record<string, string | number>;
  classes?: string[];
  /** Largeur de la carte (CSS), par exemple « 9rem ». */
  largeur?: string;
  titre?: string;
  /** Une « grande » carte parmi d'autres (main de départ, choix) : la vignette de son illustration suffit. */
  vignette?: boolean;
  /** États des lignes « Actif : », dans l'ordre du texte (carte du pion ou du bâtiment sélectionné). */
  actifs?: readonly EtatActif[];
  /** Amélioration d'un bâtiment posé : le niveau suivant de la bande devient cliquable, ou affiche pourquoi il ne l'est pas. */
  amelioration?: { etat: 'disponible' | 'refuse'; mention?: string; action?: string; donnees?: Record<string, string | number> };
  /** Version de la carte (collection, Boutique) : foil, full art ou les deux ; normale par défaut. */
  version?: VersionCarte;
  /** Variante des reflets d'une carte foil (gabarit-carte.ts, VARIANTES_FOIL). */
  foil?: string;
}

/** Version d'une carte de la collection : foil (reflets irisés), full art (l'image couvre la carte), ou les deux. */
export type VersionCarte = 'normale' | 'foil' | 'full_art' | 'full_art_foil';

/** Le dessin d'une carte (gabarit de la charte de décembre 2026, gabarit-carte.ts). */
function dessinCarte(f: Fiche, o: OptionsCarte, fullArt: boolean): string {
  return dessinGabarit({ ...f, familles: famillesCadre(f), ambiance: !!(f.ambiance ?? '').trim(), illustration: fullArt || (o.classes?.includes('grande') && !o.vignette) ? illustrationDe(f.id) : vignetteDe(f.id) }, fullArt, o.amelioration);
}

/** Tailles déjà ajustées (en unités de la maquette), par nom et par texte : évite de remesurer à chaque rendu. */
const taillesNoms = new Map<string, number>();
const taillesTextes = new Map<string, number>();
const taillesAmbiances = new Map<string, number>();
const cleTexte = (f: Fiche, html: string) => `${classeSimple(f.categorie)}|${html.replace(/<svg.*?<\/svg>/g, '').replace(/<[^>]+>/g, '')}`;

/** Une carte complète, dessinée dans un repère de 320 × 448 : elle garde ses proportions à n'importe quelle taille. */
/**
 * Reflets des cartes : la position du pointeur sur la carte survolée, en variables CSS (--px, --py de 0 à 1 ; --mx,
 * --my en %), que le reflet, la lueur et les versions foil suivent. Un seul écouteur pour toute la page.
 */
let refletsInstalles = false;
function installerReflets(): void {
  if (refletsInstalles || typeof document === 'undefined') return;
  refletsInstalles = true;
  document.addEventListener('pointermove', (e) => {
    const carte = (e.target as Element | null)?.closest?.('.carte-jeu') as HTMLElement | null;
    if (!carte) return;
    const r = carte.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    carte.style.setProperty('--px', px.toFixed(3));
    carte.style.setProperty('--py', py.toFixed(3));
    carte.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
    carte.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
  }, { passive: true });
}

export function carteHtml(f: Fiche, o: OptionsCarte = {}): string {
  installerDessins();
  installerGabarit();
  installerReflets();
  const categorie = f.categorie === 'Sort' ? 'sort' : f.categorie === 'Bâtiment' ? 'batiment' : 'pion';
  const ambiance = (f.ambiance ?? '').trim();
  const version = o.version ?? 'normale', fullArt = version === 'full_art' || version === 'full_art_foil';
  const foil = version === 'foil' || version === 'full_art_foil' ? o.foil ?? FOIL_PAR_DEFAUT : null;
  const classes = ['carte-jeu', `deck-${f.famille}`, `rarete-${classeSimple(f.rarete)}`, `categorie-${classeSimple(f.categorie)}`, `gabarit-${categorie}`,
    ...(ambiance ? ['avec-ambiance'] : []), ...(fullArt ? ['full-art'] : []), ...(foil ? [`holo-${foil}`] : []), ...(o.classes ?? [])];
  const action = o.action ? ` data-action="${o.action}" role="button" tabindex="0"` : '';
  const style = o.largeur ? ` style="--l:${o.largeur}"` : '';
  const types = f.types.filter((t) => t !== f.categorie);
  const type = [f.categorie, types.join(', '), f.largeur > 1 ? `${f.largeur} cases` : ''].filter(Boolean).join(' · ');
  const texte = texteRegles(f.effet, f.categorie, o.actifs);
  // La zone du texte est plus courte quand la carte a un texte d'ambiance : la taille retenue en dépend.
  const cle = cleTexte(f, texte) + (ambiance ? '|ambiance' : '');
  const tNom = taillesNoms.get(f.nom), tTexte = taillesTextes.get(cle), tAmbiance = taillesAmbiances.get(`${categorie}|${ambiance}`);
  const donnees = { ...f, familles: famillesCadre(f), ambiance: !!ambiance };
  return `<div class="${classes.join(' ')}"${action}${attributs(o.donnees)}${style}${o.titre ? ` title="${echapper(o.titre)}"` : ''}>
    ${dessinCarte(f, o, fullArt)}${surcoucheGabarit(donnees, fullArt, foil)}
    <span class="nom"${tNom ? ` style="--taille:${tNom}" data-ajuste="1"` : ''}><span>${echapper(f.nom)}</span></span>
    <span class="type">${echapper(type)}</span>
    <span class="texte"${tTexte ? ` style="--taille:${tTexte}" data-ajuste="1"` : ''} data-cle="${echapper(cle)}"><span class="lignes">${texte}</span></span>${ambiance ? `
    <span class="ambiance"${tAmbiance ? ` style="--taille:${tAmbiance}" data-ajuste="1"` : ''} data-cle="${echapper(`${categorie}|${ambiance}`)}"><span>${echapper(ambiance).replace(/\n/g, '<br>')}</span></span>` : ''}
  </div>`;
}

/** Taille minimale du nom et du texte d'après la charte ; en dessous, la carte est signalée (attribut data-serre). */
/**
 * Filtre de coût des listes de cartes (éditeur de decks, atelier) : un bouton par coût de 0 à 6, puis « 7+ ». Le coût
 * d'une carte y est ses PO et ses faveurs additionnées, un coût « X » comptant pour 0.
 */
export const COUT_FILTRE_MAX = 7;

export const TAILLE_MIN_NOM = 12;
export const TAILLE_MIN_TEXTE = 11.5;
/** Texte d'ambiance : taille de départ, et taille sous laquelle il est signalé comme trop long. */
export const TAILLE_AMBIANCE = 12;
/** Tailles de départ du nom et du texte (charte de décembre 2026, hiérarchie de da.json). */
export const TAILLE_NOM = 31;
export const TAILLE_TEXTE = 16;
export const TAILLE_TEXTE_SORT = 19.5;
export const TAILLE_MIN_AMBIANCE = 10;

/** Un texte à faire tenir dans son cadre : de `depart` à `min` par pas de 0,5 ; `trop` et `tient` bornent la recherche. */
interface Ajustement { el: HTMLElement; depart: number; min: number; serre: number; deborde: () => boolean; retenir: (taille: number) => void; trop: number; tient: number }

/**
 * Réduit le nom et le texte des cartes qui débordent jusqu'à ce qu'ils tiennent : le nom de 31 à 12, le texte de 16
 * (19,5 pour un sort) à 11,5, puis plus bas si la carte ne tient toujours pas (elle porte alors
 * data-serre). À appeler une fois les cartes dans la page.
 * Par moitiés, et tous les textes ensemble (30/12/2026) : on écrit toutes les tailles à essayer, puis on mesure tout.
 * Essayée texte par texte et pas à pas, chaque taille refaisait la mise en page, et une main nouvelle figeait l'image.
 */
export function ajusterTextes(racine: ParentNode): void {
  const pretes = typeof document === 'undefined' || !document.fonts || document.fonts.status === 'loaded';
  const file: Ajustement[] = [];
  const ajouter = (el: HTMLElement, depart: number, min: number, serre: number, deborde: () => boolean, retenir: (taille: number) => void): void => {
    file.push({ el, depart, min, serre, deborde, retenir, trop: -1, tient: Math.ceil((depart - min) * 2) });
  };
  for (const nom of racine.querySelectorAll<HTMLElement>('.carte-jeu .nom:not([data-ajuste])')) {
    const interieur = nom.firstElementChild as HTMLElement | null;
    if (!interieur || !nom.clientWidth) continue;
    ajouter(nom, TAILLE_NOM, 8, TAILLE_MIN_NOM, () => interieur.offsetWidth > nom.clientWidth, (t) => taillesNoms.set(interieur.textContent ?? '', t));
  }
  // Le texte part d'une taille confortable et ne se réduit que s'il ne tient pas dans son cadre.
  for (const t of racine.querySelectorAll<HTMLElement>('.carte-jeu .texte:not([data-ajuste])')) {
    const interieur = t.firstElementChild as HTMLElement | null;
    if (!interieur || !t.clientHeight) continue;
    ajouter(t, t.closest('.gabarit-sort') ? TAILLE_TEXTE_SORT : TAILLE_TEXTE, 7, TAILLE_MIN_TEXTE, () => interieur.offsetHeight > t.clientHeight + 0.5, (x) => { if (t.dataset.cle) taillesTextes.set(t.dataset.cle, x); });
  }
  for (const a of racine.querySelectorAll<HTMLElement>('.carte-jeu .ambiance:not([data-ajuste])')) {
    const interieur = a.firstElementChild as HTMLElement | null;
    if (!interieur || !a.clientHeight) continue;
    ajouter(a, TAILLE_AMBIANCE, 7, TAILLE_MIN_AMBIANCE, () => interieur.offsetHeight > a.clientHeight + 0.5, (x) => { if (a.dataset.cle) taillesAmbiances.set(a.dataset.cle, x); });
  }
  const taille = (a: Ajustement, k: number): number => Math.max(a.min, a.depart - k * 0.5);
  /** Le pas à essayer : d'abord la taille de départ (le plus souvent la bonne), puis le milieu de ce qui reste. */
  const essai = (a: Ajustement): number => (a.trop < 0 ? 0 : (a.trop + a.tient) >> 1);
  for (let reste = file; reste.length; reste = reste.filter((a) => a.tient - a.trop > 1)) {
    for (const a of reste) a.el.style.setProperty('--taille', String(taille(a, essai(a))));
    const debordent = reste.map((a) => a.deborde());
    reste.forEach((a, i) => { if (debordent[i]) a.trop = essai(a); else a.tient = essai(a); });
  }
  for (const a of file) {
    const t = taille(a, a.tient);
    a.el.style.setProperty('--taille', String(t));
    a.el.dataset.ajuste = '1';
    if (t < a.serre) a.el.dataset.serre = '1';
    if (pretes) a.retenir(t);
  }
}

/** Dos de carte : celui d'un deck (pioche, main adverse) ou, sans deck connu, celui des universelles. */
export function dosHtml(famille: Famille | null, o: { largeur?: string; classes?: string[] } = {}): string {
  installerDessins();
  installerGabarit();
  const style = o.largeur ? ` style="--l:${o.largeur}"` : '';
  const f = famille ?? 'universelles';
  // Le dos « neutre » est celui du jeu, sans couleur de divinité (deck et main de l'adversaire, étape 7).
  const nom = f === 'neutre' ? 'Game card' : f === 'universelles' ? 'Universelles' : NOMS_DECKS[f];
  return `<div class="dos-carte deck-${f} ${(o.classes ?? []).join(' ')}"${style}>${dosGabarit(f, nom)}</div>`;
}

export { PARCHEMIN_CLAIR };
