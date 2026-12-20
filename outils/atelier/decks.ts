// Onglet « Decks » de l'atelier (demande de Julian du 12/12/2026) : les decks du jeu (data/decks-depart.json), decks de
// départ offerts aux nouveaux joueurs et, depuis le 20/12/2026, decks de référence pour l'équilibrage, que Julian ajuste, et la liste des cartes à revoir pour ce mode
// (data/mode-deck-a-revoir.json). Un deck modifié ou créé ici est un document de la collection « decks » de la base de
// l'artefact ; Claude le reporte dans data/decks-depart.json (outils/atelier/appliquer.ts --decks, voir LISEZMOI.md).

import { ajusterTextes, echapper } from '../../src/interface/carte.ts';
import { iconeRessource } from '../../src/interface/dessin.ts';
import type { Deck } from '../../src/moteur/types.ts';
import type { Base } from './quetes.ts';

/** Ce que l'onglet lit d'une carte de l'atelier (modifications en attente comprises). */
export interface CarteDeck {
  id: string; nom: string; deck: string; famille: string; categorie: string; rarete: string;
  /** Coût total (PO et faveurs ; « X » compte pour 0), faveurs par divinité, PO. */
  cout: number; faveurs: Record<string, number | string>; po: number;
  effet: string; recompense: boolean; jeton: boolean; empereur: boolean;
}
interface Ligne { id: string; n: number; nom?: string }
export interface DeckAtelier {
  id: string; nom: string; divinite: string; archetype: string; description: string; plan: string; note: string;
  /** L'Empereur du deck (id d'une carte de data/cartes/empereurs.json), hors des 40 cartes ; vide : le premier Empereur de sa divinité. */
  empereur: string;
  cartes: Ligne[]; modifie_le: string;
  /** Deck de départ, offert au premier passage d'un joueur (true), ou deck de référence (false, 20/12/2026). */
  depart: boolean;
  /** Deck créé dans l'atelier (absent de data/decks-depart.json). */
  nouveau: boolean;
}
export interface Revoir {
  groupes: { id: string; titre: string; explication: string }[];
  cartes: { id: string; groupe: string; raison: string; piste: string }[];
}
export interface ContexteDecks {
  cartes(): CarteDeck[];
  dessin(id: string, largeur: string): string;
  ouvrirCarte(id: string): void;
  notifier(texte: string): void;
  apresChangement(): void;
  /** Règles de construction du moteur (REGLES_PAR_DEFAUT). */
  regles: { tailleDeck: { min: number; max: number }; exemplairesParRarete: Record<string, number> };
}

const DIVINITES = [
  { famille: 'khim_tay', nom: 'Khim Tay' }, { famille: 'hera', nom: 'Héra' },
  { famille: 'filitus', nom: 'Filitus' }, { famille: 'renanda', nom: 'Renanda' },
];
const NATURES = [{ cle: 'Pion', titre: 'Pions' }, { cle: 'Sort', titre: 'Sorts' }, { cle: 'Bâtiment', titre: 'Bâtiments' }];
const RARETES = ['Commun', 'Rare', 'Épique'];
const TEXTES = ['nom', 'archetype', 'description', 'plan', 'note'] as const;
/** Colonnes de la courbe de coût : 0 à 6, puis « 7 et plus ». */
const COUT_MAX = 7;

const trait = (chemin: string) => `<svg class="icone-trait" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="${chemin}"/></svg>`;
const ICONES = {
  fermer: trait('M4 4l8 8M12 4l-8 8'),
  plus: trait('M8 3v10M3 8h10'),
  moins: trait('M3 8h10'),
  retour: trait('M10 3 5 8l5 5'),
  plume: trait('M13.5 2.5C8.6 2.6 5.1 5.5 4.2 9.8l2 2c4.3-.9 7.2-4.4 7.3-9.3ZM2.5 13.5l6-6'),
  drapeau: trait('M4 14.5V2.5M4 3h8l-2 2.8L12 8.6H4'),
  copie: trait('M5.5 5.5h7v8h-7ZM3.5 10.5v-8h7'),
};

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const json = (v: unknown) => JSON.stringify(v ?? null);
const copie = <T>(v: T): T => structuredClone(v);
const sansAccent = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const versId = (t: string) => sansAccent(t).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const texte = (v: unknown) => (typeof v === 'string' ? v : '');
const s = (n: number) => (n > 1 ? 's' : '');
const nomDivinite = (f: string) => DIVINITES.find((d) => d.famille === f)?.nom ?? f;

const vierge = (): DeckAtelier => ({ id: '', nom: '', divinite: 'khim_tay', empereur: '', archetype: '', description: '', plan: '', note: '', cartes: [], modifie_le: '', depart: false, nouveau: true });

/** Un deck lu dans data/ ou dans la base, remis en forme : ce sont des données, jamais du code ni du HTML. */
function normaliser(id: string, d: unknown, nouveau: boolean): DeckAtelier {
  const o = (d && typeof d === 'object' ? d : {}) as Record<string, unknown>;
  const lignes = (Array.isArray(o.cartes) ? o.cartes : []).filter((x) => x && typeof x === 'object' && typeof (x as Ligne).id === 'string')
    .map((x) => ({ id: (x as Ligne).id, n: Math.max(0, Math.min(99, Math.floor(Number((x as Ligne).n) || 0))), nom: texte((x as Ligne).nom) }))
    .filter((l) => l.n > 0);
  return {
    id, nom: texte(o.nom), divinite: DIVINITES.some((x) => x.famille === o.divinite) ? o.divinite as string : 'khim_tay',
    empereur: texte(o.empereur), archetype: texte(o.archetype), description: texte(o.description), plan: texte(o.plan), note: texte(o.note),
    cartes: lignes, modifie_le: texte(o.modifie_le), depart: o.depart === true, nouveau,
  };
}

