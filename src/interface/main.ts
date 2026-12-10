// Page de jeu en ligne : chaque joueur, sur son ordinateur, voit sa vue filtrée et envoie ses intentions au serveur.
// Mode « sur cet écran » : pour essayer seul, le moteur tourne dans le navigateur et les deux camps jouent à tour de rôle.

import { JETONS, MODELES, NOMS_DECKS } from '../moteur/cartes.ts';
import { casesDeploiement, casesDu, casesPortee, dansPlateau, dansZoneDeploiement, destinations, estDetruite, pionEn } from '../moteur/geometrie.ts';
import { capacitesDe } from '../moteur/derive.ts';
import {
  appliquer, casesDePose, ciblesPossibles, colonnesLibres, coutCarte, creerPartie, deplacementsPossibles, joueurAttendu, peutPayer,
  raisonCarteInjouable, raisonNePeutPasActiver, raisonNePeutPasBouger,
} from '../moteur/partie.ts';
import { DECKS } from '../moteur/types.ts';
import type {
  Action, Batiment, Carte, Case, CibleModificateur, Deck, Decision, Etat, Evenement, IdJoueur, Modele, Mouvement, OptionDecision,
  OptionsRegles, OrdreBacASable, Phase, Pion,
} from '../moteur/types.ts';
import { etatPourIndices, vuePour } from '../moteur/vue.ts';
import type { Vue, VuePion } from '../moteur/vue.ts';
import type { Message } from '../serveur/parties.ts';

// ---------------------------------------------------------------- état de la page

/** `local` : partie sur cet écran, sans serveur ; `joueur` suit alors le joueur actif. */
interface Session { code: string; jeton: string | null; joueur: IdJoueur | null; local?: boolean }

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
const journal: { texte: string; tour?: boolean }[] = [];
/** Bac à sable : réglages du panneau, et pose en cours (clic sur une case ou un emplacement). */
const bac = { modele: '', pour: 0 as IdJoueur, arrivee: true, quantite: 1, pv: 1 };
let bacPose = false;
const noms = new Map<string, string>();

const app = document.getElementById('app')!;
const notification = document.getElementById('notification')!;

// ---------------------------------------------------------------- outils

const echapper = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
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

function nomModele(id: string): string {
  if (id === 'empereur') return 'Empereur';
  return MODELES.get(id)?.nom ?? JETONS.get(id)?.nom ?? 'une carte';
}

function notation(m: Mouvement): string {
  if (m.saut) return 'L';
  if (m.cases === 0) return '—';
  const a = (dx: number, dy: number) => m.directions.some(([x, y]) => x === dx && y === dy);
  const lettres = [a(1, 0) ? 'H' : '', a(0, 1) ? 'V' : '', a(1, 1) ? 'D' : ''].filter(Boolean).join(' ');
  return `${m.cases} ${lettres}`;
}

function texteCout(m: Modele): string {
  const morceaux: string[] = [];
  if (m.coutDollars) morceaux.push(`${m.coutDollars} $`);
  for (const [d, v] of Object.entries(m.coutFaveurs)) morceaux.push(`${v} ${NOMS_DECKS[d as Deck]}`);
  return morceaux.length ? morceaux.join(' + ') : 'gratuit';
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
  if (!r.ok) throw new Error(donnees.erreur ?? `Erreur ${r.status}`);
  return donnees as T;
}

function memoriser(s: Session): void {
  localStorage.setItem(`lqd:${s.code}`, JSON.stringify({ jeton: s.jeton, joueur: s.joueur }));
}

function retrouver(code: string): Session | null {
  try {
    const d = JSON.parse(localStorage.getItem(`lqd:${code}`) ?? 'null');
    return d ? { code, jeton: d.jeton, joueur: d.joueur } : null;
  } catch {
    return null;
  }
}

function connecter(s: Session): void {
  session = s;
  bac.pour = s.joueur ?? 0;
  bacPose = false;
  history.replaceState(null, '', `?partie=${s.code}`);
  source?.close();
  source = new EventSource(`/api/parties/${s.code}/flux${s.jeton ? `?jeton=${s.jeton}` : ''}`);
  source.onmessage = (ev) => recevoir(JSON.parse(ev.data));
  source.onerror = () => { if (message) rendre(); void verifierPartie(s); };
  rendre();
}

/** Action sans le champ joueur : le serveur le déduit du jeton. */
type Intention = Action extends infer A ? (A extends Action ? Omit<A, 'joueur'> : never) : never;

async function envoyer(action: Intention): Promise<void> {
  if (session?.local) return envoyerLocal(action);
  if (!session?.jeton) return;
  try {
    await requete(`/api/parties/${session.code}/actions`, { jeton: session.jeton, action: { ...action, joueur: session.joueur } });
  } catch (err) {
    notifier((err as Error).message);
  }
}

function noterNoms(pions: { uid: string; nom: string }[], batiments: Batiment[]): void {
  for (const p of pions) noms.set(p.uid, p.nom);
  for (const b of batiments) noms.set(b.uid, nomModele(b.modele));
}

function noterEvenements(evenements: Evenement[]): void {
  for (const ev of evenements) {
    const texte = decrire(ev);
    if (texte) journal.push({ texte, tour: ev.type === 'debut_tour' });
  }
  if (journal.length > 300) journal.splice(0, journal.length - 300);
}

function recevoir(m: Message): void {
  if (m.initial) {
    journal.length = 0;
    for (const [uid, nom] of Object.entries(m.noms ?? {})) noms.set(uid, nom);
  }
  noterNoms(m.vue.pions, m.vue.batiments);
  noterEvenements(m.evenements);
  const precedent = message?.vue;
  message = m;
  if (precedent && (precedent.phase !== m.vue.phase || precedent.joueurActif !== m.vue.joueurActif)) {
    selection = selection?.type === 'pion' || selection?.type === 'batiment' ? selection : null;
  }
  if (m.vue.phase !== 'defausse') aDefausser = new Set();
  if (m.vue.phase !== 'placement') placementVrai = null;
  if (selection?.type === 'carte' && !m.vue.main.some((c) => c.uid === selection!.uid)) selection = null;
  if (selection?.type === 'pion' && !pionVue(m.vue, selection.uid)) selection = null;
  if (selection?.type === 'batiment' && !m.vue.batiments.some((b) => b.uid === selection!.uid)) selection = null;
  rendre();
}

// ---------------------------------------------------------------- partie sur cet écran

const CLE_LOCALE = 'lqd:local';
interface SauvegardeLocale { graine: number; options: Partial<OptionsRegles>; actions: Action[] }

function sauvegardeLocale(): SauvegardeLocale | null {
  try { return JSON.parse(localStorage.getItem(CLE_LOCALE) ?? 'null'); } catch { return null; }
}

/** Message identique à celui du serveur, vu par le joueur qui doit agir (le vrai Empereur adverse reste caché). */
function messageLocal(e: Etat, evenements: Evenement[]): Message {
  return { vue: vuePour(e, joueurAttendu(e)), evenements, sieges: [true, true], connectes: [true, true], code: 'LOCAL' };
}

function noterEtat(e: Etat): void {
  noterNoms(e.pions as Pion[], e.batiments);
}

/** Rejoue la partie action par action pour retrouver l'état et reconstruire le journal. */
function demarrerLocal(s: SauvegardeLocale): void {
  source?.close();
  journal.length = 0;
  noms.clear();
  selection = null;
  bacPose = false;
  placementVrai = null;
  // Sur cet écran, le bac à sable est toujours permis (il ne change pas le déroulement des actions ordinaires).
  let e = creerPartie({ graine: s.graine, options: { ...s.options, bacASable: true } });
  try {
    for (const a of s.actions) {
      noterEtat(e);
      const r = appliquer(e, a);
      e = r.etat;
      noterEtat(e);
      noterEvenements(r.evenements);
    }
  } catch (err) {
    notifier(`Sauvegarde illisible : ${(err as Error).message}`);
  }
  etatLocal = e;
  localStorage.setItem(CLE_LOCALE, JSON.stringify({ graine: e.graine, options: e.options, actions: e.historique }));
  session = { code: 'LOCAL', jeton: null, joueur: joueurAttendu(e), local: true };
  history.replaceState(null, '', '?local');
  message = null;
  recevoir(messageLocal(e, []));
}

