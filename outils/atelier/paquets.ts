// Onglet « Paquets » de l'atelier (étape 6, 13/12/2026 : « laisse-moi définir d'après tes propositions le système de
// rareté ») : les règles de data/paquets.json, que Julian modifie ici (types de paquets, prix, taux de chaque rareté,
// dernière carte garantie, versions foil et full art, protection contre les doublons, gains des parties, cadeau de
// départ), avec ce que ces chiffres donnent : chances par paquet, et un simulateur qui ouvre des paquets pour des
// joueurs fictifs jusqu'à leur collection complète. Les règles modifiées sont un seul document, « regles », de la
// collection « paquets » de la base de l'artefact ; Claude le reporte (outils/atelier/appliquer.ts --paquets).

import { echapper } from '../../src/interface/carte.ts';
import { iconeRarete, installerDessins, paquetSvg } from '../../src/interface/dessin.ts';
import type { Famille } from '../../src/interface/dessin.ts';
import { NOMS_DECKS } from '../../src/moteur/cartes.ts';
import { ajouterCartes, jouables, limiteExemplaires } from '../../src/moteur/collection.ts';
import type { Collection } from '../../src/moteur/collection.ts';
import { DECKS_DEPART, deckDepart } from '../../src/moteur/decks-depart.ts';
import {
  cartesDuPaquet, chanceCarte, DIVINITES_PAQUET, erreursPaquets, metalPaquet, RARETES, REGLES_PAQUETS, tirerPaquet,
} from '../../src/moteur/paquets.ts';
import type { Protection, Rarete, ReglesPaquets, Taux, Tiree, TypePaquet } from '../../src/moteur/paquets.ts';
import type { Deck } from '../../src/moteur/types.ts';
import type { Base } from './quetes.ts';

export interface ContextePaquets {
  /** Le dessin d'une carte du jeu, à la largeur donnée ('' si elle est inconnue). */
  dessin(id: string, largeur: string): string;
  ouvrirCarte(id: string): void;
  notifier(texte: string): void;
  apresChangement(): void;
}

/** Le document enregistré : les règles, plus la note pour Claude et la date. */
type Doc = ReglesPaquets & { note: string; modifie_le: string };

const ID_DOC = 'regles';
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const json = (v: unknown) => JSON.stringify(v ?? null);
const copie = <T>(v: T): T => structuredClone(v);
const s = (n: number) => (n > 1 ? 's' : '');
const pct = (x: number) => `${(x * 100).toLocaleString('fr-FR', { maximumFractionDigits: x >= 0.1 || x === 0 ? 1 : 2 })} %`;
const dec = (n: number, chiffres = 2) => n.toLocaleString('fr-FR', { maximumFractionDigits: chiffres });
const entier = (n: number) => Math.round(n).toLocaleString('fr-FR');
const dateLisible = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }); };
const LIBELLE_RARETE: Record<Rarete, string> = { Commun: 'Commune', Rare: 'Rare', Épique: 'Épique' };
const PROTECTIONS: { id: Protection; nom: string; aide: string }[] = [
  { id: 'toutes', nom: 'Toutes les raretés', aide: 'Une carte dont le joueur a déjà tous les exemplaires jouables (3 / 2 / 1) ne sort plus tant qu\'il lui manque d\'autres cartes de sa rareté. Les doublons au-delà ne viennent qu\'une fois tout obtenu.' },
  { id: 'epiques', nom: 'Épiques seulement', aide: 'Une épique (ou un Empereur) déjà possédée ne ressort pas tant qu\'il en manque ; les communes et les rares peuvent faire doublon.' },
  { id: 'aucune', nom: 'Aucune', aide: 'Tirage pur : chaque carte de la rareté a la même chance, possédée ou non. Les dernières cartes deviennent très longues à obtenir.' },
];
const GAINS: { cle: keyof ReglesPaquets['gains']; nom: string; aide: string }[] = [
  { cle: 'victoire', nom: 'Victoire', aide: 'écus' },
  { cle: 'defaite', nom: 'Défaite', aide: 'écus' },
  { cle: 'nulle', nom: 'Partie nulle', aide: 'écus' },
  { cle: 'premiere_victoire_du_jour', nom: 'Première victoire du jour, en plus', aide: 'écus' },
  { cle: 'parties_par_jour', nom: 'Parties récompensées par jour', aide: 'les suivantes ne rapportent rien' },
  { cle: 'parties_par_adversaire_par_jour', nom: 'Parties récompensées par jour contre le même adversaire', aide: 'contre un second compte, le gain reste borné' },
  { cle: 'jours_meme_appareil', nom: 'Comptes du même appareil', aide: 'jours : deux comptes ouverts sur le même navigateur ne gagnent rien l\'un contre l\'autre ; 0 : pas vérifié' },
  { cle: 'tours_minimum', nom: 'Tours minimum d\'une partie', aide: 'des deux joueurs ; en dessous, rien' },
];
const trait = (chemin: string) => `<svg class="icone-trait" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="${chemin}"/></svg>`;
const ICONES = { plus: trait('M8 3v10M3 8h10'), moins: trait('M4 4l8 8M12 4l-8 8'), plume: trait('M13.5 2.5C8.6 2.6 5.1 5.5 4.2 9.8l2 2c4.3-.9 7.2-4.4 7.3-9.3ZM2.5 13.5l6-6') };

/** Les règles du jeu, sans le texte d'explication du fichier. */
const DU_JEU: ReglesPaquets = copie(REGLES_PAQUETS);
const vierge = (): Doc => ({ ...copie(DU_JEU), note: '', modifie_le: '' });

// ------------------------------------------------------------------ lecture d'un document de la base

const nombre = (v: unknown, defaut: number, max = 1e6) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, v)) : defaut);
const texte = (v: unknown, defaut = '') => (typeof v === 'string' ? v.slice(0, 400) : defaut);
function taux(v: unknown, defaut: Taux): Taux {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  return { Commun: nombre(o.Commun, defaut.Commun, 100), Rare: nombre(o.Rare, defaut.Rare, 100), Épique: nombre(o['Épique'], defaut.Épique, 100) };
}

