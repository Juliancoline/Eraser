// La boutique (étape 6, 13/12/2026) : les écus du joueur, les paquets qu'il achète et ceux qu'il a à ouvrir, et
// l'ouverture d'un paquet : il tremble, chauffe et explose, puis ses cartes en sortent une à une (une rare dans un halo
// d'argent, une épique dans des rayons d'or), avec « Nouvelle », « Foil » ou « Full art » sous chacune.
//
// Tout se passe sur le serveur (src/serveur/boutique.ts) : le prix est débité, le tirage fait et les cartes ajoutées à
// la collection du compte ; la page n'envoie que des intentions. Les règles (types de paquets, prix, taux, versions,
// gains) viennent du serveur, qui les lit dans data/paquets.json (défini par Julian dans l'atelier, onglet « Paquets »).

import { MODELES } from '../moteur/cartes.ts';
import type { Version } from '../moteur/collection.ts';
import type { Deck } from '../moteur/types.ts';
import type { BoutiqueVue, PaquetAOuvrir } from '../serveur/boutique.ts';
import { metalPaquet } from '../moteur/paquets.ts';
import type { TypePaquet } from '../moteur/paquets.ts';
import { carteHtml, echapper, ficheModele } from './carte.ts';
import { sessionPerdue } from './compte.ts';
import { iconeDivinite, installerDessins, paquetSvg, PARCHEMIN_CLAIR, piece, svg } from './dessin.ts';
import type { Famille } from './dessin.ts';
import { plaqueBouton } from './ecrans.ts';
import { boutonScene, retourScene } from './scene-menu.ts';
import { collectionChargee, maBoutique, retenirBoutique, retenirCollection } from './ma-collection.ts';
import type { MaCollection } from './ma-collection.ts';
import { reglages } from './options.ts';
import { jouerSonPaquet, paquetQuiExplose } from './paquet.ts';

// ---------------------------------------------------------------- outils

class ErreurBoutique extends Error {}

async function appeler<T>(chemin: string, corps?: unknown): Promise<T> {
  const init: RequestInit = corps === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) };
  const r = await fetch(chemin, init).catch(() => { throw new ErreurBoutique('Le serveur ne répond pas. Réessayez dans un instant.'); });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401) sessionPerdue();
  if (!r.ok) throw new ErreurBoutique(d.erreur ?? `Erreur ${r.status}.`);
  return d as T;
}

const RANGS: Record<string, number> = { Commun: 0, Rare: 1, Épique: 2 };
const CLASSES_TIRAGE = ['commun', 'rare', 'epique'];

/** Le nombre d'écus en toutes lettres : « 1 écu », « 30 écus ». */
export function ecusTexte(n: number, b: BoutiqueVue | null = maBoutique()): string {
  const m = b?.monnaie ?? { singulier: 'écu', pluriel: 'écus' };
  return `${n} ${Math.abs(n) > 1 ? m.pluriel : m.singulier}`;
}

/** La pièce des écus, petite : le même dessin que les PO, sans chiffre. */
const pieceEcu = (classe = 'bq-piece') => svg('0 0 40 40', piece(20, 20, 17, ''), classe);

function dessinPaquet(t: TypePaquet, divinite: Deck | null, nom: string): string {
  installerDessins();
  const famille: Famille = t.divinite && divinite ? divinite : 'universelles';
  return `<div class="bq-paquet-dessin deck-${famille}">${paquetSvg(famille, metalPaquet(t), echapper(nom))}</div>`;
}

const nomType = (t: TypePaquet, divinite: Deck | null, b: BoutiqueVue) =>
  t.divinite && divinite ? (t.nom.includes('divinité') ? t.nom.replace('divinité', b.divinites.find((x) => x.id === divinite)?.nom ?? divinite) : t.nom) : t.nom;

// ---------------------------------------------------------------- état

let rerendreEcran: () => void = () => {};
let divinite: Deck = 'khim_tay';
let message: { texte: string; genre: 'info' | 'erreur' } | null = null;
let occupe = false;

/** Paquet ouvert à l'écran : ses cartes, ce qu'elles sont devenues, et s'il a déjà explosé (pas deux fois). */
interface Ouverture { cle: string; nom: string; famille: Famille; metal: 'parchemin' | 'argent' | 'or'; cartes: { id: string; version: Version | null; nouvelle: boolean }[] }
let ouverture: Ouverture | null = null;
let ouvertureVue = '';
/** Paquet de divinité offert, sans divinité, dont le joueur choisit la divinité avant de l'ouvrir. */
let aChoisir: number | null = null;

