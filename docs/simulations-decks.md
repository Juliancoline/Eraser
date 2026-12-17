# Simulations : decks de départ, premier et second joueur

Produit par `npm run tournoi -- 6 1 --beta --styles --sans-limite --rapport` : 546 parties complètes jouées par l'IA de `src/simulation/partie.ts` entre les decks de départ (`data/decks-depart.json`), avec les règles du mode Beta test (`data/beta-test.json` : plateau de 9 rangées, actifs sans limite par tour, pions arrivés ce tour sans attaque contre les Empereurs).

L'IA ne regarde qu'un coup en avant, ne bluffe pas et sous-joue les cartes dont l'intérêt est indirect : ces chiffres comparent les decks entre eux, ils ne remplacent pas des parties entre joueurs.

Style de l'IA selon l'archétype du deck : La Couronne d'épines agressive, La Toile de Khim Tay agressive, Les Pirates de la Baie équilibrée, Le Bosquet sacré contrôle, L'Essaim de la nuit agressive, La Crypte éternelle équilibrée, La Garde des Hommes équilibrée, La Batterie de la Baie contrôle, La Peste rouge agressive, L'Atelier Desäng équilibrée, L'Aube d'Eraserias contrôle, Le Pacte de chair équilibrée, La Brume des contrebandiers agressive.

Parties jouées jusqu'au bout, sans limite de tours : un deck vide fait subir la fatigue. Seule exception, une partie bloquée est arrêtée et comptée nulle : les deux decks vides, aucun pion ni bâtiment éliminé et aucun Empereur blessé pendant 60 tours de joueur (par exemple un Empereur qui se soigne plus vite que la fatigue, sur un plateau où plus personne n'attaque).

## Decks

6 parties par affiche ; 18.8 tours par joueur en moyenne ; 0 % de parties bloquées.

Victoires du deck de la ligne contre celui de la colonne : pourcentage des parties, puis victoires et défaites (le reste : parties bloquées). « Aux points » compte les parties arrêtées où ce deck dominait nettement, avec les victoires.

