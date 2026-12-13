// Section « Parties en ligne » de l'onglet « Paquets » de l'atelier (étape 7, 13/12/2026) : les règles de
// data/en-ligne.json, que Julian règle ici (chrono imposé aux parties trouvées par la file, tours manqués avant
// l'abandon, délai avant le plateau, discussion). Un seul document, « en-ligne », de la collection « paquets » de la
// base de l'artefact ; Claude le reporte (outils/atelier/appliquer.ts --en-ligne).

import { echapper } from '../../src/interface/carte.ts';
import { erreursEnLigne, REGLES_EN_LIGNE } from '../../src/moteur/en-ligne.ts';
import type { ReglesEnLigne } from '../../src/moteur/en-ligne.ts';
import type { Base } from './quetes.ts';

export interface ContexteEnLigne {
  notifier(texte: string): void;
  apresChangement(): void;
}

type Groupe = keyof ReglesEnLigne;
type Doc = ReglesEnLigne & { note: string; modifie_le: string };

const ID_DOC = 'en-ligne';
const json = (v: unknown) => JSON.stringify(v ?? null);
const copie = <T>(v: T): T => structuredClone(v);
const dateLisible = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }); };

/** Chaque réglage : son groupe, sa clé, son nom, son aide et son unité ; les bornes sont celles d'erreursEnLigne. */
const CHAMPS: { groupe: Groupe; cle: string; nom: string; aide: string; unite: string; min: number; max: number }[] = [
  { groupe: 'chrono', cle: 'tour', nom: 'Temps d\'un tour', aide: 'À zéro, le tour finit tout seul.', unite: 's', min: 10, max: 600 },
  { groupe: 'chrono', cle: 'placement', nom: 'Placement des Empereurs', aide: 'À zéro, les Empereurs sont placés au hasard.', unite: 's', min: 10, max: 600 },
  { groupe: 'chrono', cle: 'mulligan', nom: 'Mulligan', aide: 'À zéro, le joueur garde sa main.', unite: 's', min: 10, max: 600 },
  { groupe: 'chrono', cle: 'choix_adverse', nom: 'Choix pendant le tour adverse', aide: 'Le chrono du tour s\'arrête pendant ce temps.', unite: 's', min: 5, max: 600 },
  { groupe: 'chrono', cle: 'tours_manques_abandon', nom: 'Tours manqués avant l\'abandon', aide: 'Tours de suite finis par le chrono.', unite: 'tours', min: 1, max: 20 },
  { groupe: 'file', cle: 'delai_depart', nom: 'Délai avant le plateau', aide: 'Après « Adversaire trouvé ».', unite: 's', min: 0, max: 30 },
  { groupe: 'file', cle: 'sans_nouvelles', nom: 'Sortie de la file', aide: 'Page fermée depuis ce temps.', unite: 's', min: 5, max: 120 },
  { groupe: 'discussion', cle: 'longueur_max', nom: 'Longueur d\'un message', aide: 'En caractères.', unite: 'car.', min: 20, max: 1000 },
  { groupe: 'discussion', cle: 'messages_par_minute', nom: 'Messages par minute', aide: 'Au-delà, le message est refusé.', unite: '', min: 1, max: 60 },
  { groupe: 'discussion', cle: 'messages_gardes', nom: 'Messages gardés', aide: 'Les plus anciens s\'effacent.', unite: '', min: 10, max: 1000 },
];
const GROUPES: { groupe: Groupe; nom: string }[] = [
  { groupe: 'chrono', nom: 'Chrono des parties trouvées' },
  { groupe: 'file', nom: 'File d\'attente' },
  { groupe: 'discussion', nom: 'Discussion en partie' },
];

const DU_JEU: ReglesEnLigne = copie(REGLES_EN_LIGNE);
const vierge = (): Doc => ({ ...copie(DU_JEU), note: '', modifie_le: '' });
const valeur = (r: ReglesEnLigne, g: Groupe, cle: string) => (r[g] as unknown as Record<string, number>)[cle]!;

