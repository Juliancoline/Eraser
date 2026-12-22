// Comptes des joueurs (étape 3, demande de Julian du 13/12/2026 : pseudo, mot de passe et e-mail avec confirmation).
//
// - Inscription : pseudo, e-mail, mot de passe ; un e-mail contient le lien de confirmation (48 h). Tant que l'adresse
//   n'est pas confirmée, on ne peut pas se connecter. Un compte jamais confirmé est effacé au bout de 7 jours.
// - Connexion par pseudo ou e-mail ; la session est un jeton aléatoire (cookie HttpOnly posé par application.ts),
//   valable 30 jours.
// - Mot de passe oublié : un lien (1 h) permet d'en choisir un nouveau ; il confirme aussi l'adresse, et ferme les
//   autres sessions.
// - Le compte peut changer son mot de passe et se supprimer (RGPD).
// Rien de secret n'est gardé en clair : mots de passe hachés par scrypt, jetons de session et d'e-mail par SHA-256.
// Les réponses ne disent pas si une adresse a un compte (renvoi de confirmation, mot de passe oublié).

import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

import { estDoublon } from './base.ts';
import type { Sql } from './base.ts';
import type { Expediteur } from './courriel.ts';
import { ErreurAcces } from './parties.ts';

/** Ce que le navigateur reçoit du compte connecté. */
export interface CompteVu { pseudo: string; email: string; creeLe: string }
export interface CompteConnecte extends CompteVu { id: number }
/** Une connexion réussie : le jeton de session à poser en cookie et le compte. */
export interface Connexion { session: string; compte: CompteVu }

export const DUREE_SESSION_JOURS = 30;
const HEURES_CONFIRMATION = 48;
const HEURES_REINITIALISATION = 1;
const JOURS_SANS_CONFIRMATION = 7;
export const PSEUDO_MIN = 3;
export const PSEUDO_MAX = 20;
export const MOT_DE_PASSE_MIN = 8;
const MOT_DE_PASSE_MAX = 200;

// ---------------------------------------------------------------- vérification des champs

const sansAccents = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '');

