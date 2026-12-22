// Paquets et économie (étape 6 du passage au jeu de cartes à collectionner, 13/12/2026). Règles dans data/paquets.json,
// proposées par Claude et définies par Julian dans l'atelier (onglet « Paquets ») : types de paquets (prix, nombre de
// cartes, taux de chaque rareté, dernière carte garantie, paquet d'une divinité), chances des versions foil et full
// art, protection contre les doublons, gains en écus des parties en ligne, paquets offerts au départ.
//
// Fonctions pures, partagées par le serveur (achats, ouvertures, gains : src/serveur/boutique.ts), la page (boutique)
// et l'atelier (simulateur). Le hasard est passé en argument (alea : un nombre de [0, 1[), pour les tests.

import donnees from '../../data/paquets.json' with { type: 'json' };
import { MODELES, NOMS_DECKS } from './cartes.ts';
import { jouables, limiteExemplaires } from './collection.ts';
import type { Collection, Version } from './collection.ts';
import { DECKS } from './types.ts';
import type { Deck } from './types.ts';

export const RARETES = ['Commun', 'Rare', 'Épique'] as const;
export type Rarete = (typeof RARETES)[number];
export type Taux = Record<Rarete, number>;
export type Protection = 'aucune' | 'epiques' | 'toutes';
export type Issue = 'victoire' | 'defaite' | 'nulle';

export interface TypePaquet {
  id: string;
  nom: string;
  description: string;
  /** Prix en écus. */
  prix: number;
  /** Nombre de cartes du paquet. */
  cartes: number;
  /** Paquet d'une seule divinité, choisie à l'achat (ses cartes et ses Empereurs, sans les universelles). */
  divinite: boolean;
  /** Chances de chaque rareté pour chaque carte, en pourcentages (total 100). */
  taux: Taux;
  /** Chances de la dernière carte (garantie), ou null : comme les autres. */
  derniere_carte: Taux | null;
}

export interface ReglesPaquets {
  monnaie: { singulier: string; pluriel: string };
  paquets: TypePaquet[];
  /** Chance, en pourcentage, qu'une carte tirée sorte dans cette version. */
  versions: { foil: number; full_art: number; full_art_foil: number };
  /** Protection contre les doublons : une carte dont on a tous les exemplaires jouables ne sort pas tant qu'il en reste d'autres à obtenir. */
  protection: Protection;
  gains: {
    victoire: number; defaite: number; nulle: number;
    /** En plus, pour la première victoire de la journée (heure de Paris). */
    premiere_victoire_du_jour: number;
    /** Parties récompensées par jour et par compte ; les suivantes ne rapportent rien. */
    parties_par_jour: number;
    /**
     * Parties récompensées par jour contre un même adversaire (demande de Julian du 22/12/2026 : « Empêche de gagner des
     * pièces d'or contre son propre second compte ») : contre un second compte joué sur un autre appareil, le gain reste borné.
     */
    parties_par_adversaire_par_jour: number;
    /** Deux comptes ouverts sur le même navigateur pendant ces derniers jours ne gagnent rien l'un contre l'autre (0 : jamais vérifié). */
    jours_meme_appareil: number;
    /** Tours joués (des deux joueurs) avant qu'une partie rapporte quelque chose. */
    tours_minimum: number;
  };
  /** Paquets offerts une fois, quand le joueur a choisi son deck de départ. */
  cadeau_depart: { paquet: string; nombre: number }[];
}

/** Une carte tirée d'un paquet : son modèle et sa version. */
export interface Tiree { id: string; version: Version }

const nombre = (v: unknown, min = 0): v is number => typeof v === 'number' && Number.isFinite(v) && v >= min;
const somme = (t: Taux) => RARETES.reduce((s, r) => s + t[r], 0);

