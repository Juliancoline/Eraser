// Livret « Règles du jeu » : le texte des 10 chapitres, écrit à partir des options de règles de la partie.
// Les règles viennent de CLAUDE.md ; les nombres réglables sont lus dans les options, jamais écrits en dur.
// Les textes ne contiennent que les balises <b> et <i>.

import { NOMS_DECKS } from '../moteur/cartes.ts';
import type { MotCle, OptionsRegles } from '../moteur/types.ts';

export type BlocLivret =
  | { genre: 'p'; texte: string }
  | { genre: 'titre'; texte: string }
  | { genre: 'liste'; elements: string[] }
  | { genre: 'tableau'; entetes: string[]; lignes: string[][] }
  | { genre: 'note'; texte: string }
  | { genre: 'mots-cles' };

export interface ChapitreLivret { titre: string; sousTitre: string; blocs: BlocLivret[] }

/** Règle complète de chaque mot-clé (tableau « Mots-clés » de CLAUDE.md), une phrase ou deux. */
export const REGLES_MOTS_CLES: Record<MotCle, string> = {
  Rapide: "Ce pion peut se déplacer sans consommer l'un des déplacements du tour.",
  Riposte: "Quand ce pion reçoit une attaque, même à distance, il inflige son ATK à l'attaquant, même s'il meurt de cette attaque.",
  Bouclier: "La première instance de dégâts reçue est annulée, puis le Bouclier disparaît jusqu'à ce qu'un effet le rende.",
  Camouflage: 'Ni les sorts ni les actifs adverses ne peuvent le cibler. Il peut être attaqué, et les effets de zone non ciblés le touchent.',
  Vol: 'Ce pion traverse les autres pions pendant son déplacement.',
  Explosif: "Chaque attaque touche aussi les 4 cases en croix autour de la cible, alliés compris. L'attaquant n'est pas touché.",
  'Double attaque': 'Ce pion peut attaquer deux fois par tour.',
  Scan: 'À la pioche, vous regardez une carte de plus avant de choisir.',
  'Rayon X': 'Ses attaques traversent les pions interposés sur la ligne de tir.',
  Ancré: 'Ce pion ne peut pas être déplacé, repoussé ou attiré par les effets adverses.',
  Blindé: 'Les dégâts reçus sont réduits de 1, avec un minimum de 1. Une attaque à 0 reste à 0.',
  Magnétique: 'Les pions adverses adjacents à ce pion ne peuvent pas se déplacer. Les pions alliés ne sont pas affectés.',
};

// ---------------------------------------------------------------- aides d'écriture

/** « 1 Prière », « 2 Prières ». */
const pl = (n: number, mot: string, pluriel = `${mot}s`): string => `${n} ${n > 1 ? pluriel : mot}`;

/** « 2 PO » (Pièces d'Or). */
const dollars = (n: number): string => `${n} PO`;

const majuscule = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

const p = (texte: string): BlocLivret => ({ genre: 'p', texte });
const titre = (texte: string): BlocLivret => ({ genre: 'titre', texte });
const note = (texte: string): BlocLivret => ({ genre: 'note', texte });
const liste = (...elements: string[]): BlocLivret => ({ genre: 'liste', elements });
const tableau = (entetes: string[], ...lignes: string[][]): BlocLivret => ({ genre: 'tableau', entetes, lignes });

const SENS: Record<string, string> = {
  'H V D': 'dans les 8 directions',
  'H V': "à l'horizontale ou à la verticale",
  D: 'en diagonale',
  V: 'à la verticale',
  H: "à l'horizontale",
};

/** Notation d'un déplacement ou d'une portée (« 1 H V D ») dite en clair ; une notation inconnue est rendue telle quelle. */
function mouvementEnClair(notation: string): string {
  const texte = notation.trim();
  if (texte === '' || texte === '0') return 'aucun';
  if (texte === 'L') return 'saut en L';
  const [nombre, ...lettres] = texte.split(/\s+/);
  const cases = Number(nombre);
  const sens = SENS[['H', 'V', 'D'].filter((l) => lettres.includes(l)).join(' ')];
  if (!Number.isInteger(cases) || !sens) return texte;
  return `${pl(cases, 'case')} ${sens}`;
}

