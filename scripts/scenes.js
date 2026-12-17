// Les scènes (.scene, base.css) : un coup de molette ou de flèche, même petit, mène à la scène d'après ou d'avant. Une scène qui garde la molette pour elle (la tour, quand on lit une page)
// retient l'événement : on n'y touche pas. Au doigt, l'accroche du défilement suffit.
{
  const scenes = [...document.querySelectorAll('.scene')];
  let pris = 0;
  const passer = sens => {
    const ici = scenes.reduce((m, s, i) => Math.abs(s.getBoundingClientRect().top) < Math.abs(scenes[m].getBoundingClientRect().top) ? i : m, 0), vers = scenes[ici + sens];
    if (!vers) return false;
    pris = performance.now() + 1000; vers.scrollIntoView({ behavior: CALME ? 'instant' : 'smooth' }); return true;
  };
  if (scenes.length) {
    addEventListener('wheel', ev => {
      if (ev.defaultPrevented || ev.ctrlKey || ev.target.closest('dialog') || Math.abs(ev.deltaY) < 2) return;
      if (performance.now() < pris) { ev.preventDefault(); pris = Math.max(pris, performance.now() + 120); return; }   // l'élan d'un pavé tactile ne saute pas deux scènes
      if (passer(Math.sign(ev.deltaY))) ev.preventDefault();
    }, { passive: false });
    addEventListener('keydown', ev => {
      const sens = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[ev.key];
      if (sens && !ev.defaultPrevented && !ev.target.closest('dialog,input,textarea') && passer(sens)) ev.preventDefault();
    });
  }
}
