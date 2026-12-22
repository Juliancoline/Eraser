// Les amis (demande de Julian du 21/12/2026 : « On doit pouvoir se rajouter en amis avec les utilisateurs et ainsi les
// voir connectés, les défier, etc. »). Le serveur : src/serveur/amis.ts, routes /api/amis.
//
// - Le bouton « Amis » de la scène du menu (`boutonAmis`, à gauche des pièces d'or) ouvre un tiroir posé sur la page
//   (`#amis-tiroir`, hors du rendu de main.ts) : ajouter un ami par son pseudo, demandes reçues et envoyées, amis avec
//   leur présence (en ligne, en partie, au salon, hors ligne), « Défier », « Profil », « Retirer » ; défis reçus.
// - Défier un ami : on choisit son deck (comme la revanche), le serveur crée la partie et la propose à l'ami ; on arrive
//   au salon. Relever un défi : on choisit son deck, puis on rejoint la partie par son code (droit au plateau).
// - La page interroge /api/amis toutes les 20 secondes (c'est aussi ce qui dit au serveur qu'on est en ligne) ; un défi
//   nouveau s'annonce par un bandeau en haut de l'écran, hors partie.
// - Les clics passent par `data-amis` (pas `data-action`) : main.ts ne les voit pas.

import { echapper } from './carte.ts';
import { compteActuel, sessionPerdue } from './compte.ts';
import { deckPourChoix, lignesDecksCompactes, premierJouable, raisonChoix } from './choix-deck.ts';
import type { ChoixDeck } from './choix-deck.ts';

export interface VueAmi { pseudo: string; enLigne: boolean; activite: 'partie' | 'salon' | null; defiEnvoye: string | null }
export interface VueAmis { amis: VueAmi[]; recues: string[]; envoyees: string[]; defis: { pseudo: string; code: string }[] }

/** Ce que main.ts fait pour le tiroir : entrer dans une partie créée, en rejoindre une, ouvrir un profil, redessiner. */
export interface BranchementAmis {
  /** Le défi est envoyé : ouvrir le salon de la partie créée. */
  arriverAuSalon(siege: { code: string; jeton: string; joueur: 0 | 1 }): void;
  /** Relever un défi : rejoindre la partie avec ce deck. */
  rejoindre(code: string, deck: ChoixDeck): void;
  profil(pseudo: string): void;
  /** Le nombre de demandes ou de défis a changé : la pastille du bouton est à redessiner. */
  changement(): void;
  /** Une partie est à l'écran : pas de bandeau de défi. */
  enPartie(): boolean;
}

const INTERVALLE_MS = 20_000;

let vue: VueAmis | null = null;
let branchement: BranchementAmis | null = null;
let minuterie = 0;
let tiroir: HTMLElement | null = null;
/** Le choix du deck en cours : défier un ami, ou relever son défi. */
let choix: { quoi: 'defier'; pseudo: string } | { quoi: 'relever'; pseudo: string; code: string } | null = null;
let deckChoisi: ChoixDeck | null = null;
let note: { texte: string; erreur: boolean } | null = null;
/** « Retirer » demande un second clic. */
let retraitAConfirmer: string | null = null;
let occupe = false;
/** Les défis déjà annoncés par le bandeau. */
const annonces = new Set<string>();

async function appeler<T>(chemin: string, corps?: unknown): Promise<T> {
  const init: RequestInit = corps === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) };
  const r = await fetch(chemin, init).catch(() => { throw new Error('Le serveur ne répond pas. Réessayez dans un instant.'); });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401) sessionPerdue();
  if (!r.ok) throw new Error(d.erreur ?? `Erreur ${r.status}.`);
  return d as T;
}

/** Ce qui attend le joueur : demandes reçues et défis. */
export const aTraiter = (): number => (vue ? vue.recues.length + vue.defis.length : 0);

