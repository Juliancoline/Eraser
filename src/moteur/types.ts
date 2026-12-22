// Types du moteur de règles. Le moteur ne contient aucun texte ni aucune statistique de carte :
// tout vient de data/cartes (export du tableur) et data/effets (traductions).

export type IdJoueur = 0 | 1;
export type Deck = 'khim_tay' | 'hera' | 'filitus' | 'renanda';
export const DECKS: readonly Deck[] = ['khim_tay', 'hera', 'filitus', 'renanda'];

export type MotCle =
  | 'Rapide' | 'Riposte' | 'Bouclier' | 'Camouflage' | 'Vol' | 'Explosif'
  | 'Double attaque' | 'Voyance' | 'Rayon X' | 'Ancré' | 'Blindé' | 'Magnétique'
  // Enragé (demande de Julian du 14/12/2026) : hors du d12 ; il ne compte qu'avec malInvocationEmpereurs.
  | 'Enragé'
  // Hâte (demande de Julian du 16/12/2026) : hors du d12 ; peut se déplacer de nouveau après avoir attaqué.
  | 'Hâte'
  // Conquérant (demande de Julian du 20/12/2026) : hors du d12 ; prend la place du pion qu'il élimine par son attaque.
  | 'Conquérant';

/** Une case du plateau. x : colonne 0 à 7 (A à H). y : rangée absolue 0 à 7 ; y = 0 est la rangée 1 du joueur 0. */
export interface Case { x: number; y: number }

/** Direction élémentaire (dx, dy). */
export type Direction = readonly [number, number];

/** Déplacement ou portée, lu depuis la notation des cartes (« 3 H V », « L », « 0 »…). */
export interface Mouvement {
  /** Distance maximale, en cases. */
  cases: number;
  /** Distance minimale (notation « 2-4 H V » : de 2 à 4 cases). Absente : dès la première case. */
  min?: number;
  directions: Direction[];
  /** Saut du cavalier (notation « L ») : par-dessus les pions. */
  saut: boolean;
}

export type Categorie = 'Pion' | 'Sort' | 'Bâtiment' | 'Empereur';

// ---------------------------------------------------------------- effets structurés (data/effets, docs/briques.md)

/** Une brique d'effet telle qu'écrite dans data/effets (paramètres libres, validés par outils/verifier-effets.mjs). */
export interface Brique { brique: string; [cle: string]: unknown }

export interface Capacite {
  declencheur: string;
  effets: Brique[];
  /** faveurs_x : X faveurs de ce deck au choix du joueur, entre x_min (0 par défaut) et x_max (sans plafond par défaut). */
  cout?: {
    dollars?: number; faveurs?: Partial<Record<Deck, number>>; faveurs_x?: Deck; x_min?: number; x_max?: number; effets?: Brique[];
    /** Coût en PO d'un actif de bâtiment selon son niveau (Marché : « payez 5 / 4 / 2 PO »), à la place de dollars. */
    dollars_par_niveau?: number[];
  };
  condition?: Record<string, unknown>;
  limite_par_tour?: number;
  /** Actif : nombre d'utilisations par tour pour ce pion ou ce bâtiment (1 par défaut ; 2 = « une fois supplémentaire »). */
  utilisations_par_tour?: number;
  optionnel?: boolean;
  note?: string;
}

/** Modèle de carte, construit à partir de l'export et des traductions d'effets. */
export interface Modele {
  id: string;
  nom: string;
  deck: Deck | 'universelles';
  rarete: string;
  categorie: Categorie;
  coutDollars: number;
  coutFaveurs: Partial<Record<Deck, number | 'X'>>;
  /** Nombre, ou formule texte (« X », « 2X ») tant que les effets ne sont pas implémentés. */
  atk: number | string | null;
  pv: number | string | null;
  deplacement: Mouvement;
  portee: Mouvement;
  motsCles: MotCle[];
  largeur: number;
  types: string[];
  effet: string;
  /** Texte d'ambiance, écrit en italique au bas de la carte ; sans effet sur le jeu. */
  ambiance: string;
  /** Histoire de la carte (lore), lue à côté de la carte en grand ; vide si elle n'est pas encore écrite. */
  lore: string;
  exemplaires: number;
  /** Carte « Récompense » (data/cartes/recompenses.json) : dans aucun deck, obtenue en terminant une quête. */
  recompense: boolean;
  /** Carte Empereur (data/cartes/empereurs.json) : une par deck, hors des 40 cartes ; elle fait les deux Empereurs du joueur. */
  empereur: boolean;
  /** Possédée par tous les comptes sans avoir à l'obtenir (champ offert_a_tous : l'Empereur témoin). */
  offert: boolean;
  /** Capacités « actif » présentes dans la traduction. */
  aUnActif: boolean;
  /** La traduction contient des effets autres que la largeur et la production (appliqués à l'étape 4). */
  aDesEffets: boolean;
  /** Production de bâtiment au début du tour : ressource et decks possibles (choix du joueur s'il y en a plusieurs). */
  /** chacun : chaque divinité de « decks » reçoit la production (« faveurs Khim Tay et faveurs Filitus ») ; sinon, une au choix. */
  production: { ressource: 'dollars' | 'faveur'; decks: Deck[]; chacun?: boolean } | null;
  /** Capacités traduites (data/effets). */
  capacites: Capacite[];
  /** Toutes ses capacités sont appliquées par le moteur. */
  implemente: boolean;
}

/** Modèle de jeton (data/cartes/jetons.json). */
export interface ModeleJeton {
  id: string;
  nom: string;
  atk: number;
  pv: number;
  deplacement: Mouvement;
  portee: Mouvement;
  types: string[];
  /** Mots-clés innés du jeton (champ mots_cles de jetons.json). */
  motsCles: MotCle[];
  /** Nombre de cases en largeur (brique largeur de sa traduction : jeton Muraille, 2 cases depuis le 16/12/2026). */
  largeur: number;
  /**
   * Les pions de son propriétaire tirent par-dessus ce pion comme s'ils avaient Rayon X (champ tir_allie_par_dessus
   * de jetons.json : Muraille). Il arrête toujours les tirs adverses et tous les déplacements.
   */
  tirAllieParDessus: boolean;
  /** Il s'invoque sur n'importe quelle case libre du plateau (brique pose_libre de sa traduction : Tombe, 19/12/2026). */
  poseLibre: boolean;
  /** Texte d'ambiance du jeton (champ ambiance de jetons.json), sans effet sur le jeu. */
  ambiance: string;
  /** Texte de ses capacités (champ effet de jetons.json, 15/12/2026 : Zal'Dry, Tombe) ; vide s'il n'en a pas. */
  effet: string;
  /** Capacités traduites (data/effets/jetons.json), lues comme celles d'une carte. */
  capacites: Capacite[];
}

