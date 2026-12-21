# Effets structurés : déclencheurs et briques

Ce document explique comment les effets des cartes sont traduits en données, pour que le moteur les applique sans texte de carte en dur.

- `data/cartes/*.json` : l'export du tableur de Julian. On ne le modifie jamais à la main.
- `data/effets/catalogue.json` : le vocabulaire (déclencheurs, briques, sélecteurs, durées, compteurs). Source de vérité du format.
- `data/effets/<deck>.json` : la traduction des cartes, un objet par carte, indexé par l'`id` de la carte.
- `outils/verifier-effets.mjs` : vérifie que chaque carte est traduite et que la traduction respecte le catalogue ; produit `docs/relecture-effets.md`.

Les traductions sont dans des fichiers séparés de l'export : régénérer `data/cartes/` depuis le tableur ne les efface pas. Si une carte change dans le tableur, l'outil de vérification signale que sa traduction doit être revue (voir « Empreinte » plus bas).

## Forme d'une carte traduite

```json
"khim-tay-geolier": {
  "statut": "traduite",
  "empreinte": "a1b2c3d4",
  "mots_cles": ["Magnétique", "Riposte"],
  "capacites": []
}
```

| Champ | Contenu |
| --- | --- |
| `statut` | `traduite` (sans ambiguïté), `a_relire` (traduite avec une interprétation à valider par Julian), `effet_special` (au moins une capacité demande un gestionnaire dédié). |
| `empreinte` | Empreinte du texte d'effet de l'export au moment de la traduction. Calculée par l'outil (`--empreintes`). |
| `mots_cles` | Mots-clés innés (« Passif : Rayon X. »). |
| `capacites` | Liste des capacités, dans l'ordre du texte. |
| `question` | Obligatoire si `a_relire` : la question pour Julian et l'interprétation retenue en attendant. |

## Capacité

```json
{
  "declencheur": "actif",
  "cout": {"faveurs": {"khim_tay": 2}},
  "effets": [
    {"brique": "invoquer", "quoi": "jeton-araignee", "nombre": 1, "ou": "zone_deploiement"}
  ]
}
```

| Champ | Contenu |
| --- | --- |
| `declencheur` | Un des déclencheurs du catalogue (`jeu`, `arrivee`, `mort`, `debut_tour`, `fin_tour`, `actif`, `aura`, `en_main`, `elimine`, `subit_degats`…). Une carte qui a plusieurs capacités `actif` offre des options : une seule par tour, comme tout actif ; le coût et la condition sont ceux de l'actif choisi. |
| `effets` | Briques appliquées dans l'ordre (« puis » = ordre de la liste). |
| `cout` | Facultatif. `{"dollars": 2}`, `{"faveurs": {"hera": 2}}`, `{"faveurs_x": "filitus"}` (X choisi ; `x_min` et `x_max` le bornent : `{"faveurs_x": "filitus", "x_min": 1, "x_max": 3}` pour « payez 1, 2 ou 3 »), ou `{"effets": [...]}` quand le coût est une action (défausser, sacrifier, s'infliger des dégâts). Le coût est payé en entier avant les effets ; s'il ne peut pas l'être, la capacité ne peut pas être utilisée. |
| `condition` | Facultatif. Condition pour que le déclencheur agisse (voir plus bas). |
| `limite_par_tour` | Facultatif. « Une fois par tour » = 1. |
| `utilisations_par_tour` | Facultatif, pour un `actif` seulement : nombre de fois où cet actif peut servir dans le tour (1 par défaut). « Peut utiliser son actif deux fois par tour » = 2. Voir « Actifs » plus bas. |
| `optionnel` | Facultatif, `true` si le joueur « peut » appliquer l'effet. |

Le coût de pose de la carte (dollars, faveurs) n'est pas ici : il reste dans l'export.

Vocabulaire : depuis le 12/12/2026, les cartes et l'écran disent « PO » (Pièces d'Or) pour les dollars ; l'identifiant `dollars` ne change pas. Les Prières (relances, ressource `reroll`) n'existent plus depuis le 13/12/2026.

## Sélecteur (`cible`, `a`, `b`, `de`, `vers`, `source`)

```json
{"qui": "choix", "objet": "pion", "camp": "allie", "zone": "adjacent", "filtre": {"type": "Corrompu"}}
```

| Champ | Valeurs |
| --- | --- |
| `qui` | `soi` (ce pion ou ce bâtiment), `choix` (le joueur choisit), `tous`, `aleatoire`, `evenement` (l'objet de l'événement déclencheur : le pion mort, la cible éliminée…), `cible_attaque` (la cible de l'attaque en cours), `cible_precedente` (la cible de la brique précédente de la même capacité, coût compris). |
| `objet` | `pion` (jetons et pions bâtiments compris, Empereurs exclus, voir G3), `empereur`, `faux_empereur` (connu de son seul propriétaire), `pion_ou_empereur`, `batiment` (rangée de bâtiments), `batiment_ou_pion_batiment`, `case`, `piege`, `jeton`. |
| `camp` | `allie`, `adverse`, `tous`. |
| `zone` | `plateau` (par défaut), `portee` (la portée de ce pion), `adjacent` (4 cases en croix), `adjacent_8`, `ligne_droite` et `distance` (avec `distance`), `colonne_batiment`, `zone_deploiement`, `moitie_alliee`, `hors_deploiement`, `case_de_soi`. |
| `nombre` | Par défaut 1 (sauf `qui: tous`). |
| `adjacente_a` | Un autre sélecteur : seulement les cases ou pions adjacents à ce qu'il désigne (par exemple les 4 cases autour d'un pion adverse choisi). |
| `autour_de` | Comme `adjacente_a`, mais sur les 8 cases qui entourent ce que l'autre sélecteur désigne (Mélène : les pions et Empereurs adverses autour de vos Arbres). |
| `filtre` | `type`, `sans_type`, `sauf_soi`, `sauf_empereurs`, `sauf_cible_precedente`, `jeton` (id), `infectee`, `vide`, `pas_pion_batiment`, `categorie`, `cout_max`, `rarete_de_soi`, `meme_rarete_que`. |

Un sélecteur peut se réduire à `"soi"`.

## Emplacements et cartes visées

- Les paramètres `ou` et `destination` prennent un sélecteur de case ou un emplacement nommé : `zone_deploiement`, `colonne_batiment`, `moitie_alliee`, `hors_deploiement`, `case_de_soi`, `case_de_la_cible`, `case_au_debut_du_tour`, `adjacent_soi`, `adjacente_a_pion_adverse`, `cases_infectees`, `rangee_3`, `main`, `pose_gratuite`, et `premieres_rangees` : les cases libres des premières rangées du camp, là où se posent les pions bâtiments (4 rangées, option `rangeesPionsBatiments`), pour invoquer un jeton « Pion bâtiment » (Arbre, Muraille) quand la carte ne dit pas « zone de déploiement ».
- Le paramètre `cartes` de `modifier_cout` prend `main`, `cette_carte`, `toutes`, `deck_choisi`, `carte_piochee` ou `{"deck": "khim_tay"}`.

Pour le joueur concerné par une brique de cartes (`joueur`) : `soi`, `adversaire`, `tous`.

## Valeurs

Une valeur (`valeur`, `atk`, `pv`, `nombre`, `cases`…) est :

