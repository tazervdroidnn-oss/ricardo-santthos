import { montar, completar, video, fone, FORMATOS } from '/montar.mjs';

const URL_BANCO = 'https://ramflmqefhcwofwjayyk.supabase.co';
const CHAVE = 'sb_publishable_CvTxfbjPS9DGS9LyyEh7VQ_tJNp9VRq'; // chave publica; quem protege os dados sao as regras do banco
const db = supabase.createClient(URL_BANCO, CHAVE, { auth: { detectSessionInUrl: false } });

/* ---------- utilidades ---------- */
const $ = s => document.querySelector(s);
const app = $('#app'), caixa = $('#caixa');
function el(tag, props = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === false || v == null) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value' || (k in e && typeof v !== 'string')) e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...filhos.flat().filter(f => f != null && f !== false));
  return e;
}
const ICONES = { cima: 'M6 15l6-6 6 6', baixo: 'M6 9l6 6 6-6', x: 'M6 6l12 12M18 6 6 18' };
function icone(n) {
  const t = document.createElement('template');
  t.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONES[n]}"/></svg>`;
  return t.content.firstChild;
}
const copia = o => JSON.parse(JSON.stringify(o));
const ordena = o => (Array.isArray(o) ? o.map(ordena) : o && typeof o === 'object' ? Object.fromEntries(Object.keys(o).sort().map(k => [k, ordena(o[k])])) : o);
const igual = (a, b) => JSON.stringify(ordena(a)) === JSON.stringify(ordena(b));
const quando = d => new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');

function aviso(msg, { ruim, acao, fazer } = {}) {
  const d = el('div', { class: ruim ? 'ruim' : '' }, el('span', {}, msg));
  if (acao) d.append(el('button', { type: 'button', onclick: () => { fazer(); d.remove(); } }, acao));
  $('#avisos').append(d);
  setTimeout(() => d.remove(), acao || ruim ? 8000 : 3500);
}
function perguntar(titulo, texto, sim, ruim) {
  return new Promise(ok => {
    caixa.className = '';
    let r = false;
    caixa.replaceChildren(el('h2', {}, titulo), el('p', {}, texto), el('div', { class: 'grade' },
      el('button', { type: 'button', class: 'b ' + (ruim ? 'ruim' : 'pri'), onclick: () => { r = true; caixa.close(); } }, sim),
      el('button', { type: 'button', class: 'b', onclick: () => caixa.close() }, 'Cancelar')));
    caixa.addEventListener('close', () => ok(r), { once: true });
    caixa.showModal();
  });
}

/* ---------- o que da para editar ---------- */
const T = (k, rotulo, dica) => ({ tipo: 'texto', k, rotulo, dica });
const A = (k, rotulo, dica) => ({ tipo: 'area', k, rotulo, dica });
const L = (k, rotulo, novo, dica, longo) => ({ tipo: 'linhas', k, rotulo, novo, dica, longo });
const F = (k = 'foto', rotulo = 'Foto') => ({ tipo: 'foto', k, rotulo });
const I = (k, rotulo, novo, vazio, campos, nome) => ({ tipo: 'itens', k, rotulo, novo, vazio, campos, nome });
const DESTAQUE = 'Coloque entre asteriscos a palavra em amarelo: *assim*.';
const titulo = T('titulo', 'Título', DESTAQUE);

const SECOES = {
  inicio: { nome: 'Início', dica: 'A frase grande e o logotipo são desenhos e não mudam por aqui.', campos: [A('texto', 'Frase de apresentação'), T('botao', 'Texto do botão do WhatsApp')] },
  cursos: { nome: 'Cursos', campos: [titulo, A('texto', 'Texto de abertura'),
    I('itens', 'Cursos', 'Adicionar curso', { titulo: '', texto: '', tags: [], foto: null }, [T('titulo', 'Nome do curso'), A('texto', 'Descrição'), L('tags', 'Etiquetas', 'Adicionar etiqueta'), F()], 'titulo')] },
  'para-quem': { nome: 'Para quem', campos: [titulo, A('texto', 'Texto de abertura'),
    I('itens', 'Públicos', 'Adicionar público', { titulo: '', texto: '', topicos: [], foto: null }, [T('titulo', 'Nome'), A('texto', 'Descrição'), L('topicos', 'Tópicos', 'Adicionar tópico'), F()], 'titulo')] },
  turmas: { nome: 'Turmas', campos: [titulo, A('texto', 'Texto de abertura'), { tipo: 'fotos', k: 'fotos', rotulo: 'Fotos das turmas' }] },
  professor: { nome: 'Professor', dica: 'Os botões do Instagram ficam em Contato e dados.', campos: [F(), T('chamada', 'Chamada acima do nome'), T('nome', 'Nome'), L('paragrafos', 'Apresentação', 'Adicionar parágrafo', '', true)] },
  videos: { nome: 'Vídeos', campos: [titulo, A('texto', 'Texto de abertura'), T('botao', 'Texto do botão do WhatsApp'),
    I('itens', 'Vídeos', 'Adicionar vídeo', { link: '', titulo: '', texto: '' }, [{ tipo: 'video', k: 'link', rotulo: 'Link do vídeo no Instagram' }, T('titulo', 'Título'), A('texto', 'Descrição')], 'titulo')] },
  galeria: { nome: 'Desenhos do professor', campos: [titulo, A('texto', 'Texto'), T('botao', 'Texto do botão do Instagram'), { tipo: 'destaque', k: 'fotos', rotulo: 'Foto em destaque' },
    { tipo: 'quadros', k: 'quadros', rotulo: 'Quadros da galeria', dica: 'Abra um quadro para colocar a foto e ajustar o enquadramento. No site, eles passam para o lado.' },
    { tipo: 'liga', k: 'vazios', rotulo: 'Mostrar no site os quadros sem foto, com “Em breve”' }] },
  'galeria-alunos': { nome: 'Desenhos dos alunos', campos: [titulo, A('texto', 'Texto de abertura'), { tipo: 'fotos', k: 'itens', rotulo: 'Desenhos', legenda: true, dentro: true }] },
  matricula: { nome: 'Inscrição', campos: [titulo, L('paragrafos', 'Textos', 'Adicionar parágrafo', '', true), L('quem', 'Opções de “Quem vai estudar?”', 'Adicionar opção'), L('aprender', 'Opções de “O que quer aprender?”', 'Adicionar opção'), L('nivel', 'Opções de “Como está o desenho hoje?”', 'Adicionar opção')] },
  duvidas: { nome: 'Dúvidas', campos: [titulo, T('texto', 'Frase antes do link'), T('botao', 'Texto do link do WhatsApp'),
    I('itens', 'Perguntas', 'Adicionar pergunta', { pergunta: '', resposta: '' }, [T('pergunta', 'Pergunta'), A('resposta', 'Resposta')], 'pergunta')] },
  fim: { nome: 'Encerramento', dica: 'O título “Matrículas abertas” e o mascote são desenhos e não mudam por aqui.', campos: [A('texto', 'Frase'), T('botao', 'Texto do botão do WhatsApp')] },
  geral: { nome: 'Contato e dados', campos: [
    { tipo: 'fone', k: 'whatsapp', rotulo: 'WhatsApp com DDD', dica: 'Vale para todos os botões do site.' },
    I('instagram', 'Perfis do Instagram', 'Adicionar perfil', { nome: '', usuario: '' }, [T('nome', 'Nome no botão'), { tipo: 'perfil', k: 'usuario', rotulo: 'Usuário', dica: 'Pode colar o link do perfil.' }], 'nome'),
    T('escola', 'Nome no rodapé'), T('rua', 'Rua e número'), T('bairro', 'Bairro'), T('cidade', 'Cidade'), T('uf', 'Estado (sigla)'), T('cnpj', 'CNPJ'),
    A('msgContato', 'Mensagem pronta de contato', 'É o texto que já vem escrito quando a pessoa toca no WhatsApp.'), A('msgDuvida', 'Mensagem pronta de dúvida'), A('msgAluno', 'Mensagem pronta da Área do aluno'),
    T('seoTitulo', 'Título no Google e na aba do navegador'), A('seoDescricao', 'Descrição no Google', 'Uma ou duas frases, até uns 155 caracteres.')] },
};
const SISTEMA = { historico: ['Histórico', telaHistorico], acessos: ['Acessos', telaAcessos], conta: ['Minha conta', telaConta] };

