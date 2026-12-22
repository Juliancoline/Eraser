// La scène du menu (consignes d'Eliot du 19/12/2026, dossier « ERASER-interface ») : un Empereur tiré au hasard,
// coupé en deux par une couture d'or penchée (skewX(-18,3°)), « ERASER » et « Game Card », les cinq plaques du menu, les
// pièces d'or et le losange du compte. Jouer, ses quatre tables (Trouver, Ordinateur, Ami, Seul), Règles, Boutique,
// Mon compte et le tiroir des Options s'ouvrent dans cette même scène : l'Empereur reste et la couture s'anime (CSS,
// menu.css), au lieu de changer de page. Ce fichier rend la scène et ses morceaux communs, et tient l'état des
// animations (porte cliquée, retour) ; le contenu de chaque table est rendu par son module (mise-en-relation.ts,
// ordinateur.ts, ecrans.ts). Les animations ne touchent que transform et opacity, et se jouent à l'envers au retour ;
// elles se coupent avec l'option « Animations » du jeu et la préférence du système.

import { MODELES } from '../moteur/cartes.ts';
import { DECKS_DU_JEU } from '../moteur/decks-depart.ts';
import { tourAffiche } from '../moteur/derive.ts';
import { echapper } from './carte.ts';
import { listeDuChoix, raisonChoix, tousLesChoix } from './choix-deck.ts';
import type { ChoixDeck } from './choix-deck.ts';
import { compteActuel, comptesDisponibles, lienMenuCompte } from './compte.ts';
import { illustrationDe } from './illustrations.ts';
import { boutonAmis } from './amis.ts';
import { nomsDivinites, partsDivinites, styleAnneau } from './couleurs-deck.ts';
import type { ListeDeck } from '../moteur/decks-joueur.ts';
import { maBoutique, partiesEnCours } from './ma-collection.ts';
import type { PartieEnCours } from './ma-collection.ts';
import { animationsPermises } from './options.ts';
import { ILLUSTRATIONS_PORTES } from './tirage-empereurs.ts';

/** Ce que la scène montre par-dessus l'Empereur (rien : le menu principal). */
export type SousEcran = '' | 'options' | 'acces' | 'jouer' | 'regles' | 'boutique' | 'compte' | 'trouver' | 'ordinateur' | 'rejoindre' | 'jouer-seul';

const TABLES: readonly SousEcran[] = ['trouver', 'ordinateur', 'rejoindre', 'jouer-seul'];
export const estTable = (s: SousEcran): boolean => TABLES.includes(s);

// ---------------------------------------------------------------- état des animations

/** Jouer : les portes réagissent au survol une fois la scène posée (la souris a bougé). */
let jouerPret = false;
/** Jouer, au retour d'une table : la porte d'où l'on revient (1 à 4), pour que la scène se referme depuis elle. */
let jouerRevient = 0;
/** La porte cliquée : ses bords et le milieu de sa couture (abscisses de la scène, sur 1600), d'où la table s'ouvre. */
let porte: { i: number; g: number; d: number; c: number } | null = null;
/** Retour de la Collection : le menu qui revient ne doit pas tirer un autre Empereur. */
let garde = false;
/** Le menu tel qu'il était à l'ouverture de la Collection (pour le refermer à l'identique au retour). */
let menuSauve: HTMLElement | null = null;

/** Faut-il garder l'Empereur affiché (retour de la Collection) ? */
export const sceneGardee = (): boolean => garde;

/** Abscisse de la couture d'or à la hauteur y (la scène fait 1600 × 900 ; la couture va de (992, 0) à (694, 900)). */
const xCouture = (y: number) => (1269 - 0.3307 * y).toFixed(1);

/** Bords des quatre portes de Jouer, le long de la couture du haut (mêmes valeurs que --b1, --b2, --b3 de menu.css). */
const BORDS = [-400, 545.05, 896.7, 1248.35, 2000];

/** Abscisse du milieu de la porte i (1 à 4) entre ses bords b (la première et la dernière s'arrêtent au bord de l'écran). */
const milieuPorte = (b: readonly number[], i: number): number =>
  i === 1 ? (b[1]! + 149) / 2 : i === 4 ? (b[3]! - 149 + 1600) / 2 : (b[i - 1]! + b[i]!) / 2;

// ---------------------------------------------------------------- la scène

