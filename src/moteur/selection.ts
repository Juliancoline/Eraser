// Sélecteurs des effets (docs/briques.md, « Sélecteur ») : quels pions, bâtiments ou cases une brique désigne,
// vus depuis l'objet qui produit l'effet (son origine).

import { JETONS, MODELES } from './cartes.ts';
import { casesDu, dansPlateau, dansZoneDeploiement, estDetruite, hauteur, memeCase, pionEn, toutesLesCases, type AvecOptions } from './geometrie.ts';
import { HUIT_DIRECTIONS, ORTHOGONALES } from './notation.ts';
import type { Batiment, Carte, Case, Contexte, Etat, IdJoueur, Pion, Ref } from './types.ts';

/** D'où part un effet : son joueur, l'objet source (pion ou bâtiment, absent pour un sort) et le contexte. */
export interface Origine {
  joueur: IdJoueur;
  source: string | null;
  modele: string;
  contexte: Contexte;
}

export interface Selecteur {
  qui?: string;
  objet?: string;
  camp?: string;
  zone?: string;
  distance?: number;
  /** Zone « premieres_rangees » : les N premières rangées du joueur, vues de son camp (Terres des nuits Éternelles : 5). */
  rangees?: number;
  nombre?: number;
  filtre?: Record<string, unknown>;
  adjacente_a?: Selecteur;
  /** Comme adjacente_a, mais sur les 8 cases qui entourent ce que désigne l'autre sélecteur (Mélène : autour de vos Arbres). */
  autour_de?: Selecteur;
}

export const refPion = (p: Pion): Ref => ({ pion: p.uid });
export const memeRef = (a: Ref, b: Ref) => ('pion' in a && 'pion' in b && a.pion === b.pion)
  || ('batiment' in a && 'batiment' in b && a.batiment === b.batiment)
  || ('case' in a && 'case' in b && memeCase(a.case, b.case));

export const pionDe = (e: Etat, r: Ref): Pion | undefined => ('pion' in r ? e.pions.find((p) => p.uid === r.pion) : undefined);
export const batimentDe = (e: Etat, r: Ref): Batiment | undefined => ('batiment' in r ? e.batiments.find((b) => b.uid === r.batiment) : undefined);

/** Un sélecteur peut s'écrire « soi ». */
export function lireSelecteur(s: unknown): Selecteur {
  if (s === 'soi') return { qui: 'soi' };
  return (s ?? {}) as Selecteur;
}

export const estEmpereur = (p: Pion) => p.empereur !== null;
export const estJeton = (p: Pion) => JETONS.has(p.modele);
export const estPionBatiment = (p: Pion) => p.types.includes('Pion bâtiment');

/** Le pion ou le bâtiment source, s'il est encore en jeu. */
export function objetSource(e: Etat, o: Origine): Pion | Batiment | undefined {
  if (!o.source) return undefined;
  return e.pions.find((p) => p.uid === o.source) ?? e.batiments.find((b) => b.uid === o.source);
}

/** Cases occupées par la source (ou qu'elle occupait à sa mort). */
export function casesSource(e: Etat, o: Origine): Case[] {
  const s = objetSource(e, o);
  if (s && 'x' in s) return casesDu(s);
  if (o.contexte.position) return casesDu(o.contexte.position);
  return [];
}

export function colonneSource(e: Etat, o: Origine): number | null {
  const s = objetSource(e, o);
  if (s && 'colonne' in s) return s.colonne;
  const c = casesSource(e, o);
  return c.length ? c[0].x : null;
}

export function distance(e: Etat, a: Case, b: Case): number {
  const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
  return e.options.distanceEffets === 'roi' ? Math.max(dx, dy) : dx + dy;
}

export function dansUneZoneDeploiement(e: Etat, y: number): boolean {
  return dansZoneDeploiement(e, 0, y) || dansZoneDeploiement(e, 1, y);
}

/**
 * Moitié du plateau d'un joueur (ses 4 premières rangées). Sur un plateau de 9 rangées (Beta test), la rangée du milieu
 * n'est à personne.
 */
export const dansMoitie = (e: AvecOptions, j: IdJoueur, y: number) => (j === 0 ? y < Math.floor(hauteur(e) / 2) : y >= Math.ceil(hauteur(e) / 2));

/** Cases que la portée de la source couvre (sans tenir compte des pions interposés). */
function casesPortee(e: Etat, o: Origine): Case[] {
  const s = objetSource(e, o);
  if (!s || !('x' in s)) return [];
  const m = s.portee;
  const resultat: Case[] = [];
  for (const c of casesDu(s)) {
    for (const [dx, dy] of m.directions) {
      for (let i = m.saut ? 1 : m.min ?? 1; i <= (m.saut ? 1 : m.cases); i++) {
        const v = { x: c.x + dx * i, y: c.y + dy * i };
        if (dansPlateau(e, v.x, v.y)) resultat.push(v);
      }
    }
  }
  return resultat;
}

