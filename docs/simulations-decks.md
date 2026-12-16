# Simulations : decks de départ, premier et second joueur

Produit par `npm run tournoi -- 6 1 --beta --styles --sans-limite --rapport` : 396 parties complètes jouées par l'IA de `src/simulation/partie.ts` entre les decks de départ (`data/decks-depart.json`), avec les règles du mode Beta test (`data/beta-test.json` : plateau de 9 rangées, actifs sans limite par tour, pions arrivés ce tour sans attaque contre les Empereurs).

L'IA ne regarde qu'un coup en avant, ne bluffe pas et sous-joue les cartes dont l'intérêt est indirect : ces chiffres comparent les decks entre eux, ils ne remplacent pas des parties entre joueurs.

Style de l'IA selon l'archétype du deck : La Couronne d'épines agressive, La Toile de Khim Tay agressive, Les Pirates de la Baie équilibrée, Le Bosquet sacré contrôle, L'Essaim de la nuit agressive, La Crypte éternelle équilibrée, La Garde des Hommes équilibrée, La Batterie de la Baie contrôle, La Peste rouge agressive, L'Atelier Desäng équilibrée, L'Aube d'Eraserias contrôle.

Parties jouées jusqu'au bout, sans limite de tours : un deck vide fait subir la fatigue. Seule exception, une partie bloquée est arrêtée et comptée nulle : les deux decks vides, aucun pion ni bâtiment éliminé et aucun Empereur blessé pendant 60 tours de joueur (par exemple un Empereur qui se soigne plus vite que la fatigue, sur un plateau où plus personne n'attaque).

## Decks

6 parties par affiche ; 49.7 tours par joueur en moyenne ; 6 % de parties bloquées.

Victoires du deck de la ligne contre celui de la colonne : pourcentage des parties, puis victoires et défaites (le reste : parties bloquées). « Aux points » compte les parties arrêtées où ce deck dominait nettement, avec les victoires.

| | La Couronne d'épines | La Toile de Khim Tay | Les Pirates de la Baie | Le Bosquet sacré | L'Essaim de la nuit | La Crypte éternelle | La Garde des Hommes | La Batterie de la Baie | La Peste rouge | L'Atelier Desäng | L'Aube d'Eraserias | Total | Aux points |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **La Couronne d'épines** | miroir : 6/6 conclues | 100 % (6-0) | 50 % (3-3) | 50 % (3-3) | 67 % (4-2) | 83 % (5-1) | 0 % (0-6) | 50 % (3-3) | 100 % (6-0) | 100 % (6-0) | 0 % (0-6) | **60 %** (36-24) | 60 % |
| **La Toile de Khim Tay** | 0 % (0-6) | miroir : 6/6 conclues | 0 % (0-6) | 0 % (0-6) | 17 % (1-5) | 0 % (0-6) | 0 % (0-6) | 0 % (0-6) | 50 % (3-3) | 83 % (5-1) | 0 % (0-6) | **15 %** (9-51) | 15 % |
| **Les Pirates de la Baie** | 50 % (3-3) | 100 % (6-0) | miroir : 6/6 conclues | 33 % (2-4) | 67 % (4-2) | 0 % (0-6) | 17 % (1-5) | 33 % (2-4) | 100 % (6-0) | 100 % (6-0) | 0 % (0-6) | **50 %** (30-30) | 50 % |
| **Le Bosquet sacré** | 50 % (3-3) | 100 % (6-0) | 67 % (4-2) | miroir : 1/6 conclues | 83 % (5-1) | 17 % (1-3) | 0 % (0-3) | 67 % (4-2) | 100 % (6-0) | 100 % (6-0) | 0 % (0-6) | **58 %** (35-20) | 65 % |
| **L'Essaim de la nuit** | 33 % (2-4) | 83 % (5-1) | 33 % (2-4) | 17 % (1-5) | miroir : 6/6 conclues | 17 % (1-5) | 0 % (0-6) | 0 % (0-6) | 50 % (3-3) | 100 % (6-0) | 17 % (1-5) | **35 %** (21-39) | 35 % |
| **La Crypte éternelle** | 17 % (1-5) | 100 % (6-0) | 100 % (6-0) | 50 % (3-1) | 83 % (5-1) | miroir : 4/6 conclues | 0 % (0-0) | 17 % (1-5) | 83 % (5-1) | 83 % (5-1) | 0 % (0-6) | **53 %** (32-20) | 53 % |
| **La Garde des Hommes** | 100 % (6-0) | 100 % (6-0) | 83 % (5-1) | 50 % (3-0) | 100 % (6-0) | 0 % (0-0) | miroir : 0/6 conclues | 100 % (6-0) | 100 % (6-0) | 83 % (5-1) | 0 % (0-6) | **72 %** (43-8) | 83 % |
| **La Batterie de la Baie** | 50 % (3-3) | 100 % (6-0) | 67 % (4-2) | 33 % (2-4) | 100 % (6-0) | 83 % (5-1) | 0 % (0-6) | miroir : 6/6 conclues | 83 % (5-1) | 100 % (6-0) | 17 % (1-5) | **63 %** (38-22) | 63 % |
| **La Peste rouge** | 0 % (0-6) | 50 % (3-3) | 0 % (0-6) | 0 % (0-6) | 50 % (3-3) | 17 % (1-5) | 0 % (0-6) | 17 % (1-5) | miroir : 6/6 conclues | 33 % (2-4) | 0 % (0-6) | **17 %** (10-50) | 17 % |
| **L'Atelier Desäng** | 0 % (0-6) | 17 % (1-5) | 0 % (0-6) | 0 % (0-6) | 0 % (0-6) | 17 % (1-5) | 17 % (1-5) | 0 % (0-6) | 67 % (4-2) | miroir : 6/6 conclues | 0 % (0-6) | **12 %** (7-53) | 12 % |
| **L'Aube d'Eraserias** | 100 % (6-0) | 100 % (6-0) | 100 % (6-0) | 100 % (6-0) | 83 % (5-1) | 100 % (6-0) | 100 % (6-0) | 83 % (5-1) | 100 % (6-0) | 100 % (6-0) | miroir : 6/6 conclues | **97 %** (58-2) | 97 % |

