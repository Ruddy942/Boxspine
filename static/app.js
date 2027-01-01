"use strict";
const $ = (s, el = document) => el.querySelector(s);
// Les textes sont écrits en français, langue-en.js donne leur traduction. La langue ne change qu'en rechargeant la page.
const LANGUE = document.documentElement.lang;
const REGION = navigator.languages.find((l) => l.startsWith(LANGUE)) ?? { fr: "fr-FR", en: "en-US" }[LANGUE];
const t = (texte, valeurs) => {
  const traduit = LANGUES[LANGUE]?.[texte] ?? texte;
  return valeurs ? traduit.replace(/\{(\w+)\}/g, (_, cle) => valeurs[cle]) : traduit;
};
function traduirePage() {
  const textes = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (textes.nextNode()) {
    const n = textes.currentNode, cle = n.data.replace(/\s+/g, " ").trim();
    if (cle) n.data = n.data.replace(/\S[^]*\S|\S/, () => t(cle));
  }
  for (const nom of ["aria-label", "title", "placeholder"]) for (const n of document.querySelectorAll(`[${nom}]`)) n.setAttribute(nom, t(n.getAttribute(nom)));
}
if (LANGUE !== "fr") traduirePage();
document.documentElement.classList.add("pret");
const singulier = (n) => new Intl.PluralRules(LANGUE).select(n) === "one";
const pluriel = (n, un, plusieurs = `${un}s`) => `${n} ${t(singulier(n) ? un : plusieurs)}`;
const minuscule = (texte) => texte.replace(/^./, (l) => l.toLowerCase());
const etat = { objets: [], consoles: [], modeles: [], igdb: false, onglet: "collection", choix: new Set(), genre: "", precis: null, format: null, etagere: localStorage.getItem("etagere") === "1", avancement: null, inverse: false, boutons: "neutre", apparence: {}, profil: null, profils: [] };
const LIBELLES = { a_faire: t("À faire"), en_cours: t("En cours"), fini: t("Fini"), abandonne: t("Abandonné") };
const LETTRES = { a_faire: "M4.5 3l7 10M11.5 3l-7 10", en_cours: "M4.5 3 8 8.2 11.5 3M8 8.2V13", fini: "M4.3 13 8 3l3.7 10M5.6 9.7h4.8", abandonne: "M5 3h3.500a2.400 2.400 0 0 1 0 4.800H5zM5 7.800h4.100a2.600 2.600 0 0 1 0 5.200H5z" };
const FORMES = {
  playstation: { a_faire: "M3 3h10v10H3z", en_cours: "M8 2.5 14 13H2z", fini: "M8 2.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z", abandonne: "M3 3l10 10M13 3 3 13" },
  xbox: LETTRES, nintendo: LETTRES, // A fini, B abandonné, X à faire, Y en cours
  neutre: { a_faire: "M8 2.500a5.500 5.500 0 1 0 0 11 5.500 5.500 0 0 0 0-11zM8 5v3.200l2.200 1.300", en_cours: "M5.200 3v10L13 8z", fini: "M2.800 8.500l3.500 3.500 7-7.500", abandonne: "M8 2.500a5.500 5.500 0 1 0 0 11 5.500 5.500 0 0 0 0-11zM4.200 4.200l7.600 7.600" },
};
// Un jeu en boîte à qui il manque quelque chose, ou dont le disque est HS
const manque = (o) => o.format !== "numerique" && Boolean(o.hs || !o.boite || !o.notice);
const surCartouche = (o) => /switch|nintendo (64|3?ds)|super nintendo|^nes$|game ?boy|mega drive|master system|game gear|vita/i.test(consoleDe(o).nom);
const enPanne = (o) => t(o.type !== "jeu" ? "En panne" : surCartouche(o) ? "Cartouche HS" : "Disque HS");
const ONGLETS = [
  ["collection", t("Mes jeux"), (o) => o.liste === "collection" && o.type === "jeu"],
  ["consoles", t("Consoles"), (o) => o.liste === "collection" && o.type === "console"],
  ["accessoires", t("Accessoires"), (o) => o.liste === "collection" && o.type === "accessoire"],
  ["envie", t("Envies"), (o) => o.liste === "envie"],
  ["incomplets", t("Incomplets"), (o) => o.liste === "collection" && o.type === "jeu" && manque(o)],
  ["pretes", t("Prêtés"), (o) => o.liste === "collection" && o.prete_a],
];
const COEUR = "M12 20.300S3.500 15.200 3.500 9.200A4.600 4.600 0 0 1 12 6.700a4.600 4.600 0 0 1 8.500 2.500c0 6-8.500 11.100-8.500 11.100z";
const ICONES = {
  collection: "M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM9 3v18M12.500 8h3",
  consoles: "M3 8h18a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM5.500 12h6M17.500 12h.01M5.500 16v2.500M18.500 16v2.500",
  accessoires: "M7.500 7h9a5 5 0 0 1 4.900 4l.9 4.500a2.600 2.600 0 0 1-4.500 2.200L15.500 15h-7l-2.300 2.700a2.600 2.600 0 0 1-4.500-2.200L2.600 11a5 5 0 0 1 4.900-4zM8 9.500v3M6.500 11h3M15 11h.01M17.500 11h.01",
  envie: COEUR,
  pretes: "M4 8h13M13.500 4.500 17 8l-3.500 3.500M20 16H7M10.500 12.500 7 16l3.500 3.500",
  incomplets: "M9 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h3zM12 3h2.500M17.500 3h.5a1 1 0 0 1 1 1v1M19 8v2.500M19 13.500V16M19 19v1a1 1 0 0 1-1 1h-.5M14.500 21H12",
  stats: "M5 20v-7M12 20V4M19 20V10",
  etagere: "M3 20.500h18M5 4h4v13H5zM9 6.500h4V17H9zM14.200 7.300l3.300-1.100L21 16l-3.300 1.200z",
  jaquettes: "M4 4h6.500v7H4zM13.500 4H20v7h-6.500zM4 14h6.500v6.500H4zM13.500 14H20v6.500h-6.500z",
};
const PIECES = {
  boite: ICONES.collection,
  notice: "M12 6.500C10 5 7 4.500 3.500 5v13.500c3.500-.5 6.500 0 8.500 1.500 2-1.500 5-2 8.500-1.500V5C17 4.500 14 5 12 6.500zM12 6.500V20",
  disque: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z",
  cartouche: "M6 3.500h12a1 1 0 0 1 1 1V20.500H5v-16a1 1 0 0 1 1-1zM8.500 7h7v6h-7zM9 20.500V17h6v3.500",
};
// Boîte, notice et disque d'un exemplaire : [dessin, texte, bon ou non]
function pieces(o) {
  if (o.liste === "envie" || (o.type === "jeu" && o.format === "numerique")) return [];
  const [support, nom] = o.type !== "jeu" ? [ICONES[o.type === "console" ? "consoles" : "accessoires"], "En état de marche"] : surCartouche(o) ? [PIECES.cartouche, "Cartouche"] : [PIECES.disque, "Disque"];
  return [[PIECES.boite, t(o.boite ? "Boîte" : "Sans boîte"), o.boite], [PIECES.notice, t(o.notice ? "Notice" : "Sans notice"), o.notice],
    [support, o.hs ? enPanne(o) : t(nom), !o.hs]];
}
const signes = (liste) => liste.map(([d, nom, bon]) => el("span", { class: bon ? "" : "non", role: "img", "aria-label": nom, title: nom }, icone(d)));
const VIDES = {
  collection: [t("Aucun jeu pour l'instant"), t("Ajoute ton premier jeu à la main ou avec son code-barres.")],
  consoles: [t("Aucune console pour l'instant"), t("Ajoute les consoles que tu as.")],
  accessoires: [t("Aucun accessoire pour l'instant"), t("Ajoute tes manettes, casques, caméras…")],
  envie: [t("Ta liste d'envies est vide"), t("Note ici les jeux que tu cherches.")],
  incomplets: [t("Tous tes jeux sont complets"), t("Les jeux sans boîte, sans notice ou HS apparaissent ici.")],
  pretes: [t("Aucun prêt en cours"), t("Remplis « Prêté à » dans la fiche d'un jeu pour le retrouver ici.")],
};
const simple = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const total = (objets) => objets.reduce((s, o) => s + o.quantite, 0);
const NOMS = { collection: ["jeu", "jeux"], consoles: ["console"], accessoires: ["accessoire"], envie: ["envie"], incomplets: ["jeu incomplet", "jeux incomplets"], pretes: ["prêt"] };
// La monnaie choisie, sinon celle du pays du navigateur
const MONNAIES = { US: "USD", GB: "GBP", CA: "CAD", AU: "AUD", CH: "CHF", JP: "JPY" };
const monnaie = () => etat.apparence.monnaie || (MONNAIES[new Intl.Locale(REGION).region] ?? (LANGUE === "en" ? "USD" : "EUR"));
const argent = (n) => n.toLocaleString(REGION, { style: "currency", currency: monnaie() });
const heures = (h) => `${h < 1.5 ? 1 : Math.round(h).toLocaleString(REGION)}\u00a0h`;
// Nombre tapé dans la fiche : en anglais, « 1,234 » veut dire mille deux cent trente-quatre
const lireNombre = (texte) => { const s = texte.replace(/[\sh\p{Sc}]/gu, ""); return (LANGUE === "en" ? s.replace(/,(?=\d{3}(\D|$))/g, "") : s).replace(",", "."); };
// Les genres d'IGDB sont enregistrés en français, quelle que soit la langue
const etiquettesDe = (o) => (o.etiquettes ?? "").split(",").map((e) => e.trim()).filter(Boolean);
const genresDe = (o) => o.genre.split(",").map((g) => g.trim()).filter(Boolean);
const genresVus = (o) => genresDe(o).map((g) => t(g)).join(", ");
const consoleDe = (o) => etat.consoles.find((c) => c.id === o.console_id) ?? { court: "?", nom: "?" };

function el(balise, attributs = {}, ...enfants) {
  const n = document.createElement(balise);
  for (const [k, v] of Object.entries(attributs)) {
    if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) n.setAttribute(k, v === true ? "" : v);
  }
  n.append(...enfants.filter((e) => e != null && e !== false));
  return n;
}
function icone(d) {
  const svg = dessin(d);
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", "ic");
  return svg;
}
const FAMILLES = [["PlayStation", /playstation|^ps ?(vita|p|[1-9])\b/i], ["Xbox", /xbox/i], ["Nintendo", /nintendo|switch|wii|gamecube|game ?boy|\bs?nes\b/i], ["Sega", /sega|dreamcast|saturn|mega ?drive|master system|game gear/i]];
// Quels boutons de manette dessiner : ceux choisis dans les Réglages, ou ceux de la marque de la console.
// Sega, Atari et les autres ont les symboles.
function marque(c) {
  if (etat.boutons !== "auto") return etat.boutons;
  const famille = FAMILLES.find(([, motif]) => motif.test(c?.nom ?? ""))?.[0].toLowerCase();
  return famille in FORMES ? famille : "neutre";
}
const forme = (avancement, style) => dessin(FORMES[style][avancement]);
function dessin(d) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  p.setAttribute("d", d);
  svg.append(p);
  return svg;
}
async function api(url, methode = "GET", corps) {
  const brut = corps instanceof Blob;
  let r;
  try {
    r = await fetch(url, { method: methode, headers: { "X-Boxspine": "1", ...(etat.profil ? { "X-Profil": etat.profil } : {}), ...(corps && !brut ? { "Content-Type": "application/json" } : {}) },
      body: corps === undefined ? undefined : brut ? corps : JSON.stringify(corps) });
  } catch { throw new Error(t("Connexion impossible. Vérifie ton réseau.")); }
  const data = await r.json().catch(() => ({}));
  if (r.status === 401) choisirProfil();
  if (data.envies_retirees?.length) {
    etat.objets = etat.objets.filter((o) => !data.envies_retirees.includes(o.id));
    setTimeout(() => message(t("Retiré de tes envies")), 1800);
  }
  if (!r.ok) throw new Error(data.modele ? t(data.modele, Object.fromEntries(Object.entries(data.valeurs).map(([k, v]) => [k, t(String(v))]))) : t(data.erreur ?? "Quelque chose n'a pas marché. Réessaie."));
  return data;
}
// Une fenêtre ouverte compte comme une page : le bouton précédent ferme la dernière ouverte
let lieu = "", refermee = false, fenetres = [];
const ouvertes = () => (fenetres = fenetres.filter((d) => d.open));
const etage = () => history.state?.fenetre ?? 0;
function fenetre(d) {
  d.showModal();
  fenetres = [...ouvertes().filter((x) => x !== d), d];
  if (etage() >= fenetres.length) return;  // elle en remplace une autre
  lieu = location.href;
  history.pushState({ fenetre: fenetres.length }, "");
}
document.querySelectorAll("dialog:not(#qui)").forEach((d) => d.addEventListener("close", () => {
  const trop = etage() - ouvertes().length;
  if (trop > 0 && !$("#qui").open) { refermee = true; history.go(-trop); }
}));
if (etage()) history.replaceState(null, "");  // page rechargée fenêtre ouverte
addEventListener("popstate", () => {
  if (refermee) { refermee = false; return; }
  const trop = ouvertes().slice(etage());
  trop.forEach((d) => d.close());
  if (!trop.length || location.href !== lieu) aiguiller();
});
let minuterie;
function message(texte) {
  const m = $("#message");
  m.textContent = texte;
  m.hidden = false;
  // Un <dialog> ouvert passe au-dessus de la page : le message doit être dedans pour se voir
  ([...document.querySelectorAll("dialog[open]")].pop() ?? document.body).append(m);
  clearTimeout(minuterie);
  minuterie = setTimeout(() => { m.hidden = true; }, 3500);
}
function remplace(objet) {
  const i = etat.objets.findIndex((o) => o.id === objet.id);
  if (i < 0) etat.objets.push(objet); else etat.objets[i] = objet;
}