/* ---------- estado e salvamento ---------- */
let padrao, modelo, dados, publicado, versao = 0, eu, relogio, salvando = null, sujo = false, conflito = false, falhou = false;

function mudou() {
  sujo = true;
  clearTimeout(relogio);
  relogio = setTimeout(salvar, 900);
  estado();
}
async function salvar() {
  clearTimeout(relogio);
  if (salvando) { await salvando; }
  if (!sujo || conflito) return !conflito;
  sujo = false;
  salvando = (async () => {
    const { data, error } = await db.rpc('salvar_rascunho', { p_dados: dados, p_versao: versao });
    falhou = !!error;
    if (error) { sujo = true; relogio = setTimeout(salvar, 6000); } else if (data == null) { conflito = true; rota(); } else versao = data;
  })().catch(() => { falhou = sujo = true; relogio = setTimeout(salvar, 6000); });
  estado();
  await salvando;
  salvando = null;
  estado();
  return !falhou && !conflito;
}
function estado() {
  const e = $('.est');
  if (!e) return;
  const pendente = !igual(dados, publicado);
  e.classList.toggle('ruim', falhou || conflito);
  e.textContent = conflito ? 'Edição pausada' : falhou ? 'Sem conexão. Tentando salvar de novo…' : sujo || salvando ? 'Salvando…' : pendente ? 'Rascunho salvo, falta publicar' : 'Tudo publicado';
  document.querySelectorAll('.publica').forEach(b => { b.disabled = !pendente || conflito; });
}
addEventListener('beforeunload', e => { if (sujo || salvando) e.preventDefault(); });

async function publicar() {
  if (!await perguntar('Publicar no site?', 'As mudanças aparecem para todos os visitantes em cerca de um minuto.', 'Publicar')) return;
  if (!await salvar()) return aviso('O rascunho ainda não foi salvo. Confira a conexão e tente de novo.', { ruim: true });
  // primeira publicacao sem nenhuma edicao salva
  const { data, error } = await db.rpc('publicar_site', { p_versao: versao });
  if (error || !data) return aviso('Não foi possível publicar. Recarregue a página e tente de novo.', { ruim: true });
  publicado = copia(dados);
  estado();
  aviso('Publicado. O site atualiza em cerca de um minuto.');
}

/* ---------- campos ---------- */
function rotulado(def, controle, extra) {
  return el('label', { class: 'c' }, el('span', {}, def.rotulo), def.dica ? el('span', { class: 'dica' }, def.dica) : null, controle, extra);
}
const botaoMini = (nome, rotulo, onclick, disabled) => el('button', { type: 'button', class: 'mini' + (nome === 'x' ? ' x' : ''), 'aria-label': rotulo, title: rotulo, disabled: !!disabled, onclick: e => { e.preventDefault(); onclick(); } }, icone(nome));

