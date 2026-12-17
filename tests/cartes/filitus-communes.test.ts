// Un test par carte commune du deck Filitus : chaque effet (texte de la carte, traduit dans data/effets/filitus.json)
// produit bien ce qu'il dit dans le moteur.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { pionEn } from '../../src/moteur/geometrie.ts';
import {
  appliquer, casesDePose, ciblesPossibles, deplacementsPossibles, joueurAttendu, raisonNePeutPasActiver,
} from '../../src/moteur/partie.ts';
import { ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Etat, IdJoueur } from '../../src/moteur/types.ts';
import { TEMOIN, donnerCarte, jouer, option, pion, poser, poserBatiment, positionVide } from '../aide.ts';

const erreur = (etat: Etat, action: Action) => expect(() => appliquer(etat, action)).toThrow(ErreurRegle);

/** Répond au choix en attente s'il y en a un (une option unique est choisie automatiquement par le moteur). */
function repondre(e: Etat, quoi: Parameters<typeof option>[1]): Etat {
  if (!e.decision) return e;
  return jouer(e, { type: 'choisir', joueur: e.decision.joueur, option: option(e, quoi) });
}

/** Fait avancer la partie (pioche dans le premier deck autorisé, passe les phases) jusqu'à la phase et au joueur voulus. */
function passerJusqua(e: Etat, phase: Etat['phase'], joueur: IdJoueur): Etat {
  for (let garde = 0; garde < 40 && !(e.phase === phase && e.joueurActif === joueur); garde++) {
    const j = joueurAttendu(e);
    if (e.decision) throw new Error(`Choix inattendu : ${e.decision.consigne}`);
    if (e.phase === 'pioche') {
      if (!e.pioche) e = jouer(e, { type: 'piocher', joueur: j });
      else e = jouer(e, { type: 'garder_carte', joueur: j, index: 0 });
    } else if (e.phase === 'defausse') {
      const n = e.joueurs[j].main.length - e.options.tailleMainMax;
      e = jouer(e, { type: 'defausser', joueur: j, cartes: e.joueurs[j].main.slice(0, n).map((c) => c.uid) });
    } else e = jouer(e, { type: 'passer', joueur: j });
  }
  expect(e.phase).toBe(phase);
  expect(e.joueurActif).toBe(joueur);
  return e;
}

const batiment = (e: Etat, uid: string) => e.batiments.find((b) => b.uid === uid);
const ARBRE = 'jeton-arbre-gardien';
const arbres = (e: Etat, j: IdJoueur) => e.pions.filter((p) => p.modele === ARBRE && p.proprietaire === j);

