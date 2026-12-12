# Simulations : decks, premier et second joueur

Produit par `npm run tournoi -- 30 160 1 --rapport` : 460 parties complètes jouées par l'IA de `src/simulation/partie.ts`, avec les règles par défaut.

L'IA ne regarde qu'un coup en avant, ne bluffe pas et sous-joue les cartes dont l'intérêt est indirect : ces chiffres comparent les decks entre eux, ils ne remplacent pas des parties entre joueurs.

## Un deck chacun

300 parties, 30 par affiche ; 27.4 tours par joueur en moyenne ; 29 % de parties arrêtées à la limite de tours.

Victoires du deck de la ligne contre celui de la colonne : pourcentage des parties, puis victoires et défaites (le reste : parties arrêtées à la limite de tours). « Aux points » ajoute les parties arrêtées où ce deck dominait nettement.

| | Khim Tay | Héra | Filitus | Renanda | Total | Aux points |
| --- | --- | --- | --- | --- | --- | --- |
| **Khim Tay** | — | 53 % (16-9) | 37 % (11-1) | 33 % (10-15) | **41 %** (37-25) | 56 % |
| **Héra** | 30 % (9-16) | — | 33 % (10-2) | 47 % (14-15) | **37 %** (33-33) | 40 % |
| **Filitus** | 3 % (1-11) | 7 % (2-10) | — | 27 % (8-18) | **12 %** (11-39) | 44 % |
| **Renanda** | 50 % (15-10) | 50 % (15-14) | 60 % (18-8) | — | **53 %** (48-32) | 54 % |

Classement (victoires) : Renanda 53 %, Khim Tay 41 %, Héra 37 %, Filitus 12 %.

Classement aux points : Khim Tay 56 %, Renanda 54 %, Filitus 44 %, Héra 40 %.

## Premier et second joueur

| Parties | Nombre | Le premier gagne | Le second gagne | Arrêtées à la limite | Premier, aux points | Second, aux points |
| --- | --- | --- | --- | --- | --- | --- |
| Toutes | 460 | 36 % | 35 % | 29 % | 47 % | 49 % |
| Un deck chacun | 300 | 34 % | 37 % | 29 % | 47 % | 50 % |
| Miroirs (même deck des deux côtés) | 120 | 33 % | 38 % | 29 % | 44 % | 53 % |
| Deux decks chacun | 160 | 38 % | 32 % | 30 % | 46 % | 48 % |
| Miroir Khim Tay | 30 | 40 % | 23 % | 37 % | 57 % | 37 % |
| Miroir Héra | 30 | 40 % | 57 % | 3 % | 40 % | 60 % |
| Miroir Filitus | 30 | 10 % | 13 % | 77 % | 40 % | 53 % |
| Miroir Renanda | 30 | 40 % | 60 % | 0 % | 40 % | 60 % |

Parties conclues en 20 tours par joueur ou moins (135) : le premier joueur en gagne 50 %.

## Fins de partie

- Le vrai Empereur adverse est éliminé. : 284 (62 %).
- limite de tours : 134 (29 %).
- Désespoir : son propriétaire gagne la partie. : 42 (9 %).

Durée, en tours de joueur : 25 parties de 20 tours ou moins, 110 de 21 à 40, 121 de 41 à 60, 69 de 61 à 80, 135 arrêtées à la limite.

Vrai Empereur du vainqueur : 12.0 PV restants en moyenne (10 au départ). Parties arrêtées : 22.2 PV en moyenne, 203 au plus haut.

Ressources non dépensées à la fin, par joueur : 63.2 PO et 97.0 faveurs en moyenne (parties de 40 tours ou moins : 15.2 PO et 27.1 faveurs).

## Deux decks chacun

160 parties ; 28.6 tours par joueur en moyenne ; 30 % de parties arrêtées à la limite.

Taux de victoire d'un joueur selon les decks où il pioche (les parties où les deux joueurs ont le deck comptent des deux côtés) :

| Deck | Parties | Victoires | Défaites | Arrêtées | Aux points |
| --- | --- | --- | --- | --- | --- |
| Khim Tay | 156 | 40 % | 34 % | 26 % | 50 % |
| Héra | 168 | 35 % | 39 % | 26 % | 46 % |
| Filitus | 156 | 29 % | 31 % | 40 % | 46 % |
| Renanda | 160 | 36 % | 36 % | 28 % | 46 % |

