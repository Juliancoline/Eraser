// Test de fumée : chaque carte est jouée dans une position chargée, ses actifs utilisés, ses déclencheurs
// de tour, d'attaque et de mort provoqués, avec des choix automatiques. Aucune exception autre qu'un refus
// de règle (ErreurRegle) ne doit sortir du moteur, et une carte implémentée ne doit rien signaler comme manquant.

import { describe, expect, it } from 'vitest';
import { MODELES } from '../src/moteur/cartes.ts';
import { appliquer, casesDePose, ciblesPossibles, colonnesLibres, joueurAttendu } from '../src/moteur/partie.ts';
import { DECKS, ErreurRegle } from '../src/moteur/types.ts';
import type { Action, Etat, Evenement, Modele } from '../src/moteur/types.ts';
import { donnerCarte, poser, poserBatiment, positionVide, TEMOIN } from './aide.ts';

/** Position de départ : Empereurs, quelques pions blessés de chaque côté, bâtiments, cases infectées, cartes en main. */
function position(): Etat {
  const e = positionVide('jeu');
  poser(e, 'empereur', 0, 3, 0, 'vrai');
  poser(e, 'empereur', 0, 4, 0, 'faux');
  poser(e, 'empereur', 1, 3, 7, 'vrai');
  poser(e, 'empereur', 1, 4, 7, 'faux');
  const allie = poser(e, 'hera-guerrier', 0, 2, 3);
  allie.pv = 1;
  poser(e, 'filitus-archer', 0, 5, 2);
  const ennemi = poser(e, 'hera-guerrier', 1, 2, 4);
  ennemi.pv = 2;
  poser(e, TEMOIN, 1, 5, 4);
  poser(e, 'filitus-archer', 1, 6, 6);
  poserBatiment(e, 'filitus-puits-benit', 0, 7);
  poserBatiment(e, 'filitus-puits-benit', 1, 7);
  e.casesInfectees.push({ x: 4, y: 4 }, { x: 0, y: 3 });
  for (const j of [0, 1] as const) {
    e.joueurs[j].dollars = 30;
    for (const d of DECKS) e.joueurs[j].faveurs[d] = 30;
    for (const id of ['hera-guerrier', 'filitus-archer', 'khim-tay-mur']) donnerCarte(e, j, id);
    e.joueurs[j].cimetiere.push({ uid: `cim${j}a`, modele: 'hera-guerrier' }, { uid: `cim${j}b`, modele: 'filitus-priere-de-guerison' });
  }
  return e;
}

interface Trace { etat: Etat; evenements: Evenement[]; refus: string[] }

/** Applique une action puis répond automatiquement aux choix (première option, ou refus). */
function essayer(t: Trace, action: Action): boolean {
  try {
    const r = appliquer(t.etat, action);
    t.etat = r.etat;
    t.evenements.push(...r.evenements);
  } catch (err) {
    if (!(err instanceof ErreurRegle)) throw err;
    t.refus.push(err.message);
    return false;
  }
  for (let garde = 0; t.etat.decision && garde < 60; garde++) {
    const d = t.etat.decision;
    const option = d.options.length ? (garde % 2 === 0 ? 0 : d.options.length - 1) : -1;
    try {
      const r = appliquer(t.etat, { type: 'choisir', joueur: d.joueur, option });
      t.etat = r.etat;
      t.evenements.push(...r.evenements);
    } catch (err) {
      if (!(err instanceof ErreurRegle)) throw err;
      t.refus.push(err.message);
      if (!d.facultatif) throw new Error(`Choix impossible pour ${d.modele} : ${err.message}`);
      const r = appliquer(t.etat, { type: 'choisir', joueur: d.joueur, option: -1 });
      t.etat = r.etat;
      t.evenements.push(...r.evenements);
    }
  }
  expect(t.etat.decision, 'choix sans fin').toBeNull();
  return true;
}

