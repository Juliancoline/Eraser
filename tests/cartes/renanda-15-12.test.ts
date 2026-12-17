// Cartes de Renanda créées ou refaites dans l'atelier le 15/12/2026 : un test par carte, qui joue l'effet traduit
// (data/effets/renanda.json). Les cartes déjà testées dans renanda-communes et renanda-rares-epiques y restent.

import { describe, expect, it } from 'vitest';
import { appliquer } from '../../src/moteur/partie.ts';
import { DECKS, ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Case, Etat, IdJoueur, Phase } from '../../src/moteur/types.ts';
import { choisir, donnerCarte, fixerStats, jouer, option, pion, poser, poserBatiment, positionVide, TEMOIN } from '../aide.ts';

/** Fait avancer la partie (pioche, production, passer) jusqu'à la phase demandée du joueur demandé. */
function jusqua(e: Etat, phase: Phase, joueur: IdJoueur): Etat {
  for (let garde = 0; garde < 40; garde++) {
    if (e.phase === phase && e.joueurActif === joueur && !e.decision) return e;
    if (e.decision) throw new Error(`Choix inattendu : ${e.decision.consigne}`);
    const j = e.joueurActif;
    let a: Action;
    if (e.phase === 'pioche') {
      a = e.pioche ? { type: 'garder_carte', joueur: j, index: 0 } : { type: 'piocher', joueur: j };
    } else if (e.phase === 'production') {
      const p = e.productionEnAttente[0];
      a = { type: 'choisir_production', joueur: j, batiment: p.batiment, deck: p.decks[0] };
    } else a = { type: 'passer', joueur: j };
    e = appliquer(e, a).etat;
  }
  throw new Error(`Phase ${phase} du joueur ${joueur} jamais atteinte.`);
}

/** Joue une carte du joueur 0 (faveurs et PO fournies). */
function jouerCarte(e: Etat, id: string, extra: { case?: Case } = {}): Etat {
  for (const d of DECKS) e.joueurs[0].faveurs[d] += 10;
  e.joueurs[0].dollars += 10;
  const uid = donnerCarte(e, 0, id);
  return jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, ...extra });
}

const refus = (e: Etat, a: Action) => expect(() => appliquer(e, a)).toThrow(ErreurRegle);
const cle = (c: Case) => `${c.x},${c.y}`;
/** Pose un piège sur une case, pour l'un ou l'autre joueur. */
const pieger = (e: Etat, proprietaire: IdJoueur, c: Case, type = 'bombe') =>
  e.pieges.push({ uid: `g${e.prochainUid++}`, proprietaire, x: c.x, y: c.y, type, source: 'test' });

