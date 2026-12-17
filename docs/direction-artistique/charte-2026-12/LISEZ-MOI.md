# ERASER — Jetons « décidés ensemble » (décembre 2026)

Ce dossier décrit les nouveaux jetons du plateau : pions, bâtiments, Empereurs, affichage des noms et plateau.
Ils doivent **remplacer les jetons actuels du jeu** (ceux dessinés aujourd'hui par `Dessin.jetonPion` / `Dessin.jetonBatiment`
dans le code de dessin des cartes, en SVG, avec un anneau de couleur de deck et un centre ivoire ou ébène).

## Contenu

| Dossier | Ce que c'est |
|---|---|
| `captures/` | Les visuels de référence, une image par décision (voir la liste plus bas). C'est le résultat attendu. |
| `code-de-reference/` | `jetons.js` et `jetons.css` : la maquette qui a produit ces captures. HTML + CSS, pas encore branché sur le jeu. |
| `apercu/` | La maquette qui tourne seule. `cd apercu && python3 -m http.server`, puis ouvrir `http://localhost:8000`. |

La maquette réutilise le dessin des cartes du jeu (`visuels/application/cartes.js` : `carteHtml`, `ficheModele`)
pour l'image du pion, `window.Dessin.iconeMotCle(mot, 'ebene')` (dans `app/dessin.js`) pour les icônes des mots-clés,
et `da/da.json` pour les couleurs (camaïeu de chaque deck, rôle « Ombre ») et les métaux (fer, cuivre, or : 5 arrêts chacun).

## Les décisions, une par une

### 1. Pions — `captures/01-pions.png`
- Rond. Il montre **l'image de la carte** (le fond illustré de la carte, sans nom, type, texte ni reflet), recadrée dans le cercle.
- Autour, **un seul trait** du métal de rareté, en dégradé conique : fer = Commune, cuivre = Rare, or = Épique. Aucun autre contour.
- **ATK à gauche** (chiffre crème `#EEE7DA`), **PV à droite** (rose `#E89186`), dans des pastilles d'encre `#191817` à cheval sur le bord, en Barlow Semi Condensed 600.

### 2. Mots-clés — `captures/02-mots.png`
- Les icônes des mots-clés au **centre, le plus grand possible**, cernées d'encre (`drop-shadow` 1 px `#0D0B0A` des 4 côtés), **sans fond assombri**.
- Disposition (en fraction du diamètre, centre = 0) :
  - 1 mot : centré, côté 0,62
  - 2 mots : côte à côte à x = ±0,20, côté 0,38
  - 3 mots : deux en haut (x = ±0,18, y = −0,11), un dessous (y = +0,245), côté 0,34
  - 4 mots : en carré (±0,162 ; ±0,162), côté 0,31

### 3. À qui est le pion — `captures/03-camps.png`
- Le jeton a une **tranche** (épaisseur) qui dépasse du côté de son joueur, sans ombre ni contour :
  - joueur du bas : tranche **blanche** `#FAF7EF`, décalée **vers le bas de 7 %** du diamètre ;
  - joueur du haut : tranche **noire** `#000`, décalée **vers le haut de 10 %**.
- La blanche est volontairement plus fine : sur le plateau sombre, les deux paraissent égales à l'œil.

### 4. Bâtiments — `captures/04-batiments.png`
- **Plaque plus large que haute** (hauteur = 0,68 × largeur), de la forme de sa niche, coins arrondis (`16% / 24%`).
- Même matière que les pions : image de la carte, trait de rareté, tranche du joueur.
- **3 losanges** pour le niveau, centrés sur le bord du côté de l'adversaire (en haut pour le joueur du bas, en bas pour le joueur du haut) ; les losanges atteints se remplissent du métal de rareté, les autres restent d'encre cerclés de métal.
- **PV à droite**. Pas d'ATK.

### 5. Empereurs — `captures/05-empereurs.png`
- Forme propre : un **écu** (`clip-path: polygon(0 0,100% 0,100% 48%,93% 70%,76% 87%,50% 100%,24% 87%,7% 70%,0 48%)`), qu'on ne confond avec aucun pion rond.
- Pas de carte : fond peint aux couleurs d'un deck (le fond illustré d'une carte de ce deck), **couronne d'or** au centre, **trait toujours en or**.
- Tranche du joueur comme les pions, **1 ATK à gauche, 10 PV à droite**.
- Vrai / leurre : **seul le propriétaire** voit une marque en bas de l'écu — étoile d'or = le vrai, masque = le leurre. L'adversaire voit deux écus identiques, sans marque.
- **Pas encore décidé** : comment on choisit la couleur de l'Empereur. Ne rien inventer ; garder un paramètre.

### 6. Noms — `captures/06-noms.png`, `06b-noms-survol.png`, `06c-noms-tous.png`
- Le plateau reste nu : **aucun nom affiché** par défaut.
- Au **survol** (ou au toucher sur téléphone), le nom s'affiche au-dessus du jeton, dans une étiquette d'encre bordée d'or (`#191817`, bord `#D3A96A`, IM Fell English SC 15 px, petite flèche vers le jeton), et le jeton reçoit un contour d'or.
- **Touche Maj maintenue** : tous les noms s'affichent (en plus petit, 12 px). On les cache au relâchement et si la fenêtre perd le focus.
- Le nom est **raccourci à sa première partie** : coupé à « - » ou « , » (« Mélène - Mère des Natures » → « Mélène »).

### 7. Plateau — `captures/07-plateau.png`, `07b-plateau-tous-les-noms.png`
- La **table d'encre** : fond `#191817`, filet d'or `#D3A96A` autour ; cases `#2C2925` bordées de `#3B3731`.
- Zones de déploiement (2 premières et 2 dernières lignes) à **fines hachures** dorées (135°, `rgba(211,169,106,.09)`), séparées du centre par un **pointillé d'or**.
- Une rangée de **niches** au-dessus et au-dessous du plateau pour les bâtiments (encre, cerclées de bronze `#927640`, hauteur 0,74 case).
- Les jetons occupent 92 % de la case.

## Ce qui est attendu

Remplacer les jetons du jeu par ceux-ci, en suivant les captures au plus près.
Le code de `code-de-reference/` est une maquette : à reprendre et adapter à l'architecture du jeu, pas à coller tel quel.

Une imperfection connue de la maquette : sur l'Empereur du joueur du haut, la tranche noire apparaît comme un
rectangle au-dessus de l'écu (le `clip-path` et le décalage ne s'appliquent pas dans le bon ordre). Dans le jeu,
la tranche doit avoir la forme de l'écu.
