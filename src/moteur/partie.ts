// Moteur de règles : création d'une partie et application des actions.
// appliquer() est une fonction pure : elle ne modifie pas l'état reçu et renvoie un nouvel état et les événements.

import { resoudreAttaque } from './combat.ts';
import { compositionDeck, JETONS, MODELES, modele } from './cartes.ts';
import {
  adversaire, aMotCle, casesDeploiement, ciblesBatiments, ciblesPions, dansPlateau, dansZoneDeploiement,
  destinations, estImmobilise, memeCase, pionEn,
} from './geometrie.ts';
import { entier, melanger } from './hasard.ts';
import { lireMouvement } from './notation.ts';
import { regles } from './regles.ts';
import { DECKS, ErreurRegle } from './types.ts';
import type {
  Action, Case, Deck, Etat, Evenement, IdJoueur, Modele, OptionsRegles, Pion,
} from './types.ts';

// ---------------------------------------------------------------- création

export function creerPartie(params: { graine: number; options?: Partial<OptionsRegles> }): Etat {
  const options = regles(params.options);
  const faveursVides = (): Record<Deck, number> => ({ khim_tay: 0, hera: 0, filitus: 0, renanda: 0 });
  const etat: Etat = {
    version: 1,
    options,
    graine: params.graine >>> 0,
    hasard: params.graine >>> 0,
    tour: 0,
    joueurActif: 0,
    premierJoueur: 0,
    phase: 'placement',
    decks: { khim_tay: [], hera: [], filitus: [], renanda: [] },
    pioche: null,
    piochesDepartRestantes: [options.cartesDepart, options.cartesDepart],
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
    resultat: null,
    prochainUid: 1,
    historique: [],
  };
  for (const deck of DECKS) {
    etat.decks[deck] = compositionDeck(deck).map((id) => ({ uid: nouvelUid(etat, 'c'), modele: id }));
    melanger(etat, etat.decks[deck]);
  }
  etat.premierJoueur = options.premierJoueur ?? (entier(etat, 2) as IdJoueur);
  etat.joueurActif = etat.premierJoueur;
  return etat;
}

function nouvelUid(etat: Etat, prefixe: string): string {
  return `${prefixe}${etat.prochainUid++}`;
}

// ---------------------------------------------------------------- application

export interface Resolution { etat: Etat; evenements: Evenement[] }

export function appliquer(etat: Etat, action: Action): Resolution {
  if (etat.resultat) throw new ErreurRegle('La partie est terminée.');
  if (action.type !== 'abandonner' && action.joueur !== etat.joueurActif) throw new ErreurRegle("Ce n'est pas votre tour.");
  const e = structuredClone(etat);
  const evenements = executer(e, action);
  e.historique.push(action);
  return { etat: e, evenements };
}

/** Rejoue une partie depuis sa graine, ses options et son historique. */
export function rejouer(graine: number, options: Partial<OptionsRegles>, actions: Action[]): Etat {
  let etat = creerPartie({ graine, options });
  for (const a of actions) etat = appliquer(etat, a).etat;
  return etat;
}

function exigerPhase(e: Etat, ...phases: Etat['phase'][]): void {
  if (!phases.includes(e.phase)) throw new ErreurRegle(`Action impossible pendant la phase « ${e.phase} ».`);
}

function executer(e: Etat, a: Action): Evenement[] {
  switch (a.type) {
    case 'placer_empereurs': return placerEmpereurs(e, a.joueur, a.vrai, a.faux);
    case 'choisir_deck': return choisirDeck(e, a.joueur, a.deck);
    case 'garder_carte': return garderCarte(e, a.joueur, a.index);
    case 'choisir_production': return choisirProduction(e, a.batiment, a.deck);
    case 'jouer_carte': return jouerCarte(e, a.joueur, a.carte, a);
    case 'ameliorer': return ameliorer(e, a.joueur, a.batiment);
    case 'deplacer': return deplacer(e, a.joueur, a.pion, a.vers);
    case 'attaquer': return attaquer(e, a.joueur, a.pion, a.cible);
    case 'activer': return activer(e, a.joueur, a.source);
    case 'passer': return passer(e);
    case 'defausser': return defausser(e, a.joueur, a.cartes);
    case 'abandonner': {
      e.resultat = { vainqueur: adversaire(a.joueur), raison: 'Abandon.' };
      e.phase = 'terminee';
      return [{ type: 'fin_partie', resultat: e.resultat }];
    }
  }
}

