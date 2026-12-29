// Tournoi entre les decks de départ (data/decks-depart.json) : des parties complètes jouées par l'IA de
// src/simulation/partie.ts, avec les règles par défaut (chaque joueur pioche dans son deck).
//   npm run tournoi                          10 parties par affiche (tous les duels et les miroirs), graine 1
//   npm run tournoi -- 30 7                  30 parties par affiche, graine 7
//   npm run tournoi -- 30 7 --rapport        écrit aussi docs/simulations-decks.md
//   npm run tournoi -- 10 1 --deck depart-hera    seulement les affiches de ce deck (après l'avoir modifié) ;
//                                            --deck a,b,c : celles de ces decks contre les autres (pas entre eux)
//   npm run tournoi -- 6 1 --styles          IA agressive pour les decks « agressif », prudente pour les decks « contrôle »
//                                            (selon leur archétype dans data/decks-depart.json), équilibrée sinon
//   npm run tournoi -- 6 1 --sans-limite     parties jouées jusqu'au bout (fatigue), sans limite de 80 tours
//   npm run tournoi -- 6 1 --avec data/decks-essai.json   ajoute les decks de ce fichier (même format) aux decks de départ
//   … --brut fichier.json                    enregistre aussi les parties jouées ;
//   npm run tournoi -- --lire a.json,b.json --rapport   rapport tiré de parties enregistrées (mêmes decks, autres graines),
//                                            pour un gros tournoi joué en plusieurs fois
// Le rapport donne aussi la durée des parties : tours de chaque joueur, actions par tour, et une estimation du temps
// qu'y passeraient des joueurs humains (DUREES).
// Les decks sont d'abord vérifiés par le moteur (taille, exemplaires, ids) : un deck refusé arrête tout.
// Le travail est réparti sur les cœurs de la machine (un processus par lot).

import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { MODELES, NOMS_DECKS } from '../src/moteur/cartes.ts';
import { creerPartie } from '../src/moteur/partie.ts';
import type { Deck, DeckConstruit, IdJoueur } from '../src/moteur/types.ts';
import { jouerPartieIA } from '../src/simulation/partie.ts';
import type { DiagnosticBlocage, StyleIA } from '../src/simulation/partie.ts';

interface DeckDepart { id: string; nom: string; divinite: Deck; empereur?: string; archetype?: string; cartes: { id: string; n: number }[] }
interface Partie {
  a: number; b: number; premier: IdJoueur; vainqueur: IdJoueur | null; tours: number; raison: string; avantage: IdJoueur | null;
  jouees: [string[], string[]]; pv: [number, number]; reserve: [{ po: number; faveurs: number }, { po: number; faveurs: number }];
  graine?: number; blocage?: DiagnosticBlocage; actions: [Record<string, number>, Record<string, number>];
}

const lireDecks = (chemin: string) => (JSON.parse(readFileSync(chemin, 'utf8')) as { decks: DeckDepart[] }).decks;
const argsAvec = process.argv.includes('--avec') ? process.argv[process.argv.indexOf('--avec') + 1]! : null;
const DE_DEPART = lireDecks(fileURLToPath(new URL('../data/decks-depart.json', import.meta.url)));
/** Les decks du tournoi : les decks de départ, puis ceux de --avec. */
const DEPART = [...DE_DEPART, ...(argsAvec ? lireDecks(argsAvec) : [])];

/** Le deck tel que le moteur le reçoit : un id par exemplaire. */
export const construit = (d: DeckDepart): DeckConstruit => ({ divinite: d.divinite, nom: d.nom, ...(d.empereur ? { empereur: d.empereur } : {}), cartes: d.cartes.flatMap((c) => Array<string>(c.n).fill(c.id)) });

