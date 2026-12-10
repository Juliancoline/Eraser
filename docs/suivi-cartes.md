# Suivi des cartes (étape 4)

Produit par `node outils/suivi-cartes.ts --rapport` : ne pas modifier à la main.

- **Implémentée** : toutes les briques et tous les déclencheurs de sa traduction existent dans le moteur.
- **Testée** : un test de `tests/cartes/` vérifie son effet. « Test en attente » : le test existe mais est marqué `todo` ou `skip` (effet à corriger).
- Toutes les cartes passent en plus le test de fumée (`tests/fumee.test.ts`) : jouées dans une position chargée, sans erreur du moteur.

| | Cartes | Implémentées | Testées | Test en attente |
| --- | --- | --- | --- | --- |
| Vague 1 | 108 | 108 | 108 | 0 |
| Vague 2 | 64 | 59 | 0 | 0 |
| Vague 3 | 52 | 36 | 0 | 0 |
| Total | 224 | 203 | 108 | 0 |

## Universelles

| Carte | Id | Rareté | Catégorie | Vague | Implémentée | Test |
| --- | --- | --- | --- | --- | --- | --- |
| Avant-poste | `universelles-avant-poste` | Commun | Pion | 1 | oui | testée |
| Bandages de campagne | `universelles-bandages-de-campagne` | Commun | Sort | 1 | oui | testée |
| Caserne | `universelles-caserne` | Commun | Bâtiment | 1 | oui | testée |
| Catapulte | `universelles-catapulte` | Commun | Pion | 1 | oui | testée |
| Garde du corps | `universelles-garde-du-corps` | Commun | Pion | 1 | oui | testée |
| Marché aux armes | `universelles-marche-aux-armes` | Commun | Bâtiment | 1 | oui | testée |
| Mercenaire | `universelles-mercenaire` | Commun | Pion | 1 | oui | testée |
| Assassin royal | `universelles-assassin-royal` | Rare | Pion | 1 | oui | testée |
| Bélier de siège | `universelles-belier-de-siege` | Rare | Pion | 1 | oui | testée |
| Butin de guerre | `universelles-butin-de-guerre` | Rare | Sort | 1 | oui | testée |
| Corvée des bâtisseurs | `universelles-corvee-des-batisseurs` | Rare | Sort | 1 | oui | testée |
| Émissaire des quatre cours | `universelles-emissaire-des-quatre-cours` | Rare | Pion | 1 | oui | testée |
| Place d'armes | `universelles-place-d-armes` | Rare | Bâtiment | 1 | oui | testée |
| Tribut des quatre royaumes | `universelles-tribut-des-quatre-royaumes` | Rare | Sort | 1 | oui | testée |
| Conseil de guerre | `universelles-conseil-de-guerre` | Épique | Sort | 1 | oui | testée |
| Le Connétable | `universelles-le-connetable` | Épique | Pion | 1 | oui | testée |

## Khim Tay

