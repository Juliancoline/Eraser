# Méta du 29/12/2026 : le tournoi complet avec la nouvelle IA

Demande de Julian : « Oui, refais le tournoi complet avec la nouvelle IA ». Mêmes decks, mêmes cartes et mêmes tirages que le 23/12/2026 (`docs/meta-23-12.md`) : seule l'IA a changé, elle ménage maintenant son deck (`docs/meta-29-12.md`). Rien n'a été changé dans les cartes, les règles ni les decks. Le rapport complet est `docs/simulations-decks.md`.

## En bref

1. **Les Jardins de Slaviri restent premiers** (75 %), mais ils ont un vrai rival : Le Bosquet sacré, passé de la 15e à la 2e place (40 → 67 %), les bat 63 fois sur 100.
2. **L'Aube d'Eraserias n'est plus un deck perdant** (27 → 50 %). Les trois decks de départ faibles sont La Toile de Khim Tay et Les Pirates de la Baie (33 %) et surtout La Peste rouge (17 %).
3. **Les anciennes listes de L'Aube et de La Couronne d'épines restent meilleures** que celles du 20/12/2026, de 12 et 15 points.
4. **La fatigue ne finit plus que les parties longues** : 22 % des fins de partie (28 % avant), 4 sur 305 avant le 25e tour.
5. **Une boucle trouvée** : l'actif de Slaviri redonne Bouclier à un Empereur à chaque tour, et ce Bouclier annule la fatigue. Une partie s'est bloquée ainsi.

## Méthode

- Les 22 decks de `data/decks-depart.json`, toutes les affiches et les miroirs, 30 parties chacune : 7 590 parties, 630 par deck hors miroirs. Graines 61, 62 et 63, styles des decks, parties jusqu'au bout.
- Commandes : `npm run tournoi -- 10 61 --styles --sans-limite --brut final-61.json`, de même avec 62 et 63, puis `npm run tournoi -- --lire final-61.json,final-62.json,final-63.json --styles --sans-limite --rapport`.
- Incertitude : environ 4 points sur le total d'un deck, environ 18 sur une affiche. Un écart avec le 23/12/2026 de moins de 5 points n'est pas sûr.
- À part : 462 parties du tournoi rejouées à l'identique pour noter le coup fatal (les mêmes affiches que le 23/12/2026), trois variantes de decks (168 parties chacune, environ 8 points) et 336 parties pour comparer l'ancienne et la nouvelle IA avec Le Sabbat de sang et La Crypte éternelle.

## Classement

« Entre decks de départ » ne compte que les cinq autres decks de départ.

| Rang | Deck | Victoires | 23/12/2026 (rang) | Écart | Tours par joueur | Entre decks de départ |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Les Jardins de Slaviri | 75 % | 79 % (1er) | −4 | 21,8 | — |
| 2 | Le Bosquet sacré | 67 % | 40 % (15e) | +27 | 25,1 | — |
| 3 | La Légion dorée | 66 % | 67 % (2e) | −1 | 24,5 | — |
| 4 | L'Atelier Desäng | 64 % | 66 % (3e) | −2 | 14,3 | — |
| 5 | Les Naufrageurs | 60 % | 65 % (4e) | −5 | 17,2 | — |
| 6 | La Nuée écarlate | 57 % | 65 % (5e) | −8 | 19,9 | — |
| 7 | Le Pacte de chair | 56 % | 46 % (14e) | +10 | 20,8 | — |
| 8 | L'Essaim de la nuit **(départ)** | 54 % | 55 % (9e) | −1 | 18,0 | 67 % |
| 9 | La Garde des Hommes **(départ)** | 54 % | 51 % (12e) | +3 | 22,4 | 69 % |
| 10 | La Compagnie franche | 53 % | 54 % (10e) | −1 | 20,2 | — |
| 11 | La Crypte éternelle | 52 % | 63 % (6e) | −11 | 22,8 | — |
| 12 | Les Yeux du Val'Helm | 51 % | 52 % (11e) | −1 | 17,4 | — |
| 13 | L'Aube d'Eraserias **(départ)** | 50 % | 27 % (21e) | +23 | 28,7 | 57 % |
| 14 | L'Arsenal | 50 % | 56 % (8e) | −6 | 20,9 | — |
| 15 | La Couronne d'épines | 46 % | 49 % (13e) | −3 | 17,8 | — |
| 16 | Le Sabbat de sang | 46 % | 58 % (7e) | −12 | 16,3 | — |
| 17 | La Brume des contrebandiers | 41 % | 35 % (19e) | +6 | 19,2 | — |
| 18 | Le Conclave des voiles | 39 % | 38 % (17e) | +1 | 20,7 | — |
| 19 | La Batterie de la Baie | 35 % | 38 % (16e) | −3 | 18,7 | — |
| 20 | Les Pirates de la Baie **(départ)** | 33 % | 38 % (18e) | −5 | 17,4 | 43 % |
| 21 | La Toile de Khim Tay **(départ)** | 33 % | 34 % (20e) | −1 | 17,9 | 43 % |
| 22 | La Peste rouge **(départ)** | 17 % | 23 % (22e) | −6 | 16,4 | 20 % |