Classement (victoires) : L'Aube d'Eraserias 97 %, La Garde des Hommes 72 %, La Batterie de la Baie 63 %, La Couronne d'épines 60 %, Le Bosquet sacré 58 %, La Crypte éternelle 53 %, Les Pirates de la Baie 50 %, L'Essaim de la nuit 35 %, La Peste rouge 17 %, La Toile de Khim Tay 15 %, L'Atelier Desäng 12 %.

## Premier et second joueur

| Parties | Nombre | Le premier gagne | Le second gagne | Bloquées |
| --- | --- | --- | --- | --- |
| Toutes | 396 | 44 % | 50 % | 6 % |
| Miroirs (même deck des deux côtés) | 66 | 29 % | 52 % | 20 % |

## Fins de partie

- Le vrai Empereur adverse est éliminé : 372 (94 %).
- limite de tours : 24 (6 %).

Durée, en tours de joueur : 71 parties de 20 tours ou moins, 132 de 21 à 40, 85 de 41 à 60, 70 de 61 à 80, 38 de plus de 80 (la plus longue : 1001 tours).

Parties bloquées, par affiche : aucune.

Vrai Empereur du vainqueur : 12.1 PV restants en moyenne (de 3 à 10 au départ selon l'Empereur). Parties arrêtées : 370.1 PV en moyenne, 1459 au plus haut.

Ressources non dépensées à la fin, par joueur : 243.8 PO et 447.9 faveurs en moyenne.

## Cartes

Taux de victoire du joueur qui a joué la carte au moins une fois dans la partie (parties bloquées exclues ; cartes jouées dans 10 parties ou plus : 165 sur 171 jouées). Une carte chère est jouée tard, donc plus souvent par le joueur qui a tenu : à lire avec prudence.

### Les 15 plus hautes

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Œil de Filitus | Filitus | Épique sort | 32 | 100 % |
| Rodrygue IV - Roi des hommes | Filitus | Épique pion | 59 | 98 % |
| Enraciné | Filitus | Rare sort | 40 | 98 % |
| Meneur de troupe | Universelles | Rare pion | 39 | 97 % |
| L'épée Vie | Filitus | Épique sort | 35 | 97 % |
| Iflöris - Reine des fleurs | Filitus | Épique pion | 23 | 96 % |
| Plaine de la Victoire | Filitus | Rare bâtiment | 42 | 95 % |
| Porte étendard | Universelles | Rare pion | 41 | 95 % |
| Tehual - Messager des dieux | Filitus | Rare pion | 53 | 94 % |
| Muraille | Filitus | Rare pion | 16 | 94 % |
| Jathot - le Libérateur | Filitus | Rare pion | 43 | 93 % |
| Ahvaïn | Filitus | Épique pion | 42 | 93 % |
| Filitu'Hoi | Filitus | Épique bâtiment | 28 | 93 % |
| Pousse de Golem | Filitus | Commun pion | 46 | 91 % |
| Honneur | Filitus | Commun bâtiment | 115 | 90 % |

### Les 15 plus basses

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Ingénieur en chef | Renanda | Commun pion | 52 | 12 % |
| Bombe vivante | Renanda | Commun pion | 29 | 14 % |
| Oracle mécanique | Renanda | Commun pion | 49 | 14 % |
| Zarenror'Rith | Khim Tay | Épique pion | 39 | 15 % |
| Anemos | Khim Tay | Épique pion | 25 | 16 % |
| Tamponneuse | Renanda | Commun pion | 30 | 17 % |
| Danseuse mécanique | Renanda | Commun pion | 65 | 17 % |
| Meerymah - Tueuse de dieu | Renanda | Épique pion | 41 | 17 % |
| Loup Le Baud | Khim Tay | Rare pion | 35 | 17 % |
| Citadelle des Nuages | Renanda | Commun bâtiment | 46 | 17 % |
| Poudre noire | Renanda | Commun sort | 57 | 18 % |
| Leopold De Ponce | Renanda | Épique pion | 51 | 18 % |
| Prototype n° 14 | Renanda | Commun pion | 56 | 18 % |
| Tiseuse de toile | Khim Tay | Rare pion | 48 | 19 % |
| Piston sur patte | Renanda | Commun pion | 37 | 19 % |

Cartes des decks de départ jamais jouées par l'IA dans une partie décidée (8) : Scarification, Pris dans la toile, Champ de mines, Abordage, Oubli, Nécromancie, Rouage sacré, Trêve.
