// Un vrai clavier, en AZERTY : ses touches noires à leur place et à leur largeur, et leurs lettres. Le plan vient du premier ordinateur de SEA (pmndrs, MIT, outils/sites/pieces/realisations/images),
// avec une rangée de fonctions entière. Pour l'ordinateur (ordinateur.js), qui le pose au fond de son creux.
//   const { touches, lettres } = CLAVIER.pieces(large, haut, epais);   touches : une seule géométrie, couchée, son dessus à 0 ; lettres : l'image transparente à poser dessus
const CLAVIER = (() => {
  'use strict';
  // Une rangée : des touches [ce qui est écrit, largeur en parts d'une touche] ; « a|b » : b au-dessus de a ; largeur 1 si elle n'est pas dite. Chaque rangée fait 14,5
  const simple = mots => mots.split(' ').map(m => [m, 1]);
  const RANGS = [
    [['esc', 1.5], ...simple('F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12'), ['', 1]],
    [...simple('@|# &|1 é|2 "|3 \'|4 (|5 §|6 è|7 !|8 ç|9 à|0 )|° -|_'), ['⌫', 1.5]],
    [['⇥', 1.5], ...simple('A Z E R T Y U I O P ^|¨ $|*'), ['', 1]],
    [['⇪', 1.75], ...simple('Q S D F G H J K L M ù|% `|£'), ['↩', .75]],
    [['⇧', 1.25], ...simple('<|> W X C V B N ,|? ;|. :|/ =|+'), ['⇧', 2.25]],
    [['fn', 1], ['ctrl', 1], ['alt', 1], ['cmd', 1.25], ['', 5], ['cmd', 1.25], ['alt', 1]],
  ];
  const UNITES = 14.5, JEU = .09;                                       // l'air entre deux touches, en part d'une touche
  const rect = (x, y, l, h, r) => {
    const s = new THREE.Shape(); s.moveTo(x + r, y); s.lineTo(x + l - r, y); s.quadraticCurveTo(x + l, y, x + l, y + r); s.lineTo(x + l, y + h - r); s.quadraticCurveTo(x + l, y + h, x + l - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
  };
  /** Chaque touche : ce qui y est écrit, sa place (coin haut gauche) et sa taille, en parts d'une touche ; une rangée vaut 1 de haut. */
  function plan() {
    const t = [];
    RANGS.forEach((rang, r) => { let x = 0; rang.forEach(([mot, l]) => { t.push({ mot, x, y: r, l, h: 1 }); x += l; }); });
    const entree = t.find(k => k.mot === '↩'); entree.y -= JEU * 1.5; entree.h += JEU * 1.5;            // la touche Entrée descend d'une rangée à l'autre, sans trou
    const x = UNITES - 3; t.push({ mot: '◀', x, y: 5.5, l: 1, h: .5 }, { mot: '▲', x: x + 1, y: 5, l: 1, h: .5 }, { mot: '▼', x: x + 1, y: 5.5, l: 1, h: .5 }, { mot: '▶', x: x + 2, y: 5.5, l: 1, h: .5 });
    return t;
  }
  function lettres(touches, large, haut) {
    const c = document.createElement('canvas'), p = c.getContext('2d'); c.width = 2048; c.height = Math.round(2048 * haut / large);
    const u = c.width / UNITES, v = c.height / 6; p.fillStyle = '#eef0f3'; p.textAlign = 'center'; p.textBaseline = 'middle';
    const ecrire = (mot, x, y, corps) => { p.font = `500 ${corps}px -apple-system,"Helvetica Neue",Inter,Arial,sans-serif`; p.fillText(mot, x, y); };
    for (const { mot, x, y, l, h } of touches) {
      const cx = (x + l / 2) * u, cy = (y + h / 2) * v, [bas, dessus] = mot.split('|');
      if (dessus) { ecrire(dessus, cx, cy - v * .18, v * .25); ecrire(bas, cx, cy + v * .18, v * .25); }
      else if (/^F\d/.test(mot)) ecrire(mot, cx, cy + v * .2, v * .17);
      else if (mot.length > 1) ecrire(mot, cx, cy + v * .2, v * .2);
      else ecrire(mot, cx, cy, v * (/[◀▲▼▶]/.test(mot) ? .18 : .34));
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t;
  }
  function pieces(large, haut, epais) {
    const u = large / UNITES, v = haut / 6, b = .004, touches = plan();
    const formes = touches.map(({ x, y, l, h }) => { const j = JEU * u / 2 + b, jv = h < 1 ? j * .5 : j; return rect(x * u - large / 2 + j, haut / 2 - (y + h) * v + jv, l * u - 2 * j, h * v - 2 * jv, .014); });
    const g = new THREE.ExtrudeGeometry(formes, { depth: epais - b, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 4 });
    return { touches: g.translate(0, 0, -epais).rotateX(-Math.PI / 2), lettres: lettres(touches, large, haut) };
  }
  return { pieces };
})();
