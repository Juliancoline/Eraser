// Un test par carte Récompense (data/cartes/recompenses.json) : l'effet traduit dans data/effets/recompenses.json
// produit dans le moteur ce que dit le texte de la carte. Ces cartes ne sont dans aucun deck : une quête les donne.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { appliquer, coutCarte } from '../../src/moteur/partie.ts';
import { ErreurRegle } from '../../src/moteur/types.ts';
import type { Etat } from '../../src/moteur/types.ts';
import { donnerCarte, fixerStats, jouer, jouerAvec, option, pion, poser, positionVide, TEMOIN } from '../aide.ts';

/** Répond à chaque choix de case par la première case proposée. */
function premieresCases(e: Etat): Etat {
  for (let garde = 0; e.decision && garde < 10; garde++) e = jouer(e, { type: 'choisir', joueur: e.decision.joueur, option: 0 });
  return e;
}

describe('Cartes Récompense', () => {
  it('recompense-isunis-la-darpha-perdue : à son arrivée, un de vos Empereurs gagne +4 ATK, +4 PV, +4 déplacement et +4 portée', () => {
    const m = modele('recompense-isunis-la-darpha-perdue');
    expect(m).toMatchObject({ recompense: true, categorie: 'Pion', atk: 1, pv: 1, coutDollars: 0, coutFaveurs: { khim_tay: 1, filitus: 1 } });
    const e = positionVide('jeu');
    const vrai = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const faux = poser(e, 'empereur', 0, 4, 0, 'faux');
    const adverse = poser(e, 'empereur', 1, 3, 7, 'vrai');
    const uid = donnerCarte(e, 0, m.id);
    expect(coutCarte(e, 0, e.joueurs[0].main.find((c) => c.uid === uid)!)).toEqual({ dollars: 0, faveurs: { khim_tay: 1, filitus: 1 } });
    // Sans les faveurs des deux decks, la carte ne se joue pas.
    e.joueurs[0].faveurs.khim_tay = 1;
    expect(() => appliquer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 0, y: 1 } })).toThrow(ErreurRegle);
    e.joueurs[0].faveurs.filitus = 1;
    let apres = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 0, y: 1 } });
    // Le joueur choisit lequel de ses deux Empereurs, jamais un Empereur adverse.
    expect(apres.decision?.options).toHaveLength(2);
    apres = jouer(apres, { type: 'choisir', joueur: 0, option: option(apres, { pion: faux.uid }) });
    expect(apres.decision).toBeNull();
    const renforce = pion(apres, faux.uid)!;
    expect(renforce).toMatchObject({ atk: faux.atk + 4, pv: faux.pv + 4, pvMax: faux.pvMax + 4 });
    expect(renforce.deplacement.cases).toBe(faux.deplacement.cases + 4);
    expect(renforce.portee.cases).toBe(faux.portee.cases + 4);
    expect(pion(apres, vrai.uid)).toMatchObject({ atk: vrai.atk, pv: vrai.pv });
    expect(pion(apres, adverse.uid)).toMatchObject({ atk: adverse.atk, pv: adverse.pv });
    // Isunis reste en jeu : un pion 1 ATK / 1 PV.
    expect(apres.pions.find((p) => p.carte?.uid === uid)).toMatchObject({ x: 0, y: 1, atk: 1, pv: 1, proprietaire: 0 });
    expect(apres.joueurs[0].faveurs).toMatchObject({ khim_tay: 0, filitus: 0 });
  });

  it('recompense-la-compagnie-de-la-rose-ardente : à son arrivée, invoque Errol, Sirius Brimstone, Umis Grise et Sieg Korvin sur la zone de déploiement, avec +3 ATK et +3 PV', () => {
    const m = modele('recompense-la-compagnie-de-la-rose-ardente');
    expect(m).toMatchObject({ recompense: true, categorie: 'Pion', coutFaveurs: { khim_tay: 1, renanda: 1 } });
    const invoques = ['renanda-saboteuse', 'khim-tay-colosse-de-l-oracle', 'khim-tay-tisseuse-de-toile', 'renanda-navigatrice-des-brumes'];
    const e = positionVide('jeu');
    e.joueurs[0].faveurs.khim_tay = 1;
    e.joueurs[0].faveurs.renanda = 1;
    const uid = donnerCarte(e, 0, m.id);
    const cimetiere = e.joueurs[0].cimetiere.length;
    let apres = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 0, y: 0 } });
    expect(apres.decision?.consigne).toContain(modele(invoques[0]).nom); // une case au choix pour chacun, dans l'ordre du texte
    // Les cases sont toutes choisies avant qu'aucun pion n'arrive : chaque question rappelle les pions déjà placés
    // (`poses`), pour que l'interface les montre sur le plateau.
    expect(apres.decision?.poses ?? []).toEqual([]);
    const premiere = apres.decision!.options[0] as { case: { x: number; y: number } };
    const suite = jouer(apres, { type: 'choisir', joueur: 0, option: 0 });
    expect(suite.decision?.consigne).toContain(modele(invoques[1]).nom);
    expect(suite.decision?.poses).toEqual([{ case: premiere.case, modele: invoques[0] }]);
    expect(suite.pions.some((p) => p.modele === invoques[0])).toBe(false);
    expect(suite.decision!.options.some((o) => 'case' in o && o.case.x === premiere.case.x && o.case.y === premiere.case.y)).toBe(false);
    apres = premieresCases(apres);
    for (const id of invoques) {
      const p = apres.pions.find((q) => q.modele === id)!;
      const base = modele(id);
      expect(p).toMatchObject({ proprietaire: 0, atk: Number(base.atk) + 3, pv: Number(base.pv) + 3, carte: null });
      expect(p.y).toBeLessThan(2); // zone de déploiement
      expect(p.motsCles).toEqual(base.motsCles);
    }
    expect(apres.pions.filter((p) => p.proprietaire === 0)).toHaveLength(5);
    expect(apres.pions.find((p) => p.carte?.uid === uid)).toMatchObject({ atk: 1, pv: 1 }); // elle-même ne gagne rien
    // Ce ne sont pas des cartes : éliminé, un pion invoqué ne va pas au cimetière.
    const mort = structuredClone(apres);
    const errol = mort.pions.find((p) => p.modele === invoques[0])!;
    mort.phase = 'combat';
    mort.joueurActif = 1;
    const tueur = poser(mort, TEMOIN, 1, errol.x, errol.y + 1);
    fixerStats(mort, tueur, { atk: 50 });
    const fin = jouer(mort, { type: 'attaquer', joueur: 1, pion: tueur.uid, cible: { pion: errol.uid } });
    expect(pion(fin, errol.uid)).toBeUndefined();
    expect(fin.joueurs[0].cimetiere).toHaveLength(cimetiere);

    // Zone de déploiement presque pleine : seuls les premiers du texte arrivent.
    const plein = structuredClone(e);
    for (let x = 0; x < 8; x++) for (let y = 0; y < 2; y++) if (!(y === 0 && x < 3)) poser(plein, TEMOIN, 0, x, y);
    const peu = premieresCases(jouer(plein, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 0, y: 0 } }));
    expect(invoques.map((id) => peu.pions.some((p) => p.modele === id))).toEqual([true, true, false, false]);
    // Aucune case libre pour invoquer : le pion arrive seul, son effet est sans suite (comme tout pion qui invoque).
    const comble = structuredClone(e);
    for (let x = 0; x < 8; x++) for (let y = 0; y < 2; y++) if (!(y === 0 && x === 0)) poser(comble, TEMOIN, 0, x, y);
    const seul = jouerAvec(comble, { type: 'jouer_carte', joueur: 0, carte: uid, case: { x: 0, y: 0 } });
    expect(seul.etat.decision).toBeNull();
    expect(seul.etat.pions.some((p) => invoques.includes(p.modele))).toBe(false);
    expect(seul.etat.pions.find((p) => p.carte?.uid === uid)).toMatchObject({ x: 0, y: 0 });
    expect(seul.evenements).toContainEqual(expect.objectContaining({ type: 'sans_cible', modele: m.id }));
  });
});
