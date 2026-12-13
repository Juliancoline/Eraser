// Comptes joueurs dans la page : le compte connecté, les écrans de connexion, d'inscription, de mot de passe oublié,
// de nouveau mot de passe, de confirmation de l'adresse e-mail et « Mon compte ». Le serveur tient la session dans un
// cookie HttpOnly (src/serveur/application.ts, routes /api/compte/…) : la page ne voit jamais de jeton de session.
//
// Ces écrans sont rendus par ecrans.ts (qui fournit le cadre commun : fond, titre, boutons) ; ce fichier tient leur
// état et traite leurs formulaires. Une erreur s'écrit sur place, dans le formulaire, sans tout redessiner : ce qui a
// été tapé reste dans les champs. Les liens reçus par e-mail ouvrent la page avec ?confirmer=… ou ?reinitialiser=….

import { echapper } from './carte.ts';
import { allerA, boutonRetour, cadre, plaqueBouton, titreCentre } from './ecrans.ts';

export interface CompteVu { pseudo: string; email: string; creeLe: string }

export type EcranCompte = 'connexion' | 'inscription' | 'courriel-envoye' | 'oubli' | 'reinitialiser' | 'confirmer' | 'compte';
export const ECRANS_COMPTE: readonly EcranCompte[] = ['connexion', 'inscription', 'courriel-envoye', 'oubli', 'reinitialiser', 'confirmer', 'compte'];

// Mêmes limites que le serveur (comptes.ts) : elles ne servent ici qu'à aider la saisie, le serveur vérifie tout.
const PSEUDO_MIN = 3, PSEUDO_MAX = 20, MDP_MIN = 8;

interface Note { texte: string; genre: 'erreur' | 'info' }

const etat = {
  /** undefined : pas encore demandé au serveur ; null : personne n'est connecté. */
  compte: undefined as CompteVu | null | undefined,
  /** Faux si le serveur ne répond pas (page ouverte sans serveur) : le menu ne propose alors pas de compte. */
  disponible: true,
  /** Message affiché en tête de l'écran courant. */
  note: null as Note | null,
  /** Adresse à laquelle l'e-mail de confirmation vient de partir. */
  emailEnvoye: '',
  /** Jeton du lien « nouveau mot de passe », lu dans l'adresse de la page. */
  jetonReinitialisation: '',
  confirmation: 'en-cours' as 'en-cours' | 'reussie' | 'echec',
};

let rerendre: () => void = () => {};
let annoncer: (texte: string) => void = () => {};

export const compteActuel = (): CompteVu | null | undefined => etat.compte;
export const comptesDisponibles = (): boolean => etat.disponible;

/** Appelé par ecrans.ts à chaque changement d'écran : le message de l'écran quitté ne suit pas. */
export function oublierNote(): void { etat.note = null; }

// ---------------------------------------------------------------- réseau

class ErreurCompte extends Error {
  raison: string | undefined;
  constructor(message: string, raison?: string) { super(message); this.raison = raison; }
}

