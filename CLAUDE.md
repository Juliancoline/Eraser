# ERASER (Game card) — projet de jeu

Ce fichier est la mémoire du projet. Il récapitule les règles, les décisions déjà prises et la façon de construire le jeu. Lis-le en entier avant toute tâche, puis `docs/feuille-de-route.md` pour savoir où en est le projet.

Auteur du jeu : Julian. Langue du projet : français (règles, cartes, interface). Nom du jeu : **ERASER**, sous-titre « Game card » (nom de travail précédent : Les Quatre Decks).

## Le projet en une phrase

Un jeu de cartes et de plateau pour 2 joueurs, inspiré des échecs : chaque joueur arrive avec son deck (60 cartes, une divinité), construit son armée pendant la partie en piochant dans ce deck, et gagne en éliminant le vrai Empereur adverse, caché parmi un leurre. Objectif : une version jouable en ligne dans le navigateur, entre testeurs, pour éprouver les interactions entre les cartes.

## Contenu du dossier

| Chemin | Contenu |
| --- | --- |
| `CLAUDE.md` | Ce fichier : règles, décisions, architecture. |
| `docs/feuille-de-route.md` | Les étapes de construction, avec ce qui marque la fin de chacune. |
| `data/cartes/*.json` | Les 232 modèles de cartes : un fichier par deck, les universelles, les jetons ; et `recompenses.json`, les cartes « Récompense » qu'on n'obtient que par une quête (dans aucun deck) ; et `empereurs.json`, les 12 cartes Empereur (13/12/2026). |
| `data/paquets.json` | Les règles des paquets et de l'économie (13/12/2026) : types de paquets, prix, chances de chaque rareté, versions foil et full art, protection contre les doublons, gains des parties, cadeau de départ. Proposées par Claude, réglées par Julian dans l'atelier (onglet « Paquets »). Lu par `src/moteur/paquets.ts`. |
| `data/en-ligne.json` | Les règles des parties en ligne (étape 7, 13/12/2026) : chrono imposé aux parties trouvées par la file (tour, placement, mulligan, choix pendant le tour adverse, tours manqués avant l'abandon), file d'attente, discussion. Réglées par Julian dans l'atelier (onglet « Paquets », section « Parties en ligne »). Lu par `src/moteur/en-ligne.ts`. |
| `data/beta-test.json` | Le mode « Beta test » (13/12/2026) : les règles qu'on y essaie (options de règles remplacées dans les parties de ce mode) et leur explication aux joueurs. Lu par `src/moteur/beta.ts`. Voir « Mode Beta test ». |
| `data/quetes.json` | Les quêtes écrites par Julian dans l'atelier : cartes à jouer, cartes Récompense données. Lu par `src/moteur/quetes.ts`. |
| `data/toutes-les-cartes.csv` | Les mêmes cartes en un seul tableau (séparateur `;`, UTF-8). |
| `data/effets/catalogue.json` | Le vocabulaire des effets : déclencheurs, briques, sélecteurs, durées, compteurs. |
| `data/lexique.json` | Les mots-clés et les effets spéciaux du plateau (case infectée, case détruite, pièges, déplacement forcé, fatigue) : règle complète, rappel court, valeurs lues par le moteur. Lu par `src/moteur/lexique.ts`, modifié par Julian dans l'atelier. |
| `data/effets/<deck>.json` | La traduction de chaque carte en déclencheurs et briques, indexée par `id` (`recompenses.json` pour les cartes Récompense). |
| `docs/briques.md` | Le format des effets structurés et les conventions d'interprétation. |
| `docs/relecture-effets.md` | Produit par l'outil : avancement, questions pour Julian, effets spéciaux. |
| `docs/suivi-cartes.md` | Produit par `npm run suivi` : chaque carte implémentée et testée ou non. |
| `docs/audit-13-12.md` | Audit du 13/12/2026 : 2000 parties au hasard (aucun bug), bugs corrigés (Désespoir pris par Possession, Voyance de Naäs), interactions vérifiées, méta (Désespoir, Eraserias), questions pour Julian. |
| `docs/etape-7-mise-en-relation.md` | L'étape 7 (trouver un adversaire, chrono imposé, abandon, discussion, profils) : réponses de Julian, ce qui a été construit le 13/12/2026, et le plan d'origine. |
| `docs/mode-deck-par-joueur.md` | Le jeu à un deck par joueur (12/12/2026, seul mode depuis le 13/12/2026) : ses règles, les réponses de Julian, les six decks de départ, les cartes revues. |
| `data/decks-depart.json`, `data/mode-deck-a-revoir.json` | Les six decks de départ (ajustés par Julian dans l'atelier ; lus par `src/moteur/decks-depart.ts`) et les cartes à revoir (groupe, raison, piste ; liste vide depuis le 12/12/2026 au soir). `npm run tournoi` les fait jouer entre eux par l'IA. |
| `docs/reecriture-cartes.md` | Réécriture des textes du 12/12/2026 : ancien et nouveau texte de chaque carte, points à confirmer par Julian. |
| `outils/suivi-cartes.ts` | Écrit ce suivi à partir du moteur et des tests de `tests/cartes/`. |
| `outils/verifier-effets.mjs` | Vérifie les traductions (`node outils/verifier-effets.mjs --rapport`). |
| `src/moteur/` | Le moteur de règles pur, en TypeScript : état, actions, phases, géométrie, combat, vue filtrée par joueur, quêtes (`quetes.ts`), bilan de fin de partie (`bilan.ts`), decks de départ (`decks-depart.ts`), règles de la collection d'un joueur (`collection.ts` : exemplaires, versions foil et full art, cartes manquantes à un deck), règles des decks d'un joueur (`decks-joueur.ts` : six decks, 60 cartes, deck jouable ou grisé, code de deck), paquets (`paquets.ts` : règles de `data/paquets.json`, tirage d'un paquet, gains d'une partie), règles des parties en ligne (`en-ligne.ts`, `data/en-ligne.json`), ce que le chrono fait à la place d'un joueur (`chrono.ts` : qui est attendu et pour quoi, action forcée). |
| `src/serveur/` | Le serveur arbitre (Node) : démarrage et variables d'environnement (`serveur.ts`), routes HTTP (`application.ts`, la liste complète en tête du fichier), parties par code, flux en direct, salon, revanche (`parties.ts`), base Postgres ou PGlite et ses migrations (`base.ts`), sauvegarde des parties dans la base (`stockage.ts`), comptes des joueurs (`comptes.ts`), collections des joueurs, deck de départ et code des testeurs (`collection.ts`), decks des joueurs et sauvegardes de « Jouer seul » (`decks.ts`), écus, paquets et gains (`boutique.ts`), file d'attente « Trouver un adversaire » (`file-attente.ts`), résultats des parties et profils des joueurs (`profils.ts`), e-mails par Resend (`courriel.ts`) ; le chrono imposé, l'abandon forcé et la discussion sont dans `parties.ts`. |
| `src/interface/` | La page du navigateur : écran de partie (`main.ts`, `partie.css`), menu principal et écrans hors partie (`ecrans.ts`, `ecrans.css`), écrans de compte (`compte.ts` : connexion imposée avant tout, inscription, mot de passe oublié, confirmation de l'adresse, choix du deck de départ, code des testeurs, « Mon compte »), ce que le serveur sait du joueur connecté, gardé en mémoire le temps de la visite (`ma-collection.ts` : collection, decks, « Jouer seul », parties en cours), choix du deck (`choix-deck.ts`), « Mes decks » et l'éditeur de decks (`mes-decks.ts`), « Trouver un adversaire » et la fiche de profil d'un joueur (`mise-en-relation.ts`), la Boutique et l'ouverture des paquets (`boutique.ts` ; explosion et son du paquet partagés avec la pioche : `paquet.ts`), livret des règles (`livret.ts`), réglages gardés dans le navigateur (`options.ts`), dessin des cartes (`carte.ts`), éléments graphiques de la charte (`dessin.ts` : sceaux, médaillons, icônes, pions, bâtiments, plateau, dos, logo), zoom et infobulles (`zoom.ts`), animations (`animations.ts`), socle de style partagé avec l'atelier (`style.css`), polices (`polices/`). |
| `docs/direction-artistique/` | La direction artistique validée (charte, maquettes, couleurs, polices, éléments graphiques, sources). Voir « Direction artistique ». |
| `src/simulation/armees.ts`, `src/simulation/commun.ts`, `outils/armees.ts` | Batailles de petites armées entre IA, taux de victoire (`npm run armees`) ; `commun.ts` : outils partagés des simulations. |
| `src/simulation/partie.ts`, `outils/tournoi.ts` | Parties complètes jouées par une IA (mulligan, pioche, cartes, actifs, déplacements, attaques) et tournoi entre les decks de départ (`npm run tournoi`). |
| `docs/simulations-decks.md` | Produit par `npm run tournoi -- … --rapport` : classement des decks, premier et second joueur, fins de partie, cartes. |
| `tests/` | Tests automatisés (Vitest) : moteur, decks construits (`tests/deck-par-joueur.test.ts`), batailles d'armées, serveur, un test par carte dans `tests/cartes/`, les quêtes (`tests/quetes.test.ts`), les mécaniques communes des effets (`tests/mecaniques-communes.test.ts`), et un test de fumée qui joue chacune des 224 cartes et des cartes Récompense (`tests/fumee.test.ts`), et des parties complètes jouées au hasard (`tests/parties-aleatoires.test.ts` : avec les decks de départ, et avec des decks et des Empereurs tirés parmi toutes les cartes ; `PARTIES_ALEATOIRES=200` pour en jouer plus) ou par l'IA du tournoi (`tests/simulation-parties.test.ts`), et les comptes et les collections, contre un vrai serveur et une base en mémoire (`tests/comptes.test.ts`), et les règles de la collection (`tests/collection.test.ts`), et les paquets (`tests/paquets.test.ts` ; la Boutique du serveur est dans `tests/comptes.test.ts`), et la mise en relation (`tests/en-ligne.test.ts` : file, chrono imposé, abandon ; la file, les profils et la discussion contre un vrai serveur sont dans `tests/comptes.test.ts`), et le mode Beta test (`tests/beta-test.test.ts`). |
| `railway.json`, `docs/mise-en-ligne.md` | L'hébergement sur Railway (construction, démarrage, vérification `/api/sante`) et le guide pas à pas pour Julian : Railway, base Postgres, nom de domaine, Resend, variables. |
| `outils/atelier/` | Atelier des cartes : page publiée hors du jeu (artefact claude.ai) où Julian modifie et crée les cartes, écrit les quêtes et lit les statistiques des cartes en graphiques, et l'outil qui reporte ses modifications dans `data/` (`LISEZMOI.md`). |
| `reference/plateau-de-test.html` | Premier prototype jouable (plateau 8×8, 13 types de pions, survol des zones). Il suit d'anciennes interprétations, voir « Points à surveiller en test ». |

La source de vérité des cartes est le tableur de Julian (onglets Khim Tay, Héra, Filitus, Renanda, Universelles, Synthèse, Règles). Les fichiers de `data/` en sont l'export. Quand une carte change dans le tableur, on régénère `data/` ; le code ne doit jamais contenir de texte ou de statistique de carte en dur.

## Univers et identité des decks

Dark fantasy médiévale. Les cartes sont rangées par divinité (Khim Tay, Héra, Filitus, Renanda) et universelles. Jusqu'au 12/12/2026, ces quatre « decks » étaient publics et partagés entre les joueurs ; depuis le 13/12/2026, chaque joueur construit son propre deck en y puisant (voir « Decks des joueurs »). Le mot « deck » désigne donc encore, dans les données et dans cette section, l'ensemble des cartes d'une divinité.

| Deck | Thème | Style de jeu | Archétypes dominants | Types de pions propres |
| --- | --- | --- | --- | --- |
| Khim Tay | Empire de la vision, Naä Dry | Contrôle : vision, défausse, cimetière, pioches et faveurs au hasard, jetons Araignée, jeton Muraille | Renard (mages en diagonale), Cavalier (assassins), Tireur d'élite | Humain, Naä Dry, Créature, Demi-dieu |
| Héra | Culte de la peste | Agressif : cases infectées, sacrifices, jetons Zal'Dry et Être du néant | Bombardier, Berserker, Duelliste | Corrompu, Bête, Zal'Dry |
| Filitus | Ordre de défense | Défensif : soins, Bouclier, Blindé, jetons Arbre (pions bâtiments), armes de siège | Colosse, Duelliste, Gardien, Tireur d'élite | Humain, Golem, Huvry'Or |
| Renanda | Pirates et technologie à vapeur | Déplacements : repousser, attirer, échanger, pièges, coups de grâce | Cavalier, Renard, Bombardier | Pirate, Automate |
| Universelles | Guerre médiévale | Soldats, mercenaires, engins de siège ; payées en PO | — | Humain, Mercenaire, Engin de siège |

Correspondances avec les anciens decks (pour lire les notes des cartes) : Héra ← Bio (Mutant devient Corrompu, clones deviennent Goules), Filitus ← Solar (Robot devient Golem), Renanda ← Steam (Robot devient Automate), Khim Tay ← Cyber. Depuis les modifications de Julian du 12/12/2026, beaucoup de cartes ont un nouveau nom (personnages et lieux de son univers : Zal'Dry, Huvry'Or, Naä Dry, Nim'Or…) ; leur `id` n'a pas changé et garde l'ancien nom (`filitus-titan-d-airain` est « Moxya des larmes »). Deux cartes ont changé de deck en gardant leur `id` : `hera-cauchemar` (« Âpreté ») est dans le deck Khim Tay, `khim-tay-za-lelelele` (« Rosariel, l'enfant maudit ») dans le deck Héra.

## Composition

Composition des cartes de chaque divinité (l'ancien deck partagé ; elle sert de réserve aux decks construits) : 52 modèles, 114 cartes.

| Rareté | Modèles | Exemplaires | Pions | Sorts | Bâtiments | Cartes |
| --- | --- | --- | --- | --- | --- | --- |
| Commun | 23 | 3 | 10 | 8 | 5 | 69 |
| Rare | 16 | 2 | 7 | 5 | 4 | 32 |
| Épique | 13 | 1 | 7 | 4 | 2 | 13 |

Hybrides par deck : 9 doubles (3 avec chacun des 3 autres decks) et 3 triples (un par combinaison de trois decks qui l'inclut). Une carte hybride appartient à un seul deck (celui de son fichier) mais coûte des faveurs de chaque deck indiqué.

Cartes universelles : 16 modèles, utilisables dans tout deck construit (aux limites d'exemplaires de leur rareté).

## Règles du jeu

### Matériel et plateau

- Plateau de 8 × 8 cases. Rangées numérotées 1 à 8 du point de vue de chaque joueur.
- Zone de déploiement : les 2 premières rangées de chaque camp.
- Rangée de bâtiments : hors du plateau, derrière la rangée 1 de chaque camp, 8 emplacements (un par colonne).
- Notation des déplacements et portées : `H V` = horizontal et vertical, `D` = diagonale, `H V D` = les 8 directions, `L` = saut du cavalier aux échecs (2 cases puis 1 de côté, par-dessus les pions), `V` seul = vertical seulement, `H` seul = horizontal seulement. Le chiffre est le nombre maximum de cases. `2-4 H V` (ou `2 à 4 H V`) donne aussi un minimum : de 2 à 4 cases (demande de Julian du 11/12/2026 ; le Trébuchet, `7-8 H V`, et la Catapulte, `3-6 V`, s'en servent).

### Les Empereurs

- Chaque joueur a deux Empereurs : le vrai et le Faux-Empereur. Ils sont identiques en tout : ce sont deux copies de la carte Empereur de son deck (voir « La carte de l'Empereur »).
- Douze Empereurs (`data/cartes/empereurs.json`, créés par Julian dans l'atelier le 13/12/2026), de 3 à 20 PV, chacun avec ses capacités. L'Empereur témoin (1 ATK, 10 PV, sans effet), qui servait en attendant, a été retiré du jeu le 13/12/2026 (demande de Julian).
- Au début de la partie, chaque joueur place ses deux Empereurs où il veut dans sa zone de déploiement. Seul lui sait lequel est le vrai.
- Les Empereurs sont des pions : ils comptent dans la limite de 3 pions déplacés par tour.
- Éliminer le Faux-Empereur ne change rien. Éliminer le vrai Empereur adverse fait gagner la partie.
- Un effet qui cible « un Empereur » peut viser n'importe lequel des quatre. « Vos Empereurs » désigne les deux Empereurs du joueur.

#### La carte de l'Empereur

Demande de Julian du 13/12/2026 (« Les empereurs vont devenir un type de carte ») :

- L'Empereur est une catégorie de carte (`categorie: "Empereur"`, fichier `data/cartes/empereurs.json`, traductions dans `data/effets/empereurs.json`). Chaque deck en choisit un parmi ceux que le joueur possède ; il n'est pas une des 60 cartes et ne se pioche pas. Ses PV, son ATK, son déplacement, sa portée, ses mots-clés et ses capacités deviennent ceux des deux Empereurs du joueur ; le Faux-Empereur reste la copie exacte du vrai.
- Les Empereurs s'obtiennent comme les cartes, au taux d'une épique (étape 6). Julian en a créé douze dans l'atelier le 13/12/2026 ; aucun n'est offert à tous. Chaque deck de départ a le sien, que le joueur reçoit avec le deck (`choisirDepart`). L'Empereur témoin, offert à tous jusque-là, a été retiré le 13/12/2026 : la migration 7 de la base donne à chaque compte l'Empereur de son deck de départ, remplace le témoin dans les decks enregistrés (par l'Empereur du deck de départ du joueur, sinon par celui du deck de départ de la divinité du deck) et le retire des collections. Une partie sauvegardée avant le lit encore : un deck sans Empereur ou avec le témoin reçoit l'Empereur du deck de départ de sa divinité (`empereurParDefaut` de `decks-depart.ts`), et un Empereur inconnu d'une vieille vue devient un Empereur sans capacité (`empereurDisparu` de `cartes.ts`).
- Hastur est Corrompu (correction de Julian du 13/12/2026 : son type manquait) : il ne souffre pas des cases infectées qu'il crée.
- Ils remplacent la faveur de divinité : certains auront « au début de votre tour, gagnez 1 faveur … ». Une capacité « au début de votre tour » ou « à la fin de votre tour » d'un Empereur ne joue qu'une fois par tour, pas une fois par Empereur : elle est portée par le premier des Empereurs du joueur encore en jeu et non privé de ses capacités (ordre de création, qui suit l'ordre des cases ; rien ne dit donc lequel est le vrai). Interprétation, à confirmer par Julian. Les autres capacités (passifs, actifs, mots-clés) valent pour chacun des deux.
- Dans le moteur : `DeckConstruit.empereur` (id de la carte ; sinon `empereurParDefaut(divinite)`, pour les parties sauvegardées avant) ; `creerDecksConstruits` refuse un Empereur inconnu et un Empereur glissé parmi les cartes ; `pionEmpereur` (`effets.ts`) crée les deux pions ; l'option de règle `empereur` (`null` par défaut) force encore des statistiques communes, pour les tests ; `capacitesDe` (`derive.ts`) applique « une fois par tour ». Tests : `tests/empereurs.test.ts`.
- La divinité d'un deck ne se choisit plus : elle se déduit de l'Empereur s'il appartient à une divinité, sinon de la divinité la plus présente dans les cartes (`diviniteDuDeck`), et ne sert plus qu'au dos des cartes et à la couleur du deck.

### Decks des joueurs

Décision de Julian du 12/12/2026 au soir, appliquée le 13/12/2026 : il n'y a plus qu'un mode de jeu. Le jeu à 4 decks partagés et les Prières (les anciennes relances) ont été retirés ; les parties sauvegardées avant ne se rouvrent plus (version d'état 2).

- Chaque joueur joue avec son deck (option `decksConstruits`, obligatoire : `creerPartie` refuse une partie sans deck pour chacun) : 60 cartes exactement (`tailleDeck`, `{min: 60, max: 60}` ; 60 à 80 jusqu'au 13/12/2026, demande de Julian à l'étape 5), 3 exemplaires au plus d'une commune, 2 d'une rare, 1 d'une épique (`exemplairesParRarete`), sans autre limite. Les cartes de toutes les divinités et les universelles peuvent s'y mêler.
- Chaque deck a un Empereur, choisi à part (voir « La carte de l'Empereur »). La faveur de divinité au début du tour est retirée (demande de Julian du 13/12/2026, « retire complètement le système de mana ») : `faveurDiviniteParTour` vaut 0 ; les parties sauvegardées avant gardent leur valeur (1).
- Six decks de départ (`data/decks-depart.json`, onglet « Decks de départ » de l'atelier) : un par divinité (La Toile de Khim Tay, La Peste rouge, Le Bosquet sacré, Les Pirates de la Baie) et deux duos (L'Essaim de la nuit, Héra et Khim Tay ; La Batterie de la Baie, Filitus et Renanda), 60 cartes chacun, chacun avec son Empereur (Dirakäs, Hastur, Filitus Vie Éternelle, Renanda Reine des Profondeurs, Héra, Mazmur). Refaits le 13/12/2026 avec les cartes et les Empereurs nouveaux (`docs/mode-deck-par-joueur.md`, « Six decks refaits »). Depuis la Collection (13/12/2026), un joueur joue ceux dont il possède toutes les cartes, ou un des six decks qu'il compose dans « Mes decks » (étape 5, enregistrés sur son compte). Le « deck libre » composé dans le navigateur a été retiré à l'étape 5 (demande de Julian) ; le moteur garde le champ `libre` pour les parties sauvegardées avant et pour les simulations.
- « Un deck au choix », « aléatoire » ou « chacun des 4 decks » dans un effet de pioche désignent toujours le deck du joueur. Les effets qui cherchent dans le deck (« la première carte … ») ne le mélangent pas ensuite.
- Deck vide : fatigue, 1 dégât à chacun de ses Empereurs au début de son tour (valeur dans `data/lexique.json`).
- Éclipse (« Choisissez un deck : plus personne ne peut y piocher jusqu'à la fin de la partie ») n'a plus d'effet : avec un seul deck par joueur, elle n'interdit rien (le moteur ignore l'interdiction de deck `interdire_deck`). Elle se joue encore, sans rien faire ; à refaire par Julian.

Détail et réponses de Julian : `docs/mode-deck-par-joueur.md`. Les comptes, la collection et l'éditeur de decks sont en place (étapes 3 à 5, voir « Lancer le jeu ») ; les paquets aussi (étape 6, voir « Paquets et économie »), et la mise en relation (étape 7, voir « Mise en relation »).

### Mise en place

- Chaque joueur commence avec 2 PO, aucune faveur, aucun bâtiment.
- Chaque joueur place ses deux Empereurs, puis pioche 7 cartes de son deck (`cartesDepart` ; 5 jusqu'au 13/12/2026, demande de Julian) et fait son mulligan (`mulligan`) : il désigne les cartes qu'il veut remplacer, chacune une fois au plus ; elles retournent dans le deck, qui est mélangé, et il en pioche autant. Le premier joueur commence quand les deux mulligans sont faits.
- Pas de compensation pour le joueur qui commence en second.

### Ressources

Vocabulaire fixé par Julian le 12/12/2026 : les dollars s'appellent **Pièces d'Or (PO)** ; les identifiants des données et du code gardent l'ancien nom (`cout_dollars`, `dollars`).

- Pièces d'Or (PO) : monnaie commune. +1 PO au début de chaque tour, plus la production des bâtiments.
- Faveurs : une monnaie par divinité (faveurs Khim Tay, Héra, Filitus, Renanda), produites par les bâtiments et les effets des cartes, et bientôt par certains Empereurs. Plus de faveur de divinité au début du tour depuis le 13/12/2026.
- Les PO et les faveurs non dépensées se conservent d'un tour à l'autre, sans plafond.
- Cartes des 4 divinités : payées uniquement en faveurs (hybrides : les faveurs de chaque divinité indiquée). Seule exception depuis le 12/12/2026 : L'Humanité (pion de Filitus) coûte aussi 5 PO.
- Bâtiments : posés en PO (depuis le 12/12/2026 : Commun 1 PO, Rare 3 ou 4 PO + 1 ou 2 faveurs, Épique 5 PO + 5 faveurs ; le coût exact est sur chaque carte).
- Cartes universelles : payées uniquement en PO.

### Déroulement d'un tour

Décision de Julian du 10/12/2026 : le tour n'est plus découpé en phases. Après le début du tour, le joueur fait ses actions dans l'ordre de son choix.

Début du tour, automatique :

- Gain : +1 PO.
- Les passifs « au début de votre tour » se déclenchent (production des bâtiments, etc.).
- Deck vide : fatigue.

Puis la pioche, avant toute autre action (option `piocheAvantTout`), une fois par tour, dès le premier tour : le joueur prend la carte du dessus de son deck, sans choix. Avec Voyance, il regarde 3 cartes du dessus (plus 1 par autre source de Voyance), en garde 1 et remet les autres sous son deck. Exception : l'adversaire d'Interdit ne fait pas la pioche de son prochain tour.

Ensuite, dans n'importe quel ordre :

- Jouer des cartes, à tout moment, autant que les ressources le permettent (pions, sorts, bâtiments), et payer les améliorations de bâtiments.
- Déplacements et attaques : déplacer jusqu'à 3 pions (Empereurs compris), chacun une seule fois. Un pion se déplace avant d'attaquer ; une fois qu'il a attaqué, il ne peut plus se déplacer ce tour. Le déplacement est facultatif et peut servir à reculer.
- Actifs : un seul actif de pion et un seul actif de bâtiment par tour (précision de Julian du 10/12/2026 ; options `actifsPionsParTour` et `actifsBatimentsParTour`, `null` pour revenir à « un par pion et par bâtiment »). Les sorts ne sont pas limités : on en joue autant que les ressources le permettent. Un pion qui a attaqué ce tour ne peut pas utiliser son actif, et inversement. Un pion peut se déplacer après avoir utilisé son actif (interprétation).

Fin du tour : le joueur la déclare ; si sa main dépasse 7 cartes, il défausse jusqu'à 7 (demande de Julian du 13/12/2026, option `tailleMainMax` ; 5 depuis le 12/12/2026, 10 auparavant).

Un pion posé pendant le tour peut se déplacer et attaquer aussitôt. L'ancien tour par phases (1 Pioche, 2 Début de tour, 3 Jeu, 4 Déplacements et attaques, 5 Actifs, 6 Fin) reste disponible avec l'option de règle `tourLibre: false`. Les tests des cartes l'utilisent, avec d'autres règles fixes (`REGLES_DES_TESTS` dans `tests/aide.ts` : tour par phases, pas de faveur de divinité, un actif par pion et par bâtiment, Empereurs à 5 PV ; `mainsDe3` ramène les mains à 3 cartes pour que les tests qui enchaînent les tours n'aient pas à défausser) ; les règles du jeu ont leurs tests (`tests/tour-libre.test.ts`, `tests/deck-par-joueur.test.ts`).

### Pions, déploiement et combat

- Un pion se pose sur une case libre de sa zone de déploiement, sauf si sa carte dit autre chose. Les pions bâtiments (Muraille, Tour…) se posent sur n'importe quelle case libre des 4 premières rangées de leur camp, toutes leurs cases comprises (demande de Julian du 10/12/2026, option `rangeesPionsBatiments`).
- Les pions bloquent les déplacements : on ne traverse pas un pion et on ne finit pas sur une case occupée, sauf Vol ou saut en L.
- Les attaques suivent la portée de la carte, en ligne droite. La ligne de tir s'arrête au premier pion rencontré (allié ou adverse), sauf Rayon X.
- On attaque les pions adverses. Les effets qui blessent un allié le disent explicitement.
- Une attaque inflige des dégâts égaux à l'ATK de l'attaquant. Un pion à 0 PV ou moins est éliminé.
- « Adjacent » désigne les 4 cases en croix (haut, bas, gauche, droite), sauf si la carte précise « les 8 cases qui l'entourent ».
- Pions bâtiments : des pions posés sur le plateau, souvent immobiles ; certains occupent plusieurs cases en largeur.
- Jetons (Araignée, Zal'Dry, Être du néant, Arbre, Milicien, Muraille) : des pions invoqués par des effets. L'Arbre et la Muraille sont des pions bâtiments immobiles : ils apparaissent sur une case libre des 4 premières rangées de leur camp, sauf si la carte donne un autre lieu ; les pions du propriétaire d'une Muraille tirent par-dessus elle. L'Être du néant a Vol et Bouclier. Ce ne sont pas des cartes ; éliminés, ils disparaissent. Ils comptent comme des pions pour tous les comptages (« X = nombre de pions », etc.).

### Bâtiments

- Posés en phase 3 sur un emplacement libre de sa rangée de bâtiments.
- PV : Commun 5, Rare 10, Épique 15. Production 1 / 2 / 3 selon le niveau. Amélioration au niveau 2 : 2 PO ; au niveau 3 : 4 PO.
- Tout pion peut attaquer un bâtiment adverse à sa portée (décision de Julian du 12/12/2026, option `batimentsAPortee`) : la rangée de bâtiments compte comme une rangée de plus derrière la rangée 1 de son camp. Un Archer (portée 4 H V) atteint le bâtiment de sa colonne à 4 cases, donc depuis la rangée 5 vue de son camp, si aucun pion ne coupe sa ligne de tir. Les sorts et effets peuvent aussi cibler les bâtiments. Avant cette décision, il fallait se tenir sur la dernière rangée du plateau côté adverse (`batimentsAPortee: false`, gardé par les parties sauvegardées avant).

### Cimetière et decks

- Chaque joueur a son propre cimetière : ses pions éliminés, ses sorts joués, ses bâtiments détruits, ses cartes défaussées. Les jetons n'y vont pas.
- Chaque joueur a son deck ; un deck vide ne se pioche plus, et son joueur subit la fatigue au début de chacun de ses tours.

### Mots-clés

Le mot-clé Voyance s'appelait « Scan » jusqu'au 13/12/2026 (demande de Julian) ; il avait remplacé « Vision ».

| Mot-clé | Effet |
| --- | --- |
| Rapide | Ce pion peut se déplacer sans consommer l'un des 3 déplacements du tour. |
| Riposte | Quand ce pion reçoit une attaque, même à distance, il inflige son ATK à l'attaquant. Les dégâts sont simultanés : la Riposte s'applique même si ce pion meurt de l'attaque. |
| Bouclier | La première instance de dégâts reçue est annulée, puis le Bouclier disparaît jusqu'à ce qu'un effet le rende. |
| Camouflage | Ce pion ne peut être ciblé ni par les sorts adverses ni par les actifs adverses. Il peut être attaqué, et les effets de zone non ciblés le touchent. |
| Vol | Ce pion traverse les autres pions pendant son déplacement. |
| Explosif | Chaque attaque touche aussi les 4 cases en croix autour de la cible, alliés compris (l'attaquant n'est pas touché). |
| Double attaque | Ce pion peut attaquer deux fois par phase d'attaque. |
| Voyance | Règle de Julian du 12/12/2026 au soir : chaque carte piochée (pioche du tour ou effet) est choisie parmi 3 cartes du dessus de son deck, plus 1 par autre source de Voyance (deux sources de Voyance : 4 cartes) ; les autres passent sous le deck. Les deux Empereurs d'un joueur ne font qu'une source (Naäs ; audit du 13/12/2026, à confirmer). |
| Rayon X | Les attaques traversent les pions interposés sur la ligne de tir. |
| Ancré | Ce pion ne peut pas être déplacé, repoussé ou attiré par les effets adverses. |
| Blindé | Les dégâts reçus sont réduits de 1, avec un minimum de 1 (une attaque à 0 reste à 0). |
| Magnétique | Les pions adverses adjacents à ce pion ne peuvent pas se déplacer. Les pions alliés ne sont pas affectés. |

Le d12 des cartes à mot-clé aléatoire (Élixir de corruption) suit cet ordre : 1 Rapide, 2 Riposte, 3 Bouclier, 4 Camouflage, 5 Vol, 6 Explosif, 7 Double attaque, 8 Voyance, 9 Rayon X, 10 Ancré, 11 Blindé, 12 Magnétique.

### Règles d'état du plateau

- Cases infectées (Héra) : elles restent infectées jusqu'à la fin de la partie, sauf effet contraire. Un pion non Corrompu qui entre sur une case infectée perd 1 PV. Toute case peut être infectée, zones de déploiement comprises (demande de Julian du 13/12/2026, option `infectionZonesDeploiement` ; avant, les zones de déploiement ne pouvaient pas l'être).
- Pièges (Renanda) : posés face cachée, sur n'importe quelle case libre, zones de déploiement comprises (demande de Julian du 13/12/2026, option `piegesZonesDeploiement` ; avant, hors des zones de déploiement). Le premier pion qui entre sur la case déclenche le piège, qui disparaît. En ligne, le serveur cache les pièges à l'adversaire.
- Déplacements forcés (repousser, attirer, échanger de place) : un pion Ancré n'est pas affecté. Un pion poussé contre un obstacle (bord, pion, case détruite) s'arrête devant, sauf si la carte dit autre chose (le Bélier à vapeur inflige 1 dégât par case non parcourue).
- Cases détruites (Amon Akar, Amrar'Ga) : plus aucun pion ne peut y entrer, sauf avec Vol. Elles ne bloquent pas la ligne de tir.

### Quêtes

Demande de Julian du 12/12/2026 (« intègre les quêtes ») ; les quêtes s'écrivent dans l'atelier, onglet « Quêtes ».

- Une quête demande de jouer certaines cartes au cours de la partie. Elle reste cachée jusqu'à ce qu'une de ses cartes (marquée « fait apparaître la quête ») soit jouée ; elle apparaît alors aux deux joueurs, avec les cartes à jouer, qui les a jouées, et la carte Récompense.
- Seule une carte jouée depuis la main compte : ni un pion invoqué par un effet, ni une pose du bac à sable.
- Chaque joueur avance pour lui-même (option `quetes: 'joueur'`). Celui qui a joué toutes les cartes de la quête reçoit sa ou ses cartes Récompense dans sa main, une seule fois ; l'adversaire peut encore la terminer de son côté. Avec `quetes: 'commune'`, les cartes des deux joueurs comptent, la récompense va à celui qui joue la dernière, et la quête ne se termine qu'une fois. `quetes: null` : pas de quêtes (valeur gardée par les parties sauvegardées avant).
- Une carte Récompense n'est dans aucun deck. Ce peut être un pion, un sort ou un bâtiment. Elle n'est pas gratuite et n'est jamais jouée d'office : elle va dans la main, puis se joue comme une autre carte, en payant son coût ; elle compte dans la main (limite de 7 à la fin du tour). Règle confirmée par Julian le 12/12/2026 (tests dans `tests/quetes.test.ts`, une récompense de chaque nature).
- Le jeu ne suit qu'une quête faite d'une liste de cartes : une quête qui porte une condition en texte libre est ignorée (`node outils/verifier-effets.mjs` le signale).
- Les deux quêtes du 12/12/2026 : « La compagnie de la Rose Ardente » (jouer Umis Grise, Sieg Korvin, Sirius Brimstone et Errol donne la carte du même nom) et « La Darpha perdue » (jouer Œil de Khim Tay et Œil de Filitus donne Isunis - La Darpha perdue).

Précision de Julian du 13/12/2026 : les quêtes font partie de la construction du deck. Chaque joueur avance pour lui-même, avec les cartes de son deck (c'était une interprétation, confirmée) : les deux adversaires peuvent suivre la même quête, puisqu'ils peuvent avoir les mêmes cartes, même épiques. Une quête reste cachée jusqu'à ce qu'une de ses cartes soit jouée. Dans l'éditeur de decks, l'onglet « Quêtes » les montre toutes, avec leurs cartes et ce qu'on en possède ; « Ajouter les cartes au deck » y met d'un coup celles qui manquent (voir « Decks du joueur »). On met dans un deck autant de quêtes qu'on veut, dans les limites de la construction.

### Victoire

La partie est gagnée par le joueur qui élimine le vrai Empereur adverse. Si les deux vrais Empereurs sont éliminés en même temps (Grande peste, Fléau des rois…), la partie est nulle.

## Bases d'équilibrage

Le triangle de base, validé par simulation (50 % de victoire pour chacun, 47 % / 47 % pour le premier et le second joueur), avec déplacement facultatif et retraite libre (l'outil de duels qui l'a mesuré, `npm run duels`, a été retiré le 13/12/2026 avec le jeu à 4 decks ; `npm run armees` reste) :

| Pion | ATK | PV | Déplacement | Portée | Bat | Battu par |
| --- | --- | --- | --- | --- | --- | --- |
| Chevalier | 2 | 4 | 3 H V | 1 H V | Archer | Guerrier |
| Guerrier | 4 | 3 | 2 H V | 1 H V | Chevalier | Archer |
| Archer | 2 | 1 | 1 H V | 4 H V | Guerrier | Chevalier |

La règle « déplacement facultatif et retraite libre » est indispensable à ce triangle : avec une avance obligatoire, aucune combinaison de stats n'était équilibrée.

Archétypes ajoutés ensuite : Colosse (lent, très résistant), Berserker (Double attaque, fragile), Bombardier (Explosif), Duelliste (Riposte), Cavalier (saut en L), Tireur d'élite (très longue portée, 1 PV), Gardien (Magnétique), Renard (diagonales). Chaque carte de pion indique son archétype.

## Données des cartes

Chaque fichier de `data/cartes/` est un tableau d'objets :

| Champ | Contenu |
| --- | --- |
| `id` | Identifiant stable, par exemple `khim-tay-geolier`. |
| `nom`, `deck`, `rarete`, `categorie` | `categorie` vaut `Pion`, `Sort` ou `Bâtiment`. |
| `cout_dollars` | Entier : le coût en PO. Pour un bâtiment, coût de pose. |
| `cout_faveurs` | Objet par deck, par exemple `{"khim_tay": 1, "filitus": 1}`. La valeur `"X"` signifie un coût choisi par le joueur. |
| `atk`, `pv` | Entier, ou une formule texte (`"X"`, `"2X"`) expliquée dans l'effet. `pv` d'un bâtiment = ses PV. |
| `deplacement`, `portee` | Notation décrite plus haut, ou `0`. |
| `effet` | Texte de règles, une ligne par passif ou actif (`Passif : …`, `Actif : …`), écrit selon « Rédaction des cartes ». |
| `ambiance` | Facultatif. Texte d'ambiance, écrit en italique au bas de la carte ; sans effet sur le jeu. Absent quand la carte n'en a pas. |
| `types`, `archetype`, `decks` | `decks` liste les decks dont il faut des faveurs. |
| `exemplaires` | Par deck (universelles : `exemplaires_par: "deck"`). |
| `statut`, `note` | Historique de conception, utile pour comprendre une carte. |

`data/cartes/jetons.json` décrit les 6 jetons, leurs mots-clés (`mots_cles`), les cartes qui les invoquent et, si on veut, un texte d'ambiance (`ambiance`).

### Rédaction des cartes

Demande de Julian du 12/12/2026 : les 224 textes ont été réécrits avec les mêmes mots et les mêmes tournures partout, au plus court, sans changer aucun effet (les traductions de `data/effets/` n'ont pas bougé, seules leurs empreintes). Toute carte nouvelle ou modifiée suit cette convention ; en cas de doute sur le sens d'un texte, demander à Julian plutôt que de trancher.

- Mots : « PO », « faveur Héra », « jeton Araignée » (jamais « token »), « Empereur » avec une majuscule, « ATK », « PV », « aléatoire » (jamais « au hasard »), « zone de déploiement », « case infectée », « pion bâtiment ».
- Nombres en chiffres (« 1 carte », « 2 jetons Araignée », « de 1 case ») ; « un » pour désigner une cible (« un pion adverse », « un de vos Empereurs »).
- Déclencheurs, toujours en tête de phrase : « à son arrivée », « à sa mort », « au début de votre tour », « à la fin de votre tour », « quand ce pion élimine … », « chaque fois que … », « après avoir attaqué ».
- Le joueur agit à l'impératif : « gagnez », « piochez », « défaussez », « infligez N dégâts à … », « soignez … de N PV », « invoquez », « posez », « infectez », « sacrifiez », « éliminez ». Le pion qui agit sur lui-même ou qu'on décrit est à la 3e personne : « ce pion gagne +1 ATK », « se soigne de 2 PV », « repousse sa cible de 1 case ».
- Bonus : « gagne +1 ATK et +1 PV » (l'ATK avant les PV), « gagne Bouclier ». Coût d'un actif : « payez 2 faveurs Héra pour … ». Production d'un bâtiment : « gagnez 1 / 2 / 3 PO » (une valeur par niveau).
- Lieu d'une invocation toujours écrit (« sur votre zone de déploiement », « sur sa case »), sauf pour les pions bâtiments, qui suivent leur règle de pose.
- Une ligne par capacité, « Passif : » ou « Actif : » puis une minuscule (sauf mot-clé ou nom propre), un point final. Une ligne « Passif : » faite seulement de mots-clés les énumère (« Passif : Vol, Bouclier. »). Un sort n'a pas de préfixe. Une carte sans capacité porte « Aucun effet. ». Le nombre et l'ordre des lignes « Actif : » doivent rester ceux des actifs de la traduction (l'interface les associe dans l'ordre).
- On ne répète pas sur la carte ce que les règles disent déjà (« pion » exclut les Empereurs, une case détruite se traverse avec Vol…).

### Effets structurés

Le texte `effet` sert à l'affichage ; le moteur lit la traduction de `data/effets/<deck>.json`, décrite dans `docs/briques.md`. Ces fichiers sont séparés de l'export pour survivre à sa régénération. Chaque traduction garde l'empreinte du texte qu'elle traduit : quand une carte change dans le tableur, `node outils/verifier-effets.mjs` signale les traductions à revoir.

### Mise à jour des cartes : l'atelier

Décision de Julian du 10/12/2026 : les cartes se modifient dans l'« Atelier des cartes », une page publiée à part (artefact claude.ai, https://claude.ai/artifact/5PCiV8D1kNXG8QNN9Vm1Mw, slug `237e232a-41f3-435c-aab2-b39efb33071e`). Les cartes y sont dessinées comme en jeu, avec tri, filtres et recherche ; tous les champs se modifient. Les 6 jetons y sont aussi (catégorie « Jeton », demande du 11/12/2026) : nom, deck, types, ATK, PV, déplacement, portée, mots-clés et cartes qui les invoquent. Chaque carte et chaque jeton a un champ « Texte d'ambiance » (demande du 12/12/2026, champ `ambiance`), dessiné aussitôt en italique au bas de la carte. Une carte enregistrée porte l'étiquette « ✎ Modifiée » (un document par carte dans la collection `modifs` de la base de l'artefact). Quand Julian le demande, Claude lit ces documents, les reporte avec `outils/atelier/appliquer.ts` (JSON et CSV), revoit les traductions des effets changés, teste et republie l'atelier. Les documents appliqués ne sont pas effacés (une session de Claude ne peut pas supprimer de document d'un artefact public) : ils sont notés dans `outils/atelier/reportees.json`, et la page comme l'outil les ignorent tant que Julian ne remodifie pas la carte. Marche à suivre complète : `outils/atelier/LISEZMOI.md`. `npm run atelier` construit la page dans `dist-atelier/`.

Ajouts du 11/12/2026 au soir (demande de Julian), tous dans l'atelier :

- « Nouvelle carte » crée une carte d'un deck, une carte « Récompense », un Empereur (depuis le 13/12/2026) ou un jeton (document `modifs` marqué `nouvelle: true`, avec son `genre` et tous ses champs ; étiquette « + Nouvelle »). Au report, une carte de deck va dans le fichier de son deck (le jeu la lit aussitôt : traduction, test et comptages à revoir), un jeton dans `jetons.json`, une récompense dans `data/cartes/recompenses.json` (le jeu la lit depuis le 12/12/2026 : traduction dans `data/effets/recompenses.json`, test dans `tests/cartes/recompenses.test.ts`), un Empereur dans `data/cartes/empereurs.json` (traduction dans `data/effets/empereurs.json`, tests dans `tests/empereurs.test.ts`). Un Empereur part du témoin (Épique, 1 ATK, 10 PV, 1 H V D) ; l'onglet « Cartes » a le filtre « Empereur ».
- Catégorie « Récompense » : les cartes qu'on n'obtient que par une quête. Une récompense garde sa nature (Pion, Sort ou Bâtiment) ; étoile d'or au coin de la tuile, aspect provisoire.
- Onglet « Quêtes » : Julian y écrit ses quêtes (nom, cartes à jouer au cours de la partie, autre condition, carte obtenue). Collection `quetes` de la base, un document par quête. Depuis le 12/12/2026, **le jeu joue les quêtes** (voir « Quêtes » dans les règles) : après `appliquer.ts --quetes`, `data/quetes.json` est lu par `src/moteur/quetes.ts`. Idée de Julian : une quête reste cachée jusqu'à ce qu'une de ses cartes soit jouée, apparaît alors aux deux joueurs avec ce qu'il reste à jouer, et donne une carte très puissante une fois terminée (exemple : « Les enfants de la prophétie », jouer Dalpha, Lila et Rosariel invoque Erarerias).
- Distances « de 2 à 4 cases » : notation `2-4 H V`, lue en clair sous le champ, dessinée sur la grille de la carte, appliquée par le moteur.

Onglet « Decks de départ » (demande de Julian du 12/12/2026, `outils/atelier/decks.ts`) : les six decks du mode « un deck par joueur », à ajuster carte par carte (nombre d'exemplaires limité par la rareté, ajout par recherche, Empereur, divinité, nom, archétype, description, plan), avec leur bilan (60 cartes, composition, courbe de coût, faveurs demandées et bâtiments qui les produisent) ; un deck enregistré est un document de la collection `decks` de la base, reporté par `appliquer.ts --decks`. Dessous, les cartes à revoir pour ce mode, par groupe, avec la raison et une piste ; l'onglet « Cartes » a le filtre « À revoir » et une marque sur ces cartes.

Onglet « Mots-clés et effets » (demande de Julian du 12/12/2026, `outils/atelier/lexique.ts`) : les 12 mots-clés et les effets spéciaux du plateau (case infectée, case détruite, piège, pièges Bombe et Baril, déplacement forcé, fatigue), chacun avec sa règle complète, son rappel court, ses valeurs et les cartes qui l'emploient ; Julian les modifie ou en crée (collection `lexique` de la base, reportée par `appliquer.ts --lexique` dans `data/lexique.json`). Le jeu lit ce fichier : la règle va dans le livret (chapitre « Mots-clés », glossaire), le rappel dans les infobulles des mots-clés et des cases du plateau, les valeurs dans le moteur (dégâts des cases infectées, des pièges, de la fatigue). Un changement de sens d'une règle reste à reporter dans le moteur, comme pour une carte ; une entrée créée est notée `a_implementer` et ignorée par le jeu jusqu'à ce qu'elle soit codée.

Onglet « Paquets » (étape 6, 13/12/2026, `outils/atelier/paquets.ts`) : toutes les règles de `data/paquets.json` en une page, que Julian règle (types de paquets : nom, prix, nombre de cartes, divinité, chances de chaque rareté, dernière carte garantie ; versions ; protection ; gains ; monnaie ; cadeau ; note pour Claude), chaque type avec ce qu'il donne (raretés en moyenne, au moins une rare ou une épique, chance d'une carte précise), les gains par jour, et un simulateur (paquets, écus et jours pour réunir 50, 75, 90 % puis toute la collection, à partir d'un deck de départ ; paquet d'essai). Un seul document, `regles`, collection `paquets` de la base, reporté par `appliquer.ts --paquets`. Dessous, la section « Parties en ligne » (étape 7, `outils/atelier/en-ligne.ts`) : les règles de `data/en-ligne.json` (chrono des parties trouvées, file d'attente, discussion), chaque champ avec ses bornes, et son propre bouton « Enregistrer les règles en ligne » ; document `en-ligne` de la même collection, reporté par `appliquer.ts --en-ligne`.

Onglet « Statistiques » (demande de Julian du 12/12/2026, `outils/atelier/statistiques.ts`) : une vue d'ensemble des cartes en graphiques, qui suit les filtres de l'onglet « Cartes » et tient compte des modifications en attente : six chiffres en tête, répartition par deck, nature et rareté, courbe de coût de chaque deck, force des pions (ATK + PV) selon leur coût avec la médiane et les pions les plus forts et les plus faibles pour leur prix (un clic ouvre la fiche), moyennes par deck et par rareté, valeurs d'ATK, de PV, de déplacement et de portée, mots-clés par deck, types, archétypes. Couleurs de la charte seulement ; un deck est toujours nommé à côté de sa couleur (les cinq couleurs des decks sont proches, surtout pour un œil daltonien).

Après toute modification d'une traduction : lancer `node outils/verifier-effets.mjs --rapport` (aucune erreur attendue) et, si le texte traduit a changé, `--empreintes`.

## Architecture technique

Principes décidés pour que la version de test puisse devenir plus tard un jeu public :

1. Moteur de règles pur et indépendant : une fonction prend l'état de la partie et une action, et renvoie le nouvel état et la liste des événements. Pas d'accès à l'écran, au réseau ni à l'heure dans le moteur.
2. Hasard reproductible : générateur aléatoire à graine stockée dans l'état (d12, d4, cartes aléatoires, decks aléatoires), pour pouvoir rejouer une partie à l'identique.
3. Serveur arbitre : le navigateur n'envoie que des intentions ; le serveur valide, applique le moteur et envoie à chaque joueur une vue filtrée. Les mains, le vrai Empereur, les pièges et l'ordre des decks ne quittent jamais le serveur.
4. Cartes en données, effets en briques : un catalogue d'une trentaine de briques réutilisables (infliger, soigner, invoquer, piocher, défausser, gagner des ressources, donner un mot-clé, repousser, attirer, échanger, infecter, poser un piège, modifier un coût, révéler, sacrifier…) et de déclencheurs (à l'arrivée, à la mort, au début du tour, actif, aura permanente, quand il élimine, quand il est soigné, quand il est déplacé…). Les cartes trop particulières reçoivent un gestionnaire dédié, nommé par leur `id`.
5. Journal d'actions complet par partie, pour rejouer un bug et mesurer l'équilibrage.
6. Un test automatisé par carte implémentée.

TypeScript est conseillé, pour partager le moteur entre le serveur et le navigateur.

### Lancer le jeu

Node 22.6 ou plus récent (le serveur exécute directement les fichiers TypeScript, avec `--experimental-strip-types` ; 22.18 ou plus conseillé). En ligne, la version est fixée par `.node-version`.

| Commande | Effet |
| --- | --- |
| `npm install` | Installe les outils (une fois). |
| `npm run build` | Construit la page du navigateur dans `dist/`. |
| `npm start` | Lance le serveur sur le port 3000 (variables d'environnement ci-dessous). |
| `npm test` | Lance les tests. `npm run verifier` ajoute la vérification des types et des traductions. |
| `npm run armees` | Taux de victoire de batailles entre petites armées : compositions de référence, ou les vôtres (`npm run armees -- filitus-chevalier,filitus-archer hera-guerrier*2 200` : ids séparés par des virgules, `*N` pour répéter, puis nombre de batailles et graine facultatifs). |
| `npm run tournoi` | Tournoi entre les six decks de départ, en parties complètes jouées par l'IA : `npm run tournoi -- 10 1 --rapport` joue 10 parties par affiche (les 15 duels et les 6 miroirs), graine 1, et écrit `docs/simulations-decks.md` ; `--deck depart-hera` ne joue que les affiches de ce deck. Les decks sont d'abord vérifiés par le moteur. Compter 2 à 3 secondes par partie sur 4 cœurs. |
| `npm run suivi` | Met à jour `docs/suivi-cartes.md` (cartes implémentées et testées). |

Variables d'environnement du serveur (détail en tête de `src/serveur/serveur.ts`) :

| Variable | Effet |
| --- | --- |
| `PORT` | Port d'écoute (3000 ; Railway le donne). |
| `DATABASE_URL` | Base Postgres (Railway). Sans elle, PGlite (Postgres dans un dossier, rien à installer) dans `donnees/base`, ou `DOSSIER_BASE` ; `DOSSIER_BASE=memoire` ne garde rien. |
| `DOSSIER_PARTIES=aucun` | Ne sauvegarde pas les parties (et base en mémoire sans `DATABASE_URL`). |
| `ADRESSE_PUBLIQUE` | Adresse du site (`https://…`), pour les liens des e-mails ; en https, le cookie de session est `Secure`. Par défaut : le domaine de Railway ou de Render, sinon localhost. |
| `RESEND_API_KEY`, `COURRIEL_EXPEDITEUR` | Envoi des e-mails par Resend, depuis cette adresse. Sans clé, les e-mails (et leurs liens) sont écrits dans le journal du serveur. |
| `CODE_TESTEUR` | Le code des testeurs, qui ouvre toutes les cartes à un compte. Sans elle, aucun code n'est accepté. Secret : seulement dans Railway (« Variables »). |

Hébergement (décision de Julian du 13/12/2026) : Railway, avec une base Postgres, un nom de domaine à Julian et Resend pour les e-mails ; `railway.json` règle le service, `docs/mise-en-ligne.md` est le guide pas à pas. En service depuis le 13/12/2026 : le jeu est à https://jouer.erarer.fr (domaine `erarer.fr` chez OVH ; service Railway « les-quatre-decks », base « Postgres-h5Yw » ; adresse de secours https://les-quatre-decks-production.up.railway.app). Il n'y a plus de « Manual Deploy » à rappeler : un envoi sur la branche suffit. Railway remet le jeu en ligne à chaque envoi sur la branche. À l'arrêt (nouveau déploiement), le serveur finit d'écrire les parties dans la base ; au démarrage, il les recharge et efface celles qui n'ont pas bougé depuis 30 jours. `render.yaml` (offre gratuite de Render) reste utilisable pour un essai, sans base Postgres : comptes et parties y sont perdus à chaque redémarrage.

Comptes des joueurs (étape 3, 13/12/2026 ; réponses de Julian : pseudo, mot de passe et e-mail avec confirmation) : inscription (pseudo de 3 à 20 caractères, unique sans tenir compte des accents ni des majuscules ; adresse e-mail unique ; mot de passe de 8 caractères au moins), e-mail de confirmation dont le lien (48 heures) ouvre le compte et connecte le joueur, connexion par pseudo ou adresse refusée tant que l'adresse n'est pas confirmée (avec « Renvoyer l'e-mail de confirmation »), mot de passe oublié (lien d'1 heure, qui déconnecte les autres appareils), « Mon compte » (changer de mot de passe, se déconnecter, supprimer son compte). Les mots de passe sont hachés (scrypt) ; les jetons de session et des e-mails ne sont gardés que sous forme d'empreinte ; la session est un cookie `HttpOnly` de 30 jours ; les essais de connexion et d'inscription sont limités ; toute requête POST doit être en JSON (un formulaire d'un autre site ne peut rien faire au nom du joueur). Les comptes jamais confirmés sont effacés au bout de 7 jours. Un joueur figure sous son pseudo dans le salon et la partie (barre du joueur, « Tour de … ») ; un joueur supprimé redevient « Adversaire ».

Collection (étape 4, 13/12/2026 ; réponses de Julian) :

- Un compte est obligatoire pour jouer, « Jouer seul » compris : la page s'ouvre sur « Se connecter » (logo, puis le formulaire ; `ecranImpose` de `compte.ts`), et le serveur refuse de créer ou de rejoindre une partie sans session (401). Un lien de partie ouvert sans compte suit le joueur jusqu'à son compte : le code de la partie part avec l'inscription et revient dans le lien de l'e-mail de confirmation (`&partie=CODE`, depuis l'étape 5 ; il n'est plus gardé dans le navigateur), et la partie s'ouvre dès que le joueur est prêt. Les actions d'une partie en cours, elles, se font toujours par le jeton du siège.
- Au premier passage, le joueur choisit un des six decks de départ (« Choisissez votre deck de départ », description et plan de jeu, choix définitif) et en reçoit toutes les cartes (`POST /api/collection/depart`, une seule fois par compte). Le tutoriel prévu par Julian viendra avant cet écran ; les paquets offerts ensuite seront définis avec les paquets (étape 6).
- Code des testeurs (variable `CODE_TESTEUR`, comparé par empreinte ; essais limités) : sur l'écran du deck de départ (« Vous êtes testeur ? ») ou dans « Mon compte » ; il ouvre toutes les cartes, au nombre qu'un deck peut en contenir (`acces_complet`), sans rien effacer. Un testeur sans deck de départ joue par défaut le premier deck de départ.
- Exemplaires : on possède au plus 3 exemplaires normaux d'une commune, 2 d'une rare, 1 d'une épique (la limite d'un deck). L'exemplaire suivant arrive en version foil, le suivant en full art, le suivant en full art foil ; au-delà, la carte ne s'obtient plus (`ajouterExemplaire` de `src/moteur/collection.ts`). Julian l'a dit pour une commune ; la même suite vaut pour une rare et une épique après leur limite (interprétation à confirmer). Les versions sont comptées dans la base (table `collection`, migration 2) mais n'ont pas encore de dessin : Julian enverra la mise à jour « spécial, foil et full art ».
- On ne joue que les cartes qu'on possède : le serveur vérifie le deck envoyé (403, « Il vous manque 2 × … ») ; un deck de départ dont il manque des cartes est grisé (« manque N cartes ») dans le salon et dans « Jouer seul » ; un deck de « Mes decks » auquel il manque des cartes est grisé de même. « Jouer seul » suit les mêmes limites, vérifiées par le serveur.
- La bibliothèque est devenue « Collection » : en tête, le nombre de cartes possédées ; chaque carte porte une pastille « × n » (ou « Non possédée », carte éteinte) ; l'interrupteur « Seulement mes cartes » cache les autres.
- Routes : `GET /api/collection`, `POST /api/collection/depart {deck}`, `POST /api/collection/code {code}`. La base de Railway passe toute seule à la version 2 au démarrage.

Decks du joueur (étape 5, 13/12/2026 ; demande et réponses de Julian : « les decks seront enregistrés sur le compte comme tout le reste », rien dans le navigateur, éditeur « comme Hearthstone » par glisser-déposer, pas de poussière ni de création de carte, carte agrandie qu'on fait tourner « en 3D », six decks au plus, 60 cartes, decks incomplets enregistrés mais grisés, copie de listes dont on n'a pas les cartes, deck libre retiré) :

- « Mes decks » (menu principal) : jusqu'à six decks par compte (`DECKS_MAX` de `src/moteur/decks-joueur.ts`), chacun avec un nom (40 caractères au plus) et un Empereur. « Nouveau deck » propose un deck vide (avec le premier Empereur du joueur), la copie d'un deck de départ, ou « Coller un code de deck ». Les decks sont dans la base (table `decks`, migration 3 ; colonne `empereur`, migration 4) et suivent le joueur d'un appareil à l'autre. Depuis le 13/12/2026 (demande de Julian) : un clic sur un deck affiche sa liste à droite (Empereur, état, cartes, quêtes complètes, « Copier le code », « Supprimer ») ; le survol d'une ligne montre la carte en grand à côté ; « Modifier », ou un second clic sur le deck, ouvre l'éditeur.
- Un deck se garde à tout moment, même incomplet ou avec des cartes qu'on ne possède pas ; il n'est jouable que s'il a exactement 60 cartes et un Empereur, et que le joueur les possède tous (`etatDeck` : « Jouable », ou « Grisé : 42 cartes sur 60 », « Grisé : choisissez son Empereur », « Grisé : il vous manque 3 cartes [et son Empereur] »). Un deck grisé l'est aussi, avec sa raison, dans le salon et dans « Jouer seul » ; le serveur le refuse (400 `deck_incomplet`, 403 `cartes_manquantes`). L'éditeur refuse une 61e carte et une carte au-delà de la limite de sa rareté (3 / 2 / 1) ou du nombre possédé ; les cartes Récompense n'entrent dans aucun deck, et un Empereur ne compte pas dans les 60 cartes.
- Éditeur (`mes-decks.ts`) : trois onglets en tête, « Cartes », « Empereurs » et « Quêtes » ; à droite, sous le nom du deck, sa plaque d'Empereur (un clic ouvre l'onglet « Empereurs »). Onglet « Empereurs » : ceux qu'on possède (et les autres avec « Empereurs non possédés ») ; on en glisse un sur le deck, ou on le clique puis « Choisir comme Empereur du deck ». Onglet « Quêtes » : chaque quête avec ses cartes (dans le deck, possédée ou non possédée), sa récompense, les decks du joueur qui la contiennent, et « Ajouter les cartes au deck » (un exemplaire de chaque carte absente, dans la limite des 60 cartes ; une carte qu'on n'a pas entre grisée, comme dans une liste copiée) ; tri : toutes, « J'ai toutes les cartes », « Cartes manquantes », « Dans ce deck ». Onglet « Cartes » : à gauche, les cartes de la collection, 8 par page, triées par coût puis par nom, avec recherche, filtres (divinité, nature, coût de 0 à 7+) et « Cartes non possédées » (montrées éteintes, sans pouvoir les ajouter) ; à droite, la liste du deck, une ligne par carte (gemme du coût, rareté, nom, nombre, « manque N » en grisé pour une carte qu'on n'a pas), le compte « n / 60 » et l'état, la courbe de coût, « Copier le code », « Supprimer » et « Terminé ». On glisse une carte de la grille dans la liste pour l'ajouter (ou « Ajouter au deck » dans sa loupe, qu'un clic ouvre), on glisse une ligne hors de la liste pour la retirer (ou clic sur la ligne : un exemplaire de moins). Chaque changement est enregistré sur le compte peu après (« Enregistré sur votre compte »), et en quittant la page.
- Loupe en 3D (toutes les cartes lues en grand, en jeu comme hors partie, `main.ts`) : la carte s'incline vers le pointeur avec un reflet ; on la tire à la souris pour la faire tourner sur elle-même et voir son dos ; lâchée, elle revient de face. Coupé quand les animations sont coupées. Dans l'éditeur, la loupe porte « Ajouter au deck » ou « Retirer du deck ».
- Code de deck : « ERASER1 » suivi de la liste compressée (nom, Empereur, cartes ; `codeDeck`, `lireCodeDeck` ; dans un code d'avant le 13/12/2026, la divinité est ignorée). On peut coller la liste d'un autre joueur même sans en avoir les cartes : elles restent grisées jusqu'à ce qu'on les possède, et se retirent ou se remplacent.
- Rien n'est gardé dans le navigateur, sauf les réglages d'affichage (options et taille de la loupe) : les decks, la partie de « Jouer seul » en cours et ses points de sauvegarde (table `sauvegardes`, les 30 derniers), les parties en ligne en cours (le menu les liste, « Vos parties en cours », et « Reprendre » rejoint son siège depuis n'importe quel appareil : le serveur retrouve le siège du compte) sont lus sur le compte au chargement et gardés en mémoire le temps de la visite.
- Le serveur n'accepte plus, à la création d'une partie et dans le salon, que les réglages du salon (chrono et bac à sable, `lireOptionsReglables`) ; les autres options de règles restent celles du jeu.
- Routes : `GET /api/decks`, `POST /api/decks`, `POST /api/decks/:id`, `POST /api/decks/:id/supprimer`, `GET /api/seul`, `POST /api/seul/en-cours`, `POST /api/seul/points`, `GET /api/seul/points/:id`, `POST /api/seul/points/:id/supprimer`, `GET /api/parties` ; `POST /api/parties` et `/rejoindre` reçoivent `deck: {mien: id}` ou `{depart: id}`. La base de Railway passe toute seule à la version 3, puis 4, puis 5 (paquets, 13/12/2026), au démarrage. Le serveur refuse aussi un Empereur que le joueur ne possède pas (403 `cartes_manquantes`).
- Retour (demande de Julian du 13/12/2026) : chaque écran hors partie a un bouton « ‹ Retour » toujours visible en haut à gauche (`retourCoin` de `ecrans.ts` ; « ‹ Mes decks » dans l'éditeur), en plus de celui du bas ; une page plus haute que l'écran défile (son haut et son bas étaient coupés). Dans la partie, les panneaux (règles, options, quêtes, cimetière, bac à sable) se ferment par « ‹ Retour à la partie ».

Paquets et économie (étape 6, 13/12/2026 ; réponses de Julian : paquets mélangés de 5 cartes sans rare garantie, paquets par divinité, paquets à rare garantie et à épique garantie, versions full art et holographiques, Empereurs au taux d'une épique, ni poussière ni création de carte ; « laisse-moi définir d'après tes propositions le système de rareté ») :

- Tous les chiffres sont dans `data/paquets.json` (lu par `src/moteur/paquets.ts`, vérifié au démarrage par `erreursPaquets`) : ce sont mes propositions, que Julian règle dans l'onglet « Paquets » de l'atelier (avec un simulateur) et que Claude reporte (`appliquer.ts --paquets`). Le code n'en contient aucun.
- Monnaie : les écus, gagnés à la fin d'une partie en ligne entre deux comptes différents, hors bac à sable, si elle a duré assez de tours (`tours_minimum`, tours des deux joueurs) : victoire 50, défaite 15, nulle 25, plus 100 pour la première victoire du jour (heure de Paris ; chiffres réglés par Julian le 13/12/2026, d'abord 30, 10, 15 et 50), si la partie a duré 6 tours au moins ; 10 parties récompensées par jour au plus. « Jouer seul » ne rapporte rien. Un gain par compte et par partie (table `gains`, unique sur le compte et la clé de la partie, code et date de création) ; l'écran de fin le montre (« +150 écus : victoire 50, première victoire du jour 100. », ou la raison de « Aucun écu pour cette partie »).
- Quatre types de paquets, 5 cartes chacun, chances 74 % commune, 21 % rare, 5 % épique pour chaque carte : « Paquet d'ERASER » (100 écus, toutes les divinités et les universelles), « Paquet de divinité » (120 écus, une divinité choisie à l'achat, ses cartes et ses Empereurs, sans universelles), « Paquet d'argent » (200 écus, la dernière carte au moins rare : 95 % rare, 5 % épique ; 85 / 15 jusqu'au 13/12/2026), « Paquet d'or » (500 écus, la dernière carte épique). Chaque carte tire sa rareté, puis une carte de cette rareté, toutes à égalité ; un Empereur compte comme une épique. Les cartes Récompense ne sortent jamais.
- Protection contre les doublons (`protection: "toutes"`) : une carte dont le joueur a déjà tous les exemplaires jouables (3 / 2 / 1, en comptant celles du paquet en cours) ne sort plus tant qu'il lui manque d'autres cartes de sa rareté. Simulation (60 joueurs partis de La Peste rouge et du cadeau) : 191 Paquets d'ERASER pour toute la collection (19 100 écus), 437 avec la seule protection des épiques, 918 sans protection.
- Versions : chaque carte tirée sort en foil 1 fois sur 100, en full art 1 fois sur 200, en full art foil 1 fois sur 400 (réglage de Julian du 13/12/2026 ; d'abord 4, 1 et 0,25 sur 100) ; une carte au-delà de la limite arrive dans la version suivante qui manque (règle de la collection). Pas encore de dessin : à l'ouverture, une mention (« Foil », « Full art ») et une moirure sur la carte ; dans la Collection, la pastille les nomme (« × 3 · foil, full art »).
- Cadeau de départ : 5 Paquets de divinité (réglage de Julian du 13/12/2026 ; d'abord 5 Paquets d'ERASER), donnés une fois, dès que le joueur a son deck de départ ou le code des testeurs (`comptes.cadeau_recu`). Un paquet offert n'a pas encore de divinité : le joueur la choisit en l'ouvrant (fenêtre « Choisissez la divinité de ce paquet », quatre boutons ; `POST /api/boutique/ouvrir {id, divinite}`, 400 `divinite_a_choisir` sans elle).
- Boutique (`src/interface/boutique.ts`) : solde d'écus ; « Vos paquets à ouvrir », en piles par type (« × n », offerts ou achetés) ; « Acheter des paquets » (dessin du paquet, description, chances, prix ; divinité à choisir pour un paquet de divinité ; bouton grisé avec « Il vous manque N écus ») ; « Gagner des écus » (règles et parties du jour). Ouvrir un paquet : il explose comme le paquet de la pioche (`paquet.ts`), les cartes sortent, avec un halo d'argent pour une rare et d'or pour une épique, et les mentions « Nouvelle ! », « Foil », « Full art », « × n », « Déjà au complet » ; « Ouvrir le suivant » et « Fermer » (ou Échap).
- Serveur (`src/serveur/boutique.ts`) : achat débité d'un seul coup (pas de solde négatif, 402 `ecus_insuffisants`), paquet ouvert une seule fois (409), tirage fait par le serveur (`randomInt`) au moment de l'ouverture, avec la collection du moment. Base : migration 5 (`comptes.ecus`, `comptes.cadeau_recu`, tables `paquets` et `gains`). Routes : `GET /api/boutique`, `POST /api/boutique/acheter {paquet, divinite?, nombre?}`, `POST /api/boutique/ouvrir {id}`, `GET /api/boutique/gain?partie=CODE`.

Mise en relation (étape 7, 13/12/2026 ; réponses de Julian : file amicale seule et bouton « classée » grisé, « Prochainement » ; chrono de 90 secondes, à revoir après les tests ; classement plus tard ; l'adversaire montré par son pseudo, sa cote et un dos de carte, sans sa divinité, son Empereur visible sur le plateau ; profil au clic sur un pseudo ; discussion en partie ; détail dans `docs/etape-7-mise-en-relation.md`) :

- « Trouver un adversaire » (en tête du menu, `mise-en-relation.ts`) : choix du deck (`selecteurDeck`, clé `file`), type de partie (« Partie amicale » ; « Partie classée » grisée, « Prochainement »), « Chercher un adversaire ». Pendant la recherche, un sablier, le temps écoulé et « Annuler la recherche » ; la page interroge le serveur toutes les 2 secondes, et quitter l'écran fait sortir de la file. « Adversaire trouvé » : les deux joueurs, chacun avec le dos neutre « Game card », son pseudo et « Non classé » (pas de cote pour l'instant), puis un compte à rebours (`delai_depart`) et le plateau, sans salon.
- File (`src/serveur/file-attente.ts`, en mémoire) : le plus ancien d'abord, jamais un compte contre lui-même, et pas deux fois de suite les mêmes adversaires si un autre joueur attend (`formerPaires`). Une entrée dont la page ne donne plus de nouvelles depuis `sans_nouvelles` secondes sort de la file. Le serveur refuse le mode « classee » (400, « Les parties classées arrivent prochainement. »). La partie trouvée (`Partie.trouvee`, `creerTrouvee`) a le chrono imposé, pas de bac à sable ni d'annulation, et refuse les réglages et le changement de deck (403) ; la revanche reste une partie trouvée.
- Chrono imposé (parties trouvées seulement ; `armer` et `expirer` de `parties.ts`, `attente` et `forcer` de `src/moteur/chrono.ts`) : 90 secondes par tour, 30 pour placer ses Empereurs (60 jusqu'au réglage de Julian du 13/12/2026), 45 pour le mulligan, 30 pour un choix demandé pendant le tour adverse (le temps du tour est alors suspendu) ; chiffres dans `data/en-ligne.json`. À zéro, le serveur joue à la place du joueur (`actionsForcees`) : Empereurs placés sur deux cases tirées au hasard (le vrai aussi), main gardée, choix facultatif refusé ou sinon première option, première carte d'une Voyance, première divinité d'une production, défausse des dernières cartes de la main, pioche du tour, fin du tour. Au troisième tour de suite fini par le chrono (`tours_manques_abandon`), le joueur perd par abandon (`abandonner` avec `motif: 'temps'`, que seul le serveur peut donner) ; un tour fini par le joueur remet le compte à zéro. Après un redémarrage du serveur, le chrono repart à plein. Les parties créées par un code gardent le chrono indicatif du salon.
- Abandon : « Abandonner » dans le menu ☰ (joueur en ligne, partie en cours), confirmé par un second clic (« Confirmer l'abandon ? », 5 secondes). L'écran de fin le dit (« Victoire par abandon : X a abandonné. », « … a laissé le chrono finir 3 tours de suite »).
- Divinité cachée (toutes les parties en ligne, `vue.ts`) : jusqu'à la fin de la partie, la vue d'un joueur ne contient ni la divinité, ni le nom du deck adverse, ni le deck d'origine des cartes de sa main (dos neutre), ni celui des cartes qu'il pioche ou regarde ; l'Empereur adverse reste sur le plateau. Le moteur ne s'en sert pas : ce n'est que de l'affichage.
- Discussion (`discuter` de `parties.ts`, `POST /api/parties/:code/chat {jeton, texte}`) : joueurs seulement ; texte nettoyé (caractères de contrôle et de sens d'écriture retirés), 200 caractères, 10 messages par minute (429 au-delà), les 100 derniers gardés avec la partie et envoyés par le flux. Dans la colonne de gauche, les onglets « Dernières actions » et « Discussion », avec le compte des messages non lus ; « Masquer les messages de l'adversaire » ; les spectateurs lisent sans écrire.
- Profils (`src/serveur/profils.ts`, `GET /api/profil?pseudo=`, session obligatoire) : un clic sur un pseudo (adversaire trouvé, portrait en partie, salon, « Vos parties en cours ») ouvre une fiche : pseudo, inscrit depuis, parties, victoires, défaites, nulles, parties trouvées, dernière partie, « Non classé ». Jamais l'adresse. Les résultats sont écrits à la fin de chaque partie en ligne entre deux comptes, hors bac à sable (table `resultats`, migration 6, unique sur le compte et la partie).
- Routes : `GET /api/file`, `POST /api/file/entrer {deck, mode}`, `POST /api/file/quitter`, `GET /api/profil?pseudo=`, `POST /api/parties/:code/chat`. La base de Railway passe toute seule à la version 6 au démarrage, puis à la version 7 (retrait de l'Empereur témoin, 13/12/2026).

Mode Beta test (demande de Julian du 13/12/2026 : « lorsqu'on va tester des ajustements sur les règles, etc on le fera là-bas ») :

- Un mode de jeu à part, où s'essaient les changements de règles avant d'être adoptés. Ses règles sont dans `data/beta-test.json` : `regles` remplace des options de règles (`OptionsRegles`) dans les parties de ce mode, `changements` les explique aux joueurs (titre et texte). `src/moteur/beta.ts` le lit et le vérifie au démarrage (`erreursBeta` : option connue, valeur du bon genre ; ni `decksConstruits`, ni `bacASable`, ni `chronoSecondes`, ni `premierJoueur`, ni `modeJeu`).
- Une partie de ce mode porte l'option `modeJeu: 'beta'` ; `regles()` y applique, dans l'ordre, les règles du jeu, celles du mode, puis les options données. La partie garde le résultat dans ses options : changer le fichier ne touche pas une partie commencée, et la rejouer donne les mêmes règles. Une revanche reprend les règles du mode du moment.
- Premier changement à l'essai (13/12/2026, demande de Julian : « ne mets plus de limitation d'actif de bâtiment ou de pion ») : `actifsPionsParTour` et `actifsBatimentsParTour` à `null`. Chaque pion et chaque bâtiment utilise son actif une fois par tour (deux pour Umburz et Errol) ; un pion qui a attaqué ne peut toujours pas utiliser son actif, et inversement.
- Interface : l'entrée « Beta test » du menu ouvre un écran qui liste les règles à l'essai et mène à « Trouver un adversaire » (type « Beta test » choisi), « Créer une partie » (salon en Beta test) et « Jouer seul » (interrupteur « Beta test » allumé). « Trouver un adversaire » a le type de partie « Beta test » entre « Partie amicale » et « Partie classée » ; le salon a l'interrupteur « Beta test » (créateur, avant la partie) ; « Jouer seul » a le sien. En partie, une étiquette « Beta test » à côté du tour rappelle le mode (survol : les règles à l'essai), et le livret des règles a un dernier chapitre « Beta test ».
- Serveur : `lireOptionsReglables` accepte `modeJeu` (`'beta'` ou `null`) à la création et au salon ; quand le mode change, les règles qu'il remplace reviennent à celles du jeu (`avecMode` de `parties.ts`). La file d'attente a le mode `beta` (`POST /api/file/entrer {deck, mode: 'beta'}`) : ses joueurs ne rencontrent que des joueurs de ce mode, dans une partie trouvée en Beta test (chrono imposé, comme les autres).
- Interprétations, à confirmer par Julian : une partie Beta test rapporte des écus et compte dans le profil comme une partie amicale ; l'écran Beta test et « Trouver un adversaire » ne disent rien d'autre que les titres et textes du fichier. Les règles du mode ne se règlent pas encore dans l'atelier : Julian les demande à Claude, qui les écrit dans `data/beta-test.json`.

Un joueur crée la partie et envoie le code ou le lien à l'autre ; chacun joue depuis son ordinateur. Une troisième personne qui ouvre le lien devient spectatrice et ne voit aucune main. Le compte retrouve le siège du joueur : recharger la page, revenir plus tard ou changer d'appareil reprend la partie (« Vos parties en cours » au menu).

Menu principal (maquette 14) : « Trouver un adversaire » (étape 7), « Créer une partie », « Rejoindre une partie », « Jouer seul (test) » (à la place de « Quitter », qui n'a pas de sens dans un navigateur), « Beta test » (voir « Mode Beta test »), « Collection » (l'ancienne bibliothèque des cartes), « Mes decks », « Boutique » (avec le nombre de paquets à ouvrir et les écus), « Règles du jeu », « Options », et la reprise d'une partie en cours ; en haut à droite, discrètement, le pseudo du joueur connecté, qui ouvre « Mon compte » (le menu ne s'affiche qu'une fois connecté). Créer une partie ouvre le salon (maquette 15) : le code et le lien à envoyer, les deux sièges avec le deck de chacun, le choix de son deck (« Mes decks » puis les six decks de départ, `selecteurDeck` de `choix-deck.ts` ; depuis le 13/12/2026, à la demande de Julian, chaque deck y est dessiné en pile de cartes au dos de sa divinité, le jeton couronné de son Empereur posé dessus, et la liste du deck regardé est à côté, avec son Empereur, son état et ses cartes (survol : la carte en grand) ; un clic sur un deck grisé montre sa liste sans le choisir ; « Modifier » ouvre l'éditeur de « Mes decks » sur ce deck, « Copier et modifier » en fait d'abord une copie pour un deck de départ, et « Terminé » ramène au salon, à « Jouer seul » ou à « Trouver un adversaire » avec ce deck choisi s'il est jouable ; depuis le salon, l'éditeur quitte la partie, que « Terminé » rouvre) et les réglages (chrono, bac à sable, Beta test), modifiables par le créateur tant que la partie n'a pas commencé. Le joueur qui rejoint arrive aussi au salon, y choisit son deck, puis « Aller au plateau » (il peut avoir à placer ses Empereurs le premier) ; un joueur qui revient sur une partie pas encore commencée retrouve le salon. La revanche garde à chacun son deck. « Jouer seul (test) » ouvre d'abord le choix des deux decks. Un lien vers une partie que le serveur a oubliée (redémarrage) ramène au menu avec un message. La Collection montre les 224 cartes avec filtres et recherche, et ce que le joueur en possède ; les règles sont un livret tiré de ce fichier (`src/interface/livret.ts`) ; les options (son, confirmation de fin de tour, aides au survol, vitesse des animations, plein écran) sont gardées dans le navigateur. Fin de partie (maquette 17) : victoire, défaite ou partie nulle, l'Empereur vaincu barré, le bilan (tours, pions éliminés, cartes jouées), « Revanche » et « Menu principal ».

Interface de jeu, refaite le 11/12/2026 selon la direction artistique « encre et parchemin » (voir « Direction artistique » ; elle remplace l'interface du 10/12/2026) :

- Cartes dessinées à partir des données sur le gabarit de la charte (`carte.ts`) : cadre à la couleur du deck (deux ou trois couleurs pour un hybride), coûts en colonne en haut à gauche (sceau par divinité, pièce pour les PO), bandeau du nom, illustration en aplat provisoire, grilles « Déplacement » et « Portée », texte avec une icône par passif, actif ou effet, attaque en bas à gauche (médaillon de fer), PV en bas à droite (médaillon rouge), gemme de rareté, texte d'ambiance en italique tout en bas (demande du 12/12/2026 : entre les deux médaillons d'un pion, à gauche des PV d'un bâtiment, sous un petit filet pour un sort ; il part de 13 et se réduit s'il est trop long) ; un bâtiment montre ses trois niveaux. Liseré de rareté (demande du 12/12/2026, `lisereRarete()` de `dessin.ts`) : rien pour une carte commune, un filet d'argent dans le cadre pour une rare, un double filet d'or et quatre étoiles d'or aux coins pour une épique. Lisibilité (demande de Julian du 11/12/2026, qui prime sur les tailles de la maquette) : le texte de règles est en EB Garamond 500, encre presque noire, et part de 19 (21 pour un sort) sur une carte de 320 de large ; il ne se réduit que s'il ne tient pas, sans descendre sous les tailles minimales de la charte (nom 12, texte 11,5). Dos de carte par deck.
- Couleurs des decks : Khim Tay violet, Héra rouge, Filitus vert, Renanda bleu sarcelle ; universelles étain ; Empereurs or. Pions : jetons ronds vus du dessus, bordure à la couleur du deck, intérieur ivoire pour le joueur 1 et ébène pour le joueur 2 (et non plus « clair pour soi »), icônes des mots-clés au centre (au-delà de 4 : 3 icônes et « +n »), attaque à 9 h, PV à 3 h ; un pion large est une plaque étirée. Empereurs, pour leur propriétaire seulement (demande du 11/12/2026) : le vrai a une couronne d'or pleine, une étoile à 12 h, une lueur dorée et un ruban « Vrai » ; le leurre a une couronne en pointillé, un masque à 12 h et un ruban « Leurre » ; l'adversaire voit deux Empereurs identiques, sans marque (et leurs identifiants ne disent rien : ils sont créés dans l'ordre de leurs cases). Leopold De Ponce et son double portent les mêmes rubans, pour leur propriétaire seulement. Bâtiments : même jeton en carré arrondi, niveau en 3 losanges, PV à droite.
- Plateau M4 en 2D (`plateauSvg()` de `dessin.ts`) : dalles de pierre sombre gravées d'or, sans damier, zones de déploiement marquées d'un filet pointillé, niches des bâtiments en haut et en bas, repères A à H et 1 à 8 très discrets.
- Disposition (maquette 13) : l'adversaire en haut (matière, nombre de cartes, main face cachée au dos des decks d'origine (en ligne, dos neutre « Game card » jusqu'à la fin de la partie)), le tour, « Annuler » et le menu en haut à droite ; à gauche la grande carte du pion ou du bâtiment survolé ou sélectionné, puis les dernières actions (« Tout voir » déplie le journal) ; survoler une ligne de l'historique affiche les cartes en jeu (la source, puis la cible ; un pion disparu tel qu'on l'a vu en dernier) et trace l'action sur le plateau : flèche verte pour un déplacement, rouge pour une attaque ou des dégâts, or pour un effet, cercle sur les cases et les pions touchés, croix sur un pion éliminé (lieux figés au moment de l'action ; après un rechargement en ligne, seules les lignes dont le lieu est sûr ont leur flèche) ; à droite du plateau, les ressources de chaque joueur à la hauteur de sa rangée de bâtiments (l'adversaire en haut, soi en bas ; demande du 12/12/2026, `rendreBlocRessources`), et entre les deux le deck de chaque joueur (dos de sa divinité, nombre de cartes) et les deux cimetières ; entre le plateau et les pioches, un rail étroit (`rendreRail`) : les quêtes apparues en haut, le zoom du plateau en bas ; en bas le joueur, sa main en éventail et le bouton du tour. Sur un écran étroit (colonne de droite masquée), les ressources reviennent à côté du nom de chaque joueur.
- Zoom du plateau (demande du 12/12/2026, refait le même jour car Julian le trouvait laid) : la molette au-dessus du plateau l'agrandit autour du pointeur, jusqu'à × 2,6 ; on déplace la vue en tirant une case vide (ou avec le bouton du milieu). Les commandes sont dans le rail à droite du plateau (`rendreRailZoom`) : « + », « − », le grossissement, « vue d'ensemble », et, plateau agrandi, un mini-plan (les pions en points, la partie visible encadrée d'or) qu'on clique ou qu'on tire pour déplacer la vue. Le plateau glisse en douceur d'une échelle à l'autre, reste dans son cadre (il ne recouvre ni la main ni les colonnes), et ses bords sont adoucis par un filet d'or et une ombre intérieure au lieu d'être coupés net. Sur un écran étroit (pas de rail), une pastille posée sur le plateau donne le grossissement et « Vue d'ensemble ».
- Pas d'indicateur d'étapes du tour. Bouton du tour : « Piocher » tant que la pioche est à faire, puis « Fin du tour » (il s'illumine quand il ne reste rien à faire ; une confirmation en deux clics peut être demandée dans les options) ; au-dessus, les trois losanges des déplacements restants et les pastilles de l'actif de pion et de l'actif de bâtiment.
- Actifs et améliorations (demande du 12/12/2026) : le halo doré d'un pion ou d'un bâtiment veut dire « son actif peut servir maintenant » et rien d'autre : pas déjà utilisé ce tour, limite du tour non atteinte, coût payable, au moins une cible (`raisonActif` de `main.ts` : le refus du moteur, `raisonNePeutPasActiver`, qui vérifie aussi le coût, puis un essai de l'actif sur une copie de l'état visible). Un bâtiment qu'on peut améliorer ne brille plus : il porte une petite flèche d'or au coin. Sous la grande carte de gauche, de gros boutons écrits en clair : « Activer » avec le coût (ou « Actif utilisé », « Actif indisponible » et la raison), et « Améliorer au niveau II » avec le coût (ou « Il faut 2 PO. »). L'icône de l'actif sur la carte et la bande des niveaux restent cliquables. Le petit menu posé sur le pion a été retiré.
- Mulligan : après le placement des Empereurs, les 7 cartes de la main de départ s'affichent en grand ; un clic marque celles à remplacer (assombries, marque ⟲), puis « Remplacer n cartes » ou « Garder ma main ».
- Pioche : quand elle est à faire, le deck du joueur s'affiche en grand au centre (dos de sa divinité, nom et nombre de cartes) ; un clic pioche la carte du dessus. Avec Voyance, un clic ouvre le paquet (demandes du 12/12/2026) : le dos du deck tremble, chauffe et explose (éclair, onde, morceaux projetés, étincelles), et les cartes regardées en sortent une à une, à garder. Une carte rare sort dans un halo d'argent avec un reflet qui la traverse, une épique dans un halo d'or avec des rayons ; un petit son accompagne le tout (explosion, une note pour une rare, trois pour une épique ; coupé par l'option « son »). L'explosion ne joue qu'une fois par pioche : le paquet ne se rouvre pas quand on revient de « Voir le plateau ».
- Choix à faire avant tout le reste, chez le joueur concerné : choix de cartes, de nombres ou d'options et production au centre de l'écran ; choix sur le plateau (cible, case), placement des Empereurs, défausse et Marionnettes dans un bandeau compact en haut de l'écran, pas plus large que le plateau. « Voir le plateau » masque un choix, un bouton y ramène. Depuis le 12/12/2026, la consigne est aussi écrite en clair dans la colonne de gauche, à la place de la carte lue : pour le placement des Empereurs, les deux étapes (« 1 · Vrai Empereur », « 2 · Faux-Empereur ») avec le jeton de chacun, l'étape en cours mise en avant ; pour un choix sur le plateau, la carte qui le demande, la question et « Cliquez sur le plateau un des éléments entourés d'or ».
- Poses en plusieurs temps (demande du 12/12/2026) : ce qui est déjà placé mais n'arrivera qu'avec le reste se voit aussitôt sur le plateau, en jeton provisoire cerclé de pointillés (`provisoires`, `rendreProvisoire`) : le vrai Empereur pendant qu'on place le leurre (ruban « Vrai »), et les pions, jetons ou pièges d'un effet qui en pose plusieurs (numérotés dans l'ordre). Le moteur choisit toutes les cases avant de poser : chaque question rappelle les cases déjà choisies dans `decision.poses`.
- Plateau : sélectionner ou survoler un de ses pions montre ses déplacements (cases vertes) et ses cibles (rouge) ; survoler un autre pion montre sa zone de menace. On glisse un pion sur une case ou une cible (ou on clique le pion puis la case), et une carte de la main sur le plateau. Glisser-déposer (refait le 11/12/2026, `main.ts`, section « glisser-déposer ») : le jeton pris reste estompé à sa place, son double suit le pointeur en douceur, soulevé et penché dans le mouvement, s'aimante sur la case permise visée et s'y pose ; une flèche relie l'origine à la cible ; pour une attaque, le double reste près de sa place, penché vers la cible ; lâché ailleurs (ou Échap), il revient à sa place. Une carte de pion ou de bâtiment se glisse sous la forme de son jeton, à la taille d'une case ; un sort, en petite carte à côté du pointeur. Pendant le glissement, une prévision posée à côté de la cible donne le résultat (dégâts, Riposte, Bouclier, élimination), calculée en jouant l'action sur une copie de l'état visible. Pendant la pose d'un pion large, l'empreinte de toutes ses cases s'affiche au survol. Avancer et attaquer d'un seul geste (demande du 12/12/2026) : pendant le glissement, les pions et bâtiments adverses qu'on peut atteindre en se déplaçant d'abord sont cerclés de rouge en pointillé ; lâcher le pion sur l'un d'eux le déplace sur la case d'où il peut l'attaquer (celle qui est la plus proche du pointeur), puis l'attaque ; le double se pose sur cette case, une flèche verte puis une rouge tracent le coup, et la prévision annonce « Aller en C4 et attaquer … ». Un clic sur le pion puis sur la cible fait de même. Survoler un pion montre aussi les bâtiments à sa portée.
- Main en éventail : une carte survolée se lève et grandit (×1,85 ; ×1,62 sur un écran de moins de 800 px de haut) ; les cartes jouables sont entourées d'or, et seulement elles : coût payable, case ou emplacement libre, au moins une cible pour un sort (`raisonCarte` de `main.ts` ; sinon la loupe dit pourquoi la carte ne peut pas être jouée) ; les cartes se chevauchent pour tenir entre le portrait et le bouton du tour. Pose en cours (carte choisie par la loupe, ou glissée) : la main s'abaisse, s'assombrit et ne s'agrandit plus, pour que rien ne couvre le plateau ; la carte choisie se lit en grand à gauche, avec « Annuler ».
- Le rendu réécrit toute la page à chaque changement : chaque animation d'entrée (écran, main, carte de gauche, surcouches) a une clé dans `ENTREES` (`main.ts`) et n'est jouée que si l'élément est nouveau. Sans cela, l'écran clignotait à chaque clic (corrigé le 11/12/2026) ; toute nouvelle animation d'entrée doit y être ajoutée.
- Lire les cartes : un clic sur une carte de la main l'affiche en très grand (« loupe »), avec « Jouer ce sort » ou « Poser ce pion : choisir une case » si elle est jouable. Clic droit sur une carte, un pion ou un bâtiment, clic sur la grande carte de gauche ou sur une carte d'un cimetière, bouton de loupe sur les cartes à choisir : même loupe. Échap ou clic à côté la ferme. Touches + et −, molette dans la loupe : taille des cartes lues, de 80 à 200 %, gardée dans le navigateur (`src/interface/zoom.ts`).
- Infobulles : survoler un mot-clé, l'attaque, les PV ou une ressource affiche sa règle (réglage « aides au survol »). Les rappels des mots-clés et des cases (infectée, détruite, piège) viennent de `data/lexique.json`, pas des données des cartes.
- Quêtes (affichage refait le 12/12/2026) : une quête apparue a sa pastille dans le rail à droite du plateau (parchemin à l'étoile, anneau d'avancement, « 1/4 » du joueur du bas, « ✓ » une fois accomplie) ; elle apparaît avec une petite animation, grandit au survol et déplie la quête : son nom, l'avancement de chaque joueur, les cartes à jouer avec la divinité de chacune (« Khim Tay », ou « universelle »), celles déjà jouées, et la récompense ; un clic ouvre le panneau « Quêtes » : les cartes à jouer avec une marque par joueur, et la carte Récompense, lisibles à la loupe. Un bandeau annonce la quête qui apparaît et la quête accomplie ; le journal le dit aussi. Sur un écran étroit (colonnes masquées), le panneau s'ouvre par le menu. La Collection ne montre pas les cartes Récompense ; le bac à sable les propose (groupe « Récompenses »).
- Menu de la partie (☰) : journal, bac à sable, quêtes (s'il y en a d'apparues), règles du jeu, options, et selon le mode les sauvegardes (point de sauvegarde, export, import) ou le lien de la partie, puis « Menu principal ».
- Chrono : dans une partie trouvée par la file, il est imposé (90 secondes par défaut), écrit en or et finit le tour à zéro (« Temps écoulé ») ; voir « Mise en relation ». Sinon, s'il est réglé à la création, le temps restant du tour s'affiche près du bouton du tour. Il est indicatif : il ne termine pas le tour à la place du joueur.
- Mort d'un pion ou d'un bâtiment : il tremble, rougit et se brise en éclats, un crâne s'élève, avec un bruit synthétisé dans le navigateur (aucun fichier son), que l'option « son » coupe.
- Animations (`src/interface/animations.ts`, jouées après chaque rendu à partir des événements du moteur ; coupées si le système demande moins d'animations, réglables dans les options : coupées, lentes, normales, rapides) : pions qui glissent d'une case à l'autre, apparition des pions et bâtiments posés, carte piochée qui vole de son deck à la main, carte jouée qui vole vers sa case (celle de l'adversaire se montre d'abord au milieu du plateau), élan ou projectile des attaques, « −n » et secousse sur les dégâts, Bouclier, pouvoirs ciblés (anneau doré sur la source, projectile vers la cible, puis soin, bonus, malus ou mot-clé affiché), cases infectées, pièges, ressources gagnées ou dépensées, bandeau « Tour N » au début de chaque tour. Pendant le tour adverse (en ligne), tout est ralenti (×1,8) et un sort adverse vient au centre de l'écran, reste lisible environ 3 secondes puis se dissout avant son effet. Un pion éliminé meurt après le coup qui l'achève.

Outils de test (étape 5) :

- Bac à sable (option de règle `bacASable`, `src/moteur/bac-a-sable.ts`) : poser n'importe quelle carte ou jeton sur une case libre ou un emplacement, pour l'un ou l'autre joueur (effet « à son arrivée » déclenché sur demande), mettre une carte en main, ajouter ou retirer des PO et des faveurs, fixer les PV, retirer un pion (pas un Empereur) ou un bâtiment, changer le niveau d'un bâtiment. Ces ordres sont des actions du moteur : enregistrés dans l'historique, rejoués et annulables. Chaque joueur peut les donner, même hors de son tour, mais pas pendant un choix en attente. Toujours actif en « Jouer seul » ; en ligne, case à cocher à la création de la partie, qui permet aussi aux deux joueurs d'annuler la dernière action (`POST /api/parties/:code/annuler`, la partie est rejouée depuis sa graine).
- Survol d'un pion : cases vertes là où il peut aller, cases rouges à sa portée (ligne de tir arrêtée au premier pion, sauf Rayon X).
- Sauvegardes du mode « Jouer seul » : points de sauvegarde nommés (gardés sur le compte, listés au menu), export et import d'un fichier JSON `{graine, options, actions}`.

Mode « Jouer seul (test) », sur cet écran : pour essayer seul, une personne choisit les deux decks puis joue les deux camps dans la même fenêtre. Le moteur tourne alors dans le navigateur, sans serveur ; la vue suit le joueur actif (le vrai Empereur adverse reste caché). La partie est gardée sur le compte (graine et liste des actions, `/api/seul`) et un bouton annule la dernière action en rejouant la partie depuis le début.

### Interprétations prises dans le moteur

Choix faits pour coder des points que les règles ne précisent pas ; à confirmer en test (ils sont isolés dans `src/moteur/geometrie.ts` et `combat.ts`) :

- Un déplacement se fait en ligne droite dans une direction autorisée, et s'arrête devant le premier pion.
- Le saut en L doit arriver sur une case libre.
- Vol traverse aussi les cases détruites et peut s'y arrêter.
- Attaquer un bâtiment (`colonnesBatimentsAPortee`) : la rangée de bâtiments est traitée comme une rangée du plateau, une case par colonne. Le tir suit le motif de portée du pion (vertical, diagonale qui aboutit dans la rangée de bâtiments, saut en L), respecte la distance minimale, et s'arrête au premier pion rencontré (sauf Rayon X et Muraille alliée). Un tir horizontal n'atteint jamais un bâtiment.
- Explosif touche les 4 cases en croix autour de chaque case de la cible ; seule la cible principale riposte.
- Si un bâtiment produit des faveurs « au choix », le joueur choisit le deck au début de son tour.

- Distance minimale (`2-4 H V`) : un pion ne peut pas s'arrêter sur une case plus proche que le minimum, ni viser un pion plus proche ; un pion plus proche arrête quand même son déplacement et sa ligne de tir (sauf Vol et Rayon X). « À sa portée » ne couvre que les cases entre le minimum et le maximum. Le déplacement d'une case après une attaque (Danseuse mécanique) ignore le minimum.

Ajoutées avec les effets des cartes (étape 4), isolées dans `src/moteur/effets.ts` et `selection.ts` ; les deux premières sont des options de règles :

- Cases infectées, pièges et effets « quand un pion entre sur cette case » s'appliquent à chaque case traversée pendant un déplacement (option `entreeParCaseTraversee`). Le saut en L n'entre que sur sa case d'arrivée.
- « À N cases » se mesure en nombre de pas horizontaux et verticaux, sans diagonale (distance de Manhattan, option `distanceEffets`).
- « À sa portée » (effets et auras) désigne les cases couvertes par le motif de portée du pion, sans tenir compte des pions interposés.
- Pièges : la bombe inflige 3 dégâts ; le baril inflige 2 dégâts et infecte sa case (valeurs dans `data/lexique.json`, entrées `piege-bombe` et `piege-baril`, avec les dégâts de la case infectée et de la fatigue).
- Un sort ou un actif sans aucune cible possible est refusé avant d'être payé ; si la cible disparaît en cours de résolution, l'effet s'arrête sans rien rembourser.
- Quand un effet demande un choix (cible, case, deck, carte), la partie attend la réponse du joueur concerné, même hors de son tour. S'il n'y a qu'une option, elle est choisie d'office.
- La copie d'un pion (Clonage) reprend son état actuel, effets temporaires compris ; ce n'est pas une carte : éliminée, elle disparaît comme un jeton.
- Effets spéciaux, selon les interprétations notées dans leurs traductions : Amrar'Ga (ex-Vigie de l'Empire) attaque une case vide de sa ligne de tir pour la détruire ; Éveil des pierres : les bâtiments entrent dans leur colonne (rangée 2, ou rangée 1 si la 2 est occupée), ATK = PV, gardent leur niveau, leur production et leur actif, et se déplacent comme un Guerrier (2 H V, portée 1 H V) ; Usurpation, Échange des âmes, Rouage sacré ; Colette du bois (transfert de ses bonus). Les anciens effets des Marionnettes de chair (jouer les déplacements adverses), de la Tour de siège (pion abrité) et du Rail n'ont plus de carte depuis le 12/12/2026 : leur code est resté en sommeil dans le moteur et l'interface (`marionnettes`, `passager`, `rails`), à retirer quand Julian confirmera qu'il n'y revient pas.
- Pions à statistiques X : posés provisoirement à 0 ATK / 1 PV, puis fixés aussitôt par leur capacité ; s'ils tombent à 0 PV, ils sont éliminés.

### Réponses de Julian du 10/12/2026

Reportées dans les traductions (champ `reponse`, section « Réponses de Julian » de `docs/relecture-effets.md`) et testées dans `tests/cartes/reponses-julian.test.ts` :

- « Piocher une carte » prend la carte du dessus d'un deck au choix ; regarder 3 cartes n'a lieu qu'à la pioche du début de tour.
- « Perd X PV » (cases infectées) inflige des dégâts ordinaires : Bouclier et Blindé s'appliquent.
- « Pion » exclut les Empereurs : un effet ne les vise que s'il dit « pion ou Empereur ». Les PV gagnés n'ont pas de plafond. Sans case de déploiement libre, une carte qui invoque ne peut pas être jouée.
- « Pendant 2 tours » (L'ère d'Héra, L'ère de Filitus) : 2 tours globaux, soit 4 tours de joueur.
- Privation (ex-Silence) retire tous les mots-clés, y compris ceux donnés par d'autres cartes. Ruth (ex-Première épée) : à égalité de PV, l'ATK est tirée au hasard. Pacte de sang : on choisit un de ses Empereurs (bluff possible) et un Empereur adverse.
- Statistiques fixées à l'arrivée seulement : Cauchemar (ex-Amalgame des damnés), Le fléau. Trébuchet : doublement aussi contre les pions bâtiments.
- Plusieurs de ces réponses portaient sur des cartes que Julian a refaites le 12/12/2026 (Percepteur de la dîme, Compagnon d'airain, Titan d'airain, Pacte des trois, Rail…) : elles sont sans objet et leurs tests ont été retirés.
- Bâtiments à Prière : il n'y en a plus depuis le 12/12/2026 au soir. Remparts de la cité, Autel du sacrifice, Cité des exilés et Baie des confédérés produisent 1 / 2 / 3 PO ; le Marché ne produit plus rien et vend des cartes (voir « Modifications de Julian du 12/12/2026 au soir »).
- Question restée sans réponse (interprétation proposée appliquée) : Mer des sirènes (ex-Phare des naufrageurs).

### Modifications et réponses de Julian du 12/12/2026

Julian a refait 170 cartes dans l'atelier (noms, coûts, statistiques, textes, types) et créé le jeton Muraille. Tout est reporté dans `data/`, retraduit et testé (224 cartes implémentées, un test par carte). Ses réponses, reportées dans les traductions (champ `reponse`) :

1. Piston de mort : 30 dégâts à tout pion adverse adjacent (4 cases en croix), en continu, dès qu'il s'y trouve (aura `degats_continus`, vérifiée après chaque action ; les Empereurs ne sont pas des pions).
2. Ödos : un seul actif, vos pions avancent d'une case et les pions adverses reculent d'une case.
3. Leopold De Ponce : à son arrivée, un faux Leopold apparaît sur une case libre de la zone de déploiement et le joueur désigne en secret lequel est le vrai ; l'adversaire voit deux pions identiques (`vue.ts`). Le faux attaque et utilise l'actif (échange de place) comme le vrai, disparaît aux premiers dégâts subis et meurt si le vrai meurt.
4. Être du néant : 4 ATK, 3 PV, Vol et Bouclier.
5. Muraille noire : actif (3 faveurs Khim Tay) qui pose un jeton Muraille comme un pion bâtiment.
6. Les trois cœurs d'Animenor : « première partie du plateau » = votre moitié (4 rangées).
7. Tous les jetons Arbre apparaissent comme des pions bâtiments (sauf celui du Chevalier de Filitus, sur sa case, à sa mort).
8. Mélène : les 3 dégâts autour des Arbres (8 cases autour de chacun) ne touchent que les pions et Empereurs adverses.
9. Portée L (Etel, Kalvan, Danseuse mécanique, Meerymah) : le pion attaque à un saut de cavalier, par-dessus les pions. Depuis la règle des bâtiments à portée (12/12/2026 au soir), ce saut atteint aussi la rangée de bâtiments.
10. Marionnettes de chair : tous vos pions, même immobiles, avancent de 3 cases et s'arrêtent au premier obstacle.
11. Sac de chair : actif, sur n'importe quel pion allié.
12. Colette du bois : seuls les bonus comptent (ni les soins ni les auras).
13. Neona Raxh : la cible du dégât est au choix du joueur.
14. Sanctuaire inviolable : des jetons neufs, autant qu'il y a de place.
15. Cité des corbeaux : on déclenche l'actif d'un bâtiment adverse en payant son coût, comme s'il était à soi.
16. Coûts retenus : Vérité 10, Don de mort 4, Rosariel l'enfant maudit 4. Type « Naä Dry » (et non « Naä'Dry ») ; « Darpha », « La Bourde » et « Eraserias » sont voulus.

Règles nouvelles que ces cartes ont amenées (détail dans `docs/briques.md`, section « Mécaniques communes » et ajouts par deck) : faveurs et decks tirés au hasard ; déclencheurs « à la fin de votre tour » et « quand ce pion subit des dégâts » ; bonus de portée ; actif utilisable deux fois par tour (Umburz, Errol) ; trois actifs de bâtiment par tour avec La Bourde ; six déplacements par tour avec l'actif de Silence ; « peut agir de nouveau » (Bête d'Hépo, Meerymah) ; deux actifs sur un pion (Mélène, Kal'Go, Vasile Davorin : un seul des deux par tour) ; prise de contrôle d'un pion (Possession) ; victoire par effet (Désespoir) ; sort qui revient en main (Poison) ; surcoût en PO des cartes adverses (Inflation, Erik De Fontaine).

Interprétations appliquées sans réponse de Julian (44 traductions `a_relire`, listées avec leur question dans `docs/relecture-effets.md`), dont : « à la fin du tour » = la fin de son propre tour (Mur, Sirius Brimstone) ; Désespoir fait gagner au début du prochain tour de son propriétaire s'il est encore en jeu ; Le pirate aux fleurs passe derrière sa cible si la case est libre ; Âpreté tire un mot-clé qu'elle n'a pas ; Temple des Dix donne autant de faveurs d'un seul autre deck ; Saa Vie invoque un pion au hasard du cimetière ; Scarification vise un de ses Empereurs au choix ; Inflation dure jusqu'à son prochain tour ; Ymrid, premier Huvry'Or ne gagne +15/+15 qu'une fois ; Inversement échange ATK et PV actuels ; Privation est définitive ; Possession est définitive et ne vise pas un Empereur ; « votre Empereur » = un de vos Empereurs au choix.

Cartes universelles et quêtes (modifications de Julian du 12/12/2026 au soir, reportées de l'atelier) :

- 12 cartes universelles refaites, dont 5 renommées (leur `id` garde l'ancien nom) : Bandages (`universelles-bandages-de-campagne`), Prière ouverte (`universelles-emissaire-des-quatre-cours`), Père Saltim (`universelles-le-connetable`), Marché ambulant (`universelles-marche-aux-armes`), Marché (`universelles-place-d-armes`), Puissance divine (`universelles-tribut-des-quatre-royaumes`). Mercenaire 4 ATK / 3 PV, 2 H V. Avant-poste : portée 8 H V D, et vos pions peuvent être déployés sur les 4 cases adjacentes (il ne retire plus Camouflage). Catapulte : 1 H, portée 3-6 V. Bélier de siège : 2 ATK / 5 PV, 3 V, portée 1 V. Assassin royal : +9 dégâts aux Empereurs. Garde du corps : 2 H V.
- Deux sorts renommés : Œil de Filitus (`filitus-perfection`, ex-Croissance) et Œil de Khim Tay (`khim-tay-grand-oubli`, ex-Puissance de Darpha).
- Deux cartes Récompense : Isunis - La Darpha perdue et La compagnie de la Rose Ardente. D'abord saisies comme des pions 1 ATK / 1 PV, ce sont des sorts depuis le 12/12/2026 au soir (Isunis coûte alors 5 + 5 faveurs).
- Interprétations appliquées, à confirmer (traductions `a_relire`) : Prière ouverte, « 4 faveurs aléatoires » = quatre tirages séparés ; Père Saltim, 10 faveurs d'un seul deck tiré au hasard, 2 cartes de decks tirés un par un, un seul des deux actifs par tour ; Avant-poste : ses cases valent pour les pions posés depuis la main, pas pour les jetons invoqués ; La compagnie de la Rose Ardente : les quatre pions invoqués sont neufs et ne sont pas des cartes (éliminés, ils disparaissent), et s'il manque des cases les premiers du texte arrivent ; Isunis : le joueur choisit lequel de ses Empereurs, le bonus est définitif.
- La Catapulte garde la ligne « ne peut pas attaquer un pion adjacent », que sa portée 3-6 V rend inutile : à retirer si Julian le confirme.
- Tests : les tests des autres cartes ne se servent plus du Mercenaire comme pion sans effet, mais d'un pion témoin aux caractéristiques fixes (`TEMOIN` dans `tests/aide.ts` : 2 ATK, 2 PV, 2 V, portée 1 H V), pour qu'une carte modifiée par Julian ne casse que son propre test.

Deux constats, dont un tranché :

- Trébuchet (déplacement `1 H`, portée `7-8 H V`) : tranché par Julian le 12/12/2026 au soir (« tous les pions doivent pouvoir infliger des dégâts aux bâtiments s'ils sont à portée »). La rangée de bâtiments compte comme une rangée de plus : le Trébuchet vise le bâtiment de sa colonne à 8 cases depuis sa rangée 1 et à 7 depuis sa rangée 2. Voir « Bâtiments ».
- Triangle de base de Filitus : le Guerrier est maintenant Blindé, l'Archer (2 ATK) ne le bat plus (0 % en duel). `tests/armees.test.ts` le constate (`tests/triangle.test.ts` a été retiré le 13/12/2026 avec l'outil de duels).

### Modifications de Julian du 12/12/2026 au soir

Julian a revu toutes les cartes pour le mode « un deck par joueur » (45 documents de l'atelier, reportés le même soir, et la règle de Voyance) ; il a annoncé la suite : abandon du jeu à 4 decks partagés et des Prières, puis passage à un jeu de cartes à collectionner (comptes, collection, paquets). Ce qui a changé :

- Les effets « deck au choix » ou « aléatoire » sont devenus « votre deck » : Moisson (3 faveurs), Loup Le Baud, Neona Raxh (2 PV), Fosse aux cadavres, Nouveau départ, Butin de guerre (épique), Père Saltim (type Dieu), Umis Grise (actif : piochez 2 cartes ; 2 + 2 faveurs).
- Les faveurs « aléatoires » sont devenues « de la divinité de votre choix » : Floraison, Temple des Dix, Autel du sacrifice, Kal'Go, Temple de Khim Tay, Prière ouverte, Marché ambulant, Père Saltim (10 faveurs). Constante Desäng : 1 à 4 faveurs aléatoires de chacune des 4 divinités, 1 faveur de chaque divinité.
- Cartes qui cherchent dans le deck (le deck n'est pas mélangé ensuite) : L'ère de Filitus et L'ère d'Héra (6 faveurs ; les 2 premières cartes épiques de leur divinité ; L'ère d'Héra devient rare, 2 exemplaires), Polythéiste (ex-Savoir multiple, 2 + 2 + 2 faveurs : la première carte de chaque divinité du deck), Conseil de guerre (6 PO : le premier pion, le premier sort et le premier bâtiment), Plan de la ville (ex-Corvée des bâtisseurs, 2 PO : le premier bâtiment), Reconstruction (le premier bâtiment, sans condition de rareté), Belleville, Portail de Rasdanar.
- Bâtiments : les quatre anciens bâtiments à Prière produisent 1 / 2 / 3 PO ; le Marché n'a plus de production mais trois actifs, la première carte commune, rare ou épique du deck pour 5, 10 ou 15 PO, 1 PO de moins au niveau 2 et 3 de moins au niveau 3 (coût d'actif selon le niveau : `dollars_par_niveau`) ; Portail de Morgul : son actif coûte 3 faveurs Héra ; Cité de Sang : 5 dégâts à un pion ou Empereur de la colonne du bâtiment.
- Interdit : l'adversaire ne fait pas la pioche de son prochain tour (brique `interdire_pioche`). Désespoir : 10 ATK, 10 PV, immobile, la victoire au début du deuxième prochain tour de son propriétaire (condition `tours_depuis_arrivee_min`). Athéisme (ex-Puissance divine, épique) : coûte X faveurs de chaque divinité, rapporte X PO.
- Coûts : Chef de guerre 4, Dynamite 5, Don de mort 8, Destruction 8, Possession 3 + 3 + 3, Grande marée 1 + 1 + 1, Assassin royal 6 PO, Conseil de guerre 6 PO. Types : Kalvan et Père Saltim sont des Dieux.
- Les deux cartes Récompense sont des sorts : Isunis (5 + 5 faveurs) et La compagnie de la Rose Ardente.
- Effet sur la composition des decks partagés : Héra a 22 communes et 17 rares (113 cartes), Butin de guerre et Athéisme sont épiques.

Interprétations appliquées, à confirmer (traductions `a_relire`, questions dans `docs/relecture-effets.md`) : Athéisme se lit comme son coût est écrit (X faveurs de chacune des 4 divinités pour X PO ; X vaut donc 0 dans un deck d'une divinité) ; Floraison donne les 4 faveurs d'une seule divinité choisie ; Cité de Sang vise n'importe quel pion ou Empereur de la colonne, même derrière un autre, adverse ou allié ; Marché : 3 PO de moins en tout au niveau 3 ; L'ère de Filitus et L'ère d'Héra prennent ce qu'elles trouvent s'il y a moins de 2 épiques ; Polythéiste ne compte pas les universelles ; Éveil des pierres garde l'arrivée en rangée 2 (le texte ne dit plus « ils avancent de 2 cases ») ; Désespoir laisse à l'adversaire deux tours pour l'éliminer.

## Choix pour la première version en ligne

- Navigateur d'abord ; une version téléchargeable viendra plus tard en emballant la même application.
- Parties à 2 joueurs, en direct. Partie créée par un code : chrono par tour désactivé par défaut, réglable dans le salon, affiché seulement. Partie trouvée par « Trouver un adversaire » : chrono imposé de 90 secondes, qui finit le tour (étape 7).
- Cartes sans illustration pendant les tests : un aplat à la couleur du deck en tient lieu.
- Joueurs : un petit groupe de testeurs adultes invités (accès par lien ou code de partie). Depuis le 13/12/2026, un compte est obligatoire pour jouer ; le code des testeurs leur ouvre toutes les cartes.
- Outils de test indispensables : journal, annulation, mode bac à sable (poser n'importe quelle carte, se donner des ressources).

## Décisions tranchées

Les points ouverts de la première version ont été tranchés avec Julian le 10/12/2026 et reportés dans les règles ci-dessus :

1. Riposte : elle s'applique même si le défenseur meurt de l'attaque (dégâts simultanés).
2. Une case détruite bloque les déplacements, pas la ligne de tir.
3. Main de départ : 3 pioches normales (regarder 3, garder 1), le premier joueur fait les siennes d'un coup, puis le second (décision du 10/12/2026 au soir).
4. Chrono par tour désactivé par défaut, activable et réglable (affiché seulement : il ne termine pas le tour).
5. Si les deux vrais Empereurs meurent en même temps : match nul.
6. Les jetons comptent comme des pions pour les effets « X = nombre de pions ».
7. Magnétique ne bloque que les pions adverses adjacents.

Le code doit garder ces choix faciles à changer (options de règles), pour pouvoir les réviser après les tests.

## Points à surveiller en test

1. Actifs « pour ce tour » (Tour, Sarar et Temple de Khim Tay) : avec le tour libre, ils servent de nouveau (activer la Tour, puis attaquer deux fois). En tour par phases, ils tombent après la phase où ils servent et le jeu le signale.
2. Loup Le Baud (ex-Lame furtive) et Etel Lefeuvre-Lelenya (ex-Mage des cendres) n'ont pas de plafond à leur gain d'ATK.
3. Sarar apparaissait aussi dans l'ancien onglet Renanda ; elle n'existe que dans Khim Tay.
4. Le prototype `reference/plateau-de-test.html` suit d'anciennes interprétations (Riposte au contact seulement, adjacence sur 8 cases, Magnétique sur 8 cases) : il ne fait pas foi pour ces règles.
5. Triangle de base contre une IA prudente : avec l'IA « agressive » (qui fonce), les duels retrouvent la simulation (Guerrier bat Chevalier et Chevalier bat Archer à 100 %, Archer bat Guerrier à 85 %). Avec une IA qui évite les lignes de tir, le Guerrier bat l'Archer 93 % du temps : il reste hors de portée puis frappe. À observer avec de vrais joueurs.

6. Batailles de petites armées (`npm run armees`) : l'IA n'utilise pas les actifs, ne déclenche pas les effets « à l'arrivée » et ne regarde qu'un coup en avant. Depuis le 12/12/2026, les pions du triangle de chaque deck ont tous un effet (mort, élimination, mots-clés) que l'IA n'exploite pas toujours : les triangles ne s'y retrouvent plus proprement. Les chiffres servent à comparer des compositions, pas à juger seuls une carte.

Cartes à tester en priorité (12/12/2026) : Désespoir (victoire à 30 faveurs), Piston de mort, Leopold De Ponce et son double, Possession (3 faveurs pour prendre n'importe quel pion), Don de mort, Meerymah (rejoue après chaque élimination), Ymrid, premier Huvry'Or (+15/+15), Sanctuaire inviolable avec les Arbres, Eraserias avec les soins, Pacte de sang avec Amélia Rasdera et l'Autel du sacrifice, Rouage sacré, Zajaex'us, la Tour de Khim Tay.

### Audit du 13/12/2026

Détail dans `docs/audit-13-12.md`.

- 2000 parties au hasard, avec des decks et des Empereurs tirés parmi toutes les cartes : aucun bug.
- Deux bugs corrigés :
  - Désespoir pris par Possession compte ses tours depuis la prise ; avant, il faisait gagner son nouveau propriétaire dès son prochain tour.
  - Les deux Empereurs de Naäs ne font qu'une source de Voyance.
- Méta :
  - Désespoir fait passer les Pirates de 43 % à 75 % de victoires contre les decks de départ.
  - Eraserias, Créateur de monde (deux Empereurs à 20 PV et Blindé) fait tomber les défaites de la Toile de 12 à 2 sur 60 parties.
  - Rouage sacré, puis Œil de Khim Tay avec X = 40, sur Eraserias, gagne la partie en deux cartes.
- Usurpation ne cache pas le vrai Empereur.
- Questions posées à Julian.

### Équilibrage : constats du 12/12/2026

Demande de Julian (« que penses-tu de l'équilibrage ? ») : 460 parties complètes jouées par l'IA (`npm run tournoi -- 30 160 1 --rapport`, détail dans `docs/simulations-decks.md`) et lecture des 224 cartes. L'IA ne regarde qu'un coup en avant, ne bluffe pas, ne devine pas le vrai Empereur et sous-joue les cartes à effet indirect (17 sorts de contrôle ne sont jamais joués) : ses chiffres comparent, ils ne tranchent pas. À 30 parties par affiche, l'incertitude est d'environ 18 points sur un duel et de 5 points sur l'ensemble.

- Decks, un deck par joueur (victoires / défaites sur 90 parties, le reste arrêté à 40 tours par joueur) : Renanda 48-32, Khim Tay 37-25, Héra 33-33, Filitus 11-39. Sans les 16 victoires dues à Désespoir, Renanda est à 32-32. Filitus ne gagne presque jamais (ATK moyenne de ses pions communs : 1,2) mais ne perd pas vite : 77 % de ses miroirs et 60 % de ses parties contre Khim Tay et Héra vont à la limite de tours.
- Premier et second joueur : 36 % et 35 % de victoires sur 460 parties, 50 / 50 sur les parties de 20 tours par joueur ou moins. Aucun avantage mesurable ; pas de compensation à prévoir pour le second joueur.
- Désespoir : jouée 50 fois, elle gagne 42 fois par son effet (au plus tôt au 13e tour de son joueur). Les ressources ne manquent jamais (voir plus bas) et l'adversaire n'a qu'un tour pour répondre, avec très peu de réponses (Don de mort, Privation, Possession, toutes dans Khim Tay).
- Ressources : à la fin d'une partie, chaque joueur garde en moyenne 63 PO et 97 faveurs non dépensées (15 et 27 dans les parties de 20 tours ou moins). Un bâtiment commun coûte 1 PO et rapporte jusqu'à 3 par tour ; on ne pioche qu'une carte par tour et la main est limitée à 5 : passé le 8e tour environ, le coût des cartes ne compte plus, seule la pioche limite. Les cartes qui piochent et les coûts « X » (Œil de Khim Tay, Surchauffe, Arfia) en sortent très fortes ; un Épique à 8 faveurs se joue aussi facilement qu'un Commun.
- PV sans plafond : les Empereurs montent jusqu'à 203 PV (Filitu'Hoi : +2 PV par tour aux deux Empereurs, Honneur, L'épée Vie, Œil de Khim Tay, soins). C'est la première cause des parties sans fin.
- Cartes hors norme à la lecture : Assassin royal (4 PO, 1 + 9 dégâts : il tue un Empereur à 10 PV d'un seul coup, en sautant par-dessus les pions) ; Possession (3 faveurs, plus forte et moins chère que Don de mort à 4) ; Portail de Morgul (un 4/3 Vol Bouclier gratuit par tour, quand le Nid d'araignées fait payer 2 faveurs un 1/1) ; Cité de Sang (2 dégâts gratuits par tour à un Empereur) ; Chef de guerre (Commun à 1 faveur, +1 ATK à tous les autres pions et aux Empereurs, cumulable en 3 exemplaires) ; Arquebusier de la Baie (Commun à 1 faveur, Double attaque et repli : le meilleur des quatre Archers) ; Prière ouverte (2 PO, 4 faveurs par tour) et Puissance divine (2 PO, 8 faveurs) ; Moisson (1 faveur, 2 cartes).
- Cartes faibles pour leur prix : Mage de la Mort (Commun à 4 faveurs, moins bon que Ba'Hal à 2), Mercenaire (4/3 sans effet à 2 PO quand chaque deck a un 4/3 avec effet à 1 faveur), Mécanicienne de bord (3 faveurs), les bâtiments à Prière (rien à gagner à les améliorer ; le Marché fait mieux), Caserne (2 PO pour un 1/2).

Ces constats précèdent les modifications de Julian du 12/12/2026 au soir, qui en ont traité une partie (Désespoir, Assassin royal, Don de mort, Possession, Chef de guerre, Portail de Morgul, Cité de Sang, Prière ouverte, Puissance divine, Moisson, bâtiments à Prière) ; les autres pistes restent à trancher avec Julian (plafond de PV ou de ressources, coût des bâtiments…).

## Direction artistique

Validée par Julian et appliquée le 11/12/2026 : « encre et parchemin ». Elle est figée dans `docs/direction-artistique/` ; toute modification visuelle doit la suivre.

- Règles : `docs/direction-artistique/CHARTE.md`, à lire avant tout travail sur l'interface, les cartes, les pions, le plateau ou les écrans.
- Référence visuelle : `maquettes/png/` (à regarder) et `maquettes/svg/` (positions, tailles et couleurs exactes). En cas de doute, la maquette fait foi.
- Couleurs : uniquement celles de `tokens/tokens.css`, reprises en variables CSS dans `src/interface/style.css`. Aucune couleur inventée.
- Polices : IM Fell English SC (titres, noms, boutons, libellés) et EB Garamond (texte ; chiffres en 700 avec `font-feature-settings: 'lnum'`), servies depuis `src/interface/polices/`.
- Éléments graphiques : `src/interface/dessin.ts` reproduit la construction des fonctions de `sources/` (carte, dos, pion, bâtiment, sceau, pièce, médaillons, icônes des mots-clés et des divinités, plateau, logo). Y ajouter un élément plutôt que de le dessiner ailleurs.

Règles qui ne se discutent pas :

- Pions : jetons ronds vus du dessus, bordure à la couleur de la divinité, intérieur ivoire (joueur 1) ou ébène (joueur 2), icônes de mots-clés au centre, attaque à 9 h, PV à 3 h. Jamais de pièces d'échecs, jamais d'icône de divinité dans le pion.
- Bâtiments : même jeton en carré arrondi, niveau en 3 losanges en haut, PV à droite.
- Plateau M4 en 2D, dalles de pierre sombre gravées d'or, sans damier.
- Interface de partie sans indicateur d'étapes du tour.
- Cartes : coût en colonne en haut à gauche (4 jetons au plus), attaque en bas à gauche (fer et épées), PV en bas à droite (rouge), pas de numéro de collection. La charte disait aussi « pas de citation » : Julian a demandé le 12/12/2026 un texte d'ambiance en italique au bas de la carte, qui prime (écart voulu).
- Actif utilisable : halo doré léger ; on l'active en cliquant l'icône de l'actif de la grande carte à gauche, ou le bouton « Activer » placé dessous ; une fois utilisé, il est grisé. La charte donnait aussi ce halo à un bâtiment améliorable : Julian a demandé le 12/12/2026 que le halo ne dise que « actif utilisable » (écart voulu ; l'amélioration possible est signalée par une petite flèche d'or).
- Si une donnée du jeu n'entre pas dans la maquette (nom très long, plus de 4 coûts, texte trop long), le signaler à Julian plutôt que d'improviser. Au 11/12/2026, une seule carte est dans ce cas : le nom « Dalpha, enfant de la destruction » descend à 11 au lieu de 12. Écart voulu par Julian le même jour : le texte des cartes est plus grand et plus gras que sur la maquette (voir « Lisibilité » plus haut).

Ce que la charte ne prévoyait pas et qui a été ajouté dans son esprit, à valider par Julian : la place et la couleur du texte d'ambiance des cartes (et le filet qui le sépare du texte d'un sort), la pastille de Prière (c'est l'ancienne pastille de relance, étain et flèche, inchangée), le liseré de rareté des cartes (argent pour Rare, or et étoiles pour Épique), l'ouverture du paquet à la pioche (explosion, halo d'argent ou d'or), le rail à droite du plateau, les commandes du zoom et le mini-plan, le bord adouci du plateau agrandi, les boutons « Activer » et « Améliorer » sous la carte lue, la flèche d'or des bâtiments améliorables, les jetons provisoires cerclés de pointillés et leur numéro, le panneau des étapes du placement des Empereurs et la consigne d'un choix dans la colonne de gauche, l'anneau rouge en pointillé des cibles qu'on atteint en avançant, les ressources à droite du plateau, la pastille, la bulle, l'icône, le bandeau et le panneau des quêtes (en jeu, une carte Récompense est dessinée comme une autre carte, sans marque), l'étoile d'or des cartes « Récompense » et les plaques des quêtes (atelier seulement), les feuilles de parchemin et les graphiques de l'onglet « Statistiques » de l'atelier, les plaques des decks de départ, le bilan d'un deck et la marque « à revoir » (drapeau, liseré rouge d'Héra) de l'atelier, les plaques de l'onglet « Mots-clés et effets » (médaillon du mot-clé, case du plateau avec sa marque, bulle d'aperçu de l'infobulle, puces des cartes), la grille d'une distance « 2-4 » (cases proches vides), la carte de l'Empereur et celles des jetons, les pions larges, les repères du plateau, le dos de la main adverse par deck d'origine, l'entrée « Jouer seul (test) » du menu, les marques des Empereurs (étoile, masque, rubans « Vrai » et « Leurre »), les mêmes rubans sur Leopold De Ponce et son double (pour leur propriétaire seulement), le bouton « ‹ Retour » en haut à gauche des écrans et « ‹ Retour à la partie », la liste du deck choisi à droite de « Mes decks » et la carte montrée au survol d'une ligne, la plaque de l'Empereur d'un deck (jeton couronné, nom, statistiques), les onglets de l'éditeur (« Cartes », « Empereurs », « Quêtes ») et les plaques des quêtes de l'éditeur (marques ✓, • et ✕ des cartes), le genre « Empereur » de l'atelier et son sélecteur dans les decks de départ, les flèches et les cercles de l'historique et du glisser-déposer (vert des cases de déplacement, rouge des cibles, or de l'interface), les écrans de compte (logo au-dessus de la connexion, plaques du choix du deck de départ), la pastille « × n » ou « Non possédée » des cartes de la Collection et les cartes éteintes, l'interrupteur « Seulement mes cartes », l'écran « Mes decks » (tuiles des decks, fenêtre « Nouveau deck ») et l'éditeur de decks (grille, lignes de la liste avec la gemme du coût, courbe de coût, état « Jouable » ou « Grisé »), la loupe en 3D et le dos de la carte qu'on y voit en la tournant, le bloc « Vos parties en cours » du menu, le dessin des paquets (sachet scellé à la couleur de la divinité, médaillon de la divinité ou logo, bande de parchemin, d'argent ou d'or selon la rareté garantie, sceau de cire à la gemme de rareté ; `paquetSvg` de `dessin.ts`), l'écran « Boutique » (solde et pièce des écus, piles de paquets à ouvrir et leur pastille « × n », plaques d'achat avec les chances et les gemmes, puces des divinités), l'ouverture d'un paquet hors partie (même explosion que la pioche, mentions des cartes), la moirure provisoire des versions foil et full art, la pastille et les écus de l'entrée « Boutique » du menu, la ligne des écus gagnés de l'écran de fin, et l'onglet « Paquets » de l'atelier (plaques des types de paquets, analyses, simulateur) ; pour l'étape 7 : l'écran « Trouver un adversaire » (boutons du type de partie, « Prochainement », sablier de la recherche, plaques des deux joueurs de « Adversaire trouvé » et compte à rebours), le dos neutre « Game card » (deck adverse caché), la fiche de profil d'un joueur et les pseudos soulignés qui l'ouvrent, « Non classé », les onglets « Dernières actions » et « Discussion » et leur pastille des messages non lus, les bulles de la discussion, le bouton « Abandonner » du menu ☰, le chrono imposé écrit en or, et la section « Parties en ligne » de l'atelier ; le 13/12/2026 : les piles de cartes du choix du deck (`pileSvg` de `dessin.ts` : tranches de parchemin sous le dos de la divinité), le jeton de l'Empereur posé sur la pile, la coche d'or du deck choisi et le panneau de la liste à côté, et la fenêtre « Choisissez la divinité de ce paquet » de la Boutique ; pour le mode Beta test : l'entrée « Beta test » du menu (et le menu resserré sur un écran de moins de 1000 px de haut, pour ses dix entrées), l'écran « Beta test » (règles à l'essai sur un filet d'or, trois boutons), le type « Beta test » de « Trouver un adversaire », les interrupteurs « Beta test » du salon et de « Jouer seul », l'étiquette « Beta test » de la barre du haut en partie, et le chapitre « Beta test » du livret. La musique et le choix de la langue des maquettes d'options n'existent pas.


## Avant une diffusion publique

- Détenir les droits de toutes les illustrations utilisées.
- Comptes joueurs : se conformer au RGPD. Déjà en place : suppression du compte par le joueur, mots de passe hachés, adresse e-mail montrée à personne, comptes non confirmés effacés au bout de 7 jours. Reste à faire : une page de confidentialité (données gardées, raison, durée), et décider de la durée de conservation des comptes inactifs.