// ------------------------------------------------------------------ liste
// Ta console si tu as choisi son modèle, sinon le premier modèle du catalogue
function photoConsole(c) {
  const mien = etat.objets.find((o) => o.type === "console" && o.console_id === c.id && o.liste === "collection" && etat.modeles.find((m) => m.id === o.modele)?.photo)?.modele;
  const id = mien ?? etat.modeles.find((m) => m.type === "console" && m.console === c.court && m.photo)?.id;
  return el("span", { class: "photo" }, id ? el("img", { src: `/materiel/${id}.jpg`, alt: "" }) : c.nom);
}
function bandeau(o, c = consoleDe(o), nombre) {
  return el("span", { class: `bandeau c-${c.court.toLowerCase().replace(/[^a-z0-9]/g, "")}` }, c.court, o.type === "jeu" && o.format === "numerique" && el("em", {}, t("Numérique")), nombre && el("em", {}, String(nombre)));
}
function carte(o, detail = "") {
  const c = consoleDe(o);
  const image = el("span", { class: "image" }, o.jaquette ? el("img", { src: `/jaquettes/${o.jaquette}`, alt: "", loading: "lazy" }) : el("span", { class: "sans" }, o.titre));
  if (o.prete_a) image.append(el("span", { class: "etiq" }, t("Prêté à {nom}", { nom: o.prete_a })));
  // Sur les cartes, seulement ce qui ne va pas ; pour le matériel, seulement les pannes
  const absents = pieces(o).filter(([, , bon], i) => !bon && (o.type === "jeu" || i === 2));
  if (absents.length) image.append(el("span", { class: "pieces" }, ...signes(absents)));
  if (o.quantite > 1) image.append(el("span", { class: "fois" }, `×${o.quantite}`));
  const joue = o.type === "jeu" && o.liste !== "envie";
  if (joue) image.append(el("span", { class: `touche ${o.avancement} b-${marque(c)}`, role: "img", "aria-label": LIBELLES[o.avancement], title: LIBELLES[o.avancement] }, forme(o.avancement, marque(c))));
  const sous = detail ? el("span", { class: "sous" }, detail) : joue
    ? o.note != null && el("span", { class: "sous" }, `${o.note}/10`)
    : el("span", { class: "sous" }, o.type === "accessoire" ? t("Accessoire") : o.type === "console" ? t("Console") : String(o.annee ?? ""));
  return el("a", { class: `jeu ${o.type === "jeu" ? "" : "materiel"}`, href: `#/${o.id}` },
    el("span", { class: "boitier" }, bandeau(o, c), image),
    el("span", { class: "titre" }, o.titre), sous);
}
// Un jeu vu de côté : la couleur vient de sa jaquette, le haut de sa console, l'épaisseur de la longueur du titre
const regle = document.createElement("canvas").getContext("2d"), couleurs = new Map(); // image -> couleur de la tranche
// Couleurs dans l'espace OKLab : les écarts y correspondent à ce que voit l'œil
function oklab(...rvb) {
  const [r, v, b] = rvb.map((k) => (k /= 255) <= 0.04045 ? k / 12.92 : ((k + 0.055) / 1.055) ** 2.4);
  const l = Math.cbrt(0.4122 * r + 0.5363 * v + 0.0515 * b), m = Math.cbrt(0.2119 * r + 0.6807 * v + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * v + 0.6300 * b);
  return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.9780 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s];
}
// Les six couleurs principales d'une image, avec leur part de la surface
function palette(img) {
  const n = 32, toile = document.createElement("canvas");
  toile.width = toile.height = n;
  const x = toile.getContext("2d", { willReadFrequently: true });
  x.drawImage(img, 0, 0, n, n);
  const d = x.getImageData(0, 0, n, n).data, points = Array.from({ length: n * n }, (_, i) => oklab(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]));
  const ecart = (p, c) => (p[0] - c[0]) ** 2 * 0.4 + ((p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2) * 4;
  let centres = [points[0]], groupes;
  while (centres.length < 6) {
    const loin = points.map((p) => Math.min(...centres.map((c) => ecart(p, c))));
    centres.push(points[loin.indexOf(Math.max(...loin))]);
  }
  for (let tour = 0; tour < 8; tour++) {
    groupes = centres.map(() => [0, 0, 0, 0]);
    for (const p of points) {
      const e = centres.map((c) => ecart(p, c)), g = groupes[e.indexOf(Math.min(...e))];
      g[0]++; g[1] += p[0]; g[2] += p[1]; g[3] += p[2];
    }
    centres = groupes.map((g, i) => g[0] ? [g[1] / g[0], g[2] / g[0], g[3] / g[0]] : centres[i]);
  }
  return centres.map(([l, a, b], i) => ({ part: groupes[i][0] / points.length, l, c: Math.hypot(a, b), h: (Math.atan2(b, a) * 180 / Math.PI + 360) % 360 }));
}
function couleurDos(img) {
  const chaud = (k) => k.h > 45 && k.h < 118;
  // Une grande surface ou une couleur vive l'emporte ; les bruns ternes (peau, terre, fumée) passent après
  const [k] = palette(img).map((k) => ({ ...k, score: k.part ** 0.7 * (0.03 + k.c) * (chaud(k) && k.c < 0.1 ? 0.45 : 1) * (k.l < 0.14 ? 0.4 : 1) })).sort((a, b) => b.score - a.score);
  let { l, c, h } = k, clair = false;
  if (c < 0.035) { clair = l > 0.72; l = clair ? 0.87 : Math.min(0.36, Math.max(0.25, l)); }
  // Un jaune ou un orange assombri vire au marron : il reste clair, avec un titre noir
  else if (chaud(k) && c >= 0.07) { clair = true; l = Math.min(0.84, Math.max(h > 70 ? 0.76 : 0.7, l)); c = Math.min(0.165, c * 1.25); }
  else if (chaud(k)) l = Math.min(0.36, Math.max(0.27, l));
  else { l = Math.min(0.44, Math.max(0.3, l)); c = Math.min(0.17, c * 1.2); }
  return [`oklch(${l.toFixed(3)} ${c.toFixed(3)} ${Math.round(h)})`, clair];
}
function tranche(o) {
  const c = consoleDe(o), joue = o.type === "jeu" && o.liste !== "envie", telephone = matchMedia("(max-width: 760px)").matches;
  regle.font = `600 ${telephone ? 15 : 17}px Bahnschrift, "DIN Alternate", "Segoe UI", sans-serif`;
  const lignes = Math.min(3, Math.ceil(regle.measureText(o.titre).width * 1.12 / (telephone ? 116 : 172)));
  const haut = bandeau({}, c), art = o.jaquette && el("img", { src: `/jaquettes/${o.jaquette}`, alt: "", loading: "lazy" });
  if (c.court.length > 6) haut.textContent = "";
  const n = el("a", { class: `tranche l${lignes}${o.prete_a && etat.onglet !== "pretes" ? " partie" : ""}`, href: `#/${o.id}`, "aria-label": [o.titre, c.nom, joue && LIBELLES[o.avancement], o.prete_a && t("Prêté à {nom}", { nom: o.prete_a })].filter(Boolean).join(", ") },
    haut, el("span", { class: "dos" }, el("span", {}, o.titre)), art && el("span", { class: "art" }, art),
    joue && el("span", { class: `touche ${o.avancement} b-${marque(c)}` }, forme(o.avancement, marque(c))));
  const peindre = () => { const [fond, clair] = couleurs.get(o.jaquette); n.style.setProperty("--dos", fond); n.classList.toggle("claire", clair); };
  if (couleurs.has(o.jaquette)) peindre();
  else if (art) art.addEventListener("load", () => { couleurs.set(o.jaquette, couleurDos(art)); peindre(); }, { once: true });
  return n;
}
// La collection dans un seul fichier à ouvrir sans le serveur. La liste se lit même si le téléphone n'exécute pas le script
const echapper = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
function pageHorsConnexion(objets) {
  const partie = (titre, liste) => {
    const groupes = new Map();
    for (const o of [...liste].sort((a, b) => consoleDe(a).nom.localeCompare(consoleDe(b).nom, LANGUE) || parTitre(a, b))) {
      const nom = consoleDe(o).nom;
      if (!groupes.has(nom)) groupes.set(nom, []);
      const plus = [o.edition, o.type === "jeu" && o.liste !== "envie" && o.format === "numerique" && t("Numérique"), o.quantite > 1 && `× ${o.quantite}`].filter(Boolean).join(" · ");
      groupes.get(nom).push(`<li>${echapper(o.titre)}${plus ? ` <small>${echapper(plus)}</small>` : ""}</li>`);
    }
    return `<section><h2>${echapper(titre)} (${liste.length})</h2>${[...groupes].map(([nom, lignes]) => `<div><h3>${echapper(nom)}</h3><ul>${lignes.join("")}</ul></div>`).join("") || "<p>–</p>"}</section>`;
  };
  const recherche = `const simple = (s) => s.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase();
const champ = document.querySelector("input"), rien = document.querySelector("#rien");
champ.hidden = false;
champ.addEventListener("input", () => {
  const mots = simple(champ.value).split(/\\s+/).filter(Boolean);
  for (const li of document.querySelectorAll("li")) {
    const texte = simple(li.textContent + " " + li.closest("div").querySelector("h3").textContent);
    li.hidden = !mots.every((m) => texte.includes(m));
  }
  for (const bloc of document.querySelectorAll("div, section")) bloc.hidden = mots.length > 0 && !bloc.querySelector("li:not([hidden])");
  rien.hidden = !mots.length || Boolean(document.querySelector("li:not([hidden])"));
});`;
  return `<!doctype html>
<html lang="${LANGUE}"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Boxspine</title>
<style>
body { font: 17px/1.4 system-ui, sans-serif; margin: 0 auto; max-width: 40rem; padding: 0 1rem 3rem; background: #14161c; color: #eef0f4; }
input { position: sticky; top: 0; box-sizing: border-box; width: 100%; padding: .8rem; margin: .6rem 0; font: inherit; border-radius: .6rem; border: 1px solid #555b6b; background: #20232c; color: inherit; }
h2 { margin: 1.5rem 0 .3rem; } h3 { margin: 1rem 0 .2rem; color: #9db4ff; font-size: 1rem; }
ul { list-style: none; margin: 0; padding: 0; } li { padding: .35rem 0; border-bottom: 1px solid #2a2e39; } small { color: #9aa0ae; }
[hidden] { display: none; }
</style>
<h1>Boxspine</h1>
<p><small>${echapper(t("Liste du {date}", { date: new Date().toLocaleDateString(REGION) }))}</small></p>
<input type="search" placeholder="${echapper(t("Titre ou console"))}" autocomplete="off" hidden>
<p id="rien" hidden><b>${echapper(t("Pas dans ta liste"))}</b></p>
${partie(t("Ma collection"), objets.filter((o) => o.liste === "collection"))}
${partie(t("Envies"), objets.filter((o) => o.liste === "envie"))}
<script>${recherche}<\/script>
</html>`;
}
$("#poche").addEventListener("click", () => {
  const url = URL.createObjectURL(new Blob([pageHorsConnexion(etat.objets)], { type: "text/html" }));
  const lien = el("a", { href: url, download: "boxspine.html" });
  document.body.append(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
});

// Pour les idées cadeaux : la liste d'envies en texte, rangée par console
function texteEnvies(objets) {
  const groupes = new Map();
  for (const o of objets) {
    const nom = o.console_id ? consoleDe(o).nom : t("Autres");
    groupes.set(nom, [...groupes.get(nom) ?? [], `- ${o.titre}${o.edition ? ` (${o.edition})` : ""}`]);
  }
  return [t("Ma liste d'envies"), ...[...groupes].map(([nom, lignes]) => `\n${nom}\n${lignes.join("\n")}`)].join("\n");
}
function copier(texte) {
  if (navigator.clipboard) return navigator.clipboard.writeText(texte);
  // Sans HTTPS, le presse-papiers moderne n'existe pas
  const zone = el("textarea", { class: "cache" });
  zone.value = texte; document.body.append(zone); zone.select();
  const fait = document.execCommand("copy");
  zone.remove();
  return fait ? Promise.resolve() : Promise.reject(new Error("copie"));
}
// En image, les envies sont montrées de face : la personne qui offre doit reconnaître la boîte
async function imageEnvies(objets) {
  const L = 1200, marge = 48, colonnes = 4, ecart = 28, l = (L - 2 * marge - (colonnes - 1) * ecart) / colonnes, h = Math.round(l * 1.3), pas = h + 108, entete = 130;
  const police = getComputedStyle(document.body).getPropertyValue("--din"), teinte = (nom) => getComputedStyle(document.documentElement).getPropertyValue(nom).trim();
  const charger = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const jaquettes = await Promise.all(objets.map((o) => o.jaquette ? charger(`/jaquettes/${o.jaquette}`) : null));
  const H = entete + Math.ceil(objets.length / colonnes) * pas + 60, echelle = Math.min(1, 16000 / H), toile = document.createElement("canvas");
  toile.width = L * echelle; toile.height = H * echelle;
  const c = toile.getContext("2d");
  c.scale(echelle, echelle);
  c.fillStyle = teinte("--fond"); c.fillRect(0, 0, L, H);
  c.fillStyle = teinte("--texte"); c.font = `700 52px ${police}`; c.fillText(t("Ma liste d'envies"), marge, 82);
  // Coupe un texte trop large, avec des points de suspension
  const couper = (texte) => {
    if (c.measureText(texte).width <= l) return texte;
    while (texte.length > 1 && c.measureText(`${texte}…`).width > l) texte = texte.slice(0, -1);
    return `${texte.trim()}…`;
  };
  objets.forEach((o, i) => {
    const x = marge + (i % colonnes) * (l + ecart), y = entete + Math.floor(i / colonnes) * pas, img = jaquettes[i];
    c.fillStyle = teinte("--plan"); c.fillRect(x, y, l, h);
    if (img) {
      const k = Math.min(l / img.width, h / img.height);
      c.drawImage(img, x + (l - img.width * k) / 2, y + (h - img.height * k) / 2, img.width * k, img.height * k);
    }
    c.fillStyle = teinte("--texte"); c.font = `600 22px ${police}`;
    const mots = o.titre.split(" "), lignes = [mots.shift()];
    for (const mot of mots) {
      if (lignes.length > 1 || c.measureText(`${lignes[0]} ${mot}`).width <= l) lignes[lignes.length - 1] += ` ${mot}`;
      else lignes.push(mot);
    }
    lignes.forEach((ligne, n) => c.fillText(couper(ligne), x, y + h + 30 + n * 25));
    c.fillStyle = teinte("--doux"); c.font = `600 19px ${police}`;
    if (o.console_id) c.fillText(couper(consoleDe(o).nom), x, y + h + 86);
  });
  return new Promise((ok) => toile.toBlob(ok, "image/png"));
}
// L'étagère affichée (filtres et tri compris) dessinée dans une image, pour la montrer
async function imageEtagere(objets) {
  const L = 1600, marge = 48, haut = 280, pas = haut + 30, entete = 130, pied = 70, police = getComputedStyle(document.body).getPropertyValue("--din");
  const teinte = (nom) => getComputedStyle(document.documentElement).getPropertyValue(nom).trim();
  const charger = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const jaquettes = [];
  for (let i = 0; i < objets.length; i += 24) jaquettes.push(...await Promise.all(objets.slice(i, i + 24).map((o) => o.jaquette ? charger(`/jaquettes/${o.jaquette}`) : null)));
  // La place de chaque tranche, rangée après rangée
  const places = [];
  let x = marge, rang = 0;
  const lettres = reperes(objets);
  objets.forEach((o, i) => {
    const l = o.titre.length > 46 ? 62 : o.titre.length > 23 ? 50 : 38, plaque = lettres[i] ? (lettres[i].length > 1 ? 66 : 44) : 0;
    // La lettre reste sur la même planche que son premier jeu
    if (x + (plaque && plaque + 15) + l > L - marge) { x = marge; rang++; }
    if (plaque) { if (x > marge) x += 12; places.push({ x, y: entete + rang * pas, l: plaque, lettre: lettres[i] }); x += plaque + 3; }
    places.push({ x, y: entete + rang * pas, l, o });
    x += l + 3;
  });
  const H = entete + (rang + 1) * pas + pied, echelle = Math.min(1, 16000 / H), toile = document.createElement("canvas");
  toile.width = L * echelle; toile.height = H * echelle;
  const c = toile.getContext("2d");
  c.scale(echelle, echelle);
  c.fillStyle = teinte("--fond"); c.fillRect(0, 0, L, H);
  c.fillStyle = teinte("--texte"); c.textBaseline = "alphabetic";
  c.font = `700 52px ${police}`; c.fillText(t({ envie: "Envies", pretes: "Prêtés", incomplets: "Incomplets" }[etat.onglet] ?? "Mes jeux"), marge, 82);
  c.textAlign = "right"; c.fillStyle = teinte("--doux"); c.font = `600 30px ${police}`; c.fillText(pluriel(total(objets), "jeu", "jeux"), L - marge, 82); c.textAlign = "left";
  for (let r = 0; r <= rang; r++) {
    c.fillStyle = teinte("--creux"); c.fillRect(marge - 16, entete + r * pas - 10, L - 2 * marge + 32, haut + 10);
    c.fillStyle = teinte("--trait"); c.fillRect(marge - 16, entete + r * pas + haut, L - 2 * marge + 32, 14);
  }
  // La couleur de chaque console vient de la feuille de style
  const bandes = new Map();
  const bande = (o) => {
    if (!bandes.has(o.console_id)) {
      const essai = bandeau({}, consoleDe(o));
      essai.hidden = true; document.body.append(essai);
      const s = getComputedStyle(essai);
      bandes.set(o.console_id, [s.backgroundColor, s.color]); essai.remove();
    }
    return bandes.get(o.console_id);
  };
  let i = -1;
  places.forEach(({ x, y, l, o, lettre }) => {
    if (lettre) {
      c.fillStyle = teinte("--trait"); c.fillRect(x, y, l, haut);
      c.fillStyle = teinte("--fort"); c.fillRect(x, y, l, 48);
      c.fillStyle = teinte("--sur-fort"); c.font = `700 ${lettre.length > 1 ? 21 : 30}px ${police}`; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(lettre, x + l / 2, y + 26); c.textAlign = "left";
      return;
    }
    i++;
    const img = jaquettes[i], art = img ? 80 : 0, court = consoleDe(o).court;
    const [fond, clair] = img ? couleurDos(img) : ["#33353c", false], [couleur, encre] = bande(o);
    c.fillStyle = fond; c.fillRect(x, y, l, haut);
    c.fillStyle = couleur; c.fillRect(x, y, l, 24);
    c.fillStyle = encre; c.font = `700 12px ${police}`; c.textAlign = "center"; c.textBaseline = "middle";
    if (court.length <= 6) c.fillText(court, x + l / 2, y + 13, l - 4);
    c.textAlign = "left";
    if (img) {
      const k = Math.max(l / img.width, art / img.height), w = l / k, h = art / k;
      c.drawImage(img, (img.width - w) / 2, (img.height - h) * 0.3, w, h, x, y + haut - art, l, art);
    }
    // Le titre, écrit de haut en bas, sur autant de lignes que la tranche le permet
    const long = haut - 24 - art - 16, max = l > 56 ? 3 : l > 44 ? 2 : 1, lignes = [""];
    c.font = `600 16px ${police}`;
    for (const mot of o.titre.split(" ")) {
      const suite = lignes.at(-1) ? `${lignes.at(-1)} ${mot}` : mot;
      if (c.measureText(suite).width <= long || !lignes.at(-1)) lignes[lignes.length - 1] = suite;
      else lignes.push(mot);
    }
    if (lignes.length > max) lignes.splice(max - 1, lignes.length, `${lignes.slice(max - 1).join(" ")}`);
    let fin = lignes.at(-1);
    while (fin.length > 1 && c.measureText(fin === lignes.at(-1) ? fin : `${fin}…`).width > long) fin = fin.slice(0, -1);
    if (fin !== lignes.at(-1)) lignes[lignes.length - 1] = `${fin.trim()}…`;
    c.save(); c.translate(x + l / 2, y + 34); c.rotate(Math.PI / 2);
    c.fillStyle = clair ? "#17181b" : "#fff";
    lignes.forEach((ligne, n) => c.fillText(ligne, 0, (n - (lignes.length - 1) / 2) * 17));
    c.restore();
  });
  c.textBaseline = "alphabetic"; c.fillStyle = teinte("--doux"); c.font = `600 24px ${police}`;
  c.fillText("Boxspine · github.com/Ruddy942/Boxspine", marge, H - 28);
  return new Promise((ok) => toile.toBlob(ok, "image/png"));
}
// Des intercalaires entre les lettres ou les années, comme dans un magasin
function reperes(objets) {
  const tri = $("#tri").value, infos = tri === "licence" && classer(etat.objets);
  const repere = tri === "annee" ? (o) => String(o.annee ?? "?") : tri === "titre" || infos ? (o) => { const l = simple(infos && infos.get(o.id)?.licence || o.titre).replace(/[^a-z0-9]/g, "")[0] ?? "#"; return /\d/.test(l) ? "#" : l.toUpperCase(); } : null;
  let dernier = null;
  // La lettre ou l'année à poser devant chaque jeu, seulement quand elle change
  return objets.map((o) => {
    const r = repere?.(o), nouveau = repere && r !== dernier;
    dernier = r;
    return nouveau && objets.length > 12 ? r : null;
  });
}
function etagere(objets) {
  const lettres = reperes(objets);
  return objets.map((o, i) => lettres[i] ? el("span", { class: "debut" }, el("span", { class: `repere${lettres[i].length > 1 ? " long" : ""}`, "aria-hidden": "true" }, lettres[i]), tranche(o)) : tranche(o));
}
// Tri par licence : les licences par ordre alphabétique, puis dedans les sous-séries (Black Ops, Modern Warfare…)
// dans l'ordre de leur premier jeu, puis les jeux par année. La licence est devinée d'après le titre,
// sauf si elle est remplie dans la fiche.
const ROMAINS = { i: 1, ii: 2, iii: 3, iiii: 4, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10, xi: 11, xii: 12, xiii: 13, xiv: 14, xv: 15, xvi: 16 };
const EDITIONS = new Set("remastered remaster remake hd part edition complete definitive ultimate special speciale goty trilogy collection prologue".split(" "));
// Licences que le début du titre ne suffit pas à reconnaître : [ce qu'on cherche, licence, ce qu'on enlève du titre]
const LICENCES = [
  [/^aliens?\b/, "alien"], [/\b007\b/, "007"], [/(marvels )?\bspider man\b/, "spider man"],
  [/^(tom clancys|ghost recon|rainbow six|splinter cell)\b/, "tom clancys", /^tom clancys /],
  ...["metal gear", "batman", "pokemon", "dragon ball", "naruto", "doom", "halo", "lego", "star wars", "super mario", "mario kart", "the legend of zelda", "sonic",
    "crash bandicoot", "spyro", "ratchet and clank", "jak and daxter", "sly", "rayman", "metro", "persona", "yakuza", "tekken", "street fighter", "mortal kombat",
    "the witcher", "dark souls", "monster hunter", "dragon quest", "final fantasy", "kingdom hearts", "forza", "gears of war", "fifa", "pes", "wwe", "nba", "f1",
    "just dance", "kirby", "metroid", "donkey kong", "fire emblem", "the sims", "les sims", "wipeout", "motorstorm", "littlebigplanet"].map((l) => [new RegExp(`^${l}\\b`), l]),
];
function mots(titre) {
  const m = simple(titre).replace(/['’]/g, "").replace(/&/g, " and ").replace(/ [–—-] |:/g, " : ").replace(/[^a-z0-9:]+/g, " ").trim().split(" ");
  // I, V et X seuls sont des chiffres seulement en fin de partie : « Part I », « Grand Theft Auto V »
  return m.map((x, i) => i && ROMAINS[x] && (x.length > 1 || !m[i + 1] || m[i + 1] === ":" || EDITIONS.has(m[i + 1])) ? String(ROMAINS[x]) : x).join(" ");
}
function racine(texte, garde = 0) {
  const m = texte.trim().split(" ").filter(Boolean);
  while (m.length > garde && (/^\d+$/.test(m.at(-1)) || EDITIONS.has(m.at(-1)))) m.pop();
  return m.join(" ");
}
function deviner(titre) {
  const texte = mots(titre), connue = LICENCES.find(([motif]) => motif.test(texte));
  if (connue) return { licence: connue[1], reste: texte.replace(connue[2] ?? connue[0], " "), sure: true };
  return { licence: racine(texte.split(" : ")[0], 1), texte };
}
// Rattache « bioshock infinite » à « bioshock » si les deux existent
const plusCourt = (nom, noms, min) => noms.find((n) => nom.startsWith(`${n} `) && (n.includes(" ") || n.length >= min)) ?? nom;
function classer(objets) {
  const infos = new Map(objets.map((o) => {
    const d = deviner(o.titre);
    return [o.id, o.licence ? { ...d, licence: deviner(o.licence).licence, sure: true, texte: d.texte ?? mots(o.titre) } : d];
  }));
  const tri = (noms) => [...new Set(noms)].filter(Boolean).sort((a, b) => a.length - b.length);
  const noms = tri([...infos.values()].map((d) => d.licence));
  const parLicence = new Map();
  for (const o of objets) {
    const d = infos.get(o.id);
    if (!d.sure) d.licence = plusCourt(d.licence, noms, 7);
    const reste = d.reste ?? (d.texte.startsWith(d.licence) ? d.texte.slice(d.licence.length) : d.texte);
    // Le premier morceau du sous-titre qui n'est pas qu'un numéro ou une édition
    d.serie = reste.split(":").map((p) => racine(p.trim().replace(/^\d+ /, ""))).find(Boolean) ?? "";
    d.annee = o.annee ?? 9999;
    parLicence.set(d.licence, [...(parLicence.get(d.licence) ?? []), d]);
  }
  for (const groupe of parLicence.values()) {
    const series = tri(groupe.map((d) => d.serie)), debut = new Map();
    for (const d of groupe) {
      d.serie = plusCourt(d.serie, series, 5);
      debut.set(d.serie, Math.min(d.annee, debut.get(d.serie) ?? 9999));
    }
    for (const d of groupe) d.debut = d.serie ? debut.get(d.serie) : d.annee;
  }
  return infos;
}
function parLicence(objets) {
  const infos = new Map([...classer(objets.filter((o) => o.type === "jeu")), ...classer(objets.filter((o) => o.type !== "jeu"))]);
  return (a, b) => {
    const x = infos.get(a.id), y = infos.get(b.id);
    // Inversé, les licences vont de Z à A mais chaque série reste dans l'ordre de sortie
    return (etat.inverse ? -1 : 1) * x.licence.localeCompare(y.licence, LANGUE, { numeric: true })
      || x.debut - y.debut || x.serie.localeCompare(y.serie, LANGUE) || x.annee - y.annee || parTitre(a, b);
  };
}

// Valeur comparée, sens de départ (1 croissant, -1 décroissant), puis le texte du bouton dans ce sens et une fois inversé
const TRIS = {
  licence: [null, 1, t("De A à Z"), t("De Z à A")],
  titre: [null, 1, t("De A à Z"), t("De Z à A")],
  recent: [(o) => o.id, -1, t("Récents d'abord"), t("Anciens d'abord")],
  annee: [(o) => o.annee, -1, t("Récents d'abord"), t("Anciens d'abord")],
  note: [(o) => o.note, -1, t("Meilleures d'abord"), t("Moins bonnes d'abord")],
  duree: [(o) => o.duree, 1, t("Courts d'abord"), t("Longs d'abord")],
};
const parTitre = (a, b) => a.titre.localeCompare(b.titre, LANGUE, { numeric: true, sensitivity: "base" });
function comparer(a, b) {
  const [valeur, depart] = TRIS[$("#tri").value], sens = etat.inverse ? -depart : depart;
  if (!valeur) return sens * parTitre(a, b);
  const x = valeur(a), y = valeur(b);
  // Sans note ou sans année : toujours à la fin, quel que soit le sens
  if (x == null || y == null) return (x == null) - (y == null) || parTitre(a, b);
  return sens * (x - y) || parTitre(a, b);
}
const anneeVue = () => location.hash.match(/^#\/annee\/(\d{4})$/)?.[1];
const surStats = () => location.hash === "#/stats" || Boolean(anneeVue());
function onglets() {
  const barre = $("#onglets"), glisse = barre.scrollLeft;
  barre.replaceChildren(...ONGLETS.map(([id, nom, test]) => el("button", { type: "button", class: `o-${id}`, "aria-label": `${nom} (${total(etat.objets.filter(test))})`, "aria-current": !surStats() && etat.onglet === id && "page",
    onclick: () => { etat.onglet = id; etat.selection = null; etat.genre = etat.etiquette = ""; etat.precis = etat.format = null; etat.choix.clear(); etat.avancement = null; versListe(); afficher(); } }, icone(ICONES[id]), el("small", {}, String(total(etat.objets.filter(test)))))),
    el("button", { type: "button", class: "o-stats", "aria-label": t("Statistiques"), "aria-current": surStats() && "page", onclick: () => { location.hash = "#/stats"; } }, icone(ICONES.stats)));
  const actif = $("[aria-current]", barre);
  barre.scrollLeft = Math.min(actif.offsetLeft - 8, Math.max(glisse, actif.offsetLeft + actif.offsetWidth + 8 - barre.clientWidth));
}
const importerBouton = () => { const f = $("[data-liste]").cloneNode(); return el("label", { class: "btn" }, t("Importer une liste"), f); };
// Tant que la collection est vide : les trois étapes pour bien commencer
function bienvenue() {
  const p = moi(), nomme = p.nom !== "Player 1" || p.avatar !== "manette:0";
  const etape = (fait, titre, texte, ...boutons) => el("li", { class: fait ? "fait" : "" }, el("div", {}, el("b", {}, titre), el("span", {}, fait ? t("C'est fait.") : texte)), el("div", {}, ...boutons));
  return [el("strong", {}, t("Bienvenue dans Boxspine")), el("ol", { class: "debuts" },
    etape(nomme, t("Ton profil"), t("Choisis ton nom et ton avatar."), el("button", { class: "btn", type: "button", onclick: () => $("#btn-profil").click() }, t("Choisir"))),
    etape(etat.igdb, t("Les jaquettes"), t("Une clé gratuite les ajoute toutes seules."), el("button", { class: "btn", type: "button", onclick: () => { $("#btn-reglages").click(); const corps = $("#reglages .corps"); corps.scrollTop = $("#en-ligne").offsetTop - corps.offsetTop; } }, t("Activer"))),
    etape(false, t("Tes jeux"), t("Un par un, ou avec ta liste Excel."), el("button", { class: "btn fort", type: "button", onclick: nouveau }, t("Ajouter")), importerBouton()))];
}
function afficher() {
  onglets();
  const [, , test] = ONGLETS.find(([id]) => id === etat.onglet);
  // Physique et numérique, seulement quand il y a des deux
  const tousFormats = etat.objets.filter(test), formats = [["physique", t("Physique")], ["numerique", t("Numérique")]].map(([cle, nom]) => [cle, nom, total(tousFormats.filter((o) => o.format === cle))]);
  if (formats.some(([, , n]) => !n)) etat.format = null;
  $("#formats").replaceChildren(...(formats.every(([, , n]) => n) ? formats.map(([cle, nom, n]) => el("button", { type: "button", "aria-pressed": String(etat.format === cle),
    onclick: () => { etat.format = etat.format === cle ? null : cle; afficher(); } }, nom, el("small", {}, String(n)))) : []));
  const dansOnglet = tousFormats.filter((o) => !etat.format || o.format === etat.format);
  const compte = new Map();
  for (const o of dansOnglet) compte.set(o.console_id, (compte.get(o.console_id) ?? 0) + o.quantite);
  for (const id of etat.choix) if (!compte.has(id)) etat.choix.delete(id);
  const presentes = etat.consoles.filter((c) => compte.has(c.id));
  // Chaque clic ajoute ou retire ; tout choisir revient à ne rien filtrer
  const basculer = (ids) => () => {
    const retire = ids.every((id) => etat.choix.has(id));
    for (const id of ids) if (retire) etat.choix.delete(id); else etat.choix.add(id);
    if (etat.choix.size === compte.size) etat.choix.clear();
    afficher();
  };
  const familles = FAMILLES.map(([nom, motif]) => [nom, presentes.filter((c) => motif.test(c.nom)).map((c) => c.id)]).filter(([, ids]) => ids.length);
  $("#familles").replaceChildren(...(familles.length > 1 ? familles.map(([nom, ids]) => el("button", { type: "button", "aria-pressed": String(ids.every((id) => etat.choix.has(id))), onclick: basculer(ids) },
    nom, el("small", {}, String(ids.reduce((s, id) => s + compte.get(id), 0))))) : []));
  const rayon = (id, contenu, pied, n) => el("button", { type: "button", class: "rayon", "aria-pressed": String(id === null ? !etat.choix.size : etat.choix.has(id)), onclick: id === null ? () => { etat.choix.clear(); afficher(); } : basculer([id]) }, contenu, pied(n));
  const rayons = [...$("#rayons").children].length ? $("#rayons").scrollLeft : 0;
  $("#rayons").replaceChildren(...(compte.size > 1 ? [
    rayon(null, el("span", { class: "total" }, String(total(dansOnglet))), () => el("span", { class: "bandeau" }, t("Toutes")), 0),
    ...presentes.map((c) => rayon(c.id, photoConsole(c), (n) => bandeau({}, c, n), compte.get(c.id)))] : []));
  $("#rayons").scrollLeft = rayons;

  // Un jeu peut avoir plusieurs genres ; les nombres suivent les consoles choisies
  const surConsoles = dansOnglet.filter((o) => (!etat.choix.size || etat.choix.has(o.console_id)) && (!etat.precis || etat.precis.test(o)));
  const genres = [...new Set(dansOnglet.flatMap(genresDe))].sort((a, b) => t(a).localeCompare(t(b), LANGUE));
  if (!genres.includes(etat.genre)) etat.genre = "";
  $("#genre").replaceChildren(el("option", { value: "" }, t("Genre")), ...genres.map((g) => el("option", { value: g }, `${t(g)} (${surConsoles.filter((o) => genresDe(o).includes(g)).length})`)));
  $("#genre").value = etat.genre;
  $("#genre").hidden = genres.length < 2;
  $("#genre").classList.toggle("actif", Boolean(etat.genre));
  const etiquettes = [...new Set(dansOnglet.flatMap(etiquettesDe))].sort((a, b) => a.localeCompare(b, LANGUE));
  if (!etiquettes.includes(etat.etiquette)) etat.etiquette = "";
  $("#etiquette").replaceChildren(el("option", { value: "" }, t("Étiquette")), ...etiquettes.map((e) => el("option", { value: e }, `${e} (${surConsoles.filter((o) => etiquettesDe(o).includes(e)).length})`)));
  $("#etiquette").value = etat.etiquette;
  $("#etiquette").hidden = !etiquettes.length;
  $("#etiquette").classList.toggle("actif", Boolean(etat.etiquette));

  // Filtre venu des stats (une année, une licence) : un clic dessus l'enlève
  $("#precis").replaceChildren(...(etat.precis ? [el("button", { type: "button", "aria-label": t("Enlever le filtre {nom}", { nom: etat.precis.nom }), onclick: () => { etat.precis = null; afficher(); } }, etat.precis.nom, icone("M7 7l10 10M17 7 7 17"))] : []));

  const q = simple($("#q").value.trim());
  const trouves = surConsoles.filter((o) => (!etat.genre || genresDe(o).includes(etat.genre)) && (!etat.etiquette || etiquettesDe(o).includes(etat.etiquette))
    && (!q || simple([o.titre, o.edition, genresVus(o), o.developpeur, o.editeur, o.code_barres, o.prete_a, o.etiquettes].join(" ")).includes(q)));
  const etapes = $("#filtre-avancement"), marques = new Set(surConsoles.map((o) => marque(consoleDe(o)))), style = marques.size === 1 ? [...marques][0] : "neutre";  // plusieurs marques affichées : aucun bouton n'irait à toutes
  etapes.hidden = $("#hasard").hidden = etat.onglet !== "collection";
  etapes.replaceChildren(...Object.entries(LIBELLES).map(([cle, nom]) => el("button", { type: "button", class: `${cle} b-${style}`, title: nom, "aria-pressed": String(etat.avancement === cle),
    onclick: () => { etat.avancement = etat.avancement === cle ? null : cle; afficher(); } }, el("i", {}, forme(cle, style)), el("span", {}, nom), el("small", {}, String(trouves.filter((o) => o.avancement === cle).length)))));
  // Un jeu prêté n'est pas sous la main : il ne participe pas au tirage
  etat.aTirer = trouves.filter((o) => o.avancement === "a_faire" && !o.prete_a && !o.hs);
  const vus = trouves.filter((o) => !etat.avancement || o.avancement === etat.avancement);
  vus.sort($("#tri").value === "licence" ? parLicence(etat.objets) : comparer);
  $("#sens span").textContent = TRIS[$("#tri").value][etat.inverse ? 3 : 2];
  $("#sens").classList.toggle("inverse", etat.inverse);
  const depense = vus.reduce((s, o) => s + (o.prix ?? 0), 0), nombre = total(vus);
  $("#bilan").textContent = vus.length ? pluriel(nombre, ...NOMS[etat.onglet]) + (depense ? ` · ${t("{somme} dépensés", { somme: argent(depense) })}` : "") : "";
  const possible = !["consoles", "accessoires"].includes(etat.onglet), debout = possible && etat.etagere;
  $("#affichage").hidden = !possible;
  $("#affichage").setAttribute("aria-label", debout ? t("Afficher les jaquettes") : t("Afficher en étagère"));
  $("#affichage").replaceChildren(icone(debout ? ICONES.jaquettes : ICONES.etagere));
  $("#grille").className = debout ? "etagere" : "grille";
  $("#grille").replaceChildren(...(debout ? etagere(vus) : vus.map((o) => carte(o))));
  etat.vus = vus;
  montrerSelection();
  $("#partager").hidden = !possible || !vus.length;
  $("#texte-envies").hidden = etat.onglet !== "envie" || !vus.length;
  $(".barre").hidden = !dansOnglet.length;
  const vide = $("#vide");
  vide.hidden = vus.length > 0;
  if (!etat.objets.length && etat.onglet === "collection") vide.replaceChildren(...bienvenue());
  else if (!vus.length) {
    const [titre, texte] = dansOnglet.length ? [t("Rien ne correspond"), t("Change la recherche ou les filtres.")] : VIDES[etat.onglet];
    vide.replaceChildren(el("strong", {}, titre), texte);
    if (!dansOnglet.length && !["pretes", "incomplets"].includes(etat.onglet)) vide.append(el("div", {}, el("button", { class: "btn fort", type: "button", onclick: nouveau }, t("Ajouter")), !etat.objets.length && importerBouton()));
  }
}

// ------------------------------------------------------------------ tirage au hasard
const auHasard = (liste) => liste[Math.floor(Math.random() * liste.length)];
let tire = null, dejaTires = new Set(), roulement;
const TEMPS = { "": () => true, court: (o) => o.duree && o.duree < 10, moyen: (o) => o.duree >= 10 && o.duree <= 25, long: (o) => o.duree > 25 };
const candidats = () => etat.aTirer.filter(TEMPS[$("#temps input:checked").value]);
function montrerTirage(o, fini) {
  const c = consoleDe(o);
  $("#tirage-boite").replaceChildren(el("div", { class: `boitier${fini ? " pose" : ""}` }, bandeau(o, c),
    el("span", { class: "image" }, o.jaquette ? el("img", { src: `/jaquettes/${o.jaquette}`, alt: "" }) : el("span", { class: "sans" }, o.titre))));
  $("#tirage-titre").textContent = fini ? o.titre : "…";
  $("#tirage-infos").textContent = fini ? [c.nom, o.annee, genresVus(o), o.duree && t("environ {duree}", { duree: heures(o.duree) })].filter(Boolean).join(" · ") : "";
  for (const b of document.querySelectorAll(".tirage-actions button")) b.disabled = !fini;
  $("#tirage-autre").hidden = candidats().length < 2;
}
function tirer() {
  clearTimeout(roulement);
  // Pas deux fois le même tant que tous ne sont pas passés
  const choix = candidats();
  let reste = choix.filter((o) => !dejaTires.has(o.id));
  if (!reste.length) { for (const o of choix) dejaTires.delete(o.id); reste = choix.filter((o) => o.id !== tire?.id || choix.length === 1); }
  tire = auHasard(reste);
  dejaTires.add(tire.id);
  if (choix.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) { montrerTirage(tire, true); return; }
  // Quelques jaquettes défilent, de plus en plus lentement
  const defile = Array.from({ length: 9 }, () => auHasard(choix));
  const pas = (i) => {
    if (i === defile.length) { montrerTirage(tire, true); return; }
    montrerTirage(defile[i], false);
    roulement = setTimeout(pas, 60 + i * i * 3, i + 1);
  };
  pas(0);
}
$("#hasard").addEventListener("click", () => {
  if (!etat.aTirer.length) { message(t("Aucun jeu à faire ici")); return; }
  for (const n of document.querySelectorAll("#temps input")) n.disabled = !etat.aTirer.some(TEMPS[n.value]);
  if ($("#temps input:checked").disabled) $("#temps input").checked = true;
  fenetre($("#tirage"));
  tirer();
});
$("#temps").addEventListener("change", tirer);
$("#tirage").addEventListener("close", () => clearTimeout(roulement));
$("#tirage-autre").addEventListener("click", tirer);
$("#tirage-fiche").addEventListener("click", () => { $("#tirage").close(); location.replace(`#/${tire.id}`); });
$("#tirage-jouer").addEventListener("click", async () => {
  try {
    remplace(await api(`/api/objets/${tire.id}`, "PUT", { avancement: "en_cours" }));
    $("#tirage").close();
    afficher();
    message(t("Bon jeu ! Il est passé dans « En cours »"));
  } catch (err) { message(err.message); }
});

// ------------------------------------------------------------------ fiche
const form = $("#form");
let courant = null, image = null, urlTemp = null; // image : {fichier} | {igdb} | {modele} | {produit} | {retirer} | null
let lien = {}; // fiche IGDB ou modèle du catalogue choisi dans les propositions
// Avec un jeu choisi, seulement les consoles où il est sorti
function remplirConsoles(sorties = []) {
  const choix = etat.consoles.filter((c) => sorties.includes(c.id)), avant = form.console_id.value;
  form.console_id.replaceChildren(el("option", { value: "" }, t("Choisir…")), ...(choix.length ? choix : etat.consoles).map((c) => el("option", { value: c.id }, c.nom)),
    ...(choix.length ? [el("option", { value: "autre" }, t("Autre console…"))] : []));
  form.console_id.value = choix.length === 1 ? choix[0].id : !choix.length || choix.some((c) => String(c.id) === avant) ? avant : "";
}
form.console_id.addEventListener("change", (e) => {
  if (form.console_id.value !== "autre") return;
  e.stopImmediatePropagation();
  form.console_id.value = "";
  remplirConsoles();
  try { form.console_id.showPicker(); } catch { /* le navigateur ne sait pas rouvrir la liste tout seul */ }
});
function manette() {
  const style = marque(etat.consoles.find((c) => c.id === Number(form.console_id.value)));
  for (const n of form.querySelectorAll(".manette label")) {
    const cle = $("input", n).value;
    n.className = `${cle} b-${style}`;
    $("i", n).replaceChildren(forme(cle, style));
  }
}
function apercu() {
  manette();
  if (urlTemp) { URL.revokeObjectURL(urlTemp); urlTemp = null; }
  let src = courant?.jaquette ? `/jaquettes/${courant.jaquette}` : null;
  if (image?.fichier) src = urlTemp = URL.createObjectURL(image.fichier);
  if (image?.igdb) src = `/apercu/${image.igdb}`;
  if (image?.modele) src = `/materiel/${image.modele}.jpg`;
  if (image?.produit) src = `/produit/${image.produit}`;
  if (image?.retirer) src = null;
  $("#apercu").replaceChildren(src ? el("img", { src, alt: t("Jaquette") }) : el("span", { class: "sans" }, t("Pas d'image")));
  $("#sans-jaquette").hidden = !src;
}
function adapter() {
  const jeu = form.type.value === "jeu";
  form.querySelectorAll("[data-jeu]").forEach((n) => { n.hidden = !jeu; });
  form.querySelectorAll("[data-materiel]").forEach((n) => { n.hidden = jeu; });
  form.querySelectorAll("[data-physique]").forEach((n) => { n.hidden = jeu && form.format.value === "numerique"; });
  $("#chercher").hidden = jeu && !etat.igdb;
  $("#chercher span").textContent = jeu ? t("Chercher la jaquette") : t("Chercher une photo");
  $("#sans-igdb").hidden = !jeu || etat.igdb;
  $("#apercu").classList.toggle("carre", !jeu);
  $(".hs b", form).textContent = enPanne({ type: form.type.value, console_id: Number(form.console_id.value) });
  form.titre.placeholder = jeu ? "" : t("Tape DualSense, Wiimote, Halo…");
  if (jeu !== adapter.jeu) fermerResultats();
  adapter.jeu = jeu;
}
function ouvrir(o, defauts = {}) {
  courant = o;
  image = null;
  lien = { igdb_id: o?.igdb_id ?? null, modele: o?.modele ?? "" };
  form.reset();
  remplirConsoles();
  const v = o ?? { type: "jeu", liste: "collection", format: "physique", boite: 1, notice: 1, quantite: 1, avancement: "a_faire", ...defauts };
  for (const champ of form.elements) {
    if (!champ.name || champ.type === "radio") continue;
    if (champ.type === "checkbox") champ.checked = Boolean(v[champ.name]);
    else champ.value = ["prix", "duree"].includes(champ.name) && v[champ.name] != null ? v[champ.name].toLocaleString(REGION, { useGrouping: false }) : champ.name === "genre" && o ? genresVus(o) : v[champ.name] ?? (champ.tagName === "SELECT" ? champ.options[0].value : "");
  }
  form.type.value = v.type;
  form.liste.value = v.liste;
  form.avancement.value = v.avancement;
  $("#options").open = Boolean(o && (o.prete_a || o.licence || o.etat || o.prix != null || o.date_achat || o.edition || o.notes || o.note != null || o.fini_le || o.format === "numerique"));
  $("#fiche-titre").textContent = o ? t("Modifier") : t("Ajouter");
  $("#supprimer").hidden = !o;
  $("#supprimer").textContent = t("Supprimer");
  $("#form-erreur").textContent = "";
  proposerEtiquettes();
  verifierDoublon();
  fermerResultats();
  adapter();
  apercu();
  fenetre($("#fiche"));
  $("#fiche .corps").scrollTop = 0;
}
// Les étiquettes déjà utilisées, avec quelques idées : un clic les ajoute ou les retire
function proposerEtiquettes() {
  const choisies = etiquettesDe({ etiquettes: form.etiquettes.value }), pareil = (a) => (b) => a.toLowerCase() === b.toLowerCase();
  const toutes = [...etat.objets.flatMap(etiquettesDe), ...choisies, t("Coup de cœur"), t("À revendre"), t("À tester")];
  const uniques = toutes.filter((e, i) => toutes.findIndex(pareil(e)) === i);
  $("#etiquettes-idees").replaceChildren(...uniques.map((e) => el("button", { type: "button", "aria-pressed": String(choisies.some(pareil(e))), onclick: () => {
    const actuelles = etiquettesDe({ etiquettes: form.etiquettes.value });
    form.etiquettes.value = (actuelles.some(pareil(e)) ? actuelles.filter((x) => !pareil(e)(x)) : [...actuelles, e]).join(", ");
    proposerEtiquettes();
  } }, e)));
}
// Prévenir avant d'ajouter un jeu qu'on a déjà
function verifierDoublon() {
  let avis = $("#doublon");
  if (!avis) { avis = el("p", { id: "doublon", class: "doublon", role: "status" }); $("#form-erreur").before(avis); }
  const titre = !courant && form.titre.value.trim() && mots(form.titre.value);
  const miens = titre ? etat.objets.filter((o) => o.liste === "collection" && o.type === form.type.value && mots(o.titre) === titre) : [];
  avis.hidden = !miens.length;
  if (miens.length) avis.textContent = t("Tu l'as déjà : {consoles}", { consoles: [...new Set(miens.map((o) => consoleDe(o).nom))].join(", ") });
}

// Cocher plusieurs fiches pour les modifier d'un coup. Seules les fiches affichées peuvent être cochées.
function montrerSelection() {
  const actif = etat.selection;
  if (actif) {
    const vus = new Set(etat.vus.map((o) => o.id));
    for (const id of actif) if (!vus.has(id)) actif.delete(id);
  }
  $("#selectionner").hidden = !etat.vus?.length;
  $("#selectionner").setAttribute("aria-pressed", String(Boolean(actif)));
  $("#grille").classList.toggle("selection", Boolean(actif));
  for (const a of $("#grille").querySelectorAll('a[href^="#/"]')) a.classList.toggle("choisi", Boolean(actif?.has(Number(a.hash.slice(2)))));
  const barre = $("#lot");
  barre.hidden = !actif;
  if (!actif) return;
  const n = actif.size;
  $("#lot-nombre").textContent = pluriel(n, "coché", "cochés");
  $("#lot-avancement").hidden = etat.onglet !== "collection";
  for (const c of barre.querySelectorAll("[data-lot]")) c.disabled = !n;
  $("#lot-supprimer").textContent = t("Supprimer");
  $("#lot-etiquettes").replaceChildren(...[...new Set([...etat.objets.flatMap(etiquettesDe), t("Coup de cœur"), t("À revendre"), t("À tester")])].map((e) => el("option", { value: e })));
}
async function parLot(action, fini) {
  const choisis = etat.objets.filter((o) => etat.selection.has(o.id));
  $("#lot").inert = true;
  let faits = 0;
  try {
    for (const o of choisis) {
      $("#lot-nombre").textContent = `${faits + 1} / ${choisis.length}`;
      await action(o);
      faits++;
    }
    message(fini(faits));
  } catch (err) { message(err.message); }
  $("#lot").inert = false;
  afficher();
}
const modifier = async (o, champs) => remplace(await api(`/api/objets/${o.id}`, "PUT", champs));
function etiqueterLot(retirer) {
  const nom = $("#lot-etiquette").value.replace(/,/g, " ").trim(), pareil = (e) => e.toLowerCase() === nom.toLowerCase();
  if (!nom) return $("#lot-etiquette").focus();
  parLot((o) => {
    const autres = etiquettesDe(o).filter((e) => !pareil(e));
    return modifier(o, { etiquettes: (retirer ? autres : [...autres, nom]).join(", ") });
  }, (n) => t("{n} modifiés", { n }));
}
$("#selectionner").addEventListener("click", () => { etat.selection = etat.selection ? null : new Set(); montrerSelection(); });
$("#grille").addEventListener("click", (e) => {
  const a = etat.selection && e.target.closest('a[href^="#/"]');
  if (!a) return;
  e.preventDefault();
  const id = Number(a.hash.slice(2));
  if (!etat.selection.delete(id)) etat.selection.add(id);
  montrerSelection();
});
$("#lot-tout").addEventListener("click", () => { etat.selection = new Set(etat.selection.size === etat.vus.length ? [] : etat.vus.map((o) => o.id)); montrerSelection(); });
$("#lot-fermer").addEventListener("click", () => { etat.selection = null; montrerSelection(); });
$("#lot-ajouter").addEventListener("click", () => etiqueterLot(false));
$("#lot-retirer").addEventListener("click", () => etiqueterLot(true));
$("#lot-avancement").addEventListener("change", (e) => {
  const avancement = e.target.value;
  e.target.value = "";
  if (avancement) parLot((o) => o.type === "jeu" ? modifier(o, { avancement }) : null, (n) => t("{n} modifiés", { n }));
});
$("#lot-supprimer").addEventListener("click", (e) => {
  if (e.target.textContent === t("Supprimer")) { e.target.textContent = t("Confirmer : supprimer {n}", { n: etat.selection.size }); return; }
  parLot(async (o) => {
    await api(`/api/objets/${o.id}`, "DELETE");
    etat.objets = etat.objets.filter((x) => x.id !== o.id);
    etat.selection.delete(o.id);
  }, (n) => t("{n} supprimés", { n }));
});
for (const evenement of ["input", "change"]) form.addEventListener(evenement, verifierDoublon);
$("#lot-avancement").append(...Object.entries(LIBELLES).map(([cle, nom]) => el("option", { value: cle }, nom)));

function nouveau() {
  ouvrir(null, { type: { consoles: "console", accessoires: "accessoire" }[etat.onglet] ?? "jeu", liste: etat.onglet === "envie" ? "envie" : "collection", console_id: etat.choix.size === 1 ? [...etat.choix][0] : null });
  if (matchMedia("(hover: hover)").matches) form.titre.focus();
}
form.addEventListener("change", (e) => {
  if (e.target.name === "type") { fermerResultats(); remplirConsoles(); }
  if (["type", "format", "console_id"].includes(e.target.name)) adapter();
  if (e.target.name === "prete_a" && e.target.value && !form.prete_le.value) form.prete_le.value = new Date().toLocaleDateString("sv-SE");
});
for (const b of form.querySelectorAll("[data-pas]")) b.addEventListener("click", () => {
  form.quantite.value = Math.min(99, Math.max(1, (parseInt(form.quantite.value, 10) || 1) + Number(b.dataset.pas)));
});
$("#photo").addEventListener("change", (e) => {
  if (e.target.files[0]) { image = { fichier: e.target.files[0] }; apercu(); }
  e.target.value = "";
});
$("#sans-jaquette").addEventListener("click", () => { image = { retirer: true }; apercu(); });

let recherche = 0, attente;
function fermerResultats() {
  clearTimeout(attente);
  recherche++;
  $("#resultats").classList.remove("photos");
  $("#resultats").replaceChildren();
}
async function chercher(frappe = false) {
  clearTimeout(attente);
  const zone = $("#resultats"), numero = ++recherche;
  if (!form.titre.value.trim()) { zone.replaceChildren(); $("#form-erreur").textContent = t("Écris d'abord le titre."); return; }
  $("#form-erreur").textContent = "";
  // Pendant la frappe, les anciennes propositions restent affichées jusqu'aux nouvelles
  if (!frappe || !zone.children.length) zone.replaceChildren(el("p", { class: "info" }, t("Recherche…")));
  try {
    const liste = await api(`/api/recherche?${new URLSearchParams({ q: form.titre.value, console: form.console_id.value })}`);
    if (numero !== recherche) return;
    zone.replaceChildren(...(liste.length ? liste.map((r) => el("button", { type: "button", onclick: () => choisir(r) },
      r.image ? el("img", { src: `/apercu/${r.image}`, alt: "", loading: "lazy" }) : el("i"),
      el("span", {}, r.titre, el("small", {}, [r.annee, r.consoles.slice(0, 6).join(", ")].filter(Boolean).join(" · "))))) : [el("p", { class: "info" }, t("Aucun jeu trouvé. Essaie le titre anglais ou un titre plus court."))]));
    zone.scrollTop = 0;
  } catch (err) { if (numero === recherche) zone.replaceChildren(el("p", { class: "erreur" }, err.message)); }
}
function choisir(r) {
  form.titre.value = r.titre;
  lien = { igdb_id: r.igdb_id, modele: "" };
  if (r.igdb_id !== courant?.igdb_id) form.duree.value = "";
  for (const k of ["annee", "genre", "developpeur", "editeur"]) if (r[k]) form[k].value = k === "genre" ? genresVus(r) : r[k];
  verifierDoublon();
  remplirConsoles(r.console_ids);
  if (r.image) image = { igdb: r.image };
  fermerResultats();
  apercu();
}
$("#chercher").addEventListener("click", () => form.type.value === "jeu" ? chercher() : chercherPhoto());
// Une édition spéciale n'a pas de photo dans le catalogue : on montre celles des magasins, à choisir
async function chercherPhoto(texte) {
  const zone = $("#resultats");
  fermerResultats();
  const numero = recherche, court = etat.consoles.find((c) => c.id === Number(form.console_id.value))?.court;
  if (!form.titre.value.trim()) { $("#form-erreur").textContent = t("Écris d'abord le titre."); return; }
  $("#form-erreur").textContent = "";
  zone.replaceChildren(el("p", { class: "info" }, t("Recherche des photos…")));
  try {
    const liste = await api(`/api/produits?${new URLSearchParams({ q: texte ?? etat.modeles.find((m) => m.id === lien.modele && m.nom === form.titre.value)?.cherche ?? [form.titre.value, court].filter(Boolean).join(" ") })}`);
    if (numero !== recherche) return;
    const rien = () => { zone.classList.remove("photos"); zone.replaceChildren(el("p", { class: "info" }, t("Pas de photo trouvée. Tu peux coller une image ici (Ctrl+V)."))); };
    if (!liste.length) { rien(); return; }
    zone.classList.add("photos");
    zone.replaceChildren(...liste.map((r) => {
      const bouton = el("button", { type: "button", "aria-label": r.titre, onclick: () => {
        image = { produit: r.photo };
        if (!form.console_id.value) form.console_id.value = etat.consoles.find((c) => c.court === r.console)?.id ?? "";
        fermerResultats();
        apercu();
      } });
      // Certains magasins refusent de donner leur photo : on l'enlève simplement de la liste
      bouton.append(el("img", { src: `/produit/${r.photo}`, alt: "", onerror: () => { bouton.remove(); if (numero === recherche && !zone.children.length) rien(); } }));
      return bouton;
    }));
    zone.scrollTop = 0;
  } catch (err) { if (numero === recherche) zone.replaceChildren(el("p", { class: "erreur" }, err.message)); }
}
$("#fiche").addEventListener("paste", (e) => {
  const fichier = [...e.clipboardData.files].find((f) => /^image\/(jpeg|png|webp)$/.test(f.type));
  if (!fichier) return;
  e.preventDefault();
  image = { fichier };
  fermerResultats();
  apercu();
});

// Consoles et accessoires : catalogue fourni avec l'appli, donc rien à demander à Internet
function proposerModeles() {
  const mots = simple(form.titre.value).split(/[^a-z0-9]+/).filter(Boolean), zone = $("#resultats");
  const court = etat.consoles.find((c) => c.id === Number(form.console_id.value))?.court;
  zone.classList.remove("photos");
  // Les éditions spéciales sont nombreuses : seulement quand on tape quelque chose, et après les modèles normaux
  const trouves = etat.modeles.filter((m) => m.type === form.type.value && (mots.length || !m.edition) && (!court || m.console === court || lien.modele)
    && mots.every((mot) => ` ${simple(`${m.nom} ${m.console} ${m.alias}`).replace(/[^a-z0-9]+/g, " ")}`.includes(` ${mot}`)));
  zone.replaceChildren(...trouves.map((m) => el("button", { type: "button", onclick: () => choisirModele(m) },
    m.photo ? el("img", { src: `/materiel/${m.id}.jpg`, alt: "", loading: "lazy", class: "carre" }) : el("i", { class: "carre" }), el("span", {}, m.nom, el("small", {}, `${m.annee} · ${m.console}`)))));
  zone.scrollTop = 0;
  // Pas dans le catalogue (nouveauté, modèle rare) : la suite vient d'Internet
  clearTimeout(attente);
  const numero = ++recherche, texte = form.titre.value.trim();
  if (texte.length < 3) return;
  if (form.type.value === "accessoire") zone.append(el("button", { type: "button", class: "en-ligne", onclick: () => chercherPhoto() }, t("Chercher en ligne")));
  else if (etat.igdb) attente = setTimeout(async () => {
    const liste = await api(`/api/plateformes?${new URLSearchParams({ q: texte })}`).catch(() => []);
    if (numero === recherche) zone.append(...liste.map((p) => el("button", { type: "button", onclick: () => choisirPlateforme(p) },
      el("i", { class: "carre" }), el("span", {}, p.nom, el("small", {}, [p.annee, t("Trouvée en ligne")].filter(Boolean).join(" · "))))));
  }, 350);
}
// La console n'est créée dans la liste qu'à l'enregistrement de la fiche
function choisirPlateforme(p) {
  form.titre.value = p.nom;
  form.annee.value = p.annee ?? "";
  $("[value^='igdb:']", form.console_id)?.remove();
  form.console_id.append(el("option", { value: `igdb:${p.igdb}` }, p.nom));
  form.console_id.value = `igdb:${p.igdb}`;
  lien = { igdb_id: null, modele: "" };
  image = null;
  apercu();
  chercherPhoto(`${p.nom} console`);
}
function choisirModele(m) {
  form.titre.value = m.nom;
  form.annee.value = m.annee;
  form.console_id.value = etat.consoles.find((c) => c.court === m.console)?.id ?? form.console_id.value;
  lien = { igdb_id: null, modele: m.id };
  image = m.photo ? { modele: m.id } : null;
  fermerResultats();
  apercu();
  if (!m.photo) chercherPhoto(m.cherche);
}
form.titre.addEventListener("focus", () => { if (form.type.value !== "jeu" && (!form.titre.value || !lien.modele)) proposerModeles(); });
form.titre.addEventListener("input", () => {
  clearTimeout(attente);
  lien = { igdb_id: null, modele: "" };
  if ($("[value=autre]", form.console_id)) remplirConsoles();
  if (form.type.value !== "jeu") { proposerModeles(); return; }
  if (!etat.igdb || form.type.value !== "jeu" || form.titre.value.trim().length < 3) { fermerResultats(); return; }
  attente = setTimeout(() => chercher(true), 350);
});
form.console_id.addEventListener("change", () => { manette(); if ($("#resultats").children.length) (form.type.value === "jeu" ? chercher(true) : proposerModeles()); });
form.titre.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && form.type.value === "jeu" && !$("#chercher").hidden && !courant && !image) { e.preventDefault(); $("#chercher").click(); }
  if (e.key === "ArrowDown" && $("#resultats button")) { e.preventDefault(); $("#resultats button").focus(); }
});
$("#resultats").addEventListener("keydown", (e) => {
  const suivant = { ArrowDown: "nextElementSibling", ArrowUp: "previousElementSibling" }[e.key];
  if (suivant) { e.preventDefault(); (document.activeElement[suivant] ?? form.titre).focus(); }
});
// Échap ferme d'abord les propositions, puis la fiche
$("#fiche").addEventListener("cancel", (e) => { if ($("#resultats").children.length) { e.preventDefault(); fermerResultats(); } });
$("#fiche").addEventListener("close", fermerResultats);
$("#fiche").addEventListener("pointerdown", (e) => { if (!e.target.closest(".zone-titre, #chercher, [name=console_id]")) fermerResultats(); });

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const erreur = $("#form-erreur"), bouton = $("[type=submit]", form);
  const data = Object.fromEntries([...form.elements].filter((c) => c.name && c.type !== "radio").map((c) => [c.name, c.type === "checkbox" ? c.checked : c.value.trim()]));
  for (const nom of ["type", "liste", "avancement"]) data[nom] = form[nom].value;
  Object.assign(data, lien);
  data.prix = lireNombre(data.prix);
  data.duree = lireNombre(data.duree);
  if (!data.prete_a) data.prete_le = "";
  if (data.type === "jeu") data.quantite = 1;
  if (data.type === "jeu" && data.format === "numerique") data.hs = false;
  if (!data.titre) { erreur.textContent = t("Il manque le titre."); form.titre.focus(); return; }
  if (!data.console_id) { erreur.textContent = t("Choisis une console."); form.console_id.focus(); return; }
  bouton.disabled = true;
  erreur.textContent = "";
  fermerResultats();
  try {
    const avant = courant?.avancement;
    if (data.console_id.startsWith("igdb:")) {
      const c = await api("/api/consoles", "POST", { igdb: Number(data.console_id.slice(5)) });
      etat.consoles = [...etat.consoles.filter((x) => x.id !== c.id), c];
      remplirConsoles();
      form.console_id.value = data.console_id = String(c.id);
      majReglages();
    }
    // Même modèle déjà dans la liste, sans rien de particulier à noter : on augmente son nombre
    const details = ["etat", "prix", "date_achat", "prete_a", "edition", "notes", "code_barres"];
    const deja = !courant && !image?.fichier && data.type !== "jeu" && data.modele && !details.some((k) => data[k])
      && etat.objets.find((o) => o.modele === data.modele && o.liste === data.liste);
    if (deja) {
      const r = await api(`/api/objets/${deja.id}`, "PUT", { quantite: Math.min(99, deja.quantite + (parseInt(data.quantite, 10) || 1)) });
      remplace(r);
      $("#fiche").close();
      message(t("Tu l'avais déjà : tu en as {n} maintenant", { n: r.quantite }));
      return;
    }
    courant = await api(courant ? `/api/objets/${courant.id}` : "/api/objets", courant ? "PUT" : "POST", data);
    remplace(courant);
    const url = `/api/objets/${courant.id}`;
    if (image?.fichier) courant = await api(`${url}/jaquette`, "POST", image.fichier);
    else if (image?.igdb) courant = await api(`${url}/igdb`, "POST", { image: image.igdb });
    else if (image?.produit) courant = await api(`${url}/produit`, "POST", { photo: image.produit });
    else if (image?.modele) courant = await api(`${url}/modele`, "POST", { modele: image.modele });
    else if (image?.retirer && courant.jaquette) courant = await api(`${url}/jaquette`, "DELETE");
    else if (!image && !courant.jaquette && courant.type === "jeu" && etat.igdb) {
      // Pas d'image choisie : on prend celle d'IGDB si le titre correspond exactement
      const r = await api(`${url}/auto`, "POST", {}).catch(() => ({}));
      if (r.trouve) courant = r.objet;
    }
    remplace(courant);
    $("#fiche").close();
    message(t("Enregistré"));
    if (avant && avant !== "fini" && courant.type === "jeu" && courant.avancement === "fini" && courant.note == null) noter(courant);
  } catch (err) { erreur.textContent = err.message; $("#options").open = true; } finally { bouton.disabled = false; afficher(); aiguiller(); }
});
$("#supprimer").addEventListener("click", async (e) => {
  if (e.target.textContent === t("Supprimer")) { e.target.textContent = t("Confirmer la suppression"); return; }
  try {
    await api(`/api/objets/${courant.id}`, "DELETE");
    etat.objets = etat.objets.filter((o) => o.id !== courant.id);
    $("#fiche").close();
    message(t("Supprimé"));
    versListe();
    afficher();
  } catch (err) { $("#form-erreur").textContent = err.message; }
});

