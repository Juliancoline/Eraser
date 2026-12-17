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
| **La Couronne d'épines** | miroir : 3/3 conclues | 100 % (3-0) | 67 % (2-1) | 67 % (2-1) | 33 % (1-2) | 100 % (3-0) | 0 % (0-3) | 33 % (1-2) | 100 % (3-0) | 67 % (2-1) | 0 % (0-3) | **57 %** (17-13) | 57 % |
| **La Toile de Khim Tay** | 0 % (0-3) | miroir : 3/3 conclues | 0 % (0-3) | 67 % (2-1) | 0 % (0-3) | 0 % (0-3) | 33 % (1-2) | 0 % (0-3) | 0 % (0-3) | 100 % (3-0) | 33 % (1-2) | **23 %** (7-23) | 23 % |
| **Les Pirates de la Baie** | 33 % (1-2) | 100 % (3-0) | miroir : 3/3 conclues | 100 % (3-0) | 67 % (2-1) | 67 % (2-1) | 67 % (2-1) | 33 % (1-2) | 100 % (3-0) | 67 % (2-1) | 100 % (3-0) | **73 %** (22-8) | 73 % |
| **Le Bosquet sacré** | 33 % (1-2) | 33 % (1-2) | 0 % (0-3) | miroir : 3/3 conclues | 0 % (0-3) | 100 % (3-0) | 33 % (1-2) | 0 % (0-3) | 67 % (2-1) | 67 % (2-1) | 67 % (2-1) | **40 %** (12-18) | 40 % |
| **L'Essaim de la nuit** | 67 % (2-1) | 100 % (3-0) | 33 % (1-2) | 100 % (3-0) | miroir : 3/3 conclues | 33 % (1-2) | 100 % (3-0) | 33 % (1-2) | 100 % (3-0) | 67 % (2-1) | 67 % (2-1) | **70 %** (21-9) | 70 % |
| **La Crypte éternelle** | 0 % (0-3) | 100 % (3-0) | 33 % (1-2) | 0 % (0-3) | 67 % (2-1) | miroir : 3/3 conclues | 33 % (1-2) | 33 % (1-2) | 100 % (3-0) | 33 % (1-2) | 0 % (0-3) | **40 %** (12-18) | 40 % |
| **La Garde des Hommes** | 100 % (3-0) | 67 % (2-1) | 33 % (1-2) | 67 % (2-1) | 0 % (0-3) | 67 % (2-1) | miroir : 3/3 conclues | 0 % (0-3) | 67 % (2-1) | 67 % (2-1) | 33 % (1-2) | **50 %** (15-15) | 50 % |
| **La Batterie de la Baie** | 67 % (2-1) | 100 % (3-0) | 67 % (2-1) | 100 % (3-0) | 67 % (2-1) | 67 % (2-1) | 100 % (3-0) | miroir : 3/3 conclues | 100 % (3-0) | 33 % (1-2) | 67 % (2-1) | **77 %** (23-7) | 77 % |
| **La Peste rouge** | 0 % (0-3) | 100 % (3-0) | 0 % (0-3) | 33 % (1-2) | 0 % (0-3) | 0 % (0-3) | 33 % (1-2) | 0 % (0-3) | miroir : 3/3 conclues | 67 % (2-1) | 67 % (2-1) | **30 %** (9-21) | 30 % |
| **L'Atelier Desäng** | 33 % (1-2) | 0 % (0-3) | 33 % (1-2) | 33 % (1-2) | 33 % (1-2) | 67 % (2-1) | 33 % (1-2) | 67 % (2-1) | 33 % (1-2) | miroir : 3/3 conclues | 0 % (0-3) | **33 %** (10-20) | 33 % |
| **L'Aube d'Eraserias** | 100 % (3-0) | 67 % (2-1) | 0 % (0-3) | 33 % (1-2) | 33 % (1-2) | 100 % (3-0) | 67 % (2-1) | 33 % (1-2) | 33 % (1-2) | 100 % (3-0) | miroir : 3/3 conclues | **57 %** (17-13) | 57 % |

Classement (victoires) : La Batterie de la Baie 77 %, Les Pirates de la Baie 73 %, L'Essaim de la nuit 70 %, La Couronne d'épines 57 %, L'Aube d'Eraserias 57 %, La Garde des Hommes 50 %, Le Bosquet sacré 40 %, La Crypte éternelle 40 %, L'Atelier Desäng 33 %, La Peste rouge 30 %, La Toile de Khim Tay 23 %.

