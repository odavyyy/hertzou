import { $, num, fit, say, fullscreen, saveResult } from '../lib/ui.js';
import { measureHz } from '../lib/hz.js';

const c = $('grid');
let on = false, i = 0, prev = 0, lost = 0, ms = 0, cols = 10, rows = 6;
function draw() {
  const { ctx, w, h } = fit(c), g = Math.max(2, Math.round(w / 300)), cw = w / cols, ch = h / rows;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
  for (let n = 0; n < cols * rows; n++) {
    ctx.fillStyle = on && n === i ? '#fff' : '#1c1c1c';
    ctx.fillRect((n % cols) * cw + g, Math.floor(n / cols) * ch + g, cw - 2 * g, ch - 2 * g);
  }
}
function loop(t) {
  if (!on) return;
  const d = t - prev; prev = t;
  if (d > ms * 1.5 && d < 1000) { lost += Math.round(d / ms) - 1; $('lost').textContent = num(lost); say('O navegador engasgou. Espere o contador parar antes da foto.', 'warn'); }
  i = (i + 1) % (cols * rows);
  draw(); requestAnimationFrame(loop);
}
$('toggle').addEventListener('click', async () => {
  if (on) { on = false; $('toggle').textContent = 'Começar'; say('Parado.'); draw(); return; }
  $('toggle').disabled = true; say('Medindo a taxa da tela.');
  const r = await measureHz(1500).promise;
  $('toggle').disabled = false;
  if (!r) return say('Não deu para medir a taxa. Tente de novo.', 'bad');
  ms = r.ms; lost = 0; i = -1; on = true;
  // A grade cobre cerca de meio segundo, para a foto de 1/10 s pegar uma fileira legível.
  cols = r.hz > 200 ? 16 : r.hz > 90 ? 12 : 8; rows = Math.max(4, Math.min(12, Math.round(r.hz / 2 / cols)));
  $('real').textContent = `${num(r.hz, 1)} Hz`; $('lost').textContent = '0'; $('toggle').textContent = 'Parar';
  say('Rodando. Tire a foto agora.', 'ok'); saveResult('quadros-pulados', 'Teste feito');
  prev = performance.now(); requestAnimationFrame(loop);
});
addEventListener('resize', draw); fullscreen(c.parentElement, $('full')); draw();
