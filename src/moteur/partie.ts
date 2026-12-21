// Moteur de règles : création d'une partie et application des actions.
// appliquer() est une fonction pure : elle ne modifie pas l'état reçu et renvoie un nouvel état et les événements.

import { bacASable } from './bac-a-sable.ts';
import { infliger, resoudreAttaque } from './combat.ts';
import { JETONS, MODELES, modele } from './cartes.ts';
import { empereurParDefaut } from './decks-depart.ts';
import { auras, capacitesDe, deplacementsMax, diviniteFaveur, immunise, limiteActifs, mainPleine, prendreEnMain, recalculer, soinsBloques, tailleMainMaxDe } from './derive.ts';
import {
  apresPioche, aUnCoutRessources, casesTraversees, consommerReductions, coutCapacite, coutCarte, coutDe, creerPion, declencher, decksAutorises, entrerCases,
  expirer, lancer, payer, peutPayer, pionDepuisJeton, pionDepuisModele, pionEmpereur, repondre, resoudre, retoursEnMain, signalerDeplacementEmpereur,
  bonusInfectionContre, poseLibre, remplacerEffetsCase, sansFauxEmpereur, soignerObjet, uid,
} from './effets.ts';
import type { Cout } from './effets.ts';
import {
  adversaire, aMotCle, arreteLeTir, casesDeploiement, casesDu, ciblesBatiments, ciblesPions, dansPlateau, dansZoneDeploiement,
  destinations, estDetruite, estImmobilise, LARGEUR, memeCase, pionEn, rangeeAbsolue, soignable, toutesLesCases,
} from './geometrie.ts';
import { entier, melanger } from './hasard.ts';
import { valeurEffet } from './lexique.ts';
import { avancerQuetes } from './quetes.ts';
import { regles } from './regles.ts';
import { DECKS, ErreurRegle } from './types.ts';
import type { Action, Batiment, Capacite, Carte, Case, Deck, DeckConstruit, Etat, Evenement, IdJoueur, Modele, OptionsRegles, Phase, Pion } from './types.ts';

export { coutCapacite, coutCarte, coutDe, decksAutorises, deplacementsMax, limiteActifs, peutPayer };
export type { Cout };

// ---------------------------------------------------------------- création

export function creerPartie(params: { graine: number; options?: Partial<OptionsRegles> }): Etat {
  const options = regles(params.options);
  const faveursVides = (): Record<Deck, number> => ({ khim_tay: 0, hera: 0, filitus: 0, renanda: 0 });
  const etat: Etat = {
    version: 2,
    options,
    graine: params.graine >>> 0,
    hasard: params.graine >>> 0,
    tour: 0,
    joueurActif: 0,
    premierJoueur: 0,
    phase: 'placement',
    pioche: null,
    piocheFaite: false,
    empereursPlaces: [false, false],
    productionEnAttente: [],
    pions: [],
    batiments: [],
    joueurs: [
      { main: [], cimetiere: [], dollars: options.dollarsDepart, faveurs: faveursVides() },
      { main: [], cimetiere: [], dollars: options.dollarsDepart, faveurs: faveursVides() },
    ],
    pionsDeplaces: [],
    casesDetruites: [],
    casesInfectees: [],
    pieges: [],
    modificateurs: [],
    file: [],
    limites: {},
    actifsDuTour: { pions: 0, batiments: 0 },
    decision: null,
    empereurRevele: [false, false],
    rails: [],
    marionnettes: null,
    resultat: null,
    prochainUid: 1,
    historique: [],
    construits: { piles: [[], []], divinites: ['khim_tay', 'khim_tay'], empereurs: [empereurParDefaut(), empereurParDefaut()], mulligan: [false, false] },
  };
  if (!options.decksConstruits) throw new ErreurRegle('Choisissez un deck pour chacun des deux joueurs.');
  creerDecksConstruits(etat, options.decksConstruits);
  etat.premierJoueur = options.premierJoueur ?? (entier(etat, 2) as IdJoueur);
  etat.joueurActif = etat.premierJoueur;
  return etat;
}

/**
 * Les deux decks sont vérifiés (cartes connues, pas de carte Récompense, exemplaires permis par rareté, nombre de
 * cartes ; un deck `libre`, gardé pour les anciennes parties et les simulations, échappe à ces deux limites), créés et mélangés dans l'ordre des joueurs. Le dos d'une carte
 * est celui de la divinité de son deck (vue.ts).
 */
function creerDecksConstruits(etat: Etat, decks: [DeckConstruit, DeckConstruit]): void {
  if (!Array.isArray(decks) || decks.length !== 2) throw new ErreurRegle('Il faut un deck pour chacun des deux joueurs.');
  const piles = decks.map((deck, j) => {
    const nom = `Le deck du joueur ${j + 1}`;
    const ids = deck?.cartes;
    if (!Array.isArray(ids) || ids.length === 0) throw new ErreurRegle(`${nom} est vide.`);
    if (ids.length > 500) throw new ErreurRegle(`${nom} a plus de 500 cartes.`);
    if (!DECKS.includes(deck.divinite)) throw new ErreurRegle(`${nom} n'a pas de divinité.`);
    const compte = new Map<string, number>();
    for (const id of ids) {
      const m = typeof id === 'string' ? MODELES.get(id) : undefined;
      if (!m) throw new ErreurRegle(`Carte inconnue dans ${nom.toLowerCase()} : ${id}.`);
      if (m.recompense) throw new ErreurRegle(`${m.nom} est une carte Récompense : elle ne va dans aucun deck.`);
      if (m.empereur) throw new ErreurRegle(`${m.nom} est un Empereur : il se choisit à part, hors des cartes du deck.`);
      const n = (compte.get(id) ?? 0) + 1;
      const max = etat.options.exemplairesParRarete[m.rarete] ?? 1;
      if (n > max && !deck.libre) throw new ErreurRegle(`${nom} a plus de ${max} exemplaire${max > 1 ? 's' : ''} de ${m.nom} (${m.rarete.toLowerCase()}).`);
      compte.set(id, n);
    }
    const { min, max } = etat.options.tailleDeck;
    if (!deck.libre && (ids.length < min || ids.length > max)) throw new ErreurRegle(`${nom} a ${ids.length} cartes : il en faut ${min === max ? min : `de ${min} à ${max}`}.`);
    const pile: Carte[] = ids.map((id) => ({ uid: uid(etat, 'c'), modele: id }));
    if (!deck.ordonne) melanger(etat, pile);
    return pile;
  }) as [Carte[], Carte[]];
  const empereurs = decks.map((deck, j) => {
    // Sans Empereur, ou avec l'Empereur témoin retiré le 13/12/2026 (deck ou partie d'avant) : celui de sa divinité.
    if (deck.empereur === undefined || deck.empereur === null || deck.empereur === EMPEREUR_RETIRE) return empereurParDefaut(deck.divinite);
    if (!MODELES.get(deck.empereur)?.empereur) throw new ErreurRegle(`L'Empereur du deck du joueur ${j + 1} est inconnu.`);
    return deck.empereur;
  }) as [string, string];
  etat.construits = { piles, divinites: [decks[0].divinite, decks[1].divinite], empereurs, mulligan: [false, false] };
}

/** L'Empereur témoin, offert à tous jusqu'au 13/12/2026 puis retiré du jeu (demande de Julian). */
const EMPEREUR_RETIRE = 'empereur-temoin';

// ---------------------------------------------------------------- application

export interface Resolution { etat: Etat; evenements: Evenement[] }

/** Joueur dont on attend l'action : celui qui doit répondre à un choix, sinon le joueur actif. */
export const joueurAttendu = (e: Etat): IdJoueur => e.decision?.joueur ?? (marionnettesActives(e) ? e.marionnettes!.lanceur : e.joueurActif);

/** Marionnettes de chair : ce tour, les déplacements du joueur actif reviennent à l'adversaire. */
const marionnettesDuTour = (e: Etat) => !!e.marionnettes && e.marionnettes.tour === e.tour && e.marionnettes.lanceur !== e.joueurActif;
/** Le lanceur des Marionnettes est en train de faire les déplacements du joueur actif. */
export const marionnettesActives = (e: Etat) => marionnettesDuTour(e) && enPhase(e, 'combat') && !e.marionnettes!.fini;

const PHASES_DU_TOUR: Phase[] = ['jeu', 'combat', 'actifs'];

/**
 * L'action de cette phase est-elle permise maintenant ? En tour libre, le jeu des cartes, le combat et les actifs
 * forment une seule phase : chacune de ces actions se fait à tout moment, dans l'ordre choisi.
 */
export function enPhase(e: { phase: Phase; options: Pick<OptionsRegles, 'tourLibre'> }, phase: Phase): boolean {
  if (e.phase === phase) return true;
  return e.options.tourLibre && PHASES_DU_TOUR.includes(phase) && PHASES_DU_TOUR.includes(e.phase);
}

/** Tour libre : la pioche du tour reste à faire (elle est obligatoire tant que le deck n'est pas vide). */
export function piocheARester(e: Etat): boolean {
  return e.options.tourLibre && enPhase(e, 'jeu') && !e.piocheFaite && peutFairePioche(e, e.joueurActif);
}

/** Interdit : un effet prive ce joueur de la pioche de son tour. */
export const sansPioche = (e: Pick<Etat, 'modificateurs'>, j: IdJoueur): boolean =>
  e.modificateurs.some((m) => m.effet.genre === 'sans_pioche' && 'joueur' in m.cible && m.cible.joueur === j);

/** Le joueur peut-il faire la pioche de son tour (un deck où piocher, aucun effet qui l'en prive) ? */
const peutFairePioche = (e: Etat, j: IdJoueur): boolean => !sansPioche(e, j) && e.construits.piles[j].length > 0;

