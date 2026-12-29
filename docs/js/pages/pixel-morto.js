import { $ } from '../lib/ui.js';
const colors = ['#000', '#fff', '#f00', '#0f0', '#00f', '#808080'];
const f = $('fill');
let i = 0, timer;
const wake = () => { f.classList.remove('quiet'); clearTimeout(timer); timer = setTimeout(() => f.classList.add('quiet'), 1800); };
const show = (n) => { i = (n + colors.length) % colors.length; f.style.background = colors[i]; };
const close = () => { if (f.hidden) return; f.hidden = true; clearTimeout(timer); if (document.fullscreenElement) document.exitFullscreen(); $('start').focus(); };
$('start').addEventListener('click', async () => {
  f.hidden = false; show(0); wake(); f.focus();
  try { await f.requestFullscreen(); } catch { /* sem tela cheia, cobre a janela */ }
});
f.addEventListener('click', () => show(i + 1));
f.addEventListener('pointermove', wake);
$('exit').addEventListener('click', (e) => { e.stopPropagation(); close(); });
document.addEventListener('keydown', (e) => {
  if (f.hidden) return;
  if (e.key === 'Escape') close();
  else if (e.target === $('exit') && (e.key === 'Enter' || e.key === ' ')) return;
  else if ([' ', 'ArrowRight', 'Enter'].includes(e.key)) { e.preventDefault(); show(i + 1); }
  else if (e.key === 'ArrowLeft') show(i - 1);
});
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) close(); });