/** Pseudo nettoyé (espaces) et sa clé d'unicité : « Élise » et « elise » sont le même pseudo. */
export function lirePseudo(brut: unknown): { pseudo: string; cle: string } {
  const pseudo = String(brut ?? '').normalize('NFC').trim().replace(/\s+/g, ' ');
  if (pseudo.length < PSEUDO_MIN || pseudo.length > PSEUDO_MAX) throw new ErreurAcces(400, `Le pseudo doit faire de ${PSEUDO_MIN} à ${PSEUDO_MAX} caractères.`);
  if (!/^[\p{L}\p{N}][\p{L}\p{N} _'-]*[\p{L}\p{N}]$/u.test(pseudo)) {
    throw new ErreurAcces(400, 'Le pseudo ne peut contenir que des lettres, des chiffres, des espaces, « - », « _ » et « \' », et doit commencer et finir par une lettre ou un chiffre.');
  }
  return { pseudo, cle: sansAccents(pseudo).toLowerCase() };
}

export function lireEmail(brut: unknown): { email: string; cle: string } {
  const email = String(brut ?? '').trim();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ErreurAcces(400, 'Adresse e-mail invalide.');
  return { email, cle: email.toLowerCase() };
}

export function lireMotDePasse(brut: unknown): string {
  const mdp = typeof brut === 'string' ? brut : '';
  if (mdp.length < MOT_DE_PASSE_MIN) throw new ErreurAcces(400, `Le mot de passe doit faire au moins ${MOT_DE_PASSE_MIN} caractères.`);
  if (mdp.length > MOT_DE_PASSE_MAX) throw new ErreurAcces(400, 'Mot de passe trop long.');
  return mdp;
}

// ---------------------------------------------------------------- secrets

const SCRYPT = { N: 16384, r: 8, p: 1, longueur: 32 };

function deriver(mdp: string, sel: Buffer, o = SCRYPT): Promise<Buffer> {
  return new Promise((ok, ko) => scrypt(mdp.normalize('NFC'), sel, o.longueur, { N: o.N, r: o.r, p: o.p }, (err, cle) => (err ? ko(err) : ok(cle))));
}

/** Empreinte d'un mot de passe : « scrypt:N:r:p:sel:hachage » (base64url). */
export async function hacherMotDePasse(mdp: string): Promise<string> {
  const sel = randomBytes(16);
  const cle = await deriver(mdp, sel);
  return ['scrypt', SCRYPT.N, SCRYPT.r, SCRYPT.p, sel.toString('base64url'), cle.toString('base64url')].join(':');
}

export async function verifierMotDePasse(mdp: string, empreinte: string): Promise<boolean> {
  const [genre, n, r, p, sel, attendu] = empreinte.split(':');
  if (genre !== 'scrypt' || !sel || !attendu) return false;
  const cle = await deriver(mdp, Buffer.from(sel, 'base64url'), { N: Number(n), r: Number(r), p: Number(p), longueur: Buffer.from(attendu, 'base64url').length });
  return timingSafeEqual(cle, Buffer.from(attendu, 'base64url'));
}

/** Empreinte servant à faire durer la vérification quand le compte n'existe pas (même temps de réponse). */
let empreinteLeurre: Promise<string> | null = null;

const nouveauJeton = () => randomBytes(32).toString('base64url');
const hacherJeton = (jeton: string) => createHash('sha256').update(jeton).digest('hex');

// ---------------------------------------------------------------- limites de tentatives

/** Compte les tentatives par clé sur une fenêtre glissante (mémoire du serveur : remis à zéro au redémarrage). */
export class Limiteur {
  private readonly essais = new Map<string, number[]>();
  private readonly maintenant: () => number;

  constructor(maintenant: () => number = Date.now) {
    this.maintenant = maintenant;
  }

  /** Vrai si la tentative est permise (et la compte), faux si la limite est atteinte. */
  autoriser(cle: string, max: number, fenetreMs: number): boolean {
    const t = this.maintenant();
    const liste = (this.essais.get(cle) ?? []).filter((x) => x > t - fenetreMs);
    if (liste.length >= max) {
      this.essais.set(cle, liste);
      return false;
    }
    liste.push(t);
    this.essais.set(cle, liste);
    this.nettoyer(t);
    return true;
  }

  /** Vrai si la clé a déjà `max` tentatives notées dans la fenêtre (sans en compter une de plus). */
  atteinte(cle: string, max: number, fenetreMs: number): boolean {
    const t = this.maintenant();
    const liste = (this.essais.get(cle) ?? []).filter((x) => x > t - fenetreMs);
    if (liste.length) this.essais.set(cle, liste);
    else this.essais.delete(cle);
    return liste.length >= max;
  }

  /** Note une tentative (un échec) pour la clé. */
  noter(cle: string): void {
    const t = this.maintenant();
    const liste = this.essais.get(cle) ?? [];
    liste.push(t);
    this.essais.set(cle, liste);
    this.nettoyer(t);
  }

  oublier(cle: string): void {
    this.essais.delete(cle);
  }

  /** Au-delà de 10 000 clés, oublie celles sans tentative depuis une heure. */
  private nettoyer(t: number): void {
    if (this.essais.size > 10_000) for (const [k, v] of this.essais) if (!v.some((x) => x > t - 3_600_000)) this.essais.delete(k);
  }
}

const MINUTE = 60_000;
/** Mots de passe faux sur un même compte depuis une même adresse IP avant l'attente (15 minutes). */
export const ECHECS_CONNEXION = 8;
/** Demandes « mot de passe oublié » pour une même adresse e-mail depuis une même adresse IP, par heure. */
export const OUBLIS_PAR_ADRESSE = 3;
/** Renvois de l'e-mail de confirmation pour une même adresse e-mail depuis une même adresse IP, par heure. */
export const RENVOIS_PAR_ADRESSE = 3;
const TROP = 'Trop de tentatives : réessayez dans quelques minutes.';

// ---------------------------------------------------------------- service

interface LigneCompte { id: number; pseudo: string; email: string; mot_de_passe: string; email_confirme: boolean; cree_le: Date | string }

const vu = (l: LigneCompte): CompteVu => ({ pseudo: l.pseudo, email: l.email, creeLe: new Date(l.cree_le).toISOString() });

export class Comptes {
  private readonly sql: Sql;
  private readonly expediteur: Expediteur;
  /** Adresse du site, pour les liens des e-mails (https://…, sans / final). */
  private readonly adresse: string;
  readonly limites: Limiteur;

  constructor(sql: Sql, expediteur: Expediteur, adresse: string, limites = new Limiteur()) {
    this.sql = sql;
    this.expediteur = expediteur;
    this.adresse = adresse.replace(/\/+$/, '');
    this.limites = limites;
  }

  /**
   * Crée un compte non confirmé et envoie le lien de confirmation. Renvoie faux si l'e-mail n'a pas pu partir (le
   * compte existe : « Renvoyer l'e-mail » le réessaie).
   */
  async inscrire(entree: { pseudo?: unknown; email?: unknown; motDePasse?: unknown; partie?: unknown }, ip: string): Promise<{ courrielEnvoye: boolean }> {
    const { pseudo, cle: pseudoCle } = lirePseudo(entree.pseudo);
    const { email, cle: emailCle } = lireEmail(entree.email);
    const mdp = lireMotDePasse(entree.motDePasse);
    if (!this.limites.autoriser(`inscription:${ip}`, 5, 60 * MINUTE)) throw new ErreurAcces(429, TROP);
    await this.nettoyer();
    const empreinte = await hacherMotDePasse(mdp);
    let id: number;
    try {
      const [ligne] = await this.sql.requete<{ id: number }>(
        'INSERT INTO comptes (pseudo, pseudo_cle, email, email_cle, mot_de_passe) VALUES ($1, $2, $3, $4, $5) RETURNING id',
        [pseudo, pseudoCle, email, emailCle, empreinte],
      );
      id = ligne!.id;
    } catch (err) {
      if (!estDoublon(err)) throw err;
      const [pris] = await this.sql.requete('SELECT 1 FROM comptes WHERE pseudo_cle = $1', [pseudoCle]);
      throw new ErreurAcces(409, pris ? 'Ce pseudo est déjà pris.' : 'Cette adresse e-mail a déjà un compte. Mot de passe oublié ? Vous pouvez en choisir un nouveau.');
    }
    // Inscription depuis un lien d'invitation : le lien de l'e-mail ramène à la partie (rien n'est gardé dans le navigateur).
    const partie = typeof entree.partie === 'string' && /^[A-Z0-9]{6}$/.test(entree.partie.toUpperCase()) ? entree.partie.toUpperCase() : null;
    return { courrielEnvoye: await this.envoyerConfirmation(id, pseudo, email, partie) };
  }

  /** Lien de confirmation reçu par e-mail : confirme l'adresse et connecte. */
  async confirmer(jeton: unknown): Promise<Connexion> {
    const compte = await this.consommerJeton(jeton, 'confirmation');
    if (!compte) throw new ErreurAcces(400, 'Ce lien de confirmation n\'est plus valable. Connectez-vous pour en recevoir un nouveau.');
    await this.sql.requete('UPDATE comptes SET email_confirme = TRUE WHERE id = $1', [compte.id]);
    return { session: await this.ouvrirSession(compte.id), compte: vu(compte) };
  }

  /** Renvoie le lien de confirmation d'une adresse pas encore confirmée. Ne dit pas si l'adresse a un compte. */
  async renvoyerConfirmation(emailBrut: unknown, ip: string): Promise<void> {
    const { cle } = lireEmail(emailBrut);
    // Comme « mot de passe oublié » : la limite par adresse e-mail ne vaut que pour l'adresse IP qui demande.
    if (!this.limites.autoriser(`renvoi:${ip}`, 10, 60 * MINUTE) || !this.limites.autoriser(`renvoi:${ip}:${cle}`, RENVOIS_PAR_ADRESSE, 60 * MINUTE)) throw new ErreurAcces(429, TROP);
    const [c] = await this.sql.requete<LigneCompte>('SELECT * FROM comptes WHERE email_cle = $1 AND NOT email_confirme', [cle]);
    if (c) await this.envoyerConfirmation(c.id, c.pseudo, c.email);
  }

  /** Connexion par pseudo ou adresse e-mail. */
  async connecter(identifiantBrut: unknown, mdpBrut: unknown, ip: string): Promise<Connexion> {
    const identifiant = String(identifiantBrut ?? '').trim();
    const mdp = typeof mdpBrut === 'string' ? mdpBrut : '';
    if (!identifiant || !mdp) throw new ErreurAcces(400, 'Pseudo (ou e-mail) et mot de passe requis.');
    const cle = identifiant.includes('@') ? identifiant.toLowerCase() : sansAccents(identifiant.normalize('NFC').replace(/\s+/g, ' ')).toLowerCase();
    // Les échecs sur un compte ne bloquent que l'adresse IP qui les fait (couple IP et compte) : un tiers qui tape
    // de mauvais mots de passe ne peut pas empêcher le vrai joueur de se connecter depuis chez lui.
    const echecs = `echecs:${ip}:${cle}`;
    if (!this.limites.autoriser(`connexion:${ip}`, 20, 15 * MINUTE) || this.limites.atteinte(echecs, ECHECS_CONNEXION, 15 * MINUTE)) throw new ErreurAcces(429, TROP);
    const [c] = await this.sql.requete<LigneCompte>(`SELECT * FROM comptes WHERE ${identifiant.includes('@') ? 'email_cle' : 'pseudo_cle'} = $1`, [cle]);
    const bon = c ? await verifierMotDePasse(mdp, c.mot_de_passe) : await verifierMotDePasse(mdp, await (empreinteLeurre ??= hacherMotDePasse('leurre')));
    if (!c || !bon) {
      this.limites.noter(echecs);
      throw new ErreurAcces(401, 'Pseudo, e-mail ou mot de passe incorrect.');
    }
    this.limites.oublier(echecs);
    if (!c.email_confirme) throw new ErreurAcces(403, `Confirmez d'abord votre adresse e-mail : cliquez le lien envoyé à ${c.email}.`, 'email_non_confirme');
    return { session: await this.ouvrirSession(c.id), compte: vu(c) };
  }

  async deconnecter(session: string | null): Promise<void> {
    if (session) await this.sql.requete('DELETE FROM sessions WHERE jeton_hache = $1', [hacherJeton(session)]);
  }

  /** Le compte d'un jeton de session encore valable, ou null. */
  async deSession(session: string | null): Promise<CompteConnecte | null> {
    if (!session) return null;
    const [c] = await this.sql.requete<LigneCompte>(
      `SELECT c.* FROM sessions s JOIN comptes c ON c.id = s.compte_id
       WHERE s.jeton_hache = $1 AND s.expire_le > now() AND c.email_confirme`,
      [hacherJeton(session)],
    );
    return c ? { id: c.id, ...vu(c) } : null;
  }

  /** Mot de passe oublié : envoie un lien pour en choisir un nouveau. Ne dit pas si l'adresse a un compte. */
  async oublie(emailBrut: unknown, ip: string): Promise<void> {
    const { cle } = lireEmail(emailBrut);
    // Comme la connexion : la limite par adresse e-mail ne vaut que pour l'adresse IP qui demande, pour qu'un tiers
    // ne puisse pas épuiser les envois du vrai joueur.
    if (!this.limites.autoriser(`oubli:${ip}`, 10, 60 * MINUTE) || !this.limites.autoriser(`oubli:${ip}:${cle}`, OUBLIS_PAR_ADRESSE, 60 * MINUTE)) throw new ErreurAcces(429, TROP);
    const [c] = await this.sql.requete<LigneCompte>('SELECT * FROM comptes WHERE email_cle = $1', [cle]);
    if (!c) return;
    const jeton = await this.creerJeton(c.id, 'reinitialisation', HEURES_REINITIALISATION);
    await this.envoyer({
      a: c.email,
      sujet: 'ERASER : choisir un nouveau mot de passe',
      texte: `Bonjour ${c.pseudo},\n\nPour choisir un nouveau mot de passe, suivez le lien ci-dessous. Il est valable ${HEURES_REINITIALISATION} heure.\n\nSi vous n'avez rien demandé, ignorez ce message : votre mot de passe ne change pas.`,
      lien: { libelle: 'Choisir un nouveau mot de passe', url: `${this.adresse}/?reinitialiser=${jeton}` },
    });
  }

  /** Lien « mot de passe oublié » : nouveau mot de passe, adresse confirmée, autres sessions fermées, et connexion. */
  async reinitialiser(jeton: unknown, mdpBrut: unknown): Promise<Connexion> {
    const mdp = lireMotDePasse(mdpBrut);
    const compte = await this.consommerJeton(jeton, 'reinitialisation');
    if (!compte) throw new ErreurAcces(400, 'Ce lien n\'est plus valable. Redemandez-en un depuis « Mot de passe oublié ».');
    await this.sql.requete('UPDATE comptes SET mot_de_passe = $2, email_confirme = TRUE WHERE id = $1', [compte.id, await hacherMotDePasse(mdp)]);
    await this.sql.requete('DELETE FROM sessions WHERE compte_id = $1', [compte.id]);
    return { session: await this.ouvrirSession(compte.id), compte: vu(compte) };
  }

  /** Change le mot de passe ; les autres sessions du compte sont fermées, celle-ci reste ouverte. */
  async changerMotDePasse(id: number, ancien: unknown, nouveau: unknown, session: string): Promise<void> {
    const mdp = lireMotDePasse(nouveau);
    await this.exigerMotDePasse(id, ancien);
    await this.sql.requete('UPDATE comptes SET mot_de_passe = $2 WHERE id = $1', [id, await hacherMotDePasse(mdp)]);
    await this.sql.requete('DELETE FROM sessions WHERE compte_id = $1 AND jeton_hache <> $2', [id, hacherJeton(session)]);
  }

  /** Supprime le compte et tout ce qui s'y rattache (sessions, jetons). */
  async supprimer(id: number, mdp: unknown): Promise<void> {
    await this.exigerMotDePasse(id, mdp);
    await this.sql.requete('DELETE FROM comptes WHERE id = $1', [id]);
  }

  // ---------------------------------------------------------------- outils

  private async exigerMotDePasse(id: number, mdp: unknown): Promise<void> {
    if (!this.limites.autoriser(`mdp:${id}`, 8, 15 * MINUTE)) throw new ErreurAcces(429, TROP);
    const [c] = await this.sql.requete<LigneCompte>('SELECT * FROM comptes WHERE id = $1', [id]);
    if (!c || typeof mdp !== 'string' || !(await verifierMotDePasse(mdp, c.mot_de_passe))) throw new ErreurAcces(401, 'Mot de passe incorrect.');
  }

  private async ouvrirSession(id: number): Promise<string> {
    const jeton = nouveauJeton();
    await this.sql.requete(
      `INSERT INTO sessions (jeton_hache, compte_id, expire_le) VALUES ($1, $2, now() + make_interval(days => $3))`,
      [hacherJeton(jeton), id, DUREE_SESSION_JOURS],
    );
    return jeton;
  }

  /** Nouveau jeton d'e-mail ; les jetons précédents du même genre pour ce compte ne valent plus. */
  private async creerJeton(id: number, genre: 'confirmation' | 'reinitialisation', heures: number): Promise<string> {
    const jeton = nouveauJeton();
    await this.sql.requete('DELETE FROM jetons_courriel WHERE compte_id = $1 AND genre = $2', [id, genre]);
    await this.sql.requete(
      `INSERT INTO jetons_courriel (jeton_hache, compte_id, genre, expire_le) VALUES ($1, $2, $3, now() + make_interval(hours => $4))`,
      [hacherJeton(jeton), id, genre, heures],
    );
    return jeton;
  }

  /** Utilise un jeton d'e-mail (une seule fois) et renvoie son compte, ou null s'il n'est pas valable. */
  private async consommerJeton(jeton: unknown, genre: string): Promise<LigneCompte | null> {
    if (typeof jeton !== 'string' || !jeton) return null;
    const [ligne] = await this.sql.requete<{ compte_id: number }>(
      'DELETE FROM jetons_courriel WHERE jeton_hache = $1 AND genre = $2 AND expire_le > now() RETURNING compte_id',
      [hacherJeton(jeton), genre],
    );
    if (!ligne) return null;
    const [c] = await this.sql.requete<LigneCompte>('SELECT * FROM comptes WHERE id = $1', [ligne.compte_id]);
    return c ?? null;
  }

  private async envoyerConfirmation(id: number, pseudo: string, email: string, partie: string | null = null): Promise<boolean> {
    const jeton = await this.creerJeton(id, 'confirmation', HEURES_CONFIRMATION);
    return this.envoyer({
      a: email,
      sujet: 'ERASER : confirmez votre adresse e-mail',
      texte: `Bonjour ${pseudo},\n\nBienvenue dans ERASER. Pour activer votre compte, confirmez votre adresse e-mail en suivant le lien ci-dessous. Il est valable ${HEURES_CONFIRMATION} heures.\n\nSi vous n'avez pas créé de compte, ignorez ce message : sans confirmation, il sera effacé dans ${JOURS_SANS_CONFIRMATION} jours.`,
      lien: { libelle: 'Confirmer mon adresse', url: `${this.adresse}/?confirmer=${jeton}${partie ? `&partie=${partie}` : ''}` },
    });
  }

  /** Envoie un e-mail ; un échec est écrit dans le journal du serveur et renvoie faux. */
  private async envoyer(c: Parameters<Expediteur['envoyer']>[0]): Promise<boolean> {
    try {
      await this.expediteur.envoyer(c);
      return true;
    } catch (err) {
      console.error('E-mail non envoyé :', (err as Error).message);
      return false;
    }
  }

  /** Efface les sessions et jetons expirés et les comptes jamais confirmés depuis 7 jours. */
  private async nettoyer(): Promise<void> {
    await this.sql.requete('DELETE FROM sessions WHERE expire_le < now()');
    await this.sql.requete('DELETE FROM jetons_courriel WHERE expire_le < now()');
    await this.sql.requete('DELETE FROM comptes WHERE NOT email_confirme AND cree_le < now() - make_interval(days => $1)', [JOURS_SANS_CONFIRMATION]);
  }
}
