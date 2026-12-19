# ERASER · Interface validée par Eliot (19/12/2026)

> **Dans le dépôt** (19/12/2026) : ces écrans sont intégrés au jeu (voir `CLAUDE.md`, « Écrans hors partie »). Seuls sont gardés ici le cahier des écrans (`ECRANS.md`), la consigne (`CONSIGNES-POUR-CLAUDE.md`), les captures de référence et la page du menu seule (`application/`, sans les polices ni les illustrations de la maquette, qui viennent du jeu). La maquette compilée, son code remis en forme et le dossier des cartes (son `da.json` est celui de `../charte-2026-12/`, que les cartes suivent déjà) ne sont pas copiés.

Ce dossier contient tout ce qu'Eliot a validé pour l'interface : les cartes, le menu principal et ses écrans, les pop-up, l'arrivée sur le plateau, la victoire et la défaite. Il sert à ce que Claude l'intègre dans le dépôt `eraser`.

## Comment s'en servir

1. Dézippe le dossier à la racine du dépôt, par exemple dans `docs/direction-artistique/interface-2026-12-19/`.
2. Ouvre une session Claude Code sur le dépôt et écris-lui :

   > Lis `docs/direction-artistique/interface-2026-12-19/CONSIGNES-POUR-CLAUDE.md` et applique-le.

3. Claude fait le reste. Le fichier `CONSIGNES-POUR-CLAUDE.md` lui dit quoi faire, dans quel ordre et comment vérifier son travail.

## Voir les écrans avant de coder

- **En ligne** : la maquette jouable et la page de direction artistique sont sur https://claude.ai/artifact/429F9nu7gRPBcNBF9CwMc5.
- **En local** : il faut d'abord copier les illustrations du jeu dans la maquette. La maquette elle-même ne les contient pas, pour garder le fichier léger.

  ```
  cp src/interface/public/illustrations/*.webp <ce-dossier>/maquette/illustrations/
  cd <ce-dossier> && python3 -m http.server 8000
  ```

  Ensuite, ouvre ces deux pages :
  - http://localhost:8000/maquette/ pour la maquette jouable : le jeu, avec le nouveau menu et tous les écrans.
  - http://localhost:8000/application/menu/ pour la page du menu seule.

## Contenu

| Dossier | Ce que c'est |
| --- | --- |
| `CONSIGNES-POUR-CLAUDE.md` | La consigne de travail pour Claude. |
| `ECRANS.md` | Le cahier des écrans : ce qui est retenu, ce qui est écarté, et les captures qui correspondent. |
| `application/captures/` | Une capture par écran : c'est le résultat attendu. |
| `application/menu/index.html` | La page du menu seule. Son code est lisible : menu, Options, Jouer, Règles, Boutique, Mon compte, les quatre tables, l'arrivée et la fin de partie. |
| `maquette/` | La maquette jouable : le client du jeu, auquel ont été ajoutés les nouveaux écrans. Elle tourne sans serveur. |
| `code-lisible/` | Le code de la maquette remis en forme, les sources lisibles des ajouts, et un index (`INDEX.md`). |
| `commun/` | Les polices utilisées par la page du menu. |
| `cartes/` | La direction artistique des cartes et des jetons : couleurs, métaux, typographie, et le code de référence du dessin. |
