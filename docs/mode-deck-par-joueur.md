# Mode « un deck par joueur »

Demande de Julian du 12/12/2026 : préparer, à côté du jeu actuel (4 decks partagés), un mode où chaque joueur construit son deck et ne pioche que dans le sien. Le mode actuel ne change pas ; le nouveau est une option de règle (`decksConstruits`).

## Règles en place dans le moteur

| Point | Règle | Option |
| --- | --- | --- |
| Decks | Chaque joueur a son deck, mélangé au début de la partie. Il ne pioche jamais dans celui de l'adversaire. | `decksConstruits` : la liste des cartes de chaque deck |
| Main de départ | 5 cartes, piochées après le placement des Empereurs. | `cartesDepart: 5` |
| Mulligan | Une fois : le joueur choisit les cartes de sa main à remplacer (aucune, certaines ou toutes). Elles retournent dans le deck, qui est mélangé, puis il en pioche autant. Le premier joueur décide d'abord, puis le second. | `mulligan` |
| Pioche du tour | 1 carte, prise sur le dessus de son deck : la pioche n'est plus un choix de 3 cartes. | `cartesRegardees: 1` |
| Faveurs | Chaque carte gardée à la pioche rapporte 1 faveur de sa divinité, ou 1 PO si c'est une carte universelle. Les 5 cartes de la main de départ rapportent aussi chacune la leur. | `faveurALaPioche`, `faveurMainDepart` |
| Prière | Pendant la pioche, une Prière met la carte piochée sous le deck et la remplace par la suivante. | — |
| Scan | Le joueur regarde 2 cartes au lieu d'1, en garde une et met l'autre sous son deck. | — |
| Deck vide | Le joueur ne pioche plus. Il n'y a pas d'autre pénalité. | — |
| Effets de pioche | « Un deck au choix », « un deck aléatoire », « le deck Héra » ou « chacun des 4 decks » désignent toujours le deck du joueur. « 1 carte de chacun des 4 decks » donne 4 cartes. | — |
| Dos des cartes | L'adversaire voit le dos de la divinité principale du deck (celle qui a le plus de cartes), pour toutes les cartes de la main. | — |

`reglesDecksConstruits(decks)` (`src/moteur/regles.ts`) donne ces réglages d'un coup. L'IA des simulations sait jouer ce mode : `jouerPartieIA({ …, decksConstruits })`. Tests : `tests/deck-par-joueur.test.ts`.

L'interface ne propose pas encore ce mode : le choix des decks dans le salon viendra avec les six decks de départ.

## Questions pour Julian

1. **Construction** : combien de cartes par deck (60 ?), combien d'exemplaires au plus par carte (3 / 2 / 1 selon la rareté, comme aujourd'hui ?), combien de divinités au plus, et combien de cartes universelles ?
2. **Faveurs** : est-ce bien 1 faveur de la divinité de chaque carte piochée, et 1 PO pour une universelle ? La main de départ rapporte alors 5 faveurs, au lieu de 3 aujourd'hui.
3. **Mulligan** : un seul mulligan, avec les cartes au choix (règle en place), ou une main entière à rejeter, plusieurs fois s'il le faut, avec une carte de moins à chaque fois ?
4. **Premier tour** : le premier joueur pioche-t-il à son premier tour ? Pour l'instant, oui.
5. **Deck vide** : faut-il une pénalité (des dégâts à ses Empereurs à chaque pioche manquée, par exemple), pour que la partie se termine ?
6. **Prières et Scan** : leur nouveau sens (remplacer la carte piochée ; regarder 2 cartes) vous convient-il ?

## Cartes à revoir

Lecture des 224 cartes et de leurs traductions. Les cartes qui piochent simplement (« piochez 1 carte ») ou qui gagnent des faveurs de leur divinité restent telles quelles.

### Sans effet dans ce mode (4)

Elles agissent sur le choix du deck à la pioche, qui n'existe plus. Elles se jouent encore, mais ne font rien.

| Carte | Deck | Texte |
| --- | --- | --- |
| L'ère de Filitus | Filitus, Rare, sort | Pendant 2 tours, les joueurs doivent piocher dans le deck Filitus. |
| L'ère d'Héra | Héra, Commun, sort | Pendant 2 tours, les joueurs doivent piocher dans le deck Héra. |
| Interdit | Khim Tay, Rare, sort | Choisissez un deck : votre adversaire ne peut pas y piocher pendant ses 2 prochains tours. |
| Éclipse | Khim Tay, Épique, sort | Choisissez un deck : plus personne ne peut y piocher jusqu'à la fin de la partie. |

Il faut leur donner un autre effet, ou les réserver au mode à 4 decks.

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
| Umis Grise, l'Oeil du Chaos | Khim Tay, Rare, pion | Actif : chaque joueur pioche 1 carte d'un deck aléatoire. | Chacun pioche dans son propre deck. |
| Neona Raxh | Renanda, Épique, pion | Actif : piochez 1 carte d'un deck aléatoire. | |
| Nouveau départ | Renanda, Rare, sort | Chaque joueur défausse sa main, puis pioche 5 cartes de decks aléatoires. | Peut vider un petit deck très vite. |
| Butin de guerre | Universelles, Rare, sort | Piochez 1 carte d'un deck aléatoire ; vous pouvez la jouer gratuitement ce tour. | |
| Conseil de guerre | Universelles, Épique, sort | Piochez 1 carte de chacun des 4 decks. | Donne 4 cartes de son deck. |
| Père Saltim | Universelles, Épique, pion | Actif : piochez 2 cartes de decks aléatoires. | Son autre actif est dans la liste suivante. |

### Affaiblies : faveurs aléatoires ou de chacun des 4 decks (10)

Elles fonctionnent, mais dans un deck à une ou deux divinités, une partie des faveurs tombe dans des divinités qu'on ne joue pas. Une réécriture possible : « faveurs de la divinité de votre choix » au lieu de « faveurs aléatoires ».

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

Elles fonctionnent avec les règles « Prière » et « Scan » décrites plus haut, mais rapportent moins qu'avec la pioche de 3 cartes.

| Carte | Deck | Ce qu'elle donne |
| --- | --- | --- |
| Bibliothèque interdite | Khim Tay, Commun, bâtiment | Scan |
| Oracle de l'Empire | Khim Tay, Commun, pion | Scan |
| Umis Grise, l'Oeil du Chaos | Khim Tay, Rare, pion | Scan |
| Remparts de la cité | Filitus, Commun, bâtiment | 1 Prière par tour |
| Autel du sacrifice | Héra, Commun, bâtiment | 1 Prière par tour |
| Cité des exilés | Khim Tay, Commun, bâtiment | 1 Prière par tour |
| Baie des confédérés | Renanda, Commun, bâtiment | 1 Prière par tour |
| Marché | Universelles, Rare, bâtiment | 1 Prière par tour |

### Quêtes

Elles deviennent plus faciles : on peut mettre dans son deck toutes les cartes d'une quête. Œil de Khim Tay et Œil de Filitus (« La Darpha perdue ») vont ensemble dans un deck Khim Tay et Filitus. Le réglage `quetes: 'joueur'` (chacun avance pour lui) reste le plus naturel.
