import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ErreurAcces, Parties } from '../src/serveur/parties.ts';
import type { Message, Siege } from '../src/serveur/parties.ts';
import { modele } from '../src/moteur/cartes.ts';
import { DECKS_DU_JEU, DECKS_DU_JEU as DECKS_DEPART, deckDepart } from '../src/moteur/decks-depart.ts';
import type { OptionsRegles } from '../src/moteur/types.ts';

function partieADeux(dossier: string | null = null) {
  const parties = new Parties(dossier);
  const a = parties.creer({ premierJoueur: 0 });
  const b = parties.rejoindre(a.code);
  return { parties, a, b };
}

describe('Serveur arbitre', () => {
  it('attribue deux sièges, puis refuse un troisième joueur', () => {
    const { parties, a, b } = partieADeux();
    expect(a.joueur).toBe(0);
    expect(b.joueur).toBe(1);
    expect(a.code).toMatch(/^[A-Z2-9]{6}$/);
    expect(() => parties.rejoindre(a.code)).toThrow(ErreurAcces);
    expect(() => parties.rejoindre('ZZZZZZ')).toThrow(/introuvable/);
  });

  it("attend le second joueur avant d'accepter des actions", () => {
    const parties = new Parties(null);
    const a = parties.creer({ premierJoueur: 0 });
    expect(() => parties.agir(a.code, a.jeton, { type: 'placer_empereurs', joueur: 0, vrai: { x: 0, y: 0 }, faux: { x: 1, y: 0 } })).toThrow(/second joueur/);
  });

  it("déduit le joueur du jeton : impossible de jouer à la place de l'adversaire", () => {
    const { parties, a, b } = partieADeux();
    // B prétend être le joueur 0 : le serveur l'enregistre comme joueur 1, dont ce n'est pas le tour.
    expect(() => parties.agir(a.code, b.jeton, { type: 'placer_empereurs', joueur: 0, vrai: { x: 0, y: 0 }, faux: { x: 1, y: 0 } })).toThrow(/pas votre tour/);
    expect(() => parties.agir(a.code, 'faux-jeton', { type: 'passer', joueur: 0 })).toThrow(/Jeton inconnu/);
    parties.agir(a.code, a.jeton, { type: 'placer_empereurs', joueur: 1, vrai: { x: 0, y: 0 }, faux: { x: 1, y: 0 } });
  });

  it('envoie à chaque abonné sa propre vue, sans les informations cachées', () => {
    const { parties, a, b } = partieADeux();
    const recus: Record<string, Message[]> = { a: [], b: [] };
    parties.abonner(a.code, { joueur: 0, envoyer: (m) => recus.a.push(m) });
    parties.abonner(a.code, { joueur: 1, envoyer: (m) => recus.b.push(m) });
    expect(recus.a[0].initial).toBe(true);
    parties.agir(a.code, a.jeton, { type: 'placer_empereurs', joueur: 0, vrai: { x: 0, y: 0 }, faux: { x: 1, y: 0 } });
    parties.agir(a.code, b.jeton, { type: 'placer_empereurs', joueur: 1, vrai: { x: 0, y: 7 }, faux: { x: 1, y: 7 } });
    const vueA = recus.a.at(-1)!.vue, vueB = recus.b.at(-1)!.vue;
    expect(vueA.main).toHaveLength(7);
    expect(vueB.main).toHaveLength(7);
    expect(JSON.stringify(vueB)).not.toContain(`"${vueA.main[0].uid}"`); // l'identifiant exact (« c8 » est dans « c88 »)
    expect(vueB.pions.filter((p) => p.proprietaire === 0).every((p) => p.empereur === 'inconnu')).toBe(true);
    expect(recus.b.at(-1)!.connectes).toEqual([true, true]);
    parties.agir(a.code, a.jeton, { type: 'mulligan', joueur: 0, cartes: [] });
    parties.agir(a.code, b.jeton, { type: 'mulligan', joueur: 1, cartes: [] });
    // La pioche du premier tour se fait toute seule : son joueur voit la carte, l'autre seulement son dos.
    const garde = (m: Message[]) => m.flatMap((x) => x.evenements).find((e) => e.type === 'carte_gardee') as { joueur: number } | undefined;
    const qui = garde(recus.a)!.joueur;
    expect(garde(qui === 0 ? recus.b : recus.a)).toMatchObject({ carte: { modele: '?' } });
    expect(garde(qui === 0 ? recus.a : recus.b)).not.toMatchObject({ carte: { modele: '?' } });
  });

  it('sauvegarde les parties sur disque et les recharge au redémarrage', () => {
    const dossier = mkdtempSync(join(tmpdir(), 'lqd-'));
    const { parties, a, b } = partieADeux(dossier);
    parties.agir(a.code, a.jeton, { type: 'placer_empereurs', joueur: 0, vrai: { x: 2, y: 0 }, faux: { x: 3, y: 0 } });
    const relancee = new Parties(dossier);
    expect(relancee.nombre).toBe(1);
    expect(relancee.joueurDe(a.code, b.jeton)).toBe(1);
    const recus: Message[] = [];
    relancee.abonner(a.code, { joueur: 1, envoyer: (m) => recus.push(m) });
    expect(recus[0].vue.pions).toHaveLength(2);
    expect(recus[0].evenements.some((e) => e.type === 'empereurs_places')).toBe(true);
  });
});

