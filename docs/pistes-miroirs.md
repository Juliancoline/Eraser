# Miroirs et parties sans fin : pistes à creuser

Demande de Julian du 16/12/2026 : « Il faut qu'on travaille sur le problème de miroir. Beaucoup de nos soucis viennent de là. Propose des pistes éventuelles qu'on pourrait creuser. » Rien de ce qui suit n'est dans le jeu : ce sont des propositions, à trier par Julian. Les plus prometteuses peuvent s'essayer dans le mode Beta test (une option de règle chacune).

## Le constat

Tournoi des onze decks aux règles de la Beta, joué jusqu'au bout (`docs/simulations-decks.md`, 396 parties) :

- Les miroirs (même deck des deux côtés) font 66 parties sur 396, mais 13 des 24 parties bloquées (20 % des miroirs, 3 % des autres affiches).
- Les trois decks défensifs ne finissent presque jamais leurs miroirs : La Garde des Hommes 0 sur 6, Le Bosquet sacré 1 sur 6, La Crypte éternelle 4 sur 6. Leurs affiches entre eux bloquent aussi (Crypte contre Garde : 6 sur 6).
- Dans ces parties, personne n'attaque : 0 attaque en 60 tours de joueur, 28 à 36 pions par camp, des Empereurs qui remontent à 100 PV (Filitu'Hoi, Filitus - Vie Éternelle), 800 à 900 faveurs non dépensées.
- Dans les miroirs, le premier joueur ne gagne que 29 % (52 % pour le second).

Trois causes se mêlent :

1. **Rien n'oblige à attaquer.** Quand les deux camps ont les mêmes réponses, avancer un pion le fait mourir (Blindé, Riposte, soins, lignes de tir). Celui qui attend gagne ; les deux attendent.
2. **Le temps ne coûte rien.** Les soins et les gains de PV n'ont pas de plafond, les ressources s'accumulent, et la fatigue (1 dégât par tour aux seuls Empereurs) était compensée par les soins.
3. **L'IA est trop prudente** (remarque de Julian) : elle ne sort pas un pion sur une ligne de tir. Un joueur humain le ferait. Cette part est corrigée à part (IA moins craintive, 16/12/2026) et sera mesurée.

Déjà en place depuis le 16/12/2026 : la fatigue croissante (tous les pions et Empereurs, 1 puis 2, 4, 8…) donne une fin à toute partie où les decks se vident, et l'infection croissante punit l'immobilité sur une case infectée.

## Mesure après la fatigue croissante et l'IA moins craintive

Même tournoi, refait le 16/12/2026 au soir avec les deux changements (`npm run tournoi -- 3 1 --beta --styles --sans-limite --rapport`, 198 parties, détail dans `docs/simulations-decks.md`) :

- Toutes les parties se terminent par la mort d'un vrai Empereur : 0 partie bloquée (24 sur 396 avant), les 33 miroirs compris (13 bloqués sur 66 avant). La plus longue dure 70 tours de joueur (358 avant) ; 12 parties durent de 61 à 80 tours, aucune au-delà.
- Ressources non dépensées à la fin : 19,5 PO et 54 faveurs par joueur (52 et 114 avant).
- Dans les miroirs, le premier joueur gagne maintenant 61 % (29 % avant) : à 33 parties, l'écart n'est pas significatif, mais il s'est retourné.
- Le classement bouge beaucoup (3 parties par affiche, à prendre avec prudence) : La Batterie de la Baie 87 %, Les Pirates 73 %, L'Essaim 73 %, L'Aube d'Eraserias 60 %, La Garde des Hommes 57 % … La Crypte éternelle tombe à 13 % (son Empereur ne la protège plus de la fatigue, qui frappe maintenant tous ses pions).

Le problème des parties sans fin est donc réglé dans les simulations. Les pistes ci-dessous restent utiles pour le rythme et l'intérêt des miroirs entre joueurs : une partie qui se finit par la fatigue n'est pas forcément une bonne partie.

## Pistes

Chaque piste dit ce qu'elle change, ce qu'elle coûte et comment l'essayer.

### A. Faire coûter le temps

