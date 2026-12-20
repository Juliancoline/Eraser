# Simulations : decks de départ, premier et second joueur

Produit par `npm run tournoi -- --lire final-51.json,final-52.json,final-53.json --styles --sans-limite --avec data/decks-libres.json --rapport` : 4590 parties complètes jouées par l'IA de `src/simulation/partie.ts` entre les decks de départ (`data/decks-depart.json`) et ceux de `data/decks-libres.json` (La Légion dorée, La Nuée écarlate, L'Arsenal), avec les règles du jeu.

L'IA ne regarde qu'un coup en avant, ne bluffe pas et sous-joue les cartes dont l'intérêt est indirect : ces chiffres comparent les decks entre eux, ils ne remplacent pas des parties entre joueurs.

Style de l'IA selon l'archétype du deck : La Couronne d'épines agressive, La Toile de Khim Tay agressive, Les Pirates de la Baie équilibrée, Le Bosquet sacré contrôle, L'Essaim de la nuit agressive, La Crypte éternelle équilibrée, La Garde des Hommes équilibrée, La Batterie de la Baie contrôle, La Peste rouge agressive, L'Atelier Desäng équilibrée, L'Aube d'Eraserias contrôle, Le Pacte de chair équilibrée, La Brume des contrebandiers agressive, Les Yeux du Val'Helm équilibrée, La Légion dorée équilibrée, La Nuée écarlate agressive, L'Arsenal contrôle.

Parties jouées jusqu'au bout, sans limite de tours : un deck vide fait subir la fatigue. Seule exception, une partie bloquée est arrêtée et comptée nulle : les deux decks vides, aucun pion ni bâtiment éliminé et aucun Empereur blessé pendant 60 tours de joueur (par exemple un Empereur qui se soigne plus vite que la fatigue, sur un plateau où plus personne n'attaque).

## Decks

30 parties par affiche ; 18.6 tours par joueur en moyenne ; 0 % de parties bloquées.

Victoires du deck de la ligne contre celui de la colonne : pourcentage des parties, puis victoires et défaites (le reste : parties bloquées). « Aux points » compte les parties arrêtées où ce deck dominait nettement, avec les victoires.

