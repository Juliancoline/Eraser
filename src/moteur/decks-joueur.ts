// Decks des joueurs (étape 5, réponses de Julian du 13/12/2026) : règles partagées par le serveur, qui les garde
// dans la base, et par la page, qui les compose dans l'éditeur.
//
// - Un joueur a 6 decks au plus. Un deck a exactement 40 cartes pour être jouable (tailleDeck, 60 jusqu'au 15/12/2026) ;
//   l'éditeur refuse la 41e. Un deck incomplet s'enregistre, mais il est grisé et ne se joue pas. Un deck de plus de
//   40 cartes (enregistré quand la règle était de 60) se garde aussi, grisé, le temps que le joueur le réduise.
// - Exemplaires : 3 d'une commune, 2 d'une rare, 1 d'une épique (exemplairesParRarete), comme dans tout deck.
// - Comme dans les grands jeux de cartes en ligne, on peut copier une liste (code de deck, deck de départ) même sans
//   en posséder les cartes : celles qui manquent restent grisées jusqu'à ce qu'on les obtienne, et le deck ne se joue
//   pas tant qu'il en manque. On peut les retirer et les remplacer.
// - Empereur (13/12/2026) : chaque deck choisit une carte Empereur parmi celles du joueur, hors des 40 cartes. La
//   divinité ne se choisit plus (plus de faveur de divinité au début du tour) : elle est déduite (diviniteDuDeck) et
//   ne donne plus que le dos des cartes.

import { cartesManquantes } from './collection.ts';
import type { Collection } from './collection.ts';
import { MODELES, NOMS_DECKS } from './cartes.ts';
import { REGLES_PAR_DEFAUT } from './regles.ts';
import { DECKS, ErreurRegle } from './types.ts';
import type { Deck, DeckConstruit } from './types.ts';

export const DECKS_MAX = 6;
export const TAILLE_DECK = REGLES_PAR_DEFAUT.tailleDeck.max;
/**
 * Le plus grand deck qu'on puisse enregistrer : celui d'avant le passage à 40 cartes (15/12/2026). Un deck de 60 cartes
 * enregistré avant reste lisible et se réduit carte par carte ; l'éditeur n'en ajoute pas au-delà de TAILLE_DECK.
 */
export const LISTE_MAX = Math.max(TAILLE_DECK, 60);
export const NOM_MAX = 40;

/** Un deck tel qu'on le compose et qu'on le garde : nom, Empereur (null : pas encore choisi), exemplaires de chaque carte. */
export interface ListeDeck { nom: string; empereur: string | null; cartes: Record<string, number> }

/** Un deck enregistré sur le compte. */
export interface DeckJoueur extends ListeDeck { id: number; modifieLe: string }

/** Exemplaires qu'un deck peut contenir de cette carte (0 : carte inconnue ou Récompense). */
export function maxDansDeck(id: string): number {
  const m = MODELES.get(id);
  if (!m || m.recompense || m.empereur) return 0;
  return REGLES_PAR_DEFAUT.exemplairesParRarete[m.rarete] ?? 1;
}

export const totalListe = (l: Pick<ListeDeck, 'cartes'>): number => Object.values(l.cartes).reduce((s, n) => s + n, 0);

/** Les cartes du deck, un id par exemplaire (pour le moteur). */
export const cartesListe = (l: Pick<ListeDeck, 'cartes'>): string[] => Object.entries(l.cartes).flatMap(([id, n]) => Array<string>(n).fill(id));

/** Est-ce une carte Empereur ? */
export const estEmpereur = (id: unknown): id is string => typeof id === 'string' && MODELES.get(id)?.empereur === true;

/**
 * Divinité d'un deck, pour le dos de ses cartes et son nom dans les pioches : celle de son Empereur s'il en a une,
 * sinon celle qui a le plus de cartes (à égalité, dans l'ordre Khim Tay, Héra, Filitus, Renanda).
 */
