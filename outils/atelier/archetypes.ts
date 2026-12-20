// Onglet « Archétypes » de l'atelier (20/12/2026, demande de Julian : « tu devrais me faire une partie dans l'atelier où
// je peux modifier directement les déplacements / portées des archétypes au lieu de les modifier à la main pour chaque
// carte »). Le gabarit de chaque archétype (data/archetypes.json : déplacement et portée) se règle ici ; un gabarit
// changé s'applique à tous les pions (cartes, jetons, Empereurs) de cet archétype qui suivaient l'ancien, et pas à ceux
// qui s'en écartaient déjà (hors gabarit, gardés tels quels). Un seul document, « archetypes », de la collection
// « paquets » de la base de l'artefact ; Claude le reporte (outils/atelier/appliquer.ts --archetypes), puis le jeu lit
// les nouveaux gabarits (cartes et Équipements, qui donnent le gabarit d'un archétype).

import { echapper } from '../../src/interface/carte.ts';
import { grilleSeule } from '../../src/interface/gabarit-carte.ts';
import type { Famille } from '../../src/interface/dessin.ts';
import { ARCHETYPES, archetypeDe, notationArchetype, suitGabarit, type Archetype } from '../../src/moteur/archetypes.ts';
import { lireMouvement } from '../../src/moteur/notation.ts';
import type { Mouvement } from '../../src/moteur/types.ts';
import type { Base } from './quetes.ts';

/** Un pion du jeu (tel qu'exporté, sans les modifications de l'atelier) : ce qu'il faut pour savoir s'il suit son gabarit. */
export interface PionDuJeu {
  id: string; nom: string; types: string[]; deplacement: unknown; portee: unknown;
  genre: 'pion' | 'jeton' | 'empereur';
  /** Sa fiche change déjà son déplacement ou sa portée dans l'atelier : elle prime sur le gabarit. */
  ficheModifiee: boolean;
}

export interface ContexteArchetypes {
  notifier(texte: string): void;
  apresChangement(): void;
  pions(): PionDuJeu[];
  ouvrirCarte(id: string): void;
  enClair(cle: 'deplacement' | 'portee', m: Mouvement): string;
}

type Gabarit = { deplacement: string; portee: string };
type Doc = { gabarits: Record<string, Gabarit>; note: string; modifie_le: string };

const ID_DOC = 'archetypes';
const NOTATION_MAX = 20;
const copie = <T>(v: T): T => structuredClone(v);
const dateLisible = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }); };
const DU_JEU = new Map(ARCHETYPES.map((a) => [a.nom, a]));
/** La notation telle qu'elle s'écrit sur une carte : espaces réduits, lettres en majuscules. */
const propre = (v: string) => v.replace(/\s+/g, ' ').trim().toUpperCase().replace(/^0 .*$/, '0');

function lecture(v: string): { m: Mouvement | null; erreur: string | null } {
  if (!v.trim()) return { m: null, erreur: 'à écrire (0 pour immobile ou sans attaque).' };
  if (v.length > NOTATION_MAX) return { m: null, erreur: `${NOTATION_MAX} caractères au plus.` };
  try { return { m: lireMouvement(propre(v)), erreur: null }; } catch (e) { return { m: null, erreur: (e as Error).message }; }
}

/** Ce qui ne va pas dans des gabarits : un archétype inconnu, une notation que le jeu ne lit pas (la même vérification qu'au report). */
export function erreursArchetypes(g: Record<string, Gabarit>): string[] {
  const e: string[] = [];
  for (const [nom, x] of Object.entries(g)) {
    if (!DU_JEU.has(nom)) { e.push(`Archétype inconnu : ${nom}.`); continue; }
    for (const cle of ['deplacement', 'portee'] as const) {
      const l = lecture(String(x?.[cle] ?? ''));
      if (l.erreur) e.push(`${nom}, ${cle === 'deplacement' ? 'déplacement' : 'portée'} : ${l.erreur}`);
    }
  }
  return e;
}

