# Simulations : decks de départ, premier et second joueur

Produit par `npm run tournoi -- 6 1 --beta --styles --sans-limite --rapport` : 630 parties complètes jouées par l'IA de `src/simulation/partie.ts` entre les decks de départ (`data/decks-depart.json`), avec les règles du mode Beta test (`data/beta-test.json` : plateau de 9 rangées, actifs sans limite par tour, pions arrivés ce tour sans attaque contre les Empereurs).

L'IA ne regarde qu'un coup en avant, ne bluffe pas et sous-joue les cartes dont l'intérêt est indirect : ces chiffres comparent les decks entre eux, ils ne remplacent pas des parties entre joueurs.

Style de l'IA selon l'archétype du deck : La Couronne d'épines agressive, La Toile de Khim Tay agressive, Les Pirates de la Baie équilibrée, Le Bosquet sacré contrôle, L'Essaim de la nuit agressive, La Crypte éternelle équilibrée, La Garde des Hommes équilibrée, La Batterie de la Baie contrôle, La Peste rouge agressive, L'Atelier Desäng équilibrée, L'Aube d'Eraserias contrôle, Le Pacte de chair équilibrée, La Brume des contrebandiers agressive, Les Yeux du Val'Helm équilibrée.

Parties jouées jusqu'au bout, sans limite de tours : un deck vide fait subir la fatigue. Seule exception, une partie bloquée est arrêtée et comptée nulle : les deux decks vides, aucun pion ni bâtiment éliminé et aucun Empereur blessé pendant 60 tours de joueur (par exemple un Empereur qui se soigne plus vite que la fatigue, sur un plateau où plus personne n'attaque).

## Decks

6 parties par affiche ; 18.1 tours par joueur en moyenne ; 0 % de parties bloquées.

Victoires du deck de la ligne contre celui de la colonne : pourcentage des parties, puis victoires et défaites (le reste : parties bloquées). « Aux points » compte les parties arrêtées où ce deck dominait nettement, avec les victoires.

