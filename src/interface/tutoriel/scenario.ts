// Tutoriel, première version (21/12/2026, demande de Julian : « Sur un artefact spécial, travaille sur une première
// version du tuto. Avec d'abord des cartes basiques, etc. Le tuto doit représenter la partie complète et montrer les
// différents aspects du jeu. On le validera avant de le mettre sur le jeu »).
//
// Le scénario, sans écran : les deux decks (dans l'ordre, sans mélange : on sait ce que chacun piochera), puis les
// étapes. Une étape explique (bouton « Continuer »), ou attend un coup précis du joueur, ou fait jouer l'adversaire.
// Après les étapes guidées, la partie continue librement : l'adversaire est joué par l'IA des simulations, et le guide
// ne fait plus que réagir (leurre éliminé, victoire). Les cartes et les cases sont désignées par leur modèle et leurs
// coordonnées du moteur (x de 0 à 7, y de 0 à 8, le joueur 0 en bas) ; resoudre() en tire l'action exacte.
// tests/tutoriel.test.ts joue toutes les étapes avec le vrai moteur.

import { MODELES } from '../../moteur/cartes.ts';
import type { Action, Case, Deck, DeckConstruit, Etat, IdJoueur, OptionDecision, OptionsRegles } from '../../moteur/types.ts';

export const GRAINE_TUTORIEL = 20261221;

/** Le deck du joueur : la main de départ (4 cartes), puis une carte par tour, dans cet ordre. */
const DECK_JOUEUR = [
  // Main de départ.
  'universelles-marche-aux-armes', 'universelles-mercenaire', 'universelles-chevalier', 'universelles-archer',
  // Pioches des tours guidés.
  'filitus-guerrier', 'universelles-bandages-de-campagne', 'universelles-mercenaire', 'universelles-mage', 'universelles-mercenaire',
  // La suite, pour finir la partie librement ; assez longue pour ne pas se vider (pas de fatigue).
  'universelles-chevalier', 'filitus-benediction', 'universelles-mercenaire', 'filitus-chevalier', 'universelles-archer',
  'universelles-porte-etendard', 'filitus-guerrier', 'universelles-bandages-de-campagne', 'universelles-chevalier',
  'universelles-mage', 'filitus-chevalier', 'universelles-archer', 'universelles-mercenaire', 'filitus-guerrier',
  'universelles-chevalier', 'universelles-mage', 'universelles-archer', 'universelles-mercenaire', 'universelles-chevalier',
  'universelles-archer', 'universelles-mage',
  ...Array.from({ length: 3 }, () => ['universelles-chevalier', 'universelles-mercenaire', 'universelles-archer', 'universelles-mage', 'universelles-bandages-de-campagne']).flat(),
];

/**
 * Le deck de l'adversaire, le Culte de la peste (Héra). Faible (22/12/2026, demande de Julian : la fin du tutoriel
 * était trop longue, trop de pions adverses à percer) : des pions à 1 faveur, et il n'en pose qu'un par tour
 * (PIONS_ADVERSES_PAR_TOUR), et dans la partie libre il ne pioche qu'une carte de pion sur deux. Assez long pour ne jamais se vider pendant la partie : il ne doit pas mourir de fatigue,
 * c'est au joueur d'aller chercher son Empereur.
 */
const DECK_ADVERSAIRE = [
  // Main de départ.
  'hera-champ-pestifere', 'hera-repandeur-de-peste', 'hera-guerrier', 'hera-saignee',
  // Pioches des tours guidés (le premier Fidèle d'Héra est posé au troisième tour).
  'hera-archer', 'hera-archer', 'hera-archer',
  // La partie libre.
  ...Array.from({ length: 6 }, () => ['hera-archer', 'hera-champ-pestifere', 'hera-guerrier', 'hera-saignee', 'hera-repandeur-de-peste', 'hera-champ-pestifere']).flat(),
];

/** Partie libre : l'adversaire pose au plus ce nombre de pions par tour (essoufflé). */
export const PIONS_ADVERSES_PAR_TOUR = 1;

export const EMPEREUR_JOUEUR = 'empereur-filitus-vie-eternelle';
export const EMPEREUR_ADVERSAIRE = 'empereur-hastur-la-perpetuation-l-extinction';
export const NOM_ADVERSAIRE = 'Le Culte de la peste';

