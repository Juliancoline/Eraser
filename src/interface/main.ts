// Page de jeu en ligne : chaque joueur, sur son ordinateur, voit sa vue filtrée et envoie ses intentions au serveur.
// Mode « sur cet écran » : pour essayer seul, le moteur tourne dans le navigateur et les deux camps jouent à tour de rôle.

import { JETONS, MODELES, NOMS_DECKS } from '../moteur/cartes.ts';
import { casesDeploiement, dansZoneDeploiement } from '../moteur/geometrie.ts';
import {
  appliquer, ciblesPossibles, colonnesLibres, creerPartie, coutDe, deplacementsPossibles, peutPayer, raisonCarteInjouable,
  raisonNePeutPasActiver, raisonNePeutPasBouger,
} from '../moteur/partie.ts';
import { DECKS } from '../moteur/types.ts';
import type { Action, Batiment, Carte, Case, Deck, Etat, Evenement, IdJoueur, Modele, Mouvement, OptionsRegles, Phase, Pion } from '../moteur/types.ts';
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
  history.replaceState(null, '', `?partie=${s.code}`);
  source?.close();
  source = new EventSource(`/api/parties/${s.code}/flux${s.jeton ? `?jeton=${s.jeton}` : ''}`);
  source.onmessage = (ev) => recevoir(JSON.parse(ev.data));
  source.onerror = () => { if (message) rendre(); };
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
  if (selection?.type === 'pion' && !m.vue.pions.some((p) => p.uid === selection!.uid)) selection = null;
  if (selection?.type === 'batiment' && !m.vue.batiments.some((b) => b.uid === selection!.uid)) selection = null;
  rendre();
}

// ---------------------------------------------------------------- partie sur cet écran

const CLE_LOCALE = 'lqd:local';
interface SauvegardeLocale { graine: number; options: Partial<OptionsRegles>; actions: Action[] }

function sauvegardeLocale(): SauvegardeLocale | null {
  try { return JSON.parse(localStorage.getItem(CLE_LOCALE) ?? 'null'); } catch { return null; }
}

/** Message identique à celui du serveur, vu par le joueur actif (le vrai Empereur adverse reste caché). */
function messageLocal(e: Etat, evenements: Evenement[]): Message {
  return { vue: vuePour(e, e.joueurActif), evenements, sieges: [true, true], connectes: [true, true], code: 'LOCAL' };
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
  placementVrai = null;
  let e = creerPartie({ graine: s.graine, options: s.options });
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
  session = { code: 'LOCAL', jeton: null, joueur: e.joueurActif, local: true };
  history.replaceState(null, '', '?local');
  message = null;
  recevoir(messageLocal(e, []));
}

