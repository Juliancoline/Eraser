// Onglet « Jetons » : ce qu'on a décidé pour les pions, les bâtiments et le plateau (décembre 2026).
// Les jetons sont dessinés en direct : l'illustration vient du dessin des cartes (visuels/application),
// les icônes des mots-clés de window.Dessin, les couleurs et les métaux de da/da.json.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const ONGLET_JETONS = { id: 'jetons', titre: 'Jetons',
  icone: '<circle cx="9" cy="10" r="6"/><rect x="12" y="13" width="10" height="7" rx="1.5"/>' };

const SECTIONS = [
  ['pions', 'Les pions'], ['mots', 'Les mots-clés'], ['camps', 'À qui est le pion'], ['batiments', 'Les bâtiments'], ['empereurs', 'Les Empereurs'], ['noms', 'Les noms'], ['plateau', 'Sur le plateau'],
];
const METAL = { Commun: 'fer', Rare: 'cuivre', 'Épique': 'or' };
const RARETE = { Commun: 'Commune', Rare: 'Rare', 'Épique': 'Épique' };
// Place des dessins des mots-clés, en fraction du pion : [x, y, côté] pour chacun.
const DISPOS = {
  1: [[0, 0, 0.62]],
  2: [[-0.2, 0, 0.38], [0.2, 0, 0.38]],
  3: [[-0.18, -0.11, 0.34], [0.18, -0.11, 0.34], [0, 0.245, 0.34]],
  4: [[-0.162, -0.162, 0.31], [0.162, -0.162, 0.31], [-0.162, 0.162, 0.31], [0.162, 0.162, 0.31]],
};

const texte = `<p class="surtitre">Décidé ensemble</p><h1>Les jetons</h1>
  <p class="chapeau">Les pions, les bâtiments et les Empereurs tels qu'on les a choisis, dessinés en direct à partir des cartes. Ils remplaceront ceux de l'onglet « Plateau et pions », qui montre le jeu d'aujourd'hui.</p>
  <section class="bloc" id="jetons-pions"><h2>Les pions</h2>
    <p class="jt-regle">Le pion montre l'image de sa carte. Autour, un seul trait du métal de rareté : fer pour une commune, cuivre pour une rare, or pour une épique. Pas d'autre contour. L'ATK est à gauche, les PV à droite.</p>
    <div class="jt-scene" data-jetons="pions"></div></section>
  <section class="bloc" id="jetons-mots"><h2>Les mots-clés</h2>
    <p class="jt-regle">Les dessins des mots-clés sont au centre, le plus grand possible, cernés d'encre pour rester nets sur l'image, sans fond assombri. Un seul prend presque tout le pion ; deux se mettent côte à côte ; trois, deux au-dessus et un dessous ; quatre, en carré.</p>
    <div class="jt-scene" data-jetons="mots"></div></section>
  <section class="bloc" id="jetons-camps"><h2>À qui est le pion</h2>
    <p class="jt-regle">Le jeton a une épaisseur : sa tranche dépasse du côté de son joueur. Blanche vers le bas pour le joueur du bas, noire vers le haut pour le joueur du haut, sans ombre ni contour. La tranche blanche est un peu plus fine que la noire (7 % du pion contre 10 %) : sur le plateau sombre, le blanc paraît plus grand, et ainsi les deux semblent égales à l'œil.</p>
    <div class="jt-scene" data-jetons="camps"></div></section>
  <section class="bloc" id="jetons-batiments"><h2>Les bâtiments</h2>
    <p class="jt-regle">Le bâtiment est une plaque plus large que haute, de la forme de sa niche, faite de la même matière que les pions : l'image de la carte, le trait de rareté, la tranche de son joueur. Les 3 losanges disent le niveau et se remplissent du métal de rareté ; les PV sont à droite.</p>
    <div class="jt-scene" data-jetons="batiments"></div></section>
  <section class="bloc" id="jetons-empereurs"><h2>Les Empereurs</h2>
    <p class="jt-regle">L'Empereur a sa propre forme : un écu, qu'on ne confond avec aucun pion rond. Comme il n'a pas de carte, son fond est peint aux couleurs d'un deck, avec une couronne d'or au centre ; son trait est toujours en or. Il a la tranche de son joueur, comme les pions, 1 ATK à gauche et 10 PV à droite. Reste à décider comment on choisit sa couleur.</p>
    <div class="jt-scene" data-jetons="empereurs"></div>
    <p class="jt-regle">Toi seul sais lequel est le vrai : une étoile en bas pour le vrai, un masque pour le leurre. L'adversaire voit deux écus identiques, sans marque.</p>
    <div class="jt-scene" data-jetons="empereurs-marques"></div></section>
  <section class="bloc" id="jetons-noms"><h2>Les noms</h2>
    <p class="jt-regle">Le plateau reste nu. Le nom d'un pion ou d'un bâtiment s'affiche au-dessus de lui quand on le survole (ou qu'on le touche, sur téléphone). En maintenant la touche Maj, tous les noms s'affichent d'un coup. Le nom est raccourci à sa première partie : « Mélène - Mère des Natures » devient « Mélène ».</p>
    <p class="jt-regle"><button type="button" class="btn" id="jt-tous" aria-pressed="false">Montrer tous les noms</button> <span class="note">ou maintenez Maj. Essayez aussi sur le plateau ci-dessous.</span></p>
    <div class="jt-scene jt-avec-noms" data-jetons="noms"></div></section>
  <section class="bloc" id="jetons-plateau"><h2>Sur le plateau</h2>
    <p class="jt-regle">La table d'encre : les cases de l'encre des cartes, à fines hachures dans les zones de déploiement, un filet d'or. Les bâtiments dans leurs niches, au-dessus et au-dessous du plateau.</p>
    <div class="jt-plateau-cadre jt-avec-noms" data-jetons="plateau"></div></section>`;