export const DECKS_TUTORIEL: [DeckConstruit, DeckConstruit] = [
  { cartes: DECK_JOUEUR, divinite: 'filitus', empereur: EMPEREUR_JOUEUR, nom: 'La Garde du tutoriel', libre: true, ordonne: true },
  { cartes: DECK_ADVERSAIRE, divinite: 'hera', empereur: EMPEREUR_ADVERSAIRE, nom: NOM_ADVERSAIRE, libre: true, ordonne: true },
];

/** Règles du jeu, sauf la main de départ (4 cartes au lieu de 7, pour commencer simplement) ; le joueur commence. */
export const OPTIONS_TUTORIEL: Partial<OptionsRegles> = { premierJoueur: 0, cartesDepart: 4, decksConstruits: DECKS_TUTORIEL };

// ---------------------------------------------------------------- références

/** Un pion désigné par son modèle (le n-ième de ce joueur), un Empereur, ou un bâtiment. */
export type Ref =
  | { pion: string; joueur?: IdJoueur; n?: number }
  | { empereur: 'vrai' | 'faux'; joueur: IdJoueur }
  | { batiment: string; joueur?: IdJoueur };

/** Ce que l'étape attend (du joueur ou du script de l'adversaire). */
export type Coup =
  | { type: 'placer_empereurs'; vrai: Case; faux: Case }
  | { type: 'mulligan' }
  | { type: 'jouer_carte'; carte: string; case?: Case; colonne?: number }
  | { type: 'deplacer'; pion: Ref; vers: Case }
  | { type: 'attaquer'; pion: Ref; cible: Ref }
  | { type: 'activer'; source: Ref; capacite?: number; choix?: Choix }
  | { type: 'choisir'; choix: Choix }
  | { type: 'ameliorer'; batiment: Ref }
  | { type: 'passer' };

/** Une option d'un choix : un pion (ou Empereur), une case, une divinité. */
export type Choix = { cible: Ref } | { case: Case } | { deck: Deck };

/** Ce que le guide montre pendant une explication : un élément de la page, un pion, une case, un emplacement. */
export type Montrer =
  | { element: string }
  | { ref: Ref }
  | { case: Case }
  | { emplacement: { joueur: IdJoueur; colonne: number } }
  | { carte: string };

export interface Etape {
  /** Titre du chapitre que cette étape ouvre. */
  chapitre?: string;
  titre?: string;
  /** Texte de la bulle (HTML écrit ici, jamais des données). */
  texte: string;
  /** Le coup attendu du joueur ; sans lui ni adversaire, la bulle a un bouton « Continuer ». */
  attendu?: Coup;
  /** Les coups de l'adversaire, joués l'un après l'autre au début de l'étape, qui passe ensuite d'elle-même. */
  adversaire?: Coup[];
  montrer?: Montrer;
  /** Le guide se tait : la partie est libre jusqu'à la fin (l'adversaire est joué par l'IA). */
  libre?: true;
}

// ---------------------------------------------------------------- les étapes

const C = (x: number, y: number): Case => ({ x, y });
const MOI = 0 as IdJoueur;
const LUI = 1 as IdJoueur;
const guerrier: Ref = { pion: 'universelles-mercenaire', joueur: MOI };
const chevalier: Ref = { pion: 'universelles-chevalier', joueur: MOI };
const archer: Ref = { pion: 'universelles-archer', joueur: MOI };
const soldat: Ref = { pion: 'filitus-guerrier', joueur: MOI };
const marche: Ref = { batiment: 'universelles-marche-aux-armes', joueur: MOI };
const repandeur: Ref = { pion: 'hera-repandeur-de-peste', joueur: LUI };
const zaldry: Ref = { pion: 'hera-guerrier', joueur: LUI };

