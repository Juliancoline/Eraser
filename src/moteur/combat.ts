// Dégâts et attaques. Les éliminations et leurs déclencheurs sont traités ensuite par effets.ts (retirerMorts).

import { auras, ciblesAura, immunise } from './derive.ts';
import { aMotCle, bonusTirAllie, casesAutour, casesDu, dansSaMoitie, empereurEpargne, pionEn, pionsTraverses, rangeeBatiments } from './geometrie.ts';
import { estEmpereur, estPionBatiment } from './selection.ts';
import type { Batiment, CibleAttaque, Etat, Evenement, Pion } from './types.ts';

export type RaisonDegats = 'attaque' | 'explosion' | 'riposte' | 'effet' | 'piege' | 'infection' | 'fatigue' | 'poussee';

export interface Instance {
  victime: Pion | Batiment;
  montant: number;
  /** Uid du pion, du bâtiment ou du piège qui inflige les dégâts. */
  source: string;
  raison: RaisonDegats;
}

export const estPion = (v: Pion | Batiment): v is Pion => 'motsCles' in v;

/** Garde du corps : un pion avec une aura rediriger_degats subit à la place de la victime les dégâts qui la visent. */
function redirection(e: Etat, victime: Pion | Batiment): Pion | undefined {
  if (!estPion(victime)) return undefined;
  // Pacte de sang : redirection posée par un sort sur la victime.
  for (const m of e.modificateurs) {
    if (m.effet.genre !== 'redirection' || !('pion' in m.cible) || m.cible.pion !== victime.uid) continue;
    const vers = e.pions.find((p) => p.uid === (m.effet as { vers: string }).vers);
    if (vers && vers !== victime) return vers;
  }
  for (const a of auras(e, 'rediriger_degats')) {
    if (a.porteur === victime || !estPion(a.porteur)) continue;
    if (ciblesAura(e, a, 'de').includes(victime)) return a.porteur;
  }
  return undefined;
}

/**
 * L'aura bonus_degats vaut-elle pour cette attaque ? Par défaut, pour les attaques de son porteur. « pour » :
 * « allies » (Chemin de la victoire, 16/12/2026) : pour les attaques de tous les pions de son joueur ; avec
 * « colonne » : seulement contre une victime de la colonne du bâtiment qui la porte (un pion bâtiment qui a une case
 * dans cette colonne, ou le bâtiment de cet emplacement).
 */
function sourceDuBonus(e: Etat, a: { porteur: Pion | Batiment; b: Record<string, unknown> }, source: string, victime: Pion | Batiment): boolean {
  if (a.b.pour !== 'allies') return a.porteur.uid === source;
  const attaquant = e.pions.find((p) => p.uid === source);
  if (!attaquant || attaquant.proprietaire !== a.porteur.proprietaire) return false;
  if (!a.b.colonne || estPion(a.porteur)) return true;
  const col = (a.porteur as Batiment).colonne;
  return estPion(victime) ? col >= victime.x && col < victime.x + victime.largeur : (victime as Batiment).colonne === col;
}

/** Dégâts supplémentaires des auras du pion qui attaque (Assassin royal contre les Empereurs, Bélier contre les bâtiments…). */
export function bonusDegats(e: Etat, source: string, victime: Pion | Batiment): number {
  let total = 0;
  for (const a of auras(e, 'bonus_degats')) {
    if (!sourceDuBonus(e, a, source, victime)) continue;
    const contre = a.b.contre;
    const touche = contre === 'empereur' ? estPion(victime) && estEmpereur(victime)
      : contre === 'batiment' ? !estPion(victime)
        : contre === 'batiment_ou_pion_batiment' ? !estPion(victime) || estPionBatiment(victime)
          : contre === 'pion' ? estPion(victime) && !estEmpereur(victime) : false;
    if (!touche) continue;
    if (typeof a.b.valeur === 'number') total += a.b.valeur;
  }
  return total;
}

function facteurDegats(e: Etat, source: string, victime: Pion | Batiment): number {
  let f = 1;
  for (const a of auras(e, 'bonus_degats')) {
    if (a.porteur.uid !== source || typeof a.b.facteur !== 'number') continue;
    // Trébuchet (réponse de Julian) : le doublement vaut aussi contre les pions bâtiments.
    if ((a.b.contre === 'batiment' || a.b.contre === 'batiment_ou_pion_batiment') && (!estPion(victime) || estPionBatiment(victime))) f *= a.b.facteur;
  }
  return f;
}

