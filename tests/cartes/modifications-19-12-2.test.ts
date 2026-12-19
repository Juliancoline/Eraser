// Second report de l'atelier du 19/12/2026 : les Équipements (« il devient X à la place de son archétype »),
// l'archétype Araignée devenu Vermine, Colonisation, Umsurg, Lisvall'Ba, Sang, Scarification, Œil de Khim Tay joué
// quand il est défaussé, Révélation, la Tombe posée partout, Vasile Davorin, Citadelle des Nuages, Soudoiement…
// Ces tests remplacent ceux des anciennes versions de ces cartes, retirés des fichiers de leur deck.

import { describe, expect, it } from 'vitest';
import { JETONS, modele } from '../../src/moteur/cartes.ts';
import { lireMouvement } from '../../src/moteur/notation.ts';
import { appliquer, casesDePose, joueurAttendu } from '../../src/moteur/partie.ts';
import { DECKS, ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Etat, IdJoueur } from '../../src/moteur/types.ts';
import { TEMOIN, donnerCarte, jouer, option, pion, poser, poserBatiment, positionVide } from '../aide.ts';

const erreur = (etat: Etat, action: Action) => expect(() => appliquer(etat, action)).toThrow(ErreurRegle);

function repondre(e: Etat, quoi: Parameters<typeof option>[1]): Etat {
  if (!e.decision) return e;
  return jouer(e, { type: 'choisir', joueur: e.decision.joueur, option: option(e, quoi) });
}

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

/** Joue une carte du joueur 0 (ressources fournies) et renvoie l'état. */
function jouerCarte(e: Etat, id: string, extra: { case?: { x: number; y: number } } = {}): Etat {
  for (const d of DECKS) e.joueurs[0].faveurs[d] += 20;
  e.joueurs[0].dollars += 20;
  const uid = donnerCarte(e, 0, id);
  return jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, ...extra });
}

const mvt = (n: string) => lireMouvement(n);

describe("Archétype Vermine (19/12/2026, demande de Julian : « Vermine, plus générique »)", () => {
  it("les araignées gardent leur nom et leurs déplacements, leur type Araignée devient Vermine ; les effets « vos pions Vermine » les touchent", () => {
    expect(JETONS.get('jeton-araignee')).toMatchObject({ nom: 'Araignée', types: ['Créature', 'Vermine'], deplacement: mvt('4 H V') });
    for (const id of ['khim-tay-araignee-du-val-hemu', 'khim-tay-tiseuse-de-toile', 'khim-tay-mere-pondeuse']) {
      expect(modele(id).types).toContain('Vermine');
      expect(modele(id).types).not.toContain('Araignée');
    }
    expect(modele('empereur-dirakas-reine-des-chuchotements-mere-des-araignees').types).toContain('Vermine');
    // Pris dans la toile : vos pions Vermine gagnent +2 déplacement.
    let e = positionVide('jeu');
    const a = poser(e, 'jeton-araignee', 0, 3, 3);
    const t = poser(e, TEMOIN, 0, 5, 3);
    e = jouerCarte(e, 'khim-tay-interdit');
    expect(pion(e, a.uid)!.deplacement.cases).toBe(6);
    expect(pion(e, t.uid)!.deplacement.cases).toBe(2);
  });
});