/** Le lien avec un pseudo : ami, demande envoyée, demande reçue, ou rien. */
export function relationAvec(pseudo: string): 'ami' | 'envoyee' | 'recue' | null {
  if (!vue) return null;
  const cle = pseudo.toLocaleLowerCase('fr');
  const dans = (l: string[]) => l.some((p) => p.toLocaleLowerCase('fr') === cle);
  if (vue.amis.some((a) => a.pseudo.toLocaleLowerCase('fr') === cle)) return 'ami';
  if (dans(vue.envoyees)) return 'envoyee';
  if (dans(vue.recues)) return 'recue';
  return null;
}

/** Le bouton « Amis » de la scène du menu, avec le nombre d'amis en ligne et la pastille de ce qui attend. */
export function boutonAmis(): string {
  if (!compteActuel()) return '';
  const enLigne = vue?.amis.filter((a) => a.enLigne).length ?? 0;
  const n = aTraiter();
  return `<button type="button" class="zm-amis" data-amis="ouvrir" aria-label="Amis${n ? ` : ${n} en attente` : ''}" title="Amis"><i aria-hidden="true"></i><span>Amis</span>${enLigne ? `<small>${enLigne} en ligne</small>` : ''}${n ? `<em>${n}</em>` : ''}</button>`;
}

/** Commence à suivre les amis (après la connexion) ; sans danger si c'est déjà fait. */
export function brancherAmis(b: BranchementAmis): void {
  branchement = b;
  if (!minuterie) {
    document.addEventListener('click', clic, true);
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && tiroir) { ev.stopPropagation(); fermer(); } }, true);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void actualiser(); });
    minuterie = window.setInterval(() => { if (document.visibilityState === 'visible') void actualiser(); }, INTERVALLE_MS);
  }
  if (!vue) void actualiser();
}

async function actualiser(): Promise<void> {
  const compte = compteActuel();
  if (!compte) { vue = null; return; }
  try {
    const v = await appeler<VueAmis>('/api/amis');
    // Réponse demandée pour un compte qui n'est plus celui de la page (déconnexion entre-temps) : ignorée.
    if (compteActuel() === compte) poser(v);
  } catch {
    // Pas de réseau ou serveur en redémarrage : on réessaie au prochain tour.
  }
}

/** Une nouvelle vue du serveur : le tiroir, la pastille du menu et le bandeau suivent. */
function poser(v: VueAmis): void {
  const avant = aTraiter();
  const enLigneAvant = vue?.amis.filter((a) => a.enLigne).length ?? 0;
  vue = v;
  if (aTraiter() !== avant || v.amis.filter((a) => a.enLigne).length !== enLigneAvant) branchement?.changement();
  for (const d of v.defis) {
    if (annonces.has(d.code)) continue;
    annonces.add(d.code);
    if (!tiroir && !branchement?.enPartie()) bandeau(d.pseudo);
  }
  dessiner();
}

/** Le compte change (déconnexion, autre compte) : ses amis, ses défis et le tiroir s'en vont avec lui. */
export function oublierAmis(): void {
  vue = null;
  choix = null;
  deckChoisi = null;
  note = null;
  retraitAConfirmer = null;
  annonces.clear();
  tiroir?.remove();
  tiroir = null;
  document.getElementById('amis-bandeau')?.remove();
}

// ---------------------------------------------------------------- le tiroir

function ouvrir(): void {
  if (!tiroir) {
    tiroir = document.createElement('div');
    tiroir.id = 'amis-tiroir';
    tiroir.className = 'za-fond';
    document.body.append(tiroir);
  }
  document.getElementById('amis-bandeau')?.remove();
  dessiner();
  tiroir.querySelector<HTMLInputElement>('.za-champ')?.focus();
  void actualiser();
}

function fermer(): void {
  tiroir?.remove();
  tiroir = null;
  choix = null;
  note = null;
  retraitAConfirmer = null;
}

const ETAT: Record<string, string> = { partie: 'En partie', salon: 'Au salon' };