export const ETAPES: Etape[] = [
  {
    chapitre: 'Bienvenue', titre: 'Bienvenue dans ERASER',
    texte: `ERASER se joue à deux. Chacun arrive avec son <b>deck</b> de 40 cartes et son <b>Empereur</b>, puis bâtit son armée en piochant au fil de la partie.
      <br><br>Une seule règle pour gagner : <b>éliminer le vrai Empereur adverse</b>, caché parmi un leurre.
      <br><br>Vous allez jouer une partie entière contre le Culte de la peste, des cartes les plus simples jusqu'à la victoire.`,
  },
  {
    titre: 'Le champ de bataille',
    texte: `8 colonnes, 9 rangées. Vous êtes en bas, l'adversaire en haut.
      <br><br>Vos deux premières rangées sont votre <b>zone de déploiement</b> : c'est là que vos pions entrent en jeu. Derrière chaque camp, 8 emplacements accueillent les <b>bâtiments</b>.
      <br><br>Sur les côtés, chaque joueur a sa colonne : ses ressources, son deck, sa main, son cimetière et ses pions en jeu.`,
    montrer: { element: '.cote-joueur[data-joueur="0"]' },
  },
  {
    chapitre: 'Les Empereurs', titre: 'Le vrai et le leurre',
    texte: `Vous avez deux Empereurs, identiques en tout : le <b>vrai</b>, et un <b>Faux-Empereur</b> qui sert de leurre. Vous seul savez lequel est lequel.
      <br><br>Cliquez la case dorée pour y placer votre <b>vrai</b> Empereur, puis la seconde pour le leurre.`,
    attendu: { type: 'placer_empereurs', vrai: C(2, 0), faux: C(5, 0) },
  },
  {
    titre: 'Le vrai et le leurre',
    texte: `Sur vos jetons, l'<b>étoile</b> marque le vrai Empereur, le <b>masque</b> le leurre. L'adversaire, lui, voit deux Empereurs identiques.
      <br><br>Éliminer le leurre ne change rien. Éliminer le vrai fait gagner la partie. Les Empereurs sont aussi des pions : ils se déplacent et attaquent.`,
    montrer: { ref: { empereur: 'vrai', joueur: MOI } },
  },
  {
    titre: 'Le vrai et le leurre',
    texte: 'L\'adversaire place les siens. Pour vous, ils se ressembleront : impossible de savoir lequel est le vrai.',
    adversaire: [{ type: 'placer_empereurs', vrai: C(5, 8), faux: C(3, 8) }],
  },
  {
    chapitre: 'La main de départ', titre: 'Garder ou remplacer',
    texte: `Voici votre main de départ : 7 cartes en vraie partie, 4 ici pour commencer simplement.
      <br><br>Vous pouvez remplacer une fois celles qui ne vous plaisent pas : un clic les marque, elles retournent dans le deck et vous en piochez autant.
      <br><br>Celle-ci est bonne : cliquez <b>« Garder ma main »</b>.`,
    attendu: { type: 'mulligan' },
  },
  {
    titre: 'La partie commence',
    texte: 'L\'adversaire garde sa main. Vous jouez en premier.',
    adversaire: [{ type: 'mulligan' }],
  },
  {
    chapitre: 'Premier tour', titre: 'Les ressources',
    texte: `Au début de chacun de vos tours, vous gagnez <b>1 Pièce d'Or</b> (PO) et <b>1 faveur</b> de la divinité de votre Empereur : ici Filitus, la sphère verte.
      <br><br>Les PO paient les bâtiments et les cartes universelles ; les faveurs paient les cartes de leur divinité. Ce que vous ne dépensez pas se garde.`,
    montrer: { element: '.cote-joueur[data-joueur="0"] .ressources' },
  },
  {
    titre: 'La pioche',
    texte: `Puis vous piochez la carte du dessus de votre deck, toute seule.
      <br><br>Les cartes que vous pouvez jouer sont <b>entourées d'or</b>. Le Soldat Haut-Homme que vous venez de piocher coûte 3 faveurs de Filitus : il faudra patienter.
      <br><br>Un <b>clic droit</b> sur une carte la montre en grand, avec son histoire.`,
    montrer: { carte: 'filitus-guerrier' },
  },
  {
    titre: 'Un premier bâtiment',
    texte: `Commençons par l'économie. Le <b>Marché ambulant</b> est un bâtiment : il coûte 1 PO et vous rapportera des PO au début de chaque tour.
      <br><br>Glissez-le sur l'emplacement doré, derrière votre camp. Ou bien cliquez la carte : elle s'ouvre en grand ; « Poser ce bâtiment », puis l'emplacement.`,
    attendu: { type: 'jouer_carte', carte: 'universelles-marche-aux-armes', colonne: 3 },
  },
  {
    titre: 'Fin du tour',
    texte: 'Vous n\'avez plus rien à dépenser. Finissez votre tour avec le bouton en bas à droite (ou la touche Espace).',
    attendu: { type: 'passer' },
  },
  {
    titre: 'Tour de l\'adversaire',
    texte: 'L\'adversaire pose lui aussi un bâtiment : le Champ pestiféré, qui lui rapporte des faveurs d\'Héra, la divinité de la peste.',
    adversaire: [{ type: 'jouer_carte', carte: 'hera-champ-pestifere', colonne: 4 }, { type: 'passer' }],
  },
  {
    chapitre: 'Pions et déplacements', titre: 'Votre deuxième tour',
    texte: `+1 PO, +1 faveur, et +1 PO de votre Marché ambulant : vous avez 2 PO. De quoi lever une petite armée.
      <br><br>Le <b>Guerrier</b> est un pion : <b>4 d'attaque</b> (ATK, à gauche) et <b>3 points de vie</b> (PV, à droite). Il coûte 1 PO.
      <br><br>Posez-le sur la case dorée de votre zone de déploiement : glissez la carte, ou cliquez-la, puis « Poser ce pion » et la case.`,
    attendu: { type: 'jouer_carte', carte: 'universelles-mercenaire', case: C(3, 1) },
  },
  {
    titre: 'Se déplacer',
    texte: `Un pion posé peut bouger tout de suite. Sur sa carte, la grille <b>« Déplacement »</b> montre comment : le Guerrier va jusqu'à 2 cases en ligne droite, en avant, en arrière ou sur les côtés.
      <br><br>Glissez-le sur la case dorée (ou cliquez-le, puis la case).`,
    attendu: { type: 'deplacer', pion: guerrier, vers: C(3, 3) },
  },
  {
    titre: 'Trois déplacements par tour',
    texte: `Chaque tour, vous déplacez <b>jusqu'à 3 pions</b>, Empereurs compris, une fois chacun. Les losanges en haut de l'écran comptent ceux qu'il vous reste.
      <br><br>Un pion ne traverse pas les autres et ne finit pas sur une case occupée.`,
    montrer: { element: '.deplacements-tour' },
  },
  {
    titre: 'Le Chevalier',
    texte: 'Le <b>Chevalier</b> frappe moins fort (2 ATK) mais encaisse mieux (4 PV) et va plus loin : 3 cases. Posez-le.',
    attendu: { type: 'jouer_carte', carte: 'universelles-chevalier', case: C(4, 1) },
  },
  {
    titre: 'Le Chevalier',
    texte: 'Envoyez-le au milieu du plateau.',
    attendu: { type: 'deplacer', pion: chevalier, vers: C(4, 4) },
  },
  {
    titre: 'Fin du tour',
    texte: 'Finissez votre tour.',
    attendu: { type: 'passer' },
  },
  {
    titre: 'Tour de l\'adversaire',
    texte: 'L\'adversaire répond : son Répandeur de peste fonce sur votre Chevalier…',
    adversaire: [
      { type: 'jouer_carte', carte: 'hera-repandeur-de-peste', case: C(4, 7) },
      { type: 'deplacer', pion: repandeur, vers: C(4, 5) },
      { type: 'attaquer', pion: repandeur, cible: chevalier },
      { type: 'jouer_carte', carte: 'hera-guerrier', case: C(3, 7) },
      { type: 'activer', source: { batiment: 'hera-champ-pestifere', joueur: LUI }, choix: { case: C(5, 4) } },
      { type: 'passer' },
    ],
  },
  {
    chapitre: 'Le combat', titre: 'Les dégâts',
    texte: `Une attaque inflige autant de dégâts que l'ATK de l'attaquant : votre Chevalier a perdu 2 PV.
      <br><br>Son chiffre de vie passe en <b>rouge</b> quand il est blessé (en <b>vert</b> quand il dépasse celui de sa carte). À 0 PV, un pion est éliminé et part au cimetière.`,
    montrer: { ref: chevalier },
  },
  {
    titre: 'Une case infectée',
    texte: `Le Champ pestiféré a aussi <b>infecté</b> une case. Un pion qui y entre perd 1 PV, et y rester lui coûte davantage à chaque fin de tour. Seuls les pions Corrompus, comme ceux d'Héra, n'en souffrent pas.
      <br><br>Évitez-la.`,
    montrer: { case: C(5, 4) },
  },
  {
    titre: 'Attaquer',
    texte: `À vous de frapper. Le Répandeur de peste a 4 PV, votre Guerrier 4 ATK : un coup suffit.
      <br><br>Sa grille <b>« Portée »</b> dit qu'il frappe à 1 case : il doit être juste à côté. Approchez-le.`,
    attendu: { type: 'deplacer', pion: guerrier, vers: C(3, 5) },
  },
  {
    titre: 'Attaquer',
    texte: `Attaquez : glissez votre Guerrier sur le Répandeur, ou cliquez-le puis la cible cerclée de rouge.
      <br><br>Au survol, le jeu annonce les dégâts avant le coup.`,
    attendu: { type: 'attaquer', pion: guerrier, cible: repandeur },
  },
  {
    titre: 'Une carte de divinité',
    texte: `Éliminé ! Un pion qui a attaqué ne se déplace plus de ce tour.
      <br><br>Vous avez maintenant 3 faveurs de Filitus : le <b>Soldat Haut-Homme</b> est jouable. Il a le mot-clé <b>Bouclier</b> : les premiers dégâts qu'il subit sont annulés. Survolez un mot-clé pour lire sa règle.
      <br><br>Posez-le.`,
    attendu: { type: 'jouer_carte', carte: 'filitus-guerrier', case: C(4, 1) },
  },
  {
    titre: 'Le tir',
    texte: `Dernier achat : l'<b>Archer</b>, 1 PO. Il attaque de loin, de 2 à 4 cases en ligne droite. Le premier pion sur la ligne arrête son tir.
      <br><br>Posez-le.`,
    attendu: { type: 'jouer_carte', carte: 'universelles-archer', case: C(3, 1) },
  },
  {
    titre: 'Fin du tour',
    texte: 'Finissez votre tour.',
    attendu: { type: 'passer' },
  },
  {
    titre: 'Tour de l\'adversaire',
    texte: 'Le Zal\'Dry corrompu venge son allié… et l\'adversaire lance un sort, Saignée, sur votre Soldat.',
    adversaire: [
      { type: 'deplacer', pion: zaldry, vers: C(3, 6) },
      { type: 'attaquer', pion: zaldry, cible: guerrier },
      { type: 'jouer_carte', carte: 'hera-saignee' },
      { type: 'choisir', choix: { cible: soldat } },
      { type: 'jouer_carte', carte: 'hera-archer', case: C(5, 7) },
      { type: 'passer' },
    ],
  },
  {
    titre: 'Bouclier et cimetière',
    texte: `Le <b>Bouclier</b> de votre Soldat a absorbé la Saignée, puis il a disparu.
      <br><br>Votre Guerrier, lui, est tombé : il est dans votre <b>cimetière</b> (le crâne, dans votre colonne). Chaque joueur a le sien.`,
    montrer: { ref: soldat },
  },
  {
    chapitre: 'Sorts, actifs et bâtiments', titre: 'Un sort',
    texte: `Vous avez pioché un <b>sort</b> : les Bandages. Un sort fait son effet, puis part au cimetière.
      <br><br>Celui-ci soigne de 3 PV (sans dépasser les PV de la carte), puis vous fait piocher. Jouez-le.`,
    attendu: { type: 'jouer_carte', carte: 'universelles-bandages-de-campagne' },
  },
  {
    titre: 'Un sort',
    texte: 'Choisissez votre Chevalier blessé.',
    attendu: { type: 'choisir', choix: { cible: chevalier } },
  },
  {
    titre: 'Les actifs',
    texte: `Pions et bâtiments peuvent avoir un <b>actif</b> : un pouvoir à utiliser une fois par tour. Ceux qui sont prêts brillent d'un halo doré.
      <br><br><b>Double-cliquez</b> votre Marché ambulant : son actif vous donne 1 faveur de la divinité de votre choix. Choisissez Filitus.`,
    attendu: { type: 'activer', source: marche, capacite: 0, choix: { deck: 'filitus' } },
  },
  {
    titre: 'Les actifs',
    texte: 'Choisissez Filitus.',
    attendu: { type: 'choisir', choix: { deck: 'filitus' } },
  },
  {
    titre: 'Améliorer un bâtiment',
    texte: `Un bâtiment s'améliore jusqu'au niveau 3 : il produit plus (1, puis 2, puis 3 PO) et résiste mieux. La petite flèche d'or dit qu'il peut l'être.
      <br><br><b>Clic droit</b> sur le Marché ambulant, puis <b>« Améliorer au niveau II »</b> (2 PO).`,
    attendu: { type: 'ameliorer', batiment: marche },
  },
  {
    chapitre: 'Viser juste', titre: 'Le Zal\'Dry corrompu',
    texte: 'Reste le Zal\'Dry corrompu (3 PV). Placez votre Chevalier à côté de lui.',
    attendu: { type: 'deplacer', pion: chevalier, vers: C(4, 6) },
  },
  {
    titre: 'Le Zal\'Dry corrompu',
    texte: 'Attaquez : 2 dégâts, il lui restera 1 PV.',
    attendu: { type: 'attaquer', pion: chevalier, cible: zaldry },
  },
  {
    titre: 'La ligne de tir',
    texte: 'L\'Archer achève le travail. Avancez-le d\'une case : le Zal\'Dry sera à 4 cases, au bout de sa portée, et rien ne coupe la ligne.',
    attendu: { type: 'deplacer', pion: archer, vers: C(3, 2) },
  },
  {
    titre: 'La ligne de tir',
    texte: 'Tirez !',
    attendu: { type: 'attaquer', pion: archer, cible: zaldry },
  },
  {
    titre: 'La peste',
    texte: 'En mourant, le Zal\'Dry corrompu infecte sa case : beaucoup de cartes d\'Héra laissent la peste derrière elles.',
    montrer: { case: C(3, 6) },
  },
  {
    titre: 'Avancer',
    texte: 'Votre dernier déplacement du tour : avancez le Soldat.',
    attendu: { type: 'deplacer', pion: soldat, vers: C(4, 3) },
  },
  {
    titre: 'Le mal de l\'invocation',
    texte: `Bon à savoir : un pion arrivé ce tour peut déjà se déplacer et attaquer les pions et les bâtiments, mais <b>pas un Empereur resté dans sa moitié du plateau</b>. Il devra attendre votre prochain tour, sauf s'il est Enragé.
      <br><br>Les pions peuvent aussi attaquer les bâtiments adverses à leur portée : la rangée des bâtiments compte comme une rangée de plus.`,
  },
  {
    titre: 'Fin du tour',
    texte: 'Finissez votre tour.',
    attendu: { type: 'passer' },
  },
  {
    chapitre: 'À vous de jouer', titre: 'Trouvez le vrai Empereur',
    texte: `Vous connaissez l'essentiel. Les deux Empereurs adverses attendent au fond du plateau. Lequel est le vrai ?
      <br><br>À vous de le trouver… et de l'éliminer. Désormais, vous jouez librement, et l'adversaire aussi.`,
    libre: true,
  },
];

