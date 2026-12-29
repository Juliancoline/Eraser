// Consignes des images des cartes (data/images-cartes.json, onglet « Images » de l'atelier) : elles sont valides, et la
// description d'un type est retrouvée quelle que soit son écriture dans les cartes (accents, espaces, apostrophes).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { erreursImages, formeType, typesDecrits, type ConsignesImages } from '../outils/atelier/images.ts';

const consignes = JSON.parse(readFileSync(new URL('../data/images-cartes.json', import.meta.url), 'utf8')) as ConsignesImages;

describe('Consignes des images', () => {
  it('sont valides', () => {
    expect(erreursImages(consignes)).toEqual([]);
  });

  it('décrivent les peuples propres au jeu', () => {
    for (const t of ['Naä Dry', "Zal'Dry", 'Nash Mur', "Huvry'Or", "Nim'Or"]) expect(consignes.types[t]?.trim(), t).toBeTruthy();
  });

  it('retrouvent un type écrit autrement', () => {
    expect(formeType("Zal' Dry")).toBe(formeType("Zal'Dry"));
    expect(formeType("Nash'Mur")).toBe(formeType('Nash Mur'));
    expect(formeType('naa dry')).toBe(formeType('Naä Dry'));
    const d = typesDecrits(["Zal' Dry", 'Guerrier', "Zal'Dry", 'Inconnu'], consignes);
    expect(d.map((x) => x.nom)).toEqual(["Zal'Dry"]);
    expect(d[0].texte).toBe(consignes.types["Zal'Dry"]);
  });

  it('ignorent un type laissé vide', () => {
    expect(typesDecrits(['Humain'], { ...consignes, types: { Humain: '  ' } })).toEqual([]);
  });
});

