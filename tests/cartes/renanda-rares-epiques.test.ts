// Un test par carte rare et épique du deck Renanda : l'effet traduit (data/effets/renanda.json) fait ce que dit le texte.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { appliquer, casesDePose, ciblesPossibles, coutCarte, deplacementsPossibles, raisonNePeutPasAttaquer, raisonNePeutPasBouger } from '../../src/moteur/partie.ts';
import { vuePour } from '../../src/moteur/vue.ts';
import { DECKS, ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Case, Etat, IdJoueur, Phase } from '../../src/moteur/types.ts';
import { choisir, donnerCarte, fixerStats, jouer, option, pion, poser, poserBatiment, positionVide } from '../aide.ts';

/** Fait avancer la partie (pioche, production, passer) jusqu'à la phase demandée du joueur demandé. */
function jusqua(e: Etat, phase: Phase, joueur: IdJoueur): Etat {
  for (let garde = 0; garde < 40; garde++) {
    if (e.phase === phase && e.joueurActif === joueur && !e.decision) return e;
    if (e.decision) throw new Error(`Choix inattendu : ${e.decision.consigne}`);
    const j = e.joueurActif;
    let a: Action;
    if (e.phase === 'pioche') {
      a = e.pioche ? { type: 'garder_carte', joueur: j, index: 0 } : { type: 'choisir_deck', joueur: j, deck: DECKS.find((d) => e.decks[d].length)! };
    } else if (e.phase === 'production') {
      const p = e.productionEnAttente[0];
      a = { type: 'choisir_production', joueur: j, batiment: p.batiment, deck: p.decks[0] };
    } else a = { type: 'passer', joueur: j };
    e = appliquer(e, a).etat;
  }
  throw new Error(`Phase ${phase} du joueur ${joueur} jamais atteinte.`);
}

/** Joue une carte du joueur 0 en phase de jeu (faveurs et dollars fournis). */
function jouerCarte(e: Etat, id: string, extra: { case?: Case; colonne?: number; x?: number } = {}): Etat {
  for (const d of DECKS) e.joueurs[0].faveurs[d] += 10;
  e.joueurs[0].dollars += 10;
  const uid = donnerCarte(e, 0, id);
  return jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, ...extra });
}

/** Production d'un bâtiment du joueur 0 au début de son tour suivant (premier deck proposé si la production est au choix). */
function production(id: string, niveau: 1 | 2 | 3): { dollars: number } & Record<string, number> {
  let e = positionVide('actifs');
  poserBatiment(e, id, 0, 4, niveau);
  e = jusqua(e, 'actifs', 1);
  const avant = { dollars: e.joueurs[0].dollars, ...e.joueurs[0].faveurs };
  e = jusqua(e, 'jeu', 0);
  const apres = { dollars: e.joueurs[0].dollars - 1, ...e.joueurs[0].faveurs }; // +1 $ de gain de début de tour
  const gains: Record<string, number> = {};
  for (const [k, v] of Object.entries(apres)) if (v !== avant[k as keyof typeof avant]) gains[k] = v - avant[k as keyof typeof avant];
  return { dollars: 0, ...gains };
}

const refus = (e: Etat, a: Action) => expect(() => appliquer(e, a)).toThrow(ErreurRegle);
const cle = (c: Case) => `${c.x},${c.y}`;