/** Un exemplaire de carte (dans un deck, une main ou un cimetière). */
export interface Carte { uid: string; modele: string }

/** Caractéristiques propres d'un pion, effets permanents compris ; les auras et effets temporaires s'y ajoutent. */
export interface StatsBase {
  atk: number;
  pvMax: number;
  deplacement: Mouvement;
  portee: Mouvement;
  motsCles: MotCle[];
  types: string[];
}

/**
 * Un pion. atk, pvMax, deplacement, portee, motsCles et types sont les valeurs en vigueur, recalculées
 * après chaque effet depuis `base`, les auras et les effets temporaires (voir derive.ts).
 */
export interface Pion {
  uid: string;
  /** Id du modèle de carte, du jeton, ou « empereur ». */
  modele: string;
  nom: string;
  proprietaire: IdJoueur;
  x: number;
  y: number;
  largeur: number;
  atk: number;
  pv: number;
  pvMax: number;
  deplacement: Mouvement;
  portee: Mouvement;
  motsCles: MotCle[];
  types: string[];
  /** Carte d'origine (renvoyée au cimetière à la mort) ; absente pour les jetons et les Empereurs. */
  carte: Carte | null;
  empereur: 'vrai' | 'faux' | null;
  aBouge: boolean;
  attaques: number;
  /** Plus aucun actif de ce pion n'est utilisable ce tour (voir actifsUtilises). */
  actifUtilise: boolean;
  /** Nombre d'actifs utilisés ce tour par ce pion (une capacité peut en permettre plusieurs : utilisations_par_tour). */
  actifsUtilises?: number;
  base: StatsBase;
  /** Bonus de PV des auras et effets temporaires actuellement compté dans pv et pvMax. */
  bonusPv: number;
  /** Capacités supprimées (Silence…). */
  silence: boolean;
  /** Actions interdites en ce moment : deplacer, attaquer, actif, attaquer_adjacent. */
  interdits: string[];
  /** Façons spéciales de se déplacer : sauter (par-dessus les pions), apres_attaque (1 case après avoir attaqué), deplacer_apres_attaque (déplacement normal après l'attaque). */
  modes: string[];
  /** Déplacement d'une case après une attaque déjà utilisé ce tour. */
  deplaceApresAttaque: boolean;
  /** Bonus cumulés par capacité, pour les plafonds (« maximum +4 »). */
  cumuls: Record<string, number>;
  /** Dernier pion qui lui a infligé des dégâts (pour « quand il élimine »). */
  blessePar: string | null;
  /** Le joueur qui a sacrifié ce pion par la brique « sacrifier », pendant qu'il meurt (déclencheur pion_sacrifie, Tribut interdite, 16/12/2026). */
  sacrifiePar?: IdJoueur;
  /** Ramené du cimetière par « ressuscitez » (16/12/2026) : à sa mort, il ne retourne pas au cimetière (exil). */
  ressuscite?: boolean;
  /** Débuts de tour passés sur une case infectée sans bouger (infection croissante, 16/12/2026) ; remis à zéro quand il se déplace. */
  toursInfecte?: number;
  /** Tour où il est entré sur une case infectée (infectionEpargneTourEntree, 20/12/2026) : pas de dégâts de la case à la fin de ce tour-là. */
  entreInfecteeTour?: number;
  /** Attaques et déplacements gagnés ce tour par un effet (briques agir_de_nouveau et attaques_supplementaires), en plus des règles normales. */
  attaquesBonus?: number;
  deplacementsBonus?: number;
  /** Compteur propre du pion (brique compter : Prototype n° 14). */
  compte?: number;
  /** Case où il se trouvait au début du dernier tour de son propriétaire (Archiviste chrono, Filia Arfirus). */
  caseDebutTour?: Case | null;
  /** Tour (compté par tour de joueur) où il est arrivé en jeu : condition « tours_depuis_arrivee_min » (Désespoir). */
  arriveTour?: number;
  /** Bâtiment devenu pion (Éveil des pierres) : son niveau, pour sa production et ses capacités. */
  niveau?: 1 | 2 | 3;
  /** Pion allié abrité dans ce pion (Tour de siège) : il n'est plus sur le plateau et suit la Tour. */
  passager?: Pion | null;
  /** Leopold De Ponce : uid de son double (le vrai et le faux se désignent l'un l'autre) ; l'adversaire ne sait pas lequel est le vrai (vue.ts). */
  double?: string | null;
  /** Ce pion est le faux d'une paire (brique invoquer_double) : il disparaît aux premiers dégâts subis, et si le vrai meurt. */
  leurre?: boolean;
}

/** Rail (Renanda) : cases d'une rangée où les pions de son propriétaire glissent librement. */
export interface Rail { joueur: IdJoueur; y: number; x: number; longueur: number }

export interface Batiment {
  uid: string;
  modele: string;
  proprietaire: IdJoueur;
  colonne: number;
  niveau: 1 | 2 | 3;
  pv: number;
  pvMax: number;
  carte: Carte;
  /** Plus aucun actif de ce bâtiment n'est utilisable ce tour (voir actifsUtilises). */
  actifUtilise: boolean;
  /** Nombre d'actifs utilisés ce tour par ce bâtiment. */
  actifsUtilises?: number;
  /** PV maximum propres ; les auras s'y ajoutent (bonusPv). */
  pvMaxBase: number;
  bonusPv: number;
  blessePar: string | null;
  /** Tour où il est arrivé en jeu (mal de l'invocation de ses effets, malInvocationEffets) ; absent des parties d'avant. */
  arriveTour?: number;
}

/** Piège posé face cachée (Renanda) : caché à l'adversaire. */
export interface Piege { uid: string; proprietaire: IdJoueur; x: number; y: number; type: string; source: string }

/** Fin d'un effet temporaire : au début ou à la fin d'un tour donné (numéro de tour de la partie). */
export type Expiration = { debutTour: number } | { finTour: number };

