// L'îlot d'Ory, en petit, à la place de l'encoche d'un écran : fermé, sa silhouette et ses deux yeux ; ouvert, quatre cartes égales : l'accueil d'Ory, ou celles d'un projet.
// Sa forme est celle de l'application (Ory, mac/Sources/Ory/Ilot/FormeIlot.swift) : collé au haut de l'écran, deux oreilles creuses en haut, deux coins ronds en bas. Pour l'ordinateur (ordinateur.js).
//   const i = ILOT.creer(cartes, change);   cartes : quatre, dans l'ordre ; sans elles, l'accueil d'Ory. change : appelé quand une image arrive et que la toile est redessinée
//     { carte: 'coran' } · { carte: 'jour' } · { carte: 'hegire' } · { carte: 'heure' } · { carte: 'meteo' }                se remplissent seules
//     { carte: 'barres', titre, fond: [haut, bas] } · { carte: 'jauge', titre, fond }                                      une courbe de ventes ; un cadran et sa coche
//     { carte: 'objet', image, titre, fond } · { carte: 'photo', image }                                                   un objet à nous au-dessus de son nom ; une image qui remplit la carte
//   i.toile, à poser en texture : 1 024 × 320, le haut de l'écran en haut ; i.dessiner(k) : de 0, fermé, à 1, ouvert
//   ILOT.yeux(p, x, y, h);    les deux yeux seuls, autour d'un centre, hauts de h ; toujours un tiers de la hauteur de leur îlot, pour l'air au-dessus et au-dessous. Le téléphone (telephone.js) s'en sert
const ILOT = (() => {
  'use strict';
  const L = 1024, H = 320, FERME = { l: 250, h: 66, o: 12, b: 24 }, OUVERT = { l: 940, h: 300, o: 22, b: 48 }, AIR = 26, ECART = 16;
  const lerp = (a, b, k) => a + (b - a) * k, borne = x => Math.max(0, Math.min(1, x));
  const date = (options) => new Intl.DateTimeFormat('fr-FR', options).format(new Date()), capitale = s => s[0].toUpperCase() + s.slice(1);

  const yeux = (p, x, y, h) => { p.fillStyle = '#fff'; for (const s of [-1, 1]) { p.beginPath(); p.roundRect(x + s * h * .66 - h * .27, y - h / 2, h * .54, h, h * .27); p.fill(); } };

  const ACCUEIL = ['coran', 'jour', 'heure', 'meteo'].map(carte => ({ carte }));

  function creer(cartes = ACCUEIL, change) {
    const toile = document.createElement('canvas'), p = toile.getContext('2d'); toile.width = L; toile.height = H;
    const ecrire = (mot, x, y, corps, { gras = 600, teinte = '#fff', cote = 'center' } = {}) => { p.font = `${gras} ${corps}px Geist,-apple-system,Inter,Arial,sans-serif`; p.fillStyle = teinte; p.textAlign = cote; p.textBaseline = 'middle'; p.fillText(mot, x, y); };
    const fond = (x, y, l, h, haut, bas) => { const d = p.createLinearGradient(0, y, 0, y + h); d.addColorStop(0, haut); d.addColorStop(1, bas); p.fillStyle = d; p.beginPath(); p.roundRect(x, y, l, h, 30); p.fill(); p.save(); p.clip(); };
    const image = (i, x, y, l, h, couvre) => {                          // une image entière dans sa place, ou qui la remplit
      if (!i?.naturalWidth) return; const e = Math[couvre ? 'max' : 'min'](l / i.naturalWidth, h / i.naturalHeight), a = i.naturalWidth * e, b = i.naturalHeight * e; p.drawImage(i, x + (l - a) / 2, y + (h - b) / 2, a, b);
    };
    const croissant = (x, y, r) => {                                    // le disque, moins ce qu'un second disque cache : le fond de la carte reste entier
      p.save(); p.beginPath(); p.rect(x - 2 * r, y - 2 * r, 4 * r, 4 * r); p.arc(x + r * .42, y - r * .16, r * .84, 0, Math.PI * 2); p.clip('evenodd'); p.fillStyle = '#f2e6bd'; p.beginPath(); p.arc(x, y, r, 0, Math.PI * 2); p.fill(); p.restore();
    };
    const nommer = (titre, x, y, l, h) => ecrire(titre, x + l / 2, y + h * .85, 28);
    const CARTES = {
      coran: (x, y, l, h) => {                                                 // le Coran : la pochette, un croissant, l'écoute
        fond(x, y, l, h, '#1f8a70', '#0f4a43');
        const r = h * .2, cx = x + l / 2, cy = y + h * .36; croissant(cx, cy, r);
        [.3, .7, 1, .55, .85, .4, .65].forEach((e, i) => { p.fillStyle = '#ffffffd9'; p.beginPath(); p.roundRect(cx - 45 + i * 14, y + h * .79 - e * 20, 6, e * 40, 3); p.fill(); }); p.restore();
      },
      jour: (x, y, l, h) => {                                           // le jour : l'éphéméride, sa bande framboise
        fond(x, y, l, h, '#fffdf8', '#f3eee4'); p.fillStyle = '#c8305a'; p.fillRect(x, y, l, h * .25);
        ecrire(capitale(date({ weekday: 'long' })), x + l / 2, y + h * .135, 30); ecrire(date({ day: 'numeric' }), x + l / 2, y + h * .54, 92, { gras: 700, teinte: '#1d2230' });
        ecrire(capitale(date({ month: 'long' })), x + l / 2, y + h * .85, 28, { teinte: '#c8305a' }); p.restore();
      },
      hegire: (x, y, l, h) => {                                         // le même jour dans le calendrier de l'hégire, sous un croissant
        const jour = date({ calendar: 'islamic-umalqura', day: 'numeric' }), mois = capitale(new Intl.DateTimeFormat('fr-FR', { calendar: 'islamic-umalqura', month: 'long' }).format(new Date()));
        fond(x, y, l, h, '#2b3a67', '#141c38'); croissant(x + l / 2, y + h * .2, 22);
        ecrire(jour.match(/\d+/)[0], x + l / 2, y + h * .54, 88, { gras: 700 }); ecrire(mois, x + l / 2, y + h * .85, Math.min(28, 330 / mois.length), { teinte: '#f2e6bd' }); p.restore();
      },
      heure: (x, y, l, h) => {                                          // l'heure
        fond(x, y, l, h, '#33363f', '#1d1f26'); ecrire(date({ hour: '2-digit', minute: '2-digit' }), x + l / 2, y + h * .46, 66); ecrire("Aujourd'hui", x + l / 2, y + h * .77, 26, { gras: 500, teinte: '#ffffff99' }); p.restore();
      },
      meteo: (x, y, l, h) => {                                          // la météo, sur son ciel
        fond(x, y, l, h, '#3b82e8', '#8ec5f7'); p.fillStyle = '#ffd34d'; p.beginPath(); p.arc(x + l - 54, y + 54, 26, 0, 7); p.fill();
        ecrire('Soleil', x + 24, y + 50, 28, { cote: 'left' }); ecrire('12°', x + 24, y + h * .7, 78, { cote: 'left' }); p.restore();
      },
      barres: (x, y, l, h, { titre, fond: [haut, bas] }) => {           // des barres qui montent, la dernière en clair
        fond(x, y, l, h, haut, bas); [.34, .5, .42, .68, 1].forEach((e, i) => { p.fillStyle = i === 4 ? '#fff' : '#ffffff80'; p.beginPath(); p.roundRect(x + l / 2 - 73 + i * 31, y + h * .68 - e * 124, 22, e * 124, 8); p.fill(); }); nommer(titre, x, y, l, h); p.restore();
      },
      jauge: (x, y, l, h, { titre, fond: [haut, bas] }) => {            // un cadran presque plein, sa coche au milieu
        fond(x, y, l, h, haut, bas); const cx = x + l / 2, cy = y + h * .4; p.lineWidth = 15; p.lineCap = p.lineJoin = 'round';
        for (const [teinte, fin] of [['#ffffff4d', 2.25], ['#fff', 1.95]]) { p.strokeStyle = teinte; p.beginPath(); p.arc(cx, cy, 60, Math.PI * .75, Math.PI * fin); p.stroke(); }
        p.beginPath(); p.moveTo(cx - 22, cy + 2); p.lineTo(cx - 6, cy + 18); p.lineTo(cx + 24, cy - 16); p.stroke(); nommer(titre, x, y, l, h); p.restore();
      },
      objet: (x, y, l, h, { titre, fond: [haut, bas] }, i) => { fond(x, y, l, h, haut, bas); image(i, x + 30, y + 24, l - 60, h * .75 - 36); nommer(titre, x, y, l, h); p.restore(); },
      photo: (x, y, l, h, _, i) => { fond(x, y, l, h, '#1d1f26', '#1d1f26'); image(i, x, y, l, h, true); p.restore(); },
    };
    const images = cartes.map(c => { if (!c.image) return null; const i = new Image(); i.onload = () => { dessiner(ouverture); change?.(); }; i.src = c.image; return i; });
    let ouverture = 0;
    const silhouette = ({ l, h, o, b }) => {
      const g = (L - l) / 2, d = g + l; p.beginPath(); p.moveTo(g - o, 0); p.quadraticCurveTo(g, 0, g, o); p.lineTo(g, h - b); p.quadraticCurveTo(g, h, g + b, h); p.lineTo(d - b, h); p.quadraticCurveTo(d, h, d, h - b); p.lineTo(d, o); p.quadraticCurveTo(d, 0, d + o, 0); p.closePath();
    };
    function dessiner(k) {
      ouverture = k;
      const f = Object.fromEntries(Object.keys(FERME).map(c => [c, Math.max(0, lerp(FERME[c], OUVERT[c], k))]));
      p.clearRect(0, 0, L, H); p.save(); silhouette(f); p.fillStyle = '#000'; p.fill(); p.clip();
      const regard = borne(1 - k * 5), vues = borne((k - .55) / .4);
      if (regard) { p.globalAlpha = regard; yeux(p, L / 2, FERME.h / 2, FERME.h / 3); }
      if (vues) {
        p.globalAlpha = vues; const h = OUVERT.h - 2 * AIR, l = (OUVERT.l - 2 * AIR - 3 * ECART) / 4, e = lerp(.9, 1, vues);
        p.translate(L / 2, OUVERT.h / 2); p.scale(e, e); p.translate(-L / 2, -OUVERT.h / 2);
        cartes.forEach((c, i) => CARTES[c.carte]((L - OUVERT.l) / 2 + AIR + i * (l + ECART), AIR, l, h, c, images[i]));
      }
      p.restore();
    }
    dessiner(0); return { toile, dessiner };
  }
  return { L, H, yeux, creer };
})();
