# Simulations : decks de départ, premier et second joueur

Produit par `npm run tournoi -- --lire final-61.json,final-62.json,final-63.json --styles --sans-limite --rapport` : 7590 parties complètes jouées par l'IA de `src/simulation/partie.ts` entre les decks de départ (`data/decks-depart.json`), avec les règles du jeu.

L'IA ne regarde qu'un coup en avant, ne bluffe pas et sous-joue les cartes dont l'intérêt est indirect : ces chiffres comparent les decks entre eux, ils ne remplacent pas des parties entre joueurs.

Style de l'IA selon l'archétype du deck : La Toile de Khim Tay agressive, La Peste rouge agressive, L'Aube d'Eraserias contrôle, Les Pirates de la Baie équilibrée, La Garde des Hommes équilibrée, L'Essaim de la nuit agressive, La Couronne d'épines agressive, Le Bosquet sacré contrôle, La Crypte éternelle équilibrée, La Batterie de la Baie contrôle, L'Atelier Desäng équilibrée, Le Pacte de chair équilibrée, La Brume des contrebandiers agressive, Les Yeux du Val'Helm équilibrée, La Légion dorée équilibrée, La Nuée écarlate agressive, L'Arsenal contrôle, La Compagnie franche agressive, Le Conclave des voiles contrôle, Les Jardins de Slaviri contrôle, Le Sabbat de sang agressive, Les Naufrageurs équilibrée.

Parties jouées jusqu'au bout, sans limite de tours : un deck vide fait subir la fatigue. Seule exception, une partie bloquée est arrêtée et comptée nulle : les deux decks vides, aucun pion ni bâtiment éliminé et aucun Empereur blessé pendant 60 tours de joueur (par exemple un Empereur qui se soigne plus vite que la fatigue, sur un plateau où plus personne n'attaque).

## Decks

30 parties par affiche ; 20.2 tours par joueur en moyenne ; 0 % de parties bloquées.

Victoires du deck de la ligne contre celui de la colonne : pourcentage des parties, puis victoires et défaites (le reste : parties bloquées). « Aux points » compte les parties arrêtées où ce deck dominait nettement, avec les victoires.

