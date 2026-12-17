// Le bouquet : chaque ballon (outils/3DWEB/moteurs/ballons.js) et son fil forment un groupe qui se balance autour du nœud du paquet, comme de vrais ballons attachés.
//   arriver    le bouquet monte du bas et se pose, une fois
//   appui      un ballon touché s'écrase un peu, tourne et revient ; le paquet, lui, ouvre ce que le bouton ouvre
//   feuille    une pastille change la couleur du S, qui fait un tour pendant que la couleur passe
// Le brief donne les couleurs (feuilles : nom, ton). Mouvement réduit : une seule image. La toile s'arrête hors de l'écran.
{
  const zone = document.querySelector('.ballon'), toile = zone.querySelector('.ballon__toile'), appel = zone.querySelector('.ballon__appel'), pastilles = [...zone.querySelectorAll('.ballon__feuilles button')];
  const jeton = nom => getComputedStyle(zone).getPropertyValue('--' + nom).trim();
  // Le tracé du S, celui de l'icône « s-sea », dans un cadre de 16
  const S = [[11.2, 4.32], [9.92, 2.08, 4.8, 2.08, 4.8, 5.28], [4.8, 8.32, 11.2, 7.68, 11.2, 10.88], [11.2, 14.08, 5.76, 14.08, 4.64, 11.52]];
  const NOEUD = [0, -10.6, 0], souris = { x: 0, y: 0, cx: 0, cy: 0 };
  let gl = null, visible = false, image = 0, avant = 0, temps = 0, montee = CALME ? 1 : 0;

  function monter() {
    let rendu; try { rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, alpha: true }); } catch { return; }
    rendu.toneMapping = THREE.ACESFilmicToneMapping; rendu.toneMappingExposure = .98;
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 1, 200), bouquet = new THREE.Group(); scene.add(bouquet); scene.environment = BALLON.studio(rendu);
    const fil = new THREE.MeshStandardMaterial({ color: jeton('lagon') || '#74bdb6', roughness: .5 });
    const ballons = [
      { forme: BALLON.lettre(S, 1.62), ton: pastilles[0].dataset.ton, en: [0, 2, 0], tourne: -.2, elan: 1 },
      { forme: BALLON.etoile(2.9), ton: '#f5b63f', epaisseur: 1.15, en: [8, 5.4, -3], tourne: -.42, elan: 1.5 },
      { forme: BALLON.coeur(2.1), ton: jeton('corail') || '#e8805f', epaisseur: 1.05, en: [-7.4, -1.2, -2], tourne: .4, elan: 1.8 },
      { forme: BALLON.rond(1.7), ton: '#f3f6f7', epaisseur: 1.25, en: [6.3, -2.2, 1.5], tourne: -.3, elan: 2.1 },
    ].map((b, i) => {
      const groupe = new THREE.Group(), corps = new THREE.Group(), feuille = new THREE.Mesh(BALLON.gonfler(b.forme, { epaisseur: b.epaisseur }), BALLON.metal(b.ton)); groupe.position.set(...NOEUD); bouquet.add(groupe);
      const en = b.en.map((v, k) => v - NOEUD[k]); corps.position.set(...en); corps.add(feuille); groupe.add(corps); feuille.userData.rang = i;
      const c = Math.cos(b.tourne), [bx, by] = b.forme.bas; groupe.add(new THREE.Mesh(BALLON.ruban([en[0] + bx * c, en[1] + by - .1, en[2] - bx * Math.sin(b.tourne)], [0, .4, 0], i ? .9 : .5), fil));
      return { ...b, groupe, corps, feuille, x: 0, v: 0, tour: 0, vt: 0, vers: new THREE.Color(b.ton) };
    });
    // Le paquet : une boîte aux coins doux, son ruban en croix, un nœud de deux boucles gonflées
    const paquet = new THREE.Group(), carton = new THREE.MeshPhysicalMaterial({ color: jeton('accent'), roughness: .42, clearcoat: .5, envMapIntensity: .9 }), satin = new THREE.MeshPhysicalMaterial({ color: '#ffe9d6', roughness: .34, clearcoat: .4, envMapIntensity: .9 });
    const pave = (l, h, p, r, m, y) => { const o = new THREE.Mesh(new THREE.RoundedBoxGeometry(l, h, p, 5, r), m); o.position.y = y; paquet.add(o); return o; };
    pave(3.9, 2.9, 3.9, .22, carton, -2.1); pave(4.2, .85, 4.2, .2, carton, -.55); pave(.8, 3.95, 4.28, .06, satin, -1.62).scale.y = .985; pave(4.28, 3.95, .8, .06, satin, -1.62).scale.y = .985;
    const boucle = new THREE.TorusGeometry(.74, .24, 20, 48); for (const [c, d] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { const o = new THREE.Mesh(boucle, satin); o.position.set(c * .8 * (1 - d), .42 - d * .1, c * .8 * d); o.scale.set(1.2, .74, 1.7); o.rotation.set(0, d * -Math.PI / 2 + c * .2, c * .5); paquet.add(o); }
    const coeur = new THREE.Mesh(new THREE.SphereGeometry(.42, 24, 16), satin); coeur.position.y = .22; paquet.add(coeur); paquet.position.set(...NOEUD); paquet.rotation.y = .5; bouquet.add(paquet);
    gl = { rendu, scene, camera, bouquet, ballons, paquet }; tailler();
  }

  function tailler() {
    const { rendu, camera } = gl, l = toile.clientWidth, h = toile.clientHeight, debout = l <= h; if (!l || !h) return;
    rendu.setPixelRatio(Math.min(devicePixelRatio, debout ? 1.75 : 2)); rendu.setSize(l, h, false); camera.aspect = l / h;
    // Le bouquet entier (24 de haut, 22 de large) tient dans sa part de la scène : la moitié droite, ou le haut sur un téléphone
    const tan = Math.tan(13 * Math.PI / 180), part = debout ? .58 : .84, large = debout ? .92 : .47; gl.loin = Math.max(24.5 / part / 2 / tan, 22 / large / 2 / tan / camera.aspect); camera.position.z = gl.loin;
    const vue = 2 * tan * gl.loin; gl.place = [debout ? 0 : vue * camera.aspect * .225, (debout ? .145 : -.02) * vue + 2.6]; camera.updateProjectionMatrix(); dessiner(performance.now());
  }

  function dessiner(maintenant) {
    const { rendu, scene, camera, bouquet, ballons, paquet } = gl, dt = Math.min(.033, (maintenant - avant) / 1000 || 0); avant = maintenant; temps += dt;
    if (visible) montee += (1 - montee) * (1 - Math.exp(-dt * 2.1));
    souris.cx += (souris.x - souris.cx) * (1 - Math.exp(-dt * 3.5)); souris.cy += (souris.y - souris.cy) * (1 - Math.exp(-dt * 3.5));
    bouquet.position.set(gl.place[0], gl.place[1] - (1 - montee) * 30 + Math.sin(temps * .8) * .22, 0); bouquet.rotation.set(souris.cy * .09, souris.cx * .3, 0);
    ballons.forEach((b, i) => {
      b.v += (-b.x * 130 - b.v * 7) * dt; b.x += b.v * dt; b.vt += (-b.tour * 26 - b.vt * 4.2) * dt; b.tour += b.vt * dt;
      b.groupe.rotation.z = Math.sin(temps * .62 * (1 + i * .13) + i * 2.1) * .022 * b.elan - souris.cx * .025 * b.elan; b.groupe.rotation.x = Math.cos(temps * .5 + i * 1.7) * .02 * b.elan;
      b.corps.rotation.y = b.tourne + Math.sin(temps * .55 + i * 1.3) * .16 + souris.cx * .22 + b.tour; b.corps.scale.set(1 - b.x * .5, 1 - b.x * .5, 1 + b.x);
      b.feuille.material.color.lerp(b.vers, 1 - Math.exp(-dt * 4.5));
    });
    paquet.rotation.z = Math.sin(temps * .62 - .6) * .035; rendu.render(scene, camera);
  }
  const tourner = t => { image = requestAnimationFrame(tourner); dessiner(t); };

  // Ce qu'on touche : un ballon, ou le paquet
  const rayon = new THREE.Raycaster(), sous = ev => {
    const c = toile.getBoundingClientRect(); rayon.setFromCamera(new THREE.Vector2((ev.clientX - c.left) / c.width * 2 - 1, 1 - (ev.clientY - c.top) / c.height * 2), gl.camera);
    if (rayon.intersectObject(gl.paquet, true).length) return 'paquet'; return rayon.intersectObjects(gl.ballons.map(b => b.feuille))[0]?.object.userData.rang;
  };
  toile.addEventListener('click', ev => { const quoi = gl && sous(ev); if (quoi === 'paquet') appel.click(); else if (quoi >= 0) { const b = gl.ballons[quoi]; b.v -= 4.4; b.vt += (ev.clientX > innerWidth / 2 ? 1 : -1) * 5; } });
  zone.addEventListener('pointermove', ev => {
    const c = zone.getBoundingClientRect(); souris.x = (ev.clientX - c.left) / c.width * 2 - 1; souris.y = (ev.clientY - c.top) / c.height * 2 - 1;
    if (gl && ev.target === toile && ev.pointerType === 'mouse') toile.style.cursor = sous(ev) === undefined ? '' : 'pointer';
  });
  zone.addEventListener('pointerleave', () => { souris.x = souris.y = 0; });
  const marquer = i => pastilles.forEach((b, j) => b.setAttribute('aria-pressed', i === j)); marquer(0);
  pastilles.forEach((b, i) => b.addEventListener('click', () => { if (b.getAttribute('aria-pressed') === 'true') return; marquer(i); if (!gl) return; const s = gl.ballons[0]; s.vers.set(b.dataset.ton); if (CALME) { s.feuille.material.color.copy(s.vers); dessiner(performance.now()); } else { s.tour -= 2 * Math.PI; s.v -= 2; } }));

  monter();
  if (gl) {
    new ResizeObserver(tailler).observe(toile);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; cancelAnimationFrame(image); if (visible && !CALME) { avant = performance.now(); image = requestAnimationFrame(tourner); } }, { threshold: .05 }).observe(zone);
  }
  aLEcran(zone, vu => vu && zone.classList.add('est-jouee'), .4);
}
