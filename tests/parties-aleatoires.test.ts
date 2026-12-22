// Parties complètes jouées au hasard avec les règles par défaut : chaque action tirée au sort est soit
// refusée proprement (ErreurRegle), soit appliquée ; aucune autre erreur ne doit survenir, et la
// partie doit pouvoir être rejouée à l'identique depuis sa graine.
import { describe, expect, it } from 'vitest';
import {
  appliquer, casesDePose, ciblesPossibles, colonnesLibres, creerPartie, deplacementsPossibles, joueurAttendu, rejouer,
} from '../src/moteur/partie.ts';
import { EMPEREURS, MODELES } from '../src/moteur/cartes.ts';
import { DECKS_DU_JEU as DECKS_DEPART, deckDepart } from '../src/moteur/decks-depart.ts';
import { DECKS, ErreurRegle, type Action, type DeckConstruit, type Etat, type IdJoueur, type OptionsRegles } from '../src/moteur/types.ts';
import { creerAlea } from '../src/simulation/commun.ts';
import { hauteur } from '../src/moteur/geometrie.ts';
import { REGLES_PAR_DEFAUT } from '../src/moteur/regles.ts';

function hasard(alea: () => number) {
  return {
    entier: (n: number) => Math.floor(alea() * n),
    un: <T>(t: readonly T[]): T | undefined => (t.length ? t[Math.floor(alea() * t.length)] : undefined),
  };
}

/** Une action au hasard parmi celles qui ont une chance d'être permises. */
function actionAuHasard(e: Etat, h: ReturnType<typeof hasard>, essais: number): Action {
  const j: IdJoueur = joueurAttendu(e);
  if (e.decision) {
    const n = e.decision.options.length;
    return { type: 'choisir', joueur: j, option: e.decision.facultatif && h.entier(5) === 0 ? -1 : h.entier(Math.max(1, n)) };
  }
  if (e.pioche) return { type: 'garder_carte', joueur: j, index: h.entier(e.pioche.cartes.length) };
  if (e.phase === 'placement') {
    const rangees = j === 0 ? [0, 1] : [hauteur(e) - 2, hauteur(e) - 1];
    const c = () => ({ x: h.entier(8), y: h.un(rangees)! });
    return { type: 'placer_empereurs', joueur: j, vrai: c(), faux: c() };
  }
  if (e.phase === 'production') {
    const prod = e.productionEnAttente[0];
    return { type: 'choisir_production', joueur: j, batiment: prod.batiment, deck: h.un(prod.decks)! };
  }
  if (e.phase === 'pioche_depart') return { type: 'mulligan', joueur: j, cartes: e.joueurs[j].main.filter(() => h.entier(3) === 0).map((c) => c.uid) };
  if (e.phase === 'defausse') {
    const main = e.joueurs[j].main;
    return { type: 'defausser', joueur: j, cartes: main.slice(0, Math.max(0, main.length - e.options.tailleMainMax)).map((c) => c.uid) };
  }
  if (essais > 60) return { type: 'passer', joueur: j };
  const mes = e.pions.filter((p) => p.proprietaire === j);
  switch (h.entier(9)) {
    case 0: return { type: 'piocher', joueur: j };
    case 1: case 2: {
      const carte = h.un(e.joueurs[j].main);
      if (!carte) break;
      const m = MODELES.get(carte.modele)!;
      const x = h.entier(4);
      if (m.categorie === 'Bâtiment') return { type: 'jouer_carte', joueur: j, carte: carte.uid, colonne: h.un(colonnesLibres(e, j)), x };
      if (m.categorie === 'Pion') return { type: 'jouer_carte', joueur: j, carte: carte.uid, case: h.un(casesDePose(e, j, m)), x };
      return { type: 'jouer_carte', joueur: j, carte: carte.uid, x };
    }
    case 3: {
      const p = h.un(mes);
      const vers = p && h.un(deplacementsPossibles(e, p.uid));
      if (p && vers) return { type: 'deplacer', joueur: j, pion: p.uid, vers };
      break;
    }
    case 4: case 8: {
      const p = h.un(mes);
      if (!p) break;
      const c = ciblesPossibles(e, p.uid);
      const cible = h.un([...c.pions.map((pion) => ({ pion })), ...c.batiments.map((batiment) => ({ batiment })), ...c.cases.map((cs) => ({ case: cs }))]);
      if (cible) return { type: 'attaquer', joueur: j, pion: p.uid, cible } as Action;
      break;
    }
    case 5: {
      const o = h.un([...mes, ...e.batiments.filter((b) => b.proprietaire === j)]);
      if (o) return { type: 'activer', joueur: j, source: o.uid, capacite: 0 };
      break;
    }
    case 6: {
      const b = h.un(e.batiments.filter((x) => x.proprietaire === j));
      if (b) return { type: 'ameliorer', joueur: j, batiment: b.uid };
      break;
    }
  }
  return h.entier(25) === 0 ? { type: 'passer', joueur: j } : { type: 'piocher', joueur: j };
}

