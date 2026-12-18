# ERASER — Charte graphique validée

Référence pour la mise à jour graphique du jeu. Chaque section renvoie à sa maquette dans `maquettes/png/` (aperçu) et `maquettes/svg/` (vectoriel, cotes exactes). Les couleurs sont dans `tokens/tokens.css`, les polices dans `polices/`, les éléments isolés dans `assets/` (SVG) et `assets-png/` (PNG @3x, fond transparent).

Direction générale : **encre et parchemin**. Un univers clair, ancien et imprimé, dans une fantasy sombre, usée mais élégante. Rien de brillant, rien de « néon », pas de dégradés criards : des matières (parchemin, pierre, fer, cire, or patiné).

> **Remplacée en partie (18/12/2026).** Les cartes et leurs dos (sections 5 et 6), les pions et les bâtiments du plateau (sections 7 et 8) et le plateau (section 10) suivent la charte de décembre 2026 : `charte-2026-12/README.md`. Ces sections restent ici pour l'histoire. Tout le reste (identité, palette, polices, icônes, interface, menu, écrans) suit encore cette charte-ci.

---

## 1. Identité

- Nom : **ERASER**, sous-titre « game card ».
- Logo B2 : « ERASER » en IM Fell English SC, encre sur parchemin. Le cœur du **A** est usé par un coup de gomme d'intensité moyenne (la lettre reste entière). Trois miettes de gomme (papier usé) sous le mot. « game card » en EB Garamond italique sépia sous un filet sépia.
- Sur fond sombre (menu), le logo passe en parchemin clair, filet doré avec losange, « game card » en italique dorée.
- Fichiers : `assets/logo/` · maquette `01-logo`.

## 2. Palette (1a « Encres anciennes »)

Couleurs mates, sourdes et sombres. Trois teintes par famille : **clair** = fonds sur parchemin, **base** = cadres, bandeaux, bordures de pions, **foncé** = contours et texte.

| Socle | Hexa |
|---|---|
| Parchemin (fond principal) | `#E4D6B6` |
| Papier usé (fond secondaire, bordures) | `#B9A57C` |
| Sépia (filets, accents) | `#7A4B22` |
| Encre (texte) | `#1E1712` |

| Famille | Clair | Base | Foncé |
|---|---|---|---|
| Khim Tay | `#B9A9B4` | `#4E3570` | `#2A1C3E` |
| Héra | `#C9A196` | `#7D1F28` | `#431015` |
| Filitus | `#B2B48E` | `#42612A` | `#233517` |
| Renanda | `#A9B4A2` | `#1F5A5E` | `#0F3033` |
| Universelles (cuir) | `#C7AE8E` | `#6B4A2E` | `#3A2817` |

Fonctionnelles : grille de déplacement `#42612A`, grille de portée `#7D1F28`, pièces d'or `#ECD08A → #B08A3A → #6E4F18`, or d'interface `#C9A96A`, or clair (survol, sélection) `#F4DD96`, bronze `#C08A52 → #7A4B22 → #3E2208`.
Renanda n'a pas de teinte laiton : le bleu-vert seul suffit. Maquette `02-palette`.

## 3. Typographies (libres, OFL)

| Usage | Police | Réglages |
|---|---|---|
| Logo, titres, noms de cartes, libellés de grilles, boutons | IM Fell English SC | petites capitales, léger espacement (1 à 1,5 px) |
| Texte des cartes et des règles | EB Garamond 400 | mots-clés en gras 700 + petites capitales |
| Type de carte, sous-titres | EB Garamond italique 400 | |
| Chiffres (attaque, PV, coûts, niveaux) | EB Garamond 700 | chiffres alignés : `font-feature-settings:'lnum'` |

Aucune autre police. Maquette `03-typographies`, fichiers `polices/polices.css`.

## 4. Icônes des divinités

Icône pleine d'une seule couleur (teinte de base), grille 100 × 100. Les découpes intérieures sont dessinées dans la couleur du fond (parchemin) : poser l'icône sur un fond parchemin ou régénérer avec la couleur de fond voulue (`ICON[k](couleur, fond)` dans `sources/lib.js`).

| Divinité | Icône | Description |
|---|---|---|
| Khim Tay | K3 crâne gothique | crâne anguleux, orbites taillées, nez en losange, dents en fentes, fissures |
| Héra | H4 empreinte brute | main ouverte en sang, bords irréguliers (filtre de déplacement), trois coulures, éclaboussures |
| Filitus | F1 chêne | couronne de feuillage, branches gravées, tronc évasé, racines, trait de sol |
| Renanda | R3 gouvernail-rouage | gouvernail à 8 poignées dont la jante est un engrenage |

