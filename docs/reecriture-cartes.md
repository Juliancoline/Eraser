# Réécriture des textes de cartes (12/12/2026, harmonisation du 15/12/2026)

Demande de Julian : dollars → Pièces d'Or (PO), rerolls → Prières, mêmes mots et mêmes tournures sur toutes les cartes, texte le plus court et le plus clair, sans changer aucun effet. La convention d'écriture est dans `CLAUDE.md`, « Rédaction des cartes ». Ce document donne, carte par carte, l'ancien et le nouveau texte, pour relecture et pour le report dans le tableur.

## Harmonisation du 15/12/2026

Demande de Julian : « Remplace faveurs de la divinité par une sphère de couleur sur les textes de carte. Khim Tay, Renanda, Héra ou Filitus ne doivent plus apparaître sur les cartes […] aplanis les formulations pour garder la même manière d'écrire des cartes. »

Les sphères ne changent que l'affichage (`texteEnrichi` de `src/interface/carte.ts`) : les données gardent les mots (« 2 faveurs Héra »), que l'infobulle de la sphère redonne avec la couleur. Sur la carte, « faveurs Héra » devient une sphère rouge, « faveurs Filitus, Héra ou Khim Tay » trois sphères, « faveurs au choix » une sphère aux quatre couleurs, « faveurs de chaque divinité » les quatre sphères, et le nom seul d'une divinité (« cartes épiques Filitus ») sa sphère.