- un entier ;
- `"complet"` (soin total) ou `"gratuit"` (coût 0) quand la brique l'accepte ;
- un compteur : `{"compteur": "cases_infectees", "max": 8}`, avec `facteur` et `plus` facultatifs. Compteurs : voir `catalogue.json` (`niveau_batiment` pour la production 1 / 2 / 3, `x_choisi` pour un X payé, etc.) ;
- un tirage : `{"hasard": [1, 2]}` donne un entier entre les deux bornes comprises, tiré avec le générateur à graine de la partie (« gagnez 1 ou 2 faveurs au hasard »). À ne pas mettre dans une aura ni dans une capacité `en_main` : ces capacités sont relues en continu et la valeur changerait à chaque lecture.

## Durées

`ce_tour`, `jusqu_a_votre_prochain_tour`, `fin_de_votre_prochain_tour`, `fin_de_son_prochain_tour`, `prochain_tour_adverse`, `tant_que_en_jeu`, `partie`, ou un objet `{"tours_adverses": 2}`, `{"tours": 2}`. Sans durée, l'effet est permanent.

## Conditions

Clés possibles : `objet` (l'objet de l'événement : `pion`, `batiment`…), `sur_case_infectee`, `x_min`, `atk_min`, `pv_min`, `cible_zone` (par exemple `adjacent`), `deja_acquis`, `cible_precedente_morte` (sur la brique `infecter`), `tours_depuis_arrivee_min`, `faux_empereur_mort`. Ajoutées le 15/12/2026 :

- Sur une aura : `faux_empereur_elimine` (Kysös : un Faux-Empereur de son joueur a été éliminé pendant la partie), `autre_allie_stats_min` (`{"atk": 5, "pv": 5}`, Pousse de Golem : un autre pion allié, pas un Empereur ni un pion du même modèle, a au moins ces ATK et PV ; ATK et PV du moment, sans les auras). Une aura dont la condition n'est pas remplie ne s'applique pas.
- Sur `en_main` (réduction de coût) : `empereur_blesse_ce_tour` (Sangsue géante : un Empereur de ce joueur a subi plus de 0 dégât pendant ce tour).
- Sur `allie_soigne` : `autre_pion_allie` (Colette du bois : ni le pion lui-même, ni un Empereur).
- Sur `piege_declenche` : `piege` (type de piège, par exemple `bombe`). Le déclencheur ne vaut que pour un piège de son joueur déclenché par un pion adverse (Homme de science, réponse de Julian du 17/12/2026 ; la condition `pion_adverse`, qui comptait les pièges de l'adversaire, est retirée).

## Mécaniques communes

Ajoutées le 12/12/2026 pour les cartes modifiées par Julian. Chacune a ses tests dans `tests/mecaniques-communes.test.ts`.

### Attaque en L

Une portée `L` (comme le déplacement du cavalier) vise les pions adverses situés à un saut de cavalier, par-dessus les pions : il n'y a pas de ligne de tir, donc ni pion interposé ni Muraille ne la gêne. Rien à écrire dans la traduction : le moteur lit la portée de la carte. Riposte et Explosif s'appliquent comme pour toute attaque. « À sa portée » (`zone: "portee"`) désigne alors les 8 cases du saut. Depuis la règle des bâtiments à portée (12/12/2026, option `batimentsAPortee`), un saut en L qui aboutit dans la rangée de bâtiments adverse permet d'attaquer le bâtiment de cette colonne ; un bonus de portée ne change pas une portée en L.

### Jetons

`data/cartes/jetons.json` donne à chaque jeton ses `mots_cles` innés : le pion invoqué les reçoit (brique `invoquer` et bac à sable). Le champ `"tir_allie_par_dessus": true` (jeton Muraille) laisse les pions de son propriétaire tirer par-dessus ce jeton, comme avec Rayon X ; il arrête toujours la ligne de tir adverse et tous les déplacements. Réduit au silence, le jeton perd cette propriété.

### Déclencheurs `fin_tour` et `subit_degats`

- `fin_tour` : à la fin du tour du propriétaire (pion ou bâtiment), quand il déclare la fin du tour. Les capacités se résolvent pendant que c'est encore son tour, avant la défausse et avant que les effets « ce tour » ne tombent ; un choix à faire suspend la fin du tour.
- `subit_degats` : chaque fois que le pion, l'Empereur ou le bâtiment subit des dégâts supérieurs à 0 (attaque, Riposte, effet, piège, case infectée), même s'il en meurt. Des dégâts annulés (Bouclier, immunité) ne déclenchent rien. L'auteur des dégâts, quand c'est un pion, est l'objet de l'événement (`"qui": "evenement"`). Le déclencheur vaut aussi pour une capacité donnée par `donner_capacite` (« chaque fois qu'il subit des dégâts, piochez une carte »).

### Hasard

- `gagner` des faveurs : `"deck": "aleatoire"` tire chaque faveur séparément ; `"deck": "aleatoire_unique"` tire un seul deck pour toute la valeur ; `"sauf_decks": ["filitus"]` retire des decks du tirage.
- `piocher` et `chercher` : `"deck": "aleatoire"` tire le deck (pour chaque carte piochée) parmi ceux où le joueur a le droit de piocher.
- Valeur tirée : `{"hasard": [min, max]}`, voir « Valeurs ».

### Bonus de portée et de déplacement

`modifier_stats` accepte `portee` comme `deplacement` : permanent sans `duree`, temporaire avec, continu en aura, sur un pion ou un Empereur. Un bonus ne change rien à un saut en L, ni à un pion immobile ou sans portée.

### Actifs

- `utilisations_par_tour` (champ de la capacité) : l'actif sert ce nombre de fois dans le tour. La limite « un actif de pion (ou de bâtiment) par tour » compte les pions et les bâtiments qui ont servi, pas les utilisations : la deuxième utilisation du même pion n'y compte pas, comme un actif rejoué par `declencher_actif`.
- Deux capacités `actif` sur une carte : le joueur choisit l'une des deux (action `activer`, champ `capacite` : rang de l'actif parmi les actifs de la carte, 0 par défaut), une seule par tour ; le coût et la condition sont ceux de l'actif choisi.
- Coût : `raisonNePeutPasActiver` refuse aussi un actif dont le coût ne peut pas être payé (« Ressources insuffisantes. »). L'interface s'en sert pour le halo des pions et des bâtiments : il ne signale qu'un actif utilisable maintenant.
- Aura `limite_actifs` : `{"brique": "limite_actifs", "batiments": 3}` (ou `pions`) porte la limite du propriétaire à ce nombre ; chaque bâtiment reste limité à ses propres utilisations.

### Poses en plusieurs temps

Un effet qui pose plusieurs pions, jetons ou pièges demande toutes les cases avant d'en poser un seul (`choisirCases` de `src/moteur/effets.ts`). Chaque question porte, dans `decision.poses`, les cases déjà choisies et ce qui y arrivera (`{ case, modele }` ; `modele` est l'`id` d'une carte ou d'un jeton, ou `piege`) : ces cases ne sont plus proposées, et l'interface y dessine un jeton provisoire. Une suite d'invocations d'une même brique (`invoquerCartes`, La compagnie de la Rose Ardente) rappelle de la même façon les pions des invocations précédentes.

### Déplacements

