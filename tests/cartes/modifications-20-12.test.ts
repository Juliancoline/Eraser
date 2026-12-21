// Report de l'atelier du 20/12/2026 : cartes refaites par Julian (Flèche de la forêt, SangRoyal, Adlmarad et le jeton
// Pantin, Framansia, Recousue, Dryade maudite, Garde du corps). Ces tests remplacent ceux des anciennes versions,
// retirés des fichiers de leur deck ; les cartes dont seule une valeur change (Tribut interdite, Destruction, Colosse,
// Œil de Khim Tay) gardent leur test, mis à jour.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { recalculer } from '../../src/moteur/derive.ts';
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

  it('hera-adlmarad-la-domination (Adlmarad) : 8 faveurs Héra ; chaque carte que vous piochez invoque 1 jeton Pantin', () => {
    expect(modele('hera-adlmarad-la-domination')).toMatchObject({ coutFaveurs: { hera: 8 } });
    let e = positionVide('pioche');
    poser(e, 'hera-adlmarad-la-domination', 0, 7, 0);
    const pantins = (s: Etat) => s.pions.filter((p) => p.modele === 'jeton-pantin' && p.proprietaire === 0);
    e = jouer(e, { type: 'piocher', joueur: 0 });
    if (e.pioche) e = jouer(e, { type: 'garder_carte', joueur: 0, index: 0 });
    if (e.decision) e = choisir(e, 0);
    expect(pantins(e)).toHaveLength(1);
    // Pion bâtiment (21/12/2026) : il se pose comme eux, sur vos premières rangées (4 aux règles des tests).
    expect(pantins(e)[0].types).toContain('Pion bâtiment');
    expect(pantins(e)[0].y).toBeLessThan(e.options.rangeesPionsBatiments!);
    // Une pioche d'effet compte aussi, une carte par Pantin ; pas celles de l'adversaire.
    let r = appliquerEffets(e, 0, [{ brique: 'piocher', nombre: 2 }]).etat;
    while (r.decision) r = choisir(r, 0);
    expect(pantins(r)).toHaveLength(3);
    r = appliquerEffets(r, 1, [{ brique: 'piocher', nombre: 1 }]).etat;
    expect(pantins(r)).toHaveLength(3);
  });

  it('jeton-pantin (Pantin, 21/12/2026) : 1/1, pion bâtiment immobile ; actif, échange sa place avec un pion ou Empereur allié', () => {
    let e = positionVide('actifs');
    const p = poser(e, 'jeton-pantin', 0, 3, 1);
    expect([p.atk, p.pv, p.deplacement.cases]).toEqual([1, 1, 0]);
    expect(p.types).toEqual(['Pion bâtiment', 'Fixe']);
    expect(deplacementsPossibles(e, p.uid)).toEqual([]);
    const allie = poser(e, TEMOIN, 0, 6, 3);
    const emp = poser(e, 'empereur', 0, 0, 0, 'vrai');
    poser(e, TEMOIN, 1, 4, 5); // un pion adverse n'est pas proposé
    e = jouer(e, { type: 'activer', joueur: 0, source: p.uid });
    expect(e.decision!.options).toHaveLength(2);
    e = choisir(e, e.decision!.options.findIndex((o) => 'pion' in o && o.pion === allie.uid));
    expect(pion(e, p.uid)).toMatchObject({ x: 6, y: 3 });
    expect(pion(e, allie.uid)).toMatchObject({ x: 3, y: 1 });
    expect(pion(e, emp.uid)).toMatchObject({ x: 0, y: 0 });
    // Plus d'effet à sa mort.
    const f = positionVide('combat');
    const q = poser(f, 'jeton-pantin', 0, 3, 1);
    const tueur = poser(f, TEMOIN, 1, 3, 2);
    fixerStats(f, tueur, { atk: 3, pv: 9 });
    f.joueurActif = 1;
    const s = jouer(f, { type: 'attaquer', joueur: 1, pion: tueur.uid, cible: { pion: q.uid } });
    expect(pion(s, q.uid)).toBeUndefined();
    expect(pion(s, tueur.uid)!.pv).toBe(9);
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

// Troisième report du 20/12/2026 : mot-clé Conquérant, statistiques changées, note de Julian sur la Cité de Sang.
describe('Conquérant et mal de l\'invocation des effets (20/12/2026, troisième report)', () => {
  const conquerant = (e: Etat, p: { uid: string }) => {
    const q = pion(e, p.uid)!;
    q.base.motsCles.push('Conquérant');
    recalculer(e);
    return q;
  };

  it('Conquérant : il prend la place du pion qu\'il élimine par son attaque, au contact comme de loin', () => {
    let e = positionVide('combat');
    const g = conquerant(e, poser(e, TEMOIN, 0, 3, 3));
    const cible = poser(e, TEMOIN, 1, 3, 4);
    fixerStats(e, cible, { pv: 1 });
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: g.uid, cible: { pion: cible.uid } });
    expect(pion(e, cible.uid)).toBeUndefined();
    expect(pion(e, g.uid)).toMatchObject({ x: 3, y: 4 });
    // Ce n'est pas un des déplacements du tour.
    expect(e.pionsDeplaces).not.toContain(g.uid);

    // De loin : l'Archer saute sur la case de sa victime ; il entre sur la case (case infectée : 1 dégât).
    let f = positionVide('combat');
    const a = conquerant(f, poser(f, 'universelles-archer', 0, 3, 1));
    const loin = poser(f, TEMOIN, 1, 3, 4);
    fixerStats(f, loin, { pv: 1 });
    f.casesInfectees.push({ x: 3, y: 4 });
    f = jouer(f, { type: 'attaquer', joueur: 0, pion: a.uid, cible: { pion: loin.uid } });
    expect(pion(f, a.uid)).toMatchObject({ x: 3, y: 4, pv: 1 });
  });

  it('Conquérant : rien si la cible survit, ni pour un Empereur ; sans le mot-clé, rien', () => {
    let e = positionVide('combat');
    const g = conquerant(e, poser(e, TEMOIN, 0, 3, 3));
    const solide = poser(e, TEMOIN, 1, 3, 4);
    fixerStats(e, solide, { pv: 9 });
    e = jouer(e, { type: 'attaquer', joueur: 0, pion: g.uid, cible: { pion: solide.uid } });
    expect(pion(e, g.uid)).toMatchObject({ x: 3, y: 3 });

    let f = positionVide('combat');
    const h = conquerant(f, poser(f, TEMOIN, 0, 3, 3));
    const faux = poser(f, 'empereur', 1, 3, 4, 'faux');
    fixerStats(f, faux, { pv: 1 });
    f = jouer(f, { type: 'attaquer', joueur: 0, pion: h.uid, cible: { pion: faux.uid } });
    expect(pion(f, faux.uid)).toBeUndefined();
    expect(pion(f, h.uid)).toMatchObject({ x: 3, y: 3 });

    let s = positionVide('combat');
    const t = poser(s, TEMOIN, 0, 3, 3);
    const v = poser(s, TEMOIN, 1, 3, 4);
    fixerStats(s, v, { pv: 1 });
    s = jouer(s, { type: 'attaquer', joueur: 0, pion: t.uid, cible: { pion: v.uid } });
    expect(pion(s, t.uid)).toMatchObject({ x: 3, y: 3 });
  });

  it('cartes Conquérant : jeton Zal\'Dry (sans Enragé), Huacoàlt (sans Ancré), Zajaex\'us (+2 déplacement, Colosse)', () => {
    const e = positionVide('combat');
    expect(poser(e, 'jeton-goule', 0, 1, 1).motsCles).toEqual(['Conquérant']);
    for (const id of ['filitus-golem-de-pierre', 'hera-arpenteur-de-la-fange', 'hera-cauchemar', 'hera-unathamas', 'renanda-chevalier', 'renanda-errol-capitaine-du-leviathan']) {
      expect(modele(id).motsCles, id).toContain('Conquérant');
    }
    expect(modele('hera-amalgame-des-damnes').motsCles).toEqual(['Conquérant']);
    expect(modele('hera-amalgame-des-damnes').nom).toBe('Huacoàlt - Misère');
    const z = modele('hera-zajaex-us');
    expect(z.motsCles).toEqual(['Conquérant']);
    expect(z.deplacement).toMatchObject({ cases: 1 });
    expect(z.deplacement.directions).toHaveLength(8);
    let f = positionVide('jeu');
    f.joueurs[0].faveurs.hera = 20;
    poser(f, 'empereur', 0, 1, 0, 'vrai');
    const faux = poser(f, 'empereur', 0, 6, 0, 'faux');
    const uid = donnerCarte(f, 0, 'hera-zajaex-us');
    f = jouer(f, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 3, y: 1 } });
    while (f.decision) f = choisir(f, option(f, { pion: faux.uid }));
    const zp = f.pions.find((p) => p.modele === 'hera-zajaex-us')!;
    expect(zp.deplacement.cases).toBe(3);
  });

  it("Cité de Sang posée ce tour : ses dégâts n'atteignent pas un Empereur resté dans sa moitié ; le tour suivant, si", () => {
    const regles = { malInvocationEmpereurs: true, malInvocationMoitie: true, malInvocationEffets: true };
    const e = positionVide('actifs', regles);
    const cite = poserBatiment(e, 'hera-gibet-des-rois', 0, 3);
    cite.arriveTour = e.tour;
    const emp = poser(e, 'empereur', 1, 3, 7, 'vrai');
    fixerStats(e, emp, { pv: 10 });
    const r = jouerAvec(e, { type: 'activer', joueur: 0, source: cite.uid });
    expect(pion(r.etat, emp.uid)!.pv).toBe(10);
    expect(r.evenements).toContainEqual(expect.objectContaining({ type: 'degats', victime: emp.uid, montant: 0, annule: "Mal de l'invocation" }));
    // Un pion, lui, est touché.
    const f = positionVide('actifs', regles);
    const c2 = poserBatiment(f, 'hera-gibet-des-rois', 0, 3);
    c2.arriveTour = f.tour;
    const p = poser(f, TEMOIN, 1, 3, 7);
    fixerStats(f, p, { pv: 10 });
    expect(pion(jouer(f, { type: 'activer', joueur: 0, source: c2.uid }), p.uid)!.pv).toBe(5);
    // Posée à un tour d'avant : l'Empereur est touché.
    const g = positionVide('actifs', regles);
    const c3 = poserBatiment(g, 'hera-gibet-des-rois', 0, 3);
    c3.arriveTour = g.tour - 2;
    const emp2 = poser(g, 'empereur', 1, 3, 7, 'vrai');
    fixerStats(g, emp2, { pv: 10 });
    expect(pion(jouer(g, { type: 'activer', joueur: 0, source: c3.uid }), emp2.uid)!.pv).toBe(5);
    // Un Empereur sorti de sa moitié n'est plus protégé.
    const h = positionVide('actifs', regles);
    const c4 = poserBatiment(h, 'hera-gibet-des-rois', 0, 3);
    c4.arriveTour = h.tour;
    const emp3 = poser(h, 'empereur', 1, 3, 2, 'vrai');
    fixerStats(h, emp3, { pv: 10 });
    expect(pion(jouer(h, { type: 'activer', joueur: 0, source: c4.uid }), emp3.uid)!.pv).toBe(5);
  });

  it("un pion arrivé ce tour n'inflige pas de dégâts par ses effets à un Empereur resté dans sa moitié (Enragé y échappe)", () => {
    const regles = { malInvocationEmpereurs: true, malInvocationMoitie: true, malInvocationEffets: true };
    const e = positionVide('actifs', regles);
    const source = poser(e, TEMOIN, 0, 3, 1);
    source.arriveTour = e.tour;
    const emp = poser(e, 'empereur', 1, 3, 7, 'vrai');
    fixerStats(e, emp, { pv: 10 });
    const frapper = [{ brique: 'infliger', cible: { qui: 'tous', objet: 'empereur', camp: 'adverse' }, valeur: 3 }];
    expect(pion(appliquerEffets(e, 0, frapper, source).etat, emp.uid)!.pv).toBe(10);
    // Un sort n'est pas concerné.
    expect(pion(appliquerEffets(e, 0, frapper).etat, emp.uid)!.pv).toBe(7);
    // Enragé y échappe.
    source.base.motsCles.push('Enragé');
    recalculer(e);
    expect(pion(appliquerEffets(e, 0, frapper, source).etat, emp.uid)!.pv).toBe(7);
    // Sans l'option (parties d'avant), rien ne change.
    const f = positionVide('actifs', { malInvocationEmpereurs: true, malInvocationMoitie: true, malInvocationEffets: false });
    const s2 = poser(f, TEMOIN, 0, 3, 1);
    s2.arriveTour = f.tour;
    const emp2 = poser(f, 'empereur', 1, 3, 7, 'vrai');
    fixerStats(f, emp2, { pv: 10 });
    expect(pion(appliquerEffets(f, 0, frapper, s2).etat, emp2.uid)!.pv).toBe(7);
  });
});
