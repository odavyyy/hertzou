import { $, num, say, saveResult } from '../lib/ui.js';
import { dpiFrom, mean } from '../lib/calc.js';
const box = $('start').parentElement;
let x = 0, y = 0, active = false, rawInput = true, runs = [];
if (!box.requestPointerLock) { $('start').disabled = true; say('Este teste precisa de um computador com mouse.', 'warn'); }
$('start').addEventListener('click', async () => {
  const cm = +$('cm').value;
  if (!(cm >= 2 && cm <= 50)) { $('cmerr').textContent = 'Use uma distância entre 2 e 50 cm.'; return $('cm').focus(); }
  $('cmerr').textContent = ''; x = y = 0;
  try { await box.requestPointerLock({ unadjustedMovement: true }); rawInput = true; }
  catch { rawInput = false; try { await box.requestPointerLock(); } catch { say('O navegador não liberou o mouse. Espere um segundo e tente de novo.', 'bad'); } }
});
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === box) { active = true; say('Mova em linha reta até o fim da marca e clique. Esc cancela.'); return; }
  if (active) { active = false; say('Medição cancelada.'); }
});
document.addEventListener('mousemove', (e) => { if (active) { x += e.movementX; y += e.movementY; $('counts').textContent = num(Math.hypot(x, y)); } });
document.addEventListener('mousedown', () => {
  if (!active) return;
  active = false; document.exitPointerLock();
  const counts = Math.hypot(x, y);
  if (counts < 50) return say('Quase não houve movimento. Tente de novo.', 'warn');
  runs.push(dpiFrom(counts, +$('cm').value));
  $('dpi').textContent = num(runs.at(-1)); $('avg').textContent = `${num(mean(runs))} DPI (${runs.length})`;
  say(runs.length < 3 ? 'Repita para melhorar a média.' : 'Média pronta.', 'ok'); saveResult('dpi-do-mouse', `Cerca de ${num(Math.round(mean(runs) / 10) * 10)} DPI`);
  if (!rawInput) { $('support').hidden = false; $('support').textContent = 'Este navegador aplica a velocidade e a aceleração do Windows, então o número pode errar bastante. Use Chrome ou Edge.'; }
});
$('cm').addEventListener('change', () => { runs = []; $('avg').textContent = '--'; });
