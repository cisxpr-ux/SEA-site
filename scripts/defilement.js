// Émetteur : envoie « site:defile » avec y (pixels défilés) et lu (part de la page lue, de 0 à 1).
// La barre et les cartes l'écoutent.
{
  let attend = false;
  const emettre = () => {
    attend = false;
    const total = document.documentElement.scrollHeight - innerHeight;
    const y = Math.max(0, scrollY);
    dispatchEvent(new CustomEvent('site:defile', { detail: { y, lu: total > 0 ? Math.min(1, y / total) : 0 } }));
  };
  const demander = () => { if (!attend) { attend = true; requestAnimationFrame(emettre); } };
  addEventListener('scroll', demander, { passive: true });
  for (const moment of ['resize', 'load', 'DOMContentLoaded']) addEventListener(moment, demander);
  document.fonts.ready.then(demander);
}
