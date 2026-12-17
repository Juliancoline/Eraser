# Relecture des effets structurés

Fichier produit par `node outils/verifier-effets.mjs --rapport` : ne pas le modifier à la main.

## Avancement

| Deck | Cartes | Traduites | À relire | Effets spéciaux |
| --- | --- | --- | --- | --- |
| Khim Tay | 64 | 50 | 13 | 1 |
| Héra | 58 | 44 | 11 | 3 |
| Filitus | 59 | 51 | 7 | 1 |
| Renanda | 60 | 42 | 16 | 2 |
| Universelles | 43 | 37 | 6 | 0 |
| Récompenses | 3 | 2 | 1 | 0 |
| Empereurs | 14 | 12 | 2 | 0 |
| Jetons | 9 | 1 | 1 | 0 |
| **Total** | **310** | **239** | **57** | **7** |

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

- **Soldat des cendres** (Commun, Pion) — « Passif : à sa mort, sa case devient cendrée. »  
  Ciel cendré ne s'applique que dans votre moitié du plateau : interprétation retenue, si le Soldat des cendres meurt hors de votre moitié, rien ne se passe. Est-ce voulu ?
- **Voile noire** (Commun, Pion) — « Passif : Ancré. / Passif : occupe 2 cases en largeur. / Passif : vos pions tirent à travers ce pion, et leur attaque inflige alors +2 dégâts. »  
  « Vos pions qui tirent à travers infligent +2 » : interprétation retenue : vos pions tirent par-dessus la Voile noire (comme par-dessus le jeton Muraille), et une attaque qui passe à travers elle inflige +2 dégâts (une fois par Voile traversée). Les pions adverses ne tirent pas à travers elle (sauf Rayon X). Est-ce bien cela ?
- **Bourreau** (Commun, Pion) — « Passif : quand ce pion élimine un pion ou Empereur, invoquez 1 jeton Tombe sur la case de sa victime. »  
  « Invoque un jeton Tombe à son emplacement » : interprétation retenue, sur la case du pion ou de l'Empereur qu'il vient d'éliminer (pas sur la sienne) ; rien quand il détruit un bâtiment, qui n'a pas de case. Est-ce bien cela ?
- **Sirius Brimstone** (Rare, Pion) — « Passif : Blindé, Ancré. / Passif : à la fin de votre tour, se soigne de 2 PV. »  
  « À la fin du tour » : à la fin de chaque tour, ou seulement du tour de son propriétaire ? Interprétation retenue : à la fin du tour de son propriétaire seulement. Le soin ne dépasse pas ses PV maximum.
