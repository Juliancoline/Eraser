// Onglet « Mots-clés et effets » de l'atelier (demande de Julian du 12/12/2026) : les mots-clés et les effets
// spéciaux du plateau (case infectée, case détruite, pièges Bombe et Baril, déplacement forcé, fatigue), tels qu'ils
// sont dans data/lexique.json : règle complète (livret « Règles du jeu »), rappel court (infobulles du jeu), valeurs
// lues par le moteur, et les cartes qui en parlent. Une entrée modifiée ou créée ici est un document de la collection
// « lexique » de la base de l'artefact ; Claude le reporte dans data/lexique.json (outils/atelier/appliquer.ts --lexique).

import { ajusterTextes, echapper } from '../../src/interface/carte.ts';
import { iconeMotCle, MARQUE_INFECTION, MARQUE_PIEGE, MOTS_CLES } from '../../src/interface/dessin.ts';
import { LEXIQUE } from '../../src/moteur/lexique.ts';
import type { MotCle } from '../../src/moteur/types.ts';
import type { Base } from './quetes.ts';

/** Ce que l'onglet lit d'une carte de l'atelier (modifications en attente comprises). */
export interface CarteLexique { id: string; nom: string; famille: string; effet: string; motsCles: string[]; jeton: boolean }
export interface ContexteLexique {
  cartes(): CarteLexique[];
  ouvrirCarte(id: string): void;
  notifier(texte: string): void;
  apresChangement(): void;
}

type Genre = 'mot-cle' | 'effet';
type Valeurs = Record<string, number | boolean>;
export interface EntreeLexique {
  /** Id du document : « mot-cle-vol », « effet-piege-bombe ». */
  id: string; genre: Genre;
  /** Nom du mot-clé ou id de l'effet dans data/lexique.json ; '' pour une entrée créée dans l'atelier. */
  cle: string;
  nom: string; famille: string; regle: string; rappel: string; valeurs: Valeurs;
  /** Expression qui trouve les cartes qui en parlent (effets). */
  motif: string;
  note: string; modifie_le: string; nouveau: boolean;
}

const TEXTES = ['nom', 'famille', 'regle', 'rappel', 'motif', 'note'] as const;
/** Libellé de chaque valeur chiffrée que le moteur lit. */
const LIBELLES_VALEURS: Record<string, string> = { degats: 'Dégâts', infecter: 'Infecte la case', degats_par_case: 'Dégâts par case non parcourue', reduction_pion_derriere: 'En moins pour le pion derrière' };

const trait = (chemin: string) => `<svg class="icone-trait" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="${chemin}"/></svg>`;
const ICONES = {
  plus: trait('M8 3v10M3 8h10'),
  plume: trait('M13.5 2.5C8.6 2.6 5.1 5.5 4.2 9.8l2 2c4.3-.9 7.2-4.4 7.3-9.3ZM2.5 13.5l6-6'),
  bulle: trait('M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2Z'),
  /** Déplacement forcé : deux flèches opposées. */
  pousser: trait('M2 5.5h10M9.5 3l2.5 2.5L9.5 8M14 10.5H4M6.5 8 4 10.5 6.5 13'),
  /** Fatigue : un sablier. */
  sablier: trait('M4 2.5h8M4 13.5h8M5 2.5c0 3 6 3.5 6 5.5s-6 2.5-6 5.5M11 2.5c0 3-6 3.5-6 5.5s6 2.5 6 5.5'),
};

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const json = (v: unknown) => JSON.stringify(v ?? null);
const copie = <T>(v: T): T => structuredClone(v);
const sansAccent = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const versId = (t: string) => sansAccent(t).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const texte = (v: unknown) => (typeof v === 'string' ? v : '');
const s = (n: number) => (n > 1 ? 's' : '');
const majuscule = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const dateLisible = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }); };

/** Les entrées de data/lexique.json, dans l'ordre du fichier : les mots-clés (ordre du d12), puis les effets. */
const DU_JEU: EntreeLexique[] = [
  ...LEXIQUE.mots_cles.map((m) => ({
    id: `mot-cle-${versId(m.nom)}`, genre: 'mot-cle' as const, cle: m.nom, nom: m.nom, famille: 'Mot-clé', regle: m.regle, rappel: m.rappel,
    valeurs: {}, motif: '', note: '', modifie_le: '', nouveau: false,
  })),
  ...LEXIQUE.effets.map((x) => ({
    id: `effet-${x.id}`, genre: 'effet' as const, cle: x.id, nom: x.nom, famille: x.famille, regle: x.regle, rappel: x.rappel,
    valeurs: { ...(x.valeurs ?? {}) }, motif: x.motif ?? '', note: '', modifie_le: '', nouveau: false,
  })),
];

