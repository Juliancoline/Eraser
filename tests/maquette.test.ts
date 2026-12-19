// Maquette, espace d'essai : la scène de départ se joue entièrement avec le moteur du jeu.
import { describe, expect, it } from 'vitest';
import { sceneDeDepart } from '../outils/maquette/scene.ts';
import { appliquer, creerPartie, joueurAttendu } from '../src/moteur/partie.ts';

describe('Maquette : scène d\'essai', () => {
  it('pose tous ses pions et bâtiments et rend la main au joueur du bas', () => {
    const s = sceneDeDepart();
    let e = creerPartie({ graine: s.graine, options: s.options });
    for (const a of s.actions) e = appliquer(e, a).etat;
    expect(e.phase).toBe('jeu');
    expect(joueurAttendu(e)).toBe(0);
    // 16 pions posés et 4 Empereurs ; 4 bâtiments.
    expect(e.pions).toHaveLength(20);
    expect(e.batiments).toHaveLength(4);
    // Plus de mal de l'invocation : les pions posés sont arrivés avant le tour en cours.
    expect(e.pions.every((p) => (p.arriveTour ?? 0) < e.tour)).toBe(true);
  });
});
