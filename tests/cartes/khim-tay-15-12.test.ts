// Cartes de Khim Tay créées ou refaites dans l'atelier le 15/12/2026 : Ciel cendré, jetons Tombe, nouveaux pions.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { appliquer, ciblesPossibles, deplacementsPossibles, joueurAttendu } from '../../src/moteur/partie.ts';
import { vuePour } from '../../src/moteur/vue.ts';
import { ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Deck, Etat, Evenement, IdJoueur, Phase } from '../../src/moteur/types.ts';
import { TEMOIN, choisir, donnerCapacite, donnerCarte, fixerStats, jouer, jouerAvec, option, pion, poser, poserBatiment, positionVide } from '../aide.ts';

const refus = (etat: Etat, action: Action) => expect(() => appliquer(etat, action)).toThrow(ErreurRegle);

function passerJusqua(e: Etat, phase: Phase, joueur: IdJoueur): Etat {
  for (let garde = 0; garde < 60 && !(e.phase === phase && e.joueurActif === joueur); garde++) {
    if (e.decision) throw new Error(`Choix inattendu : ${e.decision.consigne}`);
    const j = joueurAttendu(e);
    if (e.phase === 'pioche') e = jouer(e, e.pioche ? { type: 'garder_carte', joueur: j, index: 0 } : { type: 'piocher', joueur: j });
    else if (e.phase === 'production') {
      const p = e.productionEnAttente[0];
      e = jouer(e, { type: 'choisir_production', joueur: j, batiment: p.batiment, deck: p.decks[0] });
    } else e = jouer(e, { type: 'passer', joueur: j });
  }
  expect(e.phase).toBe(phase);
  expect(e.joueurActif).toBe(joueur);
  return e;
}

function production(e: Etat): { dollars: number; khim_tay: number } {
  e = passerJusqua(e, 'pioche', 0);
  const avant = structuredClone(e.joueurs[0]);
  e = jouer(e, { type: 'piocher', joueur: 0 });
  return { dollars: e.joueurs[0].dollars - avant.dollars, khim_tay: e.joueurs[0].faveurs.khim_tay - avant.faveurs.khim_tay };
}

/** Donne au joueur 0 la carte et ses faveurs, puis la joue. */
function jouerCarte(e: Etat, id: string, extra: { case?: { x: number; y: number }; x?: number } = {}): { etat: Etat; evenements: Evenement[] } {
  const uid = donnerCarte(e, 0, id);
  for (const [d, n] of Object.entries(modele(id).coutFaveurs)) e.joueurs[0].faveurs[d as Deck] += n === 'X' ? (extra.x ?? 0) : Number(n);
  return jouerAvec(e, { type: 'jouer_carte', joueur: 0, carte: uid, ...extra });
}

const stats = (id: string) => { const m = modele(id); return { atk: m.atk, pv: m.pv }; };
const tombes = (e: Etat, j: IdJoueur = 0) => e.pions.filter((p) => p.modele === 'jeton-tombe' && p.proprietaire === j);