// ---------------------------------------------------------------- outils des tests qui suivent

/** Code de l'erreur d'accès levée par cet appel (0 s'il ne lève rien). */
function statut(appel: () => unknown): number {
  try { appel(); } catch (err) { if (err instanceof ErreurAcces) return err.statut; throw err; }
  return 0;
}

/**
 * Partie à deux avec trois abonnés (les deux joueurs et un spectateur), mise en place faite : Empereurs placés, mains
 * de départ gardées (decks de départ donnés d'office : Khim Tay au joueur 1, Héra au joueur 2), puis pioche du tour 1
 * du joueur 0. Le joueur 0 peut jouer.
 */
function partieEnCours(options: Partial<OptionsRegles> = {}, dossier: string | null = null) {
  const parties = new Parties(dossier);
  const a = parties.creer({ premierJoueur: 0, ...options });
  const b = parties.rejoindre(a.code);
  const recus: { a: Message[]; b: Message[]; spectateur: Message[] } = { a: [], b: [], spectateur: [] };
  parties.abonner(a.code, { joueur: 0, envoyer: (m) => recus.a.push(m) });
  parties.abonner(a.code, { joueur: 1, envoyer: (m) => recus.b.push(m) });
  parties.abonner(a.code, { joueur: null, envoyer: (m) => recus.spectateur.push(m) });
  const jetons = [a.jeton, b.jeton];
  parties.agir(a.code, a.jeton, { type: 'placer_empereurs', joueur: 0, vrai: { x: 0, y: 0 }, faux: { x: 1, y: 0 } });
  parties.agir(a.code, b.jeton, { type: 'placer_empereurs', joueur: 1, vrai: { x: 0, y: 7 }, faux: { x: 1, y: 7 } });
  for (const j of [0, 1] as const) parties.agir(a.code, jetons[j], { type: 'mulligan', joueur: j, cartes: [] });
  return { parties, a, b, recus, code: a.code };
}

describe('Serveur : dos de la main adverse', () => {
  it('envoie à chacun le dos des deux mains : la divinité de son propre deck, le dos sans couleur pour celui des autres', () => {
    const { recus } = partieEnCours();
    const [a, b, spectateur] = [recus.a.at(-1)!, recus.b.at(-1)!, recus.spectateur.at(-1)!];
    expect(a.vue.joueurs[0].dosMain).toEqual(Array(8).fill(DECKS_DU_JEU[0]!.divinite));
    expect(a.vue.joueurs[1].dosMain).toEqual(Array(7).fill(null));
    expect(b.vue.joueurs[0].dosMain).toEqual(Array(8).fill(null));
    expect(b.vue.joueurs[1].dosMain).toEqual(Array(7).fill(DECKS_DU_JEU[1]!.divinite));
    expect(spectateur.vue.joueurs.map((j) => j.dosMain)).toEqual([Array(8).fill(null), Array(7).fill(null)]);
    for (const m of [a, b, spectateur]) {
      for (const j of [0, 1] as const) expect(m.vue.joueurs[j].dosMain).toHaveLength(m.vue.joueurs[j].tailleMain);
    }
    expect(recus.spectateur.at(-1)!.vue.main).toEqual([]);
    expect(recus.a.at(-1)!.vue.main).toHaveLength(8);
  });

  it("ne laisse passer ni le modèle d'une carte piochée par l'adversaire, ni sa main", () => {
    const { recus } = partieEnCours();
    const main = recus.a.at(-1)!.vue.main;
    for (const m of [...recus.b, ...recus.spectateur]) {
      for (const ev of m.evenements) if (ev.type === 'carte_gardee' && ev.joueur === 0) expect(ev.carte).toEqual({ uid: '?', modele: '?' });
      const texte = JSON.stringify(m);
      for (const c of main) expect(texte).not.toContain(`"${c.uid}"`);
    }
  });
});

