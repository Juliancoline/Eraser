// Atelier des cartes : les cartes dessinées comme en jeu, triées et filtrées, et une fiche où chaque champ se modifie.
// Les modifications ne touchent pas le jeu : elles sont enregistrées dans la base de l'artefact (collection « modifs »,
// un document par carte : champs changés, valeurs d'avant, date), et la carte porte l'étiquette « Modifiée ». Claude
// les lit ensuite et les reporte dans data/cartes (voir outils/atelier/LISEZMOI.md).

import { ajusterTextes, carteHtml, echapper, type Famille, type Fiche } from '../../src/interface/carte.ts';
import { iconeDivinite, iconeRarete, iconeRessource, installerDessins, logoSvg, PARCHEMIN_CLAIR, TEINTES } from '../../src/interface/dessin.ts';
import { installerInfobulles } from '../../src/interface/zoom.ts';
import { IMMOBILE, lireMouvement } from '../../src/moteur/notation.ts';
import { REGLES_PAR_DEFAUT } from '../../src/moteur/regles.ts';
import type { Deck, Mouvement } from '../../src/moteur/types.ts';

type Couts = Record<string, number | string>;
interface Carte {
  id: string; nom: string; deck: string; rarete: string; categorie: string;
  cout_dollars: number; cout_faveurs: Couts; cout_faveurs_texte: string;
  atk: number | string | null; pv: number | string | null; deplacement: string | number | null; portee: string | number | null;
  effet: string; types: string[]; archetype: string | null; decks: string[]; exemplaires: number;
  statut: string; note: string;
  /** Jetons (data/cartes/jetons.json) : cartes qui les invoquent. */
  invoque_par?: string[];
  _fichier: string; _famille: Famille; _largeur: number; _mots_cles: string[]; _jeton?: boolean;
  [champ: string]: unknown;
}
interface Modif { id: string; nom: string; champs: Record<string, unknown>; avant: Record<string, unknown>; modifie_le: string }
interface Base {
  collection(chemin: string): {
    doc(id: string): { set(v: unknown): Promise<void>; delete(): Promise<void> };
    onSnapshot(ok: (s: { docs: { id: string; data(): unknown }[] }) => void, erreur?: (e: unknown) => void): () => void;
  };
}

// ------------------------------------------------------------------ données de référence

const DECKS = [
  { nom: 'Khim Tay', famille: 'khim_tay', court: 'KHI' }, { nom: 'Héra', famille: 'hera', court: 'HÉR' },
  { nom: 'Filitus', famille: 'filitus', court: 'FIL' }, { nom: 'Renanda', famille: 'renanda', court: 'REN' },
  { nom: 'Universelles', famille: 'universelles', court: 'UNI' },
] as const;
const RARETES = ['Commun', 'Rare', 'Épique'];
const CATEGORIES = ['Pion', 'Sort', 'Bâtiment', 'Jeton'];
const FAVEURS = DECKS.slice(0, 4);

/** Petits dessins au trait, à la couleur du texte : la police de la charte n'a ni plume, ni flèche, ni croix. */
const trait = (chemin: string) => `<svg class="icone-trait" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="${chemin}"/></svg>`;
const ICONES = {
  plume: trait('M13.5 2.5C8.6 2.6 5.1 5.5 4.2 9.8l2 2c4.3-.9 7.2-4.4 7.3-9.3ZM2.5 13.5l6-6'),
  precedente: trait('M10 3 5 8l5 5'),
  suivante: trait('M6 3l5 5-5 5'),
  fermer: trait('M4 4l8 8M12 4l-8 8'),
  devient: trait('M2.5 8H13M9.5 4.5 13 8l-3.5 3.5'),
};
/** Fond des puces de la charte (--ui-puce) : les découpes des icônes de divinité se dessinent dans la couleur du fond. */
const FOND_PUCE = '#1a1714';

/** Champs de la fiche, dans l'ordre affiché. Tous se modifient, sauf l'id qui relie la carte au moteur. */
type Champ = { cle: string; libelle: string; genre: 'texte' | 'long' | 'nombre' | 'choix' | 'liste' | 'faveurs' | 'decks' | 'mouvement'; options?: string[]; large?: boolean };
const CHAMPS: Champ[] = [
  { cle: 'nom', libelle: 'Nom', genre: 'texte', large: true },
  { cle: 'deck', libelle: 'Deck', genre: 'choix', options: DECKS.map((d) => d.nom) },
  { cle: 'rarete', libelle: 'Rareté', genre: 'choix', options: RARETES },
  { cle: 'categorie', libelle: 'Catégorie', genre: 'choix', options: CATEGORIES.filter((c) => c !== 'Jeton') },
  { cle: 'cout_dollars', libelle: 'Coût en dollars', genre: 'nombre' },
  { cle: 'cout_faveurs', libelle: 'Coût en faveurs (nombre ou X)', genre: 'faveurs', large: true },
  { cle: 'cout_faveurs_texte', libelle: 'Coût en faveurs, texte du tableur', genre: 'texte' },
  { cle: 'exemplaires', libelle: 'Exemplaires', genre: 'nombre' },
  { cle: 'atk', libelle: 'ATK (nombre ou formule)', genre: 'texte' },
  { cle: 'pv', libelle: 'PV (nombre ou formule)', genre: 'texte' },
  { cle: 'deplacement', libelle: 'Déplacement (ex. 3 H V, 1 D, L)', genre: 'mouvement' },
  { cle: 'portee', libelle: 'Portée (ex. 4 H V)', genre: 'mouvement' },
  { cle: 'effet', libelle: 'Effet (une ligne par Passif / Actif)', genre: 'long', large: true },
  { cle: 'types', libelle: 'Types (séparés par des virgules)', genre: 'liste', large: true },
  { cle: 'archetype', libelle: 'Archétype', genre: 'texte' },
  { cle: 'decks', libelle: 'Decks dont il faut des faveurs', genre: 'decks', large: true },
  { cle: 'statut', libelle: 'Statut de conception', genre: 'texte' },
  { cle: 'note', libelle: 'Note de conception', genre: 'long', large: true },
];