// ---------------------------------------------------------------- mise en place

function placerEmpereurs(e: Etat, j: IdJoueur, vrai: Case, faux: Case): Evenement[] {
  exigerPhase(e, 'placement');
  if (memeCase(vrai, faux)) throw new ErreurRegle('Les deux Empereurs doivent être sur deux cases différentes.');
  for (const c of [vrai, faux]) {
    if (!dansPlateau(c.x, c.y) || !dansZoneDeploiement(e, j, c.y)) throw new ErreurRegle('Les Empereurs se placent dans votre zone de déploiement.');
    if (pionEn(e, c.x, c.y)) throw new ErreurRegle('Case occupée.');
  }
  const o = e.options.empereur;
  for (const [c, nature] of [[vrai, 'vrai'], [faux, 'faux']] as const) {
    e.pions.push({
      uid: nouvelUid(e, 'p'), modele: 'empereur', nom: 'Empereur', proprietaire: j, x: c.x, y: c.y, largeur: 1,
      atk: o.atk, pv: o.pv, pvMax: o.pv, deplacement: lireMouvement(o.deplacement), portee: lireMouvement(o.portee),
      motsCles: [], types: ['Empereur'], carte: null, empereur: nature, aBouge: false, attaques: 0, actifUtilise: false,
    });
  }
  e.empereursPlaces[j] = true;
  const evenements: Evenement[] = [{ type: 'empereurs_places', joueur: j }];
  if (!e.empereursPlaces[adversaire(j)]) e.joueurActif = adversaire(j);
  else {
    e.phase = 'pioche_depart';
    e.joueurActif = e.premierJoueur;
    evenements.push({ type: 'phase', phase: 'pioche_depart' });
  }
  return evenements;
}

// ---------------------------------------------------------------- pioche

export function aScan(e: Etat, j: IdJoueur): boolean {
  return e.pions.some((p) => p.proprietaire === j && aMotCle(p, 'Scan'))
    || e.batiments.some((b) => b.proprietaire === j && modele(b.modele).motsCles.includes('Scan'));
}

export const decksDisponibles = (e: Etat): Deck[] => DECKS.filter((d) => e.decks[d].length > 0);

function choisirDeck(e: Etat, j: IdJoueur, deck: Deck): Evenement[] {
  exigerPhase(e, 'pioche', 'pioche_depart');
  if (e.pioche) throw new ErreurRegle('Une pioche est déjà en cours : gardez une carte.');
  if (!DECKS.includes(deck)) throw new ErreurRegle('Deck inconnu.');
  if (e.decks[deck].length === 0) throw new ErreurRegle('Ce deck est vide.');
  if (e.phase === 'pioche_depart' && e.options.piocheDepart === 'dessus') {
    const carte = e.decks[deck].shift()!;
    e.joueurs[j].main.push(carte);
    return [{ type: 'carte_gardee', joueur: j, deck, carte }, ...finirPioche(e, j)];
  }
  const nombre = e.options.cartesRegardees + (aScan(e, j) ? 1 : 0);
  e.pioche = { joueur: j, deck, cartes: e.decks[deck].splice(0, nombre) };
  return [{ type: 'cartes_regardees', joueur: j, deck, nombre: e.pioche.cartes.length }];
}

function garderCarte(e: Etat, j: IdJoueur, index: number): Evenement[] {
  exigerPhase(e, 'pioche', 'pioche_depart');
  const p = e.pioche;
  if (!p || p.joueur !== j) throw new ErreurRegle("Choisissez d'abord un deck.");
  if (!Number.isInteger(index) || index < 0 || index >= p.cartes.length) throw new ErreurRegle('Carte introuvable.');
  const [carte] = p.cartes.splice(index, 1);
  e.joueurs[j].main.push(carte);
  e.decks[p.deck].push(...p.cartes); // les autres retournent sous le deck
  e.pioche = null;
  return [{ type: 'carte_gardee', joueur: j, deck: p.deck, carte }, ...finirPioche(e, j)];
}

