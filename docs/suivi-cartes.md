# Suivi des cartes (étape 4)

Produit par `node outils/suivi-cartes.ts --rapport` : ne pas modifier à la main.

- **Implémentée** : toutes les briques et tous les déclencheurs de sa traduction existent dans le moteur.
- **Testée** : un test de `tests/cartes/` vérifie son effet. « Test en attente » : le test existe mais est marqué `todo` ou `skip` (effet à corriger).
- Toutes les cartes passent en plus le test de fumée (`tests/fumee.test.ts`) : jouées dans une position chargée, sans erreur du moteur.

| | Cartes | Implémentées | Testées | Test en attente |
| --- | --- | --- | --- | --- |
| Vague 1 | 150 | 150 | 150 | 0 |
| Vague 2 | 76 | 76 | 76 | 0 |
| Vague 3 | 73 | 73 | 73 | 0 |
| Total | 299 | 299 | 299 | 0 |
| Récompenses | 3 | 3 | 3 | 0 |

## Universelles

| Carte | Id | Rareté | Catégorie | Vague | Implémentée | Test |
| --- | --- | --- | --- | --- | --- | --- |
| Antiquaire | `khim-tay-temple-de-khim-tay` | Commun | Bâtiment | 1 | oui | testée |
| Archer | `universelles-archer` | Commun | Pion | 1 | oui | testée |
| Assassin | `universelles-assassin` | Commun | Pion | 1 | oui | testée |
| Avant-poste | `universelles-avant-poste` | Commun | Pion | 1 | oui | testée |
| Bandages | `universelles-bandages-de-campagne` | Commun | Sort | 1 | oui | testée |
| Canon | `universelles-canon` | Commun | Pion | 1 | oui | testée |
| Canon de guerre | `renanda-tourelle` | Commun | Pion | 1 | oui | testée |
| Caserne | `universelles-caserne` | Commun | Bâtiment | 1 | oui | testée |
| Chemin de la victoire | `universelles-chemin-de-la-victoire` | Commun | Bâtiment | 1 | oui | testée |
| Chevalier | `universelles-chevalier` | Commun | Pion | 1 | oui | testée |
| Colosse | `universelles-colosse` | Commun | Pion | 1 | oui | testée |
| Eclaireur | `universelles-eclaireur` | Commun | Pion | 1 | oui | testée |
| École de Guerre | `hera-cuves-de-sang` | Commun | Bâtiment | 1 | oui | testée |
| Flèche des Hommes | `universelles-fleche-des-hommes` | Commun | Pion | 1 | oui | testée |
| Garde du corps | `universelles-garde-du-corps` | Commun | Pion | 1 | oui | testée |
| Guerrier | `universelles-mercenaire` | Commun | Pion | 1 | oui | testée |
| Mage | `universelles-mage` | Commun | Pion | 1 | oui | testée |
| Marché ambulant | `universelles-marche-aux-armes` | Commun | Bâtiment | 1 | oui | testée |
| Moine | `universelles-moine-2` | Commun | Pion | 1 | oui | testée |
| Prêcheur de la bonne parole | `universelles-precheur-de-la-bonne-parole` | Commun | Pion | 1 | oui | testée |
| Propulseur | `renanda-abordeur` | Commun | Pion | 1 | oui | testée |
| Remparts de la cité | `filitus-remparts-de-la-cite` | Commun | Bâtiment | 1 | oui | testée |
| Soudoiement | `universelles-tribut-des-quatre-royaumes` | Commun | Sort | 1 | oui | testée |
| Tireur d'élite | `universelles-tireur-d-elite` | Commun | Pion | 1 | oui | testée |
| Trébuchet | `filitus-trebuchet` | Commun | Pion | 1 | oui | testée |
| Assassin royal | `universelles-assassin-royal` | Rare | Pion | 1 | oui | testée |
| Bélier | `universelles-belier-de-siege` | Rare | Pion | 1 | oui | testée |
| Belleville | `filitus-maison-des-batisseurs` | Rare | Bâtiment | 1 | oui | testée |
| Canon supérieur | `renanda-belier-a-vapeur` | Rare | Pion | 1 | oui | testée |
| Catapulte | `universelles-catapulte` | Rare | Pion | 1 | oui | testée |
| Dresseur de bête | `universelles-dresseur-de-bete` | Rare | Pion | 1 | oui | testée |
| Forteresse | `universelles-fortesse` | Rare | Bâtiment | 1 | oui | testée |
| Marché | `universelles-place-d-armes` | Rare | Bâtiment | 1 | oui | testée |
| Meneur de troupe | `universelles-meneur-de-troupe` | Rare | Pion | 1 | oui | testée |
| Plan de la ville | `universelles-corvee-des-batisseurs` | Rare | Sort | 1 | oui | testée |
| Port des bandits | `renanda-chaudiere-centrale` | Rare | Bâtiment | 1 | oui | testée |
| Porte étendard | `universelles-porte-etendard` | Rare | Pion | 1 | oui | testée |
| Prière ouverte | `universelles-emissaire-des-quatre-cours` | Rare | Sort | 1 | oui | testée |
| Butin de guerre | `universelles-butin-de-guerre` | Épique | Sort | 1 | oui | testée |
| Cœur de la forêt | `filitus-reliquaire-vivant` | Épique | Pion | 1 | oui | testée |
| Conseil de guerre | `universelles-conseil-de-guerre` | Épique | Sort | 1 | oui | testée |
| L'inconnue | `empereur-l-inconnue` | Épique | Empereur | 1 | oui | testée |
| Père Saltim | `universelles-le-connetable` | Épique | Pion | 1 | oui | testée |
| Polythéiste | `renanda-savoir-multiple` | Épique | Sort | 1 | oui | testée |
| Rakrygma - le Pouvoir et l'Impuissance | `empereur-rakrygma-le-pouvoir-et-l-impuissance` | Épique | Empereur | 1 | oui | testée |