describe('Khim Tay : cartes du 15/12/2026', () => {
  it('khim-tay-la-ou-le-soleil-ne-se-leve-pas (Là où le Soleil ne se lève pas) : produit 1 / 2 / 3 faveurs Khim Tay ; actif : Ciel cendré sur 1 case de votre moitié', () => {
    for (const niveau of [1, 2, 3] as const) {
      const e = positionVide('jeu');
      poserBatiment(e, 'khim-tay-la-ou-le-soleil-ne-se-leve-pas', 0, 2, niveau);
      expect(production(e)).toMatchObject({ khim_tay: niveau, dollars: 0 });
    }
    let f = positionVide('actifs');
    const soleil = poserBatiment(f, 'khim-tay-la-ou-le-soleil-ne-se-leve-pas', 0, 2);
    const ressources = structuredClone(f.joueurs[0].faveurs);
    f = jouer(f, { type: 'activer', joueur: 0, source: soleil.uid });
    // Seulement les cases de votre moitié (rangées 1 à 4).
    expect(f.decision!.options).toHaveLength(32);
    expect(f.decision!.options.every((o) => 'case' in o && o.case.y <= 3)).toBe(true);
    f = choisir(f, option(f, { case: { x: 5, y: 2 } }));
    expect(f.joueurs[0].faveurs).toEqual(ressources); // sans coût
    expect(f.casesCendrees).toEqual([{ x: 5, y: 2, joueur: 0 }]);
    // Une case déjà cendrée n'est plus proposée ; l'effet dure toute la partie.
    f = passerJusqua(passerJusqua(f, 'pioche', 1), 'actifs', 0);
    expect(f.casesCendrees).toEqual([{ x: 5, y: 2, joueur: 0 }]);
    f = jouer(f, { type: 'activer', joueur: 0, source: soleil.uid });
    expect(f.decision!.options).toHaveLength(31);
    expect(f.decision!.options).not.toContainEqual({ case: { x: 5, y: 2 } });
  });

  it("khim-tay-zarenror-rith (Zarenror'Rith) : Bouclier ; actif : Ciel cendré sur 3 cases de votre moitié", () => {
    expect(stats('khim-tay-zarenror-rith')).toEqual({ atk: 5, pv: 3 });
    let e = positionVide('actifs');
    const z = poser(e, 'khim-tay-zarenror-rith', 0, 3, 1);
    expect(z.motsCles).toContain('Bouclier');
    e = jouer(e, { type: 'activer', joueur: 0, source: z.uid });
    e = choisir(e, option(e, { case: { x: 3, y: 1 } }));
    e = choisir(e, option(e, { case: { x: 4, y: 1 } }));
    expect(e.decision!.options).not.toContainEqual({ case: { x: 3, y: 1 } });
    e = choisir(e, option(e, { case: { x: 0, y: 3 } }));
    expect(e.decision).toBeNull();
    expect(e.casesCendrees!.map((c) => `${c.x},${c.y},${c.joueur}`).sort()).toEqual(['0,3,0', '3,1,0', '4,1,0']);
    // Zarenror'Rith, sur sa case cendrée, est caché à l'adversaire.
    expect(vuePour(e, 1).pions.find((p) => p.uid === z.uid)).toMatchObject({ cache: true, modele: '?' });
    // Portée L.
    const f = positionVide('combat');
    const z2 = poser(f, 'khim-tay-zarenror-rith', 0, 3, 3);
    const droit = poser(f, TEMOIN, 1, 3, 4);
    const saut = poser(f, TEMOIN, 1, 4, 5);
    expect(ciblesPossibles(f, z2.uid).pions).toEqual([saut.uid]);
    expect(droit).toBeDefined();
  });

  it("Ciel cendré : un actif adverse ne vise pas un pion caché, mais une attaque l'atteint", () => {
    let e = positionVide('actifs');
    const soleil = poserBatiment(e, 'khim-tay-la-ou-le-soleil-ne-se-leve-pas', 0, 2);
    const cache = poser(e, TEMOIN, 0, 2, 2);
    const visible = poser(e, TEMOIN, 0, 6, 2);
    e = jouer(e, { type: 'activer', joueur: 0, source: soleil.uid });
    e = choisir(e, option(e, { case: { x: 2, y: 2 } }));
    e = passerJusqua(e, 'actifs', 1);
    const tireur = poser(e, TEMOIN, 1, 2, 4);
    donnerCapacite(e, tireur, { declencheur: 'actif', effets: [{ brique: 'infliger', cible: { qui: 'choix', objet: 'pion', camp: 'adverse' }, valeur: 1 }] });
    const r = jouer(e, { type: 'activer', joueur: 1, source: tireur.uid });
    expect(r.decision).toBeNull(); // seule cible : le pion visible
    expect(pion(r, visible.uid)!.pv).toBe(1);
    expect(pion(r, cache.uid)!.pv).toBe(2);
    // L'attaque n'est pas un ciblage : le pion caché reste attaquable.
    const f = structuredClone(e);
    f.phase = 'combat';
    const t2 = f.pions.find((p) => p.uid === tireur.uid)!;
    t2.y = 3;
    expect(ciblesPossibles(f, t2.uid).pions).toEqual([cache.uid]);
  });

  it('khim-tay-meaver-sal (Meaver’Sal) : Camouflage ; actif : 2 jetons Tombe sur votre zone de déploiement', () => {
    expect(stats('khim-tay-meaver-sal')).toEqual({ atk: 3, pv: 3 });
    let e = positionVide('actifs');
    const m = poser(e, 'khim-tay-meaver-sal', 0, 3, 3);
    expect(m.motsCles).toContain('Camouflage');
    e = jouer(e, { type: 'activer', joueur: 0, source: m.uid });
    e = choisir(e, option(e, { case: { x: 0, y: 0 } }));
    e = choisir(e, option(e, { case: { x: 7, y: 1 } }));
    expect(tombes(e).map((p) => `${p.x},${p.y}`).sort()).toEqual(['0,0', '7,1']);
  });

  it('filitus-resurrection (Funérailles) : 4 faveurs Khim Tay, 2 jetons Tombe sur votre zone de déploiement', () => {
    expect(modele('filitus-resurrection')).toMatchObject({ deck: 'khim_tay', categorie: 'Sort', coutFaveurs: { khim_tay: 4 } });
    let { etat: e } = jouerCarte(positionVide('jeu'), 'filitus-resurrection');
    e = choisir(e, option(e, { case: { x: 1, y: 1 } }));
    e = choisir(e, option(e, { case: { x: 2, y: 1 } }));
    expect(tombes(e)).toHaveLength(2);
    expect(e.joueurs[0].faveurs.khim_tay).toBe(0);
  });

  it('khim-tay-soldat-reanime (Tireur réanimé) : +1 ATK par jeton Tombe que vous avez en jeu', () => {
    expect(stats('khim-tay-soldat-reanime')).toEqual({ atk: 2, pv: 1 });
    const e = positionVide('combat');
    const tireur = poser(e, 'khim-tay-soldat-reanime', 0, 3, 1);
    expect(pion(e, tireur.uid)!.atk).toBe(2);
    poser(e, 'jeton-tombe', 0, 0, 0);
    poser(e, 'jeton-tombe', 0, 1, 0);
    poser(e, 'jeton-tombe', 1, 5, 7); // une Tombe adverse ne compte pas
    expect(pion(jouer(e, { type: 'passer', joueur: 0 }), tireur.uid)!.atk).toBe(4);
  });

  it('khim-tay-tiseuse-de-toile (Tiseuse de toile) : Vol ; vos pions Araignée ont Double attaque (16/12/2026 ; Vol avant)', () => {
    expect(stats('khim-tay-tiseuse-de-toile')).toEqual({ atk: 3, pv: 2 });
    const e = positionVide('combat');
    const tiseuse = poser(e, 'khim-tay-tiseuse-de-toile', 0, 7, 0);
    const mienne = poser(e, 'jeton-araignee', 0, 3, 1);
    const sienne = poser(e, 'jeton-araignee', 1, 3, 6);
    const autre = poser(e, TEMOIN, 0, 5, 1);
    const f = jouer(e, { type: 'passer', joueur: 0 });
    expect(pion(f, tiseuse.uid)!.motsCles).toEqual(expect.arrayContaining(['Vol', 'Double attaque'])); // elle-même est une Araignée
    expect(pion(f, mienne.uid)!.motsCles).toEqual(expect.arrayContaining(['Vol', 'Double attaque'])); // le jeton a Vol depuis le 16/12/2026
    expect(pion(f, sienne.uid)!.motsCles).not.toContain('Double attaque');
    expect(pion(f, autre.uid)!.motsCles).not.toContain('Double attaque');
  });

  it('khim-tay-anemos (Anemos) : Vol, Bouclier, Voyance ; un Eclaireur (4 H V D, portée 1 H V)', () => {
    expect(stats('khim-tay-anemos')).toEqual({ atk: 1, pv: 1 });
    const e = positionVide('combat');
    const anemos = poser(e, 'khim-tay-anemos', 0, 0, 0);
    expect(anemos.motsCles).toEqual(expect.arrayContaining(['Vol', 'Bouclier', 'Voyance']));
    poser(e, TEMOIN, 1, 1, 1);
    expect(deplacementsPossibles(e, anemos.uid)).toContainEqual({ x: 4, y: 4 }); // par-dessus le pion
    expect(deplacementsPossibles(e, anemos.uid)).not.toContainEqual({ x: 5, y: 5 });
    const voisin = poser(e, TEMOIN, 1, 0, 1);
    expect(ciblesPossibles({ ...e, phase: 'combat' }, anemos.uid).pions).toEqual([voisin.uid]);
    // Voyance : la pioche se fait parmi 2 cartes.
    const p = positionVide('pioche');
    poser(p, 'khim-tay-anemos', 0, 0, 0);
    expect(jouer(p, { type: 'piocher', joueur: 0 }).pioche?.cartes).toHaveLength(2);
  });

  it('khim-tay-calamite (Calamité) : 10 faveurs Khim Tay, 10 ATK et 10 PV, Bouclier', () => {
    expect(modele('khim-tay-calamite').coutFaveurs).toEqual({ khim_tay: 10 });
    expect(stats('khim-tay-calamite')).toEqual({ atk: 10, pv: 10 });
    const e = positionVide('jeu');
    const uid = donnerCarte(e, 0, 'khim-tay-calamite');
    e.joueurs[0].faveurs.khim_tay = 9;
    refus(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 3, y: 1 } }); // pas assez de faveurs
    e.joueurs[0].faveurs.khim_tay = 10;
    const r = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 3, y: 1 } });
    expect(r.joueurs[0].faveurs.khim_tay).toBe(0);
    const c = r.pions.find((p) => p.modele === 'khim-tay-calamite')!;
    expect(c).toMatchObject({ atk: 10, pv: 10, pvMax: 10 });
    expect(c.motsCles).toContain('Bouclier');
  });

  it('khim-tay-fossoyeur-du-val-naar (Fossoyeur du Val’Naär) : actif, défaussez les 2 premières cartes de votre deck', () => {
    expect(stats('khim-tay-fossoyeur-du-val-naar')).toEqual({ atk: 3, pv: 2 });
    const e = positionVide('actifs');
    const f = poser(e, 'khim-tay-fossoyeur-du-val-naar', 0, 3, 1);
    const dessus = e.construits.piles[0].slice(0, 2).map((c) => c.uid);
    const taille = e.construits.piles[0].length;
    const adverse = e.construits.piles[1].length;
    const r = jouer(e, { type: 'activer', joueur: 0, source: f.uid });
    expect(r.construits.piles[0]).toHaveLength(taille - 2);
    expect(r.construits.piles[1]).toHaveLength(adverse);
    expect(r.joueurs[0].cimetiere.map((c) => c.uid)).toEqual(expect.arrayContaining(dessus));
  });

  it("khim-tay-tireur-d-elite (Sœur sombre) : portée de 4 à 6 cases H V D, Rayon X ; +1 dégât par pion ou Empereur adverse traversé", () => {
    const e = positionVide('combat');
    const tireur = poser(e, 'khim-tay-tireur-d-elite', 0, 3, 1);
    expect([tireur.atk, tireur.pv]).toEqual([2, 1]);
    expect(tireur.motsCles).toEqual(['Rayon X']);
    const pres = poser(e, TEMOIN, 1, 3, 4); // à 3 cases : trop près depuis le 16/12/2026
    expect(ciblesPossibles(e, tireur.uid).pions).toEqual([]);
    pres.y = 5;
    expect(ciblesPossibles(e, tireur.uid).pions).toEqual([pres.uid]);
    pres.x = 7; // en diagonale, à 4 cases
    expect(ciblesPossibles(e, tireur.uid).pions).toEqual([pres.uid]);
    // Elle tire à travers deux pions (un allié, un adverse) : seul l'adverse compte, 2 + 1 dégâts ; les pions traversés
    // ne sont pas touchés.
    const f = positionVide('combat');
    const t = poser(f, 'khim-tay-tireur-d-elite', 0, 3, 1);
    const allie = poser(f, TEMOIN, 0, 3, 2);
    const adverse = poser(f, TEMOIN, 1, 3, 3);
    const cible = poser(f, TEMOIN, 1, 3, 5);
    fixerStats(f, cible, { pv: 9 });
    const g = jouer(f, { type: 'attaquer', joueur: 0, pion: t.uid, cible: { pion: cible.uid } });
    expect(pion(g, cible.uid)!.pv).toBe(9 - 3);
    expect(pion(g, allie.uid)!.pv).toBe(2);
    expect(pion(g, adverse.uid)!.pv).toBe(2);
    // Sans rien entre elles : 2 dégâts seulement.
    const h = positionVide('combat');
    const t2 = poser(h, 'khim-tay-tireur-d-elite', 0, 3, 1);
    const c2 = poser(h, TEMOIN, 1, 3, 5);
    fixerStats(h, c2, { pv: 9 });
    expect(pion(jouer(h, { type: 'attaquer', joueur: 0, pion: t2.uid, cible: { pion: c2.uid } }), c2.uid)!.pv).toBe(7);
  });

  it('khim-tay-mere-pondeuse (Mère pondeuse) : pion Rare du deck Khim Tay (et non une Récompense), 4 faveurs Khim Tay (17/12/2026) ; actif, vos Araignées gagnent +1 ATK ; actif, invoquez 1 jeton Araignée sur votre zone de déploiement', () => {
    const m = modele('khim-tay-mere-pondeuse');
    expect(m).toMatchObject({ categorie: 'Pion', coutFaveurs: { khim_tay: 4 }, atk: 2, pv: 2 });
    let e = positionVide('jeu');
    const uid = donnerCarte(e, 0, m.id);
    e.joueurs[0].faveurs.khim_tay = 3;
    expect(() => appliquer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 3, y: 1 } })).toThrow(ErreurRegle);
    e.joueurs[0].faveurs.khim_tay = 4;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 3, y: 1 } });
    const mere = e.pions.find((p) => p.modele === m.id)!;
    expect(mere).toMatchObject({ x: 3, y: 1, proprietaire: 0 });
    const araignee = poser(e, 'jeton-araignee', 0, 5, 3);
    const adverse = poser(e, 'jeton-araignee', 1, 5, 6);
    e.phase = 'actifs';
    const depart = structuredClone(e);

    // Premier actif : vos Araignées, pas celles de l'adversaire ; la Mère pondeuse est une Araignée (types du 16/12/2026).
    e = jouer(e, { type: 'activer', joueur: 0, source: mere.uid, capacite: 0 });
    expect([araignee, adverse].map((p) => pion(e, p.uid)!.atk)).toEqual([3, 2]); // jeton Araignée à 2 ATK depuis le 17/12/2026
    expect(pion(e, mere.uid)!.atk).toBe(3);

    // Second actif : un jeton Araignée sur une case libre de votre zone de déploiement.
    e = jouer(depart, { type: 'activer', joueur: 0, source: mere.uid, capacite: 1 });
    expect(e.decision!.options.every((o) => 'case' in o && o.case.y <= 1)).toBe(true);
    e = jouer(e, { type: 'choisir', joueur: 0, option: option(e, { case: { x: 0, y: 0 } }) });
    expect(e.pions.filter((p) => p.modele === 'jeton-araignee' && p.proprietaire === 0).map((p) => `${p.x},${p.y}`).sort()).toEqual(['0,0', '5,3']);
  });
});
