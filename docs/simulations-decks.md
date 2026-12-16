# Simulations : decks de départ, premier et second joueur

Produit par `npm run tournoi -- 10 1 --beta --rapport` : 550 parties complètes jouées par l'IA de `src/simulation/partie.ts` entre les decks de départ (`data/decks-depart.json`), avec les règles du mode Beta test (`data/beta-test.json` : plateau de 9 rangées, actifs sans limite par tour, pions arrivés ce tour sans attaque contre les Empereurs).

L'IA ne regarde qu'un coup en avant, ne bluffe pas et sous-joue les cartes dont l'intérêt est indirect : ces chiffres comparent les decks entre eux, ils ne remplacent pas des parties entre joueurs.

## Decks

10 parties par affiche ; 26.6 tours par joueur en moyenne ; 4 % de parties arrêtées à la limite de tours.

Victoires du deck de la ligne contre celui de la colonne : pourcentage des parties, puis victoires et défaites (le reste : parties arrêtées à la limite de tours). « Aux points » compte les parties arrêtées où ce deck dominait nettement, avec les victoires.

| | La Couronne d'épines | La Toile de Khim Tay | Les Pirates de la Baie | Le Bosquet sacré | L'Essaim de la nuit | La Crypte éternelle | La Garde des Hommes | La Batterie de la Baie | La Peste rouge | L'Atelier Desäng | Total | Aux points |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **La Couronne d'épines** | miroir : 10/10 conclues | 80 % (8-2) | 70 % (7-3) | 40 % (4-6) | 90 % (9-1) | 60 % (6-4) | 10 % (1-9) | 80 % (8-2) | 100 % (10-0) | 80 % (8-2) | **68 %** (61-29) | 68 % |
| **La Toile de Khim Tay** | 20 % (2-8) | miroir : 10/10 conclues | 20 % (2-8) | 20 % (2-8) | 20 % (2-8) | 40 % (4-6) | 0 % (0-9) | 10 % (1-9) | 30 % (3-7) | 30 % (3-7) | **21 %** (19-70) | 21 % |
| **Les Pirates de la Baie** | 30 % (3-7) | 80 % (8-2) | miroir : 10/10 conclues | 90 % (9-1) | 50 % (5-5) | 80 % (8-2) | 0 % (0-10) | 40 % (4-6) | 60 % (6-4) | 90 % (9-1) | **58 %** (52-38) | 58 % |
| **Le Bosquet sacré** | 60 % (6-4) | 80 % (8-2) | 10 % (1-9) | miroir : 10/10 conclues | 0 % (0-10) | 30 % (3-7) | 0 % (0-10) | 10 % (1-9) | 40 % (4-6) | 20 % (2-8) | **28 %** (25-65) | 28 % |
| **L'Essaim de la nuit** | 10 % (1-9) | 80 % (8-2) | 50 % (5-5) | 100 % (10-0) | miroir : 6/10 conclues | 80 % (8-2) | 0 % (0-5) | 50 % (5-5) | 80 % (8-2) | 90 % (9-1) | **60 %** (54-31) | 60 % |
| **La Crypte éternelle** | 40 % (4-6) | 60 % (6-4) | 20 % (2-8) | 70 % (7-3) | 20 % (2-8) | miroir : 10/10 conclues | 0 % (0-10) | 20 % (2-8) | 50 % (5-5) | 30 % (3-7) | **34 %** (31-59) | 34 % |
| **La Garde des Hommes** | 90 % (9-1) | 90 % (9-0) | 100 % (10-0) | 100 % (10-0) | 50 % (5-0) | 100 % (10-0) | miroir : 0/10 conclues | 60 % (6-0) | 100 % (10-0) | 70 % (7-3) | **84 %** (76-4) | 96 % |
| **La Batterie de la Baie** | 20 % (2-8) | 90 % (9-1) | 60 % (6-4) | 90 % (9-1) | 50 % (5-5) | 80 % (8-2) | 0 % (0-6) | miroir : 10/10 conclues | 70 % (7-3) | 70 % (7-3) | **59 %** (53-33) | 59 % |
| **La Peste rouge** | 0 % (0-10) | 70 % (7-3) | 40 % (4-6) | 60 % (6-4) | 20 % (2-8) | 50 % (5-5) | 0 % (0-10) | 30 % (3-7) | miroir : 10/10 conclues | 40 % (4-6) | **34 %** (31-59) | 34 % |
| **L'Atelier Desäng** | 20 % (2-8) | 70 % (7-3) | 10 % (1-9) | 80 % (8-2) | 10 % (1-9) | 70 % (7-3) | 30 % (3-7) | 30 % (3-7) | 60 % (6-4) | miroir : 10/10 conclues | **42 %** (38-52) | 42 % |

