// Briques et déclencheurs que le moteur sait appliquer. Une carte dont toutes les capacités n'utilisent que ceux-ci
// est « implémentée » ; les autres jouent ce qu'elles peuvent et signalent le reste (événement effet_non_implemente).

export const BRIQUES_IMPLEMENTEES: ReadonlySet<string> = new Set([
  'infliger', 'perdre_pv', 'soigner', 'eliminer', 'sacrifier',
  'modifier_stats', 'fixer_stats', 'multiplier_stats', 'donner_mot_cle', 'retirer_mot_cle', 'mot_cle_aleatoire',
  'changer_types', 'retirer_capacites', 'bonus_degats', 'bonus_pieges', 'rediriger_degats', 'interdire',
  'donner_capacite', 'limiter_deplacement', 'deplacement_special', 'gagner', 'modifier_cout', 'piocher', 'chercher',
  'defausser', 'regarder_main', 'reveler_main', 'regarder_deck', 'imposer_deck', 'interdire_deck', 'reprendre_en_main',
  'echanger_mains', 'echanger_carte_main', 'invoquer', 'deplacer', 'repousser', 'attirer', 'echanger_position',
  'teleporter', 'infecter', 'desinfecter', 'poser_piege', 'voir_pieges', 'detruire_case', 'largeur',
  'bloquer_rayon_x', 'zone_deploiement', 'ameliorer_batiment', 'detruire_batiment', 'declencher_actif', 'lancer_de',
  'immunite', 'copier_capacites', 'invoquer_du_cimetiere', 'jouer_gratuitement', 'reveler_empereur', 'deplacer_piege',
  'attaques_supplementaires', 'avancer', 'agir_de_nouveau', 'limite_deplacements', 'limite_actifs', 'prendre_controle',
  'voler', 'victoire', 'inverser_stats', 'retour_en_main', 'invoquer_double', 'degats_continus', 'interdire_pioche',
  'au_choix', 'attaque_soignante', 'attaque_allies', 'sans_limite_main', 'seuil_pv',
  // 15/12/2026 : ciel cendré, case fleurie, transformation d'un jeton, compteur d'un pion, Gouffre de la mer.
  'cendrer', 'fleurir', 'transformer', 'compter', 'degats_poussee_contre', 'sans_faux_empereur',
  // 16/12/2026 : tirer à travers un pion allié (Voile noire), traverser un pion allié (Rempart, Muraille), dégâts par pion traversé (Sœur sombre).
  'tir_allie_par_dessus', 'traversable_allies', 'bonus_traverse',
  // 16/12/2026 (quatrième report) : pas de fatigue (Khim Tay), bonus d'un pion qui en traverse un autre (Porte verte).
  'sans_fatigue', 'bonus_traversant',
  // 16/12/2026 (septième report) : ATK égale aux PV, transformation d'un Empereur (Eraserias).
  'atk_egale_pv', 'transformer_empereur',
  // 19/12/2026 : Équipements (devenir un autre archétype), Colonisation, Umsurg, Tombe posée partout.
  'changer_archetype', 'pose_libre', 'bonus_infection',
]);

/** Effets spéciaux (brique « special ») qui ont leur gestionnaire dans effets.ts et partie.ts, par id de carte. */
export const GESTIONNAIRES_IMPLEMENTES: ReadonlySet<string> = new Set([
  'khim-tay-vigie-de-l-empire', 'hera-usurpation', 'hera-eveil-des-pierres', 'hera-echange-des-ames',
  'filitus-compagnon-d-airain', 'renanda-rouage-sacre', 'renanda-grenouille-mecanique',
]);

export const DECLENCHEURS_IMPLEMENTES: ReadonlySet<string> = new Set([
  'jeu', 'arrivee', 'mort', 'debut_tour', 'actif', 'en_main', 'aura', 'elimine', 'apres_attaque', 'inflige_degats',
  'apres_deplacement', 'entre_sur_case', 'deplace_par_effet', 'pion_meurt', 'pion_sacrifie', 'allie_meurt', 'allie_soigne', 'allie_renforce', 'allie_gagne_pv', 'allie_ressuscite',
  'allie_attaque', 'pioche', 'piege_declenche', 'fin_tour', 'subit_degats', 'empereur_adverse_deplace',
  // 19/12/2026 : sort joué quand il est défaussé (Œil de Khim Tay), pion adverse qui entre sur une case infectée (Vasile Davorin).
  'defaussee', 'adverse_entre_case_infectee',
]);
