// La tour d'ordinateurs : une seule scène en 3D, menée par des boutons. Les ordinateurs sont les nôtres (outils/3DWEB/moteurs/ordinateur.js), chacun sa couleur et ses stickers ; chaque écran montre une
// vraie petite planète, qui tourne, ou la capture d'un projet, qu'on parcourt. Le chapitre i va de i à i + 1 ; u est l'avance dans ce chapitre :
//   arrive     u de -.35 à .12   l'ordinateur monte d'un étage, se tourne vers nous, s'ouvre
//   raconte    u = REPOS         il respire à peine, la carte de son projet est là
//   s'envole   u de .62 à .95    il se referme et part par le haut, pendant que le suivant arrive
//   le dernier u de .62 à 1.02   ne part pas : il vient se poser au milieu de la page, entier, le même air à gauche et à droite
// Arriver sur la scène joue le premier chapitre d'un coup ; le bouton de chaque carte joue le suivant. Après le dernier (lire), sa page défile doucement, et la molette ou le doigt la mènent ;
// au bout, la matrice (outils/sites/moteurs/matrice.js) tombe dans l'écran, avec un bouton : il nous y fait entrer, et l'on est dans la suite du site.
// Le brief dit la couleur de chaque ordinateur, ses stickers et la clé de sa planète, ou le chemin de sa capture (donnees.mondes : cle ou image), et les quatre cartes de son îlot (ilot, décrites dans outils/3DWEB/moteurs/ilot.js) ; les planètes viennent d'un univers (donnees.planetes, outils/mondes).
(() => {
  'use strict';
  const zone = document.querySelector('.tour');
  const toile = zone.querySelector('.tour__toile'), porte = zone.querySelector('.tour__porte'), cartes = [...zone.querySelectorAll('.tour__carte')];
  const CHAPITRES = CONTENU.tour.mondes, N = CHAPITRES.length, REPOS = .3, jeton = nom => getComputedStyle(zone).getPropertyValue('--' + nom).trim();
  cartes.forEach((c, i) => c.style.setProperty('--teinte', CHAPITRES[i].texte));

  const borne = x => Math.max(0, Math.min(1, x)), lerp = (a, b, e) => a + (b - a) * e;
  const doux = (a, b, x) => { const e = borne((x - a) / (b - a)); return e * e * e * (e * (e * 6 - 15) + 10); };

  let gl = null, proche = false, visible = false, image = 0, avant = 0;
  let la = -.55, trajet = null, jouee = false;                          // où l'on en est, en chapitres ; le trajet en cours
  let lecture = false, lu = 0, main = 0;                                // la page du dernier écran : on la lit, de 0 à 1 ; jusqu'à quand la personne la mène
  let rideau = 0, ouverte = 0, part = 0, entree = 0;                    // la matrice, de 0 à 1 ; où l'on en est quand on entre dans l'écran, et depuis quand

  const { L, EL, EH, ECRAN, RATIO } = ORDINATEUR;                         // ses mesures (outils/3DWEB/moteurs/ordinateur.js)
  const FOV = 28, LOIN = 12.4;
  const HAUT = 2.5, MILIEU = .86;                                       // l'ordinateur ouvert, vu de face : sa hauteur, et son milieu au-dessus du socle

  // --- Les mondes : les planètes de notre moteur (outils/mondes), vues de l'espace ; chacune se construit quand son écran en a besoin ---
  function monde(cle, finesse) {
    const m = CONTENU.tour.planetes.mondes.find(x => x.cle === cle), c = m.ciel, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, RATIO, .1, 60), astre = new THREE.Group(), globe = new MONDES.Monde(m, { finesse });
    scene.background = ciel([c.haut, c.bas]); astre.scale.setScalar(.1); astre.add(globe.astre); scene.add(astre);
    scene.add(new THREE.HemisphereLight('#ffffff', c.sol, 1.5)); const soleil = new THREE.DirectionalLight(c.soleil, 2.7); soleil.position.set(4, 5, 6); scene.add(soleil);
    camera.position.set(0, .1, 5.3); camera.lookAt(0, 0, 0);
    return { scene, camera, vivre: t => { astre.rotation.set(.3, t * .13, -.08); globe.vivre(t); } };
  }
  // --- Un projet à la place d'un monde : sa capture, qu'on parcourt doucement de haut en bas, jamais plus courte que l'écran ; le dernier se parcourt à la main (lu) ---
  function capture({ image, coque }) {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, RATIO, .1, 60), LOIN = 10, haut = 2 * LOIN * Math.tan(Math.PI / 12), large = haut * RATIO;
    scene.background = new THREE.Color(coque);
    const page = new THREE.Mesh(new THREE.PlaneGeometry(large, haut), new THREE.MeshBasicMaterial({ toneMapped: false }));
    page.visible = false; scene.add(page); camera.position.z = LOIN;
    let reste = 0;                                                      // ce que la capture a de plus haut que l'écran
    texture(image, t => {
      page.material.map = t; page.material.needsUpdate = true;
      const h = Math.max(haut, large * t.image.height / t.image.width); page.scale.y = h / haut; reste = h - haut; page.visible = true; lancer();
    });
    return { scene, camera, vivre: (t, lu) => { page.position.y = -reste / 2 + reste * (lu ?? .5 - .5 * Math.cos(t * .22)); } };
  }
  const texture = (nom, puis) => new THREE.TextureLoader().load(TEXTURES[nom], t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; puis?.(t); lancer(); });
  // --- La matrice : un rideau devant ce que montre le dernier écran ---
  function matrice({ scene, camera }) {
    const m = MATRICE.creer({ large: 1600, haut: 1000, pas: 20, couleurs: [jeton('abysse'), jeton('nuit-3'), jeton('mer'), jeton('clair'), '#ffffff'] }), carte = new THREE.CanvasTexture(m.toile); carte.colorSpace = THREE.SRGBColorSpace;
    const haut = 2 * Math.tan(Math.PI / 12), toile = new THREE.Mesh(new THREE.PlaneGeometry(haut * RATIO, haut), new THREE.MeshBasicMaterial({ map: carte, transparent: true, toneMapped: false, depthTest: false }));
    toile.position.z = -1; toile.renderOrder = 9; camera.add(toile); scene.add(camera);
    return { ...m, baisser: (k, t) => { toile.visible = k > 0; toile.material.opacity = k; if (k) { m.dessiner(t); carte.needsUpdate = true; } } };
  }
  // Le ciel : deux teintes qui se fondent, sur une petite image
  function ciel([haut, bas]) {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 4; c.height = 256;
    const d = x.createLinearGradient(0, 0, 0, 256); d.addColorStop(0, haut); d.addColorStop(1, bas); x.fillStyle = d; x.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  function monter() {
    if (gl || !proche || typeof THREE === 'undefined') return;
    let rendu;
    try { rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, alpha: true }); } catch (e) { zone.classList.add('est-plate'); return; }
    rendu.toneMappingExposure = 1.02;
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, .05, 60); camera.position.z = LOIN;
    ORDINATEUR.eclairer(scene, rendu);
    const pieces = ORDINATEUR.pieces();
    const postes = CHAPITRES.map((m, i) => {
      const o = ORDINATEUR.creer(m.coque, pieces, m.stickers && texture(m.stickers), m.ilot?.map(c => c.image ? { ...c, image: TEXTURES[c.image] } : c)); o.calme = CALME;
      // L'image de l'écran a ses réductions toutes prêtes : petite, elle se lisse, et le texte ne scintille pas quand la page défile
      o.cible = new THREE.WebGLRenderTarget(1280, Math.round(1280 / RATIO), { samples: 4, colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 }); o.verre.map = o.cible.texture; o.vu = false;
      Object.defineProperty(o, 'monde', { get: () => o.fait ||= m.image ? capture(m) : monde(m.cle, i === N - 1 ? .8 : .5) });
      scene.add(o.tout); return o;
    });
    gl = { rendu, scene, camera, postes };
    tailler(); lancer();
  }
  function tailler() {
    if (!gl) return;
    const l = toile.clientWidth, h = toile.clientHeight;
    gl.rendu.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.rendu.setSize(l, h, false);
    gl.camera.aspect = l / h; gl.camera.updateProjectionMatrix(); gl.etroit = l <= 820;
    // On entre dans le dernier écran : son image prend la taille de la page
    const c = Math.min(2560, Math.max(l, h * RATIO) * gl.rendu.getPixelRatio()); gl.postes[N - 1].cible.setSize(Math.round(c), Math.round(c / RATIO));
  }

  // --- La pose de chaque ordinateur pour l'avance a (en chapitres) ---
  const etage = a => { let s = 0; for (let i = 0; i < N - 1; i++) s += doux(i + .66, i + 1.08, a); return s; };   // la tour monte d'un étage quand celui du dessus part
  function poser(a, t, dt) {
    const { postes, camera, etroit } = gl, large = camera.aspect, tan = Math.tan(FOV * Math.PI / 360);
    const ech = etroit ? Math.min(1, large * tan * LOIN * 2 * .82 / L) : Math.min(1.12, large / 1.42), x0 = etroit ? 0 : large * tan * LOIN * .38, y0 = etroit ? .42 : -1.15;
const pose = Math.min(.62 * 2 * tan * LOIN / HAUT, .86 * 2 * tan * LOIN * large / L);   // entier : les deux tiers de la hauteur, ou presque la largeur d'un téléphone
    const monte = etage(a);
    postes.forEach((o, i) => {
      const u = a - i, der = i === N - 1, ouvert = doux(-.34, .1, u), envol = der ? 0 : doux(.62, 1, u), milieu = der ? doux(.62, 1.02, u) : 0, plat = der ? doux(0, 1, part) : 0;
      const rang = i - monte, cote = i % 2 ? 1 : -1;
      const lacet = lerp(Math.PI * cote * .86, lerp(.12, -.3, borne((u + .05) / .8)) + Math.sin(t * .7) * .035, ouvert) - envol * .55;
      const angle = lerp(lerp(lerp(lerp(52, 106, ouvert), 13, envol), 102, milieu), 90, plat);
      o.tourne.rotation.y = lerp(lacet, 0, milieu); o.tout.rotation.x = lerp(.17, 0, plat); o.tout.scale.setScalar(lerp(lerp(ech, pose, milieu), 1, plat));
      o.angle = angle; if (u < .04 || u > .45) o.basculer(false);              // hors de son chapitre, il se rouvre
      o.bouge = o.vivre(dt);
      // Posé dans la tour, puis entier au milieu de la page, puis l'écran à la distance où il la couvre
      const couvre = Math.min(EH / 2 / tan, EL / 2 / (tan * large)) * .985;
      o.tout.position.set(lerp(x0, 0, milieu), lerp(lerp(y0 - rang * 1.9 * ech * (rang > 0 ? 1 : 0) + envol * 5.4, -MILIEU * pose, milieu), -ECRAN.y, plat), lerp(0, LOIN - couvre - ECRAN.z, plat));
      o.tout.visible = u > -3.2 && (der || u < 1.02);
      o.effacer(plat); o.sol.material.opacity = ouvert * (1 - envol) * (1 - plat);                  // son ombre de contact : seulement quand il est posé
      o.actif = o.tout.visible && u > -.45; o.plat = plat; o.milieu = milieu;
      const vu = doux(.12, .28, u) * (1 - doux(.32, .46, u)); cartes[i].style.setProperty('--vu', vu.toFixed(3)); cartes[i].classList.toggle('est-la', vu > .5);
    });
    const mots = doux(.6, 1, rideau) * (1 - doux(0, .3, part)); porte.style.setProperty('--vu', mots.toFixed(3)); porte.classList.toggle('est-la', mots > .02);
    if (mots > .02) cadrer(postes[N - 1]);
  }
  // La porte se pose sur l'écran : son cadre dans la page, d'après deux coins de la dalle
  const coin = new THREE.Vector3();
  function cadrer(o) {
    const { camera } = gl, l = toile.clientWidth, h = toile.clientHeight; o.ecran.updateWorldMatrix(true, false);
    const [g, d] = [-1, 1].map(s => { coin.set(s * EL / 2, -s * EH / 2, 0).applyMatrix4(o.ecran.matrixWorld).project(camera); return [(coin.x + 1) / 2 * l, (1 - coin.y) / 2 * h]; });
    Object.entries({ left: g[0], top: g[1], width: d[0] - g[0], height: d[1] - g[1] }).forEach(([nom, v]) => porte.style.setProperty(nom, `${v.toFixed(1)}px`));
  }
  function dessiner(t, dt) {
    const { rendu, scene, camera, postes } = gl, der = postes[N - 1]; poser(la, t, dt);
    if (rideau) (gl.matrice ||= matrice(der.monde)).baisser(rideau, t);
    // Les écrans : seuls ceux qu'on voit de face vivent ; les autres gardent leur dernière image
    rendu.toneMapping = THREE.NoToneMapping;
    if (der.plat >= .999) {                                              // dans le monde : plus d'ordinateur, la même vue, à la taille de la page
      const m = der.monde; m.vivre(t, lu); m.camera.aspect = camera.aspect;
      m.camera.fov = camera.aspect > RATIO ? 2 * Math.atan(Math.tan(Math.PI / 12) * RATIO / camera.aspect) * 180 / Math.PI : 30; m.camera.updateProjectionMatrix();
      rendu.render(m.scene, m.camera); return;
    }
    let neuf = 0;                                                       // une planète neuve par image au plus : la page ne se fige pas
    for (const o of postes) if ((o.actif || !o.vu) && (o.fait || !neuf++)) { const m = o.monde; m.vivre(t, o === der ? lu : undefined); m.camera.aspect = RATIO; m.camera.fov = 30; m.camera.updateProjectionMatrix(); rendu.setRenderTarget(o.cible); rendu.render(m.scene, m.camera); o.vu = true; }
    rendu.setRenderTarget(null); rendu.toneMapping = THREE.NeutralToneMapping; rendu.render(scene, camera);
  }
  // Entrer : l'écran vient à nous, puis la même matrice couvre la page ; la suite prend sa place derrière, et une bulle vivante s'ouvre dedans et l'amène (moteurs/extension.js)
  const DUREE = 1.2;
  porte.querySelector('a').addEventListener('click', ev => {
    if (!gl || CALME) return;
    ev.preventDefault(); if (!entree) { entree = performance.now(); lancer(); }
  });
  function arriver() {
    const vers = porte.querySelector('a').getAttribute('href'), suite = vers[0] === '#' && document.querySelector(vers);
    if (!suite) return suivre(vers);
    const { toile: voile, dessiner } = gl.matrice; voile.className = 'tour__voile'; document.body.append(voile); part = entree = 0;
    suite.scrollIntoView({ behavior: 'instant' });
    let vit = true; (function pluie(t) { if (vit) { dessiner(t / 1000); requestAnimationFrame(pluie); } })(performance.now());
    attendre(250).then(() => EXTENSION.percer(voile, { duree: 1500 })).then(() => { vit = false; voile.remove(); voile.style.clipPath = ''; });
  }
  // Aller : le trajet d'un chapitre à l'autre, joué d'un coup, doux au départ et à l'arrivée
  const aller = (a, duree) => new Promise(fini => { if (CALME || !gl) { la = a; lancer(); return fini(); } trajet = { de: la, a, duree, debut: performance.now(), fini }; lancer(); });
  const teinter = i => zone.style.setProperty('--ton', CHAPITRES[i].coque);
  cartes.forEach((c, i) => c.querySelector('button').addEventListener('click', async () => {
    if (trajet) return;
    if (i < N - 1) { teinter(i + 1); return aller(i + 1 + REPOS, 2600); }
    await aller(N - 1 + 1.02, 1500); lecture = true; zone.classList.add('est-lecture'); lancer();
  }));
  // Lire la page du dernier écran : la molette et le doigt la mènent ; laissée seule, elle reprend sa descente
  const mener = pas => { lu = borne(lu + pas); main = performance.now() + 2200; lancer(); };
  zone.addEventListener('wheel', ev => {
    if (!lecture || (lu <= 0 && ev.deltaY < 0)) return;                 // au tout début de la page, la molette remonte vers la scène d'avant
    ev.preventDefault();
    if (rideau >= 1 && ev.deltaY > 0) { if (performance.now() > ouverte + 1400) porte.querySelector('a').click(); return; }   // la porte est là : continuer, c'est entrer
    mener(ev.deltaY / 5200);
  }, { passive: false });
  let doigtY = null;
  toile.addEventListener('pointerdown', ev => { if (lecture) { doigtY = ev.clientY; toile.setPointerCapture(ev.pointerId); } });
  toile.addEventListener('pointermove', ev => { if (doigtY !== null) { mener((doigtY - ev.clientY) / 1100); doigtY = ev.clientY; } });
  for (const fin of ['pointerup', 'pointercancel']) toile.addEventListener(fin, () => { doigtY = null; });
  // Un appui sur l'ordinateur le ferme et le rouvre
  const rayon = new THREE.Raycaster(), doigt = new THREE.Vector2();
  const devant = ev => {
    const i = Math.round(la - REPOS), o = gl?.postes[i]; if (!o || trajet || lecture || Math.abs(la - i - REPOS) > .01) return null;
    const c = toile.getBoundingClientRect(); doigt.set((ev.clientX - c.left) / c.width * 2 - 1, 1 - (ev.clientY - c.top) / c.height * 2); rayon.setFromCamera(doigt, gl.camera);
    return rayon.intersectObject(o.tout).length ? i : null;
  };
  toile.addEventListener('pointermove', ev => { if (!lecture) toile.style.cursor = devant(ev) === null ? '' : 'pointer'; else toile.style.cursor = ''; });
  toile.addEventListener('click', ev => { const i = devant(ev); if (i !== null) { gl.postes[i].basculer(); lancer(); } });
  // La boucle : elle mène le trajet, la lecture, la matrice et l'entrée ; elle s'arrête hors de l'écran
  function boucle(t) {
    image = 0; if (!visible || !gl) return;
    const dt = Math.min(.05, (t - avant) / 1000 || .016); avant = t;
    if (trajet) { const k = borne((t - trajet.debut) / trajet.duree), e = k < .5 ? 4 * k * k * k : 1 - (2 - 2 * k) ** 3 / 2; la = lerp(trajet.de, trajet.a, e); if (k === 1) { const { fini } = trajet; trajet = null; fini(); } }
    if (lecture) { if (t > main && doigtY === null) lu = CALME ? 1 : borne(lu + dt / 12); if (lu >= 1) { if (rideau < 1) ouverte = t; rideau = CALME ? 1 : borne(rideau + dt / 1.1); } else if (lu < .97) rideau = borne(rideau - dt / .5); }
    if (entree) part = borne((t - entree) / 1000 / DUREE);
    dessiner(CALME ? 8 : t / 1000, CALME ? 1 : dt);
    if (part === 1) arriver();
    if (!CALME || (lecture && rideau < 1) || gl.postes.some(o => o.bouge)) image = requestAnimationFrame(boucle);
  }
  const lancer = () => { if (!image && visible && gl) { avant = performance.now(); image = requestAnimationFrame(boucle); } };
  addEventListener('resize', () => { tailler(); lancer(); });
  new IntersectionObserver(([e]) => { if (e.isIntersecting) { proche = true; monter(); } }, { rootMargin: '100% 0px' }).observe(zone);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) lancer(); }).observe(zone);
  aLEcran(zone, async ici => { if (!ici || jouee) return; jouee = true; teinter(0); monter(); await attendre(120); aller(REPOS, 2600); }, .55);
})();