53 textes ont été réécrits, sans changer aucun effet (les traductions n'ont pas bougé, seules leurs empreintes) :

- « N faveurs de la divinité de votre choix » et « N faveurs de votre choix » deviennent « N faveurs au choix ».
- Les auras écrivent « ont » (« vos pions Araignée ont +2 ATK »), les gains « gagne » ; « que vous contrôlez » devient « que vous avez en jeu » ; « tant que ce pion est en jeu » est retiré d'une aura (c'est déjà le cas de toutes les auras).
- Le déclencheur passe en tête (« chaque fois qu'un pion allié meurt, ce pion gagne … », « après avoir attaqué, repousse sa cible … ») ; après « après avoir attaqué », on ne répète pas « ce pion » ou « cet Empereur ».
- Un type de pion s'écrit « vos pions Araignée », « vos pions Automate », « vos pions Engin de siège » (« pion » exclut les Empereurs, comme le fait le jeu).
- « un de vos pions (ou Empereurs) » devient « un pion (ou Empereur) allié », comme « un pion adverse » ; « un de vos Empereurs » reste.
- Le ciel cendré s'écrit comme l'infection et la floraison : « cendrez 1 case », « sa case devient cendrée », « pour cendrer votre moitié du plateau ».
- Le lieu d'une invocation est écrit (Saa Vie, Crypte de la Cité Eternelle, Clonage, Leopold De Ponce).
- Une capacité par ligne (Eraserias, Mur) ; un sort en une ligne (Élixir de corruption).
- Ce que les règles ou l'infobulle disent déjà est retiré : l'effet du piège Bombe, « sur la case de votre choix » d'un piège, « (pion bâtiment de 5 PV) » de la Muraille, « des 4 cases adjacentes », « le nombre de faveurs Khim Tay payées » (X est le coût de la carte, comme pour Œil de Khim Tay).

| Carte | Ancien texte | Nouveau texte |
| --- | --- | --- |
| Mazmur - la Paix et la Guerre. (`empereur-mazmur-la-paix-et-la-guerre`) | Actif : gagnez 2 faveurs de la divinité de votre choix. | Actif : gagnez 2 faveurs au choix. |
| Floraison (`filitus-moisson`) | Gagnez 4 faveurs de votre choix. | Gagnez 4 faveurs au choix. |
| Kal'Go (`khim-tay-douaniere-de-naa-dry`) | Actif : gagnez 1 faveur de la divinité de votre choix. ⏎ Actif : un pion ou Empereur allié aléatoire gagne +1 ATK et +1 PV. | Actif : gagnez 1 faveur au choix. ⏎ Actif : un pion ou Empereur allié aléatoire gagne +1 ATK et +1 PV. |
| Prière ouverte (`universelles-emissaire-des-quatre-cours`) | Actif : gagnez 4 faveurs de la divinité de votre choix. | Actif : gagnez 4 faveurs au choix. |
| Père Saltim (`universelles-le-connetable`) | Actif : gagnez 10 faveurs de la divinité de votre choix. ⏎ Actif : piochez 2 cartes. | Actif : gagnez 10 faveurs au choix. ⏎ Actif : piochez 2 cartes. |
| Marché ambulant (`universelles-marche-aux-armes`) | Passif : au début de votre tour, gagnez 1 / 2 / 3 PO. ⏎ Actif : gagnez 1 faveur de la divinité de votre choix. | Passif : au début de votre tour, gagnez 1 / 2 / 3 PO. ⏎ Actif : gagnez 1 faveur au choix. |
| Prêcheur de la bonne parole (`universelles-precheur-de-la-bonne-parole`) | Actif : gagnez 2 faveurs de la divinité de votre choix. | Actif : gagnez 2 faveurs au choix. |
| Cœur de la foret (`filitus-reliquaire-vivant`) | Passif : Camouflage. ⏎ Actif : gagnez 1 à 4 faveurs (aléatoire) de chacune des 4 divinités. | Passif : Camouflage. ⏎ Actif : gagnez 1 à 4 faveurs de chaque divinité (nombre aléatoire pour chacune). |
| Calamité (`khim-tay-calamite`) | Passif : à son arrivée, son ATK et ses PV deviennent égaux à X, le nombre de faveurs Khim Tay payées pour le jouer. | Passif : à son arrivée, son ATK et ses PV deviennent égaux à X. |
| Lila, l'enfant perdue (`khim-tay-lila-l-enfant-perdue`) | Passif : vos pions de type Araignée gagnent +2 ATK. ⏎ Actif : invoquez 3 jetons Araignée sur votre zone de déploiement. | Passif : vos pions Araignée ont +2 ATK. ⏎ Actif : invoquez 3 jetons Araignée sur votre zone de déploiement. |
| Araignée du Val'Helm (`khim-tay-araignee-du-val-hemu`) | Passif : peut être déployé sur une case adjacente à un de vos pions ou Empereurs de type Araignée. | Passif : peut être déployé sur une case adjacente à un de vos pions ou Empereurs Araignée. |
| Laboratoire Desäng (`renanda-baie-des-epices`) | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Renanda. ⏎ Actif : payez 3 PO pour que vos Automates gagnent +1 ATK. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Renanda. ⏎ Actif : payez 3 PO pour que vos pions Automate gagnent +1 ATK. |
| Ingénieur en chef (`renanda-ingenieur-en-chef`) | Actif : vos Automates gagnent +1 ATK. ⏎ Actif : reprenez en main 1 Automate de votre cimetière. | Actif : vos pions Automate gagnent +1 ATK. ⏎ Actif : reprenez en main 1 Automate de votre cimetière. |
| Remparts de la cité (`filitus-remparts-de-la-cite`) | Passif : au début de votre tour, gagnez 1 / 2 / 3 PO. ⏎ Passif : vos Engins de siège de la colonne de ce bâtiment ont +2 ATK. | Passif : au début de votre tour, gagnez 1 / 2 / 3 PO. ⏎ Passif : vos pions Engin de siège de la colonne de ce bâtiment ont +2 ATK. |
| Sorcière Cir'Hoi (`filitus-sorciere-cir-hoi`) | Passif : ce pion gagne +1 ATK par jeton Arbre que vous contrôlez. | Passif : ce pion a +1 ATK par jeton Arbre que vous avez en jeu. |
| Mélène - Mère des Natures (`filitus-hal-go-le-batisseur`) | Passif : tant que ce pion est en jeu, vos jetons Arbre et Dryade gagnent +3 ATK et Riposte. ⏎ Actif : invoquez 2 jetons Arbre. | Passif : vos jetons Arbre et Dryade ont +3 ATK et Riposte. ⏎ Actif : invoquez 2 jetons Arbre. |
| Nouveau Huvry'Or (`filitus-medecin-de-peste`) | Passif : ce pion gagne +1 ATK et +1 PV chaque fois qu'un pion allié meurt. | Passif : chaque fois qu'un pion allié meurt, ce pion gagne +1 ATK et +1 PV. |
| Etel Lefeuvre-Lelenya (`khim-tay-mage-des-cendres`) | Passif : ce pion gagne +1 ATK chaque fois qu'un pion allié meurt. ⏎ Actif : sacrifiez un pion allié. | Passif : chaque fois qu'un pion allié meurt, ce pion gagne +1 ATK. ⏎ Actif : sacrifiez un pion allié. |
| Loup Le Baud (`khim-tay-lame-furtive`) | Passif : ce pion gagne +1 ATK pour chaque carte que vous piochez. ⏎ Actif : piochez 1 carte. | Passif : chaque fois que vous piochez 1 carte, ce pion gagne +1 ATK. ⏎ Actif : piochez 1 carte. |
| Soldat des cendres (`khim-tay-guerrier`) | Passif : à sa mort, appliquez Ciel cendré sur sa case. | Passif : à sa mort, sa case devient cendrée. |
| Les trois cœurs d'Animenor (`khim-tay-trone-de-khim-tay`) | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay. ⏎ Actif : payez 5 faveurs Khim Tay pour appliquer Ciel cendré sur votre moitié du plateau jusqu'à votre prochain tour. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay. ⏎ Actif : payez 5 faveurs Khim Tay pour cendrer votre moitié du plateau jusqu'à votre prochain tour. |
| Là où le Soleil ne se lève pas (`khim-tay-la-ou-le-soleil-ne-se-leve-pas`) | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay. ⏎ Actif : appliquez Ciel cendré sur 1 case. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay. ⏎ Actif : cendrez 1 case. |
| Zarenror’Rith (`khim-tay-zarenror-rith`) | Passif : Bouclier. ⏎ Actif : appliquez Ciel cendré sur 3 cases. | Passif : Bouclier. ⏎ Actif : cendrez 3 cases. |
| Muraille noire (`khim-tay-observatoire-de-khim-tay`) | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay. ⏎ Actif : payez 3 faveurs Khim Tay pour invoquer 1 jeton Muraille (pion bâtiment de 5 PV). Vos pions attaquent par-dessus la Muraille. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay. ⏎ Actif : payez 3 faveurs Khim Tay pour invoquer 1 jeton Muraille ; vos pions attaquent par-dessus. |
| Élixir de corruption (`hera-elixir-de-corruption`) | Un pion gagne 1 mot-clé aléatoire ; s'il l'a déjà, il gagne +1 ATK et +1 PV. ⏎ Il devient Corrompu en plus de ses autres types. | Un pion gagne 1 mot-clé aléatoire (s'il l'a déjà, +1 ATK et +1 PV) et devient Corrompu en plus de ses autres types. |
| Eraserias - Créateur de monde (`empereur-eraserias-createur-de-monde`) | Passif : Ancré. ⏎ Passif : ne peut ni attaquer ni se déplacer. Vous n'avez pas de Faux-Empereur. ⏎ Passif : quand cet Empereur atteint 50 PV, infligez 100 dégâts à tous les autres pions et aux Empereurs adverses. | Passif : Ancré. ⏎ Passif : ne peut ni attaquer ni se déplacer. ⏎ Passif : vous n'avez pas de Faux-Empereur. ⏎ Passif : quand cet Empereur atteint 50 PV, infligez 100 dégâts à tous les autres pions et aux Empereurs adverses. |
| Mur (`hera-mur`) | Passif : Ancré, Riposte. ⏎ Passif : occupe 2 cases en largeur. Ne peut pas attaquer. | Passif : Ancré, Riposte. ⏎ Passif : occupe 2 cases en largeur. ⏎ Passif : ne peut pas attaquer. |
| Leopold De Ponce (`renanda-ecureuil-mecanique`) | Passif : à son arrivée, invoquez un faux Leopold, puis mélangez les deux. ⏎ Actif : échangez la position de ce pion et de son double. | Passif : à son arrivée, invoquez 1 faux Leopold sur votre zone de déploiement, puis désignez en secret lequel des deux est le vrai. ⏎ Actif : échangez la position de ce pion et de son double. |
| Archer de sang (`hera-mage-de-sang`) | Passif : quand ce pion élimine un pion adverse, la case de ce pion adverse devient infectée. | Passif : quand ce pion élimine un pion adverse, infectez la case de sa victime. |
| Bourreau (`khim-tay-inquisiteur`) | Passif : quand ce pion élimine un pion ou un Empereur, invoquez 1 jeton Tombe sur la case de sa victime. | Passif : quand ce pion élimine un pion ou Empereur, invoquez 1 jeton Tombe sur la case de sa victime. |
| Clonage (`hera-resurrection-impie`) | Invoquez une copie exacte d'un de vos pions (hors pions bâtiments). | Invoquez sur votre zone de déploiement une copie exacte d'un pion allié (hors pions bâtiments). |
| Saa Vie (`khim-tay-saa-vie`) | Passif : coûte 1 faveur de moins par carte dans votre cimetière. ⏎ Actif : invoquez gratuitement 1 pion aléatoire de votre cimetière. | Passif : coûte 1 faveur de moins par carte dans votre cimetière. ⏎ Actif : invoquez gratuitement sur votre zone de déploiement 1 pion aléatoire de votre cimetière. |
| Crypte de la Cité Eternelle (`khim-tay-pantheon-des-cendres`) | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay. ⏎ Actif : invoquez gratuitement 1 pion aléatoire de votre cimetière. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay. ⏎ Actif : invoquez gratuitement sur votre zone de déploiement 1 pion aléatoire de votre cimetière. |
| Œil de Filitus (`filitus-perfection`) | Doublez l'ATK et les PV d'un de vos pions. | Doublez l'ATK et les PV d'un pion allié. |
| Bandages (`universelles-bandages-de-campagne`) | Soignez un de vos pions ou Empereurs de 3 PV, puis piochez 1 carte. | Soignez un pion ou Empereur allié de 3 PV, puis piochez 1 carte. |
| Mage de sang (`hera-mage-de-sang-2`) | Actif : infligez 1 dégât à un de vos pions ou Empereurs ; il gagne +1 ATK. | Actif : infligez 1 dégât à un pion ou Empereur allié ; il gagne +1 ATK. |
| Assassin Hesh'Lir (`renanda-assassin-hesh-lir`) | Passif : peut être déployé sur une case adjacente à un de vos pions ou Empereurs. | Passif : peut être déployé sur une case adjacente à un pion ou Empereur allié. |
| Repli ordonné (`filitus-repli-ordonne`) | Téléportez un pion ou Empereur allié sur une case adjacente à un autre de vos pions. | Téléportez un pion ou Empereur allié sur une case adjacente à un autre pion allié. |
| Saälafaiïl - La chance et le contrôle (`empereur-saalafaiil-la-chance-et-le-controle`) | Actif : échangez la position de cet Empereur et d'un de vos pions ou Empereurs. | Actif : échangez la position de cet Empereur et d'un pion ou Empereur allié. |
| Abordeur (`renanda-abordeur`) | Passif : Rapide. ⏎ Passif : ses attaques repoussent sa cible de 3 cases. | Passif : Rapide. ⏎ Passif : après avoir attaqué, repousse sa cible de 3 cases. |
| Sirène de l'Océan Nash (`renanda-grappin`) | Passif : Magnétique. ⏎ Passif : après avoir attaqué, ce pion attire sa cible jusqu'à lui. | Passif : Magnétique. ⏎ Passif : après avoir attaqué, attire sa cible jusqu'à lui. |
| Tour à vapeur (`renanda-tour-a-vapeur`) | Passif : Ancré. ⏎ Passif : après avoir attaqué, ce pion repousse ou attire sa cible de 1 case, au choix. | Passif : Ancré. ⏎ Passif : après avoir attaqué, repousse ou attire sa cible de 1 case, au choix. |
| Renanda - Reine des Profondeurs (`empereur-renanda-reine-des-profondeurs`) | Passif : Ancré. ⏎ Passif : après avoir attaqué, cet Empereur repousse ou attire sa cible de 1 case, au choix. | Passif : Ancré. ⏎ Passif : après avoir attaqué, repousse ou attire sa cible de 1 case, au choix. |
| Danseuse mécanique (`renanda-danseuse-mecanique`) | Passif : Rapide. ⏎ Passif : après avoir attaqué, ce pion peut se déplacer de nouveau. | Passif : Rapide. ⏎ Passif : après avoir attaqué, peut se déplacer de nouveau. |
| Sieg Korvin (`renanda-navigatrice-des-brumes`) | Passif : Double attaque, Rapide. ⏎ Passif : après avoir attaqué, ce pion peut se déplacer de nouveau. | Passif : Double attaque, Rapide. ⏎ Passif : après avoir attaqué, peut se déplacer de nouveau. |
| Arquebusier de la Baie (`renanda-archer`) | Passif : Double attaque. ⏎ Passif : peut se déplacer de 1 case après avoir attaqué. | Passif : Double attaque. ⏎ Passif : après avoir attaqué, peut se déplacer de 1 case. |
| Contrebandière (`renanda-contrebandiere`) | Passif : Camouflage. ⏎ Actif : chaque joueur défausse les 3 cartes du dessus de son deck. | Passif : Camouflage. ⏎ Actif : chaque joueur défausse les 3 premières cartes de son deck. |
| Bombe (`renanda-bombe`) | Posez 1 piège Bombe sur la case de votre choix : le premier pion qui y entre subit 3 dégâts. | Posez 1 piège Bombe. |
| Roublard (`renanda-guerrier`) | Passif : à sa mort, posez 1 piège Bombe sur la case de votre choix. | Passif : à sa mort, posez 1 piège Bombe. |
| Surchauffe (`renanda-surchauffe`) | Infligez 5 dégâts à un pion et aux pions des 4 cases adjacentes. | Infligez 5 dégâts à un pion et aux pions adjacents. |
| Tamponneuse (`renanda-tamponneuse`) | Passif : Vol, Rapide, Bouclier. ⏎ Actif : repoussez de 2 cases tous les pions adjacents. | Passif : Vol, Rapide, Bouclier. ⏎ Actif : repoussez tous les pions adjacents de 2 cases. |
| Longue vue (`renanda-bordee`) | Ce tour, tous vos pions ont +3 portée. | Tous vos pions gagnent +3 portée ce tour. |
| Port des aventuriers (`renanda-port-franc`) | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Renanda. ⏎ Passif : vos pions situés dans la colonne de ce bâtiment ont +1 déplacement. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Renanda. ⏎ Passif : vos pions de la colonne de ce bâtiment ont +1 déplacement. |

## À confirmer par Julian

Dans ces cas, l'ancien texte pouvait se lire de deux façons. Le nouveau texte dit en clair ce que le jeu fait déjà (l'effet en jeu n'a pas changé). Si ce n'est pas ce que tu voulais, dis-le : il faudra alors changer l'effet, pas seulement le texte.

| Carte | Ancien texte | Nouveau texte | Ce qu'il faut confirmer |
| --- | --- | --- | --- |
| Scarification, Amélia Rasdera, L'épée Vie, Bandages de campagne | « votre Empereur » | « un de vos Empereurs » | Le joueur choisit lequel de ses deux Empereurs (bluff possible), comme pour Pacte de sang. |
| Mur (Khim Tay), Sirius Brimstone | « à la fin du tour » | « à la fin de votre tour » | Le soin a lieu à la fin de son propre tour, pas à la fin de chaque tour. |
| Saa Vie | « invoque une carte aléatoire du cimetière » | « invoquez gratuitement 1 pion aléatoire de votre cimetière » | Un pion (pas un sort ni un bâtiment), de son propre cimetière, sans payer. |
| Roublard | « sur sa case souhaité » | « sur la case de votre choix » | La Bombe se pose sur une case choisie par le joueur, pas forcément celle du Roublard. |
| Inflation | « jusqu'au prochain tour » | « jusqu'à votre prochain tour » | Le surcoût dure tout le tour adverse et s'arrête au début de votre tour suivant. |
| Temple des Dix | « payer 1, 2 ou 3 pour obtenir autant d'une faveurs aléatoire autre que Filitus » | « payez 1, 2 ou 3 faveurs Filitus pour gagner autant de faveurs d'un autre deck aléatoire » | On paie en faveurs Filitus, et toutes les faveurs gagnées sont du même deck, tiré au hasard. |
| Grâce collective | « et empereur » | « et Empereurs » | Les deux Empereurs du joueur sont soignés. |
| Le pirate aux fleurs | « se téléporte symétriquement au pion attaqué » | « après avoir attaqué, se téléporte de l'autre côté de sa cible » | Il passe derrière sa cible après l'attaque, si la case est libre. |
| Umburz, Errol | « peut utiliser son actif une fois supplémentaire » | « peut utiliser son actif 2 fois par tour » | Deux fois par tour au total. |
| Archer de sang | « sa case devient infecté » | « la case de ce pion adverse devient infectée » | C'est la case du pion éliminé qui est infectée, pas celle de l'Archer. |
| Émissaire des quatre cours | « lancez 1d4 et gagnez 1 faveur du deck correspondant » | « gagnez 1 faveur aléatoire » | Même résultat, sans parler du dé. |
| Nid d'araignées, Terreur | « invoquer un jeton » | « invoquer 1 jeton … sur votre zone de déploiement » | Le jeton arrive sur une case libre de votre zone de déploiement. |
| Trébuchet | « ses dégâts aux bâtiments sont doublés » | « inflige des dégâts doublés aux bâtiments et aux pions bâtiments » | Ta réponse du 10/12 : le doublement vaut aussi contre les pions bâtiments. |
| Cité des corbeaux | « copie l'actif d'un bâtiment adverse » | « utilisez l'actif d'un bâtiment adverse en payant son coût » | Ta réponse du 12/12. |

Rappels retirés parce que les règles le disent déjà : « (hors Empereurs) » (Tour de passe-passe), « (Empereurs exclus) » (Ruth), le rappel de la case détruite et « sauf Vol » (Amon Akar), « comme s'ils avaient Rayon X » (Muraille noire), « sur votre moitié du plateau » (Premier Arbre : tous les Arbres se posent comme des pions bâtiments), « indéfiniment » (Âpreté), « pour le reste de la partie » (Porteur d'hépo), « (4 au maximum) » (Savoir multiple), la phrase d'ambiance du Mercenaire (« un soldat solide, jouable sans faveur » : elle peut aller dans le nouveau champ « Texte d'ambiance »).