Les cartes universelles n'ont **pas** d'icône. Fichiers `assets/icones/divinites/` · maquette `04-icones-divinites`.

## 5. Cartes : structure commune

> Remplacée par le gabarit de la charte de décembre 2026 (`charte-2026-12/`, `src/interface/gabarit-carte.ts`).

Format **5:7** (320 × 448 en maquette). Fichiers d'exemple `assets/cartes/` · maquettes `05`, `07`, `08`.

- **Cadre (1b)** : cadre extérieur à la couleur de base de la divinité, coins arrondis. Intérieur en parchemin vieilli (grain, vignettage sépia), double filet sépia, ornements d'angle.
- **Nom** : cartouche en pointe à la couleur de la divinité, texte IM Fell English SC parchemin ; la taille réduit automatiquement pour les noms longs (18 → 12 px).
- **Type** : juste sous le nom, EB Garamond italique (« Pion · Mort-vivant »).
- **Rareté** : gemme à droite du type. Commun = disque d'étain, Rare = losange d'argent, Épique = étoile d'or à 4 branches (`assets/icones/rarete/`).
- **Coût** : colonne de jetons en haut à gauche, débordant sur l'illustration, **4 jetons maximum**. Faveur = sceau de cire à la couleur de la divinité avec le chiffre ; pièce d'or = médaillon doré à bord crénelé avec le chiffre. Ordre : sceaux de chaque divinité, puis or (`assets/elements/`).
- **Attaque** : médaillon de fer riveté (8 rivets), bordure encre + liseré parchemin, devant deux épées croisées (B3), coin inférieur gauche.
- **Points de vie** : médaillon rouge, même taille et même bordure, sans épées, coin inférieur droit.
- **Texte** : EB Garamond, aligné à gauche, centré verticalement dans sa zone ; taille de 14 à 11,5 px pour tenir ; viser 6 lignes maximum.
- **Supprimés** : citation d'ambiance et numéro de collection.

### Passif et Actif

Chaque libellé « Passif : » / « Actif : » du texte est précédé d'une icône de la taille du texte.
- **Passif** : boucle fléchée dans un médaillon creux, contour sépia `#7A4B22` sur parchemin.
- **Actif** : éclair dans un médaillon plein en bronze, icône parchemin (un bouton à presser). États : disponible (halo doré), survol (« Activer »), utilisé (gris `#8A7F70`, icône `#CFC5B2`, mention « déjà utilisé ce tour »).
Fichiers `assets/icones/passif.svg`, `actif*.svg` · maquette `06-passif-actif`.

### Modèles

| Modèle | Illustration | Bloc central | Bas de carte |
|---|---|---|---|
| Pion | rectangle | deux grilles 7 × 7 : Déplacement (vert) et Portée (rouge), nombre à côté du libellé | attaque à gauche, PV à droite |
| Sort | arche (haut arrondi), plus grande | aucun : grande zone de texte, jusqu'à 15 px | rien |
| Bâtiment | rectangle, appareillage de pierre en filigrane | bande des niveaux : Niv. I (de base) → Niv. II (pièce 2) → Niv. III (pièce 4) | PV à droite |

### Grilles de déplacement et de portée

- Pion au centre sur une case encre, silhouette de pion parchemin.
- Cases actives pleines à la couleur de la grille ; cases vides parchemin clair.
- Le nombre est toujours écrit à côté du libellé (« Portée 8 »).
- Au-delà de 3 cases : la grille est remplie jusqu'au bord et des flèches au bord indiquent les directions où la portée continue (droites ou diagonales).
- Portée minimale : « 2 à 6 », les cases trop proches restent vides.
- Déplacement nul : « 0 », la grille ne montre que le pion.

### Cas particuliers (maquette `08-cas-particuliers`)

| Cas | Règle graphique |
|---|---|
| Hybride (2 divinités) | cadre partagé en diagonale ; cartouche et illustration partagés en deux |
| Triple (3 divinités) | cadre, cartouche et illustration en trois bandes |
| Coûts multiples | sceaux de chaque divinité puis pièces d'or, en colonne, 4 jetons max |
| Universelle | cadre cuir, coût en pièces d'or |
| Portée longue | grille remplie jusqu'au bord + flèches, nombre exact écrit |
| Texte long | zone de texte agrandie, taille réduite jusqu'à 11,5 px |

## 6. Dos de cartes (D2 « médaillon de divinité »)