/** Le compte change : le paquet ouvert et les messages de la Boutique s'en vont avec lui. */
export function oublierBoutique(): void {
  message = null;
  ouverture = null;
  ouvertureVue = '';
  aChoisir = null;
}

export function entrerBoutique(rerendre: () => void): void {
  rerendreEcran = rerendre;
  message = null;
  ouverture = null;
  aChoisir = null;
}

/** Choix de la divinité d'un paquet de divinité offert, juste avant de l'ouvrir. */
function ecranChoixDivinite(p: PaquetAOuvrir, t: TypePaquet, b: BoutiqueVue): string {
  return `<div class="bq-ouverture bq-choix-divinite" role="dialog" aria-modal="true" aria-labelledby="bq-choix-titre">
    <span class="sur-titre">${p.origine === 'cadeau' ? 'Paquet offert' : 'Paquet à ouvrir'}</span>
    <h2 id="bq-choix-titre">Choisissez la divinité de ce paquet</h2>
    ${dessinPaquet(t, null, t.nom)}
    <p>${echapper(t.description.replace(/,? ?choisie à l'achat/, ''))}</p>
    <div class="bq-divinites grandes" role="group" aria-label="Divinité du paquet">${b.divinites.map((d) =>
      `<button type="button" class="bq-divinite" data-action="bq-ouvrir" data-id="${p.id}" data-deck="${d.id}"${occupe ? ' disabled' : ''}>${iconeDivinite(d.id, undefined, PARCHEMIN_CLAIR)}<span>${echapper(d.nom)}</span></button>`).join('')}</div>
    <p class="meta">Le choix est définitif : les 5 cartes viendront de cette divinité (ses Empereurs compris).</p>
    <div class="actions">${plaqueBouton('Annuler', 'bq-fermer')}</div>
  </div>`;
}

// ---------------------------------------------------------------- écran

/** Les paquets à ouvrir d'un même type (et d'une même divinité) forment une pile : un clic ouvre le premier. */
function pilesAOuvrir(liste: readonly PaquetAOuvrir[]): PaquetAOuvrir[][] {
  const piles = new Map<string, PaquetAOuvrir[]>();
  for (const p of liste) {
    const cle = `${p.type}:${p.divinite ?? ''}`;
    piles.set(cle, [...(piles.get(cle) ?? []), p]);
  }
  return [...piles.values()];
}

const MOTS_VERSION: Record<Version, string> = { normale: '', foil: 'Foil', full_art: 'Full art', full_art_foil: 'Full art foil' };

function ecranOuverture(o: Ouverture, b: BoutiqueVue | null): string {
  const neuf = ouvertureVue !== o.cle && reglages().vitesseAnimations > 0;
  ouvertureVue = o.cle;
  const rangs = o.cartes.map((c) => RANGS[MODELES.get(c.id)?.rarete ?? ''] ?? 0);
  const meilleur = Math.max(0, ...rangs);
  if (neuf) queueMicrotask(() => jouerSonPaquet(meilleur));
  const collection = collectionChargee();
  const cartes = o.cartes.map((c, i) => {
    const m = MODELES.get(c.id);
    if (!m) return '';
    const n = collection?.cartes[c.id]?.normal ?? 0;
    const mention = c.version === null ? 'Déjà au complet'
      : [c.nouvelle ? 'Nouvelle !' : '', MOTS_VERSION[c.version], !c.nouvelle && c.version === 'normale' ? `× ${n}` : ''].filter(Boolean).join(' · ');
    return `<div class="bq-carte" style="--i:${i}">
      <div class="porte-carte${rangs[i] ? ` tirage-${CLASSES_TIRAGE[rangs[i]!]}` : ''}" style="--i:${i}">
        ${carteHtml(ficheModele(m), { action: 'lire-carte', donnees: { modele: m.id }, largeur: '100%', version: c.version ?? undefined })}
      </div>
      <span class="bq-mention${c.nouvelle ? ' nouvelle' : ''}${c.version === null ? ' terne' : ''}">${mention}</span>
    </div>`;
  }).join('');
  const suivants = b?.aOuvrir ?? [];
  const dessin = paquetSvg(o.famille, o.metal, echapper(o.nom));
  // data-uid : un autre paquet ouvert est un nouvel élément (rendu partiel), son explosion et ses cartes rejouent.
  return `<div class="bq-ouverture${neuf ? '' : ' deja-vu'}" data-uid="${echapper(o.cle)}" role="dialog" aria-modal="true" aria-labelledby="bq-ouverture-titre">
    <span class="sur-titre">Paquet ouvert</span>
    <h2 id="bq-ouverture-titre">${echapper(o.nom)}</h2>
    <div class="bq-scene">
      ${neuf ? paquetQuiExplose(dessin, `bq-explose tirage-${CLASSES_TIRAGE[meilleur]}`) : ''}
      <div class="bq-cartes" style="--n:${o.cartes.length}">${cartes}</div>
    </div>
    <p class="meta">Les cartes sont dans votre collection. Cliquez une carte pour la lire en grand.</p>
    <div class="actions">
      ${suivants.length ? plaqueBouton(`Ouvrir le suivant (${suivants.length})`, 'bq-ouvrir', { principal: true, donnees: { id: suivants[0]!.id }, desactive: occupe }) : ''}
      ${plaqueBouton('Fermer', 'bq-fermer', { principal: !suivants.length })}
    </div>
  </div>`;
}