/** Limite d'actifs par tour pour les pions ou les bâtiments ; null = un actif par pion ou par bâtiment. */
function limiteActifs(n: number | null, quoi: 'pion' | 'bâtiment'): string {
  if (n === null) return `un actif par ${quoi}`;
  if (n <= 0) return `aucun actif de ${quoi}`;
  return n === 1 ? `un seul actif de ${quoi}` : `${n} actifs de ${quoi}s`;
}

/** « un seul actif de pion et un seul actif de bâtiment par tour ». */
function phraseActifs(o: OptionsRegles): string {
  const pions = o.actifsPionsParTour, batiments = o.actifsBatimentsParTour;
  if (pions === null && batiments === null) return 'un actif par pion et par bâtiment, à chaque tour';
  return `${limiteActifs(pions, 'pion')} et ${limiteActifs(batiments, 'bâtiment')} par tour`;
}

function phraseDoubleMort(o: OptionsRegles): string {
  return o.doubleMortEmpereurs === 'nul'
    ? 'Si les deux vrais Empereurs sont éliminés en même temps, la partie est nulle.'
    : 'Si les deux vrais Empereurs sont éliminés en même temps, le joueur dont c\'est le tour gagne.';
}

// ---------------------------------------------------------------- chapitres

function butDuJeu(o: OptionsRegles): ChapitreLivret {
  return {
    titre: 'But du jeu',
    sousTitre: 'Éliminez le vrai Empereur adverse, caché derrière un leurre.',
    blocs: [
      p('<b>ERASER</b> est un jeu de cartes et de plateau pour 2 joueurs, inspiré des échecs. Vous construisez votre armée pendant la partie, en piochant dans quatre decks partagés, et vous la menez sur un plateau de 8 × 8 cases.'),
      titre('Victoire'),
      p('Chaque joueur a deux Empereurs : le vrai et le <b>Faux-Empereur</b>, un leurre identique en tout. Vous seul savez lequel des vôtres est le vrai. Le joueur qui élimine le <b>vrai Empereur adverse</b> gagne la partie. Éliminer le Faux-Empereur ne change rien.'),
      note(phraseDoubleMort(o)),
      titre('Les quatre decks'),
      p('Les quatre decks sont publics et partagés : à chaque pioche, vous choisissez dans lequel piocher. Chacun est voué à une divinité et a son style de jeu.'),
      tableau(['Deck', 'Style de jeu'],
        [NOMS_DECKS.khim_tay, 'Contrôle : vision, défausse, cimetière'],
        [NOMS_DECKS.hera, 'Agressif : cases infectées, sacrifices'],
        [NOMS_DECKS.filitus, 'Défensif : soins, Bouclier, bâtiments'],
        [NOMS_DECKS.renanda, 'Déplacements : repousser, attirer, pièges']),
      p('Chaque deck contient aussi des cartes <b>universelles</b> : soldats, mercenaires et engins de siège, payés en Pièces d\'Or (PO).'),
      titre('Trois sortes de cartes'),
      liste(
        '<b>Pion</b> : une pièce posée sur le plateau, qui se déplace et attaque.',
        '<b>Sort</b> : un effet joué une fois ; la carte va ensuite à votre cimetière.',
        '<b>Bâtiment</b> : posé derrière le plateau, il produit des ressources à chaque tour.',
      ),
      p('Trois raretés : Commun, Rare, Épique.'),
    ],
  };
}

