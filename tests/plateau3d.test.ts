// Plateau 3D (src/interface/plateau3d.ts, étape 5 de la charte de décembre 2026) : la table HTML inclinée en CSS et
// la toile WebGL suivent la même projection ; elle doit centrer le plateau dans son cadre et le faire tenir dedans.
import { describe, expect, it } from 'vitest';
import { projection } from '../src/interface/plateau3d.ts';
import { mesuresPlateau } from '../src/interface/dessin.ts';

describe('plateau 3D : projection de la table inclinée', () => {
  for (const rangees of [8, 9]) {
    const m = mesuresPlateau(rangees), p = projection(m.hauteur);
    it(`${rangees} rangées : centré verticalement, plus large près du joueur, dans son cadre`, () => {
      const haut = p.ligne(0), bas = p.ligne(m.hauteur);
      expect(haut + bas).toBeCloseTo(0, 6);
      expect(bas - haut).toBeLessThanOrEqual(p.hauteur);
      expect(p.largeur).toBeGreaterThan(1);
      // Le cadre est moins haut que la table à plat : le plateau vu en perspective est plus large que haut, ou presque.
      expect(p.largeur / p.hauteur).toBeGreaterThan(m.largeur / m.hauteur);
      expect(p.largeur / p.hauteur).toBeLessThan(1.1);
      // Les rangées de bâtiments restent dans l'ordre, celle du bas plus grande à l'écran que celle du haut.
      const hautNiche = p.ligne(m.nichesHaut + m.c) - p.ligne(m.nichesHaut);
      const basNiche = p.ligne(m.nichesBas + m.c) - p.ligne(m.nichesBas);
      expect(basNiche).toBeGreaterThan(hautNiche);
    });
  }
});