/**
 * La scène : `empereur` (l'id tiré par tirage-empereurs.ts), `sous` ce qu'elle montre, `contenu` son HTML (tiroir,
 * portes, table…).
 */
export function sceneMenu(o: { empereur: string | null; sous: SousEcran; contenu?: string; version: string }): string {
  const { sous } = o;
  if (!estTable(sous)) tableAffichee = 0;
  const options = sous === 'options';
  // Écrans de compte (connexion, inscription…, deck de départ) : un tiroir comme les Options (22/12/2026).
  const acces = sous === 'acces';
  const ecranOuvert = sous && !options && !acces ? sous : '';
  const m = o.empereur ? MODELES.get(o.empereur) : undefined;
  const image = o.empereur ? illustrationDe(o.empereur) : undefined;
  const fond = image ? ` style="background-image:url('${image}')"` : '';
  const b = maBoutique();
  const aOuvrir = b?.aOuvrir.length ?? 0;
  // Visiteur sans compte (22/12/2026) : « Tutoriel » à la place de « Jouer », à refaire autant qu'il veut ; la Collection
  // et la Boutique sont éteintes et demandent de se connecter.
  const visiteur = comptesDisponibles() && compteActuel() === null;
  const plaques: [string, string, string | null, string][] = visiteur ? [
    ['Tutoriel', 'tutoriel', null, ''],
    ['Collection', 'connexion-requise', null, ''],
    ['Boutique', 'connexion-requise', null, ''],
    ['Règles', 'ecran', 'regles', ''],
    ['Options', 'ecran', 'options', ''],
  ] : [
    ['Jouer', 'ecran', 'jouer', ''],
    ['Collection', 'mes-decks', null, ''],
    ['Boutique', 'ecran', 'boutique', aOuvrir ? `<em aria-label="${aOuvrir} paquet${aOuvrir > 1 ? 's' : ''} à ouvrir">${aOuvrir}</em>` : ''],
    ['Règles', 'ecran', 'regles', ''],
    ['Options', 'ecran', 'options', ''],
  ];
  const parties = partiesEnCours();
  const reprises = parties.length ? `<section class="zm-parties" aria-label="Vos parties en cours">
      <h2>Vos parties en cours</h2>
      <ul>${parties.slice(0, 3).map((p) => `<li><span class="menu-partie-code">${echapper(p.code)}</span>
        <span class="meta">${p.adversaire ? (p.ordinateur ? `contre ${echapper(p.adversaire)}` : `contre <button type="button" class="lien" data-action="profil" data-pseudo="${echapper(p.adversaire)}">${echapper(p.adversaire)}</button>`) : 'en attente'} · ${p.commencee ? `tour ${tourAffiche(p.tour)}` : 'au salon'}</span>
        <button type="button" class="zm-reprendre" data-action="reprendre-partie" data-code="${echapper(p.code)}">Reprendre</button></li>`).join('')}</ul>
    </section>` : '';
  const compte = compteActuel();
  const classes = `zm${options || acces ? ' zm-options' : ''}${acces ? ' zm-acces' : ''}${ecranOuvert ? ` zm-ecran zm-${ecranOuvert}${ecranOuvert === 'jouer' && jouerPret ? ' zj-pret' : ''}${ecranOuvert === 'jouer' && jouerRevient ? ' zj-revient' : ''}${estTable(ecranOuvert) ? ' zm-table' : ''}` : ''}`;
  return `<div class="${classes}"${ecranOuvert === 'jouer' && jouerRevient ? ` data-zxp="${jouerRevient}"` : ''} aria-hidden="false"><div class="zm-scene">
    <div class="zm-moitie zm-vrai"${fond}></div><div class="zm-moitie zm-reflet"${fond}></div><div class="zm-voile"></div>${o.contenu ?? ''}
    <svg class="zm-couture" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="zm-or" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="900"><stop offset="0" stop-color="#F7E2A4"/><stop offset=".5" stop-color="#A9802F"/><stop offset="1" stop-color="#F4DA98"/></linearGradient></defs><line x1="1290" y1="-900" x2="396" y2="1800" stroke="url(#zm-or)" stroke-width="4"/></svg>
    <header class="zm-titre"><h1>ERASER</h1><p class="zm-sous">Game Card</p></header>
    <nav class="zm-menu" aria-label="Menu principal">
      ${plaques.map(([libelle, action, vers, extra], i) => `<button type="button" class="zm-plaque${(options ? i === 4 : i === 0) ? ' on' : ''}${action === 'connexion-requise' ? ' zm-grise' : ''}" data-action="${action}"${vers ? ` data-ecran="${options && i === 4 ? 'menu' : vers}"` : ''}${action === 'connexion-requise' ? ` data-quoi="${libelle}" title="Connectez-vous pour ouvrir la ${libelle}"` : ''} style="--i:${i}"><span>${libelle}</span>${extra}</button>`).join('')}
    </nav>
    ${visiteur ? '<button type="button" class="zm-connexion" data-action="ecran" data-ecran="connexion"><i aria-hidden="true"></i><span>Se connecter</span></button>' : ''}${b ? `<div class="zm-bourse"><i aria-hidden="true"></i>${b.ecus}<small>${echapper(Math.abs(b.ecus) > 1 ? b.monnaie.pluriel : b.monnaie.singulier)}</small></div>` : ''}${compte ? `<button type="button" class="zm-cpt" data-action="ecran" data-ecran="compte" aria-label="Mon compte : ${echapper(compte.pseudo)}" title="Mon compte"><span>${echapper(compte.pseudo.charAt(0).toUpperCase())}</span></button>` : ''}${boutonAmis()}
    ${m ? `<p class="zm-nom">${echapper(m.nom)}</p>` : ''}
    <div class="zm-bas">${reprises}${visiteur ? '' : lienMenuCompte()}<p class="menu-version">Version ${echapper(o.version)}</p></div>
  </div></div>`;
}

