// Les paquets : comme dans un jeu, on ne charge que la zone où l'on est. La page s'ouvre avec sa première scène ; puis, au calme, la zone d'à côté se prépare,
// un écran à l'avance ; les autres attendent leur tour. Une image peut aussi se demander à l'unité (PAQUET.image) : elle ne vient que si l'on en a besoin.
// LOURDES (contenu.js) : pour chaque pièce lourde, ses scripts dans l'ordre et les images que ses scripts lisent. Le constructeur du site (site.mjs) l'écrit.
// Sur un serveur, un script lit les images à leur adresse. Ouvert d'un double-clic, le navigateur l'interdit : l'image vient alors d'un petit script à son nom, dans scripts/paquets/.
const SUR_SERVEUR = self.origin !== 'null' && location.protocol !== 'file:';
const TEXTURES = SUR_SERVEUR ? new Proxy({}, { get: (_, chemin) => chemin }) : {};
// Un modèle .glb, déjà là ou à son adresse
const MODELE = async chemin => new THREE.GLTFLoader().parseAsync(SUR_SERVEUR ? await (await fetch(chemin)).arrayBuffer() : Uint8Array.from(atob(TEXTURES[chemin].split(',')[1]), c => c.charCodeAt(0)).buffer, '');

const PAQUET = (() => {
  const venus = {};
  // Un script ne vient qu'une fois ; demandés ensemble, ils descendent ensemble et se jouent dans l'ordre
  const script = nom => venus[nom] ??= new Promise((oui, non) => {
    const s = document.createElement('script'); s.async = false; s.src = `scripts/${nom}.js`; s.onload = oui;
    s.onerror = () => { delete venus[nom]; s.remove(); non(new Error(`Paquet absent : ${nom}`)); }; document.head.append(s);
  });
  const image = async chemin => { if (!SUR_SERVEUR) await script(`paquets/${chemin.replace(/^images\//, '').replace(/\W+/g, '-')}`); return TEXTURES[chemin]; };
  // Une zone : d'abord les images de la page, dont l'adresse attend dans data-zone-src (data-src, lui, attend qu'un script le demande) ; puis ce que lisent ses scripts, et ses scripts
  const poser = z => z.querySelectorAll('[data-zone-srcset],[data-zone-src]').forEach(e => { if (e.dataset.zoneSrcset) e.srcset = e.dataset.zoneSrcset; if (e.dataset.zoneSrc) e.src = e.dataset.zoneSrc; });
  const zone = async z => { const { images, scripts } = LOURDES[z.dataset.paquet]; poser(z); await Promise.all(images.map(image)); await Promise.all(scripts.map(script)); };
  return { image, zone };
})();

// Un écran à l'avance, à peine moins pour ne pas toucher celui d'après, dans un sens comme dans l'autre ; après l'ouverture, jamais pendant. Si le réseau coupe, la zone se redemande au prochain passage.
{
  const veiller = new IntersectionObserver(vues => vues.forEach(({ isIntersecting, target }) => {
    if (!isIntersecting) return; veiller.unobserve(target);
    PAQUET.zone(target).catch(e => { console.warn(e.message); setTimeout(() => veiller.observe(target), 4000); });
  }), { rootMargin: '95% 0px' });
  const commencer = () => document.querySelectorAll('[data-paquet]').forEach(z => veiller.observe(z));
  const auCalme = () => self.requestIdleCallback ? requestIdleCallback(commencer, { timeout: 2000 }) : setTimeout(commencer, 600);
  if (document.readyState === 'complete') auCalme(); else addEventListener('load', auCalme, { once: true });
}
