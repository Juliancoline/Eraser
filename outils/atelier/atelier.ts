// Atelier des cartes : les cartes dessinées comme en jeu, triées et filtrées, et une fiche où chaque champ se modifie.
// Les modifications ne touchent pas le jeu : elles sont enregistrées dans la base de l'artefact (collection « modifs »,
// un document par carte : champs changés, valeurs d'avant, date), et la carte porte l'étiquette « Modifiée ». Claude
// les lit ensuite et les reporte dans data/cartes (voir outils/atelier/LISEZMOI.md).
// On y crée aussi des cartes (cartes de deck, cartes « Récompense » obtenues par les quêtes, jetons) : document marqué
// « nouvelle », qui porte tous les champs. L'onglet « Quêtes » est dans quetes.ts, l'onglet « Statistiques » dans statistiques.ts,
// l'onglet « Decks » (decks de départ du mode « un deck par joueur », cartes à revoir pour ce mode) dans decks.ts,
// l'onglet « Mots-clés et effets » (règles des mots-clés et des effets spéciaux du plateau) dans lexique.ts, l'onglet
// « Paquets » (types de paquets, taux, versions, gains, cadeau, simulateur ; étape 6) dans paquets.ts.

import { ajusterTextes, carteHtml, COUT_FILTRE_MAX, echapper, type Famille, type Fiche } from '../../src/interface/carte.ts';
import { iconeDivinite, iconeRarete, iconeRessource, installerDessins, logoSvg, MOTS_CLES, PARCHEMIN_CLAIR, TEINTES } from '../../src/interface/dessin.ts';
import { empreinteIllustration } from '../../src/interface/illustrations.ts';
import { installerInfobulles } from '../../src/interface/zoom.ts';
import { ARCHETYPES, archetypeDe, ecartsArchetype } from '../../src/moteur/archetypes.ts';
import { IMMOBILE, lireMouvement } from '../../src/moteur/notation.ts';
import { REGLES_PAR_DEFAUT } from '../../src/moteur/regles.ts';
import type { Deck, Mouvement } from '../../src/moteur/types.ts';
import { installerDecks, type Revoir } from './decks.ts';
import { installerLexique } from './lexique.ts';
import { installerPaquets } from './paquets.ts';
import { installerEnLigne } from './en-ligne.ts';
import { installerImages, typesDecrits, type ConsignesImages, type TypeTrouve } from './images.ts';
import { installerArchetypes, type PionDuJeu } from './archetypes.ts';
import { promptComplet as promptImage } from './prompt-image.ts';
import { installerQuetes, type Base } from './quetes.ts';
import { installerStatistiques, type CarteStat } from './statistiques.ts';

type Couts = Record<string, number | string>;
interface Carte {
  id: string; nom: string; deck: string; rarete: string; categorie: string;
  cout_dollars: number; cout_faveurs: Couts; cout_faveurs_texte: string;
  atk: number | string | null; pv: number | string | null; deplacement: string | number | null; portee: string | number | null;
  effet: string; types: string[]; archetype: string | null; decks: string[]; exemplaires: number;
  statut: string; note: string;
  /** Texte d'ambiance, en italique au bas de la carte (vide : rien). */
  ambiance: string;
  /** Histoire de la carte (lore), lue dans le jeu à côté de la carte en grand (vide : « pas encore écrite »). */
  lore?: string;
  /** Description de l'image (17/12/2026) : ce que l'illustration doit montrer, pour Claude, qui y ajoute le style commun. */
  description_image?: string;
  /** Jetons (data/cartes/jetons.json) : cartes qui les invoquent. */
  invoque_par?: string[];
  /** Mots-clés d'un jeton (les cartes tiennent les leurs de leur traduction, ou de leur texte). */
  mots_cles?: string[];
  _fichier: string; _famille: Famille; _largeur: number; _mots_cles: string[]; _jeton?: boolean;
  /** Carte « Récompense » (data/cartes/recompenses.json) : obtenue par une quête, jamais piochée. */
  _recompense?: boolean;
  /** Carte Empereur (data/cartes/empereurs.json) : chaque deck en choisit une, hors de ses 40 cartes. */
  _empereur?: boolean;
  /** Carte créée dans l'atelier, pas encore dans le jeu. */
  _nouvelle?: boolean;
  /** Déplacement et portée pris du gabarit de son archétype, changé dans l'onglet « Archétypes » et pas encore reporté. */
  _gabaritAtelier?: boolean;
  [champ: string]: unknown;
}
/** Ce qu'on crée : une carte d'un deck, une carte « Récompense », un Empereur, un jeton. */
type Genre = 'carte' | 'recompense' | 'empereur' | 'jeton';
interface Modif {
  id: string; nom: string; champs: Record<string, unknown>; avant: Record<string, unknown>; modifie_le: string;
  /** Carte créée dans l'atelier : « champs » porte alors tous ses champs. */
  nouvelle?: boolean; genre?: Genre;
}

// ------------------------------------------------------------------ données de référence

const DECKS = [
  { nom: 'Khim Tay', famille: 'khim_tay', court: 'KHI', fichier: 'khim-tay' }, { nom: 'Héra', famille: 'hera', court: 'HÉR', fichier: 'hera' },
  { nom: 'Filitus', famille: 'filitus', court: 'FIL', fichier: 'filitus' }, { nom: 'Renanda', famille: 'renanda', court: 'REN', fichier: 'renanda' },
  { nom: 'Universelles', famille: 'universelles', court: 'UNI', fichier: 'universelles' },
] as const;
const RARETES = ['Commun', 'Rare', 'Épique'];
/** Puces du filtre. « Jeton » et « Récompense » ne sont pas des natures de carte : une récompense reste un pion, un sort ou un bâtiment. */
const CATEGORIES = ['Pion', 'Sort', 'Bâtiment', 'Empereur', 'Jeton', 'Récompense'];
const NATURES = ['Pion', 'Sort', 'Bâtiment'];
const GENRES: { genre: Genre; libelle: string; aide: string }[] = [
  { genre: 'carte', libelle: 'Carte d\'un deck', aide: 'Une carte ordinaire, piochée dans son deck.' },
  { genre: 'recompense', libelle: 'Carte Récompense', aide: 'Un pion, un sort ou un bâtiment qu\'on n\'obtient que par une quête : il va dans la main de celui qui la termine, qui le joue en payant son coût. Dans aucun deck.' },
  { genre: 'empereur', libelle: 'Empereur', aide: 'Chaque deck choisit un Empereur, hors de ses 40 cartes ; le Faux-Empereur en est la copie exacte. Ses PV, son ATK, ses déplacements et ses capacités (« au début de votre tour, gagnez 1 faveur Héra »…) font le style du deck. Il s\'obtient comme une carte, au taux d\'une épique.' },
  { genre: 'jeton', libelle: 'Jeton', aide: 'Un pion invoqué par un effet : ni coût, ni rareté ; un effet écrit si besoin.' },
];
const FAVEURS = DECKS.slice(0, 4);

/** Petits dessins au trait, à la couleur du texte : la police de la charte n'a ni plume, ni flèche, ni croix. */
const trait = (chemin: string) => `<svg class="icone-trait" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="${chemin}"/></svg>`;
const ICONES = {
  plume: trait('M13.5 2.5C8.6 2.6 5.1 5.5 4.2 9.8l2 2c4.3-.9 7.2-4.4 7.3-9.3ZM2.5 13.5l6-6'),
  precedente: trait('M10 3 5 8l5 5'),
  suivante: trait('M6 3l5 5-5 5'),
  plus: trait('M8 3v10M3 8h10'),
  etoile: trait('M8 2.2l1.7 3.7 4 .5-3 2.8.8 4L8 11.2l-3.5 2 .8-4-3-2.8 4-.5Z'),
  fermer: trait('M4 4l8 8M12 4l-8 8'),
  devient: trait('M2.5 8H13M9.5 4.5 13 8l-3.5 3.5'),
  drapeau: trait('M4 14.5V2.5M4 3h8l-2 2.8L12 8.6H4'),
};
/** Fond des puces de la charte (--ui-puce) : les découpes des icônes de divinité se dessinent dans la couleur du fond. */
const FOND_PUCE = '#1a1714';

/** Champs de la fiche, dans l'ordre affiché. Tous se modifient, sauf l'id qui relie la carte au moteur. */
type Champ = {
  cle: string; libelle: string; genre: 'texte' | 'long' | 'nombre' | 'choix' | 'liste' | 'faveurs' | 'decks' | 'mouvement'; options?: string[]; large?: boolean;
  /** Titre d'une section de la fiche, écrit au-dessus du champ. */
  section?: string;
};
/**
 * Section « Description de l'image » (demande de Julian du 17/12/2026) : le texte destiné à Claude pour générer
 * l'illustration de la carte. Le prompt complet ajoute le style commun, le format et la couleur de data/images-cartes.json.
 */
const CHAMP_IMAGE: Champ = { cle: 'description_image', libelle: "Ce que l'illustration doit montrer : sujet, action, décor, lumière (le style commun s'y ajoute)", genre: 'long', large: true, section: "Description de l'image (pour Claude)" };
const CHAMPS: Champ[] = [
  { cle: 'nom', libelle: 'Nom', genre: 'texte', large: true },
  { cle: 'deck', libelle: 'Deck', genre: 'choix', options: DECKS.map((d) => d.nom) },
  { cle: 'rarete', libelle: 'Rareté', genre: 'choix', options: RARETES },
  { cle: 'categorie', libelle: 'Catégorie', genre: 'choix', options: NATURES },
  { cle: 'cout_dollars', libelle: 'Coût en PO (Pièces d\'Or)', genre: 'nombre' },
  { cle: 'cout_faveurs', libelle: 'Coût en faveurs (nombre ou X)', genre: 'faveurs', large: true },
  { cle: 'cout_faveurs_texte', libelle: 'Coût en faveurs, texte du tableur', genre: 'texte' },
  { cle: 'exemplaires', libelle: 'Exemplaires', genre: 'nombre' },
  { cle: 'atk', libelle: 'ATK (nombre ou formule)', genre: 'texte' },
  { cle: 'pv', libelle: 'PV (nombre ou formule)', genre: 'texte' },
  { cle: 'deplacement', libelle: 'Déplacement (ex. 3 H V, 1 D, L, 2-4 H V)', genre: 'mouvement' },
  { cle: 'portee', libelle: 'Portée (ex. 4 H V, 2-4 H V)', genre: 'mouvement' },
  { cle: 'effet', libelle: 'Effet (une ligne par Passif / Actif)', genre: 'long', large: true },
  { cle: 'ambiance', libelle: "Texte d'ambiance (en italique au bas de la carte, sans effet sur le jeu)", genre: 'long', large: true },
  { cle: 'lore', libelle: "Histoire de la carte (lore : lue dans le jeu à côté de la carte en grand, au clic droit)", genre: 'long', large: true },
  { cle: 'types', libelle: 'Types (séparés par des virgules ; l\'archétype est le type qui dit comment le pion se déplace et attaque)', genre: 'liste', large: true },
  { cle: 'decks', libelle: 'Decks dont il faut des faveurs', genre: 'decks', large: true },
  { cle: 'statut', libelle: 'Statut de conception', genre: 'texte' },
  { cle: 'note', libelle: 'Note de conception', genre: 'long', large: true },
  CHAMP_IMAGE,
];

