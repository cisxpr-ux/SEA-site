// Une cordelette : un corps de serpent, une file de vertèbres tenues à distance égale, dessinée avec une vraie photo de tresse. Elle sort du centre d'un objet, par-dessous, descend d'abord dans son axe,
// puis suit avec son poids et son retard. Les mesures sont celles de la scène qui l'appelle.
//   const c = CORDELETTE.creer({ image, epais, long, phase });   image : un motif de tresse vertical qui se répète ; long : sa longueur
//   c.avancer(h, temps, { x, y, angle }, { x, y });               un pas de h secondes ; l'attache (et le penché de l'objet), le nœud d'arrivée (ou rien : le bout est libre, il pend et ondule)
//   c.peindre(plume, echelle, dx, dy);
const CORDELETTE = (() => {
  'use strict';
  const OS = 26, POIDS = 70, AIR = 1.6, SOUPLE = 1.72, TOURS = 10;        // les vertèbres ; ce qu'elle pèse ; ce que l'air freine, par seconde ; l'écart mini d'une vertèbre à la suivante de la suivante, en pas ; les passes de tension

  // Le motif, et son début remis au bout : une tranche prise sur le raccord reste pleine
  function enrouler(im) { const c = document.createElement('canvas'), p = c.getContext('2d'), l = im.naturalWidth, h = im.naturalHeight; c.width = l; c.height = h * 2; p.drawImage(im, 0, 0); p.drawImage(im, 0, h); c.motif = h; return c; }

  function creer({ image, epais = 1, long, phase = 0 }) {
    const pas = long / (OS - 2); let corps = null, tresse = null;
    const im = new Image(); im.onload = () => { tresse = enrouler(im); }; im.src = image;

    // Deux vertèbres tiennent dans l'objet, l'une au-dessus de l'autre : la cordelette en sort droit, dans son axe
    function attacher(a, b) { const s = Math.sin(a.angle) * pas, c = Math.cos(a.angle) * pas; Object.assign(corps[0], { x: a.x + s, y: a.y - c }); Object.assign(corps[1], { x: a.x, y: a.y }); if (b) Object.assign(corps[OS - 1], b); }
    const tendre = (p, q, voulu, moins) => { const dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy) || 1; if (moins && l >= voulu) return; const f = (l - voulu) / l / 2 * (moins ? .35 : 1); p.x += dx * f; p.y += dy * f; q.x -= dx * f; q.y -= dy * f; };

    return {
      avancer(h, t, a, b) {
        if (!corps) corps = Array.from({ length: OS }, (_, k) => { const p = k / (OS - 1), x = a.x + ((b ?? a).x - a.x) * p, y = a.y + ((b?.y ?? a.y + long) - a.y) * p; return { x, y, ax: x, ay: y }; });
        const reste = Math.exp(-AIR * h), souffle = Math.sin(t * 1.3 + phase) * 5;
        corps.forEach((o, k) => { const vx = (o.x - o.ax) * reste, vy = (o.y - o.ay) * reste; o.ax = o.x; o.ay = o.y; o.x += vx + (souffle + Math.sin(t * 2.1 - k * .35 + phase) * 4) * h * h; o.y += vy + POIDS * h * h; });
        const l = b ? Math.max(pas, Math.hypot(a.x - b.x, a.y - b.y) / (OS - 2)) : pas;
        for (let n = 0; n < TOURS; n++) { attacher(a, b); for (let k = 1; k < OS; k++) tendre(corps[k - 1], corps[k], l); for (let k = 2; k < OS; k++) tendre(corps[k - 2], corps[k], l * SOUPLE, true); }
        attacher(a, b);
      },
      // La peau : la tresse, coupée en tranches, chacune tournée dans le sens du corps ; une courbe passe par les vertèbres pour que rien ne casse
      peindre(plume, e, dx, dy) {
        if (!tresse || !corps) return;
        const large = epais * e, tour = large * tresse.motif / tresse.width, saut = Math.max(1.5, large * .3); let fait = 0, reste = 0;
        for (let k = 0; k < OS - 1; k++) {
          const p0 = corps[Math.max(0, k - 1)], p1 = corps[k], p2 = corps[k + 1], p3 = corps[Math.min(OS - 1, k + 2)], bout = Math.hypot(p2.x - p1.x, p2.y - p1.y) * e; let s = reste;
          for (; s < bout; s += saut, fait += saut) {
            const t = s / bout, t2 = t * t, t3 = t2 * t, place = (a, b, c, d) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3), sens = (a, b, c, d) => .5 * (c - a + 2 * (2 * a - 5 * b + 4 * c - d) * t + 3 * (3 * b - a - 3 * c + d) * t2);
            const vx = sens(p0.x, p1.x, p2.x, p3.x), vy = sens(p0.y, p1.y, p2.y, p3.y), n = Math.hypot(vx, vy) || 1;
            plume.setTransform(vy / n, -vx / n, vx / n, vy / n, dx + place(p0.x, p1.x, p2.x, p3.x) * e, dy + place(p0.y, p1.y, p2.y, p3.y) * e);
            plume.drawImage(tresse, 0, fait % tour / tour * tresse.motif, tresse.width, (saut + 1) / tour * tresse.motif, -large / 2, 0, large, saut + 1);
          }
          reste = s - bout;
        }
      },
    };
  }
  return { creer };
})();