export function monterJetons() {
  const vue = document.getElementById('vue-jetons');
  vue.innerHTML = texte;
  document.getElementById('sous-jetons').innerHTML = SECTIONS.map(([k, t]) => `<a href="#jetons-${k}">${t}</a>`).join('');
  const ic = document.querySelector('[data-icone="jetons"]'); if (ic) ic.innerHTML = ONGLET_JETONS.icone;
  // Tous les noms : le bouton, ou la touche Maj maintenue.
  const tous = (on) => { vue.classList.toggle('jt-noms-tous', on); document.getElementById('jt-tous')?.setAttribute('aria-pressed', String(on)); };
  vue.addEventListener('click', (e) => { if (e.target.closest('#jt-tous')) tous(!vue.classList.contains('jt-noms-tous')); });
  let parMaj = false;
  addEventListener('keydown', (e) => { if (e.key === 'Shift' && !vue.hidden && !vue.classList.contains('jt-noms-tous')) { parMaj = true; tous(true); } });
  addEventListener('keyup', (e) => { if (e.key === 'Shift' && parMaj) { parMaj = false; tous(false); } });
  addEventListener('blur', () => { if (parMaj) { parMaj = false; tous(false); } });
  let fait = null;
  const dessiner = () => { if (!vue.hidden) fait ??= remplir(vue).catch((e) => { console.error(e); fait = null; }); return fait; };
  return { dessiner };
}