function ligneAmi(a: VueAmi): string {
  const etat = !a.enLigne ? 'Hors ligne' : a.defiEnvoye ? 'Défi envoyé' : a.activite ? ETAT[a.activite]! : 'En ligne';
  const confirmer = retraitAConfirmer === a.pseudo;
  const p = echapper(a.pseudo);
  return `<li class="za-ami${a.enLigne ? ' en-ligne' : ''}">
    <i class="za-point" aria-hidden="true"></i>
    <span class="za-qui"><button type="button" class="za-pseudo" data-amis="profil" data-pseudo="${p}">${p}</button><small>${etat}</small></span>
    <span class="za-actions">
      ${a.enLigne && !a.defiEnvoye && a.activite !== 'partie' ? `<button type="button" class="za-bt or" data-amis="defier" data-pseudo="${p}">Défier</button>` : ''}
      <button type="button" class="za-bt${confirmer ? ' alerte' : ''}" data-amis="retirer" data-pseudo="${p}" title="Retirer de vos amis">${confirmer ? 'Confirmer ?' : 'Retirer'}</button>
    </span></li>`;
}

function corpsListe(v: VueAmis | null): string {
  if (!v) return '<p class="za-vide">Chargement de vos amis…</p>';
  const section = (titre: string, contenu: string) => `<section class="za-section"><h3>${titre}</h3><ul>${contenu}</ul></section>`;
  const defis = v.defis.length ? section('Défis reçus', v.defis.map((d) => `<li class="za-ami en-ligne za-defi">
      <i class="za-point" aria-hidden="true"></i>
      <span class="za-qui"><b>${echapper(d.pseudo)}</b><small>vous défie · partie ${echapper(d.code)}</small></span>
      <span class="za-actions"><button type="button" class="za-bt or" data-amis="relever" data-pseudo="${echapper(d.pseudo)}" data-code="${echapper(d.code)}">Relever le défi</button>
      <button type="button" class="za-bt" data-amis="refuser-defi" data-code="${echapper(d.code)}">Refuser</button></span></li>`).join('')) : '';
  const recues = v.recues.length ? section('Demandes reçues', v.recues.map((p) => `<li class="za-ami">
      <i class="za-point vide" aria-hidden="true"></i>
      <span class="za-qui"><button type="button" class="za-pseudo" data-amis="profil" data-pseudo="${echapper(p)}">${echapper(p)}</button><small>veut être votre ami</small></span>
      <span class="za-actions"><button type="button" class="za-bt or" data-amis="accepter" data-pseudo="${echapper(p)}">Accepter</button>
      <button type="button" class="za-bt" data-amis="retirer" data-pseudo="${echapper(p)}">Refuser</button></span></li>`).join('')) : '';
  const enLigne = v.amis.filter((a) => a.enLigne).length;
  const amis = v.amis.length
    ? section(`Amis <span>${enLigne} en ligne sur ${v.amis.length}</span>`, v.amis.map(ligneAmi).join(''))
    : '<p class="za-vide">Pas encore d\'ami. Ajoutez un joueur par son pseudo : il le verra ici et pourra accepter.</p>';
  const envoyees = v.envoyees.length ? section('Demandes envoyées', v.envoyees.map((p) => `<li class="za-ami">
      <i class="za-point vide" aria-hidden="true"></i>
      <span class="za-qui"><b>${echapper(p)}</b><small>en attente de sa réponse</small></span>
      <span class="za-actions"><button type="button" class="za-bt" data-amis="retirer" data-pseudo="${echapper(p)}">Annuler</button></span></li>`).join('')) : '';
  return defis + recues + amis + envoyees;
}

