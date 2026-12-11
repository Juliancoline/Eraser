# Message à donner à Claude Code

Copier le texte ci-dessous dans Claude Code, ouvert à la racine du dépôt du jeu.

---

Applique au jeu la nouvelle direction artistique, rangée dans `docs/direction-artistique/`.

Commence par lire `docs/direction-artistique/CHARTE.md` et la section « Direction artistique » du `CLAUDE.md`. Regarde ensuite les maquettes de `maquettes/png/`. Fais-moi un état des lieux : quels fichiers du jeu gèrent les cartes, les pions, le plateau, l'interface de partie et les menus, et ce qu'il faut changer dans chacun. Attends mon accord avant de modifier quoi que ce soit.

Ensuite, procède étape par étape. Après chaque étape, montre-moi une capture à côté de la maquette correspondante et attends ma validation avant de passer à la suivante :

1. **Fondations** : charger les polices (`polices/polices.css`) et les couleurs (`tokens/tokens.css`) ; copier les `assets/` utiles dans le projet.
2. **Cartes** (maquettes 05 à 08) : cadre, cartouche du nom, type, gemme de rareté, colonne de coûts, grilles de déplacement et de portée (avec les flèches au-delà de 3 cases et la portée minimale), médaillons d'attaque et de PV, icônes Passif/Actif, réduction automatique du texte. Les trois modèles : pion, sort, bâtiment. Les cas hybride, triple et universelle.
3. **Dos de cartes** (maquette 09).
4. **Pions et bâtiments sur le plateau** (maquettes 10 et 11), Empereurs compris : étoile pleine ou creuse visible seulement par leur propriétaire.
5. **Plateau M4** (maquette 12).
6. **Interface de partie** (maquettes 13 à 15) : disposition, sélection (anneau doré, cases vertes et rouges), halos des actifs disponibles, activation depuis la grande carte de gauche, amélioration des bâtiments, état « déjà utilisé ce tour ».
7. **Menu principal** (maquette 16).
8. **Écrans** : créer une partie, rejoindre une partie, fin de partie (victoire et défaite), bibliothèque des cartes avec recherche, filtres et tris, règles du jeu, options (maquettes 17 à 22).

Contraintes :
- Ne change pas les règles ni la logique du jeu : seulement l'apparence.
- Utilise uniquement les couleurs et les polices de la charte. Réutilise les fichiers de `assets/` au lieu de redessiner.
- Les illustrations des cartes restent des emplacements provisoires (aplat à la couleur de la divinité) tant que je ne fournis pas d'images.
- Si une donnée du jeu n'entre pas dans la maquette (nom très long, plus de 4 coûts, texte trop long), signale-le-moi plutôt que d'improviser.
