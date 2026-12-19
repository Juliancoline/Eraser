// Catalogue des cartes : lit l'export du tableur (data/cartes) et les traductions (data/effets).
// Aucune statistique ni aucun texte de carte n'est écrit dans le code.

import khimTay from '../../data/cartes/khim-tay.json' with { type: 'json' };
import hera from '../../data/cartes/hera.json' with { type: 'json' };
import filitus from '../../data/cartes/filitus.json' with { type: 'json' };
import renanda from '../../data/cartes/renanda.json' with { type: 'json' };
import universelles from '../../data/cartes/universelles.json' with { type: 'json' };
import recompenses from '../../data/cartes/recompenses.json' with { type: 'json' };
import jetons from '../../data/cartes/jetons.json' with { type: 'json' };
import empereurs from '../../data/cartes/empereurs.json' with { type: 'json' };
import effetsKhimTay from '../../data/effets/khim-tay.json' with { type: 'json' };
import effetsHera from '../../data/effets/hera.json' with { type: 'json' };
import effetsFilitus from '../../data/effets/filitus.json' with { type: 'json' };
import effetsRenanda from '../../data/effets/renanda.json' with { type: 'json' };
import effetsUniverselles from '../../data/effets/universelles.json' with { type: 'json' };
import effetsRecompenses from '../../data/effets/recompenses.json' with { type: 'json' };
import effetsEmpereurs from '../../data/effets/empereurs.json' with { type: 'json' };
import effetsJetons from '../../data/effets/jetons.json' with { type: 'json' };

import { BRIQUES_IMPLEMENTEES, DECLENCHEURS_IMPLEMENTES, GESTIONNAIRES_IMPLEMENTES } from './implementees.ts';
import { lireMouvement } from './notation.ts';
import { DECKS } from './types.ts';
import type { Brique, Capacite, Categorie, Deck, Modele, ModeleJeton, MotCle } from './types.ts';

interface CarteExport {
  id: string; nom: string; rarete: string; categorie: string;
  cout_dollars: number | null; cout_faveurs: Record<string, number | string>;
  atk: number | string | null; pv: number | string | null;
  deplacement: string | number | null; portee: string | number | null;
  effet: string; types: string[]; exemplaires?: number;
  /** Nom du deck (« Khim Tay »…) : sert aux cartes Récompense, qui ne sont pas rangées par deck. */
  deck?: string;
  /** Texte d'ambiance, écrit en italique au bas de la carte ; sans effet sur le jeu. */
  ambiance?: string;
  /** Histoire de la carte (lore), lue à côté de la carte en grand ; sans effet sur le jeu. */
  lore?: string;
  /** Empereur : possédé par tous les comptes sans avoir à l'obtenir (aucun depuis le retrait de l'Empereur témoin, le 13/12/2026). */
  offert_a_tous?: boolean;
}

interface Traduction { mots_cles?: string[]; capacites?: Capacite[] }

/** Toutes les briques d'une liste, y compris celles imbriquées (si_deja, résultats d'un dé, capacité donnée). */
export function toutesLesBriques(effets: Brique[]): Brique[] {
  const liste: Brique[] = [];
  for (const b of effets) {
    liste.push(b);
    if (Array.isArray(b.si_deja)) liste.push(...toutesLesBriques(b.si_deja as Brique[]));
    if (b.resultats && typeof b.resultats === 'object') {
      for (const r of Object.values(b.resultats as Record<string, Brique[]>)) liste.push(...toutesLesBriques(r));
    }
    const cap = b.capacite as Capacite | undefined;
    if (cap?.effets) liste.push(...toutesLesBriques(cap.effets));
  }
  return liste;
}

function estImplemente(capacites: Capacite[]): boolean {
  return capacites.every((cap) => DECLENCHEURS_IMPLEMENTES.has(cap.declencheur)
    && toutesLesBriques([...cap.effets, ...(cap.cout?.effets ?? [])])
      .every((b) => BRIQUES_IMPLEMENTEES.has(b.brique) || (b.brique === 'special' && GESTIONNAIRES_IMPLEMENTES.has(String(b.gestionnaire)))));
}