/** Tour libre : la pioche doit être faite avant toute autre action du joueur actif (option piocheAvantTout). */
export function piocheAvantTout(e: Etat): boolean {
  return e.options.piocheAvantTout && piocheARester(e) && !marionnettesActives(e);
}

/**
 * Pioche automatique (option piocheAuto, demande de Julian du 14/12/2026) : la pioche du tour se fait d'elle-même dès
 * que le tour commence et que rien n'attend (choix, production à répartir, fin de tour suspendue). Avec Voyance, le
 * joueur n'a plus qu'à garder une des cartes regardées.
 */
function piocheAutomatiqueDue(e: Etat): boolean {
  return !e.resultat && !e.decision && !e.pioche && e.file.length === 0 && !e.finTourEnCours && e.phase === 'jeu'
    && piocheARester(e) && !marionnettesActives(e);
}

/** Actions permises tant que la pioche du tour n'est pas faite (option piocheAvantTout). */
const ACTIONS_AVANT_PIOCHE: Action['type'][] = ['piocher', 'garder_carte', 'choisir', 'abandonner', 'bac_a_sable'];

/** Actions permises au lanceur des Marionnettes de chair pendant qu'il déplace les pions adverses. */
const ACTIONS_MARIONNETTES: Action['type'][] = ['deplacer', 'passer', 'choisir', 'abandonner', 'bac_a_sable'];

export function appliquer(etat: Etat, action: Action): Resolution {
  if (etat.resultat) throw new ErreurRegle('La partie est terminée.');
  if (action.type === 'renoncer') return renoncer(etat, action.joueur, action);
  // Pioche automatique : une pioche demandée alors qu'elle est déjà faite (historique d'une partie d'avant, ou un
  // second clic) ne change rien.
  if (action.type === 'piocher' && etat.options.piocheAuto && (etat.piocheFaite || etat.pioche)) return { etat, evenements: [] };
  if (action.type !== 'abandonner') {
    if (etat.decision && action.type !== 'choisir') throw new ErreurRegle('Un choix est en attente : répondez-y d\'abord.');
    if (!etat.decision && action.type === 'choisir') throw new ErreurRegle('Aucun choix en attente.');
    // Le bac à sable est permis à chaque joueur, même hors de son tour.
    if (action.type !== 'bac_a_sable' && action.joueur !== joueurAttendu(etat)) throw new ErreurRegle(etat.decision ? 'Ce choix revient à l\'autre joueur.' : "Ce n'est pas votre tour.");
    if (etat.pioche && !['garder_carte', 'bac_a_sable'].includes(action.type)) throw new ErreurRegle('Gardez d\'abord une des cartes piochées.');
    if (piocheAvantTout(etat) && !ACTIONS_AVANT_PIOCHE.includes(action.type)) throw new ErreurRegle('Piochez d\'abord votre carte du tour.');
    if (marionnettesActives(etat) && !ACTIONS_MARIONNETTES.includes(action.type)) throw new ErreurRegle('Marionnettes de chair : terminez d\'abord les déplacements adverses.');
  }
  // L'état d'avant un actif, pour pouvoir y renoncer pendant le choix de sa cible.
  const avant = action.type === 'activer' ? structuredClone(etat) : null;
  const e = structuredClone(etat);
  const evenements = executer(e, action);
  if (action.type !== 'choisir' && action.type !== 'abandonner') resoudre(e, evenements);
  // Fin de tour suspendue par le choix d'une capacité « à la fin du tour » : elle reprend une fois ce choix fait.
  if (e.finTourEnCours && !e.decision && !e.resultat && e.file.length === 0) {
    evenements.push(...suiteFinTour(e));
    resoudre(e, evenements);
  }
  if (e.options.piocheAuto && piocheAutomatiqueDue(e)) {
    evenements.push(...piocher(e, e.joueurActif));
    resoudre(e, evenements);
  }
  if (e.resultat) delete e.finTourEnCours;
  recalculer(e);
  garderRenonciation(e, action, avant, evenements);
  e.historique.push(action);
  return { etat: e, evenements };
}

/**
 * Ce qui, apparu pendant un actif, interdit d'y renoncer : une carte vue, piochée, reprise, défaussée ou détruite,
 * un dé, un deck remis en ordre, un Empereur ou une quête révélés, un piège déclenché. Renoncer ne doit rien apprendre.
 */
const REVELATIONS = new Set<Evenement['type']>(['cartes_regardees', 'main_regardee', 'pioche_effet', 'carte_reprise', 'carte_detruite',
  'de', 'echange_cartes', 'deck_reordonne', 'empereur_revele', 'quete_revelee', 'defausse', 'piege_declenche', 'fin_partie']);

/**
 * Renonciation (demande de Julian du 19/12/2026) : un actif engagé reste annulable tant que son joueur doit encore
 * choisir (une cible, une case, une option) et que rien de caché ni de hasard n'est apparu depuis qu'il l'a lancé :
 * le hasard de la partie n'a pas bougé, aucune carte n'a été vue ni n'a changé de place, le choix ne montre pas de
 * cartes. Toute autre action efface la possibilité.
 */
function garderRenonciation(e: Etat, action: Action, avant: Etat | null, evenements: Evenement[]): void {
  const base = action.type === 'activer' && avant ? { joueur: action.joueur, source: action.source, avant: (({ renonciation: _r, ...x }) => x as Etat)(avant) }
    : action.type === 'choisir' ? e.renonciation : undefined;
  const d = e.decision;
  if (base && d && d.joueur === base.joueur && !e.resultat && !d.cartes?.length && !d.options.some((o) => 'carte' in o)
    && e.hasard === base.avant.hasard && !evenements.some((ev) => REVELATIONS.has(ev.type))) e.renonciation = base;
  else delete e.renonciation;
}

/** Revient à l'état d'avant l'actif engagé ; l'historique garde l'actif, ses choix et la renonciation (rejouables). */
function renoncer(etat: Etat, joueur: IdJoueur, action: Action): Resolution {
  const r = etat.renonciation;
  if (!r || !etat.decision || r.joueur !== joueur || etat.decision.joueur !== joueur) throw new ErreurRegle('Aucun actif à annuler.');
  const e = structuredClone(r.avant);
  e.historique = [...etat.historique, action];
  return { etat: e, evenements: [{ type: 'actif_annule', joueur, source: r.source }] };
}

/** Peut-on renoncer à l'actif en cours (pour l'interface) ? */
export function peutRenoncer(e: Etat, joueur: IdJoueur | null): boolean {
  return joueur !== null && !!e.renonciation && e.renonciation.joueur === joueur && e.decision?.joueur === joueur;
}

/** Rejoue une partie depuis sa graine, ses options et son historique. */
export function rejouer(graine: number, options: Partial<OptionsRegles>, actions: Action[]): Etat {
  let etat = creerPartie({ graine, options });
  for (const a of actions) etat = appliquer(etat, a).etat;
  return etat;
}

function exigerPhase(e: Etat, ...phases: Etat['phase'][]): void {
  if (!phases.some((ph) => enPhase(e, ph))) throw new ErreurRegle(`Action impossible pendant la phase « ${e.phase} ».`);
}

function executer(e: Etat, a: Action): Evenement[] {
  switch (a.type) {
    case 'placer_empereurs': return placerEmpereurs(e, a.joueur, a.vrai, a.faux);
    case 'piocher': return piocher(e, a.joueur);
    case 'garder_carte': return garderCarte(e, a.joueur, a.index);
    case 'choisir_production': return choisirProduction(e, a.batiment, a.deck);
    case 'jouer_carte': return jouerCarte(e, a.joueur, a.carte, a);
    case 'ameliorer': return ameliorer(e, a.joueur, a.batiment);
    case 'deplacer': return deplacer(e, a.joueur, a.pion, a.vers);
    case 'attaquer': return attaquer(e, a.joueur, a.pion, a.cible);
    case 'activer': return activer(e, a.joueur, a.source, a.capacite ?? 0);
    case 'choisir': { const ev: Evenement[] = []; repondre(e, a.joueur, a.option, ev); return ev; }
    case 'passer': return passer(e);
    case 'renoncer': throw new ErreurRegle('Aucun actif à annuler.');
    case 'bac_a_sable': return bacASable(e, a.joueur, a.ordre);
    case 'defausser': return defausser(e, a.joueur, a.cartes);
    case 'mulligan': return mulligan(e, a.joueur, a.cartes);
    case 'abandonner': {
      e.resultat = { vainqueur: adversaire(a.joueur), raison: a.motif === 'temps' ? 'Abandon : trop de tours finis par le chrono.' : 'Abandon.' };
      e.phase = 'terminee';
      e.file = [];
      e.decision = null;
      return [{ type: 'fin_partie', resultat: e.resultat }];
    }
  }
}

// ---------------------------------------------------------------- mise en place

