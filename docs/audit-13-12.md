# Audit du 13/12/2026 : méta, interactions, bugs

Demande de Julian : « lance une série de vérifications sur la méta et les potentiels soucis, tu peux vérifier maintenant Désespoir par exemple ou les nouvelles cartes comme Eraserias. Regarde les interactions et les bugs au passage. »

## 1. Chasse aux bugs

- 2000 parties jouées au hasard, chacune avec deux decks de 60 cartes tirées parmi les 232 cartes (limites de rareté respectées) et deux Empereurs tirés parmi les 12. Ressources abondantes, choix au hasard, actifs 1 et 2. Résultat : aucune erreur du moteur, aucun état incohérent (PV, cases occupées en double, pions hors du plateau, ressources négatives), aucune partie bloquée, et chaque partie se rejoue à l'identique depuis sa graine.
- Ce test est maintenant dans `tests/parties-aleatoires.test.ts` : 8 parties avec les decks de départ, et 8 avec des decks et des Empereurs tirés au hasard. Pour en jouer plus : `PARTIES_ALEATOIRES=200`.
- Même joués au hasard, ces decks gagnent par Désespoir dans 17 % des parties (333 sur 2000) : il suffit de le poser et de ne pas le perdre.

## 2. Bugs corrigés

1. **Désespoir pris par Possession.** Le compte des tours ne repartait pas : un Désespoir posé depuis longtemps faisait gagner celui qui le prenait dès son prochain tour. Possession pour 9 faveurs devenait une victoire en un tour. Corrigé : les tours se comptent depuis la prise de contrôle (`prendre_controle`, `effets.ts`), et son nouveau propriétaire gagne au début de son deuxième prochain tour. Test dans `tests/cartes/modifications-12-12.test.ts`.
2. **Naäs : deux sources de Voyance au lieu d'une.** Naäs donne Voyance à ses deux Empereurs, et chacun comptait comme une source : on regardait 4 cartes au lieu de 3. Corrigé : les Empereurs d'un joueur comptent ensemble pour une seule source (`sourcesVoyance` de `partie.ts`, `sourcesVoyanceJoueur` de `effets.ts`). Les autres sources s'ajoutent toujours. Test dans `tests/cartes/modifications-13-12.test.ts`.

## 3. Interactions vérifiées, sans bug

| Combinaison | Ce qui se passe |
| --- | --- |
| Désespoir et Privation | Plus de victoire : il perd sa capacité. |
| Désespoir et Clonage | La copie a son propre compte de tours, à partir de son arrivée. Il faut alors éliminer les deux. |
| Eraserias, Créateur de monde, et Œil de Khim Tay (X = 80) | L'Empereur passe à 100 PV et inflige 100 dégâts à tous les pions, les siens compris, et aux deux Empereurs adverses. L'adversaire perd s'il n'a pas de Bouclier. Zemo, qui a Bouclier, survit. |
| Rouage sacré, puis Œil de Khim Tay (X = 40), avec Eraserias | Le second sort garde le même X : +80 PV, Eraserias atteint 100 et la partie est gagnée. Il en coûte 40 faveurs Khim Tay et 5 faveurs Renanda, en deux cartes. |
| Eraserias contre l'Empereur Héra (1 carte piochée par dégât) | Héra prend 100 dégâts et vide son deck ; rien ne bloque. |
| Usurpation avec les Empereurs-cartes | Le nouveau Faux-Empereur est une copie de la carte Empereur. Voir la question 3 plus bas. |

## 4. Méta : decks construits contre les six decks de départ

10 parties contre chacun des six decks de départ, jouées par l'IA du tournoi. Les deux colonnes utilisent les mêmes graines.

| Deck | Victoires | Défaites | Nulles ou limite |
| --- | --- | --- | --- |
| Les Pirates de la Baie (tel quel) | 26 | 22 | 12 |
| Pirates, avec Désespoir à la place d'un Téléphérique | **45** | 10 | 5 |
| La Toile de Khim Tay (telle quelle) | 30 | 12 | 18 |
| Toile, avec Eraserias, Créateur de monde, comme Empereur | 32 | **2** | 26 |
| Le Bosquet sacré, avec Eraserias (40 parties) | 11 | **0** | 29 |

- **Désespoir.** Un seul exemplaire dans 60 cartes fait passer les Pirates de 43 % à 75 % de victoires. 29 de ces 45 victoires viennent de son effet. En gardant ses faveurs, un deck Renanda réunit les 30 faveurs vers son 9e tour. L'adversaire a deux tours pour éliminer un pion de 10 PV posé au fond de sa zone. Parmi les decks de départ, seuls la Toile (Don de mort, Privation) et l'Essaim de la nuit (Don de mort) ont une réponse directe.
- **Eraserias, Créateur de monde.** Le danger n'est pas son effet à 100 PV, que l'IA n'a jamais déclenché, mais ses statistiques. Deux Empereurs à 20 PV et Blindé, quand les autres en ont 3 à 10 : avec lui, la Toile perd 2 parties sur 60 au lieu de 12, et le Bosquet n'en perd aucune. Ne pas pouvoir attaquer ni se déplacer ne le gêne presque pas, puisqu'on garde de toute façon ses Empereurs à l'arrière. Les parties durent alors jusqu'à la limite de tours.
- **Faveurs Khim Tay réunies par la Toile, si rien n'est dépensé** : 40 au 10e tour, 80 au 16e. Le combo Rouage sacré + Œil de Khim Tay est donc possible vers le 10e tour, et Œil seul (X = 80) vers le 16e.

L'IA ne regarde qu'un coup en avant et ne vise pas Désespoir en priorité : de vrais joueurs le chercheraient davantage. Mais les réponses manquent dans la plupart des decks.

## 5. Questions pour Julian

1. **Désespoir** : faut-il le rendre plus lent ou plus fragile ? Pistes :
   - gagner au début du troisième prochain tour au lieu du deuxième ;
   - perdre son effet dès qu'il subit des dégâts ;
   - coûter 40 faveurs ;
   - ne gagner que si ses deux Empereurs sont encore en vie.
2. **Eraserias, Créateur de monde** :
   - 20 PV et Blindé, est-ce voulu ? Pistes : 10 PV, ou retirer Blindé.
   - Son effet à 100 PV gagne la partie en deux cartes, Rouage sacré puis Œil de Khim Tay (X = 40). Faut-il qu'Œil de Khim Tay ne puisse pas viser un Empereur, ou que l'effet ne se déclenche qu'au début de votre tour ?
3. **Usurpation** : le mélange ne cache rien. Le nouveau Faux-Empereur apparaît sous les yeux de l'adversaire, qui sait donc que c'est un leurre. S'il connaissait déjà le vrai Empereur (Vérité nue), il le connaît encore, puisqu'il n'a pas changé de case. Proposition : après Usurpation, le joueur désigne en secret lequel de ses Empereurs est le vrai, comme pour Leopold De Ponce. Les trois prendraient aussi les mêmes PV et les mêmes bonus, pour qu'on ne puisse pas les distinguer.
4. **Interprétations appliquées, à confirmer** :
   - Désespoir pris par Possession compte ses tours depuis la prise.
   - Les deux Empereurs de Naäs ne font qu'une source de Voyance.