| | La Toile de Khim Tay | La Peste rouge | L'Aube d'Eraserias | Les Pirates de la Baie | La Garde des Hommes | L'Essaim de la nuit | La Couronne d'épines | Le Bosquet sacré | La Crypte éternelle | La Batterie de la Baie | L'Atelier Desäng | Le Pacte de chair | La Brume des contrebandiers | Les Yeux du Val'Helm | La Légion dorée | La Nuée écarlate | L'Arsenal | La Compagnie franche | Le Conclave des voiles | Les Jardins de Slaviri | Le Sabbat de sang | Les Naufrageurs | Total | Aux points |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **La Toile de Khim Tay** | miroir : 30/30 conclues | 73 % (22-8) | 43 % (13-17) | 43 % (13-17) | 17 % (5-25) | 40 % (12-18) | 43 % (13-17) | 17 % (5-25) | 37 % (11-19) | 37 % (11-19) | 10 % (3-27) | 40 % (12-18) | 37 % (11-19) | 33 % (10-20) | 13 % (4-26) | 27 % (8-22) | 27 % (8-22) | 37 % (11-19) | 63 % (19-11) | 17 % (5-25) | 27 % (8-22) | 13 % (4-26) | **33 %** (208-422) | 33 % |
| **La Peste rouge** | 27 % (8-22) | miroir : 30/30 conclues | 20 % (6-24) | 43 % (13-17) | 3 % (1-29) | 7 % (2-28) | 17 % (5-25) | 13 % (4-26) | 10 % (3-27) | 30 % (9-21) | 3 % (1-29) | 3 % (1-29) | 30 % (9-21) | 20 % (6-24) | 7 % (2-28) | 3 % (1-29) | 40 % (12-18) | 27 % (8-22) | 27 % (8-22) | 3 % (1-29) | 20 % (6-24) | 10 % (3-27) | **17 %** (109-521) | 17 % |
| **L'Aube d'Eraserias** | 57 % (17-13) | 80 % (24-6) | miroir : 30/30 conclues | 30 % (9-21) | 73 % (22-8) | 47 % (14-16) | 60 % (18-12) | 17 % (5-25) | 63 % (19-11) | 33 % (10-20) | 17 % (5-25) | 60 % (18-12) | 73 % (22-8) | 70 % (21-9) | 50 % (15-15) | 40 % (12-18) | 43 % (13-17) | 53 % (16-14) | 60 % (18-12) | 33 % (10-20) | 60 % (18-12) | 40 % (12-18) | **50 %** (318-312) | 50 % |
| **Les Pirates de la Baie** | 57 % (17-13) | 57 % (17-13) | 70 % (21-9) | miroir : 30/30 conclues | 17 % (5-25) | 17 % (5-25) | 20 % (6-24) | 33 % (10-20) | 37 % (11-19) | 43 % (13-17) | 33 % (10-20) | 33 % (10-20) | 20 % (6-24) | 40 % (12-18) | 17 % (5-25) | 23 % (7-23) | 40 % (12-18) | 33 % (10-20) | 47 % (14-16) | 27 % (8-22) | 20 % (6-24) | 17 % (5-25) | **33 %** (210-420) | 33 % |
| **La Garde des Hommes** | 83 % (25-5) | 97 % (29-1) | 27 % (8-22) | 83 % (25-5) | miroir : 30/30 conclues | 53 % (16-14) | 73 % (22-8) | 23 % (7-23) | 27 % (8-22) | 77 % (23-7) | 53 % (16-14) | 33 % (10-20) | 90 % (27-3) | 53 % (16-14) | 33 % (10-20) | 27 % (8-22) | 43 % (13-17) | 30 % (9-21) | 60 % (18-12) | 20 % (6-24) | 90 % (27-3) | 57 % (17-13) | **54 %** (340-290) | 54 % |
| **L'Essaim de la nuit** | 60 % (18-12) | 93 % (28-2) | 53 % (16-14) | 83 % (25-5) | 47 % (14-16) | miroir : 30/30 conclues | 50 % (15-15) | 67 % (20-10) | 57 % (17-13) | 60 % (18-12) | 27 % (8-22) | 50 % (15-15) | 77 % (23-7) | 43 % (13-17) | 20 % (6-24) | 40 % (12-18) | 57 % (17-13) | 33 % (10-20) | 73 % (22-8) | 17 % (5-25) | 67 % (20-10) | 70 % (21-9) | **54 %** (343-287) | 54 % |
| **La Couronne d'épines** | 57 % (17-13) | 83 % (25-5) | 40 % (12-18) | 80 % (24-6) | 27 % (8-22) | 50 % (15-15) | miroir : 30/30 conclues | 17 % (5-25) | 27 % (8-22) | 57 % (17-13) | 70 % (21-9) | 47 % (14-16) | 53 % (16-14) | 57 % (17-13) | 17 % (5-25) | 43 % (13-17) | 57 % (17-13) | 33 % (10-20) | 53 % (16-14) | 13 % (4-26) | 50 % (15-15) | 43 % (13-17) | **46 %** (292-338) | 46 % |
| **Le Bosquet sacré** | 83 % (25-5) | 87 % (26-4) | 83 % (25-5) | 67 % (20-10) | 77 % (23-7) | 33 % (10-20) | 83 % (25-5) | miroir : 30/30 conclues | 77 % (23-7) | 57 % (17-13) | 37 % (11-19) | 47 % (14-16) | 70 % (21-9) | 63 % (19-11) | 77 % (23-7) | 40 % (12-18) | 73 % (22-8) | 70 % (21-9) | 93 % (28-2) | 63 % (19-11) | 83 % (25-5) | 40 % (12-18) | **67 %** (421-209) | 67 % |
| **La Crypte éternelle** | 63 % (19-11) | 90 % (27-3) | 37 % (11-19) | 63 % (19-11) | 73 % (22-8) | 43 % (13-17) | 73 % (22-8) | 23 % (7-23) | miroir : 30/30 conclues | 63 % (19-11) | 43 % (13-17) | 57 % (17-13) | 47 % (14-16) | 60 % (18-12) | 40 % (12-18) | 47 % (14-16) | 37 % (11-19) | 30 % (9-21) | 73 % (22-8) | 27 % (8-22) | 63 % (19-11) | 37 % (11-19) | **52 %** (327-303) | 52 % |
| **La Batterie de la Baie** | 63 % (19-11) | 70 % (21-9) | 67 % (20-10) | 57 % (17-13) | 23 % (7-23) | 40 % (12-18) | 43 % (13-17) | 43 % (13-17) | 37 % (11-19) | miroir : 30/30 conclues | 20 % (6-24) | 13 % (4-26) | 47 % (14-16) | 10 % (3-27) | 10 % (3-27) | 7 % (2-28) | 43 % (13-17) | 50 % (15-15) | 40 % (12-18) | 23 % (7-23) | 27 % (8-22) | 10 % (3-27) | **35 %** (223-407) | 35 % |
| **L'Atelier Desäng** | 90 % (27-3) | 97 % (29-1) | 83 % (25-5) | 67 % (20-10) | 47 % (14-16) | 73 % (22-8) | 30 % (9-21) | 63 % (19-11) | 57 % (17-13) | 80 % (24-6) | miroir : 30/30 conclues | 77 % (23-7) | 50 % (15-15) | 77 % (23-7) | 47 % (14-16) | 63 % (19-11) | 70 % (21-9) | 63 % (19-11) | 70 % (21-9) | 43 % (13-17) | 47 % (14-16) | 43 % (13-17) | **64 %** (401-229) | 64 % |
| **Le Pacte de chair** | 60 % (18-12) | 97 % (29-1) | 40 % (12-18) | 67 % (20-10) | 67 % (20-10) | 50 % (15-15) | 53 % (16-14) | 53 % (16-14) | 43 % (13-17) | 87 % (26-4) | 23 % (7-23) | miroir : 30/30 conclues | 73 % (22-8) | 57 % (17-13) | 37 % (11-19) | 33 % (10-20) | 83 % (25-5) | 37 % (11-19) | 80 % (24-6) | 17 % (5-25) | 67 % (20-10) | 50 % (15-15) | **56 %** (352-278) | 56 % |
| **La Brume des contrebandiers** | 63 % (19-11) | 70 % (21-9) | 27 % (8-22) | 80 % (24-6) | 10 % (3-27) | 23 % (7-23) | 47 % (14-16) | 30 % (9-21) | 53 % (16-14) | 53 % (16-14) | 50 % (15-15) | 27 % (8-22) | miroir : 30/30 conclues | 50 % (15-15) | 13 % (4-26) | 40 % (12-18) | 30 % (9-21) | 50 % (15-15) | 57 % (17-13) | 23 % (7-23) | 37 % (11-19) | 37 % (11-19) | **41 %** (261-369) | 41 % |
| **Les Yeux du Val'Helm** | 67 % (20-10) | 80 % (24-6) | 30 % (9-21) | 60 % (18-12) | 47 % (14-16) | 57 % (17-13) | 43 % (13-17) | 37 % (11-19) | 40 % (12-18) | 90 % (27-3) | 23 % (7-23) | 43 % (13-17) | 50 % (15-15) | miroir : 30/30 conclues | 53 % (16-14) | 50 % (15-15) | 53 % (16-14) | 60 % (18-12) | 73 % (22-8) | 27 % (8-22) | 40 % (12-18) | 40 % (12-18) | **51 %** (319-311) | 51 % |
| **La Légion dorée** | 87 % (26-4) | 93 % (28-2) | 50 % (15-15) | 83 % (25-5) | 67 % (20-10) | 80 % (24-6) | 83 % (25-5) | 23 % (7-23) | 60 % (18-12) | 90 % (27-3) | 53 % (16-14) | 63 % (19-11) | 87 % (26-4) | 47 % (14-16) | miroir : 30/30 conclues | 50 % (15-15) | 47 % (14-16) | 60 % (18-12) | 80 % (24-6) | 20 % (6-24) | 87 % (26-4) | 67 % (20-10) | **66 %** (413-217) | 66 % |
| **La Nuée écarlate** | 73 % (22-8) | 97 % (29-1) | 60 % (18-12) | 77 % (23-7) | 73 % (22-8) | 60 % (18-12) | 57 % (17-13) | 60 % (18-12) | 53 % (16-14) | 93 % (28-2) | 37 % (11-19) | 67 % (20-10) | 60 % (18-12) | 50 % (15-15) | 50 % (15-15) | miroir : 30/30 conclues | 37 % (11-19) | 37 % (11-19) | 40 % (12-18) | 17 % (5-25) | 57 % (17-13) | 47 % (14-16) | **57 %** (360-270) | 57 % |
| **L'Arsenal** | 73 % (22-8) | 60 % (18-12) | 57 % (17-13) | 60 % (18-12) | 57 % (17-13) | 43 % (13-17) | 43 % (13-17) | 27 % (8-22) | 63 % (19-11) | 57 % (17-13) | 30 % (9-21) | 17 % (5-25) | 70 % (21-9) | 47 % (14-16) | 53 % (16-14) | 63 % (19-11) | miroir : 30/30 conclues | 63 % (19-11) | 63 % (19-11) | 23 % (7-23) | 43 % (13-17) | 40 % (12-18) | **50 %** (316-314) | 50 % |
| **La Compagnie franche** | 63 % (19-11) | 73 % (22-8) | 47 % (14-16) | 67 % (20-10) | 70 % (21-9) | 67 % (20-10) | 67 % (20-10) | 30 % (9-21) | 70 % (21-9) | 50 % (15-15) | 37 % (11-19) | 63 % (19-11) | 50 % (15-15) | 40 % (12-18) | 40 % (12-18) | 63 % (19-11) | 37 % (11-19) | miroir : 30/30 conclues | 53 % (16-14) | 13 % (4-26) | 70 % (21-9) | 37 % (11-19) | **53 %** (332-298) | 53 % |
| **Le Conclave des voiles** | 37 % (11-19) | 73 % (22-8) | 40 % (12-18) | 53 % (16-14) | 40 % (12-18) | 27 % (8-22) | 47 % (14-16) | 7 % (2-28) | 27 % (8-22) | 60 % (18-12) | 30 % (9-21) | 20 % (6-24) | 43 % (13-17) | 27 % (8-22) | 20 % (6-24) | 60 % (18-12) | 37 % (11-19) | 47 % (14-16) | miroir : 30/30 conclues | 30 % (9-21) | 60 % (18-12) | 40 % (12-18) | **39 %** (247-383) | 39 % |
| **Les Jardins de Slaviri** | 83 % (25-5) | 97 % (29-1) | 67 % (20-10) | 73 % (22-8) | 80 % (24-6) | 83 % (25-5) | 87 % (26-4) | 37 % (11-19) | 73 % (22-8) | 77 % (23-7) | 57 % (17-13) | 83 % (25-5) | 77 % (23-7) | 73 % (22-8) | 80 % (24-6) | 83 % (25-5) | 77 % (23-7) | 87 % (26-4) | 70 % (21-9) | miroir : 29/30 conclues | 70 % (21-9) | 63 % (19-11) | **75 %** (473-157) | 75 % |
| **Le Sabbat de sang** | 73 % (22-8) | 80 % (24-6) | 40 % (12-18) | 80 % (24-6) | 10 % (3-27) | 33 % (10-20) | 50 % (15-15) | 17 % (5-25) | 37 % (11-19) | 73 % (22-8) | 53 % (16-14) | 33 % (10-20) | 63 % (19-11) | 60 % (18-12) | 13 % (4-26) | 43 % (13-17) | 57 % (17-13) | 30 % (9-21) | 40 % (12-18) | 30 % (9-21) | miroir : 30/30 conclues | 40 % (12-18) | **46 %** (287-343) | 46 % |
| **Les Naufrageurs** | 87 % (26-4) | 90 % (27-3) | 60 % (18-12) | 83 % (25-5) | 43 % (13-17) | 30 % (9-21) | 57 % (17-13) | 60 % (18-12) | 63 % (19-11) | 90 % (27-3) | 57 % (17-13) | 50 % (15-15) | 63 % (19-11) | 60 % (18-12) | 33 % (10-20) | 53 % (16-14) | 60 % (18-12) | 63 % (19-11) | 60 % (18-12) | 37 % (11-19) | 60 % (18-12) | miroir : 30/30 conclues | **60 %** (378-252) | 60 % |