function placerEmpereurs(e: Etat, j: IdJoueur, vrai: Case, faux: Case | undefined): Evenement[] {
  exigerPhase(e, 'placement');
  // Eraserias : un seul Empereur, le vrai ; la case du Faux-Empereur, si elle est donnée, est ignorée.
  const seul = sansFauxEmpereur(e, j);
  if (!seul && !faux) throw new ErreurRegle('Placez vos deux Empereurs.');
  if (!seul && memeCase(vrai, faux!)) throw new ErreurRegle('Les deux Empereurs doivent être sur deux cases différentes.');
  for (const c of seul ? [vrai] : [vrai, faux!]) {
    if (!dansPlateau(e, c.x, c.y) || !dansZoneDeploiement(e, j, c.y)) throw new ErreurRegle('Les Empereurs se placent dans votre zone de déploiement.');
    if (pionEn(e, c.x, c.y)) throw new ErreurRegle('Case occupée.');
  }
  // Les deux Empereurs sont créés dans l'ordre de leurs cases, pas « le vrai d'abord » : leurs identifiants, que
  // l'adversaire reçoit, ne doivent rien dire de celui qui est le vrai.
  const places: { c: Case; genre: 'vrai' | 'faux' }[] = seul ? [{ c: vrai, genre: 'vrai' }] : [{ c: vrai, genre: 'vrai' }, { c: faux!, genre: 'faux' }];
  places.sort((a, b) => a.c.y - b.c.y || a.c.x - b.c.x);
  for (const p of places) pionEmpereur(e, j, p.c, p.genre);
  // La mise en place n'est pas une arrivée en jeu : leur case ne leur fait rien (Hastur n'infecte pas sa case de départ).
  delete e.arrivees;
  e.empereursPlaces[j] = true;
  const evenements: Evenement[] = [{ type: 'empereurs_places', joueur: j }];
  if (!e.empereursPlaces[adversaire(j)]) e.joueurActif = adversaire(j);
  else {
    e.phase = 'pioche_depart';
    e.joueurActif = e.premierJoueur;
    evenements.push({ type: 'phase', phase: 'pioche_depart' });
    evenements.push(...distribuerMains(e));
  }
  return evenements;
}

// ---------------------------------------------------------------- pioche

export function aVoyance(e: Etat, j: IdJoueur): boolean {
  return sourcesVoyance(e, j) > 0;
}

/**
 * Nombre de sources de Voyance de ce joueur (chacune ajoute une carte au choix) : ses pions et ses bâtiments qui ont
 * Voyance, ses Empereurs comptant pour une seule source (Naäs donne Voyance à ses deux Empereurs : c'est une source,
 * pas deux ; audit du 13/12/2026, à confirmer par Julian).
 */
export function sourcesVoyance(e: Pick<Etat, 'pions' | 'batiments'>, j: IdJoueur): number {
  const pions = e.pions.filter((p) => p.proprietaire === j && aMotCle(p, 'Voyance'));
  return pions.filter((p) => !p.empereur).length + (pions.some((p) => p.empereur) ? 1 : 0)
    + e.batiments.filter((b) => b.proprietaire === j && modele(b.modele).motsCles.includes('Voyance')).length;
}

/**
 * Cartes regardées à la pioche du tour (règle de Julian du 12/12/2026) : 1 carte, ou, avec Voyance, un choix parmi 3
 * cartes, plus 1 par autre source de Voyance (deux sources de Voyance : 4 cartes).
 */
export function cartesAPiocher(e: Pick<Etat, 'pions' | 'batiments' | 'options'>, j: IdJoueur): number {
  const n = sourcesVoyance(e, j);
  // Voyance à 2 cartes (note de Julian du 16/12/2026) : une source fait choisir parmi 2 cartes, chaque autre source 1 de
  // plus ; avant, parmi 3.
  return e.options.cartesRegardees + (n > 0 ? n + (e.options.voyanceDeuxCartes ? 0 : 1) : 0);
}

// ---------------------------------------------------------------- main de départ

/** Chaque joueur pioche sa main de départ ; le mulligan suit, premier joueur d'abord (option mulligan). */
function distribuerMains(e: Etat): Evenement[] {
  const c = e.construits;
  const evenements: Evenement[] = [];
  for (const j of [e.premierJoueur, adversaire(e.premierJoueur)]) {
    const cartes = c.piles[j].splice(0, e.options.cartesDepart);
    e.joueurs[j].main.push(...cartes);
    evenements.push({ type: 'main_depart', joueur: j, cartes });
  }
  if (!e.options.mulligan) return [...evenements, ...finirMainDepart(e)];
  c.mulligan = [true, true];
  return evenements;
}

/** Mulligan : les cartes choisies retournent dans le deck, qui est mélangé, puis le joueur en pioche autant. */
function mulligan(e: Etat, j: IdJoueur, uids: string[]): Evenement[] {
  const c = e.construits;
  if (e.phase !== 'pioche_depart' || !c.mulligan[j]) throw new ErreurRegle('Le mulligan n\'a lieu qu\'à la main de départ.');
  if (!Array.isArray(uids) || new Set(uids).size !== uids.length) throw new ErreurRegle('Cartes en double.');
  const main = e.joueurs[j].main;
  const rendues = uids.map((u) => {
    const carte = main.find((k) => k.uid === u);
    if (!carte) throw new ErreurRegle('Cette carte n\'est pas dans votre main.');
    return carte;
  });
  e.joueurs[j].main = main.filter((k) => !rendues.includes(k));
  c.piles[j].push(...rendues);
  if (rendues.length) melanger(e, c.piles[j]);
  const recues = c.piles[j].splice(0, rendues.length);
  e.joueurs[j].main.push(...recues);
  c.mulligan[j] = false;
  const evenements: Evenement[] = [{ type: 'mulligan', joueur: j, rendues, recues }];
  if (c.mulligan[adversaire(j)]) { e.joueurActif = adversaire(j); return evenements; }
  return [...evenements, ...finirMainDepart(e)];
}

/** Fin de la main de départ : le premier tour commence. */
const finirMainDepart = (e: Etat): Evenement[] => debutTour(e, e.premierJoueur);

/**
 * Pioche du tour, dans son deck : la carte du dessus va dans la main. Avec Voyance, le joueur regarde plusieurs cartes
 * (cartesAPiocher), en garde une (garder_carte) ; les autres passent sous son deck (option voyanceSousLeDeck,
 * 20/12/2026), comme avant le 16/12/2026, ou vont au cimetière (option voyanceCimetiere seule, du 16 au 20/12/2026).
 */
function piocher(e: Etat, j: IdJoueur): Evenement[] {
  if (e.phase === 'pioche_depart') throw new ErreurRegle('Main de départ : gardez votre main ou faites votre mulligan.');
  if (e.phase !== 'pioche' && !(e.options.tourLibre && enPhase(e, 'jeu'))) throw new ErreurRegle(`Action impossible pendant la phase « ${e.phase} ».`);
  if (e.pioche) throw new ErreurRegle('Une pioche est déjà en cours : gardez une carte.');
  if (e.piocheFaite) throw new ErreurRegle('Vous avez déjà pioché ce tour.');
  const pile = e.construits.piles[j];
  const deck = e.construits.divinites[j];
  if (pile.length === 0) throw new ErreurRegle('Votre deck est vide.');
  if (sansPioche(e, j)) throw new ErreurRegle('Un effet vous empêche de piocher ce tour.');
  // Main pleine (option mainPleineDetruite) : pas de Voyance, la carte du dessus est détruite avant d'arriver en main.
  const cartes = pile.splice(0, mainPleine(e, j) ? 1 : cartesAPiocher(e, j));
  if (cartes.length === 1) {
    const evenements: Evenement[] = [];
    if (prendreEnMain(e, j, cartes[0], evenements)) {
      evenements.push({ type: 'carte_gardee', joueur: j, deck, carte: cartes[0] });
      apresPioche(e, j, evenements);
    }
    return [...evenements, ...finirPioche(e)];
  }
  e.pioche = { joueur: j, deck, cartes };
  return [{ type: 'cartes_regardees', joueur: j, deck, nombre: cartes.length }];
}

function garderCarte(e: Etat, j: IdJoueur, index: number): Evenement[] {
  const p = e.pioche;
  if (!p || p.joueur !== j) throw new ErreurRegle('Aucune pioche en cours.');
  if (!Number.isInteger(index) || index < 0 || index >= p.cartes.length) throw new ErreurRegle('Carte introuvable.');
  const [carte] = p.cartes.splice(index, 1);
  e.pioche = null;
  const evenements: Evenement[] = [];
  if (e.options.voyanceCimetiere && !e.options.voyanceSousLeDeck) {
    e.joueurs[j].cimetiere.push(...p.cartes);
    if (p.cartes.length) evenements.push({ type: 'defausse', joueur: j, cartes: p.cartes, depuis: 'deck' });
  } else e.construits.piles[j].push(...p.cartes); // les autres passent sous le deck
  if (prendreEnMain(e, j, carte, evenements)) {
    evenements.push({ type: 'carte_gardee', joueur: j, deck: p.deck, carte });
    apresPioche(e, j, evenements);
  }
  return [...evenements, ...finirPioche(e)];
}

function finirPioche(e: Etat): Evenement[] {
  if (e.phase === 'pioche') return phaseProduction(e);
  e.piocheFaite = true;
  return [];
}

// ---------------------------------------------------------------- tour

function debutTour(e: Etat, j: IdJoueur): Evenement[] {
  e.tour += 1;
  e.joueurActif = j;
  expirer(e, 'debut', e.tour);
  // Les pions abrités dans une Tour de siège retrouvent aussi leur déplacement.
  for (const p of [...e.pions, ...e.pions.flatMap((t) => (t.passager ? [t.passager] : []))]) {
    p.aBouge = false; p.attaques = 0; p.actifUtilise = false; p.actifsUtilises = 0; p.deplaceApresAttaque = false; p.attaquesBonus = 0; p.deplacementsBonus = 0;
    if (p.proprietaire === j) p.caseDebutTour = { x: p.x, y: p.y };
  }
  if (e.marionnettes && e.marionnettes.tour < e.tour) e.marionnettes = null;
  for (const b of e.batiments) { b.actifUtilise = false; b.actifsUtilises = 0; }
  e.pionsDeplaces = [];
  e.limites = {};
  e.actifsDuTour = { pions: 0, batiments: 0 };
  e.joueurs[j].dollars += e.options.gainParTour;
  const evenements: Evenement[] = [
    { type: 'debut_tour', joueur: j, tour: e.tour },
    { type: 'gain', joueur: j, ressource: 'dollars', valeur: e.options.gainParTour },
  ];
  evenements.push(...debutTourDeck(e, j));
  e.piocheFaite = false;
  recalculer(e);
  // Tour libre : la production a lieu tout de suite ; la pioche se fera quand le joueur le voudra.
  if (e.options.tourLibre) return [...evenements, ...phaseProduction(e)];
  e.phase = 'pioche';
  if (!peutFairePioche(e, j)) return [...evenements, ...phaseProduction(e)];
  return [...evenements, { type: 'phase', phase: 'pioche' }];
}

