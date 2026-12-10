import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ErreurAcces, Parties } from '../src/serveur/parties.ts';
import type { Message } from '../src/serveur/parties.ts';

function partieADeux(dossier: string | null = null) {
  const parties = new Parties(dossier);
  const a = parties.creer({ premierJoueur: 0 });
  const b = parties.rejoindre(a.code);
  return { parties, a, b };
}

describe('Serveur arbitre', () => {
  it('attribue deux sièges, puis refuse un troisième joueur', () => {
    const { parties, a, b } = partieADeux();
    expect(a.joueur).toBe(0);
    expect(b.joueur).toBe(1);
    expect(a.code).toMatch(/^[A-Z2-9]{6}$/);
    expect(() => parties.rejoindre(a.code)).toThrow(ErreurAcces);
    expect(() => parties.rejoindre('ZZZZZZ')).toThrow(/introuvable/);
  });

  it("attend le second joueur avant d'accepter des actions", () => {
    const parties = new Parties(null);
    const a = parties.creer({ premierJoueur: 0 });
    expect(() => parties.agir(a.code, a.jeton, { type: 'placer_empereurs', joueur: 0, vrai: { x: 0, y: 0 }, faux: { x: 1, y: 0 } })).toThrow(/second joueur/);
  });

  it("déduit le joueur du jeton : impossible de jouer à la place de l'adversaire", () => {
    const { parties, a, b } = partieADeux();
    // B prétend être le joueur 0 : le serveur l'enregistre comme joueur 1, dont ce n'est pas le tour.
    expect(() => parties.agir(a.code, b.jeton, { type: 'placer_empereurs', joueur: 0, vrai: { x: 0, y: 0 }, faux: { x: 1, y: 0 } })).toThrow(/pas votre tour/);
    expect(() => parties.agir(a.code, 'faux-jeton', { type: 'passer', joueur: 0 })).toThrow(/Jeton inconnu/);
    parties.agir(a.code, a.jeton, { type: 'placer_empereurs', joueur: 1, vrai: { x: 0, y: 0 }, faux: { x: 1, y: 0 } });
  });

  it('envoie à chaque abonné sa propre vue, sans les informations cachées', () => {
    const { parties, a, b } = partieADeux();
    const recus: Record<string, Message[]> = { a: [], b: [] };
    parties.abonner(a.code, { joueur: 0, envoyer: (m) => recus.a.push(m) });
    parties.abonner(a.code, { joueur: 1, envoyer: (m) => recus.b.push(m) });
    expect(recus.a[0].initial).toBe(true);
    parties.agir(a.code, a.jeton, { type: 'placer_empereurs', joueur: 0, vrai: { x: 0, y: 0 }, faux: { x: 1, y: 0 } });
    parties.agir(a.code, b.jeton, { type: 'placer_empereurs', joueur: 1, vrai: { x: 0, y: 7 }, faux: { x: 1, y: 7 } });
    parties.agir(a.code, a.jeton, { type: 'choisir_deck', joueur: 0, deck: 'hera' });
    const vueA = recus.a.at(-1)!.vue, vueB = recus.b.at(-1)!.vue;
    expect(vueA.pioche?.cartes).toHaveLength(3);
    expect(vueB.pioche?.cartes).toBeNull();
    expect(vueB.pions.filter((p) => p.proprietaire === 0).every((p) => p.empereur === 'inconnu')).toBe(true);
    expect(recus.b.at(-1)!.connectes).toEqual([true, true]);
    parties.agir(a.code, a.jeton, { type: 'garder_carte', joueur: 0, index: 0 });
    const garde = recus.b.at(-1)!.evenements.find((e) => e.type === 'carte_gardee');
    expect(garde).toMatchObject({ carte: { modele: '?' } });
  });

  it('sauvegarde les parties sur disque et les recharge au redémarrage', () => {
    const dossier = mkdtempSync(join(tmpdir(), 'lqd-'));
    const { parties, a, b } = partieADeux(dossier);
    parties.agir(a.code, a.jeton, { type: 'placer_empereurs', joueur: 0, vrai: { x: 2, y: 0 }, faux: { x: 3, y: 0 } });
    const relancee = new Parties(dossier);
    expect(relancee.nombre).toBe(1);
    expect(relancee.joueurDe(a.code, b.jeton)).toBe(1);
    const recus: Message[] = [];
    relancee.abonner(a.code, { joueur: 1, envoyer: (m) => recus.push(m) });
    expect(recus[0].vue.pions).toHaveLength(2);
    expect(recus[0].evenements.some((e) => e.type === 'empereurs_places')).toBe(true);
  });
});