Classement (victoires) : Les Jardins de Slaviri 75 %, Le Bosquet sacré 67 %, La Légion dorée 66 %, L'Atelier Desäng 64 %, Les Naufrageurs 60 %, La Nuée écarlate 57 %, Le Pacte de chair 56 %, L'Essaim de la nuit 54 %, La Garde des Hommes 54 %, La Compagnie franche 53 %, La Crypte éternelle 52 %, Les Yeux du Val'Helm 51 %, L'Aube d'Eraserias 50 %, L'Arsenal 50 %, La Couronne d'épines 46 %, Le Sabbat de sang 46 %, La Brume des contrebandiers 41 %, Le Conclave des voiles 39 %, La Batterie de la Baie 35 %, Les Pirates de la Baie 33 %, La Toile de Khim Tay 33 %, La Peste rouge 17 %.

## Premier et second joueur

| Parties | Nombre | Le premier gagne | Le second gagne | Bloquées |
| --- | --- | --- | --- | --- |
| Toutes | 7590 | 51 % | 49 % | 0 % |
| Miroirs (même deck des deux côtés) | 660 | 48 % | 52 % | 0 % |

## Fins de partie

- Le vrai Empereur adverse est éliminé : 7589 (100 %).
- partie bloquée : 1 (0 %).

