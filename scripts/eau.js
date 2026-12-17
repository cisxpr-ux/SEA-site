// L'eau : elle prend une photo déjà dans la page et fait couler ce qui est de l'eau dedans. Rien n'est redessiné : chaque point relit la photo un peu plus haut dans le courant ; deux lectures
// décalées d'un demi-tour se fondent l'une dans l'autre, et le mouvement ne s'arrête jamais. La toile est posée juste sur l'image, au même cadrage, et reste transparente partout ailleurs ; elle paraît, se découpe et s'efface avec elle.
// donnees.images : [{ photo, eau, courant, cadre }] : le nom de la photo, son seul rectangle d'eau, le courant et la place du rectangle, rendus par outils/sites/courant.py. Une toile ne naît, et son rectangle ne se télécharge, que le jour où sa photo se montre. Mouvement réduit, ou pas de WebGL : la photo, simplement.
{
  const SOMMET = 'attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const ENCRE = `precision highp float;varying vec2 u;uniform sampler2D photo,courant;uniform float t;uniform vec2 taille;
    float bruit(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5453);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
    vec3 lueur(vec3 c){float e=max(0.,min(c.g,c.b+.12)-c.r*.5-.06);return vec3(.22,1.,.86)*e;}
    void main(){
      vec2 force=texture2D(courant,vec2(.5+u.x*.5,u.y)).rg,sens=(texture2D(courant,vec2(u.x*.5,u.y)).rg-.502)*2.;
      vec2 px=1./taille,q=u*taille;
      // l'eau : deux lectures qui glissent dans le courant, chacune repart de zéro quand elle est invisible ; un grain de retard par endroits, pour qu'elles ne repartent pas toutes ensemble
      float retard=bruit(q*.012)*.9,a=fract(t*.16+retard),b=fract(a+.5),long_=34.;
      vec2 houle=vec2(sin(q.y*.018+t*1.1),cos(q.x*.015+t*.9))*2.6;
      vec2 ua=u-(sens*long_*(a-.5)+houle)*force.r*px,ub=u-(sens*long_*(b-.5)+houle)*force.r*px;
      vec3 eau=mix(texture2D(photo,ua).rgb,texture2D(photo,ub).rgb,abs(1.-2.*a));
      float clair=min(eau.r,min(eau.g,eau.b));
      eau*=1.+force.r*((bruit(q*.045-sens*t*2.2+vec2(0,t*.5))-.5)*.34+smoothstep(.5,.8,clair)*(bruit(q*.22+t*3.)-.45)*.5);
      // les reflets : la lumière se tord et respire
      vec2 tord=vec2(bruit(q*.014+vec2(t*.5,0))-.5,bruit(q*.014+vec2(7.,t*.45))-.5)*26.+vec2(bruit(q*.04-t*.6)-.5,bruit(q*.04+9.+t*.5)-.5)*9.;
      // seule la lumière turquoise bouge : on la retire de la photo, et on la repose tordue ; le verre, ses traits et le quadrillage, dessous, ne bougent pas
      vec3 fixe=texture2D(photo,u).rgb;vec3 feu=fixe-lueur(fixe)*force.g+lueur(texture2D(photo,u+tord*force.g*px).rgb)*force.g*(1.+(bruit(q*.02+vec2(-t*.6,t*.3))-.42)*1.1);
      float k=clamp(max(force.r,force.g)*3.,0.,1.);gl_FragColor=vec4(mix(feu,eau,step(force.g,force.r)),1.)*k;
    }`;
  const lire = source => new Promise((oui, non) => { const im = new Image(); im.onload = () => oui(im); im.onerror = non; im.src = source; });

  async function couler(photo, { eau, courant, cadre }, montree) {
    const L = photo.naturalWidth, H = photo.naturalHeight, [vue, sens] = await Promise.all([eau, courant].map(async nom => lire(await PAQUET.image(nom)))), toile = document.createElement('canvas');
    toile.width = L; toile.height = H; const gl = toile.getContext('webgl', { premultipliedAlpha: true, antialias: false }); if (!gl) return;
    gl.viewport(cadre[0], H - cadre[1] - cadre[3], cadre[2], cadre[3]);
    const prog = gl.createProgram(); for (const [type, code] of [[gl.VERTEX_SHADER, SOMMET], [gl.FRAGMENT_SHADER, ENCRE]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return console.warn(gl.getShaderInfoLog(s)); gl.attachShader(prog, s); }
    gl.linkProgram(prog); gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
    [vue, sens].forEach((im, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); });
    const la = nom => gl.getUniformLocation(prog, nom); gl.uniform1i(la('photo'), 0); gl.uniform1i(la('courant'), 1); gl.uniform2f(la('taille'), cadre[2], cadre[3]);
    const s = getComputedStyle(photo); toile.setAttribute('aria-hidden', 'true'); toile.className = photo.className; toile.style.cssText = `position:absolute;left:0;top:0;width:100%;height:100%;object-fit:${s.objectFit};object-position:${s.objectPosition};pointer-events:none`;
    photo.closest('picture,div').after(toile); toile.hidden = true;
    let boucle = 0;
    const dessiner = t => { boucle = requestAnimationFrame(dessiner); const ici = montree(); toile.hidden = !ici; if (!ici) return; toile.style.clipPath = photo.style.clipPath; toile.style.zIndex = photo.style.zIndex; gl.uniform1f(la('t'), t / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    new IntersectionObserver(([e]) => { cancelAnimationFrame(boucle); if (e.isIntersecting) boucle = requestAnimationFrame(dessiner); }).observe(photo);
  }
  if (!CALME) for (const paire of CONTENU.eau.images) for (const photo of document.querySelectorAll('img')) {
    const fichier = `/${paire.photo}.webp`, sources = [photo, ...photo.closest('picture')?.querySelectorAll('source') || []];
    if (!sources.some(s => ['src', 'srcset', 'data-src', 'data-srcset'].some(a => s.getAttribute(a)?.endsWith(fichier)))) continue;
    const montree = () => photo.currentSrc.endsWith(fichier) && photo.naturalWidth > 0 && getComputedStyle(photo).visibility === 'visible';
    const veille = () => montree() ? couler(photo, paire, montree) : setTimeout(veille, 200); veille();
  }
}
