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

Clés possibles : `objet` (l'objet de l'événement : `pion`, `batiment`…), `sur_case_infectee`, `x_min`, `atk_min`, `pv_min`, `cible_zone` (par exemple `adjacent`), `deja_acquis`.

## Mécaniques communes

Ajoutées le 12/12/2026 pour les cartes modifiées par Julian. Chacune a ses tests dans `tests/mecaniques-communes.test.ts`.

### Attaque en L

Une portée `L` (comme le déplacement du cavalier) vise les pions adverses situés à un saut de cavalier, par-dessus les pions : il n'y a pas de ligne de tir, donc ni pion interposé ni Muraille ne la gêne. Rien à écrire dans la traduction : le moteur lit la portée de la carte. Riposte et Explosif s'appliquent comme pour toute attaque. « À sa portée » (`zone: "portee"`) désigne alors les 8 cases du saut. Une portée en L ne permet pas d'attaquer la rangée de bâtiments, et un bonus de portée ne la change pas.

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
- Aura `limite_actifs` : `{"brique": "limite_actifs", "batiments": 3}` (ou `pions`) porte la limite du propriétaire à ce nombre ; chaque bâtiment reste limité à ses propres utilisations.

### Déplacements

- `limite_deplacements` : `{"brique": "limite_deplacements", "valeur": 6}` porte à 6 le nombre de pions que le joueur peut déplacer, ce tour par défaut (`duree`), ou tant que la carte est en jeu si la brique est dans une aura. Elle ne fait que relever la règle.
- `agir_de_nouveau` : `{"brique": "agir_de_nouveau", "cible": …, "deplacement": true, "attaque": true}` donne ce tour un déplacement et/ou une attaque de plus (un nombre est accepté). Le déplacement gagné sert quand le pion n'a plus son déplacement normal (il s'est déjà déplacé, il a déjà attaqué, ou la limite du tour est atteinte) et ne compte pas dans la limite de pions déplacés. Donné avant que le pion ait bougé, il lui permet deux déplacements.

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
