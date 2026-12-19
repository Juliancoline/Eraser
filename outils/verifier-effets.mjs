#!/usr/bin/env node
// Vérifie les traductions de data/effets/ par rapport au catalogue et à l'export des cartes.
//
//   node outils/verifier-effets.mjs               vérifier (code de sortie 1 en cas d'erreur)
//   node outils/verifier-effets.mjs --rapport     vérifier et écrire docs/relecture-effets.md
//   node outils/verifier-effets.mjs --empreintes  enregistrer l'empreinte du texte actuel de chaque carte traduite

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const lire = (chemin) => JSON.parse(readFileSync(join(racine, chemin), 'utf8'));
const args = new Set(process.argv.slice(2));

// Fichiers de cartes : les 4 decks, les universelles, les cartes Récompense (obtenues par une quête) et les Empereurs
// (une carte par deck construit, qui donne ses statistiques et ses capacités aux deux Empereurs du joueur).
const DECKS = ['khim-tay', 'hera', 'filitus', 'renanda', 'universelles', 'recompenses', 'empereurs', 'jetons'];
const catalogue = lire('data/effets/catalogue.json');
const jetons = new Set(lire('data/cartes/jetons.json').map((j) => j.id));
const SELECTEURS = new Set(['et', 'cible', 'a', 'b', 'de', 'vers', 'source', 'cases', 'ou', 'destination', 'quoi']);
const EMPLACEMENTS = new Set(['ou', 'destination']);
const CHAMPS_COUT = new Set(catalogue.champs_cout ?? ['dollars', 'faveurs', 'faveurs_x', 'effets']);
const CHAMPS_CAPACITE = new Set(catalogue.champs_capacite ?? ['declencheur', 'effets', 'cout', 'condition', 'limite_par_tour', 'optionnel', 'note']);
const CHAMPS_CARTE = new Set(['statut', 'empreinte', 'mots_cles', 'capacites', 'question', 'reponse']);
const STATUTS = new Set(['traduite', 'a_relire', 'effet_special']);
const DECKS_FAVEURS = new Set(['khim_tay', 'hera', 'filitus', 'renanda']);

const empreinte = (texte) => createHash('sha256').update(texte ?? '').digest('hex').slice(0, 8);

const erreurs = [];
const avertissements = [];
const cartes = new Map();
const traductions = new Map();

function verifierValeur(v, ou) {
  if (typeof v === 'number' || typeof v === 'boolean') return;
  if (typeof v === 'string') return; // textes contrôlés par la brique (direction, mode…)
  if (Array.isArray(v)) return;
  if (v && typeof v === 'object' && 'compteur' in v) {
    if (!catalogue.compteurs.includes(v.compteur)) erreurs.push(`${ou} : compteur inconnu « ${v.compteur} »`);
    for (const k of Object.keys(v)) if (!['compteur', 'facteur', 'max', 'plus', 'jeton'].includes(k)) erreurs.push(`${ou} : champ de compteur inconnu « ${k} »`);
  } else if (v && typeof v === 'object' && 'hasard' in v) {
    // Valeur tirée au hasard : {"hasard": [min, max]}, deux entiers, min ≤ max.
    const h = v.hasard;
    if (Object.keys(v).length !== 1 || !Array.isArray(h) || h.length !== 2 || !h.every(Number.isInteger) || h[0] > h[1]) {
      erreurs.push(`${ou} : valeur au hasard invalide (attendu {"hasard": [min, max]})`);
    }
  }
}

function verifierSelecteur(s, ou) {
  if (typeof s === 'string') return; // raccourci autorisé : "soi"
  if (!s || typeof s !== 'object') return erreurs.push(`${ou} : sélecteur invalide`);
  const sel = catalogue.selecteur;
  for (const [k, v] of Object.entries(s)) {
    if (!sel.champs.includes(k)) erreurs.push(`${ou} : champ de sélecteur inconnu « ${k} »`);
    else if (['qui', 'objet', 'camp', 'zone'].includes(k) && !sel[k].includes(v)) erreurs.push(`${ou} : ${k} « ${v} » inconnu`);
    else if (k === 'filtre') for (const f of Object.keys(v)) if (!sel.filtres.includes(f)) erreurs.push(`${ou} : filtre inconnu « ${f} »`);
    else if (k === 'adjacente_a') verifierSelecteur(v, `${ou} › adjacente_a`);
  }
  if (s.filtre?.jeton && !jetons.has(s.filtre.jeton)) erreurs.push(`${ou} : jeton inconnu « ${s.filtre.jeton} »`);
}