function finirPioche(e: Etat, j: IdJoueur): Evenement[] {
  if (e.phase === 'pioche') return phaseProduction(e);
  e.piochesDepartRestantes[j] -= 1;
  return suiteMainDepart(e, j);
}

function suiteMainDepart(e: Etat, dernier: IdJoueur): Evenement[] {
  const restantes = e.piochesDepartRestantes;
  const autre = adversaire(dernier);
  if (decksDisponibles(e).length === 0) restantes[0] = restantes[1] = 0;
  if (restantes[autre] > 0) e.joueurActif = autre;
  else if (restantes[dernier] > 0) e.joueurActif = dernier;
  else return debutTour(e, e.premierJoueur);
  return [];
}

// ---------------------------------------------------------------- tour

function debutTour(e: Etat, j: IdJoueur): Evenement[] {
  e.tour += 1;
  e.joueurActif = j;
  for (const p of e.pions) { p.aBouge = false; p.attaques = 0; p.actifUtilise = false; }
  for (const b of e.batiments) b.actifUtilise = false;
  e.pionsDeplaces = [];
  e.joueurs[j].dollars += e.options.gainParTour;
  const evenements: Evenement[] = [
    { type: 'debut_tour', joueur: j, tour: e.tour },
    { type: 'gain', joueur: j, ressource: 'dollars', valeur: e.options.gainParTour },
  ];
  e.phase = 'pioche';
  if (decksDisponibles(e).length === 0) return [...evenements, ...phaseProduction(e)];
  return [...evenements, { type: 'phase', phase: 'pioche' }];
}

/** Phase 2 : production des bâtiments. Seuls les effets « gagner » des bâtiments sont appliqués à ce stade. */
function phaseProduction(e: Etat): Evenement[] {
  const j = e.joueurActif;
  const evenements: Evenement[] = [];
  for (const b of e.batiments.filter((x) => x.proprietaire === j)) {
    const prod = modele(b.modele).production;
    if (!prod) continue;
    if (prod.ressource === 'dollars') {
      e.joueurs[j].dollars += b.niveau;
      evenements.push({ type: 'gain', joueur: j, ressource: 'dollars', valeur: b.niveau, source: b.uid });
    } else if (prod.decks.length === 1) {
      e.joueurs[j].faveurs[prod.decks[0]] += b.niveau;
      evenements.push({ type: 'gain', joueur: j, ressource: prod.decks[0], valeur: b.niveau, source: b.uid });
    } else {
      e.productionEnAttente.push({ batiment: b.uid, valeur: b.niveau, decks: prod.decks });
    }
  }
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
  const j = e.joueurActif;
  switch (e.phase) {
    case 'jeu': e.phase = 'combat'; return [{ type: 'phase', phase: 'combat' }];
    case 'combat': e.phase = 'actifs'; return [{ type: 'phase', phase: 'actifs' }];
    case 'actifs':
      if (e.joueurs[j].main.length > e.options.tailleMainMax) {
        e.phase = 'defausse';
        return [{ type: 'phase', phase: 'defausse' }];
      }
      return finTour(e);
    default: throw new ErreurRegle(`Impossible de passer pendant la phase « ${e.phase} ».`);
  }
}

function defausser(e: Etat, j: IdJoueur, uids: string[]): Evenement[] {
  exigerPhase(e, 'defausse');
  const main = e.joueurs[j].main;
  const aDefausser = main.length - e.options.tailleMainMax;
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
  return [{ type: 'fin_tour', joueur: j }, ...debutTour(e, adversaire(j))];
}

// ---------------------------------------------------------------- jouer des cartes

export interface Cout { dollars: number; faveurs: Partial<Record<Deck, number>> }