- **Slaviri** (Rare, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay et 1 / 2 / 3 faveurs Filitus. / Actif : payez 1 faveur Khim Tay et 1 faveur Filitus pour qu'un pion ou Empereur allié gagne Bouclier. »  
  « Payez 1 faveurs Khim Tay et Filitus » : interprétation retenue, 1 faveur Khim Tay et 1 faveur Filitus ; Bouclier va à un pion ou Empereur allié. La production « 1 / 2 / 3 faveurs Khim Tay et Filitus » donne autant de faveurs de chacune des deux divinités. Est-ce bien cela ?
- **Saa Vie - Roi des Immortelles ** (Épique, Pion) — « Passif : coûte 1 faveur de moins par carte dans votre cimetière. / Actif : ressuscitez gratuitement sur votre zone de déploiement 1 pion aléatoire de votre cimetière. »  
  « Invoque une carte aléatoire du cimetière » : quelle carte, de quel cimetière, à quel prix ? Interprétation retenue : un pion tiré au hasard dans votre cimetière, posé gratuitement sur une case libre de votre zone de déploiement, au choix (son effet « à l'arrivée » a lieu). Les sorts et les bâtiments du cimetière ne sont pas tirés.
- **Éclipse** (Épique, Sort) — « Piochez 1 carte par pion que vous avez en jeu. »  
  « Autant que vous avez de pion sur votre plateau » : interprétation retenue, vos pions en jeu, jetons et pions bâtiments compris, Empereurs exclus (« pion » exclut les Empereurs).
- **Âpreté** (Épique, Pion) — « Actif : ce pion gagne 1 mot-clé aléatoire. »  
  « Gagne indéfiniment un mot-clé aléatoire » : parmi les 12, ou parmi ceux qu'elle n'a pas ? Interprétation retenue : le mot-clé est tiré parmi ceux qu'elle n'a pas à ce moment, et il est permanent. Selon la note de Julian, un Bouclier consommé est perdu comme tout Bouclier : il peut être tiré de nouveau. Avec les 12 mots-clés, l'actif ne peut plus être utilisé.
- **Sœur sombre** (Commun, Pion) — « Passif : Rayon X. / Passif : son attaque inflige +1 dégât par pion ou Empereur adverse qu'elle traverse. »  
  « +1 dégât par pion ou Empereur adverse qu'elle traverse » : interprétation retenue : son attaque inflige +1 dégât par pion ou Empereur adverse que la ligne de tir traverse avant sa cible (grâce à Rayon X) ; les alliés traversés ne comptent pas. Est-ce bien cela ?
- **Calamité** (Épique, Pion) — « Passif : à son arrivée, son ATK et ses PV deviennent égaux à X. »  
  « Payer X faveur de Khim Tay pour gagner autant d'ATK et de PV » : interprétation retenue, X est le coût de la carte (X faveurs Khim Tay, choisi en la jouant) et le pion arrive avec X ATK et X PV, comme les autres pions X. Est-ce bien cela ?
- **Spectre du Väal** (Commun, Pion) — « Passif : Vol. / Passif : à son arrivée, s'il a été ressuscité, gagne +5 ATK et +5 PV. »  
  « S'il a été ressuscité, gagne +5 ATK +PV » : le nombre de PV manque ; interprétation retenue, à son arrivée, s'il a été ramené par un effet « ressuscitez » (Tombe, Saa Vie), il gagne +5 ATK et +5 PV ; avec la Crypte de la Cité Éternelle en jeu, il gagne en plus ses +2 ATK, +2 PV et +1 déplacement. Est-ce bien cela ?

### Héra

- **Pandémie** (Commun, Sort) — « Infectez 3 cases. »  
  Quelles cases ? Interprétation retenue : trois cases au choix du joueur, n'importe où sur le plateau, zones de déploiement comprises depuis le 13/12/2026 (occupées ou non), sans condition de distance.
- **Née pour tuer** (Commun, Sort) — « Un pion ou Empereur allié gagne Enragé. »  
  Enragé ne compte qu'au tour où le pion arrive (il peut alors attaquer les Empereurs malgré le mal de l'invocation) : sur un pion déjà en jeu depuis un tour, ou sur un Empereur, il ne change rien. Le gardez-vous tel quel ?
- **Bête d'Hépo** (Rare, Pion) — « Passif : Rapide, Vol. / Actif : ce pion peut se déplacer de nouveau. »  
  « Peut se déplacer de nouveau » : interprétation retenue : l'actif donne à la Bête un déplacement de plus ce tour (deux déplacements en tout), qu'elle l'utilise avant ou après son premier déplacement ; comme pour tout actif, elle ne peut plus l'utiliser une fois qu'elle a attaqué.
- **Umburz - la Contagion** (Épique, Pion) — « Passif : peut utiliser son actif 2 fois par tour. / Actif : infectez 1 case. »  
  « Peut utiliser son actif une fois supplémentaire », « une case sur le plateau » : interprétation retenue : Umburz peut utiliser son actif deux fois par tour (la seconde ne compte pas dans la limite d'un actif de pion par tour) ; il infecte une case au choix, n'importe où sur le plateau (zones de déploiement comprises depuis le 13/12/2026).
- **Usurpation** (Épique, Sort) — « Invoquez sur votre zone de déploiement une copie d'un de vos Empereurs, puis désignez en secret lequel de vos Empereurs est le vrai. »  
  Interprétation retenue : la copie reprend l'état actuel de l'Empereur copié (PV, bonus, mots-clés) et arrive sur une case libre de votre zone de déploiement ; puis vous désignez en secret, parmi tous vos Empereurs (copie comprise), lequel est le vrai. Votre adversaire ne voit pas ce choix ; si Vérité avait révélé le vrai, il ne le sait plus. Est-ce bien cela ?
- **Z'bela - le Traître** (Rare, Pion) — « Actif : sacrifiez un de vos jetons Zal'Dry pour infliger 1 dégât à un Empereur adverse aléatoire. »  
  Le jeton Zal'Dry sacrifié inflige aussi, à sa mort, 1 dégât à un Empereur adverse aléatoire : avec l'actif, cela fait 2 dégâts (tirés séparément). Est-ce voulu ?
- **Mirenred - l'Opportunité** (Épique, Pion) — « Passif : chaque fois que vous piochez 1 carte, gagnez 1 faveur Héra. »  
  « Pour chaque carte piochée » : interprétation retenue, chaque carte que vous piochez (pioche du tour et effets), pas celles de l'adversaire. Est-ce bien cela ?
- **Destruction** (Épique, Pion) — « Passif : Bouclier. / Passif : peut utiliser son actif autant de fois que vous voulez par tour. / Actif : sacrifiez un autre pion allié ; ce pion gagne +1 ATK, puis se déplace sur une case adjacente. »  
  « Se déplace sur case adjacente choisie » : interprétation retenue : après le sacrifice, ce pion gagne +1 ATK, puis vous le déplacez sur une case libre adjacente (4 cases en croix), sans utiliser un des déplacements du tour ; s'il n'y en a pas, il ne bouge pas. Le gain de déplacement d'avant (+1 déplacement) est retiré.

### Filitus

- **Forêt** (Commun, Sort) — « Invoquez 2 jetons Arbre, ou transformez 2 de vos jetons Arbre en jetons Dryade. »  
  Interprétation retenue : le joueur choisit l'un des deux effets en jouant le sort. « Transformez 2 Arbre » : 2 de vos jetons Arbre, au choix, deviennent des jetons Dryade sur leur case (comme Marche de la forêt) ; avec un seul Arbre, il est le seul transformé. Les Arbres invoqués suivent la règle des pions bâtiments. Est-ce bien cela ?
- **Muraille** (Rare, Pion) — « Passif : Ancré, Blindé. / Passif : occupe 4 cases en largeur. / Passif : vos pions peuvent traverser ce pion. »  
  Comme le Rempart : vos pions et vos Empereurs traversent la Muraille pendant leur déplacement, sans pouvoir s'arrêter dessus ; ils ne tirent pas à travers elle.
- **Erik De Fontaine** (Rare, Pion) — « Passif : les cartes de votre adversaire coûtent 1 faveur de plus. »  
  Interprétation retenue : une carte adverse qui coûte des faveurs coûte 1 faveur de plus, de la divinité de son coût (pour une hybride, la première de son coût). Les cartes payées seulement en PO (universelles, bâtiments communs) ne coûtent rien de plus. Est-ce bien cela ?
- **Colette du bois** (Rare, Pion) — « Passif : chaque fois qu'un autre pion allié est soigné, ce pion gagne +1 ATK et +1 PV. / Actif : transférez tous les bonus de ce pion à un pion allié adjacent. »  
  « Chaque fois qu'un autre pion allié se soigne » : interprétation retenue, chaque soin reçu par un autre de vos pions (pas un Empereur), quelle qu'en soit la source, s'il lui rend au moins 1 PV. Est-ce bien cela ?
- **Hyndarr - Reine des montagnes** (Épique, Pion) — « Passif : Ancré. / Passif : à sa mort, invoquez 1 jeton Colosse sur votre zone de déploiement. »  
  « À sa mort, invoque 8/8 colosse Ancré » : il n'y avait pas de jeton Colosse ; Claude l'a créé (jeton-colosse : 8 ATK, 8 PV, Ancré, déplacement et portée 1 H V, comme l'archétype Colosse). À ajuster dans l'onglet « Cartes » de l'atelier (filtre Jeton).
- **Fôrêt enchanté** (Rare, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Filitus. / Actif : sacrifiez un jeton Arbre de la colonne de ce bâtiment pour invoquer 1 jeton Dryade sur sa case. »  
  « Sacrifiez un jeton Arbre adjacent … dans la ligne de ce bâtiment » : un bâtiment est hors du plateau, rien ne lui est adjacent ; interprétation retenue : un de vos jetons Arbre de la colonne de ce bâtiment (n'importe quelle rangée), remplacé par une Dryade sur sa case. Est-ce bien cela ?
- **Sœur des feuilles** (Rare, Pion) — « Passif : Rayon X. / Passif : son attaque inflige +1 dégât par pion ou Empereur allié qu'elle traverse. »  
  « +1 dégât par pion ou Empereur allié qu'elle traverse » : interprétation retenue : comme Sœur sombre, son attaque (grâce à Rayon X) inflige +1 dégât par pion ou Empereur allié que la ligne de tir traverse avant sa cible ; les adverses traversés ne comptent pas. Est-ce bien cela ?

### Renanda

- **Sans Honneur** (Commun, Pion) — « Passif : à sa mort, posez 1 piège Bombe. »  
  « Sur sa case souhaitée » : interprétation retenue (choix par défaut annoncé) : à la mort du Roublard, son propriétaire pose un piège Bombe sur la case libre de son choix, n'importe où sur le plateau (la case où il est mort comprise ; zones de déploiement comprises depuis le 13/12/2026). Est-ce bien cela, ou seulement la case où il est mort ?
- **Arquebusier de la Baie** (Commun, Pion) — « Passif : Double attaque. / Passif : après avoir attaqué, peut se déplacer de 1 case. »  
  Avec Double attaque, peut-il attaquer, se déplacer d'une case, puis attaquer de nouveau ? Interprétation retenue : oui ; il ne fait ce déplacement d'une case qu'une fois par tour, après l'une ou l'autre de ses attaques, et ce déplacement ne compte pas dans la limite de pions déplacés (confirmé le 10/12/2026).
- **Méduse de Nash** (Commun, Pion) — « Actif : déplacez un pion ou Empereur allié de 1 case. »  
  Note de Julian : « sans limite de portée ». Interprétation retenue : l'actif déplace d'une case, en croix (haut, bas, gauche, droite), vers une case libre, n'importe lequel de vos pions ou de vos Empereurs où qu'il soit sur le plateau (elle-même comprise, pions immobiles compris). Faut-il aussi permettre la diagonale ?
- **Aileron du Léviathan** (Commun, Pion) — « Passif : à sa mort, infligez 2 dégâts à chaque pion ou Empereur des 8 cases qui entourent ce pion. / Actif : sacrifiez ce pion. »  
  « Dans un carré d'une case autour » : interprétation retenue : les 8 cases qui l'entourent, alliés comme adversaires, Empereurs compris (le texte ne dit plus « pions »). Les Empereurs doivent-ils être touchés ?
- **Poi** (Commun, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Renanda. / Actif : payez 2 faveurs Renanda pour poser 1 piège Bombe. »  
  Le texte ne dit plus où va le piège. Interprétation retenue : sur une case libre au choix, n'importe où sur le plateau (comme le sort Bombe ; zones de déploiement comprises depuis le 13/12/2026), et non plus seulement dans la colonne du bâtiment.
- **Zam Man - l'Hypocrisie** (Rare, Pion) — « Passif : après avoir attaqué, téléporte sa cible sur la case symétrique, de l'autre côté de ce pion. Si un pion s'y trouve, ils échangent leurs places ; si cette case est hors du plateau, sa cible échange sa place avec ce pion. »  
  Interprétation retenue (texte et note de l'atelier) : la case d'arrivée est la symétrique de la cible par rapport à l'Homme de fer. Si un pion l'occupe, la cible et lui échangent leurs places ; si elle est hors du plateau ou détruite, la cible échange sa place avec l'Homme de fer. Rien si la cible est morte, Ancrée (adverse) ou large, ni après l'attaque d'un bâtiment. Est-ce bien cela ?
- **Leopold De Ponce** (Épique, Pion) — « Passif : à son arrivée, invoquez 1 faux Leopold sur votre zone de déploiement, puis désignez en secret lequel des deux est le vrai. / Actif : échangez la position de ce pion et de son double. »  
  Réponses de Julian du 12/12/2026 appliquées : si le vrai meurt, le faux meurt aussi ; « le faux Leopold utilise le même principe que les Empereurs, le joueur adverse ne sait pas lequel est le vrai. Le faux Leopold disparaît instantanément aux premiers dégâts subis. Tant qu'il est sur le terrain, il peut infliger des dégâts et utiliser son actif comme le vrai. » Points que le texte ne dit pas, interprétation retenue : le faux arrive sur une case libre de la zone de déploiement, au choix ; le joueur désigne ensuite en secret lequel des deux pions est le vrai ; le faux a les statistiques de la carte, se déplace et attaque normalement et n'est pas une carte (il ne va pas au cimetière) ; des dégâts annulés par un Bouclier ne le font pas disparaître ; l'échange de place est visible de l'adversaire (qui ne sait toujours pas lequel est le vrai) ; sans double en jeu, l'actif est refusé ; sans case de déploiement libre, Leopold arrive seul. Est-ce bien cela ?
- **Vasile Davorin** (Rare, Pion) — « Actif : infectez 1 case. / Actif : posez 1 piège Bombe. »  
  Deux actifs sur un pion : interprétation retenue (choix par défaut annoncé) : un seul des deux par tour. Le texte ne dit pas où : la case infectée et la case du piège sont au choix, n'importe où sur le plateau, zones de déploiement comprises depuis le 13/12/2026 (le piège sur une case libre).
- **Ymrid - Premier Huvry'Or** (Rare, Pion) — « Passif : quand ce pion entre sur la dernière rangée, il gagne +15 ATK et +15 PV. »  
  Interprétation retenue (choix par défaut annoncé) : +15 ATK et +15 PV une seule fois dans la partie, quand il entre sur une case de la dernière rangée du plateau (la rangée 8 vue de son propriétaire, celle qui touche les bâtiments adverses), quel que soit le déplacement qui l'y amène (le sien ou un déplacement forcé).
- **Meerymah - Tueuse de dieu** (Épique, Pion) — « Passif : Camouflage, Bouclier, Rapide. / Passif : quand ce pion élimine un pion adverse, il peut se déplacer et attaquer de nouveau. »  
  Le texte n'a plus de plafond (l'ancienne limite de 2 éliminations par tour a disparu). Interprétation retenue : chaque fois qu'elle élimine un pion adverse (un Faux-Empereur compte, pas un bâtiment de la rangée), elle gagne ce tour un déplacement et une attaque de plus, sans limite ; ce déplacement ne compte pas dans la limite de pions déplacés. Sa portée L attaque à un saut de cavalier, par-dessus les pions (réponse du 12/12/2026).
- **Rotas Qhat** (Épique, Pion) — « Passif : Blindé. / Passif : chaque fois qu'un Empereur adverse se déplace, ce pion avance de 1 case vers lui. »  
  « Avance d'une case pour chaque déplacement des Empereurs adverses » : interprétation retenue : chaque fois qu'un Empereur adverse se déplace (par son joueur ou par un effet, même pendant votre tour), Rotas Qhat avance de 1 case vers lui, en ligne droite ou en diagonale, s'il n'est pas bloqué. Faut-il plutôt avancer vers le camp adverse ?
- **Neona Raxh** (Épique, Pion) — « Actif : chaque joueur défausse 1 carte de sa main. / Actif : chaque joueur pioche 1 carte. »  
  « Vous et votre adversaire défaussez une carte » : interprétation retenue : chaque joueur choisit la carte qu'il défausse de sa propre main (un joueur sans carte n'en défausse pas) ; l'autre actif fait piocher 1 carte à chaque joueur. Un seul des deux actifs par tour. Est-ce bien cela, ou la carte défaussée est-elle aléatoire ?
- **Errol** (Rare, Pion) — « Passif : peut utiliser son actif 2 fois par tour. / Actif : posez 1 piège Bombe. »  
  « Peut utiliser son actif une fois supplémentaire » : interprétation retenue : Errol peut utiliser son actif deux fois par tour, et sa seconde utilisation ne compte pas dans la limite d'un actif de pion par tour. Le texte ne dit plus où va le piège : sur une case libre au choix, n'importe où sur le plateau (zones de déploiement comprises depuis le 13/12/2026).
- **Echo des abysses** (Commun, Pion) — « Passif : à la fin de votre tour, ce pion gagne 1 charge. / Actif : infligez 1 dégât par charge à un pion adverse adjacent, puis sacrifiez ce pion. »  
  « À chaque fin de tour, compte 1 » : interprétation retenue, à la fin de chacun de vos tours (pas ceux de l'adversaire) ; l'actif inflige 1 dégât par tour compté à un pion adverse adjacent, puis le Prototype est sacrifié. Est-ce bien cela ?
- **Vizius - Dieu Serpent** (Épique, Pion) — « Passif : Double attaque, Hâte. / Passif : après avoir attaqué, repousse sa cible de 3 cases, puis avance de 3 cases vers elle. »  
  « Ses attaques repoussent de 3 puis vous attire de trois » : interprétation retenue, après chaque attaque, la cible est repoussée de 3 cases, puis Vizius avance de 3 cases vers elle (comme le Traqueur de la meute). Est-ce bien cela ?
- **Moine Maïk** (Rare, Pion) — « Passif : Double attaque, Vol. / Passif : après avoir attaqué, repousse sa cible de 1 case, puis avance de 1 case. »  
  Dans quel sens le Traqueur avance-t-il ? Interprétation retenue : après chaque attaque, la cible est repoussée d'une case (si rien ne la bloque et si elle n'est pas Ancrée), puis le Traqueur avance d'une case vers elle si cette case est libre ; si la cible est morte, il avance sur la case qu'elle occupait.

### Universelles

- **Père Saltim** (Épique, Pion) — « Actif : gagnez 10 faveurs au choix. / Actif : piochez 2 cartes. »  
  Deux actifs : interprétation retenue, un seul des deux par tour (comme les autres pions à deux actifs).
- **Athéisme** (Épique, Sort) — « Gagnez X PO. »  
  Coût saisi : X faveurs de chacune des 4 divinités (4 sceaux « X »), effet « gagnez autant de PO que X ». Interprétation retenue, celle du coût tel qu'il est écrit : le joueur choisit X, paie X faveurs de chaque divinité (4 × X en tout) et gagne X PO ; dans un deck d'une seule divinité, X vaut donc 0. Ne voulais-tu pas plutôt « payez X faveurs, de n'importe quelles divinités, pour gagner X PO » ?
- **Marché** (Rare, Bâtiment) — « Actif : payez 5 / 4 / 2 PO pour piocher la première carte commune de votre deck. / Actif : payez 10 / 9 / 7 PO pour piocher la première carte rare de votre deck. / Actif : payez 15 / 14 / 12 PO pour piocher la première carte épique de votre deck. »  
  Note de Julian : « en augmentant de niveau ce bâtiment, réduit de 1 PO au niveau 2, et réduit de 3 PO au niveau 3 le coût de ses actifs ». Interprétation retenue : 3 PO de moins au niveau 3 en tout (5 / 4 / 2, 10 / 9 / 7, 15 / 14 / 12), et non 1 + 3 = 4. Le Marché ne produit plus de PO. Un seul actif de bâtiment par tour, comme les autres.
- **Port des bandits** (Rare, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 PO. / Actif : volez 1 PO à votre adversaire. »  
  Interprétation retenue : l'adversaire perd 1 $ et vous gagnez 1 $ ; s'il n'a aucun dollar, l'actif ne peut pas être utilisé. Est-ce bien cela ?
- **Prêcheur de la bonne parole** (Commun, Pion) — « Actif : gagnez 2 faveurs au choix. »  
  « Deux faveurs de votre choix » : interprétation retenue, 2 faveurs d'une même divinité choisie (comme Prière ouverte).
- **Polythéiste** (Épique, Sort) — « Piochez 1 carte de chaque divinité de votre deck. »  
  « Piochez 1 carte de chaque divinité de votre deck » : interprétation retenue, pour chacune des 4 divinités dont votre deck contient encore une carte, vous prenez la première carte de cette divinité (la carte appartient au deck de cette divinité ; une universelle ne compte pour aucune). Le deck n'est pas mélangé ensuite.

### Récompenses

- **La compagnie de la Rose Ardente** (Épique, Sort) — « Invoquez Errol, Sirius Brimstone, Umis Grise et Sieg Korvin sur votre zone de déploiement. Ils gagnent +3 ATK et +3 PV. »  
  Sort (modification de Julian du 12/12/2026). Interprétation retenue : les quatre pions invoqués sont neufs (ils ne viennent ni de la main, ni du deck, ni du cimetière) et ne sont pas des cartes : éliminés, ils disparaissent ; chacun arrive sur une case libre de la zone de déploiement, au choix ; s'il manque des cases, on invoque ceux qui tiennent, dans l'ordre du texte ; le bonus est définitif.

### Empereurs

- **Eraserias - Créateur de monde** (Épique, Empereur) — « Passif : Ancré. / Passif : ne peut ni attaquer ni se déplacer. / Passif : vous n'avez pas de Faux-Empereur. / Passif : au tour 15, se réveille et se transforme en Eraserias - Destructeur de planète. »  
  « Au tour 15, se réveille et se transforme en Eraserias - Destructeur de planète » : interprétation retenue, au début du tour de son joueur dans la 15e manche (« Tour 15 » à l'écran), l'Empereur prend la carte Eraserias - Destructeur de planète : son déplacement (4 H V D), sa portée (1 H V), Vol, Explosif et son ATK égale à ses PV ; il garde ses PV actuels (et ceux qu'il a gagnés), reste le vrai Empereur, et n'est plus Ancré ni immobile. Est-ce bien cela ?
- **L'inconnue** (Épique, Empereur) — « Actif : gagnez 1 faveur au choix. »  
  L'inconnue appartient aux universelles : elle ne donne pas de faveur de divinité au début du tour (la faveur du tour suit alors la divinité la plus présente dans le deck). Son actif donne 1 faveur d'une divinité au choix. Est-ce bien cela ?

### Jetons

- **Tombe** (undefined, undefined) — « Passif : au début de votre prochain tour, éliminez ce pion, puis ressuscitez gratuitement sur sa case 1 pion Khim Tay aléatoire de votre cimetière. »  
  Interprétation retenue : au début du prochain tour de son propriétaire, la Tombe est éliminée, puis un pion Khim Tay tiré au hasard dans son cimetière est posé gratuitement sur la case de la Tombe (ses effets « à son arrivée » jouent). Sans pion Khim Tay au cimetière, la Tombe disparaît sans rien invoquer. La Tombe est un pion bâtiment : elle arrive sur une case libre des 4 premières rangées de son camp.

## Réponses de Julian

Questions tranchées : la traduction et le moteur suivent la réponse.

### Khim Tay

- **Mage de la Mort** (Commun, Pion) — « Actif : invoquez 1 jeton Araignée sur votre zone de déploiement. / Actif : un jeton Araignée allié gagne Hâte. »  
  « Donne Hâte à un jeton Araignée » : interprétation retenue, un de vos jetons Araignée au choix gagne Hâte pour toujours. Les deux actifs : un seul par tour, au choix. Est-ce bien cela ?
  **Réponse de Julian :** Julian, 17/12/2026 : l'effet Hâte est retiré de la carte, à reporter avec la prochaine mise à jour de l'atelier (C7). Reste I3.
- **Don de portée** (Commun, Sort) — « Un pion ou Empereur allié gagne +1 portée. »  
  « Octroie +1 de portée » : bonus permanent ? Interprétation retenue : oui, +1 case de portée jusqu'à la fin de la partie. Il ne change rien à une portée en L (Etel, Kalvan) ni à un pion sans portée (Mur) : le sort peut les viser, sans effet.
  **Réponse de Julian :** Julian, 17/12/2026 : confirmé : +1 portée définitive (C6).
- **Terres des nuits Eternelles. ** (Commun, Sort) — « Cendrez vos 5 premières rangées jusqu'au début de votre prochain tour. »  
  « Cendre vos cinq premières lignes du plateau pour ce tour-ci uniquement » : interprétation retenue, comme le Trône de Khim Tay : vos 5 premières rangées restent cendrées jusqu'au début de votre prochain tour (sinon la carte ne protège de rien : l'adversaire ne joue que pendant son tour). Les 5 rangées dépassent votre moitié (la rangée du milieu du plateau de 9, ou la 4e rangée adverse sur 8) : la carte l'emporte sur la règle « seulement votre moitié ». Une case déjà cendrée par l'adversaire ne change pas, et une case que vous aviez cendrée pour toute la partie le reste. Est-ce bien cela ?
  **Réponse de Julian :** Julian, 17/12/2026 : confirmé (C4).
- **Privation** (Commun, Sort) — « Un pion perd ses passifs et ses actifs. »  
  La perte est maintenant définitive (plus de « jusqu'à votre prochain tour »). Interprétation retenue : le pion reste privé jusqu'à la fin de la partie : il perd ses passifs, ses actifs et tous ses mots-clés (réponse du 10/12/2026), y compris les capacités qu'il a copiées (Kalvan), et il ne peut plus recevoir de mot-clé ensuite. Les effets posés sur lui par d'autres cartes (Fièvre…) restent.
  **Réponse de Julian :** Oui. Silence fait perdre tous les mots clés, passif et actif.
- **Bibliothèque interdite** (Commun, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay. / Actif : payez 2 faveurs Khim Tay pour qu'un pion allié gagne Voyance jusqu'à la fin de votre prochain tour. »  
  « Donner Voyance à un pion pour le tour prochain seulement » : interprétation retenue, un pion allié a Voyance jusqu'à la fin de votre prochain tour (Voyance ne sert qu'à vos pioches : elle couvre la pioche de votre prochain tour). Est-ce bien cela, et le pion doit-il être allié ?
  **Réponse de Julian :** Julian, 17/12/2026 : confirmé : Voyance jusqu'à la fin de votre prochain tour (C2).
- **Démolition** (Rare, Sort) — « Détruisez un bâtiment ou un pion bâtiment adverse. »  
  « Un bâtiment adverse » : aussi les pions bâtiments (Mur, Tour, Muraille…) ? Interprétation retenue : non, seulement un bâtiment de la rangée de bâtiments adverse (Don de mort vise les pions, pions bâtiments compris).
  **Réponse de Julian :** Julian, 17/12/2026 : aussi un pion bâtiment (A12).
- **Muraille noire** (Rare, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay. / Actif : payez 3 faveurs Khim Tay pour invoquer 1 jeton Muraille ; vos pions attaquent par-dessus. »  
  Passif ou actif ? Où se pose la Muraille ?
  **Réponse de Julian :** C'est un Actif (3 faveurs Khim Tay). Le jeton Muraille (pion bâtiment 0/5 immobile) se pose sur les 4 premières rangées comme tout pion bâtiment ; les pions de son propriétaire tirent par-dessus comme s'ils avaient Rayon X.
- **Cité des corbeaux** (Rare, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay. / Actif : utilisez l'actif d'un bâtiment adverse en payant son coût. »  
  « Copie l'actif d'un bâtiment adverse » : comment ?
  **Réponse de Julian :** On déclenche l'actif d'un bâtiment adverse en payant son coût, comme s'il était à soi.
- **Dalpha - Enfant de la destruction** (Épique, Pion) — « Passif : Rayon X, Camouflage, Explosif. / Passif : ce pion a -3 portée. / Actif : ce pion gagne +1 portée. »  
  « Ce pion a -3 portée ; actif : ce pion gagne +1 portée » : interprétation retenue : sa portée de 3 H V D devient 0 à son arrivée (il ne peut pas attaquer) ; chaque actif lui donne +1 portée pour toujours (un par tour : 1, 2, 3…). Privation (qui retire ses capacités) lui rend sa portée de base. Est-ce bien cela ?
  **Réponse de Julian :** Julian, 17/12/2026 : confirmé (C10).
- **Lila - l'enfant perdue** (Épique, Pion) — « Passif : vos pions Araignée ont +2 ATK. / Actif : invoquez 3 jetons Araignée sur votre zone de déploiement. »  
  « Vos pions de type Araignée » : aucun pion n'avait ce type. Interprétation retenue : les jetons Araignée ont reçu le type Araignée (en plus de Créature), ils gagnent donc +2 ATK comme avant. L'Araignée du Val'Helm (type Bête) et le Chevaucheur d'araignée n'en profitent pas. Faut-il leur donner aussi le type Araignée ?
  **Réponse de Julian :** Julian, 17/12/2026 : toutes vos Araignées profitent du bonus (D4) : le jeton Araignée, la Mère pondeuse, la Tiseuse de toile et l'Araignée du Val'Helm, qui ont toutes le type Araignée ; le Chevaucheur d'araignée n'a pas ce type et reste Humain (choix de Julian).
- **Aktiss Sombr'Hol** (Épique, Pion) — « Passif : à son arrivée, copie les passifs et les actifs d'un autre pion. »  
  « Le passif et l'actif » d'un pion qui a plusieurs passifs ou des mots-clés : les copie-t-elle tous ? Interprétation retenue : elle copie tous ses passifs (mots-clés innés compris) et son actif, de façon permanente.
  **Réponse de Julian :** elle récupère tout le texte, passif ou actif d'un pion allié ou adverse. Si le pion ciblé à plusieurs passif, alors la servitrice de Khim Tay a plusieurs passif également.
- **Œil de Khim Tay** (Épique, Sort) — « Un pion ou Empereur gagne +X ATK et +X PV. »  
  « À un pion ou empereur » : allié seulement ? Interprétation retenue : la cible est libre (alliée ou adverse). X est le nombre de faveurs Khim Tay payées ; le bonus (+X ATK et +X PV) est permanent.
  **Réponse de Julian :** Julian, 17/12/2026 : interprétation confirmée (A2).
- **Possession** (Épique, Sort) — « Prenez le contrôle d'un pion adverse. »  
  « Prend le contrôle d'un pion adverse » : pour combien de temps, et quels pions ? Interprétation retenue : contrôle définitif d'un pion adverse (jeton ou pion bâtiment compris, pas un Empereur ; Camouflage protège). Le pion reste sur sa case et garde son état (PV, bonus, effets en cours) ; il peut agir dès ce tour comme un pion posé ; à sa mort, sa carte va au cimetière du joueur qui le contrôle.
  **Réponse de Julian :** Julian, 17/12/2026 : « Parfait » (A11).
- **Les trois cœurs d'Animenor** (Épique, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay. / Actif : payez 5 faveurs Khim Tay pour cendrer vos 5 premières rangées jusqu'au début de votre prochain tour. »  
  « Pour ce tour uniquement » : Ciel cendré ne protège que pendant le tour adverse (on ne peut pas cibler vos pions cachés par un sort ou un actif). Interprétation retenue : votre moitié reste cendrée jusqu'au début de votre prochain tour. Est-ce bien cela ?
  **Réponse de Julian :** Julian, 17/12/2026 : vos 5 premières rangées, comme Terres des nuits Éternelles, jusqu'au début de votre prochain tour (C3) ; texte de la carte corrigé.
- **Crypte de la Cité Éternelle** (Épique, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay. / Passif : vos pions ressuscités gagnent +2 ATK, +2 PV et +1 déplacement à leur arrivée. »  
  « Vos pions ressuscités gagnent +2 ATK, +2 PV, +1 déplacement », avec la note « le bonus s'applique lorsque le pion ressuscité arrive sur le plateau » : interprétation retenue, un bonus définitif donné à l'arrivée de chaque pion ressuscité tant que la Crypte est en jeu (il reste si la Crypte est détruite ensuite ; un pion ressuscité avant la pose de la Crypte n'a rien). Les PV gagnés montent aussi le maximum. Est-ce bien cela ?
  **Réponse de Julian :** Julian, 17/12/2026 : confirmé : bonus définitif, donné à l'arrivée de chaque pion ressuscité tant que la Crypte est en jeu (C12).
- **Araignée du Val'Helm** (Commun, Pion) — « Passif : Vol. / Passif : peut être déployé sur une case adjacente à un de vos pions ou Empereurs Araignée. »  
  « Adjacente à un pion de type Araignée » : interprétation retenue : les 4 cases en croix autour d'un de vos pions ou Empereurs de type Araignée (jetons Araignée, et Dirakäs, Mère des Araignées, qui est un Empereur). Les pions de type Araignée de l'adversaire ne comptent pas. Est-ce bien cela ?
  **Réponse de Julian :** Julian, 17/12/2026 : confirmé : seulement autour de vos pions ou Empereurs Araignée (D5).
- **Huacoàlt** (Épique, Pion) — « Passif : à son arrivée, son ATK et ses PV deviennent égaux au nombre de pions dans les 2 cimetières. / Passif : Ancré. »  
  ATK et PV recalculés en continu, ou fixés à l'arrivée ?
  **Réponse de Julian :** Uniquement lors de l'arrivé en jeu. Si de nouvelle carte arrivent dans le cimétière, son attaque et sa vie ne pas mise à jour.

### Héra

- **Tour rouge** (Commun, Pion) — « Passif : Ancré, Riposte, Explosif. »  
  Riposte et Explosif ensemble : la Riposte touche-t-elle aussi les cases autour de l'attaquant ? Interprétation retenue : non, la Riposte n'est pas une attaque, Explosif ne s'applique qu'aux attaques de la Tour.
  **Réponse de Julian :** Je confirme ton interprétation.
- **Sac de chair** (Commun, Pion) — « Actif : infligez 2 dégâts à ce pion pour soigner un autre pion allié de 2 PV. »  
  Le texte saisi disait « Passif » : est-ce un actif, et le pion soigné doit-il être proche ?
  **Réponse de Julian :** C'est un Actif, sur n'importe quel pion allié (pas de limite de distance).
- **Saignée** (Commun, Sort) — « Infligez 2 dégâts à un pion. S'il meurt, sa case devient infectée. »  
  La cible est-elle libre ? Interprétation retenue : n'importe quel pion, allié ou adverse (Corrompus compris), pas un Empereur ; la case n'est infectée que si la cible meurt de ces dégâts.
  **Réponse de Julian :** Julian, 17/12/2026 : interprétation confirmée (A1).
- **L'ère d'Héra** (Rare, Sort) — « Piochez les 2 premières cartes épiques Héra de votre deck. »  
  « Pioche deux cartes épiques de la divinité d'Héra » : interprétation retenue, le joueur prend dans son deck les 2 premières cartes épiques du deck Héra ; s'il n'y en a qu'une ou aucune, il prend ce qu'il trouve.
  **Réponse de Julian :** Non, 1 tours de jeu est un tour globale : toi + adversaire.
- **Scarification** (Rare, Sort) — « Un de vos Empereurs gagne : « Chaque fois qu'il subit des dégâts, piochez 1 carte. » »  
  « Votre Empereur », « pioche une carte » : interprétation retenue : vous choisissez un de vos Empereurs (bluff possible) ; il garde ce passif jusqu'à la fin de la partie ; chaque fois qu'il subit des dégâts (même mortels, pas ceux qu'un Bouclier annule), vous prenez la carte du dessus d'un deck de votre choix. Joué deux fois sur le même Empereur : deux cartes par blessure.
  **Réponse de Julian :** Julian, 17/12/2026 : vous choisissez l'Empereur ; le passif est définitif (B2).
- **Clonage** (Rare, Sort) — « Invoquez sur votre zone de déploiement une copie exacte d'un pion allié (hors pions bâtiments). »  
  « Copie exacte » : copie-t-on l'état actuel du pion (PV restants, bonus et mots-clés acquis) ou la carte d'origine ? Interprétation retenue : l'état actuel, posé sur votre zone de déploiement ; la copie d'un jeton est un jeton.
  **Réponse de Julian :** copie d'exacte. Si le pion avait des buff, alors la copie les récupère.
- **Fléau des rois** (Rare, Sort) — « Infligez 2 dégâts à un de vos Empereurs et à un Empereur adverse. »  
  « Infligez 2 dégâts à un Empereur allié et adverse » : interprétation retenue, comme le Pacte de sang : vous choisissez un de vos Empereurs (bluff possible avec le Faux) puis un Empereur adverse, et chacun subit 2 dégâts. Est-ce bien cela, ou les deux Empereurs sont-ils tirés au hasard ?
  **Réponse de Julian :** Julian, 17/12/2026 : vous choisissez un de vos Empereurs, puis un Empereur adverse (B1).
- **Pacte de sang** (Épique, Sort) — « Ce tour, les dégâts infligés à un de vos Empereurs sont subis à sa place par un Empereur adverse. »  
  « Votre Empereur » : un seul de vos Empereurs, choisi, ou les deux ? Interprétation retenue : les dégâts subis par vos deux Empereurs ce tour sont subis par l'Empereur adverse choisi (choisir un seul Empereur révélerait lequel vous protégez).
  **Réponse de Julian :** Non, il faut choisir un empereur et un empereur adverse. Tu peux bluffer.
- **Marionnettes de chair** (Rare, Sort) — « Tous vos pions avancent de 3 cases ; un pion arrêté par un autre pion échange de place avec lui. »  
  « Un pion arrêté par un autre pion échange de place avec lui » : interprétation retenue : un de vos pions qui bute sur un pion (allié ou adverse non Ancré, d'une seule case) échange de place avec lui, puis continue d'avancer s'il lui reste des cases (il peut en échanger plusieurs). Arrêté par le bord ou une case détruite, il s'arrête. Le pion échangé recule sans subir de dégâts. Est-ce bien cela ?
  **Réponse de Julian :** Tous vos pions, même immobiles (pions bâtiments compris), avancent de 3 cases et s'arrêtent au premier obstacle. L'ancien effet (jouer les déplacements adverses) disparaît.
- **Framansia** (Rare, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Héra et 1 / 2 / 3 faveurs Filitus. / Actif : soignez un pion ou Empereur d'autant de PV que vous avez de pions. »  
  Qui peut être soigné, et que vaut X ? Interprétation retenue : un pion ou un Empereur allié ; X = nombre de vos pions en jeu (jetons et pions bâtiments compris, Empereurs non comptés) ; le soin ne dépasse pas les PV maximum.
  **Réponse de Julian :** Julian, 17/12/2026 : allié seulement, comme le fait le moteur (A6). Le compte de X reste à confirmer (H4).
- **Zajaex'us** (Épique, Pion) — « Passif : à son arrivée, sacrifiez votre Faux-Empereur pour que ce pion gagne +6 ATK et +6 PV. »  
  Si votre Faux-Empereur est déjà mort, que se passe-t-il ? Interprétation retenue : pas de bonus, Zajaex'us reste 6/6. Le sacrifice révèle à l'adversaire lequel de vos Empereurs est le vrai.
  **Réponse de Julian :** Je confirme ton interprétation.
- **Lisvall'Ba - la peste vivante** (Épique, Pion) — « Passif : vos jetons ont +X ATK, X étant le nombre de cases infectées du plateau. / Actif : retirez toutes les cases infectées du plateau ; ce pion gagne +1 ATK et +1 PV par case retirée. »  
  « Vos jetons ont +X ATK » : interprétation retenue, tous vos jetons (Zal'Dry, Araignée, Arbre…), X relu en continu. L'actif retire toutes les cases infectées, puis Lisvall'Ba gagne +1 ATK et +1 PV par case retirée, pour toujours ; vos jetons perdent alors leur bonus. Est-ce bien cela ?
  **Réponse de Julian :** Julian, 17/12/2026 : confirmé (D6).
- **Éveil des pierres** (Épique, Sort) — « Vos bâtiments deviennent des pions bâtiments : ils gagnent autant d'ATK que de PV, gardent production et actif et se déplacent de 2 V, portée 1 V. »  
  Modification de Julian du 12/12/2026 : le texte ne dit plus « ils avancent de 2 cases ». Interprétation retenue, inchangée : chaque bâtiment entre sur le plateau dans sa colonne, en rangée 2 (rangée 1 si la 2 est occupée ; il reste dans sa rangée de bâtiments si la 1 l'est aussi). Ou doivent-ils arriver ailleurs (rangée 1, case au choix) ?
  **Réponse de Julian :** Non, il gagne leurs production et leurs actif. Il deviennent des pions mobile pouvant se déplacer comme un guerrier.
- **Échange des âmes** (Épique, Sort) — « Échangez les PV actuels d'un de vos Empereurs avec ceux d'un Empereur adverse. »  
  Les PV reçus peuvent-ils dépasser le maximum de l'Empereur (5 de base) ? Interprétation retenue : oui, le maximum est relevé aux nouveaux PV si besoin.
  **Réponse de Julian :** Je confirme ton interprétation.
- **Baiser d'Héra** (Rare, Sort) — « Infligez 3 dégâts à un de vos Empereurs pour éliminer un pion adverse. »  
  Interprétation retenue : les 3 dégâts à votre Empereur sont le prix du sort (Bouclier et Blindé s'appliquent) ; « détruire un pion adverse » = l'éliminer, sans dégâts. Un Empereur ne peut pas être visé. Est-ce bien cela ?
  **Réponse de Julian :** Julian, 17/12/2026 : interprétation confirmée (A13).
- **Kysös** (Commun, Pion) — « Passif : Vol. / Passif : si un de vos Faux-Empereurs a été éliminé, ce pion a +5 ATK. »  
  « Si votre faux Empereur est mort » : interprétation retenue, dès qu'un de vos Faux-Empereurs a été éliminé (même s'il vous en reste un autre après Usurpation), et jusqu'à la fin de la partie. Avec Eraserias, qui n'a pas de Faux-Empereur, Kysös n'a jamais le bonus.
  **Réponse de Julian :** Julian, 17/12/2026 : confirmé : avec Eraserias, qui n'a pas de Faux-Empereur, cette carte ne gagne jamais son bonus (B7).
- **Sangsue Géante** (Commun, Pion) — « Passif : Magnétique. / Passif : coûte 0 si un de vos Empereurs a subi des dégâts ce tour. »  
  « Si votre Empereur a subi des dégâts ce tour » : un de vos Empereurs (vrai ou faux) a subi des dégâts supérieurs à 0 pendant votre tour ou pendant le tour adverse qui vient de finir ; la carte coûte alors 0.
  **Réponse de Julian :** Note de Julian du 16/12/2026 : « On doit pouvoir la jouer même au tour 1 si on a reçu des dégâts. » Les dégâts reçus pendant le tour adverse comptent donc (option empereurBlesseManche).

### Filitus

- **Dryade** (Commun, Pion) — « Passif : à sa mort, invoquez 1 jeton Arbre sur sa case. »  
  Où apparaît l'Arbre du Chevalier ?
  **Réponse de Julian :** Tous les jetons Arbre apparaissent comme des pions bâtiments : case libre au choix des 4 premières rangées de leur camp. Exception : le Chevalier de Filitus, dont l'Arbre apparaît sur sa case, à sa mort.
- **Porte verte** (Commun, Pion) — « Passif : Ancré. / Passif : vos pions peuvent traverser ce pion ; chaque pion qui le traverse gagne +1 ATK et +1 PV. »  
  « Vos pions peuvent traverser ce pion ; chaque pion qui le traverse gagne +1 ATK et +1 PV » : interprétation retenue : vos pions et vos Empereurs le traversent pendant leur déplacement (sans s'arrêter dessus ni tirer à travers) ; chaque traversée donne +1 ATK et +1 PV pour toujours, à chaque déplacement qui le traverse (un saut en L ne le traverse pas ; sur une case infectée, pas de PV). Est-ce bien cela ?
  **Réponse de Julian :** Julian, 17/12/2026 : confirmé : +1 ATK et +1 PV définitifs à chaque traversée (C13).
- **L'ère de Filitus** (Rare, Sort) — « Piochez les 2 premières cartes épiques Filitus de votre deck. »  
  « Pioche deux cartes épiques de la divinité de Filitus » : interprétation retenue, le joueur prend dans son deck les 2 premières cartes épiques du deck Filitus (une hybride compte si elle appartient au deck Filitus) ; s'il n'y en a qu'une ou aucune, il prend ce qu'il trouve. Le deck n'est pas mélangé ensuite.
  **Réponse de Julian :** Non, 1 tours de jeu est un tour globale : toi + adversaire.
- **Grâce collective** (Commun, Sort) — « Soignez vos pions, bâtiments et Empereurs de 2 PV, puis piochez 1 carte. »  
  « Et empereur » au singulier : interprétation retenue, vos deux Empereurs sont soignés de 2 PV (soigner un seul des deux révélerait lequel est le vrai, ou demanderait un choix).
  **Réponse de Julian :** Julian, 17/12/2026 : vos deux Empereurs sont soignés (B4).
- **Rituel interdit** (Commun, Sort) — « Sacrifiez un pion allié pour donner +3 PV à un pion ou Empereur. »  
  Interprétation retenue : le sacrifice d'un de vos pions (pas un Empereur) est le prix du sort ; puis un pion ou Empereur au choix, allié ou adverse, gagne +3 PV (un gain, qui dépasse ses PV de départ, pas un soin). Est-ce bien cela ?
  **Réponse de Julian :** Julian, 17/12/2026 : interprétation confirmée (A3).
- **Arfia** (Commun, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Filitus. / Actif : payez 2 faveurs Filitus pour qu'un pion allié gagne Blindé jusqu'à la fin de votre prochain tour. »  
  « Pour le tour prochain seulement » : interprétation retenue, un pion allié a Blindé jusqu'à la fin de votre prochain tour (il est donc protégé pendant le tour adverse). Est-ce bien cela ?
  **Réponse de Julian :** Julian, 17/12/2026 : confirmé (C1).
- **Capitaine Kraes Miakrevi** (Rare, Pion) — « Passif : Magnétique. / Actif : attirez jusqu'à ce pion un pion situé en ligne droite à 5 cases ou moins. »  
  « Attirez un pion jusqu'à 5 cases en ligne droite » : interprétation retenue, un pion (allié ou adverse) situé en ligne droite à 5 cases au plus est attiré jusqu'à être adjacent au Colosse (ou arrêté par un obstacle). Les Empereurs sont exclus (convention G3).
  **Réponse de Julian :** Je confirme ton interprétation.
- **Œil de Filitus** (Épique, Sort) — « Doublez l'ATK et les PV d'un pion allié. »  
  Pour un pion blessé, doubler les PV double-t-il les PV actuels et le maximum (interprétation retenue), ou seulement le maximum ?
  **Réponse de Julian :** il double ses points de vie actuelle.
- **Sanctuaire inviolable** (Épique, Sort) — « Doublez le nombre de vos jetons : les nouveaux sont invoqués sur votre zone de déploiement. »  
  Les jetons doublés sont-ils des copies exactes (bonus et dégâts compris) ou des jetons neufs ? Que se passe-t-il s'il n'y a pas assez de cases libres ?
  **Réponse de Julian :** Des jetons neufs (statistiques de base), autant qu'il y a de place (arrondi à l'inférieur).
- **Filitu'Hoi** (Épique, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Filitus. / Passif : au début de votre tour, vos Empereurs gagnent +2 PV. »  
  « Donne +2 PV à vos empereurs » : interprétation retenue, un gain permanent (PV actuels et maximum, sans plafond) pour chacun de vos deux Empereurs à chaque début de tour, et non un soin ; quel que soit le niveau du bâtiment.
  **Réponse de Julian :** Julian, 17/12/2026 : gain de PV sans plafond (B5).
- **Marche de la forêt** (Épique, Sort) — « Transformez tous vos jetons Arbre en jetons Dryade. Vos jetons Dryade gagnent Rapide. »  
  Interprétation retenue : chaque Arbre devient un jeton Dryade neuf sur sa case (5 PV), sans mourir ; puis toutes vos Dryades en jeu gagnent Rapide pour toujours (pas celles qui arriveront ensuite).
  **Réponse de Julian :** Julian, 15/12/2026 : la carte coûte 8 faveurs Filitus (et non 8 PO). Julian, 17/12/2026 : confirmé (C8).
- **Pousse de Golem** (Commun, Pion) — « Passif : tant que vous avez un autre pion d'au moins 5 ATK et 5 PV, ce pion a +5 ATK et +5 PV. »  
  « Au moins une créature avec plus de 5 ATK et 5 PV » : interprétation retenue, un autre de vos pions (pas un Empereur, pas une autre Pousse de Golem) qui a au moins 5 ATK et au moins 5 PV en ce moment (le Golem de pierre, 5/5, suffit). Faut-il « strictement plus de 5 » ?
  **Réponse de Julian :** Julian, 17/12/2026 : au moins 5 ATK et 5 PV suffit (D9).
- **Jathot - le Libérateur** (Rare, Pion) — « Passif : à son arrivée, son ATK et ses PV deviennent ceux du pion qui a le plus de PV. »  
  Si plusieurs pions ont le plus de PV, de qui prend-elle l'ATK ? Interprétation retenue : le joueur choisit parmi eux. Les PV pris sont-ils les PV actuels ou maximum ? Retenu : actuels. Sans autre pion sur le plateau : 0 / 0, elle meurt.
  **Réponse de Julian :** si plusieurs ont le meme nombre de points de vie : le choix est aléatoire

### Renanda

- **Chaîne d'ancre** (Commun, Sort) — « Un pion ne peut pas se déplacer jusqu'à la fin de son prochain tour. »  
  Donner Ancré à un pion adverse le protège ensuite de vos propres repousser, attirer et échanger jusqu'à la fin de son prochain tour. Interprétation retenue : la carte peut viser n'importe quel pion, comme écrit ; est-ce voulu ?
  **Réponse de Julian :** chaque l'effet de la carte : le pion ne peut plus du tout se déplacer pendant 1 tour.
- **Baie des confédérés** (Rare, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Renanda. / Actif : un pion allié utilise son actif une seconde fois ce tour. »  
  Le pion doit-il avoir déjà utilisé son actif ce tour ? Interprétation retenue : oui, il l'utilise une seconde fois (en payant de nouveau son coût éventuel) ; un pion qui a attaqué ce tour ne peut toujours pas utiliser son actif.
  **Réponse de Julian :** Je confirme ton interprétation.
- **Le Sinathesïa** (Rare, Pion) — « Passif : Blindé. / Passif : vos pions peuvent être déployés sur les cases adjacentes à ce pion. »  
  Donnée à vérifier : le Ferrailleur est de type « Pion bâtiment » mais se déplace (1 H V) et n'a pas d'archétype. Interprétation retenue : il garde son déplacement et compte comme pion bâtiment (Baliste, Bélier, Titan d'airain). Est-ce voulu ?
  **Réponse de Julian :** Je confirme ton interprétation.
- **Surchauffe** (Rare, Sort) — « Infligez 5 dégâts à un pion et aux pions adjacents. »  
  « Inflige 5 dégâts à un pion et 4 cases autour ; n'inflige des dégâts qu'aux pions » : interprétation retenue, 5 dégâts au pion visé et à chaque pion des 4 cases adjacentes (alliés compris), jamais à un Empereur. Est-ce bien cela ?
  **Réponse de Julian :** Julian, 17/12/2026 : interprétation confirmée (A7).
- **Inversement** (Rare, Sort) — « Échangez l'ATK et les PV d'un pion. »  
  Interprétation retenue (choix par défaut annoncé) : le sort échange l'ATK et les PV actuels d'un pion (allié ou adverse, pas un Empereur), sans durée ; ses PV maximum deviennent ses nouveaux PV ; un pion dont les PV tombent à 0 meurt.
  **Réponse de Julian :** Julian, 17/12/2026 : cible confirmée (A4) : n'importe quel pion, allié ou adverse, pas un Empereur ; échange de l'ATK et des PV actuels, sans durée, confirmé (C11).
- **Silence** (Rare, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Renanda et 1 / 2 / 3 faveurs Héra. / Passif : vos pions ont +1 déplacement. »  
  « Augmente votre nombre de déplacement maximum par pion de 1 » : interprétation retenue, chacun de vos pions se déplace d'une case de plus (pas un pion de plus déplacé par tour). Est-ce bien cela ?
  **Réponse de Julian :** Julian, 17/12/2026 : confirmé : une case de plus pour chacun de vos pions (D7).
- **Désespoir** (Épique, Pion) — « Passif : à son arrivée, éliminez tous les autres pions. »  
  « Passif : détruit tous autres pions sur le plateau » : interprétation retenue : à son arrivée, il élimine tous les autres pions, alliés et adverses, jetons et pions bâtiments compris, mais pas les Empereurs (note de Julian : « n'inflige plus de dégâts aux Empereurs »). Les pions posés ensuite restent en jeu. Ou bien faut-il que tout pion qui arrive tant qu'il est là soit éliminé ?
  **Réponse de Julian :** Julian, 17/12/2026 : les pions posés après Désespoir restent, et il n'élimine pas les Empereurs (A9).
- **Ödos - Père des titans** (Épique, Pion) — « Actif : tous vos pions avancent de 1 case et tous les pions adverses reculent de 1 case. »  
  Un seul actif, ou deux ?
  **Réponse de Julian :** Réponse de Julian du 12/12/2026 : un seul actif : tous vos pions avancent d'une case et tous les pions adverses reculent d'une case. Réponse de Julian du 14/12/2026 : Ödos fait des dégâts de poussée, aux pions adverses qui reculent comme à vos pions qui avancent et sont bloqués.
- **Rouage sacré** (Épique, Sort) — « Le prochain sort que vous jouez ce tour est joué 2 fois. »  
  Que signifie « jouée deux fois » pour un pion ? Interprétation retenue : le pion est posé, puis une copie exacte est invoquée sur une autre case libre de la zone de déploiement (la copie n'est pas une carte et ne va pas au cimetière) ; un sort applique deux fois tout son effet, avec de nouveaux choix de cibles.
  **Réponse de Julian :** effet uniquement pour les sorts.
- **Homme de science** (Commun, Pion) — « Passif : chaque fois qu'un pion adverse déclenche un de vos pièges Bombe, piochez 1 carte. »  
  Interprétation retenue : chaque piège Bombe déclenché par un pion adverse, quel que soit le joueur qui l'a posé. Est-ce bien cela ?
  **Réponse de Julian :** Julian, 17/12/2026 : uniquement les déclenchements de vos pièges (A10) : un de vos pièges Bombe déclenché par un pion adverse.
- **Qhaaris - L'harmonie** (Rare, Pion) — « Actif : vos pions Nash Mur gagnent +1 ATK. / Actif : vos pions Humain gagnent +1 ATK. »  
  Deux actifs : un seul par tour, au choix ; les bonus d'ATK sont définitifs. Est-ce bien cela ?
  **Réponse de Julian :** Julian, 17/12/2026 : bonus d'ATK des deux actifs définitifs, confirmé (C9). Reste I2.
- **Filia Arfirus** (Commun, Pion) — « Passif : Voyance, Bouclier. / Actif : téléportez un pion ou Empereur sur la case qu'il occupait au début du dernier tour de son joueur. »  
  « Téléporte sur la case précédente » : interprétation retenue, la case que le pion (ou l'Empereur) occupait avant son dernier changement de case (déplacement, poussée, échange, téléportation), s'il l'a déjà quittée et si elle est libre ; sinon rien. N'importe quel pion ou Empereur, allié ou adverse. Le texte disait « Vision » : c'est Voyance.
  **Réponse de Julian :** Julian, 17/12/2026 : téléporter là où était le pion au début de son tour (A5). Le moteur prend la case qu'il occupait au début du dernier tour de son joueur, si elle est libre ; un pion arrivé depuis n'en a pas, et rien ne se passe.
- **Tentacules du Kraken** (Commun, Pion) — « Passif : Vol, Rapide, Bouclier. / Actif : repoussez tous les pions et Empereurs adjacents de 2 cases. »  
  « Tous les pions adjacents » : interprétation retenue, les pions des deux camps (Ancrés adverses exceptés), pas les Empereurs ; chacun subit les dégâts de la poussée bloquée s'il bute. Faut-il ne repousser que les pions adverses, ou aussi les Empereurs ?
  **Réponse de Julian :** Julian, 17/12/2026 : repousse aussi les Empereurs (A8). Les pions et Empereurs des deux camps, sauf les adverses Ancrés.
- **Abordage** (Épique, Sort) — « Tous vos pions gagnent +3 déplacement jusqu'à la fin du tour. »  
  « Tous vos pions gagnent +3 déplacement » : interprétation retenue : pour ce tour seulement, chacun de vos pions en jeu se déplace de 3 cases de plus (rien pour un saut en L ou un pion immobile ; les Empereurs ne sont pas des pions). Ou bien pour toujours ?
  **Réponse de Julian :** Julian, 17/12/2026 : pour ce tour seulement (C5) ; texte de la carte corrigé (« jusqu'à la fin du tour »).

### Universelles

- **Porte étendard** (Rare, Pion) — « Passif : vos pions Humain ont +1 ATK et +1 PV. »  
  « Vos pions humains ont +1 ATK et +1 PV » : interprétation retenue : tous vos pions de type Humain, celui-ci compris (il est Humain), pas vos Empereurs ; plusieurs Porte étendard se cumulent. Est-ce bien cela ?
  **Réponse de Julian :** Julian, 17/12/2026 : confirmé, cumulable (D1).
- **Flèche des Hommes** (Commun, Pion) — « Passif : vos pions Archée ont +1 portée. »  
  « Vos pions Archée ont +1 portée » : interprétation retenue : tous vos pions Archée, celui-ci compris (il est Archée), +1 case à leur portée maximale (2-4 devient 2-5) ; plusieurs Flèches des Hommes se cumulent. Est-ce bien cela ?
  **Réponse de Julian :** Julian, 17/12/2026 : confirmé, cumulable (D2).
- **Meneur de troupe** (Rare, Pion) — « Passif : vos pions Guerrier ont +1 déplacement. »  
  « Vos pions Guerrier ont +1 déplacement » : interprétation retenue : tous vos pions Guerrier, celui-ci compris (il est Guerrier), et les jetons Guerrier, se déplacent d'une case de plus ; plusieurs Meneurs de troupe se cumulent. Est-ce bien cela ?
  **Réponse de Julian :** Julian, 17/12/2026 : confirmé, cumulable (D3).
- **Chemin de la victoire** (Commun, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 PO. / Passif : vos pions infligent +3 dégâts aux pions bâtiments et au bâtiment de la colonne de ce bâtiment. »  
  « Vos pions infligent +3 ATK au pion bâtiment et au bâtiment dans la colonne de ce bâtiment » : interprétation retenue, les attaques de vos pions font 3 dégâts de plus aux pions bâtiments adverses qui ont une case dans la colonne de ce bâtiment, et au bâtiment adverse de cette colonne. Est-ce bien cela ?
  **Réponse de Julian :** Julian, 17/12/2026 : confirmé (D8).

### Récompenses

- **Isunis - La Darpha perdue** (Épique, Sort) — « Un de vos Empereurs gagne +4 ATK, +4 PV, +4 déplacement et +4 portée. »  
  Sort (modification de Julian du 12/12/2026). Interprétation retenue : le joueur choisit lequel de ses deux Empereurs (ce qui ne révèle rien) ; le bonus est définitif.
  **Réponse de Julian :** Julian, 17/12/2026 : vous choisissez l'Empereur ; le bonus est définitif (B3).

### Empereurs

- **Khim Tay - la Vie et la Mort** (Épique, Empereur) — « Passif : Voyance. / Passif : si votre deck est vide, a +5 ATK et +5 déplacement. »  
  « Si vous n'avez plus de carte dans votre deck, gagne +5 ATK et +5 déplacement » : interprétation retenue, tant que votre deck est vide, chacun de vos Empereurs Khim Tay a +5 ATK et +5 déplacement (une aura, pas un bonus gagné une fois). Il subit de nouveau la fatigue. Est-ce bien cela ?
  **Réponse de Julian :** Julian, 17/12/2026 : confirmé : une aura sur ses deux Empereurs tant que le deck est vide (B8).
- **Rakrygma - le Pouvoir et l'Impuissance** (Épique, Empereur) — « Passif : vos pions Humain, Hesh'Lir et Nash Mur ont +1 ATK et +1 PV. »  
  « Vos pions Humain, Hesh Lir et Nash Mur ont +1 ATK et +1 PV » : interprétation retenue, une aura sur vos pions de ces types (pas vos Empereurs) ; les deux Empereurs ne la donnent qu'une fois (non cumulable). Plus aucun pion n'est Hesh'Lir depuis ce report, et Capitaine Kraes Miakrevi est écrit « Nash'Mur » : il ne compte pas tant que son type n'est pas écrit « Nash Mur ». Est-ce bien cela ?
  **Réponse de Julian :** Julian, 17/12/2026 : aura non cumulable entre ses deux Empereurs ; « Hesh'Lir » est voulu, des pions de ce type viendront plus tard (B6).

## Effets spéciaux

Ces capacités auront un gestionnaire dédié dans le moteur, nommé par l'id de la carte.

- **Amrar'Ga** (Khim Tay, `khim-tay-vigie-de-l-empire`) : Peut attaquer une case vide à portée (Rayon X compris) ; la case devient détruite.
- **Usurpation** (Héra, `hera-usurpation`) : Copie d'un de vos Empereurs sur votre zone de déploiement, puis choix secret du vrai.
- **Éveil des pierres** (Héra, `hera-eveil-des-pierres`) : Tous vos bâtiments deviennent des pions bâtiments sur le plateau, dans leur colonne : leur ATK devient égale à leurs PV, ils gardent production et actif et se déplacent de 2 V, portée 1 V.
- **Échange des âmes** (Héra, `hera-echange-des-ames`) : Échange les PV actuels d'un de vos Empereurs et d'un Empereur adverse (pas de brique d'échange de PV).
- **Colette du bois** (Filitus, `filitus-compagnon-d-airain`) : Transfère à un pion allié adjacent toute l'ATK et tous les PV permanents qu'elle a au-delà des statistiques de sa carte, et revient à ces statistiques.
- **Zam Man - l'Hypocrisie** (Renanda, `renanda-grenouille-mecanique`) : Téléporte sa cible sur la case symétrique, de l'autre côté de ce pion ; échange de places si la case est occupée ou hors du plateau.
- **Rouage sacré** (Renanda, `renanda-rouage-sacre`) : Le prochain sort joué ce tour est joué deux fois (réponse de Julian : sorts seulement).
