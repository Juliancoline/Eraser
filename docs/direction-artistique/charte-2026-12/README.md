# Charte de décembre 2026 (cartes et jetons)

Nouvelle charte envoyée par Julian le 17/12/2026 (« Ceci est la nouvelle charte, applique-la aux cartes et aux jetons à la place de l'ancienne »). Elle remplace « encre et parchemin » pour les cartes et les jetons ; le plateau la suit depuis les étapes 4 et 5 (2D et 3D), l'atelier et les docs depuis l'étape 6 ; le reste de l'interface (écrans, boutons) suit encore `../CHARTE.md`.

| Fichier | Contenu |
| --- | --- |
| `LISEZ-MOI.md` | Les règles des jetons (pions, bâtiments, Empereurs, noms, plateau), telles que Julian les a envoyées. |
| `da.json` | Les couleurs : encres, papier, camaïeux des divinités, métaux de rareté (fer, cuivre, or), couleurs holographiques, tailles. Reprises en variables `--da-*` dans `src/interface/style.css` et en constantes dans `src/interface/gabarit-carte.ts`. |
| `cartes/cartes.js`, `cartes/cartes.css` | Le code de référence de la carte (thème « application ») : gabarit, dos, pastilles, versions foil et full art. Porté dans `src/interface/gabarit-carte.ts` et `style.css`. |
| `code-de-reference/` | Le code de référence des jetons (pions, bâtiments, Empereurs). Porté dans `src/interface/jetons.ts` (étape 3). |
| `captures/` | Les captures de la charte (pions, mots-clés, camps, bâtiments, Empereurs, noms, plateau), en WebP. |

Plan convenu avec Julian le 17/12/2026 :

1. Bases : couleurs, police Barlow Semi Condensed (chiffres et libellés), logo. **Fait.**
2. La nouvelle carte partout (main, loupe, Collection, Boutique, atelier), avec les versions foil et full art, et les Empereurs au même gabarit. **Fait.**
3. Les jetons en 2D : illustration dans un cercle au métal de la rareté, ATK et PV en pastilles, plus de mots-clés sur le pion (déplacement et effet au survol), noms au survol et avec Maj. **Fait.**
4. Plateau 2D et éclairage. Les moitiés aux couleurs du dieu de chaque Empereur sont mises de côté jusqu'au rendu de la 3D (demande de Julian). **Fait** (18/12/2026, `plateauSvg` de `src/interface/dessin.ts`).
5. Plateau en 3D d'après la maquette (sans animation ni figurine), la 2D en secours. **Fait** (18/12/2026, `src/interface/plateau3d.ts`).
6. Docs et atelier : renvois de l'ancienne charte vers celle-ci (`../CHARTE.md`, `../README.md`, `../CLAUDE-section.md`), cases de l'onglet « Mots-clés et effets » de l'atelier aux couleurs du nouveau plateau (les cartes de l'atelier suivaient déjà le nouveau gabarit). **Fait** (18/12/2026).

Reste à faire : les moitiés du plateau aux couleurs du dieu de chaque Empereur (mises de côté par Julian jusqu'au rendu de la 3D).

Pas de transition : personne ne joue encore, l'ancienne apparence disparaît sans option pour la garder (réponse de Julian du 17/12/2026).

Choix de Claude à l'étape 3, à confirmer :

- Pas de mots-clés sur le pion (demande de Julian, qui prime sur la section « Mots-clés » de `LISEZ-MOI.md`) : on les lit sur la carte au survol.
- Les pastilles ATK et PV sont un peu rentrées (centre à 7 % et 93 % du diamètre, rayon 12 au lieu de 2 % et 98 %, rayon 13) : celles de deux pions voisins se touchaient.
- La couleur de l'écu d'un Empereur (« pas encore décidé, garder un paramètre ») est la divinité de sa carte, sinon l'étain des universelles (paramètre `famille` de `jetonEmpereur`).
- La tranche suit le côté de l'écran, pas le joueur : blanche pour le joueur du bas, noire pour celui du haut. En « Jouer seul », la vue suit le joueur actif, donc les tranches s'échangent avec le plateau.
- Les rubans « Vrai » et « Leurre » ont disparu des Empereurs (l'étoile et le masque de l'écu les remplacent) ; ils restent sur Leopold De Ponce et son double.
- Le trait de métal est un dégradé linéaire en diagonale, pas conique.
- Au survol, le jeton est cerclé d'or ; son nom s'écrit dans une étiquette d'encre (coupé au premier « - » ou « , »), et Maj montre tous les noms en plus petit.

Choix de Claude à l'étape 4, à confirmer :

- L'éclairage, que la charte ne dessine pas : une lampe chaude au-dessus du centre de la table (halo doux, bords dans l'ombre), une arête de lumière en haut de chaque case et d'ombre en bas, un grain très léger.
- Les mesures du plateau du jeu sont gardées (marges où vivent les repères A à H et 1 à 9) : la table d'encre a donc plus de bord que sur la capture.
- La tranche noire d'un Empereur du joueur du haut se voit comme une bande droite au-dessus de l'écu : c'est bien la forme de l'écu (son haut est droit), décalée vers le haut.