/** Un document lu dans la base, remis en forme : ce sont des données, jamais du code ni du HTML. */
function normaliser(d: unknown): Doc {
  const o = (d && typeof d === 'object' ? d : {}) as Record<string, unknown>;
  const base = vierge();
  const m = (o.monnaie && typeof o.monnaie === 'object' ? o.monnaie : {}) as Record<string, unknown>;
  const paquets = Array.isArray(o.paquets) ? o.paquets.slice(0, 12).map((x, i): TypePaquet => {
    const p = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
    const ref = base.paquets[i] ?? base.paquets[0]!;
    return {
      id: texte(p.id, ref.id).slice(0, 40), nom: texte(p.nom), description: texte(p.description),
      prix: Math.round(nombre(p.prix, ref.prix)), cartes: Math.round(nombre(p.cartes, ref.cartes, 15)), divinite: p.divinite === true,
      taux: taux(p.taux, ref.taux), derniere_carte: p.derniere_carte ? taux(p.derniere_carte, { Commun: 0, Rare: 85, Épique: 15 }) : null,
    };
  }) : base.paquets;
  const v = (o.versions && typeof o.versions === 'object' ? o.versions : {}) as Record<string, unknown>;
  const g = (o.gains && typeof o.gains === 'object' ? o.gains : {}) as Record<string, unknown>;
  const gains = { ...base.gains };
  for (const k of Object.keys(gains) as (keyof typeof gains)[]) gains[k] = Math.round(nombre(g[k], gains[k]));
  return {
    monnaie: { singulier: texte(m.singulier, base.monnaie.singulier).slice(0, 30), pluriel: texte(m.pluriel, base.monnaie.pluriel).slice(0, 30) },
    paquets,
    versions: { foil: nombre(v.foil, base.versions.foil, 100), full_art: nombre(v.full_art, base.versions.full_art, 100), full_art_foil: nombre(v.full_art_foil, base.versions.full_art_foil, 100) },
    protection: (['aucune', 'epiques', 'toutes'] as const).includes(o.protection as Protection) ? o.protection as Protection : base.protection,
    gains,
    cadeau_depart: Array.isArray(o.cadeau_depart) ? o.cadeau_depart.slice(0, 12).map((x) => {
      const c = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
      return { paquet: texte(c.paquet).slice(0, 40), nombre: Math.round(nombre(c.nombre, 1, 99)) };
    }) : base.cadeau_depart,
    note: texte(o.note).slice(0, 4000), modifie_le: texte(o.modifie_le),
  };
}

const regles = (d: Doc): ReglesPaquets => { const { note, modifie_le, ...r } = d; void note; void modifie_le; return r; };

// ------------------------------------------------------------------ calculs

const somme = (t: Taux) => RARETES.reduce((n, r) => n + t[r], 0);
const tauxCarte = (t: TypePaquet, i: number) => (i === t.cartes - 1 && t.derniere_carte ? t.derniere_carte : t.taux);

/** Ce qu'un paquet donne en moyenne, sans tenir compte de la protection (qui change les cartes, pas les raretés). */
function analyse(t: TypePaquet) {
  const divinite: Deck | null = t.divinite ? DIVINITES_PAQUET[0]! : null;
  const pool = cartesDuPaquet(t, divinite);
  const moyenne: Taux = { Commun: 0, Rare: 0, Épique: 0 };
  let sansEpique = 1, sansRare = 1;
  for (let i = 0; i < t.cartes; i++) {
    const x = tauxCarte(t, i), tot = somme(x) || 1;
    for (const r of RARETES) moyenne[r] += x[r] / tot;
    sansEpique *= 1 - x.Épique / tot;
    sansRare *= 1 - (x.Rare + x.Épique) / tot;
  }
  const precise = Object.fromEntries(RARETES.map((r) => [r, chanceCarte(t, r, pool[r].length)])) as Taux;
  return { pool, moyenne, epique: 1 - sansEpique, rare: 1 - sansRare, precise };
}

/** Écus gagnés en moyenne par jour, pour un joueur qui joue « parties » parties par jour et en gagne la moitié. */
function ecusParJour(r: ReglesPaquets, parties: number): number {
  const g = r.gains, n = Math.min(parties, g.parties_par_jour);
  return n * (g.victoire + g.defaite) / 2 + (n > 0 ? (1 - 0.5 ** n) * g.premiere_victoire_du_jour : 0);
}

/** Les cartes qu'un joueur peut viser avec ce paquet, et le nombre d'exemplaires jouables qu'il en faut. */
function cible(t: TypePaquet, divinite: Deck | null) {
  const pool = cartesDuPaquet(t, divinite);
  const ids = RARETES.flatMap((r) => pool[r]);
  return { ids, total: ids.reduce((n, id) => n + limiteExemplaires(id), 0) };
}
const progression = (c: Collection, ids: readonly string[]) => ids.reduce((n, id) => n + Math.min(jouables(c, id), limiteExemplaires(id)), 0);

