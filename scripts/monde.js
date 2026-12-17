// MONDES · une planète : son relief, sa route et ses ponts, sa mer, ce qui y pousse, ses lieux, son ciel.
// Le promeneur reste en haut du globe et c'est la planète qui roule sous lui : la lumière, les ombres et la caméra restent donc toujours près de lui,
// et tout l'effort de la carte graphique va à ce qu'on voit.
//   const m = new MONDES.Monde(recette, { finesse })   finesse : 1 pour s'y promener, .4 pour la voir de loin
//   m.astre      le groupe à poser dans une scène      m.sol(n)   la hauteur du sol sous une direction n (vecteur de longueur 1)
//   m.route(a)   la direction du point d'angle a sur la route      m.vivre(temps)   le vent, l'eau, les ailes, les nuages
(() => {
  'use strict';
  const R = 10, TOUR = Math.PI * 2, V = THREE.Vector3, HAUT = new V(0, 1, 0), LARGE = .62;       // rayon du globe, demi-largeur de la route
  const borne = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), pente = (a, b, x) => { const t = borne((x - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, e) => a + (b - a) * e;
  MONDES.R = R; MONDES.outils = { borne, pente, lerp };

  // Un bruit à trois dimensions, tiré d'une graine : la même recette donne toujours la même planète
  const bruit = h => {
    const p = Uint8Array.from({ length: 512 }, () => 0), t = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i > 0; i--) { const j = Math.floor(h() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } for (let i = 0; i < 512; i++) p[i] = t[i & 255];
    const f = x => x * x * x * (x * (x * 6 - 15) + 10), g = (k, x, y, z) => { k &= 15; const u = k < 8 ? x : y, v = k < 4 ? y : k === 12 || k === 14 ? x : z; return (k & 1 ? -u : u) + (k & 2 ? -v : v); };
    return (x, y, z) => {
      const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z; const u = f(x), v = f(y), w = f(z), A = p[X & 255] + (Y & 255), B = p[X + 1 & 255] + (Y & 255), c = Z & 255;
      const a0 = p[A & 511] + c, a1 = p[A + 1 & 511] + c, b0 = p[B & 511] + c, b1 = p[B + 1 & 511] + c;
      return lerp(lerp(lerp(g(p[a0 & 511], x, y, z), g(p[b0 & 511], x - 1, y, z), u), lerp(g(p[a1 & 511], x, y - 1, z), g(p[b1 & 511], x - 1, y - 1, z), u), v),
        lerp(lerp(g(p[a0 + 1 & 511], x, y, z - 1), g(p[b0 + 1 & 511], x - 1, y, z - 1), u), lerp(g(p[a1 + 1 & 511], x, y - 1, z - 1), g(p[b1 + 1 & 511], x - 1, y - 1, z - 1), u), v), w);
    };
  };

  // Le globe : un cube gonflé, aux mailles presque égales, les six faces cousues (des normales douces partout)
  const globe = n => {
    const pos = [], idx = [], vus = new Map();
    const pt = (x, y, z) => { const v = new V(Math.tan(x * .7854), Math.tan(y * .7854), Math.tan(z * .7854)).normalize(), k = `${Math.round(v.x * 2e4)},${Math.round(v.y * 2e4)},${Math.round(v.z * 2e4)}`; let i = vus.get(k); if (i === undefined) { i = pos.length / 3; vus.set(k, i); pos.push(v.x, v.y, v.z); } return i; };
    const faces = [(a, b) => [1, b, -a], (a, b) => [-1, b, a], (a, b) => [a, 1, -b], (a, b) => [a, -1, b], (a, b) => [a, b, 1], (a, b) => [-a, b, -1]];
    for (const f of faces) {
      const g = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) g.push(pt(...f(i / n * 2 - 1, j / n * 2 - 1)));
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = g[j * (n + 1) + i], b = g[j * (n + 1) + i + 1], c = g[(j + 1) * (n + 1) + i], d = g[(j + 1) * (n + 1) + i + 1]; idx.push(a, b, d, a, d, c); }
    }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setIndex(idx);
  };

  // Le même bruit, côté carte graphique : le grain du sol, le bord de la route, l'écume
  const GRAIN = `
float _h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float _n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(_h(i),_h(i+vec3(1,0,0)),f.x),mix(_h(i+vec3(0,1,0)),_h(i+vec3(1,1,0)),f.x),f.y),mix(mix(_h(i+vec3(0,0,1)),_h(i+vec3(1,0,1)),f.x),mix(_h(i+vec3(0,1,1)),_h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float _f(vec3 p){return _n(p)*.55+_n(p*2.1+3.)*.28+_n(p*4.3+7.)*.17;}`;

  MONDES.Monde = class {
    constructor(recette, { finesse = 1 } = {}) {
      this.recette = recette; this.finesse = finesse; this.astre = new THREE.Group(); this.temps = { value: 0 }; this.proche = { value: 0 }; this.vivants = []; this.obstacles = [];
      const h = this.h = MONDES.hasard(recette.graine), b = bruit(h), r = recette.relief, ondes = [[1, r.route ?? .2, h() * 6.28], [2, .12, h() * 6.28], [3, .07, h() * 6.28]];
      this.ondes = ondes;
      const fbm = (x, y, z, k) => { let s = 0, a = .5, f = 1; for (let i = 0; i < k; i++) { s += a * b(x * f, y * f, z * f); a *= .5; f *= 2.03; } return s * 1.9; };
      // La terre nue : de grands continents, des collines, des crêtes là où la recette veut des montagnes
      this.brut = n => {
        const c = fbm(n.x * r.taille + 5, n.y * r.taille, n.z * r.taille, 4) + r.terre, col = fbm(n.x * 4.2, n.y * 4.2 + 9, n.z * 4.2, 3), cr = 1 - Math.abs(b(n.x * 2.3 + 20, n.y * 2.3, n.z * 2.3) * 1.7), m = pente(.05, .5, c);
        let e = (c > 0 ? Math.pow(c, .8) * .9 : c * 1.5) + col * .3 * m + cr * cr * cr * r.monts * m;
        if (r.dunes) e += Math.pow(1 - Math.abs(Math.sin(n.y * 9 + n.x * 3 + fbm(n.x * 2, n.y * 2, n.z * 2, 2) * 3)), 1.6) * r.dunes * m;
        return borne(e, -.75, 2.6);
      };
      this.tracer(); this.placer(); this.terrain(); if (recette.mer) this.mer(); this.ponts(); this.planter(); this.nuages();
    }

    // --- La route : un tour de planète qui ondule autour de l'équateur, jamais raide, et des ponts là où l'eau passe ---
    lat(a) { return this.ondes.reduce((s, [k, e, d]) => s + e * Math.sin(k * a + d), 0); }
    route(a, v = new V()) { const l = this.lat(a); return v.set(Math.cos(l) * Math.sin(a), Math.sin(l), Math.cos(l) * Math.cos(a)); }
    tracer() {
      const N = this.N = 720, v = new V(), nu = Array.from({ length: N }, (_, i) => this.brut(this.route(i / N * TOUR, v)));
      const lisse = (t, k, w) => { for (let p = 0; p < k; p++) t = t.map((_, i) => { let s = 0, n = 0; for (let j = -w; j <= w; j++) { s += t[(i + j + N) % N]; n++; } return s / n; }); return t; };
      this.haut = lisse(nu.map(x => Math.max(.2, x)), 3, 9);
      this.pont = lisse(nu.map(x => x < .02 ? 1 : 0), 1, 3).map(x => pente(.25, .75, x));
    }
    table(t, a) { const x = ((a / TOUR % 1) + 1) % 1 * this.N, i = Math.floor(x); return lerp(t[i % this.N], t[(i + 1) % this.N], x - i); }
    // La place d'une direction par rapport à la route : son angle, son écart signé, la hauteur du tablier, est-ce un pont
    pres(n) { const a = Math.atan2(n.x, n.z), e = (Math.asin(borne(n.y, -1, 1)) - this.lat(a)) * R * .93; return { a, e, d: Math.abs(e), haut: this.table(this.haut, a), pont: this.table(this.pont, a) }; }
    // Le sol, une fois la route taillée et les lieux aplanis
    terre(n) {
      let e = this.brut(n); const p = this.pres(n);
      if (p.d < 2.6) e = lerp(e, p.haut - .02, (1 - pente(LARGE * 1.1, 2.4, p.d)) * (1 - p.pont));
      if (p.pont > 0 && p.d < 1.4) e = lerp(e, Math.min(e, -.25), p.pont * (1 - pente(.8, 1.4, p.d)));
      for (const l of this.plats || []) { const d = n.distanceTo(l.n) * R; if (d < l.rayon * 2.4) e = lerp(e, l.haut, 1 - pente(l.rayon * 1.15, l.rayon * 2.4, d)); }
      return e;
    }
    sol(n) { const p = this.pres(n); return p.pont > .12 && p.d < .72 ? Math.max(p.haut, this.terre(n)) : this.terre(n); }

    // --- Les lieux : au bord de la route, là où le terrain s'y prête ; un lieu « cache » va loin de la route ---
    placer() {
      this.plats = []; this.lieux = []; const v = new V(), t = this.recette.teintes, h = this.h;
      for (const l of this.recette.lieux) {
        let mieux = null; const modele = MONDES.LIEUX[l.forme](t), marge = modele.rayon;
        const essayer = (a, dec, gene) => {
          const la = this.lat(a) + dec / R; v.set(Math.cos(la) * Math.sin(a), Math.sin(la), Math.cos(la) * Math.cos(a)); const hh = this.terre(v); if (hh < .14) return;
          if (this.plats.some(q => q.n.distanceTo(v) * R < q.rayon + marge + 2)) return;
          const autour = [0, 1.57, 3.14, 4.71].map(x => this.terre(v.clone().applyAxisAngle(new V(Math.sin(a + x), Math.cos(x), Math.cos(a + x)).normalize(), marge / R))), note = gene + (Math.max(...autour, hh) - Math.min(...autour, hh)) * 1.5 + (Math.min(...autour) < .08 ? 4 : 0);
          if (!mieux || note < mieux.note) mieux = { note, n: v.clone(), haut: Math.max(hh, .2), a, dec };
        };
        if (l.cache) for (let i = 0; i < 260; i++) { const a = h() * TOUR, d = (h() < .5 ? -1 : 1) * (4.5 + h() * 4); essayer(a, d, 0); }
        else for (let da = -.5; da <= .5; da += .05) for (const c of [1, -1]) essayer(l.angle / 360 * TOUR + da, c * (LARGE + marge + .35), Math.abs(da) * 1.2 + (c === (l.cote || 1) ? 0 : .4) + this.table(this.pont, l.angle / 360 * TOUR + da) * 3);
        if (!mieux) continue;
        this.plats.push({ n: mieux.n, haut: mieux.haut, rayon: marge, cache: l.cache });
        // Planté droit, sa porte vers la route ; un coffre s'ouvre de l'autre côté : on le voit de face en arrivant
        const g = modele.corps, vers = this.route(mieux.a); g.quaternion.setFromUnitVectors(HAUT, mieux.n); const local = vers.sub(mieux.n).applyQuaternion(g.quaternion.clone().invert()); g.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(HAUT, Math.atan2(local.x, local.z) + (l.cache ? Math.PI : 0)));
        g.position.copy(mieux.n).multiplyScalar(R + mieux.haut - .02); this.astre.add(g);
        const lieu = { ...l, n: mieux.n, a: mieux.a, rayon: marge, hauteur: modele.hauteur, modele, haut: mieux.haut }; this.lieux.push(lieu); this.obstacles.push({ n: mieux.n, r: marge * .86 }); if (modele.vivre) this.vivants.push(modele.vivre);
        if (this.finesse >= 1) this.repere(lieu);
      }
    }
    // Le repère qui flotte au-dessus d'un lieu : notre rond vagueux, à la couleur du monde
    repere(lieu) {
      const s = new THREE.Shape(); for (let i = 0; i <= 120; i++) { const a = i / 120 * TOUR, d = .13 * (1 + .1 * Math.cos(a * 8)); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); }
      const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .03, bevelSize: .015, bevelThickness: .015, bevelSegments: 2 }).translate(0, 0, -.015), MONDES.matiere({ color: lieu.cache ? '#f2c14e' : this.recette.teintes.accent, roughness: .4 }));
      const g = new THREE.Group(); g.quaternion.setFromUnitVectors(HAUT, lieu.n); g.position.copy(lieu.n).multiplyScalar(R + lieu.haut + lieu.hauteur + .45); m.castShadow = true; g.add(m); this.astre.add(g); lieu.repere = g;
      if (lieu.cache) g.visible = false;      // un trésor ne se signale qu'une fois trouvé
      this.vivants.push(t => { m.rotation.y = t * 1.1; m.position.y = Math.sin(t * 1.7 + lieu.a) * .07; });
    }

    // --- Le terrain : la forme par le calcul, la matière par la carte graphique (herbe, roche, sable, route, grain) ---
    terrain() {
      const g = globe(Math.round(112 * this.finesse)), p = g.attributes.position, v = new V(), N = p.count, niv = new Float32Array(N), libre = new Float32Array(N);
      for (let i = 0; i < N; i++) { v.fromBufferAttribute(p, i); const e = this.terre(v); niv[i] = e; libre[i] = 1 - this.pres(v).pont; p.setXYZ(i, v.x * (R + e), v.y * (R + e), v.z * (R + e)); }
      g.setAttribute('niv', new THREE.BufferAttribute(niv, 1)); g.setAttribute('libre', new THREE.BufferAttribute(libre, 1)); g.computeVertexNormals();
      const t = this.recette.sol, u = { uRive: t.rive, uPre: t.pre, uPre2: t.pre2, uRoche: t.roche, uCime: t.cime, uRoute: t.route, uFond: t.fond };
      const o = this.ondes.map(([k, e, d]) => `${e.toFixed(5)}*sin(${k}.*a+${d.toFixed(5)})`).join('+');
      const mat = MONDES.matiere({ roughness: .92 }, s => {
        for (const k in u) s.uniforms[k] = { value: new THREE.Color(u[k]) }; s.uniforms.uCimeA = { value: t.cimeA ?? 1.15 };
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float niv;attribute float libre;varying float vNiv;varying float vLibre;varying vec3 vP;varying vec3 vN0;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNiv=niv;vLibre=libre;vP=position;vN0=normal;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vNiv;varying float vLibre;varying vec3 vP;varying vec3 vN0;uniform vec3 uRive,uPre,uPre2,uRoche,uCime,uRoute,uFond;uniform float uCimeA;float gBosse;${GRAIN}`)
          .replace('#include <color_fragment>', `
vec3 q=normalize(vP);float a=atan(q.x,q.z),e=abs(asin(q.y)-(${o}))*${R.toFixed(1)}*.93;
float net=1.-smoothstep(.25,.9,length(fwidth(vP))*5.),grand=_f(q*7.),fin=mix(.5,_f(vP*3.4),mix(net,1.,.35)),grain=mix(.5,_n(vP*17.),net),droit=clamp(dot(normalize(vN0),q),0.,1.);
vec3 c=mix(uPre,uPre2,smoothstep(.34,.66,grand*.65+fin*.35));
c*=.93+.14*grain;
c=mix(uRive*(.95+.08*grain),c,smoothstep(.1,.24,vNiv+(fin-.5)*.16));
c=mix(c,uCime,smoothstep(uCimeA,uCimeA+.22,vNiv+(fin-.5)*.55));
c=mix(c,uRoche*(.82+.36*fin),1.-smoothstep(.76,.88,droit+(fin-.5)*.12));
c=mix(c,uFond,smoothstep(.02,-.5,vNiv));
float bord=(fin-.5)*.34+(grain-.5)*.1,ch=(1.-smoothstep(${(LARGE - .1).toFixed(2)},${(LARGE + .03).toFixed(2)},e+bord))*smoothstep(.35,.65,vLibre);
float orn=exp(-pow((e-.3)/.09,2.));
c=mix(c,uRoute*(.94+.12*grain-.07*orn),ch);
c=mix(c,c*.86,(1.-smoothstep(.0,.16,abs(e+bord-${(LARGE + .02).toFixed(2)})))*smoothstep(.35,.65,vLibre)*.55);
gBosse=fin*.5+grain*.16*(1.-ch*.6)-ch*.08;
diffuseColor.rgb=c;`)
          .replace('#include <normal_fragment_maps>', `
vec3 sx=dFdx(vViewPosition),sy=dFdy(vViewPosition);float ech=length(sx)/max(length(dFdx(vP)),1e-6)*.06,hx=dFdx(gBosse)*ech,hy=dFdy(gBosse)*ech;vec3 r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
normal=normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2));`);
      });
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = this.finesse >= 1; this.astre.add(m);
    }

    // --- La mer : claire au bord, profonde au large, une écume qui respire sur la rive ---
    mer() {
      const r = this.recette.mer, g = globe(Math.round(72 * this.finesse)), p = g.attributes.position, v = new V(), fond = new Float32Array(p.count);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fond[i] = -this.terre(v); p.setXYZ(i, v.x * R, v.y * R, v.z * R); }
      g.setAttribute('fond', new THREE.BufferAttribute(fond, 1)); g.computeVertexNormals();
      const mat = MONDES.matiere({ transparent: true, roughness: r.glace ? .3 : .16 }, s => {
        s.uniforms.uT = this.temps; s.uniforms.uClair = { value: new THREE.Color(r.clair) }; s.uniforms.uLarge = { value: new THREE.Color(r.large) }; s.uniforms.uEcume = { value: new THREE.Color(r.ecume) };
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float fond;varying float vF;varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=fond;vP=position;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uT;uniform vec3 uClair,uLarge,uEcume;varying float vF;varying vec3 vP;float gO;${GRAIN}`)
          .replace('#include <color_fragment>', r.glace ? `
float n=_f(vP*1.6),fi=abs(_n(vP*1.9+n*2.)-.5)*2.,ve=smoothstep(.06,.0,fi)*.6+smoothstep(.04,.0,abs(_n(vP*4.1)-.5)*2.)*.3;gO=n*.5;
diffuseColor=vec4(mix(mix(uClair,uLarge,smoothstep(.0,.5,vF+n*.2-.1)),uEcume,max(ve,smoothstep(.07,.0,vF+(n-.5)*.12))),.96);` : `
float n=_f(vP*2.2+vec3(uT*.13,-uT*.09,uT*.11)),w=_n(vP*5.+vec3(-uT*.5,uT*.32,uT*.41)),net=1.-smoothstep(.1,.5,length(fwidth(vP))*9.),f=vF+(n-.5)*.1*net;gO=(n*.9+w*.35)*net;
float ligne=smoothstep(.035,.0,abs(f-.1-.045*sin(uT*.9+n*3.)))*.7*mix(.0,1.,net),bord=smoothstep(.055,.01,f),lueur=smoothstep(.74,.82,w*.6+n*.5)*.3*net;
diffuseColor=vec4(mix(mix(uClair,uLarge,smoothstep(.04,.62,f)),uEcume,clamp(ligne+bord+lueur,0.,1.)),mix(.7,.97,smoothstep(.0,.4,f)));`)
          .replace('#include <normal_fragment_maps>', `
vec3 sx=dFdx(vViewPosition),sy=dFdy(vViewPosition);float ech=length(sx)/max(length(dFdx(vP)),1e-6)*.1,hx=dFdx(gO)*ech,hy=dFdy(gO)*ech;vec3 r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);normal=normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2));`);
      });
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; this.astre.add(m);
    }

    // --- Les ponts : des planches une à une, des poteaux, une corde qui pend ---
    ponts() {
      const pas = .23 / R, pl = [], po = [], v = new V(), w = new V(), m = new THREE.Matrix4(), x = new V(), z = new V(), q = new THREE.Quaternion(), un = new V(1, 1, 1);
      const pose = (a, dec, haut) => { this.route(a, v); this.route(a + .01, w); z.copy(w).sub(v).addScaledVector(v, -z.dot(v)).normalize(); x.crossVectors(v, z).normalize(); z.crossVectors(x, v); q.setFromRotationMatrix(m.makeBasis(x, v, z)); return new THREE.Matrix4().compose(v.clone().multiplyScalar(R + haut).addScaledVector(x, dec), q, un); };
      const cordes = []; let suite = null;
      for (let a = 0, i = 0; a < TOUR; a += pas, i++) {
        if (this.table(this.pont, a) < .12) { suite = null; continue; }
        const hh = this.table(this.haut, a); pl.push(pose(a, (i * 7 % 5 - 2) * .008, hh));
        if (i % 6 === 0) { const ici = [-.62, .62].map(d => { const k = pose(a, d, hh); po.push(k); return new V(0, .36, 0).applyMatrix4(k); }); if (suite) ici.forEach((b, c) => { const a0 = suite[c], mi = a0.clone().lerp(b, .5); mi.multiplyScalar(1 - .011); cordes.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a0, mi, b), 6, .018, 5)); }); suite = ici; }
      }
      const b = this.recette.teintes.bois, mat = () => MONDES.matiere({ vertexColors: true, roughness: .85 });
      for (const [g, l] of [[MONDES.planche(b), pl], [MONDES.poteau(b), po]]) { if (!l.length) continue; const i = new THREE.InstancedMesh(g, mat(), l.length); l.forEach((k, j) => i.setMatrixAt(j, k)); i.castShadow = i.receiveShadow = true; i.frustumCulled = false; this.astre.add(i); }
      if (cordes.length) { const c = new THREE.Mesh(MONDES.fondre(cordes.map(g => [g, '#e9dcc0'])), mat()); c.castShadow = true; this.astre.add(c); }
    }

    // --- Ce qui pousse : par bosquets, jamais sur la route ni sur un lieu, à la hauteur que la recette demande ---
    planter() {
      const h = this.h, v = new V(), o = new THREE.Object3D(), c = new THREE.Color(), tirage = bruit(h), tour = new THREE.Quaternion(), pris = [], f = this.finesse;
      for (const [forme, teintes, nombre, taille, regle = {}] of this.recette.flore) {
        const { bas = .16, haut = 1.1, loin = 1.05, bosquet = 0, serre = .55, solide = .1 } = regle, petit = forme === 'herbe' || forme === 'fleur', combien = Math.round(nombre * (f < 1 ? (petit ? .0 : .8) : 1)); if (!combien) continue;
        const mat = MONDES.matiere({ vertexColors: true, roughness: forme === 'cristal' ? .25 : .85, side: /palmier|herbe/.test(forme) ? THREE.DoubleSide : THREE.FrontSide, emissive: forme === 'cristal' ? teintes[0] : '#000000', emissiveIntensity: forme === 'cristal' ? .18 : 0 }, s => { s.uniforms.uT = this.temps; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float vent;uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 ou=instanceMatrix[3].xyz;transformed.x+=vent*(sin(uT*1.6+dot(ou,vec3(.9,.7,.8)))+.4*sin(uT*3.7+ou.x*2.));transformed.z+=vent*.6*sin(uT*1.2+ou.z);');
          // Un arbre entre la caméra et le promeneur s'efface par taches, comme une peinture qu'on essuie : on ne perd jamais Ory de vue
          s.uniforms.uPres = this.proche; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uPres;float _t(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 n=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5);return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);}').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat loin_=uPres/.84,axe_=length(vViewPosition.xy-vec2(0.,.45)*vViewPosition.z/max(loin_,.01));if(min(smoothstep(uPres*.86,uPres,length(vViewPosition)),uPres>0.&&vViewPosition.z<loin_-.2?smoothstep(.5,.85,axe_):1.)<_t(gl_FragCoord.xy/18.)*.9+.06)discard;'); });
        const i = new THREE.InstancedMesh(MONDES.FLORE[forme](teintes), mat, combien); let n = 0;
        for (let k = 0; k < combien * 40 && n < combien; k++) {
          const z = h() * 2 - 1, a = h() * TOUR, r = Math.sqrt(1 - z * z); v.set(r * Math.cos(a), z, r * Math.sin(a));
          if (bosquet && tirage(v.x * 3.4 + forme.length, v.y * 3.4, v.z * 3.4) < bosquet - .35) continue;
          const p = this.pres(v); if (p.d < (petit ? .78 : loin)) continue; const e = this.terre(v); if (e < bas || e > haut) continue;
          if (this.plats.some(l => l.n.distanceTo(v) * R < l.rayon + (petit ? .1 : l.cache ? 1.5 : .4))) continue;
          const t = taille * (.72 + h() * .56); if (!petit) { const s2 = serre * taille / R; if (pris.some(q => q.distanceToSquared(v) < s2 * s2)) continue; pris.push(v.clone()); if (solide && f >= 1) this.obstacles.push({ n: v.clone(), r: solide * t }); }
          o.quaternion.setFromUnitVectors(HAUT, v).multiply(tour.setFromAxisAngle(HAUT, h() * TOUR)); o.position.copy(v).multiplyScalar(R + e - .03); o.scale.set(t, t * (.9 + h() * .25), t); o.updateMatrix(); i.setMatrixAt(n, o.matrix); i.setColorAt(n, c.setScalar(.86 + h() * .24)); n++;
        }
        i.count = n; i.castShadow = !petit && f >= 1; i.receiveShadow = true; i.frustumCulled = false; this.astre.add(i);
      }
    }

    nuages() {
      const t = this.recette.nuages; if (!t) return; const h = this.h, g = this.ciel = new THREE.Group(), forme = MONDES.fondre([[0, 0, 0, .5], [.5, -.06, .1, .38], [-.48, -.08, -.05, .36], [.18, .2, -.08, .34], [-.9, -.16, .05, .2], [.92, -.16, 0, .22]].map(([x, y, z, r]) => [new THREE.IcosahedronGeometry(r, 2), '#ffffff', { x, y, z, sy: .72 }]));
      const i = new THREE.InstancedMesh(forme, MONDES.matiere({ color: t.teinte, vertexColors: true, roughness: 1, emissive: t.teinte, emissiveIntensity: .16 }), t.nombre), o = new THREE.Object3D(), v = new V();
      for (let k = 0; k < t.nombre; k++) { const a = h() * TOUR, z = (h() * 2 - 1) * .9, r = Math.sqrt(1 - z * z); v.set(r * Math.cos(a), z, r * Math.sin(a)); o.quaternion.setFromUnitVectors(HAUT, v); o.rotateY(h() * TOUR); o.position.copy(v).multiplyScalar(R + 3.7 + h() * 1.3); o.scale.setScalar(.7 + h() * .9); o.updateMatrix(); i.setMatrixAt(k, o.matrix); }
      i.castShadow = this.finesse >= 1; i.frustumCulled = false; g.add(i); this.astre.add(g);
    }

    vivre(temps) { this.temps.value = temps; for (const f of this.vivants) f(temps); if (this.ciel) this.ciel.rotation.y = temps * .012; }
    jeter() { this.astre.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); }
  };
})();