describe('Serveur : bilan de la partie', () => {
  /** Joue un Guerrier de Filitus (carte et faveurs du bac à sable), puis lui fait éliminer une Goule posée devant lui. */
  function jouerEtEliminer(p: ReturnType<typeof partieEnCours>) {
    const { parties, a, code, recus } = p;
    parties.agir(code, a.jeton, { type: 'bac_a_sable', joueur: 0, ordre: { op: 'main', modele: 'filitus-guerrier', pour: 0 } });
    const carte = recus.a.at(-1)!.vue.main.find((c) => c.modele === 'filitus-guerrier')!;
    const faveurs = Object.fromEntries(Object.entries(modele('filitus-guerrier').coutFaveurs).map(([deck, n]) => [deck, Number(n)]));
    parties.agir(code, a.jeton, { type: 'bac_a_sable', joueur: 0, ordre: { op: 'ressources', pour: 0, faveurs } });
    parties.agir(code, a.jeton, { type: 'jouer_carte', joueur: 0, carte: carte.uid, case: { x: 5, y: 1 } });
    parties.agir(code, a.jeton, { type: 'bac_a_sable', joueur: 0, ordre: { op: 'poser', modele: 'jeton-goule', pour: 1, case: { x: 5, y: 2 } } });
    const pions = recus.a.at(-1)!.vue.pions;
    const guerrier = pions.find((x) => x.modele === 'filitus-guerrier')!, goule = pions.find((x) => x.modele === 'jeton-goule')!;
    parties.agir(code, a.jeton, { type: 'attaquer', joueur: 0, pion: guerrier.uid, cible: { pion: goule.uid } });
  }

  it('compte les cartes jouées et les pions éliminés, et le donne à chaque abonné', () => {
    const p = partieEnCours({ bacASable: true });
    expect(p.recus.a[0].bilan).toEqual({ pionsElimines: 0, cartesJouees: 0 });
    expect(p.recus.b.at(-1)!.bilan).toEqual({ pionsElimines: 0, cartesJouees: 0 });
    jouerEtEliminer(p);
    for (const m of [p.recus.a.at(-1)!, p.recus.b.at(-1)!, p.recus.spectateur.at(-1)!]) expect(m.bilan).toEqual({ pionsElimines: 1, cartesJouees: 1 });
    // Un nouvel abonné le reçoit dans son message initial.
    const tardif: Message[] = [];
    p.parties.abonner(p.code, { joueur: null, envoyer: (m) => tardif.push(m) });
    expect(tardif[0].initial).toBe(true);
    expect(tardif[0].bilan).toEqual({ pionsElimines: 1, cartesJouees: 1 });
  });

  it('est recalculé quand une action est annulée', () => {
    const p = partieEnCours({ bacASable: true });
    jouerEtEliminer(p);
    p.parties.annuler(p.code, p.b.jeton); // l'attaque
    expect(p.recus.a.at(-1)!.bilan).toEqual({ pionsElimines: 0, cartesJouees: 1 });
    p.parties.annuler(p.code, p.a.jeton); // la Goule posée
    p.parties.annuler(p.code, p.a.jeton); // le Guerrier joué
    expect(p.recus.b.at(-1)!.bilan).toEqual({ pionsElimines: 0, cartesJouees: 0 });
    jouerEtEliminer(p);
    expect(p.recus.spectateur.at(-1)!.bilan).toEqual({ pionsElimines: 1, cartesJouees: 1 });
  });

  it("est recalculé au rechargement d'une partie sauvegardée, même sans bilan dans le fichier", () => {
    const dossier = mkdtempSync(join(tmpdir(), 'lqd-'));
    const p = partieEnCours({ bacASable: true }, dossier);
    jouerEtEliminer(p);
    // Sauvegarde d'avant le bilan : pas de bilan dans le fichier.
    const chemin = join(dossier, `${p.code}.json`);
    const sauvegarde = JSON.parse(readFileSync(chemin, 'utf8'));
    expect(sauvegarde.bilan).toEqual({ pionsElimines: 1, cartesJouees: 1 });
    delete sauvegarde.bilan;
    delete sauvegarde.revanche;
    writeFileSync(chemin, JSON.stringify(sauvegarde));
    const relancee = new Parties(dossier);
    const recus: Message[] = [];
    relancee.abonner(p.code, { joueur: 1, envoyer: (m) => recus.push(m) });
    expect(recus[0].bilan).toEqual({ pionsElimines: 1, cartesJouees: 1 });
    expect(recus[0].revanche).toBeUndefined();
    expect(recus[0].vue.joueurs[0].dosMain).toEqual(Array(8).fill(null));
    // La partie continue : le joueur 0 finit son tour (8 cartes : pas de défausse, la main va jusqu'à 10).
    relancee.agir(p.code, p.a.jeton, { type: 'passer', joueur: 0 });
    expect(recus.at(-1)!.vue).toMatchObject({ phase: 'jeu', joueurActif: 1 });
    expect(recus.at(-1)!.bilan).toEqual({ pionsElimines: 1, cartesJouees: 1 });
  });
});