## Khim Tay

| Carte | Id | Rareté | Catégorie | Vague | Implémentée | Test |
| --- | --- | --- | --- | --- | --- | --- |
| Aärakis - Le tueur de Dieux | `khim-tay-aarakis-le-tueur-de-dieux` | Commun | Pion | 1 | oui | testée |
| Amrar'Ga - Cité maudite | `khim-tay-la-ou-le-soleil-ne-se-leve-pas` | Commun | Bâtiment | 1 | oui | testée |
| Araignée du Val'Helm | `khim-tay-araignee-du-val-hemu` | Commun | Pion | 1 | oui | testée |
| Archer du Val'Helm | `khim-tay-archer` | Commun | Pion | 1 | oui | testée |
| Bibliothèque interdite | `khim-tay-bibliotheque-interdite` | Commun | Bâtiment | 1 | oui | testée |
| Bourreau | `khim-tay-inquisiteur` | Commun | Pion | 1 | oui | testée |
| Chevaucheur d'araignée | `khim-tay-chevalier` | Commun | Pion | 1 | oui | testée |
| Cité des exilés | `khim-tay-comptoir-des-augures` | Commun | Bâtiment | 1 | oui | testée |
| Dryade maudite | `khim-tay-geolier` | Commun | Pion | 1 | oui | testée |
| Le passage d'Ornuk | `khim-tay-nid-d-araignees` | Commun | Bâtiment | 1 | oui | testée |
| Mage de la Mort | `khim-tay-mage-de-la-mort` | Commun | Pion | 1 | oui | testée |
| Moisson | `khim-tay-presage` | Commun | Sort | 1 | oui | testée |
| Oracle de l'Empire | `khim-tay-oracle-de-l-empire` | Commun | Pion | 1 | oui | testée |
| Oubli | `khim-tay-oubli` | Commun | Sort | 1 | oui | testée |
| Pâturage éternel | `khim-tay-ossuaire` | Commun | Bâtiment | 1 | oui | testée |
| Percepteur de l'empire | `khim-tay-chroniqueur` | Commun | Pion | 1 | oui | testée |
| Piqure de Dirakäs | `hera-rite-de-vigueur` | Commun | Sort | 1 | oui | testée |
| Privation | `khim-tay-silence` | Commun | Sort | 1 | oui | testée |
| Révélation | `khim-tay-revelation` | Commun | Sort | 1 | oui | testée |
| Sœur sombre | `khim-tay-tireur-d-elite` | Commun | Pion | 1 | oui | testée |
| Soldat des cendres | `khim-tay-guerrier` | Commun | Pion | 1 | oui | testée |
| Spectre du Väal | `khim-tay-spectre-du-vaal` | Commun | Pion | 1 | oui | testée |
| Terres des nuits Eternelles.  | `khim-tay-exhumation` | Commun | Sort | 1 | oui | testée |
| Toile | `khim-tay-toile` | Commun | Sort | 1 | oui | testée |
| Tour des corbeaux | `khim-tay-tour` | Commun | Pion | 1 | oui | testée |
| Voile des muettes | `khim-tay-tribut` | Commun | Sort | 1 | oui | testée |
| Voile noire | `khim-tay-mur` | Commun | Pion | 1 | oui | testée |
| Amon Akar | `khim-tay-chevalier-des-ombres` | Rare | Pion | 2 | oui | testée |
| Cité des corbeaux | `khim-tay-archives-de-naa-dry` | Rare | Bâtiment | 2 | oui | testée |
| Cité turquoise | `khim-tay-carrefour-des-destins` | Rare | Bâtiment | 2 | oui | testée |
| Couvée | `khim-tay-couvee` | Rare | Sort | 2 | oui | testée |
| Démolition | `khim-tay-resurrection-noire` | Rare | Sort | 2 | oui | testée |
| Etel Lefeuvre-Lelenya | `khim-tay-mage-des-cendres` | Rare | Pion | 2 | oui | testée |
| Fossoyeur du Val'Naär | `khim-tay-fossoyeur-du-val-naar` | Rare | Pion | 2 | oui | testée |
| Funérailles | `filitus-resurrection` | Rare | Sort | 2 | oui | testée |
| Kal'Go | `khim-tay-douaniere-de-naa-dry` | Rare | Pion | 2 | oui | testée |
| Loup Le Baud | `khim-tay-lame-furtive` | Rare | Pion | 2 | oui | testée |
| Mère pondeuse | `khim-tay-mere-pondeuse` | Rare | Pion | 2 | oui | testée |
| Mort | `khim-tay-grand-tribut` | Rare | Sort | 2 | oui | testée |
| Muraille noire | `khim-tay-observatoire-de-khim-tay` | Rare | Bâtiment | 2 | oui | testée |
| Pris dans la toile | `khim-tay-interdit` | Rare | Sort | 2 | oui | testée |
| Protecteur du Val'Naär | `khim-tay-soldat-reanime` | Rare | Pion | 2 | oui | testée |
| Sirius Brimstone | `khim-tay-colosse-de-l-oracle` | Rare | Pion | 2 | oui | testée |
| Slaviri | `khim-tay-sanctuaire-des-voiles` | Rare | Bâtiment | 2 | oui | testée |
| Tiseuse de toile | `khim-tay-tiseuse-de-toile` | Rare | Pion | 2 | oui | testée |
| Umis Grise | `khim-tay-tisseuse-de-toile` | Rare | Pion | 2 | oui | testée |
| Aktiss Sombr'Hol | `khim-tay-servitrice-de-khim-tay` | Épique | Pion | 3 | oui | testée |
| Amrar'Ga | `khim-tay-vigie-de-l-empire` | Épique | Pion | 3 | oui | testée |
| Anemos | `khim-tay-anemos` | Épique | Pion | 3 | oui | testée |
| Âpreté | `hera-cauchemar` | Épique | Pion | 3 | oui | testée |
| Calamité | `khim-tay-calamite` | Épique | Pion | 3 | oui | testée |
| Crypte de la Cité Éternelle | `khim-tay-pantheon-des-cendres` | Épique | Bâtiment | 3 | oui | testée |
| Dalpha - Enfant de la destruction | `khim-tay-dalpha-enfant-de-la-destruction` | Épique | Pion | 3 | oui | testée |
| Dirakäs - Mère des Araignées | `empereur-dirakas-reine-des-chuchotements-mere-des-araignees` | Épique | Empereur | 3 | oui | testée |
| Éclipse | `khim-tay-eclipse` | Épique | Sort | 3 | oui | testée |
| Huacoàlt - Misère | `hera-amalgame-des-damnes` | Épique | Pion | 3 | oui | testée |
| Khim Tay - la Vie et la Mort | `empereur-khim-tay` | Épique | Empereur | 3 | oui | testée |
| Les trois cœurs d'Animenor | `khim-tay-trone-de-khim-tay` | Épique | Bâtiment | 3 | oui | testée |
| Lila - l'enfant perdue | `khim-tay-lila-l-enfant-perdue` | Épique | Pion | 3 | oui | testée |
| Meaver'Sal | `khim-tay-meaver-sal` | Épique | Pion | 3 | oui | testée |
| Naäs - Gardienne de la Lune | `empereur-naas-gardienne-de-la-lune` | Épique | Empereur | 3 | oui | testée |
| Œil de Khim Tay | `khim-tay-grand-oubli` | Épique | Sort | 3 | oui | testée |
| Possession | `khim-tay-pacte-des-trois` | Épique | Sort | 3 | oui | testée |
| Saa Vie - Roi des Immortelles  | `khim-tay-saa-vie` | Épique | Pion | 3 | oui | testée |
| Sarar | `khim-tay-sarar` | Épique | Pion | 3 | oui | testée |
| Vérité | `khim-tay-verite-nue` | Épique | Sort | 3 | oui | testée |
| Zarenror'Rith | `khim-tay-zarenror-rith` | Épique | Pion | 3 | oui | testée |

