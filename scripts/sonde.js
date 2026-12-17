// La sonde, une bulle liquide. Au milieu de l'image elle laisse voir ce qu'il y a derrière : une matrice de signes où SEA est cachée. Près d'un bord, elle grossit,
// montre l'image d'à côté et porte un chevron ; un clic, et elle s'ouvre jusqu'à remplir l'écran. Tenir appuyé l'agrandit ; rester au centre fait venir son nom, en lettres vivantes (outils/composants-open-source/pieces/lettres-vivantes/).
// Le nom est de la matrice : dessiné dans la même toile, coupé par la même bulle, il ne peut pas en sortir. Des signes de couleur se rassemblent en lettres ; la bulle part d'un coup,
// et les lettres se défont en signes qui retombent dans le décor.
// À l'arrivée, c'est la matrice qui couvre tout, puis qui se retire dans la bulle : l'image paraît. Sans souris, la bulle suit le doigt ; mouvement réduit : de simples
// images et leurs deux boutons. Une seule forme pour tout : le contour (contour()), qui découpe l'image d'à côté (clip-path) et la matrice (la toile).
(() => {
  'use strict';
  const zone = document.querySelector('.sonde'), toile = zone.querySelector('.sonde__toile'), plume = toile.getContext('2d');
  const images = [...zone.querySelectorAll('.sonde__images img')], bords = [...zone.querySelectorAll('.sonde__bord')];
  const { signes = '01SEA~<>{}[]/=+*:;', lettres } = (typeof CONTENU === 'object' && CONTENU.sonde) || {};
  // Le nom peut être fait de vraies photos, une par lettre (lettres : leurs adresses) : des ballons qui se gonflent là où les signes se rassemblent. Elles descendent quand la bulle se montre
  let photosNom = null;
  const gonfler = () => { if (lettres && ! photosNom) photosNom = lettres.map(a => Object.assign(new Image(), { src: a })); };
  const jeton = nom => getComputedStyle(zone).getPropertyValue('--' + nom).trim();
  let ici = 0;
  images[0].classList.add('montree');
  const voisine = sens => (ici + sens + images.length) % images.length;
  // Une seule image au départ : les autres attendent dans data-src, et ne se téléchargent que si on les demande ; « prete » dit laquelle peut se montrer
  const prete = images.map((_, i) => !i), venues = [];
  const apporter = rang => venues[rang] ??= (async () => {
    const im = images[rang];
    if (!prete[rang]) { im.parentNode.querySelectorAll('source').forEach(s => { s.srcset = s.dataset.srcset; }); im.src = im.dataset.src; await im.decode().catch(() => {}); }
    prete[rang] = true;
  })();
  if (images.length < 2) bords.forEach(b => { b.hidden = true; });

  // Son visage, lu dans l'image de l'éther : une ligne par rangée, un chiffre par point, de 0 (rien) à f (plein)
  const ETHER = [
    '0000000000000000000000000000000000000000000000000000000000000000',
    '0000000000000000000000000000000000000000000000000000000000000000',
    '0000000000000000000000000000000000000000000000000000000000000000',
    '0000000000000000000000000000000000000000000000000000000000000000',
    '1930000000000000000000000000000000000000000000000000000000000000',
    'acbb000000000000000000000000000000000000000000000000000000000000',
    'adcd500000000000000000000000000000000000000000000000000000000000',
    'cbffc0000000000000000000000000000000000000000000000003368e451000',
    '7eaef4000000000000000000000000000000000000000000005adfefafcef500',
    '1deee20000000000000000023aa6c330000000000000000038cefdeac57cdfa0',
    '01dedc1000000000000000afeeeceffb5000000000000049fbfb8779419a67c4',
    '008edfe30000000000002dffdbec3bcfee200000000006ddeb53222898c887eb',
    '0009eeeeb00000000008bdccdb9ca7ddecd100000004aeeca55a31981267bace',
    '00009eeee7000000012eeefeeec9bbddeecf2000002bfea8d5320000000368dd',
    '00000deeef60000075cfeeeedeedfefbefecb00004ffe576a1100000017bd6fd',
    '000009eedfd1000444dcddeeededef9c9947e8201ecab989000331a85ba68be4',
    '000000ceddd700a939ffeeeeeeedecf8ecc4cee8eebf9200325885513edddd20',
    '0000004feaff00400eeddddeeeedefd875ee6ceffeef40031126adffeca90000',
    '00000008eddeb4000efeeededeeeeeeeedcceefeccf111200acdeedd20000000',
    '00000008e8efd2005decededdcfdeeeedfeeeeeee826b626cdb765de00000000',
    '00000000948dd00019beeeceeeddddeeecfeeeedf6ac6be6b9022bac00000000',
    '00000000a5cc80000cfefdcdeeedddeeeeddeedecaa5cbc1200201c730000000',
    '00000000c44f700009eddedcdeeeededeeeddeeeff6ddd834984208c40000000',
    '00000000c44f70000d7eed8acebefddbceeddedede89ed44284c901a90000000',
    '00000000b35e30000ddeed1c6dbaaccdeededddee9dde88a1001b312c0000000',
    '00000000b4be000003ceecad9a85b587ceeededdeb33878a99c882528d000000',
    '00000000b46d000000cfef8ea659b507bcedeeeef890ba97b9939ac8de773000',
    '00000004d4ae000000eebc8c8de5511179eeceeedb2785099d900421ceedc400',
    '0000000bf4ed0000007fdfeaeb4c75103befadeeef06a4c9ce31632023fee800',
    '0000000ce2ed0000000efdd25b0ab2001eceedeeef0570cbd6731658324cfc00',
    '0000000dc4ee40000006feeac20bd4600cf8feeeddb2055fdd872a663a74e700',
    '0000005fe5bf70000001fefbc1020105049eeeeeeec567b887814d3002cb7000',
    '0000006feb7f70000000cfdcb4210d746dbedeefcdfee78bc31b3000004b1000',
    '0000002cec4f700000003a8bed85671a59eeeedcfdeedbfce74a300000160000',
    '0000000bed2cf0000000affd9b6372a2afdeceeeedeeee848640000000000000',
    '00000008ce8cf00000006cccecc4373afffcdfdeefeeeeae9100100000000000',
    '00000000dde5e80000000d88ced73f6edceccdfeefeeea7600003b0000000000',
    '0000000005d4ec0000000c8caf7eb7eedb5ceeedef9fe4000130000000000000',
    '0000000002ecaf10000006befa5ed9fbee9eeeedbcee21000000000000000000',
    '0000000006aa3cc00000005dedd495ebb9beedf789a000000000000000000000',
    '00000000002f7ce10000001be84445ffedeeee82dd3010000000000000000000',
    '00000000000ae7d60000000cdca4516eeeedda6db10030000000000000000000',
    '0000000000019c9da00000004d36b97bfedddee6511120000000000000000000',
    '0000000000002ddce80000000804b828dcedceb0822000000000000000000000',
    '00000000000000becc9000000007cacecfeda710000000000000000000000000',
    '000000000000005eaedb3000018a4debab7ba000000000000000000000000000',
    '0000000000000005c5afdc970fdffbd8ec200000001000000000000000000000',
    '000000000000000009bbcfffccded81d9a400000003000000000000000000000',
    '0000000000000000005dcfafdcb624c854100000000000000000000000000000',
    '0000000000000000000011aec100020007100000000000000000000000000000',
    '0000000000000000000000000000000000420073000000000000000000000000',
    '00000000000000000000000000000000000a5910000000000000000000000000',
    '000000000000000000000000000000000046d400000000000000000000000000',
    '0000000000000000000000000000000000436300000000000000000000000000',
    '000000000000000000000000000000000007ab70000000000000000000000000',
    '0000000000000000000000000000000000007fd0000000000000000000000000',
    '000000000000000000000000000000000000afc0000000000000000000000000',
    '000000000000000000000000000000000000bed0000000000000000000000000',
    '000000000000000000000000000000000004cb10000000000000000000000000',
    '0000000000000000000000000000000000005000000000000000000000000000',
    '0000000000000000000000000000000000000000000000000000000000000000',
    '0000000000000000000000000000000000000000000000000000000000000000',
    '0000000000000000000000000000000000000000000000000000000000000000',
    '0000000000000000000000000000000000000000000000000000000000000000'
  ];
  const COTE = ETHER.length;

  const CELLULE = 11, TOUR = 80, OUVERTURE = 1500, PLEIN = 720;   // px ; directions du contour ; ms
  let L = 0, H = 0, rayon = 0, atlas = null, colonnes = [];
  const souris = { x: 0, y: 0, la: false, tenu: false }, gouttes = Array.from({ length: 4 }, () => ({ x: 0, y: 0, vx: 0, vy: 0 }));
  let taille = 0, sens = 0, ouverte = null, visible = false, image = 0, avant = 0, repos = 0, vu = 0;

  // Son nom : chaque lettre est une suite de points (x, y autour du milieu, en parts de sa largeur), avec sa couleur ; `saut` : le trait se lève avant ce point
  const LETTRES = [
    { d: 'M46,16 C46,9 39,5 31,5 C21,5 15,10 15,18 C15,27 23,28 32,30 C43,32 49,37 49,46 C49,55 41,59 31,59 C21,59 15,54 14,47', x: 0, bas: [151, 59, 237], haut: [0, 124, 255] },
    { d: 'M16,6 V58 M16,6 H50 M16,32 H44 M16,58 H50', x: 72, bas: [255, 200, 0], haut: [255, 0, 255] },
    { d: 'M13,58 L32,6 L51,58 M21,38 H43', x: 144, bas: [0, 224, 237], haut: [0, 218, 114] },
  ].map(({ d, x, bas, haut }) => {
    const trait = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    trait.setAttribute('d', d);
    const long = trait.getTotalLength(), n = Math.round(long / 1.6);
    return Array.from({ length: n + 1 }, (_, i) => {
      const p = trait.getPointAtLength(i / n * long), k = Math.max(0, Math.min(1, (62 - p.y) / 60));
      return { x: (p.x + x - 104) / 208, y: (p.y - 32) / 208, teinte: `rgb(${bas.map((b, j) => Math.round(b + (haut[j] - b) * k))})` };
    }).map((p, i, tous) => ({ ...p, saut: ! i || Math.hypot(p.x - tous[i - 1].x, p.y - tous[i - 1].y) > 2.4 / 208 }));
  });
  const GRAINS = LETTRES.flat().filter((_, i) => ! (i % 2)).map(but => ({ but, x: 0, y: 0, dx: 0, dy: 0, vx: 0, vy: 0, hasard: Math.random() }));
  const VENUE = 900, CHUTE = 1500, LENTE = 160, BRUSQUE = 520, TRACE = 2800;   // ms ; ms ; px/s, la bulle est posée ; px/s, elle part d'un coup ; ms, un tour du trait
  let etat = '', depuis = 0;                                     // son nom : '' absent, 'vient', 'tombe' ; depuis quand
  const passer = (vers, maintenant) => {
    etat = vers; depuis = maintenant;
    const [tete] = gouttes, large = largeurNom();
    GRAINS.forEach(g => {
      const a = Math.random() * 2 * Math.PI;
      if ('vient' === vers) Object.assign(g, { dx: Math.cos(a) * rayon * Math.random(), dy: Math.sin(a) * rayon * Math.random() - rayon * .3 });
      else Object.assign(g, { x: g.but.x * large, y: g.but.y * large, vx: -tete.vx * .16 * Math.random() + Math.cos(a) * 60, vy: -tete.vy * .16 * Math.random() + Math.sin(a) * 60 });
    });
  };
  const largeurNom = () => rayon * Math.max(1, taille) * 1.3;

  // Il se dessine autour de la tête de la bulle, sous la même découpe que la matrice
  function ecrireNom(maintenant, dt) {
    const age = maintenant - depuis, [tete] = gouttes, large = largeurNom(), c = CELLULE;
    const fait = 'vient' === etat ? Math.min(1, age / VENUE) : 0;
    if (fait < 1) {                                              // les signes de couleur, rangés dans les cases de la matrice
      plume.font = '600 11px ' + (jeton('mono') || 'monospace');
      plume.textAlign = 'center'; plume.textBaseline = 'middle';
      GRAINS.forEach((g, i) => {
        let x, y, voile;
        if ('vient' === etat) {
          const k = doux(Math.max(0, Math.min(1, (age / VENUE - g.hasard * .3) / .7)));
          x = g.dx + (g.but.x * large - g.dx) * k; y = g.dy + (g.but.y * large - g.dy) * k; voile = Math.min(1, age / 250);
        } else {
          g.vx *= Math.exp(-dt * 3); g.vy += (70 + 130 * g.hasard - g.vy) * dt * 3;   // l'élan s'use, puis il tombe comme le reste de la matrice
          g.x += g.vx * dt; g.y += g.vy * dt;
          x = g.x; y = g.y; voile = Math.max(0, 1 - age / (CHUTE * (.5 + .5 * g.hasard)));
        }
        x += tete.x; y += tete.y;
        if ('vient' !== etat || fait < .7) { x = (Math.round(x / c - .5) + .5) * c; y = (Math.round(y / c - .5) + .5) * c; }
        plume.globalAlpha = voile;
        plume.fillStyle = g.but.teinte;
        plume.fillText(signes[Math.floor(bruit(i, Math.floor(maintenant / 110 + g.hasard * 9)) * signes.length)], x, y);
      });
    }
    if (photosNom?.every(p => p.complete && p.naturalWidth) && 'vient' === etat && fait > .55) {
      photosNom.forEach((p, i) => {
        const k = Math.max(0, Math.min(1.6, (age / VENUE - .55 - i * .12) / .55)), gonfle = k >= 1.6 ? 1 : 1 - Math.exp(-5.2 * k) * Math.cos(7.5 * k), h = large * .5 * gonfle, l = h * p.naturalWidth / p.naturalHeight, t = maintenant / 1000;
        if (k <= 0) return;
        plume.save(); plume.globalAlpha = Math.min(1, k * 6); plume.translate(tete.x + (i - 1) * large * .345, tete.y + Math.sin(t * 1.5 + i * 1.1) * large * .018); plume.rotate(Math.sin(t * 1.1 + i * 1.7) * .05 + (i - 1) * .05); plume.drawImage(p, -l / 2, -h / 2, l, h); plume.restore();
      });
    } else if (! lettres && fait > .8) {                                             // les lettres pleines ; puis leur trait s'efface par son début et se redessine, sans fin
      const tour = ((Math.max(0, age - VENUE) / TRACE) + .5) % 1;
      plume.globalAlpha = (fait - .8) / .2;
      Object.assign(plume, { lineWidth: large * 8 / 208, lineCap: 'round', lineJoin: 'round' });
      LETTRES.forEach(points => {
        const n = points.length - 1, de = tour < .5 ? 0 : (tour - .5) * 2 * n, a = tour < .5 ? tour * 2 * n : n;
        for (let i = Math.max(1, Math.ceil(de)); i <= a; i++) {
          if (points[i].saut) continue;
          plume.strokeStyle = points[i].teinte;
          plume.beginPath();
          plume.moveTo(tete.x + points[i - 1].x * large, tete.y + points[i - 1].y * large);
          plume.lineTo(tete.x + points[i].x * large, tete.y + points[i].y * large);
          plume.stroke();
        }
      });
    }
    plume.globalAlpha = 1;
    if ('tombe' === etat && age > CHUTE) etat = '';
  }

  const bruit = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const doux = t => 1 - (1 - t) ** 3;

  // Les signes sont dessinés une fois, en quatre tons : la toile ne fait ensuite que les recopier
  function preparer() {
    const d = Math.min(devicePixelRatio || 1, 2);
    L = zone.clientWidth; H = zone.clientHeight; rayon = Math.min(170, Math.min(L, H) * .2);
    toile.width = L * d; toile.height = H * d;
    plume.setTransform(d, 0, 0, d, 0, 0);
    const lettres = [...new Set(signes)].join(''), tons = [jeton('nuit-3'), jeton('mer'), jeton('clair'), '#fff'];
    atlas = Object.assign(document.createElement('canvas'), { width: lettres.length * CELLULE * d, height: tons.length * CELLULE * d, lettres, d });
    const encre = atlas.getContext('2d');
    encre.scale(d, d);
    encre.font = '500 10px ' + (jeton('mono') || 'monospace');
    encre.textAlign = 'center'; encre.textBaseline = 'middle';
    tons.forEach((ton, j) => { encre.fillStyle = ton; [...lettres].forEach((l, i) => encre.fillText(l, (i + .5) * CELLULE, (j + .5) * CELLULE)); });
    colonnes = Array.from({ length: Math.ceil(L / CELLULE) }, (_, i) => ({ vitesse: 5 + 9 * bruit(i, 3), depart: 60 * bruit(i, 7) }));
  }

  // Le contour de la bulle : ses gouttes s'attirent (des metaballs), puis sa peau ondule. Un point par direction, depuis la première
  function contour(temps) {
    const [tete] = gouttes, points = [];
    const r = gouttes.map((_, i) => rayon * taille * (1 - i * .19));
    for (let i = 0; i < TOUR; i++) {
      const a = i / TOUR * 2 * Math.PI, cx = Math.cos(a), cy = Math.sin(a);
      const champ = d => gouttes.reduce((s, g, k) => s + r[k] * r[k] / ((tete.x + cx * d - g.x) ** 2 + (tete.y + cy * d - g.y) ** 2 + 1), 0) / 2.2;
      let d = 4;
      while (champ(d) > 1 && d < 900) d += 8;
      for (let pas = 4; pas > .4; pas /= 2) d += champ(d) > 1 ? pas : -pas;
      const peau = 1 + .028 * Math.sin(3 * a + temps * 1.9) + .02 * Math.sin(5 * a - temps * 2.6);
      points.push([tete.x + cx * d * peau, tete.y + cy * d * peau]);
    }
    return points;
  }
  const cercle = ([x, y, r], temps) => Array.from({ length: TOUR }, (_, i) => {
    const a = i / TOUR * 2 * Math.PI, d = r * (1 + .02 * Math.sin(4 * a + temps * 3));
    return [x + d * Math.cos(a), y + d * Math.sin(a)];
  });
  const trace = points => {
    const milieu = (p, q) => ((p[0] + q[0]) / 2).toFixed(1) + ' ' + ((p[1] + q[1]) / 2).toFixed(1);
    return 'M' + milieu(points.at(-1), points[0]) + points.map((p, i) => 'Q' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ' ' + milieu(p, points[(i + 1) % points.length])).join('') + 'Z';
  };

  // La matrice, dans la boîte de la bulle seulement. Un signe brille quand une goutte de lumière descend sur lui, ou quand il appartient au visage de SEA
  function matrice(points, temps) {
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    const i0 = Math.max(0, Math.floor(Math.min(...xs) / CELLULE)), i1 = Math.min(colonnes.length, Math.ceil(Math.max(...xs) / CELLULE));
    const j0 = Math.max(0, Math.floor(Math.min(...ys) / CELLULE)), j1 = Math.min(Math.ceil(H / CELLULE), Math.ceil(Math.max(...ys) / CELLULE));
    const visage = Math.min(L, H) * .82, vx = (L - visage) / 2, vy = (H - visage) / 2 - H * .05, d = atlas.d, c = CELLULE;
    const age = avant - depuis, venu = 'vient' === etat ? doux(Math.min(1, age / VENUE)) : 'tombe' === etat ? Math.max(0, 1 - age / 400) : 0, nl = largeurNom() * 1.15, nh = nl * .4, [tete] = gouttes;
    plume.fillStyle = jeton('abysse');
    plume.fillRect(i0 * c, j0 * c, (i1 - i0) * c, (j1 - j0) * c);
    for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) {
      const col = colonnes[i], chute = ((j - temps * col.vitesse - col.depart) % 34 + 34) % 34 / 34;   // 1 : la lumière vient de passer
      const u = Math.floor((i * c - vx) / visage * COTE), v = Math.floor((j * c - vy) / visage * COTE);
      const visible = parseInt(ETHER[v]?.[u] || '0', 16) / 15, souffle = .82 + .18 * Math.sin(temps * 1.6 + u * .15 + v * .1);
      const voile = bruit(i, j) > .45 ? .12 + .1 * bruit(j, i) : 0;       // des signes dorment partout : le noir n'est jamais vide
      let force = Math.max(voile, chute ** 6 * .6, visible > .2 ? (.35 + .65 * visible) * souffle : 0), lettre = signes[Math.floor(bruit(i * 1.7 + Math.floor(temps * (visible ? 5 : 2) + bruit(i, j) * 9), j) * signes.length)];
      if (venu) force *= 1 - venu * Math.min(1, Math.max(0, 1.9 - Math.hypot((i * c - tete.x) / nl, (j * c - tete.y) / nh) * 2));   // les signes s'écartent devant son nom
      if (force < .07 || ' ' === lettre) continue;
      const ton = force > .86 ? 3 : force > .5 ? 2 : force > .22 ? 1 : 0;
      plume.drawImage(atlas, atlas.lettres.indexOf(lettre) * c * d, ton * c * d, c * d, c * d, i * c, j * c, c, c);
    }
  }

  function chevron([x, y], vers) {
    const c = rayon * .13;
    plume.beginPath();
    plume.moveTo(x - vers * c * .5, y - c); plume.lineTo(x + vers * c * .5, y); plume.lineTo(x - vers * c * .5, y + c);
    Object.assign(plume, { lineWidth: 4, lineCap: 'round', lineJoin: 'round', strokeStyle: '#fff' });
    plume.stroke();
  }

  function ranger() {                                             // l'image d'à côté retourne derrière
    images.forEach((im, i) => { if (i !== ici) { im.style.cssText = ''; im.classList.remove('montree'); } });
  }

  function dessiner(maintenant) {
    image = requestAnimationFrame(dessiner);
    const dt = Math.min(.032, (maintenant - avant) / 1000), temps = maintenant / 1000;
    avant = maintenant;
    // Les gouttes : chacune est tirée par celle de devant, un ressort un peu mou
    gouttes.forEach((g, i) => {
      const but = i ? gouttes[i - 1] : souris, raide = i ? 150 - i * 25 : 210, frein = i ? 17 : 24;
      g.vx += ((but.x - g.x) * raide - g.vx * frein) * dt; g.vy += ((but.y - g.y) * raide - g.vy * frein) * dt;
      g.x += g.vx * dt; g.y += g.vy * dt;
    });
    const bord = Math.max(64, Math.min(240, L * .16));
    const cote = ! souris.la || images.length < 2 ? 0 : souris.x < bord ? -1 : souris.x > L - bord ? 1 : 0;
    if (cote) apporter(voisine(cote));
    const vers = cote && prete[voisine(cote)] ? cote : 0;
    if (vers !== sens && ! ouverte) { sens = vers; ranger(); }
    const voulue = ! souris.la ? 0 : sens ? 1.12 : souris.tenu ? 2.1 : 1;
    taille += (voulue - taille) * (1 - Math.exp(-dt * 9));
    const vite = Math.hypot(gouttes[0].vx, gouttes[0].vy), surElle = souris.la && ! sens && ! ouverte && Math.hypot(gouttes[0].x - L / 2, gouttes[0].y - H / 2) < rayon;
    repos = surElle && vite < LENTE ? repos + dt * 1000 : 0;
    if ('vient' !== etat && repos > 400) passer('vient', maintenant);
    if ('vient' === etat && (vite > BRUSQUE || sens || ouverte || ! souris.la)) passer('tombe', maintenant);   // menée doucement, la bulle emporte son nom

    plume.clearRect(0, 0, L, H);
    let points = null, image2 = null;
    if (ouverte) {
      const part = Math.min(1, (maintenant - ouverte.debut) / ouverte.duree), k = doux(part), loin = Math.hypot(Math.max(ouverte.x, L - ouverte.x), Math.max(ouverte.y, H - ouverte.y)) * 1.06;
      points = cercle([ouverte.x, ouverte.y, ouverte.arrivee ? loin * (1 - part ** 3) : rayon + (loin - rayon) * k], temps);
      image2 = ouverte.arrivee ? null : images[ouverte.vers];
      if (1 === part) {
        if (! ouverte.arrivee) { images[ici].classList.remove('montree'); ici = ouverte.vers; image2.style.cssText = ''; image2.classList.add('montree'); ranger(); image2 = null; }
        ouverte = null; points = null; sens = 0; taille = 0;
      }
    } else if (taille > .03) {
      points = contour(temps);
      image2 = sens ? images[voisine(sens)] : null;
    }
    if (! points) return;
    const forme = trace(points);
    if (image2) {
      image2.style.cssText = `visibility:visible;z-index:1;clip-path:path("${forme}")`;
      if (! ouverte) chevron([gouttes[0].x, gouttes[0].y], sens);
      return;
    }
    const chemin = new Path2D(forme);
    plume.save();
    plume.clip(chemin);
    matrice(points, temps);
    if (etat) ecrireNom(maintenant, dt);
    plume.restore();
  }

  // Une autre pièce peut préparer une image (« sonde:prevoir », detail : son rang) et la demander (« sonde:aller », avec d'où la bulle part) ; « sonde:change » dit laquelle vient
  let demandee = 0;
  async function ouvrir(rang, x, y) {
    if (! images[rang]) return;
    demandee = rang; await apporter(rang);
    if (ouverte || rang === ici || rang !== demandee) return;      // on a changé d'avis pendant qu'elle descendait
    zone.dispatchEvent(new CustomEvent('sonde:change', { detail: rang }));
    if (CALME) { images[ici].classList.remove('montree'); ici = rang; images[ici].classList.add('montree'); return; }
    ranger();
    ouverte = { x, y, vers: rang, debut: performance.now(), duree: PLEIN };
  }
  const aller = (vers, x, y) => ouvrir(voisine(vers), x, y);
  zone.addEventListener('sonde:prevoir', ({ detail }) => apporter(detail));
  zone.addEventListener('sonde:aller', ({ detail: { rang, x, y } }) => { const boite = zone.getBoundingClientRect(); ouvrir(rang, x - boite.left, y - boite.top); });
  bords.forEach(b => b.addEventListener('click', e => {
    const boite = zone.getBoundingClientRect(), vers = +b.dataset.vers;
    aller(vers, e.detail ? e.clientX - boite.left : vers < 0 ? 0 : L, e.detail ? e.clientY - boite.top : H / 2);   // au clavier, elle part du bord
  }));
  if (CALME) return;

  zone.classList.add('vit');
  const suivre = e => {
    const boite = zone.getBoundingClientRect();
    souris.x = e.clientX - boite.left; souris.y = e.clientY - boite.top;
    if (! souris.la) gouttes.forEach(g => Object.assign(g, { x: souris.x, y: souris.y, vx: 0, vy: 0 }));
    souris.la = true; gonfler();
  };
  const partir = () => { souris.la = souris.tenu = false; };
  zone.addEventListener('pointermove', suivre);
  zone.addEventListener('pointerdown', e => { suivre(e); souris.tenu = true; });
  addEventListener('pointerup', e => { souris.tenu = false; if ('mouse' !== e.pointerType) partir(); });
  zone.addEventListener('pointercancel', partir);
  zone.addEventListener('pointerleave', partir);

  new ResizeObserver(preparer).observe(zone);
  document.fonts.ready.then(() => {
    preparer();
    aLEcran(zone, oui => {
      if (oui === visible) return;
      visible = oui;
      cancelAnimationFrame(image);
      if (! oui) return;
      avant = performance.now();
      if (! vu++ && ! document.querySelector('.arrivee')) ouverte = { arrivee: true, x: L / 2, y: H / 2, debut: avant + 700, duree: OUVERTURE };   // SEA se montre un instant, puis se retire ; si la page a son arrivée (pièce arrivee), c'est elle qui dévoile
      image = requestAnimationFrame(dessiner);
    }, .05);
  });
})();
