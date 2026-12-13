# Étape 7 : mise en relation des joueurs

Plan proposé à Julian le 13/12/2026, puis construit le même jour d'après ses réponses (ci-dessous). Le plan d'origine suit, pour mémoire : ce que les réponses ont changé est dit dans « Ce qui a été construit ».

## Réponses de Julian (13/12/2026)

1. « Fais que la file amicale pour l'instant ; tu peux faire le bouton "classé" mais grisé pour dire prochainement. »
2. « Pars sur 90 secondes, on adaptera après les tests. »
3. « On verra plus tard la ranked » : pas de classement ni de cote pour l'instant.
4. « Il faut afficher pour tous les decks son pseudo, sa cote, son dos de carte ; on verra sur le plateau son Empereur mais on ne sait pas quelle couleur il joue. Si on clique sur son pseudo, on peut voir le nombre de parties et des informations génériques de son profil. En partie, il y a le chat aussi. »

## Ce qui a été construit

- Menu principal, en tête : « Trouver un adversaire ». L'écran propose le choix du deck (« Mes decks » jouables, puis les decks de départ complets), le type de partie (« Partie amicale », choisie ; « Partie classée » grisée, marquée « Prochainement ») et « Chercher un adversaire ».
- Recherche : un sablier qui tourne, le temps écoulé, « Annuler la recherche ». Quitter l'écran fait sortir de la file ; une page fermée en sort seule au bout de 15 secondes.
- « Adversaire trouvé » : les deux joueurs côte à côte, chacun avec le dos neutre « Game card » (on ne voit pas la divinité de l'adversaire), son pseudo (un clic ouvre son profil) et « Non classé » à la place de la cote. Un compte à rebours de 5 secondes, puis le plateau, sans passer par le salon.
- La file ne met jamais un compte face à lui-même et évite de remettre face à face deux joueurs qui viennent de s'affronter, si un autre joueur attend.
- Divinité cachée : jusqu'à la fin de la partie, l'adversaire ne voit ni la divinité du deck, ni son nom, ni le dos de la main d'origine des cartes (dos neutre) ; l'Empereur, lui, est sur le plateau. C'est vrai de toutes les parties en ligne, trouvées ou créées par un code. Le dos est révélé à l'écran de fin.
- Chrono imposé dans les parties trouvées : 90 secondes par tour, 60 pour placer ses Empereurs, 45 pour le mulligan, 30 pour un choix demandé pendant le tour de l'adversaire (le chrono du tour s'arrête pendant ce temps). À zéro, le serveur joue à la place du joueur : Empereurs placés au hasard, main gardée, choix facultatif refusé (sinon la première option), première carte d'une Voyance, défausse des dernières cartes de la main, pioche du tour, fin du tour. Trois tours de suite finis par le chrono : le joueur perd par abandon. Un tour fini par le joueur remet le compte à zéro. Après un redémarrage du serveur, le chrono repart à plein.
- « Abandonner » dans le menu ☰ de la partie, en deux clics (« Confirmer l'abandon ? »). L'écran de fin dit « Victoire par abandon : X a abandonné. » ou « … a laissé le chrono finir 3 tours de suite ».
- Discussion : un onglet « Discussion » à côté de « Dernières actions », dans la colonne de gauche, avec un compteur des messages non lus ; 200 caractères par message, 10 messages par minute, les 100 derniers gardés avec la partie ; « Masquer les messages de l'adversaire ». Les spectateurs lisent sans écrire.
- Profil : un clic sur un pseudo (adversaire trouvé, portrait en partie, salon, « Vos parties en cours ») ouvre une fiche : pseudo, inscrit depuis, parties jouées, victoires, défaites, nulles, parties trouvées par la file, dernière partie, « Non classé ». Jamais l'adresse e-mail. Les résultats sont comptés depuis le 13/12/2026 (table `resultats`, migration 6), hors bac à sable et hors parties contre soi-même.
- Pas de bac à sable ni d'annulation dans une partie trouvée, et pas de salon : le deck et les réglages ne se changent pas. La revanche reste possible et garde le chrono imposé.
- Réglages dans l'atelier seulement : `data/en-ligne.json`, onglet « Paquets », section « Parties en ligne » ; Claude les reporte avec `appliquer.ts --en-ligne`.
- Reste pour plus tard : les parties classées (cote, classement), et ce que liste la section 8.

## Ce qui existe déjà

- Une partie en ligne se crée par « Créer une partie » : le créateur envoie le code ou le lien, l'autre le rejoint, chacun choisit son deck dans le salon.
- Le chrono par tour est affiché, mais il ne termine pas le tour.
- Les écus se gagnent à la fin d'une partie en ligne entre deux comptes (règles dans `data/paquets.json`).

Il manque un moyen de jouer sans connaître son adversaire.

## Ce que l'étape 7 ajouterait

### 1. « Trouver un adversaire » (menu principal)

1. Le joueur choisit son deck. Seuls les decks jouables sont proposés : ceux de « Mes decks » et les decks de départ complets.
2. Il choisit le type de partie : « Amicale » (sans classement) ou « Classée ».
3. Il clique « Chercher un adversaire ». Un écran d'attente s'affiche avec :
   - le temps écoulé ;
   - le bouton « Annuler la recherche ».
4. Quand un adversaire est trouvé :
   - le bandeau « Adversaire trouvé : Pseudo » s'affiche, avec la divinité de son deck (à confirmer, question 4) ;
   - 5 secondes plus tard, les deux joueurs arrivent au placement des Empereurs, sans passer par le salon ;
   - le premier joueur est tiré au hasard.
5. Si le joueur ferme la page ou quitte l'écran, il sort de la file au bout de 15 secondes.

### 2. File d'attente sur le serveur

- Il y a une file par type de partie, gardée en mémoire. Chaque entrée contient :
  - le compte ;
  - son deck, vérifié comme aujourd'hui (cartes possédées, 60 cartes, Empereur) ;
  - sa cote ;
  - l'heure à laquelle il est entré dans la file.
- Toutes les 2 secondes, le serveur forme des paires :
  - **partie amicale** : les deux joueurs qui attendent depuis le plus longtemps ;
  - **partie classée** : les cotes les plus proches. L'écart accepté part de ±100 et s'élargit de 50 toutes les 10 secondes, pour que personne n'attende indéfiniment.
- Règles de la file :
  - jamais un compte contre lui-même ;
  - une seule recherche à la fois par compte ;
  - pas deux fois de suite le même adversaire, s'il y a d'autres joueurs dans la file.
- Si le serveur redémarre (nouveau déploiement), la file est perdue. Le navigateur relance alors la recherche tout seul.
- Le cœur du tirage des paires serait une fonction pure, testée avec une horloge simulée : `src/serveur/file-attente.ts`.

### 3. Chrono obligatoire pour ces parties

Aujourd'hui, un adversaire inconnu qui s'absente bloquerait la partie. D'où la proposition :

- Le chrono est imposé dans les parties trouvées par la file, avec une durée proposée de 90 secondes par tour (question 2). Les parties par code gardent leur chrono indicatif.
- À l'expiration :
  - le serveur termine le tour à la place du joueur ;
  - une défausse en attente prend les dernières cartes de la main ;
  - un choix en attente prend la première option.
- Ces fins de tour forcées sont des actions ordinaires du moteur, enregistrées dans le journal : le moteur ne lit toujours pas l'heure, c'est le serveur qui décide.
- Le placement des Empereurs et le mulligan ont aussi un délai. Passé ce délai, les Empereurs sont placés d'office et le joueur garde sa main.
- Après 3 tours terminés par le chrono, de suite, le joueur perd par abandon.

### 4. Abandon

- Une nouvelle entrée « Abandonner » dans le menu de la partie (☰), avec confirmation en deux clics. Elle vaut pour toutes les parties en ligne.
- Dans le moteur, c'est une nouvelle action `abandonner` :
  - l'adversaire gagne ;
  - la partie est rejouable comme les autres ;
  - l'écran de fin dit « Victoire par abandon ».
- Une partie abandonnée rapporte des écus comme une autre, avec le même minimum de tours.

### 5. Classement (parties classées seulement)

- **La cote** : une cote Elo. Elle part de 1000 ; le gagnant prend des points au perdant, plus quand il bat un joueur mieux classé. Une partie nulle rapproche les deux cotes.
- **L'écran « Classement »** (menu principal) :
  - les 50 premiers, avec pseudo, cote, nombre de parties et de victoires ;
  - en dessous, la ligne du joueur.
- **L'écran de fin** d'une partie classée affiche le changement de cote, par exemple « Cote : 1016 (+16) ».
- **Base de données** (migration 6, appliquée toute seule par Railway au démarrage) :
  - colonnes `cote`, `parties_classees` et `victoires_classees` dans `comptes` ;
  - nouvelle table `parties_classees` : code, deux comptes, deux decks, résultat, cotes avant et après, date.
- Un joueur supprimé disparaît du classement.

### 6. Réglages : dans l'atelier seulement

Tu l'as demandé : aucun réglage dans le jeu.

- Les chiffres iraient dans un fichier `data/en-ligne.json` :
  - cote de départ ;
  - force du changement de cote ;
  - écart de départ et son élargissement ;
  - durée du chrono ;
  - délais du placement et du mulligan ;
  - nombre de tours manqués avant l'abandon.
- Tu les régleras dans l'atelier, dans une nouvelle section « Parties en ligne » de l'onglet « Paquets », puis Claude les reporte (`appliquer.ts --en-ligne`), comme pour les paquets.
- Si tu le veux, un bonus d'écus pour les parties classées irait dans les gains de `data/paquets.json`.

### 7. Ce qui reste inchangé

- « Créer une partie » et « Rejoindre une partie », par code ou par lien : pour jouer entre amis, avec bac à sable et annulation possibles.
- Spectateurs, revanche, « Vos parties en cours ».
- Dans les parties trouvées par la file :
  - pas de bac à sable, pas d'annulation ;
  - la revanche reste possible si les deux joueurs l'acceptent ; en partie classée, elle compte aussi pour le classement.

### 8. Laissé pour plus tard (hors étape 7)

- Liste d'amis et défis directs (le code de partie en tient lieu).
- Saisons de classement et récompenses de fin de saison.
- Messagerie entre joueurs.
- Signalement des joueurs.

## Ordre de construction

1. Moteur : action `abandonner`, victoire par abandon, tests.
2. Serveur : chrono obligatoire (fin de tour forcée, délais du placement et du mulligan, abandon après 3 tours manqués), tests avec horloge simulée.
3. Serveur : file d'attente, routes :
   - `POST /api/file/entrer {deck, type}` ;
   - `POST /api/file/quitter` ;
   - `GET /api/file` (état de la recherche, interrogé toutes les 2 secondes) ;
   - tests à deux comptes.
4. Interface : « Trouver un adversaire », écran d'attente, « Adversaire trouvé », « Abandonner ».
5. Classement : migration 6, calcul de la cote, écran « Classement », ligne de l'écran de fin.
6. Atelier : section « Parties en ligne », `data/en-ligne.json`, `appliquer.ts --en-ligne`.
7. Tests complets, essai avec deux navigateurs, documentation (CLAUDE.md, feuille de route), publication de l'atelier.

## Questions pour Julian

1. Deux files (« Amicale » et « Classée »), ou une seule, classée ?
2. Le chrono imposé dans ces parties : 90 secondes par tour te convient-il ? Fin du tour automatique à l'expiration, et défaite après 3 tours manqués de suite ?
3. Classement : une cote chiffrée seule (1000, 1016…), ou aussi des paliers nommés (par exemple Écuyer, Chevalier, Seigneur, Roi) ?
4. Avant la partie, l'adversaire trouvé est-il montré (pseudo, cote, divinité de son deck), ou seulement son pseudo ?
