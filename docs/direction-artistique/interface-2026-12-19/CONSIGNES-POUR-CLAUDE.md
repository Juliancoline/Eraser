# Consignes pour Claude : intégrer l'interface validée d'ERASER

Tu travailles dans le dépôt du jeu (`src/interface/`, TypeScript, rendu en chaînes HTML, voir `CLAUDE.md`). Eliot, qui fait la direction artistique et l'interface, a conçu et validé de nouveaux écrans sur une maquette. Ce dossier en est l'export. Ton travail : **les reproduire dans le vrai jeu, à l'identique**, branchés sur les vraies données (compte, collection, serveur, moteur). Les règles du jeu ne changent pas.

Lis d'abord `CLAUDE.md` du dépôt, puis `ECRANS.md` de ce dossier, puis regarde toutes les captures de `application/captures/`.

## 1. Les références, par ordre de confiance

1. **Les captures** (`application/captures/*.webp`, `application/menu/apercu-menu.webp`) montrent le résultat attendu. En cas de doute, elles font foi.
2. **`ECRANS.md`** donne les décisions écran par écran (« retenu » / « écarté »).
3. **La page du menu seule** (`application/menu/index.html`) : du HTML, du CSS et du JS lisibles, avec les mesures exactes du menu, des Options, de Jouer, des Règles, de la Boutique, de Mon compte, des quatre tables, de l'arrivée et de la fin de partie. Commence par elle pour comprendre la géométrie.
4. **La maquette jouable** (`maquette/`) : le client du jeu, auquel les écrans ont été ajoutés directement dans le bundle compilé. Elle sert à essayer les animations et les enchaînements. Son code remis en forme est dans `code-lisible/` (voir `code-lisible/INDEX.md`). Les noms sont minifiés : sers-t'en pour lire les valeurs (mesures, durées, courbes, textes), pas pour recopier la structure.
5. **`cartes/`** : la direction artistique des cartes et des jetons. Son `da.json` est identique, octet pour octet, à `docs/direction-artistique/charte-2026-12/da.json`. Les cartes et les jetons du jeu la suivent déjà depuis le 17/12/2026 : vérifie seulement qu'il ne reste pas d'écart avec les captures. Ne les refais pas.

## 2. Ce qu'il faut intégrer

Tout ce qui est hors du plateau, plus l'arrivée et la fin de partie :

