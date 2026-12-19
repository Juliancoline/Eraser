// Un test par carte Récompense (data/cartes/recompenses.json) : l'effet traduit dans data/effets/recompenses.json
// produit dans le moteur ce que dit le texte de la carte. Ces cartes ne sont dans aucun deck : une quête les donne.

import { describe, expect, it } from 'vitest';
import { modele } from '../../src/moteur/cartes.ts';
import type { Etat } from '../../src/moteur/types.ts';
import { donnerCarte, jouer, positionVide } from '../aide.ts';

/** Répond à chaque choix de case par la première case proposée. */
function premieresCases(e: Etat): Etat {
  for (let garde = 0; e.decision && garde < 10; garde++) e = jouer(e, { type: 'choisir', joueur: e.decision.joueur, option: 0 });
  return e;
}

describe('Cartes Récompense', () => {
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
