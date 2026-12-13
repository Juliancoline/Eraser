# Simulations : decks de départ, premier et second joueur

Produit par `npm run tournoi -- 10 1 --rapport` : 210 parties complètes jouées par l'IA de `src/simulation/partie.ts` entre les decks de départ (`data/decks-depart.json`), avec les règles par défaut.

L'IA ne regarde qu'un coup en avant, ne bluffe pas et sous-joue les cartes dont l'intérêt est indirect : ces chiffres comparent les decks entre eux, ils ne remplacent pas des parties entre joueurs.

## Decks

10 parties par affiche ; 29.7 tours par joueur en moyenne ; 41 % de parties arrêtées à la limite de tours.

Victoires du deck de la ligne contre celui de la colonne : pourcentage des parties, puis victoires et défaites (le reste : parties arrêtées à la limite de tours). « Aux points » compte les parties arrêtées où ce deck dominait nettement, avec les victoires.

| | La Toile de Khim Tay | La Peste rouge | Le Bosquet sacré | Les Pirates de la Baie | L'Essaim de la nuit | La Batterie de la Baie | Total | Aux points |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **La Toile de Khim Tay** | miroir : 6/10 conclues | 80 % (8-1) | 30 % (3-1) | 70 % (7-3) | 60 % (6-0) | 40 % (4-1) | **56 %** (28-6) | 76 % |
| **La Peste rouge** | 10 % (1-8) | miroir : 9/10 conclues | 0 % (0-4) | 20 % (2-7) | 30 % (3-6) | 40 % (4-2) | **20 %** (10-27) | 22 % |
| **Le Bosquet sacré** | 10 % (1-3) | 40 % (4-0) | miroir : 1/10 conclues | 20 % (2-2) | 20 % (2-2) | 10 % (1-0) | **20 %** (10-7) | 70 % |
| **Les Pirates de la Baie** | 30 % (3-7) | 70 % (7-2) | 20 % (2-2) | miroir : 6/10 conclues | 10 % (1-6) | 20 % (2-4) | **30 %** (15-21) | 30 % |
| **L'Essaim de la nuit** | 0 % (0-6) | 60 % (6-3) | 20 % (2-2) | 60 % (6-1) | miroir : 8/10 conclues | 20 % (2-2) | **32 %** (16-14) | 44 % |
| **La Batterie de la Baie** | 10 % (1-4) | 20 % (2-4) | 0 % (0-1) | 40 % (4-2) | 20 % (2-2) | miroir : 5/10 conclues | **18 %** (9-13) | 40 % |

Classement (victoires) : La Toile de Khim Tay 56 %, L'Essaim de la nuit 32 %, Les Pirates de la Baie 30 %, La Peste rouge 20 %, Le Bosquet sacré 20 %, La Batterie de la Baie 18 %.

## Premier et second joueur

| Parties | Nombre | Le premier gagne | Le second gagne | Arrêtées à la limite |
| --- | --- | --- | --- | --- |
| Toutes | 210 | 30 % | 29 % | 41 % |
| Miroirs (même deck des deux côtés) | 60 | 32 % | 27 % | 42 % |

## Fins de partie

- Le vrai Empereur adverse est éliminé. : 123 (59 %).
- limite de tours : 87 (41 %).

Durée, en tours de joueur : 14 parties de 20 tours ou moins, 39 de 21 à 40, 44 de 41 à 60, 26 de 61 à 80, 87 arrêtées à la limite.

Vrai Empereur du vainqueur : 11.5 PV restants en moyenne (10 au départ). Parties arrêtées : 19.7 PV en moyenne, 102 au plus haut.

Ressources non dépensées à la fin, par joueur : 55.4 PO et 150.8 faveurs en moyenne.

## Cartes

Taux de victoire du joueur qui a joué la carte au moins une fois dans la partie (parties arrêtées à la limite exclues ; cartes jouées dans 8 parties ou plus : 129 sur 137 jouées). Une carte chère est jouée tard, donc plus souvent par le joueur qui a tenu : à lire avec prudence.

### Les 15 plus hautes

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Ruth | Khim Tay | Rare pion | 28 | 86 % |
| Tour | Khim Tay | Commun pion | 35 | 83 % |
| Œil de Khim Tay | Khim Tay | Épique sort | 34 | 82 % |
| Privation | Khim Tay | Commun sort | 11 | 82 % |
| Dalpha, enfant de la destruction | Khim Tay | Épique pion | 27 | 81 % |
| Oracle de l'Empire | Khim Tay | Commun pion | 32 | 81 % |
| Moisson | Khim Tay | Commun sort | 21 | 81 % |
| Loup Le Baud | Khim Tay | Rare pion | 31 | 81 % |
| Chasseur de prime | Khim Tay | Commun pion | 30 | 80 % |
| Destruction | Khim Tay | Rare sort | 20 | 80 % |
| Amrar'Ga | Khim Tay | Épique pion | 35 | 80 % |
| Bibliothèque interdite | Khim Tay | Commun bâtiment | 38 | 79 % |
| Amon Akar | Khim Tay | Rare pion | 41 | 78 % |
| Porte-étendard | Filitus | Commun pion | 13 | 77 % |
| Kalvan - La justice et le crime | Khim Tay | Épique pion | 29 | 76 % |

### Les 15 plus basses

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Port des bandits | Renanda | Rare bâtiment | 20 | 25 % |
| Zajaex'us | Héra | Épique pion | 14 | 29 % |
| Inversement | Renanda | Rare sort | 17 | 29 % |
| Jet de vapeur | Renanda | Commun sort | 27 | 30 % |
| Bombe vivante | Renanda | Commun pion | 20 | 30 % |
| Hodora | Renanda | Épique bâtiment | 23 | 30 % |
| Le Sinathesïa | Renanda | Rare pion | 13 | 31 % |
| Harnais volant | Renanda | Commun sort | 30 | 33 % |
| Danseuse mécanique | Renanda | Commun pion | 39 | 33 % |
| Port des aventuriers | Renanda | Rare bâtiment | 32 | 34 % |
| Archer | Héra | Commun pion | 43 | 35 % |
| Dynamite | Renanda | Commun sort | 37 | 35 % |
| Baliste | Filitus | Commun pion | 25 | 36 % |
| Umburz, la contagion | Héra | Épique pion | 22 | 36 % |
| Guerrier Zal'Dry | Héra | Commun pion | 41 | 37 % |

Cartes des decks de départ jamais jouées par l'IA dans une partie décidée (7) : Oubli, Nécromancie, Pandémie, Scarification, Trêve, Bombe, Chaîne d'ancre.
