import { $, num, say, saveResult } from '../lib/ui.js';
import { ChatterDetector } from '../lib/calc.js';

const area = $('area'), names = ['esquerdo', 'do meio', 'direito', 'lateral de voltar', 'lateral de avançar'];
let chatter, n;
const zone = (b) => area.querySelector(`[data-b="${b}"]`);
const bump = (k) => { n[k] = (n[k] ?? 0) + 1; $(k).textContent = num(n[k]); };
function reset() {
  chatter = new ChatterDetector(); n = {};
  ['b0', 'b1', 'b2', 'b3', 'b4', 'up', 'down'].forEach((k) => { $(k).textContent = '0'; });
  area.querySelectorAll('[data-b]').forEach((z) => z.classList.remove('seen', 'on'));
  say('Nenhum clique duplo suspeito.');
}
// mousedown dispara para cada botão, inclusive com outro já apertado; pointerdown não.
area.addEventListener('mousedown', (e) => {
  e.preventDefault(); area.focus({ preventScroll: true });
  zone(e.button)?.classList.add('seen', 'on'); bump(`b${e.button}`);
  const gap = chatter.down(e.button, e.timeStamp);
  if (gap !== null) say(`Clique duplo suspeito no botão ${names[e.button]}: ${num(gap)} ms entre os dois. Total: ${chatter.count}.`, 'bad');
  saveResult('botoes-do-mouse', chatter.count ? `${chatter.count} ${chatter.count > 1 ? 'cliques duplos' : 'clique duplo'}` : 'Sem clique duplo');
});
addEventListener('mouseup', (e) => { zone(e.button)?.classList.remove('on'); if (area.contains(e.target) && e.button > 2) e.preventDefault(); });
['contextmenu', 'auxclick', 'dragstart'].forEach((k) => area.addEventListener(k, (e) => e.preventDefault()));
area.addEventListener('wheel', (e) => { e.preventDefault(); if (e.deltaY) bump(e.deltaY < 0 ? 'up' : 'down'); }, { passive: false });
addEventListener('blur', () => area.querySelectorAll('.on').forEach((z) => z.classList.remove('on')));
$('again').addEventListener('click', reset); reset();
