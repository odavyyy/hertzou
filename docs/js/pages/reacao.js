import { $, num, store, best, saveResult } from '../lib/ui.js';
import { mean } from '../lib/calc.js';
const a = $('area'); let state = 'idle', timer, shown = 0, tries = [];
const set = (s, msg, sub) => { state = s; a.className = `stage center clicker react ${s}`; $('msg').textContent = msg; $('sub').textContent = sub; };
const rec = () => { const b = store.get('reacao'); $('best').textContent = b === null ? '--' : `${num(b)} ms`; };
function arm() {
  if (tries.length === 5) { tries = []; $('tries').replaceChildren(); $('avg').textContent = '--'; }
  set('wait', 'Espere o verde', 'Clicar antes não vale');
  timer = setTimeout(() => requestAnimationFrame((t) => { set('go', 'Clique!', ''); shown = t; }), 1400 + Math.random() * 2600);
}
function hit(t) {
  if (state === 'wait') { clearTimeout(timer); return set('early', 'Cedo demais', 'Clique para tentar de novo'); }
  if (state !== 'go') return arm();
  const ms = Math.max(0, t - shown); tries.push(ms);
  const li = document.createElement('li'); li.textContent = `${num(ms)} ms`; $('tries').append(li);
  $('last').textContent = `${num(ms)} ms`; $('avg').textContent = `${num(mean(tries))} ms`;
  if (tries.length < 5) return set('hit', `${num(ms)} ms`, `Tentativa ${tries.length} de 5. Clique para a próxima`);
  const m = mean(tries), b = best('reacao', m, true); rec(); saveResult('reacao', `${num(b)} ms`);
  set('hit', `Média: ${num(m)} ms`, 'Clique para fazer outras cinco');
}
a.addEventListener('pointerdown', (e) => hit(e.timeStamp));
a.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); hit(e.timeStamp); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && (state === 'wait' || state === 'go')) { clearTimeout(timer); set('idle', 'Pausado', 'Clique para continuar'); } });
rec();