/** Un document lu dans la base, remis en forme : des nombres et du texte, jamais du code ni du HTML. */
function normaliser(d: unknown): Doc {
  const o = (d && typeof d === 'object' ? d : {}) as Record<string, unknown>;
  const r = vierge();
  for (const c of CHAMPS) {
    const g = (o[c.groupe] && typeof o[c.groupe] === 'object' ? o[c.groupe] : {}) as Record<string, unknown>;
    const v = g[c.cle];
    if (typeof v === 'number' && Number.isFinite(v)) (r[c.groupe] as unknown as Record<string, number>)[c.cle] = Math.round(v);
  }
  r.note = typeof o.note === 'string' ? o.note.slice(0, 4000) : '';
  r.modifie_le = typeof o.modifie_le === 'string' ? o.modifie_le.slice(0, 40) : '';
  return r;
}
const regles = (d: Doc): ReglesEnLigne => { const { note, modifie_le, ...r } = d; void note; void modifie_le; return r; };

export function installerEnLigne(ctx: ContexteEnLigne, donnees: { reportees: Record<string, string> }) {
  let doc: Doc | null = null;
  let base: Base | null = null;
  let pret = false;
  let brouillon: Doc = vierge();
  let enregistrement = false;
  let confirmer = false;

  const vue = document.getElementById('vue-en-ligne') as HTMLElement;
  const reference = (): Doc => doc ?? vierge();
  const sale = () => json({ ...brouillon, modifie_le: '' }) !== json({ ...reference(), modifie_le: '' });
  const differentDuJeu = (d: Doc) => json(regles(d)) !== json(DU_JEU) || !!d.note.trim();
  const erreurs = () => erreursEnLigne(regles(brouillon));

  function rendre(): void {
    const r = brouillon;
    const etat = doc ? `Modifiées dans l'atelier le ${echapper(dateLisible(doc.modifie_le))}, pas encore reportées dans le jeu.` : 'Règles du jeu (data/en-ligne.json).';
    vue.innerHTML = `<section class="section-paquets en-ligne"><h3>Parties en ligne${doc ? ' <span class="ruban">Modifié</span>' : ''}</h3>
      <p class="meta">Règles des parties trouvées par « Trouver un adversaire » (partie amicale) : chrono imposé à chaque joueur, abandon quand le chrono finit trop de tours de suite, délai avant le plateau, discussion entre les deux joueurs. Les parties créées par un code gardent le chrono choisi dans le salon. ${etat}</p>
      <form id="formulaire-en-ligne" autocomplete="off">
      ${GROUPES.map((g) => `<p class="titre-analyse">${g.nom}</p><div class="saisie-gains">${CHAMPS.filter((c) => c.groupe === g.groupe).map((c) => {
        const v = valeur(r, c.groupe, c.cle), jeu = valeur(DU_JEU, c.groupe, c.cle), change = v !== jeu;
        return `<label class="champ-gain${change ? ' change' : ''}"><span class="etiquette">${c.nom}${c.unite ? ` (${c.unite})` : ''}</span>
          <input type="number" data-el="${c.groupe}.${c.cle}" value="${v}" min="${c.min}" max="${c.max}" step="1" inputmode="numeric" class="${change ? 'change' : ''}" aria-label="${c.nom}">
          <span class="meta">${c.aide} De ${c.min} à ${c.max}.${change ? ` · jeu : ${jeu}` : ''}</span></label>`;
      }).join('')}</div>`).join('')}
      <p class="titre-analyse">Note pour Claude</p>
      <textarea class="note-paquets${r.note.trim() ? ' change' : ''}" data-el-note rows="2" maxlength="4000" placeholder="Une précision, une question…">${echapper(r.note)}</textarea>
      <div class="barre-paquets en-ligne">
        <p class="statut-fiche" id="el-statut"></p>
        <div class="actions">
          <button class="bouton principal" data-action="en-ligne-enregistrer" id="el-enregistrer">Enregistrer les règles en ligne</button>
          <button type="button" class="bouton" data-action="en-ligne-annuler">Annuler la saisie</button>
          ${doc ? `<button type="button" class="bouton danger" data-action="en-ligne-effacer">${confirmer ? 'Confirmer : revenir aux règles du jeu' : 'Revenir aux règles du jeu'}</button>` : ''}
        </div>
        <ul class="erreurs-paquets" id="el-erreurs"></ul>
      </div>
      </form>
    </section>`;
    majIndicateurs();
  }

  function majIndicateurs(): void {
    const statut = document.getElementById('el-statut');
    if (!statut) return;
    const liste = erreurs();
    document.getElementById('el-erreurs')!.innerHTML = liste.map((e) => `<li>${echapper(e)}</li>`).join('');
    statut.textContent = !base || !pret ? 'Enregistrement indisponible : ouvrez la page sur claude.ai, connecté.' : enregistrement ? 'Enregistrement…'
      : liste.length ? `${liste.length} point${liste.length > 1 ? 's' : ''} à corriger avant d'enregistrer.` : sale() ? 'Changements non enregistrés.' : 'Aucun changement.';
    (document.getElementById('el-enregistrer') as HTMLButtonElement).disabled = !base || enregistrement || !!liste.length || !sale();
  }

  async function enregistrer(): Promise<void> {
    if (!base || enregistrement || !sale() || erreurs().length) return;
    const d = copie(brouillon);
    d.note = d.note.trim();
    if (!differentDuJeu(d)) { await effacer(true); return; }
    d.modifie_le = new Date().toISOString();
    enregistrement = true;
    majIndicateurs();
    try {
      await base.collection('paquets').doc(ID_DOC).set(d);
      doc = d;
      brouillon = copie(d);
      ctx.notifier('Règles des parties en ligne enregistrées.');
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
      ctx.notifier('Retour aux règles du jeu.');
      rendre();
      ctx.apresChangement();
    } catch (err) {
      ctx.notifier(`Refusé : ${(err as Error).message ?? err}`);
    }
  }

  vue.addEventListener('click', (ev) => {
    const el = (ev.target as HTMLElement).closest<HTMLElement>('[data-action^="en-ligne-"]');
    if (!el) return;
    switch (el.dataset.action) {
      case 'en-ligne-enregistrer': ev.preventDefault(); void enregistrer(); break;
      case 'en-ligne-annuler': brouillon = copie(reference()); confirmer = false; rendre(); break;
      case 'en-ligne-effacer': void effacer(); break;
    }
  });
  vue.addEventListener('input', (ev) => {
    const el = ev.target as HTMLInputElement | HTMLTextAreaElement;
    if (el.dataset.elNote !== undefined) brouillon.note = el.value;
    else if (el.dataset.el) {
      const [g, cle] = el.dataset.el.split('.') as [Groupe, string];
      const champ = CHAMPS.find((c) => c.groupe === g && c.cle === cle);
      const n = Number(el.value.replace(',', '.'));
      if (!champ || el.value.trim() === '' || !Number.isFinite(n)) return;
      (brouillon[g] as unknown as Record<string, number>)[cle] = n;
      const change = n !== valeur(DU_JEU, g, cle);
      el.classList.toggle('change', change);
      el.closest('.champ-gain')?.classList.toggle('change', change);
    } else return;
    confirmer = false;
    majIndicateurs();
  });
  vue.addEventListener('submit', (ev) => { ev.preventDefault(); void enregistrer(); });

  /** Ce que les règles enregistrées changent, pour le résumé des modifications. */
  function lignes(d: Doc): string[] {
    const l = CHAMPS.filter((c) => valeur(d, c.groupe, c.cle) !== valeur(DU_JEU, c.groupe, c.cle))
      .map((c) => `${c.nom} : ${valeur(DU_JEU, c.groupe, c.cle)} → ${valeur(d, c.groupe, c.cle)}${c.unite ? ` ${c.unite}` : ''}`);
    if (d.note.trim()) l.push(`Note : ${d.note.trim()}`);
    return l.length ? l : ['Aucun changement par rapport au jeu.'];
  }

  return {
    modifie: () => doc,
    lignes,
    rafraichir(): void { if (!document.getElementById('formulaire-en-ligne')) rendre(); },
    brancher(b: Base): void {
      base = b;
      b.collection('paquets').onSnapshot((snap) => {
        const intact = !sale();
        pret = true;
        const brut = snap.docs.find((x) => x.id === ID_DOC);
        const d = brut ? normaliser(brut.data()) : null;
        doc = d && !(d.modifie_le && donnees.reportees[`paquets/${ID_DOC}`] === d.modifie_le) ? d : null;
        if (intact) brouillon = copie(reference());
        if (document.body.dataset.onglet === 'paquets') rendre();
        ctx.apresChangement();
      }, () => { pret = false; if (document.body.dataset.onglet === 'paquets') rendre(); });
    },
  };
}