function envoyerLocal(action: Intention): void {
  const e = etatLocal!;
  try {
    noterEtat(e);
    const r = appliquer(e, { ...action, joueur: joueurAttendu(e) } as Action);
    etatLocal = r.etat;
    localStorage.setItem(CLE_LOCALE, JSON.stringify({ graine: r.etat.graine, options: r.etat.options, actions: r.etat.historique }));
    session!.joueur = joueurAttendu(r.etat);
    recevoir(messageLocal(r.etat, r.evenements));
  } catch (err) {
    notifier((err as Error).message);
  }
}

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
  interdire_deck: 'deck de pioche interdit', reduction: 'réduction de coût',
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
    case 'cartes_regardees': return `${sujet(ev.joueur, 'regarde', 'regardez')} ${ev.nombre} cartes du deck ${NOMS_DECKS[ev.deck]}.`;
    case 'carte_gardee': return `${sujet(ev.joueur, 'garde', 'gardez')} ${ev.carte.modele === '?' ? 'une carte' : nomModele(ev.carte.modele)} (${NOMS_DECKS[ev.deck]}).`;
    case 'debut_tour': return `Tour ${ev.tour} : ${nomJoueur(ev.joueur, false)}`;
    case 'gain': return `${nomJoueur(ev.joueur)} : +${ev.valeur} ${ev.ressource === 'dollars' ? '$' : `faveur${ev.valeur > 1 ? 's' : ''} ${NOMS_DECKS[ev.ressource]}`}${ev.source ? ` (${nom(ev.source)})` : ''}.`;
    case 'phase': return null;
    case 'carte_jouee': return `${sujet(ev.joueur, 'joue', 'jouez')} ${nomModele(ev.carte.modele)}.`;
    case 'effet_non_implemente': return `Effet de ${nomModele(ev.modele)} : pas encore implémenté${ev.brique ? ` (${ev.brique})` : ''}.`;
    case 'sans_effet_utile': return `${nomModele(ev.modele)} : cet effet « pour ce tour » arrive après la phase où il sert, il n'a pas d'effet utile (point à trancher en test).`;
    case 'capacite': return ev.declencheur === 'jeu' ? null : `Effet de ${nomModele(ev.modele)}${ev.source && noms.has(ev.source) && noms.get(ev.source) !== nomModele(ev.modele) ? ` (${nom(ev.source)})` : ''}.`;
    case 'sans_cible': return `${nomModele(ev.modele)} : aucune cible, effet sans suite.`;
    case 'choix': return `${sujet(ev.joueur, 'choisit', 'choisissez')} : ${texteOption(ev.option)} (${nomModele(ev.modele)}).`;
    case 'soin': return `${nom(ev.cible)} récupère ${ev.montant} PV.`;
    case 'perte_pv': return `${nom(ev.cible)} perd ${ev.montant} PV${ev.raison === 'infection' ? ' (case infectée)' : ''}.`;
    case 'pioche_effet': return `${sujet(ev.joueur, 'pioche', 'piochez')} ${ev.carte.modele === '?' ? 'une carte' : nomModele(ev.carte.modele)} (${NOMS_DECKS[ev.deck]}).`;
    case 'carte_reprise': return `${sujet(ev.joueur, 'reprend', 'reprenez')} ${ev.carte.modele === '?' ? 'une carte' : nomModele(ev.carte.modele)} en main.`;
    case 'invocation': return `${nomModele(ev.modele)} apparaît en ${nomCase(ev.case)} (${nomJoueur(ev.joueur, false)}).`;
    case 'infection': return `Case${ev.cases.length > 1 ? 's' : ''} infectée${ev.cases.length > 1 ? 's' : ''} : ${ev.cases.map(nomCase).join(', ')}.`;
    case 'desinfection': return `Case${ev.cases.length > 1 ? 's' : ''} purifiée${ev.cases.length > 1 ? 's' : ''} : ${ev.cases.map(nomCase).join(', ')}.`;
    case 'piege_pose': return `${sujet(ev.joueur, 'pose', 'posez')} un piège${ev.case ? ` en ${nomCase(ev.case)}` : ''}.`;
    case 'piege_declenche': return `${nom(ev.pion)} déclenche un piège (${ev.type_piege}) en ${nomCase(ev.case)}.`;
    case 'deplacement_force': return `${nom(ev.pion)} est déplacé : ${nomCase(ev.de)} → ${nomCase(ev.vers)}.`;
    case 'echange_position': return `${nom(ev.a)} et ${nom(ev.b)} échangent leurs places.`;
    case 'stats': {
      const parts = [ev.atk ? `${signe(ev.atk)} ATK` : '', ev.pv ? `${signe(ev.pv)} PV` : '', ev.deplacement ? `${signe(ev.deplacement)} déplacement` : ''].filter(Boolean);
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
    case 'deck_reordonne': return `${sujet(ev.joueur, 'réordonne', 'réordonnez')} ${ev.nombre} cartes du deck ${NOMS_DECKS[ev.deck]}.`;
    case 'amelioration': return `${sujet(ev.joueur, 'améliore', 'améliorez')} ${nom(ev.batiment)} au niveau ${ev.niveau}.`;
    case 'deplacement': return `${nom(ev.pion)} : ${nomCase(ev.de)} → ${nomCase(ev.vers)}.`;
    case 'attaque': return `${nom(ev.pion)} attaque ${'pion' in ev.cible ? nom(ev.cible.pion) : nom(ev.cible.batiment)}.`;
    case 'degats': {
      const raison = ev.raison === 'riposte' ? ' (Riposte)' : ev.raison === 'explosion' ? ' (Explosif)' : ev.raison === 'piege' ? ' (piège)' : ev.raison === 'infection' ? ' (case infectée)' : '';
      if (ev.annule) return `${nom(ev.victime)} : ${ev.annule === 'Bouclier' ? 'le Bouclier annule' : 'immunisé contre'} les dégâts${raison}.`;
      return `${nom(ev.victime)} subit ${ev.montant} dégât${ev.montant > 1 ? 's' : ''}${raison}${ev.reduit ? ' (Blindé)' : ''}${ev.redirige ? ` à la place de ${nom(ev.redirige)}` : ''}.`;
    }
    case 'elimination': return `${nomModele(ev.modele)} (${nomJoueur(ev.proprietaire, false)}) est éliminé.`;
    case 'defausse': return `${sujet(ev.joueur, 'défausse', 'défaussez')} ${ev.cartes.length} carte(s).`;
    case 'fin_tour': return null;
    case 'fin_partie': return ev.resultat.raison;
    case 'bac_a_sable': return `Bac à sable (${nomJoueur(ev.joueur, false)}) : ${texteOrdre(ev.ordre)}`;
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
      const parts = [o.dollars ? `${o.dollars > 0 ? '+' : ''}${o.dollars} $` : '',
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
}

const moiOuNull = (): IdJoueur | null => session?.joueur ?? null;

function indications(v: Vue): Indications {
  const vides: Indications = { deplacements: [], ciblesPions: new Set(), ciblesBatiments: new Set(), ciblesCases: [], poses: [], emplacements: [], choix: new Map(), rangeePose: moiOuNull() };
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
    const e = etatPourIndices(v);
    const m = MODELES.get(bac.modele);
    if (m?.categorie === 'Bâtiment') {
      vides.rangeePose = bac.pour;
      vides.emplacements = [0, 1, 2, 3, 4, 5, 6, 7].filter((x) => !v.batiments.some((b) => b.proprietaire === bac.pour && b.colonne === x));
    } else {
      const largeur = m?.largeur ?? 1;
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
        if (casesDu({ x, y, largeur }).every((c) => dansPlateau(c.x, c.y) && !pionEn(e, c.x, c.y) && !estDetruite(e, c.x, c.y))) vides.poses.push({ x, y });
      }
    }
    return vides;
  }
  if ((v.joueurActif !== moi && !v.controle) || v.attente) return vides;
  const e = etatPourIndices(v);
  if (v.phase === 'placement' && !v.empereursPlaces[moi]) {
    vides.poses = casesDeploiement(e, moi, 1).filter((c) => !(placementVrai && placementVrai.x === c.x && placementVrai.y === c.y));
    return vides;
  }
  if (selection?.type === 'carte' && v.phase === 'jeu') {
    const carte = v.main.find((c) => c.uid === selection!.uid);
    const m = carte && MODELES.get(carte.modele);
    if (carte && m && jouable(e, moi, carte, m)) {
      if (m.categorie === 'Pion') vides.poses = casesDePose(e, moi, m);
      if (m.categorie === 'Bâtiment') vides.emplacements = colonnesLibres(e, moi);
    }
  }
  if (selection?.type === 'pion' && v.phase === 'combat') {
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

/** La carte peut-elle être jouée maintenant (statistiques connues, coût payable) ? */
function jouable(e: Etat, moi: IdJoueur, c: Carte, m: Modele): boolean {
  if (raisonCarteInjouable(m)) return false;
  const aX = Object.values(m.coutFaveurs).includes('X');
  try { return peutPayer(e, moi, coutCarte(e, moi, c, aX ? valeurX : undefined)); } catch { return false; }
}

/** Textes des actifs d'une carte (lignes « Actif : … »), dans l'ordre de ses capacités. */
function textesActifs(m: Modele | undefined): string[] {
  return (m?.effet ?? '').split('\n').map((l) => l.trim()).filter((l) => /^actif/i.test(l));
}

/** Boutons d'activation : un par actif de la source. */
function boutonsActifs(e: Etat, uid: string, m: Modele | undefined): string {
  const o = e.pions.find((x) => x.uid === uid) ?? e.batiments.find((x) => x.uid === uid);
  if (!o) return '';
  const actifs = capacitesDe(e, o).filter((c) => c.declencheur === 'actif');
  const raison = raisonNePeutPasActiver(e, uid);
  if (!actifs.length) return raison ? `<p class="meta">${echapper(raison)}</p>` : '';
  const textes = textesActifs(m);
  const boutons = actifs.map((cap, i) => {
    const cout = [cap.cout?.dollars ? `${cap.cout.dollars} $` : '', ...Object.entries(cap.cout?.faveurs ?? {}).map(([d, n]) => `${n} ${NOMS_DECKS[d as Deck]}`)].filter(Boolean).join(' + ');
    const libelle = actifs.length > 1 ? (textes[i] ?? `Actif ${i + 1}`) : 'Activer';
    return `<button class="bouton" data-action="activer" data-uid="${uid}" data-index="${i}" ${raison ? 'disabled' : ''}>${echapper(libelle)}${cout ? ` (${echapper(cout)})` : ''}</button>`;
  });
  return `<div class="actions">${boutons.join('')}</div>${raison ? `<p class="meta">${echapper(raison)}</p>` : ''}`;
}

/** Coordonnées d'affichage : chaque joueur voit son camp en bas. */
function versEcran(x: number, y: number): { ligne: number; colonne: number } {
  return session?.joueur === 1 ? { ligne: y + 1, colonne: 8 - x } : { ligne: 8 - y, colonne: x + 1 };
}

// ---------------------------------------------------------------- rendu

function rendre(): void {
  if (!session) return rendreAccueil();
  if (!message) {
    app.innerHTML = `<p class="chargement">Connexion à la partie ${echapper(session.code)}…</p>`;
    return;
  }
  const v = message.vue;
  const ind = indications(v);
  app.innerHTML = `
    ${rendreEntete(v)}
    <main class="partie">
      <section class="colonne">
        <div class="bloc table">${rendreTable(v, ind)}</div>
        <div class="bloc"><h2>Journal</h2><div class="journal">${journal.slice().reverse().map((l) => `<p${l.tour ? ' class="tour"' : ''}>${echapper(l.texte)}</p>`).join('')}</div></div>
      </section>
      <section class="colonne">
        ${v.resultat ? rendreFin(v) : ''}
        <div class="bloc consigne">${rendreConsigne(v)}</div>
        ${rendreDetail(v)}
        <div class="bloc">${rendreRessources(v)}</div>
        ${rendreMain(v)}
        ${rendreBacASable(v)}
      </section>
    </main>`;
}

declare const __VERSION__: string;
/** Commit et date de construction de la page (vite.config.ts), pour vérifier qu'un déploiement est bien en ligne. */
const VERSION = typeof __VERSION__ === 'string' ? __VERSION__ : 'de développement';

function rendreAccueil(): void {
  const enCours = sauvegardeLocale()?.actions.length;
  app.innerHTML = `
    <div class="accueil">
      <h1>Les Quatre Decks</h1>
      <p>Menu : choisissez comment jouer.</p>
      <div class="modes">
        <section class="mode">
          <h2>Jouer à deux</h2>
          <p>En ligne : chaque joueur joue depuis son ordinateur. Créez une partie et envoyez le lien ou le code à votre adversaire.</p>
          <div class="ligne"><button class="bouton principal" data-action="creer">Créer une partie</button>
            <label class="option"><input type="checkbox" id="option-bac"> Bac à sable (outils de test et annulation pour les deux joueurs)</label></div>
          <form class="ligne" data-action="rejoindre-form">
            <input name="code" placeholder="CODE" maxlength="6" aria-label="Code de la partie" autocomplete="off">
            <button class="bouton" type="submit">Rejoindre</button>
          </form>
        </section>
        <section class="mode">
          <h2>Jouer seul (test)</h2>
          <p>Sur cet écran : vous jouez les deux camps à tour de rôle dans cette fenêtre, sans adversaire. Bac à sable compris : poser n'importe quelle carte, se donner des ressources, annuler, sauvegarder.</p>
          <div class="ligne"><button class="bouton principal" data-action="local">Nouvelle partie seul</button></div>
          ${enCours ? '<div class="ligne"><button class="bouton" data-action="reprendre-local">Reprendre la partie en cours</button></div>' : ''}
          <div class="ligne"><label class="bouton">Charger un fichier de sauvegarde<input type="file" accept=".json,application/json" data-action="importer" hidden></label></div>
          ${rendrePointsSauvegarde()}
        </section>
      </div>
      <p class="version">Version ${echapper(VERSION)}</p>
    </div>`;
}

function rendreEntete(v: Vue): string {
  if (session!.local) {
    const tour = v.resultat ? 'Partie terminée' : `${v.tour ? `Tour ${v.tour} · ` : ''}Joueur ${v.joueurActif + 1} · ${LIBELLES_PHASES[v.phase]}`;
    return `
    <header class="entete">
      <h1>Les Quatre Decks</h1>
      <span class="etat">Partie sur cet écran</span>
      <button class="bouton petit" data-action="annuler-local" ${etatLocal?.historique.length ? '' : 'disabled'}>Annuler la dernière action</button>
      <button class="bouton petit" data-action="sauver-point">Point de sauvegarde</button>
      <button class="bouton petit" data-action="exporter">Exporter</button>
      <label class="bouton petit">Charger un fichier<input type="file" accept=".json,application/json" data-action="importer" hidden></label>
      <button class="bouton petit" data-action="quitter-local">Menu</button>
      <span class="tour">${tour}</span>
    </header>`;
  }
  const m = message!;
  const moi = session!.joueur;
  const lien = `${location.origin}${location.pathname}?partie=${session!.code}`;
  const role = moi === null ? 'Spectateur' : `Vous êtes le joueur ${moi + 1}`;
  const adv = moi === null ? null : autre(moi);
  const presence = adv === null ? '' : !m.sieges[adv]
    ? 'En attente de votre adversaire : envoyez-lui le lien.'
    : `<span class="pastille${m.connectes[adv] ? ' on' : ''}"></span>Adversaire ${m.connectes[adv] ? 'connecté' : 'déconnecté'}`;
  const tour = v.resultat ? 'Partie terminée'
    : `${v.tour ? `Tour ${v.tour} · ` : ''}${v.joueurActif === moi ? 'À vous' : moi === null ? `Au joueur ${v.joueurActif + 1}` : "À l'adversaire"} · ${LIBELLES_PHASES[v.phase]}`;
  return `
    <header class="entete">
      <h1>Les Quatre Decks</h1>
      <span>Partie <span class="code">${echapper(session!.code)}</span></span>
      <button class="bouton petit" data-action="copier" data-lien="${echapper(lien)}">Copier le lien</button>
      <button class="bouton petit" data-action="menu-en-ligne">Menu</button>
      ${v.options.bacASable && moi !== null ? '<button class="bouton petit" data-action="annuler-en-ligne">Annuler la dernière action</button><span class="etat">Bac à sable</span>' : ''}
      <span class="etat">${role}</span>
      <span class="etat">${presence}</span>
      <span class="tour">${tour}</span>
    </header>`;
}

function rendreTable(v: Vue, ind: Indications): string {
  const moi = session!.joueur ?? 0;
  return `
    <div class="legende-rangee">Bâtiments ${session!.joueur === null ? 'du joueur 2' : session!.local ? `du joueur ${autre(moi) + 1}` : 'adverses'}</div>
    ${rendreRangee(v, ind, autre(moi))}
    ${rendrePlateau(v, ind)}
    ${rendreRangee(v, ind, moi)}
    <div class="legende-rangee">${session!.joueur === null ? 'Bâtiments du joueur 1' : session!.local ? `Bâtiments du joueur ${moi + 1}` : 'Vos bâtiments'}</div>
    <p class="meta">Survol d'un pion : cadre bleu = cases où il peut aller, hachures rouges = cases à sa portée.</p>`;
}

function rendreRangee(v: Vue, ind: Indications, j: IdJoueur): string {
  const cellules: string[] = ['<span></span>'];
  const cases = Array.from({ length: 8 }, (_, ecran) => {
    const x = session?.joueur === 1 ? 7 - ecran : ecran;
    const b = v.batiments.find((z) => z.proprietaire === j && z.colonne === x);
    const camp = j === session?.joueur ? 'moi' : session?.joueur === null && j === 0 ? 'moi' : 'lui';
    const classes = ['emplacement'];
    if (b) classes.push('occupe', camp);
    if (j === ind.rangeePose && ind.emplacements.includes(x)) classes.push('pose');
    if (b && ind.ciblesBatiments.has(b.uid)) classes.push('cible');
    if (b && ind.choix.has(`b:${b.uid}`)) classes.push('option');
    if (b && selection?.type === 'batiment' && selection.uid === b.uid) classes.push('selection');
    const contenu = b ? `<strong>${echapper(nomModele(b.modele))}</strong><span>Niv. ${b.niveau} · ${b.pv}/${b.pvMax} PV</span>` : '';
    return `<button class="${classes.join(' ')}" data-action="emplacement" data-joueur="${j}" data-colonne="${x}" aria-label="Emplacement ${COLONNES[x]}">${contenu}</button>`;
  });
  return `<div class="rangee-batiments">${cellules.join('')}${cases.join('')}</div>`;
}

function rendrePlateau(v: Vue, ind: Indications): string {
  const moi = session!.joueur;
  const morceaux: string[] = [];
  for (let y = 0; y < 8; y++) {
    const { ligne } = versEcran(0, y);
    morceaux.push(`<span class="etiquette" style="grid-row:${ligne};grid-column:1">${y + 1}</span>`);
    for (let x = 0; x < 8; x++) {
      const { colonne } = versEcran(x, y);
      const classes = ['case'];
      if ((x + y) % 2 === 1) classes.push('sombre');
      if (moi !== null && dansZoneDeploiement(etatPourIndices(v), moi, y)) classes.push('zone-moi');
      if (v.casesDetruites.some((c) => c.x === x && c.y === y)) classes.push('detruite');
      if (v.casesInfectees.some((c) => c.x === x && c.y === y)) classes.push('infectee');
      if (ind.deplacements.some((c) => c.x === x && c.y === y)) classes.push('deplacement');
      if (ind.poses.some((c) => c.x === x && c.y === y)) classes.push('pose');
      if (placementVrai && placementVrai.x === x && placementVrai.y === y) classes.push('choisie');
      if (ind.choix.has(`c:${x},${y}`)) classes.push('option');
      if (ind.ciblesCases.some((c) => c.x === x && c.y === y)) classes.push('cible-case');
      if (v.rails.some((r) => r.y === y && x >= r.x && x < r.x + r.longueur)) classes.push('rail');
      const piege = v.pieges.find((z) => z.x === x && z.y === y);
      if (piege) classes.push('piege');
      const titre = piege ? ` title="Piège (${echapper(piege.type)}) de ${echapper(nomJoueur(piege.proprietaire, false))}"` : '';
      morceaux.push(`<button class="${classes.join(' ')}" style="grid-row:${ligne};grid-column:${colonne + 1}" data-action="case" data-x="${x}" data-y="${y}" aria-label="Case ${nomCase({ x, y })}"${titre}>${piege ? '<span class="marque-piege">✶</span>' : ''}</button>`);
    }
  }
  for (let x = 0; x < 8; x++) {
    const { colonne } = versEcran(x, 0);
    morceaux.push(`<span class="etiquette" style="grid-row:9;grid-column:${colonne + 1}">${COLONNES[x]}</span>`);
  }
  for (const p of v.pions) morceaux.push(rendrePion(v, p, ind));
  return `<div class="plateau">${morceaux.join('')}</div>`;
}

function rendrePion(v: Vue, p: VuePion, ind: Indications): string {
  const debut = versEcran(p.x, p.y), fin = versEcran(p.x + p.largeur - 1, p.y);
  const colonne = Math.min(debut.colonne, fin.colonne) + 1;
  const camp = p.proprietaire === (session!.joueur ?? 0) ? 'moi' : 'lui';
  const classes = ['pion', camp];
  if (selection?.type === 'pion' && selection.uid === p.uid) classes.push('selection');
  if (ind.ciblesPions.has(p.uid)) classes.push('cible');
  if (ind.choix.has(`p:${p.uid}`)) classes.push('option');
  if (p.proprietaire === v.joueurActif && v.phase === 'combat' && (p.attaques > 0 || p.aBouge)) classes.push('fatigue');
  const marque = p.empereur === 'vrai' ? '♔ vrai' : p.empereur === 'faux' ? '♔ faux' : p.empereur === 'inconnu' ? '♔ ?' : p.motsCles.join(' · ');
  const titre = `${p.nom} — ATK ${p.atk}, PV ${p.pv}/${p.pvMax}, déplacement ${notation(p.deplacement)}, portée ${notation(p.portee)}${p.motsCles.length ? `, ${p.motsCles.join(', ')}` : ''}`;
  return `<button class="${classes.join(' ')}" style="grid-row:${debut.ligne};grid-column:${colonne} / span ${p.largeur}" data-action="pion" data-uid="${p.uid}" title="${echapper(titre)}">
    <span class="nom">${echapper(p.nom)}</span><span class="stats">${p.atk} / ${p.pv}</span>${marque ? `<span class="marque">${echapper(marque)}</span>` : ''}</button>`;
}

function rendreFin(v: Vue): string {
  const r = v.resultat!;
  const titre = r.vainqueur === null ? 'Partie nulle' : session!.local ? `Victoire du joueur ${r.vainqueur + 1}` : r.vainqueur === session!.joueur ? 'Victoire !' : session!.joueur === null ? `Victoire du joueur ${r.vainqueur + 1}` : 'Défaite';
  return `<div class="bloc fin"><strong>${titre}</strong><p>${echapper(r.raison)}</p><button class="bouton" data-action="nouvelle">Nouvelle partie</button></div>`;
}

function rendreConsigne(v: Vue): string {
  const texte = consigne(v);
  return session!.local && !v.resultat ? `<p class="joueur-local">Au joueur ${v.joueurActif + 1}</p>${texte}` : texte;
}

function consigne(v: Vue): string {
  const moi = session!.joueur;
  if (v.resultat) return '<h2>Partie terminée</h2>';
  if (moi === null) return `<h2>Spectateur</h2><p>Phase : ${LIBELLES_PHASES[v.phase]}.</p>`;
  if (!message!.sieges[1]) return `<h2>En attente</h2><p>Envoyez le lien ou le code <strong>${echapper(session!.code)}</strong> à votre adversaire.</p>`;
  if (v.decision) return rendreDecision(v.decision);
  if (v.controle) {
    return `<h2>Marionnettes de chair</h2><p>Vous faites les déplacements de ${echapper(nomJoueur(v.joueurActif, false))} ce tour : cliquez un de ses pions puis une case verte (jusqu'à ${v.options.deplacementsParTour} pions). Il gardera ses attaques.</p><div class="actions"><button class="bouton principal" data-action="passer">Rendre la main</button></div>`;
  }
  if (v.attente) return `<h2>En attente</h2><p>${echapper(nomJoueur(v.attente.joueur))} doit faire un choix (${echapper(nomModele(v.attente.modele))}).</p>`;
  if (v.joueurActif !== moi) {
    const p = v.pioche;
    const detail = p ? `Il regarde ${p.nombre} cartes du deck ${NOMS_DECKS[p.deck]}.` : `Phase : ${LIBELLES_PHASES[v.phase]}.`;
    return `<h2>Tour de l'adversaire</h2><p>${detail}</p>`;
  }
  switch (v.phase) {
    case 'placement':
      return `<h2>Placez vos Empereurs</h2><p>Cliquez une case de votre zone de déploiement (en surbrillance) pour votre <strong>vrai Empereur</strong>, puis une autre pour le <strong>Faux-Empereur</strong>. Seul vous saurez lequel est le vrai.</p>${placementVrai ? `<p>Vrai Empereur : ${nomCase(placementVrai)}. Choisissez la case du Faux-Empereur.</p><div class="actions"><button class="bouton petit" data-action="annuler-placement">Changer</button></div>` : ''}`;
    case 'pioche_depart':
    case 'pioche': return rendrePioche(v);
    case 'production':
      return `<h2>Production</h2><p>Choisissez les faveurs produites par chaque bâtiment.</p>${v.productionEnAttente.map((p) => `
        <p>${echapper(nomModele((v.batiments.find((b) => b.uid === p.batiment) ?? v.pions.find((q) => q.uid === p.batiment))?.modele ?? ''))} : ${p.valeur} faveur(s)</p>
        <div class="actions">${p.decks.map((d) => `<button class="bouton" data-action="production" data-batiment="${p.batiment}" data-deck="${d}">${NOMS_DECKS[d]}</button>`).join('')}</div>`).join('')}`;
    case 'jeu':
      return `<h2>Jeu des cartes</h2><p>Choisissez une carte de votre main, puis une case en surbrillance (pion) ou un emplacement (bâtiment). Cliquez un de vos bâtiments pour l'améliorer.</p><div class="actions"><button class="bouton principal" data-action="passer">Passer aux déplacements</button></div>`;
    case 'combat':
      return `<h2>Déplacements et attaques</h2><p>Cliquez un de vos pions : points verts pour le déplacer, cibles en rouge pour attaquer. ${v.pionsDeplaces.length} / ${v.options.deplacementsParTour} pions déplacés.</p><div class="actions"><button class="bouton principal" data-action="passer">Passer aux actifs</button></div>`;
    case 'actifs':
      return `<h2>Actifs</h2><p>Cliquez un pion ou un bâtiment pour utiliser son actif.</p><div class="actions"><button class="bouton principal" data-action="passer">Finir le tour</button></div>`;
    case 'defausse': {
      const n = v.main.length - v.options.tailleMainMax;
      return `<h2>Défausse</h2><p>Votre main dépasse ${v.options.tailleMainMax} cartes : choisissez ${n} carte(s) à défausser dans votre main.</p><div class="actions"><button class="bouton principal" data-action="defausser" ${aDefausser.size === n ? '' : 'disabled'}>Défausser ${aDefausser.size} / ${n}</button></div>`;
    }
    default: return '';
  }
}

function rendreDecision(d: Decision): string {
  const plateau = d.options.some((o) => 'pion' in o || 'batiment' in o || 'case' in o);
  const cartesOptions = d.options.every((o) => 'carte' in o);
  const autres = d.options.map((o, i) => ({ o, i })).filter(({ o }) => !('carte' in o));
  let corps = '';
  if (d.cartes?.length && !cartesOptions) corps += `<div class="cartes">${d.cartes.map((c) => rendreCarte(c)).join('')}</div>`;
  if (cartesOptions) {
    corps += `<div class="cartes">${d.options.map((o, i) => rendreCarte((o as { carte: Carte }).carte, { action: 'choisir', index: i })).join('')}</div>`;
  }
  const boutons = autres.map(({ o, i }) => `<button class="bouton" data-action="choisir" data-index="${i}">${echapper(texteOption(o))}</button>`);
  if (d.facultatif) boutons.push('<button class="bouton" data-action="choisir" data-index="-1">Refuser</button>');
  return `<h2>${echapper(nomModele(d.modele))}</h2><p>${echapper(d.consigne)}</p>
    ${plateau ? '<p class="meta">Cliquez sur le plateau un des éléments entourés, ou choisissez ci-dessous.</p>' : ''}
    ${corps}<div class="actions">${boutons.join('')}</div>`;
}

function rendreCarte(c: Carte, options: { action?: string; selection?: boolean; marquee?: boolean; index?: number } = {}): string {
  const m = MODELES.get(c.modele);
  if (!m) return '';
  const stats = m.categorie === 'Pion'
    ? `ATK ${m.atk} · PV ${m.pv} · Dépl. ${notation(m.deplacement)} · Portée ${notation(m.portee)}${m.largeur > 1 ? ` · ${m.largeur} cases` : ''}`
    : m.categorie === 'Bâtiment' ? `${m.pv} PV` : '';
  const classes = ['carte', options.selection ? 'selection' : '', options.marquee ? 'marquee' : ''].filter(Boolean).join(' ');
  return `<button class="${classes}" ${options.action ? `data-action="${options.action}"` : ''} data-uid="${c.uid}" ${options.index !== undefined ? `data-index="${options.index}"` : ''}>
    <span class="titre"><span>${echapper(m.nom)}</span><span class="cout">${echapper(texteCout(m))}</span></span>
    <span class="meta">${echapper(m.categorie)} · ${echapper(m.rarete)} · ${m.deck === 'universelles' ? 'Universelle' : NOMS_DECKS[m.deck]}${m.types.length ? ` · ${echapper(m.types.join(', '))}` : ''}</span>
    ${stats ? `<span class="meta">${echapper(stats)}</span>` : ''}
    <span class="effet">${echapper(m.effet)}</span>
    ${m.implemente ? '' : '<span class="meta non-implemente">Effet pas encore entièrement implémenté.</span>'}
  </button>`;
}

function rendrePioche(v: Vue): string {
  const p = v.pioche;
  const titre = v.phase === 'pioche_depart'
    ? `Main de départ (${v.options.cartesDepart - v.piochesDepartRestantes[session!.joueur!]} / ${v.options.cartesDepart})`
    : 'Pioche';
  if (p?.cartes) {
    return `<h2>${titre}</h2><p>Gardez une carte ; les autres retournent sous le deck ${NOMS_DECKS[p.deck]}.</p>
      <div class="cartes">${p.cartes.map((c, i) => rendreCarte(c, { action: 'garder', index: i })).join('')}</div>`;
  }
  return `<h2>${titre}</h2><p>Choisissez le deck dans lequel piocher.</p>
    <div class="decks">${DECKS.map((d) => `<button class="bouton" data-action="deck" data-deck="${d}" ${v.tailleDecks[d] ? '' : 'disabled'}>${NOMS_DECKS[d]} (${v.tailleDecks[d]})</button>`).join('')}</div>`;
}

function rendreDetail(v: Vue): string {
  const e = etatPourIndices(v);
  const moi = session!.joueur;
  const monTour = moi !== null && v.joueurActif === moi && !v.resultat && !v.decision && !v.attente;
  if (selection?.type === 'pion') {
    const p = pionVue(v, selection.uid);
    if (!p) return '';
    const m = MODELES.get(p.modele);
    let boutons = '';
    if (monTour && p.proprietaire === moi) {
      if (v.phase === 'combat') {
        const reel = e.pions.find((x) => x.uid === p.uid) ?? e.pions.find((x) => x.passager?.uid === p.uid)?.passager;
        const raison = reel ? raisonNePeutPasBouger(e, reel) : null;
        if (raison && !p.aBouge) boutons += `<p class="meta">${echapper(raison)}</p>`;
      }
      if (v.phase === 'actifs') boutons += boutonsActifs(e, p.uid, m);
    }
    return `<div class="bloc detail"><h2>${echapper(p.nom)}${p.empereur ? ` (${p.empereur === 'inconnu' ? 'vrai ou faux ?' : p.empereur})` : ''}</h2>
      <dl><dt>Camp</dt><dd>${nomJoueur(p.proprietaire)}</dd><dt>ATK / PV</dt><dd>${p.atk} / ${p.pv} (max ${p.pvMax})</dd>
      <dt>Déplacement</dt><dd>${notation(p.deplacement)}</dd><dt>Portée</dt><dd>${notation(p.portee)}</dd>
      ${p.motsCles.length ? `<dt>Mots-clés</dt><dd>${echapper(p.motsCles.join(', '))}</dd>` : ''}
      <dt>Case</dt><dd>${nomCase(p)}</dd></dl>
      ${m ? `<p class="effet">${echapper(m.effet)}</p>` : ''}${rendreModificateurs(v, { pion: p.uid })}
      ${p.passager ? `<p>Abrite : <button class="bouton petit" data-action="pion" data-uid="${p.passager.uid}">${echapper(p.passager.nom)}</button> (cliquez pour le faire sortir)</p>` : ''}${boutons}${outilsBac(v, p.uid, p.pv, !!p.empereur)}</div>`;
  }
  if (selection?.type === 'batiment') {
    const b = v.batiments.find((x) => x.uid === selection!.uid) as Batiment | undefined;
    if (!b) return '';
    const m = MODELES.get(b.modele)!;
    let boutons = '';
    if (monTour && b.proprietaire === moi) {
      if (v.phase === 'jeu' && b.niveau < 3) {
        const cout = v.options.coutAmelioration[(b.niveau + 1) as 2 | 3];
        boutons += `<div class="actions"><button class="bouton" data-action="ameliorer" data-uid="${b.uid}" ${v.joueurs[moi].dollars >= cout ? '' : 'disabled'}>Améliorer au niveau ${b.niveau + 1} (${cout} $)</button></div>`;
      }
      if (v.phase === 'actifs') boutons += boutonsActifs(e, b.uid, m);
    }
    return `<div class="bloc detail"><h2>${echapper(m.nom)}</h2><dl><dt>Camp</dt><dd>${nomJoueur(b.proprietaire)}</dd>
      <dt>Niveau</dt><dd>${b.niveau}</dd><dt>PV</dt><dd>${b.pv} / ${b.pvMax}</dd></dl><p class="effet">${echapper(m.effet)}</p>${rendreModificateurs(v, { batiment: b.uid })}${boutons}${outilsBac(v, b.uid, b.pv, false, b.niveau)}</div>`;
  }
  if (selection?.type === 'carte' && monTour && v.phase === 'jeu') {
    const c = v.main.find((x) => x.uid === selection!.uid);
    const m = c && MODELES.get(c.modele);
    if (!c || !m) return '';
    const injouable = raisonCarteInjouable(m);
    const aX = Object.values(m.coutFaveurs).includes('X');
    const payable = jouable(e, moi!, c, m);
    const consigne = injouable ?? (!payable ? 'Ressources insuffisantes.'
      : m.categorie === 'Pion' ? 'Cliquez une case en surbrillance pour poser ce pion.'
        : m.categorie === 'Bâtiment' ? 'Cliquez un emplacement libre de votre rangée de bâtiments.' : '');
    return `<div class="bloc detail"><h2>${echapper(m.nom)}</h2>
      ${aX ? `<p>Valeur de X : <input class="x" type="number" min="0" value="${valeurX}" data-action="x"></p>` : ''}
      ${consigne ? `<p>${echapper(consigne)}</p>` : ''}
      ${m.categorie === 'Sort' && !injouable ? `<div class="actions"><button class="bouton principal" data-action="jouer-sort" ${payable ? '' : 'disabled'}>Jouer ce sort</button></div>` : ''}</div>`;
  }
  return '';
}

// ---------------------------------------------------------------- bac à sable

const bacActif = (v: Vue) => !!v.options.bacASable && session?.joueur !== null && session?.joueur !== undefined && !v.resultat;

/** Liste des cartes et jetons, par deck, pour le choix du bac à sable. */
let listeModeles = '';
function optionsModeles(): string {
  if (!listeModeles) {
    const groupes: [string, { id: string; nom: string; categorie: string }[]][] = [
      ...DECKS.map((d) => [NOMS_DECKS[d], [...MODELES.values()].filter((m) => m.deck === d)] as [string, Modele[]]),
      ['Universelles', [...MODELES.values()].filter((m) => m.deck === 'universelles')],
      ['Jetons', [...JETONS.values()].map((j) => ({ id: j.id, nom: j.nom, categorie: 'Jeton' }))],
    ];
    listeModeles = groupes.map(([titre, liste]) => `<optgroup label="${echapper(titre)}">${liste.slice().sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
      .map((m) => `<option value="${m.id}">${echapper(m.nom)} (${echapper(m.categorie)})</option>`).join('')}</optgroup>`).join('');
  }
  return listeModeles;
}

function rendreBacASable(v: Vue): string {
  if (!bacActif(v)) return '';
  if (!bac.modele) bac.modele = [...MODELES.keys()][0];
  const m = MODELES.get(bac.modele);
  const estSort = m?.categorie === 'Sort';
  const estJeton = JETONS.has(bac.modele);
  const joueurs = ([0, 1] as IdJoueur[]).map((j) => `<option value="${j}" ${bac.pour === j ? 'selected' : ''}>${session!.local || session!.joueur === null ? `Joueur ${j + 1}` : j === session!.joueur ? 'Vous' : 'Adversaire'}</option>`).join('');
  const consigne = bacPose ? `<p class="meta">${m?.categorie === 'Bâtiment' ? 'Cliquez un emplacement libre de la rangée visée.' : 'Cliquez une case libre du plateau.'} Cliquez « Arrêter la pose » pour finir.</p>` : '';
  const bloque = v.decision ? '<p class="meta">Un choix est en attente : répondez-y d\'abord.</p>' : '';
  return `<div class="bloc bac"><h2>Bac à sable</h2>${bloque}
    <div class="ligne"><select data-champ="bac-modele" aria-label="Carte ou jeton">${optionsModeles().replace(`value="${bac.modele}"`, `value="${bac.modele}" selected`)}</select></div>
    <div class="ligne"><label>Pour <select data-champ="bac-pour">${joueurs}</select></label>
      <label><input type="checkbox" data-champ="bac-arrivee" ${bac.arrivee ? 'checked' : ''}> Déclencher « à son arrivée »</label></div>
    <div class="actions">
      <button class="bouton${bacPose ? ' principal' : ''}" data-action="bac-poser" ${estSort ? 'disabled' : ''}>${bacPose ? 'Arrêter la pose' : 'Poser sur le plateau'}</button>
      <button class="bouton" data-action="bac-main" ${estJeton ? 'disabled' : ''}>Mettre en main</button>
    </div>${consigne}
    <div class="ligne"><label>Quantité <input class="x" type="number" value="${bac.quantite}" data-champ="bac-quantite"></label><span class="meta">(négative pour retirer)</span></div>
    <div class="actions">
      <button class="bouton petit" data-action="bac-ressource" data-ressource="dollars">$</button>
      ${DECKS.map((d) => `<button class="bouton petit" data-action="bac-ressource" data-ressource="${d}">${NOMS_DECKS[d]}</button>`).join('')}
      <button class="bouton petit" data-action="bac-ressource" data-ressource="toutes">Toutes les faveurs</button>
    </div>
    <p class="meta">Sélectionnez un pion ou un bâtiment pour le retirer ou changer ses PV.</p></div>`;
}

/** Outils du bac à sable dans le détail d'un pion ou d'un bâtiment. */
function outilsBac(v: Vue, uid: string, pv: number, empereur: boolean, niveau?: number): string {
  if (!bacActif(v)) return '';
  return `<div class="outils-bac"><h3>Bac à sable</h3><div class="actions">
    <input class="x" type="number" min="1" value="${pv}" data-champ="bac-pv" aria-label="PV"><button class="bouton petit" data-action="bac-pv" data-uid="${uid}">Fixer les PV</button>
    ${empereur ? '' : `<button class="bouton petit" data-action="bac-retirer" data-uid="${uid}">Retirer du jeu</button>`}
    ${niveau ? [1, 2, 3].map((n) => `<button class="bouton petit${n === niveau ? ' principal' : ''}" data-action="bac-niveau" data-uid="${uid}" data-niveau="${n}">Niv. ${n}</button>`).join('') : ''}
  </div></div>`;
}

function ordreBac(ordre: OrdreBacASable): void {
  void envoyer({ type: 'bac_a_sable', ordre });
}

/** Effets temporaires en cours sur un pion, un bâtiment ou un joueur. */
function rendreModificateurs(v: Vue, cible: CibleModificateur): string {
  const cle = JSON.stringify(cible);
  const liste = v.modificateurs.filter((m) => JSON.stringify(m.cible) === cle);
  if (!liste.length) return '';
  return `<ul class="modificateurs">${liste.map((m) => {
    const f = m.effet;
    const detail = f.genre === 'stats' ? [f.atk ? `${f.atk > 0 ? '+' : ''}${f.atk} ATK` : '', f.pv ? `${f.pv > 0 ? '+' : ''}${f.pv} PV` : '', f.deplacement ? `${f.deplacement > 0 ? '+' : ''}${f.deplacement} dépl.` : ''].filter(Boolean).join(', ')
      : f.genre === 'mot_cle' || f.genre === 'retirer_mot_cle' ? f.mot
        : f.genre === 'imposer_deck' || f.genre === 'interdire_deck' ? NOMS_DECKS[f.deck]
          : f.genre === 'interdire' ? f.actions.join(', ') : '';
    const fin = m.expire ? ('debutTour' in m.expire ? ` jusqu'au tour ${m.expire.debutTour}` : ` jusqu'à la fin du tour ${m.expire.finTour}`) : '';
    return `<li>${echapper(nomModele(m.source))} : ${echapper(LIBELLES_MODIFICATEURS[f.genre] ?? f.genre)}${detail ? ` (${echapper(detail)})` : ''}${fin}</li>`;
  }).join('')}</ul>`;
}

function rendreRessources(v: Vue): string {
  const ordre: IdJoueur[] = session!.joueur === 1 ? [1, 0] : [0, 1];
  return `<div class="ressources">${ordre.map((j) => {
    const r = v.joueurs[j];
    const camp = j === (session!.joueur ?? 0) ? 'moi' : 'lui';
    return `<div class="joueur ${camp}"><h3>${session!.joueur === null || session!.local ? `Joueur ${j + 1}` : j === session!.joueur ? 'Vous' : 'Adversaire'}${v.premierJoueur === j ? ' · 1er' : ''}</h3>
      <dl><dt>Dollars</dt><dd>${r.dollars} $</dd>
      ${DECKS.map((d) => `<dt>${NOMS_DECKS[d]}</dt><dd>${r.faveurs[d]}</dd>`).join('')}
      <dt>Main</dt><dd>${r.tailleMain}</dd></dl>
      ${rendreModificateurs(v, { joueur: j })}
      ${r.mainRevelee && j !== session!.joueur ? `<details class="cimetiere"><summary>Main révélée (${r.mainRevelee.length})</summary><ul>${r.mainRevelee.map((c) => `<li>${echapper(nomModele(c.modele))}</li>`).join('')}</ul></details>` : ''}
      <details class="cimetiere"><summary>Cimetière (${r.cimetiere.length})</summary><ul>${r.cimetiere.map((c) => `<li>${echapper(nomModele(c.modele))}</li>`).join('')}</ul></details></div>`;
  }).join('')}</div>`;
}

function rendreMain(v: Vue): string {
  if (session!.joueur === null) return '';
  const action = v.phase === 'defausse' && v.joueurActif === session!.joueur ? 'marquer' : 'carte';
  return `<div class="bloc"><h2>${session!.local ? `Main du joueur ${session!.joueur! + 1}` : 'Votre main'} (${v.main.length})</h2><div class="cartes">${v.main.map((c) => rendreCarte(c, {
    action, selection: selection?.type === 'carte' && selection.uid === c.uid, marquee: aDefausser.has(c.uid),
  })).join('') || '<p class="meta">Aucune carte.</p>'}</div></div>`;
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
    if (ici(ind.poses)) ordreBac({ op: 'poser', modele: bac.modele, pour: bac.pour, case: { x, y }, arrivee: bac.arrivee });
    return;
  }
  if (v.joueurActif !== moi && !v.controle) return;
  if (selection?.type === 'pion' && ici(ind.ciblesCases)) {
    envoyer({ type: 'attaquer', pion: selection.uid, cible: { case: { x, y } } });
    return;
  }
  if (v.phase === 'placement') {
    if (!ici(ind.poses)) return;
    if (!placementVrai) { placementVrai = { x, y }; rendre(); return; }
    const vrai = placementVrai;
    placementVrai = null;
    envoyer({ type: 'placer_empereurs', vrai, faux: { x, y } });
    return;
  }
  if (selection?.type === 'carte' && ici(ind.poses)) {
    envoyer({ type: 'jouer_carte', carte: selection.uid, case: { x, y }, ...xSiBesoin(selection.uid) });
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
  selection = selection?.type === 'pion' && selection.uid === uid ? null : { type: 'pion', uid };
  rendre();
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
  selection = b ? { type: 'batiment', uid: b.uid } : null;
  rendre();
}

app.addEventListener('click', async (ev) => {
  const cible = (ev.target as HTMLElement).closest<HTMLElement>('[data-action]');
  if (!cible) return;
  const d = cible.dataset;
  switch (d.action) {
    case 'creer': {
      try {
        const avecBac = (document.getElementById('option-bac') as HTMLInputElement | null)?.checked;
        const r = await requete<{ code: string; jeton: string; joueur: IdJoueur }>('/api/parties', avecBac ? { options: { bacASable: true } } : {});
        memoriser(r);
        connecter(r);
      } catch (err) { notifier((err as Error).message); }
      return;
    }
    case 'copier':
      await navigator.clipboard?.writeText(d.lien ?? '').then(() => notifier('Lien copié.'), () => notifier(d.lien ?? ''));
      return;
    case 'local':
      if (sauvegardeLocale()?.actions.length && !confirm('Remplacer la partie en cours sur cet écran ?')) return;
      return demarrerLocal({ graine: Math.floor(Math.random() * 2 ** 32), options: { bacASable: true }, actions: [] });
    case 'reprendre-local': {
      const s = sauvegardeLocale();
      if (s) demarrerLocal(s);
      return;
    }
    case 'annuler-local': return annulerLocal();
    case 'menu-en-ligne': return retourMenu('Vous avez quitté la partie ; vous pourrez la reprendre avec son code.');
    case 'quitter-local':
      session = null; message = null; etatLocal = null; journal.length = 0;
      history.replaceState(null, '', location.pathname);
      rendre();
      return;
    case 'nouvelle':
      if (session?.local) localStorage.removeItem(CLE_LOCALE);
      source?.close(); session = null; message = null; etatLocal = null; journal.length = 0;
      history.replaceState(null, '', location.pathname);
      rendre();
      return;
    case 'case': return cliquerCase(Number(d.x), Number(d.y));
    case 'pion': return cliquerPion(d.uid!);
    case 'emplacement': return cliquerEmplacement(Number(d.joueur) as IdJoueur, Number(d.colonne));
    case 'annuler-placement': placementVrai = null; rendre(); return;
    case 'deck': return void envoyer({ type: 'choisir_deck', deck: d.deck as Deck });
    case 'garder': return void envoyer({ type: 'garder_carte', index: Number(d.index) });
    case 'production': return void envoyer({ type: 'choisir_production', batiment: d.batiment!, deck: d.deck as Deck });
    case 'passer': selection = null; return void envoyer({ type: 'passer' });
    case 'carte':
      selection = selection?.type === 'carte' && selection.uid === d.uid ? null : { type: 'carte', uid: d.uid! };
      rendre();
      return;
    case 'marquer':
      if (aDefausser.has(d.uid!)) aDefausser.delete(d.uid!); else aDefausser.add(d.uid!);
      rendre();
      return;
    case 'defausser': return void envoyer({ type: 'defausser', cartes: [...aDefausser] });
    case 'jouer-sort':
      if (selection?.type === 'carte') envoyer({ type: 'jouer_carte', carte: selection.uid, ...xSiBesoin(selection.uid) });
      return;
    case 'ameliorer': return void envoyer({ type: 'ameliorer', batiment: d.uid! });
    case 'activer': return void envoyer({ type: 'activer', source: d.uid!, capacite: Number(d.index ?? 0) });
    case 'choisir': return void envoyer({ type: 'choisir', option: Number(d.index) });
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
      const p = pointsSauvegarde()[Number(d.index)];
      if (p) demarrerLocal(p.partie);
      return;
    }
    case 'supprimer-point': {
      const liste = pointsSauvegarde();
      if (!confirm(`Supprimer le point de sauvegarde « ${liste[Number(d.index)]?.nom} » ?`)) return;
      liste.splice(Number(d.index), 1);
      localStorage.setItem(CLE_POINTS, JSON.stringify(liste));
      rendre();
      return;
    }
  }
});