/**
 * Champs d'un jeton (data/cartes/jetons.json) : ni coût, ni rareté ; un effet écrit si le jeton en a un (depuis le
 * 15/12/2026 : Zal'Dry, Tombe), traduit pour le moteur comme une carte, et un texte d'ambiance si on veut.
 */
const CHAMPS_JETON: Champ[] = [
  { cle: 'nom', libelle: 'Nom', genre: 'texte', large: true },
  { cle: 'deck', libelle: 'Deck', genre: 'choix', options: DECKS.map((d) => d.nom) },
  { cle: 'types', libelle: 'Types (séparés par des virgules)', genre: 'liste' },
  { cle: 'atk', libelle: 'ATK', genre: 'nombre' },
  { cle: 'pv', libelle: 'PV', genre: 'nombre' },
  { cle: 'deplacement', libelle: 'Déplacement (ex. 3 H V, 1 D, L, 0, 2-4 H V)', genre: 'mouvement' },
  { cle: 'portee', libelle: 'Portée (ex. 4 H V, 2-4 H V)', genre: 'mouvement' },
  { cle: 'mots_cles', libelle: 'Mots-clés (séparés par des virgules)', genre: 'liste', large: true },
  { cle: 'effet', libelle: 'Effet (une ligne par Passif / Actif ; vide si le jeton n\'a que ses mots-clés)', genre: 'long', large: true },
  { cle: 'invoque_par', libelle: 'Invoqué par (une carte par ligne)', genre: 'long', large: true },
  { cle: 'ambiance', libelle: "Texte d'ambiance (en italique au bas de la carte, sans effet sur le jeu)", genre: 'long', large: true },
  CHAMP_IMAGE,
];
const champsDe = (c: Carte) => (c._jeton ? CHAMPS_JETON : CHAMPS);
const libelleDe = (k: string) => CHAMPS.find((f) => f.cle === k)?.libelle ?? CHAMPS_JETON.find((f) => f.cle === k)?.libelle ?? k;

// ------------------------------------------------------------------ état

/** Les cartes et les jetons du jeu (cartes.json), puis celles créées dans l'atelier, pas encore dans le jeu. */
let exportees: Carte[] = [];
let cartes: Carte[] = [];
let infoDonnees = { commit: '', genere_le: '' };
/** Documents « modifs » déjà reportés dans le jeu (id → date du document reporté) : la page les ignore, voir LISEZMOI.md. */
let reportees: Record<string, string> = {};
let modifs = new Map<string, Modif>();
let base: Base | null = null;
let etatBase: 'connexion' | 'ok' | 'absente' | 'erreur' = 'connexion';
const filtres = { texte: '', deck: new Set<string>(), rarete: new Set<string>(), categorie: new Set<string>(), cout: new Set<string>(), archetype: new Set<string>(), illustration: new Set<string>(), seulementModifiees: false, aRevoir: false, horsGabarit: false, tri: 'deck' };

/**
 * Archétype d'une carte (16/12/2026) : celui de ses types qui dit comment un pion se déplace et attaque
 * (data/archetypes.json). Seuls les pions et les jetons en ont un ; SANS_ARCHETYPE marque un pion qui n'en a pas.
 */
const SANS_ARCHETYPE = 'Sans archétype';
const aDesArchetypes = (c: Carte) => c.categorie === 'Pion' || !!c._jeton;
// Les gabarits sont ceux de l'onglet « Archétypes » quand Julian en a changé (20/12/2026), sinon ceux du jeu.
const listeArchetypes = () => archetypesAtelier?.liste() ?? ARCHETYPES;
const archetypeCarte = (c: Carte) => (aDesArchetypes(c) ? archetypeDe(c.types, c, listeArchetypes()) : null);
/** Écarts d'un pion à son archétype (gabarit de déplacement et de portée, type mal écrit, pas d'archétype). Les jetons n'en ont pas forcément. */
const ecartsCarte = (c: Carte) => (c.categorie === 'Pion' && !c._jeton && !c._empereur ? ecartsArchetype(c, listeArchetypes()) : []);
/** Cartes à revoir pour le mode « un deck par joueur » (data/mode-deck-a-revoir.json). */
let revoir: Revoir = { groupes: [], cartes: [] };
const raisonsRevoir = (id: string) => revoir.cartes.filter((r) => r.id === id);
const titreGroupe = (g: string) => revoir.groupes.find((x) => x.id === g)?.titre ?? g;
/** L'onglet « Decks », installé une fois les données lues. */
// ------------------------------------------------------------------ avis sur les illustrations

/**
 * Avis de Julian sur les illustrations (18/12/2026 : « des cases à cocher sur chaque carte pour trier les illustrations
 * belles, les moyennes et les moches ») : un document par carte dans la collection « avis-illustrations » de la base
 * ({ avis, empreinte, modifie_le }). L'avis vaut pour l'image notée : l'empreinte est celle de son fichier
 * (data/illustrations.json) ; une image refaite redevient « à noter ». Claude lit ces avis pour relancer les moches,
 * en s'inspirant des belles (outils/atelier/LISEZMOI.md, « Avis sur les illustrations »).
 */
type Avis = 'belle' | 'moyenne' | 'moche';
interface DocAvis { avis: Avis; empreinte: string; modifie_le: string }
const AVIS: { valeur: Avis; libelle: string; aide: string }[] = [
  { valeur: 'belle', libelle: 'Belle', aide: 'Illustration réussie : elle sert de modèle pour refaire les moches.' },
  { valeur: 'moyenne', libelle: 'Moyenne', aide: 'Illustration acceptable, sans plus.' },
  { valeur: 'moche', libelle: 'Moche', aide: 'Illustration à refaire : on retravaillera son prompt, puis Claude la relancera.' },
];
/** Valeurs du filtre « Illustration » : les trois avis, puis les images pas encore notées et les cartes sans image. */
const FILTRES_ILLUSTRATION = [...AVIS.map((a) => ({ valeur: a.valeur as string, libelle: a.libelle, aide: a.aide })),
  { valeur: 'a-noter', libelle: 'À noter', aide: 'Images pas encore notées, ou refaites depuis leur avis.' },
  { valeur: 'sans-image', libelle: 'Sans image', aide: 'Cartes qui n\'ont pas encore d\'illustration.' }];
let avisImages = new Map<string, DocAvis>();
/** L'avis sur l'image actuelle de la carte, ou null (pas d'image, pas d'avis, ou image refaite depuis). */
function avisDe(id: string): Avis | null {
  const d = avisImages.get(id), e = empreinteIllustration(id);
  return d && e && d.empreinte === e && AVIS.some((a) => a.valeur === d.avis) ? d.avis : null;
}
/** La case du filtre « Illustration » d'une carte. */
const classeIllustration = (id: string): string => (!empreinteIllustration(id) ? 'sans-image' : avisDe(id) ?? 'a-noter');
/** Les trois cases d'avis d'une carte (rien sans image). */
function casesAvis(id: string, grandes = false): string {
  if (!empreinteIllustration(id)) return grandes ? '<p class="avis-vide">Cette carte n\'a pas encore d\'illustration.</p>' : '';
  const a = avisDe(id), d = avisImages.get(id);
  const ancien = !a && d ? ` title="Avis « ${d.avis} » donné sur une image refaite depuis : à noter de nouveau."` : '';
  return `<span class="avis-illustration${grandes ? ' grandes' : ''}" role="group" aria-label="Avis sur l'illustration"${ancien}>${AVIS.map((x) => `<button type="button" class="case-avis avis-${x.valeur}" data-action="avis" data-id="${echapper(id)}" data-avis="${x.valeur}" aria-pressed="${a === x.valeur}" title="${echapper(`${x.libelle} : ${x.aide}${a === x.valeur ? ' (cliquer de nouveau pour retirer l\'avis)' : ''}`)}"${etatBase === 'ok' ? '' : ' disabled'}><span class="coche" aria-hidden="true"></span>${x.libelle}</button>`).join('')}</span>`;
}
/** Remet à jour les cases d'une carte, partout où elles sont (tuile, fiche), sans redessiner la grille. */
function majCasesAvis(id: string): void {
  for (const groupe of document.querySelectorAll<HTMLElement>('.avis-illustration')) {
    const b = groupe.querySelector<HTMLElement>('[data-id]');
    if (b?.dataset.id === id) groupe.outerHTML = casesAvis(id, groupe.classList.contains('grandes'));
  }
}
async function donnerAvis(id: string, avis: Avis): Promise<void> {
  const e = empreinteIllustration(id);
  if (!base || !e) return;
  const retirer = avisDe(id) === avis;
  const avant = avisImages.get(id);
  // Tout de suite à l'écran ; la base confirme ensuite (ou on revient en arrière).
  if (retirer) avisImages.delete(id); else avisImages.set(id, { avis, empreinte: e, modifie_le: new Date().toISOString() });
  majCasesAvis(id); rendrePuces();
  try {
    const doc = base.collection('avis-illustrations').doc(id);
    if (retirer) await doc.delete(); else await doc.set(avisImages.get(id));
  } catch {
    if (avant) avisImages.set(id, avant); else avisImages.delete(id);
    majCasesAvis(id); rendrePuces();
    notifier('Avis non enregistré : rechargez la page.');
  }
}

let decks: ReturnType<typeof installerDecks> | null = null;
/** L'onglet « Mots-clés et effets ». */
let lexique: ReturnType<typeof installerLexique> | null = null;
/** L'onglet « Paquets » (étape 6). */
let paquets: ReturnType<typeof installerPaquets> | null = null;
let enLigne: ReturnType<typeof installerEnLigne> | null = null;
let images: ReturnType<typeof installerImages> | null = null;
/** L'onglet « Archétypes » (20/12/2026) : les gabarits de déplacement et de portée de chaque archétype. */
let archetypesAtelier: ReturnType<typeof installerArchetypes> | null = null;
let ouverte: string | null = null;
let brouillon: Carte | null = null;
let enregistrement = false;
let confirmerRetablir = false;
let alerteNonEnregistre = false;
/** Dialogue « Nouvelle carte » : ce qui est saisi, ou null s'il est fermé. */
let creation: { genre: Genre; nom: string; deck: string; categorie: string; enCours: boolean } | null = null;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const json = (v: unknown) => JSON.stringify(v ?? null);
const copie = <T>(v: T): T => structuredClone(v);