/**
 * La Boutique dans la scène du menu (consignes d'Eliot du 19/12/2026) : à gauche de la couture, les paquets à ouvrir en
 * éventail et « Ouvrir » ; à droite, le solde, les paquets à acheter (prix sur la pièce) et ce que rapporte une partie.
 */
export function sceneBoutique(): string {
  const b = maBoutique();
  if (!b) return `<div class="zb"><div class="zb-g">${retourScene()}<h1 class="zb-titre">Boutique</h1><p class="zb-vide">La boutique se charge…</p></div><div class="zb-d"></div></div>`;
  const piles = pilesAOuvrir(b.aOuvrir);
  const premier = piles[0]?.[0];
  const type = premier ? b.paquets.find((x) => x.id === premier.type) : undefined;
  const total = b.aOuvrir.length;
  const eventail = b.aOuvrir.slice(0, 5).map((x, i, l) => {
    const t = b.paquets.find((y) => y.id === x.type);
    return t ? `<div style="--rot:${(i - (l.length - 1) / 2) * 12}deg">${dessinPaquet(t, x.divinite, x.nom)}</div>` : '';
  }).join('');
  const titre = piles.length === 1 ? (total > 1 ? `${total} ${echapper(premier!.nom.replace(/^Paquet/, 'paquets'))}` : echapper(premier!.nom)) : `${total} paquets`;
  const detail = `${piles.length > 1 ? `${piles.map((l) => `${l.length} × ${echapper(l[0]!.nom)}`).join(' · ')}. ` : ''}${b.aOuvrir.every((x) => x.origine === 'cadeau') ? 'Offerts à votre arrivée. ' : ''}${type?.divinite && !premier?.divinite ? 'Vous choisissez la divinité au moment d\'ouvrir chacun.' : ''}`;
  const gauche = total
    ? `<div class="zb-ev">${eventail}</div><div class="zb-ouv"><div class="zb-k">À ouvrir</div><h2>${titre}</h2><p>${detail}</p>${boutonScene('Ouvrir', 'bq-ouvrir', ` data-id="${premier!.id}"${occupe ? ' disabled' : ''}`, ' zb-grand')}</div>`
    : `<div class="zb-ouv"><div class="zb-k">À ouvrir</div><h2>Aucun paquet</h2><p>Achetez-en à droite avec vos ${echapper(b.monnaie.pluriel)}.</p></div>`;
  const liste = b.paquets.map((t) => {
    const dv = t.divinite ? divinite : null;
    const nom = nomType(t, dv, b);
    const manque = t.prix - b.ecus;
    const choix = t.divinite ? `<span class="zb-div">${b.divinites.map((d) => `<button type="button" data-action="bq-divinite" data-deck="${d.id}" aria-pressed="${d.id === divinite}" title="${echapper(d.nom)}">${iconeDivinite(d.id, undefined, PARCHEMIN_CLAIR)}</button>`).join('')}</span>` : '';
    return `<div class="zb-type${manque > 0 ? ' non' : ''}"><div class="zb-pq">${dessinPaquet(t, dv, nom)}</div><div class="zb-t"><b>${echapper(nom)}</b><span>${echapper(t.description)}</span>${choix}</div><button type="button" class="zb-prix" data-action="bq-acheter" data-paquet="${t.id}"${manque > 0 || occupe ? ' disabled' : ''} title="${manque > 0 ? `Il vous manque ${ecusTexte(manque, b)}` : 'Acheter'}">${pieceEcu()}${t.prix}</button></div>`;
  }).join('');
  const g = b.gains;
  return `<div class="zb"><div class="zb-g">${retourScene()}<h1 class="zb-titre">Boutique</h1>${gauche}</div>
<div class="zb-d"><div class="zb-solde">${pieceEcu()}<b>${b.ecus}</b><small>${echapper(b.ecus > 1 ? b.monnaie.pluriel : b.monnaie.singulier)}</small></div><nav class="zb-liste">${liste}</nav>
<p class="zb-msg${message ? ` ${message.genre}` : ''}" role="status" aria-live="polite">${message ? echapper(message.texte) : ''}</p>
<p class="zb-gains">Victoire <b>${g.victoire}</b> · défaite <b>${g.defaite}</b> · nulle <b>${g.nulle}</b>${g.premiere_victoire_du_jour ? ` · première victoire du jour <b>+${g.premiere_victoire_du_jour}</b>` : ''}</p>
<p class="zb-gains">Contre le même adversaire, ${g.parties_par_adversaire_par_jour} partie${g.parties_par_adversaire_par_jour > 1 ? 's' : ''} récompensée${g.parties_par_adversaire_par_jour > 1 ? 's' : ''} par jour${g.jours_meme_appareil > 0 ? ' ; rien entre deux comptes ouverts sur le même appareil' : ''}.</p></div></div>${ouverture ? ecranOuverture(ouverture, b) : ''}${choixHtml(b)}`;
}