app.addEventListener('change', (ev) => {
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
  if (el.dataset.champ === 'bac-pv') bac.pv = Math.max(1, Math.trunc(Number(el.value) || 1));
  if (el.dataset.champ === 'bac-quantite') bac.quantite = Math.trunc(Number(el.value) || 0);
});

// ---------------------------------------------------------------- survol des zones

/** Survol d'un pion : ses cases de déplacement et sa portée, sans re-rendre la page. */
let survole: string | null = null;
let etatSurvol: { vue: Vue; etat: Etat } | null = null;

function effacerSurvol(): void {
  survole = null;
  app.querySelectorAll('.survol-deplacement, .survol-portee').forEach((el) => el.classList.remove('survol-deplacement', 'survol-portee'));
}

function montrerSurvol(uid: string): void {
  const v = message?.vue;
  if (!v || survole === uid) return;
  effacerSurvol();
  survole = uid;
  if (etatSurvol?.vue !== v) etatSurvol = { vue: v, etat: etatPourIndices(v) };
  const e = etatSurvol.etat;
  const p = e.pions.find((x) => x.uid === uid);
  if (!p) return;
  const marquer = (c: Case, classe: string) => {
    app.querySelector(`.case[data-x="${c.x}"][data-y="${c.y}"]`)?.classList.add(classe);
    const q = pionEn(e, c.x, c.y);
    if (q && q !== p) app.querySelector(`.pion[data-uid="${q.uid}"]`)?.classList.add(classe);
  };
  for (const c of destinations(e, p)) marquer(c, 'survol-deplacement');
  for (const c of casesPortee(e, p)) marquer(c, 'survol-portee');
}

