# Simulations : decks de départ, premier et second joueur

Produit par `npm run tournoi -- 20 1 --beta --rapport` : 1100 parties complètes jouées par l'IA de `src/simulation/partie.ts` entre les decks de départ (`data/decks-depart.json`), avec les règles du mode Beta test (`data/beta-test.json` : plateau de 9 rangées, actifs sans limite par tour, pions arrivés ce tour sans attaque contre les Empereurs).

L'IA ne regarde qu'un coup en avant, ne bluffe pas et sous-joue les cartes dont l'intérêt est indirect : ces chiffres comparent les decks entre eux, ils ne remplacent pas des parties entre joueurs.

## Decks

20 parties par affiche ; 23.7 tours par joueur en moyenne ; 6 % de parties arrêtées à la limite de tours.

Victoires du deck de la ligne contre celui de la colonne : pourcentage des parties, puis victoires et défaites (le reste : parties arrêtées à la limite de tours). « Aux points » compte les parties arrêtées où ce deck dominait nettement, avec les victoires.

| | La Couronne d'épines | La Toile de Khim Tay | Les Pirates de la Baie | Le Bosquet sacré | L'Essaim de la nuit | La Crypte éternelle | La Garde des Hommes | La Batterie de la Baie | La Peste rouge | L'Atelier Desäng | Total | Aux points |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **La Couronne d'épines** | miroir : 20/20 conclues | 75 % (15-5) | 75 % (15-5) | 50 % (10-10) | 55 % (11-9) | 40 % (8-12) | 0 % (0-20) | 50 % (10-10) | 80 % (16-4) | 80 % (16-4) | **56 %** (101-79) | 56 % |
| **La Toile de Khim Tay** | 25 % (5-15) | miroir : 20/20 conclues | 0 % (0-20) | 15 % (3-16) | 20 % (4-16) | 0 % (0-19) | 0 % (0-19) | 0 % (0-20) | 55 % (11-9) | 20 % (4-16) | **15 %** (27-150) | 16 % |
| **Les Pirates de la Baie** | 25 % (5-15) | 100 % (20-0) | miroir : 20/20 conclues | 75 % (15-5) | 30 % (6-14) | 30 % (6-14) | 0 % (0-20) | 30 % (6-14) | 95 % (19-1) | 95 % (19-1) | **53 %** (96-84) | 53 % |
| **Le Bosquet sacré** | 50 % (10-10) | 80 % (16-3) | 25 % (5-15) | miroir : 20/20 conclues | 35 % (7-13) | 10 % (2-18) | 0 % (0-19) | 35 % (7-13) | 60 % (12-8) | 95 % (19-1) | **43 %** (78-100) | 43 % |
| **L'Essaim de la nuit** | 45 % (9-11) | 80 % (16-4) | 70 % (14-6) | 65 % (13-7) | miroir : 20/20 conclues | 10 % (2-13) | 5 % (1-16) | 0 % (0-19) | 90 % (18-2) | 90 % (18-2) | **51 %** (91-80) | 53 % |
| **La Crypte éternelle** | 60 % (12-8) | 95 % (19-0) | 70 % (14-6) | 90 % (18-2) | 65 % (13-2) | miroir : 1/20 conclues | 5 % (1-1) | 35 % (7-13) | 100 % (20-0) | 95 % (19-1) | **68 %** (123-33) | 69 % |
| **La Garde des Hommes** | 100 % (20-0) | 95 % (19-0) | 100 % (20-0) | 95 % (19-0) | 80 % (16-1) | 5 % (1-1) | miroir : 3/20 conclues | 60 % (12-4) | 100 % (20-0) | 95 % (19-1) | **81 %** (146-7) | 94 % |
| **La Batterie de la Baie** | 50 % (10-10) | 100 % (20-0) | 70 % (14-6) | 65 % (13-7) | 95 % (19-0) | 65 % (13-7) | 20 % (4-12) | miroir : 20/20 conclues | 95 % (19-1) | 90 % (18-2) | **72 %** (130-45) | 73 % |
| **La Peste rouge** | 20 % (4-16) | 45 % (9-11) | 5 % (1-19) | 40 % (8-12) | 10 % (2-18) | 0 % (0-20) | 0 % (0-20) | 5 % (1-19) | miroir : 20/20 conclues | 60 % (12-8) | **21 %** (37-143) | 21 % |
| **L'Atelier Desäng** | 20 % (4-16) | 80 % (16-4) | 5 % (1-19) | 5 % (1-19) | 10 % (2-18) | 5 % (1-19) | 5 % (1-19) | 10 % (2-18) | 40 % (8-12) | miroir : 20/20 conclues | **20 %** (36-144) | 20 % |

