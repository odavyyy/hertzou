import { $, num, saveResult } from '../lib/ui.js';
import { median, cameraLag } from '../lib/calc.js';
let lags = [], timer;
$('area').addEventListener('pointerdown', (e) => {
  const at = e.timeStamp;
  if (lags.length >= 20) lags = [];
  $('area').classList.add('on'); clearTimeout(timer); timer = setTimeout(() => $('area').classList.remove('on'), 250);
  // O segundo quadro marca o fim da espera: o branco já foi entregue à tela.
  requestAnimationFrame(() => requestAnimationFrame((t) => {
    lags.push(Math.max(0, t - at)); $('n').textContent = `${lags.length} de 20`; $('lag').textContent = `${num(median(lags), 1)} ms`;
    if (lags.length === 20) saveResult('input-lag', `${num(median(lags), 1)} ms no navegador`);
  }));
});
const calc = () => { const f = +$('fps').value, n = +$('fr').value; $('total').textContent = f > 0 && n >= 0 ? num(cameraLag(n, f)) : '--'; if (f > 0 && n > 0) return cameraLag(n, f); };
['fps', 'fr'].forEach((k) => $(k).addEventListener('input', () => { const v = calc(); if (v) saveResult('input-lag', `${num(v)} ms (câmera)`); }));
calc();