/** Champs d'un jeton (data/cartes/jetons.json) : ni coût, ni rareté, ni effet. */
const CHAMPS_JETON: Champ[] = [
  { cle: 'nom', libelle: 'Nom', genre: 'texte', large: true },
  { cle: 'deck', libelle: 'Deck', genre: 'choix', options: DECKS.map((d) => d.nom) },
  { cle: 'types', libelle: 'Types (séparés par des virgules)', genre: 'liste' },
  { cle: 'atk', libelle: 'ATK', genre: 'nombre' },
  { cle: 'pv', libelle: 'PV', genre: 'nombre' },
  { cle: 'deplacement', libelle: 'Déplacement (ex. 3 H V, 1 D, L, 0)', genre: 'mouvement' },
  { cle: 'portee', libelle: 'Portée (ex. 4 H V)', genre: 'mouvement' },
  { cle: 'invoque_par', libelle: 'Invoqué par (une carte par ligne)', genre: 'long', large: true },
];
const champsDe = (c: Carte) => (c._jeton ? CHAMPS_JETON : CHAMPS);
const libelleDe = (k: string) => CHAMPS.find((f) => f.cle === k)?.libelle ?? CHAMPS_JETON.find((f) => f.cle === k)?.libelle ?? k;

// ------------------------------------------------------------------ état

let cartes: Carte[] = [];
let infoDonnees = { commit: '', genere_le: '' };
let modifs = new Map<string, Modif>();
let base: Base | null = null;
let etatBase: 'connexion' | 'ok' | 'absente' | 'erreur' = 'connexion';
const filtres = { texte: '', deck: new Set<string>(), rarete: new Set<string>(), categorie: new Set<string>(), seulementModifiees: false, tri: 'deck' };
let ouverte: string | null = null;
let brouillon: Carte | null = null;
let enregistrement = false;
let confirmerRetablir = false;
let alerteNonEnregistre = false;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const json = (v: unknown) => JSON.stringify(v ?? null);
const copie = <T>(v: T): T => structuredClone(v);

/** La carte telle qu'elle est maintenant : l'export, plus les modifications enregistrées. */
function effective(c: Carte): Carte {
  const m = modifs.get(c.id);
  const e = { ...c, ...(m ? copie(m.champs) : {}) } as Carte;
  e._famille = (DECKS.find((d) => d.nom === e.deck)?.famille ?? c._famille) as Famille;
  return e;
}

/** Champs qui diffèrent de l'export d'origine. */
function differences(origine: Carte, c: Carte): string[] {
  return champsDe(origine).map((f) => f.cle).filter((k) => json(origine[k]) !== json(c[k]));
}

// ------------------------------------------------------------------ dessin d'une carte

function mouvement(v: unknown): { m: Mouvement; erreur: string | null } {
  try { return { m: lireMouvement(v as string | number | null), erreur: null }; } catch (e) { return { m: IMMOBILE, erreur: (e as Error).message }; }
}

function fiche(c: Carte): Fiche {
  // Un jeton se dessine comme sur le plateau du jeu : fiche neutre « Jeton », sans coût ni texte.
  if (c._jeton) {
    return {
      nom: c.nom || '(sans nom)', famille: 'neutre', rarete: 'Jeton', categorie: 'Jeton', coutDollars: 0, coutFaveurs: {},
      atk: c.atk, pv: c.pv, deplacement: mouvement(c.deplacement).m, portee: mouvement(c.portee).m,
      types: c.types ?? [], motsCles: [], effet: '', largeur: 1,
    };
  }
  const pion = c.categorie === 'Pion';
  return {
    nom: c.nom || '(sans nom)', famille: c._famille, rarete: c.rarete, categorie: c.categorie,
    coutDollars: Number(c.cout_dollars) || 0, coutFaveurs: c.cout_faveurs as Fiche['coutFaveurs'],
    atk: pion ? c.atk : null, pv: c.categorie === 'Sort' ? null : c.pv,
    deplacement: pion ? mouvement(c.deplacement).m : undefined, portee: pion ? mouvement(c.portee).m : undefined,
    types: c.types ?? [], motsCles: c._mots_cles, effet: c.effet ?? '', largeur: c._largeur,
    ...(c.categorie === 'Bâtiment' ? { coutAmelioration: REGLES_PAR_DEFAUT.coutAmelioration } : {}),
  };
}

