// La matrice : une toile de signes où la lumière tombe en pluie. La même partout : derrière la porte de la tour, et dans l'autre dimension (pièces tour et soie).
//   const m = MATRICE.creer({ large, haut, pas, couleurs, lumiere });   m.toile se pose dans la page ou sur un écran en 3D ; m.dessiner(t, souris) à chaque image, t en secondes
// couleurs : le fond (ou null, transparent), puis quatre tons, du plus sombre au plus clair. lumiere(u, v, t), de 0 à 1 : une image à faire paraître dans les signes ; sans elle, seulement la pluie.
// souris : { x, y, r } en pixels de la toile ; les signes s'allument autour.
const MATRICE = (() => {
  'use strict';
  const bruit = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  function creer({ large, haut, pas = 16, couleurs, signes = '01SEA~<>{}[]/=+*:;', lumiere }) {
    const [fond, ...tons] = couleurs, toile = document.createElement('canvas'), plume = toile.getContext('2d'); toile.width = large; toile.height = haut;
    const C = Math.ceil(large / pas), R = Math.ceil(haut / pas), lettres = [...new Set(signes)], N = lettres.length;
    // Les signes sont dessinés une fois, dans chaque ton ; la toile ne fait ensuite que les recopier
    const atlas = document.createElement('canvas'), encre = atlas.getContext('2d'); atlas.width = N * pas; atlas.height = tons.length * pas;
    encre.font = `500 ${Math.round(pas * .86)}px "Geist Mono",monospace`; encre.textAlign = 'center'; encre.textBaseline = 'middle';
    tons.forEach((ton, j) => { encre.fillStyle = ton; lettres.forEach((l, i) => encre.fillText(l, (i + .5) * pas, (j + .5) * pas)); });
    const colonnes = Array.from({ length: C }, (_, i) => ({ vitesse: 6 + 10 * bruit(i, 3), depart: 60 * bruit(i, 7), longueur: 22 + 20 * bruit(i, 5) }));
    const grains = Float32Array.from({ length: C * R }, (_, k) => bruit(k % C, Math.floor(k / C)));
    function dessiner(t, souris) {
      if (fond) { plume.fillStyle = fond; plume.fillRect(0, 0, large, haut); } else plume.clearRect(0, 0, large, haut);
      for (let i = 0; i < C; i++) {
        const { vitesse, depart, longueur } = colonnes[i];
        for (let j = 0; j < R; j++) {
          const g = grains[j * C + i], passe = (((j - t * vitesse - depart) % longueur) + longueur) % longueur / longueur;   // près de 1 : la lumière vient de passer
          let force = lumiere ? lumiere(i / C, j / R, t) * (.8 + .2 * Math.sin(t * 2 + g * 40)) + passe ** 9 * .28 : Math.max(g > .5 ? .16 : 0, passe ** 5 * .95);
          if (souris) { const d = Math.hypot((i + .5) * pas - souris.x, (j + .5) * pas - souris.y) / souris.r; if (d < 1) force += (1 - d) * .55; }
          if (force < .1) continue;
          const ton = Math.min(tons.length - 1, Math.floor(force * tons.length)), l = Math.floor(bruit(i * 1.7 + Math.floor(t * 2.4 + g * 9), j) * N);
          plume.drawImage(atlas, l * pas, ton * pas, pas, pas, i * pas, j * pas, pas, pas);
        }
      }
    }
    return { toile, dessiner };
  }
  return { creer };
})();
