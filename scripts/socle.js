// Les petits outils que toutes les pièces partagent.

// Dessine une icône du jeu placé en tête de la page.
const icone = nom => `<svg class="icone" aria-hidden="true"><use href="#i-${nom}"/></svg>`;
// Vrai si le visiteur demande moins de mouvement.
const CALME = matchMedia('(prefers-reduced-motion: reduce)').matches;
const attendre = ms => new Promise(fin => setTimeout(fin, CALME ? 0 : ms));

// Prévient une scène quand elle entre à l'écran et quand elle en sort.
function aLEcran(zone, change, part = .3) {
  new IntersectionObserver(([e]) => change(e.isIntersecting), { threshold: part }).observe(zone);
}

// Écrit un texte lettre à lettre dans un élément ; s'arrête si « encore » devient faux.
async function taper(el, texte, vitesse = 18, encore = () => true) {
  for (let i = CALME ? texte.length : 1; i <= texte.length; i += 2) {
    if (!encore()) return;
    el.textContent = texte.slice(0, i);
    await attendre(vitesse);
  }
  el.textContent = texte;
}
