// Un ordinateur portable, modelé ici comme un vrai : deux plaques d'aluminium mat, fines, aux coins ronds, un clavier blanc, un pavé, un écran au cadre noir ; ni logo, ni marque.
// La charnière est celle d'un vrai : une encoche à l'arrière du socle, une barrette noire dedans, et le capot accroché derrière elle. Ouvert, son bas descend derrière le clavier ; fermé, il se pose à plat. On y met la
// teinte et la page qu'on veut. Il lui faut three.js (THREE, socle des sites). Dans une pièce : "moteurs": ["3DWEB/moteurs/ordinateur.js"], puis
//   const pieces = ORDINATEUR.pieces('vague');              ses formes, faites une fois par silhouette : ronde, vague (les bords libres ondulent), ticket (coins creusés), pans (coins coupés), galet (coins très ronds). Ouvert, l'ordinateur garde la ronde : les autres sont pour un ordinateur fermé, vu de dessus
//   const o = ORDINATEUR.creer('#f2d04b', pieces, stickers);   stickers : une planche transparente collée au dos du capot ; scene.add(o.tout) ; o.verre.map = une texture
//   o.angle = 106 ; o.basculer() ; à chaque image : o.vivre(dt)     l'angle du capot ouvert, en degrés ; fermer ou rouvrir, avec un ressort qu'on peut interrompre ; vivre dit s'il bouge encore
// Qui s'en sert : outils/sites/pieces/tour, outils/sites/cartes.mjs.
const ORDINATEUR = (() => {
  'use strict';
  const L = 3.2, P = 2.2, EP = .088, H = 2.17, EC = .055, RATIO = 1.54, METAL = .058, NOIR = .042;   // largeur, profondeur et épaisseur du socle, hauteur et épaisseur du capot ; l'image de l'écran (largeur sur hauteur) ; autour d'elle, un filet noir, puis le bord de métal, franc, comme sur un MacBook Pro
  const EL = L - 2 * (METAL + NOIR), EH = EL / RATIO;
  const AXE = { y: EP / 2 + EC / 2 - .06, z: -P / 2 + .03 }, RECUL = .06, BAS = -.03;    // l'axe, dans l'encoche ; le capot est derrière lui de RECUL, et descend sous lui de BAS
  const VERRE = EC / 2 + .003, ENCOCHE = [2.5, .07];                                   // l'écran, devant le milieu du capot ; l'encoche, large et profonde
  const ECRAN = { y: AXE.y + BAS + H - METAL - NOIR - EH / 2, z: AXE.z - RECUL + VERRE };         // le milieu de l'écran, capot droit (angle 90)
  const lerp = (a, b, e) => a + (b - a) * e;
  // Une silhouette, en points. Son bord de charnière est en haut, droit, aux coins ronds (r) ; les trois autres prennent la forme. encoche : un creux au milieu du bord de charnière ; envers : charnière en bas
  const contour = (l, h, r, forme = 'ronde', { encoche, envers } = {}) => {
    const x = l / 2, y = h / 2, p = [], Q = Math.PI / 2, pas = (n, f) => { for (let i = 0; i <= n; i++) p.push(f(i / n)); };
    const arc = (cx, cy, rayon, de, a) => pas(14, t => { const g = de + (a - de) * t; return [cx + Math.cos(g) * rayon, cy + Math.sin(g) * rayon]; });
    const houle = (t, n) => forme === 'vague' ? .042 * (1 - Math.cos(t * Math.PI * 2 * n)) / 2 : 0;                       // ce que la vague creuse vers l'intérieur
    const c = { ronde: r, vague: r * 1.2, ticket: .17, pans: .25, galet: .42 }[forme];                                     // la taille des deux coins libres
    const coin = cote => {                                                                                                  // le coin libre, de son bord d'arrivée à son bord de départ ; cote : -1 à gauche, 1 à droite
      const cx = cote * (x - c), cy = -y + c;
      if (forme === 'ticket') return arc(cote * x, -y, c, cote < 0 ? Q : 2 * Q, cote < 0 ? 0 : Q);
      if (forme === 'pans') return cote < 0 ? p.push([-x, -y + c], [-x + c, -y]) : p.push([x - c, -y], [x, -y + c]);
      return arc(cx, cy, c, cote < 0 ? 2 * Q : 3 * Q, cote < 0 ? 3 * Q : 4 * Q);
    };
    arc(-x + r, y - r, r, Q, 2 * Q);
    if (forme === 'vague') pas(48, t => [-x + houle(t, 3), lerp(y - r, -y + c, t)]);
    coin(-1);
    if (forme === 'vague') pas(72, t => [lerp(-x + c, x - c, t), -y + houle(t, 5)]);
    coin(1);
    if (forme === 'vague') pas(48, t => [x - houle(t, 3), lerp(-y + c, y - r, t)]);
    arc(x - r, y - r, r, 0, Q);
    if (encoche) { const [large, creux] = encoche, e = large / 2; p.push([e + .02, y], [e, y - .02], [e, y - creux], [-e, y - creux], [-e, y - .02], [-e - .02, y]); }
    const points = p.filter(([a, b], i) => !i || Math.hypot(a - p[i - 1][0], b - p[i - 1][1]) > 1e-4);
    return new THREE.Shape((envers ? points.map(([a, b]) => [a, -b]).reverse() : points).map(([a, b]) => new THREE.Vector2(a, b)));
  };
  const plaque = (l, h, r, e, b, forme, options) => {
    const g = new THREE.ExtrudeGeometry(contour(l - 2 * b, h - 2 * b, r, forme, options), { depth: e - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 5 });
    return g.translate(0, 0, -e / 2 + b);
  };
  // Une face plate aux coins ronds, son image étalée dessus
  const face = (l, h, r, forme, options) => {
    const g = new THREE.ShapeGeometry(contour(l, h, r, forme, options)), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / l + .5, p.getY(i) / h + .5);
    return g;
  };
  /** Un ordinateur à cette teinte : { tout, tourne, charniere, verre, ecran, touches, angle, clos, basculer, vivre }. verre.map : l'image de l'écran ; clos : 0 ouvert, 1 fermé. */
  function creer(teinte, commun, stickers) {
    const coque = new THREE.MeshStandardMaterial({ color: teinte, roughness: .42, metalness: .55, envMapIntensity: 1.5 });
    const creux = new THREE.MeshStandardMaterial({ color: new THREE.Color(teinte).multiplyScalar(.82), roughness: .5, metalness: .4 });
    const touche = new THREE.MeshStandardMaterial({ color: new THREE.Color(teinte).lerp(new THREE.Color('#ffffff'), .86), roughness: .7 });
    const tout = new THREE.Group(), tourne = new THREE.Group(), charniere = new THREE.Group();
    const base = new THREE.Mesh(commun.base, coque); base.rotation.x = -Math.PI / 2; tourne.add(base);
    const clavier = new THREE.Mesh(commun.clavier, creux); clavier.rotation.x = -Math.PI / 2; clavier.position.set(0, EP / 2 + .002, -.36); tourne.add(clavier);
    const touches = new THREE.InstancedMesh(commun.touche, touche, commun.places.length), m = new THREE.Matrix4();
    commun.places.forEach(([x, z, l], i) => touches.setMatrixAt(i, m.makeScale(l, 1, 1).setPosition(x, EP / 2 + .008, z))); tourne.add(touches);
    const pave = new THREE.Mesh(commun.pave, creux); pave.rotation.x = -Math.PI / 2; pave.position.set(0, EP / 2 + .003, .68); tourne.add(pave);
    charniere.position.set(0, AXE.y, AXE.z);
    const barrette = new THREE.Mesh(commun.barrette, commun.charbon); barrette.rotation.z = Math.PI / 2; charniere.add(barrette);
    const capot = new THREE.Mesh(commun.capot, coque); capot.position.set(0, BAS + H / 2, -RECUL); charniere.add(capot);
    if (stickers) { const dos = new THREE.Mesh(commun.dos, new THREE.MeshStandardMaterial({ map: stickers, transparent: true, roughness: .5 })); dos.position.set(0, BAS + H / 2, -RECUL - EC / 2 - .002); dos.rotation.y = Math.PI; charniere.add(dos); }
    const bord = new THREE.Mesh(commun.bord, commun.noir); bord.position.set(0, BAS + H / 2, EC / 2 + .001 - RECUL); charniere.add(bord);
    const verre = new THREE.MeshBasicMaterial({ map: null, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });   // toujours devant le filet noir, sans trembler
    const ecran = new THREE.Mesh(commun.ecran, verre); ecran.position.set(0, ECRAN.y - AXE.y, VERRE - RECUL); charniere.add(ecran);
    tourne.add(charniere); tout.add(tourne);
    const o = { tout, tourne, charniere, verre, ecran, touches, angle: 106, clos: 0, vers: 0, elan: 0, basculer, vivre };
    function basculer(fermer = !o.vers) { o.vers = fermer ? 1 : 0; }
    // Un ressort presque sans rebond, par petits pas : le geste garde son élan quand on l'interrompt. L'écran s'éteint juste avant que le capot se pose
    function vivre(dt) {
      for (let t = Math.min(dt, .05); t > 0; t -= 1 / 240) { const p = Math.min(t, 1 / 240); o.elan += (46 * (o.vers - o.clos) - 12.6 * o.elan) * p; o.clos += o.elan * p; }
      if (Math.abs(o.vers - o.clos) < .0005 && Math.abs(o.elan) < .004) { o.clos = o.vers; o.elan = 0; }
      const clos = Math.max(0, Math.min(1, o.clos)); charniere.rotation.x = (90 - lerp(o.angle, 0, clos)) * Math.PI / 180;
      verre.color.setScalar(1 - Math.max(0, Math.min(1, (clos - .6) / .3))); return o.clos !== o.vers;
    }
    vivre(0); return o;
  }

  /** Les pièces d'une silhouette, communes à tous les ordinateurs d'une scène qui la portent. */
  function pieces(forme = 'ronde') {
    const envers = { envers: true };
    const places = []; for (let r = 0; r < 5; r++) { const n = r === 4 ? 7 : 13, l = r === 4 ? [1, 1, 1, 5.6, 1, 1, 1] : Array(n).fill(1); let x = -1.29; const un = 2.58 / l.reduce((a, b) => a + b); l.forEach(w => { places.push([x + un * w / 2, -.36 + (r - 2) * .205, (un * w - .035) / .165]); x += un * w; }); }
    return {
      base: plaque(L, P, .17, EP, .028, forme, { encoche: ENCOCHE }), capot: plaque(L, H, .17, EC, .02, forme, envers), dos: new THREE.PlaneGeometry(L, H), barrette: new THREE.CylinderGeometry(.034, .034, ENCOCHE[0] - .08, 20), bord: face(L - 2 * METAL, H - 2 * METAL, .118, forme, envers), ecran: face(EL, EH, .088), clavier: face(2.74, 1.14, .09),
      touche: new THREE.BoxGeometry(.165, .012, .16), places, pave: face(1.12, .66, .07), noir: new THREE.MeshBasicMaterial({ color: '#0c0d10', toneMapped: false }), charbon: new THREE.MeshStandardMaterial({ color: '#15161a', roughness: .55, metalness: .3 }),
    };
  }
  return { L, P, EL, EH, RATIO, ECRAN, plaque, face, pieces, creer };
})();