## Héra

| Carte | Id | Rareté | Catégorie | Vague | Implémentée | Test |
| --- | --- | --- | --- | --- | --- | --- |
| Autel du sacrifice | `hera-autel-du-sacrifice` | Commun | Bâtiment | 1 | oui | testée |
| Champ pestiféré | `hera-champ-pestifere` | Commun | Bâtiment | 1 | oui | testée |
| Charnier | `hera-charnier` | Commun | Sort | 1 | oui | testée |
| Élixir de corruption | `hera-elixir-de-corruption` | Commun | Sort | 1 | oui | testée |
| Fidèle d'Héra | `hera-archer` | Commun | Pion | 1 | oui | testée |
| Fosse aux cadavres | `hera-fosse-aux-cadavres` | Commun | Bâtiment | 1 | oui | testée |
| Kysös | `hera-kysos` | Commun | Pion | 1 | oui | testée |
| Maladie vivante | `hera-arpenteur-de-la-fange` | Commun | Pion | 1 | oui | testée |
| Mur de ronces | `hera-mur` | Commun | Pion | 1 | oui | testée |
| Offrande sanglante | `hera-offrande-sanglante` | Commun | Sort | 1 | oui | testée |
| Pandémie | `hera-fievre` | Commun | Sort | 1 | oui | testée |
| Pluie de Sang | `hera-pluie-de-sang` | Commun | Bâtiment | 1 | oui | testée |
| Prêcheur de Za'lelelele  | `hera-chevalier` | Commun | Pion | 1 | oui | testée |
| Prêtre Rouge | `hera-mage-de-sang` | Commun | Pion | 1 | oui | testée |
| Renfort Zal'Dry | `hera-maree-de-goules` | Commun | Sort | 1 | oui | testée |
| Répandeur de peste | `hera-repandeur-de-peste` | Commun | Pion | 1 | oui | testée |
| Sac de chair | `hera-chair-recousue` | Commun | Pion | 1 | oui | testée |
| Saignée | `hera-saignee` | Commun | Sort | 1 | oui | testée |
| Sangsue Géante | `hera-sangsue-geante` | Commun | Pion | 1 | oui | testée |
| Terreur | `hera-chapelle-des-goules` | Commun | Bâtiment | 1 | oui | testée |
| Tortionnaire  | `hera-mage-de-sang-2` | Commun | Pion | 1 | oui | testée |
| Tour rouge | `hera-tour` | Commun | Pion | 1 | oui | testée |
| Vampire des Béants | `hera-vampire-des-beants` | Commun | Pion | 1 | oui | testée |
| Zal'Dry corrompu | `hera-guerrier` | Commun | Pion | 1 | oui | testée |
| Amélia Rasdera | `hera-flagellant` | Rare | Pion | 2 | oui | testée |
| Assassin rouge | `hera-assassin-rouge` | Rare | Pion | 2 | oui | testée |
| Baiser d'Héra | `hera-baiser-d-hera` | Rare | Sort | 2 | oui | testée |
| Bel'Gu - le Fidèle | `hera-augure-des-charognes` | Rare | Pion | 2 | oui | testée |
| Bénédiction Zal'Dry | `khim-tay-effacement` | Rare | Sort | 2 | oui | testée |
| Bête d'Hépo | `hera-molosse-pestilent` | Rare | Pion | 2 | oui | testée |
| Cité Rouge | `hera-scriptorium-pestifere` | Rare | Bâtiment | 2 | oui | testée |
| Clonage | `hera-resurrection-impie` | Rare | Sort | 2 | oui | testée |
| Fléau des rois | `hera-fleau-des-rois` | Rare | Sort | 2 | oui | testée |
| Framansia | `hera-hospice-des-lepreux` | Rare | Bâtiment | 2 | oui | testée |
| L'ère d'Héra | `hera-edit-d-hera` | Rare | Sort | 2 | oui | testée |
| Le fléau - Maladie vivante | `hera-enfant-de-la-fange` | Rare | Pion | 2 | oui | testée |
| Marionnettes de chair | `hera-marionnettes-de-chair` | Rare | Sort | 2 | oui | testée |
| Portail de Morgul | `hera-puits-des-engeances` | Rare | Bâtiment | 2 | oui | testée |
| Porteur d'Hépo | `hera-porteur-d-hepo` | Rare | Pion | 2 | oui | testée |
| Recousue | `hera-revenant` | Rare | Pion | 2 | oui | testée |
| SangRoyal | `filitus-sanatorium-des-fievres` | Rare | Bâtiment | 2 | oui | testée |
| Scarification | `hera-peste-noire` | Rare | Sort | 2 | oui | testée |
| Ymrid - Premier Huvry'Or | `renanda-scaphandrier` | Rare | Pion | 2 | oui | testée |
| Z'bela - le Traître | `hera-ba-hal-traitre-zal-dry` | Rare | Pion | 2 | oui | testée |
| Adlmarad - la Domination | `hera-adlmarad-la-domination` | Épique | Pion | 3 | oui | testée |
| Cité de Sang | `hera-gibet-des-rois` | Épique | Bâtiment | 3 | oui | testée |
| Colonisation | `hera-echange-des-ames` | Épique | Sort | 3 | oui | testée |
| Deonna - l'Équilibre et le Chaos | `empereur-deonna-l-equilibre-et-le-chaos` | Épique | Empereur | 3 | oui | testée |
| Destruction | `hera-unathamas` | Épique | Pion | 3 | oui | testée |
| Éveil des pierres | `hera-eveil-des-pierres` | Épique | Sort | 3 | oui | testée |
| Grande peste | `hera-grande-peste` | Épique | Sort | 3 | oui | testée |
| Hastur - la Perpétuation et l'Extinction | `empereur-hastur-la-perpetuation-l-extinction` | Épique | Empereur | 3 | oui | testée |
| Héra - la Jouissance et la Souffrance | `empereur-hera` | Épique | Empereur | 3 | oui | testée |
| Lisvall'Ba - la peste vivante | `hera-lisvall-ba-la-peste-vivante` | Épique | Pion | 3 | oui | testée |
| Lune rouge | `hera-cathedrale-d-hera` | Épique | Bâtiment | 3 | oui | testée |
| Mirenred - l'Opportunité | `hera-mirenred-l-opportunite` | Épique | Pion | 3 | oui | testée |
| Rayta - Alpha Iondes | `hera-la-bete-de-la-lande` | Épique | Pion | 3 | oui | testée |
| Rosariel - l'enfant maudit | `khim-tay-za-lelelele` | Épique | Pion | 3 | oui | testée |
| Sang | `hera-pacte-de-sang` | Épique | Sort | 3 | oui | testée |
| Umsurg - la Contagion | `hera-elu-d-hera` | Épique | Pion | 3 | oui | testée |
| Usurpation | `hera-usurpation` | Épique | Sort | 3 | oui | testée |
| Za'Lelelele | `hera-rosariel-mere-des-goules` | Épique | Pion | 3 | oui | testée |
| Zajaex'us | `hera-zajaex-us` | Épique | Pion | 3 | oui | testée |