| Carte | Id | Rareté | Catégorie | Vague | Implémentée | Test |
| --- | --- | --- | --- | --- | --- | --- |
| Archer | `khim-tay-archer` | Commun | Pion | 1 | oui | testée |
| Bibliothèque interdite | `khim-tay-bibliotheque-interdite` | Commun | Bâtiment | 1 | oui | testée |
| Chevalier | `khim-tay-chevalier` | Commun | Pion | 1 | oui | testée |
| Chroniqueur | `khim-tay-chroniqueur` | Commun | Pion | 1 | oui | testée |
| Comptoir des augures | `khim-tay-comptoir-des-augures` | Commun | Bâtiment | 1 | oui | testée |
| Exhumation | `khim-tay-exhumation` | Commun | Sort | 1 | oui | testée |
| Fil du destin | `khim-tay-fil-du-destin` | Commun | Sort | 1 | oui | testée |
| Geôlier | `khim-tay-geolier` | Commun | Pion | 1 | oui | testée |
| Guerrier | `khim-tay-guerrier` | Commun | Pion | 1 | oui | testée |
| Inquisiteur | `khim-tay-inquisiteur` | Commun | Pion | 1 | oui | testée |
| Mage de la Mort | `khim-tay-mage-de-la-mort` | Commun | Pion | 1 | oui | testée |
| Mur | `khim-tay-mur` | Commun | Pion | 1 | oui | testée |
| Nid d'araignées | `khim-tay-nid-d-araignees` | Commun | Bâtiment | 1 | oui | testée |
| Oracle de l'Empire | `khim-tay-oracle-de-l-empire` | Commun | Pion | 1 | oui | testée |
| Ossuaire | `khim-tay-ossuaire` | Commun | Bâtiment | 1 | oui | testée |
| Oubli | `khim-tay-oubli` | Commun | Sort | 1 | oui | testée |
| Présage | `khim-tay-presage` | Commun | Sort | 1 | oui | testée |
| Révélation | `khim-tay-revelation` | Commun | Sort | 1 | oui | testée |
| Silence | `khim-tay-silence` | Commun | Sort | 1 | oui | testée |
| Temple de Khim Tay | `khim-tay-temple-de-khim-tay` | Commun | Bâtiment | 1 | oui | testée |
| Toile | `khim-tay-toile` | Commun | Sort | 1 | oui | testée |
| Tour | `khim-tay-tour` | Commun | Pion | 1 | oui | testée |
| Tribut | `khim-tay-tribut` | Commun | Sort | 1 | oui | testée |
| Archives de Naä Dry | `khim-tay-archives-de-naa-dry` | Rare | Bâtiment | 2 | oui | non testée |
| Carrefour des destins | `khim-tay-carrefour-des-destins` | Rare | Bâtiment | 2 | oui | non testée |
| Chevalier des ombres | `khim-tay-chevalier-des-ombres` | Rare | Pion | 2 | oui | non testée |
| Colosse de l'Oracle | `khim-tay-colosse-de-l-oracle` | Rare | Pion | 2 | oui | non testée |
| Couvée | `khim-tay-couvee` | Rare | Sort | 2 | oui | non testée |
| Douanière de Naä Dry | `khim-tay-douaniere-de-naa-dry` | Rare | Pion | 2 | oui | non testée |
| Effacement | `khim-tay-effacement` | Rare | Sort | 2 | oui | non testée |
| Grand tribut | `khim-tay-grand-tribut` | Rare | Sort | 2 | oui | non testée |
| Interdit | `khim-tay-interdit` | Rare | Sort | 2 | oui | non testée |
| Lame furtive | `khim-tay-lame-furtive` | Rare | Pion | 2 | oui | non testée |
| Mage des cendres | `khim-tay-mage-des-cendres` | Rare | Pion | 2 | oui | non testée |
| Observatoire de Khim Tay | `khim-tay-observatoire-de-khim-tay` | Rare | Bâtiment | 2 | oui | non testée |
| Première épée de Naä Dry | `khim-tay-premiere-epee-de-naa-dry` | Rare | Pion | 2 | oui | non testée |
| Résurrection noire | `khim-tay-resurrection-noire` | Rare | Sort | 2 | non (invoquer_du_cimetiere) | non testée |
| Sanctuaire des voiles | `khim-tay-sanctuaire-des-voiles` | Rare | Bâtiment | 2 | oui | non testée |
| Tisseuse de toile | `khim-tay-tisseuse-de-toile` | Rare | Pion | 2 | oui | non testée |
| Dalpha, enfant de la destruction | `khim-tay-dalpha-enfant-de-la-destruction` | Épique | Pion | 3 | oui | non testée |
| Éclipse | `khim-tay-eclipse` | Épique | Sort | 3 | oui | non testée |
| Grand oubli | `khim-tay-grand-oubli` | Épique | Sort | 3 | oui | non testée |
| Lila, l'enfant perdue | `khim-tay-lila-l-enfant-perdue` | Épique | Pion | 3 | oui | non testée |
| Pacte des trois | `khim-tay-pacte-des-trois` | Épique | Sort | 3 | oui | non testée |
| Panthéon des cendres | `khim-tay-pantheon-des-cendres` | Épique | Bâtiment | 3 | non (invoquer_du_cimetiere) | non testée |
| Saa Vie | `khim-tay-saa-vie` | Épique | Pion | 3 | oui | non testée |
| Sarar | `khim-tay-sarar` | Épique | Pion | 3 | oui | non testée |
| Servitrice de Khim Tay | `khim-tay-servitrice-de-khim-tay` | Épique | Pion | 3 | non (copier_capacites) | non testée |
| Trône de Khim Tay | `khim-tay-trone-de-khim-tay` | Épique | Bâtiment | 3 | oui | non testée |
| Vérité nue | `khim-tay-verite-nue` | Épique | Sort | 3 | non (reveler_empereur) | non testée |
| Vigie de l'Empire | `khim-tay-vigie-de-l-empire` | Épique | Pion | 3 | non (special) | non testée |
| Za'Lelelele | `khim-tay-za-lelelele` | Épique | Pion | 3 | non (immunite) | non testée |