/** Un deck de 40 cartes (tailleDeck) tirées parmi toutes celles des decks (limites de rareté respectées), avec un Empereur au hasard. */
function deckAuHasard(h: ReturnType<typeof hasard>): DeckConstruit {
  const jouables = [...MODELES.values()].filter((m) => !m.empereur && !m.recompense);
  const limite: Record<string, number> = { Commun: 3, Rare: 2 };
  const cartes: string[] = [];
  const n = new Map<string, number>();
  while (cartes.length < REGLES_PAR_DEFAUT.tailleDeck.max) {
    const m = h.un(jouables)!;
    if ((n.get(m.id) ?? 0) >= (limite[m.rarete] ?? 1)) continue;
    n.set(m.id, (n.get(m.id) ?? 0) + 1);
    cartes.push(m.id);
  }
  return { nom: 'Au hasard', divinite: 'khim_tay', empereur: h.un(EMPEREURS)!.id, cartes };
}

function partieAuHasard(graine: number, toursMax = 30, decksAuHasard = false, options: Partial<OptionsRegles> = {}): { etat: Etat; appliquees: number } {
  const alea = creerAlea(graine * 7919 + 13);
  const h = hasard(alea);
  // Deux decks de départ, différents selon la graine ; ou deux decks et deux Empereurs tirés parmi toutes les cartes.
  const decks = decksAuHasard ? [deckAuHasard(h), deckAuHasard(h)] as const
    : [deckDepart(DECKS_DEPART[graine % DECKS_DEPART.length]!.id), deckDepart(DECKS_DEPART[(graine * 5 + 1) % DECKS_DEPART.length]!.id)] as const;
  let e = creerPartie({ graine, options: { bacASable: true, decksConstruits: [...decks], ...options } });
  // Des ressources abondantes, pour que les cartes soient jouées souvent.
  const toutes = Object.fromEntries(DECKS.map((d) => [d, 25]));
  for (const pour of [0, 1] as const) e = appliquer(e, { type: 'bac_a_sable', joueur: pour, ordre: { op: 'ressources', pour, dollars: 25, faveurs: toutes } }).etat;
  let essais = 0, appliquees = 0, pas = 0;
  while (!e.resultat && e.tour <= toursMax && pas++ < 20000) {
    const a = actionAuHasard(e, h, essais);
    try {
      const tour = e.tour, actif = joueurAttendu(e);
      e = appliquer(e, a).etat;
      appliquees++;
      essais = e.tour !== tour || joueurAttendu(e) !== actif ? 0 : essais + 1;
    } catch (err) {
      if (!(err instanceof ErreurRegle)) throw new Error(`graine ${graine}, action ${JSON.stringify(a)} : ${(err as Error).stack}`);
      essais++;
    }
  }
  return { etat: e, appliquees };
}