Classement (victoires) : La Garde des Hommes 81 %, La Batterie de la Baie 72 %, La Crypte éternelle 68 %, La Couronne d'épines 56 %, Les Pirates de la Baie 53 %, L'Essaim de la nuit 51 %, Le Bosquet sacré 43 %, La Peste rouge 21 %, L'Atelier Desäng 20 %, La Toile de Khim Tay 15 %.

## Premier et second joueur

| Parties | Nombre | Le premier gagne | Le second gagne | Arrêtées à la limite |
| --- | --- | --- | --- | --- |
| Toutes | 1100 | 46 % | 48 % | 6 % |
| Miroirs (même deck des deux côtés) | 200 | 35 % | 47 % | 18 % |

## Fins de partie

- Le vrai Empereur adverse est éliminé : 1029 (94 %).
- limite de tours : 71 (6 %).

Durée, en tours de joueur : 88 parties de 20 tours ou moins, 316 de 21 à 40, 394 de 41 à 60, 229 de 61 à 80, 73 arrêtées à la limite.

Vrai Empereur du vainqueur : 9.1 PV restants en moyenne (de 3 à 10 au départ selon l'Empereur). Parties arrêtées : 23.2 PV en moyenne, 127 au plus haut.

Ressources non dépensées à la fin, par joueur : 15.1 PO et 93.4 faveurs en moyenne.

## Cartes

Taux de victoire du joueur qui a joué la carte au moins une fois dans la partie (parties arrêtées à la limite exclues ; cartes jouées dans 28 parties ou plus : 167 sur 172 jouées). Une carte chère est jouée tard, donc plus souvent par le joueur qui a tenu : à lire avec prudence.

### Les 15 plus hautes

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| L'ère de Filitus | Filitus | Rare sort | 34 | 100 % |
| Flèche des Hommes | Universelles | Commun pion | 75 | 99 % |
| Meneur de troupe | Universelles | Rare pion | 127 | 96 % |
| Tribut interdite | Filitus | Commun pion | 43 | 95 % |
| Plaine de la Victoire | Filitus | Rare bâtiment | 99 | 95 % |
| Mer des Hommes | Filitus | Rare bâtiment | 77 | 95 % |
| Jathot - le Libérateur | Filitus | Rare pion | 152 | 95 % |
| Porte étendard | Universelles | Rare pion | 147 | 95 % |
| Rodrygue IV - Roi des hommes | Filitus | Épique pion | 143 | 94 % |
| Guerrier | Universelles | Commun pion | 157 | 94 % |
| Honneur | Filitus | Commun bâtiment | 155 | 94 % |
| Golem de pierre | Filitus | Commun pion | 152 | 94 % |
| Chevalier | Universelles | Commun pion | 150 | 94 % |
| Œil de Filitus | Filitus | Épique sort | 150 | 94 % |
| Ahvaïn | Filitus | Épique pion | 150 | 94 % |

### Les 15 plus basses

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Anemos | Khim Tay | Épique pion | 131 | 12 % |
| Mage de la Mort | Khim Tay | Commun pion | 101 | 16 % |
| Mère pondeuse | Khim Tay | Rare pion | 125 | 17 % |
| Kal'Go | Khim Tay | Rare pion | 115 | 18 % |
| Couvée | Khim Tay | Rare sort | 171 | 19 % |
| Loup Le Baud | Khim Tay | Rare pion | 149 | 19 % |
| Zarenror'Rith | Khim Tay | Épique pion | 157 | 20 % |
| Toile | Khim Tay | Commun sort | 183 | 20 % |
| Tiseuse de toile | Khim Tay | Rare pion | 193 | 21 % |
| Bombe vivante | Renanda | Commun pion | 104 | 22 % |
| Le passage d'Ornuk | Khim Tay | Commun bâtiment | 203 | 22 % |
| Araignée du Val'Helm | Khim Tay | Commun pion | 197 | 23 % |
| Moisson | Khim Tay | Commun sort | 118 | 23 % |
| Chevaucheur d'araignée | Khim Tay | Commun pion | 201 | 23 % |
| Lila - l'enfant perdue | Khim Tay | Épique pion | 164 | 23 % |

Cartes des decks de départ jamais jouées par l'IA dans une partie décidée (8) : Scarification, Interdit, Champ de mines, Abordage, Oubli, Mer des sirènes, Nécromancie, Rouage sacré.