describe('Renanda : cartes du 15/12/2026', () => {
  it('renanda-baie-des-epices (Océan Nash, ex-Laboratoire Desäng) : production 1 / 2 / 3 faveurs Renanda ; actif, payez 2 faveurs Renanda pour que vos pions Nash Mur gagnent +1 ATK', () => {
    let p = positionVide('actifs');
    poserBatiment(p, 'renanda-baie-des-epices', 0, 4, 2);
    p = jusqua(p, 'actifs', 1);
    const avant = p.joueurs[0].faveurs.renanda;
    p = jusqua(p, 'jeu', 0);
    expect(p.joueurs[0].faveurs.renanda - avant).toBe(2);

    let e = positionVide('actifs');
    const ocean = poserBatiment(e, 'renanda-baie-des-epices', 0, 4);
    const nash = poser(e, 'renanda-mecanicienne-de-bord', 0, 2, 1); // Nash Mur 1/1
    const autre = poser(e, TEMOIN, 0, 3, 1);
    const adverse = poser(e, 'renanda-mecanicienne-de-bord', 1, 2, 6);
    e.joueurs[0].dollars = 10;
    e.joueurs[0].faveurs.renanda = 1;
    refus(e, { type: 'activer', joueur: 0, source: ocean.uid });
    e.joueurs[0].faveurs.renanda = 2;
    e = jouer(e, { type: 'activer', joueur: 0, source: ocean.uid });
    expect(e.joueurs[0].faveurs.renanda).toBe(0);
    expect(e.joueurs[0].dollars).toBe(10);
    expect([nash, autre, adverse].map((q) => pion(e, q.uid)!.atk)).toEqual([2, 2, 1]);
    e = jusqua(e, 'jeu', 0);
    expect(pion(e, nash.uid)!.atk).toBe(2); // pour toujours
  });

  it('renanda-champ-de-mines (Champ de mines) : posez 3 pièges Bombe, n\'importe où sur le plateau', () => {
    let e = positionVide('jeu');
    poser(e, TEMOIN, 1, 0, 7);
    e = jouerCarte(e, 'renanda-champ-de-mines');
    expect(e.joueurs[0].faveurs.renanda).toBe(7); // 3 faveurs Renanda
    expect(e.decision!.options).toHaveLength(63); // toute case libre, zones de déploiement comprises
    for (const c of [{ x: 1, y: 1 }, { x: 4, y: 4 }, { x: 6, y: 7 }]) e = choisir(e, option(e, { case: c }));
    expect(e.pieges.map((g) => `${g.x},${g.y},${g.type},${g.proprietaire}`).sort()).toEqual(['1,1,bombe,0', '4,4,bombe,0', '6,7,bombe,0']);
  });

  it('renanda-homme-de-science (Homme de science) : chaque fois qu\'un pion adverse déclenche un de vos pièges Bombe, piochez 1 carte', () => {
    const depart = positionVide('combat');
    const savant = poser(depart, 'renanda-homme-de-science', 0, 0, 0);
    expect(savant).toMatchObject({ atk: 2, pv: 2 });
    const marcheur = poser(depart, TEMOIN, 1, 3, 6);
    fixerStats(depart, marcheur, { pv: 10 });
    depart.joueurActif = 1;
    const marche = (e: Etat) => jouer(e, { type: 'deplacer', joueur: 1, pion: marcheur.uid, vers: { x: 3, y: 5 } });
    const main = depart.joueurs[0].main.length;

    // Piège de son propriétaire, déclenché par un pion adverse : 1 carte.
    let e = structuredClone(depart);
    pieger(e, 0, { x: 3, y: 5 });
    e = marche(e);
    expect(pion(e, marcheur.uid)!.pv).toBe(7);
    expect(e.joueurs[0].main.length).toBe(main + 1);

    // Piège posé par l'adversaire lui-même : rien (réponse de Julian du 17/12/2026 : « uniquement vos pièges »).
    e = structuredClone(depart);
    pieger(e, 1, { x: 3, y: 5 });
    e = marche(e);
    expect(pion(e, marcheur.uid)!.pv).toBe(7);
    expect(e.joueurs[0].main.length).toBe(main);

    // Un autre piège que la Bombe (Baril) : rien.
    e = structuredClone(depart);
    pieger(e, 0, { x: 3, y: 5 }, 'baril');
    e = marche(e);
    expect(e.joueurs[0].main.length).toBe(main);

    // Un de ses pions qui déclenche une Bombe : rien.
    e = positionVide('combat');
    poser(e, 'renanda-homme-de-science', 0, 0, 0);
    const allie = poser(e, TEMOIN, 0, 3, 1);
    fixerStats(e, allie, { pv: 10 });
    pieger(e, 1, { x: 3, y: 2 });
    const m0 = e.joueurs[0].main.length;
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: allie.uid, vers: { x: 3, y: 2 } });
    expect(pion(e, allie.uid)!.pv).toBe(7);
    expect(e.joueurs[0].main.length).toBe(m0);
  });

  it('renanda-ingenieur-en-chef (Qhaaris - L\'harmonie) : actif, vos pions Nash Mur gagnent +1 ATK ; actif, vos pions Humain gagnent +1 ATK', () => {
    const depart = positionVide('actifs');
    const q = poser(depart, 'renanda-ingenieur-en-chef', 0, 3, 1);
    expect(q).toMatchObject({ atk: 4, pv: 4 });
    expect(q.deplacement).toMatchObject({ cases: 1 });
    const nash = poser(depart, 'renanda-mecanicienne-de-bord', 0, 5, 1); // Nash Mur 1/1
    const humain = poser(depart, 'renanda-chevalier', 0, 6, 1); // Humain
    const autre = poser(depart, 'jeton-araignee', 0, 7, 1); // ni Nash Mur ni Humain
    const adverse = poser(depart, 'renanda-chevalier', 1, 6, 6);
    // Premier actif : les Nash Mur.
    let e = jouer(depart, { type: 'activer', joueur: 0, source: q.uid, capacite: 0 });
    expect([q, nash, humain, autre, adverse].map((x) => pion(e, x.uid)!.atk)).toEqual([4, 2, 2, 2, 2]);
    // Second actif : les Humains.
    e = jouer(structuredClone(depart), { type: 'activer', joueur: 0, source: q.uid, capacite: 1 });
    expect([q, nash, humain, autre, adverse].map((x) => pion(e, x.uid)!.atk)).toEqual([4, 1, 3, 2, 2]);
  });

  it('renanda-oracle-mecanique (Filia Arfirus) : Voyance, Bouclier ; actif, téléporte un pion ou Empereur sur la case qu\'il occupait au début du dernier tour de son joueur', () => {
    let e = positionVide('combat');
    const oracle = poser(e, 'renanda-oracle-mecanique', 0, 0, 1);
    expect(oracle).toMatchObject({ atk: 5, pv: 3 });
    expect(oracle.motsCles).toEqual(expect.arrayContaining(['Voyance', 'Bouclier']));
    const coureur = poser(e, TEMOIN, 1, 3, 6);
    const empereur = poser(e, 'empereur', 1, 5, 6, 'faux');
    // Début du tour du joueur 1 : chacun de ses pions note sa case.
    for (const q of [coureur, empereur]) q.caseDebutTour = { x: q.x, y: q.y };
    e.joueurActif = 1;
    e = jouer(e, { type: 'deplacer', joueur: 1, pion: coureur.uid, vers: { x: 3, y: 4 } });
    e = jouer(e, { type: 'deplacer', joueur: 1, pion: empereur.uid, vers: { x: 5, y: 5 } });
    // Puis un déplacement forcé : la case de départ du tour compte, pas celle d'avant le dernier déplacement.
    Object.assign(pion(e, coureur.uid)!, { x: 2, y: 4 });
    e.joueurActif = 0;
    e.phase = 'actifs';

    // Le pion revient sur sa case du début de son tour.
    let r = jouer(e, { type: 'activer', joueur: 0, source: oracle.uid });
    r = choisir(r, option(r, { pion: coureur.uid }));
    expect(cle(pion(r, coureur.uid)!)).toBe('3,6');
    // Un Empereur aussi.
    r = jouer(e, { type: 'activer', joueur: 0, source: oracle.uid });
    r = choisir(r, option(r, { pion: empereur.uid }));
    expect(cle(pion(r, empereur.uid)!)).toBe('5,6');
    // Sa case du début du tour est occupée : il ne bouge pas.
    const bloqueur = poser(e, TEMOIN, 0, 3, 6);
    r = jouer(e, { type: 'activer', joueur: 0, source: oracle.uid });
    r = choisir(r, option(r, { pion: coureur.uid }));
    expect(cle(pion(r, coureur.uid)!)).toBe('2,4');
    expect(cle(pion(r, bloqueur.uid)!)).toBe('3,6');
    // Un pion arrivé depuis le début du tour de son joueur n'a pas de case de départ : il ne bouge pas.
    const nouveau = poser(e, TEMOIN, 1, 6, 5);
    r = jouer(e, { type: 'activer', joueur: 0, source: oracle.uid });
    r = choisir(r, option(r, { pion: nouveau.uid }));
    expect(cle(pion(r, nouveau.uid)!)).toBe('6,5');
  });

  it('renanda-prototype-n-14 (Prototype n°14) : 1 charge à la fin de chacun de vos tours ; actif, 1 dégât par charge à un pion adverse adjacent, puis il est sacrifié', () => {
    let e = positionVide('actifs');
    const proto = poser(e, 'renanda-prototype-n-14', 0, 3, 3);
    expect(proto).toMatchObject({ atk: 0, pv: 2 });
    const voisin = poser(e, TEMOIN, 1, 3, 4);
    const loin = poser(e, TEMOIN, 1, 5, 5);
    for (const q of [voisin, loin]) fixerStats(e, q, { pv: 10 });
    // Deux fins de votre tour (pas celles de l'adversaire) : 2 charges.
    e = jusqua(e, 'actifs', 1);
    expect(pion(e, proto.uid)!.compte).toBe(1);
    e = jusqua(e, 'actifs', 0);
    expect(pion(e, proto.uid)!.compte).toBe(1);
    e = jusqua(e, 'actifs', 1);
    e = jusqua(e, 'actifs', 0);
    expect(pion(e, proto.uid)!.compte).toBe(2);
    e = jouer(e, { type: 'activer', joueur: 0, source: proto.uid });
    expect(e.decision?.options ?? [{ pion: voisin.uid }]).toHaveLength(1); // seul le pion adverse adjacent
    if (e.decision) e = choisir(e, option(e, { pion: voisin.uid }));
    expect(pion(e, voisin.uid)!.pv).toBe(8);
    expect(pion(e, loin.uid)!.pv).toBe(10);
    expect(pion(e, proto.uid)).toBeUndefined();
  });

  it('renanda-tamponneuse (Tentacules du Kraken) : Vol, Rapide, Bouclier ; actif, repousse de 2 cases tous les pions et Empereurs adjacents, des deux camps', () => {
    let e = positionVide('actifs');
    const tamp = poser(e, 'renanda-tamponneuse', 0, 3, 3);
    expect(tamp).toMatchObject({ atk: 1, pv: 1 });
    expect(tamp.motsCles).toEqual(expect.arrayContaining(['Vol', 'Rapide', 'Bouclier']));
    const haut = poser(e, TEMOIN, 1, 3, 4);
    const gauche = poser(e, TEMOIN, 0, 2, 3);
    const droite = poser(e, TEMOIN, 1, 4, 3);
    const mur = poser(e, TEMOIN, 1, 6, 3); // la poussée vers la droite bute après 1 case
    const diag = poser(e, TEMOIN, 1, 4, 4);
    const empereur = poser(e, 'empereur', 1, 3, 2, 'faux');
    for (const q of [haut, gauche, droite, mur, diag]) fixerStats(e, q, { pv: 10 });
    e = jouer(e, { type: 'activer', joueur: 0, source: tamp.uid });
    expect(cle(pion(e, haut.uid)!)).toBe('3,6');
    expect(cle(pion(e, gauche.uid)!)).toBe('0,3');
    expect(pion(e, droite.uid)).toMatchObject({ x: 5, y: 3, pv: 9 }); // 1 case manquante : 1 dégât
    expect(pion(e, mur.uid)!.pv).toBe(10); // 1 - 1 : rien derrière
    expect(cle(pion(e, diag.uid)!)).toBe('4,4');
    expect(cle(pion(e, empereur.uid)!)).toBe('3,0'); // les Empereurs aussi (réponse de Julian du 17/12/2026)
  });

  it('renanda-vizius-dieu-serpent (Vizius - Dieu Serpent) : Double attaque, Hâte ; après avoir attaqué, repousse sa cible de 3 cases puis avance de 3 cases vers elle', () => {
    let e = positionVide('combat');
    const vizius = poser(e, 'renanda-vizius-dieu-serpent', 0, 3, 1);
    expect(vizius).toMatchObject({ atk: 1, pv: 4 });
    expect(vizius.motsCles).toEqual(['Double attaque', 'Hâte']);
    const cible = poser(e, TEMOIN, 1, 3, 2);
    fixerStats(e, cible, { pv: 10 });
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: vizius.uid, cible: { pion: cible.uid } });
    expect(pion(e, cible.uid)).toMatchObject({ x: 3, y: 5, pv: 9 });
    expect(cle(pion(e, vizius.uid)!)).toBe('3,4'); // collé à sa cible
    // Double attaque : il frappe encore, et la repousse de nouveau.
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: vizius.uid, cible: { pion: cible.uid } });
    expect(pion(e, cible.uid)).toMatchObject({ x: 3, y: 7 });
    expect(pion(e, cible.uid)!.pv).toBe(7); // 1 dégât, puis 1 case manquante de poussée bloquée
    expect(cle(pion(e, vizius.uid)!)).toBe('3,6');
  });
});
