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

/**
 * Dessins (cartes et jetons) déjà comparés : le modèle dont chacun vient. Ils font plus de la moitié de la page et ne
 * changent presque jamais ; un même modèle au rendu suivant, et tout leur contenu est sauté d'un coup (29/12/2026).
 */
const modeles = new WeakMap<Node, Node>();
const estDessin = (n: Element): boolean => n.localName === 'svg' || !!n.parentElement?.classList.contains('carte-jeu');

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
    if (ancien.getAttributeNS(a.namespaceURI, a.localName) !== a.value) ancien.setAttributeNS(a.namespaceURI, a.name, a.value);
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
  // Raccourci : même nombre d'enfants, mêmes clés dans le même ordre (le cas le plus courant).
  const restants = anciens.filter((n) => !horsRendu(n));
  if (restants.length === voulus.length && restants.every((n, i) => cle(n) === cle(voulus[i]))) {
    restants.forEach((n, i) => noeud(n, voulus[i]));
    return;
  }
  const files = new Map<string, Node[]>();
  for (const n of restants) {
    const k = cle(n);
    const f = files.get(k);
    if (f) f.push(n); else files.set(k, [n]);
  }
  const places: Node[] = voulus.map((v) => {
    const vieux = files.get(cle(v))?.shift();
    if (vieux) { noeud(vieux, v); return vieux; }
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