## Héra

| Carte | Id | Rareté | Catégorie | Vague | Implémentée | Test |
| --- | --- | --- | --- | --- | --- | --- |
| Archer | `hera-archer` | Commun | Pion | 1 | oui | testée |
| Arpenteur de la fange | `hera-arpenteur-de-la-fange` | Commun | Pion | 1 | oui | testée |
| Assassin rouge | `hera-assassin-rouge` | Commun | Pion | 1 | oui | testée |
| Autel du sacrifice | `hera-autel-du-sacrifice` | Commun | Bâtiment | 1 | oui | testée |
| Chair recousue | `hera-chair-recousue` | Commun | Pion | 1 | oui | testée |
| Champ pestiféré | `hera-champ-pestifere` | Commun | Bâtiment | 1 | oui | testée |
| Chapelle des goules | `hera-chapelle-des-goules` | Commun | Bâtiment | 1 | oui | testée |
| Charnier | `hera-charnier` | Commun | Sort | 1 | oui | testée |
| Chevalier | `hera-chevalier` | Commun | Pion | 1 | oui | testée |
| Cuves de sang | `hera-cuves-de-sang` | Commun | Bâtiment | 1 | oui | testée |
| Édit d'Héra | `hera-edit-d-hera` | Commun | Sort | 1 | oui | testée |
| Élixir de corruption | `hera-elixir-de-corruption` | Commun | Sort | 1 | oui | testée |
| Fièvre | `hera-fievre` | Commun | Sort | 1 | oui | testée |
| Fosse aux cadavres | `hera-fosse-aux-cadavres` | Commun | Bâtiment | 1 | oui | testée |
| Guerrier | `hera-guerrier` | Commun | Pion | 1 | oui | testée |
| Mage de sang | `hera-mage-de-sang` | Commun | Pion | 1 | oui | testée |
| Marée de goules | `hera-maree-de-goules` | Commun | Sort | 1 | oui | testée |
| Mur | `hera-mur` | Commun | Pion | 1 | oui | testée |
| Offrande sanglante | `hera-offrande-sanglante` | Commun | Sort | 1 | oui | testée |
| Répandeur de peste | `hera-repandeur-de-peste` | Commun | Pion | 1 | oui | testée |
| Rite de vigueur | `hera-rite-de-vigueur` | Commun | Sort | 1 | oui | testée |
| Saignée | `hera-saignee` | Commun | Sort | 1 | oui | testée |
| Tour | `hera-tour` | Commun | Pion | 1 | oui | testée |
| Augure des charognes | `hera-augure-des-charognes` | Rare | Pion | 2 | oui | non testée |
| Enfant de la fange | `hera-enfant-de-la-fange` | Rare | Pion | 2 | oui | non testée |
| Flagellant | `hera-flagellant` | Rare | Pion | 2 | oui | non testée |
| Fléau des rois | `hera-fleau-des-rois` | Rare | Sort | 2 | oui | non testée |
| Hospice des lépreux | `hera-hospice-des-lepreux` | Rare | Bâtiment | 2 | oui | non testée |
| Marionnettes de chair | `hera-marionnettes-de-chair` | Rare | Sort | 2 | non (special) | non testée |
| Molosse pestilent | `hera-molosse-pestilent` | Rare | Pion | 2 | oui | non testée |
| Ossuaire d'Héra | `hera-ossuaire-d-hera` | Rare | Bâtiment | 2 | oui | non testée |
| Pacte de sang | `hera-pacte-de-sang` | Rare | Sort | 2 | oui | non testée |
| Peste noire | `hera-peste-noire` | Rare | Sort | 2 | oui | non testée |
| Porteur d'hépo | `hera-porteur-d-hepo` | Rare | Pion | 2 | oui | non testée |
| Puits des engeances | `hera-puits-des-engeances` | Rare | Bâtiment | 2 | oui | non testée |
| Résurrection impie | `hera-resurrection-impie` | Rare | Sort | 2 | oui | non testée |
| Revenant | `hera-revenant` | Rare | Pion | 2 | oui | non testée |
| Scriptorium pestiféré | `hera-scriptorium-pestifere` | Rare | Bâtiment | 2 | oui | non testée |
| Traqueur de la meute | `hera-traqueur-de-la-meute` | Rare | Pion | 2 | oui | non testée |
| Amalgame des damnés | `hera-amalgame-des-damnes` | Épique | Pion | 3 | oui | non testée |
| Cathédrale d'Héra | `hera-cathedrale-d-hera` | Épique | Bâtiment | 3 | oui | non testée |
| Cauchemar | `hera-cauchemar` | Épique | Pion | 3 | oui | non testée |
| Échange des âmes | `hera-echange-des-ames` | Épique | Sort | 3 | non (special) | non testée |
| Élu d'Héra | `hera-elu-d-hera` | Épique | Pion | 3 | oui | non testée |
| Éveil des pierres | `hera-eveil-des-pierres` | Épique | Sort | 3 | non (special) | non testée |
| Gibet des rois | `hera-gibet-des-rois` | Épique | Bâtiment | 3 | oui | non testée |
| Grande peste | `hera-grande-peste` | Épique | Sort | 3 | oui | non testée |
| La Bête de la lande | `hera-la-bete-de-la-lande` | Épique | Pion | 3 | oui | non testée |
| Lisvall'Ba, la peste vivante | `hera-lisvall-ba-la-peste-vivante` | Épique | Pion | 3 | oui | non testée |
| Rosariel, mère des goules | `hera-rosariel-mere-des-goules` | Épique | Pion | 3 | oui | non testée |
| Usurpation | `hera-usurpation` | Épique | Sort | 3 | non (special) | non testée |
| Zajaex'us | `hera-zajaex-us` | Épique | Pion | 3 | oui | non testée |