function corpsChoix(): string {
  if (!choix) return '';
  const defier = choix.quoi === 'defier';
  return `<div class="za-choix">
    <p class="za-sur">${defier ? 'Défier un ami' : 'Relever un défi'}</p>
    <h3>${defier ? `Contre ${echapper(choix.pseudo)}` : `Défi de ${echapper(choix.pseudo)}`}</h3>
    <p class="za-texte">${defier ? 'Choisissez votre deck. La partie est créée, votre ami la trouve dans ses défis ; vous l\'attendez au salon.' : 'Choisissez votre deck : vous rejoignez sa partie et allez droit au plateau.'}</p>
    <div class="za-decks">${lignesDecksCompactes({ actuel: deckChoisi, action: 'amis-deck', cle: 'amis' })}</div>
    <div class="za-bas"><button type="button" class="za-annuler" data-amis="choix-annuler">Annuler</button>
      <button type="button" class="zrv-go" data-amis="choix-lancer"${deckChoisi ? '' : ' disabled'}><b>${defier ? 'Envoyer le défi' : 'Rejoindre la partie'}</b><u aria-hidden="true">›</u></button></div>
  </div>`;
}

function dessiner(): void {
  if (!tiroir) return;
  // Le champ du pseudo garde sa saisie et la main d'un dessin à l'autre (la vue change toutes les 20 secondes).
  const champ = tiroir.querySelector<HTMLInputElement>('.za-champ');
  const saisie = champ?.value ?? '';
  const avaitLaMain = champ !== null && document.activeElement === champ;
  const defile = tiroir.querySelector('.za-corps')?.scrollTop ?? 0;
  tiroir.innerHTML = `<aside class="za" role="dialog" aria-modal="true" aria-label="Amis">
    <header class="za-tete"><p class="za-sur">Entre joueurs</p><h2>Amis</h2>
      <button type="button" class="za-fermer" data-amis="fermer" aria-label="Fermer"><i></i></button></header>
    ${choix ? corpsChoix() : `<form class="za-ajout" data-amis-form>
      <input class="za-champ" name="pseudo" type="text" maxlength="20" autocomplete="off" spellcheck="false" placeholder="Pseudo d'un joueur" aria-label="Pseudo du joueur à ajouter">
      <button type="submit" class="za-bt or"${occupe ? ' disabled' : ''}>Ajouter</button></form>
      ${note ? `<p class="za-note${note.erreur ? ' erreur' : ''}">${echapper(note.texte)}</p>` : ''}
      <div class="za-corps">${corpsListe(vue)}</div>`}
  </aside>`;
  const nouveau = tiroir.querySelector<HTMLInputElement>('.za-champ');
  if (nouveau) {
    nouveau.value = saisie;
    if (avaitLaMain) nouveau.focus();
  }
  const corps = tiroir.querySelector('.za-corps');
  if (corps) corps.scrollTop = defile;
  tiroir.querySelector('form')?.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const pseudo = String(new FormData(ev.target as HTMLFormElement).get('pseudo') ?? '').trim();
    if (pseudo) void agir('demander', { pseudo }, `Demande envoyée à ${pseudo}.`, () => { const c = tiroir?.querySelector<HTMLInputElement>('.za-champ'); if (c) c.value = ''; });
  });
}

async function agir(route: string, corps: Record<string, unknown>, succes?: string, apres?: () => void): Promise<void> {
  if (occupe) return;
  occupe = true;
  try {
    const v = await appeler<VueAmis>(`/api/amis/${route}`, corps);
    note = succes ? { texte: succes, erreur: false } : null;
    occupe = false;
    apres?.();
    poser(v);
  } catch (err) {
    occupe = false;
    note = { texte: (err as Error).message, erreur: true };
    dessiner();
  }
}

function ouvrirChoix(c: NonNullable<typeof choix>): void {
  choix = c;
  deckChoisi = premierJouable();
  if (raisonChoix(deckChoisi) !== null) deckChoisi = null;
  dessiner();
}

