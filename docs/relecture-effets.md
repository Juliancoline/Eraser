# Relecture des effets structurés

Fichier produit par `node outils/verifier-effets.mjs --rapport` : ne pas le modifier à la main.

## Avancement

| Deck | Cartes | Traduites | À relire | Effets spéciaux |
| --- | --- | --- | --- | --- |
| Khim Tay | 52 | 40 | 11 | 1 |
| Héra | 52 | 42 | 7 | 3 |
| Filitus | 52 | 42 | 9 | 1 |
| Renanda | 52 | 33 | 18 | 1 |
| Universelles | 16 | 16 | 0 | 0 |
| **Total** | **224** | **173** | **45** | **6** |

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

- **Guerrier du Val'Helm** (Commun, Pion) — « Passif : lorsque ce pion élimine un pion, bâtiment ou empereur, vous gagnez 2 faveurs de votre choix. »  
  « 2 faveurs de votre choix » : deux faveurs du même deck, ou le deck de chacune au choix ? Interprétation retenue : le joueur choisit le deck de chaque faveur (deux choix, qui peuvent désigner le même deck).
- **Mur** (Commun, Pion) — « Passif : occupe 3 cases en largeur. / Passif : Se soigne de 1 pv à la fin du tour. »  
  « À la fin du tour » : à la fin de chaque tour, ou seulement du tour de son propriétaire ? Interprétation retenue : à la fin du tour de son propriétaire seulement. Le soin ne dépasse pas ses PV maximum.
- **Don de portée** (Commun, Sort) — « Octroie +1 de portée à un pion ou empereur allié. »  
  « Octroie +1 de portée » : bonus permanent ? Interprétation retenue : oui, +1 case de portée jusqu'à la fin de la partie. Il ne change rien à une portée en L (Etel, Kalvan) ni à un pion sans portée (Mur) : le sort peut les viser, sans effet.
- **Kal'Go** (Rare, Pion) — « Actif : Gagne 1 d'une faveur aléatoire. / Actif : Octroie un bonus de +1 ATK et +1 PV à un pion ou empereur allié aléatoire. »  
  Deux actifs : interprétation retenue = un seul des deux par tour. « Un pion ou empereur allié aléatoire » : Kal'Go peut-il se tirer lui-même ? Interprétation retenue : oui, le tirage se fait parmi tous vos pions et vos Empereurs, lui compris ; le bonus est permanent.
- **Sirius Brimstone** (Rare, Pion) — « Passif : Blindé, Ancré. / Passif : Se soigne de 2 pv à la fin du tour »  
  « À la fin du tour » : à la fin de chaque tour, ou seulement du tour de son propriétaire ? Interprétation retenue : à la fin du tour de son propriétaire seulement. Le soin ne dépasse pas ses PV maximum.
- **Destruction** (Rare, Sort) — « Détruit un bâtiment adverse. »  
  « Un bâtiment adverse » : aussi les pions bâtiments (Mur, Tour, Muraille…) ? Interprétation retenue : non, seulement un bâtiment de la rangée de bâtiments adverse (Don de mort vise les pions, pions bâtiments compris).
- **Saa Vie** (Épique, Pion) — « Passif : coûte 1 faveur de moins pour chaque carte dans votre cimetière. / Actif : invoque une carte aléatoire du cimetière »  
  « Invoque une carte aléatoire du cimetière » : quelle carte, de quel cimetière, à quel prix ? Interprétation retenue : un pion tiré au hasard dans votre cimetière, posé gratuitement sur une case libre de votre zone de déploiement, au choix (son effet « à l'arrivée » a lieu). Les sorts et les bâtiments du cimetière ne sont pas tirés.
- **Puissance de Darpha** (Épique, Sort) — « Octroie X PV et ATK à une pion ou empereur. »  
  « À un pion ou empereur » : allié seulement ? Interprétation retenue : la cible est libre (alliée ou adverse). X est le nombre de faveurs Khim Tay payées ; le bonus (+X ATK et +X PV) est permanent.
- **Possession** (Épique, Sort) — « Prend le contrôle d'un pion adverse. »  
  « Prend le contrôle d'un pion adverse » : pour combien de temps, et quels pions ? Interprétation retenue : contrôle définitif d'un pion adverse (jeton ou pion bâtiment compris, pas un Empereur ; Camouflage protège). Le pion reste sur sa case et garde son état (PV, bonus, effets en cours) ; il peut agir dès ce tour comme un pion posé ; à sa mort, sa carte va au cimetière du joueur qui le contrôle.
- **Âpreté** (Épique, Pion) — « Actif : Gagne indéfiniment un mot clé aléatoire. »  
  « Gagne indéfiniment un mot-clé aléatoire » : parmi les 12, ou parmi ceux qu'elle n'a pas ? Interprétation retenue : le mot-clé est tiré parmi ceux qu'elle n'a pas à ce moment, et il est permanent. Selon la note de Julian, un Bouclier consommé est perdu comme tout Bouclier : il peut être tiré de nouveau. Avec les 12 mots-clés, l'actif ne peut plus être utilisé.

### Héra

- **Saignée** (Commun, Sort) — « Infligez 3 dégâts à un pion ou empereur. S'il meurt, la case devient infecté. »  
  La cible est-elle libre ? Interprétation retenue : n'importe quel pion ou Empereur, allié ou adverse (Corrompus compris) ; la case n'est infectée que si la cible meurt de ces dégâts, et jamais dans une zone de déploiement.
- **Pandémie** (Commun, Sort) — « Infecte trois cases. »  
  Quelles cases ? Interprétation retenue : trois cases au choix du joueur, n'importe où sur le plateau hors des zones de déploiement (occupées ou non), sans condition de distance.
- **Bête d'Hépo** (Rare, Pion) — « Passif : Rapide, Vol / Actif : Peut se déplacer de nouveau. »  
  « Peut se déplacer de nouveau » : interprétation retenue : l'actif donne à la Bête un déplacement de plus ce tour (deux déplacements en tout), qu'elle l'utilise avant ou après son premier déplacement ; comme pour tout actif, elle ne peut plus l'utiliser une fois qu'elle a attaqué.
- **Traqueur de la meute** (Rare, Pion) — « Passif : Double attaque. / Passif : chaque attaque repousse la cible d'une case et fait avancer ce pion d'une case. »  
  Dans quel sens le Traqueur avance-t-il ? Interprétation retenue : après chaque attaque, la cible est repoussée d'une case (si rien ne la bloque et si elle n'est pas Ancrée), puis le Traqueur avance d'une case vers elle si cette case est libre ; si la cible est morte, il avance sur la case qu'elle occupait.
