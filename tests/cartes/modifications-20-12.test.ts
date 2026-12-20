// Report de l'atelier du 20/12/2026 : cartes refaites par Julian (Flèche de la forêt, SangRoyal, Adlmarad et le jeton
// Pantin, Framansia, Recousue, Dryade maudite, Garde du corps). Ces tests remplacent ceux des anciennes versions,
// retirés des fichiers de leur deck ; les cartes dont seule une valeur change (Tribut interdite, Destruction, Colosse,
// Œil de Khim Tay) gardent leur test, mis à jour.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { appliquer, casesDePose, deplacementsPossibles } from '../../src/moteur/partie.ts';
import { ErreurRegle } from '../../src/moteur/types.ts';
import type { Action, Case, Etat, OptionDecision } from '../../src/moteur/types.ts';
import { TEMOIN, appliquerEffets, choisir, donnerCarte, fixerStats, jouer, jouerAvec, option, pion, poser, poserBatiment, positionVide } from '../aide.ts';

const refus = (e: Etat, a: Action) => expect(() => appliquer(e, a)).toThrow(ErreurRegle);
const pionsProposes = (e: Etat) => (e.decision?.options ?? []).flatMap((o: OptionDecision) => ('pion' in o ? [o.pion] : []));
const dans = (cases: Case[], c: Case) => cases.some((z) => z.x === c.x && z.y === c.y);