function miseEnPlace(o: OptionsRegles): ChapitreLivret {
  const faveur = o.faveurMainDepart && o.faveurALaPioche > 0 ? ` Chaque pioche rapporte ${pl(o.faveurALaPioche, 'faveur')} du deck choisi.` : '';
  const relances = o.rerollsDepart > 0 ? ' Les Prières servent dès ce moment.' : '';
  const main = o.piocheDepart === 'normale'
    ? `Chaque joueur fait ensuite ${pl(o.cartesDepart, 'pioche normale', 'pioches normales')} : choisir un deck, regarder ses ${pl(o.cartesRegardees, 'première carte', 'premières cartes')}, en garder 1 et remettre les autres sous ce deck.${faveur}${relances}`
    : `Chaque joueur prend ensuite ${pl(o.cartesDepart, 'carte')}, une à la fois : il choisit un deck et prend la carte du dessus.`;
  const ordre = o.piocheDepartALaSuite
    ? "Le premier joueur fait toutes ses pioches d'un coup, puis le second fait les siennes."
    : 'Les joueurs piochent à tour de rôle, en commençant par le premier joueur.';
  const premier = o.premierJoueur === null ? 'Le premier joueur est tiré au sort. ' : '';
  return {
    titre: 'Mise en place',
    sousTitre: 'Le plateau, les ressources de départ, les Empereurs et la première main.',
    blocs: [
      titre('Le plateau'),
      liste(
        'Un plateau de 8 × 8 cases. Les rangées se comptent de 1 à 8 du point de vue de chaque joueur : votre rangée 1 est la plus proche de vous.',
        `<b>Zone de déploiement</b> : vos ${pl(o.rangeesDeploiement, 'première rangée', 'premières rangées')}.`,
        '<b>Rangée de bâtiments</b> : hors du plateau, derrière votre rangée 1. Elle compte 8 emplacements, un par colonne.',
      ),
      titre('Ressources de départ'),
      p(`Chaque joueur commence avec <b>${dollars(o.dollarsDepart)}</b> et <b>${pl(o.rerollsDepart, 'Prière')}</b>, sans faveur ni bâtiment.`),
      titre('Placer les Empereurs'),
      p('Chaque joueur place ses deux Empereurs où il veut dans sa zone de déploiement. Seul lui sait lequel est le vrai.'),
      titre('Main de départ'),
      p(main),
      p(ordre),
      note(`${premier}Le joueur qui commence en second ne reçoit aucune compensation.`),
    ],
  };
}

function deroulement(o: OptionsRegles): ChapitreLivret {
  const pioche = o.piocheAvantTout
    ? "Avant toute autre action, vous faites la pioche du tour : une seule par tour, tant qu'un deck peut être choisi."
    : "Vous faites la pioche du tour au moment de votre choix : une seule par tour, tant qu'un deck peut être choisi.";
  return {
    titre: "Déroulement d'un tour",
    sousTitre: 'Un début automatique, la pioche, puis vos actions dans l\'ordre de votre choix.',
    blocs: [
      p("Les joueurs jouent à tour de rôle. Un tour n'est pas découpé en étapes imposées : après son début et la pioche, vous enchaînez vos actions comme vous voulez."),
      titre('Début du tour'),
      liste(
        `Vous gagnez <b>${dollars(o.gainParTour)}</b>.`,
        'Les passifs « au début de votre tour » se déclenchent : production des bâtiments, Prières, etc.',
      ),
      titre('La pioche'),
      p(`${pioche} Elle est décrite au chapitre « Pioche et ressources ».`),
      titre('Vos actions'),
      p("Ensuite, dans n'importe quel ordre :"),
      liste(
        '<b>Jouer des cartes</b> : pions, sorts et bâtiments, autant que vos ressources le permettent, et payer les améliorations de vos bâtiments.',
        `<b>Déplacer et attaquer</b> : jusqu'à ${pl(o.deplacementsParTour, 'pion déplacé', 'pions déplacés')}, Empereurs compris, chacun une seule fois. Un pion se déplace avant d'attaquer.`,
        `<b>Utiliser des actifs</b> : ${phraseActifs(o)}.`,
      ),
      note('Un pion posé pendant le tour peut se déplacer et attaquer aussitôt.'),
      titre('Fin du tour'),
      p(`Vous déclarez la fin de votre tour. Si votre main dépasse ${pl(o.tailleMainMax, 'carte')}, vous défaussez jusqu'à ${o.tailleMainMax}. La main passe alors à l'adversaire.`),
      note("Les PO, les faveurs et les Prières non dépensées se conservent d'un tour à l'autre."),
    ],
  };
}

