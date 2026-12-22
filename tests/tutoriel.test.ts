// Tutoriel (21/12/2026) : chaque étape guidée se joue avec le vrai moteur, dans l'ordre, et la partie libre qui suit
// se joue jusqu'au bout (l'IA des simulations tient les deux camps).
import { describe, expect, it } from 'vitest';
import { appliquer, creerPartie, joueurAttendu } from '../src/moteur/partie.ts';
import type { Action, Etat, IdJoueur } from '../src/moteur/types.ts';
import { conforme, DEBUT_LIBRE, ETAPES, etatPourIA, GRAINE_TUTORIEL, indexChoix, OPTIONS_TUTORIEL, resoudre, type Coup } from '../src/interface/tutoriel/scenario.ts';
import { contexteIA, prochaineAction } from '../src/simulation/partie.ts';

/** Joue un coup pour ce joueur (et le choix qui suit un actif, s'il y en a un). */
function jouer(e: Etat, j: IdJoueur, c: Coup): Etat {
  const a = resoudre(e, j, c);
  if (!a) throw new Error(`Coup impossible à résoudre : ${JSON.stringify(c)}`);
  expect(conforme(a, e, c)).toBe(true);
  let s = appliquer(e, a).etat;
  if (c.type === 'activer' && c.choix && s.decision) {
    const option = indexChoix(s.decision.options, s, c.choix);
    expect(option).toBeGreaterThanOrEqual(0);
    s = appliquer(s, { type: 'choisir', joueur: j, option }).etat;
  }
  return s;
}

function etapesGuidees(): Etat {
  let e = creerPartie({ graine: GRAINE_TUTORIEL, options: OPTIONS_TUTORIEL });
  for (const [i, etape] of ETAPES.slice(0, DEBUT_LIBRE).entries()) {
    if (etape.attendu) {
      expect(joueurAttendu(e), `étape ${i} : c'est au joueur`).toBe(0);
      // Un actif dont le choix se fait à l'étape suivante : seulement l'actif ici.
      const c = etape.attendu.type === 'activer' ? { ...etape.attendu, choix: undefined } : etape.attendu;
      e = jouer(e, 0, c);
    }
    for (const c of etape.adversaire ?? []) {
      expect(joueurAttendu(e), `étape ${i} : c'est à l'adversaire (${c.type})`).toBe(1);
      e = jouer(e, 1, c);
    }
  }
  return e;
}

describe('Tutoriel', () => {
  it('les étapes guidées se jouent dans l\'ordre, sans pion perdu par erreur', () => {
    const e = etapesGuidees();
    expect(e.resultat).toBeNull();
    expect(joueurAttendu(e)).toBe(1);
    const mien = (m: string) => e.pions.find((p) => p.proprietaire === 0 && p.modele === m);
    expect(mien('universelles-chevalier')?.pv).toBe(4);
    expect(mien('filitus-guerrier')).toBeDefined();
    expect(mien('universelles-archer')).toBeDefined();
    expect(e.pions.filter((p) => p.proprietaire === 1 && !p.empereur).map((p) => p.modele)).toEqual(['hera-archer']);
    expect(e.batiments.find((b) => b.proprietaire === 0)?.niveau).toBe(2);
    expect(e.casesInfectees.length).toBe(2);
  });

  it('un coup autre que celui attendu n\'est pas conforme', () => {
    const e = creerPartie({ graine: GRAINE_TUTORIEL, options: OPTIONS_TUTORIEL });
    const a: Action = { type: 'placer_empereurs', joueur: 0, vrai: { x: 1, y: 0 }, faux: { x: 5, y: 0 } };
    expect(conforme(a, e, ETAPES.find((x) => x.attendu?.type === 'placer_empereurs')!.attendu!)).toBe(false);
  });

  it('la partie libre se joue jusqu\'au bout : l\'adversaire s\'essouffle sans mourir de fatigue (22/12/2026)', () => {
    let e = etapesGuidees();
    // Son deck ne se vide pas pendant la partie : c'est au joueur d'aller chercher son Empereur.
    expect(e.construits!.piles[1].length).toBeGreaterThanOrEqual(30);
    const ctx = contexteIA(OPTIONS_TUTORIEL.decksConstruits!, GRAINE_TUTORIEL);
    let tour = e.tour, poses = 0;
    const enJeu: number[] = [];
    for (let i = 0; i < 6000 && !e.resultat; i++) {
      if (e.tour !== tour) {
        tour = e.tour; ctx.essais = 0; poses = 0;
        if (e.joueurActif === 0) enJeu.push(e.pions.filter((p) => p.proprietaire === 1 && !p.empereur).length);
      }
      const j = joueurAttendu(e);
      const r = appliquer(e, prochaineAction(j === 1 ? etatPourIA(e, poses) : e, j, ctx));
      const pions = r.evenements.filter((v) => v.type === 'carte_jouee' && v.joueur === 1 && v.categorie === 'Pion').length;
      poses += pions;
      expect(poses, 'un pion adverse par tour au plus').toBeLessThanOrEqual(1);
      expect(r.evenements.some((v) => v.type === 'degats' && v.raison === 'fatigue'), 'personne ne meurt de fatigue').toBe(false);
      e = r.etat;
    }
    expect(e.resultat?.vainqueur).toBe(0);
    // Peu de pions adverses à percer : 3 au plus au début de chacun de vos tours (de 3 à 8 avant le 22/12/2026).
    expect(Math.max(...enJeu)).toBeLessThanOrEqual(3);
  }, 60_000);

  it('etatPourIA : une fois son pion du tour posé, l\'adversaire ne voit plus ses cartes de pion', () => {
    const e = etapesGuidees();
    const main = e.joueurs[1].main.map((c) => c.modele);
    expect(main).toContain('hera-archer');
    expect(etatPourIA(e, 0)).toBe(e);
    expect(etatPourIA(e, 1).joueurs[1].main.map((c) => c.modele)).not.toContain('hera-archer');
    expect(e.joueurs[1].main.map((c) => c.modele)).toEqual(main);
  });
});