| | La Couronne d'épines | La Toile de Khim Tay | Les Pirates de la Baie | Le Bosquet sacré | L'Essaim de la nuit | La Crypte éternelle | La Garde des Hommes | La Batterie de la Baie | La Peste rouge | L'Atelier Desäng | L'Aube d'Eraserias | Le Pacte de chair | La Brume des contrebandiers | Les Yeux du Val'Helm | La Légion dorée | La Nuée écarlate | L'Arsenal | Total | Aux points |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **La Couronne d'épines** | miroir : 30/30 conclues | 73 % (22-8) | 77 % (23-7) | 50 % (15-15) | 77 % (23-7) | 67 % (20-10) | 40 % (12-18) | 83 % (25-5) | 93 % (28-2) | 90 % (27-3) | 70 % (21-9) | 67 % (20-10) | 70 % (21-9) | 83 % (25-5) | 53 % (16-14) | 73 % (22-8) | 87 % (26-4) | **72 %** (346-134) | 72 % |
| **La Toile de Khim Tay** | 27 % (8-22) | miroir : 30/30 conclues | 23 % (7-23) | 50 % (15-15) | 23 % (7-23) | 50 % (15-15) | 43 % (13-17) | 37 % (11-19) | 57 % (17-13) | 47 % (14-16) | 60 % (18-12) | 60 % (18-12) | 33 % (10-20) | 53 % (16-14) | 20 % (6-24) | 20 % (6-24) | 27 % (8-22) | **39 %** (189-291) | 39 % |
| **Les Pirates de la Baie** | 23 % (7-23) | 77 % (23-7) | miroir : 30/30 conclues | 70 % (21-9) | 37 % (11-19) | 47 % (14-16) | 33 % (10-20) | 57 % (17-13) | 67 % (20-10) | 60 % (18-12) | 87 % (26-4) | 60 % (18-12) | 57 % (17-13) | 43 % (13-17) | 27 % (8-22) | 20 % (6-24) | 40 % (12-18) | **50 %** (241-239) | 50 % |
| **Le Bosquet sacré** | 50 % (15-15) | 50 % (15-15) | 30 % (9-21) | miroir : 30/30 conclues | 37 % (11-19) | 67 % (20-10) | 43 % (13-17) | 17 % (5-25) | 60 % (18-12) | 47 % (14-16) | 57 % (17-13) | 43 % (13-17) | 63 % (19-11) | 70 % (21-9) | 27 % (8-22) | 17 % (5-25) | 10 % (3-27) | **43 %** (206-274) | 43 % |
| **L'Essaim de la nuit** | 23 % (7-23) | 77 % (23-7) | 63 % (19-11) | 63 % (19-11) | miroir : 30/30 conclues | 33 % (10-20) | 67 % (20-10) | 70 % (21-9) | 93 % (28-2) | 57 % (17-13) | 60 % (18-12) | 70 % (21-9) | 60 % (18-12) | 43 % (13-17) | 40 % (12-18) | 33 % (10-20) | 40 % (12-18) | **56 %** (268-212) | 56 % |
| **La Crypte éternelle** | 33 % (10-20) | 50 % (15-15) | 53 % (16-14) | 33 % (10-20) | 67 % (20-10) | miroir : 30/30 conclues | 7 % (2-28) | 67 % (20-10) | 80 % (24-6) | 53 % (16-14) | 13 % (4-26) | 33 % (10-20) | 33 % (10-20) | 70 % (21-9) | 17 % (5-25) | 47 % (14-16) | 43 % (13-17) | **44 %** (210-270) | 44 % |
| **La Garde des Hommes** | 60 % (18-12) | 57 % (17-13) | 67 % (20-10) | 57 % (17-13) | 33 % (10-20) | 93 % (28-2) | miroir : 30/30 conclues | 53 % (16-14) | 83 % (25-5) | 57 % (17-13) | 27 % (8-22) | 60 % (18-12) | 87 % (26-4) | 63 % (19-11) | 20 % (6-24) | 20 % (6-24) | 50 % (15-15) | **55 %** (266-214) | 55 % |
| **La Batterie de la Baie** | 17 % (5-25) | 63 % (19-11) | 43 % (13-17) | 83 % (25-5) | 30 % (9-21) | 33 % (10-20) | 47 % (14-16) | miroir : 30/30 conclues | 57 % (17-13) | 43 % (13-17) | 57 % (17-13) | 43 % (13-17) | 57 % (17-13) | 37 % (11-19) | 23 % (7-23) | 20 % (6-24) | 40 % (12-18) | **43 %** (208-272) | 43 % |
| **La Peste rouge** | 7 % (2-28) | 43 % (13-17) | 33 % (10-20) | 40 % (12-18) | 7 % (2-28) | 20 % (6-24) | 17 % (5-25) | 43 % (13-17) | miroir : 30/30 conclues | 47 % (14-16) | 43 % (13-17) | 50 % (15-15) | 33 % (10-20) | 27 % (8-22) | 17 % (5-25) | 0 % (0-30) | 33 % (10-20) | **29 %** (138-342) | 29 % |
| **L'Atelier Desäng** | 10 % (3-27) | 53 % (16-14) | 40 % (12-18) | 53 % (16-14) | 43 % (13-17) | 47 % (14-16) | 43 % (13-17) | 57 % (17-13) | 53 % (16-14) | miroir : 30/30 conclues | 47 % (14-16) | 60 % (18-12) | 50 % (15-15) | 50 % (15-15) | 20 % (6-24) | 23 % (7-23) | 53 % (16-14) | **44 %** (211-269) | 44 % |
| **L'Aube d'Eraserias** | 30 % (9-21) | 40 % (12-18) | 13 % (4-26) | 43 % (13-17) | 40 % (12-18) | 87 % (26-4) | 73 % (22-8) | 43 % (13-17) | 57 % (17-13) | 53 % (16-14) | miroir : 30/30 conclues | 67 % (20-10) | 87 % (26-4) | 67 % (20-10) | 17 % (5-25) | 10 % (3-27) | 17 % (5-25) | **46 %** (223-257) | 46 % |
| **Le Pacte de chair** | 33 % (10-20) | 40 % (12-18) | 40 % (12-18) | 57 % (17-13) | 30 % (9-21) | 67 % (20-10) | 40 % (12-18) | 57 % (17-13) | 50 % (15-15) | 40 % (12-18) | 33 % (10-20) | miroir : 30/30 conclues | 77 % (23-7) | 47 % (14-16) | 17 % (5-25) | 10 % (3-27) | 30 % (9-21) | **42 %** (200-280) | 42 % |
| **La Brume des contrebandiers** | 30 % (9-21) | 67 % (20-10) | 43 % (13-17) | 37 % (11-19) | 40 % (12-18) | 67 % (20-10) | 13 % (4-26) | 43 % (13-17) | 67 % (20-10) | 50 % (15-15) | 13 % (4-26) | 23 % (7-23) | miroir : 30/30 conclues | 57 % (17-13) | 7 % (2-28) | 17 % (5-25) | 40 % (12-18) | **38 %** (184-296) | 38 % |
| **Les Yeux du Val'Helm** | 17 % (5-25) | 47 % (14-16) | 57 % (17-13) | 30 % (9-21) | 57 % (17-13) | 30 % (9-21) | 37 % (11-19) | 63 % (19-11) | 73 % (22-8) | 50 % (15-15) | 33 % (10-20) | 53 % (16-14) | 43 % (13-17) | miroir : 30/30 conclues | 37 % (11-19) | 47 % (14-16) | 67 % (20-10) | **46 %** (222-258) | 46 % |
| **La Légion dorée** | 47 % (14-16) | 80 % (24-6) | 73 % (22-8) | 73 % (22-8) | 60 % (18-12) | 83 % (25-5) | 80 % (24-6) | 77 % (23-7) | 83 % (25-5) | 80 % (24-6) | 83 % (25-5) | 83 % (25-5) | 93 % (28-2) | 63 % (19-11) | miroir : 30/30 conclues | 33 % (10-20) | 30 % (9-21) | **70 %** (337-143) | 70 % |
| **La Nuée écarlate** | 27 % (8-22) | 80 % (24-6) | 80 % (24-6) | 83 % (25-5) | 67 % (20-10) | 53 % (16-14) | 80 % (24-6) | 80 % (24-6) | 100 % (30-0) | 77 % (23-7) | 90 % (27-3) | 90 % (27-3) | 83 % (25-5) | 53 % (16-14) | 67 % (20-10) | miroir : 30/30 conclues | 37 % (11-19) | **72 %** (344-136) | 72 % |
| **L'Arsenal** | 13 % (4-26) | 73 % (22-8) | 60 % (18-12) | 90 % (27-3) | 60 % (18-12) | 57 % (17-13) | 50 % (15-15) | 60 % (18-12) | 67 % (20-10) | 47 % (14-16) | 83 % (25-5) | 70 % (21-9) | 60 % (18-12) | 33 % (10-20) | 70 % (21-9) | 63 % (19-11) | miroir : 30/30 conclues | **60 %** (287-193) | 60 % |

