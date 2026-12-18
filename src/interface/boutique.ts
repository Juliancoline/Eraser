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
import { iconeDivinite, iconeRarete, installerDessins, paquetSvg, PARCHEMIN_CLAIR, piece, svg } from './dessin.ts';
import type { Famille } from './dessin.ts';
import { boutonRetour, cadre, plaqueBouton, retourCoin, titreCentre } from './ecrans.ts';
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
const pct = (n: number) => `${String(+n.toFixed(2)).replace('.', ',')} %`;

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

function plaqueAOuvrir(pile: PaquetAOuvrir[], b: BoutiqueVue): string {
  const p = pile[0]!;
  const t = b.paquets.find((x) => x.id === p.type);
  if (!t) return '';
  const offerts = pile.filter((x) => x.origine === 'cadeau').length;
  const origine = offerts === pile.length ? (pile.length > 1 ? 'Offerts' : 'Offert') : offerts ? `${offerts} offert${offerts > 1 ? 's' : ''}` : (pile.length > 1 ? 'Achetés' : 'Acheté');
  return `<li class="bq-a-ouvrir-paquet${pile.length > 1 ? ' pile' : ''}" style="--pile:${Math.min(pile.length, 4) - 1}">
    <button type="button" class="bq-ouvrir" data-action="bq-ouvrir" data-id="${p.id}" aria-label="Ouvrir : ${echapper(p.nom)}${pile.length > 1 ? ` (${pile.length} à ouvrir)` : ''}"${occupe ? ' disabled' : ''}>
      ${dessinPaquet(t, p.divinite, p.nom)}
      ${pile.length > 1 ? `<span class="bq-nombre">× ${pile.length}</span>` : ''}
    </button>
    <span class="bq-a-ouvrir-nom">${echapper(p.nom)}</span>
    <span class="meta">${origine}${t.divinite && !p.divinite ? ' · divinité à choisir' : ''}</span>
  </li>`;
}

function lignesTaux(t: TypePaquet): string {
  const taux = (x: TypePaquet['taux']) => (['Commun', 'Rare', 'Épique'] as const).filter((r) => x[r] > 0)
    .map((r) => `<span class="bq-taux">${iconeRarete(r)}${pct(x[r])}</span>`).join('');
  return `<p class="bq-taux-ligne"><span class="meta">${t.derniere_carte ? `${t.cartes - 1} premières` : 'Chaque carte'}</span>${taux(t.taux)}</p>`
    + (t.derniere_carte ? `<p class="bq-taux-ligne"><span class="meta">Dernière</span>${taux(t.derniere_carte)}</p>` : '');
}

function plaqueType(t: TypePaquet, b: BoutiqueVue): string {
  const dv = t.divinite ? divinite : null;
  const nom = nomType(t, dv, b);
  const manque = t.prix - b.ecus;
  const choix = t.divinite ? `<div class="bq-divinites" role="group" aria-label="Divinité du paquet">${b.divinites.map((d) =>
    `<button type="button" class="bq-divinite" data-action="bq-divinite" data-deck="${d.id}" aria-pressed="${d.id === divinite}" title="${echapper(d.nom)}">${iconeDivinite(d.id, undefined, PARCHEMIN_CLAIR)}<span>${echapper(d.nom)}</span></button>`).join('')}</div>` : '';
  return `<article class="plaque bq-type">
    ${dessinPaquet(t, dv, nom)}
    <div class="bq-type-texte">
      <h3>${echapper(nom)}</h3>
      <p>${echapper(t.description)}</p>
      ${choix}
      ${lignesTaux(t)}
      <div class="bq-achat">
        <span class="bq-prix">${pieceEcu()}${ecusTexte(t.prix, b)}</span>
        ${plaqueBouton('Acheter', 'bq-acheter', { principal: manque <= 0, desactive: manque > 0 || occupe, donnees: { paquet: t.id } })}
      </div>
      ${manque > 0 ? `<p class="meta bq-manque">Il vous manque ${ecusTexte(manque, b)}.</p>` : ''}
    </div>
  </article>`;
}