function verifierDuree(d, ou) {
  if (typeof d === 'string') { if (!catalogue.durees.includes(d)) erreurs.push(`${ou} : durée inconnue « ${d} »`); return; }
  if (!d || typeof d !== 'object' || !Object.keys(d).every((k) => ['tours', 'tours_adverses'].includes(k))) erreurs.push(`${ou} : durée invalide`);
}

function verifierEffets(liste, ou, specials) {
  if (!Array.isArray(liste) || liste.length === 0) return erreurs.push(`${ou} : « effets » doit être une liste non vide`);
  liste.forEach((e, i) => verifierBrique(e, `${ou} › effet ${i + 1}`, specials));
}

function verifierBrique(e, ou, specials) {
  const def = catalogue.briques[e?.brique];
  if (!def) return erreurs.push(`${ou} : brique inconnue « ${e?.brique} »`);
  ou = `${ou} (${e.brique})`;
  for (const r of def.requis) if (!(r in e)) erreurs.push(`${ou} : paramètre requis manquant « ${r} »`);
  for (const [k, v] of Object.entries(e)) {
    if (k === 'brique') continue;
    if (!def.requis.includes(k) && !def.options.includes(k)) { erreurs.push(`${ou} : paramètre inconnu « ${k} »`); continue; }
    if (SELECTEURS.has(k) && v && typeof v === 'object' && !Array.isArray(v) && !('compteur' in v)) verifierSelecteur(v, `${ou} › ${k}`);
    else if (EMPLACEMENTS.has(k) && !catalogue.emplacements.includes(v)) erreurs.push(`${ou} : emplacement inconnu « ${v} »`);
    else if (k === 'quoi' && Array.isArray(v)) {
      // Liste de cartes de pions à invoquer (La compagnie de la Rose Ardente).
      for (const id of v) if (cartes.get(id)?.categorie !== 'Pion') erreurs.push(`${ou} : « quoi » cite « ${id} », qui n'est pas une carte de pion`);
    }
    else if (k === 'quoi' && v !== 'soi' && !jetons.has(v)) erreurs.push(`${ou} : « quoi » doit être un jeton, « soi », une liste de cartes de pions ou un sélecteur`);
    else if (k === 'cartes' && typeof v === 'string' && !catalogue.cartes_visees.includes(v)) erreurs.push(`${ou} : cartes visées inconnues « ${v} »`);
    else if (k === 'zone_autour') {
      if (!['adjacent', 'adjacent_8'].includes(v?.zone)) erreurs.push(`${ou} : zone_autour.zone doit être adjacent ou adjacent_8`);
      if (v?.condition) verifierCondition(v.condition, ou);
    }
    else if (k === 'duree') verifierDuree(v, ou);
    else if (k === 'mot_cle' && !catalogue.mots_cles.includes(v)) erreurs.push(`${ou} : mot-clé inconnu « ${v} »`);
    else if (k === 'sauf_decks') { if (!Array.isArray(v) || !v.every((d) => DECKS_FAVEURS.has(d))) erreurs.push(`${ou} : sauf_decks doit être une liste de decks`); }
    else if (k === 'si_deja') verifierEffets(v, `${ou} › si_deja`, specials);
    else if (k === 'capacite') verifierCapacite(v, `${ou} › capacite`, specials);
    else if (k === 'resultats') {
      if (typeof v !== 'object') erreurs.push(`${ou} : resultats invalide`);
      else for (const [face, eff] of Object.entries(v)) verifierEffets(eff, `${ou} › face ${face}`, specials);
    } else if (k === 'options' && e.brique === 'au_choix') {
      if (!Array.isArray(v) || !v.length) erreurs.push(`${ou} : options doit être une liste non vide`);
      else v.forEach((o, i) => { if (typeof o?.libelle !== 'string') erreurs.push(`${ou} › option ${i + 1} : libelle manquant`); verifierEffets(o?.effets, `${ou} › option ${i + 1}`, specials); });
    } else if (k === 'effets' && e.brique === 'seuil_pv') verifierEffets(v, `${ou} › effets`, specials);
    else if (k === 'condition') verifierCondition(v, ou);
    else verifierValeur(v, `${ou} › ${k}`);
  }
  if (e.brique === 'special') specials.push(e);
}

function verifierCondition(c, ou) {
  for (const k of Object.keys(c ?? {})) if (!catalogue.conditions.includes(k)) erreurs.push(`${ou} : condition inconnue « ${k} »`);
}

