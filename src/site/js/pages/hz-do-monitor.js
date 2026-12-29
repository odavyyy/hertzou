import { $, num, say, saveResult, store } from '../lib/ui.js';
import { measureHz } from '../lib/hz.js';
import { nearestMonitorHz } from '../lib/calc.js';

let run, last;
$('claimed').value = store.get('anunciado', '');
function verdict() {
  if (!last) return;
  const claimed = +$('claimed').value, hz = nearestMonitorHz(last.hz) ?? Math.round(last.hz);
  if (claimed && last.hz < claimed * 0.97) say(`Está abaixo dos ${claimed} Hz do seu monitor. Veja abaixo como arrumar.`, 'warn');
  else if (claimed) say(`Certo. Seu monitor de ${claimed} Hz está entregando a taxa dele.`, 'ok');
  else say(nearestMonitorHz(last.hz) ? `Taxa padrão de ${hz} Hz.` : 'Taxa fora do padrão. Feche outros programas e meça de novo.', nearestMonitorHz(last.hz) ? 'ok' : 'warn');
}
async function start() {
  run?.stop(); last = null;
  say('Medindo. Não troque de aba.');
  const mine = run = measureHz(4000, (p, r) => { $('bar').value = p; if (r) $('hz').textContent = num(r.hz); });
  const r = await mine.promise;
  if (mine !== run) return;
  $('bar').value = 1;
  if (!r) return say('Não deu para medir. Tente de novo.', 'bad');
  last = r;
  $('hz').textContent = num(r.hz, 1); $('ms').textContent = `${num(r.ms, 2)} ms`;
  $('frames').textContent = num(r.frames); $('lost').textContent = num(r.lost);
  saveResult('hz-do-monitor', `${num(nearestMonitorHz(r.hz) ?? r.hz)} Hz`);
  verdict();
}
$('again').addEventListener('click', start);
$('claimed').addEventListener('change', () => { store.set('anunciado', $('claimed').value); verdict(); });
start();