- Premier joueur : 51 % (48 % dans les miroirs). Aucun avantage à commencer.
- Affiches : 54 sur 231 sont très déséquilibrées (80 % ou plus pour un camp ; 66 avant), 86 sont serrées (de 40 à 60 % ; 75 avant).

## Détail par affiche

Pourcentage de victoires du deck de la ligne contre le deck de la colonne (30 parties par case). Decks rangés par classement. Une case à 60 % n'est pas un avantage sûr ; une case à 80 % ou plus, ou à 20 % ou moins, en est un.

| Deck \ contre | Jardins | Bosquet | Légion | Atelier | Naufrageurs | Nuée | Pacte | Essaim | Garde | Compagnie | Crypte | Yeux | Aube | Arsenal | Couronne | Sabbat | Brume | Conclave | Batterie | Pirates | Toile | Peste |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Jardins | — | 37 | 80 | 57 | 63 | 83 | 83 | 83 | 80 | 87 | 73 | 73 | 67 | 77 | 87 | 70 | 77 | 70 | 77 | 73 | 83 | 97 |
| Bosquet | 63 | — | 77 | 37 | 40 | 40 | 47 | 33 | 77 | 70 | 77 | 63 | 83 | 73 | 83 | 83 | 70 | 93 | 57 | 67 | 83 | 87 |
| Légion | 20 | 23 | — | 53 | 67 | 50 | 63 | 80 | 67 | 60 | 60 | 47 | 50 | 47 | 83 | 87 | 87 | 80 | 90 | 83 | 87 | 93 |
| Atelier | 43 | 63 | 47 | — | 43 | 63 | 77 | 73 | 47 | 63 | 57 | 77 | 83 | 70 | 30 | 47 | 50 | 70 | 80 | 67 | 90 | 97 |
| Naufrageurs | 37 | 60 | 33 | 57 | — | 53 | 50 | 30 | 43 | 63 | 63 | 60 | 60 | 60 | 57 | 60 | 63 | 60 | 90 | 83 | 87 | 90 |
| Nuée | 17 | 60 | 50 | 37 | 47 | — | 67 | 60 | 73 | 37 | 53 | 50 | 60 | 37 | 57 | 57 | 60 | 40 | 93 | 77 | 73 | 97 |
| Pacte | 17 | 53 | 37 | 23 | 50 | 33 | — | 50 | 67 | 37 | 43 | 57 | 40 | 83 | 53 | 67 | 73 | 80 | 87 | 67 | 60 | 97 |
| Essaim | 17 | 67 | 20 | 27 | 70 | 40 | 50 | — | 47 | 33 | 57 | 43 | 53 | 57 | 50 | 67 | 77 | 73 | 60 | 83 | 60 | 93 |
| Garde | 20 | 23 | 33 | 53 | 57 | 27 | 33 | 53 | — | 30 | 27 | 53 | 27 | 43 | 73 | 90 | 90 | 60 | 77 | 83 | 83 | 97 |
| Compagnie | 13 | 30 | 40 | 37 | 37 | 63 | 63 | 67 | 70 | — | 70 | 40 | 47 | 37 | 67 | 70 | 50 | 53 | 50 | 67 | 63 | 73 |
| Crypte | 27 | 23 | 40 | 43 | 37 | 47 | 57 | 43 | 73 | 30 | — | 60 | 37 | 37 | 73 | 63 | 47 | 73 | 63 | 63 | 63 | 90 |
| Yeux | 27 | 37 | 53 | 23 | 40 | 50 | 43 | 57 | 47 | 60 | 40 | — | 30 | 53 | 43 | 40 | 50 | 73 | 90 | 60 | 67 | 80 |
| Aube | 33 | 17 | 50 | 17 | 40 | 40 | 60 | 47 | 73 | 53 | 63 | 70 | — | 43 | 60 | 60 | 73 | 60 | 33 | 30 | 57 | 80 |
| Arsenal | 23 | 27 | 53 | 30 | 40 | 63 | 17 | 43 | 57 | 63 | 63 | 47 | 57 | — | 43 | 43 | 70 | 63 | 57 | 60 | 73 | 60 |
| Couronne | 13 | 17 | 17 | 70 | 43 | 43 | 47 | 50 | 27 | 33 | 27 | 57 | 40 | 57 | — | 50 | 53 | 53 | 57 | 80 | 57 | 83 |
| Sabbat | 30 | 17 | 13 | 53 | 40 | 43 | 33 | 33 | 10 | 30 | 37 | 60 | 40 | 57 | 50 | — | 63 | 40 | 73 | 80 | 73 | 80 |
| Brume | 23 | 30 | 13 | 50 | 37 | 40 | 27 | 23 | 10 | 50 | 53 | 50 | 27 | 30 | 47 | 37 | — | 57 | 53 | 80 | 63 | 70 |
| Conclave | 30 | 7 | 20 | 30 | 40 | 60 | 20 | 27 | 40 | 47 | 27 | 27 | 40 | 37 | 47 | 60 | 43 | — | 60 | 53 | 37 | 73 |
| Batterie | 23 | 43 | 10 | 20 | 10 | 7 | 13 | 40 | 23 | 50 | 37 | 10 | 67 | 43 | 43 | 27 | 47 | 40 | — | 57 | 63 | 70 |
| Pirates | 27 | 33 | 17 | 33 | 17 | 23 | 33 | 17 | 17 | 33 | 37 | 40 | 70 | 40 | 20 | 20 | 20 | 47 | 43 | — | 57 | 57 |
| Toile | 17 | 17 | 13 | 10 | 13 | 27 | 40 | 40 | 17 | 37 | 37 | 33 | 43 | 27 | 43 | 27 | 37 | 63 | 37 | 43 | — | 73 |
| Peste | 3 | 13 | 7 | 3 | 10 | 3 | 3 | 7 | 3 | 27 | 10 | 20 | 20 | 40 | 17 | 20 | 30 | 27 | 30 | 43 | 27 | — |