describe('Équipements : « il devient X à la place de son archétype »', () => {
  it("filitus-couronne-d-airain (L'épée Vie) : un de vos Empereurs devient Guerrier, puis gagne +3 ATK, +3 PV et +1 déplacement", () => {
    expect(modele('filitus-couronne-d-airain').types).toEqual(['Equipement']);
    let e = positionVide('jeu');
    const emp = poser(e, 'empereur', 0, 3, 0, 'vrai');
    e = jouerCarte(e, 'filitus-couronne-d-airain');
    const p = pion(e, emp.uid)!;
    expect(p).toMatchObject({ atk: emp.atk + 3, pv: emp.pv + 3 });
    // Gabarit du Guerrier (2 H V, portée 1 H V), puis +1 déplacement.
    expect(p.deplacement).toEqual(mvt('3 H V'));
    expect(p.portee).toEqual(mvt('1 H V'));
    expect(p.types).toContain('Guerrier');
  });

  it("filitus-perfection (Œil de Filitus) : doublez l'ATK et les PV d'un pion allié, qui devient Chevalier", () => {
    let e = positionVide('jeu');
    const g = poser(e, TEMOIN, 0, 3, 1);
    e = jouerCarte(e, 'filitus-perfection');
    expect(pion(e, g.uid)).toMatchObject({ atk: 4, pv: 4, deplacement: mvt('3 H V'), portee: mvt('1 H V') });
    expect(pion(e, g.uid)!.types).toContain('Chevalier');
    expect(pion(e, g.uid)!.types).not.toContain('Guerrier');
  });

  it("filitus-sceau-de-garde (Armure lourde) : Blindé, Magnétique et +2 PV ; il devient Colosse", () => {
    expect(modele('filitus-sceau-de-garde').nom).toBe('Armure lourde');
    let e = positionVide('jeu');
    const g = poser(e, TEMOIN, 0, 3, 1);
    e = jouerCarte(e, 'filitus-sceau-de-garde');
    const p = pion(e, g.uid)!;
    expect(p.motsCles).toEqual(expect.arrayContaining(['Blindé', 'Magnétique']));
    expect(p).toMatchObject({ pv: 4, pvMax: 4, deplacement: mvt('1 H V'), portee: mvt('1 H V') });
    expect(p.types).toContain('Colosse');
  });

  it("hera-pacte-de-sang (Sang) : +10 ATK et Enragé à un pion allié, qui devient Assassin et meurt à la fin du tour", () => {
    expect(modele('hera-pacte-de-sang').nom).toBe('Sang');
    let e = positionVide('jeu');
    poser(e, 'empereur', 0, 3, 0, 'vrai');
    const g = poser(e, TEMOIN, 0, 3, 2);
    e = jouerCarte(e, 'hera-pacte-de-sang');
    const p = pion(e, g.uid)!;
    expect(p).toMatchObject({ atk: 12, deplacement: mvt('L'), portee: mvt('L') });
    expect(p.motsCles).toContain('Enragé');
    expect(p.types).toContain('Assassin');
    e = passerJusqua(e, 'jeu', 1);
    expect(pion(e, g.uid)).toBeUndefined();
  });

  it("hera-rite-de-vigueur (Piqûre de Dirakäs) : Khim Tay, 5 faveurs ; Vol, il devient Vermine", () => {
    expect(modele('hera-rite-de-vigueur')).toMatchObject({ deck: 'khim_tay', coutFaveurs: { khim_tay: 5 } });
    let e = positionVide('jeu');
    const g = poser(e, TEMOIN, 0, 3, 1);
    e = jouerCarte(e, 'hera-rite-de-vigueur');
    expect(pion(e, g.uid)!.motsCles).toContain('Vol');
    expect(pion(e, g.uid)).toMatchObject({ deplacement: mvt('4 H V'), portee: mvt('1 H V') });
    expect(pion(e, g.uid)!.types).toContain('Vermine');
  });

  it("khim-tay-effacement (Bénédiction Zal'Dry) : Héra, 3 faveurs ; Double attaque et Hâte, il devient Guerrier", () => {
    expect(modele('khim-tay-effacement')).toMatchObject({ deck: 'hera', coutFaveurs: { hera: 3 } });
    let e = positionVide('jeu');
    const g = poser(e, 'universelles-archer', 0, 3, 1);
    e = jouerCarte(e, 'khim-tay-effacement');
    expect(pion(e, g.uid)!.motsCles).toEqual(expect.arrayContaining(['Double attaque', 'Hâte']));
    expect(pion(e, g.uid)).toMatchObject({ deplacement: mvt('2 H V'), portee: mvt('1 H V') });
    expect(pion(e, g.uid)!.types).toContain('Guerrier');
    expect(pion(e, g.uid)!.types).not.toContain('Archée');
  });

  it("khim-tay-tribut (Voile des muettes) : Voyance, il devient Mage", () => {
    let e = positionVide('jeu');
    const g = poser(e, TEMOIN, 0, 3, 1);
    e = jouerCarte(e, 'khim-tay-tribut');
    expect(pion(e, g.uid)!.motsCles).toContain('Voyance');
    expect(pion(e, g.uid)).toMatchObject({ deplacement: mvt('1 D'), portee: mvt('4 D') });
  });

  it("recompense-isunis-la-darpha-perdue (Isunis) : un de vos Empereurs devient Occultiste, puis gagne +4 ATK et +4 portée", () => {
    let e = positionVide('jeu');
    const emp = poser(e, 'empereur', 0, 3, 0, 'vrai');
    e = jouerCarte(e, 'recompense-isunis-la-darpha-perdue');
    expect(pion(e, emp.uid)).toMatchObject({ atk: emp.atk + 4, pv: emp.pv, deplacement: mvt('1 H V'), portee: mvt('7 H V D') });
  });

  it("renanda-bordee (Longue vue) : un pion ou Empereur, même adverse, gagne Rayon X et devient Tireur d'élite", () => {
    let e = positionVide('jeu');
    const ennemi = poser(e, TEMOIN, 1, 3, 5);
    e = jouerCarte(e, 'renanda-bordee');
    e = repondre(e, { pion: ennemi.uid });
    expect(pion(e, ennemi.uid)!.motsCles).toContain('Rayon X');
    expect(pion(e, ennemi.uid)).toMatchObject({ deplacement: mvt('1 H V'), portee: mvt('4-6 H V D') });
  });

  it("renanda-chaine-d-ancre (Chaîne d'ancre) : un pion ou Empereur, même adverse, devient Colosse", () => {
    let e = positionVide('jeu');
    const ennemi = poser(e, 'universelles-chevalier', 1, 3, 5);
    e = jouerCarte(e, 'renanda-chaine-d-ancre');
    e = repondre(e, { pion: ennemi.uid });
    expect(pion(e, ennemi.uid)).toMatchObject({ deplacement: mvt('1 H V'), portee: mvt('1 H V') });
    expect(pion(e, ennemi.uid)!.types).toContain('Colosse');
    expect(pion(e, ennemi.uid)!.types).not.toContain('Chevalier');
  });

  it("renanda-harnais-volant (Harnais volant) : Rare, 5 faveurs ; Vol, il devient Eclaireur", () => {
    expect(modele('renanda-harnais-volant')).toMatchObject({ rarete: 'Rare', coutFaveurs: { renanda: 5 } });
    let e = positionVide('jeu');
    const g = poser(e, TEMOIN, 0, 3, 1);
    e = jouerCarte(e, 'renanda-harnais-volant');
    expect(pion(e, g.uid)!.motsCles).toContain('Vol');
    expect(pion(e, g.uid)).toMatchObject({ deplacement: mvt('4 H V D'), portee: mvt('1 H V') });
  });

  it("renanda-poudre-noire (Arme à feu) : Rare ; +1 ATK, il devient Archée", () => {
    expect(modele('renanda-poudre-noire')).toMatchObject({ nom: 'Arme à feu', rarete: 'Rare' });
    let e = positionVide('jeu');
    const g = poser(e, TEMOIN, 0, 3, 1);
    const main = e.joueurs[0].main.length;
    e = jouerCarte(e, 'renanda-poudre-noire');
    expect(pion(e, g.uid)).toMatchObject({ atk: 3, deplacement: mvt('1 H V'), portee: mvt('2-4 H V') });
    expect(e.joueurs[0].main).toHaveLength(main); // plus de pioche
  });

  it("renanda-rouage-sacre (Tenue Maïk) : Hâte et Vol, il devient Moine", () => {
    let e = positionVide('jeu');
    const g = poser(e, TEMOIN, 0, 3, 1);
    e = jouerCarte(e, 'renanda-rouage-sacre');
    expect(pion(e, g.uid)!.motsCles).toEqual(expect.arrayContaining(['Hâte', 'Vol']));
    expect(pion(e, g.uid)).toMatchObject({ deplacement: mvt('3-3 H V'), portee: mvt('1 H V D') });
  });

  it("khim-tay-grand-oubli (Œil de Khim Tay) : 10 faveurs ; +5 ATK et +5 PV, il devient Tireur d'élite ; défaussé, il est joué gratuitement", () => {
    expect(modele('khim-tay-grand-oubli').coutFaveurs).toEqual({ khim_tay: 10 });
    let e = positionVide('jeu');
    const g = poser(e, TEMOIN, 0, 3, 1);
    e = jouerCarte(e, 'khim-tay-grand-oubli');
    e = repondre(e, { pion: g.uid });
    expect(pion(e, g.uid)).toMatchObject({ atk: 7, pv: 7, deplacement: mvt('1 H V'), portee: mvt('4-6 H V D') });

    // Défaussé par Révélation (jouée par l'adversaire) : il est joué pour son propriétaire, sans rien payer.
    let f = positionVide('jeu');
    const mien = poser(f, TEMOIN, 0, 3, 1);
    poser(f, TEMOIN, 1, 3, 6);
    const oeil = donnerCarte(f, 0, 'khim-tay-grand-oubli');
    f.joueurActif = 1;
    f.joueurs[1].faveurs.khim_tay = 5;
    f.joueurs[0].faveurs.khim_tay = 0;
    const rev = donnerCarte(f, 1, 'khim-tay-revelation');
    f = jouer(f, { type: 'jouer_carte', joueur: 1, carte: rev });
    expect(f.decision?.joueur).toBe(1);
    f = repondre(f, { carte: oeil });
    expect(f.joueurs[0].main.some((c) => c.uid === oeil)).toBe(false);
    // Le propriétaire choisit la cible.
    expect(f.decision?.joueur).toBe(0);
    f = repondre(f, { pion: mien.uid });
    expect(pion(f, mien.uid)).toMatchObject({ atk: 7, pv: 7 });
    expect(f.joueurs[0].faveurs.khim_tay).toBe(0);
  });
});

