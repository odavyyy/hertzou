import { $, num, fit, fullscreen, calm } from '../lib/ui.js';
import { estimateHz } from '../lib/calc.js';

const compare = document.body.dataset.page === 'comparar-fps';
const c = $('lanes');
let hz = 60, paused = calm, clock = 0, prev = 0, stamps = [];
const dark = (bg) => bg === '#000000' || bg === '#303030';

function sprite(ctx, kind, x, y, s, bg) {
  ctx.save(); ctx.translate(x, y);
  const ink = dark(bg) ? '#fff' : '#000';
  if (kind === 'texto') {
    ctx.fillStyle = ink; ctx.font = `700 ${s * 0.5}px "Chakra Petch",sans-serif`; ctx.textBaseline = 'middle'; ctx.fillText('Leia 1234', 0, s / 2);
  } else if (kind === 'blocos') {
    ['#000', '#fff', '#e00000', '#00b050', '#2060ff'].forEach((f, i) => { ctx.fillStyle = f; ctx.fillRect(Math.round(i * s * 0.55), 0, Math.round(s * 0.4), s); });
  } else {
    ctx.fillStyle = '#ffd000'; ctx.beginPath(); ctx.arc(s / 2, s / 2, s / 2, 0, 7); ctx.fill();
    ctx.strokeStyle = '#000'; ctx.lineWidth = Math.max(1, s * 0.035);
    for (const r of [0.44, 0.32, 0.2]) { ctx.beginPath(); ctx.arc(s / 2, s / 2, s * r, 0, 7); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(s / 2, 0); ctx.lineTo(s / 2, s); ctx.moveTo(0, s / 2); ctx.lineTo(s, s / 2); ctx.stroke();
    ctx.fillStyle = '#e00000'; ctx.beginPath(); ctx.arc(s / 2, s / 2, s * 0.08, 0, 7); ctx.fill();
  }
  ctx.restore();
}
const lanes = () => (compare ? [30, 60, 120, hz].filter((f, i, a) => f <= hz + 1 && a.indexOf(f) === i) : [hz, hz / 2, hz / 4]);

function frame(t) {
  const dt = t - prev; prev = t;
  if (dt < 250) { stamps.push(t); if (!paused) clock += dt; } else stamps = [];
  if (stamps.length >= 90) {
    const r = estimateHz(stamps, 0); stamps = stamps.slice(-60);
    if (r) { if (Math.abs(r.hz - hz) > hz * 0.03) hz = Math.round(r.hz); $('real').textContent = `${num(r.hz)} FPS`; $('ppf').textContent = `${num(+$('speed').value / r.hz, 1)} px`; }
  }
  const { ctx, w, h, dpr } = fit(c), bg = $('bg').value, list = lanes(), lh = h / list.length;
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  const s = Math.round(Math.min(lh * 0.55, 130 * dpr)), kind = $('sprite')?.value ?? 'alvo';
  const width = kind === 'texto' ? s * 2.6 : kind === 'blocos' ? s * 2.7 : s;
  list.forEach((fps, i) => {
    const full = Math.abs(fps - hz) < 1;
    const tick = full ? clock : Math.floor((clock * fps) / 1000 + 1e-3) * (1000 / fps);
    const x = Math.round((tick / 1000) * $('speed').value * dpr) % Math.round(w + width) - width;
    sprite(ctx, kind, Math.round(x), Math.round(lh * i + (lh - s) / 2 + 8 * dpr), s, bg);
    ctx.fillStyle = dark(bg) ? '#fff' : '#000'; ctx.font = `700 ${15 * dpr}px "Chakra Petch",sans-serif`; ctx.textBaseline = 'top';
    ctx.fillText(`${num(fps)} FPS${full && compare ? ' (máximo da tela)' : ''}`, 14 * dpr, lh * i + 10 * dpr);
  });
  requestAnimationFrame(frame);
}
const label = () => { $('pause').textContent = paused ? 'Continuar' : 'Pausar'; };
$('pause').addEventListener('click', () => { paused = !paused; label(); });
label(); fullscreen(c.parentElement, $('full')); requestAnimationFrame(frame);
