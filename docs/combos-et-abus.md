# Combos, boucles et abus : toute la collection (16/12/2026)

Demande de Julian : « reprends toute la collection (pas seulement les cartes des decks) et essaie de faire le meilleur deck possible d'après toi. Tu n'as aucune limite, justement, essaie de lister les possibles trucs broken (par exemple des boucles, etc.). L'objectif est l'équilibrage. Si un combo one-shot l'Empereur adverse d'un coup, mais que la mise en place est compliquée, alors ça va. »

Ce qui a été lu : les 284 cartes, les 14 Empereurs, les 9 jetons, les 3 cartes Récompense et les 2 quêtes, et leur traduction (ce que le moteur exécute vraiment). Chaque combo retenu a été monté et joué par le moteur, avec les règles du mode Beta test (plateau de 9 rangées, actifs sans limite par tour, mal de l'invocation contre les Empereurs, pions bâtiments jusqu'à la rangée du milieu). Les résultats cités sont la sortie réelle des scripts.

Comment lire les verdicts :

- **Abus réel** : peu de cartes, peu cher, tôt dans la partie, et l'adversaire a peu de réponses. À retoucher.
- **Fort mais acceptable** : ça peut gagner, mais il faut beaucoup de cartes, beaucoup de ressources, ou du temps, et l'adversaire peut répondre (critère de Julian).
- **Sans danger** : impressionnant sur le papier, mais sans conséquence.

Dans les coûts, « he » veut dire faveurs Héra, « re » Renanda, « kh » Khim Tay, « fi » Filitus. Un « tour » est un tour affiché (les deux joueurs ont joué).

## Retouches de Julian du 17/12/2026

Julian a retouché dans l'atelier les cartes des abus 2.1 à 2.3 (report du 17/12/2026, voir `CLAUDE.md`, « Modifications de Julian du 17/12/2026 ») ; le reste de ce document décrit les cartes d'avant :

- Fléau des rois : « Infligez 2 dégâts à un de vos Empereurs et à un Empereur adverse » (la retouche 1 proposée en 2.1) ; il ne touche plus les deux Empereurs adverses, les combos 2.1 et 2.2 demandent donc de deviner le vrai.
- Échange des âmes : 12 faveurs (4 he, 4 kh, 4 fi) au lieu de 6 ; la version sûre de 2.2 coûte 22 faveurs.
- Catapulte : Rare, 6 PO (au lieu de Commune, 3 PO), toujours 2 ATK, Rayon X et Explosif. Trébuchet : Commun, 5 PO, 0 ATK, +4 dégâts aux bâtiments et aux pions bâtiments (il ne blesse plus ni les pions ni les Empereurs). Remparts de la cité : +1 ATK aux engins de siège de sa colonne (au lieu de +2).
- Restent tels quels : Ymrid (2.4) et l'Assassin royal avec Explosif (2.5).

## 1. Tableau récapitulatif