describe('Autres cartes du 19/12/2026', () => {
  it('filitus-concile-des-trois (Souffle de vie) : soigne entièrement vos pions et Empereurs, puis ils gagnent +3 PV', () => {
    let e = positionVide('jeu');
    const emp = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const g = poser(e, TEMOIN, 0, 3, 1);
    const ennemi = poser(e, TEMOIN, 1, 3, 6);
    e.pions.find((p) => p.uid === g.uid)!.pv = 1;
    e.pions.find((p) => p.uid === ennemi.uid)!.pv = 1;
    e = jouerCarte(e, 'filitus-concile-des-trois');
    expect(pion(e, g.uid)).toMatchObject({ pv: 5, pvMax: 5 });
    expect(pion(e, emp.uid)).toMatchObject({ pv: emp.pvMax + 3 });
    expect(pion(e, ennemi.uid)!.pv).toBe(1);
  });

  it('filitus-vu-de-silence (Rituel interdit) : sacrifiez un pion allié pour donner +2 ATK et +2 PV à un pion ou Empereur', () => {
    let e = positionVide('jeu');
    const emp = poser(e, 'empereur', 0, 3, 0, 'vrai');
    e.joueurs[0].faveurs = { khim_tay: 0, hera: 1, filitus: 1, renanda: 0 };
    const uid = donnerCarte(e, 0, 'filitus-vu-de-silence');
    erreur(e, { type: 'jouer_carte', joueur: 0, carte: uid }); // pas de pion à sacrifier
    const victime = poser(e, TEMOIN, 0, 5, 1);
    poser(e, TEMOIN, 0, 6, 1);
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    e = repondre(e, { pion: victime.uid });
    e = repondre(e, { pion: emp.uid });
    expect(pion(e, emp.uid)).toMatchObject({ atk: emp.atk + 2, pv: emp.pv + 2, pvMax: emp.pvMax + 2 });
  });

  it("hera-echange-des-ames (Colonisation) : ce tour, vos pions se posent et s'invoquent sur n'importe quelle case libre", () => {
    expect(modele('hera-echange-des-ames').nom).toBe('Colonisation');
    let e = positionVide('jeu');
    const chev = modele('universelles-chevalier');
    expect(casesDePose(e, 0, chev).some((c) => c.y === 6)).toBe(false);
    e = jouerCarte(e, 'hera-echange-des-ames');
    expect(casesDePose(e, 0, chev).some((c) => c.y === 6)).toBe(true);
    expect(casesDePose(e, 1, chev).some((c) => c.y === 1)).toBe(false); // seulement pour son joueur
    // Un pion posé loin, puis un jeton invoqué sur la « zone de déploiement » (Caserne) qui peut aller partout.
    e = jouerCarte(e, 'universelles-chevalier', { case: { x: 4, y: 6 } });
    expect(e.pions.some((p) => p.proprietaire === 0 && p.x === 4 && p.y === 6)).toBe(true);
    // Le tour suivant, la règle a disparu.
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'jeu', 0);
    expect(casesDePose(e, 0, chev).some((c) => c.y === 6)).toBe(false);
  });

  it("hera-elu-d-hera (Umsurg - la Contagion) : actif, infectez 1 case ; actif, vos cases infectées infligent 1 dégât de plus aux pions adverses", () => {
    expect(modele('hera-elu-d-hera').nom).toBe('Umsurg - la Contagion');
    let e = positionVide('actifs');
    const u = poser(e, 'hera-elu-d-hera', 0, 1, 1);
    expect(modele('hera-elu-d-hera').capacites.filter((c) => c.declencheur === 'actif')).toHaveLength(2);
    e = jouer(e, { type: 'activer', joueur: 0, source: u.uid, capacite: 1 });
    expect(e.joueurs[0].bonusInfection).toBe(1);
    // Cumulable : un tour plus tard, 2.
    e = passerJusqua(passerJusqua(e, 'actifs', 1), 'actifs', 0);
    e = jouer(e, { type: 'activer', joueur: 0, source: u.uid, capacite: 1 });
    expect(e.joueurs[0].bonusInfection).toBe(2);
  });

  it("Umsurg : le bonus touche un pion adverse qui entre sur une case infectée, pas vos pions", () => {
    let e = positionVide('combat');
    e.joueurs[0].bonusInfection = 1;
    e.casesInfectees.push({ x: 3, y: 4 }, { x: 5, y: 4 });
    const ennemi = poser(e, 'universelles-chevalier', 1, 3, 5); // 4 PV
    const mien = poser(e, 'universelles-chevalier', 0, 5, 3);
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: mien.uid, vers: { x: 5, y: 4 } });
    expect(pion(e, mien.uid)!.pv).toBe(3);
    e.joueurActif = 1;
    e.pionsDeplaces = [];
    e = jouer(e, { type: 'deplacer', joueur: 1, pion: ennemi.uid, vers: { x: 3, y: 4 } });
    expect(pion(e, ennemi.uid)!.pv).toBe(2);
  });

  it("hera-lisvall-ba-la-peste-vivante : 4 H V D, Eclaireur ; +1 ATK et +1 PV par case infectée du plateau", () => {
    const m = modele('hera-lisvall-ba-la-peste-vivante');
    expect(m.types).toContain('Eclaireur');
    let e = positionVide('combat');
    const l = poser(e, 'hera-lisvall-ba-la-peste-vivante', 0, 3, 1);
    const base = { atk: l.atk, pv: l.pv };
    e.casesInfectees.push({ x: 0, y: 4 }, { x: 7, y: 5 });
    e = jouer(e, { type: 'passer', joueur: 0 }); // recalcule les auras
    expect(pion(e, l.uid)).toMatchObject({ atk: base.atk + 2 });
    expect(pion(e, l.uid)!.pvMax).toBe(m.pv as number + 2);
  });

  it("hera-peste-noire (Scarification) : 3 dégâts à un de vos Empereurs, qui gagne +2 déplacement", () => {
    let e = positionVide('jeu');
    const emp = poser(e, 'empereur', 0, 3, 0, 'vrai');
    e = jouerCarte(e, 'hera-peste-noire');
    expect(pion(e, emp.uid)!.pv).toBe(emp.pv - 3);
    expect(pion(e, emp.uid)!.deplacement.cases).toBe(emp.deplacement.cases + 2);
  });

  it("khim-tay-revelation (Révélation) : regardez la main adverse et choisissez la carte qu'il défausse", () => {
    let e = positionVide('jeu');
    const cible = e.joueurs[1].main[1]!;
    e = jouerCarte(e, 'khim-tay-revelation');
    expect(e.decision?.joueur).toBe(0);
    expect(e.decision!.options).toHaveLength(e.joueurs[1].main.length);
    e = repondre(e, { carte: cible.uid });
    expect(e.joueurs[1].main.some((c) => c.uid === cible.uid)).toBe(false);
    expect(e.joueurs[1].cimetiere.at(-1)!.uid).toBe(cible.uid);
  });

  it("khim-tay-tiseuse-de-toile (Tiseuse de toile) : Vol ; actif, ce pion gagne +1 déplacement, définitif", () => {
    let e = positionVide('actifs');
    const t = poser(e, 'khim-tay-tiseuse-de-toile', 0, 3, 1);
    expect(t.motsCles).toContain('Vol');
    e = jouer(e, { type: 'activer', joueur: 0, source: t.uid });
    expect(pion(e, t.uid)!.deplacement.cases).toBe(5);
    e = passerJusqua(passerJusqua(e, 'jeu', 1), 'jeu', 0);
    expect(pion(e, t.uid)!.deplacement.cases).toBe(5);
  });

  it("khim-tay-tisseuse-de-toile (Umis Grise) : Voyance ; actif, piochez 1 carte", () => {
    let e = positionVide('actifs');
    const u = poser(e, 'khim-tay-tisseuse-de-toile', 0, 3, 1);
    const main = e.joueurs[0].main.length;
    e = jouer(e, { type: 'activer', joueur: 0, source: u.uid });
    if (e.decision) e = jouer(e, { type: 'choisir', joueur: 0, option: 0 });
    expect(e.joueurs[0].main).toHaveLength(main + 1);
  });

  it("renanda-cavalier-mutagene (Vasile Davorin) : 4 faveurs Héra ; +1 PV chaque fois qu'un pion adverse entre sur une case infectée ; actif, infectez 1 case", () => {
    expect(modele('renanda-cavalier-mutagene').coutFaveurs).toEqual({ hera: 4 });
    let e = positionVide('combat');
    const v = poser(e, 'renanda-cavalier-mutagene', 0, 0, 1);
    e.casesInfectees.push({ x: 3, y: 4 }, { x: 5, y: 2 });
    const ennemi = poser(e, 'universelles-chevalier', 1, 3, 5);
    const mien = poser(e, 'universelles-chevalier', 0, 5, 3);
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: mien.uid, vers: { x: 5, y: 2 } });
    expect(pion(e, v.uid)!.pv).toBe(v.pv); // un pion allié ne compte pas
    e.joueurActif = 1;
    e.pionsDeplaces = [];
    e = jouer(e, { type: 'deplacer', joueur: 1, pion: ennemi.uid, vers: { x: 3, y: 4 } });
    expect(pion(e, v.uid)).toMatchObject({ pv: v.pv + 1, pvMax: v.pvMax + 1 });
  });

  it("renanda-chantier-naval (Citadelle des Nuages) : vos pions et Empereurs de sa colonne ont Vol et +1 déplacement", () => {
    let e = positionVide('combat');
    poserBatiment(e, 'renanda-chantier-naval', 0, 3);
    const dans = poser(e, TEMOIN, 0, 3, 2);
    const hors = poser(e, TEMOIN, 0, 4, 2);
    const ennemi = poser(e, TEMOIN, 1, 3, 6);
    e = jouer(e, { type: 'deplacer', joueur: 0, pion: hors.uid, vers: { x: 4, y: 3 } });
    expect(pion(e, dans.uid)!.motsCles).toContain('Vol');
    expect(pion(e, dans.uid)!.deplacement.cases).toBe(3);
    expect(pion(e, hors.uid)!.motsCles).not.toContain('Vol');
    expect(pion(e, ennemi.uid)!.motsCles).not.toContain('Vol');
  });

  it("renanda-grande-maree (Grande marée) : repousse les pions adverses de 3 cases, puis vos pions avancent de 3 cases", () => {
    let e = positionVide('jeu');
    const mien = poser(e, TEMOIN, 0, 2, 1);
    const ennemi = poser(e, TEMOIN, 1, 5, 3);
    e = jouerCarte(e, 'renanda-grande-maree');
    expect(pion(e, mien.uid)).toMatchObject({ x: 2, y: 4 });
    expect(pion(e, ennemi.uid)).toMatchObject({ x: 5, y: 6 });
  });

  it("renanda-port-franc (Port des aventuriers) : vos pions de sa colonne ont Hâte et Double attaque", () => {
    let e = positionVide('combat');
    poserBatiment(e, 'renanda-port-franc', 0, 2);
    const p = poser(e, TEMOIN, 0, 2, 2);
    e = jouer(e, { type: 'passer', joueur: 0 });
    expect(pion(e, p.uid)!.motsCles).toEqual(expect.arrayContaining(['Hâte', 'Double attaque']));
  });

  it("renanda-telepherique (Téléphérique) : échangez la position de 2 de vos pions ou Empereurs", () => {
    let e = positionVide('jeu');
    const a = poser(e, TEMOIN, 0, 1, 1);
    const b = poser(e, TEMOIN, 0, 6, 2);
    poser(e, TEMOIN, 1, 4, 6);
    e = jouerCarte(e, 'renanda-telepherique');
    e = repondre(e, { pion: a.uid });
    e = repondre(e, { pion: b.uid });
    expect(pion(e, a.uid)).toMatchObject({ x: 6, y: 2 });
    expect(pion(e, b.uid)).toMatchObject({ x: 1, y: 1 });
  });

  it("universelles-caserne (Caserne) : actif, payez 2 PO pour invoquer 1 jeton Guerrier", () => {
    let e = positionVide('actifs');
    const c = poserBatiment(e, 'universelles-caserne', 0, 2);
    e.joueurs[0].dollars = 1;
    erreur(e, { type: 'activer', joueur: 0, source: c.uid });
    e.joueurs[0].dollars = 2;
    e = jouer(e, { type: 'activer', joueur: 0, source: c.uid });
    if (e.decision) e = jouer(e, { type: 'choisir', joueur: 0, option: 0 });
    expect(e.joueurs[0].dollars).toBe(0);
    expect(e.pions.filter((p) => p.proprietaire === 0 && p.modele === 'jeton-milicien')).toHaveLength(1);
  });

  it("universelles-tribut-des-quatre-royaumes (Soudoiement) : Commun, 3 PO ; l'ATK d'un pion adverse passe à 0, puis piochez 1 carte", () => {
    expect(modele('universelles-tribut-des-quatre-royaumes')).toMatchObject({ nom: 'Soudoiement', rarete: 'Commun', coutDollars: 3, coutFaveurs: {} });
    let e = positionVide('jeu');
    const ennemi = poser(e, 'universelles-chevalier', 1, 3, 5);
    const main = e.joueurs[0].main.length;
    e = jouerCarte(e, 'universelles-tribut-des-quatre-royaumes');
    if (e.decision) e = jouer(e, { type: 'choisir', joueur: 0, option: 0 });
    expect(pion(e, ennemi.uid)!.atk).toBe(0);
    expect(e.joueurs[0].main).toHaveLength(main + 1);
  });

  it("jeton-tombe (Tombe) : elle se pose sur n'importe quelle case libre du plateau", () => {
    expect(JETONS.get('jeton-tombe')!.poseLibre).toBe(true);
  });
});
