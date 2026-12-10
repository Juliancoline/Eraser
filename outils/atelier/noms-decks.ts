// Remplace src/moteur/cartes.ts dans l'atelier : carte.ts n'en utilise que les noms des decks.
import type { Deck } from '../../src/moteur/types.ts';

export const NOMS_DECKS: Record<Deck, string> = { khim_tay: 'Khim Tay', hera: 'Héra', filitus: 'Filitus', renanda: 'Renanda' };
