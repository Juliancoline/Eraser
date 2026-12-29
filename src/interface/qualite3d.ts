// Qualité du plateau 3D (29/12/2026). Demande de Julian après un essai entre testeurs : « le jeu lag énormément […] il
// faut que cela soit fluide ». Une même scène ne coûte pas pareil à une carte graphique de jeu et à la puce d'un petit
// portable : la finesse de l'image, les ombres et le rythme des flammes suivent donc la machine.
//
// En « Automatique » (par défaut), le régulateur regarde le temps entre deux images de la page ; si elles arrivent trop
// lentement, il descend d'un niveau, puis regarde encore. Le niveau trouvé est gardé dans le navigateur, pour que la
// partie suivante commence tout de suite à la bonne finesse ; au bout de quelques jours, il en retente un meilleur.
// Module sans three.js ni page : tests/qualite3d.test.ts.

export type Qualite3d = 'auto' | 'haute' | 'moyenne' | 'basse';

export interface Niveau {
  /** Part de la finesse de l'écran (plafonnée à 1,5 pixel par point). */
  part: number;
  /** Pixels dessinés au plus : sur un très grand écran, la finesse baisse d'elle-même. */
  pixels: number;
  /** Temps entre deux images quand rien ne bouge que les flammes et les mots-clés (ms) ; Infinity : aucune. */
  rythme: number;
  /** Côté de la carte des ombres. */
  ombres: number;
}
export const NIVEAUX: readonly Niveau[] = [
  { part: 1, pixels: 2.4e6, rythme: 33, ombres: 2048 },
  { part: 0.75, pixels: 1.4e6, rythme: 33, ombres: 1024 },
  { part: 0.58, pixels: 0.8e6, rythme: 50, ombres: 1024 },
  { part: 0.45, pixels: 0.45e6, rythme: Infinity, ombres: 512 },
];
/** Niveau d'un choix fait dans les Options (« Automatique » : celui du régulateur). */
export const niveauDe = (q: Qualite3d): number | null => ({ auto: null, haute: 0, moyenne: 1, basse: 2 })[q];

/** Finesse du dessin (pixels de la toile par point de l'écran) pour une toile de l × h points. */
export function finesse(n: Niveau, dpr: number, l: number, h: number): number {
  return Math.min(Math.min(dpr || 1, 1.5) * n.part, Math.sqrt(n.pixels / Math.max(1, l * h)));
}

/** Au-delà, une image est en retard (60 par seconde : 16,7 ms). */
const LENT = 23;
/** Une mesure : au moins 14 images, jusqu'à 70 images ou 1,8 seconde. Les premières après un changement ne comptent pas. */
const IMAGES_MIN = 14, IMAGES_MAX = 70, DUREE = 1800, OUBLIEES = 12;

export class Regulateur {
  private temps: number[] = [];
  private somme = 0;
  private aIgnorer = OUBLIEES;
  /** Moyenne mesurée avant la première baisse. */
  private depart = 0;
  /** Plus rien à régler : la machine suit, ou la lenteur ne vient pas de la scène. */
  fini = false;
  niveau: number;
  constructor(niveau = 0) { this.niveau = niveau; }

  /** Recommence la mesure en cours (partie qui s'ouvre, taille qui change). */
  recommencer(): void { this.temps = []; this.somme = 0; this.aIgnorer = OUBLIEES; }

  /** Le temps écoulé depuis l'image précédente (ms) ; rend true si le niveau vient de changer. */
  image(dt: number): boolean {
    if (this.fini) return false;
    // Une page cachée puis rouverte, ou un long calcul : ce n'est pas le rythme de la scène.
    if (dt > 1500 || dt <= 0) { this.recommencer(); return false; }
    if (this.aIgnorer > 0) { this.aIgnorer--; return false; }
    this.temps.push(dt);
    this.somme += dt;
    if (this.temps.length < IMAGES_MIN || (this.temps.length < IMAGES_MAX && this.somme < DUREE)) return false;
    // La moyenne, sans les images les plus longues (un clic, une carte qui arrive : la page, pas la scène).
    const t = [...this.temps].sort((a, b) => a - b).slice(0, Math.ceil(this.temps.length * 0.85));
    const moyenne = t.reduce((a, b) => a + b, 0) / t.length;
    this.recommencer();
    this.aIgnorer = 0;
    if (moyenne <= LENT) return false;
    if (!this.depart) this.depart = moyenne;
    if (this.niveau < NIVEAUX.length - 1) {
      this.niveau++;
      this.aIgnorer = OUBLIEES;
      return true;
    }
    // Au plus bas et toujours lent. Si rien n'a changé depuis le début, la scène n'y est pour rien (écran à 30 images par
    // seconde, économie d'énergie) : on lui rend une finesse correcte.
    this.fini = true;
    if (moyenne > this.depart * 0.85) { this.niveau = 1; return true; }
    return false;
  }
}

const CLE = 'eraser:niveau3d', JOURS = 3;
/** Le niveau trouvé lors d'une visite précédente (un de mieux s'il date de plus de quelques jours). */
export function niveauGarde(jour = Math.floor(Date.now() / 864e5)): number {
  try {
    const d = JSON.parse(localStorage.getItem(CLE) ?? 'null') as { n?: number; jour?: number } | null;
    const n = Math.min(NIVEAUX.length - 1, Math.max(0, Math.trunc(Number(d?.n)) || 0));
    return n > 0 && jour - (d?.jour ?? 0) > JOURS ? n - 1 : n;
  } catch { return 0; }
}
export function garderNiveau(n: number): void {
  try { localStorage.setItem(CLE, JSON.stringify({ n, jour: Math.floor(Date.now() / 864e5) })); } catch { /* navigation privée */ }
}

/** Le navigateur dessine-t-il la 3D avec le processeur, faute de carte graphique (accélération matérielle coupée) ? */
export const sansCarteGraphique = (nom: string): boolean => /swiftshader|llvmpipe|softpipe|software|basic render/i.test(nom);
