# Simulations : decks de départ, premier et second joueur

Produit par `npm run tournoi -- 6 1 --beta --styles --sans-limite --rapport` : 396 parties complètes jouées par l'IA de `src/simulation/partie.ts` entre les decks de départ (`data/decks-depart.json`), avec les règles du mode Beta test (`data/beta-test.json` : plateau de 9 rangées, actifs sans limite par tour, pions arrivés ce tour sans attaque contre les Empereurs).

L'IA ne regarde qu'un coup en avant, ne bluffe pas et sous-joue les cartes dont l'intérêt est indirect : ces chiffres comparent les decks entre eux, ils ne remplacent pas des parties entre joueurs.

Style de l'IA selon l'archétype du deck : La Couronne d'épines agressive, La Toile de Khim Tay agressive, Les Pirates de la Baie équilibrée, Le Bosquet sacré contrôle, L'Essaim de la nuit agressive, La Crypte éternelle équilibrée, La Garde des Hommes équilibrée, La Batterie de la Baie contrôle, La Peste rouge agressive, L'Atelier Desäng équilibrée, L'Aube d'Eraserias contrôle.

Parties jouées jusqu'au bout, sans limite de tours : un deck vide fait subir la fatigue. Seule exception, une partie bloquée est arrêtée et comptée nulle : les deux decks vides, aucun pion ni bâtiment éliminé et aucun Empereur blessé pendant 60 tours de joueur (par exemple un Empereur qui se soigne plus vite que la fatigue, sur un plateau où plus personne n'attaque).

## Decks

6 parties par affiche ; 23.8 tours par joueur en moyenne ; 6 % de parties bloquées.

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
- partie bloquée : 24 (6 %).

Durée, en tours de joueur : 71 parties de 20 tours ou moins, 132 de 21 à 40, 85 de 41 à 60, 70 de 61 à 80, 38 de plus de 80 (la plus longue : 358 tours).

Parties bloquées (ou arrêtées au garde-fou de 1000 tours), par affiche : Le Bosquet sacré contre Le Bosquet sacré (5), La Crypte éternelle contre La Garde des Hommes (6), La Garde des Hommes contre La Garde des Hommes (6), Le Bosquet sacré contre La Crypte éternelle (2), Le Bosquet sacré contre La Garde des Hommes (3), La Crypte éternelle contre La Crypte éternelle (2).

