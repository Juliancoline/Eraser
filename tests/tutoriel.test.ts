// Tutoriel (21/12/2026) : chaque étape guidée se joue avec le vrai moteur, dans l'ordre, et la partie libre qui suit
// se joue jusqu'au bout (l'IA des simulations tient les deux camps).
import { describe, expect, it } from 'vitest';
import { appliquer, creerPartie, joueurAttendu } from '../src/moteur/partie.ts';
import type { Action, Etat, IdJoueur } from '../src/moteur/types.ts';
import { conforme, DEBUT_LIBRE, ETAPES, GRAINE_TUTORIEL, indexChoix, OPTIONS_TUTORIEL, resoudre, type Coup } from '../src/interface/tutoriel/scenario.ts';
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

  it('la partie libre se joue jusqu\'au bout', () => {
    let e = etapesGuidees();
    const ctx = contexteIA(OPTIONS_TUTORIEL.decksConstruits!, GRAINE_TUTORIEL);
    let tour = e.tour;
    for (let i = 0; i < 3000 && !e.resultat; i++) {
      if (e.tour !== tour) { tour = e.tour; ctx.essais = 0; }
      e = appliquer(e, prochaineAction(e, joueurAttendu(e), ctx)).etat;
    }
    expect(e.resultat).not.toBeNull();
  }, 60_000);
});