Textes laissés tels quels faute de pouvoir trancher sans toi : Framansia (soigne « un pion ou Empereur », sans dire allié), Eraserias (« éliminez un Empereur »), Guerrier du Val'Helm (« 2 faveurs de votre choix »), Désespoir, Bête d'Hépo, Privation.

## Khim Tay (44 cartes réécrites sur 52)

| Carte | Avant | Après |
| --- | --- | --- |
| Chevaucheur d'araignée | Passif : lorsque ce pion meurt, invoque un jeton Araignée à l'emplacement de ce pion. | Passif : à sa mort, invoquez 1 jeton Araignée sur sa case. |
| Guerrier du Val'Helm | Passif : lorsque ce pion élimine un pion, bâtiment ou empereur, vous gagnez 2 faveurs de votre choix. | Passif : quand ce pion élimine un pion, un bâtiment ou un Empereur, gagnez 2 faveurs de votre choix. |
| Oracle de l'Empire | Passif : Scan.<br>Actif : défaussez une carte de votre main pour en piocher une. | Passif : Scan.<br>Actif : défaussez 1 carte pour piocher 1 carte. |
| Mur | Passif : occupe 3 cases en largeur.<br>Passif : Se soigne de 1 pv à la fin du tour. | Passif : occupe 3 cases en largeur.<br>Passif : à la fin de votre tour, se soigne de 1 PV. |
| Tour | Passif : Rayon X.<br>Actif : gagne Double attaque pour ce tour. | Passif : Rayon X.<br>Actif : ce pion gagne Double attaque ce tour. |
| Mage de la Mort | Actif : invoque un jeton Araignée sur votre zone de déploiement. | Actif : invoquez 1 jeton Araignée sur votre zone de déploiement. |
| Chasseur de prime | Passif : lorsque ce pion élimine un pion, bâtiment ou empereur, vous gagnez 3 $. | Passif : quand ce pion élimine un pion, un bâtiment ou un Empereur, gagnez 3 PO. |
| Tueur à gage | Passif : lorsque ce pion élimine un pion, bâtiment ou empereur, vous piochez 1 carte. | Passif : quand ce pion élimine un pion, un bâtiment ou un Empereur, piochez 1 carte. |
| Oubli | Votre adversaire défausse une carte aléatoire. | Votre adversaire défausse 1 carte aléatoire. |
| Don de portée | Octroie +1 de portée à un pion ou empereur allié. | Un pion ou Empereur allié gagne +1 portée. |
| Nécromancie | Reprenez en main une carte aléatoire de votre cimetière. | Reprenez en main 1 carte aléatoire de votre cimetière. |
| Moisson | Pioche deux cartes de deck aléatoires. | Piochez 2 cartes de decks aléatoires. |
| Toile | Invoque 2 jetons Araignée sur votre zone de déploiement. | Invoquez 2 jetons Araignée sur votre zone de déploiement. |
| Privation | Le pion ciblé perd ses passifs et ses actifs. | Un pion perd ses passifs et ses actifs. |
| Tour de passe-passe | Échangez la position de deux pions adverses (hors Empereurs). | Échangez la position de 2 pions adverses. |
| Temple de Khim Tay | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay.<br>Actif : Gagne 1 d'une faveur aléatoire. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay.<br>Actif : gagnez 1 faveur aléatoire. |
| Nid d'araignées | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay.<br>Actif : payez 2 faveurs Khim Tay pour invoquer un jeton Araignée. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay.<br>Actif : payez 2 faveurs Khim Tay pour invoquer 1 jeton Araignée sur votre zone de déploiement. |
| Pâturage éternel | Passif : au début de votre tour, gagnez 1 / 2 / 3 $.<br>Actif : payez 2 $ pour reprendre en main un pion aléatoire de votre cimetière. | Passif : au début de votre tour, gagnez 1 / 2 / 3 PO.<br>Actif : payez 2 PO pour reprendre en main 1 pion aléatoire de votre cimetière. |
| Cité des exilés | Passif : au début de votre tour, gagnez 1 reroll.<br>Actif : défaussez une carte de votre main pour en piocher une. | Passif : au début de votre tour, gagnez 1 Prière.<br>Actif : défaussez 1 carte pour piocher 1 carte. |
| Ruth | Passif : à son arrivée, ses ATK et PV deviennent ceux du pion ayant le plus de PV sur le plateau (Empereurs exclus). | Passif : à son arrivée, son ATK et ses PV deviennent ceux du pion qui a le plus de PV. |
| Kal'Go | Actif : Gagne 1 d'une faveur aléatoire.<br>Actif : Octroie un bonus de +1 ATK et +1 PV à un pion ou empereur allié aléatoire. | Actif : gagnez 1 faveur aléatoire.<br>Actif : un pion ou Empereur allié aléatoire gagne +1 ATK et +1 PV. |
| Loup Le Baud | Passif : gagne +1 ATK pour chaque carte que vous piochez.<br>Actif : Pioche une carte d'un deck aléatoire. | Passif : ce pion gagne +1 ATK pour chaque carte que vous piochez.<br>Actif : piochez 1 carte d'un deck aléatoire. |
| Amon Akar | Passif : lorsque ce pion meurt, la case où il se trouve est détruite (aucun pion ne peut plus y entrer, sauf Vol). | Passif : à sa mort, sa case est détruite. |
| Etel Lefeuvre-Lelenya | Passif : gagne +1 ATK chaque fois qu'un pion allié meurt.<br>Actif : sacrifiez un pion allié. | Passif : ce pion gagne +1 ATK chaque fois qu'un pion allié meurt.<br>Actif : sacrifiez un pion allié. |
| Sirius Brimstone | Passif : Blindé, Ancré.<br>Passif : Se soigne de 2 pv à la fin du tour | Passif : Blindé, Ancré.<br>Passif : à la fin de votre tour, se soigne de 2 PV. |
| Umis Grise, l'Oeil du Chaos | Passif : Scan<br>Actif : Chaque joueur pioche une carte d'un deck aléatoire. | Passif : Scan.<br>Actif : chaque joueur pioche 1 carte d'un deck aléatoire. |
| Bénédiction Zal'Dry | Octroie : Double attaque et Explosif à un pion ou empereur allié. | Un pion ou Empereur allié gagne Double attaque et Explosif. |
| Don de mort | Tue un pion adverse. | Éliminez un pion adverse. |
| Destruction | Détruit un bâtiment adverse. | Détruisez un bâtiment adverse. |
| Couvée | Invoque 4 jetons Araignée sur votre zone de déploiement. | Invoquez 4 jetons Araignée sur votre zone de déploiement. |
| Muraille noire | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay.<br>Actif : payez 3 faveurs Khim Tay pour invoquer un jeton Muraille (pion bâtiment de 5 PV) : vos pions peuvent attaquer par-dessus la Muraille comme s'ils avaient Rayon X. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay.<br>Actif : payez 3 faveurs Khim Tay pour invoquer 1 jeton Muraille (pion bâtiment de 5 PV). Vos pions attaquent par-dessus la Muraille. |
| Cité des corbeaux | Passif : au début de votre tour, gagnez 1 / 2 / 3 $.<br>Actif : copie l'actif d'un bâtiment adverse. | Passif : au début de votre tour, gagnez 1 / 2 / 3 PO.<br>Actif : utilisez l'actif d'un bâtiment adverse en payant son coût. |
| Slaviri | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay ou Filitus.<br>Actif : octroie Bouclier à un pion ou empereur allié. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay ou Filitus.<br>Actif : un pion ou Empereur allié gagne Bouclier. |
| Cité turquoise | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay ou Renanda.<br>Actif : octroie "Rayon X" à un pion ou empereur alliée. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay ou Renanda.<br>Actif : un pion ou Empereur allié gagne Rayon X. |
| Lila, l'enfant perdue | Passif : vos pions Araignée ont +2 ATK.<br>Actif : invoque 3 jetons Araignée sur votre zone de déploiement. | Passif : vos jetons Araignée ont +2 ATK.<br>Actif : invoquez 3 jetons Araignée sur votre zone de déploiement. |
| Saa Vie | Passif : coûte 1 faveur de moins pour chaque carte dans votre cimetière.<br>Actif : invoque une carte aléatoire du cimetière | Passif : coûte 1 faveur de moins par carte dans votre cimetière.<br>Actif : invoquez gratuitement 1 pion aléatoire de votre cimetière. |
| Sarar | Passif : Camouflage.<br>Actif : la prochaine carte que vous jouez de votre main ce tour est gratuite. | Passif : Camouflage.<br>Actif : la prochaine carte que vous jouez ce tour est gratuite. |
| Kalvan - La justice et le crime | Passif : à son arrivée, gagne le passif et l'actif d'un pion allié ou adverse. | Passif : à son arrivée, copie les passifs et les actifs d'un autre pion. |
| Amrar'Ga | Passif : Rayon X.<br>Passif : peut cibler une case vide ; la case est alors détruite. | Passif : Rayon X.<br>Passif : peut attaquer une case vide pour la détruire. |
| Puissance de Darpha | Octroie X PV et ATK à une pion ou empereur. | Un pion ou Empereur gagne +X ATK et +X PV. |
| Possession | Prend le contrôle d'un pion adverse. | Prenez le contrôle d'un pion adverse. |
| Les trois cœurs d'Animenor | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay.<br>Actif : inflige 2 dégâts à tous les pions et Empereurs adverses situés dans votre moitié du plateau. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay.<br>Actif : infligez 2 dégâts aux pions et Empereurs adverses situés dans votre moitié du plateau. |
| Crypte de la Cité Eternelle | Passif : au début de votre tour, gagnez 1 / 2 / 3 $.<br>Actif : invoquez gratuitement un pion aléatoire de votre cimetière. | Passif : au début de votre tour, gagnez 1 / 2 / 3 PO.<br>Actif : invoquez gratuitement 1 pion aléatoire de votre cimetière. |
| Âpreté | Actif : Gagne indéfiniment un mot clé aléatoire. | Actif : ce pion gagne 1 mot-clé aléatoire. |