/** Le tiroir des Options, qui glisse par-dessus le menu sans le quitter ; `panneau` : les réglages (ecrans.ts). */
export function tiroirOptions(panneau: string): string {
  return `<button type="button" class="zm-hors" data-action="ecran" data-ecran="menu" aria-label="Fermer les options" tabindex="-1"></button><aside class="zm-tiroir" aria-label="Options"><div class="zm-tiroir-contenu"><p class="zm-tiroir-sur">Sans quitter le menu</p><h2>Options</h2>${panneau}</div><button type="button" class="zm-fermer" data-action="ecran" data-ecran="menu" aria-label="Fermer les options"><i></i></button><footer class="zm-tiroir-pied"><p>Enregistré aussitôt, dans ce navigateur.</p>${comptesDisponibles() && compteActuel() ? '<button type="button" class="zm-compte" data-action="ecran" data-ecran="compte">Mon compte ›</button>' : ''}</footer></aside>`;
}

/**
 * Les écrans de compte en tiroir (demande de Julian du 22/12/2026 : « la page de connexion est toujours dans l'ancien
 * design ») : connexion, inscription, e-mail envoyé, mot de passe oublié ou nouveau, confirmation, deck de départ. Le
 * côté droit du menu devient un tiroir d'encre, comme les Options ; l'Empereur et ERASER restent à gauche.
 * `fermer` : l'écran où mènent la croix et un clic à gauche (aucun quand l'écran est imposé).
 */
export function tiroirAcces(o: { sur: string; titre: string; contenu: string; fermer: string | null }): string {
  const vers = o.fermer ? `data-action="ecran" data-ecran="${o.fermer}"` : '';
  return `${o.fermer ? `<button type="button" class="zm-hors" ${vers} aria-label="Fermer" tabindex="-1"></button>` : '<div class="zm-hors"></div>'}<aside class="zm-tiroir zk" aria-label="${echapper(o.titre)}"><div class="zm-tiroir-contenu zk-contenu"><p class="zm-tiroir-sur">${echapper(o.sur)}</p><h2>${echapper(o.titre)}</h2>${o.contenu}</div>${o.fermer ? `<button type="button" class="zm-fermer" ${vers} aria-label="Fermer"><i></i></button>` : ''}</aside>`;
}

/** Bouton à losange d'or des écrans de la scène (Jouer, Boutique, Mon compte). */
export function boutonScene(texte: string, action: string, attributs = '', classes = ''): string {
  return `<button type="button" class="zj-bt${classes}" data-action="${action}"${attributs}><i></i><span>${texte}</span></button>`;
}

/** Bouton « retour » en losange, en haut à gauche de la scène. */
export const retourScene = (attributs = 'data-action="ecran" data-ecran="menu"', libelle = 'Retour au menu') =>
  `<button type="button" class="zj-retour" ${attributs} aria-label="${libelle}"></button>`;

