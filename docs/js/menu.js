const b = document.getElementById('menu'), side = document.getElementById('side');
const set = (open) => { side.classList.toggle('open', open); b.setAttribute('aria-expanded', open); b.textContent = open ? 'Fechar' : 'Todos os testes'; };
b.addEventListener('click', () => set(!side.classList.contains('open')));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && side.classList.contains('open')) { set(false); b.focus(); } });
const now = side.querySelector('[aria-current]');
if (now) side.scrollTop = Math.max(0, now.offsetTop - side.clientHeight / 2);