## Filitus

| Carte | Id | Rareté | Catégorie | Vague | Implémentée | Test |
| --- | --- | --- | --- | --- | --- | --- |
| Arfia | `filitus-hospice-de-filitus` | Commun | Bâtiment | 1 | oui | testée |
| Armure lourde | `filitus-sceau-de-garde` | Commun | Sort | 1 | oui | testée |
| Bouclier | `filitus-benediction` | Commun | Sort | 1 | oui | testée |
| Dryade | `filitus-chevalier` | Commun | Pion | 1 | oui | testée |
| Flèche de la forêt   | `filitus-archer` | Commun | Pion | 1 | oui | testée |
| Forêt | `filitus-priere-de-guerison` | Commun | Sort | 1 | oui | testée |
| Golem de pierre | `filitus-golem-de-pierre-2` | Commun | Pion | 1 | oui | testée |
| Grâce collective | `filitus-grace-collective` | Commun | Sort | 1 | oui | testée |
| Honneur | `filitus-forge-sacree` | Commun | Bâtiment | 1 | oui | testée |
| Ionde des jungles | `filitus-frere-soigneur` | Commun | Pion | 1 | oui | testée |
| L'ensorceleuse | `filitus-l-ensorceleuse` | Commun | Pion | 1 | oui | testée |
| Mage de la terre | `filitus-porte-etendard` | Commun | Pion | 1 | oui | testée |
| Nouveau Huvry'Or | `filitus-medecin-de-peste` | Commun | Pion | 1 | oui | testée |
| Paladin de lumière | `filitus-golem-de-pierre` | Commun | Pion | 1 | oui | testée |
| Porte verte | `filitus-rempart` | Commun | Pion | 1 | oui | testée |
| Pousse de Golem | `filitus-pousse-du-premiere-arbre` | Commun | Pion | 1 | oui | testée |
| Racine vivante | `filitus-baliste` | Commun | Pion | 1 | oui | testée |
| Reconstruction | `filitus-reconstruction` | Commun | Sort | 1 | oui | testée |
| Rituel interdit | `filitus-vu-de-silence` | Commun | Sort | 1 | oui | testée |
| Soldat Haut-Homme | `filitus-guerrier` | Commun | Pion | 1 | oui | testée |
| Sorcière Cir'Hoi | `filitus-sorciere-cir-hoi` | Commun | Pion | 1 | oui | testée |
| Sorcière Yül | `filitus-sorciere-du-dieu-sans-nom` | Commun | Pion | 1 | oui | testée |
| Staria | `filitus-jardin-du-cloitre` | Commun | Bâtiment | 1 | oui | testée |
| Temple des Neuf | `filitus-puits-benit` | Commun | Bâtiment | 1 | oui | testée |
| Trésor | `filitus-moisson` | Commun | Sort | 1 | oui | testée |
| Tribut interdite | `filitus-maitre-d-armes` | Commun | Pion | 1 | oui | testée |
| Vallée des pardonnées | `filitus-valee-des-pardonnees` | Commun | Bâtiment | 1 | oui | testée |
| Veille sacrée | `filitus-veille-sacree` | Commun | Sort | 1 | oui | testée |
| Capitaine Kraes Miakrevi | `filitus-colosse-aux-chaines` | Rare | Pion | 2 | oui | testée |
| Cernutolt | `filitus-cernutolt` | Rare | Pion | 2 | oui | testée |
| Colette du bois | `filitus-compagnon-d-airain` | Rare | Pion | 2 | oui | testée |
| Enraciné | `filitus-egide` | Rare | Sort | 2 | oui | testée |
| Erik De Fontaine | `filitus-percepteur-de-la-dime` | Rare | Pion | 2 | oui | testée |
| Fôrêt enchanté | `filitus-foret-enchante` | Rare | Bâtiment | 2 | oui | testée |
| Grâce - la Sacrifiée | `filitus-martyr` | Rare | Pion | 2 | oui | testée |
| Jathot - le Libérateur | `khim-tay-premiere-epee-de-naa-dry` | Rare | Pion | 2 | oui | testée |
| L'ère de Filitus | `filitus-paix-de-filitus` | Rare | Sort | 2 | oui | testée |
| Mer des Hommes | `filitus-archives-du-cloitre` | Rare | Bâtiment | 2 | oui | testée |
| Moxya des larmes | `filitus-titan-d-airain` | Rare | Pion | 2 | oui | testée |
| Muraille | `filitus-muraille` | Rare | Pion | 2 | oui | testée |
| Plaine de la Victoire | `hera-ossuaire-d-hera` | Rare | Bâtiment | 2 | oui | testée |
| Premier Arbre | `filitus-bosquet-sacre` | Rare | Bâtiment | 2 | oui | testée |
| Repli ordonné | `filitus-repli-ordonne` | Rare | Sort | 2 | oui | testée |
| Sœur des feuilles | `filitus-soeur-des-feuilles` | Rare | Pion | 2 | oui | testée |
| Tehual - Messager des dieux | `filitus-abbesse-de-filitus` | Rare | Pion | 2 | oui | testée |
| Trêve | `filitus-treve-sacree` | Rare | Sort | 2 | oui | testée |
| Agiastiada | `filitus-citadelle-de-filitus` | Épique | Bâtiment | 3 | oui | testée |
| Ahvaïn | `filitus-paladin-de-l-aube` | Épique | Pion | 3 | oui | testée |
| Eraserias - Créateur de monde | `empereur-eraserias-createur-de-monde` | Épique | Empereur | 3 | oui | testée |
| Filitu'Hoi | `filitus-soleil-des-cloitres` | Épique | Bâtiment | 3 | oui | testée |
| Filitus - Vie Éternelle | `empereur-filitus-vie-eternelle` | Épique | Empereur | 3 | oui | testée |
| Hyndarr - Reine des montagnes | `filitus-l-elue` | Épique | Pion | 3 | oui | testée |
| Iflöris - Reine des fleurs | `filitus-ifloris-reine-des-fleurs` | Épique | Pion | 3 | oui | testée |
| L'épée Vie | `filitus-couronne-d-airain` | Épique | Sort | 3 | oui | testée |
| L'Humanité | `filitus-tour-de-siege` | Épique | Pion | 3 | oui | testée |
| Marche de la forêt | `filitus-marche-de-la-foret` | Épique | Sort | 3 | oui | testée |
| Mazmur - la Paix et la Guerre | `empereur-mazmur-la-paix-et-la-guerre` | Épique | Empereur | 3 | oui | testée |
| Mélène - Mère des Natures | `filitus-hal-go-le-batisseur` | Épique | Pion | 3 | oui | testée |
| Œil de Filitus | `filitus-perfection` | Épique | Sort | 3 | oui | testée |
| Prolifération | `filitus-sanctuaire-inviolable` | Épique | Sort | 3 | oui | testée |
| Rodrygue IV - Roi des hommes | `filitus-le-moissonneur-d-airain` | Épique | Pion | 3 | oui | testée |
| Souffle de vie | `filitus-concile-des-trois` | Épique | Sort | 3 | oui | testée |