export type CibleModificateur = { pion: string } | { batiment: string } | { joueur: IdJoueur };

export type EffetTemporaire =
  | { genre: 'stats'; atk?: number; pv?: number; deplacement?: number; portee?: number }
  | { genre: 'mot_cle'; mot: MotCle }
  | { genre: 'retirer_mot_cle'; mot: MotCle }
  | { genre: 'interdire'; actions: string[] }
  | { genre: 'limiter_deplacement'; cases: number }
  | { genre: 'silence' }
  | { genre: 'capacite'; capacite: Capacite; restants: number | null; /** Capacité copiée devenue celle du pion : perdue comme celles de sa carte s'il est réduit au silence. */ propre?: boolean }
  | { genre: 'imposer_deck'; deck: Deck }
  | { genre: 'interdire_deck'; deck: Deck }
  /** Interdit : ce joueur ne fait pas la pioche de son tour. */
  | { genre: 'sans_pioche' }
  /** Colonisation (19/12/2026) : ses pions et ses pions bâtiments se posent et s'invoquent sur toute case libre. */
  | { genre: 'pose_libre' }
  | { genre: 'reduction'; carte: string | null; prochaine: boolean; valeur: number | 'gratuit'; monnaie: 'faveurs' | 'toutes' | 'dollars'; deck?: string }
  /** Pacte de sang : les dégâts que subit ce pion sont subis à sa place par le pion « vers ». */
  | { genre: 'redirection'; vers: string }
  /** Ni dégâts (tous, ou seulement ceux des cases infectées), ni déplacement forcé. */
  | { genre: 'immunite'; degats: 'tout' | 'cases_infectees' | null; deplacementForce: boolean }
  /** Rouage sacré : le prochain sort joué ce tour est joué deux fois. */
  | { genre: 'rouage' }
  /** Limite de pions déplacés par tour portée à cette valeur pour le joueur visé (brique limite_deplacements). */
  | { genre: 'limite_deplacements'; valeur: number }
  /** Poison : à la fin du tour, cette carte (uid) revient du cimetière dans la main du joueur visé (brique retour_en_main). */
  | { genre: 'retour_en_main'; carte: string };

/** Effet temporaire ou rattaché à un objet (Fièvre, Silence, mot-clé jusqu'à votre prochain tour…). */
export interface Modificateur {
  id: string;
  cible: CibleModificateur;
  effet: EffetTemporaire;
  /** Carte d'origine (id de modèle). */
  source: string;
  /** Joueur qui a créé l'effet. */
  joueur: IdJoueur;
  expire: Expiration | null;
}

/** Objet désigné par un effet. */
export type Ref = { pion: string } | { batiment: string } | { case: Case };

export interface Contexte {
  /** Cibles de la brique précédente (« sa case », « ce pion »…). */
  precedentes: Ref[];
  /** Position de la source quand elle a quitté le plateau (effet « à la mort »). */
  position?: { x: number; y: number; largeur: number };
  cibleAttaque?: Ref;
  /** Cases de la cible de l'attaque au moment du coup, gardées même si elle en meurt (Traqueur de la meute : « avance vers elle »). */
  casesCibleAttaque?: Case[];
  evenement?: Ref;
  x?: number;
  pvSacrifie?: number;
  cartesPiochees?: string[];
  /** Cases des cibles de la brique précédente, gardées même si ces cibles ont quitté le plateau. */
  casesPrecedentes?: Case[];
  /** Modèles des cibles de la brique précédente, gardés même si elles ont quitté le jeu (Reconstruction). */
  modelesPrecedents?: string[];
  casesRetirees?: number;
  /** Sort en cours de résolution : déjà au cimetière, mais il ne peut pas se reprendre lui-même (Exhumation). */
  carteJouee?: string;
  /** Effet « à la mort » : la carte du pion mort, déjà au cimetière (Revenant). */
  carteMorte?: string;
  /** Déclencheur « subit_degats » : les dégâts réellement subis (Héra, la Jouissance et la Souffrance : une carte par dégât). */
  degatsSubis?: number;
}

/** Capacité en cours de résolution. Les briques s'appliquent dans l'ordre ; un choix de joueur suspend la tâche. */
export interface Tache {
  joueur: IdJoueur;
  /** Modèle de la carte d'origine. */
  modele: string;
  /** Pion ou bâtiment d'origine (null pour un sort). */
  source: string | null;
  effets: Brique[];
  index: number;
  /** Réponses déjà données aux choix de la brique en cours. */
  reponses: number[];
  contexte: Contexte;
  /** Faux tant que rien n'a eu lieu : une carte sans cible possible est alors refusée au lieu d'être gaspillée. */
  engage: boolean;
  declencheur: string;
}

export type OptionDecision =
  | { pion: string }
  | { batiment: string }
  | { case: Case }
  | { carte: Carte }
  | { deck: Deck }
  | { choix: string; libelle: string }
  | { nombre: number };

/** Choix demandé à un joueur pendant la résolution d'un effet. On répond avec l'index d'une option. */
export interface Decision {
  joueur: IdJoueur;
  /** Modèle de la carte qui demande le choix. */
  modele: string;
  consigne: string;
  options: OptionDecision[];
  /** Cartes montrées au joueur (main adverse, cartes du dessus d'un deck). */
  cartes?: Carte[];
  /** Le joueur peut refuser (index -1). */
  facultatif: boolean;
  /**
   * Ce que ce même effet a déjà placé et que le plateau ne montre pas encore (les cases d'une invocation de plusieurs
   * pions sont toutes choisies avant qu'aucun n'arrive) : `modele` est une carte, un jeton, ou « piege ».
   */
  poses?: { case: Case; modele: string }[];
  /** Choix secret (où est le vrai Leopold) : ni la question ni la réponse ne sont montrées à l'adversaire (vue.ts). */
  secret?: boolean;
  /**
   * Pion ou bâtiment dont l'effet demande ce choix (absent pour un sort) : l'interface trace un filet de lui jusqu'à
   * la cible survolée (demande de Julian du 15/12/2026).
   */
  source?: string;
}