function piocheEtRessources(o: OptionsRegles): ChapitreLivret {
  const etapes = [
    'Choisissez un des quatre decks. Un deck vide ne peut plus être choisi.',
    `Regardez ses ${pl(o.cartesRegardees, 'première carte', 'premières cartes')}.`,
    'Gardez-en 1 en main et remettez les autres sous ce deck.',
  ];
  if (o.faveurALaPioche > 0) etapes.push(`Vous gagnez <b>${pl(o.faveurALaPioche, 'faveur')}</b> du deck choisi.`);
  const gainFaveurs = o.faveurALaPioche > 0 ? `+${o.faveurALaPioche} du deck choisi à la pioche du tour ; bâtiments` : 'Bâtiments';
  return {
    titre: 'Pioche et ressources',
    sousTitre: 'Pièces d\'Or, faveurs et Prières : ce qui paie vos cartes.',
    blocs: [
      titre('La pioche du tour'),
      liste(...etapes),
      titre('Prières'),
      p(`Pendant que vous regardez les cartes d'une pioche, une Prière renvoie ces cartes sous le deck et en tire autant de nouvelles. Chaque joueur commence avec ${pl(o.rerollsDepart, 'Prière')} ; certains bâtiments en donnent au début du tour.`),
      note('Le mot-clé <b>Scan</b> fait regarder 1 carte de plus, Prière comprise.'),
      titre('Les trois ressources'),
      tableau(['Ressource', 'Vous en gagnez', 'Elle paie'],
        ['Pièces d\'Or (PO)', `+${o.gainParTour} au début de chaque tour ; bâtiments`, 'Bâtiments, améliorations, cartes universelles'],
        ['Faveurs', gainFaveurs, 'Cartes des quatre decks'],
        ['Prières', `${o.rerollsDepart} au départ ; certains bâtiments`, 'De nouvelles cartes à la pioche']),
      p(`Il existe une sorte de faveurs par deck : faveurs ${NOMS_DECKS.khim_tay}, ${NOMS_DECKS.hera}, ${NOMS_DECKS.filitus} et ${NOMS_DECKS.renanda}. Une carte d'un deck se paie avec les faveurs de ce deck.`),
      p("Les PO, les faveurs et les Prières non dépensées se conservent d'un tour à l'autre, sans plafond."),
      titre('Piocher par un effet'),
      p("Quand un effet vous fait « piocher une carte », vous prenez la carte du dessus d'un deck au choix, sans en regarder plusieurs. Un deck vide ne peut plus être pioché, ni choisi par un effet de pioche."),
    ],
  };
}

function jouerDesCartes(o: OptionsRegles): ChapitreLivret {
  const pionBatiment = o.rangeesPionsBatiments === null
    ? 'Un <b>pion bâtiment</b> (muraille, tour…) se pose comme les autres pions, dans votre zone de déploiement.'
    : `Un <b>pion bâtiment</b> (muraille, tour…) se pose sur n'importe quelle case libre de vos ${pl(o.rangeesPionsBatiments, 'première rangée', 'premières rangées')}, toutes ses cases comprises.`;
  return {
    titre: 'Jouer des cartes',
    sousTitre: 'Pions, sorts et bâtiments, à tout moment de votre tour, tant que vous pouvez les payer.',
    blocs: [
      titre('Ce que coûte une carte'),
      tableau(['Carte', 'Coût'],
        ["Carte d'un deck", 'Faveurs de ce deck'],
        ['Carte hybride', 'Faveurs de chaque deck indiqué'],
        ['Carte universelle', 'PO seulement'],
        ["Bâtiment d'un deck", 'PO ; Rare ou Épique : PO et faveurs']),
      note('Un coût « X » est choisi par le joueur.'),
      titre('Pions'),
      liste(
        'Un pion se pose sur une case libre de votre zone de déploiement, sauf si sa carte dit autre chose.',
        pionBatiment,
        'Un pion posé pendant le tour peut se déplacer et attaquer aussitôt.',
      ),
      titre('Sorts'),
      liste(
        'Un sort fait son effet, puis va à votre cimetière. Vous en jouez autant que vous pouvez en payer.',
        "Un sort sans aucune cible possible est refusé avant d'être payé. Si la cible disparaît pendant la résolution, l'effet s'arrête sans rien rembourser.",
        'Quand un effet demande un choix (cible, case, deck, carte), la partie attend la réponse du joueur concerné, même hors de son tour.',
      ),
      titre('Bâtiments'),
      p('Un bâtiment se pose sur un emplacement libre de votre rangée de bâtiments. Voir le chapitre « Actifs et bâtiments ».'),
      titre('Jetons et cimetière'),
      liste(
        'Certains effets invoquent des <b>jetons</b> : des pions qui ne sont pas des cartes. Sans case de déploiement libre, une carte qui invoque ne peut pas être jouée.',
        "Chaque joueur a son cimetière : ses pions éliminés, ses sorts joués, ses bâtiments détruits et ses cartes défaussées. Les jetons n'y vont pas : éliminés, ils disparaissent.",
      ),
      ...(o.quetes ? [
        titre('Quêtes'),
        liste(
          "Certaines cartes font partie d'une <b>quête</b>. Une quête reste cachée jusqu'à ce qu'une de ses cartes soit jouée depuis la main ; elle apparaît alors aux deux joueurs, avec les cartes qu'il reste à jouer.",
          o.quetes === 'commune'
            ? "Les cartes jouées par l'un ou l'autre joueur comptent. Celui qui joue la dernière carte de la quête reçoit sa carte <b>Récompense</b> dans sa main."
            : "Chaque joueur avance pour lui-même. Celui qui a joué toutes les cartes de la quête reçoit sa carte <b>Récompense</b> dans sa main ; l'adversaire peut encore la terminer de son côté.",
          "Seules les cartes jouées depuis la main comptent, pas les pions invoqués par un effet. Une carte Récompense n'est dans aucun deck ; elle se joue comme une autre carte, en payant son coût.",
        ),
      ] : []),
    ],
  };
}

