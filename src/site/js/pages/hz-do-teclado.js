import { $, num, say, saveResult } from '../lib/ui.js';
import { keyboardFloorHz } from '../lib/calc.js';
let stamps = [];
function on(e) {
  if (e.repeat || !e.code || ((e.key === ' ' || e.key === 'Enter' || e.key === 'Tab') && e.target.closest?.('button,a'))) return;
  if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) e.preventDefault();
  stamps.push(e.timeStamp);
  const r = keyboardFloorHz(stamps);
  $('samples').textContent = r.samples; $('bar').value = r.samples;
  if (!r.ready) return say('Continue. Quanto mais teclas juntas, melhor.');
  $('hz').textContent = num(r.hz); $('ms').textContent = `${num(r.ms, 1)} ms`;
  if (r.samples < 150) return say('Já tem uma prévia. Continue para firmar o número.');
  say(r.hz >= 450 ? 'Teclado rápido. Provavelmente roda a 1000 Hz ou perto disso.' : r.hz >= 180 ? 'Pelo menos 250 Hz, bom para jogar.' : 'Parece um teclado de 125 Hz, o padrão de escritório.', 'ok');
  saveResult('hz-do-teclado', `${num(r.hz)} Hz ou mais (estimativa)`);
}
addEventListener('keydown', on); addEventListener('keyup', on);
$('again').addEventListener('click', () => { stamps = []; $('hz').textContent = '--'; $('ms').textContent = '--'; $('samples').textContent = '0'; $('bar').value = 0; say('Esprema várias letras juntas para começar.'); $('again').blur(); });
