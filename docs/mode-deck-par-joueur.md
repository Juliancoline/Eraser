# Un deck par joueur

Demande de Julian du 12/12/2026 : préparer, à côté du jeu à 4 decks partagés, un mode où chaque joueur construit son deck et ne pioche que dans le sien (option de règle `decksConstruits`).

Depuis le 13/12/2026 (étape 2 du passage au jeu de cartes à collectionner, décision de Julian du 12/12/2026 au soir), c'est le seul mode de jeu : le jeu à 4 decks partagés et les Prières ont été retirés du moteur, de l'interface, des simulations et des tests. Ce document en garde l'histoire : les sections « Cartes à revoir » décrivent l'état d'avant la révision de Julian.

## Règles en place dans le moteur

Règles de la demande de Julian et de ses réponses du 12/12/2026.

| Point | Règle | Option |
| --- | --- | --- |
| Construction | Chaque joueur construit son deck : 40 cartes (depuis le 15/12/2026 ; 60 depuis l'étape 5 du 13/12/2026, de 60 à 80 auparavant), 3 exemplaires au plus d'une même carte commune, 2 d'une rare, 1 d'une épique. Aucune autre limite : nombre de divinités, d'épiques ou de cartes universelles libres. | `decksConstruits`, `tailleDeck`, `exemplairesParRarete` |
| Divinité et Empereur | Jusqu'au 13/12/2026, le joueur choisissait une divinité et en gagnait 1 faveur au début de chacun de ses tours. Depuis (demande de Julian), cette faveur est retirée et chaque deck choisit une carte Empereur, hors de ses 60 cartes, dont les capacités la remplacent (voir CLAUDE.md, « La carte de l'Empereur ») ; la divinité se déduit du deck et ne donne plus que le dos des cartes. Le 15/12/2026, Julian rétablit 1 faveur au début du tour, de la divinité de l'Empereur. | `faveurDiviniteParTour: 1` (0 du 13 au 15/12/2026), `diviniteFaveur`, `DeckConstruit.empereur` |
| Faveurs à la pioche | Aucune : ni à la pioche du tour, ni à la main de départ. Les autres faveurs viennent des bâtiments et des effets des cartes. | — |
| Decks | Chaque joueur ne pioche que dans son deck, mélangé au début de la partie. | — |
| Main de départ | 7 cartes, piochées après le placement des Empereurs (5 jusqu'au 13/12/2026). Main limitée à 10 cartes depuis le 14/12/2026 : une carte qui arrive dans une main pleine est détruite (7 du 13/12/2026 au 14/12/2026, 5 auparavant). | `cartesDepart: 7`, `tailleMainMax: 10` |
| Mulligan | Libre, une fois : le joueur choisit les cartes de sa main à remplacer (aucune, certaines ou toutes). Elles retournent dans le deck, qui est mélangé, puis il en pioche autant. Chaque carte ne se remplace qu'une fois. Le premier joueur décide d'abord, puis le second. | `mulligan` |
| Pioche du tour | 1 carte, prise sur le dessus de son deck, à chaque tour, premier tour du premier joueur compris. | `cartesRegardees: 1` |
| Voyance (« Scan » jusqu'au 13/12/2026) | Règle de Julian du 12/12/2026 au soir : chaque carte piochée (pioche du tour ou effet) est choisie parmi 3 cartes du dessus du deck, plus 1 par autre source de Voyance ; les autres passent sous le deck. (D'abord : 2 cartes au lieu d'1.) | — |
| Deck vide | Fatigue : au début de chacun de ses tours, chacun de ses Empereurs subit 1 dégât (dégât ordinaire : Bouclier et Blindé s'appliquent, comme pour « perd 1 PV »). La fatigue peut faire perdre la partie. | `fatigue` |
| Effets de pioche | « Un deck au choix », « un deck aléatoire », « le deck Héra » ou « chacun des 4 decks » désignent toujours le deck du joueur. « 1 carte de chacun des 4 decks » donne 4 cartes. | — |

Ces règles sont les valeurs par défaut de `src/moteur/regles.ts` ; une partie se crée avec `creerPartie({ graine, options: { decksConstruits: [deckA, deckB] } })` (`deckDepart(id)` de `src/moteur/decks-depart.ts` donne un deck de départ). L'IA des simulations les joue : `jouerPartieIA({ graine, decks: [deckA, deckB] })`. Tests : `tests/deck-par-joueur.test.ts`.

Interface (13/12/2026) : chaque joueur choisit son deck dans le salon (ou les deux decks pour « Jouer seul ») parmi les six decks de départ et ses decks de « Mes decks » (enregistrés sur son compte depuis l'étape 5 ; le deck libre du navigateur est retiré) ; écran du mulligan après le placement des Empereurs ; pioche du tour d'un clic sur son deck (choix parmi les cartes regardées avec Voyance). Les Prières n'existent plus.

## Réponses de Julian (12/12/2026)

1. Construction : de 60 à 80 cartes (60 exactement depuis le 13/12/2026) ; 3 exemplaires au plus d'une commune, 2 d'une rare, 1 d'une épique. Rien n'empêche un deck plein d'épiques ou de divinités.
2. Pas de faveur à la pioche. Le joueur choisit une divinité en créant son deck et en gagne 1 faveur au début de chaque tour. (Retiré le 13/12/2026 : les Empereurs-cartes remplacent cette faveur.)
3. Mulligan libre : chaque carte peut être remplacée une seule fois.
4. Le premier joueur pioche à son premier tour.
5. Deck vide : fatigue, les Empereurs perdent 1 PV au début du tour.
6. Le nouveau sens des Prières et de Scan convient. (Les Prières ont ensuite été retirées, le 12/12/2026 au soir.)

## Decks de départ et decks de référence (20/12/2026)

Demande de Julian : « Arrêtons de les appeler des decks de départ. Ces decks n'ont pas vocation à être destinés au nouveau joueur mais seulement à tester l'équilibrage. Laisse seulement cinq deck de départ (khim tay araignée, Hera infection, Filitus erasias, Renanda mouvement piege, Filitus humain, Khim Tay/hera zal'dry). Tous les autres ne seront plus disponible gratuitement […] ce seront des deck de référence. Ces deck de référence ne seront pas limiter par un nombre fixe de rare ou épique. Tu peux tous les retravailler pour les améliorer et tente d'inclure le maximum de carte. […] Essaie toujours de faire les decks les plus forts possible. »

- Decks de départ (offerts à la création du compte, `"depart": true`) : les six de la liste de Julian (il en annonce cinq et en nomme six ; les six sont gardés) : La Toile de Khim Tay, La Peste rouge, L'Aube d'Eraserias, Les Pirates de la Baie, La Garde des Hommes, L'Essaim de la nuit. Leurs listes ne changent pas (règle du 16/12/2026 : un deck de départ ne perd pas de carte pour la méta).
- Decks de référence (16) : pas offerts, jouables par l'Ordinateur, copiables par un joueur qui a les cartes. 40 cartes et les limites d'exemplaires (3 / 2 / 1), sans parité des raretés. Les huit autres anciens decks de départ, les trois anciens decks libres (`data/decks-libres.json` est retiré) et cinq decks nouveaux.

### Mesures

Petites séries contre des adversaires fixes (les six decks de départ, La Légion dorée, La Nuée écarlate et L'Arsenal, plus le miroir), 4 parties par affiche (36 parties décidées par deck, environ ± 16 points), styles de l'IA selon l'archétype, parties jusqu'au bout. Les chiffres comparent des versions entre elles ; le grand tournoi viendra au signal de Julian.

| Deck | Première version | Version retenue |
| --- | --- | --- |
| La Compagnie franche | 25 % (44 % contre tous les decks) | 58 % |
| Le Conclave des voiles | 39 % | 50 % |
| Les Jardins de Slaviri | 25 % (Empereur Filitus : les cartes à faveur Khim Tay ne se jouaient pas) | 81 % (Empereur Khim Tay) |
| Le Sabbat de sang | 28 % (aucune faveur Renanda : Vampires, Silence et Marionnettes injouables) | 53 % |
| Les Naufrageurs | 66 % contre tous les decks | 81 % puis 75 % |

Les cinq premières versions avaient des cartes mortes, faute de la faveur qu'elles demandent : chaque deck nouveau a maintenant un bâtiment à 1 PO qui produit chacune des faveurs qu'il dépense (Bateau pirate pour le Conclave et le Sabbat), ou un Empereur de la bonne divinité.

### Les cinq decks nouveaux

**La Compagnie franche** (`reference-compagnie-franche`, Humains universels · agressif ; Empereur Rakrygma - le Pouvoir et l'Impuissance). Une troupe de mercenaires payée en Pièces d'Or : Guerriers, Chevaliers, Archers et Mages à 1 PO, que Rakrygma et les Porte étendard rendent bien plus solides, appuyés par des Moines, des Catapultes et des Assassins royaux.

Plan : Poser les Chemins de la victoire, les Casernes et les Ports des bandits, déployer chaque tour plusieurs Humains à 1 PO, puis les Porte étendard et le Meneur de troupe ; les Assassins royaux et les Catapultes finissent les Empereurs adverses.

Pions : 3 Guerrier, 3 Canon, 2 Soldat Haut-Homme, 3 Archer, 3 Mage, 2 Porte étendard, 1 Meneur de troupe, 2 Flèche des Hommes, 2 Assassin, 2 Assassin royal, 3 Moine, 2 Catapulte, 1 Père Saltim, 1 Avant-poste. Sorts : 1 Soudoiement, 1 Bouclier. Bâtiments : 3 Caserne, 3 Chemin de la victoire, 2 Port des bandits.

**Le Conclave des voiles** (`reference-conclave-des-voiles`, Contrôle de Khim Tay · contrôle ; Empereur Khim Tay - la Vie et la Mort). Les mages de l'Empire défont ce que l'adversaire construit : Privation, Révélation, Démolition et Mort, des Oracles et Umis Grise pour trouver la bonne réponse, Aktiss, Amrar'Ga et Zarenror'Rith pour frapper.

Plan : Poser les Bibliothèques et les Mers des sirènes, garder la ligne avec les Soldats des cendres et les Archers du Val'Helm, répondre à chaque menace par un sort, puis lancer les épiques quand l'adversaire n'a plus rien.

Pions : 3 Soldat des cendres, 3 Archer du Val'Helm, 2 Oracle de l'Empire, 2 Protecteur du Val'Naär, 2 Umis Grise, 1 Contrebandière, 2 Tour des corbeaux, 1 Calamité, 1 Sirius Brimstone, 1 Aktiss Sombr'Hol, 1 Amrar'Ga, 1 Zarenror'Rith, 1 Huacoàlt - Misère, 2 Amon Akar, 2 Percepteur de l'empire. Sorts : 1 Privation, 1 Démolition, 2 Mort. Bâtiments : 3 Bibliothèque interdite, 2 Bateau pirate, 2 Mer des sirènes, 1 Cité des corbeaux, 1 Les trois cœurs d'Animenor, 2 Marché ambulant.

**Les Jardins de Slaviri** (`reference-jardins-de-slaviri`, Murs et soins · contrôle ; Empereur Khim Tay - la Vie et la Mort). Filitus et Khim Tay ensemble : les Wryäd, immobiles et Magnétiques, tiennent le centre, Mer des Hommes renforce chaque pion, Erik fait payer l'adversaire, les Sorcières Yül grandissent derrière les murs.

Plan : Poser Slaviri, Mer des Hommes, Temples et Arfia, fermer le milieu avec les Wryäd, tirer avec les Archers et les Sorcières Yül, Trêve contre les decks de sorts, puis Iflöris, Calamité et les Ionde pour finir.

Pions : 3 Wryäd, 3 Sorcière Yül, 2 Erik De Fontaine, 1 Iflöris - Reine des fleurs, 2 Ionde des jungles, 3 Soldat Haut-Homme, 3 Archer du Val'Helm, 3 Soldat des cendres, 2 Golem de pierre, 2 Amon Akar, 1 Calamité, 2 Tour des corbeaux. Sorts : 2 Trésor, 1 Reconstruction, 2 Mort. Bâtiments : 2 Slaviri, 2 Mer des Hommes, 2 Temple des Neuf, 2 Arfia.

**Le Sabbat de sang** (`reference-sabbat-de-sang`, Sang et sacrifices · agressif ; Empereur Héra - la Jouissance et la Souffrance). Héra et Renanda : les Vampires des Béants frappent deux fois, les Fidèles d'Héra font exploser la mêlée, la Cité de Sang et les Tours rouges tiennent les colonnes ; Sang, Usurpation et Grande peste renversent une partie.

Plan : Poser les Autels et le Silence, blesser son Empereur pour piocher et poser les Sangsues gratuitement, envoyer les Vampires et les Zal'Dry, puis Marionnettes de chair pour tout jeter vers l'Empereur adverse.

Pions : 3 Vampire des Béants, 2 Fidèle d'Héra, 2 Tour rouge, 1 Mur de ronces, 3 Sangsue Géante, 3 Zal'Dry corrompu, 1 Amélia Rasdera, 3 Prêcheur de Za'lelelele. Sorts : 1 Sang, 1 Usurpation, 1 Clonage, 2 Marionnettes de chair, 1 L'ère d'Héra, 2 Saignée, 2 Baiser d'Héra. Bâtiments : 1 Cité de Sang, 2 Silence, 2 Bateau pirate, 3 Autel du sacrifice, 2 Pluie de Sang, 2 Antiquaire.

**Les Naufrageurs** (`reference-naufrageurs`, Bombes et Désespoir · milieu de partie ; Empereur Renanda - Reine des Profondeurs). Renanda sème des bombes partout : Poi, Errol, Sans Honneur et Bombe en posent, l'Homme de science pioche à chaque piège, les Tours à vapeur et Le Sinathesïa repoussent l'adversaire dessus, et Désespoir vide le plateau.

Plan : Poser Poi, Bateaux pirates et Mers des naufragés, couvrir le milieu de bombes, repousser et attirer les pions adverses dessus, puis jouer Désespoir quand l'adversaire a plus de pions que vous.

Pions : 3 Sans Honneur, 3 Pirate de la Baie, 3 Arquebusier de la Baie, 2 Le Sinathesïa, 2 Echo des abysses, 1 Désespoir, 2 Errol, 2 Homme de science, 1 Vizius - Dieu Serpent, 3 Tour à vapeur. Sorts : 1 Bombe, 1 Téléphérique, 1 Chaîne d'ancre, 1 Explosif, 1 Longue vue, 1 Nouveau départ, 2 Arme à feu. Bâtiments : 3 Poi, 2 Bateau pirate, 2 Mer des naufragés, 2 Port des aventuriers, 1 Hodora.

### Decks de référence retouchés

Chaque retouche mesurée contre la version d'avant (mêmes adversaires, deux séries de 36 parties pour la version d'avant, une pour la nouvelle), gardée si elle fait au moins aussi bien ; un exemplaire des cartes qui ne sont dans aucun autre deck est gardé (Saa Vie, Trébuchet, Nouveau Huvry'Or) :

- La Crypte éternelle (64 % → 72 %) : 2 Moissons (presque jamais jouées), la Muraille noire et 2 Spectres du Väal remplacés par 2 Protecteurs du Val'Naär (+1 ATK par jeton Tombe), 2 Casernes et un 3e Archer du Val'Helm.
- La Batterie de la Baie (46 % → 50 %) : Butin de guerre (jamais joué par l'IA) et un Trébuchet remplacés par un 3e Canon et une 3e Caserne.
- L'Atelier Desäng (52 % → 64 %) : Champ de mines et Abordage (jamais joués par l'IA) remplacés par 2 Sans Honneur.
- Le Pacte de chair (33 % → 44 %) : 2 Nouveaux Huvry'Or remplacés par Ymrid - Premier Huvry'Or et Rayta - Alpha Iondes.
- Essayées sans être retenues : La Couronne d'épines (Cité de Sang et Tour rouge à la place des Amélia : 61 % contre 52 %, dans le bruit de la mesure, et c'est un deck refait par Julian le matin même : à lui de choisir), Le Bosquet sacré (Iflöris et Ionde des jungles à la place de Marche de la forêt et de Grâce collective : 31 % contre 33 %, et Marche de la forêt n'est dans aucun autre deck), La Brume des contrebandiers (Umis Grise, Contrebandières, Mer des sirènes et Amon Akar à la place de Moisson, Loup Le Baud, Neona Raxh et Butin de guerre : 33 % contre 44 %), Les Yeux du Val'Helm (Amrar'Ga à la place de Vérité : 56 % contre 62 %).
- La Légion dorée, La Nuée écarlate et L'Arsenal ne changent pas (déjà parmi les plus forts).

### Cartes dans aucun deck

27 cartes sur 285 (82 avant). Elles n'ont pas trouvé de place sans affaiblir un deck :

- Coût de trois divinités, qui demanderait un deck à trois couleurs (avec L'inconnue, par exemple) : Prolifération, Souffle de vie, Colonisation, Éveil des pierres, Possession, Sarar, Éclipse, Grande marée, Polythéiste, Cœur de la forêt, et dans une moindre mesure Repli ordonné et Repêchage (Filitus et Renanda).
- Jamais jouées par l'IA quand elles étaient dans un deck : Trêve, Révélation, Plan de la ville, Tour de passe-passe.
- Essayées puis retirées, parce qu'elles affaiblissaient leur deck : Grande peste (elle tue aussi vos pions), Élixir de corruption, Voile des muettes, Chevalier, Colosse.
- Sans deck à leur mesure : Le fléau - Maladie vivante (il faut beaucoup de cases infectées : La Peste rouge, deck de départ, ne change pas), Dresseur de bête (aucun deck de Bêtes), Marché, Prière ouverte, Prêcheur de la bonne parole, Eclaireur.

## Quatorze decks de départ (16 et 17/12/2026)

Demande de Julian : « Réinitialise les decks de départ, tu en feras dix. Tu rajouteras comme convenu un peu plus de bâtiments, entre 8 et 15 en fonction du build. Respecte toujours la parité entre les raretés avec une marge d'erreur si tu veux. Tu peux les faire s'affronter pour me donner des résultats. Tu feras tous tes tests avec les règles de la béta. » Il a donné neuf thèmes, numérotés de 1 à 10 sans le n° 8 : le n° 8 (forteresse et artillerie, Filitus et Renanda) est un choix de Claude, qui reprend l'ancienne Batterie de la Baie.

Un onzième deck, L'Aube d'Eraserias, s'y ajoute le soir même (voir « Le onzième deck »), puis deux bicolores le 17/12/2026 (voir « Deux bicolores de plus ») et un deck Khim Tay Rayon X le même jour (voir « Le quatorzième deck »). Les six anciens `id` sont gardés pour les thèmes les plus proches (les comptes désignent leur deck de départ par son `id`) ; huit sont nouveaux. Chaque deck a exactement 26 communes, 10 rares et 4 épiques (aucune marge n'a été nécessaire) et de 9 à 13 bâtiments, plus pour les decks lents (12 pour les Arbres, 13 pour la forteresse) que pour les decks agressifs (9). Composition revue après les reports de l'atelier et vérifiée le 16/12/2026 au soir (voir « Vérification des decks »), revue le 17/12/2026 et le 20/12/2026 (voir ces sections). Le tableau suit les listes du 20/12/2026. Vérifié par `tests/deck-par-joueur.test.ts`.

| N° | Deck | Empereur | Archétype | Pions / sorts / bâtiments | Épiques | Rares |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | La Couronne d'épines (`depart-hera-souffrance`) | Héra - la Jouissance et la Souffrance | Souffrance · agressif | 20 / 10 / 10 | Lune rouge, Zajaex'us, Adlmarad - la Domination, Rosariel - l'enfant maudit | Portail de Morgul ×2, Amélia Rasdera ×2, Baiser d'Héra ×2, Scarification ×2, Bénédiction Zal'Dry ×2 |
| 2 | La Toile de Khim Tay (`depart-khim-tay`) | Dirakäs - Mère des Araignées | Araignées · agressif | 21 / 10 / 9 | Lila - l'enfant perdue, Anemos, Zarenror'Rith, Œil de Khim Tay | Muraille noire, Tiseuse de toile ×2, Mère pondeuse ×2, Couvée ×2, Kal'Go, Loup Le Baud, Pris dans la toile |
| 3 | Les Pirates de la Baie (`depart-renanda`) | Renanda - Reine des Profondeurs | Déplacements et pièges · milieu de partie | 21 / 10 / 9 | Siphon des abysses, Vizius - Dieu Serpent, Ödos - Père des titans, Abordage | Port des aventuriers, Baie des confédérés, Champ de mines ×2, Errol ×2, Zam Man - l'Hypocrisie ×2, Surchauffe, Inversement |
| 4 | Le Bosquet sacré (`depart-filitus`) | Filitus - Vie Éternelle | Arbres · contrôle | 20 / 8 / 12 | Filitu'Hoi, Mélène - Mère des Natures, Marche de la forêt, Hyndarr - Reine des montagnes | Premier Arbre ×2, Fôrêt enchanté ×2, Moxya des larmes ×2, Cernutolt ×2, Sœur des feuilles ×2 |
| 5 | L'Essaim de la nuit (`depart-hera-khim-tay`) | Deonna - l'Équilibre et le Chaos | Zal'Dry et sacrifices · agressif | 15 / 15 / 10 | Lune rouge, Za'Lelelele, Zajaex'us, Adlmarad - la Domination | Cité Rouge ×2, Bel'Gu - Garde royale ×2, Z'bela - le Traître ×2, Etel Lefeuvre-Lelenya, Bénédiction Zal'Dry ×2, Clonage |
| 6 | La Crypte éternelle (`depart-khim-tay-cimetiere`) | Khim Tay - la Vie et la Mort | Cimetière et Tombes · milieu de partie | 23 / 7 / 10 | Crypte de la Cité Éternelle, Saa Vie - Roi des Immortelles, Meaver'Sal, Calamité | Muraille noire, Fossoyeur du Val'Naär ×2, Funérailles ×2, Amon Akar ×2, Mort, Belleville, Sirius Brimstone |
| 7 | La Garde des Hommes (`depart-filitus-humains`) | Filitus - Vie Éternelle | Humains et grosses cartes · milieu de partie | 25 / 5 / 10 | Ahvaïn, Rodrygue IV - Roi des hommes, Hyndarr - Reine des montagnes, Œil de Filitus | Plaine de la Victoire ×2, Porte étendard ×2, Jathot - le Libérateur ×2, Meneur de troupe, L'ère de Filitus, Enraciné, Belleville |
| 8 | La Batterie de la Baie (`depart-filitus-renanda`) | Mazmur - la Paix et la Guerre | Forteresse et artillerie · contrôle | 23 / 4 / 13 | Hodora, L'Humanité, Ödos - Père des titans, Butin de guerre | Forteresse ×2, Belleville, Catapulte ×2, Bélier ×2, Canon supérieur ×2, Capitaine Kraes Miakrevi |
| 9 | La Peste rouge (`depart-hera`) | Hastur - la Perpétuation et l'Extinction | Infection · agressif | 24 / 7 / 9 | Lisvall'Ba - la peste vivante, Umsurg - la Contagion, Zajaex'us, Lune rouge | Portail de Morgul ×2, Assassin rouge ×2, Porteur d'Hépo ×2, Vasile Davorin ×2, Bête d'Hépo, Fléau des rois |
| 10 | L'Atelier Desäng (`depart-renanda-automates`) | Rakrygma - le Pouvoir et l'Impuissance | Nash Mur et assassins · combo | 23 / 7 / 10 | Tenue Maïk, Meerymah - Tueuse de dieu, Leopold De Ponce, Abordage | Baie des confédérés ×2, Qhaaris - L'harmonie ×2, Zam Man - l'Hypocrisie ×2, Harnais volant, Champ de mines, Moine Maïk ×2 |
| 11 | L'Aube d'Eraserias (`depart-filitus-eraserias`) | Eraserias - Créateur de monde | Gain de PV · contrôle | 20 / 8 / 12 | Filitu'Hoi, Iflöris - Reine des fleurs, Rodrygue IV - Roi des hommes, L'épée Vie | Forteresse ×2, Belleville, Colette du bois ×2, Tehual - Messager des dieux ×2, Muraille, Enraciné, L'ère de Filitus |
| 12 | Le Pacte de chair (`depart-hera-filitus`) | L'inconnue | Sacrifices et renaissance · milieu de partie | 20 / 10 / 10 | Destruction, Zajaex'us, Ahvaïn, L'épée Vie | Framansia, SangRoyal, Portail de Morgul, Recousue ×2, Grâce - la Sacrifiée ×2, Baiser d'Héra ×2, Bénédiction Zal'Dry |
| 13 | La Brume des contrebandiers (`depart-khim-tay-renanda`) | Renanda - Reine des Profondeurs | Pioche et assassins · agressif | 19 / 12 / 9 | Neona Raxh, Rotas Qhat, Meerymah - Tueuse de dieu, Butin de guerre | Cité turquoise ×2, Sieg Korvin ×2, Loup Le Baud, Zam Man - l'Hypocrisie ×2, Mort ×2, Surchauffe |
| 14 | Les Yeux du Val'Helm (`depart-khim-tay-rayon-x`) | Naäs - Gardienne de la Lune | Rayon X · tir à distance | 27 / 4 / 9 | Calamité, Dalpha - Enfant de la destruction, Œil de Khim Tay, Vérité | Muraille noire ×2, Sirius Brimstone ×2, Kal'Go ×2, Amon Akar ×2, Mort ×2 |

Choix communs :

- Chaque deck a les bâtiments qui produisent les faveurs de ses divinités, et au moins un bâtiment qui produit des PO (Antiquaire, École de Guerre, Marché ambulant, Caserne, Remparts de la cité ou Belleville), pour poser ses bâtiments rares et épiques et les améliorer.
- Les Empereurs vont avec le thème : Héra pioche chaque fois qu'elle souffre (deck 1), Deonna profite du Faux-Empereur sacrifié par Zajaex'us (deck 5), Khim Tay a Voyance et part à l'attaque quand le deck est vide (deck 6), Filitus - Vie Éternelle se soigne derrière la forêt (deck 4) et derrière les Humains (deck 7), Eraserias se réveille au tour 10 avec 10 ATK, Explosif et Blindé, et garde les PV gagnés d'ici là (deck 11 ; au tour 15 avec une ATK égale à ses PV jusqu'au 19/12/2026), Rakrygma renforce les Nash Mur et les Humains (deck 10, depuis le 17/12/2026 ; Saälafaiïl avant).
- Laissées de côté : Assassin royal (1 + 9 dégâts aux Empereurs), Possession et Destruction. Désespoir (refait le 16/12/2026 : il élimine tous les autres pions à son arrivée) a quitté L'Atelier Desäng le 16/12/2026 au soir : il y éliminait les Automates du deck.
- L'Empereur d'un deck qui n'en nomme pas (vieilles parties) est figé dans `empereurs_par_defaut` de `data/decks-depart.json` : changer l'ordre ou les Empereurs des decks de départ ne change plus ces parties.
- Comptes existants : un joueur garde les cartes de l'ancienne version de son deck de départ ; la nouvelle version, s'il lui manque des cartes, est grisée dans le salon (« il vous manque N cartes »).

### Decks refaits par Julian dans l'atelier (20/12/2026)

Julian a changé quatre decks de départ dans l'atelier, reportés tels quels (`appliquer.ts --decks`) ; ils ne suivent plus la parité 26 / 10 / 4.

| Deck | Retirées | Ajoutées | Raretés |
| --- | --- | --- | --- |
| La Couronne d'épines | Lune rouge, 3 Zal'Dry corrompus, Zajaex'us | Mirenred, 3 Gardes du corps, un 3e Antiquaire | 27 / 10 / 3 |
| La Toile de Khim Tay | Œil de Khim Tay, Loup Le Baud, Zarenror'Rith | une 2e École de Guerre, un 3e Mage de la Mort, Piqûre de Dirakäs | 29 / 9 / 2 |
| La Crypte éternelle | Calamité | Aärakis | 27 / 10 / 3 |
| L'Aube d'Eraserias | 3 Soldats Haut-Homme, Iflöris, Rodrygue IV, Belleville, Vallée des pardonnées, 2 Écoles de Guerre, 2 Forteresses | 3 Flèches de la forêt, 2 Premiers Arbres, Mélène, 3 Marchés ambulants | 28 / 9 / 3 |

L'Aube d'Eraserias n'avait que 38 cartes (sans doute deux cartes refusées par la limite de leur rareté) : Claude a ajouté une 2e Grâce collective et une 2e Veille sacrée, deux communes de soin et de contrôle dans l'esprit du deck, à remplacer si Julian veut autre chose. Les descriptions et les plans de jeu des quatre decks ont été réécrits pour ne citer que leurs cartes.

### Revue du 20/12/2026 : les dix-sept decks après les reports du 17 au 19/12/2026

Demande de Julian : « Relance un gros tournoi avec tous les decks », puis « Avant de lancer le tournoi, tu mettras à jour tous les decks en les améliorant, en prenant en compte les dernières modifications des cartes. » Comme le 17/12/2026, c'est un choix de Julian : la règle « un deck ne perd jamais une carte pour équilibrer la méta » ne s'y oppose pas.

Textes : la description et le plan des decks suivent les cartes changées depuis la revue du 17/12/2026 (Eraserias réveillée au tour 10 avec 10 ATK, Explosif et Blindé ; Danseuse de l'écume ; Tenue Maïk à la place de Rouage sacré ; Mage de la Mort sans Hâte ; Rituel interdit qui donne +2 ATK et +2 PV ; Caserne dont l'actif coûte 2 PO ; Guerrier au lieu de Mercenaire dans La Légion dorée).

Méthode :

- Référence : les 17 decks (14 de départ, 3 libres) entre eux, 8 parties par affiche, miroirs compris (1 224 parties, graine 41, règles du jeu, styles d'IA, parties jusqu'au bout).
- Variantes : chacune contre les 17 decks de la référence, 8 parties par affiche (136 parties ; graines 42 et 43). Une variante de deck de départ garde la parité des raretés (une carte remplacée par une carte de même rareté).
- Incertitude : environ 8 points sur un deck. Une variante n'est gardée que si elle fait nettement mieux, ou si elle remplace une carte que l'IA ne joue jamais par une carte du même rôle.

Cartes nouvelles ou changées essayées : Adlmarad - la Domination (1 dégât à un pion ou Empereur adverse aléatoire à chaque carte piochée), Calamité (10/10, Bouclier, 4 H V D), Lisvall'Ba (+1 ATK et +1 PV par case infectée, 4 H V D), Vasile Davorin (4 faveurs Héra, infecte une case), Bénédiction Zal'Dry (passée à Héra), les Équipements (Harnais volant, Armure lourde), Soudoiement, Port des aventuriers (Double attaque en plus de Hâte), et la Caserne et les Remparts de la cité, devenus plus chers.

| Deck | Variante essayée | Référence | Variante | Gardée |
| --- | --- | --- | --- | --- |
| La Couronne d'épines | Mirenred → Adlmarad | 55 % | 72 % | — |
| La Couronne d'épines | Mirenred → Adlmarad ; 2 Fléaux des rois (1 dégât) → 2 Bénédictions Zal'Dry | 55 % | 74 % | **oui** |
| La Toile de Khim Tay | Œil de Khim Tay → Calamité | 47 % | 46 % | non |
| La Toile de Khim Tay | Anemos (jouée 1 fois sur 128) → Calamité ; 2 Mages de la Mort → 2 Bourreaux | 47 % | 43 % | non |
| Les Pirates de la Baie | Baie des confédérés → 2e Port des aventuriers | 56 % | 58 % | non (dans le bruit) |
| L'Essaim de la nuit | Âpreté → Adlmarad | 57 % | 63 % | **oui** |
| La Crypte éternelle | Huacoàlt → Calamité | 40 % | 49 % | **oui** |
| La Peste rouge | Cité de Sang → Lisvall'Ba | 21 % | 31 % | — |
| La Peste rouge | Cité de Sang → Lisvall'Ba ; 2 Fléaux - Maladie vivante → 2 Vasile Davorin | 21 % | 34 % | **oui** |
| L'Atelier Desäng | Surchauffe → Harnais volant | 46 % | 52 % | **oui** |
| L'Aube d'Eraserias | Bouclier → Armure lourde | 50 % | 45 % | non |
| L'Aube d'Eraserias | Trêve (jamais jouée) → 2e Forteresse | 50 % | 60 % | **oui** |
| Le Pacte de chair | Trêve → Bénédiction Zal'Dry | 43 % | 54 % | **oui** |
| La Brume des contrebandiers | 2 Jets de vapeur → 2 Soudoiements | 38 % | 43 % | **oui** (même rôle, et ils piochent) |
| Les Yeux du Val'Helm | Vérité (jamais jouée) → Calamité | 45 % | 52 % | en partie (voir plus bas) |
| La Nuée écarlate (libre) | Clonage → Adlmarad | 75 % | 65 % | non |
| L'Arsenal (libre) | 2 Remparts de la cité (3 PO depuis le 19/12) → 2 Marchés ambulants | 42 % | 68 % | **oui** |
| L'Arsenal (libre) | la même, et La Bourde → Antiquaire | 42 % | 66 % | non |

- Les Yeux du Val'Helm : sans Vérité, le deck n'avait plus que 3 sorts, sous le minimum de 4 que vérifie `tests/deck-par-joueur.test.ts`. Vérité reste (elle dit au joueur humain quel Empereur viser, ce que l'IA ne sait pas faire) et Calamité prend la place d'Amrar'Ga. Cette version n'a pas été mesurée seule : le grand tournoi la mesure.
- Adlmarad gagne beaucoup dans les decks qui piochent souvent (Héra pioche à chaque blessure dans La Couronne d'épines). À surveiller : c'est une épique à 8 faveurs qui transforme chaque carte piochée en dégât, sans limite ; et sa carte porte 3 exemplaires (une épique en a 1 ; le jeu suit la rareté).
- Cartes que l'IA ne joue jamais (elle ne joue une carte que si la position s'améliore tout de suite) : Pandémie, Terres des nuits Éternelles, Vérité, Trêve, Pris dans la toile, Anemos, le Trébuchet (0 ATK : il ne frappe que les bâtiments), Scarification, Champ de mines, Abordage, Oubli. Elles restent dans les decks quand elles en font le thème (Pandémie pour La Peste rouge, Terres des nuits Éternelles pour La Crypte éternelle) : pour un joueur humain elles servent. Les chiffres de ces decks sont donc un peu sous-estimés.
- Inchangés : Le Bosquet sacré, La Garde des Hommes, La Batterie de la Baie, La Toile de Khim Tay, Les Pirates de la Baie, La Légion dorée, La Nuée écarlate.
- Grand tournoi après la revue (4 590 parties, 30 par affiche) : `docs/meta-20-12.md`. La Couronne d'épines passe en tête (72 %) ; La Batterie de la Baie, inchangée, tombe à 43 % (Butin de guerre n'y est presque jamais joué : à remplacer à la prochaine revue).

Composition inchangée : 40 cartes, 26 communes, 10 rares et 4 épiques. Un compte qui a reçu l'ancienne version d'un de ces decks garde ses cartes : la nouvelle version, s'il lui manque des cartes, est grisée.

### Report de l'atelier du 17/12/2026 : artillerie, combos et Khim Tay

Julian a retouché 13 cartes après l'analyse de la méta (détail : `CLAUDE.md`, « Modifications de Julian du 17/12/2026 »). Cartes des decks de départ touchées : Catapulte, Trébuchet et Remparts de la cité (La Batterie de la Baie), Fléau des rois (La Couronne d'épines, La Peste rouge), Mère pondeuse et le jeton Araignée (La Toile de Khim Tay et les autres decks à Araignées), Bénédiction Zal'Dry (L'Essaim de la nuit, Les Yeux du Val'Helm), Nécromancie devenue Terres des nuits Éternelles (La Crypte éternelle), Honneur (La Garde des Hommes, L'Aube d'Eraserias), L'épée Vie (L'Aube d'Eraserias, Le Pacte de chair), Porte verte (Le Bosquet sacré, La Batterie de la Baie).

- Listes : inchangées. La Batterie de la Baie garde 26 / 10 / 4 (2 Catapultes passent de commune à rare, 2 Trébuchets de rare à commune).
- La Crypte éternelle : Nécromancie (qui vidait le cimetière) est devenue un sort de Ciel cendré. Essai de 2 Oracles de l'Empire à la place des 2 Terres des nuits Éternelles, contre les quatorze decks (6 parties par affiche, 84 parties par version) : 30 % avec Terres, 32 % avec les Oracles, écart non significatif ; la carte de Julian reste. L'IA ne la joue jamais : le résultat de la Crypte la compte comme une carte morte.
- Textes : la description et le plan de La Crypte éternelle (Terres des nuits Éternelles) et de La Batterie de la Baie (Remparts à +1 ATK, Trébuchets contre les bâtiments).

Grand tournoi des quatorze decks après ce report (630 parties, 6 par affiche, règles de la Beta, styles, parties jusqu'au bout, graine 1, `docs/simulations-decks.md`) :

| Deck | Avant (17/12) | Après |
| --- | --- | --- |
| La Garde des Hommes | 65 % | 69 % |
| La Batterie de la Baie | 73 % | 69 % |
| Les Pirates de la Baie | 68 % | 67 % |
| La Couronne d'épines | 60 % | 63 % |
| L'Essaim de la nuit | 64 % | 63 % |
| L'Aube d'Eraserias | 64 % | 63 % |
| L'Atelier Desäng | 50 % | 54 % |
| Le Bosquet sacré | 55 % | 50 % |
| La Brume des contrebandiers | 37 % | 44 % |
| Le Pacte de chair | 38 % | 38 % |
| Les Yeux du Val'Helm | 40 % | 36 % |
| La Peste rouge | 38 % | 33 % |
| La Toile de Khim Tay | 15 % | 28 % |
| La Crypte éternelle | 31 % | 23 % |

Aucune partie bloquée ; premier joueur 53 %. À 84 parties par deck, l'incertitude est d'environ 10 points : seuls la Toile (+13, Araignées à 2 ATK et Mère pondeuse à 4) et, en sens inverse, la Crypte (−8) bougent nettement. La Batterie n'est plus seule en tête : sans Catapulte bon marché ni Trébuchet qui blesse, elle rejoint la Garde et les Pirates. Khim Tay reste en bas (Toile, Crypte, Yeux du Val'Helm).

### Revue du 17/12/2026 : les onze decks après les reports du 16/12/2026

Demande de Julian : « Met à jour tous les deck avec toutes les dernières modification pour les améliorer. » C'est un choix de Julian : la règle « un deck ne perd jamais une carte pour équilibrer la méta » ne s'y oppose pas.

Textes : la description, le plan et l'archétype de chaque deck suivent les cartes renommées et changées (Mer des naufragés, Siphon des abysses, Nash Mur, Tiseuse de toile qui donne Double attaque, Mage de la Mort qui donne Hâte, Dirakäs qui vole, Khim Tay et sa Voyance, Eraserias qui se réveille au tour 15, Sangsue Géante, infection croissante, pièges sur la zone de déploiement adverse).

Listes : pour chaque deck dont une carte avait changé de rôle ou de force, une variante a joué contre les onze decks actuels (4 parties par affiche, 44 parties, règles du mode Beta test, styles d'IA, parties jusqu'au bout), à côté de l'ancienne version, avec les mêmes graines. Une variante n'est gardée que si elle fait mieux. À 44 parties, l'incertitude est d'environ 15 points : seules les grosses différences comptent.

| Deck | Variante essayée | Ancienne | Variante | Gardée |
| --- | --- | --- | --- | --- |
| La Couronne d'épines | 2 Kysös → 2 Guerriers universels | 66 % | 57 % | non |
| La Toile de Khim Tay | 2 Archers du Val'Helm → Mage de la Mort, Soldat des cendres | 36 % | 27 % | non |
| La Toile de Khim Tay | Pris dans la toile → 2e Kal'Go (66 parties) | 36 % | 32 % | non |
| Le Bosquet sacré | 2 Veilles sacrées → 2 Iondes des jungles | 61 % | 55 % | non |
| L'Essaim de la nuit | 2 Oublis → Soldat des cendres, Offrande sanglante | 64 % | 45 % | non |
| La Crypte éternelle | 2 Oracles de l'Empire, 2 Tireurs réanimés, 1 Nécromancie → 3 Spectres du Väal, un 2e Amon Akar, Sirius Brimstone | 18 % | 32 % | **oui** |
| La Garde des Hommes | Empereur Rakrygma au lieu de Filitus - Vie Éternelle | 52 % | 55 % | non (écart dans le bruit ; Empereur choisi par Julian) |
| La Peste rouge | Lisvall'Ba, 2 Champs pestiférés, Née pour tuer → Lune rouge, Terreur, Antiquaire, Saignée | 32 % | 36 % | non |
| La Peste rouge | Lisvall'Ba → Lune rouge, Née pour tuer → 3e Saignée (66 parties) | 32 % | 38 % | **oui** |
| L'Atelier Desäng | Empereur Rakrygma ; 2 Canons supérieurs, 2 Échos des abysses, 1 Aileron → 2 Moines Maïk, 3 Assassins Nash | 34 % | 48 % | **oui** |

Pourquoi ces trois-là :

- La Crypte éternelle : les Spectres du Väal (2 faveurs, 1/1 Vol) n'ont de sens que ressuscités, où ils reviennent en 6/6 ; c'est exactement ce que font les Tombes du deck. Les Tireurs réanimés et les Oracles ne tenaient pas la ligne ; Amon Akar et Sirius Brimstone la tiennent, derrière les Voiles noires.
- L'Atelier Desäng : Rakrygma donne +1 ATK et +1 PV aux Nash Mur (13 pions du deck) et aux Humains (Moines Maïk, Leopold, Meerymah). Les Assassins Nash (Enragés, posés à côté d'un pion allié) et les Moines Maïk (Double attaque, Vol) frappent tout de suite ; les Canons supérieurs et les Échos des abysses n'étaient pas des Nash Mur.
- La Peste rouge : Lisvall'Ba (10 faveurs) ne renforce que les jetons, et le deck n'en a presque pas ; Lune rouge (+1 ATK, +1 PV, +1 déplacement à tous vos pions) sert tout le deck. Née pour tuer (Enragé) ne compte qu'en Beta test, Saignée blesse et infecte.

Les huit autres decks gardent leur liste. Composition inchangée : 40 cartes, 26 communes, 10 rares et 4 épiques, 9 à 13 bâtiments. Un compte qui a reçu l'ancienne version d'un de ces trois decks garde ses cartes : la nouvelle version, s'il lui manque des cartes (ou Rakrygma pour l'Atelier), est grisée.

Tournoi après la revue (`npm run tournoi -- 3 1 --beta --styles --sans-limite --rapport`, 198 parties, même graine que le précédent, `docs/simulations-decks.md`) :

| Deck | Avant | Après |
| --- | --- | --- |
| La Batterie de la Baie | 87 % | 77 % |
| Les Pirates de la Baie | 73 % | 73 % |
| L'Essaim de la nuit | 73 % | 70 % |
| La Couronne d'épines | 53 % | 57 % |
| L'Aube d'Eraserias | 60 % | 57 % |
| La Garde des Hommes | 57 % | 50 % |
| Le Bosquet sacré | 43 % | 40 % |
| La Crypte éternelle | 13 % | 40 % |
| L'Atelier Desäng | 43 % | 33 % |
| La Peste rouge | 17 % | 30 % |
| La Toile de Khim Tay | 30 % | 23 % |

- L'écart entre le premier et le dernier passe de 74 points (13 à 87 %) à 54 (23 à 77 %). Toutes les parties se terminent (aucune bloquée, la plus longue à 67 tours de joueur) ; premier joueur 54 %, second 46 %.
- À 30 parties par deck, l'incertitude est d'environ 18 points : la Batterie (inchangée) passe de 87 à 77 % par le seul hasard. L'Atelier Desäng perd 10 points ici après en avoir gagné 14 dans l'essai : sur les 74 parties des deux mesures, 38 % avant, 42 % après.
- Restent faibles : La Toile de Khim Tay (aucune des deux variantes n'a aidé ; Zarenror'Rith, Le passage d'Ornuk, les Chevaucheurs d'araignée et Œil de Khim Tay sont parmi les cartes qui gagnent le moins), et La Peste rouge et L'Atelier Desäng autour de 30 %. Pistes pour Julian, sans rien retirer de leurs thèmes : des jetons Araignée plus solides (1/1 aujourd'hui) ou Dirakäs à plus de PV ; pour l'Atelier, l'IA joue mal ses combos (Rouage sacré, Abordage et le Champ de mines ne sont jamais joués).

### Deux bicolores de plus et grand tournoi (17/12/2026)

Demande de Julian : « tu tenterras si possible de créer deux autres bi couleur de plus. Puis relance un gros tournois avec toutes des modifications. » Les bicolores existants mêlaient Héra et Khim Tay (L'Essaim de la nuit) et Filitus et Renanda (La Batterie de la Baie) ; les deux nouveaux prennent les deux autres paires, avec chacun 26 communes, 10 rares et 4 épiques, et les bâtiments qui produisent les faveurs des deux divinités et des PO.

- 12 · Le Pacte de chair (`depart-hera-filitus`, Héra et Filitus, L'inconnue ; sacrifices et renaissance, milieu de partie ; 20 pions, 10 sorts, 10 bâtiments). Des pions qu'on sacrifie sans regret parce qu'ils reviennent ou laissent quelque chose (Recousue retourne en main, la Dryade laisse un Arbre, le Zal'Dry corrompu infecte sa case) ; ce qui grandit à chaque mort ou sacrifice (Nouveau Huvry'Or, Tribut interdite) ; les sacrifices qui piochent (Fosse aux cadavres), soignent (Rituel interdit, Sac de chair) ou frappent (Offrande sanglante) ; Grâce - la Sacrifiée près d'un Empereur ; Zajaex'us, Destruction, Ahvaïn et L'épée Vie pour finir. L'inconnue (10 PV, une faveur au choix par tour) n'était l'Empereur d'aucun deck. Destruction, laissée de côté le 16/12/2026, y entre : son actif sans limite y a de quoi manger, et la chasse aux combos la classe « forte mais acceptable ».
- 13 · La Brume des contrebandiers (`depart-khim-tay-renanda`, Khim Tay et Renanda, Renanda - Reine des Profondeurs ; pioche et assassins, agressif ; 19 pions, 12 sorts, 9 bâtiments). Beaucoup de pioche (Moisson, Poudre noire, Décharge, Antiquaire, Tueurs à gages) qui fait grandir Loup Le Baud ; des pions qui frappent et repartent (Sieg Korvin, Danseuses mécaniques, Hâte) et des assassins en L (Zam Man, Meerymah, Neona Raxh) ; Rotas Qhat qui suit l'Empereur adverse ; Don de mort ×2, Surchauffe et Butin de guerre pour le coup décisif.

Essai rapide de chacun contre les treize (4 parties par affiche, graine 7) : Le Pacte de chair 50 %, La Brume 29 % avec Saälafaiïl (5 PV, trop fragile pour un deck qui s'expose). Trois variantes de la Brume, 52 parties chacune : Empereur Khim Tay 13 %, Renanda - Reine des Profondeurs 37 %, Renanda et trois cartes changées 44 % (Umis Grise et les 2 Archers du Val'Helm, les cartes les moins gagnantes du deck, remplacés par un 2e Don de mort, un 3e Arquebusier et une 3e Poudre noire) : c'est la version retenue.

Grand tournoi des treize decks (`npm run tournoi -- 6 1 --beta --styles --sans-limite --rapport`, 546 parties, 78 duels et 13 miroirs à 6 parties, règles de la Beta, chaque deck dans son style, parties jusqu'au bout ; `docs/simulations-decks.md`) :

| Rang | Deck | Victoires | V - D | Revue du 17/12 (198 parties) |
| --- | --- | --- | --- | --- |
| 1 | La Batterie de la Baie | 76 % | 55 - 17 | 77 % |
| 2 | La Garde des Hommes | 69 % | 50 - 22 | 50 % |
| 3 | Les Pirates de la Baie | 68 % | 49 - 23 | 73 % |
| 4 | L'Essaim de la nuit | 58 % | 42 - 30 | 70 % |
| 5 | La Couronne d'épines | 57 % | 41 - 31 | 57 % |
| 6 | Le Bosquet sacré | 56 % | 40 - 32 | 40 % |
| 7 | L'Atelier Desäng | 46 % | 33 - 39 | 33 % |
| 7 | L'Aube d'Eraserias | 46 % | 33 - 39 | 57 % |
| 9 | Le Pacte de chair | 43 % | 31 - 41 | (nouveau) |
| 10 | La Brume des contrebandiers | 42 % | 30 - 42 | (nouveau) |
| 11 | La Peste rouge | 39 % | 28 - 44 | 30 % |
| 12 | La Crypte éternelle | 35 % | 25 - 47 | 40 % |
| 13 | La Toile de Khim Tay | 15 % | 11 - 61 | 23 % |

- Aucune partie bloquée ; toutes finissent par l'élimination du vrai Empereur, la plus longue en 71 tours de joueur (18,8 en moyenne par joueur). Premier joueur 51 %, second 49 % (miroirs : 54 / 46).
- À 72 parties par deck, l'incertitude est d'environ ± 11 points : seuls les deux bouts sont nets. La Batterie de la Baie reste au-dessus : les 15 cartes qui gagnent le plus sont toutes des cartes qu'elle seule joue (Canon 83 %, Trébuchet 79 %, Catapulte, Bélier, Hodora…), ce qui mesure le deck plus que chaque carte, et rejoint l'abus n° 3 de `docs/combos-et-abus.md` (l'artillerie qui tire de la rangée du fond). La Toile de Khim Tay reste en dessous : les 8 cartes qui gagnent le moins sont les siennes et celles de La Crypte éternelle (Tiseuse de toile 17 %, Araignée du Val'Helm 19 %, Mère pondeuse 20 %, Le passage d'Ornuk 21 %, Crypte de la Cité Éternelle 22 %…). Ses variantes du 17/12 ne faisaient pas mieux : c'est la force des cartes Araignée, à revoir par Julian, pas la liste.
- Les deux nouveaux decks sont au milieu, sans affiche impossible : Le Pacte de chair bat Le Bosquet et La Crypte 5 fois sur 6 mais perd 6 fois sur 6 contre les Pirates ; La Brume bat L'Essaim et La Peste rouge 5 fois sur 6 et perd 5 fois sur 6 contre la Couronne, les Pirates, le Bosquet, la Garde et la Batterie.
- Jamais jouées par l'IA dans une partie décidée : Scarification, Couvée, Pris dans la toile, Champ de mines, Abordage, Oubli, Nécromancie, Pandémie, Rouage sacré, Trêve.

### Le quatorzième deck : Les Yeux du Val'Helm (17/12/2026)

Demande de Julian : « tu peux rajouter un deck khim Tay rayon X, et le tester avec les autres ». Khim Tay est la divinité qui a le plus de pions à Rayon X ; le deck les réunit, avec ce qui les sert.

- 14 · Les Yeux du Val'Helm (`depart-khim-tay-rayon-x`, Khim Tay, Naäs - Gardienne de la Lune ; Rayon X et tir à distance ; 24 pions, 7 sorts, 9 bâtiments ; 26 communes, 10 rares, 4 épiques). Les tireurs à Rayon X : 3 Archers du Val'Helm, 3 Sœurs sombres (+1 dégât par pion adverse traversé), 2 Tours des corbeaux (Rayon X, Double attaque, portée 2-8 H V D), 2 Tireurs d'élite universels, Amrar'Ga et Dalpha. Devant eux, 3 Voiles noires (vos pions tirent à travers, avec +2 dégâts), 2 Sirius Brimstone, Amon Akar, 3 Soldats des cendres et un Guerrier universel, et les Murailles noires. Don de portée ×2, Bénédiction Zal'Dry (Double attaque et Explosif sur un tireur), Œil de Khim Tay, Don de mort ×2 et Vérité (qui dit quel Empereur viser). Bâtiments : Bibliothèques interdites, Cités des exilés, Là où le Soleil ne se lève pas, Antiquaires (PO pour les Tireurs d'élite) et Murailles noires. Ni Catapulte ni Trébuchet : ils ont Rayon X, mais c'est l'abus n° 3 de `docs/combos-et-abus.md` et le cœur de La Batterie de la Baie.

Mise au point (4 parties contre chacun des 14 decks, 56 parties par variante, graine 900000 et suivantes, règles de la Beta) :

| Variante | Victoires |
| --- | --- |
| A · première liste, Naäs, IA prudente (« contrôle ») | 38 % |
| B · A avec l'Empereur Khim Tay (6 PV, Voyance) | 32 % |
| C · A avec l'IA équilibrée | 41 % |
| D · A, 2 Gardes du corps, un Marché ambulant, Loup Le Baud et un 2e Amon Akar à la place des Kal'Go, des Tireurs d'élite et de Là où le Soleil ne se lève pas | 34 % |
| F · A avec l'IA agressive | 32 % |
| **G · C, un 3e Soldat des cendres et un Guerrier universel à la place des 2 Moissons** | **46 %** |
| H · G, un Marché ambulant à la place de Là où le Soleil ne se lève pas | 45 % |
| I · G, Amon Akar et Loup Le Baud à la place des Kal'Go | 38 % |

G est retenue. Naäs (3 PV, mais Rayon X et Camouflage) fait mieux que l'Empereur Khim Tay ; le deck veut des corps bon marché devant ses tireurs (2/1 pour la plupart) plus que de la pioche.

Grand tournoi des quatorze decks (`npm run tournoi -- 6 1 --beta --styles --sans-limite --rapport`, 630 parties, 91 duels et 14 miroirs à 6 parties, règles de la Beta, chaque deck dans son style, parties jusqu'au bout ; `docs/simulations-decks.md`) :

| Rang | Deck | Victoires | V - D | Tournoi des treize (546 parties) |
| --- | --- | --- | --- | --- |
| 1 | La Batterie de la Baie | 73 % | 57 - 21 | 76 % |
| 2 | Les Pirates de la Baie | 68 % | 53 - 25 | 68 % |
| 3 | La Garde des Hommes | 65 % | 51 - 27 | 69 % |
| 4 | L'Essaim de la nuit | 64 % | 50 - 28 | 58 % |
| 4 | L'Aube d'Eraserias | 64 % | 50 - 28 | 46 % |
| 6 | La Couronne d'épines | 60 % | 47 - 31 | 57 % |
| 7 | Le Bosquet sacré | 55 % | 43 - 35 | 56 % |
| 8 | L'Atelier Desäng | 50 % | 39 - 39 | 46 % |
| 9 | Les Yeux du Val'Helm | 40 % | 31 - 47 | (nouveau) |
| 10 | La Peste rouge | 38 % | 30 - 48 | 39 % |
| 10 | Le Pacte de chair | 38 % | 30 - 48 | 43 % |
| 12 | La Brume des contrebandiers | 37 % | 29 - 49 | 42 % |
| 13 | La Crypte éternelle | 31 % | 24 - 54 | 35 % |
| 14 | La Toile de Khim Tay | 15 % | 12 - 66 | 15 % |

- Aucune partie bloquée ; toutes finissent par l'élimination du vrai Empereur, la plus longue en 72 tours de joueur (18,2 en moyenne par joueur). Premier joueur 53 %, second 47 % (miroirs : 54 / 46).
- À 78 parties par deck, l'incertitude est d'environ ± 11 points : L'Aube d'Eraserias (46 puis 64 %) et L'Essaim de la nuit (58 puis 64 %) bougent dans cette marge, avec d'autres parties tirées.
- Les Yeux du Val'Helm, 9e, est le meilleur deck Khim Tay seul (La Crypte 31 %, La Toile 15 %). Il bat La Toile, La Crypte et Le Pacte de chair 4 fois sur 6, fait jeu égal avec Le Bosquet, La Batterie de la Baie (un des trois decks qui ne perdent pas contre elle, avec les Pirates et L'Essaim de la nuit) et La Peste rouge, mais perd 6 fois sur 6 contre La Couronne d'épines et 5 fois sur 6 contre L'Aube d'Eraserias et La Brume des contrebandiers : les decks qui foncent sur Naäs (3 PV) ou qui encaissent beaucoup de PV le prennent de vitesse.
- Vérité n'a jamais été jouée par l'IA dans une partie décidée : l'IA des simulations ne sait pas qu'un Empereur révélé vaut d'être visé. Avec de vrais joueurs, elle dira quel Empereur viser à travers les lignes.
- Les 15 cartes qui gagnent le plus sont encore celles de La Batterie de la Baie (et Za'Lelelele) ; les 15 qui gagnent le moins sont presque toutes des cartes Khim Tay de La Toile, de La Crypte et de La Brume, plus deux épiques Renanda de La Brume (Neona Raxh, Rotas Qhat). Aucune carte des Yeux du Val'Helm n'est dans l'une ou l'autre liste.

### Vérification des decks (16/12/2026 au soir)

Demande de Julian : « Pour équilibrer la méta, il ne faut pas que tu enlèves délibérément certaines cartes des decks. […] après on ne peut plus savoir si le problème vient de la carte, du deck, des règles du jeu, etc. Par ailleurs, des problèmes de deck build faussent aussi les résultats. Repasse tous les decks en les vérifiant (ne relance pas de tournoi). » Règle pour la suite : un deck de départ ne perd jamais une carte pour équilibrer la méta ; un deck ne change que pour une erreur de construction, une carte modifiée ou un choix de Julian.

Chaque deck a été relu carte par carte : coût payable par les bâtiments du deck, synergie de type réelle, carte qui sert le plan. Aucun tournoi n'a été relancé ; les chiffres des tournois plus haut ont été mesurés avec les anciennes listes.

- La Garde des Hommes : les retouches d'équilibrage du jour sont annulées : 2 Porte étendard (le maximum d'une rare ; 1 après les retouches), et le Chevalier et le Garde du corps ajoutés pour le remplacer partent. Erreurs de construction corrigées : 2 Tribut interdite (elle coûte des faveurs Héra que le deck ne produit pas, et grandit avec des sacrifices que le deck ne fait pas), 2 Flèches des Hommes (elles renforcent les pions Archée, et le deck n'en a pas), Prière ouverte et un des 2 Temples des Dix (des faveurs en trop : le deck en gardait 121 non dépensées en fin de partie, pour 1 ou 2 PO au début de chaque tour) partent ; arrivent une 2e École de Guerre (des PO), 2 Mages de la terre, un Golem de pierre, un Paladin de lumière, une Bénédiction et un Guerrier universel. Ahvaïn reste à la place d'Agiastiada, qui coûte depuis le quatrième report des faveurs Héra et Khim Tay que le deck ne produit pas. Plus tard le même soir, le second Temple des Dix devient un Marché ambulant et la Mer des Hommes un Belleville (voir plus bas).
- Le Bosquet sacré : sa liste d'avant le soir revient, avec l'Empereur Filitus - Vie Éternelle au lieu d'Eraserias (demande de Julian : « tu vas garder le deck arbre mais tu vas mettre Filitus »). Eraserias a son propre deck (deck 11). Dans les 200 parties du Bosquet du dernier tournoi, Eraserias n'a jamais atteint 20 PV (12 PV au plus) : Filitu'Hoi (5 PO) n'a jamais été posé, le deck n'ayant aucun bâtiment qui produise des PO, et les soins ne font pas dépasser ses PV.
- Demande de Julian, à la suite : « je t'ai dit de tout corriger pour avoir les meilleurs decks possibles ». Toutes les erreurs relevées sont corrigées, sans toucher aux cartes qui font le plan de chaque deck :
  - PO : la Couronne, la Toile, la Garde, la Batterie, l'Atelier et l'Aube avaient des bâtiments qui en produisent ; les Pirates, le Bosquet, l'Essaim, la Crypte et la Peste rouge n'en avaient aucun, pour 15 à 28 PO de bâtiments et les améliorations (2 puis 4 PO). Chacun reçoit le Marché ambulant (1 PO ; 1 / 2 / 3 PO, et son actif donne 1 faveur au choix, ce qui garde la production de faveurs), à la place du bâtiment à faveurs dont l'actif servait le moins : un Bateau pirate (Pirates), les 2 Temples des Dix (Bosquet, dont l'actif ne donnait qu'une faveur de plus), une Bibliothèque interdite (Essaim et Crypte), la Pluie de Sang (Peste rouge : elle frappe le premier pion de sa colonne, souvent le vôtre dans un deck qui avance). La Garde échange aussi son Temple des Dix contre un Marché ambulant.
  - Faveurs perdues : la Mer des Hommes (Garde) et la Mer des sirènes (Crypte) produisaient des faveurs Khim Tay et Renanda que ces decks ne dépensent pas ; Belleville (rare, 3 PO : 1 / 2 / 3 PO et son actif va chercher le premier bâtiment du deck) prend leur place.
  - Cartes contre leur propre deck : les 2 Fidèles d'Héra (ses attaques Explosives blessent vos pions, sans aucun profit dans ces decks) sont remplacés dans la Couronne d'épines par un 3e Kysös (+5 ATK après le sacrifice de Zajaex'us) et un 3e Prêcheur de Za'lelelele, et dans la Peste rouge par 2 Prêcheurs de Za'lelelele (Corrompus : l'infection ne les blesse pas). Dans L'Atelier Desäng, Désespoir (il élimine tous les autres pions, donc tous vos Automates) est remplacé par Abordage (+3 déplacement à tous vos pions), qui sert le plan : lancer les Automates sur un Empereur en un seul tour.
  - Laissés tels quels : la Pluie de Sang de la Couronne d'épines (blesser Héra la fait piocher), les Remparts de la Batterie (ses Catapultes et Trébuchets sont des Engins de siège).
- Coquilles relevées pour Julian (types écrits autrement que les autres) : « Naä'Dry » (Bourreau), « Zal' Dry » (Fossoyeur du Val'Naär), « Nymphee » (jeton Dryade).

### Le onzième deck : L'Aube d'Eraserias (16/12/2026 au soir)

Demande de Julian : « build un autre deck Eraserias, cette fois axé gain de PV (Filitu'Hoi, Mage de la terre, Colette du bois, etc.) ». Filitus seul, Empereur Eraserias - Créateur de monde, 20 pions, 9 sorts, 11 bâtiments.

- Les PV d'Eraserias ne montent que par des gains (« gagne +N PV »), pas par des soins, plafonnés à ses PV : Filitu'Hoi (+2 PV à chaque tour), Mages de la terre ×3 (+2 PV à un Empereur adjacent, à chaque tour), Honneur ×3 (+1 ATK et +1 PV pour 2 faveurs), Bénédiction ×3 (+2 PV et Bouclier), L'épée Vie (+3 ATK et +6 PV).
- Filitu'Hoi coûte 5 PO : 2 Écoles de Guerre et Belleville produisent des PO, L'ère de Filitus et Belleville vont le chercher dans le deck, la Forteresse protège les bâtiments.
- Protection d'Eraserias, qui ne bouge pas : 2 Gardes du corps (ils subissent ses dégâts), 2 Racines vivantes, la Muraille, et Veille sacrée, Trêve, Égide.
- Soins : les Paladins de lumière, Grâce collective, les cases fleuries de la Vallée des pardonnées et d'Iflöris ; ils font grandir les 2 Colette du bois et piocher les 2 Tehual. Colette ne transfère ses bonus qu'à un pion allié, pas à Eraserias.
- À 20 PV, Eraserias inflige 100 dégâts à tous les autres pions, les siens compris, et aux Empereurs adverses : le deck perd son plateau mais l'adversaire perd ses deux Empereurs.
- Pas encore mesuré : Julian a demandé de ne pas relancer de tournoi.

### Tournoi du 16/12/2026 au soir : un style par deck, parties jusqu'au bout

Demande de Julian (après le sixième report : Araignées en 4 H V, Pris dans la toile, Lila…) : « relance un tournoi global avec les 11 decks. Tu peux faire moins de parties mais n'en coupe aucune. Avec la fatigue, les parties devraient se terminer de toute manière. Tu joueras agressif avec les decks agressifs et contrôle avec les decks contrôle. » `npm run tournoi -- 6 1 --beta --styles --sans-limite --rapport` (détail dans `docs/simulations-decks.md`) : 396 parties, 6 par affiche, règles du mode Beta test. IA agressive pour la Couronne d'épines, la Toile, l'Essaim et la Peste rouge ; prudente (« contrôle ») pour le Bosquet sacré, la Batterie de la Baie et l'Aube d'Eraserias ; équilibrée pour les Pirates, la Crypte, la Garde et l'Atelier (« milieu de partie » et « combo »). À 6 parties par affiche, l'incertitude est d'environ 40 points sur un duel et de 13 points sur le total d'un deck.

| Rang | Deck | Victoires | Victoires - défaites | Tournoi précédent (limité à 40 tours chacun, sans styles) |
| --- | --- | --- | --- | --- |
| 1 | L'Aube d'Eraserias | 97 % | 58 - 2 | (nouveau) |
| 2 | La Garde des Hommes | 72 % | 43 - 8 | 81 % |
| 3 | La Batterie de la Baie | 63 % | 38 - 22 | 72 % |
| 4 | La Couronne d'épines | 60 % | 36 - 24 | 56 % |
| 5 | Le Bosquet sacré | 58 % | 35 - 20 | 43 % |
| 6 | La Crypte éternelle | 53 % | 32 - 20 | 68 % |
| 7 | Les Pirates de la Baie | 50 % | 30 - 30 | 53 % |
| 8 | L'Essaim de la nuit | 35 % | 21 - 39 | 51 % |
| 9 | La Peste rouge | 17 % | 10 - 50 | 21 % |
| 10 | La Toile de Khim Tay | 15 % | 9 - 51 | 15 % |
| 11 | L'Atelier Desäng | 12 % | 7 - 53 | 20 % |

- L'Aube d'Eraserias gagne tout (deux défaites, contre l'Essaim et la Batterie). Vérifié à part sur 20 parties contre les 10 autres decks : 20 victoires, toutes par le cataclysme d'Eraserias (100 dégâts à tous les autres pions et aux Empereurs adverses quand il atteint 20 PV), entre son 6e et son 23e tour. Il part de 10 PV : 10 PV à gagner, avec Filitu'Hoi (+2 par tour), Mage de la terre, Colette du bois et les autres soins du deck, et rien dans les autres decks ne l'en empêche.
- 372 parties sur 396 se terminent par la mort d'un vrai Empereur ; 24 ne se terminent jamais (voir plus bas). 23,8 tours par joueur en moyenne ; la plus longue, une partie sans fin entre deux Cryptes, a duré 358 tours de joueur avant d'être reconnue bloquée.
- Premier et second joueur : 44 % et 50 % (6 % sans fin).
- Pris dans la toile (l'ancien Interdit), le Champ de mines, Abordage, Scarification, Oubli, Nécromancie, Rouage sacré et Trêve ne sont jamais joués par l'IA dans une partie décidée.

Parties sans fin (24). La fatigue ne termine pas une partie quand les Empereurs n'y perdent rien, et aucune des 24 n'a vu une seule attaque contre un Empereur pendant ses 60 derniers tours de joueur. Deux causes, toujours ensemble :

1. Des Empereurs que la fatigue ne tue pas. Khim Tay - la Vie et la Mort (La Crypte éternelle) ne subit pas la fatigue. Filitus - Vie Éternelle (Le Bosquet sacré, La Garde des Hommes) a l'actif « se soigne de 2 PV » : 2 PV par tour, autant que la fatigue de ses deux Empereurs (1 chacun). Le reste les fait monter : Filitu'Hoi (+2 PV à chaque Empereur par tour) dans le Bosquet, l'actif d'Honneur (+1 PV) et celui du Mage de la terre (+2 PV) dans la Garde. Des Empereurs passent ainsi de 7 à 150 PV.
2. Personne n'atteint un Empereur adverse. Trois formes :
   - Plateau plein (Bosquet contre Bosquet) : Arbres, Dryades, Portes vertes et pions occupent le plateau jusqu'à 1 à 12 cases libres sur 72 ; plus rien ne passe. Un Bosquet tue parfois 30 à 90 pions de l'autre, qui reviennent aussitôt (une Dryade laisse un Arbre à sa mort, les bâtiments en invoquent de nouveaux).
   - Armée qui renaît (Crypte contre Garde, Bosquet ou Crypte) : la Crypte remplit ses 4 premières rangées (Tombes, Voiles noires, tireurs) autour de ses Empereurs ; 60 à 150 de ses pions disparaissent sur 60 tours (tués par l'adversaire, ou Tombes qui s'éliminent en ramenant un pion : le diagnostic compte les deux ensemble), mais les Tombes (Pâturage éternel, Bourreau, Funérailles) les ramènent sans cesse du cimetière, et ses pions de contact (portée 1) ne franchissent jamais le mur. Les tireurs de la Crypte (portée 4) ne tirent jamais : les Empereurs adverses sont au fond, hors de portée, et l'IA n'avance pas sous la menace.
   - Face-à-face (Garde contre Garde) : les deux armées restent dans leurs rangées, le milieu vide (28 à 59 cases libres), sans une attaque en 60 tours : avec des pions à 12 ATK en face, chaque pas en avant coûte un pion à l'IA, qui ne regarde qu'un coup plus loin. Un joueur humain finirait sans doute par attaquer ; ces parties-là disent surtout la limite de l'IA, les autres sont bloquées par les cartes elles-mêmes.

| Affiche | Parties sans fin | Empereurs qui ne meurent pas | Ce qui bloque |
| --- | --- | --- | --- |
| Le Bosquet sacré contre lui-même | 5 sur 6 | Vie Éternelle des deux côtés, + Filitu'Hoi | plateau plein (1 à 12 cases libres) |
| La Garde des Hommes contre elle-même | 6 sur 6 | Vie Éternelle des deux côtés, + Honneur et Mage de la terre | face-à-face, aucune attaque |
| La Crypte éternelle contre La Garde des Hommes | 6 sur 6 | Khim Tay sans fatigue ; Vie Éternelle + Honneur | la Garde tue les pions de la Crypte, qui renaissent |
| Le Bosquet sacré contre La Garde des Hommes | 3 sur 6 | Vie Éternelle des deux côtés, + Filitu'Hoi, Honneur | la Garde tue les Arbres et Dryades, qui renaissent |
| Le Bosquet sacré contre La Crypte éternelle | 2 sur 6 | Vie Éternelle + Filitu'Hoi ; Khim Tay sans fatigue | le Bosquet tue les pions de la Crypte, qui renaissent |
| La Crypte éternelle contre elle-même | 2 sur 6 | Khim Tay sans fatigue des deux côtés | 90 à 120 pions tués de chaque côté, tous ramenés par les Tombes |

### Cinquième report de l'atelier (16/12/2026 au soir)

Julian a modifié 19 cartes dans l'atelier (voir `CLAUDE.md`, « Modifications de Julian du 16/12/2026 (cinquième report) ») et enregistré La Garde des Hommes à 13 h 46. Effet sur les decks de départ, sans tournoi :

- La Garde des Hommes : son document de l'atelier partait de la version retouchée du matin (1 Porte étendard, Tributs interdites, Flèches des Hommes) et y changeait 2 Tributs interdites contre un 3e Golem de pierre et une 3e Pousse de Golem. La liste du jeu garde les corrections du soir (2 Porte étendard, demande de Julian) ; ses deux ajouts y sont : le 3e Golem de pierre l'était déjà, la 3e Pousse de Golem prend la place d'un des 3 sorts Bouclier (l'ancienne Bénédiction, qui ne donne plus +2 PV). Les Porte étendard (5 PO), le Meneur de troupe (6 PO), les Soldats Haut-Homme (3 faveurs) et Œil de Filitus (15 faveurs) coûtent plus cher, Enraciné (l'ancienne Égide) donne Magnétique : la liste ne change pas pour eux.
- L'Aube d'Eraserias : ses 3 sorts Bouclier ne donnent plus +2 PV ; il n'y a pas d'autre sort commun de Filitus qui fasse gagner des PV à un Empereur, ils restent pour protéger Eraserias. Description et plan mis à jour.
- La Crypte éternelle : les Tombes sont des pions bâtiments et ne ramènent plus qu'un pion Khim Tay, tiré au hasard ; tous les pions du deck sont Khim Tay, la liste ne change pas. Saa Vie coûte 15 faveurs (moins 1 par carte du cimetière).
- Le Bosquet sacré : Forêt coûte 4 faveurs et peut changer 2 Arbres en Dryades ; la liste ne change pas.
- La Batterie de la Baie : ses 2 Soldats Haut-Homme coûtent 3 faveurs ; la liste ne change pas.

### Tournoi après le quatrième report du 16/12/2026

Demande de Julian (« Lance un tournoi des decks pour tester la méta »), après la nouvelle Voyance, les Empereurs revus (Khim Tay sans fatigue, Eraserias à 20 PV…), le Tireur d'élite à 4-6 H V D et les decks retouchés : `npm run tournoi -- 20 1 --beta --rapport` (détail dans `docs/simulations-decks.md`), 1 100 parties, 20 par affiche, règles du mode Beta test. 94 % des parties se terminent par la mort d'un vrai Empereur ; 23,7 tours par joueur en moyenne. À 20 parties par affiche, l'incertitude est d'environ 22 points sur un duel et de 7 points sur le total d'un deck.

| Rang | Deck | Victoires | Victoires - défaites | Tournoi précédent |
| --- | --- | --- | --- | --- |
| 1 | La Garde des Hommes | 81 % | 146 - 7 | 84 % |
| 2 | La Batterie de la Baie | 72 % | 130 - 45 | 59 % |
| 3 | La Crypte éternelle | 68 % | 123 - 33 | 34 % |
| 4 | La Couronne d'épines | 56 % | 101 - 79 | 68 % |
| 5 | Les Pirates de la Baie | 53 % | 96 - 84 | 58 % |
| 6 | L'Essaim de la nuit | 51 % | 91 - 80 | 60 % |
| 7 | Le Bosquet sacré | 43 % | 78 - 100 | 28 % |
| 8 | La Peste rouge | 21 % | 37 - 143 | 34 % |
| 9 | L'Atelier Desäng | 20 % | 36 - 144 | 42 % |
| 10 | La Toile de Khim Tay | 15 % | 27 - 150 | 21 % |

- Premier et second joueur : 46 % et 48 % ; toujours pas d'avantage au premier.
- La Garde des Hommes reste au-dessus de tout (7 défaites en 180 parties ; 94 % « aux points »). Seules la Crypte (1 - 1, 18 parties arrêtées à la limite) et la Batterie (4 victoires sur 16 décidées) lui tiennent tête. Le Meneur de troupe et les Flèches des Hommes ne l'ont pas rendue plus forte (84 % avant) ; leurs 96 % et 99 % de victoires dans le classement des cartes viennent du deck qui les joue.
- La Crypte éternelle double (34 % → 68 %). Une expérience à part (Crypte contre les 9 autres decks, 10 parties chacun, mêmes graines) la donne à 77 % avec la nouvelle Voyance et à 67 % avec l'ancienne : la Voyance au cimetière l'aide (elle remplit le cimetière de 2 cartes par tour pour Saa Vie, Huacoàlt, les Tombes et les Tireurs réanimés), mais l'essentiel vient de son Empereur, Khim Tay, qui ne subit plus la fatigue. Son deck se vide vers son 13e tour sans la pénaliser, et ses parties sont longues. Ses miroirs ne se terminent pas (1 sur 20).
- La Batterie de la Baie monte (59 % → 72 %) avec ses 2 Canons à la place des Archers, et le Bosquet sacré aussi (28 % → 43 %), sans doute grâce à Eraserias à 20 PV et aux Sœurs des feuilles (non mesuré à part).
- L'Atelier Desäng tombe (42 % → 20 %) ; causes probables, non mesurées à part : le Laboratoire Desäng coûte maintenant 2 PO par actif, et l'IA ne pose jamais le Champ de mines qui remplace Explosif. La Peste rouge baisse aussi (34 % → 21 %), peut-être parce que la Grande peste ne touche plus que les pions. La Toile de Khim Tay reste dernière ; ses cartes Araignée sont toujours au bas du classement des cartes.
- Ressources non dépensées à la fin : 15 PO et 93 faveurs par joueur en moyenne.
- Jamais jouées par l'IA dans une partie décidée : Scarification, Interdit, Champ de mines, Abordage, Oubli, Mer des sirènes, Nécromancie, Rouage sacré. Abordage et le Champ de mines, ajoutés aux Pirates et à l'Atelier, ne sont donc pas mesurés par ce tournoi.

### Tournoi aux règles de la Beta (16/12/2026, avant les reports du soir)

`npm run tournoi -- 10 1 --beta --rapport` (détail dans `docs/simulations-decks.md`) : 550 parties jouées par l'IA des simulations, 10 par affiche (les 45 duels et les 10 miroirs), avec les règles du mode Beta test (9 rangées, actifs sans limite par tour, pas d'attaque contre les Empereurs le tour où un pion arrive). 96 % des parties se terminent par la mort d'un vrai Empereur ; 26,6 tours par joueur en moyenne.

| Rang | Deck | Victoires | Victoires - défaites |
| --- | --- | --- | --- |
| 1 | La Garde des Hommes | 84 % | 76 - 4 |
| 2 | La Couronne d'épines | 68 % | 61 - 29 |
| 3 | L'Essaim de la nuit | 60 % | 54 - 31 |
| 4 | La Batterie de la Baie | 59 % | 53 - 33 |
| 5 | Les Pirates de la Baie | 58 % | 52 - 38 |
| 6 | L'Atelier Desäng | 42 % | 38 - 52 |
| 7 | La Crypte éternelle | 34 % | 31 - 59 |
| 7 | La Peste rouge | 34 % | 31 - 59 |
| 9 | Le Bosquet sacré | 28 % | 25 - 65 |
| 10 | La Toile de Khim Tay | 21 % | 19 - 70 |

- Premier et second joueur : 46 % et 50 % ; pas d'avantage au premier.
- La Garde des Hommes était à 94 % (85 - 3) au premier tournoi. Trois retouches l'ont ramenée à 84 % (retouches annulées le soir même à la demande de Julian, voir « Vérification des decks ») : 1 Porte étendard au lieu de 3 (son aura se cumule : 3 en jeu donnent +3 ATK et +3 PV à chaque Humain), Ahvaïn au lieu d'Agiastiada (Bouclier à tous les pions à chaque tour, sans limite d'actifs en Beta), 2 Guerriers universels au lieu des 2 Pousses de Golem (un 1/1 qui devient 6/6 à côté d'un Golem de pierre). Avec l'Empereur Khim Tay à la place de Filitus - Vie Éternelle, elle gagne encore 83 % : sa force vient des cartes Filitus, pas de l'Empereur. Ses pions Blindés peu chers (Soldat Haut-Homme 4/3 Blindé pour 1 faveur, Paladin de lumière 2/6 Blindé, Golem de pierre 5/5 Blindé) arrêtent des adversaires dont la plupart des pions frappent à 2 ATK (1 dégât une fois réduit). Ses miroirs ne se terminent jamais (0 sur 10). Ce sont des choix de cartes, laissés à Julian.
- La Toile de Khim Tay est la plus faible : les cartes Araignée sont au bas du classement des cartes (Araignée du Val'Helm, Chevaucheur d'araignée, Le passage d'Ornuk, Couvée, Tiseuse de toile, Mère pondeuse : 24 à 30 % de victoires quand elles sont jouées). Le Bosquet sacré (Eraserias, Arbres) gagne peu mais tient : l'IA ne sait pas amener Eraserias à 50 PV.
- La Couronne d'épines bat tout le monde sauf la Garde (10 %) et le Bosquet (40 %) ; elle écrase la Peste rouge (100 %).
- Ressources non dépensées à la fin : 22 PO et 135 faveurs par joueur en moyenne.
- Jamais jouées par l'IA dans une partie décidée : Scarification, Pacte de sang, Interdit, Champ de mines, Trêve, Oubli, Mer des sirènes, Nécromancie, Rouage sacré. L'IA ne regarde qu'un coup en avant et sous-joue les cartes à effet indirect : ces chiffres comparent les decks, ils ne remplacent pas des parties entre joueurs. À 10 parties par affiche, l'incertitude est d'environ 30 points sur un duel et de 10 points sur le total d'un deck.

## Six decks de 40 cartes (15/12/2026)

Demande de Julian : « Passe le deck à 40 cartes. Retire les six decks de départ et fais-moi de nouvelles propositions sur la base des archétypes existants. […] Minimum un par couleur. Essaie de fixer le même nombre d'épiques, de rares et de communes. Vu que ces cartes sont offertes, il faut que ce soit le même nombre. »

Les six decks gardent leur `id`, leur nom, leur Empereur et leur archétype (les comptes désignent leur deck de départ par son `id`) ; leurs cartes ont été choisies de nouveau parmi les 268 cartes du 15/12/2026. Chacun a exactement 26 communes, 10 rares et 4 épiques (`tests/deck-par-joueur.test.ts` le vérifie), 7 ou 8 bâtiments, 20 à 28 pions et 5 à 13 sorts.

| Deck | Empereur | Archétype | Pions / sorts / bâtiments | Épiques | Rares |
| --- | --- | --- | --- | --- | --- |
| La Toile de Khim Tay | Dirakäs - Mère des Araignées | Araignées et contrôle | 24 / 9 / 7 | Lila - l'enfant perdue, Amrar'Ga, Anemos, Dalpha - Enfant de la destruction | Muraille noire, Tiseuse de toile ×2, Mère pondeuse, Kal'Go ×2, Loup Le Baud ×2, Don de mort ×2 |
| La Peste rouge | Hastur - la Perpétuation et l'Extinction | Cases infectées et Corrompus | 27 / 5 / 8 | Umburz - la Contagion, Lune rouge, Lisvall'Ba - la peste vivante, Mirenred - l'Opportunité | Assassin rouge ×2, Porteur d'Hépo ×2, Le fléau - Maladie vivante ×2, Bête d'Hépo ×2, Portail de Morgul ×2 |
| Le Bosquet sacré | Filitus - Vie Éternelle | Arbres et soins | 23 / 10 / 7 | Mélène - Mère des Natures, Colette du bois, Iflöris - Reine des fleurs, Marche de la forêt | Premier Arbre, Moxya des larmes ×2, Tehual - Messager des dieux ×2, Cernutolt ×2, Égide ×2, L'ère de Filitus |
| Les Pirates de la Baie | Renanda - Reine des Profondeurs | Déplacements forcés et pièges | 23 / 10 / 7 | Vizius - Dieu Serpent, Leopold De Ponce, Ödos - Père des titans, Gouffre de la mer | Port des aventuriers, Errol ×2, Homme de fer ×2, Canon supérieur ×2, Surchauffe ×2, Inversement |
| L'Essaim de la nuit | Héra - la Jouissance et la Souffrance | Jetons et sacrifices (Héra et Khim Tay) | 20 / 13 / 7 | Za'Lelelele, Âpreté, Huacoàlt, Rosariel - l'enfant maudit | Cité Rouge ×2, Ba'Hal - Lieutenant Zal'Dry ×2, Ba'Hal - Traître Zal'Dry ×2, Etel Lefeuvre-Lelenya ×2, Couvée ×2 |
| La Batterie de la Baie | Mazmur - la Paix et la Guerre | Forteresse et artillerie (Filitus et Renanda) | 28 / 5 / 7 | L'Humanité, Rodrygue IV - Roi des hommes, Longue vue, Ahvaïn | Port des aventuriers, Canon supérieur ×2, Capitaine Kraes Miakrevi ×2, Repêchage ×2, Trébuchet ×2, Muraille |

Choix communs aux six :

- 7 ou 8 bâtiments sur 40 (le même rapport qu'avant, 12 à 14 sur 60) : sans faveur de divinité, ce sont eux qui paient les cartes ; chaque deck a ceux qui produisent les faveurs de ses divinités.
- Les épiques sont les cartes qui portent l'archétype (Lila pour les Araignées, Umburz et Lune rouge pour l'infection, Mélène et Iflöris pour les Arbres et les fleurs, Ödos et le Gouffre de la mer pour la poussée, Za'Lelelele et Huacoàlt pour les jetons, L'Humanité et Longue vue pour l'artillerie), plutôt que les plus fortes cartes du jeu.
- Toujours laissées de côté : Désespoir, Destruction, Assassin royal, Possession.
- Liste complète, description et plan de jeu de chacun : `data/decks-depart.json` (onglet « Decks de départ » de l'atelier). Aucune partie entre IA n'a été jouée pour ces decks (demande de Julian).

Comptes existants : un joueur a reçu les cartes de l'ancienne version de son deck de départ, et les garde. Il peut lui manquer des cartes de la nouvelle version, qui est alors grisée dans le salon (« il vous manque N cartes ») ; ses decks enregistrés de 60 cartes se lisent toujours, grisés (« 60 cartes sur 40 : retirez-en 20 »).

## Six decks refaits (13/12/2026)

Demande de Julian (« Une fois les changements intégrés, retravaille tous les decks en les prenant en compte ») : les six decks ont été recomposés après le report de l'atelier du 13/12/2026 (8 cartes nouvelles, 12 Empereurs, plus de faveur de divinité au début du tour, main de 7, infections et pièges permis dans les zones de déploiement, retrait de l'Empereur témoin).

| Deck | Empereur | Pions / sorts / bâtiments | Épiques | Nouvelles cartes |
| --- | --- | --- | --- | --- |
| La Toile de Khim Tay | Dirakäs - Mère des Araignées (ses Araignées ont Rapide) | 26 / 21 / 13 | Les trois cœurs d'Animenor, Amrar'Ga, Lila, Dalpha, Œil de Khim Tay | Araignée du Val'Helm ×3, Tireur d'élite ×2 |
| La Peste rouge | Hastur - la Perpétuation et l'Extinction (Rapide, infecte les cases où il entre ; Corrompu depuis la correction de Julian du 13/12/2026) | 26 / 21 / 13 | Lune rouge, Umburz, Lisvall'Ba, Cauchemar, Usurpation | Mage de sang ×1 |
| Le Bosquet sacré | Filitus, Vie Éternelle (actif : se soigne de 3 PV) | 26 / 21 / 13 | Mélène, Ahvaïn, Rodrygue IV, L'épée Vie, Œil de Filitus | Sorcière Cir'Hoi ×3 |
| Les Pirates de la Baie | Renanda - Reine des Profondeurs (Ancré, portée 4, déplace sa cible) | 26 / 21 / 13 | Hodora, Meerymah, Leopold De Ponce | Assassin Hesh'Lir ×2, Tour à vapeur ×1 |
| L'Essaim de la nuit | Héra, la Jouissance et la Souffrance (pioche 1 carte par dégât subi) | 26 / 21 / 13 | Za'Lelelele, Lila | Araignée du Val'Helm ×2, Mage de sang ×2 |
| La Batterie de la Baie | Mazmur - la Paix et la Guerre (actif : 2 faveurs au choix) | 26 / 21 / 13 | Piston de mort, L'Humanité | — |

Choix communs aux six :

- 60 cartes, toujours 26 pions, 21 sorts et 13 bâtiments, dont 9 à 11 bâtiments communs à 1 PO qui produisent les faveurs du deck : sans la faveur de divinité, ce sont eux qui paient tout le reste, et une main de départ de 7 cartes en contient en moyenne une et demie.
- Plus de cartes à 1 faveur au début de la courbe, pour avoir quelque chose à jouer au 2e tour.
- Chaque Empereur va avec le plan du deck. Héra, la Jouissance et la Souffrance va à l'Essaim, où l'Autel du sacrifice et Amélia Rasdera la blessent exprès pour piocher.
- Laissées de côté : Tour (Khim Tay), Mercenaire, Garde du corps, Marché, Bélier de siège, Grande peste et Fléau des rois en double (les deux frappent aussi ses propres Empereurs), Eraserias - Père des Gardiens (15 faveurs), Filitu'Hoi (PV des Empereurs sans fin), Zajaex'us, Désespoir, Assassin royal, Cité de Sang, Possession.

Tournoi de l'IA (`npm run tournoi -- 10 1`, 210 parties, victoires sur l'ensemble) : avant la refonte, Toile 52 %, Pirates 42 %, Batterie 42 %, Essaim 24 %, Bosquet 20 %, Peste rouge 10 % ; après, Toile 46 %, Pirates 34 %, Essaim 34 %, Batterie 30 %, Bosquet 16 % (70 % « aux points » : il domine mais conclut rarement), Peste rouge 8 %. Les écarts entre les decks se resserrent. La Peste rouge restait la plus faible parce qu'Hastur (5 PV) n'était pas Corrompu et se blessait sur ses propres cases infectées : Julian a confirmé que c'était une erreur, Hastur est Corrompu depuis le 13/12/2026, et la Peste rouge a reçu deux Murs et une Tour rouge à la place des Assassins rouges. Elle n'a pas été rejouée depuis cette correction (demande de Julian).

## Six decks de départ (12/12/2026)

Demande de Julian : un deck par divinité et deux decks à deux divinités, construits autour des archétypes qui se prêtent le mieux à un deck, avec une bonne répartition de pions, de sorts et de bâtiments. Ils sont dans `data/decks-depart.json` et dans l'atelier (onglet « Decks de départ »), où Julian les ajuste carte par carte ; `tests/deck-par-joueur.test.ts` les fait vérifier par le moteur.

| Deck | Divinité | Archétype | Pions / sorts / bâtiments | Épiques |
| --- | --- | --- | --- | --- |
| La Toile de Khim Tay | Khim Tay | Araignées et contrôle | 28 / 19 / 13 | Lila, Dalpha, Amrar'Ga, Kalvan, Œil de Khim Tay, Les trois cœurs d'Animenor |
| La Peste rouge | Héra | Cases infectées et Corrompus | 30 / 18 / 12 | Umburz, Lisvall'Ba, Zajaex'us, Rosariel l'enfant maudit, Grande peste, Lune rouge |
| Le Bosquet sacré | Filitus | Arbres et soins | 29 / 19 / 12 | Mélène, Eraserias, Ahvaïn, Rodrygue IV, L'épée Vie, Œil de Filitus |
| Les Pirates de la Baie | Renanda | Déplacements forcés et pièges | 29 / 18 / 13 | Leopold De Ponce, Meerymah, Ödos, Piston de mort, Hodora |
| L'Essaim de la nuit | Héra (faveurs Héra et Khim Tay) | Jetons Zal'Dry et Araignée, sacrifices | 25 / 21 / 14 | Za'Lelelele, Lila, Âpreté, Rosariel l'enfant maudit |
| La Batterie de la Baie | Filitus (faveurs Filitus et Renanda) | Forteresse et artillerie : Magnétique, attirer, engins de siège | 31 / 16 / 13 | L'Humanité, Piston de mort |

Choix communs aux six :

- 60 cartes, le minimum : chaque carte a plus de chances de sortir.
- 12 à 14 bâtiments, presque tous communs à 1 PO : avec 1 faveur par tour de la divinité, ce sont eux qui paient le reste. Chaque deck a des bâtiments à faveurs de ses divinités et 2 ou 3 bâtiments à PO.
- Les duos sont pris là où les cartes hybrides font un deck : Héra et Khim Tay partagent les jetons (Ba'Hal, Couvée, Charnier, Za'Lelelele, Cité Rouge) ; Filitus et Renanda, la défense et les déplacements (Capitaine Kraes Miakrevi, Repli ordonné, Repêchage, L'Humanité). La divinité d'un duo est celle qui a le moins de bâtiments à faveurs dans le deck.
- Quelques cartes universelles dans chacun : Bandages, Corvée des bâtisseurs, et selon le deck Garde du corps, Mercenaire, Marché, Catapulte, Bélier de siège.
- Laissées de côté exprès : les cartes « sans effet » de la liste ci-dessous, Désespoir, Assassin royal, Cité de Sang et Possession (les plus fortes de la liste « Plus fortes »), et les cartes à trois divinités.

Les six decks joués entre eux par l'IA le 12/12/2026 (avec l'ancien outil `npm run decks-depart -- 10 1`, remplacé depuis par `npm run tournoi`, dont le rapport est `docs/simulations-decks.md` : 10 parties par affiche, 210 parties, 31 tours par joueur en moyenne, 46 % arrêtées à la limite de 40 tours chacun ; à 10 parties par affiche, un pourcentage peut se tromper de 30 points) :

| Deck | Victoires - défaites |
| --- | --- |
| La Toile de Khim Tay | 25 - 9 |
| Les Pirates de la Baie | 15 - 17 |
| L'Essaim de la nuit | 13 - 16 |
| La Batterie de la Baie | 12 - 9 |
| Le Bosquet sacré | 7 - 3 (il ne perd presque jamais, mais 9 miroirs sur 10 vont à la limite) |
| La Peste rouge | 6 - 24 |

Le premier joueur gagne 49 % des parties conclues. La Peste rouge est la plus faible face à l'IA, qui ne tire pas parti des cases infectées ; une version plus directe (sans Lisvall'Ba, Grande peste, Fléau des rois ni Élixir, avec plus de Tours, d'Archers de sang et de Portails de Morgul) n'a pas fait mieux (7 - 28), elle est donc restée telle quelle. C'est le premier deck à essayer entre joueurs. Le Bosquet sacré garde le défaut de Filitus dans le mode à 4 decks : il tient, mais gagne peu.

## Cartes à revoir

Mise à jour du 12/12/2026 au soir : Julian a revu toutes les cartes dans l'atelier (45 modifications reportées, voir `CLAUDE.md`, « Modifications de Julian du 12/12/2026 au soir ») et la liste est vide. Ce qui suit est l'état d'avant, gardé pour mémoire.

La liste de travail était dans `data/mode-deck-a-revoir.json` (58 entrées, 52 cartes), montrée dans l'atelier (onglet « Decks de départ », filtre « À revoir » de l'onglet « Cartes », rappel dans la fiche de chaque carte) avec une piste pour chacune. Elle reprend les quatre groupes ci-dessous et en ajoute deux :

- Coût de trois divinités (10) : Sarar, Possession, Échange des âmes, Éveil des pierres, Ymrid Roi de l'ancien Empire, Sanctuaire inviolable, Souffle de vie, L'Humanité (deux divinités, mais 5 + 5 + 5 PO), Grande marée, Neona Raxh. Avec 1 faveur par tour de la seule divinité choisie, elles ne se paient qu'avec des bâtiments à deux divinités ou des faveurs aléatoires.
- Plus fortes dans un deck construit (13) : Désespoir, Assassin royal (2 exemplaires possibles dans n'importe quel deck), Don de mort, Possession, Chef de guerre, Portail de Morgul, Cité de Sang, Moisson, Arquebusier de la Baie, Destruction et Dynamite (les bâtiments sont presque la seule source de faveurs), et les deux cartes Récompense, dont la quête tient maintenant dans un seul deck.

Lecture des 224 cartes et de leurs traductions. Les cartes qui piochent simplement (« piochez 1 carte ») ou qui gagnent des faveurs de leur divinité restent telles quelles.

### Sans effet dans ce mode (4)

Elles agissent sur le choix du deck à la pioche, qui n'existe plus. Elles se jouent encore, mais ne font rien.

| Carte | Deck | Texte |
| --- | --- | --- |
| L'ère de Filitus | Filitus, Rare, sort | Pendant 2 tours, les joueurs doivent piocher dans le deck Filitus. |
| L'ère d'Héra | Héra, Commun, sort | Pendant 2 tours, les joueurs doivent piocher dans le deck Héra. |
| Interdit | Khim Tay, Rare, sort | Choisissez un deck : votre adversaire ne peut pas y piocher pendant ses 2 prochains tours. |
| Éclipse | Khim Tay, Épique, sort | Choisissez un deck : plus personne ne peut y piocher jusqu'à la fin de la partie. |

Il faut leur donner un autre effet, ou les réserver au mode à 4 decks. Julian a refait L'ère de Filitus, L'ère d'Héra et Interdit le 12/12/2026 au soir ; Éclipse reste sans effet (13/12/2026).

### Texte à réécrire : « deck au choix », « deck aléatoire », « chacun des 4 decks » (12)

Le moteur les fait déjà piocher dans le deck du joueur ; seul le texte doit changer (« piochez 1 carte », « le premier bâtiment de votre deck »…).

| Carte | Deck | Texte actuel | Remarque |
| --- | --- | --- | --- |
| Belleville | Filitus, Rare, bâtiment | Actif : payez 3 PO pour piocher le premier bâtiment du deck de votre choix. | Dans un deck construit, on sait quel bâtiment sortira : l'effet devient plus fort. |
| Reconstruction | Filitus, Commun, sort | … posez gratuitement le premier bâtiment de même rareté du deck de votre choix. | Idem. |
| Portail de Rasdanar | Héra, Rare, bâtiment | Actif : payez 8 faveurs Héra pour piocher le premier pion d'un deck aléatoire et l'invoquer gratuitement… | Idem : il ne tire plus au hasard parmi 4 decks. |
| Fosse aux cadavres | Héra, Commun, bâtiment | Actif : sacrifiez un pion allié pour piocher 1 carte d'un deck aléatoire. | |
| Loup Le Baud | Khim Tay, Rare, pion | Actif : piochez 1 carte d'un deck aléatoire. | |
| Moisson | Khim Tay, Commun, sort | Piochez 2 cartes de decks aléatoires. | |
| Umis Grise - l'Œil du Chaos | Khim Tay, Rare, pion | Actif : chaque joueur pioche 1 carte d'un deck aléatoire. | Chacun pioche dans son propre deck. |
| Neona Raxh | Renanda, Épique, pion | Actif : piochez 1 carte d'un deck aléatoire. | |
| Nouveau départ | Renanda, Rare, sort | Chaque joueur défausse sa main, puis pioche 5 cartes de decks aléatoires. | Peut vider un petit deck très vite. |
| Butin de guerre | Universelles, Rare, sort | Piochez 1 carte d'un deck aléatoire ; vous pouvez la jouer gratuitement ce tour. | |
| Conseil de guerre | Universelles, Épique, sort | Piochez 1 carte de chacun des 4 decks. | Donne 4 cartes de son deck. |
| Père Saltim | Universelles, Épique, pion | Actif : piochez 2 cartes de decks aléatoires. | Son autre actif est dans la liste suivante. |

### Affaiblies : faveurs aléatoires ou de chacun des 4 decks (10)

Elles fonctionnent, mais dans un deck à une ou deux divinités, une partie des faveurs tombe dans des divinités qu'on ne joue pas. Une réécriture possible : « faveurs de la divinité de votre choix » au lieu de « faveurs aléatoires ».

Avec la nouvelle règle des faveurs (1 par tour, de la divinité choisie), ces cartes et les bâtiments qui produisent des faveurs d'autres divinités deviennent en revanche le seul moyen de payer un deck à plusieurs divinités.

| Carte | Deck | Texte |
| --- | --- | --- |
| Floraison | Filitus, Commun, sort | Gagnez 4 faveurs aléatoires. |
| Temple des Dix | Filitus, Commun, bâtiment | Actif : payez 1, 2 ou 3 faveurs Filitus pour gagner autant de faveurs d'un autre deck aléatoire. |
| Constante Desäng | Filitus, Épique, pion | Actif : gagnez 1 ou 2 faveurs (aléatoire) de chacun des 4 decks. |
| Autel du sacrifice | Héra, Commun, bâtiment | Actif : infligez 1 dégât à un de vos Empereurs pour gagner 2 faveurs aléatoires. |
| Kal'Go | Khim Tay, Rare, pion | Actif : gagnez 1 faveur aléatoire. |
| Temple de Khim Tay | Khim Tay, Commun, bâtiment | Actif : gagnez 1 faveur aléatoire. |
| Prière ouverte | Universelles, Rare, pion | Actif : gagnez 4 faveurs aléatoires. |
| Père Saltim | Universelles, Épique, pion | Actif : gagnez 10 faveurs d'un deck aléatoire. |
| Marché ambulant | Universelles, Commun, bâtiment | Actif : gagnez 1 faveur aléatoire. |
| Puissance divine | Universelles, Rare, sort | Gagnez 2 faveurs de chacun des 4 decks. |

Savoir multiple (« piochez 1 carte par type de faveur que vous possédez ») fonctionne aussi, mais devient faible dans un deck à une seule divinité.

### Sens changé par la pioche d'une seule carte (8)

Elles fonctionnent avec la règle « Scan » décrite plus haut, mais rapportent moins qu'avec la pioche de 3 cartes. Les Prières ont été retirées depuis, et les cinq bâtiments à Prière refaits par Julian (1 / 2 / 3 PO, Marché à actifs).

| Carte | Deck | Ce qu'elle donne |
| --- | --- | --- |
| Bibliothèque interdite | Khim Tay, Commun, bâtiment | Scan |
| Oracle de l'Empire | Khim Tay, Commun, pion | Scan |
| Umis Grise - l'Œil du Chaos | Khim Tay, Rare, pion | Scan |
| Remparts de la cité | Filitus, Commun, bâtiment | 1 Prière par tour |
| Autel du sacrifice | Héra, Commun, bâtiment | 1 Prière par tour |
| Cité des exilés | Khim Tay, Commun, bâtiment | 1 Prière par tour |
| Baie des confédérés | Renanda, Commun, bâtiment | 1 Prière par tour |
| Marché | Universelles, Rare, bâtiment | 1 Prière par tour |

### Quêtes

Elles deviennent plus faciles : on peut mettre dans son deck toutes les cartes d'une quête. Œil de Khim Tay et Œil de Filitus (« La Darpha perdue ») vont ensemble dans un deck Khim Tay et Filitus. Le réglage `quetes: 'joueur'` (chacun avance pour lui) reste le plus naturel.