// ---------------------------------------------------------------- Jouer : les quatre portes

const ligneEnCours = (p: PartieEnCours) =>
  `<div><b>${p.ordinateur ? 'Ordinateur' : p.adversaire ? echapper(p.adversaire) : 'En attente'}</b><em>${p.commencee ? `tour ${tourAffiche(p.tour)}` : 'au salon'}</em><button type="button" data-action="reprendre-partie" data-code="${echapper(p.code)}">Reprendre ›</button></div>`;

/** Les parties en cours d'une façon de jouer : « n en cours », qui se déplie (pas de bandeau, consigne d'Eliot). */
function enCoursPorte(liste: PartieEnCours[], extra = ''): string {
  const n = liste.length + (extra ? 1 : 0);
  return n ? `<details class="zj-enc"><summary><i></i>${n} en cours</summary><div class="zj-enc-l">${liste.map(ligneEnCours).join('')}${extra}</div></details>` : '';
}

/**
 * Jouer : quatre portes le long de la couture, chacune son illustration fixe (ILLUSTRATIONS_PORTES : Rotas Qhat,
 * Aldmarad, Rodrygue IV, Leopold De Ponce ; demande de Julian du 21/12/2026). La I, en couleur, se pose en fondu sur
 * l'Empereur du menu, qui se resserre dessous ; les II à IV sont en gris jusqu'au survol.
 */
export function portesJouer(o: { partieLocaleEnCours: boolean; tempsTour: number }): string {
  const parties = partiesEnCours();
  const seul = o.partieLocaleEnCours ? '<div><b>Partie seule</b><em>gardée sur le compte</em><button type="button" data-action="reprendre-local">Reprendre ›</button></div>' : '';
  const portes: [string, string, string, string, string][] = [
    ['I', 'Trouver un adversaire', `Une partie en ligne contre un joueur qui cherche aussi. Chrono de ${o.tempsTour} secondes par tour.`,
      `${boutonScene('Chercher', 'ecran', ' data-ecran="trouver"')}<span class="zj-bientot">Classée · bientôt</span>`, enCoursPorte(parties.filter((p) => !p.ordinateur && p.trouvee))],
    ['II', 'Contre l\'ordinateur', 'Facile, Normal ou Difficile. Vous choisissez votre deck et le sien.',
      boutonScene('Choisir les decks', 'ecran', ' data-ecran="ordinateur"'), enCoursPorte(parties.filter((p) => p.ordinateur))],
    ['III', 'Avec un ami', 'Créez une partie et envoyez le code, ou entrez le sien.',
      boutonScene('Jouer avec un ami', 'ecran', ' data-ecran="rejoindre"'), enCoursPorte(parties.filter((p) => !p.ordinateur && !p.trouvee))],
    ['IV', 'Seul', 'Les deux camps et le bac à sable, pour essayer les cartes. Ou le tutoriel, une partie guidée.',
      `${boutonScene('Jouer seul', 'ecran', ' data-ecran="jouer-seul"')}${boutonScene('Tutoriel', 'tutoriel')}`, enCoursPorte([], seul)],
  ];
  return `<div class="zj">${portes.map(([n, titre, texte, actions, encours], i) => {
    const image = illustrationDe(ILLUSTRATIONS_PORTES[i]!);
    return `<section class="zj-porte zj-p${i + 1}"><div class="zj-im"${image ? ` style="background-image:url('${image}')"` : ''}></div><div class="zj-ct"><div class="zj-n">${n}</div><h2>${titre}</h2><p>${texte}</p><div class="zj-acts">${actions}</div>${encours}</div></section>`;
  }).join('')}<i class="zj-sep zj-s1"></i><i class="zj-sep zj-s2"></i><i class="zj-sep zj-s3"></i>
<div class="zj-haut"></div>${retourScene()}<header class="zj-titre"><h1>Jouer</h1><span>Choisissez une table</span></header></div>`;
}

/** Règles : le livret, posé à droite de la couture. */
export function reglesScene(livret: string): string {
  return `<div class="zr"><i class="zj-sep zr-sep"></i>${retourScene()}<h1 class="zr-titre">Règles du jeu</h1><div class="zr-corps">${livret}</div></div>`;
}

