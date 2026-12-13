# Mettre ERASER en ligne : Railway, nom de domaine et Resend

Décision de Julian du 13/12/2026 : le jeu est hébergé sur Railway, à une adresse à lui, et les e-mails des comptes (confirmation de l'adresse, mot de passe oublié) partent par Resend. Ce guide se suit dans l'ordre, une fois ; ensuite, chaque envoi sur la branche du jeu est mis en ligne tout seul.

Ce qu'il faut à la fin :

| Service | Rôle | Coût indicatif |
| --- | --- | --- |
| Railway | fait tourner le serveur du jeu et sa base Postgres (comptes, parties) | offre Hobby, 5 $ par mois, consommation de 5 $ comprise |
| Un registraire (OVH, Gandi, Cloudflare, Porkbun…) | vend le nom de domaine | 7 à 15 € par an pour un `.fr` ou un `.com` |
| Resend | envoie les e-mails | gratuit jusqu'à 3 000 e-mails par mois (100 par jour) |

Règle de sécurité : une clé (Resend, mot de passe de la base) ne se colle jamais dans une conversation, un fichier du dépôt ou un message. Elle se tape seulement dans les « Variables » de Railway.

## 1. Le serveur sur Railway

1. Créez un compte sur railway.com avec « Login with GitHub », puis prenez l'offre Hobby (sans elle, le service s'arrête au bout de la période d'essai).
2. « New Project », puis « Deploy from GitHub repo », et choisissez le dépôt `juliancoline/eraser`. Railway demande d'abord d'autoriser son application GitHub sur ce dépôt.
3. Ouvrez le service créé, onglet « Settings », section « Source » : « Branch » = `claude/loving-cori-g1f42w` (la branche où Claude envoie le jeu). Railway lit `railway.json` à la racine du dépôt : construction par `npm run build`, démarrage par `npm start`, vérification par `/api/sante`, redémarrage en cas de panne. La version de Node vient de `.node-version`.
4. Dans le projet, « Create » (ou « + New »), puis « Database », puis « PostgreSQL ». Un second service « Postgres » apparaît.
5. Revenez au service du jeu, onglet « Variables », « New Variable » : nom `DATABASE_URL`, valeur `${{Postgres.DATABASE_URL}}` (Railway propose cette référence dans la liste ; elle suit la base même si son mot de passe change). Le serveur crée ses tables tout seul au premier démarrage.
6. Onglet « Settings », section « Networking » : « Generate Domain ». Railway donne une adresse d'essai en `….up.railway.app`. Ouvrez-la : le menu du jeu doit s'afficher, et l'adresse suivie de `/api/sante` doit répondre `{"ok":true}`.

À ce stade, le jeu marche déjà, comptes compris ; seuls les e-mails ne partent pas : ils sont écrits dans le journal du serveur (onglet « Deployments », puis « View logs »), où l'on peut copier le lien de confirmation pour essayer.

## 2. Le nom de domaine

1. Achetez le nom chez un registraire. Si vous hésitez, Cloudflare (prix coûtant) ou OVH (en français) conviennent.
2. Choisissez l'adresse du jeu. Le plus simple est un sous-domaine, par exemple `jouer.mon-domaine.fr` : tous les registraires savent le faire. L'adresse nue `mon-domaine.fr` demande un registraire qui accepte un enregistrement « CNAME » à la racine (Cloudflare le fait ; chez OVH, prenez plutôt `www.mon-domaine.fr`).
3. Dans Railway, service du jeu, « Settings », « Networking », « Custom Domain » : tapez l'adresse choisie. Railway affiche un ou deux enregistrements DNS à créer (un `CNAME`, parfois un `TXT` de vérification), avec leur nom et leur valeur.
4. Chez le registraire, zone DNS du domaine : créez exactement ces enregistrements. Chez Cloudflare, laissez le nuage gris (« DNS only ») au début.
5. Attendez que Railway affiche une coche verte (de quelques minutes à quelques heures). Le certificat https est fourni par Railway.
6. Variables du service : `ADRESSE_PUBLIQUE` = `https://jouer.mon-domaine.fr` (votre adresse, sans barre à la fin). Les liens des e-mails et le cookie de connexion s'en servent. Sans cette variable, le serveur prend l'adresse d'essai de Railway.

## 3. Les e-mails avec Resend

1. Créez un compte sur resend.com.
2. « Domains », puis « Add Domain » : tapez votre domaine (`mon-domaine.fr`). Resend affiche trois ou quatre enregistrements DNS : un `MX` et un `TXT` (SPF) sur un sous-domaine d'envoi, un `TXT` nommé `resend._domainkey` (DKIM), et un `TXT` `_dmarc` conseillé.
3. Créez-les chez le registraire, comme pour Railway, puis « Verify DNS Records » dans Resend. Attendez l'état « Verified ».
4. « API Keys », puis « Create API Key » : permission « Sending access », limitée à votre domaine. Copiez la clé (elle commence par `re_` et ne s'affiche qu'une fois) directement dans Railway :
   - `RESEND_API_KEY` = la clé ;
   - `COURRIEL_EXPEDITEUR` = `ERASER <ne-pas-repondre@mon-domaine.fr>` (n'importe quelle adresse de votre domaine vérifié ; elle n'a pas besoin d'exister).
5. Railway redémarre le service à chaque changement de variable. Le journal doit dire « e-mails par Resend ».

Sans domaine vérifié, Resend n'envoie qu'à l'adresse du titulaire du compte Resend, depuis `onboarding@resend.dev` : utile pour un essai, pas pour des testeurs.

## 4. Vérifier

1. Ouvrez l'adresse du jeu, « Se connecter » en haut à droite du menu, « Créer un compte ».
2. L'e-mail de confirmation arrive (sinon, regardez les indésirables) ; son lien ouvre le jeu, compte confirmé et connecté.
3. Créez une partie : votre pseudo apparaît dans le salon. Un ami qui la rejoint en étant connecté y apparaît sous le sien.
4. Essayez « Mot de passe oublié » depuis l'écran de connexion.

## Récapitulatif des variables du service du jeu

| Variable | Valeur | Obligatoire |
| --- | --- | --- |
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` | oui (sans elle, base locale perdue à chaque déploiement) |
| `ADRESSE_PUBLIQUE` | `https://jouer.mon-domaine.fr` | oui dès qu'il y a un domaine |
| `RESEND_API_KEY` | clé `re_…` de Resend | pour envoyer les e-mails |
| `COURRIEL_EXPEDITEUR` | `ERASER <ne-pas-repondre@mon-domaine.fr>` | avec Resend |

`PORT` est donné par Railway : ne pas le définir.

## Ensuite

- Chaque envoi sur la branche `claude/loving-cori-g1f42w` est construit et mis en ligne par Railway, sans « Manual Deploy ». Pendant le redémarrage (une minute environ), les joueurs en partie voient « connexion perdue » puis reprennent : les parties sont enregistrées dans la base avant l'arrêt du serveur.
- Les parties sans activité depuis 30 jours sont effacées au démarrage du serveur ; les comptes jamais confirmés, au bout de 7 jours.
- Un joueur peut supprimer son compte lui-même (« Mon compte », en bas). Avant une ouverture au public, il faudra une page de confidentialité (RGPD) : quelles données (pseudo, adresse e-mail, empreinte du mot de passe), pourquoi, combien de temps.
- Render (`render.yaml`) reste utilisable pour un essai, mais sans base Postgres : comptes et parties y disparaissent à chaque redémarrage.

## En local

`npm run build` puis `npm start` : le serveur garde sa base dans `donnees/base` (PGlite, un Postgres dans un dossier, sans rien installer) et écrit les e-mails dans le terminal. `DOSSIER_BASE=memoire` ne garde rien ; `DATABASE_URL` pointe vers un vrai Postgres si on en a un.