export function diviniteDuDeck(l: Pick<ListeDeck, 'empereur' | 'cartes'>): Deck {
  const deEmpereur = l.empereur ? MODELES.get(l.empereur)?.deck : undefined;
  if (deEmpereur && deEmpereur !== 'universelles') return deEmpereur;
  const compte = new Map<Deck, number>(DECKS.map((d) => [d, 0]));
  for (const [id, n] of Object.entries(l.cartes)) {
    const d = MODELES.get(id)?.deck;
    if (d && d !== 'universelles') compte.set(d, compte.get(d)! + n);
  }
  return DECKS.reduce((a, d) => (compte.get(d)! > compte.get(a)! ? d : a), DECKS[0]);
}

/** Lit et vérifie un deck envoyé (éditeur, code de deck) : nom, Empereur, cartes connues, exemplaires, LISTE_MAX au plus. */
export function lireListe(brut: unknown): ListeDeck {
  if (typeof brut !== 'object' || brut === null) throw new ErreurRegle('Deck attendu.');
  const d = brut as Record<string, unknown>;
  const nom = (typeof d.nom === 'string' ? d.nom.replace(/\s+/g, ' ').trim() : '').slice(0, NOM_MAX) || 'Nouveau deck';
  if (d.empereur !== undefined && d.empereur !== null && !estEmpereur(d.empereur)) throw new ErreurRegle('Cet Empereur n\'existe pas.');
  if (typeof d.cartes !== 'object' || d.cartes === null || Array.isArray(d.cartes)) throw new ErreurRegle('Les cartes du deck sont attendues par id.');
  const cartes: Record<string, number> = {};
  for (const [id, n] of Object.entries(d.cartes as Record<string, unknown>)) {
    const max = maxDansDeck(id);
    if (!max) throw new ErreurRegle(`Carte inconnue : ${id}.`);
    if (!Number.isInteger(n) || (n as number) < 0) throw new ErreurRegle(`Nombre d'exemplaires invalide pour ${MODELES.get(id)!.nom}.`);
    if ((n as number) > max) throw new ErreurRegle(`${max} exemplaire${max > 1 ? 's' : ''} au plus de ${MODELES.get(id)!.nom} (${MODELES.get(id)!.rarete.toLowerCase()}).`);
    if (n) cartes[id] = n as number;
  }
  const total = totalListe({ cartes });
  if (total > LISTE_MAX) throw new ErreurRegle(`Un deck a ${TAILLE_DECK} cartes (celui-ci en a ${total}).`);
  return { nom, empereur: estEmpereur(d.empereur) ? d.empereur : null, cartes };
}

/**
 * Ce qu'il faut savoir d'un deck pour le jouer : cartes, celles qui manquent à la collection (l'Empereur à part),
 * jouable ou non et pourquoi.
 */
export function etatDeck(l: ListeDeck, collection: Collection | null): {
  total: number; manquantes: { id: string; manque: number }[]; manque: number; empereurManquant: boolean; jouable: boolean; raison: string | null;
} {
  const total = totalListe(l);
  const manquantes = collection ? cartesManquantes(collection, cartesListe(l)) : [];
  const manque = manquantes.reduce((s, x) => s + x.manque, 0);
  const empereurManquant = !!(collection && l.empereur && cartesManquantes(collection, [l.empereur]).length);
  const raison = total < TAILLE_DECK ? `${total} carte${total > 1 ? 's' : ''} sur ${TAILLE_DECK}`
    : total > TAILLE_DECK ? `${total} cartes sur ${TAILLE_DECK} : retirez-en ${total - TAILLE_DECK}`
    : !l.empereur ? 'choisissez son Empereur'
      : manque ? `il vous manque ${manque} carte${manque > 1 ? 's' : ''}${empereurManquant ? ' et son Empereur' : ''}`
        : empereurManquant ? 'il vous manque son Empereur' : null;
  return { total, manquantes, manque, empereurManquant, jouable: raison === null, raison };
}

