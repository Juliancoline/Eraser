// Un test par carte Récompense (data/cartes/recompenses.json) : l'effet traduit dans data/effets/recompenses.json
// produit dans le moteur ce que dit le texte de la carte. Ces cartes ne sont dans aucun deck : une quête les donne.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import { appliquer } from '../../src/moteur/partie.ts';
import { ErreurRegle } from '../../src/moteur/types.ts';
import type { Etat } from '../../src/moteur/types.ts';
import { donnerCarte, jouer, option, pion, poser, positionVide } from '../aide.ts';

/** Répond à chaque choix de case par la première case proposée. */
function premieresCases(e: Etat): Etat {
  for (let garde = 0; e.decision && garde < 10; garde++) e = jouer(e, { type: 'choisir', joueur: e.decision.joueur, option: 0 });
  return e;
}

describe('Cartes Récompense', () => {
  it('recompense-isunis-la-darpha-perdue (Isunis) : sort, un de vos Empereurs gagne +4 ATK, +4 PV, +4 déplacement et +4 portée', () => {
    const m = modele('recompense-isunis-la-darpha-perdue');
    expect(m).toMatchObject({ categorie: 'Sort', coutFaveurs: { filitus: 5, khim_tay: 5 } });
    let e = positionVide('jeu');
    const vrai = poser(e, 'empereur', 0, 3, 0, 'vrai');
    const faux = poser(e, 'empereur', 0, 4, 0, 'faux');
    const uid = donnerCarte(e, 0, m.id);
    e.joueurs[0].faveurs.filitus = 5;
    e.joueurs[0].faveurs.khim_tay = 4;
    expect(() => appliquer(e, { type: 'jouer_carte', joueur: 0, carte: uid })).toThrow(ErreurRegle); // il manque 1 faveur
    e.joueurs[0].faveurs.khim_tay = 5;
    e = jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid });
    e = jouer(e, { type: 'choisir', joueur: 0, option: option(e, { pion: faux.uid }) }); // au choix : rien n'est révélé
    const p = pion(e, faux.uid)!;
    expect([p.atk, p.pv, p.deplacement.cases, p.portee.cases]).toEqual([faux.atk + 4, faux.pv + 4, faux.deplacement.cases + 4, faux.portee.cases + 4]);
    expect(pion(e, vrai.uid)!.atk).toBe(vrai.atk);
    expect(e.joueurs[0].cimetiere.map((c) => c.uid)).toContain(uid);
  });

  it('recompense-la-compagnie-de-la-rose-ardente : sort, invoque Errol, Sirius Brimstone, Umis Grise et Sieg Korvin sur la zone de déploiement, avec +3 ATK et +3 PV', () => {
    const m = modele('recompense-la-compagnie-de-la-rose-ardente');
    expect(m.categorie).toBe('Sort');
    let e = positionVide('jeu');
    const uid = donnerCarte(e, 0, m.id);
    for (const [d, n] of Object.entries(m.coutFaveurs)) e.joueurs[0].faveurs[d as 'hera'] = Number(n);
    e.joueurs[0].dollars = m.coutDollars;
    e = premieresCases(jouer(e, { type: 'jouer_carte', joueur: 0, carte: uid }));
    const ids = ['renanda-saboteuse', 'khim-tay-colosse-de-l-oracle', 'khim-tay-tisseuse-de-toile', 'renanda-navigatrice-des-brumes'];
    for (const id of ids) {
      const p = e.pions.find((q) => q.modele === id && q.proprietaire === 0)!;
      expect(p).toBeDefined();
      expect([p.atk, p.pv]).toEqual([Number(modele(id).atk) + 3, Number(modele(id).pv) + 3]);
      expect(p.carte).toBeNull(); // neufs : ce ne sont pas des cartes
      expect(p.y).toBeLessThanOrEqual(1);
    }
  });
});