| | La Couronne d'épines | La Toile de Khim Tay | Les Pirates de la Baie | Le Bosquet sacré | L'Essaim de la nuit | La Crypte éternelle | La Garde des Hommes | La Batterie de la Baie | La Peste rouge | L'Atelier Desäng | L'Aube d'Eraserias | Le Pacte de chair | La Brume des contrebandiers | Les Yeux du Val'Helm | Total | Aux points |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **La Couronne d'épines** | miroir : 6/6 conclues | 100 % (6-0) | 33 % (2-4) | 50 % (3-3) | 50 % (3-3) | 83 % (5-1) | 17 % (1-5) | 67 % (4-2) | 67 % (4-2) | 100 % (6-0) | 17 % (1-5) | 50 % (3-3) | 83 % (5-1) | 100 % (6-0) | **63 %** (49-29) | 63 % |
| **La Toile de Khim Tay** | 0 % (0-6) | miroir : 6/6 conclues | 17 % (1-5) | 50 % (3-3) | 0 % (0-6) | 50 % (3-3) | 17 % (1-5) | 0 % (0-6) | 50 % (3-3) | 33 % (2-4) | 17 % (1-5) | 50 % (3-3) | 17 % (1-5) | 67 % (4-2) | **28 %** (22-56) | 28 % |
| **Les Pirates de la Baie** | 67 % (4-2) | 83 % (5-1) | miroir : 6/6 conclues | 50 % (3-3) | 33 % (2-4) | 100 % (6-0) | 50 % (3-3) | 67 % (4-2) | 83 % (5-1) | 67 % (4-2) | 83 % (5-1) | 83 % (5-1) | 33 % (2-4) | 67 % (4-2) | **67 %** (52-26) | 67 % |
| **Le Bosquet sacré** | 50 % (3-3) | 50 % (3-3) | 50 % (3-3) | miroir : 6/6 conclues | 33 % (2-4) | 83 % (5-1) | 50 % (3-3) | 0 % (0-6) | 100 % (6-0) | 33 % (2-4) | 17 % (1-5) | 50 % (3-3) | 67 % (4-2) | 67 % (4-2) | **50 %** (39-39) | 50 % |
| **L'Essaim de la nuit** | 50 % (3-3) | 100 % (6-0) | 67 % (4-2) | 67 % (4-2) | miroir : 6/6 conclues | 50 % (3-3) | 0 % (0-6) | 67 % (4-2) | 83 % (5-1) | 50 % (3-3) | 67 % (4-2) | 100 % (6-0) | 50 % (3-3) | 67 % (4-2) | **63 %** (49-29) | 63 % |
| **La Crypte éternelle** | 17 % (1-5) | 50 % (3-3) | 0 % (0-6) | 17 % (1-5) | 50 % (3-3) | miroir : 6/6 conclues | 17 % (1-5) | 0 % (0-6) | 67 % (4-2) | 33 % (2-4) | 0 % (0-6) | 0 % (0-6) | 33 % (2-4) | 17 % (1-5) | **23 %** (18-60) | 23 % |
| **La Garde des Hommes** | 83 % (5-1) | 83 % (5-1) | 50 % (3-3) | 50 % (3-3) | 100 % (6-0) | 83 % (5-1) | miroir : 6/6 conclues | 17 % (1-5) | 100 % (6-0) | 67 % (4-2) | 17 % (1-5) | 67 % (4-2) | 100 % (6-0) | 83 % (5-1) | **69 %** (54-24) | 69 % |
| **La Batterie de la Baie** | 33 % (2-4) | 100 % (6-0) | 33 % (2-4) | 100 % (6-0) | 33 % (2-4) | 100 % (6-0) | 83 % (5-1) | miroir : 6/6 conclues | 83 % (5-1) | 67 % (4-2) | 67 % (4-2) | 67 % (4-2) | 67 % (4-2) | 67 % (4-2) | **69 %** (54-24) | 69 % |
| **La Peste rouge** | 33 % (2-4) | 50 % (3-3) | 17 % (1-5) | 0 % (0-6) | 17 % (1-5) | 33 % (2-4) | 0 % (0-6) | 17 % (1-5) | miroir : 6/6 conclues | 50 % (3-3) | 33 % (2-4) | 100 % (6-0) | 33 % (2-4) | 50 % (3-3) | **33 %** (26-52) | 33 % |
| **L'Atelier Desäng** | 0 % (0-6) | 67 % (4-2) | 33 % (2-4) | 67 % (4-2) | 50 % (3-3) | 67 % (4-2) | 33 % (2-4) | 33 % (2-4) | 50 % (3-3) | miroir : 6/6 conclues | 83 % (5-1) | 83 % (5-1) | 67 % (4-2) | 67 % (4-2) | **54 %** (42-36) | 54 % |
| **L'Aube d'Eraserias** | 83 % (5-1) | 83 % (5-1) | 17 % (1-5) | 83 % (5-1) | 33 % (2-4) | 100 % (6-0) | 83 % (5-1) | 33 % (2-4) | 67 % (4-2) | 17 % (1-5) | miroir : 6/6 conclues | 50 % (3-3) | 83 % (5-1) | 83 % (5-1) | **63 %** (49-29) | 63 % |
| **Le Pacte de chair** | 50 % (3-3) | 50 % (3-3) | 17 % (1-5) | 50 % (3-3) | 0 % (0-6) | 100 % (6-0) | 33 % (2-4) | 33 % (2-4) | 0 % (0-6) | 17 % (1-5) | 50 % (3-3) | miroir : 6/6 conclues | 83 % (5-1) | 17 % (1-5) | **38 %** (30-48) | 38 % |
| **La Brume des contrebandiers** | 17 % (1-5) | 83 % (5-1) | 67 % (4-2) | 33 % (2-4) | 50 % (3-3) | 67 % (4-2) | 0 % (0-6) | 33 % (2-4) | 67 % (4-2) | 33 % (2-4) | 17 % (1-5) | 17 % (1-5) | miroir : 6/6 conclues | 83 % (5-1) | **44 %** (34-44) | 44 % |
| **Les Yeux du Val'Helm** | 0 % (0-6) | 33 % (2-4) | 33 % (2-4) | 33 % (2-4) | 33 % (2-4) | 83 % (5-1) | 17 % (1-5) | 33 % (2-4) | 50 % (3-3) | 33 % (2-4) | 17 % (1-5) | 83 % (5-1) | 17 % (1-5) | miroir : 6/6 conclues | **36 %** (28-50) | 36 % |

