// Receveur de « site:defile » : range le bandeau, assombrit la barre après la première scène, colore la vague du logo avec la part de page lue, fait glisser la pastille sur le lien de la
// section en cours, et cache l'étiquette WhatsApp devant une section [data-sans-appel]. Sous la souris, la pastille suit le lien visé, puis revient.
// Sur téléphone, un hamburger ouvre le menu en papier (piece.css) ; ses images descendent au premier toucher.
{
  const racine = document.documentElement, barre = document.querySelector('.barre');
  const liens = barre.querySelector('.barre__liens'), burger = barre.querySelector('.barre__burger'), menu = document.getElementById('menu');
  const adresses = [...liens.querySelectorAll('a')], buts = adresses.map(a => document.querySelector(a.hash)), sections = [...document.querySelectorAll('[data-nom]')];
  let ferme = false, courant = null, section = null;

  const images = () => Promise.all([...menu.querySelectorAll('[data-src]')].map(im => { im.src = im.dataset.src; delete im.dataset.src; return im.decode().catch(() => {}); }));
  const deplier = async oui => { if (oui) await images(); racine.classList.toggle('deplie', oui); menu.inert = !oui; burger.setAttribute('aria-expanded', oui); burger.setAttribute('aria-label', oui ? 'Fermer le menu' : 'Ouvrir le menu'); };
  const viser = lien => {
    adresses.forEach(a => a.classList.toggle('est-vise', a === lien)); liens.classList.toggle('vise', !!lien); if (!lien) return;
    liens.style.setProperty('--x', `${lien.offsetLeft}px`); liens.style.setProperty('--l', `${lien.offsetWidth}px`);
  };

  addEventListener('site:defile', ({ detail }) => {
    const sombre = detail.y > innerHeight * .75, seuil = innerHeight * .4, hauts = buts.map(b => b?.getBoundingClientRect().top ?? Infinity);
    const courante = sections.findLast(s => s.getBoundingClientRect().top < seuil) || sections[0];
    racine.classList.toggle('range', ferme || detail.y > 40);
    racine.classList.toggle('sombre', sombre);
    racine.classList.toggle('fin', courante === sections.at(-1));
    racine.classList.toggle('sans-appel', 'sansAppel' in courante.dataset);
    const passes = hauts.filter(h => h < seuil), lien = passes.length ? adresses[hauts.indexOf(Math.max(...passes))] : null;
    if (lien !== courant) { courant?.removeAttribute('aria-current'); lien?.setAttribute('aria-current', 'true'); courant = lien; if (!liens.matches(':hover')) viser(lien); }
    if (courante !== section) { if (section) deplier(false); section = courante; }
    barre.style.setProperty('--part', (detail.lu * 100).toFixed(1));
  });

  adresses.forEach(a => ['pointerenter', 'focus'].forEach(e => a.addEventListener(e, () => viser(a))));
  ['pointerleave', 'focusout'].forEach(e => liens.addEventListener(e, () => viser(courant)));
  document.fonts.ready.then(() => viser(courant));
  document.querySelector('[data-ranger]').addEventListener('click', () => { ferme = true; racine.classList.add('range'); });
  burger.addEventListener('pointerdown', images, { once: true });
  burger.addEventListener('click', () => deplier(!racine.classList.contains('deplie')));
  document.addEventListener('click', e => { if (racine.classList.contains('deplie') && !e.target.closest('.barre__burger') && !(e.target.closest('.menu') && !e.target.closest('a'))) deplier(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') deplier(false); });
}
