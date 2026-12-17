// Le volume d'une photo : un objet gonflé, photographié de face sur fond transparent, devient un vrai volume qu'on peut faire tourner. Son épaisseur se lit dans sa silhouette (plus on est loin du bord, plus
// c'est épais) ; la photo couvre l'avant et l'arrière. De face, on voit la photo telle quelle ; en tournant, la lumière reste à sa place et glisse sur la matière.
//   const v = VOLUME.ouvrir(); const o = await v.poser(adresse, epaisseur);   epaisseur : en parts de la largeur ; l'adresse doit pouvoir se lire (PAQUET.image)
//   v.peindre(o, angle, toile);                                                dans une toile 2D plus large que la photo de MARGE de chaque côté
const VOLUME = (() => {
  'use strict';
  const MARGE = .12, N = 84;                                              // la marge autour de la photo ; les mailles en largeur
  const SOMMET = `attribute vec3 p;attribute vec2 uv;attribute vec3 n;uniform float a,m;uniform vec2 r;varying vec2 u;varying vec3 nt,n0;
    void main(){float c=cos(a),s=sin(a);vec3 q=vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);nt=vec3(n.x*c+n.z*s,n.y,n.z*c-n.x*s);n0=n;u=uv;float w=1.-q.z*.34*abs(s);gl_Position=vec4(q.x/m*2.,q.y/r.y/m*2.,-q.z*.8*w,w);}`;
  const ENCRE = `precision highp float;varying vec2 u;varying vec3 nt,n0;uniform sampler2D photo;
    float eclat(vec3 n,vec3 l,float f){return pow(max(dot(n,normalize(l+vec3(0,0,1))),0.),f);}
    float lumiere(vec3 n){return .75*eclat(n,vec3(-.55,.6,.6),26.)+.5*eclat(n,vec3(.8,.35,.5),40.);}
    void main(){vec4 c=texture2D(photo,u);if(c.a<.04)discard;vec3 n=normalize(nt),d=normalize(n0);d.z=abs(d.z);float face=.62+.38*max(n.z,0.),avant=.62+.38*max(d.z,0.);
      vec3 k=c.rgb/max(c.a,.001)*(face/avant)*(1.+.35*(n.y-d.y))+vec3(lumiere(n)-lumiere(d))*.8;gl_FragColor=vec4(clamp(k,0.,1.)*c.a,c.a);}`;

  // L'épaisseur, d'après la silhouette : la distance au bord, puis la courbe d'une feuille gonflée
  function gonfler(im, l, h) {
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = l; c.height = h; x.drawImage(im, 0, 0, l, h); const d = x.getImageData(0, 0, l, h).data, e = new Float32Array(l * h);
    const lire = (i, j) => i < 0 || j < 0 || i >= l || j >= h ? 0 : e[j * l + i]; for (let i = 0; i < l * h; i++) e[i] = d[i * 4 + 3] > 110 ? 1e3 : 0;
    const passer = (i, j, s) => { const k = j * l + i; if (e[k]) e[k] = Math.min(e[k], lire(i - s, j) + 1, lire(i, j - s) + 1, lire(i - s, j - s) + 1.414, lire(i + s, j - s) + 1.414); };
    for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) passer(i, j, 1); for (let j = h - 1; j >= 0; j--) for (let i = l - 1; i >= 0; i--) passer(i, j, -1);
    const plus = e.reduce((m, v) => Math.max(m, v), 0); let z = e.map(v => v ? Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, v / plus)) ** 2)) : 0);
    for (let n = 0; n < 4; n++) z = z.map((v, k) => { if (!v) return 0; const i = k % l, j = k / l | 0; let s = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) s += i + a < 0 || j + b < 0 || i + a >= l || j + b >= h ? 0 : z[(j + b) * l + i + a]; return s / 9; });
    return z;
  }

  function ouvrir() {
    const toile = document.createElement('canvas'), gl = toile.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!gl) return null;
    const prog = gl.createProgram(); for (const [type, code] of [[gl.VERTEX_SHADER, SOMMET], [gl.FRAGMENT_SHADER, ENCRE]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; } gl.attachShader(prog, s); }
    gl.linkProgram(prog); gl.useProgram(prog); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const ou = n => gl.getAttribLocation(prog, n), uni = n => gl.getUniformLocation(prog, n);

    return {
      MARGE,
      async poser(adresse, epaisseur) {
        const im = new Image(); im.src = adresse; await im.decode();
        const haut = im.naturalHeight / im.naturalWidth, l = N, h = Math.round(N * haut), z = gonfler(im, l, h), donnees = [], index = [], zz = (i, j) => z[Math.min(h - 1, Math.max(0, j)) * l + Math.min(l - 1, Math.max(0, i))] * epaisseur;
        for (const f of [1, -1]) for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) {
          const u = (i + .5) / l, v = (j + .5) / h, nx = (zz(i - 1, j) - zz(i + 1, j)) * l / 2, ny = (zz(i, j + 1) - zz(i, j - 1)) * l / 2, n = Math.hypot(nx, ny, 1); donnees.push(u - .5, (.5 - v) * haut, zz(i, j) * f, u, v, nx / n, ny / n, f / n);
        }
        for (const f of [0, 1]) for (let j = 0; j < h - 1; j++) for (let i = 0; i < l - 1; i++) { const a = f * l * h + j * l + i; index.push(a, a + l, a + 1, a + 1, a + l, a + l + 1); }
        const o = { haut, n: index.length, sommets: gl.createBuffer(), ordre: gl.createBuffer(), photo: gl.createTexture() };
        gl.bindBuffer(gl.ARRAY_BUFFER, o.sommets); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(donnees), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, o.ordre); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
        gl.bindTexture(gl.TEXTURE_2D, o.photo); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        return o;
      },
      peindre(o, angle, vers) {
        if (toile.width !== vers.width || toile.height !== vers.height) { toile.width = vers.width; toile.height = vers.height; }
        gl.viewport(0, 0, toile.width, toile.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.bindBuffer(gl.ARRAY_BUFFER, o.sommets); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, o.ordre); gl.bindTexture(gl.TEXTURE_2D, o.photo);
        [['p', 3, 0], ['uv', 2, 12], ['n', 3, 20]].forEach(([n, t, d]) => { gl.enableVertexAttribArray(ou(n)); gl.vertexAttribPointer(ou(n), t, gl.FLOAT, false, 32, d); });
        gl.uniform1f(uni('a'), angle); gl.uniform1f(uni('m'), 1 + 2 * MARGE); gl.uniform2f(uni('r'), 1, (o.haut + 2 * MARGE) / (1 + 2 * MARGE)); gl.drawElements(gl.TRIANGLES, o.n, gl.UNSIGNED_SHORT, 0);
        const p = vers.getContext('2d'); p.clearRect(0, 0, vers.width, vers.height); p.drawImage(toile, 0, 0);
      },
    };
  }
  return { ouvrir, MARGE };
})();
