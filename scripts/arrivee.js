// L'arrivée : la nuit, et dedans une bulle de matrice, qui passe d'une forme ronde à l'autre (les formes de la voix de SEA, moteurs/extension.js). Quand la première image est prête, la bulle grandit, et un peu
// derrière elle, une seconde découvre le site : la matrice balaie la page, sans jamais couper net. Émet « site:devoile » quand le site commence à paraître. Un clic, une touche ou la molette passent tout de suite
// à la suite.
{
  const voile = document.querySelector('.arrivee'), toile = voile.querySelector('canvas'), plume = toile.getContext('2d'), FORMES = ['galet', 'trefle', 'goutte', 'fleur', 'coussin'], PAR_FORME = 620, MINI = 2300, GRANDIT = 2100, RETARD = 520;
  const racine = document.documentElement, jeton = n => getComputedStyle(voile).getPropertyValue('--' + n).trim(), doux = k => k < .5 ? 4 * k * k * k : 1 - (2 - 2 * k) ** 3 / 2, borne = k => Math.max(0, Math.min(1, k));
  let debut = 0, depart = 0, prete = false, devoile = false;
  const devoiler = () => { if (!devoile) { devoile = true; racine.classList.add('devoile'); dispatchEvent(new CustomEvent('site:devoile')); } };
  const finir = () => { devoiler(); voile.remove(); };

  if (CALME || scrollY > innerHeight * .5) finir();
  else {
    const premiere = document.querySelector('main img'), L = innerWidth, H = innerHeight, r = Math.min(2, devicePixelRatio || 1); toile.width = L * r; toile.height = H * r;
    Promise.race([Promise.all([premiere?.decode().catch(() => {}), document.fonts.ready]), attendre(4500)]).then(() => { prete = true; });
    ['pointerdown', 'keydown', 'wheel'].forEach(e => addEventListener(e, () => { if (debut) debut = Math.min(debut, performance.now() - MINI); }, { passive: true, once: true }));
    const pluie = MATRICE.creer({ large: L, haut: H, pas: 14, couleurs: [null, jeton('nuit-3'), jeton('mer'), jeton('clair'), '#ffffff'] }), x = L / 2, y = H * .46, R = Math.min(L, H) * .21, loin = Math.hypot(L, H) * .62;
    const tracer = (rayon, t, lobes) => new Path2D(EXTENSION.chemin(EXTENSION.bord(x, y, rayon, t, lobes)));
    const eau = plume.createRadialGradient(x - R * .4, y - R * .5, 0, x, y, R * 1.7); eau.addColorStop(0, jeton('mer')); eau.addColorStop(.55, jeton('nuit-3')); eau.addColorStop(1, jeton('nuit-1'));
    voile.classList.add('vit');
    (function dessiner(t) {
      debut ||= t; const age = Math.max(0, t - debut), s = t / 1000; if (!depart && prete && age > MINI) depart = t;
      const n = age / PAR_FORME, i = Math.floor(n) % FORMES.length, lobes = EXTENSION.melange(FORMES[i], FORMES[(i + 1) % FORMES.length], doux(borne((n % 1) * 1.5)));
      const k = depart ? borne((t - depart) / GRANDIT) : 0, k2 = depart ? borne((t - depart - RETARD) / (GRANDIT - 250)) : 0, nait = 1 - (1 - borne(age / 900)) ** 4;
      const bulle = tracer(R * nait * (1 + .03 * Math.sin(s * 2.4)) + (loin - R) * doux(k), s * 1.6, lobes);
      pluie.dessiner(s);
      plume.setTransform(r, 0, 0, r, 0, 0); plume.globalCompositeOperation = 'source-over'; plume.clearRect(0, 0, L, H); plume.fillStyle = jeton('abysse'); plume.fillRect(0, 0, L, H); plume.globalAlpha = .1 * (1 - k); plume.drawImage(pluie.toile, 0, 0); plume.globalAlpha = 1;
      plume.save(); plume.clip(bulle); plume.fillStyle = k > .3 ? jeton('nuit-1') : eau; plume.globalAlpha = 1; if (k > .3) { plume.fillRect(0, 0, L, H); plume.globalAlpha = 1 - (k - .3) / .7; plume.fillStyle = eau; } plume.fillRect(0, 0, L, H); plume.globalAlpha = 1; plume.drawImage(pluie.toile, 0, 0); plume.restore();
      plume.lineWidth = 1.5; plume.strokeStyle = jeton('clair'); plume.globalAlpha = .7 * nait * (1 - k); plume.stroke(bulle); plume.globalAlpha = 1;
      if (k2 > 0) {
        devoiler(); const trou = tracer(loin * 1.08 * doux(k2), s * 1.6 + .8, lobes);
        plume.globalCompositeOperation = 'destination-out'; plume.fill(trou); for (const [l, a] of [[26, .14], [14, .22], [6, .35]]) { plume.lineWidth = l; plume.globalAlpha = a; plume.strokeStyle = '#000'; plume.stroke(trou); } plume.globalAlpha = 1;
      }
      if (k2 < 1) requestAnimationFrame(dessiner); else finir();
    })(performance.now());
  }
}