/** La carte telle qu'elle est maintenant : l'export, plus les modifications enregistrées. */
function effective(c: Carte): Carte {
  const m = modifs.get(c.id);
  const e = { ...c, ...(m ? copie(m.champs) : {}) } as Carte;
  // Un gabarit d'archétype changé dans l'onglet « Archétypes » s'applique au pion qui suivait l'ancien, sauf si sa fiche
  // change elle-même son déplacement ou sa portée.
  const g = archetypesAtelier?.nouveauGabarit(c);
  if (g && !(m && ('deplacement' in m.champs || 'portee' in m.champs))) { e.deplacement = g.deplacement; e.portee = g.portee; e._gabaritAtelier = true; }
  e._famille = (DECKS.find((d) => d.nom === e.deck)?.famille ?? c._famille) as Famille;
  if (e._nouvelle || e._recompense || e._empereur) completer(e);
  return e;
}

// ------------------------------------------------------------------ cartes créées dans l'atelier

/** Mots-clés d'une carte créée ici, lus dans les lignes « Passif : Riposte, Explosif. » (une carte du jeu les tient de sa traduction). */
function motsClesDuTexte(effet: string): string[] {
  const trouves = new Set<string>();
  for (const ligne of effet.split('\n')) {
    const m = /^\s*Passif\s*:\s*(.+?)\.?\s*$/i.exec(ligne);
    if (!m) continue;
    const morceaux = m[1]!.split(/\s*,\s*|\s+et\s+/).map((x) => (MOTS_CLES as string[]).find((k) => k.toLowerCase() === x.trim().toLowerCase()));
    if (morceaux.every(Boolean)) morceaux.forEach((k) => trouves.add(k!));
  }
  return [...trouves];
}

/**
 * Ce qu'une carte sans traduction tient d'elle-même (carte créée ici, carte Récompense) : son fichier de destination
 * et ses mots-clés.
 */
function completer(c: Carte): void {
  c._fichier = c._jeton ? 'jetons' : c._recompense ? 'recompenses' : c._empereur ? 'empereurs' : DECKS.find((d) => d.famille === c._famille)?.fichier ?? c._fichier;
  c._mots_cles = c._jeton ? [] : motsClesDuTexte(String(c.effet ?? ''));
}

/** Carte de départ d'une création : les valeurs les plus courantes, que la fiche modifie ensuite. */
function gabarit(id: string, genre: Genre, nom = '', deck = 'Universelles', categorie = 'Pion'): Carte {
  const famille = (DECKS.find((d) => d.nom === deck)?.famille ?? 'universelles') as Famille;
  const empereur = genre === 'empereur';
  const pion = genre === 'jeton' || empereur || categorie === 'Pion';
  const c: Carte = {
    id, nom, deck, rarete: genre === 'jeton' ? '' : genre === 'recompense' || empereur ? 'Épique' : 'Commun', categorie: genre === 'jeton' ? 'Jeton' : empereur ? 'Empereur' : categorie,
    cout_dollars: 0, cout_faveurs: {}, cout_faveurs_texte: '',
    // Bâtiment : les PV d'un bâtiment du jeu de même rareté.
    atk: pion ? 1 : null, pv: empereur ? 10 : pion ? 1 : categorie === 'Bâtiment' ? exportees.find((x) => x.categorie === 'Bâtiment' && x.rarete === (genre === 'recompense' ? 'Épique' : 'Commun'))?.pv ?? 1 : null,
    deplacement: empereur ? '1 H V D' : pion ? '1 H V' : null, portee: empereur ? '1 H V D' : pion ? '1 H V' : null,
    effet: empereur ? 'Aucun effet.' : '', ambiance: '', lore: '', description_image: '', types: empereur ? ['Empereur'] : [], archetype: null, decks: genre !== 'jeton' && !empereur && FAVEURS.some((d) => d.nom === deck) ? [deck] : [],
    exemplaires: genre === 'carte' ? 3 : 0, statut: genre === 'jeton' ? '' : 'Nouvelle', note: '',
    _fichier: '', _famille: famille, _largeur: 1, _mots_cles: [], _nouvelle: true,
    ...(genre === 'jeton' ? { invoque_par: [], mots_cles: [], _jeton: true } : {}), ...(genre === 'recompense' ? { _recompense: true } : {}), ...(empereur ? { _empereur: true } : {}),
  };
  completer(c);
  return c;
}

/** « Dalpha - Enfant de la destruction » → « dalpha-enfant-de-la-destruction ». */
const versId = (texte: string) => texte.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** Identifiant d'une carte créée : préfixe du deck (ou « jeton », « recompense »), puis le nom ; il ne change plus ensuite. */
function identifiant(genre: Genre, deck: string, nom: string): string {
  const prefixe = genre === 'jeton' ? 'jeton' : genre === 'recompense' ? 'recompense' : genre === 'empereur' ? 'empereur' : DECKS.find((d) => d.nom === deck)?.fichier ?? 'universelles';
  const racine = versId(nom).startsWith(`${prefixe}-`) ? versId(nom) : `${prefixe}-${versId(nom)}`;
  let id = racine;
  for (let n = 2; cartes.some((c) => c.id === id); n++) id = `${racine}-${n}`;
  return id;
}

/** Liste complète : les cartes du jeu, puis celles créées ici (une par document « nouvelle »). */
function reconstruire(): void {
  const creees = [...modifs.values()].filter((m) => m.nouvelle && !exportees.some((c) => c.id === m.id)).map((m) => gabarit(m.id, m.genre ?? 'carte'));
  cartes = [...exportees, ...creees];
}

/** Champs qui diffèrent de l'export d'origine. */
function differences(origine: Carte, c: Carte): string[] {
  return champsDe(origine).map((f) => f.cle).filter((k) => json(origine[k]) !== json(c[k]));
}

/** La distance et les directions d'un déplacement ou d'une portée, en toutes lettres. */
function enClair(cle: string, m: Mouvement): string {
  const deplacement = cle === 'deplacement';
  if (m.saut) return deplacement ? 'Saute en L, comme le cavalier des échecs, par-dessus les pions.' : 'Portée en L : le jeu ne sait pas attaquer en L.';
  if (m.cases === 0) return deplacement ? 'Immobile.' : 'N\'attaque pas.';
  const a = (dx: number, dy: number) => m.directions.some(([x, y]) => x === dx && y === dy);
  const h = a(1, 0), v = a(0, 1), d = a(1, 1);
  const sens = h && v && d ? 'dans les 8 directions'
    : [h ? 'à l\'horizontale' : '', v ? 'à la verticale' : '', d ? 'en diagonale' : ''].filter(Boolean).join(' et ');
  const min = m.min ?? 1;
  if (min > 1) {
    const distance = min === m.cases ? `exactement ${m.cases} cases` : `${min} à ${m.cases} cases`;
    return deplacement
      ? `Se déplace de ${distance}, ${sens} : il ne peut pas s'arrêter plus près (un pion sur son chemin le bloque).`
      : `Attaque à ${min === m.cases ? distance : `une distance de ${distance}`}, ${sens} : il ne peut pas viser un pion plus proche (qui arrête quand même sa ligne de tir).`;
  }
  const distance = m.cases === 1 ? '1 case' : `jusqu'à ${m.cases} cases`;
  return deplacement ? `Se déplace ${m.cases === 1 ? 'de ' : ''}${distance}, ${sens}.` : `Attaque ${m.cases === 1 ? 'à ' : ''}${distance}, ${sens}.`;
}

// ------------------------------------------------------------------ dessin d'une carte

function mouvement(v: unknown): { m: Mouvement; erreur: string | null } {
  try { return { m: lireMouvement(v as string | number | null), erreur: null }; } catch (e) { return { m: IMMOBILE, erreur: (e as Error).message }; }
}

function fiche(c: Carte): Fiche {
  // Un jeton se dessine comme sur le plateau du jeu : fiche neutre « Jeton », sans coût, avec son effet s'il en a un.
  if (c._jeton) {
    return {
      id: c.id, nom: c.nom || '(sans nom)', famille: 'neutre', rarete: 'Jeton', categorie: 'Jeton', coutDollars: 0, coutFaveurs: {},
      atk: c.atk, pv: c.pv, deplacement: mouvement(c.deplacement).m, portee: mouvement(c.portee).m,
      types: c.types ?? [], motsCles: (c.mots_cles ?? []).filter((k) => (MOTS_CLES as string[]).includes(k)), effet: c.effet ?? '', ambiance: c.ambiance ?? '', largeur: 1,
    };
  }
  // Un Empereur se dessine comme un pion, coût vide.
  const pion = c.categorie === 'Pion' || c.categorie === 'Empereur';
  return {
    id: c.id, nom: c.nom || '(sans nom)', famille: c._famille, rarete: c.rarete, categorie: c.categorie,
    coutDollars: Number(c.cout_dollars) || 0, coutFaveurs: c.cout_faveurs as Fiche['coutFaveurs'],
    atk: pion ? c.atk : null, pv: c.categorie === 'Sort' ? null : c.pv,
    deplacement: pion ? mouvement(c.deplacement).m : undefined, portee: pion ? mouvement(c.portee).m : undefined,
    types: c.types ?? [], motsCles: c._mots_cles, effet: c.effet ?? '', ambiance: c.ambiance ?? '', largeur: c._largeur,
    ...(c.categorie === 'Bâtiment' ? { coutAmelioration: REGLES_PAR_DEFAUT.coutAmelioration } : {}),
  };
}

// ------------------------------------------------------------------ grille, tri et filtres

const ordreDeck = (c: Carte) => DECKS.findIndex((d) => d.famille === c._famille);
const coutTotal = (c: Carte) => (Number(c.cout_dollars) || 0) + Object.values(c.cout_faveurs ?? {}).reduce<number>((s, v) => s + (Number(v) || 0), 0);
/** Colonne du filtre de coût, comme dans l'éditeur de decks du jeu : « 0 » à « 6 », puis « 7 » pour 7 et plus. */
const colonneCout = (c: Carte) => String(Math.min(COUT_FILTRE_MAX, coutTotal(c)));
const nombre = (v: unknown) => (typeof v === 'number' ? v : Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : -1);

function rangArchetype(c: Carte): number {
  const a = archetypeCarte(c);
  return a ? listeArchetypes().findIndex((x) => x.nom === a) : aDesArchetypes(c) ? ARCHETYPES.length : ARCHETYPES.length + 1;
}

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
    // Comme dans l'éditeur de decks du jeu : par coût, puis par nom.
    cout: (a, b) => coutTotal(a) - coutTotal(b) || a.nom.localeCompare(b.nom, 'fr'),
    atk: (a, b) => nombre(b.atk) - nombre(a.atk),
    pv: (a, b) => nombre(b.pv) - nombre(a.pv),
    modif: (a, b) => Number(modifs.has(b.id)) - Number(modifs.has(a.id)),
    // Par archétype, dans l'ordre de data/archetypes.json (les pions sans archétype, puis les autres cartes, à la fin), puis par coût.
    archetype: (a, b) => rangArchetype(a) - rangArchetype(b) || coutTotal(a) - coutTotal(b) || a.nom.localeCompare(b.nom, 'fr'),
    // Belles, moyennes, moches, puis les images à noter et les cartes sans image.
    illustration: (a, b) => FILTRES_ILLUSTRATION.findIndex((f) => f.valeur === classeIllustration(a.id)) - FILTRES_ILLUSTRATION.findIndex((f) => f.valeur === classeIllustration(b.id)),
  };
  return [...liste].sort((a, b) => cle[filtres.tri](a, b) || parDefaut(a, b));
}