app.addEventListener('mouseover', (ev) => {
  const el = (ev.target as HTMLElement).closest<HTMLElement>('.pion[data-uid]');
  if (el) montrerSurvol(el.dataset.uid!);
});
app.addEventListener('mouseout', (ev) => {
  const el = (ev.target as HTMLElement).closest<HTMLElement>('.pion[data-uid]');
  if (el && !el.contains(ev.relatedTarget as Node | null)) effacerSurvol();
});

// ---------------------------------------------------------------- sauvegardes (partie sur cet écran)

const CLE_POINTS = 'lqd:sauvegardes';
interface PointSauvegarde { nom: string; date: string; partie: SauvegardeLocale }

function pointsSauvegarde(): PointSauvegarde[] {
  try { return JSON.parse(localStorage.getItem(CLE_POINTS) ?? '[]'); } catch { return []; }
}

function rendrePointsSauvegarde(): string {
  const liste = pointsSauvegarde();
  if (!liste.length) return '';
  return `<h3>Points de sauvegarde</h3><ul class="points">${liste.map((p, i) => `<li><span>${echapper(p.nom)} <span class="meta">(${echapper(p.date)}, ${p.partie.actions.length} actions)</span></span>
    <button class="bouton petit" data-action="charger-point" data-index="${i}">Charger</button>
    <button class="bouton petit" data-action="supprimer-point" data-index="${i}">Supprimer</button></li>`).join('')}</ul>`;
}

