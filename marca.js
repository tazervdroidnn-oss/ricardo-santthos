// Logo viva: entra em cena quando aparece, pausa fora da tela e balanca capa, topete e
// pernas do mascote numa malha WebGL2. Sem WebGL2 ou com movimento reduzido, fica a imagem.
(() => {
  if (!window.IntersectionObserver || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const L = 539, A = 865, M = 50;
  const VS = `#version 300 es
  in vec2 p; out vec2 q; uniform float t;
  vec2 gira(vec2 v, vec2 c, float a){ v -= c; return c + vec2(v.x*cos(a) - v.y*sin(a), v.x*sin(a) + v.y*cos(a)); }
  void main(){
    q = p; vec2 v = p;
    float capa = smoothstep(270., 520., p.x) * smoothstep(400., 450., p.y) * smoothstep(640., 600., p.y);
    float o = t * 4.2 - p.x * .013;
    v += capa * vec2(5. * sin(o + 1.), 17. * sin(o) + 5. * sin(o * 1.6));
    float pernas = smoothstep(625., 800., p.y) + smoothstep(620., 700., p.y) * smoothstep(260., 380., p.x) * .6;
    v = gira(v, vec2(180., 610.), pernas * .055 * sin(t * 2.4));
    float cab = smoothstep(425., 350., p.y) * smoothstep(100., 150., p.x);
    float alto = smoothstep(200., 10., p.y);
    v.x += alto * alto * 13. * sin(t * 2.4 - 1.1) + alto * 3. * sin(t * 5.3);
    v = mix(v, gira(v, vec2(205., 415.), .022 * sin(t * 2.4)), cab);
    gl_Position = vec4((v + ${M}.) / vec2(${L + 2 * M}., ${A + 2 * M}.) * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
  }`;
  const FS = `#version 300 es
  precision highp float; in vec2 q; out vec4 cor; uniform sampler2D arte;
  void main(){ cor = texture(arte, q / vec2(${L}., ${A}.)); }`;

  const anima = caixa => {
    const img = caixa.querySelector('img'), tela = document.createElement('canvas');
    const gl = tela.getContext('webgl2', { premultipliedAlpha: true, antialias: true });
    if (!gl) return null;
    const prog = gl.createProgram();
    for (const [tipo, fonte] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const s = gl.createShader(tipo);
      gl.shaderSource(s, fonte); gl.compileShader(s); gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('marca:', gl.getProgramInfoLog(prog)); return null; }
    gl.useProgram(prog);
    const v = [], nx = 32, ny = 50, X = i => L * i / nx, Y = j => A * j / ny;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++)
      v.push(X(i), Y(j), X(i + 1), Y(j), X(i), Y(j + 1), X(i + 1), Y(j), X(i + 1), Y(j + 1), X(i), Y(j + 1));
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    const lugar = gl.getAttribLocation(prog, 'p'), ut = gl.getUniformLocation(prog, 't');
    gl.enableVertexAttribArray(lugar);
    gl.vertexAttribPointer(lugar, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    let quadro = 0, agora = 0, antes = 0, pronto = false, visto = false, larg = 0;
    new ResizeObserver(() => { larg = caixa.clientWidth; }).observe(caixa);
    const desenha = ms => {
      quadro = requestAnimationFrame(desenha);
      agora += Math.min(.05, (ms - antes) / 1000); antes = ms;
      const w = Math.round((larg || caixa.clientWidth) * (L + 2 * M) / L * Math.min(devicePixelRatio, 2)), h = Math.round(w * (A + 2 * M) / (L + 2 * M));
      if (!w) return;
      if (tela.width !== w) { tela.width = w; tela.height = h; gl.viewport(0, 0, w, h); }
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(ut, agora);
      gl.drawArrays(gl.TRIANGLES, 0, v.length / 2);
      caixa.classList.add('vivo');
    };
    const liga = () => {
      cancelAnimationFrame(quadro);
      if (pronto && visto) { antes = performance.now(); quadro = requestAnimationFrame(desenha); }
    };
    const carrega = () => {
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      caixa.append(tela); pronto = true; liga();
    };
    if (img.complete && img.naturalWidth) carrega(); else img.addEventListener('load', carrega, { once: true });
    tela.addEventListener('webglcontextlost', () => { pronto = false; cancelAnimationFrame(quadro); caixa.classList.remove('vivo'); });
    return v => { visto = v; liga(); };
  };

  document.querySelectorAll('.mv').forEach(mv => {
    let move, visivel = false, liberada = false;
    const monta = () => {
      if (move === undefined && visivel && liberada) move = anima(mv.querySelector('.mv-heroi>span'));
      if (move) move(visivel);
    };
    // depois da entrada das letras e do voo do mascote, que rodam em CSS com a imagem
    addEventListener('load', () => setTimeout(() => { liberada = true; monta(); }, 2000));
    new IntersectionObserver(([e]) => {
      mv.classList.toggle('fora', !e.isIntersecting);
      if (e.isIntersecting && e.intersectionRatio >= .25) mv.classList.add('entrou');
      visivel = e.isIntersecting;
      monta();
    }, { threshold: [0, .25] }).observe(mv);
  });
})();