/** Les decks d'une carte : le sien et ceux dont elle coûte des faveurs (une hybride, une universelle payée en faveurs). */
function famillesCarte(c: Carte): string[] {
  const couts = (c.cout_faveurs ?? {}) as Record<string, unknown>;
  return [c._famille, ...FAVEURS.map((d) => d.famille).filter((f) => f !== c._famille && couts[f] !== undefined)];
}

function retenue(c: Carte): boolean {
  if (filtres.seulementModifiees && !modifs.has(c.id)) return false;
  if (filtres.aRevoir && !raisonsRevoir(c.id).length) return false;
  // Plusieurs decks choisis : seulement les cartes qui les ont tous (deck de la carte ou faveurs de son coût), comme dans le jeu.
  if (filtres.deck.size && ![...filtres.deck].every((f) => famillesCarte(c).includes(f))) return false;
  if (filtres.rarete.size && !filtres.rarete.has(c.rarete)) return false;
  if (filtres.categorie.size && !filtres.categorie.has(c.categorie) && !(c._recompense && filtres.categorie.has('Récompense'))) return false;
  // Jetons et Empereurs ne se paient pas : un filtre de coût les écarte.
  if (filtres.cout.size && (c._jeton || c._empereur || !filtres.cout.has(colonneCout(c)))) return false;
  // Archétype : seuls les pions et les jetons ; « Sans archétype » retient les pions qui n'en ont pas.
  if (filtres.archetype.size && !(aDesArchetypes(c) && filtres.archetype.has(archetypeCarte(c) ?? SANS_ARCHETYPE))) return false;
  if (filtres.horsGabarit && !ecartsCarte(c).length) return false;
  if (filtres.illustration.size && !filtres.illustration.has(classeIllustration(c.id))) return false;
  const t = filtres.texte.trim().toLowerCase();
  if (!t) return true;
  return [c.id, c.nom, c.effet ?? '', c.deck, (c.types ?? []).join(' '), archetypeCarte(c) ?? '', c.note ?? '', c.statut ?? '', c._jeton ? `jeton token ${(c.invoque_par ?? []).join(' ')}` : '',
    c._recompense ? 'récompense recompense quête' : '', c._empereur ? 'empereur' : '', c._nouvelle ? 'nouvelle' : '']
    .join(' ').toLowerCase().includes(t);
}

function rendreGrille(): void {
  const liste = trier(cartes.map(effective).filter(retenue));
  $('grille').innerHTML = liste.length ? liste.map((c) => {
    const m = modifs.get(c.id);
    const exemplaires = c._jeton ? 'jeton' : c._recompense ? 'récompense' : c._empereur ? 'Empereur' : c.exemplaires ? `×${c.exemplaires}` : '';
    const ruban = !m ? '' : m.nouvelle ? `<span class="ruban nouvelle" title="Créée dans l'atelier, pas encore dans le jeu (${echapper(dateLisible(m.modifie_le))})">${ICONES.plus} Nouvelle</span>`
      : `<span class="ruban" title="Modifiée le ${echapper(dateLisible(m.modifie_le))}">${ICONES.plume} Modifiée</span>`;
    return `<article class="tuile${m ? ' modifiee' : ''}${c._recompense ? ' recompense' : ''}${c.id === ouverte ? ' ouverte' : ''}" data-id="${echapper(c.id)}">
      ${carteHtml(fiche(c), { action: 'ouvrir', donnees: { id: c.id }, titre: `Ouvrir la fiche de ${c.nom}` })}
      ${ruban}${c._recompense ? `<span class="sceau-recompense" title="Carte Récompense : obtenue par une quête">${ICONES.etoile}</span>` : ''}
      ${raisonsRevoir(c.id).length ? `<span class="marque-revoir tuile-revoir" title="${echapper(`À revoir pour le mode « un deck par joueur » : ${raisonsRevoir(c.id).map((r) => titreGroupe(r.groupe)).join(', ')}.`)}">${ICONES.drapeau}<span>à revoir</span></span>` : ''}
      ${casesAvis(c.id)}
      <span class="pied-tuile"><span>${echapper(c.id)}</span><span>${archetypeCarte(c) ? `<span class="archetype-tuile${ecartsCarte(c).length ? ' hors-gabarit' : ''}" title="${echapper(ecartsCarte(c).length ? `Hors gabarit : ${ecartsCarte(c).join(' ')}` : `Archétype ${archetypeCarte(c)}${c._gabaritAtelier ? ' : déplacement et portée du gabarit changé dans l\'onglet « Archétypes », pas encore reporté' : ''}`)}">${echapper(archetypeCarte(c)!)}${ecartsCarte(c).length ? ' ≠' : ''}${c._gabaritAtelier ? ' ✎' : ''}</span> ` : ''}${exemplaires}</span></span>
    </article>`;
  }).join('') : '<p class="vide">Aucune carte ne correspond à ces filtres.</p>';
  ajusterTextes($('grille'));
  $('compte').textContent = `${liste.length} affichée${liste.length > 1 ? 's' : ''} sur ${cartes.length} (cartes, récompenses et jetons)`;
  $('nb-modifiees').textContent = String(modifs.size);
  majEtat();
  if (document.body.dataset.onglet === 'stats') stats.rafraichir();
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
  puces('filtre-categorie', CATEGORIES.map((r) => ({ valeur: r, libelle: r, icone: r === 'Récompense' ? () => ICONES.etoile : undefined })), filtres.categorie);
  // Coût : les mêmes boutons que l'éditeur de decks du jeu, de 0 à « 7+ ».
  $('filtre-cout').innerHTML = `<span class="libelle-groupe">Coût</span>${Array.from({ length: COUT_FILTRE_MAX + 1 }, (_, n) => {
    const v = String(n), actif = filtres.cout.has(v);
    return `<button class="puce cout-filtre" data-filtre="filtre-cout" data-valeur="${v}" aria-pressed="${actif}" aria-label="Coût ${n}${n === COUT_FILTRE_MAX ? ' ou plus' : ''}" title="Cartes de coût ${n}${n === COUT_FILTRE_MAX ? ' ou plus' : ''} (PO et faveurs additionnées ; X compte pour 0)">${n === COUT_FILTRE_MAX ? `${n}+` : n}</button>`;
  }).join('')}`;
  // Archétypes (16/12/2026) : un bouton par archétype de data/archetypes.json, « Sans archétype », puis « Hors gabarit ».
  $('filtre-archetype').innerHTML = `<span class="libelle-groupe">Archétype</span>${[...listeArchetypes().map((a) => a.nom), SANS_ARCHETYPE].map((v) => {
    const a = listeArchetypes().find((x) => x.nom === v);
    return `<button class="puce" data-filtre="filtre-archetype" data-valeur="${echapper(v)}" aria-pressed="${filtres.archetype.has(v)}" title="${echapper(a ? `${a.nom} : déplacement ${a.deplacement}, portée ${a.portee}` : 'Pions dont aucun type n\'est un archétype')}">${echapper(v)}</button>`;
  }).join('')}<button class="puce bascule" id="hors-gabarit" data-action="hors-gabarit" aria-pressed="${filtres.horsGabarit}" title="Pions dont le déplacement, la portée ou les types s'écartent de leur archétype">Hors gabarit <b>${cartes.map(effective).filter((c) => ecartsCarte(c).length).length}</b></button>`;
  // Illustrations (18/12/2026) : les avis de Julian, les images à noter, les cartes sans image, avec leur nombre.
  const compte = (v: string) => cartes.filter((c) => classeIllustration(c.id) === v).length;
  $('filtre-illustration').innerHTML = `<span class="libelle-groupe">Illustration</span>${FILTRES_ILLUSTRATION.map((f) => `<button class="puce${AVIS.some((a) => a.valeur === f.valeur) ? ` puce-avis avis-${f.valeur}` : ''}" data-filtre="filtre-illustration" data-valeur="${f.valeur}" aria-pressed="${filtres.illustration.has(f.valeur)}" title="${echapper(f.aide)}">${echapper(f.libelle)} <b>${compte(f.valeur)}</b></button>`).join('')}`;
  $('seulement-modifiees').setAttribute('aria-pressed', String(filtres.seulementModifiees));
  $('a-revoir').setAttribute('aria-pressed', String(filtres.aRevoir));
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
  const nouvelles = [...modifs.values()].filter((m) => m.nouvelle).length, modifiees = modifs.size - nouvelles, nbQuetes = quetes.liste().length, nbDecks = decks?.modifies().length ?? 0, nbRegles = lexique?.modifies().length ?? 0, nbPaquets = paquets?.modifie() ? 1 : 0, nbEnLigne = enLigne?.modifie() ? 1 : 0, nbImages = images?.modifie() ? 1 : 0, nbArchetypes = archetypesAtelier?.modifie() ? 1 : 0;
  const s = (n: number) => (n > 1 ? 's' : '');
  $('etat').textContent = exportees.length
    ? `${exportees.filter((c) => !c._jeton).length} cartes et ${exportees.filter((c) => c._jeton).length} jetons dans le jeu (commit ${infoDonnees.commit}) · ${modifiees} modifiée${s(modifiees)}, ${nouvelles} nouvelle${s(nouvelles)}, ${nbQuetes} quête${s(nbQuetes)}, ${nbDecks} deck${s(nbDecks)}, ${nbRegles} règle${s(nbRegles)}${nbPaquets ? ', les paquets' : ''}${nbEnLigne ? ', les parties en ligne' : ''}${nbImages ? ', le style des images' : ''}${nbArchetypes ? ', les archétypes' : ''} à reporter · ${enreg}`
    : $('etat').textContent;
  $('nb-quetes').textContent = String(nbQuetes);
  $('nb-a-revoir').textContent = String(new Set(revoir.cartes.map((r) => r.id)).size);
  $('a-revoir').hidden = revoir.cartes.length === 0 && !filtres.aRevoir;
  ($('nouvelle-carte') as HTMLButtonElement).disabled = etatBase !== 'ok';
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
    saisie = `<textarea id="${id}" data-champ="${f.cle}" rows="${f.cle === 'effet' || f.cle === 'description_image' ? 5 : 3}"></textarea>`;
  } else if (f.genre === 'faveurs') {
    const couts = (v ?? {}) as Couts;
    saisie = `<span class="faveurs">${FAVEURS.map((d) => `<label class="faveur deck-${d.famille}">${iconeRessource(d.famille as Deck)}<span>${d.court}</span><input data-champ="cout_faveurs" data-deck="${d.famille}" inputmode="numeric" value="${echapper(texteDe(couts[d.famille]))}" aria-label="Faveurs ${d.nom}"></label>`).join('')}</span>`;
  } else if (f.genre === 'decks') {
    const liste = (v ?? []) as string[];
    saisie = `<span class="cases-decks">${FAVEURS.map((d) => `<label class="deck-${d.famille}"><input type="checkbox" data-champ="decks" data-deck="${echapper(d.nom)}"${liste.includes(d.nom) ? ' checked' : ''}> ${d.nom}</label>`).join('')}</span>`;
  } else {
    const liste = f.cle === 'statut' ? 'statuts' : '';
    saisie = `<input id="${id}" data-champ="${f.cle}"${f.genre === 'nombre' ? ' inputmode="numeric"' : ''}${liste ? ` list="${liste}"` : ''} autocomplete="off">`;
  }
  const section = f.section ? `<h3 class="section-fiche">${echapper(f.section)}</h3>` : '';
  const avis = f.cle === 'description_image' ? `<div class="avis-fiche"><span class="etiquette">Votre avis sur l'illustration</span>${casesAvis(c.id, true)}</div>` : '';
  const prompt = f.cle === 'description_image' ? `<details class="prompt-complet"><summary>Prompt complet, tel que Claude le recevra</summary>
      <pre id="prompt-complet"></pre><button type="button" class="bouton" data-action="copier-prompt">Copier le prompt complet</button></details>` : '';
  return `${section}<div class="champ${f.large ? ' large' : ''}" data-cle="${f.cle}">
    <label class="etiquette" for="${id}">${f.libelle}</label>${saisie}
    ${f.genre === 'mouvement' || f.cle === 'types' ? '<span class="lecture"></span>' : ''}<span class="avant"></span><span class="erreur"></span>${avis}${prompt}</div>`;
}