function sectionGains(b: BoutiqueVue): string {
  const g = b.gains;
  const lignes = [
    `Une victoire en ligne : <b>${ecusTexte(g.victoire, b)}</b>${g.premiere_victoire_du_jour ? `, et <b>${ecusTexte(g.premiere_victoire_du_jour, b)}</b> de plus pour la première victoire du jour` : ''}.`,
    `Une défaite : <b>${ecusTexte(g.defaite, b)}</b> ; une partie nulle : <b>${ecusTexte(g.nulle, b)}</b>.`,
    `Seules les parties en ligne contre un autre joueur, sans bac à sable, d'au moins ${g.tours_minimum} tours, rapportent : ${g.parties_par_jour} par jour au plus (le compte repart à minuit, heure de Paris). « Jouer seul » ne rapporte rien.`,
  ];
  const v = b.versions;
  const versions = v.foil + v.full_art + v.full_art_foil > 0
    ? `<p class="meta">Chaque carte tirée a ${pct(v.foil)} de chances d'être foil, ${pct(v.full_art)} d'être full art et ${pct(v.full_art_foil)} d'être full art foil. Une carte que vous avez déjà au complet vous donne une version qui vous manque (foil, puis full art, puis full art foil).</p>`
    : '';
  return `<section class="plaque bq-gains" aria-labelledby="bq-gains-titre">
    <h2 class="sur-titre" id="bq-gains-titre">Gagner des ${b.monnaie.pluriel}</h2>
    <ul>${lignes.map((l) => `<li>${l}</li>`).join('')}</ul>
    <p class="bq-jour">Aujourd'hui : ${b.jour.parties} / ${g.parties_par_jour} partie${g.parties_par_jour > 1 ? 's' : ''} récompensée${b.jour.parties > 1 ? 's' : ''}${g.premiere_victoire_du_jour ? ` · première victoire du jour ${b.jour.victoire ? 'faite' : `à faire (+${g.premiere_victoire_du_jour})`}` : ''}.</p>
    ${versions}
  </section>`;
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

export function ecranBoutique(): string {
  const b = maBoutique();
  const corps = !b
    ? '<p class="meta bq-vide">La boutique se charge… Si rien ne vient, revenez au menu puis réessayez.</p>'
    : `<section class="plaque bq-solde" aria-label="Vos ${b.monnaie.pluriel}">
        ${pieceEcu('bq-piece grande')}
        <span class="bq-solde-texte"><b>${b.ecus}</b> ${b.ecus > 1 ? b.monnaie.pluriel : b.monnaie.singulier}</span>
      </section>
      <p class="bq-message${message ? ` ${message.genre}` : ''}" role="status" aria-live="polite">${message ? echapper(message.texte) : ''}</p>
      <section class="bq-section" aria-labelledby="bq-a-ouvrir-titre">
        <h2 class="sur-titre" id="bq-a-ouvrir-titre">Vos paquets à ouvrir${b.aOuvrir.length ? ` (${b.aOuvrir.length})` : ''}</h2>
        ${b.aOuvrir.length
          ? `<ul class="bq-a-ouvrir">${pilesAOuvrir(b.aOuvrir).map((pile) => plaqueAOuvrir(pile, b)).join('')}</ul><p class="meta">Cliquez un paquet pour l'ouvrir.</p>`
          : `<p class="meta">Aucun paquet à ouvrir. Achetez-en ci-dessous avec vos ${b.monnaie.pluriel}.</p>`}
      </section>
      <section class="bq-section" aria-labelledby="bq-acheter-titre">
        <h2 class="sur-titre" id="bq-acheter-titre">Acheter des paquets</h2>
        <div class="bq-types">${b.paquets.map((t) => plaqueType(t, b)).join('')}</div>
      </section>
      ${sectionGains(b)}`;
  return cadre('boutique', `<main class="ecran-contenu bq">
    ${titreCentre('Boutique')}
    ${corps}
    <div class="ecran-actions">${boutonRetour()}</div>
  </main>${ouverture ? ecranOuverture(ouverture, b) : ''}${choixHtml(b)}`, { voile: true, retour: ouverture || aChoisir !== null ? '' : retourCoin() });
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