function verifierCapacite(cap, ou, specials) {
  for (const k of Object.keys(cap)) if (!CHAMPS_CAPACITE.has(k)) erreurs.push(`${ou} : champ de capacité inconnu « ${k} »`);
  if (!(cap.declencheur in catalogue.declencheurs)) erreurs.push(`${ou} : déclencheur inconnu « ${cap.declencheur} »`);
  if (cap.utilisations_par_tour !== undefined) {
    if (cap.declencheur !== 'actif') erreurs.push(`${ou} : utilisations_par_tour ne vaut que pour un actif`);
    if (!Number.isInteger(cap.utilisations_par_tour) || cap.utilisations_par_tour < 1) erreurs.push(`${ou} : utilisations_par_tour doit être un entier d'au moins 1`);
  }
  if (cap.cout) {
    for (const [k, v] of Object.entries(cap.cout)) {
      if (!CHAMPS_COUT.has(k)) erreurs.push(`${ou} › coût : champ inconnu « ${k} »`);
      if (k === 'faveurs') for (const d of Object.keys(v)) if (!DECKS_FAVEURS.has(d)) erreurs.push(`${ou} › coût : deck inconnu « ${d} »`);
      if ((k === 'x_min' || k === 'x_max') && (!cap.cout.faveurs_x || !Number.isInteger(v) || v < 0)) erreurs.push(`${ou} › coût : ${k} demande faveurs_x et un entier positif`);
      if (k === 'effets') verifierEffets(v, `${ou} › coût`, specials);
    }
  }
  if (cap.condition) verifierCondition(cap.condition, ou);
  verifierEffets(cap.effets, ou, specials);
}

// ---------------------------------------------------------------- vérification
for (const deck of DECKS) {
  for (const c of lire(`data/cartes/${deck}.json`)) cartes.set(c.id, { ...c, fichier: deck });
  const chemin = `data/effets/${deck}.json`;
  if (!existsSync(join(racine, chemin))) { erreurs.push(`${chemin} : fichier absent`); continue; }
  for (const [id, t] of Object.entries(lire(chemin))) {
    if (traductions.has(id)) erreurs.push(`${id} : traduite deux fois`);
    traductions.set(id, { ...t, fichier: deck });
  }
}

for (const [id, t] of traductions) {
  const carte = cartes.get(id);
  if (!carte) { erreurs.push(`${id} : aucune carte de ce nom dans l'export`); continue; }
  if (carte.fichier !== t.fichier) erreurs.push(`${id} : traduite dans data/effets/${t.fichier}.json au lieu de ${carte.fichier}.json`);
  for (const k of Object.keys(t)) if (!CHAMPS_CARTE.has(k) && k !== 'fichier') erreurs.push(`${id} : champ inconnu « ${k} »`);
  if (!STATUTS.has(t.statut)) erreurs.push(`${id} : statut inconnu « ${t.statut} »`);
  for (const m of t.mots_cles ?? []) if (!catalogue.mots_cles.includes(m)) erreurs.push(`${id} : mot-clé inconnu « ${m} »`);
  const specials = [];
  (t.capacites ?? []).forEach((cap, i) => verifierCapacite(cap, `${id} › capacité ${i + 1}`, specials));
  if (carte.categorie === 'Sort' && (t.capacites ?? []).some((c) => c.declencheur !== 'jeu' && c.declencheur !== 'defaussee')) erreurs.push(`${id} : un sort n'a que des capacités « jeu » (ou « defaussee »)`);
  if (carte.categorie === 'Empereur' && carte.fichier !== 'empereurs') erreurs.push(`${id} : un Empereur va dans data/cartes/empereurs.json`);
  if (carte.categorie !== 'Sort' && (t.capacites ?? []).some((c) => c.declencheur === 'jeu')) erreurs.push(`${id} : « jeu » est réservé aux sorts`);
  if (specials.length && t.statut !== 'effet_special') erreurs.push(`${id} : contient un effet spécial, le statut doit être « effet_special »`);
  if (!specials.length && t.statut === 'effet_special') erreurs.push(`${id} : statut « effet_special » sans brique special`);
  for (const s of specials) if (s.gestionnaire !== id) erreurs.push(`${id} : le gestionnaire doit s'appeler « ${id} »`);
  if (t.statut === 'a_relire' && !t.question) erreurs.push(`${id} : « a_relire » sans question`);
  if (!(t.mots_cles?.length) && !(t.capacites?.length) && !/^Aucun effet/.test(carte.effet ?? '')) erreurs.push(`${id} : ni mot-clé ni capacité`);
  if (t.empreinte && t.empreinte !== empreinte(carte.effet)) avertissements.push(`${id} : le texte de la carte a changé depuis la traduction, à revoir`);
}
// Un jeton n'a besoin d'une traduction que s'il a un effet écrit (15/12/2026 : Zal'Dry, Tombe) ; ses mots-clés sont dans jetons.json.
for (const [id, c] of cartes) if (!traductions.has(id) && !(c.fichier === 'jetons' && !c.effet)) erreurs.push(`${id} : pas encore traduite`);