function listesDeSuggestions(): string {
  const valeurs = (k: string) => [...new Set(cartes.map((c) => c[k]).filter((x): x is string => typeof x === 'string' && x !== ''))].sort((a, b) => a.localeCompare(b, 'fr'));
  return `<datalist id="statuts">${valeurs('statut').map((x) => `<option value="${echapper(x)}">`).join('')}</datalist>`;
}

function rendreEditeur(): void {
  const ed = $('editeur');
  if (!brouillon || !ouverte) { ed.hidden = true; return; }
  const c = brouillon;
  const m = modifs.get(c.id);
  ed.hidden = false;
  ed.innerHTML = `<div class="tete-editeur">
      <button class="nav" data-action="precedente" aria-label="Carte précédente" title="Carte précédente (←)">${ICONES.precedente}</button>
      <div class="titre-fiche"><h2 id="titre-fiche"></h2><span class="meta">${c._recompense ? `<b class="marque-recompense">${ICONES.etoile} Récompense</b> · ` : ''}id <code>${echapper(c.id)}</code> · fichier <code id="fichier-fiche"></code></span></div>
      <button class="nav" data-action="suivante" aria-label="Carte suivante" title="Carte suivante (→)">${ICONES.suivante}</button>
      <button class="nav" data-action="fermer" aria-label="Fermer" title="Fermer (Échap)">${ICONES.fermer}</button>
    </div>
    <div class="defile">
      <div class="apercus" id="apercus"></div>
      ${!m ? '' : m.nouvelle ? `<p class="deja">${ICONES.plus}<span>${c._jeton ? 'Jeton créé' : c._empereur ? 'Empereur créé' : 'Carte créée'} dans l'atelier le ${echapper(dateLisible(m.modifie_le))}, pas encore dans le jeu.${c._recompense ? ' Carte Récompense : elle s\'obtient par une quête (onglet « Quêtes »).' : c._jeton ? '' : c._empereur ? ' Ses capacités seront traduites pour le moteur quand il y sera ajouté.' : ' Son effet sera traduit pour le moteur quand elle y sera ajoutée.'}</span></p>`
    : `<p class="deja">${ICONES.plume}<span>Modifiée le ${echapper(dateLisible(m.modifie_le))} : ${Object.keys(m.champs).length} champ(s), pas encore reportée${Object.keys(m.champs).length > 1 ? 's' : ''} dans le jeu.</span></p>`}
      ${raisonsRevoir(c.id).length ? `<div class="deja revoir-fiche">${ICONES.drapeau}<div><b>À revoir pour le mode « un deck par joueur »</b>${raisonsRevoir(c.id).map((r) => `<p><b>${echapper(titreGroupe(r.groupe))}.</b> ${echapper(r.raison)}</p><p class="piste"><span>Piste :</span> ${echapper(r.piste)}</p>`).join('')}</div></div>` : ''}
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
        ${!m ? '' : m.nouvelle ? `<button class="bouton danger" data-action="retablir">${confirmerRetablir ? `Confirmer : supprimer ${c._jeton ? 'ce jeton' : 'cette carte'}` : `Supprimer ${c._jeton ? 'ce jeton' : 'cette carte'}`}</button>`
    : `<button class="bouton danger" data-action="retablir">${confirmerRetablir ? 'Confirmer : revenir à la carte du jeu' : 'Revenir à la carte du jeu'}</button>`}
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
  $('fichier-fiche').textContent = `data/cartes/${c._fichier}.json`;
  // Une carte créée ici n'a pas de version « dans le jeu » à laquelle la comparer.
  const nouvelle = !!o._nouvelle;
  const changes = new Set(nouvelle ? [] : differences(o, c));
  const avant = changes.size ? `<figure><figcaption>Dans le jeu</figcaption>${carteHtml(fiche(o), { classes: ['grande'], largeur: '11rem' })}</figure>` : '';
  $('apercus').innerHTML = `${avant}<figure><figcaption>${nouvelle ? (c._jeton ? 'Nouveau jeton' : c._recompense ? 'Nouvelle carte Récompense' : c._empereur ? 'Nouvel Empereur' : 'Nouvelle carte') : changes.size ? 'Modifiée' : 'Dans le jeu'}</figcaption>${carteHtml(fiche(c), { classes: ['grande'], largeur: changes.size ? '13rem' : '15rem' })}</figure>`;
  ajusterTextes($('apercus'));
  const erreurs = erreursDe(c);
  for (const champ of document.querySelectorAll<HTMLElement>('#formulaire .champ')) {
    const k = champ.dataset.cle!;
    const change = changes.has(k);
    champ.classList.toggle('change', change);
    champ.querySelector('.avant')!.textContent = change ? `Dans le jeu : ${texteChamp(k, o[k]) || '(vide)'}` : '';
    champ.querySelector('.erreur')!.textContent = erreurs[k] ?? '';
    const lecture = champ.querySelector('.lecture');
    if (lecture && k === 'types') {
      const a = archetypeCarte(c), ecarts = ecartsCarte(c);
      lecture.textContent = !aDesArchetypes(c) ? '' : `Archétype : ${a ?? 'aucun'}${ecarts.length ? ` · hors gabarit : ${ecarts.join(' ')}` : a ? ' · suit son gabarit.' : ''}`;
      continue;
    }
    if (lecture) { const l = mouvement(c[k]); lecture.textContent = l.erreur || c.categorie === 'Sort' || c.categorie === 'Bâtiment' ? '' : enClair(k, l.m); }
  }
  const pre = document.getElementById('prompt-complet');
  if (pre) pre.textContent = promptComplet(c);
  const nonEnregistre = json(c) !== json(e);
  const nbErreurs = Object.keys(erreurs).length;
  $('statut-fiche').textContent = nbErreurs ? `${nbErreurs} champ(s) à corriger avant d'enregistrer.`
    : nouvelle ? (nonEnregistre ? 'Changements non enregistrés.' : `${c._jeton ? 'Nouveau jeton enregistré' : 'Nouvelle carte enregistrée'}, à ajouter au jeu.`)
    : nonEnregistre ? `Changements non enregistrés (${changes.size} champ${changes.size > 1 ? 's' : ''} différent${changes.size > 1 ? 's' : ''} du jeu).`
      : changes.size ? `Enregistrée : ${changes.size} champ${changes.size > 1 ? 's' : ''} différent${changes.size > 1 ? 's' : ''} du jeu, à reporter.` : 'Identique à la carte du jeu.';
  ($('bouton-enregistrer') as HTMLButtonElement).disabled = !nonEnregistre || nbErreurs > 0 || enregistrement || etatBase !== 'ok';
  ($('bouton-annuler') as HTMLButtonElement).disabled = !nonEnregistre;
}

/** Consignes communes aux images (data/images-cartes.json), lues dans cartes.json ; l'onglet « Images » les remplace par celles qu'il a enregistrées. */
let consignesImages: ConsignesImages | null = null;

/** Le prompt d'image d'une carte (prompt-image.ts, partagé avec l'outil qui génère les illustrations). */
const promptComplet = (c: Carte, k: ConsignesImages | null = images?.consignes() ?? consignesImages): string => promptImage(c, k);

function erreursDe(c: Carte): Record<string, string> {
  const r: Record<string, string> = {};
  if (!String(c.nom ?? '').trim()) r.nom = 'Le nom ne peut pas être vide.';
  // Un jeton n'a pas de formule : le moteur lit son ATK et ses PV comme des nombres.
  for (const k of c._jeton ? ['atk', 'pv'] : ['cout_dollars', 'exemplaires']) if (!Number.isInteger(c[k]) || (c[k] as number) < 0) r[k] = 'Un nombre entier, 0 ou plus.';
  if (c._jeton && c.pv === 0) r.pv = 'Au moins 1 PV.';
  const inconnus = c._jeton ? (c.mots_cles ?? []).filter((k) => !(MOTS_CLES as string[]).includes(k)) : [];
  if (inconnus.length) r.mots_cles = `Mot-clé inconnu : ${inconnus.join(', ')}. Les mots-clés : ${MOTS_CLES.join(', ')}.`;
  for (const [d, v] of Object.entries(c.cout_faveurs ?? {})) if (v !== 'X' && (!Number.isInteger(v) || (v as number) < 0)) r.cout_faveurs = `${d} : un nombre entier ou X.`;
  for (const k of ['deplacement', 'portee']) { const e = mouvement(c[k]).erreur; if (e) r[k] = e; }
  return r;
}

/** Valeur d'un champ à partir de sa saisie ; une saisie inchangée garde exactement la valeur d'origine (et son type). */
function lireChamp(k: string, texte: string, avant: unknown): unknown {
  if (texte === texteChamp(k, avant)) return avant;
  const t = texte.trim();
  if (k === 'invoque_par') return t ? t.split('\n').map((x) => x.trim()).filter(Boolean) : [];
  if (k === 'types' || k === 'mots_cles') return t ? t.split(',').map((x) => x.trim()).filter(Boolean) : [];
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
    if (brouillon._nouvelle || brouillon._recompense || brouillon._empereur) completer(brouillon);
  }
  majFiche();
}