function erreursTaux(t: unknown, ou: string): string[] {
  if (typeof t !== 'object' || t === null) return [`${ou} : taux manquants.`];
  const e: string[] = [];
  for (const r of RARETES) if (!nombre((t as Taux)[r])) e.push(`${ou} : le taux « ${r} » doit être un nombre positif.`);
  if (!e.length && Math.abs(somme(t as Taux) - 100) > 0.001) e.push(`${ou} : les taux font ${+somme(t as Taux).toFixed(3)} %, au lieu de 100 %.`);
  return e;
}

/** Ce qui ne va pas dans des règles de paquets (vide : elles sont bonnes). Sert au jeu, aux tests, à l'atelier et au report. */
export function erreursPaquets(brut: unknown): string[] {
  if (typeof brut !== 'object' || brut === null) return ['Règles des paquets manquantes.'];
  const r = brut as ReglesPaquets;
  const e: string[] = [];
  if (!r.monnaie?.singulier?.trim() || !r.monnaie?.pluriel?.trim()) e.push('Le nom de la monnaie (singulier et pluriel) est requis.');
  if (!Array.isArray(r.paquets) || !r.paquets.length) e.push('Il faut au moins un type de paquet.');
  const ids = new Set<string>();
  for (const [i, p] of (Array.isArray(r.paquets) ? r.paquets : []).entries()) {
    const ou = p?.nom ? `« ${p.nom} »` : `Paquet ${i + 1}`;
    if (!p?.id || !/^[a-z0-9-]+$/.test(p.id)) e.push(`${ou} : identifiant invalide (lettres minuscules, chiffres, tirets).`);
    else if (ids.has(p.id)) e.push(`${ou} : identifiant « ${p.id} » en double.`);
    else ids.add(p.id);
    if (!p?.nom?.trim()) e.push(`${ou} : nom requis.`);
    if (!nombre(p?.prix) || !Number.isInteger(p.prix)) e.push(`${ou} : le prix doit être un nombre entier d'écus.`);
    if (!nombre(p?.cartes, 1) || !Number.isInteger(p.cartes) || p.cartes > 15) e.push(`${ou} : de 1 à 15 cartes.`);
    e.push(...erreursTaux(p?.taux, ou));
    if (p?.derniere_carte !== null) e.push(...erreursTaux(p?.derniere_carte, `${ou}, dernière carte`));
  }
  const v = r.versions;
  if (!v || !nombre(v.foil) || !nombre(v.full_art) || !nombre(v.full_art_foil)) e.push('Les chances des versions doivent être des nombres positifs.');
  else if (v.foil + v.full_art + v.full_art_foil > 100) e.push('Les chances des versions dépassent 100 % en tout.');
  if (!['aucune', 'epiques', 'toutes'].includes(r.protection)) e.push('Protection contre les doublons : « aucune », « epiques » ou « toutes ».');
  const g = r.gains;
  for (const k of ['victoire', 'defaite', 'nulle', 'premiere_victoire_du_jour', 'parties_par_jour', 'parties_par_adversaire_par_jour', 'jours_meme_appareil', 'tours_minimum'] as const) {
    if (!g || !nombre(g[k]) || !Number.isInteger(g[k])) e.push(`Gains : « ${k} » doit être un nombre entier positif.`);
  }
  if (!Array.isArray(r.cadeau_depart)) e.push('Le cadeau de départ doit être une liste.');
  else for (const c of r.cadeau_depart) {
    if (!ids.has(c?.paquet)) e.push(`Cadeau de départ : paquet « ${c?.paquet} » inconnu.`);
    if (!nombre(c?.nombre, 1) || !Number.isInteger(c.nombre)) e.push('Cadeau de départ : un nombre entier de paquets.');
  }
  return e;
}

export const REGLES_PAQUETS: ReglesPaquets = (() => {
  const { _lisezmoi, ...r } = donnees as ReglesPaquets & { _lisezmoi?: string };
  void _lisezmoi;
  const e = erreursPaquets(r);
  if (e.length) throw new Error(`data/paquets.json : ${e.join(' ')}`);
  return r as ReglesPaquets;
})();

export const typePaquet = (regles: ReglesPaquets, id: string): TypePaquet | undefined => regles.paquets.find((p) => p.id === id);