export interface EtatJoueur {
  main: Carte[];
  cimetiere: Carte[];
  dollars: number;
  faveurs: Record<Deck, number>;
  /** Dernier tour (numéro de tour de la partie) où un de ses Empereurs a subi des dégâts (Sangsue Géante). */
  empereurBlesseTour?: number;
  /** Un de ses Faux-Empereurs a été éliminé (condition d'aura « faux_empereur_elimine », Kysös). */
  fauxEmpereurElimine?: boolean;
  /** Tours de fatigue déjà subis (fatigue croissante, 16/12/2026 : 1, puis 2, 4, 8…). */
  fatigues?: number;
  /**
   * Dégâts de plus que les cases infectées infligent aux pions et aux Empereurs de son adversaire (Umsurg - la
   * Contagion, 19/12/2026 : chaque actif ajoute 1, pour toute la partie).
   */
  bonusInfection?: number;
}

/**
 * Case de ciel cendré (15/12/2026) : posée par un joueur dans sa moitié du plateau ; l'adversaire ne voit pas le pion
 * qui s'y trouve (sauf le sien) et ne peut pas le cibler par un sort ou un actif (vue.ts, effets.ts).
 */
export interface CaseCendree { x: number; y: number; joueur: IdJoueur; /** Tour de la partie au début duquel elle disparaît ; absent : jusqu'à la fin de la partie. */ jusqua?: number }

export type Phase =
  | 'placement'      // chaque joueur place ses deux Empereurs
  | 'pioche_depart'  // main de départ : mulligan
  | 'pioche'         // phase 1 (tour par phases seulement)
  | 'production'     // phase 2 : choix des faveurs produites quand un bâtiment en propose plusieurs
  | 'jeu'            // phase 3 ; en tour libre, tout le tour : pioche, cartes, déplacements, attaques et actifs
  | 'combat'         // phase 4 (tour par phases seulement)
  | 'actifs'         // phase 5 (tour par phases seulement)
  | 'defausse'       // phase 6 : main au-delà de la limite
  | 'terminee';

