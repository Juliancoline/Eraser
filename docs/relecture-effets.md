# Relecture des effets structurés

Fichier produit par `node outils/verifier-effets.mjs --rapport` : ne pas le modifier à la main.

## Avancement

| Deck | Cartes | Traduites | À relire | Effets spéciaux |
| --- | --- | --- | --- | --- |
| Khim Tay | 54 | 40 | 13 | 1 |
| Héra | 54 | 42 | 9 | 3 |
| Filitus | 54 | 45 | 8 | 1 |
| Renanda | 54 | 32 | 21 | 1 |
| Universelles | 16 | 13 | 3 | 0 |
| Récompenses | 2 | 0 | 2 | 0 |
| Empereurs | 12 | 9 | 3 | 0 |
| **Total** | **246** | **181** | **59** | **6** |

Erreurs de vérification : 0. Textes modifiés depuis la traduction : 0.

## Questions générales

Les traductions appliquent la proposition en attendant la réponse, puis la réponse de Julian.

- **G1.** « Piochez une carte » sans autre précision : prend-on la carte du dessus d'un deck au choix (proposition), ou fait-on une pioche normale (regarder 3, garder 1) ?
  **Réponse de Julian :** Tout mot-clé « piocher » ne fait piocher qu'une carte (celle du dessus d'un deck au choix) ; regarder 3 cartes n'a lieu qu'à la pioche du début de tour.