// ---------------------------------------------------------------- les quatre tables

/** Une section de la colonne de droite d'une table, posée sur le fil d'or à la hauteur y (sur 900). */
export function sectionTable(y: number, libelle: string, html: string, principal = false): string {
  return `<section class="zx-s" style="top:calc(${y} * var(--p));left:calc(${xCouture(y)} * var(--p))">${libelle ? `<h2 class="zx-lab${principal ? ' p' : ''}"><i></i>${libelle}</h2>` : ''}${html}</section>`;
}

/** Action d'une table (« Chercher un adversaire › ») ; `leger` : sans fond. */
export function actionTable(texte: string, action: string, o: { attributs?: string; leger?: boolean } = {}): string {
  return `<button type="button" class="zx-act${o.leger ? ' l' : ''}" data-action="${action}"${o.attributs ?? ''}><b>${texte}</b><u aria-hidden="true">›</u></button>`;
}

/**
 * Petit jeton rond de l'Empereur d'un deck ; `gris` : deck qui n'est pas celui choisi. Avec la liste du deck, le jeton
 * est cerclé du camembert de ses divinités (couleurs-deck.ts), pour qu'on voie de quelles couleurs il est.
 */
export function jetonTable(id: string | null | undefined, gris = false, liste?: Pick<ListeDeck, 'cartes' | 'empereur'> | null): string {
  const image = id ? illustrationDe(id) : undefined;
  const jeton = image ? `<span class="zx-jt${gris ? ' gris' : ''}" style="background-image:url('${image}')"></span>` : `<span class="zx-jt hasard${gris ? ' gris' : ''}">?</span>`;
  return liste ? `<span class="zx-ja" style="${styleAnneau(liste)}" title="${echapper(nomsDivinites(partsDivinites(liste)))}">${jeton}</span>` : jeton;
}

/** Une ligne de deck : son Empereur, son nom, ce qui le grise. `libre` : le deck de l'Ordinateur (« Aléatoire » en tête). */
export function ligneDeckTable(choix: ChoixDeck, choisi: boolean, action: string, cle: string, libre = false): string {
  const aleatoire = choix === 'aleatoire';
  const l = aleatoire ? null : listeDuChoix(choix);
  const empereur = l?.empereur ? MODELES.get(l.empereur) : undefined;
  const raison = raisonChoix(choix, libre);
  const nom = aleatoire ? 'Aléatoire' : l?.nom ?? 'Deck inconnu';
  const couleurs = l ? nomsDivinites(partsDivinites(l)) : '';
  const sous = aleatoire ? 'Un des decks du jeu' : raison ? `Grisé : ${raison}` : [couleurs, empereur?.nom].filter(Boolean).join(' · ');
  const etiquette = aleatoire ? '' : choix.startsWith('mien:') ? 'Mes decks' : DECKS_DU_JEU.find((d) => `depart:${d.id}` === choix)?.depart ? 'Départ' : 'Référence';
  return `<button type="button" class="zx-row${choisi ? ' on' : ''}${raison ? ' off' : ''}" data-action="${raison ? 'voir-deck' : action}" data-cle="${cle}" data-deck="${choix}"${raison ? ' disabled' : ''}>${jetonTable(l?.empereur, !choisi, l)}<span class="zx-n"><b>${echapper(nom)}</b><span>${echapper(sous)}</span><em>${etiquette}</em></span></button>`;
}

/** Tous les decks du joueur puis les decks de départ ; `choisi` est marqué. */
export function listeDecksTable(choisi: ChoixDeck | null, action: string, cle: string, libre = false): string {
  const liste = libre ? ['aleatoire', ...tousLesChoix()] : tousLesChoix();
  return liste.map((c) => ligneDeckTable(c, c === choisi, action, cle, libre)).join('');
}

/** Boutons côte à côte (« Amicale », « Classée · bientôt » ; niveaux ; chrono). Sans action : grisé. */
export function segmentsTable(liste: [string, boolean, string | null, string?][]): string {
  return `<div class="zx-seg">${liste.map(([texte, on, action, attributs]) => `<button type="button" class="${on ? 'on' : ''}"${action ? ` data-action="${action}"` : ''}${attributs ?? ''}${action ? '' : ' disabled'}><em>${texte}</em></button>`).join('')}</div>`;
}

