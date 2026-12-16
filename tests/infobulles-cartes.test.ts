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
    expect(html).toMatch(/Araignée : jeton, 1 ATK · 1 PV · Vol ; déplacement 4 H V, portée 1 H V\./);
  });

  it('écrit les faveurs en sphères de couleur, sans nom de divinité (15/12/2026)', () => {
    const sans = (html: string) => html.replace(/<[^>]*>/g, '');
    const h1 = texteEnrichi('Passif : au début de votre tour, gagnez 1 / 2 / 3 faveurs Filitus et 1 / 2 / 3 faveurs Khim Tay.');
    expect(sans(h1)).toBe('Passif : au début de votre tour, gagnez 1 / 2 / 3  et 1 / 2 / 3 .');
    expect([...h1.matchAll(/sphere-([a-z_]+)"/g)].map((m) => m[1])).toEqual(['filitus', 'khim_tay']);
    const h2 = texteEnrichi('gagnez 1 / 2 / 3 faveurs Filitus, Héra ou Khim Tay.');
    expect(sans(h2)).toBe('gagnez 1 / 2 / 3 ,  ou .');
    expect([...h2.matchAll(/sphere-([a-z_]+)"/g)].map((m) => m[1])).toEqual(['filitus', 'hera', 'khim_tay']);
    expect(texteEnrichi('Gagnez 4 faveurs au choix.')).toContain('sphere-choix');
    expect([...texteEnrichi('gagnez 1 à 4 faveurs de chaque divinité.').matchAll(/sphere-([a-z_]+)"/g)]).toHaveLength(4);
    expect(sans(texteEnrichi('Piochez les 2 premières cartes épiques Héra de votre deck.'))).toBe('Piochez les 2 premières cartes épiques  de votre deck.');
    expect(infos(texteEnrichi('payez 2 faveurs Héra pour piocher 1 carte.'))).toEqual(['Faveurs Héra (rouge)']);
    // Plus aucun nom de divinité dans le texte affiché d'une carte.
    for (const m of MODELES.values()) expect(sans(texteEnrichi(m.effet)), m.id).not.toMatch(/Khim Tay|Héra|Hera\b|Filitus|Renanda/);
  });

  it('chaque carte garde son texte : seules les balises s’ajoutent', () => {
    for (const m of MODELES.values()) {
      for (const ligne of m.effet.split('\n')) {
        const texte = texteEnrichi(ligne).replace(/<span class="spheres"[^>]*data-texte="([^"]*)"[^>]*>(?:<span[^>]*><\/span>|[^<])*<\/span>/g, '$1').replace(/<[^>]*>/g, '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
        expect(texte).toBe(ligne);
      }
    }
  });
});