export interface OptionsRegles {
  /** Riposte même si le défenseur meurt de l'attaque (décision 1). */
  riposteSiMort: boolean;
  /** Une case détruite bloque-t-elle la ligne de tir (décision 2) ? */
  caseDetruiteBloqueTir: boolean;
  /** Cartes de la main de départ (5). */
  cartesDepart: number;
  /** Chrono par tour en secondes, null = désactivé (décision 4). Appliqué par l'interface ou le serveur, pas par le moteur. */
  chronoSecondes: number | null;
  /** Si les deux vrais Empereurs meurent en même temps (décision 5). */
  doubleMortEmpereurs: 'nul' | 'joueur_actif';
  /** Magnétique bloque-t-il aussi les alliés (décision 7) ? */
  magnetiqueAllies: boolean;
  dollarsDepart: number;
  gainParTour: number;
  deplacementsParTour: number;
  tailleMainMax: number;
  /**
   * Main pleine à la manière de Hearthstone (demande de Julian du 14/12/2026) : une carte qui arrive dans une main de
   * tailleMainMax cartes est détruite avant d'y arriver (cimetière), et montrée aux deux joueurs ; on ne défausse plus
   * à la fin du tour. Absente (parties d'avant) : défausse jusqu'à tailleMainMax à la fin du tour.
   */
  mainPleineDetruite?: boolean;
  /**
   * Voyance (règle de Julian du 16/12/2026, onglet « Mots-clés et effets » de l'atelier) : elle ne joue qu'à la pioche du
   * tour, et les cartes regardées qu'on ne garde pas vont au cimetière. Absente (parties d'avant) : Voyance à chaque carte
   * piochée, et les autres cartes passent sous le deck.
   */
  voyanceCimetiere?: boolean;
  /**
   * Voyance : les cartes regardées qu'on ne garde pas repassent sous le deck au lieu d'aller au cimetière (demande de
   * Julian du 20/12/2026 : « Voyance ne fait plus aller les cartes au cimetière mais sous le deck »). Voyance reste
   * réservée à la pioche du tour (voyanceCimetiere). Absente des parties d'avant : le cimetière.
   */
  voyanceSousLeDeck?: boolean;
  /**
   * Voyance à 2 cartes (note de Julian du 16/12/2026, onglet « Mots-clés et effets ») : une source de Voyance fait
   * choisir la carte du tour parmi 2 cartes (et non plus 3), chaque autre source 1 de plus. Absent des parties d'avant.
   */
  voyanceDeuxCartes?: boolean;
  /**
   * « Un de vos Empereurs a subi des dégâts ce tour » (Sangsue Géante) compte aussi les dégâts du tour adverse qui
   * vient de finir (note de Julian du 16/12/2026). Absent des parties d'avant : seulement le tour en cours.
   */
  empereurBlesseManche?: boolean;
  /** Cartes piochées à la pioche du tour (1) ; Voyance en fait regarder davantage (voir cartesAPiocher). */
  cartesRegardees: number;
  rangeesDeploiement: number;
  /**
   * Nombre de rangées du plateau : 9 (demande de Julian du 14/12/2026, essayé dans l'ancien mode Beta test, règle du
   * jeu depuis le 17/12/2026). Absent des parties d'avant : 8. La rangée du milieu d'un plateau de 9 n'est la moitié de personne.
   */
  rangeesPlateau?: number;
  /**
   * Mal de l'invocation atténué (demande de Julian du 14/12/2026, règle du jeu depuis le 17/12/2026) : un pion arrivé en jeu ce tour (posé,
   * invoqué, copié, ou passé sous le contrôle de son joueur) peut se déplacer et attaquer, mais ses attaques ne
   * touchent aucun Empereur : il ne peut pas en viser un, et ses éclats d'Explosif les épargnent. Ses effets écrits
   * (« à son arrivée »…) ne sont pas concernés. Un pion Enragé y échappe. Absent des parties d'avant : non.
   */
  malInvocationEmpereurs?: boolean;
  /**
   * Le mal de l'invocation ne protège un Empereur que dans la moitié du plateau de son joueur (demande
   * de Julian du 16/12/2026 : « un Empereur ne doit pas pouvoir rester dans la zone de l'adversaire sans que rien ne se
   * passe ») : un Empereur qui a une case hors de sa moitié (rangée du milieu d'un plateau de 9 comprise) peut être
   * attaqué par un pion arrivé ce tour, comme si ce pion était Enragé. Absent des parties d'avant : il est protégé
   * partout.
   */
  malInvocationMoitie?: boolean;
  /**
   * Mal de l'invocation des effets (note de Julian du 20/12/2026 sur la Cité de Sang : « les dégâts sur l'Empereur ne se
   * font qu'à partir du deuxième tour comme pour les pions, applique cette règle partout ») : un pion (non Enragé) ou un
   * bâtiment arrivé en jeu ce tour n'inflige aucun dégât par ses effets (actifs, « à son arrivée », passifs) à un
   * Empereur resté dans la moitié du plateau de son joueur ; les dégâts sont annulés. Les sorts ne sont pas concernés.
   * Absent des parties d'avant : non.
   */
  malInvocationEffets?: boolean;
  /**
   * Poussée bloquée (demande de Julian du 14/12/2026, data/lexique.json, entrée « deplacement-force ») : un pion
   * repoussé qui ne peut pas parcourir toutes ses cases subit `parCase` dégâts par case non parcourue ; le pion qui le
   * bloque, s'il y en a un, en subit autant moins `reductionDerriere`. Absent des parties d'avant : pas de dégâts.
   */
  degatsPoussee?: { parCase: number; reductionDerriere: number } | null;
  /**
   * Cases au début du tour (demande de Julian du 15/12/2026) : un pion non Corrompu qui commence le tour de son joueur
   * sur une case infectée en perd des PV, sur une case fleurie il se soigne. Absent des parties d'avant : rien.
   */
  casesAuDebutDuTour?: boolean;
  /** Un pion non Corrompu sur une case infectée ne peut être ni soigné ni gagner des PV (15/12/2026). Absent : il le peut. */
  infectionEmpecheSoins?: boolean;
  coutAmelioration: { 2: number; 3: number };
  /**
   * Statistiques imposées aux Empereurs, à la place de celles de la carte Empereur de chaque deck (tests). null depuis
   * les Empereurs-cartes (13/12/2026) : chaque deck nomme son Empereur (DeckConstruit.empereur).
   */
  empereur: { atk: number; pv: number; deplacement: string; portee: string } | null;
  /**
   * Tour libre (demande de Julian du 10/12/2026) : après le gain et la production, la pioche, les cartes, les
   * déplacements, les attaques, les actifs et les améliorations se font dans l'ordre choisi par le joueur.
   * Sinon, le tour suit les phases 1 à 6 de CLAUDE.md.
   */
  tourLibre: boolean;
  /** Tour libre : la pioche du tour se fait avant toute autre action (demande de Julian du 10/12/2026). */
  piocheAvantTout: boolean;
  /**
   * Tour libre : la pioche du tour se fait toute seule au début du tour (demande de Julian du 14/12/2026) ; avec
   * Voyance, il reste à garder une carte. Absente (parties d'avant) : la pioche se fait au clic.
   */
  piocheAuto?: boolean;
  /**
   * Actifs utilisables par tour, tous pions (ou tous bâtiments) confondus : null (règle du jeu depuis le 17/12/2026)
   * = pas de limite, un actif par pion et par bâtiment ; 1 = un seul actif de pion et un seul actif de bâtiment par
   * tour (règle du 10/12/2026 au 17/12/2026).
   */
  actifsPionsParTour: number | null;
  /**
   * Les pions bâtiments (type « Pion bâtiment ») se posent sur les N premières rangées de leur camp : 5, la rangée du
   * milieu comprise (demande de Julian du 16/12/2026 ; 4 auparavant) ; null = zone de déploiement ordinaire.
   */
  rangeesPionsBatiments: number | null;
  actifsBatimentsParTour: number | null;
  /** Bac à sable (étape 5) : chaque joueur peut poser des cartes, se donner des ressources, etc. */
  bacASable: boolean;
  /** Premier joueur imposé ; null = tiré au sort avec la graine. */
  premierJoueur: IdJoueur | null;
  /**
   * Un pion qui se déplace « entre » sur chaque case qu'il traverse (cases infectées, pièges, effets « quand il entre
   * sur une case ») ; sinon seulement sur sa case d'arrivée. Le saut en L n'entre que sur sa case d'arrivée.
   */
  entreeParCaseTraversee: boolean;
  /**
   * Les cases des zones de déploiement peuvent être infectées (demande de Julian du 13/12/2026) ; à false, l'ancienne
   * règle : elles ne le peuvent pas. Absente d'une partie sauvegardée avant : l'ancienne règle.
   */
  infectionZonesDeploiement?: boolean;
  /** Les pièges peuvent être posés dans les zones de déploiement, alliée comme adverse (demande de Julian du 13/12/2026). */
  piegesZonesDeploiement?: boolean;
  /** Mesure de « à N cases ou moins » : manhattan (pas en croix) ou roi (les 8 directions). */
  distanceEffets: 'manhattan' | 'roi';
  /**
   * Un pion attaque un bâtiment adverse dès qu'il est à sa portée (demande de Julian du 12/12/2026) : la rangée de
   * bâtiments compte comme une rangée de plus, derrière la dernière rangée du plateau. À false, l'ancienne règle :
   * seulement depuis la dernière rangée adverse, dans la colonne du bâtiment.
   */
  batimentsAPortee: boolean;
  /**
   * Quêtes (data/quetes.json, demande de Julian du 12/12/2026) : « joueur » = chaque joueur avance pour lui-même et
   * reçoit la récompense quand il a joué toutes les cartes de la quête ; « commune » = les cartes jouées par l'un ou
   * l'autre comptent, et la récompense va à celui qui joue la dernière ; null = pas de quêtes.
   */
  quetes: 'joueur' | 'commune' | null;
  /**
   * Le deck de chaque joueur (ses cartes, un id de modèle par exemplaire, et la divinité choisie à sa création),
   * obligatoire pour créer une partie : depuis le 12/12/2026 au soir, chaque joueur construit son deck et ne pioche que
   * dans le sien ; « un deck au choix », « un deck aléatoire » ou « le deck Héra » désignent toujours son propre deck.
   * (Le jeu à 4 decks partagés a été retiré à la demande de Julian.)
   */
  decksConstruits: [DeckConstruit, DeckConstruit] | null;
  /** Chaque joueur peut une fois remplacer les cartes de sa main de départ qu'il veut. */
  mulligan: boolean;
  /** Nombre de cartes d'un deck, au moins et au plus (40 exactement depuis le 15/12/2026, 60 depuis le 13/12/2026 ; de 60 à 80 auparavant). */
  tailleDeck: { min: number; max: number };
  /** Exemplaires d'une même carte permis dans un deck, selon sa rareté. */
  exemplairesParRarete: Record<string, number>;
  /**
   * Faveurs de la divinité du deck gagnées au début de chaque tour : 0 depuis le 13/12/2026 (demande de Julian, ce
   * sont les Empereurs qui donneront des ressources) ; 1 auparavant, gardé par les parties sauvegardées avant.
   */
  faveurDiviniteParTour: number;
  /** Dégâts infligés à chacun de ses Empereurs au début de son tour quand son deck est vide (0 = pas de fatigue). */
  fatigue: number;
  /**
   * Fatigue croissante (demande de Julian du 16/12/2026) : la fatigue touche tous ses pions et ses Empereurs, et ses
   * dégâts doublent à chaque tour de fatigue (1, puis 2, 4, 8, 16…). Absent des parties d'avant : seulement les
   * Empereurs, toujours les mêmes dégâts.
   */
  fatigueCroissante?: boolean;
  /**
   * Effets de case à l'arrivée (demande de Julian du 16/12/2026) : un pion qui apparaît (posé, invoqué, ressuscité,
   * copié, jeton) subit sur sa case ce qu'y subit un pion qui y entre : piège, case infectée, case fleurie, effets
   * « quand il entre sur une case ». Absent des parties d'avant : rien à l'arrivée.
   */
  effetsCaseArrivee?: boolean;
  /**
   * Infection croissante (note de Julian du 16/12/2026, onglet « Mots-clés et effets ») : un pion qui reste sur une case
   * infectée perd au début du tour de son joueur 2 PV, puis 3, 4, 5… ; se déplacer remet le compte à zéro. Absent des
   * parties d'avant : 1 PV à chaque début de tour.
   */
  infectionCroissante?: boolean;
  /**
   * Infection sur cases libres (même note) : un effet ne peut pas infecter une case occupée par un pion, allié ou adverse
   * (sauf la case du pion qui produit l'effet : Hastur, et le piège Baril sous sa victime). Absent des parties d'avant.
   */
  infectionCasesLibres?: boolean;
  /**
   * Infection en fin de tour (demande de Julian du 19/12/2026 : « les cases infectées ont leurs dégâts en fin de tour et
   * non au début ») : un pion qui finit le tour de son joueur sur une case infectée en perd les PV (2, puis 3, 4… avec
   * infectionCroissante) ; entrer sur la case coûte toujours 1 PV. Absent des parties d'avant : au début de son tour.
   */
  infectionFinDeTour?: boolean;
  /**
   * Pas de double peine le tour où l'on entre (demande de Julian du 20/12/2026 : « les dégâts d'infection s'appliquent
   * à la fin du tour, sauf le premier tour, sinon la case inflige directement 3 PV dès le tour un à un pion ») : un pion
   * entré ce tour-ci sur une case infectée (déplacement, poussée, arrivée en jeu, piège Baril) n'en subit que le PV de
   * l'entrée ; les dégâts de fin de tour (2, puis 3, 4…) commencent à la fin du tour suivant de son joueur où il y est
   * encore. Absent des parties d'avant : 1 PV à l'entrée et 2 à la fin du même tour.
   */
  infectionEpargneTourEntree?: boolean;
  /**
   * Un seul effet par case (demande de Julian du 19/12/2026 : « toutes les altérations ou effets de case prennent le pas
   * et enlèvent le dernier effet de la case ») : une case infectée, fleurie, cendrée ou détruite perd l'effet qu'elle
   * avait en recevant un autre (fleurir une case infectée la désinfecte). Les pièges, cachés, n'en retirent ni n'en
   * perdent. Absent des parties d'avant : les effets se cumulent.
   */
  effetCaseUnique?: boolean;
}

