// Bac à sable (étape 5) : ordres de test qui contournent les règles normales, permis seulement si la partie a été
// créée avec l'option bacASable. Ils passent par appliquer() comme les autres actions : ils sont donc enregistrés dans
// l'historique, rejoués à l'identique et annulables. Seul l'événement bac_a_sable les décrit (pas de « carte jouée »).

import { JETONS, MODELES, modele } from './cartes.ts';
import { recalculer } from './derive.ts';
import { creerPion, declencher, pionDepuisModele, uid } from './effets.ts';
import { casesDu, dansPlateau, estDetruite, pionEn, TAILLE } from './geometrie.ts';
import { DECKS, ErreurRegle } from './types.ts';
import type { Etat, Evenement, IdJoueur, OrdreBacASable, Pion } from './types.ts';

const caseLibre = (e: Etat, x: number, y: number) => dansPlateau(x, y) && !pionEn(e, x, y) && !estDetruite(e, x, y);

export function bacASable(e: Etat, j: IdJoueur, ordre: OrdreBacASable): Evenement[] {
  if (!e.options.bacASable) throw new ErreurRegle('Le bac à sable n\'est pas activé pour cette partie.');
  if (e.phase === 'terminee') throw new ErreurRegle('La partie est terminée.');
  const ev: Evenement[] = [{ type: 'bac_a_sable', joueur: j, ordre }];
  switch (ordre.op) {
    case 'poser': {
      const jeton = JETONS.get(ordre.modele);
      const m = MODELES.get(ordre.modele);
      if (!jeton && !m) throw new ErreurRegle(`Carte inconnue : ${ordre.modele}.`);
      if (m?.categorie === 'Sort') throw new ErreurRegle('Un sort ne se pose pas : mettez-le en main.');
      if (m?.categorie === 'Bâtiment') {
        const col = ordre.colonne;
        if (col === undefined || col < 0 || col >= TAILLE) throw new ErreurRegle('Choisissez un emplacement de bâtiment.');
        if (e.batiments.some((b) => b.proprietaire === ordre.pour && b.colonne === col)) throw new ErreurRegle('Cet emplacement est occupé.');
        const pv = Number(m.pv);
        const b = {
          uid: uid(e, 'b'), modele: m.id, proprietaire: ordre.pour, colonne: col, niveau: 1 as const, pv, pvMax: pv, pvMaxBase: pv,
          bonusPv: 0, blessePar: null, carte: { uid: uid(e, 'c'), modele: m.id }, actifUtilise: false,
        };
        e.batiments.push(b);
        return ev;
      }
      const c = ordre.case;
      const largeur = m?.largeur ?? 1;
      if (!c || !casesDu({ x: c.x, y: c.y, largeur }).every((d) => caseLibre(e, d.x, d.y))) throw new ErreurRegle('Choisissez une case libre du plateau.');
      let pion: Pion;
      if (jeton) {
        pion = creerPion(e, {
          modele: jeton.id, nom: jeton.nom, proprietaire: ordre.pour, x: c.x, y: c.y, largeur: 1, atk: jeton.atk, pv: jeton.pv,
          deplacement: jeton.deplacement, portee: jeton.portee, motsCles: [], types: jeton.types, carte: null, empereur: null,
        });
      } else {
        const carte = { uid: uid(e, 'c'), modele: m!.id };
        pion = creerPion(e, pionDepuisModele(modele(m!.id), ordre.pour, c, carte));
      }
      recalculer(e);
      // « À son arrivée » : déclenché sur demande (les pions à statistiques X en ont besoin pour les fixer).
      if (ordre.arrivee) declencher(e, pion, 'arrivee', ev);
      return ev;
    }
    case 'main': {
      if (!MODELES.has(ordre.modele)) throw new ErreurRegle(`Carte inconnue : ${ordre.modele}.`);
      e.joueurs[ordre.pour].main.push({ uid: uid(e, 'c'), modele: ordre.modele });
      return ev;
    }
    case 'ressources': {
      const r = e.joueurs[ordre.pour];
      r.dollars = Math.max(0, r.dollars + (ordre.dollars ?? 0));
      for (const d of DECKS) r.faveurs[d] = Math.max(0, r.faveurs[d] + (ordre.faveurs?.[d] ?? 0));
      r.rerolls = Math.max(0, (r.rerolls ?? 0) + (ordre.rerolls ?? 0));
      return ev;
    }
    case 'retirer': {
      const p = e.pions.find((x) => x.uid === ordre.cible);
      const b = e.batiments.find((x) => x.uid === ordre.cible);
      if (!p && !b) throw new ErreurRegle('Pion ou bâtiment introuvable.');
      if (p?.empereur) throw new ErreurRegle('Les Empereurs ne peuvent pas être retirés.');
      e.pions = e.pions.filter((x) => x !== p);
      e.batiments = e.batiments.filter((x) => x !== b);
      e.modificateurs = e.modificateurs.filter((m) => !('pion' in m.cible && m.cible.pion === ordre.cible) && !('batiment' in m.cible && m.cible.batiment === ordre.cible));
      return ev;
    }
    case 'pv': {
      const o = e.pions.find((x) => x.uid === ordre.cible) ?? e.batiments.find((x) => x.uid === ordre.cible);
      if (!o) throw new ErreurRegle('Pion ou bâtiment introuvable.');
      const pv = Math.max(1, Math.floor(ordre.pv));
      // Au-delà du maximum, le maximum monte avec (PV de base).
      if (pv > o.pvMax) {
        if ('base' in o) o.base.pvMax += pv - o.pvMax; else o.pvMaxBase += pv - o.pvMax;
        o.pvMax = pv;
      }
      o.pv = pv;
      return ev;
    }
    case 'niveau': {
      const b = e.batiments.find((x) => x.uid === ordre.batiment);
      if (!b) throw new ErreurRegle('Bâtiment introuvable.');
      b.niveau = ordre.niveau;
      return ev;
    }
  }
}
