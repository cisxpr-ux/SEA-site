// Receveur de « site:defile » : range le bandeau, assombrit la barre après la première scène, tourne l'anneau de lecture, fait glisser la pastille sur le lien de la
// section en cours, et cache l'étiquette WhatsApp devant une section [data-sans-appel]. Sous la souris, la pastille suit le lien visé, puis revient.
// Sur téléphone, le nom de la section (« Menu » en haut de page) déplie le menu.
{
  const racine = document.documentElement, barre = document.querySelector('.barre');
  const liens = barre.querySelector('.barre__liens'), nom = barre.querySelector('.barre__nom'), texte = nom.querySelector('span'), anneau = barre.querySelector('.barre__anneau');
  const adresses = [...liens.querySelectorAll('a')], buts = adresses.map(a => document.querySelector(a.hash)), sections = [...document.querySelectorAll('[data-nom]')];
  let ferme = false, courant = null;

  const deplier = oui => { racine.classList.toggle('deplie', oui); nom.setAttribute('aria-expanded', oui); };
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
    const titre = sombre ? courante.dataset.nom : 'Menu';
    if (texte.textContent !== titre) { texte.textContent = titre; deplier(false); }
    anneau.style.setProperty('--part', detail.lu * 100);
  });

  adresses.forEach(a => ['pointerenter', 'focus'].forEach(e => a.addEventListener(e, () => viser(a))));
  ['pointerleave', 'focusout'].forEach(e => liens.addEventListener(e, () => viser(courant)));
  document.fonts.ready.then(() => viser(courant));
  document.querySelector('[data-ranger]').addEventListener('click', () => { ferme = true; racine.classList.add('range'); });
  nom.addEventListener('click', () => deplier(!racine.classList.contains('deplie')));
  document.addEventListener('click', e => { if (!e.target.closest('.barre__nom')) deplier(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') deplier(false); });
}
