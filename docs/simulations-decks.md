# Simulations : decks de départ, premier et second joueur

Produit par `npm run tournoi -- 6 1 --beta --styles --sans-limite --rapport` : 630 parties complètes jouées par l'IA de `src/simulation/partie.ts` entre les decks de départ (`data/decks-depart.json`), avec les règles du mode Beta test (`data/beta-test.json` : plateau de 9 rangées, actifs sans limite par tour, pions arrivés ce tour sans attaque contre les Empereurs).

L'IA ne regarde qu'un coup en avant, ne bluffe pas et sous-joue les cartes dont l'intérêt est indirect : ces chiffres comparent les decks entre eux, ils ne remplacent pas des parties entre joueurs.

Style de l'IA selon l'archétype du deck : La Couronne d'épines agressive, La Toile de Khim Tay agressive, Les Pirates de la Baie équilibrée, Le Bosquet sacré contrôle, L'Essaim de la nuit agressive, La Crypte éternelle équilibrée, La Garde des Hommes équilibrée, La Batterie de la Baie contrôle, La Peste rouge agressive, L'Atelier Desäng équilibrée, L'Aube d'Eraserias contrôle, Le Pacte de chair équilibrée, La Brume des contrebandiers agressive, Les Yeux du Val'Helm équilibrée.

Parties jouées jusqu'au bout, sans limite de tours : un deck vide fait subir la fatigue. Seule exception, une partie bloquée est arrêtée et comptée nulle : les deux decks vides, aucun pion ni bâtiment éliminé et aucun Empereur blessé pendant 60 tours de joueur (par exemple un Empereur qui se soigne plus vite que la fatigue, sur un plateau où plus personne n'attaque).

## Decks

6 parties par affiche ; 17.8 tours par joueur en moyenne ; 0 % de parties bloquées.

Victoires du deck de la ligne contre celui de la colonne : pourcentage des parties, puis victoires et défaites (le reste : parties bloquées). « Aux points » compte les parties arrêtées où ce deck dominait nettement, avec les victoires.