describe('Serveur : decks des joueurs', () => {
  it("donne un deck de départ à chacun, puis laisse chacun choisir le sien avant le début", () => {
    const { parties, a, b } = partieADeux();
    const recus: Message[] = [];
    parties.abonner(a.code, { joueur: 1, envoyer: (m) => recus.push(m) });
    // Le joueur 2 voit la divinité de son deck, pas celle de l'adversaire (étape 7).
    expect(recus.at(-1)!.vue.options.decksConstruits!.map((d) => d.divinite)).toEqual([null, DECKS_DEPART[1]!.divinite]);
    parties.choisirDeck(a.code, b.jeton, { depart: 'depart-renanda' });
    const vue = recus.at(-1)!.vue;
    expect(vue.options.decksConstruits![1]).toMatchObject({ divinite: 'renanda', nom: deckDepart('depart-renanda').nom });
    expect(vue.options.decksConstruits![1].cartes).toHaveLength(deckDepart('depart-renanda').cartes.length);
    // Le deck adverse : ni ses cartes, ni son nom, ni sa divinité.
    expect(vue.options.decksConstruits![0]).toEqual({ cartes: [], divinite: null, empereur: vue.options.decksConstruits![0].empereur });
    expect(vue.construits.divinites).toEqual([null, 'renanda']);
    // Un deck libre n'est plus accepté (étape 5) ; un deck invalide est refusé.
    expect(statut(() => parties.choisirDeck(a.code, a.jeton, { cartes: Array(4).fill('hera-guerrier'), divinite: 'hera', nom: 'Essai', libre: true }))).toBe(400);
    expect(statut(() => parties.choisirDeck(a.code, a.jeton, { cartes: Array(4).fill('hera-guerrier'), divinite: 'hera' }))).toBe(400);
    expect(statut(() => parties.choisirDeck(a.code, a.jeton, { depart: 'inconnu' }))).toBe(400);
    expect(statut(() => parties.choisirDeck(a.code, 'faux-jeton', { depart: 'depart-hera' }))).toBe(403);
    // Une fois la partie commencée, les decks ne changent plus.
    parties.agir(a.code, a.jeton, { type: 'placer_empereurs', joueur: 0, vrai: { x: 0, y: 0 }, faux: { x: 1, y: 0 } });
    expect(statut(() => parties.choisirDeck(a.code, b.jeton, { depart: 'depart-hera' }))).toBe(400);
  });

  it('prend le deck envoyé à la création et en rejoignant', () => {
    const parties = new Parties(null);
    const a = parties.creer({ premierJoueur: 0 }, { depart: 'depart-filitus' });
    parties.rejoindre(a.code, { depart: 'depart-filitus-renanda' });
    const divinites = ([0, 1] as const).map((j) => {
      const recus: Message[] = [];
      parties.abonner(a.code, { joueur: j, envoyer: (m) => recus.push(m) })();
      return recus[0].vue.construits.divinites[j];
    });
    expect(divinites).toEqual(['filitus', deckDepart('depart-filitus-renanda').divinite]);
    expect(statut(() => parties.creer({}, { depart: 'inconnu' }))).toBe(400);
  });

  it("ignore au démarrage une partie sauvegardée avant le jeu en decks construits", () => {
    const dossier = mkdtempSync(join(tmpdir(), 'lqd-'));
    const { a } = partieADeux(dossier);
    const chemin = join(dossier, `${a.code}.json`);
    const sauvegarde = JSON.parse(readFileSync(chemin, 'utf8'));
    sauvegarde.etat.version = 1;
    writeFileSync(chemin, JSON.stringify(sauvegarde));
    expect(new Parties(dossier).nombre).toBe(0);
  });
});