Classement (victoires) : La Garde des Hommes 84 %, La Couronne d'épines 68 %, L'Essaim de la nuit 60 %, La Batterie de la Baie 59 %, Les Pirates de la Baie 58 %, L'Atelier Desäng 42 %, La Crypte éternelle 34 %, La Peste rouge 34 %, Le Bosquet sacré 28 %, La Toile de Khim Tay 21 %.

## Premier et second joueur

| Parties | Nombre | Le premier gagne | Le second gagne | Arrêtées à la limite |
| --- | --- | --- | --- | --- |
| Toutes | 550 | 46 % | 50 % | 4 % |
| Miroirs (même deck des deux côtés) | 100 | 39 % | 47 % | 14 % |

## Fins de partie

- Le vrai Empereur adverse est éliminé : 526 (96 %).
- limite de tours : 24 (4 %).

Durée, en tours de joueur : 41 parties de 20 tours ou moins, 100 de 21 à 40, 164 de 41 à 60, 215 de 61 à 80, 30 arrêtées à la limite.

Vrai Empereur du vainqueur : 9.7 PV restants en moyenne (de 3 à 10 au départ selon l'Empereur). Parties arrêtées : 27.1 PV en moyenne, 83 au plus haut.

Ressources non dépensées à la fin, par joueur : 21.8 PO et 135.2 faveurs en moyenne.

## Cartes

Taux de victoire du joueur qui a joué la carte au moins une fois dans la partie (parties arrêtées à la limite exclues ; cartes jouées dans 14 parties ou plus : 171 sur 172 jouées). Une carte chère est jouée tard, donc plus souvent par le joueur qui a tenu : à lire avec prudence.

### Les 15 plus hautes

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| L'ère de Filitus | Filitus | Rare sort | 14 | 100 % |
| Floraison | Filitus | Commun sort | 74 | 97 % |
| Mer des Hommes | Filitus | Rare bâtiment | 61 | 97 % |
| Plaine de la Victoire | Filitus | Rare bâtiment | 53 | 96 % |
| Jathot - le Libérateur | Filitus | Rare pion | 79 | 96 % |
| Maître d'armes | Filitus | Commun pion | 79 | 96 % |
| Golem de pierre | Filitus | Commun pion | 78 | 96 % |
| Chevalier | Universelles | Commun pion | 77 | 96 % |
| Prière ouverte | Universelles | Rare pion | 75 | 96 % |
| Rodrygue IV - Roi des hommes | Filitus | Épique pion | 74 | 96 % |
| Garde du corps | Universelles | Commun pion | 73 | 96 % |
| Guerrier | Universelles | Commun pion | 80 | 95 % |
| Paladin de lumière | Filitus | Commun pion | 79 | 95 % |
| Honneur | Filitus | Commun bâtiment | 79 | 95 % |
| Ahvaïn | Filitus | Épique pion | 78 | 95 % |

### Les 15 plus basses

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Loup Le Baud | Khim Tay | Rare pion | 76 | 22 % |
| Couvée | Khim Tay | Rare sort | 86 | 24 % |
| Kal'Go | Khim Tay | Rare pion | 60 | 27 % |
| Lila - l'enfant perdue | Khim Tay | Épique pion | 91 | 27 % |
| Toile | Khim Tay | Commun sort | 91 | 27 % |
| Araignée du Val'Helm | Khim Tay | Commun pion | 98 | 28 % |
| Le passage d'Ornuk | Khim Tay | Commun bâtiment | 107 | 28 % |
| Zarenror'Rith | Khim Tay | Épique pion | 88 | 28 % |
| Chevaucheur d'araignée | Khim Tay | Commun pion | 106 | 29 % |
| Mage de la Mort | Khim Tay | Commun pion | 51 | 29 % |
| Mère pondeuse | Khim Tay | Rare pion | 74 | 30 % |
| Tiseuse de toile | Khim Tay | Rare pion | 96 | 30 % |
| Forêt | Filitus | Commun sort | 108 | 31 % |
| Veille sacrée | Filitus | Commun sort | 101 | 31 % |
| Sorcière Cir'Hoi | Filitus | Commun pion | 106 | 31 % |

Cartes des decks de départ jamais jouées par l'IA dans une partie décidée (9) : Scarification, Pacte de sang, Interdit, Champ de mines, Trêve, Oubli, Mer des sirènes, Nécromancie, Rouage sacré.