// ------------------------------------------------------------------ page de présentation
const ETATS = { neuf: t("Neuf"), tres_bon: t("Très bon"), bon: t("Bon"), moyen: t("Moyen"), abime: t("Abîmé") };
const date = (d) => new Date(`${d}T12:00`).toLocaleDateString(REGION, { day: "numeric", month: "long", year: "numeric" });
const ETOILE = "M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1.100 5.900L12 16.900l-5.300 2.800 1.100-5.900L3.500 9.700l5.900-.8z";
let aNoter = null;
function noter(o) {
  aNoter = o;
  $("#noter-titre").textContent = o.titre;
  $("#noter-boite").replaceChildren(el("div", { class: "boitier" }, bandeau(o), el("span", { class: "image" }, o.jaquette ? el("img", { src: `/jaquettes/${o.jaquette}`, alt: "" }) : el("span", { class: "sans" }, o.titre))));
  $("#notes").replaceChildren(...Array.from({ length: 10 }, (_, i) => el("button", { type: "button", "aria-label": t("{n} sur 10", { n: i + 1 }), "aria-pressed": String(o.note === i + 1), onclick: () => donner(i + 1) }, String(i + 1))));
  $("#noter-sans").textContent = o.note == null ? t("Plus tard") : t("Enlever la note");
  fenetre($("#noter"));
}
async function donner(note) {
  try {
    const r = await api(`/api/objets/${aNoter.id}`, "PUT", { note });
    remplace(r);
    $("#noter").close();
    afficher();
    aiguiller();
    message(note === "" ? t("Note enlevée") : t("Noté {n} sur 10", { n: note }));
  } catch (err) { message(err.message); }
}
$("#noter-sans").addEventListener("click", () => { if (aNoter.note == null) $("#noter").close(); else donner(""); });
let defilement = 0, vues = [], rang = 0;
const enCours = new Set();
// Le résumé est repris quand la langue a changé
const aCharger = (o) => !o.fiche_le || o.resume_langue !== LANGUE;

