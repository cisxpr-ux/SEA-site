// La scène se joue une fois, la première fois qu'elle est à l'écran ; tout le mouvement est dans piece.css. Ici, le titre se coupe en lettres, pour qu'elles tombent une à une ; un lecteur d'écran lit la phrase entière.
{
  const zone = document.querySelector('.mains'), titre = zone.querySelector('.mains__titre'), phrase = titre.textContent.trim();
  let n = 0;
  const couper = noeud => [...noeud.childNodes].forEach(x => {
    if (x.nodeType !== Node.TEXT_NODE) return couper(x);
    x.replaceWith(...x.data.split(/(\s+)/).filter(Boolean).map(mot => {
      if (!mot.trim()) return ' ';
      const tout = document.createElement('span'); tout.style.cssText = 'color:inherit;white-space:nowrap';
      tout.append(...[...mot].map(l => { const b = document.createElement('b'); b.textContent = l; b.style.setProperty('--n', n++); b.setAttribute('aria-hidden', 'true'); return b; })); return tout;
    }));
  });
  couper(titre); titre.setAttribute('aria-label', phrase);
  // Les matières du serveur, des pastilles sous le bouton : chacune demande son image à la sonde, qui la télécharge et l'ouvre depuis la pastille ;
  // l'approcher la prépare déjà, et la pastille respire tant que l'image descend
  const sonde = zone.querySelector('.sonde'), matieres = [...zone.querySelectorAll('.mains__matiere')], marquer = i => matieres.forEach((b, j) => { b.setAttribute('aria-pressed', i === j); b.removeAttribute('aria-busy'); }) || zone.classList.toggle('fond-clair', 'clair' in matieres[i].dataset);
  // Les carrés du titre portent les couleurs des deux cubes qu'on ne voit pas. On change de cube : celui qui a sa couleur la laisse au troisième et reçoit celle du cube parti ; ils passent chacun de l'autre côté
  // (piece.css, .passe). Un cube demandé pendant le passage attend sa fin
  const trait = zone.querySelector('.mains__trait'), [...carres] = trait.children, tiers = carres.pop(), teindre = (el, avant, apres) => { el.style.setProperty('--avant', ton(avant)); el.style.setProperty('--ton', ton(apres)); };
  const ton = i => matieres[i].style.getPropertyValue('--ton');
  let cube = 0, voulu = 0, porte = [1, 2];
  const passer = i => {
    voulu = i; if (i === cube || trait.classList.contains('passe')) return;
    porte = porte.map((de, k) => { const vers = de === i ? cube : de, c = carres[k]; teindre(c, de, vers); c.style.setProperty('--c', -c.style.getPropertyValue('--c')); return vers; });
    teindre(tiers, cube, i); cube = i; if (!CALME) trait.classList.add('passe');
  };
  tiers.addEventListener('animationend', () => { trait.classList.remove('passe'); void trait.offsetWidth; passer(voulu); });   // la mesure fait voir l'arrêt au navigateur : sans elle, un second passage ne repartirait pas
  if (sonde && matieres.length) { marquer(0); sonde.addEventListener('sonde:change', ({ detail }) => marquer(detail)); }
  if (sonde && matieres.length === 3) { carres.forEach((c, k) => teindre(c, porte[k], porte[k])); sonde.addEventListener('sonde:change', ({ detail }) => passer(detail)); }
  matieres.forEach((b, i) => ['pointerenter', 'focus'].forEach(e => b.addEventListener(e, () => sonde.dispatchEvent(new CustomEvent('sonde:prevoir', { detail: i })))));
  matieres.forEach((b, i) => b.addEventListener('click', () => { if (b.getAttribute('aria-pressed') !== 'true') b.setAttribute('aria-busy', true); const r = b.getBoundingClientRect(); sonde.dispatchEvent(new CustomEvent('sonde:aller', { detail: { rang: i, x: r.left + r.width / 2, y: r.top + r.height / 2 } })); }));
  // La scène attend que l'arrivée (pièce arrivee) dévoile la page, s'il y en a une
  const jouer = () => aLEcran(zone, vu => vu && zone.classList.add('est-jouee'), .45);
  if (document.querySelector('.arrivee')) addEventListener('site:devoile', jouer, { once: true }); else jouer();
}
