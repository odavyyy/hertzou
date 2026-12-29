import { $, num, store, saveResult, fit, calm } from '../lib/ui.js';
import { measureHz } from '../lib/hz.js';
import { nearestMonitorHz } from '../lib/calc.js';

const results = store.get('resultados', {});
document.querySelectorAll('[data-result]').forEach((o) => { o.textContent = results[o.dataset.result] ?? ''; });

let period = 40;
measureHz(2000, (p, r) => { if (r) $('hz').textContent = `${num(r.hz)} Hz`; }).promise.then((r) => {
  if (!r) { $('hz').textContent = '-- Hz'; return; }
  const hz = nearestMonitorHz(r.hz) ?? Math.round(r.hz);
  $('hz').textContent = `${num(hz)} Hz`;
  $('verdict').textContent = `Um quadro novo a cada ${num(r.ms, 1)} ms. ${hz <= 62 ? 'Se o seu monitor é gamer, essa taxa está baixa: abra o teste de Hz e veja como arrumar.' : 'Agora veja se ele deixa rastro.'}`;
  // A onda aperta conforme a taxa sobe, como o sinal de verdade.
  period = Math.max(12, 5760 / hz);
  saveResult('hz-do-monitor', `${num(hz)} Hz`);
  if (calm) draw(0);
});

let shown = 96;
function draw(t) {
  const { ctx, w, h, dpr } = fit($('wave'));
  shown += (period - shown) * 0.05;
  const p = (calm ? period : shown) * dpr, lw = 5 * dpr;
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = '#5CF2B4'; ctx.lineWidth = lw; ctx.beginPath();
  let x = -((t * 0.12 * dpr) % p) - p;
  ctx.moveTo(x, h - lw);
  while (x < w + p) { ctx.lineTo(x, lw); ctx.lineTo(x + p / 2, lw); ctx.lineTo(x + p / 2, h - lw); x += p; ctx.lineTo(x, h - lw); }
  ctx.stroke();
}
if (calm) { draw(0); addEventListener('resize', () => draw(0)); }
else requestAnimationFrame(function loop(t) { draw(t); requestAnimationFrame(loop); });