> Remplacée par les dos de la charte de décembre 2026 (`dosGabarit` de `src/interface/gabarit-carte.ts`).

Un dos par deck, pour reconnaître les pioches d'un coup d'œil.
- Fond couleur de base, grain + vignettage sombre ; double filet parchemin et ornements d'angle.
- Médaillon parchemin central cerclé de la teinte foncée, icône de la divinité en teinte de base, quatre losanges parchemin autour.
- Sous le médaillon : nom de la divinité (IM Fell English SC), puis logo ERASER en bas.
- Universelles : dos cuir, logo ERASER dans le médaillon.
Fichiers `assets/dos/` · maquette `09-dos`.

## 7. Pions sur le plateau

> Remplacée : jeton rond avec l'illustration de la carte, trait au métal de la rareté, tranche blanche ou noire, ATK et PV en pastilles, sans mot-clé (`charte-2026-12/LISEZ-MOI.md`, `src/interface/jetons.ts`).

Jetons **ronds vus du dessus** (surtout pas des pièces d'échecs).
- **Bordure** : couleur de base de la divinité de la carte (partagée pour les hybrides).
- **Intérieur** : ivoire = joueur 1, ébène = joueur 2.
- **Centre** : icônes des mots-clés de l'unité, jamais l'icône de divinité. 1 = en grand, 2 = côte à côte, 3 = en triangle, 4 = en carré ; vide sans mot-clé. Encre `#2A2018` sur ivoire, parchemin `#E4D6B6` sur ébène.
- **Attaque** : médaillon de fer à 9 h. **PV** : médaillon rouge à 3 h.
- **Empereurs** : bordure dorée + couronne au centre. Seul le propriétaire voit une étoile en haut : pleine = vrai Empereur, creuse = leurre. L'adversaire ne voit pas d'étoile.
Fichiers `assets/pions/` · maquette `10-pions-et-mots-cles`.

## 8. Bâtiments sur le plateau

> Remplacée : plaque arrondie, 3 losanges de niveau au métal de la rareté sur le bord tourné vers l'adversaire, PV à droite (`charte-2026-12/LISEZ-MOI.md`, `src/interface/jetons.ts`).

Même format que les pions, en **carré aux coins arrondis**.
- Bordure = divinité ; intérieur ivoire (J1) / ébène (J2) ; icônes de mots-clés au centre, même disposition.
- **Niveau** : trois losanges sur le bord du haut, bronze = niveau atteint, clair = restant.
- **PV** : médaillon rouge à droite. Pas de médaillon à gauche.
Fichiers `assets/batiments/` · maquette `11-batiments`.

## 9. Icônes de mots-clés (12)

Pleines, une seule encre, grille 100 × 100 : Rapide (triple chevron), Riposte (épée + flèche de retour), Bouclier (écu), Camouflage (œil fermé), Vol (aile), Explosif (bombe), Double attaque (deux épées croisées), Scan (œil ouvert), Rayon X (œil rayonnant), Ancré (ancre), Blindé (plaque rivetée), Magnétique (aimant).
Deux versions par icône : `-encre` (pour l'ivoire) et `-clair` (pour l'ébène). Fichiers `assets/icones/mots-cles/`.

## 10. Plateau (M4 « dalles sombres gravées »)

> Remplacée : table d'encre au filet d'or, cases d'encre sans damier, zones de déploiement hachurées d'or, niches de bronze ; en 3D, la même table épaisse, éclairée (`plateauSvg` de `src/interface/dessin.ts`, `src/interface/plateau3d.ts`).

2D vu du dessus, **pas de 3D**, **pas d'alternance de cases** (on s'éloigne du damier).
- 64 dalles de pierre sombre, chacune de teinte et d'angle légèrement différents, joints noirs. Zones de déploiement un peu plus sombres côté adverse, un peu plus claires côté joueur.
- Gravures à l'or `#C9A96A` : courbes de relief, petites croix aux coins des cases, rose des vents (carte d'état-major).
- Zones de déploiement : 2 rangées de chaque côté, ligne dorée en pointillés.
- 8 niches sombres cerclées d'or derrière chaque camp, hors du plateau, pour les bâtiments.
- Cadre : pierre sombre, double filet, le second en or atténué.
Maquette `12-plateau-M4` · code de rendu `sources/m4.js`.

## 11. Interface de partie (16:9)

