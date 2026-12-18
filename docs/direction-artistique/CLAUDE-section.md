## Direction artistique (validée — ne pas réinventer)

> Section d'origine de la charte « encre et parchemin ». Depuis le 17-18/12/2026, les cartes, les jetons et le plateau suivent `charte-2026-12/` : les règles « Pions », « Bâtiments », « Plateau » et « Cartes » ci-dessous sont remplacées ; celles qui font foi sont dans `CLAUDE.md`, section « Direction artistique ».

La direction artistique du jeu est figée dans `docs/direction-artistique/`. Toute modification visuelle doit la suivre.

- **Règles** : `docs/direction-artistique/CHARTE.md`. La lire avant tout travail sur l'interface, les cartes, les pions, le plateau ou les écrans.
- **Référence visuelle** : `docs/direction-artistique/maquettes/png/` (à regarder) et `maquettes/svg/` (positions, tailles et couleurs exactes). En cas de doute, la maquette fait foi.
- **Couleurs** : uniquement celles de `tokens/tokens.css` (ou `tokens.json`). Aucune couleur inventée, aucun néon, aucun violet ou bleu « par défaut ».
- **Polices** : uniquement IM Fell English SC (titres, noms, boutons, libellés) et EB Garamond (texte ; chiffres en 700 avec `font-feature-settings:'lnum'`). Charger `polices/polices.css`.
- **Éléments graphiques** : réutiliser les fichiers de `assets/` (SVG) ou `assets-png/` (PNG @3x) plutôt que de redessiner. Pour un élément paramétrable (carte, pion, bâtiment, sceau de coût, médaillon), reproduire la construction des fonctions de `sources/lib.js`, `sources/tok.js` et `sources/kw.js` : `card()`, `back()`, `JK()` (pion), `JB()` (bâtiment), `seal()`, `coin()`, `atkM()`, `pvM()`, `paBadge()`, `KW[...]`, `ICON[...]`.

### Règles qui ne se discutent pas
- Pions = jetons **ronds vus du dessus** : bordure à la couleur de la divinité, intérieur ivoire (joueur 1) ou ébène (joueur 2), icônes de mots-clés au centre, attaque à 9 h, PV à 3 h. Jamais de pièces d'échecs, jamais d'icône de divinité dans le pion.
- Bâtiments = même jeton en **carré arrondi**, niveau en 3 losanges en haut, PV à droite.
- Plateau M4 en **2D**, dalles de pierre sombre gravées d'or, **sans damier**.
- Interface de partie **sans indicateur d'étapes du tour**.
- Cartes : coût en colonne en haut à gauche (4 jetons max), attaque en bas à gauche (fer + épées), PV en bas à droite (rouge), pas de citation ni de numéro de collection.
- Actif utilisable = halo doré léger ; on l'active en cliquant l'icône Actif de la grande carte à gauche ; une fois utilisé, il est grisé (« déjà utilisé ce tour »).

### Méthode de travail
- Avancer écran par écran, dans l'ordre de `PROMPT-DEMARRAGE.md`.
- Après chaque écran : faire une capture et la comparer à la maquette correspondante ; corriger les écarts avant de passer à la suite.
- Ne pas toucher aux règles du jeu ni à la logique pendant la mise à jour graphique.
