// Un ordinateur portable, modelé ici d'après les mesures d'un vrai (le premier modèle de SEA, pmndrs, MIT, outils/sites/pieces/realisations/images) : deux plaques d'aluminium sablé, une encoche pour le pouce,
// un clavier noir au fond de son creux, un grand pavé, deux grilles de haut-parleurs, une vitre noire qui descend droit jusque dans la charnière, et l'îlot d'Ory à la place de l'encoche ; ni logo, ni marque.
// La charnière est celle d'un vrai : une encoche à l'arrière du socle, une barrette noire dedans, et le capot accroché derrière elle. Ouvert, son bas descend derrière le clavier ; fermé, il se pose à plat.
// Il lui faut three.js (THREE, socle des sites), le clavier et l'îlot. Dans une pièce : "moteurs": ["3DWEB/moteurs/clavier.js", "3DWEB/moteurs/ilot.js", "3DWEB/moteurs/ordinateur.js"], puis
//   ORDINATEUR.eclairer(scene, rendu);                      le studio : ses panneaux se reflètent dans le métal et la vitre, une lampe fait les ombres ; rend la lampe
//   const pieces = ORDINATEUR.pieces('vague');              ses formes, faites une fois par silhouette : ronde, vague (les bords libres ondulent), ticket (coins creusés), pans (coins coupés), galet (coins très ronds). Ouvert, l'ordinateur garde la ronde : les autres sont pour un ordinateur fermé, vu de dessus
//   const o = ORDINATEUR.creer('#f2d04b', pieces, stickers, cartes);   stickers : une planche transparente collée au dos du capot ; cartes : ce que montre son îlot ouvert (ilot.js), l'accueil d'Ory sans elles ; scene.add(o.tout) ; o.verre.map = une texture
//   o.angle = 106 ; o.basculer() ; à chaque image : o.vivre(dt)     l'angle du capot ouvert, en degrés ; fermer ou rouvrir, avec un ressort qu'on peut interrompre ; vivre dit s'il bouge encore
//   o.calme = true ; o.effacer(k)                            l'îlot reste fermé (mouvement réduit) ; effacer l'îlot et les reflets, de 0 à 1, quand on entre dans l'écran
// Qui s'en sert : outils/sites/pieces/tour, outils/sites/cartes.mjs ; telephone.js prend ses plaques et ses faces.
// À vérifier (REGLES-SITE.md, « Ordinateurs ouverts »)
const ORDINATEUR = (() => {
  'use strict';
  const L = 3.2, P = 2.2, EP = .086, H = 2.18, EC = .046, RATIO = 1.54, METAL = .036, NOIR = .036;   // largeur, profondeur et épaisseur du socle, hauteur et épaisseur du capot ; l'image de l'écran (largeur sur hauteur) ; autour d'elle, un filet noir, puis un fil de métal. En bas, pas de métal : la vitre entre dans la charnière
  const EL = L - 2 * (METAL + NOIR), EH = EL / RATIO, ROND = .13, VIF = .022, B = .009;                // les coins libres, les coins de la charnière, le biseau
  const AXE = { y: EP / 2 + EC / 2 - .057, z: -P / 2 + .03 }, RECUL = .06, BAS = -.03;    // l'axe, dans l'encoche ; le capot est derrière lui de RECUL, et descend sous lui de BAS
  const VERRE = EC / 2 + .002, ENCOCHE = [2.5, .07];                                   // l'écran, devant le milieu du capot ; l'encoche, large et profonde
  const DESSUS = EP - .024, CREUX = { l: 2.52, h: 1.01, z: -.355, fond: .034 }, PAVE = { l: 1.42, h: .85, z: .62 }, POUCE = [.46, .03];   // l'épaisseur de la plaque du dessus ; le creux du clavier, le pavé, la place du pouce
  const ECRAN = { y: AXE.y + BAS + H - METAL - NOIR - EH / 2, z: AXE.z - RECUL + VERRE };         // le milieu de l'écran, capot droit (angle 90)
  const ILOT_L = 1.02, ILOT_H = ILOT_L * ILOT.H / ILOT.L, OUVRE = .7, FERME = 4.6;                 // l'îlot, collé au haut de l'image ; il s'ouvre et se referme, en secondes après l'ouverture du capot
  const lerp = (a, b, e) => a + (b - a) * e;
  // Une silhouette, en points. Son bord de charnière est en haut, droit, aux coins de rayon v ; les trois autres prennent la forme, aux coins de rayon r. encoche : un creux au milieu du bord de charnière ; pouce : un creux doux au milieu du bord d'en face ; envers : charnière en bas
  const contour = (l, h, r, forme = 'ronde', { encoche, pouce, envers, v = r } = {}) => {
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
    arc(-x + v, y - v, v, Q, 2 * Q);
    if (forme === 'vague') pas(48, t => [-x + houle(t, 3), lerp(y - v, -y + c, t)]);
    coin(-1);
    if (forme === 'vague') pas(72, t => [lerp(-x + c, x - c, t), -y + houle(t, 5)]);
    if (pouce && forme === 'ronde') pas(40, t => { const e = Math.min(1, Math.min(t, 1 - t) / .16); return [lerp(-pouce[0] / 2, pouce[0] / 2, t), -y + pouce[1] * e * e * (3 - 2 * e)]; });
    coin(1);
    if (forme === 'vague') pas(48, t => [x - houle(t, 3), lerp(-y + c, y - v, t)]);
    arc(x - v, y - v, v, 0, Q);
    if (encoche) { const [large, creux] = encoche, e = large / 2; p.push([e + .02, y], [e, y - .02], [e, y - creux], [-e, y - creux], [-e, y - .02], [-e - .02, y]); }
    const points = p.filter(([a, b], i) => !i || Math.hypot(a - p[i - 1][0], b - p[i - 1][1]) > 1e-4);
    return new THREE.Shape((envers ? points.map(([a, b]) => [a, -b]).reverse() : points).map(([a, b]) => new THREE.Vector2(a, b)));
  };
  // Une plaque au bord biseauté. trous : des creux qui la percent, [largeur, hauteur, coin, hauteur de leur milieu]
  const plaque = (l, h, r, e, b, forme, { trous = [], ...options } = {}) => {
    const s = contour(l - 2 * b, h - 2 * b, r, forme, options);
    for (const [tl, th, tr, ty] of trous) s.holes.push(new THREE.Path(contour(tl + 2 * b, th + 2 * b, tr).getPoints().map(p => new THREE.Vector2(p.x, p.y + ty)).reverse()));
    const g = new THREE.ExtrudeGeometry(s, { depth: e - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 5 });
    return g.translate(0, 0, -e / 2 + b);
  };
  // Une face plate aux coins ronds, son image étalée dessus
  const face = (l, h, r, forme, options) => {
    const g = new THREE.ShapeGeometry(contour(l, h, r, forme, options)), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / l + .5, p.getY(i) / h + .5);
    return g;
  };
  const toile = (l, h, dessin) => { const c = document.createElement('canvas'); c.width = l; c.height = h; dessin(c.getContext('2d'), l, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 16; return t; };
  // Le sablé de l'aluminium : un grain d'un pixel, répété ; de loin il se fond, de près il accroche la lumière
  const sable = () => {
    const t = toile(256, 256, (p, l, h) => { const d = p.createImageData(l, h); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = 168 + Math.random() * 87; d.data[i + 3] = 255; } p.putImageData(d, 0, 0); });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.6, 1.6); return t;
  };
  // Une grille de haut-parleur : de petits trous ronds, en quinconce
  const grille = () => toile(176, 1536, (p, l, h) => { p.fillStyle = '#08090b'; for (let r = 0, y = 8; y < h - 6; y += 14, r++) for (let x = r % 2 ? 16 : 8; x < l - 4; x += 16) { p.beginPath(); p.arc(x, y, 4.1, 0, 7); p.fill(); } });
  // L'ombre de contact sous le socle : franche au bord, vite perdue
  const ombre = () => toile(512, 384, (p, l, h) => { for (const [flou, force, marge] of [[21, .5, 68], [7, .55, 68]]) { p.filter = `blur(${flou}px)`; p.fillStyle = `rgba(8,9,16,${force})`; p.beginPath(); p.roundRect(marge, marge, l - 2 * marge, h - 2 * marge, 18); p.fill(); } });

  /** Le studio d'un photographe : une salle grise, un grand panneau blanc au-dessus, un à gauche, une bande à droite, deux plus doux devant et derrière, une lampe chaude au fond ; et la lampe qui fait les ombres. */
  function eclairer(scene, rendu, { force = 1 } = {}) {
    const salle = new THREE.Scene(), boite = new THREE.BoxGeometry(1, 1, 1), lueur = (c, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
    const mur = new THREE.Mesh(boite, new THREE.MeshBasicMaterial({ color: '#a0a2a8', side: THREE.BackSide })); mur.scale.set(22, 14, 22); mur.position.y = 2; salle.add(mur);
    const panneau = (c, k, [x, y, z], [l, h]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), lueur(c, k)); m.material.side = THREE.DoubleSide; m.position.set(x, y, z); m.lookAt(0, 0, 0); salle.add(m); };
    panneau('#ffffff', 5.5, [-1, 8, 1.5], [9, 6]); panneau('#f4f7ff', 4.2, [-9, 3.2, 3], [5, 7]); panneau('#ffffff', 3, [9.4, 2.4, 1], [1.6, 8]); panneau('#ffffff', 3.4, [-3, 5.4, -9.5], [8, 3.4]); panneau('#ffe2c2', 3, [6, 3, -8.5], [2, 3]); panneau('#ffffff', 1.5, [0, 3, 10], [12, 4]);
    const sol = new THREE.Mesh(boite, lueur('#63666e', 1)); sol.scale.set(22, .1, 22); sol.position.y = -4.6; salle.add(sol);
    const pmrem = new THREE.PMREMGenerator(rendu); scene.environment = pmrem.fromScene(salle, .015).texture; scene.environmentIntensity = .62 * force; pmrem.dispose();
    rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFSoftShadowMap;
    const lampe = new THREE.DirectionalLight('#fff8ef', 1.5 * force); lampe.position.set(-4, 8, 6.5); lampe.castShadow = true; lampe.shadow.mapSize.set(2048, 2048); lampe.shadow.radius = 6; lampe.shadow.bias = -.0004; lampe.shadow.normalBias = .006;
    Object.assign(lampe.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 24 }); scene.add(lampe); return lampe;
  }

  /** Un ordinateur à cette teinte : { tout, tourne, charniere, coque, verre, ecran, sol, angle, clos, basculer, vivre, effacer }. coque : son aluminium ; verre.map : l'image de l'écran ; clos : 0 ouvert, 1 fermé ; sol : son ombre de contact. */
  function creer(teinte, commun, stickers, cartes) {
    const coque = new THREE.MeshStandardMaterial({ color: teinte, roughness: .42, metalness: .88, roughnessMap: commun.sable, bumpMap: commun.sable, bumpScale: .12 });
    const lisse = new THREE.MeshStandardMaterial({ color: teinte, roughness: .3, metalness: .85 });
    const tout = new THREE.Group(), tourne = new THREE.Group(), charniere = new THREE.Group();
    const poser = (g, matiere, y, z = 0, x = 0) => { const m = new THREE.Mesh(g, matiere); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; tourne.add(m); return m; };
    poser(commun.base, coque, (EP - DESSUS) / 2).castShadow = true; poser(commun.dessous, coque, -DESSUS / 2).castShadow = true;
    const h = EP / 2; poser(commun.fond, commun.suie, h - CREUX.fond, CREUX.z);
    const touches = new THREE.Mesh(commun.touches, commun.touche); touches.position.set(0, h, CREUX.z); touches.receiveShadow = true; tourne.add(touches);
    poser(commun.lettres, commun.encre, h + .0012, CREUX.z);
    poser(commun.joint, commun.suie, h + .0006, PAVE.z); poser(commun.pave, lisse, h + .0012, PAVE.z);
    for (const x of [-1, 1]) poser(commun.grille, commun.trous, h + .0008, CREUX.z, x * (CREUX.l / 2 + (L - CREUX.l) / 4));
    const sol = poser(commun.sol, commun.ombre.clone(), -h - .004); sol.receiveShadow = false; sol.renderOrder = -1;
    charniere.position.set(0, AXE.y, AXE.z);
    const barrette = new THREE.Mesh(commun.barrette, commun.charbon); barrette.rotation.z = Math.PI / 2; charniere.add(barrette);
    const accrocher = (g, matiere, y, z) => { const m = new THREE.Mesh(g, matiere); m.position.set(0, y, z - RECUL); charniere.add(m); return m; };
    const capot = accrocher(commun.capot, coque, BAS + H / 2, 0); capot.castShadow = capot.receiveShadow = true;
    if (stickers) accrocher(commun.dos, new THREE.MeshStandardMaterial({ map: stickers, transparent: true, roughness: .5 }), BAS + H / 2, -EC / 2 - .002).rotation.y = Math.PI;
    const VITRE = BAS + (H - METAL) / 2; accrocher(commun.bord, commun.noir, VITRE, EC / 2 + .001);
    const verre = new THREE.MeshBasicMaterial({ map: null, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });   // toujours devant le filet noir, sans trembler
    const ecran = accrocher(commun.ecran, verre, ECRAN.y - AXE.y, VERRE);
    // L'îlot : sa petite toile, redessinée seulement quand il bouge
    const ilot = ILOT.creer(cartes, () => { carte.needsUpdate = true; }), carte = new THREE.CanvasTexture(ilot.toile); carte.colorSpace = THREE.SRGBColorSpace; carte.anisotropy = 16;
    const peau = new THREE.MeshBasicMaterial({ map: carte, transparent: true, toneMapped: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    accrocher(commun.ilot, peau, ECRAN.y - AXE.y + EH / 2 - ILOT_H / 2 + .002, VERRE + .001).renderOrder = 1;
    // La vitre : noire, elle n'a que ses reflets, ceux du studio, ajoutés à l'image ; ils glissent quand l'ordinateur tourne
    const vitre = new THREE.MeshStandardMaterial({ color: '#000', roughness: .12, metalness: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    accrocher(commun.bord, vitre, VITRE, VERRE + .002).renderOrder = 2;
    tourne.add(charniere); tout.add(tourne);
    const o = { tout, tourne, charniere, coque, verre, ecran, sol, angle: 106, clos: 0, vers: 0, elan: 0, calme: false, basculer, vivre, effacer };
    let depuis = 0, k = 0, vite = 0;                                                                     // l'îlot : depuis quand le capot est ouvert, son ouverture et son élan
    function basculer(fermer = !o.vers) { o.vers = fermer ? 1 : 0; }
    function effacer(e) { peau.opacity = vitre.opacity = 1 - e; }
    // Un ressort, par petits pas : le geste garde son élan quand on l'interrompt
    const pas = (dt, f) => { for (let t = Math.min(dt, .05); t > 0; t -= 1 / 240) f(Math.min(t, 1 / 240)); };
    // Le capot, presque sans rebond ; l'écran s'éteint juste avant qu'il se pose. Puis l'îlot, qui dépasse un peu avant de se caler
    function vivre(dt) {
      pas(dt, p => { o.elan += (46 * (o.vers - o.clos) - 12.6 * o.elan) * p; o.clos += o.elan * p; });
      if (Math.abs(o.vers - o.clos) < .0005 && Math.abs(o.elan) < .004) { o.clos = o.vers; o.elan = 0; }
      const clos = Math.max(0, Math.min(1, o.clos)), angle = lerp(o.angle, 0, clos); charniere.rotation.x = (90 - angle) * Math.PI / 180;
      const eteint = 1 - Math.max(0, Math.min(1, (clos - .6) / .3)); verre.color.setScalar(eteint); peau.color.setScalar(eteint);
      depuis = angle > 88 && !o.calme ? depuis + dt : 0;
      const cible = depuis > OUVRE && depuis < FERME ? 1 : 0, dormait = k === cible && !vite;
      if (!dormait) {
        pas(dt, p => { vite += (150 * (cible - k) - 17 * vite) * p; k += vite * p; });
        if (Math.abs(cible - k) < .001 && Math.abs(vite) < .01) { k = cible; vite = 0; }
        ilot.dessiner(k); carte.needsUpdate = true;
      }
      return o.clos !== o.vers || !dormait || (depuis > 0 && depuis < FERME);
    }
    vivre(0); return o;
  }

  /** Les pièces d'une silhouette, communes à tous les ordinateurs d'une scène qui la portent. Les coins de la charnière sont droits ouverts ; une silhouette fermée les a ronds, et son biseau plus large, pour qu'on lise son relief de dessus. */
  function pieces(forme = 'ronde') {
    const [v, b] = forme === 'ronde' ? [VIF, B] : [ROND, .02], capot = { envers: true, v }, { touches, lettres } = CLAVIER.pieces(CREUX.l - .02, CREUX.h - .02, CREUX.fond - .004);
    const image = (map, options) => new THREE.MeshStandardMaterial({ map, transparent: true, roughness: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, ...options });
    return {
      base: plaque(L, P, ROND, DESSUS, b, forme, { encoche: ENCOCHE, pouce: POUCE, v, trous: [[CREUX.l, CREUX.h, .04, -CREUX.z]] }), dessous: plaque(L - .016, P - .016, ROND - .008, EP - DESSUS, Math.min(b, .011), forme, { encoche: ENCOCHE, v }),
      fond: new THREE.PlaneGeometry(CREUX.l + .04, CREUX.h + .04), touches, lettres: new THREE.PlaneGeometry(CREUX.l - .02, CREUX.h - .02), joint: face(PAVE.l + .008, PAVE.h + .008, .044), pave: face(PAVE.l, PAVE.h, .04), grille: new THREE.PlaneGeometry(.11, .96), sol: new THREE.PlaneGeometry(L * 1.35, P * 1.52),
      capot: plaque(L, H, ROND, EC, b, forme, capot), dos: new THREE.PlaneGeometry(L, H), barrette: new THREE.CylinderGeometry(.032, .032, ENCOCHE[0] - .04, 20), bord: face(L - 2 * METAL, H - METAL, ROND - METAL, forme, { envers: true, v: .004 }), ecran: face(EL, EH, ROND - METAL - NOIR, 'ronde', { envers: true, v: .004 }), ilot: new THREE.PlaneGeometry(ILOT_L, ILOT_H),
      sable: sable(), noir: new THREE.MeshBasicMaterial({ color: '#050506', toneMapped: false }), suie: new THREE.MeshStandardMaterial({ color: '#08090a', roughness: .85 }), charbon: new THREE.MeshStandardMaterial({ color: '#101114', roughness: .5, metalness: .3 }), touche: new THREE.MeshStandardMaterial({ color: '#17181b', roughness: .58 }),
      encre: image(lettres), trous: image(grille()), ombre: new THREE.MeshBasicMaterial({ map: ombre(), transparent: true, depthWrite: false, toneMapped: false }),
    };
  }
  return { L, P, EL, EH, RATIO, ECRAN, plaque, face, eclairer, pieces, creer };
})();