/** Les parties en cours d'une table, à reprendre. */
export function enCoursTable(liste: PartieEnCours[], extra = ''): string {
  const n = liste.length + (extra ? 1 : 0);
  if (!n) return '';
  return `<details class="zx-enc"><summary><i></i>${n} partie${n > 1 ? 's' : ''} en cours · reprendre</summary><div class="zx-enc-l">${liste.map(ligneEnCours).join('')}${extra}</div></details>`;
}

/** La dernière table rendue (1 à 4 ; 0 hors des tables), pour savoir si l'Empereur du deck arrive avec la table. */
let tableAffichee = 0;

/**
 * Le cadre d'une table : l'illustration de sa porte (ILLUSTRATIONS_PORTES), le fil d'or, la légende, le titre, la
 * colonne de gauche (`gauche`, sous l'intitulé `intitule`) et la colonne de droite (`droite`, des sectionTable).
 * `empereur` : l'Empereur du deck choisi (demande de Julian du 21/12/2026 : « affiche l'Empereur du deck sélectionné
 * sur l'image au lieu d'un Empereur aléatoire ») ; il se pose en fondu sur l'image de la porte, une fois la table
 * ouverte, puis à chaque changement de deck (`data-uid` : un autre Empereur est un nouvel élément, qui rejoue son
 * fondu). Sans deck (« Aléatoire », spectateur), l'image de la porte reste.
 * `retour` : les attributs du bouton retour (vide : pas de retour, pendant « Adversaire trouvé »).
 */
export function cadreTable(o: { porte: 1 | 2 | 3 | 4; empereur: string | null | undefined; titre: string; legende: [string, string]; retour: string; intitule: string; gauche: string; droite: string }): string {
  const image = illustrationDe(ILLUSTRATIONS_PORTES[o.porte - 1]) ?? '';
  const deck = o.empereur ? illustrationDe(o.empereur) : undefined;
  const arrive = tableAffichee !== o.porte;
  tableAffichee = o.porte;
  if (porte && porte.i !== o.porte) porte = null;
  // Positions de départ (la porte cliquée) et d'arrivée (la place de la porte dans la table), comptées depuis la table.
  const g = porte ? porte.g : 540, d = porte ? porte.d : 1060, c = porte ? porte.c : 800;
  const g1 = BORDS[o.porte - 1]!, d1 = BORDS[o.porte]!, c1 = milieuPorte(BORDS, o.porte);
  const fond = image ? ` style="background-image:url('${image}')"` : '';
  const imDeck = deck ? `<div class="zx-im zx-imd${arrive ? ' zx-imd-arrive' : ''}" data-uid="zx-imd-${o.empereur}" style="background-image:url('${deck}')"></div>` : '';
  return `<div class="zx${porte ? '' : ' zx-direct'}" style="--g0:${g - 540};--d0:${d - 1060};--c0:${c - 800};--g1:${g1 - 540};--d1:${d1 - 1060};--c1:${c1 - 800}"><div class="zx-pan"><div class="zx-im"${fond}></div>${imDeck}</div><div class="zx-anim" aria-hidden="true"><div class="zx-ai"${fond}></div><i class="zx-ag"></i><i class="zx-cg"></i><i class="zx-cd"></i></div><i class="zx-fil"></i>
<div class="zx-cap"><span>${o.legende[0]}</span><p>${o.legende[1]}</p></div>
<button type="button" class="zj-retour" ${o.retour} data-zx-retour="1" aria-label="Retour"${o.retour ? '' : ' hidden'}></button><h1 class="zx-h1">${o.titre}</h1>
<h2 class="zx-gk">${o.intitule}</h2><div class="zx-g"><div class="zx-in">${o.gauche}</div></div><div class="zx-d">${o.droite}</div></div>`;
}

// ---------------------------------------------------------------- animations (clics, une seule fois)

/**
 * Le menu qui se fend en deux le long de la couture (ouverture de la Collection), ou qui se referme (retour). Deux
 * copies de la page, coupées de part et d'autre de la couture, s'écartent ou se rejoignent par-dessus l'écran.
 */