async function lancerChoix(): Promise<void> {
  if (!choix || !deckChoisi || occupe || !branchement) return;
  const c = choix;
  const deck = deckChoisi;
  if (c.quoi === 'relever') {
    fermer();
    branchement.rejoindre(c.code, deck);
    return;
  }
  occupe = true;
  try {
    const siege = await appeler<{ code: string; jeton: string; joueur: 0 | 1 }>('/api/amis/defier', { pseudo: c.pseudo, deck: deckPourChoix(deck) });
    occupe = false;
    fermer();
    branchement.arriverAuSalon(siege);
    void actualiser();
  } catch (err) {
    occupe = false;
    note = { texte: (err as Error).message, erreur: true };
    choix = null;
    dessiner();
  }
}

function clic(ev: MouseEvent): void {
  const el = ev.target as HTMLElement;
  // Un clic sur le fond (hors du tiroir) le ferme.
  if (tiroir && el === tiroir) { fermer(); return; }
  const cible = el.closest<HTMLElement>('[data-amis]');
  if (cible) {
    ev.preventDefault();
    ev.stopPropagation();
    const pseudo = cible.dataset.pseudo ?? '';
    // Depuis la fiche de profil : elle se ferme, le tiroir s'ouvre pour dire ce qui s'est passé.
    const fiche = cible.closest('.profil-voile');
    if (fiche) { fiche.remove(); ouvrir(); }
    switch (cible.dataset.amis) {
      case 'ouvrir': return ouvrir();
      case 'fermer': return fermer();
      case 'profil': return branchement?.profil(pseudo);
      case 'accepter': return void agir('accepter', { pseudo }, `${pseudo} est votre ami.`);
      case 'demander': return void agir('demander', { pseudo }, `Demande envoyée à ${pseudo}.`);
      case 'retirer': {
        // Retirer un ami se confirme ; refuser ou annuler une demande, non.
        if (vue?.amis.some((a) => a.pseudo === pseudo) && retraitAConfirmer !== pseudo) {
          retraitAConfirmer = pseudo;
          dessiner();
          return;
        }
        retraitAConfirmer = null;
        return void agir('retirer', { pseudo });
      }
      case 'defier': return ouvrirChoix({ quoi: 'defier', pseudo });
      case 'relever': return ouvrirChoix({ quoi: 'relever', pseudo, code: cible.dataset.code ?? '' });
      case 'refuser-defi': return void agir('refuser-defi', { code: cible.dataset.code });
      case 'choix-annuler': choix = null; dessiner(); return;
      case 'choix-lancer': return void lancerChoix();
      case 'bandeau-voir': return ouvrir();
      case 'bandeau-fermer': document.getElementById('amis-bandeau')?.remove(); return;
    }
    return;
  }
  // Les lignes du choix du deck (choix-deck.ts) portent data-action="amis-deck" : elles sont à nous.
  const deck = el.closest<HTMLElement>('[data-action="amis-deck"]');
  if (deck && tiroir?.contains(deck)) {
    ev.preventDefault();
    ev.stopPropagation();
    if (deck.dataset.deck && raisonChoix(deck.dataset.deck) === null) { deckChoisi = deck.dataset.deck; dessiner(); }
    return;
  }
  if (tiroir?.contains(el)) ev.stopPropagation();
}

/** Le bandeau d'un défi reçu, en haut de l'écran. */
function bandeau(pseudo: string): void {
  document.getElementById('amis-bandeau')?.remove();
  const el = document.createElement('div');
  el.id = 'amis-bandeau';
  el.className = 'za-bandeau';
  el.setAttribute('role', 'status');
  el.innerHTML = `<i aria-hidden="true"></i><span><b>${echapper(pseudo)}</b> vous défie</span>
    <button type="button" class="za-bt or" data-amis="bandeau-voir">Voir</button>
    <button type="button" class="za-croix" data-amis="bandeau-fermer" aria-label="Fermer">×</button>`;
  document.body.append(el);
  window.setTimeout(() => el.remove(), 30_000);
}
