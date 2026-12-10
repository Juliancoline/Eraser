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
| `declencheur` | Un des déclencheurs du catalogue (`jeu`, `arrivee`, `mort`, `debut_tour`, `actif`, `aura`, `en_main`, `elimine`…). Une carte qui a plusieurs capacités `actif` offre des options : une seule par tour, comme tout actif. |
| `effets` | Briques appliquées dans l'ordre (« puis » = ordre de la liste). |
| `cout` | Facultatif. `{"dollars": 2}`, `{"faveurs": {"hera": 2}}`, `{"faveurs_x": "filitus"}` (X choisi), ou `{"effets": [...]}` quand le coût est une action (défausser, sacrifier, s'infliger des dégâts). Le coût est payé en entier avant les effets ; s'il ne peut pas l'être, la capacité ne peut pas être utilisée. |
| `condition` | Facultatif. Condition pour que le déclencheur agisse (voir plus bas). |
| `limite_par_tour` | Facultatif. « Une fois par tour » = 1. |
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

- Les paramètres `ou` et `destination` prennent un sélecteur de case ou un emplacement nommé : `zone_deploiement`, `colonne_batiment`, `moitie_alliee`, `hors_deploiement`, `case_de_soi`, `case_de_la_cible`, `case_au_debut_du_tour`, `adjacent_soi`, `adjacente_a_pion_adverse`, `cases_infectees`, `rangee_3`, `main`, `pose_gratuite`.
- Le paramètre `cartes` de `modifier_cout` prend `main`, `cette_carte`, `toutes`, `deck_choisi`, `carte_piochee` ou `{"deck": "khim_tay"}`.

Pour le joueur concerné par une brique de cartes (`joueur`) : `soi`, `adversaire`, `tous`.

## Valeurs

Une valeur (`valeur`, `atk`, `pv`, `nombre`, `cases`…) est :

- un entier ;
- `"complet"` (soin total) ou `"gratuit"` (coût 0) quand la brique l'accepte ;
- un compteur : `{"compteur": "cases_infectees", "max": 8}`, avec `facteur` et `plus` facultatifs. Compteurs : voir `catalogue.json` (`niveau_batiment` pour la production 1 / 2 / 3, `x_choisi` pour un X payé, etc.).

## Durées

`ce_tour`, `jusqu_a_votre_prochain_tour`, `fin_de_votre_prochain_tour`, `fin_de_son_prochain_tour`, `prochain_tour_adverse`, `tant_que_en_jeu`, `partie`, ou un objet `{"tours_adverses": 2}`, `{"tours": 2}`. Sans durée, l'effet est permanent.

## Conditions

Clés possibles : `objet` (l'objet de l'événement : `pion`, `batiment`…), `sur_case_infectee`, `x_min`, `atk_min`, `pv_min`, `cible_zone` (par exemple `adjacent`), `deja_acquis`.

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
