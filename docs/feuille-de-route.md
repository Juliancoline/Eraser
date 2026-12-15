# Feuille de route

Chaque étape se termine par quelque chose de jouable ou de vérifiable. Cocher les cases au fil de l'avancement et noter la date.

## Étape 1 — Règles figées

- [x] Relire `CLAUDE.md` avec Julian et trancher les « Points ouverts ». (10/12/2026)
- [ ] Toute règle ajoutée ou changée est écrite dans `CLAUDE.md` avant d'être codée.

Fin de l'étape : plus aucun point ouvert bloquant pour le moteur de base. Atteinte le 10/12/2026 (reste à confirmer l'ordre de la pioche de départ, non bloquant).

## Étape 2 — Données des cartes structurées

- [x] Ajouter à chaque carte un ou plusieurs déclencheurs (à l'arrivée, à la mort, au début du tour, actif, aura, quand il élimine, quand il est soigné, quand il est déplacé…).
- [x] Traduire chaque effet en briques paramétrées (par exemple `infliger(cible, 3)`, `invoquer(jeton-goule, 2)`).
- [x] Marquer « effet spécial » les cartes qu'aucune combinaison de briques ne couvre. (10/12/2026 : 224 cartes traduites dans `data/effets/`, 9 effets spéciaux)
- [ ] Faire relire à Julian la traduction des cartes ambiguës : 5 questions générales et 30 cartes, listées dans `docs/relecture-effets.md`.

Fin de l'étape : 100 % des cartes ont des déclencheurs et des briques, ou la mention « effet spécial ».

## Étape 3 — Moteur sans effets

- [x] État de partie, plateau 8 × 8, zones de déploiement, rangée de bâtiments.
- [x] Déplacements et portées (H V, D, H V D, L, H, V), blocages, ligne de tir.
- [x] Les 12 mots-clés.
- [x] Empereur et Faux-Empereur, condition de victoire.
- [x] Tour complet : gain, pioche 3 garde 1, phases, limite de 3 déplacements, actifs, défausse à 10.
- [x] Dollars, faveurs, bâtiments, améliorations.
- [x] Hasard à graine, journal d'actions.
- [x] Tests du triangle de base : les duels doivent retrouver les résultats de la simulation (Guerrier bat Chevalier, Chevalier bat Archer, Archer bat Guerrier).

Fin de l'étape : une partie complète se joue à deux, chacun depuis son ordinateur, avec des cartes sans effet (décision de Julian : pas de jeu à deux sur un même écran). Atteinte le 10/12/2026 en local ; reste à héberger le serveur pour que les testeurs l'atteignent. Les sorts et les actifs se jouent et se paient, mais leur effet est signalé « non implémenté » jusqu'à l'étape 4. Les pions à statistiques « X » ne sont pas encore jouables.

## Étape 4 — Effets par vagues

- [x] Vague 1 : les 16 universelles et les 92 communes des 4 decks.
- [x] Vague 2 : les 64 rares.
- [x] Vague 3 : les 52 épiques et les effets spéciaux.
- [x] Un test automatisé par carte ; suivi « implémentée / testée » par carte.

Fin de l'étape : toutes les cartes sont jouables et testées. Terminée le 10/12/2026 : 224 cartes implémentées et testées (`docs/suivi-cartes.md`), réponses de Julian appliquées.

## Étape 5 — Outils de test

- [x] Mode bac à sable : poser n'importe quelle carte n'importe où, se donner des ressources, rejouer depuis un état sauvegardé. (10/12/2026 : panneau « Bac à sable », toujours actif en « Jouer seul », case à cocher à la création d'une partie en ligne ; points de sauvegarde, export et import d'un fichier.)
- [x] Annulation, journal lisible, survol des zones de déplacement et de dégâts. (10/12/2026 : annulation aussi en ligne dans une partie en bac à sable ; survol d'un pion = ses déplacements et sa portée.)
- [x] Simulations automatiques de duels et de petites armées, avec taux de victoire. (10/12/2026 : duels avec `npm run duels`, batailles de 1 à 8 pions par camp avec `npm run armees`, compositions au choix en arguments.)

## Étape 6 — En ligne

- [x] Serveur arbitre, parties en direct entre 2 joueurs invités par lien ou code. (10/12/2026, avancé à l'étape 3)
- [x] Vue filtrée par joueur (main, vrai Empereur, pièges, ordre des decks cachés). (10/12/2026)
- [x] Chrono par tour, reconnexion simple. (Reconnexion faite. Chrono : réglable dans le salon et affiché pendant le tour depuis le 11/12/2026 ; imposé dans les parties trouvées par la file depuis le 13/12/2026, où il finit le tour.)
- [x] Héberger le serveur à une adresse accessible aux testeurs. (13/12/2026 : Railway, https://jouer.erarer.fr.)
- [x] Mise à jour des cartes sans modifier le code. (10/12/2026 : « Atelier des cartes », artefact https://claude.ai/artifact/5PCiV8D1kNXG8QNN9Vm1Mw ; Julian y modifie les cartes, Claude reporte les modifications sur demande, voir `outils/atelier/LISEZMOI.md`. 11/12/2026 : les 5 jetons s'y modifient aussi.)
- [x] Interface reprise selon les remarques de Julian (10/12/2026) : nom ERASER, cartes sur le gabarit des anciennes cartes, couleurs des decks, tour en ordre libre avec les actions restantes mises en évidence, decks agrandis quand on peut piocher, ressources de chaque joueur de son côté, main adverse face cachée.
- [x] Deuxième série de remarques (10/12/2026 au soir) : +1 faveur du deck choisi à la pioche, pioche avant tout le reste, relances (« reroll »), main de départ d'un coup, Empereurs à 10 PV, 8 bâtiments communs qui donnent une relance au lieu de dollars, decks et choix en grand, icônes animées des actions restantes, son et animation à la mort d'un pion.
- [x] Troisième série (10/12/2026) : carte en grand au clic (loupe), réglage de la taille des cartes, infobulles des mots-clés et des ressources, animations (déplacements, cartes piochées et jouées, attaques, pouvoirs ciblés, ressources gagnées, bandeau de début de tour).
- [x] Quatrième série (10/12/2026) : un seul actif de pion et un seul actif de bâtiment par tour (sorts sans limite), pions bâtiments posables sur les 4 premières rangées, panneau des actions remplacé par un bouton de tour et un menu d'action posé sur le bâtiment ou le pion, animations du tour adverse ralenties (sort adverse lisible au centre), cases infectées marquées ☣, parties jouées au hasard dans les tests.
- [x] Refonte graphique (11/12/2026) : direction artistique « encre et parchemin » de Julian (`docs/direction-artistique/`) appliquée à tout le jeu : cartes, dos, pions ronds ivoire ou ébène, bâtiments carrés, plateau M4, écran de partie (grande carte à gauche pour lire, activer et améliorer ; pioches et cimetières à droite ; main et bouton du tour en bas), menu principal, salon de création avec réglages (chrono, bac à sable), fin de partie avec bilan et revanche, bibliothèque des 224 cartes, livret des règles, options (son, confirmation de fin de tour, aides au survol, vitesse des animations). L'atelier des cartes suit la même charte. Points à valider par Julian : voir « Direction artistique » dans `CLAUDE.md`.
- [x] Remarques sur la refonte (11/12/2026) : plus d'écran noir à chaque clic (les animations d'entrée ne rejouent plus), texte des cartes plus grand et plus contrasté, Empereurs marqués « Vrai » et « Leurre » pour leur propriétaire, main abaissée pendant la pose d'une carte (qui se glisse sous la forme de son jeton), historique avec cartes et flèches au survol, glisser-déposer refait (double aimanté, flèche, retour animé).
- [x] Atelier, deuxième série (11/12/2026 au soir) : création de cartes, de cartes « Récompense » et de jetons (« Nouvelle carte »), onglet « Quêtes » pour écrire les quêtes (collection `quetes` de la base de l'artefact), distances « de 2 à 4 cases » (`2-4 H V`) lues en clair, dessinées et appliquées par le moteur.
- [x] Première grande mise à jour des cartes par l'atelier (12/12/2026) : 170 cartes refaites par Julian et le jeton Muraille reportés dans `data/`, traductions réécrites, moteur complété (attaque en L, faveurs et decks au hasard, jetons posés comme pions bâtiments, tir par-dessus la Muraille, fin de tour, dégâts subis, bonus de portée, actifs multiples, prise de contrôle, faux Leopold, Piston de mort, victoire par effet), 224 cartes implémentées et testées (667 tests). Détail et réponses de Julian : `CLAUDE.md`, « Modifications et réponses de Julian du 12/12/2026 ».
- [x] Cinquième série de remarques (12/12/2026 au soir) : main limitée à 5 cartes, tout pion attaque un bâtiment à sa portée (la rangée de bâtiments compte comme une rangée de plus ; le Trébuchet les atteint), liseré de rareté sur les cartes (argent pour Rare, or pour Épique), ouverture de paquet à la pioche avec un effet pour les rares et les épiques, zoom du plateau à la molette, glisser un pion sur une cible hors de portée pour avancer puis attaquer, ressources de chaque joueur à droite du plateau à la hauteur de sa rangée de bâtiments.
- [x] Sixième série (12/12/2026, nuit) : vocabulaire (les dollars deviennent les Pièces d'Or, « PO » ; les relances deviennent les Prières ; identifiants internes inchangés), les 224 textes de cartes réécrits avec les mêmes mots et les mêmes tournures (convention dans `CLAUDE.md`, « Rédaction des cartes » ; aucun effet changé, traductions intactes), texte d'ambiance en italique au bas des cartes (champ `ambiance`, saisi dans l'atelier).
- [x] Ouverture du paquet (12/12/2026, nuit) : le paquet explose au lieu de se déchirer, et l'animation ne joue qu'une fois par pioche (pas après une Prière).
- [ ] À confirmer par Julian : les tournures où la réécriture dit en clair ce que le moteur fait déjà alors que l'ancien texte était ambigu (liste dans le compte rendu du 12/12/2026 : « un de vos Empereurs », « à la fin de votre tour », Saa Vie, Inflation, Temple des Dix, Le pirate aux fleurs…).
- [ ] À trancher avec Julian : le triangle de base de Filitus (le Guerrier Blindé n'est plus battu par l'Archer), et les 44 interprétations `a_relire` de `docs/relecture-effets.md`.
- [ ] Nettoyage du moteur : retirer le code en sommeil des anciens effets sans carte (Marionnettes de chair à l'ancienne, pion abrité de la Tour de siège, Rail), dans `src/moteur/` et `src/interface/`, une fois que Julian confirme qu'il n'y revient pas.
- [x] Système de quêtes dans le jeu (12/12/2026) : `data/quetes.json` et `data/cartes/recompenses.json` sont lus par le moteur (`src/moteur/quetes.ts`). Une quête reste cachée jusqu'à ce qu'une de ses cartes soit jouée depuis la main, apparaît aux deux joueurs (plaque dans la colonne de gauche, panneau « Quêtes », bandeau, journal) et met sa carte Récompense dans la main de celui qui la termine. Option de règle `quetes` (`joueur`, `commune`, `null`). Deux quêtes de Julian : « La compagnie de la Rose Ardente » et « La Darpha perdue ».
- [x] Cartes universelles refaites par Julian (12/12/2026) : 12 cartes reportées, retraduites et testées (Mercenaire, Avant-poste, Catapulte, Bélier de siège, Assassin royal, Garde du corps, Prière ouverte, Père Saltim, Bandages, Marché ambulant, Marché, Puissance divine) ; Œil de Filitus et Œil de Khim Tay renommés.
- [x] Septième série de remarques (12/12/2026) : le halo ne signale plus que les actifs vraiment utilisables (coût payable, pas déjà utilisé ; un bâtiment améliorable porte une flèche d'or), boutons « Activer » et « Améliorer » en clair sous la carte lue, quêtes en pastilles à droite du plateau (animation, bulle au survol avec le deck de chaque carte), zoom du plateau refait (commandes et mini-plan dans le rail, transition douce, bords adoucis), placement des Empereurs expliqué en deux étapes et jetons provisoires pour tout ce qui se pose en plusieurs temps (`decision.poses`), cartes entourées d'or seulement si elles peuvent vraiment être jouées. Le blocage signalé par Julian (« plus de carte jouable après une attaque ») n'a pas été reproduit : voir le compte rendu.
- [x] Équilibrage (12/12/2026) : parties complètes jouées par une IA (`src/simulation/partie.ts`) et tournoi entre decks (`npm run tournoi`, résultats dans `docs/simulations-decks.md` : classement des decks, premier et second joueur, cartes), onglet « Statistiques » de l'atelier (répartition, courbes de coût, force des pions selon leur coût, mots-clés, types), et correction d'un tirage refait après un choix de case (Saa Vie).
- [x] Mode « un deck par joueur », moteur (12/12/2026) : option `decksConstruits`, main de départ de 5 cartes avec mulligan, pioche d'1 carte de son deck, effets de pioche ramenés à son deck, vue filtrée, IA des simulations ; liste des cartes à revoir dans `docs/mode-deck-par-joueur.md`.
- [x] Mode « un deck par joueur », réponses de Julian (12/12/2026) : decks de 60 à 80 cartes, limites d'exemplaires par rareté, divinité choisie qui donne 1 faveur par tour (plus de faveur à la pioche), mulligan libre, fatigue quand le deck est vide.
- [x] Mode « un deck par joueur », six decks de départ (12/12/2026) : quatre à une divinité et deux à deux divinités, dans `data/decks-depart.json` et dans l'atelier (onglet « Decks de départ », modifiables par Julian), joués entre eux par l'IA (`npm run decks-depart`) ; liste des cartes à revoir pour ce mode dans `data/mode-deck-a-revoir.json` et dans l'atelier.
- [x] Atelier, onglet « Mots-clés et effets » (12/12/2026) : règle, rappel et valeurs des 12 mots-clés et des effets spéciaux du plateau, dans `data/lexique.json`, que le jeu lit (livret, infobulles, moteur) ; modifiables par Julian.
- [x] Report des modifications de Julian du 12/12/2026 au soir : 45 cartes revues pour le mode « un deck par joueur » (pioches dans son deck, faveurs au choix, Marché, Interdit, Désespoir, récompenses en sorts), nouvelle règle de Scan, liste des cartes à revoir vidée.
- [x] Un seul mode de jeu (13/12/2026, étape 2 ci-dessous) : choix du deck dans le salon et dans « Jouer seul », deck libre, écran du mulligan, pioche à une pile.
- [ ] À trancher avec Julian : les points d'équilibrage relevés le 12/12/2026 (`CLAUDE.md`, « Équilibrage : constats du 12/12/2026 »).
- [ ] À confirmer par Julian : les règles des quêtes (avancement par joueur ; la récompense en main, payée à son coût, est confirmée le 12/12/2026), et les interprétations des cartes modifiées le 12/12/2026 au soir (Athéisme, Floraison, Cité de Sang, Marché…). Voir `CLAUDE.md`, « Quêtes ».

Fin de l'étape : les testeurs de Julian jouent en ligne et renvoient leurs retours.

## Étape 7 — Jeu de cartes à collectionner

Décision de Julian du 12/12/2026 au soir : abandonner le jeu à 4 decks partagés et les Prières, puis passer à un jeu de cartes à collectionner (comptes, collection, paquets, decks construits). Plan accepté par Julian, à suivre dans l'ordre :

- [x] 1. Reporter les modifications de l'atelier (12/12/2026 au soir) : 45 cartes revues pour un deck par joueur, règle de Scan.
- [x] 2. Un seul mode de jeu, sans Prière (13/12/2026) : chaque joueur joue son deck (six decks de départ, ou un deck libre composé dans le navigateur, remplacé à l'étape 5 par « Mes decks »), choisi dans le salon ou dans « Jouer seul » ; main de 5 cartes et mulligan ; pioche d'1 carte de son deck (choix parmi 3 avec Scan) ; faveur de sa divinité au début du tour ; fatigue. Le jeu à 4 decks, les Prières, l'outil de duels et les anciennes sauvegardes sont retirés ; tests, simulations, tournoi (`npm run tournoi`), livret et documentation convertis. Éclipse reste sans effet, à refaire.
- [x] 3. Comptes et base de données persistante (13/12/2026). Réponses de Julian : connexion par pseudo, mot de passe et e-mail avec confirmation ; hébergement sur Railway avec un nom de domaine, e-mails par Resend. Base Postgres (PGlite en local et dans les tests), comptes complets (inscription, confirmation, connexion, mot de passe oublié, « Mon compte », suppression), pseudos dans le salon et la partie, parties gardées dans la base d'un déploiement à l'autre. `railway.json` ; guide pas à pas dans `docs/mise-en-ligne.md` ; mis en service par Julian le même jour à https://jouer.erarer.fr.
- [x] 4. La Collection (13/12/2026). Réponses de Julian : un compte est obligatoire pour jouer (la page s'ouvre sur la connexion) ; à son premier passage, le joueur choisit un des six decks de départ et en reçoit toutes les cartes (le tutoriel viendra avant, plus tard) ; un code des testeurs (variable `CODE_TESTEUR`) ouvre toutes les cartes ; la bibliothèque devient la « Collection », avec « Seulement mes cartes » ; au-delà de la limite d'un deck, un exemplaire de plus arrive en foil, puis en full art, puis en full art foil, puis plus rien (versions comptées, sans dessin pour l'instant). On ne joue que les cartes qu'on possède (salon, « Jouer seul », deck libre). Restent à définir avec Julian : les paquets offerts au départ, la monnaie, le dessin des versions.
- [x] 5. Éditeur de decks (13/12/2026). Réponses de Julian : decks enregistrés sur le compte, et plus rien dans le navigateur (parties en cours, « Jouer seul », sauvegardes) ; six decks au plus ; 60 cartes exactement ; un deck incomplet ou dont on n'a pas les cartes s'enregistre mais reste grisé ; on peut copier la liste d'un autre (code de deck) ; glisser-déposer « comme Hearthstone » ; loupe en 3D qu'on fait tourner à la souris ; deck libre retiré ; ni poussière ni création de carte pour l'instant. Détail : `CLAUDE.md`, « Decks du joueur ».
- [x] Ajustements avant l'étape 6 (13/12/2026, demande de Julian) : les Empereurs deviennent une catégorie de carte (chaque deck en choisit un, hors des 60 cartes ; ses statistiques et capacités font celles du vrai et du Faux-Empereur ; obtenus au taux d'une épique ; l'Empereur témoin 1/10 offert à tous, en attendant le set de dix de Julian) ; la faveur de divinité au début du tour est retirée ; les quêtes entrent dans la construction des decks (onglet « Quêtes » de l'éditeur, « Ajouter les cartes au deck », tri par cartes possédées) ; « Mes decks » montre la liste d'un deck au clic, la carte au survol, et « Modifier » ; bouton « ‹ Retour » toujours visible sur les écrans, pages trop hautes qui défilent ; l'atelier crée des Empereurs et choisit celui des decks de départ.
- [x] 6. Paquets et économie (13/12/2026, en place ; chiffres à définir par Julian). Réponses de Julian : paquets mélangés de 5 cartes sans rare garantie ; paquets spéciaux par divinité ; paquets à rare garantie et paquets épiques à épique garantie ; taux de tirage par rareté, et des versions « full art » et holographiques, à définir (nouveaux visuels des cartes à venir) ; Empereurs au taux d'une épique ; ni poussière ni création de carte. Fait : monnaie (« écus ») gagnée en fin de partie en ligne, menu « Boutique » (achat, paquets à ouvrir, ouverture animée), quatre types de paquets (Paquet d'ERASER, Paquet de divinité, Paquet d'argent, Paquet d'or), versions foil et full art tirées à l'ouverture, protection contre les doublons, cinq paquets offerts au départ. Toutes les règles sont dans `data/paquets.json`, proposées par Claude ; Julian les règle dans l'onglet « Paquets » de l'atelier (avec un simulateur), Claude les reporte (`appliquer.ts --paquets`). Détail : `CLAUDE.md`, « Paquets et économie ».
- [ ] Paquets : Julian définit les taux, les prix, les gains et le cadeau dans l'atelier ; dessins des versions foil et full art à venir avec sa mise à jour « spécial, foil et full art ».
- [x] Ajustements du 13/12/2026 : le mot-clé Scan devient Voyance (cartes, traductions, lexique, moteur, interface, atelier) ; main de départ de 7 cartes et main limitée à 7 (5 auparavant). Les chiffres des paquets se règlent dans l'atelier seulement, sans réglage dans le jeu (réponse de Julian).
- [x] 7. Mise en relation des joueurs (13/12/2026). Réponses de Julian : file amicale seule, bouton « classée » grisé (« Prochainement ») ; chrono de 90 secondes, à revoir après les tests ; classement plus tard ; l'adversaire trouvé montré par son pseudo, sa cote et un dos de carte, sans sa divinité ; profil au clic sur un pseudo ; discussion en partie. Fait : « Trouver un adversaire », chrono imposé (fin de tour forcée, abandon après 3 tours manqués), « Abandonner », divinité de l'adversaire cachée jusqu'à la fin, discussion, profils, réglages dans l'atelier (section « Parties en ligne »). Détail : `docs/etape-7-mise-en-relation.md` et `CLAUDE.md`, « Mise en relation ».
- [ ] Parties classées : cote, classement, file « Classée » (plus tard, demande de Julian).
- [ ] Chrono des parties trouvées : Julian ajuste les durées après les tests (atelier, section « Parties en ligne »).
- [x] Mode « Beta test » (13/12/2026, demande de Julian) : un mode de jeu à part pour essayer les ajustements de règles (`data/beta-test.json`, `src/moteur/beta.ts`) ; entrée du menu, écran qui liste les règles à l'essai, type de partie de « Trouver un adversaire » (file à part), interrupteur du salon et de « Jouer seul », étiquette en partie, chapitre du livret. Premier essai : plus de limite d'actif de pion ni de bâtiment par tour. Détail : `CLAUDE.md`, « Mode Beta test ».
- [x] Atelier : filtre de coût « 0 » à « 7+ » comme dans le jeu, dans « Cartes » et « Statistiques » (14/12/2026, demande de Julian).
- [x] Pioche automatique au début du tour (Voyance : le choix s'ouvre aussitôt) et main de 10 cartes au plus (14/12/2026, demande de Julian).
- [x] Beta test : plateau de 9 rangées (14/12/2026, demande de Julian) ; la rangée du milieu n'est la moitié d'aucun joueur (confirmé par Julian).
- [x] Infobulles dans le texte des cartes : effets du plateau (case infectée, pièges, case détruite, déplacement forcé) et aperçu des jetons (14/12/2026, demande de Julian).
- [x] Main pleine comme dans Hearthstone : une carte qui arrive dans une main de 10 cartes est détruite, et les deux joueurs voient laquelle ; plus de défausse à la fin du tour (14/12/2026, demande de Julian).
- [x] Collection et decks en un seul écran : grille qui défile, tri par coût, clic pour ajouter au deck, liste du deck rangée par nature (Empereur, pions, sorts, bâtiments) et par coût, nombres de chaque nature (14/12/2026, demande de Julian).
- [x] Panneau « Histoire » à côté de la carte en grand (clic droit), et champ « Histoire de la carte » (`lore`) dans l'atelier (14/12/2026, demande de Julian).
- [ ] Écrire l'histoire des cartes dans l'atelier (Julian).
- [x] Beta test : mal de l'invocation contre les Empereurs (un pion arrivé ce tour n'attaque pas les Empereurs) et mot-clé Enragé, qui y échappe (14/12/2026, demande de Julian).
- [ ] Donner Enragé à des cartes (Julian, dans l'atelier : texte « Passif : Enragé. »), puis juger la règle en partie Beta test.
- [x] Poussée bloquée : un pion repoussé contre un obstacle subit 1 dégât par case manquante, le pion qui l'arrête 1 de moins ; aussi pour vos pions qui avancent avec Grande marée et Ödos (14/12/2026, demande de Julian).
- [x] Decks de 40 cartes (15/12/2026, demande de Julian ; 60 auparavant) et six decks de départ refaits pour cette taille : 26 communes, 10 rares et 4 épiques chacun, mêmes `id` (`docs/mode-deck-par-joueur.md`, « Six decks de 40 cartes »). Les decks enregistrés de plus de 40 cartes se lisent encore, grisés.
- [ ] Decks de départ de 40 cartes : Julian les juge en partie et dit si les comptes existants doivent recevoir les cartes de la nouvelle version de leur deck de départ.
- [ ] Propositions de cartes (14/12/2026, `docs/propositions-cartes-14-12.md`) : Julian trie les 37 propositions ; celles qu'il garde sont créées dans l'atelier, puis reportées, traduites et testées.
- [ ] Mode Beta test : Julian confirme les interprétations (écus et profil comme une partie amicale) et dit s'il veut régler les règles du mode dans l'atelier.
