// Livret « Règles du jeu » : le texte des 10 chapitres, écrit à partir des options de règles de la partie.
// Les règles viennent de CLAUDE.md ; les nombres réglables sont lus dans les options, jamais écrits en dur.
// Les textes ne contiennent que les balises <b> et <i>.

import { NOMS_DECKS } from '../moteur/cartes.ts';
import { DECKS_DEPART, DECKS_REFERENCE } from '../moteur/decks-depart.ts';
import { effetSpecial, EFFETS_SPECIAUX, LEXIQUE_MOTS_CLES } from '../moteur/lexique.ts';
import type { MotCle, OptionsRegles } from '../moteur/types.ts';

/** Sphère d'une faveur, comme sur le texte des cartes (style.css). */
const SPHERE = (d: string) => `<span class="sphere sphere-${d}" aria-hidden="true"></span>`;

/** Les règles que lit le livret : celles de la partie, sans les decks (la vue d'une partie cache celui de l'adversaire). */
export type ReglesLivret = Omit<OptionsRegles, 'decksConstruits'>;

export type BlocLivret =
  | { genre: 'p'; texte: string }
  | { genre: 'titre'; texte: string }
  | { genre: 'liste'; elements: string[] }
  | { genre: 'tableau'; entetes: string[]; lignes: string[][] }
  | { genre: 'note'; texte: string }
  | { genre: 'mots-cles' };

export interface ChapitreLivret { titre: string; sousTitre: string; blocs: BlocLivret[] }

/** Règle complète de chaque mot-clé (data/lexique.json, modifiable dans l'atelier), une phrase ou deux. */
export const REGLES_MOTS_CLES = Object.fromEntries(LEXIQUE_MOTS_CLES.map((m) => [m.nom, m.regle])) as Record<MotCle, string>;

/** Règle d'un effet spécial du plateau (data/lexique.json). */
const regleEffet = (id: string): string => effetSpecial(id)?.regle ?? '';

// ---------------------------------------------------------------- aides d'écriture

/** « 1 carte », « 2 cartes ». */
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
function phraseActifs(o: ReglesLivret): string {
  const pions = o.actifsPionsParTour, batiments = o.actifsBatimentsParTour;
  if (pions === null && batiments === null) return 'un actif par pion et par bâtiment, à chaque tour';
  return `${limiteActifs(pions, 'pion')} et ${limiteActifs(batiments, 'bâtiment')} par tour`;
}

/** Nombre de rangées du plateau : 9, ou 8 pour une partie d'avant le 17/12/2026. */
const rangeesDe = (o: ReglesLivret): number => o.rangeesPlateau ?? 8;

/** Le mal de l'invocation, en une phrase ; '' quand la partie ne l'a pas. */
function phraseMalInvocation(o: ReglesLivret): string {
  if (!o.malInvocationEmpereurs) return '';
  return o.malInvocationMoitie
    ? "Un pion arrivé ce tour (posé, invoqué ou passé sous votre contrôle) peut se déplacer et attaquer les pions et les bâtiments, mais pas un Empereur resté dans la moitié du plateau de son joueur : c'est le <b>mal de l'invocation</b>. Dès votre tour suivant, il attaque les Empereurs normalement. Un pion <b>Enragé</b> y échappe."
      + (o.malInvocationEffets ? " De même, un pion ou un bâtiment arrivé ce tour n'inflige aucun dégât par ses effets (actifs, « à son arrivée »…) à un Empereur resté dans sa moitié du plateau ; les sorts ne sont pas concernés." : '')
    : "Un pion arrivé ce tour (posé, invoqué ou passé sous votre contrôle) peut se déplacer et attaquer les pions et les bâtiments, mais pas les Empereurs : c'est le <b>mal de l'invocation</b>. Dès votre tour suivant, il les attaque normalement. Un pion <b>Enragé</b> y échappe.";
}

function phraseDoubleMort(o: ReglesLivret): string {
  return o.doubleMortEmpereurs === 'nul'
    ? 'Si les deux vrais Empereurs sont éliminés en même temps, la partie est nulle.'
    : 'Si les deux vrais Empereurs sont éliminés en même temps, le joueur dont c\'est le tour gagne.';
}

// ---------------------------------------------------------------- chapitres

