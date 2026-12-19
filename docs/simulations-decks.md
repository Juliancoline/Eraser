# Simulations : decks de départ, premier et second joueur

Produit par `npm run tournoi -- --lire … --styles --sans-limite --avec data/decks-libres.json --rapport` : 4590 parties complètes jouées par l'IA de `src/simulation/partie.ts` entre les decks de départ (`data/decks-depart.json`) et ceux de `data/decks-libres.json` (La Légion dorée, La Nuée écarlate, L'Arsenal), avec les règles du jeu.

L'IA ne regarde qu'un coup en avant, ne bluffe pas et sous-joue les cartes dont l'intérêt est indirect : ces chiffres comparent les decks entre eux, ils ne remplacent pas des parties entre joueurs.

Style de l'IA selon l'archétype du deck : La Couronne d'épines agressive, La Toile de Khim Tay agressive, Les Pirates de la Baie équilibrée, Le Bosquet sacré contrôle, L'Essaim de la nuit agressive, La Crypte éternelle équilibrée, La Garde des Hommes équilibrée, La Batterie de la Baie contrôle, La Peste rouge agressive, L'Atelier Desäng équilibrée, L'Aube d'Eraserias contrôle, Le Pacte de chair équilibrée, La Brume des contrebandiers agressive, Les Yeux du Val'Helm équilibrée, La Légion dorée équilibrée, La Nuée écarlate agressive, L'Arsenal contrôle.

Parties jouées jusqu'au bout, sans limite de tours : un deck vide fait subir la fatigue. Seule exception, une partie bloquée est arrêtée et comptée nulle : les deux decks vides, aucun pion ni bâtiment éliminé et aucun Empereur blessé pendant 60 tours de joueur (par exemple un Empereur qui se soigne plus vite que la fatigue, sur un plateau où plus personne n'attaque).

## Decks

30 parties par affiche ; 18.8 tours par joueur en moyenne ; 0 % de parties bloquées.

Victoires du deck de la ligne contre celui de la colonne : pourcentage des parties, puis victoires et défaites (le reste : parties bloquées). « Aux points » compte les parties arrêtées où ce deck dominait nettement, avec les victoires.

