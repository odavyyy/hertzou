import { $, num, say, saveResult } from '../lib/ui.js';
let ctx, osc, gain, pan, mode = null, raf, timer, hz = 440;
const freqOf = (v) => 20 * 1000 ** (v / 1000);
const posOf = (f) => (Math.log(f / 20) / Math.log(1000)) * 1000;
const level = () => ($('vol').value / 100) ** 2 * 0.5;
const show = (f) => { hz = f; $('hz').textContent = num(f); $('freq').setAttribute('aria-valuetext', `${num(f)} Hz`); };
function stop(text = 'Parado.') {
  cancelAnimationFrame(raf); clearTimeout(timer);
  if (osc) { const o = osc; gain.gain.cancelScheduledValues(ctx.currentTime); gain.gain.setTargetAtTime(0, ctx.currentTime, 0.02); o.stop(ctx.currentTime + 0.15); osc = null; }
  mode = null; $('tone').textContent = 'Tocar som'; $('sweep').textContent = 'Varrer do grave ao agudo'; say(text);
}
function play(f, side, m) {
  stop(); ctx ??= new AudioContext(); ctx.resume();
  osc = ctx.createOscillator(); gain = ctx.createGain(); pan = ctx.createStereoPanner();
  osc.frequency.value = f; pan.pan.value = side; gain.gain.value = 0; gain.gain.setTargetAtTime(level(), ctx.currentTime, 0.03);
  osc.connect(gain).connect(pan).connect(ctx.destination); osc.start(); mode = m;
  saveResult('fone', 'Teste feito');
}
document.querySelectorAll('[data-pan]').forEach((b) => b.addEventListener('click', () => { play(440, +b.dataset.pan, 'side'); say(`Tocando: ${b.textContent.toLowerCase()}.`, 'ok'); timer = setTimeout(stop, 1200); }));
$('tone').addEventListener('click', () => { if (mode === 'tone') return stop(); play(hz, 0, 'tone'); $('tone').textContent = 'Parar'; say('Tocando. Mova a barra para mudar a frequência.', 'ok'); });
$('sweep').addEventListener('click', () => {
  if (mode === 'sweep') return stop();
  play(20, 0, 'sweep'); $('sweep').textContent = 'Parar'; say('Subindo de 20 a 20.000 Hz em 20 segundos.', 'ok');
  const t0 = ctx.currentTime, mine = osc;
  osc.frequency.setValueAtTime(20, t0); osc.frequency.exponentialRampToValueAtTime(20000, t0 + 20);
  (function loop() { if (osc !== mine) return; const p = (ctx.currentTime - t0) / 20; if (p >= 1) return stop('Varredura completa.'); $('freq').value = p * 1000; show(freqOf(p * 1000)); raf = requestAnimationFrame(loop); })();
});
$('freq').addEventListener('input', () => { if (mode === 'sweep') stop(); show(freqOf($('freq').value)); if (mode === 'tone') osc.frequency.setTargetAtTime(hz, ctx.currentTime, 0.01); });
$('vol').addEventListener('input', () => { if (osc) gain.gain.setTargetAtTime(level(), ctx.currentTime, 0.02); });
addEventListener('pagehide', () => stop());
$('freq').value = posOf(440); show(440);