Choix de Claude à l'étape 5, refaite le 18/12/2026 (Julian : « le plateau en 3D n'a rien à voir avec la maquette 3D » ; zoom sans fin, sol de la même texture que le plateau « comme si on jouait à l'extérieur », plus de « + » ni de loupe, récapitulatif des pions de chaque côté, lumière de bougie, caméra qui bascule seulement entre la vue du joueur et la vue de dessus), à confirmer :

- Une vraie scène, comme la maquette : elle remplit tout l'écran derrière l'interface. La table d'encre (épaisse de 0,22 case, filet d'or) est enchâssée dehors, la nuit, dans un sol de pierre sombre (pavés irréguliers, joints, un peu de mousse ; retouche de Julian du 18/12/2026 : « une texture de pierre sombre qui se fond avec le plateau, comme s'il était ancré dans le sol »), qui l'entoure d'une ombre de contact et se perd dans une brume bleu nuit.
- Les jetons ont un corps en relief (0,08 case) : leur tranche, blanche pour le joueur du bas, noire pour celui du haut, comme la règle de la charte ; la face reste le dessin de l'étape 3. Chaque corps projette son ombre.
- La lumière : une lumière de bougie qui vacille (intensité et place de la lumière), sans bougie dessinée : ses deux sources sont hors du cadre (retouche de Julian du 18/12/2026 : « seulement une lumière vacillante à la bougie, un poil plus de lumière, mais enlève les bougies du cadre ») ; une lune froide qui porte les grandes ombres, un ciel nocturne très faible. Les faces des jetons, dessinées par la page, suivent un peu le vacillement, par un voile dont seule l'opacité change.
- La caméra : vue du joueur à 42° de la verticale (la maquette : 41°). Molette : zoom vers le pointeur, de très loin (toute la table petite dans la nuit) à tout près (un jeton remplit l'écran). Glisser sur le plateau ou le sol : bascule de la vue du joueur jusqu'à la vue de dessus, jamais au-delà ni de côté. Maj + glisser, ou bouton du milieu : déplacer la vue (seulement quand on a zoomé). Double-clic sur le sol : retour à la vue de départ.
- Comment c'est construit : la table HTML de la page (cases, jetons, niches, repères) est posée exactement sur le dessus des jetons de la scène par une matrice tirée de la caméra ; les clics, le survol, le glisser-déposer et les animations sont donc ceux du 2D, et les jetons restent nets de près.
- Côtés des joueurs (18/12/2026, vous à gauche, l'adversaire à droite) : nom, ressources, deck, main, cimetière, puis « En jeu » : une vignette par sorte de pion (Empereurs ensemble), son jeton en petit et « ×n » ; au survol, sa carte à gauche et ses pions éclairés d'or sur le plateau.
- Option « Plateau en 3D » (écran Options, allumée par défaut) : coupée, ou si le navigateur n'a pas WebGL, c'est le plateau 2D (et son grand plateau à la molette). three.js n'est chargé qu'à la première partie.

Choix de Claude, à confirmer : la version foil des cartes prend la variante holographique « liquide » de la charte (`FOIL_PAR_DEFAUT` de `gabarit-carte.ts`) ; les autres variantes (laiton, laiton-creme, laiton-vagues, vagues, colonne, fusion, trio) sont prêtes.
