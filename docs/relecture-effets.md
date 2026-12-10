# Relecture des effets structurés

Fichier produit par `node outils/verifier-effets.mjs --rapport` : ne pas le modifier à la main.

## Avancement

| Deck | Cartes | Traduites | À relire | Effets spéciaux |
| --- | --- | --- | --- | --- |
| Khim Tay | 52 | 50 | 1 | 1 |
| Héra | 52 | 48 | 0 | 4 |
| Filitus | 52 | 50 | 0 | 2 |
| Renanda | 52 | 48 | 2 | 2 |
| Universelles | 16 | 16 | 0 | 0 |
| **Total** | **224** | **212** | **3** | **9** |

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

- **Trône de Khim Tay** (Épique, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Khim Tay. / Passif : vos cartes Khim Tay coûtent 1 faveur de moins. »  
  « Vos cartes Khim Tay » : celles du deck Khim Tay seulement, ou aussi les hybrides d'autres decks qui coûtent des faveurs Khim Tay ? Interprétation retenue : toute carte qui coûte au moins une faveur Khim Tay, réduite d'1 faveur Khim Tay.

### Renanda

- **Rail** (Rare, Sort) — « Posez un rail sur 6 cases d'une rangée : vos pions sur le rail s'y déplacent librement, sans utiliser leur déplacement. »  
  Le rail dure-t-il toute la partie, et « se déplacent librement » veut-il dire autant de cases que voulu le long du rail, sans compter dans les 3 déplacements du tour ? Interprétation retenue : rail permanent sur 6 cases consécutives d'une rangée au choix ; vos pions qui s'y trouvent peuvent y glisser d'autant de cases que voulu (sans traverser de pion), sans utiliser leur déplacement ni l'un des 3 déplacements du tour.
- **Chaudière centrale** (Rare, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 $. / Actif : déclenchez l'actif d'un autre de vos bâtiments (en payant son coût). »  
  Le bâtiment ciblé peut-il avoir déjà utilisé son actif ce tour ? Interprétation retenue : oui, c'est une utilisation supplémentaire de son actif, dont on paie le coût.
- **Phare des naufrageurs** (Rare, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Renanda ou Khim Tay. / Actif : attirez de 2 cases vers ce bâtiment un pion adverse de sa colonne ; il perd Camouflage. »  
  Un pion Camouflé ne peut pas être ciblé par les actifs adverses : l'actif du Phare ne pourrait donc jamais retirer Camouflage. Interprétation retenue : cet actif peut viser un pion Camouflé, et le pion perd Camouflage définitivement (jusqu'à ce qu'un effet le lui rende).

## Réponses de Julian

Questions tranchées : la traduction et le moteur suivent la réponse.

### Khim Tay

- **Silence** (Commun, Sort) — « Le pion ciblé perd ses passifs et ses actifs jusqu'à votre prochain tour. »  
  Les mots-clés innés (« Passif : Rayon X », etc.) sont-ils des passifs perdus par Silence ? Interprétation retenue : oui, la cible perd aussi ses mots-clés innés, mais garde ceux donnés par d'autres cartes.
  **Réponse de Julian :** Oui. Silence fait perdre tous les mots clés, passif et actif.
- **Première épée de Naä Dry** (Rare, Pion) — « Passif : à son arrivée, ses ATK et PV deviennent ceux du pion ayant le plus de PV sur le plateau (Empereurs exclus). »  
  Si plusieurs pions ont le plus de PV, de qui prend-elle l'ATK ? Interprétation retenue : le joueur choisit parmi eux. Les PV pris sont-ils les PV actuels ou maximum ? Retenu : actuels. Sans autre pion sur le plateau : 0 / 0, elle meurt.
  **Réponse de Julian :** si plusieurs ont le meme nombre de points de vie : le choix est aléatoire
- **Lame furtive** (Rare, Pion) — « Passif : gagne +1 ATK pour chaque carte que vous piochez. »  
  La pioche de phase 1 (regarder 3, garder 1) compte-t-elle pour 1 carte piochée ? Interprétation retenue : oui, 1 carte gardée = +1 ATK ; les cartes seulement regardées ne comptent pas. Pas de plafond (point à surveiller).
  **Réponse de Julian :** Je confirme ton interprétation.
- **Servitrice de Khim Tay** (Épique, Pion) — « Passif : à son arrivée, gagne le passif et l'actif d'un pion allié ou adverse. »  
  « Le passif et l'actif » d'un pion qui a plusieurs passifs ou des mots-clés : les copie-t-elle tous ? Interprétation retenue : elle copie tous ses passifs (mots-clés innés compris) et son actif, de façon permanente.
  **Réponse de Julian :** elle récupère tout le texte, passif ou actif d'un pion allié ou adverse. Si le pion ciblé à plusieurs passif, alors la servitrice de Khim Tay a plusieurs passif également.
- **Pacte des trois** (Épique, Sort) — « Toutes les cartes de votre main coûtent 0 faveur ce tour. »  
  « Toutes les cartes de votre main » : seulement celles en main au moment du sort, ou aussi celles piochées ensuite ce tour ? Interprétation retenue : toutes les cartes jouées depuis la main ce tour. Les dollars des bâtiments restent dus.
  **Réponse de Julian :** seulement celle en main au moment du sort.
- **Panthéon des cendres** (Épique, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 $. / Actif : invoquez gratuitement un pion de votre cimetière dont le coût est au plus 2 × le niveau du bâtiment. »  
  « Coût » d'un pion hybride ou universel : interprétation retenue = total des faveurs (toutes couleurs confondues), ou des dollars pour une universelle.
  **Réponse de Julian :** Je confirme ton interprétation.

### Héra

- **Tour** (Commun, Pion) — « Passif : Riposte, Explosif. »  
  Riposte et Explosif ensemble : la Riposte touche-t-elle aussi les cases autour de l'attaquant ? Interprétation retenue : non, la Riposte n'est pas une attaque, Explosif ne s'applique qu'aux attaques de la Tour.
  **Réponse de Julian :** Je confirme ton interprétation.
- **Édit d'Héra** (Commun, Sort) — « Pendant 2 tours, les joueurs doivent piocher dans le deck Héra. »  
  « Pendant 2 tours » : combien de pioches sont imposées ? Interprétation retenue : les 2 prochains tours de jeu (celui de l'adversaire puis le vôtre), donc une pioche imposée par joueur.
  **Réponse de Julian :** Non, 1 tours de jeu est un tour globale : toi + adversaire.
- **Résurrection impie** (Rare, Sort) — « Invoquez une copie exacte d'un de vos pions en jeu (hors pions bâtiments). »  
  « Copie exacte » : copie-t-on l'état actuel du pion (PV restants, bonus et mots-clés acquis) ou la carte d'origine ? Interprétation retenue : l'état actuel, posé sur votre zone de déploiement ; la copie d'un jeton est un jeton.
  **Réponse de Julian :** copie d'exacte. Si le pion avait des buff, alors la copie les récupère.
- **Pacte de sang** (Rare, Sort) — « Jusqu'à la fin de ce tour, les dégâts que subit votre Empereur sont subis à sa place par l'Empereur adverse de votre choix. »  
  « Votre Empereur » : un seul de vos Empereurs, choisi, ou les deux ? Interprétation retenue : les dégâts subis par vos deux Empereurs ce tour sont subis par l'Empereur adverse choisi (choisir un seul Empereur révélerait lequel vous protégez).
  **Réponse de Julian :** Non, il faut choisir un empereur et un empereur adverse. Tu peux bluffer.
- **Marionnettes de chair** (Rare, Sort) — « Pendant le prochain tour de votre adversaire, c'est vous qui effectuez ses déplacements. »  
  La prise de contrôle couvre-t-elle seulement les déplacements de la phase 4, ou aussi les attaques ? Interprétation retenue : seulement les déplacements (jusqu'à 3 pions adverses, Empereurs compris) ; l'adversaire garde ses attaques.
  **Réponse de Julian :** Je confirme ton interprétation.
- **Zajaex'us** (Épique, Pion) — « Passif : à son arrivée, sacrifie votre Faux-Empereur pour gagner +6 ATK et +6 PV. »  
  Si votre Faux-Empereur est déjà mort, que se passe-t-il ? Interprétation retenue : pas de bonus, Zajaex'us reste 6/6. Le sacrifice révèle à l'adversaire lequel de vos Empereurs est le vrai.
  **Réponse de Julian :** Je confirme ton interprétation.
- **Amalgame des damnés** (Épique, Pion) — « Passif : à son arrivée, ses ATK et PV deviennent égaux au nombre de pions dans votre cimetière (maximum 10). / Passif : Camouflage. »  
  ATK et PV recalculés en continu : que deviennent les dégâts reçus, et s'il n'y a aucun pion dans le cimetière ? Interprétation retenue : ATK et PV maximum suivent le nombre de pions de votre cimetière (max 10), les dégâts reçus restent déduits ; à 0 pion, il meurt aussitôt.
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

- **Moisson** (Commun, Sort) — « Gagnez 2 faveurs Filitus. »  
  Donnée à vérifier : Moisson ne coûte rien (0 $, 0 faveur) et rapporte 2 faveurs Filitus, soit un gain net sans contrepartie. La note dit « adaptée au coût en faveurs seules » : un coût a-t-il été oublié ? Traduite telle quelle en attendant.
  **Réponse de Julian :** Moisson est valide. C'est une carte d'accélération.
- **Paix de Filitus** (Commun, Sort) — « Pendant 2 tours, les joueurs doivent piocher dans le deck Filitus. »  
  « Pendant 2 tours » : le sort se joue après la pioche du tour. Interprétation retenue : les 2 tours suivants (celui de l'adversaire puis le vôtre), soit une pioche imposée pour chaque joueur. Ou bien 2 tours de chaque joueur ?
  **Réponse de Julian :** Non, 1 tours de jeu est un tour globale : toi + adversaire.
- **Titan d'airain** (Rare, Pion) — « Passif : à son arrivée, X devient égal au nombre de bâtiments et de pions bâtiments que vous contrôlez. »  
  X compte vos bâtiments et vos pions bâtiments (le Titan, Golem, n'en est pas un). Sans aucun bâtiment, X = 0 : le Titan est-il éliminé dès son arrivée (interprétation retenue), et perd-il des PV quand un bâtiment est détruit (oui, PV = 2X moins les dégâts subis) ?
  **Réponse de Julian :** Uniquement lors de l'arrivé en jeu. Si de nouvelle carte arrivent dans le cimétière, son attaque et sa vie ne pas mise à jour.
- **Trébuchet** (Rare, Pion) — « Passif : Rayon X. / Passif : ses dégâts aux bâtiments sont doublés. »  
  Le Trébuchet double ses dégâts aux « bâtiments », alors que la Baliste et le Bélier de siège précisent « bâtiments et pions bâtiments ». Interprétation retenue : au mot près, les bâtiments seulement. Faut-il inclure les pions bâtiments ?
  **Réponse de Julian :** Oui, inclue les batiments.
- **Percepteur de la dîme** (Rare, Pion) — « Passif : les cartes de votre adversaire coûtent 1 $ de plus. »  
  +1 faveur de quel deck ? Interprétation retenue : du deck de la carte (pour une hybride, au choix de celui qui paie) ; les cartes universelles et les bâtiments communs, payés uniquement en dollars, ne sont pas affectés.
  **Réponse de Julian :** change par +1 dollars de plus.
- **Colosse aux chaînes** (Rare, Pion) — « Passif : Magnétique. / Actif : attirez un pion jusqu'à 5 cases en ligne droite. »  
  « Attirez un pion jusqu'à 5 cases en ligne droite » : interprétation retenue, un pion (allié ou adverse) situé en ligne droite à 5 cases au plus est attiré jusqu'à être adjacent au Colosse (ou arrêté par un obstacle). Les Empereurs sont exclus (convention G3).
  **Réponse de Julian :** Je confirme ton interprétation.
- **Compagnon d'airain** (Épique, Pion) — « Passif : chaque fois qu'un autre pion allié est soigné ou attaque, gagne +1 ATK et +1 PV. / Actif : transfère tous ses bonus à un pion allié adjacent. »  
  Le pion qui reçoit les bonus transférés est-il soumis au plafond de +8 (interprétation retenue : non, le plafond ne concerne que le Compagnon) ? Le Compagnon peut-il ensuite regagner jusqu'à +8 (oui) ?
  **Réponse de Julian :** enlève le plafond.
- **Tour de siège** (Épique, Pion) — « Passif : Blindé. / Passif : un pion allié peut s'y abriter : il ne subit aucun dégât et se déplace avec la Tour. »  
  Comment un pion entre-t-il dans la Tour et en sort-il (interprétation retenue : il s'y déplace comme sur une case adjacente, et en sort par un déplacement normal) ? Peut-il attaquer depuis la Tour (non) ? Si la Tour est détruite, le pion est posé sur sa case (oui).
  **Réponse de Julian :** Je confirme ton interprétation.
- **Perfection** (Épique, Sort) — « Doublez les ATK et les PV d'un de vos pions. »  
  Pour un pion blessé, doubler les PV double-t-il les PV actuels et le maximum (interprétation retenue), ou seulement le maximum ?
  **Réponse de Julian :** il double ses points de vie actuelle.
- **Sanctuaire inviolable** (Épique, Sort) — « Jusqu'à votre prochain tour, vos pions et Empereurs ne peuvent ni subir de dégâts ni être déplacés. »  
  « Ne peuvent pas être déplacés » vise-t-il seulement les déplacements forcés par des effets (interprétation retenue : vos pions se déplacent normalement en phase 4) ? Les pertes de PV des cases infectées sont-elles aussi évitées (oui, retenu) ?
  **Réponse de Julian :** seulement les déplacement forcés.

### Renanda

- **Archer** (Commun, Pion) — « Passif : peut se déplacer d'une case après avoir attaqué. »  
  Le déplacement d'une case après l'attaque compte-t-il dans la limite de 3 pions déplacés ? Interprétation retenue : non, c'est un déplacement supplémentaire de ce pion, possible même s'il ne s'était pas déplacé avant d'attaquer.
  **Réponse de Julian :** Je confirme ton interprétation.
- **Danseuse mécanique** (Commun, Pion) — « Passif : saute par-dessus les pions pendant son déplacement. / Passif : peut se déplacer après avoir attaqué. »  
  Son déplacement est déjà un saut en L, qui passe par-dessus les pions : le passif « saute par-dessus les pions » n'ajoute rien. Interprétation retenue : traduit tel quel (sans effet supplémentaire) ; faut-il lui donner un autre passif ou un autre déplacement ?
  **Réponse de Julian :** chache son passif, elle peut se déplacer après avoir attaqué aussi.
- **Chaîne d'ancre** (Commun, Sort) — « Jusqu'à la fin de son prochain tour, le pion ciblé ne peut plus se déplacer. »  
  Donner Ancré à un pion adverse le protège ensuite de vos propres repousser, attirer et échanger jusqu'à la fin de son prochain tour. Interprétation retenue : la carte peut viser n'importe quel pion, comme écrit ; est-ce voulu ?
  **Réponse de Julian :** chaque l'effet de la carte : le pion ne peut plus du tout se déplacer pendant 1 tour.
- **Salle des machines** (Commun, Bâtiment) — « Passif : au début de votre tour, gagnez 1 / 2 / 3 $. / Actif : un pion allié utilise son actif une seconde fois ce tour. »  
  Le pion doit-il avoir déjà utilisé son actif ce tour ? Interprétation retenue : oui, il l'utilise une seconde fois (en payant de nouveau son coût éventuel) ; un pion qui a attaqué ce tour ne peut toujours pas utiliser son actif.
  **Réponse de Julian :** Je confirme ton interprétation.
- **Ferrailleur** (Rare, Pion) — « Passif : vos pions peuvent être déployés sur les cases adjacentes au Ferrailleur. »  
  Donnée à vérifier : le Ferrailleur est de type « Pion bâtiment » mais se déplace (1 H V) et n'a pas d'archétype. Interprétation retenue : il garde son déplacement et compte comme pion bâtiment (Baliste, Bélier, Titan d'airain). Est-ce voulu ?
  **Réponse de Julian :** Je confirme ton interprétation.
- **Meerymah, tueuse de dieu** (Épique, Pion) — « Passif : chaque fois qu'elle élimine un pion, elle gagne un déplacement et une attaque supplémentaires (deux fois par tour au maximum). / Actif : gagne Camouflage jusqu'à votre prochain tour. »  
  Le déplacement gagné après une élimination compte-t-il dans la limite de 3 pions déplacés, et peut-elle se déplacer alors qu'elle a déjà attaqué ? Interprétation retenue : non (déplacement en plus de la limite) et oui (c'est le but de l'effet), deux fois par tour au plus.
  **Réponse de Julian :** Je confirme ton interprétation.
- **Rouage sacré** (Épique, Sort) — « Le prochain sort que vous jouez ce tour est joué deux fois. »  
  Que signifie « jouée deux fois » pour un pion ? Interprétation retenue : le pion est posé, puis une copie exacte est invoquée sur une autre case libre de la zone de déploiement (la copie n'est pas une carte et ne va pas au cimetière) ; un sort applique deux fois tout son effet, avec de nouveaux choix de cibles.
  **Réponse de Julian :** effet uniquement pour les sorts.

### Universelles

- **Bandages de campagne** (Commun, Sort) — « Soignez 3 PV à votre Empereur, puis piochez une carte. »  
  « Votre Empereur » : le joueur choisit lequel de ses deux Empereurs est soigné (interprétation retenue), ce qui ne révèle rien.
  **Réponse de Julian :** Je confirme ton interprétation.

## Effets spéciaux

Ces capacités auront un gestionnaire dédié dans le moteur, nommé par l'id de la carte.

- **Vigie de l'Empire** (Khim Tay, `khim-tay-vigie-de-l-empire`) : Peut attaquer une case vide à portée (Rayon X compris) ; la case devient détruite.
- **Marionnettes de chair** (Héra, `hera-marionnettes-de-chair`) : Pendant le prochain tour adverse, c'est vous qui effectuez la phase de déplacements de l'adversaire.
- **Usurpation** (Héra, `hera-usurpation`) : Invoque un Faux-Empereur supplémentaire (1 ATK, 5 PV) puis mélange l'identité de tous vos Empereurs, face cachée pour l'adversaire.
- **Éveil des pierres** (Héra, `hera-eveil-des-pierres`) : Tous vos bâtiments deviennent des pions bâtiments sur le plateau : ils avancent de 2 cases depuis la rangée de bâtiments et leur ATK devient égale à leurs PV.
- **Échange des âmes** (Héra, `hera-echange-des-ames`) : Échange les PV actuels d'un de vos Empereurs et d'un Empereur adverse (pas de brique d'échange de PV).
- **Compagnon d'airain** (Filitus, `filitus-compagnon-d-airain`) : Transfère tous ses bonus d'ATK et de PV à un pion allié adjacent (il les perd).
- **Tour de siège** (Filitus, `filitus-tour-de-siege`) : Un pion allié peut s'abriter dans la Tour : il ne subit aucun dégât et se déplace avec elle.
- **Rail** (Renanda, `renanda-rail`) : Pose un rail sur 6 cases d'une rangée ; vos pions sur le rail s'y déplacent librement, sans utiliser leur déplacement.
- **Rouage sacré** (Renanda, `renanda-rouage-sacre`) : Le prochain sort joué ce tour est joué deux fois (réponse de Julian : sorts seulement).
