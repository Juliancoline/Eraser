/**
 * Rendu partiel (demande de Julian du 18/12/2026 : « il y a énormément de lenteur ») : le rendu de la partie écrit
 * toujours toute la page en texte, mais au lieu de tout remplacer (innerHTML), on compare la nouvelle page à
 * l'ancienne et on ne touche que ce qui change. Les éléments qui restent gardent leur place, leurs animations en
 * cours, leur défilement, le focus et le survol ; le navigateur ne recalcule le style, la mise en page et le dessin
 * que de ce qui a changé.
 *
 * Appariement des enfants : un élément porteur de data-uid (pion, bâtiment, carte) retrouve l'ancien élément de même
 * balise et de même data-uid ; les autres, l'ancien élément de même balise et de même première classe, dans l'ordre.
 * Ce que le rendu n'écrit pas mais que la page ajoute elle-même (toile de la 3D, voile des bougies) porte
 * data-hors-rendu : il n'est jamais retiré. Un élément porteur de data-garde-style garde son attribut style (la table
 * posée sur la scène 3D).
 */

const HORS_RENDU = 'data-hors-rendu';
const GARDE_STYLE = 'data-garde-style';
/** Classe posée par la page après le rendu, à la fin des classes de l'élément. */
const DEJA_LA = 'deja-la';

/**
 * Dessins (cartes et jetons) déjà comparés : le modèle dont chacun vient. Ils font plus de la moitié de la page et ne
 * changent presque jamais ; un même modèle au rendu suivant, et tout leur contenu est sauté d'un coup (29/12/2026).
 */
const modeles = new WeakMap<Node, Node>();
const estDessin = (n: Element): boolean => n.localName === 'svg' || !!n.parentElement?.classList.contains('carte-jeu');

/**
 * Fragments (30/12/2026, « corrige aussi les à-coups qui restent au clic ») : un morceau de la page (une case, un jeton,
 * une carte de la main, le côté d'un joueur) dont le texte est le même qu'au rendu précédent n'est ni relu par le
 * navigateur ni comparé. `garde` remplace le texte d'un élément par un petit repère ; morpher retrouve l'élément de la
 * page venu du même texte et ne remet que ses propres attributs (classes posées par un survol…). Un fragment est
 * toujours un seul élément ; ce que la page change à l'intérieur (taille du texte ajustée) y reste donc.
 */
interface Fragment { id: number; html: string; modele: Element | null; cle: string; rendu: number }
const fragments = new Map<string, Fragment>();
const parId = new Map<number, Fragment>();
let prochainId = 1, rendus = 0;
/** Au-delà, les fragments qui n'ont pas servi au dernier rendu sont oubliés. */
const FRAGMENTS_MAX = 1200;
const REPERE = /<i data-fragment="(\d+)"><\/i>/g;
/** Le fragment dont vient un élément de la page. */
const origines = new WeakMap<Node, Fragment>();

/** Un élément (son texte HTML) que le prochain rendu ne relira pas s'il est le même. À ne donner qu'à morpher. */
export function garde(html: string): string {
  const texte = html.trim();
  let f = fragments.get(texte);
  if (!f) {
    f = { id: prochainId++, html: texte, modele: null, cle: '', rendu: 0 };
    fragments.set(texte, f);
    parId.set(f.id, f);
  }
  f.rendu = rendus;
  return `<i data-fragment="${f.id}"></i>`;
}

/** Le texte complet, sans repère. */
function deplier(html: string): string {
  return html.replace(REPERE, (_, id: string) => deplier(parId.get(Number(id))?.html ?? ''));
}

function fragmentDe(n: Node): Fragment | null {
  const id = n.nodeType === 1 && (n as Element).localName === 'i' ? (n as Element).getAttribute('data-fragment') : null;
  const f = id === null ? undefined : parId.get(Number(id));
  if (!f) return null;
  if (!f.modele) {
    const t = document.createElement('template');
    t.innerHTML = deplier(f.html);
    f.modele = t.content.firstElementChild;
    if (!f.modele) return null;
    f.cle = cle(f.modele);
  }
  return f;
}

function neuf(f: Fragment): Node {
  const n = document.importNode(f.modele!, true);
  origines.set(n, f);
  return n;
}

const horsRendu = (n: Node): boolean => n.nodeType === 1 && (n as Element).hasAttribute(HORS_RENDU);

/** Clé d'appariement d'un nœud parmi ses frères. */
function cle(n: Node): string {
  if (n.nodeType === 3) return '#t';
  if (n.nodeType === 8) return '#c';
  if (n.nodeType !== 1) return `#${n.nodeType}`;
  const el = n as Element;
  const uid = el.getAttribute('data-uid');
  if (uid !== null) return `${el.tagName}#${uid}`;
  const classe = el.getAttribute('class');
  const premiere = classe ? classe.trim().split(/\s+/, 1)[0] : '';
  return `${el.tagName}.${premiere}`;
}

/** Remplace le contenu de « racine » par le HTML donné, en ne touchant que ce qui change. */
export function morpher(racine: Element, html: string): void {
  const modele = document.createElement('template');
  modele.innerHTML = html;
  enfants(racine, modele.content);
  if (fragments.size > FRAGMENTS_MAX) for (const f of fragments.values()) if (f.rendu !== rendus) { fragments.delete(f.html); parId.delete(f.id); }
  rendus++;
}

