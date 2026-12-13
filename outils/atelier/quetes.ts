// Onglet « Quêtes » de l'atelier : Julian y écrit ses quêtes (un nom, les cartes à jouer au cours de la partie, la
// récompense). Chaque quête est un document de la collection « quetes » de la base de l'artefact, que Claude reporte
// dans data/quetes.json, lu par le jeu (outils/atelier/LISEZMOI.md). Règle de Julian du 12/12/2026 : la récompense est
// une carte Récompense (pion, sort ou bâtiment) qui va dans la main de celui qui termine la quête ; elle n'est pas
// gratuite, il la joue plus tard en payant son coût.

import { ajusterTextes, echapper } from '../../src/interface/carte.ts';

export interface Base {
  collection(chemin: string): {
    doc(id: string): { set(v: unknown): Promise<void>; delete(): Promise<void> };
    onSnapshot(ok: (s: { docs: { id: string; data(): unknown }[] }) => void, erreur?: (e: unknown) => void): () => void;
  };
}

/** Ce que l'onglet lit d'une carte de l'atelier. */
export interface CarteRef { id: string; nom: string; deck: string; famille: string; categorie: string; recompense: boolean; jeton: boolean; empereur: boolean }

/** Une carte citée par une quête : son id, et son nom au moment de l'enregistrement (lisible même si la carte disparaît). */
interface Citee { id: string; nom: string }
export interface Quete {
  id: string;
  nom: string;
  /** Texte affiché avec la quête (facultatif). */
  texte: string;
  /** Cartes à jouer au cours de la partie ; « revele » : jouer cette carte fait apparaître la quête. */
  cartes: (Citee & { revele: boolean })[];
  /** Autre condition, en texte libre (une quête n'est pas toujours une liste de cartes). */
  condition: string;
  /** Cartes Récompense mises dans la main de celui qui termine la quête : pions, sorts ou bâtiments, à jouer en payant leur coût. */
  recompenses: Citee[];
  /** Précisions sur la récompense, en texte libre. */
  recompense_texte: string;
  note: string;
  modifie_le: string;
}

export interface Contexte {
  cartes(): CarteRef[];
  /** Dessin d'une carte à la largeur donnée, ou '' si elle n'existe plus. */
  dessin(id: string, largeur: string): string;
  notifier(texte: string): void;
  apresChangement(): void;
  /** Ouvre le dialogue « Nouvelle carte » sur « Carte Récompense ». */
  creerRecompense(): void;
}

type Liste = 'cartes' | 'recompenses';
const TEXTES = ['nom', 'texte', 'condition', 'recompense_texte', 'note'] as const;

const trait = (chemin: string) => `<svg class="icone-trait" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="${chemin}"/></svg>`;
const ICONES = {
  fermer: trait('M4 4l8 8M12 4l-8 8'),
  plus: trait('M8 3v10M3 8h10'),
  devient: trait('M2.5 8H13M9.5 4.5 13 8l-3.5 3.5'),
  oeil: trait('M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8ZM8 6.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6Z'),
  etoile: trait('M8 2.2l1.7 3.7 4 .5-3 2.8.8 4L8 11.2l-3.5 2 .8-4-3-2.8 4-.5Z'),
};

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const json = (v: unknown) => JSON.stringify(v ?? null);
const copie = <T>(v: T): T => structuredClone(v);
const sansAccent = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const versId = (t: string) => sansAccent(t).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const texte = (v: unknown) => (typeof v === 'string' ? v : '');

const vierge = (): Quete => ({ id: '', nom: '', texte: '', cartes: [], condition: '', recompenses: [], recompense_texte: '', note: '', modifie_le: '' });