const args = process.argv.slice(2);
const nombres = args.filter((a) => /^\d+$/.test(a)).map(Number);
const [parAffiche = 10, graine = 1] = nombres;
const lus = args.includes('--lire') ? args[args.indexOf('--lire') + 1]!.split(',') : [];
const lot = args.includes('--lot') ? args[args.indexOf('--lot') + 1].split('/').map(Number) : null;
const avecStyles = args.includes('--styles');
const sansLimite = args.includes('--sans-limite');
/** Style de l'IA d'un deck : lu dans son archétype (« Souffrance · agressif », « Arbres · contrôle »…). */
const styleDuDeck = (d: DeckDepart): StyleIA => (!avecStyles ? 'equilibre' : /agressif/i.test(d.archetype ?? '') ? 'agressif' : /contr[ôo]le/i.test(d.archetype ?? '') ? 'controle' : 'equilibre');
/** Sans limite : une partie n'est arrêtée que bloquée (decks vides, rien d'éliminé, aucun Empereur blessé pendant 60 tours de joueur). */
const BLOCAGE = 60;
const ARRETEES = sansLimite ? 'bloquées' : 'arrêtées à la limite de tours';
const NOMS_STYLES: Record<StyleIA, string> = { agressif: 'agressive', equilibre: 'équilibrée', controle: 'contrôle' };
const choisis = args.includes('--deck') ? args[args.indexOf('--deck') + 1]!.split(',').map((id) => DEPART.findIndex((d) => d.id === id)) : [];
if (choisis.includes(-1)) throw new Error(`--deck : deck inconnu (${args[args.indexOf('--deck') + 1]})`);
/** L'affiche a contre b est-elle jouée ? Avec --deck : un des decks choisis contre un autre deck, ou son miroir. */
const jouee = (a: number, b: number) => !choisis.length || (choisis.includes(a) !== choisis.includes(b)) || (a === b && choisis.includes(a));

/** Toutes les parties à jouer, dans un ordre fixe : chaque lot en prend une sur n. */
function programme() {
  const liste: { a: number; b: number; premier: IdJoueur; graine: number }[] = [];
  let g = graine * 100000;
  for (let a = 0; a < DEPART.length; a++) for (let b = a; b < DEPART.length; b++) {
    if (!jouee(a, b)) { g += parAffiche; continue; }
    for (let i = 0; i < parAffiche; i++) liste.push({ a, b, premier: (i % 2) as IdJoueur, graine: ++g });
  }
  return liste;
}

function jouerLot(i: number, n: number): Partie[] {
  return programme().filter((_, k) => k % n === i).map((p) => {
    const r = jouerPartieIA({
      graine: p.graine, decks: [construit(DEPART[p.a]!), construit(DEPART[p.b]!)], premier: p.premier,
      ...(avecStyles ? { styles: [styleDuDeck(DEPART[p.a]!), styleDuDeck(DEPART[p.b]!)] as [StyleIA, StyleIA] } : {}), ...(sansLimite ? { toursMax: Infinity, arretBlocage: BLOCAGE } : {}),
    });
    return { a: p.a, b: p.b, premier: r.premier, vainqueur: r.vainqueur, tours: r.tours, raison: r.raison, avantage: r.avantage, jouees: r.jouees, pv: r.pvEmpereur, reserve: r.reserve, actions: r.actions, graine: p.graine, ...(r.blocage ? { blocage: r.blocage } : {}) };
  });
}

// ---------------------------------------------------------------- bilan

const pc = (x: number, t: number) => (t ? `${Math.round((100 * x) / t)} %` : '—');
const moyenne = (l: number[]) => (l.length ? (l.reduce((s, x) => s + x, 0) / l.length).toFixed(1) : '—');