- **G2.** « Perd X PV » (cases infectées, Fièvre, Molosse) : est-ce une perte de PV qui ignore Bouclier et Blindé (proposition), ou des dégâts ordinaires ?
  **Réponse de Julian :** Des dégâts ordinaires (Bouclier et Blindé s'appliquent).
- **G3.** Dans le texte des cartes, « pion » exclut-il les Empereurs (proposition, puisque beaucoup de cartes écrivent « pion ou Empereur ») ? Fil du destin précise « hors Empereurs », ce qui laisse penser le contraire.
  **Réponse de Julian :** Les Empereurs sont des pions de type Empereur, mais un effet qui cible « un pion » ne peut pas les viser : il faut que la carte précise « pion ou Empereur ».
- **G4.** « Gagne +X PV » sans durée : bonus permanent qui augmente aussi les PV maximum (proposition) ?
  **Réponse de Julian :** Gagner des PV augmente les PV sans plafond.
- **G5.** Invocation sur la zone de déploiement quand toutes ses cases sont occupées : l'invocation est perdue (proposition) ?
  **Réponse de Julian :** On ne peut simplement pas la jouer : pour jouer la carte, il faut une case de déploiement libre.

## Cartes à relire

Chaque carte est traduite avec l'interprétation indiquée ; il suffit de la confirmer ou de la corriger. Pour répondre, écrire la réponse sous la question : elle sera reportée dans la traduction (champ `reponse`).

### Khim Tay

- **Soldat des cendres** (Commun, Pion) — « Passif : quand ce pion élimine un pion, un bâtiment ou un Empereur, gagnez 2 faveurs de votre choix. »  
  « 2 faveurs de votre choix » : deux faveurs du même deck, ou le deck de chacune au choix ? Interprétation retenue : le joueur choisit le deck de chaque faveur (deux choix, qui peuvent désigner le même deck).
- **Mur** (Commun, Pion) — « Passif : occupe 3 cases en largeur. / Passif : à la fin de votre tour, se soigne de 1 PV. »  
  « À la fin du tour » : à la fin de chaque tour, ou seulement du tour de son propriétaire ? Interprétation retenue : à la fin du tour de son propriétaire seulement. Le soin ne dépasse pas ses PV maximum.
- **Don de portée** (Commun, Sort) — « Un pion ou Empereur allié gagne +1 portée. »  
  « Octroie +1 de portée » : bonus permanent ? Interprétation retenue : oui, +1 case de portée jusqu'à la fin de la partie. Il ne change rien à une portée en L (Etel, Kalvan) ni à un pion sans portée (Mur) : le sort peut les viser, sans effet.
- **Kal'Go** (Rare, Pion) — « Actif : gagnez 1 faveur de la divinité de votre choix. / Actif : un pion ou Empereur allié aléatoire gagne +1 ATK et +1 PV. »  
  Deux actifs : interprétation retenue = un seul des deux par tour. « Un pion ou empereur allié aléatoire » : Kal'Go peut-il se tirer lui-même ? Interprétation retenue : oui, le tirage se fait parmi tous vos pions et vos Empereurs, lui compris ; le bonus est permanent.
- **Sirius Brimstone** (Rare, Pion) — « Passif : Blindé, Ancré. / Passif : à la fin de votre tour, se soigne de 2 PV. »  
  « À la fin du tour » : à la fin de chaque tour, ou seulement du tour de son propriétaire ? Interprétation retenue : à la fin du tour de son propriétaire seulement. Le soin ne dépasse pas ses PV maximum.
- **Destruction** (Rare, Sort) — « Détruisez un bâtiment adverse. »  
  « Un bâtiment adverse » : aussi les pions bâtiments (Mur, Tour, Muraille…) ? Interprétation retenue : non, seulement un bâtiment de la rangée de bâtiments adverse (Don de mort vise les pions, pions bâtiments compris).
- **Lila, l'enfant perdue** (Épique, Pion) — « Passif : vos pions de type Araignée gagnent +2 ATK. / Actif : invoquez 3 jetons Araignée sur votre zone de déploiement. »  
  « Vos pions de type Araignée » : aucun pion n'avait ce type. Interprétation retenue : les jetons Araignée ont reçu le type Araignée (en plus de Créature), ils gagnent donc +2 ATK comme avant. L'Araignée du Val'Helm (type Bête) et le Chevaucheur d'araignée n'en profitent pas. Faut-il leur donner aussi le type Araignée ?
- **Saa Vie** (Épique, Pion) — « Passif : coûte 1 faveur de moins par carte dans votre cimetière. / Actif : invoquez gratuitement 1 pion aléatoire de votre cimetière. »  
  « Invoque une carte aléatoire du cimetière » : quelle carte, de quel cimetière, à quel prix ? Interprétation retenue : un pion tiré au hasard dans votre cimetière, posé gratuitement sur une case libre de votre zone de déploiement, au choix (son effet « à l'arrivée » a lieu). Les sorts et les bâtiments du cimetière ne sont pas tirés.
- **Œil de Khim Tay** (Épique, Sort) — « Un pion ou Empereur gagne +X ATK et +X PV. »  
  « À un pion ou empereur » : allié seulement ? Interprétation retenue : la cible est libre (alliée ou adverse). X est le nombre de faveurs Khim Tay payées ; le bonus (+X ATK et +X PV) est permanent.
- **Possession** (Épique, Sort) — « Prenez le contrôle d'un pion adverse. »  
  « Prend le contrôle d'un pion adverse » : pour combien de temps, et quels pions ? Interprétation retenue : contrôle définitif d'un pion adverse (jeton ou pion bâtiment compris, pas un Empereur ; Camouflage protège). Le pion reste sur sa case et garde son état (PV, bonus, effets en cours) ; il peut agir dès ce tour comme un pion posé ; à sa mort, sa carte va au cimetière du joueur qui le contrôle.
- **Âpreté** (Épique, Pion) — « Actif : ce pion gagne 1 mot-clé aléatoire. »  
  « Gagne indéfiniment un mot-clé aléatoire » : parmi les 12, ou parmi ceux qu'elle n'a pas ? Interprétation retenue : le mot-clé est tiré parmi ceux qu'elle n'a pas à ce moment, et il est permanent. Selon la note de Julian, un Bouclier consommé est perdu comme tout Bouclier : il peut être tiré de nouveau. Avec les 12 mots-clés, l'actif ne peut plus être utilisé.
- **Araignée du Val'Helm** (Commun, Pion) — « Passif : peut être déployé sur une case adjacente à un de vos pions ou Empereurs de type Araignée. »  
  « Adjacente à un pion de type Araignée » : interprétation retenue : les 4 cases en croix autour d'un de vos pions ou Empereurs de type Araignée (jetons Araignée, et Dirakäs, Mère des Araignées, qui est un Empereur). Les pions de type Araignée de l'adversaire ne comptent pas. Est-ce bien cela ?

### Héra

- **Saignée** (Commun, Sort) — « Infligez 3 dégâts à un pion ou Empereur. S'il meurt, sa case devient infectée. »  
  La cible est-elle libre ? Interprétation retenue : n'importe quel pion ou Empereur, allié ou adverse (Corrompus compris) ; la case n'est infectée que si la cible meurt de ces dégâts, et jamais dans une zone de déploiement.
- **Pandémie** (Commun, Sort) — « Infectez 3 cases. »  
  Quelles cases ? Interprétation retenue : trois cases au choix du joueur, n'importe où sur le plateau, zones de déploiement comprises depuis le 13/12/2026 (occupées ou non), sans condition de distance.
- **Bête d'Hépo** (Rare, Pion) — « Passif : Rapide, Vol. / Actif : ce pion peut se déplacer de nouveau. »  
  « Peut se déplacer de nouveau » : interprétation retenue : l'actif donne à la Bête un déplacement de plus ce tour (deux déplacements en tout), qu'elle l'utilise avant ou après son premier déplacement ; comme pour tout actif, elle ne peut plus l'utiliser une fois qu'elle a attaqué.
- **Traqueur de la meute** (Rare, Pion) — « Passif : Double attaque. / Passif : après avoir attaqué, repousse sa cible de 1 case, puis avance de 1 case. »  
  Dans quel sens le Traqueur avance-t-il ? Interprétation retenue : après chaque attaque, la cible est repoussée d'une case (si rien ne la bloque et si elle n'est pas Ancrée), puis le Traqueur avance d'une case vers elle si cette case est libre ; si la cible est morte, il avance sur la case qu'elle occupait.
- **Scarification** (Rare, Sort) — « Un de vos Empereurs gagne : « Chaque fois qu'il subit des dégâts, piochez 1 carte. » »  
  « Votre Empereur », « pioche une carte » : interprétation retenue : vous choisissez un de vos Empereurs (bluff possible) ; il garde ce passif jusqu'à la fin de la partie ; chaque fois qu'il subit des dégâts (même mortels, pas ceux qu'un Bouclier annule), vous prenez la carte du dessus d'un deck de votre choix. Joué deux fois sur le même Empereur : deux cartes par blessure.
- **Framansia** (Rare, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Héra ou Filitus. / Actif : soignez un pion ou Empereur d'autant de PV que vous avez de pions. »  
  Qui peut être soigné, et que vaut X ? Interprétation retenue : un pion ou un Empereur allié ; X = nombre de vos pions en jeu (jetons et pions bâtiments compris, Empereurs non comptés) ; le soin ne dépasse pas les PV maximum.
- **Umburz, la contagion** (Épique, Pion) — « Passif : peut utiliser son actif 2 fois par tour. / Actif : infectez 1 case. »  
  « Peut utiliser son actif une fois supplémentaire », « une case sur le plateau » : interprétation retenue : Umburz peut utiliser son actif deux fois par tour (la seconde ne compte pas dans la limite d'un actif de pion par tour) ; il infecte une case au choix, n'importe où sur le plateau (zones de déploiement comprises depuis le 13/12/2026).
- **Cité de Sang** (Épique, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 PO. / Actif : infligez 5 dégâts à un pion ou Empereur de la colonne de ce bâtiment. »  
  « Un pion ou Empereur dans la ligne de ce bâtiment » : interprétation retenue, n'importe quel pion ou Empereur (adverse ou allié, comme « un Empereur » auparavant) d'une case de la colonne de ce bâtiment, au choix, même si d'autres pions sont devant (ce n'est pas une attaque). Faut-il viser seulement l'adversaire, ou seulement le premier pion de la colonne ?

### Filitus

- **Archer** (Commun, Pion) — « Actif : soignez un pion ou Empereur allié de 1 PV. »  
  Le texte ne dit plus « à portée ». Interprétation retenue : l'Archer soigne un pion ou un Empereur allié à n'importe quelle distance.
- **Porte-étendard** (Commun, Pion) — « Passif : vos autres pions et Empereurs ont +2 PV. »  
  Le texte ne dit plus que le bonus ne se cumule pas. Interprétation retenue : deux Porte-étendards donnent +4 PV à vos autres pions et Empereurs (et +2 PV l'un à l'autre).
- **Floraison** (Commun, Sort) — « Gagnez 4 faveurs de votre choix. »  
  « 4 faveurs de votre choix » : interprétation retenue, le joueur choisit une divinité et reçoit les 4 faveurs de cette divinité (comme Prière ouverte). Ou faut-il choisir la divinité de chaque faveur séparément ?
- **Grâce collective** (Commun, Sort) — « Soignez vos pions, bâtiments et Empereurs de 2 PV, puis piochez 1 carte. »  
  « Et empereur » au singulier : interprétation retenue, vos deux Empereurs sont soignés de 2 PV (soigner un seul des deux révélerait lequel est le vrai, ou demanderait un choix).
- **Inflation** (Commun, Sort) — « Jusqu'à votre prochain tour, les cartes de votre adversaire coûtent 2 PO de plus. »  
  « Jusqu'au prochain tour » : interprétation retenue, jusqu'au début de votre prochain tour (donc pendant tout le tour adverse). Toutes les cartes adverses coûtent 2 $ de plus, comme le +1 $ d'Erik De Fontaine, avec lequel le surcoût se cumule.
- **Mélène - Mère des Natures** (Épique, Pion) — « Passif : tant que ce pion est en jeu, vos jetons Arbre gagnent +5 ATK et Riposte. / Actif : invoquez 2 jetons Arbre. »  
  Mélène donne +5 ATK et Riposte à vos jetons Arbre, mais un Arbre ne peut ni se déplacer ni attaquer (portée 0) : seule la Riposte se sert de cette ATK (un pion qui attaque un Arbre subit 5 dégâts). Est-ce voulu, ou les Arbres doivent-ils pouvoir attaquer tant que Mélène est en jeu (avec quelle portée) ?
- **Filitu'Hoi** (Épique, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Filitus. / Passif : au début de votre tour, vos Empereurs gagnent +2 PV. »  
  « Donne +2 PV à vos empereurs » : interprétation retenue, un gain permanent (PV actuels et maximum, sans plafond) pour chacun de vos deux Empereurs à chaque début de tour, et non un soin ; quel que soit le niveau du bâtiment.

### Renanda

- **Roublard** (Commun, Pion) — « Passif : à sa mort, posez 1 piège Bombe sur la case de votre choix. »  
  « Sur sa case souhaitée » : interprétation retenue (choix par défaut annoncé) : à la mort du Roublard, son propriétaire pose un piège Bombe sur la case libre de son choix, n'importe où sur le plateau (la case où il est mort comprise ; zones de déploiement comprises depuis le 13/12/2026). Est-ce bien cela, ou seulement la case où il est mort ?
- **Arquebusier de la Baie** (Commun, Pion) — « Passif : Double attaque. / Passif : peut se déplacer de 1 case après avoir attaqué. »  
  Avec Double attaque, peut-il attaquer, se déplacer d'une case, puis attaquer de nouveau ? Interprétation retenue : oui ; il ne fait ce déplacement d'une case qu'une fois par tour, après l'une ou l'autre de ses attaques, et ce déplacement ne compte pas dans la limite de pions déplacés (confirmé le 10/12/2026).
- **Piston sur patte** (Commun, Pion) — « Actif : déplacez un pion ou Empereur allié de 1 case. »  
  Note de Julian : « sans limite de portée ». Interprétation retenue : l'actif déplace d'une case, en croix (haut, bas, gauche, droite), vers une case libre, n'importe lequel de vos pions ou de vos Empereurs où qu'il soit sur le plateau (elle-même comprise, pions immobiles compris). Faut-il aussi permettre la diagonale ?
- **Bombe vivante** (Commun, Pion) — « Passif : à sa mort, infligez 3 dégâts à chaque pion ou Empereur des 8 cases qui entourent ce pion. / Actif : sacrifiez ce pion. »  
  « Dans un carré d'une case autour » : interprétation retenue : les 8 cases qui l'entourent, alliés comme adversaires, Empereurs compris (le texte ne dit plus « pions »). Les Empereurs doivent-ils être touchés ?
- **Poison** (Commun, Sort) — « Infligez 1 dégât à un pion ou Empereur. Si la cible est un Empereur, ce sort revient dans votre main à la fin du tour. »  
  Interprétation retenue : le sort vise n'importe quel pion ou Empereur (allié ou adverse). S'il a visé un Empereur, la carte va d'abord au cimetière puis revient dans la main de son joueur à la fin de ce tour (avant la défausse au-delà de 10 cartes), même si le dégât a été annulé par un Bouclier. Est-ce bien cela ?
- **Poi** (Commun, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Renanda. / Actif : payez 2 faveurs Renanda pour poser 1 piège Bombe. »  
  Le texte ne dit plus où va le piège. Interprétation retenue : sur une case libre au choix, n'importe où sur le plateau (comme le sort Bombe ; zones de déploiement comprises depuis le 13/12/2026), et non plus seulement dans la colonne du bâtiment.
- **Le pirate aux fleurs** (Rare, Pion) — « Passif : après avoir attaqué, se téléporte de l'autre côté de sa cible. »  
  « Se téléporte symétriquement au pion attaqué » : interprétation retenue (choix par défaut annoncé) : après chacune de ses attaques contre un pion ou un Empereur, il passe sur la case opposée, de l'autre côté de sa cible (symétrique par rapport à elle), si cette case est libre ; sinon il reste en place. Il le fait même si la cible est morte de l'attaque, et jamais après l'attaque d'un bâtiment de la rangée.
- **Leopold De Ponce** (Épique, Pion) — « Passif : à son arrivée, invoquez un faux Leopold, puis mélangez les deux. / Actif : échangez la position de ce pion et de son double. »  
  Réponses de Julian du 12/12/2026 appliquées : si le vrai meurt, le faux meurt aussi ; « le faux Leopold utilise le même principe que les Empereurs, le joueur adverse ne sait pas lequel est le vrai. Le faux Leopold disparaît instantanément aux premiers dégâts subis. Tant qu'il est sur le terrain, il peut infliger des dégâts et utiliser son actif comme le vrai. » Points que le texte ne dit pas, interprétation retenue : le faux arrive sur une case libre de la zone de déploiement, au choix ; le joueur désigne ensuite en secret lequel des deux pions est le vrai ; le faux a les statistiques de la carte, se déplace et attaque normalement et n'est pas une carte (il ne va pas au cimetière) ; des dégâts annulés par un Bouclier ne le font pas disparaître ; l'échange de place est visible de l'adversaire (qui ne sait toujours pas lequel est le vrai) ; sans double en jeu, l'actif est refusé ; sans case de déploiement libre, Leopold arrive seul. Est-ce bien cela ?
- **Sieg Korvin** (Rare, Pion) — « Passif : Double attaque, Rapide. / Passif : après avoir attaqué, ce pion peut se déplacer de nouveau. »  
  Comme la Danseuse mécanique : après chaque attaque, Sieg Korvin gagne un déplacement de plus, même s'il s'est déjà déplacé ; avec Double attaque, il peut se déplacer, attaquer, se déplacer, attaquer, se déplacer. Est-ce bien cela ?
- **Vasile Davorin** (Rare, Pion) — « Actif : infectez 1 case. / Actif : posez 1 piège Bombe. »  
  Deux actifs sur un pion : interprétation retenue (choix par défaut annoncé) : un seul des deux par tour. Le texte ne dit pas où : la case infectée et la case du piège sont au choix, n'importe où sur le plateau, zones de déploiement comprises depuis le 13/12/2026 (le piège sur une case libre).
- **Ymrid, premier Huvry'Or** (Rare, Pion) — « Passif : quand ce pion entre sur la dernière rangée, il gagne +15 ATK et +15 PV. »  
  Interprétation retenue (choix par défaut annoncé) : +15 ATK et +15 PV une seule fois dans la partie, quand il entre sur une case de la dernière rangée du plateau (la rangée 8 vue de son propriétaire, celle qui touche les bâtiments adverses), quel que soit le déplacement qui l'y amène (le sien ou un déplacement forcé).
- **Inversement** (Rare, Sort) — « Échangez l'ATK et les PV d'un pion. »  
  Interprétation retenue (choix par défaut annoncé) : le sort échange l'ATK et les PV actuels d'un pion (allié ou adverse, pas un Empereur), sans durée ; ses PV maximum deviennent ses nouveaux PV ; un pion dont les PV tombent à 0 meurt.
- **Port des bandits** (Rare, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 PO. / Actif : volez 1 PO à votre adversaire. »  
  Interprétation retenue : l'adversaire perd 1 $ et vous gagnez 1 $ ; s'il n'a aucun dollar, l'actif ne peut pas être utilisé. Est-ce bien cela ?
- **Mer des sirènes** (Rare, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Renanda ou Khim Tay. / Actif : attirez de 2 cases vers ce bâtiment un pion adverse de sa colonne ; il perd Camouflage. »  
  Un pion Camouflé ne peut pas être ciblé par les actifs adverses : l'actif du Phare ne pourrait donc jamais retirer Camouflage. Interprétation retenue : cet actif peut viser un pion Camouflé, et le pion perd Camouflage définitivement (jusqu'à ce qu'un effet le lui rende).
- **Meerymah, tueuse de dieu** (Épique, Pion) — « Passif : Camouflage, Bouclier, Rapide. / Passif : quand ce pion élimine un pion adverse, il peut se déplacer et attaquer de nouveau. »  
  Le texte n'a plus de plafond (l'ancienne limite de 2 éliminations par tour a disparu). Interprétation retenue : chaque fois qu'elle élimine un pion adverse (un Faux-Empereur compte, pas un bâtiment de la rangée), elle gagne ce tour un déplacement et une attaque de plus, sans limite ; ce déplacement ne compte pas dans la limite de pions déplacés. Sa portée L attaque à un saut de cavalier, par-dessus les pions (réponse du 12/12/2026).
- **Désespoir** (Épique, Pion) — « Passif : vous gagnez la partie au début de votre deuxième prochain tour. »  
  « Au début de votre deuxième prochain tour » : interprétation retenue, son propriétaire gagne au début du deuxième de ses tours qui suivent l'arrivée de Désespoir (pas le prochain, celui d'après), si Désespoir est encore sur le plateau et n'a pas été réduit au silence. L'adversaire a donc deux tours pour l'éliminer. Pris par Possession, il compte ses tours depuis la prise (audit du 13/12/2026).
- **Rotas Qhat** (Épique, Pion) — « Passif : Blindé. / Passif : chaque fois qu'un Empereur adverse se déplace, ce pion avance de 1 case vers lui. »  
  « Avance d'une case pour chaque déplacement des Empereurs adverses » : interprétation retenue : chaque fois qu'un Empereur adverse se déplace (par son joueur ou par un effet, même pendant votre tour), Rotas Qhat avance de 1 case vers lui, en ligne droite ou en diagonale, s'il n'est pas bloqué. Faut-il plutôt avancer vers le camp adverse ?
- **Errol** (Rare, Pion) — « Passif : peut utiliser son actif 2 fois par tour. / Actif : posez 1 piège Bombe. »  
  « Peut utiliser son actif une fois supplémentaire » : interprétation retenue : Errol peut utiliser son actif deux fois par tour, et sa seconde utilisation ne compte pas dans la limite d'un actif de pion par tour. Le texte ne dit plus où va le piège : sur une case libre au choix, n'importe où sur le plateau (zones de déploiement comprises depuis le 13/12/2026).
- **Polythéiste** (Épique, Sort) — « Piochez 1 carte de chaque divinité de votre deck. »  
  « Piochez 1 carte de chaque divinité de votre deck » : interprétation retenue, pour chacune des 4 divinités dont votre deck contient encore une carte, vous prenez la première carte de cette divinité (la carte appartient au deck de cette divinité ; une universelle ne compte pour aucune). Le deck n'est pas mélangé ensuite.
- **La Bourde** (Épique, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 PO. / Passif : vous pouvez utiliser 3 actifs de bâtiment par tour. »  
  Interprétation retenue : tant que La Bourde est en jeu, vous pouvez utiliser jusqu'à trois actifs de bâtiment par tour (au lieu d'un), chaque bâtiment une seule fois.

### Universelles

- **Père Saltim** (Épique, Pion) — « Actif : gagnez 10 faveurs de la divinité de votre choix. / Actif : piochez 2 cartes. »  
  Deux actifs : interprétation retenue, un seul des deux par tour (comme les autres pions à deux actifs).
- **Athéisme** (Épique, Sort) — « Gagnez X PO. »  
  Coût saisi : X faveurs de chacune des 4 divinités (4 sceaux « X »), effet « gagnez autant de PO que X ». Interprétation retenue, celle du coût tel qu'il est écrit : le joueur choisit X, paie X faveurs de chaque divinité (4 × X en tout) et gagne X PO ; dans un deck d'une seule divinité, X vaut donc 0. Ne voulais-tu pas plutôt « payez X faveurs, de n'importe quelles divinités, pour gagner X PO » ?
- **Marché** (Rare, Bâtiment) — « Actif : payez 5 / 4 / 2 PO pour piocher la première carte commune de votre deck. / Actif : payez 10 / 9 / 7 PO pour piocher la première carte rare de votre deck. / Actif : payez 15 / 14 / 12 PO pour piocher la première carte épique de votre deck. »  
  Note de Julian : « en augmentant de niveau ce bâtiment, réduit de 1 PO au niveau 2, et réduit de 3 PO au niveau 3 le coût de ses actifs ». Interprétation retenue : 3 PO de moins au niveau 3 en tout (5 / 4 / 2, 10 / 9 / 7, 15 / 14 / 12), et non 1 + 3 = 4. Le Marché ne produit plus de PO. Un seul actif de bâtiment par tour, comme les autres.

### Récompenses

- **Isunis - La Darpha perdue** (Épique, Sort) — « Un de vos Empereurs gagne +4 ATK, +4 PV, +4 déplacement et +4 portée. »  
  Sort (modification de Julian du 12/12/2026). Interprétation retenue : le joueur choisit lequel de ses deux Empereurs (ce qui ne révèle rien) ; le bonus est définitif.
- **La compagnie de la Rose Ardente** (Épique, Sort) — « Invoquez Errol, Sirius Brimstone, Umis Grise et Sieg Korvin sur votre zone de déploiement. Ils gagnent +3 ATK et +3 PV. »  
  Sort (modification de Julian du 12/12/2026). Interprétation retenue : les quatre pions invoqués sont neufs (ils ne viennent ni de la main, ni du deck, ni du cimetière) et ne sont pas des cartes : éliminés, ils disparaissent ; chacun arrive sur une case libre de la zone de déploiement, au choix ; s'il manque des cases, on invoque ceux qui tiennent, dans l'ordre du texte ; le bonus est définitif.

### Empereurs

- **Eraserias - Créateur de monde** (Épique, Empereur) — « Passif : Blindé, Ancré. / Passif : ne peut ni attaquer ni se déplacer. / Passif : quand cet Empereur atteint 100 PV, infligez 100 dégâts à tous les autres pions et aux Empereurs adverses. »  
  « Inflige 100 PV à tous les autres pions ou Empereurs du plateau » : interprétation retenue : 100 dégâts (Bouclier et Blindé s'appliquent) à tous les pions des deux camps et aux deux Empereurs adverses, une seule fois par Empereur ; votre autre Empereur n'est pas touché (sinon un Faux-Empereur à 100 PV tuerait le vrai). Faut-il toucher aussi votre autre Empereur ?
- **Héra, la Jouissance et le Souffrance** (Épique, Empereur) — « Passif : chaque fois que cet Empereur subit des dégâts, piochez 1 carte par dégât subi. »  
  « Pour chaque dégât subi, piochez une carte » : interprétation retenue : une carte par point de dégât réellement subi (3 dégâts : 3 cartes), après Bouclier et Blindé ; elles viennent de votre deck, avec Voyance s'il y en a une. Ou bien une seule carte par coup reçu ?
- **Khim Tay, la Vie et la Mort** (Épique, Empereur) — « Passif : ses attaques peuvent viser un de vos pions blessés ; elles le soignent au lieu de le blesser. »  
  « Ses attaques soignent les pions alliés » : interprétation retenue : cet Empereur peut attaquer un de vos pions blessés à sa portée ; l'attaque le soigne d'autant que son ATK (sans dépasser ses PV maximum) au lieu de le blesser, sans Riposte. Un Empereur ne se soigne pas ainsi. Faut-il plutôt que chacune de ses attaques sur un adversaire soigne aussi vos pions (lesquels, de combien) ?

## Réponses de Julian

Questions tranchées : la traduction et le moteur suivent la réponse.

### Khim Tay

- **Privation** (Commun, Sort) — « Un pion perd ses passifs et ses actifs. »  
  La perte est maintenant définitive (plus de « jusqu'à votre prochain tour »). Interprétation retenue : le pion reste privé jusqu'à la fin de la partie : il perd ses passifs, ses actifs et tous ses mots-clés (réponse du 10/12/2026), y compris les capacités qu'il a copiées (Kalvan), et il ne peut plus recevoir de mot-clé ensuite. Les effets posés sur lui par d'autres cartes (Fièvre…) restent.
  **Réponse de Julian :** Oui. Silence fait perdre tous les mots clés, passif et actif.
- **Ruth** (Rare, Pion) — « Passif : à son arrivée, son ATK et ses PV deviennent ceux du pion qui a le plus de PV. »  
  Si plusieurs pions ont le plus de PV, de qui prend-elle l'ATK ? Interprétation retenue : le joueur choisit parmi eux. Les PV pris sont-ils les PV actuels ou maximum ? Retenu : actuels. Sans autre pion sur le plateau : 0 / 0, elle meurt.
  **Réponse de Julian :** si plusieurs ont le meme nombre de points de vie : le choix est aléatoire
- **Muraille noire** (Rare, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay. / Actif : payez 3 faveurs Khim Tay pour invoquer 1 jeton Muraille (pion bâtiment de 5 PV). Vos pions attaquent par-dessus la Muraille. »  
  Passif ou actif ? Où se pose la Muraille ?
  **Réponse de Julian :** C'est un Actif (3 faveurs Khim Tay). Le jeton Muraille (pion bâtiment 0/5 immobile) se pose sur les 4 premières rangées comme tout pion bâtiment ; les pions de son propriétaire tirent par-dessus comme s'ils avaient Rayon X.
- **Cité des corbeaux** (Rare, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 PO. / Actif : utilisez l'actif d'un bâtiment adverse en payant son coût. »  
  « Copie l'actif d'un bâtiment adverse » : comment ?
  **Réponse de Julian :** On déclenche l'actif d'un bâtiment adverse en payant son coût, comme s'il était à soi.
- **Aktiss Sombr'Hol** (Épique, Pion) — « Passif : à son arrivée, copie les passifs et les actifs d'un autre pion. »  
  « Le passif et l'actif » d'un pion qui a plusieurs passifs ou des mots-clés : les copie-t-elle tous ? Interprétation retenue : elle copie tous ses passifs (mots-clés innés compris) et son actif, de façon permanente.
  **Réponse de Julian :** elle récupère tout le texte, passif ou actif d'un pion allié ou adverse. Si le pion ciblé à plusieurs passif, alors la servitrice de Khim Tay a plusieurs passif également.
- **Les trois cœurs d'Animenor** (Épique, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay. / Actif : infligez 2 dégâts aux pions et Empereurs adverses situés dans votre moitié du plateau. »  
  « Votre première partie du plateau » : quelle zone ?
  **Réponse de Julian :** « Première partie du plateau » = votre moitié (vos 4 rangées).

### Héra

- **Tour rouge** (Commun, Pion) — « Passif : Riposte, Explosif. »  
  Riposte et Explosif ensemble : la Riposte touche-t-elle aussi les cases autour de l'attaquant ? Interprétation retenue : non, la Riposte n'est pas une attaque, Explosif ne s'applique qu'aux attaques de la Tour.
  **Réponse de Julian :** Je confirme ton interprétation.
- **Sac de chair** (Commun, Pion) — « Actif : infligez 2 dégâts à ce pion pour soigner un autre pion allié de 2 PV. »  
  Le texte saisi disait « Passif » : est-ce un actif, et le pion soigné doit-il être proche ?
  **Réponse de Julian :** C'est un Actif, sur n'importe quel pion allié (pas de limite de distance).
- **L'ère d'Héra** (Rare, Sort) — « Piochez les 2 premières cartes épiques Héra de votre deck. »  
  « Pioche deux cartes épiques de la divinité d'Héra » : interprétation retenue, le joueur prend dans son deck les 2 premières cartes épiques du deck Héra ; s'il n'y en a qu'une ou aucune, il prend ce qu'il trouve.
  **Réponse de Julian :** Non, 1 tours de jeu est un tour globale : toi + adversaire.
- **Clonage** (Rare, Sort) — « Invoquez une copie exacte d'un de vos pions (hors pions bâtiments). »  
  « Copie exacte » : copie-t-on l'état actuel du pion (PV restants, bonus et mots-clés acquis) ou la carte d'origine ? Interprétation retenue : l'état actuel, posé sur votre zone de déploiement ; la copie d'un jeton est un jeton.
  **Réponse de Julian :** copie d'exacte. Si le pion avait des buff, alors la copie les récupère.
- **Pacte de sang** (Rare, Sort) — « Ce tour, les dégâts infligés à un de vos Empereurs sont subis à sa place par un Empereur adverse. »  
  « Votre Empereur » : un seul de vos Empereurs, choisi, ou les deux ? Interprétation retenue : les dégâts subis par vos deux Empereurs ce tour sont subis par l'Empereur adverse choisi (choisir un seul Empereur révélerait lequel vous protégez).
  **Réponse de Julian :** Non, il faut choisir un empereur et un empereur adverse. Tu peux bluffer.
- **Marionnettes de chair** (Rare, Sort) — « Tous vos pions avancent de 3 cases. »  
  Les pions immobiles et les pions bâtiments avancent-ils aussi ?
  **Réponse de Julian :** Tous vos pions, même immobiles (pions bâtiments compris), avancent de 3 cases et s'arrêtent au premier obstacle. L'ancien effet (jouer les déplacements adverses) disparaît.
- **Zajaex'us** (Épique, Pion) — « Passif : à son arrivée, sacrifiez votre Faux-Empereur pour que ce pion gagne +6 ATK et +6 PV. »  
  Si votre Faux-Empereur est déjà mort, que se passe-t-il ? Interprétation retenue : pas de bonus, Zajaex'us reste 6/6. Le sacrifice révèle à l'adversaire lequel de vos Empereurs est le vrai.
  **Réponse de Julian :** Je confirme ton interprétation.
- **Cauchemar** (Épique, Pion) — « Passif : à son arrivée, son ATK et ses PV deviennent égaux au nombre de pions dans les 2 cimetières. / Passif : Ancré. »  
  ATK et PV recalculés en continu, ou fixés à l'arrivée ?
  **Réponse de Julian :** Uniquement lors de l'arrivé en jeu. Si de nouvelle carte arrivent dans le cimétière, son attaque et sa vie ne pas mise à jour.
- **Usurpation** (Épique, Sort) — « Invoquez 1 Faux-Empereur, puis mélangez tous vos Empereurs face cachée. »  
  Où pose-t-on le nouveau Faux-Empereur, et le joueur sait-il encore lequel est le vrai après le mélange ? Interprétation retenue : il est posé sur une case libre de votre zone de déploiement ; le joueur sait toujours lequel est le vrai, seul l'adversaire perd l'information (même après Vérité nue).
  **Réponse de Julian :** Je confirme ton interprétation.
- **Éveil des pierres** (Épique, Sort) — « Vos bâtiments deviennent des pions bâtiments : ils gagnent autant d'ATK que de PV, gardent production et actif et se déplacent de 2 H V, portée 1 H V. »  
  Modification de Julian du 12/12/2026 : le texte ne dit plus « ils avancent de 2 cases ». Interprétation retenue, inchangée : chaque bâtiment entre sur le plateau dans sa colonne, en rangée 2 (rangée 1 si la 2 est occupée ; il reste dans sa rangée de bâtiments si la 1 l'est aussi). Ou doivent-ils arriver ailleurs (rangée 1, case au choix) ?
  **Réponse de Julian :** Non, il gagne leurs production et leurs actif. Il deviennent des pions mobile pouvant se déplacer comme un guerrier.
- **Échange des âmes** (Épique, Sort) — « Échangez les PV actuels d'un de vos Empereurs avec ceux d'un Empereur adverse. »  
  Les PV reçus peuvent-ils dépasser le maximum de l'Empereur (5 de base) ? Interprétation retenue : oui, le maximum est relevé aux nouveaux PV si besoin.
  **Réponse de Julian :** Je confirme ton interprétation.

### Filitus

- **Dryades** (Commun, Pion) — « Passif : à sa mort, invoquez 1 jeton Arbre sur sa case. »  
  Où apparaît l'Arbre du Chevalier ?
  **Réponse de Julian :** Tous les jetons Arbre apparaissent comme des pions bâtiments : case libre au choix des 4 premières rangées de leur camp. Exception : le Chevalier de Filitus, dont l'Arbre apparaît sur sa case, à sa mort.
- **Forêt** (Commun, Sort) — « Invoquez 2 jetons Arbre. »  
  Où apparaissent les deux Arbres ?
  **Réponse de Julian :** Tous les jetons Arbre apparaissent comme des pions bâtiments : case libre au choix des 4 premières rangées de leur camp. Exception : le Chevalier de Filitus, dont l'Arbre apparaît sur sa case, à sa mort.
- **L'ère de Filitus** (Rare, Sort) — « Piochez les 2 premières cartes épiques Filitus de votre deck. »  
  « Pioche deux cartes épiques de la divinité de Filitus » : interprétation retenue, le joueur prend dans son deck les 2 premières cartes épiques du deck Filitus (une hybride compte si elle appartient au deck Filitus) ; s'il n'y en a qu'une ou aucune, il prend ce qu'il trouve. Le deck n'est pas mélangé ensuite.
  **Réponse de Julian :** Non, 1 tours de jeu est un tour globale : toi + adversaire.
- **Moxya des larmes** (Rare, Pion) — « Passif : vos jetons Arbre ont +3 PV. / Actif : invoquez 1 jeton Arbre. »  
  Où apparaît l'Arbre invoqué par l'actif ?
  **Réponse de Julian :** Tous les jetons Arbre apparaissent comme des pions bâtiments : case libre au choix des 4 premières rangées de leur camp. Exception : le Chevalier de Filitus, dont l'Arbre apparaît sur sa case, à sa mort.
- **Erik De Fontaine** (Rare, Pion) — « Passif : les cartes de votre adversaire coûtent 1 PO de plus. »  
  +1 faveur de quel deck ? Interprétation retenue : du deck de la carte (pour une hybride, au choix de celui qui paie) ; les cartes universelles et les bâtiments communs, payés uniquement en dollars, ne sont pas affectés.
  **Réponse de Julian :** change par +1 dollars de plus.
- **Capitaine Kraes Miakrevi** (Rare, Pion) — « Passif : Magnétique. / Actif : attirez jusqu'à ce pion un pion situé en ligne droite à 5 cases ou moins. »  
  « Attirez un pion jusqu'à 5 cases en ligne droite » : interprétation retenue, un pion (allié ou adverse) situé en ligne droite à 5 cases au plus est attiré jusqu'à être adjacent au Colosse (ou arrêté par un obstacle). Les Empereurs sont exclus (convention G3).
  **Réponse de Julian :** Je confirme ton interprétation.
- **Colette du bois** (Épique, Pion) — « Passif : chaque fois qu'un autre pion allié gagne de l'ATK ou des PV, ce pion gagne +1 ATK et +1 PV. / Actif : transférez tous les bonus de ce pion à un pion allié adjacent. »  
  Qu'est-ce qui compte comme « gagner de l'attaque ou des PV » : les soins et les auras aussi ? Interprétation retenue pour l'actif : elle donne tout ce qu'elle a gagné de façon permanente (ses propres gains comme les bonus reçus d'autres cartes) et revient à 1 ATK / 1 PV ; ce transfert ne compte pas comme un nouveau bonus.
  **Réponse de Julian :** Seuls les bonus comptent (ni les soins ni les auras).
- **Œil de Filitus** (Épique, Sort) — « Doublez l'ATK et les PV d'un de vos pions. »  
  Pour un pion blessé, doubler les PV double-t-il les PV actuels et le maximum (interprétation retenue), ou seulement le maximum ?
  **Réponse de Julian :** il double ses points de vie actuelle.
- **Sanctuaire inviolable** (Épique, Sort) — « Doublez le nombre de vos jetons : les nouveaux sont invoqués sur votre zone de déploiement. »  
  Les jetons doublés sont-ils des copies exactes (bonus et dégâts compris) ou des jetons neufs ? Que se passe-t-il s'il n'y a pas assez de cases libres ?
  **Réponse de Julian :** Des jetons neufs (statistiques de base), autant qu'il y a de place (arrondi à l'inférieur).

### Renanda

- **Danseuse mécanique** (Commun, Pion) — « Passif : Rapide. / Passif : après avoir attaqué, ce pion peut se déplacer de nouveau. »  
  « Se déplace une nouvelle fois après avoir attaqué » (avant : « peut se déplacer après avoir attaqué ») : interprétation retenue : après chaque attaque, le pion gagne un déplacement de plus, même s'il s'est déjà déplacé (se déplacer, attaquer, se déplacer). Il est facultatif et ne compte pas dans les 3 déplacements du tour. Est-ce bien cela ?
  **Réponse de Julian :** Réponse de Julian du 12/12/2026 : le pion attaque à un saut de cavalier, par-dessus les pions.
- **Chaîne d'ancre** (Commun, Sort) — « Un pion ne peut pas se déplacer jusqu'à la fin de son prochain tour. »  
  Donner Ancré à un pion adverse le protège ensuite de vos propres repousser, attirer et échanger jusqu'à la fin de son prochain tour. Interprétation retenue : la carte peut viser n'importe quel pion, comme écrit ; est-ce voulu ?
  **Réponse de Julian :** chaque l'effet de la carte : le pion ne peut plus du tout se déplacer pendant 1 tour.
- **Baie des confédérés** (Commun, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 PO. / Actif : un pion allié utilise son actif une seconde fois ce tour. »  
  Le pion doit-il avoir déjà utilisé son actif ce tour ? Interprétation retenue : oui, il l'utilise une seconde fois (en payant de nouveau son coût éventuel) ; un pion qui a attaqué ce tour ne peut toujours pas utiliser son actif.
  **Réponse de Julian :** Je confirme ton interprétation.
- **Le Sinathesïa** (Rare, Pion) — « Passif : Blindé. / Passif : vos pions peuvent être déployés sur les cases adjacentes à ce pion. »  
  Donnée à vérifier : le Ferrailleur est de type « Pion bâtiment » mais se déplace (1 H V) et n'a pas d'archétype. Interprétation retenue : il garde son déplacement et compte comme pion bâtiment (Baliste, Bélier, Titan d'airain). Est-ce voulu ?
  **Réponse de Julian :** Je confirme ton interprétation.
- **Piston de mort** (Épique, Pion) — « Passif : Blindé. / Passif : les pions adverses adjacents à ce pion subissent 30 dégâts. »  
  Quand les 30 dégâts s'appliquent-ils ?
  **Réponse de Julian :** Réponse de Julian du 12/12/2026 : les 30 dégâts s'appliquent dès qu'un pion adverse se trouve à côté (4 cases en croix), en continu : à la pose du Piston, quand un pion adverse arrive à côté (déplacement, pose, déplacement forcé).
- **Ödos - Père des titans** (Épique, Pion) — « Actif : tous vos pions avancent de 1 case et tous les pions adverses reculent de 1 case. »  
  Un seul actif, ou deux ?
  **Réponse de Julian :** Réponse de Julian du 12/12/2026 : un seul actif : tous vos pions avancent d'une case et tous les pions adverses reculent d'une case. Réponse de Julian du 14/12/2026 : Ödos fait des dégâts de poussée, aux pions adverses qui reculent comme à vos pions qui avancent et sont bloqués.
- **Rouage sacré** (Épique, Sort) — « Le prochain sort que vous jouez ce tour est joué 2 fois. »  
  Que signifie « jouée deux fois » pour un pion ? Interprétation retenue : le pion est posé, puis une copie exacte est invoquée sur une autre case libre de la zone de déploiement (la copie n'est pas une carte et ne va pas au cimetière) ; un sort applique deux fois tout son effet, avec de nouveaux choix de cibles.
  **Réponse de Julian :** effet uniquement pour les sorts.

## Effets spéciaux

Ces capacités auront un gestionnaire dédié dans le moteur, nommé par l'id de la carte.

- **Amrar'Ga** (Khim Tay, `khim-tay-vigie-de-l-empire`) : Peut attaquer une case vide à portée (Rayon X compris) ; la case devient détruite.
- **Usurpation** (Héra, `hera-usurpation`) : Invoque un Faux-Empereur supplémentaire (1 ATK, 5 PV) puis mélange l'identité de tous vos Empereurs, face cachée pour l'adversaire.
- **Éveil des pierres** (Héra, `hera-eveil-des-pierres`) : Tous vos bâtiments deviennent des pions bâtiments sur le plateau, dans leur colonne : leur ATK devient égale à leurs PV, ils gardent production et actif et se déplacent de 2 H V, portée 1 H V.
- **Échange des âmes** (Héra, `hera-echange-des-ames`) : Échange les PV actuels d'un de vos Empereurs et d'un Empereur adverse (pas de brique d'échange de PV).
- **Colette du bois** (Filitus, `filitus-compagnon-d-airain`) : Transfère à un pion allié adjacent toute l'ATK et tous les PV permanents qu'elle a au-delà des statistiques de sa carte, et revient à ces statistiques.
- **Rouage sacré** (Renanda, `renanda-rouage-sacre`) : Le prochain sort joué ce tour est joué deux fois (réponse de Julian : sorts seulement).
