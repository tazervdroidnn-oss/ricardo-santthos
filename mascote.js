// Mascote vivo: deforma o desenho original numa malha (WebGL2). Sem WebGL2 ou com
// movimento reduzido, fica a imagem parada. Pecas em img/mascote-partes.webp.
// So e montado quando chega perto da tela.
(() => {
  const caixa = document.getElementById('mascote');
  if (!caixa || !matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); monta(caixa); } }, { rootMargin: '300px' }).observe(caixa);

  function monta(caixa) {
  const tela = document.createElement('canvas');
  tela.setAttribute('aria-hidden', 'true');
  const gl = tela.getContext('webgl2', { premultipliedAlpha: true });
  if (!gl) return;

  // coordenadas em px da arte (601x647); a tela sobra 70 px de cada lado
  const VS = `#version 300 es
  in vec2 p; out vec2 q;
  uniform float t, braco, mao, respira, pulo, cabeca, topete; uniform highp int peca; uniform vec2 sai;
  vec2 gira(vec2 v, vec2 c, float a){ v -= c; return c + vec2(v.x*cos(a) - v.y*sin(a), v.x*sin(a) + v.y*cos(a)); }
  void main(){
    q = p; vec2 v = p;
    if (peca == 1) {
      float s = dot(p - vec2(272., 322.), vec2(.807, -.590));
      v = gira(v, vec2(356., 260.), mao * smoothstep(80., 125., s));
      v = gira(v, vec2(288., 310.), braco * smoothstep(6., 62., s));
    } else {
      float c = smoothstep(335., 600., p.x);
      float o = t * 3.1 - p.x * .014 - p.y * .004;
      v += c * vec2(5. * sin(o + 1.2), 17. * sin(o) + 5. * sin(o * 1.7));
      float e = smoothstep(98., 45., p.x) * smoothstep(365., 440., p.y) * smoothstep(470., 445., p.y);
      v += e * vec2(5. * sin(t * 3.1 + 2.), 3. * sin(t * 3.1));
    }
    float h = smoothstep(400., 325., p.y) * smoothstep(345., 262., p.x);
    float alto = smoothstep(185., 10., p.y) * smoothstep(330., 230., p.x);
    v.x += topete * alto * alto;
    v = mix(v, gira(v, vec2(180., 385.), cabeca), h);
    float corpo = smoothstep(585., 390., p.y);
    v.y += respira * corpo - pulo * (1. + .12 * corpo);
    v += sai;
    gl_Position = vec4((v + 70.) / vec2(741., 787.) * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
  }`;
  const FS = `#version 300 es
  precision highp float;
  in vec2 q; out vec4 cor;
  uniform sampler2D arte; uniform highp int peca; uniform vec2 olhar; uniform float pisca;
  const vec2 T = vec2(601., 827.);
  vec4 px(vec2 v){ return texture(arte, v / T); }
  void main(){
    if (peca == 2) { cor = vec4(.157, .031, 0., 1.) * textureLod(arte, q / T, 3.2).a * .3; return; }
    if (peca == 1) { cor = px(q - vec2(262., 195.) + vec2(0., 662.)); return; }
    cor = px(q);
    vec2 l = q - vec2(45., 200.);
    if (l.x > 0. && l.y > 0. && l.x < 195. && l.y < 90.) {
      float abre = px(l + vec2(390., 662.)).a;
      vec2 m = l - olhar;
      if (m.x > 1. && m.y > 1. && m.x < 194. && m.y < 89.) {
        vec4 pu = px(m + vec2(180., 662.)) * abre;
        cor = pu + cor * (1. - pu.a);
      }
      bool esq = q.x < 130.;
      vec2 c = esq ? vec2(80., 14.) : vec2(192., 21.);
      float topo = esq ? 222. : 205., pe = esq ? 280. : 268.;
      float lid = mix(topo - 8., pe, pisca) - .010 * (q.x - c.x) * (q.x - c.x) * (pisca * 2. - 1.);
      vec3 pal = mix(vec3(1., .88, .02), vec3(.02), smoothstep(-6., -4.6, q.y - lid));
      cor.rgb = mix(cor.rgb, pal, abre * smoothstep(.7, -.7, q.y - lid));
    }
  }`;
  const prog = gl.createProgram();
  for (const [tipo, fonte] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, fonte);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('mascote:', gl.getProgramInfoLog(prog)); return; }
  gl.useProgram(prog);
  const u = {};
  for (const n of ['t', 'braco', 'mao', 'respira', 'pulo', 'cabeca', 'topete', 'peca', 'sai', 'olhar', 'pisca']) u[n] = gl.getUniformLocation(prog, n);

  const malha = (x0, y0, x1, y1, n) => {
    const v = [], X = i => x0 + (x1 - x0) * i / n, Y = j => y0 + (y1 - y0) * j / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++)
      v.push(X(i), Y(j), X(i + 1), Y(j), X(i), Y(j + 1), X(i + 1), Y(j), X(i + 1), Y(j + 1), X(i), Y(j + 1));
    return v;
  };
  const corpo = malha(0, 0, 601, 647, 44), braco = malha(262, 195, 432, 355, 20);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...corpo, ...braco]), gl.STATIC_DRAW);
  const lugar = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(lugar);
  gl.vertexAttribPointer(lugar, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const suave = x => (x = Math.min(1, Math.max(0, x)), x * x * (3 - 2 * x));
  let agora = 0, antes = 0, quadro = 0, visto = false, pronto = false;
  let aceno = -9, proxAceno = 1.2, salto = -9, piscada = -9, proxPisca = 2.2;
  let alvo = [0, 0], olho = [0, 0], solto = 0, cab = 0, top = 0, vTop = 0, altura = 0;

  const desenha = ms => {
    quadro = requestAnimationFrame(desenha);
    const dt = Math.min(.05, (ms - antes) / 1000);
    antes = ms;
    agora += dt;

    if (agora > proxAceno) { aceno = agora; proxAceno = agora + 9 + Math.random() * 4; }
    if (agora > proxPisca) { piscada = agora; proxPisca = agora + (Math.random() < .2 ? .32 : 2.4 + Math.random() * 2.6); }
    // sem mouse por perto, alterna entre quem le, o texto e a volta
    if (agora > solto) {
      alvo = [[0, 0], [-15, 1], [-6, 5], [0, 0]][Math.floor(Math.random() * 4)];
      solto = agora + 1.6 + Math.random() * 2;
    }
    const k = 1 - Math.exp(-dt * 13);
    olho[0] += (alvo[0] - olho[0]) * k;
    olho[1] += (alvo[1] - olho[1]) * k;

    const a = agora - aceno, forca = suave(a / .3) * suave((2.3 - a) / .45);
    const s = agora - salto, ar = s > .12 && s < .62 ? (s - .12) / .5 : 0;
    const novo = 46 * 4 * ar * (1 - ar);
    const agacha = s < .12 ? suave(s / .12) : s > .62 ? Math.exp(-(s - .62) * 9) * Math.cos((s - .62) * 22) : s < .3 ? 1 - (s - .12) / .18 : 0;
    const alvoCab = olho[0] * .0022 + Math.sin(agora * 1.5) * .014 + forca * .035 * Math.sin(a * 5);
    const cabAntes = cab;
    cab += (alvoCab - cab) * (1 - Math.exp(-dt * 8));
    // topete preso por mola: atrasa e balanca depois da cabeca
    vTop += (-top * 95 - vTop * 6 - (cab - cabAntes) / Math.max(dt, .004) * 160 + (novo - altura) * 14) * dt;
    top = Math.max(-22, Math.min(22, top + vTop * dt));
    altura = novo;
    const b = (agora - piscada) / .17;

    const w = Math.round(caixa.clientWidth * 741 / 601 * Math.min(devicePixelRatio, 2)), h = Math.round(w * 787 / 741);
    if (tela.width !== w) { tela.width = w; tela.height = h; }
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(u.t, agora);
    gl.uniform1f(u.braco, -forca * (.24 + .19 * Math.sin(a * 11)));
    gl.uniform1f(u.mao, forca * .26 * Math.sin(a * 11 - .9) + .03 * Math.sin(agora * 2));
    gl.uniform1f(u.respira, 3.2 * Math.sin(agora * 2.1) + 15 * agacha);
    gl.uniform1f(u.pulo, novo);
    gl.uniform1f(u.cabeca, cab);
    gl.uniform1f(u.topete, top);
    gl.uniform2f(u.olhar, olho[0], olho[1]);
    gl.uniform1f(u.pisca, b > 0 && b < 1 ? Math.sin(Math.PI * b) : 0);
    const n = corpo.length / 2;
    const parte = (peca, x, y, de, q) => { gl.uniform1i(u.peca, peca); gl.uniform2f(u.sai, x, y); gl.drawArrays(gl.TRIANGLES, de, q); };
    parte(2, 0, 8 + novo * .25, 0, n);
    parte(0, 0, 0, 0, n);
    parte(1, 0, 0, n, braco.length / 2);
    caixa.classList.add('vivo');
  };
  const liga = () => {
    cancelAnimationFrame(quadro);
    if (pronto && visto) { antes = performance.now(); quadro = requestAnimationFrame(desenha); }
  };

  const arte = new Image();
  arte.onload = () => {
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, arte);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    caixa.append(tela);
    pronto = true;
    liga();
  };
  tela.addEventListener('webglcontextlost', () => { pronto = false; cancelAnimationFrame(quadro); caixa.classList.remove('vivo'); });

  new IntersectionObserver(([e]) => { visto = e.isIntersecting; if (visto && !arte.src) arte.src = 'img/mascote-partes.webp'; liga(); }).observe(caixa);

  addEventListener('pointermove', e => {
    if (!visto || e.pointerType !== 'mouse') return;
    const r = caixa.getBoundingClientRect();
    const x = (e.clientX - r.left - r.width * .24) / r.width, y = (e.clientY - r.top - r.height * .38) / r.height;
    alvo = [Math.max(-16, Math.min(3, x * 14 - 5)), Math.max(-6, Math.min(6, y * 9))];
    solto = agora + 2.5;
  }, { passive: true });
  caixa.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && agora - aceno > 2.6) aceno = agora; });
  caixa.addEventListener('click', () => {
    if (agora - salto < 1) return;
    salto = agora;
    if (agora - aceno > 2.6) aceno = agora + .1;
  });
  }
})();