function voisines(e: Etat, cases: Case[], directions: readonly (readonly [number, number])[]): Case[] {
  const resultat: Case[] = [];
  for (const c of cases) {
    for (const [dx, dy] of directions) {
      const v = { x: c.x + dx, y: c.y + dy };
      if (dansPlateau(e, v.x, v.y) && !cases.some((o) => memeCase(o, v)) && !resultat.some((o) => memeCase(o, v))) resultat.push(v);
    }
  }
  return resultat;
}

/** Premier pion rencontré dans chaque direction en croix, jusqu'à n cases. */
function pionsEnLigne(e: Etat, o: Origine, n: number): Pion[] {
  const s = objetSource(e, o);
  const resultat = new Set<Pion>();
  for (const c of casesSource(e, o)) {
    for (const [dx, dy] of ORTHOGONALES) {
      for (let i = 1; i <= n; i++) {
        const x = c.x + dx * i, y = c.y + dy * i;
        if (!dansPlateau(e, x, y)) break;
        const q = pionEn(e, x, y);
        if (q && q !== s) { resultat.add(q); break; }
      }
    }
  }
  return [...resultat];
}

/** Cases de la zone demandée, vue depuis l'origine (null : pas de restriction de zone). */
function casesDeZone(e: Etat, o: Origine, sel: Selecteur): Case[] | null {
  const zone = sel.zone ?? 'plateau';
  const src = casesSource(e, o);
  switch (zone) {
    case 'plateau': return null;
    case 'portee': return casesPortee(e, o);
    case 'adjacent': return voisines(e, src, ORTHOGONALES);
    case 'adjacent_8': return voisines(e, src, HUIT_DIRECTIONS);
    case 'distance': {
      const n = sel.distance ?? 1;
      return toutesLesCases(e).filter((c) => !src.some((s) => memeCase(s, c)) && src.some((s) => distance(e, s, c) <= n));
    }
    case 'colonne_batiment': {
      const col = colonneSource(e, o);
      return col === null ? [] : toutesLesCases(e).filter((c) => c.x === col);
    }
    case 'zone_deploiement': return toutesLesCases(e).filter((c) => dansZoneDeploiement(e, o.joueur, c.y));
    case 'moitie_alliee': return toutesLesCases(e).filter((c) => dansMoitie(e, o.joueur, c.y));
    case 'premieres_rangees': {
      const n = sel.rangees ?? 1;
      return toutesLesCases(e).filter((c) => (o.joueur === 0 ? c.y < n : c.y >= hauteur(e) - n));
    }
    case 'hors_deploiement': return toutesLesCases(e).filter((c) => !dansUneZoneDeploiement(e, c.y));
    case 'case_de_soi': return src;
    default: return null;
  }
}

function filtreCases(e: Etat, o: Origine, cases: Case[], sel: Selecteur): Case[] {
  const f = sel.filtre ?? {};
  let resultat = cases;
  if (f.infectee === true) resultat = resultat.filter((c) => e.casesInfectees.some((i) => memeCase(i, c)));
  if (f.infectee === false) resultat = resultat.filter((c) => !e.casesInfectees.some((i) => memeCase(i, c)));
  if (f.vide) resultat = resultat.filter((c) => !pionEn(e, c.x, c.y) && !estDetruite(e, c.x, c.y));
  if (sel.adjacente_a) {
    const autour = candidats(e, o, sel.adjacente_a).flatMap((r) => casesDeRef(e, r));
    const proches = voisines(e, autour, ORTHOGONALES);
    resultat = resultat.filter((c) => proches.some((p) => memeCase(p, c)));
  }
  if (sel.autour_de) {
    const proches = voisines(e, candidats(e, o, sel.autour_de).flatMap((r) => casesDeRef(e, r)), HUIT_DIRECTIONS);
    resultat = resultat.filter((c) => proches.some((p) => memeCase(p, c)));
  }
  return resultat;
}

/** Cases d'un objet désigné (un pion large en occupe plusieurs). */
export function casesDeRef(e: Etat, r: Ref): Case[] {
  if ('case' in r) return [r.case];
  const p = pionDe(e, r);
  return p ? casesDu(p) : [];
}

function campCorrespond(o: Origine, proprietaire: IdJoueur, camp: string | undefined): boolean {
  if (camp === 'allie') return proprietaire === o.joueur;
  if (camp === 'adverse') return proprietaire !== o.joueur;
  return true;
}

