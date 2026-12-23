# Simulations : decks de départ, premier et second joueur

Produit par `npm run tournoi -- --lire final-61.json,final-62.json,final-63.json --styles --sans-limite --rapport` : 7590 parties complètes jouées par l'IA de `src/simulation/partie.ts` entre les decks de départ (`data/decks-depart.json`), avec les règles du jeu.

L'IA ne regarde qu'un coup en avant, ne bluffe pas et sous-joue les cartes dont l'intérêt est indirect : ces chiffres comparent les decks entre eux, ils ne remplacent pas des parties entre joueurs.

Style de l'IA selon l'archétype du deck : La Toile de Khim Tay agressive, La Peste rouge agressive, L'Aube d'Eraserias contrôle, Les Pirates de la Baie équilibrée, La Garde des Hommes équilibrée, L'Essaim de la nuit agressive, La Couronne d'épines agressive, Le Bosquet sacré contrôle, La Crypte éternelle équilibrée, La Batterie de la Baie contrôle, L'Atelier Desäng équilibrée, Le Pacte de chair équilibrée, La Brume des contrebandiers agressive, Les Yeux du Val'Helm équilibrée, La Légion dorée équilibrée, La Nuée écarlate agressive, L'Arsenal contrôle, La Compagnie franche agressive, Le Conclave des voiles contrôle, Les Jardins de Slaviri contrôle, Le Sabbat de sang agressive, Les Naufrageurs équilibrée.

Parties jouées jusqu'au bout, sans limite de tours : un deck vide fait subir la fatigue. Seule exception, une partie bloquée est arrêtée et comptée nulle : les deux decks vides, aucun pion ni bâtiment éliminé et aucun Empereur blessé pendant 60 tours de joueur (par exemple un Empereur qui se soigne plus vite que la fatigue, sur un plateau où plus personne n'attaque).

## Decks

30 parties par affiche ; 18.5 tours par joueur en moyenne ; 0 % de parties bloquées.

Victoires du deck de la ligne contre celui de la colonne : pourcentage des parties, puis victoires et défaites (le reste : parties bloquées). « Aux points » compte les parties arrêtées où ce deck dominait nettement, avec les victoires.