/** Index de la première étape libre (le guide ne dirige plus la partie). */
export const DEBUT_LIBRE = ETAPES.findIndex((e) => e.libre);

// ---------------------------------------------------------------- l'adversaire de la partie libre

/**
 * L'état sur lequel l'IA de l'adversaire réfléchit dans la partie libre : une fois son pion du tour posé
 * (PIONS_ADVERSES_PAR_TOUR), ses cartes de pion sont retirées de sa main, et il ne peut plus que bouger, attaquer,
 * jouer ses sorts et ses actifs. La partie elle-même n'est pas changée.
 */
export function etatPourIA(e: Etat, pionsPosesCeTour: number): Etat {
  if (pionsPosesCeTour < PIONS_ADVERSES_PAR_TOUR) return e;
  const j = e.joueurs[1];
  const main = j.main.filter((c) => MODELES.get(c.modele)?.categorie !== 'Pion');
  if (main.length === j.main.length) return e;
  return { ...e, joueurs: [e.joueurs[0], { ...j, main }] };
}

// ---------------------------------------------------------------- de la référence à l'action

export function pionDe(e: Etat, r: Ref): string | null {
  if ('empereur' in r) return e.pions.find((p) => p.proprietaire === r.joueur && p.empereur === r.empereur)?.uid ?? null;
  if ('batiment' in r) return e.batiments.find((b) => b.modele === r.batiment && (r.joueur === undefined || b.proprietaire === r.joueur))?.uid ?? null;
  return e.pions.filter((p) => p.modele === r.pion && (r.joueur === undefined || p.proprietaire === r.joueur))[r.n ?? 0]?.uid ?? null;
}

