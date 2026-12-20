// Bruitages des attaques, à l'essai dans la maquette (20/12/2026, demande de Julian : « rajoute des bruitages aux
// animations d'attaques pour tester le résultat » ; puis « les bruitages sont horribles, ça fait très arcade, fais
// quelque chose de plus immersif »).
//
// Des sons enregistrés, libres de droits (CC0 : Kenney, Oculus Audio Pack de Meta, SFX Kit, paquets d'OpenGameArt ;
// liste et sources dans sons/SOURCES.md), coupés et ramenés au même niveau (crête à -1 dB, mono, MP3). Chaque son a
// plusieurs prises quand la banque en a, tirées au hasard, et chaque lecture varie un peu de hauteur et de volume, pour
// que deux coups ne sonnent jamais pareil. Tout passe par une réverbération de plein air, sombre (la lande, la nuit),
// un adoucissement des aigus et un compresseur, pour que les coups qui s'empilent ne saturent pas. attaques.ts appelle
// les sons nommés plus bas (B) au moment de chaque temps du geste.

import { contexteAudio } from '../../src/interface/paquet.ts';

let actif = true;
let volume = 0.8;

/** Bruitages allumés ou non, et leur volume (0 à 1). */
export function reglerBruitages(o: { actif?: boolean; volume?: number }): void {
  if (o.actif !== undefined) actif = o.actif;
  if (o.volume !== undefined) volume = o.volume;
  if (chaine) chaine.maitre.gain.value = volume;
}

/** Les prises de chaque son (fichiers sons/<nom>-<n>.mp3, ou sons/<nom>.mp3 pour une prise unique). */
const PRISES: Record<string, number> = {
  fendre: 6, souffle: 6, vent: 2, raclement: 1,
  fer: 3, metal: 3, cloche: 2, enclume: 1, gong: 1, coup: 3, poing: 4, sourd: 3, roc: 3,
  fracas: 1, profond: 1, grondement: 1, boum: 2, tissu: 3, pas: 2, herbe: 3, arc: 1, plante: 2, declic: 1, loquet: 1,
  magie: 2, 'sort-feu': 1, 'sort-terre': 1, 'sort-vent': 1, ombre: 3, sinistre: 2, bourdon: 1, chaines: 1,
  fumee: 1, aspire: 2, insecte: 3, chair: 1, hache: 1, canon: 1,
  explosion: 3, detonation: 2, feu: 1, bois: 2, craque: 3, grince: 1,
  foudre: 2, tonnerre: 1,
};
/** Tous les fichiers de la banque. */
export const FICHIERS_BRUITAGES: string[] =
  Object.entries(PRISES).flatMap(([nom, n]) => (n === 1 ? [nom] : Array.from({ length: n }, (_, i) => `${nom}-${i + 1}`)));
/** Adresse d'un fichier : Vite range les sons à côté de la page construite. */
const adresse = (f: string) => new URL(`./sons/${f}.mp3`, import.meta.url).href;

interface Chaine { a: AudioContext; maitre: GainNode; sec: GainNode; envoi: GainNode }
let chaine: Chaine | null = null;
const tampons = new Map<string, AudioBuffer>();
let chargement: Promise<void> | null = null;

/** Charge et décode tous les sons (une fois). Sans réseau ou sans audio, la maquette reste muette. */
export function prechargerBruitages(): Promise<void> {
  if (chargement) return chargement;
  let a: AudioContext;
  try { a = contexteAudio(); } catch { return (chargement = Promise.resolve()); }
  chargement = Promise.all(FICHIERS_BRUITAGES.map(async (f) => {
    try {
      const r = await fetch(adresse(f));
      if (!r.ok) return;
      tampons.set(f, await a.decodeAudioData(await r.arrayBuffer()));
    } catch { /* ce son manquera */ }
  })).then(() => undefined);
  return chargement;
}