function deplacerEtAttaquer(o: OptionsRegles): ChapitreLivret {
  const entree = o.entreeParCaseTraversee
    ? "Cases infectées, pièges et effets « quand un pion entre sur cette case » s'appliquent à chaque case traversée pendant un déplacement. Le saut en L n'entre que sur sa case d'arrivée."
    : "Cases infectées, pièges et effets « quand un pion entre sur cette case » ne s'appliquent qu'à la case d'arrivée d'un déplacement.";
  return {
    titre: 'Déplacer et attaquer',
    sousTitre: `Jusqu'à ${pl(o.deplacementsParTour, 'pion déplacé', 'pions déplacés')} par tour ; un pion bouge avant de frapper.`,
    blocs: [
      titre('Se déplacer'),
      liste(
        `Vous déplacez jusqu'à <b>${pl(o.deplacementsParTour, 'pion')}</b> par tour, Empereurs compris, chacun une seule fois.`,
        'Le déplacement est facultatif et peut servir à reculer.',
        'La grille de déplacement de la carte donne les directions permises et le nombre maximum de cases. Le pion avance en ligne droite.',
        "Les pions bloquent le passage : on ne traverse pas un pion et on ne finit pas sur une case occupée, sauf Vol ou saut en L.",
        'Le saut en L (2 cases puis 1 de côté) passe par-dessus les pions et doit arriver sur une case libre.',
        "Un pion se déplace <b>avant</b> d'attaquer : une fois qu'il a attaqué, il ne peut plus se déplacer ce tour.",
      ),
      titre('Attaquer'),
      liste(
        'Un pion attaque un pion adverse situé à sa portée, en ligne droite. Un effet qui blesse un allié le dit explicitement.',
        "La ligne de tir s'arrête au premier pion rencontré, allié ou adverse, sauf Rayon X.",
        `Une portée en L vise un pion adverse situé à un saut de cavalier, par-dessus les pions${o.batimentsAPortee ? '' : " ; elle n'atteint pas les bâtiments"}.`,
        'Une distance « 2-4 » a un minimum : le pion ne vise pas plus près.',
        "L'attaque inflige des dégâts égaux à l'<b>ATK</b> de l'attaquant. Un pion à 0 PV ou moins est éliminé.",
        'Chaque pion attaque une fois par tour, deux avec Double attaque. Seuls les déplacements sont limités en nombre de pions.',
      ),
      titre('Attaquer un bâtiment'),
      p(o.batimentsAPortee
        ? 'Tout pion peut attaquer un bâtiment adverse à sa portée : la rangée de bâtiments compte comme une rangée de plus, derrière la rangée 1 de chaque camp. La ligne de tir s\'arrête au premier pion rencontré, comme pour toute attaque.'
        : 'Un pion placé sur la dernière rangée du plateau, côté adverse, peut attaquer avec sa portée normale le bâtiment adverse de sa colonne, si cette portée a une direction verticale.'),
      titre('Entrer sur une case'),
      p(entree),
    ],
  };
}