## Héra (41 cartes réécrites sur 52)

| Carte | Avant | Après |
| --- | --- | --- |
| Chef de guerre | Passif : vos autres pions ou empereurs +1 ATK. | Passif : vos autres pions et Empereurs ont +1 ATK. |
| Guerrier | Passif : lorsque ce pion meurt, sa case devient infectée. | Passif : à sa mort, sa case devient infectée. |
| Répandeur de peste | Actif : infecte une case située à 3 cases ou moins de ce pion. | Actif : infectez 1 case située à 3 cases ou moins de ce pion. |
| Guerrier Zal'Dry | Passif : gagne +1 PV chaque fois qu'il entre sur une case infectée. | Passif : ce pion gagne +1 PV chaque fois qu'il entre sur une case infectée. |
| Archer de sang | Passif : lorsque ce pion élimine un pion adverse, sa case devient infecté. | Passif : quand ce pion élimine un pion adverse, la case de ce pion adverse devient infectée. |
| Sac de chair | Actif : s'inflige 2 dégâts pour soigner un pion allié de 2 PV. | Actif : infligez 2 dégâts à ce pion pour soigner un autre pion allié de 2 PV. |
| Saignée | Infligez 3 dégâts à un pion ou empereur. S'il meurt, la case devient infecté. | Infligez 3 dégâts à un pion ou Empereur. S'il meurt, sa case devient infectée. |
| Pandémie | Infecte trois cases. | Infectez 3 cases. |
| Élixir de corruption | Octroie un mot-clé aléatoire à un pion ; s'il l'a déjà, il gagne +1 ATK et +1 PV.<br>Il devient Corrompu et perd ses autres types. | Un pion gagne 1 mot-clé aléatoire ; s'il l'a déjà, il gagne +1 ATK et +1 PV.<br>Il devient Corrompu et perd ses autres types. |
| Offrande sanglante | Sacrifiez un pion allié : infligez ses PV restants en dégâts à un pion adverse. | Sacrifiez un pion allié pour infliger ses PV en dégâts à un pion adverse. |
| Renfort Zal'Dry | Invoque 2 jetons Zal'Dry sur votre zone de déploiement. | Invoquez 2 jetons Zal'Dry sur votre zone de déploiement. |
| Charnier | Octroie +1ATK et +1PV à tous vos pions et empereurs. | Vos pions et Empereurs gagnent +1 ATK et +1 PV. |
| Terreur | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Héra.<br>Actif : payez 2 faveurs Héra pour invoquer un jeton Zal'Dry. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Héra.<br>Actif : payez 2 faveurs Héra pour invoquer 1 jeton Zal'Dry sur votre zone de déploiement. |
| Fosse aux cadavres | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Héra.<br>Actif : sacrifiez un de vos pions pour piocher une carte d'un deck aléatoire | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Héra.<br>Actif : sacrifiez un pion allié pour piocher 1 carte d'un deck aléatoire. |
| Champ pestiféré | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Héra.<br>Actif : infectez une case sur la colonne de ce bâtiment. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Héra.<br>Actif : infectez 1 case de la colonne de ce bâtiment. |
| Cuves de sang | Passif : au début de votre tour, gagnez 1 / 2 / 3 $.<br>Actif : un pion ou Empereur allié gagne +1 ATK. | Passif : au début de votre tour, gagnez 1 / 2 / 3 PO.<br>Actif : un pion ou Empereur allié gagne +1 ATK. |
| Autel du sacrifice | Passif : au début de votre tour, gagnez 1 reroll.<br>Actif : infligez 1 dégât à l'un de vos Empereurs pour gagner 2 faveurs aléatoires. | Passif : au début de votre tour, gagnez 1 Prière.<br>Actif : infligez 1 dégât à un de vos Empereurs pour gagner 2 faveurs aléatoires. |
| Porteur d'hépo | Passif : les cases par lesquelles ce pion passe deviennent infectées pour le reste de la partie.<br>Passif : Vol. | Passif : les cases où ce pion entre deviennent infectées.<br>Passif : Vol. |
| Bête d'Hépo | Passif : Rapide, Vol<br>Actif : Peut se déplacer de nouveau. | Passif : Rapide, Vol.<br>Actif : ce pion peut se déplacer de nouveau. |
| Le fléau - Maladie vivante | Passif : à son arrivée, son ATK et PV deviennent égaux aux nombres de cases infectées sur le plateau. | Passif : à son arrivée, son ATK et ses PV deviennent égaux au nombre de cases infectées. |
| Amélia Rasdera | Actif : infligez 3 dégâts à votre Empereur pour que ce pion gagne +3 ATK et +3 PV. | Actif : infligez 3 dégâts à un de vos Empereurs pour que ce pion gagne +3 ATK et +3 PV. |
| Recousue | Passif : lorsque ce pion meurt, il retourne dans votre main. | Passif : à sa mort, ce pion retourne dans votre main. |
| Traqueur de la meute | Passif : Double attaque.<br>Passif : chaque attaque repousse la cible d'une case et fait avancer ce pion d'une case. | Passif : Double attaque.<br>Passif : après avoir attaqué, repousse sa cible de 1 case, puis avance de 1 case. |
| Ba'Hal, lieutenant Zal'Dry | Actif : Invoque un jeton Zal'Dry dans votre zone de déploiement. | Actif : invoquez 1 jeton Zal'Dry sur votre zone de déploiement. |
| Scarification | Octroie le passif suivant à votre empereur :<br>"à chaque fois que ce pion subit des dégâts, pioche une carte". | Un de vos Empereurs gagne : « Chaque fois qu'il subit des dégâts, piochez 1 carte. » |
| Clonage | Invoquez une copie exacte d'un de vos pions en jeu (hors pions bâtiments). | Invoquez une copie exacte d'un de vos pions (hors pions bâtiments). |
| Pacte de sang | Jusqu'à la fin de ce tour, les dégâts que subit votre Empereur sont subis à sa place par l'Empereur adverse de votre choix. | Ce tour, les dégâts infligés à un de vos Empereurs sont subis à sa place par un Empereur adverse. |
| Portail de Morgul | Passif : au début de votre tour, gagnez 1 / 2 / 3 $.<br>Actif : invoque un jeton Être du néant sur votre zone de déploiement, dans la colonne de ce bâtiment. L'Être du néant est une 4/3 avec Vol et Bouclier. | Passif : au début de votre tour, gagnez 1 / 2 / 3 PO.<br>Actif : invoquez 1 jeton Être du néant (4 ATK, 3 PV, Vol, Bouclier) sur votre zone de déploiement, dans la colonne de ce bâtiment. |
| Portail de Rasdanar | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Héra.<br>Actif : payez 8 faveurs Héra pour piocher le premier pion d'un deck aléatoire et l'invoquer gratuitement dans votre zone de déploiement. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Héra.<br>Actif : payez 8 faveurs Héra pour piocher le premier pion d'un deck aléatoire et l'invoquer gratuitement sur votre zone de déploiement. |
| Cité Rouge | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Héra ou Khim Tay.<br>Actif : reprenez en main un pion aléatoire de votre cimetière ; il coûte 1 faveur de plus. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Héra ou Khim Tay.<br>Actif : reprenez en main 1 pion aléatoire de votre cimetière ; il coûte 1 faveur de plus. |
| Framansia | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Héra ou Filitus.<br>Actif : soigne un pion ou empereur d'autant que vous avez de pion. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Héra ou Filitus.<br>Actif : soignez un pion ou Empereur d'autant de PV que vous avez de pions. |
| Zajaex'us | Passif : à son arrivée, sacrifie votre Faux-Empereur pour gagner +6 ATK et +6 PV. | Passif : à son arrivée, sacrifiez votre Faux-Empereur pour que ce pion gagne +6 ATK et +6 PV. |
| Lisvall'Ba, la peste vivante | Passif : à son arrivée, retire toutes les cases infectées du plateau et les compte.<br>Passif : à sa mort, inflige 1 dégât par case retirée à tous les pions non Corrompus.<br>Actif : se sacrifie. | Passif : à son arrivée, retirez toutes les cases infectées et comptez-les.<br>Passif : à sa mort, infligez 1 dégât par case retirée à tous les pions non Corrompus.<br>Actif : sacrifiez ce pion. |
| Za'Lelelele | Passif : vos jetons Zal'Dry ont +1 ATK et +1 PV.<br>Actif : invoque 2 jetons Zal'Dry. | Passif : vos jetons Zal'Dry ont +1 ATK et +1 PV.<br>Actif : invoquez 2 jetons Zal'Dry sur votre zone de déploiement. |
| Cauchemar | Passif : à son arrivée, ses ATK et PV deviennent égaux au nombre de pions dans les cimetières (le votre et celui de votre adversaire).<br>Passif : Ancré. | Passif : à son arrivée, son ATK et ses PV deviennent égaux au nombre de pions dans les 2 cimetières.<br>Passif : Ancré. |
| Umburz, la contagion | Passif : Peut utiliser son actif une fois supplémentaire.<br>Actif : Infecte une case sur le plateau. | Passif : peut utiliser son actif 2 fois par tour.<br>Actif : infectez 1 case. |
| Grande peste | Infligez 4 dégâts à tous les pions et Empereurs du plateau. | Infligez 4 dégâts à tous les pions et Empereurs. |
| Usurpation | Invoquez un Faux-Empereur, puis mélangez tous vos Empereurs face cachée. | Invoquez 1 Faux-Empereur, puis mélangez tous vos Empereurs face cachée. |
| Éveil des pierres | Tous vos bâtiments deviennent des pions bâtiments : ils avancent de 2 cases, gagnent autant d'ATK que de PV, gardent production et actif et se déplacent comme un Guerrier (2 H V, portée 1 H V). | Vos bâtiments deviennent des pions bâtiments : ils avancent de 2 cases, gagnent autant d'ATK que de PV, gardent production et actif et se déplacent comme un Guerrier (2 H V, portée 1 H V). |
| Cité de Sang | Passif : au début de votre tour, gagnez 1 / 2 / 3 $.<br>Actif : infligez 2 dégâts à un Empereur. | Passif : au début de votre tour, gagnez 1 / 2 / 3 PO.<br>Actif : infligez 2 dégâts à un Empereur. |
| Rosariel, l'enfant maudit | Actif : inflige 3 points de dégâts à un pion ou empereur (vous compris) aléatoire sauf ce pion. | Actif : infligez 3 dégâts à un autre pion ou Empereur aléatoire, allié ou adverse. |

