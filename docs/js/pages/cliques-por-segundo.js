import { $, num, say, store, best, saveResult } from '../lib/ui.js';
let start = 0, clicks = 0, state = 'idle', total = 5;
const rec = () => { const b = store.get(`cps-${$('secs').value}`); $('best').textContent = b === null ? '--' : `${num(b, 1)} CPS`; };
function hit(t) {
  if (state === 'done') return;
  if (state === 'idle') { state = 'run'; start = t; clicks = 0; total = +$('secs').value; $('secs').disabled = true; $('call').textContent = 'Clica, clica, clica'; say(''); requestAnimationFrame(loop); }
  if (t - start < total * 1000) { clicks++; $('clicks').textContent = clicks; }
}
function loop(t) {
  const s = Math.max(0, (t - start) / 1000);
  if (s < total) { $('left').textContent = `${num(total - s, 1)} s`; $('cps').textContent = num(clicks / Math.max(s, 1), 1); return requestAnimationFrame(loop); }
  const cps = clicks / total;
  state = 'done'; $('cps').textContent = num(cps, 1); $('left').textContent = '0 s'; $('call').textContent = 'Acabou';
  const b = best(`cps-${total}`, cps); rec(); saveResult('cliques-por-segundo', `${num(b, 1)} CPS`);
  say(`${clicks} cliques em ${total} segundos.`, 'ok');
  setTimeout(() => { state = 'idle'; $('secs').disabled = false; $('call').textContent = 'Clique aqui para tentar de novo'; }, 1500);
}
$('area').addEventListener('pointerdown', (e) => hit(e.timeStamp));
$('area').addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); hit(e.timeStamp); } });
$('area').addEventListener('contextmenu', (e) => e.preventDefault());
$('secs').addEventListener('change', rec); rec();