Classement (victoires) : La Couronne d'épines 72 %, La Nuée écarlate 72 %, La Légion dorée 70 %, L'Arsenal 60 %, L'Essaim de la nuit 56 %, La Garde des Hommes 55 %, Les Pirates de la Baie 50 %, L'Aube d'Eraserias 46 %, Les Yeux du Val'Helm 46 %, L'Atelier Desäng 44 %, La Crypte éternelle 44 %, La Batterie de la Baie 43 %, Le Bosquet sacré 43 %, Le Pacte de chair 42 %, La Toile de Khim Tay 39 %, La Brume des contrebandiers 38 %, La Peste rouge 29 %.

## Premier et second joueur

| Parties | Nombre | Le premier gagne | Le second gagne | Bloquées |
| --- | --- | --- | --- | --- |
| Toutes | 4590 | 51 % | 49 % | 0 % |
| Miroirs (même deck des deux côtés) | 510 | 48 % | 52 % | 0 % |

## Fins de partie

- Le vrai Empereur adverse est éliminé : 4590 (100 %).

Durée, en tours de joueur : 785 parties de 20 tours ou moins, 1879 de 21 à 40, 1633 de 41 à 60, 293 de 61 à 80, 0 de plus de 80 (la plus longue : 73 tours).

Parties bloquées (ou arrêtées au garde-fou de 1000 tours), par affiche : aucune.

