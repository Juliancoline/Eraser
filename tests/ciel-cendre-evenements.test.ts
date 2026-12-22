/**
 * Ciel cendré et événements (22/12/2026, demande de Julian : « Filtre les événements par le Ciel cendré ») : la vue
 * cachait déjà la carte d'un pion sous un nuage, mais les événements envoyés à l'adversaire la disaient encore
 * (« Effet de … », bonus, mots-clés, Bouclier qui annule un coup). Son propriétaire, lui, voit tout.
 */
import { describe, expect, it } from 'vitest';
import { appliquerEffets, donnerCapacite, jouerAvec, option, poser, positionVide, TEMOIN } from './aide.ts';
import { evenementsPour, vuePour } from '../src/moteur/vue.ts';
import type { Etat, Evenement } from '../src/moteur/types.ts';

/** Un pion du joueur 0 en (2, 2) (témoin sans actif, ou une carte), sous un Ciel cendré du joueur 0, avec un actif qui le renforce. */
function scene(modele = TEMOIN): { e: Etat; cache: string; visible: string } {
  const e = positionVide('actifs');
  e.casesCendrees = [{ x: 2, y: 2, joueur: 0 }];
  const cache = poser(e, modele, 0, 2, 2);
  const visible = poser(e, TEMOIN, 0, 6, 2);
  donnerCapacite(e, cache, { declencheur: 'actif', effets: [
    { brique: 'modifier_stats', cible: 'soi', atk: 2, pv: 2 },
    { brique: 'donner_mot_cle', cible: 'soi', mot_cle: 'Riposte' },
  ] });
  return { e, cache: cache.uid, visible: visible.uid };
}

const types = (evs: Evenement[]) => evs.map((ev) => ev.type);

describe('Ciel cendré : les événements ne disent rien du pion caché', () => {
  it("son actif : l'adversaire voit qu'un effet a lieu, sans la carte, ni les bonus, ni les mots-clés", () => {
    const { e, cache } = scene();
    const carte = e.pions.find((p) => p.uid === cache)!.modele;
    const { etat, evenements } = jouerAvec(e, { type: 'activer', joueur: 0, source: cache });
    expect(vuePour(etat, 1).pions.find((p) => p.uid === cache)).toMatchObject({ cache: true });

    const miens = evenementsPour(evenements, 0, etat);
    expect(miens).toEqual(evenements);
    expect(types(miens)).toEqual(expect.arrayContaining(['stats', 'mot_cle']));

    for (const qui of [1, null] as const) {
      const siens = evenementsPour(evenements, qui, etat);
      expect(types(siens)).not.toContain('stats');
      expect(types(siens)).not.toContain('mot_cle');
      const capacites = siens.filter((ev) => ev.type === 'capacite');
      expect(capacites.length).toBeGreaterThan(0);
      for (const c of capacites) expect(c).toMatchObject({ modele: '?', source: cache });
      expect(JSON.stringify(siens)).not.toContain(`"${carte}"`);
    }
  });

  it('un coup reçu ne dit ni les dégâts ni le Bouclier ; un pion visible garde les siens', () => {
    const { e, cache, visible } = scene('khim-tay-zarenror-rith'); // Bouclier
    const { evenements } = appliquerEffets(e, 1, [
      { brique: 'infliger', cible: { qui: 'tous', objet: 'pion', camp: 'adverse' }, valeur: 1 },
    ]);
    const tous = evenements.filter((ev) => ev.type === 'degats');
    expect(tous.map((ev) => ev.type === 'degats' && ev.victime).sort()).toEqual([cache, visible].sort());
    expect(tous.find((ev) => ev.type === 'degats' && ev.victime === cache)).toMatchObject({ annule: 'Bouclier' });
    const siens = evenementsPour(evenements, 1, e).filter((ev) => ev.type === 'degats');
    expect(siens).toHaveLength(1);
    expect(siens[0]).toMatchObject({ victime: visible, montant: 1 });
  });

  it("un choix demandé par le pion caché : l'adversaire ne lit ni sa carte ni la réponse", () => {
    const { e, cache } = scene();
    const z = e.pions.find((p) => p.uid === cache)!;
    donnerCapacite(e, z, { declencheur: 'actif', effets: [
      { brique: 'modifier_stats', cible: { qui: 'choix', objet: 'pion', camp: 'allie' }, atk: 1 },
    ] });
    let r = jouerAvec(e, { type: 'activer', joueur: 0, source: cache, capacite: 1 });
    expect(r.etat.decision?.source).toBe(cache);
    expect(vuePour(r.etat, 1).attente).toMatchObject({ joueur: 0, modele: '?' });
    expect(vuePour(r.etat, 0).decision?.modele).toBe(z.modele);
    const f = r.etat;
    r = jouerAvec(f, { type: 'choisir', joueur: 0, option: option(f, { pion: cache }) });
    const choix = evenementsPour(r.evenements, 1, r.etat).find((ev) => ev.type === 'choix');
    expect(choix).toMatchObject({ modele: '?', option: null });
    expect(evenementsPour(r.evenements, 0, r.etat).find((ev) => ev.type === 'choix')).toMatchObject({ modele: z.modele });
  });

  it('une fois la partie finie, plus rien n\'est caché', () => {
    const { e, cache } = scene();
    const { etat, evenements } = jouerAvec(e, { type: 'activer', joueur: 0, source: cache });
    etat.resultat = { vainqueur: 0, raison: 'test' };
    expect(evenementsPour(evenements, 1, etat)).toEqual(evenements);
  });
});