## Filitus

| Carte | Id | Rareté | Catégorie | Vague | Implémentée | Test |
| --- | --- | --- | --- | --- | --- | --- |
| Archer | `filitus-archer` | Commun | Pion | 1 | oui | testée |
| Baliste | `filitus-baliste` | Commun | Pion | 1 | oui | testée |
| Bénédiction | `filitus-benediction` | Commun | Sort | 1 | oui | testée |
| Chevalier | `filitus-chevalier` | Commun | Pion | 1 | oui | testée |
| Forge sacrée | `filitus-forge-sacree` | Commun | Bâtiment | 1 | oui | testée |
| Frère soigneur | `filitus-frere-soigneur` | Commun | Pion | 1 | oui | testée |
| Golem de pierre | `filitus-golem-de-pierre` | Commun | Pion | 1 | oui | testée |
| Grâce collective | `filitus-grace-collective` | Commun | Sort | 1 | oui | testée |
| Guerrier | `filitus-guerrier` | Commun | Pion | 1 | oui | testée |
| Hospice de Filitus | `filitus-hospice-de-filitus` | Commun | Bâtiment | 1 | oui | testée |
| Jardin du cloître | `filitus-jardin-du-cloitre` | Commun | Bâtiment | 1 | oui | testée |
| Maître d'armes | `filitus-maitre-d-armes` | Commun | Pion | 1 | oui | testée |
| Médecin de peste | `filitus-medecin-de-peste` | Commun | Pion | 1 | oui | testée |
| Moisson | `filitus-moisson` | Commun | Sort | 1 | oui | testée |
| Paix de Filitus | `filitus-paix-de-filitus` | Commun | Sort | 1 | oui | testée |
| Porte-étendard | `filitus-porte-etendard` | Commun | Pion | 1 | oui | testée |
| Prière de guérison | `filitus-priere-de-guerison` | Commun | Sort | 1 | oui | testée |
| Puits bénit | `filitus-puits-benit` | Commun | Bâtiment | 1 | oui | testée |
| Rempart | `filitus-rempart` | Commun | Pion | 1 | oui | testée |
| Remparts de la cité | `filitus-remparts-de-la-cite` | Commun | Bâtiment | 1 | oui | testée |
| Sceau de garde | `filitus-sceau-de-garde` | Commun | Sort | 1 | oui | testée |
| Veille sacrée | `filitus-veille-sacree` | Commun | Sort | 1 | oui | testée |
| Vœu de silence | `filitus-vu-de-silence` | Commun | Sort | 1 | oui | testée |
| Abbesse de Filitus | `filitus-abbesse-de-filitus` | Rare | Pion | 2 | oui | non testée |
| Archives du cloître | `filitus-archives-du-cloitre` | Rare | Bâtiment | 2 | oui | non testée |
| Bosquet sacré | `filitus-bosquet-sacre` | Rare | Bâtiment | 2 | oui | non testée |
| Colosse aux chaînes | `filitus-colosse-aux-chaines` | Rare | Pion | 2 | oui | non testée |
| Égide | `filitus-egide` | Rare | Sort | 2 | oui | non testée |
| Maison des bâtisseurs | `filitus-maison-des-batisseurs` | Rare | Bâtiment | 2 | oui | non testée |
| Martyr | `filitus-martyr` | Rare | Pion | 2 | oui | non testée |
| Muraille | `filitus-muraille` | Rare | Pion | 2 | oui | non testée |
| Percepteur de la dîme | `filitus-percepteur-de-la-dime` | Rare | Pion | 2 | oui | non testée |
| Reconstruction | `filitus-reconstruction` | Rare | Sort | 2 | oui | non testée |
| Repli ordonné | `filitus-repli-ordonne` | Rare | Sort | 2 | oui | non testée |
| Résurrection | `filitus-resurrection` | Rare | Sort | 2 | non (invoquer_du_cimetiere) | non testée |
| Sanatorium des fièvres | `filitus-sanatorium-des-fievres` | Rare | Bâtiment | 2 | oui | non testée |
| Titan d'airain | `filitus-titan-d-airain` | Rare | Pion | 2 | oui | non testée |
| Trébuchet | `filitus-trebuchet` | Rare | Pion | 2 | oui | non testée |
| Trêve sacrée | `filitus-treve-sacree` | Rare | Sort | 2 | oui | non testée |
| Citadelle de Filitus | `filitus-citadelle-de-filitus` | Épique | Bâtiment | 3 | oui | non testée |
| Compagnon d'airain | `filitus-compagnon-d-airain` | Épique | Pion | 3 | non (special) | non testée |
| Concile des trois | `filitus-concile-des-trois` | Épique | Sort | 3 | oui | non testée |
| Couronne d'airain | `filitus-couronne-d-airain` | Épique | Sort | 3 | oui | non testée |
| Hal'Go, le bâtisseur | `filitus-hal-go-le-batisseur` | Épique | Pion | 3 | oui | non testée |
| L'Élue | `filitus-l-elue` | Épique | Pion | 3 | oui | non testée |
| Le Moissonneur d'airain | `filitus-le-moissonneur-d-airain` | Épique | Pion | 3 | oui | non testée |
| Paladin de l'Aube | `filitus-paladin-de-l-aube` | Épique | Pion | 3 | oui | non testée |
| Perfection | `filitus-perfection` | Épique | Sort | 3 | oui | non testée |
| Reliquaire vivant | `filitus-reliquaire-vivant` | Épique | Pion | 3 | oui | non testée |
| Sanctuaire inviolable | `filitus-sanctuaire-inviolable` | Épique | Sort | 3 | non (immunite) | non testée |
| Soleil des cloîtres | `filitus-soleil-des-cloitres` | Épique | Bâtiment | 3 | non (jouer_gratuitement) | non testée |
| Tour de siège | `filitus-tour-de-siege` | Épique | Pion | 3 | non (special) | non testée |