function pionCorrespond(o: Origine, p: Pion, sel: Selecteur): boolean {
  const objet = sel.objet ?? 'pion';
  if (objet === 'pion' && estEmpereur(p)) return false;
  if (objet === 'empereur' && !estEmpereur(p)) return false;
  if (objet === 'faux_empereur' && p.empereur !== 'faux') return false;
  if (objet === 'jeton' && !estJeton(p)) return false;
  if (objet === 'batiment_ou_pion_batiment' && !estPionBatiment(p)) return false;
  if (!campCorrespond(o, p.proprietaire, sel.camp)) return false;
  const f = sel.filtre ?? {};
  if (f.type && !([] as string[]).concat(f.type as string).some((t) => p.types.includes(t))) return false;
  if (f.sans_type && ([] as string[]).concat(f.sans_type as string).some((t) => p.types.includes(t))) return false;
  if (f.sauf_soi && p.uid === o.source) return false;
  if (f.sauf_empereurs && estEmpereur(p)) return false;
  if (f.jeton !== undefined && (f.jeton === true ? !estJeton(p) : p.modele !== f.jeton)) return false;
  if (f.pas_pion_batiment && estPionBatiment(p)) return false;
  if (f.sauf_cible_precedente && o.contexte.precedentes.some((r) => 'pion' in r && r.pion === p.uid)) return false;
  if (f.rarete_de_soi || f.meme_rarete_que) {
    const rarete = MODELES.get(o.modele)?.rarete;
    if (MODELES.get(p.modele)?.rarete !== rarete) return false;
  }
  if (typeof f.cout_max === 'number') {
    const m = MODELES.get(p.modele);
    const total = m ? m.coutDollars + Object.values(m.coutFaveurs).reduce<number>((s, v) => s + (typeof v === 'number' ? v : 0), 0) : 0;
    if (total > f.cout_max) return false;
  }
  return true;
}

/** Tous les objets qu'un sélecteur peut désigner, avant le choix (qui = choix, tous, aleatoire). */
export function candidats(e: Etat, o: Origine, selBrut: unknown): Ref[] {
  const sel = lireSelecteur(selBrut);
  const objet = sel.objet ?? 'pion';
  if (objet === 'case') {
    const zone = casesDeZone(e, o, sel) ?? toutesLesCases(e);
    return filtreCases(e, o, zone, sel).map((c) => ({ case: c }));
  }
  const refs: Ref[] = [];
  if (objet === 'batiment' || objet === 'batiment_ou_pion_batiment') {
    const col = sel.zone === 'colonne_batiment' ? colonneSource(e, o) : null;
    for (const b of e.batiments) {
      if (!campCorrespond(o, b.proprietaire, sel.camp)) continue;
      if (col !== null && b.colonne !== col) continue;
      if ((sel.filtre ?? {}).sauf_soi && b.uid === o.source) continue;
      refs.push({ batiment: b.uid });
    }
    if (objet === 'batiment') return refs;
  }
  let pions = e.pions.filter((p) => pionCorrespond(o, p, sel));
  // Filtre « infectee » sur un pion : il se trouve (au moins en partie) sur une case infectée (Cauchemar).
  const infectee = sel.filtre?.infectee;
  if (typeof infectee === 'boolean') pions = pions.filter((p) => casesDu(p).some((c) => e.casesInfectees.some((i) => memeCase(i, c))) === infectee);
  if (sel.zone === 'ligne_droite') {
    const enLigne = pionsEnLigne(e, o, sel.distance ?? hauteur(e));
    pions = pions.filter((p) => enLigne.includes(p));
  } else {
    const zone = casesDeZone(e, o, sel);
    if (zone) pions = pions.filter((p) => casesDu(p).some((c) => zone.some((z) => memeCase(z, c))));
  }
  if (sel.adjacente_a) {
    const autour = voisines(e, candidats(e, o, sel.adjacente_a).flatMap((r) => casesDeRef(e, r)), ORTHOGONALES);
    pions = pions.filter((p) => casesDu(p).some((c) => autour.some((a) => memeCase(a, c))));
  }
  if (sel.autour_de) {
    // Les 8 cases qui entourent ce que désigne l'autre sélecteur (« à 1 case autour de vos jetons Arbre »).
    const autour = voisines(e, candidats(e, o, sel.autour_de).flatMap((r) => casesDeRef(e, r)), HUIT_DIRECTIONS);
    pions = pions.filter((p) => casesDu(p).some((c) => autour.some((a) => memeCase(a, c))));
  }
  return [...refs, ...pions.map(refPion)];
}

/** Une carte (cimetière, deck, main) correspond-elle à un filtre de carte ? */
export function carteCorrespond(c: Carte, filtre: Record<string, unknown> | undefined): boolean {
  if (!filtre) return true;
  const m = MODELES.get(c.modele);
  if (!m) return false;
  if (filtre.categorie && m.categorie !== filtre.categorie) return false;
  if (filtre.type && !([] as string[]).concat(filtre.type as string).some((t) => m.types.includes(t))) return false;
  if (filtre.sans_type && ([] as string[]).concat(filtre.sans_type as string).some((t) => m.types.includes(t))) return false;
  if (filtre.deck && m.deck !== filtre.deck) return false;
  if (filtre.rarete && m.rarete !== filtre.rarete) return false;
  if (typeof filtre.cout_max === 'number') {
    const total = m.coutDollars + Object.values(m.coutFaveurs).reduce<number>((s, v) => s + (typeof v === 'number' ? v : 0), 0);
    if (total > filtre.cout_max) return false;
  }
  return true;
}
