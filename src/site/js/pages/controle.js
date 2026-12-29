import { $, num, say, saveResult, store } from '../lib/ui.js';
import { driftVerdict } from '../lib/calc.js';
const xbox = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L3', 'R3', 'Cima', 'Baixo', 'Esquerda', 'Direita', 'Guia'];
const sony = ['X', 'Círculo', 'Quadrado', 'Triângulo', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'L3', 'R3', 'Cima', 'Baixo', 'Esquerda', 'Direita', 'PS', 'Touchpad'];
let id = null, rest = null, items = [];
const find = () => [...(navigator.getGamepads?.() ?? [])].find((g) => g?.connected);
const clean = (s) => s.replace(/\s*\((?:STANDARD GAMEPAD\s*)?(?:Vendor|STANDARD).*$/i, '').replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i, '').trim() || 'Controle';
function connect(g) {
  id = g.id; const name = clean(g.id), names = /054c|playstation|dualsense|dualshock|wireless controller/i.test(g.id) ? sony : xbox;
  items = g.buttons.map((_, i) => { const li = document.createElement('li'); li.textContent = (g.mapping === 'standard' && names[i]) || `Botão ${i + 1}`; return li; });
  $('btns').replaceChildren(...items); $('pad').hidden = false;
  say(`Conectado: ${name}`, 'ok'); store.set('controle', name);
}
function stick(n, x, y) {
  const c = $(`s${n}`).getContext('2d'), r = 88;
  c.clearRect(0, 0, 200, 200); c.strokeStyle = '#4F838D'; c.lineWidth = 2;
  c.beginPath(); c.arc(100, 100, r, 0, 7); c.moveTo(12, 100); c.lineTo(188, 100); c.moveTo(100, 12); c.lineTo(100, 188); c.stroke();
  c.fillStyle = '#5CF2B4'; c.beginPath(); c.arc(100 + x * r, 100 + y * r, 9, 0, 7); c.fill();
  $(`v${n}`).textContent = `${num(x, 2)} / ${num(y, 2)}`;
}
function loop(t) {
  const g = find();
  if (!g && id) { id = null; rest = null; $('pad').hidden = true; say('Controle desconectado. Conecte e aperte um botão.', 'warn'); }
  if (g) {
    if (g.id !== id) connect(g);
    g.buttons.forEach((b, i) => { items[i]?.style.setProperty('--v', b.value); items[i]?.classList.toggle('on', b.pressed); if (b.pressed) items[i]?.classList.add('seen'); });
    const a = g.axes; stick(0, a[0] ?? 0, a[1] ?? 0); stick(1, a[2] ?? 0, a[3] ?? 0);
    if (rest) {
      rest.l = Math.max(rest.l, Math.hypot(a[0] ?? 0, a[1] ?? 0)); rest.r = Math.max(rest.r, Math.hypot(a[2] ?? 0, a[3] ?? 0));
      if (t > rest.end) {
        const l = driftVerdict(rest.l), r = driftVerdict(rest.r), worst = rest.l > rest.r ? l : r;
        say(`Esquerdo: ${l.text} (${num(rest.l * 100, 1)}%). Direito: ${r.text} (${num(rest.r * 100, 1)}%).`, worst.level, 'verdict');
        saveResult('controle', worst.level === 'ok' ? 'Sem drift' : worst.level === 'warn' ? 'Folga leve' : 'Com drift'); rest = null;
      }
    }
  }
  requestAnimationFrame(loop);
}
$('drift').addEventListener('click', () => { const g = find(); if (!g) return say('Conecte o controle primeiro.', 'warn', 'verdict'); if (g.mapping !== 'standard') return say('Este controle usa um padrão próprio, então não dá para medir o drift com segurança. Olhe se os pontos ficam no centro.', 'warn', 'verdict'); rest = { l: 0, r: 0, end: performance.now() + 3000 }; say('Medindo. Não encoste no controle.', '', 'verdict'); });
$('vib').addEventListener('click', async () => {
  const g = find();
  if (!g) return say('Conecte o controle primeiro.', 'warn', 'verdict');
  if (!g.vibrationActuator?.playEffect) return say('Este navegador ou controle não permite testar a vibração.', 'warn', 'verdict');
  try { await g.vibrationActuator.playEffect('dual-rumble', { duration: 900, strongMagnitude: 1, weakMagnitude: 0.6 }); say('Vibração enviada. Se não sentiu nada, veja a bateria e tente por cabo.', '', 'verdict'); } catch { say('O controle recusou a vibração.', 'warn', 'verdict'); }
});
requestAnimationFrame(loop);