/** La réponse d'un plein air la nuit : quelques échos épars (murets, rochers), puis une queue sombre de 2,4 s. */
function pleinAir(a: AudioContext): AudioBuffer {
  const duree = 2.4, n = Math.floor(a.sampleRate * duree), rep = a.createBuffer(2, n, a.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = rep.getChannelData(c);
    let lisse = 0;
    for (let i = 0; i < n; i++) {
      const t = i / a.sampleRate;
      // un bruit adouci (passe-bas à une pente) : une queue qui ne siffle pas
      lisse += 0.18 * ((Math.random() * 2 - 1) - lisse);
      d[i] = t < 0.025 ? 0 : lisse * Math.exp(-t * (c ? 2.6 : 2.9)) * 2.2;
    }
    for (const [t, g] of [[0.031, 0.5], [0.047, 0.35], [0.071, 0.3], [0.112, 0.22], [0.163, 0.16]]) {
      d[Math.floor((t + (c ? 0.006 : 0)) * a.sampleRate)] += g;
    }
  }
  return rep;
}

/** Le contexte et la chaîne de sortie (créés au premier son), ou null : sons coupés ou navigateur sans audio. */
function sortie(): Chaine | null {
  if (!actif || volume <= 0) return null;
  try {
    const a = contexteAudio();
    if (a.state === 'suspended') void a.resume();
    if (chaine?.a === a) return chaine;
    void prechargerBruitages();
    const compresseur = a.createDynamicsCompressor();
    compresseur.threshold.value = -16;
    compresseur.knee.value = 8;
    compresseur.ratio.value = 6;
    compresseur.attack.value = 0.006;
    compresseur.release.value = 0.25;
    // Les aigus adoucis : des sons proches, mais pas collés à l'oreille.
    const doux = a.createBiquadFilter();
    doux.type = 'highshelf';
    doux.frequency.value = 6500;
    doux.gain.value = -4;
    const maitre = a.createGain();
    maitre.gain.value = volume;
    doux.connect(compresseur).connect(maitre).connect(a.destination);
    const air = a.createConvolver();
    air.buffer = pleinAir(a);
    const sombre = a.createBiquadFilter();
    sombre.type = 'lowpass';
    sombre.frequency.value = 3200;
    const envoi = a.createGain();
    envoi.gain.value = 0.32;
    envoi.connect(sombre).connect(air).connect(doux);
    const sec = a.createGain();
    sec.connect(doux);
    chaine = { a, maitre, sec, envoi };
    return chaine;
  } catch {
    return null;
  }
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const dernier = new Map<string, number>();

/** Une prise de ce son, tirée au hasard sans redonner deux fois de suite la même. */
function prise(nom: string): AudioBuffer | undefined {
  const n = PRISES[nom] ?? 1;
  if (n === 1) return tampons.get(nom);
  let i = Math.floor(Math.random() * n);
  if (i === dernier.get(nom)) i = (i + 1) % n;
  dernier.set(nom, i);
  return tampons.get(`${nom}-${i + 1}`);
}

interface OJouer {
  /** Délai en secondes. */
  d?: number;
  vol?: number;
  /** Vitesse de lecture (1 : telle quelle ; moins : plus grave et plus long). */
  vitesse?: number;
  /** Écart de vitesse tiré au hasard (par défaut ±4 %). */
  alea?: number;
  /** Coupe le son au bout de ce temps (s), avec un fondu. */
  duree?: number;
  /** Monte en fondu pendant ce temps (s). */
  monte?: number;
  /** Passe-bas (Hz) : un son plus lointain, plus étouffé. */
  passeBas?: number;
  /** Part envoyée dans le plein air (1 par défaut). */
  air?: number;
}

/** Joue une prise du son `nom`. */
function jouer(nom: string, o: OJouer = {}): void {
  const c = sortie();
  if (!c) return;
  const tampon = prise(nom);
  if (!tampon) return;
  const { a } = c, t = a.currentTime + (o.d ?? 0);
  const src = a.createBufferSource();
  src.buffer = tampon;
  const alea = o.alea ?? 0.04;
  const vitesse = (o.vitesse ?? 1) * rnd(1 - alea, 1 + alea);
  src.playbackRate.value = vitesse;
  const g = a.createGain();
  const vol = (o.vol ?? 1) * rnd(0.88, 1.06);
  const longueur = tampon.duration / vitesse;
  const fin = o.duree ? Math.min(o.duree, longueur) : longueur;
  if (o.monte) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(o.monte, fin * 0.9));
  } else g.gain.setValueAtTime(vol, t);
  if (o.duree && o.duree < longueur) {
    const fondu = Math.min(0.25, fin * 0.4);
    g.gain.setValueAtTime(vol, t + Math.max(Math.min(o.monte ?? 0, fin * 0.9), fin - fondu));
    g.gain.exponentialRampToValueAtTime(0.0001, t + fin);
  }
  let noeud: AudioNode = src;
  if (o.passeBas) {
    const f = a.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = o.passeBas;
    noeud = noeud.connect(f);
  }
  noeud.connect(g);
  g.connect(c.sec);
  const air = o.air ?? 1;
  if (air > 0) {
    const e = a.createGain();
    e.gain.value = air;
    g.connect(e).connect(c.envoi);
  }
  src.start(t);
  src.stop(t + fin + 0.05);
}