| | La Couronne d'épines | La Toile de Khim Tay | Les Pirates de la Baie | Le Bosquet sacré | L'Essaim de la nuit | La Crypte éternelle | La Garde des Hommes | La Batterie de la Baie | La Peste rouge | L'Atelier Desäng | L'Aube d'Eraserias | Le Pacte de chair | La Brume des contrebandiers | Les Yeux du Val'Helm | La Légion dorée | La Nuée écarlate | L'Arsenal | Total | Aux points |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **La Couronne d'épines** | miroir : 30/30 conclues | 77 % (23-7) | 67 % (20-10) | 23 % (7-23) | 63 % (19-11) | 67 % (20-10) | 30 % (9-21) | 53 % (16-14) | 93 % (28-2) | 73 % (22-8) | 27 % (8-22) | 33 % (10-20) | 67 % (20-10) | 73 % (22-8) | 13 % (4-26) | 23 % (7-23) | 63 % (19-11) | **53 %** (254-226) | 53 % |
| **La Toile de Khim Tay** | 23 % (7-23) | miroir : 30/30 conclues | 20 % (6-24) | 53 % (16-14) | 43 % (13-17) | 47 % (14-16) | 43 % (13-17) | 43 % (13-17) | 80 % (24-6) | 43 % (13-17) | 63 % (19-11) | 53 % (16-14) | 40 % (12-18) | 67 % (20-10) | 30 % (9-21) | 30 % (9-21) | 13 % (4-26) | **43 %** (208-272) | 43 % |
| **Les Pirates de la Baie** | 33 % (10-20) | 80 % (24-6) | miroir : 30/30 conclues | 77 % (23-7) | 47 % (14-16) | 63 % (19-11) | 43 % (13-17) | 50 % (15-15) | 67 % (20-10) | 57 % (17-13) | 80 % (24-6) | 73 % (22-8) | 50 % (15-15) | 57 % (17-13) | 13 % (4-26) | 47 % (14-16) | 53 % (16-14) | **56 %** (267-213) | 56 % |
| **Le Bosquet sacré** | 77 % (23-7) | 47 % (14-16) | 23 % (7-23) | miroir : 30/30 conclues | 47 % (14-16) | 77 % (23-7) | 67 % (20-10) | 13 % (4-26) | 77 % (23-7) | 53 % (16-14) | 40 % (12-18) | 27 % (8-22) | 80 % (24-6) | 60 % (18-12) | 23 % (7-23) | 13 % (4-26) | 10 % (3-27) | **46 %** (220-260) | 46 % |
| **L'Essaim de la nuit** | 37 % (11-19) | 57 % (17-13) | 53 % (16-14) | 53 % (16-14) | miroir : 30/30 conclues | 47 % (14-16) | 37 % (11-19) | 20 % (6-24) | 93 % (28-2) | 73 % (22-8) | 67 % (20-10) | 77 % (23-7) | 60 % (18-12) | 43 % (13-17) | 30 % (9-21) | 23 % (7-23) | 37 % (11-19) | **50 %** (242-238) | 50 % |
| **La Crypte éternelle** | 33 % (10-20) | 53 % (16-14) | 37 % (11-19) | 23 % (7-23) | 53 % (16-14) | miroir : 30/30 conclues | 3 % (1-29) | 27 % (8-22) | 70 % (21-9) | 23 % (7-23) | 7 % (2-28) | 10 % (3-27) | 17 % (5-25) | 50 % (15-15) | 0 % (0-30) | 20 % (6-24) | 17 % (5-25) | **28 %** (133-347) | 28 % |
| **La Garde des Hommes** | 70 % (21-9) | 57 % (17-13) | 57 % (17-13) | 33 % (10-20) | 63 % (19-11) | 97 % (29-1) | miroir : 30/30 conclues | 30 % (9-21) | 87 % (26-4) | 73 % (22-8) | 57 % (17-13) | 43 % (13-17) | 87 % (26-4) | 57 % (17-13) | 17 % (5-25) | 17 % (5-25) | 27 % (8-22) | **54 %** (261-219) | 54 % |
| **La Batterie de la Baie** | 47 % (14-16) | 57 % (17-13) | 50 % (15-15) | 87 % (26-4) | 80 % (24-6) | 73 % (22-8) | 70 % (21-9) | miroir : 30/30 conclues | 93 % (28-2) | 50 % (15-15) | 97 % (29-1) | 83 % (25-5) | 50 % (15-15) | 57 % (17-13) | 43 % (13-17) | 60 % (18-12) | 60 % (18-12) | **66 %** (317-163) | 66 % |
| **La Peste rouge** | 7 % (2-28) | 20 % (6-24) | 33 % (10-20) | 23 % (7-23) | 7 % (2-28) | 30 % (9-21) | 13 % (4-26) | 7 % (2-28) | miroir : 30/30 conclues | 43 % (13-17) | 20 % (6-24) | 53 % (16-14) | 20 % (6-24) | 13 % (4-26) | 10 % (3-27) | 3 % (1-29) | 10 % (3-27) | **20 %** (94-386) | 20 % |
| **L'Atelier Desäng** | 27 % (8-22) | 57 % (17-13) | 43 % (13-17) | 47 % (14-16) | 27 % (8-22) | 77 % (23-7) | 27 % (8-22) | 50 % (15-15) | 57 % (17-13) | miroir : 30/30 conclues | 53 % (16-14) | 60 % (18-12) | 30 % (9-21) | 50 % (15-15) | 17 % (5-25) | 17 % (5-25) | 60 % (18-12) | **44 %** (209-271) | 44 % |
| **L'Aube d'Eraserias** | 73 % (22-8) | 37 % (11-19) | 20 % (6-24) | 60 % (18-12) | 33 % (10-20) | 93 % (28-2) | 43 % (13-17) | 3 % (1-29) | 80 % (24-6) | 47 % (14-16) | miroir : 30/30 conclues | 60 % (18-12) | 77 % (23-7) | 53 % (16-14) | 23 % (7-23) | 13 % (4-26) | 20 % (6-24) | **46 %** (221-259) | 46 % |
| **Le Pacte de chair** | 67 % (20-10) | 47 % (14-16) | 27 % (8-22) | 73 % (22-8) | 23 % (7-23) | 90 % (27-3) | 57 % (17-13) | 17 % (5-25) | 47 % (14-16) | 40 % (12-18) | 40 % (12-18) | miroir : 30/30 conclues | 73 % (22-8) | 70 % (21-9) | 13 % (4-26) | 3 % (1-29) | 7 % (2-28) | **43 %** (208-272) | 43 % |
| **La Brume des contrebandiers** | 33 % (10-20) | 60 % (18-12) | 50 % (15-15) | 20 % (6-24) | 40 % (12-18) | 83 % (25-5) | 13 % (4-26) | 50 % (15-15) | 80 % (24-6) | 70 % (21-9) | 23 % (7-23) | 27 % (8-22) | miroir : 30/30 conclues | 70 % (21-9) | 7 % (2-28) | 20 % (6-24) | 23 % (7-23) | **42 %** (201-279) | 42 % |
| **Les Yeux du Val'Helm** | 27 % (8-22) | 33 % (10-20) | 43 % (13-17) | 40 % (12-18) | 57 % (17-13) | 50 % (15-15) | 43 % (13-17) | 43 % (13-17) | 87 % (26-4) | 50 % (15-15) | 47 % (14-16) | 30 % (9-21) | 30 % (9-21) | miroir : 30/30 conclues | 7 % (2-28) | 30 % (9-21) | 37 % (11-19) | **41 %** (196-284) | 41 % |
| **La Légion dorée** | 87 % (26-4) | 70 % (21-9) | 87 % (26-4) | 77 % (23-7) | 70 % (21-9) | 100 % (30-0) | 83 % (25-5) | 57 % (17-13) | 90 % (27-3) | 83 % (25-5) | 77 % (23-7) | 87 % (26-4) | 93 % (28-2) | 93 % (28-2) | miroir : 30/30 conclues | 30 % (9-21) | 23 % (7-23) | **75 %** (362-118) | 75 % |
| **La Nuée écarlate** | 77 % (23-7) | 70 % (21-9) | 53 % (16-14) | 87 % (26-4) | 77 % (23-7) | 80 % (24-6) | 83 % (25-5) | 40 % (12-18) | 97 % (29-1) | 83 % (25-5) | 87 % (26-4) | 97 % (29-1) | 80 % (24-6) | 70 % (21-9) | 70 % (21-9) | miroir : 30/30 conclues | 40 % (12-18) | **74 %** (357-123) | 74 % |
| **L'Arsenal** | 37 % (11-19) | 87 % (26-4) | 47 % (14-16) | 90 % (27-3) | 63 % (19-11) | 83 % (25-5) | 73 % (22-8) | 40 % (12-18) | 90 % (27-3) | 40 % (12-18) | 80 % (24-6) | 93 % (28-2) | 77 % (23-7) | 63 % (19-11) | 77 % (23-7) | 60 % (18-12) | miroir : 30/30 conclues | **69 %** (330-150) | 69 % |

