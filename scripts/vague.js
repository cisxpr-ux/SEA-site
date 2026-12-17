// Le liseré entre deux scènes : on ne le voit que quand la bordure est à l'écran, et la matière glisse avec le défilement. Rien ne tourne quand on est posé sur une scène.
{
  const vagues = [...document.querySelectorAll('.vague')];
  const suivre = () => vagues.forEach(v => {
    const r = v.getBoundingClientRect(), p = (r.top + r.height / 2) / innerHeight, dedans = p > .002 && p < .998; v.classList.toggle('passe', dedans);
    if (dedans && !CALME) v.style.setProperty('--part', p.toFixed(3));
  });
  addEventListener('site:defile', suivre);
}