describe('Serveur : régler les options avant le début', () => {
  it('le créateur change le chrono et le bac à sable ; la partie est recréée avec la même graine et diffusée', () => {
    const dossier = mkdtempSync(join(tmpdir(), 'lqd-'));
    const { parties, a } = partieADeux(dossier);
    const lire = () => JSON.parse(readFileSync(join(dossier, `${a.code}.json`), 'utf8')).etat;
    const avant = lire();
    const recus: Message[][] = [[], [], []];
    ([0, 1, null] as const).forEach((joueur, i) => parties.abonner(a.code, { joueur, envoyer: (m) => recus[i].push(m) }));
    expect(recus[0].at(-1)!.vue.options).toMatchObject({ chronoSecondes: null, bacASable: false });
    const nombres = recus.map((r) => r.length);

    parties.regler(a.code, a.jeton, { chronoSecondes: 60, bacASable: true });
    recus.forEach((r, i) => {
      expect(r.length).toBe(nombres[i] + 1);
      expect(r.at(-1)!.vue.options).toMatchObject({ chronoSecondes: 60, bacASable: true, premierJoueur: 0 });
      expect(r.at(-1)!.vue.nombreActions).toBe(0);
    });
    const apres = lire();
    expect(apres.graine).toBe(avant.graine);
    expect(apres.construits).toEqual(avant.construits);
    expect(apres.options).toEqual({ ...avant.options, chronoSecondes: 60, bacASable: true });

    // Une seule option à la fois : l'autre garde sa valeur ; null retire le chrono.
    parties.regler(a.code, a.jeton, { chronoSecondes: null });
    expect(recus[1].at(-1)!.vue.options).toMatchObject({ chronoSecondes: null, bacASable: true });
    parties.regler(a.code, a.jeton, { chronoSecondes: 600 });
    parties.regler(a.code, a.jeton, { chronoSecondes: 10, bacASable: false });
    expect(recus[2].at(-1)!.vue.options).toMatchObject({ chronoSecondes: 10, bacASable: false });
    // Le bac à sable réglé ainsi vaut pour la partie.
    parties.regler(a.code, a.jeton, { bacASable: true });
    parties.agir(a.code, a.jeton, { type: 'bac_a_sable', joueur: 0, ordre: { op: 'ressources', pour: 0, dollars: 3 } });
    expect(recus[0].at(-1)!.vue.joueurs[0].dollars).toBe(3);
  });

  it("est permis avant l'arrivée du second joueur", () => {
    const parties = new Parties(null);
    const a = parties.creer();
    parties.regler(a.code, a.jeton, { chronoSecondes: 90 });
    const recus: Message[] = [];
    parties.abonner(a.code, { joueur: 0, envoyer: (m) => recus.push(m) });
    expect(recus[0].vue.options.chronoSecondes).toBe(90);
  });

  it('refuse tout autre que le créateur (403)', () => {
    const { parties, a, b } = partieADeux();
    expect(statut(() => parties.regler(a.code, b.jeton, { bacASable: true }))).toBe(403);
    expect(statut(() => parties.regler(a.code, 'faux-jeton', { bacASable: true }))).toBe(403);
    expect(statut(() => parties.regler(a.code, '', { bacASable: true }))).toBe(403);
    expect(() => parties.regler(a.code, b.jeton, { bacASable: true })).toThrow(/créateur/);
    expect(statut(() => parties.regler('ZZZZZZ', a.jeton, { bacASable: true }))).toBe(404);
  });

  it('refuse dès que la première action est jouée (400)', () => {
    const { parties, a } = partieADeux();
    parties.agir(a.code, a.jeton, { type: 'placer_empereurs', joueur: 0, vrai: { x: 0, y: 0 }, faux: { x: 1, y: 0 } });
    expect(statut(() => parties.regler(a.code, a.jeton, { chronoSecondes: 60 }))).toBe(400);
    expect(() => parties.regler(a.code, a.jeton, { chronoSecondes: 60 })).toThrow(/commencé/);
  });

  it('refuse les valeurs invalides et les autres options (400), sans rien changer', () => {
    const { parties, a } = partieADeux();
    const recus: Message[] = [];
    parties.abonner(a.code, { joueur: 1, envoyer: (m) => recus.push(m) });
    const nombre = recus.length;
    const invalides: unknown[] = [
      { chronoSecondes: 9 }, { chronoSecondes: 601 }, { chronoSecondes: 12.5 }, { chronoSecondes: '60' }, { chronoSecondes: Number.NaN },
      { chronoSecondes: true }, { bacASable: 'oui' }, { bacASable: 1 }, { bacASable: null },
      { premierJoueur: 1 }, { chronoSecondes: 60, empereur: { atk: 9, pv: 1, deplacement: '1 H V', portee: '1 H V' } },
      // Une option valide accompagnée d'une invalide : rien n'est appliqué.
      { bacASable: true, chronoSecondes: 5 },
      null, undefined, 'bacASable', [], 12,
    ];
    for (const options of invalides) expect(statut(() => parties.regler(a.code, a.jeton, options)), JSON.stringify(options)).toBe(400);
    expect(recus.length).toBe(nombre);
    parties.regler(a.code, a.jeton, {});
    expect(recus.at(-1)!.vue.options).toMatchObject({ chronoSecondes: null, bacASable: false, premierJoueur: 0 });
  });
});