describe('parties jouées au hasard (règles par défaut)', () => {
  // PARTIES_ALEATOIRES=200 npx vitest run tests/parties-aleatoires.test.ts : plus de parties.
  const nombre = Number(process.env.PARTIES_ALEATOIRES) || 8;
  for (const decksAuHasard of [false, true]) for (let graine = 1; graine <= nombre; graine++) {
    it(`graine ${graine}${decksAuHasard ? ', decks et Empereurs tirés parmi toutes les cartes' : ''} : aucune erreur, partie rejouable`, () => {
      const t0 = Date.now();
      const { etat, appliquees } = partieAuHasard(graine, 30, decksAuHasard);
      const types = etat.historique.reduce((acc, a) => ((acc[a.type] = (acc[a.type] ?? 0) + 1), acc), {} as Record<string, number>);
      if (process.env.PARTIES_ALEATOIRES) console.log('STATS', graine, Date.now() - t0, 'ms', etat.tour, etat.resultat?.raison ?? '-', JSON.stringify(types));
      // Assez d'actions pour que la partie ait vraiment été jouée, sauf victoire très rapide (les 25 PO et faveurs du
      // départ permettent de tuer un Empereur dès le premier tour : graine 251, decks tirés parmi toutes les cartes).
      if (!etat.resultat) expect(appliquees).toBeGreaterThan(30);
      // La partie n'est pas restée bloquée : terminée, ou arrivée au nombre de tours prévu.
      expect(etat.resultat !== null || etat.tour > 30).toBe(true);
      // Invariants : PV des pions vivants positifs, pions dans le plateau de 9 rangées, cases distinctes.
      for (const p of etat.pions) {
        expect(p.pv).toBeGreaterThan(0);
        expect(p.y >= 0 && p.y < 9 && p.x >= 0 && p.x + (p.largeur ?? 1) <= 8).toBe(true);
      }
      const occupees = etat.pions.flatMap((p) => Array.from({ length: p.largeur ?? 1 }, (_, i) => `${p.x + i},${p.y}`));
      expect(new Set(occupees).size).toBe(occupees.length);
      const rejouee = rejouer(graine, etat.options, etat.historique);
      expect(JSON.stringify(rejouee)).toBe(JSON.stringify(etat));
    }, 120_000);
  }
});

// Règles d'avant le 17/12/2026, que gardent les parties enregistrées avant : plateau de 8 rangées, un actif de pion et
// un actif de bâtiment par tour, pas de mal de l'invocation.
describe('parties jouées au hasard aux règles d\'avant le 17/12/2026 (plateau de 8 rangées)', () => {
  const avant = { rangeesPlateau: 8, actifsPionsParTour: 1, actifsBatimentsParTour: 1, malInvocationEmpereurs: false, malInvocationMoitie: false, rangeesPionsBatiments: 4 };
  for (let graine = 1; graine <= 4; graine++) {
    it(`graine ${graine} : aucune erreur, aucun pion hors du plateau, un actif de chaque par tour, partie rejouable`, () => {
      const { etat, appliquees } = partieAuHasard(graine, 30, graine % 2 === 0, avant);
      expect(appliquees).toBeGreaterThan(30);
      expect(etat.resultat !== null || etat.tour > 30).toBe(true);
      for (const p of etat.pions) {
        expect(p.pv).toBeGreaterThan(0);
        expect(p.y >= 0 && p.y < 8 && p.x >= 0 && p.x + (p.largeur ?? 1) <= 8).toBe(true);
      }
      expect(etat.actifsDuTour.pions).toBeLessThanOrEqual(1);
      expect(etat.actifsDuTour.batiments).toBeLessThanOrEqual(1);
      expect(JSON.stringify(rejouer(graine, etat.options, etat.historique))).toBe(JSON.stringify(etat));
    }, 120_000);
  }
});
