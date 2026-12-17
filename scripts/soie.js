// L'autre dimension : le drap tissé de signes, et les projets que des mains posent dessus. Les places et les courbes sont dans piece.css ; ici, on pose des classes, dans l'ordre.
//   poser      une fois, la scène à l'écran : chaque main apporte sa carte, la pose, la lâche et se retire dans son coin
//   ouvrir     la carte touchée vient au milieu, en grand ; les autres s'écartent
//   changer    une main reprend la carte et la repose à sa place, la suivante vient
//   ranger     tout revient sur la soie
// Un geste à la fois : un appui pendant qu'un geste se joue est ignoré.
{
  const zone = document.querySelector('.soie'), pied = zone.querySelector('.soie__pied'), support = zone.querySelector('.soie__signes');
  const cartes = [...zone.querySelectorAll('.soie__carte')], textes = [...zone.querySelectorAll('.soie__projets>div')], N = cartes.length;
  let vu = -1, occupe = false, jouee = false;

  // --- Le drap : la lumière de la photo, relue case par case ; les signes y ondulent doucement et s'allument autour du curseur ---
  const PAS = 13, jeton = nom => getComputedStyle(zone).getPropertyValue('--' + nom).trim(), souris = { x: -999, y: -999, r: 190 };
  let drap = null, visible = false, image = 0, avant = 0;
  async function tisser() {
    const l = zone.clientWidth, h = zone.clientHeight, photo = new Image(); photo.src = TEXTURES[`images/soie/nuit-${l > h ? 'large' : 'haute'}.webp`]; await photo.decode();
    const C = Math.ceil(l / PAS), R = Math.ceil(h / PAS), petit = document.createElement('canvas'), plume = petit.getContext('2d', { willReadFrequently: true }); petit.width = C; petit.height = R;
    const k = Math.max(C / photo.width, R / photo.height); plume.drawImage(photo, (C - photo.width * k) / 2, (R - photo.height * k) / 2, photo.width * k, photo.height * k);
    const pixels = plume.getImageData(0, 0, C, R).data, clarte = Float32Array.from({ length: C * R }, (_, i) => (pixels[i * 4 + 1] / 255) ** 1.15);
    const lire = (u, v) => clarte[Math.min(R - 1, Math.max(0, Math.round(v * R))) * C + Math.min(C - 1, Math.max(0, Math.round(u * C)))];
    drap = MATRICE.creer({ large: l, haut: h, pas: PAS, couleurs: [null, jeton('nuit-3'), jeton('mer'), jeton('clair'), '#ffffff'], lumiere: (u, v, t) => lire(u + .006 * Math.sin(v * 9 + t * .8), v + .008 * Math.sin(u * 8 - t * .6)) });
    support.replaceChildren(drap.toile); avant = 0; tourner(performance.now());
  }
  function tourner(t) {
    cancelAnimationFrame(image); if (!visible || !drap) return;
    if (t - avant > 40) { avant = t; drap.dessiner(t / 1000, souris); }
    if (!CALME) image = requestAnimationFrame(tourner);
  }
  zone.addEventListener('pointermove', ev => { const c = zone.getBoundingClientRect(); souris.x = ev.clientX - c.left; souris.y = ev.clientY - c.top; });
  zone.addEventListener('pointerleave', () => { souris.x = souris.y = -999; });
  let attente = 0; new ResizeObserver(() => { clearTimeout(attente); attente = setTimeout(tisser, 120); }).observe(zone);

  // --- Les gestes ---
  const tenir = (carte, oui = true) => carte.classList.toggle('tient', oui);
  const duree = (carte, s) => carte.style.setProperty('--duree', `${s}s`);
  cartes.forEach((c, i) => { const s = c.style; s.setProperty('--x', `${i % 2 ? 150 : -50}cqw`); s.setProperty('--y', `${i < 2 ? -6 : 60}cqh`); s.setProperty('--r', `${i % 2 ? 14 : -14}deg`); s.setProperty('--e', 'calc(29*var(--unite))'); });

  async function poser() {
    await Promise.all(cartes.map(async (c, i) => {
      await attendre(500 + i * 620); duree(c, 1.25); tenir(c); c.getBoundingClientRect();
      for (const p of ['--x', '--y', '--r', '--e']) c.style.removeProperty(p); c.classList.add('est-posee');
      await attendre(1200); tenir(c, false);
    }));
    await attendre(450); zone.classList.add('est-prete');
  }
  async function ouvrir(i) {
    vu = i; zone.classList.add('est-devant'); pied.inert = false; textes.forEach((t, j) => t.classList.toggle('est-vu', j === i));
    cartes.forEach(c => duree(c, 1)); cartes[i].classList.replace('est-posee', 'est-ouverte'); await attendre(900);
  }
  async function changer(sens) {
    const c = cartes[vu]; tenir(c); await attendre(470); duree(c, 1); c.classList.replace('est-ouverte', 'est-posee'); await attendre(380);
    const venue = ouvrir((vu + sens + N) % N); await attendre(560); tenir(c, false); await venue;
  }
  async function ranger() {
    zone.classList.remove('est-devant'); pied.inert = true; cartes[vu].classList.replace('est-ouverte', 'est-posee'); vu = -1; await attendre(900);
  }
  const jouer = async geste => { if (occupe) return; occupe = true; await geste(); occupe = false; };

  zone.addEventListener('click', ev => {
    const va = ev.target.closest('[data-va]')?.dataset.va, i = cartes.indexOf(ev.target.closest('.soie__carte'));
    if (va) jouer(() => va === '0' ? ranger() : changer(va === '+' ? 1 : -1));
    else if (i >= 0 && i !== vu) jouer(async () => { if (vu >= 0) { cartes[vu].classList.replace('est-ouverte', 'est-posee'); } await ouvrir(i); });
    else if (vu >= 0 && i < 0 && !ev.target.closest('.soie__pied')) jouer(ranger);
  });
  addEventListener('keydown', ev => { if (vu < 0 || !visible) return; if (ev.key === 'Escape') jouer(ranger); else if (ev.key === 'ArrowRight') jouer(() => changer(1)); else if (ev.key === 'ArrowLeft') jouer(() => changer(-1)); });
  aLEcran(zone, ici => { visible = ici; tourner(performance.now()); }, .02);
  aLEcran(zone, ici => { if (ici && !jouee) { jouee = true; jouer(poser); } }, .55);
}