const EXPORT: Record<Deck | 'universelles', CarteExport[]> = {
  khim_tay: khimTay as unknown as CarteExport[],
  hera: hera as unknown as CarteExport[],
  filitus: filitus as unknown as CarteExport[],
  renanda: renanda as unknown as CarteExport[],
  universelles: universelles as unknown as CarteExport[],
};

const TRADUCTIONS: Record<string, Traduction> = {
  ...(effetsKhimTay as unknown as Record<string, Traduction>),
  ...(effetsHera as unknown as Record<string, Traduction>),
  ...(effetsFilitus as unknown as Record<string, Traduction>),
  ...(effetsRenanda as unknown as Record<string, Traduction>),
  ...(effetsUniverselles as unknown as Record<string, Traduction>),
  ...(effetsRecompenses as unknown as Record<string, Traduction>),
  ...(effetsEmpereurs as unknown as Record<string, Traduction>),
};

function lireProduction(traduction: Traduction | undefined): Modele['production'] {
  for (const cap of traduction?.capacites ?? []) {
    if (cap.declencheur !== 'debut_tour') continue;
    const briques = cap.effets.filter((e) => e.brique === 'gagner' && (e.valeur as { compteur?: string })?.compteur === 'niveau_batiment');
    if (!briques.length) continue;
    if (briques[0].ressource === 'dollars') return { ressource: 'dollars', decks: [] };
    // « 1 / 2 / 3 faveurs Khim Tay et 1 / 2 / 3 faveurs Filitus » (15/12/2026) : une brique par divinité, chacune reçoit
    // la production entière (chacun). Une seule brique à plusieurs decks : le joueur en choisit un.
    if (briques.length > 1) return { ressource: 'faveur', decks: briques.map((b) => b.deck as Deck), chacun: true };
    const deck = briques[0].deck;
    const decks = (Array.isArray(deck) ? deck : deck === 'tous' ? DECKS : [deck]) as Deck[];
    return { ressource: 'faveur', decks };
  }
  return null;
}

function lireLargeur(traduction: Traduction | undefined): number {
  for (const cap of traduction?.capacites ?? []) {
    if (cap.declencheur !== 'aura') continue;
    for (const e of cap.effets) if (e.brique === 'largeur' && typeof e.cases === 'number') return e.cases;
  }
  return 1;
}

function construireModele(c: CarteExport, deck: Deck | 'universelles', recompense = false, empereur = false): Modele {
  const traduction = TRADUCTIONS[c.id];
  const coutFaveurs: Modele['coutFaveurs'] = {};
  for (const [d, v] of Object.entries(c.cout_faveurs ?? {})) coutFaveurs[d as Deck] = v === 'X' ? 'X' : Number(v);
  return {
    id: c.id,
    nom: c.nom,
    deck,
    rarete: c.rarete,
    categorie: c.categorie as Categorie,
    coutDollars: c.cout_dollars ?? 0,
    coutFaveurs,
    atk: c.atk,
    pv: c.pv,
    deplacement: lireMouvement(c.deplacement),
    portee: lireMouvement(c.portee),
    motsCles: (traduction?.mots_cles ?? []) as MotCle[],
    largeur: lireLargeur(traduction),
    types: c.types ?? [],
    effet: c.effet,
    ambiance: (c.ambiance ?? '').trim(),
    lore: (c.lore ?? '').trim(),
    exemplaires: c.exemplaires ?? (recompense ? 0 : 1),
    recompense,
    empereur,
    offert: c.offert_a_tous === true,
    aUnActif: (traduction?.capacites ?? []).some((cap) => cap.declencheur === 'actif'),
    aDesEffets: (traduction?.capacites ?? []).some((cap) => !cap.effets.every((e) =>
      e.brique === 'largeur' || e.brique === 'pose_libre' || (cap.declencheur === 'debut_tour' && e.brique === 'gagner'))),
    production: c.categorie === 'Bâtiment' ? lireProduction(traduction) : null,
    capacites: traduction?.capacites ?? [],
    implemente: estImplemente(traduction?.capacites ?? []),
  };
}


export const NOMS_DECKS: Record<Deck, string> = { khim_tay: 'Khim Tay', hera: 'Héra', filitus: 'Filitus', renanda: 'Renanda' };