/** Avancement d'une quête dans une partie (son modèle est dans src/moteur/quetes.ts). */
export interface EtatQuete {
  /** Visible des deux joueurs : une de ses cartes révélatrices a été jouée. */
  revelee: boolean;
  /** Modèles des cartes de la quête déjà joués depuis la main, par joueur. */
  jouees: [string[], string[]];
  /** Joueurs qui l'ont terminée (et reçu sa récompense). */
  terminee: [boolean, boolean];
}

/**
 * Le deck d'un joueur : ses cartes et la divinité choisie à sa création. Un deck libre (outil de test du 12/12/2026,
 * retiré de la page à l'étape 5) échappe aux limites de taille et d'exemplaires ; le moteur l'accepte encore pour
 * rouvrir les parties sauvegardées avant, mais le serveur n'en reçoit plus.
 */
export interface DeckConstruit {
  cartes: string[]; divinite: Deck; nom?: string; libre?: boolean;
  /** Carte Empereur du deck (data/cartes/empereurs.json), hors des cartes ; absente : l'Empereur par défaut (EMPEREUR_PAR_DEFAUT). */
  empereur?: string;
  /** D'où vient le deck, pour que la page le retrouve dans son sélecteur : « depart:<id> » ou « mien:<id> » (étape 5). */
  ref?: string;
  /** Tutoriel (21/12/2026) : le deck n'est pas mélangé, la première carte de la liste est le dessus de la pile. */
  ordonne?: boolean;
}

/**
 * Decks en jeu : piles (index 0 = carte du dessus), divinité de chaque deck (elle nomme le deck dans les pioches et les
 * événements et donne le dos de ses cartes ; elle ne donne plus de faveur depuis le 13/12/2026), carte Empereur de
 * chaque joueur, et joueurs qui n'ont pas encore décidé de leur mulligan.
 */
export interface EtatDecksConstruits { piles: [Carte[], Carte[]]; divinites: [Deck, Deck]; empereurs?: [string, string]; mulligan: [boolean, boolean] }

export interface Pioche { joueur: IdJoueur; deck: Deck; cartes: Carte[] }

export interface ProductionEnAttente { batiment: string; valeur: number; decks: Deck[] }

export interface Resultat { vainqueur: IdJoueur | null; raison: string }