// ---------------------------------------------------------------- quêtes
// data/quetes.json : le jeu ignore une quête qu'il ne sait pas suivre ; on le signale ici.
const quetes = existsSync(join(racine, 'data/quetes.json')) ? lire('data/quetes.json') : [];
for (const q of quetes) {
  const ou = `quête « ${q.nom ?? q.id} »`;
  if (!q.id) erreurs.push(`${ou} : sans id`);
  if (!(q.cartes ?? []).length) avertissements.push(`${ou} : aucune carte à jouer, le jeu l'ignore`);
  if (!(q.recompenses ?? []).length) avertissements.push(`${ou} : aucune carte Récompense, le jeu l'ignore`);
  if ((q.condition ?? '').trim()) avertissements.push(`${ou} : condition en texte libre (« ${q.condition.trim()} »), que le jeu ne sait pas vérifier ; il ignore cette quête`);
  if ((q.cartes ?? []).length && !(q.cartes ?? []).some((c) => c.revele !== false)) avertissements.push(`${ou} : aucune carte ne la fait apparaître`);
  for (const c of q.cartes ?? []) {
    const carte = cartes.get(c.id);
    if (!carte) erreurs.push(`${ou} : carte inconnue « ${c.id} »`);
    else if (carte.fichier === 'recompenses') erreurs.push(`${ou} : « ${c.id} » est une carte Récompense, elle ne peut pas être une carte à jouer`);
    else if (carte.fichier === 'empereurs') erreurs.push(`${ou} : « ${c.id} » est un Empereur, il ne se joue pas depuis la main`);
  }
  for (const r of q.recompenses ?? []) {
    if (cartes.get(r.id)?.fichier !== 'recompenses') erreurs.push(`${ou} : « ${r.id} » n'est pas une carte Récompense`);
  }
}

// ---------------------------------------------------------------- empreintes
if (args.has('--empreintes')) {
  for (const deck of DECKS) {
    const chemin = join(racine, `data/effets/${deck}.json`);
    if (!existsSync(chemin)) continue;
    const donnees = JSON.parse(readFileSync(chemin, 'utf8'));
    for (const [id, t] of Object.entries(donnees)) {
      if (!cartes.has(id)) continue;
      const neuf = { statut: t.statut, empreinte: empreinte(cartes.get(id).effet) };
      for (const [k, v] of Object.entries(t)) if (k !== 'statut' && k !== 'empreinte') neuf[k] = v;
      donnees[id] = neuf;
    }
    writeFileSync(chemin, JSON.stringify(donnees, null, 2) + '\n');
  }
  console.log('Empreintes enregistrées.');
}

// ---------------------------------------------------------------- rapport
const NOMS_DECKS = { 'khim-tay': 'Khim Tay', hera: 'Héra', filitus: 'Filitus', renanda: 'Renanda', universelles: 'Universelles', recompenses: 'Récompenses', empereurs: 'Empereurs', jetons: 'Jetons' };
const LIBELLES = { traduite: 'Traduites', a_relire: 'À relire', effet_special: 'Effets spéciaux' };