Classement (victoires) : La Garde des Hommes 69 %, La Batterie de la Baie 69 %, Les Pirates de la Baie 67 %, La Couronne d'épines 63 %, L'Essaim de la nuit 63 %, L'Aube d'Eraserias 63 %, L'Atelier Desäng 54 %, Le Bosquet sacré 50 %, La Brume des contrebandiers 44 %, Le Pacte de chair 38 %, Les Yeux du Val'Helm 36 %, La Peste rouge 33 %, La Toile de Khim Tay 28 %, La Crypte éternelle 23 %.

## Premier et second joueur

| Parties | Nombre | Le premier gagne | Le second gagne | Bloquées |
| --- | --- | --- | --- | --- |
| Toutes | 630 | 53 % | 47 % | 0 % |
| Miroirs (même deck des deux côtés) | 84 | 42 % | 58 % | 0 % |

## Fins de partie

- Le vrai Empereur adverse est éliminé : 630 (100 %).

Durée, en tours de joueur : 118 parties de 20 tours ou moins, 256 de 21 à 40, 228 de 41 à 60, 28 de 61 à 80, 0 de plus de 80 (la plus longue : 71 tours).

Parties bloquées (ou arrêtées au garde-fou de 1000 tours), par affiche : aucune.

Vrai Empereur du vainqueur : 9.4 PV restants en moyenne (de 3 à 10 au départ selon l'Empereur). Parties arrêtées : — PV en moyenne, 51 au plus haut.

Ressources non dépensées à la fin, par joueur : 21.4 PO et 57.1 faveurs en moyenne.

## Cartes

Taux de victoire du joueur qui a joué la carte au moins une fois dans la partie (parties bloquées exclues ; cartes jouées dans 16 parties ou plus : 183 sur 190 jouées). Une carte chère est jouée tard, donc plus souvent par le joueur qui a tenu : à lire avec prudence.

### Les 15 plus hautes

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Trébuchet | Universelles | Commun pion | 29 | 86 % |
| Caserne | Universelles | Commun bâtiment | 55 | 84 % |
| Za'Lelelele | Héra | Épique pion | 29 | 83 % |
| Tour à vapeur | Renanda | Commun pion | 46 | 80 % |
| L'Humanité | Filitus | Épique pion | 46 | 80 % |
| Canon | Universelles | Commun pion | 51 | 80 % |
| Longue vue | Renanda | Épique sort | 43 | 79 % |
| Catapulte | Universelles | Rare pion | 45 | 78 % |
| Dynamite | Renanda | Commun sort | 59 | 76 % |
| Canon supérieur | Universelles | Rare pion | 58 | 76 % |
| Sceau de garde | Filitus | Commun sort | 37 | 76 % |
| Canon de guerre | Universelles | Commun pion | 65 | 75 % |
| Bélier | Universelles | Rare pion | 60 | 75 % |
| Capitaine Kraes Miakrevi | Filitus | Rare pion | 52 | 71 % |
| Ödos - Père des titans | Renanda | Épique pion | 97 | 71 % |

### Les 15 plus basses

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Crypte de la Cité Éternelle | Khim Tay | Épique bâtiment | 24 | 17 % |
| Spectre du Väal | Khim Tay | Commun pion | 20 | 20 % |
| Saa Vie - Roi des Immortelles  | Khim Tay | Épique pion | 18 | 22 % |
| Huacoàlt | Khim Tay | Épique pion | 51 | 25 % |
| Pâturage éternel | Khim Tay | Commun bâtiment | 86 | 26 % |
| Fossoyeur du Val'Naär | Khim Tay | Rare pion | 85 | 26 % |
| Meaver'Sal | Khim Tay | Épique pion | 61 | 26 % |
| Bourreau | Khim Tay | Commun pion | 80 | 28 % |
| Funérailles | Khim Tay | Rare sort | 69 | 28 % |
| Zarenror'Rith | Khim Tay | Épique pion | 38 | 29 % |
| Amélia Rasdera | Héra | Rare pion | 17 | 29 % |
| Rotas Qhat | Renanda | Épique pion | 64 | 31 % |
| Tueur à gages | Khim Tay | Commun pion | 144 | 31 % |
| Destruction | Héra | Épique pion | 19 | 32 % |
| Cité des exilés | Khim Tay | Commun bâtiment | 216 | 32 % |

Cartes des decks de départ jamais jouées par l'IA dans une partie décidée (10) : Scarification, Pris dans la toile, Champ de mines, Abordage, Oubli, Terres des nuits Eternelles. , Pandémie, Rouage sacré, Trêve, Vérité.