## Premier et second joueur

| Parties | Nombre | Le premier gagne | Le second gagne | Bloquées |
| --- | --- | --- | --- | --- |
| Toutes | 198 | 54 % | 46 % | 0 % |
| Miroirs (même deck des deux côtés) | 33 | 58 % | 42 % | 0 % |

## Fins de partie

- Le vrai Empereur adverse est éliminé : 198 (100 %).

Durée, en tours de joueur : 36 parties de 20 tours ou moins, 83 de 21 à 40, 67 de 41 à 60, 12 de 61 à 80, 0 de plus de 80 (la plus longue : 67 tours).

Parties bloquées (ou arrêtées au garde-fou de 1000 tours), par affiche : aucune.

Vrai Empereur du vainqueur : 11.5 PV restants en moyenne (de 3 à 10 au départ selon l'Empereur). Parties arrêtées : — PV en moyenne, 116 au plus haut.

Ressources non dépensées à la fin, par joueur : 19.9 PO et 54.7 faveurs en moyenne.

## Cartes

Taux de victoire du joueur qui a joué la carte au moins une fois dans la partie (parties bloquées exclues ; cartes jouées dans 8 parties ou plus : 156 sur 167 jouées). Une carte chère est jouée tard, donc plus souvent par le joueur qui a tenu : à lire avec prudence.

### Les 15 plus hautes

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Za'Lelelele | Héra | Épique pion | 9 | 100 % |
| Trébuchet | Universelles | Rare pion | 16 | 94 % |
| L'Humanité | Filitus | Épique pion | 13 | 92 % |
| Bel'Gu - Garde royale | Héra | Rare pion | 9 | 89 % |
| Cité Rouge | Héra | Rare bâtiment | 16 | 88 % |
| Longue vue | Renanda | Épique sort | 15 | 87 % |
| Tour à vapeur | Renanda | Commun pion | 15 | 87 % |
| Dynamite | Renanda | Commun sort | 22 | 86 % |
| Ödos - Père des titans | Renanda | Épique pion | 36 | 86 % |
| Canon | Universelles | Commun pion | 14 | 86 % |
| Âpreté | Khim Tay | Épique pion | 13 | 85 % |
| Caserne | Universelles | Commun bâtiment | 18 | 83 % |
| Canon de guerre | Universelles | Commun pion | 24 | 83 % |
| Capitaine Kraes Miakrevi | Filitus | Rare pion | 23 | 83 % |
| Catapulte | Universelles | Commun pion | 21 | 81 % |

### Les 15 plus basses

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Zarenror'Rith | Khim Tay | Épique pion | 16 | 19 % |
| Œil de Khim Tay | Khim Tay | Épique sort | 18 | 22 % |
| Le passage d'Ornuk | Khim Tay | Commun bâtiment | 27 | 22 % |
| Meerymah - Tueuse de dieu | Renanda | Épique pion | 17 | 24 % |
| Chevaucheur d'araignée | Khim Tay | Commun pion | 30 | 27 % |
| Prêtre Rouge | Héra | Commun pion | 30 | 27 % |
| Leopold De Ponce | Renanda | Épique pion | 22 | 27 % |
| Moine Maïk | Renanda | Rare pion | 29 | 28 % |
| Qhaaris - L'harmonie | Renanda | Rare pion | 23 | 30 % |
| Sœur des feuilles | Filitus | Rare pion | 23 | 30 % |
| Sirius Brimstone | Khim Tay | Rare pion | 23 | 30 % |
| Méduse de Nash | Renanda | Commun pion | 26 | 31 % |
| Loup Le Baud | Khim Tay | Rare pion | 13 | 31 % |
| Filia Arfirus | Renanda | Commun pion | 19 | 32 % |
| Champ pestiféré | Héra | Commun bâtiment | 25 | 32 % |

Cartes des decks de départ jamais jouées par l'IA dans une partie décidée (11) : Scarification, Couvée, Pris dans la toile, Anemos, Champ de mines, Abordage, Oubli, Nécromancie, Pandémie, Rouage sacré, Trêve.
