// La vague entre deux scènes : sa force suit la place de la couture dans l'écran, nulle en haut et en bas, pleine au milieu. Rien ne tourne quand on est posé sur une scène.
{
  const vagues = [...document.querySelectorAll('.vague')];
  const suivre = () => vagues.forEach(v => {
    const p = v.getBoundingClientRect().top / innerHeight, dedans = p > .002 && p < .998; v.classList.toggle('passe', dedans); if (!dedans) return;
    v.style.setProperty('--force', (Math.sin(p * Math.PI) ** .55).toFixed(3)); v.style.setProperty('--part', p.toFixed(3));
  });
  if (!CALME) addEventListener('site:defile', suivre);
}