function versListe() { if (location.hash) history.pushState(null, "", location.pathname); aiguiller(); }
function aiguiller() {
  const id = Number(location.hash.match(/^#\/(\d+)$/)?.[1]), o = etat.objets.find((x) => x.id === id), page = $("#page");
  onglets();
  if (surStats()) {
    if (page.hidden) { defilement = scrollY; $("#liste").hidden = true; page.hidden = false; }
    const annee = anneeVue(), cle = annee ? `annee-${annee}` : "stats";
    if (page.dataset.id !== cle) scrollTo(0, 0);
    page.dataset.id = cle;
    document.title = `${annee ? t("Mon année {annee}", { annee }) : t("Statistiques")} · Boxspine`;
    if (annee) bilan(annee); else statistiques();
    return;
  }
  if (!o) {
    if (!page.hidden) { page.hidden = true; $("#liste").hidden = false; document.title = "Boxspine"; scrollTo(0, defilement); }
    return;
  }
  if (page.hidden) { defilement = scrollY; $("#liste").hidden = true; page.hidden = false; }
  if (page.dataset.id !== String(id)) scrollTo(0, 0);
  page.dataset.id = id;
  document.title = `${o.titre} · Boxspine`;
  presenter(o);
  chargerLicence(o);
  if (aCharger(o) && !enCours.has(id)) {
    enCours.add(id);
    api(`/api/objets/${id}/fiche`, "POST", { langue: LANGUE }).then((r) => { remplace(r); enCours.delete(id); if (page.dataset.id === String(id) && !page.hidden) presenter(r); })
      .catch(() => { enCours.delete(id); $("#page .attente")?.replaceChildren(t("Résumé indisponible pour le moment.")); });
  }
}
function presenter(o) {
  const c = consoleDe(o), jeu = o.type === "jeu", images = JSON.parse(o.images), attend = enCours.has(o.id) || aCharger(o);
  const infos = [
    [t("Console"), c.nom], [t("Année de sortie"), o.annee], [t("Genre"), jeu && genresVus(o)], [t("Durée"), jeu && o.duree && t("Environ {duree}", { duree: heures(o.duree) })], [t("Développeur"), jeu && o.developpeur], [t("Éditeur"), jeu && o.editeur],
  ];
  const exemplaire = [
    [t("Format"), jeu && (o.format === "numerique" ? t("Numérique") : t("Physique"))], [t("Édition"), o.edition], [t("Étiquettes"), etiquettesDe(o).join(", ")], [t("État"), ETATS[o.etat]],
    [t("Contenu"), !(jeu && o.format === "numerique") && t(o.boite && o.notice ? "Boîte et notice" : o.boite ? "Boîte, sans notice" : o.notice ? "Notice, sans boîte" : "Sans boîte ni notice") + (o.hs ? `, ${minuscule(enPanne(o))}` : "")],
    [t("Prix payé"), o.prix != null && argent(o.prix)], [t("Acheté le"), o.date_achat && date(o.date_achat)],
    [t("Prêté à"), o.prete_a && (o.prete_le ? t("{nom}, le {date}", { nom: o.prete_a, date: date(o.prete_le) }) : o.prete_a)], [t("Fini le"), jeu && o.fini_le && date(o.fini_le)], [t("Ma note"), jeu && o.note != null && t("{n} sur 10", { n: o.note })], [t("Code-barres"), o.code_barres],
  ];
  const fiche = (titre, lignes) => el("section", {}, el("h3", {}, titre), el("dl", {}, ...lignes.filter(([, v]) => v).flatMap(([k, v]) => [el("dt", {}, k), el("dd", {}, String(v))])));
  const avancement = jeu && o.liste === "collection" && el("div", { class: "etapes", role: "group", "aria-label": t("Avancement") }, ...Object.entries(LIBELLES).map(([cle, nom]) =>
    el("button", { type: "button", class: `${cle} b-${marque(c)}`, "aria-pressed": String(o.avancement === cle), onclick: async () => {
      try { const r = await api(`/api/objets/${o.id}`, "PUT", { avancement: cle }); remplace(r); presenter(r); afficher(); if (cle === "fini" && r.note == null) noter(r); } catch (err) { message(err.message); }
    } }, el("i", {}, forme(cle, marque(c))), nom)));
  const maNote = jeu && o.liste === "collection" && (o.avancement === "fini" || o.note != null) && el("div", {}, el("button", { type: "button", class: "btn petit", "aria-haspopup": "dialog", "aria-label": o.note == null ? t("Noter ce jeu") : t("Ma note : {n} sur 10. Changer", { n: o.note }), onclick: () => noter(o) }, icone(ETOILE), o.note == null ? t("Noter") : `${o.note}/10`));
  const changerNombre = (pas) => async () => {
    try { const r = await api(`/api/objets/${o.id}`, "PUT", { quantite: o.quantite + pas }); remplace(r); presenter(r); afficher(); } catch (err) { message(err.message); }
  };
  const nombre = !jeu && el("div", { class: "nombre", role: "group", "aria-label": t("Nombre") }, el("span", {}, t("J'en ai")),
    el("button", { type: "button", class: "btn rond", "aria-label": t("Un de moins"), disabled: o.quantite < 2, onclick: changerNombre(-1) }, "−"),
    el("output", {}, String(o.quantite)),
    el("button", { type: "button", class: "btn rond", "aria-label": t("Un de plus"), disabled: o.quantite > 98, onclick: changerNombre(1) }, "+"));
  const autres = o.type === "console" ? etat.objets.filter((x) => x.console_id === o.console_id && x.id !== o.id && x.liste === "collection").sort((a, b) => a.titre.localeCompare(b.titre, LANGUE, { numeric: true })) : [];
  const groupe = (titre, liste) => liste.length > 0 && el("section", {}, el("h3", {}, titre), el("div", { class: "grille" }, ...liste.map((o) => carte(o))));
  // Les longs articles sont repliés après les premiers paragraphes
  const debut = [], suite = [];
  for (const p of o.resume.split("\n").filter(Boolean)) (debut.length && debut.join("").length + p.length > 900 ? suite : suite.length ? suite : debut).push(p);
  const statut = o.liste === "envie" && t("Dans ma liste d'envies");

  const glisse = $("#manquants")?.dataset.id === String(o.id) ? $("#manquants .rangee").scrollLeft : 0;
  $("#page").replaceChildren(
    el("div", { class: `banniere${images.length ? "" : " nue"}` }, images.length > 0 && el("img", { src: `/jaquettes/${images[0]}`, alt: "" })),
    el("div", { class: "contenu" },
      el("div", { class: `gauche ${jeu ? "" : "materiel"}` },
        el("div", { class: "boitier" }, bandeau(o, c), el("span", { class: "image" }, o.jaquette ? el("img", { src: `/jaquettes/${o.jaquette}`, alt: t("Image de {titre}", { titre: o.titre }) }) : el("span", { class: "sans" }, o.titre))),
        el("button", { type: "button", class: "btn fort bloc", onclick: () => ouvrir(o) }, icone("M5 19l1-4L16.500 4.500l3 3L9 18z"), t("Modifier")),
        el("button", { type: "button", class: "btn bloc", onclick: versListe }, icone("M11 6l-6 6 6 6M5 12h14"), t("Retour"))),
      el("div", { class: "droite" },
        el("header", {}, el("h2", {}, o.titre), el("p", { class: "accroche" }, [c.nom, o.annee, jeu && genresVus(o), jeu && o.duree && t("environ {duree}", { duree: heures(o.duree) }), statut].filter(Boolean).join(" · ")),
          el("div", { class: "pieces" }, ...signes(pieces(o))), avancement, maNote, nombre),
        o.resume ? el("section", { class: "resume", lang: o.resume_url.match(/^https:\/\/(\w+)\./)?.[1] ?? "en" }, ...debut.map((p) => el("p", {}, p)),
          suite.length > 0 && el("details", {}, el("summary", {}, t("Lire la suite")), ...suite.map((p) => el("p", {}, p))),
          el("p", { class: "source" }, ...(o.resume_url ? [t("Source :"), " ", el("a", { href: o.resume_url, target: "_blank", rel: "noopener noreferrer" }, t("Wikipédia")), " (CC BY-SA)"] : [t("Source :"), " IGDB"])))
          : el("p", { class: "attente" }, attend ? t("Chargement…") : t("Pas de résumé.")),
        groupe(t("Mes jeux {console}", { console: c.court }), autres.filter((x) => x.type === "jeu")), groupe(t("Autre matériel"), autres.filter((x) => x.type !== "jeu")), jeu && manquants(o),
        images.length > 1 && el("section", {}, el("h3", {}, t("Images")), el("div", { class: "galerie" }, ...images.slice(1).map((nom, i) =>
          el("button", { type: "button", "aria-label": t("Agrandir l'image {n}", { n: i + 1 }), onclick: () => { vues = images.slice(1); montrer(i); fenetre($("#visionneuse")); } }, el("img", { src: `/jaquettes/${nom}`, alt: "", loading: "lazy" }))))),
        el("div", { class: "fiches" }, fiche(t("Mon exemplaire"), exemplaire), fiche(t("Infos"), infos)),
        o.notes && el("section", {}, el("h3", {}, t("Mes notes")), el("p", { class: "notes" }, o.notes)))));
  if (glisse) $("#manquants .rangee").scrollLeft = glisse;
}

// Les autres jeux de la licence, sur les consoles de la collection
const licences = new Map(); // id de l'objet -> liste d'IGDB
const memeJeu = (r) => (x) => x.type === "jeu" && (x.igdb_id === r.igdb_id || mots(x.titre) === mots(r.titre));
async function chargerLicence(o) {
  if (o.type !== "jeu" || !o.igdb_id || !etat.igdb || licences.has(o.id)) return;
  licences.set(o.id, []);
  try {
    licences.set(o.id, await api(`/api/objets/${o.id}/licence`));
    if ($("#page").dataset.id === String(o.id) && !$("#page").hidden) presenter(etat.objets.find((x) => x.id === o.id) ?? o);
  } catch { licences.delete(o.id); }
}
function manquants(o) {
  const liste = (licences.get(o.id) ?? []).filter((r) => !etat.objets.some((x) => x.liste === "collection" && memeJeu(r)(x)));
  return liste.length > 0 && el("section", { id: "manquants", "data-id": o.id }, el("h3", {}, t("Il te manque"), " ", el("small", {}, String(liste.length))),
    el("div", { class: "rangee" }, ...liste.map((r) => {
      const envie = etat.objets.some((x) => x.liste === "envie" && memeJeu(r)(x));
      const court = r.console_ids.map((id) => etat.consoles.find((c) => c.id === id)?.court).filter(Boolean).join(", ");
      return el("div", { class: "manque" }, el("span", { class: "boitier" }, el("span", { class: "image" }, r.image ? el("img", { src: `/apercu/${r.image}`, alt: "", loading: "lazy" }) : el("span", { class: "sans" }, r.titre))),
        el("span", { class: "titre" }, r.titre), el("span", { class: "sous" }, [r.annee, court].filter(Boolean).join(" · ")),
        el("button", { type: "button", class: `btn rond coeur${envie ? " plein" : ""}`, disabled: envie, "aria-label": t(envie ? "{titre} est dans tes envies" : "Ajouter {titre} à mes envies", { titre: r.titre }), onclick: (e) => { e.currentTarget.disabled = true; ajouterEnvie(r, o); } }, icone(COEUR)));
    })));
}
async function ajouterEnvie(r, depuis) {
  const { titre, annee, genre, developpeur, editeur, igdb_id } = r;
  try {
    let n = await api("/api/objets", "POST", { type: "jeu", liste: "envie", titre, annee, genre, developpeur, editeur, igdb_id, notice: 1,
      console_id: r.console_ids.includes(depuis.console_id) ? depuis.console_id : r.console_ids[0] });
    remplace(n);
    if (r.image) { n = await api(`/api/objets/${n.id}/igdb`, "POST", { image: r.image }).catch(() => n); remplace(n); }
    message(t("Ajouté à tes envies"));
  } catch (err) { message(err.message); }
  afficher();
  if ($("#page").dataset.id === String(depuis.id) && !$("#page").hidden) presenter(etat.objets.find((x) => x.id === depuis.id) ?? depuis);
}

// ------------------------------------------------------------------ statistiques
const compter = (paires) => { const m = new Map(); for (const k of paires) m.set(k, (m.get(k) ?? 0) + 1); return [...m].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(b[0], LANGUE)); };
// Le nom d'une licence tel qu'écrit dans les titres, sans numéro ni sous-titre
function nomLicence(cle, objets) {
  const ecrit = objets.find((o) => o.licence)?.licence;
  if (ecrit) return ecrit;
  for (const o of objets) {
    const m = o.titre.split(/ [–—-] |:/)[0].trim().split(/\s+/);
    for (let n = m.length; n; n--) if (racine(mots(m.slice(0, n).join(" "))) === cle && (n === 1 || racine(mots(m.slice(0, n - 1).join(" "))) !== cle)) return m.slice(0, n).join(" ");
  }
  return cle.replace(/(^| )[a-z]/g, (x) => x.toUpperCase());
}
// Depuis les stats : ouvre la liste avec seulement ces jeux. Le bouton précédent du navigateur ramène aux stats
function voir({ consoles = [], genre = "", precis = null, avancement = null }) {
  Object.assign(etat, { onglet: "collection", choix: new Set(consoles), genre, precis, avancement, format: null });
  $("#q").value = "";
  defilement = 0;
  afficher();
  versListe();
}
function barres(titre, lignes, vide) {
  const max = Math.max(1, ...lignes.map((l) => l.sur ?? l.n));
  return el("section", {}, el("h3", {}, titre), lignes.length ? el("table", { class: "barres" }, el("tbody", {}, ...lignes.map(({ nom, n, sur, filtre }) => {
    const piste = el("span", { class: sur == null ? "" : "piste" }), plein = el("i");
    piste.style.width = `${(sur ?? n) / max * 100}%`;
    plein.style.width = `${sur ? n / sur * 100 : sur === 0 ? 0 : 100}%`;
    piste.append(plein);
    return el("tr", {}, el("th", { scope: "row" }, el("button", { type: "button", onclick: () => voir(filtre) }, nom)), el("td", { "aria-hidden": "true" }, piste), el("td", {}, sur == null ? String(n) : t("{n} sur {total}", { n, total: sur })));
  }))) : el("p", { class: "info" }, vide));
}
function statistiques() {
  const jeux = etat.objets.filter((o) => o.type === "jeu" && o.liste === "collection"), finis = jeux.filter((o) => o.avancement === "fini");
  const reste = jeux.filter((o) => ["a_faire", "en_cours"].includes(o.avancement)), chrono = reste.filter((o) => o.duree);
  const temps = chrono.reduce((s, o) => s + o.duree, 0), notes = jeux.filter((o) => o.note != null);
  const tuile = (n, nom, detail) => el("div", {}, el("strong", {}, String(n)), nom, detail && el("small", {}, detail));
  const infos = classer(jeux), licence = new Map();
  for (const o of jeux) { const l = infos.get(o.id).licence; licence.set(l, [...(licence.get(l) ?? []), o]); }
  const annees = compter(finis.filter((o) => o.fini_le).map((o) => o.fini_le.slice(0, 4))).sort((a, b) => b[0] - a[0]);
  $("#page").replaceChildren(el("div", { class: "stats" },
    el("div", { class: "tuiles" }, tuile(jeux.length, t(singulier(jeux.length) ? "jeu" : "jeux")),
      tuile(finis.length, t(singulier(finis.length) ? "fini" : "finis"), jeux.length > 0 && (finis.length / jeux.length).toLocaleString(REGION, { style: "percent" })),
      tuile(reste.length, t("à finir")),
      temps > 0 && tuile(heures(temps), t("pour tout finir"), chrono.length < reste.length && t("durée connue pour {jeux}", { jeux: pluriel(chrono.length, "jeu", "jeux") })),
      notes.length > 0 && tuile((notes.reduce((s, o) => s + o.note, 0) / notes.length).toLocaleString(REGION, { maximumFractionDigits: 1 }), t("note moyenne"), t("sur {jeux}", { jeux: pluriel(notes.length, "jeu noté", "jeux notés") }))),
    annees.length > 0 && el("div", {}, el("button", { type: "button", class: "btn fort", onclick: () => { location.hash = `#/annee/${annees[0][0]}`; } }, t("Mon année {annee}", { annee: annees[0][0] }))),
    el("div", { class: "fiches" },
      barres(t("Finis par console"), etat.consoles.map((c) => ({ nom: c.court, filtre: { consoles: [c.id], avancement: "fini" }, n: finis.filter((o) => o.console_id === c.id).length, sur: jeux.filter((o) => o.console_id === c.id).length })).filter((l) => l.sur).sort((a, b) => b.sur - a.sur), t("Aucun jeu pour l'instant.")),
      barres(t("Finis par an"), annees.map(([nom, n]) => ({ nom, n, filtre: { precis: { nom: t("Finis en {annee}", { annee: nom }), test: (o) => o.avancement === "fini" && o.fini_le.startsWith(nom) } } })), t("Aucun jeu fini avec une date.")),
      barres(t("Licences"), [...licence].filter(([, l]) => l.length > 1).sort((a, b) => b[1].length - a[1].length).slice(0, 10).map(([cle, l]) => { const nom = nomLicence(cle, l), ids = new Set(l.map((o) => o.id)); return { nom, n: l.length, filtre: { precis: { nom, test: (o) => ids.has(o.id) } } }; }), t("Aucune licence avec plusieurs jeux.")),
      barres(t("Genres"), compter(jeux.flatMap(genresDe)).slice(0, 10).map(([nom, n]) => ({ nom: t(nom), n, filtre: { genre: nom } })), t("Aucun genre rempli.")))));
}
// Le bilan d'une année : les jeux finis cette année-là
function bilan(annee) {
  const tous = etat.objets.filter((o) => o.type === "jeu" && o.liste === "collection" && o.avancement === "fini" && o.fini_le);
  const annees = [...new Set(tous.map((o) => o.fini_le.slice(0, 4)))].sort(), de = (a) => tous.filter((o) => o.fini_le.startsWith(a));
  const jeux = de(annee).sort((a, b) => a.fini_le.localeCompare(b.fini_le) || parTitre(a, b));
  const avant = annees.filter((a) => a < annee).pop(), apres = annees.find((a) => a > annee);
  const aller = (a, nom, trait) => el("button", { type: "button", class: "btn rond", disabled: !a, "aria-label": a ? `${nom} (${a})` : nom, onclick: () => { history.replaceState(null, "", `#/annee/${a}`); aiguiller(); } }, icone(trait));
  const tete = el("header", { class: "annee" }, aller(avant, t("Année précédente"), "M15 5l-7 7 7 7"), el("h2", {}, t("Mon année {annee}", { annee })), aller(apres, t("Année suivante"), "M9 5l7 7-7 7"));
  if (!jeux.length) { $("#page").replaceChildren(el("div", { class: "stats" }, tete, el("p", { class: "info" }, t("Aucun jeu fini cette année-là.")))); return; }
  const chrono = jeux.filter((o) => o.duree), temps = chrono.reduce((s, o) => s + o.duree, 0), ecart = avant === String(annee - 1) ? jeux.length - de(avant).length : null;
  const tuile = (n, nom, detail) => el("div", {}, el("strong", {}, String(n)), nom, detail && el("small", {}, detail));
  const premier = (liste) => liste.length > 0 && (liste.length === 1 || liste[0][1] > liste[1][1]) ? liste[0] : null; // rien en cas d'égalité
  const console_ = premier(compter(jeux.map((o) => consoleDe(o).court))), genre = premier(compter(jeux.flatMap(genresDe)));
  // Les jeux marquants, chacun une seule fois
  const pris = new Set(), marquant = (nom, o, detail) => { if (!o || pris.has(o.id)) return false; pris.add(o.id); const c = carte(o); $(".sous", c)?.remove(); c.append(el("span", { class: "sous" }, detail)); return el("figure", {}, el("figcaption", {}, nom), c); };
  const parNote = jeux.filter((o) => o.note != null).sort((a, b) => b.note - a.note), parDuree = [...chrono].sort((a, b) => b.duree - a.duree);
  const marquants = [
    marquant(t("Mon préféré"), parNote.length > 1 && parNote[0].note > parNote[1].note && parNote[0], parNote.length && `${parNote[0].note}/10`),
    marquant(t("Le plus long"), parDuree.length > 1 && parDuree[0], parDuree.length && t("environ {duree}", { duree: heures(parDuree[0].duree) })),
    marquant(t("Le plus court"), parDuree.length > 1 && parDuree.at(-1), parDuree.length && t("environ {duree}", { duree: heures(parDuree.at(-1).duree) })),
  ].filter(Boolean);
  const mois = new Map();
  for (const o of jeux) { const m = o.fini_le.slice(0, 7); mois.set(m, [...(mois.get(m) ?? []), o]); }
  $("#page").replaceChildren(el("div", { class: "stats bilan" }, tete,
    el("div", { class: "tuiles" },
      tuile(jeux.length, t(singulier(jeux.length) ? "jeu fini" : "jeux finis"), ecart != null && t(ecart > 0 ? "{n} de plus qu'en {annee}" : ecart < 0 ? "{n} de moins qu'en {annee}" : "autant qu'en {annee}", { n: Math.abs(ecart), annee: avant })),
      temps > 0 && tuile(heures(temps), t("de jeu estimées"), chrono.length < jeux.length && t("durée connue pour {jeux}", { jeux: pluriel(chrono.length, "jeu", "jeux") })),
      console_ && tuile(console_[0], t("ma console"), pluriel(console_[1], "jeu fini", "jeux finis")),
      genre && tuile(t(genre[0]), t("mon genre"), pluriel(genre[1], "jeu fini", "jeux finis"))),
    marquants.length > 0 && el("div", { class: "marquants" }, ...marquants),
    el("div", { class: "mois" }, ...[...mois].map(([m, liste]) => el("section", {}, el("h3", {}, new Date(`${m}-15T12:00`).toLocaleDateString(REGION, { month: "long" }).replace(/^./, (x) => x.toUpperCase())), el("div", { class: "grille" }, ...liste.map((o) => carte(o))))))));
}
function montrer(i) {
  rang = (i + vues.length) % vues.length;
  $("#vue").src = `/jaquettes/${vues[rang]}`;
  $("#vue-rang").textContent = t("{n} sur {total}", { n: rang + 1, total: vues.length });
}
$("#vue-avant").addEventListener("click", () => montrer(rang - 1));
$("#vue-apres").addEventListener("click", () => montrer(rang + 1));
$("#vue").addEventListener("click", () => montrer(rang + 1));
$("#visionneuse").addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") montrer(rang - 1); if (e.key === "ArrowRight") montrer(rang + 1); });

// ------------------------------------------------------------------ code-barres
const infoCode = $("#code-info");
let dernierCode = "";
const EMBALLAGE = new Set("the le la les standard day one d1 essentials platinum classics greatest hits game year".split(" "));
const epure = (titre) => mots(titre).replace(/:/g, " ").split(" ").filter((m) => m && !EDITIONS.has(m) && !EMBALLAGE.has(m)).join(" ") || mots(titre);
function verifier(titre, console_id, ids = []) {
  const cle = epure(titre), contient = (a, b) => a.length > 3 && ` ${b} `.includes(` ${a} `);
  const surs = etat.objets.filter((o) => ids.includes(o.id) || (!ids.length && epure(o.titre) === cle));
  const mien = surs.filter((o) => o.liste === "collection"), ici = mien.filter((o) => !console_id || ids.length || o.console_id === console_id);
  // « assassin creed » retrouve « Assassin's Creed » : chaque mot tapé commence un mot du titre, les numéros sont exacts
  const debuts = (t) => cle.length > 3 && cle.split(" ").every((m) => t.split(" ").some((x) => /^\d+$/.test(m) ? x === m : x.startsWith(m)));
  const [sigle, ...suite] = cle.split(" ");
  const initiales = (t) => /^[a-z]{3,6}$/.test(sigle) && t.split(" ").map((m) => m[0]).join("").startsWith(sigle) && suite.every((m) => t.split(" ").includes(m));
  const proches = surs.length ? [] : etat.objets.filter((o) => { const t = epure(o.titre); return o.liste === "collection" && (contient(cle, t) || contient(t, cle) || debuts(t) || initiales(t)); }).slice(0, 12);
  const court = etat.consoles.find((c) => c.id === console_id)?.court;
  const [genre, texte, liste] = ici.length && ici.every((o) => o.hs) ? ["doute", t("Oui, mais {souci}", { souci: minuscule(enPanne(ici[0])) }), ici]
    : ici.length ? ["oui", t("Oui, tu l'as"), ici]
    : mien.length ? ["doute", t("Oui, mais pas sur {console}", { console: court }), mien]
    : surs.length ? ["non", t("Non, mais il est dans tes envies"), surs]
    : proches.length ? ["doute", t("Pas sûr, regarde"), proches] : ["non", t("Non, tu ne l'as pas"), []];
  const ajouter = (l) => () => {
    $("#code").close();
    ouvrir(null, { titre, console_id, code_barres: dernierCode, liste: l });
    if (titre && etat.igdb) chercher();
  };
  $("#form-code").hidden = true;
  $("#verdict").hidden = false;
  $("#verdict").replaceChildren(...[el("div", { class: `reponse ${genre}` }, icone({ oui: "M5 12.500l4.500 4.500L19 7.500", non: "M6 6l12 12M18 6 6 18", doute: "M12 6v8M12 18h.01" }[genre]), el("h3", { tabindex: "-1" }, texte)),
    titre && el("p", { class: "info" }, [titre, court].filter(Boolean).join(" · ")),
    liste.length > 0 && el("div", { class: "trouves" }, ...liste.map((o) => el("a", { href: `#/${o.id}`, onclick: (e) => { e.preventDefault(); $("#code").close(); location.replace(`#/${o.id}`); } },
      o.jaquette ? el("img", { src: `/jaquettes/${o.jaquette}`, alt: "", loading: "lazy" }) : el("i"), el("span", {}, o.titre, el("small", {}, [consoleDe(o).nom, o.edition, o.hs && enPanne(o), o.quantite > 1 && `×${o.quantite}`].filter(Boolean).join(" · ")))))),
    el("div", { class: "tirage-actions" }, el("button", { type: "button", class: "btn fort bloc", onclick: ouvrirCode }, t("Vérifier un autre")),
      genre !== "oui" && el("button", { type: "button", class: "btn", onclick: ajouter("collection") }, t("Ajouter")), genre !== "oui" && !(surs.length && !mien.length) && el("button", { type: "button", class: "btn", onclick: ajouter("envie") }, t("Mettre en envie")))].filter(Boolean));
  $("#verdict h3").focus();
}
function ouvrirCode() {
  $("#form-code").reset();
  $("#form-code").hidden = false;
  $("#verdict").hidden = true;
  infoCode.textContent = dernierCode = "";
  if (!$("#code").open) fenetre($("#code"));
}
async function chercherCode(code) {
  infoCode.className = "info";
  infoCode.textContent = t("Recherche du code…");
  try {
    const r = await api(`/api/code/${encodeURIComponent(code.replace(/\D/g, "") || "0")}`);
    dernierCode = r.code;
    if (r.deja.length || r.titre) { verifier(r.titre, r.console_id, r.deja); return; }
    infoCode.textContent = t(r.message);
    $("#saisie-code").value = "";
    $("#saisie-code").focus();
  } catch (err) { infoCode.className = "erreur"; infoCode.textContent = err.message; }
}
$("#form-code").addEventListener("submit", (e) => {
  e.preventDefault();
  const saisie = $("#saisie-code").value.trim();
  // « 1942 » est un titre, 8 chiffres ou plus un code
  if (/^[\d\s-]{8,}$/.test(saisie)) chercherCode(saisie);
  else if (saisie) verifier(saisie, null);
});
$("#photo-code").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  infoCode.className = "info";
  infoCode.textContent = t("Lecture de la photo…");
  try {
    const { code } = await api("/api/code/photo", "POST", f);
    $("#saisie-code").value = code;
    await chercherCode(code);
  } catch (err) { infoCode.className = "erreur"; infoCode.textContent = err.message; }
});