/**
 * Au début du tour : faveurs de la divinité de l'Empereur (diviniteFaveur), puis fatigue si le deck est vide (dégâts ordinaires à chacun de
 * ses Empereurs : Bouclier et Blindé s'appliquent, comme pour « perd 1 PV »).
 */
function debutTourDeck(e: Etat, j: IdJoueur): Evenement[] {
  const c = e.construits;
  const evenements: Evenement[] = [];
  const n = e.options.faveurDiviniteParTour;
  const d = diviniteFaveur(c, j);
  if (n > 0 && d) {
    e.joueurs[j].faveurs[d] += n;
    evenements.push({ type: 'gain', joueur: j, ressource: d, valeur: n });
  }
  // Aura sans_fatigue (Khim Tay - la Vie et la Mort, 16/12/2026) : son joueur ne subit pas la fatigue.
  const sansFatigue = auras(e, 'sans_fatigue').some((a) => a.porteur.proprietaire === j);
  if (c.piles[j].length === 0 && e.options.fatigue > 0 && !sansFatigue) {
    // Fatigue croissante (16/12/2026) : tous ses pions et ses Empereurs, 1 dégât puis 2, 4, 8… à chaque tour de fatigue.
    const croissante = !!e.options.fatigueCroissante;
    const n = e.joueurs[j].fatigues ?? 0;
    const montant = croissante ? e.options.fatigue * 2 ** Math.min(n, 30) : e.options.fatigue;
    if (croissante) e.joueurs[j].fatigues = n + 1;
    for (const p of e.pions.filter((x) => x.proprietaire === j && (croissante || x.empereur))) {
      evenements.push(infliger(e, { victime: p, montant, source: 'fatigue', raison: 'fatigue' }));
    }
  }
  evenements.push(...casesAuDebutDuTour(e, j));
  return evenements;
}

/**
 * Cases au début du tour du joueur j (15/12/2026) : le ciel cendré à durée se dissipe (« jusqu'à votre prochain
 * tour ») ; un pion de j non Corrompu sur une case infectée en perd des PV, un pion de j sur une case fleurie se soigne
 * (option casesAuDebutDuTour : demande de Julian, onglet « Mots-clés et effets » de l'atelier).
 */
function casesAuDebutDuTour(e: Etat, j: IdJoueur): Evenement[] {
  const evenements: Evenement[] = [];
  const finies = (e.casesCendrees ?? []).filter((z) => z.jusqua !== undefined && z.jusqua <= e.tour);
  if (finies.length) {
    e.casesCendrees = e.casesCendrees!.filter((z) => !finies.includes(z));
    for (const q of [0, 1] as IdJoueur[]) {
      const cases = finies.filter((z) => z.joueur === q).map((z) => ({ x: z.x, y: z.y }));
      if (cases.length) evenements.push({ type: 'cendre', joueur: q, cases, dissipe: true });
    }
  }
  if (!e.options.casesAuDebutDuTour) return evenements;
  // Infection en fin de tour (19/12/2026) : les dégâts tombent à la fin du tour du joueur (finTourOuDefausse).
  if (!e.options.infectionFinDeTour) evenements.push(...degatsCasesInfectees(e, j));
  for (const p of e.pions.filter((x) => x.proprietaire === j)) {
    if (p.pv > 0 && surCases(p, e.casesFleuries ?? [])) soignerObjet(e, p, valeurEffet('case-fleurie', 'soin', 1), evenements);
  }
  return evenements;
}

const surCases = (p: Pion, liste: Case[]) => casesDu(p).some((c) => liste.some((z) => memeCase(z, c)));

/**
 * Un pion de j non Corrompu resté sur une case infectée en perd des PV : au début du tour de j dans les parties d'avant
 * le 19/12/2026, à la fin de son tour depuis (option infectionFinDeTour).
 */
function degatsCasesInfectees(e: Etat, j: IdJoueur): Evenement[] {
  const evenements: Evenement[] = [];
  for (const p of e.pions.filter((x) => x.proprietaire === j)) {
    if (p.pv <= 0) continue;
    if (!surCases(p, e.casesInfectees)) delete p.toursInfecte;
    // Entré sur la case ce tour-ci (20/12/2026) : il a déjà perdu le PV de l'entrée, la case ne le blesse pas de nouveau.
    else if (e.options.infectionEpargneTourEntree && p.entreInfecteeTour === e.tour) continue;
    else if (!p.types.includes('Corrompu') && !immunise(e, p, 'infection')) {
      // Infection croissante (16/12/2026) : 2 PV au premier tour passé sur la case, puis 3, 4, 5…
      const n = (p.toursInfecte ?? 0) + 1;
      if (e.options.infectionCroissante) p.toursInfecte = n;
      const base = valeurEffet('case-infectee', 'degats', 1);
      evenements.push(infliger(e, { victime: p, montant: (e.options.infectionCroissante ? base + n : base) + bonusInfectionContre(e, p), source: 'infection', raison: 'infection' }));
    }
  }
  return evenements;
}

/** Phase 2 : production des bâtiments et capacités « au début de votre tour ». */
function phaseProduction(e: Etat): Evenement[] {
  const j = e.joueurActif;
  const evenements: Evenement[] = [];
  // Les bâtiments devenus pions (Éveil des pierres) produisent aussi, selon leur niveau.
  const producteurs = [...e.batiments, ...e.pions.filter((p) => p.niveau)].map((o) => ({ uid: o.uid, modele: o.modele, proprietaire: o.proprietaire, niveau: o.niveau! }));
  for (const b of producteurs.filter((x) => x.proprietaire === j)) {
    const prod = modele(b.modele).production;
    if (!prod) continue;
    if (prod.ressource === 'dollars') {
      e.joueurs[j].dollars += b.niveau;
      evenements.push({ type: 'gain', joueur: j, ressource: 'dollars', valeur: b.niveau, source: b.uid });
    } else if (prod.decks.length === 1 || prod.chacun) {
      for (const d of prod.decks) {
        e.joueurs[j].faveurs[d] += b.niveau;
        evenements.push({ type: 'gain', joueur: j, ressource: d, valeur: b.niveau, source: b.uid });
      }
    } else {
      e.productionEnAttente.push({ batiment: b.uid, valeur: b.niveau, decks: prod.decks });
    }
  }
  // Capacités « au début de votre tour » (hors production, déjà comptée) et capacités données par un effet (Fièvre).
  for (const o of [...e.pions, ...e.batiments]) {
    if (o.proprietaire !== j) continue;
    declencher(e, o, 'debut_tour', evenements);
  }
  for (const m of e.modificateurs) {
    if (m.effet.genre === 'capacite' && m.effet.restants !== null && m.effet.capacite.declencheur === 'debut_tour') {
      const cible = 'pion' in m.cible ? e.pions.find((p) => p.uid === (m.cible as { pion: string }).pion) : undefined;
      if (cible?.proprietaire === j) m.effet.restants -= 1;
    }
  }
  e.modificateurs = e.modificateurs.filter((m) => !(m.effet.genre === 'capacite' && m.effet.restants !== null && m.effet.restants <= 0));
  e.phase = e.productionEnAttente.length > 0 ? 'production' : 'jeu';
  evenements.push({ type: 'phase', phase: e.phase });
  return evenements;
}

function choisirProduction(e: Etat, batiment: string, deck: Deck): Evenement[] {
  exigerPhase(e, 'production');
  const i = e.productionEnAttente.findIndex((p) => p.batiment === batiment);
  if (i < 0) throw new ErreurRegle('Aucune production en attente pour ce bâtiment.');
  const prod = e.productionEnAttente[i];
  if (!prod.decks.includes(deck)) throw new ErreurRegle('Ce bâtiment ne produit pas ces faveurs.');
  e.productionEnAttente.splice(i, 1);
  e.joueurs[e.joueurActif].faveurs[deck] += prod.valeur;
  const evenements: Evenement[] = [{ type: 'gain', joueur: e.joueurActif, ressource: deck, valeur: prod.valeur, source: batiment }];
  if (e.productionEnAttente.length === 0) {
    e.phase = 'jeu';
    evenements.push({ type: 'phase', phase: 'jeu' });
  }
  return evenements;
}

function passer(e: Etat): Evenement[] {
  if (e.options.tourLibre && enPhase(e, 'jeu')) {
    if (marionnettesActives(e)) { e.marionnettes!.fini = true; return []; }
    if (piocheARester(e)) throw new ErreurRegle('Piochez d\'abord votre carte du tour.');
    return finTourOuDefausse(e);
  }
  switch (e.phase) {
    case 'jeu': e.phase = 'combat'; return [{ type: 'phase', phase: 'combat' }];
    case 'combat':
      if (marionnettesActives(e)) { e.marionnettes!.fini = true; return []; }
      e.phase = 'actifs';
      return [{ type: 'phase', phase: 'actifs' }];
    case 'actifs': return finTourOuDefausse(e);
    default: throw new ErreurRegle(`Impossible de passer pendant la phase « ${e.phase} ».`);
  }
}