| | La Toile de Khim Tay | La Peste rouge | L'Aube d'Eraserias | Les Pirates de la Baie | La Garde des Hommes | L'Essaim de la nuit | La Couronne d'épines | Le Bosquet sacré | La Crypte éternelle | La Batterie de la Baie | L'Atelier Desäng | Le Pacte de chair | La Brume des contrebandiers | Les Yeux du Val'Helm | La Légion dorée | La Nuée écarlate | L'Arsenal | La Compagnie franche | Le Conclave des voiles | Les Jardins de Slaviri | Le Sabbat de sang | Les Naufrageurs | Total | Aux points |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **La Toile de Khim Tay** | miroir : 30/30 conclues | 67 % (20-10) | 80 % (24-6) | 43 % (13-17) | 37 % (11-19) | 10 % (3-27) | 33 % (10-20) | 53 % (16-14) | 20 % (6-24) | 33 % (10-20) | 17 % (5-25) | 47 % (14-16) | 40 % (12-18) | 30 % (9-21) | 30 % (9-21) | 17 % (5-25) | 20 % (6-24) | 33 % (10-20) | 67 % (20-10) | 13 % (4-26) | 20 % (6-24) | 13 % (4-26) | **34 %** (217-413) | 34 % |
| **La Peste rouge** | 33 % (10-20) | miroir : 30/30 conclues | 73 % (22-8) | 47 % (14-16) | 10 % (3-27) | 7 % (2-28) | 20 % (6-24) | 50 % (15-15) | 3 % (1-29) | 37 % (11-19) | 3 % (1-29) | 17 % (5-25) | 33 % (10-20) | 23 % (7-23) | 3 % (1-29) | 3 % (1-29) | 40 % (12-18) | 27 % (8-22) | 43 % (13-17) | 0 % (0-30) | 7 % (2-28) | 10 % (3-27) | **23 %** (147-483) | 23 % |
| **L'Aube d'Eraserias** | 20 % (6-24) | 27 % (8-22) | miroir : 30/30 conclues | 10 % (3-27) | 50 % (15-15) | 17 % (5-25) | 67 % (20-10) | 23 % (7-23) | 7 % (2-28) | 20 % (6-24) | 17 % (5-25) | 53 % (16-14) | 73 % (22-8) | 33 % (10-20) | 17 % (5-25) | 7 % (2-28) | 10 % (3-27) | 10 % (3-27) | 37 % (11-19) | 7 % (2-28) | 67 % (20-10) | 3 % (1-29) | **27 %** (172-458) | 27 % |
| **Les Pirates de la Baie** | 57 % (17-13) | 53 % (16-14) | 90 % (27-3) | miroir : 30/30 conclues | 33 % (10-20) | 27 % (8-22) | 43 % (13-17) | 63 % (19-11) | 30 % (9-21) | 33 % (10-20) | 33 % (10-20) | 40 % (12-18) | 47 % (14-16) | 23 % (7-23) | 23 % (7-23) | 17 % (5-25) | 43 % (13-17) | 33 % (10-20) | 43 % (13-17) | 23 % (7-23) | 23 % (7-23) | 17 % (5-25) | **38 %** (239-391) | 38 % |
| **La Garde des Hommes** | 63 % (19-11) | 90 % (27-3) | 50 % (15-15) | 67 % (20-10) | miroir : 30/30 conclues | 50 % (15-15) | 63 % (19-11) | 30 % (9-21) | 13 % (4-26) | 80 % (24-6) | 30 % (9-21) | 63 % (19-11) | 90 % (27-3) | 50 % (15-15) | 17 % (5-25) | 17 % (5-25) | 50 % (15-15) | 50 % (15-15) | 73 % (22-8) | 7 % (2-28) | 77 % (23-7) | 43 % (13-17) | **51 %** (322-308) | 51 % |
| **L'Essaim de la nuit** | 90 % (27-3) | 93 % (28-2) | 83 % (25-5) | 73 % (22-8) | 50 % (15-15) | miroir : 30/30 conclues | 43 % (13-17) | 80 % (24-6) | 40 % (12-18) | 63 % (19-11) | 30 % (9-21) | 63 % (19-11) | 67 % (20-10) | 43 % (13-17) | 30 % (9-21) | 37 % (11-19) | 50 % (15-15) | 37 % (11-19) | 73 % (22-8) | 3 % (1-29) | 53 % (16-14) | 57 % (17-13) | **55 %** (348-282) | 55 % |
| **La Couronne d'épines** | 67 % (20-10) | 80 % (24-6) | 33 % (10-20) | 57 % (17-13) | 37 % (11-19) | 57 % (17-13) | miroir : 30/30 conclues | 33 % (10-20) | 30 % (9-21) | 63 % (19-11) | 57 % (17-13) | 43 % (13-17) | 57 % (17-13) | 80 % (24-6) | 20 % (6-24) | 40 % (12-18) | 63 % (19-11) | 53 % (16-14) | 33 % (10-20) | 37 % (11-19) | 43 % (13-17) | 47 % (14-16) | **49 %** (309-321) | 49 % |
| **Le Bosquet sacré** | 47 % (14-16) | 50 % (15-15) | 77 % (23-7) | 37 % (11-19) | 70 % (21-9) | 20 % (6-24) | 67 % (20-10) | miroir : 30/30 conclues | 23 % (7-23) | 27 % (8-22) | 20 % (6-24) | 43 % (13-17) | 73 % (22-8) | 40 % (12-18) | 30 % (9-21) | 13 % (4-26) | 27 % (8-22) | 33 % (10-20) | 63 % (19-11) | 3 % (1-29) | 53 % (16-14) | 17 % (5-25) | **40 %** (250-380) | 40 % |
| **La Crypte éternelle** | 80 % (24-6) | 97 % (29-1) | 93 % (28-2) | 70 % (21-9) | 87 % (26-4) | 60 % (18-12) | 70 % (21-9) | 77 % (23-7) | miroir : 30/30 conclues | 53 % (16-14) | 30 % (9-21) | 67 % (20-10) | 73 % (22-8) | 73 % (22-8) | 47 % (14-16) | 50 % (15-15) | 43 % (13-17) | 53 % (16-14) | 77 % (23-7) | 13 % (4-26) | 53 % (16-14) | 50 % (15-15) | **63 %** (395-235) | 63 % |
| **La Batterie de la Baie** | 67 % (20-10) | 63 % (19-11) | 80 % (24-6) | 67 % (20-10) | 20 % (6-24) | 37 % (11-19) | 37 % (11-19) | 73 % (22-8) | 47 % (14-16) | miroir : 30/30 conclues | 30 % (9-21) | 17 % (5-25) | 50 % (15-15) | 10 % (3-27) | 10 % (3-27) | 7 % (2-28) | 33 % (10-20) | 53 % (16-14) | 60 % (18-12) | 27 % (8-22) | 7 % (2-28) | 7 % (2-28) | **38 %** (240-390) | 38 % |
| **L'Atelier Desäng** | 83 % (25-5) | 97 % (29-1) | 83 % (25-5) | 67 % (20-10) | 70 % (21-9) | 70 % (21-9) | 43 % (13-17) | 80 % (24-6) | 70 % (21-9) | 70 % (21-9) | miroir : 30/30 conclues | 70 % (21-9) | 57 % (17-13) | 80 % (24-6) | 43 % (13-17) | 53 % (16-14) | 73 % (22-8) | 67 % (20-10) | 70 % (21-9) | 57 % (17-13) | 50 % (15-15) | 40 % (12-18) | **66 %** (418-212) | 66 % |
| **Le Pacte de chair** | 53 % (16-14) | 83 % (25-5) | 47 % (14-16) | 60 % (18-12) | 37 % (11-19) | 37 % (11-19) | 57 % (17-13) | 57 % (17-13) | 33 % (10-20) | 83 % (25-5) | 30 % (9-21) | miroir : 30/30 conclues | 80 % (24-6) | 30 % (9-21) | 17 % (5-25) | 23 % (7-23) | 57 % (17-13) | 17 % (5-25) | 60 % (18-12) | 7 % (2-28) | 47 % (14-16) | 50 % (15-15) | **46 %** (289-341) | 46 % |
| **La Brume des contrebandiers** | 60 % (18-12) | 67 % (20-10) | 27 % (8-22) | 53 % (16-14) | 10 % (3-27) | 33 % (10-20) | 43 % (13-17) | 27 % (8-22) | 27 % (8-22) | 50 % (15-15) | 43 % (13-17) | 20 % (6-24) | miroir : 30/30 conclues | 57 % (17-13) | 7 % (2-28) | 23 % (7-23) | 17 % (5-25) | 40 % (12-18) | 50 % (15-15) | 30 % (9-21) | 23 % (7-23) | 20 % (6-24) | **35 %** (218-412) | 35 % |
| **Les Yeux du Val'Helm** | 70 % (21-9) | 77 % (23-7) | 67 % (20-10) | 77 % (23-7) | 50 % (15-15) | 57 % (17-13) | 20 % (6-24) | 60 % (18-12) | 27 % (8-22) | 90 % (27-3) | 20 % (6-24) | 70 % (21-9) | 43 % (13-17) | miroir : 30/30 conclues | 43 % (13-17) | 53 % (16-14) | 57 % (17-13) | 57 % (17-13) | 70 % (21-9) | 27 % (8-22) | 27 % (8-22) | 37 % (11-19) | **52 %** (329-301) | 52 % |
| **La Légion dorée** | 70 % (21-9) | 97 % (29-1) | 83 % (25-5) | 77 % (23-7) | 83 % (25-5) | 70 % (21-9) | 80 % (24-6) | 70 % (21-9) | 53 % (16-14) | 90 % (27-3) | 57 % (17-13) | 83 % (25-5) | 93 % (28-2) | 57 % (17-13) | miroir : 30/30 conclues | 33 % (10-20) | 37 % (11-19) | 50 % (15-15) | 80 % (24-6) | 20 % (6-24) | 57 % (17-13) | 70 % (21-9) | **67 %** (423-207) | 67 % |
| **La Nuée écarlate** | 83 % (25-5) | 97 % (29-1) | 93 % (28-2) | 83 % (25-5) | 83 % (25-5) | 63 % (19-11) | 60 % (18-12) | 87 % (26-4) | 50 % (15-15) | 93 % (28-2) | 47 % (14-16) | 77 % (23-7) | 77 % (23-7) | 47 % (14-16) | 67 % (20-10) | miroir : 30/30 conclues | 37 % (11-19) | 50 % (15-15) | 67 % (20-10) | 17 % (5-25) | 53 % (16-14) | 30 % (9-21) | **65 %** (408-222) | 65 % |
| **L'Arsenal** | 80 % (24-6) | 60 % (18-12) | 90 % (27-3) | 57 % (17-13) | 50 % (15-15) | 50 % (15-15) | 37 % (11-19) | 73 % (22-8) | 57 % (17-13) | 67 % (20-10) | 27 % (8-22) | 43 % (13-17) | 83 % (25-5) | 43 % (13-17) | 63 % (19-11) | 63 % (19-11) | miroir : 30/30 conclues | 57 % (17-13) | 63 % (19-11) | 33 % (10-20) | 40 % (12-18) | 37 % (11-19) | **56 %** (352-278) | 56 % |
| **La Compagnie franche** | 67 % (20-10) | 73 % (22-8) | 90 % (27-3) | 67 % (20-10) | 50 % (15-15) | 63 % (19-11) | 47 % (14-16) | 67 % (20-10) | 47 % (14-16) | 47 % (14-16) | 33 % (10-20) | 83 % (25-5) | 60 % (18-12) | 43 % (13-17) | 50 % (15-15) | 50 % (15-15) | 43 % (13-17) | miroir : 30/30 conclues | 70 % (21-9) | 10 % (3-27) | 40 % (12-18) | 40 % (12-18) | **54 %** (342-288) | 54 % |
| **Le Conclave des voiles** | 33 % (10-20) | 57 % (17-13) | 63 % (19-11) | 57 % (17-13) | 27 % (8-22) | 27 % (8-22) | 67 % (20-10) | 37 % (11-19) | 23 % (7-23) | 40 % (12-18) | 30 % (9-21) | 40 % (12-18) | 50 % (15-15) | 30 % (9-21) | 20 % (6-24) | 33 % (10-20) | 37 % (11-19) | 30 % (9-21) | miroir : 30/30 conclues | 30 % (9-21) | 27 % (8-22) | 43 % (13-17) | **38 %** (240-390) | 38 % |
| **Les Jardins de Slaviri** | 87 % (26-4) | 100 % (30-0) | 93 % (28-2) | 77 % (23-7) | 93 % (28-2) | 97 % (29-1) | 63 % (19-11) | 97 % (29-1) | 87 % (26-4) | 73 % (22-8) | 43 % (13-17) | 93 % (28-2) | 70 % (21-9) | 73 % (22-8) | 80 % (24-6) | 83 % (25-5) | 67 % (20-10) | 90 % (27-3) | 70 % (21-9) | miroir : 30/30 conclues | 60 % (18-12) | 60 % (18-12) | **79 %** (497-133) | 79 % |
| **Le Sabbat de sang** | 80 % (24-6) | 93 % (28-2) | 33 % (10-20) | 77 % (23-7) | 23 % (7-23) | 47 % (14-16) | 57 % (17-13) | 47 % (14-16) | 47 % (14-16) | 93 % (28-2) | 50 % (15-15) | 53 % (16-14) | 77 % (23-7) | 73 % (22-8) | 43 % (13-17) | 47 % (14-16) | 60 % (18-12) | 60 % (18-12) | 73 % (22-8) | 40 % (12-18) | miroir : 30/30 conclues | 47 % (14-16) | **58 %** (366-264) | 58 % |
| **Les Naufrageurs** | 87 % (26-4) | 90 % (27-3) | 97 % (29-1) | 83 % (25-5) | 57 % (17-13) | 43 % (13-17) | 53 % (16-14) | 83 % (25-5) | 50 % (15-15) | 93 % (28-2) | 60 % (18-12) | 50 % (15-15) | 80 % (24-6) | 63 % (19-11) | 30 % (9-21) | 70 % (21-9) | 63 % (19-11) | 60 % (18-12) | 57 % (17-13) | 40 % (12-18) | 53 % (16-14) | miroir : 30/30 conclues | **65 %** (409-221) | 65 % |