/** Vitesse qui fait durer un son de `longueur` s à peu près `duree` s (bornée, pour ne pas le dénaturer). */
const etirer = (longueur: number, duree: number, min = 0.7, max = 1.5) => Math.min(max, Math.max(min, longueur / Math.max(0.05, duree)));

/** Les sons nommés que jouent les gestes d'attaques.ts. */
export const B = {
  /** L'élan des épiques : l'air aspiré vers le pion. */
  elan(duree: number): void {
    jouer('aspire', { vol: 0.7, vitesse: etirer(0.8, duree, 0.8, 1.3), alea: 0.02 });
    jouer('grondement', { vol: 0.25, duree, monte: duree * 0.8, passeBas: 400 });
  },
  /** Le coup reçu : un choc sourd, puis la matière de la rareté (fer mat, plaque qui sonne, enclume et grondement). */
  impact(n: 0 | 1 | 2, force = 1, secondaire = false): void {
    const f = secondaire ? 0.55 : 1;
    jouer('coup', { vol: 0.75 * force * f });
    jouer('sourd', { vol: 0.6 * force * f, vitesse: 0.9 });
    if (n === 0) jouer('metal', { vol: 0.32 * f, vitesse: 0.92, passeBas: 4500 });
    if (n === 1) {
      jouer('fer', { vol: 0.42 * f });
      if (!secondaire) jouer('cloche', { vol: 0.14, vitesse: 0.8, duree: 0.9, passeBas: 2200, air: 1.6 });
    }
    if (n === 2) {
      jouer('enclume', { vol: 0.42 * f, vitesse: 0.85 });
      if (!secondaire) { jouer('gong', { vol: 0.2, vitesse: 0.7, passeBas: 1800, air: 1.8 }); jouer('profond', { vol: 0.45 * force }); }
    }
  },
  /** Une lame qui fend l'air. `aigu` : un mouvement plus vif. */
  taille(aigu = 1, vol = 1): void { jouer('fendre', { vol: 0.65 * vol, vitesse: 0.88 + 0.12 * aigu }); },
  /** Il arme son coup : le cuir et l'étoffe. */
  armer(): void { jouer('tissu', { vol: 0.45 }); },
  /** La charge : le galop sur la terre, de plus en plus fort. */
  charge(duree: number): void {
    const pas = Math.max(2, Math.round(duree / 0.085));
    for (let i = 0; i < pas; i++) jouer(i % 2 ? 'pas' : 'herbe', { d: i * (duree / pas), vol: 0.25 + 0.45 * (i / pas), vitesse: 0.8, alea: 0.08, air: 0.6 });
    jouer('tissu', { d: duree * 0.3, vol: 0.35 });
  },
  /** Le coup de lance : l'air déchiré, le fer qui racle. */
  lance(): void { jouer('vent', { vol: 0.55, vitesse: 1.1 }); jouer('raclement', { vol: 0.25, vitesse: 1.3, duree: 0.3 }); },
  /** Le Colosse se dresse : l'armure qui bouge, la terre qui gronde. */
  dresser(duree: number): void {
    jouer('tissu', { vol: 0.5, vitesse: 0.75 });
    jouer('grondement', { vol: 0.45, duree: duree + 0.2, monte: duree * 0.7 });
    jouer('craque', { d: duree * 0.4, vol: 0.2, vitesse: 0.7, passeBas: 1500 });
  },
  /** Un coup qui fait trembler le sol, et les gravats qui retombent. */
  sol(force = 1): void {
    jouer('fracas', { vol: 0.55 * force, vitesse: 0.92 });
    jouer('roc', { vol: 0.5 * force });
    jouer('roc', { d: 0.09, vol: 0.28 * force, vitesse: 1.2 });
    jouer('profond', { vol: 0.5 * force });
  },
  /** La corde qui claque. */
  arc(): void { jouer('arc', { vol: 0.7 }); },
  /** Un projectile qui file. `aigu` : petit et rapide ; moins : lourd. */
  sifflement(duree: number, aigu = 1, vol = 1): void {
    jouer(aigu >= 0.9 ? 'souffle' : 'vent', { vol: 0.4 * vol, vitesse: Math.min(1.4, Math.max(0.6, aigu * etirer(0.3, duree, 0.6, 1.4))), duree: duree + 0.1, air: 1.2 });
  },
  /** La flèche qui se plante. */
  plante(): void { jouer('plante', { vol: 0.5, vitesse: 1.15 }); jouer('hache', { vol: 0.3 }); },
  /** Le tireur vise : le mécanisme qu'on arme. */
  viser(duree: number): void { jouer('declic', { vol: 0.4 }); jouer('tissu', { d: duree * 0.3, vol: 0.2 }); jouer('loquet', { d: Math.max(0, duree - 0.12), vol: 0.35 }); },
  /** Le tir tendu : le loquet, la corde lourde, le trait qui déchire l'air. */
  tir(force = 1): void {
    jouer('loquet', { vol: 0.5 });
    jouer('arc', { vol: 0.7 * force, vitesse: 0.85 });
    jouer('vent', { d: 0.03, vol: 0.45 * force, vitesse: 1.25 });
  },
  /** Le mage concentre son sort. */
  magie(duree: number, vol = 1): void { jouer('magie', { vol: 0.5 * vol, duree: duree + 0.5, monte: Math.min(0.3, duree * 0.5) }); },
  /** Un orbe qui part. */
  orbe(duree: number): void { jouer('sort-vent', { vol: 0.35, vitesse: 1.15, duree: duree + 0.2 }); },
  /** Le sort qui éclate sur la cible. */
  runes(): void { jouer('sort-feu', { vol: 0.5, duree: 1.4 }); jouer('sort-terre', { vol: 0.3 }); },
  /** Un nuage de fumée. */
  fumee(vol = 1): void { jouer('fumee', { vol: 0.55 * vol, vitesse: 0.85 }); },
  /** L'assassin surgit : l'air aspiré, l'étoffe. */
  surgir(): void { jouer('aspire', { vol: 0.45, vitesse: 1.3 }); jouer('tissu', { vol: 0.3, vitesse: 1.2 }); },
  /** Il passe à toute allure. */
  passage(duree: number): void { jouer('vent', { vol: 0.5, vitesse: etirer(0.45, duree, 0.8, 1.4) }); jouer('pas', { vol: 0.25, alea: 0.1 }); },
  /** Un coup de poing. */
  poing(): void { jouer('poing', { vol: 0.6, alea: 0.08 }); },
  /** La paume qui souffle. */
  souffle(fort = false): void { jouer('sort-vent', { vol: fort ? 0.65 : 0.45, duree: 1.4 }); if (fort) jouer('boum', { vol: 0.35 }); },
  /** L'occultiste appelle l'ombre. */
  occulte(duree: number): void {
    jouer('ombre', { vol: 0.6, duree: duree + 0.8 });
    jouer('bourdon', { vol: 0.35, duree: duree + 0.6, monte: duree * 0.5, passeBas: 2000 });
    jouer('sinistre', { d: duree, vol: 0.45 });
  },
  /** Une chaîne d'ombre. */
  chaine(duree: number): void { jouer('chaines', { vol: 0.45, duree: duree + 0.3 }); },
  /** Les pattes qui grattent le sol. */
  pattes(duree: number): void {
    const n = Math.max(3, Math.round(duree / 0.05));
    for (let i = 0; i < n; i++) jouer('herbe', { d: i * (duree / n), vol: 0.18, vitesse: 1.7, alea: 0.12, passeBas: 5000, air: 0.4 });
    jouer('insecte', { vol: 0.25, passeBas: 5000 });
  },
  /** La morsure. */
  morsure(): void { jouer('chair', { vol: 0.55, duree: 0.35 }); jouer('hache', { vol: 0.35, vitesse: 0.9 }); },
  /** Le venin qui ronge. */
  venin(duree = 0.6): void { jouer('chair', { d: 0.05, vol: 0.25, vitesse: 0.75, duree, passeBas: 2500 }); },
  /** L'essaim qui fond sur la cible. */
  essaim(duree: number): void {
    for (let i = 0; i < 6; i++) jouer('insecte', { d: rnd(0, duree * 0.7), vol: 0.18, vitesse: rnd(0.75, 1.15), passeBas: 4500 });
  },
  /** Le coup de canon. */
  canon(): void { jouer('canon', { vol: 0.75, alea: 0.03 }); jouer('boum', { vol: 0.3 }); },
  /** L'explosion. */
  explosion(force = 1): void {
    jouer('explosion', { vol: 0.6 * force });
    jouer('detonation', { vol: 0.55 * force });
    jouer('roc', { d: 0.12, vol: 0.22 * force, vitesse: 1.3 });
  },
  /** Le rocher en feu. */
  flammes(duree: number): void { jouer('feu', { vol: 0.4, duree: duree + 0.2 }); },
  /** Le bélier frappe : le bois qui cogne et craque. */
  bois(): void { jouer('bois', { vol: 0.75 }); jouer('craque', { d: 0.04, vol: 0.4 }); jouer('sourd', { vol: 0.5, vitesse: 0.8 }); },
  /** Le bois qui grince sous la tension. */
  grincement(duree: number): void { jouer('grince', { vol: 0.35, duree: duree + 0.2, vitesse: 1.1 }); },
  /** Le bras de l'engin se libère. */
  catapulte(): void { jouer('bois', { vol: 0.5, vitesse: 1.1 }); jouer('craque', { vol: 0.35 }); jouer('vent', { d: 0.04, vol: 0.4, vitesse: 0.7 }); },
  /** La tour se charge : un grondement d'orage. */
  chargeFoudre(duree: number): void {
    jouer('tonnerre', { vol: 0.3, duree: duree + 0.2, monte: duree * 0.8, passeBas: 900 });
    jouer('magie', { vol: 0.2, vitesse: 1.2, duree: duree + 0.1, monte: duree * 0.6 });
  },
  /** L'éclair qui tombe, et le tonnerre qui roule au loin. */
  foudre(force = 1): void {
    jouer('foudre', { vol: 0.6 * force, duree: 1.8 });
    jouer('tonnerre', { d: 0.12, vol: 0.4 * force, passeBas: 2400, air: 1.5 });
  },
};