async function enregistrer(): Promise<void> {
  if (!brouillon || !base || enregistrement) return;
  const c = brouillon;
  const o = origine(c.id);
  if (Object.keys(erreursDe(c)).length) return;
  // Une carte créée ici garde tous ses champs dans son document ; une carte du jeu, seulement ceux qui changent.
  const nouvelle = !!o._nouvelle;
  const champs = nouvelle ? champsDe(o).map((f) => f.cle) : differences(o, c);
  enregistrement = true;
  majFiche();
  try {
    const doc = base.collection('modifs').doc(c.id);
    if (!champs.length) await doc.delete();
    else {
      const m: Modif = {
        id: c.id, nom: nouvelle ? c.nom : o.nom,
        champs: Object.fromEntries(champs.map((k) => [k, c[k] ?? null])),
        avant: nouvelle ? {} : Object.fromEntries(champs.map((k) => [k, o[k] ?? null])),
        modifie_le: new Date().toISOString(),
        ...(nouvelle ? { nouvelle: true, genre: modifs.get(c.id)?.genre ?? (c._jeton ? 'jeton' : c._recompense ? 'recompense' : c._empereur ? 'empereur' : 'carte') } : {}),
      };
      await doc.set(m);
      modifs.set(c.id, m);
    }
    if (!champs.length) modifs.delete(c.id);
    notifier(nouvelle ? `« ${c.nom} » enregistrée.` : champs.length ? `« ${c.nom} » enregistrée : ${champs.length} champ(s) modifié(s).` : `« ${o.nom} » est revenue à la carte du jeu.`);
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
    if (o._nouvelle) {
      // Carte créée ici : elle disparaît de l'atelier avec son document.
      const nom = brouillon.nom;
      modifs.delete(o.id);
      reconstruire();
      confirmerRetablir = false;
      fermer(true);
      notifier(`« ${nom} » est supprimée.`);
      rendreGrille();
      quetes.rafraichir();
      if (document.body.dataset.onglet === 'decks') decks?.rafraichir();
      return;
    }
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
  const cartesTexte = liste.map((m) => (m.nouvelle
    ? `${m.nom} (${m.id}), ${libelleGenre(m)} du ${dateLisible(m.modifie_le)} :\n${champsRemplis(m).map((k) => `  - ${libelleDe(k)} : ${texteChamp(k, m.champs[k])}`).join('\n')}`
    : `${m.nom} (${m.id}), modifiée le ${dateLisible(m.modifie_le)} :\n${Object.keys(m.champs).map((k) =>
      `  - ${libelleDe(k)} : ${texteChamp(k, m.avant[k]) || '(vide)'} → ${texteChamp(k, m.champs[k]) || '(vide)'}`).join('\n')}`));
  const quetesTexte = quetes.liste().map((q) => `Quête « ${q.nom} » (${q.id}) :\n${quetes.lignes(q).map((l) => `  - ${l}`).join('\n')}`);
  const decksTexte = (decks?.modifies() ?? []).map((d) => `Deck « ${d.nom} » (${d.id}) :\n${decks!.lignes(d).map((l) => `  - ${l}`).join('\n')}`);
  const reglesTexte = (lexique?.modifies() ?? []).map((e) => `${e.genre === 'mot-cle' ? 'Mot-clé' : 'Effet spécial'} « ${e.nom} » (${e.id}) :\n${lexique!.lignes(e).map((l) => `  - ${l}`).join('\n')}`);
  const p = paquets?.modifie();
  const paquetsTexte = p ? [`Paquets et économie, modifiés le ${dateLisible(p.modifie_le)} :\n${paquets!.lignes(p).map((l) => `  - ${l}`).join('\n')}`] : [];
  const el = enLigne?.modifie();
  const enLigneTexte = el ? [`Parties en ligne, modifiées le ${dateLisible(el.modifie_le)} :\n${enLigne!.lignes(el).map((l) => `  - ${l}`).join('\n')}`] : [];
  const im = images?.modifie();
  const imagesTexte = im ? [`Style des images, modifié le ${dateLisible(im.modifie_le)} :\n${images!.lignes(im).map((l) => `  - ${l}`).join('\n')}`] : [];
  const ar = archetypesAtelier?.modifie();
  const archetypesTexte = ar ? [`Archétypes, modifiés le ${dateLisible(ar.modifie_le)} :\n${archetypesAtelier!.lignes(ar).map((l) => `  - ${l}`).join('\n')}`] : [];
  return [...cartesTexte, ...quetesTexte, ...decksTexte, ...reglesTexte, ...paquetsTexte, ...enLigneTexte, ...imagesTexte, ...archetypesTexte].join('\n\n') || 'Aucune carte modifiée, aucune quête, aucun deck, aucune règle.';
}

const libelleGenre = (m: Modif) => (m.genre === 'jeton' ? 'nouveau jeton' : m.genre === 'recompense' ? 'nouvelle carte Récompense' : m.genre === 'empereur' ? 'nouvel Empereur' : 'nouvelle carte');
/** Champs d'une carte créée qui ont une valeur (le résumé ne liste pas les champs vides). */
const champsRemplis = (m: Modif) => Object.keys(m.champs).filter((k) => texteChamp(k, m.champs[k]) !== '' && json(m.champs[k]) !== '{}' && k !== 'nom');

function rendreResume(): void {
  const r = $('resume');
  const liste = [...modifs.values()].sort((a, b) => (b.modifie_le ?? '').localeCompare(a.modifie_le ?? ''));
  const listeQuetes = quetes.liste();
  const section = (m: Modif) => `<section>
      <h3><button class="lien" data-action="ouvrir-depuis-resume" data-id="${echapper(m.id)}">${echapper(m.nom)}</button> <span class="meta">${m.nouvelle ? `${libelleGenre(m)} · ` : ''}${echapper(m.id)} · ${echapper(dateLisible(m.modifie_le))}</span></h3>
      <table><tbody>${(m.nouvelle ? champsRemplis(m) : Object.keys(m.champs)).map((k) => `<tr><th>${echapper(libelleDe(k))}</th>${m.nouvelle ? `<td class="nouveau" colspan="3">${echapper(texteChamp(k, m.champs[k]))}</td>`
    : `<td class="ancien">${echapper(texteChamp(k, m.avant[k]) || '(vide)')}</td><td class="fleche">${ICONES.devient}</td><td class="nouveau">${echapper(texteChamp(k, m.champs[k]) || '(vide)')}</td>`}</tr>`).join('')}</tbody></table>
    </section>`;
  const sectionQuete = (q: ReturnType<typeof quetes.liste>[number]) => `<section>
      <h3><button class="lien" data-action="ouvrir-quete-depuis-resume" data-id="${echapper(q.id)}">${echapper(q.nom)}</button> <span class="meta">quête · ${echapper(q.id)} · ${echapper(dateLisible(q.modifie_le))}</span></h3>
      <ul class="lignes-quete">${quetes.lignes(q).map((l) => `<li>${echapper(l)}</li>`).join('')}</ul>
    </section>`;
  const listeDecks = decks?.modifies() ?? [];
  const sectionDeck = (d: (typeof listeDecks)[number]) => `<section>
      <h3><button class="lien" data-action="ouvrir-deck-depuis-resume" data-id="${echapper(d.id)}">${echapper(d.nom)}</button> <span class="meta">deck · ${echapper(d.id)} · ${echapper(dateLisible(d.modifie_le))}</span></h3>
      <ul class="lignes-quete">${decks!.lignes(d).map((l) => `<li>${echapper(l)}</li>`).join('')}</ul>
    </section>`;
  const listeRegles = lexique?.modifies() ?? [];
  const sectionRegle = (e: (typeof listeRegles)[number]) => `<section>
      <h3><button class="lien" data-action="ouvrir-regle-depuis-resume" data-id="${echapper(e.id)}">${echapper(e.nom)}</button> <span class="meta">${e.genre === 'mot-cle' ? 'mot-clé' : 'effet spécial'} · ${echapper(e.id)} · ${echapper(dateLisible(e.modifie_le))}</span></h3>
      <ul class="lignes-quete">${lexique!.lignes(e).map((l) => `<li>${echapper(l)}</li>`).join('')}</ul>
    </section>`;
  const reglesPaquets = paquets?.modifie() ?? null;
  const sectionPaquets = reglesPaquets ? `<section>
      <h3><button class="lien" data-action="ouvrir-paquets-depuis-resume">Paquets et économie</button> <span class="meta">règles des paquets · ${echapper(dateLisible(reglesPaquets.modifie_le))}</span></h3>
      <ul class="lignes-quete">${paquets!.lignes(reglesPaquets).map((l) => `<li>${echapper(l)}</li>`).join('')}</ul>
    </section>` : '';
  const reglesEnLigne = enLigne?.modifie() ?? null;
  const sectionEnLigne = reglesEnLigne ? `<section>
      <h3><button class="lien" data-action="ouvrir-paquets-depuis-resume">Parties en ligne</button> <span class="meta">chrono, file et discussion · ${echapper(dateLisible(reglesEnLigne.modifie_le))}</span></h3>
      <ul class="lignes-quete">${enLigne!.lignes(reglesEnLigne).map((l) => `<li>${echapper(l)}</li>`).join('')}</ul>
    </section>` : '';
  const styleImages = images?.modifie() ?? null;
  const sectionImages = styleImages ? `<section>
      <h3><button class="lien" data-action="ouvrir-images-depuis-resume">Style des images</button> <span class="meta">consignes communes aux images · ${echapper(dateLisible(styleImages.modifie_le))}</span></h3>
      <ul class="lignes-quete">${images!.lignes(styleImages).map((l) => `<li>${echapper(l)}</li>`).join('')}</ul>
    </section>` : '';
  const gabarits = archetypesAtelier?.modifie() ?? null;
  const sectionArchetypes = gabarits ? `<section>
      <h3><button class="lien" data-action="ouvrir-archetypes-depuis-resume">Archétypes</button> <span class="meta">gabarits de déplacement et de portée · ${echapper(dateLisible(gabarits.modifie_le))}</span></h3>
      <ul class="lignes-quete">${archetypesAtelier!.lignes(gabarits).map((l) => `<li>${echapper(l)}</li>`).join('')}</ul>
    </section>` : '';
  const total = liste.length + listeQuetes.length + listeDecks.length + listeRegles.length + (reglesPaquets ? 1 : 0) + (reglesEnLigne ? 1 : 0) + (styleImages ? 1 : 0) + (gabarits ? 1 : 0);
  r.innerHTML = `<div class="boite">
    <div class="tete-resume"><h2>Résumé des modifications (${total})</h2><button class="nav" data-action="fermer-resume" aria-label="Fermer">${ICONES.fermer}</button></div>
    <p class="meta">Ce que Claude reportera dans le jeu quand vous le lui demanderez. Carte modifiée : valeur dans le jeu ${ICONES.devient} nouvelle valeur. Carte créée et quête : tout ce qui est écrit. Deck, mot-clé et effet spécial : ce qui change par rapport au jeu.</p>
    <div class="liste-resume">${total ? liste.map(section).join('') + listeQuetes.map(sectionQuete).join('') + listeDecks.map(sectionDeck).join('') + listeRegles.map(sectionRegle).join('') + sectionPaquets + sectionEnLigne + sectionImages + sectionArchetypes : '<p class="vide">Aucune carte modifiée ni créée, aucune quête, aucun deck, aucune règle pour l\'instant.</p>'}</div>
    <div class="actions"><button class="bouton principal" data-action="copier-resume"${total ? '' : ' disabled'}>Copier le résumé</button></div>
  </div>`;
  r.hidden = false;
}

// ------------------------------------------------------------------ nouvelle carte

function ouvrirCreation(genre: Genre = 'carte'): void {
  if (sale()) { alerteNonEnregistre = true; rendreEditeur(); return; }
  const deck = DECKS.find((d) => filtres.deck.size === 1 && filtres.deck.has(d.famille))?.nom ?? 'Universelles';
  creation = { genre, nom: '', deck, categorie: 'Pion', enCours: false };
  const r = $('creation');
  r.innerHTML = `<form class="boite etroite" id="formulaire-creation" autocomplete="off">
    <div class="tete-resume"><h2>Nouvelle carte</h2><button type="button" class="nav" data-action="fermer-creation" aria-label="Fermer">${ICONES.fermer}</button></div>
    <div class="genres" role="radiogroup" aria-label="Ce que vous créez">${GENRES.map((g) => `<label class="genre"><input type="radio" name="genre" value="${g.genre}"${g.genre === genre ? ' checked' : ''}>
      <span><b>${g.genre === 'recompense' ? `${ICONES.etoile} ` : ''}${g.libelle}</b><small>${g.aide}</small></span></label>`).join('')}</div>
    <div class="formulaire">
      <div class="champ large"><label class="etiquette" for="creation-nom">Nom</label><input id="creation-nom" name="nom" maxlength="80" required></div>
      <div class="champ"><label class="etiquette" for="creation-deck">Deck (couleur de la carte)</label><select id="creation-deck" name="deck">${DECKS.map((d) => `<option${d.nom === deck ? ' selected' : ''}>${d.nom}</option>`).join('')}</select></div>
      <div class="champ" id="creation-nature"><label class="etiquette" for="creation-categorie">Catégorie</label><select id="creation-categorie" name="categorie">${NATURES.map((n) => `<option>${n}</option>`).join('')}</select></div>
    </div>
    <p class="meta" id="creation-id"></p>
    <div class="actions"><button class="bouton principal" id="creation-valider">Créer et ouvrir la fiche</button><button type="button" class="bouton" data-action="fermer-creation">Annuler</button></div>
  </form>`;
  r.hidden = false;
  majCreation();
  $('creation-nom').focus();
}

/** Après chaque saisie du dialogue : l'identifiant que la carte portera, et le bouton. */
function majCreation(): void {
  if (!creation) return;
  const f = $('formulaire-creation') as HTMLFormElement;
  const d = new FormData(f);
  creation.genre = String(d.get('genre')) as Genre;
  creation.nom = String(d.get('nom') ?? '').trim();
  creation.deck = String(d.get('deck'));
  creation.categorie = String(d.get('categorie'));
  $('creation-nature').hidden = creation.genre === 'jeton' || creation.genre === 'empereur';
  const pret = versId(creation.nom) !== '';
  $('creation-id').textContent = pret
    ? `Identifiant : ${identifiant(creation.genre, creation.deck, creation.nom)} (il ne changera plus, même si vous renommez la carte). Tout le reste se règle dans la fiche.`
    : 'Donnez un nom : il sert à former l\'identifiant de la carte. Tout le reste se règle dans la fiche.';
  ($('creation-valider') as HTMLButtonElement).disabled = !pret || creation.enCours || etatBase !== 'ok';
}

async function creer(): Promise<void> {
  if (!creation || !base || creation.enCours || versId(creation.nom) === '') return;
  const { genre, nom, deck, categorie } = creation;
  const id = identifiant(genre, deck, nom);
  const g = gabarit(id, genre, nom, deck, categorie);
  const m: Modif = { id, nom, nouvelle: true, genre, champs: Object.fromEntries(champsDe(g).map((f) => [f.cle, g[f.cle] ?? null])), avant: {}, modifie_le: new Date().toISOString() };
  creation.enCours = true;
  majCreation();
  try {
    await base.collection('modifs').doc(id).set(m);
    modifs.set(id, m);
    reconstruire();
    creation = null;
    $('creation').hidden = true;
    // La carte créée doit être visible : les filtres qui la cacheraient sont levés.
    if (!retenue(effective(origine(id)))) { filtres.texte = ''; ($('recherche') as HTMLInputElement).value = ''; filtres.deck.clear(); filtres.rarete.clear(); filtres.categorie.clear(); filtres.cout.clear(); filtres.archetype.clear(); filtres.horsGabarit = false; rendrePuces(); retenir(); }
    rendreGrille();
    ouvrir(id);
    document.querySelector(`.tuile[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'center' });
    notifier(`« ${nom} » est créée : complétez sa fiche.`);
  } catch (e) {
    if (creation) creation.enCours = false;
    majCreation();
    notifier(`Création refusée : ${(e as Error).message ?? e}`);
  }
}

// ------------------------------------------------------------------ onglets et quêtes

type Onglet = 'cartes' | 'quetes' | 'stats' | 'decks' | 'lexique' | 'paquets' | 'images' | 'archetypes';
function montrerOnglet(o: Onglet): void {
  if (o !== 'cartes' && sale()) { alerteNonEnregistre = true; rendreEditeur(); return; }
  if (o !== 'cartes' && ouverte) fermer(true);
  if (o !== 'quetes' && !quetes.fermer()) return;
  if (o !== 'decks' && decks && !decks.fermer()) return;
  if (o !== 'lexique' && lexique && !lexique.fermer()) return;
  document.body.dataset.onglet = o;
  for (const b of document.querySelectorAll<HTMLElement>('[data-onglet-vers]')) b.setAttribute('aria-selected', String(b.dataset.ongletVers === o));
  if (o === 'quetes') quetes.rafraichir(); else if (o === 'stats') stats.rafraichir(); else if (o === 'decks') decks?.rafraichir(); else if (o === 'lexique') lexique?.rafraichir(); else if (o === 'paquets') { paquets?.rafraichir(); enLigne?.rafraichir(); } else if (o === 'images') images?.rafraichir(); else if (o === 'archetypes') archetypesAtelier?.rafraichir(); else ajusterTextes($('grille'));
  try { sessionStorage.setItem('atelier-onglet', o); } catch { /* stockage indisponible */ }
  window.scrollTo({ top: 0 });
}

/** Une carte vue par l'onglet « Statistiques » : ses grandeurs chiffrées. */
function versStat(c: Carte): CarteStat {
  const chiffre = (v: unknown) => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : null);
  const pion = c.categorie === 'Pion';
  const lu = (v: unknown) => { const r = mouvement(v); return r.erreur ? null : r.m; };
  return {
    id: c.id, nom: c.nom || '(sans nom)', deck: c.deck, famille: c._famille, rarete: c.rarete, categorie: c.categorie,
    cout: coutTotal(c), po: Number(c.cout_dollars) || 0,
    atk: pion ? chiffre(c.atk) : null, pv: pion ? chiffre(c.pv) : null,
    deplacement: pion ? lu(c.deplacement) : null, portee: pion ? lu(c.portee) : null,
    types: c.types ?? [], archetype: archetypeCarte(c), motsCles: c._mots_cles ?? [], exemplaires: Number(c.exemplaires) || 0,
    decksDuCout: Object.values(c.cout_faveurs ?? {}).filter((v) => v === 'X' || Number(v) > 0).length,
  };
}
const stats = installerStatistiques({
  cartes: () => cartes.map(effective).filter((c) => !c._jeton && !c._recompense && !c._empereur && retenue(c)).map(versStat),
  ouvrir: (id) => { montrerOnglet('cartes'); if (document.body.dataset.onglet === 'cartes') ouvrir(id); },
});

const quetes = installerQuetes({
  cartes: () => cartes.map(effective).map((c) => ({ id: c.id, nom: c.nom, deck: c.deck, famille: c._famille, categorie: c.categorie, recompense: !!c._recompense, jeton: !!c._jeton, empereur: !!c._empereur })),
  dessin: (id, largeur) => { const c = cartes.find((x) => x.id === id); return c ? carteHtml(fiche(effective(c)), { largeur }) : ''; },
  notifier,
  apresChangement: () => { majEtat(); if (!$('resume').hidden) rendreResume(); },
  creerRecompense: () => { montrerOnglet('cartes'); if (document.body.dataset.onglet === 'cartes') ouvrirCreation('recompense'); },
});

// ------------------------------------------------------------------ événements

document.addEventListener('click', (ev) => {
  const el = (ev.target as HTMLElement).closest<HTMLElement>('[data-action], [data-filtre]');
  if (!el) {
    if ((ev.target as HTMLElement).id === 'resume') $('resume').hidden = true;
    if ((ev.target as HTMLElement).id === 'creation') { $('creation').hidden = true; creation = null; }
    return;
  }
  if (el.dataset.filtre) {
    const ens = { 'filtre-deck': filtres.deck, 'filtre-rarete': filtres.rarete, 'filtre-categorie': filtres.categorie, 'filtre-cout': filtres.cout, 'filtre-archetype': filtres.archetype, 'filtre-illustration': filtres.illustration }[el.dataset.filtre]!;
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
    case 'ouvrir-depuis-resume': $('resume').hidden = true; montrerOnglet('cartes'); if (document.body.dataset.onglet === 'cartes') ouvrir(el.dataset.id!); break;
    case 'ouvrir-paquets-depuis-resume': $('resume').hidden = true; montrerOnglet('paquets'); break;
    case 'ouvrir-images-depuis-resume': $('resume').hidden = true; montrerOnglet('images'); break;
    case 'ouvrir-archetypes-depuis-resume': $('resume').hidden = true; montrerOnglet('archetypes'); break;
    case 'ouvrir-regle-depuis-resume': $('resume').hidden = true; montrerOnglet('lexique'); if (document.body.dataset.onglet === 'lexique') lexique?.ouvrir(el.dataset.id!); break;
    case 'ouvrir-deck-depuis-resume': $('resume').hidden = true; montrerOnglet('decks'); if (document.body.dataset.onglet === 'decks') decks?.ouvrir(el.dataset.id!); break;
    case 'ouvrir-quete-depuis-resume': $('resume').hidden = true; montrerOnglet('quetes'); if (document.body.dataset.onglet === 'quetes') quetes.ouvrir(el.dataset.id!); break;
    case 'fermer-creation': $('creation').hidden = true; creation = null; break;
    case 'onglet': montrerOnglet(el.dataset.ongletVers as Onglet); break;
    case 'avis': ev.preventDefault(); ev.stopPropagation(); void donnerAvis(el.dataset.id!, el.dataset.avis as Avis); break;
    case 'hors-gabarit': filtres.horsGabarit = !filtres.horsGabarit; rendrePuces(); rendreGrille(); retenir(); break;
    case 'copier-prompt':
      if (brouillon) navigator.clipboard.writeText(promptComplet(brouillon)).then(() => notifier('Prompt copié.'), () => notifier('Copie refusée par le navigateur.'));
      break;
    case 'copier-resume':
      navigator.clipboard.writeText(texteResume()).then(() => notifier('Résumé copié.'), () => notifier('Copie refusée par le navigateur.'));
      break;
  }
});

document.addEventListener('keydown', (ev) => {
  const el = ev.target as HTMLElement;
  if (ev.key === 'Enter' && el.dataset.action === 'ouvrir') { ouvrir(el.dataset.id!); return; }
  if (ev.key === 'Escape') {
    if (decks?.fermerLoupe()) return;
    if (document.body.dataset.onglet === 'lexique' && lexique && !lexique.fermer()) return;
    if (!$('creation').hidden) { $('creation').hidden = true; creation = null; } else if (!$('resume').hidden) $('resume').hidden = true; else if (ouverte) fermer(); else quetes.fermer();
    return;
  }
  const enSaisie = ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
  if (ouverte && !enSaisie && (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight')) voisine(ev.key === 'ArrowLeft' ? -1 : 1);
  if (ouverte && (ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') { ev.preventDefault(); void enregistrer(); }
});

$('editeur').addEventListener('input', (ev) => {
  const el = ev.target as HTMLInputElement;
  if (el.dataset.champ) saisir(el);
});
$('editeur').addEventListener('submit', (ev) => ev.preventDefault());
$('creation').addEventListener('input', majCreation);
$('creation').addEventListener('submit', (ev) => { ev.preventDefault(); void creer(); });
$('nouvelle-carte').addEventListener('click', () => ouvrirCreation());
$('recherche').addEventListener('input', (ev) => { filtres.texte = (ev.target as HTMLInputElement).value; rendreGrille(); });
$('tri').addEventListener('change', (ev) => { filtres.tri = (ev.target as HTMLSelectElement).value; rendreGrille(); retenir(); });
$('seulement-modifiees').addEventListener('click', () => { filtres.seulementModifiees = !filtres.seulementModifiees; rendrePuces(); rendreGrille(); retenir(); });
$('a-revoir').addEventListener('click', () => { filtres.aRevoir = !filtres.aRevoir; rendrePuces(); rendreGrille(); retenir(); });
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
      deck: [...filtres.deck], rarete: [...filtres.rarete], categorie: [...filtres.categorie], cout: [...filtres.cout], archetype: [...filtres.archetype], illustration: [...filtres.illustration],
      tri: filtres.tri, modifiees: filtres.seulementModifiees, aRevoir: filtres.aRevoir, horsGabarit: filtres.horsGabarit, taille: ($('taille') as HTMLInputElement).value,
    }));
  } catch { /* stockage indisponible */ }
}
function relire(): void {
  try {
    const r = JSON.parse(localStorage.getItem('atelier-cartes') ?? 'null');
    if (!r) return;
    for (const k of ['deck', 'rarete', 'categorie', 'cout', 'archetype', 'illustration'] as const) (r[k] ?? []).forEach((v: string) => filtres[k].add(v));
    filtres.horsGabarit = !!r.horsGabarit;
    if (r.tri) filtres.tri = r.tri;
    filtres.seulementModifiees = !!r.modifiees;
    filtres.aRevoir = !!r.aRevoir;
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
    const intact = !sale();
    // Un document vaut pour une carte du jeu, ou pour une carte créée ici (marquée « nouvelle ») ; les autres sont ignorés.
    modifs = new Map(snap.docs.map((d) => {
      const m = d.data() as Modif;
      return [d.id, { ...m, id: d.id, champs: m.champs ?? {}, avant: m.avant ?? {}, nouvelle: m.nouvelle === true }] as [string, Modif];
    }).filter(([id, m]) => (exportees.some((c) => c.id === id) || m.nouvelle)
      // Un document déjà reporté dans le jeu ne compte plus : la carte du jeu porte déjà ses changements. Il recompte dès
      // que Julian modifie de nouveau la carte (sa date change).
      && !(m.modifie_le && reportees[id] === m.modifie_le)));
    reconstruire();
    if (brouillon && !cartes.some((c) => c.id === brouillon!.id)) fermer(true);
    rendreGrille();
    if (brouillon && intact) { brouillon = effective(origine(brouillon.id)); rendreEditeur(); } else majFiche();
    if (!$('resume').hidden) rendreResume();
    quetes.rafraichir();
    if (document.body.dataset.onglet === 'decks') decks?.rafraichir();
  }, () => { clearTimeout(delai); etatBase = 'erreur'; majEtat(); });
  // Avis sur les illustrations : seules les cases et les nombres changent, la grille reste en place.
  base.collection('avis-illustrations').onSnapshot((snap) => {
    const avant = avisImages;
    avisImages = new Map(snap.docs.map((d) => [d.id, d.data() as DocAvis]));
    for (const id of new Set([...avant.keys(), ...avisImages.keys()])) if (json(avant.get(id)) !== json(avisImages.get(id))) majCasesAvis(id);
    rendrePuces();
  }, () => notifier('Les avis sur les illustrations ne se lisent pas : rechargez la page.'));
  quetes.brancher(base);
  decks?.brancher(base);
  lexique?.brancher(base);
  paquets?.brancher(base);
  enLigne?.brancher(base);
  images?.brancher(base);
  archetypesAtelier?.brancher(base);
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
    const donnees = await r.json() as { commit: string; genere_le: string; cartes: Carte[]; reportees?: Record<string, string>; decks_depart?: unknown[]; a_revoir?: Revoir; images?: ConsignesImages };
    exportees = donnees.cartes;
    consignesImages = donnees.images ?? null;
    reportees = donnees.reportees ?? {};
    revoir = donnees.a_revoir ?? revoir;
    decks = installerDecks({
      cartes: () => cartes.map(effective).map((c) => ({
        id: c.id, nom: c.nom || '(sans nom)', deck: c.deck, famille: c._famille, categorie: c.categorie, rarete: c.rarete,
        cout: coutTotal(c), faveurs: c.cout_faveurs ?? {}, po: Number(c.cout_dollars) || 0, effet: String(c.effet ?? ''), recompense: !!c._recompense, jeton: !!c._jeton, empereur: !!c._empereur,
      })),
      dessin: (id, largeur) => { const c = cartes.find((x) => x.id === id); return c ? carteHtml(fiche(effective(c)), { largeur }) : ''; },
      ouvrirCarte: (id) => { montrerOnglet('cartes'); if (document.body.dataset.onglet === 'cartes') ouvrir(id); },
      notifier,
      apresChangement: () => { majEtat(); if (!$('resume').hidden) rendreResume(); },
      regles: { tailleDeck: REGLES_PAR_DEFAUT.tailleDeck, exemplairesParRarete: REGLES_PAR_DEFAUT.exemplairesParRarete },
    }, { decks: donnees.decks_depart ?? [], revoir, reportees });
    lexique = installerLexique({
      cartes: () => cartes.map(effective).map((c) => ({
        id: c.id, nom: c.nom || '(sans nom)', famille: c._famille, effet: String(c.effet ?? ''), motsCles: Array.isArray(c.mots_cles) ? c.mots_cles : [], jeton: !!c._jeton,
      })),
      ouvrirCarte: (id) => { montrerOnglet('cartes'); if (document.body.dataset.onglet === 'cartes') ouvrir(id); },
      notifier,
      apresChangement: () => { majEtat(); if (!$('resume').hidden) rendreResume(); },
    }, { reportees });
    paquets = installerPaquets({
      dessin: (id, largeur) => { const c = cartes.find((x) => x.id === id); return c ? carteHtml(fiche(effective(c)), { largeur }) : ''; },
      ouvrirCarte: (id) => { montrerOnglet('cartes'); if (document.body.dataset.onglet === 'cartes') ouvrir(id); },
      notifier,
      apresChangement: () => { majEtat(); if (!$('resume').hidden) rendreResume(); },
    }, { reportees });
    enLigne = installerEnLigne({
      notifier,
      apresChangement: () => { majEtat(); if (!$('resume').hidden) rendreResume(); },
    }, { reportees });
    images = installerImages({
      notifier,
      apresChangement: () => { majEtat(); if (!$('resume').hidden) rendreResume(); },
      exemple: (nature, divinite, k) => {
        const genre = (c: Carte) => (c._jeton ? 'Jeton' : c._empereur ? 'Empereur' : c.categorie);
        const decrite = (x: Carte) => !!String(x.description_image ?? '').trim();
        const typee = (x: Carte) => decrite(x) && typesDecrits(Array.isArray(x.types) ? x.types : [], k).length > 0;
        const liste = cartes.map(effective).filter((c) => genre(c) === nature);
        const siennes = liste.filter((c) => c.deck === divinite);
        // De préférence une carte décrite dont un type l'est aussi, pour que l'exemple montre tout le prompt.
        const c = siennes.find(typee) ?? siennes.find(decrite) ?? siennes[0] ?? liste.find(decrite) ?? liste[0];
        return c ? { nom: c.nom, prompt: promptComplet(c, k) } : null;
      },
      types: (): TypeTrouve[] => {
        const par = new Map<string, string[]>();
        for (const c of cartes.map(effective)) for (const t of Array.isArray(c.types) ? c.types : []) {
          const nom = String(t).trim();
          if (nom) par.set(nom, [...(par.get(nom) ?? []), String(c.nom).trim()]);
        }
        // L'écriture la plus fréquente d'abord : elle donne son nom au type quand les consignes n'en ont pas.
        return [...par].sort((a, b) => b[1].length - a[1].length).map(([nom, liste]) => ({ nom, cartes: liste }));
      },
    }, { reportees, jeu: consignesImages });
    archetypesAtelier = installerArchetypes({
      notifier,
      // Un gabarit changé redessine les cartes de l'onglet « Cartes » (déplacement, portée, hors gabarit).
      apresChangement: () => { rendrePuces(); rendreGrille(); majEtat(); if (!$('resume').hidden) rendreResume(); },
      pions: (): PionDuJeu[] => cartes.filter((c) => aDesArchetypes(c) || c._empereur).map((c) => {
        const m = modifs.get(c.id);
        return {
          id: c.id, nom: String(c.nom || '(sans nom)'), types: Array.isArray(c.types) ? c.types : [], deplacement: c.deplacement, portee: c.portee,
          genre: c._jeton ? 'jeton' : c._empereur ? 'empereur' : 'pion',
          ficheModifiee: !!m && ('deplacement' in m.champs || 'portee' in m.champs),
        };
      }),
      ouvrirCarte: (id) => { montrerOnglet('cartes'); if (document.body.dataset.onglet === 'cartes') ouvrir(id); },
      enClair: (cle, m) => enClair(cle, m),
    }, { reportees });
    reconstruire();
    infoDonnees = { commit: donnees.commit, genere_le: donnees.genere_le };
  } catch (e) {
    $('etat').textContent = `Impossible de lire les cartes (${(e as Error).message}).`;
    return;
  }
  rendreGrille();
  let onglet: Onglet = 'cartes';
  try { const garde = sessionStorage.getItem('atelier-onglet'); if (garde === 'quetes' || garde === 'stats' || garde === 'decks' || garde === 'lexique' || garde === 'paquets' || garde === 'images' || garde === 'archetypes') onglet = garde; } catch { /* stockage indisponible */ }
  montrerOnglet(onglet);
  void brancherBase();
}

void demarrer();