function bilan(parties: Partie[]): string {
  const lignes: string[] = [];
  const noms = DEPART.map((d) => d.nom);
  const tours = (l: Partie[]) => (l.length ? (l.reduce((s, p) => s + p.tours, 0) / l.length / 2).toFixed(1) : '—');
  lignes.push('# Simulations : decks de départ, premier et second joueur', '',
    `Produit par \`npm run tournoi -- ${lus.length ? `--lire ${lus.map((f) => f.split('/').pop()).join(',')}` : `${parAffiche} ${graine}`}${avecStyles ? ' --styles' : ''}${sansLimite ? ' --sans-limite' : ''}${argsAvec ? ` --avec ${argsAvec}` : ''} --rapport\` : ${parties.length} parties complètes jouées par l'IA de \`src/simulation/partie.ts\` entre les decks de départ (\`data/decks-depart.json\`)${argsAvec ? ` et ceux de \`${argsAvec}\` (${DEPART.slice(DE_DEPART.length).map((d) => d.nom).join(', ')})` : ''}, avec les règles du jeu.`,
    '', 'L\'IA ne regarde qu\'un coup en avant, ne bluffe pas et sous-joue les cartes dont l\'intérêt est indirect : ces chiffres comparent les decks entre eux, ils ne remplacent pas des parties entre joueurs.', '',
    ...(avecStyles ? [`Style de l'IA selon l'archétype du deck : ${DEPART.map((d) => `${d.nom} ${NOMS_STYLES[styleDuDeck(d)]}`).join(', ')}.`, ''] : []),
    ...(sansLimite ? [`Parties jouées jusqu'au bout, sans limite de tours : un deck vide fait subir la fatigue. Seule exception, une partie bloquée est arrêtée et comptée nulle : les deux decks vides, aucun pion ni bâtiment éliminé et aucun Empereur blessé pendant ${BLOCAGE} tours de joueur (par exemple un Empereur qui se soigne plus vite que la fatigue, sur un plateau où plus personne n'attaque).`, ''] : []));

  // Decks.
  const affiches = new Set(parties.map((p) => `${p.a}-${p.b}`)).size;
  lignes.push('## Decks', '', `${Math.round(parties.length / (affiches || 1))} parties par affiche ; ${tours(parties)} tours par joueur en moyenne ; ${pc(parties.filter((p) => p.vainqueur === null).length, parties.length)} de parties ${ARRETEES}.`, '',
    `Victoires du deck de la ligne contre celui de la colonne : pourcentage des parties, puis victoires et défaites (le reste : parties ${ARRETEES}). « Aux points » compte les parties arrêtées où ce deck dominait nettement, avec les victoires.`, '',
    `| | ${noms.join(' | ')} | Total | Aux points |`, `| --- | ${noms.map(() => '---').join(' | ')} | --- | --- |`);
  const totaux: { nom: string; g: number; t: number; pts: number }[] = [];
  for (let a = 0; a < DEPART.length; a++) {
    if (choisis.length && !choisis.includes(a)) continue;
    let g = 0, p = 0, t = 0, pts = 0;
    const cases = DEPART.map((_, b) => {
      const l = parties.filter((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));
      if (a === b) return `miroir : ${l.filter((x) => x.vainqueur !== null).length}/${l.length} conclues`;
      const cote = (x: Partie) => (x.a === a ? 0 : 1);
      const gg = l.filter((x) => x.vainqueur !== null && x.vainqueur === cote(x)).length;
      const pp = l.filter((x) => x.vainqueur !== null && x.vainqueur !== cote(x)).length;
      g += gg; p += pp; t += l.length; pts += l.filter((x) => x.avantage === cote(x)).length;
      return `${pc(gg, l.length)} (${gg}-${pp})`;
    });
    totaux.push({ nom: noms[a]!, g, t, pts });
    lignes.push(`| **${noms[a]}** | ${cases.join(' | ')} | **${pc(g, t)}** (${g}-${p}) | ${pc(pts, t)} |`);
  }
  totaux.sort((x, y) => y.g / y.t - x.g / x.t);
  lignes.push('', `Classement (victoires) : ${totaux.map((t) => `${t.nom} ${pc(t.g, t.t)}`).join(', ')}.`, '');

  // Premier et second joueur.
  const ordre = (l: Partie[]) => {
    const premier = l.filter((p) => p.vainqueur === p.premier).length;
    const nuls = l.filter((p) => p.vainqueur === null).length;
    return `${l.length} | ${pc(premier, l.length)} | ${pc(l.length - premier - nuls, l.length)} | ${pc(nuls, l.length)} |`;
  };
  const miroirs = parties.filter((p) => p.a === p.b);
  lignes.push('## Premier et second joueur', '', `| Parties | Nombre | Le premier gagne | Le second gagne | ${sansLimite ? 'Bloquées' : 'Arrêtées à la limite'} |`, '| --- | --- | --- | --- | --- |',
    `| Toutes | ${ordre(parties)}`, `| Miroirs (même deck des deux côtés) | ${ordre(miroirs)}`, '');

  // Fins de partie.
  const conclues = parties.filter((p) => p.vainqueur !== null);
  const raisons = new Map<string, number>();
  for (const p of parties) raisons.set(p.raison, (raisons.get(p.raison) ?? 0) + 1);
  const tranches = [[0, 20], [21, 40], [41, 60], [61, 80], [81, 99999]].map(([a, b]) => parties.filter((p) => p.tours >= a! && p.tours <= b!).length);
  lignes.push('## Fins de partie', '',
    ...[...raisons].sort((a, b) => b[1] - a[1]).map(([r, n]) => `- ${r.replace(/\.$/, '')} : ${n} (${pc(n, parties.length)}).`), '',
    `Durée, en tours de joueur : ${tranches[0]} parties de 20 tours ou moins, ${tranches[1]} de 21 à 40, ${tranches[2]} de 41 à 60, ${tranches[3]} de 61 à 80, ${tranches[4]} ${sansLimite ? `de plus de 80 (la plus longue : ${Math.max(0, ...parties.map((p) => p.tours))} tours)` : 'arrêtées à la limite'}.`, '',
    ...(sansLimite ? [`Parties bloquées (ou arrêtées au garde-fou de 1000 tours), par affiche : ${[...new Map(parties.filter((p) => p.vainqueur === null && p.raison !== 'Partie nulle.').map((p) => [`${noms[p.a]} contre ${noms[p.b]}`, 0])).keys()].map((k) => `${k} (${parties.filter((p) => p.vainqueur === null && p.raison !== 'Partie nulle.' && `${noms[p.a]} contre ${noms[p.b]}` === k).length})`).join(', ') || 'aucune'}.`, ''] : []),
    `Vrai Empereur du vainqueur : ${moyenne(conclues.map((p) => p.pv[p.vainqueur!]))} PV restants en moyenne (de 3 à 10 au départ selon l'Empereur). Parties arrêtées : ${moyenne(parties.filter((p) => p.vainqueur === null).flatMap((p) => p.pv))} PV en moyenne, ${Math.max(0, ...parties.filter((p) => p.vainqueur === null).flatMap((p) => p.pv))} au plus haut.`, '',
    `Ressources non dépensées à la fin, par joueur : ${moyenne(parties.flatMap((p) => p.reserve.map((r) => r.po)))} PO et ${moyenne(parties.flatMap((p) => p.reserve.map((r) => r.faveurs)))} faveurs en moyenne.`, '');

  // Parties sans fin : ce qui s'est passé pendant leurs derniers tours.
  const sansFin = parties.filter((p) => p.blocage);
  if (sansFin.length) {
    const liste = (r: Record<string, number>) => Object.entries(r).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${v}`).join(', ') || 'rien';
    const somme = (l: number[]) => l.reduce((x, y) => x + y, 0);
    lignes.push('## Parties sans fin', '', `${sansFin.length} parties, détaillées sur leurs ${sansFin[0]!.blocage!.tours} derniers tours de joueur. Pour chaque joueur : son Empereur et les PV de ses Empereurs (vrai d'abord) au début et à la fin de ces tours ; les PV qu'ils ont regagnés, par carte ou capacité, et les dégâts qu'ils ont subis, par raison ; ses attaques ; ses pions à la fin (qui peuvent attaquer, immobiles, à portée d'un Empereur adverse au prochain tour).`, '');
    for (const p of sansFin) {
      const d = p.blocage!;
      lignes.push(`### ${noms[p.a]} contre ${noms[p.b]} (graine ${p.graine}, ${p.raison}, tour ${p.tours})`, '');
      for (const j of [0, 1] as const) {
        const x = d.joueurs[j];
        lignes.push(`- ${noms[j === 0 ? p.a : p.b]} (${x.empereur}) : PV ${x.pvDebut.join(' et ')} → ${x.pvFin.join(' et ')} ; regagnés : ${liste(x.gains)} ; subis : ${liste(x.pertes)} ; ${x.attaques} attaques, dont ${x.attaquesEmpereurs} sur un Empereur et ${x.attaquesBatiments} sur un bâtiment ; ${x.elimines} pions adverses éliminés, ${x.perdus} perdus ; ${x.pions} pions, dont ${x.pionsOffensifs} qui attaquent, ${x.pionsImmobiles} immobiles, ${x.menacesEmpereurs} Empereur(s) adverse(s) à portée ; main ${x.main}, ${x.po} PO, ${x.faveurs} faveurs.`);
      }
      const intacts = ([0, 1] as const).filter((j) => somme(d.joueurs[j].pvFin) >= somme(d.joueurs[j].pvDebut)).map((j) => noms[j === 0 ? p.a : p.b]);
      lignes.push(`- Plateau : ${d.casesLibres} cases libres. Empereurs qui n'ont rien perdu : ${intacts.join(' et ') || 'aucun'}.`, '');
    }
  }

  lignes.push(...duree(parties));

  // Cartes : taux de victoire du joueur qui a joué la carte.
  const cartes = new Map<string, { n: number; g: number }>();
  for (const p of conclues) for (const j of [0, 1] as const) for (const id of new Set(p.jouees[j])) {
    const c = cartes.get(id) ?? { n: 0, g: 0 };
    c.n++; if (p.vainqueur === j) c.g++;
    cartes.set(id, c);
  }
  const seuil = Math.max(8, Math.round(parties.length / 40));
  const classees = [...cartes].filter(([, c]) => c.n >= seuil).map(([id, c]) => ({ id, ...c, taux: c.g / c.n })).sort((a, b) => b.taux - a.taux);
  const ligne = (c: (typeof classees)[number]) => {
    const m = MODELES.get(c.id)!;
    return `| ${m.nom} | ${m.deck === 'universelles' ? 'Universelles' : NOMS_DECKS[m.deck as Deck]} | ${m.rarete} ${m.categorie.toLowerCase()} | ${c.n} | ${Math.round(100 * c.taux)} % |`;
  };
  const entete = ['| Carte | Divinité | Nature | Parties | Victoires |', '| --- | --- | --- | --- | --- |'];
  lignes.push('## Cartes', '', `Taux de victoire du joueur qui a joué la carte au moins une fois dans la partie (parties ${ARRETEES} exclues ; cartes jouées dans ${seuil} parties ou plus : ${classees.length} sur ${cartes.size} jouées). Une carte chère est jouée tard, donc plus souvent par le joueur qui a tenu : à lire avec prudence.`, '',
    '### Les 15 plus hautes', '', ...entete, ...classees.slice(0, 15).map(ligne), '', '### Les 15 plus basses', '', ...entete, ...classees.slice(-15).reverse().map(ligne), '');
  const dansLesDecks = new Set(DEPART.flatMap((d) => d.cartes.map((c) => c.id)));
  const jamais = [...dansLesDecks].filter((id) => !cartes.has(id)).map((id) => MODELES.get(id)?.nom ?? id);
  lignes.push(`Cartes des decks de départ jamais jouées par l'IA dans une partie décidée (${jamais.length}) : ${jamais.join(', ') || 'aucune'}.`, '');
  return lignes.join('\n');
}