/** « 1 écu », « 30 écus ». */
export const ecus = (n: number, regles: ReglesPaquets = REGLES_PAQUETS): string => `${n} ${Math.abs(n) > 1 ? regles.monnaie.pluriel : regles.monnaie.singulier}`;

/** Le métal de la bande d'un paquet (dessin) : or si sa dernière carte est épique, argent si elle est au moins rare. */
export function metalPaquet(t: TypePaquet): 'parchemin' | 'argent' | 'or' {
  const d = t.derniere_carte;
  if (d && d.Commun === 0 && d.Rare === 0) return 'or';
  if (d && d.Commun === 0) return 'argent';
  return 'parchemin';
}

/** Nom d'un paquet acheté : « Paquet de divinité » devient « Paquet de Héra ». */
export function nomPaquet(type: TypePaquet, divinite: Deck | null): string {
  if (!type.divinite || !divinite) return type.nom;
  const nom = NOMS_DECKS[divinite];
  return type.nom.includes('divinité') ? type.nom.replace('divinité', nom) : `${type.nom} (${nom})`;
}

/** Les divinités qu'on peut choisir pour un paquet de divinité. */
export const DIVINITES_PAQUET: readonly Deck[] = DECKS;

/**
 * Les cartes qu'un paquet peut donner, par rareté : toutes les cartes de la collection (decks, universelles,
 * Empereurs), sauf les cartes Récompense et les cartes offertes à tous (aucune depuis le 13/12/2026) ; pour un paquet de
 * divinité, seulement les cartes et les Empereurs de cette divinité.
 */
export function cartesDuPaquet(type: TypePaquet, divinite: Deck | null): Record<Rarete, string[]> {
  const pool: Record<Rarete, string[]> = { Commun: [], Rare: [], Épique: [] };
  for (const m of MODELES.values()) {
    if (m.recompense || m.offert) continue;
    if (type.divinite && m.deck !== divinite) continue;
    if ((RARETES as readonly string[]).includes(m.rarete)) pool[m.rarete as Rarete].push(m.id);
  }
  return pool;
}

function tirerRarete(t: Taux, alea: () => number): Rarete {
  let x = alea() * somme(t);
  for (const r of RARETES) { if (x < t[r]) return r; x -= t[r]; }
  return [...RARETES].reverse().find((r) => t[r] > 0) ?? 'Commun';
}

function tirerVersion(v: ReglesPaquets['versions'], alea: () => number): Version {
  let x = alea() * 100;
  if (x < v.full_art_foil) return 'full_art_foil';
  x -= v.full_art_foil;
  if (x < v.full_art) return 'full_art';
  x -= v.full_art;
  if (x < v.foil) return 'foil';
  return 'normale';
}

/**
 * Tire les cartes d'un paquet pour une collection. Chaque carte : sa rareté (taux du paquet, ou de la dernière carte),
 * puis une carte de cette rareté parmi celles du paquet, au même taux chacune (les Empereurs comme les épiques), puis
 * sa version. Avec la protection, une carte dont on a déjà tous les exemplaires jouables (en comptant celles déjà
 * tirées du paquet) ne sort pas tant qu'il en reste d'autres de sa rareté à obtenir.
 */