if (args.has('--rapport')) {
  const lignes = [];
  const L = (s = '') => lignes.push(s);
  const liste = [...cartes.values()];
  L('# Relecture des effets structurés');
  L();
  L('Fichier produit par `node outils/verifier-effets.mjs --rapport` : ne pas le modifier à la main.');
  L();
  L('## Avancement');
  L();
  L('| Deck | Cartes | Traduites | À relire | Effets spéciaux |');
  L('| --- | --- | --- | --- | --- |');
  const total = { n: 0, traduite: 0, a_relire: 0, effet_special: 0 };
  for (const deck of DECKS) {
    const ids = liste.filter((c) => c.fichier === deck).map((c) => c.id);
    const n = (s) => ids.filter((id) => traductions.get(id)?.statut === s).length;
    total.n += ids.length; for (const s of STATUTS) total[s] += n(s);
    L(`| ${NOMS_DECKS[deck]} | ${ids.length} | ${n('traduite')} | ${n('a_relire')} | ${n('effet_special')} |`);
  }
  L(`| **Total** | **${total.n}** | **${total.traduite}** | **${total.a_relire}** | **${total.effet_special}** |`);
  L();
  L(`Erreurs de vérification : ${erreurs.length}. Textes modifiés depuis la traduction : ${avertissements.length}.`);
  L();
  L('## Questions générales');
  L();
  L('Les traductions appliquent la proposition en attendant la réponse, puis la réponse de Julian.');
  L();
  const reponsesGenerales = catalogue.reponses_generales ?? {};
  for (const [k, q] of Object.entries(catalogue.questions_generales)) {
    L(`- **${k}.** ${q}`);
    if (reponsesGenerales[k]) L(`  **Réponse de Julian :** ${reponsesGenerales[k]}`);
  }
  L();
  L('## Cartes à relire');
  L();
  L('Chaque carte est traduite avec l\'interprétation indiquée ; il suffit de la confirmer ou de la corriger. Pour répondre, écrire la réponse sous la question : elle sera reportée dans la traduction (champ `reponse`).');
  const sectionCartes = (filtre, avecReponse) => {
  for (const deck of DECKS) {
    const ids = liste.filter((c) => c.fichier === deck && traductions.get(c.id)?.question && filtre(traductions.get(c.id)));
    if (!ids.length) continue;
    L();
    L(`### ${NOMS_DECKS[deck]}`);
    L();
    for (const c of ids) {
      L(`- **${c.nom}** (${c.rarete}, ${c.categorie}) — « ${c.effet.replace(/\n/g, ' / ')} »  `);
      L(`  ${traductions.get(c.id).question}`);
      if (avecReponse) L(`  **Réponse de Julian :** ${traductions.get(c.id).reponse}`);
    }
  }
  };
  sectionCartes((t) => !t.reponse, false);
  L();
  L('## Réponses de Julian');
  L();
  L('Questions tranchées : la traduction et le moteur suivent la réponse.');
  sectionCartes((t) => !!t.reponse, true);
  L();
  L('## Effets spéciaux');
  L();
  L('Ces capacités auront un gestionnaire dédié dans le moteur, nommé par l\'id de la carte.');
  L();
  for (const deck of DECKS) {
    for (const c of liste.filter((x) => x.fichier === deck && traductions.get(x.id)?.statut === 'effet_special')) {
      const specials = [];
      for (const cap of traductions.get(c.id).capacites ?? []) {
        const parcourir = (eff) => (eff ?? []).forEach((e) => { if (e.brique === 'special') specials.push(e.resume ?? ''); parcourir(e.si_deja); if (e.capacite) parcourir(e.capacite.effets); });
        parcourir(cap.effets); parcourir(cap.cout?.effets);
      }
      L(`- **${c.nom}** (${NOMS_DECKS[deck]}, \`${c.id}\`) : ${specials.join(' ')}`);
    }
  }
  writeFileSync(join(racine, 'docs/relecture-effets.md'), lignes.join('\n') + '\n');
  console.log('Rapport écrit dans docs/relecture-effets.md.');
}

// ---------------------------------------------------------------- bilan
const compte = (s) => [...traductions.values()].filter((t) => t.statut === s).length;
const nRecompenses = [...cartes.values()].filter((c) => c.fichier === 'recompenses').length;
const nEmpereurs = [...cartes.values()].filter((c) => c.fichier === 'empereurs').length;
const nJetons = [...cartes.values()].filter((c) => c.fichier === 'jetons').length;
console.log(`${cartes.size - nRecompenses - nEmpereurs - nJetons} cartes, ${nRecompenses} récompenses, ${nEmpereurs} Empereur${nEmpereurs > 1 ? 's' : ''} et ${nJetons} jetons, ${traductions.size} traduites : ${compte('traduite')} sans ambiguïté, ${compte('a_relire')} à relire, ${compte('effet_special')} avec effet spécial.`);
for (const a of avertissements) console.log(`Avertissement : ${a}`);
for (const e of erreurs) console.log(`Erreur : ${e}`);
process.exit(erreurs.filter((e) => !e.endsWith('pas encore traduite')).length || (args.has('--strict') && erreurs.length) ? 1 : 0);