export interface Etat {
  /** 2 depuis le jeu en decks construits seul (12/12/2026 au soir) : une partie sauvegardée avant ne se rejoue plus. */
  version: 2;
  options: OptionsRegles;
  graine: number;
  /** État du générateur aléatoire (entier non signé 32 bits). */
  hasard: number;
  tour: number;
  joueurActif: IdJoueur;
  premierJoueur: IdJoueur;
  phase: Phase;
  /** Pioche en cours : avec Voyance, cartes regardées parmi lesquelles le joueur garde celle de son choix. */
  pioche: Pioche | null;
  /** Tour libre : la pioche du tour a-t-elle été faite ? */
  piocheFaite: boolean;
  empereursPlaces: [boolean, boolean];
  productionEnAttente: ProductionEnAttente[];
  pions: Pion[];
  batiments: Batiment[];
  joueurs: [EtatJoueur, EtatJoueur];
  /** Pions ayant consommé l'un des déplacements du tour. */
  pionsDeplaces: string[];
  casesDetruites: Case[];
  casesInfectees: Case[];
  /** Cases de ciel cendré (Khim Tay, 15/12/2026) ; absent dans une partie sauvegardée avant. */
  casesCendrees?: CaseCendree[];
  /** Cases fleuries (Filitus, 15/12/2026) : un pion qui y entre, ou qui y commence le tour de son joueur, se soigne de 1 PV. */
  casesFleuries?: Case[];
  pieges: Piege[];
  modificateurs: Modificateur[];
  /** Capacités en attente de résolution (la première est en cours). */
  file: Tache[];
  /** Compteurs des capacités limitées par tour, remis à zéro à chaque tour. */
  limites: Record<string, number>;
  /** Actifs utilisés ce tour par le joueur actif (options actifsPionsParTour et actifsBatimentsParTour). */
  actifsDuTour: { pions: number; batiments: number };
  /** Choix attendu d'un joueur : plus aucune autre action n'est possible avant sa réponse. */
  decision: Decision | null;
  /**
   * Dégâts subis pas encore signalés aux capacités « subit_degats » : remplie par combat.ts, vidée par resoudre().
   * Toujours vide entre deux actions.
   */
  degatsATraiter?: { victime: string; source: string; montant?: number }[];
  /** Pions arrivés en jeu dont les effets de case restent à appliquer (option effetsCaseArrivee) ; vide entre deux actions. */
  arrivees?: string[];
  /** Les capacités « à la fin du tour » sont en cours de résolution (un choix peut les suspendre) ; le tour finit ensuite. */
  finTourEnCours?: boolean;
  /** Empereurs dont l'identité a été révélée à l'adversaire (Vérité nue). */
  empereurRevele?: [boolean, boolean];
  rails?: Rail[];
  /** Marionnettes de chair : pendant ce tour, le lanceur fait les déplacements du joueur actif. */
  marionnettes?: { lanceur: IdJoueur; tour: number; fini: boolean } | null;
  /** Avancement des quêtes entamées, par id de quête (option quetes). */
  quetes?: Record<string, EtatQuete>;
  /** Decks des deux joueurs (option decksConstruits). */
  construits: EtatDecksConstruits;
  resultat: Resultat | null;
  prochainUid: number;
  /** Toutes les actions appliquées depuis la création : avec la graine et les options, elles suffisent à rejouer la partie. */
  historique: Action[];
  /**
   * Actif engagé qu'on peut encore annuler (demande de Julian du 19/12/2026 : « annuler au clic droit si on change
   * d'avis » pendant le choix d'une cible) : l'état d'avant l'actif, gardé tant que son joueur n'a fait que des choix
   * et que rien de caché ni de hasard n'est apparu (voir appliquer de partie.ts). Jamais envoyé aux joueurs.
   */
  renonciation?: { joueur: IdJoueur; source: string; avant: Etat };
}

// ---------------------------------------------------------------- actions

export type CibleAttaque = { pion: string } | { batiment: string };

export type Action =
  | { type: 'placer_empereurs'; joueur: IdJoueur; vrai: Case; faux?: Case }
  /** Pioche du tour, dans son deck : la carte va dans la main, ou, avec Voyance, le joueur la choisit (garder_carte). */
  | { type: 'piocher'; joueur: IdJoueur }
  | { type: 'garder_carte'; joueur: IdJoueur; index: number }
  | { type: 'choisir_production'; joueur: IdJoueur; batiment: string; deck: Deck }
  | { type: 'jouer_carte'; joueur: IdJoueur; carte: string; case?: Case; colonne?: number; x?: number }
  | { type: 'ameliorer'; joueur: IdJoueur; batiment: string }
  | { type: 'deplacer'; joueur: IdJoueur; pion: string; vers: Case }
  | { type: 'attaquer'; joueur: IdJoueur; pion: string; cible: CibleAttaque | { case: Case } }
  | { type: 'activer'; joueur: IdJoueur; source: string; capacite?: number }
  | { type: 'choisir'; joueur: IdJoueur; option: number }
  | { type: 'passer'; joueur: IdJoueur }
  | { type: 'defausser'; joueur: IdJoueur; cartes: string[] }
  /** Mode « un deck par joueur » : les cartes de la main de départ à remplacer (aucune : garder sa main). */
  | { type: 'mulligan'; joueur: IdJoueur; cartes: string[] }
  /** motif « temps » : le serveur l'applique après trop de tours finis par le chrono imposé (étape 7). */
  | { type: 'abandonner'; joueur: IdJoueur; motif?: 'temps' }
  /** Bac à sable (option bacASable) : ordre de test, permis à tout moment et à chaque joueur. */
  | { type: 'bac_a_sable'; joueur: IdJoueur; ordre: OrdreBacASable }
  /** Annule l'actif engagé dont on choisit la cible : la partie revient à l'état d'avant l'actif (Etat.renonciation). */
  | { type: 'renoncer'; joueur: IdJoueur };

/** Ordres du bac à sable : poser une carte ou un jeton, donner une carte, des ressources, retirer, fixer des PV ou un niveau. */
export type OrdreBacASable =
  | { op: 'poser'; modele: string; pour: IdJoueur; case?: Case; colonne?: number; arrivee?: boolean }
  | { op: 'main'; modele: string; pour: IdJoueur }
  | { op: 'ressources'; pour: IdJoueur; dollars?: number; faveurs?: Partial<Record<Deck, number>> }
  | { op: 'retirer'; cible: string }
  | { op: 'pv'; cible: string; pv: number }
  | { op: 'niveau'; batiment: string; niveau: 1 | 2 | 3 };

// ---------------------------------------------------------------- événements