// ---------------------------------------------------------------- durée des parties

/**
 * Temps qu'un joueur humain passerait, en secondes : par tour (lire le plateau, préparer le tour, le finir) et par action
 * (jouer une carte et choisir sa case, déplacer, attaquer, utiliser un actif, répondre à un choix, améliorer un bâtiment,
 * garder une carte de Voyance ou défausser), pour trois profils. Ce sont des hypothèses, pas des mesures : à corriger avec
 * les parties des testeurs. La mise en place (placer ses Empereurs, mulligan) se fait en même temps chez les deux joueurs.
 */
export const DUREES = {
  rapide: { nom: 'joueur rapide (habitué du jeu)', tour: 10, jouer_carte: 8, deplacer: 3, attaquer: 4, activer: 5, choisir: 3, ameliorer: 2, autre: 3, miseEnPlace: 45 },
  moyen: { nom: 'joueur moyen', tour: 15, jouer_carte: 12, deplacer: 4, attaquer: 5, activer: 8, choisir: 5, ameliorer: 3, autre: 4, miseEnPlace: 60 },
  reflechi: { nom: 'joueur réfléchi (découvre ses cartes)', tour: 25, jouer_carte: 20, deplacer: 6, attaquer: 8, activer: 12, choisir: 8, ameliorer: 4, autre: 6, miseEnPlace: 90 },
} as const;
type Profil = (typeof DUREES)[keyof typeof DUREES];
/** Actions qui coûtent du temps (la pioche est automatique, la fin du tour est comptée dans le temps du tour). */
const TYPES = ['jouer_carte', 'deplacer', 'attaquer', 'activer', 'choisir', 'ameliorer'] as const;
const AUTRES = ['garder_carte', 'defausser', 'choisir_production'];
const toursDe = (p: Partie, j: IdJoueur) => (j === p.premier ? Math.ceil(p.tours / 2) : Math.floor(p.tours / 2));
/** Secondes passées par le joueur j dans la partie p. */
function secondes(p: Partie, j: IdJoueur, d: Profil): number {
  const a = p.actions[j];
  return toursDe(p, j) * d.tour + TYPES.reduce((s, t) => s + (a[t] ?? 0) * d[t], 0) + AUTRES.reduce((s, t) => s + (a[t] ?? 0) * d.autre, 0);
}
/** Minutes de la partie entière : la mise en place, puis les tours des deux joueurs l'un après l'autre. */
const minutes = (p: Partie, d: Profil) => (d.miseEnPlace + secondes(p, 0, d) + secondes(p, 1, d)) / 60;
const med = (l: number[]) => { const t = [...l].sort((x, y) => x - y); return t.length ? t[Math.floor(t.length / 2)]! : 0; };