/** Générateur aléatoire à graine (mulberry32), pour qu'une simulation se rejoue à l'identique. */
function alea(graine: number): () => number {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * La collection d'un joueur qui vient de choisir ce deck de départ, puis d'ouvrir les paquets du cadeau. Un paquet de
 * divinité offert se choisit à l'ouverture : le simulateur prend la divinité du deck de départ.
 */
function collectionDeDepart(r: ReglesPaquets, deck: string, hasard: () => number): Collection {
  let c = ajouterCartes({}, deck ? deckDepart(deck).cartes : []).collection;
  const sienne: Deck = DECKS_DEPART.find((d) => d.id === deck)?.divinite ?? DIVINITES_PAQUET[0]!;
  for (const cadeau of r.cadeau_depart) {
    const t = r.paquets.find((p) => p.id === cadeau.paquet);
    if (!t) continue;
    for (let i = 0; i < cadeau.nombre; i++) c = ajouterCartes(c, tirerPaquet(r, t.id, t.divinite ? sienne : null, c, hasard)).collection;
  }
  return c;
}

const PALIERS = [0.5, 0.75, 0.9, 1] as const;
const PLAFOND = 4000;
interface Resultat { paquets: (number | null)[][]; joueurs: number; depart: number; total: number; prix: number; cle: string }

const mediane = (l: number[]) => { const t = [...l].sort((a, b) => a - b); return t.length ? t[Math.floor((t.length - 1) / 2)]! : 0; };
const quantile = (l: number[], q: number) => { const t = [...l].sort((a, b) => a - b); return t.length ? t[Math.min(t.length - 1, Math.floor(q * t.length))]! : 0; };

export function installerPaquets(ctx: ContextePaquets, donnees: { reportees: Record<string, string> }) {
  /** Le document de la base, s'il y en a un qui n'est pas encore reporté. */
  let doc: Doc | null = null;
  let base: Base | null = null;
  let pret = false;
  let brouillon: Doc = vierge();
  let enregistrement = false;
  let confirmer = false;
  /** Réglages du simulateur. */
  const sim = { paquet: DU_JEU.paquets[0]!.id, divinite: DIVINITES_PAQUET[0]! as Deck, deck: DECKS_DEPART[0]?.id ?? '', joueurs: 100, parties: 5 };
  let resultat: Resultat | null = null;
  let calcul: { fait: number; joueurs: number; arret: boolean } | null = null;
  let essai: { nom: string; cartes: Tiree[]; famille: Famille; metal: 'parchemin' | 'argent' | 'or' } | null = null;

  const reference = (): Doc => doc ?? vierge();
  const sale = () => json({ ...brouillon, modifie_le: '' }) !== json({ ...reference(), modifie_le: '' });
  const differentDuJeu = (d: Doc) => json(regles(d)) !== json(DU_JEU) || !!d.note.trim();
  const erreurs = () => erreursPaquets(regles(brouillon));

  // ---------------------------------------------------------------- dessin

  const champNombre = (attr: string, valeur: number, change: boolean, o: { min?: number; max?: number; pas?: number; classe?: string } = {}) =>
    `<input type="number" ${attr} value="${valeur}" min="${o.min ?? 0}" max="${o.max ?? 100000}" step="${o.pas ?? 1}" inputmode="decimal" class="${o.classe ?? ''}${change ? ' change' : ''}">`;

  function lignesTaux(t: Taux, i: number, cle: 'taux' | 'derniere_carte', avant: Taux | null | undefined): string {
    return `<div class="taux-saisie">${RARETES.map((r) => `<label class="taux-champ">${iconeRarete(r)}<span>${LIBELLE_RARETE[r]}</span>
        ${champNombre(`data-p="${i}" data-cle="${cle}" data-rarete="${r}" aria-label="${LIBELLE_RARETE[r]} (%)"`, t[r], !!avant && avant[r] !== t[r], { max: 100, pas: 0.5 })}<span class="unite">%</span></label>`).join('')}
      <span class="somme-taux" id="p-somme-${cle}-${i}"></span></div>`;
  }

  function plaqueType(t: TypePaquet, i: number): string {
    const avant = DU_JEU.paquets.find((p) => p.id === t.id);
    const ch = (k: keyof TypePaquet) => !!avant && json(avant[k]) !== json(t[k]);
    const famille: Famille = t.divinite ? 'hera' : 'universelles';
    return `<article class="plaque-paquet${!avant ? ' nouveau' : ''}">
      <div class="dessin-paquet deck-${famille}" id="p-dessin-${i}">${paquetSvg(famille, metalPaquet(t), echapper(t.nom || '…'))}</div>
      <div class="corps-paquet">
        <div class="formulaire">
          <div class="champ${ch('nom') ? ' change' : ''}"><label class="etiquette" for="p-nom-${i}">Nom</label><input id="p-nom-${i}" data-p="${i}" data-cle="nom" maxlength="60" value="${echapper(t.nom)}"></div>
          <div class="champ"><label class="etiquette" for="p-id-${i}">Identifiant ${avant ? '<span class="meta">(fixe : les paquets achetés le gardent)</span>' : ''}</label><input id="p-id-${i}" data-p="${i}" data-cle="id" maxlength="40" value="${echapper(t.id)}"${avant ? ' readonly' : ''}></div>
          <div class="champ large${ch('description') ? ' change' : ''}"><label class="etiquette" for="p-desc-${i}">Description (boutique)</label><textarea id="p-desc-${i}" data-p="${i}" data-cle="description" rows="2" maxlength="300">${echapper(t.description)}</textarea></div>
          <div class="champ${ch('prix') ? ' change' : ''}"><label class="etiquette" for="p-prix-${i}">Prix (${echapper(brouillon.monnaie.pluriel)})${avant ? ` <span class="meta">jeu : ${avant.prix}</span>` : ''}</label>${champNombre(`id="p-prix-${i}" data-p="${i}" data-cle="prix"`, t.prix, ch('prix'))}</div>
          <div class="champ${ch('cartes') ? ' change' : ''}"><label class="etiquette" for="p-cartes-${i}">Cartes par paquet${avant ? ` <span class="meta">jeu : ${avant.cartes}</span>` : ''}</label>${champNombre(`id="p-cartes-${i}" data-p="${i}" data-cle="cartes"`, t.cartes, ch('cartes'), { min: 1, max: 15 })}</div>
          <div class="champ large${ch('divinite') ? ' change' : ''}"><label class="case-a-cocher"><input type="checkbox" data-p="${i}" data-cle="divinite"${t.divinite ? ' checked' : ''}> Paquet d'une seule divinité, choisie à l'achat (ses cartes et ses Empereurs, sans les universelles)</label></div>
          <div class="champ large${ch('taux') ? ' change' : ''}"><span class="etiquette">Chances de chaque carte${t.derniere_carte ? ' (sauf la dernière)' : ''}</span>${lignesTaux(t.taux, i, 'taux', avant?.taux)}</div>
          <div class="champ large${ch('derniere_carte') ? ' change' : ''}"><label class="case-a-cocher"><input type="checkbox" data-p="${i}" data-cle="garantie"${t.derniere_carte ? ' checked' : ''}> La dernière carte a ses propres chances (rareté garantie)</label>
            ${t.derniere_carte ? lignesTaux(t.derniere_carte, i, 'derniere_carte', avant?.derniere_carte) : ''}</div>
        </div>
        <div class="analyse-paquet" id="p-analyse-${i}"></div>
        <div class="actions"><button type="button" class="bouton danger" data-action="paquets-retirer" data-i="${i}"${brouillon.paquets.length > 1 ? '' : ' disabled'}>${ICONES.moins} Retirer ce type de paquet</button></div>
      </div>
    </article>`;
  }

  function texteAnalyse(t: TypePaquet): string {
    if (Math.abs(somme(t.taux) - 100) > 0.001 || (t.derniere_carte && Math.abs(somme(t.derniere_carte) - 100) > 0.001)) return '<p class="meta">Les chances doivent faire 100 % pour calculer ce que donne le paquet.</p>';
    const a = analyse(t);
    const une = (r: Rarete) => (a.precise[r] > 0 ? `1 paquet sur ${entier(1 / a.precise[r])}` : 'jamais');
    return `<p class="titre-analyse">Ce que donne un paquet${t.divinite ? ` (exemple : ${NOMS_DECKS[DIVINITES_PAQUET[0]!]})` : ''}</p>
      <dl class="chiffres-paquet">
        ${RARETES.map((r) => `<div><dt>${iconeRarete(r)} ${LIBELLE_RARETE[r]}s</dt><dd><b>${dec(a.moyenne[r])}</b> en moyenne</dd></div>`).join('')}
        <div><dt>Au moins une rare</dt><dd><b>${pct(a.rare)}</b> des paquets</dd></div>
        <div><dt>Au moins une épique</dt><dd><b>${pct(a.epique)}</b> des paquets</dd></div>
      </dl>
      <p class="meta">Une carte précise sort (avant protection) : commune ${une('Commun')}, rare ${une('Rare')}, épique ${une('Épique')}. Le paquet tire parmi ${a.pool.Commun.length} communes, ${a.pool.Rare.length} rares et ${a.pool.Épique.length} épiques${t.divinite ? '' : ', Empereurs compris'}. Prix d'une épique en moyenne : ${a.moyenne.Épique > 0 ? `${entier(t.prix / a.moyenne.Épique)} ${echapper(brouillon.monnaie.pluriel)}` : '—'}.</p>`;
  }

  function sectionGains(): string {
    const g = brouillon.gains;
    return `<div class="saisie-gains">${GAINS.map((x) => `<label class="champ-gain${g[x.cle] !== DU_JEU.gains[x.cle] ? ' change' : ''}"><span class="etiquette">${x.nom}</span>
      ${champNombre(`data-gain="${x.cle}" aria-label="${x.nom}"`, g[x.cle], g[x.cle] !== DU_JEU.gains[x.cle], { max: 10000 })}<span class="meta">${x.aide}${g[x.cle] !== DU_JEU.gains[x.cle] ? ` · jeu : ${DU_JEU.gains[x.cle]}` : ''}</span></label>`).join('')}</div>
      <div id="p-analyse-gains" class="analyse-paquet"></div>`;
  }

  function texteGains(): string {
    const r = regles(brouillon), m = r.paquets[0];
    const lignes = [1, 3, 5, 10].map((n) => {
      const e = ecusParJour(r, n);
      return `<tr><th>${n} partie${s(n)} par jour</th><td><b>${entier(e)}</b> ${echapper(r.monnaie.pluriel)}</td>${m ? `<td>${m.prix ? `${dec(e / m.prix, 1)} « ${echapper(m.nom)} »` : '—'}</td><td>${e > 0 && m ? `${entier(7 * e / m.prix)} par semaine` : '—'}</td>` : ''}</tr>`;
    }).join('');
    return `<p class="titre-analyse">Ce que gagne un joueur qui remporte la moitié de ses parties</p>
      <table class="tableau-gains"><thead><tr><th></th><th>Par jour</th>${m ? `<th>Paquets « ${echapper(m.nom)} »</th><th></th>` : ''}</tr></thead><tbody>${lignes}</tbody></table>`;
  }

  function sectionCadeau(): string {
    const options = (choisi: string) => brouillon.paquets.map((p) => `<option value="${echapper(p.id)}"${p.id === choisi ? ' selected' : ''}>${echapper(p.nom || p.id)}${p.divinite ? ' (divinité choisie à l\'ouverture)' : ''}</option>`).join('');
    return `<div class="liste-cadeau">${brouillon.cadeau_depart.map((c, i) => `<div class="ligne-cadeau">
        ${champNombre(`data-cadeau="${i}" data-cle="nombre" aria-label="Nombre de paquets"`, c.nombre, false, { min: 1, max: 99, classe: 'nombre-cadeau' })}
        <span>×</span><select data-cadeau="${i}" data-cle="paquet" aria-label="Paquet offert">${options(c.paquet)}</select>
        <button type="button" class="nav" data-action="paquets-cadeau-retirer" data-i="${i}" aria-label="Retirer">${ICONES.moins}</button></div>`).join('') || '<p class="meta">Aucun paquet offert.</p>'}
      <button type="button" class="bouton" data-action="paquets-cadeau-ajouter">${ICONES.plus} Offrir un autre paquet</button></div>`;
  }

  function sectionSimulateur(): string {
    const t = brouillon.paquets.find((p) => p.id === sim.paquet) ?? brouillon.paquets[0]!;
    sim.paquet = t.id;
    const ok = !erreurs().length;
    return `<div class="reglages-sim">
        <label class="choix">Paquet acheté <select data-sim="paquet">${brouillon.paquets.map((p) => `<option value="${echapper(p.id)}"${p.id === t.id ? ' selected' : ''}>${echapper(p.nom || p.id)}</option>`).join('')}</select></label>
        ${t.divinite ? `<label class="choix">Divinité <select data-sim="divinite">${DIVINITES_PAQUET.map((d) => `<option value="${d}"${d === sim.divinite ? ' selected' : ''}>${NOMS_DECKS[d]}</option>`).join('')}</select></label>` : ''}
        <label class="choix">Deck de départ <select data-sim="deck">${DECKS_DEPART.map((d) => `<option value="${echapper(d.id)}"${d.id === sim.deck ? ' selected' : ''}>${echapper(d.nom)}</option>`).join('')}</select></label>
        <label class="choix">Joueurs simulés <select data-sim="joueurs">${[20, 100, 300].map((n) => `<option value="${n}"${n === sim.joueurs ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
        <label class="choix">Parties par jour ${champNombre('data-sim="parties" aria-label="Parties par jour"', sim.parties, false, { min: 1, max: 50, classe: 'nombre-cadeau' })}</label>
      </div>
      <div class="actions">
        <button type="button" class="bouton principal" data-action="paquets-simuler"${ok && !calcul ? '' : ' disabled'}>${calcul ? `Simulation… ${calcul.fait} / ${calcul.joueurs}` : 'Lancer la simulation'}</button>
        ${calcul ? '<button type="button" class="bouton" data-action="paquets-arreter">Arrêter</button>' : ''}
        <button type="button" class="bouton" data-action="paquets-essai"${ok ? '' : ' disabled'}>Ouvrir un paquet d'essai</button>
      </div>
      ${ok ? '' : '<p class="meta">Corrigez d\'abord les règles (en haut de la page).</p>'}
      <div id="p-resultat">${texteResultat()}</div>
      <div id="p-essai">${texteEssai()}</div>`;
  }

  function texteResultat(): string {
    if (!resultat) return '<p class="meta">Le simulateur fait ouvrir ce paquet, encore et encore, à des joueurs qui partent du deck de départ choisi et du cadeau de départ, et compte combien il leur en faut pour réunir une part des exemplaires jouables (3 par commune, 2 par rare, 1 par épique et par Empereur) des cartes que ce paquet peut donner. Les versions foil et full art ne comptent pas.</p>';
    const r = regles(brouillon);
    const parJour = ecusParJour(r, sim.parties);
    const cellules = PALIERS.map((_, k) => {
      const l = resultat!.paquets.map((x) => x[k]).filter((x): x is number => x !== null);
      const manque = resultat!.joueurs - l.length;
      if (!l.length) return `<td colspan="1">plus de ${entier(PLAFOND)} paquets</td>`;
      const m = mediane(l), ecus = m * resultat!.prix;
      return `<td><b>${entier(m)}</b> paquets<span class="meta">${quantile(l, 0.1) === quantile(l, 0.9) ? 'pour tous les joueurs' : `de ${entier(quantile(l, 0.1))} à ${entier(quantile(l, 0.9))}`}${manque ? ` · ${manque} joueur${s(manque)} au-delà de ${entier(PLAFOND)}` : ''}</span>
        <span>${entier(ecus)} ${echapper(r.monnaie.pluriel)}</span><span class="meta">${parJour > 0 ? `≈ ${entier(ecus / parJour)} jours à ${sim.parties} partie${s(sim.parties)} par jour` : 'aucun gain par partie'}</span></td>`;
    }).join('');
    return `<p class="titre-analyse">${resultat.cle}</p>
      <p class="meta">Au départ : ${resultat.depart} exemplaires jouables sur ${resultat.total} (${pct(resultat.depart / resultat.total)}). Médiane sur ${resultat.joueurs} joueurs ; « de … à … » : 8 joueurs sur 10.</p>
      <table class="tableau-sim"><thead><tr>${PALIERS.map((p) => `<th>${p === 1 ? 'Tout' : `${p * 100} %`}</th>`).join('')}</tr></thead><tbody><tr>${cellules}</tr></tbody></table>`;
  }

  function texteEssai(): string {
    if (!essai) return '';
    return `<div class="essai-paquet"><div class="dessin-paquet petit deck-${essai.famille}">${paquetSvg(essai.famille, essai.metal, echapper(essai.nom))}</div>
      <div class="cartes-essai">${essai.cartes.map((c) => `<button type="button" class="carte-essai" data-action="paquets-carte" data-id="${echapper(c.id)}" title="Ouvrir la fiche">
        ${ctx.dessin(c.id, '9rem') || echapper(c.id)}${c.version !== 'normale' ? `<span class="version-essai">${c.version === 'foil' ? 'Foil' : c.version === 'full_art' ? 'Full art' : 'Full art foil'}</span>` : ''}</button>`).join('')}</div></div>
      <p class="meta">Tiré pour un joueur qui n'a que le deck de départ choisi. Un clic sur une carte ouvre sa fiche.</p>`;
  }

  function rendre(): void {
    installerDessins();
    const vue = $('vue-paquets');
    const r = brouillon;
    const etat = doc ? `Modifié dans l'atelier le ${echapper(dateLisible(doc.modifie_le))}, pas encore reporté dans le jeu.` : 'Règles du jeu (data/paquets.json).';
    const ch = (a: unknown, b: unknown) => (json(a) !== json(b) ? ' change' : '');
    vue.innerHTML = `${pret ? '' : '<p class="meta attente">Les règles se lisent et se simulent ici ; elles s\'enregistrent une fois la page ouverte sur claude.ai, connecté.</p>'}
      <form id="formulaire-paquets" autocomplete="off">
      <div class="tete-paquets">
        <div><h2>Paquets et économie ${doc ? `<span class="ruban">${ICONES.plume} Modifié</span>` : ''}</h2>
          <p class="meta">Mes propositions, à régler comme vous l'entendez : chaque chiffre se change ici, et ses effets se lisent aussitôt dessous. Enregistrez, puis demandez à Claude de reporter les règles dans le jeu. ${etat}</p></div>
        <div class="barre-paquets">
          <p class="statut-fiche" id="p-statut"></p>
          <div class="actions">
            <button class="bouton principal" data-action="paquets-enregistrer" id="p-enregistrer">Enregistrer</button>
            <button type="button" class="bouton" data-action="paquets-annuler">Annuler la saisie</button>
            ${doc ? `<button type="button" class="bouton danger" data-action="paquets-effacer">${confirmer ? 'Confirmer : revenir aux règles du jeu' : 'Revenir aux règles du jeu'}</button>` : ''}
          </div>
          <ul class="erreurs-paquets" id="p-erreurs"></ul>
        </div>
      </div>

      <section class="section-paquets"><h3>Types de paquets <b>${r.paquets.length}</b></h3>
        <p class="meta">Chaque carte d'un paquet tire d'abord sa rareté (ces chances), puis une carte de cette rareté parmi celles que le paquet peut donner, toutes à égalité (un Empereur compte comme une épique). Un paquet de divinité ne donne que les cartes et les Empereurs de la divinité choisie. Les cartes Récompense ne sortent jamais.</p>
        <div class="liste-paquets">${r.paquets.map(plaqueType).join('')}</div>
        <button type="button" class="bouton" data-action="paquets-ajouter">${ICONES.plus} Nouveau type de paquet</button>
      </section>

      <section class="section-paquets"><h3>Versions foil et full art</h3>
        <p class="meta">Chance, pour chaque carte tirée, de sortir dans cette version. Une carte normale dont on a déjà tous les exemplaires jouables arrive à la place dans la version suivante qui manque (foil, puis full art, puis full art foil), comme le veut la collection ; au-delà, elle ne s'obtient plus. Les visuels viendront avec votre mise à jour « spécial, foil et full art ».</p>
        <div class="saisie-gains">
          ${([['foil', 'Foil'], ['full_art', 'Full art'], ['full_art_foil', 'Full art foil']] as const).map(([k, nom]) => `<label class="champ-gain${ch(r.versions[k], DU_JEU.versions[k])}"><span class="etiquette">${nom}</span>
            ${champNombre(`data-version="${k}" aria-label="${nom} (%)"`, r.versions[k], r.versions[k] !== DU_JEU.versions[k], { max: 100, pas: 0.05 })}<span class="meta">% des cartes${r.versions[k] > 0 ? ` · 1 sur ${entier(100 / r.versions[k])}` : ''}</span></label>`).join('')}
        </div>
      </section>

      <section class="section-paquets"><h3>Protection contre les doublons</h3>
        <div class="choix-protection">${PROTECTIONS.map((p) => `<label class="option-protection${r.protection === p.id ? ' choisie' : ''}${p.id === r.protection && r.protection !== DU_JEU.protection ? ' change' : ''}">
          <input type="radio" name="protection" value="${p.id}"${r.protection === p.id ? ' checked' : ''}><b>${p.nom}</b><span class="meta">${p.aide}</span></label>`).join('')}</div>
      </section>

      <section class="section-paquets"><h3>Gains des parties en ligne</h3>
        <p class="meta">Écus gagnés à la fin d'une partie en ligne entre deux comptes différents, hors bac à sable. Le jour se compte à l'heure de Paris. « Jouer seul » ne rapporte rien.</p>
        ${sectionGains()}
      </section>

      <section class="section-paquets"><h3>Monnaie et cadeau de départ</h3>
        <div class="saisie-gains">
          <label class="champ-gain${ch(r.monnaie.singulier, DU_JEU.monnaie.singulier)}"><span class="etiquette">Nom de la monnaie, singulier</span><input data-monnaie="singulier" maxlength="30" value="${echapper(r.monnaie.singulier)}"></label>
          <label class="champ-gain${ch(r.monnaie.pluriel, DU_JEU.monnaie.pluriel)}"><span class="etiquette">Pluriel</span><input data-monnaie="pluriel" maxlength="30" value="${echapper(r.monnaie.pluriel)}"></label>
        </div>
        <p class="meta">Paquets offerts une fois, dès que le joueur a choisi son deck de départ (ou entré le code des testeurs). Un paquet de divinité ne peut pas être offert : il faut en choisir la divinité.</p>
        ${sectionCadeau()}
      </section>

      <section class="section-paquets"><h3>Note pour Claude</h3>
        <textarea class="note-paquets${r.note.trim() ? ' change' : ''}" data-note rows="3" maxlength="4000" placeholder="Une précision, une question, une idée de paquet…">${echapper(r.note)}</textarea>
      </section>
      </form>

      <section class="section-paquets simulateur"><h3>Simulateur</h3>
        <div id="p-simulateur">${sectionSimulateur()}</div>
      </section>`;
    majIndicateurs();
  }

  /** Ce qui suit la saisie sans redessiner les champs : sommes, analyses, erreurs, état du bouton. */
  function majIndicateurs(): void {
    if (!document.getElementById('formulaire-paquets')) return;
    brouillon.paquets.forEach((t, i) => {
      for (const cle of ['taux', 'derniere_carte'] as const) {
        const el = document.getElementById(`p-somme-${cle}-${i}`);
        const x = t[cle];
        if (!el || !x) continue;
        const n = somme(x), bon = Math.abs(n - 100) < 0.001;
        el.textContent = bon ? '= 100 %' : `= ${dec(n)} % (il faut 100 %)`;
        el.classList.toggle('faux', !bon);
      }
      const a = document.getElementById(`p-analyse-${i}`);
      if (a) a.innerHTML = texteAnalyse(t);
    });
    const g = document.getElementById('p-analyse-gains');
    if (g) g.innerHTML = texteGains();
    const liste = erreurs();
    $('p-erreurs').innerHTML = liste.map((e) => `<li>${echapper(e)}</li>`).join('');
    const statut = $('p-statut');
    const bouton = $('p-enregistrer') as HTMLButtonElement;
    statut.textContent = !base ? 'Enregistrement indisponible : ouvrez la page sur claude.ai, connecté.' : enregistrement ? 'Enregistrement…'
      : liste.length ? `${liste.length} point${s(liste.length)} à corriger avant d'enregistrer.` : sale() ? 'Changements non enregistrés.' : 'Aucun changement.';
    bouton.disabled = !base || enregistrement || !!liste.length || !sale();
    const boutonSim = document.querySelector<HTMLButtonElement>('[data-action="paquets-simuler"]');
    if (boutonSim) boutonSim.disabled = !!liste.length || !!calcul;
    const boutonEssai = document.querySelector<HTMLButtonElement>('[data-action="paquets-essai"]');
    if (boutonEssai) boutonEssai.disabled = !!liste.length;
  }

  const rendreSimulateur = () => { const el = document.getElementById('p-simulateur'); if (el) el.innerHTML = sectionSimulateur(); };

  // ---------------------------------------------------------------- simulateur

  function simuler(): void {
    if (calcul || erreurs().length) return;
    const r = regles(copie(brouillon));
    const t = r.paquets.find((p) => p.id === sim.paquet)!;
    const divinite = t.divinite ? sim.divinite : null;
    const { ids, total } = cible(t, divinite);
    const deck = DECKS_DEPART.find((d) => d.id === sim.deck);
    const acc: Resultat = {
      paquets: [], joueurs: sim.joueurs, depart: 0, total, prix: t.prix,
      cle: `« ${t.nom}${divinite ? ` (${NOMS_DECKS[divinite]})` : ''} », en partant de « ${deck?.nom ?? 'rien'} »`,
    };
    const etat = { fait: 0, joueurs: sim.joueurs, arret: false };
    calcul = etat;
    resultat = null;
    rendreSimulateur();
    const departs: number[] = [];
    const unJoueur = (n: number) => {
      const hasard = alea(1000 + n);
      let c = collectionDeDepart(r, sim.deck, hasard);
      let avance = progression(c, ids);
      departs.push(avance);
      const atteint: (number | null)[] = PALIERS.map((p) => (avance >= p * total ? 0 : null));
      for (let k = 1; k <= PLAFOND && atteint.some((x) => x === null); k++) {
        c = ajouterCartes(c, tirerPaquet(r, t.id, divinite, c, hasard)).collection;
        avance = progression(c, ids);
        PALIERS.forEach((p, i) => { if (atteint[i] === null && avance >= p * total) atteint[i] = k; });
      }
      acc.paquets.push(atteint);
    };
    const tranche = () => {
      if (etat.arret) { calcul = null; rendreSimulateur(); majIndicateurs(); return; }
      const fin = performance.now() + 40;
      while (etat.fait < etat.joueurs && performance.now() < fin) unJoueur(etat.fait++);
      const b = document.querySelector<HTMLButtonElement>('[data-action="paquets-simuler"]');
      if (b) b.textContent = `Simulation… ${etat.fait} / ${etat.joueurs}`;
      if (etat.fait < etat.joueurs) { window.setTimeout(tranche, 0); return; }
      acc.depart = mediane(departs);
      resultat = acc;
      calcul = null;
      rendreSimulateur();
      majIndicateurs();
    };
    window.setTimeout(tranche, 30);
  }

  function ouvrirEssai(): void {
    if (erreurs().length) return;
    const r = regles(copie(brouillon));
    const t = r.paquets.find((p) => p.id === sim.paquet) ?? r.paquets[0]!;
    const divinite = t.divinite ? sim.divinite : null;
    const c = ajouterCartes({}, sim.deck ? deckDepart(sim.deck).cartes : []).collection;
    const cartes = tirerPaquet(r, t.id, divinite, c, Math.random);
    const famille: Famille = divinite ?? 'universelles';
    essai = { nom: divinite ? t.nom.replace('divinité', NOMS_DECKS[divinite]) : t.nom, cartes, famille, metal: metalPaquet(t) };
    const el = document.getElementById('p-essai');
    if (el) el.innerHTML = texteEssai();
  }

  // ---------------------------------------------------------------- enregistrement

  async function enregistrer(): Promise<void> {
    if (!base || enregistrement || !sale() || erreurs().length) return;
    const d = copie(brouillon);
    d.note = d.note.trim();
    for (const p of d.paquets) { p.nom = p.nom.trim(); p.description = p.description.trim(); }
    d.monnaie = { singulier: d.monnaie.singulier.trim(), pluriel: d.monnaie.pluriel.trim() };
    if (!differentDuJeu(d)) { await effacer(true); return; }
    d.modifie_le = new Date().toISOString();
    enregistrement = true;
    majIndicateurs();
    try {
      await base.collection('paquets').doc(ID_DOC).set(d);
      doc = d;
      brouillon = copie(d);
      ctx.notifier('Règles des paquets enregistrées.');
      rendre();
      ctx.apresChangement();
    } catch (err) {
      ctx.notifier(`Enregistrement refusé : ${(err as Error).message ?? err}`);
    } finally {
      enregistrement = false;
      majIndicateurs();
    }
  }

  async function effacer(sansConfirmer = false): Promise<void> {
    if (!base) return;
    if (!doc) { brouillon = vierge(); rendre(); return; }
    if (!sansConfirmer && !confirmer) { confirmer = true; rendre(); return; }
    try {
      await base.collection('paquets').doc(ID_DOC).delete();
      doc = null; confirmer = false;
      brouillon = vierge();
      ctx.notifier('Retour aux règles du jeu.');
      rendre();
      ctx.apresChangement();
    } catch (err) {
      ctx.notifier(`Refusé : ${(err as Error).message ?? err}`);
    }
  }

  // ---------------------------------------------------------------- événements

  const vue = $('vue-paquets');
  vue.addEventListener('click', (ev) => {
    const el = (ev.target as HTMLElement).closest<HTMLElement>('[data-action^="paquets-"]');
    if (!el) return;
    const i = Number(el.dataset.i);
    switch (el.dataset.action) {
      case 'paquets-enregistrer': ev.preventDefault(); void enregistrer(); break;
      case 'paquets-annuler': brouillon = copie(reference()); confirmer = false; rendre(); break;
      case 'paquets-effacer': void effacer(); break;
      case 'paquets-ajouter': {
        let id = 'nouveau', n = 2;
        while (brouillon.paquets.some((p) => p.id === id)) id = `nouveau-${n++}`;
        brouillon.paquets.push({ id, nom: 'Nouveau paquet', description: '', prix: 100, cartes: 5, divinite: false, taux: { ...brouillon.paquets[0]!.taux }, derniere_carte: null });
        rendre();
        break;
      }
      case 'paquets-retirer': {
        if (brouillon.paquets.length <= 1) break;
        const [parti] = brouillon.paquets.splice(i, 1);
        brouillon.cadeau_depart = brouillon.cadeau_depart.filter((c) => c.paquet !== parti?.id);
        rendre();
        break;
      }
      case 'paquets-cadeau-ajouter': brouillon.cadeau_depart.push({ paquet: brouillon.paquets.find((p) => !p.divinite)?.id ?? brouillon.paquets[0]!.id, nombre: 1 }); rendre(); break;
      case 'paquets-cadeau-retirer': brouillon.cadeau_depart.splice(i, 1); rendre(); break;
      case 'paquets-simuler': simuler(); break;
      case 'paquets-arreter': if (calcul) calcul.arret = true; break;
      case 'paquets-essai': ouvrirEssai(); break;
      case 'paquets-carte': ctx.ouvrirCarte(el.dataset.id!); break;
    }
  });

  const jeu = (id: string) => DU_JEU.paquets.find((p) => p.id === id);
  /** Le champ qui diffère des règles du jeu est cerné d'or, comme dans la fiche d'une carte (sans redessiner la page). */
  function marquer(el: HTMLElement, valeur: unknown, duJeu: unknown): void {
    if (duJeu === undefined) return;
    const change = json(valeur) !== json(duJeu);
    el.classList.toggle('change', change);
    el.closest('.champ-gain, .champ:not(.large)')?.classList.toggle('change', change);
  }

  /** La saisie : chaque champ écrit dans le brouillon ; seuls les choix qui changent la forme de la page la redessinent. */
  function saisir(el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement): void {
    const d = el.dataset;
    const num = () => { const n = Number(el.value.replace(',', '.')); return el.value.trim() !== '' && Number.isFinite(n) ? n : null; };
    let redessiner = false;
    if (d.p !== undefined && d.cle) {
      const t = brouillon.paquets[Number(d.p)];
      if (!t) return;
      if (d.cle === 'nom' || d.cle === 'description') { t[d.cle] = el.value; const des = document.getElementById(`p-dessin-${d.p}`); if (des && d.cle === 'nom') des.innerHTML = paquetSvg(t.divinite ? 'hera' : 'universelles', metalPaquet(t), echapper(t.nom || '…')); }
      else if (d.cle === 'id') {
        const ancien = t.id;
        t.id = el.value.trim().toLowerCase();
        for (const c of brouillon.cadeau_depart) if (c.paquet === ancien) c.paquet = t.id;
        if (sim.paquet === ancien) sim.paquet = t.id;
      } else if (d.cle === 'prix' || d.cle === 'cartes') { const n = num(); if (n !== null) t[d.cle] = Math.round(n); marquer(el, t[d.cle], jeu(t.id)?.[d.cle]); }
      else if (d.cle === 'divinite') { t.divinite = (el as HTMLInputElement).checked; redessiner = true; }
      else if (d.cle === 'garantie') { t.derniere_carte = (el as HTMLInputElement).checked ? { Commun: 0, Rare: 85, Épique: 15 } : null; redessiner = true; }
      else if ((d.cle === 'taux' || d.cle === 'derniere_carte') && d.rarete) {
        const n = num(), x = t[d.cle], r = d.rarete as Rarete;
        if (n !== null && x) x[r] = n;
        const a = jeu(t.id)?.[d.cle];
        if (x && a) marquer(el, x[r], a[r]);
      }
    } else if (d.gain) { const k = d.gain as keyof ReglesPaquets['gains'], n = num(); if (n !== null) brouillon.gains[k] = Math.round(n); marquer(el, brouillon.gains[k], DU_JEU.gains[k]); }
    else if (d.version) { const k = d.version as keyof ReglesPaquets['versions'], n = num(); if (n !== null) brouillon.versions[k] = n; marquer(el, brouillon.versions[k], DU_JEU.versions[k]); }
    else if (d.monnaie) { const k = d.monnaie as 'singulier' | 'pluriel'; brouillon.monnaie[k] = el.value; marquer(el, el.value, DU_JEU.monnaie[k]); }
    else if (d.note !== undefined) brouillon.note = el.value;
    else if (d.cadeau !== undefined) {
      const c = brouillon.cadeau_depart[Number(d.cadeau)];
      if (!c) return;
      if (d.cle === 'paquet') c.paquet = el.value; else { const n = num(); if (n !== null) c.nombre = Math.round(n); }
    } else if ((el as HTMLInputElement).name === 'protection') { brouillon.protection = el.value as Protection; redessiner = true; }
    else if (d.sim) {
      if (d.sim === 'paquet') { sim.paquet = el.value; essai = null; resultat = null; rendreSimulateur(); }
      else if (d.sim === 'divinite') { sim.divinite = el.value as Deck; resultat = null; rendreSimulateur(); }
      else if (d.sim === 'deck') { sim.deck = el.value; resultat = null; rendreSimulateur(); }
      else if (d.sim === 'joueurs') sim.joueurs = Number(el.value) || 100;
      else if (d.sim === 'parties') { const n = num(); if (n !== null) { sim.parties = Math.max(1, Math.min(50, Math.round(n))); const r = document.getElementById('p-resultat'); if (r) r.innerHTML = texteResultat(); } }
      majIndicateurs();
      return;
    } else return;
    confirmer = false;
    if (redessiner) { const y = window.scrollY; rendre(); window.scrollTo({ top: y }); } else majIndicateurs();
  }
  vue.addEventListener('input', (ev) => { const el = ev.target as HTMLInputElement; if (el.type !== 'checkbox' && el.type !== 'radio' && el.tagName !== 'SELECT') saisir(el); });
  // Cases à cocher, boutons radio et listes : leur choix ne se lit qu'une fois, par « change ».
  vue.addEventListener('change', (ev) => { const el = ev.target as HTMLInputElement; if (el.type === 'checkbox' || el.type === 'radio' || el.tagName === 'SELECT') saisir(el); });
  vue.addEventListener('submit', (ev) => { ev.preventDefault(); void enregistrer(); });
  vue.addEventListener('keydown', (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') { ev.preventDefault(); void enregistrer(); }
  });

  /** Ce que les règles enregistrées changent, pour le résumé des modifications. */
  function lignes(d: Doc): string[] {
    const l: string[] = [];
    const nomType = (t: TypePaquet) => `« ${t.nom} » (${t.id})`;
    const tx = (t: Taux | null) => (t ? RARETES.map((r) => `${LIBELLE_RARETE[r]} ${t[r]} %`).join(', ') : 'comme les autres');
    if (json(d.monnaie) !== json(DU_JEU.monnaie)) l.push(`Monnaie : ${DU_JEU.monnaie.singulier} / ${DU_JEU.monnaie.pluriel} → ${d.monnaie.singulier} / ${d.monnaie.pluriel}`);
    for (const t of d.paquets) {
      const a = DU_JEU.paquets.find((p) => p.id === t.id);
      if (!a) { l.push(`Nouveau paquet ${nomType(t)} : ${t.prix} écus, ${t.cartes} cartes${t.divinite ? ', d\'une divinité' : ''}, chances ${tx(t.taux)}, dernière carte ${tx(t.derniere_carte)}${t.description ? ` ; « ${t.description} »` : ''}`); continue; }
      if (t.nom !== a.nom) l.push(`Paquet ${a.id} : nom « ${a.nom} » → « ${t.nom} »`);
      if (t.description !== a.description) l.push(`${nomType(t)} : description → « ${t.description} »`);
      if (t.prix !== a.prix) l.push(`${nomType(t)} : prix ${a.prix} → ${t.prix}`);
      if (t.cartes !== a.cartes) l.push(`${nomType(t)} : ${a.cartes} → ${t.cartes} cartes`);
      if (t.divinite !== a.divinite) l.push(`${nomType(t)} : ${t.divinite ? 'devient un paquet de divinité' : 'n\'est plus un paquet de divinité'}`);
      if (json(t.taux) !== json(a.taux)) l.push(`${nomType(t)} : chances ${tx(a.taux)} → ${tx(t.taux)}`);
      if (json(t.derniere_carte) !== json(a.derniere_carte)) l.push(`${nomType(t)} : dernière carte ${tx(a.derniere_carte)} → ${tx(t.derniere_carte)}`);
    }
    for (const a of DU_JEU.paquets) if (!d.paquets.some((p) => p.id === a.id)) l.push(`Paquet retiré : ${nomType(a)}`);
    for (const k of ['foil', 'full_art', 'full_art_foil'] as const) if (d.versions[k] !== DU_JEU.versions[k]) l.push(`Version ${k.replace(/_/g, ' ')} : ${DU_JEU.versions[k]} % → ${d.versions[k]} %`);
    if (d.protection !== DU_JEU.protection) l.push(`Protection : ${DU_JEU.protection} → ${d.protection}`);
    for (const g of GAINS) if (d.gains[g.cle] !== DU_JEU.gains[g.cle]) l.push(`${g.nom} : ${DU_JEU.gains[g.cle]} → ${d.gains[g.cle]}`);
    const cadeau = (c: ReglesPaquets['cadeau_depart']) => c.map((x) => `${x.nombre} × ${x.paquet}`).join(', ') || 'rien';
    if (json(d.cadeau_depart) !== json(DU_JEU.cadeau_depart)) l.push(`Cadeau de départ : ${cadeau(DU_JEU.cadeau_depart)} → ${cadeau(d.cadeau_depart)}`);
    if (d.note.trim()) l.push(`Note : ${d.note.trim()}`);
    return l.length ? l : ['Aucun changement par rapport au jeu.'];
  }

  return {
    /** Les règles enregistrées et pas encore reportées, ou null. */
    modifie: () => doc,
    lignes,
    rafraichir(): void { if (!document.getElementById('formulaire-paquets')) rendre(); },
    /** Toujours vrai : les changements non enregistrés restent dans la page, l'onglet peut se quitter. */
    fermer: () => true,
    brancher(b: Base): void {
      base = b;
      b.collection('paquets').onSnapshot((snap) => {
        const intact = !sale();
        pret = true;
        const brut = snap.docs.find((x) => x.id === ID_DOC);
        const d = brut ? normaliser(brut.data()) : null;
        // Un document déjà reporté dans data/paquets.json ne compte plus, tant que Julian ne remodifie pas les règles.
        doc = d && !(d.modifie_le && donnees.reportees[`paquets/${ID_DOC}`] === d.modifie_le) ? d : null;
        if (intact) brouillon = copie(reference());
        if (document.body.dataset.onglet === 'paquets') { const y = window.scrollY; rendre(); window.scrollTo({ top: y }); }
        ctx.apresChangement();
      }, () => { pret = false; if (document.body.dataset.onglet === 'paquets') rendre(); });
    },
  };
}
