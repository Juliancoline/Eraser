# Paquet direction artistique — ERASER game card

> Depuis le 17-18/12/2026, les cartes, les jetons et le plateau (2D et 3D) suivent la charte de décembre 2026, dans `charte-2026-12/` ; ce paquet reste la référence du reste de l'interface (voir l'avertissement en tête de `CHARTE.md`).

Ce dossier contient toute la direction artistique validée du jeu, prête à être appliquée par Claude Code.

## Installation

1. Copier le dossier `ERASER-DA/` à la racine du dépôt du jeu, sous le nom `docs/direction-artistique/` (ou un autre nom : il suffit d'adapter les chemins dans `CLAUDE-section.md`).
2. Coller le contenu de `CLAUDE-section.md` à la fin du `CLAUDE.md` du dépôt (le créer s'il n'existe pas).
3. Ouvrir Claude Code dans le dépôt et lui donner le texte de `PROMPT-DEMARRAGE.md`.

## Contenu

| Dossier / fichier | Contenu |
|---|---|
| `CHARTE.md` | toutes les règles validées, section par section, avec renvoi aux maquettes |
| `CLAUDE-section.md` | consignes permanentes à ajouter au `CLAUDE.md` du dépôt |
| `PROMPT-DEMARRAGE.md` | le message à donner à Claude Code pour lancer la mise à jour, étape par étape |
| `maquettes/png/` | les 22 maquettes validées, numérotées dans l'ordre de la charte |
| `maquettes/svg/` | les mêmes maquettes en vectoriel (positions, tailles et couleurs exactes) |
| `assets/` | les éléments isolés en SVG : logo, icônes de divinités, 12 mots-clés (encre et clair), passif/actif, raretés, sceaux, pièce, attaque, PV, 8 cartes d'exemple, 5 dos, pions, bâtiments |
| `assets-png/` | les mêmes éléments en PNG @3x, fond transparent |
| `tokens/` | couleurs, dégradés et polices en variables CSS (`tokens.css`) et en JSON |
| `polices/` | IM Fell English SC et EB Garamond (woff2, licence OFL) + `polices.css` |
| `sources/` | le code JavaScript qui a dessiné les maquettes (fonctions SVG : cartes, pions, icônes, plateau, écrans). C'est une référence de dessin, pas du code de production |

## Maquettes

01 logo · 02 palette · 03 typographies · 04 icônes des divinités · 05 éléments de carte · 06 passif/actif · 07 modèles de cartes · 08 cas particuliers · 09 dos · 10 pions et mots-clés · 11 bâtiments · 12 plateau M4 · 13 interface de partie · 14 interface (activation) · 15 états d'activation · 16 menu principal · 17 créer une partie · 18 rejoindre une partie · 19 fin de partie · 20 bibliothèque des cartes · 21 règles du jeu · 22 options

## À savoir

- Les SVG utilisent les polices par leur nom (`IM Fell English SC`, `EB Garamond`) : elles doivent être chargées par le jeu (`polices/polices.css`) pour que le texte s'affiche correctement.
- Les illustrations des cartes sont des aplats provisoires : seuls le cadre et la mise en page sont validés.
- Les textes d'exemple (cartes, définitions de mots-clés dans les règles) sont provisoires : ce sont les règles et les données du jeu qui font foi.