### Meilleures et pires affiches de chaque deck

| Deck | Victoires | Bat le plus souvent | Perd le plus souvent |
| --- | --- | --- | --- |
| Les Jardins de Slaviri | 75 % | La Peste rouge (97 %), La Couronne d'épines (87 %), La Compagnie franche (87 %) | Le Bosquet sacré (37 %), L'Atelier Desäng (57 %), Les Naufrageurs (63 %) |
| Le Bosquet sacré | 67 % | Le Conclave des voiles (93 %), La Peste rouge (87 %), La Toile de Khim Tay (83 %) | L'Essaim de la nuit (33 %), L'Atelier Desäng (37 %), Les Naufrageurs (40 %) |
| La Légion dorée | 66 % | La Peste rouge (93 %), La Batterie de la Baie (90 %), La Toile de Khim Tay (87 %) | Les Jardins de Slaviri (20 %), Le Bosquet sacré (23 %), L'Arsenal (47 %) |
| L'Atelier Desäng | 64 % | La Peste rouge (97 %), La Toile de Khim Tay (90 %), L'Aube d'Eraserias (83 %) | La Couronne d'épines (30 %), Les Naufrageurs (43 %), Les Jardins de Slaviri (43 %) |
| Les Naufrageurs | 60 % | La Peste rouge (90 %), La Batterie de la Baie (90 %), La Toile de Khim Tay (87 %) | L'Essaim de la nuit (30 %), La Légion dorée (33 %), Les Jardins de Slaviri (37 %) |
| La Nuée écarlate | 57 % | La Peste rouge (97 %), La Batterie de la Baie (93 %), Les Pirates de la Baie (77 %) | Les Jardins de Slaviri (17 %), La Compagnie franche (37 %), L'Arsenal (37 %) |
| Le Pacte de chair | 56 % | La Peste rouge (97 %), La Batterie de la Baie (87 %), L'Arsenal (83 %) | Les Jardins de Slaviri (17 %), L'Atelier Desäng (23 %), La Nuée écarlate (33 %) |
| L'Essaim de la nuit | 54 % | La Peste rouge (93 %), Les Pirates de la Baie (83 %), La Brume des contrebandiers (77 %) | Les Jardins de Slaviri (17 %), La Légion dorée (20 %), L'Atelier Desäng (27 %) |
| La Garde des Hommes | 54 % | La Peste rouge (97 %), La Brume des contrebandiers (90 %), Le Sabbat de sang (90 %) | Les Jardins de Slaviri (20 %), Le Bosquet sacré (23 %), La Nuée écarlate (27 %) |
| La Compagnie franche | 53 % | La Peste rouge (73 %), La Garde des Hommes (70 %), La Crypte éternelle (70 %) | Les Jardins de Slaviri (13 %), Le Bosquet sacré (30 %), Les Naufrageurs (37 %) |
| La Crypte éternelle | 52 % | La Peste rouge (90 %), La Garde des Hommes (73 %), La Couronne d'épines (73 %) | Le Bosquet sacré (23 %), Les Jardins de Slaviri (27 %), La Compagnie franche (30 %) |
| Les Yeux du Val'Helm | 51 % | La Batterie de la Baie (90 %), La Peste rouge (80 %), Le Conclave des voiles (73 %) | L'Atelier Desäng (23 %), Les Jardins de Slaviri (27 %), L'Aube d'Eraserias (30 %) |
| L'Aube d'Eraserias | 50 % | La Peste rouge (80 %), La Garde des Hommes (73 %), La Brume des contrebandiers (73 %) | L'Atelier Desäng (17 %), Le Bosquet sacré (17 %), Les Pirates de la Baie (30 %) |
| L'Arsenal | 50 % | La Toile de Khim Tay (73 %), La Brume des contrebandiers (70 %), La Crypte éternelle (63 %) | Le Pacte de chair (17 %), Les Jardins de Slaviri (23 %), Le Bosquet sacré (27 %) |
| La Couronne d'épines | 46 % | La Peste rouge (83 %), Les Pirates de la Baie (80 %), L'Atelier Desäng (70 %) | Les Jardins de Slaviri (13 %), La Légion dorée (17 %), Le Bosquet sacré (17 %) |
| Le Sabbat de sang | 46 % | La Peste rouge (80 %), Les Pirates de la Baie (80 %), La Toile de Khim Tay (73 %) | La Garde des Hommes (10 %), La Légion dorée (13 %), Le Bosquet sacré (17 %) |
| La Brume des contrebandiers | 41 % | Les Pirates de la Baie (80 %), La Peste rouge (70 %), La Toile de Khim Tay (63 %) | La Garde des Hommes (10 %), La Légion dorée (13 %), Les Jardins de Slaviri (23 %) |
| Le Conclave des voiles | 39 % | La Peste rouge (73 %), La Batterie de la Baie (60 %), La Nuée écarlate (60 %) | Le Bosquet sacré (7 %), La Légion dorée (20 %), Le Pacte de chair (20 %) |
| La Batterie de la Baie | 35 % | La Peste rouge (70 %), L'Aube d'Eraserias (67 %), La Toile de Khim Tay (63 %) | La Nuée écarlate (7 %), Les Naufrageurs (10 %), La Légion dorée (10 %) |
| Les Pirates de la Baie | 33 % | L'Aube d'Eraserias (70 %), La Toile de Khim Tay (57 %), La Peste rouge (57 %) | Les Naufrageurs (17 %), La Légion dorée (17 %), L'Essaim de la nuit (17 %) |
| La Toile de Khim Tay | 33 % | La Peste rouge (73 %), Le Conclave des voiles (63 %), L'Aube d'Eraserias (43 %) | L'Atelier Desäng (10 %), Les Naufrageurs (13 %), La Légion dorée (13 %) |
| La Peste rouge | 17 % | Les Pirates de la Baie (43 %), L'Arsenal (40 %), La Batterie de la Baie (30 %) | Les Jardins de Slaviri (3 %), La Nuée écarlate (3 %), Le Pacte de chair (3 %) |