describe('Serveur : quitter le salon (« Retour »)', () => {
  it("le créateur supprime la partie pas encore commencée : l'autre joueur reçoit fermee, le fichier est effacé", () => {
    const dossier = mkdtempSync(join(tmpdir(), 'quitter-'));
    const compteA = { id: 1, pseudo: 'Alice' }, compteB = { id: 2, pseudo: 'Bob' };
    const parties = new Parties(dossier);
    const a = parties.creer({ premierJoueur: 0 }, undefined, compteA);
    parties.rejoindre(a.code, undefined, compteB);
    const recus: Message[] = [];
    parties.abonner(a.code, { joueur: 1, envoyer: (m) => recus.push(m) });
    expect(parties.miennes(1)).toHaveLength(1);
    expect(existsSync(join(dossier, `${a.code}.json`))).toBe(true);
    parties.quitter(a.code, a.jeton);
    expect(recus.at(-1)!.fermee).toBe(true);
    expect(parties.miennes(1)).toHaveLength(0);
    expect(parties.miennes(2)).toHaveLength(0);
    expect(() => parties.joueurDe(a.code, a.jeton)).toThrow(/introuvable/);
    expect(existsSync(join(dossier, `${a.code}.json`))).toBe(false);
    expect(new Parties(dossier).nombre).toBe(0);
  });

  it("le joueur qui a rejoint libère son siège ; la partie reste au créateur", () => {
    const parties = new Parties(null);
    const a = parties.creer({ premierJoueur: 0 }, undefined, { id: 1, pseudo: 'Alice' });
    const b = parties.rejoindre(a.code, undefined, { id: 2, pseudo: 'Bob' });
    parties.quitter(a.code, b.jeton);
    expect(parties.miennes(2)).toHaveLength(0);
    expect(parties.miennes(1)).toHaveLength(1);
    expect(() => parties.joueurDe(a.code, b.jeton)).toThrow(ErreurAcces);
    expect(parties.rejoindre(a.code, undefined, { id: 3, pseudo: 'Chloé' }).joueur).toBe(1);
  });

  it("le flux encore ouvert de celui qui part ne reçoit plus la vue du siège 1 (ni la main du joueur suivant)", () => {
    const parties = new Parties(null);
    const a = parties.creer({ premierJoueur: 0 }, undefined, { id: 1, pseudo: 'Alice' });
    const b = parties.rejoindre(a.code, undefined, { id: 2, pseudo: 'Bob' });
    const recus: Message[] = [];
    parties.abonner(a.code, { joueur: 1, envoyer: (m) => recus.push(m) });
    expect(recus.at(-1)!.vue.moi).toBe(1);
    parties.quitter(a.code, b.jeton);
    parties.rejoindre(a.code, undefined, { id: 3, pseudo: 'Chloé' });
    expect(recus.at(-1)!.vue.moi).toBeNull();
    expect(recus.at(-1)!.connectes).toEqual([false, false]);
  });

  it('refuse une partie commencée (400) et un jeton inconnu (403)', () => {
    const { parties, a } = partieADeux();
    expect(() => parties.quitter(a.code, 'faux')).toThrow(ErreurAcces);
    parties.agir(a.code, a.jeton, { type: 'placer_empereurs', joueur: 0, vrai: { x: 0, y: 0 }, faux: { x: 1, y: 0 } });
    expect(() => parties.quitter(a.code, a.jeton)).toThrow(/commencé/);
  });
});

