# Étape 7 : mise en relation des joueurs (plan proposé, pas encore construit)

Plan proposé à Julian le 13/12/2026, en attente de son accord et de ses réponses aux questions de la fin. Rien de ce qui suit n'est dans le jeu.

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