Vrai Empereur du vainqueur : 8.5 PV restants en moyenne (de 3 à 10 au départ selon l'Empereur). Parties arrêtées : — PV en moyenne, 0 au plus haut.

Ressources non dépensées à la fin, par joueur : 18.4 PO et 54.1 faveurs en moyenne.

## Durée des parties

Parties décidées (4590) : 18,6 tours par joueur en moyenne, 18,5 en médiane (tour affiché à l'écran : un tour quand les deux joueurs ont joué).

Actions par tour de joueur, en moyenne : cartes jouées 1,1, déplacements 1,3, attaques 0,9, actifs 1,6, choix 1,3, améliorations 0,4, Voyance et défausses 0,1. L'IA joue tout ce qu'elle peut ; un joueur humain fait sans doute un peu moins d'actions par tour.

Temps estimé d'une partie (hypothèses de `DUREES` dans `outils/tournoi.ts`, en secondes : joueur rapide (habitué du jeu) 10 par tour, 8 par carte jouée, 3 par déplacement, 4 par attaque, 5 par actif, 3 par choix, 45 de mise en place ; joueur moyen 15 par tour, 12 par carte jouée, 4 par déplacement, 5 par attaque, 8 par actif, 5 par choix, 60 de mise en place ; joueur réfléchi (découvre ses cartes) 25 par tour, 20 par carte jouée, 6 par déplacement, 8 par attaque, 12 par actif, 8 par choix, 90 de mise en place). Le temps de l'adversaire compte : la partie dure la somme des tours des deux joueurs. Les animations du tour adverse ne sont pas comptées.

| Profil | Moyenne | Médiane | 1 partie sur 4 dure moins de | 1 partie sur 4 dure plus de |
| --- | --- | --- | --- | --- |
| joueur rapide (habitué du jeu) | 25 min | 25 min | 15 min | 35 min |
| joueur moyen | 38 min | 37 min | 22 min | 52 min |
| joueur réfléchi (découvre ses cartes) | 60 min | 59 min | 36 min | 83 min |

Par deck (ses parties décidées, miroirs compris) : tours de ce joueur, actions de ce deck par tour, secondes par tour d'un joueur moyen, temps de la partie entière pour chaque profil.

| Deck | Parties | Tours par joueur | En victoire | En défaite | Cartes par tour | Déplacements | Attaques | Actifs | Secondes par tour (moyen) | Partie : rapide | Moyen | Réfléchi |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| La Couronne d'épines | 510 | 12,3 | 10,5 | 16,3 | 1,7 | 1,8 | 0,9 | 1,3 | 65 | 18 min | 26 min | 42 min |
| L'Atelier Desäng | 510 | 15,8 | 13,7 | 17,4 | 1,2 | 0,8 | 0,7 | 0,7 | 45 | 19 min | 28 min | 45 min |
| La Peste rouge | 510 | 17,4 | 23,1 | 15,2 | 1,1 | 0,9 | 0,4 | 0,3 | 39 | 19 min | 29 min | 46 min |
| La Batterie de la Baie | 510 | 17,8 | 20,1 | 16,0 | 0,7 | 0,6 | 0,7 | 1,6 | 47 | 21 min | 31 min | 50 min |
| Les Pirates de la Baie | 510 | 18,1 | 18,3 | 18,7 | 1,2 | 0,5 | 0,4 | 0,6 | 44 | 21 min | 32 min | 51 min |
| La Crypte éternelle | 510 | 14,7 | 12,8 | 16,4 | 1,2 | 1,7 | 1,1 | 1,3 | 66 | 22 min | 32 min | 51 min |
| Les Yeux du Val'Helm | 510 | 16,0 | 15,3 | 16,3 | 1,2 | 1,4 | 1,8 | 1,1 | 59 | 22 min | 32 min | 52 min |
| La Toile de Khim Tay | 510 | 18,0 | 18,2 | 18,0 | 0,9 | 1,3 | 0,8 | 0,9 | 49 | 23 min | 34 min | 54 min |
| La Brume des contrebandiers | 510 | 17,0 | 14,3 | 18,8 | 1,5 | 1,4 | 0,9 | 1,0 | 60 | 23 min | 35 min | 55 min |
| L'Essaim de la nuit | 510 | 18,1 | 19,4 | 16,7 | 1,0 | 1,8 | 0,8 | 1,5 | 61 | 25 min | 38 min | 60 min |
| La Nuée écarlate | 510 | 20,1 | 21,4 | 18,1 | 0,7 | 2,0 | 1,0 | 1,3 | 55 | 27 min | 40 min | 64 min |
| L'Arsenal | 510 | 19,8 | 23,0 | 15,5 | 0,9 | 1,1 | 1,1 | 2,3 | 63 | 27 min | 41 min | 65 min |
| La Garde des Hommes | 510 | 20,6 | 19,9 | 22,0 | 1,2 | 1,6 | 1,1 | 2,5 | 68 | 31 min | 46 min | 72 min |
| L'Aube d'Eraserias | 510 | 22,4 | 21,6 | 23,3 | 1,3 | 1,2 | 1,0 | 2,8 | 66 | 32 min | 48 min | 77 min |
| La Légion dorée | 510 | 22,6 | 22,5 | 23,6 | 1,0 | 1,8 | 1,2 | 2,0 | 65 | 33 min | 49 min | 78 min |
| Le Bosquet sacré | 510 | 21,7 | 20,8 | 22,6 | 1,3 | 1,1 | 1,0 | 2,4 | 74 | 33 min | 50 min | 79 min |
| Le Pacte de chair | 510 | 21,7 | 21,1 | 22,2 | 1,6 | 1,2 | 0,6 | 2,5 | 76 | 33 min | 50 min | 79 min |

## Cartes

Taux de victoire du joueur qui a joué la carte au moins une fois dans la partie (parties bloquées exclues ; cartes jouées dans 115 parties ou plus : 179 sur 196 jouées). Une carte chère est jouée tard, donc plus souvent par le joueur qui a tenu : à lire avec prudence.

### Les 15 plus hautes

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Hodora | Renanda | Épique bâtiment | 120 | 87 % |
| Catapulte | Universelles | Rare pion | 232 | 83 % |
| Canon | Universelles | Commun pion | 342 | 79 % |
| L'Humanité | Filitus | Épique pion | 410 | 76 % |
| Âpreté | Khim Tay | Épique pion | 147 | 75 % |
| Autel du sacrifice | Héra | Commun bâtiment | 501 | 70 % |
| Tour à vapeur | Renanda | Commun pion | 511 | 69 % |
| Cité Rouge | Héra | Rare bâtiment | 507 | 69 % |
| Caserne | Universelles | Commun bâtiment | 1451 | 69 % |
| Moine | Universelles | Commun pion | 457 | 69 % |
| Sangsue Géante | Héra | Commun pion | 497 | 68 % |
| Clonage | Héra | Rare sort | 418 | 68 % |
| Charnier | Héra | Commun sort | 630 | 68 % |
| Pluie de Sang | Héra | Commun bâtiment | 460 | 68 % |
| Za'Lelelele | Héra | Épique pion | 313 | 68 % |

### Les 15 plus basses

| Carte | Divinité | Nature | Parties | Victoires |
| --- | --- | --- | --- | --- |
| Neona Raxh | Renanda | Épique pion | 250 | 28 % |
| Loup Le Baud | Khim Tay | Rare pion | 514 | 29 % |
| Moisson | Khim Tay | Commun sort | 630 | 33 % |
| Répandeur de peste | Héra | Commun pion | 468 | 34 % |
| Champ pestiféré | Héra | Commun bâtiment | 481 | 34 % |
| Zarenror'Rith | Khim Tay | Épique pion | 312 | 35 % |
| Prêtre Rouge | Héra | Commun pion | 439 | 35 % |
| Rotas Qhat | Renanda | Épique pion | 355 | 35 % |
| Maladie vivante | Héra | Commun pion | 455 | 35 % |
| Spectre du Väal | Khim Tay | Commun pion | 122 | 35 % |
| Crypte de la Cité Éternelle | Khim Tay | Épique bâtiment | 151 | 36 % |
| Meerymah - Tueuse de dieu | Renanda | Épique pion | 624 | 37 % |
| Meaver'Sal | Khim Tay | Épique pion | 292 | 37 % |
| Assassin rouge | Héra | Rare pion | 411 | 37 % |
| Soudoiement | Universelles | Commun sort | 473 | 37 % |

Cartes des decks de départ jamais jouées par l'IA dans une partie décidée (5) : Pris dans la toile, Champ de mines, Abordage, Oubli, Vérité.
