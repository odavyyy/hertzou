import { $, num, say, store, best, saveResult } from '../lib/ui.js';
const TOTAL = 30, area = $('area'), dot = $('target');
let hits = 0, shots = 0, start = 0, done = false;
const key = () => `mira-${$('size').value}`;
const rec = () => { const b = store.get(key()); $('best').textContent = b === null ? '--' : `${num(b)} ms`; };
function place(center) {
  const s = +$('size').value, w = area.clientWidth - s, h = area.clientHeight - s;
  dot.style.width = dot.style.height = `${s}px`;
  dot.style.left = `${center ? w / 2 : Math.random() * w}px`; dot.style.top = `${center ? h / 2 : Math.random() * h}px`;
}
function reset() { hits = shots = 0; done = false; dot.hidden = false; $('left').textContent = TOTAL; $('avg').textContent = $('acc').textContent = '--'; say('Clique no alvo do centro para começar.'); place(true); rec(); }
function shot(hit, t) {
  if (done || (!start && !hit)) return;
  if (!hits && !shots) { if (!hit) return; start = t; shots = 0; hits = 0; }
  shots++; if (hit) hits++;
  const left = TOTAL + 1 - hits;
  $('left').textContent = left; $('acc').textContent = `${num((hits / shots) * 100)}%`;
  if (hits > 1) $('avg').textContent = `${num((t - start) / (hits - 1))} ms`;
  if (hit && left > 0) { say(''); place(false); }
  if (left === 0) {
    done = true; dot.hidden = true; const avg = (t - start) / TOTAL, acc = (hits / shots) * 100;
    const b = best(key(), avg, true); rec(); saveResult('mira', `${num(b)} ms por alvo`);
    say(`${num(avg)} ms por alvo com ${num(acc)}% de precisão.`, 'ok'); start = 0;
  }
}
area.addEventListener('pointerdown', (e) => { e.preventDefault(); shot(e.target === dot, e.timeStamp); });
dot.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); shot(true, e.timeStamp); } });
$('again').addEventListener('click', reset); $('size').addEventListener('change', reset); addEventListener('resize', () => { if (!done) place(!hits); });
reset();