describe('Renanda : cartes rares', () => {
  it('renanda-belier-a-vapeur : chaque attaque repousse la cible de 4 cases, 1 dégât par case non parcourue', () => {
    let e = positionVide('combat');
    const belier = poser(e, 'renanda-belier-a-vapeur', 0, 3, 3);
    expect(belier).toMatchObject({ atk: 1, pv: 5 });
    const cible = poser(e, 'universelles-mercenaire', 1, 3, 4);
    fixerStats(e, cible, { pv: 10 });
    poser(e, 'universelles-mercenaire', 1, 3, 6); // obstacle : la cible ne parcourt qu'une case sur 4
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: belier.uid, cible: { pion: cible.uid } });
    expect(pion(e, cible.uid)).toMatchObject({ x: 3, y: 5, pv: 10 - 1 - 3 });

    // Bord du plateau : 3 cases parcourues, 1 bloquée.
    let e2 = positionVide('combat');
    const b2 = poser(e2, 'renanda-belier-a-vapeur', 0, 3, 3);
    const c2 = poser(e2, 'universelles-mercenaire', 1, 3, 4);
    fixerStats(e2, c2, { pv: 10 });
    e2 = jouer(e2, { type: 'attaquer', joueur: 0, pion: b2.uid, cible: { pion: c2.uid } });
    expect(pion(e2, c2.uid)).toMatchObject({ x: 3, y: 7, pv: 8 });

    // Une cible Ancrée n'est pas repoussée et ne subit pas de dégâts de collision.
    let e3 = positionVide('combat');
    const b3 = poser(e3, 'renanda-belier-a-vapeur', 0, 3, 3);
    const c3 = poser(e3, 'universelles-mercenaire', 1, 3, 4);
    c3.base.motsCles.push('Ancré');
    fixerStats(e3, c3, { pv: 10 });
    e3 = jouer(e3, { type: 'attaquer', joueur: 0, pion: b3.uid, cible: { pion: c3.uid } });
    expect(pion(e3, c3.uid)).toMatchObject({ x: 3, y: 4, pv: 9 });
  });

  it('renanda-grenouille-mecanique : actif, échange sa place avec un pion allié en ligne droite à 6 cases ou moins', () => {
    let e = positionVide('actifs');
    const grenouille = poser(e, 'renanda-grenouille-mecanique', 0, 0, 1);
    expect(grenouille).toMatchObject({ atk: 0, pv: 2 });
    const allie = poser(e, 'universelles-mercenaire', 0, 0, 5);
    const loin = poser(e, 'universelles-mercenaire', 0, 7, 1); // 7 cases : trop loin
    poser(e, 'universelles-mercenaire', 1, 3, 3); // adverse hors ligne
    e = jouer(e, { type: 'activer', joueur: 0, source: grenouille.uid }); // un seul allié possible : choisi d'office
    expect(pion(e, grenouille.uid)).toMatchObject({ x: 0, y: 5 });
    expect(pion(e, allie.uid)).toMatchObject({ x: 0, y: 1 });
    expect(pion(e, loin.uid)).toMatchObject({ x: 7, y: 1 });

    // Seul un pion adverse en ligne : actif refusé.
    const e2 = positionVide('actifs');
    const g2 = poser(e2, 'renanda-grenouille-mecanique', 0, 0, 1);
    poser(e2, 'universelles-mercenaire', 1, 0, 4);
    refus(e2, { type: 'activer', joueur: 0, source: g2.uid });
  });

  it('renanda-ecureuil-mecanique : actif, échange sa place avec un pion adverse en ligne droite à 6 cases ou moins', () => {
    let e = positionVide('actifs');
    const ecureuil = poser(e, 'renanda-ecureuil-mecanique', 0, 3, 1);
    const adverse = poser(e, 'universelles-mercenaire', 1, 3, 5);
    const ancre = poser(e, 'universelles-mercenaire', 1, 0, 1);
    ancre.base.motsCles.push('Ancré');
    const cache = poser(e, 'universelles-mercenaire', 1, 6, 1);
    cache.base.motsCles.push('Camouflage');
    fixerStats(e, cache, {});
    e = jouer(e, { type: 'activer', joueur: 0, source: ecureuil.uid }); // l'Ancré et le Camouflé ne sont pas proposés
    expect(pion(e, ecureuil.uid)).toMatchObject({ x: 3, y: 5 });
    expect(pion(e, adverse.uid)).toMatchObject({ x: 3, y: 1 });
    expect(pion(e, ancre.uid)).toMatchObject({ x: 0, y: 1 });

    // Pion allié en ligne seulement : refusé.
    const e2 = positionVide('actifs');
    const ec2 = poser(e2, 'renanda-ecureuil-mecanique', 0, 3, 1);
    poser(e2, 'universelles-mercenaire', 0, 3, 4);
    refus(e2, { type: 'activer', joueur: 0, source: ec2.uid });
  });

  it('renanda-ferrailleur : vos pions peuvent être déployés sur les cases adjacentes au Ferrailleur', () => {
    let e = positionVide('jeu');
    const merc = modele('universelles-mercenaire');
    expect(casesDePose(e, 0, merc).map(cle)).not.toContain('3,5');
    const ferrailleur = poser(e, 'renanda-ferrailleur', 0, 3, 4);
    expect(ferrailleur.types).toContain('Pion bâtiment');
    expect(ferrailleur.deplacement.cases).toBe(1);
    poser(e, 'renanda-ferrailleur', 1, 6, 4); // celui de l'adversaire ne donne rien au joueur 0
    const cases = casesDePose(e, 0, merc).map(cle);
    expect(cases).toEqual(expect.arrayContaining(['3,5', '3,3', '2,4', '4,4']));
    expect(cases).not.toContain('4,5'); // diagonale
    expect(cases).not.toContain('5,4'); // à côté du Ferrailleur adverse
    e = jouerCarte(e, 'universelles-mercenaire', { case: { x: 3, y: 5 } });
    expect(e.pions.some((p) => p.modele === 'universelles-mercenaire' && p.x === 3 && p.y === 5 && p.proprietaire === 0)).toBe(true);
  });

  it('renanda-navigatrice-des-brumes : vous voyez les pièges adverses ; actif, déplace un piège de 3 cases au plus', () => {
    let e = positionVide('actifs');
    e.pieges.push({ uid: 'g1', proprietaire: 1, x: 3, y: 4, type: 'bombe', source: 'renanda-bombe' });
    expect(vuePour(e, 0).pieges).toEqual([]);
    const nav = poser(e, 'renanda-navigatrice-des-brumes', 0, 1, 1);
    expect(nav).toMatchObject({ atk: 1, pv: 3 });
    expect(vuePour(e, 0).pieges).toHaveLength(1);
    e = jouer(e, { type: 'activer', joueur: 0, source: nav.uid }); // un seul piège : choisi d'office
    const options = e.decision!.options.map((o) => ('case' in o ? o.case : null)).filter((c): c is Case => !!c);
    expect(options.every((c) => Math.abs(c.x - 3) + Math.abs(c.y - 4) <= 3 && c.y >= 2 && c.y <= 5)).toBe(true);
    expect(options.map(cle)).not.toContain('3,1'); // zone de déploiement
    e = choisir(e, option(e, { case: { x: 5, y: 3 } }));
    expect(e.pieges).toEqual([expect.objectContaining({ uid: 'g1', x: 5, y: 3, proprietaire: 1 })]);
  });

  it('renanda-cavalier-mutagene : chaque fois qu\'un effet le déplace, +2 ATK (maximum +6)', () => {
    let e = positionVide('jeu');
    const mutagene = poser(e, 'renanda-cavalier-mutagene', 1, 3, 2);
    expect(mutagene.atk).toBe(1);
    const atk: number[] = [];
    for (let i = 0; i < 4; i++) {
      e = jouerCarte(e, 'renanda-jet-de-vapeur'); // repousse les pions adverses de 2 cases
      atk.push(pion(e, mutagene.uid)!.atk);
      pion(e, mutagene.uid)!.y = 2;
    }
    expect(atk).toEqual([3, 5, 7, 7]);
  });

  it('renanda-scaphandrier : Ancré, Blindé ; actif, échange sa place avec un pion allié adjacent', () => {
    let e = positionVide('actifs');
    const scaph = poser(e, 'renanda-scaphandrier', 0, 3, 3);
    expect(scaph).toMatchObject({ atk: 2, pv: 5 });
    expect(scaph.motsCles).toEqual(expect.arrayContaining(['Ancré', 'Blindé']));
    const allie = poser(e, 'universelles-mercenaire', 0, 3, 2);
    poser(e, 'universelles-mercenaire', 0, 4, 4); // diagonale : pas adjacent
    poser(e, 'universelles-mercenaire', 1, 2, 3); // adverse adjacent : pas proposé
    e = jouer(e, { type: 'activer', joueur: 0, source: scaph.uid });
    expect(pion(e, scaph.uid)).toMatchObject({ x: 3, y: 2 });
    expect(pion(e, allie.uid)).toMatchObject({ x: 3, y: 3 });

    // Blindé (2 dégâts → 1) et Ancré (le Chevalier adverse ne le repousse pas).
    let e2 = positionVide('combat');
    const s2 = poser(e2, 'renanda-scaphandrier', 0, 3, 3);
    const chevalier = poser(e2, 'renanda-chevalier', 1, 3, 4);
    e2.joueurActif = 1;
    e2 = jouer(e2, { type: 'attaquer', joueur: 1, pion: chevalier.uid, cible: { pion: s2.uid } });
    expect(pion(e2, s2.uid)).toMatchObject({ x: 3, y: 3, pv: 4 });
  });

  it('renanda-rail : rail de 6 cases ; vos pions y glissent librement, sans utiliser leur déplacement ni la limite de 3', () => {
    let e = positionVide('jeu');
    e = jouerCarte(e, 'renanda-rail');
    expect(e.decision!.options).toHaveLength(3 * 8); // première case : colonnes A à C, toutes les rangées
    e = choisir(e, option(e, { case: { x: 1, y: 3 } }));
    expect(e.rails).toEqual([{ joueur: 0, y: 3, x: 1, longueur: 6 }]);
    const wagon = poser(e, 'universelles-mercenaire', 0, 2, 3); // déplacement 2 V : pas d'horizontale
    const adverse = poser(e, 'universelles-mercenaire', 1, 5, 3);
    const autres = [0, 1, 2].map((x) => poser(e, 'renanda-chevalier', 0, x, 0));
    e = jouer(e, { type: 'passer', joueur: 0 });
    for (const p of autres) e = jouer(e, { type: 'deplacer', joueur: 0, pion: p.uid, vers: { x: p.x, y: 1 } });
    // Limite de 3 atteinte : seules les glissades sur le rail restent, arrêtées devant le pion adverse.
    expect(deplacementsPossibles(e, wagon.uid).map(cle).sort()).toEqual(['1,3', '3,3', '4,3']);
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: wagon.uid, vers: { x: 4, y: 3 } });
    expect(pion(e, wagon.uid)).toMatchObject({ x: 4, y: 3, aBouge: false });
    expect(e.pionsDeplaces).not.toContain(wagon.uid);
    // Autant de glissades que voulu.
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: wagon.uid, vers: { x: 1, y: 3 } });
    expect(pion(e, wagon.uid)).toMatchObject({ x: 1, y: 3 });
    // Le rail ne sert pas à l'adversaire, et il reste en jeu.
    e = jusqua(e, 'combat', 1);
    expect(deplacementsPossibles(e, adverse.uid).filter((c) => c.y === 3)).toEqual([]);
    e = jusqua(e, 'combat', 0);
    expect(deplacementsPossibles(e, wagon.uid)).toContainEqual({ x: 4, y: 3 });
  });

  it('renanda-dereglement : échange votre main avec celle de votre adversaire', () => {
    let e = positionVide('jeu');
    e.joueurs[0].main = [{ uid: 'a', modele: 'renanda-bombe' }, { uid: 'b', modele: 'renanda-dynamite' }];
    e.joueurs[1].main = [{ uid: 'c', modele: 'renanda-telepherique' }];
    e = jouerCarte(e, 'renanda-dereglement');
    expect(e.joueurs[0].main.map((c) => c.uid)).toEqual(['c']);
    expect(e.joueurs[1].main.map((c) => c.uid)).toEqual(['a', 'b']);
  });

  it('renanda-surchauffe : X dégâts à un pion ; si X vaut 5 ou plus, aussi aux 4 cases voisines', () => {
    const depart = positionVide('jeu');
    const cible = poser(depart, 'universelles-mercenaire', 1, 3, 4);
    const voisin = poser(depart, 'universelles-mercenaire', 1, 3, 5);
    const allie = poser(depart, 'universelles-mercenaire', 0, 2, 4);
    const diag = poser(depart, 'universelles-mercenaire', 1, 4, 5);
    for (const p of [cible, voisin, allie, diag]) fixerStats(depart, p, { pv: 10 });
    const pvs = (e: Etat) => [cible, voisin, allie, diag].map((p) => pion(e, p.uid)!.pv);

    let e = jouerCarte(structuredClone(depart), 'renanda-surchauffe', { x: 3 });
    expect(e.joueurs[0].faveurs.renanda).toBe(7); // X = 3 payé en faveurs Renanda
    e = choisir(e, option(e, { pion: cible.uid }));
    expect(pvs(e)).toEqual([7, 10, 10, 10]);

    e = jouerCarte(structuredClone(depart), 'renanda-surchauffe', { x: 5 });
    e = choisir(e, option(e, { pion: cible.uid }));
    expect(pvs(e)).toEqual([5, 5, 5, 10]);
  });

  it('renanda-abordage : téléporte un de vos pions à côté d\'un pion adverse ; il gagne Double attaque ce tour', () => {
    let e = positionVide('jeu');
    const allie = poser(e, 'universelles-mercenaire', 0, 0, 0);
    const adverse = poser(e, 'universelles-mercenaire', 1, 5, 5);
    fixerStats(e, adverse, { pv: 10 });
    e = jouerCarte(e, 'renanda-abordage');
    expect(e.decision!.options.map((o) => ('case' in o ? cle(o.case) : '')).sort()).toEqual(['4,5', '5,4', '5,6', '6,5']);
    e = choisir(e, option(e, { case: { x: 5, y: 4 } }));
    expect(pion(e, allie.uid)).toMatchObject({ x: 5, y: 4 });
    expect(pion(e, allie.uid)!.motsCles).toContain('Double attaque');
    e = jouer(e, { type: 'passer', joueur: 0 });
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: allie.uid, cible: { pion: adverse.uid } },
      { type: 'attaquer', joueur: 0, pion: allie.uid, cible: { pion: adverse.uid } });
    expect(pion(e, adverse.uid)!.pv).toBe(6);
    refus(e, { type: 'attaquer', joueur: 0, pion: allie.uid, cible: { pion: adverse.uid } });
    e = jusqua(e, 'combat', 1);
    expect(pion(e, allie.uid)!.motsCles).not.toContain('Double attaque');
  });

  it('renanda-repechage : ramène un pion allié sur votre zone de déploiement et le soigne entièrement', () => {
    let e = positionVide('jeu');
    const allie = poser(e, 'renanda-chevalier', 0, 4, 5);
    allie.pv = 1;
    e = jouerCarte(e, 'renanda-repechage');
    expect(e.decision!.options.every((o) => 'case' in o && o.case.y <= 1)).toBe(true);
    e = choisir(e, option(e, { case: { x: 2, y: 1 } }));
    expect(pion(e, allie.uid)).toMatchObject({ x: 2, y: 1, pv: 4 });
  });

  it('renanda-chaudiere-centrale : production 1 / 2 / 3 $ ; actif, déclenche l\'actif d\'un autre de vos bâtiments en payant son coût', () => {
    expect(production('renanda-chaudiere-centrale', 2)).toEqual({ dollars: 2 });
    let e = positionVide('actifs');
    const chaudiere = poserBatiment(e, 'renanda-chaudiere-centrale', 0, 0);
    const arsenal = poserBatiment(e, 'renanda-arsenal-du-port', 0, 5);
    e.joueurs[0].faveurs.renanda = 4;
    e = jouer(e, { type: 'activer', joueur: 0, source: arsenal.uid });
    e = choisir(e, option(e, { case: { x: 5, y: 4 } }));
    // L'Arsenal a déjà servi : la Chaudière le relance, coût payé une seconde fois.
    e = jouer(e, { type: 'activer', joueur: 0, source: chaudiere.uid });
    e = choisir(e, option(e, { case: { x: 5, y: 3 } }));
    expect(e.joueurs[0].faveurs.renanda).toBe(0);
    expect(e.pieges.map(cle).sort()).toEqual(['5,3', '5,4']);
    refus(e, { type: 'activer', joueur: 0, source: chaudiere.uid }); // une fois par tour

    // Sans de quoi payer le coût de l'actif relancé : refusé.
    const e2 = positionVide('actifs');
    const c2 = poserBatiment(e2, 'renanda-chaudiere-centrale', 0, 0);
    poserBatiment(e2, 'renanda-arsenal-du-port', 0, 5);
    e2.joueurs[0].faveurs.renanda = 1;
    refus(e2, { type: 'activer', joueur: 0, source: c2.uid });
  });

  it('renanda-port-franc : production 1 / 2 / 3 faveurs Renanda ; vos pions de sa colonne ont Vol', () => {
    expect(production('renanda-port-franc', 3)).toEqual({ dollars: 0, renanda: 3 });
    const e = positionVide('combat');
    poserBatiment(e, 'renanda-port-franc', 0, 2);
    const dans = poser(e, 'universelles-mercenaire', 0, 2, 3);
    const hors = poser(e, 'universelles-mercenaire', 0, 3, 3);
    const adverse = poser(e, 'universelles-mercenaire', 1, 2, 5);
    expect(pion(e, dans.uid)!.motsCles).toContain('Vol');
    expect(pion(e, hors.uid)!.motsCles).not.toContain('Vol');
    expect(pion(e, adverse.uid)!.motsCles).not.toContain('Vol');
  });

  it('renanda-phare-des-naufrageurs : production Renanda ou Khim Tay ; actif, attire de 2 cases un pion adverse de sa colonne, qui perd Camouflage', () => {
    expect(production('renanda-phare-des-naufrageurs', 2)).toEqual({ dollars: 0, renanda: 2 });
    let p = positionVide('actifs');
    poserBatiment(p, 'renanda-phare-des-naufrageurs', 0, 4);
    p = jusqua(p, 'actifs', 1);
    p = jusqua(p, 'production', 0);
    expect(p.productionEnAttente[0].decks).toEqual(['renanda', 'khim_tay']);

    let e = positionVide('actifs');
    const phare = poserBatiment(e, 'renanda-phare-des-naufrageurs', 0, 2);
    const cache = poser(e, 'universelles-mercenaire', 1, 2, 5);
    cache.base.motsCles.push('Camouflage');
    const ailleurs = poser(e, 'universelles-mercenaire', 1, 3, 5);
    fixerStats(e, cache, {});
    e = jouer(e, { type: 'activer', joueur: 0, source: phare.uid }); // seul pion adverse de la colonne
    expect(pion(e, cache.uid)).toMatchObject({ x: 2, y: 3 });
    expect(pion(e, cache.uid)!.motsCles).not.toContain('Camouflage');
    expect(pion(e, ailleurs.uid)).toMatchObject({ x: 3, y: 5 });
    e = jusqua(e, 'combat', 1);
    expect(pion(e, cache.uid)!.motsCles).not.toContain('Camouflage'); // définitivement
  });

  it('renanda-cale-des-pestiferes : production Renanda ou Héra ; actif, sacrifiez un pion allié pour poser 2 Bombes sur votre moitié', () => {
    expect(production('renanda-cale-des-pestiferes', 1)).toEqual({ dollars: 0, renanda: 1 });
    let e = positionVide('actifs');
    const cale = poserBatiment(e, 'renanda-cale-des-pestiferes', 0, 3);
    refus(e, { type: 'activer', joueur: 0, source: cale.uid }); // aucun pion à sacrifier
    const victime = poser(e, 'universelles-mercenaire', 0, 3, 1);
    e = jouer(e, { type: 'activer', joueur: 0, source: cale.uid });
    expect(pion(e, victime.uid)).toBeUndefined();
    expect(e.decision!.options).toHaveLength(16); // rangées 3 et 4 (hors zone de déploiement)
    e = choisir(e, option(e, { case: { x: 1, y: 2 } }));
    e = choisir(e, option(e, { case: { x: 4, y: 3 } }));
    expect(e.pieges).toEqual([
      expect.objectContaining({ x: 1, y: 2, type: 'bombe', proprietaire: 0 }),
      expect.objectContaining({ x: 4, y: 3, type: 'bombe', proprietaire: 0 }),
    ]);
  });
});