/** L'index de l'option d'un choix (celui du moteur), ou -1. */
export function indexChoix(options: readonly OptionDecision[], e: Etat, c: Choix): number {
  return options.findIndex((o) => ('cible' in c ? ('pion' in o && o.pion === pionDe(e, c.cible)) || ('batiment' in o && o.batiment === pionDe(e, c.cible))
    : 'case' in c ? 'case' in o && o.case.x === c.case.x && o.case.y === c.case.y
      : 'deck' in o && o.deck === c.deck));
}

/** L'action exacte d'un coup, pour ce joueur et dans cet état (null : impossible à résoudre ici). */
export function resoudre(e: Etat, j: IdJoueur, c: Coup): Action | null {
  switch (c.type) {
    case 'placer_empereurs': return { type: 'placer_empereurs', joueur: j, vrai: c.vrai, faux: c.faux };
    case 'mulligan': return { type: 'mulligan', joueur: j, cartes: [] };
    case 'passer': return { type: 'passer', joueur: j };
    case 'jouer_carte': {
      const carte = e.joueurs[j].main.find((k) => k.modele === c.carte)?.uid;
      if (!carte) return null;
      return { type: 'jouer_carte', joueur: j, carte, ...(c.case ? { case: c.case } : {}), ...(c.colonne !== undefined ? { colonne: c.colonne } : {}) };
    }
    case 'deplacer': {
      const pion = pionDe(e, c.pion);
      return pion ? { type: 'deplacer', joueur: j, pion, vers: c.vers } : null;
    }
    case 'attaquer': {
      const pion = pionDe(e, c.pion), cible = pionDe(e, c.cible);
      if (!pion || !cible) return null;
      return { type: 'attaquer', joueur: j, pion, cible: 'batiment' in c.cible ? { batiment: cible } : { pion: cible } };
    }
    case 'activer': {
      const source = pionDe(e, c.source);
      return source ? { type: 'activer', joueur: j, source, ...(c.capacite !== undefined ? { capacite: c.capacite } : {}) } : null;
    }
    case 'ameliorer': {
      const batiment = pionDe(e, c.batiment);
      return batiment ? { type: 'ameliorer', joueur: j, batiment } : null;
    }
    case 'choisir': {
      if (!e.decision) return null;
      const option = indexChoix(e.decision.options, e, c.choix);
      return option >= 0 ? { type: 'choisir', joueur: j, option } : null;
    }
  }
}