function choixHtml(b: BoutiqueVue | null): string {
  if (aChoisir === null || ouverture || !b) return '';
  const p = b.aOuvrir.find((x) => x.id === aChoisir);
  const t = p ? b.paquets.find((x) => x.id === p.type) : undefined;
  return p && t ? ecranChoixDivinite(p, t, b) : '';
}

// ---------------------------------------------------------------- clics

export function clicBoutique(el: HTMLElement): boolean {
  switch (el.dataset.action) {
    case 'bq-divinite':
      divinite = (el.dataset.deck as Deck) ?? divinite;
      rerendreEcran();
      return true;
    case 'bq-acheter': {
      if (occupe || (el instanceof HTMLButtonElement && el.disabled)) return true;
      const b = maBoutique();
      const t = b?.paquets.find((x) => x.id === el.dataset.paquet);
      if (!b || !t) return true;
      occupe = true;
      message = null;
      rerendreEcran();
      void appeler<BoutiqueVue>('/api/boutique/acheter', { paquet: t.id, ...(t.divinite ? { divinite } : {}) }).then((vue) => {
        retenirBoutique(vue);
        message = { texte: `« ${nomType(t, t.divinite ? divinite : null, vue)} » acheté : il vous attend dans « Vos paquets à ouvrir ».`, genre: 'info' };
      }).catch((err: Error) => { message = { texte: err.message, genre: 'erreur' }; })
        .finally(() => { occupe = false; rerendreEcran(); });
      return true;
    }
    case 'bq-ouvrir': {
      if (occupe) return true;
      const b = maBoutique();
      const p = b?.aOuvrir.find((x) => x.id === Number(el.dataset.id));
      const t = p ? b!.paquets.find((x) => x.id === p.type) : undefined;
      if (!b || !p || !t) return true;
      // Paquet de divinité offert : on choisit d'abord sa divinité.
      const choisie = el.dataset.deck as Deck | undefined;
      if (t.divinite && !p.divinite && !choisie) {
        aChoisir = p.id;
        ouverture = null;
        rerendreEcran();
        return true;
      }
      const dv = p.divinite ?? choisie ?? null;
      aChoisir = null;
      occupe = true;
      message = null;
      rerendreEcran();
      void appeler<{ cartes: Ouverture['cartes']; nom: string; collection: MaCollection; boutique: BoutiqueVue }>('/api/boutique/ouvrir', { id: p.id, ...(choisie ? { divinite: choisie } : {}) }).then((r) => {
        retenirCollection(r.collection);
        retenirBoutique(r.boutique);
        ouverture = { cle: `paquet-${p.id}`, nom: r.nom, famille: t.divinite && dv ? dv : 'universelles', metal: metalPaquet(t), cartes: r.cartes };
      }).catch((err: Error) => { message = { texte: err.message, genre: 'erreur' }; ouverture = null; })
        .finally(() => { occupe = false; rerendreEcran(); });
      return true;
    }
    case 'bq-fermer':
      ouverture = null;
      aChoisir = null;
      rerendreEcran();
      return true;
    default:
      return false;
  }
}

/** Échap ferme le paquet ouvert (main.ts ferme d'abord la loupe, si elle est ouverte). */
export function toucheBoutique(ev: KeyboardEvent): boolean {
  if (ev.key !== 'Escape' || (!ouverture && aChoisir === null)) return false;
  ouverture = null;
  aChoisir = null;
  rerendreEcran();
  return true;
}
