# Charte de décembre 2026 (cartes et jetons)

Nouvelle charte envoyée par Julian le 17/12/2026 (« Ceci est la nouvelle charte, applique-la aux cartes et aux jetons à la place de l'ancienne »). Elle remplace « encre et parchemin » pour les cartes et les jetons ; le reste de l'interface (écrans, boutons, plateau) suit encore `../CHARTE.md` jusqu'au passage à la 3D.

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
5. Plateau en 3D d'après la maquette (sans animation ni figurine), la 2D en secours.
6. Docs et atelier.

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

Choix de Claude, à confirmer : la version foil des cartes prend la variante holographique « liquide » de la charte (`FOIL_PAR_DEFAUT` de `gabarit-carte.ts`) ; les autres variantes (laiton, laiton-creme, laiton-vagues, vagues, colonne, fusion, trio) sont prêtes.