/** Un document de la base, remis en forme : ce sont des données, jamais du code ni du HTML. */
function normaliser(id: string, d: unknown): Quete {
  const o = (d && typeof d === 'object' ? d : {}) as Record<string, unknown>;
  const citees = (v: unknown): Citee[] => (Array.isArray(v) ? v : []).filter((x) => x && typeof x === 'object' && typeof (x as Citee).id === 'string')
    .map((x) => ({ id: (x as Citee).id, nom: texte((x as Citee).nom) }));
  const brutes = Array.isArray(o.cartes) ? o.cartes as { revele?: unknown }[] : [];
  return {
    id, nom: texte(o.nom), texte: texte(o.texte), condition: texte(o.condition), recompense_texte: texte(o.recompense_texte), note: texte(o.note), modifie_le: texte(o.modifie_le),
    cartes: citees(o.cartes).map((c) => ({ ...c, revele: brutes.find((x) => (x as unknown as Citee)?.id === c.id)?.revele !== false })),
    recompenses: citees(o.recompenses),
  };
}

export function installerQuetes(ctx: Contexte) {
  let quetes = new Map<string, Quete>();
  let base: Base | null = null;
  let pret = false;
  /** Quête ouverte : son id, '' pour une quête pas encore enregistrée, null si la fiche est fermée. */
  let ouverte: string | null = null;
  let brouillon: Quete | null = null;
  let enregistrement = false;
  let confirmerSuppression = false;
  let alerte = false;

  const reference = () => (ouverte ? quetes.get(ouverte) ?? vierge() : vierge());
  const sale = () => !!brouillon && json({ ...brouillon, modifie_le: '' }) !== json({ ...reference(), modifie_le: '' });
  const liste = () => [...quetes.values()].sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));

  /** La carte citée, telle qu'elle est maintenant dans l'atelier (son nom a pu changer), ou son nom enregistré. */
  const carteDe = (c: Citee) => ctx.cartes().find((x) => x.id === c.id);
  const nomDe = (c: Citee) => carteDe(c)?.nom ?? (c.nom || c.id);

  /** Libellé de la récompense : elle n'est jamais jouée d'office, elle va dans la main (règle du 12/12/2026). */
  const verbe = (_q: Quete) => 'Récompense en main';
  /** Une récompense doit être une carte Récompense : une carte d'un deck ou un jeton n'irait pas dans la main. */
  const pasRecompense = (q: Quete) => q.recompenses.filter((r) => { const c = carteDe(r); return c && (!c.recompense || c.jeton); });

  /** La quête en lignes de texte (résumé des modifications). */
  function lignes(q: Quete): string[] {
    const l: string[] = [];
    if (q.texte.trim()) l.push(`Texte : ${q.texte.trim()}`);
    if (q.cartes.length) {
      const toutes = q.cartes.every((c) => c.revele);
      l.push(`Jouez au cours de la partie : ${q.cartes.map((c) => `${nomDe(c)}${!toutes && c.revele ? ' (révèle la quête)' : ''}`).join(', ')}`);
      if (toutes) l.push('La quête apparaît dès qu\'une de ces cartes est jouée.');
    }
    if (q.condition.trim()) l.push(`Autre condition : ${q.condition.trim()}`);
    if (q.recompenses.length) l.push(`Récompense (mise dans la main, jouée en payant son coût) : ${q.recompenses.map(nomDe).join(', ')}`);
    if (q.recompense_texte.trim()) l.push(`Précisions sur la récompense : ${q.recompense_texte.trim()}`);
    if (q.note.trim()) l.push(`Note : ${q.note.trim()}`);
    return l;
  }

  // ---------------------------------------------------------------- dessin d'une quête

  /** Une carte citée : son dessin en petit et son nom ; une carte disparue garde son nom, barré. */
  function vignette(c: Citee, largeur: string, marque = ''): string {
    const dessin = ctx.dessin(c.id, largeur);
    const carte = carteDe(c);
    return `<figure class="vignette${dessin ? '' : ' absente'}">${dessin || `<span class="carte-absente" style="--l:${largeur}">Carte introuvable</span>`}
      <figcaption class="ref-carte deck-${echapper(carte?.famille ?? 'universelles')}">${marque}${echapper(nomDe(c))}</figcaption></figure>`;
  }

  /** La quête telle qu'elle se lirait : ce qu'il faut jouer, puis ce qu'on obtient. */
  function plaque(q: Quete, grande: boolean): string {
    const l = grande ? '6.6rem' : '5.4rem', lGain = grande ? '9rem' : '7rem';
    const toutes = q.cartes.every((c) => c.revele);
    const objectif = q.cartes.length || q.condition.trim() ? `<div class="objectif">
        ${q.cartes.length ? `<span class="libelle">Jouez au cours de la partie</span>
        <div class="rangee-cartes">${q.cartes.map((c) => vignette(c, l, !toutes && c.revele ? `<span class="revele" title="Jouer cette carte fait apparaître la quête">${ICONES.oeil}</span>` : '')).join('')}</div>` : ''}
        ${q.condition.trim() ? `<p class="condition">${echapper(q.condition.trim())}</p>` : ''}
      </div>` : '<div class="objectif"><p class="condition vide-quete">Aucune carte à jouer pour l\'instant.</p></div>';
    const gain = q.recompenses.length || q.recompense_texte.trim() ? `<div class="gain">
        <span class="libelle">${verbe(q)}</span>
        ${q.recompenses.length ? `<div class="rangee-cartes">${q.recompenses.map((c) => vignette(c, lGain)).join('')}</div><p class="condition">Va dans la main de celui qui termine la quête ; il la joue en payant son coût.</p>` : ''}
        ${q.recompense_texte.trim() ? `<p class="condition">${echapper(q.recompense_texte.trim())}</p>` : ''}
      </div>` : '<div class="gain"><span class="libelle">Récompense</span><p class="condition vide-quete">À choisir.</p></div>';
    return `<header><span class="marque-quete">${ICONES.etoile} Quête</span><h3>${echapper(q.nom.trim() || '(sans nom)')}</h3></header>
      ${q.texte.trim() ? `<p class="texte-quete">${echapper(q.texte.trim())}</p>` : ''}
      <div class="corps-quete">${objectif}<span class="vers">${ICONES.devient}</span>${gain}</div>`;
  }

  function rendreListe(): void {
    const vue = $('vue-quetes');
    const l = liste();
    vue.innerHTML = `<div class="tete-quetes">
        <p class="meta">Une quête reste cachée jusqu'à ce qu'une de ses cartes soit jouée ; elle apparaît alors aux deux joueurs, avec ce qu'il reste à jouer et ce qu'elle donne.
          Celui qui joue toutes ses cartes reçoit la carte Récompense dans sa main : un pion, un sort ou un bâtiment, qu'il joue ensuite en payant son coût. Une quête reportée est jouée par le jeu.</p>
        <button class="bouton principal" data-action="quete-nouvelle"${pret ? '' : ' disabled'}>${ICONES.plus} Nouvelle quête</button>
      </div>
      <div class="liste-quetes">${l.length ? l.map((q) => `<article class="quete${q.id === ouverte ? ' ouverte' : ''}" data-action="quete-ouvrir" data-id="${echapper(q.id)}" role="button" tabindex="0" title="Ouvrir la quête">${plaque(q, false)}</article>`).join('')
    : `<p class="vide">${pret ? 'Aucune quête pour l\'instant. « Nouvelle quête » en commence une.' : 'Les quêtes se lisent et s\'enregistrent une fois la page ouverte sur claude.ai, connecté.'}</p>`}</div>`;
    ajusterTextes(vue);
  }

  // ---------------------------------------------------------------- fiche d'une quête

  function rendreFiche(): void {
    const ed = $('editeur-quete');
    if (!brouillon || ouverte === null) { ed.hidden = true; return; }
    const q = brouillon;
    const champ = (cle: (typeof TEXTES)[number], libelle: string, lignesSaisie: number, indication = '') => `<div class="champ large"><label class="etiquette" for="q-${cle}">${libelle}</label>
      ${lignesSaisie > 1 ? `<textarea id="q-${cle}" data-q="${cle}" rows="${lignesSaisie}" placeholder="${echapper(indication)}"></textarea>` : `<input id="q-${cle}" data-q="${cle}" maxlength="120" placeholder="${echapper(indication)}" autocomplete="off">`}</div>`;
    const chercheur = (l: Liste, indication: string) => `<div class="chercheur"><input type="search" id="q-chercher-${l}" data-chercher="${l}" placeholder="${echapper(indication)}" aria-label="${echapper(indication)}" autocomplete="off">
      <div class="propositions" id="q-propositions-${l}"></div></div>`;
    ed.hidden = false;
    ed.innerHTML = `<div class="tete-editeur">
        <div class="titre-fiche"><h2 id="titre-quete"></h2><span class="meta">${q.id ? `id <code>${echapper(q.id)}</code> · ` : ''}quête</span></div>
        <button class="nav" data-action="quete-fermer" aria-label="Fermer" title="Fermer (Échap)">${ICONES.fermer}</button>
      </div>
      <div class="defile">
        <div class="apercus"><article class="quete grande" id="apercu-quete"></article></div>
        <form class="formulaire" id="formulaire-quete" autocomplete="off">
          ${champ('nom', 'Nom de la quête', 1, 'Les enfants de la prophétie')}
          <div class="champ large"><span class="etiquette">Cartes à jouer au cours de la partie</span>
            <ul class="citees" id="q-liste-cartes"></ul>${chercheur('cartes', 'Ajouter une carte : tapez son nom')}
            <span class="lecture">L'œil coché : jouer cette carte fait apparaître la quête.</span></div>
          ${champ('condition', 'Autre condition (facultatif)', 2, 'Si la quête demande autre chose qu\'une liste de cartes à jouer.')}
          <div class="champ large"><span class="etiquette">Récompense : la carte mise dans la main (pion, sort ou bâtiment)</span>
            <ul class="citees" id="q-liste-recompenses"></ul>${chercheur('recompenses', 'Choisir la carte Récompense : tapez son nom')}
            <span class="lecture">Elle n'est pas gratuite : le joueur la joue plus tard, en payant son coût. La carte n'existe pas encore ? <button type="button" class="lien" data-action="quete-creer-recompense">Créer une carte Récompense</button> (pion, sort ou bâtiment), puis revenez la choisir.</span></div>
          ${champ('recompense_texte', 'Récompense, précisions (facultatif)', 2, 'Quand la jouer, ce qu\'elle apporte…')}
          ${champ('texte', 'Texte affiché avec la quête (facultatif)', 2)}
          ${champ('note', 'Note de conception', 2)}
        </form>
      </div>
      <div class="pied-editeur">
        ${alerte ? `<p class="alerte">Changements non enregistrés.
          <button class="bouton principal" data-action="quete-enregistrer">Enregistrer</button>
          <button class="bouton" data-action="quete-abandonner">Abandonner</button></p>` : ''}
        <p class="statut-fiche" id="statut-quete"></p>
        <div class="actions">
          <button class="bouton principal" data-action="quete-enregistrer" id="bouton-enregistrer-quete">Enregistrer</button>
          <button class="bouton" data-action="quete-annuler" id="bouton-annuler-quete">Annuler la saisie</button>
          ${q.id ? `<button class="bouton danger" data-action="quete-supprimer">${confirmerSuppression ? 'Confirmer : supprimer cette quête' : 'Supprimer cette quête'}</button>` : ''}
        </div>
      </div>`;
    // Valeurs posées par propriété : jamais de texte de la base dans le HTML.
    for (const el of ed.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-q]')) el.value = q[el.dataset.q as (typeof TEXTES)[number]];
    majListes();
    majFiche();
  }

  /** Les deux listes de cartes de la fiche. */
  function majListes(): void {
    if (!brouillon) return;
    const q = brouillon;
    const ligne = (l: Liste, c: Citee & { revele?: boolean }, i: number) => {
      const carte = carteDe(c);
      const nature = !carte ? 'carte introuvable' : `${carte.recompense ? 'Récompense · ' : ''}${carte.categorie} · ${carte.deck}`;
      return `<li class="ref-carte deck-${echapper(carte?.famille ?? 'universelles')}${carte ? '' : ' absente'}"><span class="nom-cite">${echapper(nomDe(c))}</span><span class="meta">${echapper(nature)}</span>
        ${l === 'cartes' ? `<label class="revele-case" title="Jouer cette carte fait apparaître la quête"><input type="checkbox" data-revele="${i}"${c.revele ? ' checked' : ''}> ${ICONES.oeil}</label>` : ''}
        <button type="button" class="nav petit" data-action="quete-retirer" data-liste="${l}" data-rang="${i}" aria-label="Retirer ${echapper(nomDe(c))}">${ICONES.fermer}</button></li>`;
    };
    $('q-liste-cartes').innerHTML = q.cartes.map((c, i) => ligne('cartes', c, i)).join('') || '<li class="aucune">Aucune carte choisie.</li>';
    $('q-liste-recompenses').innerHTML = q.recompenses.map((c, i) => ligne('recompenses', c, i)).join('') || '<li class="aucune">Aucune carte choisie.</li>';
  }

  function erreurs(q: Quete): string[] {
    const e: string[] = [];
    if (!versId(q.nom)) e.push('donnez un nom à la quête');
    if (!q.cartes.length && !q.condition.trim()) e.push('choisissez au moins une carte à jouer, ou écrivez une condition');
    if (q.cartes.length && !q.cartes.some((c) => c.revele)) e.push('au moins une carte doit faire apparaître la quête');
    if (!q.recompenses.length && !q.recompense_texte.trim()) e.push('choisissez la carte Récompense, ou décrivez la récompense');
    const autres = pasRecompense(q);
    if (autres.length) e.push(`${autres.map(nomDe).join(', ')} : pas une carte Récompense (seule une carte Récompense va dans la main)`);
    return e;
  }

  /** Après chaque saisie : aperçu, état, boutons. */
  function majFiche(): void {
    if (!brouillon) return;
    const q = brouillon;
    $('titre-quete').textContent = q.nom.trim() || 'Nouvelle quête';
    $('apercu-quete').innerHTML = plaque(q, true);
    ajusterTextes($('apercu-quete'));
    const e = erreurs(q), modifiee = sale();
    $('statut-quete').textContent = e.length ? `Avant d'enregistrer : ${e.join(' ; ')}.`
      : modifiee ? 'Changements non enregistrés.' : 'Quête enregistrée. Elle joue dans le jeu une fois reportée par Claude.';
    ($('bouton-enregistrer-quete') as HTMLButtonElement).disabled = !modifiee || e.length > 0 || enregistrement || !pret;
    ($('bouton-annuler-quete') as HTMLButtonElement).disabled = !modifiee;
  }

  /** Cartes proposées pour une liste : celles dont le nom contient la saisie ; sans saisie, les cartes Récompense pour la récompense. */
  function propositions(l: Liste, saisie: string): CarteRef[] {
    if (!brouillon) return [];
    const t = sansAccent(saisie.trim());
    const prises = new Set(brouillon[l].map((c) => c.id));
    // On ne « joue » pas un jeton : il ne peut être qu'une récompense.
    const candidates = ctx.cartes().filter((c) => !prises.has(c.id) && !c.jeton && !c.empereur && (l === 'recompenses' ? c.recompense : !c.recompense));
    if (!t) return l === 'recompenses' ? candidates.filter((c) => c.recompense).slice(0, 8) : [];
    const rang = (c: CarteRef) => (l === 'recompenses' && c.recompense ? 0 : 2) + (sansAccent(c.nom).startsWith(t) ? 0 : 1);
    return candidates.filter((c) => sansAccent(`${c.nom} ${c.id}`).includes(t)).sort((a, b) => rang(a) - rang(b) || a.nom.localeCompare(b.nom, 'fr')).slice(0, 8);
  }

  function proposer(l: Liste): void {
    const saisie = ($(`q-chercher-${l}`) as HTMLInputElement).value;
    const p = propositions(l, saisie);
    $(`q-propositions-${l}`).innerHTML = p.map((c) => `<button type="button" class="ref-carte deck-${echapper(c.famille)}" data-action="quete-ajouter" data-liste="${l}" data-id="${echapper(c.id)}">
        <span class="nom-cite">${echapper(c.nom)}</span><span class="meta">${c.recompense ? 'Récompense · ' : ''}${echapper(c.jeton ? 'Jeton' : c.categorie)} · ${echapper(c.deck)}</span></button>`).join('')
      || (saisie.trim() ? '<span class="aucune">Aucune carte de ce nom.</span>' : '');
  }

  function ajouter(l: Liste, id: string): void {
    const c = ctx.cartes().find((x) => x.id === id);
    if (!brouillon || !c || brouillon[l].some((x) => x.id === id)) return;
    if (l === 'cartes') brouillon.cartes.push({ id, nom: c.nom, revele: true }); else brouillon.recompenses.push({ id, nom: c.nom });
    const champ = $(`q-chercher-${l}`) as HTMLInputElement;
    champ.value = '';
    $(`q-propositions-${l}`).innerHTML = '';
    majListes(); majFiche();
    champ.focus();
  }

  // ---------------------------------------------------------------- ouverture, enregistrement

  function ouvrir(id: string): void {
    if (sale() && ouverte !== id) { alerte = true; rendreFiche(); return; }
    ouverte = id;
    brouillon = copie(id ? quetes.get(id) ?? vierge() : vierge());
    confirmerSuppression = false; alerte = false;
    rendreFiche();
    rendreListe();
    if (!id) $('q-nom').focus();
  }

  /** Ferme la fiche ; renvoie false (et prévient) s'il reste des changements non enregistrés. */
  function fermer(forcer = false): boolean {
    if (ouverte === null) return true;
    if (!forcer && sale()) { alerte = true; rendreFiche(); return false; }
    ouverte = null; brouillon = null; alerte = false;
    $('editeur-quete').hidden = true;
    rendreListe();
    return true;
  }

  async function enregistrer(): Promise<void> {
    if (!brouillon || !base || enregistrement || erreurs(brouillon).length) return;
    const q = copie(brouillon);
    if (!q.id) {
      const racine = `quete-${versId(q.nom)}`;
      q.id = racine;
      for (let n = 2; quetes.has(q.id); n++) q.id = `${racine}-${n}`;
    }
    // Le nom enregistré de chaque carte suit son nom actuel.
    q.cartes = q.cartes.map((c) => ({ ...c, nom: nomDe(c) }));
    q.recompenses = q.recompenses.map((c) => ({ ...c, nom: nomDe(c) }));
    for (const k of TEXTES) q[k] = q[k].trim();
    q.modifie_le = new Date().toISOString();
    enregistrement = true;
    majFiche();
    try {
      await base.collection('quetes').doc(q.id).set(q);
      quetes.set(q.id, q);
      ouverte = q.id;
      brouillon = copie(q);
      alerte = false;
      ctx.notifier(`Quête « ${q.nom} » enregistrée.`);
      rendreListe();
      rendreFiche();
      ctx.apresChangement();
    } catch (e) {
      ctx.notifier(`Enregistrement refusé : ${(e as Error).message ?? e}`);
    } finally {
      enregistrement = false;
      majFiche();
    }
  }

  async function supprimer(): Promise<void> {
    if (!brouillon?.id || !base) return;
    if (!confirmerSuppression) { confirmerSuppression = true; rendreFiche(); return; }
    const { id, nom } = brouillon;
    try {
      await base.collection('quetes').doc(id).delete();
      quetes.delete(id);
      fermer(true);
      ctx.notifier(`Quête « ${nom} » supprimée.`);
      ctx.apresChangement();
    } catch (e) {
      ctx.notifier(`Suppression refusée : ${(e as Error).message ?? e}`);
    }
  }

  // ---------------------------------------------------------------- événements

  document.addEventListener('click', (ev) => {
    const el = (ev.target as HTMLElement).closest<HTMLElement>('[data-action^="quete-"]');
    if (!el) return;
    switch (el.dataset.action) {
      case 'quete-nouvelle': ouvrir(''); break;
      case 'quete-ouvrir': ouvrir(el.dataset.id!); break;
      case 'quete-fermer': fermer(); break;
      case 'quete-enregistrer': ev.preventDefault(); void enregistrer(); break;
      case 'quete-annuler': if (brouillon) { brouillon = copie(reference()); alerte = false; rendreFiche(); } break;
      case 'quete-abandonner': fermer(true); break;
      case 'quete-supprimer': void supprimer(); break;
      case 'quete-ajouter': ajouter(el.dataset.liste as Liste, el.dataset.id!); break;
      case 'quete-retirer': if (brouillon) { brouillon[el.dataset.liste as Liste].splice(Number(el.dataset.rang), 1); majListes(); majFiche(); } break;
      case 'quete-creer-recompense': if (fermer()) ctx.creerRecompense(); break;
    }
  });
  const fiche = $('editeur-quete');
  fiche.addEventListener('input', (ev) => {
    const el = ev.target as HTMLInputElement;
    if (!brouillon) return;
    if (el.dataset.q) { brouillon[el.dataset.q as (typeof TEXTES)[number]] = el.value; majFiche(); }
    else if (el.dataset.chercher) proposer(el.dataset.chercher as Liste);
    else if (el.dataset.revele) { const c = brouillon.cartes[Number(el.dataset.revele)]; if (c) { c.revele = el.checked; majFiche(); } }
  });
  fiche.addEventListener('focusin', (ev) => { const l = (ev.target as HTMLElement).dataset?.chercher; if (l) proposer(l as Liste); });
  fiche.addEventListener('submit', (ev) => ev.preventDefault());
  fiche.addEventListener('keydown', (ev) => {
    const el = ev.target as HTMLInputElement;
    if (ev.key === 'Enter' && el.dataset.chercher) {
      ev.preventDefault();
      const premiere = propositions(el.dataset.chercher as Liste, el.value)[0];
      if (premiere) ajouter(el.dataset.chercher as Liste, premiere.id);
    }
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') { ev.preventDefault(); void enregistrer(); }
  });
  document.addEventListener('keydown', (ev) => {
    const el = ev.target as HTMLElement;
    if (ev.key === 'Enter' && el.dataset.action === 'quete-ouvrir') ouvrir(el.dataset.id!);
  });

  return {
    liste,
    lignes,
    ouvrir,
    /** Ferme la fiche d'une quête ; false s'il reste des changements non enregistrés. */
    fermer: () => fermer(),
    /** Redessine l'onglet (les cartes citées ont pu changer). */
    rafraichir(): void {
      rendreListe();
      if (brouillon) { majListes(); majFiche(); }
    },
    brancher(b: Base): void {
      base = b;
      b.collection('quetes').onSnapshot((snap) => {
        const intact = !sale();
        pret = true;
        quetes = new Map(snap.docs.map((d) => [d.id, normaliser(d.id, d.data())]));
        if (ouverte && !quetes.has(ouverte)) { ouverte = ''; if (brouillon) brouillon.id = ''; }
        if (brouillon && intact && ouverte) { brouillon = copie(reference()); rendreFiche(); } else if (brouillon) majFiche();
        rendreListe();
        ctx.apresChangement();
      }, () => { pret = false; rendreListe(); });
    },
  };
}