describe('Serveur : revanche', () => {
  /** Partie terminée par l'abandon du joueur 0, avec ses trois abonnés. */
  function partieTerminee(options: Partial<OptionsRegles> = {}, dossier: string | null = null) {
    const p = partieEnCours(options, dossier);
    p.parties.agir(p.code, p.a.jeton, { type: 'abandonner', joueur: 0 });
    expect(p.recus.a.at(-1)!.vue.resultat).toMatchObject({ vainqueur: 1 });
    return p;
  }

  it('réunit les deux joueurs dans la même nouvelle partie, aux mêmes options', () => {
    const p = partieTerminee({ chronoSecondes: 45, bacASable: true });
    expect(p.recus.a.at(-1)!.revanche).toBeUndefined();
    const nombres = [p.recus.a.length, p.recus.b.length, p.recus.spectateur.length];

    // Le perdant (ancien siège 0) la demande en premier : nouvelle partie, il y prend le siège 0.
    const ra = p.parties.revanche(p.code, p.a.jeton);
    expect(ra.joueur).toBe(0);
    expect(ra.code).toMatch(/^[A-Z2-9]{6}$/);
    expect(ra.code).not.toBe(p.code);
    expect(ra.jeton).not.toBe(p.a.jeton);
    expect(p.parties.nombre).toBe(2);
    // Les deux joueurs de l'ancienne partie reçoivent le code ; le spectateur, non (il prendrait la place).
    [p.recus.a, p.recus.b, p.recus.spectateur].forEach((r, i) => {
      expect(r.length).toBe(nombres[i] + 1);
      expect(r.at(-1)!.revanche).toBe(i < 2 ? ra.code : undefined);
      expect(r.at(-1)!.code).toBe(p.code);
    });

    // L'autre joueur la rejoint.
    const rb = p.parties.revanche(p.code, p.b.jeton);
    expect(rb).toMatchObject({ code: ra.code, joueur: 1 });
    expect(rb.jeton).not.toBe(ra.jeton);
    expect(p.parties.nombre).toBe(2);
    expect(p.parties.joueurDe(ra.code, ra.jeton)).toBe(0);
    expect(p.parties.joueurDe(ra.code, rb.jeton)).toBe(1);

    // Nouvelle partie : neuve, mêmes options, et elle se joue.
    const nouveaux: Message[] = [];
    p.parties.abonner(ra.code, { joueur: 0, envoyer: (m) => nouveaux.push(m) });
    // Mêmes options, aux règles du jeu du moment (le chrono et le bac à sable du salon sont repris) ; les decks diffèrent
    // seulement en ce que l'ancienne partie, terminée, montre celui de l'adversaire.
    const sansDecks = (o: Message['vue']['options']) => ({ ...o, decksConstruits: null });
    expect(sansDecks(nouveaux[0].vue.options)).toEqual(sansDecks(p.recus.a.at(-1)!.vue.options));
    expect(nouveaux[0].vue.options).toMatchObject({ chronoSecondes: 45, bacASable: true });
    expect(nouveaux[0]).toMatchObject({ sieges: [true, true], bilan: { pionsElimines: 0, cartesJouees: 0 } });
    expect(nouveaux[0].vue.resultat).toBeNull();
    expect(nouveaux[0].vue.nombreActions).toBe(0);
    expect(nouveaux[0].revanche).toBeUndefined();
    p.parties.agir(ra.code, ra.jeton, { type: 'placer_empereurs', joueur: 0, vrai: { x: 0, y: 0 }, faux: { x: 1, y: 0 } });
    expect(nouveaux.at(-1)!.vue.empereursPlaces).toEqual([true, false]);
  });

  it('rend son siège au joueur qui la redemande, sans créer de troisième partie', () => {
    const p = partieTerminee();
    const ra = p.parties.revanche(p.code, p.a.jeton);
    expect(p.parties.revanche(p.code, p.a.jeton)).toEqual(ra);
    const rb = p.parties.revanche(p.code, p.b.jeton);
    expect(p.parties.revanche(p.code, p.b.jeton)).toEqual(rb);
    expect(p.parties.revanche(p.code, p.a.jeton)).toEqual(ra);
    expect(p.parties.nombre).toBe(2);
  });

  it("donne le siège 0 à celui qui la demande en premier, quel que soit son ancien siège", () => {
    const p = partieTerminee();
    const rb = p.parties.revanche(p.code, p.b.jeton);
    const ra = p.parties.revanche(p.code, p.a.jeton);
    expect(rb.joueur).toBe(0);
    expect(ra).toMatchObject({ code: rb.code, joueur: 1 });
    // Chacun garde son deck : l'ancien joueur 2 (Héra) a maintenant le siège 0.
    const divinites = ([0, 1] as const).map((j) => {
      const nouveaux: Message[] = [];
      p.parties.abonner(rb.code, { joueur: j, envoyer: (m) => nouveaux.push(m) })();
      return nouveaux[0].vue.construits.divinites[j];
    });
    expect(divinites).toEqual([DECKS_DEPART[1]!.divinite, DECKS_DEPART[0]!.divinite]);
  });

  it("garde le champ revanche dans les messages suivants, message initial d'un nouvel abonné compris", async () => {
    const dossier = mkdtempSync(join(tmpdir(), 'lqd-'));
    const p = partieTerminee({}, dossier);
    const ra = p.parties.revanche(p.code, p.a.jeton);
    const tardif: Message[] = [];
    const quitter = p.parties.abonner(p.code, { joueur: 1, envoyer: (m) => tardif.push(m) });
    expect(tardif[0]).toMatchObject({ initial: true, revanche: ra.code });
    quitter(); // le départ d'un joueur diffuse la présence : ce message aussi porte le code
    expect(p.recus.b.at(-1)!.revanche).toBe(ra.code);
    // Après un redémarrage du serveur : le code et les sièges sont retrouvés. Une partie terminée n'est plus chargée au
    // démarrage : elle est relue à la demande, avec sa revanche.
    const relancee = new Parties(dossier);
    await relancee.assurer(p.code);
    const recus: Message[] = [];
    relancee.abonner(p.code, { joueur: 1, envoyer: (m) => recus.push(m) });
    expect(recus[0].revanche).toBe(ra.code);
    expect(relancee.revanche(p.code, p.a.jeton)).toEqual(ra);
    const rb: Siege = relancee.revanche(p.code, p.b.jeton);
    expect(rb).toMatchObject({ code: ra.code, joueur: 1 });
    expect(relancee.nombre).toBe(2);
  });

  it("est refusée tant que la partie n'est pas finie (400)", () => {
    const p = partieEnCours();
    expect(statut(() => p.parties.revanche(p.code, p.a.jeton))).toBe(400);
    expect(() => p.parties.revanche(p.code, p.b.jeton)).toThrow(/pas terminée/);
    expect(p.parties.nombre).toBe(1);
    expect(p.recus.a.at(-1)!.revanche).toBeUndefined();
  });

  it('est refusée à un spectateur et à un jeton inconnu (403)', () => {
    const p = partieTerminee();
    expect(statut(() => p.parties.revanche(p.code, null))).toBe(403);
    expect(statut(() => p.parties.revanche(p.code, ''))).toBe(403);
    expect(statut(() => p.parties.revanche(p.code, 'faux-jeton'))).toBe(403);
    expect(statut(() => p.parties.revanche('ZZZZZZ', p.a.jeton))).toBe(404);
    expect(p.parties.nombre).toBe(1);
    expect(p.recus.spectateur.at(-1)!.revanche).toBeUndefined();
  });
});

