// La demande de maquette : les questions en plein écran (CONTENU.maquette), une réponse passe à la suivante,
// puis les coordonnées. La demande part par la messagerie du visiteur, ou se copie. Une autre pièce peut déjà connaître son prénom (« visiteur:prenom ») : il est alors écrit d'avance.
{
  const { titre, phrase, questions } = CONTENU.maquette;
  const boite = document.querySelector('#maquette');
  const corps = boite.querySelector('.maquette-corps');
  const avance = boite.querySelector('.avance i');
  const reponses = [];
  const coordonnees = { prenom: '', joindre: '', site: '' };
  let etape = 0;

  const retour = () => etape ? `<button class="lien" data-recule>${icone('fleche-gauche')}Retour</button>` : '';
  const afficher = () => {
    const q = questions[etape];
    avance.style.width = `${(etape + 1) / (questions.length + 1) * 100}%`;
    boite.scrollTop = 0;
    corps.innerHTML = q
      ? `${etape ? retour() : `<div class="couverture"></div><h2>${titre}</h2><p>${phrase}</p>`}
        <h3 id="question">${q.titre}</h3><div class="reponses" role="radiogroup" aria-labelledby="question">${q.choix.map(([dessin, texte, detail]) =>
          `<button role="radio" aria-checked="${reponses[etape] === texte}" data-reponse="${texte}">${icone(dessin)}<span><b>${texte}</b>${detail ? `<i>${detail}</i>` : ''}</span><u></u></button>`).join('')}</div>`
      : `${retour()}<h3>Je t'envoie ça où ?</h3><form class="coordonnees">
          <label>Ton prénom<input id="maquette-prenom" name="prenom" autocomplete="given-name" required></label>
          <label>Ton e-mail ou ton téléphone<input id="maquette-joindre" name="joindre" required></label>
          <label>Ton site ou ton Instagram, si tu en as un<input id="maquette-site" name="site"></label>
          <div><button type="button" class="bouton clair" data-copie>Copier</button><button class="bouton">Envoyer ma demande</button></div></form>`;
    if (!q) for (const [n, v] of Object.entries(coordonnees)) corps.querySelector('form').elements[n].value = v;
  };
  const demande = () => [...questions.map((q, i) => `${q.cle} : ${reponses[i]}`), `Prénom : ${coordonnees.prenom}`, `Contact : ${coordonnees.joindre}`,
    ...(coordonnees.site ? [`Lien : ${coordonnees.site}`] : [])].join('\n');

  corps.addEventListener('click', e => {
    const choisi = e.target.closest('[data-reponse]');
    if (choisi) {
      reponses[etape] = choisi.dataset.reponse;
      corps.querySelectorAll('[data-reponse]').forEach(b => b.setAttribute('aria-checked', b === choisi));
      const ici = etape;
      attendre(320).then(() => { if (etape === ici) { etape++; afficher(); } });
    } else if (e.target.closest('[data-recule]')) { etape--; afficher(); }
    else if (e.target.closest('[data-copie]')) copier(e.target.closest('[data-copie]'), demande());
  });
  corps.addEventListener('input', e => { coordonnees[e.target.name] = e.target.value; });
  corps.addEventListener('submit', e => { e.preventDefault(); envoyer('Ma maquette offerte', demande()); });
  addEventListener('visiteur:prenom', ({ detail }) => { coordonnees.prenom = detail || coordonnees.prenom; });
  boite.addEventListener('ouvre', afficher);
}
