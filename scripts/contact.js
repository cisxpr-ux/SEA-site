// Écrit l'adresse du site (REGLAGES.adresse) dans le tiroir de contact.
{
  const lien = document.querySelector('[data-adresse]');
  lien.href = `mailto:${REGLAGES.adresse}`;
  lien.querySelector('i').textContent = REGLAGES.adresse;
}