function actifsEtBatiments(o: OptionsRegles): ChapitreLivret {
  const regles = [
    `${majuscule(phraseActifs(o))}. Les sorts, eux, ne sont pas limités.`,
    'Un pion qui a attaqué ce tour ne peut plus utiliser son actif.',
    'Un pion peut se déplacer après avoir utilisé son actif.',
    "Un actif sans aucune cible possible est refusé avant d'être payé.",
  ];
  if ((o.actifsPionsParTour ?? 1) > 1 || (o.actifsBatimentsParTour ?? 1) > 1) {
    regles.splice(1, 0, "Un même pion ou un même bâtiment n'utilise son actif qu'une fois par tour.");
  }
  return {
    titre: 'Actifs et bâtiments',
    sousTitre: 'Des pouvoirs à déclencher, et des bâtiments qui produisent à chaque tour.',
    blocs: [
      titre('Passifs et actifs'),
      p("Le texte d'une carte distingue ses <b>passifs</b>, qui s'appliquent d'eux-mêmes, et ses <b>actifs</b>, que vous choisissez d'utiliser pendant votre tour."),
      liste(...regles),
      titre('Poser un bâtiment'),
      p('Un bâtiment se pose pendant votre tour sur un emplacement libre de votre rangée de bâtiments. Il arrive au niveau 1.'),
      tableau(['Rareté', 'Coût de pose', 'PV'],
        ['Commun', '1 PO', '5'],
        ['Rare', '3 ou 4 PO + 1 ou 2 faveurs', '10'],
        ['Épique', '5 PO + 5 faveurs', '15']),
      note("Ce sont les coûts des bâtiments des quatre decks. Un bâtiment universel ne se paie qu'en PO : son coût est sur la carte."),
      titre('Produire et améliorer'),
      tableau(['Niveau', 'Production', 'Amélioration'],
        ['1', '1', '—'],
        ['2', '2', dollars(o.coutAmelioration[2])],
        ['3', '3', dollars(o.coutAmelioration[3])]),
      p('La production a lieu au début de votre tour, avant la pioche : une Prière produite sert dès ce tour. Si un bâtiment produit des faveurs « au choix », vous choisissez le deck à ce moment.'),
      note('Un bâtiment qui donne une Prière en donne 1 par tour, quel que soit son niveau.'),
      titre('Détruire un bâtiment'),
      p(`${o.batimentsAPortee ? 'Un pion peut attaquer un bâtiment adverse à sa portée : la rangée de bâtiments compte comme une rangée de plus.' : 'Un pion placé sur la dernière rangée du plateau, côté adverse, peut attaquer le bâtiment adverse de sa colonne.'} Les sorts et les effets peuvent aussi cibler les bâtiments. Détruit, un bâtiment va au cimetière de son propriétaire.`),
    ],
  };
}

function lesEmpereurs(o: OptionsRegles): ChapitreLivret {
  return {
    titre: 'Les Empereurs',
    sousTitre: 'Deux par joueur, identiques : le vrai et son leurre.',
    blocs: [
      p('Chaque joueur a deux Empereurs : le vrai et le <b>Faux-Empereur</b>. Ils sont identiques en tout.'),
      tableau(['Caractéristique', 'Valeur'],
        ['ATK', String(o.empereur.atk)],
        ['PV', String(o.empereur.pv)],
        ['Déplacement', majuscule(mouvementEnClair(o.empereur.deplacement))],
        ['Portée', majuscule(mouvementEnClair(o.empereur.portee))]),
      titre('Le vrai et le faux'),
      liste(
        'Au début de la partie, vous placez vos deux Empereurs où vous voulez dans votre zone de déploiement.',
        'Vous seul savez lequel est le vrai.',
        'Éliminer le Faux-Empereur ne change rien. Éliminer le vrai Empereur adverse fait gagner la partie.',
        phraseDoubleMort(o),
      ),
      titre('Empereurs et pions'),
      liste(
        `Sur le plateau, les Empereurs se déplacent et attaquent comme vos pions : ils comptent dans la limite de ${pl(o.deplacementsParTour, 'pion déplacé', 'pions déplacés')} par tour.`,
        "Dans le texte d'un effet, le mot « pion » exclut les Empereurs : un effet ne les vise que s'il dit « pion ou Empereur ».",
        "Un effet qui cible « un Empereur » peut viser n'importe lequel des quatre.",
        '« Vos Empereurs » désigne vos deux Empereurs.',
      ),
    ],
  };
}