## Cartes

Taux de victoire du joueur qui a joué la carte au moins une fois dans la partie (parties arrêtées à la limite exclues ; cartes jouées dans 12 parties ou plus : 204 sur 209 jouées). La moyenne est de 50 % par construction. Une carte chère est jouée tard, donc plus souvent par le joueur qui a tenu : à lire avec prudence.

### Les 20 plus hautes

| Carte | Deck | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Désespoir | Renanda | Épique pion | 46 | 93 % |
| Don de portée | Khim Tay | Commun sort | 17 | 76 % |
| Slaviri | Khim Tay | Rare bâtiment | 37 | 76 % |
| Dalpha, enfant de la destruction | Khim Tay | Épique pion | 60 | 73 % |
| Élixir de corruption | Héra | Commun sort | 31 | 71 % |
| Cité de Sang | Héra | Épique bâtiment | 43 | 70 % |
| Crypte de la Cité Eternelle | Khim Tay | Épique bâtiment | 33 | 70 % |
| Agiastiada | Filitus | Épique bâtiment | 26 | 69 % |
| Marionnettes de chair | Héra | Rare sort | 29 | 69 % |
| Neona Raxh | Renanda | Épique pion | 44 | 68 % |
| Portail de Morgul | Héra | Rare bâtiment | 61 | 67 % |
| Âpreté | Khim Tay | Épique pion | 27 | 67 % |
| Privation | Khim Tay | Commun sort | 27 | 67 % |
| L'Humanité | Filitus | Épique pion | 15 | 67 % |
| Amrar'Ga | Khim Tay | Épique pion | 72 | 65 % |
| Bibliothèque interdite | Khim Tay | Commun bâtiment | 92 | 65 % |
| Saignée | Héra | Commun sort | 46 | 65 % |
| Dérèglement | Renanda | Rare sort | 55 | 64 % |
| Bateau pirate | Renanda | Commun bâtiment | 106 | 63 % |
| Meerymah, tueuse de dieu | Renanda | Épique pion | 76 | 63 % |

### Les 20 plus basses

| Carte | Deck | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Floraison | Filitus | Commun sort | 29 | 28 % |
| Premier Arbre | Filitus | Rare bâtiment | 29 | 28 % |
| Nouveau Huvry'Or | Filitus | Commun pion | 21 | 29 % |
| Résurrection | Filitus | Rare sort | 34 | 32 % |
| Souffle de vie | Filitus | Épique sort | 21 | 33 % |
| Belleville | Filitus | Rare bâtiment | 37 | 35 % |
| Moxya des larmes | Filitus | Rare pion | 74 | 35 % |
| Paladin de lumière | Filitus | Commun pion | 71 | 35 % |
| Trébuchet | Filitus | Rare pion | 71 | 35 % |
| Remparts de la cité | Filitus | Commun bâtiment | 68 | 35 % |
| Muraille | Filitus | Rare pion | 73 | 36 % |
| Mélène - Mère des Natures. | Filitus | Épique pion | 36 | 36 % |
| Mer des Hommes | Filitus | Rare bâtiment | 22 | 36 % |
| Sceau de garde | Filitus | Commun sort | 19 | 37 % |
| Porte-étendard | Filitus | Commun pion | 76 | 37 % |
| Savoir multiple | Renanda | Épique sort | 27 | 37 % |
| Arfia | Filitus | Commun bâtiment | 54 | 37 % |
| Tehual - Messager des dieux | Filitus | Rare pion | 75 | 37 % |
| Œil de Filitus | Filitus | Épique sort | 45 | 38 % |
| Caserne | Universelles | Commun bâtiment | 154 | 40 % |

Cartes jamais jouées par l'IA dans une partie décidée (17) : Révélation, Oubli, Nécromancie, Interdit, Vérité, Éclipse, Pandémie, L'ère d'Héra, Scarification, Pacte de sang, L'ère de Filitus, Inflation, Trêve, Reconstruction, Chaîne d'ancre, Bombe, Rouage sacré.
