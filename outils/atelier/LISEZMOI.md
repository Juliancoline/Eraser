# Atelier des cartes

Page à part, publiée hors du jeu comme artefact claude.ai, où Julian lit et modifie les cartes. Elle dessine chaque carte avec le code du jeu (`src/interface/carte.ts`, `style.css`) : tri, filtres, recherche, et une fiche où tous les champs de l'export se modifient, avec un aperçu « dans le jeu / modifiée ».

Les modifications ne touchent pas le jeu. Elles sont enregistrées dans la base de l'artefact, collection `modifs`, un document par carte :

```json
{ "id": "hera-zajaex-us", "nom": "Zajaex'us", "champs": { "cout_faveurs": { "hera": 3 } }, "avant": { "cout_faveurs": { "hera": 5 } }, "modifie_le": "2026-12-10T21:44:00.000Z" }
```

Une carte qui a un document porte l'étiquette « ✎ Modifiée ». « Revenir à la carte du jeu » supprime son document.

## Jetons

Les 5 jetons de `data/cartes/jetons.json` (Araignée, Goule, Engeance, Arbre-gardien, Milicien) sont aussi dans l'atelier : puce « Jeton » du filtre des catégories, ou recherche « jeton » / « token ». Ils sont dessinés comme sur le plateau (sans coût ni texte) et rangés après les cartes de leur deck. Leur fiche propose les champs d'un jeton : nom, deck, types, ATK, PV, déplacement, portée et « Invoqué par » (une carte par ligne, car des noms de cartes contiennent une virgule). Leur document dans `modifs` a la même forme que celui d'une carte, avec l'`id` du jeton (`jeton-goule`).

Le jeu lit, pour un jeton, son nom, ses statistiques et ses types. Les cartes désignent leur jeton par son `id` dans leurs traductions : renommer un jeton ne casse donc aucun effet, mais le texte des cartes qui le citent (et leur champ `invoque_par`) est à revoir ; `appliquer.ts` le signale.

## Construire et publier

```bash
npm run atelier
```

Construit `dist-atelier/` : `index.html`, `assets/`, et `cartes.json` (les cartes et les jetons de `data/cartes`, avec la largeur et les mots-clés lus dans `data/effets`). On publie ces fichiers sur l'artefact existant (slug noté dans `docs/feuille-de-route.md`), en mode `replace` pour retirer les anciens `assets/`.

## Reporter les modifications dans le jeu (quand Julian le demande)

1. Lire la collection `modifs` de l'artefact (outil `db_list`), et l'enregistrer en tableau `[{ id, champs }]` dans un fichier.
2. `node --experimental-strip-types outils/atelier/appliquer.ts modifs.json` : met à jour `data/cartes/*.json` (dont `jetons.json`), réécrit `data/toutes-les-cartes.csv` (qui ne contient pas les jetons), et liste les cartes dont l'effet a changé et les jetons renommés.
3. Pour chaque effet changé : revoir la traduction dans `data/effets/<deck>.json`, puis `node outils/verifier-effets.mjs --rapport` et `--empreintes` ; adapter ou compléter le test de la carte dans `tests/cartes/`.
4. `npm test`, `npm run suivi`, commit et push.
5. Reconstruire et republier l'atelier (`npm run atelier`), puis supprimer les documents `modifs` appliqués : les cartes perdent leur étiquette « Modifiée ».
6. Rappeler à Julian de reporter les changements dans son tableur, qui reste la source de vérité.