// ------------------------------------------------------------------ grille, tri et filtres

const ordreDeck = (c: Carte) => DECKS.findIndex((d) => d.famille === c._famille);
const coutTotal = (c: Carte) => (Number(c.cout_dollars) || 0) + Object.values(c.cout_faveurs ?? {}).reduce<number>((s, v) => s + (Number(v) || 0), 0);
const nombre = (v: unknown) => (typeof v === 'number' ? v : Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : -1);

function trier(liste: Carte[]): Carte[] {
  // Les jetons, sans rareté, viennent après les cartes de leur deck.
  const rangRarete = (c: Carte) => (c._jeton ? RARETES.length : RARETES.indexOf(c.rarete));
  const parDefaut = (a: Carte, b: Carte) => ordreDeck(a) - ordreDeck(b) || rangRarete(a) - rangRarete(b)
    || CATEGORIES.indexOf(a.categorie) - CATEGORIES.indexOf(b.categorie) || a.nom.localeCompare(b.nom, 'fr');
  const cle: Record<string, (a: Carte, b: Carte) => number> = {
    deck: parDefaut,
    nom: (a, b) => a.nom.localeCompare(b.nom, 'fr'),
    rarete: (a, b) => rangRarete(a) - rangRarete(b),
    categorie: (a, b) => CATEGORIES.indexOf(a.categorie) - CATEGORIES.indexOf(b.categorie),
    cout: (a, b) => coutTotal(a) - coutTotal(b),
    atk: (a, b) => nombre(b.atk) - nombre(a.atk),
    pv: (a, b) => nombre(b.pv) - nombre(a.pv),
    modif: (a, b) => Number(modifs.has(b.id)) - Number(modifs.has(a.id)),
  };
  return [...liste].sort((a, b) => cle[filtres.tri](a, b) || parDefaut(a, b));
}

function retenue(c: Carte): boolean {
  if (filtres.seulementModifiees && !modifs.has(c.id)) return false;
  if (filtres.deck.size && !filtres.deck.has(c._famille)) return false;
  if (filtres.rarete.size && !filtres.rarete.has(c.rarete)) return false;
  if (filtres.categorie.size && !filtres.categorie.has(c.categorie)) return false;
  const t = filtres.texte.trim().toLowerCase();
  if (!t) return true;
  return [c.id, c.nom, c.effet ?? '', c.deck, (c.types ?? []).join(' '), c.archetype ?? '', c.note ?? '', c.statut ?? '', c._jeton ? `jeton token ${(c.invoque_par ?? []).join(' ')}` : '']
    .join(' ').toLowerCase().includes(t);
}

function rendreGrille(): void {
  const liste = trier(cartes.map(effective).filter(retenue));
  $('grille').innerHTML = liste.length ? liste.map((c) => {
    const m = modifs.get(c.id);
    const exemplaires = c._jeton ? 'jeton' : c.exemplaires ? `×${c.exemplaires}` : '';
    return `<article class="tuile${m ? ' modifiee' : ''}${c.id === ouverte ? ' ouverte' : ''}" data-id="${echapper(c.id)}">
      ${carteHtml(fiche(c), { action: 'ouvrir', donnees: { id: c.id }, titre: `Ouvrir la fiche de ${c.nom}` })}
      ${m ? `<span class="ruban" title="Modifiée le ${echapper(dateLisible(m.modifie_le))}">${ICONES.plume} Modifiée</span>` : ''}
      <span class="pied-tuile"><span>${echapper(c.id)}</span><span>${exemplaires}</span></span>
    </article>`;
  }).join('') : '<p class="vide">Aucune carte ne correspond à ces filtres.</p>';
  ajusterTextes($('grille'));
  $('compte').textContent = `${liste.length} affichée${liste.length > 1 ? 's' : ''} sur ${cartes.length} (cartes et jetons)`;
  $('nb-modifiees').textContent = String(modifs.size);
  majEtat();
}

function rendrePuces(): void {
  const puces = (id: string, valeurs: { valeur: string; libelle: string; classe?: string; icone?: (active: boolean) => string }[], ensemble: Set<string>) => {
    $(id).innerHTML = valeurs.map((v) => `<button class="puce ${v.classe ?? ''}" data-filtre="${id}" data-valeur="${echapper(v.valeur)}" aria-pressed="${ensemble.has(v.valeur)}">${v.icone?.(ensemble.has(v.valeur)) ?? ''}${echapper(v.libelle)}</button>`).join('');
  };
  // Icône de la divinité (les universelles n'en ont pas) : claire sur la puce sombre, parchemin sur la puce active.
  const divinite = (f: string) => (f === 'universelles' ? undefined
    : (active: boolean) => iconeDivinite(f as Deck, active ? PARCHEMIN_CLAIR : TEINTES[f as Deck].clair, active ? TEINTES[f as Deck].base : FOND_PUCE));
  puces('filtre-deck', DECKS.map((d) => ({ valeur: d.famille, libelle: d.nom, classe: `deck-${d.famille}`, icone: divinite(d.famille) })), filtres.deck);
  puces('filtre-rarete', RARETES.map((r) => ({ valeur: r, libelle: r, icone: () => iconeRarete(r) })), filtres.rarete);
  puces('filtre-categorie', CATEGORIES.map((r) => ({ valeur: r, libelle: r })), filtres.categorie);
  $('seulement-modifiees').setAttribute('aria-pressed', String(filtres.seulementModifiees));
}

