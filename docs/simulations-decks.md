# Simulations : decks de départ, premier et second joueur

Produit par `npm run tournoi -- 6 1 --beta --styles --sans-limite --rapport` : 630 parties complètes jouées par l'IA de `src/simulation/partie.ts` entre les decks de départ (`data/decks-depart.json`), avec les règles du mode Beta test (`data/beta-test.json` : plateau de 9 rangées, actifs sans limite par tour, pions arrivés ce tour sans attaque contre les Empereurs).

L'IA ne regarde qu'un coup en avant, ne bluffe pas et sous-joue les cartes dont l'intérêt est indirect : ces chiffres comparent les decks entre eux, ils ne remplacent pas des parties entre joueurs.

Style de l'IA selon l'archétype du deck : La Couronne d'épines agressive, La Toile de Khim Tay agressive, Les Pirates de la Baie équilibrée, Le Bosquet sacré contrôle, L'Essaim de la nuit agressive, La Crypte éternelle équilibrée, La Garde des Hommes équilibrée, La Batterie de la Baie contrôle, La Peste rouge agressive, L'Atelier Desäng équilibrée, L'Aube d'Eraserias contrôle, Le Pacte de chair équilibrée, La Brume des contrebandiers agressive, Les Yeux du Val'Helm équilibrée.

Parties jouées jusqu'au bout, sans limite de tours : un deck vide fait subir la fatigue. Seule exception, une partie bloquée est arrêtée et comptée nulle : les deux decks vides, aucun pion ni bâtiment éliminé et aucun Empereur blessé pendant 60 tours de joueur (par exemple un Empereur qui se soigne plus vite que la fatigue, sur un plateau où plus personne n'attaque).

## Decks

6 parties par affiche ; 18.2 tours par joueur en moyenne ; 0 % de parties bloquées.

Victoires du deck de la ligne contre celui de la colonne : pourcentage des parties, puis victoires et défaites (le reste : parties bloquées). « Aux points » compte les parties arrêtées où ce deck dominait nettement, avec les victoires.