| | La Couronne d'épines | La Toile de Khim Tay | Les Pirates de la Baie | Le Bosquet sacré | L'Essaim de la nuit | La Crypte éternelle | La Garde des Hommes | La Batterie de la Baie | La Peste rouge | L'Atelier Desäng | L'Aube d'Eraserias | Le Pacte de chair | La Brume des contrebandiers | Total | Aux points |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **La Couronne d'épines** | miroir : 6/6 conclues | 100 % (6-0) | 50 % (3-3) | 33 % (2-4) | 50 % (3-3) | 67 % (4-2) | 50 % (3-3) | 33 % (2-4) | 67 % (4-2) | 83 % (5-1) | 0 % (0-6) | 67 % (4-2) | 83 % (5-1) | **57 %** (41-31) | 57 % |
| **La Toile de Khim Tay** | 0 % (0-6) | miroir : 6/6 conclues | 17 % (1-5) | 50 % (3-3) | 0 % (0-6) | 17 % (1-5) | 0 % (0-6) | 0 % (0-6) | 0 % (0-6) | 0 % (0-6) | 33 % (2-4) | 33 % (2-4) | 33 % (2-4) | **15 %** (11-61) | 15 % |
| **Les Pirates de la Baie** | 50 % (3-3) | 83 % (5-1) | miroir : 6/6 conclues | 67 % (4-2) | 33 % (2-4) | 67 % (4-2) | 50 % (3-3) | 33 % (2-4) | 67 % (4-2) | 83 % (5-1) | 100 % (6-0) | 100 % (6-0) | 83 % (5-1) | **68 %** (49-23) | 68 % |
| **Le Bosquet sacré** | 67 % (4-2) | 50 % (3-3) | 33 % (2-4) | miroir : 6/6 conclues | 83 % (5-1) | 67 % (4-2) | 50 % (3-3) | 33 % (2-4) | 83 % (5-1) | 50 % (3-3) | 50 % (3-3) | 17 % (1-5) | 83 % (5-1) | **56 %** (40-32) | 56 % |
| **L'Essaim de la nuit** | 50 % (3-3) | 100 % (6-0) | 67 % (4-2) | 17 % (1-5) | miroir : 6/6 conclues | 50 % (3-3) | 17 % (1-5) | 50 % (3-3) | 83 % (5-1) | 67 % (4-2) | 100 % (6-0) | 83 % (5-1) | 17 % (1-5) | **58 %** (42-30) | 58 % |
| **La Crypte éternelle** | 33 % (2-4) | 83 % (5-1) | 33 % (2-4) | 33 % (2-4) | 50 % (3-3) | miroir : 6/6 conclues | 17 % (1-5) | 17 % (1-5) | 67 % (4-2) | 17 % (1-5) | 17 % (1-5) | 17 % (1-5) | 33 % (2-4) | **35 %** (25-47) | 35 % |
| **La Garde des Hommes** | 50 % (3-3) | 100 % (6-0) | 50 % (3-3) | 50 % (3-3) | 83 % (5-1) | 83 % (5-1) | miroir : 6/6 conclues | 33 % (2-4) | 100 % (6-0) | 67 % (4-2) | 50 % (3-3) | 83 % (5-1) | 83 % (5-1) | **69 %** (50-22) | 69 % |
| **La Batterie de la Baie** | 67 % (4-2) | 100 % (6-0) | 67 % (4-2) | 67 % (4-2) | 50 % (3-3) | 83 % (5-1) | 67 % (4-2) | miroir : 6/6 conclues | 83 % (5-1) | 100 % (6-0) | 67 % (4-2) | 83 % (5-1) | 83 % (5-1) | **76 %** (55-17) | 76 % |
| **La Peste rouge** | 33 % (2-4) | 100 % (6-0) | 33 % (2-4) | 17 % (1-5) | 17 % (1-5) | 33 % (2-4) | 0 % (0-6) | 17 % (1-5) | miroir : 6/6 conclues | 33 % (2-4) | 100 % (6-0) | 67 % (4-2) | 17 % (1-5) | **39 %** (28-44) | 39 % |
| **L'Atelier Desäng** | 17 % (1-5) | 100 % (6-0) | 17 % (1-5) | 50 % (3-3) | 33 % (2-4) | 83 % (5-1) | 33 % (2-4) | 0 % (0-6) | 67 % (4-2) | miroir : 6/6 conclues | 50 % (3-3) | 50 % (3-3) | 50 % (3-3) | **46 %** (33-39) | 46 % |
| **L'Aube d'Eraserias** | 100 % (6-0) | 67 % (4-2) | 0 % (0-6) | 50 % (3-3) | 0 % (0-6) | 83 % (5-1) | 50 % (3-3) | 33 % (2-4) | 0 % (0-6) | 50 % (3-3) | miroir : 6/6 conclues | 50 % (3-3) | 67 % (4-2) | **46 %** (33-39) | 46 % |
| **Le Pacte de chair** | 33 % (2-4) | 67 % (4-2) | 0 % (0-6) | 83 % (5-1) | 17 % (1-5) | 83 % (5-1) | 17 % (1-5) | 17 % (1-5) | 33 % (2-4) | 50 % (3-3) | 50 % (3-3) | miroir : 6/6 conclues | 67 % (4-2) | **43 %** (31-41) | 43 % |
| **La Brume des contrebandiers** | 17 % (1-5) | 67 % (4-2) | 17 % (1-5) | 17 % (1-5) | 83 % (5-1) | 67 % (4-2) | 17 % (1-5) | 17 % (1-5) | 83 % (5-1) | 50 % (3-3) | 33 % (2-4) | 33 % (2-4) | miroir : 6/6 conclues | **42 %** (30-42) | 42 % |

Classement (victoires) : La Batterie de la Baie 76 %, La Garde des Hommes 69 %, Les Pirates de la Baie 68 %, L'Essaim de la nuit 58 %, La Couronne d'épines 57 %, Le Bosquet sacré 56 %, L'Atelier Desäng 46 %, L'Aube d'Eraserias 46 %, Le Pacte de chair 43 %, La Brume des contrebandiers 42 %, La Peste rouge 39 %, La Crypte éternelle 35 %, La Toile de Khim Tay 15 %.