describe('Serveur : spectateurs', () => {
  it("un spectateur qui se branche ne fait rien renvoyer aux autres ; au-delà de la limite, il est refusé", () => {
    const { parties, a } = partieADeux();
    const recus: Message[] = [];
    parties.abonner(a.code, { joueur: 0, envoyer: (m) => recus.push(m) });
    const n = recus.length;
    for (let i = 0; i < Parties.SPECTATEURS_MAX; i++) parties.abonner(a.code, { joueur: null, envoyer: () => {} });
    expect(recus.length).toBe(n);
    expect(parties.placeSpectateur(a.code)).toBe(false);
  });

  it("la revanche d'une partie entre deux comptes est réservée à l'ancien adversaire", () => {
    const parties = new Parties(null);
    const a = parties.creer({ premierJoueur: 0 }, undefined, { id: 1, pseudo: 'Alice' });
    const b = parties.rejoindre(a.code, undefined, { id: 2, pseudo: 'Bob' });
    parties.agir(a.code, a.jeton, { type: 'abandonner', joueur: 0 });
    const ra = parties.revanche(a.code, a.jeton);
    expect(() => parties.rejoindre(ra.code, undefined, { id: 3, pseudo: 'Chloé' })).toThrow(/réservée/);
    expect(() => parties.rejoindre(ra.code)).toThrow(/réservée/);
    expect(parties.revanche(a.code, b.jeton)).toMatchObject({ code: ra.code, joueur: 1 });
  });
});
