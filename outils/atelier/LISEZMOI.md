# Atelier des cartes

Page à part, publiée hors du jeu comme artefact claude.ai, où Julian lit et modifie les cartes. Elle dessine chaque carte avec le code du jeu (`src/interface/carte.ts`, `style.css`) : tri, filtres (deck, rareté, catégorie, coût de « 0 » à « 7+ » comme dans l'éditeur de decks du jeu), recherche, et une fiche où tous les champs de l'export se modifient, avec un aperçu « dans le jeu / modifiée ». On y crée aussi des cartes, des cartes « Récompense », des Empereurs et des jetons, l'onglet « Quêtes » sert à écrire les quêtes, l'onglet « Statistiques » montre les cartes en graphiques, et l'onglet « Decks de départ » présente les decks du mode « un deck par joueur » et les cartes à revoir pour ce mode, et l'onglet « Mots-clés et effets » permet de modifier la règle des mots-clés et des effets spéciaux du plateau.

Les modifications ne touchent pas le jeu. Elles sont enregistrées dans la base de l'artefact, collection `modifs`, un document par carte :

```json
{ "id": "hera-zajaex-us", "nom": "Zajaex'us", "champs": { "cout_faveurs": { "hera": 3 } }, "avant": { "cout_faveurs": { "hera": 5 } }, "modifie_le": "2026-12-10T21:44:00.000Z" }
```

Une carte qui a un document porte l'étiquette « ✎ Modifiée ». « Revenir à la carte du jeu » supprime son document.

## Jetons

Texte d'ambiance (12/12/2026) : chaque fiche, carte ou jeton, a un champ « Texte d'ambiance » (`ambiance`). Il est dessiné en italique au bas de la carte (entre les médaillons d'un pion, à gauche des PV d'un bâtiment, sous le texte d'un sort) et n'a aucun effet sur le jeu. Il part d'une taille de 13 et se réduit s'il est long : une ou deux lignes courtes se lisent bien. Au report, `appliquer.ts` l'écrit dans le fichier de la carte (un texte vide retire le champ) et dans la dernière colonne du CSV ; aucune traduction n'est à revoir.

Description de l'image (17/12/2026, demande de Julian) : en bas de chaque fiche (carte, récompense, Empereur, jeton), la section « Description de l'image (pour Claude) » porte le champ `description_image` : ce que l'illustration de la carte doit montrer (sujet, action, décor, lumière). Claude l'utilisera pour générer les images, dans une mise à jour à venir. Dessous, « Prompt complet, tel que Claude le recevra » assemble le nom et la nature de la carte, le style commun, le format de sa nature, la couleur de sa divinité, la description et ce qu'il faut éviter ; ces consignes communes sont dans `data/images-cartes.json` que Julian règle dans l'onglet « Images » (voir plus bas). Les premières descriptions sont des propositions de Claude du 17/12/2026, à reprendre. Au report, `appliquer.ts` l'écrit dans le fichier de la carte (un texte vide retire le champ) et dans la dernière colonne du CSV ; rien n'est à revoir dans le jeu, qui ne lit pas ce champ.

Onglet « Images » (17/12/2026, demande de Julian) : le style commun des images (style, ce qu'il faut éviter, format de chaque nature, couleurs de chaque divinité), avec un exemple de prompt complet pour une nature et une divinité au choix, qui suit la saisie. Un seul document, `style-images`, de la collection `paquets` de la base ; une fois enregistré, le prompt complet des fiches le suit aussitôt. Report : `node --experimental-strip-types outils/atelier/appliquer.ts --images style-images.json` (le document seul, ou une liste qui le contient) remplace les consignes de `data/images-cartes.json` (sa note reste), refuse un texte vide, et note `paquets/style-images` dans `reportees.json`. Puis `npm run atelier` et republier.

Description de chaque type (17/12/2026 au soir, demande de Julian : « une description par type de pion. Par exemple définir ce qu'est un Naä Dry ») : dans le même onglet, un texte par type de pion (peuples et natures, puis archétypes, facultatifs), avec le nombre de cartes de chaque type, quelques exemples et les autres écritures trouvées dans les cartes ; « Ajouter ce type » en crée un qu'aucune carte ne porte encore. Le prompt d'une carte ajoute, après les couleurs de sa divinité, « Ce que sont ses types (la description de la carte prime en cas de différence) : » et une ligne par type décrit. Les accents, les espaces et les apostrophes ne comptent pas (« Zal' Dry » reçoit la description de « Zal'Dry », `formeType` d'`images.ts`). Champ `types` de `data/images-cartes.json` ; un type vide n'y est pas écrit ; au report, un document enregistré avant les types garde ceux du jeu. Les 24 premières descriptions (peuples et natures) sont des propositions de Claude, reprises des descriptions d'images des cartes ; les archétypes sont laissés vides. Test : `tests/images-cartes.test.ts`.

Les 6 jetons de `data/cartes/jetons.json` (Araignée, Zal'Dry, Être du néant, Arbre, Milicien, Muraille) sont aussi dans l'atelier : puce « Jeton » du filtre des catégories, ou recherche « jeton » / « token ». Ils sont dessinés comme sur le plateau (sans coût ni texte) et rangés après les cartes de leur deck. Leur fiche propose les champs d'un jeton : nom, deck, types, ATK, PV, déplacement, portée, mots-clés (champ `mots_cles`, ajouté le 12/12/2026 : l'Être du néant a Vol et Bouclier) et « Invoqué par » (une carte par ligne, car des noms de cartes contiennent une virgule). Leur document dans `modifs` a la même forme que celui d'une carte, avec l'`id` du jeton (`jeton-goule`).

Le jeu lit, pour un jeton, son nom, ses statistiques, ses types et ses mots-clés. Le champ `tir_allie_par_dessus` de la Muraille (les pions de son propriétaire tirent par-dessus) ne se modifie pas dans l'atelier. Les cartes désignent leur jeton par son `id` dans leurs traductions : renommer un jeton ne casse donc aucun effet, mais le texte des cartes qui le citent (et leur champ `invoque_par`) est à revoir ; `appliquer.ts` le signale.

## Créer une carte, une carte Récompense, un Empereur ou un jeton

Bouton « Nouvelle carte » (demande de Julian du 11/12/2026) : on choisit ce qu'on crée, un nom, un deck (la couleur de la carte) et, sauf pour un jeton ou un Empereur, la catégorie (Pion, Sort, Bâtiment). La fiche s'ouvre ensuite comme pour une carte du jeu. La carte porte l'étiquette « + Nouvelle » ; « Supprimer cette carte » efface son document.

| Genre | `id` | Destination au report |
| --- | --- | --- |
| Carte d'un deck (`carte`) | `<deck>-<nom>` | `data/cartes/<deck>.json` : le jeu la lit aussitôt. |
| Carte Récompense (`recompense`) | `recompense-<nom>` | `data/cartes/recompenses.json` (créé au besoin ; le jeu le lit depuis le 12/12/2026 : traduction dans `data/effets/recompenses.json`). Pas dans le CSV. |
| Empereur (`empereur`, 13/12/2026) | `empereur-<nom>` (sans doubler « empereur » si le nom le contient déjà) | `data/cartes/empereurs.json` : le jeu le lit (traduction dans `data/effets/empereurs.json`, tests dans `tests/empereurs.test.ts`). Pas dans le CSV. Il part de l'Empereur témoin : Épique, 1 ATK, 10 PV, `1 H V D`, « Aucun effet. ». Une capacité « au début de votre tour » d'un Empereur ne joue qu'une fois par tour (voir `CLAUDE.md`, « La carte de l'Empereur »). |
| Jeton (`jeton`) | `jeton-<nom>` | `data/cartes/jetons.json`. |

L'`id` est formé une fois, à la création, et ne change plus quand on renomme la carte. Le document d'une carte créée porte `nouvelle: true`, son `genre` et tous ses champs (pas seulement ceux qui changent) :

```json
{ "id": "recompense-erarerias", "nom": "Erarerias", "nouvelle": true, "genre": "recompense", "champs": { "nom": "Erarerias", "deck": "Héra", "categorie": "Pion", "atk": 6, "pv": 12, "…": "…" }, "avant": {}, "modifie_le": "2026-12-11T18:21:57.383Z" }
```

Une carte « Récompense » est une carte qu'on n'obtient que par une quête : un pion, un sort ou un bâtiment, qui va dans la main de celui qui termine la quête et se joue ensuite en payant son coût (règle de Julian du 12/12/2026, jamais gratuite ni jouée d'office). Elle garde sa nature (Pion, Sort ou Bâtiment), et le filtre des catégories a une puce « Récompense ». Elle porte une étoile d'or au coin de sa tuile (aspect provisoire : la charte ne prévoit rien pour ces cartes). Sans traduction, les mots-clés d'une carte créée ou d'une récompense sont lus dans les lignes « Passif : Vol, Riposte. » de son texte.

## Distances « de 2 à 4 cases »

Un déplacement ou une portée peut avoir un minimum : `2-4 H V` (on peut aussi écrire `2 à 4 H V`). La fiche traduit la notation en clair sous le champ, la grille de la carte laisse vides les cases trop proches et affiche « 2-4 ». Le moteur l'applique (`src/moteur/notation.ts`, `geometrie.ts`) : un pion ne peut pas s'arrêter ni viser plus près que le minimum ; un pion plus proche arrête quand même le déplacement et la ligne de tir (interprétation, à confirmer par Julian). Aucune carte du jeu ne s'en sert tant que Julian n'en modifie pas une.

## Quêtes

Onglet « Quêtes » (`quetes.ts`) : Julian y écrit ses quêtes. Depuis le 12/12/2026, le jeu les joue : il lit `data/quetes.json` (`src/moteur/quetes.ts`) et les cartes Récompense de `data/cartes/recompenses.json` (traduites dans `data/effets/recompenses.json`). Une quête modifiée dans l'atelier n'entre dans le jeu qu'après son report (ci-dessous). Idée de Julian (11/12/2026) : une quête reste cachée jusqu'à ce qu'une de ses cartes soit jouée, elle apparaît alors aux deux joueurs avec ce qu'il reste à jouer, et donne sa récompense (un pion, un sort ou un bâtiment puissant) une fois terminée. Règle du 12/12/2026 : la récompense va dans la main de celui qui termine la quête ; elle n'est pas gratuite, il la joue en payant son coût. L'onglet le dit sur chaque quête (« Récompense en main ») et ne propose comme récompense que des cartes Récompense.

Chaque quête est un document de la collection `quetes` de la base de l'artefact (document complet, réécrit à chaque enregistrement) :

```json
{
  "id": "quete-les-enfants-de-la-prophetie", "nom": "Les enfants de la prophétie", "texte": "",
  "cartes": [
    { "id": "khim-tay-dalpha-enfant-de-la-destruction", "nom": "Dalpha - Enfant de la destruction", "revele": true },
    { "id": "khim-tay-lila-l-enfant-perdue", "nom": "Lila - l'enfant perdue", "revele": true },
    { "id": "hera-rosariel-mere-des-goules", "nom": "Rosariel, mère des goules", "revele": true }
  ],
  "condition": "", "recompenses": [{ "id": "recompense-erarerias", "nom": "Erarerias" }], "recompense_texte": "", "note": "",
  "modifie_le": "2026-12-11T18:22:03.000Z"
}
```

`cartes` : les cartes à jouer au cours de la partie ; `revele` : jouer cette carte fait apparaître la quête (coché par défaut). `condition` : texte libre, pour une quête qui demande autre chose qu'une liste de cartes. `recompenses` : les cartes Récompense mises dans la main (seules les cartes Récompense sont proposées ; une autre carte citée par une ancienne quête est signalée) ; `recompense_texte` : précisions en texte libre. Les cartes sont citées par leur `id` ; le nom enregistré sert à lire la quête si la carte disparaît.

Les documents `quetes` restent dans la base : c'est là que Julian les relit et les corrige. Pour les reporter dans le jeu : lire la collection (`db_list`), l'enregistrer en tableau dans un fichier, puis `node --experimental-strip-types outils/atelier/appliquer.ts --quetes quetes.json` écrit `data/quetes.json`. Le jeu ne suit qu'une quête qu'il sait vérifier (au moins une carte à jouer et une carte Récompense, des `id` connus, pas de `condition` en texte libre) : `node outils/verifier-effets.mjs` signale les autres. Une carte Récompense créée ou changée demande sa traduction dans `data/effets/recompenses.json` et son test dans `tests/cartes/recompenses.test.ts`. Ne jamais supprimer un document `quetes` sans que Julian le demande.

## Statistiques

Onglet « Statistiques » (`statistiques.ts`, demande de Julian du 12/12/2026) : une vue d'ensemble des cartes en graphiques, dessinée à partir des cartes telles qu'elles sont dans l'atelier (modifications en attente comprises). Les filtres de l'onglet « Cartes » (recherche, deck, rareté, catégorie) y restent affichés et portent sur tous les graphiques ; jetons, cartes Récompense et Empereurs ne sont pas comptés.

- Six chiffres en tête : modèles et exemplaires, pions, sorts et bâtiments, coût moyen, ATK et PV moyens d'un pion, cartes hybrides.
- « Répartition » : modèles par deck, nature et rareté. « Moyennes par deck et par rareté » : coût, ATK et PV.
- « Courbe de coût » : nombre de cartes à chaque coût total (PO et faveurs additionnées ; un coût « X » compte pour 0), un petit graphique par deck, à la même échelle.
- « Force des pions selon leur coût » : un point par pion (coût total en abscisse, ATK + PV en ordonnée), un graphique par deck ; le trait pointillé est la médiane des pions affichés, coût par coût. Un clic sur un point ouvre la fiche du pion. Dessous, les pions les plus forts et les plus faibles pour leur coût (écart à cette médiane) : c'est une mesure brute, qui ne compte ni les mots-clés ni les effets.
- « Statistiques des pions » : combien de pions ont chaque valeur d'ATK, de PV, de déplacement et de portée. « Mots-clés » par deck, « Types », « Archétypes ».

Chaque graphique a ses chiffres en tableau (« Voir les chiffres ») et une bulle au survol ou au clavier. Les couleurs sont celles de la charte : parchemin, encre et sépia, et la couleur de chaque deck pour ses marques. Ces cinq couleurs sont proches (le contrôle de la palette le confirme, surtout pour un œil daltonien) : un deck est donc toujours nommé à côté de sa couleur, jamais reconnu à elle seule.

## Decks de départ et cartes à revoir

Onglet « Decks de départ » (`decks.ts`, demande de Julian du 12/12/2026 ; Empereur de chaque deck depuis le 13/12/2026, champ `empereur`, liste déroulante de la fiche du deck) : les six decks de départ du mode « un deck par joueur » (`data/decks-depart.json`, voir `docs/mode-deck-par-joueur.md`), puis la liste des cartes à revoir pour ce mode (`data/mode-deck-a-revoir.json`). `npm run atelier` copie les deux fichiers dans `cartes.json` (`decks_depart`, `a_revoir`).

- La liste montre chaque deck en plaque : sa divinité, son archétype, ses cartes vedettes (épiques puis rares), sa composition, s'il respecte les règles de construction et combien de ses cartes sont à revoir.
- Un deck ouvert montre ses cartes par nature (pions, sorts, bâtiments), triées par coût, chacune avec son nombre d'exemplaires, « − » et « + » (le « + » s'arrête à la limite de la rareté : 3 / 2 / 1), un clic pour la voir en grand et la marque « à revoir ». Le champ « Ajouter une carte » cherche dans le nom, l'id, le deck et la catégorie (Entrée ajoute la première). À droite : nom, divinité, archétype, description, plan de jeu, note, puis le bilan (nombre de cartes, 60, exemplaires de trop, composition, courbe de coût, faveurs demandées par divinité et bâtiments qui les produisent). Ces règles viennent de `REGLES_PAR_DEFAUT` du moteur (`tailleDeck`, `exemplairesParRarete`).
- Un deck enregistré est un document de la collection `decks` (document complet, réécrit à chaque enregistrement) ; il porte l'étiquette « Modifié » (ou « Nouveau » pour un deck créé ici, avec « Nouveau deck » ou « Partir de ce deck pour un nouveau »). Un deck peut être enregistré même s'il ne respecte pas encore les règles. « Revenir au deck proposé » efface le document d'un deck de départ, « Supprimer ce deck » celui d'un deck créé.

```json
{ "id": "depart-hera", "nom": "La Peste rouge", "divinite": "hera", "archetype": "…", "description": "…", "plan": "…", "note": "",
  "cartes": [{ "id": "hera-chevalier", "n": 3, "nom": "Chef de guerre" }, "…"], "modifie_le": "2026-12-12T21:00:00.000Z", "nouveau": false }
```

Pour les reporter dans le jeu : lire la collection `decks` (`db_list`), l'enregistrer en tableau dans un fichier, puis `node --experimental-strip-types outils/atelier/appliquer.ts --decks decks.json` remplace les decks de `data/decks-depart.json` (ou ajoute les nouveaux) et note chaque document dans `reportees.json` sous la clé `decks/<id>` (la page ignore alors ce document, comme pour les cartes). Ensuite `npm test` (`tests/deck-par-joueur.test.ts` vérifie chaque deck par le moteur) et, si on veut des chiffres, `npm run decks-depart` (les decks joués entre eux par l'IA ; `-- 10 1 --deck <id>` pour un seul deck).

Cartes à revoir : chaque entrée de `data/mode-deck-a-revoir.json` donne une carte, son groupe (sans effet, texte à réécrire, affaiblie, Voyance et Prière, coût de trois divinités, plus forte dans un deck construit), la raison et une piste. Une carte peut être dans plusieurs groupes. L'onglet les montre par groupe (un clic ouvre la fiche) ; l'onglet « Cartes » a un filtre « À revoir » et une marque « à revoir » sur ces cartes, et la fiche d'une carte rappelle la raison et la piste. Cette liste est écrite par Claude, pas dans l'atelier : quand Julian a traité une carte, la retirer du fichier. Elle est vide depuis le 12/12/2026 au soir (Julian a revu toutes les cartes) : la section et le filtre « À revoir » sont alors masqués.

La base de l'artefact déclare la collection `decks` comme les deux autres (`{"path":"decks","read":"view","write":"admin"}`).

## Mots-clés et effets spéciaux

Onglet « Mots-clés et effets » (`lexique.ts`, demande de Julian du 12/12/2026) : les 12 mots-clés et les effets spéciaux du plateau (case infectée, case détruite, piège, pièges Bombe et Baril, déplacement forcé, fatigue), lus dans `data/lexique.json`, que le jeu lit aussi : règle complète (livret « Règles du jeu », chapitre « Mots-clés » et glossaire), rappel court (infobulle d'un mot-clé ou d'une case du plateau), valeurs appliquées par le moteur (dégâts de la case infectée, des pièges, de la fatigue ; le Baril infecte sa case). L'atelier lit le fichier à la construction (`src/moteur/lexique.ts`).

- Chaque entrée est une plaque : icône du mot-clé (ou case du plateau avec sa marque), règle, infobulle telle que le joueur la lit, valeurs, et les cartes qui l'emploient (un clic ouvre la fiche de la carte). Les cartes d'un effet sont trouvées par son champ « motif » (expression régulière, sans tenir compte des majuscules), modifiable lui aussi.
- Un clic ouvre la fiche : nom, famille (effets), règle, rappel (sans point final ; aperçu de l'infobulle), valeurs (nombre ou case à cocher, avec la valeur du jeu), mots qui le désignent, note pour Claude. Un champ changé est marqué en or ; un nombre des valeurs absent du texte est signalé.
- « Nouveau mot-clé » et « Nouvel effet spécial » créent une entrée que le jeu ne connaît pas encore.
- Un document par entrée dans la collection `lexique` (`mot-cle-<nom>`, `effet-<id>`), avec `cle` (nom du mot-clé ou id de l'effet dans `data/lexique.json`, vide pour une entrée créée) ; étiquette « Modifié » ou « Nouveau ». « Revenir au texte du jeu » efface le document d'une entrée du jeu, « Supprimer » celui d'une entrée créée.

Pour les reporter : lire la collection `lexique` (`db_list`), l'enregistrer en tableau dans un fichier, puis `node --experimental-strip-types outils/atelier/appliquer.ts --lexique lexique.json`. L'outil remplace le texte et les valeurs de chaque entrée, ajoute une entrée créée avec `"a_implementer": true` (le jeu l'ignore tant que le moteur ne la joue pas), affiche les notes de Julian et note chaque document dans `reportees.json` sous `lexique/<id>`. Ensuite : si une règle change de sens (et pas seulement de mots), adapter le moteur ; un mot-clé renommé demande de réécrire les cartes qui l'emploient, le type `MotCle`, son icône (`dessin.ts`) et le d12 du catalogue ; un nouveau mot-clé, son icône et sa place dans le d12 (à demander à Julian). Puis `npm test` (`tests/lexique.test.ts` vérifie l'accord du fichier avec le moteur).

Onglet « Paquets » (`paquets.ts`, étape 6, 13/12/2026 : « laisse-moi définir d'après tes propositions le système de rareté ») : les règles de `data/paquets.json`, que le jeu lit aussi (`src/moteur/paquets.ts`, la boutique et le serveur), en une page.

- En tête, collés en haut : l'état (règles du jeu, ou modifiées le … et pas encore reportées), « Enregistrer », « Annuler la saisie », « Revenir aux règles du jeu », et les erreurs (les mêmes que celles du jeu, `erreursPaquets` : des chances qui ne font pas 100 %, un identifiant en double…), qui empêchent d'enregistrer.
- Types de paquets : une plaque par type, avec son dessin de la boutique (`paquetSvg`), nom, identifiant (fixe pour un type du jeu : les paquets achetés le gardent), description, prix, nombre de cartes, paquet de divinité, chances de chaque rareté (et leur somme), dernière carte à part (rareté garantie) ; dessous, ce que donne un paquet (raretés en moyenne, au moins une rare, au moins une épique, chance d'une carte précise, prix moyen d'une épique). « Nouveau type de paquet », « Retirer ce type de paquet ».
- Versions foil, full art, full art foil (pourcentages) ; protection contre les doublons (toutes les raretés, épiques seulement, aucune) ; gains des parties (victoire, défaite, nulle, première victoire du jour, parties récompensées par jour, tours minimum), avec ce que gagne par jour un joueur qui remporte la moitié de ses parties ; monnaie ; cadeau de départ ; note pour Claude. Un champ qui diffère du jeu est cerné d'or.
- Simulateur : il fait ouvrir le paquet choisi (et la divinité choisie) à 20, 100 ou 300 joueurs fictifs, qui partent d'un deck de départ et du cadeau, avec les règles saisies (même pas encore enregistrées) et le tirage du jeu (`tirerPaquet`), et donne le nombre de paquets pour réunir 50, 75, 90 % puis la totalité des exemplaires jouables des cartes que ce paquet peut donner (médiane, et 8 joueurs sur 10), en écus et en jours de jeu (« parties par jour » réglable). Hasard à graine : une simulation se rejoue à l'identique. « Ouvrir un paquet d'essai » tire un paquet et dessine ses cartes (un clic ouvre la fiche).
- Un seul document, `regles`, dans la collection `paquets` : les règles entières, plus `note` et `modifie_le`. Enregistrer des règles identiques à celles du jeu (sans note) efface le document.

Pour les reporter : lire le document (`db_get` de `paquets/regles`), l'enregistrer dans un fichier, puis `node --experimental-strip-types outils/atelier/appliquer.ts --paquets paquets.json`. L'outil vérifie les règles (rien n'est écrit si elles ne sont pas bonnes), réécrit `data/paquets.json` en gardant son texte d'explication, signale un type de paquet retiré (les paquets de ce type pas encore ouverts ne s'ouvriraient plus), affiche la note de Julian et note le document dans `reportees.json` sous `paquets/regles`. Puis `npm test` (`tests/paquets.test.ts`).

Section « Parties en ligne » (`en-ligne.ts`, étape 7, 13/12/2026), sous le simulateur du même onglet : les règles de `data/en-ligne.json` (lues par `src/moteur/en-ligne.ts`, le serveur et la page du jeu). Chrono des parties trouvées par « Trouver un adversaire » (temps d'un tour, du placement des Empereurs, du mulligan, d'un choix pendant le tour adverse ; tours de suite finis par le chrono avant l'abandon), file d'attente (délai entre « Adversaire trouvé » et le plateau ; sortie de la file d'une page sans nouvelles), discussion (longueur d'un message, messages par minute, messages gardés). Chaque champ donne ses bornes (celles d'`erreursEnLigne`) et la valeur du jeu quand il en diffère ; une note pour Claude. Son propre bouton « Enregistrer les règles en ligne » : un document `en-ligne` dans la collection `paquets` (aucune collection à déclarer en plus).

Pour les reporter : lire le document (`db_get` de `paquets/en-ligne`), l'enregistrer dans un fichier, puis `node --experimental-strip-types outils/atelier/appliquer.ts --en-ligne en-ligne.json`. L'outil vérifie les règles (rien n'est écrit si elles ne sont pas bonnes), réécrit `data/en-ligne.json` en gardant son texte d'explication, affiche la note de Julian et note le document sous `paquets/en-ligne`. Puis `npm test` (`tests/en-ligne.test.ts`).

## Avis sur les illustrations

Demande de Julian du 18/12/2026 : « des cases à cocher sur chaque carte pour trier les illustrations belles, les moyennes et les moches. Pour les moches, on retravaillera le prompt, puis quand je te le dirai, on relancera toutes les moches. Tu t'inspireras des belles à chaque fois. »

- Sous chaque carte qui a une illustration, trois cases « Belle », « Moyenne », « Moche » (une seule cochée ; recliquer la case cochée retire l'avis). Les mêmes dans la fiche, section « Description de l'image », au-dessus du prompt complet, là où l'on retravaille le prompt.
- Rangée « Illustration » des filtres : « Belle », « Moyenne », « Moche », « À noter » (pas encore notée, ou refaite depuis son avis), « Sans image », chacune avec son nombre ; tri « Illustration (belles d'abord) ».
- Base : collection `avis-illustrations`, un document par carte, `{ avis, empreinte, modifie_le }`. L'avis vaut pour l'image notée : `empreinte` est celle de son fichier (`data/illustrations.json`) ; une image refaite redevient « À noter ». Les documents restent dans la base (rien dans `reportees.json`).

Relancer les moches (quand Julian le dit) :

1. Reporter d'abord les modifications de l'atelier (descriptions d'image retravaillées), comme d'habitude.
2. Lire la collection `avis-illustrations` (`db_list`, `as_file`), puis `node --experimental-strip-types outils/atelier/appliquer.ts --avis <fichier>` : recopie les avis dans `data/illustrations.json` (champ `avis` de chaque image ; un avis sur une image refaite depuis est ignoré) et liste les moches.
3. Regarder les belles (leur prompt, leur image) et ce qu'elles ont en commun ; s'en servir pour le style commun, les variations ou la description des moches, avec l'accord de Julian.
4. `npm run illustrations -- --avis moche` (`--essai` d'abord) : refait les moches dont le prompt a changé, et liste les autres. Pour un même prompt, le modèle rend presque la même image (constaté le 19/12/2026 sur 50 moches relancées telles quelles) : une moche ne vaut d'être refaite qu'une fois sa description réécrite (une retouche du style commun ne suffit pas). Une belle n'est jamais refaite sans `--forcer` ; une image marquée « garder » puis notée « moche » se refait comme les autres. Une image refaite perd son avis.
5. Un style nommé peut remplacer le tirage de certaines cartes (19/12/2026) : `variations.styles` de `data/images-cartes.json` (par exemple `encre`, le style d'Œil de Khim Tay, rendu et lumière) et `variations.par_carte` (id de la carte → nom du style). Les champs que le style ne donne pas restent tirés de l'id. L'onglet « Images » ne les règle pas encore ; `appliquer.ts --images` les garde.

## Archétypes

Onglet « Archétypes » (20/12/2026, demande de Julian : « une partie dans l'atelier où je peux modifier directement les déplacements / portées des archétypes au lieu de les modifier à la main pour chaque carte ») : une plaque par archétype de `data/archetypes.json`, avec son représentant, son déplacement et sa portée (champ de notation, petite grille, lecture en clair), les pions qui suivent son gabarit, ceux dont la fiche change déjà le déplacement ou la portée, et ceux qui sont hors gabarit. Un gabarit changé et enregistré s'applique aussitôt, dans l'onglet « Cartes », à tous les pions, jetons et Empereurs de cet archétype qui suivaient l'ancien (marque « ✎ » après l'archétype sous la tuile) ; les pions hors gabarit gardent le leur, et une fiche qui change elle-même le déplacement ou la portée d'un pion prime. Un seul document, `archetypes`, de la collection `paquets` : `{ gabarits: { <archétype>: { deplacement, portee } }, note, modifie_le }` (seulement les archétypes qui changent).

Report, avant celui des cartes : lire la collection `paquets` (`db_list`), puis `node --experimental-strip-types outils/atelier/appliquer.ts --archetypes paquets.json` (le document seul, ou la liste qui le contient). L'outil vérifie chaque notation (refuse tout si l'une est illisible), remplace le gabarit dans `data/archetypes.json`, le déplacement et la portée de chaque pion de `data/cartes/*.json` qui suivait l'ancien gabarit, liste ceux qui le prennent et les hors gabarit laissés tels quels, réécrit le CSV et note `paquets/archetypes` dans `reportees.json`. Le jeu lit les nouveaux gabarits partout (cartes, Équipements qui donnent le gabarit d'un archétype). Ensuite : les tests des cartes touchées (un test qui vérifie un déplacement ou une portée), `npm test`, `npm run atelier` et publier.

## Construire et publier

```bash
npm run atelier
```

Construit `dist-atelier/` : `index.html`, `assets/`, et `cartes.json` (les cartes et les jetons de `data/cartes`, avec la largeur et les mots-clés lus dans `data/effets`, puis les cartes de `data/cartes/recompenses.json` s'il existe). On publie ces fichiers sur l'artefact existant (slug noté dans `docs/feuille-de-route.md`), en mode `replace` pour retirer les anciens `assets/`.

La base de l'artefact déclare six collections (la collection `paquets` porte aussi les documents `en-ligne`, `style-images` et, depuis le 20/12/2026, `archetypes`), `modifs`, `quetes`, `decks`, `lexique`, `paquets` et `avis-illustrations` (depuis le 18/12/2026), toutes lisibles par qui voit la page et modifiables par Julian seul (`{"path":"modifs","read":"view","write":"admin"}`, de même pour les autres), plus la capacité `ui`. Avant de redéclarer les capacités, lire la déclaration en place et la reprendre en entier.

## Reporter les modifications dans le jeu (quand Julian le demande)

1. Lire la collection `modifs` de l'artefact (outil `db_list`), et l'enregistrer en tableau `[{ id, champs, modifie_le }]` dans un fichier (garder `nouvelle` et `genre` pour les cartes créées, et `modifie_le` pour noter le document comme reporté).
2. `node --experimental-strip-types outils/atelier/appliquer.ts modifs.json` : met à jour `data/cartes/*.json` (dont `jetons.json` et `recompenses.json`), ajoute les cartes créées, réécrit `data/toutes-les-cartes.csv` (qui ne contient ni les jetons ni les récompenses), et liste les cartes dont l'effet a changé, les cartes ajoutées à un deck et les jetons renommés.
3. Pour chaque effet changé : revoir la traduction dans `data/effets/<deck>.json`, puis `node outils/verifier-effets.mjs --rapport` et `--empreintes` ; adapter ou compléter le test de la carte dans `tests/cartes/`. Pour chaque carte ajoutée à un deck : écrire sa traduction et son test, et revoir ce qui compte les cartes (224 modèles, 52 par deck, 130 cartes par deck en partie : tests, `CLAUDE.md`, livret des règles). Un jeton créé ne sert au jeu que lorsqu'une carte l'invoque par son `id` dans sa traduction. Une carte Récompense créée demande sa traduction (`data/effets/recompenses.json`) et son test (`tests/cartes/recompenses.test.ts`).
4. `npm test`, `npm run suivi`, commit et push.
5. Reconstruire et republier l'atelier (`npm run atelier`) : les cartes reportées perdent leur étiquette « Modifiée » (voir « Documents déjà reportés »).
6. Rappeler à Julian de reporter les changements dans son tableur, qui reste la source de vérité.

## Documents déjà reportés

Depuis que l'atelier est public, une session de Claude ne peut plus effacer de document de sa base (constaté le 12/12/2026 : la suppression est irréversible, le service la refuse ; ne pas réessayer, ne pas vider les documents à la place). Les documents reportés restent donc dans la collection `modifs`, et c'est le dépôt qui dit lesquels sont déjà dans le jeu :

- `outils/atelier/reportees.json` : `{ "<id>": "<modifie_le>" }`, un couple par document reporté. `appliquer.ts` y note chaque document qu'il applique et saute, à la lecture suivante, un document déjà noté avec la même date.
- `npm run atelier` copie cette liste dans `cartes.json` ; la page ignore un document dont la date est celle de la liste : la carte se lit telle qu'elle est dans le jeu, sans étiquette « Modifiée ». Dès que Julian modifie de nouveau la carte, son document est réécrit avec une nouvelle date et compte de nouveau.
- Conséquence : ne jamais retirer une ligne de `reportees.json` sans raison, sinon l'ancien document réapparaît comme une modification en attente (avec les valeurs d'avant les corrections faites au report).

Julian, lui, peut toujours effacer un document depuis la page (« Revenir à la carte du jeu », « Supprimer cette carte »).