/** Divinités dont un texte d'effet fait gagner des faveurs au début du tour (« gagnez 1 / 2 / 3 faveurs Khim Tay ou Filitus »). */
function production(effet: string): string[] {
  const m = /au début de votre tour, gagnez [^.]*?faveurs? ([^.]+)\./i.exec(effet);
  if (!m) return [];
  return DIVINITES.filter((d) => m[1]!.includes(d.nom)).map((d) => d.famille);
}
const aleatoire = (effet: string) => /faveurs? (?:\(aléatoire\) )?(?:aléatoires?|de chacun des 4 decks|d'un (?:autre )?deck aléatoire)|faveurs? \(aléatoire\)/i.test(effet);

export function installerDecks(ctx: ContexteDecks, donnees: { decks: unknown[]; revoir: Revoir; reportees: Record<string, string> }) {
  /** Les decks de data/decks-depart.json, dans leur ordre. */
  const proposes = donnees.decks.map((d) => normaliser(texte((d as { id?: unknown }).id), d, false)).filter((d) => d.id);
  const revoir = donnees.revoir;
  let docs = new Map<string, DeckAtelier>();
  let base: Base | null = null;
  let pret = false;
  /** Deck ouvert : son id, '' pour un deck pas encore enregistré, null pour la liste. */
  let ouvert: string | null = null;
  let brouillon: DeckAtelier | null = null;
  let enregistrement = false;
  let confirmer: 'supprimer' | 'retablir' | null = null;
  let alerte = false;
  /** Carte montrée en grand (loupe). */
  let loupe: string | null = null;

  const deDonnees = (id: string) => proposes.find((d) => d.id === id);
  /** Le deck tel qu'il est maintenant : le document de la base s'il y en a un, sinon celui de data/. */
  const effectif = (id: string) => docs.get(id) ?? deDonnees(id);
  const liste = (): DeckAtelier[] => [...proposes.map((d) => docs.get(d.id) ?? d), ...[...docs.values()].filter((d) => !deDonnees(d.id)).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))];
  const reference = () => (ouvert ? effectif(ouvert) ?? vierge() : vierge());
  const sale = () => !!brouillon && json({ ...brouillon, modifie_le: '' }) !== json({ ...reference(), modifie_le: '' });

  const carte = (id: string) => ctx.cartes().find((c) => c.id === id);
  const nomDe = (l: Ligne) => carte(l.id)?.nom ?? (l.nom || l.id);
  const raisons = (id: string) => revoir.cartes.filter((r) => r.id === id);
  const titreGroupe = (g: string) => revoir.groupes.find((x) => x.id === g)?.titre ?? g;
  const total = (d: DeckAtelier) => d.cartes.reduce((t, l) => t + l.n, 0);
  const empereurs = () => ctx.cartes().filter((c) => c.empereur);
  const nomEmpereur = (d: DeckAtelier) => (d.empereur ? carte(d.empereur)?.nom ?? d.empereur : 'aucun');

  // ---------------------------------------------------------------- analyse d'un deck

  interface Analyse {
    total: number; erreurs: string[]; avis: string[];
    parNature: Record<string, number>; parRarete: Record<string, number>; courbe: number[];
    faveurs: { famille: string; cartes: number; somme: number; producteurs: number }[]; aleatoires: number; aRevoir: number;
  }
  function analyser(d: DeckAtelier): Analyse {
    const { min, max } = ctx.regles.tailleDeck;
    const t = total(d);
    const erreurs: string[] = [], avis: string[] = [];
    if (t < min || t > max) erreurs.push(`${t} carte${s(t)} : il en faut ${min === max ? min : `de ${min} à ${max}`}`);
    const parNature: Record<string, number> = { Pion: 0, Sort: 0, Bâtiment: 0 }, parRarete: Record<string, number> = { Commun: 0, Rare: 0, Épique: 0 };
    const courbe = Array<number>(COUT_MAX + 1).fill(0);
    const fav = new Map<string, { cartes: number; somme: number; producteurs: number }>(DIVINITES.map((x) => [x.famille, { cartes: 0, somme: 0, producteurs: 0 }]));
    let aleatoires = 0, aRevoir = 0;
    for (const l of d.cartes) {
      const c = carte(l.id);
      if (!c) { erreurs.push(`${nomDe(l)} : carte introuvable`); continue; }
      if (c.recompense || c.jeton || c.empereur) { erreurs.push(`${c.nom} : ${c.empereur ? 'un Empereur se choisit à part, hors des 40 cartes' : `une carte ${c.jeton ? 'jeton' : 'Récompense'} ne va pas dans un deck`}`); continue; }
      const limite = ctx.regles.exemplairesParRarete[c.rarete];
      if (limite !== undefined && l.n > limite) erreurs.push(`${c.nom} : ${l.n} exemplaires, ${limite} au plus pour une carte ${c.rarete.toLowerCase()}`);
      parNature[c.categorie] = (parNature[c.categorie] ?? 0) + l.n;
      parRarete[c.rarete] = (parRarete[c.rarete] ?? 0) + l.n;
      courbe[Math.min(COUT_MAX, c.cout)]! += l.n;
      for (const [f, v] of Object.entries(c.faveurs)) {
        const e = fav.get(f);
        if (e && (v === 'X' || Number(v) > 0)) { e.cartes += l.n; e.somme += (Number(v) || 0) * l.n; }
      }
      if (c.categorie === 'Bâtiment') for (const f of production(c.effet)) fav.get(f)!.producteurs += l.n;
      if (aleatoire(c.effet)) aleatoires += l.n;
      if (raisons(c.id).length) aRevoir += l.n;
    }
    if (d.empereur && !carte(d.empereur)?.empereur) erreurs.push(`Empereur « ${d.empereur} » introuvable`);
    else if (!d.empereur) avis.push('pas d\'Empereur choisi : le jeu lui donne le premier Empereur de sa divinité, à choisir');
    // La faveur du début du tour vient de l'Empereur (rétablie le 15/12/2026) ; le reste, des bâtiments et des cartes.
    const faveurs = [...fav].map(([famille, v]) => ({ famille, ...v })).filter((f) => f.cartes > 0 || f.producteurs > 0);
    for (const f of faveurs) {
      if (f.cartes > 0 && f.producteurs === 0) {
        avis.push(`${f.cartes} carte${s(f.cartes)} demande${f.cartes > 1 ? 'nt' : ''} des faveurs ${nomDivinite(f.famille)}, mais aucun bâtiment du deck n'en produit${aleatoires ? ' (seules les faveurs aléatoires en donneront)' : ''}`);
      }
    }
    if (!(parNature['Bâtiment'] ?? 0)) avis.push('aucun bâtiment : seules les cartes et l\'Empereur donneront des faveurs');
    return { total: t, erreurs, avis, parNature, parRarete, courbe, faveurs, aleatoires, aRevoir };
  }

  /** Le deck en lignes de texte, pour le résumé des modifications : ce qui change par rapport au deck proposé. */
  function lignes(d: DeckAtelier): string[] {
    const l: string[] = [];
    const avant = deDonnees(d.id);
    if (!avant) {
      l.push(`Nouveau ${d.depart ? 'deck de départ' : 'deck de référence'}, divinité ${nomDivinite(d.divinite)}, Empereur ${nomEmpereur(d)}, ${total(d)} cartes.`);
      if (d.archetype.trim()) l.push(`Archétype : ${d.archetype.trim()}`);
      l.push(`Cartes : ${d.cartes.map((x) => `${nomDe(x)} ×${x.n}`).join(', ')}`);
    } else {
      if (avant.depart !== d.depart) l.push(d.depart ? 'Devient un deck de départ (offert aux nouveaux joueurs).' : 'Devient un deck de référence (plus offert).');
      if (avant.divinite !== d.divinite) l.push(`Divinité : ${nomDivinite(avant.divinite)} → ${nomDivinite(d.divinite)}`);
      if (avant.empereur !== d.empereur) l.push(`Empereur : ${nomEmpereur(avant)} → ${nomEmpereur(d)}`);
      for (const k of TEXTES) if (avant[k].trim() !== d[k].trim()) l.push(`${({ nom: 'Nom', archetype: 'Archétype', description: 'Description', plan: 'Plan de jeu', note: 'Note' } as const)[k]} : ${avant[k].trim() || '(vide)'} → ${d[k].trim() || '(vide)'}`);
      const n = (dk: DeckAtelier, id: string) => dk.cartes.find((x) => x.id === id)?.n ?? 0;
      const ids = [...new Set([...avant.cartes, ...d.cartes].map((x) => x.id))];
      const changes = ids.filter((id) => n(avant, id) !== n(d, id)).map((id) => {
        const a = n(avant, id), b = n(d, id);
        return `${nomDe({ id, n: 0 })} ${b > a ? '+' : '−'}${Math.abs(b - a)} (${a} → ${b})`;
      });
      if (changes.length) l.push(`Cartes : ${changes.join(', ')}`);
      l.push(`${total(avant)} → ${total(d)} cartes.`);
    }
    if (d.note.trim() && avant?.note.trim() === d.note.trim()) l.push(`Note : ${d.note.trim()}`);
    return l;
  }

  // ---------------------------------------------------------------- dessin

  const sceau = (f: string) => iconeRessource(f as Deck);
  const marqueRevoir = (id: string) => {
    const r = raisons(id);
    return r.length ? `<span class="marque-revoir" title="${echapper(`À revoir pour ce mode : ${r.map((x) => `${titreGroupe(x.groupe)}. ${x.raison}`).join(' ')}`)}">${ICONES.drapeau}<span>à revoir</span></span>` : '';
  };

  function plaque(d: DeckAtelier): string {
    const a = analyser(d);
    const doc = docs.get(d.id);
    const ruban = !doc ? '' : d.nouveau ? `<span class="ruban nouvelle">${ICONES.plus} Nouveau</span>` : `<span class="ruban">${ICONES.plume} Modifié</span>`;
    // Les cartes qui donnent le ton : les épiques, puis les rares.
    const vedettes = [...d.cartes].map((l) => ({ l, c: carte(l.id) })).filter((x) => x.c)
      .sort((x, y) => RARETES.indexOf(y.c!.rarete) - RARETES.indexOf(x.c!.rarete) || y.c!.cout - x.c!.cout).slice(0, 5);
    const divs = a.faveurs.filter((f) => f.cartes > 0).map((f) => f.famille);
    return `<article class="plaque-deck${doc ? ' modifiee' : ''}" data-action="deck-ouvrir" data-id="${echapper(d.id)}" role="button" tabindex="0" title="Ouvrir le deck">
      ${ruban}<span class="sorte-deck">${d.depart ? 'Deck de départ' : 'Deck de référence'}</span>
      <header><span class="sceau-deck">${sceau(d.divinite)}</span><div><h3>${echapper(d.nom.trim() || '(sans nom)')}</h3>
        <span class="meta">${echapper(d.archetype || 'Archétype à écrire')} · divinité ${echapper(nomDivinite(d.divinite))} · Empereur ${echapper(nomEmpereur(d))}${divs.length > 1 ? ` · faveurs ${divs.map(nomDivinite).join(' et ')}` : ''}</span></div></header>
      <div class="vedettes">${vedettes.map((x) => `<span class="vedette">${ctx.dessin(x.l.id, '4.4rem')}</span>`).join('')}</div>
      <p class="compte-deck"><b>${a.total}</b> cartes · ${a.parNature['Pion']} pions · ${a.parNature['Sort']} sorts · ${a.parNature['Bâtiment']} bâtiments</p>
      <p class="validite ${a.erreurs.length ? 'non' : 'oui'}">${a.erreurs.length ? `Pas encore jouable : ${echapper(a.erreurs[0]!)}${a.erreurs.length > 1 ? ` (et ${a.erreurs.length - 1} autre${s(a.erreurs.length - 1)})` : ''}.` : 'Jouable : il respecte les règles de construction.'}${a.aRevoir ? ` <span class="nb-revoir">${ICONES.drapeau} ${a.aRevoir} carte${s(a.aRevoir)} à revoir</span>` : ''}</p>
    </article>`;
  }

  function rendreRevoir(): string {
    if (!revoir.cartes.length) return ''; // liste vide : Julian a revu toutes les cartes (12/12/2026)
    return `<section class="revoir" aria-labelledby="titre-revoir">
      <h2 id="titre-revoir">${ICONES.drapeau} Cartes à revoir pour ce mode <b>${new Set(revoir.cartes.map((r) => r.id)).size}</b></h2>
      <p class="meta">Ce que le passage à un deck par joueur change pour chaque carte, avec une piste. Rien n'est encore changé dans les cartes : un clic ouvre la fiche, où la carte se modifie comme les autres. Le filtre « À revoir » de l'onglet « Cartes » montre les mêmes cartes.</p>
      ${revoir.groupes.map((g) => {
        const l = revoir.cartes.filter((r) => r.groupe === g.id);
        if (!l.length) return '';
        return `<div class="groupe-revoir"><h3>${echapper(g.titre)} <span class="meta">${l.length} carte${s(l.length)}</span></h3><p class="explication">${echapper(g.explication)}</p>
          <ul>${l.map((r) => {
            const c = carte(r.id);
            return `<li class="ref-carte deck-${echapper(c?.famille ?? 'universelles')}"><button class="vignette-revoir" data-action="deck-ouvrir-carte" data-id="${echapper(r.id)}" title="Ouvrir la fiche de ${echapper(c?.nom ?? r.id)}">${ctx.dessin(r.id, '5.2rem') || ''}</button>
              <div><b class="nom-cite">${echapper(c?.nom ?? r.id)}</b> <span class="meta">${echapper(c ? `${c.recompense ? 'Récompense · ' : ''}${c.categorie} · ${c.deck} · ${c.rarete}` : 'carte introuvable')}</span>
              <p>${echapper(r.raison)}</p><p class="piste"><span>Piste :</span> ${echapper(r.piste)}</p></div></li>`;
          }).join('')}</ul></div>`;
      }).join('')}
    </section>`;
  }

  function rendreListe(): void {
    const vue = $('vue-decks');
    vue.innerHTML = `<div class="tete-quetes">
        <p class="meta">Les decks du jeu. Les <b>decks de départ</b> sont offerts : un nouveau joueur en choisit un et reçoit ses cartes. Les <b>decks de référence</b> servent à mesurer l'équilibrage : l'ordinateur et les tournois les jouent, un joueur les copie et les joue s'il en possède les cartes ; aucune parité de raretés ne leur est imposée. Chaque deck se modifie (cartes, nombre d'exemplaires, Empereur, divinité, nom, sorte) ; un deck enregistré porte l'étiquette « Modifié » jusqu'à ce que Claude le reporte dans le jeu.
          Règles de construction : ${ctx.regles.tailleDeck.min === ctx.regles.tailleDeck.max ? ctx.regles.tailleDeck.min : `de ${ctx.regles.tailleDeck.min} à ${ctx.regles.tailleDeck.max}`} cartes, ${ctx.regles.exemplairesParRarete['Commun']} exemplaires au plus d'une commune, ${ctx.regles.exemplairesParRarete['Rare']} d'une rare, ${ctx.regles.exemplairesParRarete['Épique']} d'une épique ; la divinité choisie donne 1 faveur au début de chaque tour.</p>
        <button class="bouton principal" data-action="deck-nouveau"${pret ? '' : ' disabled'}>${ICONES.plus} Nouveau deck</button>
      </div>
      ${pret ? '' : '<p class="meta attente">Les decks se lisent ici ; ils s\'enregistrent une fois la page ouverte sur claude.ai, connecté.</p>'}
      <h2 class="titre-sorte-deck">Decks de départ <b>${liste().filter((d) => d.depart).length}</b></h2>
      <div class="liste-decks">${liste().filter((d) => d.depart).map(plaque).join('')}</div>
      <h2 class="titre-sorte-deck">Decks de référence <b>${liste().filter((d) => !d.depart).length}</b></h2>
      <div class="liste-decks">${liste().filter((d) => !d.depart).map(plaque).join('')}</div>
      ${rendreRevoir()}`;
    ajusterTextes(vue);
  }

  // ---------------------------------------------------------------- un deck ouvert

  function rendreDeck(): void {
    const vue = $('vue-decks');
    if (!brouillon) return;
    const d = brouillon;
    const champ = (cle: (typeof TEXTES)[number], libelle: string, lignesSaisie: number) => `<div class="champ large"><label class="etiquette" for="d-${cle}">${libelle}</label>
      ${lignesSaisie > 1 ? `<textarea id="d-${cle}" data-d="${cle}" rows="${lignesSaisie}"></textarea>` : `<input id="d-${cle}" data-d="${cle}" maxlength="120" autocomplete="off">`}</div>`;
    const avant = ouvert ? deDonnees(ouvert) : undefined;
    vue.innerHTML = `<div class="editeur-deck">
      <div class="tete-deck">
        <button class="bouton" data-action="deck-fermer">${ICONES.retour} Tous les decks</button>
        <div class="titre-fiche"><h2 id="titre-deck"></h2><span class="meta">${d.id ? `id <code>${echapper(d.id)}</code> · ` : ''}${avant ? 'deck du jeu' : 'deck créé dans l\'atelier'}${docs.get(d.id) ? ` · modifié le ${echapper(new Date(docs.get(d.id)!.modifie_le).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }))}` : ''}</span></div>
      </div>
      <div class="corps-deck">
        <div class="cartes-deck">
          <div class="chercheur"><input type="search" id="d-chercher" placeholder="Ajouter une carte : tapez son nom, son deck ou son type" aria-label="Ajouter une carte" autocomplete="off">
            <div class="propositions" id="d-propositions"></div></div>
          <div id="d-cartes"></div>
        </div>
        <aside class="bilan-deck">
          <form class="formulaire" id="formulaire-deck" autocomplete="off">
            ${champ('nom', 'Nom du deck', 1)}
            <div class="champ large"><span class="etiquette">Sorte</span>
              <span class="cases-decks"><label><input type="radio" name="sorte" data-sorte="depart"${d.depart ? ' checked' : ''}> Deck de départ (offert aux nouveaux joueurs)</label><label><input type="radio" name="sorte" data-sorte="reference"${d.depart ? '' : ' checked'}> Deck de référence (équilibrage)</label></span></div>
            <div class="champ large"><label class="etiquette" for="d-empereur">Empereur (hors des 40 cartes ; le Faux-Empereur en est la copie)</label>
              <select id="d-empereur" data-empereur-choix="1"><option value=""${d.empereur ? '' : ' selected'}>— à choisir —</option>${empereurs().map((c) => `<option value="${echapper(c.id)}"${d.empereur === c.id ? ' selected' : ''}>${echapper(c.nom)}</option>`).join('')}</select></div>
            <div class="champ large"><span class="etiquette">Divinité (couleur du deck et dos des cartes ; la faveur du début du tour vient de l'Empereur)</span>
              <span class="cases-decks">${DIVINITES.map((x) => `<label class="deck-${x.famille}"><input type="radio" name="divinite" data-divinite="${x.famille}"${d.divinite === x.famille ? ' checked' : ''}> ${x.nom}</label>`).join('')}</span></div>
            ${champ('archetype', 'Archétype', 1)}
            ${champ('description', 'Description', 3)}
            ${champ('plan', 'Plan de jeu', 3)}
            ${champ('note', 'Note de conception', 2)}
          </form>
          <div id="d-bilan"></div>
        </aside>
      </div>
      <div class="pied-deck">
        ${alerte ? `<p class="alerte">Changements non enregistrés.
          <button class="bouton principal" data-action="deck-enregistrer">Enregistrer</button>
          <button class="bouton" data-action="deck-abandonner">Abandonner</button></p>` : ''}
        <p class="statut-fiche" id="statut-deck"></p>
        <div class="actions">
          <button class="bouton principal" data-action="deck-enregistrer" id="bouton-enregistrer-deck">Enregistrer</button>
          <button class="bouton" data-action="deck-annuler" id="bouton-annuler-deck">Annuler la saisie</button>
          <button class="bouton" data-action="deck-dupliquer"${pret ? '' : ' disabled'}>${ICONES.copie} Partir de ce deck pour un nouveau</button>
          ${avant && docs.get(d.id) ? `<button class="bouton danger" data-action="deck-retablir">${confirmer === 'retablir' ? 'Confirmer : revenir au deck proposé' : 'Revenir au deck proposé'}</button>` : ''}
          ${!avant && d.id ? `<button class="bouton danger" data-action="deck-supprimer">${confirmer === 'supprimer' ? 'Confirmer : supprimer ce deck' : 'Supprimer ce deck'}</button>` : ''}
        </div>
      </div>
    </div>`;
    for (const el of vue.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-d]')) el.value = d[el.dataset.d as (typeof TEXTES)[number]];
    majCartes();
    majBilan();
  }

  /** Les cartes du deck, par nature puis par coût : chaque carte en petit, son nombre, et de quoi en ajouter ou en retirer. */
  function majCartes(): void {
    if (!brouillon) return;
    const d = brouillon;
    const lues = d.cartes.map((l, rang) => ({ l, rang, c: carte(l.id) }));
    const limite = (c?: CarteDeck) => (c ? ctx.regles.exemplairesParRarete[c.rarete] ?? 99 : 99);
    const item = (x: (typeof lues)[number]) => {
      const trop = x.l.n > limite(x.c);
      return `<figure class="exemplaire ref-carte deck-${echapper(x.c?.famille ?? 'universelles')}${trop ? ' trop' : ''}">
        <button class="vignette-deck" data-action="deck-loupe" data-id="${echapper(x.l.id)}" title="Voir ${echapper(nomDe(x.l))} en grand">${ctx.dessin(x.l.id, '7rem') || `<span class="carte-absente" style="--l:7rem">${echapper(nomDe(x.l))} : carte introuvable</span>`}</button>
        <b class="nombre" title="${x.l.n} exemplaire${s(x.l.n)}${x.c ? `, ${limite(x.c)} au plus (${x.c.rarete.toLowerCase()})` : ''}">×${x.l.n}</b>
        <figcaption><button type="button" class="nav petit" data-action="deck-moins" data-rang="${x.rang}" aria-label="Retirer un exemplaire de ${echapper(nomDe(x.l))}">${ICONES.moins}</button>
          <span>${x.l.n} / ${limite(x.c)}</span>
          <button type="button" class="nav petit" data-action="deck-plus" data-rang="${x.rang}" aria-label="Ajouter un exemplaire de ${echapper(nomDe(x.l))}"${x.l.n >= limite(x.c) ? ' disabled' : ''}>${ICONES.plus}</button>${marqueRevoir(x.l.id)}</figcaption>
      </figure>`;
    };
    const tri = (a: (typeof lues)[number], b: (typeof lues)[number]) => (a.c?.cout ?? 99) - (b.c?.cout ?? 99) || nomDe(a.l).localeCompare(nomDe(b.l), 'fr');
    const groupes = [...NATURES.map((n) => ({ titre: n.titre, l: lues.filter((x) => x.c?.categorie === n.cle) })), { titre: 'Cartes introuvables', l: lues.filter((x) => !x.c) }];
    $('d-cartes').innerHTML = groupes.filter((g) => g.l.length || g.titre !== 'Cartes introuvables').map((g) => `<section class="nature-deck">
        <h3>${g.titre} <b>${g.l.reduce((t, x) => t + x.l.n, 0)}</b></h3>
        <div class="rangee-deck">${g.l.sort(tri).map(item).join('') || '<p class="vide-quete">Aucune carte.</p>'}</div></section>`).join('');
    ajusterTextes($('d-cartes'));
  }

  /** Bilan à droite : validité, composition, courbe de coût, faveurs demandées et produites. */
  function majBilan(): void {
    if (!brouillon) return;
    const d = brouillon, a = analyser(d);
    $('titre-deck').textContent = d.nom.trim() || 'Nouveau deck';
    const barres = (valeurs: [string, number][], max: number) => `<ul class="barres-deck">${valeurs.map(([nom, v]) => `<li><span class="nom">${echapper(nom)}</span><span class="piste"><i style="width:${max ? Math.round((100 * v) / max) : 0}%"></i></span><b>${v}</b></li>`).join('')}</ul>`;
    const maxCourbe = Math.max(1, ...a.courbe);
    const { min, max } = ctx.regles.tailleDeck;
    $('d-bilan').innerHTML = `
      <div class="validite-deck ${a.erreurs.length ? 'non' : 'oui'}">
        <p class="total"><b>${a.total}</b> carte${s(a.total)} <span>(${min === max ? `sur ${min}` : `de ${min} à ${max}`})</span></p>
        ${a.erreurs.length ? `<ul>${a.erreurs.map((e) => `<li>${echapper(e)}</li>`).join('')}</ul>` : '<p>Le deck respecte les règles de construction : il est jouable.</p>'}
      </div>
      ${a.avis.length || a.aRevoir ? `<ul class="avis-deck">${a.avis.map((x) => `<li>${echapper(x)}.</li>`).join('')}${a.aRevoir ? `<li>${ICONES.drapeau} ${a.aRevoir} carte${s(a.aRevoir)} du deck ${a.aRevoir > 1 ? 'sont' : 'est'} à revoir pour ce mode (marque « à revoir »).</li>` : ''}</ul>` : ''}
      <div class="bloc-bilan"><h3>Composition</h3>${barres(NATURES.map((n) => [n.titre, a.parNature[n.cle] ?? 0]), a.total)}${barres(RARETES.map((r) => [r, a.parRarete[r] ?? 0]), a.total)}</div>
      <div class="bloc-bilan"><h3>Courbe de coût <small>PO et faveurs, par carte</small></h3>
        <div class="courbe-deck">${a.courbe.map((v, i) => `<span title="${v} carte${s(v)} de coût ${i === COUT_MAX ? `${COUT_MAX} ou plus` : i}"><b>${v || ''}</b><i style="height:${Math.round((100 * v) / maxCourbe)}%"></i><small>${i === COUT_MAX ? `${COUT_MAX}+` : i}</small></span>`).join('')}</div></div>
      <div class="bloc-bilan"><h3>Faveurs</h3>
        <table class="faveurs-deck"><thead><tr><th>Divinité</th><th>Cartes qui en coûtent</th><th>Total demandé</th><th>Bâtiments qui en produisent</th></tr></thead>
        <tbody>${a.faveurs.map((f) => `<tr class="ref-carte deck-${f.famille}"><th>${sceau(f.famille)} ${nomDivinite(f.famille)}${f.famille === d.divinite ? ' <small>divinité</small>' : ''}</th><td>${f.cartes}</td><td>${f.somme}</td><td${f.cartes && !f.producteurs ? ' class="manque"' : ''}>${f.producteurs}</td></tr>`).join('')}</tbody></table>
        ${a.aleatoires ? `<p class="meta">${a.aleatoires} carte${s(a.aleatoires)} donne${a.aleatoires > 1 ? 'nt' : ''} des faveurs aléatoires.</p>` : ''}</div>`;
    const e = !versId(d.nom) ? ['donnez un nom au deck'] : [];
    const modifie = sale();
    $('statut-deck').textContent = e.length ? `Avant d'enregistrer : ${e.join(' ; ')}.`
      : !pret ? 'Enregistrement indisponible : ouvrez la page sur claude.ai, connecté.'
      : modifie ? `Changements non enregistrés.${a.erreurs.length ? ' Le deck peut être enregistré tel quel, même s\'il n\'est pas encore jouable.' : ''}`
      : docs.get(d.id) ? 'Deck enregistré : Claude le reportera dans le jeu quand vous le lui demanderez.' : 'Deck tel qu\'il est dans le jeu.';
    ($('bouton-enregistrer-deck') as HTMLButtonElement).disabled = !modifie || e.length > 0 || enregistrement || !pret;
    ($('bouton-annuler-deck') as HTMLButtonElement).disabled = !modifie;
  }

  function propositions(saisie: string): CarteDeck[] {
    const t = sansAccent(saisie.trim());
    if (!t) return [];
    const rang = (c: CarteDeck) => (sansAccent(c.nom).startsWith(t) ? 0 : 1);
    return ctx.cartes().filter((c) => !c.recompense && !c.jeton && !c.empereur && sansAccent(`${c.nom} ${c.id} ${c.deck} ${c.categorie}`).includes(t))
      .sort((a, b) => rang(a) - rang(b) || a.nom.localeCompare(b.nom, 'fr')).slice(0, 10);
  }
  function proposer(): void {
    if (!brouillon) return;
    const saisie = ($('d-chercher') as HTMLInputElement).value;
    $('d-propositions').innerHTML = propositions(saisie).map((c) => {
      const deja = brouillon!.cartes.find((l) => l.id === c.id)?.n ?? 0;
      const limite = ctx.regles.exemplairesParRarete[c.rarete] ?? 99;
      return `<button type="button" class="ref-carte deck-${echapper(c.famille)}" data-action="deck-ajouter" data-id="${echapper(c.id)}"${deja >= limite ? ' disabled' : ''}>
        <span class="nom-cite">${echapper(c.nom)}</span><span class="meta">${echapper(`${c.categorie} · ${c.deck} · ${c.rarete} · coût ${c.cout}${deja ? ` · déjà ${deja} / ${limite}` : ''}`)}</span>${marqueRevoir(c.id)}</button>`;
    }).join('') || (saisie.trim() ? '<span class="aucune">Aucune carte de ce nom.</span>' : '');
  }
  function ajouter(id: string): void {
    if (!brouillon) return;
    const c = carte(id);
    if (!c) return;
    const l = brouillon.cartes.find((x) => x.id === id);
    if (l) { if (l.n < (ctx.regles.exemplairesParRarete[c.rarete] ?? 99)) l.n++; } else brouillon.cartes.push({ id, n: 1, nom: c.nom });
    majCartes(); majBilan(); proposer();
  }

  function rendreLoupe(): void {
    const boite = $('loupe-deck');
    if (!loupe) { boite.hidden = true; return; }
    const c = carte(loupe), r = raisons(loupe);
    boite.innerHTML = `<div class="boite etroite loupe">
      <div class="tete-resume"><h2>${echapper(c?.nom ?? loupe)}</h2><button class="nav" data-action="deck-loupe-fermer" aria-label="Fermer">${ICONES.fermer}</button></div>
      <div class="loupe-corps">${ctx.dessin(loupe, '17rem')}
        ${r.length ? `<div class="revoir-loupe"><h3>${ICONES.drapeau} À revoir pour ce mode</h3>${r.map((x) => `<p><b>${echapper(titreGroupe(x.groupe))}.</b> ${echapper(x.raison)}</p><p class="piste"><span>Piste :</span> ${echapper(x.piste)}</p>`).join('')}</div>` : ''}</div>
      <div class="actions"><button class="bouton" data-action="deck-ouvrir-carte" data-id="${echapper(loupe)}">Ouvrir sa fiche dans l'onglet « Cartes »</button></div>
    </div>`;
    boite.hidden = false;
    ajusterTextes(boite);
  }

  // ---------------------------------------------------------------- ouverture, enregistrement

  function ouvrir(id: string, depart?: DeckAtelier): void {
    if (sale() && ouvert !== id) { alerte = true; rendreDeck(); return; }
    ouvert = id;
    brouillon = depart ?? copie(id ? effectif(id) ?? vierge() : vierge());
    confirmer = null; alerte = false;
    rendreDeck();
    window.scrollTo({ top: 0 });
    if (!id) ($('d-nom') as HTMLInputElement).focus();
  }

  function fermer(forcer = false): boolean {
    if (ouvert === null) return true;
    if (!forcer && sale()) { alerte = true; rendreDeck(); return false; }
    ouvert = null; brouillon = null; alerte = false; confirmer = null;
    rendreListe();
    return true;
  }

  async function enregistrer(): Promise<void> {
    if (!brouillon || !base || enregistrement || !versId(brouillon.nom)) return;
    const d = copie(brouillon);
    if (!d.id) {
      const racine = `deck-${versId(d.nom)}`;
      d.id = racine;
      for (let n = 2; effectif(d.id); n++) d.id = `${racine}-${n}`;
    }
    d.nouveau = !deDonnees(d.id);
    d.cartes = d.cartes.filter((l) => l.n > 0).map((l) => ({ id: l.id, n: l.n, nom: nomDe(l) }));
    for (const k of TEXTES) d[k] = d[k].trim();
    d.modifie_le = new Date().toISOString();
    enregistrement = true;
    majBilan();
    try {
      await base.collection('decks').doc(d.id).set(d);
      docs.set(d.id, d);
      ouvert = d.id;
      brouillon = copie(d);
      alerte = false;
      ctx.notifier(`Deck « ${d.nom} » enregistré.`);
      rendreDeck();
      ctx.apresChangement();
    } catch (e) {
      ctx.notifier(`Enregistrement refusé : ${(e as Error).message ?? e}`);
    } finally {
      enregistrement = false;
      if (brouillon) majBilan();
    }
  }

  /** Efface le document du deck : un deck proposé revient à sa version de data/, un deck créé disparaît. */
  async function effacer(genre: 'supprimer' | 'retablir'): Promise<void> {
    if (!brouillon?.id || !base) return;
    if (confirmer !== genre) { confirmer = genre; rendreDeck(); return; }
    const { id, nom } = brouillon;
    try {
      await base.collection('decks').doc(id).delete();
      docs.delete(id);
      if (genre === 'supprimer') { fermer(true); ctx.notifier(`Deck « ${nom} » supprimé.`); } else { confirmer = null; brouillon = copie(effectif(id)!); rendreDeck(); ctx.notifier(`Deck « ${nom} » revenu à sa version proposée.`); }
      ctx.apresChangement();
    } catch (e) {
      ctx.notifier(`Refusé : ${(e as Error).message ?? e}`);
    }
  }

  // ---------------------------------------------------------------- événements

  document.addEventListener('click', (ev) => {
    const el = (ev.target as HTMLElement).closest<HTMLElement>('[data-action^="deck-"]');
    if (!el) { if ((ev.target as HTMLElement).id === 'loupe-deck') { loupe = null; rendreLoupe(); } return; }
    const rang = Number(el.dataset.rang);
    switch (el.dataset.action) {
      case 'deck-ouvrir': ouvrir(el.dataset.id!); break;
      case 'deck-nouveau': ouvrir(''); break;
      case 'deck-fermer': fermer(); break;
      case 'deck-enregistrer': ev.preventDefault(); void enregistrer(); break;
      case 'deck-annuler': if (brouillon) { brouillon = copie(reference()); alerte = false; rendreDeck(); } break;
      case 'deck-abandonner': fermer(true); break;
      case 'deck-supprimer': void effacer('supprimer'); break;
      case 'deck-retablir': void effacer('retablir'); break;
      case 'deck-dupliquer': if (brouillon && fermer()) ouvrir('', { ...copie(brouillon), id: '', nom: `${brouillon.nom} (copie)`, nouveau: true, modifie_le: '' }); break;
      case 'deck-plus': if (brouillon?.cartes[rang]) { const c = carte(brouillon.cartes[rang]!.id); if (!c || brouillon.cartes[rang]!.n < (ctx.regles.exemplairesParRarete[c.rarete] ?? 99)) brouillon.cartes[rang]!.n++; majCartes(); majBilan(); } break;
      case 'deck-moins': if (brouillon?.cartes[rang]) { brouillon.cartes[rang]!.n--; if (brouillon.cartes[rang]!.n <= 0) brouillon.cartes.splice(rang, 1); majCartes(); majBilan(); } break;
      case 'deck-ajouter': ajouter(el.dataset.id!); break;
      case 'deck-loupe': loupe = el.dataset.id!; rendreLoupe(); break;
      case 'deck-loupe-fermer': loupe = null; rendreLoupe(); break;
      case 'deck-ouvrir-carte': {
        if (!fermer()) break;
        loupe = null; rendreLoupe();
        ctx.ouvrirCarte(el.dataset.id!);
        break;
      }
    }
  });
  const vue = $('vue-decks');
  vue.addEventListener('input', (ev) => {
    const el = ev.target as HTMLInputElement;
    if (!brouillon) return;
    if (el.dataset.d) { brouillon[el.dataset.d as (typeof TEXTES)[number]] = el.value; majBilan(); }
    else if (el.dataset.divinite && el.checked) { brouillon.divinite = el.dataset.divinite; majBilan(); }
    else if (el.dataset.sorte && el.checked) { brouillon.depart = el.dataset.sorte === 'depart'; majBilan(); }
    else if (el.dataset.empereurChoix) { brouillon.empereur = (el as unknown as HTMLSelectElement).value; majBilan(); }
    else if (el.id === 'd-chercher') proposer();
  });
  vue.addEventListener('submit', (ev) => ev.preventDefault());
  vue.addEventListener('keydown', (ev) => {
    const el = ev.target as HTMLElement;
    if (ev.key === 'Enter' && el.id === 'd-chercher') {
      ev.preventDefault();
      const premiere = propositions((el as HTMLInputElement).value).find((c) => (brouillon?.cartes.find((l) => l.id === c.id)?.n ?? 0) < (ctx.regles.exemplairesParRarete[c.rarete] ?? 99));
      if (premiere) ajouter(premiere.id);
    }
    if (ev.key === 'Enter' && el.dataset.action === 'deck-ouvrir') ouvrir(el.dataset.id!);
    if (brouillon && (ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') { ev.preventDefault(); void enregistrer(); }
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && loupe) { loupe = null; rendreLoupe(); } });

  return {
    /** Decks enregistrés dans la base, pas encore reportés (pour le résumé et l'en-tête). */
    modifies: () => [...docs.values()].sort((a, b) => a.nom.localeCompare(b.nom, 'fr')),
    lignes,
    ouvrir: (id: string) => ouvrir(id),
    /** Ferme le deck ouvert ; false s'il reste des changements non enregistrés. */
    fermer: () => fermer(),
    /** Ferme la loupe si elle est ouverte ; true si elle l'était. */
    fermerLoupe(): boolean { if (!loupe) return false; loupe = null; rendreLoupe(); return true; },
    rafraichir(): void { if (brouillon) { majCartes(); majBilan(); } else rendreListe(); },
    brancher(b: Base): void {
      base = b;
      b.collection('decks').onSnapshot((snap) => {
        const intact = !sale();
        pret = true;
        docs = new Map(snap.docs.map((x) => [x.id, normaliser(x.id, x.data(), !deDonnees(x.id))] as [string, DeckAtelier])
          // Un document déjà reporté dans data/decks-depart.json ne compte plus, tant que Julian ne remodifie pas le deck.
          .filter(([id, d]) => !(d.modifie_le && donnees.reportees[`decks/${id}`] === d.modifie_le)));
        if (brouillon && intact) { brouillon = copie(ouvert ? effectif(ouvert) ?? vierge() : vierge()); rendreDeck(); } else if (brouillon) majBilan(); else rendreListe();
        ctx.apresChangement();
      }, () => { pret = false; if (!brouillon) rendreListe(); });
    },
  };
}