describe('Cartes du 20/12/2026', () => {
  it('filitus-archer (Flèche de la forêt) : actif, soignez un pion ou Empereur allié de 1 PV', () => {
    expect(modele('filitus-archer').nom.trim()).toBe('Flèche de la forêt');
    const e = positionVide('actifs');
    const f = poser(e, 'filitus-archer', 0, 0, 0);
    const blesse = poser(e, TEMOIN, 0, 3, 1);
    blesse.pv = 1;
    const emp = poser(e, 'empereur', 0, 4, 0, 'vrai');
    emp.pv = 2;
    const adverse = poser(e, TEMOIN, 1, 3, 6);
    adverse.pv = 1;
    let s = jouer(e, { type: 'activer', joueur: 0, source: f.uid });
    expect(pionsProposes(s)).toContain(emp.uid);
    expect(pionsProposes(s)).not.toContain(adverse.uid);
    s = choisir(s, option(s, { pion: blesse.uid }));
    expect(pion(s, blesse.uid)!.pv).toBe(2);
    expect(pion(s, adverse.uid)!.pv).toBe(1);
  });

  it('filitus-sanatorium-des-fievres (SangRoyal) : une rangée de déploiement de plus, dans sa colonne seulement', () => {
    const e = positionVide('jeu');
    const pionSimple = modele('universelles-mercenaire');
    const pionBatiment = modele('hera-mur');
    // Sans lui : ni la 3e rangée (y = 2), ni la 6e pour un pion bâtiment.
    expect(dans(casesDePose(e, 0, pionSimple), { x: 2, y: 2 })).toBe(false);
    poserBatiment(e, 'filitus-sanatorium-des-fievres', 0, 2);
    const simples = casesDePose(e, 0, pionSimple);
    expect(dans(simples, { x: 2, y: 2 })).toBe(true);
    expect(dans(simples, { x: 3, y: 2 })).toBe(false); // une autre colonne
    expect(dans(simples, { x: 2, y: 5 })).toBe(false); // la 6e rangée : pions bâtiments seulement
    const batiments = casesDePose(e, 0, pionBatiment);
    expect(dans(batiments, { x: 2, y: 5 })).toBe(true);
    expect(dans(batiments, { x: 3, y: 5 })).toBe(false);
    // L'adversaire n'en profite pas.
    expect(dans(casesDePose(e, 1, pionSimple), { x: 2, y: 5 })).toBe(false);
    // Poser un pion sur la case gagnée.
    e.joueurs[0].dollars = 10;
    const uid = donnerCarte(e, 0, 'universelles-mercenaire');
    const s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 2, y: 2 } });
    expect(s.pions.some((p) => p.carte?.uid === uid && p.x === 2 && p.y === 2)).toBe(true);
    refus(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 3, y: 2 } });
  });

  it('hera-adlmarad-la-domination (Adlmarad) : 10 faveurs Héra ; chaque carte que vous piochez invoque 1 jeton Pantin', () => {
    expect(modele('hera-adlmarad-la-domination')).toMatchObject({ coutFaveurs: { hera: 10 } });
    let e = positionVide('pioche');
    poser(e, 'hera-adlmarad-la-domination', 0, 7, 0);
    const pantins = (s: Etat) => s.pions.filter((p) => p.modele === 'jeton-pantin' && p.proprietaire === 0);
    e = jouer(e, { type: 'piocher', joueur: 0 });
    if (e.pioche) e = jouer(e, { type: 'garder_carte', joueur: 0, index: 0 });
    if (e.decision) e = choisir(e, 0);
    expect(pantins(e)).toHaveLength(1);
    // Sur votre zone de déploiement.
    expect(pantins(e)[0].y).toBeLessThan(2);
    // Une pioche d'effet compte aussi, une carte par Pantin ; pas celles de l'adversaire.
    let r = appliquerEffets(e, 0, [{ brique: 'piocher', nombre: 2 }]).etat;
    while (r.decision) r = choisir(r, 0);
    expect(pantins(r)).toHaveLength(3);
    r = appliquerEffets(r, 1, [{ brique: 'piocher', nombre: 1 }]).etat;
    expect(pantins(r)).toHaveLength(3);
  });

  it('jeton-pantin (Pantin) : 1/1, immobile ; à sa mort, 1 dégât à un pion ou Empereur adverse aléatoire', () => {
    const e = positionVide('combat');
    const p = poser(e, 'jeton-pantin', 0, 3, 1);
    expect([p.atk, p.pv, p.deplacement.cases]).toEqual([1, 1, 0]);
    expect(deplacementsPossibles(e, p.uid)).toEqual([]);
    const allie = poser(e, TEMOIN, 0, 5, 1);
    const tueur = poser(e, TEMOIN, 1, 3, 2);
    fixerStats(e, tueur, { atk: 3, pv: 9 });
    e.joueurActif = 1;
    const s = jouer(e, { type: 'attaquer', joueur: 1, pion: tueur.uid, cible: { pion: p.uid } });
    expect(pion(s, p.uid)).toBeUndefined();
    // Le seul pion adverse (vu du Pantin) est le tueur ; votre pion n'est pas touché.
    expect(pion(s, tueur.uid)!.pv).toBe(8);
    expect(pion(s, allie.uid)!.pv).toBe(2);
  });

  it('hera-hospice-des-lepreux (Framansia) : actif, sacrifiez un pion allié ; vos pions et Empereurs gagnent +1 ATK', () => {
    const e = positionVide('actifs');
    const b = poserBatiment(e, 'hera-hospice-des-lepreux', 0, 2);
    const sacrifie = poser(e, TEMOIN, 0, 1, 1);
    const a = poser(e, TEMOIN, 0, 3, 1);
    const jeton = poser(e, 'jeton-goule', 0, 6, 1);
    const emp = poser(e, 'empereur', 0, 4, 0, 'vrai');
    const adverse = poser(e, TEMOIN, 1, 3, 6);
    const atkEmp = emp.atk;
    let s = jouer(e, { type: 'activer', joueur: 0, source: b.uid });
    expect(pionsProposes(s)).not.toContain(adverse.uid);
    expect(pionsProposes(s)).not.toContain(emp.uid);
    s = choisir(s, option(s, { pion: sacrifie.uid }));
    expect(pion(s, sacrifie.uid)).toBeUndefined();
    expect(pion(s, a.uid)!.atk).toBe(3);
    expect(pion(s, jeton.uid)!.atk).toBe(5);
    expect(pion(s, emp.uid)!.atk).toBe(atkEmp + 1);
    expect(pion(s, adverse.uid)!.atk).toBe(2);
    // Sans pion allié à sacrifier, l'actif ne s'utilise pas.
    const f = positionVide('actifs');
    const b2 = poserBatiment(f, 'hera-hospice-des-lepreux', 0, 2);
    poser(f, 'empereur', 0, 4, 0, 'vrai');
    refus(f, { type: 'activer', joueur: 0, source: b2.uid });
  });

  it("hera-revenant (Recousue) : à sa mort, elle retourne dans votre main, une fois par tour pour un même exemplaire", () => {
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.hera = 10;
    e.joueurs[0].faveurs.filitus = 10;
    const uid = donnerCarte(e, 0, 'hera-revenant');
    let s = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 3, y: 1 } });
    // Tuée pendant le tour adverse par un pion à 9 ATK (un nouveau tueur à chaque fois).
    const tuer = (etat: Etat) => {
      const r = etat.pions.find((p) => p.carte?.uid === uid)!;
      const tueur = poser(etat, TEMOIN, 1, r.x, r.y + 1);
      fixerStats(etat, tueur, { atk: 9, pv: 9 });
      etat.phase = 'combat';
      etat.joueurActif = 1;
      const f = jouer(etat, { type: 'attaquer', joueur: 1, pion: tueur.uid, cible: { pion: r.uid } });
      f.joueurActif = 0;
      f.phase = 'jeu';
      return f;
    };
    s = tuer(s);
    expect(s.joueurs[0].main.map((c) => c.uid)).toContain(uid);
    // Rejouée et tuée de nouveau le même tour : elle reste au cimetière.
    s = jouer(s, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 3, y: 1 } });
    s = tuer(s);
    expect(s.joueurs[0].main.map((c) => c.uid)).not.toContain(uid);
    expect(s.joueurs[0].cimetiere.map((c) => c.uid)).toContain(uid);
  });

  it('khim-tay-geolier (Dryade maudite) : 8 ATK, ne peut ni se déplacer ni attaquer ; Magnétique, Riposte', () => {
    const e = positionVide('combat');
    const d = poser(e, 'khim-tay-geolier', 0, 3, 3);
    expect(d.atk).toBe(8);
    expect(d.motsCles).toEqual(['Magnétique', 'Riposte']);
    expect(deplacementsPossibles(e, d.uid)).toEqual([]);
    const adverse = poser(e, TEMOIN, 1, 3, 4);
    fixerStats(e, adverse, { atk: 1, pv: 9 });
    refus(e, { type: 'attaquer', joueur: 0, pion: d.uid, cible: { pion: adverse.uid } });
    // Magnétique : le pion adverse collé ne bouge plus ; Riposte : il prend 8 dégâts s'il l'attaque.
    e.joueurActif = 1;
    expect(deplacementsPossibles(e, adverse.uid)).toEqual([]);
    const s = jouer(e, { type: 'attaquer', joueur: 1, pion: adverse.uid, cible: { pion: d.uid } });
    expect(pion(s, adverse.uid)!.pv).toBe(1);
  });

  it('universelles-garde-du-corps (Garde du corps) : il subit aussi les dégâts infligés à vos pions adjacents', () => {
    const e = positionVide('combat');
    const garde = poser(e, 'universelles-garde-du-corps', 1, 3, 6);
    const protege = poser(e, TEMOIN, 1, 3, 5);
    const loin = poser(e, TEMOIN, 1, 6, 5);
    const a = poser(e, TEMOIN, 0, 3, 4);
    const b = poser(e, TEMOIN, 0, 6, 4);
    const pvGarde = garde.pv;
    const r = jouerAvec(e, { type: 'attaquer', joueur: 0, pion: a.uid, cible: { pion: protege.uid } });
    expect(pion(r.etat, protege.uid)!.pv).toBe(2);
    expect(pion(r.etat, garde.uid)!.pv).toBe(pvGarde - 2);
    // Un pion qui n'est pas adjacent au Garde du corps subit ses dégâts lui-même.
    const r2 = jouerAvec(r.etat, { type: 'attaquer', joueur: 0, pion: b.uid, cible: { pion: loin.uid } });
    expect(pion(r2.etat, loin.uid)).toBeUndefined();
    expect(pion(r2.etat, garde.uid)!.pv).toBe(pvGarde - 2);
  });
});