- **Scarification** (Rare, Sort) — « Octroie le passif suivant à votre empereur : / "à chaque fois que ce pion subit des dégâts, pioche une carte". »  
  « Votre Empereur », « pioche une carte » : interprétation retenue : vous choisissez un de vos Empereurs (bluff possible) ; il garde ce passif jusqu'à la fin de la partie ; chaque fois qu'il subit des dégâts (même mortels, pas ceux qu'un Bouclier annule), vous prenez la carte du dessus d'un deck de votre choix. Joué deux fois sur le même Empereur : deux cartes par blessure.
- **Framansia** (Rare, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Héra ou Filitus. / Actif : soigne un pion ou empereur d'autant que vous avez de pion. »  
  Qui peut être soigné, et que vaut X ? Interprétation retenue : un pion ou un Empereur allié ; X = nombre de vos pions en jeu (jetons et pions bâtiments compris, Empereurs non comptés) ; le soin ne dépasse pas les PV maximum.
- **Umburz, la contagion** (Épique, Pion) — « Passif : Peut utiliser son actif une fois supplémentaire. / Actif : Infecte une case sur le plateau. »  
  « Peut utiliser son actif une fois supplémentaire », « une case sur le plateau » : interprétation retenue : Umburz peut utiliser son actif deux fois par tour (la seconde ne compte pas dans la limite d'un actif de pion par tour) ; il infecte une case au choix, n'importe où hors des zones de déploiement.

### Filitus

- **Archer** (Commun, Pion) — « Actif : soigne 1 PV à un pion ou empereur allié. »  
  Le texte ne dit plus « à portée ». Interprétation retenue : l'Archer soigne un pion ou un Empereur allié à n'importe quelle distance.
- **Porte-étendard** (Commun, Pion) — « Passif : vos autres pions et empereurs ont +2 PV. »  
  Le texte ne dit plus que le bonus ne se cumule pas. Interprétation retenue : deux Porte-étendards donnent +4 PV à vos autres pions et Empereurs (et +2 PV l'un à l'autre).
- **Floraison** (Commun, Sort) — « Gagne 4 faveurs aléatoires. »  
  « 4 faveurs aléatoires » : interprétation retenue, quatre tirages séparés parmi les 4 decks (on peut recevoir plusieurs faveurs du même deck).
- **Grâce collective** (Commun, Sort) — « Soignez 2 PV à tous vos pions, bâtiments et empereur, puis piochez une carte. »  
  « Et empereur » au singulier : interprétation retenue, vos deux Empereurs sont soignés de 2 PV (soigner un seul des deux révélerait lequel est le vrai, ou demanderait un choix).
- **Inflation** (Commun, Sort) — « Les cartes de votre adversaire coute +2$ jusqu'au prochain tour. »  
  « Jusqu'au prochain tour » : interprétation retenue, jusqu'au début de votre prochain tour (donc pendant tout le tour adverse). Toutes les cartes adverses coûtent 2 $ de plus, comme le +1 $ d'Erik De Fontaine, avec lequel le surcoût se cumule.
- **Temple des Dix** (Commun, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Filitus. / Actif : payer 1, 2 ou 3 pour obtenir autant d'une faveurs aléatoire autre que Filitus. »  
  « Payer 1, 2 ou 3 » : interprétation retenue, on paie 1, 2 ou 3 faveurs Filitus et on reçoit autant de faveurs d'un seul autre deck, tiré au hasard parmi Khim Tay, Héra et Renanda.
- **Trébuchet** (Rare, Pion) — « Passif : Rayon X. / Passif : ses dégâts aux bâtiments sont doublés. »  
  Avec un déplacement « 1 H », le Trébuchet ne quitte pas sa rangée : il n'atteint la dernière rangée adverse, la seule d'où un pion attaque un bâtiment, que si un effet l'y porte (Repli ordonné). Son doublement ne sert donc presque que contre les pions bâtiments, à 7 ou 8 cases. Doit-il pouvoir viser le bâtiment adverse de sa colonne depuis ses rangées 1 et 2 (la rangée de bâtiments comptant comme une rangée de plus, à 8 et 7 cases) ? Interprétation retenue en attendant : non, la règle d'attaque des bâtiments n'est pas changée.
- **Mélène - Mère des Natures.** (Épique, Pion) — « Actif : Invoque deux token arbre. / Actif : inflige 3 points de dégâts aux pions et Empereurs adverses situés à 1 case autour de vos jetons Arbre. »  
  Mélène a deux actifs. Interprétation retenue : un seul des deux par tour (comme tout pion, un actif par tour).
- **Filitu'Hoi** (Épique, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Filitus. / Passif : au début de votre tour, donne +2PV à vos empereurs. »  
  « Donne +2 PV à vos empereurs » : interprétation retenue, un gain permanent (PV actuels et maximum, sans plafond) pour chacun de vos deux Empereurs à chaque début de tour, et non un soin ; quel que soit le niveau du bâtiment.

### Renanda

- **Roublard** (Commun, Pion) — « Passif : lorsque ce pion meurt, posez un piège Bombe sur sa case souhaité. »  
  « Sur sa case souhaitée » : interprétation retenue (choix par défaut annoncé) : à la mort du Roublard, son propriétaire pose un piège Bombe sur la case libre de son choix, hors des zones de déploiement (la case où il est mort comprise). Est-ce bien cela, ou seulement la case où il est mort ?
- **Arquebusier de la Baie** (Commun, Pion) — « Passif : Double attaque / Passif : peut se déplacer d'une case après avoir attaqué. »  
  Avec Double attaque, peut-il attaquer, se déplacer d'une case, puis attaquer de nouveau ? Interprétation retenue : oui ; il ne fait ce déplacement d'une case qu'une fois par tour, après l'une ou l'autre de ses attaques, et ce déplacement ne compte pas dans la limite de pions déplacés (confirmé le 10/12/2026).
- **Mécanicienne de bord** (Commun, Pion) — « Actif : déplacez un pion ou Empereur alliée d'une case. »  
  Note de Julian : « sans limite de portée ». Interprétation retenue : l'actif déplace d'une case, en croix (haut, bas, gauche, droite), vers une case libre, n'importe lequel de vos pions ou de vos Empereurs où qu'il soit sur le plateau (elle-même comprise, pions immobiles compris). Faut-il aussi permettre la diagonale ?
- **Bombe vivante** (Commun, Pion) — « Passif : lorsque ce pion meurt, il inflige 3 dégâts dans un carré d'une case autour. / Actif : se détruit. »  
  « Dans un carré d'une case autour » : interprétation retenue : les 8 cases qui l'entourent, alliés comme adversaires, Empereurs compris (le texte ne dit plus « pions »). Les Empereurs doivent-ils être touchés ?
- **Poison** (Commun, Sort) — « Inflige 1 points de dégâts à un pion ou empereur. Si ce sort cible un empereur, il revient dans votre main à la fin du tour. »  
  Interprétation retenue : le sort vise n'importe quel pion ou Empereur (allié ou adverse). S'il a visé un Empereur, la carte va d'abord au cimetière puis revient dans la main de son joueur à la fin de ce tour (avant la défausse au-delà de 10 cartes), même si le dégât a été annulé par un Bouclier. Est-ce bien cela ?
- **Poi** (Commun, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Renanda. / Actif : payez 2 faveurs Renanda pour poser un piège Bombe. »  
  Le texte ne dit plus où va le piège. Interprétation retenue : sur une case libre au choix, hors des zones de déploiement (comme le sort Bombe), et non plus seulement dans la colonne du bâtiment.
- **Le pirate aux fleurs** (Rare, Pion) — « Passif : se téléporte symétriquement au pion attaqué. »  
  « Se téléporte symétriquement au pion attaqué » : interprétation retenue (choix par défaut annoncé) : après chacune de ses attaques contre un pion ou un Empereur, il passe sur la case opposée, de l'autre côté de sa cible (symétrique par rapport à elle), si cette case est libre ; sinon il reste en place. Il le fait même si la cible est morte de l'attaque, et jamais après l'attaque d'un bâtiment de la rangée.
- **Leopold De Ponce** (Épique, Pion) — « Passif : lorsque Leopold De Ponce arrive sur le plateau invoque un faux Leopold. / Actif : échangez de place avec votre double. »  
  Réponses de Julian du 12/12/2026 appliquées : si le vrai meurt, le faux meurt aussi ; « le faux Leopold utilise le même principe que les Empereurs, le joueur adverse ne sait pas lequel est le vrai. Le faux Leopold disparaît instantanément aux premiers dégâts subis. Tant qu'il est sur le terrain, il peut infliger des dégâts et utiliser son actif comme le vrai. » Points que le texte ne dit pas, interprétation retenue : le faux arrive sur une case libre de la zone de déploiement, au choix ; le joueur désigne ensuite en secret lequel des deux pions est le vrai ; le faux a les statistiques de la carte, se déplace et attaque normalement et n'est pas une carte (il ne va pas au cimetière) ; des dégâts annulés par un Bouclier ne le font pas disparaître ; l'échange de place est visible de l'adversaire (qui ne sait toujours pas lequel est le vrai) ; sans double en jeu, l'actif est refusé ; sans case de déploiement libre, Leopold arrive seul. Est-ce bien cela ?
- **Vasile Davorin** (Rare, Pion) — « Actif : Infecte une case. / Actif : Pose un piège Bombe. »  
  Deux actifs sur un pion : interprétation retenue (choix par défaut annoncé) : un seul des deux par tour. Le texte ne dit pas où : la case infectée et la case du piège sont au choix, n'importe où hors des zones de déploiement (le piège sur une case libre).
- **Ymrid, premier Huvry'Or** (Rare, Pion) — « Passif : si ce pion arrive sur la dernière ligne, il gagne immédiatement +15 ATK et +15PV. »  
  Interprétation retenue (choix par défaut annoncé) : +15 ATK et +15 PV une seule fois dans la partie, quand il entre sur une case de la dernière rangée du plateau (la rangée 8 vue de son propriétaire, celle qui touche les bâtiments adverses), quel que soit le déplacement qui l'y amène (le sien ou un déplacement forcé).
- **Nouveau départ** (Rare, Sort) — « Chaque joueur se défausse de sa main et pioche cinq cartes de deck aléatoires. »  
  « Pioche cinq cartes de deck aléatoires » : interprétation retenue : chaque joueur défausse toute sa main (le sort lui-même est déjà au cimetière), puis pioche 5 cartes ; pour chaque carte, le deck est tiré au hasard parmi ceux où il a le droit de piocher, et il prend la carte du dessus. Le lanceur pioche d'abord. Est-ce bien cela ?
- **Inversement** (Rare, Sort) — « Inverse l'attaque et la vie d'un pion. »  
  Interprétation retenue (choix par défaut annoncé) : le sort échange l'ATK et les PV actuels d'un pion (allié ou adverse, pas un Empereur), sans durée ; ses PV maximum deviennent ses nouveaux PV ; un pion dont les PV tombent à 0 meurt.
- **Port des bandits** (Rare, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 $. / Actif : vole 1$ à votre adversaire. »  
  Interprétation retenue : l'adversaire perd 1 $ et vous gagnez 1 $ ; s'il n'a aucun dollar, l'actif ne peut pas être utilisé. Est-ce bien cela ?
- **Mer des sirènes** (Rare, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Renanda ou Khim Tay. / Actif : attirez de 2 cases vers ce bâtiment un pion adverse de sa colonne ; il perd Camouflage. »  
  Un pion Camouflé ne peut pas être ciblé par les actifs adverses : l'actif du Phare ne pourrait donc jamais retirer Camouflage. Interprétation retenue : cet actif peut viser un pion Camouflé, et le pion perd Camouflage définitivement (jusqu'à ce qu'un effet le lui rende).
- **Meerymah, tueuse de dieu** (Épique, Pion) — « Passif : Camouflage, Bouclier, Rapide / Passif : Si ce pion tue un pion adverse, il peut se déplacer et attaquer de nouveau »  
  Le texte n'a plus de plafond (l'ancienne limite de 2 éliminations par tour a disparu). Interprétation retenue : chaque fois qu'elle élimine un pion adverse (un Faux-Empereur compte, pas un bâtiment de la rangée), elle gagne ce tour un déplacement et une attaque de plus, sans limite ; ce déplacement ne compte pas dans la limite de pions déplacés. Sa portée L attaque à un saut de cavalier, par-dessus les pions (réponse du 12/12/2026).
- **Désespoir** (Épique, Pion) — « Passif : Vous gagnez la partie au début de votre prochain tour. »  
  Interprétation retenue (choix par défaut annoncé) : son propriétaire gagne la partie au début de son prochain tour si Désespoir est encore sur le plateau à ce moment-là (et n'a pas été réduit au silence).
- **Errol** (Rare, Pion) — « Passif : Peut utiliser son actif une fois supplémentaire. / Actif : pose un piège Bombe sur une case. »  
  « Peut utiliser son actif une fois supplémentaire » : interprétation retenue : Errol peut utiliser son actif deux fois par tour, et sa seconde utilisation ne compte pas dans la limite d'un actif de pion par tour. Le texte ne dit plus où va le piège : sur une case libre au choix, hors des zones de déploiement.
- **La Bourde** (Épique, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 $. / Passif : vous pouvez déclencher jusqu'à trois de vos actifs de bâtiment. »  
  Interprétation retenue : tant que La Bourde est en jeu, vous pouvez utiliser jusqu'à trois actifs de bâtiment par tour (au lieu d'un), chaque bâtiment une seule fois.

## Réponses de Julian

Questions tranchées : la traduction et le moteur suivent la réponse.

### Khim Tay

- **Privation** (Commun, Sort) — « Le pion ciblé perd ses passifs et ses actifs. »  
  La perte est maintenant définitive (plus de « jusqu'à votre prochain tour »). Interprétation retenue : le pion reste privé jusqu'à la fin de la partie : il perd ses passifs, ses actifs et tous ses mots-clés (réponse du 10/12/2026), y compris les capacités qu'il a copiées (Kalvan), et il ne peut plus recevoir de mot-clé ensuite. Les effets posés sur lui par d'autres cartes (Fièvre…) restent.
  **Réponse de Julian :** Oui. Silence fait perdre tous les mots clés, passif et actif.
- **Ruth** (Rare, Pion) — « Passif : à son arrivée, ses ATK et PV deviennent ceux du pion ayant le plus de PV sur le plateau (Empereurs exclus). »  
  Si plusieurs pions ont le plus de PV, de qui prend-elle l'ATK ? Interprétation retenue : le joueur choisit parmi eux. Les PV pris sont-ils les PV actuels ou maximum ? Retenu : actuels. Sans autre pion sur le plateau : 0 / 0, elle meurt.
  **Réponse de Julian :** si plusieurs ont le meme nombre de points de vie : le choix est aléatoire
- **Loup Le Baud** (Rare, Pion) — « Passif : gagne +1 ATK pour chaque carte que vous piochez. / Actif : Pioche une carte d'un deck aléatoire. »  
  La pioche de phase 1 (regarder 3, garder 1) compte-t-elle pour 1 carte piochée ? Interprétation retenue : oui, 1 carte gardée = +1 ATK ; les cartes seulement regardées ne comptent pas. Pas de plafond (point à surveiller). La carte piochée par son actif compte aussi.
  **Réponse de Julian :** Je confirme ton interprétation.
- **Muraille noire** (Rare, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay. / Actif : payez 3 faveurs Khim Tay pour invoquer un jeton Muraille (pion bâtiment de 5 PV) : vos pions peuvent attaquer par-dessus la Muraille comme s'ils avaient Rayon X. »  
  Passif ou actif ? Où se pose la Muraille ?
  **Réponse de Julian :** C'est un Actif (3 faveurs Khim Tay). Le jeton Muraille (pion bâtiment 0/5 immobile) se pose sur les 4 premières rangées comme tout pion bâtiment ; les pions de son propriétaire tirent par-dessus comme s'ils avaient Rayon X.
- **Cité des corbeaux** (Rare, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 $. / Actif : copie l'actif d'un bâtiment adverse. »  
  « Copie l'actif d'un bâtiment adverse » : comment ?
  **Réponse de Julian :** On déclenche l'actif d'un bâtiment adverse en payant son coût, comme s'il était à soi.
- **Kalvan - La justice et le crime** (Épique, Pion) — « Passif : à son arrivée, gagne le passif et l'actif d'un pion allié ou adverse. »  
  « Le passif et l'actif » d'un pion qui a plusieurs passifs ou des mots-clés : les copie-t-elle tous ? Interprétation retenue : elle copie tous ses passifs (mots-clés innés compris) et son actif, de façon permanente.
  **Réponse de Julian :** elle récupère tout le texte, passif ou actif d'un pion allié ou adverse. Si le pion ciblé à plusieurs passif, alors la servitrice de Khim Tay a plusieurs passif également.
- **Les trois cœurs d'Animenor** (Épique, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay. / Actif : inflige 2 dégâts à tous les pions et Empereurs adverses situés dans votre moitié du plateau. »  
  « Votre première partie du plateau » : quelle zone ?
  **Réponse de Julian :** « Première partie du plateau » = votre moitié (vos 4 rangées).

### Héra

- **Tour** (Commun, Pion) — « Passif : Riposte, Explosif. »  
  Riposte et Explosif ensemble : la Riposte touche-t-elle aussi les cases autour de l'attaquant ? Interprétation retenue : non, la Riposte n'est pas une attaque, Explosif ne s'applique qu'aux attaques de la Tour.
  **Réponse de Julian :** Je confirme ton interprétation.
- **Sac de chair** (Commun, Pion) — « Actif : s'inflige 2 dégâts pour soigner un pion allié de 2 PV. »  
  Le texte saisi disait « Passif » : est-ce un actif, et le pion soigné doit-il être proche ?
  **Réponse de Julian :** C'est un Actif, sur n'importe quel pion allié (pas de limite de distance).
- **L'ère d'Héra** (Commun, Sort) — « Pendant 2 tours, les joueurs doivent piocher dans le deck Héra. »  
  « Pendant 2 tours » : combien de pioches sont imposées ? Interprétation retenue : les 2 prochains tours de jeu (celui de l'adversaire puis le vôtre), donc une pioche imposée par joueur.
  **Réponse de Julian :** Non, 1 tours de jeu est un tour globale : toi + adversaire.
- **Clonage** (Rare, Sort) — « Invoquez une copie exacte d'un de vos pions en jeu (hors pions bâtiments). »  
  « Copie exacte » : copie-t-on l'état actuel du pion (PV restants, bonus et mots-clés acquis) ou la carte d'origine ? Interprétation retenue : l'état actuel, posé sur votre zone de déploiement ; la copie d'un jeton est un jeton.
  **Réponse de Julian :** copie d'exacte. Si le pion avait des buff, alors la copie les récupère.
- **Pacte de sang** (Rare, Sort) — « Jusqu'à la fin de ce tour, les dégâts que subit votre Empereur sont subis à sa place par l'Empereur adverse de votre choix. »  
  « Votre Empereur » : un seul de vos Empereurs, choisi, ou les deux ? Interprétation retenue : les dégâts subis par vos deux Empereurs ce tour sont subis par l'Empereur adverse choisi (choisir un seul Empereur révélerait lequel vous protégez).
  **Réponse de Julian :** Non, il faut choisir un empereur et un empereur adverse. Tu peux bluffer.
- **Marionnettes de chair** (Rare, Sort) — « Tous vos pions avancent de 3 cases. »  
  Les pions immobiles et les pions bâtiments avancent-ils aussi ?
  **Réponse de Julian :** Tous vos pions, même immobiles (pions bâtiments compris), avancent de 3 cases et s'arrêtent au premier obstacle. L'ancien effet (jouer les déplacements adverses) disparaît.
- **Zajaex'us** (Épique, Pion) — « Passif : à son arrivée, sacrifie votre Faux-Empereur pour gagner +6 ATK et +6 PV. »  
  Si votre Faux-Empereur est déjà mort, que se passe-t-il ? Interprétation retenue : pas de bonus, Zajaex'us reste 6/6. Le sacrifice révèle à l'adversaire lequel de vos Empereurs est le vrai.
  **Réponse de Julian :** Je confirme ton interprétation.
- **Cauchemar** (Épique, Pion) — « Passif : à son arrivée, ses ATK et PV deviennent égaux au nombre de pions dans les cimetières (le votre et celui de votre adversaire). / Passif : Ancré. »  
  ATK et PV recalculés en continu, ou fixés à l'arrivée ?
  **Réponse de Julian :** Uniquement lors de l'arrivé en jeu. Si de nouvelle carte arrivent dans le cimétière, son attaque et sa vie ne pas mise à jour.
- **Usurpation** (Épique, Sort) — « Invoquez un Faux-Empereur, puis mélangez tous vos Empereurs face cachée. »  
  Où pose-t-on le nouveau Faux-Empereur, et le joueur sait-il encore lequel est le vrai après le mélange ? Interprétation retenue : il est posé sur une case libre de votre zone de déploiement ; le joueur sait toujours lequel est le vrai, seul l'adversaire perd l'information (même après Vérité nue).
  **Réponse de Julian :** Je confirme ton interprétation.
- **Éveil des pierres** (Épique, Sort) — « Tous vos bâtiments deviennent des pions bâtiments : ils avancent de 2 cases, gagnent autant d'ATK que de PV, gardent production et actif et se déplacent comme un Guerrier (2 H V, portée 1 H V). »  
  Où arrivent les bâtiments et gardent-ils leur production ? Interprétation retenue : chaque bâtiment quitte sa rangée et entre sur le plateau dans sa colonne, en rangée 2 (ou s'arrête devant un obstacle) ; ATK = PV actuels ; il perd production et actif et devient un pion bâtiment immobile.
  **Réponse de Julian :** Non, il gagne leurs production et leurs actif. Il deviennent des pions mobile pouvant se déplacer comme un guerrier.
- **Échange des âmes** (Épique, Sort) — « Échangez les PV actuels d'un de vos Empereurs avec ceux d'un Empereur adverse. »  
  Les PV reçus peuvent-ils dépasser le maximum de l'Empereur (5 de base) ? Interprétation retenue : oui, le maximum est relevé aux nouveaux PV si besoin.
  **Réponse de Julian :** Je confirme ton interprétation.

### Filitus

- **Chevalier** (Commun, Pion) — « Passif : lorsque ce pion meurt invoque à son emplacement un token arbre. »  
  Où apparaît l'Arbre du Chevalier ?
  **Réponse de Julian :** Tous les jetons Arbre apparaissent comme des pions bâtiments : case libre au choix des 4 premières rangées de leur camp. Exception : le Chevalier de Filitus, dont l'Arbre apparaît sur sa case, à sa mort.
- **Forêt** (Commun, Sort) — « Invoque deux jeton arbres. »  
  Où apparaissent les deux Arbres ?
  **Réponse de Julian :** Tous les jetons Arbre apparaissent comme des pions bâtiments : case libre au choix des 4 premières rangées de leur camp. Exception : le Chevalier de Filitus, dont l'Arbre apparaît sur sa case, à sa mort.
- **L'ère de Filitus** (Rare, Sort) — « Pendant 2 tours, les joueurs doivent piocher dans le deck Filitus. »  
  « Pendant 2 tours » : le sort se joue après la pioche du tour. Interprétation retenue : les 2 tours suivants (celui de l'adversaire puis le vôtre), soit une pioche imposée pour chaque joueur. Ou bien 2 tours de chaque joueur ?
  **Réponse de Julian :** Non, 1 tours de jeu est un tour globale : toi + adversaire.
- **Moxya des larmes** (Rare, Pion) — « Passif : vos tokens arbres ont +3PV / Actif : invoque un token arbre. »  
  Où apparaît l'Arbre invoqué par l'actif ?
  **Réponse de Julian :** Tous les jetons Arbre apparaissent comme des pions bâtiments : case libre au choix des 4 premières rangées de leur camp. Exception : le Chevalier de Filitus, dont l'Arbre apparaît sur sa case, à sa mort.
- **Erik De Fontaine** (Rare, Pion) — « Passif : les cartes de votre adversaire coûtent 1 $ de plus. »  
  +1 faveur de quel deck ? Interprétation retenue : du deck de la carte (pour une hybride, au choix de celui qui paie) ; les cartes universelles et les bâtiments communs, payés uniquement en dollars, ne sont pas affectés.
  **Réponse de Julian :** change par +1 dollars de plus.
- **Capitaine Kraes Miakrevi** (Rare, Pion) — « Passif : Magnétique. / Actif : attirez un pion jusqu'à 5 cases en ligne droite. »  
  « Attirez un pion jusqu'à 5 cases en ligne droite » : interprétation retenue, un pion (allié ou adverse) situé en ligne droite à 5 cases au plus est attiré jusqu'à être adjacent au Colosse (ou arrêté par un obstacle). Les Empereurs sont exclus (convention G3).
  **Réponse de Julian :** Je confirme ton interprétation.
- **Colette du bois** (Épique, Pion) — « Passif : Dès qu'un autre pion allié gagne de l'attaque ou des PV, ce pion pagne +1ATK et +1PV. / Actif : transfère tous ses bonus à un pion allié adjacent. »  
  Qu'est-ce qui compte comme « gagner de l'attaque ou des PV » : les soins et les auras aussi ? Interprétation retenue pour l'actif : elle donne tout ce qu'elle a gagné de façon permanente (ses propres gains comme les bonus reçus d'autres cartes) et revient à 1 ATK / 1 PV ; ce transfert ne compte pas comme un nouveau bonus.
  **Réponse de Julian :** Seuls les bonus comptent (ni les soins ni les auras).
- **Croissance** (Épique, Sort) — « Doublez les ATK et les PV d'un de vos pions. »  
  Pour un pion blessé, doubler les PV double-t-il les PV actuels et le maximum (interprétation retenue), ou seulement le maximum ?
  **Réponse de Julian :** il double ses points de vie actuelle.
- **Sanctuaire inviolable** (Épique, Sort) — « Double le nombre de vos tokens, vous les invoquer sur votre zone de déploiement. »  
  Les jetons doublés sont-ils des copies exactes (bonus et dégâts compris) ou des jetons neufs ? Que se passe-t-il s'il n'y a pas assez de cases libres ?
  **Réponse de Julian :** Des jetons neufs (statistiques de base), autant qu'il y a de place (arrondi à l'inférieur).

### Renanda

- **Danseuse mécanique** (Commun, Pion) — « Passif : Rapide. / Passif : peut se déplacer après avoir attaqué. »  
  Portée « L » : comment attaque-t-elle ?
  **Réponse de Julian :** Réponse de Julian du 12/12/2026 : le pion attaque à un saut de cavalier, par-dessus les pions.
- **Chaîne d'ancre** (Commun, Sort) — « Jusqu'à la fin de son prochain tour, le pion ciblé ne peut plus se déplacer. »  
  Donner Ancré à un pion adverse le protège ensuite de vos propres repousser, attirer et échanger jusqu'à la fin de son prochain tour. Interprétation retenue : la carte peut viser n'importe quel pion, comme écrit ; est-ce voulu ?
  **Réponse de Julian :** chaque l'effet de la carte : le pion ne peut plus du tout se déplacer pendant 1 tour.
- **Baie des confédérés** (Commun, Bâtiment) — « Passif : au début de votre tour, gagnez 1 reroll. / Actif : un pion allié utilise son actif une seconde fois ce tour. »  
  Le pion doit-il avoir déjà utilisé son actif ce tour ? Interprétation retenue : oui, il l'utilise une seconde fois (en payant de nouveau son coût éventuel) ; un pion qui a attaqué ce tour ne peut toujours pas utiliser son actif.
  **Réponse de Julian :** Je confirme ton interprétation.
- **Le Sinathesïa** (Rare, Pion) — « Passif : Blindé / Passif : vos pions peuvent être déployés sur les cases adjacentes au Sinathesïa. »  
  Donnée à vérifier : le Ferrailleur est de type « Pion bâtiment » mais se déplace (1 H V) et n'a pas d'archétype. Interprétation retenue : il garde son déplacement et compte comme pion bâtiment (Baliste, Bélier, Titan d'airain). Est-ce voulu ?
  **Réponse de Julian :** Je confirme ton interprétation.
- **Neona Raxh** (Épique, Pion) — « Passif : Inflige un dégâts à un pion ou empereur adverse lorsque vous piochez une carte. / Actif : Pioche une carte d'un deck aléatoire. »  
  Qui choisit le pion ou l'Empereur adverse qui subit le dégât ?
  **Réponse de Julian :** Réponse de Julian du 12/12/2026 : la cible du dégât est au choix du joueur.
- **Piston de mort** (Épique, Pion) — « Passif : Blindé. / Passif : les pions adverses adjacents à ce pion subissent 30 points de dégâts. »  
  Quand les 30 dégâts s'appliquent-ils ?
  **Réponse de Julian :** Réponse de Julian du 12/12/2026 : les 30 dégâts s'appliquent dès qu'un pion adverse se trouve à côté (4 cases en croix), en continu : à la pose du Piston, quand un pion adverse arrive à côté (déplacement, pose, déplacement forcé).
- **Ödos - Père des titans** (Épique, Pion) — « Actif : tous vos pions avancent d'une case et tous les pions adverses reculent d'une case. »  
  Un seul actif, ou deux ?
  **Réponse de Julian :** Réponse de Julian du 12/12/2026 : un seul actif : tous vos pions avancent d'une case et tous les pions adverses reculent d'une case.
- **Rouage sacré** (Épique, Sort) — « Le prochain sort que vous jouez ce tour est joué deux fois. »  
  Que signifie « jouée deux fois » pour un pion ? Interprétation retenue : le pion est posé, puis une copie exacte est invoquée sur une autre case libre de la zone de déploiement (la copie n'est pas une carte et ne va pas au cimetière) ; un sort applique deux fois tout son effet, avec de nouveaux choix de cibles.
  **Réponse de Julian :** effet uniquement pour les sorts.

### Universelles

- **Bandages de campagne** (Commun, Sort) — « Soignez 3 PV à votre Empereur, puis piochez une carte. »  
  « Votre Empereur » : le joueur choisit lequel de ses deux Empereurs est soigné (interprétation retenue), ce qui ne révèle rien.
  **Réponse de Julian :** Je confirme ton interprétation.

## Effets spéciaux

Ces capacités auront un gestionnaire dédié dans le moteur, nommé par l'id de la carte.

- **Amrar'Ga** (Khim Tay, `khim-tay-vigie-de-l-empire`) : Peut attaquer une case vide à portée (Rayon X compris) ; la case devient détruite.
- **Usurpation** (Héra, `hera-usurpation`) : Invoque un Faux-Empereur supplémentaire (1 ATK, 5 PV) puis mélange l'identité de tous vos Empereurs, face cachée pour l'adversaire.
- **Éveil des pierres** (Héra, `hera-eveil-des-pierres`) : Tous vos bâtiments deviennent des pions bâtiments sur le plateau : ils avancent de 2 cases depuis la rangée de bâtiments et leur ATK devient égale à leurs PV.
- **Échange des âmes** (Héra, `hera-echange-des-ames`) : Échange les PV actuels d'un de vos Empereurs et d'un Empereur adverse (pas de brique d'échange de PV).
- **Colette du bois** (Filitus, `filitus-compagnon-d-airain`) : Transfère à un pion allié adjacent toute l'ATK et tous les PV permanents qu'elle a au-delà des statistiques de sa carte, et revient à ces statistiques.
- **Rouage sacré** (Renanda, `renanda-rouage-sacre`) : Le prochain sort joué ce tour est joué deux fois (réponse de Julian : sorts seulement).