function motsCles(): ChapitreLivret {
  return {
    titre: 'Mots-clés',
    sousTitre: 'Capacités permanentes, toujours affichées sur le pion.',
    blocs: [
      p('Un mot-clé résume une règle en un mot. Le jeu en compte douze.'),
      { genre: 'mots-cles' },
      note('Quand une carte donne un mot-clé au hasard, un dé à 12 faces le désigne : 1 Rapide, 2 Riposte, 3 Bouclier, 4 Camouflage, 5 Vol, 6 Explosif, 7 Double attaque, 8 Scan, 9 Rayon X, 10 Ancré, 11 Blindé, 12 Magnétique.'),
    ],
  };
}

function glossaire(o: OptionsRegles): ChapitreLivret {
  const distance = o.distanceEffets === 'manhattan'
    ? 'Distance comptée en pas horizontaux et verticaux, sans diagonale.'
    : 'Distance comptée en pas dans les 8 directions.';
  const tir = o.caseDetruiteBloqueTir ? 'Elle bloque aussi la ligne de tir.' : 'Elle ne bloque pas la ligne de tir.';
  return {
    titre: 'Glossaire',
    sousTitre: 'Les mots des cartes, et ce qu\'ils veulent dire exactement.',
    blocs: [
      tableau(['Terme', 'Sens'],
        ['Adjacent', "Les 4 cases en croix (haut, bas, gauche, droite), sauf si la carte précise « les 8 cases qui l'entourent »."],
        ['À N cases', distance],
        ['À sa portée', 'Les cases couvertes par la grille de portée du pion, sans tenir compte des pions interposés.'],
        ['Pion', 'Dans un effet, ce mot exclut les Empereurs, sauf mention « pion ou Empereur ».'],
        ['Jeton', "Pion invoqué par un effet. Ce n'est pas une carte : éliminé, il disparaît. Il compte comme un pion dans tous les comptages."],
        ['Pion bâtiment', 'Pion posé sur le plateau, souvent immobile ; certains occupent plusieurs cases en largeur.'],
        ['Hybride', "Carte d'un seul deck, qui coûte des faveurs de chaque deck indiqué."],
        ['Universelle', 'Carte présente dans les quatre decks, payée uniquement en PO.'],
        ['Case infectée', "Elle le reste jusqu'à la fin de la partie, sauf effet contraire. Un pion non Corrompu qui y entre perd 1 PV. Les zones de déploiement ne peuvent pas être infectées."],
        ['Perd X PV', "Dégâts ordinaires : Bouclier et Blindé s'appliquent."],
        ['Gain de PV', "Les PV gagnés n'ont pas de plafond."],
        ['Case détruite', `Plus aucun pion ne peut y entrer, sauf avec Vol, qui la traverse et peut s'y arrêter. ${tir}`],
        ['Piège', 'Posé face cachée, hors des zones de déploiement. Le premier pion qui entre sur sa case le déclenche, puis le piège disparaît.'],
        ['Déplacement forcé', "Repousser, attirer, échanger de place. Un pion Ancré résiste à ceux de l'adversaire. Un pion poussé contre un obstacle (bord, pion, case détruite) s'arrête devant, sauf si la carte dit autre chose."]),
      titre('Lire les grilles'),
      tableau(['Notation', 'Directions'],
        ['H V', 'Horizontal et vertical'],
        ['D', 'Diagonales'],
        ['H V D', 'Les 8 directions'],
        ['V ou H seul', 'Vertical seulement, ou horizontal seulement'],
        ['L', 'Saut du cavalier : 2 cases puis 1 de côté, par-dessus les pions']),
      note("Le chiffre placé devant est le nombre maximum de cases : « 3 H V » se lit « jusqu'à 3 cases, à l'horizontale ou à la verticale »."),
    ],
  };
}

/** Les 10 chapitres, écrits avec les valeurs des options de règles données. */
export function chapitresLivret(o: OptionsRegles): ChapitreLivret[] {
  return [
    butDuJeu(o),
    miseEnPlace(o),
    deroulement(o),
    piocheEtRessources(o),
    jouerDesCartes(o),
    deplacerEtAttaquer(o),
    actifsEtBatiments(o),
    lesEmpereurs(o),
    motsCles(),
    glossaire(o),
  ];
}