## Premier et second joueur

| Parties | Nombre | Le premier gagne | Le second gagne | Bloquées |
| --- | --- | --- | --- | --- |
| Toutes | 546 | 51 % | 49 % | 0 % |
| Miroirs (même deck des deux côtés) | 78 | 54 % | 46 % | 0 % |

## Fins de partie

- Le vrai Empereur adverse est éliminé : 546 (100 %).

Durée, en tours de joueur : 95 parties de 20 tours ou moins, 217 de 21 à 40, 201 de 41 à 60, 33 de 61 à 80, 0 de plus de 80 (la plus longue : 71 tours).

Parties bloquées (ou arrêtées au garde-fou de 1000 tours), par affiche : aucune.

Vrai Empereur du vainqueur : 12.0 PV restants en moyenne (de 3 à 10 au départ selon l'Empereur). Parties arrêtées : — PV en moyenne, 94 au plus haut.

Ressources non dépensées à la fin, par joueur : 24.1 PO et 63.9 faveurs en moyenne.

## Cartes

Taux de victoire du joueur qui a joué la carte au moins une fois dans la partie (parties bloquées exclues ; cartes jouées dans 14 parties ou plus : 173 sur 182 jouées). Une carte chère est jouée tard, donc plus souvent par le joueur qui a tenu : à lire avec prudence.

### Les 15 plus hautes

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Canon | Universelles | Commun pion | 54 | 83 % |
| Dynamite | Renanda | Commun sort | 54 | 81 % |
| Trébuchet | Universelles | Rare pion | 43 | 79 % |
| L'Humanité | Filitus | Épique pion | 38 | 79 % |
| Bélier | Universelles | Rare pion | 64 | 78 % |
| Capitaine Kraes Miakrevi | Filitus | Rare pion | 50 | 78 % |
| Catapulte | Universelles | Commun pion | 59 | 78 % |
| Caserne | Universelles | Commun bâtiment | 54 | 78 % |
| Hodora | Renanda | Épique bâtiment | 27 | 78 % |
| Canon supérieur | Universelles | Rare pion | 60 | 77 % |
| Canon de guerre | Universelles | Commun pion | 71 | 76 % |
| Sceau de garde | Filitus | Commun sort | 29 | 76 % |
| Longue vue | Renanda | Épique sort | 41 | 76 % |
| Tour à vapeur | Renanda | Commun pion | 44 | 75 % |
| Remparts de la cité | Universelles | Commun bâtiment | 78 | 73 % |

### Les 15 plus basses

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Tiseuse de toile | Khim Tay | Rare pion | 46 | 17 % |
| Araignée du Val'Helm | Khim Tay | Commun pion | 36 | 19 % |
| Mère pondeuse | Khim Tay | Rare pion | 20 | 20 % |
| Le passage d'Ornuk | Khim Tay | Commun bâtiment | 70 | 21 % |
| Crypte de la Cité Éternelle | Khim Tay | Épique bâtiment | 23 | 22 % |
| Chevaucheur d'araignée | Khim Tay | Commun pion | 68 | 22 % |
| Zarenror'Rith | Khim Tay | Épique pion | 36 | 22 % |
| Muraille noire | Khim Tay | Rare bâtiment | 50 | 24 % |
| Meaver'Sal | Khim Tay | Épique pion | 47 | 26 % |
| Œil de Khim Tay | Khim Tay | Épique sort | 43 | 26 % |
| Cité des exilés | Khim Tay | Commun bâtiment | 134 | 28 % |
| Huacoàlt | Khim Tay | Épique pion | 34 | 29 % |
| Funérailles | Khim Tay | Rare sort | 56 | 30 % |
| Sirius Brimstone | Khim Tay | Rare pion | 55 | 31 % |
| Neona Raxh | Renanda | Épique pion | 42 | 31 % |

Cartes des decks de départ jamais jouées par l'IA dans une partie décidée (10) : Scarification, Couvée, Pris dans la toile, Champ de mines, Abordage, Oubli, Nécromancie, Pandémie, Rouage sacré, Trêve.