function envoyerLocal(action: Intention): void {
  const e = etatLocal!;
  try {
    noterEtat(e);
    const r = appliquer(e, { ...action, joueur: e.joueurActif } as Action);
    etatLocal = r.etat;
    localStorage.setItem(CLE_LOCALE, JSON.stringify({ graine: r.etat.graine, options: r.etat.options, actions: r.etat.historique }));
    session!.joueur = r.etat.joueurActif;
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

function decrire(ev: Evenement): string | null {
  const nom = (uid: string) => noms.get(uid) ?? 'un pion';
  switch (ev.type) {
    case 'empereurs_places': return `${sujet(ev.joueur, 'place ses', 'placez vos')} Empereurs.`;
    case 'cartes_regardees': return `${sujet(ev.joueur, 'regarde', 'regardez')} ${ev.nombre} cartes du deck ${NOMS_DECKS[ev.deck]}.`;
    case 'carte_gardee': return `${sujet(ev.joueur, 'garde', 'gardez')} ${ev.carte.modele === '?' ? 'une carte' : nomModele(ev.carte.modele)} (${NOMS_DECKS[ev.deck]}).`;
    case 'debut_tour': return `Tour ${ev.tour} : ${nomJoueur(ev.joueur, false)}`;
    case 'gain': return `${nomJoueur(ev.joueur)} : +${ev.valeur} ${ev.ressource === 'dollars' ? '$' : `faveur${ev.valeur > 1 ? 's' : ''} ${NOMS_DECKS[ev.ressource]}`}${ev.source ? ` (${nom(ev.source)})` : ''}.`;
    case 'phase': return null;
    case 'carte_jouee': return `${sujet(ev.joueur, 'joue', 'jouez')} ${nomModele(ev.carte.modele)}.`;
    case 'effet_non_implemente': return `Effet de ${nomModele(ev.modele)} : pas encore implémenté.`;
    case 'amelioration': return `${sujet(ev.joueur, 'améliore', 'améliorez')} ${nom(ev.batiment)} au niveau ${ev.niveau}.`;
    case 'deplacement': return `${nom(ev.pion)} : ${nomCase(ev.de)} → ${nomCase(ev.vers)}.`;
    case 'attaque': return `${nom(ev.pion)} attaque ${'pion' in ev.cible ? nom(ev.cible.pion) : nom(ev.cible.batiment)}.`;
    case 'degats': {
      const raison = ev.raison === 'riposte' ? ' (Riposte)' : ev.raison === 'explosion' ? ' (Explosif)' : '';
      if (ev.annule) return `${nom(ev.victime)} : le Bouclier annule les dégâts${raison}.`;
      return `${nom(ev.victime)} subit ${ev.montant} dégât${ev.montant > 1 ? 's' : ''}${raison}${ev.reduit ? ' (Blindé)' : ''}.`;
    }
    case 'elimination': return `${nomModele(ev.modele)} (${nomJoueur(ev.proprietaire, false)}) est éliminé.`;
    case 'defausse': return `${sujet(ev.joueur, 'défausse', 'défaussez')} ${ev.cartes.length} carte(s).`;
    case 'fin_tour': return null;
    case 'fin_partie': return ev.resultat.raison;
  }
}

// ---------------------------------------------------------------- calculs d'affichage

interface Indications {
  deplacements: Case[];
  ciblesPions: Set<string>;
  ciblesBatiments: Set<string>;
  poses: Case[];
  emplacements: number[];
}

function indications(v: Vue): Indications {
  const vides: Indications = { deplacements: [], ciblesPions: new Set(), ciblesBatiments: new Set(), poses: [], emplacements: [] };
  const moi = session?.joueur;
  if (moi === null || moi === undefined || v.joueurActif !== moi || v.resultat) return vides;
  const e = etatPourIndices(v);
  if (v.phase === 'placement' && !v.empereursPlaces[moi]) {
    vides.poses = casesDeploiement(e, moi, 1).filter((c) => !(placementVrai && placementVrai.x === c.x && placementVrai.y === c.y));
    return vides;
  }
  if (selection?.type === 'carte' && v.phase === 'jeu') {
    const carte = v.main.find((c) => c.uid === selection!.uid);
    const m = carte && MODELES.get(carte.modele);
    if (m && jouable(e, moi, m)) {
      if (m.categorie === 'Pion') vides.poses = casesDeploiement(e, moi, m.largeur);
      if (m.categorie === 'Bâtiment') vides.emplacements = colonnesLibres(e, moi);
    }
  }
  if (selection?.type === 'pion' && v.phase === 'combat') {
    vides.deplacements = deplacementsPossibles(e, selection.uid);
    const c = ciblesPossibles(e, selection.uid);
    vides.ciblesPions = new Set(c.pions);
    vides.ciblesBatiments = new Set(c.batiments);
  }
  return vides;
}

/** La carte peut-elle être jouée maintenant (statistiques connues, coût payable) ? */
function jouable(e: ReturnType<typeof etatPourIndices>, moi: IdJoueur, m: Modele): boolean {
  if (raisonCarteInjouable(m)) return false;
  const aX = Object.values(m.coutFaveurs).includes('X');
  try { return peutPayer(e, moi, coutDe(m, aX ? valeurX : undefined)); } catch { return false; }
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
      </section>
    </main>`;
}

function rendreAccueil(): void {
  app.innerHTML = `
    <div class="accueil">
      <h1>Les Quatre Decks</h1>
      <h2>En ligne</h2>
      <p>Chaque joueur joue depuis son ordinateur. Créez une partie et envoyez le lien ou le code à votre adversaire.</p>
      <div class="ligne"><button class="bouton principal" data-action="creer">Créer une partie</button></div>
      <form class="ligne" data-action="rejoindre-form">
        <input name="code" placeholder="CODE" maxlength="6" aria-label="Code de la partie" autocomplete="off">
        <button class="bouton" type="submit">Rejoindre</button>
      </form>
      <h2>Sur cet écran</h2>
      <p>Pour essayer seul : vous jouez les deux camps à tour de rôle dans cette fenêtre, et vous pouvez annuler vos actions.</p>
      <div class="ligne"><button class="bouton" data-action="local">Nouvelle partie sur cet écran</button>
      ${sauvegardeLocale()?.actions.length ? '<button class="bouton" data-action="reprendre-local">Reprendre la partie en cours</button>' : ''}</div>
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
    <div class="legende-rangee">${session!.joueur === null ? 'Bâtiments du joueur 1' : session!.local ? `Bâtiments du joueur ${moi + 1}` : 'Vos bâtiments'}</div>`;
}

function rendreRangee(v: Vue, ind: Indications, j: IdJoueur): string {
  const cellules: string[] = ['<span></span>'];
  const cases = Array.from({ length: 8 }, (_, ecran) => {
    const x = session?.joueur === 1 ? 7 - ecran : ecran;
    const b = v.batiments.find((z) => z.proprietaire === j && z.colonne === x);
    const camp = j === session?.joueur ? 'moi' : session?.joueur === null && j === 0 ? 'moi' : 'lui';
    const classes = ['emplacement'];
    if (b) classes.push('occupe', camp);
    if (j === session?.joueur && ind.emplacements.includes(x)) classes.push('pose');
    if (b && ind.ciblesBatiments.has(b.uid)) classes.push('cible');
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
      morceaux.push(`<button class="${classes.join(' ')}" style="grid-row:${ligne};grid-column:${colonne + 1}" data-action="case" data-x="${x}" data-y="${y}" aria-label="Case ${nomCase({ x, y })}"></button>`);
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
        <p>${echapper(nomModele(v.batiments.find((b) => b.uid === p.batiment)?.modele ?? ''))} : ${p.valeur} faveur(s)</p>
        <div class="actions">${p.decks.map((d) => `<button class="bouton" data-action="production" data-batiment="${p.batiment}" data-deck="${d}">${NOMS_DECKS[d]}</button>`).join('')}</div>`).join('')}`;
    case 'jeu':
      return `<h2>Jeu des cartes</h2><p>Choisissez une carte de votre main, puis une case en surbrillance (pion) ou un emplacement (bâtiment). Cliquez un de vos bâtiments pour l'améliorer.</p><div class="actions"><button class="bouton principal" data-action="passer">Passer aux déplacements</button></div>`;
    case 'combat':
      return `<h2>Déplacements et attaques</h2><p>Cliquez un de vos pions : points verts pour le déplacer, cibles en rouge pour attaquer. ${v.pionsDeplaces.length} / ${v.options.deplacementsParTour} pions déplacés.</p><div class="actions"><button class="bouton principal" data-action="passer">Passer aux actifs</button></div>`;
    case 'actifs':
      return `<h2>Actifs</h2><p>Cliquez un pion ou un bâtiment pour utiliser son actif (les effets arrivent à l'étape 4).</p><div class="actions"><button class="bouton principal" data-action="passer">Finir le tour</button></div>`;
    case 'defausse': {
      const n = v.main.length - v.options.tailleMainMax;
      return `<h2>Défausse</h2><p>Votre main dépasse ${v.options.tailleMainMax} cartes : choisissez ${n} carte(s) à défausser dans votre main.</p><div class="actions"><button class="bouton principal" data-action="defausser" ${aDefausser.size === n ? '' : 'disabled'}>Défausser ${aDefausser.size} / ${n}</button></div>`;
    }
    default: return '';
  }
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
  const monTour = moi !== null && v.joueurActif === moi && !v.resultat;
  if (selection?.type === 'pion') {
    const p = v.pions.find((x) => x.uid === selection!.uid);
    if (!p) return '';
    const m = MODELES.get(p.modele);
    let boutons = '';
    if (monTour && p.proprietaire === moi) {
      if (v.phase === 'combat') {
        const raison = raisonNePeutPasBouger(e, e.pions.find((x) => x.uid === p.uid)!);
        if (raison && !p.aBouge) boutons += `<p class="meta">${echapper(raison)}</p>`;
      }
      if (v.phase === 'actifs' && m?.aUnActif) {
        const raison = raisonNePeutPasActiver(e, p.uid);
        boutons += `<div class="actions"><button class="bouton" data-action="activer" data-uid="${p.uid}" ${raison ? 'disabled' : ''}>Activer</button></div>${raison ? `<p class="meta">${echapper(raison)}</p>` : ''}`;
      }
    }
    return `<div class="bloc detail"><h2>${echapper(p.nom)}${p.empereur ? ` (${p.empereur === 'inconnu' ? 'vrai ou faux ?' : p.empereur})` : ''}</h2>
      <dl><dt>Camp</dt><dd>${nomJoueur(p.proprietaire)}</dd><dt>ATK / PV</dt><dd>${p.atk} / ${p.pv} (max ${p.pvMax})</dd>
      <dt>Déplacement</dt><dd>${notation(p.deplacement)}</dd><dt>Portée</dt><dd>${notation(p.portee)}</dd>
      ${p.motsCles.length ? `<dt>Mots-clés</dt><dd>${echapper(p.motsCles.join(', '))}</dd>` : ''}
      <dt>Case</dt><dd>${nomCase(p)}</dd></dl>
      ${m ? `<p class="effet">${echapper(m.effet)}</p>` : ''}${boutons}</div>`;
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
      if (v.phase === 'actifs' && m.aUnActif) {
        const raison = raisonNePeutPasActiver(e, b.uid);
        boutons += `<div class="actions"><button class="bouton" data-action="activer" data-uid="${b.uid}" ${raison ? 'disabled' : ''}>Activer</button></div>`;
      }
    }
    return `<div class="bloc detail"><h2>${echapper(m.nom)}</h2><dl><dt>Camp</dt><dd>${nomJoueur(b.proprietaire)}</dd>
      <dt>Niveau</dt><dd>${b.niveau}</dd><dt>PV</dt><dd>${b.pv} / ${b.pvMax}</dd></dl><p class="effet">${echapper(m.effet)}</p>${boutons}</div>`;
  }
  if (selection?.type === 'carte' && monTour && v.phase === 'jeu') {
    const c = v.main.find((x) => x.uid === selection!.uid);
    const m = c && MODELES.get(c.modele);
    if (!c || !m) return '';
    const injouable = raisonCarteInjouable(m);
    const aX = Object.values(m.coutFaveurs).includes('X');
    const payable = jouable(e, moi!, m);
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

function rendreRessources(v: Vue): string {
  const ordre: IdJoueur[] = session!.joueur === 1 ? [1, 0] : [0, 1];
  return `<div class="ressources">${ordre.map((j) => {
    const r = v.joueurs[j];
    const camp = j === (session!.joueur ?? 0) ? 'moi' : 'lui';
    return `<div class="joueur ${camp}"><h3>${session!.joueur === null || session!.local ? `Joueur ${j + 1}` : j === session!.joueur ? 'Vous' : 'Adversaire'}${v.premierJoueur === j ? ' · 1er' : ''}</h3>
      <dl><dt>Dollars</dt><dd>${r.dollars} $</dd>
      ${DECKS.map((d) => `<dt>${NOMS_DECKS[d]}</dt><dd>${r.faveurs[d]}</dd>`).join('')}
      <dt>Main</dt><dd>${r.tailleMain}</dd></dl>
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

// ---------------------------------------------------------------- interactions

function cliquerCase(x: number, y: number): void {
  const v = message!.vue;
  const moi = session!.joueur;
  if (moi === null || v.joueurActif !== moi) return;
  const ind = indications(v);
  const ici = (l: Case[]) => l.some((c) => c.x === x && c.y === y);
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
  if (selection?.type === 'pion' && indications(v).ciblesPions.has(uid)) {
    envoyer({ type: 'attaquer', pion: selection.uid, cible: { pion: uid } });
    return;
  }
  const p = v.pions.find((x) => x.uid === uid);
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
        const r = await requete<{ code: string; jeton: string; joueur: IdJoueur }>('/api/parties');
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
      return demarrerLocal({ graine: Math.floor(Math.random() * 2 ** 32), options: {}, actions: [] });
    case 'reprendre-local': {
      const s = sauvegardeLocale();
      if (s) demarrerLocal(s);
      return;
    }
    case 'annuler-local': return annulerLocal();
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
    case 'activer': return void envoyer({ type: 'activer', source: d.uid! });
  }
});