/** Les gabarits d'un document, remis en forme : seulement les archétypes du jeu, seulement ceux qui changent. */
function gabaritsPropres(o: unknown): Record<string, Gabarit> {
  const g = (o && typeof o === 'object' ? o : {}) as Record<string, unknown>;
  const r: Record<string, Gabarit> = {};
  for (const a of ARCHETYPES) {
    const x = g[a.nom] as Record<string, unknown> | undefined;
    if (!x || typeof x !== 'object') continue;
    const dep = typeof x.deplacement === 'string' ? x.deplacement.slice(0, NOTATION_MAX + 5) : a.deplacement;
    const por = typeof x.portee === 'string' ? x.portee.slice(0, NOTATION_MAX + 5) : a.portee;
    if (notationArchetype(dep) !== notationArchetype(a.deplacement) || notationArchetype(por) !== notationArchetype(a.portee)) r[a.nom] = { deplacement: dep, portee: por };
  }
  return r;
}

export function installerArchetypes(ctx: ContexteArchetypes, donnees: { reportees: Record<string, string> }) {
  const vierge = (): Doc => ({ gabarits: {}, note: '', modifie_le: '' });
  let doc: Doc | null = null;
  let base: Base | null = null;
  let pret = false;
  let brouillon: Doc = vierge();
  let enregistrement = false;
  let confirmer = false;

  const vue = document.getElementById('vue-archetypes') as HTMLElement;
  const reference = (): Doc => doc ?? vierge();
  const net = (d: Doc) => JSON.stringify({ g: gabaritsPropres(d.gabarits), n: d.note.trim() });
  const sale = () => net(brouillon) !== net(reference());
  const erreurs = () => erreursArchetypes(brouillon.gabarits);
  /** Le gabarit d'un archétype dans la saisie (ou celui du jeu). */
  const saisi = (a: Archetype): Gabarit => brouillon.gabarits[a.nom] ?? { deplacement: a.deplacement, portee: a.portee };
  /** Les archétypes du jeu, avec les gabarits d'un document. */
  const listeDe = (d: Doc | null): Archetype[] => ARCHETYPES.map((a) => {
    const g = d?.gabarits[a.nom];
    return g ? { ...a, deplacement: propre(g.deplacement), portee: propre(g.portee) } : a;
  });

  /** Les pions de chaque archétype (selon le jeu) : ceux qui suivent son gabarit et ceux qui s'en écartent. */
  function repartition(): Map<string, { suivent: PionDuJeu[]; ecartes: PionDuJeu[] }> {
    const r = new Map(ARCHETYPES.map((a) => [a.nom, { suivent: [] as PionDuJeu[], ecartes: [] as PionDuJeu[] }]));
    for (const p of ctx.pions()) {
      const nom = archetypeDe(p.types, p);
      const a = nom ? DU_JEU.get(nom) : undefined;
      if (!a) continue;
      (suitGabarit(a, p) ? r.get(a.nom)!.suivent : r.get(a.nom)!.ecartes).push(p);
    }
    return r;
  }

  const lienPion = (p: PionDuJeu) => `<button type="button" class="lien" data-action="archetypes-ouvrir" data-id="${echapper(p.id)}" title="${echapper(`${p.nom} : déplacement ${notationArchetype(p.deplacement)}, portée ${notationArchetype(p.portee)}`)}">${echapper(p.nom)}${p.genre === 'jeton' ? ' <span class="meta">(jeton)</span>' : p.genre === 'empereur' ? ' <span class="meta">(Empereur)</span>' : ''}</button>`;

  function champ(a: Archetype, cle: 'deplacement' | 'portee'): string {
    const v = saisi(a)[cle], change = notationArchetype(v) !== notationArchetype(a[cle]);
    const l = lecture(v);
    const grille = l.m ? grilleSeule(l.m, cle === 'deplacement' ? 'dep' : 'por', 'neutre' as Famille) : '';
    return `<label class="champ-archetype${change ? ' change' : ''}"><span class="etiquette">${cle === 'deplacement' ? 'Déplacement' : 'Portée'}${change ? ` <span class="meta">· dans le jeu : ${echapper(a[cle])}</span>` : ''}</span>
      <span class="saisie-archetype"><input type="text" data-arch="${echapper(a.nom)}" data-cle="${cle}" value="${echapper(v)}" maxlength="${NOTATION_MAX}" spellcheck="false" class="${change ? 'change' : ''}" aria-label="${echapper(`${cle === 'deplacement' ? 'Déplacement' : 'Portée'} de l'archétype ${a.nom}`)}"><span class="grille-archetype" data-grille="${echapper(a.nom)}-${cle}">${grille}</span></span>
      <span class="meta" data-clair="${echapper(a.nom)}-${cle}">${echapper(l.erreur ? `Notation illisible : ${l.erreur}` : ctx.enClair(cle, l.m!))}</span></label>`;
  }

  function plaque(a: Archetype, r: { suivent: PionDuJeu[]; ecartes: PionDuJeu[] }): string {
    const g = saisi(a);
    const change = notationArchetype(g.deplacement) !== notationArchetype(a.deplacement) || notationArchetype(g.portee) !== notationArchetype(a.portee);
    const suivent = r.suivent.filter((p) => !p.ficheModifiee), fiches = r.suivent.filter((p) => p.ficheModifiee);
    const representant = a.representant ? r.suivent.concat(r.ecartes).find((p) => p.id === a.representant) : undefined;
    return `<article class="plaque-archetype${change ? ' change' : ''}" data-plaque="${echapper(a.nom)}">
      <h4>${echapper(a.nom)}${change ? ' <span class="ruban">Modifié</span>' : ''}</h4>
      <p class="meta">${representant ? `Représentant : ${lienPion(representant)}.` : 'Pas de carte universelle qui le représente.'}</p>
      <div class="champs-archetype">${champ(a, 'deplacement')}${champ(a, 'portee')}</div>
      <p class="pions-archetype">${suivent.length
        ? `<b>${suivent.length} pion${suivent.length > 1 ? 's' : ''}</b> ${change ? `prendr${suivent.length > 1 ? 'ont' : 'a'} ce gabarit` : `sui${suivent.length > 1 ? 'vent' : 't'} ce gabarit`} : ${suivent.map(lienPion).join(', ')}.`
        : 'Aucun pion ne suit ce gabarit.'}</p>
      ${fiches.length ? `<p class="pions-archetype meta">Leur fiche change déjà leur déplacement ou leur portée (elle prime) : ${fiches.map(lienPion).join(', ')}.</p>` : ''}
      ${r.ecartes.length ? `<p class="pions-archetype meta">Hors gabarit, ${change ? 'ils gardent' : 'ils ont'} leur propre déplacement et leur portée : ${r.ecartes.map(lienPion).join(', ')}.</p>` : ''}
    </article>`;
  }

  function rendre(): void {
    const etat = doc ? `Modifiés dans l'atelier le ${echapper(dateLisible(doc.modifie_le))}, pas encore reportés dans le jeu.` : 'Gabarits du jeu (data/archetypes.json).';
    const rep = repartition();
    vue.innerHTML = `<section class="section-paquets section-archetypes"><h3>Gabarits des archétypes${doc ? ' <span class="ruban">Modifié</span>' : ''}</h3>
      <p class="meta">L'archétype d'un pion est celui de ses types qui dit comment il se déplace et attaque. Changez ici le déplacement ou la portée d'un archétype : une fois enregistré, le nouveau gabarit s'applique à tous les pions, jetons et Empereurs de cet archétype qui suivaient l'ancien (l'onglet « Cartes » les montre aussitôt avec lui), et le jeu le donnera aussi aux pions qui deviennent cet archétype par un Équipement. Les pions hors gabarit gardent leur déplacement et leur portée ; une fiche qui change elle-même le déplacement ou la portée d'un pion prime. ${etat}</p>
      <p class="meta">Notation : <b>H V</b> horizontal et vertical, <b>D</b> diagonale, <b>H V D</b> les 8 directions, <b>H</b> ou <b>V</b> seuls, <b>L</b> saut du cavalier ; le chiffre est le nombre de cases au plus ; <b>2-4</b> de 2 à 4 cases ; <b>0</b> immobile ou sans attaque.</p>
      <form id="formulaire-archetypes" autocomplete="off">
      <div class="grille-plaques-archetypes">${ARCHETYPES.map((a) => plaque(a, rep.get(a.nom)!)).join('')}</div>
      <p class="titre-analyse">Note pour Claude</p>
      <textarea class="note-paquets${brouillon.note.trim() ? ' change' : ''}" data-arch-note rows="2" maxlength="4000" placeholder="Une précision, une question…">${echapper(brouillon.note)}</textarea>
      <div class="barre-paquets en-ligne">
        <p class="statut-fiche" id="arch-statut"></p>
        <div class="actions">
          <button class="bouton principal" data-action="archetypes-enregistrer" id="arch-enregistrer">Enregistrer les archétypes</button>
          <button type="button" class="bouton" data-action="archetypes-annuler">Annuler la saisie</button>
          ${doc ? `<button type="button" class="bouton danger" data-action="archetypes-effacer">${confirmer ? 'Confirmer : revenir aux gabarits du jeu' : 'Revenir aux gabarits du jeu'}</button>` : ''}
        </div>
        <ul class="erreurs-paquets" id="arch-erreurs"></ul>
      </div>
      </form>
    </section>`;
    majIndicateurs();
  }

  function majIndicateurs(): void {
    const statut = document.getElementById('arch-statut');
    if (!statut) return;
    const liste = erreurs();
    document.getElementById('arch-erreurs')!.innerHTML = liste.map((e) => `<li>${echapper(e)}</li>`).join('');
    const n = Object.keys(gabaritsPropres(brouillon.gabarits)).length;
    statut.textContent = !base || !pret ? 'Enregistrement indisponible : ouvrez la page sur claude.ai, connecté.' : enregistrement ? 'Enregistrement…'
      : liste.length ? `${liste.length} point${liste.length > 1 ? 's' : ''} à corriger avant d'enregistrer.` : sale() ? `Changements non enregistrés (${n} archétype${n > 1 ? 's' : ''} différent${n > 1 ? 's' : ''} du jeu).` : 'Aucun changement.';
    (document.getElementById('arch-enregistrer') as HTMLButtonElement).disabled = !base || enregistrement || !!liste.length || !sale();
  }

  async function enregistrer(): Promise<void> {
    if (!base || enregistrement || !sale() || erreurs().length) return;
    const gabarits = Object.fromEntries(Object.entries(gabaritsPropres(brouillon.gabarits)).map(([nom, g]) => [nom, { deplacement: propre(g.deplacement), portee: propre(g.portee) }]));
    const d: Doc = { gabarits, note: brouillon.note.trim(), modifie_le: new Date().toISOString() };
    if (!Object.keys(gabarits).length && !d.note) { await effacer(true); return; }
    enregistrement = true;
    majIndicateurs();
    try {
      await base.collection('paquets').doc(ID_DOC).set(d);
      doc = d;
      brouillon = copie(d);
      ctx.notifier('Archétypes enregistrés.');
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
      ctx.notifier('Retour aux gabarits du jeu.');
      rendre();
      ctx.apresChangement();
    } catch (err) {
      ctx.notifier(`Refusé : ${(err as Error).message ?? err}`);
    }
  }

  vue.addEventListener('click', (ev) => {
    const el = (ev.target as HTMLElement).closest<HTMLElement>('[data-action^="archetypes-"]');
    if (!el) return;
    switch (el.dataset.action) {
      case 'archetypes-enregistrer': ev.preventDefault(); void enregistrer(); break;
      case 'archetypes-annuler': brouillon = copie(reference()); confirmer = false; rendre(); break;
      case 'archetypes-effacer': void effacer(); break;
      case 'archetypes-ouvrir': ctx.ouvrirCarte(el.dataset.id!); break;
    }
  });
  vue.addEventListener('input', (ev) => {
    const el = ev.target as HTMLInputElement | HTMLTextAreaElement;
    if (el.dataset.archNote !== undefined) brouillon.note = el.value;
    else if (el.dataset.arch && el.dataset.cle) {
      const a = DU_JEU.get(el.dataset.arch);
      if (!a) return;
      const cle = el.dataset.cle as 'deplacement' | 'portee';
      brouillon.gabarits[a.nom] = { ...saisi(a), [cle]: el.value };
      // La plaque se redessine sans perdre la saisie : seuls la grille, la lecture en clair et les marques changent.
      const l = lecture(el.value);
      const grille = vue.querySelector(`[data-grille="${CSS.escape(`${a.nom}-${cle}`)}"]`);
      if (grille) grille.innerHTML = l.m ? grilleSeule(l.m, cle === 'deplacement' ? 'dep' : 'por', 'neutre' as Famille) : '';
      const clair = vue.querySelector(`[data-clair="${CSS.escape(`${a.nom}-${cle}`)}"]`);
      if (clair) clair.textContent = l.erreur ? `Notation illisible : ${l.erreur}` : ctx.enClair(cle, l.m!);
      const change = notationArchetype(el.value) !== notationArchetype(a[cle]);
      el.classList.toggle('change', change);
      el.closest('.champ-archetype')?.classList.toggle('change', change);
    } else return;
    confirmer = false;
    majIndicateurs();
  });
  // En quittant un champ, la plaque se redessine (pions qui prendront le gabarit, marque « Modifié »).
  vue.addEventListener('change', (ev) => {
    const el = ev.target as HTMLInputElement;
    if (!el.dataset.arch) return;
    const plaqueEl = el.closest('[data-plaque]');
    const a = DU_JEU.get(el.dataset.arch);
    if (plaqueEl && a) plaqueEl.outerHTML = plaque(a, repartition().get(a.nom)!);
  });
  vue.addEventListener('submit', (ev) => { ev.preventDefault(); void enregistrer(); });

  /** Ce que les gabarits enregistrés changent, pour le résumé des modifications. */
  function lignes(d: Doc): string[] {
    const rep = repartition();
    const l = Object.entries(d.gabarits).map(([nom, g]) => {
      const a = DU_JEU.get(nom)!, n = rep.get(nom)?.suivent.filter((p) => !p.ficheModifiee).length ?? 0;
      return `${nom} : déplacement ${a.deplacement} → ${g.deplacement}, portée ${a.portee} → ${g.portee} (${n} pion${n > 1 ? 's' : ''})`;
    });
    if (d.note.trim()) l.push(`Note : ${d.note.trim()}`);
    return l.length ? l : ['Aucun changement par rapport au jeu.'];
  }

  return {
    modifie: () => doc,
    lignes,
    /** Les archétypes avec les gabarits enregistrés dans l'atelier (ceux du jeu s'il n'y en a pas). */
    liste: (): readonly Archetype[] => (doc ? listeDe(doc) : ARCHETYPES),
    /**
     * Le nouveau gabarit d'un pion du jeu, s'il suivait celui de son archétype et que ce gabarit a changé dans l'atelier ;
     * sinon null.
     */
    nouveauGabarit(c: { types?: unknown; deplacement?: unknown; portee?: unknown }): Gabarit | null {
      if (!doc || !Array.isArray(c.types)) return null;
      const nom = archetypeDe(c.types as string[], c);
      const a = nom ? DU_JEU.get(nom) : undefined;
      const g = a ? doc.gabarits[a.nom] : undefined;
      return a && g && suitGabarit(a, c) ? { deplacement: propre(g.deplacement), portee: propre(g.portee) } : null;
    },
    rafraichir(): void { if (!document.getElementById('formulaire-archetypes') || !sale()) rendre(); },
    brancher(b: Base): void {
      base = b;
      b.collection('paquets').onSnapshot((snap) => {
        const intact = !sale();
        pret = true;
        const brut = snap.docs.find((x) => x.id === ID_DOC);
        let d: Doc | null = null;
        if (brut) {
          const o = brut.data() as Record<string, unknown>;
          d = { gabarits: gabaritsPropres(o.gabarits), note: typeof o.note === 'string' ? o.note.slice(0, 4000) : '', modifie_le: typeof o.modifie_le === 'string' ? o.modifie_le.slice(0, 40) : '' };
          if (erreursArchetypes(d.gabarits).length) d.gabarits = Object.fromEntries(Object.entries(d.gabarits).filter(([nom, g]) => !erreursArchetypes({ [nom]: g }).length));
        }
        doc = d && !(d.modifie_le && donnees.reportees[`paquets/${ID_DOC}`] === d.modifie_le) ? d : null;
        if (intact) brouillon = copie(reference());
        if (document.body.dataset.onglet === 'archetypes') rendre();
        ctx.apresChangement();
      }, () => { pret = false; if (document.body.dataset.onglet === 'archetypes') rendre(); });
    },
  };
}
