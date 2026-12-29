import { $, num, say, saveResult, store } from '../lib/ui.js';
const K = (s) => s.trim().split(/\s+/).map((x) => { const [code, label, w] = x.split('|'); return [code, (label ?? '').replace(/_/g, ' '), +(w || 1)]; });
const letters = (s) => [...s].map((l) => [`Key${l}`, l, 1]);
const digits = [...'1234567890'].map((d) => [`Digit${d}`, d, 1]);
const G = (w) => ['', '', w];
const nav = [K('PrintScreen|PrtSc ScrollLock|Scroll Pause|Pause'), K('Insert|Ins Home|Home PageUp|PgUp'), K('Delete|Del End|End PageDown|PgDn'), [G(3)], [G(1), ...K('ArrowUp|↑'), G(1)], K('ArrowLeft|← ArrowDown|↓ ArrowRight|→')];
const pad = (br) => [[G(4)], K('NumLock|Num NumpadDivide|/ NumpadMultiply|* NumpadSubtract|-'), K(`Numpad7|7 Numpad8|8 Numpad9|9 NumpadAdd|+`),
  K(`Numpad4|4 Numpad5|5 Numpad6|6 ${br ? 'NumpadComma|.' : ''}`), K('Numpad1|1 Numpad2|2 Numpad3|3 NumpadEnter|Enter'), K('Numpad0|0|2 NumpadDecimal|,')];
const main = (br) => [
  [...K('Escape|Esc'), G(1), ...K('F1|F1 F2|F2 F3|F3 F4|F4'), G(0.5), ...K('F5|F5 F6|F6 F7|F7 F8|F8'), G(0.5), ...K('F9|F9 F10|F10 F11|F11 F12|F12')],
  [['Backquote', br ? "'" : '`', 1], ...digits, ...K('Minus|- Equal|= Backspace|Backspace|2')],
  [...K('Tab|Tab|1.5'), ...letters('QWERTYUIOP'), ['BracketLeft', br ? '´' : '[', 1], ['BracketRight', br ? '[' : ']', 1], ...(br ? [G(1.5)] : K('Backslash|\\|1.5'))],
  [...K('CapsLock|Caps|1.75'), ...letters('ASDFGHJKL'), ['Semicolon', br ? 'Ç' : ';', 1], ['Quote', br ? '~' : "'", 1], ...(br ? K('Backslash|] Enter|Enter|1.25') : K('Enter|Enter|2.25'))],
  [['ShiftLeft', 'Shift', br ? 1.25 : 2.25], ...(br ? K('IntlBackslash|\\') : []), ...letters('ZXCVBNM'), ...K('Comma|, Period|.'), ['Slash', br ? ';' : '/', 1], ...(br ? K('IntlRo|/') : []), ['ShiftRight', 'Shift', br ? 1.75 : 2.75]],
  K('ControlLeft|Ctrl|1.25 MetaLeft|Win|1.25 AltLeft|Alt|1.25 Space|Espaço|6.25 AltRight|AltGr|1.25 MetaRight|Win|1.25 ContextMenu|Menu|1.25 ControlRight|Ctrl|1.25'),
];
let keys = {}, seen = new Set(), held = new Set(), max = 0, ctrlAt = -1;
function build() {
  const br = $('layout').value === 'abnt2', m = main(br), p = pad(br);
  keys = {};
  $('kb').replaceChildren(...m.map((row, i) => {
    const r = document.createElement('div'); r.className = 'r';
    for (const [code, label, w] of [...row, G(0.25), ...nav[i], G(0.25), ...p[i]]) {
      const b = document.createElement('b'); b.style.setProperty('--w', w); b.textContent = label;
      if (code) { keys[code] = b; if (seen.has(code)) b.classList.add('seen'); } else b.className = 'gap';
      r.append(b);
    }
    return r;
  }));
  stats();
}
function stats() {
  const all = Object.keys(keys);
  $('now').textContent = held.size; $('max').textContent = max; $('done').textContent = `${all.filter((k) => seen.has(k)).length} de ${all.length}`;
}
const release = (code) => { held.delete(code); keys[code]?.classList.remove('on'); };
const onControl = (e) => (e.key === ' ' || e.key === 'Enter' || e.key.startsWith('Arrow')) && e.target.closest?.('button,select,a');
addEventListener('keydown', (e) => {
  if (!e.code || onControl(e)) return;
  // Com o foco na página, Tab é testado. Shift+Tab, F11, F12 e atalhos seguem livres, para ninguém ficar preso.
  const leaves = e.code === 'Tab' && (e.shiftKey || document.activeElement !== document.body);
  if (!leaves && !['F11', 'F12'].includes(e.code) && !((e.ctrlKey || e.metaKey) && !e.getModifierState('AltGraph') && e.key.length === 1)) e.preventDefault();
  if (e.repeat) return;
  // No Windows, AltGr também manda um Ctrl esquerdo que ninguém apertou.
  if (e.code === 'ControlLeft') ctrlAt = e.timeStamp;
  if (e.code === 'AltRight' && held.has('ControlLeft') && e.timeStamp - ctrlAt < 5) release('ControlLeft');
  held.add(e.code); seen.add(e.code); max = Math.max(max, held.size);
  keys[e.code]?.classList.add('seen', 'on');
  $('last').textContent = keys[e.code]?.textContent || e.code;
  stats(); saveResult('teclado', `${max} ${max > 1 ? "teclas juntas" : "tecla"}`);
});
addEventListener('keyup', (e) => {
  // PrintScreen só avisa quando solta.
  if (e.code === 'PrintScreen') { seen.add(e.code); keys[e.code]?.classList.add('seen'); }
  release(e.code); stats();
});
addEventListener('blur', () => { [...held].forEach(release); stats(); });
$('layout').value = store.get('layout', 'abnt2');
$('layout').addEventListener('change', () => { store.set('layout', $('layout').value); build(); $('layout').blur(); });
$('again').addEventListener('click', () => { seen.clear(); held.clear(); max = 0; $('last').textContent = '--'; build(); $('again').blur(); });
if (!navigator.keyboard?.lock || !document.documentElement.requestFullscreen) $('lock').hidden = true;
$('lock').addEventListener('click', async () => {
  $('lock').blur();
  if (document.fullscreenElement) return document.exitFullscreen();
  try { await document.documentElement.requestFullscreen(); await navigator.keyboard.lock(); say('Capturando tudo. Segure Esc para sair.', 'ok'); } catch { say('O navegador não deixou capturar todas as teclas.', 'warn'); }
});
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) { navigator.keyboard?.unlock?.(); say(''); } });
if (matchMedia('(pointer: coarse) and (hover: none)').matches) say('Conecte um teclado para fazer este teste.', 'warn');
build();