function partieLocale(): SauvegardeLocale | null {
  return etatLocal ? { graine: etatLocal.graine, options: etatLocal.options, actions: etatLocal.historique } : null;
}

function sauverPoint(): void {
  const partie = partieLocale();
  if (!partie) return;
  const nom = prompt('Nom du point de sauvegarde :', `Tour ${etatLocal!.tour} · ${partie.actions.length} actions`);
  if (!nom) return;
  const liste = pointsSauvegarde();
  liste.unshift({ nom, date: new Date().toLocaleString('fr-FR'), partie });
  localStorage.setItem(CLE_POINTS, JSON.stringify(liste.slice(0, 30)));
  notifier('Point de sauvegarde enregistré (menu « Jouer seul »).');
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
  const code = String(new FormData(form).get('code') ?? '').trim().toUpperCase();
  if (code) await ouvrir(code);
});

/** Connexion perdue : si la partie n'existe plus sur le serveur (redémarrage), revenir au menu au lieu de réessayer sans fin. */
let verification = false;
async function verifierPartie(s: Session): Promise<void> {
  if (verification || session !== s) return;
  verification = true;
  try {
    const r = await fetch(`/api/parties/${s.code}${s.jeton ? `?jeton=${s.jeton}` : ''}`).catch(() => null);
    if (session === s && r && (r.status === 404 || r.status === 403)) {
      localStorage.removeItem(`lqd:${s.code}`);
      retourMenu(`La partie ${s.code} n'existe plus (le serveur a redémarré). Créez-en une nouvelle.`);
    }
  } finally {
    verification = false;
  }
}