async function poster<T>(route: string, corps: Record<string, unknown> = {}): Promise<T> {
  const r = await fetch(`/api/compte/${route}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) })
    .catch(() => { throw new ErreurCompte('Le serveur ne répond pas. Réessayez dans un instant.'); });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new ErreurCompte(d.erreur ?? `Erreur ${r.status}.`, d.raison);
  return d as T;
}

/**
 * À appeler une fois au chargement de la page : demande au serveur qui est connecté, et suit un lien reçu par e-mail
 * (?confirmer=… ou ?reinitialiser=…). Renvoie vrai si un de ces liens a ouvert un écran de compte.
 */
export function demarrerComptes(parametres: URLSearchParams, o: { rerendre: () => void; annoncer: (texte: string) => void }): boolean {
  rerendre = o.rerendre;
  annoncer = o.annoncer;
  const confirmer = parametres.get('confirmer');
  const reinitialiser = parametres.get('reinitialiser');
  // Le jeton n'a rien à faire dans l'historique du navigateur ni dans une adresse copiée.
  if (confirmer || reinitialiser) history.replaceState(null, '', location.pathname);
  void fetch('/api/compte').then(async (r) => {
    if (!r.ok) throw new Error();
    const d = await r.json();
    // Une confirmation en cours a pu connecter le joueur avant cette réponse.
    if (etat.compte === undefined) etat.compte = d.compte ?? null;
  }).catch(() => {
    etat.disponible = false;
    if (etat.compte === undefined) etat.compte = null;
  }).finally(() => rerendre());
  if (confirmer) {
    allerA('confirmer');
    etat.confirmation = 'en-cours';
    poster<{ compte: CompteVu }>('confirmer', { jeton: confirmer }).then((r) => {
      etat.compte = r.compte;
      etat.confirmation = 'reussie';
    }).catch((err: Error) => {
      etat.confirmation = 'echec';
      etat.note = { texte: err.message, genre: 'erreur' };
    }).finally(() => rerendre());
    return true;
  }
  if (reinitialiser) {
    etat.jetonReinitialisation = reinitialiser;
    allerA('reinitialiser');
    return true;
  }
  return false;
}

// ---------------------------------------------------------------- briques

const note = () => `<p class="compte-message${etat.note ? ` ${etat.note.genre}` : ''}" role="status" aria-live="polite">${etat.note ? echapper(etat.note.texte) : ''}</p>`;

function champ(o: { nom: string; libelle: string; type?: string; autocomplete: string; aide?: string; valeur?: string; min?: number; max?: number }): string {
  const id = `compte-${o.nom}`;
  const bornes = `${o.min ? ` minlength="${o.min}"` : ''}${o.max ? ` maxlength="${o.max}"` : ''}`;
  return `<label class="compte-champ" for="${id}">
    <span class="sur-titre">${o.libelle}</span>
    <input class="compte-saisie" id="${id}" name="${o.nom}" type="${o.type ?? 'text'}" autocomplete="${o.autocomplete}" required${bornes} spellcheck="false" autocapitalize="off"${o.valeur ? ` value="${echapper(o.valeur)}"` : ''}>
    ${o.aide ? `<span class="meta">${o.aide}</span>` : ''}
  </label>`;
}

const soumettre = (libelle: string, principal = true) => `<button type="submit" class="bouton ecran-bouton${principal ? ' principal' : ''}">${libelle}</button>`;
const lien = (libelle: string, vers: EcranCompte) => `<button type="button" class="bouton discret compte-lien" data-action="ecran" data-ecran="${vers}">${libelle}</button>`;

function ecranCompte(cle: string, titre: string, contenu: string, pied: string): string {
  return cadre(cle, `<main class="ecran-contenu compte">
    ${titreCentre(titre)}
    ${contenu}
    <div class="ecran-pied compte-pied">${pied}</div>
  </main>`);
}

// ---------------------------------------------------------------- écrans

function ecranConnexion(): string {
  return ecranCompte('connexion', 'Se connecter', `<form class="plaque ecran-panneau compte-panneau" data-action="compte-connexion" novalidate>
      ${note()}
      ${champ({ nom: 'identifiant', libelle: 'Pseudo ou adresse e-mail', autocomplete: 'username' })}
      ${champ({ nom: 'motDePasse', libelle: 'Mot de passe', type: 'password', autocomplete: 'current-password' })}
      <button type="button" class="bouton ecran-bouton compte-renvoi" data-action="compte-renvoi" hidden>Renvoyer l'e-mail de confirmation</button>
      ${soumettre('Se connecter')}
      <div class="compte-liens">${lien('Mot de passe oublié ?', 'oubli')}${lien('Créer un compte', 'inscription')}</div>
    </form>`, boutonRetour());
}

function ecranInscription(): string {
  return ecranCompte('inscription', 'Créer un compte', `<form class="plaque ecran-panneau compte-panneau" data-action="compte-inscription" novalidate>
      ${note()}
      ${champ({ nom: 'pseudo', libelle: 'Pseudo', autocomplete: 'username', min: PSEUDO_MIN, max: PSEUDO_MAX, aide: `De ${PSEUDO_MIN} à ${PSEUDO_MAX} caractères : lettres, chiffres, espace, tiret, apostrophe. Vos adversaires le verront.` })}
      ${champ({ nom: 'email', libelle: 'Adresse e-mail', type: 'email', autocomplete: 'email', aide: 'Pour confirmer le compte et retrouver un mot de passe oublié. Elle n\'est montrée à personne.' })}
      ${champ({ nom: 'motDePasse', libelle: 'Mot de passe', type: 'password', autocomplete: 'new-password', min: MDP_MIN, aide: `${MDP_MIN} caractères au moins.` })}
      ${champ({ nom: 'motDePasse2', libelle: 'Mot de passe, encore une fois', type: 'password', autocomplete: 'new-password', min: MDP_MIN })}
      ${soumettre('Créer mon compte')}
      <div class="compte-liens">${lien("J'ai déjà un compte", 'connexion')}</div>
    </form>`, boutonRetour());
}

function ecranCourrielEnvoye(): string {
  // Sans adresse connue (connexion par pseudo d'un compte pas encore confirmé), le joueur la donne.
  const adresse = etat.emailEnvoye
    ? `<p class="compte-texte">Un e-mail vient de partir à <strong>${echapper(etat.emailEnvoye)}</strong>. Cliquez le lien qu'il contient pour confirmer votre adresse : votre compte sera alors ouvert et vous serez connecté. Le lien est valable 48 heures.</p>
      <p class="meta">Rien reçu après quelques minutes ? Regardez dans les indésirables, ou demandez un nouvel e-mail.</p>
      ${note()}
      <input type="hidden" name="email" value="${echapper(etat.emailEnvoye)}">`
    : `<p class="compte-texte">Indiquez l'adresse e-mail de votre compte : un nouveau lien de confirmation part aussitôt, valable 48 heures.</p>
      ${note()}
      ${champ({ nom: 'email', libelle: 'Adresse e-mail', type: 'email', autocomplete: 'email' })}`;
  return ecranCompte('courriel-envoye', 'Vérifiez vos e-mails', `<form class="plaque ecran-panneau compte-panneau" data-action="compte-renvoyer" novalidate>
      ${adresse}
      ${soumettre("Renvoyer l'e-mail", !etat.emailEnvoye)}
    </form>`, plaqueBouton('Menu principal', 'ecran', { donnees: { ecran: 'menu' } }));
}

function ecranOubli(): string {
  return ecranCompte('oubli', 'Mot de passe oublié', `<form class="plaque ecran-panneau compte-panneau" data-action="compte-oubli" novalidate>
      <p class="compte-texte">Indiquez l'adresse e-mail de votre compte : vous recevrez un lien pour choisir un nouveau mot de passe, valable 1 heure.</p>
      ${note()}
      ${champ({ nom: 'email', libelle: 'Adresse e-mail', type: 'email', autocomplete: 'email' })}
      ${soumettre('Recevoir le lien')}
    </form>`, plaqueBouton('Retour', 'ecran', { donnees: { ecran: 'connexion' } }));
}

function ecranReinitialiser(): string {
  return ecranCompte('reinitialiser', 'Nouveau mot de passe', `<form class="plaque ecran-panneau compte-panneau" data-action="compte-reinitialiser" novalidate>
      ${note()}
      ${champ({ nom: 'motDePasse', libelle: 'Nouveau mot de passe', type: 'password', autocomplete: 'new-password', min: MDP_MIN, aide: `${MDP_MIN} caractères au moins. Vos autres appareils seront déconnectés.` })}
      ${champ({ nom: 'motDePasse2', libelle: 'Encore une fois', type: 'password', autocomplete: 'new-password', min: MDP_MIN })}
      ${soumettre('Enregistrer et me connecter')}
    </form>`, boutonRetour());
}

function ecranConfirmer(): string {
  const texte = etat.confirmation === 'en-cours'
    ? '<p class="compte-texte">Confirmation de votre adresse…</p>'
    : etat.confirmation === 'reussie'
      ? `<p class="compte-texte">Votre adresse est confirmée. Bienvenue, <strong>${echapper(etat.compte?.pseudo ?? '')}</strong> : vous êtes connecté.</p>`
      : `${note()}<p class="meta">Un lien sert une seule fois et vaut 48 heures. Connectez-vous pour en demander un nouveau.</p>`;
  const pied = etat.confirmation === 'echec'
    ? `${boutonRetour()}${plaqueBouton('Se connecter', 'ecran', { principal: true, donnees: { ecran: 'connexion' } })}`
    : plaqueBouton('Menu principal', 'ecran', { principal: etat.confirmation === 'reussie', donnees: { ecran: 'menu' } });
  return ecranCompte('confirmer', 'Confirmation', `<section class="plaque ecran-panneau compte-panneau">${texte}</section>`, pied);
}

function ecranMonCompte(): string {
  const c = etat.compte;
  if (!c) return ecranConnexion();
  const date = new Date(c.creeLe);
  const depuis = Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  return ecranCompte('compte', 'Mon compte', `<section class="plaque ecran-panneau compte-panneau">
      ${note()}
      <dl class="compte-fiche">
        <div><dt class="sur-titre">Pseudo</dt><dd>${echapper(c.pseudo)}</dd></div>
        <div><dt class="sur-titre">Adresse e-mail</dt><dd>${echapper(c.email)}</dd></div>
        ${depuis ? `<div><dt class="sur-titre">Inscrit depuis</dt><dd>le ${depuis}</dd></div>` : ''}
      </dl>
      <hr class="ecran-separateur">
      <form class="compte-formulaire" data-action="compte-mot-de-passe" novalidate>
        <h2 class="sur-titre compte-section">Changer de mot de passe</h2>
        <input type="text" name="pseudo" autocomplete="username" value="${echapper(c.pseudo)}" hidden>
        ${champ({ nom: 'ancien', libelle: 'Mot de passe actuel', type: 'password', autocomplete: 'current-password' })}
        ${champ({ nom: 'nouveau', libelle: 'Nouveau mot de passe', type: 'password', autocomplete: 'new-password', min: MDP_MIN, aide: `${MDP_MIN} caractères au moins. Vos autres appareils seront déconnectés.` })}
        ${soumettre('Changer le mot de passe', false)}
      </form>
      <hr class="ecran-separateur">
      <details class="compte-suppression">
        <summary class="sur-titre compte-section">Supprimer mon compte</summary>
        <form class="compte-formulaire" data-action="compte-supprimer" novalidate>
          <p class="compte-texte">Le compte, son adresse e-mail et ses sessions sont effacés aussitôt et pour de bon. Les parties en cours restent jouables, sans votre pseudo.</p>
          ${champ({ nom: 'motDePasse', libelle: 'Mot de passe', type: 'password', autocomplete: 'current-password' })}
          <button type="submit" class="bouton ecran-bouton compte-danger">Supprimer définitivement</button>
        </form>
      </details>
    </section>`, `${boutonRetour()}${plaqueBouton('Se déconnecter', 'compte-deconnexion')}`);
}

/** HTML d'un écran de compte (ecrans.ts l'insère comme ses autres écrans). */
export function rendreEcranCompte(e: EcranCompte): string {
  switch (e) {
    case 'connexion': return etat.compte ? ecranMonCompte() : ecranConnexion();
    case 'inscription': return ecranInscription();
    case 'courriel-envoye': return ecranCourrielEnvoye();
    case 'oubli': return ecranOubli();
    case 'reinitialiser': return ecranReinitialiser();
    case 'confirmer': return ecranConfirmer();
    case 'compte': return ecranMonCompte();
  }
}

/** Le lien discret du menu principal : « Se connecter », ou le pseudo du joueur connecté. */
export function lienMenuCompte(): string {
  if (!etat.disponible || etat.compte === undefined) return '';
  return etat.compte
    ? `<button type="button" class="menu-compte connecte" data-action="ecran" data-ecran="compte" aria-label="Mon compte : ${echapper(etat.compte.pseudo)}"><span class="menu-compte-sceau" aria-hidden="true">${echapper(etat.compte.pseudo.charAt(0).toUpperCase())}</span>${echapper(etat.compte.pseudo)}</button>`
    : '<button type="button" class="menu-compte" data-action="ecran" data-ecran="connexion">Se connecter</button>';
}

// ---------------------------------------------------------------- évènements

/** Écrit un message dans le formulaire, sans redessiner l'écran (les champs gardent ce qui a été tapé). */
function noterSurPlace(form: HTMLElement, texte: string, genre: Note['genre']): void {
  etat.note = { texte, genre };
  const p = form.querySelector<HTMLElement>('.compte-message') ?? form.closest('.compte')?.querySelector<HTMLElement>('.compte-message');
  if (!p) return;
  p.textContent = texte;
  p.className = `compte-message ${genre}`;
}

function verifierMotsDePasse(d: FormData): string | null {
  const mdp = String(d.get('motDePasse') ?? '');
  if (mdp.length < MDP_MIN) return `Le mot de passe doit avoir au moins ${MDP_MIN} caractères.`;
  if (d.has('motDePasse2') && mdp !== d.get('motDePasse2')) return 'Les deux mots de passe ne sont pas identiques.';
  return null;
}

/** Clic sur un bouton des écrans de compte : vrai s'il a été traité. */
export function clicCompte(el: HTMLElement): boolean {
  if (el.dataset.action === 'compte-renvoi') {
    allerA('courriel-envoye');
    rerendre();
    return true;
  }
  if (el.dataset.action !== 'compte-deconnexion') return false;
  void poster('deconnexion').catch(() => { /* la session est déjà close côté serveur : rien à dire */ }).finally(() => {
    etat.compte = null;
    allerA('menu');
    rerendre();
    annoncer('Vous êtes déconnecté.');
  });
  return true;
}

/** Envoi d'un formulaire des écrans de compte : vrai s'il a été traité. */
export function soumissionCompte(form: HTMLFormElement): boolean {
  const action = form.dataset.action ?? '';
  if (!action.startsWith('compte-')) return false;
  const d = new FormData(form);
  const texte = (nom: string) => String(d.get(nom) ?? '').trim();
  const brut = (nom: string) => String(d.get(nom) ?? '');
  const bouton = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const occuper = (oui: boolean) => { if (bouton) bouton.disabled = oui; form.setAttribute('aria-busy', String(oui)); };
  const echec = (err: unknown) => noterSurPlace(form, (err as Error).message, 'erreur');

  const envoyer = async (): Promise<void> => {
    switch (action) {
      case 'compte-connexion': {
        if (!texte('identifiant') || !brut('motDePasse')) return noterSurPlace(form, 'Indiquez votre pseudo (ou votre adresse e-mail) et votre mot de passe.', 'erreur');
        try {
          const r = await poster<{ compte: CompteVu }>('connexion', { identifiant: texte('identifiant'), motDePasse: brut('motDePasse') });
          etat.compte = r.compte;
          allerA('menu');
          rerendre();
          annoncer(`Bienvenue, ${r.compte.pseudo}.`);
        } catch (err) {
          echec(err);
          // Adresse pas encore confirmée : proposer un nouvel e-mail, à l'adresse tapée s'il s'agit d'elle.
          if (err instanceof ErreurCompte && err.raison === 'email_non_confirme') {
            etat.emailEnvoye = texte('identifiant').includes('@') ? texte('identifiant') : '';
            const renvoi = form.querySelector<HTMLElement>('.compte-renvoi');
            if (renvoi) renvoi.hidden = false;
          }
        }
        return;
      }
      case 'compte-inscription': {
        const pseudo = texte('pseudo');
        if (pseudo.length < PSEUDO_MIN || pseudo.length > PSEUDO_MAX) return noterSurPlace(form, `Le pseudo doit avoir de ${PSEUDO_MIN} à ${PSEUDO_MAX} caractères.`, 'erreur');
        if (!texte('email').includes('@')) return noterSurPlace(form, 'Indiquez une adresse e-mail valable.', 'erreur');
        const probleme = verifierMotsDePasse(d);
        if (probleme) return noterSurPlace(form, probleme, 'erreur');
        try {
          await poster('inscription', { pseudo, email: texte('email'), motDePasse: brut('motDePasse') });
          etat.emailEnvoye = texte('email');
          allerA('courriel-envoye');
          rerendre();
        } catch (err) { echec(err); }
        return;
      }
      case 'compte-renvoyer': {
        if (!texte('email').includes('@')) return noterSurPlace(form, 'Indiquez une adresse e-mail valable.', 'erreur');
        try {
          await poster('renvoyer', { email: texte('email') });
          noterSurPlace(form, 'Si cette adresse attend une confirmation, un nouvel e-mail vient de partir.', 'info');
        } catch (err) { echec(err); }
        return;
      }
      case 'compte-oubli': {
        if (!texte('email').includes('@')) return noterSurPlace(form, 'Indiquez une adresse e-mail valable.', 'erreur');
        try {
          await poster('oubli', { email: texte('email') });
          noterSurPlace(form, 'Si un compte utilise cette adresse, un e-mail vient de partir avec un lien pour choisir un nouveau mot de passe.', 'info');
        } catch (err) { echec(err); }
        return;
      }
      case 'compte-reinitialiser': {
        const probleme = verifierMotsDePasse(d);
        if (probleme) return noterSurPlace(form, probleme, 'erreur');
        try {
          const r = await poster<{ compte: CompteVu }>('reinitialiser', { jeton: etat.jetonReinitialisation, motDePasse: brut('motDePasse') });
          etat.compte = r.compte;
          etat.jetonReinitialisation = '';
          allerA('menu');
          rerendre();
          annoncer('Mot de passe changé : vous êtes connecté.');
        } catch (err) { echec(err); }
        return;
      }
      case 'compte-mot-de-passe': {
        if (brut('nouveau').length < MDP_MIN) return noterSurPlace(form, `Le nouveau mot de passe doit avoir au moins ${MDP_MIN} caractères.`, 'erreur');
        try {
          await poster('mot-de-passe', { ancien: brut('ancien'), nouveau: brut('nouveau') });
          form.reset();
          noterSurPlace(form, 'Mot de passe changé. Vos autres appareils sont déconnectés.', 'info');
        } catch (err) { echec(err); }
        return;
      }
      case 'compte-supprimer': {
        if (!brut('motDePasse')) return noterSurPlace(form, 'Indiquez votre mot de passe pour supprimer le compte.', 'erreur');
        if (!confirm('Supprimer votre compte pour de bon ? Rien ne pourra être récupéré.')) return;
        try {
          await poster('supprimer', { motDePasse: brut('motDePasse') });
          etat.compte = null;
          allerA('menu');
          rerendre();
          annoncer('Votre compte est supprimé.');
        } catch (err) { echec(err); }
        return;
      }
    }
  };
  occuper(true);
  void envoyer().finally(() => { if (form.isConnected) occuper(false); });
  return true;
}
