// Le bouquet : de vraies photos, et un peu de physique. Un ballon flotte : l'air le porte et le freine, il a son élan, et penche dans le sens où il part. Une cordelette tressée (moteurs/cordelette.js)
// le tient au nœud du coffret ; elle sort toujours du centre du ballon, par-dessous (pour le cœur, de sa pointe), et suit avec son poids.
//   suivre     les petits ballons vont vers le curseur, sur une courte distance ; le S garde sa place à lui : ils s'arrêtent avant de le toucher
//   appui      un ballon touché fait un vrai tour sur lui-même (moteurs/volume.js), à droite, puis à gauche au suivant, et ainsi de suite
//   ouvrir     le coffret : le nœud de satin se défait comme un lacet et glisse de chaque côté, les cordelettes se libèrent et les ballons s'envolent ; le couvercle se soulève et se pose à côté, et le livre sort de la boîte (moteurs/livre-du-coffret.js).
//   prénom     le visiteur l'écrit dans la capsule : il s'écrit en même temps sur la couverture ; l'événement « visiteur:prenom » le donne aux autres pièces (la maquette ne le redemande pas)
//   livre      validé, ou le livre touché, il s'ouvre ; on lit sa page, puis elle devient le cadeau par une extension (socle/fenetres.js). Quand on quitte la scène, tout reprend sa place
//   couleur    une pastille demande la photo du S dans sa couleur : elle se télécharge à ce moment-là, puis monte sur l'ancienne
// Mesures en centièmes de la largeur du bouquet, les mêmes que dans piece.css. La physique avance par pas fixes : le même mouvement sur tous les écrans, à 60 ou 120 images par seconde.
// Mouvement réduit : le bouquet posé, immobile. Tout s'arrête hors de l'écran.
{
  const zone = document.querySelector('.ballon'), bouquet = zone.querySelector('.ballon__bouquet'), toile = zone.querySelector('.ballon__fils'), plume = toile.getContext('2d'), coffret = zone.querySelector('.ballon__coffret'), livre = zone.querySelector('.ballon__livre'), vue = zone.querySelector('.ballon__vue'), carte = zone.querySelector('.ballon__prenom'), prenom = carte.elements.prenom;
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
  let image = 0, etat = 'ferme', envol = 0, envole = 0, noue = true, grandi = 0, avant = 0, du = 0, temps = 0, monte = CALME ? 1 : 0, ici = 0;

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
    grandi += ((etat !== 'ferme' && envol > 40 ? 1 : 0) - grandi) * (1 - Math.exp(-h * 3.2));
    if (envole) { envole += 95 * h; envol = Math.min(260, envol + envole * h); }
    const bas = descente() - envol; if (envol < 260) ballons.forEach(b => {
      const r = b.a * Math.PI / 180, x = b.bas[0] * b.l * Math.cos(b.tour), y = b.bas[1] * b.h; b.corde.avancer(h, temps, { x: b.x0 + b.x + x * Math.cos(r) - y * Math.sin(r), y: b.y0 + b.y + bas + x * Math.sin(r) + y * Math.cos(r), angle: r }, noue ? { x: NOEUD.x, y: NOEUD.y + bas } : null);
    });
  }
  const descente = () => (1 - monte) * 150;                               // le bouquet monte du bas, une fois

  // --- Une image ---
  function dessiner() {
    const sol = descente(), bas = sol - envol, u = bouquet.clientWidth / 100, r = Math.min(devicePixelRatio || 1, 2), l = Math.round(bouquet.clientWidth * (1 + 2 * MARGE) * r), h = Math.round(bouquet.clientHeight * (1 + 2 * MARGE) * r); if (!u) return;
    if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; }
    plume.setTransform(1, 0, 0, 1, 0, 0); plume.clearRect(0, 0, l, h); if (envol < 260) ballons.forEach(b => b.corde.peindre(plume, u * r, bouquet.clientWidth * MARGE * r, bouquet.clientHeight * MARGE * r)); if (etat !== 'ferme') peindreLivre();
    ballons.forEach(b => {
      b.el.style.transform = `translate(${(b.x * u).toFixed(2)}px,${((b.y + bas) * u).toFixed(2)}px) rotate(${b.a.toFixed(2)}deg)`;
      const tourne = b.volume && (Math.abs(b.but - b.tour) > .004 || Math.abs(b.vt) > .02);
      if (tourne) { const L = Math.round(b.l * u * r * (1 + 2 * VOLUME.MARGE)), H = Math.round((b.h + 2 * VOLUME.MARGE * b.l) * u * r); if (b.vue.width !== L || b.vue.height !== H) { b.vue.width = L; b.vue.height = H; } moteur.peindre(b.volume, b.tour, b.vue); }
      b.el.classList.toggle('tourne', !!tourne);
    });
    coffret.style.transform = `translate(${(-5 * grandi * u).toFixed(2)}px,${((sol - 24 * grandi) * u).toFixed(2)}px) scale(${(1 + .42 * grandi).toFixed(4)}) rotate(${(etat === 'ferme' ? Math.sin(temps * .53 - .7) * .9 + grand.x * .2 : 0).toFixed(2)}deg)`;   // les ballons partis, la boîte vient au milieu, plus grande
  }
  const tourner = t => { image = requestAnimationFrame(tourner); const dt = (t - avant) / 1000; du = Math.min(.05, du + dt); avant = t; for (; du >= PAS; du -= PAS) avancer(PAS); if (etat !== 'ferme') tome?.avancer(Math.min(.05, dt)); dessiner(); };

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

  // --- L'ouverture du coffret : ses morceaux descendent quand la scène est là, puis tout se joue dans l'ordre ---
  const noeud = zone.querySelector('.ballon__noeud'), encre = noeud.getContext('2d'), planche = new Image(), VUES = 36, RANG = 6, DENOUE = 1400;   // la planche du nœud : ses images, combien par ligne (ruban.py), et sa durée
  const un = q => coffret.querySelector(q), tous = q => [...coffret.querySelectorAll(q)];
  let morceaux; const apporter = () => morceaux ??= Promise.all(tous('[data-src]').map(im => { im.src = im.dataset.src; return im.decode(); }).concat(relier(), (planche.src = noeud.dataset.planche, planche.decode())));
  let encours = null;
  const jouer = (el, images, duration, delay = 0, easing = 'cubic-bezier(.5,0,.3,1)') => el.animate(images, { duration, delay, easing, fill: 'both' });
  const soulever = () => jouer(un('.couvercle'), [{ transform: 'none', zIndex: 3 }, { transform: 'translate(3%,-30%) rotate(-7deg)', zIndex: 3, offset: .36, easing: 'cubic-bezier(.4,0,.5,1)' }, { transform: 'translate(44%,-24%) rotate(8deg) scale(.97)', zIndex: 0, offset: .66, easing: 'cubic-bezier(.4,0,.6,1)' }, { transform: 'translate(56%,37%) rotate(17deg) scale(.95)', zIndex: 0 }], 1050);   // le couvercle se lève, passe derrière, et se pose à côté
  const denouer = () => {
    const debut = performance.now(), l = noeud.width = planche.naturalWidth / RANG, h = noeud.height = planche.naturalHeight / (VUES / RANG);
    (function pas(t) { const v = Math.floor(Math.max(0, t - debut) / DENOUE * VUES); encre.clearRect(0, 0, l, h); if (v >= VUES) return; encre.drawImage(planche, v % RANG * l, Math.floor(v / RANG) * h, l, h, 0, 0, l, h); requestAnimationFrame(pas); })(debut);
  };
  const ouvrirCoffret = () => encours ??= (async () => {
    try { await apporter(); } catch { return; }
    etat = 'ouvre'; coffret.classList.add('s-ouvre'); if (CALME) { coffret.classList.replace('s-ouvre', 's-ouvert'); soulever().finish(); tome?.finir(false); envol = 260; grandi = 1; etat = 'ouvert'; dessiner(); poser(); return; }
    ballons.forEach((b, i) => { b.vy -= 9 + i * 2; });                    // les ballons tirent
    denouer(); await attendre(DENOUE * .5); noue = false; envole = 12;    // le nœud s'ouvre : les cordelettes glissent dehors, les ballons partent, leurs bouts pendent
    await attendre(DENOUE * .43); coffret.classList.add('s-ouvert'); coffret.classList.remove('s-ouvre');
    soulever();
    await attendre(420); if (tome) await tome.sortir(); etat = 'ouvert'; poser();
  })();
  const refermer = () => {
    if (!encours || etat !== 'ouvert') return; encours = null; etat = 'ferme'; lu++; envol = envole = 0; noue = true; if (CALME) grandi = 0; monte = CALME ? 1 : .6; coffret.classList.remove('s-ouvre', 's-ouvert');
    tome?.ranger(); peindreLivre(); livre.hidden = true; livre.classList.remove('est-ouvert'); delete livre.dataset.ouvre; proposer(false);
    coffret.querySelectorAll('*').forEach(el => el.getAnimations().filter(a => !(a instanceof CSSAnimation)).forEach(a => a.cancel()));
  };

  // --- Le livre : fermé devant nous, il attend un prénom ; ouvert, sa page de droite montre la page d'accueil du visiteur, et devient le cadeau. Sans WebGL, le coffret ouvert mène droit au cadeau ---
  const MODELE_LIVRE = { page: [350, 460], chasse: 7, angle: 16, epaisseur: .06, finesse: 3, couverture: { taille: 58, police: 'Pacifico', encre: '#fdf3df', couture: '#9fe0e666' }, papier: { fond: '#fffdf8', encre: '#0d2026', tranche: '#e9dfcf' }, ruban: { largeur: 9, depasse: 26 } };
  const nomme = () => { const nom = prenom.value.trim(); return nom && nom[0].toLocaleUpperCase('fr') + nom.slice(1); };
  const lettres = (x, texte, taille, y, place) => { x.font = `${taille}px Pacifico`; x.font = `${taille * Math.min(1, place / x.measureText(texte).width)}px Pacifico`; x.fillText(texte, 172, y); };
  const page = dessin => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 343 * 3; c.height = 446 * 3; x.scale(3, 3); x.textAlign = 'center'; dessin(x, x.fillStyle = jeton('encre')); return c; }, jeton = nom => getComputedStyle(zone).getPropertyValue('--' + nom).trim();
  const ecrire = nom => ({
    titre: nom ? `Pour ${nom}` : 'Pour toi',
    gauche: page(x => { lettres(x, nom || 'Pour toi', 50, 208, 250); x.fillStyle = jeton('accent'); lettres(x, 'Voilà ta page', 27, 260, 250); }),
    // Sa page d'accueil, en petit : la fenêtre, ses vagues, son nom, son bouton
    droite: page(x => {
      const forme = (d, ton) => { x.fillStyle = jeton(ton); x.fill(new Path2D(d)); }, boite = (a, b, l, h, r) => { x.beginPath(); x.roundRect(a, b, l, h, r); };
      x.save(); boite(38, 58, 267, 330, 18); x.fillStyle = '#fff'; x.fill(); x.clip();
      forme('M38 58H305V196C266 220 236 178 186 198S96 226 38 200Z', 'ecume'); forme('M38 182C96 210 140 158 194 176S272 196 305 172V196C266 220 236 178 186 198S96 226 38 200Z', 'mer');
      x.fillStyle = '#fff'; x.beginPath(); x.arc(248, 114, 20, 0, 7); x.fill(); x.restore();
      boite(38, 58, 267, 330, 18); x.strokeStyle = jeton('ecume'); x.lineWidth = 1.5; x.stroke(); [52, 65, 78].forEach((a, i) => { x.globalAlpha = [1, .5, .25][i]; x.fillStyle = jeton('encre'); x.beginPath(); x.arc(a + 4, 75, 4, 0, 7); x.fill(); });
      x.globalAlpha = 1; lettres(x, nom ? `Chez ${nom}` : 'Chez toi', 36, 262, 214); x.globalAlpha = .13; boite(94, 282, 156, 9, 5); x.fill(); boite(116, 300, 112, 9, 5); x.fill(); x.globalAlpha = 1; boite(112, 328, 120, 38, 14); x.fill();
      x.strokeStyle = '#fff'; x.lineWidth = 3; x.lineCap = x.lineJoin = 'round'; x.stroke(new Path2D('M160 347H184M175 338 184 347 175 356'));
    }),
  });
  let tome = null, relie = null, lu = 0;                               // lu : change quand on quitte la scène, pour qu'une suite en cours s'arrête là
  const relier = () => relie ??= (async () => {
    const lire = async nom => { const im = new Image(); im.src = await PAQUET.image(`images/ballon/${nom}.webp`); await im.decode(); return im; };
    try { const [toile, marque] = await Promise.all(['livre-soie', 'livre-cordon'].map(lire)), l = LIVRE.creer({ toile: vue, matieres: { toile, marque }, modele: MODELE_LIVRE, ecrire, large: 100 * (1 + 2 * MARGE) }); await l.habiller(''); tome = l; } catch (e) { console.warn(`Le livre reste dans sa boîte : ${e.message}`); }
  })();
  // Un point du coffret (en parts de sa photo), là où il est à cet instant, dans les mesures du bouquet : il grandit autour du nœud, à 49,76 et 82,98 (piece.css), comme dessiner() le pose
  const coin = (x, y) => { const k = 1 + .42 * grandi; return [49.76 + (x - .52) * 38 * k - 5 * grandi, 82.98 + (y - .21) * 38 * k + descente() - 24 * grandi]; };
  const DEVANT = [[0, .37], [.09, .374], [.284, .539], [.31, .545], [.908, .476], [1, .476]];   // le bord de la boîte, de gauche à droite, comme .devant (piece.css)
  function peindreLivre() {
    if (!tome) return;
    const [bx, by] = coin(.57, .51), s = getComputedStyle(bouquet), dans = (x, y) => [x - 50, y - 57];
    vue.style.clipPath = tome.dehors ? '' : `polygon(0 0,100% 0,${DEVANT.toReversed().map(p => { const [x, y] = coin(...p); return `${((x / 100 + MARGE) / (1 + 2 * MARGE) * 100).toFixed(2)}% ${((y / 114 + MARGE) / (1 + 2 * MARGE) * 100).toFixed(2)}%`; }).join()})`;
    const [x, y] = dans(bx, by), [dx, dy] = dans(50, +s.getPropertyValue('--livre-y'));
    tome.peindre({ depart: { x, y }, but: { x: dx, y: dy, h: +s.getPropertyValue('--livre-haut') }, regard: { x: souris.ici * Math.max(-1, Math.min(1, (souris.sx - 50) / 60)), y: souris.ici * Math.max(-1, Math.min(1, (souris.sy - 50) / 60)) } });
  }
  const proposer = oui => { carte.classList.toggle('est-la', oui); carte.inert = !oui; };
  const poser = () => { livre.hidden = false; if (!tome) { livre.classList.add('est-ouvert'); livre.dataset.ouvre = livre.dataset.vers; return; } proposer(true); if (matchMedia('(hover:hover)').matches) prenom.focus({ preventScroll: true }); };
  const lireLivre = async () => {
    if (livre.hidden || carte.inert) return; const ici = lu; proposer(false); prenom.blur(); dispatchEvent(new CustomEvent('visiteur:prenom', { detail: nomme() }));
    await tome.habiller(nomme()); if (CALME) { tome.finir(true); peindreLivre(); } else await tome.ouvrir(); if (ici !== lu) return;
    livre.classList.add('est-ouvert'); livre.dataset.ouvre = livre.dataset.vers; livre.setAttribute('aria-label', 'Voir ma maquette offerte'); if (CALME) return;   // sans mouvement, c'est lui qui touche la page
    await attendre(1500); if (ici === lu && !document.querySelector('dialog[open]')) livre.click();
  };
  prenom.addEventListener('input', async () => { await tome.habiller(nomme(), ['plat']); if (CALME) peindreLivre(); });
  carte.addEventListener('submit', ev => { ev.preventDefault(); lireLivre(); }); livre.addEventListener('click', () => { if (!livre.dataset.ouvre) lireLivre(); });
  un('.ballon__ouvrir').addEventListener('pointerenter', apporter, { once: true }); un('.ballon__ouvrir').addEventListener('click', ouvrirCoffret);
  zone.querySelector('.ballon__appel').addEventListener('click', async () => { if (etat === 'ouvert') livre.click(); else { await ouvrirCoffret(); if (!tome) livre.click(); } });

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
  new IntersectionObserver(([e]) => { cancelAnimationFrame(image); if (!e.isIntersecting) { refermer(); return; } setTimeout(apporter, 1200); if (CALME) { setTimeout(dessiner, 400); return; } avant = performance.now(); image = requestAnimationFrame(tourner); }, { threshold: .05 }).observe(zone);
  aLEcran(zone, vu => vu && zone.classList.add('est-jouee'), .4);
}