/**
 * Le joueur actif déclare la fin de son tour. Les capacités « à la fin du tour » (déclencheur fin_tour) de ses pions
 * et de ses bâtiments sont résolues d'abord, pendant que c'est encore son tour ; si l'une d'elles demande un choix,
 * la fin du tour attend la réponse (voir appliquer). Viennent ensuite la défausse au-delà de la limite, puis le
 * tour suivant.
 */
function finTourOuDefausse(e: Etat): Evenement[] {
  const j = e.joueurActif;
  const evenements: Evenement[] = [];
  // Infection en fin de tour (demande de Julian du 19/12/2026) : avant les capacités « à la fin de votre tour ».
  const infection = e.options.casesAuDebutDuTour && e.options.infectionFinDeTour ? degatsCasesInfectees(e, j) : [];
  evenements.push(...infection);
  for (const o of [...e.pions, ...e.batiments]) if (o.proprietaire === j) declencher(e, o, 'fin_tour', evenements);
  if (e.file.length > 0 || infection.some((x) => x.type === 'degats' && x.montant > 0)) {
    e.finTourEnCours = true;
    resoudre(e, evenements);
    if (e.decision || e.resultat) return evenements;
  }
  return [...evenements, ...suiteFinTour(e)];
}

/** Après les capacités « à la fin du tour » : défausse si la main dépasse la limite, sinon tour suivant. */
function suiteFinTour(e: Etat): Evenement[] {
  delete e.finTourEnCours;
  // Les sorts qui reviennent en main à la fin du tour (Poison) reviennent avant la défausse au-delà de la limite.
  const evenements: Evenement[] = [];
  retoursEnMain(e, evenements);
  // Main pleine à la Hearthstone (option mainPleineDetruite) : plus de défausse, les cartes en trop ont été détruites en arrivant.
  if (!e.options.mainPleineDetruite && e.joueurs[e.joueurActif].main.length > tailleMainMaxDe(e, e.joueurActif)) {
    e.phase = 'defausse';
    return [...evenements, { type: 'phase', phase: 'defausse' }];
  }
  return [...evenements, ...finTour(e)];
}

function defausser(e: Etat, j: IdJoueur, uids: string[]): Evenement[] {
  exigerPhase(e, 'defausse');
  const main = e.joueurs[j].main;
  const aDefausser = main.length - tailleMainMaxDe(e, j);
  if (new Set(uids).size !== uids.length || uids.length !== aDefausser) throw new ErreurRegle(`Défaussez exactement ${aDefausser} carte(s).`);
  const cartes = uids.map((u) => {
    const c = main.find((x) => x.uid === u);
    if (!c) throw new ErreurRegle('Carte absente de votre main.');
    return c;
  });
  e.joueurs[j].main = main.filter((c) => !uids.includes(c.uid));
  e.joueurs[j].cimetiere.push(...cartes);
  return [{ type: 'defausse', joueur: j, cartes }, ...finTour(e)];
}

function finTour(e: Etat): Evenement[] {
  const j = e.joueurActif;
  expirer(e, 'fin', e.tour);
  return [{ type: 'fin_tour', joueur: j }, ...debutTour(e, adversaire(j))];
}

// ---------------------------------------------------------------- jouer des cartes

/** Raison pour laquelle une carte ne peut pas être posée (statistiques variables pas encore gérées), ou null. */
export function raisonCarteInjouable(m: Modele): string | null {
  if (m.empereur) return 'Un Empereur ne se joue pas depuis la main : il se choisit avec le deck.';
  // Un pion « X / X » est jouable si une de ses capacités fixe ses statistiques (à l'arrivée ou en continu).
  const fixe = m.capacites.some((c) => c.effets.some((b) => b.brique === 'fixer_stats'));
  if (m.categorie === 'Pion' && (typeof m.atk !== 'number' || typeof m.pv !== 'number') && !fixe) {
    return 'Statistiques variables (X) : pas encore jouable.';
  }
  return null;
}

/** Colonnes libres de la rangée de bâtiments d'un joueur. */
export function colonnesLibres(e: Etat, j: IdJoueur): number[] {
  return [0, 1, 2, 3, 4, 5, 6, 7].filter((c) => !e.batiments.some((b) => b.proprietaire === j && b.colonne === c));
}

/** Cases où ce pion peut être posé : zone de déploiement, plus les cases que ses capacités ou les auras ajoutent. */
export function casesDePose(e: Etat, j: IdJoueur, m: Modele): Case[] {
  const resultat = casesDeploiement(e, j, m.largeur);
  // Colonisation (19/12/2026) : ce tour, toute case libre du plateau.
  if (poseLibre(e, j)) {
    for (const c of toutesLesCases(e)) {
      if (!resultat.some((r) => memeCase(r, c)) && casesDu({ ...c, largeur: m.largeur }).every((z) => dansPlateau(e, z.x, z.y) && !pionEn(e, z.x, z.y) && !estDetruite(e, z.x, z.y))) resultat.push(c);
    }
    return resultat;
  }
  const supplementaires: string[] = [];
  // Pions bâtiments : les N premières rangées de son camp (option rangeesPionsBatiments).
  const rangees = m.types.includes('Pion bâtiment') ? e.options.rangeesPionsBatiments : null;
  if (rangees) supplementaires.push('premieres_rangees');
  for (const cap of m.capacites) {
    if (cap.declencheur !== 'en_main') continue;
    for (const b of cap.effets) if (b.brique === 'zone_deploiement') supplementaires.push(b.cases === 'adjacent_type' ? `adjacent_type|${b.type}` : String(b.cases));
  }
  for (const o of [...e.pions, ...e.batiments]) {
    if (o.proprietaire !== j) continue;
    for (const cap of capacitesDe(e, o)) {
      if (cap.declencheur !== 'aura') continue;
      for (const b of cap.effets) {
        if (b.brique !== 'zone_deploiement' || b.pour === 'soi') continue;
        // Hodara (ex-Hodora, 16/12/2026) : « votre 6e rangée pour vos pions bâtiments ».
        if (b.pions === 'pions_batiments' && !m.types.includes('Pion bâtiment')) continue;
        // SangRoyal (20/12/2026) : « dans la colonne de ce bâtiment » seulement.
        supplementaires.push(`${b.cases}:${o.uid}${b.colonne ? ':colonne' : ''}`);
      }
    }
  }
  const libre = (x: number, y: number) => casesDu({ x, y, largeur: m.largeur }).every((c) => dansPlateau(e, c.x, c.y) && !pionEn(e, c.x, c.y) && !estDetruite(e, c.x, c.y));
  const ajouter = (c: Case) => { if (libre(c.x, c.y) && !resultat.some((r) => memeCase(r, c))) resultat.push(c); };
  for (const s of supplementaires) {
    const [nom, source, colonne] = s.split(':');
    if (nom === 'cases_infectees') e.casesInfectees.forEach(ajouter);
    const rangee = /^rangee_(\d+)$/.exec(nom);
    const col = colonne ? e.batiments.find((z) => z.uid === source)?.colonne : undefined;
    if (rangee && colonne) { if (col !== undefined) ajouter({ x: col, y: rangeeAbsolue(e, j, Number(rangee[1])) }); }
    else if (rangee) for (let x = 0; x < LARGEUR; x++) ajouter({ x, y: rangeeAbsolue(e, j, Number(rangee[1])) });
    if (nom === 'premieres_rangees') for (let r = 1; r <= rangees!; r++) for (let x = 0; x < LARGEUR; x++) ajouter({ x, y: rangeeAbsolue(e, j, r) });
    // Les 4 cases en croix autour de vos pions et de vos Empereurs (Assassin Hesh'Lir), ou de ceux d'un type (Araignée du
    // Val'Helm : « adjacent à un pion de type Araignée » ; un Empereur de ce type compte, Dirakäs).
    if (nom === 'adjacent_allies' || nom.startsWith('adjacent_type|')) {
      const type = nom.startsWith('adjacent_type|') ? nom.slice('adjacent_type|'.length) : null;
      for (const p of e.pions) {
        if (p.proprietaire !== j || (type && !p.types.includes(type))) continue;
        for (const c of casesDu(p)) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) ajouter({ x: c.x + dx, y: c.y + dy });
      }
    }
    if (nom === 'adjacent_soi' && source) {
      const p = e.pions.find((q) => q.uid === source);
      if (p) for (const c of casesDu(p)) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) ajouter({ x: c.x + dx, y: c.y + dy });
    }
  }
  return resultat;
}