## Renanda

| Carte | Id | Rareté | Catégorie | Vague | Implémentée | Test |
| --- | --- | --- | --- | --- | --- | --- |
| Abordeur | `renanda-abordeur` | Commun | Pion | 1 | oui | testée |
| Archer | `renanda-archer` | Commun | Pion | 1 | oui | testée |
| Arsenal du port | `renanda-arsenal-du-port` | Commun | Bâtiment | 1 | oui | testée |
| Baril de peste | `renanda-baril-de-peste` | Commun | Sort | 1 | oui | testée |
| Batterie côtière | `renanda-batterie-cotiere` | Commun | Bâtiment | 1 | oui | testée |
| Bombe | `renanda-bombe` | Commun | Sort | 1 | oui | testée |
| Bombe vivante | `renanda-bombe-vivante` | Commun | Pion | 1 | oui | testée |
| Chaîne d'ancre | `renanda-chaine-d-ancre` | Commun | Sort | 1 | oui | testée |
| Chantier naval | `renanda-chantier-naval` | Commun | Bâtiment | 1 | oui | testée |
| Chevalier | `renanda-chevalier` | Commun | Pion | 1 | oui | testée |
| Contrebandière | `renanda-contrebandiere` | Commun | Pion | 1 | oui | testée |
| Danseuse mécanique | `renanda-danseuse-mecanique` | Commun | Pion | 1 | oui | testée |
| Dynamite | `renanda-dynamite` | Commun | Sort | 1 | oui | testée |
| Grappin | `renanda-grappin` | Commun | Pion | 1 | oui | testée |
| Guerrier | `renanda-guerrier` | Commun | Pion | 1 | oui | testée |
| Harnais volant | `renanda-harnais-volant` | Commun | Sort | 1 | oui | testée |
| Jet de vapeur | `renanda-jet-de-vapeur` | Commun | Sort | 1 | oui | testée |
| Mécanicienne de bord | `renanda-mecanicienne-de-bord` | Commun | Pion | 1 | oui | testée |
| Poudre noire | `renanda-poudre-noire` | Commun | Sort | 1 | oui | testée |
| Salle des machines | `renanda-salle-des-machines` | Commun | Bâtiment | 1 | oui | testée |
| Téléphérique | `renanda-telepherique` | Commun | Sort | 1 | oui | testée |
| Tourelle | `renanda-tourelle` | Commun | Pion | 1 | oui | testée |
| Treuil du port | `renanda-treuil-du-port` | Commun | Bâtiment | 1 | oui | testée |
| Abordage | `renanda-abordage` | Rare | Sort | 2 | oui | non testée |
| Bélier à vapeur | `renanda-belier-a-vapeur` | Rare | Pion | 2 | oui | non testée |
| Cale des pestiférés | `renanda-cale-des-pestiferes` | Rare | Bâtiment | 2 | oui | non testée |
| Cavalier mutagène | `renanda-cavalier-mutagene` | Rare | Pion | 2 | oui | non testée |
| Chaudière centrale | `renanda-chaudiere-centrale` | Rare | Bâtiment | 2 | oui | non testée |
| Dérèglement | `renanda-dereglement` | Rare | Sort | 2 | oui | non testée |
| Écureuil mécanique | `renanda-ecureuil-mecanique` | Rare | Pion | 2 | oui | non testée |
| Ferrailleur | `renanda-ferrailleur` | Rare | Pion | 2 | oui | non testée |
| Grenouille mécanique | `renanda-grenouille-mecanique` | Rare | Pion | 2 | oui | non testée |
| Navigatrice des brumes | `renanda-navigatrice-des-brumes` | Rare | Pion | 2 | non (deplacer_piege) | non testée |
| Phare des naufrageurs | `renanda-phare-des-naufrageurs` | Rare | Bâtiment | 2 | oui | non testée |
| Port franc | `renanda-port-franc` | Rare | Bâtiment | 2 | oui | non testée |
| Rail | `renanda-rail` | Rare | Sort | 2 | non (special) | non testée |
| Repêchage | `renanda-repechage` | Rare | Sort | 2 | oui | non testée |
| Scaphandrier | `renanda-scaphandrier` | Rare | Pion | 2 | oui | non testée |
| Surchauffe | `renanda-surchauffe` | Rare | Sort | 2 | oui | non testée |
| Archiviste chrono | `renanda-archiviste-chrono` | Épique | Pion | 3 | oui | non testée |
| Bordée | `renanda-bordee` | Épique | Sort | 3 | oui | non testée |
| Désespoir | `renanda-desespoir` | Épique | Pion | 3 | oui | non testée |
| Docks avancés | `renanda-docks-avances` | Épique | Bâtiment | 3 | oui | non testée |
| Errol, capitaine du Léviathan | `renanda-errol-capitaine-du-leviathan` | Épique | Pion | 3 | non (avancer) | non testée |
| Grande marée | `renanda-grande-maree` | Épique | Sort | 3 | non (avancer) | non testée |
| Horloge du monde | `renanda-horloge-du-monde` | Épique | Bâtiment | 3 | oui | non testée |
| Léviathan d'acier | `renanda-leviathan-d-acier` | Épique | Pion | 3 | oui | non testée |
| Meerymah, tueuse de dieu | `renanda-meerymah-tueuse-de-dieu` | Épique | Pion | 3 | non (attaques_supplementaires) | non testée |
| Rotas Qhat | `renanda-rotas-qhat` | Épique | Pion | 3 | oui | non testée |
| Rouage sacré | `renanda-rouage-sacre` | Épique | Sort | 3 | non (special) | non testée |
| Saboteuse | `renanda-saboteuse` | Épique | Pion | 3 | oui | non testée |
| Savoir multiple | `renanda-savoir-multiple` | Épique | Sort | 3 | oui | non testée |