export type Evenement =
  | { type: 'empereurs_places'; joueur: IdJoueur }
  // deck : la divinité du deck où l'on pioche ; null dans la vue de l'adversaire, qui ne sait pas quelle couleur on joue.
  | { type: 'cartes_regardees'; joueur: IdJoueur; deck: Deck | null; nombre: number }
  | { type: 'carte_gardee'; joueur: IdJoueur; deck: Deck | null; carte: Carte }
  | { type: 'debut_tour'; joueur: IdJoueur; tour: number }
  | { type: 'gain'; joueur: IdJoueur; ressource: 'dollars' | Deck; valeur: number; source?: string }
  | { type: 'phase'; phase: Phase }
  | { type: 'carte_jouee'; joueur: IdJoueur; carte: Carte; categorie: Categorie; pion?: string; batiment?: string }
  /** Quêtes : la quête apparaît aux deux joueurs ; une de ses cartes vient d'être jouée ; elle est terminée et ses cartes Récompense vont en main. */
  | { type: 'quete_revelee'; joueur: IdJoueur; quete: string }
  | { type: 'quete_avancee'; joueur: IdJoueur; quete: string; modele: string }
  | { type: 'quete_terminee'; joueur: IdJoueur; quete: string; cartes: Carte[] }
  | { type: 'effet_non_implemente'; joueur: IdJoueur; source: string; modele: string; brique?: string }
  | { type: 'sans_effet_utile'; joueur: IdJoueur; modele: string; source?: string }
  | { type: 'capacite'; joueur: IdJoueur; modele: string; source: string | null; declencheur: string }
  | { type: 'sans_cible'; joueur: IdJoueur; modele: string; source?: string }
  /** source : le pion ou le bâtiment dont l'effet pose la question (filtré par le Ciel cendré, voir vue.ts). */
  | { type: 'choix'; joueur: IdJoueur; modele: string; option: OptionDecision | null; secret?: boolean; source?: string }
  | { type: 'soin'; cible: string; montant: number }
  | { type: 'perte_pv'; cible: string; montant: number; raison: 'effet' | 'infection' }
  | { type: 'pioche_effet'; joueur: IdJoueur; deck: Deck | null; carte: Carte }
  | { type: 'carte_reprise'; joueur: IdJoueur; carte: Carte }
  /** Main pleine (option mainPleineDetruite) : la carte qui devait arriver en main est détruite, montrée aux deux joueurs. */
  | { type: 'carte_detruite'; joueur: IdJoueur; carte: Carte; origine: 'pioche' | 'reprise' | 'quete' }
  | { type: 'invocation'; joueur: IdJoueur; pion: string; modele: string; case: Case }
  | { type: 'infection'; cases: Case[] }
  | { type: 'desinfection'; cases: Case[] }
  /** Ciel cendré posé par ce joueur, ou dissipé (fin de sa durée). */
  | { type: 'cendre'; joueur: IdJoueur; cases: Case[]; dissipe?: boolean }
  | { type: 'floraison'; cases: Case[] }
  /** Un pion change de modèle (Marche de la forêt : un Arbre devient une Dryade). */
  | { type: 'transformation'; pion: string; de: string; modele: string }
  | { type: 'piege_pose'; joueur: IdJoueur; piege: string; case: Case | null }
  | { type: 'piege_declenche'; piege: string; type_piege: string; pion: string; case: Case }
  | { type: 'deplacement_force'; pion: string; de: Case; vers: Case }
  | { type: 'echange_position'; a: string; b: string }
  | { type: 'stats'; cible: string; atk?: number; pv?: number; deplacement?: number; portee?: number }
  | { type: 'mot_cle'; cible: string; mot: MotCle; retire?: boolean }
  | { type: 'types'; cible: string; types: string[] }
  | { type: 'de'; joueur: IdJoueur; faces: number; resultat: number }
  | { type: 'modificateur'; joueur: IdJoueur; modele: string; cible: CibleModificateur; genre: string; source?: string }
  | { type: 'main_regardee'; joueur: IdJoueur; cible: IdJoueur }
  | { type: 'echange_cartes'; joueur: IdJoueur; donnee: Carte; recue: Carte }
  | { type: 'deck_reordonne'; joueur: IdJoueur; deck: Deck | null; nombre: number }
  | { type: 'amelioration'; joueur: IdJoueur; batiment: string; niveau: number }
  | { type: 'deplacement'; pion: string; de: Case; vers: Case }
  | { type: 'attaque'; pion: string; cible: CibleAttaque }
  | { type: 'case_detruite'; pion: string; case: Case }
  | { type: 'empereur_revele'; joueur: IdJoueur; pion: string }
  | { type: 'rail_pose'; joueur: IdJoueur; cases: Case[] }
  | { type: 'piege_deplace'; joueur: IdJoueur; proprietaire: IdJoueur; de: Case | null; vers: Case | null }
  | { type: 'abri'; pion: string; tour: string; entre: boolean }
  | { type: 'controle'; joueur: IdJoueur; tour: number }
  | { type: 'eveil'; batiment: string; pion: string }
  | { type: 'degats'; victime: string; montant: number; source: string; raison: 'attaque' | 'explosion' | 'riposte' | 'effet' | 'piege' | 'infection' | 'fatigue' | 'poussee'; annule?: 'Bouclier' | 'Immunité' | 'Mal de l\'invocation'; reduit?: 'Blindé'; redirige?: string }
  | { type: 'elimination'; victime: string; modele: string; proprietaire: IdJoueur; batiment?: boolean; exil?: boolean }
  | { type: 'defausse'; joueur: IdJoueur; cartes: Carte[]; depuis?: 'deck' }
  /** Mode « un deck par joueur » : main de départ distribuée, puis mulligan (cartes rendues et reçues). */
  | { type: 'main_depart'; joueur: IdJoueur; cartes: Carte[] }
  | { type: 'mulligan'; joueur: IdJoueur; rendues: Carte[]; recues: Carte[] }
  | { type: 'fin_tour'; joueur: IdJoueur }
  | { type: 'fin_partie'; resultat: Resultat }
  | { type: 'actif_annule'; joueur: IdJoueur; source: string }
  | { type: 'bac_a_sable'; joueur: IdJoueur; ordre: OrdreBacASable };

export class ErreurRegle extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ErreurRegle';
  }
}