## Ce que dit la méta

### 1. Pourquoi des decks montent et d'autres descendent

Les decks à forte pioche ne se tuent plus eux-mêmes, et leurs adversaires perdent des victoires faciles. Contre les 17 autres, L'Aube passe de 21 à 49 %, Le Bosquet de 32 à 64 %. À l'inverse, contre les cinq decks qui piochent, La Crypte éternelle tombe de 80 à 51 %, Les Pirates de 55 à 32 %, La Légion de 82 à 62 % et La Nuée de 80 à 62 % ; contre les autres, ces quatre decks font à peu près comme avant (5 points d'écart au plus).

Deux decks bougent pour une autre raison :

- **Le Pacte de chair (46 → 56 %)** se vidait lui aussi : 12 de ses 25 défaites observées venaient de sa fatigue, 4 sur 18 maintenant.
- **Le Sabbat de sang (58 → 46 %)** baisse aussi contre les decks qui ne piochent pas (61 → 49 %). C'est l'IA qui le joue moins bien, voir « Limites ».

### 2. Les Jardins de Slaviri (75 %) et la boucle du Bouclier

- Ils perdent contre Le Bosquet sacré (37 %) et sont serrés avec L'Atelier Desäng (57 %) et Les Naufrageurs (63 %). Aucun autre deck ne les bat plus de 30 fois sur 100.
- Slaviri produit 1 à 3 faveurs Khim Tay et autant de Filitus par tour, et son actif en coûte une de chaque pour donner Bouclier à un pion ou un Empereur. Il se paie donc tout seul, et le vrai Empereur a un Bouclier neuf à chaque tour. Or le Bouclier annule la première instance de dégâts, et la fatigue n'en est qu'une, quel que soit son montant.
- Dans un miroir (graine 6102479), les deux Empereurs ont ainsi tenu à 2 et 3 PV pendant 35 tours de fatigue chacun, jusqu'à l'arrêt de la partie au 67e tour. C'est la seule partie bloquée sur 7 590, mais deux joueurs patients pourraient la reproduire.
- Sans Slaviri (2 Bibliothèques interdites à la place), les Jardins font 68 % (± 8) : la carte aide peut-être, mais elle n'explique pas leur première place.

### 3. Le Bosquet sacré (67 %)

- Il gagne à l'usure : ses victoires durent 28 tours en moyenne, et 10 de ses 26 victoires observées viennent de la fatigue adverse. Il gagne 82 % de ses parties de 25 tours ou plus, mais 18 % de celles de 10 tours ou moins.
- Ses mauvaises affiches : L'Essaim de la nuit (33 %), L'Atelier Desäng (37 %), La Nuée écarlate et Les Naufrageurs (40 %).

### 4. L'Aube d'Eraserias et La Couronne d'épines : les anciennes listes font mieux

| Deck | Liste d'avant l'atelier du 20/12/2026 | Liste actuelle |
| --- | --- | --- |
| L'Aube d'Eraserias | 62 % (± 8) | 50 % |
| La Couronne d'épines | 61 % (± 8) | 46 % |

- Le résultat du 23/12/2026 se confirme avec la nouvelle IA, dans les deux cas.
- **L'Aube** actuelle a presque toute sa force dans l'usure : 18 de ses 21 victoires observées viennent de la fatigue adverse, et ses parties sont les plus longues (29 tours par joueur, 69 minutes pour un joueur moyen). L'ancienne liste gagne plus souvent et 3 tours plus vite.
- **La Couronne** gagne vite ou pas du tout : 69 % de ses parties de 10 tours ou moins, 18 % de celles de 25 tours ou plus.

### 5. Les decks de départ

- Entre eux : La Garde des Hommes 69 %, L'Essaim de la nuit 67 %, L'Aube 57 %, La Toile et Les Pirates 43 %, La Peste rouge 20 %.
- **La Peste rouge (17 %)** est loin derrière : elle ne dépasse 40 % que contre Les Pirates (43 %), et perd 97 fois sur 100 contre cinq decks. Un nouveau joueur qui la choisit part avec un vrai handicap, si les parties entre joueurs ressemblent à celles de l'IA.

### 6. Les cartes

- **Nettement au-dessus de leur deck** : l'artillerie et les cartes chères de L'Arsenal (Catapulte 71 %, L'Humanité et Port des aventuriers 73 % contre 50 pour le deck) et de La Compagnie franche (Meneur de troupe 68 %, Canon et Catapulte 66 % contre 53) ; Filitu'Hoi (86 % contre 67 dans Le Bosquet, 62 contre 50 dans L'Aube) ; dans La Nuée, Charnier, Cité Rouge et Âpreté (68 à 69 % contre 57). Une carte chère est jouée tard, donc plus souvent par celui qui a tenu : à lire avec prudence.
- **Nettement en dessous de leur deck** : Œil de Filitus (39 % contre 54 dans La Garde), L'Humanité dans La Légion (53 contre 66), Amélia Rasdera (28 contre 46 dans La Couronne), Aileron du Léviathan (40 contre 64), Port des aventuriers et Baie des confédérés (22 contre 33 dans Les Pirates).
- **Jamais jouées par l'IA** : Pris dans la toile, Champ de mines, Abordage, Butin de guerre, Conseil de guerre, Oubli, Vérité, Bombe, L'ère d'Héra, L'ère de Filitus. Presque jamais : Terres des nuits Éternelles, Moisson, Trébuchet, Scarification, Anemos.

## La fatigue

462 parties rejouées, deux par affiche hors miroirs.

| Durée de la partie (tours) | 23/12/2026 : parties, dont fatigue | Maintenant : parties, dont fatigue |
| --- | --- | --- |
| 19 ou moins | 258, dont 9 | 237, dont 3 |
| 20 à 24 | 87, dont 32 | 68, dont 1 |
| 25 à 30 | 90, dont 67 | 76, dont 36 |
| 31 ou plus | 27, dont 20 | 81, dont 62 |
| **Toutes** | **462, dont 128 (28 %)** | **462, dont 102 (22 %)** |

Elle ne finit plus que les parties qui durent : c'est son rôle. En contrepartie, près d'une partie du tournoi sur cinq dépasse 30 tours (une sur quinze avant).

## Durée des parties

- 20,2 tours par joueur en moyenne (18,5 le 23/12/2026).
- Temps estimé (hypothèses de `DUREES` d'`outils/tournoi.ts`) : 28 minutes pour des joueurs rapides, 42 pour des joueurs moyens, 67 pour des joueurs qui découvrent leurs cartes ; une partie sur quatre dépasse une heure pour un joueur moyen.

| Deck | Joueur moyen | Deck | Joueur moyen |
| --- | --- | --- | --- |
| La Peste rouge | 27 min | La Brume des contrebandiers | 41 min |
| L'Atelier Desäng | 28 min | Le Conclave des voiles | 42 min |
| Le Sabbat de sang | 31 min | La Compagnie franche | 42 min |
| Les Pirates de la Baie | 32 min | L'Arsenal | 45 min |
| La Batterie de la Baie | 34 min | Le Pacte de chair | 48 min |
| Les Naufrageurs | 34 min | Les Jardins de Slaviri | 49 min |
| Les Yeux du Val'Helm | 36 min | La Garde des Hommes | 50 min |
| La Couronne d'épines | 36 min | La Crypte éternelle | 55 min |
| L'Essaim de la nuit | 37 min | La Légion dorée | 55 min |
| La Toile de Khim Tay | 38 min | Le Bosquet sacré | 58 min |
| La Nuée écarlate | 41 min | L'Aube d'Eraserias | 69 min |

## Limites

- **L'IA joue moins bien Le Sabbat de sang qu'avant** : contre les mêmes adversaires et avec les mêmes tirages, l'ancienne IA gagne 50 % de ses parties avec ce deck, la nouvelle 36 % (84 parties chacune, écart de 14 points ± 12). Ce deck veut gagner vite et pioche pour cela ; ménager son deck lui coûte des victoires rapides. Sa vraie place est sans doute plus haute que la 16e. La Crypte éternelle, essayée de même, ne montre pas ce défaut (54 % contre 48, ± 10). Les autres decks rapides n'ont pas été vérifiés.
- L'IA ne joue presque plus Moisson (7 fois, contre 1 677 le 23/12/2026) : La Brume et La Toile, qui en ont 3 chacune, sont peut-être un peu sous-estimées.
- Elle ne regarde qu'un coup en avant et ne joue pas les cartes à effet indirect : les chiffres comparent des decks entre eux, ils ne remplacent pas des parties entre joueurs.

## Pistes pour Julian (rien n'est changé)

1. **Le Bouclier contre la fatigue** : que la fatigue ignore le Bouclier (« perd des PV » au lieu de « subit des dégâts »), ou que l'actif de Slaviri ne vise que les pions. La première piste ferme la boucle pour toutes les cartes, présentes et à venir.
2. **La Peste rouge** : c'est le deck de départ à aider en premier. Ses cartes, pas sa liste, puisque la règle est de ne pas retoucher un deck de départ pour équilibrer la méta.
3. **L'Aube et La Couronne** : revenir aux listes d'avant le 20/12/2026, ou à mi-chemin, si le but est la force ; garder les listes actuelles si c'est leur façon de jouer qui plaît.
4. **L'IA et les decks rapides** : lui faire ménager son deck moins fort quand le deck est agressif, puis vérifier Le Sabbat.
