/**
 * Défauts trouvés par la relecture du code du 22/12/2026 (demande de Julian : « vérification globale du code à la
 * recherche de bugs »), un test par défaut corrigé.
 */
import { describe, expect, it } from 'vitest';
import { donnerCarte, fixerStats, jouer, poser, positionVide, SOLIDE, TEMOIN } from './aide.ts';
import { infliger } from '../src/moteur/combat.ts';
import { recalculer } from '../src/moteur/derive.ts';
import { resoudre } from '../src/moteur/effets.ts';
import { appliquer, copieProfonde, copierEtat, creerPartie } from '../src/moteur/partie.ts';
import { vuePour } from '../src/moteur/vue.ts';
import { decksParDefaut } from '../src/moteur/decks-depart.ts';
import type { Evenement } from '../src/moteur/types.ts';

const MAL = { malInvocationEmpereurs: true, malInvocationMoitie: true, malInvocationEffets: true };

describe('Relecture du 22/12/2026 : moteur', () => {
  it("poser un piège ne révèle pas la case d'un piège adverse caché (elle reste proposée)", () => {
    const e = positionVide('jeu', { piegesZonesDeploiement: true });
    e.joueurs[0].faveurs.renanda = 50;
    e.joueurs[0].dollars = 50;
    e.pieges.push({ uid: 'gX', proprietaire: 1, x: 5, y: 4, type: 'bombe', source: 'renanda-bombe' });
    e.pieges.push({ uid: 'gY', proprietaire: 0, x: 6, y: 4, type: 'bombe', source: 'renanda-bombe' });
    const f = jouer(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, 'renanda-bombe') });
    const cases = vuePour(f, 0).decision!.options.map((o) => ('case' in o ? `${o.case!.x},${o.case!.y}` : ''));
    expect(cases).toContain('5,4'); // le piège adverse, caché
    expect(cases).not.toContain('6,4'); // le sien, connu
  });

  it('Prolifération : une Muraille doublée tient en entier, sans recouvrir un pion', () => {
    const e = positionVide('jeu');
    for (const d of ['filitus', 'hera', 'khim_tay'] as const) e.joueurs[0].faveurs[d] = 50;
    poser(e, 'jeton-muraille', 0, 0, 3);
    // Zone de déploiement (rangées 0 et 1) : des cases libres isolées, et une seule paire libre, en (6,1)-(7,1).
    for (const x of [1, 3, 5, 7]) poser(e, SOLIDE, 0, x, 0);
    for (const x of [1, 3, 5]) poser(e, SOLIDE, 0, x, 1);
    const f = jouer(e, { type: 'jouer_carte', joueur: 0, carte: donnerCarte(e, 0, 'filitus-sanctuaire-inviolable') });
    const murailles = f.pions.filter((p) => p.modele === 'jeton-muraille');
    expect(murailles.map((p) => `${p.x},${p.y}`).sort()).toEqual(['0,3', '6,1']);
    const occupees = f.pions.flatMap((p) => Array.from({ length: p.largeur }, (_, i) => `${p.x + i},${p.y}`));
    expect(new Set(occupees).size).toBe(occupees.length);
  });

  it("Destruction qui avance n'attaque pas un Empereur épargné par le mal de l'invocation", () => {
    const e = positionVide('actifs', MAL);
    e.joueurs[0].faveurs.hera = 50;
    const d = poser(e, 'hera-unathamas', 0, 3, 3);
    const s = poser(e, TEMOIN, 0, 0, 0);
    const emp = poser(e, 'empereur', 1, 3, 4, 'vrai');
    let f = jouer(e, { type: 'activer', joueur: 0, source: d.uid, capacite: 0 });
    if (f.decision) f = jouer(f, { type: 'choisir', joueur: 0, option: f.decision.options.findIndex((o) => 'pion' in o && o.pion === s.uid) });
    expect(f.pions.find((p) => p.uid === emp.uid)!.pv).toBe(emp.pv);
  });

  it('Destruction qui élimine le pion qui la bloque prend sa place (Conquérant)', () => {
    const e = positionVide('actifs', MAL);
    e.joueurs[0].faveurs.hera = 50;
    e.tour = 5;
    const d = poser(e, 'hera-unathamas', 0, 3, 2);
    d.arriveTour = 1;
    const s = poser(e, TEMOIN, 0, 0, 0);
    poser(e, 'empereur', 1, 3, 7, 'vrai');
    const v = poser(e, TEMOIN, 1, 3, 3);
    fixerStats(e, d, { atk: 10 });
    recalculer(e);
    let f = jouer(e, { type: 'activer', joueur: 0, source: d.uid, capacite: 0 });
    if (f.decision) f = jouer(f, { type: 'choisir', joueur: 0, option: f.decision.options.findIndex((o) => 'pion' in o && o.pion === s.uid) });
    expect(f.pions.some((p) => p.uid === v.uid)).toBe(false);
    expect(f.pions.find((p) => p.uid === d.uid)).toMatchObject({ x: 3, y: 3 });
  });

  it("une mort par une case infectée n'est plus attribuée au pion qui avait blessé la victime avant", () => {
    const e = positionVide('combat');
    const k = poser(e, 'khim-tay-chroniqueur', 0, 3, 3);
    const v = poser(e, SOLIDE, 1, 4, 4);
    const f = jouer(e, { type: 'attaquer', joueur: 0, pion: k.uid, cible: { pion: v.uid } });
    const v2 = f.pions.find((p) => p.uid === v.uid)!;
    expect(v2.blessePar).toBe(k.uid);
    const main = f.joueurs[0].main.length;
    const ev: Evenement[] = [infliger(f, { victime: v2, montant: 50, source: 'infection', raison: 'infection' })];
    resoudre(f, ev);
    expect(f.pions.some((p) => p.uid === v.uid)).toBe(false);
    expect(f.joueurs[0].main.length).toBe(main); // le Percepteur ne pioche pas
  });

  it("la poussée bloquée d'un pion arrivé ce tour épargne un Empereur resté dans sa moitié", () => {
    const e = positionVide('actifs', { ...MAL, degatsPoussee: { parCase: 1, reductionDerriere: 1 } });
    const t = poser(e, 'renanda-tamponneuse', 0, 3, 3);
    const emp = poser(e, 'empereur', 1, 3, 4, 'vrai');
    poser(e, SOLIDE, 1, 3, 5);
    const f = jouer(e, { type: 'activer', joueur: 0, source: t.uid, capacite: 0 });
    expect(f.pions.find((p) => p.uid === emp.uid)!.pv).toBe(emp.pv);
  });

  it("la copie d'un état est profonde, sauf les options, partagées, que rien ne change pendant la partie", () => {
    const e = creerPartie({ graine: 4, options: { decksConstruits: decksParDefaut() } });
    const c = copierEtat(e);
    expect(c).toEqual(e);
    expect(c.options).toBe(e.options);
    expect(c.joueurs).not.toBe(e.joueurs);
    expect(c.historique).not.toBe(e.historique);
    c.joueurs[0].dollars += 5;
    c.construits.piles[0].pop();
    expect(e.joueurs[0].dollars).toBe(c.joueurs[0].dollars - 5);
    expect(e.construits.piles[0].length).toBe(c.construits.piles[0].length + 1);
    expect(copieProfonde({ a: [1, { b: undefined }], c: Infinity })).toEqual({ a: [1, { b: undefined }], c: Infinity });
    // appliquer ne touche pas à l'état reçu
    const avant = JSON.stringify(e);
    appliquer(e, { type: 'placer_empereurs', joueur: e.joueurActif, vrai: { x: 0, y: e.joueurActif === 0 ? 0 : 8 }, faux: { x: 1, y: e.joueurActif === 0 ? 0 : 8 } });
    expect(JSON.stringify(e)).toBe(avant);
  });
});
