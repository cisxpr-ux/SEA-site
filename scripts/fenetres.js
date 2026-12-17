// Un bouton [data-etend] ouvre la sienne par une extension (moteurs/extension.js) : une bulle part de lui et l'amène ; la fenêtre repart dans la même bulle.
// Ouvre et ferme les fenêtres : un bouton [data-ouvre="nom"] ouvre la fenêtre du même nom et referme celle d'avant ;
// [data-ferme], le voile et Échap la referment. [data-ouvre="appel"] mène à WhatsApp si REGLAGES.whatsapp a un numéro,
// sinon à la lettre, avec « Réserver un appel » en sujet. Émet « ouvre » sur la fenêtre, avec le sujet demandé.
{
  let source = null;
  const ouvrir = (nom, sujet = '', depuis) => {
    if (nom === 'appel') {
      if (REGLAGES.whatsapp) return suivre(`https://wa.me/${REGLAGES.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent('Salut ! Je voudrais réserver un appel.')}`);
      nom = 'message';
      sujet = 'Réserver un appel';
    }
    const boite = document.getElementById(nom);
    document.querySelectorAll('dialog[open]').forEach(d => { if (d !== boite) d.close(); });
    if (boite.open) return;
    source = depuis && typeof EXTENSION !== 'undefined' && !CALME ? depuis.getBoundingClientRect() : null; boite.classList.toggle('s-etend', !!source);
    boite.showModal(); if (source) EXTENSION.ouvrir(boite, milieu(source));
    document.activeElement.blur();
    boite.dispatchEvent(new CustomEvent('ouvre', { detail: sujet }));
  };
  const milieu = b => ({ x: b.left + b.width / 2, y: b.top + b.height / 2, de: Math.min(b.width, b.height) / 3 });
  const fermer = async boite => { if (boite.classList.contains('s-etend') && source) await EXTENSION.fermer(boite, { ...milieu(source), duree: 750 }); boite.close(); boite.style.clipPath = ''; };
  document.addEventListener('cancel', e => { if (e.target.matches('.s-etend')) { e.preventDefault(); fermer(e.target); } }, true);
  document.addEventListener('click', e => {
    const bouton = e.target.closest('[data-ouvre]');
    if (bouton) ouvrir(bouton.dataset.ouvre, bouton.dataset.sujet, 'etend' in bouton.dataset && bouton);
    else if (e.target.closest('[data-ferme]')) fermer(e.target.closest('dialog'));
    else if (e.target.matches('dialog:not(.plein)')) e.target.close();
  });
  addEventListener('keydown', e => {
    if (e.key.toLowerCase() !== 'c' || e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input, textarea, dialog') || !document.getElementById('message')) return;
    e.preventDefault();
    ouvrir('message');
  });
}

// Suit une adresse comme un vrai lien.
function suivre(adresse) {
  const a = document.createElement('a');
  a.href = adresse;
  if (adresse.startsWith('http')) { a.target = '_blank'; a.rel = 'noopener'; }
  a.click();
}

// Ouvre la messagerie du visiteur avec le message déjà écrit.
function envoyer(sujet, corps) {
  suivre(`mailto:${REGLAGES.adresse}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(corps)}`);
}

// Copie un texte et le dit sur le bouton pendant deux secondes.
async function copier(bouton, texte) {
  const avant = bouton.textContent;
  try { await navigator.clipboard.writeText(texte); bouton.textContent = 'Copié'; } catch { bouton.textContent = 'Copie refusée'; }
  setTimeout(() => { bouton.textContent = avant; }, 2000);
}