function jouerCarte(e: Etat, j: IdJoueur, id: string, a: { case?: Case; colonne?: number; x?: number }): Evenement[] {
  exigerPhase(e, 'jeu');
  const main = e.joueurs[j].main;
  const carte = main.find((c) => c.uid === id);
  if (!carte) throw new ErreurRegle('Carte absente de votre main.');
  const m = modele(carte.modele);
  const injouable = raisonCarteInjouable(m);
  if (injouable) throw new ErreurRegle(injouable);
  if (m.categorie === 'Sort' && e.modificateurs.some((mod) => 'joueur' in mod.cible && mod.cible.joueur === j
    && mod.effet.genre === 'interdire' && mod.effet.actions.includes('jouer_sort'))) {
    throw new ErreurRegle('Un effet vous empêche de jouer des sorts ce tour.');
  }
  const cout = coutCarte(e, j, carte, a.x);
  const evenements: Evenement[] = [];

  if (m.categorie === 'Pion') {
    const c = a.case;
    if (!c || !casesDePose(e, j, m).some((d) => memeCase(d, c))) {
      throw new ErreurRegle(m.types.includes('Pion bâtiment') && e.options.rangeesPionsBatiments
        ? `Posez ce pion bâtiment sur des cases libres de vos ${e.options.rangeesPionsBatiments} premières rangées.`
        : 'Posez ce pion sur une case libre de votre zone de déploiement.');
    }
    payer(e, j, cout);
    e.joueurs[j].main = main.filter((x) => x.uid !== id);
    const pion = creerPion(e, pionDepuisModele(m, j, c, carte));
    evenements.push({ type: 'carte_jouee', joueur: j, carte, categorie: 'Pion', pion: pion.uid });
    recalculer(e);
    declencher(e, pion, 'arrivee', evenements, a.x !== undefined ? { contexte: { x: a.x } } : {});
  } else if (m.categorie === 'Bâtiment') {
    const col = a.colonne;
    if (col === undefined || !colonnesLibres(e, j).includes(col)) throw new ErreurRegle('Choisissez un emplacement libre de votre rangée de bâtiments.');
    payer(e, j, cout);
    e.joueurs[j].main = main.filter((x) => x.uid !== id);
    const pv = Number(m.pv);
    const b = { uid: uid(e, 'b'), modele: m.id, proprietaire: j, colonne: col, niveau: 1 as const, pv, pvMax: pv, pvMaxBase: pv, bonusPv: 0, blessePar: null, carte, actifUtilise: false, arriveTour: e.tour };
    e.batiments.push(b);
    evenements.push({ type: 'carte_jouee', joueur: j, carte, categorie: 'Bâtiment', batiment: b.uid });
  } else {
    payer(e, j, cout);
    e.joueurs[j].main = main.filter((x) => x.uid !== id);
    e.joueurs[j].cimetiere.push(carte);
    evenements.push({ type: 'carte_jouee', joueur: j, carte, categorie: 'Sort' });
    for (const cap of m.capacites) {
      if (cap.declencheur !== 'jeu') continue;
      lancer(e, { joueur: j, modele: m.id, source: null, capacite: cap, declencheur: 'jeu', engage: false, contexte: { ...(a.x !== undefined ? { x: a.x } : {}), carteJouee: carte.uid } }, evenements);
    }
  }
  consommerReductions(e, j, carte);
  jouerDeuxFois(e, j, m, carte.uid, a.x, evenements);
  // Quêtes : seule une carte jouée depuis la main les fait avancer (pas une invocation, ni une pose du bac à sable).
  avancerQuetes(e, j, m.id, evenements);
  return evenements;
}

/**
 * Rouage sacré : le prochain sort joué ce tour l'est deux fois (réponse de Julian : sorts seulement) ; il relance
 * tout son effet, avec de nouveaux choix. Les pions et les bâtiments joués entre-temps ne consomment pas le Rouage.
 */
function jouerDeuxFois(e: Etat, j: IdJoueur, m: Modele, carte: string, x: number | undefined, evenements: Evenement[]): void {
  if (m.categorie !== 'Sort') return;
  const rouage = e.modificateurs.find((mod) => mod.effet.genre === 'rouage' && 'joueur' in mod.cible && mod.cible.joueur === j);
  if (!rouage) return;
  e.modificateurs = e.modificateurs.filter((mod) => mod !== rouage);
  for (const cap of m.capacites) {
    if (cap.declencheur !== 'jeu') continue;
    lancer(e, { joueur: j, modele: m.id, source: null, capacite: cap, declencheur: 'jeu', contexte: { ...(x !== undefined ? { x } : {}), carteJouee: carte } }, evenements);
  }
}

function ameliorer(e: Etat, j: IdJoueur, id: string): Evenement[] {
  exigerPhase(e, 'jeu');
  const b = e.batiments.find((x) => x.uid === id && x.proprietaire === j);
  if (!b) throw new ErreurRegle('Bâtiment introuvable.');
  if (b.niveau >= 3) throw new ErreurRegle('Ce bâtiment est déjà au niveau 3.');
  const niveau = (b.niveau + 1) as 2 | 3;
  payer(e, j, { dollars: e.options.coutAmelioration[niveau], faveurs: {} });
  b.niveau = niveau;
  return [{ type: 'amelioration', joueur: j, batiment: b.uid, niveau }];
}

// ---------------------------------------------------------------- déplacements et attaques

function pionDu(e: Etat, j: IdJoueur, id: string): Pion {
  const p = e.pions.find((x) => x.uid === id);
  if (!p || p.proprietaire !== j) throw new ErreurRegle('Pion introuvable ou adverse.');
  return p;
}

/** Le pion peut-il encore faire son déplacement d'une case après avoir attaqué (Archer de Renanda) ? */
const deplacementApresAttaque = (p: Pion) => p.modes.includes('apres_attaque') && p.attaques > 0 && !p.deplaceApresAttaque;

/** La limite de pions déplacés du tour est atteinte, et ce pion n'en fait pas partie (Rapide ne compte pas). */
const limiteAtteinte = (e: Etat, p: Pion) => !aMotCle(p, 'Rapide') && !e.pionsDeplaces.includes(p.uid)
  && e.pionsDeplaces.length >= deplacementsMax(e, p.proprietaire);

/**
 * Déplacement gagné par un effet (briques agir_de_nouveau et attaques_supplementaires : Bête d'Hépo, Meerymah) : il
 * sert quand le pion n'a plus son déplacement normal (il a déjà bougé ou attaqué, ou la limite du tour est atteinte)
 * et ne compte pas dans la limite de pions déplacés.
 */
const deplacementBonus = (e: Etat, p: Pion) => (p.deplacementsBonus ?? 0) > 0 && (p.attaques > 0 || p.aBouge || limiteAtteinte(e, p));

/** Raison pour laquelle un pion ne peut pas se déplacer maintenant, ou null. */
export function raisonNePeutPasBouger(e: Etat, p: Pion): string | null {
  if (!enPhase(e, 'combat')) return 'Les déplacements se font en phase de combat.';
  if (p.proprietaire !== e.joueurActif) return 'Pion adverse.';
  if (marionnettesDuTour(e) && !marionnettesActives(e)) return 'Ce tour, vos déplacements ont été faits par l\'adversaire (Marionnettes de chair).';
  if (p.interdits.includes('deplacer')) return 'Un effet l\'empêche de se déplacer.';
  const apresAttaque = deplacementApresAttaque(p) || deplacementBonus(e, p);
  // Danseuse mécanique : son déplacement normal peut venir après son attaque.
  if (p.attaques > 0 && !apresAttaque && !p.modes.includes('deplacer_apres_attaque')) return 'A déjà attaqué ce tour.';
  if (p.aBouge && !apresAttaque) return 'Déjà déplacé ce tour.';
  if (p.deplacement.cases === 0) return 'Immobile.';
  if (estImmobilise(e, p)) return 'Immobilisé par un pion Magnétique.';
  // Le déplacement après l'attaque (Archer de Renanda) est supplémentaire : il ne compte pas dans la limite du tour.
  if (!apresAttaque && limiteAtteinte(e, p)) return `${deplacementsMax(e, p.proprietaire)} pions déjà déplacés ce tour.`;
  return null;
}

function destinationsDu(e: Etat, p: Pion): Case[] {
  const tour = tourDe(e, p);
  if (tour) return destinations(e, { ...p, x: tour.x, y: tour.y });
  return [...destinationsNormales(e, p), ...toursAccessibles(e, p).map((t) => ({ x: t.x, y: t.y }))];
}

function destinationsNormales(e: Etat, p: Pion): Case[] {
  if (deplacementBonus(e, p)) return destinations(e, p);
  if (deplacementApresAttaque(p)) return destinations(e, p, { ...p.deplacement, cases: Math.min(1, p.deplacement.cases), min: 1, saut: false, directions: p.deplacement.saut ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : p.deplacement.directions });
  return destinations(e, p);
}

export function deplacementsPossibles(e: Etat, id: string): Case[] {
  const p = trouverPion(e, id);
  if (!p) return [];
  const normales = raisonNePeutPasBouger(e, p) ? [] : destinationsDu(e, p);
  return [...normales, ...destinationsRail(e, p).filter((c) => !normales.some((d) => memeCase(c, d)))];
}

// ---------------------------------------------------------------- abri (Tour de siège) et rail

const estTourDeSiege = (e: Etat, p: Pion) => capacitesDe(e, p).some((c) => c.effets.some((b) => b.brique === 'special' && b.gestionnaire === 'filitus-tour-de-siege'));

/** Tour de siège qui abrite ce pion (le pion n'est alors plus dans e.pions). */
function tourDe(e: Etat, p: Pion): Pion | undefined {
  return e.pions.find((t) => t.passager?.uid === p.uid);
}

/** Pion du plateau, ou pion abrité dans une Tour de siège (sa position est celle de la Tour). */
export function trouverPion(e: Etat, id: string): Pion | undefined {
  const p = e.pions.find((x) => x.uid === id);
  if (p) return p;
  const tour = e.pions.find((t) => t.passager?.uid === id);
  if (!tour) return undefined;
  tour.passager!.x = tour.x; tour.passager!.y = tour.y;
  return tour.passager!;
}

/** Tours de siège alliées, vides, sur une case voisine (en croix) : le pion peut y entrer en s'y déplaçant. */
function toursAccessibles(e: Etat, p: Pion): Pion[] {
  if (p.largeur !== 1 || estTourDeSiege(e, p) || p.empereur || tourDe(e, p)) return [];
  return e.pions.filter((t) => t !== p && t.proprietaire === p.proprietaire && !t.passager && estTourDeSiege(e, t)
    && casesDu(t).some((c) => Math.abs(c.x - p.x) + Math.abs(c.y - p.y) === 1));
}