function fendre(menu: HTMLElement, ouvre: boolean): HTMLElement {
  const o = document.createElement('div');
  o.className = 'zm-ouverture';
  const moitie = (cote: 'g' | 'd') => {
    const d = document.createElement('div');
    d.className = `zm-moitie-ouv ${cote}`;
    const n = document.createElement('div');
    n.className = 'zm-clip';
    const x = menu.cloneNode(true) as HTMLElement;
    x.removeAttribute('id');
    if (cote === 'd') x.querySelectorAll('.zm-couture').forEach((e) => e.remove());
    n.append(x);
    d.append(n);
    o.append(d);
    return d;
  };
  const g = moitie('g');
  const d = moitie('d');
  document.body.append(o);
  // La couture, lue sur la scène copiée, qui peut laisser des bandes autour d'elle : de (992, 0) à (694, 900) sur
  // 1600 × 900, prolongée jusqu'au haut et au bas de la fenêtre.
  const l = o.clientWidth, h = o.clientHeight;
  const r = g.querySelector('.zm-scene')?.getBoundingClientRect();
  const k = r ? r.width / 1600 : l / 1600;
  const xa = (r?.left ?? 0) + 992 * k, ya = r?.top ?? 0, pente = 298 / 900;
  const x0 = xa + pente * ya, x1 = xa - pente * (h - ya);
  (g.firstElementChild as HTMLElement).style.clipPath = `polygon(0 0,${x0 + 4}px 0,${x1 + 4}px 100%,0 100%)`;
  (d.firstElementChild as HTMLElement).style.clipPath = `polygon(${x0}px 0,100% 0,100% 100%,${x1}px 100%)`;
  // Chaque moitié sort entièrement de la fenêtre (au moins les 66 % et 60 % de la largeur d'origine).
  const a = [{ transform: 'none' }, { transform: `translateX(${-Math.max(0.66 * l, x0 + 12)}px)` }];
  const b = [{ transform: 'none' }, { transform: `translateX(${Math.max(0.6 * l, l - x1 + 12)}px)` }];
  if (!ouvre) { a.reverse(); b.reverse(); }
  const temps: KeyframeAnimationOptions = { duration: 820, delay: ouvre ? 140 : 0, easing: 'cubic-bezier(.72,0,.22,1)', fill: 'both' };
  g.animate(a, temps);
  const fin = d.animate(b, temps);
  if (ouvre) fin.finished.then(() => o.remove(), () => o.remove());
  return o;
}

/** Laisse passer le clic d'origine une fois l'animation jouée (il revient avec la marque data-z-ok). */
function rejouer(el: HTMLElement, delai: number): void {
  setTimeout(() => {
    el.dataset.zOk = '1';
    el.click();
    delete el.dataset.zOk;
  }, delai);
}

let installee = false;

