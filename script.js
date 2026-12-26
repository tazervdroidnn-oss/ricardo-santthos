const form = document.getElementById('matF');
const marcadas = q => [...form.querySelectorAll(`[data-q=${q}] [aria-pressed=true]`)].map(c => c.textContent).join(', ');

form.addEventListener('click', e => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  const ligar = chip.getAttribute('aria-pressed') !== 'true';
  const grupo = chip.closest('fieldset');
  if ('one' in grupo.dataset) grupo.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', false));
  chip.setAttribute('aria-pressed', ligar);
});

form.addEventListener('submit', e => {
  e.preventDefault();
  const linhas = [['Quem vai estudar', marcadas('quem')], ['Quero aprender', marcadas('o_que')], ['Nível', marcadas('nivel')], ['Meu nome', form.matN.value.trim()]]
    .filter(([, v]) => v).map(([r, v]) => `${r}: ${v}`);
  const msg = ['Olá, professor Ricardo! Vim pelo site da Escola de Desenho e quero me inscrever.', ...linhas, 'Pode me passar turmas, horários e valores?'].join('\n');
  window.open(`https://wa.me/${form.dataset.fone}?text=` + encodeURIComponent(msg), '_blank', 'noopener');
});

document.querySelector('.menu nav').addEventListener('click', e => { if (e.target.closest('a')) e.currentTarget.parentElement.open = false; });

const fim = document.getElementById('fim');
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
if (window.IntersectionObserver && !calmo) {
  document.documentElement.classList.add('mov');
  const surge = new IntersectionObserver(es => es.filter(e => e.isIntersecting).forEach((e, i) => {
    e.target.style.setProperty('--i', i);
    e.target.classList.add('vis');
    surge.unobserve(e.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.surge').forEach(el => surge.observe(el));
  fim.classList.add('espera');
  new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting) return;
    fim.classList.replace('espera', 'entra');
    o.disconnect();
  }, { threshold: .3 }).observe(fim);
}

const topo = document.querySelector('.topo');
addEventListener('scroll', () => topo.classList.toggle('rolou', scrollY > 10), { passive: true });

// carrosseis: rolagem nativa (toque), setas e arrastar com o mouse
let puxando = null, arrastou = false;
addEventListener('pointerdown', () => { arrastou = false; }, true);
document.querySelectorAll('.trilho').forEach(trilho => {
  const setas = [...trilho.closest('section').querySelectorAll('.setas button')];
  const pontas = () => {
    const sobra = trilho.scrollWidth - trilho.clientWidth;
    setas[0].parentElement.hidden = sobra < 8;
    setas[0].disabled = trilho.scrollLeft < 8;
    setas[1].disabled = trilho.scrollLeft > sobra - 8;
  };
  setas.forEach(b => b.addEventListener('click', () => trilho.scrollBy({ left: b.dataset.ir * trilho.clientWidth * .7, behavior: calmo ? 'auto' : 'smooth' })));
  trilho.addEventListener('scroll', pontas, { passive: true });
  new ResizeObserver(pontas).observe(trilho);
  trilho.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button === 0) puxando = { trilho, x: e.clientX, s: trilho.scrollLeft };
  });
  trilho.addEventListener('dragstart', e => e.preventDefault());
});
addEventListener('pointermove', e => {
  if (!puxando) return;
  const d = e.clientX - puxando.x;
  if (Math.abs(d) > 6) { arrastou = true; puxando.trilho.classList.add('puxa'); }
  if (arrastou) puxando.trilho.scrollLeft = puxando.s - d;
});
const solta = () => { puxando?.trilho.classList.remove('puxa'); puxando = null; };
addEventListener('pointerup', solta);
addEventListener('pointercancel', solta);

// ampliar fotos
const lupa = document.getElementById('lupa');
let grupo = [], atual = 0;
const mostra = i => {
  atual = (i + grupo.length) % grupo.length;
  const de = grupo[atual], para = lupa.querySelector('img').cloneNode();
  para.src = de.src;
  para.alt = de.alt;
  lupa.querySelector('img').replaceWith(para);
  lupa.querySelector('p').textContent = de.alt;
};
document.querySelectorAll('[data-grupo]').forEach(g => g.addEventListener('click', e => {
  const b = e.target.closest('.z');
  if (!b || arrastou) return;
  grupo = [...g.querySelectorAll('.z img')];
  lupa.classList.toggle('so', grupo.length < 2);
  mostra(grupo.indexOf(b.querySelector('img')));
  lupa.showModal();
}));
lupa.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b && b.dataset.l !== '0') mostra(atual + +b.dataset.l);
  else if (b || e.target === lupa) lupa.close();
});
lupa.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') mostra(atual - 1);
  if (e.key === 'ArrowRight') mostra(atual + 1);
});