function duree(parties: Partie[]): string[] {
  const noms = DEPART.map((d) => d.nom);
  const conclues = parties.filter((p) => p.vainqueur !== null);
  const f1 = (x: number) => x.toFixed(1).replace('.', ',');
  const mn = (x: number) => `${Math.round(x)} min`;
  const parTour = (l: Partie[], j: (p: Partie) => IdJoueur[], t: string) => {
    let n = 0, k = 0;
    for (const p of l) for (const q of j(p)) { n += t === 'autre' ? AUTRES.reduce((s, x) => s + (p.actions[q][x] ?? 0), 0) : (p.actions[q][t] ?? 0); k += toursDe(p, q); }
    return k ? n / k : 0;
  };
  const deux = (p: Partie): IdJoueur[] => [0, 1];
  const l: string[] = ['## Durée des parties', '',
    `Parties décidées (${conclues.length}) : ${f1(conclues.reduce((s, p) => s + p.tours, 0) / conclues.length / 2)} tours par joueur en moyenne, ${f1(med(conclues.map((p) => p.tours)) / 2)} en médiane (tour affiché à l'écran : un tour quand les deux joueurs ont joué).`, '',
    `Actions par tour de joueur, en moyenne : ${[...TYPES, 'autre'].map((t) => `${({ jouer_carte: 'cartes jouées', deplacer: 'déplacements', attaquer: 'attaques', activer: 'actifs', choisir: 'choix', ameliorer: 'améliorations', autre: 'Voyance et défausses' } as Record<string, string>)[t]} ${f1(parTour(conclues, deux, t))}`).join(', ')}. L'IA joue tout ce qu'elle peut ; un joueur humain fait sans doute un peu moins d'actions par tour.`, '',
    `Temps estimé d'une partie (hypothèses de \`DUREES\` dans \`outils/tournoi.ts\`, en secondes : ${Object.values(DUREES).map((d) => `${d.nom} ${d.tour} par tour, ${d.jouer_carte} par carte jouée, ${d.deplacer} par déplacement, ${d.attaquer} par attaque, ${d.activer} par actif, ${d.choisir} par choix, ${d.miseEnPlace} de mise en place`).join(' ; ')}). Le temps de l'adversaire compte : la partie dure la somme des tours des deux joueurs. Les animations du tour adverse ne sont pas comptées.`, '',
    '| Profil | Moyenne | Médiane | 1 partie sur 4 dure moins de | 1 partie sur 4 dure plus de |', '| --- | --- | --- | --- | --- |'];
  for (const d of Object.values(DUREES)) {
    const t = conclues.map((p) => minutes(p, d)).sort((x, y) => x - y);
    l.push(`| ${d.nom} | ${mn(t.reduce((s, x) => s + x, 0) / t.length)} | ${mn(med(t))} | ${mn(t[Math.floor(t.length / 4)]!)} | ${mn(t[Math.floor((3 * t.length) / 4)]!)} |`);
  }
  l.push('', 'Par deck (ses parties décidées, miroirs compris) : tours de ce joueur, actions de ce deck par tour, secondes par tour d\'un joueur moyen, temps de la partie entière pour chaque profil.', '',
    '| Deck | Parties | Tours par joueur | En victoire | En défaite | Cartes par tour | Déplacements | Attaques | Actifs | Secondes par tour (moyen) | Partie : rapide | Moyen | Réfléchi |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  const lignes = DEPART.map((_, i) => {
    const l2 = conclues.filter((p) => p.a === i || p.b === i);
    const cotes = (p: Partie): IdJoueur[] => (p.a === p.b ? [0, 1] : [p.a === i ? 0 : 1]);
    const tj = (pp: Partie[]) => (pp.length ? f1(pp.reduce((s, p) => s + p.tours, 0) / pp.length / 2) : '—');
    const gagnees = l2.filter((p) => cotes(p).includes(p.vainqueur!)), perdues = l2.filter((p) => !cotes(p).includes(p.vainqueur!) || p.a === p.b);
    let sec = 0, k = 0;
    for (const p of l2) for (const q of cotes(p)) { sec += secondes(p, q, DUREES.moyen); k += toursDe(p, q); }
    const tps = (d: Profil) => mn(l2.reduce((s, p) => s + minutes(p, d), 0) / (l2.length || 1));
    return { tri: l2.reduce((s, p) => s + minutes(p, DUREES.moyen), 0) / (l2.length || 1),
      texte: `| ${noms[i]} | ${l2.length} | ${tj(l2)} | ${tj(gagnees)} | ${tj(perdues)} | ${f1(parTour(l2, cotes, 'jouer_carte'))} | ${f1(parTour(l2, cotes, 'deplacer'))} | ${f1(parTour(l2, cotes, 'attaquer'))} | ${f1(parTour(l2, cotes, 'activer'))} | ${k ? Math.round(sec / k) : '—'} | ${tps(DUREES.rapide)} | ${tps(DUREES.moyen)} | ${tps(DUREES.reflechi)} |` };
  });
  l.push(...lignes.sort((x, y) => x.tri - y.tri).map((x) => x.texte), '');
  return l;
}