## Filitus (42 cartes réécrites sur 52)

| Carte | Avant | Après |
| --- | --- | --- |
| Chevalier | Passif : lorsque ce pion meurt invoque à son emplacement un token arbre. | Passif : à sa mort, invoquez 1 jeton Arbre sur sa case. |
| Guerrier | Passif : Blindé | Passif : Blindé. |
| Archer | Actif : soigne 1 PV à un pion ou empereur allié. | Actif : soignez un pion ou Empereur allié de 1 PV. |
| Frère soigneur | Actif : soignez 2 PV à un pion ou Empereur allié adjacent. | Actif : soignez un pion ou Empereur allié adjacent de 2 PV. |
| Porte-étendard | Passif : vos autres pions et empereurs ont +2 PV. | Passif : vos autres pions et Empereurs ont +2 PV. |
| Nouveau Huvry'Or | Passif : gagne +1ATK et +1PV pour chaque pion alliée qui meurt. | Passif : ce pion gagne +1 ATK et +1 PV chaque fois qu'un pion allié meurt. |
| Forêt | Invoque deux jeton arbres. | Invoquez 2 jetons Arbre. |
| Veille sacrée | Le pion ciblé ne peut ni se déplacer, ni attaquer, ni utiliser son actif pendant son prochain tour. | Un pion ne peut ni se déplacer, ni attaquer, ni utiliser son actif pendant son prochain tour. |
| Floraison | Gagne 4 faveurs aléatoires. | Gagnez 4 faveurs aléatoires. |
| Grâce collective | Soignez 2 PV à tous vos pions, bâtiments et empereur, puis piochez une carte. | Soignez vos pions, bâtiments et Empereurs de 2 PV, puis piochez 1 carte. |
| Sceau de garde | Un pion ou Empereur allié gagne Blindé, Magnétique. | Un pion ou Empereur allié gagne Blindé et Magnétique. |
| Inflation | Les cartes de votre adversaire coute +2$ jusqu'au prochain tour. | Jusqu'à votre prochain tour, les cartes de votre adversaire coûtent 2 PO de plus. |
| Arfia | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Filitus.<br>Actif : payez X faveurs Filitus pour soigner X PV à un pion ou empereur allié. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Filitus.<br>Actif : payez X faveurs Filitus pour soigner un pion ou Empereur allié de X PV. |
| Staria | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Filitus.<br>Actif : payez 2 faveurs Filitus pour piocher une carte. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Filitus.<br>Actif : payez 2 faveurs Filitus pour piocher 1 carte. |
| Temple des Dix | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Filitus.<br>Actif : payer 1, 2 ou 3 pour obtenir autant d'une faveurs aléatoire autre que Filitus. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Filitus.<br>Actif : payez 1, 2 ou 3 faveurs Filitus pour gagner autant de faveurs d'un autre deck aléatoire. |
| Honneur | Passif : au début de votre tour, gagnez 1 / 2 / 3 $.<br>Actif : octroie à un pion ou Empereur allié +1 ATK et +1 PV. | Passif : au début de votre tour, gagnez 1 / 2 / 3 PO.<br>Actif : un pion ou Empereur allié gagne +1 ATK et +1 PV. |
| Remparts de la cité | Passif : au début de votre tour, gagnez 1 reroll.<br>Passif : au début de votre tour, soigne tous vos bâtiments de 2 PV. | Passif : au début de votre tour, gagnez 1 Prière.<br>Passif : au début de votre tour, soignez vos bâtiments de 2 PV. |
| Moxya des larmes | Passif : vos tokens arbres ont +3PV<br>Actif : invoque un token arbre. | Passif : vos jetons Arbre ont +3 PV.<br>Actif : invoquez 1 jeton Arbre. |
| Trébuchet | Passif : Rayon X.<br>Passif : ses dégâts aux bâtiments sont doublés. | Passif : Rayon X.<br>Passif : inflige des dégâts doublés aux bâtiments et aux pions bâtiments. |
| Tehual - Messager des dieux | Passif : une fois par tour, quand un pion allié est soigné, piochez une carte. | Passif : une fois par tour, quand un pion allié est soigné, piochez 1 carte. |
| Erik De Fontaine | Passif : les cartes de votre adversaire coûtent 1 $ de plus. | Passif : les cartes de votre adversaire coûtent 1 PO de plus. |
| Grâce | Passif : les dégâts subis par les pions alliés adjacents sont subis par ce pion à leur place. | Passif : subit à leur place les dégâts infligés aux pions alliés adjacents. |
| Capitaine Kraes Miakrevi | Passif : Magnétique.<br>Actif : attirez un pion jusqu'à 5 cases en ligne droite. | Passif : Magnétique.<br>Actif : attirez jusqu'à ce pion un pion situé en ligne droite à 5 cases ou moins. |
| Résurrection | Invoquez gratuitement un pion aléatoire de votre cimetière. | Invoquez gratuitement 1 pion aléatoire de votre cimetière. |
| Reconstruction | Détruisez un de vos bâtiments, puis prenez dans le deck de votre choix le premier bâtiment de même rareté et posez-le gratuitement. | Détruisez un de vos bâtiments, puis posez gratuitement le premier bâtiment de même rareté du deck de votre choix. |
| Premier Arbre | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Filitus.<br>Actif : payez 3 faveurs Filitus pour invoquer un jeton Arbre sur votre moitié du plateau. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Filitus.<br>Actif : payez 3 faveurs Filitus pour invoquer 1 jeton Arbre. |
| Belleville | Passif : au début de votre tour, gagnez 1 / 2 / 3 $.<br>Actif : payez 3 $ pour piocher le premier bâtiment du deck de votre choix. | Passif : au début de votre tour, gagnez 1 / 2 / 3 PO.<br>Actif : payez 3 PO pour piocher le premier bâtiment du deck de votre choix. |
| Mer des Hommes | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Filitus ou Khim Tay.<br>Actif : défausse une carte de votre main pour défausser une carte aléatoire de votre adversaire. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Filitus ou Khim Tay.<br>Actif : défaussez 1 carte pour que votre adversaire défausse 1 carte aléatoire. |
| SangRoyal | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Filitus ou Héra.<br>Actif : sacrifiez un pion allié pour soigner 2 PV à tous vos autres pions. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Filitus ou Héra.<br>Actif : sacrifiez un pion allié pour soigner vos autres pions de 2 PV. |
| Rodrygue IV Roi des hommes | Passif : Riposte, Bouclier, Blindé.<br>Actif : regagne Bouclier. | Passif : Riposte, Bouclier, Blindé.<br>Actif : ce pion regagne Bouclier. |
| Colette du bois | Passif : Dès qu'un autre pion allié gagne de l'attaque ou des PV, ce pion pagne +1ATK et +1PV.<br>Actif : transfère tous ses bonus à un pion allié adjacent. | Passif : chaque fois qu'un autre pion allié gagne de l'ATK ou des PV, ce pion gagne +1 ATK et +1 PV.<br>Actif : transférez tous les bonus de ce pion à un pion allié adjacent. |
| Eraserias - Père des Gardiens | Passif : ne peut ni attaquer ni se déplacer.<br>Passif : +1 PV chaque fois qu'un pion ou empereur allié est soigné.<br>Actif : si elle a au moins 20 PV, éliminez l'Empereur ciblé, puis tuez Eraserias | Passif : ne peut ni attaquer ni se déplacer.<br>Passif : ce pion gagne +1 PV chaque fois qu'un pion ou Empereur allié est soigné.<br>Actif : si ce pion a au moins 20 PV, éliminez un Empereur, puis ce pion. |
| Mélène - Mère des Natures. | Actif : Invoque deux token arbre.<br>Actif : inflige 3 points de dégâts aux pions et Empereurs adverses situés à 1 case autour de vos jetons Arbre. | Actif : invoquez 2 jetons Arbre.<br>Actif : infligez 3 dégâts aux pions et Empereurs adverses dans les 8 cases autour de vos jetons Arbre. |
| L'Humanité | Passif : Blindé, Vol.<br>Passif : les cases adjacentes à ce pion sont considérés pour vous comme des zones de déploiements. | Passif : Blindé, Vol.<br>Passif : vos pions peuvent être déployés sur les cases adjacentes à ce pion. |
| Constante Desäng | Passif : Camouflage.<br>Actif : gagnez de 1 à 2 de faveur de chacun des 4 decks. | Passif : Camouflage.<br>Actif : gagnez 1 ou 2 faveurs (aléatoire) de chacun des 4 decks. |
| Ahvaïn | Passif : Bouclier, Rapide.<br>Passif : se soigne entièrement chaque fois qu'il élimine un pion. | Passif : Bouclier, Rapide.<br>Passif : quand ce pion élimine un pion, il se soigne entièrement. |
| L'épée Vie | Votre Empereur gagne +6 PV et +3 ATK et devient de type Dieu. | Un de vos Empereurs gagne +3 ATK et +6 PV et devient de type Dieu. |
| Croissance | Doublez les ATK et les PV d'un de vos pions. | Doublez l'ATK et les PV d'un de vos pions. |
| Souffle de vie | Soignez entièrement tous vos pions et Empereurs. | Soignez entièrement vos pions et Empereurs. |
| Sanctuaire inviolable | Double le nombre de vos tokens, vous les invoquer sur votre zone de déploiement. | Doublez le nombre de vos jetons : les nouveaux sont invoqués sur votre zone de déploiement. |
| Filitu'Hoi | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Filitus.<br>Passif : au début de votre tour, donne +2PV à vos empereurs. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Filitus.<br>Passif : au début de votre tour, vos Empereurs gagnent +2 PV. |
| Agiastiada | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Filitus, Héra ou Khim Tay.<br>Actif : jusqu'à votre prochain tour, tous vos pions gagnent Bouclier (1 faveurs Filitus), Riposte (1 faveurs Héra) ou Camouflage (1 faveurs Khim Tay). | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Filitus, Héra ou Khim Tay.<br>Actif : jusqu'à votre prochain tour, tous vos pions gagnent Bouclier (1 faveur Filitus), Riposte (1 faveur Héra) ou Camouflage (1 faveur Khim Tay). |