/** Coût d'une carte ; x est la valeur choisie pour un coût « X ». */
export function coutDe(m: Modele, x?: number): Cout {
  const faveurs: Partial<Record<Deck, number>> = {};
  for (const [deck, v] of Object.entries(m.coutFaveurs) as [Deck, number | 'X'][]) {
    if (v === 'X') {
      if (x === undefined || !Number.isInteger(x) || x < 0) throw new ErreurRegle('Choisissez la valeur de X.');
      faveurs[deck] = x;
    } else faveurs[deck] = v;
  }
  return { dollars: m.coutDollars, faveurs };
}

export function peutPayer(e: Etat, j: IdJoueur, cout: Cout): boolean {
  const r = e.joueurs[j];
  return r.dollars >= cout.dollars
    && (Object.entries(cout.faveurs) as [Deck, number][]).every(([d, n]) => r.faveurs[d] >= n);
}

function payer(e: Etat, j: IdJoueur, cout: Cout): void {
  if (!peutPayer(e, j, cout)) throw new ErreurRegle('Ressources insuffisantes.');
  const r = e.joueurs[j];
  r.dollars -= cout.dollars;
  for (const [d, n] of Object.entries(cout.faveurs) as [Deck, number][]) r.faveurs[d] -= n;
}

/** Raison pour laquelle une carte ne peut pas être posée (statistiques variables tant que les effets manquent), ou null. */
export function raisonCarteInjouable(m: Modele): string | null {
  if (m.categorie === 'Pion' && (typeof m.atk !== 'number' || typeof m.pv !== 'number')) {
    return 'Statistiques variables (X) : jouable quand ses effets seront implémentés.';
  }
  return null;
}

/** Colonnes libres de la rangée de bâtiments d'un joueur. */
export function colonnesLibres(e: Etat, j: IdJoueur): number[] {
  return [0, 1, 2, 3, 4, 5, 6, 7].filter((c) => !e.batiments.some((b) => b.proprietaire === j && b.colonne === c));
}

function jouerCarte(e: Etat, j: IdJoueur, uid: string, a: { case?: Case; colonne?: number; x?: number }): Evenement[] {
  exigerPhase(e, 'jeu');
  const main = e.joueurs[j].main;
  const carte = main.find((c) => c.uid === uid);
  if (!carte) throw new ErreurRegle('Carte absente de votre main.');
  const m = modele(carte.modele);
  const injouable = raisonCarteInjouable(m);
  if (injouable) throw new ErreurRegle(injouable);
  const cout = coutDe(m, a.x);
  const evenements: Evenement[] = [];

  if (m.categorie === 'Pion') {
    const c = a.case;
    if (!c || !casesDeploiement(e, j, m.largeur).some((d) => memeCase(d, c))) throw new ErreurRegle('Posez ce pion sur une case libre de votre zone de déploiement.');
    payer(e, j, cout);
    const pion: Pion = {
      uid: nouvelUid(e, 'p'), modele: m.id, nom: m.nom, proprietaire: j, x: c.x, y: c.y, largeur: m.largeur,
      atk: m.atk as number, pv: m.pv as number, pvMax: m.pv as number, deplacement: m.deplacement, portee: m.portee,
      motsCles: [...m.motsCles], types: [...m.types], carte, empereur: null, aBouge: false, attaques: 0, actifUtilise: false,
    };
    e.pions.push(pion);
    evenements.push({ type: 'carte_jouee', joueur: j, carte, categorie: 'Pion', pion: pion.uid });
  } else if (m.categorie === 'Bâtiment') {
    const col = a.colonne;
    if (col === undefined || !colonnesLibres(e, j).includes(col)) throw new ErreurRegle('Choisissez un emplacement libre de votre rangée de bâtiments.');
    payer(e, j, cout);
    const b = { uid: nouvelUid(e, 'b'), modele: m.id, proprietaire: j, colonne: col, niveau: 1 as const, pv: Number(m.pv), pvMax: Number(m.pv), carte, actifUtilise: false };
    e.batiments.push(b);
    evenements.push({ type: 'carte_jouee', joueur: j, carte, categorie: 'Bâtiment', batiment: b.uid });
  } else {
    payer(e, j, cout);
    e.joueurs[j].cimetiere.push(carte);
    evenements.push({ type: 'carte_jouee', joueur: j, carte, categorie: 'Sort' });
  }
  e.joueurs[j].main = main.filter((c) => c.uid !== uid);
  if (m.aDesEffets && m.categorie === 'Sort') evenements.push({ type: 'effet_non_implemente', joueur: j, source: carte.uid, modele: m.id });
  return evenements;
}