function campo(def, o) {
  const v = o[def.k];
  const grava = x => { o[def.k] = x; mudou(); };
  switch (def.tipo) {
    case 'texto': return rotulado(def, el('input', { type: 'text', value: v ?? '', oninput: e => grava(e.target.value) }));
    case 'area': return rotulado(def, el('textarea', { rows: 3, value: v ?? '', oninput: e => grava(e.target.value.replace(/\s*\n\s*/g, ' ')) }));
    case 'fone': {
      const erro = el('span', { class: 'erro', hidden: true }, 'Escreva o DDD e o número, como (82) 99157-9256.');
      return rotulado(def, el('input', { type: 'tel', value: fone(v), onchange: e => {
        let n = e.target.value.replace(/\D/g, '');
        if (n.length === 10 || n.length === 11) n = '55' + n;
        erro.hidden = /^55\d{10,11}$/.test(n);
        if (erro.hidden) { grava(n); e.target.value = fone(n); }
      } }), erro);
    }
    case 'perfil': {
      const erro = el('span', { class: 'erro', hidden: true }, 'Use só o nome do usuário, como ricardosantthos_professor.');
      return rotulado(def, el('input', { type: 'text', autocapitalize: 'none', value: v ?? '', onchange: e => {
        const u = e.target.value.trim().replace(/^.*instagram\.com\//, '').replace(/[/?].*$/, '').replace(/^@/, '');
        erro.hidden = /^[\w.]{1,30}$/.test(u);
        if (erro.hidden) { e.target.value = u; grava(u); }
      } }), erro);
    }
    case 'video': {
      const erro = el('span', { class: 'erro', hidden: !v || !!video(v).length }, 'Cole o link de um vídeo do Instagram, como instagram.com/reel/…');
      return rotulado(def, el('input', { type: 'url', value: v ?? '', oninput: e => { const x = e.target.value.trim(); erro.hidden = !x || !!video(x).length; grava(video(x).length ? x.split('?')[0] : x); } }), erro);
    }
    case 'linhas': return campoLinhas(def, o);
    case 'foto': return el('div', { class: 'c' }, el('span', {}, def.rotulo), campoFoto(o, def.k));
    case 'fotos': return campoFotos(def, o);
    case 'itens': return campoItens(def, o);
    case 'destaque': return el('div', { class: 'c' }, el('span', {}, def.rotulo), campoFoto(o[def.k] ??= [], 0));
    case 'quadros': return campoQuadros(def, o);
    case 'liga': return el('label', { class: 'liga' }, el('input', { type: 'checkbox', checked: v !== false, onchange: e => grava(e.target.checked) }), def.rotulo);
  }
}

function mover(lista, i, d, desenhar) { lista.splice(i + d, 0, lista.splice(i, 1)[0]); mudou(); desenhar(); }
function tirar(lista, i, desenhar) {
  const [fora] = lista.splice(i, 1);
  mudou(); desenhar();
  aviso('Removido.', { acao: 'Desfazer', fazer: () => { lista.splice(i, 0, fora); mudou(); desenhar(); } });
}

function campoLinhas(def, o) {
  const lista = o[def.k] ??= [], corpo = el('div', { class: 'linhas' });
  const desenhar = foco => {
    corpo.replaceChildren(...lista.map((t, i) => el('div', {},
      el(def.longo ? 'textarea' : 'input', { value: t, 'aria-label': `${def.rotulo}, ${i + 1}`, oninput: e => { lista[i] = e.target.value; mudou(); } }),
      botaoMini('cima', 'Subir', () => mover(lista, i, -1, desenhar), i === 0),
      botaoMini('x', 'Remover', () => tirar(lista, i, desenhar)))));
    if (foco === true) corpo.lastChild?.firstChild.focus();
  };
  desenhar();
  return el('div', { class: 'c', role: 'group', 'aria-label': def.rotulo }, el('span', {}, def.rotulo), corpo,
    el('div', {}, el('button', { type: 'button', class: 'b', onclick: () => { lista.push(''); mudou(); desenhar(true); } }, def.novo)));
}

const miniatura = f => (f?.src ? el('img', { src: caminho(f.srcset?.[0]?.[0] || f.src), alt: '', loading: 'lazy' }) : null);
const caminho = s => (s.startsWith('img/') ? '/' + s : s);

function cartao(lista, i, desenhar, { nome, foto, aberto, campos }) {
  const b = el('b', {}, nome() || 'Sem nome');
  const d = el('details', { class: 'item', open: aberto }, el('summary', {}, miniatura(foto), b,
    botaoMini('cima', 'Subir', () => mover(lista, i, -1, desenhar), i === 0),
    botaoMini('baixo', 'Descer', () => mover(lista, i, 1, desenhar), i === lista.length - 1),
    botaoMini('x', 'Remover', () => tirar(lista, i, desenhar))));
  const abrir = () => { if (d.open && !d.querySelector('.cx')) d.append(el('div', { class: 'cx', oninput: () => { b.textContent = nome() || 'Sem nome'; } }, campos())); };
  d.addEventListener('toggle', abrir);
  abrir();
  return d;
}

function campoItens(def, o) {
  const lista = o[def.k] ??= [], corpo = el('div', { class: 'itens' });
  const desenhar = novo => corpo.replaceChildren(...lista.map((it, i) => cartao(lista, i, desenhar, {
    nome: () => it[def.nome], foto: it.foto, aberto: novo === true && i === lista.length - 1, campos: () => def.campos.map(c => campo(c, it)) })));
  desenhar();
  return el('div', { class: 'c', role: 'group', 'aria-label': def.rotulo }, el('span', {}, def.rotulo), corpo,
    el('div', {}, el('button', { type: 'button', class: 'b', onclick: () => { lista.push(copia(def.vazio)); mudou(); desenhar(true); corpo.lastChild.scrollIntoView({ block: 'nearest' }); corpo.lastChild.querySelector('input,textarea')?.focus(); } }, def.novo)));
}

function campoFotos(def, o) {
  const lista = o[def.k] ??= [], corpo = el('div', { class: 'itens' });
  const f = it => (def.dentro ? it.foto : it);
  const desenhar = () => corpo.replaceChildren(...lista.map((it, i) => cartao(lista, i, desenhar, {
    nome: () => it.legenda || f(it)?.alt, foto: f(it), aberto: false,
    campos: () => [def.legenda && (def.dentro || i > 0) ? campo(T('legenda', 'Legenda embaixo da foto'), it) : null, def.dentro ? campoFoto(it, 'foto') : campoFoto(lista, i)].filter(Boolean) })));
  desenhar();
  return el('div', { class: 'c', role: 'group', 'aria-label': def.rotulo }, el('span', {}, def.rotulo), def.dica ? el('span', { class: 'dica' }, def.dica) : null, corpo,
    el('div', {}, botaoEnviar('Adicionar fotos', true, nova => { lista.push(def.dentro ? { foto: nova, legenda: '' } : nova); mudou(); desenhar(); })));
}

function campoQuadros(def, o) {
  const lista = o[def.k] ??= [], corpo = el('div', { class: 'itens' });
  const desenhar = aberto => corpo.replaceChildren(...lista.map((q, i) => cartao(lista, i, desenhar, {
    nome: () => q.legenda || `Quadro ${i + 1}${q.foto ? '' : ' (sem foto)'}`, foto: q.foto, aberto: aberto === i,
    campos: () => [enquadrar(q, () => desenhar(i)), campo(T('legenda', 'Legenda embaixo da foto'), q), q.foto ? campo(T('alt', 'Descrição da foto', 'Para quem não enxerga e para o Google.'), q.foto) : null].filter(Boolean) })));
  desenhar();
  const novo = foto => { lista.push({ foto, legenda: '', formato: 'pe' }); };
  return el('div', { class: 'c', role: 'group', 'aria-label': def.rotulo }, el('span', {}, def.rotulo), el('span', { class: 'dica' }, def.dica), corpo,
    el('div', { class: 'grade' },
      botaoEnviar('Enviar várias fotos', true, nova => { const livre = lista.find(q => !q.foto); if (livre) livre.foto = nova; else novo(nova); mudou(); desenhar(); }),
      el('button', { type: 'button', class: 'b', onclick: () => { novo(null); mudou(); desenhar(lista.length - 1); } }, 'Adicionar quadro')));
}

/* enquadramento: o quadro daqui tem o mesmo formato e o mesmo corte do site */
function enquadrar(q, refazer) {
  const trocar = rotulo => botaoEnviar(rotulo, false, n => { q.foto = n; mudou(); refazer(); });
  const f = q.foto;
  if (!f) return el('div', {}, trocar('Escolher foto'));
  const limite = (v, a, b) => Math.max(a, Math.min(b, v));
  let [x, y] = (f.pos || '50% 50%').split(' ').map(parseFloat), z = limite(+f.zoom || 1, 1, 3);
  const im = el('img', { src: caminho(f.src), alt: '', draggable: 'false' }), dedos = new Map();
  const barra = el('input', { type: 'range', min: '100', max: '300', step: '1', 'aria-label': 'Aproximar a foto', oninput: e => { z = e.target.value / 100; aplica(); mudou(); } });
  const quadro = el('div', { class: 'quadro', tabindex: '0', role: 'group', 'aria-label': 'Enquadramento da foto. Use as setas do teclado para mover.' }, im);
  const aplica = () => {
    x = limite(Math.round(x * 10) / 10, 0, 100); y = limite(Math.round(y * 10) / 10, 0, 100); z = Math.round(limite(z, 1, 3) * 100) / 100;
    f.pos = `${x}% ${y}%`; f.zoom = z;
    im.style.objectPosition = im.style.transformOrigin = f.pos;
    im.style.transform = `scale(${z})`;
    barra.value = z * 100;
  };
  // arrasta a foto na mesma medida do dedo
  const move = (dx, dy) => {
    const L = quadro.clientWidth, A = quadro.clientHeight, e = Math.max(L / f.w, A / f.h) * z, sx = f.w * e - L, sy = f.h * e - A;
    if (sx > 1) x = limite(x - dx / sx * 100, 0, 100);
    if (sy > 1) y = limite(y - dy / sy * 100, 0, 100);
  };
  const abertura = () => { const [a, b] = [...dedos.values()]; return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
  quadro.addEventListener('pointerdown', e => { if (e.button) return; quadro.setPointerCapture(e.pointerId); dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
  quadro.addEventListener('pointermove', e => {
    const d = dedos.get(e.pointerId);
    if (!d) return;
    const antes = abertura(), n = dedos.size, dx = e.clientX - d.x, dy = e.clientY - d.y;
    d.x = e.clientX; d.y = e.clientY;
    if (antes) z = limite(z * abertura() / antes, 1, 3);
    // sem arredondar aqui, para movimentos lentos nao se perderem
    move(dx / n, dy / n);
    const [gx, gy] = [x, y]; aplica(); x = gx; y = gy;
  });
  const solta = e => { if (dedos.delete(e.pointerId)) { aplica(); mudou(); } };
  quadro.addEventListener('pointerup', solta);
  quadro.addEventListener('pointercancel', solta);
  quadro.addEventListener('keydown', e => { const d = { ArrowLeft: [10, 0], ArrowRight: [-10, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key]; if (!d) return; e.preventDefault(); move(...d); aplica(); mudou(); });
  const botoes = Object.entries(FORMATOS).map(([id, [nome, razao]]) => el('button', { type: 'button', class: 'b', onclick: () => { q.formato = id; forma(); mudou(); } , 'data-f': id, 'data-r': String(razao) }, nome));
  const forma = () => botoes.forEach(b => { const sim = b.dataset.f === (q.formato || 'pe'); b.setAttribute('aria-pressed', sim); if (sim) quadro.style.aspectRatio = b.dataset.r; });
  const p = f.pos, zz = f.zoom; aplica(); if (p == null) delete f.pos; if (zz == null) delete f.zoom; // abrir nao conta como mudanca
  forma();
  return el('div', { class: 'enquadra' }, quadro, el('div', { class: 'cx' },
    el('p', { class: 'dica' }, 'Arraste a foto para posicionar. Para aproximar, use a barra ou dois dedos. O que aparece aqui é o que aparece no site.'),
    el('div', { class: 'c', role: 'group', 'aria-label': 'Formato do quadro' }, el('span', {}, 'Formato do quadro'), el('div', { class: 'grade formatos' }, botoes)),
    el('label', { class: 'c' }, el('span', {}, 'Aproximar'), barra),
    el('div', { class: 'grade' }, el('button', { type: 'button', class: 'b', onclick: () => { x = y = 50; z = 1; aplica(); mudou(); } }, 'Centralizar'), trocar('Trocar foto'),
      el('button', { type: 'button', class: 'b ruim', onclick: () => { q.foto = null; mudou(); refazer(); aviso('Foto retirada.', { acao: 'Desfazer', fazer: () => { q.foto = f; mudou(); refazer(); } }); } }, 'Tirar foto'))));
}

/* ---------- fotos ---------- */
function botaoEnviar(rotulo, varias, pronto) {
  const texto = el('span', {}, rotulo);
  const inp = el('input', { type: 'file', accept: 'image/*', multiple: varias, 'aria-label': rotulo, onchange: async () => {
    const arquivos = [...inp.files];
    inp.value = '';
    inp.disabled = true;
    for (const [n, a] of arquivos.entries()) {
      texto.textContent = arquivos.length > 1 ? `Enviando ${n + 1} de ${arquivos.length}…` : 'Enviando…';
      try { pronto(await enviar(a)); } catch (e) { aviso(e.message, { ruim: true }); }
    }
    texto.textContent = rotulo;
    inp.disabled = false;
  } });
  return el('label', { class: 'b envia' }, texto, inp);
}
async function enviar(arquivo) {
  const im = new Image();
  im.src = URL.createObjectURL(arquivo);
  try { await im.decode(); } catch { URL.revokeObjectURL(im.src); throw new Error(`Não consegui abrir “${arquivo.name}”. Use uma foto JPG, PNG ou WebP.`); }
  const nome = crypto.randomUUID(), srcset = [], W = im.naturalWidth, H = im.naturalHeight;
  const larguras = [600, 1200].filter((w, i) => !i || W > 600).map(w => Math.min(w, W));
  let maior;
  for (const w of larguras) {
    const h = Math.round(w * H / W), tela = el('canvas', { width: w, height: h }), x = tela.getContext('2d');
    x.imageSmoothingQuality = 'high';
    let blob, tipo = 'image/webp';
    x.drawImage(im, 0, 0, w, h);
    blob = await new Promise(r => tela.toBlob(r, tipo, 0.84));
    if (blob?.type !== tipo) { // navegadores que nao gravam WebP
      tipo = 'image/jpeg';
      x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
      blob = await new Promise(r => tela.toBlob(r, tipo, 0.86));
    }
    const lugar = `${nome}-${w}.${tipo === 'image/webp' ? 'webp' : 'jpg'}`;
    const { error } = await db.storage.from('fotos').upload(lugar, blob, { contentType: tipo, cacheControl: '31536000' });
    if (error) { URL.revokeObjectURL(im.src); throw new Error('A foto não foi enviada. Confira a conexão e tente de novo.'); }
    const url = `${URL_BANCO}/storage/v1/object/public/fotos/${lugar}`;
    srcset.push([url, w]);
    maior = { src: url, w, h };
  }
  URL.revokeObjectURL(im.src);
  return { ...maior, srcset, alt: '' };
}
function campoFoto(o, k) {
  const fora = el('div');
  const desenhar = () => {
    const f = o[k];
    if (!f) { fora.replaceChildren(botaoEnviar('Escolher foto', false, n => { o[k] = n; mudou(); desenhar(); })); return; }
    const [px, py] = (f.pos || '50% 50%').split(' ').map(parseFloat);
    const ponto = el('i', { style: `left:${px}%;top:${py}%`, 'aria-hidden': 'true' });
    const foco = (x, y) => { x = Math.max(0, Math.min(100, Math.round(x))); y = Math.max(0, Math.min(100, Math.round(y))); f.pos = `${x}% ${y}%`; ponto.style.left = x + '%'; ponto.style.top = y + '%'; mudou(); };
    const ver = el('button', { type: 'button', class: 'ver', 'aria-label': 'Escolher o ponto principal da foto. Use as setas do teclado.',
      onclick: e => { if (!e.detail) return; const r = ver.getBoundingClientRect(); foco((e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100); },
      onkeydown: e => { const d = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key]; if (!d) return; e.preventDefault(); const [a, b] = (f.pos || '50% 50%').split(' ').map(parseFloat); foco(a + d[0], b + d[1]); } },
    el('img', { src: caminho(f.src), alt: f.alt || '' }), ponto);
    fora.replaceChildren(el('div', { class: 'foto' }, ver, el('div', { class: 'cx' },
      el('p', { class: 'dica' }, 'Toque na parte mais importante da foto. Se o site precisar cortar, ela continua aparecendo.'),
      campo(T('alt', 'Descrição da foto', 'Para quem não enxerga e para o Google.'), f),
      el('div', {}, botaoEnviar('Trocar foto', false, n => { o[k] = f.legenda != null ? { ...n, legenda: f.legenda } : n; mudou(); desenhar(); })))));
  };
  desenhar();
  return fora;
}

/* ---------- telas do painel ---------- */
const primeiraFoto = o => { if (!o || typeof o !== 'object') return; if (typeof o.src === 'string') return o.srcset?.[0]?.[0] || o.src; for (const v of Object.values(o)) { const r = primeiraFoto(v); if (r) return r; } };
const CAPAS = { inicio: 'img/logo-360.webp', fim: 'img/heroi-adesivo.webp' };

function estrutura() {
  const publica = () => el('button', { type: 'button', class: 'b pri publica', onclick: publicar }, 'Publicar');
  const previa = () => el('button', { type: 'button', class: 'b', onclick: abrirPrevia }, 'Ver prévia');
  app.replaceChildren(
    el('div', { class: 'topo' }, el('a', { href: '#/', 'aria-label': 'Início do painel' }, el('img', { src: '/img/logo-360.webp', alt: 'Ricardo Santthos Academy' })), el('span', { class: 'est', role: 'status' }), previa(), publica()),
    el('div', { class: 'corpo' }, el('nav', { class: 'lado', 'aria-label': 'Partes do site' }), el('main', { class: 'area', tabindex: '-1' })),
    el('div', { class: 'fixo' }, previa(), publica()));
}
function lateral(atual) {
  const linha = (id, nome, s) => {
    const capa = CAPAS[id] || primeiraFoto(dados[id]);
    const q = el('span', { class: 'q' + (capa ? '' : ' ic'), 'aria-hidden': 'true' }, capa ? '' : { videos: '▶', matricula: '✓', duvidas: '?', geral: '@' }[id] || '');
    if (capa) { q.style.backgroundImage = `url("${caminho(capa)}")`; if (CAPAS[id]) q.style.backgroundSize = 'contain', q.style.backgroundRepeat = 'no-repeat'; }
    return el('li', {}, el('a', { href: '#/' + id, 'aria-current': id === atual && 'page' }, q, el('span', {}, nome, s ? el('small', {}, s) : null)));
  };
  $('.lado').replaceChildren(
    el('h2', {}, 'Seções do site'), el('ul', { class: 'tira' }, Object.entries(SECOES).filter(([id]) => id !== 'geral').map(([id, s]) => linha(id, s.nome, dados[id].oculta ? 'Oculta no site' : ''))),
    el('h2', {}, 'Em todo o site'), el('ul', { class: 'tira' }, linha('geral', SECOES.geral.nome)),
    el('h2', {}, 'Painel'), el('ul', { class: 'tira' }, Object.entries(SISTEMA).map(([id, [nome]]) => el('li', {}, el('a', { class: 'simples', href: '#/' + id, 'aria-current': id === atual && 'page' }, nome)))));
}
function cabeca(nome, ...resto) { return el('header', {}, el('a', { class: 'b volta', href: '#/' }, 'Voltar'), el('h1', {}, nome), ...resto); }

function rota() {
  if (!dados) return;
  const id = location.hash.replace(/^#\//, ''), area = $('.area');
  document.body.className = SECOES[id] || SISTEMA[id] ? 'no-item' : 'no-inicio';
  lateral(id);
  if (conflito) {
    document.body.className = 'no-item';
    area.replaceChildren(el('div', { class: 'alerta' }, el('p', {}, 'O site foi editado em outro aparelho enquanto você mexia aqui. Carregue a versão mais nova para continuar. Sua última mudança nesta tela não foi salva.'), el('button', { type: 'button', class: 'b', onclick: () => { sujo = false; location.reload(); } }, 'Carregar versão mais nova')));
  } else if (SECOES[id]) {
    const s = SECOES[id], d = dados[id];
    area.replaceChildren(cabeca(s.nome, 'oculta' in d ? el('label', { class: 'liga' }, el('input', { type: 'checkbox', checked: !d.oculta, onchange: e => { d.oculta = !e.target.checked; mudou(); lateral(id); } }), 'Mostrar no site') : null),
      el('div', { class: 'cx' }, s.dica ? el('p', { class: 'dica' }, s.dica) : null, s.campos.map(c => campo(c, d))));
  } else if (SISTEMA[id]) {
    area.replaceChildren(cabeca(SISTEMA[id][0]));
    SISTEMA[id][1](area);
  } else {
    area.replaceChildren(el('header', {}, el('h1', {}, 'O que você quer mudar?')), el('p', { class: 'boas' }, 'Escolha uma seção na lista, que segue a ordem do site. Tudo fica salvo como rascunho, e o visitante só vê depois que você tocar em Publicar.'));
  }
  scrollTo(0, 0);
  estado();
}
addEventListener('hashchange', () => { if (dados) rota(); else if (/^#convite=/.test(location.hash)) comecar(); });

async function telaHistorico(area) {
  const lista = el('ul', { class: 'lista' });
  const descartar = el('button', { type: 'button', class: 'b ruim', disabled: igual(dados, publicado), onclick: async () => {
    if (!await perguntar('Descartar as mudanças?', 'O rascunho volta a ficar igual ao que está publicado no site.', 'Descartar', true)) return;
    dados = copia(publicado); mudou(); rota(); aviso('Rascunho igual ao site.');
  } }, 'Descartar mudanças não publicadas');
  area.append(el('div', { class: 'cx' }, el('p', { class: 'dica' }, 'As últimas 30 publicações. Restaurar traz a versão para o rascunho, e o site só muda quando você publicar.'), lista, el('div', {}, descartar)));
  const [{ data, error }, { data: adm }] = await Promise.all([db.from('site_versoes').select('id,criado_em,autor').order('id', { ascending: false }), db.from('administradores').select('user_id,email')]);
  if (error) return lista.append(el('li', { class: 'erro' }, 'Não foi possível carregar o histórico. Recarregue a página.'));
  if (!data.length) return lista.append(el('li', {}, 'Nada publicado pelo painel ainda.'));
  lista.append(...data.map((v, i) => el('li', {}, el('div', {}, quando(v.criado_em), el('small', {}, adm?.find(a => a.user_id === v.autor)?.email || 'Acesso removido')),
    i === 0 ? el('span', {}, 'No site agora') : el('button', { type: 'button', class: 'b', onclick: async () => {
      if (!await perguntar('Restaurar esta versão?', `O rascunho atual será trocado pela versão de ${quando(v.criado_em)}.`, 'Restaurar')) return;
      const { data: x, error: er } = await db.from('site_versoes').select('dados').eq('id', v.id).single();
      if (er) return aviso('Não foi possível restaurar. Tente de novo.', { ruim: true });
      dados = completar(padrao, x.dados); mudou(); rota(); aviso('Versão restaurada no rascunho.');
    } }, 'Restaurar'))));
}

async function telaAcessos(area) {
  const lista = el('ul', { class: 'lista' }), vale = el('div');
  const email = el('input', { type: 'email', required: true, autocomplete: 'off' });
  area.append(el('div', { class: 'cx' }, lista,
    el('form', { class: 'cx', onsubmit: async e => {
      e.preventDefault();
      const cod = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      const para = email.value.trim().toLowerCase();
      const { error } = await db.from('convites').insert({ email: para, token_hash: hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(cod))) });
      if (error) return aviso('O convite não foi criado. Confira o e-mail e tente de novo.', { ruim: true });
      const link = `${location.origin}/admin#convite=${cod}`;
      email.value = '';
      vale.replaceChildren(el('div', { class: 'vale' }, el('b', {}, `Link para ${para}`), el('code', {}, link), el('div', { class: 'grade' },
        el('button', { type: 'button', class: 'b', onclick: () => navigator.clipboard.writeText(link).then(() => aviso('Link copiado.'), () => aviso('Selecione o link e copie.', { ruim: true })) }, 'Copiar link'),
        navigator.share ? el('button', { type: 'button', class: 'b', onclick: () => navigator.share({ text: link }).catch(() => {}) }, 'Compartilhar') : null),
        el('p', { class: 'dica' }, 'Envie só para essa pessoa. O link vale 48 horas, funciona uma vez e não aparece de novo depois que você sair desta tela.')));
      carregar();
    } }, el('label', { class: 'c' }, el('span', {}, 'E-mail de quem vai ter acesso'), el('span', { class: 'dica' }, 'Também serve para quem esqueceu a senha: crie um link novo com o mesmo e-mail.'), email), el('div', {}, el('button', { class: 'b' }, 'Criar link de acesso'))), vale));
  async function carregar() {
    const [a, c] = await Promise.all([db.from('administradores').select('user_id,email,criado_em').order('criado_em'), db.from('convites').select('id,email,expira_em').is('usado_em', null).gt('expira_em', new Date().toISOString())]);
    if (a.error || c.error) return lista.replaceChildren(el('li', { class: 'erro' }, 'Não foi possível carregar os acessos. Recarregue a página.'));
    lista.replaceChildren(...a.data.map(x => el('li', {}, el('div', {}, x.email, el('small', {}, 'Acesso desde ' + quando(x.criado_em))), x.user_id === eu.id ? el('span', {}, 'Você') : el('button', { type: 'button', class: 'b ruim', onclick: async () => {
      if (!await perguntar('Remover o acesso?', `${x.email} não vai mais conseguir editar o site.`, 'Remover', true)) return;
      const { error } = await db.from('administradores').delete().eq('user_id', x.user_id);
      if (error) aviso('O acesso não foi removido. Tente de novo.', { ruim: true }); else { aviso('Acesso removido.'); carregar(); }
    } }, 'Remover'))), ...c.data.map(x => el('li', {}, el('div', {}, x.email, el('small', {}, 'Convite vale até ' + quando(x.expira_em))), el('button', { type: 'button', class: 'b ruim', onclick: async () => {
      const { error } = await db.from('convites').delete().eq('id', x.id);
      if (error) aviso('O convite não foi cancelado. Tente de novo.', { ruim: true }); else carregar();
    } }, 'Cancelar convite'))));
  }
  carregar();
}

const campoSenha = (rotulo, novo) => { const i = el('input', { type: 'password', required: true, autocomplete: novo ? 'new-password' : 'current-password', ...(novo ? { minlength: '10', maxlength: '72' } : {}) }); return [i, el('label', { class: 'c' }, el('span', {}, rotulo), novo === 1 ? el('span', { class: 'dica' }, 'Pelo menos 10 caracteres.') : null, i)]; };

function telaConta(area) {
  const [s1, c1] = campoSenha('Senha nova', 1), [s2, c2] = campoSenha('Repita a senha nova', 2);
  area.append(el('div', { class: 'cx' }, el('p', {}, 'Você entrou como ', el('b', {}, eu.email)),
    el('form', { class: 'cx', onsubmit: async e => {
      e.preventDefault();
      if (s1.value !== s2.value) return aviso('As duas senhas estão diferentes.', { ruim: true });
      const { error } = await db.auth.updateUser({ password: s1.value });
      if (error) return aviso('A senha não foi trocada. Saia, entre de novo e tente outra vez.', { ruim: true });
      s1.value = s2.value = ''; aviso('Senha trocada.');
    } }, c1, c2, el('div', {}, el('button', { class: 'b' }, 'Trocar senha'))),
    el('div', {}, el('button', { type: 'button', class: 'b ruim', onclick: async () => { if (!await salvar() && !await perguntar('Sair sem salvar?', 'A última mudança ainda não foi salva.', 'Sair assim mesmo', true)) return; sujo = false; await db.auth.signOut({ scope: 'local' }); location.replace('/admin'); } }, 'Sair do painel'))));
}

/* ---------- previa ---------- */
function abrirPrevia() {
  const id = location.hash.replace(/^#\//, '');
  const quadro = el('iframe', { title: 'Prévia do site' }), tela = el('div', { class: 'tela' }, quadro);
  const bt = (cel, nome) => el('button', { type: 'button', class: 'b', 'aria-pressed': 'false', onclick: () => modo(cel) }, nome);
  const b1 = bt(true, 'Celular'), b2 = bt(false, 'Computador');
  function modo(cel) {
    b1.setAttribute('aria-pressed', cel); b2.setAttribute('aria-pressed', !cel);
    tela.classList.toggle('cel', cel);
    const e = cel ? 1 : Math.min(1, tela.clientWidth / 1280);
    tela.style.justifyContent = e < 1 ? 'flex-start' : '';
    Object.assign(quadro.style, e < 1 ? { width: '1280px', height: tela.clientHeight / e + 'px', transform: `scale(${e})` } : { width: '', height: '', transform: '' });
  }
  quadro.addEventListener('load', () => {
    const doc = quadro.contentDocument;
    doc.addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; const h = a.getAttribute('href'); if (h?.startsWith('#')) { e.preventDefault(); doc.querySelector(h)?.scrollIntoView({ behavior: 'smooth' }); } });
    if (SECOES[id] && id !== 'inicio') doc.getElementById(id === 'geral' ? 'fim' : id)?.scrollIntoView({ behavior: 'instant' });
  });
  caixa.className = 'previa';
  caixa.replaceChildren(el('div', { class: 'barra' }, b1, b2, el('button', { type: 'button', class: 'b', onclick: () => caixa.close() }, 'Fechar')), tela);
  caixa.showModal();
  modo(innerWidth < 900);
  quadro.srcdoc = montar(modelo, dados).replace('<head>', '<head><base href="/">');
  caixa.addEventListener('close', () => caixa.replaceChildren(), { once: true });
}

/* ---------- entrada ---------- */
function porta(...f) { document.body.className = ''; app.replaceChildren(el('div', { class: 'porta' }, el('form', { onsubmit: f.pop() }, el('img', { src: '/img/logo-720.webp', width: 720, height: 388, alt: 'Ricardo Santthos Academy' }), ...f))); app.querySelector('input')?.focus(); }

function telaEntrar(msg = '') {
  const erro = el('p', { class: 'erro', role: 'alert', hidden: !msg }, msg), bt = el('button', { class: 'b pri' }, 'Entrar');
  const email = el('input', { type: 'email', required: true, autocomplete: 'username' }), [senha, cs] = campoSenha('Senha');
  porta(el('h1', {}, 'Painel do site'), el('label', { class: 'c' }, el('span', {}, 'E-mail'), email), cs, erro, bt, el('p', { class: 'dica' }, 'Esqueceu a senha? Peça um link novo a quem administra o painel.'), async e => {
    e.preventDefault();
    bt.disabled = true; erro.hidden = true;
    const { error } = await db.auth.signInWithPassword({ email: email.value.trim(), password: senha.value });
    if (!error) return entrar();
    bt.disabled = false; erro.hidden = false;
    erro.textContent = error.status === 400 ? 'E-mail ou senha não conferem.' : error.status === 429 ? 'Muitas tentativas. Espere alguns minutos.' : 'Sem resposta do servidor. Confira a conexão e tente de novo.';
  });
}
function telaConvite(codigo) {
  const erro = el('p', { class: 'erro', role: 'alert', hidden: true }), bt = el('button', { class: 'b pri' }, 'Criar senha e entrar');
  const [s1, c1] = campoSenha('Crie sua senha', 1), [s2, c2] = campoSenha('Repita a senha', 2);
  const falha = m => { bt.disabled = false; erro.hidden = false; erro.textContent = m; };
  porta(el('h1', {}, 'Seu acesso ao painel'), c1, c2, erro, bt, async e => {
    e.preventDefault();
    if (s1.value !== s2.value) return falha('As duas senhas estão diferentes.');
    bt.disabled = true; erro.hidden = true;
    try {
      const r = await fetch(`${URL_BANCO}/functions/v1/aceitar-convite`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: CHAVE }, body: JSON.stringify({ codigo, senha: s1.value }) });
      const j = await r.json();
      if (!r.ok) return falha({ convite: 'Este link já foi usado ou venceu. Peça um novo.', senha: 'Use uma senha de 10 a 72 caracteres.' }[j.erro] || 'Não foi possível criar o acesso. Tente de novo.');
      history.replaceState(null, '', '/admin');
      const { error } = await db.auth.signInWithPassword({ email: j.email, password: s1.value });
      if (error) return telaEntrar('Senha criada. Entre com seu e-mail e a senha nova.');
      entrar();
    } catch { falha('Sem resposta do servidor. Confira a conexão e tente de novo.'); }
  });
}
async function entrar() {
  const { data: { session } } = await db.auth.getSession();
  if (!session) return telaEntrar();
  eu = session.user;
  try {
    const [adm, ras, pub, p, m] = await Promise.all([
      db.from('administradores').select('user_id').eq('user_id', eu.id).maybeSingle(),
      db.from('site_rascunho').select('dados,versao').eq('id', 1).maybeSingle(),
      db.from('site_publicado').select('dados').eq('id', 1).maybeSingle(),
      fetch('/conteudo.json').then(r => r.json()), fetch('/modelo.html').then(r => r.text())]);
    if (adm.error || ras.error || pub.error) throw adm.error || ras.error || pub.error;
    if (!adm.data) { await db.auth.signOut({ scope: 'local' }); return telaEntrar('Esta conta não tem acesso ao painel.'); }
    padrao = p; modelo = m;
    publicado = completar(padrao, pub.data?.dados);
    dados = ras.data ? completar(padrao, ras.data.dados) : copia(publicado);
    versao = ras.data?.versao ?? 0;
  } catch (e) {
    console.error(e);
    return app.replaceChildren(el('div', { class: 'porta' }, el('form', { onsubmit: e => { e.preventDefault(); location.reload(); } }, el('h1', {}, 'O painel não abriu'), el('p', {}, 'O banco de dados não respondeu. Se ele ficou muito tempo sem uso, pode estar pausado: entre em supabase.com, abra o projeto ricardo-santthos e toque em Resume.'), el('button', { class: 'b pri' }, 'Tentar de novo'))));
  }
  estrutura();
  rota();
}
function comecar() {
  const c = location.hash.match(/^#convite=([\w-]+)$/);
  if (c) telaConvite(c[1]); else entrar();
}
db.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT' && dados) { sujo = false; location.replace('/admin'); } });
comecar();