function butDuJeu(o: ReglesLivret): ChapitreLivret {
  return {
    titre: 'But du jeu',
    sousTitre: 'Éliminez le vrai Empereur adverse, caché derrière un leurre.',
    blocs: [
      p(`<b>ERASER</b> est un jeu de cartes et de plateau pour 2 joueurs, inspiré des échecs. Chaque joueur apporte son deck, y pioche son armée pendant la partie et la mène sur un plateau de 8 colonnes et ${rangeesDe(o)} rangées.`),
      titre('Victoire'),
      p('Chaque joueur a deux Empereurs : le vrai et le <b>Faux-Empereur</b>, un leurre identique en tout. Vous seul savez lequel des vôtres est le vrai. Le joueur qui élimine le <b>vrai Empereur adverse</b> gagne la partie. Éliminer le Faux-Empereur ne change rien.'),
      note(phraseDoubleMort(o)),
      titre('Votre deck'),
      p(`Votre deck compte ${o.tailleDeck.min === o.tailleDeck.max ? o.tailleDeck.min : `de ${o.tailleDeck.min} à ${o.tailleDeck.max}`} cartes, avec au plus ${pl(o.exemplairesParRarete.Commun ?? 3, 'exemplaire')} d'une carte commune, ${o.exemplairesParRarete.Rare ?? 2} d'une rare et ${o.exemplairesParRarete['Épique'] ?? 1} d'une épique. Vous choisissez aussi l'<b>Empereur</b> de votre deck, parmi ceux que vous possédez : une carte à part, hors des ${o.tailleDeck.max} cartes (voir « Les Empereurs »).${o.faveurDiviniteParTour ? ` Il vous donne ${pl(o.faveurDiviniteParTour, 'faveur')} de sa divinité au début de chacun de vos tours.` : ''}`),
      p('Les cartes viennent de quatre divinités, chacune avec son style de jeu :'),
      tableau(['Divinité', 'Style de jeu'],
        [NOMS_DECKS.khim_tay, 'Contrôle : vision, défausse, cimetière'],
        [NOMS_DECKS.hera, 'Agressif : cases infectées, sacrifices'],
        [NOMS_DECKS.filitus, 'Défensif : soins, Bouclier, bâtiments'],
        [NOMS_DECKS.renanda, 'Déplacements : repousser, attirer, pièges']),
      p('Les cartes <b>universelles</b> (soldats, mercenaires et engins de siège) vont dans tous les decks et se paient en Pièces d\'Or (PO).'),
      note(`${DECKS_DEPART.length} decks de départ sont proposés, d'une ou de deux divinités : vous en choisissez un à votre arrivée et recevez ses cartes. ${DECKS_REFERENCE.length} decks de référence servent à mesurer l'équilibrage : l'ordinateur les joue, et vous pouvez les copier dans vos decks. Vous composez aussi vos propres decks (six au plus) dans la Collection, avec les cartes que vous possédez.`),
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

function miseEnPlace(o: ReglesLivret): ChapitreLivret {
  const mulligan = o.mulligan
    ? ' Vous pouvez ensuite en remplacer autant que vous voulez, une seule fois chacune : les cartes écartées retournent dans votre deck, qui est mélangé, et vous en piochez autant.'
    : '';
  const premier = o.premierJoueur === null ? 'Le premier joueur est tiré au sort. ' : '';
  return {
    titre: 'Mise en place',
    sousTitre: 'Le plateau, les ressources de départ, les Empereurs et la première main.',
    blocs: [
      titre('Le plateau'),
      liste(
        `Un plateau de 8 colonnes et ${rangeesDe(o)} rangées. Les rangées se comptent de 1 à ${rangeesDe(o)} du point de vue de chaque joueur : votre rangée 1 est la plus proche de vous.`,
        ...(rangeesDe(o) % 2 ? [`La rangée du milieu (la ${(rangeesDe(o) + 1) / 2}e) n'est la moitié d'aucun des deux joueurs : votre moitié du plateau, ce sont vos ${(rangeesDe(o) - 1) / 2} premières rangées.`] : []),
        `<b>Zone de déploiement</b> : vos ${pl(o.rangeesDeploiement, 'première rangée', 'premières rangées')}.`,
        '<b>Rangée de bâtiments</b> : hors du plateau, derrière votre rangée 1. Elle compte 8 emplacements, un par colonne.',
      ),
      titre('Ressources de départ'),
      p(o.dollarsDepart
        ? `Chaque joueur commence avec <b>${dollars(o.dollarsDepart)}</b>, sans faveur ni bâtiment.`
        : `Chaque joueur commence sans PO, sans faveur ni bâtiment : le gain du début de son premier tour lui donne <b>${dollars(o.gainParTour)}</b> au tour 1.`),
      titre('Placer les Empereurs'),
      p('Chaque joueur place ses deux Empereurs où il veut dans sa zone de déploiement. Seul lui sait lequel est le vrai.'),
      titre('Main de départ'),
      p(`Chaque deck est mélangé, et chaque joueur en pioche ${pl(o.cartesDepart, 'carte')}.${mulligan}`),
      note(`${premier}Le joueur qui commence en second ne reçoit aucune compensation.`),
    ],
  };
}

function deroulement(o: ReglesLivret): ChapitreLivret {
  const pioche = o.piocheAuto
    ? 'Au début de votre tour, vous piochez automatiquement la carte du dessus de votre deck : une seule pioche par tour. Avec Voyance, vous choisissez d\'abord la carte à garder.'
    : o.piocheAvantTout
    ? 'Avant toute autre action, vous piochez la carte du dessus de votre deck : une seule pioche par tour.'
    : 'Au moment de votre choix, vous piochez la carte du dessus de votre deck : une seule pioche par tour.';
  return {
    titre: "Déroulement d'un tour",
    sousTitre: 'Un début automatique, la pioche, puis vos actions dans l\'ordre de votre choix.',
    blocs: [
      p("Les joueurs jouent à tour de rôle. Un tour n'est pas découpé en étapes imposées : après son début et la pioche, vous enchaînez vos actions comme vous voulez. Le compteur de tours avance quand les deux joueurs ont joué : le tour 1 est le premier tour de chacun."),
      titre('Début du tour'),
      liste(
        o.faveurDiviniteParTour
          ? `Vous gagnez <b>${dollars(o.gainParTour)}</b> et <b>${pl(o.faveurDiviniteParTour, 'faveur')}</b> de la divinité de votre Empereur.`
          : `Vous gagnez <b>${dollars(o.gainParTour)}</b>.`,
        'Les passifs « au début de votre tour » se déclenchent : production des bâtiments, capacité de votre Empereur, etc.',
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
      note(o.malInvocationEmpereurs
        ? "Un pion posé pendant le tour peut se déplacer et attaquer aussitôt, mais pas encore les Empereurs restés dans leur moitié du plateau (voir « Déplacer et attaquer »)."
        : 'Un pion posé pendant le tour peut se déplacer et attaquer aussitôt.'),
      titre('Fin du tour'),
      p(o.mainPleineDetruite
        ? `Vous déclarez la fin de votre tour, et la main passe à l'adversaire. Votre main a ${pl(o.tailleMainMax, 'carte')} au plus : quand elle est pleine, une carte qui devrait y arriver (pioche, carte reprise, récompense de quête) est détruite avant d'y arriver. Les deux joueurs la voient, puis elle va dans votre cimetière.`
        : `Vous déclarez la fin de votre tour. Si votre main dépasse ${pl(o.tailleMainMax, 'carte')}, vous défaussez jusqu'à ${o.tailleMainMax}. La main passe alors à l'adversaire.`),
      note("Les PO et les faveurs non dépensées se conservent d'un tour à l'autre."),
    ],
  };
}

function piocheEtRessources(o: ReglesLivret): ChapitreLivret {
  return {
    titre: 'Pioche et ressources',
    sousTitre: 'Pièces d\'Or et faveurs : ce qui paie vos cartes.',
    blocs: [
      titre('La pioche du tour'),
      p(`Chaque tour, vous piochez ${pl(o.cartesRegardees, 'carte')} du dessus de votre deck, sans choix.`),
      note(`Avec le mot-clé <b>Voyance</b>, la carte de la pioche du tour se choisit parmi ${o.voyanceDeuxCartes ? 2 : 3} cartes du dessus de votre deck, plus 1 par autre source de Voyance ; les autres ${o.voyanceCimetiere && !o.voyanceSousLeDeck ? 'vont au cimetière' : 'repassent sous votre deck'}. Les cartes piochées par un effet sont prises sur le dessus, sans Voyance.`),
      titre('Deck vide : la fatigue'),
      p(o.fatigueCroissante
        ? `Quand votre deck est vide, vous ne piochez plus. Au début de chacun de vos tours, chacun de vos pions et de vos Empereurs subit alors ${pl(o.fatigue, 'dégât')}, puis le double au tour suivant (${o.fatigue}, ${o.fatigue * 2}, ${o.fatigue * 4}, ${o.fatigue * 8}…).`
        : `Quand votre deck est vide, vous ne piochez plus. Au début de chacun de vos tours, chacun de vos Empereurs subit alors ${pl(o.fatigue, 'dégât')}.`),
      titre('Les deux ressources'),
      tableau(['Ressource', 'Vous en gagnez', 'Elle paie'],
        ['Pièces d\'Or (PO)', `+${o.gainParTour} au début de chaque tour ; bâtiments`, 'Bâtiments, améliorations, cartes universelles'],
        ['Faveurs', o.faveurDiviniteParTour ? `+${o.faveurDiviniteParTour} de la divinité de votre Empereur au début de chaque tour ; bâtiments, certains Empereurs, effets des cartes` : 'Bâtiments, certains Empereurs, effets des cartes', 'Cartes des quatre divinités']),
      p(`Il existe une sorte de faveurs par divinité, chacune de sa couleur : faveurs ${NOMS_DECKS.khim_tay} ${SPHERE('khim_tay')} (violettes), ${NOMS_DECKS.hera} ${SPHERE('hera')} (rouges), ${NOMS_DECKS.filitus} ${SPHERE('filitus')} (vertes) et ${NOMS_DECKS.renanda} ${SPHERE('renanda')} (bleues). Une carte se paie avec les faveurs de sa divinité ; une carte de plusieurs divinités, avec les faveurs de chacune.`),
      note(`Sur le texte des cartes, une faveur s'écrit par sa sphère : « payez 2 ${SPHERE('hera')} » veut dire « payez 2 faveurs ${NOMS_DECKS.hera} ». La sphère aux quatre couleurs ${SPHERE('choix')} désigne des faveurs au choix, toutes de la même divinité, choisie quand vous les gagnez.`),
      p("Les PO et les faveurs non dépensées se conservent d'un tour à l'autre, sans plafond."),
      titre('Piocher par un effet'),
      p("Quand un effet vous fait « piocher une carte », vous prenez la carte du dessus de votre deck. « Un deck au choix », « un deck aléatoire » ou « chacun des 4 decks » désignent toujours votre deck."),
    ],
  };
}

function jouerDesCartes(o: ReglesLivret): ChapitreLivret {
  const pionBatiment = o.rangeesPionsBatiments === null
    ? 'Un <b>pion bâtiment</b> (muraille, tour…) se pose comme les autres pions, dans votre zone de déploiement.'
    : `Un <b>pion bâtiment</b> (muraille, tour…) se pose sur n'importe quelle case libre de vos ${pl(o.rangeesPionsBatiments, 'première rangée', 'premières rangées')}, toutes ses cases comprises${rangeesDe(o) % 2 && o.rangeesPionsBatiments === (rangeesDe(o) + 1) / 2 ? ' : la rangée du milieu en fait partie, pour les deux joueurs' : ''}.`;
  return {
    titre: 'Jouer des cartes',
    sousTitre: 'Pions, sorts et bâtiments, à tout moment de votre tour, tant que vous pouvez les payer.',
    blocs: [
      titre('Ce que coûte une carte'),
      tableau(['Carte', 'Coût'],
        ["Carte d'une divinité", 'Faveurs de cette divinité'],
        ['Carte de plusieurs divinités', 'Faveurs de chacune'],
        ['Carte universelle', 'PO seulement'],
        ['Bâtiment', 'PO ; Rare ou Épique : PO et faveurs']),
      note('Un coût « X » est choisi par le joueur.'),
      titre('Pions'),
      liste(
        'Un pion se pose sur une case libre de votre zone de déploiement, sauf si sa carte dit autre chose.',
        pionBatiment,
        o.malInvocationEmpereurs
          ? "Un pion posé pendant le tour peut se déplacer et attaquer aussitôt, sauf les Empereurs restés dans leur moitié du plateau (mal de l'invocation)."
          : 'Un pion posé pendant le tour peut se déplacer et attaquer aussitôt.',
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
          "Seules les cartes jouées depuis la main comptent, pas les pions invoqués par un effet. Une carte Récompense (un pion, un sort ou un bâtiment) n'est dans aucun deck. Elle n'est pas gratuite : on la joue ensuite comme une autre carte, en payant son coût.",
        ),
      ] : []),
    ],
  };
}

function deplacerEtAttaquer(o: ReglesLivret): ChapitreLivret {
  const entree = o.entreeParCaseTraversee
    ? "Cases infectées, pièges et effets « quand un pion entre sur cette case » s'appliquent à chaque case traversée pendant un déplacement. Le saut en L n'entre que sur sa case d'arrivée."
    : "Cases infectées, pièges et effets « quand un pion entre sur cette case » ne s'appliquent qu'à la case d'arrivée d'un déplacement.";
  const arrivee = o.effetsCaseArrivee
    ? " Un pion qui arrive en jeu (posé, invoqué, ressuscité, jeton) subit de même le piège et les effets de sa case."
    : '';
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
        "Un pion se déplace <b>avant</b> d'attaquer : une fois qu'il a attaqué, il ne peut plus se déplacer ce tour (sauf Hâte).",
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
      ...(o.malInvocationEmpereurs ? [titre("Le mal de l'invocation"), p(phraseMalInvocation(o)),
        note("Les Empereurs qu'il ne peut pas attaquer arrêtent quand même sa ligne de tir, et les éclats de son Explosif les épargnent.")] : []),
      titre('Attaquer un bâtiment'),
      p(o.batimentsAPortee
        ? 'Tout pion peut attaquer un bâtiment adverse à sa portée : la rangée de bâtiments compte comme une rangée de plus, derrière la rangée 1 de chaque camp. La ligne de tir s\'arrête au premier pion rencontré, comme pour toute attaque.'
        : 'Un pion placé sur la dernière rangée du plateau, côté adverse, peut attaquer avec sa portée normale le bâtiment adverse de sa colonne, si cette portée a une direction verticale.'),
      titre('Entrer sur une case'),
      p(entree + arrivee),
    ],
  };
}

