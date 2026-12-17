// Les titres et les éléments [data-net] arrivent flous puis deviennent nets en entrant à l'écran.
// Un élément [data-ecrit] reçoit seulement la classe « ecrit », qui lance sa propre animation.
{
  const cibles = document.querySelectorAll('main h2, [data-net]');
  const guet = new IntersectionObserver(entrees => entrees.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.remove('attend');
    e.target.classList.add('ecrit');
    guet.unobserve(e.target);
  }), { rootMargin: '0px 0px -12% 0px' });
  cibles.forEach(c => {
    if (!CALME) { c.classList.add('attend'); requestAnimationFrame(() => c.classList.add('nette')); }
    guet.observe(c);
  });
  document.querySelectorAll('[data-ecrit]').forEach(a => guet.observe(a));
}
