# Mettre ERASER en ligne : Railway, nom de domaine et Resend

Décision de Julian du 13/12/2026 : le jeu est hébergé sur Railway, à une adresse à lui, et les e-mails des comptes (confirmation de l'adresse, mot de passe oublié) partent par Resend. Ce guide se suit une seule fois, dans l'ordre, une partie après l'autre. Chaque partie se termine par une vérification : inutile de passer à la suivante tant qu'elle ne marche pas. Ensuite, chaque mise à jour du jeu est mise en ligne toute seule.

Les noms des boutons peuvent changer un peu d'un mois à l'autre sur ces sites. Si un bouton ne correspond pas, une capture d'écran envoyée à Claude suffit pour retrouver le bon.

## Les mots à connaître

- **Railway** : une entreprise qui loue des ordinateurs allumés en permanence. Le serveur du jeu (le programme qui arbitre les parties et garde les comptes) y tourne.
- **Service** : dans Railway, un programme qui tourne. Le projet ERASER en aura deux : le jeu et la base de données.
- **Base de données (PostgreSQL)** : le classeur où le serveur range les comptes et les parties. Elle est gardée même quand le serveur redémarre.
- **Variable** : un réglage du serveur, tapé dans Railway, fait d'un nom (par exemple `RESEND_API_KEY`) et d'une valeur. C'est là, et seulement là, que vont les clés secrètes.
- **Nom de domaine** : l'adresse du site, par exemple `mon-domaine.fr`. On la loue à l'année chez un vendeur de domaines (le « registraire » : OVH, Gandi…).
- **Sous-domaine** : une adresse construite sur le domaine, par exemple `jouer.mon-domaine.fr`. Elle est gratuite une fois le domaine acheté.
- **DNS** : l'annuaire d'Internet. Il dit à quel ordinateur correspond une adresse. On le règle chez le vendeur du domaine, dans la « zone DNS », avec des lignes appelées « enregistrements » (de types `CNAME`, `TXT`, `MX`). On ne les invente jamais : Railway et Resend donnent exactement quoi copier.
- **Resend** : une entreprise qui envoie des e-mails pour le compte d'un site.

Ce qu'il faut à la fin :

| Service | Rôle | Coût indicatif |
| --- | --- | --- |
| Railway | fait tourner le serveur du jeu et sa base de données | offre Hobby, 5 $ par mois, utilisation de 5 $ comprise (le jeu devrait tenir dedans) |
| Un vendeur de domaines (OVH conseillé, en français) | loue le nom de domaine | 7 à 15 € par an pour un `.fr` ou un `.com` |
| Resend | envoie les e-mails | gratuit jusqu'à 3 000 e-mails par mois (100 par jour) |

Règle de sécurité : une clé ne se colle jamais dans une conversation (avec Claude non plus), un fichier du dépôt ou un message. Elle se colle seulement dans les « Variables » de Railway.

## Partie 1 : le jeu sur Railway (environ 20 minutes)

### 1.1 Créer le compte

1. Allez sur railway.com et cliquez « Login » (ou « Sign in »).
2. Choisissez « Login with GitHub » (ou « Continue with GitHub »), avec le compte GitHub qui possède le dépôt `juliancoline/eraser`. GitHub demande d'autoriser Railway : acceptez.
3. Acceptez les conditions d'utilisation si Railway les affiche.
4. Prenez l'offre Hobby : cliquez votre avatar en haut à droite, puis « Account Settings », puis « Plans » (ou « Billing »), puis « Upgrade » sur la ligne « Hobby », et entrez une carte bancaire. Sans cette offre, l'essai gratuit s'arrête au bout de quelques jours et le jeu avec lui.

### 1.2 Créer le projet à partir du dépôt

1. Revenez au tableau de bord (logo Railway en haut à gauche) et cliquez « New Project » (ou « + New »).
2. Choisissez « Deploy from GitHub repo » (ou « GitHub Repository »).
3. Si le dépôt `juliancoline/eraser` n'est pas dans la liste, cliquez « Configure GitHub App » : GitHub s'ouvre, choisissez votre compte, cochez « Only select repositories », ajoutez `eraser`, puis « Save ». Revenez à Railway : le dépôt apparaît.
4. Cliquez `juliancoline/eraser`. Si Railway propose « Deploy Now » ou « Add variables », choisissez « Deploy Now ».
5. Vous arrivez sur le projet : une grande page avec une case (une « carte ») qui porte le nom du dépôt. Cette case est le service du jeu. Un premier déploiement démarre tout seul ; il va sans doute échouer ou partir de la mauvaise branche : c'est normal, on règle la branche juste après.

### 1.3 Choisir la branche du jeu

Le jeu se trouve sur la branche `claude/loving-cori-g1f42w` (celle où Claude envoie son travail), pas sur la branche principale.

1. Cliquez la case du service du jeu : un panneau s'ouvre à droite, avec des onglets en haut (« Deployments », « Variables », « Metrics », « Settings »).
2. Onglet « Settings ». Dans la section « Source », repérez la ligne « Branch » (ou « Branch connected to production »).
3. Choisissez `claude/loving-cori-g1f42w` dans la liste (ou tapez-la exactement).
4. Railway affiche en haut de la page un bandeau du genre « 1 change » avec un bouton « Deploy » (ou « Apply changes ») : cliquez-le. Railway attend souvent ce clic avant d'appliquer un réglage ; pensez-y à chaque changement.

Rien d'autre à régler dans « Settings » : Railway lit le fichier `railway.json` du dépôt. Il y trouve comment construire le jeu (`npm run build`), comment le démarrer (`npm start`), et l'adresse qu'il interroge pour savoir s'il va bien (`/api/sante`). La version de Node vient du fichier `.node-version`.

### 1.4 Ajouter la base de données

1. Fermez le panneau de droite (croix, ou touche Échap) pour revenir à la vue du projet.
2. Cliquez « + Create » (ou « + New », en haut à droite ; ou clic droit sur le fond de la page).
3. Choisissez « Database », puis « PostgreSQL » (ou « Add PostgreSQL »).
4. Une seconde case apparaît, nommée « Postgres », avec l'icône d'un éléphant. Attendez qu'elle soit verte (« Active »), environ une minute. Il n'y a rien à régler dedans.

### 1.5 Relier le jeu à la base : la variable DATABASE_URL

Le serveur doit savoir où se trouve la base. On le lui dit par une variable qui renvoie vers la base, au lieu de recopier son adresse et son mot de passe.

1. Cliquez la case du service du jeu (pas celle de Postgres), onglet « Variables ».
2. Cliquez « + New Variable ».
3. Dans la case du nom (« VARIABLE_NAME »), tapez : `DATABASE_URL`
4. Dans la case de la valeur (« VALUE »), tapez exactement, accolades et dollar compris : `${{Postgres.DATABASE_URL}}`
   En tapant `${{`, Railway propose une liste : vous pouvez aussi y choisir « Postgres », puis « DATABASE_URL ».
5. Validez (« Add »), puis cliquez « Deploy » dans le bandeau du haut.

Le serveur crée ses tables tout seul au premier démarrage.

### 1.6 Donner une adresse au jeu, puis vérifier

1. Toujours dans le service du jeu, onglet « Settings », section « Networking », cliquez « Generate Domain ».
2. Si Railway demande un port (« Enter the port your app is listening on »), gardez le nombre qu'il propose (souvent 8080) et validez.
3. Une adresse apparaît, de la forme `eraser-production-1234.up.railway.app`. Cliquez-la : le menu d'ERASER doit s'afficher.
4. Ajoutez `/api/sante` à la fin de cette adresse dans la barre du navigateur, par exemple `https://eraser-production-1234.up.railway.app/api/sante`. La page doit afficher `{"ok":true}`.

Si la page ne s'affiche pas, ouvrez l'onglet « Deployments » du service du jeu. Le dernier déploiement est en haut ; s'il est rouge (« Failed » ou « Crashed »), cliquez-le, puis « View logs ». Copiez les dernières lignes et envoyez-les à Claude : elles ne contiennent pas de secret.

À ce stade, le jeu marche déjà, comptes compris, à l'adresse en `….up.railway.app`. Seuls les e-mails ne partent pas encore. Le serveur les écrit dans son journal (onglet « Deployments », puis le dernier déploiement, puis « View logs »). Pour un essai, on peut y copier le lien de confirmation et l'ouvrir dans le navigateur.

Vous pouvez vous arrêter là un moment : la partie 2 n'est utile que pour avoir une adresse à vous, et la partie 3 pour les e-mails.

## Partie 2 : le nom de domaine (environ 15 minutes, puis de quelques minutes à quelques heures d'attente)

L'exemple suit OVH. Chez un autre vendeur, les étapes sont les mêmes ; seuls les noms des menus changent.

### 2.1 Acheter le domaine

1. Sur ovhcloud.com, tapez le nom voulu dans la recherche de domaines (par exemple `eraser-jeu.fr`) pour voir s'il est libre.
2. Ajoutez-le au panier. Refusez les options proposées (hébergement, adresse e-mail, « DNS anycast ») : aucune n'est utile ici.
3. Payez. OVH crée votre compte client au passage. Le domaine est en général actif en quelques minutes, parfois quelques heures. Pour un `.fr`, OVH peut demander une vérification d'identité par e-mail.

### 2.2 Choisir l'adresse du jeu

Prenez un sous-domaine, par exemple `jouer.eraser-jeu.fr` : c'est ce qui marche partout sans difficulté. L'adresse nue (`eraser-jeu.fr`) demande un réglage que tous les vendeurs ne permettent pas. Avec OVH, prenez `jouer.` ou `www.`. La suite de ce guide écrit `jouer.mon-domaine.fr` : remplacez-la par votre adresse.

### 2.3 Déclarer l'adresse dans Railway

1. Railway, service du jeu, onglet « Settings », section « Networking ». Sous l'adresse en `….up.railway.app`, cliquez « + Custom Domain ».
2. Tapez `jouer.mon-domaine.fr` et validez. Si un port est demandé, gardez celui qui est proposé.
3. Railway affiche les enregistrements DNS à créer, souvent deux, présentés en tableau :
   - un enregistrement de type `CNAME`, de nom `jouer`, dont la valeur se termine par `.up.railway.app` (ou `.railway.app`) ;
   - parfois un enregistrement de type `TXT`, dont le nom commence par `_railway-verify`, avec une longue valeur.
4. Laissez cette page ouverte dans un onglet : vous allez recopier ces valeurs. Chaque valeur a un petit bouton pour la copier.

### 2.4 Créer les enregistrements chez OVH

1. Dans l'espace client OVH, ouvrez « Web Cloud », puis « Noms de domaine », puis votre domaine.
2. Onglet « Zone DNS ». Cliquez « Ajouter une entrée ».
3. Pour le `CNAME` :
   - choisissez le type `CNAME` ;
   - « Sous-domaine » : `jouer` (seulement le début, OVH ajoute le domaine tout seul) ;
   - « Cible » : collez la valeur donnée par Railway. Si OVH réclame un point final, ajoutez un `.` à la fin de la valeur ;
   - « Suivant », puis « Valider ».
4. Pour le `TXT`, s'il y en a un :
   - « Ajouter une entrée », type `TXT` ;
   - « Sous-domaine » : le nom donné par Railway, sans la fin `.mon-domaine.fr` s'il la contient (par exemple `_railway-verify.jouer`) ;
   - « Valeur » : la valeur donnée par Railway, collée telle quelle ;
   - « Suivant », puis « Valider ».
5. OVH peut refuser un `CNAME` si un autre enregistrement porte déjà le nom `jouer` : supprimez alors cet autre enregistrement (icône « … » au bout de sa ligne), puis recommencez.

### 2.5 Attendre, puis régler ADRESSE_PUBLIQUE

1. Revenez à Railway, « Settings », « Networking ». À côté de `jouer.mon-domaine.fr`, Railway affiche d'abord un message d'attente, puis une coche verte. Cela prend de quelques minutes à quelques heures : rien à faire en attendant. Railway fournit lui-même le certificat https (le cadenas du navigateur).
2. Ensuite, onglet « Variables » du service du jeu, « + New Variable » :
   - nom : `ADRESSE_PUBLIQUE`
   - valeur : `https://jouer.mon-domaine.fr` (avec `https://`, sans barre `/` à la fin)
3. « Add », puis « Deploy » dans le bandeau du haut.

Cette variable sert aux liens des e-mails : ils doivent mener à votre adresse, pas à celle en `….up.railway.app`.

Vérification : ouvrez `https://jouer.mon-domaine.fr`. Le menu d'ERASER s'affiche, avec le cadenas dans la barre d'adresse.

## Partie 3 : les e-mails avec Resend (environ 20 minutes, plus l'attente de vérification)

### 3.1 Créer le compte

1. Allez sur resend.com, « Sign up ». Inscrivez-vous avec votre adresse e-mail (ou votre compte GitHub ou Google).
2. Confirmez votre adresse par le lien que Resend vous envoie.

### 3.2 Déclarer le domaine

Resend doit prouver aux messageries (Gmail, Outlook…) qu'il a le droit d'envoyer des e-mails au nom de votre domaine. Sinon, ses e-mails finiraient dans les indésirables.

1. Menu de gauche, « Domains », puis « + Add Domain ».
2. Tapez votre domaine nu, sans `jouer.` : `mon-domaine.fr`.
3. Si Resend demande une région, choisissez celle d'Europe (« Ireland », `eu-west-1`), plus simple pour le RGPD.
4. Validez. Resend affiche un tableau de trois ou quatre enregistrements DNS, chacun avec un type, un nom (« Name » ou « Host »), une valeur (« Value » ou « Content ») et parfois une priorité :
   - un `TXT` de nom `resend._domainkey` (la signature des e-mails, appelée DKIM ; valeur très longue) ;
   - un `MX` de nom `send`, avec une priorité (souvent 10) ;
   - un `TXT` de nom `send`, dont la valeur commence par `v=spf1` (la liste des expéditeurs autorisés, appelée SPF) ;
   - parfois un `TXT` de nom `_dmarc`, conseillé : ajoutez-le aussi.

### 3.3 Créer ces enregistrements chez OVH

Comme pour Railway : « Web Cloud », « Noms de domaine », votre domaine, onglet « Zone DNS », « Ajouter une entrée », une fois par ligne du tableau de Resend.

- Pour un `TXT` : type `TXT` ; « Sous-domaine » = le nom donné par Resend (`resend._domainkey`, `send` ou `_dmarc`) ; « Valeur » = la valeur collée telle quelle.
- Pour le `MX` : type `MX` ; « Sous-domaine » = `send` ; « Priorité » = le nombre donné par Resend ; « Cible » = la valeur donnée par Resend (avec un `.` à la fin si OVH le réclame).

Ces enregistrements ne touchent pas à ceux de Railway : ils portent d'autres noms.

### 3.4 Faire vérifier le domaine

1. Retournez dans Resend, « Domains », votre domaine, et cliquez « Verify DNS Records » (ou « Verify »).
2. Chaque ligne passe de « Pending » à « Verified ». Cela peut prendre de quelques minutes à quelques heures. Revenez cliquer « Verify » plus tard si besoin.

### 3.5 Créer la clé et la donner au serveur

1. Dans Resend, menu de gauche, « API Keys », puis « + Create API Key ».
2. Nom : `eraser-railway` (c'est un simple repère pour vous). Permission (« Permission ») : « Sending access ». Domaine : votre domaine.
3. « Add ». La clé s'affiche une seule fois : une longue suite qui commence par `re_`. Cliquez l'icône pour la copier. Ne la collez nulle part ailleurs que dans Railway.
4. Railway, service du jeu, onglet « Variables », « + New Variable » :
   - nom : `RESEND_API_KEY`
   - valeur : collez la clé.
   Puis « Add ».
5. Encore « + New Variable » :
   - nom : `COURRIEL_EXPEDITEUR`
   - valeur : `ERASER <ne-pas-repondre@mon-domaine.fr>`
   Le nom entre les chevrons `< >` doit finir par votre domaine vérifié ; la boîte n'a pas besoin d'exister. Les joueurs verront « ERASER » comme expéditeur.
   Puis « Add ».
6. « Deploy » dans le bandeau du haut.
7. Vérification : onglet « Deployments », dernier déploiement, « View logs ». La ligne de démarrage doit dire « e-mails par Resend » (et non « e-mails dans le journal »).

Si la clé est perdue ou a été montrée par erreur : dans Resend, « API Keys », supprimez-la et créez-en une autre ; dans Railway, remplacez la valeur de `RESEND_API_KEY`.

## Partie 3 bis : le code des testeurs (5 minutes)

Depuis la Collection (13/12/2026), chaque joueur ne joue que les cartes qu'il possède : à son premier passage, il choisit un deck de départ et en reçoit les cartes. Le code des testeurs ouvre d'un coup toutes les cartes du jeu, pour essayer n'importe quel deck. Vous choisissez ce code vous-même et le donnez à vos testeurs.

1. Inventez un code difficile à deviner : au moins 12 caractères, par exemple trois mots et un nombre (`lanterne-corbeau-sel-482`). Évitez les accents, plus pénibles à taper. Notez-le dans un endroit sûr à vous.
2. Railway, cliquez le service du jeu (« les-quatre-decks »), puis l'onglet « Variables ».
3. « + New Variable » :
   - nom : `CODE_TESTEUR` (en majuscules, avec le trait bas) ;
   - valeur : votre code.
   Puis « Add ».
4. Railway propose de redéployer (bandeau en haut, « Deploy ») : cliquez. Une minute plus tard, le code fonctionne.
5. Donnez le code à vos testeurs de vive voix ou par message privé, jamais dans un endroit public. Ils le tapent :
   - à leur premier passage, sur l'écran « Choisissez votre deck de départ », en ouvrant « Vous êtes testeur ? » en bas ;
   - ou plus tard, dans « Mon compte » (leur pseudo, en haut à droite du menu), champ « Code des testeurs ».
   « Débloquer toutes les cartes » : leur collection contient alors chaque carte au nombre qu'un deck peut en contenir (3 d'une commune, 2 d'une rare, 1 d'une épique).

Le code ne se dit jamais dans le chat de Claude ni dans un fichier du dépôt : seulement dans Railway et à vos testeurs. Pour le changer (s'il a circulé trop loin), remplacez sa valeur dans « Variables » ; les comptes déjà débloqués le restent. Sans la variable, aucun code n'est accepté. Les essais sont limités (5 par compte et 10 par connexion toutes les 15 minutes).

## Partie 4 : tout vérifier (5 minutes)

1. Ouvrez `https://jouer.mon-domaine.fr` : la page s'ouvre sur « Se connecter ». Cliquez « Créer un compte ».
2. Tapez un pseudo, votre adresse e-mail et un mot de passe (8 caractères au moins), puis « Créer mon compte ».
3. L'e-mail « Confirmez votre adresse » arrive en moins d'une minute ; sinon, regardez dans les indésirables. Cliquez son bouton : le jeu s'ouvre, votre compte est confirmé et vous êtes connecté.
4. L'écran « Choisissez votre deck de départ » s'affiche : choisissez un deck et « Recevoir », ou tapez le code des testeurs sous « Vous êtes testeur ? ».
5. Ouvrez « Collection » : les cartes possédées portent leur nombre d'exemplaires, les autres sont éteintes ; « Seulement mes cartes » cache les autres.
6. Créez une partie : votre pseudo apparaît dans le salon. Un ami qui ouvre le lien de la partie se connecte (ou crée son compte), choisit son deck de départ, et arrive au salon sous son pseudo.
5. Déconnectez-vous (« Mon compte », « Se déconnecter »), puis essayez « Mot de passe oublié » sur l'écran de connexion.

## Récapitulatif des variables du service du jeu

| Variable | Valeur | Partie |
| --- | --- | --- |
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` | 1.5 |
| `ADRESSE_PUBLIQUE` | `https://jouer.mon-domaine.fr` | 2.5 |
| `RESEND_API_KEY` | la clé `re_…` de Resend | 3.5 |
| `COURRIEL_EXPEDITEUR` | `ERASER <ne-pas-repondre@mon-domaine.fr>` | 3.5 |
| `CODE_TESTEUR` | le code des testeurs, choisi par vous | 3 bis |

`PORT` est donné par Railway : ne le créez pas.

## Ensuite

- Chaque envoi de Claude sur la branche `claude/loving-cori-g1f42w` est construit et mis en ligne par Railway, sans « Manual Deploy ». Au démarrage, le serveur met la base à jour tout seul (par exemple, le 13/12/2026, pour ajouter la Collection) : rien à faire dans Railway. Pendant le redémarrage (une minute environ), les joueurs en partie voient « connexion perdue », puis reprennent là où ils en étaient : le serveur enregistre les parties dans la base avant de s'arrêter.
- Les parties sans activité depuis 30 jours sont effacées au démarrage du serveur ; les comptes jamais confirmés, au bout de 7 jours.
- Un joueur peut supprimer son compte lui-même (« Mon compte », en bas). Avant une ouverture au public, il faudra une page de confidentialité (RGPD) qui dise quelles données sont gardées (pseudo, adresse e-mail, empreinte du mot de passe), pourquoi et combien de temps.
- Render (`render.yaml`) reste utilisable pour un essai, mais sans base de données durable : comptes et parties y disparaissent à chaque redémarrage. Une fois Railway en marche, le service Render peut être supprimé.

## En local

`npm run build` puis `npm start` : le serveur garde sa base dans `donnees/base` (PGlite, une base PostgreSQL dans un dossier, sans rien installer) et écrit les e-mails dans le terminal. Avec `DOSSIER_BASE=memoire`, il ne garde rien ; `DATABASE_URL` le relie à une vraie base PostgreSQL, si on en a une.