/** Cases où le pion peut glisser le long d'un rail de son propriétaire, sans utiliser son déplacement. */
function destinationsRail(e: Etat, p: Pion): Case[] {
  if (!enPhase(e, 'combat') || p.proprietaire !== e.joueurActif || p.largeur !== 1 || tourDe(e, p)) return [];
  if (marionnettesDuTour(e) && !marionnettesActives(e)) return [];
  if (p.interdits.includes('deplacer') || estImmobilise(e, p)) return [];
  const resultat: Case[] = [];
  for (const r of (e.rails ?? []).filter((z) => z.joueur === p.proprietaire && z.y === p.y && p.x >= z.x && p.x < z.x + z.longueur)) {
    for (const dx of [1, -1]) {
      for (let x = p.x + dx; x >= r.x && x < r.x + r.longueur; x += dx) {
        if (pionEn(e, x, p.y) || estDetruite(e, x, p.y)) break;
        if (!resultat.some((c) => c.x === x)) resultat.push({ x, y: p.y });
      }
    }
  }
  return resultat;
}

export function attaquesMax(p: Pion): number {
  return (aMotCle(p, 'Double attaque') ? 2 : 1) + (p.attaquesBonus ?? 0);
}

/** Vigie de l'Empire : cases vides qu'elle peut attaquer (et détruire) sur sa ligne de tir. */
function ciblesCases(e: Etat, p: Pion): Case[] {
  const vigie = capacitesDe(e, p).some((c) => c.effets.some((b) => b.brique === 'special' && b.gestionnaire === 'khim-tay-vigie-de-l-empire'));
  if (!vigie || p.interdits.includes('attaquer')) return [];
  const resultat: Case[] = [];
  for (const [dx, dy] of p.portee.directions) {
    for (let i = 1; i <= p.portee.cases; i++) {
      const x = p.x + dx * i, y = p.y + dy * i;
      if (!dansPlateau(e, x, y)) break;
      const q = pionEn(e, x, y);
      if (q) { if (arreteLeTir(p, q)) break; continue; }
      if (i >= (p.portee.min ?? 1) && !estDetruite(e, x, y)) resultat.push({ x, y });
    }
  }
  return resultat;
}

export function raisonNePeutPasAttaquer(e: Etat, p: Pion): string | null {
  if (!enPhase(e, 'combat')) return 'Les attaques se font en phase de combat.';
  if (p.proprietaire !== e.joueurActif) return 'Pion adverse.';
  if (p.interdits.includes('attaquer')) return 'Ce pion ne peut pas attaquer.';
  // Le déplacement d'une case après une attaque (Arquebusier de la Baie) n'empêche pas une seconde attaque (Double attaque).
  if (p.attaques >= attaquesMax(p)) return 'Plus d\'attaque disponible ce tour.';
  return null;
}

export function ciblesPossibles(e: Etat, id: string): { pions: string[]; batiments: string[]; cases: Case[] } {
  const p = e.pions.find((x) => x.uid === id);
  if (!p || raisonNePeutPasAttaquer(e, p)) return { pions: [], batiments: [], cases: [] };
  return { pions: ciblesPions(e, p).map((q) => q.uid), batiments: ciblesBatiments(e, p).map((b) => b.uid), cases: ciblesCases(e, p) };
}

function deplacer(e: Etat, j: IdJoueur, id: string, vers: Case): Evenement[] {
  exigerPhase(e, 'combat');
  // Pendant les Marionnettes de chair, le lanceur (j) déplace les pions du joueur actif.
  const p = trouverPion(e, id);
  if (!p || p.proprietaire !== e.joueurActif || (j !== e.joueurActif && !marionnettesActives(e))) throw new ErreurRegle('Pion introuvable ou adverse.');
  const de = { x: p.x, y: p.y };
  // Rail : glissade libre, sans utiliser le déplacement du pion ni la limite du tour.
  if (destinationsRail(e, p).some((c) => memeCase(c, vers))) {
    p.x = vers.x;
    const evenements: Evenement[] = [{ type: 'deplacement', pion: p.uid, de, vers: { ...vers } }];
    entrerCases(e, p, casesTraversees(e, p, de, false), evenements);
    declencher(e, p, 'apres_deplacement', evenements);
    return evenements;
  }
  const raison = raisonNePeutPasBouger(e, p);
  if (raison) throw new ErreurRegle(raison);
  const possibles = destinationsDu(e, p);
  if (!possibles.some((c) => memeCase(c, vers))) throw new ErreurRegle('Case hors de portée de déplacement.');
  const bonus = deplacementBonus(e, p);
  const apresAttaque = !bonus && deplacementApresAttaque(p);
  if (bonus) p.deplacementsBonus = (p.deplacementsBonus ?? 0) - 1;
  if (apresAttaque) p.deplaceApresAttaque = true;
  const saut = p.deplacement.saut && !p.deplaceApresAttaque;
  const sortie = tourDe(e, p);
  const entree = sortie ? undefined : toursAccessibles(e, p).find((t) => memeCase(t, vers));
  p.x = vers.x; p.y = vers.y; p.aBouge = true;
  if (!apresAttaque && !bonus && !aMotCle(p, 'Rapide') && !e.pionsDeplaces.includes(p.uid)) e.pionsDeplaces.push(p.uid);
  const evenements: Evenement[] = [{ type: 'deplacement', pion: p.uid, de, vers: { ...vers } }];
  if (entree) {
    // Le pion entre dans la Tour de siège : il quitte le plateau et la suit.
    e.pions = e.pions.filter((q) => q !== p);
    entree.passager = p;
    evenements.push({ type: 'abri', pion: p.uid, tour: entree.uid, entre: true });
    return evenements;
  }
  if (sortie) {
    sortie.passager = null;
    e.pions.push(p);
    evenements.push({ type: 'abri', pion: p.uid, tour: sortie.uid, entre: false });
  }
  entrerCases(e, p, casesTraversees(e, p, de, saut), evenements);
  if (!saut) bonusTraversant(e, p, de, evenements);
  declencher(e, p, 'apres_deplacement', evenements);
  signalerDeplacementEmpereur(e, p, evenements);
  return evenements;
}

/**
 * Porte verte (16/12/2026, aura bonus_traversant) : un pion qui traverse, pendant son déplacement, un pion allié qui porte
 * cette aura gagne ses bonus (+1 ATK et +1 PV), une fois par pion traversé et par déplacement, définitivement. Un saut en L
 * ne traverse rien. Les PV ne se gagnent pas sur une case infectée (comme un soin).
 */
function bonusTraversant(e: Etat, p: Pion, de: Case, evenements: Evenement[]): void {
  const dx = Math.sign(p.x - de.x), dy = Math.sign(p.y - de.y);
  const etapes = Math.max(Math.abs(p.x - de.x), Math.abs(p.y - de.y));
  const traverses: Pion[] = [];
  for (let i = 1; i < etapes; i++) {
    for (const c of casesDu({ x: de.x + dx * i, y: de.y + dy * i, largeur: p.largeur })) {
      const q = e.pions.find((o) => o !== p && casesDu(o).some((d) => memeCase(d, c)));
      if (q && q.proprietaire === p.proprietaire && !traverses.includes(q)) traverses.push(q);
    }
  }
  for (const q of traverses) {
    for (const a of auras(e, 'bonus_traversant')) {
      if (a.porteur !== q) continue;
      const atk = Number(a.b.atk ?? 0), pv = soinsBloques(e, p) ? 0 : Number(a.b.pv ?? 0);
      if (!atk && !pv) continue;
      p.base.atk += atk; p.base.pvMax += pv; p.pv += pv;
      evenements.push({ type: 'stats', cible: p.uid, ...(atk ? { atk } : {}), ...(pv ? { pv } : {}) });
    }
  }
}

/**
 * Hâte (16/12/2026) : après chacune de ses attaques, le pion gagne un déplacement de plus, même s'il s'est déjà déplacé
 * (se déplacer, attaquer, se déplacer). Il ne compte pas dans la limite de pions déplacés (deplacementBonus).
 */
function hate(p: Pion): void {
  if (aMotCle(p, 'Hâte')) p.deplacementsBonus = (p.deplacementsBonus ?? 0) + 1;
}

/**
 * Conquérant (demande de Julian du 20/12/2026, « Vous prenez la place du pion éliminé ») : quand ce pion élimine par son
 * attaque le pion qu'il visait (pas un Empereur ni un bâtiment), il prend aussitôt sa place, de près comme de loin, si
 * elle est libre (un pion large tient sur toutes ses cases ; une case détruite seulement avec Vol). Ce n'est pas un des
 * déplacements du tour ; il entre sur sa nouvelle case (case infectée, piège, case fleurie), sans les cases entre deux.
 */
function conquerir(e: Etat, p: Pion, visee: Pion | undefined, evenements: Evenement[]): void {
  if (!visee) return;
  // La victime, à 0 PV, n'est retirée du plateau qu'ensuite (retirerMorts) : sa case compte déjà comme libre.
  const eliminee = !e.pions.includes(visee) || visee.pv <= 0;
  if (!visee || visee.empereur || !eliminee || p.pv <= 0 || !e.pions.includes(p) || !aMotCle(p, 'Conquérant')) return;
  const arrivee = casesDu({ x: visee.x, y: visee.y, largeur: p.largeur });
  const libre = arrivee.every((c) => {
    if (!dansPlateau(e, c.x, c.y) || (estDetruite(e, c.x, c.y) && !aMotCle(p, 'Vol'))) return false;
    return e.pions.every((q) => q === p || q.pv <= 0 || !casesDu(q).some((d) => memeCase(c, d)));
  });
  if (!libre || (p.x === visee.x && p.y === visee.y)) return;
  const de = { x: p.x, y: p.y };
  p.x = visee.x; p.y = visee.y;
  evenements.push({ type: 'deplacement', pion: p.uid, de, vers: { x: p.x, y: p.y } });
  entrerCases(e, p, casesTraversees(e, p, de, true), evenements);
}

