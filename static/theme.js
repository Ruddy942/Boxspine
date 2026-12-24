// Chargé avant l'affichage : évite de voir passer le thème et la langue de départ
const LANGUES = {}; // { en: { "texte français": "traduction" } }, rempli par langue-en.js
const langueVoulue = () => localStorage.getItem("langue") || (/^fr/i.test(navigator.language) ? "fr" : "en");
document.documentElement.dataset.theme = localStorage.getItem("theme") ?? "sombre";
document.documentElement.lang = langueVoulue();