## Renanda

| Carte | Id | Rareté | Catégorie | Vague | Implémentée | Test |
| --- | --- | --- | --- | --- | --- | --- |
| Aileron du Léviathan | `renanda-bombe-vivante` | Commun | Pion | 1 | oui | testée |
| Arquebusier de la Baie | `renanda-archer` | Commun | Pion | 1 | oui | testée |
| Assassin Nash | `renanda-assassin-hesh-lir` | Commun | Pion | 1 | oui | testée |
| Bateau pirate | `renanda-batterie-cotiere` | Commun | Bâtiment | 1 | oui | testée |
| Bombe | `renanda-bombe` | Commun | Sort | 1 | oui | testée |
| Chaîne d'ancre | `renanda-chaine-d-ancre` | Commun | Sort | 1 | oui | testée |
| Citadelle des Nuages | `renanda-chantier-naval` | Commun | Bâtiment | 1 | oui | testée |
| Contrebandière | `renanda-contrebandiere` | Commun | Pion | 1 | oui | testée |
| Danseuse de l'écume | `renanda-danseuse-mecanique` | Commun | Pion | 1 | oui | testée |
| Décharge | `renanda-baril-de-peste` | Commun | Sort | 1 | oui | testée |
| Dynamite | `renanda-dynamite` | Commun | Sort | 1 | oui | testée |
| Echo des abysses | `renanda-prototype-n-14` | Commun | Pion | 1 | oui | testée |
| Filia Arfirus | `renanda-oracle-mecanique` | Commun | Pion | 1 | oui | testée |
| Homme de science | `renanda-homme-de-science` | Commun | Pion | 1 | oui | testée |
| Jet de vapeur | `renanda-jet-de-vapeur` | Commun | Sort | 1 | oui | testée |
| Méduse de Nash | `renanda-mecanicienne-de-bord` | Commun | Pion | 1 | oui | testée |
| Mer des naufragés | `renanda-treuil-du-port` | Commun | Bâtiment | 1 | oui | testée |
| Océan Nash | `renanda-baie-des-epices` | Commun | Bâtiment | 1 | oui | testée |
| Pirate de la Baie | `renanda-chevalier` | Commun | Pion | 1 | oui | testée |
| Poi | `renanda-arsenal-du-port` | Commun | Bâtiment | 1 | oui | testée |
| Sans Honneur | `renanda-guerrier` | Commun | Pion | 1 | oui | testée |
| Sirène de Nash | `renanda-grappin` | Commun | Pion | 1 | oui | testée |
| Téléphérique | `renanda-telepherique` | Commun | Sort | 1 | oui | testée |
| Tentacules du Kraken | `renanda-tamponneuse` | Commun | Pion | 1 | oui | testée |
| Tour à vapeur | `renanda-tour-a-vapeur` | Commun | Pion | 1 | oui | testée |
| Tour de passe-passe | `khim-tay-fil-du-destin` | Commun | Sort | 1 | oui | testée |
| Arme à feu | `renanda-poudre-noire` | Rare | Sort | 2 | oui | testée |
| Baie des confédérés | `renanda-salle-des-machines` | Rare | Bâtiment | 2 | oui | testée |
| Champ de mines | `renanda-champ-de-mines` | Rare | Sort | 2 | oui | testée |
| Errol | `renanda-saboteuse` | Rare | Pion | 2 | oui | testée |
| Explosif | `renanda-dereglement` | Rare | Sort | 2 | oui | testée |
| Harnais volant | `renanda-harnais-volant` | Rare | Sort | 2 | oui | testée |
| Inversement | `renanda-abordage` | Rare | Sort | 2 | oui | testée |
| Le Sinathesïa | `renanda-ferrailleur` | Rare | Pion | 2 | oui | testée |
| Mer des sirènes | `renanda-phare-des-naufrageurs` | Rare | Bâtiment | 2 | oui | testée |
| Moine Maïk | `hera-traqueur-de-la-meute` | Rare | Pion | 2 | oui | testée |
| Nouveau départ | `renanda-rail` | Rare | Sort | 2 | oui | testée |
| Port des aventuriers | `renanda-port-franc` | Rare | Bâtiment | 2 | oui | testée |
| Qhaaris - L'harmonie | `renanda-ingenieur-en-chef` | Rare | Pion | 2 | oui | testée |
| Repêchage | `renanda-repechage` | Rare | Sort | 2 | oui | testée |
| Sieg Korvin | `renanda-navigatrice-des-brumes` | Rare | Pion | 2 | oui | testée |
| Silence | `renanda-cale-des-pestiferes` | Rare | Bâtiment | 2 | oui | testée |
| Surchauffe | `renanda-surchauffe` | Rare | Sort | 2 | oui | testée |
| Vasile Davorin | `renanda-cavalier-mutagene` | Rare | Pion | 2 | oui | testée |
| Zam Man - l'Hypocrisie | `renanda-grenouille-mecanique` | Rare | Pion | 2 | oui | testée |
| Abordage | `renanda-abordage-2` | Épique | Sort | 3 | oui | testée |
| Désespoir | `renanda-errol-capitaine-du-leviathan` | Épique | Pion | 3 | oui | testée |
| Grande marée | `renanda-grande-maree` | Épique | Sort | 3 | oui | testée |
| Hodora | `renanda-docks-avances` | Épique | Bâtiment | 3 | oui | testée |
| La Bourde | `renanda-horloge-du-monde` | Épique | Bâtiment | 3 | oui | testée |
| Leopold De Ponce | `renanda-ecureuil-mecanique` | Épique | Pion | 3 | oui | testée |
| Longue vue | `renanda-bordee` | Épique | Sort | 3 | oui | testée |
| Meerymah - Tueuse de dieu | `renanda-meerymah-tueuse-de-dieu` | Épique | Pion | 3 | oui | testée |
| Neona Raxh | `renanda-desespoir` | Épique | Pion | 3 | oui | testée |
| Ödos - Père des titans | `renanda-leviathan-d-acier` | Épique | Pion | 3 | oui | testée |
| Renanda - Reine des Profondeurs | `empereur-renanda-reine-des-profondeurs` | Épique | Empereur | 3 | oui | testée |
| Rotas Qhat | `renanda-rotas-qhat` | Épique | Pion | 3 | oui | testée |
| Saälafaiïl - la Chance et le Contrôle | `empereur-saalafaiil-la-chance-et-le-controle` | Épique | Empereur | 3 | oui | testée |
| Siphon des abysses | `renanda-archiviste-chrono` | Épique | Pion | 3 | oui | testée |
| Tenue Maïk | `renanda-rouage-sacre` | Épique | Sort | 3 | oui | testée |
| Vizius - Dieu Serpent | `renanda-vizius-dieu-serpent` | Épique | Pion | 3 | oui | testée |
| Zemo - le Silence et la Musique | `empereur-zemo-le-silence-ou-la-musique` | Épique | Empereur | 3 | oui | testée |

## Récompenses (obtenues par une quête)

| Carte | Id | Rareté | Catégorie | Vague | Implémentée | Test |
| --- | --- | --- | --- | --- | --- | --- |
| Eraserias - Destructeur de planète | `recompense-eraserias-destructeur-de-planete` | Épique | Pion | — | oui | testée |
| Isunis - La Darpha perdue | `recompense-isunis-la-darpha-perdue` | Épique | Sort | — | oui | testée |
| La compagnie de la Rose Ardente | `recompense-la-compagnie-de-la-rose-ardente` | Épique | Sort | — | oui | testée |
