// Les niveaux de l'Ordinateur (src/ia/ia.ts), à part pour que l'interface les lise sans charger l'IA.

export type Niveau = 'facile' | 'normal' | 'difficile';
export const NIVEAUX: readonly Niveau[] = ['facile', 'normal', 'difficile'];
export const NOMS_NIVEAUX: Record<Niveau, string> = { facile: 'Facile', normal: 'Normal', difficile: 'Difficile' };