Classement (victoires) : La Légion dorée 75 %, La Nuée écarlate 74 %, L'Arsenal 69 %, La Batterie de la Baie 66 %, Les Pirates de la Baie 56 %, La Garde des Hommes 54 %, La Couronne d'épines 53 %, L'Essaim de la nuit 50 %, L'Aube d'Eraserias 46 %, Le Bosquet sacré 46 %, L'Atelier Desäng 44 %, La Toile de Khim Tay 43 %, Le Pacte de chair 43 %, La Brume des contrebandiers 42 %, Les Yeux du Val'Helm 41 %, La Crypte éternelle 28 %, La Peste rouge 20 %.

## Premier et second joueur

| Parties | Nombre | Le premier gagne | Le second gagne | Bloquées |
| --- | --- | --- | --- | --- |
| Toutes | 4590 | 51 % | 49 % | 0 % |
| Miroirs (même deck des deux côtés) | 510 | 50 % | 50 % | 0 % |

## Fins de partie

- Le vrai Empereur adverse est éliminé : 4590 (100 %).

Durée, en tours de joueur : 739 parties de 20 tours ou moins, 1866 de 21 à 40, 1727 de 41 à 60, 258 de 61 à 80, 0 de plus de 80 (la plus longue : 73 tours).

Parties bloquées (ou arrêtées au garde-fou de 1000 tours), par affiche : aucune.