const vierge = (genre: Genre): EntreeLexique => ({
  id: '', genre, cle: '', nom: '', famille: genre === 'mot-cle' ? 'Mot-clé' : 'Plateau', regle: '', rappel: '', valeurs: {}, motif: '', note: '', modifie_le: '', nouveau: true,
});

/** Une entrée lue dans la base, remise en forme : ce sont des données, jamais du code ni du HTML. */
function normaliser(id: string, d: unknown): EntreeLexique | null {
  const o = (d && typeof d === 'object' ? d : {}) as Record<string, unknown>;
  const genre: Genre = o.genre === 'effet' ? 'effet' : 'mot-cle';
  const valeurs: Valeurs = {};
  if (o.valeurs && typeof o.valeurs === 'object') {
    for (const [k, v] of Object.entries(o.valeurs as Record<string, unknown>)) {
      if (typeof v === 'boolean') valeurs[k] = v;
      else if (typeof v === 'number' && Number.isFinite(v)) valeurs[k] = Math.max(0, Math.min(99, Math.round(v)));
    }
  }
  const e: EntreeLexique = {
    id, genre, cle: texte(o.cle), nom: texte(o.nom), famille: texte(o.famille), regle: texte(o.regle), rappel: texte(o.rappel),
    valeurs, motif: texte(o.motif), note: texte(o.note), modifie_le: texte(o.modifie_le), nouveau: o.nouveau === true,
  };
  return e.nom ? e : null;
}

/** Les cartes qui emploient un mot-clé (dans leur texte, ou parmi les mots-clés d'un jeton), ou qui parlent d'un effet. */
function emplois(e: EntreeLexique, cartes: CarteLexique[]): CarteLexique[] {
  if (e.genre === 'mot-cle') {
    const nom = e.cle || e.nom;
    if (!nom) return [];
    const re = new RegExp(`(^|[^\\wÀ-ÿ])${nom.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s')}(?![\\wÀ-ÿ])`);
    return cartes.filter((c) => re.test(c.effet) || c.motsCles.includes(nom));
  }
  if (!e.motif) return [];
  let re: RegExp;
  try { re = new RegExp(e.motif, 'i'); } catch { return []; }
  return cartes.filter((c) => re.test(c.effet));
}

/** Les nombres d'une valeur que le texte devrait citer (« 3 dégâts ») : ceux qu'on n'y trouve pas sont signalés. */
function nombresAbsents(e: EntreeLexique): string[] {
  return Object.entries(e.valeurs).filter(([, v]) => typeof v === 'number')
    .filter(([, v]) => !new RegExp(`(^|\\D)${v}(\\D|$)`).test(`${e.regle} ${e.rappel}`))
    .map(([k, v]) => `${LIBELLES_VALEURS[k] ?? k} ${v}`);
}