// ------------------------------------------------------------------ apparence
const APERCUS = { auto: [["fini", "playstation"], ["fini", "xbox"], ["fini", "nintendo"]] };
function appliquer(apparence) {
  const { theme, boutons } = etat.apparence = apparence;
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("theme", theme);
  $("meta[name=theme-color]").content = getComputedStyle(document.documentElement).getPropertyValue("--fond").trim();
  etat.boutons = boutons;
  for (const n of document.querySelectorAll("#apparence input")) n.checked = n.value === { theme, boutons, langue: LANGUE }[n.name];
  $("#apparence select").value = monnaie();
  $("#prix-nom").textContent = `${t("Prix payé")} (${new Intl.NumberFormat(REGION, { style: "currency", currency: monnaie() }).formatToParts(0).find((p) => p.type === "currency").value})`;
}
for (const n of document.querySelectorAll("#apparence [name=boutons]")) {
  $("b", n.parentElement).append(...(APERCUS[n.value] ?? Object.keys(LIBELLES).map((cle) => [cle, n.value])).map(([cle, style]) => el("i", { class: `${cle} b-${style}` }, forme(cle, style))));
}
$("#apparence").addEventListener("change", async (e) => {
  const avant = etat.apparence;
  const montre = (a) => { appliquer(a); afficher(); aiguiller(); };
  montre({ ...avant, [e.target.name]: e.target.value });
  try { await api("/api/apparence", "POST", { [e.target.name]: e.target.value }); changerLangue(etat.apparence.langue); } catch (err) { montre(avant); message(err.message); }
});
// Sans choix, la langue est celle du navigateur. Renvoie true si la page va se recharger.
function changerLangue(choix) {
  if (choix) localStorage.setItem("langue", choix); else localStorage.removeItem("langue");
  if (langueVoulue() === LANGUE) return false;
  location.reload();
  return true;
}

