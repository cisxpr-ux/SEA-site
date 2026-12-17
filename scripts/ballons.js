// Les ballons en aluminium, ceux des anniversaires : deux feuilles soudées au bord, gonflées. On donne une forme, il rend une géométrie : un coussin bien tendu au milieu,
// des plis serrés qui partent de la soudure, et la bordure plate et arrondie tout autour. Rien n'est sculpté à la main : tout se calcule le long du contour.
//   BALLON.lettre(trace, r)     un trait épais : des courbes de Bézier mises bout à bout, aux bouts ronds (le S de SEA)
//   BALLON.etoile(r, creux, n)  une étoile aux pointes douces ; BALLON.rond(r) un disque ; BALLON.coeur(r)
//   BALLON.gonfler(forme, { epaisseur, bord, plis })   la géométrie ; forme : des paires [milieu, bord] qui font le tour
//   BALLON.metal(teinte)        la feuille d'aluminium
//   BALLON.studio(rendu, tons)  la lumière à refléter : un ciel en dégradé et des fenêtres de lumière, car un métal n'est beau que par ce qu'il reflète
//   BALLON.ruban(de, a, mou)    le fil qui pend ; chaque forme dit d'où il part (forme.bas, le point le plus bas de son bord)
// Il lui faut three.js (THREE).
const BALLON = (() => {
  'use strict';
  const hasard = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  // Un bruit doux qui boucle sur « tour » pas : les plis se rejoignent au bout du contour
  const bruit = (x, tour, g) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f), a = hasard((i % tour) + g * 57), b = hasard(((i + 1) % tour) + g * 57); return a + (b - a) * k; };

  function lettre(trace, r) {
    const chemin = new THREE.CurvePath(); let d = new THREE.Vector3(trace[0][0], -trace[0][1]);
    for (const [ax, ay, bx, by, cx, cy] of trace.slice(1)) { const fin = new THREE.Vector3(cx, -cy); chemin.add(new THREE.CubicBezierCurve3(d, new THREE.Vector3(ax, -ay), new THREE.Vector3(bx, -by), fin)); d = fin; }
    const boite = new THREE.Box3().setFromPoints(chemin.getPoints(80)), centre = boite.getCenter(new THREE.Vector3()), N = Math.round(chemin.getLength() / .05);
    const pts = chemin.getSpacedPoints(N).map(p => [p.x - centre.x, p.y - centre.y]), T = pts.map((_, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
    const forme = [], pose = (p, a) => forme.push([p, [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r]]), CAP = Math.round(Math.PI * r / .05);
    const angle = i => Math.atan2(T[i][1], T[i][0]) + Math.PI / 2;
    for (let i = 0; i < N; i++) pose(pts[i], angle(i));
    for (let i = 0; i < CAP; i++) pose(pts[N], angle(N) - Math.PI * i / CAP);
    for (let i = N; i > 0; i--) pose(pts[i], angle(i) - Math.PI);
    for (let i = 0; i < CAP; i++) pose(pts[0], angle(0) - Math.PI - Math.PI * i / CAP);
    return { forme, bas: forme.map(([, b]) => b).reduce((m, p) => p[1] < m[1] ? p : m) };
  }
  const autour = (n, r) => Array.from({ length: n }, (_, i) => { const a = Math.PI / 2 - i / n * 2 * Math.PI; return [Math.cos(a) * r(a), Math.sin(a) * r(a)]; });
  // Un contour quelconque : on arrondit ses angles, on le redécoupe en pas égaux, et chaque point se gonfle vers le centre
  function douce(points, tours = 4) {
    for (let k = 0; k < tours; k++) points = points.flatMap((p, i) => { const q = points[(i + 1) % points.length]; return [[p[0] * .75 + q[0] * .25, p[1] * .75 + q[1] * .25], [p[0] * .25 + q[0] * .75, p[1] * .25 + q[1] * .75]]; });
    const c = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y)), true), n = Math.round(c.getLength() / .05);
    return { forme: c.getSpacedPoints(n).slice(0, n).map(p => [[p.x * .02, p.y * .02], [p.x, p.y]]), bas: points.reduce((m, p) => p[1] < m[1] ? p : m) };
  }
  const etoile = (r, creux = .56, n = 5) => douce(Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI / 2 - i * Math.PI / n, k = i % 2 ? r * creux : r; return [Math.cos(a) * k, Math.sin(a) * k]; }));
  const rond = r => douce(autour(64, () => r), 1);
  const coeur = r => douce(autour(90, () => 1).map((_, i) => { const t = -i / 90 * 2 * Math.PI; return [r * Math.sin(t) ** 3 * -1, r * (.8125 * Math.cos(t) - .3125 * Math.cos(2 * t) - .125 * Math.cos(3 * t) - .0625 * Math.cos(4 * t) + .12)]; }), 1);

  function gonfler({ forme }, { epaisseur = 1.2, bord = .2, plis = 1, pas = .62 } = {}) {
    const N = forme.length, M = 30, B = 5, lignes = M + B, pos = [], index = [], bouge = (u, i) => Math.hypot(forme[(u + i) % N][1][0] - forme[u][1][0], forme[(u + i) % N][1][1] - forme[u][1][1]);
    // La place le long du bord, en longueur : un pli tous les « pas » ; au creux d'une courbe la feuille est de trop, elle plisse davantage
    const s = [0]; for (let u = 0; u < N; u++) s.push(s[u] + bouge(u, 1)); const tour = Math.max(6, Math.round(s[N] / pas));
    const creux = forme.map(([m, b], u) => { const [m2, b2] = forme[(u + 3) % N], a = Math.hypot(b2[0] - b[0], b2[1] - b[1]), c = Math.hypot(m2[0] - m[0], m2[1] - m[1]); return Math.max(0, Math.min(1, (c - a) / (c + .02))); });
    const doux = creux.map((_, u) => { let t = 0; for (let k = -14; k <= 14; k++) t += creux[(u + k + N) % N]; return t / 29; });
    for (const face of [1, -1]) {
      const base = pos.length / 3;
      for (let u = 0; u < N; u++) {
        const [m, b] = forme[u], dx = b[0] - m[0], dy = b[1] - m[1], l = Math.hypot(dx, dy), q = s[u] / s[N] * tour, g = face + 3;
        const phase = q + (bruit(q * 2, tour * 2, g) - .5) * .7, dent = 1 - Math.abs(Math.sin(phase * Math.PI)), force = (.35 + .95 * bruit(q, tour, g + 9)) * (.75 + 1.6 * doux[u]);
        const long = .22 + .3 * bruit(q, tour, g + 4);                                                    // jusqu'où le pli remonte vers le milieu
        for (let j = 0; j <= lignes; j++) {
          const v = j <= M ? Math.sin(j / M * Math.PI / 2) : 1, hors = j <= M ? 0 : (j - M) / B;            // serré près de la soudure, là où tout se passe
          let z = epaisseur * Math.pow(1 - Math.pow(v, 2.3), .56);
          const pli = j <= M ? Math.max(0, 1 - (1 - v) / long) : 1, creuse = pli * pli * (3 - 2 * pli);
          z -= plis * .17 * epaisseur * force * Math.pow(dent, 2.2) * creuse * Math.min(1, z * 2.4 / epaisseur);
          const r = v + hors * bord / l, onde = Math.sin((q + (bruit(q * 2, tour * 2, 2) - .5) * .7) * Math.PI * 2) * .03 * plis * (hors ? .35 : creuse * .35 + creuse * (1 - v) * 4);
          // Les deux feuilles ondulent ensemble : soudées, elles ne se croisent pas
          z += hors ? .03 * Math.sqrt(1 - hors * hors) : .03; pos.push(m[0] + dx * r, m[1] + dy * r, face * z + onde);
        }
      }
      const L = lignes + 1; for (let u = 0; u < N; u++) for (let j = 0; j < lignes; j++) { const a = base + u * L + j, b = base + ((u + 1) % N) * L + j; face > 0 ? index.push(a, a + 1, b, b, a + 1, b + 1) : index.push(a, b, a + 1, b, b + 1, a + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals(); return g;
  }

  const metal = teinte => new THREE.MeshPhysicalMaterial({ color: teinte, metalness: 1, roughness: .13, clearcoat: .6, clearcoatRoughness: .08, envMapIntensity: 1.25, side: THREE.DoubleSide });

  function studio(rendu, { haut = '#ffffff', milieu = '#e6ecec', bas = '#35464b', chaud = '#ffcfae' } = {}) {
    const scene = new THREE.Scene(), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 8; c.height = 256;
    const d = x.createLinearGradient(0, 0, 0, 256); [[0, haut], [.42, milieu], [.56, milieu], [.64, bas], [1, bas]].forEach(([k, t]) => d.addColorStop(k, t)); x.fillStyle = d; x.fillRect(0, 0, 8, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.add(new THREE.Mesh(new THREE.SphereGeometry(40, 48, 32), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide })));
    for (const [px, py, pz, l, h, ton, f] of [[-16, 14, 14, 9, 16, '#ffffff', 9], [17, 8, 12, 4, 20, '#ffffff', 7], [0, 24, 2, 22, 7, '#ffffff', 6], [-20, -3, -8, 5, 18, chaud, 4], [20, -6, -10, 8, 12, chaud, 3], [4, -18, 14, 16, 3, milieu, 3]]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(ton).multiplyScalar(f), side: THREE.DoubleSide, toneMapped: false })); p.position.set(px, py, pz); p.lookAt(0, 0, 0); scene.add(p);
    }
    const pmrem = new THREE.PMREMGenerator(rendu), carte = pmrem.fromScene(scene, .015).texture; pmrem.dispose(); return carte;
  }

  const ruban = ([x, y, z], [a, b, c], mou = .5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => { const k = i / 8, o = Math.sin(k * Math.PI) * mou; return new THREE.Vector3(x + (a - x) * k + Math.sin(k * 7) * o * .35, y + (b - y) * k, z + (c - z) * k + Math.cos(k * 5) * o * .3); })), 70, .036, 8);
  return { lettre, etoile, rond, coeur, gonfler, metal, studio, ruban };
})();