| Écran | Capture | Où, dans le jeu (à confirmer en lisant le code) |
| --- | --- | --- |
| Menu principal | `application/menu/apercu-menu.webp` | `ecrans.ts` (`ecranMenu`), `ecrans.css` |
| Options en tiroir sur le menu | `options.webp` | `ecrans.ts`, `options.ts` |
| Mon compte (fiche plein écran, losange à l'initiale) | `compte.webp` | `compte.ts` |
| Jouer (quatre portes) | `jouer.webp` | `ecrans.ts` (`ecranJouer`) |
| Trouver un adversaire | `trouver.webp` | `mise-en-relation.ts` |
| Contre l'ordinateur | `ordinateur.webp` | `ordinateur.ts`, `choix-deck.ts` |
| Avec un ami (créer, rejoindre, salon) | `ami.webp` | `ecrans.ts`, `choix-deck.ts` |
| Jouer seul | `jouer-seul.webp` | `ecrans.ts`, `choix-deck.ts` |
| Règles | `regles.webp` | `livret.ts` |
| Boutique | `boutique.webp` | `boutique.ts` |
| Collection, filtres, decks, deck en construction | `collection*.webp` | `mes-decks.ts` |
| Collection, onglets Empereurs et Quêtes, carte en grand, Nouveau deck | `collection-empereurs.webp`, `collection-quetes.webp`, `collection-loupe.webp`, `collection-nouveau.webp` | `mes-decks.ts`, `zoom.ts`, loupe de `main.ts` |
| Arrivée sur le plateau (chargement) et retour au menu | `arrivee.webp` | nouvel écran, entre le choix et la partie (`main.ts`) |
| Victoire, défaite, partie nulle | `victoire.webp`, `defaite.webp` | `main.ts` (surcouche de fin) |

Le plateau en partie (`partie-3d.webp`, `jetons-*.webp`) est déjà dans le jeu : ces captures ne sont là que pour repère.

Les pop-up : le tiroir des Options, la fiche Mon compte, Nouveau deck (trois portes), la carte en grand de la Collection, la liste « n en cours » de chaque porte de Jouer, « Adversaire trouvé » avec son compte à rebours, la fin de partie. Les fenêtres que les captures ne montrent pas (choix de la divinité d'un paquet, confirmations, messages) prennent le même habit : encre, filet d'or, boutons légers (voir § 4).

## 3. Règle des Empereurs tirés au hasard (décision d'Eliot)

Partout où l'interface montre un Empereur **tiré au hasard**, le tirage se fait parmi **tous les Empereurs du jeu**, que le joueur les possède ou non. Chacun doit pouvoir sortir. Ne tire ni dans une liste fixe, ni dans la seule collection du joueur, ni dans les seuls decks de départ. Un nouveau joueur ne possède qu'un Empereur : le menu et les portes doivent quand même varier.

- **Menu principal** : à chaque ouverture, un Empereur du jeu, jamais deux fois de suite le même. Garde le dernier dans le navigateur. Son nom s'écrit en bas à gauche. Les Règles, Jouer et les Options gardent **le même** Empereur que le menu.
- **Jouer, portes II à IV** : trois autres Empereurs du jeu, tous différents, jamais celui du menu, en gris. Le tirage change à chaque nouvel Empereur du menu.
- **Les quatre tables** : l'image du centre est celle de la porte cliquée.
- Seulement des Empereurs qui ont une illustration (`illustrationDe(id)`).
- Ne sont **pas** tirés au hasard : l'Empereur d'un deck, celui du joueur sur l'écran d'arrivée et à la fin, et celui de l'adversaire (« ? » tant qu'il est caché).

Ces tirages ne servent qu'à l'affichage. Ils passent par `Math.random` dans le navigateur, jamais par le hasard du moteur.

## 4. Direction artistique (non négociable)

- Moderne, minimaliste. Encre (`#141311`, `#191817`, `#0D0B0A`) et **or seulement** (`#D3A96A`, sable `#F6D49B`). Pas d'argent, pas de gris décoratif, **pas de bouton en or métallisé**. Le rose `#E89186` sert seulement aux PV et aux pastilles de compte (paquets à ouvrir, deck incomplet).
- **La couture à 18°** (`skewX(-18.3deg)`, pente tan 18,3° = 0,3307) est la signature : plaques, panneaux, boutons, séparations et fils d'or la suivent.
- **ERASER** s'écrit toujours en entier (IM Fell English SC), avec « Game Card » dessous (Barlow Semi Condensed, capitales espacées). Pas de logo sur le menu.
- Polices : IM Fell English SC pour les titres et les noms, EB Garamond pour le texte, Barlow Semi Condensed en capitales espacées pour les libellés, les boutons et les chiffres.
- Boutons : fond d'encre, bord d'or, texte sable, losange d'or devant, flèche › au bout pour les actions principales.
- Rien collé aux bords. Pas de fond chargé ou tordu derrière un texte.
- Pièces d'or en haut à droite, et juste à leur droite le losange d'or à l'initiale du joueur, qui ouvre Mon compte, sur tous les écrans du menu.
- Unités : la scène du menu fait 1600 × 900 unités et couvre l'écran (`--p` = 1/1600 de sa largeur). L'arrivée et la fin utilisent `--q = min(100vw/1600, 100vh/900)` pour ne rien couper.

## 5. Animations

- Uniquement `transform` et `opacity`. Jamais d'animation de `left`, `width` ou de filtre sur un élément incliné.
- Chaque animation se joue **à l'envers** au retour.
- Ouverture d'une table : les autres portes s'effacent, puis l'image de la porte glisse au centre et s'élargit, puis les côtés apparaissent. Au retour : les côtés partent d'abord, puis l'image revient.
- Collection : le menu se fend le long de la couture, les deux moitiés filent de chaque côté.
- Arrivée : les deux moitiés se referment sur la couture (0,76 s), le fil d'or se remplit pendant le chargement, puis elles s'écartent sur le plateau. Retour au menu : la même chose à l'envers.
- Fin de partie : les deux Empereurs arrivent ternes ; le vainqueur reprend ses couleurs, le vaincu reste désaturé et s'assombrit. Pas de trait sur le vaincu. Puis la colonne de droite apparaît section par section.
- Respecte `prefers-reduced-motion` et l'option « Animations » du jeu : on passe alors directement à l'état final.
- Les durées et les courbes exactes sont dans `code-lisible/sources/*.css` et dans la page du menu.

## 6. Ce qui doit marcher en vrai (et n'était que simulé dans la maquette)

- `maquette/hors-ligne.js` remplace le serveur. **Ne le porte pas.**
- **Arrivée** : elle sert d'écran de chargement. Les moitiés restent fermées tant que la partie n'est pas prête : partie créée ou rejointe, et premier état reçu du serveur (ou moteur local prêt pour « Jouer seul »). Elles s'écartent ensuite, au moins 1,5 s après le début. Gauche : vous (pseudo, deck, Empereur du deck). Droite : l'adversaire.
- **Trouver un adversaire** : recherche (sablier, temps écoulé, Annuler), puis « Adversaire trouvé » avec le compte à rebours du serveur (`delai_depart`), puis l'arrivée. L'Empereur et le deck adverses restent cachés (« ? ») jusqu'à la fin de la partie, comme le fait déjà `vue.ts`.
- **Contre l'ordinateur** : « Ordinateur · niveau », et son deck, ou « Aléatoire ».
- **Avec un ami** : le créateur passe par le salon (code et lien). Celui qui rejoint arrive par l'écran d'arrivée.
- **Fin de partie** : l'écran s'affiche à la fin réelle d'une partie. Il montre les données réelles : tours affichés (`tourAffiche`), pions éliminés et cartes jouées (bilan existant), pièces d'or gagnées (`GET /api/boutique/gain`) ou la raison de « rien », et les noms des decks révélés. Revanche, Changer de deck et Menu principal gardent leur comportement actuel. « Voir le plateau » masque la surcouche. Dans la maquette, l'aperçu passait par le menu ☰ (« Aperçu : victoire / défaite ») : ne le garde pas dans le jeu, ou seulement en bac à sable.
- **Parties en cours** : pas de bandeau. Chaque porte de Jouer a une pilule « n en cours » qui déplie la liste des parties de ce type, avec « Reprendre » (`/api/parties`, partie locale du compte).
- Tout ce que la maquette écrivait en dur (pièces d'or, pseudo, nombre de paquets, avancement de la Collection) vient du compte.

## 7. Comment travailler

1. Avance écran par écran, dans cet ordre : menu principal et Options, Mon compte, Jouer, les quatre tables, arrivée et retour, fin de partie, Règles, Boutique, Collection.
2. Pour chaque écran, mesure sur la page du menu ou dans la maquette, puis code-le dans les modules existants de `src/interface/` (rendu partiel de `morph.ts`, clés d'animation d'entrée dans `ENTREES` de `main.ts`, retour par `retourCoin`).
3. Vérifie avec Playwright, comme le dépôt le fait déjà : une capture de ton écran à côté de la capture de référence, à 1600×900, puis à 1280×800, 1366×768, 1440×900, 1920×1080 et 1920×1200. Pour chaque animation, prends des images à intervalles et vérifie l'aller et le retour.
4. `npm run verifier` doit passer. Ajoute des tests pour la logique, au moins pour le tirage des Empereurs (tous les Empereurs du jeu, jamais deux fois de suite, portes sans celui du menu et toutes différentes).
5. Mets à jour `CLAUDE.md`, sections « Interface » et « Direction artistique », en suivant le style du fichier.
6. Pose des questions plutôt que d'inventer : si une donnée n'entre pas dans un écran, ou si un écran n'a pas de capture, signale-le.

## 8. Point connu

Dans une fenêtre en 16:10 ou plus étroite, la scène du menu de la maquette coupe un peu ses bords (elle couvre l'écran jusqu'à 112 % de sa largeur). Dans le jeu, garde la scène entière visible à toutes les tailles listées, sans déformer la couture.