// ------------------------------------------------------------------ nouvelle version
async function chercherVersion() {
  const { nouvelle } = await api("/api/nouveautes").catch(() => ({}));
  $("#btn-reglages").classList.toggle("point", !!nouvelle);
  $("#nouvelle").hidden = !nouvelle;
  $("#nouvelle").textContent = nouvelle ? t("Télécharger la version {version}", { version: nouvelle }) : "";
}
$("#nouveautes").addEventListener("change", async (e) => {
  try {
    etat.apparence = await api("/api/apparence", "POST", { nouveautes: e.target.checked ? "oui" : "non" });
    chercherVersion();
  } catch (err) { e.target.checked = !e.target.checked; message(err.message); }
});

// ------------------------------------------------------------------ réglages
function majReglages() {
  $("#nouveautes").checked = etat.apparence.nouveautes === "oui";
  $("#igdb-etat").textContent = etat.igdb ? t("Activées.") : t("Une clé IGDB gratuite est nécessaire :");
  $("#igdb-aide").hidden = etat.igdb;
  $("#igdb-actions").hidden = !etat.igdb;
  $("#consoles-perso").replaceChildren(...etat.consoles.filter((c) => c.ajoutee).map((c) => el("li", {}, c.nom, el("button", { class: "btn discret", type: "button", onclick: async () => {
    try { await api(`/api/consoles/${c.id}`, "DELETE"); etat.consoles = etat.consoles.filter((x) => x !== c); $("#console-info").textContent = ""; remplirConsoles(); majReglages(); } catch (err) { $("#console-info").textContent = err.message; }
  } }, t("Retirer")))));
}
$("#form-igdb").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target, info = $("#igdb-info"), bouton = $("button", f);
  bouton.disabled = true;
  info.className = "info";
  info.textContent = t("Vérification…");
  try {
    await api("/api/igdb", "POST", { id: f.elements.id.value, secret: f.elements.secret.value });
    f.reset();
    etat.igdb = true;
    info.textContent = t("La clé fonctionne.");
    majReglages();
  } catch (err) { info.className = "erreur"; info.textContent = err.message; } finally { bouton.disabled = false; }
});
$("#oublier").addEventListener("click", async () => {
  try { await api("/api/igdb", "DELETE"); etat.igdb = false; $("#igdb-info").textContent = t("Clé retirée."); majReglages(); } catch (err) { $("#igdb-info").textContent = err.message; }
});
// Cherche les jaquettes une par une ; « suite » est appelée avant chaque jeu et arrête tout si elle renvoie false
async function chercherJaquettes(liste, suite) {
  let trouves = 0;
  for (const [i, o] of liste.entries()) {
    if (suite(i, o, trouves) === false) break;
    try {
      const r = await api(`/api/objets/${o.id}/auto`, "POST", {});
      if (r.trouve) { trouves++; remplace(r.objet); }
    } catch (err) { err.trouves = trouves; throw err; }
  }
  return trouves;
}
$("#completer").addEventListener("click", async (e) => {
  const info = $("#igdb-info"), liste = etat.objets.filter((o) => o.type === "jeu" && !o.jaquette);
  e.target.disabled = true;
  info.className = "info";
  try {
    const trouves = await chercherJaquettes(liste, (i, o) => { info.textContent = t("{n} sur {total} : {titre}", { n: i + 1, total: liste.length, titre: o.titre }); });
    info.textContent = !liste.length ? t("Tous tes jeux ont déjà une jaquette.") : t(trouves < liste.length ? "{n} trouvées sur {total}. Pour les autres, ouvre la fiche et cherche à la main." : "{n} trouvées sur {total}.", { n: trouves, total: liste.length });
  } catch (err) { info.className = "erreur"; info.textContent = `${err.message} ${t("({n} trouvées avant l'arrêt)", { n: err.trouves })}`; } finally { e.target.disabled = false; afficher(); }
});