// ---------------------------------------------------------------- lancement

if (lot) {
  process.stdout.write(JSON.stringify(jouerLot(lot[0]!, lot[1]!)));
} else if (lus.length) {
  const parties = lus.flatMap((f) => JSON.parse(readFileSync(f, 'utf8')) as Partie[]);
  const texte = bilan(parties);
  console.log(texte);
  if (args.includes('--rapport')) writeFileSync(new URL('../docs/simulations-decks.md', import.meta.url), texte);
} else {
  // Vérification par le moteur : il refuse un deck mal construit.
  for (const d of DEPART) {
    creerPartie({ graine: 1, options: { decksConstruits: [construit(d), construit(d)] } });
    const compte = (cat: string) => d.cartes.filter((c) => MODELES.get(c.id)?.categorie === cat).reduce((s, c) => s + c.n, 0);
    console.error(`${d.nom} (${d.id}) : ${d.cartes.reduce((s, c) => s + c.n, 0)} cartes, ${compte('Pion')} pions, ${compte('Sort')} sorts, ${compte('Bâtiment')} bâtiments.`);
  }
  if (parAffiche === 0) process.exit(0);
  const n = Math.max(1, Math.min(availableParallelism(), 8));
  const debut = Date.now();
  console.error(`${programme().length} parties sur ${n} processus…`);
  if (avecStyles) console.error(`Styles : ${DEPART.map((d) => `${d.nom} ${NOMS_STYLES[styleDuDeck(d)]}`).join(', ')}.`);
  const lots = await Promise.all(Array.from({ length: n }, (_, i) => new Promise<Partie[]>((ok, ko) => {
    const enfant = spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), ...nombres.map(String), ...(choisis.length ? ['--deck', args[args.indexOf('--deck') + 1]!] : []), ...(avecStyles ? ['--styles'] : []), ...(sansLimite ? ['--sans-limite'] : []), ...(argsAvec ? ['--avec', argsAvec] : []), '--lot', `${i}/${n}`], { stdio: ['ignore', 'pipe', 'inherit'] });
    let sortie = '';
    enfant.stdout.setEncoding('utf8'); // un accent coupé entre deux morceaux serait abîmé
    enfant.stdout.on('data', (d) => { sortie += d; });
    enfant.on('close', (code) => (code === 0 ? ok(JSON.parse(sortie)) : ko(new Error(`lot ${i} : code ${code}`))));
  })));
  const parties = lots.flat();
  const texte = bilan(parties);
  console.log(texte);
  console.error(`${parties.length} parties en ${Math.round((Date.now() - debut) / 1000)} s.`);
  if (args.includes('--brut')) writeFileSync(args[args.indexOf('--brut') + 1]!, JSON.stringify(parties));
  if (args.includes('--rapport')) writeFileSync(new URL('../docs/simulations-decks.md', import.meta.url), texte);
}