function dateLisible(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
}

function majEtat(): void {
  const enreg = {
    connexion: 'connexion à l\'enregistrement…',
    ok: 'enregistrement actif',
    absente: 'enregistrement indisponible : ouvrez la page sur claude.ai, connecté',
    erreur: 'enregistrement en erreur : rechargez la page',
  }[etatBase];
  $('etat').textContent = cartes.length
    ? `${cartes.filter((c) => !c._jeton).length} cartes et ${cartes.filter((c) => c._jeton).length} jetons · données du jeu au commit ${infoDonnees.commit} · ${modifs.size} modifiée${modifs.size > 1 ? 's' : ''} à reporter · ${enreg}`
    : $('etat').textContent;
  $('etat').className = `etat ${etatBase}`;
}

function notifier(texte: string): void {
  const n = $('notification');
  n.textContent = texte;
  n.classList.add('visible');
  clearTimeout((notifier as unknown as { t?: number }).t);
  (notifier as unknown as { t?: number }).t = window.setTimeout(() => n.classList.remove('visible'), 3500);
}

// ------------------------------------------------------------------ fiche d'une carte

const origine = (id: string) => cartes.find((c) => c.id === id)!;
const texteDe = (v: unknown): string => {
  if (v === null || v === undefined) return '';
  if (Array.isArray(v)) return v.join(', ');
  if (typeof v === 'object') {
    // Coût en faveurs : « 3 HÉR + 1 FIL ».
    return Object.entries(v as Couts).map(([d, n]) => `${n} ${DECKS.find((x) => x.famille === d)?.court ?? d}`).join(' + ') || 'aucun';
  }
  return String(v);
};
/** Texte d'un champ dans la fiche : « invoque_par » s'écrit une carte par ligne (des noms de cartes ont une virgule). */
const texteChamp = (k: string, v: unknown) => (k === 'invoque_par' && Array.isArray(v) ? v.join('\n') : texteDe(v));
const sale = () => !!brouillon && json(brouillon) !== json(effective(origine(brouillon.id)));

function ouvrir(id: string): void {
  if (sale() && brouillon!.id !== id) { alerteNonEnregistre = true; rendreEditeur(); return; }
  ouverte = id;
  brouillon = effective(origine(id));
  confirmerRetablir = false;
  alerteNonEnregistre = false;
  rendreEditeur();
  document.querySelectorAll('.tuile.ouverte').forEach((t) => t.classList.remove('ouverte'));
  document.querySelector(`.tuile[data-id="${CSS.escape(id)}"]`)?.classList.add('ouverte');
}

function fermer(forcer = false): void {
  if (!forcer && sale()) { alerteNonEnregistre = true; rendreEditeur(); return; }
  ouverte = null; brouillon = null; alerteNonEnregistre = false;
  $('editeur').hidden = true;
  document.querySelectorAll('.tuile.ouverte').forEach((t) => t.classList.remove('ouverte'));
}