/** Le joueur a-t-il fait le coup attendu ? (les cases et les cibles comptent ; l'ordre des champs non) */
export function conforme(a: Action, e: Etat, c: Coup): boolean {
  const attendu = resoudre(e, a.joueur, c);
  if (!attendu || attendu.type !== a.type) return false;
  const pareil = (x: unknown, y: unknown) => JSON.stringify(x) === JSON.stringify(y);
  switch (a.type) {
    case 'placer_empereurs': {
      const b = attendu as typeof a;
      return pareil(a.vrai, b.vrai) && pareil(a.faux, b.faux);
    }
    case 'mulligan': return a.cartes.length === 0;
    case 'jouer_carte': {
      const b = attendu as typeof a;
      const m = e.joueurs[a.joueur].main.find((k) => k.uid === a.carte)?.modele;
      return m === (c as Extract<Coup, { type: 'jouer_carte' }>).carte && pareil(a.case, b.case) && a.colonne === b.colonne;
    }
    case 'deplacer': { const b = attendu as typeof a; return a.pion === b.pion && pareil(a.vers, b.vers); }
    case 'attaquer': { const b = attendu as typeof a; return a.pion === b.pion && pareil(a.cible, b.cible); }
    case 'activer': { const b = attendu as typeof a; return a.source === b.source && (a.capacite ?? 0) === (b.capacite ?? 0); }
    case 'ameliorer': return a.batiment === (attendu as typeof a).batiment;
    case 'choisir': return a.option === (attendu as typeof a).option;
    case 'passer': return true;
    default: return false;
  }
}