describe('Cartes communes de Filitus', () => {
  // ------------------------------------------------------------------ pions

  it('filitus-chevalier (Dryade) : à sa mort, un jeton Arbre apparaît sur sa case', () => {
    let e = positionVide('combat');
    // Rangée 5 de son camp : l'Arbre du Chevalier apparaît sur sa case, même hors des 4 premières rangées.
    const c = poser(e, 'filitus-chevalier', 1, 3, 3);
    expect(c).toMatchObject({ atk: 2, pv: 4, pvMax: 4 });
    const g = poser(e, 'filitus-guerrier', 0, 3, 2); // 4 ATK
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: g.uid, cible: { pion: c.uid } });
    expect(e.decision).toBeNull();
    expect(pion(e, c.uid)).toBeUndefined();
    const arbre = pionEn(e, 3, 3)!;
    expect(arbre).toMatchObject({ modele: ARBRE, proprietaire: 1, atk: 0, pv: 4, carte: null });
    expect(arbre.types).toContain('Pion bâtiment');
    expect(arbres(e, 1)).toHaveLength(1);
    // L'Arbre est immobile et n'attaque pas.
    e = passerJusqua(e, 'combat', 1);
    expect(deplacementsPossibles(e, arbre.uid)).toEqual([]);
    expect(ciblesPossibles(e, arbre.uid).pions).toEqual([]);
    // Un Chevalier qui survit ne laisse rien.
    let f = positionVide('combat');
    const c2 = poser(f, 'filitus-chevalier', 1, 3, 3);
    const a = poser(f, TEMOIN, 0, 3, 2); // 2 ATK
    f = jouer(f, { type: 'attaquer', joueur: 0, pion: a.uid, cible: { pion: c2.uid } });
    expect(pion(f, c2.uid)!.pv).toBe(2);
    expect(arbres(f, 1)).toHaveLength(0);
  });

  it('filitus-guerrier (Soldat Haut-Homme) : Bouclier (16/12/2026, Blindé auparavant)', () => {
    let e = positionVide('combat');
    const g = poser(e, 'filitus-guerrier', 1, 3, 4);
    expect(g).toMatchObject({ atk: 4, pv: 3 });
    expect(g.motsCles).toEqual(['Bouclier']);
    expect(modele('filitus-guerrier').capacites).toEqual([]);
    // La première attaque est annulée, la suivante passe en entier.
    const a = poser(e, TEMOIN, 0, 3, 3);
    const b = poser(e, TEMOIN, 0, 2, 4);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: a.uid, cible: { pion: g.uid } });
    expect(pion(e, g.uid)!.pv).toBe(3);
    expect(pion(e, g.uid)!.motsCles).not.toContain('Bouclier');
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: b.uid, cible: { pion: g.uid } });
    expect(pion(e, g.uid)!.pv).toBe(1);
  });

  it('filitus-archer (Archer) : portée de 2 à 4 cases ; actif, gagnez 1 faveur Filitus', () => {
    let e = positionVide('actifs');
    const a = poser(e, 'filitus-archer', 0, 0, 0);
    expect(a).toMatchObject({ atk: 2, pv: 1 });
    expect(modele('filitus-archer').portee).toMatchObject({ cases: 4, min: 2 });
    const avant = e.joueurs[0].faveurs.filitus;
    e = jouer(e, { type: 'activer', joueur: 0, source: a.uid });
    expect(e.decision).toBeNull();
    expect(e.joueurs[0].faveurs.filitus).toBe(avant + 1);
    // Une fois par tour : l'actif est utilisé.
    expect(raisonNePeutPasActiver(e, a.uid)).not.toBeNull();
    // Portée 2-4 : un pion adjacent n'est pas une cible, un pion à 2 cases l'est.
    const f = positionVide('combat');
    const a2 = poser(f, 'filitus-archer', 0, 3, 1);
    const contact = poser(f, TEMOIN, 1, 3, 2);
    const loin = poser(f, TEMOIN, 1, 5, 1);
    expect(ciblesPossibles(f, a2.uid).pions).toEqual([loin.uid]);
    expect(ciblesPossibles(f, a2.uid).pions).not.toContain(contact.uid);
  });

  it("filitus-frere-soigneur (Ionde des jungles) : traverse les jetons Arbre comme s'il avait Vol, pas les autres pions", () => {
    const e = positionVide('combat');
    const f = poser(e, 'filitus-frere-soigneur', 0, 3, 2);
    expect(f).toMatchObject({ atk: 5, pv: 4 });
    expect(modele('filitus-frere-soigneur').deplacement).toMatchObject({ cases: 3 });
    // Un Arbre (le sien ou celui de l'adversaire) se traverse ; il ne peut pas s'y arrêter.
    poser(e, 'jeton-arbre-gardien', 0, 3, 3);
    poser(e, 'jeton-arbre-gardien', 1, 2, 2);
    const cases = deplacementsPossibles(e, f.uid);
    expect(cases).toEqual(expect.arrayContaining([{ x: 3, y: 4 }, { x: 3, y: 5 }, { x: 1, y: 2 }, { x: 0, y: 2 }]));
    expect(cases).not.toContainEqual({ x: 3, y: 3 });
    // Un autre pion l'arrête.
    poser(e, TEMOIN, 1, 4, 2);
    expect(deplacementsPossibles(e, f.uid)).not.toContainEqual({ x: 5, y: 2 });
  });

  it('filitus-rempart (Porte verte) : une seule case depuis le 17/12/2026, Ancré ; vos pions peuvent le traverser', () => {
    let e = positionVide('jeu');
    const uid = donnerCarte(e, 0, 'filitus-rempart');
    e.joueurs[0].faveurs.filitus = 2;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 7, y: 0 } }); // au bord : il tient sur une case
    const r = e.pions.find((p) => p.modele === 'filitus-rempart')!;
    expect(r).toMatchObject({ largeur: 1, atk: 0, pv: 6, x: 7, y: 0 });
    expect(r.motsCles).toEqual(['Ancré']);
    expect(pionEn(e, 6, 0)).toBeUndefined();
    // Plus de Blindé (16/12/2026) : une attaque de 2 en inflige 2.
    e.phase = 'combat';
    // Vos pions le traversent (16/12/2026), pas ceux de l'adversaire ; on ne s'arrête pas dessus.
    const t = positionVide('combat');
    poser(t, 'filitus-rempart', 0, 4, 3);
    const allie = poser(t, TEMOIN, 0, 4, 2); // 2 V
    expect(deplacementsPossibles(t, allie.uid)).toContainEqual({ x: 4, y: 4 });
    expect(deplacementsPossibles(t, allie.uid)).not.toContainEqual({ x: 4, y: 3 });
    const ennemi = poser(t, TEMOIN, 1, 4, 4);
    t.joueurActif = 1;
    expect(deplacementsPossibles(t, ennemi.uid)).not.toContainEqual({ x: 4, y: 2 });
    const archer = poser(e, 'filitus-archer', 1, 7, 4);
    e.joueurActif = 1;
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: archer.uid, cible: { pion: r.uid } });
    expect(pion(e, r.uid)!.pv).toBe(4);
  });

  it('filitus-baliste (Racine vivante) : pion bâtiment immobile, Ancré, Magnétique', () => {
    const e = positionVide('combat');
    const b = poser(e, 'filitus-baliste', 1, 3, 4);
    expect(b).toMatchObject({ atk: 0, pv: 8 });
    expect(b.motsCles).toEqual(expect.arrayContaining(['Ancré', 'Magnétique']));
    expect(b.types).toContain('Pion bâtiment');
    expect(modele('filitus-baliste').capacites).toEqual([]);
    // Magnétique : un pion adverse adjacent ne bouge plus ; plus loin, il bouge.
    const bloque = poser(e, 'filitus-chevalier', 0, 3, 3);
    const libre = poser(e, 'filitus-chevalier', 0, 0, 3);
    expect(deplacementsPossibles(e, bloque.uid)).toEqual([]);
    expect(deplacementsPossibles(e, libre.uid).length).toBeGreaterThan(0);
    // Un pion allié adjacent n'est pas retenu ; la Baliste elle-même ne se déplace pas.
    e.joueurActif = 1;
    const allie = poser(e, 'filitus-chevalier', 1, 4, 4);
    expect(deplacementsPossibles(e, allie.uid).length).toBeGreaterThan(0);
    expect(deplacementsPossibles(e, b.uid)).toEqual([]);
    // Pion bâtiment : elle se pose sur les 4 premières rangées de son camp.
    expect(casesDePose(e, 0, modele('filitus-baliste'))).toContainEqual({ x: 6, y: 3 });
    expect(casesDePose(e, 0, modele('filitus-baliste'))).not.toContainEqual({ x: 6, y: 4 });
  });

  it('filitus-golem-de-pierre (Paladin de lumière) : Blindé, et actif qui le soigne de 2 PV', () => {
    let e = positionVide('actifs');
    const g = poser(e, 'filitus-golem-de-pierre', 0, 3, 3);
    expect(g).toMatchObject({ atk: 2, pv: 6 });
    expect(g.motsCles).toContain('Blindé');
    g.pv = 2;
    e = jouer(e, { type: 'activer', joueur: 0, source: g.uid });
    expect(pion(e, g.uid)!.pv).toBe(4);
    // Le soin ne dépasse pas le maximum.
    let e2 = positionVide('actifs');
    const g2 = poser(e2, 'filitus-golem-de-pierre', 0, 3, 3);
    g2.pv = 5;
    e2 = jouer(e2, { type: 'activer', joueur: 0, source: g2.uid });
    expect(pion(e2, g2.uid)!.pv).toBe(6);
    // Blindé : 4 dégâts deviennent 3.
    let e3 = positionVide('combat');
    const g3 = poser(e3, 'filitus-golem-de-pierre', 1, 3, 4);
    const guerrier = poser(e3, 'filitus-guerrier', 0, 3, 3);
    e3 = jouer(e3, { type: 'attaquer', joueur: 0, pion: guerrier.uid, cible: { pion: g3.uid } });
    expect(pion(e3, g3.uid)!.pv).toBe(3);
  });

  it("filitus-maitre-d-armes (Tribut interdite) : chaque fois que vous sacrifiez un pion, +1 ATK et +1 PV", () => {
    const e = positionVide('actifs');
    const t = poser(e, 'filitus-maitre-d-armes', 0, 0, 1);
    expect(t).toMatchObject({ atk: 4, pv: 2 });
    const tAdverse = poser(e, 'filitus-maitre-d-armes', 1, 0, 6); // seulement vos sacrifices (Julian, 16/12/2026)
    const zbela = poser(e, 'hera-ba-hal-traitre-zal-dry', 0, 3, 2);
    poser(e, 'jeton-goule', 0, 5, 2);
    let s = jouer(e, { type: 'activer', joueur: 0, source: zbela.uid }); // sacrifie le Zal'Dry
    expect(pion(s, t.uid)).toMatchObject({ atk: 5, pv: 3, pvMax: 3 });
    expect(pion(s, tAdverse.uid)).toMatchObject({ atk: 4, pv: 2 });
    // Un pion éliminé par une attaque n'est pas sacrifié.
    s = positionVide('combat');
    const t2 = poser(s, 'filitus-maitre-d-armes', 0, 0, 1);
    const a = poser(s, TEMOIN, 0, 3, 3);
    const v = poser(s, TEMOIN, 1, 3, 4);
    pion(s, v.uid)!.pv = 1;
    s = jouer(s, { type: 'attaquer', joueur: 0, pion: a.uid, cible: { pion: v.uid } });
    expect(pion(s, v.uid)).toBeUndefined();
    expect(pion(s, t2.uid)).toMatchObject({ atk: 4, pv: 2 });
  });

  it('filitus-porte-etendard (Mage de la terre) : actif, un pion ou Empereur allié adjacent gagne +2 PV', () => {
    let e = positionVide('actifs');
    const pe = poser(e, 'filitus-porte-etendard', 0, 3, 1);
    expect(pe).toMatchObject({ atk: 1, pv: 3, pvMax: 3 });
    const voisin = poser(e, TEMOIN, 0, 3, 2);
    const emp = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const loin = poser(e, TEMOIN, 0, 6, 1);
    const ennemi = poser(e, TEMOIN, 1, 2, 1);
    e = jouer(e, { type: 'activer', joueur: 0, source: pe.uid });
    const candidats = e.decision!.options.map((o) => ('pion' in o ? o.pion : null));
    expect(candidats.sort()).toEqual([voisin.uid, emp.uid].sort()); // ni le pion loin, ni l'adverse, ni lui-même
    expect(candidats).not.toContain(loin.uid);
    expect(candidats).not.toContain(ennemi.uid);
    e = repondre(e, { pion: emp.uid });
    expect(pion(e, emp.uid)).toMatchObject({ pv: 7, pvMax: 7 });
    // Le bonus est permanent : il reste au tour suivant.
    e = passerJusqua(e, 'jeu', 1);
    expect(pion(e, emp.uid)!.pvMax).toBe(7);
    expect(pion(e, voisin.uid)!.pvMax).toBe(2);
  });

  it("filitus-medecin-de-peste (Nouveau Huvry'Or) : +1 ATK et +1 PV pour chaque pion allié qui meurt", () => {
    let e = positionVide('combat');
    const h = poser(e, 'filitus-medecin-de-peste', 1, 0, 7);
    expect(h).toMatchObject({ atk: 1, pv: 1 });
    const temoin = poser(e, 'filitus-medecin-de-peste', 0, 0, 0); // celui de l'adversaire ne gagne rien
    const victime = poser(e, 'filitus-archer', 1, 3, 4); // 1 PV
    const victime2 = poser(e, 'filitus-archer', 1, 5, 4);
    const g1 = poser(e, 'universelles-mercenaire', 0, 3, 3);
    const g2 = poser(e, 'universelles-mercenaire', 0, 5, 3);
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: g1.uid, cible: { pion: victime.uid } });
    expect(pion(e, victime.uid)).toBeUndefined();
    expect(pion(e, h.uid)).toMatchObject({ atk: 2, pv: 2, pvMax: 2 });
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: g2.uid, cible: { pion: victime2.uid } });
    expect(pion(e, h.uid)).toMatchObject({ atk: 3, pv: 3, pvMax: 3 });
    expect(pion(e, temoin.uid)).toMatchObject({ atk: 1, pv: 1 });
    // La mort d'un pion adverse ne lui donne rien.
    e = passerJusqua(e, 'combat', 1);
    const g3 = poser(e, 'universelles-mercenaire', 1, 4, 3);
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: g3.uid, cible: { pion: g1.uid } }); // 4 dégâts sur 3 PV
    expect(pion(e, g1.uid)).toBeUndefined();
    expect(pion(e, h.uid)).toMatchObject({ atk: 3, pv: 3 });
    expect(pion(e, temoin.uid)).toMatchObject({ atk: 2, pv: 2 });
  });

  // ------------------------------------------------------------------ sorts

  it('filitus-benediction (Bouclier) : un pion ou Empereur allié gagne Bouclier (16/12/2026)', () => {
    expect(modele('filitus-benediction')).toMatchObject({ nom: 'Bouclier', coutFaveurs: { filitus: 1 } });
    let e = positionVide('jeu');
    const emp = poser(e, 'empereur', 0, 3, 0, 'vrai');
    poser(e, 'filitus-chevalier', 0, 4, 1);
    const uid = donnerCarte(e, 0, 'filitus-benediction');
    e.joueurs[0].faveurs.filitus = 1;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    e = repondre(e, { pion: emp.uid });
    const apres = pion(e, emp.uid)!;
    expect(apres).toMatchObject({ pv: emp.pv, pvMax: emp.pvMax }); // plus de +2 PV
    expect(apres.motsCles).toContain('Bouclier');
    expect(e.joueurs[0].faveurs.filitus).toBe(0);
    expect(e.joueurs[0].cimetiere.map((c) => c.uid)).toContain(uid);
  });

  it('filitus-priere-de-guerison (Forêt) : 4 faveurs Filitus ; au choix, 2 jetons Arbre ou 2 Arbres transformés en Dryades (16/12/2026)', () => {
    expect(modele('filitus-priere-de-guerison').coutFaveurs).toEqual({ filitus: 4 });
    let e = positionVide('jeu');
    poser(e, 'filitus-chevalier', 0, 2, 2);
    const uid = donnerCarte(e, 0, 'filitus-priere-de-guerison');
    e.joueurs[0].faveurs.filitus = 4;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(e.decision!.options).toHaveLength(2);
    e = repondre(e, { choix: 'Invoquer 2 jetons Arbre' });
    // Comme des pions bâtiments, sur une case libre des 4 premières rangées, au choix.
    const cases = e.decision!.options.map((o) => ('case' in o ? o.case : null));
    expect(cases).toHaveLength(31);
    expect(cases.every((c) => c !== null && c.y <= 3)).toBe(true);
    expect(cases).not.toContainEqual({ x: 2, y: 2 });
    e = repondre(e, { case: { x: 2, y: 3 } });
    e = repondre(e, { case: { x: 5, y: 0 } });
    expect(e.decision).toBeNull();
    expect(arbres(e, 0)).toHaveLength(2);
    expect(pionEn(e, 2, 3)).toMatchObject({ modele: ARBRE, proprietaire: 0, atk: 0, pv: 4, carte: null });
    expect(e.joueurs[0].faveurs.filitus).toBe(0);
    // Second effet : 2 des 3 Arbres deviennent des Dryades sur leur case, au choix.
    const a3 = poser(e, ARBRE, 0, 7, 1);
    const [a1, a2] = arbres(e, 0);
    const uid2 = donnerCarte(e, 0, 'filitus-priere-de-guerison');
    e.joueurs[0].faveurs.filitus = 4;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid2 });
    e = repondre(e, { choix: 'Transformer 2 jetons Arbre en jetons Dryade' });
    e = repondre(e, { pion: a1.uid });
    e = repondre(e, { pion: a3.uid });
    expect(e.decision).toBeNull();
    expect(pion(e, a1.uid)).toMatchObject({ modele: 'jeton-dryade', x: a1.x, y: a1.y });
    expect(pion(e, a3.uid)).toMatchObject({ modele: 'jeton-dryade', x: 7, y: 1 });
    expect(pion(e, a2.uid)).toMatchObject({ modele: ARBRE });
  });

  it('filitus-veille-sacree (Veille sacrée) : le pion ciblé ne peut ni bouger, ni attaquer, ni utiliser son actif pendant son prochain tour', () => {
    let e = positionVide('jeu');
    const cible = poser(e, 'filitus-archer', 1, 3, 6);
    const temoin = poser(e, 'filitus-archer', 1, 6, 6);
    const appat = poser(e, 'filitus-chevalier', 0, 3, 4); // à portée de l'archer adverse
    poser(e, 'filitus-chevalier', 0, 6, 3);
    appat.pv = 3;
    pion(e, temoin.uid)!.pv = 1;
    const uid = donnerCarte(e, 0, 'filitus-veille-sacree');
    e.joueurs[0].faveurs.filitus = 1;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    e = repondre(e, { pion: cible.uid });
    // Tour suivant de l'adversaire : le pion ciblé est bloqué, l'autre non.
    e = passerJusqua(e, 'combat', 1);
    expect(deplacementsPossibles(e, cible.uid)).toEqual([]);
    expect(deplacementsPossibles(e, temoin.uid).length).toBeGreaterThan(0);
    erreur(e, { type: 'attaquer', joueur: 1, pion: cible.uid, cible: { pion: appat.uid } });
    e = passerJusqua(e, 'actifs', 1);
    expect(raisonNePeutPasActiver(e, cible.uid)).not.toBeNull();
    expect(raisonNePeutPasActiver(e, temoin.uid)).toBeNull();
    // Au tour adverse suivant, l'effet a pris fin.
    e = passerJusqua(e, 'combat', 1);
    expect(deplacementsPossibles(e, cible.uid).length).toBeGreaterThan(0);
    expect(ciblesPossibles(e, cible.uid).pions).toContain(appat.uid);
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: cible.uid, cible: { pion: appat.uid } });
    expect(pion(e, appat.uid)!.pv).toBe(1);
  });

  it('filitus-grace-collective (Grâce collective) : soigne 2 PV à vos pions, bâtiments et Empereurs, puis pioche une carte', () => {
    let e = positionVide('jeu');
    const a = poser(e, 'filitus-chevalier', 0, 0, 1);
    const b = poser(e, 'filitus-golem-de-pierre', 0, 5, 1);
    const emp = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const leurre = poser(e, 'empereur', 0, 4, 0, 'faux');
    const ennemi = poser(e, 'filitus-chevalier', 1, 0, 6);
    a.pv = 1;
    b.pv = 5; // soin plafonné à 6
    emp.pv = 1; leurre.pv = 2;
    ennemi.pv = 1;
    const bat = poserBatiment(e, 'filitus-puits-benit', 0, 2);
    bat.pv = 2;
    const batEnnemi = poserBatiment(e, 'filitus-puits-benit', 1, 2);
    batEnnemi.pv = 2;
    const uid = donnerCarte(e, 0, 'filitus-grace-collective');
    e.joueurs[0].faveurs.filitus = 3;
    const dessus = e.construits.piles[0][0]!;
    const taille = e.joueurs[0].main.length;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(e.decision).toBeNull();
    expect(pion(e, a.uid)!.pv).toBe(3);
    expect(pion(e, b.uid)!.pv).toBe(6);
    // Interprétation à confirmer : « et empereur », vos deux Empereurs.
    expect(pion(e, emp.uid)!.pv).toBe(3);
    expect(pion(e, leurre.uid)!.pv).toBe(4);
    expect(pion(e, ennemi.uid)!.pv).toBe(1);
    expect(batiment(e, bat.uid)!.pv).toBe(4);
    expect(batiment(e, batEnnemi.uid)!.pv).toBe(2);
    expect(e.joueurs[0].main).toHaveLength(taille); // − la Grâce, + la carte piochée
    expect(e.joueurs[0].main.at(-1)).toEqual(dessus);
    expect(e.joueurs[0].faveurs.filitus).toBe(0);
  });

  it('filitus-sceau-de-garde (Sceau de garde) : un pion ou Empereur allié gagne Blindé et Magnétique', () => {
    let e = positionVide('jeu');
    const emp = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const c = poser(e, 'filitus-chevalier', 0, 4, 3);
    const ennemi = poser(e, 'filitus-chevalier', 1, 4, 4);
    const uid = donnerCarte(e, 0, 'filitus-sceau-de-garde');
    e.joueurs[0].faveurs.filitus = 2;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    expect(e.decision?.options).toEqual(expect.arrayContaining([{ pion: emp.uid }, { pion: c.uid }]));
    expect(e.decision?.options).toHaveLength(2);
    e = repondre(e, { pion: c.uid });
    expect(e.decision).toBeNull(); // un seul choix pour les deux mots-clés
    expect(pion(e, c.uid)!.motsCles).toEqual(expect.arrayContaining(['Blindé', 'Magnétique']));
    expect(pion(e, emp.uid)!.motsCles).toEqual([]);
    expect(e.joueurs[0].faveurs.filitus).toBe(0);
    // Magnétique : le pion adverse adjacent ne bouge plus ; Blindé : son attaque de 2 n'inflige que 1.
    e = passerJusqua(e, 'combat', 1);
    expect(deplacementsPossibles(e, ennemi.uid)).toEqual([]);
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: ennemi.uid, cible: { pion: c.uid } });
    expect(pion(e, c.uid)!.pv).toBe(3);
    // Les mots-clés sont permanents.
    e = passerJusqua(passerJusqua(e, 'combat', 0), 'combat', 1);
    expect(pion(e, c.uid)!.motsCles).toEqual(expect.arrayContaining(['Blindé', 'Magnétique']));
  });

  it('filitus-vu-de-silence (Rituel interdit) : 1 faveur Filitus et 1 Héra ; sacrifiez un pion allié pour donner +3 PV à un pion ou Empereur (16/12/2026)', () => {
    expect(modele('filitus-vu-de-silence')).toMatchObject({ nom: 'Rituel interdit', coutFaveurs: { filitus: 1, hera: 1 } });
    let e = positionVide('jeu');
    const emp = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const uid = donnerCarte(e, 0, 'filitus-vu-de-silence');
    e.joueurs[0].faveurs = { khim_tay: 0, hera: 1, filitus: 1, renanda: 0 };
    // Sans pion allié à sacrifier, le sort est refusé avant d'être payé.
    erreur(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    const victime = poser(e, TEMOIN, 0, 5, 1);
    poser(e, TEMOIN, 0, 6, 1);
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    e = repondre(e, { pion: victime.uid });
    expect(pion(e, victime.uid)).toBeUndefined();
    e = repondre(e, { pion: emp.uid });
    expect(e.decision).toBeNull();
    // Un gain, pas un soin : il dépasse les PV de départ.
    expect(pion(e, emp.uid)).toMatchObject({ pv: emp.pv + 3, pvMax: emp.pvMax + 3 });
    expect(e.joueurs[0].faveurs).toMatchObject({ filitus: 0, hera: 0 });
  });

  it("filitus-hospice-de-filitus (Arfia) : produit 1 / 2 / 3 faveurs Filitus ; actif, payez 2 faveurs Filitus pour qu'un pion allié gagne Blindé jusqu'à la fin de votre prochain tour", () => {
    let e = positionVide('jeu');
    const h = poserBatiment(e, 'filitus-hospice-de-filitus', 0, 0, 2);
    const avant = e.joueurs[0].faveurs.filitus;
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'jeu', 0);
    expect(e.joueurs[0].faveurs.filitus).toBe(avant + 2);
    e = passerJusqua(e, 'actifs', 0);
    const c = poser(e, TEMOIN, 0, 3, 3);
    const emp = poser(e, 'empereur', 0, 4, 0, 'vrai');
    const ennemi = poser(e, TEMOIN, 1, 3, 4);
    e.joueurs[0].faveurs.filitus = 1;
    erreur(e, { type: 'activer', joueur: 0, source: h.uid }); // il faut 2 faveurs Filitus
    e.joueurs[0].faveurs.filitus = 2;
    e = jouer(e, { type: 'activer', joueur: 0, source: h.uid });
    expect(e.decision).toBeNull(); // un seul pion allié : l'Empereur n'est pas un pion
    expect(e.joueurs[0].faveurs.filitus).toBe(0);
    expect(pion(e, c.uid)!.motsCles).toContain('Blindé');
    expect(pion(e, emp.uid)!.motsCles).not.toContain('Blindé');
    // Pendant le tour adverse, il est Blindé : 2 dégâts deviennent 1.
    e = passerJusqua(e, 'combat', 1);
    e = jouer(e, { type: 'attaquer', joueur: 1, pion: ennemi.uid, cible: { pion: c.uid } });
    expect(pion(e, c.uid)!.pv).toBe(1);
    // Encore pendant votre prochain tour, plus après.
    e = passerJusqua(e, 'jeu', 0);
    expect(pion(e, c.uid)!.motsCles).toContain('Blindé');
    e = passerJusqua(e, 'jeu', 1);
    expect(pion(e, c.uid)!.motsCles).not.toContain('Blindé');
  });

  it('filitus-jardin-du-cloitre (Staria) : produit 1 / 2 / 3 faveurs Filitus ; actif, payez 2 faveurs pour piocher', () => {
    let e = positionVide('jeu');
    const j = poserBatiment(e, 'filitus-jardin-du-cloitre', 0, 0, 3);
    const avant = e.joueurs[0].faveurs.filitus;
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'jeu', 0);
    expect(e.joueurs[0].faveurs.filitus).toBe(avant + 3);
    e = passerJusqua(e, 'actifs', 0);
    e.joueurs[0].faveurs.filitus = 1;
    erreur(e, { type: 'activer', joueur: 0, source: j.uid }); // pas assez de faveurs
    e.joueurs[0].faveurs.filitus = 3;
    const taille = e.joueurs[0].main.length;
    const dessus = e.construits.piles[0][0]!;
    e = jouer(e, { type: 'activer', joueur: 0, source: j.uid });
    expect(e.joueurs[0].faveurs.filitus).toBe(1);
    expect(e.joueurs[0].main).toHaveLength(taille + 1);
    expect(e.joueurs[0].main.at(-1)).toEqual(dessus);
  });

  it("filitus-forge-sacree (Honneur) : produit 1 / 2 / 3 faveurs Filitus ; actif, payez 2 faveurs Filitus pour qu'un pion ou Empereur allié aléatoire gagne +1 ATK et +1 PV (17/12/2026)", () => {
    let e = positionVide('jeu');
    const f = poserBatiment(e, 'filitus-forge-sacree', 0, 0, 2);
    const avant = e.joueurs[0].faveurs.filitus;
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'jeu', 0);
    expect(e.joueurs[0].faveurs.filitus).toBe(avant + 2);
    e = passerJusqua(e, 'actifs', 0);
    const emp = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const chevalier = poser(e, 'filitus-chevalier', 0, 4, 1);
    const adverse = poser(e, 'filitus-chevalier', 1, 4, 6);
    e.joueurs[0].faveurs.filitus = 1;
    erreur(e, { type: 'activer', joueur: 0, source: f.uid });
    // Tiré au hasard parmi vos pions et vos Empereurs, sans choix ; jamais un pion adverse.
    const elus = new Set<string>();
    for (let hasard = 1; hasard <= 12; hasard++) {
      const g = structuredClone(e);
      g.hasard = hasard * 7919;
      g.joueurs[0].faveurs.filitus = 2;
      const r = jouer(g, { type: 'activer', joueur: 0, source: f.uid });
      expect(r.decision).toBeNull();
      expect(r.joueurs[0].faveurs.filitus).toBe(0);
      const gagnants = [emp, chevalier, adverse].filter((q) => pion(r, q.uid)!.atk > pion(e, q.uid)!.atk);
      expect(gagnants).toHaveLength(1);
      expect(gagnants[0].uid).not.toBe(adverse.uid);
      expect(pion(r, gagnants[0].uid)!.pvMax).toBe(pion(e, gagnants[0].uid)!.pvMax + 1);
      elus.add(gagnants[0].uid);
      // Le bonus est permanent, il reste au tour suivant.
      if (hasard === 1) {
        const suite = passerJusqua(r, 'jeu', 1);
        expect(pion(suite, gagnants[0].uid)!.atk).toBe(pion(e, gagnants[0].uid)!.atk + 1);
      }
    }
    expect([...elus].sort()).toEqual([emp.uid, chevalier.uid].sort());
  });

});