function attributs(ancien: Element, nouveau: Element): void {
  const garderStyle = ancien.hasAttribute(GARDE_STYLE);
  for (let i = ancien.attributes.length - 1; i >= 0; i--) {
    const a = ancien.attributes[i];
    if (garderStyle && (a.name === 'style' || a.name === GARDE_STYLE)) continue;
    // Un <details> ouvert par le joueur (menu ☰ de la partie) le reste : le rendu ne l'écrit ouvert que s'il l'impose,
    // et le refermait à chaque message du serveur. Les clics à côté le ferment (main.ts).
    if (a.name === 'open' && ancien.tagName === 'DETAILS') continue;
    if (!nouveau.hasAttributeNS(a.namespaceURI, a.localName)) ancien.removeAttributeNS(a.namespaceURI, a.localName);
  }
  for (const a of nouveau.attributes) {
    if (garderStyle && a.name === 'style') continue;
    const avant = ancien.getAttributeNS(a.namespaceURI, a.localName);
    // La marque des animations d'entrée déjà jouées (calmerEntrees de main.ts) reste : la retirer pour la remettre
    // aussitôt faisait recalculer le style de toute la page à chaque clic.
    if (avant !== null && a.name === 'class' && avant === `${a.value} ${DEJA_LA}`) continue;
    if (avant !== a.value) ancien.setAttributeNS(a.namespaceURI, a.name, a.value);
  }
  // Les champs : la valeur affichée n'est pas l'attribut (elle suit la saisie).
  if (ancien instanceof HTMLInputElement && nouveau instanceof HTMLInputElement) {
    if (ancien.type !== 'file' && ancien.value !== nouveau.value) ancien.value = nouveau.value;
    if (ancien.checked !== nouveau.checked) ancien.checked = nouveau.checked;
  } else if (ancien instanceof HTMLTextAreaElement && nouveau instanceof HTMLTextAreaElement) {
    if (ancien.value !== nouveau.value) ancien.value = nouveau.value;
  } else if (ancien instanceof HTMLSelectElement && nouveau instanceof HTMLSelectElement) {
    // Les options sont comparées d'abord (plus bas) : la valeur est remise après, dans enfants().
  }
}

/** Compare un élément de la page à ce que le rendu veut à sa place (fragment ou élément écrit en entier). */
function comparer(ancien: Node, nouveau: Node, f: Fragment | null): void {
  if (!f) { origines.delete(ancien); noeud(ancien, nouveau); return; }
  if (origines.get(ancien) === f) { attributs(ancien as Element, f.modele!); return; }
  // Une copie : ce qui est neuf passe dans la page, le modèle sert encore aux rendus suivants.
  noeud(ancien, f.modele!.cloneNode(true));
  origines.set(ancien, f);
}

function noeud(ancien: Node, nouveau: Node): void {
  if (ancien.nodeType === 1) {
    if (estDessin(ancien as Element)) {
      const avant = modeles.get(ancien);
      if (avant && nouveau.isEqualNode(avant)) return;
      // Copié avant d'être comparé : ses enfants neufs vont passer dans la page.
      modeles.set(ancien, nouveau.cloneNode(true));
    }
    attributs(ancien as Element, nouveau as Element);
    // Le contenu d'un modèle n'est pas parmi ses enfants : on le remplace tel quel.
    if (ancien instanceof HTMLTemplateElement) {
      if (ancien.innerHTML !== (nouveau as HTMLTemplateElement).innerHTML) ancien.innerHTML = (nouveau as HTMLTemplateElement).innerHTML;
      return;
    }
    enfants(ancien as Element, nouveau as Element);
    if (ancien instanceof HTMLSelectElement && nouveau instanceof HTMLSelectElement && ancien.value !== nouveau.value) ancien.value = nouveau.value;
  } else if (ancien.nodeValue !== nouveau.nodeValue) {
    ancien.nodeValue = nouveau.nodeValue;
  }
}

function enfants(ancien: ParentNode & Node, nouveau: ParentNode & Node): void {
  const voulus = Array.from(nouveau.childNodes);
  const anciens = Array.from(ancien.childNodes);
  const frags = voulus.map(fragmentDe);
  const cles = voulus.map((n, i) => frags[i]?.cle ?? cle(n));
  // Raccourci : même nombre d'enfants, mêmes clés dans le même ordre (le cas le plus courant).
  const restants = anciens.filter((n) => !horsRendu(n));
  if (restants.length === voulus.length && restants.every((n, i) => cle(n) === cles[i])) {
    restants.forEach((n, i) => comparer(n, voulus[i], frags[i]));
    return;
  }
  const files = new Map<string, Node[]>();
  for (const n of restants) {
    const k = cle(n);
    const f = files.get(k);
    if (f) f.push(n); else files.set(k, [n]);
  }
  const places: Node[] = voulus.map((v, i) => {
    const vieux = files.get(cles[i])?.shift(), f = frags[i];
    if (vieux) { comparer(vieux, v, f); return vieux; }
    if (f) return neuf(f);
    // Un élément neuf entre tel quel : les repères qu'il contient sont remplacés par leurs éléments.
    if (v.nodeType === 1) for (const r of (v as Element).querySelectorAll('i[data-fragment]')) { const g = fragmentDe(r); if (g) r.replaceWith(neuf(g)); }
    return v;
  });
  // Les anciens nœuds sans pendant partent d'abord : les autres n'ont alors pas à bouger.
  for (const f of files.values()) for (const n of f) n.parentNode?.removeChild(n);
  let curseur: Node | null = ancien.firstChild;
  const suivant = (n: Node | null): Node | null => { while (n && horsRendu(n)) n = n.nextSibling; return n; };
  curseur = suivant(curseur);
  for (const p of places) {
    if (p === curseur) { curseur = suivant(curseur!.nextSibling); continue; }
    ancien.insertBefore(p, curseur);
  }
}