Vrai Empereur du vainqueur : 12.1 PV restants en moyenne (de 3 à 10 au départ selon l'Empereur). Parties arrêtées : 44.8 PV en moyenne, 156 au plus haut.

Ressources non dépensées à la fin, par joueur : 51.8 PO et 113.9 faveurs en moyenne.

## Parties sans fin

24 parties, détaillées sur leurs 60 derniers tours de joueur. Pour chaque joueur : son Empereur et les PV de ses Empereurs (vrai d'abord) au début et à la fin de ces tours ; les PV qu'ils ont regagnés, par carte ou capacité, et les dégâts qu'ils ont subis, par raison ; ses attaques ; ses pions à la fin (qui peuvent attaquer, immobiles, à portée d'un Empereur adverse au prochain tour).

### Le Bosquet sacré contre Le Bosquet sacré (graine 100181, partie bloquée, tour 116)

- Le Bosquet sacré (Filitus - Vie Éternelle) : PV 40 et 40 → 100 et 100 ; regagnés : Filitu'Hoi 120, Filitus - Vie Éternelle 60 ; subis : fatigue 60 ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 0 perdus ; 36 pions, dont 28 qui attaquent, 8 immobiles, 0 Empereur(s) adverse(s) à portée ; main 10, 144 PO, 945 faveurs.
- Le Bosquet sacré (Filitus - Vie Éternelle) : PV 7 et 7 → 7 et 7 ; regagnés : Filitus - Vie Éternelle 60 ; subis : fatigue 60 ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 0 perdus ; 28 pions, dont 16 qui attaquent, 12 immobiles, 0 Empereur(s) adverse(s) à portée ; main 10, 299 PO, 836 faveurs.
- Plateau : 3 cases libres. Empereurs qui n'ont rien perdu : Le Bosquet sacré et Le Bosquet sacré.

### Le Bosquet sacré contre Le Bosquet sacré (graine 100185, partie bloquée, tour 109)

- Le Bosquet sacré (Filitus - Vie Éternelle) : PV 30 et 30 → 89 et 89 ; regagnés : Filitu'Hoi 120, Filitus - Vie Éternelle 58 ; subis : fatigue 60 ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 0 perdus ; 28 pions, dont 2 qui attaquent, 26 immobiles, 0 Empereur(s) adverse(s) à portée ; main 10, 274 PO, 799 faveurs.
- Le Bosquet sacré (Filitus - Vie Éternelle) : PV 8 et 8 → 8 et 8 ; regagnés : Filitus - Vie Éternelle 60 ; subis : fatigue 60 ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 0 perdus ; 38 pions, dont 31 qui attaquent, 7 immobiles, 0 Empereur(s) adverse(s) à portée ; main 8, 250 PO, 695 faveurs.
- Plateau : 1 cases libres. Empereurs qui n'ont rien perdu : Le Bosquet sacré et Le Bosquet sacré.

### La Crypte éternelle contre La Garde des Hommes (graine 100277, partie bloquée, tour 116)

- La Crypte éternelle (Khim Tay - la Vie et la Mort) : PV 6 et 6 → 6 et 6 ; regagnés : rien ; subis : rien ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 121 perdus ; 26 pions, dont 20 qui attaquent, 6 immobiles, 0 Empereur(s) adverse(s) à portée ; main 3, 154 PO, 160 faveurs.
- La Garde des Hommes (Filitus - Vie Éternelle) : PV 28 et 7 → 58 et 7 ; regagnés : Filitus - Vie Éternelle 60, Honneur (actif) 30 ; subis : fatigue 60 ; 61 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 121 pions adverses éliminés, 0 perdus ; 13 pions, dont 13 qui attaquent, 0 immobiles, 0 Empereur(s) adverse(s) à portée ; main 3, 428 PO, 589 faveurs.
- Plateau : 27 cases libres. Empereurs qui n'ont rien perdu : La Crypte éternelle et La Garde des Hommes.

### La Crypte éternelle contre La Garde des Hommes (graine 100281, partie bloquée, tour 192)

- La Crypte éternelle (Khim Tay - la Vie et la Mort) : PV 6 et 6 → 6 et 6 ; regagnés : rien ; subis : rien ; 1 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 120 perdus ; 26 pions, dont 20 qui attaquent, 6 immobiles, 0 Empereur(s) adverse(s) à portée ; main 2, 330 PO, 212 faveurs.
- La Garde des Hommes (Filitus - Vie Éternelle) : PV 96 → 156 ; regagnés : Honneur (actif) 60, Filitus - Vie Éternelle 30 ; subis : fatigue 30 ; 30 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 120 pions adverses éliminés, 0 perdus ; 3 pions, dont 3 qui attaquent, 0 immobiles, 0 Empereur(s) adverse(s) à portée ; main 3, 478 PO, 1056 faveurs.
- Plateau : 38 cases libres. Empereurs qui n'ont rien perdu : La Crypte éternelle et La Garde des Hommes.

### La Garde des Hommes contre La Garde des Hommes (graine 100309, partie bloquée, tour 123)

- La Garde des Hommes (Filitus - Vie Éternelle) : PV 31 et 7 → 61 et 7 ; regagnés : Filitus - Vie Éternelle 60, Honneur (actif) 30 ; subis : fatigue 60 ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 0 perdus ; 12 pions, dont 12 qui attaquent, 2 immobiles, 0 Empereur(s) adverse(s) à portée ; main 3, 553 PO, 473 faveurs.
- La Garde des Hommes (Filitus - Vie Éternelle) : PV 9 et 8 → 9 et 8 ; regagnés : Filitus - Vie Éternelle 60 ; subis : fatigue 60 ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 0 perdus ; 15 pions, dont 15 qui attaquent, 1 immobiles, 0 Empereur(s) adverse(s) à portée ; main 3, 460 PO, 624 faveurs.
- Plateau : 41 cases libres. Empereurs qui n'ont rien perdu : La Garde des Hommes et La Garde des Hommes.

### Le Bosquet sacré contre Le Bosquet sacré (graine 100182, partie bloquée, tour 110)

- Le Bosquet sacré (Filitus - Vie Éternelle) : PV 20 → 79 ; regagnés : Filitu'Hoi 60, Filitus - Vie Éternelle 29 ; subis : fatigue 30 ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 90 perdus ; 25 pions, dont 20 qui attaquent, 5 immobiles, 0 Empereur(s) adverse(s) à portée ; main 8, 284 PO, 510 faveurs.
- Le Bosquet sacré (Filitus - Vie Éternelle) : PV 8 → 8 ; regagnés : Filitus - Vie Éternelle 30 ; subis : fatigue 30 ; 90 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 90 pions adverses éliminés, 0 perdus ; 39 pions, dont 26 qui attaquent, 14 immobiles, 0 Empereur(s) adverse(s) à portée ; main 10, 98 PO, 785 faveurs.
- Plateau : 6 cases libres. Empereurs qui n'ont rien perdu : Le Bosquet sacré et Le Bosquet sacré.

### Le Bosquet sacré contre Le Bosquet sacré (graine 100186, partie bloquée, tour 118)

- Le Bosquet sacré (Filitus - Vie Éternelle) : PV 7 et 7 → 7 et 7 ; regagnés : Filitus - Vie Éternelle 60 ; subis : fatigue 60 ; 30 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 30 pions adverses éliminés, 0 perdus ; 34 pions, dont 24 qui attaquent, 11 immobiles, 0 Empereur(s) adverse(s) à portée ; main 10, 282 PO, 877 faveurs.
- Le Bosquet sacré (Filitus - Vie Éternelle) : PV 30 et 30 → 30 et 30 ; regagnés : Filitus - Vie Éternelle 60 ; subis : fatigue 60 ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 30 perdus ; 23 pions, dont 7 qui attaquent, 16 immobiles, 0 Empereur(s) adverse(s) à portée ; main 1, 289 PO, 571 faveurs.
- Plateau : 9 cases libres. Empereurs qui n'ont rien perdu : Le Bosquet sacré et Le Bosquet sacré.

### Le Bosquet sacré contre La Crypte éternelle (graine 100194, partie bloquée, tour 142)

- Le Bosquet sacré (Filitus - Vie Éternelle) : PV 7 et 6 → 7 et 7 ; regagnés : Filitus - Vie Éternelle 61 ; subis : fatigue 60 ; 1 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 62 pions adverses éliminés, 0 perdus ; 29 pions, dont 16 qui attaquent, 13 immobiles, 0 Empereur(s) adverse(s) à portée ; main 6, 407 PO, 1046 faveurs.
- La Crypte éternelle (Khim Tay - la Vie et la Mort) : PV 6 et 1 → 6 et 1 ; regagnés : rien ; subis : rien ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 62 perdus ; 24 pions, dont 20 qui attaquent, 4 immobiles, 0 Empereur(s) adverse(s) à portée ; main 1, 422 PO, 351 faveurs.
- Plateau : 13 cases libres. Empereurs qui n'ont rien perdu : Le Bosquet sacré et La Crypte éternelle.

### Le Bosquet sacré contre La Crypte éternelle (graine 100198, partie bloquée, tour 112)

- Le Bosquet sacré (Filitus - Vie Éternelle) : PV 23 → 83 ; regagnés : Filitu'Hoi 60, Filitus - Vie Éternelle 30 ; subis : fatigue 30 ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 91 pions adverses éliminés, 0 perdus ; 1 pions, dont 1 qui attaquent, 0 immobiles, 0 Empereur(s) adverse(s) à portée ; main 3, 209 PO, 669 faveurs.
- La Crypte éternelle (Khim Tay - la Vie et la Mort) : PV 6 et 6 → 6 et 6 ; regagnés : rien ; subis : rien ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 91 perdus ; 25 pions, dont 20 qui attaquent, 5 immobiles, 0 Empereur(s) adverse(s) à portée ; main 2, 24 PO, 254 faveurs.
- Plateau : 41 cases libres. Empereurs qui n'ont rien perdu : Le Bosquet sacré et La Crypte éternelle.

### La Crypte éternelle contre La Garde des Hommes (graine 100278, partie bloquée, tour 125)

- La Crypte éternelle (Khim Tay - la Vie et la Mort) : PV 6 et 6 → 6 et 6 ; regagnés : rien ; subis : rien ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 92 perdus ; 25 pions, dont 20 qui attaquent, 7 immobiles, 0 Empereur(s) adverse(s) à portée ; main 0, 332 PO, 391 faveurs.
- La Garde des Hommes (Filitus - Vie Éternelle) : PV 18 → 48 ; regagnés : Filitus - Vie Éternelle 30, Honneur (actif) 30 ; subis : fatigue 30 ; 30 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 92 pions adverses éliminés, 0 perdus ; 4 pions, dont 4 qui attaquent, 0 immobiles, 0 Empereur(s) adverse(s) à portée ; main 3, 413 PO, 574 faveurs.
- Plateau : 38 cases libres. Empereurs qui n'ont rien perdu : La Crypte éternelle et La Garde des Hommes.

### La Crypte éternelle contre La Garde des Hommes (graine 100282, partie bloquée, tour 182)

- La Crypte éternelle (Khim Tay - la Vie et la Mort) : PV 6 et 6 → 6 et 6 ; regagnés : rien ; subis : rien ; 2 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 151 perdus ; 21 pions, dont 19 qui attaquent, 4 immobiles, 1 Empereur(s) adverse(s) à portée ; main 3, 63 PO, 149 faveurs.
- La Garde des Hommes (Filitus - Vie Éternelle) : PV 61 → 93 ; regagnés : Filitus - Vie Éternelle 32, Honneur (actif) 30 ; subis : fatigue 30 ; 118 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 151 pions adverses éliminés, 0 perdus ; 8 pions, dont 8 qui attaquent, 0 immobiles, 0 Empereur(s) adverse(s) à portée ; main 3, 786 PO, 1009 faveurs.
- Plateau : 38 cases libres. Empereurs qui n'ont rien perdu : La Crypte éternelle et La Garde des Hommes.

### La Garde des Hommes contre La Garde des Hommes (graine 100310, partie bloquée, tour 115)

- La Garde des Hommes (Filitus - Vie Éternelle) : PV 11 et 8 → 11 et 8 ; regagnés : Filitus - Vie Éternelle 60 ; subis : fatigue 60 ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 0 perdus ; 11 pions, dont 11 qui attaquent, 0 immobiles, 0 Empereur(s) adverse(s) à portée ; main 3, 416 PO, 554 faveurs.
- La Garde des Hommes (Filitus - Vie Éternelle) : PV 33 et 7 → 63 et 7 ; regagnés : Filitus - Vie Éternelle 60, Honneur (actif) 30 ; subis : fatigue 60 ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 0 perdus ; 6 pions, dont 6 qui attaquent, 0 immobiles, 0 Empereur(s) adverse(s) à portée ; main 3, 388 PO, 550 faveurs.
- Plateau : 51 cases libres. Empereurs qui n'ont rien perdu : La Garde des Hommes et La Garde des Hommes.

### Le Bosquet sacré contre Le Bosquet sacré (graine 100183, partie bloquée, tour 134)

- Le Bosquet sacré (Filitus - Vie Éternelle) : PV 44 et 44 → 104 et 104 ; regagnés : Filitu'Hoi 120, Filitus - Vie Éternelle 60 ; subis : fatigue 60 ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 30 perdus ; 19 pions, dont 7 qui attaquent, 12 immobiles, 0 Empereur(s) adverse(s) à portée ; main 5, 275 PO, 720 faveurs.
- Le Bosquet sacré (Filitus - Vie Éternelle) : PV 7 → 7 ; regagnés : Filitus - Vie Éternelle 30 ; subis : fatigue 30 ; 30 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 30 pions adverses éliminés, 0 perdus ; 37 pions, dont 26 qui attaquent, 11 immobiles, 0 Empereur(s) adverse(s) à portée ; main 8, 147 PO, 1032 faveurs.
- Plateau : 12 cases libres. Empereurs qui n'ont rien perdu : Le Bosquet sacré et Le Bosquet sacré.

### Le Bosquet sacré contre La Garde des Hommes (graine 100199, partie bloquée, tour 121)

- Le Bosquet sacré (Filitus - Vie Éternelle) : PV 7 et 7 → 7 et 7 ; regagnés : Filitus - Vie Éternelle 60 ; subis : fatigue 60 ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 30 perdus ; 29 pions, dont 22 qui attaquent, 7 immobiles, 0 Empereur(s) adverse(s) à portée ; main 8, 307 PO, 927 faveurs.
- La Garde des Hommes (Filitus - Vie Éternelle) : PV 31 et 6 → 91 et 10 ; regagnés : Filitus - Vie Éternelle 64, Honneur (actif) 60 ; subis : fatigue 60 ; 30 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 30 pions adverses éliminés, 0 perdus ; 13 pions, dont 13 qui attaquent, 0 immobiles, 0 Empereur(s) adverse(s) à portée ; main 4, 391 PO, 468 faveurs.
- Plateau : 26 cases libres. Empereurs qui n'ont rien perdu : Le Bosquet sacré et La Garde des Hommes.

### La Crypte éternelle contre La Crypte éternelle (graine 100275, partie bloquée, tour 226)

- La Crypte éternelle (Khim Tay - la Vie et la Mort) : PV 6 et 6 → 6 et 6 ; regagnés : rien ; subis : rien ; 90 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 90 pions adverses éliminés, 152 perdus ; 26 pions, dont 20 qui attaquent, 6 immobiles, 0 Empereur(s) adverse(s) à portée ; main 2, 371 PO, 483 faveurs.
- La Crypte éternelle (Khim Tay - la Vie et la Mort) : PV 6 et 6 → 6 et 6 ; regagnés : rien ; subis : rien ; 91 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 152 pions adverses éliminés, 90 perdus ; 11 pions, dont 9 qui attaquent, 2 immobiles, 0 Empereur(s) adverse(s) à portée ; main 0, 727 PO, 161 faveurs.
- Plateau : 27 cases libres. Empereurs qui n'ont rien perdu : La Crypte éternelle et La Crypte éternelle.

### La Crypte éternelle contre La Garde des Hommes (graine 100279, partie bloquée, tour 132)

- La Crypte éternelle (Khim Tay - la Vie et la Mort) : PV 6 et 6 → 6 et 6 ; regagnés : rien ; subis : rien ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 121 perdus ; 26 pions, dont 20 qui attaquent, 7 immobiles, 0 Empereur(s) adverse(s) à portée ; main 0, 169 PO, 232 faveurs.
- La Garde des Hommes (Filitus - Vie Éternelle) : PV 7 et 7 → 7 et 7 ; regagnés : Filitus - Vie Éternelle 60 ; subis : fatigue 60 ; 30 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 121 pions adverses éliminés, 0 perdus ; 9 pions, dont 9 qui attaquent, 0 immobiles, 0 Empereur(s) adverse(s) à portée ; main 3, 465 PO, 685 faveurs.
- Plateau : 31 cases libres. Empereurs qui n'ont rien perdu : La Crypte éternelle et La Garde des Hommes.

### La Garde des Hommes contre La Garde des Hommes (graine 100307, partie bloquée, tour 162)

- La Garde des Hommes (Filitus - Vie Éternelle) : PV 38 → 107 ; regagnés : Honneur (actif) 60, Filitus - Vie Éternelle 39 ; subis : fatigue 30 ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 0 perdus ; 7 pions, dont 7 qui attaquent, 2 immobiles, 0 Empereur(s) adverse(s) à portée ; main 3, 867 PO, 588 faveurs.
- La Garde des Hommes (Filitus - Vie Éternelle) : PV 43 → 73 ; regagnés : Filitus - Vie Éternelle 30, Honneur (actif) 30 ; subis : fatigue 30 ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 0 perdus ; 4 pions, dont 4 qui attaquent, 3 immobiles, 0 Empereur(s) adverse(s) à portée ; main 3, 836 PO, 697 faveurs.
- Plateau : 59 cases libres. Empereurs qui n'ont rien perdu : La Garde des Hommes et La Garde des Hommes.

### La Garde des Hommes contre La Garde des Hommes (graine 100311, partie bloquée, tour 108)

- La Garde des Hommes (Filitus - Vie Éternelle) : PV 8 et 8 → 8 et 55 ; regagnés : Filitus - Vie Éternelle 60, Honneur (actif) 47 ; subis : fatigue 60 ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 0 perdus ; 22 pions, dont 22 qui attaquent, 2 immobiles, 0 Empereur(s) adverse(s) à portée ; main 5, 347 PO, 413 faveurs.
- La Garde des Hommes (Filitus - Vie Éternelle) : PV 27 et 7 → 117 et 7 ; regagnés : Mage de la terre (actif) 60, Filitus - Vie Éternelle 60, Honneur (actif) 30 ; subis : fatigue 60 ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 0 perdus ; 18 pions, dont 18 qui attaquent, 2 immobiles, 0 Empereur(s) adverse(s) à portée ; main 5, 493 PO, 404 faveurs.
- Plateau : 28 cases libres. Empereurs qui n'ont rien perdu : La Garde des Hommes et La Garde des Hommes.

### Le Bosquet sacré contre La Garde des Hommes (graine 100200, partie bloquée, tour 128)

- Le Bosquet sacré (Filitus - Vie Éternelle) : PV 37 et 37 → 97 et 97 ; regagnés : Filitu'Hoi 120, Filitus - Vie Éternelle 60 ; subis : fatigue 60 ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 46 perdus ; 27 pions, dont 18 qui attaquent, 11 immobiles, 0 Empereur(s) adverse(s) à portée ; main 10, 150 PO, 1002 faveurs.
- La Garde des Hommes (Filitus - Vie Éternelle) : PV 9 et 13 → 9 et 74 ; regagnés : Filitus - Vie Éternelle 61, Mage de la terre (actif) 60 ; subis : fatigue 60 ; 46 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 46 pions adverses éliminés, 0 perdus ; 16 pions, dont 16 qui attaquent, 0 immobiles, 0 Empereur(s) adverse(s) à portée ; main 5, 361 PO, 472 faveurs.
- Plateau : 25 cases libres. Empereurs qui n'ont rien perdu : Le Bosquet sacré et La Garde des Hommes.

### Le Bosquet sacré contre La Garde des Hommes (graine 100204, partie bloquée, tour 131)

- Le Bosquet sacré (Filitus - Vie Éternelle) : PV 38 et 38 → 98 et 98 ; regagnés : Filitu'Hoi 120, Filitus - Vie Éternelle 60 ; subis : fatigue 60 ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 30 perdus ; 29 pions, dont 17 qui attaquent, 13 immobiles, 0 Empereur(s) adverse(s) à portée ; main 10, 344 PO, 950 faveurs.
- La Garde des Hommes (Filitus - Vie Éternelle) : PV 39 → 99 ; regagnés : Honneur (actif) 60, Filitus - Vie Éternelle 30 ; subis : fatigue 30 ; 30 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 30 pions adverses éliminés, 0 perdus ; 21 pions, dont 21 qui attaquent, 0 immobiles, 0 Empereur(s) adverse(s) à portée ; main 4, 375 PO, 451 faveurs.
- Plateau : 19 cases libres. Empereurs qui n'ont rien perdu : Le Bosquet sacré et La Garde des Hommes.

### La Crypte éternelle contre La Crypte éternelle (graine 100276, partie bloquée, tour 358)

- La Crypte éternelle (Khim Tay - la Vie et la Mort) : PV 6 et 6 → 6 et 6 ; regagnés : rien ; subis : rien ; 120 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 120 pions adverses éliminés, 120 perdus ; 19 pions, dont 19 qui attaquent, 0 immobiles, 0 Empereur(s) adverse(s) à portée ; main 0, 654 PO, 753 faveurs.
- La Crypte éternelle (Khim Tay - la Vie et la Mort) : PV 6 → 6 ; regagnés : rien ; subis : rien ; 120 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 120 pions adverses éliminés, 120 perdus ; 20 pions, dont 15 qui attaquent, 5 immobiles, 0 Empereur(s) adverse(s) à portée ; main 2, 1177 PO, 1211 faveurs.
- Plateau : 29 cases libres. Empereurs qui n'ont rien perdu : La Crypte éternelle et La Crypte éternelle.

### La Crypte éternelle contre La Garde des Hommes (graine 100280, partie bloquée, tour 153)

- La Crypte éternelle (Khim Tay - la Vie et la Mort) : PV 6 et 6 → 6 et 6 ; regagnés : rien ; subis : rien ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 122 perdus ; 26 pions, dont 20 qui attaquent, 6 immobiles, 0 Empereur(s) adverse(s) à portée ; main 1, 55 PO, 204 faveurs.
- La Garde des Hommes (Filitus - Vie Éternelle) : PV 65 → 126 ; regagnés : Honneur (actif) 60, Filitus - Vie Éternelle 31 ; subis : fatigue 30 ; 29 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 122 pions adverses éliminés, 0 perdus ; 2 pions, dont 2 qui attaquent, 0 immobiles, 0 Empereur(s) adverse(s) à portée ; main 3, 578 PO, 686 faveurs.
- Plateau : 39 cases libres. Empereurs qui n'ont rien perdu : La Crypte éternelle et La Garde des Hommes.

### La Garde des Hommes contre La Garde des Hommes (graine 100308, partie bloquée, tour 121)

- La Garde des Hommes (Filitus - Vie Éternelle) : PV 8 et 8 → 8 et 8 ; regagnés : Filitus - Vie Éternelle 60 ; subis : fatigue 60 ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 0 perdus ; 9 pions, dont 9 qui attaquent, 1 immobiles, 0 Empereur(s) adverse(s) à portée ; main 3, 453 PO, 595 faveurs.
- La Garde des Hommes (Filitus - Vie Éternelle) : PV 15 → 45 ; regagnés : Filitus - Vie Éternelle 30, Honneur (actif) 30 ; subis : fatigue 30 ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 0 perdus ; 12 pions, dont 12 qui attaquent, 5 immobiles, 0 Empereur(s) adverse(s) à portée ; main 3, 428 PO, 551 faveurs.
- Plateau : 48 cases libres. Empereurs qui n'ont rien perdu : La Garde des Hommes et La Garde des Hommes.

### La Garde des Hommes contre La Garde des Hommes (graine 100312, partie bloquée, tour 178)

- La Garde des Hommes (Filitus - Vie Éternelle) : PV 90 → 150 ; regagnés : Honneur (actif) 60, Filitus - Vie Éternelle 30 ; subis : fatigue 30 ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 0 perdus ; 8 pions, dont 8 qui attaquent, 2 immobiles, 0 Empereur(s) adverse(s) à portée ; main 3, 474 PO, 1016 faveurs.
- La Garde des Hommes (Filitus - Vie Éternelle) : PV 10 et 22 → 10 et 78 ; regagnés : Filitus - Vie Éternelle 60, Honneur (actif) 56 ; subis : fatigue 60 ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 0 perdus ; 9 pions, dont 9 qui attaquent, 2 immobiles, 0 Empereur(s) adverse(s) à portée ; main 1, 365 PO, 1006 faveurs.
- Plateau : 52 cases libres. Empereurs qui n'ont rien perdu : La Garde des Hommes et La Garde des Hommes.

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
