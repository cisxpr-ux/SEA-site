// MONDES · les formes : tout ce qui se pose sur une planète, modelé ici à partir de volumes simples. Aucun modèle chargé, aucune image.
// Une forme est une liste de morceaux (un volume, sa couleur, sa place) fondus en un seul maillage, couleur par sommet : mille arbres coûtent un seul dessin.
//   MONDES.FLORE.pin(teintes)      → géométrie d'un arbre, pied à zéro, une unité de haut environ
//   MONDES.LIEUX.moulin(teintes)   → { corps, hauteur, rayon, vivre? } : un lieu où l'on s'arrête
//   MONDES.promeneur(teintes)      → Ory, l'étoile de nuit
const MONDES = {};
(() => {
  'use strict';
  const M = new THREE.Matrix4(), O = new THREE.Object3D(), C = new THREE.Color();
  MONDES.hasard = graine => { let s = graine % 2147483647 || 1; return () => (s = s * 16807 % 2147483647) / 2147483647; };

  // Un morceau : [volume, couleur, { x, y, z, rx, ry, rz, sx, sy, sz, s, vent, net }] ; vent : à quel point il plie, net : à facettes
  const fondre = morceaux => {
    const parts = morceaux.map(([g, teinte, o = {}]) => {
      g = g.index ? g.toNonIndexed() : g.clone();
      O.position.set(o.x || 0, o.y || 0, o.z || 0); O.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); const s = o.s || 1; O.scale.set((o.sx || 1) * s, (o.sy || 1) * s, (o.sz || 1) * s);
      O.updateMatrix(); g.applyMatrix4(M.copy(O.matrix)); if (o.net) g.computeVertexNormals();
      return { g, c: C.set(teinte).toArray(), vent: o.vent || 0 };
    });
    const n = parts.reduce((t, p) => t + p.g.attributes.position.count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), vent = new Float32Array(n);
    let i = 0;
    for (const { g, c, vent: v } of parts) {
      const k = g.attributes.position.count; pos.set(g.attributes.position.array, i * 3); nor.set(g.attributes.normal.array, i * 3);
      // Chaque volume est peint à la main : clair et chaud en haut, plus foncé et violet en bas
      let bas = 1e9, haut = -1e9; for (let j = 0; j < k; j++) { const y = pos[(i + j) * 3 + 1]; bas = Math.min(bas, y); haut = Math.max(haut, y); }
      for (let j = 0; j < k; j++) { const y = (pos[(i + j) * 3 + 1] - bas) / Math.max(haut - bas, .02), e = y * y * (3 - 2 * y); col.set([c[0] * (.74 + .36 * e), c[1] * (.64 + .44 * e), c[2] * (.82 + .2 * e)], (i + j) * 3); vent[i + j] = v * Math.max(0, pos[(i + j) * 3 + 1]); }
      i += k;
    }
    const r = new THREE.BufferGeometry();
    r.setAttribute('position', new THREE.BufferAttribute(pos, 3)); r.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    r.setAttribute('color', new THREE.BufferAttribute(col, 3)); r.setAttribute('vent', new THREE.BufferAttribute(vent, 1));
    return r;
  };
  MONDES.fondre = fondre;

  const cone = (r, h, n = 9) => new THREE.ConeGeometry(r, h, n).translate(0, h / 2, 0);
  const tube = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n).translate(0, h / 2, 0);
  const boite = (l, h, p) => new THREE.BoxGeometry(l, h, p).translate(0, h / 2, 0);
  const bloc = (l, h, p, r = .04) => new THREE.RoundedBoxGeometry(l, h, p, 2, r).translate(0, h / 2, 0);
  const bille = (r, d = 2) => new THREE.IcosahedronGeometry(r, d);
  // Une boule de feuillage : une bille bosselée, jamais deux pareilles
  const touffe = (r, graine) => {
    const g = bille(r, 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, e = 1 + .09 * Math.sin(x * 5 + graine) * Math.sin(y * 5.3 + graine * 2) + .07 * Math.sin(z * 7 + graine * 3); p.setXYZ(i, x * r * e, y * r * e * .9, z * r * e); }
    g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(p.array), 3)); g.normalizeNormals(); return g;
  };
  // Une palme ou un brin : une lame courbe, pliée en son milieu
  const lame = (long, large, tombe, crans = 6) => {
    const p = [], f = (a, b, c) => p.push(...a, ...b, ...c);
    const rang = i => { const t = i / crans, l = large * Math.sin(Math.PI * Math.min(1, .12 + t * .88)) ; const x = long * t, y = Math.sin(t * 1.9) * long * .3 - tombe * t * t; return [[x, y - l * .35, -l], [x, y, 0], [x, y - l * .35, l]]; };
    for (let i = 0; i < crans; i++) { const a = rang(i), b = rang(i + 1); f(a[0], a[1], b[0]); f(a[1], b[1], b[0]); f(a[1], a[2], b[1]); f(a[2], b[2], b[1]); }
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
  };
  const mele = (a, b, e) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), e).getHexString();

  // --- Ce qui pousse ---  t : [feuillage, feuillage clair, tronc]
  MONDES.FLORE = {
    pin: ([a, b, t]) => fondre([[tube(.05, .075, .3), t],
      ...[0, 1, 2, 3].map(i => [cone(.36 - i * .075, .42 - i * .03, 10), mele(a, b, i / 3), { y: .2 + i * .2, ry: i * 1.1, rz: (i % 2 - .5) * .06, vent: .05 }])]),
    chene: ([a, b, t]) => fondre([[tube(.05, .09, .46), t], [tube(.025, .04, .26), t, { y: .3, rz: .8 }],
      [touffe(.3, 1), a, { y: .68, vent: .06 }], [touffe(.22, 4), mele(a, b, .55), { x: .2, y: .58, z: .07, vent: .06 }], [touffe(.21, 7), mele(a, b, .35), { x: -.19, y: .62, z: -.06, vent: .06 }], [touffe(.19, 9), b, { x: .03, y: .9, z: .04, vent: .06 }]]),
    bouleau: ([a, b, t]) => fondre([[tube(.028, .045, .8), t], ...[.3, .44, .58].map((y, i) => [tube(.044, .046, .02), '#4a4038', { y, ry: i }]),
      [touffe(.2, 2), a, { y: .78, sy: 1.5, vent: .08 }], [touffe(.14, 5), b, { x: .1, y: .62, z: .05, sy: 1.3, vent: .08 }], [touffe(.13, 8), mele(a, b, .6), { x: -.09, y: .95, vent: .08 }]]),
    palmier: ([a, b, t]) => fondre([...Array.from({ length: 8 }, (_, i) => [tube(.045 - i * .002, .058 - i * .002, .125), mele(t, '#fff2d6', i % 2 * .18), { x: i * i * .0042, y: i * .115, rz: -i * .03 }]),
      ...Array.from({ length: 8 }, (_, i) => [lame(.5, .085, .3 + i % 2 * .12), i % 2 ? a : b, { x: .25, y: .93, ry: i / 8 * 6.283, vent: .06 }]), ...[0, 2.1, 4.2].map(r => [bille(.042, 1), '#8a5a33', { x: .25 + Math.cos(r) * .06, y: .89, z: Math.sin(r) * .06 }])]),
    cactus: ([a, b]) => fondre([[new THREE.CapsuleGeometry(.1, .6, 4, 10), a, { y: .38 }], [new THREE.CapsuleGeometry(.055, .2, 3, 8), mele(a, b, .4), { x: .22, y: .56 }], [new THREE.CapsuleGeometry(.05, .12, 3, 8), mele(a, b, .4), { x: .15, y: .42, rz: 1.57 }],
      [new THREE.CapsuleGeometry(.05, .14, 3, 8), mele(a, b, .7), { x: -.2, y: .44 }], [new THREE.CapsuleGeometry(.045, .09, 3, 8), mele(a, b, .7), { x: -.14, y: .34, rz: 1.57 }], [bille(.05, 1), '#ff7f9d', { y: .8 }]]),
    cristal: ([a, b]) => fondre([[0, .95, .13, 0], [.14, .6, .09, .35], [-.13, .5, .085, -.4], [.02, .42, .07, .1, .14]].map(([x, h, r, rz, z = 0], i) => [tube(0, r, h * .4, 6).translate(0, h * .6, 0), mele(a, b, i / 3), { x, z, rz: -rz, net: 1 }])
      .concat([[0, .95, .13, 0], [.14, .6, .09, .35], [-.13, .5, .085, -.4], [.02, .42, .07, .1, .14]].map(([x, h, r, rz, z = 0], i) => [tube(r, r * .75, h * .6, 6), mele(a, b, i / 4), { x, z, rz: -rz, net: 1 }]))),
    champignon: ([a, b, t]) => fondre([[tube(.05, .075, .42, 10), t], [new THREE.SphereGeometry(.27, 18, 8, 0, 6.2832, 0, 1.7), a, { y: .36, sy: .85, vent: .03 }], ...[[.1, .2], [-.12, .12], [.02, -.17], [-.04, .05], [.19, -.04]].map(([x, z], i) => [bille(.036 + i % 2 * .014, 1), b, { x, z, y: .36 + .22 * Math.sqrt(Math.max(0, 1 - (x * x + z * z) / .073)), sy: .5 }])]),
    corail: ([a, b]) => fondre(Array.from({ length: 7 }, (_, i) => { const r = i * 2.4, e = i / 7; return [new THREE.CapsuleGeometry(.038, .34 - e * .12, 3, 7).translate(0, .18, 0), mele(a, b, e), { x: Math.cos(r) * .05, z: Math.sin(r) * .05, ry: -r, rz: -.25 - e * .5 }]; })),
    rocher: ([a, b]) => fondre([[new THREE.DodecahedronGeometry(.3), a, { y: .14, sy: .8, ry: .4, net: 1 }], [new THREE.DodecahedronGeometry(.18), b, { x: .28, y: .07, z: .1, ry: 1.2, net: 1 }], [new THREE.DodecahedronGeometry(.1), a, { x: -.24, y: .04, z: .2, net: 1 }]]),
    buisson: ([a, b]) => fondre([[touffe(.2, 3), a, { y: .12, vent: .05 }], [touffe(.14, 6), b, { x: .17, y: .09, vent: .05 }], [touffe(.13, 8), mele(a, b, .5), { x: -.13, y: .08, z: .1, vent: .05 }]]),
    fleur: ([a, b, t]) => fondre([[tube(.008, .012, .24, 4), t, { vent: .2 }], ...Array.from({ length: 5 }, (_, i) => [bille(.046, 0), a, { x: Math.cos(i * 1.257) * .05, z: Math.sin(i * 1.257) * .05, y: .25, sy: .5, vent: .2 }]), [bille(.034, 0), b, { y: .265, vent: .2 }]]),
    herbe: ([a, b]) => fondre(Array.from({ length: 5 }, (_, i) => [lame(.2, .016, -.02, 2), i % 2 ? a : b, { ry: i * 1.257, rz: 1.05 + i % 3 * .12, vent: .5 }])),
  };

  // --- Les lieux --- t : { accent, mur, toit, bois, nuit } ; vivre(temps) bouge ce qui tourne
  // La matière de tout ce qu'on voit : la lumière tombe en aplats, une ombre, un ton, un éclat, un liseré au bord, comme sur un dessin animé. « ajout » complète le programme (le sol, la mer, le vent)
  const APLATS = `#include <lights_physical_pars_fragment>
void aplats(const in IncidentLight l,const in vec3 p,const in vec3 n,const in vec3 o,const in vec3 cn,const in PhysicalMaterial m,inout ReflectedLight r){float d=dot(n,l.direction);r.directDiffuse+=l.color*(smoothstep(.02,.07,d)*.62+smoothstep(.5,.55,d)*.3)*BRDF_Lambert(m.diffuseColor);r.directSpecular+=l.color*smoothstep(.0,.12,dot(n,normalize(l.direction+o))-mix(.995,1.4,m.roughness))*.16+l.color*smoothstep(.64,.7,1.-abs(dot(n,o)))*smoothstep(.1,.3,d)*.045;}
#undef RE_Direct
#define RE_Direct aplats`;
  MONDES.matiere = (o = {}, ajout) => { const m = new THREE.MeshStandardMaterial(o); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', APLATS); ajout?.(s); }; if (ajout) m.customProgramCacheKey = () => ajout.toString(); return m; };
  const maille = (g, o = {}) => { const m = new THREE.Mesh(g, MONDES.matiere({ vertexColors: true, roughness: .78, ...o })); m.castShadow = m.receiveShadow = true; return m; };
  const groupe = (...m) => { const g = new THREE.Group(); g.add(...m); return g; };
  const lumiere = (g, teinte) => new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: teinte }));
  const fenetre = (t, x, y, z, ry = 0) => { const f = lumiere(new THREE.CircleGeometry(.075, 20), t.nuit ? '#ffdc8a' : mele(t.accent, '#16202b', .72)); f.position.set(x, y, z); f.rotation.y = ry; return f; };
  MONDES.LIEUX = {
    maison: t => ({ hauteur: 1.35, rayon: .75, corps: groupe(maille(fondre([[bloc(1, .62, .8, .07), t.mur], [boite(.22, .36, .04), t.accent, { x: -.2, z: .4 }], [bille(.018, 1), '#fff', { x: -.13, y: .18, z: .43 }],
      ...[-1, 1].map(c => [bloc(.72, .07, 1, .03), t.toit, { x: c * .29, y: .74, rz: -c * .72, }]), [new THREE.CylinderGeometry(.36, .36, .76, 3).rotateX(Math.PI / 2).rotateZ(Math.PI), t.mur, { y: .74, sx: 1.25, sy: .62 }],
      [boite(.14, .42, .14), t.mur, { x: .3, y: .86, z: -.18 }], [boite(.18, .05, .18), t.toit, { x: .3, y: 1.26, z: -.18 }], [boite(1.25, .05, .28), t.bois, { z: .52 }]])), fenetre(t, .2, .36, .405), fenetre(t, .505, .36, .05, Math.PI / 2)) }),
    moulin: t => {
      const ailes = groupe(maille(fondre([[new THREE.CylinderGeometry(.07, .07, .12, 12).rotateX(Math.PI / 2), t.bois], ...[0, 1, 2, 3].flatMap(i => [[boite(.035, .86, .035), t.bois, { rz: i * 1.5708 }], [boite(.2, .58, .015), '#fffaf0', { rz: i * 1.5708, x: -Math.sin(i * 1.5708) * .24 + Math.cos(i * 1.5708) * .12, y: Math.cos(i * 1.5708) * .24 + Math.sin(i * 1.5708) * .12 }]])])));
      ailes.position.set(0, 1.28, .42);
      return { hauteur: 1.9, rayon: .7, vivre: s => { ailes.rotation.z = s * .7; }, corps: groupe(maille(fondre([[tube(.32, .5, 1.2, 14), t.mur], [tube(.36, .36, .06, 14), t.bois, { y: 1.18 }], [cone(.4, .46, 14), t.toit, { y: 1.22 }], [boite(.24, .4, .05), t.accent, { z: .47, rx: -.12 }], [tube(.52, .58, .1, 14), '#cbbfae']])), fenetre(t, 0, .78, .415), ailes) };
    },
    phare: t => {
      const feu = new THREE.Group(), rayon = new THREE.Mesh(new THREE.ConeGeometry(.42, 2.6, 20, 1, true).translate(0, -1.3, 0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff2b8', transparent: true, opacity: t.nuit ? .16 : .07, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      feu.add(rayon); feu.position.y = 1.86;
      const ampoule = lumiere(bille(.1, 2), '#fff3c4'); ampoule.position.y = 1.86;
      return { hauteur: 2.3, rayon: .6, vivre: s => { feu.rotation.y = s * .8; }, corps: groupe(maille(fondre([[tube(.5, .58, .12, 18), '#d8cfc0'], ...[0, 1, 2, 3, 4].map(i => [tube(.4 - (i + 1) * .035, .4 - i * .035, .32, 18), i % 2 ? t.accent : t.mur, { y: .12 + i * .32 }]), [tube(.33, .33, .05, 18), t.bois, { y: 1.72 }],
        ...Array.from({ length: 8 }, (_, i) => [tube(.01, .01, .2, 4), t.bois, { x: Math.cos(i * .785) * .3, z: Math.sin(i * .785) * .3, y: 1.76 }]), ...[0, 1, 2, 3].map(i => [tube(.012, .012, .26, 4), t.bois, { x: Math.cos(i * 1.57) * .15, z: Math.sin(i * 1.57) * .15, y: 1.76 }]), [cone(.24, .24, 18), t.toit, { y: 2.02 }], [boite(.2, .36, .06), t.bois, { z: .4 }]])), fenetre(t, 0, .9, .33), feu, ampoule) };
    },
    tente: t => ({ hauteur: 1.1, rayon: .85, corps: groupe(maille(fondre([[cone(.72, 1, 8), t.accent, { net: 1 }], ...[0, 2, 4, 6].map(i => [new THREE.ConeGeometry(.73, 1.01, 8, 1, true, i * .7854, .7854).translate(0, .505, 0), '#fff6e6', { net: 1 }]), [tube(.015, .015, .3, 5), t.bois, { y: .95 }], [boite(.2, .11, .012), t.toit, { x: .1, y: 1.1 }],
      [cone(.2, .44, 3), '#2a2230', { z: .56, rx: -.5, ry: 0 }], [tube(.13, .15, .16, 10), t.bois, { x: .72, z: .5 }]]))) }),
    observatoire: t => {
      const tete = groupe(maille(fondre([[new THREE.SphereGeometry(.46, 24, 12, 0, 6.2832, 0, 1.5708), t.toit], [bloc(.16, .5, .1, .03), '#241f33', { y: .16, z: .28, rx: -.75 }], [tube(.07, .09, .62, 14), t.mur, { y: .2, z: .2, rx: .78 }], [tube(.085, .085, .06, 14), t.accent, { y: .62, z: .62, rx: .78 }]]))); tete.position.y = .62;
      return { hauteur: 1.4, rayon: .75, vivre: s => { tete.rotation.y = Math.sin(s * .25) * .9; }, corps: groupe(maille(fondre([[tube(.46, .5, .6, 24), t.mur], [tube(.5, .5, .06, 24), t.bois, { y: .58 }], [tube(.62, .68, .08, 24), '#cfc6d8'], [boite(.22, .38, .06), t.accent, { z: .47 }]])), fenetre(t, .335, .34, .335, Math.PI / 4), fenetre(t, -.335, .34, .335, -Math.PI / 4), tete) };
    },
    igloo: t => ({ hauteur: .9, rayon: .8, corps: groupe(maille(fondre([[new THREE.SphereGeometry(.62, 16, 7, 0, 6.2832, 0, 1.5708), t.mur, { net: 1 }], [new THREE.CylinderGeometry(.27, .27, .42, 12, 1, false, 0, 6.2832).rotateX(Math.PI / 2), mele(t.mur, t.accent, .12), { z: .6, y: .06 }], [new THREE.CircleGeometry(.19, 20), '#22304d', { z: .815, y: .07 }], [tube(.012, .012, .5, 5), t.bois, { x: -.4, y: .45 }], [boite(.24, .13, .012), t.accent, { x: -.27, y: .8 }]]))) }),
    arche: t => ({ hauteur: 1.7, rayon: .5, corps: groupe(maille(fondre([...[-1, 1].flatMap(c => [[tube(.13, .16, 1.1, 10), t.mur, { x: c * .55 }], [tube(.2, .22, .1, 10), '#cbbfae', { x: c * .55 }], [tube(.19, .15, .1, 10), t.accent, { x: c * .55, y: 1.1 }]]), [new THREE.TorusGeometry(.55, .12, 10, 28, Math.PI), t.mur, { y: 1.2 }], [bille(.14, 2), t.accent, { y: 1.75 }]]))) }),
    coffre: t => {
      const couvercle = groupe(maille(fondre([[new THREE.CylinderGeometry(.2, .2, .62, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), t.bois, { z: .2 }], ...[-.2, .2].map(x => [new THREE.CylinderGeometry(.208, .208, .06, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), '#f2c14e', { x, z: .2 }])]))); couvercle.position.set(0, .28, -.2);
      const eclat = lumiere(bille(.15, 2), '#ffe9a3'); eclat.position.y = .24; eclat.scale.set(1.6, .5, 1);
      const r = { hauteur: 1.5, rayon: .45, ouvert: 0, corps: groupe(maille(fondre([[bloc(.62, .28, .4, .03), t.bois], ...[-.2, .2].map(x => [boite(.06, .285, .412), '#f2c14e', { x }]), [boite(.1, .12, .03), '#f2c14e', { y: .17, z: .2 }]])), couvercle, eclat) };
      r.vivre = () => { couvercle.rotation.x += (-r.ouvert * 1.5 - couvercle.rotation.x) * .08; eclat.visible = r.ouvert > 0; };
      return r;
    },
  };

  // --- Les planches et les poteaux des ponts ---
  MONDES.planche = bois => fondre([[bloc(1.3, .07, .2, .02).translate(0, -.07, 0), bois]]);
  MONDES.poteau = bois => fondre([[tube(.035, .045, 1, 7).translate(0, -.62, 0), bois], [bille(.05, 1), mele(bois, '#ffffff', .4), { y: .39 }]]);

  // --- Ory : son étoile, et rien d'autre. Une étoile gonflée, pas une étoile découpée : cinq branches pleines qui se fondent les unes dans les autres, une matière de nuit satinée où dort un peu de
  // poussière d'étoiles, ses deux yeux coupés par la vague. Pas de pieds : il avance sur ses deux branches du bas ---
  const BRANCHES = Array.from({ length: 5 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI * .4; return [Math.cos(a) * .52, Math.sin(a) * .52]; }), GROS = .25, BOUT = .068, FONDU = .042, PLAT = 1.3;
  // La distance à l'étoile : cinq cônes ronds, du cœur vers chaque bout, fondus ensemble
  const loinDe = (x, y, z) => {
    z *= PLAT; let t = 0;
    for (const [a, b] of BRANCHES) { const h = Math.max(0, Math.min(1, (x * a + y * b) / (a * a + b * b))), e = h * h * 1.65 / (h * h + .65); t += Math.exp((GROS + (BOUT - GROS) * e - Math.hypot(x - a * h, y - b * h, z)) / FONDU); }
    return -FONDU * Math.log(t);
  };
  const sortie = (ox, oy, oz, dx, dy, dz, loin) => { let t = loin; for (let i = 0; i < 48; i++) { const d = loinDe(ox + dx * t, oy + dy * t, oz + dz * t); if (d < .0006) break; t -= d * .8; } return t; };
  let moulee;
  const etoile = () => {
    if (moulee) return moulee; const g = new THREE.IcosahedronGeometry(1, 26), p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(), E = .004;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize(); v.multiplyScalar(sortie(0, 0, 0, v.x, v.y, v.z, .75)); p.setXYZ(i, v.x, v.y, v.z);
      v.set(loinDe(v.x + E, v.y, v.z) - loinDe(v.x - E, v.y, v.z), loinDe(v.x, v.y + E, v.z) - loinDe(v.x, v.y - E, v.z), loinDe(v.x, v.y, v.z + E) - loinDe(v.x, v.y, v.z - E)).normalize(); n.setXYZ(i, v.x, v.y, v.z);
    }
    return moulee = g;
  };
  MONDES.promeneur = t => {
    const u = { pas: { value: 0 }, allure: { value: 0 }, temps: { value: 0 }, joie: { value: 0 }, accent: { value: new THREE.Color(t.accent) } };
    // Les branches vivent : celles du bas marchent l'une après l'autre, celles des côtés balancent, celle du haut suit avec un temps de retard
    const vivant = `uniform float pas,allure,temps,joie;vec3 vit(vec3 p){float b=smoothstep(.1,.5,-p.y)*smoothstep(.02,.2,abs(p.x)),c=smoothstep(.24,.56,abs(p.x))*smoothstep(-.2,.05,p.y),h=smoothstep(.26,.6,p.y),s=sign(p.x),q=pas+(s>0.?0.:3.1416);
  p.z+=b*sin(q)*.17*allure-h*(.1*allure+sin(temps*2.)*.012);p.y+=b*max(0.,cos(q))*.09*allure+c*(joie*.16+sin(temps*2.2)*.012+sin(pas+s)*.03*allure);p.z-=c*sin(q)*.1*allure;p.x+=h*sin(pas*.5)*.03*allure;return p;}`;
    const peau = new THREE.ShaderMaterial({ uniforms: u, vertexShader: `varying vec3 n,o,p;${vivant}void main(){p=position;vec4 m=modelViewMatrix*vec4(vit(position),1.);n=normalMatrix*normal;o=-m.xyz;gl_Position=projectionMatrix*m;}`,
      // L'opacité écrite vaut zéro : l'objectif y reconnaît Ory et n'y passe pas son pinceau, sa matière reste lisse
      fragmentShader: `uniform float temps;uniform vec3 accent;varying vec3 n,o,p;float h(vec3 q){return fract(sin(dot(q,vec3(127.1,311.7,74.7)))*43758.5);}
void main(){vec3 N=normalize(n),O=normalize(o),L=normalize(vec3(-.45,.8,.6));float d=dot(N,L)*.5+.5,f=1.-max(dot(N,O),0.),bout=smoothstep(.3,.58,length(p.xy));
  vec3 c=mix(vec3(.004,.003,.011),vec3(.024,.02,.066),smoothstep(.15,.95,d));c=mix(c,c*1.5+accent*.035,bout*.8);
  c+=vec3(.2,.21,.42)*pow(max(dot(N,normalize(L+O)),0.),9.)*.3;c+=vec3(.95,.95,1.)*smoothstep(.968,.998,dot(N,normalize(L+O)))*.5;
  c+=vec3(.34,.46,.85)*smoothstep(.5,.95,f)*smoothstep(.3,.85,N.y*.5+.5)*.6;c+=accent*smoothstep(.45,.95,f)*smoothstep(.6,.1,N.y*.5+.5)*.55;
  vec3 g=p*26.,k=floor(g),r=fract(g)-.5;float x=h(k),e=smoothstep(.26,.04,length(r-vec3(h(k+3.)-.5,h(k+7.)-.5,h(k+11.)-.5)*.5))*step(.88,x);c+=mix(vec3(.75,.78,1.),accent,step(.95,x))*e*(.25+.75*pow(.5+.5*sin(temps*1.6+x*400.),2.))*(1.-f);
  gl_FragColor=vec4(c,0.);}` });
    const corps = new THREE.Mesh(etoile(), peau); corps.castShadow = true;
    // Un œil debout, coupé en diagonale par notre vague, les deux en miroir ; il épouse la joue de l'étoile
    const blanc = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(vec3(.98),0.);}' });
    const l = .072, h = .15, onde = (x, c, s) => c * .009 + Math.sin(x / l * Math.PI) * .012 + x * .5 * s;
    const moitie = (c, s, cx) => {
      const pos = [], idx = [], A = 14, B = 10;
      for (let i = 0; i <= A; i++) { const x = -l + i / A * l * 2, a = onde(x, c, s), b = c * (h - l + Math.sqrt(Math.max(0, l * l - x * x))); for (let j = 0; j <= B; j++) { const y = a + (b - a) * j / B; pos.push(cx + x, y + .02, sortie(cx + x, y + .02, 0, 0, 0, 1, .5) + .006); } }
      for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const k = i * (B + 1) + j; idx.push(k, k + 1, k + B + 1, k + 1, k + B + 2, k + B + 1); }
      return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setIndex(idx);
    };
    const yeux = new THREE.Group(); for (const s of [-1, 1]) for (const c of [1, -1]) yeux.add(new THREE.Mesh(moitie(c, s, s * .112), blanc));
    const buste = new THREE.Group(), tout = new THREE.Group(); buste.add(corps, yeux); tout.add(buste);
    let cligne = 2;
    // allure : 0 à l'arrêt, 1 en marche ; pas : la distance marchée ; joie : 1 devant un trésor
    return { tout, vivre: (temps, allure, pas, joie) => {
      const c = pas * 4.6, b = Math.abs(Math.sin(c)) * allure, souffle = Math.sin(temps * 2.2) * (1 - allure), bond = joie * Math.abs(Math.sin(temps * 7)), tasse = joie * (1 - Math.abs(Math.sin(temps * 7))) * .12;
      u.pas.value = c; u.allure.value = allure; u.temps.value = temps; u.joie.value = joie;
      buste.position.y = .5 + b * .07 + souffle * .012 + bond * .42; buste.rotation.set(allure * .16 * (1 - joie), Math.sin(c) * .14 * allure, Math.sin(c) * .07 * allure + Math.sin(temps * 7) * .1 * joie);
      buste.scale.set(1 + (1 - b) * .035 * allure - souffle * .01 + tasse, 1 - (1 - b) * .045 * allure + souffle * .014 - tasse, 1);
      if (temps > cligne) { const f = (temps - cligne) / .16; yeux.scale.y = f > 1 ? 1 : Math.abs(1 - 2 * f) * .92 + .08; if (f > 1) cligne = temps + 1.6 + (Math.sin(temps * 91) + 1) * 2; }
    } };
  };
})();