/** Un bâtiment de la rangée a Blindé par une aura (Hal-Go le bâtisseur : « vos bâtiments ont Blindé »). */
function batimentBlinde(e: Etat, b: Batiment): boolean {
  return auras(e, 'donner_mot_cle').some((a) => a.b.mot_cle === 'Blindé' && ciblesAura(e, a).includes(b));
}

/**
 * Applique une instance de dégâts : redirection, Bouclier (annule), Blindé (−1, minimum 1 ; une attaque à 0 reste à 0).
 * Les dégâts réellement subis (plus de 0) sont notés dans e.degatsATraiter pour le déclencheur « subit_degats ».
 */
/**
 * Mal de l'invocation des effets (option malInvocationEffets, note de Julian du 20/12/2026) : les dégâts d'un effet dont
 * la source est un pion (non Enragé) ou un bâtiment arrivé en jeu ce tour épargnent un Empereur resté dans sa moitié ;
 * les dégâts d'une poussée bloquée qu'il provoque aussi (relecture du 22/12/2026).
 */
function effetEpargne(e: Etat, victime: Pion | Batiment, source: string, raison: RaisonDegats): boolean {
  if (!e.options.malInvocationEffets || (raison !== 'effet' && raison !== 'poussee') || !estPion(victime) || !estEmpereur(victime)) return false;
  const p = e.pions.find((q) => q.uid === source);
  if (p) return empereurEpargne(e, p, victime);
  const b = e.batiments.find((q) => q.uid === source);
  return !!b && b.arriveTour === e.tour && (!e.options.malInvocationMoitie || dansSaMoitie(e, victime));
}

export function infliger(e: Etat, instance: Instance): Evenement {
  const { source, raison } = instance;
  const garde = redirection(e, instance.victime);
  const victime = garde ?? instance.victime;
  const redirige = garde ? { redirige: instance.victime.uid } : {};
  let montant = instance.montant;
  if (montant > 0 && effetEpargne(e, victime, source, raison)) {
    return { type: 'degats', victime: victime.uid, montant: 0, source, raison, annule: "Mal de l'invocation", ...redirige };
  }
  if (estPion(victime) && montant > 0 && immunise(e, victime, 'degats')) {
    return { type: 'degats', victime: victime.uid, montant: 0, source, raison, annule: 'Immunité', ...redirige };
  }
  if (estPion(victime) && montant > 0 && aMotCle(victime, 'Bouclier')) {
    victime.base.motsCles = victime.base.motsCles.filter((m) => m !== 'Bouclier');
    e.modificateurs = e.modificateurs.filter((m) => !(m.effet.genre === 'mot_cle' && m.effet.mot === 'Bouclier' && 'pion' in m.cible && m.cible.pion === victime.uid));
    victime.motsCles = victime.motsCles.filter((m) => m !== 'Bouclier');
    return { type: 'degats', victime: victime.uid, montant: 0, source, raison, annule: 'Bouclier', ...redirige };
  }
  let reduit: 'Blindé' | undefined;
  if (montant > 0 && (estPion(victime) ? aMotCle(victime, 'Blindé') : batimentBlinde(e, victime))) {
    montant = Math.max(1, montant - 1);
    reduit = 'Blindé';
  }
  victime.pv -= montant;
  // Le faux d'une paire (Leopold De Ponce) disparaît aux premiers dégâts réellement subis.
  if (montant > 0 && estPion(victime) && victime.leurre) victime.pv = Math.min(victime.pv, 0);
  // Le dernier coup est celui qui compte pour « quand ce pion élimine » : des dégâts sans pion pour source (case
  // infectée, fatigue, piège, sort, bâtiment) effacent l'auteur d'une blessure plus ancienne.
  if (montant > 0) victime.blessePar = e.pions.some((p) => p.uid === source) ? source : null;
  // Sangsue Géante : un Empereur de ce joueur a subi des dégâts ce tour.
  if (montant > 0 && estPion(victime) && victime.empereur) e.joueurs[victime.proprietaire].empereurBlesseTour = e.tour;
  // Déclencheur « subit_degats » : lancé par resoudre() (effets.ts), pour les dégâts supérieurs à 0 seulement.
  if (montant > 0) (e.degatsATraiter ??= []).push({ victime: victime.uid, source, montant });
  return { type: 'degats', victime: victime.uid, montant, source, raison, ...(reduit ? { reduit } : {}), ...redirige };
}