// Illustrations générées (18/12/2026) : le prompt complet est celui de l'atelier, et chaque image du manifeste existe.
describe('Illustrations des cartes', () => {
  it('le prompt d\'une carte suit les consignes de sa nature et les couleurs des faveurs qu\'elle coûte', async () => {
    const { promptComplet, natureImage } = await import('../outils/atelier/prompt-image.ts');
    const carte = { nom: 'Essai', deck: 'Khim Tay', rarete: 'Rare', categorie: 'Sort', cout_faveurs: { hera: 1, khim_tay: 2 }, types: [], description_image: 'Une lune noire.' };
    const p = promptComplet(carte, consignes);
    expect(natureImage(carte)).toBe('Sort');
    expect(p.startsWith('Carte « Essai » (Sort, Rare, Khim Tay).')).toBe(true);
    expect(p).toContain(consignes.formats.Sort);
    expect(p).toContain(`Couleurs de la divinité : Khim Tay : ${consignes.couleurs['Khim Tay']} ; Héra : ${consignes.couleurs['Héra']}.`);
    expect(p).toContain('À montrer : Une lune noire.');
    expect(natureImage({ ...carte, _jeton: true })).toBe('Jeton');
    expect(natureImage({ ...carte, _empereur: true })).toBe('Empereur');
  });

  it('chaque carte reçoit un rendu, des tons, une lumière et un cadrage des listes, toujours les mêmes pour son id', async () => {
    const { promptComplet, variationDe } = await import('../outils/atelier/prompt-image.ts');
    const v = consignes.variations!;
    expect(v.lumieres.length).toBeGreaterThan(3);
    expect(v.cadrages.length).toBeGreaterThan(3);
    expect(v.rendus!.length).toBeGreaterThan(3);
    expect(v.tons!.length).toBeGreaterThan(3);
    const carte = { id: 'khim-tay-toile', nom: 'Toile', deck: 'Khim Tay', rarete: 'Commun', categorie: 'Sort', types: [], description_image: 'Une toile.' };
    const a = variationDe(carte, consignes);
    expect(v.lumieres).toContain(a.lumiere);
    expect(v.cadrages).toContain(a.cadrage);
    expect(v.rendus).toContain(a.rendu);
    expect(v.tons).toContain(a.tons);
    expect(variationDe({ ...carte }, consignes)).toEqual(a);
    expect(promptComplet(carte, consignes)).toContain(`Pour cette carte (sauf si la description dit autre chose) : rendu : ${a.rendu} ; tons : ${a.tons} ; lumière : ${a.lumiere} ; cadrage : ${a.cadrage}.`);
    expect(variationDe({ ...carte, id: undefined }, consignes)).toEqual({});
    // Un jeton n'a pas de cadrage tiré (il devient un pion du plateau, seul au centre) ; le reste, si.
    const jeton = variationDe({ ...carte, _jeton: true }, consignes);
    expect(jeton.cadrage).toBeUndefined();
    expect(jeton.rendu).toBe(a.rendu);
    // Des cadrages du très gros plan au plan vu de très loin.
    expect(v.cadrages.some((c) => c.startsWith('très gros plan'))).toBe(true);
    expect(v.cadrages_lointains!.length).toBeGreaterThan(0);
    expect(v.cadrages_lointains!.every((c) => c.includes('de très loin'))).toBe(true);
    // Sur toutes les cartes, chaque lumière et chaque cadrage servent : les cadrages vus de très loin pour un sort ou un
    // bâtiment seulement, jamais pour un pion ou un Empereur (ils deviennent aussi un jeton rond du plateau).
    const ids = Array.from({ length: 300 }, (_, i) => `carte-${i}`);
    for (const [cle, champ] of [['rendus', 'rendu'], ['tons', 'tons'], ['lumieres', 'lumiere'], ['cadrages', 'cadrage']] as const) {
      const vues = new Set(ids.map((id) => variationDe({ ...carte, id }, consignes)[champ]));
      expect(vues.size, cle).toBe(v[cle]!.length + (cle === 'cadrages' ? v.cadrages_lointains!.length : 0));
    }
    for (const nature of [{ categorie: 'Pion' }, { categorie: 'Sort', _empereur: true }]) {
      const vues = new Set(ids.map((id) => variationDe({ ...carte, ...nature, id }, consignes).cadrage));
      expect([...vues].every((c) => v.cadrages.includes(c!)), JSON.stringify(nature)).toBe(true);
    }
    const batiment = new Set(ids.map((id) => variationDe({ ...carte, categorie: 'Bâtiment', id }, consignes).cadrage));
    expect(v.cadrages_lointains!.every((c) => batiment.has(c))).toBe(true);
  });

  it('un style nommé remplace le tirage des cartes qui le portent, et seulement les champs qu\'il donne', async () => {
    const { variationDe } = await import('../outils/atelier/prompt-image.ts');
    const v = consignes.variations!;
    const style = { rendu: 'encre', lumiere: 'contre-jour' };
    const k = { ...consignes, variations: { ...v, styles: { encre: style }, par_carte: { 'carte-a': 'encre', 'carte-b': 'inconnu' } } };
    const carte = { nom: 'A', deck: 'Khim Tay', rarete: 'Commun', categorie: 'Sort', types: [], description_image: 'A.' };
    const tire = variationDe({ ...carte, id: 'carte-a' }, consignes);
    expect(variationDe({ ...carte, id: 'carte-a' }, k)).toEqual({ ...tire, ...style });
    expect(variationDe({ ...carte, id: 'carte-b' }, k)).toEqual(variationDe({ ...carte, id: 'carte-b' }, consignes));
    // Les styles du jeu ne nomment que des styles qui existent.
    for (const [id, nom] of Object.entries(v.par_carte ?? {})) expect(v.styles?.[nom], id).toBeTruthy();
  });

  it('chaque image du manifeste est dans public/illustrations, et une carte sans image n\'a pas d\'adresse', async () => {
    const { existsSync } = await import('node:fs');
    const manifeste = JSON.parse(readFileSync(new URL('../data/illustrations.json', import.meta.url), 'utf8')) as { images: Record<string, { fichier: string; empreinte: string }> };
    for (const [id, e] of Object.entries(manifeste.images)) {
      expect(existsSync(new URL(`../src/interface/public/illustrations/${e.fichier}`, import.meta.url)), id).toBe(true);
      expect(existsSync(new URL(`../src/interface/public/illustrations/petites/${e.fichier}`, import.meta.url)), `vignette de ${id} (npm run vignettes)`).toBe(true);
    }
    const { illustrationDe, imagesEntieres, vignetteDe } = await import('../src/interface/illustrations.ts');
    expect(illustrationDe('carte-qui-n-existe-pas')).toBeUndefined();
    expect(illustrationDe(undefined)).toBeUndefined();
    const [id, e] = Object.entries(manifeste.images)[0] ?? [];
    if (id) expect(imagesEntieres(vignetteDe(id)!)).toBe(illustrationDe(id));
    if (id) expect(illustrationDe(id)).toBe(`illustrations/${e!.fichier}?v=${e!.empreinte}`);
  });
});

describe('Illustration dans la carte et le jeton', () => {
  it('une carte et un pion avec une image la posent recadrée au centre ; sans image, les rubans restent', async () => {
    const { dessinGabarit } = await import('../src/interface/gabarit-carte.ts');
    const { jetonPion } = await import('../src/interface/jetons.ts');
    const d = { familles: ['khim_tay'] as const, rarete: 'Rare', categorie: 'Sort', coutDollars: 0, coutFaveurs: { khim_tay: 2 }, atk: null, pv: null, ambiance: false };
    const avec = dessinGabarit({ ...d, illustration: 'illustrations/x.webp?v=1' });
    expect(avec).toContain('<image href="illustrations/x.webp?v=1"');
    expect(avec).toContain('preserveAspectRatio="xMidYMid slice"');
    expect(dessinGabarit(d)).not.toContain('<image href="illustrations/');
    expect(jetonPion({ cote: 'bas', familles: ['khim_tay'], atk: 1, pv: 1, illustration: 'illustrations/y.webp?v=2' })).toContain('illustrations/y.webp?v=2');
  });
});
