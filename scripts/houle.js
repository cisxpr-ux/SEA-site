// Dessine les nappes de mer dans chaque [data-houle] : un jeton de couleur du thème par nappe, de haut en bas,
// la dernière descend jusqu'au bord. Le tracé se répète, la houle boucle donc sans saut.
{
  const trace = (creux, vagues) => {
    const pas = 1000 / vagues / 2;
    let d = `M0 ${creux}`;
    for (let i = 0; i < vagues * 2; i++) {
      const x = i * pas * 2;
      d += `C${x + pas * .36} ${creux} ${x + pas * .64} 0 ${x + pas} 0S${x + pas * 1.64} ${creux} ${x + pas * 2} ${creux}`;
    }
    return `${d}V1000H0Z`;
  };
  document.querySelectorAll('[data-houle]').forEach(zone => {
    const couleurs = zone.dataset.houle.split(' ');
    zone.innerHTML = couleurs.map((couleur, i) =>
      `<svg viewBox="0 0 2000 1000" preserveAspectRatio="none" style="top:${i * 100 / (couleurs.length + .4)}%;--duree:${[19, 26, 22, 30][i]}s;${i % 2 ? 'animation-direction:reverse' : ''}"><path fill="var(--${couleur})" d="${trace(110, i % 2 ? 2 : 3)}"/></svg>`).join('');
  });
}