describe('Renanda : cartes épiques', () => {
  it('renanda-meerymah-tueuse-de-dieu : après une élimination, un déplacement et une attaque de plus (deux fois par tour)', () => {
    let e = positionVide('combat');
    const m = poser(e, 'renanda-meerymah-tueuse-de-dieu', 0, 3, 3);
    expect(m).toMatchObject({ atk: 6, pv: 3 });
    const e1 = poser(e, 'universelles-mercenaire', 1, 3, 4);
    const e2 = poser(e, 'universelles-mercenaire', 1, 4, 6);
    const e3 = poser(e, 'universelles-mercenaire', 1, 2, 5);
    poser(e, 'universelles-mercenaire', 1, 1, 4); // encore à portée à la fin, mais plus d'attaque
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: m.uid, cible: { pion: e1.uid } });
    expect(pion(e, e1.uid)).toBeUndefined();
    // Elle a attaqué, mais peut encore sauter en L, hors de la limite de 3 déplacements.
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: m.uid, vers: { x: 4, y: 5 } });
    expect(e.pionsDeplaces).not.toContain(m.uid);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: m.uid, cible: { pion: e2.uid } });
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: m.uid, vers: { x: 2, y: 4 } });
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: m.uid, cible: { pion: e3.uid } });
    expect([e1, e2, e3].map((p) => pion(e, p.uid))).toEqual([undefined, undefined, undefined]);
    // Troisième élimination : plus de bonus.
    expect(raisonNePeutPasAttaquer(e, pion(e, m.uid)!)).not.toBeNull();
    expect(ciblesPossibles(e, m.uid).pions).toEqual([]);
    expect(raisonNePeutPasBouger(e, pion(e, m.uid)!)).not.toBeNull();

    // Sans élimination, pas de bonus.
    let s = positionVide('combat');
    const m2 = poser(s, 'renanda-meerymah-tueuse-de-dieu', 0, 3, 3);
    const solide = poser(s, 'universelles-mercenaire', 1, 3, 4);
    fixerStats(s, solide, { pv: 20 });
    s = jouer(s, { type: 'attaquer', joueur: 0, pion: m2.uid, cible: { pion: solide.uid } });
    expect(deplacementsPossibles(s, m2.uid)).toEqual([]);
    expect(raisonNePeutPasAttaquer(s, pion(s, m2.uid)!)).not.toBeNull();
  });

  it('renanda-meerymah-tueuse-de-dieu : actif, gagne Camouflage jusqu\'à votre prochain tour', () => {
    let e = positionVide('actifs');
    const m = poser(e, 'renanda-meerymah-tueuse-de-dieu', 0, 3, 3);
    e = jouer(e, { type: 'activer', joueur: 0, source: m.uid });
    expect(pion(e, m.uid)!.motsCles).toContain('Camouflage');
    e = jusqua(e, 'combat', 1);
    expect(pion(e, m.uid)!.motsCles).toContain('Camouflage');
    e = jusqua(e, 'jeu', 0);
    expect(pion(e, m.uid)!.motsCles).not.toContain('Camouflage');
  });

  it('renanda-errol-capitaine-du-leviathan : au début de votre tour, déplacez un pion adverse d\'une case ; actif, vos pions avancent d\'une case', () => {
    let e = positionVide('actifs');
    e.joueurActif = 1;
    poser(e, 'renanda-errol-capitaine-du-leviathan', 0, 3, 1);
    const adverse = poser(e, 'universelles-mercenaire', 1, 4, 5);
    const ancre = poser(e, 'universelles-mercenaire', 1, 6, 5);
    ancre.base.motsCles.push('Ancré');
    fixerStats(e, ancre, {});
    e = jouer(e, { type: 'passer', joueur: 1 });
    e = jouer(e, { type: 'choisir_deck', joueur: 0, deck: 'hera' }, { type: 'garder_carte', joueur: 0, index: 0 });
    // Seul le pion non Ancré peut être déplacé : reste le choix de la case.
    expect(e.decision!.options.map((o) => ('case' in o ? cle(o.case) : '')).sort()).toEqual(['3,5', '4,4', '4,6', '5,5']);
    e = choisir(e, option(e, { case: { x: 4, y: 4 } }));
    expect(pion(e, adverse.uid)).toMatchObject({ x: 4, y: 4 });
    expect(pion(e, ancre.uid)).toMatchObject({ x: 6, y: 5 });
    expect(e.phase).toBe('jeu');

    let a = positionVide('actifs');
    const errol = poser(a, 'renanda-errol-capitaine-du-leviathan', 0, 3, 1);
    expect(errol).toMatchObject({ atk: 4, pv: 6 });
    const arriere = poser(a, 'universelles-mercenaire', 0, 1, 1);
    const avant = poser(a, 'universelles-mercenaire', 0, 1, 2);
    const bloque = poser(a, 'universelles-mercenaire', 0, 5, 2);
    const obstacle = poser(a, 'universelles-mercenaire', 1, 5, 3);
    a = jouer(a, { type: 'activer', joueur: 0, source: errol.uid });
    expect(pion(a, errol.uid)).toMatchObject({ x: 3, y: 2 });
    expect(pion(a, avant.uid)).toMatchObject({ x: 1, y: 3 });
    expect(pion(a, arriere.uid)).toMatchObject({ x: 1, y: 2 });
    expect(pion(a, bloque.uid)).toMatchObject({ x: 5, y: 2 });
    expect(pion(a, obstacle.uid)).toMatchObject({ x: 5, y: 3 });
  });

  it('renanda-rotas-qhat : Blindé ; après chacun de ses déplacements, repousse d\'une case les pions adverses adjacents', () => {
    let e = positionVide('combat');
    const rotas = poser(e, 'renanda-rotas-qhat', 0, 3, 1);
    expect(rotas).toMatchObject({ atk: 5, pv: 8, motsCles: ['Blindé'] });
    const devant = poser(e, 'universelles-mercenaire', 1, 3, 4);
    const gauche = poser(e, 'universelles-mercenaire', 1, 2, 3);
    const ancre = poser(e, 'universelles-mercenaire', 1, 4, 3);
    ancre.base.motsCles.push('Ancré');
    fixerStats(e, ancre, {});
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: rotas.uid, vers: { x: 3, y: 3 } });
    expect(pion(e, devant.uid)).toMatchObject({ x: 3, y: 5 });
    expect(pion(e, gauche.uid)).toMatchObject({ x: 1, y: 3 });
    expect(pion(e, ancre.uid)).toMatchObject({ x: 4, y: 3 });

    // Blindé : 2 dégâts réduits à 1.
    let b = positionVide('combat');
    const r2 = poser(b, 'renanda-rotas-qhat', 0, 3, 3);
    const attaquant = poser(b, 'universelles-mercenaire', 1, 3, 4);
    b.joueurActif = 1;
    b = jouer(b, { type: 'attaquer', joueur: 1, pion: attaquant.uid, cible: { pion: r2.uid } });
    expect(pion(b, r2.uid)!.pv).toBe(7);
  });

  it('renanda-desespoir : Camouflage ; piochez quand un pion adverse déclenche un piège ; actif, Bombe hors des zones de déploiement', () => {
    let e = positionVide('actifs');
    const desespoir = poser(e, 'renanda-desespoir', 0, 3, 1);
    expect(desespoir.motsCles).toContain('Camouflage');
    e = jouer(e, { type: 'activer', joueur: 0, source: desespoir.uid });
    expect(e.decision!.options).toHaveLength(32);
    e = choisir(e, option(e, { case: { x: 4, y: 4 } }));
    expect(e.pieges).toEqual([expect.objectContaining({ x: 4, y: 4, type: 'bombe', proprietaire: 0 })]);
    const passant = poser(e, 'universelles-mercenaire', 1, 4, 5);
    fixerStats(e, passant, { pv: 10 });
    e = jusqua(e, 'combat', 1);
    const main = e.joueurs[0].main.length;
    e = jouer(e, { type: 'deplacer', joueur: 1, pion: passant.uid, vers: { x: 4, y: 4 } });
    expect(pion(e, passant.uid)!.pv).toBe(7);
    expect(e.decision?.joueur).toBe(0); // le propriétaire du Désespoir choisit le deck
    const dessus = e.decks.filitus[0];
    e = choisir(e, option(e, { deck: 'filitus' }));
    expect(e.joueurs[0].main).toHaveLength(main + 1);
    expect(e.joueurs[0].main.at(-1)).toEqual(dessus);
  });

  it('renanda-archiviste-chrono : quand il élimine sa cible, il se téléporte sur sa case', () => {
    let e = positionVide('combat');
    const archiviste = poser(e, 'renanda-archiviste-chrono', 0, 2, 2);
    expect(archiviste).toMatchObject({ atk: 6, pv: 3 });
    const cible = poser(e, 'universelles-mercenaire', 1, 4, 4);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: archiviste.uid, cible: { pion: cible.uid } });
    expect(pion(e, cible.uid)).toBeUndefined();
    expect(pion(e, archiviste.uid)).toMatchObject({ x: 4, y: 4 });

    // Cible survivante : il ne bouge pas.
    let s = positionVide('combat');
    const a2 = poser(s, 'renanda-archiviste-chrono', 0, 2, 2);
    const solide = poser(s, 'universelles-mercenaire', 1, 4, 4);
    fixerStats(s, solide, { pv: 20 });
    s = jouer(s, { type: 'attaquer', joueur: 0, pion: a2.uid, cible: { pion: solide.uid } });
    expect(pion(s, a2.uid)).toMatchObject({ x: 2, y: 2 });
  });

  it('renanda-archiviste-chrono : actif, se téléporte sur la case où il se trouvait au début de votre tour', () => {
    let e = positionVide('actifs');
    const archiviste = poser(e, 'renanda-archiviste-chrono', 0, 2, 2);
    e = jusqua(e, 'combat', 0);
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: archiviste.uid, vers: { x: 4, y: 4 } });
    e = jouer(e, { type: 'passer', joueur: 0 });
    e = jouer(e, { type: 'activer', joueur: 0, source: archiviste.uid });
    expect(pion(e, archiviste.uid)).toMatchObject({ x: 2, y: 2 });
  });

  it('renanda-leviathan-d-acier : à sa mort, vous pouvez payer 6 $ pour le réinvoquer sur sa case', () => {
    const preparer = (dollars: number) => {
      let e = positionVide('combat');
      const lev = poser(e, 'renanda-leviathan-d-acier', 1, 3, 4);
      expect(lev).toMatchObject({ atk: 6, pv: 6 });
      const tueur = poser(e, 'renanda-chevalier', 0, 3, 3);
      fixerStats(e, tueur, { atk: 10 });
      e.joueurs[1].dollars = dollars;
      e = jouer(e, { type: 'attaquer', joueur: 0, pion: tueur.uid, cible: { pion: lev.uid } });
      expect(pion(e, lev.uid)).toBeUndefined();
      return e;
    };
    const leviathans = (e: Etat) => e.pions.filter((p) => p.modele === 'renanda-leviathan-d-acier');

    let e = preparer(7);
    expect(e.decision).toMatchObject({ joueur: 1, facultatif: true });
    e = choisir(e, 0);
    expect(e.joueurs[1].dollars).toBe(1);
    expect(leviathans(e)).toEqual([expect.objectContaining({ x: 3, y: 4, pv: 6, atk: 6, proprietaire: 1 })]);

    // Il refuse : pas de réinvocation, pas de paiement.
    e = choisir(preparer(7), -1);
    expect(e.joueurs[1].dollars).toBe(7);
    expect(leviathans(e)).toEqual([]);

    // Moins de 6 $ : rien n'est proposé.
    e = preparer(5);
    expect(e.decision).toBeNull();
    expect(leviathans(e)).toEqual([]);
    expect(e.joueurs[1].dollars).toBe(5);
  });

  it('renanda-saboteuse : Camouflage ; vos pièges infligent +2 dégâts ; actif, Bombe sur une case à 3 cases ou moins', () => {
    let e = positionVide('actifs');
    const sab = poser(e, 'renanda-saboteuse', 0, 3, 3);
    expect(sab.motsCles).toContain('Camouflage');
    e = jouer(e, { type: 'activer', joueur: 0, source: sab.uid });
    const options = e.decision!.options.map((o) => ('case' in o ? o.case : null)).filter((c): c is Case => !!c);
    expect(options.every((c) => Math.abs(c.x - 3) + Math.abs(c.y - 3) <= 3 && c.y >= 2 && c.y <= 5)).toBe(true);
    expect(options.map(cle)).not.toContain('3,3');
    e = choisir(e, option(e, { case: { x: 3, y: 5 } }));
    const passant = poser(e, 'universelles-mercenaire', 1, 3, 6);
    fixerStats(e, passant, { pv: 10 });
    e = jusqua(e, 'combat', 1);
    e = jouer(e, { type: 'deplacer', joueur: 1, pion: passant.uid, vers: { x: 3, y: 5 } });
    expect(pion(e, passant.uid)!.pv).toBe(10 - 3 - 2);
  });

  it.todo('renanda-rouage-sacre : à tester après les réponses de Julian du 10/12');

  it('renanda-bordee : tous vos pions gagnent Double attaque ce tour', () => {
    let e = positionVide('jeu');
    const a = poser(e, 'universelles-mercenaire', 0, 2, 3);
    const b = poser(e, 'universelles-mercenaire', 0, 5, 3);
    const ca = poser(e, 'universelles-mercenaire', 1, 2, 4);
    const cb = poser(e, 'universelles-mercenaire', 1, 5, 4);
    for (const p of [ca, cb]) fixerStats(e, p, { pv: 10 });
    e = jouerCarte(e, 'renanda-bordee');
    expect(pion(e, ca.uid)!.motsCles).not.toContain('Double attaque');
    e = jouer(e, { type: 'passer', joueur: 0 });
    for (const [p, c] of [[a, ca], [b, cb]]) {
      e = jouer(e, { type: 'attaquer', joueur: 0, pion: p.uid, cible: { pion: c.uid } }, { type: 'attaquer', joueur: 0, pion: p.uid, cible: { pion: c.uid } });
    }
    expect([ca, cb].map((p) => pion(e, p.uid)!.pv)).toEqual([6, 6]);
    e = jusqua(e, 'combat', 1);
    expect(pion(e, a.uid)!.motsCles).not.toContain('Double attaque');
  });

  it('renanda-savoir-multiple : piochez une carte par type de faveur possédé (4 au maximum)', () => {
    const jouerAvec = (faveurs: Record<string, number>) => {
      let e = positionVide('jeu');
      Object.assign(e.joueurs[0].faveurs, faveurs);
      const uid = donnerCarte(e, 0, 'renanda-savoir-multiple');
      const main = e.joueurs[0].main.length - 1;
      e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
      let pioches = 0;
      while (e.decision) { e = choisir(e, option(e, { deck: 'hera' })); pioches++; }
      return { pioches, main: e.joueurs[0].main.length - main };
    };
    // Faveurs après paiement (2 Renanda, 2 Khim Tay, 2 Filitus) : comptées une fois la carte payée.
    expect(jouerAvec({ renanda: 2, khim_tay: 2, filitus: 2, hera: 0 })).toEqual({ pioches: 0, main: 0 });
    expect(jouerAvec({ renanda: 3, khim_tay: 2, filitus: 2, hera: 0 })).toEqual({ pioches: 1, main: 1 });
    expect(jouerAvec({ renanda: 3, khim_tay: 3, filitus: 3, hera: 5 })).toEqual({ pioches: 4, main: 4 });
  });

  it('renanda-grande-maree : repousse tous les pions adverses de 3 cases vers leur camp, puis vos pions avancent de 2 cases', () => {
    let e = positionVide('jeu');
    const e1 = poser(e, 'universelles-mercenaire', 1, 3, 4);
    const e2 = poser(e, 'universelles-mercenaire', 1, 5, 5);
    const ancre = poser(e, 'universelles-mercenaire', 1, 1, 3);
    ancre.base.motsCles.push('Ancré');
    fixerStats(e, ancre, {});
    const a = poser(e, 'universelles-mercenaire', 0, 3, 1);
    const b = poser(e, 'universelles-mercenaire', 0, 1, 1);
    e = jouerCarte(e, 'renanda-grande-maree');
    expect(pion(e, e1.uid)).toMatchObject({ x: 3, y: 7 });
    expect(pion(e, e2.uid)).toMatchObject({ x: 5, y: 7 });
    expect(pion(e, ancre.uid)).toMatchObject({ x: 1, y: 3 });
    expect(pion(e, a.uid)).toMatchObject({ x: 3, y: 3 });
    expect(pion(e, b.uid)).toMatchObject({ x: 1, y: 2 }); // arrêté devant le pion Ancré
  });

  it('renanda-docks-avances : production 1 / 2 / 3 faveurs Renanda ; votre 3e rangée devient une zone de déploiement', () => {
    expect(production('renanda-docks-avances', 2)).toEqual({ dollars: 0, renanda: 2 });
    let e = positionVide('jeu');
    const merc = modele('universelles-mercenaire');
    expect(casesDePose(e, 0, merc).some((c) => c.y === 2)).toBe(false);
    poserBatiment(e, 'renanda-docks-avances', 0, 1);
    poserBatiment(e, 'renanda-docks-avances', 1, 1);
    expect(casesDePose(e, 0, merc).filter((c) => c.y === 2)).toHaveLength(8);
    expect(casesDePose(e, 0, merc).some((c) => c.y === 5)).toBe(false); // la 3e rangée adverse reste à l'adversaire
    e = jouerCarte(e, 'universelles-mercenaire', { case: { x: 4, y: 2 } });
    expect(e.pions.some((p) => p.x === 4 && p.y === 2 && p.proprietaire === 0)).toBe(true);
  });

  it('renanda-horloge-du-monde : production 1 / 2 / 3 $ ; actif, les cartes du deck choisi coûtent 2 faveurs de moins jusqu\'à la fin de votre prochain tour', () => {
    expect(production('renanda-horloge-du-monde', 1)).toEqual({ dollars: 1 });
    let e = positionVide('actifs');
    const horloge = poserBatiment(e, 'renanda-horloge-du-monde', 0, 0);
    const tour = { uid: 'x1', modele: 'hera-tour' }; // 3 faveurs Héra
    const dynamite = { uid: 'x2', modele: 'renanda-dynamite' }; // 2 faveurs Renanda
    e = jouer(e, { type: 'activer', joueur: 0, source: horloge.uid });
    e = choisir(e, option(e, { deck: 'hera' }));
    expect(coutCarte(e, 0, tour).faveurs).toEqual({ hera: 1 });
    expect(coutCarte(e, 0, dynamite).faveurs).toEqual({ renanda: 2 });
    expect(coutCarte(e, 1, tour).faveurs).toEqual({ hera: 3 }); // pas pour l'adversaire
    e = jusqua(e, 'jeu', 0);
    expect(coutCarte(e, 0, tour).faveurs).toEqual({ hera: 1 });
    // Une carte jouée ne consomme pas la réduction.
    e.joueurs[0].faveurs.hera = 1;
    const uid = donnerCarte(e, 0, 'hera-tour');
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 6, y: 0 } });
    expect(e.joueurs[0].faveurs.hera).toBe(0);
    expect(coutCarte(e, 0, tour).faveurs).toEqual({ hera: 1 });
    // Fin de votre prochain tour : terminé.
    e = jusqua(e, 'jeu', 1);
    expect(coutCarte(e, 0, tour).faveurs).toEqual({ hera: 3 });
  });
});
