# Simulations : decks de départ, premier et second joueur

Produit par `npm run tournoi -- 3 1 --beta --styles --sans-limite --rapport` : 198 parties complètes jouées par l'IA de `src/simulation/partie.ts` entre les decks de départ (`data/decks-depart.json`), avec les règles du mode Beta test (`data/beta-test.json` : plateau de 9 rangées, actifs sans limite par tour, pions arrivés ce tour sans attaque contre les Empereurs).

L'IA ne regarde qu'un coup en avant, ne bluffe pas et sous-joue les cartes dont l'intérêt est indirect : ces chiffres comparent les decks entre eux, ils ne remplacent pas des parties entre joueurs.

Style de l'IA selon l'archétype du deck : La Couronne d'épines agressive, La Toile de Khim Tay agressive, Les Pirates de la Baie équilibrée, Le Bosquet sacré contrôle, L'Essaim de la nuit agressive, La Crypte éternelle équilibrée, La Garde des Hommes équilibrée, La Batterie de la Baie contrôle, La Peste rouge agressive, L'Atelier Desäng équilibrée, L'Aube d'Eraserias contrôle.

Parties jouées jusqu'au bout, sans limite de tours : un deck vide fait subir la fatigue. Seule exception, une partie bloquée est arrêtée et comptée nulle : les deux decks vides, aucun pion ni bâtiment éliminé et aucun Empereur blessé pendant 60 tours de joueur (par exemple un Empereur qui se soigne plus vite que la fatigue, sur un plateau où plus personne n'attaque).

## Decks

3 parties par affiche ; 18.2 tours par joueur en moyenne ; 0 % de parties bloquées.

Victoires du deck de la ligne contre celui de la colonne : pourcentage des parties, puis victoires et défaites (le reste : parties bloquées). « Aux points » compte les parties arrêtées où ce deck dominait nettement, avec les victoires.

| | La Couronne d'épines | La Toile de Khim Tay | Les Pirates de la Baie | Le Bosquet sacré | L'Essaim de la nuit | La Crypte éternelle | La Garde des Hommes | La Batterie de la Baie | La Peste rouge | L'Atelier Desäng | L'Aube d'Eraserias | Total | Aux points |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **La Couronne d'épines** | miroir : 3/3 conclues | 100 % (3-0) | 67 % (2-1) | 67 % (2-1) | 33 % (1-2) | 100 % (3-0) | 0 % (0-3) | 33 % (1-2) | 100 % (3-0) | 33 % (1-2) | 0 % (0-3) | **53 %** (16-14) | 53 % |
| **La Toile de Khim Tay** | 0 % (0-3) | miroir : 3/3 conclues | 0 % (0-3) | 67 % (2-1) | 0 % (0-3) | 67 % (2-1) | 33 % (1-2) | 0 % (0-3) | 33 % (1-2) | 67 % (2-1) | 33 % (1-2) | **30 %** (9-21) | 30 % |
| **Les Pirates de la Baie** | 33 % (1-2) | 100 % (3-0) | miroir : 3/3 conclues | 67 % (2-1) | 67 % (2-1) | 100 % (3-0) | 67 % (2-1) | 33 % (1-2) | 100 % (3-0) | 100 % (3-0) | 67 % (2-1) | **73 %** (22-8) | 73 % |
| **Le Bosquet sacré** | 33 % (1-2) | 33 % (1-2) | 33 % (1-2) | miroir : 3/3 conclues | 0 % (0-3) | 100 % (3-0) | 33 % (1-2) | 0 % (0-3) | 100 % (3-0) | 33 % (1-2) | 67 % (2-1) | **43 %** (13-17) | 43 % |
| **L'Essaim de la nuit** | 67 % (2-1) | 100 % (3-0) | 33 % (1-2) | 100 % (3-0) | miroir : 3/3 conclues | 67 % (2-1) | 100 % (3-0) | 33 % (1-2) | 100 % (3-0) | 67 % (2-1) | 67 % (2-1) | **73 %** (22-8) | 73 % |
| **La Crypte éternelle** | 0 % (0-3) | 33 % (1-2) | 0 % (0-3) | 0 % (0-3) | 33 % (1-2) | miroir : 3/3 conclues | 0 % (0-3) | 0 % (0-3) | 67 % (2-1) | 0 % (0-3) | 0 % (0-3) | **13 %** (4-26) | 13 % |
| **La Garde des Hommes** | 100 % (3-0) | 67 % (2-1) | 33 % (1-2) | 67 % (2-1) | 0 % (0-3) | 100 % (3-0) | miroir : 3/3 conclues | 0 % (0-3) | 67 % (2-1) | 100 % (3-0) | 33 % (1-2) | **57 %** (17-13) | 57 % |
| **La Batterie de la Baie** | 67 % (2-1) | 100 % (3-0) | 67 % (2-1) | 100 % (3-0) | 67 % (2-1) | 100 % (3-0) | 100 % (3-0) | miroir : 3/3 conclues | 100 % (3-0) | 67 % (2-1) | 100 % (3-0) | **87 %** (26-4) | 87 % |
| **La Peste rouge** | 0 % (0-3) | 67 % (2-1) | 0 % (0-3) | 0 % (0-3) | 0 % (0-3) | 33 % (1-2) | 33 % (1-2) | 0 % (0-3) | miroir : 3/3 conclues | 33 % (1-2) | 0 % (0-3) | **17 %** (5-25) | 17 % |
| **L'Atelier Desäng** | 67 % (2-1) | 33 % (1-2) | 0 % (0-3) | 67 % (2-1) | 33 % (1-2) | 100 % (3-0) | 0 % (0-3) | 33 % (1-2) | 67 % (2-1) | miroir : 3/3 conclues | 33 % (1-2) | **43 %** (13-17) | 43 % |
| **L'Aube d'Eraserias** | 100 % (3-0) | 67 % (2-1) | 33 % (1-2) | 33 % (1-2) | 33 % (1-2) | 100 % (3-0) | 67 % (2-1) | 0 % (0-3) | 100 % (3-0) | 67 % (2-1) | miroir : 3/3 conclues | **60 %** (18-12) | 60 % |