/** Revient au menu d'accueil (partie introuvable, quitter une partie en ligne). */
function retourMenu(texte?: string): void {
  source?.close(); source = null;
  session = null; message = null; etatLocal = null; journal.length = 0;
  history.replaceState(null, '', location.pathname);
  rendre();
  if (texte) notifier(texte);
}

/** Ouvre une partie : reprend le siège mémorisé, sinon prend le siège libre, sinon regarde en spectateur. */
async function ouvrir(code: string): Promise<void> {
  const connue = retrouver(code);
  if (connue) {
    // Le serveur gratuit oublie les parties quand il redémarre : vérifier qu'elle existe encore.
    const r = await fetch(`/api/parties/${code}${connue.jeton ? `?jeton=${connue.jeton}` : ''}`).catch(() => null);
    if (r && (r.status === 404 || r.status === 403)) {
      localStorage.removeItem(`lqd:${code}`);
      return retourMenu(`La partie ${code} n'existe plus (le serveur a redémarré). Créez-en une nouvelle.`);
    }
    return connecter(connue);
  }
  try {
    const r = await requete<{ code: string; jeton: string; joueur: IdJoueur }>(`/api/parties/${code}/rejoindre`);
    memoriser(r);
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

const parametres = new URLSearchParams(location.search);
const codeUrl = parametres.get('partie');
const sauvegarde = parametres.has('local') ? sauvegardeLocale() : null;
if (sauvegarde) demarrerLocal(sauvegarde);
else if (codeUrl) ouvrir(codeUrl.toUpperCase());
else rendre();