async function remplir(vue) {
  const [lib, modeles, da] = await Promise.all([import('../visuels/application/cartes.js'),
    fetch('commun/cartes.json').then((r) => r.json()), fetch('da/da.json').then((r) => r.json())]);
  const D = window.Dessin;
  const CAM = Object.fromEntries(da.decks.map((d) => [d.id, Object.fromEntries(d.camaieu.map((c) => [c.role, c.hex]))]));
  const MET = Object.fromEntries(da.metaux.map((m) => [m.id, m.stops]));
  const metal = (id) => MET[id].map((h, i) => `--m${i + 1}:${h}`).join(';');
  const arts = {};
  const art = (m) => (arts[m.id] ??= lib.carteHtml(lib.ficheModele(m), { largeur: '100%' }));
  const par = (id) => modeles.find((m) => m.id === id);
  const deck = (m) => (CAM[m.deck] ? m.deck : 'universelles');
  const dessins = (mots) => (DISPOS[mots.length] ?? []).map(([x, y, c], i) => `<span class="jt-mc" style="left:${50 + x * 100}%;top:${50 + y * 100}%;width:${c * 100}%;height:${c * 100}%">${D.iconeMotCle(mots[i], 'ebene')}</span>`).join('');
  const taille = (t) => (t ? `--t:${t}px;` : '');
  const nom = (m) => `<span class="jt-nom">${esc(String(m.nom).split(/ - |, /)[0])}</span>`;

  // Un pion : m = la carte, camp = 'bas' (joueur du bas, blanc) ou 'haut' (joueur du haut, noir).
  const pion = (m, { camp = 'bas', t, mots = m.motsCles ?? [] } = {}) =>
    `<div class="jt-p ${camp}" style="${taille(t)}--d:${CAM[deck(m)]['Ombre']};${metal(METAL[m.rarete])}" role="img" aria-label="${esc(m.nom)}"><i class="jt-so"></i><i class="jt-tr"></i><div class="jt-im"><div>${art(m)}</div></div>${dessins(mots)}${nom(m)}<b class="jt-n jt-atk">${esc(m.atk ?? '')}</b><b class="jt-n jt-pv">${esc(m.pv ?? '')}</b></div>`;
  const batiment = (m, { camp = 'bas', t, niveau = 1 } = {}) =>
    `<div class="jt-p jt-b ${camp}" style="${taille(t)}--d:${CAM[deck(m)]['Ombre']};${metal(METAL[m.rarete])}" role="img" aria-label="${esc(m.nom)}, niveau ${niveau}"><i class="jt-so"></i><i class="jt-tr"></i><div class="jt-im"><div>${art(m)}</div></div><span class="jt-niv">${[1, 2, 3].map((n) => `<i class="${n <= niveau ? 'on' : ''}"></i>`).join('')}</span>${nom(m)}<b class="jt-n jt-pv">${esc(m.pv ?? '')}</b></div>`;
  const fig = (html, titre, legende) => `<figure>${html}<figcaption>${titre ? `<b>${esc(titre)}</b>` : ''}${esc(legende ?? '')}</figcaption></figure>`;

  // L'Empereur : un écu au fond peint à la couleur d'un deck, une couronne d'or, le trait d'or.
  const OR = MET.or;
  const modeleEmp = par('hera-chevalier') ?? modeles[0];
  const artEmp = {};
  let nc = 0;
  const couronne = () => { const g = 'jt-or-' + (nc++);
    return `<svg viewBox="-23 -21 46 38" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1">${OR.map((c, i) => `<stop offset="${i / (OR.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient></defs><path d="M-17 10 L-19 -12 L-8.5 -2 L0 -16 L8.5 -2 L19 -12 L17 10 Q0 14 -17 10Z" fill="url(#${g})" stroke="#191817" stroke-width="1.6" stroke-linejoin="round"/><circle cx="0" cy="-16.5" r="2.6" fill="url(#${g})" stroke="#191817"/><circle cx="-19" cy="-12.5" r="2.2" fill="url(#${g})" stroke="#191817"/><circle cx="19" cy="-12.5" r="2.2" fill="url(#${g})" stroke="#191817"/><rect x="-15" y="3" width="30" height="3.5" fill="${OR[3]}" opacity=".7"/></svg>`; };
  const MARQUE = {
    vrai: `<svg viewBox="-12 -12 24 24" aria-hidden="true"><circle r="11" fill="#191817" stroke="${OR[0]}" stroke-width="1.5"/><path transform="scale(1.28) translate(0 .4)" d="M0 -6 L1.8 -1.9 L6 -1.5 L2.8 1.4 L3.8 5.6 L0 3.3 L-3.8 5.6 L-2.8 1.4 L-6 -1.5 L-1.8 -1.9Z" fill="${OR[2]}" stroke="${OR[0]}" stroke-width=".5"/></svg>`,
    leurre: `<svg viewBox="-12 -12 24 24" aria-hidden="true"><circle r="11" fill="#191817" stroke="#D1C6B4" stroke-width="1.5"/><g transform="scale(1.12)"><path d="M-7 -1.6 Q-7 -4 -4.2 -4 Q-1.6 -4 0 -2.4 Q1.6 -4 4.2 -4 Q7 -4 7 -1.6 Q7 3 3.7 3 Q1.5 3 0 1 Q-1.5 3 -3.7 3 Q-7 3 -7 -1.6Z" fill="#FAF7EF" stroke="#D1C6B4" stroke-width=".5"/><ellipse cx="-3.5" cy="-.7" rx="1.9" ry="1.3" fill="#191817"/><ellipse cx="3.5" cy="-.7" rx="1.9" ry="1.3" fill="#191817"/></g></svg>`,
  };
  const empereur = (d, { camp = 'bas', t, marque = null } = {}) => {
    artEmp[d] ??= lib.carteHtml(lib.ficheModele({ ...modeleEmp, id: 'empereur-' + d, nom: 'Empereur', deck: d, rarete: 'Épique', coutFaveurs: {}, motsCles: [] }), { largeur: '100%' });
    return `<div class="jt-p jt-e ${camp}" style="${taille(t)}--d:${CAM[d]['Ombre']};${metal('or')}" role="img" aria-label="Empereur${marque ? (marque === 'vrai' ? ', le vrai' : ', le leurre') : ''}"><i class="jt-so"></i><i class="jt-tr"></i><div class="jt-im"><div>${artEmp[d]}</div></div><span class="jt-cour">${couronne()}</span>${marque ? `<span class="jt-marque">${MARQUE[marque]}</span>` : ''}<span class="jt-nom">Empereur</span><b class="jt-n jt-atk">1</b><b class="jt-n jt-pv">10</b></div>`;
  };
  const DECKS = [['khim_tay', 'Khim Tay'], ['hera', 'Héra'], ['filitus', 'Filitus'], ['renanda', 'Renanda'], ['universelles', 'Universelles']];

  const pions = modeles.filter((m) => m.categorie === 'Pion');
  const bats = modeles.filter((m) => m.categorie === 'Bâtiment');
  const remplir1 = (k, html) => { const el = vue.querySelector(`[data-jetons="${k}"]`); if (el) el.innerHTML = html; };

  remplir1('pions', pions.map((m) => fig(pion(m), m.nom, `${RARETE[m.rarete]} · ${METAL[m.rarete]}`)).join(''));

  const exemple = par('hera-chevalier') ?? pions[0];
  const MOTS = [['Vol'], ['Vol', 'Bouclier'], ['Riposte', 'Explosif', 'Rapide'], ['Blindé', 'Magnétique', 'Ancré', 'Bouclier']];
  remplir1('mots', MOTS.map((mots) => fig(pion(exemple, { mots }), '', `${mots.length} mot${mots.length > 1 ? 's' : ''}-clé${mots.length > 1 ? 's' : ''}`)).join('')
    + fig(`<div style="display:flex;gap:6px">${MOTS.map((mots) => pion(exemple, { mots, t: 58 })).join('')}</div>`, '', 'À la taille d\'une case'));

  const sarar = par('khim-tay-sarar') ?? pions[0], nav = par('renanda-navigatrice-des-brumes') ?? pions[1];
  remplir1('camps', fig(pion(sarar), 'Joueur du bas', 'Tranche blanche, vers le bas') + fig(pion(sarar, { camp: 'haut' }), 'Joueur du haut', 'Tranche noire, vers le haut')
    + fig(`<div style="display:grid;grid-template-columns:repeat(2,64px);gap:3px;padding:6px;background:#141312;border-radius:6px">${[[nav, 'haut'], [sarar, 'haut'], [sarar, 'bas'], [nav, 'bas']].map(([m, c]) => `<i style="display:grid;place-items:center;height:64px;background:#2C2925;border-radius:3px">${pion(m, { camp: c, t: 58 })}</i>`).join('')}</div>`, '', 'Sur le plateau'));

  remplir1('batiments', bats.map((m, i) => fig(batiment(m, { niveau: i + 1, t: 160 }), m.nom, `${RARETE[m.rarete]} · niveau ${i + 1}`)).join('')
    + (bats[0] ? fig(batiment(bats[0], { camp: 'haut', niveau: 2, t: 160 }), 'Au joueur du haut', 'Tranche noire, losanges en bas') : ''));

  // Le plateau, les pions mélangés comme en pleine partie : [colonne, ligne, camp, carte].
  const P = [[1, 0, 'haut', 'filitus-hal-go-le-batisseur'], [5, 0, 'haut', 'khim-tay-sarar'], [2, 1, 'haut', 'hera-chevalier'], [6, 1, 'haut', 'renanda-navigatrice-des-brumes'],
    [4, 2, 'haut', 'khim-tay-premiere-epee-de-naa-dry'], [0, 3, 'haut', 'universelles-assassin-royal'], [3, 3, 'bas', 'renanda-navigatrice-des-brumes'],
    [5, 4, 'haut', 'hera-chevalier'], [2, 4, 'bas', 'khim-tay-sarar'], [6, 5, 'bas', 'universelles-assassin-royal'], [1, 5, 'bas', 'hera-chevalier'],
    [3, 6, 'bas', 'filitus-hal-go-le-batisseur'], [5, 6, 'bas', 'khim-tay-premiere-epee-de-naa-dry'], [0, 7, 'bas', 'renanda-navigatrice-des-brumes'], [4, 7, 'bas', 'hera-chevalier']];
  const B = { haut: { 1: [2, 3], 4: [0, 1], 6: [1, 2] }, bas: { 2: [1, 1], 5: [2, 2], 7: [0, 3] } };
  const niches = (camp) => `<div class="rang">${Array.from({ length: 8 }, (_, x) => { const b = B[camp][x], m = b && bats[b[0]];
    return `<div class="niche">${m ? batiment(m, { camp, niveau: b[1] }) : ''}</div>`; }).join('')}</div>`;
  const E = [[3, 0, 'haut', 'renanda', null], [0, 1, 'haut', 'renanda', null], [2, 7, 'bas', 'filitus', 'vrai'], [6, 7, 'bas', 'filitus', 'leurre']];
  let s = niches('haut');
  for (let y = 0; y < 8; y++) {
    if (y === 2 || y === 6) s += '<div class="sep"></div>';
    s += `<div class="rang">${Array.from({ length: 8 }, (_, x) => { const p = P.find((q) => q[0] === x && q[1] === y), m = p && par(p[3]), e = E.find((q) => q[0] === x && q[1] === y);
      return `<div class="case ${y < 2 || y > 5 ? 'dep' : ''}">${m ? pion(m, { camp: p[2] }) : e ? empereur(e[3], { camp: e[2], marque: e[4] }) : ''}</div>`; }).join('')}</div>`;
  }
  remplir1('empereurs', DECKS.map(([d, n]) => fig(empereur(d), n, '')).join(''));
  remplir1('empereurs-marques', fig(empereur('filitus', { marque: 'vrai' }), 'Ton vrai', 'Étoile, pour toi seul') + fig(empereur('filitus', { marque: 'leurre' }), 'Ton leurre', 'Masque, pour toi seul')
    + fig(empereur('renanda', { camp: 'haut' }), 'Chez l\'adversaire', 'Vrai ou leurre ?'));
  const NP = [[1, 'haut', 'filitus-hal-go-le-batisseur'], [3, 'haut', 'khim-tay-premiere-epee-de-naa-dry'], [5, 'bas', 'hera-chevalier'], [7, 'haut', 'universelles-assassin-royal'], [9, 'bas', 'khim-tay-sarar'], [11, 'bas', 'renanda-navigatrice-des-brumes']];
  remplir1('noms', `<div class="jt-patch">${Array.from({ length: 15 }, (_, i) => { const p = NP.find((q) => q[0] === i), m = p && par(p[2]); return `<i>${m ? pion(m, { camp: p[1] }) : ''}</i>`; }).join('')}</div>`);
  remplir1('plateau', `<div class="jt-plat">${s}${niches('bas')}</div>`);
}