Épurée, **sans indicateur d'étapes du tour**.
- **Haut** : l'adversaire sur une ligne discrète (nom, or, faveurs, cimetière) ; dos de ses cartes en main dépassant du bord haut.
- **Centre** : le plateau, léger halo doré autour.
- **Gauche** : carte du pion/bâtiment sélectionné en grand ; dessous, les 3 dernières actions, discrètes.
- **Droite** : les 4 pioches avec leur nombre de cartes ; dessous, les 2 cimetières.
- **Bas** : main au centre ; or et faveurs à gauche ; à droite, déplacements restants (3 losanges), chrono, bouton « Fin du tour ».
- **Sélection** : anneau doré autour du pion ; cases de déplacement vertes, cases de portée rouges.

### Actifs et améliorations
1. Un pion qui peut encore utiliser son actif ce tour, ou un bâtiment encore améliorable, a un léger halo doré sur le plateau.
2. On le sélectionne : sa carte s'affiche en grand à gauche.
3. On clique sur l'icône Actif de la carte (« Activer » au survol) ou, pour un bâtiment, sur le niveau suivant de la bande des niveaux (« Améliorer » au survol).
4. Une fois utilisé : icône et texte grisés, mention « déjà utilisé ce tour », le halo disparaît jusqu'au tour suivant.

Maquettes `13-interface-de-partie`, `14-interface-activation`, `15-etats-activation`.

## 12. Menu principal (M3 « la table de jeu »)

- Fond : le plateau M4 en grand, incliné d'environ 8°, assombri par un voile noir plus dense vers les bords.
- Logo B2 en parchemin clair, centré en haut, filet doré avec losange, « game card » en italique dorée.
- Six plaques de pierre sombre bordées d'or, centrées : **Créer une partie, Rejoindre une partie, Bibliothèque des cartes, Règles du jeu, Options, Quitter**. Survol : plaque plus claire (`#4A4038`), texte et contour en or clair `#F4DD96`.
- Version discrète en bas à droite.
Maquette `16-menu-principal`.

## 13. Écrans secondaires

Même fond que le menu, titres soulignés d'un filet doré avec losange, panneaux et boutons en plaques de pierre bordées d'or (`#2E2925`, contour `#C9A96A` à 45 %, filet intérieur à 22 %). Le bouton principal est mis en avant (contour et texte or clair). Puces de choix : bronze quand actives, `#1A1714` sinon.

- **Créer une partie** (`17`) : code de partie en grand (6 caractères) + « Copier » ; joueurs (prêt / en attente) ; temps par tour (1 min, 2 min, 3 min, illimité) ; premier joueur au hasard ; « Lancer la partie » grisé tant que l'adversaire n'a pas rejoint.
- **Rejoindre une partie** (`18`) : six cases de saisie du code, casse indifférente, puis « Rejoindre ».
- **Fin de partie** (`19`) : Empereur vaincu barré, « Victoire » en grand, « Le véritable Empereur de … a été effacé. », trois chiffres (tours, pions éliminés, cartes jouées), boutons « Menu principal » et « Revanche ». Défaite : même modèle en teintes plus froides.
- **Bibliothèque des cartes** (`20`) : recherche en haut à droite (nom ou mot-clé) ; filtres combinables à gauche (divinité : 4 sceaux + « U » ; type ; rareté ; coût 0 à 6+ ; 12 mots-clés ; « Réinitialiser les filtres ») ; tri au-dessus de la grille (coût, nom, attaque, PV, rareté, divinité ; actif en bronze avec flèche d'ordre) ; nombre de cartes affichées à droite ; grille de 6 cartes par ligne avec défilement ; clic = carte en grand.
- **Règles du jeu** (`21`) : livret. Sommaire à gauche (1. But du jeu, 2. Mise en place, 3. Déroulement d'un tour, 4. Pioche et ressources, 5. Jouer des cartes, 6. Déplacer et attaquer, 7. Actifs et bâtiments, 8. Les Empereurs, 9. Mots-clés, 10. Glossaire), chapitre ouvert encadré d'or ; à droite une double page de parchemin, titre IM Fell English SC, texte EB Garamond, numéro de page. Le chapitre Mots-clés montre chaque icône dans un médaillon ivoire + nom + phrase. **Les textes de la maquette sont provisoires** : utiliser les règles exactes du jeu.
- **Options** (`22`) : Son (Musique, Effets sonores : curseurs bronze 0–100) ; Jeu (Confirmer avant « Fin du tour », Afficher les aides au survol : interrupteurs ; Vitesse des animations : Lente / Normale / Rapide) ; Affichage (Plein écran : interrupteur ; Langue : liste). Interrupteur actif bronze + pastille dorée, inactif sombre + pastille grise. Boutons « Retour » et « Enregistrer ».
