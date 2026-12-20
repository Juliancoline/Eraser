// Bruitages des attaques, à l'essai dans la maquette (20/12/2026, demande de Julian : « rajoute des bruitages aux
// animations d'attaques pour tester le résultat »).
//
// Tout est synthétisé dans le navigateur (Web Audio), comme le bruit de mort et l'ouverture des paquets du jeu : aucun
// fichier son. Quelques briques (bruit filtré, oscillateur qui glisse, cloche aux partiels inharmoniques, crépitement),
// passées par une petite salle (réverbération faite d'un bruit qui s'éteint) et un compresseur, pour que les coups qui
// s'empilent ne saturent pas. attaques.ts appelle les sons nommés plus bas au moment de chaque temps du geste.

import { contexteAudio } from '../../src/interface/paquet.ts';

let actif = true;
let volume = 0.8;

/** Bruitages allumés ou non, et leur volume (0 à 1). */
export function reglerBruitages(o: { actif?: boolean; volume?: number }): void {
  if (o.actif !== undefined) actif = o.actif;
  if (o.volume !== undefined) volume = o.volume;
  if (chaine) chaine.maitre.gain.value = volume;
}

interface Chaine { a: AudioContext; maitre: GainNode; sec: GainNode; bruit: AudioBuffer }
let chaine: Chaine | null = null;

/** Le contexte et la chaîne de sortie (créés au premier son), ou null : sons coupés ou navigateur sans audio. */
function sortie(): Chaine | null {
  if (!actif || volume <= 0) return null;
  try {
    const a = contexteAudio();
    if (a.state === 'suspended') void a.resume();
    if (chaine?.a === a) return chaine;
    const compresseur = a.createDynamicsCompressor();
    compresseur.threshold.value = -18;
    compresseur.knee.value = 6;
    compresseur.ratio.value = 12;
    compresseur.attack.value = 0.004;
    compresseur.release.value = 0.18;
    const maitre = a.createGain();
    maitre.gain.value = volume;
    compresseur.connect(maitre).connect(a.destination);
    // La salle : une réponse faite d'un bruit qui s'éteint en 1,6 s, un peu plus long à droite.
    const salle = a.createConvolver();
    const duree = 1.6, rep = a.createBuffer(2, Math.floor(a.sampleRate * duree), a.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = rep.getChannelData(c);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** (c ? 2.6 : 3);
    }
    salle.buffer = rep;
    const envoi = a.createGain();
    envoi.gain.value = 0.22;
    const sec = a.createGain();
    sec.connect(compresseur);
    sec.connect(envoi).connect(salle).connect(compresseur);
    // Un bruit blanc de 2 s, lu à un endroit tiré au hasard à chaque fois.
    const bruit = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
    const b = bruit.getChannelData(0);
    for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1;
    chaine = { a, maitre, sec, bruit };
    return chaine;
  } catch {
    return null;
  }
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** Enveloppe : monte à `vol` en `attaque` s, puis s'éteint jusqu'à `fin` s (temps du contexte). */
function enveloppe(g: GainNode, t: number, vol: number, attaque: number, fin: number): void {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + Math.max(0.002, attaque));
  g.gain.exponentialRampToValueAtTime(0.0001, t + fin);
}

interface OBruit { d?: number; duree: number; type?: BiquadFilterType; f0: number; f1?: number; q?: number; vol: number; attaque?: number }
/** Un bruit filtré, dont le filtre glisse de f0 à f1 (Hz). `d` : délai en secondes. */
function bruit(o: OBruit): void {
  const c = sortie();
  if (!c) return;
  const { a } = c, t = a.currentTime + (o.d ?? 0);
  const src = a.createBufferSource();
  src.buffer = c.bruit;
  const f = a.createBiquadFilter();
  f.type = o.type ?? 'bandpass';
  f.Q.value = o.q ?? 1;
  f.frequency.setValueAtTime(o.f0, t);
  if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + o.duree);
  const g = a.createGain();
  enveloppe(g, t, o.vol, o.attaque ?? 0.004, o.duree);
  src.connect(f).connect(g).connect(c.sec);
  src.start(t, rnd(0, 1.5), o.duree + 0.05);
}