1. **Limiter les gains de PV des Empereurs** : la règle est déjà qu'un soin ne dépasse jamais les PV max, et que seules les cartes qui font gagner des PV (« +2 PV », « gagne +N PV ») montent le maximum (règle de Julian, rappelée le 16/12/2026). Ce qui a fait monter les Empereurs à 100 et 156 PV, ce sont donc des gains répétés : Filitu'Hoi (+2 PV à vos deux Empereurs au début de chaque tour, sans limite), et les soins qui remplissent ensuite ce maximum relevé (Filitus - Vie Éternelle). Piste : les gains de PV d'un Empereur ne le font pas dépasser une limite (par exemple le double de ses PV de départ), ou Filitu'Hoi ne fait gagner des PV qu'une fois par Empereur. Touche le thème de Filitus ; à trancher par Julian, carte par carte plutôt que par une règle.
2. **Soins qui s'épuisent** : un Empereur ne peut être soigné qu'une fois par tour. Plus doux que la piste 1.
3. **Usure de manche** : à partir d'une manche donnée (par exemple la 15e), au début de chaque tour, chaque Empereur subit des dégâts croissants, même si le deck n'est pas vide. C'est la fatigue croissante avancée dans le temps, la même pour tous.
4. **Le plateau se resserre** : à partir d'une manche donnée, la rangée du fond de chaque camp devient une case détruite (puis la suivante toutes les 2 manches). Les Empereurs cachés au fond sont poussés vers le centre. Très lisible, très « jeu de plateau » ; demande de trancher le sort des pions bâtiments et des bâtiments.

### B. Récompenser l'attaque

5. **Cases de victoire au centre** : 2 ou 3 cases sacrées sur la rangée du milieu (plateau de 9 rangées). Au début de son tour, un joueur qui en occupe une gagne 1 point ; à 10 points (ou en tenant les trois), il gagne, ou bien chaque point inflige 1 dégât aux Empereurs adverses. Le défenseur doit sortir, ce qui casse l'attente. C'est la piste la plus forte contre les miroirs, et elle donne un second chemin vers la victoire aux decks lents.
6. **Pression des bâtiments** : chaque bâtiment adverse détruit donne une carte, ou des faveurs ; l'attaque des bâtiments (déjà à portée) devient payante même quand les Empereurs sont protégés.
7. **Butin** : éliminer un pion adverse rapporte 1 PO (2 pour un épique). L'agresseur gagne sa course de ressources au lieu de seulement perdre des pions.

### C. Casser la symétrie

8. **Objectifs secrets** : au début de la partie, chaque joueur tire un objectif parmi une dizaine (« détruisez 2 bâtiments », « tenez une case du centre 3 tours », « éliminez 6 pions »…), qui donne un gain fort une fois rempli (une carte Récompense, 10 faveurs, +1 déplacement par tour). Deux decks identiques n'ont plus le même plan. Système proche des quêtes, déjà dans le moteur.
9. **Compensation du premier joueur dans les miroirs** : le second joueur gagne déjà plus souvent (52 % contre 29 %). À mesurer après l'IA moins craintive avant d'y toucher.
10. **Empereur révélé** : à partir d'une manche donnée, ou quand le Faux-Empereur meurt, le vrai Empereur est montré aux deux joueurs. Dans un miroir défensif, chacun sait enfin où frapper. Facile (la vue le cache déjà).

### D. Le côté des cartes et des decks (à Julian)

11. **Moins de défense cumulable** : Porte étendard, Agiastiada (Bouclier à tous), Enraciné (Magnétique à tous) et les Blindés peu chers se cumulent : une armée entière Blindée et Bouclier n'est plus attaquable par des pions à 2 ATK. Piste : Blindé ne se cumule pas avec Bouclier, ou une limite de 1 exemplaire pour les auras de masse.
12. **Des réponses dans chaque divinité** : les decks défensifs n'ont presque rien qui ignore Blindé et Bouclier. Un sort commun par divinité qui retire Bouclier et Blindé (« Brise-armure ») donnerait à chaque miroir une façon d'avancer.
13. **Bonus de partie longue aux decks agressifs** : rien à faire côté règles si A et B sont adoptées ; à revoir après.

## Ce que je propose d'essayer d'abord

Dans le mode Beta test, une à une, en tournoi (`npm run tournoi -- 6 1 --beta --sans-limite`), en regardant les miroirs et les trois decks défensifs :

1. la fatigue croissante et l'IA moins craintive (faites et mesurées : plus aucune partie bloquée) ; reste à voir avec de vrais joueurs si les miroirs défensifs se finissent autrement que par la fatigue ;
2. si des Empereurs montent encore à des PV démesurés avec de vrais joueurs, une limite aux gains de PV des Empereurs (piste 1), ou une retouche de Filitu'Hoi ;
3. les cases de victoire au centre (piste 5), si les miroirs restent bloqués : c'est la seule piste qui oblige à sortir, quels que soient les decks.
