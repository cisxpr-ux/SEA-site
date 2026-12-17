// Le livre qui sort d'une boîte : il monte, prend son élan, fait un tour sur lui-même en venant devant, et flotte, fermé, le nom du visiteur sur sa couverture de soie ; puis il s'ouvre.
// L'objet et ses faces viennent de l'outil Livre (outils/3DWEB/livre : livre.js, habillage.js) ; ici, seulement sa mise en scène, sur une toile transparente.
//   const l = LIVRE.creer({ toile, matieres: { toile, marque }, modele, ecrire })    matieres : des images déjà lues ; ecrire(prenom) : { titre, gauche, droite }, le titre et les deux pages
//   await l.habiller('Léa')       ses faces, à ce nom ; pendant qu'on l'écrit, la couverture seule : l.habiller('Lé', ['plat'])
//   l.sortir() ; l.ouvrir()       des promesses, tenues au bout du mouvement ; l.ranger() : de retour dans la boîte, sans mouvement ; l.finir(ouvert) : au bout, sans mouvement
//   l.avancer(dt) ; l.peindre({ depart, but, regard })    depart : le milieu du bord de la boîte ; but : sa place devant ({ x, y, h }) ; regard : le curseur, de -1 à 1
// Les places sont en centièmes de la largeur du bouquet, depuis le milieu de la toile, y vers le bas ; h est la hauteur du livre. l.dehors dit s'il a fini de sortir : avant, la boîte le cache encore en bas.
const LIVRE = (() => {
  'use strict';
  const MONTE = .95, VOL = [.6, 1.3], OUVRE = 1.25, PETIT = .53;           // secondes : il monte ; il vient devant (quand, combien) ; il s'ouvre ; sa taille dans la boîte, en part de sa taille devant
  const borner = v => Math.min(1, Math.max(0, v)), entre = (a, b, k) => a + (b - a) * k, douce = k => k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2;
  const elan = k => 1 - Math.exp(-5.4 * k) * Math.cos(5.6 * k) * (1 - borner(k));   // il dépasse à peine, puis revient
  const couverture = k => douce(borner(k / .88)) + (k > .74 ? Math.sin((k - .74) / .26 * Math.PI) * .014 : 0);

  function creer({ toile, matieres, modele, ecrire, large }) {
    const rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, alpha: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 1, 2000);
    rendu.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); rendu.shadowMap.enabled = true;
    const [l, h] = modele.page, rapport = l / h;
    // La lumière de la photo du coffret : une fenêtre en haut à gauche, et la pièce claire tout autour
    const fenetre = new THREE.DirectionalLight(0xfffaf2, 2.1), piece = new THREE.HemisphereLight(0xffffff, 0xcfe3e6, 1.75); fenetre.position.set(-60, 90, 120); fenetre.castShadow = true;
    Object.assign(fenetre.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 320 }); fenetre.shadow.mapSize.setScalar(1024); fenetre.shadow.radius = 6; fenetre.shadow.intensity = .5; fenetre.shadow.bias = -.002; fenetre.shadow.normalBias = .4;
    const porte = new THREE.Group(), couche = new THREE.Group(); couche.rotation.x = Math.PI / 2; porte.add(couche); scene.add(fenetre, piece, porte);   // couché dans son repère, le livre se relève face à nous

    let livre = null, textures = {}, demande = 0;
    const texture = image => { const t = new THREE.Texture(image); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; };
    async function habiller(prenom, noms) {
      const n = ++demande, { titre, gauche, droite } = ecrire(prenom), faces = await MODULES.habillage.dessinerFaces({ ...modele, couverture: { ...modele.couverture, titre } }, modele, { toile: matieres.toile, gauche, droite }, noms);
      if (n !== demande) return;                                            // une lettre de plus est déjà arrivée
      if (livre) { for (const [nom, image] of Object.entries(faces)) { textures[nom].image = image; textures[nom].needsUpdate = true; } return; }
      textures = Object.fromEntries(Object.entries({ ...faces, ...matieres }).map(([nom, image]) => [nom, texture(image)]));
      livre = MODULES.livre.creerLivre({ rapport, chasse: modele.chasse / h, angle: modele.angle / h, epais: modele.epaisseur, ruban: { largeur: modele.ruban.largeur / h, depasse: modele.ruban.depasse / h }, ...textures });
      couche.add(livre.groupe);
    }

    let temps = 0, sorti = -1, ouvert = -1, fini = {};                       // depuis quand il sort, depuis quand il s'ouvre ; négatif : pas encore
    const tenir = nom => new Promise(oui => { fini[nom] = oui; });
    const dire = nom => { fini[nom]?.(); delete fini[nom]; };
    const bout = VOL[0] + VOL[1];
    return {
      habiller,
      get dehors() { return sorti > VOL[0] + .12; },
      sortir() { sorti = 0; ouvert = -1; return tenir('sorti'); },
      ouvrir() { ouvert = 0; return tenir('ouvert'); },
      ranger() { sorti = ouvert = -1; fini = {}; },
      finir(entier) { sorti = bout; ouvert = entier ? OUVRE : -1; },
      avancer(dt) {
        temps += dt;
        if (sorti >= 0 && sorti < bout) { sorti = Math.min(bout, sorti + dt); if (sorti === bout) dire('sorti'); }
        if (ouvert >= 0 && ouvert < OUVRE) { ouvert = Math.min(OUVRE, ouvert + dt); if (ouvert === OUVRE) dire('ouvert'); }
      },
      peindre({ depart, but, regard = { x: 0, y: 0 } }) {
        if (!livre) return;
        const r = rendu.getPixelRatio(), L = toile.clientWidth, H = toile.clientHeight; if (!L) return;
        if (toile.width !== Math.floor(L * r) || toile.height !== Math.floor(H * r)) rendu.setSize(L, H, false);
        porte.visible = sorti >= 0;
        if (porte.visible) {
          const haut = large * H / L; camera.aspect = L / H; camera.position.z = haut / 2 / Math.tan(Math.PI / 12); camera.updateProjectionMatrix();   // une unité : un centième de la largeur du bouquet
          const m = elan(sorti / MONTE), v = douce(borner((sorti - VOL[0]) / VOL[1])), o = couverture(borner(ouvert / OUVRE)), petit = but.h * PETIT, reste = 1 - borner(o), t = temps;
          livre.poser(o, .35 * borner(o));
          livre.groupe.position.set(-reste * rapport / 2, -livre.plan / 2, 0);   // fermé, centré sur sa couverture ; ouvert, sur sa reliure
          const yBoite = entre(depart.y + petit * .56, depart.y - petit * .53, m);   // caché derrière le devant de la boîte, puis posé juste au-dessus
          porte.position.set(entre(depart.x, but.x, v), -entre(yBoite, but.y, v) + Math.sin(v * Math.PI) * but.h * .1 + Math.sin(t * 1.1) * .8 * v, Math.sin(v * Math.PI) * 14);
          porte.scale.setScalar(entre(petit, but.h, v));
          const flotte = entre(1, .45, borner(o));                            // ouvert, il se tient plus tranquille, pour qu'on le lise
          porte.rotation.set(entre(-.1, .1, v) + (Math.sin(t * .8) * .035 + regard.y * .14) * v * flotte, entre(-.3, -.26 * reste, v) + 2 * Math.PI * v + (Math.sin(t * .53) * .06 + regard.x * .24) * v * flotte, entre(-.09, .045 * reste, v) + Math.sin(t * .63) * .018 * flotte, 'YXZ');
        }
        rendu.render(scene, camera);
      },
    };
  }
  return { creer };
})();
