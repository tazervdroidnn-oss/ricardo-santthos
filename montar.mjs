// Monta a pagina a partir do modelo e do conteudo. Usado pelo servidor (api/site.mjs) e pela previa do painel.
export const SECOES = ['inicio', 'cursos', 'para-quem', 'turmas', 'professor', 'videos', 'galeria', 'galeria-alunos', 'matricula', 'duvidas', 'fim'];
const FOTOS = 'https://ramflmqefhcwofwjayyk.supabase.co/storage/v1/object/public/fotos/';

const txt = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const atr = s => txt(s).replace(/"/g, '&quot;');
const lista = v => (Array.isArray(v) ? v : []);
const num = v => (Number.isFinite(+v) && +v > 0 ? Math.round(+v) : 1);
const marca = (s, c = '') => txt(s).replace(/\*([^*]+)\*/g, `<em${c}>$1</em>`);
const par = v => lista(v).filter(Boolean).map(p => `<p>${txt(p)}</p>`).join('');

const WA = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><use href="#wa"/></svg>';
const IG = WA.replace('#wa', '#ig');
const SETA = p => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg>`;
const FORA = 'target="_blank" rel="noopener"';

export const fone = d => {
  const n = String(d ?? '').replace(/\D/g, '');
  const m = n.match(/^55(\d{2})(\d{4,5})(\d{4})$/);
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : n;
};
export const video = u => (String(u ?? '').match(/instagram\.com\/(?:[\w.]+\/)?(reel|reels|p|tv)\/([\w-]{5,40})/) || []).slice(1);
const enderecoFoto = s => (/^img\/[\w.-]+$/.test(s) || (String(s).startsWith(FOTOS) && /^[\w./-]+$/.test(s.slice(FOTOS.length))) ? s : '');

function foto(f, sizes) {
  const src = enderecoFoto(f?.src ?? '');
  if (!src) return '';
  const set = lista(f.srcset).filter(([s]) => enderecoFoto(s)).map(([s, w]) => `${s} ${num(w)}w`).join(', ');
  const zoom = Math.min(3, Math.max(1, +f.zoom || 1)), ponto = /^\d{1,3}(\.\d)?% \d{1,3}(\.\d)?%$/.test(f.pos ?? '') ? f.pos : '';
  // o ponto de origem do zoom e o mesmo do corte: assim a foto sempre cobre o quadro inteiro
  const pos = ponto || zoom > 1 ? ` style="object-position:${ponto || '50% 50%'}${zoom > 1 ? `;transform-origin:${ponto || '50% 50%'};--zoom:${zoom}` : ''}"` : '';
  return `<img loading="lazy" decoding="async" src="${src}"${set ? ` srcset="${set}" sizes="${sizes}"` : ''} width="${num(f.w)}" height="${num(f.h)}" alt="${atr(f.alt)}"${f.classe === 'cartum' ? ' class="cartum"' : ''}${pos}>`;
}

export const FORMATOS = { pe: ['Em pé', 4 / 5], quadrado: ['Quadrado', 1], deitado: ['Deitado', 5 / 4] };
const formato = q => (Object.hasOwn(FORMATOS, q?.formato ?? '') ? q.formato : 'pe');
function quadro(q) {
  const f = q?.foto, zoom = Math.min(3, Math.max(1, +f?.zoom || 1));
  const im = f ? foto({ ...f, alt: f.alt || q.legenda || 'Desenho do professor' }, `${Math.round(500 * zoom)}px`) : '';
  return `<li class="card obra ${formato(q)}"><figure>${im ? `<button type="button" class="z jan">${im}</button>` : '<div class="jan vazio" aria-hidden="true"><svg><use href="#lap"/></svg></div>'}<figcaption>${im ? txt(q.legenda) : 'Em breve'}</figcaption></figure></li>`;
}

export function montar(modelo, d) {
  const g = d.geral, seo = g.seoDescricao || `Cursos e oficinas de desenho, mangá, anime, quadrinhos e aquarela para crianças, jovens e adultos em ${g.cidade}, ${g.uf}.`, tel = String(g.whatsapp ?? '').replace(/\D/g, '');
  const oculta = id => !!d[id]?.oculta;
  const wa = m => `https://wa.me/${tel}?text=${encodeURIComponent(m ?? '').replace(/!/g, '%21').replace(/'/g, '%27')}`;
  const contato = wa(g.msgContato);
  const botao = t => `<a class="btn" href="${contato}" ${FORA}>${WA}${txt(t)}</a>`;
  const perfis = lista(g.instagram).filter(p => /^[\w.]{1,30}$/.test(p.usuario ?? ''));
  const insta = '<div class="insta">' + perfis.map(p => `<a href="https://www.instagram.com/${p.usuario}" ${FORA} aria-label="Instagram: ${atr(p.nome)}, @${p.usuario}"><span class="ig-s">${IG}</span><span><b>${txt(p.nome)}</b><small>@${p.usuario}</small></span></a>`).join('') + '</div>';
  const nav = [['cursos', 'Cursos'], ['para-quem', 'Para quem'], ['turmas', 'Turmas'], ['professor', 'Professor'], ['galeria', 'Galeria'], ['duvidas', 'Dúvidas']]
    .filter(([id]) => !oculta(id)).map(([id, n]) => `<a href="#${id}">${n}</a>`).join('');
  const irInscricao = oculta('matricula') ? `href="${contato}" ${FORA}` : 'href="#matricula"';
  const su = ' class="su"';
  const c = d.cursos, pq = d['para-quem'], t = d.turmas, pr = d.professor, v = d.videos, ga = d.galeria, al = d['galeria-alunos'], m = d.matricula, du = d.duvidas;
  const zoom = f => `<button type="button" class="z">${f}</button>`;
  const cartoes = its => its.map(i => `<li class="card surge"><figure><button type="button" class="z jan">${foto(i.foto, '(max-width:1040px) 46vw, 400px')}</button><figcaption>${txt(i.legenda)}</figcaption></figure></li>`).join('');
  const chips = its => lista(its).filter(Boolean).map(o => `<button type="button" class="chip" aria-pressed="false">${txt(o)}</button>`).join('');
  const quadros = lista(ga.quadros).filter(q => ga.vazios !== false || enderecoFoto(q?.foto?.src ?? ''));
  const seta = (ir, nome, p) => `<button type="button" data-ir="${ir}" aria-label="${nome}">${SETA(p)}</button>`;
  const obras = lista(ga.fotos).filter(f => enderecoFoto(f?.src ?? ''));

  const partes = {
    titulo: `<title>${txt(g.seoTitulo)}</title>` + `\n<meta name="description" content="${atr(seo)}">`,
    ogtitulo: `<meta property="og:title" content="${atr(g.seoTitulo)}">` + `\n<meta property="og:description" content="${atr(seo)}">`,
    nav, 'nav-menu': `${nav}<a ${irInscricao}>Quero me inscrever</a>`,
    acoes: `<a class="btn vaz" href="${wa(g.msgAluno)}" ${FORA}>Área do aluno</a><a class="btn insc" ${irInscricao}>Quero me inscrever${SETA('M6 18 18 6M8 6h10v10')}</a>`,
    local: `${txt(g.cidade)} <i>•</i> ${txt(g.uf)}`,
    'inicio-desc': txt(d.inicio.texto),
    'inicio-botoes': botao(d.inicio.botao) + (oculta('cursos') ? '' : `<a class="ver" href="#cursos">Ver cursos${SETA('M12 4v15M5.500 12.500 12 19l6.500-6.500')}</a>`),
    cursos: `<div class="cab"><h2>${marca(c.titulo)}</h2><p>${txt(c.texto)}</p></div>\n<ul class="cursos">` + lista(c.itens).map((i, n) =>
      `<li class="curso surge"><div class="qd">${foto(i.foto, `(max-width:620px) 88vw, (max-width:1040px) 46vw, ${[490, 690, 390, 390, 390, 690][n] || 390}px`)}<b>${String(n + 1).padStart(2, '0')}</b></div><div class="tx"><h3>${txt(i.titulo)}</h3><p>${txt(i.texto)}</p><ul class="tags">${lista(i.tags).filter(Boolean).map(x => `<li>${txt(x)}</li>`).join('')}</ul></div></li>`).join('\n') + '</ul>',
    'para-quem': `<div class="cab meio"><h2 class="ri">${marca(pq.titulo, su)}</h2><p>${txt(pq.texto)}</p></div>\n<ul class="cards">` + lista(pq.itens).map((i, n) =>
      `<li class="card pub ${['criancas', 'jovens', 'adultos'][n % 3]} surge"><div class="jan">${foto(i.foto, '(max-width:568px) calc(100vw - 54px), (max-width:1040px) 506px, 400px')}</div><h3><span class="su">${txt(i.titulo)}</span></h3><p>${txt(i.texto)}</p><ul>${lista(i.topicos).filter(Boolean).map(x => `<li>${txt(x)}</li>`).join('')}</ul></li>\n`).join('') + '</ul>',
    'turmas-cab': `<h2 class="ri">${marca(t.titulo)}</h2><p>${txt(t.texto)}</p>`,
    'turmas-fotos': lista(t.fotos).map(f => foto(f, '(max-width:760px) 86vw, 640px')).filter(Boolean).map(f => `<li>${zoom(f)}</li>`).join(''),
    'professor-foto': foto(pr.foto, '(max-width:760px) calc(100vw - 40px), 540px'),
    'professor-texto': `<p class="olho">${txt(pr.chamada)}</p><h2><span class="su">${txt(pr.nome)}</span></h2>${par(pr.paragrafos)}${insta}`,
    videos: `<div class="cab"><h2>${marca(v.titulo, su)}</h2><p>${txt(v.texto)}</p>${botao(v.botao)}</div>` + lista(v.itens).map(i => {
      const [tipo, cod] = video(i.link);
      if (!cod) return '';
      const u = `https://www.instagram.com/${tipo === 'reels' ? 'reel' : tipo}/${cod}/`;
      return `\n<figure class="reel surge"><div class="tela"><iframe src="${u}embed/" title="Vídeo do Instagram: ${atr(i.titulo)}" loading="lazy" scrolling="no" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe></div><figcaption><h3>${txt(i.titulo)}</h3><p>${txt(i.texto)}</p><a href="${u}" ${FORA}>Abrir no Instagram</a></figcaption></figure>`;
    }).join(''),
    'galeria-texto': `<h2>${marca(ga.titulo, su)}</h2><p>${txt(ga.texto)}</p>` + (perfis[0] ? `<a class="btn" href="https://www.instagram.com/${perfis[0].usuario}" ${FORA}>${IG}${txt(ga.botao)}</a>` : ''),
    'galeria-foto': obras[0] ? zoom(foto(obras[0], '(max-width:760px) calc(100vw - 40px), 560px')) : '',
    'galeria-mais': quadros.length ? `<ul class="trilho quadros" tabindex="0" aria-label="Desenhos do professor" data-grupo>${quadros.map(quadro).join('')}</ul><div class="setas">${seta(-1, 'Desenhos anteriores', 'M20 12H5M11 5.500 4.500 12l6.500 6.500')}${seta(1, 'Próximos desenhos', 'M4 12h15M13 5.500 19.500 12 13 18.500')}</div>` : '',
    alunos: `<div class="cab"><h2>${marca(al.titulo)}</h2><p>${txt(al.texto)}</p></div><ul class="cards gal" data-grupo>${cartoes(lista(al.itens))}</ul>`,
    'matricula-texto': `<h2>${marca(m.titulo, su)}</h2>${par(m.paragrafos)}`,
    'matricula-form': `<form id="matF" data-fone="${tel}">`,
    quem: chips(m.quem), aprender: chips(m.aprender), nivel: chips(m.nivel),
    'duvidas-texto': `<h2>${marca(du.titulo)}</h2><p>${txt(du.texto)}</p><a class="link" href="${wa(g.msgDuvida)}" ${FORA}>${txt(du.botao)}</a>`,
    duvidas: lista(du.itens).map((i, n) => `<details${n ? '' : ' open'}><summary><span>${txt(i.pergunta)}</span></summary><div class="a"><p>${txt(i.resposta)}</p></div></details>`).join('\n'),
    fim: `<p>${txt(d.fim.texto)}</p>${botao(d.fim.botao)}`,
    endereco: `<address>${txt(g.escola)}<br>${txt(g.rua)}, <span style="white-space:nowrap">${txt(g.bairro)}</span><br>${txt(g.cidade)}, ${txt(g.uf)}</address>`,
    contato: `<p><a href="${contato}" ${FORA}>${fone(tel)}</a></p>${insta}`,
    cnpj: g.cnpj ? `<p class="cnpj">CNPJ - ${txt(g.cnpj)}</p>` : '',
    fab: `<a class="fab" href="${contato}" ${FORA} aria-label="Falar no WhatsApp">${WA}</a>`,
  };
  partes.dados = '';
  let h = modelo.replace(/<!--c:([\w-]+)-->([\s\S]*?)<!--\/c-->/g, (tudo, nome, dentro) => {
    if (nome === 'dados') return dentro.replace(/(<script[^>]*>)([\s\S]*)(<\/script>)/, (_, a, j, z) => a + dadosBusca(j, d, tel) + z);
    if (!(nome in partes)) throw new Error('parte sem conteudo: ' + nome);
    return partes[nome];
  });
  for (const id of SECOES) if (id !== 'inicio' && oculta(id)) h = h.replace(` id="${id}">`, ` id="${id}" hidden>`);
  return h;
}