function passerJusqua(t: Trace, phase: Etat['phase'], joueur: 0 | 1): void {
  for (let garde = 0; garde < 40 && !(t.etat.phase === phase && t.etat.joueurActif === joueur) && !t.etat.resultat; garde++) {
    const e = t.etat;
    const j = joueurAttendu(e);
    if (e.phase === 'pioche') {
      if (!e.pioche) essayer(t, { type: 'piocher', joueur: j });
      else essayer(t, { type: 'garder_carte', joueur: j, index: 0 });
    } else if (e.phase === 'production' && e.productionEnAttente.length) {
      const p = e.productionEnAttente[0];
      essayer(t, { type: 'choisir_production', joueur: j, batiment: p.batiment, deck: p.decks[0] });
    } else if (e.phase === 'defausse') {
      const n = e.joueurs[j].main.length - e.options.tailleMainMax;
      essayer(t, { type: 'defausser', joueur: j, cartes: e.joueurs[j].main.slice(0, Math.max(0, n)).map((c) => c.uid) });
    } else essayer(t, { type: 'passer', joueur: j });
  }
}

/** Utilise tous les actifs de l'objet (pion ou bâtiment) du joueur 0. */
function activerTout(t: Trace, uid: string, m: Modele): void {
  const n = m.capacites.filter((c) => c.declencheur === 'actif').length;
  for (let i = 0; i < n; i++) {
    const o = t.etat.pions.find((p) => p.uid === uid) ?? t.etat.batiments.find((b) => b.uid === uid);
    if (!o) return;
    o.actifUtilise = false;
    essayer(t, { type: 'activer', joueur: 0, source: uid, capacite: i });
  }
}

function jouerModele(m: Modele): Trace {
  const t: Trace = { etat: position(), evenements: [], refus: [] };
  const uid = donnerCarte(t.etat, 0, m.id);
  const x = Object.values(m.coutFaveurs).includes('X') ? 2 : undefined;
  let source: string | undefined;
  if (m.categorie === 'Pion') {
    const cases = casesDePose(t.etat, 0, m);
    if (!cases.length) return t;
    if (!essayer(t, { type: 'jouer_carte', joueur: 0, carte: uid, case: cases[0], x })) return t;
    source = t.etat.pions.find((p) => p.carte?.uid === uid)?.uid;
  } else if (m.categorie === 'Bâtiment') {
    if (!essayer(t, { type: 'jouer_carte', joueur: 0, carte: uid, colonne: colonnesLibres(t.etat, 0)[0], x })) return t;
    source = t.etat.batiments.find((b) => b.carte.uid === uid)?.uid;
  } else {
    essayer(t, { type: 'jouer_carte', joueur: 0, carte: uid, x });
    return t;
  }
  if (!source || t.etat.resultat) return t;
  // Attaque si possible (déclencheurs d'attaque, d'élimination).
  passerJusqua(t, 'combat', 0);
  const pion = t.etat.pions.find((p) => p.uid === source);
  if (pion && t.etat.phase === 'combat') {
    const c = ciblesPossibles(t.etat, source);
    if (c.pions.length) essayer(t, { type: 'attaquer', joueur: 0, pion: source, cible: { pion: c.pions[0] } });
  }
  // Actifs.
  passerJusqua(t, 'actifs', 0);
  if (t.etat.phase === 'actifs' && !t.etat.resultat) activerTout(t, source, m);
  // Tour adverse puis retour : déclencheurs de début et de fin de tour.
  passerJusqua(t, 'jeu', 1);
  passerJusqua(t, 'combat', 1);
  // L'adversaire attaque la source si elle est à portée d'un de ses pions.
  for (const q of t.etat.pions.filter((p) => p.proprietaire === 1)) {
    if (!t.etat.pions.some((p) => p.uid === source) || t.etat.resultat) break;
    if (ciblesPossibles(t.etat, q.uid).pions.includes(source)) essayer(t, { type: 'attaquer', joueur: 1, pion: q.uid, cible: { pion: source } });
  }
  passerJusqua(t, 'actifs', 0);
  if (t.etat.phase === 'actifs' && !t.etat.resultat) activerTout(t, source, m);
  return t;
}

// Les Empereurs ne se jouent pas depuis la main : tests/empereurs.test.ts les couvre.
const modeles = [...MODELES.values()].filter((m) => !m.empereur);

describe('Fumée : chaque carte se joue sans erreur du moteur', () => {
  it.each(modeles.map((m) => [m.id, m] as const))('%s', (_id, m) => {
    const t = jouerModele(m);
    if (m.implemente) {
      const manquants = t.evenements.filter((ev) => ev.type === 'effet_non_implemente');
      expect(manquants, JSON.stringify(manquants)).toEqual([]);
    }
  });
});