function voisine(pas: number): void {
  const liste = trier(cartes.map(effective).filter(retenue));
  const i = liste.findIndex((c) => c.id === ouverte);
  const suivante = liste[(i + pas + liste.length) % liste.length];
  if (suivante) {
    ouvrir(suivante.id);
    document.querySelector(`.tuile[data-id="${CSS.escape(suivante.id)}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
}

function champHtml(f: Champ, c: Carte): string {
  const v = c[f.cle];
  const id = `champ-${f.cle}`;
  let saisie = '';
  if (f.genre === 'choix') {
    const options = [...new Set([...(f.options ?? []), texteDe(v)])].filter(Boolean);
    saisie = `<select id="${id}" data-champ="${f.cle}">${options.map((o) => `<option${o === v ? ' selected' : ''}>${echapper(o)}</option>`).join('')}</select>`;
  } else if (f.genre === 'long') {
    saisie = `<textarea id="${id}" data-champ="${f.cle}" rows="${f.cle === 'effet' ? 5 : 3}"></textarea>`;
  } else if (f.genre === 'faveurs') {
    const couts = (v ?? {}) as Couts;
    saisie = `<span class="faveurs">${FAVEURS.map((d) => `<label class="faveur deck-${d.famille}">${iconeRessource(d.famille as Deck)}<span>${d.court}</span><input data-champ="cout_faveurs" data-deck="${d.famille}" inputmode="numeric" value="${echapper(texteDe(couts[d.famille]))}" aria-label="Faveurs ${d.nom}"></label>`).join('')}</span>`;
  } else if (f.genre === 'decks') {
    const liste = (v ?? []) as string[];
    saisie = `<span class="cases-decks">${FAVEURS.map((d) => `<label class="deck-${d.famille}"><input type="checkbox" data-champ="decks" data-deck="${echapper(d.nom)}"${liste.includes(d.nom) ? ' checked' : ''}> ${d.nom}</label>`).join('')}</span>`;
  } else {
    const liste = f.cle === 'archetype' ? 'archetypes' : f.cle === 'statut' ? 'statuts' : f.cle === 'types' ? '' : '';
    saisie = `<input id="${id}" data-champ="${f.cle}"${f.genre === 'nombre' ? ' inputmode="numeric"' : ''}${liste ? ` list="${liste}"` : ''} autocomplete="off">`;
  }
  return `<div class="champ${f.large ? ' large' : ''}" data-cle="${f.cle}">
    <label class="etiquette" for="${id}">${f.libelle}</label>${saisie}
    <span class="avant"></span><span class="erreur"></span></div>`;
}

function listesDeSuggestions(): string {
  const valeurs = (k: string) => [...new Set(cartes.map((c) => c[k]).filter((x): x is string => typeof x === 'string' && x !== ''))].sort((a, b) => a.localeCompare(b, 'fr'));
  return ['archetype', 'statut'].map((k) => `<datalist id="${k === 'archetype' ? 'archetypes' : 'statuts'}">${valeurs(k).map((x) => `<option value="${echapper(x)}">`).join('')}</datalist>`).join('');
}

function rendreEditeur(): void {
  const ed = $('editeur');
  if (!brouillon || !ouverte) { ed.hidden = true; return; }
  const c = brouillon;
  const m = modifs.get(c.id);
  ed.hidden = false;
  ed.innerHTML = `<div class="tete-editeur">
      <button class="nav" data-action="precedente" aria-label="Carte précédente" title="Carte précédente (←)">${ICONES.precedente}</button>
      <div class="titre-fiche"><h2 id="titre-fiche"></h2><span class="meta">id <code>${echapper(c.id)}</code> · fichier <code>data/cartes/${echapper(c._fichier)}.json</code></span></div>
      <button class="nav" data-action="suivante" aria-label="Carte suivante" title="Carte suivante (→)">${ICONES.suivante}</button>
      <button class="nav" data-action="fermer" aria-label="Fermer" title="Fermer (Échap)">${ICONES.fermer}</button>
    </div>
    <div class="defile">
      <div class="apercus" id="apercus"></div>
      ${m ? `<p class="deja">${ICONES.plume}<span>Modifiée le ${echapper(dateLisible(m.modifie_le))} : ${Object.keys(m.champs).length} champ(s), pas encore reportée${Object.keys(m.champs).length > 1 ? 's' : ''} dans le jeu.</span></p>` : ''}
      <form class="formulaire" id="formulaire" autocomplete="off">${champsDe(c).map((f) => champHtml(f, c)).join('')}</form>
      ${listesDeSuggestions()}
    </div>
    <div class="pied-editeur">
      ${alerteNonEnregistre ? `<p class="alerte">Changements non enregistrés.
        <button class="bouton principal" data-action="enregistrer">Enregistrer</button>
        <button class="bouton" data-action="abandonner">Abandonner</button></p>` : ''}
      <p class="statut-fiche" id="statut-fiche"></p>
      <div class="actions">
        <button class="bouton principal" data-action="enregistrer" id="bouton-enregistrer">Enregistrer</button>
        <button class="bouton" data-action="annuler-saisie" id="bouton-annuler">Annuler la saisie</button>
        ${m ? `<button class="bouton danger" data-action="retablir">${confirmerRetablir ? 'Confirmer : revenir à la carte du jeu' : 'Revenir à la carte du jeu'}</button>` : ''}
      </div>
    </div>`;
  // Valeurs posées par propriété : jamais de texte de la base dans le HTML.
  for (const el of ed.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input[id^="champ-"], textarea[id^="champ-"]')) el.value = texteChamp(el.dataset.champ!, c[el.dataset.champ!]);
  majFiche();
}

/** Après chaque saisie : aperçu, champs changés (avec la valeur d'avant), erreurs, état des boutons. */
function majFiche(): void {
  if (!brouillon) return;
  const c = brouillon;
  const o = origine(c.id);
  const e = effective(o);
  $('titre-fiche').textContent = c.nom || '(sans nom)';
  const changes = new Set(differences(o, c));
  const avant = changes.size ? `<figure><figcaption>Dans le jeu</figcaption>${carteHtml(fiche(o), { classes: ['grande'], largeur: '11rem' })}</figure>` : '';
  $('apercus').innerHTML = `${avant}<figure><figcaption>${changes.size ? 'Modifiée' : 'Dans le jeu'}</figcaption>${carteHtml(fiche(c), { classes: ['grande'], largeur: changes.size ? '13rem' : '15rem' })}</figure>`;
  ajusterTextes($('apercus'));
  const erreurs = erreursDe(c);
  for (const champ of document.querySelectorAll<HTMLElement>('#formulaire .champ')) {
    const k = champ.dataset.cle!;
    const change = changes.has(k);
    champ.classList.toggle('change', change);
    champ.querySelector('.avant')!.textContent = change ? `Dans le jeu : ${texteChamp(k, o[k]) || '(vide)'}` : '';
    champ.querySelector('.erreur')!.textContent = erreurs[k] ?? '';
  }
  const nonEnregistre = json(c) !== json(e);
  const nbErreurs = Object.keys(erreurs).length;
  $('statut-fiche').textContent = nbErreurs ? `${nbErreurs} champ(s) à corriger avant d'enregistrer.`
    : nonEnregistre ? `Changements non enregistrés (${changes.size} champ${changes.size > 1 ? 's' : ''} différent${changes.size > 1 ? 's' : ''} du jeu).`
      : changes.size ? `Enregistrée : ${changes.size} champ${changes.size > 1 ? 's' : ''} différent${changes.size > 1 ? 's' : ''} du jeu, à reporter.` : 'Identique à la carte du jeu.';
  ($('bouton-enregistrer') as HTMLButtonElement).disabled = !nonEnregistre || nbErreurs > 0 || enregistrement || etatBase !== 'ok';
  ($('bouton-annuler') as HTMLButtonElement).disabled = !nonEnregistre;
}

function erreursDe(c: Carte): Record<string, string> {
  const r: Record<string, string> = {};
  if (!String(c.nom ?? '').trim()) r.nom = 'Le nom ne peut pas être vide.';
  // Un jeton n'a pas de formule : le moteur lit son ATK et ses PV comme des nombres.
  for (const k of c._jeton ? ['atk', 'pv'] : ['cout_dollars', 'exemplaires']) if (!Number.isInteger(c[k]) || (c[k] as number) < 0) r[k] = 'Un nombre entier, 0 ou plus.';
  if (c._jeton && c.pv === 0) r.pv = 'Au moins 1 PV.';
  for (const [d, v] of Object.entries(c.cout_faveurs ?? {})) if (v !== 'X' && (!Number.isInteger(v) || (v as number) < 0)) r.cout_faveurs = `${d} : un nombre entier ou X.`;
  for (const k of ['deplacement', 'portee']) { const e = mouvement(c[k]).erreur; if (e) r[k] = e; }
  return r;
}

/** Valeur d'un champ à partir de sa saisie ; une saisie inchangée garde exactement la valeur d'origine (et son type). */
function lireChamp(k: string, texte: string, avant: unknown): unknown {
  if (texte === texteChamp(k, avant)) return avant;
  const t = texte.trim();
  if (k === 'invoque_par') return t ? t.split('\n').map((x) => x.trim()).filter(Boolean) : [];
  if (k === 'types') return t ? t.split(',').map((x) => x.trim()).filter(Boolean) : [];
  if (['cout_dollars', 'exemplaires'].includes(k)) return t === '' ? 0 : /^-?\d+$/.test(t) ? Number(t) : t;
  if (['atk', 'pv', 'deplacement', 'portee', 'archetype'].includes(k)) {
    if (t === '') return null;
    return k !== 'archetype' && /^\d+$/.test(t) ? Number(t) : t;
  }
  return texte;
}

function saisir(el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement): void {
  if (!brouillon) return;
  const k = el.dataset.champ!;
  const e = effective(origine(brouillon.id));
  if (k === 'cout_faveurs') {
    const couts: Couts = {};
    for (const d of FAVEURS) {
      const brut = (document.querySelector<HTMLInputElement>(`[data-champ="cout_faveurs"][data-deck="${d.famille}"]`)?.value ?? '').trim();
      if (brut === '' || brut === '0') continue;
      couts[d.famille] = /^x$/i.test(brut) ? 'X' : /^\d+$/.test(brut) ? Number(brut) : brut;
    }
    // Garder l'ordre et l'objet d'origine si rien n'a changé.
    brouillon.cout_faveurs = json(Object.entries(couts).sort()) === json(Object.entries(e.cout_faveurs ?? {}).sort()) ? copie(e.cout_faveurs) : couts;
  } else if (k === 'decks') {
    const coches = FAVEURS.map((d) => d.nom).filter((n) => document.querySelector<HTMLInputElement>(`[data-champ="decks"][data-deck="${CSS.escape(n)}"]`)?.checked);
    brouillon.decks = json([...coches].sort()) === json([...(e.decks ?? [])].sort()) ? copie(e.decks) : coches;
  } else {
    brouillon[k] = lireChamp(k, el.value, e[k]);
    if (k === 'deck') brouillon._famille = (DECKS.find((d) => d.nom === el.value)?.famille ?? brouillon._famille) as Famille;
  }
  majFiche();
}

async function enregistrer(): Promise<void> {
  if (!brouillon || !base || enregistrement) return;
  const c = brouillon;
  const o = origine(c.id);
  if (Object.keys(erreursDe(c)).length) return;
  const champs = differences(o, c);
  enregistrement = true;
  majFiche();
  try {
    const doc = base.collection('modifs').doc(c.id);
    if (!champs.length) await doc.delete();
    else {
      const m: Modif = {
        id: c.id, nom: o.nom,
        champs: Object.fromEntries(champs.map((k) => [k, c[k]])),
        avant: Object.fromEntries(champs.map((k) => [k, o[k] ?? null])),
        modifie_le: new Date().toISOString(),
      };
      await doc.set(m);
      modifs.set(c.id, m);
    }
    if (!champs.length) modifs.delete(c.id);
    notifier(champs.length ? `« ${c.nom} » enregistrée : ${champs.length} champ(s) modifié(s).` : `« ${o.nom} » est revenue à la carte du jeu.`);
    alerteNonEnregistre = false;
    brouillon = effective(o);
    rendreGrille();
    rendreEditeur();
  } catch (e) {
    notifier(`Enregistrement refusé : ${(e as Error).message ?? e}`);
  } finally {
    enregistrement = false;
    majFiche();
  }
}

async function retablir(): Promise<void> {
  if (!brouillon || !base) return;
  if (!confirmerRetablir) { confirmerRetablir = true; rendreEditeur(); return; }
  const o = origine(brouillon.id);
  try {
    await base.collection('modifs').doc(o.id).delete();
    modifs.delete(o.id);
    brouillon = effective(o);
    confirmerRetablir = false;
    notifier(`« ${o.nom} » est revenue à la carte du jeu.`);
    rendreGrille();
    rendreEditeur();
  } catch (e) {
    notifier(`Suppression refusée : ${(e as Error).message ?? e}`);
  }
}

// ------------------------------------------------------------------ résumé des modifications

function texteResume(): string {
  const liste = [...modifs.values()].sort((a, b) => a.id.localeCompare(b.id));
  if (!liste.length) return 'Aucune carte modifiée.';
  return liste.map((m) => `${m.nom} (${m.id}), modifiée le ${dateLisible(m.modifie_le)} :\n${Object.keys(m.champs).map((k) =>
    `  - ${libelleDe(k)} : ${texteChamp(k, m.avant[k]) || '(vide)'} → ${texteChamp(k, m.champs[k]) || '(vide)'}`).join('\n')}`).join('\n\n');
}

function rendreResume(): void {
  const r = $('resume');
  const liste = [...modifs.values()].sort((a, b) => (b.modifie_le ?? '').localeCompare(a.modifie_le ?? ''));
  r.innerHTML = `<div class="boite">
    <div class="tete-resume"><h2>Résumé des modifications (${liste.length})</h2><button class="nav" data-action="fermer-resume" aria-label="Fermer">${ICONES.fermer}</button></div>
    <p class="meta">Ce que Claude reportera dans le jeu quand vous le lui demanderez. Chaque ligne : valeur dans le jeu ${ICONES.devient} nouvelle valeur.</p>
    <div class="liste-resume">${liste.length ? liste.map((m) => `<section>
      <h3><button class="lien" data-action="ouvrir-depuis-resume" data-id="${echapper(m.id)}">${echapper(m.nom)}</button> <span class="meta">${echapper(m.id)} · ${echapper(dateLisible(m.modifie_le))}</span></h3>
      <table><tbody>${Object.keys(m.champs).map((k) => `<tr><th>${echapper(libelleDe(k))}</th>
        <td class="ancien">${echapper(texteChamp(k, m.avant[k]) || '(vide)')}</td><td class="fleche">${ICONES.devient}</td><td class="nouveau">${echapper(texteChamp(k, m.champs[k]) || '(vide)')}</td></tr>`).join('')}</tbody></table>
    </section>`).join('') : '<p class="vide">Aucune carte modifiée pour l\'instant.</p>'}</div>
    <div class="actions"><button class="bouton principal" data-action="copier-resume"${liste.length ? '' : ' disabled'}>Copier le résumé</button></div>
  </div>`;
  r.hidden = false;
}

// ------------------------------------------------------------------ événements

document.addEventListener('click', (ev) => {
  const el = (ev.target as HTMLElement).closest<HTMLElement>('[data-action], [data-filtre]');
  if (!el) {
    if ((ev.target as HTMLElement).id === 'resume') $('resume').hidden = true;
    return;
  }
  if (el.dataset.filtre) {
    const ens = { 'filtre-deck': filtres.deck, 'filtre-rarete': filtres.rarete, 'filtre-categorie': filtres.categorie }[el.dataset.filtre]!;
    const v = el.dataset.valeur!;
    if (ens.has(v)) ens.delete(v); else ens.add(v);
    rendrePuces(); rendreGrille(); retenir();
    return;
  }
  switch (el.dataset.action) {
    case 'ouvrir': ouvrir(el.dataset.id!); break;
    case 'fermer': fermer(); break;
    case 'precedente': voisine(-1); break;
    case 'suivante': voisine(1); break;
    case 'enregistrer': ev.preventDefault(); void enregistrer(); break;
    case 'abandonner': {
      const cible = ouverte;
      alerteNonEnregistre = false;
      if (brouillon) brouillon = effective(origine(brouillon.id));
      rendreEditeur();
      if (cible) fermer(true);
      break;
    }
    case 'annuler-saisie': if (brouillon) { brouillon = effective(origine(brouillon.id)); alerteNonEnregistre = false; rendreEditeur(); } break;
    case 'retablir': void retablir(); break;
    case 'fermer-resume': $('resume').hidden = true; break;
    case 'ouvrir-depuis-resume': $('resume').hidden = true; ouvrir(el.dataset.id!); break;
    case 'copier-resume':
      navigator.clipboard.writeText(texteResume()).then(() => notifier('Résumé copié.'), () => notifier('Copie refusée par le navigateur.'));
      break;
  }
});

document.addEventListener('keydown', (ev) => {
  const el = ev.target as HTMLElement;
  if (ev.key === 'Enter' && el.dataset.action === 'ouvrir') { ouvrir(el.dataset.id!); return; }
  if (ev.key === 'Escape') { if (!$('resume').hidden) $('resume').hidden = true; else if (ouverte) fermer(); return; }
  const enSaisie = ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
  if (ouverte && !enSaisie && (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight')) voisine(ev.key === 'ArrowLeft' ? -1 : 1);
  if (ouverte && (ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') { ev.preventDefault(); void enregistrer(); }
});

$('editeur').addEventListener('input', (ev) => {
  const el = ev.target as HTMLInputElement;
  if (el.dataset.champ) saisir(el);
});
$('editeur').addEventListener('submit', (ev) => ev.preventDefault());
$('recherche').addEventListener('input', (ev) => { filtres.texte = (ev.target as HTMLInputElement).value; rendreGrille(); });
$('tri').addEventListener('change', (ev) => { filtres.tri = (ev.target as HTMLSelectElement).value; rendreGrille(); retenir(); });
$('seulement-modifiees').addEventListener('click', () => { filtres.seulementModifiees = !filtres.seulementModifiees; rendrePuces(); rendreGrille(); retenir(); });
$('ouvrir-resume').addEventListener('click', rendreResume);
$('taille').addEventListener('input', (ev) => {
  document.documentElement.style.setProperty('--taille-carte', `${(ev.target as HTMLInputElement).value}rem`);
  ajusterTextes($('grille'));
  retenir();
});

/** Tri, filtres et taille gardés dans ce navigateur (commodité seulement). */
function retenir(): void {
  try {
    localStorage.setItem('atelier-cartes', JSON.stringify({
      deck: [...filtres.deck], rarete: [...filtres.rarete], categorie: [...filtres.categorie],
      tri: filtres.tri, modifiees: filtres.seulementModifiees, taille: ($('taille') as HTMLInputElement).value,
    }));
  } catch { /* stockage indisponible */ }
}
function relire(): void {
  try {
    const r = JSON.parse(localStorage.getItem('atelier-cartes') ?? 'null');
    if (!r) return;
    for (const k of ['deck', 'rarete', 'categorie'] as const) (r[k] ?? []).forEach((v: string) => filtres[k].add(v));
    if (r.tri) filtres.tri = r.tri;
    filtres.seulementModifiees = !!r.modifiees;
    if (r.taille) { ($('taille') as HTMLInputElement).value = r.taille; document.documentElement.style.setProperty('--taille-carte', `${r.taille}rem`); }
    ($('tri') as HTMLSelectElement).value = filtres.tri;
  } catch { /* rien */ }
}

// ------------------------------------------------------------------ chargement

async function brancherBase(): Promise<void> {
  // window.claude n'existe que dans la page publiée ; on l'attend un peu, sans jamais faire semblant d'enregistrer.
  let claude: { use(n: string): Promise<unknown> } | undefined;
  for (let i = 0; i < 25 && !claude; i++) {
    claude = (window as unknown as { claude?: { use(n: string): Promise<unknown> } }).claude;
    if (!claude) await new Promise((r) => setTimeout(r, 200));
  }
  if (!claude?.use) { etatBase = 'absente'; majEtat(); return; }
  const delai = window.setTimeout(() => { if (etatBase === 'connexion') { etatBase = 'erreur'; majEtat(); } }, 15000);
  try { base = (await claude.use('db')) as Base | null; } catch { base = null; }
  if (!base) { clearTimeout(delai); etatBase = 'absente'; majEtat(); return; }
  base.collection('modifs').onSnapshot((snap) => {
    clearTimeout(delai);
    etatBase = 'ok';
    modifs = new Map(snap.docs.map((d) => {
      const m = d.data() as Modif;
      return [d.id, { ...m, id: d.id, champs: m.champs ?? {}, avant: m.avant ?? {} }];
    }).filter(([id]) => cartes.some((c) => c.id === id)) as [string, Modif][]);
    rendreGrille();
    if (brouillon && !sale()) { brouillon = effective(origine(brouillon.id)); rendreEditeur(); } else majFiche();
    if (!$('resume').hidden) rendreResume();
  }, () => { clearTimeout(delai); etatBase = 'erreur'; majEtat(); });
}

async function demarrer(): Promise<void> {
  // Dégradés et grain partagés par les dessins (gemmes, sceaux, icônes des puces), puis le logo de la charte.
  installerDessins();
  const logo = document.querySelector<HTMLElement>('.tete .logo');
  if (logo) logo.innerHTML = logoSvg(PARCHEMIN_CLAIR);
  installerInfobulles();
  relire();
  rendrePuces();
  try {
    const r = await fetch('./cartes.json');
    if (!r.ok) throw new Error(`réponse ${r.status}`);
    const donnees = await r.json() as { commit: string; genere_le: string; cartes: Carte[] };
    cartes = donnees.cartes;
    infoDonnees = { commit: donnees.commit, genere_le: donnees.genere_le };
  } catch (e) {
    $('etat').textContent = `Impossible de lire les cartes (${(e as Error).message}).`;
    return;
  }
  rendreGrille();
  void brancherBase();
}

void demarrer();