function ameliorer(e: Etat, j: IdJoueur, uid: string): Evenement[] {
  exigerPhase(e, 'jeu');
  const b = e.batiments.find((x) => x.uid === uid && x.proprietaire === j);
  if (!b) throw new ErreurRegle('Bâtiment introuvable.');
  if (b.niveau >= 3) throw new ErreurRegle('Ce bâtiment est déjà au niveau 3.');
  const niveau = (b.niveau + 1) as 2 | 3;
  payer(e, j, { dollars: e.options.coutAmelioration[niveau], faveurs: {} });
  b.niveau = niveau;
  return [{ type: 'amelioration', joueur: j, batiment: b.uid, niveau }];
}

// ---------------------------------------------------------------- déplacements et attaques

function pionDu(e: Etat, j: IdJoueur, uid: string): Pion {
  const p = e.pions.find((x) => x.uid === uid);
  if (!p || p.proprietaire !== j) throw new ErreurRegle('Pion introuvable ou adverse.');
  return p;
}

/** Raison pour laquelle un pion ne peut pas se déplacer maintenant, ou null. */
export function raisonNePeutPasBouger(e: Etat, p: Pion): string | null {
  if (e.phase !== 'combat') return "Les déplacements se font en phase de combat.";
  if (p.proprietaire !== e.joueurActif) return 'Pion adverse.';
  if (p.attaques > 0) return 'A déjà attaqué ce tour.';
  if (p.aBouge) return 'Déjà déplacé ce tour.';
  if (p.deplacement.cases === 0) return 'Immobile.';
  if (estImmobilise(e, p)) return 'Immobilisé par un pion Magnétique.';
  if (!aMotCle(p, 'Rapide') && e.pionsDeplaces.length >= e.options.deplacementsParTour) {
    return `${e.options.deplacementsParTour} pions déjà déplacés ce tour.`;
  }
  return null;
}

export function deplacementsPossibles(e: Etat, uid: string): Case[] {
  const p = e.pions.find((x) => x.uid === uid);
  return p && !raisonNePeutPasBouger(e, p) ? destinations(e, p) : [];
}

export function attaquesMax(p: Pion): number {
  return aMotCle(p, 'Double attaque') ? 2 : 1;
}

export function raisonNePeutPasAttaquer(e: Etat, p: Pion): string | null {
  if (e.phase !== 'combat') return 'Les attaques se font en phase de combat.';
  if (p.proprietaire !== e.joueurActif) return 'Pion adverse.';
  if (p.attaques >= attaquesMax(p)) return 'Plus d\'attaque disponible ce tour.';
  return null;
}

export function ciblesPossibles(e: Etat, uid: string): { pions: string[]; batiments: string[] } {
  const p = e.pions.find((x) => x.uid === uid);
  if (!p || raisonNePeutPasAttaquer(e, p)) return { pions: [], batiments: [] };
  return { pions: ciblesPions(e, p).map((q) => q.uid), batiments: ciblesBatiments(e, p).map((b) => b.uid) };
}

function deplacer(e: Etat, j: IdJoueur, uid: string, vers: Case): Evenement[] {
  exigerPhase(e, 'combat');
  const p = pionDu(e, j, uid);
  const raison = raisonNePeutPasBouger(e, p);
  if (raison) throw new ErreurRegle(raison);
  if (!destinations(e, p).some((c) => memeCase(c, vers))) throw new ErreurRegle('Case hors de portée de déplacement.');
  const de = { x: p.x, y: p.y };
  p.x = vers.x; p.y = vers.y; p.aBouge = true;
  if (!aMotCle(p, 'Rapide')) e.pionsDeplaces.push(p.uid);
  return [{ type: 'deplacement', pion: p.uid, de, vers: { ...vers } }];
}

