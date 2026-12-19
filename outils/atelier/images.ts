// Onglet « Images » de l'atelier (17/12/2026, demande de Julian) : les consignes communes aux images des cartes
// (data/images-cartes.json : style, ce qu'il faut éviter, format de chaque nature, couleurs de chaque divinité), que
// Julian règle ici. Le prompt complet de chaque carte (section « Description de l'image » de sa fiche) suit aussitôt
// les consignes enregistrées. Un seul document, « style-images », de la collection « paquets » de la base de
// l'artefact ; Claude le reporte (outils/atelier/appliquer.ts --images).
// Depuis le 17/12/2026 au soir (demande de Julian : « une description par type de pion. Par exemple définir ce qu'est un
// Naä Dry »), les consignes ont aussi une description par type (peuple, nature, archétype), que le prompt d'une carte
// reprend pour chacun de ses types qui en a une.

import { echapper } from '../../src/interface/carte.ts';
import type { Base } from './quetes.ts';
import { ARCHETYPES } from '../../src/moteur/archetypes.ts';
import { formeType, type ConsignesImages, type VariationsImages } from './prompt-image.ts';

export { formeType, typesDecrits, type ConsignesImages } from './prompt-image.ts';


/** Un type trouvé dans les cartes : son nom (l'écriture la plus fréquente), les autres écritures et les cartes qui l'ont. */
export interface TypeTrouve { nom: string; cartes: string[] }

export interface ContexteImages {
  notifier(texte: string): void;
  apresChangement(): void;
  /** Le prompt complet d'une carte d'exemple de cette nature et de cette divinité, avec ces consignes, pour l'aperçu. */
  exemple(nature: string, divinite: string, k: ConsignesImages): { nom: string; prompt: string } | null;
  /** Les types des cartes (pions, Empereurs, jetons…), avec les cartes qui les portent. */
  types(): TypeTrouve[];
}

type Doc = ConsignesImages & { note: string; modifie_le: string };

const ID_DOC = 'style-images';
export const NATURES = ['Pion', 'Sort', 'Bâtiment', 'Empereur', 'Jeton'] as const;
export const DIVINITES = ['Khim Tay', 'Héra', 'Filitus', 'Renanda', 'Universelles'] as const;
const LONGUEUR_MAX = 3000;
const NOM_TYPE_MAX = 60;
/** JSON aux clés triées : l'ordre des types d'un objet ne compte pas. */
const trier = (v: unknown): unknown => (Array.isArray(v) ? v.map(trier) : v && typeof v === 'object'
  ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => [k, trier(x)])) : v);
const json = (v: unknown) => JSON.stringify(trier(v ?? null));

const FORMES_ARCHETYPES = new Set(ARCHETYPES.map((a) => formeType(a.nom)));
const estArchetype = (t: string) => FORMES_ARCHETYPES.has(formeType(t));

const copie = <T>(v: T): T => structuredClone(v);
const dateLisible = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }); };

/** Ce qui ne va pas dans des consignes : un texte vide ou trop long (la même vérification qu'au report). */
export function erreursImages(k: ConsignesImages): string[] {
  const e: string[] = [];
  const verifier = (nom: string, v: unknown) => {
    if (typeof v !== 'string' || !v.trim()) e.push(`${nom} : à écrire.`);
    else if (v.length > LONGUEUR_MAX) e.push(`${nom} : ${LONGUEUR_MAX} caractères au plus.`);
  };
  verifier('Style', k.style);
  verifier('À éviter', k.a_eviter);
  for (const n of NATURES) verifier(`Format ${n}`, k.formats?.[n]);
  for (const d of DIVINITES) verifier(`Couleurs ${d}`, k.couleurs?.[d]);
  for (const [t, v] of Object.entries(k.types ?? {})) {
    if (!t.trim() || t.length > NOM_TYPE_MAX) e.push(`Type « ${t.slice(0, NOM_TYPE_MAX)} » : nom vide ou trop long.`);
    if (typeof v !== 'string') e.push(`Type ${t} : du texte seulement.`);
    else if (v.length > LONGUEUR_MAX) e.push(`Type ${t} : ${LONGUEUR_MAX} caractères au plus.`);
  }
  return e;
}