Classement (victoires) : Les Jardins de Slaviri 79 %, La Légion dorée 67 %, L'Atelier Desäng 66 %, Les Naufrageurs 65 %, La Nuée écarlate 65 %, La Crypte éternelle 63 %, Le Sabbat de sang 58 %, L'Arsenal 56 %, L'Essaim de la nuit 55 %, La Compagnie franche 54 %, Les Yeux du Val'Helm 52 %, La Garde des Hommes 51 %, La Couronne d'épines 49 %, Le Pacte de chair 46 %, Le Bosquet sacré 40 %, La Batterie de la Baie 38 %, Le Conclave des voiles 38 %, Les Pirates de la Baie 38 %, La Brume des contrebandiers 35 %, La Toile de Khim Tay 34 %, L'Aube d'Eraserias 27 %, La Peste rouge 23 %.

## Premier et second joueur

| Parties | Nombre | Le premier gagne | Le second gagne | Bloquées |
| --- | --- | --- | --- | --- |
| Toutes | 7590 | 51 % | 49 % | 0 % |
| Miroirs (même deck des deux côtés) | 660 | 48 % | 52 % | 0 % |

## Fins de partie

- Le vrai Empereur adverse est éliminé : 7590 (100 %).

Durée, en tours de joueur : 1455 parties de 20 tours ou moins, 2928 de 21 à 40, 2674 de 41 à 60, 533 de 61 à 80, 0 de plus de 80 (la plus longue : 73 tours).

