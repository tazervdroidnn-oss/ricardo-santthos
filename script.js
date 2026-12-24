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
  window.open('https://wa.me/5582991579256?text=' + encodeURIComponent(msg), '_blank', 'noopener');
});

document.querySelector('.menu nav').addEventListener('click', e => { if (e.target.closest('a')) e.currentTarget.parentElement.open = false; });