/** Écoute les clics et les touches de la scène (une fois, au démarrage) ; `racine` : l'élément #app. */
export function installerSceneMenu(racine: HTMLElement): void {
  if (installee || typeof document === 'undefined') return;
  installee = true;

  // Jouer : les portes ne réagissent au survol qu'une fois la scène posée et la souris en mouvement.
  addEventListener('mousemove', (ev) => {
    if (jouerPret || Math.abs(ev.movementX) + Math.abs(ev.movementY) < 3) return;
    const z = document.querySelector<HTMLElement>('.zm-jouer');
    const ct = z?.querySelector<HTMLElement>('.zj-ct');
    if (z && ct && Number(getComputedStyle(ct).opacity) > 0.9) {
      jouerPret = true;
      z.classList.add('zj-pret');
    }
  });

  document.addEventListener('keydown', (ev) => {
    const fermer = document.querySelector<HTMLElement>('.zm-options .zm-fermer');
    if (ev.key === 'Escape' && fermer) { ev.preventDefault(); fermer.click(); }
  });

  document.addEventListener('click', (ev) => {
    const t = ev.target as HTMLElement | null;
    if (!t?.closest) return;
    const anime = animationsPermises();

    // Jouer depuis le menu : la scène repart de zéro.
    if (t.closest('.zm-plaque[data-ecran="jouer"]')) { jouerPret = false; jouerRevient = 0; porte = null; }

    // Une porte de Jouer : la table s'ouvre depuis elle (bords lus sur la scène, où ils s'animent).
    const p = t.closest<HTMLElement>('.zj [data-ecran="trouver"], .zj [data-ecran="ordinateur"], .zj [data-ecran="rejoindre"], .zj [data-ecran="jouer-seul"]');
    if (p && !p.dataset.zOk) {
      const z = p.closest<HTMLElement>('.zm')!;
      const s = z.querySelector<HTMLElement>('.zm-scene')!;
      const cs = getComputedStyle(s);
      const b = [-400, +cs.getPropertyValue('--b1') || BORDS[1]!, +cs.getPropertyValue('--b2') || BORDS[2]!, +cs.getPropertyValue('--b3') || BORDS[3]!, 2000];
      const i = Number(/zj-p(\d)/.exec(p.closest('.zj-porte')?.className ?? '')?.[1] ?? 1);
      porte = { i, g: b[i - 1]!, d: b[i]!, c: milieuPorte(b, i) };
      jouerRevient = 0;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      if (!anime) { rejouer(p, 0); return; }
      z.dataset.zxp = String(i);
      z.classList.add('zx-part');
      rejouer(p, 300);
      return;
    }

    // Retour d'une table vers Jouer : la table se referme sur sa porte.
    const r = t.closest<HTMLElement>('.zm-table [data-zx-retour]');
    if (r && !r.dataset.zOk) {
      const z = r.closest<HTMLElement>('.zm')!;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      jouerRevient = porte ? porte.i : 0;
      if (!anime) { rejouer(r, 0); return; }
      if (z.classList.contains('zm-ferme')) return;
      z.classList.add('zm-ferme');
      setTimeout(() => {
        r.dataset.zOk = '1';
        r.click();
        delete r.dataset.zOk;
        // Jouer revient d'un coup, sans rejouer son entrée : la table refermée s'est posée exactement sur sa porte.
        for (const sc of document.querySelectorAll<HTMLElement>('.zm-jouer .zm-scene, .zm-jouer .zm-vrai, .zm-jouer .zm-reflet')) {
          sc.style.transition = 'none';
          if (sc.classList.contains('zm-scene')) sc.style.animation = 'none';
          requestAnimationFrame(() => requestAnimationFrame(() => { sc.style.transition = ''; sc.style.animation = ''; }));
        }
      }, 900);
      return;
    }

    // Retour au menu depuis Jouer, Règles, Boutique ou Mon compte : l'écran se referme d'abord.
    const x = t.closest<HTMLElement>('.zm-ecran [data-ecran="menu"]');
    if (x && !x.dataset.zOk) {
      const z = x.closest<HTMLElement>('.zm')!;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      if (!anime) { rejouer(x, 0); return; }
      if (z.classList.contains('zm-ferme')) return;
      z.classList.add('zm-ferme');
      rejouer(x, z.classList.contains('zm-compte') ? 400 : 760);
      return;
    }

    if (!anime) return;
    const ecran = racine.firstElementChild as HTMLElement | null;
    if (!ecran) return;

    // La Collection : le menu se fend le long de la couture.
    if (t.closest('.zm-plaque[data-action="mes-decks"]') && ecran.querySelector('.zm-scene') && !ecran.querySelector('.zm-options')) {
      menuSauve = ecran.cloneNode(true) as HTMLElement;
      fendre(ecran, true);
      return;
    }
    const retourCollection = t.closest<HTMLElement>('.md-editeur .ecran-coin-retour[data-ecran="menu"]');
    if (retourCollection && !retourCollection.dataset.zOk && menuSauve) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      if (document.querySelector('.zm-ouverture')) return;
      const o = fendre(menuSauve, false);
      setTimeout(() => {
        document.documentElement.classList.add('z-calme');
        garde = true;
        retourCollection.dataset.zOk = '1';
        retourCollection.click();
        delete retourCollection.dataset.zOk;
        garde = false;
        requestAnimationFrame(() => requestAnimationFrame(() => {
          o.remove();
          setTimeout(() => document.documentElement.classList.remove('z-calme'), 400);
        }));
      }, 840);
      return;
    }

    // Le tiroir des Options se referme avant de rendre le menu.
    const fermeTiroir = t.closest<HTMLElement>('.zm-options [data-ecran="menu"]');
    if (fermeTiroir && !fermeTiroir.dataset.zOk) {
      const tiroir = ecran.querySelector<HTMLElement>('.zm-tiroir');
      if (!tiroir) return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      if (tiroir.classList.contains('zm-ferme')) return;
      tiroir.classList.add('zm-ferme');
      ecran.querySelector('.zm-hors')?.classList.add('zm-ferme');
      rejouer(fermeTiroir, 300);
    }
  }, true);
}