function attaquer(e: Etat, j: IdJoueur, uid: string, cible: { pion: string } | { batiment: string }): Evenement[] {
  exigerPhase(e, 'combat');
  const p = pionDu(e, j, uid);
  const raison = raisonNePeutPasAttaquer(e, p);
  if (raison) throw new ErreurRegle(raison);
  const possibles = ciblesPossibles(e, uid);
  const valide = 'pion' in cible ? possibles.pions.includes(cible.pion) : possibles.batiments.includes(cible.batiment);
  if (!valide) throw new ErreurRegle('Cible hors de portée ou hors de la ligne de tir.');
  return resoudreAttaque(e, p, cible);
}

// ---------------------------------------------------------------- actifs

export function raisonNePeutPasActiver(e: Etat, source: string): string | null {
  if (e.phase !== 'actifs') return 'Les actifs se jouent en phase des actifs.';
  const p = e.pions.find((x) => x.uid === source);
  const b = e.batiments.find((x) => x.uid === source);
  if (p) {
    if (p.proprietaire !== e.joueurActif) return 'Pion adverse.';
    if (!MODELES.get(p.modele)?.aUnActif) return "Ce pion n'a pas d'actif.";
    if (p.attaques > 0) return 'Un pion qui a attaqué ce tour ne peut pas utiliser son actif.';
    if (p.actifUtilise) return 'Actif déjà utilisé ce tour.';
    return null;
  }
  if (b) {
    if (b.proprietaire !== e.joueurActif) return 'Bâtiment adverse.';
    if (!modele(b.modele).aUnActif) return "Ce bâtiment n'a pas d'actif.";
    if (b.actifUtilise) return 'Actif déjà utilisé ce tour.';
    return null;
  }
  return 'Source introuvable.';
}

function activer(e: Etat, j: IdJoueur, source: string): Evenement[] {
  const raison = raisonNePeutPasActiver(e, source);
  if (raison) throw new ErreurRegle(raison);
  const p = e.pions.find((x) => x.uid === source);
  const b = e.batiments.find((x) => x.uid === source);
  if (p) p.actifUtilise = true;
  if (b) b.actifUtilise = true;
  return [{ type: 'effet_non_implemente', joueur: j, source, modele: (p ?? b)!.modele }];
}

// ---------------------------------------------------------------- outils de test

/** Pose un pion sans carte ni coût (bac à sable, simulations, tests). Le modèle est une carte, un jeton ou « empereur ». */
export function poserPion(e: Etat, idModele: string, joueur: IdJoueur, c: Case, empereur: 'vrai' | 'faux' | null = null): Pion {
  let base: Pick<Pion, 'nom' | 'atk' | 'pv' | 'deplacement' | 'portee' | 'motsCles' | 'types' | 'largeur'>;
  if (idModele === 'empereur') {
    const o = e.options.empereur;
    base = { nom: 'Empereur', atk: o.atk, pv: o.pv, deplacement: lireMouvement(o.deplacement), portee: lireMouvement(o.portee), motsCles: [], types: ['Empereur'], largeur: 1 };
  } else if (JETONS.has(idModele)) {
    const t = JETONS.get(idModele)!;
    base = { nom: t.nom, atk: t.atk, pv: t.pv, deplacement: t.deplacement, portee: t.portee, motsCles: [], types: t.types, largeur: 1 };
  } else {
    const m = modele(idModele);
    base = { nom: m.nom, atk: Number(m.atk), pv: Number(m.pv), deplacement: m.deplacement, portee: m.portee, motsCles: [...m.motsCles], types: [...m.types], largeur: m.largeur };
  }
  const pion: Pion = {
    uid: nouvelUid(e, 'p'), modele: idModele, proprietaire: joueur, x: c.x, y: c.y, pvMax: base.pv,
    carte: null, empereur: idModele === 'empereur' ? (empereur ?? 'faux') : null, aBouge: false, attaques: 0, actifUtilise: false, ...base,
  };
  e.pions.push(pion);
  return pion;
}