/** Deck d'une carte Récompense ou d'un Empereur, d'après le nom écrit dans son champ « deck » (sinon : universelles). */
function deckDeRecompense(c: CarteExport): Deck | 'universelles' {
  return DECKS.find((d) => NOMS_DECKS[d] === c.deck) ?? 'universelles';
}

/**
 * Toutes les cartes : les 224 cartes des decks, puis les cartes Récompense (drapeau « recompense »), qui ne
 * sont dans aucun deck et qu'on n'obtient qu'en terminant une quête (src/moteur/quetes.ts), puis les Empereurs
 * (drapeau « empereur », catégorie « Empereur »).
 */
export const MODELES: ReadonlyMap<string, Modele> = new Map([
  ...(Object.keys(EXPORT) as (Deck | 'universelles')[]).flatMap((deck) =>
    EXPORT[deck].map((c) => [c.id, construireModele(c, deck)] as const)),
  ...(recompenses as unknown as CarteExport[]).map((c) => [c.id, construireModele(c, deckDeRecompense(c), true)] as const),
  ...(empereurs as unknown as CarteExport[]).map((c) => [c.id, construireModele(c, deckDeRecompense(c), false, true)] as const),
]);

/**
 * Les cartes Empereur (data/cartes/empereurs.json, demande de Julian du 13/12/2026) : chaque deck en choisit une,
 * qui donne ses statistiques, ses mots-clés et ses capacités à ses deux Empereurs (le vrai et le Faux-Empereur, clone
 * exact). Un Empereur n'est pas dans les 40 cartes du deck et ne se joue pas depuis la main.
 */
export const EMPEREURS: readonly Modele[] = [...MODELES.values()].filter((m) => m.empereur);

/**
 * La carte d'un Empereur qui n'est plus dans les données (l'Empereur témoin, retiré le 13/12/2026, dans une partie
 * sauvegardée avant) : ses pions gardent leurs statistiques et leurs mots-clés ; ils n'ont aucune capacité, comme le
 * témoin. Elle ne sert qu'à lire ces parties.
 */
export function empereurDisparu(id: string): Modele {
  return { ...EMPEREURS[0]!, id, nom: 'Empereur', capacites: [], motsCles: [], offert: false };
}

export const JETONS: ReadonlyMap<string, ModeleJeton> = new Map(
  (jetons as unknown as {
    id: string; nom: string; atk: number; pv: number; deplacement: string | number; portee: string | number; types: string[];
    mots_cles?: string[]; tir_allie_par_dessus?: boolean; ambiance?: string; effet?: string;
  }[])
    .map((j) => [j.id, {
      id: j.id, nom: j.nom, atk: j.atk, pv: j.pv,
      deplacement: lireMouvement(j.deplacement), portee: lireMouvement(j.portee), types: j.types,
      motsCles: (j.mots_cles ?? []) as MotCle[], tirAllieParDessus: j.tir_allie_par_dessus === true, ambiance: (j.ambiance ?? '').trim(),
      effet: (j.effet ?? '').trim(),
      // Capacités d'un jeton (15/12/2026) : traduites dans data/effets/jetons.json comme celles d'une carte.
      capacites: (effetsJetons as unknown as Record<string, Traduction>)[j.id]?.capacites ?? [],
      largeur: lireLargeur((effetsJetons as unknown as Record<string, Traduction>)[j.id]),
      poseLibre: ((effetsJetons as unknown as Record<string, Traduction>)[j.id]?.capacites ?? [])
        .some((cap) => cap.declencheur === 'aura' && cap.effets.some((b) => b.brique === 'pose_libre')),
    }]),
);

export function modele(id: string): Modele {
  const m = MODELES.get(id);
  if (!m) throw new Error(`Carte inconnue : ${id}`);
  return m;
}

/** Composition d'un deck en partie : les exemplaires de ses cartes, plus 1 exemplaire de chaque universelle. */
export function compositionDeck(deck: Deck): string[] {
  const ids: string[] = [];
  for (const c of EXPORT[deck]) for (let i = 0; i < (c.exemplaires ?? 1); i++) ids.push(c.id);
  for (const c of EXPORT.universelles) ids.push(c.id);
  return ids;
}
