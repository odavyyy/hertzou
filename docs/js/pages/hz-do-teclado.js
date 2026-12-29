import { $, num, say, saveResult } from '../lib/ui.js';
import { keyboardHz } from '../lib/calc.js';
let stamps = [];
function on(e) {
  if (e.repeat || !e.code || ((e.key === ' ' || e.key === 'Enter' || e.key === 'Tab') && e.target.closest?.('button,a'))) return;
  if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) e.preventDefault();
  stamps.push(e.timeStamp);
  const r = keyboardHz(stamps);
  $('samples').textContent = r.samples; $('bar').value = r.samples;
  if (!r.ready) return say('Continue. Quanto mais teclas juntas, melhor.');
  $('hz').textContent = num(r.hz); $('ms').textContent = `${num(r.ms, 1)} ms`;
  if (r.samples < 150) return say('Já tem uma prévia. Continue para firmar o número.');
  say(r.hz >= 1000 ? 'Parece um teclado de 1000 Hz ou mais.' : r.hz > 125 ? `Parece um teclado de ${num(r.hz)} Hz.` : 'Parece um teclado de 125 Hz, o padrão de escritório.', 'ok');
  saveResult('hz-do-teclado', `${num(r.hz)} Hz (estimativa)`);
}
addEventListener('keydown', on); addEventListener('keyup', on);
$('again').addEventListener('click', () => { stamps = []; $('hz').textContent = '--'; $('ms').textContent = '--'; $('samples').textContent = '0'; $('bar').value = 0; say('Esprema várias letras juntas para começar.'); $('again').blur(); });