app.addEventListener('change', (ev) => {
  const el = ev.target as HTMLInputElement;
  if (el.dataset.action === 'x') { valeurX = Math.max(0, Math.floor(Number(el.value) || 0)); rendre(); }
});

app.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const form = ev.target as HTMLFormElement;
  const code = String(new FormData(form).get('code') ?? '').trim().toUpperCase();
  if (code) await ouvrir(code);
});

/** Ouvre une partie : reprend le siège mémorisé, sinon prend le siège libre, sinon regarde en spectateur. */
async function ouvrir(code: string): Promise<void> {
  const connue = retrouver(code);
  if (connue) return connecter(connue);
  try {
    const r = await requete<{ code: string; jeton: string; joueur: IdJoueur }>(`/api/parties/${code}/rejoindre`);
    memoriser(r);
    connecter(r);
  } catch (err) {
    const texte = (err as Error).message;
    if (/deux joueurs/.test(texte)) {
      notifier('Partie complète : vous la regardez en spectateur.');
      connecter({ code, jeton: null, joueur: null });
    } else notifier(texte);
  }
}

const parametres = new URLSearchParams(location.search);
const codeUrl = parametres.get('partie');
const sauvegarde = parametres.has('local') ? sauvegardeLocale() : null;
if (sauvegarde) demarrerLocal(sauvegarde);
else if (codeUrl) ouvrir(codeUrl.toUpperCase());
else rendre();