interface OTon { d?: number; duree: number; forme?: OscillatorType; f0: number; f1?: number; vol: number; attaque?: number; passeBas?: number; vibrato?: [number, number] }
/** Un oscillateur dont la hauteur glisse de f0 à f1 (Hz) ; `vibrato` : [vitesse Hz, profondeur Hz]. */
function ton(o: OTon): void {
  const c = sortie();
  if (!c) return;
  const { a } = c, t = a.currentTime + (o.d ?? 0);
  const osc = a.createOscillator();
  osc.type = o.forme ?? 'sine';
  osc.frequency.setValueAtTime(o.f0, t);
  if (o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, t + o.duree);
  if (o.vibrato) {
    const lfo = a.createOscillator(), prof = a.createGain();
    lfo.frequency.value = o.vibrato[0];
    prof.gain.value = o.vibrato[1];
    lfo.connect(prof).connect(osc.frequency);
    lfo.start(t);
    lfo.stop(t + o.duree + 0.05);
  }
  const g = a.createGain();
  enveloppe(g, t, o.vol, o.attaque ?? 0.005, o.duree);
  let n: AudioNode = osc;
  if (o.passeBas) { const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.passeBas; n = n.connect(f); }
  n.connect(g).connect(c.sec);
  osc.start(t);
  osc.stop(t + o.duree + 0.05);
}

/** Une cloche : des partiels inharmoniques, les plus aigus s'éteignent plus vite. */
function cloche(f: number, duree: number, vol: number, d = 0, partiels = [1, 2.76, 5.4, 8.93]): void {
  partiels.forEach((p, i) => ton({ d, f0: f * p * rnd(0.997, 1.003), duree: duree / (1 + i * 0.7), vol: vol / (1 + i * 1.1), attaque: 0.002 }));
}

/** Un crépitement : des impulsions éparses, filtrées (foudre, gravats, braises). */
function crepitement(o: { d?: number; duree: number; densite: number; f: number; vol: number; type?: BiquadFilterType }): void {
  const c = sortie();
  if (!c) return;
  const { a } = c, t = a.currentTime + (o.d ?? 0);
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * o.duree), a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) if (Math.random() < o.densite / a.sampleRate) for (let j = 0; j < 40 && i + j < d.length; j++) d[i + j] = (Math.random() * 2 - 1) * (1 - j / 40);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = o.type ?? 'highpass';
  f.frequency.value = o.f;
  const g = a.createGain();
  enveloppe(g, t, o.vol, 0.01, o.duree);
  src.connect(f).connect(g).connect(c.sec);
  src.start(t);
}

/** Un souffle qui monte puis retombe : le bruit d'un geste rapide. */
function fendre(duree: number, vol: number, grave: number, aigu: number, d = 0): void {
  bruit({ d, duree, type: 'bandpass', f0: grave, f1: aigu, q: 1.4, vol, attaque: duree * 0.55 });
}

// ---------------------------------------------------------------- les sons nommés

