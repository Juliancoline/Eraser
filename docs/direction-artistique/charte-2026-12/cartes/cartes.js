// \0cartes-legeres
var e = {
	khim_tay: "Khim Tay",
	hera: "Héra",
	filitus: "Filitus",
	renanda: "Renanda"
}, t = {
	riposteSiMort: !0,
	caseDetruiteBloqueTir: !1,
	piocheDepart: "normale",
	cartesDepart: 3,
	chronoSecondes: null,
	doubleMortEmpereurs: "nul",
	magnetiqueAllies: !1,
	dollarsDepart: 2,
	gainParTour: 1,
	deplacementsParTour: 3,
	tailleMainMax: 5,
	cartesRegardees: 3,
	rangeesDeploiement: 2,
	coutAmelioration: {
		2: 2,
		3: 4
	},
	empereur: {
		atk: 1,
		pv: 10,
		deplacement: "1 H V D",
		portee: "1 H V D"
	},
	premierJoueur: null,
	tourLibre: !0,
	piocheAvantTout: !0,
	faveurALaPioche: 1,
	faveurMainDepart: !0,
	rerollsDepart: 2,
	piocheDepartALaSuite: !0,
	actifsPionsParTour: 1,
	actifsBatimentsParTour: 1,
	rangeesPionsBatiments: 4,
	bacASable: !1,
	entreeParCaseTraversee: !0,
	distanceEffets: "manhattan",
	batimentsAPortee: !0,
	quetes: "joueur"
}, n = [
	"khim_tay",
	"hera",
	"filitus",
	"renanda"
], r = "#1e1712", i = "#e4d6b6", a = "#efe5cc", o = "#d9c8a2", s = "#7a4b22", c = "#c9a96a", l = "#f4dd96", u = "#42612a", d = "#7d1f28", f = {
	khim_tay: {
		base: "#4e3570",
		fonce: "#2a1c3e",
		clair: "#b9a9b4",
		milieu: "#3a2a52"
	},
	hera: {
		base: "#7d1f28",
		fonce: "#431015",
		clair: "#c9a196",
		milieu: "#5e1820"
	},
	filitus: {
		base: "#42612a",
		fonce: "#233517",
		clair: "#b2b48e",
		milieu: "#33491f"
	},
	renanda: {
		base: "#1f5a5e",
		fonce: "#0f3033",
		clair: "#a9b4a2",
		milieu: "#184548"
	},
	universelles: {
		base: "#6b4a2e",
		fonce: "#3a2817",
		clair: "#c7ae8e",
		milieu: "#523822"
	},
	neutre: {
		base: "#c49a3e",
		fonce: "#3e2208",
		clair: "#f4dd96",
		milieu: "#7a4b22"
	}
}, p = "font-family:'IM Fell English SC',serif;", m = "font-family:'EB Garamond',serif;", h = (e) => Number(e.toFixed(2)), g = (e, ...t) => `${e}-${t.join("-").replace(/[^\w-]/g, "_")}`, _ = (e) => e.join("-");
function v(e, t) {
	let n = e.length;
	return e.map((e, r) => `<stop offset="${h(r / n)}" stop-color="${f[e][t]}"/><stop offset="${h((r + 1) / n)}" stop-color="${f[e][t]}"/>`).join("");
}
function ee() {
	let e = [["universelles"]];
	for (let t = 1; t < 1 << n.length; t++) e.push(n.filter((e, n) => t & 1 << n));
	return e;
}
function te() {
	let e = "\n<radialGradient id=\"e-vig\" cx=\".5\" cy=\".45\" r=\".75\"><stop offset=\".55\" stop-color=\"#5a3c14\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#5a3c14\" stop-opacity=\".38\"/></radialGradient>\n<radialGradient id=\"e-vig-dos\" cx=\".5\" cy=\".5\" r=\".72\"><stop offset=\".5\" stop-color=\"#000\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#000\" stop-opacity=\".45\"/></radialGradient>\n<radialGradient id=\"e-piece\" cx=\".35\" cy=\".3\" r=\".8\"><stop offset=\"0\" stop-color=\"#ecd08a\"/><stop offset=\".6\" stop-color=\"#b08a3a\"/><stop offset=\"1\" stop-color=\"#6e4f18\"/></radialGradient>\n<linearGradient id=\"e-acier\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#8f897d\"/><stop offset=\".45\" stop-color=\"#ece7da\"/><stop offset=\"1\" stop-color=\"#7a7468\"/></linearGradient>\n<linearGradient id=\"e-fer\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#7a766e\"/><stop offset=\"1\" stop-color=\"#2a2622\"/></linearGradient>\n<linearGradient id=\"e-rouge\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#b84650\"/><stop offset=\"1\" stop-color=\"#4a0e14\"/></linearGradient>\n<linearGradient id=\"e-etain\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#b4aea4\"/><stop offset=\".5\" stop-color=\"#7f786e\"/><stop offset=\"1\" stop-color=\"#4f4a43\"/></linearGradient>\n<linearGradient id=\"e-argent\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#f2f4f5\"/><stop offset=\".5\" stop-color=\"#b9c1c7\"/><stop offset=\"1\" stop-color=\"#6f7a82\"/></linearGradient>\n<linearGradient id=\"e-or\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#f4dd96\"/><stop offset=\".5\" stop-color=\"#c49a3e\"/><stop offset=\"1\" stop-color=\"#6e4f18\"/></linearGradient>\n<linearGradient id=\"e-bronze\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#c08a52\"/><stop offset=\".55\" stop-color=\"#7a4b22\"/><stop offset=\"1\" stop-color=\"#3e2208\"/></linearGradient>\n<radialGradient id=\"e-halo\"><stop offset=\"0\" stop-color=\"#f4dd96\" stop-opacity=\".75\"/><stop offset=\".6\" stop-color=\"#f4dd96\" stop-opacity=\".25\"/><stop offset=\"1\" stop-color=\"#f4dd96\" stop-opacity=\"0\"/></radialGradient>\n<radialGradient id=\"e-ivoire\" cx=\".38\" cy=\".32\" r=\".75\"><stop offset=\"0\" stop-color=\"#fffaf0\"/><stop offset=\".55\" stop-color=\"#e8dbbb\"/><stop offset=\"1\" stop-color=\"#a8935f\"/></radialGradient>\n<radialGradient id=\"e-ebene\" cx=\".38\" cy=\".32\" r=\".75\"><stop offset=\"0\" stop-color=\"#7a6556\"/><stop offset=\".55\" stop-color=\"#33281f\"/><stop offset=\"1\" stop-color=\"#0c0807\"/></radialGradient>\n<radialGradient id=\"e-reflet\" cx=\".38\" cy=\".32\" r=\".75\"><stop offset=\"0\" stop-color=\"#fff\" stop-opacity=\".35\"/><stop offset=\".55\" stop-color=\"#fff\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#000\" stop-opacity=\".45\"/></radialGradient>\n<linearGradient id=\"e-reflet-carre\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#fff\" stop-opacity=\".3\"/><stop offset=\".5\" stop-color=\"#fff\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#000\" stop-opacity=\".4\"/></linearGradient>\n<linearGradient id=\"e-ivoire-carre\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#fffaf0\"/><stop offset=\".6\" stop-color=\"#e8dbbb\"/><stop offset=\"1\" stop-color=\"#b9a370\"/></linearGradient>\n<linearGradient id=\"e-ebene-carre\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#6a5648\"/><stop offset=\".6\" stop-color=\"#33281f\"/><stop offset=\"1\" stop-color=\"#0c0807\"/></linearGradient>\n<filter id=\"e-rugueux\" x=\"-10%\" y=\"-10%\" width=\"120%\" height=\"120%\"><feTurbulence type=\"fractalNoise\" baseFrequency=\".09\" numOctaves=\"2\" seed=\"3\" result=\"n\"/><feDisplacementMap in=\"SourceGraphic\" in2=\"n\" scale=\"3.2\"/></filter>\n<linearGradient id=\"e-cadre-neutre\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#f4dd96\"/><stop offset=\".5\" stop-color=\"#c49a3e\"/><stop offset=\"1\" stop-color=\"#6e4f18\"/></linearGradient>\n<linearGradient id=\"e-cartouche-neutre\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#7a4b22\"/><stop offset=\"1\" stop-color=\"#3e2208\"/></linearGradient>\n<linearGradient id=\"e-illus-neutre\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#7a4b22\"/><stop offset=\"1\" stop-color=\"#3e2208\"/></linearGradient>";
	for (let t of ee()) {
		let n = _(t);
		e += `<linearGradient id="e-cadre-${n}" x1="0" y1="0" x2="1" y2="1">${v(t, "base")}</linearGradient>`, e += `<linearGradient id="e-cartouche-${n}" x1="0" y1="0" x2="1" y2="0">${v(t, "base")}</linearGradient>`, e += `<linearGradient id="e-illus-${n}" x1="0" y1="0" x2="1" y2="1">${t.length > 1 ? v(t, "fonce") : `<stop offset="0" stop-color="${f[t[0]].milieu}"/><stop offset="1" stop-color="${f[t[0]].fonce}"/>`}</linearGradient>`;
	}
	for (let t of Object.keys(f)) {
		let n = f[t].clair;
		e += `<pattern id="e-hachures-${t}" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="4" stroke="${n}" stroke-width=".55" stroke-opacity=".16"/></pattern>`, e += `<pattern id="e-pierres-${t}" width="24" height="12" patternUnits="userSpaceOnUse"><rect width="24" height="12" fill="none" stroke="${n}" stroke-opacity=".14" stroke-width=".8"/><line x1="12" y1="0" x2="12" y2="6" stroke="${n}" stroke-opacity=".14"/></pattern>`;
	}
	return e;
}
function ne() {
	if (typeof document > "u" || document.getElementById("dessins-eraser")) return;
	let e = document.createElement("div");
	e.id = "dessins-eraser", e.setAttribute("aria-hidden", "true"), e.style.cssText = "position:absolute;width:0;height:0;overflow:hidden", e.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0"><defs>${te()}</defs></svg>`, document.body.prepend(e);
	let t = document.documentElement.style;
	t.setProperty("--grain-parchemin", ie(200, [
		82,
		56,
		26
	], .3, 11)), t.setProperty("--grain-sombre", ie(160, [
		255,
		242,
		217
	], .07, 23));
}
function re(e, t) {
	ne();
	let n = document.querySelector("#dessins-eraser defs");
	if (!n) return;
	let r = document.createElement("template");
	r.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg"><g id="${e}">${t}</g></svg>`;
	let i = r.content.querySelector("g");
	i && n.append(i);
}
function ie(e, [t, n, r], i, a) {
	let o = document.createElement("canvas");
	o.width = o.height = e;
	let s = o.getContext("2d");
	if (!s) return "none";
	let c = s.createImageData(e, e), l = a, u = () => (l = l * 16807 % 0x7fffffff, (l - 1) / 0x7ffffffe);
	for (let a = 0; a < e * e; a++) c.data[a * 4] = t, c.data[a * 4 + 1] = n, c.data[a * 4 + 2] = r, c.data[a * 4 + 3] = Math.round(255 * i * u() * u() * 2);
	return s.putImageData(c, 0, 0), `url(${o.toDataURL("image/png")})`;
}
function y(e, t, n = "", r = "") {
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${e}"${n ? ` class="${n}"` : ""}${r ? ` ${r}` : ""} aria-hidden="true" focusable="false">${t}</svg>`;
}
var ae = (e, t) => `<g transform="translate(50 54) rotate(${t})"><path d="M-6.5 12 L-6.5 -34 L0 -46 L6.5 -34 L6.5 12Z" fill="${e}"/><path d="M-18 11 H18 V19 H-18Z" fill="${e}"/><rect x="-4" y="19" width="8" height="13" fill="${e}"/><circle cx="0" cy="36" r="6" fill="${e}"/></g>`, oe = Object.keys({
	Rapide: (e) => `<path d="M14 22 L46 50 L14 78 L14 62 L28 50 L14 38Z M44 22 L76 50 L44 78 L44 62 L58 50 L44 38Z" fill="${e}"/><path d="M74 22 L90 50 L74 78 L74 66 L82 50 L74 34Z" fill="${e}" opacity=".55"/>`,
	Riposte: (e) => `<path d="M30 78 L70 38 L80 30 L72 42 L36 84Z" fill="${e}"/><path d="M24 72 L42 90" stroke="${e}" stroke-width="7" stroke-linecap="round"/><path d="M30 84 L18 96" stroke="${e}" stroke-width="7" stroke-linecap="round"/><path d="M86 52 C92 30 78 12 56 12 C42 12 30 20 26 32" fill="none" stroke="${e}" stroke-width="8" stroke-linecap="round"/><path d="M12 28 L36 24 L28 46Z" fill="${e}"/>`,
	Bouclier: (e, t) => `<path d="M50 8 L86 20 V44 C86 68 70 84 50 94 C30 84 14 68 14 44 V20Z" fill="${e}"/><path d="M50 18 L76 27 V44 C76 62 65 75 50 83Z" fill="${t}" opacity=".35"/>`,
	Camouflage: (e) => `<path d="M10 48 C28 72 72 72 90 48" fill="none" stroke="${e}" stroke-width="7" stroke-linecap="round"/><path d="M22 62 L14 74 M38 69 L34 83 M62 69 L66 83 M78 62 L86 74" stroke="${e}" stroke-width="6" stroke-linecap="round"/><path d="M14 30 L86 30" stroke="${e}" stroke-width="5" stroke-linecap="round" opacity=".5" stroke-dasharray="8 7"/>`,
	Vol: (e, t) => `<path d="M10 70 C20 40 44 22 90 14 C80 24 74 30 70 34 C78 34 84 34 88 36 C80 42 72 46 64 48 C70 50 76 52 80 54 C70 60 58 62 48 62 C40 70 28 76 10 70Z" fill="${e}"/><path d="M24 64 C38 54 52 46 76 26" stroke="${t}" stroke-width="2" fill="none" opacity=".5"/>`,
	Explosif: (e, t) => `<circle cx="44" cy="58" r="30" fill="${e}"/><rect x="50" y="22" width="16" height="12" rx="2" transform="rotate(35 58 28)" fill="${e}"/><path d="M64 22 C68 14 74 12 80 14" fill="none" stroke="${e}" stroke-width="4" stroke-linecap="round"/><path d="M84 4 L86 12 L94 12 L88 17 L91 25 L84 20 L77 25 L80 17 L74 12 L82 12Z" fill="${e}"/><ellipse cx="34" cy="48" rx="8" ry="5" fill="${t}" opacity=".4" transform="rotate(-35 34 48)"/>`,
	"Double attaque": (e) => ae(e, -35) + ae(e, 35),
	Scan: (e, t) => `<path d="M6 50 C24 22 76 22 94 50 C76 78 24 78 6 50Z" fill="${e}"/><circle cx="50" cy="50" r="17" fill="${t}"/><circle cx="50" cy="50" r="10" fill="${e}"/><circle cx="45" cy="45" r="3.5" fill="${t}"/>`,
	"Rayon X": (e, t) => `<path d="M6 50 C18 32 38 26 50 26 C62 26 82 32 94 50 C82 68 62 74 50 74 C38 74 18 68 6 50Z" fill="${e}"/><circle cx="50" cy="50" r="13" fill="${t}"/><circle cx="50" cy="50" r="6" fill="${e}"/><path d="M50 4 V18 M50 82 V96 M18 12 L26 24 M82 12 L74 24 M18 88 L26 76 M82 88 L74 76" stroke="${e}" stroke-width="5" stroke-linecap="round"/>`,
	Ancré: (e) => `<circle cx="50" cy="16" r="8" fill="none" stroke="${e}" stroke-width="6"/><rect x="46" y="24" width="8" height="58" fill="${e}"/><rect x="30" y="34" width="40" height="7" rx="2" fill="${e}"/><path d="M14 58 L24 52 L26 62 C28 76 38 84 50 84 C62 84 72 76 74 62 L76 52 L86 58 L82 64 C78 82 66 94 50 94 C34 94 22 82 18 64Z" fill="${e}"/>`,
	Blindé: (e, t) => `<path d="M18 12 H82 L90 24 V76 L82 88 H18 L10 76 V24Z" fill="${e}"/><path d="M22 44 H78 M22 58 H78" stroke="${t}" stroke-width="3" opacity=".55"/>` + [
		[22, 22],
		[78, 22],
		[22, 78],
		[78, 78],
		[50, 22],
		[50, 78]
	].map(([e, n]) => `<circle cx="${e}" cy="${n}" r="4.5" fill="${t}" opacity=".75"/>`).join(""),
	Magnétique: (e, t) => `<path d="M20 12 H40 V52 C40 58 44 62 50 62 C56 62 60 58 60 52 V12 H80 V52 C80 70 66 84 50 84 C34 84 20 70 20 52Z" fill="${e}"/><rect x="20" y="12" width="20" height="12" fill="${t}" opacity=".55"/><rect x="60" y="12" width="20" height="12" fill="${t}" opacity=".55"/><path d="M8 92 L16 84 M92 92 L84 84 M50 98 V90" stroke="${e}" stroke-width="4" stroke-linecap="round"/>`
}), se = (e, t, n, r, i) => `<path transform="translate(${e} ${t}) rotate(${i})" d="M${-r / 2} 4 C${-r / 2} ${-n * .5} ${-r * .46} ${-n * .85} ${-r * .32} ${-n + r * .3} C${-r * .22} ${-n - r * .12} ${r * .22} ${-n - r * .12} ${r * .32} ${-n + r * .3} C${r * .46} ${-n * .85} ${r / 2} ${-n * .5} ${r / 2} 4Z"/>`, ce = (e, t, n, r, i, a) => `<line transform="translate(${e} ${t}) rotate(${r})" x1="-6" y1="${-n * i}" x2="6" y2="${-n * i}" stroke="${a}" stroke-width="1.4"/>`, le = [
	[
		66.5,
		53,
		23,
		7.8,
		26
	],
	[
		59,
		48.5,
		31,
		8.6,
		10
	],
	[
		50.5,
		47.5,
		35,
		9,
		-1
	],
	[
		42,
		48.5,
		31,
		8.8,
		-13
	],
	[
		34.5,
		66,
		22,
		10,
		-62
	]
], ue = (e, t) => `<g fill="${e}"><path d="M31 61 C30 52 34 47 41 46.5 H60 C67 47 71 51 71 58 L69.5 74 C67.5 82.5 60 87.5 50 87.5 C40 87.5 33 83.5 32 75Z"/>` + le.map((e) => se(...e)).join("") + "</g>" + le.map((e) => ce(e[0], e[1], e[2], e[4], .38, t) + ce(e[0], e[1], e[2], e[4], .02, t)).join(""), de = (e, t, n, r, i) => `<path d="M${e - r / 2} ${t} C${e - r / 2} ${t + n * .5} ${e - r * .35} ${t + n * .8} ${e - r * .35} ${t + n} a${r * .35} ${r * .35} 0 0 0 ${r * .7} 0 C${e + r * .35} ${t + n * .8} ${e + r / 2} ${t + n * .5} ${e + r / 2} ${t}Z" fill="${i}"/><ellipse cx="${e}" cy="${t + n + r * .15}" rx="${r * .55}" ry="${r * .65}" fill="${i}"/>`, fe = (e) => [
	[
		18,
		30,
		2
	],
	[
		84,
		20,
		1.6
	],
	[
		82,
		62,
		2.4
	],
	[
		14,
		72,
		1.3
	],
	[
		88,
		44,
		1.1
	],
	[
		24,
		18,
		1
	],
	[
		76,
		86,
		1.4
	]
].map(([t, n, r]) => `<circle cx="${t}" cy="${n}" r="${r}" fill="${e}"/>`).join(""), pe = (e, t) => `<path d="M50 6 L77 15 L88 38 L83 60 L73 67 L71 83 L59 92 H41 L29 83 L27 67 L17 60 L12 38 L23 15Z" fill="${e}"/><path d="M27 40 L44 37 L45 52 L33 56 L26 49Z" fill="${t}"/><path d="M73 40 L56 37 L55 52 L67 56 L74 49Z" fill="${t}"/><path d="M50 57 L55 67 L50 70 L45 67Z" fill="${t}"/><path d="M36 75 H64" stroke="${t}" stroke-width="1.6"/><path d="M41 75 V88 M47 75 V91 M53 75 V91 M59 75 V88" stroke="${t}" stroke-width="1.8"/><path d="M50 6 L47 15 L52 20 L48 29 M77 15 L70 22 L72 28" stroke="${t}" stroke-width="1.3" fill="none"/><path d="M23 15 L30 20" stroke="${t}" stroke-width="1.3"/>`, me = (e, t) => e.map(([e, n, r]) => `<circle cx="${e}" cy="${n}" r="${r}" fill="${t}"/>`).join(""), he = (e, t) => me([
	[
		50,
		28,
		19
	],
	[
		32,
		34,
		14
	],
	[
		68,
		34,
		14
	],
	[
		38,
		20,
		12
	],
	[
		62,
		20,
		12
	],
	[
		24,
		47,
		11
	],
	[
		76,
		47,
		11
	],
	[
		50,
		44,
		16
	],
	[
		36,
		50,
		11
	],
	[
		64,
		50,
		11
	]
], e) + `<path d="M44 52 C45 63 44 72 40 81 C36 86 30 88 24 90 H76 C70 88 64 86 60 81 C56 72 55 63 56 52Z" fill="${e}"/><path d="M50 60 V36 M50 48 L37 36 M50 44 L63 32 M44 54 L30 46 M56 54 L70 46" stroke="${t}" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M14 92 H86" stroke="${e}" stroke-width="3"/><path d="M40 84 C34 88 26 90 18 92 M60 84 C66 88 74 90 82 92" stroke="${e}" stroke-width="2.5" fill="none"/>`;
function ge(e, t) {
	let n = "";
	for (let t = 0; t < 8; t++) {
		let r = t * Math.PI / 4, i = Math.cos(r), a = Math.sin(r);
		n += `<line x1="${h(50 + 10 * i)}" y1="${h(50 + 10 * a)}" x2="${h(50 + 38 * i)}" y2="${h(50 + 38 * a)}" stroke="${e}" stroke-width="3.6"/><g transform="translate(${h(50 + 43 * i)} ${h(50 + 43 * a)}) rotate(${t * 45 + 90})"><path d="M0 -7 C3 -5 3.2 -2 2 0 C3.2 2 3 5 0 7 C-3 5 -3.2 2 -2 0 C-3.2 -2 -3 -5 0 -7Z" fill="${e}"/></g>`;
	}
	let r = [];
	for (let e = 0; e < 24; e++) {
		let t = e * 2 * Math.PI / 24;
		for (let [e, n] of [
			[0, 30],
			[.15, 30],
			[.25, 35],
			[.55, 35],
			[.65, 30]
		]) {
			let i = t + e * 2 * Math.PI / 24;
			r.push(`${(50 + n * Math.cos(i)).toFixed(1)} ${(50 + n * Math.sin(i)).toFixed(1)}`);
		}
	}
	return `${n}<path fill-rule="evenodd" fill="${e}" d="M${r.join(" L")}Z M25 50 a25 25 0 1 0 50 0 a25 25 0 1 0 -50 0Z"/><circle cx="50" cy="50" r="11" fill="${e}"/><circle cx="50" cy="50" r="5" fill="none" stroke="${t}" stroke-width="1.4"/><circle cx="50" cy="50" r="1.6" fill="${t}"/>`;
}
var _e = {
	khim_tay: pe,
	hera: (e, t) => `<g filter="url(#e-rugueux)">${ue(e, t)}${de(43, 84, 9, 4, e)}${de(53, 86, 13, 4.6, e)}${de(62, 80, 7, 3.4, e)}</g>${fe(e)}`,
	filitus: he,
	renanda: ge
}, ve = (e, t, n, r, i = a) => `<text x="${e}" y="${h(t + r * .36)}" text-anchor="middle" style="${m}font-weight:700;font-size:${h(String(n).length > 2 ? r * .78 : r)}px;fill:${i};font-feature-settings:'lnum'">${n}</text>`;
function ye(e, t, n, i, a) {
	let o = f[i];
	return `<path d="M${e} ${t - n} C${h(e + n * .6)} ${h(t - n * 1.02)} ${h(e + n * 1.05)} ${h(t - n * .5)} ${e + n} ${h(t + n * .05)} C${h(e + n * 1.02)} ${h(t + n * .6)} ${h(e + n * .5)} ${h(t + n * 1.02)} ${h(e - n * .05)} ${t + n} C${h(e - n * .62)} ${h(t + n * 1.02)} ${h(e - n * 1.02)} ${h(t + n * .55)} ${e - n} ${t} C${h(e - n * 1.03)} ${h(t - n * .55)} ${h(e - n * .55)} ${h(t - n * .98)} ${e} ${t - n}Z" fill="${o.base}" stroke="${r}"/><circle cx="${e}" cy="${t}" r="${h(n * .68)}" fill="none" stroke="${o.clair}" stroke-opacity=".6" stroke-width=".7"/>${ve(e, t, a, n * 1.05)}`;
}
function be(e, t, n, r) {
	return `<circle cx="${e}" cy="${t}" r="${n}" fill="url(#e-piece)" stroke="#5a3e12"/><circle cx="${e}" cy="${t}" r="${h(n * .78)}" fill="none" stroke="#f3dc9a" stroke-opacity=".7" stroke-width=".8" stroke-dasharray="1.2 1.4"/>${ve(e, t, r, n * 1.05, "#3a2508")}`;
}
var xe = {
	Commun: `<circle cx="20" cy="20" r="11" fill="url(#e-etain)" stroke="${r}" stroke-width="1.4"/><ellipse cx="16.5" cy="15.5" rx="4" ry="2.6" fill="#fff" opacity=".35"/>`,
	Rare: `<path d="M20 5 L33 20 L20 35 L7 20Z" fill="url(#e-argent)" stroke="${r}" stroke-width="1.4"/><path d="M20 5 L20 35 M7 20 L33 20" stroke="${r}" stroke-opacity=".35" stroke-width=".8"/><path d="M20 5 L26 20 L20 35 L14 20Z" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".8"/>`,
	Épique: `<path d="M20 2 L24.5 15.5 L38 20 L24.5 24.5 L20 38 L15.5 24.5 L2 20 L15.5 15.5Z" fill="url(#e-or)" stroke="${r}" stroke-width="1.4"/><path d="M20 2 L20 38 M2 20 L38 20" stroke="${r}" stroke-opacity=".3" stroke-width=".8"/><circle cx="20" cy="20" r="3" fill="#fff4cc" stroke="${r}" stroke-width=".8"/>`
};
function Se(e) {
	if (e === "Rare") return `<g class="lisere rare"><rect x="5" y="5" width="310" height="438" rx="10.5" fill="none" stroke="${r}" stroke-opacity=".55" stroke-width="4.8"/><rect x="5" y="5" width="310" height="438" rx="10.5" fill="none" stroke="url(#e-argent)" stroke-width="3.2"/></g>`;
	if (e === "Épique") {
		let e = (e, t) => `<path transform="translate(${e} ${t})" d="M0 -8.5 L2.3 -2.3 L8.5 0 L2.3 2.3 L0 8.5 L-2.3 2.3 L-8.5 0 L-2.3 -2.3Z" fill="url(#e-or)" stroke="${r}" stroke-width=".9" stroke-linejoin="round"/>`;
		return `<g class="lisere epique"><rect x="5" y="5" width="310" height="438" rx="10.5" fill="none" stroke="${r}" stroke-opacity=".6" stroke-width="8"/><rect x="3.1" y="3.1" width="313.8" height="441.8" rx="12.4" fill="none" stroke="url(#e-or)" stroke-width="2.6"/><rect x="7.4" y="7.4" width="305.2" height="433.2" rx="8.2" fill="none" stroke="url(#e-or)" stroke-width="1.8"/>` + e(9.5, 9.5) + e(310.5, 9.5) + e(9.5, 438.5) + e(310.5, 438.5) + "</g>";
	}
	return "";
}
var Ce = (e, t, n) => xe[n] ? `<g transform="translate(${e - 8} ${t - 8}) scale(.4)">${xe[n]}</g>` : "", we = (e, t, n, i) => `<g transform="translate(${e} ${t}) rotate(${n}) scale(${i})" stroke="${r}" stroke-width="${h(.9 / i)}"><path d="M-4 12 L-4 -40 L0 -50 L4 -40 L4 12Z" fill="url(#e-acier)"/><line x1="0" y1="-42" x2="0" y2="8" stroke="#6e685c" stroke-width="${h(.7 / i)}"/><path d="M-15 12 Q-17 14 -15 17 L15 17 Q17 14 15 12Z" fill="${s}"/><circle cx="-16" cy="14.5" r="2.4" fill="${s}"/><circle cx="16" cy="14.5" r="2.4" fill="${s}"/><rect x="-2.6" y="17" width="5.2" height="14" rx="1.2" fill="#3a2212"/><circle cx="0" cy="34" r="4" fill="${s}"/></g>`;
function Te(e, t, n, a, o, s, c) {
	let l = `<circle cx="${e}" cy="${t}" r="${h(n * 1.1)}" fill="${r}"/><circle cx="${e}" cy="${t}" r="${n}" fill="${a}" stroke="${i}" stroke-width="${h(n * .1)}"/><circle cx="${e}" cy="${t}" r="${h(n * .77)}" fill="none" stroke="#f0d2a4" stroke-opacity=".35" stroke-width="${h(n * .036)}"/>`;
	for (let r = 0; r < 8; r++) {
		let i = r * Math.PI / 4 + Math.PI / 8;
		l += `<circle cx="${(e + Math.cos(i) * n * .89).toFixed(2)}" cy="${(t + Math.sin(i) * n * .89).toFixed(2)}" r="${h(n * .056)}" fill="${o}"/>`;
	}
	return l + ve(e, t, s, n * 1.18, c);
}
function Ee(e, t, n, r, i = !0, a) {
	return (i ? we(e, t, -38, n / 31.5) + we(e, t, 38, n / 31.5) : "") + Te(e, t, n, "url(#e-fer)", "#d9c8a2", r, a);
}
var De = (e, t, n, r, i) => Te(e, t, n, "url(#e-rouge)", "#e8b4a8", r, i);
function b(e, t, n, r, i, a = .9) {
	return `<g transform="translate(${e} ${t}) scale(${n} ${r})" fill="none" stroke="${i}" stroke-width="${a}"><path d="M0 14 L0 0 L14 0"/><path d="M3 10 Q3 3 10 3"/><path d="M0 0 L5 5"/><circle cx="6.5" cy="6.5" r="1.3" fill="${i}"/></g>`;
}
var Oe = {
	passif: (e) => `<path d="M50 22 A28 28 0 1 1 26 36" fill="none" stroke="${e}" stroke-width="9" stroke-linecap="round"/><path d="M12 30 L34 24 L32 46Z" fill="${e}"/>`,
	actif: (e) => `<path d="M58 6 L24 56 H46 L38 94 L76 40 H54 L64 6Z" fill="${e}"/>`
};
function ke(e, t = "neutre") {
	let n = (t) => `<g transform="translate(19 19) scale(.62)">${Oe[e](t)}</g>`;
	return e === "passif" ? y("0 0 100 100", `<circle cx="50" cy="50" r="46" fill="${a}" stroke="${s}" stroke-width="7"/>${n(s)}`, "pastille pastille-passif") : y("0 0 100 100", `${t === "disponible" ? "<circle class=\"halo\" cx=\"50\" cy=\"50\" r=\"85\" fill=\"url(#e-halo)\"/>" : ""}<circle cx="50" cy="50" r="47" fill="${t === "utilise" ? "#8a7f70" : "url(#e-bronze)"}" stroke="${r}" stroke-width="5"/>${n(t === "utilise" ? "#cfc5b2" : a)}`, `pastille pastille-actif etat-${t}`);
}
function Ae(e, t, n, r) {
	return `<g fill="${r}"><circle cx="${e}" cy="${h(t - n * .28)}" r="${h(n * .15)}"/><path d="M${h(e - n * .12)} ${h(t - n * .12)} h${h(n * .24)} l${h(n * .06)} ${h(n * .06)} h${h(-n * .36)}z"/><path d="M${h(e - n * .08)} ${h(t - n * .06)} C${h(e - n * .09)} ${h(t + n * .12)} ${h(e - n * .2)} ${h(t + n * .22)} ${h(e - n * .24)} ${h(t + n * .28)} h${h(n * .48)} C${h(e + n * .2)} ${h(t + n * .22)} ${h(e + n * .09)} ${h(t + n * .12)} ${h(e + n * .08)} ${h(t - n * .06)}z"/><rect x="${h(e - n * .3)}" y="${h(t + n * .28)}" width="${h(n * .6)}" height="${h(n * .08)}"/></g>`;
}
function je(e, t, n, i, o, s = []) {
	let c = "";
	for (let s = 0; s < 7; s++) for (let l = 0; l < 7; l++) {
		let u = l - 3, d = 3 - s, f = e + l * n, p = t + s * n, m = i(u, d);
		c += !u && !d ? `<rect x="${f + .5}" y="${p + .5}" width="${n - 1}" height="${n - 1}" fill="${r}"/>${Ae(f + n / 2, p + n / 2, n, a)}` : `<rect x="${f + .5}" y="${p + .5}" width="${n - 1}" height="${n - 1}" fill="${m ? o : "#e8dcbf"}" stroke="${m ? r : "#c2ae84"}" stroke-width="${m ? .6 : .5}"/>`;
	}
	for (let [r, i] of s) {
		let a = r && i ? 3.95 : 4.15, s = e + 3.5 * n + r * a * n, l = t + 3.5 * n - i * a * n, u = Math.atan2(-i, r) * 180 / Math.PI;
		c += `<path transform="translate(${h(s)} ${h(l)}) rotate(${h(u)})" d="M-3 -4 L3 0 L-3 4Z" fill="${o}"/>`;
	}
	return `<rect x="${e - 2}" y="${t - 2}" width="${7 * n + 4}" height="${7 * n + 4}" fill="none" stroke="${r}" stroke-width=".8"/>${c}`;
}
function Me(e, t, n, r, i = !1) {
	let a = n / 48, o = g("e-logo", e, t, n);
	return `<defs><mask id="${o}" maskUnits="userSpaceOnUse" x="${e - 400}" y="${t - 120}" width="800" height="200"><rect x="${e - 400}" y="${t - 120}" width="800" height="200" fill="#fff"/><g transform="translate(${e} ${t}) scale(${h(a)}) translate(-160 -88)"><path d="M114 72 Q125 63 138 68 Q147 74 143 84 Q130 92 118 86 Q109 80 114 72Z" fill="#555"/><path d="M120 76 Q128 72 135 75 Q138 79 134 82 Q127 84 121 81Z" fill="#111"/></g></mask></defs><text x="${e}" y="${t}" text-anchor="middle" mask="url(#${o})" style="${p}font-size:${n}px;letter-spacing:${h(5 * a)}px;fill:${r}">ERASER</text>` + (i ? `<g transform="translate(${e} ${t}) scale(${h(a)}) translate(-160 -88)"><path d="M120 102 q3 -3 6 0 q-3 3 -6 0Z M133 106 q2 -2 5 0 q-2 3 -5 0Z M145 101 q2 -2 4 0 q-2 2 -4 0Z" fill="#b9a57c"/><line x1="80" y1="112" x2="240" y2="112" stroke="${r === "#e4d6b6" || r === "#efe5cc" ? c : s}" stroke-width=".8"/><text x="160" y="130" text-anchor="middle" style="${m}font-style:italic;font-size:16px;fill:${r === "#e4d6b6" || r === "#efe5cc" ? c : s}">game card</text></g>` : "");
}
function Ne(e, t) {
	let n = f[e === "neutre" ? "universelles" : e], r = i, o = "e-dos-decoupe", s = `<defs><clipPath id="${o}"><rect width="320" height="448" rx="15"/></clipPath></defs><g clip-path="url(#${o})"><rect width="320" height="448" fill="${n.base}"/><rect width="320" height="448" fill="url(#e-vig-dos)"/></g>`;
	s += `<rect x="14" y="14" width="292" height="420" rx="6" fill="none" stroke="${r}" stroke-opacity=".85" stroke-width="1.2"/><rect x="19" y="19" width="282" height="410" rx="4" fill="none" stroke="${r}" stroke-opacity=".5" stroke-width=".6"/>` + b(14, 14, 1.25, 1.25, r, 1.1) + b(306, 14, -1.25, 1.25, r, 1.1) + b(14, 434, 1.25, -1.25, r, 1.1) + b(306, 434, -1.25, -1.25, r, 1.1), s += `<circle cx="160" cy="196" r="86" fill="${n.fonce}"/><circle cx="160" cy="196" r="80" fill="${r}"/><circle cx="160" cy="196" r="80" fill="url(#e-vig)"/><circle cx="160" cy="196" r="80" fill="none" stroke="${n.fonce}" stroke-width="2"/><circle cx="160" cy="196" r="73" fill="none" stroke="${n.base}" stroke-width="1"/>`;
	for (let e = 0; e < 4; e++) {
		let t = e * Math.PI / 2 - Math.PI / 2;
		s += `<path transform="translate(${h(160 + 92 * Math.cos(t))} ${h(196 + 92 * Math.sin(t))}) rotate(${e * 90})" d="M0 -6 L5 0 L0 6 L-5 0Z" fill="${r}"/>`;
	}
	return s += e !== "universelles" && e !== "neutre" ? `<g transform="translate(108 144) scale(1.04)">${_e[e](n.base, r)}</g>` : Me(160, 208, 23, n.base), s += `<path d="M110 312 H210" stroke="${r}" stroke-opacity=".7" stroke-width=".8"/><text x="160" y="342" text-anchor="middle" style="${p}font-size:22px;letter-spacing:2px;fill:${a}">${t}</text>` + Me(160, 404, 22, r), y("0 0 320 448", s, "dessin-dos");
}
// ../visuel-app/src/interface/logo-eraser.ts
var Pe = "data:image/webp;base64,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", x = (e) => Number(e.toFixed(2)), S = "#FAF7EF", C = "#211E1A", Fe = "#7F3430", Ie = "#E6DDCC", w = "#191817", Le = "#2C2925", T = "#D3A96A", Re = "#B78B55", E = "#EEE7DA", D = "#927640", ze = "#9a7a3e", O = {
	khim_tay: "#7c5a8c",
	hera: "#9a4430",
	filitus: "#6f7a3a",
	renanda: "#4f7f78",
	universelles: "#8a5f33",
	neutre: "#8a5f33"
}, k = "font-family:'IM Fell English SC',serif;", A = "font-family:'Barlow Semi Condensed',sans-serif;font-weight:600;", Be = 9, j = [78, 194], M = 30, Ve = 52, He = 4, N = 58, P = "#F6D49B", Ue = "#E89186", We = "degrade", Ge = {
	fer: {
		plat: "#9C978E",
		clair: "#C9C4BA",
		stops: [
			"#DAD5CB",
			"#77726A",
			"#BCB7AD",
			"#5E5A54",
			"#D0CBC1"
		]
	},
	cuivre: {
		plat: "#B8643E",
		clair: "#E39A74",
		stops: [
			"#F3AE88",
			"#93452A",
			"#DA8460",
			"#74311A",
			"#EBA27C"
		]
	},
	or: {
		plat: T,
		clair: P,
		stops: [
			"#F7E2A4",
			"#A9802F",
			"#E6C27A",
			"#8C6620",
			"#F4DA98"
		]
	}
}, Ke = {
	fer: [
		"#77726A",
		"#BCB7AD",
		"#5E5A54",
		"#9C978E",
		"#77726A"
	],
	cuivre: [
		"#93452A",
		"#DA8460",
		"#74311A",
		"#B8643E",
		"#93452A"
	],
	or: [
		"#A9802F",
		"#E6C27A",
		"#8C6620",
		"#D3A96A",
		"#A9802F"
	]
}, F = (e, t = !1) => t ? I(e) : `url(#ap-mp-${e})`, qe = (e) => e === "Épique" ? "or" : e === "Rare" ? "cuivre" : "fer", I = (e, t = !1) => `url(#ap-m-${e})`, L = (e) => I(e, !0), Je = {
	grilles: 196,
	sort: 282,
	plein: 230
}, Ye = {
	encre: C,
	portee: Fe,
	case: Ie,
	etiquette: D,
	filet: C
}, Xe = {
	encre: E,
	portee: "#E89186",
	case: "rgba(238,231,218,.14)",
	etiquette: T,
	filet: "rgba(211,169,106,.7)"
}, R = (e, t, n, r, i = "middle", a = 7.6, o = 1.8) => `<text x="${e}" y="${t}" text-anchor="${i}" style="${A}font-size:${a}px;letter-spacing:${o}px;fill:${r}">${n}</text>`, z = (e, t, n, r, i = 28, a = "middle") => `<text x="${e}" y="${t}" text-anchor="${a}" style="${A}font-size:${i}px;fill:${r}">${G(n)}</text>`, B = {
	khim_tay: {
		fond: "#2a2030",
		ombre: "#4a3557",
		milieu: "#7c5a8c",
		lumiere: "#c7a6c9"
	},
	hera: {
		fond: "#2c1814",
		ombre: "#5a241b",
		milieu: "#9a4430",
		lumiere: "#e0a06e"
	},
	filitus: {
		fond: "#22261a",
		ombre: "#3e4624",
		milieu: "#6f7a3a",
		lumiere: "#c8c27a"
	},
	renanda: {
		fond: "#172625",
		ombre: "#2a4744",
		milieu: "#4f7f78",
		lumiere: "#a9cdb8"
	},
	universelles: {
		fond: "#2a2019",
		ombre: "#4d3522",
		milieu: "#8a5f33",
		lumiere: "#d6a65e"
	},
	neutre: {
		fond: "#2a2019",
		ombre: "#4d3522",
		milieu: "#8a5f33",
		lumiere: "#d6a65e"
	}
}, Ze = {
	"jaune-orange": {
		fond: "#2c2010",
		ombre: "#5e3f12",
		milieu: "#b07a22",
		lumiere: "#f0c870"
	},
	rose: {
		fond: "#2c1a20",
		ombre: "#5a2c3c",
		milieu: "#a85a74",
		lumiere: "#eab0c0"
	},
	"gris-fonce": {
		fond: "#1b1a19",
		ombre: "#353331",
		milieu: "#5a5754",
		lumiere: "#aaa59d"
	},
	"gris-clair": {
		fond: "#4a4844",
		ombre: "#6e6b65",
		milieu: "#a6a198",
		lumiere: "#ece7dc"
	}
}, Qe = (e) => Ze[e] ?? B[e], $e = "#0d0b0a";
function V(e) {
	let t = 0x811c9dc5;
	for (let n = 0; n < e.length; n++) t = Math.imul(t ^ e.charCodeAt(n), 16777619);
	let n = t >>> 0;
	return () => {
		n = n + 0x6d2b79f5 >>> 0;
		let e = n;
		return e = Math.imul(e ^ e >>> 15, e | 1), e ^= e + Math.imul(e ^ e >>> 7, e | 61), ((e ^ e >>> 14) >>> 0) / 4294967296;
	};
}
function et(e, t) {
	let n = Qe(e);
	return `<rect x="-16" y="-4" width="352" height="${t - 36 + 80}" fill="${n.fond}"/><rect x="-16" y="36" width="352" height="${t - 36}" fill="url(#ap-voile)"/>`;
}
function H(e, t, n, r = 4, i = 56, a = !1) {
	let o = Qe(e), s = "";
	for (let e = 0; e < r; e++) {
		let r = i + n() * (t - 20 - i), c = 8 + n() * 12, l = n() > .5 ? 1 : -1, u = `M4 ${x(r)} C${x(70 + n() * 40)} ${x(r - l * (30 + n() * 40))} ${x(150 + n() * 40)} ${x(r + l * (40 + n() * 40))} ${x(220 + n() * 30)} ${x(r - l * 10)} S316 ${x(r + l * (20 + n() * 30))} 326 ${x(r - l * 20)}`;
		a ? s += `<path d="${u}" fill="none" stroke="#fff" stroke-width="${x(c + 3)}"/>` : (s += `<path d="${u}" fill="none" stroke="${o.ombre}" stroke-width="${x(c + 3)}" opacity=".9"/><path d="${u}" fill="none" stroke="${e % 2 ? o.milieu : o.ombre}" stroke-width="${x(c)}"/>`, s += `<path d="${u}" fill="none" stroke="${o.lumiere}" stroke-width="1.1" opacity=".75" transform="translate(0 ${x(-c / 2 + 1)})"/><path d="${u}" fill="none" stroke="${$e}" stroke-width="1" opacity=".6" transform="translate(0 ${x(c / 2 - .5)})"/>`);
	}
	return s;
}
function tt(e, t, n, r = N, i = !1, a = "or") {
	let o = e.length, s = 320 - r, c = `ap-bloc-${n}`, l = (e) => r + s * e / o, u = (e) => {
		let n = e === 0 ? `${r} 0` : `${x(l(e) + 46)} 0`, i = e === 0 ? `${r} ${t}` : `${x(l(e) - 46)} ${t}`;
		return `M${n} L${e === o - 1 ? "330 0" : `${x(l(e + 1) + 46)} 0`} L${e === o - 1 ? `330 ${t}` : `${x(l(e + 1) - 46)} ${t}`} L${i}Z`;
	}, d = s / 272, f = i ? 36 + t / d : 206, p = i ? d : t / (f - 36), m = `transform="translate(${r} 0) scale(${x(d)} ${x(p)}) translate(-24 -36)"`, h = (e) => {
		let n = x(r + s / 2), i = -150, a = t + 420, o = "";
		for (let t = 0; t < 52; t++) {
			let r = Math.PI * (.06 + t / 52 * .88), s = Math.PI * (.06 + (t + .5) / 52 * .88);
			o += `<path d="M${n} ${i} L${x(n + Math.cos(r) * a)} ${x(i + Math.sin(r) * a)} L${x(n + Math.cos(s) * a)} ${x(i + Math.sin(s) * a)}Z" fill="${e}" opacity=".07"/>`;
		}
		return o;
	}, g = `<clipPath id="${c}"><rect x="${r}" y="0" width="${s}" height="${t}"/></clipPath><g clip-path="url(#${c})">`;
	e.forEach((e, n) => {
		let r = `<g ${m}>${et(e, f)}</g>${h(B[e].lumiere)}<g ${m}>${H(e, f, V(`${e}|${t}`), i ? 8 : 4)}</g>`;
		g += o === 1 ? r : `<clipPath id="${c}-${n}"><path d="${u(n)}"/></clipPath><g clip-path="url(#${c}-${n})">${r}</g>`;
	});
	for (let e = 1; e < o; e++) g += `<path d="M${x(l(e) + 46)} 0 L${x(l(e) - 46)} ${t}" stroke="${I(a)}" stroke-width="1.4"/>`;
	return g += `<rect x="${r}" width="${s}" height="${t}" fill="url(#ap-grain)" opacity=".6"/>`, g + "</g>";
}
function nt(e, t, n, r = !1, i = "or") {
	let a = F(i, r), o = `${_(e)}-${t}`.replace(/[^\w-]/g, "_"), s = Je[t], c = "<g clip-path=\"url(#ap-carte)\">";
	return r ? (c += tt(e, 448, `${o}-fa-${i}`, 0, !0, i), c += `<rect x="${N}" y="${s}" width="262" height="${448 - s}" fill="${w}" opacity=".76"/><rect x="${N}" y="${s}" width="262" height="1" fill="${I(i)}" opacity=".85"/>`, c += `<rect width="${N}" height="448" fill="${w}" opacity=".62"/><rect width="${N}" height="448" fill="url(#ap-hachures-nuit)"/><rect x="${N}" width="${He}" height="448" fill="${I(i)}"/>`) : (c += `<rect x="${N}" y="${s}" width="262" height="${448 - s}" fill="${S}"/>${tt(e, s, `${o}-${i}`, N, !1, i)}`, c += `<rect width="${N}" height="448" fill="${w}"/><rect width="${N}" height="448" fill="url(#ap-hachures-nuit)"/><rect x="${N}" width="${He}" height="448" fill="${I(i)}"/>`), c += R(29, 30, "COÛT", L(i)), t === "grilles" ? (c += R(29, 344, "ATK", L(i)) + R(29, 398, "PV", L(i)), c += R(j[0] + 31.5, s + 19, "DÉPLACEMENT", a) + R(j[1] + 31.5, s + 19, "PORTÉE", a), c += `<path d="M76 ${s + 110} H304" stroke="${F(i, r)}" stroke-width="1.6"/>`) : t === "plein" && (c += R(29, 398, "PV", L(i))), n && (c += `<path d="M76 400 H112" stroke="${F(i, r)}" stroke-width="1.6"/>`), r || (c += `<rect x="${N}" y="${s - .8}" width="262" height="1.6" fill="${I(i)}"/>`), c + "</g>";
}
function rt(e, t, n, r, i, a, o = Ye) {
	let s = "";
	for (let c = 0; c < 7; c++) for (let l = 0; l < 7; l++) {
		let u = l - 3, d = 3 - c, f = x(e + l * n), p = x(t + c * n);
		!u && !d ? s += `<circle cx="${x(f + n / 2)}" cy="${x(p + n / 2)}" r="${x(n * .38)}" fill="${o.encre}"/>` : r.marquee(u, d) ? s += i === "dep" ? `<rect x="${x(f + .6)}" y="${x(p + .6)}" width="${x(n - 1.2)}" height="${x(n - 1.2)}" fill="${a}"/>` : `<rect x="${x(f + .9)}" y="${x(p + .9)}" width="${x(n - 1.8)}" height="${x(n - 1.8)}" fill="none" stroke="${o.portee}" stroke-width="1.1"/><circle cx="${x(f + n / 2)}" cy="${x(p + n / 2)}" r="1.1" fill="${o.portee}"/>` : s += `<rect x="${x(f + 1)}" y="${x(p + 1)}" width="${x(n - 2)}" height="${x(n - 2)}" fill="${o.case}"/>`;
	}
	for (let [a, c] of r.fleches) {
		let r = a && c ? 3.95 : 4.2, l = e + 3.5 * n + a * r * n, u = t + 3.5 * n - c * r * n, d = Math.atan2(-c, a) * 180 / Math.PI;
		s += `<path transform="translate(${x(l)} ${x(u)}) rotate(${x(d)}) scale(${x(n / 6.4)})" d="M-2.2 -2.8 L2.4 0 L-2.2 2.8Z" fill="${i === "dep" ? o.encre : o.portee}"/>`;
	}
	return s;
}
var U = (e, t, n) => `M${e} ${x(t - n)} L${x(e + n * .78)} ${t} L${e} ${x(t + n)} L${x(e - n * .78)} ${t}Z`;
function it(e, t = !1) {
	let n = qe(e), r = t ? "#fff" : `url(#ap-g-${n})`, i = t ? "#fff" : I(n), a = "M270 0 V38 L284 49 L298 38 V0", o = t ? "" : `<path d="${a}Z" fill="${w}"/><path d="${a}Z" fill="url(#ap-hachures-nuit)"/>`;
	return o += `<path d="${a}" fill="none" stroke="${i}" stroke-width="1.4" stroke-linejoin="miter"/>`, n === "fer" ? o += `<path d="${U(284, 23, 6.55)}" fill="none" stroke="${r}" stroke-width="1.9" stroke-linejoin="miter"/>` : n === "cuivre" ? o += `<path d="${U(284, 23, 7.5)}" fill="${r}"/>` : (o += `<path d="M273 0 V36.4 L284 45 L295 36.4 V0" fill="none" stroke="${i}" stroke-width=".7" stroke-linejoin="miter"/>`, o += `<path d="${U(284, 23, 6)}" fill="${r}"/><path d="${U(284, 23, 10.5)}" fill="none" stroke="${r}" stroke-width="1"/>`), t ? o : `<g data-info="Rareté : ${G(e)}.">${o}</g>`;
}
function at(t) {
	let r = [];
	for (let e of n) {
		let n = t.coutFaveurs[e];
		n !== void 0 && r.push({
			n: String(n),
			d: e
		});
	}
	t.coutDollars && r.push({
		n: String(t.coutDollars),
		d: null
	});
	let i = "";
	return r.forEach((t, n) => {
		let r = Ve + n * 34, a = t.d ? `${t.n} faveur${t.n === "1" ? "" : "s"} ${e[t.d]}.` : `${t.n} PO (Pièces d'Or).`;
		i += `<g data-info="${a}"><circle cx="29" cy="${r}" r="13" fill="${t.d ? O[t.d] : P}"/>`, i += t.d ? z(29, r + 6.3, t.n, S, t.n.length > 1 ? 15 : 18) : `<text x="29" y="${r + 4.6}" text-anchor="middle" style="${A}font-size:${t.n.length > 1 ? 11 : 13}px;fill:${w}">${G(t.n)}<tspan style="font-size:6.5px" dx="1">PO</tspan></text>`, i += "</g>";
	}), i;
}
function ot(e, t, n, r = Ye, i = "or", a = !1) {
	let o = e.coutAmelioration, s = t + 16, c = "";
	return [
		"I",
		"II",
		"III"
	].forEach((t, l) => {
		let u = 76 + l * 78, d = (e.niveau ?? 1) === l + 1, f = d ? S : r.encre;
		c += `<rect x="${u}" y="${s}" width="72" height="38" fill="${d ? n : r.case}"/>`, c += z(u + 36, s + 19, t, f, 16) + R(u + 36, s + 31, l === 0 ? "BASE" : `${o[l + 1]} PO`, d ? P : F(i, a), "middle", 7.4, 1.4);
	}), `<g data-info="Niveaux : amélioration au niveau 2 pour ${o[2]} PO, au niveau 3 pour ${o[3]} PO.">${c}<path d="M76 ${s + 50} H304" stroke="${F(i, a)}" stroke-width="1.6"/></g>`;
}
function st(e) {
	let t = e.pvMax !== void 0 && typeof e.pv == "number" && e.pv < e.pvMax;
	return `<g data-info="Points de vie${e.pvMax === void 0 ? "" : ` (maximum ${e.pvMax})`} : à 0, ${e.categorie === "Bâtiment" ? "le bâtiment est détruit" : "le pion est éliminé"}.">${z(29, 428, String(e.pv), t ? P : Ue)}</g>`;
}
function ct(e, t = {}) {
	let n = q(e), r = kt(e), i = O[n[0]], a = Je[r], o = !!(e.ambiance ?? "").trim(), s = !!t.classes?.includes("full-art"), c = s ? Xe : Ye, l = s ? "apfa" : "ap6", u = qe(e.rarete), d = Q(`${s ? "apfa" : "apdt3"}-fond-${_(n)}-${r}-${o ? "a" : ""}-${u}-${We}`.replace(/[^\w-]/g, "_"), () => nt(n, r, o, s, u));
	if (d += at(e) + it(e.rarete), r === "grilles") {
		let t = X(e.deplacement), r = X(e.portee);
		d += `<g data-info="Déplacement : ${K(e.deplacement)}.">${$(`${l}-grille-d-${n[0]}`, rt(j[0], a + M, Be, t, "dep", s ? B[n[0]].lumiere : i, c))}${z(j[0] + 70, a + M + 41, t.nombre, c.encre, 26, "start")}</g>`, d += `<g data-info="Portée : ${K(e.portee)}.">${$(`${l}-grille-p`, rt(j[1], a + M, Be, r, "por", i, c))}${z(j[1] + 70, a + M + 41, r.nombre, c.portee, 26, "start")}</g>`, d += `<g data-info="Attaque : dégâts infligés par chaque attaque.">${z(29, 374, String(e.atk), E)}</g>` + st(e);
	} else r === "plein" && (e.coutAmelioration && (d += ot(e, a, i, c, u, s)), e.pv !== null && (d += st(e)));
	return y("0 0 320 448", d, "dessin-carte");
}
function lt(e, t) {
	let n = `ap-dosc-${e}`, r = `transform="translate(12 12) scale(${x(296 / 272)} ${x(114 / 170)}) translate(-24 -36)"`, i = -138, a = "";
	for (let t = 0; t < 52; t++) {
		let n = Math.PI * (.06 + t / 52 * .88), r = Math.PI * (.06 + (t + .5) / 52 * .88);
		a += `<path d="M160 ${i} L${x(160 + Math.cos(n) * 534)} ${x(i + Math.sin(n) * 534)} L${x(160 + Math.cos(r) * 534)} ${x(i + Math.sin(r) * 534)}Z" fill="${B[e].lumiere}" opacity=".07"/>`;
	}
	let o = `<rect width="320" height="448" rx="15" fill="${w}"/><rect width="320" height="448" rx="15" fill="url(#ap-hachures-nuit)"/>`;
	return o += `<clipPath id="${n}-i"><rect x="12" y="12" width="296" height="424" rx="4"/></clipPath><clipPath id="${n}-b"><rect x="12" y="12" width="296" height="114"/></clipPath>`, o += `<g clip-path="url(#${n}-i)"><rect x="12" y="126" width="296" height="310" fill="${S}"/>`, o += `<g clip-path="url(#${n}-b)"><g ${r}>${et(e, 206)}</g>${a}<g ${r}>${H(e, 206, V(`${e}|dos`), 5)}</g><rect x="12" y="12" width="296" height="114" fill="url(#ap-grain)" opacity=".6"/></g></g>`, o += `<rect x="12" y="12" width="296" height="424" rx="4" fill="none" stroke="${ze}" stroke-width="3.4"/>`, o += `<image href="${Pe}" x="31" y="33" width="70" height="72.14"/>`, o += `<text x="114" y="64" style="${A}font-size:8.6px;letter-spacing:2.2px;fill:${P}">${G(t.toUpperCase())}</text>`, o += `<text x="112" y="96" style="${k}font-size:34px;letter-spacing:.4px;fill:${S}">Eraser</text>`, o += R(160, 160, "CHRONIQUE", D) + `<path d="M34 169 H286" stroke="${C}" stroke-width="1.2"/>`, o += `<path d="M120 408 H152 M168 408 H200" stroke="${D}" stroke-width=".9"/><path d="M160 403.5 L164.5 408 L160 412.5 L155.5 408Z" fill="${O[e]}" stroke="${D}" stroke-width=".9"/>`, y("0 0 320 448", o, "dessin-dos");
}
function ut(e, t, n, r) {
	if (n) return lt(e, t);
	let i = r === "neutre", a = r !== void 0 && r in Ze, o = a ? r : e, s = a ? Ze[r].milieu : O[e], c = `<rect width="320" height="448" rx="15" fill="${w}"/><rect width="320" height="448" rx="15" fill="url(#ap-hachures-nuit)"/>`;
	if (i) c += "<rect x=\"12\" y=\"12\" width=\"296\" height=\"424\" rx=\"4\" fill=\"url(#ap-hachures-nuit)\"/>";
	else {
		let e = 36 + 115328 / 296, t = `transform="translate(12 12) scale(${x(296 / 272)}) translate(-24 -36)"`, n = -150, r = "";
		for (let e = 0; e < 52; e++) {
			let t = Math.PI * (.06 + e / 52 * .88), i = Math.PI * (.06 + (e + .5) / 52 * .88);
			r += `<path d="M160 ${n} L${x(160 + Math.cos(t) * 900)} ${x(n + Math.sin(t) * 900)} L${x(160 + Math.cos(i) * 900)} ${x(n + Math.sin(i) * 900)}Z" fill="${Qe(o).lumiere}" opacity=".07"/>`;
		}
		let i = a ? `ap-dos-int-${o}` : "ap-dos-int";
		c += `<clipPath id="${i}"><rect x="12" y="12" width="296" height="424" rx="4"/></clipPath><g clip-path="url(#${i})"><g ${t}>${et(o, e)}</g>${r}<g ${t}>${H(o, e, V(`${o}|dos`), 7, 205)}</g><rect x="12" y="12" width="296" height="424" fill="url(#ap-grain)" opacity=".6"/></g>`;
	}
	if (c += `<rect x="12" y="12" width="296" height="424" rx="4" fill="none" stroke="${ze}" stroke-width="3.4"/>`, c += `<rect x="20" y="20" width="280" height="408" rx="2" fill="none" stroke="${T}" stroke-width=".8" opacity=".55"/>`, i) c += `<circle cx="160" cy="190" r="98" fill="none" stroke="${Re}" stroke-width=".9" stroke-dasharray="2 4" opacity=".8"/>`, c += `<image href="${Pe}" x="72" y="99" width="176" height="182"/>`, c += `<text x="160" y="342" text-anchor="middle" style="${k}font-size:38px;letter-spacing:2.5px;fill:${E}">Eraser</text>`, c += `<path d="M96 360 H150 M170 360 H224" stroke="${T}" stroke-width=".9" opacity=".8"/><path d="M160 354 L166 360 L160 366 L154 360Z" fill="${w}" stroke="${T}" stroke-width="1"/>`;
	else {
		let e = G(t.toUpperCase()), n = Math.max(t.length, 1), r = x(Math.min(12, 250 / (n * .95))), i = x(Math.min(4.4, r * .37));
		c += `<text x="160" y="84" text-anchor="middle" style="${k}font-size:44px;letter-spacing:2.8px;fill:${E}">Eraser</text>`, c += `<path d="M92 104 H150 M170 104 H228" stroke="${T}" stroke-width=".9" opacity=".8"/><path d="M160 98 L166 104 L160 110 L154 104Z" fill="${s}" stroke="${T}" stroke-width="1"/>`, c += `<text x="160" y="134" text-anchor="middle" style="${A}font-size:${r}px;letter-spacing:${i}px;fill:${T}">${e}</text>`;
	}
	return y("0 0 320 448", c, "dessin-dos");
}
function dt(e, t = "neutre") {
	return e === "passif" ? y("0 0 100 100", "<circle cx=\"50\" cy=\"50\" r=\"40\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"8\" stroke-dasharray=\"13 9.5\"/><circle cx=\"50\" cy=\"50\" r=\"11\" fill=\"currentColor\"/>", "pastille pastille-passif") : y("0 0 100 100", `<circle cx="50" cy="50" r="48" fill="${t === "utilise" ? Ie : "#E9E2D4"}"/><path d="M56 14 L28 56 H49 L43 86 L72 42 H51Z" fill="none" stroke="${t === "utilise" ? "#a49a8c" : C}" stroke-width="7" stroke-linejoin="round"/>`, `pastille pastille-actif etat-${t}`);
}
var ft = {
	laiton: ["laiton"],
	"laiton-creme": ["laiton", "creme"],
	"laiton-vagues": ["laiton", "vagues"],
	vagues: ["vagues"],
	colonne: ["colonne", "laiton"],
	liquide: ["laiton", "vagues"],
	fusion: ["carte"],
	trio: ["colonne", "laiton"]
}, pt = [
	"vagues",
	"liquide",
	"colonne",
	"fusion"
], mt = (e, t) => e === "trio" ? t === "colonne" ? "liquide" : "bandes" : pt.includes(e) ? "liquide" : "bandes";
function ht(e, t, n, r) {
	let i = e.length, a = 320 - n, o = (e) => n + a * e / i, s = (e) => {
		let r = e === 0 ? `${n} 0` : `${x(o(e) + 46)} 0`, a = e === 0 ? `${n} ${t}` : `${x(o(e) - 46)} ${t}`;
		return `M${r} L${e === i - 1 ? "330 0" : `${x(o(e + 1) + 46)} 0`} L${e === i - 1 ? `330 ${t}` : `${x(o(e + 1) - 46)} ${t}`} L${a}Z`;
	}, c = a / 272, l = r ? 36 + t / c : 206, u = r ? c : t / (l - 36), d = `transform="translate(${n} 0) scale(${x(c)} ${x(u)}) translate(-24 -36)"`, f = `<clipPath id="i"><rect x="${n}" width="${a}" height="${t}"/></clipPath><g clip-path="url(#i)">`;
	return e.forEach((e, n) => {
		let a = `<g ${d}>${H(e, l, V(`${e}|${t}`), r ? 8 : 4, 56, !0)}</g>`;
		f += i === 1 ? a : `<clipPath id="b${n}"><path d="${s(n)}"/></clipPath><g clip-path="url(#b${n})">${a}</g>`;
	}), f + "</g>";
}
function gt(e, t, r) {
	let i = q(e), a = Je[kt(e)], o = i.length, s = "";
	if (r === "carte") s = "<rect width=\"320\" height=\"448\" fill=\"#fff\"/>";
	else if (r === "colonne") {
		let t = n.filter((t) => e.coutFaveurs[t] !== void 0).length + +!!e.coutDollars, r = "";
		for (let e = 0; e < t; e++) r += `<circle cx="29" cy="${Ve + e * 34}" r="14.5" fill="#000"/>`;
		s = `<mask id="t"><rect width="${N}" height="448" fill="#fff"/>${r}</mask><rect width="${N}" height="448" fill="#fff" mask="url(#t)"/>`;
	} else if (r === "creme") {
		if (t) return "";
		s = `<rect x="62" y="${a}" width="258" height="${448 - a}" fill="#fff"/>`;
	} else if (r === "vagues") s = ht(i, t ? 448 : a, t ? 0 : N, t), t && (s = `<clipPath id="v"><rect x="62" width="258" height="${a}"/></clipPath><g clip-path="url(#v)">${s}</g>`);
	else if (r === "laiton") {
		s = `<rect x="${N}" width="${He}" height="448" fill="#fff"/>`;
		let r = t ? 0 : N, i = 320 - r, c = t ? 448 : a;
		for (let e = 1; e < o; e++) {
			let t = r + i * e / o;
			s += `<path d="M${x(t + 46)} 0 L${x(t - 46)} ${c}" stroke="#fff" stroke-width="1.6"/>`;
		}
		s += it(e.rarete, !0), e.coutDollars && (s += `<circle cx="29" cy="${Ve + n.filter((t) => e.coutFaveurs[t] !== void 0).length * 34}" r="13" fill="#fff"/>`), t && (s += `<rect x="${N}" y="${a}" width="262" height="1.6" fill="#fff"/>`);
	}
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 448" preserveAspectRatio="none">${s}</svg>`;
}
function _t(e, t = {}) {
	let n = t.classes?.find((e) => e.startsWith("holo-"))?.slice(5), r = `<span class="m-${We}" hidden></span>`;
	if (!n || !(n in ft)) return `${r}<span class="reflet reflet-simple"></span><span class="lueur"></span>`;
	let i = !!t.classes?.includes("full-art"), a = "";
	for (let t of ft[n]) {
		let r = gt(e, i, t);
		if (!r) continue;
		let o = `url(&quot;data:image/svg+xml,${encodeURIComponent(r)}&quot;)`;
		a += `<span class="foil foil-${t} tex-${mt(n, t)}" style="-webkit-mask-image:${o};mask-image:${o}"></span>`;
	}
	return r + a + `${n === "fusion" ? "<span class=\"reflet eclats\"></span>" : ""}<span class="reflet reflet-simple"></span><span class="lueur"></span>`;
}
var W = {
	id: "application",
	carte: ct,
	dos: ut,
	pastille: dt,
	surcouche: _t,
	grain: !1,
	tailles: {
		nom: 31,
		texte: 16,
		texteSort: 19.5,
		ambiance: 12
	},
	defs: () => "<clipPath id=\"ap-carte\"><rect width=\"320\" height=\"448\" rx=\"16\"/></clipPath>" + Object.entries(Ke).map(([e, t]) => `<linearGradient id="ap-mp-${e}" gradientUnits="userSpaceOnUse" x1="76" y1="0" x2="304" y2="0">${t.map((e, t) => `<stop offset="${[
		0,
		.3,
		.5,
		.72,
		1
	][t]}" stop-color="${e}"/>`).join("")}</linearGradient>`).join("") + Object.entries(Ge).map(([e, t]) => `<linearGradient id="ap-g-${e}" x1="0" y1="0" x2="1" y2="1">${t.stops.map((e, t) => `<stop offset="${[
		0,
		.3,
		.5,
		.72,
		1
	][t]}" stop-color="${e}"/>`).join("")}</linearGradient>`).join("") + Object.entries(Ge).map(([e, t]) => `<linearGradient id="ap-m-${e}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="320" y2="448">${t.stops.map((e, t) => `<stop offset="${[
		0,
		.3,
		.5,
		.72,
		1
	][t]}" stop-color="${e}"/>`).join("")}</linearGradient>`).join("") + `<pattern id="ap-hachures-nuit" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><rect width=".7" height="5" fill="${Le}"/></pattern><linearGradient id="ap-voile" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient><filter id="ap-grain-f" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="13"/><feColorMatrix values="0 0 0 0 .95  0 0 0 0 .85  0 0 0 0 .65  0 0 0 -1.7 1.05"/></filter><pattern id="ap-grain" width="160" height="160" patternUnits="userSpaceOnUse"><rect width="160" height="160" filter="url(#ap-grain-f)" opacity=".22"/></pattern>`
}, G = (e) => e.replace(/[&<>"']/g, (e) => ({
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	"\"": "&quot;",
	"'": "&#39;"
})[e]), vt = {
	Rapide: "se déplace sans consommer un des déplacements du tour",
	Riposte: "quand il reçoit une attaque, même à distance, il inflige son ATK à l'attaquant",
	Bouclier: "la première instance de dégâts reçue est annulée",
	Camouflage: "ne peut être ciblé ni par les sorts ni par les actifs adverses",
	Vol: "traverse les autres pions pendant son déplacement",
	Explosif: "chaque attaque touche aussi les 4 cases en croix autour de la cible",
	"Double attaque": "peut attaquer deux fois par tour",
	Scan: "à la pioche, regardez une carte de plus",
	"Rayon X": "les attaques traversent les pions interposés",
	Ancré: "ne peut pas être déplacé, repoussé ou attiré par les effets adverses",
	Blindé: "dégâts reçus réduits de 1 (minimum 1)",
	Magnétique: "les pions adverses adjacents ne peuvent pas se déplacer"
};
function yt(e) {
	let t = e.replace(/\s/, " "), n = vt[t];
	return n ? `${t} : ${n.charAt(0).toUpperCase()}${n.slice(1)}.` : t;
}
function K(e) {
	if (e.saut) return "L";
	if (e.cases === 0) return "0";
	let t = (t, n) => e.directions.some(([e, r]) => e === t && r === n), n = [
		t(1, 0) ? "H" : "",
		t(0, 1) ? "V" : "",
		t(1, 1) ? "D" : ""
	].filter(Boolean).join(" ");
	return `${e.min && e.min > 1 ? `${e.min}-${e.cases}` : e.cases} ${n}`;
}
var bt = RegExp(`\\b(${oe.map((e) => e.replace(" ", "\\s")).join("|")})(?![\\wÀ-ÿ])`, "g"), xt = (e) => oe.includes(e.replace(/\s+/g, " ").trim()), St = (e) => Object.entries(e ?? {}).map(([e, t]) => ` data-${e}="${G(String(t))}"`).join("");
function Ct(e, t = "", n = []) {
	let r = 0;
	return e.split("\n").map((e) => e.trim()).filter(Boolean).map((e) => {
		let t = /^(Passif|Actif)\s*:\s*(.*)$/i.exec(e), i = t ? t[1].toLowerCase() : null, a = t ? t[2] : e, o = a.replace(/\.$/, "").split(/\s*[,.]\s*/).filter(Boolean), s = (e, t = "") => `<b class="mot-cle" data-info="${G(yt(e))}">${e}${t}</b>`;
		if (i === "passif" && o.length && o.every(xt)) return `<p class="ligne mots-cles">${o.map((e) => s(G(e), ".")).join(" ")}</p>`;
		let c = G(a.charAt(0).toUpperCase() + a.slice(1)).replace(bt, (e) => s(e)), l = W.pastille ?? ke;
		if (i === "passif") return `<p class="ligne passif">${l("passif")}${c}</p>`;
		if (i === "actif") {
			let e = n[r++];
			if (!e) return `<p class="ligne actif">${l("actif")}${c}</p>`;
			let t = e.etat === "disponible" && e.action, i = e.etat === "utilise" ? e.mention ?? "déjà utilisé ce tour" : e.mention;
			return `<p class="ligne actif etat-${e.etat}"${t ? ` data-action="${e.action}" role="button" tabindex="0"${St(e.donnees)}` : ""}>${l("actif", e.etat === "disponible" ? "disponible" : "utilise")}${c}${t ? "<span class=\"bulle-activer\">Activer</span>" : ""}${i ? `<span class="mention">${G(i)}</span>` : ""}</p>`;
		}
		return `<p class="ligne">${c}</p>`;
	}).join("");
}
function wt(e, n = t.coutAmelioration) {
	return {
		nom: e.nom,
		famille: e.deck,
		rarete: e.rarete,
		categorie: e.categorie,
		coutDollars: e.coutDollars,
		coutFaveurs: e.coutFaveurs,
		atk: e.categorie === "Pion" ? e.atk : null,
		pv: e.categorie === "Sort" ? null : e.pv,
		deplacement: e.categorie === "Pion" ? e.deplacement : void 0,
		portee: e.categorie === "Pion" ? e.portee : void 0,
		types: e.types,
		motsCles: e.motsCles,
		effet: e.effet,
		ambiance: e.ambiance,
		largeur: e.largeur,
		...e.categorie === "Bâtiment" ? { coutAmelioration: n } : {}
	};
}
function q(e) {
	if (e.famille === "neutre" || e.famille === "universelles") return [e.famille];
	let t = n.filter((t) => e.coutFaveurs[t] !== void 0);
	return t.length > 1 && t.includes(e.famille) ? [e.famille, ...t.filter((t) => t !== e.famille)].sort((e, t) => n.indexOf(e) - n.indexOf(t)) : [e.famille];
}
var J = (e) => e.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(), Tt = "font-family:'IM Fell English SC',serif;", Y = "font-family:'EB Garamond',serif;", Et = [
	"",
	"I",
	"II",
	"III"
];
function X(e) {
	let t = /* @__PURE__ */ new Set();
	if (e.saut) for (let [n, r] of e.directions) t.add(`${n},${r}`);
	else for (let [n, r] of e.directions) for (let i = e.min ?? 1; i <= Math.min(e.cases, 3); i++) t.add(`${n * i},${r * i}`);
	let n = e.saut ? "L" : e.min && e.min > 1 ? `${e.min}-${e.cases}` : String(e.cases);
	return {
		marquee: (e, n) => t.has(`${e},${n}`),
		fleches: !e.saut && e.cases > 3 ? e.directions : [],
		nombre: n
	};
}
function Z(e, t, n) {
	return `<path d="${e}" fill="url(#e-illus-${t})"/><path d="${e}" fill="url(#${n})"/><path d="${e}" fill="none" stroke="${r}" stroke-width="1.6"/>`;
}
function Dt(e, t) {
	let n = e.coutAmelioration, i = `<rect x="24" y="186" width="272" height="54" fill="${o}" opacity=".7"/><path d="M24 240 V186 H296" fill="none" stroke="#8a744c"/><path d="M24 240 H296 V186" fill="none" stroke="#f3ead3"/>`;
	for (let a = 0; a < 3; a++) {
		let o = 69 + a * 91, c = a + 1, u = e.niveau === c, d = e.niveau !== void 0 && c === e.niveau + 1, f = e.niveau !== void 0 && c < e.niveau, p = "";
		u && (p += `<rect x="${o - 40}" y="189" width="80" height="48" rx="4" fill="${s}" fill-opacity=".14" stroke="${s}" stroke-width="1"/>`);
		let m = d ? t.amelioration : void 0;
		m?.etat === "disponible" && (p += `<rect class="cadre-niveau" x="${o - 40}" y="189" width="80" height="48" rx="4" fill="#c9a14a" fill-opacity="0" stroke="#b08a3a" stroke-opacity="0" stroke-width="1.2"/><circle class="halo" cx="${o}" cy="224" r="19" fill="url(#e-halo)"/><circle cx="${o}" cy="224" r="12.5" fill="none" stroke="#c9a14a" stroke-width="1.6"/>`), p += `<text x="${o}" y="206" text-anchor="middle" style="${Tt}font-size:15px;fill:${f ? "#8a744c" : r}">Niv. ${Et[c]}</text>`, p += c === 1 ? `<text x="${o}" y="228" text-anchor="middle" style="${Y}font-style:italic;font-size:12px;fill:#5a4630">de base</text>` : be(o, 224, 9, n[c]), a < 2 && (p += `<path d="M${o + 40} 207 l6 6 -6 6" fill="none" stroke="${s}" stroke-width="1.2"/>`), m?.etat === "disponible" && m.action ? (p += `<g class="bulle-ameliorer"><rect x="${o - 42}" y="162" width="84" height="20" rx="3" fill="${r}"/><text x="${o}" y="176" text-anchor="middle" style="${Y}font-size:12px;fill:${l}">Améliorer</text></g>`, i += `<g class="niveau ameliorable" data-action="${m.action}" role="button" tabindex="0"${St(m.donnees)}>${p}</g>`) : m?.mention ? i += `<g class="niveau refuse" data-info="${G(m.mention)}">${p}</g>` : i += `<g class="niveau">${p}</g>`;
	}
	return i;
}
function Q(e, t) {
	return typeof document > "u" ? t() : (document.getElementById(e) || re(e, t()), `<use href="#${e}"/>`);
}
function Ot(e) {
	let t = 0x811c9dc5;
	for (let n = 0; n < e.length; n++) t = Math.imul(t ^ e.charCodeAt(n), 16777619);
	return (t >>> 0).toString(36);
}
var $ = (e, t) => Q(`${e}-${Ot(t)}`, () => t), kt = (e) => e.categorie === "Sort" ? "sort" : e.deplacement && e.portee ? "grilles" : "plein";
function At(e, t, n, a) {
	let c = `<rect width="320" height="448" rx="15" fill="url(#e-cadre-${e})"/><rect x="3.5" y="3.5" width="313" height="441" rx="12" fill="none" stroke="#fff" stroke-opacity=".15"/>`;
	return c += `<rect x="10" y="10" width="300" height="428" rx="6" fill="${i}"/><rect x="10" y="10" width="300" height="428" rx="6" fill="url(#e-vig)"/>`, c += `<rect x="15" y="15" width="290" height="418" fill="none" stroke="${s}" stroke-width=".9"/><rect x="18.5" y="18.5" width="283" height="411" fill="none" stroke="${s}" stroke-width=".4"/>` + b(15, 15, 1, 1, s) + b(305, 15, -1, 1, s) + b(15, 433, 1, -1, s) + b(305, 433, -1, -1, s), c += `<path d="M64 22 H268 L280 35 L268 48 H64 L52 35Z" fill="url(#e-cartouche-${e})" stroke="${r}" stroke-width="1.2"/><path d="M67 25 H266 L275 35 L266 45 H67 L58 35Z" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width=".6"/>`, c += Ce(282, 60, a), n === "sort" ? c += Z("M24 230 V128 Q24 74 160 74 Q296 74 296 128 V230Z", e, `e-hachures-${t}`) + `<path d="M120 238 h80" stroke="${s}" stroke-width=".6"/><path d="M160 234 l4 4 -4 4 -4 -4z" fill="${s}"/>` : n === "grilles" ? (c += Z("M24 74 H296 V190 H24Z", e, `e-hachures-${t}`), c += `<rect x="24" y="196" width="272" height="100" fill="${o}" opacity=".7"/><path d="M24 296 V196 H296" fill="none" stroke="#8a744c"/><path d="M24 296 H296 V196" fill="none" stroke="#f3ead3"/><line x1="160" y1="203" x2="160" y2="290" stroke="${s}" stroke-width=".5"/>`) : c += Z("M24 74 H296 V178 H24Z", e, `e-pierres-${t}`), c;
}
function jt(t, r) {
	let i = q(t), a = _(i), o = i[0], s = t.categorie === "Sort" ? "sort" : t.deplacement && t.portee ? "grilles" : "plein", c = J(t.rarete) || "aucune", f = Q(`fond-${a}-${s}-${c}`, () => At(a, o, s, t.rarete)), p = t.pvMax !== void 0 && typeof t.pv == "number" && t.pv < t.pvMax, m = t.pv === null ? "" : `<g data-info="Points de vie${t.pvMax === void 0 ? "" : ` (maximum ${t.pvMax})`} : à 0, ${t.categorie === "Bâtiment" ? "le bâtiment est détruit" : "le pion est éliminé"}.">${De(286, 425, 19.5, G(String(t.pv)), p ? "#e8b4a8" : void 0)}</g>`;
	if (s === "grilles") {
		let e = X(t.deplacement), n = X(t.portee);
		f += `<text x="92" y="207" text-anchor="middle" style="${Tt}font-size:11.5px;letter-spacing:.8px;fill:#4a3826">Déplacement <tspan style="${Y}font-weight:700;font-size:14px;fill:${u}">${e.nombre}</tspan></text><text x="228" y="207" text-anchor="middle" style="${Tt}font-size:11.5px;letter-spacing:.8px;fill:#4a3826">Portée <tspan style="${Y}font-weight:700;font-size:14px;fill:${d}">${n.nombre}</tspan></text>`, f += `<g data-info="Déplacement : ${K(t.deplacement)} (H V = horizontal et vertical, D = diagonale, L = saut du cavalier).">${$("grille", je(57, 219, 10, e.marquee, u, e.fleches))}</g><g data-info="Portée : ${K(t.portee)} (${t.portee?.saut ? "saut du cavalier, par-dessus les pions" : "la ligne de tir s'arrête au premier pion"}).">${$("grille", je(193, 219, 10, n.marquee, d, n.fleches))}</g>`;
		let r = t.ecartAtk ? t.ecartAtk > 0 ? l : "#c9a196" : void 0;
		f += `<g data-info="Attaque : dégâts infligés par chaque attaque.">${Ee(34, 425, 19.5, G(String(t.atk)), !0, r)}</g>${m}`;
	} else s === "plein" && (f += (t.coutAmelioration ? Dt(t, r) : "") + m);
	let h = 0;
	for (let r of n) {
		let n = t.coutFaveurs[r];
		n !== void 0 && (f += `<g data-info="${n} faveur${n === 1 ? "" : "s"} ${e[r]}.">${ye(30, 32 + h++ * 36, 16, r, n)}</g>`);
	}
	return t.coutDollars && (f += `<g data-info="${t.coutDollars} PO (Pièces d'Or).">${be(30, 32 + h * 36, 16, t.coutDollars)}</g>`), Se(t.rarete) && (f += Q(`lisere-${c}`, () => Se(t.rarete))), y("0 0 320 448", f, "dessin-carte");
}
var Mt = (e, t) => (W.carte ?? jt)(e, t);
function Nt() {
	ne(), W.defs && typeof document < "u" && !document.getElementById("defs-theme") && re("defs-theme", W.defs());
}
var Pt = /* @__PURE__ */ new Map(), Ft = /* @__PURE__ */ new Map(), It = /* @__PURE__ */ new Map(), Lt = (e, t) => `${J(e.categorie)}|${t.replace(/<svg.*?<\/svg>/g, "").replace(/<[^>]+>/g, "")}`;
function Rt(e, t = {}) {
	Nt();
	let n = e.categorie === "Sort" ? "sort" : e.categorie === "Bâtiment" ? "batiment" : "pion", r = (e.ambiance ?? "").trim(), i = [
		"carte-jeu",
		`theme-${W.id}`,
		`deck-${e.famille}`,
		`rarete-${J(e.rarete)}`,
		`categorie-${J(e.categorie)}`,
		`gabarit-${n}`,
		...r ? ["avec-ambiance"] : [],
		...t.classes ?? []
	], a = t.action ? ` data-action="${t.action}" role="button" tabindex="0"` : "", o = t.largeur ? ` style="--l:${t.largeur}"` : "", s = e.types.filter((t) => t !== e.categorie), c = [
		e.categorie,
		s.join(", "),
		e.largeur > 1 ? `${e.largeur} cases` : ""
	].filter(Boolean).join(" · "), l = Ct(e.effet, e.categorie, t.actifs), u = Lt(e, l) + (r ? "|ambiance" : ""), d = Pt.get(e.nom), f = Ft.get(u), p = It.get(`${n}|${r}`);
	return `<div class="${i.join(" ")}"${a}${St(t.donnees)}${o}${t.titre ? ` title="${G(t.titre)}"` : ""}>
    ${Mt(e, t)}${W.grain === !1 ? "" : "<span class=\"grain\"></span>"}${W.surcouche?.(e, t) ?? ""}
    <span class="nom"${d ? ` style="--taille:${d}" data-ajuste="1"` : ""}><span>${G(e.nom)}</span></span>
    <span class="type">${G(c)}</span>
    <span class="texte"${f ? ` style="--taille:${f}" data-ajuste="1"` : ""} data-cle="${G(u)}"><span class="lignes">${l}</span></span>${r ? `
    <span class="ambiance"${p ? ` style="--taille:${p}" data-ajuste="1"` : ""} data-cle="${G(`${n}|${r}`)}"><span>${G(r).replace(/\n/g, "<br>")}</span></span>` : ""}
  </div>`;
}
function zt(e) {
	let t = typeof document > "u" || !document.fonts || document.fonts.status === "loaded";
	for (let n of e.querySelectorAll(".carte-jeu .nom:not([data-ajuste])")) {
		let e = n.firstElementChild;
		if (!e || !n.clientWidth) continue;
		let r = W.tailles?.nom ?? 18;
		for (n.style.setProperty("--taille", String(r)); e.offsetWidth > n.clientWidth && r > 8;) n.style.setProperty("--taille", String(r -= .5));
		n.dataset.ajuste = "1", r < 12 && (n.dataset.serre = "1"), t && Pt.set(e.textContent ?? "", r);
	}
	for (let n of e.querySelectorAll(".carte-jeu .texte:not([data-ajuste])")) {
		let e = n.firstElementChild;
		if (!e || !n.clientHeight) continue;
		let r = n.closest(".gabarit-sort") ? W.tailles?.texteSort ?? 21 : W.tailles?.texte ?? 19;
		for (n.style.setProperty("--taille", String(r)); e.offsetHeight > n.clientHeight + .5 && r > 7;) n.style.setProperty("--taille", String(r -= .5));
		n.dataset.ajuste = "1", r < 11.5 && (n.dataset.serre = "1"), t && n.dataset.cle && Ft.set(n.dataset.cle, r);
	}
	for (let n of e.querySelectorAll(".carte-jeu .ambiance:not([data-ajuste])")) {
		let e = n.firstElementChild;
		if (!e || !n.clientHeight) continue;
		let r = W.tailles?.ambiance ?? 13;
		for (n.style.setProperty("--taille", String(r)); e.offsetHeight > n.clientHeight + .5 && r > 7;) n.style.setProperty("--taille", String(r -= .5));
		n.dataset.ajuste = "1", r < 10 && (n.dataset.serre = "1"), t && n.dataset.cle && It.set(n.dataset.cle, r);
	}
}
function Bt(t, n = {}) {
	Nt();
	let r = n.largeur ? ` style="--l:${n.largeur}"` : "", i = t ?? "universelles", a = n.titre ?? (i === "universelles" || i === "neutre" ? "Universelles" : e[i]), o = W.dos ? W.dos(i, a, n.carte, n.variante) : Ne(i, a);
	return `<div class="dos-carte theme-${W.id} deck-${i} ${(n.classes ?? []).join(" ")}"${r}>${o}${W.grain === !1 ? "" : "<span class=\"grain\"></span>"}</div>`;
}
export { zt as ajusterTextes, Rt as carteHtml, Bt as dosHtml, wt as ficheModele };