| | La Couronne d'épines | La Toile de Khim Tay | Les Pirates de la Baie | Le Bosquet sacré | L'Essaim de la nuit | La Crypte éternelle | La Garde des Hommes | La Batterie de la Baie | La Peste rouge | L'Atelier Desäng | L'Aube d'Eraserias | Le Pacte de chair | La Brume des contrebandiers | Les Yeux du Val'Helm | Total | Aux points |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **La Couronne d'épines** | miroir : 6/6 conclues | 100 % (6-0) | 50 % (3-3) | 33 % (2-4) | 50 % (3-3) | 67 % (4-2) | 50 % (3-3) | 33 % (2-4) | 67 % (4-2) | 83 % (5-1) | 0 % (0-6) | 67 % (4-2) | 83 % (5-1) | 100 % (6-0) | **60 %** (47-31) | 60 % |
| **La Toile de Khim Tay** | 0 % (0-6) | miroir : 6/6 conclues | 0 % (0-6) | 17 % (1-5) | 0 % (0-6) | 17 % (1-5) | 0 % (0-6) | 0 % (0-6) | 17 % (1-5) | 50 % (3-3) | 0 % (0-6) | 50 % (3-3) | 17 % (1-5) | 33 % (2-4) | **15 %** (12-66) | 15 % |
| **Les Pirates de la Baie** | 50 % (3-3) | 100 % (6-0) | miroir : 6/6 conclues | 67 % (4-2) | 33 % (2-4) | 100 % (6-0) | 50 % (3-3) | 67 % (4-2) | 83 % (5-1) | 67 % (4-2) | 83 % (5-1) | 83 % (5-1) | 33 % (2-4) | 67 % (4-2) | **68 %** (53-25) | 68 % |
| **Le Bosquet sacré** | 67 % (4-2) | 83 % (5-1) | 33 % (2-4) | miroir : 6/6 conclues | 67 % (4-2) | 83 % (5-1) | 33 % (2-4) | 33 % (2-4) | 83 % (5-1) | 33 % (2-4) | 33 % (2-4) | 33 % (2-4) | 83 % (5-1) | 50 % (3-3) | **55 %** (43-35) | 55 % |
| **L'Essaim de la nuit** | 50 % (3-3) | 100 % (6-0) | 67 % (4-2) | 33 % (2-4) | miroir : 6/6 conclues | 33 % (2-4) | 50 % (3-3) | 50 % (3-3) | 83 % (5-1) | 50 % (3-3) | 83 % (5-1) | 100 % (6-0) | 67 % (4-2) | 67 % (4-2) | **64 %** (50-28) | 64 % |
| **La Crypte éternelle** | 33 % (2-4) | 83 % (5-1) | 0 % (0-6) | 17 % (1-5) | 67 % (4-2) | miroir : 6/6 conclues | 17 % (1-5) | 17 % (1-5) | 67 % (4-2) | 33 % (2-4) | 0 % (0-6) | 0 % (0-6) | 33 % (2-4) | 33 % (2-4) | **31 %** (24-54) | 31 % |
| **La Garde des Hommes** | 50 % (3-3) | 100 % (6-0) | 50 % (3-3) | 67 % (4-2) | 50 % (3-3) | 83 % (5-1) | miroir : 6/6 conclues | 17 % (1-5) | 67 % (4-2) | 67 % (4-2) | 50 % (3-3) | 83 % (5-1) | 100 % (6-0) | 67 % (4-2) | **65 %** (51-27) | 65 % |
| **La Batterie de la Baie** | 67 % (4-2) | 100 % (6-0) | 33 % (2-4) | 67 % (4-2) | 50 % (3-3) | 83 % (5-1) | 83 % (5-1) | miroir : 6/6 conclues | 83 % (5-1) | 83 % (5-1) | 83 % (5-1) | 83 % (5-1) | 83 % (5-1) | 50 % (3-3) | **73 %** (57-21) | 73 % |
| **La Peste rouge** | 33 % (2-4) | 83 % (5-1) | 17 % (1-5) | 17 % (1-5) | 17 % (1-5) | 33 % (2-4) | 33 % (2-4) | 17 % (1-5) | miroir : 6/6 conclues | 67 % (4-2) | 17 % (1-5) | 67 % (4-2) | 50 % (3-3) | 50 % (3-3) | **38 %** (30-48) | 38 % |
| **L'Atelier Desäng** | 17 % (1-5) | 50 % (3-3) | 33 % (2-4) | 67 % (4-2) | 50 % (3-3) | 67 % (4-2) | 33 % (2-4) | 17 % (1-5) | 33 % (2-4) | miroir : 6/6 conclues | 50 % (3-3) | 100 % (6-0) | 67 % (4-2) | 67 % (4-2) | **50 %** (39-39) | 50 % |
| **L'Aube d'Eraserias** | 100 % (6-0) | 100 % (6-0) | 17 % (1-5) | 67 % (4-2) | 17 % (1-5) | 100 % (6-0) | 50 % (3-3) | 17 % (1-5) | 83 % (5-1) | 50 % (3-3) | miroir : 6/6 conclues | 50 % (3-3) | 100 % (6-0) | 83 % (5-1) | **64 %** (50-28) | 64 % |
| **Le Pacte de chair** | 33 % (2-4) | 50 % (3-3) | 17 % (1-5) | 67 % (4-2) | 0 % (0-6) | 100 % (6-0) | 17 % (1-5) | 17 % (1-5) | 33 % (2-4) | 0 % (0-6) | 50 % (3-3) | miroir : 6/6 conclues | 83 % (5-1) | 33 % (2-4) | **38 %** (30-48) | 38 % |
| **La Brume des contrebandiers** | 17 % (1-5) | 83 % (5-1) | 67 % (4-2) | 17 % (1-5) | 33 % (2-4) | 67 % (4-2) | 0 % (0-6) | 17 % (1-5) | 50 % (3-3) | 33 % (2-4) | 0 % (0-6) | 17 % (1-5) | miroir : 6/6 conclues | 83 % (5-1) | **37 %** (29-49) | 37 % |
| **Les Yeux du Val'Helm** | 0 % (0-6) | 67 % (4-2) | 33 % (2-4) | 50 % (3-3) | 33 % (2-4) | 67 % (4-2) | 33 % (2-4) | 50 % (3-3) | 50 % (3-3) | 33 % (2-4) | 17 % (1-5) | 67 % (4-2) | 17 % (1-5) | miroir : 6/6 conclues | **40 %** (31-47) | 40 % |