// ------------------------------------------------------------------ importer une liste
// Aux États-Unis, 03/04/2025 est le 4 mars
const MOIS_DABORD = new Intl.DateTimeFormat(REGION).formatToParts().find((p) => p.type !== "literal").type === "month";
const imp = { lignes: [], cases: [], choix: new Map(), illisibles: 0, etape: "", ajoutes: [], arret: false };
const consoleLigne = (l) => l.console_id ?? imp.choix.get(l.console) ?? null; // un id, "creer" ou null
async function choisirListe(fichier, info) {
  info.textContent = "";
  imp.arret = true; // un import précédent peut encore chercher ses jaquettes
  await imp.recherche;
  try {
    const { lignes, illisibles } = await api(`/api/liste${MOIS_DABORD ? "?mois=1" : ""}`, "POST", fichier);
    Object.assign(imp, { lignes, illisibles, choix: new Map(), etape: "choix", ajoutes: [], arret: false });
  } catch (err) { info.textContent = err.message; return; }
  montrerListe();
  $("#reglages").close();
  if (!$("#importer").open) fenetre($("#importer"));
  $("#importer .corps").scrollTop = 0;
}
function montrerListe() {
  const inconnues = [...new Set(imp.lignes.filter((l) => l.console_id == null).map((l) => l.console))];
  $("#importer-inconnues").replaceChildren(...inconnues.map((nom) => {
    const n = imp.lignes.filter((l) => l.console_id == null && l.console === nom).length;
    const s = el("select", {}, el("option", { value: "" }, t("Ne pas importer")), nom && el("option", { value: "creer" }, t("Ajouter « {nom} »", { nom })), ...etat.consoles.map((c) => el("option", { value: c.id }, c.nom)));
    s.addEventListener("change", () => { imp.choix.set(nom, s.value === "" ? null : s.value === "creer" ? "creer" : Number(s.value)); lignesListe(); });
    return el("label", {}, el("span", {}, nom ? t("« {nom} »", { nom }) : t("Sans console"), ` · ${pluriel(n, "ligne")}`), s);
  }));
  $("#importer-tout").checked = true;
  $("#importer-barre").hidden = true;
  $("#importer .tout").hidden = false;
  $("#importer-non").textContent = t("Annuler");
  $("#importer-non").hidden = false;
  imp.cases = imp.lignes.map((l) => { const c = el("input", { type: "checkbox" }); c.checked = !l.deja; return c; });
  lignesListe();
}
function lignesListe() {
  $("#importer-lignes").replaceChildren(...imp.lignes.map((l, i) => {
    const id = consoleLigne(l), c = etat.consoles.find((x) => x.id === id);
    imp.cases[i].disabled = id == null;
    const details = [l.deja && t("Déjà là"), l.liste === "envie" && t("Envie"), l.type === "console" && t("Console"), l.type === "accessoire" && t("Accessoire"), l.edition, l.avancement && l.avancement !== "a_faire" && LIBELLES[l.avancement], l.note != null && `${l.note}/10`, l.prix != null && argent(l.prix)].filter(Boolean).join(" · ");
    return el("li", {}, el("label", {}, imp.cases[i], el("span", {}, l.titre), c ? bandeau({}, c) : el("span", { class: "bandeau" }, l.console || "?"), details && el("small", {}, details)));
  }));
  compterListe();
}
const choisies = () => imp.lignes.filter((l, i) => imp.cases[i].checked && !imp.cases[i].disabled);
function compterListe() {
  const n = choisies().length, deja = imp.lignes.filter((l) => l.deja).length, possibles = imp.cases.filter((c) => !c.disabled);
  const tout = $("#importer-tout");
  tout.checked = possibles.length > 0 && possibles.every((c) => c.checked);
  tout.indeterminate = !tout.checked && possibles.some((c) => c.checked);
  tout.disabled = !possibles.length;
  $("#importer .tout span").textContent = pluriel(imp.lignes.length, "ligne");
  $("#importer-info").className = "info";
  $("#importer-info").textContent = [deja > 0 && t("{n} déjà dans ta collection.", { n: deja }), imp.illisibles > 0 && t("{cases}, à remplir à la main.", { cases: pluriel(imp.illisibles, "case illisible", "cases illisibles") })].filter(Boolean).join(" ");
  $("#importer-oui").textContent = n ? t("Ajouter {n}", { n }) : t("Ajouter");
  $("#importer-oui").disabled = !n;
}
$("#importer-lignes").addEventListener("change", compterListe);
$("#importer-tout").addEventListener("change", (e) => { for (const c of imp.cases) if (!c.disabled) c.checked = e.target.checked; compterListe(); });
async function ajouterListe() {
  const info = $("#importer-info"), oui = $("#importer-oui");
  oui.disabled = true;
  try {
    // Les consoles à créer d'abord : si la suite échoue, elles restent choisies
    for (const [nom, choix] of imp.choix) {
      if (choix !== "creer" || !choisies().some((l) => l.console_id == null && l.console === nom)) continue;
      const c = await api("/api/consoles", "POST", { nom });
      etat.consoles = [...etat.consoles.filter((x) => x.id !== c.id), c];
      imp.choix.set(nom, c.id);
    }
    const { objets } = await api("/api/liste/ajout", "POST", { objets: choisies().map(({ deja, console: _, ...l }) => ({ ...l, console_id: consoleLigne({ ...l, console: _ }) })) });
    imp.ajoutes = objets;
  } catch (err) { info.className = "erreur"; info.textContent = err.message; oui.disabled = false; return; }
  imp.ajoutes.forEach(remplace);
  remplirConsoles();
  afficher();
  imp.etape = "jaquettes";
  for (const s of ["#importer-inconnues", "#importer-lignes"]) $(s).replaceChildren();
  $("#importer .tout").hidden = true;
  $("#importer-non").textContent = t("Annuler l'import");
  oui.textContent = t("Fermer");
  oui.disabled = false;
  const jeux = imp.ajoutes.filter((o) => o.type === "jeu"), barre = $("#importer-barre"), fait = `${pluriel(imp.ajoutes.length, "ajout")}.`;
  if (!etat.igdb || !jeux.length) { info.textContent = fait; imp.etape = "fini"; return; }
  barre.hidden = false;
  barre.max = jeux.length;
  let trouves = 0, erreur = "";
  imp.recherche = chercherJaquettes(jeux, (i, o, n) => { trouves = n; barre.value = i; info.textContent = `${fait} ${t("Jaquettes : {n} sur {total}", { n: i + 1, total: jeux.length })}`; return !imp.arret; }).then((n) => { trouves = n; }, (err) => { trouves = err.trouves; erreur = err.message; });
  await imp.recherche;
  if (imp.arret) return;
  imp.etape = "fini";
  barre.hidden = true;
  info.textContent = [fait, t("{jaquettes} sur {total}.", { jaquettes: pluriel(trouves, "jaquette trouvée", "jaquettes trouvées"), total: jeux.length }), erreur].filter(Boolean).join(" ");
  afficher();
  if (!$("#importer").open) message(info.textContent);
}
$("#importer-oui").addEventListener("click", () => { if (imp.etape === "choix") ajouterListe(); else $("#importer").close(); });
$("#importer-non").addEventListener("click", async (e) => {
  if (imp.etape === "choix") { $("#importer").close(); return; }
  const info = $("#importer-info");
  imp.arret = true;
  e.target.disabled = $("#importer-oui").disabled = true;
  try {
    await imp.recherche;
    for (const [i, o] of imp.ajoutes.entries()) {
      info.textContent = t("Annulation : {n} sur {total}", { n: i + 1, total: imp.ajoutes.length });
      if (etat.objets.some((x) => x.id === o.id)) await api(`/api/objets/${o.id}`, "DELETE");
      etat.objets = etat.objets.filter((x) => x.id !== o.id);
    }
    $("#importer").close();
    message(t("Import annulé"));
  } catch (err) { info.className = "erreur"; info.textContent = err.message; } finally { e.target.disabled = $("#importer-oui").disabled = false; $("#importer-barre").hidden = true; afficher(); }
});
document.addEventListener("change", (e) => {
  if (!e.target.matches("[data-liste]") || !e.target.files.length) return;
  choisirListe(e.target.files[0], $("#reglages").open ? $("#liste-info") : { set textContent(t) { if (t) message(t); } });
  e.target.value = "";
});
$("#form-console").addEventListener("submit", async (e) => {
  e.preventDefault();
  try { const c = await api("/api/consoles", "POST", { nom: e.target.elements.nom.value }); etat.consoles = [...etat.consoles.filter((x) => x.id !== c.id), c]; e.target.reset(); $("#console-info").textContent = ""; remplirConsoles(); majReglages(); } catch (err) { $("#console-info").textContent = err.message; }
});