Vrai Empereur du vainqueur : 9.2 PV restants en moyenne (de 3 à 10 au départ selon l'Empereur). Parties arrêtées : — PV en moyenne, 0 au plus haut.

Ressources non dépensées à la fin, par joueur : 24.9 PO et 58.1 faveurs en moyenne.

## Durée des parties

Parties décidées (4590) : 18,8 tours par joueur en moyenne, 19,0 en médiane (tour affiché à l'écran : un tour quand les deux joueurs ont joué).

Actions par tour de joueur, en moyenne : cartes jouées 1,2, déplacements 1,4, attaques 1,0, actifs 1,7, choix 1,3, améliorations 0,4, Voyance et défausses 0,1. L'IA joue tout ce qu'elle peut ; un joueur humain fait sans doute un peu moins d'actions par tour.

Temps estimé d'une partie (hypothèses de `DUREES` dans `outils/tournoi.ts`, en secondes : joueur rapide (habitué du jeu) 10 par tour, 8 par carte jouée, 3 par déplacement, 4 par attaque, 5 par actif, 3 par choix, 45 de mise en place ; joueur moyen 15 par tour, 12 par carte jouée, 4 par déplacement, 5 par attaque, 8 par actif, 5 par choix, 60 de mise en place ; joueur réfléchi (découvre ses cartes) 25 par tour, 20 par carte jouée, 6 par déplacement, 8 par attaque, 12 par actif, 8 par choix, 90 de mise en place). Le temps de l'adversaire compte : la partie dure la somme des tours des deux joueurs. Les animations du tour adverse ne sont pas comptées.

| Profil | Moyenne | Médiane | 1 partie sur 4 dure moins de | 1 partie sur 4 dure plus de |
| --- | --- | --- | --- | --- |
| joueur rapide (habitué du jeu) | 26 min | 26 min | 16 min | 36 min |
| joueur moyen | 39 min | 39 min | 23 min | 54 min |
| joueur réfléchi (découvre ses cartes) | 63 min | 62 min | 38 min | 86 min |

Par deck (ses parties décidées, miroirs compris) : tours de ce joueur, actions de ce deck par tour, secondes par tour d'un joueur moyen, temps de la partie entière pour chaque profil.

| Deck | Parties | Tours par joueur | En victoire | En défaite | Cartes par tour | Déplacements | Attaques | Actifs | Secondes par tour (moyen) | Partie : rapide | Moyen | Réfléchi |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| La Peste rouge | 510 | 16,3 | 22,3 | 14,7 | 1,1 | 0,7 | 0,4 | 0,3 | 37 | 18 min | 26 min | 42 min |
| L'Atelier Desäng | 510 | 15,6 | 13,5 | 17,2 | 1,2 | 0,8 | 0,6 | 0,8 | 47 | 19 min | 28 min | 45 min |
| Les Pirates de la Baie | 510 | 17,9 | 18,2 | 18,7 | 1,2 | 0,5 | 0,4 | 0,6 | 44 | 21 min | 32 min | 51 min |
| La Toile de Khim Tay | 510 | 17,5 | 17,0 | 17,9 | 0,9 | 1,3 | 0,8 | 0,9 | 50 | 22 min | 33 min | 53 min |
| La Couronne d'épines | 510 | 15,3 | 12,3 | 18,4 | 1,6 | 1,9 | 0,9 | 1,4 | 64 | 22 min | 33 min | 53 min |
| La Crypte éternelle | 510 | 15,4 | 13,1 | 16,4 | 1,2 | 1,7 | 1,1 | 1,3 | 67 | 23 min | 34 min | 54 min |
| Les Yeux du Val'Helm | 510 | 16,7 | 16,6 | 16,8 | 1,2 | 1,4 | 1,7 | 1,1 | 58 | 23 min | 34 min | 54 min |
| La Brume des contrebandiers | 510 | 16,7 | 14,1 | 18,5 | 1,6 | 1,4 | 0,9 | 1,2 | 64 | 24 min | 35 min | 57 min |
| La Batterie de la Baie | 510 | 17,9 | 19,2 | 15,2 | 1,1 | 1,0 | 1,2 | 2,0 | 62 | 25 min | 38 min | 60 min |
| L'Essaim de la nuit | 510 | 18,4 | 19,7 | 17,0 | 0,9 | 1,8 | 0,9 | 1,5 | 60 | 26 min | 39 min | 62 min |
| L'Arsenal | 510 | 19,3 | 21,9 | 13,8 | 1,0 | 1,2 | 1,2 | 1,7 | 57 | 26 min | 39 min | 62 min |
| La Nuée écarlate | 510 | 20,7 | 21,3 | 20,5 | 0,8 | 2,1 | 1,1 | 1,6 | 59 | 29 min | 43 min | 69 min |
| La Garde des Hommes | 510 | 21,1 | 19,6 | 23,1 | 1,2 | 1,6 | 1,2 | 2,5 | 69 | 32 min | 48 min | 75 min |
| Le Bosquet sacré | 510 | 21,4 | 20,4 | 22,7 | 1,3 | 1,2 | 1,1 | 2,4 | 73 | 33 min | 50 min | 79 min |
| L'Aube d'Eraserias | 510 | 22,6 | 21,4 | 23,8 | 1,4 | 1,3 | 1,0 | 2,9 | 68 | 33 min | 50 min | 79 min |
| La Légion dorée | 510 | 21,8 | 21,0 | 24,9 | 1,1 | 1,9 | 1,3 | 2,4 | 72 | 34 min | 50 min | 80 min |
| Le Pacte de chair | 510 | 22,8 | 22,9 | 23,0 | 1,6 | 1,2 | 0,6 | 2,6 | 77 | 35 min | 54 min | 85 min |

## Cartes

Taux de victoire du joueur qui a joué la carte au moins une fois dans la partie (parties bloquées exclues ; cartes jouées dans 115 parties ou plus : 184 sur 193 jouées). Une carte chère est jouée tard, donc plus souvent par le joueur qui a tenu : à lire avec prudence.

### Les 15 plus hautes

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Hodora | Renanda | Épique bâtiment | 256 | 84 % |
| Longue vue | Renanda | Épique sort | 389 | 83 % |
| Catapulte | Universelles | Rare pion | 531 | 82 % |
| Canon | Universelles | Commun pion | 618 | 79 % |
| Trébuchet | Universelles | Commun pion | 152 | 78 % |
| L'Humanité | Filitus | Épique pion | 592 | 78 % |
| Tour à vapeur | Renanda | Commun pion | 579 | 78 % |
| Dynamite | Renanda | Commun sort | 620 | 76 % |
| Caserne | Universelles | Commun bâtiment | 1613 | 76 % |
| Canon supérieur | Universelles | Rare pion | 717 | 74 % |
| Bélier | Universelles | Rare pion | 753 | 73 % |
| Agiastiada | Filitus | Épique bâtiment | 259 | 73 % |
| Capitaine Kraes Miakrevi | Filitus | Rare pion | 326 | 72 % |
| Port des aventuriers | Renanda | Rare bâtiment | 520 | 72 % |
| Moine | Universelles | Commun pion | 496 | 71 % |

### Les 15 plus basses

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Crypte de la Cité Éternelle | Khim Tay | Épique bâtiment | 161 | 20 % |
| Spectre du Väal | Khim Tay | Commun pion | 141 | 22 % |
| Meaver'Sal | Khim Tay | Épique pion | 330 | 23 % |
| Répandeur de peste | Héra | Commun pion | 456 | 23 % |
| Huacoàlt | Khim Tay | Épique pion | 240 | 24 % |
| Champ pestiféré | Héra | Commun bâtiment | 477 | 25 % |
| Maladie vivante | Héra | Commun pion | 453 | 26 % |
| Prêtre Rouge | Héra | Commun pion | 440 | 26 % |
| Assassin rouge | Héra | Rare pion | 390 | 27 % |
| Funérailles | Khim Tay | Rare sort | 402 | 29 % |
| Fossoyeur du Val'Naär | Khim Tay | Rare pion | 503 | 29 % |
| Neona Raxh | Renanda | Épique pion | 229 | 30 % |
| Loup Le Baud | Khim Tay | Rare pion | 510 | 30 % |
| Bourreau | Khim Tay | Commun pion | 497 | 30 % |
| Pâturage éternel | Khim Tay | Commun bâtiment | 500 | 31 % |

Cartes des decks de départ jamais jouées par l'IA dans une partie décidée (10) : Scarification, Pris dans la toile, Champ de mines, Abordage, Oubli, Terres des nuits Eternelles. , Pandémie, Rouage sacré, Trêve, Vérité.