| | La Couronne d'épines | La Toile de Khim Tay | Les Pirates de la Baie | Le Bosquet sacré | L'Essaim de la nuit | La Crypte éternelle | La Garde des Hommes | La Batterie de la Baie | La Peste rouge | L'Atelier Desäng | L'Aube d'Eraserias | Le Pacte de chair | La Brume des contrebandiers | Les Yeux du Val'Helm | Total | Aux points |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **La Couronne d'épines** | miroir : 6/6 conclues | 67 % (4-2) | 33 % (2-4) | 50 % (3-3) | 50 % (3-3) | 67 % (4-2) | 17 % (1-5) | 67 % (4-2) | 67 % (4-2) | 100 % (6-0) | 17 % (1-5) | 50 % (3-3) | 83 % (5-1) | 100 % (6-0) | **59 %** (46-32) | 59 % |
| **La Toile de Khim Tay** | 33 % (2-4) | miroir : 6/6 conclues | 67 % (4-2) | 50 % (3-3) | 17 % (1-5) | 67 % (4-2) | 50 % (3-3) | 33 % (2-4) | 83 % (5-1) | 33 % (2-4) | 33 % (2-4) | 83 % (5-1) | 17 % (1-5) | 67 % (4-2) | **49 %** (38-40) | 49 % |
| **Les Pirates de la Baie** | 67 % (4-2) | 33 % (2-4) | miroir : 6/6 conclues | 50 % (3-3) | 33 % (2-4) | 67 % (4-2) | 50 % (3-3) | 67 % (4-2) | 83 % (5-1) | 67 % (4-2) | 83 % (5-1) | 83 % (5-1) | 50 % (3-3) | 67 % (4-2) | **62 %** (48-30) | 62 % |
| **Le Bosquet sacré** | 50 % (3-3) | 50 % (3-3) | 50 % (3-3) | miroir : 6/6 conclues | 33 % (2-4) | 67 % (4-2) | 50 % (3-3) | 0 % (0-6) | 100 % (6-0) | 33 % (2-4) | 17 % (1-5) | 50 % (3-3) | 83 % (5-1) | 67 % (4-2) | **50 %** (39-39) | 50 % |
| **L'Essaim de la nuit** | 50 % (3-3) | 83 % (5-1) | 67 % (4-2) | 67 % (4-2) | miroir : 6/6 conclues | 33 % (2-4) | 0 % (0-6) | 67 % (4-2) | 83 % (5-1) | 50 % (3-3) | 67 % (4-2) | 100 % (6-0) | 83 % (5-1) | 67 % (4-2) | **63 %** (49-29) | 63 % |
| **La Crypte éternelle** | 33 % (2-4) | 33 % (2-4) | 33 % (2-4) | 33 % (2-4) | 67 % (4-2) | miroir : 6/6 conclues | 17 % (1-5) | 33 % (2-4) | 67 % (4-2) | 33 % (2-4) | 0 % (0-6) | 17 % (1-5) | 0 % (0-6) | 50 % (3-3) | **32 %** (25-53) | 32 % |
| **La Garde des Hommes** | 83 % (5-1) | 50 % (3-3) | 50 % (3-3) | 50 % (3-3) | 100 % (6-0) | 83 % (5-1) | miroir : 6/6 conclues | 17 % (1-5) | 100 % (6-0) | 67 % (4-2) | 17 % (1-5) | 67 % (4-2) | 100 % (6-0) | 83 % (5-1) | **67 %** (52-26) | 67 % |
| **La Batterie de la Baie** | 33 % (2-4) | 67 % (4-2) | 33 % (2-4) | 100 % (6-0) | 33 % (2-4) | 67 % (4-2) | 83 % (5-1) | miroir : 6/6 conclues | 83 % (5-1) | 67 % (4-2) | 67 % (4-2) | 67 % (4-2) | 67 % (4-2) | 67 % (4-2) | **64 %** (50-28) | 64 % |
| **La Peste rouge** | 33 % (2-4) | 17 % (1-5) | 17 % (1-5) | 0 % (0-6) | 17 % (1-5) | 33 % (2-4) | 0 % (0-6) | 17 % (1-5) | miroir : 6/6 conclues | 50 % (3-3) | 33 % (2-4) | 100 % (6-0) | 50 % (3-3) | 50 % (3-3) | **32 %** (25-53) | 32 % |
| **L'Atelier Desäng** | 0 % (0-6) | 67 % (4-2) | 33 % (2-4) | 67 % (4-2) | 50 % (3-3) | 67 % (4-2) | 33 % (2-4) | 33 % (2-4) | 50 % (3-3) | miroir : 6/6 conclues | 83 % (5-1) | 83 % (5-1) | 83 % (5-1) | 67 % (4-2) | **55 %** (43-35) | 55 % |
| **L'Aube d'Eraserias** | 83 % (5-1) | 67 % (4-2) | 17 % (1-5) | 83 % (5-1) | 33 % (2-4) | 100 % (6-0) | 83 % (5-1) | 33 % (2-4) | 67 % (4-2) | 17 % (1-5) | miroir : 6/6 conclues | 50 % (3-3) | 67 % (4-2) | 83 % (5-1) | **60 %** (47-31) | 60 % |
| **Le Pacte de chair** | 50 % (3-3) | 17 % (1-5) | 17 % (1-5) | 50 % (3-3) | 0 % (0-6) | 83 % (5-1) | 33 % (2-4) | 33 % (2-4) | 0 % (0-6) | 17 % (1-5) | 50 % (3-3) | miroir : 6/6 conclues | 83 % (5-1) | 17 % (1-5) | **35 %** (27-51) | 35 % |
| **La Brume des contrebandiers** | 17 % (1-5) | 83 % (5-1) | 50 % (3-3) | 17 % (1-5) | 17 % (1-5) | 100 % (6-0) | 0 % (0-6) | 33 % (2-4) | 50 % (3-3) | 17 % (1-5) | 33 % (2-4) | 17 % (1-5) | miroir : 6/6 conclues | 67 % (4-2) | **38 %** (30-48) | 38 % |
| **Les Yeux du Val'Helm** | 0 % (0-6) | 33 % (2-4) | 33 % (2-4) | 33 % (2-4) | 33 % (2-4) | 50 % (3-3) | 17 % (1-5) | 33 % (2-4) | 50 % (3-3) | 33 % (2-4) | 17 % (1-5) | 83 % (5-1) | 33 % (2-4) | miroir : 6/6 conclues | **35 %** (27-51) | 35 % |