function actifsEtBatiments(o: ReglesLivret): ChapitreLivret {
  const regles = [
    `${majuscule(phraseActifs(o))}. Les sorts, eux, ne sont pas limités.`,
    'Un pion qui a attaqué ce tour ne peut plus utiliser son actif.',
    'Un pion peut se déplacer après avoir utilisé son actif.',
    "Un actif sans aucune cible possible est refusé avant d'être payé.",
  ];
  if (o.actifsPionsParTour === null || o.actifsBatimentsParTour === null || o.actifsPionsParTour > 1 || o.actifsBatimentsParTour > 1) {
    regles.splice(1, 0, "Un même pion ou un même bâtiment n'utilise son actif qu'une fois par tour.");
  }
  return {
    titre: 'Actifs et bâtiments',
    sousTitre: 'Des pouvoirs à déclencher, et des bâtiments qui produisent à chaque tour.',
    blocs: [
      titre('Passifs et actifs'),
      p("Le texte d'une carte distingue ses <b>passifs</b>, qui s'appliquent d'eux-mêmes, et ses <b>actifs</b>, que vous choisissez d'utiliser pendant votre tour."),
      liste(...regles),
      note("Double-cliquez un pion ou un bâtiment entouré d'un halo doré pour utiliser son actif. Un clic le choisit (ses déplacements et ses cibles s'éclairent). Un clic droit montre sa carte en grand, avec dessous un bouton « Activer » par actif (pour choisir quand il en a deux) et, pour un bâtiment, « Améliorer ». Sur un de vos bâtiments ou de vos pions, maintenez le clic sans bouger : une bulle s'ouvre avec ses actifs (et « Améliorer » pour un bâtiment) ; relâchez sur celui que vous voulez. Si vous bougez tout de suite, le pion se glisse comme d'habitude. Les déplacements qui vous restent ce tour sont en haut de l'écran, au-dessus du plateau, dans la plaque « Déplacements » (un grand losange d'or par déplacement). Pendant votre tour, un petit losange d'or marque les pions qui peuvent encore se déplacer ou attaquer (au cœur rouge s'ils ont une cible) ; ceux qui ont tout fait sont éteints. Au clavier : Tab choisit le pion suivant qui peut encore agir (Maj + Tab, le précédent), A utilise l'actif du pion ou du bâtiment choisi, Espace finit le tour, Échap annule. Un pion choisi, survolez une cible (ou glissez-y le pion) : chaque jeton touché montre ce qu'il perdrait (« −3 » et ses PV restants), Riposte et Explosif compris, et un crâne marque celui qui serait éliminé. Quand l'actif demande une cible, le pion ou le bâtiment est entouré d'or et un filet part de lui jusqu'à la cible que vous survolez. Vous changez d'avis ? Un clic droit (ou Échap) annule l'actif tant que vous n'avez pas fini de choisir : rien n'est dépensé. Restez un instant la souris immobile sur un pion ou un bâtiment, des deux camps : sa carte s'affiche au-dessus de lui, avec, pour les vôtres, ses actifs et son amélioration."),
      titre('Poser un bâtiment'),
      p('Un bâtiment se pose pendant votre tour sur un emplacement libre de votre rangée de bâtiments. Il arrive au niveau 1.'),
      tableau(['Rareté', 'Coût de pose', 'PV'],
        ['Commun', '1 PO', '5'],
        ['Rare', '3 ou 4 PO + 1 ou 2 faveurs', '10'],
        ['Épique', '5 PO + 5 faveurs', '15']),
      note("Ce sont les coûts des bâtiments des quatre divinités. Un bâtiment universel ne se paie qu'en PO : son coût est sur la carte."),
      titre('Produire et améliorer'),
      tableau(['Niveau', 'Production', 'Amélioration'],
        ['1', '1', '—'],
        ['2', '2', dollars(o.coutAmelioration[2])],
        ['3', '3', dollars(o.coutAmelioration[3])]),
      p('La production a lieu au début de votre tour, avant la pioche. Si un bâtiment produit des faveurs « au choix », vous choisissez la divinité à ce moment.'),
      titre('Détruire un bâtiment'),
      p(`${o.batimentsAPortee ? 'Un pion peut attaquer un bâtiment adverse à sa portée : la rangée de bâtiments compte comme une rangée de plus.' : 'Un pion placé sur la dernière rangée du plateau, côté adverse, peut attaquer le bâtiment adverse de sa colonne.'} Les sorts et les effets peuvent aussi cibler les bâtiments. Détruit, un bâtiment va au cimetière de son propriétaire.`),
    ],
  };
}