/** Le deck à donner au moteur. */
export const deckDeListe = (l: ListeDeck, ref?: string): DeckConstruit => ({
  nom: l.nom, divinite: diviniteDuDeck(l), cartes: cartesListe(l), ...(l.empereur ? { empereur: l.empereur } : {}), ...(ref ? { ref } : {}),
});

// ---------------------------------------------------------------- codes de deck

// Un code de deck se copie et se colle pour partager une liste : « ERASER1 » suivi du deck compressé (deflate) en
// base64 d'URL. Les cartes y sont nommées par leur id, qui ne change pas quand Julian renomme une carte.
const PREFIXE = 'ERASER1';

async function transformer(octets: Uint8Array<ArrayBuffer>, flux: CompressionStream | DecompressionStream): Promise<Uint8Array<ArrayBuffer>> {
  const sortie = new Blob([octets]).stream().pipeThrough(flux);
  return new Uint8Array(await new Response(sortie).arrayBuffer()) as Uint8Array<ArrayBuffer>;
}

const versBase64 = (o: Uint8Array) => btoa(String.fromCharCode(...o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deBase64 = (t: string) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

// Contenu : [nom, Empereur (ou ""), cartes]. Les codes d'avant les Empereurs portaient une divinité à cette place :
// elle est ignorée, et le deck n'a pas d'Empereur.
export async function codeDeck(l: ListeDeck): Promise<string> {
  const texte = JSON.stringify([l.nom, l.empereur ?? '', Object.entries(l.cartes).map(([id, n]) => (n > 1 ? `${id}*${n}` : id)).join(',')]);
  return PREFIXE + versBase64(await transformer(new TextEncoder().encode(texte), new CompressionStream('deflate-raw')));
}

/** Lit un code de deck collé ; les cartes qui n'existent plus sont écartées et comptées. */
export async function lireCodeDeck(code: string): Promise<{ liste: ListeDeck; ecartees: number }> {
  const brut = code.trim().replace(/\s+/g, '');
  if (!brut.startsWith(PREFIXE)) throw new ErreurRegle('Ce n\'est pas un code de deck ERASER.');
  let valeur: unknown;
  try {
    valeur = JSON.parse(new TextDecoder().decode(await transformer(deBase64(brut.slice(PREFIXE.length)), new DecompressionStream('deflate-raw'))));
  } catch {
    throw new ErreurRegle('Ce code de deck est abîmé : recopiez-le en entier.');
  }
  if (!Array.isArray(valeur) || typeof valeur[2] !== 'string') throw new ErreurRegle('Ce code de deck est abîmé : recopiez-le en entier.');
  const cartes: Record<string, number> = {};
  let ecartees = 0;
  for (const morceau of (valeur[2] as string).split(',').filter(Boolean)) {
    const [id, n] = morceau.split('*');
    const max = maxDansDeck(id ?? '');
    const voulu = Math.max(1, Math.trunc(Number(n ?? 1)) || 1);
    if (!max) { ecartees += voulu; continue; }
    cartes[id!] = Math.min(max, (cartes[id!] ?? 0) + voulu);
  }
  // Au-delà de LISTE_MAX cartes, on garde les premières ; un code de 60 cartes (d'avant le 15/12/2026) reste entier,
  // grisé jusqu'à ce que le joueur le réduise à TAILLE_DECK.
  let reste = LISTE_MAX;
  for (const id of Object.keys(cartes)) { const n = Math.min(cartes[id]!, reste); reste -= n; if (n) cartes[id] = n; else delete cartes[id]; }
  return { liste: lireListe({ nom: valeur[0], empereur: estEmpereur(valeur[1]) ? valeur[1] : null, cartes }), ecartees };
}

export const nomDivinite = (d: Deck) => NOMS_DECKS[d];