| # | Cartes | Mise en place | Ce que ça fait | Verdict |
| --- | --- | --- | --- | --- |
| 1 | Fléau des rois ×2, Explosif (sort) ×1 ou ×2, Rouage sacré | 2 à 3 sorts, 5 à 8 faveurs (he, re), dès le tour 3 ou 4 | Tue les deux Empereurs adverses à 3, 5 ou 6 PV sans toucher au plateau | **Abus réel** |
| 2 | Échange des âmes + Fléau des rois + Explosif (+ Rouage sacré) | 3 sorts et 10 faveurs (une chance sur deux), ou 4 sorts et 16 faveurs (sûr), tour 5 à 7 | Donne les PV d'un Empereur faible (Naäs, 3 PV) aux Empereurs adverses, puis les achève | **Abus réel** |
| 3 | Catapulte (et Trébuchet), Remparts de la cité, Voile noire | 1 commune à 3 PO, dès le tour 2 ou 3 | Tire de votre rangée du fond sur les Empereurs adverses, à travers tout (Rayon X), avec éclats (Explosif) : 6 dégâts + 4 au voisin | **Abus réel** |
| 4 | Ymrid + Repli ordonné (+ Née pour tuer) | 3 cartes, 7 faveurs, un pion déjà sur la dernière rangée | Ymrid devient 17/17 à côté des Empereurs adverses et frappe le jour même | **Abus réel** |
| 5 | Assassin royal + Bénédiction Zal'Dry | 2 cartes, 6 PO + 3 kh, Assassin déjà à portée | 10 dégâts à l'Empereur visé et 10 à l'Empereur voisin (les éclats comptent le +9) | **Abus réel** (le +9 sur les éclats) ; l'Assassin seul : fort mais acceptable |
| 6 | Pacte de sang + Baiser d'Héra + Autel du sacrifice + Fléau des rois | 3 sorts et 1 bâtiment, 15 he | 8 dégâts à l'Empereur adverse choisi (une chance sur deux) | Fort mais acceptable |
| 7 | Sarar + Baie des confédérés | 2 cartes, 12 faveurs de trois divinités + 4 PO | Deux cartes gratuites par tour (Hyndarr, Œil de Filitus, Désespoir…) | Fort, à surveiller |
| 8 | Saa Vie + cimetière rempli (Fossoyeur du Val'Naär, Voyance) | 15 cartes au cimetière | Un 15/15 gratuit, qui ressuscite un pion par tour | Fort, à surveiller |
| 9 | Rouage sacré + Œil de Khim Tay | 2 sorts, 5 re + X kh | Le X est payé une fois et compte deux fois : +2X ATK et PV | Fort mais acceptable |
| 10 | Zajaex'us + Deonna + Kysös | 3 cartes, 7 he | Un 12/12 pour 5 faveurs, un Empereur 8/10, des Kysös 6/1 à 2 faveurs | Fort mais acceptable (le vrai Empereur est révélé) |
| 11 | Eraserias - Créateur de monde, Filitu'Hoi, Œil de Khim Tay | Tenir 15 tours | Au réveil, un Empereur volant et explosif dont l'ATK égale les PV (74 dans l'essai) | Fort mais acceptable (lent, et très fragile avant) |
| 12 | Destruction + jetons à sacrifier + Tribut interdite | 14 faveurs (fi, he) + des jetons | Destruction marche d'une case par sacrifice et gagne +1 ATK à chaque fois | Fort mais acceptable |
| 13 | Siphon des abysses + Mer des naufragés (+ Hodora) | 3 cartes, 15 re, l'Empereur adverse dans la colonne | 30 dégâts à l'Empereur poussé contre le Siphon | Fort mais acceptable (facile à esquiver ; depuis la correction de Mer des naufragés, il faut repousser, donc Hodora) |
| 14 | Muraille (Filitus) ×2 sur la rangée du milieu | 2 rares, 10 fi | Un mur sur toute la largeur : vos pions le traversent, pas ceux de l'adversaire | Fort mais acceptable |
| 15 | Bateau pirate ×3, Cité de Sang | Bâtiments, actif gratuit chaque tour | 1 ou 5 dégâts par tour à un Empereur seul dans la colonne | Fort mais acceptable (un pion devant suffit) |
| 16 | Père Saltim + Baie des confédérés | 2 cartes, 14 PO | 20 faveurs par tour | Sans danger seul ; nourrit les cartes à X |
| 17 | Clonage sur un pion renforcé (Ymrid 17/17) | 7 he | Une deuxième copie 17/17 | Fort mais acceptable |
| 18 | Boucles (Grâce ×2, Garde du corps, Recousue, Tombes, Destruction…) | — | Aucune boucle infinie possible aujourd'hui | Sans danger ; mais le moteur n'a pas de garde-fou (voir 4) |

Deux défauts du moteur trouvés en chemin (section 5), corrigés le 17/12/2026 : Échange des âmes était payé et ne faisait rien contre un Empereur à Camouflage (il est maintenant refusé avant d'être payé) ; Mer des naufragés « attirait » en repoussant, ce qui infligeait les dégâts de poussée bloquée et les 30 du Siphon (attirer ne blesse plus personne).

## 2. Détail des abus réels

### 2.1 Fléau des rois et Explosif contre les Empereurs fragiles

**Cartes.** Fléau des rois (Rare, 3 he : 2 dégâts à tous les Empereurs), Explosif (le sort Dérèglement, Rare, 2 re : 1 dégât à tous les pions et Empereurs), Rouage sacré (Épique, 5 re : le prochain sort est joué deux fois).

**Le problème.** Ces sorts touchent tous les Empereurs sans viser : le vrai Empereur caché, le Camouflage, le Ciel cendré et le plateau ne protègent de rien. Or 8 des 14 Empereurs ont 6 PV ou moins : Naäs 3, Zemo 3 (avec Bouclier), Deonna, Dirakäs, Hastur, Saälafaiïl et Rakrygma 5, Khim Tay 6.

**Mise en place.** Il suffit de jouer avec un Empereur à 8 PV ou plus (Héra, Filitus, Mazmur, Renanda, L'inconnue, Eraserias), puis :

- contre Naäs : Fléau des rois + Explosif = 2 sorts, 5 faveurs ;
- contre un Empereur à 5 PV (ou Zemo) : Fléau des rois ×2 + Explosif = 3 sorts, 8 faveurs ;
- contre Khim Tay (6 PV) : Rouage sacré + Fléau des rois ×2 = 3 sorts, 11 faveurs.

Faisable dès le tour 3 ou 4 avec deux bâtiments de faveurs Héra et Renanda (Silence en produit des deux).

**Preuve** (script `t6.ts`, joueur 0 avec l'Empereur Héra) :

```
Fléau des rois + Explosif contre Naäs                → vainqueur 0 ; nos Empereurs restent à 5 PV
Fléau des rois ×2 + Explosif contre Deonna           → vainqueur 0 ; nos Empereurs à 3 PV
Fléau des rois ×2 + Explosif contre Zemo (Bouclier)  → vainqueur 0
Rouage sacré + Fléau des rois ×2 contre Khim Tay     → vainqueur 0 ; nos Empereurs à 2 PV
```

**Réponses de l'adversaire.** Trêve (il ne peut pas jouer de sort à son prochain tour) : il faut l'avoir jouée avant. Garde du corps ou Grâce - la Sacrifiée collés à un Empereur prennent les dégâts à sa place. Choisir un Empereur à 8 PV. Rien d'autre : pas de contre-sort dans le jeu.

**Verdict : abus réel.** Le choix de l'Empereur décide d'avance qui gagne : un joueur Naäs perd contre deux sorts à 5 faveurs.

**Retouches possibles.**

1. Fléau des rois : « Infligez 2 dégâts à un Empereur adverse et à un de vos Empereurs » (on garde le bluff, on perd l'effet de masse).
2. Explosif (le sort) ne touche plus les Empereurs (il les touche depuis le quatrième report du 16/12/2026), ou les Empereurs ont tous au moins 8 PV.

### 2.2 Échange des âmes

**Cartes.** Échange des âmes (Épique, 2 he + 2 kh + 2 fi : échange les PV d'un de vos Empereurs avec ceux d'un Empereur adverse), un Empereur faible chez soi (Naäs, 3 PV), Fléau des rois, Décharge ou Explosif, Rouage sacré.

**Mise en place.**

- Version une chance sur deux : Échange des âmes (votre Faux-Empereur à 3 PV contre l'Empereur adverse que vous croyez vrai), puis Fléau des rois et Décharge. 3 sorts, 10 faveurs de quatre divinités.
- Version sûre : Rouage sacré, puis Échange des âmes joué deux fois (vos deux Empereurs contre les deux Empereurs adverses), puis Fléau des rois et Explosif. 4 sorts, 16 faveurs (7 re, 5 he, 2 kh, 2 fi). Aucun pion, aucune case, aucun pari.

**Preuve** (script `t1.ts`, Naäs contre Filitus - Vie Éternelle) :

```
A1 après Échange : notre Faux-Empereur 1/8, le vrai Empereur adverse 1/3
   Fléau des rois, puis Décharge sur lui → « Le vrai Empereur adverse est éliminé. »
A2 après Rouage + Échange : nos Empereurs 1/8 et 1/8, les Empereurs adverses 1/3 et 1/3
   Fléau des rois, puis Explosif → les deux Empereurs adverses éliminés, nos Empereurs à 5 PV
```

**Réponses.** Naäs adverse (Camouflage) : Échange des âmes ne peut pas le viser (le sort est alors refusé avant d'être payé). Trêve. Garde du corps et Grâce n'aident pas (Échange n'inflige pas de dégâts). Contre Eraserias, qui n'a pas de Faux-Empereur, la version simple est sûre.

**Verdict : abus réel.** Quatre sorts tirés de la main, sans mise en place sur le plateau, gagnent à coup sûr dès le tour 6 ou 7.

**Retouches possibles.**

1. Échange des âmes « une fois par partie » et Rouage sacré « le prochain sort non épique » (le double Échange disparaît).
2. Ou bien : « l'Empereur adverse ne peut pas tomber sous la moitié de ses PV de départ » par cet effet.

### 2.3 Catapulte et Trébuchet : tirer de chez soi sur les Empereurs

**Cartes.** Catapulte (Commune, 3 PO : 2/3, 1 H, portée 7-9 V, Rayon X, Explosif), Trébuchet (Rare, 4 PO : portée 7-9 H V, Rayon X), Remparts de la cité (Commun, 1 PO : +2 ATK aux engins de siège de sa colonne), Voile noire (Commune, 2 kh : +2 dégâts aux tirs qui la traversent).

**Le problème.** Sur 9 rangées, une portée de 7 à 9 cases depuis votre rangée du fond atteint exactement les deux rangées où l'adversaire place ses Empereurs. Rayon X : aucun pion ne protège. Explosif : l'Empereur voisin prend aussi. La Catapulte reste chez vous, hors d'atteinte de presque tout.

**Mise en place.** Une Catapulte posée au tour 2 tire dès le tour 3 (le mal de l'invocation ne bloque que le tour d'arrivée). Avec Remparts dans sa colonne et une Voile noire devant elle : 4 cartes communes, 4 PO + 2 kh.

**Preuve** (script `t7.ts`, Empereurs adverses à 8 PV côte à côte sur la dernière rangée) :

```
Catapulte 4/3 (Remparts) tire à travers la Voile noire :
   6 dégâts au vrai Empereur (8 → 2), 4 dégâts d'éclats au Faux-Empereur voisin (8 → 4)
```

Deux tirs tuent les deux Empereurs. Le tournoi de Julian le confirme : La Batterie de la Baie (3 Catapultes ou Canons, 2 Trébuchets, Remparts) gagne 87 % de ses parties.

**Réponses.** Sortir l'Empereur de la colonne (il bouge de 1 case, la Catapulte aussi, et un deck en a 3 + 2 Trébuchets) ; aller tuer la Catapulte au fond du camp adverse (Vol, saut en L) ; Don de mort.

**Verdict : abus réel.** Une commune à 3 PO ne devrait pas menacer les Empereurs à chaque tour sans risque.

**Retouches possibles.**

1. Catapulte et Trébuchet « ne peuvent pas attaquer un Empereur » (ils restent des armes contre les bâtiments et les pions bâtiments, leur rôle d'origine).
2. Ou retirer Rayon X : un pion posé devant l'Empereur le protège.

### 2.4 Ymrid téléporté sur la dernière rangée

**Cartes.** Ymrid - Premier Huvry'Or (Rare, 2 re + 1 fi : 2/2, gagne +15/+15 en entrant sur la dernière rangée), Repli ordonné (Rare, 1 fi + 1 re : téléporte un pion allié à côté d'un autre pion allié), un pion rapide déjà au fond (Eclaireur, 2 PO, Vol, 4 H V D), Née pour tuer (Commune, 2 he : Enragé).

**Mise en place.** Un Eclaireur va sur la dernière rangée adverse (un tour). Le tour suivant : Ymrid, Repli ordonné à côté de l'Eclaireur, Née pour tuer, attaque. 4 cartes, 2 PO + 7 faveurs. Sans Née pour tuer, il frappe au tour suivant avec 17 PV.

**Preuve** (script `t3.ts`, D1) :

```
après Repli : Ymrid en (1,8), 17/17
attaque du vrai Empereur adverse : 17 dégâts → « Le vrai Empereur adverse est éliminé. »
```

La téléportation compte comme « entrer sur la case » (le moteur le fait exprès : « quel que soit le déplacement qui l'y amène »). Clonage (7 he) copie ensuite un Ymrid à 17/17 (script `t4.ts`, H2).

**Réponses.** Tuer l'Eclaireur avant ; Don de mort, Baiser d'Héra ou Possession sur Ymrid (Possession donne un 17/17 à l'adversaire).

**Verdict : abus réel.** Une rare à 3 faveurs devient le plus gros pion du jeu, collée aux Empereurs.

**Retouches possibles.**

1. Le bonus ne vient que si Ymrid entre sur la dernière rangée par son propre déplacement (ni téléportation, ni déplacement forcé).
2. Ou +8/+8 au lieu de +15/+15.

### 2.5 Assassin royal et les éclats d'Explosif

**Cartes.** Assassin royal (Rare, 6 PO : 1/1, saut en L, +9 dégâts aux Empereurs), Bénédiction Zal'Dry (Rare, 3 kh : Double attaque et Explosif), Repli ordonné, Née pour tuer, Aktiss Sombr'Hol (copie les passifs d'un autre pion).

**Ce que fait le moteur.** Le +9 s'ajoute aussi aux éclats d'Explosif : un Assassin royal Explosif tue l'Empereur visé et l'Empereur voisin d'un seul coup.

**Preuves** (script `t3.ts` et `t5.ts`) :

```
C1 : Assassin royal posé ce tour, Repli ordonné, Née pour tuer, saut, attaque : 10 dégâts → victoire
C2 : même chose sans Née pour tuer : « Cible hors de portée » (le mal de l'invocation joue bien)
C3 : Assassin royal + Bénédiction Zal'Dry : 10 dégâts au vrai Empereur, 10 au Faux voisin → les deux meurent
N1 : Aktiss Sombr'Hol copie l'Assassin royal : 15 dégâts d'un coup
```

**Verdict.** L'Assassin royal seul : fort mais acceptable (1/1 facile à tuer, il lui faut un tour pour approcher, ou 3 cartes). Le +9 sur les éclats : **abus réel**, parce que les Empereurs se placent souvent côte à côte.

**Retouche possible.** « Inflige +9 dégâts à l'Empereur qu'il attaque » (pas aux éclats).

## 3. Les autres trouvailles

### 3.1 Pacte de sang (fort mais acceptable)

Pacte de sang (8 he), puis Baiser d'Héra (4 he : 3 dégâts à votre Empereur pour tuer un pion), l'Autel du sacrifice (1 dégât à votre Empereur) et Fléau des rois : tout ce que vous vous infligez va à l'Empereur adverse choisi. Script `t2.ts` : 3 + 1 + 2 + 2 = 8 dégâts, l'Empereur Filitus (8 PV) meurt, nos Empereurs à 8 et 6 PV. Mais il faut deviner le vrai Empereur (ou jouer Vérité, 6 kh), et 15 he de sorts. Acceptable.

### 3.2 Sarar et la Baie des confédérés (fort, à surveiller)

Sarar (Épique, 4 kh + 4 fi + 4 re) : « la prochaine carte que vous jouez ce tour est gratuite ». La Baie des confédérés (4 PO + 1 re) fait rejouer l'actif d'un pion. Script `t4.ts` (E2) : Hyndarr (15 fi) puis Œil de Filitus (15 fi) joués gratuitement le même tour. Chaque tour ensuite, deux cartes gratuites. Sarar a Camouflage : les sorts et actifs adverses ne la visent pas. Fort ; il faut deux cartes en jeu et 16 ressources de quatre sortes, donc acceptable, mais à surveiller avec les épiques à 15.

### 3.3 Saa Vie gratuite (fort, à surveiller)

Saa Vie (15 kh, 15/15) coûte 1 de moins par carte au cimetière. Avec le Fossoyeur du Val'Naär (5 cartes au cimetière par actif, chaque tour en Beta), la Voyance (les cartes non gardées vont au cimetière) ou la Contrebandière, le cimetière atteint 15 cartes vers le tour 5. Script `t4.ts` (G1) : avec 15 cartes, coût 0 ; son actif ressuscite ensuite un Spectre du Väal en 6/6. Un 15/15 gratuit est fort, mais il faut construire le deck autour.

### 3.4 Rouage sacré et Œil de Khim Tay (fort mais acceptable)

Script `t4.ts` (E1) : X = 10 payé une fois, l'Eclaireur passe de 1/1 à 21/21 et tue l'Empereur. Mais n'importe quel pion collé à un Empereur avec Œil de Khim Tay X = 8 fait déjà pareil : le Rouage ne change que le prix.

### 3.5 Zajaex'us, Deonna et Kysös (fort mais acceptable)

Script `t5.ts` (I1) : Zajaex'us sacrifie le Faux-Empereur et devient 12/12 pour 5 he ; avec Deonna, le vrai Empereur passe à 8/10 ; Kysös devient 6/1 Vol pour 2 he (3 exemplaires). Le prix : l'adversaire sait où est le vrai Empereur. Usurpation (5 he) recrée un leurre. Clonage de Zajaex'us donne un deuxième 12/12 (sans nouveau sacrifice). Acceptable.

### 3.6 Eraserias - Destructeur de planète (fort mais acceptable)

Script `t5.ts` (J1) : un Eraserias à 64 PV (soins et Filitu'Hoi) qui reçoit Œil de Khim Tay X = 10 se réveille au tour 15 en 74/74, Vol, Explosif, 4 H V D. Il tue n'importe quoi. Mais avant, il est seul (pas de Faux-Empereur), immobile, à 10 PV : un Assassin royal le tue d'un coup, Échange des âmes le vise à coup sûr. Lent et risqué : acceptable. À noter : la carte dit « au tour 15 » ; le moteur lit le 15e tour affiché, soit le 29e ou 30e tour de joueur.

### 3.7 Destruction qui marche (fort mais acceptable)

Destruction (Épique, 7 fi + 7 he, 1/1 Bouclier) : actif sans limite, « sacrifiez un autre pion allié, +1 ATK, puis se déplace d'une case ». Script `t5.ts` (K1) : Couvée et Toile (6 Araignées), 5 sacrifices, Destruction avance de (2,2) à (2,7), passe à 6/1, frappe l'Empereur pour 6 ; Tribut interdite gagne +5/+5. Il faut 20 faveurs et beaucoup de jetons pour un seul coup : acceptable. (La limite réelle est de 99 utilisations par tour.)

### 3.8 Siphon des abysses (fort mais acceptable)

Siphon des abysses (Épique, 10 re, pion bâtiment 0/8) : un pion ou Empereur repoussé contre lui subit 30 dégâts. Mer des naufragés (Commun, 1 PO) repousse « vers votre camp » de 2 cases un pion ou Empereur de sa colonne, gratuitement chaque tour. Script `t5.ts` (M1) : Hastur avancé en (3,5), Siphon en (3,3) → 30 dégâts, victoire. Contre Zemo, son Bouclier annule les 30. Avec Hodora, le Siphon se pose sur votre 6e rangée et atteint un Empereur resté sur la rangée 2 adverse. Mais l'adversaire voit le Siphon arriver et sort de la colonne : acceptable. Depuis la correction du 17/12/2026 (section 5), attirer ne blesse plus : l'Empereur attiré s'arrête devant le Siphon sans dégâts. Le combo demande donc de repousser l'Empereur vers son camp contre un Siphon posé derrière lui, sur votre 6e rangée grâce à Hodora : plus cher et plus visible.

### 3.9 Mur sur toute la largeur (fort mais acceptable)

Deux Murailles de Filitus (Rare, 5 fi, 0/10, Ancré, Blindé, 4 cases de large, « vos pions peuvent traverser ce pion ») sur la rangée du milieu ferment le plateau. Script `t5.ts` (L1) : le Chevalier adverse ne peut plus passer la rangée du milieu. Réponses : Vol, saut en L, Rayon X, engins de siège, Inversement (0/10 devient 10/0 et meurt, script `t4.ts` H1), Possession, Don de mort, et frapper le mur (10 PV, Blindé). Acceptable, mais l'asymétrie (vos pions passent, pas les siens) est forte.

### 3.10 Bateaux pirates et Cité de Sang (fort mais acceptable)

En Beta, chaque bâtiment utilise son actif chaque tour. Bateau pirate (Commun, 1 PO) : 1 dégât au premier pion ou Empereur adverse de sa colonne ; Cité de Sang (Épique, 5 PO + 5 he) : 5 dégâts au premier pion ou Empereur de sa colonne. Script `t8.ts` : deux Bateaux enlèvent 1 PV à chaque Empereur, la Cité de Sang 5. Un seul pion posé devant l'Empereur bloque tout : acceptable.

### 3.11 Ressources sans fin (sans danger)

Père Saltim (10 PO) + Baie des confédérés : 20 faveurs par tour (script `t4.ts`, E3). Cœur de la forêt donne 4 à 16 faveurs par tour, le Prêcheur de la bonne parole 2 par tour pour 2 PO. Ces ressources ne servent qu'aux cartes à X (Œil de Khim Tay, Calamité, Athéisme) ; comme la pioche reste la vraie limite, ce n'est pas un abus en soi.

## 4. Boucles : ce que fait le moteur

> Ajout du 29/12/2026 : ce qui suit parle des boucles dans un même tour. Une boucle d'un tour à l'autre existe : Slaviri rend Bouclier à un Empereur à chaque tour et annule ainsi la fatigue sans fin (`docs/meta-29-12-tournoi.md`).

**Aucune boucle infinie n'est possible avec les cartes actuelles.** Liste de tous les déclencheurs qui réagissent à un événement (mort, sacrifice, soin, pioche, dégâts subis, entrée sur une case, piège) : aucun ne relance un autre déclencheur de la même chaîne sans coût. Par exemple :

- Deux Grâce - la Sacrifiée côte à côte : les dégâts ne sont redirigés qu'une fois (script `t4.ts`, F1 : l'attaque sur la première Grâce va à la seconde, qui perd 4 PV, et s'arrête là). Garde du corps et Pacte de sang suivent la même règle.
- Recousue (revient en main à sa mort) avec Destruction ou Fosse aux cadavres : il faut la rejouer et la payer à chaque fois.
- Tombe, Chevaucheur d'araignée, Dryade, Hyndarr, Aileron du Léviathan : chaque mort crée au plus un pion ou des dégâts qui finissent par s'épuiser.
- Destruction : « autant de fois que vous voulez » est limité à 99 par le moteur.
- Colette du bois + Tehual (soin → pioche, soin → bonus) : la pioche ne soigne pas, pas de boucle.

**Mais le moteur n'a pas de garde-fou.** La résolution des effets (`resoudre` dans `src/moteur/effets.ts`) tourne tant qu'il reste quelque chose à résoudre, sans nombre maximum. Une future carte du genre « chaque fois que ce pion subit des dégâts, infligez 1 dégât à un pion » posée face à une autre carte du même genre figerait la partie et le serveur. Proposition : un compteur de résolutions par action (par exemple 500), qui arrête la chaîne et l'écrit au journal.

## 5. Écarts entre le texte et ce que fait le moteur

1. **Corrigé le 17/12/2026. Échange des âmes contre un Empereur à Camouflage (Naäs) : payé pour rien.** Le sort est joué, les 6 faveurs sont dépensées et la carte va au cimetière, mais rien ne se passe (script `t9.ts`). La règle « un sort sans cible est refusé avant d'être payé » n'est pas respectée ici. C'était un défaut du gestionnaire spécial de la carte : il vérifie maintenant qu'un Empereur adverse peut être ciblé avant d'être payé (test dans `tests/cartes/hera-rares-epiques.test.ts`).
2. **Corrigé le 17/12/2026. Mer des naufragés : « attirez » était traduit par « repoussez vers votre camp ».** Or Julian a confirmé qu'attirer n'inflige pas de dégâts de poussée bloquée. Avec la traduction actuelle, un Empereur « attiré » contre un pion subit ces dégâts, et 30 contre le Siphon des abysses (script `t5.ts`, M1). C'est ce qui rendait le combo 3.8 si simple. L'actif propose maintenant « Attirer (vers votre camp) », sans dégâts de poussée ni Siphon, ou « Repousser (vers le camp adverse) », avec la poussée bloquée (tests dans `tests/cartes/renanda-communes.test.ts`).
3. **Assassin royal : le +9 compte aussi sur les éclats d'Explosif** (script `t3.ts`, C3). Le texte ne le dit pas ; à trancher (voir 2.5).
4. **Ymrid : la téléportation et les déplacements forcés comptent** pour « entrer sur la dernière rangée » (interprétation notée dans la traduction ; voir 2.4).
5. **Œil de Khim Tay peut viser un pion ou Empereur adverse** (interprétation). Sans effet sur l'équilibre.

## 6. Mon meilleur deck : « La Batterie des Rois maudits »

### 6.1 L'idée

Deux menaces que l'adversaire ne peut pas arrêter avec ses pions : l'artillerie, qui tire de chez vous sur ses Empereurs, et les sorts qui touchent tous les Empereurs. Le reste du deck tient le plateau et paie les deux.

- **Empereur : L'inconnue** (1/10). 10 PV : vos propres Fléaux et Explosifs vous laissent en vie. Son actif donne 1 faveur au choix par tour, ce qui aide un deck à quatre couleurs.
- **Artillerie** : 3 Catapultes, 2 Trébuchets, 3 Remparts de la cité (qui donnent aussi des PO), 2 Voiles noires (+2 dégâts aux tirs qui les traversent). Dès le tour 3, chaque Catapulte enlève 2 à 6 PV par tour aux Empereurs du fond.
- **Brûlure** : 2 Fléaux des rois, 2 Explosifs, 3 Décharges (1 dégât et une carte), Échange des âmes. Contre un Empereur à 5 PV : Fléau, Fléau, Explosif. Contre un Empereur à 8 PV : l'artillerie d'abord, les sorts pour finir.
- **Atteinte** : 2 Assassins royaux (10 dégâts à un Empereur).
- **Plateau** : 3 Zal'Dry corrompus et 3 Sans Honneur (4/3 pour 1 faveur), 2 Moine Maïk (Double attaque, Vol), Rayta (4/3 Vol Bouclier pour 3 faveurs), la Tour des corbeaux (Rayon X, Double attaque).
- **Production** : 3 Marchés ambulants (PO, et 1 faveur au choix par tour), 3 Remparts (PO), 2 Cités Rouges (he et kh, +1 ATK à vos pions), Silence (re et he, +1 déplacement), 2 Prêcheurs de la bonne parole (2 faveurs au choix par tour), 2 Prières ouvertes (4 faveurs au choix).

### 6.2 La liste (40 cartes)

| Nombre | Carte | Rareté | Coût | Rôle |
| --- | --- | --- | --- | --- |
| 3 | Remparts de la cité | Commune | 1 PO | PO, +2 ATK aux engins de leur colonne |
| 3 | Marché ambulant | Commune | 1 PO | PO, 1 faveur au choix par tour |
| 2 | Cité Rouge | Rare | 3 PO + 1 he + 1 kh | he et kh, +1 ATK |
| 1 | Silence | Rare | 4 PO + 1 re + 1 he | re et he, +1 déplacement |
| 3 | Catapulte | Commune | 3 PO | Tire sur les Empereurs du fond |
| 2 | Trébuchet | Rare | 4 PO | Pareil, aussi à l'horizontale ; double contre les bâtiments |
| 2 | Prêcheur de la bonne parole | Commune | 2 PO | 2 faveurs au choix par tour |
| 2 | Prière ouverte | Rare | 2 PO | 4 faveurs au choix |
| 2 | Fléau des rois | Rare | 3 he | 2 dégâts à tous les Empereurs |
| 2 | Explosif | Rare | 2 re | 1 dégât à tout |
| 3 | Décharge | Commune | 1 re | 1 dégât et 1 carte |
| 2 | Assassin royal | Rare | 6 PO | 10 dégâts à un Empereur |
| 1 | Échange des âmes | Épique | 2 he + 2 kh + 2 fi | Finir un Empereur à gros PV |
| 1 | Rayta - Alpha Iondes | Épique | 1 fi + 1 he + 1 re | 4/3 Vol, Bouclier, Rapide |
| 3 | Zal'Dry corrompu | Commune | 1 he | 4/3 |
| 3 | Sans Honneur | Commune | 1 re | 4/3, piège Bombe à sa mort |
| 2 | Moine Maïk | Rare | 2 re | Double attaque, Vol |
| 2 | Voile noire | Commune | 2 kh | Mur ; +2 dégâts aux tirs à travers |
| 1 | Tour des corbeaux | Commune | 5 kh | Rayon X, Double attaque, portée 2-8 |

Composition : 21 pions, 10 sorts, 9 bâtiments ; 23 communes, 15 rares, 2 épiques. Courbe (PO et faveurs additionnées) : 15 cartes à 1, 10 à 2, 6 à 3, 2 à 4, 3 à 5, 4 à 6. Faveurs demandées par tout le deck : 16 re, 15 he, 13 kh, 3 fi ; 53 PO.

En JSON, au format de `data/decks-depart.json` :

```json
{
  "id": "claude-batterie-royale",
  "nom": "La Batterie des Rois maudits",
  "divinite": "hera",
  "empereur": "empereur-l-inconnue",
  "archetype": "Artillerie et brûlure · contrôle",
  "description": "Des Catapultes et des Trébuchets tirent de votre camp sur les Empereurs adverses ; Fléau des rois, Explosif et Décharge finissent le travail sans passer par le plateau. L'inconnue, à 10 PV, survit à vos propres sorts.",
  "plan": "Poser Marchés ambulants et Remparts dès le premier tour ; une Catapulte par tour à partir du tour 2, derrière une Voile noire et dans la colonne d'un Rempart ; tenir le milieu avec les 4/3 à 1 faveur ; garder Fléaux et Explosifs pour le tour où ils tuent ; Assassin royal quand un Empereur est à 10 PV ou moins et à portée.",
  "cartes": [
    {"id": "filitus-remparts-de-la-cite", "n": 3},
    {"id": "universelles-marche-aux-armes", "n": 3},
    {"id": "hera-scriptorium-pestifere", "n": 2},
    {"id": "renanda-cale-des-pestiferes", "n": 1},
    {"id": "universelles-catapulte", "n": 3},
    {"id": "filitus-trebuchet", "n": 2},
    {"id": "universelles-precheur-de-la-bonne-parole", "n": 2},
    {"id": "universelles-emissaire-des-quatre-cours", "n": 2},
    {"id": "hera-fleau-des-rois", "n": 2},
    {"id": "renanda-dereglement", "n": 2},
    {"id": "renanda-baril-de-peste", "n": 3},
    {"id": "universelles-assassin-royal", "n": 2},
    {"id": "hera-echange-des-ames", "n": 1},
    {"id": "hera-la-bete-de-la-lande", "n": 1},
    {"id": "hera-guerrier", "n": 3},
    {"id": "renanda-guerrier", "n": 3},
    {"id": "hera-traqueur-de-la-meute", "n": 2},
    {"id": "khim-tay-mur", "n": 2},
    {"id": "khim-tay-tour", "n": 1}
  ]
}
```

### 6.3 Résultats contre les onze decks de départ

IA des simulations des deux côtés (style « équilibré »), règles du mode Beta test, parties jouées jusqu'à la victoire ; mon deck premier joueur une fois sur deux.

**La Batterie des Rois maudits**, 22 parties (2 par deck) : **12 victoires, 10 défaites (55 %)**, 14 tours en moyenne.

| Adversaire | V-D | Adversaire | V-D |
| --- | --- | --- | --- |
| La Couronne d'épines | 1-1 | La Garde des Hommes | 1-1 |
| La Toile de Khim Tay | 2-0 | La Batterie de la Baie | 1-1 |
| Les Pirates de la Baie | 1-1 | La Peste rouge | 1-1 |
| Le Bosquet sacré | 1-1 | L'Atelier Desäng | 1-1 |
| L'Essaim de la nuit | 0-2 | L'Aube d'Eraserias | 1-1 |
| La Crypte éternelle | 2-0 | | |

Une première version, **« Les Rois maudits »** (même Empereur, sans artillerie : Ymrid ×2, Repli ordonné ×2, Rouage sacré, 2 Eclaireurs à la place), a joué 44 parties (4 par deck) : **21 victoires, 23 défaites (48 %)**. Elle n'a bien battu que La Crypte éternelle (4-0), L'Aube d'Eraserias (4-0) et La Peste rouge (3-1).

Avec si peu de parties, l'incertitude est d'environ 20 points : ces chiffres disent « au niveau des meilleurs decks de départ », pas plus.

### 6.4 Ce que l'IA joue mal, et qui change le résultat

L'IA ne regarde qu'un coup en avant. Elle ne monte donc aucun des combos de la section 2 :

- elle joue Fléau des rois et Explosif dès qu'ils abîment un peu l'adversaire, au lieu de les garder pour le tour où ils tuent (Fléau joué 20 fois en 22 parties, presque toujours seul) ;
- elle n'a jamais joué Rouage sacré en 44 parties (il ne rapporte rien tout seul) ;
- elle joue Échange des âmes au hasard du moment, et Repli ordonné sans viser la dernière rangée pour Ymrid ;
- elle gère mal les faveurs « au choix » (Marché ambulant, Prêcheur, L'inconnue) : dans plusieurs défaites, elle n'a posé que 5 cartes en 7 à 9 tours.

Un joueur qui garde ses sorts et choisit bien ses faveurs devrait faire nettement mieux que 55 %, surtout contre les Empereurs à 5 PV (Essaim, Toile, Peste rouge, Atelier Desäng, Crypte : Fléau, Fléau, Explosif gagnent au tour 4 ou 5).

## 7. Cartes trop fortes ou trop faibles pour leur coût

Comparées aux autres cartes de leur rareté et de leur archétype (ATK + PV par point de coût, mots-clés, effet).

**Trop fortes**

| Carte | Pourquoi |
| --- | --- |
| Catapulte | Commune à 3 PO qui tire sur les Empereurs de chez soi (2.3). |
| Fléau des rois, Explosif (sort) | Ignorent le leurre et le plateau (2.1). |
| Échange des âmes | Victoire sans plateau (2.2). |
| Ymrid - Premier Huvry'Or | +15/+15 pour 3 faveurs (2.4). |
| Rayta - Alpha Iondes | Épique à 3 faveurs : 4/3, Vol, Bouclier, Rapide, 4 H V D. Aärakis, une commune à 12 faveurs, fait à peine mieux (5/5). |
| Zajaex'us | 12/12 pour 5 he (au prix du leurre). Hyndarr coûte 15 pour 16/16. |
| Sac de chair | 0/10 pour 2 faveurs ; le Colosse universel coûte 5 PO pour 2/8. |
| Prêcheur de la bonne parole | En Beta (actifs sans limite), 2 faveurs au choix par tour pour 2 PO, en 3 exemplaires. |
| Tour des corbeaux | 5 kh : Rayon X, Double attaque, portée 2-8 H V D, Ancré. La Tour rouge et la Tour à vapeur sont nettement en dessous. |
| Moine Maïk, Vampire des Béants | 2 faveurs pour la Double attaque (et Vol ou Rapide). Le Moine universel coûte 3 PO pour Hâte et Vol. |

**Trop faibles**

| Carte | Pourquoi |
| --- | --- |
| Aärakis - Le tueur de Dieux | Commune à 12 kh pour 5/5 Vol Enragé Bouclier : le prix d'une épique (Rayta fait presque autant pour 3). |
| Mère pondeuse | 7 kh pour 2/2 ; ses actifs font moins que Lila (5 kh). |
| Tireur d'élite (universel), Flèche des Hommes | 5 et 4 PO pour 2/1 ; l'Archer du Val'Helm a Rayon X pour 1 kh. |
| Colosse (universel) | 5 PO pour 2/8 Blindé ; Dryade maudite 1/8 Magnétique pour 4 faveurs, Sac de chair 0/10 pour 2. |
| Ionde des jungles | 6 fi pour 5/4 sans vrai effet ; le Golem de pierre fait 5/5 Blindé pour 5. |
| Lisvall'Ba - la peste vivante | 10 he pour 1/6 ; ne vaut que dans un deck plein de jetons et de cases infectées. |
| Sorcière Yül | 6 faveurs pour 1/1, puis 5 faveurs par +5. |
| Porte étendard | 5 PO pour 1/1 dont l'aura ne touche que les Humains. |
| Dalpha - Enfant de la destruction | 9 kh pour 5/1 qui part à 0 de portée. |

## 8. Ce que je n'ai pas pu vérifier

- Des parties entre vrais joueurs : tout ce qui est « fort mais acceptable » repose sur l'idée que l'adversaire voit venir le combo et répond.
- Les chiffres du deck reposent sur 66 parties en tout (la machine était partagée) : à refaire avec plus de parties avant d'en tirer une conclusion.
- Les mêmes combos sur le plateau de 8 rangées (règles hors Beta) : la Catapulte y atteint encore la dernière rangée adverse depuis la vôtre (7 cases), mais plus la rangée 2 adverse ; le mal de l'invocation n'existe pas hors Beta. Rien n'a été joué sur 8 rangées.
- Ymrid amené par Marionnettes de chair, Abordage ou Grande marée (lu, pas joué) ; Lisvall'Ba avec beaucoup de cases infectées ; Calamité avec un très gros X ; Possession sur un pion renforcé ; Usurpation suivie de la mort de plusieurs leurres avec Deonna.
- Les deux quêtes : Isunis (+4/+4/+4/+4 à un Empereur) et la Compagnie de la Rose Ardente (4 pions +3/+3) arrivent tard et coûtent cher ; lues, pas jouées.

## 9. Les scripts

Ils ne font pas partie du dépôt : ils sont dans `/tmp/claude-0/s/291795908564/scratchpad/combos/` (dossier temporaire, effacé au redémarrage). `h.ts` monte une partie aux règles du mode Beta test, vide le plateau et pose les cartes ; `t1.ts` à `t9.ts` jouent les combos ; `match.ts` fait jouer un deck contre les onze decks de départ (`node --experimental-strip-types --no-warnings match.ts deck2.json 2 0 1 2`). Pour les garder, il faudrait les copier en tests dans `tests/`.
