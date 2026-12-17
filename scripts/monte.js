// Ne remplacer que le texte. Les dessins, les commandes et leurs écouteurs restent en place.
for (const cible of document.querySelectorAll('nav a, button, .bouton, .appel b, .menu-haut a b, .monte-appel')) {
  for (const texte of [...cible.childNodes]) {
    if (texte.nodeType !== Node.TEXT_NODE || !texte.data.trim()) continue;
    const cadre = document.createElement('span');
    const mot = document.createElement('span');
    const copie = document.createElement('span');
    cadre.className = 'monte';
    mot.className = 'monte__mot';
    copie.setAttribute('aria-hidden', 'true');
    copie.textContent = texte.data;
    texte.replaceWith(cadre);
    mot.append(texte, copie);
    cadre.append(mot);
  }
}
