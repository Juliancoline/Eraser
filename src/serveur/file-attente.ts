// File d'attente (étape 7, 13/12/2026 ; réponses de Julian : « que la file amicale pour l'instant », le bouton
// « Classée » grisé avec « Prochainement ») : un joueur connecté y entre avec un deck jouable ; toutes les 2 secondes,
// le serveur forme des paires et crée pour chacune une partie trouvée (chrono imposé, sans bac à sable, voir
// parties.ts). La file est gardée en mémoire : un redémarrage la vide, et la page relance alors la recherche.
//
// Le navigateur interroge GET /api/file toutes les 2 secondes ; un joueur dont la page ne donne plus de nouvelles
// depuis file.sans_nouvelles secondes sort de la file. Chiffres dans data/en-ligne.json.

import { REGLES_EN_LIGNE } from '../moteur/en-ligne.ts';
import type { ReglesEnLigne } from '../moteur/en-ligne.ts';
import type { DeckConstruit, IdJoueur } from '../moteur/types.ts';
import { ErreurAcces } from './parties.ts';
import type { JoueurCompte, Parties } from './parties.ts';

// « beta » (13/12/2026) : file à part du mode « Beta test » ; ses joueurs ne rencontrent que des joueurs de ce mode, et
// leur partie suit les règles de data/beta-test.json.
export type ModeFile = 'amicale' | 'beta';

/** Ce qu'un joueur voit de son adversaire trouvé : son pseudo et sa cote (null : « Non classé »), rien de son deck. */
export interface AdversaireTrouve { pseudo: string; cote: null }

/** La partie trouvée pour un joueur. depart : heure (ms) où les deux joueurs arrivent au plateau. */
export interface Trouvee { code: string; jeton: string; joueur: IdJoueur; adversaire: AdversaireTrouve; depart: number }

export interface Entree {
  compte: JoueurCompte;
  deck: DeckConstruit;
  mode: ModeFile;
  /** Entrée dans la file, et dernière nouvelle de la page (ms). */
  depuis: number;
  vu: number;
  trouvee?: Trouvee;
}

/** Ce que GET /api/file répond. attente et dans sont en millisecondes. */
export type EtatFile =
  | { statut: 'absent' }
  | { statut: 'recherche'; mode: ModeFile; attente: number }
  | { statut: 'trouvee'; code: string; jeton: string; joueur: IdJoueur; adversaire: AdversaireTrouve; dans: number };

/**
 * Forme les paires d'une file (fonction pure) : les joueurs qui attendent depuis le plus longtemps d'abord, jamais un
 * compte contre lui-même, et pas deux fois de suite le même adversaire quand un autre joueur attend.
 * derniers : le dernier adversaire trouvé de chaque compte.
 */
export function formerPaires(entrees: Entree[], derniers: ReadonlyMap<number, number>): [Entree, Entree][] {
  const libres = entrees.filter((e) => !e.trouvee).sort((a, b) => a.depuis - b.depuis);
  const paires: [Entree, Entree][] = [];
  const pris = new Set<Entree>();
  for (const a of libres) {
    if (pris.has(a)) continue;
    const candidats = libres.filter((b) => b !== a && !pris.has(b) && b.compte.id !== a.compte.id && b.mode === a.mode);
    const b = candidats.find((x) => derniers.get(a.compte.id) !== x.compte.id && derniers.get(x.compte.id) !== a.compte.id) ?? candidats[0];
    if (!b) continue;
    pris.add(a).add(b);
    paires.push([a, b]);
  }
  return paires;
}

export class FileAttente {
  private readonly parties: Parties;
  private readonly regles: ReglesEnLigne;
  /** Une entrée par compte. */
  private readonly entrees = new Map<number, Entree>();
  private readonly derniers = new Map<number, number>();
  private minuterie: ReturnType<typeof setInterval> | null = null;

  constructor(parties: Parties, regles: ReglesEnLigne = REGLES_EN_LIGNE) {
    this.parties = parties;
    this.regles = regles;
  }

  /** Forme les paires toutes les 2 secondes (sans retenir le serveur à l'arrêt). */
  demarrer(intervalleMs = 2000): void {
    if (this.minuterie) return;
    this.minuterie = setInterval(() => this.former(), intervalleMs);
    (this.minuterie as { unref?: () => void }).unref?.();
  }

  arreter(): void {
    if (this.minuterie) clearInterval(this.minuterie);
    this.minuterie = null;
  }

  get taille(): number { return [...this.entrees.values()].filter((e) => !e.trouvee).length; }

  /** Entre dans la file (ou y change de deck) ; une recherche à la fois par compte. */
  entrer(compte: JoueurCompte, deck: DeckConstruit, mode: unknown): EtatFile {
    if (mode === 'classee') throw new ErreurAcces(400, 'Les parties classées arrivent prochainement.');
    if (mode !== undefined && mode !== 'amicale' && mode !== 'beta') throw new ErreurAcces(400, 'Type de partie inconnu.');
    const maintenant = Date.now();
    const deja = this.entrees.get(compte.id);
    // Changer de mode remet l'attente à zéro : c'est une autre file.
    const garde = deja && !deja.trouvee && deja.mode === (mode ?? 'amicale');
    this.entrees.set(compte.id, { compte, deck, mode: mode ?? 'amicale', depuis: garde ? deja.depuis : maintenant, vu: maintenant });
    this.former();
    return this.etat(compte.id);
  }

  quitter(compteId: number): void {
    const e = this.entrees.get(compteId);
    // Une partie déjà trouvée n'est pas annulée : elle est dans « Vos parties en cours ».
    if (e && !e.trouvee) this.entrees.delete(compteId);
  }

  /** État de la recherche du compte ; chaque appel est une nouvelle de sa page. */
  etat(compteId: number): EtatFile {
    this.nettoyer();
    const e = this.entrees.get(compteId);
    if (!e) return { statut: 'absent' };
    e.vu = Date.now();
    if (e.trouvee) {
      const { code, jeton, joueur, adversaire, depart } = e.trouvee;
      return { statut: 'trouvee', code, jeton, joueur, adversaire, dans: Math.max(0, depart - Date.now()) };
    }
    return { statut: 'recherche', mode: e.mode, attente: Date.now() - e.depuis };
  }

  /** Retire les pages muettes et les parties trouvées déjà annoncées depuis longtemps. */
  private nettoyer(): void {
    const limite = Date.now() - this.regles.file.sans_nouvelles * 1000;
    for (const [id, e] of this.entrees) if (e.vu < limite) this.entrees.delete(id);
  }

  /** Forme les paires et crée leurs parties. */
  former(): void {
    this.nettoyer();
    for (const [a, b] of formerPaires([...this.entrees.values()], this.derniers)) {
      let sieges;
      try {
        sieges = this.parties.creerTrouvee([{ compte: a.compte, deck: a.deck }, { compte: b.compte, deck: b.deck }], a.mode === 'beta');
      } catch (err) {
        // Un deck refusé par le moteur (règles changées depuis l'entrée) : le joueur sort de la file.
        console.error('File d\'attente : partie impossible à créer', err);
        this.entrees.delete(a.compte.id);
        this.entrees.delete(b.compte.id);
        continue;
      }
      const depart = Date.now() + this.regles.file.delai_depart * 1000;
      a.trouvee = { ...sieges[0], adversaire: { pseudo: b.compte.pseudo, cote: null }, depart };
      b.trouvee = { ...sieges[1], adversaire: { pseudo: a.compte.pseudo, cote: null }, depart };
      this.derniers.set(a.compte.id, b.compte.id);
      this.derniers.set(b.compte.id, a.compte.id);
    }
  }
}
