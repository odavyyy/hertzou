import { $, num, say, saveResult, fit, fullscreen } from '../lib/ui.js';
import { PollingMeter, nearestPolling } from '../lib/calc.js';

const area = $('area'), meter = new PollingMeter();
// pointerrawupdate chega no ritmo do mouse; pointermove chega no ritmo da tela, com os pontos agrupados.
const raw = 'onpointerrawupdate' in window;
let dirty = false, now = 0;
if (!raw) $('support').hidden = false;
// Escuta a página inteira: sair da área não interrompe a medida.
addEventListener(raw ? 'pointerrawupdate' : 'pointermove', (e) => {
  if (e.pointerType !== 'mouse') { if (e.pointerType === 'touch') now = -1; dirty = true; return; }
  const list = e.getCoalescedEvents?.() ?? [];
  for (const p of list.length ? list : [e]) { const v = meter.add(p.timeStamp); if (v) { now = v; dirty = true; } }
});
function draw() {
  const { ctx, w, h, dpr } = fit($('plot')), s = meter.samples.slice(-60), max = Math.max(1, ...s), step = w / 60;
  ctx.clearRect(0, 0, w, h); ctx.strokeStyle = '#5CF2B4'; ctx.lineWidth = 3 * dpr; ctx.beginPath();
  s.forEach((v, i) => { const y = h - 4 * dpr - (v / max) * (h - 10 * dpr); if (i) ctx.lineTo(i * step, y); else ctx.moveTo(0, y); ctx.lineTo((i + 1) * step, y); });
  ctx.stroke();
}
function render() {
  if (dirty) {
    dirty = false;
    if (now < 0) say('Este teste precisa de um mouse. Abra no computador.', 'warn');
    else {
      $('hz').textContent = num(now); draw();
      const r = meter.result;
      if (r) {
        const std = nearestPolling(r.hz);
        $('typical').textContent = `${num(std ?? r.hz)} Hz`; $('ms').textContent = `${num(1000 / r.hz, 2)} ms`;
        $('peak').textContent = `${num(r.peak)} Hz`; $('stability').textContent = `${num(r.stability)}%`;
        if (meter.samples.length < 10) say('Continue mexendo rápido.');
        else { say(std ? `Seu mouse está rodando a ${num(std)} Hz.` : 'Valor fora do padrão. Mexa mais rápido ou feche outros programas.', std ? 'ok' : 'warn'); if (raw) saveResult('hz-do-mouse', `${num(std ?? r.hz)} Hz`); }
      }
    }
  }
  requestAnimationFrame(render);
}
$('again').addEventListener('click', () => {
  meter.reset(); now = 0; $('hz').textContent = '--';
  ['typical', 'ms', 'peak', 'stability'].forEach((k) => { $(k).textContent = '--'; });
  say('Mexa o mouse rápido.'); draw();
});
if (!area.requestPointerLock) $('grab').hidden = true;
$('grab').addEventListener('click', async () => {
  $('grab').blur();
  try { await area.requestPointerLock({ unadjustedMovement: true }); }
  catch { try { await area.requestPointerLock(); } catch { say('O navegador não prendeu o cursor. Espere um segundo e tente de novo.', 'warn'); } }
});
document.addEventListener('pointerlockchange', () => {
  const on = document.pointerLockElement === area;
  area.classList.toggle('locked', on); $('grab').textContent = on ? 'Aperte Esc para soltar' : 'Prender o cursor';
});
fullscreen(area, $('full'));
render();