## Renanda (43 cartes réécrites sur 52)

| Carte | Avant | Après |
| --- | --- | --- |
| Pirate de la Baie | Passif : Rapide.<br>Passif : après avoir attaqué, repousse sa cible d'une case. | Passif : Rapide.<br>Passif : après avoir attaqué, repousse sa cible de 1 case. |
| Roublard | Passif : lorsque ce pion meurt, posez un piège Bombe sur sa case souhaité. | Passif : à sa mort, posez 1 piège Bombe sur la case de votre choix. |
| Arquebusier de la Baie | Passif : Double attaque<br>Passif : peut se déplacer d'une case après avoir attaqué. | Passif : Double attaque.<br>Passif : peut se déplacer de 1 case après avoir attaqué. |
| Mécanicienne de bord | Actif : déplacez un pion ou Empereur alliée d'une case. | Actif : déplacez un pion ou Empereur allié de 1 case. |
| Bombe vivante | Passif : lorsque ce pion meurt, il inflige 3 dégâts dans un carré d'une case autour.<br>Actif : se détruit. | Passif : à sa mort, infligez 3 dégâts dans les 8 cases autour de ce pion.<br>Actif : sacrifiez ce pion. |
| Abordeur | Passif : Rapide.<br>Passif : les attaques de ce pion repousse de 3 cases. | Passif : Rapide.<br>Passif : après avoir attaqué, repousse sa cible de 3 cases. |
| Sirène de l'Océan Nash | Passif : Magnétique.<br>Actif : attirez à son contact un pion adverse situé en ligne droite à 3 cases ou moins. | Passif : Magnétique.<br>Actif : attirez jusqu'à ce pion un pion adverse situé en ligne droite à 3 cases ou moins. |
| Contrebandière | Passif : Camouflage.<br>Actif : échangez une carte de votre main avec une carte au hasard de la main adverse. | Passif : Camouflage.<br>Actif : échangez 1 carte de votre main avec 1 carte aléatoire de la main adverse. |
| Chaîne d'ancre | Jusqu'à la fin de son prochain tour, le pion ciblé ne peut plus se déplacer. | Un pion ne peut pas se déplacer jusqu'à la fin de son prochain tour. |
| Poudre noire | Un pion allié gagne +2 ATK, puis piochez une carte. | Un pion allié gagne +2 ATK, puis piochez 1 carte. |
| Bombe | Posez un piège Bombe sur une case hors des zones de déploiement : le premier pion qui y entre subit 3 dégâts. | Posez 1 piège Bombe sur une case hors des zones de déploiement : le premier pion qui y entre subit 3 dégâts. |
| Téléphérique | Échangez la position de vos deux Empereurs. | Échangez la position de vos 2 Empereurs. |
| Harnais volant | Un pion allié gagne Vol et +1 déplacement, puis piochez une carte. | Un pion allié gagne Vol et +1 déplacement, puis piochez 1 carte. |
| Poison | Inflige 1 points de dégâts à un pion ou empereur. Si ce sort cible un empereur, il revient dans votre main à la fin du tour. | Infligez 1 dégât à un pion ou Empereur. Si la cible est un Empereur, ce sort revient dans votre main à la fin du tour. |
| Kraken | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Renanda.<br>Actif : attire ou repousse de 2 cases un pion situé dans la colonne de ce bâtiment. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Renanda.<br>Actif : attirez ou repoussez de 2 cases un pion de la colonne de ce bâtiment. |
| Bateau pirate | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Renanda.<br>Actif : infligez 1 dégât au premier pion adverse dans la colonne de ce bâtiment. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Renanda.<br>Actif : infligez 1 dégât au premier pion adverse de la colonne de ce bâtiment. |
| Poi | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Renanda.<br>Actif : payez 2 faveurs Renanda pour poser un piège Bombe. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Renanda.<br>Actif : payez 2 faveurs Renanda pour poser 1 piège Bombe. |
| Baie des confédérés | Passif : au début de votre tour, gagnez 1 reroll.<br>Actif : un pion allié utilise son actif une seconde fois ce tour. | Passif : au début de votre tour, gagnez 1 Prière.<br>Actif : un pion allié utilise son actif une seconde fois ce tour. |
| Citadelle des Nuages | Passif : au début de votre tour, gagnez 1 / 2 / 3 $.<br>Actif : un pion allié gagne Vol jusqu'à votre prochain tour. | Passif : au début de votre tour, gagnez 1 / 2 / 3 PO.<br>Actif : un pion allié gagne Vol jusqu'à votre prochain tour. |
| Le pirate aux fleurs | Passif : se téléporte symétriquement au pion attaqué. | Passif : après avoir attaqué, se téléporte de l'autre côté de sa cible. |
| Leopold De Ponce | Passif : lorsque Leopold De Ponce arrive sur le plateau invoque un faux Leopold.<br>Actif : échangez de place avec votre double. | Passif : à son arrivée, invoquez un faux Leopold.<br>Actif : échangez la position de ce pion et de son double. |
| Le Sinathesïa | Passif : Blindé<br>Passif : vos pions peuvent être déployés sur les cases adjacentes au Sinathesïa. | Passif : Blindé.<br>Passif : vos pions peuvent être déployés sur les cases adjacentes à ce pion. |
| Vasile Davorin | Actif : Infecte une case.<br>Actif : Pose un piège Bombe. | Actif : infectez 1 case.<br>Actif : posez 1 piège Bombe. |
| Ymrid, premier Huvry'Or | Passif : si ce pion arrive sur la dernière ligne, il gagne immédiatement +15 ATK et +15PV. | Passif : quand ce pion entre sur la dernière rangée, il gagne +15 ATK et +15 PV. |
| Nouveau départ | Chaque joueur se défausse de sa main et pioche cinq cartes de deck aléatoires. | Chaque joueur défausse sa main, puis pioche 5 cartes de decks aléatoires. |
| Surchauffe | Infligez X dégâts à un pion. Si X vaut 5 ou plus, les 4 cases voisines de la cible subissent aussi X dégâts. | Infligez X dégâts à un pion. Si X vaut 5 ou plus, les 4 cases adjacentes à la cible subissent aussi X dégâts. |
| Inversement | Inverse l'attaque et la vie d'un pion. | Échangez l'ATK et les PV d'un pion. |
| Port des bandits | Passif : au début de votre tour, gagnez 1 / 2 / 3 $.<br>Actif : vole 1$ à votre adversaire. | Passif : au début de votre tour, gagnez 1 / 2 / 3 PO.<br>Actif : volez 1 PO à votre adversaire. |
| Port des aventuriers | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Renanda.<br>Passif : vos pions situés dans la colonne de ce batiment ont +1 déplacement | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Renanda.<br>Passif : vos pions situés dans la colonne de ce bâtiment ont +1 déplacement. |
| Silence | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Renanda ou Héra.<br>Actif : Votre limite de déplacement est de 6 pendant ce tour. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Renanda ou Héra.<br>Actif : ce tour, vous pouvez déplacer jusqu'à 6 pions. |
| Meerymah, tueuse de dieu | Passif : Camouflage, Bouclier, Rapide<br>Passif : Si ce pion tue un pion adverse, il peut se déplacer et attaquer de nouveau | Passif : Camouflage, Bouclier, Rapide.<br>Passif : quand ce pion élimine un pion adverse, il peut se déplacer et attaquer de nouveau. |
| Désespoir | Passif : Vous gagnez la partie au début de votre prochain tour. | Passif : vous gagnez la partie au début de votre prochain tour. |
| Rotas Qhat | Passif : Blindé.<br>Passif : après chacun de ses déplacements, repousse d'une case les pions adverses adjacents. | Passif : Blindé.<br>Passif : après s'être déplacé, repousse de 1 case les pions adverses adjacents. |
| Neona Raxh | Passif : Inflige un dégâts à un pion ou empereur adverse lorsque vous piochez une carte.<br>Actif : Pioche une carte d'un deck aléatoire. | Passif : chaque fois que vous piochez 1 carte, infligez 1 dégât à un pion ou Empereur adverse.<br>Actif : piochez 1 carte d'un deck aléatoire. |
| Piston de mort | Passif : Blindé.<br>Passif : les pions adverses adjacents à ce pion subissent 30 points de dégâts. | Passif : Blindé.<br>Passif : les pions adverses adjacents à ce pion subissent 30 dégâts. |
| Ödos - Père des titans | Actif : tous vos pions avancent d'une case et tous les pions adverses reculent d'une case. | Actif : tous vos pions avancent de 1 case et tous les pions adverses reculent de 1 case. |
| Errol | Passif : Peut utiliser son actif une fois supplémentaire.<br>Actif : pose un piège Bombe sur une case. | Passif : peut utiliser son actif 2 fois par tour.<br>Actif : posez 1 piège Bombe. |
| Rouage sacré | Le prochain sort que vous jouez ce tour est joué deux fois. | Le prochain sort que vous jouez ce tour est joué 2 fois. |
| Longue vue | Tous vos pions gagnent +3 de portée ce tour. | Ce tour, tous vos pions ont +3 portée. |
| Savoir multiple | Piochez une carte pour chaque type de faveur que vous possédez (4 au maximum). | Piochez 1 carte par type de faveur que vous possédez. |
| Grande marée | Repoussez tous les pions adverses de 3 cases vers leur camp, puis faites avancer tous vos pions de 2 cases. | Repoussez tous les pions adverses de 3 cases vers leur camp, puis tous vos pions avancent de 2 cases. |
| Hodora | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Renanda.<br>Passif : la 3e rangée de votre côté devient aussi une zone de déploiement pour vos pions. | Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Renanda.<br>Passif : votre 3e rangée est aussi une zone de déploiement pour vos pions. |
| La Bourde | Passif : au début de votre tour, gagnez 1 / 2 / 3 $.<br>Passif : vous pouvez déclencher jusqu'à trois de vos actifs de bâtiment. | Passif : au début de votre tour, gagnez 1 / 2 / 3 PO.<br>Passif : vous pouvez utiliser 3 actifs de bâtiment par tour. |

