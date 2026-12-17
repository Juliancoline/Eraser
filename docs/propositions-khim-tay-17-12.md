# Retouches proposées pour Khim Tay (17/12/2026)

Demande de Julian du 17/12/2026 : « Propose des retouches ». La question venait du grand tournoi qui a suivi le report de l'atelier du 17/12/2026. Les trois decks de départ Khim Tay y étaient en bas du classement : La Toile de Khim Tay 28 %, La Crypte éternelle 23 %, Les Yeux du Val'Helm 36 %.

Ce document ne change rien au jeu : ce sont des propositions. Si Julian les retient, il les saisit dans l'atelier. La règle du 16/12/2026 au soir s'applique : un deck de départ ne perd pas une carte pour équilibrer la méta. Les retouches portent donc sur les cartes, jamais sur les listes des decks.

## Ce que Julian a retenu (second report de l'atelier, 17/12/2026)

- Jeton Araignée à 2 ATK et 2 PV : retenu tel quel.
- Bourreau et Tueur à gages : 3 faveurs (et non 2) et 4 ATK / 3 PV.
- Fossoyeur du Val'Naär : 2 cartes au lieu de 5, retenu.
- Crypte de la Cité Éternelle : autre solution que celle proposée. Elle n'a plus d'actif de résurrection ; elle donne +2 ATK, +2 PV et +1 déplacement à chaque pion ressuscité qui arrive.
- Non retenus : la Tombe reste aléatoire, l'Empereur Khim Tay reste à 6 PV.

Grand tournoi des quatorze decks après ce report (630 parties, `docs/simulations-decks.md`) : La Toile de Khim Tay 49 % (28 % avant), La Crypte éternelle 32 % (23 %), Les Yeux du Val'Helm 35 % (36 %). La Toile rejoint le milieu du classement ; la Crypte remonte mais reste en bas, avec La Peste rouge.

## Méthode

Chaque retouche a été essayée seule dans une copie du dépôt, sans toucher aux données du jeu.

- Le deck concerné joue ses 14 affiches (les 13 autres decks de départ et son miroir), 10 parties par affiche, soit 140 parties.
- Réglages : graine 1, règles du mode Beta test, styles d'IA selon le deck, parties jouées jusqu'au bout (`npm run tournoi -- 10 1 --deck <deck> --beta --styles --sans-limite`).
- Incertitude : environ ±8 points par mesure. Un écart de moins de 8 points entre deux variantes ne prouve rien.
- La référence (« base ») est rejouée dans les mêmes conditions. Elle diffère du grand tournoi (630 parties, autres tirages) : c'est l'écart avec la base qui compte.

## Résultats

| Deck | Variante | Victoires | Écart |
| --- | --- | --- | --- |
| La Toile de Khim Tay | base | 23 % (30-100) | — |
| | Dirakäs à 8 PV (au lieu de 5) | 25 % (32-98) | +2, non significatif |
| | **jeton Araignée à 2 PV (au lieu de 1)** | **46 % (60-70)** | **+23** |
| La Crypte éternelle | base | 33 % (43-87) | — |
| | Empereur Khim Tay à 8 PV (au lieu de 6) | 35 % (45-85) | +2 |
| | moteur du cimetière (voir plus bas) | 37 % (48-82) | +4 |
| | Bourreau et Tueur à gages à 2 faveurs et 3 PV | 38 % (49-81) | +5 |
| | Khim Tay à 8 PV + moteur | 39 % (51-79) | +6 |
| | **les trois ensemble** | **44 % (57-73)** | **+11** |
| Les Yeux du Val'Helm | base | 48 % (62-68) | — |
| | Naäs à 6 PV (au lieu de 3) | 51 % (66-64) | +3, non significatif |
| | Sœur sombre à 3 faveurs, Tour des corbeaux à 4 | 51 % (66-64) | +3, non significatif |

Le « moteur du cimetière » réunit trois changements :

- le Fossoyeur du Val'Naär défausse 2 cartes de votre deck au lieu de 5 ;
- la Tombe ressuscite le pion Khim Tay de votre choix au lieu d'un pion aléatoire ;
- la Crypte de la Cité Éternelle ressuscite le pion de votre choix au lieu d'un pion aléatoire.

## Propositions

### 1. La Toile de Khim Tay : jeton Araignée à 2 ATK et 2 PV (recommandé)

C'est la retouche la plus nette : de 23 % à 46 %, la Toile passe au milieu du classement. Avec 1 PV, une Araignée meurt de n'importe quel coup, y compris du dégât d'une case infectée ou d'une fatigue. Avec 2 PV, elle survit à un Archer, qui a 2 ATK, ou à un éclat d'Explosif.

- Seule la Toile parmi les decks de départ invoque des Araignées. Dans les autres decks de départ, la retouche ne change donc rien.
- Les cartes qui invoquent des Araignées (Mage de la Mort, Lila, Mère pondeuse, Le passage d'Ornuk…) deviennent plus fortes dans un deck construit. Ce sont des jetons à 2/2 pour leur coût, ce qui reste dans la norme (un Milicien est à 3/3).
- Renforcer Dirakäs ne sert presque à rien : le deck ne perd pas parce que son Empereur meurt trop vite, mais parce que ses Araignées ne tiennent pas le plateau.

### 2. La Crypte éternelle : trois petites retouches ensemble

Aucune retouche seule ne suffit : chacune n'apporte que 2 à 5 points. Les trois ensemble donnent +11, de 33 à 44 %.

1. **Bourreau et Tueur à gages : 2 faveurs Khim Tay et 4 ATK / 3 PV** (aujourd'hui 4 faveurs, 4/2). Le Soldat des cendres, du même deck, est un 4/3 à effet pour 1 faveur : à 4 faveurs pour un 4/2, ces deux pions coûtent trop cher pour ce qu'ils font.
2. **Le moteur du cimetière** :
   - le Fossoyeur défausse 2 cartes au lieu de 5. Avec la fatigue croissante, 5 cartes par actif vident le deck trop vite ;
   - la Tombe et la Crypte de la Cité Éternelle ressuscitent le pion de votre choix. Tiré au hasard, le pion ressuscité est souvent un Archer du Val'Helm à 2/1 plutôt qu'Amon Akar ou un Spectre du Väal.

   Texte proposé pour la Tombe : « Au début de votre prochain tour, s'élimine puis ressuscite sur sa case un pion Khim Tay de votre cimetière. »
3. **Empereur Khim Tay à 8 PV** (aujourd'hui 6), comme les Empereurs des decks du haut du classement : Filitus, Mazmur, Renanda et Héra ont tous 8 PV.

Les cartes du moteur du cimetière sont celles qui gagnaient le moins au grand tournoi : Crypte de la Cité Éternelle 17 %, Spectre du Väal 20 %, Saa Vie 22 %.

### 3. Les Yeux du Val'Helm : rien pour l'instant

Dans ce banc, le deck est déjà à 48 %. Le 36 % du grand tournoi venait en partie des tirages. Ni plus de PV à Naäs ni des tireurs moins chers ne changent nettement le résultat.

Deck à revoir après les deux premières retouches, qui le rendront un peu plus difficile à jouer. Constat qui reste : l'IA ne joue jamais Vérité, et sous-joue sans doute ce deck.

## Cartes que l'IA ne joue jamais

Terres des nuits Éternelles, Pris dans la toile et Vérité ne sont jamais jouées par l'IA. Ces mesures ne disent donc rien de ces trois cartes : leur valeur se jugera avec de vrais joueurs.
