// Infobulles du texte des cartes (demande de Julian du 14/12/2026) : mots-clés, jetons (statistiques et grilles),
// effets spéciaux du plateau (data/lexique.json).
import { describe, expect, it } from 'vitest';
import { texteEnrichi } from '../src/interface/carte.ts';
import { MODELES } from '../src/moteur/cartes.ts';

const infos = (html: string) => [...html.matchAll(/data-info="([^"]*)"/g)].map((m) => m[1]!.replace(/&#39;/g, "'").replace(/&quot;/g, '"').split(' : ')[0]);

describe('infobulles du texte des cartes', () => {
  it('balise les mots-clés, les jetons et les effets du plateau', () => {
    expect(infos(texteEnrichi('Invoquez 2 jetons Araignée et infectez sa case. Ce pion gagne Vol.'))).toEqual(['Araignée', 'Case infectée', 'Vol']);
    expect(infos(texteEnrichi("Posez 1 piège Bombe ; ce pion repousse sa cible. Échangez la position de 2 pions."))).toEqual(['Piège Bombe', 'Déplacement forcé', 'Déplacement forcé']);
    expect(infos(texteEnrichi("Invoquez 1 jeton Être du néant et 1 jeton Zal'Dry ; à sa mort, sa case est détruite."))).toEqual(['Être du néant', "Zal'Dry", 'Case détruite']);
  });

  it("ne balise ni un mot qui en contient un autre, ni « échangez » sans déplacement", () => {
    expect(infos(texteEnrichi('Échangez votre main avec celle de votre adversaire. Volonté.'))).toEqual([]);
    expect(texteEnrichi('<b>')).toBe('&lt;b&gt;');
  });

  it("l'aperçu d'un jeton donne ses statistiques et ses deux grilles", () => {
    const html = texteEnrichi('Invoquez 1 jeton Araignée.');
    expect(html).toContain('data-info-html=');
    expect(html).toMatch(/Araignée : jeton, 1 ATK · 1 PV ; déplacement 4 H V, portée 1 H V\./);
  });

  it('chaque carte garde son texte : seules les balises s’ajoutent', () => {
    for (const m of MODELES.values()) {
      for (const ligne of m.effet.split('\n')) {
        const texte = texteEnrichi(ligne).replace(/<[^>]*>/g, '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
        expect(texte).toBe(ligne);
      }
    }
  });
});