export const B = {
  /** L'élan des épiques : trois notes qui montent et un souffle qui s'aiguise, sur `duree` s. */
  elan(duree: number): void {
    [220, 277, 330].forEach((f, i) => ton({ f0: f, f1: f * 2.5, duree: duree + 0.15, vol: 0.06, attaque: duree * 0.9, forme: i ? 'sine' : 'triangle', vibrato: [7, 4] }));
    bruit({ duree: duree + 0.1, type: 'bandpass', f0: 300, f1: 5000, q: 2, vol: 0.12, attaque: duree * 0.95 });
    cloche(1568, 1.1, 0.08, duree * 0.9);
  },

  /** Le coup reçu : le choc sourd, puis la couche du métal (fer : un choc mat ; cuivre : une cloche ; or : un carillon). */
  impact(n: 0 | 1 | 2, force = 1, secondaire = false): void {
    const v = secondaire ? 0.55 : 1;
    ton({ f0: 150 / Math.sqrt(force), f1: 42, duree: 0.18 + 0.1 * force, vol: 0.5 * v * Math.min(1.3, 0.7 + 0.3 * force), attaque: 0.003 });
    bruit({ duree: 0.12 + 0.04 * force, type: 'lowpass', f0: 2600, f1: 220, vol: 0.32 * v });
    if (secondaire) return;
    if (n === 0) { cloche(310, 0.28, 0.07, 0.005, [1, 2.4, 3.9]); bruit({ d: 0.005, duree: 0.08, f0: 2800, q: 3, vol: 0.08 }); }
    if (n === 1) { cloche(587, 1.1, 0.1, 0.01); bruit({ d: 0.01, duree: 0.5, type: 'highpass', f0: 5000, vol: 0.03 }); }
    if (n === 2) {
      [1318.5, 1760, 2637].forEach((f, i) => cloche(f, 1.6, 0.075, 0.02 + i * 0.07, [1, 2.76, 5.4]));
      ton({ d: 0.02, f0: 196, f1: 98, duree: 0.9, vol: 0.12, forme: 'triangle' });
      bruit({ d: 0.02, duree: 1.2, type: 'highpass', f0: 6500, vol: 0.05, attaque: 0.1 });
    }
  },

  /** Une lame qui fend l'air puis tranche (aigu : 1 normal, plus pour une lame légère). */
  taille(aigu = 1, vol = 1): void {
    fendre(0.2, 0.28 * vol, 500 * aigu, 3200 * aigu);
    bruit({ d: 0.15, duree: 0.14, type: 'bandpass', f0: 4200 * aigu, f1: 2600 * aigu, q: 7, vol: 0.12 * vol });
  },
  /** Le geste qui arme le coup : un froissement. */
  armer(): void { bruit({ duree: 0.18, type: 'bandpass', f0: 700, f1: 300, q: 0.8, vol: 0.08, attaque: 0.06 }); },

  /** Le galop d'une charge : trois coups sourds, puis le souffle. */
  charge(duree: number): void {
    for (let i = 0; i < 4; i++) ton({ d: i * duree * 0.18, f0: 110, f1: 55, duree: 0.09, vol: 0.22, attaque: 0.003 });
    fendre(duree, 0.22, 250, 1800, duree * 0.35);
  },
  /** La lance qui frappe : un choc de métal. */
  lance(): void { cloche(880, 0.35, 0.09, 0, [1, 2.4, 4.1]); bruit({ duree: 0.06, type: 'highpass', f0: 3000, vol: 0.2 }); },

  /** Un colosse qui se dresse : un grondement qui monte. */
  dresser(duree: number): void { ton({ f0: 55, f1: 80, duree, vol: 0.18, attaque: duree * 0.8, forme: 'sawtooth', passeBas: 260 }); bruit({ duree, type: 'lowpass', f0: 200, f1: 500, vol: 0.12, attaque: duree * 0.8 }); },
  /** Un très gros coup au sol : un boum grave, la terre qui gronde et se fend. */
  sol(force = 1): void {
    ton({ f0: 85, f1: 26, duree: 0.7 * force, vol: 0.6, attaque: 0.004 });
    bruit({ duree: 0.9 * force, type: 'lowpass', f0: 900, f1: 60, vol: 0.38 });
    crepitement({ d: 0.03, duree: 0.8 * force, densite: 90, f: 1400, vol: 0.22, type: 'bandpass' });
  },

  /** La corde de l'arc : un claquement qui vibre. */
  arc(): void {
    ton({ f0: 240, f1: 170, duree: 0.32, vol: 0.2, forme: 'triangle', attaque: 0.002 });
    ton({ f0: 480, f1: 340, duree: 0.18, vol: 0.06, forme: 'triangle', attaque: 0.002 });
    bruit({ duree: 0.05, type: 'highpass', f0: 2500, vol: 0.18 });
  },
  /** Ce qui file dans l'air pendant `duree` s (flèche, boulet, rocher) : un sifflement dont la hauteur descend. */
  sifflement(duree: number, aigu = 1, vol = 1): void {
    bruit({ duree, type: 'bandpass', f0: 3200 * aigu, f1: 1300 * aigu, q: 5, vol: 0.09 * vol, attaque: duree * 0.6 });
  },
  /** La flèche qui se plante. */
  plante(): void { bruit({ duree: 0.07, type: 'bandpass', f0: 1800, q: 3, vol: 0.25 }); ton({ f0: 320, f1: 180, duree: 0.12, vol: 0.12, forme: 'triangle' }); },

  /** Le réticule qui se resserre : trois petits déclics, puis le verrou. */
  viser(duree: number): void {
    for (let i = 0; i < 3; i++) ton({ d: duree * (0.25 + i * 0.2), f0: 2600, duree: 0.03, vol: 0.06, attaque: 0.001 });
    ton({ d: duree * 0.88, f0: 1900, duree: 0.06, vol: 0.08, attaque: 0.001 });
    ton({ d: duree * 0.88 + 0.05, f0: 2850, duree: 0.08, vol: 0.07, attaque: 0.001 });
  },
  /** Un tir : la détonation sèche et son écho. */
  tir(vol = 1): void {
    bruit({ duree: 0.09, type: 'highpass', f0: 1200, vol: 0.55 * vol, attaque: 0.001 });
    ton({ f0: 220, f1: 50, duree: 0.2, vol: 0.4 * vol, attaque: 0.001 });
    bruit({ d: 0.02, duree: 0.6, type: 'lowpass', f0: 1800, f1: 200, vol: 0.18 * vol });
  },

  /** La magie qui se rassemble : un accord qui tremble et monte. */
  magie(duree: number, grave = 1): void {
    [523.3, 659.3, 784].forEach((f) => ton({ f0: f * grave, f1: f * grave * 1.5, duree, vol: 0.05, attaque: duree * 0.7, vibrato: [9, 8] }));
    bruit({ duree, type: 'bandpass', f0: 1500, f1: 5000, q: 3, vol: 0.05, attaque: duree * 0.7 });
  },
  /** Un orbe qui file : un chatoiement. */
  orbe(duree: number): void { ton({ f0: 1046, f1: 784, duree, vol: 0.05, vibrato: [18, 30], attaque: 0.03 }); fendre(duree, 0.08, 1500, 4000); },
  /** Le cercle de runes qui éclate : un woum qui monte et une cloche. */
  runes(): void { ton({ f0: 180, f1: 620, duree: 0.45, vol: 0.18, forme: 'triangle', attaque: 0.01 }); cloche(784, 1, 0.08, 0.05); cloche(1175, 0.9, 0.05, 0.08); },

  /** Une bouffée de fumée. */
  fumee(vol = 1): void { bruit({ duree: 0.4, type: 'lowpass', f0: 1100, f1: 300, vol: 0.18 * vol, attaque: 0.06 }); },
  /** L'assassin qui surgit : une fumée et un souffle qui s'ouvre. */
  surgir(): void { bruit({ duree: 0.22, type: 'bandpass', f0: 4000, f1: 900, q: 1.2, vol: 0.14, attaque: 0.02 }); },

  /** Un passage très rapide (Éclaireur) : un souffle tendu. */
  passage(duree: number): void { fendre(duree, 0.22, 400, 2600); },

  /** Un coup de poing ou de paume léger. */
  poing(): void { ton({ f0: 190, f1: 80, duree: 0.08, vol: 0.28, attaque: 0.002 }); bruit({ duree: 0.05, type: 'lowpass', f0: 2400, vol: 0.18 }); },
  /** La paume qui projette un souffle. */
  souffle(fort = false): void { fendre(0.5, fort ? 0.3 : 0.2, 200, 1400); if (fort) ton({ f0: 330, f1: 660, duree: 0.6, vol: 0.06, vibrato: [6, 10] }); },

  /** L'ombre qui s'engouffre : un grondement grave qui bat, puis le bruit qui enfle à l'envers. */
  occulte(duree: number): void {
    ton({ f0: 55, duree, vol: 0.14, attaque: duree * 0.4, forme: 'sawtooth', passeBas: 380 });
    ton({ f0: 58.3, duree, vol: 0.14, attaque: duree * 0.4, forme: 'sawtooth', passeBas: 380 });
    bruit({ d: duree * 0.2, duree: duree * 0.8, type: 'lowpass', f0: 300, f1: 2200, vol: 0.22, attaque: duree * 0.78 });
    ton({ d: duree * 0.15, f0: 1244, f1: 1175, duree: duree * 0.85, vol: 0.025, vibrato: [5, 12], attaque: duree * 0.5 });
  },
  /** Une chaîne d'ombre : des maillons qui cliquettent. */
  chaine(duree: number): void { crepitement({ duree, densite: 26, f: 2600, vol: 0.12, type: 'bandpass' }); },

  /** Les pattes qui filent (Vermine). */
  pattes(duree: number): void { crepitement({ duree, densite: 70, f: 3500, vol: 0.12 }); },
  /** La morsure : deux déclics et un bruit mouillé. */
  morsure(): void {
    bruit({ duree: 0.02, type: 'highpass', f0: 3000, vol: 0.3, attaque: 0.001 });
    bruit({ d: 0.04, duree: 0.02, type: 'highpass', f0: 3000, vol: 0.3, attaque: 0.001 });
    bruit({ d: 0.05, duree: 0.16, type: 'bandpass', f0: 700, f1: 350, q: 2, vol: 0.25 });
    ton({ d: 0.05, f0: 280, f1: 110, duree: 0.14, vol: 0.12 });
  },
  /** Le venin qui siffle. */
  venin(duree = 0.6): void { bruit({ duree, type: 'highpass', f0: 5500, vol: 0.06, attaque: 0.05 }); bruit({ duree, type: 'bandpass', f0: 600, f1: 300, q: 4, vol: 0.05, attaque: 0.1 }); },
  /** Un essaim qui bourdonne. */
  essaim(duree: number): void { [170, 181, 196].forEach((f) => ton({ f0: f, f1: f * 1.1, duree, vol: 0.05, forme: 'sawtooth', passeBas: 1100, vibrato: [24, 9], attaque: 0.05 })); },

  /** Un coup de canon : le boum grave, la détonation et l'écho. */
  canon(): void {
    ton({ f0: 90, f1: 30, duree: 0.6, vol: 0.5, attaque: 0.002 });
    bruit({ duree: 0.1, type: 'highpass', f0: 900, vol: 0.32, attaque: 0.001 });
    bruit({ d: 0.01, duree: 0.8, type: 'lowpass', f0: 2400, f1: 120, vol: 0.3 });
  },
  /** Une explosion : le souffle large, le grave et les débris. */
  explosion(force = 1): void {
    ton({ f0: 70, f1: 24, duree: 0.9 * force, vol: 0.5, attaque: 0.004 });
    bruit({ duree: 1.1 * force, type: 'lowpass', f0: 3500, f1: 80, vol: 0.38, attaque: 0.006 });
    crepitement({ d: 0.05, duree: 0.9 * force, densite: 60, f: 1800, vol: 0.14 });
  },
  /** Les flammes d'un projectile en feu. */
  flammes(duree: number): void { crepitement({ duree, densite: 40, f: 900, vol: 0.12, type: 'bandpass' }); bruit({ duree, type: 'lowpass', f0: 500, vol: 0.07, attaque: 0.1 }); },

  /** Du bois qui craque (Bélier). */
  bois(): void {
    for (let i = 0; i < 4; i++) bruit({ d: i * 0.025 + rnd(0, 0.015), duree: 0.06, type: 'bandpass', f0: rnd(650, 1300), q: 6, vol: 0.22 });
    ton({ f0: 120, f1: 50, duree: 0.25, vol: 0.4, attaque: 0.002 });
  },
  /** Un recul dans le bois et la corde (Bélier qui recule, engin qui se tend). */
  grincement(duree: number): void { ton({ f0: 140, f1: 95, duree, vol: 0.07, forme: 'sawtooth', passeBas: 900, vibrato: [30, 12], attaque: duree * 0.4 }); },
  /** Le bras de l'engin qui se détend. */
  catapulte(): void { bruit({ duree: 0.12, type: 'bandpass', f0: 500, q: 4, vol: 0.3, attaque: 0.002 }); ton({ f0: 90, f1: 55, duree: 0.25, vol: 0.35 }); fendre(0.35, 0.18, 300, 1200, 0.02); },

  /** La tour qui se charge : un bourdon électrique qui monte. */
  chargeFoudre(duree: number): void { ton({ f0: 90, f1: 360, duree, vol: 0.07, forme: 'sawtooth', passeBas: 2400, attaque: duree * 0.8 }); crepitement({ duree, densite: 25, f: 3000, vol: 0.06 }); },
  /** L'éclair : un claquement, un zap et son crépitement. */
  foudre(duree = 0.45): void {
    bruit({ duree: 0.06, type: 'highpass', f0: 2000, vol: 0.5, attaque: 0.001 });
    ton({ f0: 1800, f1: 120, duree: 0.22, vol: 0.12, forme: 'sawtooth', passeBas: 5000 });
    crepitement({ duree, densite: 260, f: 1500, vol: 0.3 });
    ton({ d: 0.03, f0: 70, f1: 35, duree: 0.6, vol: 0.4 });
  },
};
