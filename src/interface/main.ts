// Page de jeu en ligne : chaque joueur, sur son ordinateur, voit sa vue filtrée et envoie ses intentions au serveur.
// Mode « sur cet écran » : pour essayer seul, le moteur tourne dans le navigateur et les deux camps jouent à tour de rôle.

import { JETONS, MODELES, NOMS_DECKS } from '../moteur/cartes.ts';
import { adversaire, casesDeploiement, casesDu, casesPortee, colonnesBatimentsAPortee, dansPlateau, dansZoneDeploiement, destinations, estDetruite, hauteur, LARGEUR, malInvocation, pionEn, TAILLE } from '../moteur/geometrie.ts';
import { capacitesDe, deplacementsMax, diviniteFaveur, tourAffiche } from '../moteur/derive.ts';
import {
  appliquer, casesDePose, ciblesPossibles, colonnesLibres, coutCapacite, coutCarte, coutDe, creerPartie, deplacementsPossibles, enPhase, joueurAttendu,
  cartesAPiocher, peutPayer, piocheARester, piocheAvantTout, raisonCarteInjouable, raisonNePeutPasActiver, raisonNePeutPasBouger,
} from '../moteur/partie.ts';
import type { Resolution } from '../moteur/partie.ts';
import { QUETES } from '../moteur/quetes.ts';
import { effetSpecial } from '../moteur/lexique.ts';
import { DECKS, ErreurRegle } from '../moteur/types.ts';
import type {
  Action, Batiment, Carte, Case, CibleModificateur, Deck, Decision, Etat, Evenement, IdJoueur, Modele, MotCle, OptionDecision,
  DeckConstruit, OptionsRegles, OrdreBacASable, Phase, Pion,
} from '../moteur/types.ts';
import { etatPourIndices, vuePour } from '../moteur/vue.ts';
import { candidats, casesDeRef } from '../moteur/selection.ts';
import type { Origine, Selecteur } from '../moteur/selection.ts';
import jetonsBruts from '../../data/cartes/jetons.json' with { type: 'json' };
import { bilanVide, compterBilan } from '../moteur/bilan.ts';
import type { Bilan } from '../moteur/bilan.ts';
import { REGLES_PAR_DEFAUT } from '../moteur/regles.ts';
import { choixDe, deckComplet, deckPourChoix, decksSeul, lignesDecksCompactes, listeDuChoix, modifierChoix, oublierChoixDecks, premierJouable, raisonChoix } from './choix-deck.ts';
import type { ChoixDeck } from './choix-deck.ts';
import { actionsLoupeDeck, deckEnConstruction, finirDecks, oublierDecks } from './mes-decks.ts';
import { maBoutique, partiesEnCours, possedees, retenirSeul, retenirSeulEnCours, seulDuCompte } from './ma-collection.ts';
import type { DonneesSeul, PointSeul } from './ma-collection.ts';
import { ajusterTextes, carteHtml, dosHtml, echapper, famillesCadre, ficheModele, fichePion, statsBase, texteEnrichi } from './carte.ts';
import { aDesVignettes, imagesEntieres, vignetteDe } from './illustrations.ts';
import { animerChangements, prendreInstantane } from './animations.ts';
import { garde, morpher } from './morph.ts';
import { decor2d } from './decor.ts';
import type { Instantane } from './animations.ts';
import { iconeDivinite, iconeQuete, MARQUE_FLEUR, MARQUE_INFECTION, MARQUE_PIEGE, voileCendre, iconeRessource, imageDeFond, installerDessins, mesuresPlateau, pastille, PARCHEMIN_CLAIR, plateauSvg } from './dessin.ts';
import { BAISSE, couleurAtk, couleurPv, familleEmpereur, jetonBatiment, jetonEmpereur, jetonPion, nomCourt, type Cote } from './jetons.ts';
import { actualiserBoutique, actualiserParties, compteActuel, comptesDisponibles, demarrerComptes, sessionPerdue } from './compte.ts';
import { brancherAmis, oublierAmis } from './amis.ts';
import type { BranchementAmis } from './amis.ts';
import { oublierBoutique, toucheBoutique } from './boutique.ts';
import { allerA, apresRenduEcran, oublierTables, clicEcran, ecranCourant, reglagesAmi, rendreEcran, rendreFinDePartie, rendreLivret, rendrePanneauOptions, rendreSalon, saisieEcran, soumissionEcran } from './ecrans.ts';
import type { ContexteEcrans, DonneesFin, DonneesSalon, Ecran } from './ecrans.ts';
import { marquerAnimations, reglages, regler } from './options.ts';
import { contexteAudio, jouerSonPaquet, paquetQuiExplose } from './paquet.ts';
import { appliquerZoom, cacherInfobulle, changerZoom, installerInfobulles, tailleZoomee } from './zoom.ts';
import type { EtatActif, Famille, OptionsCarte } from './carte.ts';
import type { Vue, VuePion, VueQuete } from '../moteur/vue.ts';
import type { LigneChat, Message } from '../serveur/parties.ts';
import { brancherMiseEnRelation, oublierFile, ouvrirProfil, quitterFile } from './mise-en-relation.ts';
import { brancherOrdinateur, oublierOrdinateur } from './ordinateur.ts';
import { REGLES_EN_LIGNE } from '../moteur/en-ligne.ts';
import { NOMS_NIVEAUX } from '../ia/niveaux.ts';
import { jouerMusique } from './musique.ts';
import { lancerArrivee, lancerRetour, sousDeck } from './arrivee.ts';
import type { DonneesArrivee, FinTutoriel, JoueurArrivee, JoueurFin } from './arrivee.ts';
import { installerSceneMenu } from './scene-menu.ts';
import { installerPleinEcran } from './plein-ecran.ts';
import { figerChargement, fondreChargement, htmlChargement } from './chargement.ts';

// ---------------------------------------------------------------- état de la page

/**
 * `local` : partie sur cet écran, sans serveur ; `joueur` suit alors le joueur actif. `pilote` : partie pilotée sur cet
 * écran (tutoriel), toujours vue du joueur 0, l'adversaire joué par le pilote (voir « partie pilotée »).
 */
interface Session { code: string; jeton: string | null; joueur: IdJoueur | null; local?: boolean; pilote?: boolean }

type Selection =
  | { type: 'carte'; uid: string }
  | { type: 'pion'; uid: string }
  | { type: 'batiment'; uid: string }
  | null;

let session: Session | null = null;
let message: Message | null = null;
let selection: Selection = null;
let placementVrai: Case | null = null;
let aDefausser = new Set<string>();
let valeurX = 0;
let source: EventSource | null = null;
/** État complet de la partie sur cet écran (mode local uniquement). */
let etatLocal: Etat | null = null;
/** Lieu du plateau figé au moment d'un événement : une case (et la largeur du pion) ou une niche de bâtiment. */
type Lieu = { x: number; y: number; l?: number } | { joueur: IdJoueur; colonne: number };
type GenreTrait = 'deplacement' | 'attaque' | 'effet' | 'soin';
interface RefCarte { modele: string; uid?: string }
/** Une ligne du journal, avec de quoi la montrer au survol : les cartes en jeu, les flèches et les marques sur le plateau. */
interface LigneJournal {
  texte: string;
  tour?: boolean;
  cartes?: RefCarte[];
  traits?: { de: Lieu; vers: Lieu; genre: GenreTrait }[];
  marques?: { ou: Lieu; genre: GenreTrait | 'mort' }[];
}
const journal: LigneJournal[] = [];
/** Ce qu'on sait de chaque pion et bâtiment vu pendant la partie : son modèle, son dernier lieu, son dernier état. */
const modelesVus = new Map<string, string>();
const lieuxVus = new Map<string, Lieu>();
const pionsVus = new Map<string, VuePion>();
/** Bac à sable : réglages du panneau, et pose en cours (clic sur une case ou un emplacement). */
const bac = { modele: '', pour: 0 as IdJoueur, arrivee: true, quantite: 1, pv: 1 };
let bacPose = false;
let bacOuvert = false;
let journalOuvert = false;
const noms = new Map<string, string>();
/** Salon d'attente affiché au créateur d'une partie en ligne, jusqu'à ce qu'il la lance. */
let salonOuvert = false;
/** Reprise d'un siège mémorisé : rouvrir le salon si la partie n'a pas encore commencé. */
let salonAuRetour = false;
/** Panneau ouvert par-dessus la partie : règles, options, ou liste de cartes (cimetière, main révélée). */
let panneau: { genre: 'regles' } | { genre: 'options' } | { genre: 'quetes' } | { genre: 'cimetiere' | 'main'; joueur: IdJoueur } | null = null;
/** Bilan de la partie sur cet écran (en ligne, le serveur l'envoie). */
let bilanLocal: Bilan = bilanVide();
/** Début du tour en cours, pour le chrono affiché (le temps écoulé ne force pas la fin du tour). */
let chrono = { cle: '', debut: Date.now() };
/** Chrono imposé d'une partie trouvée (étape 7) : fin (heure de cette page) et limite donnés par le serveur. */
let chronoImpose: { fin: number; limite: number; joueur: IdJoueur; genre: string; adverse: boolean } | null = null;
/** Discussion de la partie en ligne (étape 7) : lignes reçues, onglet de la colonne de gauche, brouillon, messages non lus. */
const discussion: LigneChat[] = [];
let ongletGauche: 'actions' | 'discussion' = 'actions';
let brouillon = '';
let nonLus = 0;
/** Messages de l'adversaire masqués (bouton du panneau de discussion), le temps de la partie. */
let discussionCoupee = false;
/** « Abandonner » cliqué une première fois : le second clic confirme. */
let abandonAConfirmer = false;

/** Deck de chaque jeton (data/cartes/jetons.json), pour la bordure de son pion. */
const FAMILLES_JETONS = new Map<string, Famille>((jetonsBruts as { id: string; deck: string }[])
  .map((j) => [j.id, (Object.entries(NOMS_DECKS).find(([, nom]) => nom === j.deck)?.[0] ?? 'universelles') as Famille]));

const app = document.getElementById('app')!;
const notification = document.getElementById('notification')!;

// ---------------------------------------------------------------- outils

const COLONNES = 'ABCDEFGH';
const nomCase = (c: Case) => `${COLONNES[c.x]}${c.y + 1}`;
const autre = (j: IdJoueur): IdJoueur => (j === 0 ? 1 : 0);

const LIBELLES_PHASES: Record<Phase, string> = {
  placement: 'placement des Empereurs', pioche_depart: 'main de départ', pioche: 'pioche', production: 'production',
  jeu: 'jeu des cartes', combat: 'déplacements et attaques', actifs: 'actifs', defausse: 'défausse', terminee: 'partie terminée',
};

function nomJoueur(j: IdJoueur, majuscule = true): string {
  if (session?.local) return `${majuscule ? 'Joueur' : 'le joueur'} ${j + 1}`;
  if (session?.joueur === null || session?.joueur === undefined) return `Joueur ${j + 1}`;
  if (j === session.joueur) return majuscule ? 'Vous' : 'vous';
  return majuscule ? "L'adversaire" : "l'adversaire";
}

/** Sujet et verbe accordés : « Vous gardez » ou « L'adversaire garde ». */
function sujet(j: IdJoueur, troisieme: string, deuxieme: string): string {
  return session?.joueur === j && !session.local ? `Vous ${deuxieme}` : `${nomJoueur(j)} ${troisieme}`;
}

const nomQuete = (id: string): string => QUETES.get(id)?.nom ?? 'une quête';

/** ATK, PV et mots-clés des Empereurs d'un joueur : ceux de sa carte Empereur (ou des règles, si elles en imposent). */
function statsEmpereur(v: Vue, j: IdJoueur): { atk: number | string | null; pv: number | string | null; motsCles: MotCle[] } {
  const o = v.options.empereur;
  const m = MODELES.get(v.construits.empereurs?.[j] ?? '');
  return o ? { atk: o.atk, pv: o.pv, motsCles: [] } : { atk: m?.atk ?? 1, pv: m?.pv ?? 10, motsCles: m?.motsCles ?? [] };
}

/** Eraserias : le joueur n'a pas de Faux-Empereur, il ne place que son vrai Empereur (brique sans_faux_empereur). */
function seulEmpereur(v: Vue, j: IdJoueur): boolean {
  return !!MODELES.get(v.construits.empereurs?.[j] ?? '')?.capacites.some((c) => c.effets.some((b) => b.brique === 'sans_faux_empereur'));
}

function nomModele(id: string): string {
  if (id === 'empereur') return 'Empereur';
  return MODELES.get(id)?.nom ?? JETONS.get(id)?.nom ?? 'une carte';
}



function notifier(texte: string): void {
  notification.textContent = texte;
  notification.classList.add('visible');
  clearTimeout((notifier as unknown as { t?: number }).t);
  (notifier as unknown as { t?: number }).t = window.setTimeout(() => notification.classList.remove('visible'), 4000);
}

// ---------------------------------------------------------------- réseau

async function requete<T>(chemin: string, corps: unknown = {}): Promise<T> {
  const r = await fetch(chemin, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
  const donnees = await r.json().catch(() => ({}));
  // Session close (expirée, ou fermée depuis un autre appareil) : retour à la connexion, hors d'une partie en cours.
  if (r.status === 401 && !session) sessionPerdue();
  if (!r.ok) throw new Error(donnees.erreur ?? `Erreur ${r.status}`);
  return donnees as T;
}

/** Le siège du compte dans cette partie, s'il en a un (liste des parties du compte, GET /api/parties). */
function retrouver(code: string): Session | null {
  const p = partiesEnCours().find((x) => x.code === code);
  return p ? { code, jeton: p.jeton, joueur: p.joueur } : null;
}

/** Lecture sur le serveur (GET), avec la même gestion des erreurs que requete. */
async function lire<T>(chemin: string): Promise<T> {
  const r = await fetch(chemin);
  const donnees = await r.json().catch(() => ({}));
  if (r.status === 401) sessionPerdue();
  if (!r.ok) throw new Error(donnees.erreur ?? `Erreur ${r.status}`);
  return donnees as T;
}

function connecter(s: Session): void {
  if (session?.code !== s.code) { discussion.length = 0; nonLus = 0; brouillon = ''; ongletGauche = 'actions'; discussionCoupee = false; chronoImpose = null; }
  abandonAConfirmer = false;
  session = s;
  bac.pour = s.joueur ?? 0;
  bacPose = false;
  history.replaceState(null, '', `?partie=${s.code}`);
  source?.close();
  source = new EventSource(`/api/parties/${s.code}/flux${s.jeton ? `?jeton=${s.jeton}` : ''}`);
  viderFileMessages();
  source.onmessage = (ev) => recevoirEnFile(JSON.parse(ev.data));
  source.onerror = () => { if (message) rendre(); void verifierPartie(s); };
  rendre();
}

/** Action sans le champ joueur : le serveur le déduit du jeton. */
type Intention = Action extends infer A ? (A extends Action ? Omit<A, 'joueur'> : never) : never;

/** Envoie une intention ; répond faux si elle est refusée (le refus est affiché). */
async function envoyer(action: Intention): Promise<boolean> {
  if (visee) {
    if (action.type === 'choisir') return validerVisee(action.option);
    annulerVisee(false);
  }
  if (session?.pilote) return envoyerPilote(action);
  if (session?.local) return envoyerLocal(action);
  if (!session?.jeton) return false;
  try {
    await requete(`/api/parties/${session.code}/actions`, { jeton: session.jeton, action: { ...action, joueur: session.joueur } });
    return true;
  } catch (err) {
    notifier((err as Error).message);
    return false;
  }
}

function noterNoms(pions: { uid: string; nom: string }[], batiments: Batiment[]): void {
  for (const p of pions) noms.set(p.uid, p.nom);
  for (const b of batiments) noms.set(b.uid, nomModele(b.modele));
}

/** Ce qu'il faut d'un pion ou d'un bâtiment pour le situer sur le plateau. */
interface Situes {
  pions: { uid: string; modele: string; x: number; y: number; largeur: number; passager?: { uid: string; modele: string } | null }[];
  batiments: { uid: string; modele: string; proprietaire: IdJoueur; colonne: number }[];
}

function noterLieux(s: Situes): void {
  for (const p of s.pions) {
    modelesVus.set(p.uid, p.modele);
    lieuxVus.set(p.uid, { x: p.x, y: p.y, l: p.largeur });
    if (p.passager) { modelesVus.set(p.passager.uid, p.passager.modele); lieuxVus.set(p.passager.uid, { x: p.x, y: p.y, l: p.largeur }); }
  }
  for (const b of s.batiments) {
    modelesVus.set(b.uid, b.modele);
    lieuxVus.set(b.uid, { joueur: b.proprietaire, colonne: b.colonne });
  }
}

/** Carte ou pouvoir en cours de résolution : la source des soins, bonus, malus et dégâts d'effet qui suivent. */
let contexteJournal: (RefCarte & { lieu?: Lieu }) | null = null;

/**
 * Ajoute les événements au journal. `apres` : le plateau après ces événements, pour situer ce qui vient d'y arriver ;
 * absent quand on reconstruit un journal ancien (rechargement), où seuls les lieux portés par les événements sont sûrs.
 */
function noterEvenements(evenements: Evenement[], apres?: Situes): void {
  const lieu = (uid: string | null | undefined): Lieu | undefined => {
    if (!uid) return undefined;
    const connu = lieuxVus.get(uid);
    if (connu) return connu;
    const p = apres?.pions.find((q) => q.uid === uid || q.passager?.uid === uid);
    if (p) return { x: p.x, y: p.y, l: p.largeur };
    const b = apres?.batiments.find((q) => q.uid === uid);
    return b ? { joueur: b.proprietaire, colonne: b.colonne } : undefined;
  };
  const modele = (uid: string): string | undefined => modelesVus.get(uid)
    ?? apres?.pions.find((q) => q.uid === uid)?.modele ?? apres?.batiments.find((q) => q.uid === uid)?.modele;
  const ref = (uid: string | null | undefined): RefCarte[] => {
    const m = uid ? modele(uid) : undefined;
    return m ? [{ modele: m, uid: uid! }] : [];
  };
  const carte = (id: string): RefCarte[] => (id && id !== '?' && (MODELES.has(id) || JETONS.has(id)) ? [{ modele: id }] : []);
  const largeurDe = (uid: string): number => { const l = lieuxVus.get(uid); return l && 'x' in l ? l.l ?? 1 : 1; };

  for (const ev of evenements) {
    const ligne: LigneJournal = { texte: '' };
    const cartes: RefCarte[] = [];
    const traits: NonNullable<LigneJournal['traits']> = [];
    const marques: NonNullable<LigneJournal['marques']> = [];
    const ctx = contexteJournal;
    /** Effet du pouvoir en cours sur une cible : la carte source, la cible, et une flèche de l'une à l'autre. */
    const effetSur = (cible: string, genre: GenreTrait) => {
      const vers = lieu(cible);
      if (ctx && ctx.uid !== cible) cartes.push({ modele: ctx.modele, uid: ctx.uid });
      cartes.push(...ref(cible));
      if (ctx?.lieu && vers && ctx.uid !== cible) traits.push({ de: ctx.lieu, vers, genre });
      else if (vers) marques.push({ ou: vers, genre });
    };
    switch (ev.type) {
      case 'debut_tour': contexteJournal = null; break;
      case 'carte_jouee': {
        const uid = ev.pion ?? ev.batiment;
        const ou = lieu(uid);
        cartes.push({ modele: ev.carte.modele, uid });
        if (ou) marques.push({ ou, genre: 'effet' });
        contexteJournal = { modele: ev.carte.modele, uid, lieu: ou };
        break;
      }
      case 'quete_avancee': cartes.push(...carte(ev.modele)); break;
      case 'quete_terminee': for (const c of ev.cartes) cartes.push(...carte(c.modele)); break;
      case 'capacite': {
        const ou = lieu(ev.source);
        cartes.push({ modele: ev.modele, uid: ev.source ?? undefined });
        if (ou) marques.push({ ou, genre: 'effet' });
        contexteJournal = { modele: ev.modele, uid: ev.source ?? undefined, lieu: ou };
        break;
      }
      case 'attaque': {
        const cible = 'pion' in ev.cible ? ev.cible.pion : ev.cible.batiment;
        const de = lieu(ev.pion), vers = lieu(cible);
        cartes.push(...ref(ev.pion), ...ref(cible));
        if (de && vers) traits.push({ de, vers, genre: 'attaque' });
        contexteJournal = { modele: modele(ev.pion) ?? '', uid: ev.pion, lieu: de };
        break;
      }
      case 'degats': {
        const vers = lieu(ev.victime);
        const source = modele(ev.source) ? ev.source : ctx?.uid;
        const de = ev.raison === 'infection' || ev.raison === 'piege' || ev.raison === 'fatigue' ? undefined : lieu(source) ?? ctx?.lieu;
        if (source && source !== ev.victime) cartes.push(...ref(source));
        else if (ctx && !source && (ev.raison === 'effet' || ev.raison === 'poussee')) cartes.push({ modele: ctx.modele });
        cartes.push(...ref(ev.victime));
        if (de && vers && source !== ev.victime) traits.push({ de, vers, genre: 'attaque' });
        else if (vers) marques.push({ ou: vers, genre: 'attaque' });
        break;
      }
      case 'soin': effetSur(ev.cible, 'soin'); break;
      case 'perte_pv': if (ev.raison === 'infection') { cartes.push(...ref(ev.cible)); const ou = lieu(ev.cible); if (ou) marques.push({ ou, genre: 'attaque' }); } else effetSur(ev.cible, 'attaque'); break;
      case 'stats': effetSur(ev.cible, (ev.atk ?? 0) < 0 || (ev.pv ?? 0) < 0 || (ev.deplacement ?? 0) < 0 || (ev.portee ?? 0) < 0 ? 'attaque' : 'effet'); break;
      case 'mot_cle': effetSur(ev.cible, ev.retire ? 'attaque' : 'effet'); break;
      case 'types': effetSur(ev.cible, 'effet'); break;
      case 'deplacement': case 'deplacement_force': {
        const l = largeurDe(ev.pion);
        if (ev.type === 'deplacement_force' && ctx && ctx.uid !== ev.pion) cartes.push({ modele: ctx.modele, uid: ctx.uid });
        cartes.push(...ref(ev.pion));
        traits.push({ de: { ...ev.de, l }, vers: { ...ev.vers, l }, genre: 'deplacement' });
        lieuxVus.set(ev.pion, { ...ev.vers, l });
        break;
      }
      case 'echange_position': {
        const a = lieu(ev.a), b = lieu(ev.b);
        cartes.push(...ref(ev.a), ...ref(ev.b));
        if (a && b) {
          traits.push({ de: a, vers: b, genre: 'deplacement' }, { de: b, vers: a, genre: 'deplacement' });
          lieuxVus.set(ev.a, b); lieuxVus.set(ev.b, a);
        }
        break;
      }
      case 'invocation': {
        const ou: Lieu = { ...ev.case };
        modelesVus.set(ev.pion, ev.modele);
        lieuxVus.set(ev.pion, ou);
        if (ctx) cartes.push({ modele: ctx.modele, uid: ctx.uid });
        cartes.push({ modele: ev.modele, uid: ev.pion });
        if (ctx?.lieu) traits.push({ de: ctx.lieu, vers: ou, genre: 'effet' });
        else marques.push({ ou, genre: 'effet' });
        break;
      }
      case 'elimination': {
        const ou = lieu(ev.victime);
        cartes.push({ modele: ev.modele, uid: ev.victime });
        if (ou) marques.push({ ou, genre: 'mort' });
        break;
      }
      case 'infection': case 'desinfection':
        if (ctx) cartes.push({ modele: ctx.modele, uid: ctx.uid });
        for (const c of ev.cases) marques.push({ ou: { ...c }, genre: ev.type === 'infection' ? 'attaque' : 'soin' });
        break;
      case 'piege_pose':
        if (ctx) cartes.push({ modele: ctx.modele, uid: ctx.uid });
        if (ev.case) marques.push({ ou: { ...ev.case }, genre: 'effet' });
        break;
      case 'piege_declenche': cartes.push(...ref(ev.pion)); marques.push({ ou: { ...ev.case }, genre: 'attaque' }); break;
      case 'piege_deplace':
        if (ev.de && ev.vers) traits.push({ de: { ...ev.de }, vers: { ...ev.vers }, genre: 'deplacement' });
        break;
      case 'case_detruite': {
        const de = lieu(ev.pion);
        cartes.push(...ref(ev.pion));
        if (de) traits.push({ de, vers: { ...ev.case }, genre: 'attaque' });
        else marques.push({ ou: { ...ev.case }, genre: 'attaque' });
        break;
      }
      case 'rail_pose':
        if (ctx) cartes.push({ modele: ctx.modele, uid: ctx.uid });
        for (const c of ev.cases) marques.push({ ou: { ...c }, genre: 'effet' });
        break;
      case 'amelioration': case 'eveil': {
        const ou = lieu(ev.batiment);
        cartes.push(...ref(ev.batiment));
        if (ou) marques.push({ ou, genre: 'effet' });
        break;
      }
      case 'abri': {
        const de = lieu(ev.pion), vers = lieu(ev.tour);
        cartes.push(...ref(ev.pion), ...ref(ev.tour));
        if (vers) marques.push({ ou: vers, genre: 'effet' });
        if (ev.entre && vers) lieuxVus.set(ev.pion, vers);
        else if (!ev.entre && de) lieuxVus.delete(ev.pion);
        break;
      }
      case 'empereur_revele': { const ou = lieu(ev.pion); cartes.push(...ref(ev.pion)); if (ou) marques.push({ ou, genre: 'effet' }); break; }
      case 'gain': if (ev.source) { cartes.push(...ref(ev.source)); const ou = lieu(ev.source); if (ou) marques.push({ ou, genre: 'effet' }); } break;
      case 'carte_gardee': case 'pioche_effet': case 'carte_reprise': case 'carte_detruite': cartes.push(...carte(ev.carte.modele)); break;
      case 'choix': case 'sans_cible': case 'effet_non_implemente': case 'sans_effet_utile': case 'modificateur': cartes.push(...carte(ev.modele)); break;
      case 'defausse': for (const c of ev.cartes.slice(0, 3)) cartes.push(...carte(c.modele)); break;
      case 'echange_cartes': cartes.push(...carte(ev.donnee.modele), ...carte(ev.recue.modele)); break;
      default: break;
    }
    const texte = decrire(ev);
    if (!texte) continue;
    ligne.texte = texte;
    if (ev.type === 'debut_tour') ligne.tour = true;
    // Une même carte n'est montrée qu'une fois ; trois cartes au plus (source, puis cibles).
    const vues = new Set<string>();
    const uniques = cartes.filter((c) => { const k = c.uid ?? c.modele; if (!c.modele || vues.has(k)) return false; vues.add(k); return true; }).slice(0, 3);
    if (uniques.length) ligne.cartes = uniques;
    if (traits.length) ligne.traits = traits;
    if (marques.length) ligne.marques = marques;
    journal.push(ligne);
  }
  if (journal.length > 300) journal.splice(0, journal.length - 300);
}

/**
 * Messages du serveur en attente : une action de l'adversaire (ou de l'Ordinateur) arrive souvent avant que la
 * précédente ait fini de s'animer. Elle attend son tour, pour que chaque geste se voie en entier (demande de Julian du
 * 15/12/2026 : « les animations que notre adversaire fait sont trop rapides »).
 */
const fileMessages: Message[] = [];
let occupeJusqua = 0;
let minuterieFile: ReturnType<typeof setTimeout> | undefined;

function recevoirEnFile(m: Message): void {
  // Partie supprimée par son créateur depuis le salon (« Retour ») : on revient au menu.
  if (m.fermee) { quitterPartie(); notifier('Le créateur a quitté la partie : elle n\'existe plus.'); return; }
  if (m.initial) viderFileMessages();
  fileMessages.push(m);
  traiterFileMessages();
}

function viderFileMessages(): void {
  visee = null;
  choixDiffere = null;
  fileMessages.length = 0;
  occupeJusqua = 0;
  clearTimeout(minuterieFile);
}

function traiterFileMessages(): void {
  clearTimeout(minuterieFile);
  while (fileMessages.length) {
    const reste = occupeJusqua - performance.now();
    if (reste > 0) { minuterieFile = setTimeout(traiterFileMessages, reste); return; }
    recevoir(fileMessages.shift()!);
  }
}

function recevoir(m: Message): void {
  if (visee) {
    // Un message sans action (discussion, chrono) garde la visée ; une action la fait tomber.
    if (!m.initial && !m.vue.decision && m.vue.nombreActions === visee.nombreActions) { visee.reel = m; m = avecVisee(m, visee.decision); }
    else visee = null;
  }
  rejouerChoixDiffere(m);
  chronoImpose = m.chrono ? { fin: Date.now() + m.chrono.restant, limite: m.chrono.limite, joueur: m.chrono.joueur, genre: m.chrono.genre, adverse: m.chrono.adverse } : null;
  recevoirDiscussion(m);
  if (m.initial) {
    if (salonAuRetour && m.vue.nombreActions === 0 && !m.vue.resultat && !m.trouvee && !m.ordinateur) salonOuvert = true;
    salonAuRetour = false;
    journal.length = 0;
    oublierLieux();
    for (const [uid, nom] of Object.entries(m.noms ?? {})) noms.set(uid, nom);
  }
  noterNoms(m.vue.pions, m.vue.batiments);
  noterEvenements(m.evenements, m.initial ? undefined : m.vue);
  noterLieux(m.vue);
  for (const p of m.vue.pions) pionsVus.set(p.uid, p);
  if (loupe.dataset.agit && !m.initial) fermerLoupe();
  if (m.revanche && m.revanche !== message?.revanche && m.vue.resultat) notifier('Une revanche est proposée : cliquez « Revanche » pour la rejoindre.');
  const cleTour = `${m.code}:${m.vue.tour}:${m.vue.joueurActif}`;
  if (chrono.cle !== cleTour) chrono = { cle: cleTour, debut: Date.now() };
  const morts = m.initial ? [] : saisirMorts(m.evenements);
  const precedent = message?.vue;
  const avant: Instantane | null = m.initial || !precedent ? null : prendreInstantane(app, precedent, pointDeVueRendu);
  if (avant) reprendreDepot(avant, m.evenements);
  message = m;
  if (precedent && (precedent.phase !== m.vue.phase || precedent.joueurActif !== m.vue.joueurActif)) {
    selection = selection?.type === 'pion' || selection?.type === 'batiment' ? selection : null;
  }
  if (m.vue.phase !== 'defausse') aDefausser = new Set();
  if (m.vue.phase !== 'placement') placementVrai = null;
  if (selection?.type === 'carte' && !m.vue.main.some((c) => c.uid === selection!.uid)) selection = null;
  if (selection?.type === 'pion' && !pionVue(m.vue, selection.uid)) selection = null;
  if (selection?.type === 'batiment' && !m.vue.batiments.some((b) => b.uid === selection!.uid)) selection = null;
  // La bulle des actifs d'un pion ou d'un bâtiment qui a disparu (mort, rendu en main) : ses boutons ne visaient plus rien.
  if (bulleDe && !(bulleDe.type === 'pion' ? m.vue.pions : m.vue.batiments).some((x) => x.uid === bulleDe!.uid)) fermerBulle();
  rendre();
  retirerDepot();
  // Ce que fait l'adversaire se joue plus lentement (en partie sur cet écran, chacun joue ses propres actions).
  outilsAnimation.ralenti = !session?.local && (session?.joueur === null || session?.joueur === undefined || m.vue.joueurActif !== session.joueur);
  outilsAnimation.vitesse = reglages().vitesseAnimations;
  const delaiMorts = avant ? animerChangements(app, avant, m.vue, m.evenements, pointDeVueRendu, outilsAnimation) : 0;
  animerMorts(morts, delaiMorts);
  // Le message suivant attend la fin de ce que fait l'adversaire, plus une courte pause entre deux de ses actions.
  if (avant && outilsAnimation.ralenti && m.evenements.length) occupeJusqua = performance.now() + (outilsAnimation.duree ?? 0) + 350;
}

/** Point de vue du dernier rendu : en partie sur cet écran, il change avec le joueur actif. */
let pointDeVueRendu: IdJoueur | null = null;

const outilsAnimation = {
  ralenti: false,
  duree: 0,
  vitesse: 1,
  /** Cartes posées en les glissant : leur jeton est déjà sur sa case, la carte ne vole pas de la main au plateau. */
  posees: new Set<string>(),
  legendeDetruite: (j: IdJoueur) => `Main pleine · carte détruite (${echapper(nomJoueur(j, false))})`,
  legende: (j: IdJoueur, categorie: string) => `${echapper(nomJoueur(j))} joue ${categorie === 'Sort' ? 'un sort' : categorie === 'Bâtiment' ? 'un bâtiment' : 'un pion'}`,
  carteHtml: (c: Carte) => {
    const m = MODELES.get(c.modele);
    return m ? carteHtml(ficheModele(m), { largeur: '150px' }) : null;
  },
  quete: (id: string, terminee: boolean) => (QUETES.has(id) ? `<small>${terminee ? 'Quête accomplie' : 'Une quête apparaît'}</small>${echapper(nomQuete(id))}` : null),
  banniere: (j: IdJoueur, tourMoteur: number) => {
    const moi = session?.joueur ?? null;
    const tour = tourAffiche(tourMoteur);
    if (session?.local) return `Tour ${tour} · Joueur ${j + 1}`;
    if (moi === null) return `Tour ${tour} · ${nomJoueur(j)}`;
    return j === moi ? `Tour ${tour} · À vous de jouer` : `Tour ${tour} · Tour de l'adversaire`;
  },
};

// ---------------------------------------------------------------- mort d'un pion : son et animation

interface Mort { html: string; rect: DOMRect; batiment: boolean }

/** Avant le rendu : forme et place à l'écran des pions et bâtiments éliminés, pour les faire mourir sur place. */
function saisirMorts(evenements: Evenement[]): Mort[] {
  const morts: Mort[] = [];
  for (const ev of evenements) {
    if (ev.type !== 'elimination') continue;
    const el = app.querySelector<HTMLElement>(`.pion[data-uid="${ev.victime}"], .emplacement[data-uid="${ev.victime}"]`);
    if (!el) continue;
    // Avec les effets 3D, le dessin du jeton est invisible dans la page (sa face est dans la scène) : la copie qui se
    // brise le montre.
    const copie = el.cloneNode(true) as HTMLElement;
    copie.querySelector<SVGElement>('svg.jeton')?.style.removeProperty('opacity');
    morts.push({ html: copie.innerHTML, rect: el.getBoundingClientRect(), batiment: el.classList.contains('emplacement') });
  }
  return morts;
}

const ECLATS = 10;

/** Le pion tremble, rougit, se brise en éclats et s'efface ; un crâne s'élève. */
function animerMorts(morts: Mort[], delai = 0): void {
  if (!morts.length || reglages().vitesseAnimations === 0) return;
  setTimeout(jouerSonMort, delai);
  for (const m of morts) {
    const f = document.createElement('div');
    f.className = `mort${m.batiment ? ' batiment' : ''}`;
    f.style.setProperty('--delai', `${delai}ms`);
    Object.assign(f.style, { left: `${m.rect.left}px`, top: `${m.rect.top}px`, width: `${m.rect.width}px`, height: `${m.rect.height}px` });
    const eclats = Array.from({ length: ECLATS }, (_, i) => {
      const angle = (i / ECLATS) * 2 * Math.PI + Math.random() * 0.5;
      const distance = 0.8 + Math.random() * 0.9;
      return `<i class="eclat" style="--dx:${(Math.cos(angle) * distance).toFixed(2)};--dy:${(Math.sin(angle) * distance).toFixed(2)};--r:${Math.round(Math.random() * 540 - 270)}deg"></i>`;
    }).join('');
    f.innerHTML = `<div class="corps-mort">${m.html}</div>${eclats}<span class="crane">${iconeDivinite('khim_tay', PARCHEMIN_CLAIR, '#1e1712', 'crane-dessin')}</span>`;
    document.body.appendChild(f);
    setTimeout(() => f.remove(), 1700 + delai);
  }
}


/** Bruit de mort, synthétisé (aucun fichier son) : craquement qui s'étouffe et grondement grave qui descend. */
function jouerSonMort(): void {
  if (!reglages().son) return;
  try {
    const a = contexteAudio();
    if (a.state === 'suspended') void a.resume();
    const t = a.currentTime;
    const duree = 0.55;
    const tampon = a.createBuffer(1, Math.floor(a.sampleRate * duree), a.sampleRate);
    const donnees = tampon.getChannelData(0);
    for (let i = 0; i < donnees.length; i++) donnees[i] = (Math.random() * 2 - 1) * (1 - i / donnees.length) ** 3;
    const bruit = a.createBufferSource();
    bruit.buffer = tampon;
    const filtre = a.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.frequency.setValueAtTime(3200, t);
    filtre.frequency.exponentialRampToValueAtTime(180, t + duree);
    const volumeBruit = a.createGain();
    volumeBruit.gain.setValueAtTime(0.45, t);
    volumeBruit.gain.exponentialRampToValueAtTime(0.001, t + duree);
    bruit.connect(filtre).connect(volumeBruit).connect(a.destination);
    bruit.start(t);
    const grave = a.createOscillator();
    grave.type = 'sawtooth';
    grave.frequency.setValueAtTime(190, t);
    grave.frequency.exponentialRampToValueAtTime(38, t + 0.7);
    const sourdine = a.createBiquadFilter();
    sourdine.type = 'lowpass';
    sourdine.frequency.value = 700;
    const volumeGrave = a.createGain();
    volumeGrave.gain.setValueAtTime(0.0001, t);
    volumeGrave.gain.exponentialRampToValueAtTime(0.3, t + 0.02);
    volumeGrave.gain.exponentialRampToValueAtTime(0.001, t + 0.75);
    grave.connect(sourdine).connect(volumeGrave).connect(a.destination);
    grave.start(t);
    grave.stop(t + 0.8);
  } catch {
    // Pas de son possible dans ce navigateur : l'animation suffit.
  }
}

// ---------------------------------------------------------------- partie sur cet écran

// La partie « Jouer seul » en cours est gardée sur le compte du joueur (POST /api/seul/en-cours), pas dans le
// navigateur : elle se reprend depuis n'importe quel appareil. Elle est envoyée un instant après chaque action.
interface SauvegardeLocale { graine: number; options: Partial<OptionsRegles>; actions: Action[] }

function sauvegardeLocale(): SauvegardeLocale | null {
  return seulDuCompte().enCours as SauvegardeLocale | null;
}

let minuterieSeul: number | undefined;
let seulAEnvoyer = false;
/** Garde la partie « Jouer seul » sur le compte (null : plus de partie en cours). */
function ecrireSeul(d: SauvegardeLocale | null, tout = false): void {
  retenirSeulEnCours(d as DonneesSeul | null);
  seulAEnvoyer = true;
  clearTimeout(minuterieSeul);
  minuterieSeul = window.setTimeout(envoyerSeul, tout ? 0 : 800);
}
function envoyerSeul(): void {
  if (!seulAEnvoyer) return;
  seulAEnvoyer = false;
  clearTimeout(minuterieSeul);
  requete('/api/seul/en-cours', { donnees: seulDuCompte().enCours }).catch((err) => notifier(`Partie non enregistrée sur votre compte : ${(err as Error).message}`));
}
// Fermeture de la page : ce qui attend part tout de suite.
addEventListener('pagehide', () => {
  if (!seulAEnvoyer) return;
  seulAEnvoyer = false;
  navigator.sendBeacon?.('/api/seul/en-cours', new Blob([JSON.stringify({ donnees: seulDuCompte().enCours })], { type: 'application/json' }));
});

/** Message identique à celui du serveur, vu par le joueur qui doit agir (le vrai Empereur adverse reste caché). */
function messageLocal(e: Etat, evenements: Evenement[]): Message {
  return { vue: vuePour(e, joueurAttendu(e)), evenements, sieges: [true, true], connectes: [true, true], code: 'LOCAL', bilan: bilanLocal, pseudos: [null, null] };
}

function noterEtat(e: Etat): void {
  noterNoms(e.pions as Pion[], e.batiments);
  noterLieux(e);
}

function oublierLieux(): void {
  modelesVus.clear();
  lieuxVus.clear();
  pionsVus.clear();
  contexteJournal = null;
}

/** Rejoue la partie action par action pour retrouver l'état et reconstruire le journal. */
function demarrerLocal(s: SauvegardeLocale): void {
  source?.close();
  viderFileMessages();
  journal.length = 0;
  oublierLieux();
  bilanLocal = bilanVide();
  panneau = null;
  noms.clear();
  selection = null;
  bacPose = false;
  placementVrai = null;
  // Sur cet écran, le bac à sable est toujours permis (il ne change pas le déroulement des actions ordinaires).
  // Une partie enregistrée avant le jeu en decks construits seul (sans decks) ne se rejoue plus.
  const options: Partial<OptionsRegles> = { ...s.options, bacASable: true };
  let e: Etat;
  try {
    e = creerPartie({ graine: s.graine, options });
  } catch (err) {
    ecrireSeul(null, true);
    notifier(s.options.decksConstruits ? `Partie illisible : ${(err as Error).message}` : 'Cette partie a été enregistrée avant le jeu en decks construits : elle ne peut plus être rejouée.');
    if (session) quitterPartie(); else rendre();
    return;
  }
  try {
    for (const a of s.actions) {
      noterEtat(e);
      const r = appliquer(e, a);
      e = r.etat;
      noterNoms(e.pions as Pion[], e.batiments);
      noterEvenements(r.evenements, e);
      noterLieux(e);
      bilanLocal = compterBilan(bilanLocal, r.evenements);
    }
  } catch (err) {
    notifier(`Sauvegarde illisible : ${(err as Error).message}`);
  }
  etatLocal = e;
  ecrireSeul({ graine: e.graine, options: e.options, actions: e.historique }, true);
  session = { code: 'LOCAL', jeton: null, joueur: joueurAttendu(e), local: true };
  history.replaceState(null, '', '?local');
  message = null;
  recevoir(messageLocal(e, []));
}

function envoyerLocal(action: Intention): boolean {
  const e = etatLocal!;
  try {
    noterEtat(e);
    const r = appliquer(e, { ...action, joueur: joueurAttendu(e) } as Action);
    etatLocal = r.etat;
    bilanLocal = compterBilan(bilanLocal, r.evenements);
    ecrireSeul({ graine: r.etat.graine, options: r.etat.options, actions: r.etat.historique });
    session!.joueur = joueurAttendu(r.etat);
    recevoir(messageLocal(r.etat, r.evenements));
    return true;
  } catch (err) {
    notifier((err as Error).message);
    return false;
  }
}

// ---------------------------------------------------------------- partie pilotée (tutoriel)

/**
 * Partie pilotée (tutoriel, 21/12/2026, demande de Julian : « travaille sur une première version du tuto ») : une partie
 * jouée sur cet écran avec le vrai moteur, toujours vue du joueur 0 (le joueur humain), sans rien garder sur le compte.
 * Le pilote dit quelles actions du joueur sont permises et joue lui-même l'adversaire (jouerPilote) ; ses actions
 * passent par la file des messages, ralenties comme celles de l'Ordinateur. Le jeu ne s'en sert pas encore : seul
 * l'artefact du tutoriel (outils/tutoriel/) en ouvre une.
 */
export interface Pilote {
  /** Nom de l'adversaire, écrit dans sa colonne et sur l'écran de fin. */
  adversaire: string;
  /** Refuse une action du joueur (le message s'affiche), ou la laisse passer (null). */
  autoriser(a: Action, e: Etat): string | null;
  /** Le moteur a refusé une action que le pilote avait laissée passer. */
  refuse?(a: Action): void;
  /** Après chaque action appliquée, du joueur ou de l'adversaire. */
  apres?(e: Etat, evenements: Evenement[], joueur: IdJoueur): void;
  /** Après chaque rendu de la partie. */
  rendu?(): void;
  /** Le joueur quitte la partie par le menu ☰ (libellé du bouton). */
  quitter?(): void;
  quitterLibelle?: string;
  /** Phrase de l'écran de fin à la place des pièces d'or. */
  sansGain?: string;
  /** Ce que l'écran de fin montre à la place des gains et des suites (vainqueur : le joueur, l'adversaire, null). */
  fin?(vainqueur: IdJoueur | null): FinTutoriel;
  /** Un bouton de ces suites (son `vers`). */
  finAction?(vers: string): void;
  /** Vrai : pas de carte au survol prolongé d'un pion (tutoriel guidé : elle cachait la case à viser). */
  sansSurvolLong?(): boolean;
}
let pilote: Pilote | null = null;

function messagePilote(e: Etat, evenements: Evenement[]): Message {
  return { vue: vuePour(e, 0), evenements, sieges: [true, true], connectes: [true, true], code: 'TUTORIEL', bilan: bilanLocal, pseudos: [compteActuel()?.pseudo ?? 'Apprenti', pilote?.adversaire ?? 'Adversaire'] };
}

/** Ouvre une partie pilotée, créée de la graine et des options données (après l'écran d'arrivée s'il est donné). */
export function demarrerPilote(graine: number, options: Partial<OptionsRegles>, p: Pilote, arrive?: DonneesArrivee): void {
  const ouvrir = () => {
    source?.close(); source = null;
    viderFileMessages();
    journal.length = 0;
    oublierLieux();
    bilanLocal = bilanVide();
    panneau = null; noms.clear(); selection = null; bacPose = false; placementVrai = null;
    pilote = p;
    const e = creerPartie({ graine, options });
    etatLocal = e;
    session = { code: 'TUTORIEL', jeton: null, joueur: 0, pilote: true };
    message = null;
    recevoir(messagePilote(e, []));
    p.apres?.(e, [], 0);
  };
  if (arrive) void arriver(arrive, ouvrir); else ouvrir();
}

/** L'état complet de la partie pilotée (null hors d'elle). */
export const etatPilote = (): Etat | null => (session?.pilote ? etatLocal : null);

/** Applique une action pour le compte du pilote (l'adversaire, ou un choix demandé à l'adversaire) ; faux si refusée. */
export function jouerPilote(a: Action): boolean {
  if (!session?.pilote || !etatLocal) return false;
  let r: Resolution;
  try { r = appliquer(etatLocal, a); } catch (err) {
    console.warn('Partie pilotée : action refusée', a, err);
    return false;
  }
  etatLocal = r.etat;
  bilanLocal = compterBilan(bilanLocal, r.evenements);
  // Le pilote passe d'abord à l'étape suivante : le message reçu peut déclencher aussitôt un choix différé (visée).
  pilote?.apres?.(r.etat, r.evenements, a.joueur);
  recevoirEnFile(messagePilote(r.etat, r.evenements));
  return true;
}

/** Attend que les actions déjà jouées aient fini de s'animer (file des messages vide, animations finies). */
export function attendreCalme(): Promise<void> {
  return new Promise((ok) => {
    const voir = () => (fileMessages.length || performance.now() < occupeJusqua ? setTimeout(voir, 120) : ok());
    voir();
  });
}

function envoyerPilote(action: Intention): boolean {
  const e = etatLocal;
  if (!e || !pilote) return false;
  const complete = { ...action, joueur: 0 } as Action;
  const refus = pilote.autoriser(complete, e);
  if (refus) { notifier(refus); return false; }
  let r: Resolution;
  try { noterEtat(e); r = appliquer(e, complete); } catch (err) {
    pilote.refuse?.(complete);
    notifier((err as Error).message);
    return false;
  }
  etatLocal = r.etat;
  bilanLocal = compterBilan(bilanLocal, r.evenements);
  pilote.apres?.(r.etat, r.evenements, 0);
  recevoirEnFile(messagePilote(r.etat, r.evenements));
  return true;
}

function quitterPilote(): void {
  const p = pilote;
  revenirAuMenu(() => { pilote = null; quitterPartie(); p?.quitter?.(); });
}

/** Quitte la partie pilotée sans passer par son pilote (le tutoriel a déjà fini) et ouvre l'écran donné. */
function quitterPiloteVers(vers: Ecran): void {
  revenirAuMenu(() => { pilote = null; quitterPartie(vers); });
}

// ---------------------------------------------------------------- tutoriel (22/12/2026)

/**
 * Le tutoriel dans le jeu (demandes de Julian du 22/12/2026) : son guide (tutoriel/guide.ts) est chargé à part, à la
 * première demande, par « Tutoriel » au menu du visiteur ou à la porte IV de « Jouer » ; il ne s'ouvre jamais de
 * lui-même (« qu'on arrive d'abord sur le menu, où on peut lancer le tuto »). À la fin, le visiteur va à la création
 * du compte ou à la connexion.
 */
function lancerTutorielJeu(): void {
  void import('./tutoriel/guide.ts').then((m) => m.lancerTutoriel({
    visiteur: () => comptesDisponibles() && compteActuel() === null,
    vers: (e) => quitterPiloteVers(e),
  }), (err) => notifier(`Le tutoriel n'a pas pu se charger : ${(err as Error).message}`));
}

/** Remplace l'ouverture de la page une fois le compte chargé (l'artefact du tutoriel y ouvre sa partie). */
let demarrageRemplace: (() => void) | null = null;
export function remplacerDemarrage(f: () => void): void { demarrageRemplace = f; }

function annulerLocal(): void {
  const e = etatLocal;
  if (!e || !e.historique.length) return;
  demarrerLocal({ graine: e.graine, options: e.options, actions: e.historique.slice(0, -1) });
  notifier('Dernière action annulée.');
}

// ---------------------------------------------------------------- journal

const LIBELLES_MODIFICATEURS: Record<string, string> = {
  stats: 'caractéristiques modifiées', mot_cle: 'mot-clé gagné', retirer_mot_cle: 'mot-clé perdu', interdire: 'action interdite',
  limiter_deplacement: 'déplacement limité', silence: 'réduit au silence', capacite: 'capacité gagnée', imposer_deck: 'deck de pioche imposé',
  interdire_deck: 'deck de pioche interdit', reduction: 'réduction de coût', prise_de_controle: 'change de camp',
  limite_deplacements: 'limite de déplacements relevée', immunite: 'immunité', redirection: 'dégâts redirigés',
  retour_en_main: 'reviendra en main', rouage: 'prochain sort joué deux fois',
};

function texteOption(o: OptionDecision | null): string {
  if (!o) return 'refus';
  if ('pion' in o) {
    const p = message?.vue.pions.find((x) => x.uid === o.pion);
    return `${noms.get(o.pion) ?? 'un pion'}${p ? ` (${nomCase(p)})` : ''}`;
  }
  if ('batiment' in o) {
    const bat = message?.vue.batiments.find((x) => x.uid === o.batiment);
    return `${noms.get(o.batiment) ?? 'un bâtiment'}${bat ? ` (colonne ${COLONNES[bat.colonne]})` : ''}`;
  }
  if ('case' in o) return nomCase(o.case);
  if ('carte' in o) return o.carte.modele === '?' ? 'une carte' : nomModele(o.carte.modele);
  if ('deck' in o) return NOMS_DECKS[o.deck];
  if ('choix' in o) return o.libelle;
  return String(o.nombre);
}

function decrire(ev: Evenement): string | null {
  const nom = (uid: string) => noms.get(uid) ?? 'un pion';
  const signe = (n: number) => (n > 0 ? `+${n}` : `${n}`);
  switch (ev.type) {
    case 'empereurs_places': return `${sujet(ev.joueur, 'place ses', 'placez vos')} Empereurs.`;
    case 'cartes_regardees': return `Voyance : ${sujet(ev.joueur, 'regarde', 'regardez')} ${ev.nombre} cartes du dessus du deck.`;
    case 'carte_gardee': return `${sujet(ev.joueur, 'pioche', 'piochez')} ${ev.carte.modele === '?' ? 'une carte' : nomModele(ev.carte.modele)}.`;
    case 'debut_tour': return `Tour ${tourAffiche(ev.tour)} : ${nomJoueur(ev.joueur, false)}`;
    case 'gain': {
      const r = ev.ressource;
      const quoi = r === 'dollars' ? 'PO' : `faveur${ev.valeur > 1 ? 's' : ''} ${NOMS_DECKS[r]}`;
      return `${nomJoueur(ev.joueur)} : +${ev.valeur} ${quoi}${ev.source ? ` (${nom(ev.source)})` : ''}.`;
    }
    case 'phase': return null;
    case 'carte_jouee': return `${sujet(ev.joueur, 'joue', 'jouez')} ${nomModele(ev.carte.modele)}.`;
    case 'quete_revelee': return `Une quête apparaît : « ${nomQuete(ev.quete)} ».`;
    case 'quete_avancee': return `Quête « ${nomQuete(ev.quete)} » : ${sujet(ev.joueur, 'a joué', 'avez joué')} ${nomModele(ev.modele)}.`;
    case 'quete_terminee': return `${sujet(ev.joueur, 'termine', 'terminez')} la quête « ${nomQuete(ev.quete)} » et ${session?.joueur === ev.joueur && !session.local ? 'recevez' : 'reçoit'} ${ev.cartes.map((c) => nomModele(c.modele)).join(', ')}.`;
    case 'effet_non_implemente': return `Effet de ${nomModele(ev.modele)} : pas encore implémenté${ev.brique ? ` (${ev.brique})` : ''}.`;
    case 'sans_effet_utile': return `${nomModele(ev.modele)} : cet effet « pour ce tour » arrive après la phase où il sert, il n'a pas d'effet utile (point à trancher en test).`;
    case 'capacite': return ev.declencheur === 'jeu' ? null : `Effet de ${nomModele(ev.modele)}${ev.source && noms.has(ev.source) && noms.get(ev.source) !== nomModele(ev.modele) ? ` (${nom(ev.source)})` : ''}.`;
    case 'sans_cible': return `${nomModele(ev.modele)} : aucune cible, effet sans suite.`;
    case 'choix': return ev.secret && ev.option === null ? `${sujet(ev.joueur, 'fait', 'faites')} un choix secret (${nomModele(ev.modele)}).`
      : `${sujet(ev.joueur, 'choisit', 'choisissez')} : ${texteOption(ev.option)} (${nomModele(ev.modele)}).`;
    case 'soin': return `${nom(ev.cible)} récupère ${ev.montant} PV.`;
    case 'perte_pv': return `${nom(ev.cible)} perd ${ev.montant} PV${ev.raison === 'infection' ? ' (case infectée)' : ''}.`;
    case 'pioche_effet': return `${sujet(ev.joueur, 'pioche', 'piochez')} ${ev.carte.modele === '?' ? 'une carte' : nomModele(ev.carte.modele)} ${ev.deck ? ` (${NOMS_DECKS[ev.deck]})` : ''}.`;
    case 'carte_reprise': return `${sujet(ev.joueur, 'reprend', 'reprenez')} ${ev.carte.modele === '?' ? 'une carte' : nomModele(ev.carte.modele)} en main.`;
    case 'carte_detruite': return `Main pleine : ${nomModele(ev.carte.modele)} ${ev.origine === 'pioche' ? 'piochée' : ev.origine === 'quete' ? 'reçue' : 'reprise'} par ${nomJoueur(ev.joueur, false)} est détruite.`;
    case 'invocation': return `${nomModele(ev.modele)} apparaît en ${nomCase(ev.case)} (${nomJoueur(ev.joueur, false)}).`;
    case 'infection': return `Case${ev.cases.length > 1 ? 's' : ''} infectée${ev.cases.length > 1 ? 's' : ''} : ${ev.cases.map(nomCase).join(', ')}.`;
    case 'desinfection': return `Case${ev.cases.length > 1 ? 's' : ''} purifiée${ev.cases.length > 1 ? 's' : ''} : ${ev.cases.map(nomCase).join(', ')}.`;
    case 'piege_pose': return `${sujet(ev.joueur, 'pose', 'posez')} un piège${ev.case ? ` en ${nomCase(ev.case)}` : ''}.`;
    case 'piege_declenche': return `${nom(ev.pion)} déclenche un piège (${ev.type_piege}) en ${nomCase(ev.case)}.`;
    case 'deplacement_force': return `${nom(ev.pion)} est déplacé : ${nomCase(ev.de)} → ${nomCase(ev.vers)}.`;
    case 'echange_position': return `${nom(ev.a)} et ${nom(ev.b)} échangent leurs places.`;
    case 'stats': {
      const parts = [ev.atk ? `${signe(ev.atk)} ATK` : '', ev.pv ? `${signe(ev.pv)} PV` : '', ev.deplacement ? `${signe(ev.deplacement)} déplacement` : '', ev.portee ? `${signe(ev.portee)} portée` : ''].filter(Boolean);
      return parts.length ? `${nom(ev.cible)} : ${parts.join(', ')}.` : null;
    }
    case 'mot_cle': return `${nom(ev.cible)} ${ev.retire ? 'perd' : 'gagne'} ${ev.mot}.`;
    case 'types': return `${nom(ev.cible)} devient ${ev.types.join(', ')}.`;
    case 'de': return `${sujet(ev.joueur, 'lance', 'lancez')} un d${ev.faces} : ${ev.resultat}.`;
    case 'modificateur': return `${nomModele(ev.modele)} → ${texteCibleModificateur(ev.cible)} : ${LIBELLES_MODIFICATEURS[ev.genre] ?? ev.genre}.`;
    case 'main_regardee': return `${sujet(ev.joueur, 'regarde', 'regardez')} la main de ${nomJoueur(ev.cible, false)}.`;
    case 'echange_cartes': return `${sujet(ev.joueur, 'échange', 'échangez')} une carte avec l'adversaire.`;
    case 'case_detruite': return `${nom(ev.pion)} détruit la case ${nomCase(ev.case)}.`;
    case 'empereur_revele': return `Le vrai Empereur de ${nomJoueur(ev.joueur, false)} est révélé (${(() => { const p = message?.vue.pions.find((x) => x.uid === ev.pion); return p ? nomCase(p) : 'éliminé'; })()}).`;
    case 'rail_pose': return `${sujet(ev.joueur, 'pose', 'posez')} un rail de ${nomCase(ev.cases[0])} à ${nomCase(ev.cases[ev.cases.length - 1])}.`;
    case 'piege_deplace': return `${sujet(ev.joueur, 'déplace', 'déplacez')} un piège${ev.de && ev.vers ? ` de ${nomCase(ev.de)} à ${nomCase(ev.vers)}` : ''}.`;
    case 'abri': return `${nom(ev.pion)} ${ev.entre ? 'entre dans' : 'sort de'} ${nom(ev.tour)}.`;
    case 'controle': return `${sujet(ev.joueur, 'fera', 'ferez')} les déplacements du prochain tour adverse (Marionnettes de chair).`;
    case 'eveil': return `${nom(ev.batiment)} devient un pion bâtiment.`;
    case 'cendre': return ev.dissipe ? `Le Ciel cendré se dissipe : ${ev.cases.map(nomCase).join(', ')}.`
      : `Ciel cendré (${nomJoueur(ev.joueur, false)}) : ${ev.cases.map(nomCase).join(', ')}.`;
    case 'floraison': return `Case${ev.cases.length > 1 ? 's' : ''} fleurie${ev.cases.length > 1 ? 's' : ''} : ${ev.cases.map(nomCase).join(', ')}.`;
    case 'transformation': return `${nom(ev.pion)} devient ${nomModele(ev.modele)}.`;
    case 'deck_reordonne': return `${sujet(ev.joueur, 'réordonne', 'réordonnez')} ${ev.nombre} cartes ${ev.deck ? `du deck ${NOMS_DECKS[ev.deck]}` : 'de son deck'}.`;
    case 'amelioration': return `${sujet(ev.joueur, 'améliore', 'améliorez')} ${nom(ev.batiment)} au niveau ${ev.niveau}.`;
    case 'deplacement': return `${nom(ev.pion)} : ${nomCase(ev.de)} → ${nomCase(ev.vers)}.`;
    case 'attaque': return `${nom(ev.pion)} attaque ${'pion' in ev.cible ? nom(ev.cible.pion) : nom(ev.cible.batiment)}.`;
    case 'degats': {
      const raison = ev.raison === 'riposte' ? ' (Riposte)' : ev.raison === 'explosion' ? ' (Explosif)' : ev.raison === 'piege' ? ' (piège)' : ev.raison === 'infection' ? ' (case infectée)' : ev.raison === 'fatigue' ? ' (fatigue : deck vide)' : ev.raison === 'poussee' ? ' (poussée bloquée)' : '';
      if (ev.annule) return `${nom(ev.victime)} : ${ev.annule === 'Bouclier' ? 'le Bouclier annule' : ev.annule === 'Immunité' ? 'immunisé contre' : "le mal de l'invocation annule"} les dégâts${raison}.`;
      return `${nom(ev.victime)} subit ${ev.montant} dégât${ev.montant > 1 ? 's' : ''}${raison}${ev.reduit ? ' (Blindé)' : ''}${ev.redirige ? ` à la place de ${nom(ev.redirige)}` : ''}.`;
    }
    case 'elimination': return `${nomModele(ev.modele)} (${nomJoueur(ev.proprietaire, false)}) est éliminé${ev.exil ? ' et exilé (ressuscité, il ne retourne pas au cimetière)' : ''}.`;
    case 'defausse': return `${sujet(ev.joueur, 'défausse', 'défaussez')} ${ev.cartes.length} carte(s).`;
    case 'main_depart': return `${sujet(ev.joueur, 'pioche', 'piochez')} ${ev.cartes.length} cartes : main de départ.`;
    case 'mulligan': return ev.rendues.length
      ? `Mulligan : ${sujet(ev.joueur, 'remplace', 'remplacez')} ${ev.rendues.length} carte${ev.rendues.length > 1 ? 's' : ''}.`
      : `${sujet(ev.joueur, 'garde', 'gardez')} sa main de départ.`;
    case 'fin_tour': return null;
    case 'fin_partie': return ev.resultat.raison;
    case 'bac_a_sable': return `Bac à sable (${nomJoueur(ev.joueur, false)}) : ${texteOrdre(ev.ordre)}`;
    case 'actif_annule': return `${sujet(ev.joueur, 'annule', 'annulez')} l'actif de ${nom(ev.source)} : rien n'est dépensé.`;
  }
}

function nomCarteOuJeton(id: string): string {
  return id === '?' ? 'une carte' : JETONS.get(id)?.nom ?? nomModele(id);
}

function texteOrdre(o: OrdreBacASable): string {
  const nom = (uid: string) => noms.get(uid) ?? 'un pion';
  switch (o.op) {
    case 'poser': return `${nomCarteOuJeton(o.modele)} posé${o.case ? ` en ${nomCase(o.case)}` : ` (emplacement ${COLONNES[o.colonne ?? 0]})`} pour ${nomJoueur(o.pour, false)}${o.arrivee ? ', effet d\'arrivée déclenché' : ''}.`;
    case 'main': return `${nomCarteOuJeton(o.modele)} ajouté à la main de ${nomJoueur(o.pour, false)}.`;
    case 'ressources': {
      const parts = [o.dollars ? `${o.dollars > 0 ? '+' : ''}${o.dollars} PO` : '',
        ...Object.entries(o.faveurs ?? {}).filter(([, n]) => n).map(([d, n]) => `${n! > 0 ? '+' : ''}${n} ${NOMS_DECKS[d as Deck]}`)];
      return `${parts.join(', ')} pour ${nomJoueur(o.pour, false)}.`;
    }
    case 'retirer': return `${nom(o.cible)} retiré du jeu.`;
    case 'pv': return `${nom(o.cible)} fixé à ${o.pv} PV.`;
    case 'niveau': return `${nom(o.batiment)} passe au niveau ${o.niveau}.`;
  }
}

function texteCibleModificateur(c: CibleModificateur): string {
  if ('pion' in c) return noms.get(c.pion) ?? 'un pion';
  if ('batiment' in c) return noms.get(c.batiment) ?? 'un bâtiment';
  return nomJoueur(c.joueur, false);
}

// ---------------------------------------------------------------- calculs d'affichage

interface Indications {
  deplacements: Case[];
  ciblesPions: Set<string>;
  ciblesBatiments: Set<string>;
  /** Cases vides attaquables (Vigie de l'Empire). */
  ciblesCases: Case[];
  poses: Case[];
  emplacements: number[];
  /** Pendant un choix : index de l'option pour chaque objet cliquable (« p:uid », « b:uid », « c:x,y »). */
  choix: Map<string, number>;
  /** Rangée de bâtiments où les emplacements sont proposés (le joueur, ou celui visé par le bac à sable). */
  rangeePose: IdJoueur | null;
  /** Largeur du pion à poser : un pion large (Mur, Muraille) se pose en cliquant la case de gauche de son empreinte. */
  largeurPose: number;
}

/**
 * Case d'ancrage (case la plus à gauche, en coordonnées du plateau) du pion à poser quand on clique une case : celle
 * de gauche à l'écran. Vue du joueur 2, le plateau est retourné : la case de gauche à l'écran est la plus à droite.
 */
function ancrePose(ind: Indications, x: number, y: number): Case | null {
  const ax = session?.joueur === 1 ? x - (ind.largeurPose - 1) : x;
  return ind.poses.find((c) => c.x === ax && c.y === y) ?? null;
}

/** Pendant la pose d'un pion large, les cases qu'il couvrirait s'éclairent au survol. */
function montrerEmpreinte(caseEl: HTMLElement | null): void {
  app.querySelectorAll('.case.empreinte').forEach((el) => el.classList.remove('empreinte'));
  const v = message?.vue;
  if (!v || !caseEl || caseEl.dataset.action !== 'case') return;
  const ind = indications(v);
  if (ind.largeurPose < 2) return;
  const a = ancrePose(ind, Number(caseEl.dataset.x), Number(caseEl.dataset.y));
  if (!a) return;
  for (let i = 0; i < ind.largeurPose; i++) app.querySelector(`.case[data-x="${a.x + i}"][data-y="${a.y}"]`)?.classList.add('empreinte');
}

const moiOuNull = (): IdJoueur | null => session?.joueur ?? null;

function indications(v: Vue): Indications {
  const vides: Indications = { deplacements: [], ciblesPions: new Set(), ciblesBatiments: new Set(), ciblesCases: [], poses: [], emplacements: [], choix: new Map(), rangeePose: moiOuNull(), largeurPose: 1 };
  const moi = session?.joueur;
  if (moi === null || moi === undefined || v.resultat) return vides;
  if (v.decision) {
    v.decision.options.forEach((o, i) => {
      if ('pion' in o) vides.choix.set(`p:${o.pion}`, i);
      else if ('batiment' in o) vides.choix.set(`b:${o.batiment}`, i);
      else if ('case' in o) vides.choix.set(`c:${o.case.x},${o.case.y}`, i);
    });
    return vides;
  }
  if (bacPose && bac.modele) {
    const e = etatVue(v);
    const m = MODELES.get(bac.modele);
    if (m?.categorie === 'Bâtiment') {
      vides.rangeePose = bac.pour;
      vides.emplacements = Array.from({ length: LARGEUR }, (_, x) => x).filter((x) => !v.batiments.some((b) => b.proprietaire === bac.pour && b.colonne === x));
    } else {
      const largeur = m?.largeur ?? 1;
      vides.largeurPose = largeur;
      for (let y = 0; y < rangees(); y++) for (let x = 0; x < LARGEUR; x++) {
        if (casesDu({ x, y, largeur }).every((c) => dansPlateau(e, c.x, c.y) && !pionEn(e, c.x, c.y) && !estDetruite(e, c.x, c.y))) vides.poses.push({ x, y });
      }
    }
    return vides;
  }
  if ((v.joueurActif !== moi && !v.controle) || v.attente) return vides;
  const e = etatVue(v);
  if (v.phase === 'placement' && !v.empereursPlaces[moi]) {
    vides.poses = casesDeploiement(e, moi, 1).filter((c) => !(placementVrai && placementVrai.x === c.x && placementVrai.y === c.y));
    return vides;
  }
  if (selection?.type === 'carte' && enPhase(v, 'jeu')) {
    const carte = v.main.find((c) => c.uid === selection!.uid);
    const m = carte && MODELES.get(carte.modele);
    if (carte && m && jouable(e, moi, carte, m)) {
      if (m.categorie === 'Pion') { vides.poses = casesDePose(e, moi, m); vides.largeurPose = m.largeur; }
      if (m.categorie === 'Bâtiment') vides.emplacements = colonnesLibres(e, moi);
    }
  }
  if (selection?.type === 'pion' && enPhase(v, 'combat')) {
    vides.deplacements = deplacementsPossibles(e, selection.uid);
    if (!v.controle) {
      const c = ciblesPossibles(e, selection.uid);
      vides.ciblesPions = new Set(c.pions);
      vides.ciblesBatiments = new Set(c.batiments);
      vides.ciblesCases = c.cases;
    }
  }
  return vides;
}

/** Un effet dont le résultat dépend de ce que la vue ne montre pas (decks, main adverse, hasard) : son essai ne prouve rien. */
const DEPEND_DU_CACHE = /deck|main|pioch|defauss|aleatoire|hasard|revel/i;

const raisonsCartes = new WeakMap<Etat, Map<string, string | null>>();

/**
 * Pourquoi cette carte de la main ne peut pas être jouée maintenant (null : elle peut l'être). Au coût s'ajoutent les
 * autres refus du moteur, pour qu'une carte entourée d'or soit vraiment jouable : aucune case libre pour un pion,
 * rangée de bâtiments pleine, sort interdit ou sans aucune cible (essayé sur une copie de l'état visible).
 */
function raisonCarte(e: Etat, moi: IdJoueur, c: Carte, m: Modele): string | null {
  let connues = raisonsCartes.get(e);
  if (!connues) raisonsCartes.set(e, connues = new Map());
  const aX = Object.values(m.coutFaveurs).includes('X');
  const cle = `${c.uid}:${aX ? valeurX : ''}`;
  if (connues.has(cle)) return connues.get(cle)!;
  const raison = ((): string | null => {
    const injouable = raisonCarteInjouable(m);
    if (injouable) return injouable;
    try { if (!peutPayer(e, moi, coutCarte(e, moi, c, aX ? valeurX : undefined))) return 'Ressources insuffisantes.'; } catch { return 'Ressources insuffisantes.'; }
    if (m.categorie === 'Pion') return casesDePose(e, moi, m).length ? null : 'Aucune case libre où poser ce pion.';
    if (m.categorie === 'Bâtiment') return colonnesLibres(e, moi).length ? null : 'Votre rangée de bâtiments est pleine.';
    try { appliquer(e, { type: 'jouer_carte', joueur: moi, carte: c.uid, ...(aX ? { x: valeurX } : {}) }); }
    catch (err) {
      if (!(err instanceof ErreurRegle)) return null;
      if (/empêche de jouer des sorts/.test(err.message)) return err.message;
      if (/Aucune cible/.test(err.message) && !DEPEND_DU_CACHE.test(JSON.stringify(m.capacites))) return 'Aucune cible possible pour ce sort en ce moment.';
    }
    return null;
  })();
  connues.set(cle, raison);
  return raison;
}

/** La carte peut-elle être jouée maintenant ? */
function jouable(e: Etat, moi: IdJoueur, c: Carte, m: Modele): boolean {
  return !raisonCarte(e, moi, c, m);
}

/** Coût d'un actif, en clair : « 2 PO + 1 Filitus ». */
function coutEnClair(cout: { dollars?: number; faveurs?: Partial<Record<Deck, number>> } | undefined): string {
  return [cout?.dollars ? `${cout.dollars} PO` : '', ...Object.entries(cout?.faveurs ?? {}).map(([d, n]) => `${n} ${NOMS_DECKS[d as Deck]}`)].filter(Boolean).join(' + ');
}

/**
 * Pourquoi cet actif n'est pas utilisable maintenant (null : il l'est). Aux refus du moteur (déjà utilisé, limite du
 * tour, coût, condition) s'ajoute l'essai de l'actif sur une copie de l'état visible : un actif sans cible possible
 * n'est pas proposé. Ce que la vue ne sait pas (cartes des decks, hasard) ne compte pas comme un refus.
 */
const raisonsActifs = new WeakMap<Etat, Map<string, string | null>>();
function raisonActif(e: Etat, uid: string, i: number): string | null {
  let connues = raisonsActifs.get(e);
  if (!connues) raisonsActifs.set(e, connues = new Map());
  const cle = `${uid}:${i}`;
  if (connues.has(cle)) return connues.get(cle)!;
  let raison = raisonNePeutPasActiver(e, uid, i);
  if (!raison) {
    const o = e.pions.find((x) => x.uid === uid) ?? e.batiments.find((x) => x.uid === uid);
    const cap = o ? capacitesDe(e, o).filter((c) => c.declencheur === 'actif')[i] : undefined;
    try { appliquer(e, { type: 'activer', joueur: e.joueurActif, source: uid, capacite: i }); }
    catch (err) {
      if (err instanceof ErreurRegle && (!/Aucune cible/.test(err.message) || !DEPEND_DU_CACHE.test(JSON.stringify(cap?.effets ?? [])))) raison = err.message;
    }
  }
  connues.set(cle, raison);
  return raison;
}

/** Ce pion ou ce bâtiment a-t-il un actif utilisable maintenant (payable, pas encore utilisé, avec une cible) ? */
function aUnActifUtilisable(e: Etat, uid: string): boolean {
  const o = e.pions.find((x) => x.uid === uid) ?? e.batiments.find((x) => x.uid === uid);
  if (!o || raisonNePeutPasActiver(e, uid)) return false;
  return capacitesDe(e, o).filter((c) => c.declencheur === 'actif').some((_, i) => !raisonActif(e, uid, i));
}

/**
 * État de chaque actif d'un pion ou d'un bâtiment pour sa carte lue en grand : disponible (cliquable), déjà
 * utilisé, ou refusé avec la raison. Vide si ce n'est pas au joueur d'agir avec cette source.
 */
function etatsActifs(v: Vue, uid: string): EtatActif[] {
  const moi = session!.joueur;
  const e = etatVue(v);
  const o = e.pions.find((x) => x.uid === uid) ?? e.batiments.find((x) => x.uid === uid);
  if (!o || moi === null || o.proprietaire !== moi || v.joueurActif !== moi || v.resultat || v.decision || v.attente || v.controle) return [];
  const actifs = capacitesDe(e, o).filter((c) => c.declencheur === 'actif');
  return actifs.map((cap, i) => {
    // Chaque actif a sa propre raison : une carte à deux actifs peut en avoir un seul d'utilisable (condition, utilisations).
    const raison = bloqueParPioche(v) ? 'Piochez d\'abord.' : raisonActif(e, uid, i);
    const cout = coutEnClair(coutCapacite(cap, o));
    if (!raison) return { etat: 'disponible' as const, action: 'activer', donnees: { uid, index: i }, mention: cout ? `Coût : ${cout}` : undefined };
    const mention = /déjà utilisé ce tour/i.test(raison) ? 'déjà utilisé ce tour' : /^Ressources insuffisantes/.test(raison) && cout ? `Il faut ${cout}.` : raison;
    return { etat: /déjà/i.test(raison) ? 'utilise' as const : 'refuse' as const, mention };
  });
}

const ICONE_AMELIORER = '<svg class="icone-ameliorer" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 L20 12 H15.4 V20.5 H8.6 V12 H4Z" fill="currentColor"/></svg>';

/**
 * Sous la carte lue d'un de ses pions ou bâtiments : un bouton par actif, en clair (« Activer », son coût, ce qu'il
 * fait), ou la raison pour laquelle il ne peut pas servir. L'icône de l'actif sur la carte reste cliquable.
 */
function boutonsActifs(v: Vue, uid: string, m: Modele | undefined): string {
  const etats = etatsActifs(v, uid);
  if (!etats.length) return '';
  const lignes = (m?.effet ?? '').split('\n').filter((l) => /^Actif\s*:/.test(l)).map((l) => l.replace(/^Actif\s*:\s*/, ''));
  return etats.map((a, i) => {
    const texte = lignes[i] && etats.length > 1 ? `<span class="quoi">${texteEnrichi(lignes[i].charAt(0).toUpperCase() + lignes[i].slice(1))}</span>` : '';
    if (a.etat === 'disponible') {
      return `<button class="bouton-carte actif" data-action="activer" data-uid="${uid}" data-index="${i}">${pastille('actif', 'disponible')}<span class="libelle"><strong>Activer</strong><small>${texteEnrichi(a.mention ?? 'Sans coût')}</small>${texte}</span></button>`;
    }
    return `<div class="bouton-carte actif inactif">${pastille('actif', 'utilise')}<span class="libelle"><strong>${a.etat === 'utilise' ? 'Actif utilisé' : 'Actif indisponible'}</strong><small>${texteEnrichi(a.mention ?? '')}</small>${texte}</span></div>`;
  }).join('');
}

/** Sous la carte lue d'un de ses bâtiments : le bouton « Améliorer » en clair, avec son coût (ou ce qui manque). */
function boutonAmelioration(am: OptionsCarte['amelioration'], uid: string, niveau: number, cout: number): string {
  if (!am) return '';
  const titre = `Améliorer au niveau ${['I', 'II', 'III'][niveau]}`;
  if (am.etat === 'disponible') return `<button class="bouton-carte amelioration" data-action="ameliorer" data-uid="${uid}">${ICONE_AMELIORER}<span class="libelle"><strong>${titre}</strong><small>Coût : ${cout} PO</small></span></button>`;
  return `<div class="bouton-carte amelioration inactif">${ICONE_AMELIORER}<span class="libelle"><strong>${titre}</strong><small>Il faut ${cout} PO.</small></span></div>`;
}

/** Nombre de rangées du plateau de la partie affichée : 9, ou 8 pour une partie d'avant le 17/12/2026 (option rangeesPlateau). */
const rangees = (): number => message?.vue.options.rangeesPlateau ?? TAILLE;

/** Rangées du plateau dessiné en fond de la table : il est redessiné quand une partie en a un autre nombre. */
let rangeesDessinees = 0;
function dessinerPlateau(n: number): void {
  if (n === rangeesDessinees) return;
  rangeesDessinees = n;
  const racine = document.documentElement.style;
  racine.setProperty('--plateau', imageDeFond(plateauSvg(n)));
  // Le décor de la battlemap (decor.ts), dessiné en quelques dixièmes de seconde, remplace le dessin simple dès qu'il est prêt.
  setTimeout(() => void decor2d(n).then((url) => { if (rangeesDessinees === n) racine.setProperty('--plateau', `url("${url}")`); }, () => {}), 60);
  // Mesures de la table (partie.css) : rangées et hauteur du dessin, dans ses unités (420 pour 8 rangées).
  racine.setProperty('--rangees', String(n));
  racine.setProperty('--hp', String(mesuresPlateau(n).hauteur));
}

/**
 * Plateau en 3D (plateau3d.ts, charte de décembre 2026, refait le 18/12/2026) : chargé à part au premier rendu d'une
 * partie (three.js ne pèse rien tant qu'on ne joue pas) ; la scène remplit l'écran derrière l'interface et la table
 * HTML est posée dessus après chaque rendu. Tant qu'il n'est pas prêt, sans WebGL ou avec l'option coupée, le plateau
 * 2D reste (classe plateau-3d absente de la racine). En 3D, la caméra remplace le grand plateau.
 */
let module3d: typeof import('./plateau3d.ts') | null = null;
let chargement3d = false;
function plateau3d(): void {
  const racine = document.documentElement;
  const partie = app.querySelector<HTMLElement>('.partie');
  const cadre = app.querySelector<HTMLElement>('.cadre-table'), table = app.querySelector<HTMLElement>('.table');
  const voulu = reglages().plateau3d && !!partie && !!cadre && !!table;
  if (voulu && !module3d && !chargement3d) {
    chargement3d = true;
    import('./plateau3d.ts').then((m) => { module3d = m; plateau3d(); }, () => { /* hors ligne : le 2D reste */ });
  }
  module3d?.reglerQualite(reglages().qualite3d);
  if (!voulu || !module3d || !module3d.disponible(rangees(), plateau3d)) {
    racine.classList.remove('plateau-3d');
    effets3d();
    module3d?.detacher();
    table?.removeAttribute('style');
    table?.removeAttribute('data-garde-style');
    if (partie && plateauAgrandi()) partie.classList.add('plateau-agrandi');
    return;
  }
  racine.classList.add('plateau-3d');
  partie!.classList.remove('plateau-agrandi');
  module3d.brancher(partie!, cadre!, table!);
  effets3d();
}
window.addEventListener('eraser:reglage', (e) => {
  const cle = (e as CustomEvent).detail;
  if (cle === 'plateau3d' || cle === 'effets3d' || cle === 'qualite3d' || cle === 'vitesseAnimations') plateau3d();
});

/**
 * Effets 3D (effets-partie.ts, 21/12/2026) : les mots-clés autour des pions et les gestes des attaques, sur le plateau
 * 3D seulement, chargés avec lui si l'option « Effets 3D » est allumée.
 */
let moduleEffets: typeof import('./effets-partie.ts') | null = null;
let chargementEffets = false;
function effets3d(): void {
  const voulu = reglages().effets3d && !!module3d && document.documentElement.classList.contains('plateau-3d');
  if (voulu && !moduleEffets && !chargementEffets) {
    chargementEffets = true;
    import('./effets-partie.ts').then((m) => { moduleEffets = m; effets3d(); }, () => { chargementEffets = false; });
  }
  if (moduleEffets && module3d) moduleEffets.activer(module3d, voulu, reglages().vitesseAnimations === 0);
}

/** Coordonnées d'affichage : chaque joueur voit son camp en bas. */
function versEcran(x: number, y: number): { ligne: number; colonne: number } {
  return session?.joueur === 1 ? { ligne: y + 1, colonne: LARGEUR - x } : { ligne: rangees() - y, colonne: x + 1 };
}

// ---------------------------------------------------------------- rendu

/**
 * Le rendu réécrit toute la page : sans précaution, chaque clic ramenait en haut les zones qui défilent (demande de
 * Julian du 16/12/2026 : « dès qu'on sélectionne quelque chose, la fenêtre remonte toute seule »). On note la position
 * de chaque zone défilée, repérée par son chemin de classes depuis la racine, et on la rend après le rendu, si l'écran
 * est le même.
 */
function cheminDe(el: Element, racine: Element): string {
  const morceaux: string[] = [];
  for (let n: Element | null = el; n && n !== racine; n = n.parentElement) {
    const nom = `${n.tagName}.${[...n.classList].filter((c) => c !== 'entree' && c !== 'vu').sort().join('.')}`;
    const freres = n.parentElement ? [...n.parentElement.children].filter((f) => f.tagName === n!.tagName && f.className === n!.className) : [];
    morceaux.push(`${nom}#${Math.max(0, freres.indexOf(n))}`);
  }
  return morceaux.reverse().join('>');
}
function avecDefilement(racine: HTMLElement, rendu: () => void): void {
  const ecranAvant = racine.firstElementChild?.className.replace(/\bentree\b/, '').trim() ?? '';
  const positions = new Map<string, [number, number]>();
  for (const el of racine.querySelectorAll<HTMLElement>('*')) {
    if (el.scrollTop > 0 || el.scrollLeft > 0) positions.set(cheminDe(el, racine), [el.scrollTop, el.scrollLeft]);
  }
  rendu();
  if (!positions.size || (racine.firstElementChild?.className.replace(/\bentree\b/, '').trim() ?? '') !== ecranAvant) return;
  for (const el of racine.querySelectorAll<HTMLElement>('*')) {
    const p = positions.get(cheminDe(el, racine));
    if (p) { el.scrollTop = p[0]; el.scrollLeft = p[1]; }
  }
}

/**
 * Écrans hors partie et salon : même rendu partiel que la partie (morph.ts) tant que l'écran reste le même (mêmes deux
 * premières classes de la racine, sans animation d'entrée) ; un autre écran, ou la sortie d'une partie, remplace la page.
 */
const racineEcran = (classes: string): string => classes.split(/\s+/).filter((c) => c && c !== 'entree').slice(0, 2).join(' ');
function poserEcran(html: string): void {
  const avant = app.firstElementChild;
  const classes = /^\s*<\w+\s+class="([^"]*)"/.exec(html)?.[1] ?? '';
  const meme = !!avant && !app.dataset.partie && !/(^|\s)entree(\s|$)/.test(classes) && racineEcran(avant.className) === racineEcran(classes);
  if (meme) morpher(app, html);
  else {
    // L'écran de chargement se fond dans le suivant (chargement.ts) au lieu de disparaître d'un coup.
    const chargement = avant ? figerChargement(avant) : null;
    app.innerHTML = html;
    delete app.dataset.partie;
    if (chargement) fondreChargement(app, chargement);
  }
}

function rendre(): void {
  // Musique (musique.ts) : celle du combat sur le plateau, celle du menu partout ailleurs (salon compris).
  jouerMusique(session && message && !(salonOuvert && !session.local && message.vue.nombreActions === 0 && !message.vue.resultat) ? 'combat' : 'menu');
  if (!session) {
    avecDefilement(app, () => poserEcran(rendreEcran(contexteEcrans())));
    apresRenduEcran(app);
    // Hors partie, la scène 3D se détache : sa boucle d'images tournait encore au menu (relecture du 22/12/2026).
    if (module3d) plateau3d();
    return;
  }
  if (!message) {
    // Une partie créée depuis la table « Avec un ami » : la table reste le temps que le salon arrive (il est dessiné
    // dans la même table), sans écran de chargement entre les deux.
    if (salonOuvert && app.querySelector('.zm-table')) return;
    poserEcran(htmlChargement(`Connexion à la partie ${session.code}`));
    return;
  }
  const v = message.vue;
  // Le plateau est redessiné : un filet de visée tracé sur l'ancien n'a plus de sens.
  if (filetMontre) effacerFleches();
  dessinerPlateau(rangees());
  if (salonOuvert && (message.trouvee || message.ordinateur)) salonOuvert = false;
  if (salonOuvert && !session.local) {
    if (v.nombreActions > 0 || v.resultat) salonOuvert = false;
    else {
      avecDefilement(app, () => poserEcran(rendreSalon(donneesSalon(v), contexteEcrans().version)));
      apresRenduEcran(app);
      return;
    }
  }
  const ind = indications(v);
  const bas: IdJoueur = session.joueur ?? 0;
  pointDeVueRendu = session.joueur;
  // Le champ de la discussion garde la main et le curseur (le rendu partiel le garde ; une page remplacée, non).
  const champ = document.activeElement instanceof HTMLInputElement && document.activeElement.classList.contains('chat-champ') ? document.activeElement : null;
  const curseur = champ ? [champ.selectionStart ?? brouillon.length, champ.selectionEnd ?? brouillon.length] as const : null;
  const monTour = !v.resultat && session.joueur !== null && (v.decision ? v.decision.joueur : v.joueurActif) === session.joueur;
  const html = `
    <div class="partie${monTour ? ' mon-tour' : !v.resultat ? ' tour-adverse' : ''}${bacPose ? ' pose-bac' : ''}${plateauAgrandi() && !document.documentElement.classList.contains('plateau-3d') ? ' plateau-agrandi' : ''}">
      <header class="barre-adverse">${garde(rendreJoueur(v, autre(bas)))}${rendreQuetesBarre(v)}${deplacementsBarre(v)}${rendreEtat(v)}${rendreOutils(v)}</header>
      <aside class="colonne gauche">${garde(rendreCote(v, bas))}${rendreConsigne(v)}</aside>
      <section class="centre"><div class="cadre-table"><div class="table">${rendreTable(v, ind)}</div></div></section>
      <aside class="colonne droite${journalOuvert ? ' journal-ouvert' : ''}${ongletGauche === 'discussion' && avecDiscussion() ? ' discussion-ouverte' : ''}">${garde(rendreCote(v, autre(bas)))}${rendreColonneBas(v)}</aside>
      <footer class="barre-joueur">${garde(rendreJoueur(v, bas))}${rendreMain(v)}${rendreTour(v)}</footer>
    </div>
    ${rendreBacASable(v)}
    ${rendreSurcouche(v)}
    ${rendreBandeau(v)}
    ${rendrePanneau(v)}`;
  // Rendu partiel (morph.ts) : sur la même partie, seul ce qui change est touché ; sinon, la page est remplacée.
  if (app.dataset.partie === session.code && app.firstElementChild?.classList.contains('partie')) morpher(app, html);
  else {
    const chargement = app.firstElementChild ? figerChargement(app.firstElementChild) : null;
    // Par le rendu partiel aussi : il sait alors d'où vient chaque élément, et le premier clic ne recompare pas tout.
    app.replaceChildren();
    morpher(app, html);
    app.dataset.partie = session.code;
    if (chargement) fondreChargement(app, chargement);
  }
  // Avant toute mesure de la page (la 3D en fait) : les animations d'entrée déjà jouées restent coupées.
  calmerEntrees();
  plateau3d();
  apresRendu();
  if (session.pilote) pilote?.rendu?.();
  const fil = app.querySelector<HTMLElement>('.chat-fil');
  if (fil) fil.scrollTop = fil.scrollHeight;
  if (curseur) {
    const nouveau = app.querySelector<HTMLInputElement>('.chat-champ');
    if (nouveau) { nouveau.focus({ preventScroll: true }); nouveau.setSelectionRange(curseur[0], curseur[1]); }
  }
}

declare const __VERSION__: string;
/** Commit et date de construction de la page (vite.config.ts), pour vérifier qu'un déploiement est bien en ligne. */
const VERSION = typeof __VERSION__ === 'string' ? __VERSION__ : 'de développement';

/** Ce que les écrans hors partie (menu, jouer seul, bibliothèque, règles, options) ont besoin de savoir. */
function contexteEcrans(): ContexteEcrans {
  return {
    version: VERSION,
    partieLocaleEnCours: !!sauvegardeLocale()?.actions.length,
    pointsSauvegarde: pointsSauvegarde().map((p) => ({ id: p.id, nom: p.nom, date: new Date(p.date).toLocaleString('fr-FR'), actions: p.actions })),
    optionsRegles: REGLES_PAR_DEFAUT,
  };
}

/** Salon d'une partie en ligne : code, joueurs présents, réglages du créateur. */
function donneesSalon(v: Vue): DonneesSalon {
  const m = message!;
  return {
    code: session!.code, lien: `${location.origin}${location.pathname}?partie=${session!.code}`, moi: session!.joueur,
    sieges: m.sieges, connectes: m.connectes, chronoSecondes: v.options.chronoSecondes ?? null, bacASable: !!v.options.bacASable,
    peutRegler: session!.joueur === 0 && v.nombreActions === 0,
    pseudos: m.pseudos ?? [null, null],
    decks: [0, 1].map((j) => {
      const d = v.options.decksConstruits?.[j];
      // Le deck de l'adversaire est caché (ni nom ni divinité) : le salon dit seulement qu'il est choisi.
      return d ? { nom: d.divinite ? d.nom ?? `Deck ${NOMS_DECKS[d.divinite]}` : 'Deck choisi', divinite: d.divinite } : null;
    }) as DonneesSalon['decks'],
    monDeck: session!.joueur === null ? null : choixDe(v.options.decksConstruits?.[session!.joueur] as DeckConstruit | undefined),
    peutChoisirDeck: session!.joueur !== null && v.nombreActions === 0,
  };
}

/** Milieu de la barre du haut : tour en cours et à qui de jouer, présence de l'adversaire. */
function rendreEtat(v: Vue): string {
  const moi = session!.joueur;
  const tour = v.resultat ? 'Partie terminée' : v.tour ? `Tour ${tourAffiche(v.tour)}` : 'Mise en place';
  const actif = v.decision?.joueur ?? v.joueurActif;
  const qui = v.resultat ? '' : session!.local || moi === null ? `Joueur ${actif + 1}` : actif === moi ? 'À vous de jouer' : pseudoDe(actif) ? `Tour de ${echapper(pseudoDe(actif)!)}` : "Tour de l'adversaire";
  let presence = '';
  if (!session!.local) {
    const adv = moi === null ? null : autre(moi);
    const lien = `${location.origin}${location.pathname}?partie=${session!.code}`;
    presence = adv === null ? '<span class="presence">Spectateur</span>'
      : !message!.sieges[adv] ? `<button class="presence attente" data-action="copier" data-lien="${echapper(lien)}" data-info="Votre adversaire n'a pas encore rejoint la partie : cliquez pour copier le lien à lui envoyer.">En attente de l'adversaire · code ${echapper(session!.code)}</button>`
        : message!.connectes[adv] ? '' : '<span class="presence absent">Adversaire déconnecté</span>';
  }
  return `<div class="etat-partie"><span class="tour-courant">${tour}</span>${qui ? `<span class="a-qui${actif === moi && !session!.local ? ' a-moi' : ''}">${qui}</span>` : ''}${presence}</div>`;
}

const ICONE_LOUPE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15 15 L21 21" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';

/** Outils discrets, en haut à droite : annulation et menu (journal, bac à sable, règles, options, sauvegarde, retour au menu). */
function rendreOutils(v: Vue): string {
  const moi = session!.joueur;
  const local = !!session!.local;
  if (session!.pilote) {
    return `<div class="outils-partie"><details class="menu-deroulant"><summary class="bouton petit discret" aria-label="Menu de la partie">☰ Menu</summary><div class="menu plaque">
      <button class="bouton petit" data-action="basculer-journal">Journal</button>
      <button class="bouton petit" data-action="panneau" data-panneau="regles">Règles du jeu</button>
      <button class="bouton petit" data-action="panneau" data-panneau="options">Options</button>
      <button class="bouton petit" data-action="quitter-pilote">${echapper(pilote?.quitterLibelle ?? 'Menu principal')}</button></div></details></div>`;
  }
  const lien = `${location.origin}${location.pathname}?partie=${session!.code}`;
  const annuler = local ? `<button class="bouton petit discret" data-action="annuler-local" ${etatLocal?.historique.length ? '' : 'disabled'} data-info="Annule la dernière action (la partie est rejouée depuis le début).">↶ Annuler</button>`
    : v.options.bacASable && moi !== null ? '<button class="bouton petit discret" data-action="annuler-en-ligne" data-info="Annule la dernière action (bac à sable).">↶ Annuler</button>' : '';
  const entrees = [
    `<button class="bouton petit" data-action="basculer-journal">Journal</button>`,
    bacActif(v) ? `<button class="bouton petit" data-action="basculer-bac">Bac à sable</button>` : '',
    quetesVues(v).length ? `<button class="bouton petit" data-action="quetes">Quêtes</button>` : '',
    `<button class="bouton petit" data-action="panneau" data-panneau="regles">Règles du jeu</button>`,
    `<button class="bouton petit" data-action="panneau" data-panneau="options">Options</button>`,
    local ? `<button class="bouton petit" data-action="sauver-point">Point de sauvegarde</button>
      <button class="bouton petit" data-action="exporter">Exporter un fichier</button>
      <label class="bouton petit">Charger un fichier<input type="file" accept=".json,application/json" data-action="importer" hidden></label>`
      : `<button class="bouton petit" data-action="copier" data-lien="${echapper(lien)}">Copier le lien · ${echapper(session!.code)}</button>`,
    !local && moi !== null && !v.resultat && message!.sieges[1]
      ? `<button class="bouton petit abandon${abandonAConfirmer ? ' a-confirmer' : ''}" data-action="abandonner" data-info="${abandonAConfirmer ? 'Cliquez encore pour abandonner : votre adversaire gagne la partie.' : 'Abandonner la partie : votre adversaire la gagne. Un second clic confirme.'}">${abandonAConfirmer ? 'Confirmer l\'abandon ?' : 'Abandonner'}</button>` : '',
    `<button class="bouton petit" data-action="${local ? 'quitter-local' : 'menu-en-ligne'}">Menu principal</button>`,
  ].filter(Boolean).join('');
  return `<div class="outils-partie">${annuler}
    <details class="menu-deroulant"${abandonAConfirmer ? ' open' : ''}><summary class="bouton petit discret" aria-label="Menu de la partie">☰ Menu</summary><div class="menu plaque">${entrees}</div></details></div>`;
}

/** Nom d'un camp vu de l'écran : « Vous », « Adversaire », ou « Joueur n » (sur cet écran ou en spectateur). */
function nomCamp(j: IdJoueur): string {
  return session!.joueur === null || session!.local ? `Joueur ${j + 1}` : j === session!.joueur ? 'Vous' : 'Adversaire';
}

/** Pseudo du compte assis à ce siège en ligne (null : sans compte, ou partie sur cet écran). */
const pseudoDe = (j: IdJoueur): string | null => (session?.local ? null : message?.pseudos?.[j] ?? null);

function campDe(j: IdJoueur): 'moi' | 'lui' {
  return j === (session!.joueur ?? 0) ? 'moi' : 'lui';
}

/** Côté du plateau d'un joueur, qui donne la tranche de ses jetons : blanche en bas (soi), noire en haut (charte de décembre 2026). */
const coteDe = (j: IdJoueur): Cote => (campDe(j) === 'moi' ? 'bas' : 'haut');

/** Jeton d'Empereur d'un joueur : l'écu aux couleurs de la divinité de sa carte Empereur. */
function dessinEmpereur(v: Vue, j: IdJoueur, o: { marque?: 'vrai' | 'leurre' | null; atk?: number | string | null; pv?: number | string | null; couleurAtk?: string; couleurPv?: string } = {}): string {
  const stats = statsEmpereur(v, j);
  return jetonEmpereur({
    cote: coteDe(j), famille: familleEmpereur(MODELES.get(v.construits.empereurs?.[j] ?? '')?.deck), illustration: vignetteDe(v.construits.empereurs?.[j]),
    atk: o.atk === undefined ? stats.atk : o.atk, pv: o.pv === undefined ? stats.pv : o.pv, marque: o.marque ?? null, couleurAtk: o.couleurAtk, couleurPv: o.couleurPv,
  });
}

/** Étiquette du nom d'un jeton, montrée au survol et, touche Maj maintenue, sur tous les jetons (charte de décembre 2026). */
const etiquetteNom = (nom: string) => `<span class="nom-jeton" aria-hidden="true">${echapper(nomCourt(nom))}</span>`;

/** Les ressources d'un joueur : Pièces d'Or et faveurs des quatre divinités. */
function rendreRessources(v: Vue, j: IdJoueur): string {
  const r = v.joueurs[j];
  const ressource = (cle: Deck | 'dollars', n: number, info: string) =>
    `<span class="ressource res-${cle}${n ? '' : ' vide'}" data-res="${cle}" data-info="${info}">${iconeRessource(cle, n)}</span>`;
  return `<span class="ressources">
      ${ressource('dollars', r.dollars, "Pièces d'Or (PO) : +1 au début de chaque tour ; paient les bâtiments et les cartes universelles.")}
      ${DECKS.map((d) => ressource(d, r.faveurs[d], `Faveurs ${NOMS_DECKS[d]} : paient les cartes de ${NOMS_DECKS[d]}${v.options.faveurDiviniteParTour && diviniteFaveur(v.construits, j) === d ? ` ; +${v.options.faveurDiviniteParTour} au début de chaque tour (divinité de l'Empereur)` : ''}.`)).join('')}
    </span>`;
}

/** Nom d'un joueur : la matière de ses jetons (ivoire ou ébène), son pseudo (un clic ouvre son profil), 1er joueur. */
function identiteJoueur(v: Vue, j: IdJoueur): string {
  return `<span class="identite"><i class="matiere ${coteDe(j) === 'bas' ? 'ivoire' : 'ebene'}" data-info="${nomCamp(j)} : ses jetons ont une tranche ${coteDe(j) === 'bas' ? 'blanche, vers le bas' : 'noire, vers le haut'}."></i><strong>${pseudoDe(j) ? j === session!.joueur ? `${echapper(pseudoDe(j)!)} <span class="meta">(vous)</span>`
      : session?.pilote && j !== session.joueur ? `<span>${echapper(pseudoDe(j)!)}</span>`
      : message?.ordinateur?.joueur === j ? `<span data-info="L'ordinateur : il ne voit ni votre main, ni votre deck, ni votre vrai Empereur.">${echapper(pseudoDe(j)!)}</span>`
      : `<button type="button" class="lien pseudo" data-action="profil" data-pseudo="${echapper(pseudoDe(j)!)}" data-info="Voir le profil de ${echapper(pseudoDe(j)!)} : parties, victoires.">${echapper(pseudoDe(j)!)}</button>` : nomCamp(j)}</strong>${message?.trouvee && !session!.local ? '<span class="meta cote" data-info="Cote du classement : les parties classées arrivent prochainement.">Non classé</span>' : ''}${v.premierJoueur === j && v.tour ? '<span class="meta">1er joueur</span>' : ''}</span>`;
}

/** Un joueur sur une ligne, dans les barres du haut et du bas, sur un écran étroit seulement (sinon : rendreCote). */
function rendreJoueur(v: Vue, j: IdJoueur): string {
  const r = v.joueurs[j];
  const actif = !v.resultat && v.joueurActif === j && v.phase !== 'placement';
  const effets = v.modificateurs.filter((m) => 'joueur' in m.cible && m.cible.joueur === j).length;
  return `<section class="portrait ${campDe(j)}${actif ? ' actif' : ''}" data-joueur="${j}">
    ${identiteJoueur(v, j)}
    ${rendreRessources(v, j)}
    ${campDe(j) === 'lui' || session!.joueur === null ? `<span class="compte-main" data-info="Cartes en main.">${r.tailleMain} carte${r.tailleMain > 1 ? 's' : ''}</span>` : ''}
    ${effets ? `<span class="puce effets" data-info="${echapper(texteModificateurs(v, { joueur: j }))}">${effets} effet${effets > 1 ? 's' : ''} en cours</span>` : ''}
    ${r.mainRevelee && j !== session!.joueur ? `<button class="puce" data-action="liste" data-liste="main" data-joueur="${j}">Main révélée · ${r.mainRevelee.length}</button>` : ''}
  </section>`;
}

/**
 * Le côté d'un joueur (demande de Julian du 18/12/2026 : « mettre toutes les infos des joueurs de chaque côté, droite
 * et gauche », « l'interface actuelle est trop chargée ») : vous à gauche, l'adversaire à droite. De haut en bas : son
 * nom, ses ressources, son deck (un clic pioche quand c'est permis), sa main (l'adversaire), son cimetière, puis ses
 * pions en jeu, une vignette par sorte avec leur nombre (au survol : sa carte et ses pions éclairés sur le plateau).
 */
function rendreCote(v: Vue, j: IdJoueur): string {
  const r = v.joueurs[j];
  const camp = campDe(j);
  const actif = !v.resultat && v.joueurActif === j && v.phase !== 'placement';
  const effets = v.modificateurs.filter((m) => 'joueur' in m.cible && m.cible.joueur === j).length;
  const n = r.tailleMain;
  const pleine = v.options.mainPleineDetruite && n >= v.options.tailleMainMax ? ' Main pleine : la prochaine carte qui y arrive sera détruite.' : '';
  // La main se compte pour l'adversaire (la vôtre est en bas de l'écran) : trois dos en éventail et le nombre.
  // La main de chaque joueur se compte à côté de son cimetière (demande de Julian du 18/12/2026) : trois dos en éventail et le nombre.
  const dosMain = (i: number) => (camp === 'moi' && session!.joueur !== null ? v.construits.divinites[j] ?? 'neutre' : r.dosMain?.[i] ?? 'neutre') as Famille;
  const main = `<span class="main-adverse ${camp}" data-info="${nomCamp(j)} : ${n} carte${n > 1 ? 's' : ''} en main.${pleine}">${Array.from({ length: Math.min(n, 3) }, (_, i) =>
      `<span class="place-dos" style="--i:${i}">${dosHtml(dosMain(i), { largeur: '100%' })}</span>`).join('')}<b>${n}</b><small>en main</small></span>`;
  const nc = r.cimetiere.length;
  const cimetiere = `<button class="cimetiere ${camp}" data-action="liste" data-liste="cimetiere" data-joueur="${j}" ${nc ? '' : 'disabled'} data-info="Cimetière : pions éliminés, sorts joués, bâtiments détruits et cartes défaussées.${nc ? ' Cliquez pour les voir.' : ''}">
      ${iconeDivinite('khim_tay', '#8a7f70', '#15110e', 'icone-crane')}<b>${nc}</b><small>cimetière</small></button>`;
  return `<section class="cote-joueur ${camp}${actif ? ' actif' : ''}" data-joueur="${j}">
    <header class="cote-nom">${identiteJoueur(v, j)}${effets ? `<span class="puce effets" data-info="${echapper(texteModificateurs(v, { joueur: j }))}">${effets} effet${effets > 1 ? 's' : ''}</span>` : ''}</header>
    ${rendreRessources(v, j)}
    <div class="cote-materiel">${pileDe(v, j)}${main}${cimetiere}
      ${r.mainRevelee && j !== session!.joueur ? `<button class="puce" data-action="liste" data-liste="main" data-joueur="${j}">Main révélée · ${r.mainRevelee.length}</button>` : ''}</div>
    ${rendrePionsEnJeu(v, j)}
  </section>`;
}

/** Le deck d'un joueur, en petite pile avec son nombre de cartes ; le vôtre s'illumine quand vous pouvez piocher (un clic pioche). */
function pileDe(v: Vue, j: IdJoueur): string {
  const bas = session!.joueur ?? 0;
  // Le deck adverse montre le dos du joueur, sans couleur : on ne sait pas quelle divinité il joue.
  const d = v.construits.divinites[j] ?? 'neutre';
  const n = v.construits.piles[j];
  const nom = v.options.decksConstruits?.[j]?.nom ?? (d === 'neutre' ? `Deck ${j === v.moi ? 'du joueur' : 'adverse'}` : `Deck ${NOMS_DECKS[d]}`);
  const ok = doitPiocher(v) && j === v.joueurActif;
  const info = `${nom} (${nomCamp(j).toLowerCase()}) : ${n} carte${n > 1 ? 's' : ''}.${n ? '' : v.options.fatigueCroissante ? ` Deck vide : au début de chaque tour, ${v.options.fatigue} dégât${v.options.fatigue > 1 ? 's' : ''} à chaque pion et Empereur, puis le double à chaque tour.` : ` Deck vide : au début de chaque tour, ${v.options.fatigue} dégât${v.options.fatigue > 1 ? 's' : ''} à chaque Empereur.`}${ok ? ' Cliquez pour piocher.' : ''}`;
  return `<button class="pile deck-${d}${j === bas ? ' a-moi' : ' a-lui'}${ok ? ' choisissable' : ''}${v.pioche?.joueur === j ? ' en-cours' : ''}${n ? '' : ' vide'}" data-action="piocher" ${ok ? '' : 'disabled'} data-info="${echapper(info)}">
      <span class="pile-dos">${dosHtml(d, { largeur: '100%' })}</span><b>${n}</b><small>deck</small></button>`;
}

/**
 * Les pions en jeu d'un joueur (demande de Julian du 18/12/2026), en colonne sur son côté : une ligne par sorte de
 * pion (ses Empereurs ensemble, les pions cachés ensemble), son jeton, son nom et leur nombre (« × 8 »). Au survol, ses
 * pions s'éclairent sur le plateau avec leurs déplacements et leur portée (montrerZones) ; un clic montre sa carte en
 * grand.
 */
function rendrePionsEnJeu(v: Vue, j: IdJoueur): string {
  const groupes = new Map<string, VuePion[]>();
  for (const p of v.pions) {
    if (p.proprietaire !== j) continue;
    const cle = p.cache ? 'cache' : p.empereur ? 'empereur' : p.modele;
    groupes.set(cle, [...(groupes.get(cle) ?? []), p]);
  }
  const ordre = [...groupes.entries()].sort(([a, x], [b, y]) => Number(b === 'empereur') - Number(a === 'empereur') || y.length - x.length || nomModele(x[0].modele).localeCompare(nomModele(y[0].modele)));
  const vignettes = ordre.map(([cle, ps]) => {
    const p = ps[0];
    const jeton = cle === 'empereur' ? dessinEmpereur(v, j, { atk: null, pv: null })
      : jetonPion({ cote: coteDe(j), familles: famillesPion(p), rarete: p.cache ? undefined : MODELES.get(p.modele)?.rarete, atk: null, pv: null, cases: 1, illustration: p.cache ? undefined : vignetteDe(p.modele) });
    const nom = cle === 'cache' ? 'Pions cachés' : cle === 'empereur' ? 'Empereurs' : p.nom || nomModele(p.modele);
    return `<div class="recap-ligne" data-uid="${p.uid}" data-uids="${ps.map((q) => q.uid).join(' ')}" aria-label="${echapper(nom)} : ${ps.length}"><span class="recap-jeton">${jeton}</span><span class="recap-nom">${echapper(nom)}</span><span class="recap-nombre${ps.length > 1 ? '' : ' un'}">×${ps.length}</span></div>`;
  }).join('');
  const total = [...groupes.values()].reduce((k, ps) => k + ps.length, 0);
  return `<section class="pions-en-jeu"><h2 class="titre-cote">En jeu <small>${total} pion${total > 1 ? 's' : ''}</small></h2>${vignettes ? `<div class="recap-lignes">${vignettes}</div>` : ''}</section>`;
}

/** Doit-on (ou peut-on) faire la pioche du tour maintenant ? */
function doitPiocher(v: Vue): boolean {
  const moi = session!.joueur;
  if (moi === null || v.resultat || v.decision || v.attente || v.controle || v.joueurActif !== moi || v.pioche) return false;
  return v.phase === 'pioche' || piocheARester(etatVue(v));
}

/** Ce qui reste à faire au joueur actif dans son tour, calculé sur l'état visible. */
interface Restant {
  pioche: 'a_faire' | 'faite' | 'impossible';
  deplacementsRestants: number;
  /** Pions qui peuvent encore se déplacer ou attaquer. */
  pionsActifs: Set<string>;
  attaquants: Set<string>;
  /** Sources (pions et bâtiments) dont l'actif peut être utilisé. */
  actifs: Set<string>;
  /** Bâtiments que les dollars du joueur permettent d'améliorer. */
  ameliorables: Set<string>;
  /** Nombre d'actifs de chaque source (un seul : le bouton l'active directement). */
  nbActifs: Map<string, number>;
  cartesJouables: number;
}

const losange = (plein: boolean) => `<i class="losange${plein ? ' on' : ''}"></i>`;

/** Pioche avant tout (option piocheAvantTout) : tant qu'elle n'est pas faite, rien d'autre n'est possible au joueur actif. */
function bloqueParPioche(v: Vue): boolean {
  return v.joueurActif === session?.joueur && !v.decision && piocheAvantTout(etatVue(v));
}

let restantCache: { vue: Vue; r: Restant | null } | null = null;

/** Actions restantes du tour, pour le joueur qui regarde (null si ce n'est pas son tour). */
function restant(v: Vue): Restant | null {
  if (restantCache?.vue === v) return restantCache.r;
  const moi = session?.joueur;
  let r: Restant | null = null;
  if (moi !== null && moi !== undefined && !v.resultat && !v.decision && !v.attente && !v.controle && v.joueurActif === moi
    && (enPhase(v, 'jeu') || enPhase(v, 'combat') || enPhase(v, 'actifs'))) {
    const e = etatVue(v);
    const mesPions = [...e.pions, ...e.pions.flatMap((t) => (t.passager ? [t.passager] : []))].filter((p) => p.proprietaire === moi);
    r = {
      pioche: piocheARester(e) ? 'a_faire' : v.options.tourLibre && v.piocheFaite ? 'faite' : 'impossible',
      deplacementsRestants: Math.max(0, deplacementsMax(e, moi) - v.pionsDeplaces.length),
      pionsActifs: new Set(), attaquants: new Set(), actifs: new Set(), ameliorables: new Set(), nbActifs: new Map(), cartesJouables: 0,
    };
    const bloque = bloqueParPioche(v);
    const compterActifs = (uid: string) => {
      const o = e.pions.find((x) => x.uid === uid) ?? e.batiments.find((x) => x.uid === uid);
      r!.nbActifs.set(uid, o ? capacitesDe(e, o).filter((c) => c.declencheur === 'actif').length : 0);
    };
    for (const p of bloque ? [] : mesPions) {
      const cibles = ciblesPossibles(e, p.uid);
      const attaque = cibles.pions.length + cibles.batiments.length + cibles.cases.length > 0;
      if (attaque) r.attaquants.add(p.uid);
      if (attaque || deplacementsPossibles(e, p.uid).length) r.pionsActifs.add(p.uid);
      if (aUnActifUtilisable(e, p.uid)) { r.actifs.add(p.uid); compterActifs(p.uid); }
    }
    for (const b of bloque ? [] : e.batiments.filter((x) => x.proprietaire === moi)) {
      if (aUnActifUtilisable(e, b.uid)) { r.actifs.add(b.uid); compterActifs(b.uid); }
      if (enPhase(v, 'jeu') && b.niveau < 3 && v.joueurs[moi].dollars >= v.options.coutAmelioration[(b.niveau + 1) as 2 | 3]) r.ameliorables.add(b.uid);
    }
    if (enPhase(v, 'jeu') && !bloque) r.cartesJouables = v.main.filter((c) => { const m = MODELES.get(c.modele); return m && jouable(e, moi, c, m); }).length;
  }
  restantCache = { vue: v, r };
  return r;
}

/** Bouton du tour quand il n'y a pas d'action libre à faire : ce qu'on attend, et le retour à un choix masqué. */
function boutonAttente(v: Vue): string {
  const moi = session!.joueur;
  const d = v.decision;
  let libelle = 'Tour adverse';
  let action = '';
  if (v.resultat) { libelle = 'Résultat'; action = 'montrer-surcouche'; }
  else if (moi !== null && (d ? d.joueur : v.joueurActif) === moi) {
    libelle = d ? 'Choix en cours' : v.phase === 'placement' ? 'Placement' : v.phase === 'defausse' ? 'Défausse' : v.phase === 'production' ? 'Production' : v.controle ? 'Marionnettes' : 'Pioche';
    if (surcoucheMasquee && cleSurcouche) action = 'montrer-surcouche';
  }
  return `<button class="bouton-tour attente" ${action ? `data-action="${action}"` : 'disabled'}>${libelle}</button>`;
}

/** Infobulle du chrono imposé : qui joue, combien de temps, ce qui arrive à zéro. */
function texteChronoImpose(c: NonNullable<typeof chronoImpose>): string {
  const moi = session?.joueur ?? null;
  const qui = c.joueur === moi ? 'Votre temps' : `Temps de ${pseudoDe(c.joueur) ?? 'votre adversaire'}`;
  const quoi = c.genre === 'placement' ? 'pour placer ses Empereurs' : c.genre === 'mulligan' ? 'pour garder sa main ou en changer' : c.adverse ? 'pour répondre au choix demandé' : 'pour ce tour';
  const suite = c.genre === 'placement' ? 'les Empereurs sont placés d\'office' : c.genre === 'mulligan' ? 'la main est gardée' : c.adverse ? 'la première option est choisie' : `le tour se termine tout seul ; après ${REGLES_EN_LIGNE.chrono.tours_manques_abandon} tours de suite finis ainsi, la partie est perdue par abandon`;
  return `${qui} ${quoi} : ${c.limite} secondes, imposé dans les parties trouvées. À zéro, ${suite}.`;
}

/**
 * Les déplacements restants du tour (demande de Julian du 18/12/2026 : les actifs ne se comptent plus, « seuls les trois
 * déplacements restent », « plus en valeur », puis « tout en haut », pour la symétrie) : une plaque « Déplacements » avec
 * un grand losange d'or par déplacement restant (et un losange vide par déplacement fait), et « 2/3 ». Elle est au milieu
 * de la barre du haut pendant votre tour, et près du bouton du tour sur un écran étroit.
 */
function rendreDeplacements(v: Vue, r: Restant, e = etatVue(v)): string {
  const max = deplacementsMax(e, v.joueurActif);
  const n = r.deplacementsRestants;
  const dispo = n > 0 && r.pionsActifs.size > 0;
  return `<div class="deplacements-tour${dispo ? ' dispo' : ''}${n ? '' : ' epuise'}" data-info="Déplacements : ${n} sur ${max} restants ce tour. Chaque pion déplacé en consomme un (sauf Rapide).">
    <span class="deplacements-titre">Déplacements</span>
    <span class="losanges">${Array.from({ length: max }, (_, i) => losange(i < n)).join('')}</span>
    <span class="deplacements-compte"><b>${n}</b>/${max}</span></div>`;
}

/** Les déplacements restants en haut de l'écran, au milieu, seulement pendant votre tour (rien pendant le tour adverse). */
function deplacementsBarre(v: Vue): string {
  if (v.resultat || v.joueurActif !== (session!.joueur ?? 0)) return '';
  const r = restant(v);
  return r && r.pioche !== 'a_faire' ? rendreDeplacements(v, r) : '';
}

/** Coin bas droit : chrono, bouton « Piocher » ou « Fin du tour » (les déplacements restants sont sur votre côté, sauf sur un écran étroit). */
function rendreTour(v: Vue): string {
  const moi = session!.joueur;
  const r = restant(v);
  const camp = campDe(v.decision?.joueur ?? v.joueurActif);
  const limite = v.options.chronoSecondes;
  const ci = chronoImpose;
  const chronoHtml = ci && !v.resultat
    ? `<span class="chrono impose${ci.joueur === moi ? ' a-moi' : ''}" data-limite="${ci.limite}" data-debut="${ci.fin - ci.limite * 1000}" data-impose="1" data-info="${echapper(texteChronoImpose(ci))}"><span class="temps"></span></span>`
    : limite && !v.resultat && v.tour ? `<span class="chrono" data-limite="${limite}" data-debut="${chrono.debut}" data-info="Temps par tour : ${limite} secondes. Le temps écoulé est signalé, il ne met pas fin au tour."><span class="temps"></span></span>` : '';
  if (!r) {
    // Pas à vous d'agir : l'état de la partie, sans bouton actif (les choix à faire s'affichent en grand ailleurs).
    const info = moi === null || v.joueurActif !== moi || v.attente || !message!.sieges[1] ? consigne(v) : '';
    return `<section class="tour ${camp}"><div class="indicateurs-tour">${chronoHtml}</div>
      ${boutonAttente(v)}
      ${info ? `<div class="consigne">${info}</div>` : ''}</section>`;
  }
  const e = etatVue(v);
  const bloque = r.pioche === 'a_faire';
  const suivant: Partial<Record<Phase, string>> = { jeu: 'Au combat', combat: 'Aux actifs', actifs: 'Fin du tour' };
  const libelle = v.options.tourLibre ? 'Fin du tour' : suivant[v.phase] ?? 'Suite';
  // Les actifs ne sont plus comptés (tous se déclenchent) : seuls les déplacements restent, sur votre côté ; ici, pour un écran étroit.
  const indicateurs = bloque ? '' : rendreDeplacements(v, r, e);
  const bouton = bloque
    ? '<button class="bouton-tour pioche" data-action="piocher"><span class="lueur-tour" aria-hidden="true"></span><span class="reflet-tour" aria-hidden="true"></span>Piocher</button>'
    : `<button class="bouton-tour${r.pionsActifs.size || r.actifs.size || r.cartesJouables ? '' : ' plus-rien'}${finAConfirmer ? ' a-confirmer' : ''}" data-action="passer" data-info="Finir le tour. Raccourcis : Espace finit le tour, Tab choisit le pion suivant qui peut agir, A utilise l'actif du pion choisi."><span class="lueur-tour" aria-hidden="true"></span><span class="reflet-tour" aria-hidden="true"></span>${finAConfirmer ? 'Confirmer ?' : libelle}</button>`;
  return `<section class="tour ${camp} a-moi"><div class="indicateurs-tour">${indicateurs}${chronoHtml}</div>${bouton}</section>`;
}

function rendreTable(v: Vue, ind: Indications): string {
  const bas = session!.joueur ?? 0;
  return `${rendreRangee(v, ind, autre(bas), 'haut')}${rendrePlateau(v, ind)}${rendreRangee(v, ind, bas, 'bas')}`;
}

/** Les 8 niches d'un camp : un bâtiment y est un jeton carré (niveau en losanges, PV à droite). */
function rendreRangee(v: Vue, ind: Indications, j: IdJoueur, cote: 'haut' | 'bas'): string {
  const cellules: string[] = [];
  const r = restant(v);
  for (let ecran = 0; ecran < LARGEUR; ecran++) {
    const x = session?.joueur === 1 ? LARGEUR - 1 - ecran : ecran;
    const b = v.batiments.find((z) => z.proprietaire === j && z.colonne === x);
    const classes = ['emplacement', campDe(j)];
    const m = b ? MODELES.get(b.modele) : undefined;
    if (b) classes.push('occupe');
    if (j === ind.rangeePose && ind.emplacements.includes(x)) classes.push('pose');
    if (b && ind.ciblesBatiments.has(b.uid)) classes.push('cible');
    if (b && ind.choix.has(`b:${b.uid}`)) classes.push('option');
    if (b && v.decision?.source === b.uid) classes.push('source-choix');
    if (b && selection?.type === 'batiment' && selection.uid === b.uid) classes.push('selection');
    if (b && r?.ameliorables.has(b.uid)) classes.push('ameliorable');
    if (b && r?.actifs.has(b.uid)) classes.push('a-un-actif');
    const jeton = b ? jetonBatiment({
      cote, familles: m ? famillesCadre({ famille: m.deck, coutFaveurs: m.coutFaveurs }) : ['universelles'], rarete: m?.rarete, niveau: b.niveau, pv: b.pv,
      couleurPv: b.pv < b.pvMax ? BAISSE : undefined, illustration: vignetteDe(b.modele),
    }) + etiquetteNom(nomModele(b.modele)) : '';
    const marque = b && r?.ameliorables.has(b.uid) ? `<i class="marque-amelioration" data-info="Amélioration possible : ${v.options.coutAmelioration[(b.niveau + 1) as 2 | 3]} PO. Maintenez le clic sur le bâtiment, puis relâchez sur « Améliorer ».">${ICONE_AMELIORER}</i>` : '';
    cellules.push(garde(`<button class="${classes.join(' ')}" data-action="emplacement" data-joueur="${j}" data-colonne="${x}"${b ? ` data-uid="${b.uid}" data-apercu="${b.modele}"` : ''} aria-label="${b ? echapper(nomModele(b.modele)) : `Emplacement ${COLONNES[x]}`}">${jeton}${marque}</button>`));
  }
  return `<div class="rangee-batiments ${cote}">${cellules.join('')}</div>`;
}


/** Infobulle d'un effet spécial du plateau : « Case infectée : un pion non Corrompu… » (data/lexique.json). */
function infoEffet(id: string, repli: string): string {
  const x = effetSpecial(id);
  return x ? `${x.nom} : ${x.rappel.charAt(0).toUpperCase()}${x.rappel.slice(1)}.` : `${repli}.`;
}


function rendrePlateau(v: Vue, ind: Indications): string {
  const moi = session!.joueur;
  const e = etatVue(v);
  const morceaux: string[] = [];
  for (let y = 0; y < rangees(); y++) {
    for (let x = 0; x < LARGEUR; x++) {
      const { ligne, colonne } = versEcran(x, y);
      const classes = ['case'];
      if (dansZoneDeploiement(e, 0, y)) classes.push(moi === 1 ? 'zone-lui' : 'zone-moi');
      if (dansZoneDeploiement(e, 1, y)) classes.push(moi === 1 ? 'zone-moi' : 'zone-lui');
      const infectee = v.casesInfectees.some((c) => c.x === x && c.y === y);
      const detruite = v.casesDetruites.some((c) => c.x === x && c.y === y);
      const cendree = v.casesCendrees.find((c) => c.x === x && c.y === y);
      const fleurie = v.casesFleuries.some((c) => c.x === x && c.y === y);
      if (detruite) classes.push('detruite');
      if (infectee) classes.push('infectee');
      if (fleurie) classes.push('fleurie');
      if (cendree) classes.push('cendree');
      if (ind.deplacements.some((c) => c.x === x && c.y === y)) classes.push('deplacement');
      if (ancrePose(ind, x, y)) classes.push('pose');
      if (placementVrai && placementVrai.x === x && placementVrai.y === y) classes.push('choisie');
      if (ind.choix.has(`c:${x},${y}`)) classes.push('option');
      if (ind.ciblesCases.some((c) => c.x === x && c.y === y)) classes.push('cible-case');
      if (v.rails.some((r) => r.y === y && x >= r.x && x < r.x + r.longueur)) classes.push('rail');
      const piege = v.pieges.find((z) => z.x === x && z.y === y);
      if (piege) classes.push('piege');
      const infos = [
        piege ? `${infoEffet(`piege-${piege.type}`, `Piège (${piege.type})`)} Posé par ${nomJoueur(piege.proprietaire, false)}.` : '',
        infectee ? infoEffet('case-infectee', 'Case infectée') : '', detruite ? infoEffet('case-detruite', 'Case détruite') : '',
        fleurie ? infoEffet('case-fleurie', 'Case fleurie') : '',
        cendree ? `${infoEffet('ciel-cendre', 'Ciel cendré')} Cendrée par ${nomJoueur(cendree.joueur, false)}${cendree.jusqua !== undefined ? ", jusqu'à son prochain tour" : ''}.` : '',
      ].filter(Boolean);
      const info = infos.length ? ` data-info="${echapper(infos.join(' '))}"` : '';
      morceaux.push(garde(`<button class="${classes.join(' ')}" style="grid-row:${ligne};grid-column:${colonne}" data-action="case" data-x="${x}" data-y="${y}" aria-label="Case ${nomCase({ x, y })}"${info}>${infectee ? MARQUE_INFECTION : ''}${fleurie ? MARQUE_FLEUR : ''}${piege ? MARQUE_PIEGE : ''}${cendree ? voileCendre(cendree.joueur === moi) : ''}</button>`));
    }
  }
  for (const p of v.pions) morceaux.push(garde(rendrePion(v, p, ind)));
  provisoires(v).forEach((pr, i) => morceaux.push(rendreProvisoire(v, pr, i + 1)));
  return `<div class="plateau">${morceaux.join('')}</div>`;
}

/**
 * Ce que le joueur a déjà choisi et que le plateau ne montre pas encore : son vrai Empereur pendant le placement (les
 * deux Empereurs partent ensemble), et les pions ou pièges d'un effet qui en pose plusieurs (toutes les cases sont
 * choisies avant qu'aucun n'arrive : la question suivante les rappelle, `decision.poses`).
 */
function provisoires(v: Vue): { case: Case; modele: string }[] {
  if (v.phase === 'placement' && placementVrai) return [{ case: placementVrai, modele: 'empereur' }];
  return v.decision?.poses ?? [];
}

/** Jeton provisoire : le pion tel qu'il arrivera, cerclé de pointillés, avec son rang dans la pose. */
function rendreProvisoire(v: Vue, pr: { case: Case; modele: string }, rang: number): string {
  const j: IdJoueur = v.decision?.joueur ?? session!.joueur ?? 0;
  const m = MODELES.get(pr.modele);
  const jeton = JETONS.get(pr.modele);
  const largeur = m?.largeur ?? 1;
  const debut = versEcran(pr.case.x, pr.case.y), fin = versEcran(pr.case.x + largeur - 1, pr.case.y);
  const place = `grid-row:${debut.ligne};grid-column:${Math.min(debut.colonne, fin.colonne)} / span ${largeur}`;
  if (pr.modele === 'piege') return `<span class="provisoire de-piege" style="${place}" aria-label="Piège posé en ${nomCase(pr.case)}">${MARQUE_PIEGE}</span>`;
  const empereur = pr.modele === 'empereur';
  const dessin = empereur
    ? dessinEmpereur(v, j, { marque: 'vrai' })
    : m ? jetonPion({ cote: coteDe(j), familles: famillesCadre({ famille: m.deck, coutFaveurs: m.coutFaveurs }), rarete: m.rarete, atk: m.atk, pv: m.pv, cases: largeur, illustration: vignetteDe(m.id) })
      : jeton ? jetonPion({ cote: coteDe(j), familles: [FAMILLES_JETONS.get(pr.modele) ?? 'universelles'], atk: jeton.atk, pv: jeton.pv, illustration: vignetteDe(pr.modele) }) : '';
  if (!dessin) return '';
  const nom = empereur ? 'Vrai Empereur' : m?.nom ?? jeton?.nom ?? '';
  return `<div class="pion provisoire ${campDe(j)}${empereur ? ' empereur vrai' : ''}${largeur > 1 ? ' large' : ''}" style="${place}" data-info="${echapper(nom)} : déjà placé en ${nomCase(pr.case)}, il arrivera avec les autres.">
    ${dessin}${empereur ? '' : `<span class="rang-pose">${rang}</span>`}</div>`;
}

/** Familles de la bordure d'un pion : la divinité de sa carte (partagée pour un hybride), celle de son jeton, or pour un Empereur. */
/** Fiche d'un pion du plateau : sa carte, ou son jeton (effet écrit compris), ou « Pion caché » (Ciel cendré). */
function ficheDuPion(p: VuePion) {
  const j = JETONS.get(p.modele);
  return fichePion(p, MODELES.get(p.modele), j?.nom, FAMILLES_JETONS.get(p.modele), j?.ambiance, j?.effet);
}

function famillesPion(p: VuePion): Famille[] {
  if (p.cache) return ['neutre'];
  if (p.empereur) return ['neutre'];
  const m = MODELES.get(p.modele);
  return m ? famillesCadre({ famille: m.deck, coutFaveurs: m.coutFaveurs }) : [FAMILLES_JETONS.get(p.modele) ?? 'universelles'];
}

/** Un pion : jeton rond vu du dessus, sans nom (sa carte s'affiche à gauche au survol et à la sélection). */
function rendrePion(v: Vue, p: VuePion, ind: Indications): string {
  const debut = versEcran(p.x, p.y), fin = versEcran(p.x + p.largeur - 1, p.y);
  const colonne = Math.min(debut.colonne, fin.colonne);
  const m = MODELES.get(p.modele);
  const classes = ['pion', campDe(p.proprietaire)];
  if (p.cache) classes.push('cache');
  if (p.empereur) classes.push('empereur', p.empereur === 'vrai' ? 'vrai' : p.empereur === 'faux' ? 'leurre' : 'inconnu');
  if (p.largeur > 1) classes.push('large');
  if (selection?.type === 'pion' && selection.uid === p.uid) classes.push('selection');
  if (ind.ciblesPions.has(p.uid)) classes.push('cible');
  if (ind.choix.has(`p:${p.uid}`)) classes.push('option');
  if (v.decision?.source === p.uid) classes.push('source-choix');
  const r = restant(v);
  if (r && p.proprietaire === v.joueurActif) {
    if (r.pionsActifs.has(p.uid)) classes.push('peut-agir');
    else if (!r.actifs.has(p.uid)) classes.push('fatigue');
    if (r.actifs.has(p.uid)) classes.push('a-un-actif');
  }
  if (deplacable(v, p)) classes.push('deplacable');
  const base = statsBase(p);
  // Pion et son double (Leopold De Ponce) : comme pour les Empereurs, seul leur propriétaire sait lequel est le vrai
  // (la vue donne « inconnu » à l'adversaire et aux spectateurs).
  const fauxDouble = !!p.double && p.leurre === true;
  const vraiDouble = !!p.double && !p.leurre && p.proprietaire === session?.joueur;
  const couleurs = { couleurAtk: couleurAtk(p.atk, base.atk), couleurPv: couleurPv(p.pv, p.pvMax, base.pv) };
  const jeton = p.empereur
    ? dessinEmpereur(v, p.proprietaire, { marque: p.empereur === 'vrai' ? 'vrai' : p.empereur === 'faux' ? 'leurre' : null, atk: p.atk, pv: p.pv, ...couleurs })
    : jetonPion({ cote: coteDe(p.proprietaire), familles: famillesPion(p), rarete: p.cache ? undefined : m?.rarete, atk: p.cache ? null : p.atk, pv: p.cache ? null : p.pv, cases: p.largeur, ...couleurs, illustration: p.cache ? undefined : vignetteDe(p.modele) });
  return `<button class="${classes.join(' ')}" style="grid-row:${debut.ligne};grid-column:${colonne} / span ${p.largeur}" data-action="pion" data-uid="${p.uid}"${p.cache ? '' : ` data-modele="${echapper(p.modele)}"`}${!p.cache && p.motsCles.length ? ` data-mots-cles="${echapper(p.motsCles.join(','))}"` : ''} aria-label="${echapper(p.nom)}${p.empereur === 'vrai' ? ' (votre vrai Empereur)' : p.empereur === 'faux' ? ' (votre Faux-Empereur, un leurre)' : vraiDouble ? ' (le vrai)' : fauxDouble ? ' (le faux, un leurre)' : ''}">
    ${jeton}${classes.includes('peut-agir') ? `<span class="marque-agir${r?.attaquants.has(p.uid) ? ' attaque' : ''}"></span>` : ''}${etiquetteNom(p.cache ? 'Pion caché' : p.nom || 'Pion')}${p.passager ? '<span class="passager" data-info="Abrite un pion.">⌂</span>' : ''}${vraiDouble ? '<span class="ruban vrai">Vrai</span>' : fauxDouble ? '<span class="ruban leurre">Leurre</span>' : ''}
  </button>`;
}

/** Ce pion peut-il être pris et glissé maintenant (le sien, en phase de combat) ? */
function deplacable(v: Vue, p: VuePion): boolean {
  const moi = session?.joueur;
  if (moi === null || moi === undefined || !enPhase(v, 'combat') || v.decision || v.attente || v.resultat || v.pioche || bloqueParPioche(v)) return false;
  if (v.controle) return p.proprietaire === v.joueurActif;
  return v.joueurActif === moi && p.proprietaire === moi;
}


/** Ce qu'on attend, en une phrase, quand ce n'est pas à vous d'agir. */
function consigne(v: Vue): string {
  const moi = session!.joueur;
  if (v.resultat) return '';
  if (!message!.sieges[1]) return "En attente de l'adversaire.";
  if (v.attente) return `${echapper(nomJoueur(v.attente.joueur))} doit faire un choix (${echapper(nomModele(v.attente.modele))}).`;
  if (moi === null) return `Phase : ${LIBELLES_PHASES[v.phase]}.`;
  if (v.joueurActif !== moi) {
    const p = v.pioche;
    if (v.phase === 'pioche_depart') return v.construits.mulligan[v.joueurActif] ? `${echapper(nomJoueur(v.joueurActif))} choisit les cartes de sa main de départ à remplacer.` : '';
    return p ? `Voyance : il regarde ${p.nombre} cartes de son deck.` : v.options.tourLibre ? '' : `Phase : ${LIBELLES_PHASES[v.phase]}.`;
  }
  return '';
}

/** Le choix se fait-il sur des cartes (affiché en grand, par-dessus le plateau) ? */
function decisionEnCartes(d: Decision): boolean {
  const plateau = d.options.some((o) => 'pion' in o || 'batiment' in o || 'case' in o);
  return d.options.every((o) => 'carte' in o) || (!!d.cartes?.length && !plateau);
}

/** Un effet facultatif (« vous pouvez… ») : le moteur demande seulement « oui » ou rien. */
const estConfirmation = (d: Decision): boolean => d.facultatif && d.options.length === 1 && 'choix' in d.options[0]! && d.options[0].choix === 'oui';

/** Bouton qui refuse un choix facultatif : il dit ce qui se passe (rien), au lieu d'un « Refuser » sec. */
function boutonRefus(d: Decision, petit = false): string {
  const libelle = estConfirmation(d) ? 'Non, passer' : 'Ne rien choisir';
  return `<button class="bouton${petit ? ' petit' : ''} refus" data-action="choisir" data-index="-1" data-info="Cet effet est facultatif : il s'arrête là, sans rien faire.">${libelle}</button>`;
}

function boutonsDecision(d: Decision): string {
  const boutons = d.options.map((o, i) => ({ o, i })).filter(({ o }) => !('carte' in o))
    .map(({ o, i }) => estConfirmation(d)
      ? `<button class="bouton principal" data-action="choisir" data-index="${i}">Oui, appliquer l'effet</button>`
      : `<button class="bouton" data-action="choisir" data-index="${i}">${echapper(texteOption(o))}</button>`);
  if (d.facultatif) boutons.push(boutonRefus(d));
  return boutons.join('');
}

/** « Demandé par Archer du Val'Helm, en C4 » : le pion ou le bâtiment dont l'effet pose la question (entouré d'or sur le plateau). */
function origineChoix(v: Vue, d: Decision): string {
  if (!d.source) return '';
  const p = v.pions.find((x) => x.uid === d.source);
  if (p) return `Demandé par ${echapper(p.nom)}, en ${nomCase(p)}${p.proprietaire === session?.joueur ? '' : ' (adverse)'}.`;
  const b = v.batiments.find((x) => x.uid === d.source);
  return b ? `Demandé par ${echapper(nomModele(b.modele))}, colonne ${COLONNES[b.colonne]}.` : '';
}


/** Surcouche plein écran : choix à faire avant tout le reste (deck, cartes de la pioche, choix d'un effet), fin de partie. */
let surcoucheMasquee = false;
let cleSurcouche = '';
/** La pioche du tour doit-elle être faite maintenant, avant tout le reste ? */
function piocheImmediate(v: Vue): boolean {
  return doitPiocher(v) && (v.phase === 'pioche' || piocheAvantTout(etatVue(v)));
}

const titrePioche = (v: Vue): string => `Tour ${tourAffiche(v.tour)} · pioche`;

/** Cartes de la main de départ que le joueur a marquées pour le mulligan. */
let aRemplacer = new Set<string>();

/**
 * Main de départ : les 7 cartes en grand ; un clic marque celles à remplacer (elles retournent dans le deck, qui est
 * mélangé, et le joueur en pioche autant), une seule fois.
 */
function rendreMulligan(v: Vue): string {
  const n = aRemplacer.size;
  // Toutes les cartes sur une rangée (7 depuis le 13/12/2026) : la largeur se partage celle de l'écran.
  const nb = Math.max(1, v.main.length);
  const largeur = `min(calc(13rem * var(--zoom-cartes, 1)), calc((94vw - ${nb - 1} * 1.1rem) / ${nb}), 46vh)`;
  const cartes = v.main.map((c, i) => avecLoupe(carteDe(c, { action: 'mulligan-carte', largeur, classes: ['a-choisir', 'grande'] }), i, aRemplacer.has(c.uid) ? 'a-remplacer' : ''));
  const deck = v.options.decksConstruits?.[session!.joueur ?? 0]?.nom;
  return `<div class="draft draft-mulligan"><span class="sur-titre">Main de départ${deck ? ` · ${echapper(deck)}` : ''}</span><h2>Gardez ou remplacez</h2>
    <p>Cliquez les cartes à remplacer : elles retournent dans votre deck, qui est mélangé, et vous en piochez autant. Une seule fois.</p>
    <div class="cartes-draft" style="--n:${v.main.length}">${cartes.join('')}</div>
    <div class="actions"><button class="bouton principal" data-action="mulligan">${n ? `Remplacer ${n} carte${n > 1 ? 's' : ''}` : 'Garder ma main'}</button>
      <button class="bouton petit discret" data-action="masquer-surcouche">Voir le plateau</button></div></div>`;
}

/** Pioche du tour, en grand au milieu de l'écran : le deck du joueur, qu'un clic pioche. */
function choixPioche(v: Vue, moi: IdJoueur): string {
  const d = v.construits.divinites[moi] ?? 'neutre';
  const n = v.construits.piles[moi];
  const nom = v.options.decksConstruits?.[moi]?.nom ?? (d === 'neutre' ? 'Votre deck' : `Deck ${NOMS_DECKS[d]}`);
  const regardees = cartesAPiocher(etatVue(v), moi);
  return `<div class="draft draft-deck"><span class="sur-titre">${titrePioche(v)}</span><h2>Piochez votre carte</h2>
    <p>${regardees > 1 ? `Voyance : vous regarderez les ${regardees} premières cartes de votre deck et en garderez une ; les autres ${v.options.voyanceCimetiere && !v.options.voyanceSousLeDeck ? 'iront au cimetière' : 'passeront sous le deck'}.` : 'La carte du dessus de votre deck va dans votre main.'}</p>
    <div class="decks-grands un-deck"><button class="grand-deck deck-${d}" data-action="piocher">
      ${dosHtml(d, { largeur: '100%' })}
      <span class="theme-deck">${echapper(nom)}</span>
      <span class="taille-deck">${n} carte${n > 1 ? 's' : ''}</span>
    </button></div>
    <div class="actions"><button class="bouton petit discret" data-action="masquer-surcouche">Voir le plateau</button></div></div>`;
}

/** Pioche dont le paquet a déjà été ouvert à l'écran, et celle dont le son a été joué : l'ouverture ne se rejoue pas. */
let paquetOuvert = '';
let paquetSonne = '';

const RANG_RARETE: Record<string, number> = { Commun: 0, Rare: 1, Épique: 2 };
const CLASSE_RARETE = ['commun', 'rare', 'epique'];

/**
 * Voyance : les cartes regardées, à garder. À leur arrivée (demandes de Julian du 12/12/2026), un paquet au dos du deck
 * explose et les cartes en sortent ; une carte rare porte un halo d'argent et un reflet, une épique des rayons d'or.
 * Le paquet ne s'ouvre qu'une fois par pioche : pas au retour de « Voir le plateau ».
 */
function draftPioche(v: Vue, cle: string): string {
  const p = v.pioche!;
  const rangs = p.cartes!.map((c) => RANG_RARETE[MODELES.get(c.modele)?.rarete ?? ''] ?? 0);
  const neuf = paquetOuvert !== cle && reglages().vitesseAnimations > 0;
  paquetOuvert = cle;
  const dos = dosHtml(p.deck, { largeur: '100%' });
  const paquet = neuf ? paquetQuiExplose(dos, `deck-${p.deck} tirage-${CLASSE_RARETE[Math.max(...rangs)]}`, ` data-cle="${cle}"`) : '';
  return `<div class="draft draft-pioche${neuf ? '' : ' deja-vu'}"><span class="sur-titre">${titrePioche(v)} · Voyance</span><h2>Gardez une carte</h2>
    <p>${v.options.voyanceCimetiere && !v.options.voyanceSousLeDeck ? 'Les autres vont au cimetière.' : 'Les autres passent sous votre deck.'}</p>
    <div class="scene-pioche">${paquet}<div class="cartes-draft" style="--n:${p.cartes!.length}">${p.cartes!.map((c, i) => avecLoupe(carteDe(c, { action: 'garder', donnees: { index: i }, largeur: tailleZoomee('15rem', 22, 52), classes: ['a-choisir', 'grande'] }), i, rangs[i] ? `tirage-${CLASSE_RARETE[rangs[i]!]}` : '')).join('')}</div></div>
    <div class="actions"><button class="bouton petit discret" data-action="masquer-surcouche">Voir le plateau</button></div></div>`;
}

/** Écus gagnés par la partie en ligne qui vient de finir (étape 6), cherchés une fois par partie. */
let gainFin: { code: string; gain: { montant: number; detail: string } | null; sans: string | null } | null = null;

function chercherGain(code: string, essai = 0): void {
  void fetch(`/api/boutique/gain?partie=${encodeURIComponent(code)}`).then((r) => (r.ok ? r.json() : null)).then((d: { gain: { montant: number; detail: { raison: string; montant: number }[] } | null } | null) => {
    if (gainFin?.code !== code) return;
    // Le serveur compte les gains juste après la fin : on lui laisse un instant.
    if (!d?.gain) { if (essai < 5) setTimeout(() => chercherGain(code, essai + 1), 700); return; }
    const g = d.gain;
    if (g.montant > 0) gainFin.gain = { montant: g.montant, detail: g.detail.map((x) => `${x.raison} ${x.montant}`).join(' · ') };
    else gainFin.sans = `Aucune ${maBoutique()?.monnaie.singulier ?? 'pièce d\'or'} pour cette partie : ${g.detail[0]?.raison ?? 'pas de gain'}.`;
    actualiserBoutique();
    rendre();
  }, () => { /* sans réponse, l'écran de fin ne dit rien des pièces d'or */ });
}

/** Les pièces d'or de la partie terminée : undefined pour une partie sans enjeu (seul, spectateur). */
function gainDe(code: string): Pick<DonneesFin, 'gain' | 'sansGain'> {
  if (session?.pilote) return { gain: null, sansGain: pilote?.sansGain ?? 'Partie d\'entraînement.' };
  if (message?.ordinateur) return { gain: null, sansGain: `Contre l'ordinateur : aucune ${maBoutique()?.monnaie.singulier ?? 'pièce d\'or'} pour l'instant.` };
  if (gainFin?.code !== code) { gainFin = { code, gain: null, sans: null }; chercherGain(code); }
  return gainFin.gain ? { gain: gainFin.gain } : { gain: null, sansGain: gainFin.sans ?? 'Décompte en cours…' };
}

/** Fin de partie (consignes d'Eliot du 19/12/2026) : issue, phrase, les deux joueurs et leurs Empereurs, bilan, gains. */
function donneesFin(v: Vue): DonneesFin {
  const r = v.resultat!;
  const moi = session!.joueur;
  const neutre = session!.local || moi === null;
  // La phrase de la charte quand un vrai Empereur est tombé ; sinon la raison donnée par le moteur (abandon, nulle).
  const efface = r.vainqueur !== null && /vrai Empereur adverse/.test(r.raison);
  const abandon = r.vainqueur !== null && /^Abandon/.test(r.raison);
  const parTemps = /chrono/.test(r.raison);
  const perdant = r.vainqueur === null ? null : autre(r.vainqueur);
  const nomPerdant = perdant === null ? '' : pseudoDe(perdant) ?? `le joueur ${perdant + 1}`;
  const texte = abandon
    ? neutre ? `Abandon de ${nomPerdant}${parTemps ? ' : trop de tours finis par le chrono' : ''}.`
      : r.vainqueur === moi ? `Victoire par abandon : ${parTemps ? `${nomPerdant} a laissé le chrono finir ${REGLES_EN_LIGNE.chrono.tours_manques_abandon} tours de suite` : `${nomPerdant} a abandonné`}.`
        : parTemps ? `Défaite par abandon : le chrono a fini ${REGLES_EN_LIGNE.chrono.tours_manques_abandon} de vos tours de suite.` : 'Vous avez abandonné la partie.'
    : r.vainqueur === null && /vrai/.test(r.raison) ? 'Les deux véritables Empereurs ont été effacés.'
    : !efface ? r.raison : neutre ? `Le véritable Empereur du joueur ${autre(r.vainqueur!) + 1} a été effacé.`
    : r.vainqueur === moi ? 'Le véritable Empereur adverse a été effacé.' : 'Votre véritable Empereur a été effacé.';
  // À gauche vous (ou le joueur 1), à droite l'adversaire ; leurs decks sont révélés à la fin.
  const [gauche, droite]: [IdJoueur, IdJoueur] = moi === 1 ? [1, 0] : [0, 1];
  const decks = v.options.decksConstruits;
  const joueur = (j: IdJoueur): JoueurFin => {
    const emp = v.construits.empereurs?.[j] ?? decks?.[j]?.empereur ?? null;
    const lab = neutre ? `Joueur ${j + 1}` : j === moi ? 'Vous' : session!.pilote ? 'Adversaire' : message?.ordinateur ? `Ordinateur · ${NOMS_NIVEAUX[message.ordinateur.niveau]}` : message?.trouvee ? 'Adversaire · non classé' : 'Votre ami';
    const nom = session!.local ? `Joueur ${j + 1}` : message?.ordinateur?.joueur === j ? 'Ordinateur' : pseudoDe(j) ?? (j === moi ? compteActuel()?.pseudo ?? 'Vous' : `Joueur ${j + 1}`);
    return { lab, nom, deck: decks?.[j]?.nom ?? '', emp, empNom: emp ? MODELES.get(emp)?.nom ?? '' : '' };
  };
  const monnaie = maBoutique()?.monnaie.pluriel ?? 'pièces d\'or';
  return {
    issue: r.vainqueur === null ? 'nulle' : neutre ? 'neutre' : r.vainqueur === moi ? 'victoire' : 'defaite',
    titre: r.vainqueur === null ? 'Partie nulle' : neutre ? `Joueur ${r.vainqueur + 1} l'emporte` : r.vainqueur === moi ? 'Victoire' : 'Défaite',
    texte, tours: tourAffiche(v.tour), pionsElimines: message!.bilan.pionsElimines, cartesJouees: message!.bilan.cartesJouees,
    joueurs: [joueur(gauche), joueur(droite)],
    vainqueur: r.vainqueur === null ? null : r.vainqueur === gauche ? 0 : 1,
    ...(neutre || session!.pilote ? {} : gainDe(session!.code)),
    ...(session!.pilote && pilote?.fin ? { tutoriel: pilote.fin(r.vainqueur) } : {}),
    monnaie: monnaie.charAt(0).toUpperCase() + monnaie.slice(1),
    revanche: moi !== null && !session!.pilote,
    choixRevanche: revancheDeck && !session!.local && !session!.pilote ? htmlChoixRevanche() : '',
    changerDeck: session!.pilote ? null : session!.local ? 'jouer-seul' : moi === null ? null : message?.ordinateur ? 'ordinateur' : message?.trouvee ? 'trouver' : 'rejoindre',
  };
}

/**
 * Revanche (demande de Julian du 21/12/2026 : « revanche doit nous fournir la possibilité de changer de deck ») : le
 * deck choisi pour la revanche ; null tant que le choix n'est pas ouvert. « Revanche » ouvre ce choix sur l'écran de fin
 * (le deck de la partie déjà coché), « Lancer la revanche » l'envoie au serveur avec ce deck.
 */
let revancheDeck: ChoixDeck | null = null;

function htmlChoixRevanche(): string {
  const autreJ = session?.joueur === 1 ? 0 : 1;
  const propose = message?.revanche ? `${pseudoDe(autreJ as IdJoueur) ?? 'Votre adversaire'} vous propose une revanche. ` : '';
  const texte = message?.ordinateur ? 'L\'ordinateur garde son deck.' : `${propose}Votre adversaire garde le sien, ou en choisit un autre de son côté.`;
  return `<div class="zrv-fond" data-action="revanche-fermer"><section class="zrv" role="dialog" aria-label="Revanche : choisir son deck">
    <p class="zrv-sur">Revanche</p><h2>Avec quel deck ?</h2><p class="zrv-texte">${echapper(texte)}</p>
    <div class="zrv-liste">${lignesDecksCompactes({ actuel: revancheDeck, action: 'revanche-deck', cle: 'revanche' })}</div>
    <div class="zrv-bas"><button type="button" class="zrv-annuler" data-action="revanche-fermer">Annuler</button><button type="button" class="zrv-go" data-action="revanche-lancer"${revancheDeck && raisonChoix(revancheDeck) === null ? '' : ' disabled'}><b>Lancer la revanche</b><u aria-hidden="true">›</u></button></div>
  </section></div>`;
}

function rendreSurcouche(v: Vue): string {
  const moi = session!.joueur;
  let cle = '';
  let contenu = '';
  const d = v.decision;
  if (v.resultat) {
    cle = 'fin';
    contenu = rendreFinDePartie(donneesFin(v));
  } else if (d && moi !== null && decisionEnCartes(d)) {
    const enCartes = d.options.every((o) => 'carte' in o);
    const cartes = enCartes
      ? d.options.map((o, i) => avecLoupe(carteDe((o as { carte: Carte }).carte, { action: 'choisir', donnees: { index: i }, largeur: tailleZoomee('14rem', 22, 52), classes: ['a-choisir', 'grande'] }), i))
      : (d.cartes ?? []).map((c, i) => avecLoupe(carteDe(c, { largeur: tailleZoomee('14rem', 22, 52), classes: ['grande'], vignette: true }), i));
    cle = `decision:${v.nombreActions}`;
    contenu = `<div class="draft"><span class="sur-titre">Choix à faire</span><h2>${echapper(nomModele(d.modele))}</h2><p>${echapper(d.consigne)}</p>
      <div class="cartes-draft">${cartes.join('')}</div>
      <div class="actions grands-choix">${boutonsDecision(d)}<button class="bouton petit discret" data-action="masquer-surcouche">Voir le plateau</button></div></div>`;
  } else if (d && moi !== null && !decisionSurPlateau(d)) {
    // Choix sans carte ni élément du plateau (un nombre, une option, un deck) : en grand aussi, avec la carte qui le
    // demande, pour qu'on lise ce qu'on valide (demande de Julian du 15/12/2026 : « certaines validations ne sont pas claires »).
    cle = `decision:${v.nombreActions}`;
    const m = MODELES.get(d.modele);
    const carte = m ? `<div class="carte-du-choix">${avecLoupe(carteHtml(ficheModele(m), { largeur: tailleZoomee('13rem', 20, 40), classes: ['grande'] }))}</div>` : '';
    const question = estConfirmation(d) ? 'Cet effet est facultatif. Voulez-vous l\'appliquer ?' : d.consigne;
    const origine = origineChoix(v, d);
    contenu = `<div class="draft choix-simple${carte ? ' avec-carte' : ''}">${carte}<div class="texte-du-choix"><span class="sur-titre">${estConfirmation(d) ? 'Effet facultatif' : 'Choix à faire'}</span><h2>${echapper(nomModele(d.modele))}</h2><p class="question">${echapper(question)}</p>${origine ? `<p class="meta">${origine}</p>` : ''}
      <div class="actions grands-choix">${boutonsDecision(d)}</div>
      <div class="actions">${boutonAnnulerActif(v)}<button class="bouton petit discret" data-action="masquer-surcouche">Voir le plateau</button></div></div></div>`;
  } else if (moi !== null && !d && v.phase === 'production' && v.joueurActif === moi) {
    cle = `production:${v.nombreActions}`;
    contenu = `<div class="draft choix-simple"><span class="sur-titre">Tour ${tourAffiche(v.tour)} · début du tour</span><h2>Production</h2><p>Choisissez les faveurs produites par chaque bâtiment.</p>
      ${v.productionEnAttente.map((p) => `<div class="production-ligne"><strong>${echapper(nomModele((v.batiments.find((b) => b.uid === p.batiment) ?? v.pions.find((q) => q.uid === p.batiment))?.modele ?? ''))}</strong> : ${p.valeur} faveur${p.valeur > 1 ? 's' : ''}
        <div class="actions grands-choix">${p.decks.map((k) => `<button class="bouton bouton-faveur deck-${k}" data-action="production" data-batiment="${p.batiment}" data-deck="${k}">${iconeRessource(k, p.valeur)} ${NOMS_DECKS[k]}</button>`).join('')}</div></div>`).join('')}</div>`;
  } else if (moi !== null && !d && v.phase === 'pioche_depart' && v.construits.mulligan[moi] && v.joueurActif === moi) {
    cle = `mulligan:${moi}`;
    contenu = rendreMulligan(v);
  } else if (moi !== null && !d && v.pioche?.cartes && v.pioche.joueur === moi) {
    cle = `pioche:${v.nombreActions}`;
    contenu = draftPioche(v, cle);
  } else if (moi !== null && !d && piocheImmediate(v)) {
    cle = `deck:${v.nombreActions}`;
    contenu = choixPioche(v, moi);
  }
  if (cle !== cleSurcouche) { cleSurcouche = cle; surcoucheMasquee = false; }
  if (!contenu || surcoucheMasquee) return '';
  return `<div class="surcouche${cle === 'fin' ? ' surcouche-fin' : ''}">${contenu}</div>`;
}

/** Pendant la visée d'un actif : le quitter sans rien dépenser (comme le clic droit ou Échap). */
const BOUTON_ANNULER_VISEE = '<button class="bouton petit discret" data-action="annuler-visee" data-info="Rien n\'est encore parti : l\'actif n\'est ni payé ni utilisé. Clic droit ou Échap font de même.">Annuler l\'actif (clic droit)</button>';
const BOUTON_RENONCER = '<button class="bouton petit discret" data-action="renoncer" data-info="L\'actif est annulé : son coût est rendu et il pourra servir de nouveau. Clic droit ou Échap font de même.">Annuler l\'actif (clic droit)</button>';
/** Le bouton qui annule l'actif dont on choisit la cible : avant qu'il parte (visée), ou une fois engagé (renonciation). */
function boutonAnnulerActif(v: Vue): string {
  return visee ? BOUTON_ANNULER_VISEE : v.peutRenoncer ? BOUTON_RENONCER : '';
}
/** Annule l'actif engagé (le serveur revient à l'état d'avant l'actif). */
function renoncerActif(): boolean {
  if (!message?.vue.peutRenoncer) return false;
  void envoyer({ type: 'renoncer' }).then((ok) => { if (ok) notifier('Actif annulé : rien n\'a été dépensé.'); });
  return true;
}

/** Le choix porte-t-il sur des éléments du plateau (pions, bâtiments, cases) ? */
function decisionSurPlateau(d: Decision): boolean {
  return d.options.some((o) => 'pion' in o || 'batiment' in o || 'case' in o);
}

/**
 * Bandeau en grand, en haut de l'écran, pour les choix qui se font sur le plateau et passent avant tout le reste :
 * placer ses Empereurs, choisir une cible, défausser, Marionnettes ; ou pour revenir à un choix masqué.
 */
function rendreBandeau(v: Vue): string {
  const moi = session!.joueur;
  if (moi === null || v.resultat) return '';
  const bandeau = (titre: string, texte: string, boutons = '') => `<div class="bandeau-choix"><span class="sur-titre">Choix à faire</span><h2>${titre}</h2><p>${texte}</p>${boutons ? `<div class="actions">${boutons}</div>` : ''}</div>`;
  if (surcoucheMasquee && cleSurcouche && cleSurcouche !== 'fin') {
    return bandeau('Choix en attente', 'Vous regardez le plateau.', '<button class="bouton principal" data-action="montrer-surcouche">Revenir au choix</button>');
  }
  const d = v.decision;
  if (d && decisionSurPlateau(d) && !decisionEnCartes(d)) {
    const autres = d.options.map((o, i) => ({ o, i })).filter(({ o }) => !('pion' in o || 'batiment' in o || 'case' in o || 'carte' in o))
      .map(({ o, i }) => `<button class="bouton" data-action="choisir" data-index="${i}">${echapper(texteOption(o))}</button>`);
    if (d.facultatif) autres.push(boutonRefus(d));
    if (visee || v.peutRenoncer) autres.push(boutonAnnulerActif(v));
    const origine = origineChoix(v, d);
    return bandeau(echapper(nomModele(d.modele)), `${echapper(d.consigne)} <em>Cliquez sur le plateau un des éléments entourés d'or.</em>${origine ? ` <small class="origine-choix">${origine} Il est entouré d'or ; survolez une cible, un filet part de lui.</small>` : ''}`, autres.join(''));
  }
  if (d || v.joueurActif !== moi) return '';
  if (v.controle) {
    return bandeau('Marionnettes de chair', `Faites les déplacements de ${echapper(nomJoueur(v.joueurActif, false))} : glissez un de ses pions (jusqu'à ${v.options.deplacementsParTour}). Il gardera ses attaques.`, '<button class="bouton principal" data-action="passer">Rendre la main ▸</button>');
  }
  if (v.phase === 'placement' && seulEmpereur(v, moi)) {
    return bandeau('Placez votre Empereur', 'Cliquez une case dorée de votre zone de déploiement pour votre <strong>Empereur</strong>. Il n\'a pas de Faux-Empereur.', '');
  }
  if (v.phase === 'placement') {
    return bandeau('Placez vos Empereurs', placementVrai
      ? `<b class="etape-bandeau">2 / 2</b> Vrai Empereur en ${nomCase(placementVrai)}. Cliquez une autre case dorée pour le <strong>Faux-Empereur</strong>, son leurre.`
      : '<b class="etape-bandeau">1 / 2</b> Cliquez une case dorée de votre zone de déploiement pour votre <strong>vrai Empereur</strong>.',
    placementVrai ? '<button class="bouton petit" data-action="annuler-placement">Changer</button>' : '');
  }
  if (v.phase === 'defausse') {
    const n = v.main.length - v.options.tailleMainMax;
    return bandeau('Défausse', `Votre main dépasse ${v.options.tailleMainMax} cartes : cliquez ${n} carte${n > 1 ? 's' : ''} de votre main à défausser.`,
      `<button class="bouton principal" data-action="defausser" ${aDefausser.size === n ? '' : 'disabled'}>Défausser ${aDefausser.size} / ${n}</button>`);
  }
  return '';
}

/** Carte à choisir, avec un bouton loupe pour la voir en grand avant de la prendre. */
const avecLoupe = (carte: string, rang = 0, classe = '') => `<div class="porte-carte${classe ? ` ${classe}` : ''}" style="--i:${rang}">${carte}<button class="bouton-loupe" data-action="loupe" aria-label="Voir en grand" data-info="Voir en grand : la carte s'affiche en très grand (clic droit aussi).">${ICONE_LOUPE}</button></div>`;

/**
 * Coût réel d'une carte de sa main, quand un effet le change (Sangsue Géante, Erik De Fontaine, réductions…) ; undefined
 * s'il est celui de la carte, ou pour une carte à coût X.
 */
function coutReelEnMain(c: Carte, m: Modele): { dollars: number; faveurs: Partial<Record<Deck, number>> } | undefined {
  const v = message?.vue;
  const moi = session?.joueur;
  if (!v || moi === null || moi === undefined || !v.main.some((x) => x.uid === c.uid)) return undefined;
  if (Object.values(m.coutFaveurs).some((n) => n === 'X')) return undefined;
  try {
    const reel = coutCarte(etatVue(v), moi, c);
    const brut = coutDe(m);
    const decks = new Set([...Object.keys(brut.faveurs), ...Object.keys(reel.faveurs)]) as Set<Deck>;
    const change = reel.dollars !== brut.dollars || [...decks].some((d) => (reel.faveurs[d] ?? 0) !== (brut.faveurs[d] ?? 0));
    return change ? reel : undefined;
  } catch {
    return undefined;
  }
}

/** Cartes déjà écrites (carteDe) : la main entière se réécrivait à chaque clic. */
const cartesEcrites = new Map<string, string>();

/** Carte d'une main, d'une pioche ou d'un choix. */
function carteDe(c: Carte, o: OptionsCarte = {}): string {
  const m = MODELES.get(c.modele);
  if (!m) return dosHtml(null, { largeur: o.largeur });
  const coutReel = coutReelEnMain(c, m);
  const cle = JSON.stringify([c.uid, c.modele, coutReel, o]);
  let html = cartesEcrites.get(cle);
  if (html === undefined) {
    html = ecrireCarte(c, m, coutReel, o);
    if (cartesEcrites.size > 200) cartesEcrites.clear();
    cartesEcrites.set(cle, html);
  }
  return html;
}

function ecrireCarte(c: Carte, m: Modele, coutReel: ReturnType<typeof coutReelEnMain>, o: OptionsCarte): string {
  return carteHtml(coutReel ? { ...ficheModele(m), coutReel } : ficheModele(m), { ...o, donnees: { uid: c.uid, ...(o.donnees ?? {}) }, classes: [...(o.classes ?? []), ...(m.implemente ? [] : ['non-implemente'])] });
}

const FLECHE_CONSIGNE = '<svg class="fleche-consigne" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12 H17 M12 6 L18.5 12 L12 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/**
 * Placement des Empereurs, à la place de la carte lue : les deux étapes, celle en cours mise en avant, le jeton de
 * chacun dessiné comme il sera sur le plateau (étoile et « Vrai », masque et « Leurre »).
 */
function rendreConsignePlacement(v: Vue, moi: IdJoueur): string {
  const etape = (n: number, etoile: 'vrai' | 'leurre', titre: string, texte: string, etat: 'faite' | 'courante' | 'a-venir') => `<li class="etape ${etat}">
    <span class="jeton-etape pion">${dessinEmpereur(v, moi, { marque: etoile })}</span>
    <span class="texte-etape"><strong>${n} · ${titre}</strong><small>${texte}</small></span></li>`;
  const vrai = placementVrai;
  if (seulEmpereur(v, moi)) {
    return `<section class="fente-carte pleine en-choix avec-sous"><div class="consigne-placement">
    <span class="sur-titre">Avant de commencer</span><h2>Placez votre Empereur</h2>
    <ol class="etapes">${etape(1, 'vrai', 'Empereur', `${FLECHE_CONSIGNE} Cliquez une case dorée de votre zone de déploiement.`, 'courante')}</ol>
    <p class="meta">${echapper(nomModele(v.construits.empereurs?.[moi] ?? ''))} n'a pas de Faux-Empereur : votre adversaire gagne s'il l'élimine.</p>
  </div></section>`;
  }
  return `<section class="fente-carte pleine en-choix"><div class="consigne-placement">
    <span class="sur-titre">Avant de commencer</span><h2>Placez vos Empereurs</h2>
    <ol class="etapes">
      ${etape(1, 'vrai', 'Vrai Empereur', vrai ? `Placé en ${nomCase(vrai)}.` : `${FLECHE_CONSIGNE} Cliquez une case dorée de votre zone de déploiement.`, vrai ? 'faite' : 'courante')}
      ${etape(2, 'leurre', 'Faux-Empereur', vrai ? `${FLECHE_CONSIGNE} Cliquez une autre case dorée : ce leurre ressemble en tout au vrai.` : 'Un leurre, à placer ensuite.', vrai ? 'courante' : 'a-venir')}
    </ol>
    <p class="meta">Seul vous savez lequel est le vrai. Votre adversaire gagne s'il l'élimine.</p>
    ${vrai ? '<div class="actions"><button class="bouton petit" data-action="annuler-placement">Changer la case du vrai Empereur</button></div>' : ''}
  </div></section>`;
}

/**
 * Colonne de gauche, sous votre côté : seulement une consigne à suivre (placement des Empereurs, choix à faire sur le
 * plateau avec la carte qui le demande, carte de la main en cours de pose). La carte d'un pion ou d'un bâtiment ne s'y
 * lit plus (demande de Julian du 18/12/2026) : un clic sur lui la montre en grand au milieu de l'écran (ficheEnGrand).
 */
function rendreConsigne(v: Vue): string {
  const e = etatVue(v);
  const moi = session!.joueur;
  const monTour = moi !== null && v.joueurActif === moi && !v.resultat && !v.decision && !v.attente;
  let carte = '', sous = '';
  const d = v.decision;
  if (moi !== null && !v.resultat && !d && v.joueurActif === moi && v.phase === 'placement') return rendreConsignePlacement(v, moi);
  if (moi !== null && !v.resultat && d && decisionSurPlateau(d) && !decisionEnCartes(d) && !surcoucheMasquee) {
    // Un choix à faire sur le plateau : la carte qui le demande se lit ici, avec la consigne, tant qu'il n'est pas fait.
    const m = MODELES.get(d.modele);
    const autres = d.options.map((o, i) => ({ o, i })).filter(({ o }) => !('pion' in o || 'batiment' in o || 'case' in o || 'carte' in o))
      .map(({ o, i }) => `<button class="bouton petit" data-action="choisir" data-index="${i}">${echapper(texteOption(o))}</button>`);
    if (d.facultatif) autres.push(boutonRefus(d, true));
    if (visee || v.peutRenoncer) autres.push(boutonAnnulerActif(v));
    const places = d.poses?.length ? `<p class="meta">Déjà placé${d.poses.length > 1 ? 's' : ''} : ${d.poses.map((z) => nomCase(z.case)).join(', ')}.</p>` : '';
    if (m) carte = carteHtml(ficheModele(m), { largeur: '100%', classes: ['lue'] });
    sous = `<div class="consigne-choix"><span class="sur-titre">Choix à faire${m ? '' : ` · ${echapper(nomModele(d.modele))}`}</span>
      <p class="quoi">${echapper(d.consigne)}</p><p class="comment">${FLECHE_CONSIGNE} Cliquez sur le plateau un des éléments entourés d'or.</p>${places}
      ${autres.length ? `<div class="actions">${autres.join('')}</div>` : ''}</div>`;
    return `<section class="fente-carte pleine en-choix avec-sous">
      <div class="fente">${carte || '<div class="fente-vide"><span>Choix à faire</span></div>'}<div class="fente-apercu"></div></div><div class="sous-carte">${sous}</div></section>`;
  }
  if (selection?.type === 'carte' && monTour && enPhase(v, 'jeu')) {
    const c = v.main.find((x) => x.uid === selection!.uid);
    const m = c && MODELES.get(c.modele);
    if (c && m) {
      const injouable = raisonCarteInjouable(m);
      const aX = Object.values(m.coutFaveurs).includes('X');
      const refus = raisonCarte(e, moi!, c, m);
      const payable = !refus;
      const texte = refus ?? (m.categorie === 'Pion' ? 'Glissez-la, ou cliquez une case en surbrillance, pour poser ce pion.'
          : m.categorie === 'Bâtiment' ? 'Glissez-la, ou cliquez une niche libre de votre rangée de bâtiments.' : 'Glissez-la sur le plateau, ou cliquez « Jouer ce sort ».');
      carte = carteDe(c, { largeur: '100%', classes: ['lue'] });
      sous = `${aX ? `<p>Valeur de X : <input class="champ x" type="number" min="0" value="${valeurX}" data-action="x"></p>` : ''}
        <p class="meta">${echapper(texte)}</p>
        <div class="actions">${m.categorie === 'Sort' && !injouable ? `<button class="bouton principal petit" data-action="jouer-sort" ${payable ? '' : 'disabled'}>Jouer ce sort</button>` : ''}
          <button class="bouton petit discret" data-action="deselectionner">Annuler</button></div>`;
    }
  }
  // Hors d'une consigne, rien : la carte d'un pion se lit en grand au milieu de l'écran (clic sur le pion).
  if (!carte && !sous) return '';
  return `<section class="fente-carte${carte ? ' pleine' : ''}${sous ? ' avec-sous' : ''}">
    <div class="fente">${carte}<div class="fente-apercu"></div></div>
    ${sous ? `<div class="sous-carte">${sous}</div>` : ''}</section>`;
}

/**
 * Le journal, déplié depuis le menu ☰ (« Journal ») sous le côté de l'adversaire. Les dernières actions n'y sont plus
 * montrées d'office (demande de Julian du 18/12/2026 : « enlève l'historique »).
 */
function rendreJournal(): string {
  // Une ligne qui a des cartes ou des lieux à montrer se survole : cartes au-dessus d'elle, flèches sur le plateau.
  const html = (l: LigneJournal, i: number) => {
    const classes = [l.tour ? 'tour' : '', l.cartes || l.traits || l.marques ? 'a-voir' : ''].filter(Boolean).join(' ');
    return `<p class="${classes}" data-ligne="${i}">${echapper(l.texte)}</p>`;
  };
  return `<section class="dernieres-actions ouvert"><h2 class="titre-colonne">Journal <button class="lien" data-action="basculer-journal">Fermer</button></h2>
    <div class="journal">${journal.length ? journal.map((l, i) => html(l, i)).reverse().join('') : '<p class="meta">La partie commence.</p>'}</div></section>`;
}

// ---------------------------------------------------------------- discussion (étape 7)

/** La discussion existe dans les parties en ligne (pas « Jouer seul »). */
const avecDiscussion = () => !!session && !session.local && !session.pilote && !message?.ordinateur;

/** Lignes reçues : toutes dans un message initial, sinon les nouvelles ; une ligne de l'adversaire s'annonce. */
function recevoirDiscussion(m: Message): void {
  if (!m.chat) return;
  if (m.initial) { discussion.splice(0, discussion.length, ...m.chat); return; }
  for (const l of m.chat) {
    discussion.push(l);
    if (l.joueur === session?.joueur || discussionCoupee) continue;
    if (ongletGauche !== 'discussion') {
      nonLus++;
      notifier(`${pseudoDe(l.joueur) ?? nomCamp(l.joueur)} : ${l.texte}`);
    }
  }
  if (discussion.length > REGLES_EN_LIGNE.discussion.messages_gardes) discussion.splice(0, discussion.length - REGLES_EN_LIGNE.discussion.messages_gardes);
}

async function envoyerDiscussion(): Promise<void> {
  const texte = brouillon.trim();
  if (!texte || !session?.jeton) return;
  try {
    await requete(`/api/parties/${session.code}/chat`, { jeton: session.jeton, texte });
    brouillon = '';
    const champ = app.querySelector<HTMLInputElement>('.chat-champ');
    if (champ) champ.value = '';
  } catch (err) { notifier((err as Error).message); }
}

/**
 * Bas de la colonne de droite : rien d'office. Le journal s'y déplie depuis le menu ☰ ; en ligne, un bouton
 * « Discussion » (avec les messages non lus) ouvre la discussion à sa place.
 */
function rendreColonneBas(v: Vue): string {
  if (journalOuvert) return rendreJournal();
  if (!avecDiscussion()) return '';
  if (ongletGauche !== 'discussion') {
    return `<button type="button" class="bouton-discussion" data-action="onglet-gauche" data-onglet="discussion">Discussion${nonLus ? ` <span class="non-lus" aria-label="${nonLus} message${nonLus > 1 ? 's' : ''} non lu${nonLus > 1 ? 's' : ''}">${nonLus}</span>` : ''}</button>`;
  }
  const onglets = `<h2 class="titre-colonne">Discussion <button class="lien" data-action="onglet-gauche" data-onglet="actions">Replier</button></h2>`;
  const moi = session!.joueur;
  const lignes = discussion.filter((l) => !(discussionCoupee && l.joueur !== moi));
  const qui = (j: IdJoueur) => echapper(j === moi ? 'Vous' : pseudoDe(j) ?? nomCamp(j));
  const heure = (iso: string) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const fil = lignes.length
    ? lignes.map((l) => `<p class="ligne-chat ${l.joueur === moi ? 'moi' : 'lui'}"><b>${qui(l.joueur)}</b> <span class="meta">${heure(l.le)}</span><br>${echapper(l.texte)}</p>`).join('')
    : `<p class="meta">${discussionCoupee ? 'Les messages de votre adversaire sont masqués.' : 'Aucun message pour l\'instant.'}</p>`;
  const formulaire = moi === null ? '<p class="meta">Les spectateurs lisent la discussion sans y écrire.</p>'
    : `<form class="chat-form" autocomplete="off"><input class="chat-champ" type="text" maxlength="${REGLES_EN_LIGNE.discussion.longueur_max}" placeholder="Écrire à ${echapper(pseudoDe(autre(moi)) ?? 'votre adversaire')}…" value="${echapper(brouillon)}" aria-label="Message"><button type="submit" class="bouton petit">Envoyer</button></form>
      <button type="button" class="lien couper" data-action="couper-discussion">${discussionCoupee ? 'Afficher les messages de l\'adversaire' : 'Masquer les messages de l\'adversaire'}</button>`;
  void v;
  return `<div class="bas-gauche">${onglets}<section class="discussion" aria-label="Discussion"><div class="chat-fil" aria-live="polite">${fil}</div>${formulaire}</section></div>`;
}

// ---------------------------------------------------------------- quêtes

/** Les quêtes apparues que cette page connaît (data/quetes.json). */
const quetesVues = (v: Vue): VueQuete[] => (v.quetes ?? []).filter((q) => QUETES.has(q.id));

/** Cartes d'une quête qui comptent déjà pour ce joueur (quêtes communes : jouées par l'un ou l'autre). */
const jouePourQuete = (v: Vue, q: VueQuete, j: IdJoueur): string[] => (v.options.quetes === 'commune' ? [...q.jouees[0], ...q.jouees[1]] : q.jouees[j]);

/** Colonne de gauche : une plaque par quête apparue (nom, avancement du joueur du bas) ; un clic ouvre le détail. */
function rendreQuetes(v: Vue): string {
  const quetes = quetesVues(v);
  if (!quetes.length) return '';
  const bas: IdJoueur = session!.joueur ?? 0;
  const haut = autre(bas);
  const commune = v.options.quetes === 'commune';
  return quetes.map((q) => {
    const m = QUETES.get(q.id)!;
    const jouees = jouePourQuete(v, q, bas);
    const faites = m.cartes.filter((c) => jouees.includes(c.modele)).length;
    const total = m.cartes.length;
    const finie = commune ? q.terminee.some(Boolean) : q.terminee[bas];
    const adverses = m.cartes.filter((c) => q.jouees[haut].includes(c.modele)).length;
    const tour = 2 * Math.PI * 19;
    const lignes = m.cartes.map((c) => {
      const carte = MODELES.get(c.modele);
      if (!carte) return '';
      const deck = carte.deck === 'universelles' ? 'universelle' : NOMS_DECKS[carte.deck];
      const faite = jouees.includes(c.modele);
      const parLui = !commune && q.jouees[haut].includes(c.modele);
      return `<li class="${faite ? 'faite' : ''}">${iconeRessource(carte.deck === 'universelles' ? 'dollars' : carte.deck)}<span class="nom">${echapper(carte.nom)}</span><small>${deck}</small>
        <span class="etat">${faite ? '✓' : ''}${parLui ? '<i data-info="Jouée par votre adversaire.">adv.</i>' : ''}</span></li>`;
    }).join('');
    const recompenses = m.recompenses.map((id) => echapper(nomModele(id))).join(', ');
    return `<div class="quete-rail${finie ? ' finie' : ''}" data-quete="${q.id}" data-avance="${faites}">
      <button class="pastille-quete" data-action="quetes" aria-label="Quête ${echapper(m.nom)} : ${finie ? 'accomplie' : `${faites} sur ${total}`}">
        <svg class="anneau-quete" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19" class="fond"/><circle cx="22" cy="22" r="19" class="avance" stroke-dasharray="${(tour * faites / Math.max(1, total)).toFixed(2)} ${tour.toFixed(2)}" transform="rotate(-90 22 22)"/></svg>
        ${iconeQuete()}<span class="compte-quete">${finie ? '✓' : `${faites}/${total}`}</span>
      </button>
      <div class="bulle-quete">
        <span class="sur-titre">Quête${finie ? ' accomplie' : ''}</span><h3>${echapper(m.nom)}</h3>
        <p class="avance-bulle">${commune ? `${faites} carte${faites > 1 ? 's' : ''} jouée${faites > 1 ? 's' : ''} sur ${total}` : `Vous : <b>${faites} / ${total}</b> · Adversaire : <b>${adverses} / ${total}</b>`}</p>
        <ul class="cartes-bulle">${lignes}</ul>
        <p class="recompense-bulle"><span>Récompense</span> ${recompenses}</p>
        <p class="meta">${finie ? 'Accomplie : la carte Récompense a été donnée. Cliquez pour lire les cartes.' : 'Jouez ces cartes depuis votre main. Cliquez pour les lire.'}</p>
      </div></div>`;
  }).join('');
}

/** Barre du haut, à gauche : une pastille par quête apparue, qui déplie la quête au survol (cartes à jouer, récompense). */
function rendreQuetesBarre(v: Vue): string {
  const html = rendreQuetes(v);
  return html ? `<div class="quetes-barre">${html}</div>` : '';
}

/** Panneau « Quêtes » : pour chaque quête apparue, les cartes à jouer (et qui les a jouées), puis la récompense. */
function rendrePanneauQuetes(v: Vue): string {
  const quetes = quetesVues(v);
  if (!quetes.length) return '<p class="meta">Aucune quête n\'est apparue pour le moment.</p>';
  const commune = v.options.quetes === 'commune';
  const camps: IdJoueur[] = [session!.joueur ?? 0, autre(session!.joueur ?? 0)];
  const vignette = (id: string, dessous = '', classe = '') => {
    const m = MODELES.get(id);
    return m ? `<div class="carte-quete ${classe}">${carteHtml(ficheModele(m), { action: 'lire-carte', donnees: { modele: m.id }, largeur: '100%' })}${dessous}</div>` : '';
  };
  const regle = commune
    ? 'Les cartes jouées depuis la main par l\'un ou l\'autre joueur comptent ; celui qui joue la dernière reçoit la récompense dans sa main.'
    : 'Chaque joueur avance pour lui-même : celui qui joue toutes ces cartes depuis sa main reçoit la récompense dans sa main.';
  return `${quetes.map((q) => {
    const m = QUETES.get(q.id)!;
    const marques = (id: string) => `<div class="marques-quete">${camps.map((j) => `<span class="marque-quete${q.jouees[j].includes(id) ? ' faite' : ''}">${q.jouees[j].includes(id) ? '✓' : '○'} ${nomCamp(j)}</span>`).join('')}</div>`;
    const gagnants = camps.filter((j) => q.terminee[j]);
    const etat = gagnants.length ? `Accomplie · ${gagnants.map(nomCamp).join(' et ')}` : 'En cours';
    return `<article class="fiche-quete${gagnants.length ? ' finie' : ''}">
      <header>${iconeQuete()}<h3>${echapper(m.nom)}</h3><span class="etat-quete">${etat}</span></header>
      ${m.texte ? `<p class="texte-quete">${echapper(m.texte)}</p>` : ''}
      <div class="corps-quete">
        <div class="volet-quete"><h4>À jouer depuis la main</h4><div class="cartes-quete">${m.cartes.map((c) => vignette(c.modele, marques(c.modele), jouePourQuete(v, q, camps[0]).includes(c.modele) ? 'jouee' : '')).join('')}</div></div>
        <div class="volet-quete recompense"><h4>Récompense</h4><div class="cartes-quete">${m.recompenses.map((id) => vignette(id)).join('')}</div></div>
      </div></article>`;
  }).join('')}<p class="meta regle-quete">${regle}</p>`;
}

/** Panneau par-dessus la partie : règles, options, quêtes, ou cartes d'un cimetière ou d'une main révélée. */
function rendrePanneau(v: Vue): string {
  if (!panneau) return '';
  let titre = '', contenu = '';
  if (panneau.genre === 'regles') { titre = 'Règles du jeu'; contenu = rendreLivret(v.options); }
  else if (panneau.genre === 'options') { titre = 'Options'; contenu = rendrePanneauOptions(); }
  else if (panneau.genre === 'quetes') { titre = 'Quêtes'; contenu = rendrePanneauQuetes(v); }
  else {
    const j = panneau.joueur;
    const cimetiere = panneau.genre === 'cimetiere';
    const cartes = cimetiere ? v.joueurs[j].cimetiere.slice().reverse() : v.joueurs[j].mainRevelee ?? [];
    titre = `${cimetiere ? 'Cimetière' : 'Main révélée'} · ${nomCamp(j)} · ${cartes.length} carte${cartes.length > 1 ? 's' : ''}`;
    contenu = cartes.length ? `<div class="liste-cartes">${cartes.map((c) => carteDe(c, { action: 'lire-carte', largeur: '11rem' })).join('')}</div>` : '<p class="meta">Aucune carte.</p>';
  }
  return `<div class="panneau-partie" data-action="fermer-panneau"><section class="plaque panneau genre-${panneau.genre}" role="dialog" aria-label="${echapper(titre)}">
    <header><h2>${echapper(titre)}</h2><button class="bouton petit retour-partie" data-action="fermer-panneau">‹ Retour à la partie</button></header>
    <div class="corps-panneau">${contenu}</div></section></div>`;
}

// ---------------------------------------------------------------- bac à sable

const bacActif = (v: Vue) => !!v.options.bacASable && session?.joueur !== null && session?.joueur !== undefined && !v.resultat;

/** Liste des cartes et jetons, par deck, pour le choix du bac à sable. */
let listeModeles = '';
function optionsModeles(): string {
  if (!listeModeles) {
    const groupes: [string, { id: string; nom: string; categorie: string }[]][] = [
      ...DECKS.map((d) => [NOMS_DECKS[d], [...MODELES.values()].filter((m) => m.deck === d && !m.recompense && !m.empereur)] as [string, Modele[]]),
      ['Universelles', [...MODELES.values()].filter((m) => m.deck === 'universelles' && !m.recompense && !m.empereur)],
      ['Récompenses', [...MODELES.values()].filter((m) => m.recompense)],
      ['Jetons', [...JETONS.values()].map((j) => ({ id: j.id, nom: j.nom, categorie: 'Jeton' }))],
    ];
    listeModeles = groupes.map(([titre, liste]) => `<optgroup label="${echapper(titre)}">${liste.slice().sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
      .map((m) => `<option value="${m.id}">${echapper(m.nom)} (${echapper(m.categorie)})</option>`).join('')}</optgroup>`).join('');
  }
  return listeModeles;
}

/** Bac à sable : tiroir à droite de l'écran, ouvert depuis le menu de la partie. */
function rendreBacASable(v: Vue): string {
  if (!bacActif(v) || !bacOuvert) return '';
  if (!bac.modele) bac.modele = [...MODELES.keys()][0]!;
  const m = MODELES.get(bac.modele);
  const estSort = m?.categorie === 'Sort';
  const estJeton = JETONS.has(bac.modele);
  const joueurs = ([0, 1] as IdJoueur[]).map((j) => `<option value="${j}" ${bac.pour === j ? 'selected' : ''}>${nomCamp(j)}</option>`).join('');
  const aide = bacPose ? `<p class="meta">${m?.categorie === 'Bâtiment' ? 'Cliquez une niche libre de la rangée visée.' : 'Cliquez une case libre du plateau.'} Cliquez « Arrêter la pose » pour finir.</p>` : '';
  const bloque = v.decision ? '<p class="meta">Un choix est en attente : répondez-y d\'abord.</p>' : '';
  return `<aside class="tiroir bac plaque"><header><h2>Bac à sable</h2><button class="bouton petit retour-partie" data-action="basculer-bac">‹ Retour à la partie</button></header>${bloque}
    <div class="ligne"><select class="champ" data-champ="bac-modele" aria-label="Carte ou jeton">${optionsModeles().replace(`value="${bac.modele}"`, `value="${bac.modele}" selected`)}</select></div>
    <div class="ligne"><label>Pour <select class="champ" data-champ="bac-pour">${joueurs}</select></label>
      <label><input type="checkbox" data-champ="bac-arrivee" ${bac.arrivee ? 'checked' : ''}> Déclencher « à son arrivée »</label></div>
    <div class="actions">
      <button class="bouton petit${bacPose ? ' principal' : ''}" data-action="bac-poser" ${estSort ? 'disabled' : ''}>${bacPose ? 'Arrêter la pose' : 'Poser sur le plateau'}</button>
      <button class="bouton petit" data-action="bac-main" ${estJeton ? 'disabled' : ''}>Mettre en main</button>
    </div>${aide}
    <div class="ligne"><label>Quantité <input class="champ x" type="number" value="${bac.quantite}" data-champ="bac-quantite"></label><span class="meta">(négative pour retirer)</span></div>
    <div class="actions ressources-bac">
      <button class="bouton petit" data-action="bac-ressource" data-ressource="dollars" aria-label="Pièces d'Or">${iconeRessource('dollars')}</button>
      ${DECKS.map((d) => `<button class="bouton petit" data-action="bac-ressource" data-ressource="${d}" aria-label="${NOMS_DECKS[d]}">${iconeRessource(d)}</button>`).join('')}
      <button class="bouton petit" data-action="bac-ressource" data-ressource="toutes">Toutes</button>
    </div>
    <p class="meta">Sélectionnez un pion ou un bâtiment pour le retirer ou changer ses PV (sous sa carte, à gauche).</p></aside>`;
}

/** Outils du bac à sable dans le détail d'un pion ou d'un bâtiment. */
function outilsBac(v: Vue, uid: string, pv: number, empereur: boolean, niveau?: number): string {
  if (!bacActif(v)) return '';
  return `<div class="outils-bac"><h3>Bac à sable</h3><div class="actions">
    <input class="champ x" type="number" min="1" value="${pv}" data-champ="bac-pv" aria-label="PV"><button class="bouton petit" data-action="bac-pv" data-uid="${uid}">Fixer les PV</button>
    ${empereur ? '' : `<button class="bouton petit" data-action="bac-retirer" data-uid="${uid}">Retirer</button>`}
    ${niveau ? [1, 2, 3].map((n) => `<button class="bouton petit${n === niveau ? ' principal' : ''}" data-action="bac-niveau" data-uid="${uid}" data-niveau="${n}">Niv. ${n}</button>`).join('') : ''}
  </div></div>`;
}

function ordreBac(ordre: OrdreBacASable): void {
  void envoyer({ type: 'bac_a_sable', ordre });
}

/** Effets temporaires en cours sur un pion, un bâtiment ou un joueur, une ligne par effet. */
function lignesModificateurs(v: Vue, cible: CibleModificateur): string[] {
  const cle = JSON.stringify(cible);
  return v.modificateurs.filter((m) => JSON.stringify(m.cible) === cle).map((m) => {
    const f = m.effet;
    const detail = f.genre === 'stats' ? [f.atk ? `${f.atk > 0 ? '+' : ''}${f.atk} ATK` : '', f.pv ? `${f.pv > 0 ? '+' : ''}${f.pv} PV` : '', f.deplacement ? `${f.deplacement > 0 ? '+' : ''}${f.deplacement} dépl.` : '', f.portee ? `${f.portee > 0 ? '+' : ''}${f.portee} portée` : ''].filter(Boolean).join(', ')
      : f.genre === 'mot_cle' || f.genre === 'retirer_mot_cle' ? f.mot
        : f.genre === 'imposer_deck' || f.genre === 'interdire_deck' ? NOMS_DECKS[f.deck]
          : f.genre === 'interdire' ? f.actions.join(', ') : '';
    const fin = m.expire ? ('debutTour' in m.expire ? ` jusqu'au tour ${tourAffiche(m.expire.debutTour)}` : ` jusqu'à la fin du tour ${tourAffiche(m.expire.finTour)}`) : '';
    return `${nomModele(m.source)} : ${LIBELLES_MODIFICATEURS[f.genre] ?? f.genre}${detail ? ` (${detail})` : ''}${fin}`;
  });
}

function rendreModificateurs(v: Vue, cible: CibleModificateur): string {
  const lignes = lignesModificateurs(v, cible);
  return lignes.length ? `<ul class="modificateurs">${lignes.map((l) => `<li>${echapper(l)}</li>`).join('')}</ul>` : '';
}

const texteModificateurs = (v: Vue, cible: CibleModificateur) => `Effets en cours : ${lignesModificateurs(v, cible).join(' ; ')}`;

/**
 * Carte de la main levée (agrandie pour être lue). Elle ne suit pas :hover : la carte agrandie couvre ses voisines,
 * et la souris restait « dessus » en glissant vers la suivante (demande de Julian du 18/12/2026 : « certaines restent
 * affichées en passant à l'autre »). leverMain choisit la carte d'après la place de la souris sur la rangée, à la
 * position des cartes au repos ; au-dessus de la rangée, la carte levée le reste tant que la souris est sur elle.
 */
let mainLevee: string | null = null;

function leverMain(x: number, y: number): void {
  const eventail = app.querySelector<HTMLElement>('.main-joueur .eventail');
  const places = eventail ? [...eventail.querySelectorAll<HTMLElement>(':scope > .place-main')] : [];
  let choisie: HTMLElement | null = null;
  if (eventail && places.length) {
    const er = eventail.getBoundingClientRect();
    const gauche = (p: HTMLElement) => er.left + p.offsetLeft;
    const premiere = places[0], derniere = places[places.length - 1];
    const dansRangee = y >= er.top + premiere.offsetTop && x >= gauche(premiere) && x < gauche(derniere) + derniere.offsetWidth;
    if (dansRangee) {
      // Chaque carte couvre la précédente : la place visible d'une carte va de son bord gauche à celui de la suivante.
      for (const p of places) if (x >= gauche(p)) choisie = p;
    } else {
      const levee = places.find((p) => p.classList.contains('levee'));
      const r = levee?.getBoundingClientRect();
      if (levee && r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) choisie = levee;
    }
  }
  const uid = choisie?.querySelector<HTMLElement>('.carte-jeu[data-uid]')?.dataset.uid ?? null;
  if (uid === mainLevee && (!choisie || choisie.classList.contains('levee'))) return;
  mainLevee = uid;
  for (const p of places) p.classList.toggle('levee', p === choisie);
}

/** La main, en éventail au bas de l'écran ; une carte survolée se lève et grandit pour être lue. */
function rendreMain(v: Vue): string {
  const moi = session!.joueur;
  if (moi === null) return '<div class="main-joueur"></div>';
  const n = v.main.length;
  const defausse = v.phase === 'defausse' && v.joueurActif === moi;
  const action = defausse ? 'marquer' : 'carte';
  const e = enPhase(v, 'jeu') && v.joueurActif === moi && !v.decision && !bloqueParPioche(v) ? etatVue(v) : null;
  const pas = Math.min(2.6, 15 / Math.max(n, 1));
  const cartes = v.main.map((c, i) => {
    const m = MODELES.get(c.modele);
    const r = i - (n - 1) / 2;
    const classes = ['en-main'];
    if (e && m && jouable(e, moi, c, m)) classes.push('jouable');
    if (selection?.type === 'carte' && selection.uid === c.uid) classes.push('selection');
    if (aDefausser.has(c.uid)) classes.push('marquee');
    return garde(`<div class="place-main${c.uid === mainLevee ? ' levee' : ''}" style="--a:${(r * pas).toFixed(2)}deg;--y:${(r * r * 0.07).toFixed(2)}rem;z-index:${i + 1}">${carteDe(c, { action, classes, largeur: '8.6rem' })}</div>`);
  }).join('');
  // Une carte choisie pour être posée : la main s'abaisse et ne s'agrandit plus, pour laisser tout le plateau libre.
  const pose = selection?.type === 'carte' && !defausse;
  return `<div class="main-joueur${defausse ? ' defausse' : ''}${pose ? ' pose' : ''}"><div class="eventail" style="--n:${Math.max(n, 2)}">${cartes}</div></div>`;
}

/** Pion de la vue, y compris un pion abrité dans une Tour de siège. */
function pionVue(v: Vue, uid: string): VuePion | undefined {
  return v.pions.find((x) => x.uid === uid) ?? (v.pions.find((x) => x.passager?.uid === uid)?.passager as VuePion | undefined);
}

// ---------------------------------------------------------------- interactions

function cliquerCase(x: number, y: number): void {
  const v = message!.vue;
  const moi = session!.joueur;
  if (moi === null) return;
  const ind = indications(v);
  if (v.decision) {
    const i = ind.choix.get(`c:${x},${y}`);
    if (i !== undefined) envoyer({ type: 'choisir', option: i });
    return;
  }
  const ici = (l: Case[]) => l.some((c) => c.x === x && c.y === y);
  if (bacPose) {
    const a = ancrePose(ind, x, y);
    if (a) ordreBac({ op: 'poser', modele: bac.modele, pour: bac.pour, case: a, arrivee: bac.arrivee });
    return;
  }
  if (v.joueurActif !== moi && !v.controle) return;
  if (selection?.type === 'pion' && ici(ind.ciblesCases)) {
    envoyer({ type: 'attaquer', pion: selection.uid, cible: { case: { x, y } } });
    return;
  }
  if (v.phase === 'placement') {
    if (!ici(ind.poses)) return;
    if (seulEmpereur(v, moi)) { envoyer({ type: 'placer_empereurs', vrai: { x, y } }); return; }
    if (!placementVrai) { placementVrai = { x, y }; rendre(); return; }
    const vrai = placementVrai;
    placementVrai = null;
    envoyer({ type: 'placer_empereurs', vrai, faux: { x, y } });
    return;
  }
  const ancre = selection?.type === 'carte' ? ancrePose(ind, x, y) : null;
  if (selection?.type === 'carte' && ancre) {
    envoyer({ type: 'jouer_carte', carte: selection.uid, case: ancre, ...xSiBesoin(selection.uid) });
    return;
  }
  if (selection?.type === 'pion' && ici(ind.deplacements)) {
    envoyer({ type: 'deplacer', pion: selection.uid, vers: { x, y } });
    return;
  }
  selection = null;
  rendre();
}

function xSiBesoin(uid: string): { x?: number } {
  const c = message!.vue.main.find((m) => m.uid === uid);
  const m = c && MODELES.get(c.modele);
  return m && Object.values(m.coutFaveurs).includes('X') ? { x: valeurX } : {};
}

function cliquerPion(uid: string): void {
  const v = message!.vue;
  const choix = indications(v).choix.get(`p:${uid}`);
  if (choix !== undefined) return void envoyer({ type: 'choisir', option: choix });
  if (v.decision) {
    // Un pion qui n'est pas une option mais dont la case l'est (case occupée proposée).
    const p = v.pions.find((x) => x.uid === uid);
    if (p) return cliquerCase(p.x, p.y);
  }
  if (selection?.type === 'pion' && indications(v).ciblesPions.has(uid)) {
    envoyer({ type: 'attaquer', pion: selection.uid, cible: { pion: uid } });
    return;
  }
  const p = v.pions.find((x) => x.uid === uid);
  if (selection?.type === 'pion' && p && indications(v).deplacements.some((c) => c.x === p.x && c.y === p.y)) {
    // Entrer dans une Tour de siège alliée : la case de destination est celle de la Tour.
    envoyer({ type: 'deplacer', pion: selection.uid, vers: { x: p.x, y: p.y } });
    return;
  }
  if (selection?.type === 'carte' && p) {
    // Un clic sur un pion pendant la pose : traiter comme un clic sur sa case.
    cliquerCase(p.x, p.y);
    return;
  }
  if (doubleClic(uid)) return activerParDoubleClic(v, { type: 'pion', uid });
  // Un clic : le pion est choisi (ses déplacements et ses cibles s'éclairent). Sa carte se lit au clic droit.
  selection = { type: 'pion', uid };
  rendre();
}

/** Un pion ou un bâtiment du plateau. */
type ObjetPlateau = { type: 'pion' | 'batiment'; uid: string };
const elementPlateau = (o: ObjetPlateau) => app.querySelector<HTMLElement>(o.type === 'pion' ? `.table .pion[data-uid="${o.uid}"]` : `.table .emplacement[data-uid="${o.uid}"]`);

/**
 * Double-clic sur un pion ou un bâtiment (demande de Julian du 15/12/2026) : le rendu réécrit la page à chaque clic,
 * si bien que l'événement « dblclick » du navigateur n'est pas sûr ; deux clics sur le même objet en moins de 400 ms
 * en tiennent lieu.
 */
let dernierClic = { uid: '', t: 0 };
/** Heure du clic en cours, prise sur l'événement : une page lente à traiter le premier clic ne casse pas le double-clic. */
let instantClic = 0;
function doubleClic(uid: string): boolean {
  const t = instantClic || performance.now();
  const double = dernierClic.uid === uid && t - dernierClic.t < 400;
  dernierClic = double ? { uid: '', t: 0 } : { uid, t };
  return double;
}

/**
 * Utilise l'actif du pion ou du bâtiment double-cliqué. Un seul actif utilisable : il part aussitôt (ses cibles se
 * choisissent ensuite sur le plateau). Plusieurs : sa carte s'ouvre en grand, avec un bouton « Activer » par actif.
 * Aucun : la raison s'affiche. Ce n'est pas à soi : simple sélection.
 */
function activerParDoubleClic(v: Vue, objet: { type: 'pion' | 'batiment'; uid: string }): void {
  selection = objet;
  const etats = etatsActifs(v, objet.uid);
  const dispo = etats.filter((x) => x.etat === 'disponible');
  if (dispo.length === 1) {
    const d = dispo[0]!.donnees as { uid: string; index: number };
    return demanderActif(d.uid, d.index);
  }
  rendre();
  if (dispo.length > 1) {
    // Plusieurs actifs : sa carte en grand, pour choisir lequel.
    const el = elementPlateau(objet);
    if (el) ouvrirLoupe(el);
  } else if (etats.length) notifier(`Actif indisponible : ${etats[0]!.mention ?? 'pas maintenant'}`);
}

/**
 * Visée d'un actif (demande de Julian du 15/12/2026 : « on ne peut plus faire demi-tour ; un clic droit devrait nous
 * en faire partir »). Un actif qui demande d'abord une cible n'est pas envoyé tout de suite : son essai sur une copie
 * de l'état visible donne le choix à faire, que l'interface montre comme un vrai choix. Clic droit, Échap ou
 * « Annuler » : rien n'est parti, rien n'est payé. La cible choisie : l'actif part, puis la même cible est choisie
 * dès que le serveur pose la question (sinon, le joueur la choisit lui-même). Les choix suivants, s'il y en a, se
 * font comme avant : l'actif est alors engagé.
 */
let visee: { source: string; capacite: number; decision: Decision; nombreActions: number; reel: Message } | null = null;
/** Cible choisie pendant la visée, à donner au serveur dès qu'il pose la question (après l'action numéro `apres`). */
let choixDiffere: { option: OptionDecision | -1; apres: number } | null = null;

const avecVisee = (m: Message, d: Decision): Message => ({ ...m, vue: { ...m.vue, decision: d } });

function demanderActif(uid: string, index: number): void {
  const v = message!.vue;
  const moi = session?.joueur;
  const e = etatVue(v);
  const o = e.pions.find((x) => x.uid === uid) ?? e.batiments.find((x) => x.uid === uid);
  const cap = o ? capacitesDe(e, o).filter((c) => c.declencheur === 'actif')[index] : undefined;
  let d: Decision | null = null;
  // Ce que la vue ne sait pas (cartes des decks, main adverse, hasard) fausserait l'essai : l'actif part directement.
  if (cap && moi !== null && moi !== undefined && !DEPEND_DU_CACHE.test(JSON.stringify(cap.effets))) {
    try {
      const r = appliquer(e, { type: 'activer', joueur: moi, source: uid, capacite: index });
      const q = r.etat.decision;
      if (q && q.joueur === moi && !q.cartes?.length && !q.options.some((x) => 'carte' in x)) d = { ...q, source: q.source ?? uid };
    } catch { d = null; }
  }
  if (!d) { rendre(); return void envoyer({ type: 'activer', source: uid, capacite: index }); }
  visee = { source: uid, capacite: index, decision: d, nombreActions: v.nombreActions, reel: message! };
  message = avecVisee(message!, d);
  rendre();
}

/** Quitte la visée sans rien envoyer. */
function annulerVisee(dire = true): boolean {
  if (!visee) return false;
  message = visee.reel;
  visee = null;
  if (dire) notifier('Actif annulé : rien n\'a été dépensé.');
  rendre();
  return true;
}

/** Cible choisie pendant la visée : l'actif part, la cible suivra (rejouerChoixDiffere). */
async function validerVisee(option: number): Promise<boolean> {
  const vi = visee!;
  const choisi = option === -1 ? -1 : vi.decision.options[option];
  message = vi.reel;
  visee = null;
  if (choisi === undefined) { rendre(); return false; }
  choixDiffere = { option: choisi, apres: vi.nombreActions };
  rendre();
  const ok = await envoyer({ type: 'activer', source: vi.source, capacite: vi.capacite });
  if (!ok) choixDiffere = null;
  return ok;
}

/** Le serveur pose la question de l'actif qui vient de partir : on lui donne la cible déjà choisie, si elle y est. */
function rejouerChoixDiffere(m: Message): void {
  const c = choixDiffere;
  if (!c || m.initial || m.vue.nombreActions <= c.apres) return;
  choixDiffere = null;
  const d = m.vue.decision;
  if (!d || m.vue.nombreActions !== c.apres + 1) return;
  const cle = JSON.stringify(c.option);
  const i = c.option === -1 ? (d.facultatif ? -1 : null) : d.options.findIndex((o) => JSON.stringify(o) === cle);
  if (i === null || i < -1) return;
  setTimeout(() => void envoyer({ type: 'choisir', option: i }), 0);
}

function cliquerEmplacement(j: IdJoueur, colonne: number): void {
  const v = message!.vue;
  const b = v.batiments.find((x) => x.proprietaire === j && x.colonne === colonne);
  const ind = indications(v);
  const choix = b ? ind.choix.get(`b:${b.uid}`) : undefined;
  if (choix !== undefined) return void envoyer({ type: 'choisir', option: choix });
  if (bacPose && j === ind.rangeePose && ind.emplacements.includes(colonne)) {
    return ordreBac({ op: 'poser', modele: bac.modele, pour: bac.pour, colonne });
  }
  if (selection?.type === 'pion' && b && ind.ciblesBatiments.has(b.uid)) {
    envoyer({ type: 'attaquer', pion: selection.uid, cible: { batiment: b.uid } });
    return;
  }
  if (selection?.type === 'carte' && j === session!.joueur && ind.emplacements.includes(colonne)) {
    envoyer({ type: 'jouer_carte', carte: selection.uid, colonne, ...xSiBesoin(selection.uid) });
    return;
  }
  if (b && doubleClic(b.uid)) return activerParDoubleClic(v, { type: 'batiment', uid: b.uid });
  selection = b ? { type: 'batiment', uid: b.uid } : null;
  rendre();
}

app.addEventListener('click', (ev) => {
  instantClic = ev.timeStamp;
  if (ignorerClic) { ignorerClic = false; return; }
  const t = ev.target as HTMLElement;
  // Écrans hors partie, livret des règles et options : ils traitent leurs propres actions.
  if (clicEcran(t, rendre)) return;
  // Le menu de la partie se referme dès qu'on clique ailleurs que sur son bouton.
  const menu = app.querySelector<HTMLDetailsElement>('.menu-deroulant[open]');
  if (menu && !t.closest('.menu-deroulant summary') && !t.closest('[data-action="abandonner"]')) menu.open = false;
  if (abandonAConfirmer && !t.closest('[data-action="abandonner"]')) abandonAConfirmer = false;
  // Carte lue à gauche (consigne, carte de la main en pose) : un clic l'affiche en très grand.
  const lue = t.closest<HTMLElement>('.fente-carte .carte-jeu');
  if (lue && !t.closest('[data-action]')) return ouvrirLoupe(lue);
  // Une ligne de « En jeu » : la carte de ce pion en grand.
  const recap = t.closest<HTMLElement>('.recap-ligne');
  if (recap) {
    const pion = app.querySelector<HTMLElement>(`.table .pion[data-uid="${recap.dataset.uid}"]`);
    if (pion) ouvrirLoupe(pion);
    return;
  }
  void traiterClic(ev);
});

/** Fin de tour demandée une première fois (réglage « confirmer la fin du tour ») : le bouton attend un second clic. */
let finAConfirmer = false;

// ---------------------------------------------------------------- arrivée au plateau, retour au menu (arrivee.ts)

/** Ce que l'arrivée a montré : repris au retour au menu (le deck adverse reste caché tant que la partie dure). */
let arrivee: DonneesArrivee | null = null;

/** Un joueur de l'arrivée, d'après un choix de deck : « La Garde des Hommes · Filitus - Vie Éternelle ». */
function joueurDuChoix(lab: string, nom: string, choix: ChoixDeck | null | undefined): JoueurArrivee {
  const l = choix ? listeDuChoix(choix) : null;
  return { lab, nom, sous: sousDeck(l?.nom, l?.empereur), emp: l?.empereur ?? null };
}

const pseudoMoi = () => compteActuel()?.pseudo ?? 'Vous';

/** L'écran de chargement : les moitiés se referment, `demarrer` ouvre la partie, elles s'écartent sur le plateau. */
function arriver(d: DonneesArrivee, demarrer: () => void | Promise<void>, quandPrete?: (voile: HTMLElement) => void): Promise<void> {
  arrivee = d;
  return lancerArrivee(d, demarrer, () => !session || (!!message && !!app.querySelector('.partie, .salon')), quandPrete);
}

/** Quitte la partie derrière l'écran de chargement du menu (arrivee.ts), qui se fond dans le menu ou la table. */
function revenirAuMenu(suite: () => void, statut = 'Retour au menu'): void {
  if (!session) { suite(); return; }
  void lancerRetour(statut, () => { suite(); arrivee = null; });
}

/** L'arrivée d'une partie « Jouer seul » : les deux camps, joueur 1 en bas. */
function arriveeSeul(s: SauvegardeLocale, reprise: boolean, statut?: string): DonneesArrivee {
  const dc = s.options.decksConstruits ?? [];
  const camp = (i: 0 | 1): JoueurArrivee => ({ lab: `Joueur ${i + 1} · camp du ${i ? 'haut' : 'bas'}`, nom: `Joueur ${i + 1}`, sous: sousDeck(dc[i]?.nom, dc[i]?.empereur), emp: dc[i]?.empereur ?? null });
  return { num: 'IV', mode: reprise ? 'Jouer seul · reprise' : 'Jouer seul · les deux camps', statut: statut ?? (reprise ? 'Reprise de la partie' : 'Préparation du plateau'), moi: camp(0), adv: camp(1), solo: true };
}

/** Écrit le pseudo de l'ami sur le voile de l'arrivée, une fois la partie ouverte. */
function nommerAmi(voile: HTMLElement): void {
  const j = session?.joueur;
  const pseudo = j === null || j === undefined ? null : message?.pseudos?.[j === 0 ? 1 : 0];
  const b = voile.querySelector('.zp-d .zp-id b');
  if (pseudo && b) b.textContent = pseudo;
  if (pseudo && arrivee) arrivee.adv.nom = pseudo;
}

/** Quitte la partie affichée et revient au menu principal (ou à l'écran donné). */
function quitterPartie(vers: Ecran = 'menu'): void {
  source?.close(); source = null; viderFileMessages();
  session = null; message = null; etatLocal = null; journal.length = 0;
  salonOuvert = false; salonAuRetour = false; panneau = null; selection = null; bacPose = false;
  chronoImpose = null; abandonAConfirmer = false; pilote = null;
  history.replaceState(null, '', location.pathname);
  allerA(vers);
  envoyerSeul();
  actualiserParties();
  rendre();
}

/**
 * « Retour » du salon (demande de Julian du 15/12/2026) : on quitte la partie pas encore commencée au lieu de la
 * garder dans « Vos parties en cours ». Celle qu'on a créée est supprimée ; celle qu'on a rejointe libère le siège.
 */
async function quitterSalon(): Promise<void> {
  const s = session, m = message;
  const quittable = !!s?.jeton && !s.local && !!m && m.vue.nombreActions === 0 && !m.vue.resultat && !m.trouvee && !m.ordinateur;
  source?.close(); source = null;
  if (quittable) {
    try { await requete(`/api/parties/${s!.code}/quitter`, { jeton: s!.jeton }); } catch { /* partie déjà oubliée */ }
  }
  quitterPartie('jouer');
  if (quittable) notifier(s!.joueur === 0 ? 'Partie supprimée.' : 'Vous avez quitté la partie.');
}

/** Réglage d'une partie en ligne par son créateur, avant la première action (salon d'attente). */
async function reglerPartie(options: { chronoSecondes?: number | null; bacASable?: boolean }): Promise<void> {
  if (!session?.jeton) return;
  try { await requete(`/api/parties/${session.code}/options`, { jeton: session.jeton, options }); } catch (err) { notifier((err as Error).message); }
}

async function traiterClic(ev: MouseEvent): Promise<void> {
  const cible = (ev.target as HTMLElement).closest<HTMLElement>('[data-action]');
  if (!cible) return;
  const d = cible.dataset;
  switch (d.action) {
    case 'creer': {
      try {
        const r = await requete<{ code: string; jeton: string; joueur: IdJoueur }>('/api/parties', {});
        salonOuvert = true;
        connecter(r);
      } catch (err) { notifier((err as Error).message); }
      return;
    }
    case 'abandonner': {
      if (!abandonAConfirmer) {
        abandonAConfirmer = true;
        rendre();
        clearTimeout((traiterClic as unknown as { t?: number }).t);
        (traiterClic as unknown as { t?: number }).t = window.setTimeout(() => { if (abandonAConfirmer) { abandonAConfirmer = false; if (session) rendre(); } }, 5000);
        return;
      }
      abandonAConfirmer = false;
      await envoyer({ type: 'abandonner' });
      return;
    }
    case 'onglet-gauche': ongletGauche = d.onglet === 'discussion' ? 'discussion' : 'actions'; if (ongletGauche === 'discussion') nonLus = 0; rendre(); return;
    case 'couper-discussion': discussionCoupee = !discussionCoupee; rendre(); return;
    case 'regler-chrono': return reglerPartie({ chronoSecondes: d.secondes ? Number(d.secondes) : null });
    case 'regler-bac': return reglerPartie({ bacASable: !message?.vue.options.bacASable });
    case 'lancer-partie': {
      // Salon d'une partie entre amis : l'arrivée au plateau, avec l'ami qui a rejoint.
      if (!session || session.local) { salonOuvert = false; rendre(); return; }
      const moi = session.joueur ?? 0;
      const ami = message?.pseudos?.[moi === 0 ? 1 : 0] ?? 'Votre ami';
      const createur = moi === 0;
      await arriver({
        num: 'III', mode: `Avec un ami · ${createur ? 'partie' : 'code'} ${session.code}`, statut: createur ? 'Votre ami a rejoint la partie' : 'Préparation du plateau',
        moi: (() => { const dk = message?.vue.options.decksConstruits?.[moi]; return { lab: 'Vous', nom: pseudoMoi(), sous: sousDeck(dk?.nom, dk?.empereur), emp: dk?.empereur ?? null }; })(),
        adv: { lab: 'Votre ami', nom: ami, sous: 'Deck caché jusqu\'à la fin', emp: null, cache: true },
      }, () => { salonOuvert = false; rendre(); });
      return;
    }
    case 'zx-creer': {
      // « Avec un ami » : la partie est créée avec le deck et les réglages choisis sur la table, puis le salon s'ouvre.
      const r0 = reglagesAmi();
      try {
        const r = await requete<{ code: string; jeton: string; joueur: IdJoueur }>('/api/parties', { deck: deckPourChoix(r0.deck), options: { chronoSecondes: r0.chronoSecondes, bacASable: r0.bacASable } });
        salonOuvert = true;
        connecter(r);
      } catch (err) { notifier((err as Error).message); }
      return;
    }
    case 'quitter-salon': return quitterSalon();
    case 'revanche': {
      if (session?.local) {
        const nouvelle: SauvegardeLocale = { graine: Math.floor(Math.random() * 2 ** 32), options: etatLocal?.options ?? { bacASable: true }, actions: [] };
        return void arriver(arriveeSeul(nouvelle, false, 'Revanche'), () => demarrerLocal(nouvelle));
      }
      if (!session?.jeton || session.joueur === null) return;
      // Le choix du deck de la revanche s'ouvre, le deck de la partie coché.
      const actuel = choixDe(message?.vue.options.decksConstruits?.[session.joueur] as DeckConstruit | undefined);
      revancheDeck = actuel && raisonChoix(actuel) === null ? actuel : premierJouable();
      rendre();
      return;
    }
    case 'revanche-deck': if (d.deck && raisonChoix(d.deck) === null) { revancheDeck = d.deck; rendre(); } return;
    case 'revanche-fermer':
      if (cible.classList.contains('zrv-fond') && ev.target !== cible) return;
      revancheDeck = null; rendre(); return;
    case 'revanche-lancer': {
      if (!session?.jeton || !revancheDeck) return;
      try {
        const r = await requete<{ code: string; jeton: string; joueur: IdJoueur }>(`/api/parties/${session.code}/revanche`, { jeton: session.jeton, deck: deckPourChoix(revancheDeck) });
        // Entre amis, la revanche s'ouvre sur son salon : on y voit l'ami arriver, et chacun peut encore changer de deck.
        const entreAmis = !message?.trouvee && !message?.ordinateur;
        revancheDeck = null;
        journal.length = 0;
        // Le salon s'ouvre au premier message de la revanche (salonAuRetour) : ouvert tout de suite, le rendu d'avant
        // ce message, encore celui de la partie finie, le refermait aussitôt. Et rien de l'ancienne partie ne se
        // dessine sous le nouveau code.
        salonOuvert = false;
        salonAuRetour = entreAmis;
        message = null;
        connecter(r);
      } catch (err) { notifier((err as Error).message); }
      return;
    }
    case 'copier':
      await navigator.clipboard?.writeText(d.lien ?? '').then(() => notifier('Lien copié.'), () => notifier(d.lien ?? ''));
      return;
    case 'local': {
      if (sauvegardeLocale()?.actions.length && !confirm('Remplacer la partie en cours sur cet écran ?')) return;
      const [a, b] = decksSeul();
      const options: Partial<OptionsRegles> = { bacASable: true, decksConstruits: [deckComplet(a), deckComplet(b)] };
      const nouvelle: SauvegardeLocale = { graine: Math.floor(Math.random() * 2 ** 32), options, actions: [] };
      return void arriver(arriveeSeul(nouvelle, false), () => demarrerLocal(nouvelle));
    }
    case 'choisir-deck': {
      // Salon : le deck choisi est envoyé au serveur, qui recrée la partie (les choix de « Jouer seul » sont traités par les écrans).
      if (!session?.jeton || d.cle !== 'salon') return;
      try { await requete(`/api/parties/${session.code}/deck`, { jeton: session.jeton, deck: deckPourChoix(d.deck ?? '') }); } catch (err) { notifier((err as Error).message); }
      return;
    }
    case 'modifier-deck': {
      // Salon : « Modifier » quitte la partie (le siège reste au compte), ouvre l'éditeur ; « Terminé » rouvre le salon
      // et y choisit le deck modifié, s'il est jouable.
      if (!session || d.cle !== 'salon' || !d.deck) return;
      const code = session.code;
      const ouvert = await modifierChoix('salon', d.deck, 'Salon', (id) => {
        allerA('menu');
        void ouvrir(code).then(async () => {
          if (!session?.jeton || session.code !== code || raisonChoix(`mien:${id}`) !== null) return;
          try { await requete(`/api/parties/${code}/deck`, { jeton: session.jeton, deck: { mien: id } }); } catch (err) { notifier((err as Error).message); }
        });
      }, () => quitterPartie());
      void ouvert;
      rendre();
      return;
    }
    case 'reprendre-partie': if (d.code) await ouvrir(d.code); return;
    case 'reprendre-local': {
      const s = sauvegardeLocale();
      if (s) await arriver(arriveeSeul(s, true), () => demarrerLocal(s));
      return;
    }
    case 'annuler-local': return annulerLocal();
    case 'menu-en-ligne': return revenirAuMenu(() => { quitterPartie(); notifier('Vous avez quitté la partie ; vous pourrez la reprendre avec son code.'); });
    case 'quitter-local': return revenirAuMenu(() => quitterPartie());
    case 'quitter-pilote': return quitterPilote();
    case 'tutoriel': return lancerTutorielJeu();
    case 'changer-deck': {
      // Fin de partie (16/12/2026) : retour au choix des decks du même mode, pour enchaîner une autre affiche.
      const vers = (d.ecran ?? 'menu') as Ecran;
      return revenirAuMenu(() => {
        if (session?.local && message?.vue.resultat) ecrireSeul(null, true);
        quitterPartie(vers);
      }, 'Choix des decks');
    }
    case 'tutoriel-fin':
      pilote?.finAction?.(d.vers ?? 'menu');
      return;
    case 'menu-principal':
    case 'nouvelle':
      if (session?.pilote) return quitterPilote();
      return revenirAuMenu(() => {
        if (session?.local && message?.vue.resultat) ecrireSeul(null, true);
        quitterPartie();
      });
    case 'panneau': panneau = d.panneau === 'options' ? { genre: 'options' } : { genre: 'regles' }; rendre(); return;
    case 'quetes': panneau = { genre: 'quetes' }; rendre(); return;
    case 'liste': panneau = { genre: d.liste === 'main' ? 'main' : 'cimetiere', joueur: Number(d.joueur) as IdJoueur }; rendre(); return;
    case 'fermer-panneau':
      // Le fond ferme le panneau ; un clic à l'intérieur ne le ferme pas.
      if (cible.classList.contains('panneau-partie') && ev.target !== cible) return;
      panneau = null; rendre(); return;
    case 'lire-carte': return ouvrirLoupe(cible);
    case 'deselectionner': selection = null; rendre(); return;
    case 'case': return cliquerCase(Number(d.x), Number(d.y));
    case 'pion': return cliquerPion(d.uid!);
    case 'emplacement': return cliquerEmplacement(Number(d.joueur) as IdJoueur, Number(d.colonne));
    case 'annuler-placement': placementVrai = null; rendre(); return;
    case 'piocher': return void envoyer({ type: 'piocher' });
    case 'garder': return void envoyer({ type: 'garder_carte', index: Number(d.index) });
    case 'mulligan-carte':
      if (d.uid) { if (aRemplacer.has(d.uid)) aRemplacer.delete(d.uid); else aRemplacer.add(d.uid); }
      rendre();
      return;
    case 'mulligan': {
      const cartes = [...aRemplacer];
      aRemplacer = new Set();
      return void envoyer({ type: 'mulligan', cartes });
    }
    case 'production': return void envoyer({ type: 'choisir_production', batiment: d.batiment!, deck: d.deck as Deck });
    case 'passer': {
      const v = message?.vue;
      const r = v ? restant(v) : null;
      // Réglage « confirmer la fin du tour » : s'il reste des actions possibles, le bouton demande un second clic.
      if (reglages().confirmerFinTour && v?.options.tourLibre && r && (r.pionsActifs.size || r.actifs.size || r.cartesJouables) && !finAConfirmer) {
        finAConfirmer = true;
        rendre();
        setTimeout(() => { if (finAConfirmer) { finAConfirmer = false; rendre(); } }, 4000);
        return;
      }
      finAConfirmer = false;
      selection = null;
      return void envoyer({ type: 'passer' });
    }
    case 'carte': return ouvrirLoupe(cible);
    case 'choisir-carte':
      selection = { type: 'carte', uid: d.uid! };
      rendre();
      return;
    case 'jouer-carte': return void envoyer({ type: 'jouer_carte', carte: d.uid!, ...xSiBesoin(d.uid!) });
    case 'loupe': {
      const carte = cible.parentElement?.querySelector<HTMLElement>('.carte-jeu');
      if (carte) ouvrirLoupe(carte);
      return;
    }
    case 'zoom': return zoomer(Number(d.pas));
    case 'marquer':
      if (aDefausser.has(d.uid!)) aDefausser.delete(d.uid!);
      else {
        // Jamais plus de cartes que nécessaire : la plus ancienne marquée cède sa place.
        const n = message?.vue ? message.vue.main.length - message.vue.options.tailleMainMax : Infinity;
        if (aDefausser.size >= n) aDefausser.delete(aDefausser.values().next().value!);
        aDefausser.add(d.uid!);
      }
      rendre();
      return;
    case 'defausser': return void envoyer({ type: 'defausser', cartes: [...aDefausser] });
    case 'jouer-sort':
      if (selection?.type === 'carte') envoyer({ type: 'jouer_carte', carte: selection.uid, ...xSiBesoin(selection.uid) });
      return;
    case 'ameliorer': return void envoyer({ type: 'ameliorer', batiment: d.uid! });
    case 'activer': return demanderActif(d.uid!, Number(d.index ?? 0));
    case 'annuler-visee': annulerVisee(); return;
    case 'renoncer': renoncerActif(); return;
    case 'choisir': return void envoyer({ type: 'choisir', option: Number(d.index) });
    case 'selectionner': {
      const v = message!.vue;
      selection = v.batiments.some((b) => b.uid === d.uid) ? { type: 'batiment', uid: d.uid! } : { type: 'pion', uid: d.uid! };
      rendre();
      return;
    }
    case 'basculer-journal': ev.preventDefault(); journalOuvert = !journalOuvert; rendre(); return;
    case 'masquer-surcouche': surcoucheMasquee = true; rendre(); return;
    case 'montrer-surcouche': surcoucheMasquee = false; rendre(); return;
    case 'basculer-bac': ev.preventDefault(); bacOuvert = !bacOuvert; rendre(); return;
    case 'bac-poser': bacPose = !bacPose; selection = null; rendre(); return;
    case 'bac-main': return ordreBac({ op: 'main', modele: bac.modele, pour: bac.pour });
    case 'bac-ressource': {
      const n = bac.quantite;
      const r = d.ressource!;
      if (r === 'dollars') return ordreBac({ op: 'ressources', pour: bac.pour, dollars: n });
      const faveurs = Object.fromEntries((r === 'toutes' ? DECKS : [r as Deck]).map((k) => [k, n]));
      return ordreBac({ op: 'ressources', pour: bac.pour, faveurs });
    }
    case 'bac-retirer': selection = null; return ordreBac({ op: 'retirer', cible: d.uid! });
    case 'bac-pv': return ordreBac({ op: 'pv', cible: d.uid!, pv: bac.pv });
    case 'bac-niveau': return ordreBac({ op: 'niveau', batiment: d.uid!, niveau: Number(d.niveau) as 1 | 2 | 3 });
    case 'annuler-en-ligne':
      if (!session?.jeton) return;
      try { await requete(`/api/parties/${session.code}/annuler`, { jeton: session.jeton }); } catch (err) { notifier((err as Error).message); }
      return;
    case 'sauver-point': return sauverPoint();
    case 'exporter': return exporter();
    case 'charger-point': {
      try {
        const r = await lire<{ donnees: SauvegardeLocale }>(`/api/seul/points/${Number(d.id)}`);
        if (etatLocal?.historique.length && !confirm('Remplacer la partie en cours sur cet écran ?')) return;
        demarrerLocal(r.donnees);
      } catch (err) { notifier((err as Error).message); }
      return;
    }
    case 'supprimer-point': {
      if (!confirm(`Supprimer le point de sauvegarde « ${d.nom ?? ''} » ?`)) return;
      try {
        await requete(`/api/seul/points/${Number(d.id)}/supprimer`);
        retenirSeul({ ...seulDuCompte(), points: seulDuCompte().points.filter((p) => p.id !== Number(d.id)) });
        rendre();
      } catch (err) { notifier((err as Error).message); }
      return;
    }
  }
}

app.addEventListener('change', (ev) => {
  if (saisieEcran(ev, rendre)) return;
  const el = ev.target as HTMLInputElement;
  if (el.dataset.action === 'x') { valeurX = Math.max(0, Math.floor(Number(el.value) || 0)); rendre(); }
  if (el.dataset.action === 'importer' && el.files?.[0]) void importer(el.files[0]);
  switch (el.dataset.champ) {
    case 'bac-modele': bac.modele = el.value; if (MODELES.get(bac.modele)?.categorie === 'Sort') bacPose = false; rendre(); return;
    case 'bac-pour': bac.pour = Number(el.value) as IdJoueur; rendre(); return;
    case 'bac-arrivee': bac.arrivee = el.checked; return;
    case 'bac-quantite': bac.quantite = Math.trunc(Number(el.value) || 0); return;
  }
});

app.addEventListener('input', (ev) => {
  const el = ev.target as HTMLInputElement;
  if (el.classList.contains('chat-champ')) { brouillon = el.value; return; }
  if (saisieEcran(ev, rendre)) return;
  if (el.dataset.champ === 'bac-pv') bac.pv = Math.max(1, Math.trunc(Number(el.value) || 1));
  if (el.dataset.champ === 'bac-quantite') bac.quantite = Math.trunc(Number(el.value) || 0);
});

app.addEventListener('keydown', (ev) => { saisieEcran(ev, rendre); });


// ---------------------------------------------------------------- survol, aperçu et glisser-déposer

const prevision = document.getElementById('prevision')!;

/** État reconstruit à partir de la vue, gardé tant que la vue ne change pas (survols successifs). */
let etatSurvol: { vue: Vue; etat: Etat } | null = null;
function etatVue(v: Vue): Etat {
  if (etatSurvol?.vue !== v) etatSurvol = { vue: v, etat: etatPourIndices(v) };
  return etatSurvol.etat;
}

let survole: string | null = null;

function effacerSurvol(): void {
  survole = null;
  app.querySelectorAll('.survol-deplacement, .survol-portee, .survol-cible').forEach((el) => el.classList.remove('survol-deplacement', 'survol-portee', 'survol-cible'));
}

function marquerCase(c: Case, classe: string, e: Etat, sauf?: Pion): void {
  app.querySelector(`.case[data-x="${c.x}"][data-y="${c.y}"]`)?.classList.add(classe);
  const q = pionEn(e, c.x, c.y);
  if (q && q !== sauf) app.querySelector(`.pion[data-uid="${q.uid}"]`)?.classList.add(classe);
}

/**
 * Survol d'un pion. Le sien, pendant son combat : ses vrais déplacements et ses vraies cibles (ce qu'on peut faire
 * en le glissant). Un autre : sa zone de menace (déplacement et portée).
 */
function montrerSurvol(uid: string): void {
  const v = message?.vue;
  if (!v || survole === uid || glisse?.actif || !reglages().aidesSurvol) return;
  effacerSurvol();
  survole = uid;
  marquerZone(v, uid);
}

/**
 * Survol d'une ligne de « En jeu » (demande de Julian du 18/12/2026 : « si un joueur a 8 araignées, passer sa souris
 * dessus montre tous les pions araignée et leurs déplacements ») : ses pions s'éclairent, avec les déplacements et la
 * portée de chacun réunis sur le plateau.
 */
function montrerZones(uids: string): void {
  const v = message?.vue;
  if (!v || survole === `en-jeu:${uids}` || glisse?.actif) return;
  effacerSurvol();
  survole = `en-jeu:${uids}`;
  for (const uid of uids.split(' ').filter(Boolean)) marquerZone(v, uid);
}

/** Les cases où ce pion peut aller (vert) et celles qu'il menace (rouge), comme au survol. */
function marquerZone(v: Vue, uid: string): void {
  const e = etatVue(v);
  const p = e.pions.find((x) => x.uid === uid);
  const vp = v.pions.find((x) => x.uid === uid);
  if (!p || !vp) return;
  if (deplacable(v, vp)) {
    for (const c of deplacementsPossibles(e, uid)) marquerCase(c, 'survol-deplacement', e, p);
    if (!v.controle) {
      const c = ciblesPossibles(e, uid);
      for (const q of c.pions) app.querySelector(`.pion[data-uid="${q}"]`)?.classList.add('survol-cible');
      for (const b of c.batiments) app.querySelector(`.emplacement[data-uid="${b}"]`)?.classList.add('survol-cible');
      for (const k of c.cases) marquerCase(k, 'survol-cible', e);
    }
    return;
  }
  for (const c of destinations(e, p)) marquerCase(c, 'survol-deplacement', e, p);
  for (const c of casesPortee(e, p)) marquerCase(c, 'survol-portee', e, p);
  // La rangée de bâtiments adverse compte comme une rangée de plus : les niches à sa portée sont menacées aussi.
  if (e.options.batimentsAPortee) {
    for (const c of colonnesBatimentsAPortee(e, p)) app.querySelector(`.emplacement[data-joueur="${adversaire(p.proprietaire)}"][data-colonne="${c}"]`)?.classList.add('survol-portee');
  }
}

/**
 * Survol d'un bâtiment (demande de Julian du 15/12/2026) : un bâtiment dont un effet vise « la colonne de ce
 * bâtiment » (Cité de Sang, Kraken, Bateau pirate, Port des aventuriers…) montre cette colonne, comme la portée d'un
 * pion ; quand l'effet frappe « le premier pion » de la colonne, ce pion est entouré de rouge.
 */
function montrerSurvolBatiment(uid: string): void {
  const v = message?.vue;
  if (!v || survole === uid || glisse?.actif || !reglages().aidesSurvol) return;
  const e = etatVue(v);
  const b = e.batiments.find((x) => x.uid === uid);
  if (!b) return;
  const selecteurs: Selecteur[] = [];
  let colonne = false;
  const parcourir = (x: unknown): void => {
    if (Array.isArray(x)) { x.forEach(parcourir); return; }
    if (!x || typeof x !== 'object') return;
    const o = x as Record<string, unknown>;
    if (o.zone === 'colonne_batiment') { colonne = true; selecteurs.push(o as Selecteur); }
    if (o.ou === 'colonne_batiment') colonne = true;
    Object.values(o).forEach(parcourir);
  };
  parcourir(capacitesDe(e, b));
  if (!colonne) return;
  effacerSurvol();
  survole = uid;
  for (let y = 0; y < hauteur(e); y++) marquerCase({ x: b.colonne, y }, 'survol-portee', e);
  const o: Origine = { joueur: b.proprietaire, source: b.uid, modele: b.modele, contexte: { precedentes: [] } };
  const depart = { x: b.colonne, y: b.proprietaire === 0 ? -1 : hauteur(e) };
  for (const sel of selecteurs) {
    if (sel.qui !== 'premier') continue;
    const refs = candidats(e, o, sel);
    if (!refs.length) continue;
    const ecart = (r: (typeof refs)[number]) => Math.min(...casesDeRef(e, r).map((c) => Math.abs(c.x - depart.x) + Math.abs(c.y - depart.y)));
    const premier = refs.reduce((a, r) => (ecart(r) < ecart(a) ? r : a));
    if ('pion' in premier) app.querySelector(`.pion[data-uid="${premier.pion}"]`)?.classList.add('survol-cible');
  }
}

/** Au survol d'un pion ou d'un bâtiment, sa carte s'affiche à gauche, par-dessus la carte sélectionnée. */
function montrerApercu(el: HTMLElement): void {
  const v = message?.vue;
  const fente = app.querySelector<HTMLElement>('.fente-apercu');
  if (!v || !fente) return;
  const cle = el.dataset.uid ?? el.dataset.apercu ?? '';
  if (selection && selection.type !== 'carte' && selection.uid === cle) return cacherApercu();
  if (fente.dataset.pour === cle) return;
  let html = '';
  if (el.classList.contains('pion') || el.classList.contains('recap-ligne')) {
    const p = v.pions.find((q) => q.uid === el.dataset.uid);
    if (p) html = carteHtml(ficheDuPion(p), { largeur: '100%', classes: ['lue'] });
  } else if (el.dataset.apercu) {
    const m = MODELES.get(el.dataset.apercu);
    const b = v.batiments.find((z) => z.uid === el.dataset.uid);
    if (m) {
      const fiche = ficheModele(m, v.options.coutAmelioration);
      html = carteHtml(b ? { ...fiche, pv: b.pv, pvMax: b.pvMax, niveau: b.niveau } : fiche, { largeur: '100%', classes: ['lue'] });
    }
  }
  if (!html) return cacherApercu();
  fente.innerHTML = html;
  fente.dataset.pour = cle;
  ajusterTextes(fente);
  fente.classList.add('visible');
}

function cacherApercu(): void {
  const fente = app.querySelector<HTMLElement>('.fente-apercu');
  if (!fente) return;
  fente.classList.remove('visible');
  fente.dataset.pour = '';
}

// ---------------------------------------------------------------- loupe : une carte en très grand

const loupe = document.createElement('div');
loupe.id = 'loupe';
loupe.hidden = true;
document.body.appendChild(loupe);

/** Les dessins partagés d'une carte copiée citent la vignette de son illustration : en grand, ils prennent l'image entière. */
function enImagesEntieres(copie: HTMLElement): void {
  for (const u of copie.querySelectorAll('use')) {
    const id = u.getAttribute('href')?.slice(1);
    const g = id ? document.getElementById(id) : null;
    if (!g || !aDesVignettes(g.innerHTML)) continue;
    if (!document.getElementById(`${id}-grand`)) {
      const grand = g.cloneNode(false) as Element;
      grand.id = `${id}-grand`;
      grand.innerHTML = imagesEntieres(g.innerHTML);
      g.after(grand);
    }
    u.setAttribute('href', `#${id}-grand`);
  }
}

/** Carte à montrer en grand pour un élément de la page : pion, bâtiment, carte d'une main, d'une pioche, d'un cimetière. */
function carteEnGrand(el: HTMLElement): string {
  const v = message?.vue;
  const largeur = tailleZoomee('24rem', 88, 60);
  const pion = el.closest<HTMLElement>('.pion[data-uid]');
  if (pion && v) {
    const p = pionVue(v, pion.dataset.uid!);
    // Un pion du plateau : ses actifs sont cliquables sur la carte (icône), comme sous elle.
    const actifs = pion.closest('.table') ? etatsActifs(v, p?.uid ?? '') : undefined;
    return p ? carteHtml(ficheDuPion(p), { largeur, classes: ['grande'], actifs }) : '';
  }
  const carte = el.closest<HTMLElement>('.carte-jeu');
  if (carte) {
    const copie = carte.cloneNode(true) as HTMLElement;
    for (const a of ['data-action', 'role', 'tabindex', 'title']) copie.removeAttribute(a);
    copie.classList.remove('en-main', 'selection', 'jouable', 'a-choisir', 'marquee', 'lue');
    copie.classList.add('grande');
    copie.style.setProperty('--l', largeur);
    copie.querySelectorAll<HTMLElement>('.texte').forEach((t) => t.style.removeProperty('--ajuste'));
    enImagesEntieres(copie);
    return copie.outerHTML;
  }
  const objet = el.closest<HTMLElement>('[data-apercu]');
  const m = objet && MODELES.get(objet.dataset.apercu!);
  if (!objet || !m) return '';
  const b = v?.batiments.find((z) => z.uid === objet.dataset.uid);
  const fiche = ficheModele(m, v?.options.coutAmelioration);
  const plateau = !!b && !!v && !!objet.closest('.table');
  return carteHtml(b ? { ...fiche, pv: b.pv, pvMax: b.pvMax, niveau: b.niveau } : fiche,
    { largeur, classes: ['grande'], actifs: plateau ? etatsActifs(v!, b!.uid) : undefined, amelioration: plateau ? ameliorationDe(v!, b!).am : undefined });
}

/** L'amélioration d'un bâtiment, pour sa carte en grand et le clic droit : possible, refusée (et pourquoi), ou rien. */
function ameliorationDe(v: Vue, b: Batiment): { am: OptionsCarte['amelioration']; cout: number } {
  const moi = session!.joueur;
  const monTour = moi !== null && v.joueurActif === moi && !v.resultat && !v.decision && !v.attente;
  const cout = b.niveau < 3 ? v.options.coutAmelioration[(b.niveau + 1) as 2 | 3] : 0;
  if (!monTour || b.proprietaire !== moi || !enPhase(v, 'jeu') || b.niveau >= 3 || bloqueParPioche(v) || v.controle) return { am: undefined, cout };
  const am: OptionsCarte['amelioration'] = v.joueurs[moi!].dollars >= cout ? { etat: 'disponible', action: 'ameliorer', donnees: { uid: b.uid } }
    : { etat: 'refuse', mention: `Amélioration : il faut ${cout} PO.` };
  return { am, cout };
}

/**
 * Sous la carte en grand d'un pion ou d'un bâtiment du plateau : à qui il est et où, ce qui l'empêche de bouger, ses
 * effets en cours, ses actifs et son amélioration en clair, et les outils du bac à sable (ce que montrait la carte lue
 * à gauche jusqu'au 18/12/2026).
 */
function infosPlateau(el: HTMLElement): string {
  const v = message?.vue;
  if (!v || !session || !el.closest('.table')) return '';
  const e = etatVue(v);
  const moi = session.joueur;
  const monTour = moi !== null && v.joueurActif === moi && !v.resultat && !v.decision && !v.attente;
  const pionEl = el.closest<HTMLElement>('.pion[data-uid]');
  if (pionEl) {
    const p = pionVue(v, pionEl.dataset.uid!);
    if (!p) return '';
    let raison = '';
    if (monTour && p.proprietaire === moi && enPhase(v, 'combat') && !p.aBouge) {
      const reel = e.pions.find((x) => x.uid === p.uid) ?? e.pions.find((x) => x.passager?.uid === p.uid)?.passager;
      raison = (reel && raisonNePeutPasBouger(e, reel)) || '';
    }
    // Mal de l'invocation : arrivé ce tour, il n'attaque pas encore les Empereurs.
    const reelPion = e.pions.find((x) => x.uid === p.uid);
    const mal = reelPion && reelPion.proprietaire === v.joueurActif && malInvocation(e, reelPion) ? `<p class="meta mal-invocation">${e.options.malInvocationMoitie
      ? 'Arrivé ce tour : il peut attaquer les pions, les bâtiments et les Empereurs sortis de leur moitié du plateau, pas encore les autres Empereurs.'
      : 'Arrivé ce tour : il peut attaquer les pions et les bâtiments, pas encore les Empereurs.'}</p>` : '';
    return `<div class="loupe-infos"><p class="origine"><strong>${nomCamp(p.proprietaire)}</strong> · case ${nomCase(p)}${p.empereur ? ` · ${p.empereur === 'inconnu' ? 'vrai ou faux ?' : p.empereur === 'vrai' ? 'vrai Empereur' : 'Faux-Empereur'}` : ''}</p>
      ${mal}${boutonsActifs(v, p.uid, MODELES.get(p.modele))}${raison ? `<p class="meta">${echapper(raison)}</p>` : ''}${rendreModificateurs(v, { pion: p.uid })}
      ${p.passager ? `<p class="meta">Abrite : ${echapper(p.passager.nom)}</p>` : ''}${outilsBac(v, p.uid, p.pv, !!p.empereur)}</div>`;
  }
  const b = v.batiments.find((z) => z.uid === el.closest<HTMLElement>('.emplacement[data-uid]')?.dataset.uid) as Batiment | undefined;
  if (!b) return '';
  const { am, cout } = ameliorationDe(v, b);
  return `<div class="loupe-infos"><p class="origine"><strong>${nomCamp(b.proprietaire)}</strong> · niveau ${b.niveau} · colonne ${COLONNES[b.colonne]}</p>
    ${boutonsActifs(v, b.uid, MODELES.get(b.modele))}${boutonAmelioration(am, b.uid, b.niveau, cout)}${rendreModificateurs(v, { batiment: b.uid })}${outilsBac(v, b.uid, b.pv, false, b.niveau)}</div>`;
}

/** Sous la carte en grand : ce qu'on peut en faire (la jouer, la garder, la choisir). */
function actionsLoupe(el: HTMLElement): string {
  const v = message?.vue;
  const moi = session?.joueur;
  const boutons: string[] = [];
  const carte = el.closest<HTMLElement>('.carte-jeu');
  if (carte && v && moi !== null && moi !== undefined) {
    const a = carte.dataset.action;
    if (a === 'carte') {
      const c = v.main.find((x) => x.uid === carte.dataset.uid);
      const m = c && MODELES.get(c.modele);
      const e = enPhase(v, 'jeu') && v.joueurActif === moi && !v.decision && !v.attente && !bloqueParPioche(v) ? etatVue(v) : null;
      if (c && m && e) {
        const refus = raisonCarte(e, moi, c, m);
        if (refus) boutons.push(`<p class="meta refus-carte">${echapper(refus)}</p>`);
        else if (m.categorie === 'Sort' && !Object.values(m.coutFaveurs).includes('X')) boutons.push(`<button class="bouton principal" data-action="jouer-carte" data-uid="${c.uid}">Jouer ce sort</button>`);
        else {
          const libelle = m.categorie === 'Pion' ? 'Poser ce pion : choisir une case' : m.categorie === 'Bâtiment' ? 'Poser ce bâtiment : choisir un emplacement' : 'Choisir X, puis jouer ce sort';
          boutons.push(`<button class="bouton principal" data-action="choisir-carte" data-uid="${c.uid}">${libelle}</button>`);
        }
      }
    } else if ((a === 'garder' || a === 'choisir') && carte.dataset.index !== undefined) {
      boutons.push(`<button class="bouton principal" data-action="${a}" data-index="${carte.dataset.index}">${a === 'garder' ? 'Garder cette carte' : 'Choisir cette carte'}</button>`);
    }
  }
  // Éditeur de deck : ajouter cette carte au deck, ou l'en retirer.
  const deck = actionsLoupeDeck(el.closest<HTMLElement>('[data-modele]')?.dataset.modele ?? el.closest<HTMLElement>('[data-apercu]')?.dataset.apercu);
  if (deck) boutons.push(deck);
  boutons.push('<button class="bouton" data-action="fermer-loupe">Fermer</button>');
  return boutons.join('');
}

/** Modèle de la carte montrée en grand, s'il est connu : pion du plateau, carte de la main, de la Collection, d'un aperçu. */
function modeleDeLoupe(el: HTMLElement): Modele | undefined {
  const v = message?.vue;
  const pion = el.closest<HTMLElement>('.pion[data-uid]');
  if (pion) return v ? MODELES.get(pionVue(v, pion.dataset.uid!)?.modele ?? '') : undefined;
  const id = el.closest<HTMLElement>('[data-modele]')?.dataset.modele ?? el.closest<HTMLElement>('[data-apercu]')?.dataset.apercu;
  if (id) return MODELES.get(id);
  const uid = el.closest<HTMLElement>('.carte-jeu')?.dataset.uid;
  const c = uid && v ? [...v.main, ...v.joueurs.flatMap((j) => j.cimetiere ?? [])].find((x) => x.uid === uid) : undefined;
  return c ? MODELES.get(c.modele) : undefined;
}

/** À côté de la carte en grand : son histoire (demande de Julian du 14/12/2026, « prévois un espace lore »). */
function histoireLoupe(m: Modele | undefined): string {
  if (!m) return '';
  const divinite = m.empereur && m.deck === 'universelles' ? '' : m.deck === 'universelles' ? 'Universelle' : NOMS_DECKS[m.deck as Deck] ?? '';
  const nature = [m.empereur ? 'Empereur' : m.categorie, divinite, m.recompense ? 'Récompense' : m.rarete].filter(Boolean).join(' · ');
  const types = m.types.filter((t) => t !== 'Empereur').join(', ');
  const paragraphes = m.lore.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const histoire = paragraphes.length
    ? paragraphes.map((p) => `<p>${echapper(p).replace(/\n/g, '<br>')}</p>`).join('')
    : '<p class="loupe-lore-vide">L\'histoire de cette carte n\'est pas encore écrite.</p>';
  return `<aside class="loupe-lore deck-${m.deck}" aria-label="Histoire de la carte">
    <h2>${echapper(m.nom)}</h2>
    <p class="loupe-lore-nature">${echapper(nature)}</p>
    ${types ? `<p class="loupe-lore-types">${echapper(types)}</p>` : ''}
    ${m.ambiance ? `<blockquote>${echapper(m.ambiance)}</blockquote>` : ''}
    <h3>Histoire</h3>
    <div class="loupe-lore-texte">${histoire}</div>
  </aside>`;
}

/**
 * Pion ou bâtiment du plateau dont la carte est montrée en grand : un clic à côté de la carte la ferme et passe au
 * plateau s'il tombe sur une case ou une cible.
 */
let loupePlateau: ObjetPlateau | null = null;

function ouvrirLoupe(el: HTMLElement): void {
  const html = carteEnGrand(el);
  if (!html) return;
  cacherApercu();
  cacherInfobulle();
  const pion = el.closest<HTMLElement>('.table .pion[data-uid]');
  const batiment = pion ? null : el.closest<HTMLElement>('.table .emplacement[data-uid]');
  loupePlateau = pion ? { type: 'pion', uid: pion.dataset.uid! } : batiment ? { type: 'batiment', uid: batiment.dataset.uid! } : null;
  loupe.classList.toggle('depuis-plateau', !!loupePlateau);
  const infos = infosPlateau(el);
  const actions = actionsLoupe(el);
  loupe.dataset.agit = actions.includes('bouton principal') ? 'oui' : '';
  // La carte est de face, sans rotation, sans reflet ni aide écrite (maquette d'Eliot du 19/12/2026).
  loupeModele = el.closest<HTMLElement>('[data-modele]')?.dataset.modele ?? null;
  const histoire = histoireLoupe(modeleDeLoupe(el));
  loupe.innerHTML = `<div class="loupe-fond" data-action="fermer-loupe"></div>
    <div class="loupe-contenu${histoire ? ' avec-lore' : ''}"><div class="loupe-colonne"><div class="loupe-scene"><div class="loupe-pivot">${html}</div></div>${infos}<div class="actions">${actions}</div></div>${histoire}</div>
    <button class="loupe-fermer" data-action="fermer-loupe" aria-label="Fermer">✕</button>`;
  loupe.hidden = false;
  completerLoupeCollection(el, html);
  ajusterTextes(loupe);
  loupe.getBoundingClientRect();
  loupe.classList.add('ouverte');
}

// ---------------------------------------------------------------- carte en grand de la Collection

/** La carte de la Collection montrée en grand (son modèle), pour passer à la voisine avec les flèches. */
let loupeModele: string | null = null;

/** Les cartes de la grille de la Collection, dans l'ordre de l'écran (donc du tri et des filtres). */
const cartesDeLaGrille = () => [...document.querySelectorAll<HTMLElement>('.md-grille .md-carte[data-modele]')];

/**
 * Carte en grand ouverte depuis la grille de la Collection (maquette d'Eliot du 19/12/2026) : à droite, la nature, le
 * nom, les types, les mots-clés et effets de la carte (leurs rappels), puis son histoire ; de part et d'autre, des flèches
 * en losange vers la carte voisine ; en bas, ce qu'on en possède, le bouton du deck en construction et le rappel des touches.
 */
function completerLoupeCollection(el: HTMLElement, html: string): void {
  loupe.classList.remove('zlp');
  if (!loupeModele || !el.closest('.md-grille')) return;
  const m = MODELES.get(loupeModele);
  if (!m) return;
  loupe.classList.add('zlp');
  const lore = loupe.querySelector<HTMLElement>('.loupe-lore');
  if (lore) {
    // Les mots-clés et les effets du plateau du texte de la carte, avec leur rappel (data-info des infobulles).
    const vus = new Set<string>();
    const lignes: string[] = [];
    const texte = html.slice(Math.max(0, html.indexOf('class="texte"')));
    for (const r of texte.matchAll(/data-info="([^"]*)"/g)) {
      const v = r[1]!.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
      const i = v.indexOf(' : ');
      if (i < 0) continue;
      const nom = v.slice(0, i), regle = v.slice(i + 3);
      if (vus.has(nom) || /^faveurs?\b/i.test(nom)) continue;
      vus.add(nom);
      lignes.push(`<div class="zl-mk"><b>${echapper(nom)}</b><span>${echapper(regle)}</span></div>`);
    }
    const nature = lore.querySelector('.loupe-lore-nature');
    if (nature) lore.prepend(nature);
    const titre = lore.querySelector('h3');
    if (lignes.length && titre) titre.insertAdjacentHTML('beforebegin', `<h3>Mots-clés et effets</h3>${lignes.join('')}`);
  }
  const cartes = cartesDeLaGrille();
  const i = cartes.findIndex((x) => x.dataset.modele === loupeModele);
  const deck = deckEnConstruction();
  const actions = loupe.querySelector<HTMLElement>('.loupe-colonne > .actions');
  const boutons = actions ? [...actions.querySelectorAll<HTMLElement>('[data-action^="deck-"], .meta')].map((x) => x.outerHTML).join('') : '';
  loupe.insertAdjacentHTML('beforeend', `<button class="zl-fl g" data-zl="-1" aria-label="Carte précédente"${i <= 0 ? ' disabled' : ''}><span>‹</span></button><button class="zl-fl d" data-zl="1" aria-label="Carte suivante"${i < 0 || i >= cartes.length - 1 ? ' disabled' : ''}><span>›</span></button><div class="zl-bas"><span class="zl-pos">${m.empereur ? '' : `Possédée × ${possedees(loupeModele)}`}${deck ? `<em>dont ${deck.cartes[loupeModele] ?? 0} dans ${echapper(deck.nom)}</em>` : ''}</span>${boutons}<span class="zl-nav"><span class="zl-kb">←</span><span class="zl-kb">→</span> dans l'ordre du tri</span></div>`);
}

/** Passe à la carte voisine de la grille (d = −1 ou 1). Faux si la carte en grand ne vient pas de la grille. */
function carteVoisine(d: number): boolean {
  const cartes = cartesDeLaGrille();
  const i = cartes.findIndex((x) => x.dataset.modele === loupeModele);
  if (i < 0) return false;
  const voisine = cartes[i + d];
  if (!voisine) return true;
  voisine.scrollIntoView({ block: 'nearest' });
  ouvrirLoupe(voisine);
  return true;
}

document.addEventListener('keydown', (ev) => {
  if (loupe.hidden || !loupeModele || (ev.target as HTMLElement | null)?.closest?.('input, textarea, select')) return;
  const d = ev.key === 'ArrowRight' || ev.key === 'ArrowDown' ? 1 : ev.key === 'ArrowLeft' || ev.key === 'ArrowUp' ? -1 : 0;
  if (d && carteVoisine(d)) { ev.preventDefault(); ev.stopImmediatePropagation(); }
}, true);

document.addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement | null)?.closest?.<HTMLElement>('#loupe .zl-fl');
  if (!b) return;
  ev.preventDefault();
  ev.stopImmediatePropagation();
  carteVoisine(Number(b.dataset.zl));
}, true);

function fermerLoupe(): void {
  loupePlateau = null;
  loupeModele = null;
  loupe.classList.remove('ouverte', 'depuis-plateau', 'zlp');
  loupe.hidden = true;
  loupe.innerHTML = '';
  loupe.dataset.agit = '';
}

/** Le zoom a changé : l'en-tête affiche la nouvelle valeur, les textes des cartes se réajustent. */
function zoomer(pas: number): void {
  if (!changerZoom(pas)) return;
  if (!loupe.hidden) {
    loupe.querySelectorAll<HTMLElement>('.texte').forEach((t) => t.style.removeProperty('--ajuste'));
    ajusterTextes(loupe);
  }
  rendre();
}

loupe.addEventListener('click', (ev) => {
  const t = ev.target as HTMLElement;
  const a = t.closest<HTMLElement>('[data-action]');
  const depuis = loupePlateau;
  if (!a) {
    if (!t.closest('.loupe-pivot, .actions, .loupe-infos, .loupe-lore')) fermerLoupe();
    return;
  }
  fermerLoupe();
  if (a.classList.contains('loupe-fond') && depuis) {
    // Clic à côté de la carte d'un pion : elle se ferme, et le clic passe au plateau s'il tombe sur une case où aller,
    // une cible ou un autre pion (on peut cliquer le pion, lire sa carte, puis cliquer sa case d'arrivée).
    const sous = document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null;
    const cible = sous?.closest<HTMLElement>('[data-action="case"], [data-action="pion"], [data-action="emplacement"]');
    const utile = cible && app.contains(cible) && (cible.dataset.action === 'case' ? cible.matches('.deplacement, .cible-case, .option, .pose') : cible.dataset.uid && cible.dataset.uid !== depuis.uid);
    if (utile) cible.click();
    return;
  }
  if (a.dataset.action === 'fermer-loupe') return;
  // Les actions des écrans (éditeur de deck) d'abord, puis celles de la partie.
  if (!clicEcran(a, rendre)) void traiterClic(ev);
});

// Les outils du bac à sable sous la carte d'un pion : le champ des PV.
loupe.addEventListener('input', (ev) => {
  const el = ev.target as HTMLInputElement;
  if (el.dataset.champ === 'bac-pv') bac.pv = Math.max(1, Math.trunc(Number(el.value) || 1));
});

loupe.addEventListener('wheel', (ev) => {
  ev.preventDefault();
  zoomer(ev.deltaY < 0 ? 1 : -1);
}, { passive: false });

document.addEventListener('keydown', (ev) => {
  const t = ev.target as HTMLElement;
  if (t.closest('input, textarea, select') || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  if (ev.key === 'Escape' && !bulle.hidden) { fermerBulle(); return; }
  if (ev.key === 'Escape' && !loupe.hidden) { fermerLoupe(); return; }
  if (!session && toucheBoutique(ev)) return;
  if (ev.key === 'Escape' && panneau) { panneau = null; rendre(); return; }
  if (ev.key === 'Escape' && glisse?.actif) { lacherGlisse(null); return; }
  if (ev.key === 'Escape' && visee) { annulerVisee(); return; }
  if (ev.key === 'Escape' && renoncerActif()) return;
  if (ev.key === 'Escape' && selection && session) { selection = null; rendre(); return; }
  if (!session) return;
  if (raccourciPartie(ev)) { ev.preventDefault(); return; }
  if (ev.key === '+' || ev.key === '=') zoomer(1);
  else if (ev.key === '-' || ev.key === '_') zoomer(-1);
});

/**
 * Raccourcis de la partie (demande de Julian du 18/12/2026, « Raccourcis clavier ») : Tab (Maj + Tab à rebours)
 * choisit le pion suivant qui peut encore agir (losange d'or ou halo d'actif), dans l'ordre de l'écran ; A utilise
 * l'actif du pion ou du bâtiment choisi (comme le double-clic) ; Espace finit le tour (le bouton du tour, avec sa
 * confirmation si elle est demandée). Rien quand une loupe, un panneau ou un choix est ouvert, ni hors de votre tour
 * (Tab garde alors son rôle habituel).
 */
function raccourciPartie(ev: KeyboardEvent): boolean {
  const v = message?.vue;
  if (!v || panneau || !loupe.hidden || !bulle.hidden || glisse?.actif || visee) return false;
  if (ev.key === 'Tab') {
    const pions = [...app.querySelectorAll<HTMLElement>('.table .pion.peut-agir[data-uid], .table .pion.a-un-actif[data-uid]')];
    if (!pions.length) return false;
    const places = pions.map((el) => ({ uid: el.dataset.uid!, r: el.getBoundingClientRect() }))
      .sort((a, b) => Math.abs(a.r.top - b.r.top) > 4 ? a.r.top - b.r.top : a.r.left - b.r.left);
    const ici = selection?.type === 'pion' ? places.findIndex((x) => x.uid === selection!.uid) : -1;
    const n = places.length;
    const suivant = ici < 0 ? (ev.shiftKey ? n - 1 : 0) : (ici + (ev.shiftKey ? n - 1 : 1)) % n;
    selection = { type: 'pion', uid: places[suivant]!.uid };
    cacherInfobulle();
    rendre();
    return true;
  }
  if (ev.repeat) return false;
  if (ev.key === ' ' || ev.code === 'Space') {
    const bouton = app.querySelector<HTMLButtonElement>('.bouton-tour[data-action="passer"], .bouton-tour[data-action="piocher"]');
    if (!bouton || bouton.disabled) return false;
    // Un bouton qui a le focus serait aussi activé par l'espace au relâchement.
    (document.activeElement as HTMLElement | null)?.blur?.();
    bouton.click();
    return true;
  }
  if ((ev.key === 'a' || ev.key === 'A') && (selection?.type === 'pion' || selection?.type === 'batiment')) {
    if (!etatsActifs(v, selection.uid).length) return false;
    activerParDoubleClic(v, { type: selection.type, uid: selection.uid });
    return true;
  }
  return false;
}

// Touche Maj maintenue : le nom de tous les jetons du plateau (charte de décembre 2026) ; cachés au relâchement et si la
// fenêtre perd le focus.
const nomsTous = (oui: boolean) => document.documentElement.classList.toggle('noms-tous', oui);
document.addEventListener('keydown', (ev) => { if (ev.key === 'Shift' && !(ev.target as HTMLElement).closest('input, textarea, select')) nomsTous(true); });
document.addEventListener('keyup', (ev) => { if (ev.key === 'Shift') nomsTous(false); });
window.addEventListener('blur', () => nomsTous(false));

/**
 * Clic droit (demande de Julian du 18/12/2026 : « fais le clic droit, pas le même clic que pour déplacer le pion ») :
 * la carte en grand, celle d'un pion ou d'un bâtiment avec, sous elle, ses actifs et son amélioration. Il renonce
 * d'abord à ce qu'on était en train de viser (actif, pose d'une carte, glissement), sans rien dépenser.
 */
app.addEventListener('contextmenu', (ev) => {
  // Un appui long tactile donne aussi un clic droit : la bulle du maintien garde la main.
  if (maintien || !bulle.hidden) { ev.preventDefault(); return; }
  if (visee) { ev.preventDefault(); annulerVisee(); return; }
  if (message?.vue.peutRenoncer && session) { ev.preventDefault(); renoncerActif(); return; }
  if (glisse?.actif) { ev.preventDefault(); lacherGlisse(null); return; }
  if (selection?.type === 'carte' && session && !(ev.target as HTMLElement).closest('.carte-jeu')) { ev.preventDefault(); selection = null; rendre(); return; }
  const t = ev.target as HTMLElement;
  const el = t.closest<HTMLElement>('.carte-jeu, .pion[data-uid], .table .emplacement.occupe[data-uid], [data-apercu]');
  if (!el) return;
  ev.preventDefault();
  ouvrirLoupe(el);
});

/** Place un élément flottant près du pointeur, du côté où il y a de la place. */
function placer(el: HTMLElement, x: number, y: number, ecart: number): void {
  const l = el.offsetWidth || 220, h = el.offsetHeight || 300;
  const gauche = x + ecart + l > innerWidth ? x - ecart - l : x + ecart;
  el.style.left = `${Math.max(4, gauche)}px`;
  el.style.top = `${Math.max(4, Math.min(innerHeight - h - 4, y - h / 2))}px`;
}

/** Nom d'un pion ou d'un bâtiment pour la prévision. */
function nomObjet(v: Vue, uid: string): string {
  const p = v.pions.find((q) => q.uid === uid);
  if (p) return p.nom;
  const b = v.batiments.find((q) => q.uid === uid);
  return b ? nomModele(b.modele) : noms.get(uid) ?? 'un pion';
}

/** Ce qu'une action ferait à chaque pion ou bâtiment touché, pour la marque posée sur son jeton. */
interface Prevu { perte: number; soin: number; annule: boolean; mort: boolean }

/**
 * Prévision d'une action, calculée en la jouant sur une copie de l'état visible : dégâts, Riposte, Bouclier,
 * éliminations. Les informations cachées (vrai Empereur, pièges adverses, hasard) peuvent changer le résultat réel.
 */
function prevoirTout(v: Vue, action: Intention, puis?: Intention): { lignes: string[]; effets: Map<string, Prevu> } {
  const effets = new Map<string, Prevu>();
  const effet = (uid: string) => { let x = effets.get(uid); if (!x) effets.set(uid, x = { perte: 0, soin: 0, annule: false, mort: false }); return x; };
  try {
    const joueur = joueurAttendu(etatVue(v));
    const r = appliquer(etatVue(v), { ...action, joueur } as Action);
    const evenements = [...r.evenements];
    if (puis) evenements.push(...appliquer(r.etat, { ...puis, joueur } as Action).evenements);
    const lignes: string[] = [];
    // Un pion caché (Ciel cendré) : la copie de l'état visible ne connaît pas ses PV, le résultat est inconnu.
    const caches = new Set(v.pions.filter((p) => p.cache).map((p) => p.uid));
    let inconnu = false;
    for (const ev of evenements) {
      if ((ev.type === 'degats' || ev.type === 'elimination') && caches.has(ev.victime)) {
        if (!inconnu) lignes.push('Pion caché : résultat inconnu');
        inconnu = true;
        continue;
      }
      if (ev.type === 'degats') {
        if (ev.annule) effet(ev.victime).annule = true; else effet(ev.victime).perte += ev.montant;
        const raison = ev.raison === 'riposte' ? ' (Riposte)' : ev.raison === 'explosion' ? ' (Explosif)' : ev.raison === 'infection' ? ' (case infectée)' : ev.raison === 'piege' ? ' (piège)' : '';
        lignes.push(ev.annule ? `${nomObjet(v, ev.victime)} : ${ev.annule} annule les dégâts${raison}` : `${nomObjet(v, ev.victime)} : −${ev.montant} PV${raison}`);
      } else if (ev.type === 'elimination') {
        effet(ev.victime).mort = true;
        lignes.push(`<b>${nomObjet(v, ev.victime)} est éliminé</b>`);
      } else if (ev.type === 'soin') {
        effet(ev.cible).soin += ev.montant;
        lignes.push(`${nomObjet(v, ev.cible)} : +${ev.montant} PV`);
      }
    }
    return { lignes, effets };
  } catch {
    return { lignes: [], effets };
  }
}

/**
 * Aperçu des dégâts (demande de Julian du 18/12/2026) : en plus de la bulle de prévision, chaque pion ou bâtiment que
 * l'action toucherait porte sur son jeton ce qu'il perdrait (« −3 », ses PV restants dessous), ce qu'il gagnerait
 * (« +2 »), « Bouclier » si ses dégâts sont annulés, et un crâne s'il serait éliminé (riposte comprise). Les marques
 * s'effacent avec la bulle, et au rendu suivant.
 */
function montrerPrevision(titre: string, res: { lignes: string[]; effets: Map<string, Prevu> }, attaque: boolean, x: number, y: number, r: number): void {
  effacerPrevu();
  const v = message?.vue;
  prevision.innerHTML = `<strong>${echapper(titre)}</strong>${res.lignes.map((l) => `<span>${l}</span>`).join('')}${attaque && !res.lignes.length ? '<span>Aucun dégât prévu.</span>' : ''}`;
  placer(prevision, x, y, r);
  prevision.classList.add('visible');
  etiquette.classList.add('sous-prevision'); // la bulle nomme déjà la cible : l'étiquette cacherait sa marque
  if (!v) return;
  for (const [uid, e] of res.effets) {
    const el = app.querySelector<HTMLElement>(`.table .pion[data-uid="${uid}"], .table .emplacement[data-uid="${uid}"]`);
    if (!el) continue;
    const o = v.pions.find((q) => q.uid === uid) ?? v.batiments.find((q) => q.uid === uid);
    const pv = o && typeof o.pv === 'number' ? Math.max(0, o.pv - e.perte + e.soin) : null;
    const net = e.soin - e.perte;
    const texte = e.mort ? '' : net < 0 ? `−${-net}` : net > 0 ? `+${net}` : e.annule ? 'Bouclier' : '';
    if (!texte && !e.mort) continue;
    const marque = document.createElement('span');
    marque.className = `prevu${e.mort ? ' mort' : net > 0 ? ' soin' : !net && e.annule ? ' annule' : ''}`;
    marque.setAttribute('aria-hidden', 'true');
    marque.innerHTML = e.mort
      ? `<span class="prevu-crane">${iconeDivinite('khim_tay', PARCHEMIN_CLAIR, '#1e1712', 'crane-dessin')}</span>`
      : `<span class="prevu-valeur">${texte}</span>${pv !== null && net ? `<span class="prevu-pv">${pv} PV</span>` : ''}`;
    el.appendChild(marque);
    el.classList.add(e.mort ? 'prevu-elimine' : 'prevu-touche');
  }
}

function effacerPrevu(): void {
  app.querySelectorAll('.table .prevu').forEach((m) => m.remove());
  app.querySelectorAll('.prevu-elimine, .prevu-touche').forEach((el) => el.classList.remove('prevu-elimine', 'prevu-touche'));
}

function cacherPrevision(): void {
  prevision.classList.remove('visible');
  etiquette.classList.remove('sous-prevision');
  effacerPrevu();
}

/**
 * Avancer et attaquer d'un seul geste (demande de Julian du 12/12/2026) : pour chaque pion ou bâtiment adverse que ce
 * pion ne peut pas attaquer d'où il est, les cases où il peut aller et d'où il pourrait l'attaquer. Chaque déplacement
 * est joué sur une copie de l'état visible (pièges adverses et hasard restent inconnus : le serveur tranche).
 */
let approchesCache: { vue: Vue; pion: string; cibles: Map<string, Case[]> } | null = null;
function approches(v: Vue, pion: string): Map<string, Case[]> {
  if (approchesCache?.vue === v && approchesCache.pion === pion) return approchesCache.cibles;
  const cibles = new Map<string, Case[]>();
  approchesCache = { vue: v, pion, cibles };
  const e = etatVue(v);
  if (v.decision || v.controle || !v.pions.some((p) => p.uid === pion)) return cibles;
  const directes = ciblesPossibles(e, pion);
  const deja = new Set([...directes.pions, ...directes.batiments]);
  const joueur = joueurAttendu(e);
  for (const vers of deplacementsPossibles(e, pion)) {
    try {
      const apres = appliquer(e, { type: 'deplacer', joueur, pion, vers }).etat;
      if (apres.decision || apres.resultat || !apres.pions.some((p) => p.uid === pion)) continue;
      const c = ciblesPossibles(apres, pion);
      for (const uid of [...c.pions, ...c.batiments]) {
        if (deja.has(uid)) continue;
        if (!cibles.has(uid)) cibles.set(uid, []);
        cibles.get(uid)!.push(vers);
      }
    } catch { /* déplacement refusé sur la copie : pas une approche */ }
  }
  return cibles;
}

/** Parmi les cases d'où ce pion peut attaquer la cible visée, la plus proche du pointeur : on choisit son côté en approchant. */
function caseApproche(v: Vue, pion: string, cible: HTMLElement, point: Point): Case | null {
  const uid = cible.dataset.action === 'pion' || cible.dataset.action === 'emplacement' ? cible.dataset.uid : undefined;
  const cases = uid ? approches(v, pion).get(uid) : undefined;
  if (!cases?.length) return null;
  const l = v.pions.find((p) => p.uid === pion)?.largeur ?? 1;
  let meilleure: Case | null = null, distance = Infinity;
  for (const c of cases) {
    const z = zoneDe({ ...c, l });
    const d = z ? Math.hypot(z.x - point.x, z.y - point.y) : Infinity;
    if (d < distance) { distance = d; meilleure = c; }
  }
  return meilleure ?? cases[0]!;
}

interface IntentionVisee { action: Intention; titre: string; /** Action envoyée ensuite (avancer, puis attaquer). */ puis?: Intention }

/**
 * Ce que ferait un dépôt (ou un clic) sur cet élément, avec la sélection actuelle ; null si rien. `point` (pendant un
 * glissement) : un pion glissé sur une cible hors de portée avance d'abord sur la case d'où il peut l'attaquer.
 */
function intentionSur(v: Vue, cible: HTMLElement, point?: Point): IntentionVisee | null {
  const ind = indications(v);
  const d = cible.dataset;
  if (selection?.type === 'pion') {
    const pion = selection.uid;
    if (d.action === 'pion' && ind.ciblesPions.has(d.uid!)) return { action: { type: 'attaquer', pion, cible: { pion: d.uid! } }, titre: `Attaquer ${nomObjet(v, d.uid!)}` };
    if (d.action === 'emplacement' && d.uid && ind.ciblesBatiments.has(d.uid)) return { action: { type: 'attaquer', pion, cible: { batiment: d.uid } }, titre: `Attaquer ${nomObjet(v, d.uid)}` };
    const par = point ? caseApproche(v, pion, cible, point) : null;
    if (par && d.uid) {
      return {
        action: { type: 'deplacer', pion, vers: par }, puis: { type: 'attaquer', pion, cible: d.action === 'pion' ? { pion: d.uid } : { batiment: d.uid } },
        titre: `Aller en ${nomCase(par)} et attaquer ${nomObjet(v, d.uid)}`,
      };
    }
    const caseVisee = d.action === 'case' ? { x: Number(d.x), y: Number(d.y) } : d.action === 'pion' ? v.pions.find((q) => q.uid === d.uid) : undefined;
    if (caseVisee) {
      const ici = (l: Case[]) => l.some((c) => c.x === caseVisee.x && c.y === caseVisee.y);
      if (ici(ind.ciblesCases)) return { action: { type: 'attaquer', pion, cible: { case: { x: caseVisee.x, y: caseVisee.y } } }, titre: `Attaquer la case ${nomCase(caseVisee)}` };
      if (ici(ind.deplacements)) return { action: { type: 'deplacer', pion, vers: { x: caseVisee.x, y: caseVisee.y } }, titre: `Aller en ${nomCase(caseVisee)}` };
    }
  }
  if (selection?.type === 'carte') {
    const carte = selection.uid;
    const nomCarte = nomModele(v.main.find((c) => c.uid === carte)?.modele ?? '');
    const ancre = d.action === 'case' ? ancrePose(ind, Number(d.x), Number(d.y)) : null;
    if (ancre) return { action: { type: 'jouer_carte', carte, case: ancre, ...xSiBesoin(carte) }, titre: `Poser ${nomCarte} en ${nomCase(ancre)}` };
    if (d.action === 'emplacement' && Number(d.joueur) === session?.joueur && ind.emplacements.includes(Number(d.colonne))) {
      return { action: { type: 'jouer_carte', carte, colonne: Number(d.colonne), ...xSiBesoin(carte) }, titre: `Construire ${nomCarte}` };
    }
  }
  return null;
}

function prevoirAuSurvol(cible: HTMLElement | null): void {
  const v = message?.vue;
  app.querySelectorAll('.survol-depot').forEach((el) => el.classList.remove('survol-depot'));
  const i = v && cible ? intentionSur(v, cible) : null;
  if (!v || !cible || !i) { cacherPrevision(); return; }
  cible.classList.add('survol-depot');
  const res = i.action.type === 'jouer_carte' ? { lignes: [], effets: new Map<string, Prevu>() } : prevoirTout(v, i.action, i.puis);
  // La bulle se pose à côté de la cible, pas sous le pointeur : elle laisse voir les marques posées sur les jetons.
  const r = cible.getBoundingClientRect();
  montrerPrevision(i.titre, res, i.action.type === 'attaquer' || !!i.puis, r.left + r.width / 2, r.top + r.height / 2, r.width * .7 + 10);
}

// ---------------------------------------------------------------- flèches sur le plateau (historique, glisser-déposer)

const fleches = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
fleches.id = 'fleches';
fleches.setAttribute('aria-hidden', 'true');
document.body.appendChild(fleches);

interface Point { x: number; y: number }
/** Un lieu à l'écran : son centre et le rayon du jeton qui s'y tient. */
interface Zone extends Point { r: number }

function zoneDe(l: Lieu): Zone | null {
  if ('colonne' in l) {
    const r = app.querySelector(`.emplacement[data-joueur="${l.joueur}"][data-colonne="${l.colonne}"]`)?.getBoundingClientRect();
    return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.height / 2 } : null;
  }
  const a = app.querySelector(`.case[data-x="${l.x}"][data-y="${l.y}"]`)?.getBoundingClientRect();
  const b = (l.l ?? 1) > 1 ? app.querySelector(`.case[data-x="${l.x + (l.l ?? 1) - 1}"][data-y="${l.y}"]`)?.getBoundingClientRect() : a;
  if (!a || !b) return null;
  return { x: (Math.min(a.left, b.left) + Math.max(a.right, b.right)) / 2, y: a.top + a.height / 2, r: a.height * 0.47 };
}

/** Une flèche légèrement courbe du bord d'un jeton à l'autre (jusqu'au cœur de la case pour un déplacement). */
function flecheSvg(de: Zone, vers: Zone, genre: GenreTrait): string {
  const dx = vers.x - de.x, dy = vers.y - de.y, d = Math.hypot(dx, dy);
  if (d < 6) return '';
  const ux = dx / d, uy = dy / d;
  const e = Math.max(4.5, Math.min(10, de.r * 0.26));
  const retrait = genre === 'deplacement' ? vers.r * 0.2 : vers.r * 0.86;
  const a = { x: de.x + ux * Math.min(de.r * 0.5, d / 3), y: de.y + uy * Math.min(de.r * 0.5, d / 3) };
  const b = { x: vers.x - ux * Math.min(retrait, d / 3), y: vers.y - uy * Math.min(retrait, d / 3) };
  const bombe = Math.min(d * 0.1, de.r);
  const c = { x: (a.x + b.x) / 2 - uy * bombe, y: (a.y + b.y) / 2 + ux * bombe };
  const tl = Math.hypot(b.x - c.x, b.y - c.y) || 1;
  const tx = (b.x - c.x) / tl, ty = (b.y - c.y) / tl;
  const base = { x: b.x - tx * e * 2.5, y: b.y - ty * e * 2.5 };
  const n = (z: number) => z.toFixed(1);
  const chemin = `M${n(a.x)} ${n(a.y)} Q${n(c.x)} ${n(c.y)} ${n(base.x)} ${n(base.y)}`;
  const pointe = `${n(b.x)},${n(b.y)} ${n(base.x - ty * e * 1.55)},${n(base.y + tx * e * 1.55)} ${n(base.x + ty * e * 1.55)},${n(base.y - tx * e * 1.55)}`;
  return `<g class="fleche ${genre}"><path class="bord" d="${chemin}" stroke-width="${n(e + 3.5)}"/><path class="trait" d="${chemin}" stroke-width="${n(e)}" pathLength="1"/>`
    + `<polygon points="${pointe}"/><circle cx="${n(a.x)}" cy="${n(a.y)}" r="${n(e * 0.8)}"/></g>`;
}

function marqueSvg(z: Zone, genre: string): string {
  const n = (v: number) => v.toFixed(1);
  const k = z.r * 0.42;
  const croix = genre === 'mort' ? `<path d="M${n(z.x - k)} ${n(z.y - k)} L${n(z.x + k)} ${n(z.y + k)} M${n(z.x + k)} ${n(z.y - k)} L${n(z.x - k)} ${n(z.y + k)}"/>` : '';
  return `<g class="marque ${genre}"><circle cx="${n(z.x)}" cy="${n(z.y)}" r="${n(z.r * 1.04)}"/>${croix}</g>`;
}

/** Trace des flèches et des marques par-dessus l'écran ; `vif` : sans le tracé progressif (pendant un glissement). */
function tracer(traits: { de: Zone; vers: Zone; genre: GenreTrait }[], marques: { ou: Zone; genre: string }[] = [], vif = false): void {
  fleches.setAttribute('class', vif ? 'vif' : '');
  fleches.innerHTML = marques.map((m) => marqueSvg(m.ou, m.genre)).join('') + traits.map((t) => flecheSvg(t.de, t.vers, t.genre)).join('');
}

/** Un filet de visée est à l'écran (effacé quand la souris quitte la cible ou que la page est redessinée). */
let filetMontre = false;

function effacerFleches(): void {
  filetMontre = false;
  if (fleches.childElementCount) fleches.innerHTML = '';
}

// ---------------------------------------------------------------- filet de visée (demande de Julian du 15/12/2026)

/** Zone d'un élément du plateau à l'écran (pion, case, emplacement). */
function zoneElement(el: Element): Zone {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: Math.min(r.width, r.height) * 0.47 };
}

/** Un filet fin, à peine courbe, du bord d'un jeton à l'autre, avec une petite pointe. */
function filetSvg(de: Zone, vers: Zone, genre: GenreTrait): string {
  const dx = vers.x - de.x, dy = vers.y - de.y, d = Math.hypot(dx, dy);
  if (d < 6) return '';
  const ux = dx / d, uy = dy / d;
  const a = { x: de.x + ux * Math.min(de.r * 0.62, d / 3), y: de.y + uy * Math.min(de.r * 0.62, d / 3) };
  const retrait = genre === 'deplacement' ? vers.r * 0.25 : vers.r * 0.95;
  const b = { x: vers.x - ux * Math.min(retrait, d / 3), y: vers.y - uy * Math.min(retrait, d / 3) };
  const bombe = Math.min(d * 0.06, de.r * 0.6);
  const c = { x: (a.x + b.x) / 2 - uy * bombe, y: (a.y + b.y) / 2 + ux * bombe };
  const tl = Math.hypot(b.x - c.x, b.y - c.y) || 1;
  const tx = (b.x - c.x) / tl, ty = (b.y - c.y) / tl;
  const p = 7;
  const base = { x: b.x - tx * p * 1.6, y: b.y - ty * p * 1.6 };
  const n = (z: number) => z.toFixed(1);
  const chemin = `M${n(a.x)} ${n(a.y)} Q${n(c.x)} ${n(c.y)} ${n(base.x)} ${n(base.y)}`;
  const pointe = `${n(b.x)},${n(b.y)} ${n(base.x - ty * p * 0.75)},${n(base.y + tx * p * 0.75)} ${n(base.x + ty * p * 0.75)},${n(base.y - tx * p * 0.75)}`;
  return `<g class="fleche filet ${genre}"><path class="bord" d="${chemin}"/><path class="trait" d="${chemin}"/><polygon points="${pointe}"/><circle cx="${n(a.x)}" cy="${n(a.y)}" r="3"/></g>`;
}


/**
 * Ce que relie le filet quand on survole une cible : le pion ou le bâtiment dont l'effet demande le choix (or), ou le
 * pion sélectionné qui l'attaquerait (rouge) ou irait sur cette case (vert). Rien s'il n'y a pas d'origine sur le
 * plateau (un sort) ou si l'élément survolé n'est pas une cible.
 */
function traitsVisee(v: Vue, cible: HTMLElement): { de: Zone; vers: Zone; genre: GenreTrait }[] {
  const d = cible.dataset;
  const ind = indications(v);
  const dec = v.decision;
  const elDe = (uid: string) => app.querySelector(`.pion[data-uid="${CSS.escape(uid)}"], .emplacement[data-uid="${CSS.escape(uid)}"]`);
  if (dec) {
    if (!dec.source) return [];
    const p = d.action === 'pion' ? v.pions.find((x) => x.uid === d.uid) : undefined;
    const option = d.action === 'pion' ? ind.choix.has(`p:${d.uid}`) || (!!p && ind.choix.has(`c:${p.x},${p.y}`))
      : d.action === 'emplacement' ? !!d.uid && ind.choix.has(`b:${d.uid}`)
      : d.action === 'case' && ind.choix.has(`c:${d.x},${d.y}`);
    const source = elDe(dec.source);
    if (!option || !source || source === cible) return [];
    return [{ de: zoneElement(source), vers: zoneElement(cible), genre: 'effet' }];
  }
  if (selection?.type !== 'pion') return [];
  const i = intentionSur(v, cible);
  const source = elDe(selection.uid);
  if (!i || !source) return [];
  if (i.action.type === 'attaquer') return [{ de: zoneElement(source), vers: zoneElement(cible), genre: 'attaque' }];
  if (i.action.type === 'deplacer') {
    const l = v.pions.find((x) => x.uid === selection!.uid)?.largeur ?? 1;
    const vers = zoneDe({ ...i.action.vers, l });
    return vers ? [{ de: zoneElement(source), vers, genre: 'deplacement' }] : [];
  }
  return [];
}

function montrerVisee(cible: HTMLElement | null): void {
  const v = message?.vue;
  if (!v || glisse?.actif || ligneMontree >= 0) return;
  const traits = cible ? traitsVisee(v, cible) : [];
  if (!traits.length) { if (filetMontre) effacerFleches(); return; }
  fleches.setAttribute('class', 'vif filets');
  fleches.innerHTML = traits.filter((t) => t.genre !== 'deplacement').map((t) => marqueSvg(t.vers, t.genre)).join('') + traits.map((t) => filetSvg(t.de, t.vers, t.genre)).join('');
  filetMontre = true;
}

// ---------------------------------------------------------------- historique : cartes et flèches au survol d'une ligne

const histoire = document.createElement('div');
histoire.id = 'histoire';
document.body.appendChild(histoire);
let ligneMontree = -1;

/** Carte d'une ligne du journal : le pion tel qu'il est (ou tel qu'on l'a vu en dernier), sinon la carte du modèle. */
function carteDeRef(v: Vue, r: RefCarte): string {
  if (r.uid) {
    const p = pionVue(v, r.uid) ?? pionsVus.get(r.uid);
    if (p) return carteHtml(ficheDuPion(p), { largeur: '100%' });
  }
  const m = MODELES.get(r.modele);
  if (!m) return '';
  const b = r.uid ? v.batiments.find((z) => z.uid === r.uid) : undefined;
  const fiche = ficheModele(m, v.options.coutAmelioration);
  return carteHtml(b ? { ...fiche, pv: b.pv, pvMax: b.pvMax, niveau: b.niveau } : fiche, { largeur: '100%' });
}

function montrerLigne(el: HTMLElement, force = false): void {
  const v = message?.vue;
  const i = Number(el.dataset.ligne);
  const l = journal[i];
  if (!v || !l || glisse?.actif) return;
  if (ligneMontree === i && !force) return;
  ligneMontree = i;
  app.querySelectorAll('.journal p.survolee').forEach((p) => p.classList.remove('survolee'));
  el.classList.add('survolee');
  const traits: { de: Zone; vers: Zone; genre: GenreTrait }[] = [];
  const marques: { ou: Zone; genre: string }[] = [];
  for (const m of l.marques ?? []) { const ou = zoneDe(m.ou); if (ou) marques.push({ ou, genre: m.genre }); }
  // La cible de chaque flèche est cerclée, pour qu'on voie qui l'action touche.
  for (const t of l.traits ?? []) {
    const de = zoneDe(t.de), vers = zoneDe(t.vers);
    if (de && vers) { traits.push({ de, vers, genre: t.genre }); marques.push({ ou: vers, genre: t.genre }); }
  }
  tracer(traits, marques);
  const cartes = (l.cartes ?? []).map((c) => carteDeRef(v, c)).filter(Boolean);
  if (!cartes.length) { histoire.classList.remove('visible'); return; }
  const colonne = app.querySelector('.colonne.gauche')?.getBoundingClientRect();
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const marge = 0.6 * rem;
  const dispo = (colonne?.width ?? 20 * rem) - 2 * marge;
  // Une ou deux cartes tiennent dans la colonne de gauche, sans couvrir le plateau où sont les flèches.
  const largeur = Math.min(13.5 * rem, cartes.length <= 2 ? (dispo - (cartes.length - 1) * marge) / cartes.length : 11 * rem);
  histoire.innerHTML = cartes.map((c) => `<div class="carte-histoire" style="width:${largeur.toFixed(1)}px">${c}</div>`).join('');
  ajusterTextes(histoire);
  const r = el.getBoundingClientRect();
  const h = largeur * 448 / 320;
  // Sous la ligne quand il y a la place (dans le journal déplié, elle couvre alors des lignes plus anciennes), sinon au-dessus.
  const dessous = r.bottom + marge;
  histoire.style.left = `${(colonne?.left ?? 0) + marge}px`;
  histoire.style.top = `${dessous + h <= innerHeight - 4 ? dessous : Math.max(4, r.top - marge - h)}px`;
  histoire.classList.add('visible');
}

function cacherLigne(): void {
  if (ligneMontree < 0) return;
  ligneMontree = -1;
  histoire.classList.remove('visible');
  app.querySelectorAll('.journal p.survolee').forEach((p) => p.classList.remove('survolee'));
  if (!glisse?.actif) effacerFleches();
}

// ---------------------------------------------------------------- zoom du plateau (molette)

/**
 * Grand plateau (demande de Julian du 15/12/2026, qui remplace le zoom du 12/12/2026 : « le zoom ne doit pas manger
 * les bords », « on se perd ») : le plateau entier s'agrandit sur toute la hauteur de la fenêtre, sans rien couper ;
 * la main adverse se cache (son nombre de cartes reste à côté du nom) et la sienne se replie en un bandeau au bas de
 * l'écran (une carte survolée se lève comme d'habitude). Molette sur le plateau ou boutons du rail ; le choix est gardé
 * dans le navigateur. Sur un écran étroit (colonnes masquées), le plateau garde sa taille.
 */
const plateauAgrandi = () => reglages().plateauAgrandi;
const ecranEtroit = () => window.matchMedia('(max-aspect-ratio: 5 / 4)').matches;

function agrandirPlateau(oui: boolean): void {
  if (oui === plateauAgrandi() || ecranEtroit()) return;
  regler('plateauAgrandi', oui);
  effacerFleches();
  cacherPrevision();
  rendre();
  // Le plateau passe d'une taille à l'autre en douceur (sauf animations coupées).
  const table = app.querySelector<HTMLElement>('.cadre-table');
  if (table && reglages().vitesseAnimations > 0 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    table.animate([{ transform: `scale(${oui ? .86 : 1.14})`, opacity: .55 }, { transform: 'none', opacity: 1 }], { duration: 260 * reglages().vitesseAnimations, easing: 'cubic-bezier(.2, .7, .2, 1)' });
  }
}

/** Molette sur le plateau : vers l'avant, grand plateau ; vers soi, taille normale (un cran à la fois). */
let molettePlateau = 0;
app.addEventListener('wheel', (ev) => {
  if (!(ev.target as HTMLElement).closest('.cadre-table') || glisse?.actif || ev.ctrlKey || ecranEtroit() || document.documentElement.classList.contains('plateau-3d')) return;
  ev.preventDefault();
  if (Math.abs(ev.deltaY) < 4 || performance.now() < molettePlateau) return;
  molettePlateau = performance.now() + 450;
  agrandirPlateau(ev.deltaY < 0);
}, { passive: false });

// ---------------------------------------------------------------- glisser-déposer

/**
 * Glisser-déposer : un pion vers une case ou une cible, une carte de la main vers le plateau.
 * Le jeton pris reste estompé à sa place ; son double suit le pointeur en douceur, se penche dans le mouvement et
 * s'aimante sur la case visée ; une flèche relie l'origine à la cible. Lâché sur une case permise, il s'y pose et y
 * reste jusqu'au rendu suivant ; lâché ailleurs, il revient à sa place. Une carte de pion ou de bâtiment se glisse
 * sous la forme de son jeton, à la taille d'une case, pour ne rien cacher du plateau.
 */
interface Glisse {
  type: 'pion' | 'carte';
  uid: string;
  pointeur: number;
  x0: number; y0: number;
  actif: boolean;
  fantome?: HTMLElement;
  /** Taille du double, place du pointeur, place affichée (lissée), inclinaison et échelle en cours. */
  l: number; h: number; px: number; py: number; x: number; y: number; angle: number; echelle: number;
  /** Centre du jeton à sa place d'origine (retour, départ de la flèche). */
  origine: Zone | null;
  /** Élément visé ; `undefined` : à recalculer (après un rendu). */
  cible: HTMLElement | null | undefined;
  /** Case d'approche retenue quand on vise une cible hors de portée (« x,y »), pour ne recalculer que si elle change. */
  approche: string;
  aimant: Point | null;
  /** Un sort se tient en petit à côté du pointeur, qui montre où il sera lâché. */
  sort: boolean;
  image: number;
}
let glisse: Glisse | null = null;
let ignorerClic = false;
/** Jeton lâché sur sa case, gardé à l'écran jusqu'à ce que le plateau soit à jour. */
let depot: { type: 'pion' | 'carte'; uid: string; el: HTMLElement; rect: DOMRect; minuteur: number } | null = null;

function cibleSous(x: number, y: number): HTMLElement | null {
  const el = document.elementFromPoint(x, y) as HTMLElement | null;
  return el?.closest<HTMLElement>('[data-action="case"], [data-action="pion"], [data-action="emplacement"]') ?? null;
}

app.addEventListener('pointerdown', (ev) => {
  if (ev.button !== 0 || !message || glisse || depot) return;
  const v = message.vue;
  const el = ev.target as HTMLElement;
  const pion = el.closest<HTMLElement>('.pion[data-uid]');
  const carte = el.closest<HTMLElement>('.main-joueur .carte-jeu[data-uid]');
  const base = { pointeur: ev.pointerId, x0: ev.clientX, y0: ev.clientY, actif: false, l: 0, h: 0, px: ev.clientX, py: ev.clientY, x: ev.clientX, y: ev.clientY, angle: 0, echelle: 1, origine: null, cible: undefined, approche: '', aimant: null, sort: false, image: 0 };
  if (pion) {
    const p = v.pions.find((q) => q.uid === pion.dataset.uid);
    if (p && deplacable(v, p)) glisse = { ...base, type: 'pion', uid: p.uid };
  } else if (carte && carte.dataset.action === 'carte' && enPhase(v, 'jeu') && v.joueurActif === session?.joueur && !v.decision && !v.pioche && !bloqueParPioche(v)) {
    glisse = { ...base, type: 'carte', uid: carte.dataset.uid! };
  }
});

/** Le glissement commence : la chose prise devient la sélection, son double est créé et suit le pointeur. */
function commencerGlisse(g: Glisse): void {
  g.actif = true;
  selection = { type: g.type, uid: g.uid };
  effacerSurvol();
  cacherApercu();
  cacherLigne();
  cacherInfobulle();
  rendre();
  const v = message!.vue;
  const f = document.createElement('div');
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  if (g.type === 'pion') {
    const el = app.querySelector<HTMLElement>(`.pion[data-uid="${g.uid}"]`);
    const r = el?.getBoundingClientRect();
    const copie = el?.cloneNode(true) as HTMLElement | undefined;
    if (copie) {
      for (const attribut of ['style', 'data-uid', 'data-action', 'aria-label']) copie.removeAttribute(attribut);
      copie.className = `pion${copie.classList.contains('large') ? ' large' : ''}`;
      // Les effets 3D cachent le dessin de la page (la face est peinte dans la scène) : le double, hors de la scène, le montre.
      copie.querySelector<SVGElement>('svg.jeton')?.style.removeProperty('opacity');
      f.append(copie);
    }
    f.className = 'fantome de-pion';
    g.l = r?.width ?? 4 * rem; g.h = r?.height ?? 4 * rem;
    if (r) g.origine = { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.height / 2 };
  } else {
    const el = app.querySelector<HTMLElement>(`.main-joueur .carte-jeu[data-uid="${g.uid}"]`);
    const r = el?.getBoundingClientRect();
    const c = v.main.find((x) => x.uid === g.uid);
    const m = c && MODELES.get(c.modele);
    const moi = session?.joueur ?? 0;
    const familles = m ? famillesCadre({ famille: m.deck, coutFaveurs: m.coutFaveurs }) : [];
    const uneCase = app.querySelector('.case')?.getBoundingClientRect();
    const niche = app.querySelector('.emplacement')?.getBoundingClientRect();
    if (m?.categorie === 'Pion' && uneCase) {
      f.className = 'fantome de-pion';
      f.innerHTML = `<div class="pion${m.largeur > 1 ? ' large' : ''}">${jetonPion({ cote: coteDe(moi), familles, rarete: m.rarete, atk: m.atk, pv: m.pv, cases: m.largeur, illustration: vignetteDe(m.id) })}</div>`;
      g.l = uneCase.width * (m.largeur - 0.06); g.h = uneCase.height * 0.94;
    } else if (m?.categorie === 'Bâtiment' && niche && m.pv !== null) {
      f.className = 'fantome de-batiment';
      f.innerHTML = jetonBatiment({ cote: coteDe(moi), familles, rarete: m.rarete, niveau: 1, pv: m.pv, illustration: vignetteDe(m.id) });
      g.l = niche.width; g.h = niche.width * 0.68;
    } else {
      f.className = 'fantome de-sort';
      f.innerHTML = c ? carteDe(c, { largeur: '100%' }) : '';
      g.l = 5.8 * rem; g.h = g.l * 448 / 320;
      g.sort = true;
    }
    if (r) g.origine = { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 };
  }
  Object.assign(f.style, { width: `${g.l}px`, height: `${g.h}px` });
  // Hors du plateau, les tailles mesurées sur lui (rubans des Empereurs) n'ont plus leur repère : il est transmis au double.
  f.style.setProperty('--cq', `${((app.querySelector('.table')?.getBoundingClientRect().width ?? 500) / 100).toFixed(2)}px`);
  if (g.origine && g.type === 'pion') { g.x = g.origine.x; g.y = g.origine.y; }
  document.body.append(f);
  ajusterTextes(f);
  document.body.classList.add('glisse-en-cours');
  try { app.setPointerCapture(g.pointeur); } catch { /* pointeur déjà relâché */ }
  g.fantome = f;
  reprendreGlisse(g);
  g.image = requestAnimationFrame(animerGlisse);
}

/** Après un rendu pendant un glissement : la chose prise est de nouveau estompée, la cible est à recalculer. */
function reprendreGlisse(g: Glisse): void {
  const el = g.type === 'pion' ? app.querySelector(`.pion[data-uid="${g.uid}"]`) : app.querySelector(`.main-joueur .carte-jeu[data-uid="${g.uid}"]`);
  el?.classList.add('souleve');
  g.cible = undefined;
  g.approche = '';
  // Les pions et bâtiments adverses qu'il peut attaquer en avançant d'abord : on peut le lâcher directement dessus.
  if (g.type === 'pion' && message) {
    for (const uid of approches(message.vue, g.uid).keys()) app.querySelector(`.pion[data-uid="${uid}"], .emplacement[data-uid="${uid}"]`)?.classList.add('atteignable');
  }
}

const placeFantome = (g: Glisse, x: number, y: number, angle: number, echelle: number) =>
  `translate(${(x - g.l / 2).toFixed(1)}px, ${(y - g.h / 2).toFixed(1)}px) rotate(${angle.toFixed(2)}deg) scale(${echelle.toFixed(3)})`;

/** À chaque image : le double rejoint en douceur le pointeur ou la case qui l'aimante, et se penche dans le mouvement. */
function animerGlisse(): void {
  const g = glisse;
  if (!g?.actif || !g.fantome) return;
  if (g.cible === undefined) viserGlisse(g);
  const but = g.aimant ?? (g.sort ? { x: g.px + g.l * 0.64, y: g.py + g.h * 0.64 } : { x: g.px, y: g.py });
  const vif = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const k = vif ? 1 : g.aimant ? 0.3 : 0.45;
  const dx = but.x - g.x;
  g.x += dx * k;
  g.y += (but.y - g.y) * k;
  g.angle += ((vif ? 0 : Math.max(-13, Math.min(13, dx * 0.3))) - g.angle) * 0.22;
  g.echelle += ((g.aimant ? 1.03 : g.sort ? 1 : 1.16) - g.echelle) * 0.28;
  g.fantome.style.transform = placeFantome(g, g.x, g.y, g.angle, g.echelle);
  g.fantome.classList.toggle('aimante', !!g.aimant);
  g.image = requestAnimationFrame(animerGlisse);
}

/** Ce que vise le pointeur : la case ou la cible s'éclaire, le double s'y aimante, la flèche et la prévision suivent. */
function viserGlisse(g: Glisse): void {
  const v = message?.vue;
  const sous = cibleSous(g.px, g.py);
  const point = { x: g.px, y: g.py };
  // Cible hors de portée : la case d'approche suit le pointeur à l'intérieur de la cible.
  const par = v && sous && g.type === 'pion' ? caseApproche(v, g.uid, sous, point) : null;
  const approche = par ? `${par.x},${par.y}` : '';
  if (sous === g.cible && approche === g.approche) return;
  g.cible = sous;
  g.approche = approche;
  g.aimant = null;
  app.querySelectorAll('.survol-depot').forEach((el) => el.classList.remove('survol-depot'));
  montrerEmpreinte(sous);
  effacerFleches();
  const i = v && sous ? intentionSur(v, sous, point) : null;
  if (!v || !sous || !i) { cacherPrevision(); return; }
  sous.classList.add('survol-depot');
  const a = i.action;
  const r = sous.getBoundingClientRect();
  if (i.puis && a.type === 'deplacer' && g.origine) {
    // Avancer puis attaquer : le double se pose sur la case d'approche, une flèche verte y mène, une rouge en repart.
    const etape = zoneDe({ ...a.vers, l: v.pions.find((p) => p.uid === g.uid)?.largeur ?? 1 });
    const but: Zone = { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.height / 2 };
    if (etape) {
      g.aimant = { x: etape.x, y: etape.y };
      app.querySelector(`.case[data-x="${a.vers.x}"][data-y="${a.vers.y}"]`)?.classList.add('survol-depot');
      tracer([{ de: g.origine, vers: etape, genre: 'deplacement' }, { de: etape, vers: but, genre: 'attaque' }], [], true);
    }
    montrerPrevision(i.titre, prevoirTout(v, a, i.puis), true, but.x, but.y, but.r + 14);
    return;
  }
  let zone: Zone | null = null;
  if (a.type === 'deplacer') zone = zoneDe({ ...a.vers, l: v.pions.find((p) => p.uid === g.uid)?.largeur ?? 1 });
  else if (a.type === 'jouer_carte' && a.case) zone = zoneDe({ ...a.case, l: indications(v).largeurPose });
  else if (a.type === 'jouer_carte' && a.colonne !== undefined && session?.joueur !== null && session?.joueur !== undefined) zone = zoneDe({ joueur: session.joueur, colonne: a.colonne });
  const vers: Zone = zone ?? { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.height / 2 };
  if (a.type === 'attaquer' && g.origine) {
    // Une attaque ne déplace pas le pion : son double revient près de sa place, penché vers la cible qu'il laisse visible.
    const d = Math.hypot(vers.x - g.origine.x, vers.y - g.origine.y) || 1;
    const pas = Math.min(g.origine.r * 0.7, d * 0.3) / d;
    g.aimant = { x: g.origine.x + (vers.x - g.origine.x) * pas, y: g.origine.y + (vers.y - g.origine.y) * pas };
  } else if (zone) g.aimant = { x: zone.x, y: zone.y };
  if (g.type === 'pion' && g.origine) tracer([{ de: g.origine, vers, genre: a.type === 'attaquer' ? 'attaque' : 'deplacement' }], [], true);
  // La prévision se tient à côté de la cible, pas sous le pointeur ; un simple déplacement sans conséquence n'en a pas.
  const res = a.type === 'jouer_carte' ? { lignes: [], effets: new Map<string, Prevu>() } : prevoirTout(v, a);
  if (!res.lignes.length && a.type !== 'attaquer') { cacherPrevision(); return; }
  montrerPrevision(i.titre, res, a.type === 'attaquer', vers.x, vers.y, vers.r + 14);
}

document.addEventListener('pointermove', (ev) => {
  const g = glisse;
  if (!g || ev.pointerId !== g.pointeur) return;
  // Bouton relâché hors de la fenêtre (le pointerup n'est jamais venu) : le glissement s'arrête là, sans dépôt.
  if (ev.pointerType === 'mouse' && !ev.buttons) { lacherGlisse(null); return; }
  if (!g.actif) {
    if (Math.hypot(ev.clientX - g.x0, ev.clientY - g.y0) < 6) return;
    commencerGlisse(g);
  }
  g.px = ev.clientX; g.py = ev.clientY;
  viserGlisse(g);
});

/** Fin du glissement. `ou` : le point où le pointeur est relâché ; null : annulé (Échap, pointeur perdu). */
function lacherGlisse(ou: Point | null): void {
  const g = glisse;
  glisse = null;
  if (!g?.actif || !g.fantome) return;
  cancelAnimationFrame(g.image);
  try { app.releasePointerCapture(g.pointeur); } catch { /* déjà relâché */ }
  document.body.classList.remove('glisse-en-cours');
  cacherPrevision();
  effacerFleches();
  app.querySelectorAll('.survol-depot, .empreinte, .atteignable').forEach((el) => el.classList.remove('survol-depot', 'empreinte', 'atteignable'));
  ignorerClic = true;
  setTimeout(() => { ignorerClic = false; }, 60);
  const v = message?.vue;
  const cible = ou ? cibleSous(ou.x, ou.y) : null;
  const i = v && cible ? intentionSur(v, cible, g.type === 'pion' && ou ? ou : undefined) : null;
  if (i?.action.type === 'attaquer') {
    // Le pion n'a pas bougé : son double s'efface, l'attaque part du vrai jeton.
    const f = g.fantome;
    f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 90, fill: 'forwards' }).onfinish = () => f.remove();
    void envoyer(i.action);
    return;
  }
  if (i) { poserFantome(g, i.action, g.aimant ?? { x: g.x, y: g.y }, i.puis); return; }
  // Un sort lâché sur le plateau : il est joué (s'il demande une cible, le choix suit).
  if (g.sort && v && ou && (document.elementFromPoint(ou.x, ou.y) as HTMLElement | null)?.closest('.table')) {
    poserFantome(g, { type: 'jouer_carte', carte: g.uid, ...xSiBesoin(g.uid) }, { x: g.x, y: g.y });
    return;
  }
  revenirFantome(g);
}

/**
 * Dépôt accepté : le double se pose à plat sur sa case, puis l'action part ; il reste là jusqu'au rendu suivant.
 * `puis` : action envoyée ensuite si la première est acceptée (attaque après le déplacement).
 */
function poserFantome(g: Glisse, action: Intention, but: Point, puis?: Intention): void {
  const f = g.fantome!;
  f.classList.add('pose');
  const fin = placeFantome(g, but.x, but.y, 0, 1);
  const duree = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 110;
  f.animate([{ transform: f.style.transform }, { transform: fin }], { duration: duree, easing: 'cubic-bezier(.2, .8, .2, 1)' });
  f.style.transform = fin;
  depot = { type: g.type, uid: g.uid, el: f, rect: new DOMRect(but.x - g.l / 2, but.y - g.h / 2, g.l, g.h), minuteur: 0 };
  const d = depot;
  d.minuteur = window.setTimeout(async () => {
    const accepte = await envoyer(action);
    if (accepte && puis) void enchainer(puis);
    if (depot !== d) return;
    // Refusé : le double disparaît et le plateau est redessiné. Accepté : il attend le message du serveur, pas plus de 3 s.
    if (!accepte) { if (d.type === 'carte' && selection?.type === 'carte' && selection.uid === d.uid) selection = null; retirerDepot(); rendre(); return; }
    d.minuteur = window.setTimeout(() => { if (depot === d) { retirerDepot(); rendre(); } }, 3000);
  }, duree);
}

/**
 * Seconde action d'un geste « avancer et attaquer » : elle part un instant après le déplacement, s'il s'est passé comme
 * prévu (pas de choix à faire, le pion est toujours là et sa cible aussi, toujours à sa portée).
 */
async function enchainer(action: Intention): Promise<void> {
  await new Promise((r) => setTimeout(r, session?.local ? 220 : 120));
  // En ligne, l'état d'après le déplacement arrive par le flux : on l'attend un peu avant de vérifier.
  for (let i = 0; i < 20 && depot; i++) await new Promise((r) => setTimeout(r, 50));
  const v = message?.vue;
  if (!v || v.resultat || v.decision || action.type !== 'attaquer') return;
  const possibles = ciblesPossibles(etatVue(v), action.pion);
  const ok = 'pion' in action.cible ? possibles.pions.includes(action.cible.pion) : 'batiment' in action.cible ? possibles.batiments.includes(action.cible.batiment) : false;
  if (ok) void envoyer(action);
  else notifier("L'attaque n'est plus possible après ce déplacement.");
}

/** Avant le rendu qui suit un dépôt : le jeton posé part de l'endroit où il a été lâché, sans voler ni réapparaître. */
function reprendreDepot(avant: Instantane, evenements: Evenement[]): void {
  const d = depot;
  if (!d) return;
  if (d.type === 'pion') { avant.objets.set(d.uid, d.rect); return; }
  const ev = evenements.find((e) => e.type === 'carte_jouee' && e.carte.uid === d.uid);
  if (ev?.type !== 'carte_jouee') return;
  const pose = ev.pion ?? ev.batiment;
  const enMain = avant.main.get(d.uid);
  if (pose) { avant.objets.set(pose, d.rect); outilsAnimation.posees.add(d.uid); }
  else if (enMain) enMain.rect = d.rect;
}

function retirerDepot(): void {
  if (!depot) return;
  clearTimeout(depot.minuteur);
  depot.el.remove();
  depot = null;
}

/** Dépôt refusé ou annulé : le double revient à sa place, puis le plateau est redessiné. */
function revenirFantome(g: Glisse): void {
  const f = g.fantome!;
  const fin = () => {
    f.remove();
    if (g.type === 'carte' && selection?.type === 'carte' && selection.uid === g.uid) selection = null;
    if (!glisse) rendre();
  };
  const o = g.origine;
  if (!o || matchMedia('(prefers-reduced-motion: reduce)').matches) { fin(); return; }
  const d = Math.hypot(o.x - g.x, o.y - g.y);
  const retour = f.animate([{ transform: f.style.transform, opacity: 1 }, { transform: placeFantome(g, o.x, o.y, 0, 1), opacity: g.type === 'carte' ? 0.4 : 1 }],
    { duration: Math.min(320, 140 + d * 0.35), easing: 'cubic-bezier(.3, .9, .3, 1)', fill: 'forwards' });
  retour.onfinish = fin;
  retour.oncancel = fin;
}

document.addEventListener('pointerup', (ev) => {
  if (!glisse || ev.pointerId !== glisse.pointeur) return;
  if (!glisse.actif) { glisse = null; return; }
  lacherGlisse({ x: ev.clientX, y: ev.clientY });
});

document.addEventListener('pointercancel', (ev) => {
  if (!glisse || ev.pointerId !== glisse.pointeur) return;
  if (!glisse.actif) { glisse = null; return; }
  lacherGlisse(null);
});

// ---------------------------------------------------------------- bulle du maintien sur un bâtiment ou un pion

/**
 * Maintien du clic sur un de vos bâtiments (demande de Julian du 18/12/2026 : « avec un maintien de clic apparaît une
 * extension du pion, une sorte de petite infobulle qui part du pion avec les différentes possibilités ; en relâchant
 * sur améliorer, le bâtiment s'améliore ») : une bulle part du bâtiment, avec un article par actif et « Améliorer ».
 * On glisse jusqu'à un article et on relâche : il s'exécute. Relâché sur le bâtiment, la bulle reste ouverte et se
 * choisit d'un clic ; ailleurs, elle se ferme sans rien faire. Le clic droit montre toujours la carte en grand.
 */
const bulle = document.createElement('div');
bulle.id = 'bulle-actions';
bulle.hidden = true;
bulle.setAttribute('role', 'menu');
document.body.appendChild(bulle);
const MAINTIEN_MS = 320;
let maintien: { pointeur: number; x0: number; y0: number; uid: string; el: HTMLElement; minuteur: number } | null = null;
/** Bâtiment dont la bulle est ouverte ; `presse` : le bouton est encore enfoncé depuis le maintien. */
let bulleDe: { uid: string; type: 'pion' | 'batiment'; presse: boolean; survol?: boolean } | null = null;

function articlesBulle(v: Vue, uid: string): string | null {
  const b = v.batiments.find((z) => z.uid === uid) as Batiment | undefined;
  const p = b ? undefined : v.pions.find((z) => z.uid === uid);
  if (!b && (!p || p.cache)) return null;
  const etats = etatsActifs(v, uid);
  const { am, cout } = b ? ameliorationDe(v, b) : { am: null, cout: 0 };
  if (!etats.length && !am) return null;
  const lignes = (MODELES.get((b ?? p)!.modele)?.effet ?? '').split('\n').filter((l) => /^Actif\s*:/.test(l)).map((l) => l.replace(/^Actif\s*:\s*/, ''));
  const articles = etats.map((a, i) => {
    const libre = a.etat === 'disponible';
    const quoi = lignes[i] ? `<span class="quoi">${texteEnrichi(lignes[i].charAt(0).toUpperCase() + lignes[i].slice(1))}</span>` : '';
    return `<button type="button" class="option-bulle" role="menuitem" data-bulle="activer" data-index="${i}"${libre ? '' : ' disabled'}>${pastille('actif', libre ? 'disponible' : 'utilise')}<span class="libelle"><strong>${libre ? 'Activer' : a.etat === 'utilise' ? 'Actif utilisé' : 'Actif indisponible'}</strong><small>${texteEnrichi(a.mention ?? 'Sans coût')}</small>${quoi}</span></button>`;
  });
  if (am && b) {
    const libre = am.etat === 'disponible';
    articles.push(`<button type="button" class="option-bulle amelioration" role="menuitem" data-bulle="ameliorer"${libre ? '' : ' disabled'}>${ICONE_AMELIORER}<span class="libelle"><strong>Améliorer au niveau ${['I', 'II', 'III'][b.niveau]}</strong><small>${libre ? `Coût : ${cout} PO` : `Il faut ${cout} PO.`}</small></span></button>`);
  }
  return articles.join('');
}

/** La carte d'un pion ou d'un bâtiment du plateau, telle qu'on la lit (PV et niveau du moment). */
function carteDeLObjet(v: Vue, el: HTMLElement): string {
  const uid = el.dataset.uid;
  const p = v.pions.find((q) => q.uid === uid);
  if (p) return carteHtml(ficheDuPion(p), { largeur: 'var(--l-carte-bulle)', classes: ['lue'] });
  const b = v.batiments.find((z) => z.uid === uid);
  const m = b ? MODELES.get(b.modele) : undefined;
  if (!b || !m) return '';
  const fiche = ficheModele(m, v.options.coutAmelioration);
  return carteHtml({ ...fiche, pv: b.pv, pvMax: b.pvMax, niveau: b.niveau }, { largeur: 'var(--l-carte-bulle)', classes: ['lue'] });
}

function ouvrirBulle(uid: string, el: HTMLElement, presse: boolean, survol = false): void {
  const type = el.classList.contains('pion') ? 'pion' : 'batiment';
  const v = message?.vue;
  if (!v) return;
  const o = v.batiments.find((z) => z.uid === uid) ?? v.pions.find((z) => z.uid === uid);
  const articles = o && o.proprietaire === session?.joueur ? articlesBulle(v, uid) : null;
  // Au survol prolongé, la carte du pion ou du bâtiment vient en tête de la bulle (demande de Julian du 19/12/2026).
  const carte = survol ? carteDeLObjet(v, el) : '';
  if (!articles && !carte) return;
  cacherEtiquette();
  cacherInfobulle();
  bulle.innerHTML = `${carte ? `<div class="carte-bulle">${carte}</div>` : ''}${articles ?? ''}`;
  bulle.classList.toggle('avec-carte', !!carte);
  bulle.hidden = false;
  if (carte) ajusterTextes(bulle);
  bulleDe = { uid, type, presse, survol };
  // Au-dessus du pion ou du bâtiment (vers le plateau), sa pointe sur lui ; en dessous s'il n'y a pas la place.
  const r = el.getBoundingClientRect();
  const l = bulle.offsetWidth, h = bulle.offsetHeight;
  const cx = r.left + r.width / 2;
  const dessous = r.top - h - 16 < 6 && r.bottom + h + 16 < innerHeight;
  const gauche = Math.max(6, Math.min(innerWidth - l - 6, cx - l / 2));
  bulle.classList.toggle('dessous', dessous);
  bulle.style.left = `${gauche}px`;
  bulle.style.top = `${Math.max(6, dessous ? r.bottom + 14 : r.top - h - 14)}px`;
  bulle.style.setProperty('--pointe', `${Math.max(14, Math.min(l - 14, cx - gauche))}px`);
  el.classList.add('bulle-ouverte');
}

function fermerBulle(): void {
  if (bulle.hidden) return;
  bulle.hidden = true;
  bulle.innerHTML = '';
  bulleDe = null;
  app.querySelectorAll('.bulle-ouverte').forEach((e) => e.classList.remove('bulle-ouverte'));
}

function annulerMaintien(): void {
  if (!maintien) return;
  clearTimeout(maintien.minuteur);
  maintien.el.classList.remove('maintien');
  maintien = null;
}

/** Exécute l'article choisi de la bulle (actif du pion ou du bâtiment, amélioration du bâtiment). */
function choisirDansBulle(article: HTMLButtonElement): void {
  const uid = bulleDe?.uid, type = bulleDe?.type ?? 'batiment';
  fermerBulle();
  if (!uid || article.disabled || !message) return;
  if (article.dataset.bulle === 'activer') { selection = { type, uid }; demanderActif(uid, Number(article.dataset.index ?? 0)); return; }
  if (article.dataset.bulle === 'ameliorer') void envoyer({ type: 'ameliorer', batiment: uid });
}

const articleSous = (x: number, y: number) => (document.elementFromPoint(x, y) as HTMLElement | null)?.closest<HTMLButtonElement>('#bulle-actions .option-bulle') ?? null;

// Le glissement d'un pion (écouteur posé plus haut) a déjà noté son départ : tant qu'il n'a pas commencé (6 pixels),
// le maintien peut encore ouvrir la bulle ; dès que le pointeur bouge, c'est le glisser-déposer habituel.
app.addEventListener('pointerdown', (ev) => {
  if (ev.button !== 0 || !message || !session || glisse?.actif || visee || selection?.type === 'carte') return;
  const el = (ev.target as HTMLElement).closest<HTMLElement>('.table .emplacement.occupe[data-uid], .table .pion[data-uid]');
  if (!el) return;
  const uid = el.dataset.uid!;
  const o = message.vue.batiments.find((z) => z.uid === uid) ?? message.vue.pions.find((z) => z.uid === uid);
  if (!o || o.proprietaire !== session.joueur || !articlesBulle(message.vue, uid)) return;
  annulerMaintien();
  el.classList.add('maintien');
  maintien = { pointeur: ev.pointerId, x0: ev.clientX, y0: ev.clientY, uid, el, minuteur: window.setTimeout(() => {
    const m = maintien;
    if (!m) return;
    m.el.classList.remove('maintien');
    maintien = null;
    if (glisse?.actif) return;
    // Le pion pris n'est plus glissé : la bulle garde la main jusqu'au relâchement.
    if (glisse?.pointeur === m.pointeur) glisse = null;
    ouvrirBulle(m.uid, m.el, true);
  }, MAINTIEN_MS) };
});

document.addEventListener('pointermove', (ev) => {
  if (maintien && ev.pointerId === maintien.pointeur && Math.hypot(ev.clientX - maintien.x0, ev.clientY - maintien.y0) >= 6) annulerMaintien();
  if (!bulleDe?.presse) return;
  const sous = articleSous(ev.clientX, ev.clientY);
  bulle.querySelectorAll('.option-bulle').forEach((a) => a.classList.toggle('visee', a === sous && !(a as HTMLButtonElement).disabled));
});

document.addEventListener('pointerup', (ev) => {
  if (maintien && ev.pointerId === maintien.pointeur) { annulerMaintien(); return; }
  if (!bulleDe?.presse) return;
  bulleDe.presse = false;
  // Le clic qui suit le relâchement ne choisit pas le bâtiment (ni ne compte pour un double-clic).
  ignorerClic = true;
  setTimeout(() => { ignorerClic = false; }, 60);
  const article = articleSous(ev.clientX, ev.clientY);
  if (article) { if (!article.disabled) choisirDansBulle(article); return; }
  const surObjet = (document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null)?.closest(`.table [data-uid="${bulleDe.uid}"]`);
  if (!surObjet) fermerBulle();
});

bulle.addEventListener('click', (ev) => {
  const article = (ev.target as HTMLElement).closest<HTMLButtonElement>('.option-bulle');
  if (article && !bulleDe?.presse) choisirDansBulle(article);
});
bulle.addEventListener('contextmenu', (ev) => { ev.preventDefault(); fermerBulle(); });
// Un appui ailleurs, la molette ou Échap la referment.
document.addEventListener('pointerdown', (ev) => { if (!bulle.hidden && !bulle.contains(ev.target as Node)) fermerBulle(); }, true);
// Sur la fenêtre, en capture : le zoom du plateau 3D arrête la molette avant qu'elle n'atteigne le document, et la
// bulle restait à côté de son pion grossi.
window.addEventListener('wheel', () => { annulerMaintien(); fermerBulle(); }, { passive: true, capture: true });

/**
 * Survol prolongé (demande de Julian du 19/12/2026 : « lorsqu'on reste la souris dessus un pion ou bâtiment, ça nous
 * affiche la carte au-dessus du pion ainsi que l'infobulle comme quand on reste appuyé ») : au bout de 0,6 seconde
 * sans bouger sur un pion ou un bâtiment, la bulle s'ouvre avec sa carte, et pour les vôtres ses actifs et son
 * amélioration, qui se choisissent d'un clic. Elle se ferme quand la souris quitte le pion et la bulle.
 */
const SURVOL_LONG_MS = 600;
let survolLong: { el: HTMLElement; minuteur: number } | null = null;
let fermetureSurvol = 0;
function annulerSurvolLong(): void { if (survolLong) clearTimeout(survolLong.minuteur); survolLong = null; }
app.addEventListener('pointermove', (ev) => {
  if (ev.pointerType !== 'mouse' || ev.buttons || glisse?.actif || visee || maintien) return annulerSurvolLong();
  const el = (ev.target as HTMLElement).closest<HTMLElement>('.table .pion[data-uid]:not(.provisoire), .table .emplacement.occupe[data-uid]');
  if (el && bulleDe?.survol && bulleDe.uid === el.dataset.uid) { clearTimeout(fermetureSurvol); return; }
  if (!el) { annulerSurvolLong(); return; }
  // Le minuteur repart à chaque mouvement : il faut rester immobile sur le pion.
  annulerSurvolLong();
  survolLong = { el, minuteur: window.setTimeout(() => {
    const s = survolLong;
    survolLong = null;
    if (!s || !s.el.isConnected || !bulle.hidden && !bulleDe?.survol) return;
    // Un choix ouvert entre-temps (visée d'un actif, décision du moteur) passe avant : pas de carte par-dessus.
    if (visee || app.querySelector('.surcouche')) return;
    // Un pion choisi attend sa case ou sa cible, souvent au-dessus de lui, là où la carte s'ouvrirait (22/12/2026).
    if (s.el.classList.contains('selection') || pilote?.sansSurvolLong?.()) return;
    ouvrirBulle(s.el.dataset.uid!, s.el, false, true);
  }, SURVOL_LONG_MS) };
});
// Un clic choisit le pion : la carte du survol ne s'ouvre pas par-dessus ce qu'on va viser.
app.addEventListener('pointerdown', annulerSurvolLong, true);
// En quittant le pion et la bulle, elle se referme (un court délai laisse passer de l'un à l'autre).
document.addEventListener('pointermove', (ev) => {
  if (!bulleDe?.survol) return;
  const t = ev.target as HTMLElement;
  if (bulle.contains(t) || t.closest?.(`.table [data-uid="${bulleDe.uid}"]`)) { clearTimeout(fermetureSurvol); return; }
  clearTimeout(fermetureSurvol);
  fermetureSurvol = window.setTimeout(() => { if (bulleDe?.survol) fermerBulle(); }, 220);
});

/** Les pions d'une ligne du récapitulatif s'éclairent sur le plateau (uids séparés par des espaces ; vide : aucun). */
function mettreEnAvant(uids: string): void {
  const voulus = new Set(uids.split(' ').filter(Boolean));
  for (const el of app.querySelectorAll<HTMLElement>('.pion[data-uid]')) el.classList.toggle('mis-en-avant', voulus.has(el.dataset.uid!));
}

/**
 * Le nom du pion ou du bâtiment survolé (demande de Julian du 18/12/2026 : « il est trop petit et donc illisible ») :
 * une étiquette posée au-dessus de lui à l'écran, à taille fixe, hors de la table (en 3D, la table est réduite et vue
 * en perspective : un nom dessiné dedans rapetissait au fond du plateau).
 */
const etiquette = document.createElement('div');
etiquette.id = 'etiquette-survol';
etiquette.hidden = true;
etiquette.setAttribute('aria-hidden', 'true');
document.body.appendChild(etiquette);
function montrerEtiquette(el: HTMLElement): void {
  const nom = el.querySelector(':scope > .nom-jeton')?.textContent;
  if (!nom || el.classList.contains('provisoire')) return cacherEtiquette();
  etiquette.textContent = nom;
  etiquette.hidden = false;
  const r = el.getBoundingClientRect();
  const dessous = r.top < 70;
  etiquette.classList.toggle('dessous', dessous);
  etiquette.style.left = `${Math.round(r.left + r.width / 2)}px`;
  etiquette.style.top = `${Math.round(dessous ? r.bottom + 10 : r.top - 10)}px`;
}
function cacherEtiquette(): void { etiquette.hidden = true; }
document.addEventListener('pointerdown', cacherEtiquette, true);
window.addEventListener('wheel', cacherEtiquette, { passive: true, capture: true });

app.addEventListener('mouseover', (ev) => {
  if (glisse?.actif) return;
  const t = ev.target as HTMLElement;
  const pion = t.closest<HTMLElement>('.pion[data-uid]');
  if (pion) montrerSurvol(pion.dataset.uid!);
  const jeton = t.closest<HTMLElement>('.table .pion[data-uid], .table .emplacement.occupe');
  if (jeton) montrerEtiquette(jeton);
  const batiment = pion ? null : t.closest<HTMLElement>('.emplacement[data-uid]');
  if (batiment) montrerSurvolBatiment(batiment.dataset.uid!);
  const recap = t.closest<HTMLElement>('.recap-ligne');
  if (recap) { mettreEnAvant(recap.dataset.uids ?? ''); montrerZones(recap.dataset.uids ?? ''); }
  const objet = pion ?? t.closest<HTMLElement>('[data-apercu]');
  if (objet) montrerApercu(objet);
  const cible = t.closest<HTMLElement>('[data-action="case"], [data-action="pion"], [data-action="emplacement"]');
  prevoirAuSurvol(cible);
  montrerVisee(cible);
  montrerEmpreinte(t.closest<HTMLElement>('.case'));
  const ligne = t.closest<HTMLElement>('.journal p[data-ligne]');
  if (ligne) montrerLigne(ligne);
});

// Carte levée de la main (leverMain) : la souris seulement (au doigt, un appui ouvre la loupe).
document.addEventListener('pointermove', (ev) => {
  if (ev.pointerType === 'touch' || glisse?.actif) return;
  if (!mainLevee && !(ev.target as HTMLElement | null)?.closest?.('.main-joueur')) return;
  leverMain(ev.clientX, ev.clientY);
}, { passive: true });
document.documentElement.addEventListener('mouseleave', () => { if (mainLevee) leverMain(-1, -1); });

app.addEventListener('mouseout', (ev) => {
  const t = ev.target as HTMLElement;
  const vers = ev.relatedTarget as Node | null;
  const pion = t.closest<HTMLElement>('.pion[data-uid]');
  if (pion && !pion.contains(vers)) effacerSurvol();
  const jeton = t.closest<HTMLElement>('.table .pion[data-uid], .table .emplacement.occupe');
  if (jeton && !jeton.contains(vers)) cacherEtiquette();
  const batiment = pion ? null : t.closest<HTMLElement>('.emplacement[data-uid]');
  if (batiment && !batiment.contains(vers) && survole === batiment.dataset.uid) effacerSurvol();
  const recap = t.closest<HTMLElement>('.recap-ligne');
  if (recap && !recap.contains(vers)) { mettreEnAvant(''); if (survole?.startsWith('en-jeu:')) effacerSurvol(); }
  const objet = pion ?? t.closest<HTMLElement>('[data-apercu]');
  if (objet && !objet.contains(vers)) cacherApercu();
  const cible = t.closest<HTMLElement>('[data-action="case"], [data-action="pion"], [data-action="emplacement"]');
  if (cible && !cible.contains(vers) && !glisse?.actif) { cacherPrevision(); cible.classList.remove('survol-depot'); if (filetMontre) effacerFleches(); }
  const ligne = t.closest<HTMLElement>('.journal p[data-ligne]');
  if (ligne && !ligne.contains(vers)) cacherLigne();
});

/**
 * Le rendu partiel (morph.ts) remet à chaque rendu les classes écrites par le rendu : sans précaution, une animation
 * d'entrée (écran qui apparaît, main distribuée, carte posée à gauche, surcouche) rejouerait à chaque clic, et l'écran
 * clignoterait (de même quand la page est remplacée). Chaque élément animé a donc une clé ; s'il était déjà là au rendu
 * précédent, son animation d'entrée est coupée (classe deja-la, remise avant toute mesure de la page).
 */
const ENTREES: [string, (el: HTMLElement) => string][] = [
  ['.partie', () => session?.code ?? ''],
  ['.fente > .carte-jeu', () => (selection ? `${selection.type}:${selection.uid}` : `choix:${message?.vue.decision?.modele ?? ''}`)],
  ['.consigne-placement', () => 'placement'],
  ['.place-main', (el) => el.querySelector<HTMLElement>('[data-uid]')?.dataset.uid ?? ''],
  ['.surcouche, .draft', () => cleSurcouche],
  ['.cartes-draft .porte-carte', (el) => `${cleSurcouche}:${el.querySelector<HTMLElement>('[data-uid]')?.dataset.uid ?? el.style.getPropertyValue('--i')}`],
  ['.grand-deck', (el) => `${cleSurcouche}:${el.dataset.deck}`],
  ['.paquet, .paquet > *', () => cleSurcouche],
  ['.bandeau-choix', (el) => el.querySelector('h2')?.textContent ?? ''],
  ['.panneau-partie, .panneau', () => panneau?.genre ?? ''],
  ['.tiroir', () => 'bac'],
  ['.journal p.recente', () => String(journal.length)],
  ['.quete-rail', (el) => `${el.dataset.quete}:${el.dataset.avance}:${el.classList.contains('finie')}`],
  ['.fiche-quete', (el) => el.querySelector('h3')?.textContent ?? ''],
  ['.main-joueur .eventail', (el) => (el.parentElement?.classList.contains('pose') ? 'pose' : 'repos')],
];
let dejaLa = new Set<string>();

function calmerEntrees(): void {
  const vus = new Set<string>(), marques = new Map<HTMLElement, boolean>();
  ENTREES.forEach(([selecteur, cle], i) => {
    for (const el of app.querySelectorAll<HTMLElement>(selecteur)) {
      const k = `${i}|${el.classList[0]}|${cle(el)}`;
      marques.set(el, dejaLa.has(k) || !!marques.get(el));
      vus.add(k);
    }
  });
  // Le rendu partiel garde cette marque (morph.ts) : un élément qui a changé de clé la perd ici, et rien n'est écrit
  // pour les autres (la retirer et la remettre à chaque clic faisait recalculer le style de toute la page).
  for (const [el, la] of marques) if (la !== el.classList.contains('deja-la')) el.classList.toggle('deja-la', la);
  dejaLa = vus;
}

/** Après chaque rendu : animations d'entrée calmées, textes des cartes ajustés, survol en cours retracé, chrono remis à l'heure. */
function apresRendu(): void {
  const paquet = app.querySelector<HTMLElement>('.paquet:not(.deja-la)');
  if (paquet && paquet.dataset.cle !== paquetSonne) {
    paquetSonne = paquet.dataset.cle ?? '';
    jouerSonPaquet(paquet.classList.contains('tirage-epique') ? 2 : paquet.classList.contains('tirage-rare') ? 1 : 0);
  }
  ajusterTextes(app);
  const s = survole;
  survole = null;
  const sous = app.querySelector<HTMLElement>('.pion:hover, [data-apercu]:hover');
  if (s && app.querySelector(`.pion[data-uid="${s}"]:hover`)) montrerSurvol(s);
  else if (s && app.querySelector(`.emplacement[data-uid="${s}"]:hover`)) montrerSurvolBatiment(s);
  if (sous) montrerApercu(sous);
  if (glisse?.actif) reprendreGlisse(glisse);
  else cacherPrevision();
  const ligne = glisse?.actif ? null : app.querySelector<HTMLElement>('.journal p[data-ligne]:hover');
  if (ligne) montrerLigne(ligne, true);
  else cacherLigne();
  battreChrono();
}

/** Chrono du tour : temps restant, anneau qui se vide ; à zéro, il le signale sans finir le tour. */
function battreChrono(): void {
  const el = app.querySelector<HTMLElement>('.chrono');
  if (!el) return;
  const limite = Number(el.dataset.limite), debut = Number(el.dataset.debut);
  const reste = Math.max(0, limite - (Date.now() - debut) / 1000);
  el.style.setProperty('--part', String(reste / limite));
  el.classList.toggle('presse', reste > 0 && reste <= 15);
  el.classList.toggle('ecoule', reste === 0);
  const s = Math.ceil(reste);
  el.querySelector('.temps')!.textContent = reste === 0 && el.dataset.impose ? 'Temps écoulé' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
setInterval(battreChrono, 500);

// ---------------------------------------------------------------- sauvegardes (partie sur cet écran)

// Les points de sauvegarde de « Jouer seul » sont gardés sur le compte (30 au plus ; /api/seul/points).
const pointsSauvegarde = (): PointSeul[] => seulDuCompte().points;


function partieLocale(): SauvegardeLocale | null {
  return etatLocal ? { graine: etatLocal.graine, options: etatLocal.options, actions: etatLocal.historique } : null;
}

async function sauverPoint(): Promise<void> {
  const partie = partieLocale();
  if (!partie) return;
  const nom = prompt('Nom du point de sauvegarde :', `Tour ${tourAffiche(etatLocal!.tour)} · ${partie.actions.length} actions`);
  if (!nom) return;
  try {
    const point = await requete<PointSeul>('/api/seul/points', { nom, donnees: partie });
    retenirSeul({ ...seulDuCompte(), points: [point, ...seulDuCompte().points].slice(0, 30) });
    notifier('Point de sauvegarde enregistré sur votre compte (menu « Jouer seul »).');
  } catch (err) { notifier(`Point de sauvegarde refusé : ${(err as Error).message}`); }
}

function exporter(): void {
  const partie = partieLocale();
  if (!partie) return;
  const lien = document.createElement('a');
  lien.href = URL.createObjectURL(new Blob([JSON.stringify(partie, null, 1)], { type: 'application/json' }));
  lien.download = `partie-${new Date().toISOString().slice(0, 16).replace(/[T:]/g, '-')}.json`;
  lien.click();
  URL.revokeObjectURL(lien.href);
}

async function importer(fichier: File): Promise<void> {
  try {
    const d = JSON.parse(await fichier.text());
    if (typeof d?.graine !== 'number' || !Array.isArray(d.actions)) throw new Error('ce fichier n\'est pas une sauvegarde de partie');
    if (etatLocal?.historique.length && !confirm('Remplacer la partie en cours sur cet écran ?')) return;
    demarrerLocal({ graine: d.graine, options: d.options ?? {}, actions: d.actions });
  } catch (err) {
    notifier(`Chargement impossible : ${(err as Error).message}`);
  }
}

app.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const form = ev.target as HTMLFormElement;
  if (form.classList.contains('chat-form')) return void envoyerDiscussion();
  if (soumissionEcran(form)) return;
  const code = String(new FormData(form).get('code') ?? '').trim().toUpperCase();
  if (code) await ouvrir(code, ecranCourant() === 'rejoindre' ? reglagesAmi().deck : undefined);
});

/** Connexion perdue : si la partie n'existe plus sur le serveur (redémarrage), revenir au menu au lieu de réessayer sans fin. */
let verification = false;
async function verifierPartie(s: Session): Promise<void> {
  if (verification || session !== s) return;
  verification = true;
  try {
    const r = await fetch(`/api/parties/${s.code}${s.jeton ? `?jeton=${s.jeton}` : ''}`).catch(() => null);
    if (session === s && r && (r.status === 404 || r.status === 403)) {
      retourMenu(`La partie ${s.code} n'existe plus (le serveur a redémarré). Créez-en une nouvelle.`);
    }
  } finally {
    verification = false;
  }
}

/** Revient au menu d'accueil (partie introuvable, quitter une partie en ligne). */
function retourMenu(texte?: string): void {
  quitterPartie();
  if (texte) notifier(texte);
}

/**
 * Ouvre une partie : reprend le siège du compte (sa liste de parties, gardée sur le serveur), sinon prend le siège
 * libre (le serveur rend aussi le siège que le compte tient déjà), sinon regarde en spectateur.
 */
async function ouvrir(code: string, deck?: ChoixDeck): Promise<void> {
  const connue = retrouver(code);
  if (connue) {
    // La partie a pu être effacée (30 jours sans mouvement) : vérifier qu'elle existe encore.
    const r = await fetch(`/api/parties/${code}${connue.jeton ? `?jeton=${connue.jeton}` : ''}`).catch(() => null);
    if (r && (r.status === 404 || r.status === 403)) {
      return retourMenu(`La partie ${code} n'existe plus (le serveur a redémarré). Créez-en une nouvelle.`);
    }
    // Partie pas encore commencée : le premier message rouvre le salon (choix du deck, réglages).
    salonAuRetour = true;
    return connecter(connue);
  }
  try {
    const r = await requete<{ code: string; jeton: string; joueur: IdJoueur }>(`/api/parties/${code}/rejoindre`, deck ? { deck: deckPourChoix(deck) } : undefined);
    if (deck) {
      // Table « Avec un ami » : le deck est déjà choisi, l'arrivée mène droit au plateau.
      await arriver({
        num: 'III', mode: `Avec un ami · code ${code}`, statut: 'Préparation du plateau',
        moi: joueurDuChoix('Vous', pseudoMoi(), deck),
        adv: { lab: 'Votre ami', nom: 'Votre ami', sous: 'Deck caché jusqu\'à la fin', emp: null, cache: true },
      }, () => { allerA('menu'); salonOuvert = false; connecter(r); }, nommerAmi);
      return;
    }
    // Lien d'invitation : le salon laisse au joueur qui arrive le temps de choisir son deck ; il se ferme quand la partie commence.
    salonOuvert = true;
    connecter(r);
  } catch (err) {
    const texte = (err as Error).message;
    if (/deux joueurs/.test(texte)) {
      notifier('Partie complète : vous la regardez en spectateur.');
      connecter({ code, jeton: null, joueur: null });
    } else if (/introuvable/i.test(texte)) retourMenu(`La partie ${code} n'existe plus (le serveur a redémarré). Créez-en une nouvelle.`);
    else if (session) notifier(texte);
    else retourMenu(texte);
  }
}

/** Ouvre une partie trouvée ou contre l'ordinateur : droit au plateau (placement des Empereurs), sans salon. */
function ouvrirSansSalon(s: { code: string; jeton: string; joueur: IdJoueur }): void {
  allerA('menu'); salonOuvert = false; salonAuRetour = false; journal.length = 0; actualiserParties();
  connecter({ code: s.code, jeton: s.jeton, joueur: s.joueur });
}

brancherMiseEnRelation({
  rerendre: () => { if (!session) rendre(); },
  ouvrirPartie: (s) => void arriver({
    num: 'I', mode: 'Trouver un adversaire · partie amicale', statut: 'Préparation du plateau',
    moi: joueurDuChoix('Vous', pseudoMoi(), s.deck),
    adv: { lab: 'Adversaire · non classé', nom: s.adversaire ?? 'Adversaire', sous: 'Deck caché jusqu\'à la fin', emp: null, cache: true },
  }, () => ouvrirSansSalon(s)),
});
brancherOrdinateur({
  rerendre: () => { if (!session) rendre(); },
  ouvrirPartie: (s) => {
    const adverse = s.deckOrdinateur ? joueurDuChoix(`Ordinateur · ${s.niveau}`, 'Ordinateur', s.deckOrdinateur) : { lab: `Ordinateur · ${s.niveau}`, nom: 'Ordinateur', sous: 'Deck aléatoire', emp: null, cache: true };
    void arriver({ num: 'II', mode: `Contre l'ordinateur · ${s.niveau}`, statut: 'Préparation du plateau', moi: joueurDuChoix('Vous', pseudoMoi(), s.deck), adv: adverse }, () => ouvrirSansSalon(s));
  },
});

appliquerZoom();
marquerAnimations();
installerPleinEcran();
installerSceneMenu(app);
installerInfobulles();
installerDessins();
// Le plateau de pierre gravée (charte, section 10) sert de fond à la table ; redessiné si une partie a 9 rangées.
dessinerPlateau(TAILLE);

const parametres = new URLSearchParams(location.search);
// Lien d'invitation (?partie=CODE) : rien n'est gardé dans le navigateur. Un invité sans compte s'inscrit ; le code
// part avec son inscription et revient dans le lien de l'e-mail de confirmation (?confirmer=…&partie=CODE).
const codeUrl = /^[A-Za-z0-9]{6}$/.test(parametres.get('partie') ?? '') ? parametres.get('partie')!.toUpperCase() : null;
const reprendreSeul = parametres.has('local');
// Un compte est obligatoire pour jouer : la page montre d'abord la connexion (ou le chargement), et n'ouvre le lien
// de partie reçu, ou la partie « Jouer seul » en cours (gardée sur le compte), qu'une fois le joueur connecté et ses
// données chargées. Les liens reçus par e-mail (confirmation, nouveau mot de passe) sont suivis aussi ; une partie
// ouverte ne se redessine pas.
/** Le tiroir des amis (amis.ts) : un défi envoyé ouvre le salon, un défi relevé rejoint la partie. */
const branchementAmis: BranchementAmis = {
  arriverAuSalon: (siege) => { allerA('menu'); salonOuvert = true; connecter(siege); },
  rejoindre: (code, deck) => void ouvrir(code, deck),
  profil: (pseudo) => void ouvrirProfil(pseudo),
  changement: () => { if (!session) rendre(); },
  enPartie: () => session !== null,
};

demarrerComptes(parametres, {
  rerendre: () => { if (compteActuel()) brancherAmis(branchementAmis); if (!session) rendre(); },
  annoncer: notifier,
  // Déconnexion, suppression, session perdue ou autre compte : rien du compte précédent ne reste à l'écran.
  oublier: () => { oublierAmis(); oublierFile(); oublierOrdinateur(); oublierChoixDecks(); oublierTables(); oublierBoutique(); oublierDecks(); },
  avantDeconnexion: async () => { await Promise.all([finirDecks(), quitterFile()]); },
  // Personne n'est connecté : le visiteur arrive au menu, où il peut lancer le tutoriel ; l'invité d'un lien de
  // partie arrive à la connexion.
  sansCompte: () => {
    if (session) return;
    if (demarrageRemplace) { demarrageRemplace(); return; }
    allerA(codeUrl ? 'connexion' : 'menu');
  },
  quandPret: () => {
    if (session) return;
    if (demarrageRemplace) { demarrageRemplace(); return; }
    const sauvegarde = reprendreSeul ? sauvegardeLocale() : null;
    if (sauvegarde) demarrerLocal(sauvegarde);
    else if (codeUrl) void ouvrir(codeUrl);
  },
});
rendre();
