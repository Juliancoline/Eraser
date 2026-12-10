// Valeurs en vigueur des pions et des bâtiments : caractéristiques propres (base), plus les effets temporaires
// (modificateurs) et les auras des cartes en jeu. Recalculées après chaque effet.

import { MODELES } from './cartes.ts';
import { candidats, lireSelecteur, pionDe, batimentDe } from './selection.ts';
import type { Origine } from './selection.ts';
import type { Batiment, Brique, Capacite, Etat, IdJoueur, MotCle, Pion } from './types.ts';

/** Capacités en vigueur d'un pion ou d'un bâtiment : celles de sa carte (sauf Silence) et celles données par un effet. */
export function capacitesDe(e: Etat, o: Pion | Batiment): Capacite[] {
  const silence = 'silence' in o && o.silence;
  const propres = silence ? [] : (MODELES.get(o.modele)?.capacites ?? []);
  const donnees = e.modificateurs
    .filter((m) => m.effet.genre === 'capacite' && (('pion' in m.cible && m.cible.pion === o.uid) || ('batiment' in m.cible && m.cible.batiment === o.uid)))
    .map((m) => (m.effet as { capacite: Capacite }).capacite);
  return [...propres, ...donnees];
}

/** Briques d'aura actives sur le plateau, avec l'objet qui les porte. */
export function auras(e: Etat, brique?: string): { porteur: Pion | Batiment; b: Brique; origine: Origine }[] {
  const resultat: { porteur: Pion | Batiment; b: Brique; origine: Origine }[] = [];
  for (const porteur of [...e.pions, ...e.batiments]) {
    for (const cap of capacitesDe(e, porteur)) {
      if (cap.declencheur !== 'aura') continue;
      for (const b of cap.effets) {
        if (brique && b.brique !== brique) continue;
        resultat.push({ porteur, b, origine: { joueur: porteur.proprietaire, source: porteur.uid, modele: porteur.modele, contexte: { precedentes: [] } } });
      }
    }
  }
  return resultat;
}

/** Cibles d'une aura (« vos autres pions Humains », « soi »…). */
export function ciblesAura(e: Etat, a: { b: Brique; origine: Origine }, cle = 'cible'): (Pion | Batiment)[] {
  const sel = lireSelecteur(a.b[cle]);
  if (sel.qui === 'soi') {
    const s = e.pions.find((p) => p.uid === a.origine.source) ?? e.batiments.find((b) => b.uid === a.origine.source);
    return s ? [s] : [];
  }
  return candidats(e, a.origine, sel).map((r) => pionDe(e, r) ?? batimentDe(e, r)).filter((x): x is Pion | Batiment => !!x);
}

const visePion = (cible: { pion: string } | { batiment: string } | { joueur: IdJoueur }, uid: string) => 'pion' in cible && cible.pion === uid;

export function recalculer(e: Etat): void {
  for (const p of e.pions) {
    p.silence = e.modificateurs.some((m) => m.effet.genre === 'silence' && visePion(m.cible, p.uid));
  }
  const bonus = new Map<string, { atk: number; pv: number; deplacement: number; ajout: Set<MotCle>; retrait: Set<MotCle>; interdits: Set<string>; modes: Set<string>; limite: number | null }>();
  const de = (uid: string) => {
    let b = bonus.get(uid);
    if (!b) bonus.set(uid, b = { atk: 0, pv: 0, deplacement: 0, ajout: new Set(), retrait: new Set(), interdits: new Set(), modes: new Set(), limite: null });
    return b;
  };

  for (const m of e.modificateurs) {
    if (!('pion' in m.cible) && !('batiment' in m.cible)) continue;
    const uid = 'pion' in m.cible ? m.cible.pion : m.cible.batiment;
    const b = de(uid);
    const f = m.effet;
    if (f.genre === 'stats') { b.atk += f.atk ?? 0; b.pv += f.pv ?? 0; b.deplacement += f.deplacement ?? 0; }
    if (f.genre === 'mot_cle') b.ajout.add(f.mot);
    if (f.genre === 'retirer_mot_cle') b.retrait.add(f.mot);
    if (f.genre === 'interdire') f.actions.forEach((a) => b.interdits.add(a));
    if (f.genre === 'limiter_deplacement') b.limite = Math.min(b.limite ?? Infinity, f.cases);
  }

  // Auras : un bonus « non cumulable » ne compte qu'une fois par carte d'origine.
  const dejaCompte = new Set<string>();
  for (const a of auras(e)) {
    const { b } = a;
    if (b.brique === 'modifier_stats') {
      for (const c of ciblesAura(e, a)) {
        const cle = `${a.origine.modele}:${c.uid}`;
        if (b.non_cumulable && dejaCompte.has(cle)) continue;
        dejaCompte.add(cle);
        const x = de(c.uid);
        x.atk += Number(b.atk ?? 0); x.pv += Number(b.pv ?? 0); x.deplacement += Number(b.deplacement ?? 0);
      }
    } else if (b.brique === 'donner_mot_cle') {
      for (const c of ciblesAura(e, a)) de(c.uid).ajout.add(b.mot_cle as MotCle);
    } else if (b.brique === 'retirer_mot_cle') {
      for (const c of ciblesAura(e, a)) de(c.uid).retrait.add(b.mot_cle as MotCle);
    } else if (b.brique === 'interdire') {
      const condition = b.condition as { cible_zone?: string } | undefined;
      for (const c of ciblesAura(e, a)) {
        for (const action of b.actions as string[]) de(c.uid).interdits.add(condition?.cible_zone === 'adjacent' && action === 'attaquer' ? 'attaquer_adjacent' : action);
      }
    } else if (b.brique === 'deplacement_special') {
      for (const c of ciblesAura(e, a)) de(c.uid).modes.add(String(b.mode));
    } else if (b.brique === 'limiter_deplacement') {
      for (const c of ciblesAura(e, a)) { const x = de(c.uid); x.limite = Math.min(x.limite ?? Infinity, Number(b.cases)); }
    }
  }

  for (const p of e.pions) {
    const b = bonus.get(p.uid);
    const base = p.base;
    const mots = new Set<MotCle>(p.silence ? [] : base.motsCles);
    b?.ajout.forEach((m) => mots.add(m));
    b?.retrait.forEach((m) => mots.delete(m));
    p.motsCles = [...mots];
    p.atk = Math.max(0, base.atk + (b?.atk ?? 0));
    const cases = Math.max(0, base.deplacement.cases + (b?.deplacement ?? 0));
    p.deplacement = { ...base.deplacement, cases: b?.limite !== null && b?.limite !== undefined ? Math.min(cases, b.limite) : cases };
    p.portee = base.portee;
    p.types = [...base.types];
    p.interdits = b ? [...b.interdits] : [];
    p.modes = b ? [...b.modes] : [];
    appliquerBonusPv(p, b?.pv ?? 0, base.pvMax);
  }
  for (const bat of e.batiments) appliquerBonusPv(bat, bonus.get(bat.uid)?.pv ?? 0, bat.pvMaxBase);
}

/** Un bonus de PV qui apparaît ajoute aussi des PV ; s'il disparaît, les PV sont ramenés au nouveau maximum. */
function appliquerBonusPv(o: Pion | Batiment, bonusPv: number, pvMaxBase: number): void {
  const delta = bonusPv - o.bonusPv;
  o.pvMax = pvMaxBase + bonusPv;
  if (delta > 0) o.pv += delta;
  o.pv = Math.min(o.pv, o.pvMax);
  o.bonusPv = bonusPv;
}