## Universelles (10 cartes réécrites sur 16)

| Carte | Avant | Après |
| --- | --- | --- |
| Mercenaire | Aucun effet : un soldat solide, jouable sans faveur. | Aucun effet. |
| Garde du corps | Passif : tant qu'il est adjacent à l'un de vos Empereurs, il subit à sa place les dégâts infligés à cet Empereur. | Passif : subit à leur place les dégâts infligés à vos Empereurs adjacents. |
| Émissaire des quatre cours | Actif : lancez 1d4 et gagnez 1 faveur du deck correspondant (1 Khim Tay, 2 Héra, 3 Filitus, 4 Renanda). | Actif : gagnez 1 faveur aléatoire. |
| Bandages de campagne | Soignez 3 PV à votre Empereur, puis piochez une carte. | Soignez un de vos Empereurs de 3 PV, puis piochez 1 carte. |
| Corvée des bâtisseurs | Améliorez gratuitement un de vos bâtiments d'un niveau, puis piochez une carte. | Améliorez gratuitement un de vos bâtiments de 1 niveau, puis piochez 1 carte. |
| Butin de guerre | Piochez une carte d'un deck aléatoire ; vous pouvez la jouer ce tour sans payer son coût. | Piochez 1 carte d'un deck aléatoire ; vous pouvez la jouer gratuitement ce tour. |
| Conseil de guerre | Piochez une carte de chacun des 4 decks. | Piochez 1 carte de chacun des 4 decks. |
| Caserne | Passif : au début de votre tour, gagnez 1 / 2 / 3 $.<br>Actif : payez 2 $ pour invoquer un jeton Milicien sur votre zone de déploiement. | Passif : au début de votre tour, gagnez 1 / 2 / 3 PO.<br>Actif : payez 2 PO pour invoquer 1 jeton Milicien sur votre zone de déploiement. |
| Marché aux armes | Passif : au début de votre tour, gagnez 1 / 2 / 3 $.<br>Actif : payez 2 $ pour gagner 1 faveur du deck de votre choix. | Passif : au début de votre tour, gagnez 1 / 2 / 3 PO.<br>Actif : payez 2 PO pour gagner 1 faveur de votre choix. |
| Place d'armes | Passif : au début de votre tour, gagnez 1 / 2 / 3 $.<br>Actif : piochez le premier pion Humain du deck de votre choix. | Passif : au début de votre tour, gagnez 1 / 2 / 3 PO.<br>Actif : piochez le premier pion Humain du deck de votre choix. |

Total : 180 cartes réécrites ; les 44 autres avaient déjà la bonne tournure.
