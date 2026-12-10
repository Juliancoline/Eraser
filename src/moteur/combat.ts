// Résolution des attaques et des éliminations. Travaille sur une copie de l'état (voir partie.ts).

import { aMotCle, adversaire, casesAutour, pionEn } from './geometrie.ts';
import type { Batiment, CibleAttaque, Etat, Evenement, Pion } from './types.ts';

interface Instance {
  victime: Pion | Batiment;
  montant: number;
  source: string;
  raison: 'attaque' | 'explosion' | 'riposte';
}

const estPion = (v: Pion | Batiment): v is Pion => 'motsCles' in v;

/** Applique une instance de dégâts : Bouclier l'annule, Blindé la réduit de 1 (minimum 1, une attaque à 0 reste à 0). */
function infliger(instance: Instance): Evenement {
  const { victime, source, raison } = instance;
  let montant = instance.montant;
  if (estPion(victime) && montant > 0 && aMotCle(victime, 'Bouclier')) {
    victime.motsCles = victime.motsCles.filter((m) => m !== 'Bouclier');
    return { type: 'degats', victime: victime.uid, montant: 0, source, raison, annule: 'Bouclier' };
  }
  let reduit: 'Blindé' | undefined;
  if (estPion(victime) && montant > 0 && aMotCle(victime, 'Blindé')) {
    montant = Math.max(1, montant - 1);
    reduit = 'Blindé';
  }
  victime.pv -= montant;
  return { type: 'degats', victime: victime.uid, montant, source, raison, ...(reduit ? { reduit } : {}) };
}

/**
 * Une attaque : dégâts égaux à l'ATK sur la cible ; Explosif touche aussi les 4 cases en croix autour de la cible
 * (alliés compris, pas l'attaquant) ; Riposte renvoie l'ATK du défenseur à l'attaquant. Les dégâts sont simultanés.
 */
export function resoudreAttaque(etat: Etat, attaquant: Pion, cible: CibleAttaque): Evenement[] {
  const evenements: Evenement[] = [{ type: 'attaque', pion: attaquant.uid, cible }];
  attaquant.attaques += 1;
  const principales: Instance[] = [];
  const ripostes: Instance[] = [];

  if ('batiment' in cible) {
    const b = etat.batiments.find((x) => x.uid === cible.batiment)!;
    principales.push({ victime: b, montant: attaquant.atk, source: attaquant.uid, raison: 'attaque' });
  } else {
    const defenseur = etat.pions.find((x) => x.uid === cible.pion)!;
    principales.push({ victime: defenseur, montant: attaquant.atk, source: attaquant.uid, raison: 'attaque' });
    if (aMotCle(attaquant, 'Explosif')) {
      const touches = new Set<Pion>();
      for (const c of casesAutour(defenseur)) {
        const voisin = pionEn(etat, c.x, c.y);
        if (voisin && voisin !== attaquant && voisin !== defenseur) touches.add(voisin);
      }
      for (const v of touches) principales.push({ victime: v, montant: attaquant.atk, source: attaquant.uid, raison: 'explosion' });
    }
    if (aMotCle(defenseur, 'Riposte') && defenseur.atk > 0) {
      ripostes.push({ victime: attaquant, montant: defenseur.atk, source: defenseur.uid, raison: 'riposte' });
    }
  }

  for (const i of principales) evenements.push(infliger(i));
  for (const r of ripostes) {
    const defenseur = etat.pions.find((x) => x.uid === r.source)!;
    if (etat.options.riposteSiMort || defenseur.pv > 0) evenements.push(infliger(r));
  }
  evenements.push(...retirerMorts(etat));
  return evenements;
}

/** Retire les pions et bâtiments à 0 PV ou moins, et décide de la fin de partie si un vrai Empereur est tombé. */
export function retirerMorts(etat: Etat): Evenement[] {
  const evenements: Evenement[] = [];
  const empereursTombes = new Set<0 | 1>();
  for (const p of etat.pions.filter((x) => x.pv <= 0)) {
    evenements.push({ type: 'elimination', victime: p.uid, modele: p.modele, proprietaire: p.proprietaire });
    if (p.carte) etat.joueurs[p.proprietaire].cimetiere.push(p.carte);
    if (p.empereur === 'vrai') empereursTombes.add(p.proprietaire);
  }
  etat.pions = etat.pions.filter((x) => x.pv > 0);
  for (const b of etat.batiments.filter((x) => x.pv <= 0)) {
    evenements.push({ type: 'elimination', victime: b.uid, modele: b.modele, proprietaire: b.proprietaire, batiment: true });
    etat.joueurs[b.proprietaire].cimetiere.push(b.carte);
  }
  etat.batiments = etat.batiments.filter((x) => x.pv > 0);

  if (empereursTombes.size > 0 && !etat.resultat) {
    if (empereursTombes.size === 2) {
      etat.resultat = etat.options.doubleMortEmpereurs === 'nul'
        ? { vainqueur: null, raison: 'Les deux vrais Empereurs sont tombés en même temps : partie nulle.' }
        : { vainqueur: etat.joueurActif, raison: 'Les deux vrais Empereurs sont tombés en même temps : le joueur actif gagne.' };
    } else {
      const perdant = [...empereursTombes][0];
      etat.resultat = { vainqueur: adversaire(perdant), raison: 'Le vrai Empereur adverse est éliminé.' };
    }
    etat.phase = 'terminee';
    evenements.push({ type: 'fin_partie', resultat: etat.resultat });
  }
  return evenements;
}