Durée, en tours de joueur : 1282 parties de 20 tours ou moins, 2790 de 21 à 40, 1998 de 41 à 60, 1519 de 61 à 80, 1 de plus de 80 (la plus longue : 134 tours).

Parties bloquées (ou arrêtées au garde-fou de 1000 tours), par affiche : Les Jardins de Slaviri contre Les Jardins de Slaviri (1).

Vrai Empereur du vainqueur : 8.8 PV restants en moyenne (de 3 à 10 au départ selon l'Empereur). Parties arrêtées : 2.5 PV en moyenne, 3 au plus haut.

Ressources non dépensées à la fin, par joueur : 27.2 PO et 74.1 faveurs en moyenne.

## Parties sans fin

1 parties, détaillées sur leurs 60 derniers tours de joueur. Pour chaque joueur : son Empereur et les PV de ses Empereurs (vrai d'abord) au début et à la fin de ces tours ; les PV qu'ils ont regagnés, par carte ou capacité, et les dégâts qu'ils ont subis, par raison ; ses attaques ; ses pions à la fin (qui peuvent attaquer, immobiles, à portée d'un Empereur adverse au prochain tour).

### Les Jardins de Slaviri contre Les Jardins de Slaviri (graine 6102479, partie bloquée, tour 134)

- Les Jardins de Slaviri (Khim Tay - la Vie et la Mort) : PV 2 → 2 ; regagnés : rien ; subis : rien ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 0 perdus ; 0 pions, dont 0 qui attaquent, 0 immobiles, 1 Empereur(s) adverse(s) à portée ; main 0, 18 PO, 1210 faveurs.
- Les Jardins de Slaviri (Khim Tay - la Vie et la Mort) : PV 3 → 3 ; regagnés : rien ; subis : rien ; 0 attaques, dont 0 sur un Empereur et 0 sur un bâtiment ; 0 pions adverses éliminés, 0 perdus ; 1 pions, dont 1 qui attaquent, 0 immobiles, 1 Empereur(s) adverse(s) à portée ; main 1, 17 PO, 1041 faveurs.
- Plateau : 69 cases libres. Empereurs qui n'ont rien perdu : Les Jardins de Slaviri et Les Jardins de Slaviri.

## Durée des parties

Parties décidées (7589) : 20,2 tours par joueur en moyenne, 19,0 en médiane (tour affiché à l'écran : un tour quand les deux joueurs ont joué).

Actions par tour de joueur, en moyenne : cartes jouées 1,1, déplacements 1,4, attaques 1,1, actifs 1,7, choix 1,4, améliorations 0,4, Voyance et défausses 0,2. L'IA joue tout ce qu'elle peut ; un joueur humain fait sans doute un peu moins d'actions par tour.

Temps estimé d'une partie (hypothèses de `DUREES` dans `outils/tournoi.ts`, en secondes : joueur rapide (habitué du jeu) 10 par tour, 8 par carte jouée, 3 par déplacement, 4 par attaque, 5 par actif, 3 par choix, 45 de mise en place ; joueur moyen 15 par tour, 12 par carte jouée, 4 par déplacement, 5 par attaque, 8 par actif, 5 par choix, 60 de mise en place ; joueur réfléchi (découvre ses cartes) 25 par tour, 20 par carte jouée, 6 par déplacement, 8 par attaque, 12 par actif, 8 par choix, 90 de mise en place). Le temps de l'adversaire compte : la partie dure la somme des tours des deux joueurs. Les animations du tour adverse ne sont pas comptées.

| Profil | Moyenne | Médiane | 1 partie sur 4 dure moins de | 1 partie sur 4 dure plus de |
| --- | --- | --- | --- | --- |
| joueur rapide (habitué du jeu) | 28 min | 25 min | 15 min | 41 min |
| joueur moyen | 42 min | 38 min | 22 min | 61 min |
| joueur réfléchi (découvre ses cartes) | 67 min | 60 min | 35 min | 97 min |

Par deck (ses parties décidées, miroirs compris) : tours de ce joueur, actions de ce deck par tour, secondes par tour d'un joueur moyen, temps de la partie entière pour chaque profil.

| Deck | Parties | Tours par joueur | En victoire | En défaite | Cartes par tour | Déplacements | Attaques | Actifs | Secondes par tour (moyen) | Partie : rapide | Moyen | Réfléchi |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| La Peste rouge | 660 | 16,4 | 17,4 | 16,1 | 1,1 | 0,9 | 0,5 | 0,3 | 39 | 18 min | 27 min | 44 min |
| L'Atelier Desäng | 660 | 14,3 | 12,6 | 17,1 | 1,3 | 1,3 | 1,0 | 1,0 | 55 | 19 min | 28 min | 45 min |
| Le Sabbat de sang | 660 | 16,3 | 13,4 | 18,8 | 1,4 | 0,9 | 0,8 | 0,9 | 52 | 21 min | 31 min | 50 min |
| Les Pirates de la Baie | 660 | 17,7 | 16,3 | 19,0 | 1,2 | 0,6 | 0,5 | 0,6 | 44 | 21 min | 32 min | 51 min |
| La Batterie de la Baie | 660 | 18,9 | 22,0 | 17,3 | 0,7 | 0,7 | 0,8 | 1,6 | 48 | 23 min | 34 min | 54 min |
| Les Naufrageurs | 660 | 17,2 | 16,0 | 19,1 | 1,3 | 1,1 | 1,2 | 0,8 | 54 | 23 min | 34 min | 55 min |
| Les Yeux du Val'Helm | 660 | 17,3 | 17,3 | 17,2 | 1,2 | 1,5 | 2,0 | 1,1 | 59 | 24 min | 36 min | 57 min |
| La Couronne d'épines | 660 | 17,8 | 15,1 | 20,2 | 1,3 | 1,5 | 0,9 | 1,2 | 58 | 24 min | 36 min | 58 min |
| L'Essaim de la nuit | 660 | 18,1 | 18,1 | 18,3 | 0,9 | 1,6 | 0,8 | 1,4 | 57 | 25 min | 37 min | 59 min |
| La Toile de Khim Tay | 660 | 18,0 | 17,6 | 18,4 | 0,9 | 1,9 | 1,1 | 1,5 | 60 | 26 min | 38 min | 60 min |
| La Nuée écarlate | 660 | 20,2 | 20,2 | 20,7 | 0,7 | 2,0 | 1,0 | 1,4 | 55 | 28 min | 41 min | 65 min |
| La Brume des contrebandiers | 660 | 19,3 | 17,4 | 20,9 | 1,2 | 1,6 | 1,1 | 1,4 | 64 | 28 min | 41 min | 66 min |
| Le Conclave des voiles | 660 | 20,8 | 19,3 | 21,9 | 1,2 | 1,2 | 0,9 | 1,1 | 58 | 28 min | 42 min | 67 min |
| La Compagnie franche | 660 | 20,4 | 21,5 | 19,4 | 1,0 | 1,9 | 1,5 | 1,2 | 57 | 29 min | 42 min | 67 min |
| L'Arsenal | 660 | 21,0 | 24,2 | 17,9 | 0,9 | 1,2 | 1,2 | 2,3 | 64 | 30 min | 45 min | 71 min |
| Le Pacte de chair | 660 | 20,7 | 20,0 | 21,5 | 1,5 | 1,3 | 0,8 | 2,4 | 75 | 32 min | 48 min | 76 min |
| Les Jardins de Slaviri | 659 | 22,1 | 22,3 | 22,5 | 1,2 | 1,8 | 1,8 | 1,4 | 66 | 33 min | 49 min | 77 min |
| La Garde des Hommes | 660 | 22,6 | 20,0 | 25,7 | 1,1 | 1,7 | 1,3 | 2,3 | 66 | 33 min | 50 min | 79 min |
| La Crypte éternelle | 660 | 23,0 | 22,3 | 24,0 | 1,1 | 1,9 | 1,4 | 1,8 | 74 | 37 min | 55 min | 87 min |
| La Légion dorée | 660 | 24,8 | 24,2 | 26,6 | 0,9 | 1,9 | 1,4 | 2,0 | 65 | 37 min | 55 min | 87 min |
| Le Bosquet sacré | 660 | 25,5 | 28,5 | 20,9 | 1,1 | 1,2 | 1,2 | 2,5 | 73 | 39 min | 58 min | 93 min |
| L'Aube d'Eraserias | 660 | 28,8 | 31,3 | 26,6 | 1,1 | 0,9 | 0,8 | 3,7 | 79 | 45 min | 69 min | 109 min |

## Cartes

Taux de victoire du joueur qui a joué la carte au moins une fois dans la partie (parties bloquées exclues ; cartes jouées dans 190 parties ou plus : 232 sur 248 jouées). Une carte chère est jouée tard, donc plus souvent par le joueur qui a tenu : à lire avec prudence.

### Les 15 plus hautes

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Slaviri | Khim Tay | Rare bâtiment | 468 | 78 % |
| Ionde des jungles | Filitus | Commun pion | 570 | 77 % |
| Iflöris - Reine des fleurs | Filitus | Épique pion | 630 | 77 % |
| Sorcière Yül | Filitus | Commun pion | 554 | 76 % |
| Marche de la forêt | Filitus | Épique sort | 410 | 75 % |
| Mer des Hommes | Filitus | Rare bâtiment | 573 | 75 % |
| Reconstruction | Filitus | Commun sort | 262 | 75 % |
| Trésor | Filitus | Commun sort | 561 | 75 % |
| Erik De Fontaine | Filitus | Rare pion | 641 | 74 % |
| Wryäd | Khim Tay | Commun pion | 635 | 74 % |
| Temple des Neuf | Filitus | Commun bâtiment | 644 | 74 % |
| Arfia | Filitus | Commun bâtiment | 637 | 73 % |
| L'ensorceleuse | Filitus | Commun pion | 582 | 71 % |
| Filitu'Hoi | Filitus | Épique bâtiment | 773 | 71 % |
| Moxya des larmes | Filitus | Rare pion | 458 | 71 % |

### Les 15 plus basses

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Prêtre Rouge | Héra | Commun pion | 541 | 18 % |
| Bête d'Hépo | Héra | Rare pion | 242 | 20 % |
| Maladie vivante | Héra | Commun pion | 576 | 20 % |
| Vasile Davorin | Renanda | Rare pion | 406 | 20 % |
| Assassin rouge | Héra | Rare pion | 501 | 21 % |
| Champ pestiféré | Héra | Commun bâtiment | 617 | 21 % |
| Répandeur de peste | Héra | Commun pion | 556 | 21 % |
| Porteur d'Hépo | Héra | Rare pion | 211 | 26 % |
| Fléau des rois | Héra | Rare sort | 191 | 27 % |
| Lisvall'Ba - la peste vivante | Héra | Épique pion | 272 | 28 % |
| Siphon des abysses | Renanda | Épique pion | 367 | 29 % |
| Zarenror'Rith | Khim Tay | Épique pion | 501 | 31 % |
| Inversement | Renanda | Rare sort | 268 | 32 % |
| Les trois cœurs d'Animenor | Khim Tay | Épique bâtiment | 370 | 34 % |
| Tiseuse de toile | Khim Tay | Rare pion | 429 | 34 % |

Cartes des decks de départ jamais jouées par l'IA dans une partie décidée (10) : Pris dans la toile, L'ère de Filitus, Champ de mines, Abordage, Oubli, Butin de guerre, Vérité, Conseil de guerre, L'ère d'Héra, Bombe.