export function installerLexique(ctx: ContexteLexique, donnees: { reportees: Record<string, string> }) {
  let docs = new Map<string, EntreeLexique>();
  let base: Base | null = null;
  let pret = false;
  /** Entrée ouverte : son id, '' pour une entrée pas encore enregistrée, null si aucune. */
  let ouvert: string | null = null;
  let brouillon: EntreeLexique | null = null;
  let enregistrement = false;
  let confirmer: 'effacer' | null = null;
  let alerte = false;

  const deDonnees = (id: string) => DU_JEU.find((e) => e.id === id);
  const effectif = (id: string) => docs.get(id) ?? deDonnees(id);
  const liste = (genre: Genre): EntreeLexique[] => [
    ...DU_JEU.filter((e) => e.genre === genre).map((e) => docs.get(e.id) ?? e),
    ...[...docs.values()].filter((d) => d.genre === genre && !deDonnees(d.id)).sort((a, b) => a.nom.localeCompare(b.nom, 'fr')),
  ];
  const reference = () => (ouvert ? effectif(ouvert) ?? vierge(brouillon?.genre ?? 'mot-cle') : vierge(brouillon?.genre ?? 'mot-cle'));
  const sale = () => !!brouillon && json({ ...brouillon, modifie_le: '' }) !== json({ ...reference(), modifie_le: '' });

  /** Vignette d'une entrée : l'icône du mot-clé, ou une case du plateau avec sa marque. */
  function vignette(e: EntreeLexique): string {
    if (e.genre === 'mot-cle') {
      const k = (e.cle || e.nom) as MotCle;
      return `<span class="vignette-lexique medaillon">${(MOTS_CLES as string[]).includes(k) ? iconeMotCle(k, 'ebene') : `<b>${echapper(e.nom.charAt(0) || '?')}</b>`}</span>`;
    }
    const cle = e.cle || '';
    const marque = cle === 'case-infectee' ? MARQUE_INFECTION
      : cle.startsWith('piege') ? MARQUE_PIEGE
      : cle === 'deplacement-force' ? ICONES.pousser
      : cle === 'fatigue' ? ICONES.sablier
      : '';
    const classe = cle === 'case-infectee' ? ' infectee' : cle === 'case-detruite' ? ' detruite' : cle.startsWith('piege') ? ' piege' : '';
    return `<span class="vignette-lexique case-lexique${classe}">${marque}</span>`;
  }

  /** L'infobulle du jeu, telle que le joueur la lira au survol. */
  const infobulle = (e: EntreeLexique) => `${e.nom || '…'} : ${e.rappel ? `${majuscule(e.rappel.trim().replace(/\.$/, ''))}.` : '…'}`;

  function valeursLisibles(e: EntreeLexique): string {
    const l = Object.entries(e.valeurs);
    if (!l.length) return '';
    return `<p class="valeurs-lexique">${l.map(([k, v]) => `<span><span>${echapper(LIBELLES_VALEURS[k] ?? k)}</span> <b>${typeof v === 'boolean' ? (v ? 'oui' : 'non') : v}</b></span>`).join('')}</p>`;
  }

  function puces(e: EntreeLexique): string {
    const l = emplois(e, ctx.cartes());
    if (!l.length) return `<p class="emplois-lexique meta">${e.genre === 'mot-cle' || e.motif ? 'Aucune carte n\'en parle.' : 'Règle générale : aucune carte particulière.'}</p>`;
    const max = 14;
    return `<div class="emplois-lexique"><span class="meta">${l.length} carte${s(l.length)} ${e.genre === 'mot-cle' ? `l'emploie${l.length > 1 ? 'nt' : ''}` : `en parle${l.length > 1 ? 'nt' : ''}`} :</span>
      ${l.slice(0, max).map((c) => `<button class="puce-carte deck-${echapper(c.famille)}" data-action="lexique-carte" data-id="${echapper(c.id)}" title="Ouvrir la fiche">${echapper(c.nom)}</button>`).join('')}${l.length > max ? `<span class="meta">et ${l.length - max} autre${s(l.length - max)}</span>` : ''}</div>`;
  }

  function plaque(e: EntreeLexique, rang: number): string {
    const doc = docs.get(e.id);
    const ruban = !doc ? '' : e.nouveau ? `<span class="ruban nouvelle">${ICONES.plus} Nouveau</span>` : `<span class="ruban">${ICONES.plume} Modifié</span>`;
    const absents = nombresAbsents(e);
    return `<article class="plaque-lexique${doc ? ' modifiee' : ''}" data-action="lexique-ouvrir" data-id="${echapper(e.id)}" role="button" tabindex="0" title="Modifier">
      ${ruban}
      <header>${vignette(e)}<div><h3>${echapper(e.nom || '(sans nom)')}</h3>
        <span class="meta">${e.genre === 'mot-cle' ? (e.nouveau ? 'mot-clé à implémenter' : (rang < 12 ? `d12 : ${rang + 1}` : 'hors du d12')) : echapper(e.famille)}${e.nouveau ? ' · créé dans l\'atelier' : ''}</span></div></header>
      <p class="regle-lexique">${echapper(e.regle || 'Règle à écrire.')}</p>
      <p class="bulle-lexique" title="Infobulle du jeu">${ICONES.bulle}<span>${echapper(infobulle(e))}</span></p>
      ${valeursLisibles(e)}
      ${absents.length ? `<p class="avertissement-lexique">Le texte ne cite pas : ${echapper(absents.join(', '))}.</p>` : ''}
      ${puces(e)}
    </article>`;
  }

  function rendreListe(): void {
    const vue = $('vue-lexique');
    const section = (genre: Genre, titre: string, aide: string, bouton: string) => {
      const l = liste(genre);
      return `<section class="section-lexique" aria-labelledby="titre-${genre}">
        <div class="tete-quetes"><div><h2 id="titre-${genre}">${titre} <b>${l.length}</b></h2><p class="meta">${aide}</p></div>
          <button class="bouton" data-action="lexique-nouveau" data-genre="${genre}"${pret ? '' : ' disabled'}>${ICONES.plus} ${bouton}</button></div>
        <div class="liste-lexique">${l.map((e, i) => plaque(e, i)).join('')}</div>
      </section>`;
    };
    vue.innerHTML = `${pret ? '' : '<p class="meta attente">Les règles se lisent ici ; elles s\'enregistrent une fois la page ouverte sur claude.ai, connecté.</p>'}
      ${section('mot-cle', 'Mots-clés', 'La règle complète va dans le livret « Règles du jeu » ; le rappel court, dans l\'infobulle qui s\'affiche au survol d\'un mot-clé. L\'ordre est celui du d12 (mot-clé aléatoire).', 'Nouveau mot-clé')}
      ${section('effet', 'Effets spéciaux du plateau', 'Cases infectées, cases détruites, pièges, déplacements forcés, fatigue : leur règle (glossaire du livret), leur rappel (infobulle d\'une case du plateau) et leurs valeurs, que le moteur applique telles quelles.', 'Nouvel effet spécial')}
      <div id="fiche-lexique"></div>`;
    rendreFiche();
  }

  // ---------------------------------------------------------------- une entrée ouverte

  function rendreFiche(): void {
    const boite = document.getElementById('fiche-lexique');
    if (!boite) return;
    if (!brouillon) { boite.innerHTML = ''; boite.className = ''; return; }
    const e = brouillon;
    const doc = e.id ? docs.get(e.id) : undefined;
    const avant = e.id ? deDonnees(e.id) : undefined;
    const champ = (cle: (typeof TEXTES)[number], libelle: string, lignes: number, aide = '') => `<div class="champ large${avant && json(e[cle]) !== json(avant[cle]) ? ' change' : ''}"><label class="etiquette" for="l-${cle}">${libelle}</label>
      ${lignes > 1 ? `<textarea id="l-${cle}" data-l="${cle}" rows="${lignes}"></textarea>` : `<input id="l-${cle}" data-l="${cle}" maxlength="200" autocomplete="off">`}${aide ? `<span class="aide">${aide}</span>` : ''}</div>`;
    const valeurs = Object.entries(e.valeurs).map(([k, v]) => `<div class="champ${avant && json(v) !== json(avant.valeurs[k]) ? ' change' : ''}"><label class="etiquette" for="l-v-${k}">${echapper(LIBELLES_VALEURS[k] ?? k)}${avant ? ` <span class="meta">(jeu : ${typeof avant.valeurs[k] === 'boolean' ? (avant.valeurs[k] ? 'oui' : 'non') : avant.valeurs[k]})</span>` : ''}</label>
      ${typeof v === 'boolean' ? `<label class="case-a-cocher"><input type="checkbox" id="l-v-${k}" data-valeur="${k}"${v ? ' checked' : ''}> oui</label>` : `<input type="number" id="l-v-${k}" data-valeur="${k}" min="0" max="99" step="1" value="${v}">`}</div>`).join('');
    const renomme = avant && e.nom.trim() !== avant.nom;
    const nb = emplois(e, ctx.cartes()).length;
    boite.className = 'resume';
    boite.innerHTML = `<form class="boite fiche-lexique" id="formulaire-lexique" autocomplete="off" role="dialog" aria-labelledby="titre-fiche-lexique">
      <div class="tete-resume"><h2 id="titre-fiche-lexique">${vignette(e)} ${echapper(e.nom.trim() || (e.genre === 'mot-cle' ? 'Nouveau mot-clé' : 'Nouvel effet spécial'))}</h2>
        <button type="button" class="nav" data-action="lexique-fermer" aria-label="Fermer"><svg class="icone-trait" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button></div>
      <p class="meta">${avant ? `${e.genre === 'mot-cle' ? 'Mot-clé' : 'Effet spécial'} du jeu` : 'Créé dans l\'atelier : Claude l\'ajoutera au moteur au report'}${doc ? ` · modifié le ${echapper(dateLisible(doc.modifie_le))}` : ''}</p>
      <div class="formulaire">
        ${champ('nom', 'Nom', 1, renomme && nb ? `Renommer change aussi le texte des ${nb} carte${s(nb)} qui ${e.genre === 'mot-cle' ? 'l\'emploient' : 'en parlent'} : Claude les réécrira au report.` : '')}
        ${e.genre === 'effet' ? champ('famille', 'Famille (Case, Piège, Déplacement…)', 1) : ''}
        ${champ('regle', 'Règle complète (livret « Règles du jeu »)', 4)}
        ${champ('rappel', 'Rappel court (infobulle du jeu)', 1, 'Une phrase sans point final ; le jeu ajoute le nom devant et la majuscule.')}
        <p class="champ large apercu-bulle"><span class="etiquette">Aperçu de l'infobulle</span><span class="bulle-lexique">${ICONES.bulle}<span id="l-apercu"></span></span></p>
        ${valeurs ? `<div class="champ large"><span class="etiquette">Valeurs appliquées par le moteur</span><div class="valeurs-saisie">${valeurs}</div><span class="aide" id="l-absents"></span></div>` : ''}
        ${e.genre === 'effet' ? champ('motif', 'Mots qui le désignent dans le texte des cartes (pour trouver les cartes ; « | » sépare les variantes)', 1) : ''}
        ${champ('note', avant ? 'Note pour Claude (ce que la règle doit changer dans le jeu, une question…)' : 'Note pour Claude (comment le jeu doit le jouer, quelles cartes l\'emploient…)', 3)}
      </div>
      ${alerte ? `<p class="alerte">Changements non enregistrés.
        <button class="bouton principal" data-action="lexique-enregistrer">Enregistrer</button>
        <button type="button" class="bouton" data-action="lexique-abandonner">Abandonner</button></p>` : ''}
      <p class="statut-fiche" id="statut-lexique"></p>
      <div class="actions">
        <button class="bouton principal" data-action="lexique-enregistrer" id="bouton-enregistrer-lexique">Enregistrer</button>
        <button type="button" class="bouton" data-action="lexique-annuler">Annuler la saisie</button>
        ${doc ? `<button type="button" class="bouton danger" data-action="lexique-effacer">${confirmer === 'effacer' ? (avant ? 'Confirmer : revenir au texte du jeu' : 'Confirmer : supprimer') : (avant ? 'Revenir au texte du jeu' : 'Supprimer')}</button>` : ''}
      </div>
    </form>`;
    for (const el of boite.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-l]')) el.value = e[el.dataset.l as (typeof TEXTES)[number]];
    majStatut();
  }

  function majStatut(): void {
    if (!brouillon) return;
    const e = brouillon;
    const apercu = document.getElementById('l-apercu');
    if (apercu) apercu.textContent = infobulle(e);
    const absents = document.getElementById('l-absents');
    if (absents) { const l = nombresAbsents(e); absents.textContent = l.length ? `Le texte ne cite pas : ${l.join(', ')}. Pensez à l'accorder.` : ''; }
    const nomPris = !!e.nom.trim() && [...liste('mot-cle'), ...liste('effet')].some((x) => x.id !== e.id && sansAccent(x.nom.trim()) === sansAccent(e.nom.trim()));
    const statut = $('statut-lexique');
    const bouton = $('bouton-enregistrer-lexique') as HTMLButtonElement;
    const manque = !e.nom.trim() ? 'Il faut un nom.' : nomPris ? 'Ce nom existe déjà.' : !e.regle.trim() ? 'Il faut une règle.' : '';
    statut.textContent = !base ? 'Enregistrement indisponible : ouvrez la page sur claude.ai, connecté.' : enregistrement ? 'Enregistrement…' : manque || (sale() ? 'Changements non enregistrés.' : 'Aucun changement.');
    bouton.disabled = !base || enregistrement || !!manque || !sale();
  }

  function ouvrir(id: string, genre: Genre = 'mot-cle'): void {
    ouvert = id;
    brouillon = copie(id ? effectif(id) ?? vierge(genre) : vierge(genre));
    confirmer = null; alerte = false;
    rendreFiche();
    (document.getElementById(id ? 'l-regle' : 'l-nom') as HTMLElement | null)?.focus();
  }

  function fermer(forcer = false): boolean {
    if (ouvert === null) return true;
    if (!forcer && sale()) { alerte = true; rendreFiche(); return false; }
    ouvert = null; brouillon = null; alerte = false; confirmer = null;
    rendreFiche();
    return true;
  }

  async function enregistrer(): Promise<void> {
    if (!brouillon || !base || enregistrement || !sale()) return;
    const e = copie(brouillon);
    for (const k of TEXTES) e[k] = e[k].trim();
    e.rappel = e.rappel.replace(/\.$/, '');
    if (!e.nom || !e.regle) return;
    if (!e.id) {
      const racine = `${e.genre}-${versId(e.nom)}`;
      e.id = racine;
      for (let n = 2; effectif(e.id); n++) e.id = `${racine}-${n}`;
    }
    e.nouveau = !deDonnees(e.id);
    e.modifie_le = new Date().toISOString();
    enregistrement = true;
    majStatut();
    try {
      await base.collection('lexique').doc(e.id).set(e);
      docs.set(e.id, e);
      ouvert = e.id;
      brouillon = copie(e);
      alerte = false;
      ctx.notifier(`« ${e.nom} » enregistré.`);
      rendreListe();
      ctx.apresChangement();
    } catch (err) {
      ctx.notifier(`Enregistrement refusé : ${(err as Error).message ?? err}`);
    } finally {
      enregistrement = false;
      majStatut();
    }
  }

  /** Efface le document : une entrée du jeu revient à son texte de data/lexique.json, une entrée créée disparaît. */
  async function effacer(): Promise<void> {
    if (!brouillon?.id || !base) return;
    if (confirmer !== 'effacer') { confirmer = 'effacer'; rendreFiche(); return; }
    const { id, nom } = brouillon;
    try {
      await base.collection('lexique').doc(id).delete();
      docs.delete(id);
      const avant = deDonnees(id);
      if (avant) { confirmer = null; brouillon = copie(avant); ctx.notifier(`« ${nom} » revenu au texte du jeu.`); } else { ouvert = null; brouillon = null; ctx.notifier(`« ${nom} » supprimé.`); }
      rendreListe();
      ctx.apresChangement();
    } catch (err) {
      ctx.notifier(`Refusé : ${(err as Error).message ?? err}`);
    }
  }

  // ---------------------------------------------------------------- événements

  document.addEventListener('click', (ev) => {
    const cible = ev.target as HTMLElement;
    if (cible.id === 'fiche-lexique') { fermer(); return; }
    const el = cible.closest<HTMLElement>('[data-action^="lexique-"]');
    if (!el) return;
    switch (el.dataset.action) {
      case 'lexique-ouvrir': if (!cible.closest('[data-action="lexique-carte"]')) ouvrir(el.dataset.id!); break;
      case 'lexique-nouveau': ouvrir('', el.dataset.genre === 'effet' ? 'effet' : 'mot-cle'); break;
      case 'lexique-fermer': fermer(); break;
      case 'lexique-enregistrer': ev.preventDefault(); void enregistrer(); break;
      case 'lexique-annuler': if (brouillon) { brouillon = copie(reference()); alerte = false; rendreFiche(); } break;
      case 'lexique-abandonner': fermer(true); break;
      case 'lexique-effacer': void effacer(); break;
      case 'lexique-carte': ev.stopPropagation(); if (fermer()) ctx.ouvrirCarte(el.dataset.id!); break;
    }
  });
  const vue = $('vue-lexique');
  vue.addEventListener('input', (ev) => {
    const el = ev.target as HTMLInputElement;
    if (!brouillon) return;
    if (el.dataset.l) brouillon[el.dataset.l as (typeof TEXTES)[number]] = el.value;
    else if (el.dataset.valeur) {
      const k = el.dataset.valeur;
      if (el.type === 'checkbox') brouillon.valeurs[k] = el.checked;
      else { const n = Math.round(Number(el.value)); if (el.value !== '' && Number.isFinite(n)) brouillon.valeurs[k] = Math.max(0, Math.min(99, n)); }
    } else return;
    // Les champs qui changent par rapport au jeu sont marqués en or, comme dans la fiche d'une carte.
    const avant = brouillon.id ? deDonnees(brouillon.id) : undefined;
    if (avant) {
      const champ = el.closest('.champ');
      const change = el.dataset.l ? json(brouillon[el.dataset.l as (typeof TEXTES)[number]]) !== json(avant[el.dataset.l as (typeof TEXTES)[number]]) : json(brouillon.valeurs[el.dataset.valeur!]) !== json(avant.valeurs[el.dataset.valeur!]);
      champ?.classList.toggle('change', change);
    }
    majStatut();
  });
  vue.addEventListener('submit', (ev) => { ev.preventDefault(); void enregistrer(); });
  vue.addEventListener('keydown', (ev) => {
    const el = ev.target as HTMLElement;
    if (ev.key === 'Enter' && el.dataset.action === 'lexique-ouvrir') ouvrir(el.dataset.id!);
    if (brouillon && (ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') { ev.preventDefault(); void enregistrer(); }
  });

  /** Ce qu'une entrée change, pour le résumé des modifications. */
  function lignes(e: EntreeLexique): string[] {
    const avant = deDonnees(e.id);
    const l: string[] = [];
    if (!avant) {
      l.push(`${e.genre === 'mot-cle' ? 'Nouveau mot-clé' : `Nouvel effet spécial (${e.famille || 'sans famille'})`} : ${e.nom}`, `Règle : ${e.regle}`, `Rappel : ${e.rappel || '(vide)'}`);
      if (e.motif) l.push(`Mots qui le désignent : ${e.motif}`);
    } else {
      if (e.nom !== avant.nom) l.push(`Nom : ${avant.nom} → ${e.nom}`);
      if (e.famille !== avant.famille) l.push(`Famille : ${avant.famille} → ${e.famille}`);
      if (e.regle !== avant.regle) l.push(`Règle : ${avant.regle} → ${e.regle}`);
      if (e.rappel !== avant.rappel) l.push(`Rappel : ${avant.rappel} → ${e.rappel}`);
      for (const k of Object.keys(e.valeurs)) if (json(e.valeurs[k]) !== json(avant.valeurs[k])) l.push(`${LIBELLES_VALEURS[k] ?? k} : ${String(avant.valeurs[k])} → ${String(e.valeurs[k])}`);
      if (e.motif !== avant.motif) l.push(`Mots qui le désignent : ${avant.motif || '(vide)'} → ${e.motif || '(vide)'}`);
    }
    if (e.note) l.push(`Note : ${e.note}`);
    return l.length ? l : ['Aucun changement par rapport au jeu.'];
  }

  return {
    /** Entrées enregistrées dans la base, pas encore reportées (pour le résumé et l'en-tête). */
    modifies: () => [...docs.values()].sort((a, b) => a.nom.localeCompare(b.nom, 'fr')),
    lignes,
    ouvrir: (id: string) => ouvrir(id),
    /** Ferme l'entrée ouverte ; false s'il reste des changements non enregistrés. */
    fermer: () => fermer(),
    rafraichir(): void { if (!document.getElementById('fiche-lexique')) rendreListe(); else { const garde = brouillon; rendreListe(); if (garde) majStatut(); } ajusterTextes($('vue-lexique')); },
    brancher(b: Base): void {
      base = b;
      b.collection('lexique').onSnapshot((snap) => {
        const intact = !sale();
        pret = true;
        docs = new Map(snap.docs.map((x) => [x.id, normaliser(x.id, x.data())] as [string, EntreeLexique | null])
          .filter((x): x is [string, EntreeLexique] => !!x[1])
          // Un document déjà reporté dans data/lexique.json ne compte plus, tant que Julian ne remodifie pas l'entrée.
          .filter(([id, d]) => !(d.modifie_le && donnees.reportees[`lexique/${id}`] === d.modifie_le)));
        if (brouillon && intact) brouillon = copie(reference());
        if (document.body.dataset.onglet === 'lexique') rendreListe();
        ctx.apresChangement();
      }, () => { pret = false; if (document.body.dataset.onglet === 'lexique') rendreListe(); });
    },
  };
}