- `limite_deplacements` : `{"brique": "limite_deplacements", "valeur": 6}` porte à 6 le nombre de pions que le joueur peut déplacer, ce tour par défaut (`duree`), ou tant que la carte est en jeu si la brique est dans une aura. Elle ne fait que relever la règle.
- `agir_de_nouveau` : `{"brique": "agir_de_nouveau", "cible": …, "deplacement": true, "attaque": true}` donne ce tour un déplacement et/ou une attaque de plus (un nombre est accepté). Le déplacement gagné sert quand le pion n'a plus son déplacement normal (il s'est déjà déplacé, il a déjà attaqué, ou la limite du tour est atteinte) et ne compte pas dans la limite de pions déplacés. Donné avant que le pion ait bougé, il lui permet deux déplacements.

### Prise de contrôle, copie d'actif, mot-clé manquant (deck Khim Tay)

Ajoutées le 12/12/2026 avec la retraduction du deck Khim Tay ; testées dans `tests/cartes/khim-tay-rares-epiques.test.ts`.

- `prendre_controle` (Possession) : `{"brique": "prendre_controle", "cible": {"qui": "choix", "objet": "pion", "camp": "adverse"}}`. Le pion change de propriétaire, sans durée. Il reste sur sa case et garde son état (PV, bonus, mots-clés, effets en cours) ; il peut se déplacer, attaquer et utiliser son actif dès ce tour, comme un pion qui vient d'être posé. Tout ce qui lit le propriétaire suit : ses auras et ses passifs profitent à celui qui le contrôle, les comptages et les sélecteurs « allié » et « adverse » le rangent dans son nouveau camp, et à sa mort sa carte va au cimetière de celui qui le contrôle. Un Empereur ne peut pas être pris, même si le sélecteur le permet. La vue de chaque joueur montre le pion à son nouveau propriétaire. L'événement émis est un `modificateur` de genre `prise_de_controle`.
- `declencher_actif` avec `"comme_soi": true` (Cité des corbeaux) : l'actif visé est copié au lieu d'être rejoué par son propriétaire. Il se résout comme si la source de la brique l'avait : son propriétaire choisit et reçoit les effets, « sa colonne » et « son niveau » sont ceux de la source, et avec `"payer_cout": true` c'est lui qui paie le coût de l'actif copié. La cible ne perd rien : son actif reste utilisable. Seuls les actifs que le joueur peut payer sont proposés ; un actif qui copie lui-même un actif ne se copie pas (deux Cités face à face). Si la cible a plusieurs actifs, le joueur choisit lequel.
- `mot_cle_aleatoire` avec `"parmi_absents": true` (Âpreté) : pas de d12 ; le mot-clé est tiré parmi ceux des 12 que le pion n'a pas en ce moment, et il est permanent. Si le pion les a tous, l'effet n'a pas de cible (un actif est alors refusé).
- `retirer_capacites` sans `duree` (Privation) : le pion est réduit au silence pour de bon. Tant qu'il l'est, il n'a aucun passif, aucun actif ni aucun mot-clé, y compris ceux qu'une autre carte lui donnerait ensuite. Les capacités copiées par `copier_capacites` (Kalvan) sont devenues les siennes : il les perd aussi. Une capacité donnée par `donner_capacite` (effet d'une autre carte posé sur lui) reste.
- `eliminer` et `detruire_batiment` : l'élimination est créditée à la source de l'effet. Si c'est un pion (actif, passif), ses capacités « quand il élimine » se déclenchent ; si c'est un sort ou un bâtiment, aucun pion n'est crédité, même s'il avait blessé la cible plus tôt.

### Ajouts du deck Héra

Ajoutés le 12/12/2026 avec la retraduction du deck Héra ; testés dans `tests/cartes/hera-communes.test.ts` et `tests/cartes/hera-rares-epiques.test.ts`.

- `avancer` : `"immobiles": true` fait aussi avancer les pions immobiles, pions bâtiments compris (Marionnettes de chair) ; `"vers": "cible_attaque"` fait avancer vers la cible de l'attaque au lieu du camp adverse, ou vers la case qu'elle occupait si elle en est morte (Traqueur de la meute, dans une capacité `apres_attaque`). Le pion s'arrête au premier obstacle ; les cases traversées comptent comme des cases où il entre. `"degats_poussee": true` (Grande marée, Ödos, 14/12/2026) : un pion bloqué subit les dégâts de la poussée bloquée (option `degatsPoussee`), et le pion qui l'arrête 1 de moins, comme pour `repousser`.
- `infecter` : `"condition": {"cible_precedente_morte": true}` n'infecte que si la cible de la brique précédente a été éliminée (Saignée : « s'il meurt, sa case devient infectée »). Avec `"cases": {"qui": "cible_precedente", "objet": "case"}`, c'est la case qu'elle occupait.
- Compteurs `pions_allies` (vos pions en jeu, jetons et pions bâtiments compris, Empereurs exclus : Framansia) et `pions_cimetieres` (cartes de pion des deux cimetières : Cauchemar).
- `"qui": "aleatoire"` est un tirage, pas un ciblage : Camouflage n'en protège pas (Rosariel - l'enfant maudit). S'il n'y a personne à tirer, un sort ou un actif qui n'a encore rien fait est refusé, comme pour un choix sans cible.
- Tirages et choix : quand un effet tire au sort puis demande un choix (une case, une cible), la réponse fait rejouer la brique depuis son début ; tout tirage fait avant le choix passe donc par `tirerUneFois` (le résultat est gardé avec les réponses) : pion tiré du cimetière (`invoquer_du_cimetiere` avec `"choix": "aleatoire"` : Saa Vie, Crypte de la Cité Éternelle, Résurrection), cibles `"qui": "aleatoire"`, valeur `{"hasard": [min, max]}`. Avant le 12/12/2026, Saa Vie annonçait un pion et pouvait en invoquer un autre (trouvé par les parties simulées).
- `chercher` avec `"deck": "aleatoire"` et `"destination": "pose_gratuite"` : le deck est tiré une seule fois, avant le choix de la case (Portail de Rasdanar) ; sans case de déploiement libre, l'actif est refusé avant d'être payé.

### Ajouts du deck Filitus

Ajoutés le 12/12/2026 avec la retraduction du deck Filitus ; testés dans `tests/cartes/filitus-communes.test.ts` et `tests/cartes/filitus-rares-epiques.test.ts`.