function attaquer(e: Etat, j: IdJoueur, id: string, cibleBrute: { pion: string } | { batiment: string } | { case: Case }): Evenement[] {
  exigerPhase(e, 'combat');
  const p = pionDu(e, j, id);
  const raison = raisonNePeutPasAttaquer(e, p);
  if (raison) throw new ErreurRegle(raison);
  const possibles = ciblesPossibles(e, id);
  if ('case' in cibleBrute) {
    // Vigie de l'Empire : l'attaque d'une case vide la détruit.
    const c = cibleBrute.case;
    if (!possibles.cases.some((d) => memeCase(c, d))) throw new ErreurRegle('Case hors de portée, occupée ou déjà détruite.');
    p.attaques += 1;
    const evenements: Evenement[] = [{ type: 'case_detruite', pion: p.uid, case: { x: c.x, y: c.y } }];
    remplacerEffetsCase(e, [c], 'detruite', evenements);
    e.casesDetruites.push({ x: c.x, y: c.y });
    hate(p);
    for (const q of e.pions) if (q.proprietaire === j && q !== p) declencher(e, q, 'allie_attaque', evenements, { contexte: { evenement: { pion: p.uid } } });
    return evenements;
  }
  const cible = cibleBrute;
  const valide = 'pion' in cible ? possibles.pions.includes(cible.pion) : possibles.batiments.includes(cible.batiment);
  if (!valide) throw new ErreurRegle('Cible hors de portée ou hors de la ligne de tir.');
  // Cases de la cible au moment du coup : gardées pour « après l'attaque », même si elle en meurt (Traqueur de la meute).
  const visee = 'pion' in cible ? e.pions.find((q) => q.uid === cible.pion) : undefined;
  const casesCibleAttaque = visee ? casesDu(visee) : [];
  // Khim Tay - la Vie et la Mort : l'attaque d'un pion allié blessé le soigne de l'ATK de l'attaquant, sans Riposte ni
  // dégâts. Une autre attaque d'un allié (Fidèle d'Héra, attaque_allies) le blesse comme un pion adverse.
  if (visee && visee.proprietaire === j && soignable(p, visee)) {
    p.attaques += 1;
    const evenements: Evenement[] = [{ type: 'attaque', pion: p.uid, cible }];
    soignerObjet(e, visee, p.atk, evenements);
    hate(p);
    for (const q of e.pions) if (q.proprietaire === j && q !== p) declencher(e, q, 'allie_attaque', evenements, { contexte: { evenement: { pion: p.uid } } });
    return evenements;
  }
  const evenements = resoudreAttaque(e, p, cible);
  conquerir(e, p, visee, evenements);
  // Déclencheurs : après l'attaque, dégâts infligés, attaque d'un allié.
  for (const ev of evenements) {
    if (ev.type !== 'degats' || ev.montant <= 0) continue;
    const auteur = e.pions.find((q) => q.uid === ev.source && q.pv > 0);
    if (auteur) declencher(e, auteur, 'inflige_degats', evenements, { contexte: { evenement: { pion: ev.victime } } });
  }
  if (p.pv > 0) declencher(e, p, 'apres_attaque', evenements, { contexte: { cibleAttaque: cible, casesCibleAttaque } });
  if (p.pv > 0) hate(p);
  for (const q of e.pions) if (q.proprietaire === j && q !== p) declencher(e, q, 'allie_attaque', evenements, { contexte: { evenement: { pion: p.uid } } });
  return evenements;
}

// ---------------------------------------------------------------- actifs

/** Nombre de fois que cet actif peut être utilisé par tour par son pion ou son bâtiment (champ utilisations_par_tour). */
const utilisationsMax = (cap: Capacite) => cap.utilisations_par_tour ?? 1;

/** Actifs déjà utilisés ce tour par ce pion ou ce bâtiment. */
const actifsUtilises = (o: Pion | Batiment) => o.actifsUtilises ?? (o.actifUtilise ? 1 : 0);

/**
 * Raison pour laquelle ce pion ou ce bâtiment ne peut pas utiliser un actif maintenant, ou null. Avec index, la
 * réponse vaut pour cet actif précis (une carte peut en avoir plusieurs : un seul par tour) ; sans index, pour
 * l'un au moins de ses actifs.
 *
 * Un pion ou un bâtiment utilise un actif par tour ; une capacité qui porte utilisations_par_tour: 2 peut l'être
 * deux fois (Umburz, Errol). La limite du tour (options actifsPionsParTour et actifsBatimentsParTour, relevée par
 * l'aura limite_actifs) compte les pions ou les bâtiments qui ont utilisé un actif : la seconde utilisation d'un même
 * pion n'y compte pas.
 */
export function raisonNePeutPasActiver(e: Etat, source: string, index?: number): string | null {
  if (!enPhase(e, 'actifs')) return 'Les actifs se jouent en phase des actifs.';
  const p = e.pions.find((x) => x.uid === source);
  const b = e.batiments.find((x) => x.uid === source);
  const o = p ?? b;
  if (!o) return 'Source introuvable.';
  if (o.proprietaire !== e.joueurActif) return p ? 'Pion adverse.' : 'Bâtiment adverse.';
  const actifs = capacitesDe(e, o).filter((c) => c.declencheur === 'actif');
  if (!actifs.length) return p?.silence ? 'Réduit au silence : pas d\'actif.' : "Pas d'actif.";
  if (index !== undefined && !actifs[index]) return 'Actif inconnu.';
  const vises = index === undefined ? actifs : [actifs[index]];
  if (p?.interdits.includes('actif')) return 'Un effet l\'empêche d\'utiliser son actif.';
  if (p && p.attaques > 0) return 'Un pion qui a attaqué ce tour ne peut pas utiliser son actif.';
  const utilises = actifsUtilises(o);
  const restants = vises.filter((c) => utilises < utilisationsMax(c));
  if (!restants.length) return 'Actif déjà utilisé ce tour.';
  if (utilises === 0) {
    const limite = limiteActifs(e, o.proprietaire, p ? 'pions' : 'batiments');
    const duTour = (p ? e.actifsDuTour?.pions : e.actifsDuTour?.batiments) ?? 0;
    if (limite !== null && duTour >= limite) {
      return limite === 1 ? `Vous avez déjà utilisé l'actif d'un ${p ? 'pion' : 'bâtiment'} ce tour (un seul par tour).` : `${limite} actifs de ${p ? 'pions' : 'bâtiments'} déjà utilisés ce tour.`;
    }
  }
  const permis = restants.filter((c) => conditionActif(o, c));
  if (!permis.length) return 'La condition de cet actif n\'est pas remplie.';
  // Le coût : un actif qu'on ne peut pas payer n'est pas utilisable (l'interface ne le propose pas).
  if (!permis.some((c) => peutPayer(e, o.proprietaire, coutCapacite(c, o)))) return 'Ressources insuffisantes.';
  return null;
}

/** Condition d'un actif sur les caractéristiques de sa source (L'Élue : au moins 20 ATK et 20 PV). */
function conditionActif(o: { atk?: number; pv: number }, cap: Capacite): boolean {
  const c = cap.condition as { atk_min?: number; pv_min?: number } | undefined;
  if (c?.atk_min !== undefined && (o.atk ?? 0) < c.atk_min) return false;
  if (c?.pv_min !== undefined && o.pv < c.pv_min) return false;
  return true;
}

function activer(e: Etat, j: IdJoueur, source: string, index: number): Evenement[] {
  const raison = raisonNePeutPasActiver(e, source, index);
  if (raison) throw new ErreurRegle(raison);
  const o = (e.pions.find((x) => x.uid === source) ?? e.batiments.find((x) => x.uid === source))!;
  const actifs = capacitesDe(e, o).filter((c) => c.declencheur === 'actif');
  const cap = actifs[index];
  if (!cap) throw new ErreurRegle('Actif inconnu.');
  // Le coût est celui de l'actif choisi (une carte peut en avoir plusieurs).
  if (aUnCoutRessources(cap)) payer(e, j, coutCapacite(cap, o));
  const utilises = actifsUtilises(o);
  o.actifsUtilises = utilises + 1;
  o.actifUtilise = !actifs.some((c) => utilises + 1 < utilisationsMax(c));
  e.actifsDuTour = e.actifsDuTour ?? { pions: 0, batiments: 0 };
  // Seule la première utilisation de ce pion ou de ce bâtiment compte dans la limite d'actifs du tour.
  if (utilises === 0) { if (e.pions.includes(o as Pion)) e.actifsDuTour.pions += 1; else e.actifsDuTour.batiments += 1; }
  const evenements: Evenement[] = [];
  lancer(e, { joueur: j, modele: o.modele, source: o.uid, capacite: cap, declencheur: 'actif', engage: false }, evenements);
  return evenements;
}

// ---------------------------------------------------------------- outils de test

/**
 * Pose un pion sans carte ni coût (simulations, tests). Le modèle est une carte, un jeton ou « empereur ». Une mise en
 * place, pas une arrivée : sa case ne lui fait rien (le bac à sable passe par ses propres ordres).
 */
export function poserPion(e: Etat, idModele: string, joueur: IdJoueur, c: Case, empereur: 'vrai' | 'faux' | null = null): Pion {
  let p: Pion;
  if (idModele === 'empereur') p = pionEmpereur(e, joueur, c, empereur ?? 'faux');
  else if (JETONS.has(idModele)) p = creerPion(e, pionDepuisJeton(JETONS.get(idModele)!, joueur, c));
  else p = creerPion(e, pionDepuisModele(modele(idModele), joueur, c, null));
  if (e.arrivees) { e.arrivees = e.arrivees.filter((u) => u !== p.uid); if (!e.arrivees.length) delete e.arrivees; }
  recalculer(e);
  return p;
}

