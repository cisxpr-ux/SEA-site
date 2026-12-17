// L'extension du territoire : une bulle vivante part d'un point, grandit, et amène la suite avec elle. La même partout : la fiche du coffret, la porte de la tour, l'arrivée sur le site.
//   EXTENSION.ouvrir(el, { x, y })   el paraît dans la bulle qui grandit, jusqu'à couvrir l'écran ; fermer(el, { x, y }) fait l'inverse
//   EXTENSION.percer(el, { x, y })   un trou s'ouvre dans el et découvre ce qu'il y a derrière
//   EXTENSION.bord(...)              le contour, en points : pour le dessiner soi-même dans une toile
// Ses formes sont celles de la voix de SEA (outils/matieres/forme.js) : rondes, à deux, trois ou cinq lobes, et jamais figées. x et y : en pixels de la fenêtre. Mouvement réduit : tout de suite.
const EXTENSION = (() => {
  'use strict';
  // Une forme : la hauteur de ses lobes, par nombre de lobes (2, 3, 4, 5)
  const FORMES = { galet: [.07, .035, .02, 0], goutte: [.2, .05, 0, 0], trefle: [.02, .17, 0, .015], coussin: [0, .02, .115, 0], fleur: [0, .02, .02, .115] };
  const VITESSES = [.5, -.62, .4, .55], TOUR = 96;
  const melange = (a, b, k) => FORMES[a].map((v, i) => v + (FORMES[b][i] - v) * k);
  const bord = (x, y, r, t, lobes = FORMES.galet) => Array.from({ length: TOUR }, (_, i) => { const a = i / TOUR * 2 * Math.PI, d = r * (1 + lobes.reduce((s, h, k) => s + h * Math.cos((k + 2) * a + VITESSES[k] * t + k * 1.3), 0)); return [x + Math.cos(a) * d, y + Math.sin(a) * d]; });
  const chemin = p => `M${p.map(([a, b], i) => { const [c, d] = p[(i + 1) % p.length]; return `${a.toFixed(1)} ${b.toFixed(1)} ${((a + c) / 2).toFixed(1)} ${((b + d) / 2).toFixed(1)}`; }).map((s, i) => i ? `Q${s}` : `${s.split(' ').slice(2).join(' ')}`).join('')}Q${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)} ${((p[0][0] + p[1][0]) / 2).toFixed(1)} ${((p[0][1] + p[1][1]) / 2).toFixed(1)}Z`;
  const doux = k => k < .5 ? 4 * k * k * k : 1 - (2 - 2 * k) ** 3 / 2;

  function jouer(el, { x = innerWidth / 2, y = innerHeight / 2, de = 0, duree = 1050 }, sens, trou) {
    if (CALME) return Promise.resolve();
    const loin = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 1.2, debut = performance.now();
    return new Promise(fini => (function pas(t) {
      const k = Math.min(1, Math.max(0, (t - debut) / duree)), e = doux(sens > 0 ? k : 1 - k), r = de + (loin - de) * e, b = el.getBoundingClientRect();
      const trace = chemin(bord(x - b.left, y - b.top, Math.max(.5, r), t / 260, FORMES.trefle.map((h, i) => (h + FORMES.galet[i]) * .55 * (1 - e * .5))));
      el.style.clipPath = trou ? `path(evenodd,"M0 0H${innerWidth}V${innerHeight}H0Z${trace}")` : `path("${trace}")`;
      if (k < 1) return requestAnimationFrame(pas); el.style.clipPath = trou ? 'inset(50%)' : sens > 0 ? '' : 'inset(50%)'; fini();
    })(debut));
  }
  return { FORMES, melange, bord, chemin, ouvrir: (el, o = {}) => jouer(el, o, 1), fermer: (el, o = {}) => jouer(el, o, -1), percer: (el, o = {}) => jouer(el, o, 1, true) };
})();