Parties bloquées (ou arrêtées au garde-fou de 1000 tours), par affiche : aucune.

Vrai Empereur du vainqueur : 7.5 PV restants en moyenne (de 3 à 10 au départ selon l'Empereur). Parties arrêtées : — PV en moyenne, 0 au plus haut.

Ressources non dépensées à la fin, par joueur : 19.3 PO et 55.8 faveurs en moyenne.

## Durée des parties

Parties décidées (7590) : 18,5 tours par joueur en moyenne, 18,5 en médiane (tour affiché à l'écran : un tour quand les deux joueurs ont joué).

Actions par tour de joueur, en moyenne : cartes jouées 1,2, déplacements 1,4, attaques 1,1, actifs 1,6, choix 1,4, améliorations 0,4, Voyance et défausses 0,2. L'IA joue tout ce qu'elle peut ; un joueur humain fait sans doute un peu moins d'actions par tour.

Temps estimé d'une partie (hypothèses de `DUREES` dans `outils/tournoi.ts`, en secondes : joueur rapide (habitué du jeu) 10 par tour, 8 par carte jouée, 3 par déplacement, 4 par attaque, 5 par actif, 3 par choix, 45 de mise en place ; joueur moyen 15 par tour, 12 par carte jouée, 4 par déplacement, 5 par attaque, 8 par actif, 5 par choix, 60 de mise en place ; joueur réfléchi (découvre ses cartes) 25 par tour, 20 par carte jouée, 6 par déplacement, 8 par attaque, 12 par actif, 8 par choix, 90 de mise en place). Le temps de l'adversaire compte : la partie dure la somme des tours des deux joueurs. Les animations du tour adverse ne sont pas comptées.

| Profil | Moyenne | Médiane | 1 partie sur 4 dure moins de | 1 partie sur 4 dure plus de |
| --- | --- | --- | --- | --- |
| joueur rapide (habitué du jeu) | 27 min | 25 min | 15 min | 37 min |
| joueur moyen | 39 min | 37 min | 22 min | 56 min |
| joueur réfléchi (découvre ses cartes) | 63 min | 60 min | 35 min | 88 min |

Par deck (ses parties décidées, miroirs compris) : tours de ce joueur, actions de ce deck par tour, secondes par tour d'un joueur moyen, temps de la partie entière pour chaque profil.

| Deck | Parties | Tours par joueur | En victoire | En défaite | Cartes par tour | Déplacements | Attaques | Actifs | Secondes par tour (moyen) | Partie : rapide | Moyen | Réfléchi |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| La Peste rouge | 660 | 15,8 | 19,8 | 14,5 | 1,1 | 0,8 | 0,5 | 0,3 | 39 | 18 min | 27 min | 43 min |
| Le Sabbat de sang | 660 | 13,5 | 10,8 | 17,0 | 1,8 | 1,1 | 0,8 | 1,3 | 63 | 19 min | 29 min | 46 min |
| L'Atelier Desäng | 660 | 14,1 | 13,2 | 15,7 | 1,4 | 1,3 | 1,0 | 1,2 | 57 | 19 min | 29 min | 46 min |
| Les Pirates de la Baie | 660 | 17,0 | 16,8 | 17,6 | 1,2 | 0,6 | 0,5 | 0,6 | 45 | 21 min | 31 min | 49 min |
| La Couronne d'épines | 660 | 14,4 | 11,5 | 17,2 | 1,6 | 1,5 | 0,8 | 1,5 | 66 | 21 min | 31 min | 50 min |
| La Batterie de la Baie | 660 | 17,5 | 20,5 | 16,0 | 0,7 | 0,6 | 0,7 | 1,6 | 47 | 21 min | 32 min | 51 min |
| Les Naufrageurs | 660 | 16,4 | 15,9 | 17,3 | 1,3 | 1,1 | 1,2 | 0,8 | 55 | 22 min | 33 min | 53 min |
| Les Yeux du Val'Helm | 660 | 16,4 | 17,6 | 14,8 | 1,2 | 1,5 | 1,9 | 1,0 | 59 | 23 min | 34 min | 54 min |
| La Brume des contrebandiers | 660 | 16,8 | 14,3 | 18,1 | 1,6 | 1,6 | 1,0 | 1,0 | 63 | 24 min | 36 min | 57 min |
| La Toile de Khim Tay | 660 | 17,1 | 18,2 | 16,8 | 1,0 | 1,9 | 1,0 | 1,3 | 60 | 24 min | 36 min | 58 min |
| L'Essaim de la nuit | 660 | 17,5 | 17,8 | 17,2 | 1,0 | 1,6 | 0,8 | 1,4 | 58 | 24 min | 36 min | 58 min |
| La Nuée écarlate | 660 | 19,2 | 20,3 | 18,3 | 0,8 | 1,9 | 1,0 | 1,3 | 55 | 27 min | 39 min | 63 min |
| La Compagnie franche | 660 | 19,3 | 21,1 | 17,5 | 1,1 | 1,8 | 1,4 | 1,2 | 57 | 27 min | 40 min | 64 min |
| L'Arsenal | 660 | 19,2 | 22,8 | 15,0 | 0,9 | 1,1 | 1,1 | 2,3 | 63 | 27 min | 41 min | 65 min |
| Le Conclave des voiles | 660 | 19,7 | 19,0 | 20,1 | 1,4 | 1,2 | 1,0 | 1,2 | 62 | 28 min | 41 min | 66 min |
| Les Jardins de Slaviri | 660 | 20,7 | 21,7 | 18,6 | 1,2 | 1,8 | 1,8 | 1,4 | 66 | 31 min | 46 min | 73 min |
| Le Pacte de chair | 660 | 19,2 | 17,3 | 20,7 | 1,7 | 1,2 | 0,7 | 2,6 | 80 | 31 min | 46 min | 74 min |
| La Garde des Hommes | 660 | 21,0 | 19,2 | 23,2 | 1,1 | 1,7 | 1,3 | 2,4 | 68 | 32 min | 47 min | 75 min |
| La Crypte éternelle | 660 | 21,0 | 21,3 | 20,9 | 1,2 | 1,9 | 1,4 | 1,8 | 74 | 34 min | 50 min | 80 min |
| La Légion dorée | 660 | 22,6 | 22,3 | 23,8 | 1,0 | 1,8 | 1,3 | 2,0 | 65 | 34 min | 50 min | 80 min |
| Le Bosquet sacré | 660 | 22,2 | 22,1 | 22,6 | 1,2 | 1,1 | 1,0 | 2,5 | 73 | 34 min | 52 min | 82 min |
| L'Aube d'Eraserias | 660 | 23,4 | 23,5 | 23,4 | 1,3 | 0,9 | 0,8 | 3,6 | 82 | 38 min | 57 min | 91 min |

## Cartes

Taux de victoire du joueur qui a joué la carte au moins une fois dans la partie (parties bloquées exclues ; cartes jouées dans 190 parties ou plus : 229 sur 252 jouées). Une carte chère est jouée tard, donc plus souvent par le joueur qui a tenu : à lire avec prudence.

### Les 15 plus hautes

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Slaviri | Khim Tay | Rare bâtiment | 450 | 84 % |
| Mer des Hommes | Filitus | Rare bâtiment | 564 | 81 % |
| Sorcière Yül | Filitus | Commun pion | 540 | 81 % |
| Iflöris - Reine des fleurs | Filitus | Épique pion | 623 | 81 % |
| Reconstruction | Filitus | Commun sort | 281 | 81 % |
| Ionde des jungles | Filitus | Commun pion | 566 | 80 % |
| Trésor | Filitus | Commun sort | 533 | 80 % |
| Wryäd | Khim Tay | Commun pion | 627 | 79 % |
| Erik De Fontaine | Filitus | Rare pion | 642 | 79 % |
| Temple des Neuf | Filitus | Commun bâtiment | 636 | 78 % |
| Arfia | Filitus | Commun bâtiment | 636 | 76 % |
| Catapulte | Universelles | Rare pion | 536 | 74 % |
| Nouveau départ | Renanda | Rare sort | 307 | 72 % |
| Canon | Universelles | Commun pion | 654 | 72 % |
| Hodara | Renanda | Épique bâtiment | 207 | 70 % |

### Les 15 plus basses

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Neona Raxh | Renanda | Rare pion | 306 | 22 % |
| Loup Le Baud | Khim Tay | Rare pion | 369 | 24 % |
| Prêtre Rouge | Héra | Commun pion | 542 | 25 % |
| Répandeur de peste | Héra | Commun pion | 558 | 27 % |
| Champ pestiféré | Héra | Commun bâtiment | 620 | 27 % |
| Maladie vivante | Héra | Commun pion | 579 | 27 % |
| Assassin rouge | Héra | Rare pion | 509 | 28 % |
| Tehual - Messager des dieux | Filitus | Rare pion | 640 | 29 % |
| Vasile Davorin | Renanda | Rare pion | 400 | 29 % |
| Muraille | Filitus | Rare pion | 571 | 29 % |
| Colette du bois | Filitus | Rare pion | 596 | 29 % |
| Flèche de la forêt   | Filitus | Commun pion | 663 | 30 % |
| Moisson | Khim Tay | Commun sort | 793 | 32 % |
| Surchauffe | Renanda | Rare sort | 868 | 32 % |
| Rotas Qhat | Renanda | Épique pion | 474 | 32 % |

Cartes des decks de départ jamais jouées par l'IA dans une partie décidée (6) : Pris dans la toile, Champ de mines, Abordage, Oubli, Vérité, Bombe.
