// Le bouquet : de vraies photos, et un peu de physique. Un ballon flotte : l'air le porte et le freine, il a son élan, et penche dans le sens où il part. Une cordelette tressée (moteurs/cordelette.js)
// le tient au nœud du coffret ; elle sort toujours du centre du ballon, par-dessous (pour le cœur, de sa pointe), et suit avec son poids.
//   suivre     les petits ballons vont vers le curseur, sur une courte distance ; le S garde sa place à lui : ils s'arrêtent avant de le toucher
//   appui      un ballon touché fait un vrai tour sur lui-même (moteurs/volume.js), à droite, puis à gauche au suivant, et ainsi de suite ; le coffret, lui, ouvre le cadeau
//   couleur    une pastille demande la photo du S dans sa couleur : elle se télécharge à ce moment-là, puis monte sur l'ancienne
// Mesures en centièmes de la largeur du bouquet, les mêmes que dans piece.css. La physique avance par pas fixes : le même mouvement sur tous les écrans, à 60 ou 120 images par seconde.
// Mouvement réduit : le bouquet posé, immobile. Tout s'arrête hors de l'écran.
{
  const zone = document.querySelector('.ballon'), bouquet = zone.querySelector('.ballon__bouquet'), toile = zone.querySelector('.ballon__fils'), plume = toile.getContext('2d'), coffret = zone.querySelector('.ballon__coffret');
  const pastilles = [...zone.querySelectorAll('.ballon__feuilles button')], photos = [...zone.querySelectorAll('.est-s img')];
  const NOEUD = { x: 49.8, y: 83 }, AIR = 2.2, SUIT = 5, PAS = 1 / 120, MARGE = .12;   // où se nouent les cordelettes ; l'air laissé autour du S ; jusqu'où un petit ballon suit le curseur ; le pas de la physique ; la marge de la toile
  // Chaque ballon : sa tresse ; le centre de son bas, relevé dans la photo (en parts de sa largeur et de sa hauteur, depuis son milieu) ; son épaisseur ; sa légèreté ; le mou de sa cordelette
  const REGLES = [
    { tresse: 'mer', bas: [-.004, .482], epais: .2, vif: 1.9, mou: 1.05 },
    { tresse: 'or', bas: [-.002, .372], epais: .3, vif: 2.3, mou: 1.06 },
    { tresse: 'corail', bas: [-.02, .47], epais: .32, vif: 2.6, mou: 1.12 },
    { tresse: 'nacre', bas: [0, .478], epais: .3, vif: 2.9, mou: 1.12 },
  ];
  const ballons = [...zone.querySelectorAll('.ballon__un')].map((el, i) => {
    const s = getComputedStyle(el), n = v => +s.getPropertyValue(v) || 1, l = n('--l'), h = l / n('--r'), r = REGLES[i], x0 = n('--x'), y0 = n('--y'), photo = el.querySelector('img');
    PAQUET.image(photo.getAttribute('src')).then(a => el.style.setProperty('--forme', `url("${a.startsWith('data:') ? a : new URL(a, document.baseURI)}")`));
    const long = Math.hypot(x0 + r.bas[0] * l - NOEUD.x, y0 + r.bas[1] * h - NOEUD.y) * r.mou;
    return { ...r, el, photo, x0, y0, l, h, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, tour: 0, vt: 0, but: 0, volume: null, vue: null, corde: CORDELETTE.creer({ image: `images/ballon/cordelette-${r.tresse}.webp`, epais: 1.15, long, phase: i * 1.7 }) };
  }), [grand] = ballons;
  const souris = { x: 0, y: 0, la: 0, sx: NOEUD.x, sy: 40, ici: 0 };      // le curseur ; et sa trace adoucie, que les ballons suivent
  let image = 0, avant = 0, du = 0, temps = 0, monte = CALME ? 1 : 0, ici = 0;

  // --- Un pas de physique ---
  function avancer(h) {
    temps += h; monte += (1 - monte) * (1 - Math.exp(-h * 2.2));
    const k = 1 - Math.exp(-h * 5); souris.sx += (souris.x - souris.sx) * k; souris.sy += (souris.y - souris.sy) * k; souris.ici += (souris.la - souris.ici) * (1 - Math.exp(-h * 3));
    ballons.forEach((b, i) => {
      // Où l'air le porte : une dérive lente, et le curseur, qui l'attire
      const dx = (souris.sx - b.x0) / 30, dy = (souris.sy - b.y0) / 30, l = Math.max(1, Math.hypot(dx, dy)), part = souris.ici * (i ? SUIT : 1.1);
      const bx = Math.sin(temps * .53 + i * 2.1) * .8 + Math.sin(temps * .21 + i) * .5 + dx / l * part, by = Math.cos(temps * .41 + i * 1.6) * .9 + dy / l * part;
      b.vx += ((bx - b.x) * b.vif ** 2 - b.vx * b.vif * 1.25) * h; b.vy += ((by - b.y) * b.vif ** 2 - b.vy * b.vif * 1.25) * h; b.x += b.vx * h; b.y += b.vy * h;
      // Retenu par le bas, il penche dans le sens où il part, et se redresse en se balançant
      b.va += ((Math.max(-11, Math.min(11, b.vx * .9 + b.x * .35)) + Math.sin(temps * .47 + i) * 1.1 - b.a) * 15 - b.va * 4.2) * h; b.a += b.va * h;
      b.vt += ((b.but - b.tour) * 11 - b.vt * 5) * h; b.tour += b.vt * h;
      if (i) {                                                            // la place du S : son bord, où qu'il soit et même penché
        const bord = grand.l / 2 + Math.abs(Math.sin(grand.a * Math.PI / 180)) * grand.h / 2 + AIR + b.l / 2, cote = b.x0 < grand.x0 ? -1 : 1, libre = cote * (b.x0 + b.x - grand.x0 - grand.x) - bord;
        if (libre < 0) { b.x -= cote * libre; if (b.vx * cote < 0) b.vx *= -.2; }
      }
    });
    const bas = descente(); ballons.forEach(b => {
      const r = b.a * Math.PI / 180, x = b.bas[0] * b.l * Math.cos(b.tour), y = b.bas[1] * b.h; b.corde.avancer(h, temps, { x: b.x0 + b.x + x * Math.cos(r) - y * Math.sin(r), y: b.y0 + b.y + bas + x * Math.sin(r) + y * Math.cos(r), angle: r }, { x: NOEUD.x, y: NOEUD.y + bas });
    });
  }
  const descente = () => (1 - monte) * 150;                               // le bouquet monte du bas, une fois

  // --- Une image ---
  function dessiner() {
    const bas = descente(), u = bouquet.clientWidth / 100, r = Math.min(devicePixelRatio || 1, 2), l = Math.round(bouquet.clientWidth * (1 + 2 * MARGE) * r), h = Math.round(bouquet.clientHeight * (1 + 2 * MARGE) * r); if (!u) return;
    if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; }
    plume.setTransform(1, 0, 0, 1, 0, 0); plume.clearRect(0, 0, l, h); ballons.forEach(b => b.corde.peindre(plume, u * r, bouquet.clientWidth * MARGE * r, bouquet.clientHeight * MARGE * r));
    ballons.forEach(b => {
      b.el.style.transform = `translate(${(b.x * u).toFixed(2)}px,${((b.y + bas) * u).toFixed(2)}px) rotate(${b.a.toFixed(2)}deg)`;
      const tourne = b.volume && (Math.abs(b.but - b.tour) > .004 || Math.abs(b.vt) > .02);
      if (tourne) { const L = Math.round(b.l * u * r * (1 + 2 * VOLUME.MARGE)), H = Math.round((b.h + 2 * VOLUME.MARGE * b.l) * u * r); if (b.vue.width !== L || b.vue.height !== H) { b.vue.width = L; b.vue.height = H; } moteur.peindre(b.volume, b.tour, b.vue); }
      b.el.classList.toggle('tourne', !!tourne);
    });
    coffret.style.transform = `translateY(${(bas * u).toFixed(2)}px) rotate(${(Math.sin(temps * .53 - .7) * .9 + grand.x * .2).toFixed(2)}deg)`;
  }
  const tourner = t => { image = requestAnimationFrame(tourner); du = Math.min(.05, du + (t - avant) / 1000); avant = t; for (; du >= PAS; du -= PAS) avancer(PAS); dessiner(); };

  zone.addEventListener('pointermove', ev => { const c = bouquet.getBoundingClientRect(), u = c.width / 100; souris.x = (ev.clientX - c.left) / u; souris.y = (ev.clientY - c.top) / u; if (!souris.la && souris.ici < .05) { souris.sx = souris.x; souris.sy = souris.y; } souris.la = 1; });
  zone.addEventListener('pointerleave', () => { souris.la = 0; });

  // --- Le tour sur lui-même : le volume se prépare quand on s'approche du ballon, une fois par photo ---
  let moteur; const volumes = {};
  const preparer = b => { const photo = b === grand ? photos[ici] : b.photo, nom = photo.getAttribute('src'); moteur ??= VOLUME.ouvrir(); if (!moteur) return null; return volumes[nom] ??= PAQUET.image(nom).then(a => moteur.poser(a, b.epais)); };
  ballons.forEach(b => {
    b.vue = document.createElement('canvas'); b.vue.className = 'ballon__tour'; const m = VOLUME.MARGE * 100, v = m * b.l / b.h; Object.assign(b.vue.style, { left: `${-m}%`, top: `${-v}%`, width: `${100 + 2 * m}%`, height: `${100 + 2 * v}%` }); b.el.append(b.vue); let sens = 1;
    b.el.addEventListener('pointerenter', () => { if (!CALME) preparer(b); });
    b.el.addEventListener('click', async () => { if (CALME) return; b.volume = await preparer(b); if (!b.volume) return; b.but += sens * 2 * Math.PI; b.vt += sens * 2; b.vy -= 5; b.vx += sens * 2.5; sens = -sens; });
  });

  // --- La couleur du S ---
  const marquer = i => pastilles.forEach((p, j) => { p.setAttribute('aria-pressed', i === j); p.removeAttribute('aria-busy'); });
  const venir = async i => { const im = photos[i]; if (im.dataset.src) { im.src = im.dataset.src; delete im.dataset.src; } await im.decode().catch(() => {}); return im; };
  let voulue = 0;
  pastilles.forEach((p, i) => {
    ['pointerenter', 'focus'].forEach(e => p.addEventListener(e, () => venir(i)));
    p.addEventListener('click', async () => {
      if (i === voulue) return; voulue = i; p.setAttribute('aria-busy', true); const im = await venir(i); if (i !== voulue) return;
      marquer(i); photos.forEach((x, j) => { x.classList.toggle('est-la', j === ici); x.classList.remove('arrive'); }); void im.offsetWidth; im.classList.add('arrive'); ici = i; grand.vy -= 6; grand.va += 18;
      im.onanimationend = () => { if (ici === i) photos.forEach((x, j) => { x.classList.toggle('est-la', j === i); x.classList.remove('arrive'); }); }; if (CALME) im.onanimationend();
    });
  });
  marquer(0); photos[0].classList.add('est-la');

  for (let n = 0; n < (CALME ? 600 : 60); n++) avancer(PAS);              // les corps prennent leur place avant qu'on les voie
  if (!CALME) monte = 0; dessiner();
  new ResizeObserver(dessiner).observe(bouquet);
  new IntersectionObserver(([e]) => { cancelAnimationFrame(image); if (!e.isIntersecting) return; if (CALME) { setTimeout(dessiner, 400); return; } avant = performance.now(); image = requestAnimationFrame(tourner); }, { threshold: .05 }).observe(zone);
  aLEcran(zone, vu => vu && zone.classList.add('est-jouee'), .4);
}