Classement (victoires) : La Garde des Hommes 67 %, La Batterie de la Baie 64 %, L'Essaim de la nuit 63 %, Les Pirates de la Baie 62 %, L'Aube d'Eraserias 60 %, La Couronne d'épines 59 %, L'Atelier Desäng 55 %, Le Bosquet sacré 50 %, La Toile de Khim Tay 49 %, La Brume des contrebandiers 38 %, Le Pacte de chair 35 %, Les Yeux du Val'Helm 35 %, La Crypte éternelle 32 %, La Peste rouge 32 %.

## Premier et second joueur

| Parties | Nombre | Le premier gagne | Le second gagne | Bloquées |
| --- | --- | --- | --- | --- |
| Toutes | 630 | 53 % | 47 % | 0 % |
| Miroirs (même deck des deux côtés) | 84 | 38 % | 62 % | 0 % |

## Fins de partie

- Le vrai Empereur adverse est éliminé : 630 (100 %).

Durée, en tours de joueur : 125 parties de 20 tours ou moins, 250 de 21 à 40, 234 de 41 à 60, 21 de 61 à 80, 0 de plus de 80 (la plus longue : 71 tours).

Parties bloquées (ou arrêtées au garde-fou de 1000 tours), par affiche : aucune.

Vrai Empereur du vainqueur : 9.2 PV restants en moyenne (de 3 à 10 au départ selon l'Empereur). Parties arrêtées : — PV en moyenne, 51 au plus haut.

Ressources non dépensées à la fin, par joueur : 20.7 PO et 54.4 faveurs en moyenne.

## Cartes

Taux de victoire du joueur qui a joué la carte au moins une fois dans la partie (parties bloquées exclues ; cartes jouées dans 16 parties ou plus : 182 sur 190 jouées). Une carte chère est jouée tard, donc plus souvent par le joueur qui a tenu : à lire avec prudence.

### Les 15 plus hautes

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Trébuchet | Universelles | Commun pion | 26 | 85 % |
| Za'Lelelele | Héra | Épique pion | 31 | 84 % |
| Caserne | Universelles | Commun bâtiment | 54 | 81 % |
| L'Humanité | Filitus | Épique pion | 42 | 81 % |
| Z'bela - le Traître | Héra | Rare pion | 24 | 79 % |
| Catapulte | Universelles | Rare pion | 43 | 77 % |
| Tour à vapeur | Renanda | Commun pion | 42 | 76 % |
| Canon | Universelles | Commun pion | 46 | 76 % |
| Longue vue | Renanda | Épique sort | 37 | 76 % |
| Sceau de garde | Filitus | Commun sort | 35 | 74 % |
| Cité Rouge | Héra | Rare bâtiment | 42 | 74 % |
| Âpreté | Khim Tay | Épique pion | 34 | 74 % |
| Canon supérieur | Universelles | Rare pion | 56 | 73 % |
| Bélier | Universelles | Rare pion | 58 | 72 % |
| Clonage | Héra | Rare sort | 38 | 71 % |

### Les 15 plus basses

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Neona Raxh | Renanda | Épique pion | 46 | 11 % |
| Saa Vie - Roi des Immortelles  | Khim Tay | Épique pion | 18 | 22 % |
| Huacoàlt | Khim Tay | Épique pion | 41 | 24 % |
| Rotas Qhat | Renanda | Épique pion | 64 | 25 % |
| Crypte de la Cité Éternelle | Khim Tay | Épique bâtiment | 22 | 27 % |
| Meaver'Sal | Khim Tay | Épique pion | 54 | 28 % |
| Loup Le Baud | Khim Tay | Rare pion | 83 | 29 % |
| Tueur à gages | Khim Tay | Commun pion | 148 | 30 % |
| Cité turquoise | Khim Tay | Rare bâtiment | 73 | 32 % |
| Destruction | Héra | Épique pion | 19 | 32 % |
| Amélia Rasdera | Héra | Rare pion | 19 | 32 % |
| Moisson | Khim Tay | Commun sort | 97 | 33 % |
| Sieg Korvin | Renanda | Rare pion | 72 | 33 % |
| Bourreau | Khim Tay | Commun pion | 81 | 33 % |
| Fossoyeur du Val'Naär | Khim Tay | Rare pion | 84 | 33 % |

Cartes des decks de départ jamais jouées par l'IA dans une partie décidée (10) : Scarification, Pris dans la toile, Champ de mines, Abordage, Oubli, Terres des nuits Eternelles. , Pandémie, Rouage sacré, Trêve, Vérité.