export function tirerPaquet(regles: ReglesPaquets, typeId: string, divinite: Deck | null, collection: Collection, alea: () => number): Tiree[] {
  const type = typePaquet(regles, typeId);
  if (!type) throw new Error(`Paquet inconnu : ${typeId}.`);
  if (type.divinite && (!divinite || !DECKS.includes(divinite))) throw new Error('Choisissez la divinité du paquet.');
  const pool = cartesDuPaquet(type, type.divinite ? divinite : null);
  const tirees: Tiree[] = [];
  const enPlus = new Map<string, number>();
  const possedes = (id: string) => jouables(collection, id) + (enPlus.get(id) ?? 0);
  for (let i = 0; i < type.cartes; i++) {
    const taux = i === type.cartes - 1 && type.derniere_carte ? type.derniere_carte : type.taux;
    let rarete = tirerRarete(taux, alea);
    if (!pool[rarete].length) rarete = RARETES.find((r) => pool[r].length) ?? rarete;
    let candidates = pool[rarete];
    if (!candidates.length) break;
    if (regles.protection === 'toutes' || (regles.protection === 'epiques' && rarete === 'Épique')) {
      const manquantes = candidates.filter((id) => possedes(id) < limiteExemplaires(id));
      if (manquantes.length) candidates = manquantes;
    }
    const id = candidates[Math.min(candidates.length - 1, Math.floor(alea() * candidates.length))]!;
    enPlus.set(id, (enPlus.get(id) ?? 0) + 1);
    tirees.push({ id, version: tirerVersion(regles.versions, alea) });
  }
  return tirees;
}

/** Les paquets du cadeau de départ, un par paquet offert. */
export const paquetsDuCadeau = (regles: ReglesPaquets = REGLES_PAQUETS): string[] =>
  regles.cadeau_depart.flatMap((c) => Array<string>(c.nombre).fill(c.paquet));

/**
 * Gain d'une partie en ligne pour un joueur : son issue, la première victoire du jour, et la limite de parties
 * récompensées par jour (partiesDuJour : celles déjà récompensées aujourd'hui).
 */
export function gainPartie(regles: ReglesPaquets, issue: Issue, o: {
  partiesDuJour: number; victoiresDuJour: number; tours: number;
  /** Parties déjà récompensées aujourd'hui contre cet adversaire. */
  contreAdversaire?: number;
  /** Les deux comptes ont été ouverts sur le même navigateur ces derniers jours. */
  memeAppareil?: boolean;
}): { montant: number; detail: { raison: string; montant: number }[] } {
  const g = regles.gains;
  if (o.tours < g.tours_minimum) return { montant: 0, detail: [{ raison: `partie trop courte (moins de ${g.tours_minimum} tours)`, montant: 0 }] };
  if (o.memeAppareil && g.jours_meme_appareil > 0) return { montant: 0, detail: [{ raison: 'les deux comptes ont été ouverts sur le même appareil', montant: 0 }] };
  if (o.partiesDuJour >= g.parties_par_jour) return { montant: 0, detail: [{ raison: `limite de ${g.parties_par_jour} parties récompensées par jour atteinte`, montant: 0 }] };
  if ((o.contreAdversaire ?? 0) >= g.parties_par_adversaire_par_jour) {
    const n = g.parties_par_adversaire_par_jour;
    return { montant: 0, detail: [{ raison: `limite de ${n} partie${n > 1 ? 's' : ''} récompensée${n > 1 ? 's' : ''} par jour contre le même adversaire atteinte`, montant: 0 }] };
  }
  const detail = [{ raison: issue === 'victoire' ? 'victoire' : issue === 'defaite' ? 'défaite' : 'partie nulle', montant: g[issue] }];
  if (issue === 'victoire' && o.victoiresDuJour === 0 && g.premiere_victoire_du_jour > 0) detail.push({ raison: 'première victoire du jour', montant: g.premiere_victoire_du_jour });
  return { montant: detail.reduce((s, d) => s + d.montant, 0), detail };
}

/** Le jour (heure de Paris) d'un instant, « 2026-12-13 » : les gains du jour se comptent sur ce jour-là. */
export function jourDeParis(instant: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(instant);
}

/** Chance qu'une carte précise de cette rareté sorte dans un paquet (sans protection), pour l'atelier et les tests. */
export function chanceCarte(type: TypePaquet, rarete: Rarete, nbCartes: number): number {
  if (!nbCartes) return 0;
  const parCarte = (t: Taux) => t[rarete] / somme(t) / nbCartes;
  let rate = 1;
  for (let i = 0; i < type.cartes; i++) rate *= 1 - parCarte(i === type.cartes - 1 && type.derniere_carte ? type.derniere_carte : type.taux);
  return 1 - rate;
}