Classement (victoires) : La Batterie de la Baie 87 %, Les Pirates de la Baie 73 %, L'Essaim de la nuit 73 %, L'Aube d'Eraserias 60 %, La Garde des Hommes 57 %, La Couronne d'épines 53 %, Le Bosquet sacré 43 %, L'Atelier Desäng 43 %, La Toile de Khim Tay 30 %, La Peste rouge 17 %, La Crypte éternelle 13 %.

## Premier et second joueur

| Parties | Nombre | Le premier gagne | Le second gagne | Bloquées |
| --- | --- | --- | --- | --- |
| Toutes | 198 | 56 % | 44 % | 0 % |
| Miroirs (même deck des deux côtés) | 33 | 61 % | 39 % | 0 % |

## Fins de partie

- Le vrai Empereur adverse est éliminé : 198 (100 %).

Durée, en tours de joueur : 37 parties de 20 tours ou moins, 83 de 21 à 40, 66 de 41 à 60, 12 de 61 à 80, 0 de plus de 80 (la plus longue : 70 tours).

Parties bloquées (ou arrêtées au garde-fou de 1000 tours), par affiche : aucune.

Vrai Empereur du vainqueur : 12.0 PV restants en moyenne (de 3 à 10 au départ selon l'Empereur). Parties arrêtées : — PV en moyenne, 116 au plus haut.

Ressources non dépensées à la fin, par joueur : 19.5 PO et 54.2 faveurs en moyenne.

## Cartes

Taux de victoire du joueur qui a joué la carte au moins une fois dans la partie (parties bloquées exclues ; cartes jouées dans 8 parties ou plus : 155 sur 170 jouées). Une carte chère est jouée tard, donc plus souvent par le joueur qui a tenu : à lire avec prudence.

### Les 15 plus hautes

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Za'Lelelele | Héra | Épique pion | 9 | 89 % |
| Trébuchet | Universelles | Rare pion | 17 | 88 % |
| Cité Rouge | Héra | Rare bâtiment | 16 | 88 % |
| Canon | Universelles | Commun pion | 16 | 88 % |
| Bel'Gu - Garde royale | Héra | Rare pion | 8 | 88 % |
| L'Humanité | Filitus | Épique pion | 16 | 88 % |
| Longue vue | Renanda | Épique sort | 14 | 86 % |
| Canon de guerre | Universelles | Commun pion | 24 | 83 % |
| Remparts de la cité | Universelles | Commun bâtiment | 29 | 83 % |
| Capitaine Kraes Miakrevi | Filitus | Rare pion | 22 | 82 % |
| Catapulte | Universelles | Commun pion | 22 | 82 % |
| Caserne | Universelles | Commun bâtiment | 21 | 81 % |
| Dynamite | Renanda | Commun sort | 20 | 80 % |
| Mer des naufragés | Renanda | Commun bâtiment | 61 | 79 % |
| Ödos - Père des titans | Renanda | Épique pion | 37 | 78 % |

### Les 15 plus basses

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Oracle de l'Empire | Khim Tay | Commun pion | 13 | 8 % |
| Crypte de la Cité Éternelle | Khim Tay | Épique bâtiment | 9 | 11 % |
| Don de mort | Khim Tay | Rare sort | 8 | 13 % |
| Tireur réanimé | Khim Tay | Rare pion | 25 | 16 % |
| Huacoàlt | Khim Tay | Épique pion | 18 | 17 % |
| Pâturage éternel | Khim Tay | Commun bâtiment | 34 | 18 % |
| Voile noire | Khim Tay | Commun pion | 27 | 19 % |
| Meaver'Sal | Khim Tay | Épique pion | 21 | 19 % |
| Bourreau | Khim Tay | Commun pion | 31 | 19 % |
| Fossoyeur du Val'Naär | Khim Tay | Rare pion | 35 | 20 % |
| Tueur à gages | Khim Tay | Commun pion | 29 | 21 % |
| Champ pestiféré | Héra | Commun bâtiment | 30 | 23 % |
| Umburz - la Contagion | Héra | Épique pion | 17 | 24 % |
| Muraille noire | Khim Tay | Rare bâtiment | 20 | 25 % |
| Loup Le Baud | Khim Tay | Rare pion | 12 | 25 % |

Cartes des decks de départ jamais jouées par l'IA dans une partie décidée (9) : Scarification, Pris dans la toile, Champ de mines, Abordage, Oubli, Nécromancie, Née pour tuer, Rouage sacré, Trêve.