/** Dégâts d'une attaque d'un pion sur une victime : ATK, bonus et multiplicateurs de ses auras. */
function degatsAttaque(e: Etat, attaquant: Pion, victime: Pion | Batiment, traverse = 0): number {
  return (attaquant.atk + bonusDegats(e, attaquant.uid, victime) + traverse) * facteurDegats(e, attaquant.uid, victime);
}

/**
 * Dégâts en plus selon les pions que l'attaque traverse (16/12/2026) : +N par pion ou Empereur traversé pour un
 * attaquant à l'aura bonus_traverse (Sœur sombre, avec Rayon X), et le bonus d'un pion allié par-dessus lequel il tire
 * (Voile noire : aura tir_allie_par_dessus avec bonus).
 */
function bonusTraversee(e: Etat, attaquant: Pion, victime: Pion | Batiment): number {
  const vers = estPion(victime) ? casesDu(victime) : [{ x: victime.colonne, y: rangeeBatiments(e, victime.proprietaire) }];
  const traverses = pionsTraverses(e, attaquant, vers);
  if (!traverses.length) return 0;
  let total = 0;
  // camp (16/12/2026) : « adverse » ne compte que les pions et Empereurs adverses traversés (Sœur sombre), « allie » que
  // les alliés (Sœur des feuilles) ; sans camp, tous.
  for (const a of auras(e, 'bonus_traverse')) {
    if (a.porteur !== attaquant || typeof a.b.valeur !== 'number') continue;
    const comptes = traverses.filter((q) => a.b.camp === 'adverse' ? q.proprietaire !== attaquant.proprietaire : a.b.camp === 'allie' ? q.proprietaire === attaquant.proprietaire : true);
    total += a.b.valeur * comptes.length;
  }
  for (const q of traverses) if (q.proprietaire === attaquant.proprietaire) total += bonusTirAllie(q);
  return total;
}

/**
 * Une attaque : dégâts égaux à l'ATK sur la cible ; Explosif touche aussi les 4 cases en croix autour de la cible
 * (alliés compris, pas l'attaquant) ; Riposte renvoie l'ATK du défenseur à l'attaquant. Les dégâts sont simultanés.
 * Les pions à 0 PV restent sur le plateau : effets.ts les retire et lance les déclencheurs.
 */
export function resoudreAttaque(e: Etat, attaquant: Pion, cible: CibleAttaque): Evenement[] {
  const evenements: Evenement[] = [{ type: 'attaque', pion: attaquant.uid, cible }];
  attaquant.attaques += 1;
  const principales: Instance[] = [];
  const ripostes: Instance[] = [];

  if ('batiment' in cible) {
    const b = e.batiments.find((x) => x.uid === cible.batiment)!;
    principales.push({ victime: b, montant: degatsAttaque(e, attaquant, b, bonusTraversee(e, attaquant, b)), source: attaquant.uid, raison: 'attaque' });
  } else {
    const defenseur = e.pions.find((x) => x.uid === cible.pion)!;
    principales.push({ victime: defenseur, montant: degatsAttaque(e, attaquant, defenseur, bonusTraversee(e, attaquant, defenseur)), source: attaquant.uid, raison: 'attaque' });
    if (aMotCle(attaquant, 'Explosif')) {
      const touches = new Set<Pion>();
      for (const c of casesAutour(e, defenseur)) {
        const voisin = pionEn(e, c.x, c.y);
        // Mal de l'invocation : les éclats d'un pion arrivé ce tour épargnent les Empereurs.
        if (voisin && voisin !== attaquant && voisin !== defenseur && !empereurEpargne(e, attaquant, voisin)) touches.add(voisin);
      }
      for (const v of touches) principales.push({ victime: v, montant: degatsAttaque(e, attaquant, v), source: attaquant.uid, raison: 'explosion' });
    }
    if (aMotCle(defenseur, 'Riposte') && defenseur.atk > 0) {
      ripostes.push({ victime: attaquant, montant: degatsAttaque(e, defenseur, attaquant), source: defenseur.uid, raison: 'riposte' });
    }
  }

  for (const i of principales) evenements.push(infliger(e, i));
  for (const r of ripostes) {
    const defenseur = e.pions.find((x) => x.uid === r.source)!;
    if (e.options.riposteSiMort || defenseur.pv > 0) evenements.push(infliger(e, r));
  }
  return evenements;
}