- Déclencheur `allie_renforce` (Colette du bois) : un autre pion allié, pas un Empereur, reçoit un bonus d'ATK ou de PV, c'est-à-dire une brique `modifier_stats` positive, permanente ou temporaire, ou `multiplier_stats`. Ni un soin ni une aura ne comptent (réponse de Julian du 12/12/2026). Il se déclenche une fois par bonus reçu, même si le bonus donne ATK et PV. Le bonus qu'un pion gagne par ce déclencheur ne le relance pas (deux Colette ne se répondent pas sans fin). Le pion renforcé est l'objet de l'événement (`"qui": "evenement"`).
- Sélecteur `autour_de` : `{"qui": "tous", "objet": "pion_ou_empereur", "camp": "adverse", "autour_de": {"qui": "tous", "objet": "pion", "camp": "allie", "filtre": {"jeton": "jeton-arbre-gardien"}}}` désigne les pions et Empereurs adverses situés sur les 8 cases autour de vos Arbres (Mélène). Un pion voisin de plusieurs Arbres n'est désigné qu'une fois.
- `invoquer` avec `"neuf": true` et un sélecteur de jetons dans `quoi` (Sanctuaire inviolable : « doublez vos jetons ») : pour chaque jeton désigné, `nombre` jetons neufs du même modèle (statistiques de base et mots-clés de `jetons.json`, pas une copie), chacun sur une case libre de `ou`, au choix du joueur. S'il manque de la place, il en pose autant que possible ; sans jeton ou sans case libre, le sort est refusé avant d'être payé.
- `modifier_cout` avec `"monnaie": "dollars"` hors d'une aura (Inflation) : la hausse en dollars vaut aussi pour un effet joué avec une durée (`"joueur": "adversaire"`, `"duree": "jusqu_a_votre_prochain_tour"`), sur toutes les cartes du joueur visé, bâtiments et universelles compris. Elle s'ajoute aux hausses des auras (Erik De Fontaine).
- Coût en effets avec un choix (Mer des Hommes) : `"cout": {"effets": [{"brique": "defausser", "joueur": "soi", "nombre": 1, "choix": "proprietaire"}]}` ; sans carte en main, l'actif est refusé.
- Aura `zone_deploiement` avec `"cases": "adjacent_soi"` (L'Humanité, comme Le Sinathesïa) : les 4 cases en croix autour du pion sont des cases de pose pour son propriétaire, et suivent le pion quand il se déplace.

### Ajouts du deck Renanda

Ajoutés le 12/12/2026 avec la retraduction du deck Renanda ; testés dans `tests/cartes/renanda-communes.test.ts` et `tests/cartes/renanda-rares-epiques.test.ts`.

- Sélecteur `"qui": "premier"` (Bateau pirate) : `{"qui": "premier", "objet": "pion", "camp": "adverse", "zone": "colonne_batiment"}` désigne, parmi les candidats, le plus proche de la source ; pour un bâtiment, la distance se compte depuis sa rangée de bâtiments. Ce n'est pas un ciblage : Camouflage n'en protège pas. Sans candidat, un actif qui n'a encore rien fait est refusé.
- Sélecteur `"qui": "double"` (Leopold De Ponce) : l'autre pion de la paire créée par `invoquer_double` (le vrai désigne le faux, et le faux le vrai). Sans double en jeu, il ne désigne rien.
- Emplacement `oppose_a_la_cible` (Le pirate aux fleurs) : dans une capacité `apres_attaque`, la case symétrique de la source par rapport au pion qu'elle vient d'attaquer (juste derrière lui, dans le prolongement, diagonale comprise). La case que la cible occupait au moment du coup sert si elle en est morte ; rien après l'attaque d'un bâtiment de la rangée. Avec `teleporter`, le pion n'y va que si elle est libre et sur le plateau.
- Condition `"derniere_rangee": true` (Ymrid), sur le déclencheur `entre_sur_case` : la case où le pion entre est sur la dernière rangée du plateau, vue de son propriétaire (rangée 8), quel que soit le déplacement qui l'y amène. Avec `"max_cumul"` égal au bonus, le gain n'a lieu qu'une fois.
- `defausser` avec `"nombre": "tout"` (Nouveau départ) : une main vide n'empêche plus de jouer la carte.
- `voler` (Port des bandits) : `{"brique": "voler", "ressource": "dollars", "valeur": 1}`. L'adversaire perd jusqu'à `valeur` dollars, le joueur les gagne (événement `gain` pour le joueur). Si l'adversaire n'a aucun dollar, un actif qui n'a encore rien fait est refusé.
- `victoire` (Désespoir) : `{"brique": "victoire"}`. Le propriétaire de la carte gagne la partie aussitôt (événement `fin_partie`). Sur le déclencheur `debut_tour`, elle n'a lieu que si le pion est encore en jeu au début du tour de son propriétaire, et pas s'il a été réduit au silence.
- `inverser_stats` (Inversement) : `{"brique": "inverser_stats", "cible": {...}}`. L'ATK et les PV actuels de la cible (bonus en cours compris) changent de place, sans durée ; ses PV maximum deviennent ses nouveaux PV. Un pion à 0 PV est éliminé.
- `retour_en_main` (Poison) : `{"brique": "retour_en_main", "si_cible": "empereur"}`, après la brique qui cible. Si cette brique a visé un Empereur (ou toujours, sans `si_cible`), le sort joué, déjà au cimetière, revient dans la main de son joueur à la fin du tour, avant la défausse au-delà de la limite de main (événement `carte_reprise`). Une fois par lancer, même si le sort est joué deux fois (Rouage sacré).
- `invoquer` avec une liste d'`id` de cartes de pions dans `quoi` (La compagnie de la Rose Ardente, carte Récompense) : `{"brique": "invoquer", "quoi": ["renanda-saboteuse", "khim-tay-colosse-de-l-oracle"], "nombre": 1, "ou": "zone_deploiement"}`. Un pion neuf de chaque carte, dans l'ordre de la liste, chacun sur une case libre au choix ; s'il manque des cases, les premiers de la liste arrivent. Ces pions ne sont pas des cartes (éliminés, ils disparaissent comme des jetons) ; leurs effets « à son arrivée » se déclenchent. La brique renvoie les pions invoqués : `{"qui": "cible_precedente"}` les désigne dans la brique suivante (« ils gagnent +3 ATK et +3 PV »).
- `invoquer_double` (Leopold De Ponce) : `{"brique": "invoquer_double", "ou": "zone_deploiement"}`, sur le déclencheur `arrivee`. Un faux exemplaire du pion (statistiques de la carte) arrive sur une case libre au choix, puis le joueur désigne en secret la case du vrai (choix `secret` : l'adversaire ne voit ni la question ni la réponse). Les deux pions portent `double` (l'uid de l'autre) ; le faux porte `leurre`, le vrai garde la carte. Le faux se déplace, attaque et utilise l'actif comme le vrai ; il disparaît aux premiers dégâts réellement subis (un Bouclier qui les annule le sauve) et si le vrai meurt ou quitte le plateau ; ce n'est pas une carte. Vue filtrée (`vue.ts`) : tant que les deux sont en jeu, l'adversaire et les spectateurs reçoivent pour les deux pions `leurre: "inconnu"` et `carte: null` ; ni l'ordre des pions ni leurs uid ne dépendent du choix.
- Aura `degats_continus` (Piston de mort) : `{"brique": "degats_continus", "cible": {"qui": "tous", "objet": "pion", "camp": "adverse", "zone": "adjacent"}, "valeur": 30}`. Les pions désignés subissent ces dégâts dès qu'ils s'y trouvent et tant qu'ils y restent : le moteur le vérifie après chaque action et chaque brique (pose du porteur, déplacement, pose, déplacement forcé), une instance à la fois, répétée tant qu'elle a un effet (un Bouclier absorbe la première, la suivante s'applique). Blindé et les immunités s'appliquent ; un pion immunisé n'est pas touché.
- Double attaque avec `deplacement_special` `apres_attaque` (Arquebusier de la Baie) : le déplacement d'une case après une attaque n'empêche plus la seconde attaque (attaquer, se déplacer d'une case, attaquer) ; il reste limité à une fois par tour.
- L'ancien effet de la carte `renanda-rail` (un rail où les pions glissent) n'existe plus : son gestionnaire `special` est retiré. Le reste de la mécanique (`Etat.rails`, `destinationsRail` dans `partie.ts`, `Vue.rails`, l'événement `rail_pose`, l'affichage de l'interface) est encore dans le code, sans carte qui s'en serve.

### Ajouts du 15/12/2026

Ajoutés avec le report de l'atelier du 15/12/2026 (Julian : 147 cartes modifiées ou créées) ; testés dans `tests/mecaniques-communes.test.ts` (section « mécaniques du 15/12/2026 ») et dans les tests des cartes.

- `cendrer` (Ciel cendré) : `{"brique": "cendrer", "cases": {"qui": "choix", "objet": "case", "nombre": 3}, "duree": "jusqu_a_votre_prochain_tour"}`. Les cases désignées, dans la moitié du plateau de son joueur seulement, deviennent cendrées (`Etat.casesCendrees`, avec le joueur et, s'il y a une durée, le tour où elles se dissipent, au début de son prochain tour). Un pion de ce joueur sur une case qu'il a cendrée est caché à l'adversaire (`cacheA` de `derive.ts`) : il ne peut être ciblé ni par les sorts ni par les actifs adverses (comme Camouflage ; les attaques l'atteignent), et la vue de l'adversaire le remplace par un « Pion caché » (`modele: "?"`, ni statistiques, ni mots-clés, ni carte, ni Empereur : `cache: true`). Une case déjà cendrée par ce joueur n'est plus proposée. `{"qui": "soi", "objet": "case", "zone": "case_de_soi"}` vise la case du porteur, même à sa mort (Soldat des cendres). Événement `cendre` (`dissipe: true` quand elle se dissipe).
- `fleurir` (case fleurie) : `{"brique": "fleurir", "cases": {...}}`. Toute case, jusqu'à la fin de la partie (`Etat.casesFleuries`). Un pion qui y entre, ou qui y commence le tour de son joueur, se soigne (valeur `soin` de `data/lexique.json`, entrée `case-fleurie`). Événement `floraison`.
- Cases au début du tour (option `casesAuDebutDuTour`) : au début du tour d'un joueur, chacun de ses pions non Corrompus sur une case infectée subit les dégâts de la case, et chacun sur une case fleurie se soigne. Option `infectionEmpecheSoins` : un pion non Corrompu sur une case infectée ne peut être ni soigné ni gagner de PV (`modifier_stats` lui donne l'ATK, pas les PV) ; `soinsBloques` de `derive.ts`. Les parties sauvegardées avant n'ont aucune des deux options.
- `transformer` (Marche de la forêt) : `{"brique": "transformer", "cible": {...}, "en": "jeton-dryade"}`. Le pion devient un jeton neuf du modèle `en` sur sa case, sans mourir (ni « à sa mort », ni cimetière) ; il garde son uid, ses effets temporaires et son état du tour. Événement `transformation`.
- `compter` et compteur `compte_soi` (Prototype n° 14) : `{"brique": "compter", "valeur": 1}` ajoute à un compteur porté par le pion source (`Pion.compte`), relu par `{"compteur": "compte_soi"}`.
- Aura `degats_poussee_contre` (Gouffre de la mer) : `{"brique": "degats_poussee_contre", "valeur": 30}`. Un pion repoussé qui bute contre le porteur (poussée bloquée) subit `valeur` dégâts au lieu des dégâts ordinaires ; le porteur subit les siens comme d'habitude.
- Aura `sans_faux_empereur` (Eraserias, Créateur de monde), sur une carte Empereur : son joueur n'a pas de Faux-Empereur. L'action `placer_empereurs` ne demande alors que `vrai` (`faux` facultatif, ignoré) ; `sansFauxEmpereur` de `effets.ts`.
- Emplacement `case_debut_tour_cible` (Filia Arfirus, ex-Oracle mécanique), avec `teleporter` : la case que le pion occupait au début du dernier tour de son joueur (`Pion.caseDebutTour`), si elle est libre (réponse de Julian du 17/12/2026 ; jusque-là `case_precedente`, la case d'avant son dernier changement de case, retiré).
- `invoquer` avec `"ou": "case_de_la_cible"` après un coût `sacrifier` (L'ensorceleuse) : la case du pion sacrifié. Sur un déclencheur `elimine` (Bourreau) : la case de la victime.
- `infliger` avec `"zone_autour": {"zone": "adjacent", "objet": "pion"}` (Surchauffe) : la zone épargne les Empereurs.
- `modifier_cout` avec `"valeur": "gratuit"` sur `en_main` (Sangsue géante) : la carte coûte 0, PO et faveurs.
- Production d'un bâtiment à deux divinités (« 1 / 2 / 3 faveurs Khim Tay et 1 / 2 / 3 faveurs Filitus ») : une brique `gagner` par divinité dans la même capacité `debut_tour` ; chaque divinité reçoit toute la production, sans choix (`production.chacun` dans `cartes.ts`). Une seule brique avec une liste de decks reste un choix (Agiastiada).
- Jetons à effet écrit (Zal'Dry, Tombe) : leur texte est dans le champ `effet` de `data/cartes/jetons.json`, leur traduction dans `data/effets/jetons.json` (vérifiée comme une carte ; un jeton sans `effet` n'a pas besoin de traduction).
- Usurpation (`hera-usurpation`, effet spécial) : une copie d'un de vos Empereurs (son état actuel) sur votre zone de déploiement, puis un choix secret, parmi vos Empereurs copie comprise, de celui qui est le vrai ; Vérité ne vaut plus.
- Homme de fer (`renanda-grenouille-mecanique`, effet spécial) : après avoir attaqué un pion, il le téléporte sur la case symétrique de l'autre côté de lui ; case occupée par un pion déplaçable : les deux échangent leurs places ; case hors du plateau ou détruite : la cible échange sa place avec l'Homme de fer.

### Ajouts du 16/12/2026

Ajoutés avec le report de l'atelier du 16/12/2026 (Julian : 139 documents, pions unifiés par archétype) ; testés dans les tests des cartes (`tests/cartes/modifications-16-12.test.ts` et les fichiers de chaque deck).

- Mot-clé `Hâte` : après chacune de ses attaques, le pion gagne un déplacement de plus (`Pion.deplacementsBonus`, `hate` de `partie.ts`), qui ne compte pas dans la limite de pions déplacés. Il remplace « peut se déplacer après avoir attaqué » (Danseuse mécanique, Canon de guerre, Sieg Korvin).
- Aura `tir_allie_par_dessus` (Voile noire) : `{"brique": "tir_allie_par_dessus", "bonus": 2}`. Les pions de son propriétaire tirent par-dessus le porteur, comme par-dessus le jeton Muraille ; `bonus` : dégâts en plus d'une attaque alliée qui passe à travers lui (`bonusTirAllie` de `geometrie.ts`, appliqué par `bonusTraversee` de `combat.ts`).
- Aura `traversable_allies` (Rempart, Muraille) : les pions de son propriétaire traversent le porteur pendant leur déplacement, sans pouvoir s'y arrêter (`laissePasserAllies` de `geometrie.ts`). Il arrête toujours les pions adverses.
- Aura `bonus_traverse` (Sœur sombre, avec Rayon X) : `{"brique": "bonus_traverse", "valeur": 1}`. L'attaque du porteur inflige `valeur` dégâts en plus par pion ou Empereur qu'elle traverse avant sa cible, alliés compris (`pionsTraverses` de `geometrie.ts`).
- Jeton large : un jeton dont la traduction porte l'aura `largeur` (jeton Muraille, 2 cases) est invoqué sur `ModeleJeton.largeur` cases ; la brique `invoquer` ne propose que les cases où il tient en entier, sans chevaucher les autres jetons de la même invocation (`choisirCasesLarges` d'`effets.ts`). Le bac à sable fait de même.
- Brique `defausser` quand chaque joueur choisit (Neona Raxh) : tous les choix sont faits avant de retirer une carte. L'effet étant repris depuis le début à chaque réponse, une main déjà réduite faussait les réponses suivantes (bug corrigé le 16/12/2026 : la défausse de l'adversaire vidait la main du joueur). Un joueur sans carte ne défausse rien ; l'effet n'est refusé que si personne ne peut défausser.
- Déclencheur `pion_sacrifie` (Tribut interdite, second report du 16/12/2026) : quand un pion meurt sacrifié par la brique `sacrifier`, déclenché pour chaque pion du joueur qui l'a sacrifié (`Pion.sacrifiePar` ; réponse de Julian : « seulement tes sacrifices ») ; le sacrifice d'un Empereur ne compte pas. Un pion éliminé par une attaque, des dégâts ou une élimination n'est pas sacrifié.
- Aura `attaque_allies` (Fidèle d'Héra, réponse de Julian du 16/12/2026 : « il peut attaquer aussi les pions alliés ») : les attaques du porteur peuvent viser les autres pions alliés, pas les Empereurs, et les blessent comme un pion adverse (Riposte comprise ; `attaquable` de `geometrie.ts`). L'IA des simulations et l'Ordinateur ne s'en servent pas (`blesseUnAllie`).

### Ajouts du 16/12/2026 (quatrième report)

Ajoutés avec le report de l'atelier du 16/12/2026 au soir (43 documents et la règle de Voyance) ; testés dans `tests/cartes/modifications-16-12-4.test.ts` et les fichiers de chaque deck.

- Option `camp` de `bonus_traverse` : `"allie"` (Sœur des feuilles) ne compte que les pions et Empereurs alliés traversés, `"adverse"` (Sœur sombre) que les adverses ; sans elle, tous (`bonusTraversee` de `combat.ts`).
- Aura `bonus_traversant` (Porte verte) : `{"brique": "bonus_traversant", "atk": 1, "pv": 1}`. Chaque fois qu'un pion allié traverse le porteur pendant son déplacement (avec `traversable_allies`), il gagne `atk` ATK et `pv` PV, définitivement, une fois par traversée (`bonusTraversant` de `partie.ts`) ; pas de PV sur une case infectée.
- Aura `sans_fatigue` (Empereur Khim Tay) : son propriétaire ne subit pas la fatigue quand son deck est vide (`debutTourDeck` de `partie.ts`).
- Option `echanger_bloque` d'`avancer` (Marionnettes) : un pion qui avance et bute sur un pion d'une case échange sa place avec lui, puis continue d'avancer. Pas d'échange avec un Empereur, un pion large, un pion adverse Ancré ou un pion immunisé contre les déplacements forcés : le pion s'arrête devant.
- Option de règle `voyanceCimetiere` (règle de Voyance écrite par Julian le 16/12/2026) : Voyance ne joue qu'à la pioche du tour, et les cartes regardées et non gardées vont au cimetière (événement `defausse`, `depuis: 'deck'`) au lieu de passer sous le deck ; une carte piochée par un effet est prise sur le dessus, sans Voyance (`piocherConstruit` d'`effets.ts`). Les parties sauvegardées avant, sans l'option, gardent l'ancienne règle.

### Ajouts du 16/12/2026 (cinquième report)

Ajoutés avec le cinquième report de l'atelier du 16/12/2026 (19 documents) ; testés dans les fichiers de chaque deck.

- `modifier_cout` avec `"monnaie": "faveurs"` en aura (Erik De Fontaine : « les cartes de votre adversaire coûtent 1 faveur de plus ») : seules les cartes qui coûtent des faveurs sont touchées, sur la première divinité de leur coût ; une carte payée seulement en PO ne coûte rien de plus (`reductionsPermanentes` d'`effets.ts`). Sans `monnaie`, une hausse touche encore la première faveur du coût, ou les PO d'une carte qui n'en coûte pas.
- `au_choix` dans un sort (Forêt : « invoquez 2 jetons Arbre, ou transformez 2 de vos jetons Arbre en jetons Dryade ») : le joueur choisit l'option en jouant le sort, puis ses briques s'appliquent.
- Jeton Tombe : pion bâtiment (types « Pion bâtiment », « Fixe »), invoqué avec `"ou": "premieres_rangees"` ; au début du prochain tour de son joueur, `invoquer_du_cimetiere` avec `"filtre": {"categorie": "Pion", "deck": "khim_tay"}` et `"choix": "aleatoire"`. Le `deck` d'un filtre de carte s'écrit comme dans le moteur (`khim_tay`, pas « Khim Tay »).

### Ajouts du 16/12/2026 (septième report)

Ajoutés avec le septième report de l'atelier du 16/12/2026 (54 documents) et la demande de Julian du même soir ; testés dans `tests/cartes/modifications-16-12-7.test.ts`, `tests/mecaniques-communes.test.ts` et les fichiers de chaque deck.

- « Ressuscitez » (lexique, effet `ressuscite`) : un pion invoqué depuis le cimetière par `invoquer_du_cimetiere` (Saa Vie, Tombe…) porte `ressuscite: true` ; à sa mort, il est exilé (événement d'élimination avec `exil: true`) au lieu d'aller au cimetière. Un pion joué depuis la main va toujours au cimetière.
- Condition `ressuscite` (vrai ou faux) : le porteur est un pion ressuscité (Spectre du Vaal, 6/6 quand il est ressuscité).
- Condition `tour_min` : la manche affichée (`tourAffiche`) est au moins N (Eraserias se transforme à la manche 15).
- Brique `transformer_empereur` `{"en": id}` : l'Empereur (vrai ou faux) prend le modèle de la carte `en` (déplacement, portée, mots-clés, types, capacités) ; il garde ses PV, ses effets et son état du tour ; ce n'est pas une mort ; événement `transformation`. Eraserias - Créateur de monde devient Eraserias - Destructeur de planète (carte Récompense, `recompense-eraserias-destructeur-de-planete`).
- Aura `atk_egale_pv` : l'ATK du porteur est égale à ses PV, plus ses bonus d'ATK (`derive.ts`).
- Condition `deck_vide` : le deck du porteur est vide (Khim Tay - la Vie et la Mort : +5 ATK et +5 déplacement).
- Aura `bonus_degats` avec `"pour": "allies"` (et `"colonne": true`) : le bonus vaut pour les attaques de tous les pions du joueur, contre une victime de la colonne du bâtiment (Chemin de la victoire ; `sourceDuBonus` de `combat.ts`).
- `zone_deploiement` avec `"pions": "pions_batiments"` : la zone en plus ne vaut que pour les pions bâtiments (Hodora : votre 6e rangée) ; emplacement générique `rangee_N` (la N-ième rangée du camp).
- Fatigue croissante (option `fatigueCroissante`) : au début de chacun de ses tours avec un deck vide, tous les pions et les Empereurs du joueur subissent 1 dégât, puis 2, 4, 8… (`EtatJoueur.fatigues`).
- Effets de case à l'arrivée (option `effetsCaseArrivee`) : tout pion qui arrive en jeu (posé, invoqué, ressuscité, jeton, bac à sable) subit le piège et les effets de sa case (infectée, fleurie…), une fois les effets « à son arrivée » résolus (`Etat.arrivees`, vidé à la fin de `resoudre`). La mise en place des Empereurs n'est pas une arrivée.
- Infection croissante (option `infectionCroissante`) : un pion qui commence son tour sur une case infectée perd 2 PV, puis 3, 4… tant qu'il y reste (`Pion.toursInfecte`, remis à zéro dès qu'il entre sur une autre case). Depuis le 19/12/2026, à la fin de son tour (option `infectionFinDeTour`) ; depuis le 20/12/2026, pas à la fin du tour où il est entré sur la case (option `infectionEpargneTourEntree`, `Pion.entreInfecteeTour`). Option `infectionCasesLibres` : une case occupée par un pion ne s'infecte pas (sauf la case du pion qui infecte, Hastur, ou du pion qui déclenche un Baril).
- Voyance à 2 cartes (option `voyanceDeuxCartes`) : une source fait choisir parmi 2 cartes, chaque autre source 1 de plus.
- Condition `empereur_blesse_ce_tour` (Sangsue Géante) : avec l'option `empereurBlesseManche`, les dégâts reçus pendant le tour adverse qui vient de finir comptent aussi (`empereurBlesseRecemment` d'`effets.ts`).

### Ajouts du 17/12/2026

Ajoutés avec le report de l'atelier du 17/12/2026 (13 documents) ; testés dans le fichier de chaque carte et dans `tests/cartes/modifications-17-12.test.ts`.

- Zone de sélecteur `premieres_rangees` avec `"rangees": N` : les N premières rangées du joueur, vues de son camp (`casesDeZone` de `selection.ts`). Ne pas confondre avec l'emplacement `premieres_rangees` des invocations (pose des pions bâtiments).
- `cendrer` avec `"hors_moitie": true` : la carte nomme elle-même ses cases au-delà de votre moitié du plateau (Terres des nuits Éternelles, ex-Nécromancie : `{"qui": "tous", "objet": "case", "zone": "premieres_rangees", "rangees": 5}`, `"duree": "jusqu_a_votre_prochain_tour"`). Une case déjà cendrée, par vous ou par l'adversaire, n'est pas reprise : une case que vous aviez cendrée pour toute la partie le reste.
- `infliger` avec `"et": sélecteur` : une seconde cible, désignée avant que les dégâts tombent, qui les subit en même temps que la première (Fléau des rois : un de vos Empereurs et un Empereur adverse ; si les deux vrais tombent ensemble, la partie est nulle, comme avec l'ancien Fléau qui touchait tous les Empereurs). Deux briques `infliger` à la suite ne conviennent pas : la première élimine et finit la partie avant le second choix.
- Aura `bonus_degats` `{"contre": "batiment_ou_pion_batiment", "valeur": 4}` sans `"pour"` : +4 dégâts aux attaques du porteur contre un bâtiment ou un pion bâtiment (Trébuchet, à 0 ATK : il ne blesse plus rien d'autre). Le facteur (`"facteur": 2`, doublement) n'a plus de carte.

### Ajouts du 17/12/2026 (second report)

- Déclencheur `allie_ressuscite` (Crypte de la Cité Éternelle) : un autre pion du même propriétaire arrive ressuscité (brique `invoquer_du_cimetiere` avec `ressusciter` : Tombe, Saa Vie). Il est porté par les autres pions et par les bâtiments de ce joueur, et se déclenche après les effets « à son arrivée » du pion ressuscité (`invoquerCarte` d'`effets.ts`). Le pion ressuscité est l'objet de l'événement (`"qui": "evenement"`) : `{"declencheur": "allie_ressuscite", "effets": [{"brique": "modifier_stats", "cible": {"qui": "evenement"}, "atk": 2, "pv": 2, "deplacement": 1}]}`. Un pion posé depuis la main, un jeton ou une copie ne le déclenche pas.

### Ajouts du 19/12/2026 (second report)

Ajoutés avec le second report de l'atelier du 19/12/2026 (37 documents) ; testés dans `tests/cartes/modifications-19-12-2.test.ts`.

- Brique `changer_archetype` `{"cible": …, "archetype": "Colosse"}` (les Équipements) : le déplacement et la portée de base de la cible deviennent ceux du gabarit de l'archétype (`ARCHETYPES` d'`archetypes.ts`), et le type d'archétype de ses types est remplacé (`archetypeDuType`). Elle vient en tête des effets du sort, avant les bonus : un bonus permanent de déplacement ou de portée reçu avant est perdu ; les mots-clés du représentant ne sont pas donnés.
- Brique `pose_libre` : en aura d'un jeton (Tombe), le jeton se pose sur n'importe quelle case libre du plateau (`ModeleJeton.poseLibre`, lu par `invoquer` quand l'emplacement est la zone de déploiement ou les premières rangées) ; dans un sort (Colonisation), modificateur du joueur `{"genre": "pose_libre"}`, ce tour par défaut : ses poses depuis la main (`casesDePose` de `partie.ts`) et ses invocations (`BRIQUES_D_INVOCATION`, `casesEmplacement` d'`effets.ts`) visent toute case libre.
- Brique `bonus_infection` `{"valeur": 1}` (Umsurg, actif jusqu'au troisième report) : les cases infectées infligent N dégâts de plus aux pions adverses du joueur, à l'entrée comme au début du tour (`EtatJoueur.bonusInfection`, `bonusInfectionContre` d'`effets.ts`), cumulable et définitif. Depuis le troisième report, une aura (voir plus bas).
- `defausser` avec `"choisit": "lanceur"` (Révélation) : le lanceur voit la main de l'adversaire et choisit la carte qu'il défausse.
- Déclencheur `defaussee` (Œil de Khim Tay) : une capacité d'un sort défaussé de la main par un effet ; ses effets sont lancés gratuitement, engagés comme un sort joué (`jouerSiDefaussee`). Un sort peut donc avoir, à côté de sa capacité `jeu`, une capacité `defaussee` (`outils/verifier-effets.mjs` l'accepte).
- Déclencheur `adverse_entre_case_infectee` (Vasile Davorin) : porté par les pions et bâtiments du joueur, chaque fois qu'un pion adverse entre sur une case infectée (`entrerCases`), avec `{pion, case}` dans le contexte de l'événement.

### Ajouts du 19/12/2026 (troisième report)

Ajoutés avec le troisième report de l'atelier du 19/12/2026 et les règles des cases du même soir ; testés dans `tests/cartes/modifications-19-12-3.test.ts`.

- `bonus_infection` en aura (Umsurg, passif) : tant que son porteur est en jeu, les cases infectées infligent N dégâts de plus aux pions et Empereurs adverses de son joueur (`bonusInfectionContre` additionne les auras et l'ancien bonus gagné par la brique jouée, gardé pour les parties d'avant).
- `mot_cle_aleatoire` avec `si_deja` (Âpreté, comme Élixir de corruption) : d12 ; si le pion a déjà le mot-clé tiré, les briques de `si_deja` sont jouées à la place (Âpreté : `modifier_stats` +1 ATK et +1 PV sur soi).
- Déclencheur `pioche` sur un pion (Aldmarad) : une fois par carte piochée par son joueur, pioche du tour et pioches des effets.
- Règles des cases (options de règle, pas de brique) : `infectionFinDeTour` (dégâts des cases infectées à la fin du tour du joueur du pion, `degatsCasesInfectees` de `partie.ts`) et `effetCaseUnique` (`remplacerEffetsCase` d'`effets.ts`, appelé par `infecter`, `fleurir`, `cendrer`, `detruire_case` et l'attaque d'une case vide : la case perd ses autres effets ; une case détruite le reste et ne reçoit plus d'autre effet, `detruiteFixe` ; les pièges ne sont pas touchés).

### Ajouts du 20/12/2026

- `zone_deploiement` prend `colonne: true` (SangRoyal) : sur un bâtiment, seule la case de sa colonne s'ajoute (`rangee_3` pour les pions, `rangee_6` avec `pions: "pions_batiments"`). `casesDePose` de `partie.ts`.
- `limite_par_tour` d'une capacité `mort` se compte par exemplaire de la carte (`contexte.carteMorte`) et non par pion : une Recousue rejouée le même tour ne revient pas une seconde fois (`lancer` d'`effets.ts`).
- Jeton Pantin (`jeton-pantin`) : capacité `mort` qui inflige 1 dégât à un pion ou Empereur adverse aléatoire ; invoqué par Aldmarad (déclencheur `pioche`). Depuis le 21/12/2026 : pion bâtiment, actif `echanger_position` (`a: "soi"`, `b` : un autre pion ou Empereur allié au choix), plus de capacité `mort` ; Aldmarad l'invoque avec `ou: "premieres_rangees"`.

### Ajouts du 21/12/2026 (second report)

- Ymrid - Premier Huvry'Or : `changer_archetype` avec `cible: "soi"` dans sa capacité `entre_sur_case` (dernière rangée), avant le `modifier_stats` à `max_cumul`.
- Voile noire : `largeur` à 3 et `tir_allie_par_dessus` avec `bonus: 1`.
- Voyance : option `voyanceSousLeDeck` (les cartes regardées et non gardées repassent sous le deck), avec `voyanceCimetiere` (Voyance seulement à la pioche du tour).
- Infection : option `infectionEpargneTourEntree` (`Pion.entreInfecteeTour`), pas de dégâts de fin de tour le tour où le pion entre sur la case.
- `avancer` prend `attaquer_bloque: true` (Rotas Qhat, second report du 20/12/2026) : arrêté par un pion ou un Empereur adverse sur la case où il allait, le pion l'attaque (`resoudreAttaque` : ses dégâts, Riposte, Explosif) ; cette attaque ne compte pas parmi les siennes du tour.
- Mot-clé `Conquérant` (troisième report du 20/12/2026) : `conquerir` de `partie.ts`, après l'attaque d'un pion qui l'a ; si la cible (un pion, pas un Empereur) est à 0 PV, l'attaquant prend sa case si elle tient toutes ses cases libres, et y entre (`entrerCases`), sans compter dans les déplacements du tour.
- Option `malInvocationEffets` : `infliger` de `combat.ts` annule (« Mal de l'invocation ») les dégâts de raison `effet` dont la source est un pion arrivé ce tour (`empereurEpargne`) ou un bâtiment arrivé ce tour (`Batiment.arriveTour`), contre un Empereur resté dans sa moitié.
- Déclencheur `allie_gagne_pv` (Colette du bois, quatrième report du 20/12/2026) : un pion ou un Empereur allié gagne des PV par une brique `modifier_stats` (ou `multiplier_stats`) dont les PV montent, permanente ou temporaire ; un soin n'en est pas un (il passe par `allie_soigne`). Lancé par `signalerRenfort` d'`effets.ts`, comme `allie_renforce`, avec le pion qui gagne les PV comme objet de l'événement ; le gain qu'un pion reçoit par ce déclencheur ne le relance pas.
- `allie_soigne` vaut aussi pour les Empereurs (Tehual, Colette du bois). Condition `autre_allie: true` : l'objet de l'événement n'est pas le pion qui porte la capacité (Colette ne compte ni ses propres soins ni ses propres gains), Empereurs compris (`conditionRemplie` d'`effets.ts`).

### Ajouts du 21/12/2026

- `avancer` prend `"vers": "empereur_adverse_proche"` (Destruction) : chaque pion avance vers l'Empereur adverse le plus proche (distance en pas horizontaux et verticaux), en ligne droite ou en diagonale ; avec `attaquer_bloque`, il attaque le pion ou l'Empereur adverse qui le bloque.

## Cartes Récompense et quêtes

Les cartes Récompense (`data/cartes/recompenses.json`) se traduisent comme les autres, dans `data/effets/recompenses.json`. Le moteur les charge avec les cartes des decks (`MODELES`, drapeau `recompense`), mais elles ne sont dans aucun deck (`exemplaires` 0) : seule une quête les donne.

Les quêtes ne sont pas des effets : `data/quetes.json` (export de l'onglet « Quêtes » de l'atelier) est lu par `src/moteur/quetes.ts`. Une quête est suivie par le jeu si elle a au moins une carte à jouer, au moins une carte Récompense, des `id` connus et aucune `condition` en texte libre ; sinon elle est ignorée, et `node outils/verifier-effets.mjs` le signale. Chaque carte jouée depuis la main (`jouerCarte`) fait avancer les quêtes qui la demandent (`avancerQuetes`) ; l'avancement est dans `Etat.quetes`, et la vue d'un joueur ne contient que les quêtes apparues. Événements : `quete_revelee`, `quete_avancee`, `quete_terminee`. Option de règle `quetes` : `joueur` (défaut), `commune` ou `null`.

## Effets spéciaux

Une capacité qu'aucune combinaison de briques ne couvre proprement utilise la brique `special` :

```json
{"brique": "special", "gestionnaire": "hera-usurpation", "resume": "Invoque un Faux-Empereur et mélange les Empereurs face cachée."}
```

Le moteur aura un gestionnaire nommé par l'`id` de la carte. On n'utilise `special` qu'en dernier recours : une brique réutilisable vaut mieux qu'un cas particulier.

## Conventions d'interprétation

Ces conventions s'appliquent à toutes les traductions. Les questions G1 à G5 de `docs/relecture-effets.md` les soumettent à Julian.

1. « Piochez une carte » sans autre précision : prendre la carte du dessus d'un deck au choix, sans regarder 3 cartes (G1).
2. « Perd X PV » (infection, Fièvre, Molosse) est une perte de PV, pas des dégâts : Bouclier et Blindé ne s'appliquent pas (G2).
3. « Pion » exclut les Empereurs, sauf mention « pion ou Empereur » (G3).
4. « Gagne +X ATK / +X PV » sans durée est permanent ; les PV gagnés augmentent aussi le maximum (G4).
5. Les invocations sur la zone de déploiement se font sur une case libre au choix ; s'il n'y en a pas, l'invocation est perdue (G5).
6. Un jeton « Pion bâtiment » (Arbre, Muraille) invoqué sans lieu écrit se pose comme un pion bâtiment : `"ou": "premieres_rangees"`. Si la carte écrit un lieu (« dans votre zone de déploiement », « sur une case adjacente »), on garde ce lieu.
7. « À la fin de votre tour » : `fin_tour`, pendant que c'est encore le tour du joueur. « Peut agir de nouveau » : un déplacement et une attaque de plus (`agir_de_nouveau`), pas une remise à zéro du pion.