let copie = null;
function choisirCopie(fichier) {
  copie = fichier;
  $("#copie-accord").hidden = !fichier;
  $("#copie-info").textContent = "";
  if (fichier) $("#copie-accord p").textContent = t("Tes {n} fiches actuelles seront effacées et remplacées par celles de « {fichier} ».", { n: etat.objets.length, fichier: fichier.name });
}
$("#copie").addEventListener("change", (e) => { choisirCopie(e.target.files[0]); e.target.value = ""; });
$("#copie-non").addEventListener("click", () => choisirCopie(null));
$("#copie-oui").addEventListener("click", async (e) => {
  const info = $("#copie-info");
  e.target.disabled = true;
  info.className = "info";
  info.textContent = t("Remplacement en cours…");
  try {
    const { objets, perdues } = await api("/api/copie", "POST", copie);
    choisirCopie(null);
    licences.clear();
    recevoir(await api("/api/tout"));
    info.textContent = t("C'est fait : {n} fiches remises.", { n: objets }) + (perdues ? ` ${t("{n} images abîmées n'ont pas pu être lues.", { n: perdues })}` : "");
  } catch (err) { info.className = "erreur"; info.textContent = err.message; } finally { e.target.disabled = false; }
});

// ------------------------------------------------------------------ profils
const AVATARS = {
  manette: [t("Manette"), ICONES.accessoires],
  coeur: [t("Cœur"), COEUR],
  etoile: [t("Étoile"), "M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z"],
  couronne: [t("Couronne"), "M5 19.500h14M4.500 16 3 6.500l5 4 4-6.500 4 6.500 5-4L19.500 16z"],
  eclair: [t("Éclair"), "M13 2.500 5 14h6l-1 7.500L18 10h-6z"],
  fantome: [t("Fantôme"), "M5 20.500V11a7 7 0 0 1 14 0v9.500l-2.300-2-2.400 2-2.300-2-2.300 2-2.400-2zM9.500 11h.01M14.500 11h.01"],
  chat: [t("Chat"), "M5 4l4 3h6l4-3v9a7 7 0 0 1-14 0zM9.500 12h.01M14.500 12h.01M11 15.500h2"],
  alien: [t("Alien"), "M8 4l2 3M16 4l-2 3M6 7h12v3h2v5h-2v2H6v-2H4v-5h2zM9.500 11v1.500M14.500 11v1.500M8 17v3M16 17v3"],
  crane: [t("Crâne"), "M12 3a8 8 0 0 0-5 14.200V20.500h10v-3.300A8 8 0 0 0 12 3zM9 11.500h.01M15 11.500h.01M10.500 20.500v-2M13.500 20.500v-2"],
  fusee: [t("Fusée"), "M12 2.500c3.500 2.500 5 6 5 9.500l-2 4H9l-2-4c0-3.500 1.500-7 5-9.500zM12 9h.01M7 12l-3 4 4 1M17 12l3 4-4 1M12 19v2.500"],
};
const TEINTES = [t("Rouge"), t("Orange"), t("Doré"), t("Vert"), t("Turquoise"), t("Bleu"), t("Violet"), t("Rose")];
const moi = () => etat.profils.find((p) => p.id === etat.profil);
function avatar(a) {
  if (!a.includes(":")) return el("img", { class: "avatar", src: `/avatars/${a}`, alt: "" });
  const [dessine, teinte] = a.split(":");
  return el("span", { class: `avatar a${teinte}` }, icone((AVATARS[dessine] ?? AVATARS.manette)[1]));
}
// Dessins et couleurs ; « choisi » reçoit le nouvel avatar
function choixAvatar(boite, actuel, choisi) {
  // Avec une photo, la dernière couleur choisie reste celle des dessins, et en changer ne touche pas à la photo
  const photo = !actuel.includes(":"), cle = `teinte-${etat.profil}`;
  const [dessine, teinte] = photo ? ["", localStorage.getItem(cle) ?? "5"] : actuel.split(":");
  if (!photo && boite.id === "profil-choix") localStorage.setItem(cle, teinte);
  const colorer = (i) => { if (photo) { localStorage.setItem(cle, i); choixAvatar(boite, actuel, choisi); } else choisi(`${dessine}:${i}`); };
  const bouton = (nom, presse, action, contenu) => el("button", { type: "button", "aria-label": nom, title: nom, "aria-pressed": String(presse), onclick: action }, contenu);
  const garde = document.activeElement?.closest?.(".avatars") === boite && document.activeElement.dataset.rang;
  boite.replaceChildren(
    el("div", {}, ...Object.entries(AVATARS).map(([id, [nom]]) => bouton(nom, id === dessine, () => choisi(`${id}:${teinte}`), avatar(`${id}:${teinte}`)))),
    el("div", {}, ...TEINTES.map((nom, i) => bouton(nom, String(i) === teinte, () => colorer(i), el("span", { class: `avatar a${i}` })))));
  boite.querySelectorAll("button").forEach((b, i) => { b.dataset.rang = i; });
  if (garde) $(`[data-rang="${garde}"]`, boite).focus();
}
// Repart de zéro : rien de l'ancien profil ne reste à l'écran
function recharger() {
  history.replaceState(null, "", location.pathname);
  location.reload();
}
function majProfil() {
  const p = moi(), seul = etat.profils.length === 1;
  $("#btn-profil").replaceChildren(avatar(p.avatar));
  $("#profil-avatar").replaceChildren(avatar(p.avatar));
  choixAvatar($("#profil-choix"), p.avatar, (a) => changerProfil(() => api("/api/profil", "PUT", { avatar: a })));
  $("#mdp-etat").textContent = p.protege ? t("Demandé une fois sur chaque appareil.") : t("Facultatif : sans lui, tout le monde chez toi peut ouvrir ce profil.");
  $("#mdp-ancien").hidden = $("#mdp-enlever").hidden = !p.protege;
  $("#mdp-ok").textContent = p.protege ? t("Changer") : t("Enregistrer");
  $("#profil-changer").hidden = seul && !p.protege;
  $("#profil-changer").textContent = seul ? t("Se déconnecter") : t("Changer de profil");
  $("#profil-supprimer").hidden = seul;
  $("#supprimer-accord").hidden = true;
}
async function changerProfil(action, fait = "") {
  const info = $("#profil-info");
  try {
    const p = await action();
    etat.profils = etat.profils.map((x) => x.id === p.id ? p : x);
    majProfil();
    info.textContent = "";
    if (fait) { $("#profil").close(); message(fait); }
  } catch (err) { info.className = "erreur"; info.textContent = err.message; }
}
$("#btn-profil").addEventListener("click", () => {
  if (!moi()) return;
  $("#form-nom").elements.nom.value = moi().nom;
  $("#form-mdp").reset();
  $("#supprimer-accord").reset();
  $("#profil-info").textContent = $("#mdp-info").textContent = $("#supprimer-info").textContent = "";
  majProfil();
  fenetre($("#profil"));
});
$("#form-nom").addEventListener("submit", (e) => {
  e.preventDefault();
  changerProfil(() => api("/api/profil", "PUT", { nom: e.target.elements.nom.value }), t("Nom enregistré."));
});
$("#profil-photo").addEventListener("change", (e) => {
  const photo = e.target.files[0];
  e.target.value = "";
  if (photo) changerProfil(() => api("/api/profil/photo", "POST", photo));
});
async function changerMdp(ancien, nouveau, fait) {
  const f = $("#form-mdp"), info = $("#mdp-info");
  try {
    const p = await api("/api/profil/mdp", "PUT", { ancien, nouveau });
    etat.profils = etat.profils.map((x) => x.id === p.id ? p : x);
    f.reset();
    majProfil();
    $("#profil").close();
    message(fait);
  } catch (err) { info.className = "erreur"; info.textContent = err.message; }
}
$("#form-mdp").addEventListener("submit", (e) => {
  e.preventDefault();
  const { ancien, nouveau, encore } = e.target.elements, info = $("#mdp-info");
  info.className = "erreur";
  if (!nouveau.value) { info.textContent = t("Écris le nouveau mot de passe."); nouveau.focus(); return; }
  if (nouveau.value !== encore.value) { info.textContent = t("Les deux mots de passe sont différents."); encore.focus(); return; }
  changerMdp(ancien.value, nouveau.value, moi().protege ? t("Mot de passe changé.") : t("Mot de passe enregistré."));
});
$("#mdp-enlever").addEventListener("click", () => {
  const { ancien } = $("#form-mdp").elements;
  if (ancien.value) { changerMdp(ancien.value, "", t("Mot de passe enlevé.")); return; }
  $("#mdp-info").className = "erreur";
  $("#mdp-info").textContent = t("Écris d'abord le mot de passe actuel.");
  ancien.focus();
});
$("#profil-changer").addEventListener("click", async () => {
  try { await api("/api/session", "DELETE"); recharger(); } catch (err) { message(err.message); }
});
$("#profil-supprimer").addEventListener("click", () => {
  $("#supprimer-accord p").textContent = t("« {nom} » et toute sa collection ({fiches}) seront supprimés. C'est définitif.", { nom: moi().nom, fiches: pluriel(etat.objets.length, "fiche") });
  $("#supprimer-mdp").hidden = !moi().protege;
  $("#supprimer-accord").hidden = false;
  $("#profil-supprimer").hidden = true;
  $("#supprimer-info").textContent = "";
  (moi().protege ? $("#supprimer-mdp input") : $("#supprimer-non")).focus();
  $("#supprimer-accord").scrollIntoView({ block: "nearest" });
});
$("#supprimer-non").addEventListener("click", () => { $("#supprimer-info").textContent = ""; $("#supprimer-accord").reset(); majProfil(); });
$("#supprimer-accord").addEventListener("submit", async (e) => {
  e.preventDefault();
  try { await api("/api/profil", "DELETE", { mdp: e.target.elements.mdp.value }); recharger(); } catch (err) { $("#supprimer-info").textContent = err.message; }
});

const nouveauProfil = $("#ajout-profil form");
let avatarAjout;
function choisirAvatarAjout(a) {
  avatarAjout = a;
  $("#ajout-avatar").replaceChildren(avatar(a));
  choixAvatar($("#ajout-choix"), a, choisirAvatarAjout);
}
$("#profil-ajouter").addEventListener("click", () => {
  nouveauProfil.reset();
  $("#ajout-info").textContent = "";
  const cles = Object.keys(AVATARS), n = etat.profils.length;
  choisirAvatarAjout(`${cles[n % cles.length]}:${(n * 3) % TEINTES.length}`);
  fenetre($("#ajout-profil"));
  nouveauProfil.elements.nom.focus();
});
nouveauProfil.addEventListener("submit", async (e) => {
  e.preventDefault();
  const bouton = $("button.fort", nouveauProfil);
  bouton.disabled = true;
  try {
    const { nom, mdp } = nouveauProfil.elements;
    const p = await api("/api/profils", "POST", { nom: nom.value, avatar: avatarAjout, mdp: mdp.value });
    etat.profils.push(p);
    majProfil();
    $("#ajout-profil").close();
    message(t("Le profil « {nom} » est créé.", { nom: p.nom }));
  } catch (err) { $("#ajout-info").textContent = err.message; } finally { bouton.disabled = false; }
});

// Page « Qui es-tu ? », quand il y a plusieurs profils ou un mot de passe
const qui = $("#qui");
let vise = null;
async function choisirProfil() {
  if (qui.open) return;
  document.querySelectorAll("dialog[open]").forEach((d) => d.close());
  etat.profil = null;
  qui.showModal();
  try {
    const { profils } = await api("/api/profils");
    etat.profils = profils;
    $("#qui-liste").replaceChildren(...profils.map((p) => el("button", { type: "button", onclick: () => p.protege ? demanderMdp(p) : entrer(p) }, avatar(p.avatar), el("span", {}, p.nom))));
    if (profils.length === 1 && profils[0].protege) demanderMdp(profils[0]); else montrerProfils();
  } catch (err) { $("#qui-info").textContent = err.message; }
}
function montrerProfils() {
  $("#qui-titre").textContent = t("Qui es-tu ?");
  $("#qui-liste").hidden = false;
  $("#qui-mdp").hidden = true;
  $("#qui-info").textContent = "";
}
function demanderMdp(p) {
  vise = p;
  $("#qui-titre").textContent = p.nom;
  $("#qui-avatar").replaceChildren(avatar(p.avatar));
  $("#qui-liste").hidden = true;
  $("#qui-mdp").hidden = false;
  $("#qui-mdp").reset();
  $("#qui-retour").hidden = etat.profils.length === 1;
  $("#qui-info").textContent = "";
  $("#qui-mdp input").focus();
}
async function entrer(p, mdp) {
  $("#qui-info").textContent = "";
  try { await api("/api/session", "POST", { profil: p.id, mdp }); recharger(); } catch (err) { $("#qui-info").textContent = err.message; $("#qui-mdp input").select(); }
}
$("#qui-mdp").addEventListener("submit", (e) => { e.preventDefault(); entrer(vise, e.target.elements.mdp.value); });
$("#qui-retour").addEventListener("click", montrerProfils);
qui.addEventListener("cancel", (e) => e.preventDefault());
qui.addEventListener("keydown", (e) => { if (e.key === "Escape") e.preventDefault(); });
qui.addEventListener("close", () => { if (!etat.profil) qui.showModal(); });

// ------------------------------------------------------------------ démarrage
function recevoir({ objets, consoles, igdb, apparence, profil, profils }) {
  if (etat.profil && profil !== etat.profil) { recharger(); return; }  // changé dans un autre onglet
  if (changerLangue(apparence.langue)) return;
  Object.assign(etat, { objets, consoles, igdb, profil, profils });
  majProfil();
  appliquer(apparence);
  remplirConsoles();
  afficher();
  aiguiller();
}
$("#btn-ajout").addEventListener("click", nouveau);
$("#btn-code").addEventListener("click", ouvrirCode);
$("#btn-reglages").addEventListener("click", () => { $("#igdb-info").textContent = ""; $("#console-info").textContent = $("#liste-info").textContent = ""; choisirCopie(null); majReglages(); fenetre($("#reglages")); });
for (const d of ["#profil", "#reglages"]) $(d).addEventListener("close", () => { if (!etat.objets.length) afficher(); });
document.querySelectorAll("[data-fermer]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));
$("#q").addEventListener("input", () => { versListe(); afficher(); });
$("#tri").addEventListener("input", () => { etat.inverse = false; afficher(); });
form.etiquettes.addEventListener("input", proposerEtiquettes);
$("#etiquette").addEventListener("change", (e) => { etat.etiquette = e.target.value; afficher(); });
$("#genre").addEventListener("change", (e) => { etat.genre = e.target.value; afficher(); });
$("#partager").addEventListener("click", async (e) => {
  const bouton = e.currentTarget;
  bouton.disabled = true;
  try {
    const image = await (etat.onglet === "envie" ? imageEnvies : imageEtagere)(etat.vus), fichier = new File([image], "boxspine.png", { type: "image/png" });
    // Le menu de partage du téléphone n'existe qu'en HTTPS ; ailleurs, l'image est téléchargée
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [fichier] })) await navigator.share({ files: [fichier] }).catch(() => {});
    else {
      const lien = el("a", { href: URL.createObjectURL(image), download: fichier.name });
      lien.click();
      setTimeout(() => URL.revokeObjectURL(lien.href), 10000);
    }
  } finally { bouton.disabled = false; }
});
$("#texte-envies").addEventListener("click", () => copier(texteEnvies(etat.vus)).then(() => message(t("Liste copiée")), () => message(t("Copie impossible"))));
$("#affichage").addEventListener("click", () => { etat.etagere = !etat.etagere; localStorage.setItem("etagere", etat.etagere ? "1" : "0"); afficher(); });
$("#sens").addEventListener("click", () => { etat.inverse = !etat.inverse; afficher(); });
if (LANGUE !== "fr") { $("#modele").href = "/boxspine-template.csv"; $("#export").href += `?langue=${LANGUE}`; }
form.note.append(el("option", { value: "" }, t("Pas de note")), ...Array.from({ length: 11 }, (_, i) => el("option", { value: 10 - i }, String(10 - i))));
// Au retour sur la page, reprend ce qui a changé depuis un autre appareil
document.addEventListener("visibilitychange", async () => {
  if (document.hidden || $("dialog[open]")) return;
  const tout = await api("/api/tout").catch(() => null);
  if (tout && !$("dialog[open]")) recevoir(tout);
});
(async () => {
  try {
    const tout = await api("/api/tout");
    recevoir(tout);
    api("/materiel.json").then((liste) => {
      // Les deux noms restent trouvables : « manette » et « controller »
      etat.modeles = liste.map((m) => ({ ...m, nom: m[`nom_${LANGUE}`] ?? m.nom, alias: [m.alias, m.nom, m.nom_en].join(" ") }));
      afficher();
    }).catch(() => {});
    $("#bloc-photo").hidden = !tout.photo;
    $("#version").textContent = tout.version;
    $("#probleme").href = `https://github.com/Ruddy942/Boxspine/issues/new?template=bug.yml&version=${tout.version}`;
    if (etat.profil) chercherVersion();
  } catch (err) {
    $("#vide").hidden = false;
    $("#vide").replaceChildren(el("strong", {}, t("Impossible de charger la collection")), err.message);
  }
})();