/** Les consignes du jeu remises en forme : du texte seulement, les cinq natures et les cinq divinités. */
function propres(o: unknown, defaut?: ConsignesImages): ConsignesImages {
  const x = (o && typeof o === 'object' ? o : {}) as Record<string, unknown>;
  const texte = (v: unknown, d = '') => (typeof v === 'string' ? v.slice(0, LONGUEUR_MAX + 1000) : d);
  const groupe = (v: unknown, cles: readonly string[], d: Record<string, string> = {}) => {
    const g = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
    return Object.fromEntries(cles.map((c) => [c, texte(g[c], d[c] ?? '')]));
  };
  // Un document enregistré avant les types les reprend du jeu.
  const brutTypes = x.types && typeof x.types === 'object' ? x.types as Record<string, unknown> : null;
  const types = brutTypes
    ? Object.fromEntries(Object.entries(brutTypes).filter(([t, v]) => t.trim() && t.length <= NOM_TYPE_MAX && typeof v === 'string' && v.trim()).slice(0, 300).map(([t, v]) => [t, texte(v)]))
    : { ...(defaut?.types ?? {}) };
  return {
    style: texte(x.style, defaut?.style), a_eviter: texte(x.a_eviter, defaut?.a_eviter),
    formats: groupe(x.formats, NATURES, defaut?.formats), couleurs: groupe(x.couleurs, DIVINITES, defaut?.couleurs), types,
    ...(variationsDe(x.variations) ? { variations: variationsDe(x.variations) } : {}),
  };
}

/** Les rendus, tons, lumières et cadrages du jeu (data/images-cartes.json), qui ne se règlent pas encore dans l'onglet. */
function variationsDe(v: unknown): VariationsImages | undefined {
  const g = (v && typeof v === 'object' ? v : null) as Record<string, unknown> | null;
  const liste = (l: unknown) => (Array.isArray(l) ? l.filter((x): x is string => typeof x === 'string' && !!x.trim()) : []);
  const objet = (o: unknown) => (o && typeof o === 'object' && !Array.isArray(o) ? o as Record<string, unknown> : {});
  const styles = Object.fromEntries(Object.entries(objet(g?.styles)).map(([nom, st]) => [nom, Object.fromEntries(Object.entries(objet(st)).filter(([, x]) => typeof x === 'string'))]));
  const parCarte = Object.fromEntries(Object.entries(objet(g?.par_carte)).filter(([, x]) => typeof x === 'string')) as Record<string, string>;
  return g ? { rendus: liste(g.rendus), tons: liste(g.tons), lumieres: liste(g.lumieres), cadrages: liste(g.cadrages), cadrages_lointains: liste(g.cadrages_lointains), styles, par_carte: parCarte } : undefined;
}
let VARIATIONS: VariationsImages | undefined;

/** Les consignes d'un document ou d'un brouillon, sans les types laissés vides. */
const consignes = (d: Doc): ConsignesImages => ({
  style: d.style, a_eviter: d.a_eviter, formats: d.formats, couleurs: d.couleurs,
  types: Object.fromEntries(Object.entries(d.types).filter(([, v]) => v.trim())),
  ...(VARIATIONS ? { variations: VARIATIONS } : {}),
});

/** Les champs de l'onglet, dans l'ordre : leur chemin dans les consignes, leur nom et leur aide. */
const CHAMPS: { chemin: string; nom: string; aide: string; lignes: number }[] = [
  { chemin: 'style', nom: 'Style commun', aide: 'Technique, lumière, palette, ambiance, composition : ce qui vaut pour toutes les cartes.', lignes: 7 },
  { chemin: 'a_eviter', nom: 'À éviter', aide: 'Ce que l\'image ne doit jamais montrer.', lignes: 3 },
  ...NATURES.map((n) => ({ chemin: `formats.${n}`, nom: n, aide: '', lignes: 3 })),
  ...DIVINITES.map((d) => ({ chemin: `couleurs.${d}`, nom: d, aide: '', lignes: 1 })),
];
const couper = (chemin: string) => { const i = chemin.indexOf('.'); return (i < 0 ? [chemin] : [chemin.slice(0, i), chemin.slice(i + 1)]) as [keyof ConsignesImages, string?]; };
const lire = (k: ConsignesImages, chemin: string): string => {
  const [a, b] = couper(chemin);
  return b !== undefined ? (k[a] as Record<string, string>)[b] ?? '' : (k[a] as string);
};
const ecrire = (k: ConsignesImages, chemin: string, v: string): void => {
  const [a, b] = couper(chemin);
  if (b === undefined) (k as unknown as Record<string, string>)[a] = v;
  else if (a === 'types' && !v) delete k.types[b];
  else (k[a] as Record<string, string>)[b] = v;
};

