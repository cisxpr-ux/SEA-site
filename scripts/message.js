// La lettre part par la messagerie du visiteur, déjà écrite, ou se copie. Son brouillon reste dans son navigateur.
{
  const lettre = document.querySelector('#message');
  const formulaire = lettre.querySelector('form');
  const champs = formulaire.elements;
  const cle = 'brouillon-lettre';

  try { for (const [n, v] of Object.entries(JSON.parse(localStorage.getItem(cle)) || {})) if (champs[n]) champs[n].value = v; } catch {}
  formulaire.addEventListener('input', () => {
    try { localStorage.setItem(cle, JSON.stringify({ de: champs.de.value, sujet: champs.sujet.value, texte: champs.texte.value })); } catch {}
  });
  lettre.addEventListener('ouvre', e => { if (e.detail) champs.sujet.value = e.detail; });
  const corps = () => `${champs.texte.value}\n\n${champs.de.value}`;
  formulaire.addEventListener('submit', e => { e.preventDefault(); envoyer(champs.sujet.value, corps()); });
  formulaire.querySelector('[data-copier]').addEventListener('click', e => copier(e.target, `${champs.sujet.value}\n\n${corps()}`));
}
