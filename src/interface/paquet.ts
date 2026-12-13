// L'ouverture d'un paquet : à la pioche avec Voyance (main.ts, demandes de Julian du 12/12/2026) et dans la boutique
// (boutique.ts, étape 6). Le paquet, au dos d'un deck, tremble, chauffe et explose (styles .paquet de partie.css) ; un
// son synthétisé l'accompagne. Aussi le contexte audio partagé par les sons du jeu (aucun fichier son).

import { reglages } from './options.ts';

let audio: AudioContext | null = null;

/** Le contexte audio de la page, créé au premier son. */
export function contexteAudio(): AudioContext {
  audio ??= new AudioContext();
  return audio;
}

/**
 * Les éclats du paquet qui explose : le dos du deck découpé en 9 morceaux irréguliers (grille de 4 × 4 points, en % du
 * paquet), chacun projeté loin du centre en tournant. Puis les étincelles, réparties autour du centre.
 */
const POINTS_ECLATS: [number, number][][] = [
  [[0, 0], [33, 0], [70, 0], [100, 0]],
  [[0, 34], [38, 28], [64, 35], [100, 29]],
  [[0, 63], [31, 68], [69, 62], [100, 67]],
  [[0, 100], [36, 100], [66, 100], [100, 100]],
];
const ROTATIONS_ECLATS = [-64, 22, 71, -38, 14, 49, 58, -27, -76];
const ECLATS_PAQUET: string[] = [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => {
  const coins = [POINTS_ECLATS[r]![c]!, POINTS_ECLATS[r]![c + 1]!, POINTS_ECLATS[r + 1]![c + 1]!, POINTS_ECLATS[r + 1]![c]!];
  const cx = coins.reduce((t, p) => t + p[0], 0) / 4 - 50, cy = coins.reduce((t, p) => t + p[1], 0) / 4 - 50;
  // Le morceau du milieu part vers le haut ; les autres s'éloignent du centre, les coins plus loin que les bords.
  const milieu = r === 1 && c === 1;
  const dx = milieu ? 6 : cx * 4.6, dy = milieu ? -150 : cy * 3.3;
  return `clip-path:polygon(${coins.map((p) => `${p[0]}% ${p[1]}%`).join(',')});--dx:${Math.round(dx)}%;--dy:${Math.round(dy)}%;--rot:${ROTATIONS_ECLATS[r * 3 + c]}deg`;
}));
const ETINCELLES_PAQUET: string[] = Array.from({ length: 16 }, (_, i) => `--a:${Math.round(i * 22.5 + (i % 2 ? 9 : -6))}deg;--d:${[13, 19, 15, 22][i % 4]}rem;--t:${[1, 0.7, 1.25, 0.85][i % 4]}`);

/** Le paquet qui explose, fait du dessin `dos` (un dos de carte, ou un paquet de la boutique) ; `classes` : deck et tirage. */
export function paquetQuiExplose(dos: string, classes: string, attributs = ''): string {
  return `<div class="paquet ${classes}"${attributs} aria-hidden="true"><i class="eclat-paquet"></i><i class="onde-paquet"></i><span class="corps">${dos}</span>${ECLATS_PAQUET.map((style) => `<span class="fragment" style="${style}">${dos}</span>`).join('')}${ETINCELLES_PAQUET.map((style) => `<i class="etincelle" style="${style}"></i>`).join('')}</div>`;
}

/**
 * Ouverture d'un paquet à la pioche, synthétisée : le paquet qui explose (souffle grave et coup sourd), puis une note
 * claire pour une carte rare, trois notes montantes pour une épique. `rang` : 0 commune, 1 rare, 2 épique (la meilleure
 * carte du paquet).
 */
export function jouerSonPaquet(rang: number): void {
  if (!reglages().son) return;
  try {
    const a = contexteAudio();
    if (a.state === 'suspended') void a.resume();
    const t = a.currentTime + 0.6;
    // Le souffle : un bruit qui s'assourdit très vite.
    const duree = 0.55;
    const tampon = a.createBuffer(1, Math.floor(a.sampleRate * duree), a.sampleRate);
    const donnees = tampon.getChannelData(0);
    for (let i = 0; i < donnees.length; i++) donnees[i] = (Math.random() * 2 - 1) * (1 - i / donnees.length) ** 2;
    const bruit = a.createBufferSource();
    bruit.buffer = tampon;
    const filtre = a.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.frequency.setValueAtTime(2400, t);
    filtre.frequency.exponentialRampToValueAtTime(140, t + duree);
    const volume = a.createGain();
    volume.gain.setValueAtTime(0.34, t);
    volume.gain.exponentialRampToValueAtTime(0.001, t + duree);
    bruit.connect(filtre).connect(volume).connect(a.destination);
    bruit.start(t);
    // Le coup sourd qui l'accompagne.
    const coup = a.createOscillator();
    coup.type = 'sine';
    coup.frequency.setValueAtTime(120, t);
    coup.frequency.exponentialRampToValueAtTime(36, t + 0.32);
    const force = a.createGain();
    force.gain.setValueAtTime(0.4, t);
    force.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    coup.connect(force).connect(a.destination);
    coup.start(t);
    coup.stop(t + 0.4);
    const notes = rang === 2 ? [880, 1174.7, 1760] : rang === 1 ? [1318.5] : [];
    notes.forEach((frequence, i) => {
      const debut = t + 0.36 + i * 0.11;
      const note = a.createOscillator();
      note.type = 'sine';
      note.frequency.value = frequence;
      const enveloppe = a.createGain();
      enveloppe.gain.setValueAtTime(0.0001, debut);
      enveloppe.gain.exponentialRampToValueAtTime(0.11, debut + 0.015);
      enveloppe.gain.exponentialRampToValueAtTime(0.001, debut + (rang === 2 ? 0.9 : 0.6));
      note.connect(enveloppe).connect(a.destination);
      note.start(debut);
      note.stop(debut + 1);
    });
  } catch {
    // Pas de son possible dans ce navigateur : l'animation suffit.
  }
}