export function installerImages(ctx: ContexteImages, donnees: { reportees: Record<string, string>; jeu: ConsignesImages | null }) {
  const DU_JEU: ConsignesImages = propres(donnees.jeu);
  VARIATIONS = DU_JEU.variations;
  const vierge = (): Doc => ({ ...copie(DU_JEU), note: '', modifie_le: '' });
  let doc: Doc | null = null;
  let base: Base | null = null;
  let pret = false;
  let brouillon: Doc = vierge();
  let enregistrement = false;
  let confirmer = false;
  let natureExemple: string = 'Pion';
  let diviniteExemple: string = 'Khim Tay';
  /** Types ajoutés à la main pendant la saisie (un type qu'aucune carte ne porte encore), montrés même vides. */
  const ajoutes = new Set<string>();

  const vue = document.getElementById('vue-images') as HTMLElement;
  const reference = (): Doc => doc ?? vierge();
  const sale = () => json({ ...brouillon, modifie_le: '' }) !== json({ ...reference(), modifie_le: '' });
  const differentDuJeu = (d: Doc) => json(consignes(d)) !== json(DU_JEU) || !!d.note.trim();
  const erreurs = () => erreursImages(consignes(brouillon));

  function champ(c: (typeof CHAMPS)[number]): string {
    const v = lire(brouillon, c.chemin), change = v !== lire(DU_JEU, c.chemin);
    return `<label class="champ-image${change ? ' change' : ''}"><span class="etiquette">${echapper(c.nom)}${change ? ' <span class="meta">· modifié</span>' : ''}</span>
      <textarea data-img="${echapper(c.chemin)}" rows="${c.lignes}" maxlength="${LONGUEUR_MAX}" class="${change ? 'change' : ''}" aria-label="${echapper(c.nom)}">${echapper(v)}</textarea>
      ${c.aide ? `<span class="meta">${echapper(c.aide)}</span>` : ''}</label>`;
  }

  /** Les types à décrire, regroupés par forme : ceux des cartes, ceux des consignes du jeu et de la saisie, ceux ajoutés à la main. */
  function typesADecrire(): { nom: string; ecritures: string[]; cartes: string[]; archetype: boolean }[] {
    const groupes = new Map<string, { nom: string; ecritures: Set<string>; cartes: string[] }>();
    const ajouter = (nom: string, cartes: string[] = []) => {
      const f = formeType(nom);
      if (!f) return;
      const g = groupes.get(f);
      if (g) { g.ecritures.add(nom); g.cartes.push(...cartes); } else groupes.set(f, { nom, ecritures: new Set([nom]), cartes: [...cartes] });
    };
    for (const t of ctx.types()) ajouter(t.nom, t.cartes);
    for (const a of ARCHETYPES) ajouter(a.nom);
    // Le nom d'un type décrit est celui des consignes (le jeu, puis la saisie).
    for (const nom of [...Object.keys(DU_JEU.types), ...Object.keys(brouillon.types), ...ajoutes]) {
      ajouter(nom);
      groupes.get(formeType(nom))!.nom = nom;
    }
    return [...groupes.values()].map((g) => ({ nom: g.nom, ecritures: [...g.ecritures].filter((e) => e !== g.nom), cartes: [...new Set(g.cartes)], archetype: estArchetype(g.nom) }));
  }

  function champType(t: ReturnType<typeof typesADecrire>[number]): string {
    const chemin = `types.${t.nom}`, v = lire(brouillon, chemin), change = v !== lire(DU_JEU, chemin);
    const n = t.cartes.length;
    const cartes = n ? `${n} carte${n > 1 ? 's' : ''} : ${t.cartes.slice(0, 4).join(', ')}${n > 4 ? '…' : '.'}` : 'Aucune carte pour l\'instant.';
    const ecritures = t.ecritures.length ? ` Écrit aussi ${t.ecritures.map((e) => `« ${e} »`).join(', ')} dans les cartes.` : '';
    return `<label class="champ-image${change ? ' change' : ''}"><span class="etiquette">${echapper(t.nom)}${change ? ' <span class="meta">· modifié</span>' : ''}</span>
      <textarea data-img="${echapper(chemin)}" rows="3" maxlength="${LONGUEUR_MAX}" class="${change ? 'change' : ''}" aria-label="Type ${echapper(t.nom)}" placeholder="Pas de description : le prompt n'en dit rien.">${echapper(v)}</textarea>
      <span class="meta">${echapper(cartes + ecritures)}</span></label>`;
  }

  function rendre(): void {
    const etat = doc ? `Modifiées dans l'atelier le ${echapper(dateLisible(doc.modifie_le))}, pas encore reportées dans le jeu.` : 'Consignes du jeu (data/images-cartes.json).';
    const groupe = (prefixe: string) => CHAMPS.filter((c) => c.chemin.startsWith(prefixe)).map(champ).join('');
    const types = typesADecrire();
    vue.innerHTML = `<section class="section-paquets section-images"><h3>Style des images${doc ? ' <span class="ruban">Modifié</span>' : ''}</h3>
      <p class="meta">Les consignes communes à toutes les illustrations des cartes. Le prompt d'une carte les assemble dans cet ordre : nom et nature de la carte, style commun, format de sa nature, couleurs de sa divinité, sa « description de l'image » (écrite dans sa fiche, onglet « Cartes »), puis ce qu'il faut éviter. Le prompt complet de chaque fiche suit les consignes enregistrées ici. ${etat}</p>
      <form id="formulaire-images" autocomplete="off">
      ${groupe('style')}${groupe('a_eviter')}
      <p class="titre-analyse">Format de chaque nature</p>
      <p class="meta">Le cadre de l'illustration sur la carte : pion et Empereur 272 × 116, sort 272 × 156 en arche, bâtiment 272 × 104 ; un jeton est dessiné dans un rond.</p>
      <div class="grille-images">${groupe('formats.')}</div>
      <p class="titre-analyse">Couleurs de chaque divinité</p>
      <p class="meta">Une carte hybride reçoit les couleurs de chacune de ses divinités.</p>
      <div class="grille-images">${groupe('couleurs.')}</div>
      <p class="titre-analyse" id="img-types">Description de chaque type</p>
      <p class="meta">Ce qu'est chaque peuple, chaque nature et, si vous le voulez, chaque archétype : leur apparence, pour que toutes les cartes d'un même type se ressemblent. Le prompt d'une carte ajoute, après les couleurs de sa divinité, la description de chacun de ses types qui en a une (« Naä Dry : … »), en précisant que la description de la carte prime. Un type laissé vide n'ajoute rien. Les accents, les espaces et les apostrophes ne comptent pas : « Zal' Dry » reçoit la description de « Zal'Dry ».</p>
      <p class="sous-titre-images">Peuples et natures</p>
      <div class="grille-images">${types.filter((t) => !t.archetype).sort((a, b) => b.cartes.length - a.cartes.length || a.nom.localeCompare(b.nom, 'fr')).map(champType).join('')}</div>
      <p class="sous-titre-images">Archétypes <span class="meta">(facultatif : leur façon de combattre, plutôt l'arme et la posture)</span></p>
      <div class="grille-images">${ARCHETYPES.map((a) => types.find((t) => formeType(t.nom) === formeType(a.nom))).filter((t) => t !== undefined).map(champType).join('')}</div>
      <div class="ajout-type"><input type="text" data-img-nouveau-type maxlength="${NOM_TYPE_MAX}" placeholder="Un type qu'aucune carte ne porte encore" aria-label="Nom du type à ajouter"><button type="button" class="bouton" data-action="images-ajouter-type">Ajouter ce type</button></div>
      <p class="titre-analyse">Note pour Claude</p>
      <textarea class="note-paquets${brouillon.note.trim() ? ' change' : ''}" data-img-note rows="2" maxlength="4000" placeholder="Une précision, une question…">${echapper(brouillon.note)}</textarea>
      <div class="barre-paquets en-ligne">
        <p class="statut-fiche" id="img-statut"></p>
        <div class="actions">
          <button class="bouton principal" data-action="images-enregistrer" id="img-enregistrer">Enregistrer le style des images</button>
          <button type="button" class="bouton" data-action="images-annuler">Annuler la saisie</button>
          ${doc ? `<button type="button" class="bouton danger" data-action="images-effacer">${confirmer ? 'Confirmer : revenir aux consignes du jeu' : 'Revenir aux consignes du jeu'}</button>` : ''}
        </div>
        <ul class="erreurs-paquets" id="img-erreurs"></ul>
      </div>
      </form>
      <p class="titre-analyse">Exemple de prompt complet, avec la saisie en cours</p>
      <div class="groupe" role="group" aria-label="Nature de l'exemple">${NATURES.map((n) => `<button type="button" class="puce" aria-pressed="${n === natureExemple}" data-action="images-exemple" data-nature="${n}">${n}</button>`).join('')}</div>
      <div class="groupe" role="group" aria-label="Divinité de l'exemple">${DIVINITES.map((d) => `<button type="button" class="puce" aria-pressed="${d === diviniteExemple}" data-action="images-exemple" data-divinite="${d}">${d}</button>`).join('')}</div>
      <p class="meta" id="img-exemple-nom"></p>
      <pre class="exemple-prompt" id="img-exemple"></pre>
    </section>`;
    majIndicateurs();
  }

  function majExemple(): void {
    const pre = document.getElementById('img-exemple');
    if (!pre) return;
    const ex = ctx.exemple(natureExemple, diviniteExemple, consignes(brouillon));
    document.getElementById('img-exemple-nom')!.textContent = ex ? `Carte d'exemple : ${ex.nom}.` : 'Aucune carte de cette nature.';
    pre.textContent = ex?.prompt ?? '';
  }

  function majIndicateurs(): void {
    const statut = document.getElementById('img-statut');
    if (!statut) return;
    const liste = erreurs();
    document.getElementById('img-erreurs')!.innerHTML = liste.map((e) => `<li>${echapper(e)}</li>`).join('');
    statut.textContent = !base || !pret ? 'Enregistrement indisponible : ouvrez la page sur claude.ai, connecté.' : enregistrement ? 'Enregistrement…'
      : liste.length ? `${liste.length} point${liste.length > 1 ? 's' : ''} à corriger avant d'enregistrer.` : sale() ? 'Changements non enregistrés.' : 'Aucun changement.';
    (document.getElementById('img-enregistrer') as HTMLButtonElement).disabled = !base || enregistrement || !!liste.length || !sale();
    majExemple();
  }

  async function enregistrer(): Promise<void> {
    if (!base || enregistrement || !sale() || erreurs().length) return;
    const d = copie(brouillon);
    d.note = d.note.trim();
    for (const c of CHAMPS) ecrire(d, c.chemin, lire(d, c.chemin).trim());
    for (const t of Object.keys(d.types)) ecrire(d, `types.${t}`, d.types[t].trim());
    if (!differentDuJeu(d)) { await effacer(true); return; }
    d.modifie_le = new Date().toISOString();
    enregistrement = true;
    majIndicateurs();
    try {
      await base.collection('paquets').doc(ID_DOC).set(d);
      doc = d;
      brouillon = copie(d);
      ctx.notifier('Style des images enregistré.');
      rendre();
      ctx.apresChangement();
    } catch (err) {
      ctx.notifier(`Enregistrement refusé : ${(err as Error).message ?? err}`);
    } finally {
      enregistrement = false;
      majIndicateurs();
    }
  }

  async function effacer(sansConfirmer = false): Promise<void> {
    if (!base) return;
    if (!doc) { brouillon = vierge(); rendre(); return; }
    if (!sansConfirmer && !confirmer) { confirmer = true; rendre(); return; }
    try {
      await base.collection('paquets').doc(ID_DOC).delete();
      doc = null; confirmer = false;
      brouillon = vierge();
      ctx.notifier('Retour aux consignes du jeu.');
      rendre();
      ctx.apresChangement();
    } catch (err) {
      ctx.notifier(`Refusé : ${(err as Error).message ?? err}`);
    }
  }

  vue.addEventListener('click', (ev) => {
    const el = (ev.target as HTMLElement).closest<HTMLElement>('[data-action^="images-"]');
    if (!el) return;
    switch (el.dataset.action) {
      case 'images-enregistrer': ev.preventDefault(); void enregistrer(); break;
      case 'images-annuler': brouillon = copie(reference()); ajoutes.clear(); confirmer = false; rendre(); break;
      case 'images-ajouter-type': {
        const champNom = vue.querySelector<HTMLInputElement>('[data-img-nouveau-type]');
        const nom = (champNom?.value ?? '').trim().replace(/\s+/g, ' ');
        if (!formeType(nom)) { ctx.notifier('Écrivez le nom du type.'); break; }
        const existant = typesADecrire().find((t) => formeType(t.nom) === formeType(nom));
        if (!existant) ajoutes.add(nom);
        rendre();
        vue.querySelector<HTMLTextAreaElement>(`textarea[data-img="types.${CSS.escape(existant?.nom ?? nom)}"]`)?.focus();
        break;
      }
      case 'images-effacer': void effacer(); break;
      case 'images-exemple':
        if (el.dataset.nature) natureExemple = el.dataset.nature;
        if (el.dataset.divinite) diviniteExemple = el.dataset.divinite;
        for (const b of vue.querySelectorAll<HTMLElement>('[data-action="images-exemple"]')) b.setAttribute('aria-pressed', String(b.dataset.nature === natureExemple || b.dataset.divinite === diviniteExemple));
        majExemple();
        break;
    }
  });
  vue.addEventListener('input', (ev) => {
    const el = ev.target as HTMLTextAreaElement;
    if (el.dataset.imgNote !== undefined) brouillon.note = el.value;
    else if (el.dataset.img) {
      ecrire(brouillon, el.dataset.img, el.value);
      const change = el.value !== lire(DU_JEU, el.dataset.img);
      el.classList.toggle('change', change);
      el.closest('.champ-image')?.classList.toggle('change', change);
    } else return;
    confirmer = false;
    majIndicateurs();
  });
  vue.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter' || (ev.target as HTMLElement).dataset.imgNouveauType === undefined) return;
    ev.preventDefault();
    vue.querySelector<HTMLElement>('[data-action="images-ajouter-type"]')?.click();
  });
  vue.addEventListener('submit', (ev) => { ev.preventDefault(); void enregistrer(); });

  /** Ce que les consignes enregistrées changent, pour le résumé des modifications. */
  function lignes(d: Doc): string[] {
    const l = CHAMPS.filter((c) => lire(d, c.chemin) !== lire(DU_JEU, c.chemin)).map((c) => {
      const nom = c.chemin.startsWith('formats.') ? `Format ${c.nom}` : c.chemin.startsWith('couleurs.') ? `Couleurs ${c.nom}` : c.nom;
      return `${nom} : ${lire(DU_JEU, c.chemin)} → ${lire(d, c.chemin)}`;
    });
    const noms = [...new Set([...Object.keys(DU_JEU.types), ...Object.keys(d.types)])].sort((a, b) => a.localeCompare(b, 'fr'));
    for (const t of noms) {
      const avant = DU_JEU.types[t] ?? '', apres = d.types[t] ?? '';
      if (avant !== apres) l.push(`Type ${t} : ${avant || '(rien)'} → ${apres || '(rien)'}`);
    }
    if (d.note.trim()) l.push(`Note : ${d.note.trim()}`);
    return l.length ? l : ['Aucun changement par rapport au jeu.'];
  }

  return {
    modifie: () => doc,
    lignes,
    /** Les consignes que suit le prompt complet des fiches : celles enregistrées dans l'atelier, sinon celles du jeu. */
    consignes: (): ConsignesImages | null => (doc ? consignes(doc) : donnees.jeu ? DU_JEU : null),
    rafraichir(): void { if (!document.getElementById('formulaire-images')) rendre(); },
    brancher(b: Base): void {
      base = b;
      b.collection('paquets').onSnapshot((snap) => {
        const intact = !sale();
        pret = true;
        const brut = snap.docs.find((x) => x.id === ID_DOC);
        let d: Doc | null = null;
        if (brut) {
          const o = brut.data() as Record<string, unknown>;
          d = { ...propres(o, DU_JEU), note: typeof o.note === 'string' ? o.note.slice(0, 4000) : '', modifie_le: typeof o.modifie_le === 'string' ? o.modifie_le.slice(0, 40) : '' };
        }
        doc = d && !(d.modifie_le && donnees.reportees[`paquets/${ID_DOC}`] === d.modifie_le) ? d : null;
        if (intact) brouillon = copie(reference());
        if (document.body.dataset.onglet === 'images') rendre();
        ctx.apresChangement();
      }, () => { pret = false; if (document.body.dataset.onglet === 'images') rendre(); });
    },
  };
}