Classement (victoires) : La Batterie de la Baie 73 %, Les Pirates de la Baie 68 %, La Garde des Hommes 65 %, L'Essaim de la nuit 64 %, L'Aube d'Eraserias 64 %, La Couronne d'épines 60 %, Le Bosquet sacré 55 %, L'Atelier Desäng 50 %, Les Yeux du Val'Helm 40 %, La Peste rouge 38 %, Le Pacte de chair 38 %, La Brume des contrebandiers 37 %, La Crypte éternelle 31 %, La Toile de Khim Tay 15 %.

## Premier et second joueur

| Parties | Nombre | Le premier gagne | Le second gagne | Bloquées |
| --- | --- | --- | --- | --- |
| Toutes | 630 | 53 % | 47 % | 0 % |
| Miroirs (même deck des deux côtés) | 84 | 54 % | 46 % | 0 % |

## Fins de partie

- Le vrai Empereur adverse est éliminé : 630 (100 %).

Durée, en tours de joueur : 121 parties de 20 tours ou moins, 254 de 21 à 40, 227 de 41 à 60, 28 de 61 à 80, 0 de plus de 80 (la plus longue : 72 tours).

Parties bloquées (ou arrêtées au garde-fou de 1000 tours), par affiche : aucune.

Vrai Empereur du vainqueur : 12.0 PV restants en moyenne (de 3 à 10 au départ selon l'Empereur). Parties arrêtées : — PV en moyenne, 150 au plus haut.

Ressources non dépensées à la fin, par joueur : 22.3 PO et 56.2 faveurs en moyenne.

## Cartes

Taux de victoire du joueur qui a joué la carte au moins une fois dans la partie (parties bloquées exclues ; cartes jouées dans 16 parties ou plus : 180 sur 190 jouées). Une carte chère est jouée tard, donc plus souvent par le joueur qui a tenu : à lire avec prudence.

### Les 15 plus hautes

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Hodora | Renanda | Épique bâtiment | 16 | 88 % |
| Trébuchet | Universelles | Rare pion | 45 | 82 % |
| Caserne | Universelles | Commun bâtiment | 59 | 81 % |
| Canon | Universelles | Commun pion | 52 | 81 % |
| Longue vue | Renanda | Épique sort | 41 | 80 % |
| Tour à vapeur | Renanda | Commun pion | 46 | 80 % |
| L'Humanité | Filitus | Épique pion | 40 | 80 % |
| Dynamite | Renanda | Commun sort | 59 | 78 % |
| Sceau de garde | Filitus | Commun sort | 36 | 78 % |
| Canon de guerre | Universelles | Commun pion | 67 | 78 % |
| Catapulte | Universelles | Commun pion | 57 | 77 % |
| Bélier | Universelles | Rare pion | 64 | 77 % |
| Capitaine Kraes Miakrevi | Filitus | Rare pion | 55 | 76 % |
| Za'Lelelele | Héra | Épique pion | 29 | 76 % |
| Canon supérieur | Universelles | Rare pion | 57 | 74 % |

### Les 15 plus basses

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Saa Vie - Roi des Immortelles  | Khim Tay | Épique pion | 18 | 17 % |
| Crypte de la Cité Éternelle | Khim Tay | Épique bâtiment | 22 | 18 % |
| Tiseuse de toile | Khim Tay | Rare pion | 55 | 20 % |
| Le passage d'Ornuk | Khim Tay | Commun bâtiment | 75 | 20 % |
| Spectre du Väal | Khim Tay | Commun pion | 22 | 23 % |
| Zarenror'Rith | Khim Tay | Épique pion | 48 | 23 % |
| Chevaucheur d'araignée | Khim Tay | Commun pion | 74 | 23 % |
| Loup Le Baud | Khim Tay | Rare pion | 79 | 25 % |
| Araignée du Val'Helm | Khim Tay | Commun pion | 35 | 26 % |
| Neona Raxh | Renanda | Épique pion | 42 | 26 % |
| Rotas Qhat | Renanda | Épique pion | 63 | 27 % |
| Moisson | Khim Tay | Commun sort | 98 | 28 % |
| Meaver'Sal | Khim Tay | Épique pion | 58 | 28 % |
| Huacoàlt | Khim Tay | Épique pion | 48 | 29 % |
| Mère pondeuse | Khim Tay | Rare pion | 26 | 31 % |

Cartes des decks de départ jamais jouées par l'IA dans une partie décidée (10) : Scarification, Pris dans la toile, Champ de mines, Abordage, Oubli, Nécromancie, Pandémie, Rouage sacré, Trêve, Vérité.