// dados estruturados para buscadores
function dadosBusca(json, d, tel) {
  const o = JSON.parse(json), g = d.geral, [escola, prof, faq] = o['@graph'];
  escola.telephone = '+55 ' + fone(tel);
  escola.address.streetAddress = `${g.rua}, ${g.bairro}`;
  escola.address.addressLocality = escola.areaServed[0].name = g.cidade;
  escola.address.addressRegion = g.uf;
  const base = escola.hasOfferCatalog.itemListElement[0].itemOffered.provider;
  escola.hasOfferCatalog.itemListElement = lista(d.cursos.itens).map(i => ({ '@type': 'Offer', itemOffered: { '@type': 'Course', name: i.titulo, provider: base } }));
  prof.name = d.professor.nome;
  faq.mainEntity = lista(d.duvidas.itens).map(i => ({ '@type': 'Question', name: i.pergunta, acceptedAnswer: { '@type': 'Answer', text: i.resposta } }));
  if (d.duvidas.oculta || !faq.mainEntity.length) o['@graph'].pop();
  return JSON.stringify(o).replace(/</g, '\\u003c');
}

// completa o que faltar com o conteudo de reserva
export const completar = (padrao, d) => Object.fromEntries(Object.entries(padrao).map(([k, v]) => [k, { ...v, ...(d?.[k] ?? {}) }]));