function lesEmpereurs(o: ReglesLivret): ChapitreLivret {
  return {
    titre: 'Les Empereurs',
    sousTitre: 'Deux par joueur, identiques : le vrai et son leurre.',
    blocs: [
      p('Chaque joueur a deux Empereurs : le vrai et le <b>Faux-Empereur</b>. Ils sont identiques en tout. Un Empereur qui n\'a pas de Faux-Empereur le dit sur sa carte : son joueur n\'en place qu\'un, le vrai.'),
      titre("La carte de l'Empereur"),
      p(`Chaque deck a un <b>Empereur</b>, une carte que vous choisissez dans l'éditeur parmi celles que vous possédez. Elle n'est pas dans les ${o.tailleDeck.max} cartes du deck et ne se pioche pas : elle donne ses caractéristiques (ATK, PV, déplacement, portée, mots-clés) et ses capacités à vos deux Empereurs. Les Empereurs s'obtiennent comme les autres cartes, à la rareté épique.`),
      ...(o.empereur ? [tableau(['Caractéristique', 'Valeur'],
        ['ATK', String(o.empereur.atk)],
        ['PV', String(o.empereur.pv)],
        ['Déplacement', majuscule(mouvementEnClair(o.empereur.deplacement))],
        ['Portée', majuscule(mouvementEnClair(o.empereur.portee))])] : []),
      note('Le Faux-Empereur est un clone exact du vrai, capacités comprises. Une capacité « au début de votre tour » ou « à la fin de votre tour » ne joue qu\'une fois par tour, pas une fois par Empereur.'),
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
      p(`Un mot-clé résume une règle en un mot. Le jeu en compte ${LEXIQUE_MOTS_CLES.length}.`),
      { genre: 'mots-cles' },
      note(`Quand une carte donne un mot-clé au hasard, un dé à ${LEXIQUE_MOTS_CLES.length} faces le désigne : ${LEXIQUE_MOTS_CLES.map((m, i) => `${i + 1} ${m.nom}`).join(', ')}.`),
    ],
  };
}

function glossaire(o: ReglesLivret): ChapitreLivret {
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
        ['Hybride', 'Carte de plusieurs divinités, qui coûte des faveurs de chacune.'],
        ['Universelle', 'Carte sans divinité, qui peut aller dans tous les decks, payée uniquement en PO.'],
        ['Case infectée', regleEffet('case-infectee')],
        ['Perd X PV', "Dégâts ordinaires : Bouclier et Blindé s'appliquent."],
        ['Gain de PV', "Les PV gagnés (« +1 PV ») n'ont pas de plafond et montent le maximum."],
        ['Soigner', 'Rendre des PV perdus : un soin ne dépasse jamais les PV maximum du pion.'],
        ['Case détruite', `${regleEffet('case-detruite')} ${tir}`],
        ...EFFETS_SPECIAUX.filter((x) => !['case-infectee', 'case-detruite'].includes(x.id)).map((x) => [x.nom, x.regle])),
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
export function chapitresLivret(o: ReglesLivret): ChapitreLivret[] {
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
