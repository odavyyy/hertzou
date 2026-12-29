import { $, say, store } from '../lib/ui.js';
import { detect } from '../lib/setup.js';
import { decodeText, parseDxdiag } from '../lib/dxdiag.js';

const FIELDS = [['cpu', 'Processador'], ['gpu', 'Placa de vídeo'], ['ram', 'Memória RAM'], ['board', 'Placa-mãe'], ['monitor', 'Monitor'], ['os', 'Sistema'], ['mouse', 'Mouse', 1], ['teclado', 'Teclado', 1], ['fone', 'Fone ou caixa', 1], ['mic', 'Microfone'], ['controle', 'Controle'], ['nick', 'Seu nick']];
const TESTS = { 'hz-do-monitor': 'Monitor', 'hz-do-mouse': 'Mouse', 'botoes-do-mouse': 'Botões do mouse', 'dpi-do-mouse': 'DPI', 'cliques-por-segundo': 'Cliques', teclado: 'Anti-ghosting', 'hz-do-teclado': 'Hz do teclado', microfone: 'Microfone', controle: 'Controle', reacao: 'Reação', mira: 'Mira', 'input-lag': 'Input lag' };
const NOTE = { auto: 'Detectado pelo navegador', cpu: 'O navegador só vê os threads. Use o dxdiag ou digite.', ram: 'Valor aproximado do navegador', dx: 'Lido do dxdiag', usb: 'Lido do USB', me: 'Você digitou', '': 'Não detectado. Digite se quiser.' };
// spec[campo] = { v: valor, s: origem }. O que a pessoa digitou nunca é trocado sozinho.
let spec = store.get('setup', {});
const results = store.get('resultados', {});
const RANK = { me: 3, usb: 3, dx: 2, auto: 1 };

$('form').append(...FIELDS.map(([k, label, usb]) => {
  const f = document.createElement('div'); f.className = 'f';
  const l = document.createElement('label'); l.htmlFor = `f-${k}`; l.textContent = label;
  const row = document.createElement('div'); row.className = 'in';
  const i = document.createElement('input'); i.id = `f-${k}`; i.maxLength = 120; i.setAttribute('aria-describedby', `n-${k}`);
  i.addEventListener('input', () => { spec[k] = { v: i.value, s: 'me' }; commit(k); });
  row.append(i);
  if (usb && navigator.hid) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Achar no USB'; b.setAttribute('aria-label', `Achar ${label.toLowerCase()} no USB`);
    b.addEventListener('click', async () => {
      try {
        const [d] = await navigator.hid.requestDevice({ filters: [] });
        if (d?.productName) { spec[k] = { v: d.productName, s: 'usb' }; fill(); } else $(`n-${k}`).textContent = 'Nada escolhido. Digite o modelo se ele não aparecer na lista.';
        await d?.forget?.();
      } catch { $(`n-${k}`).textContent = 'O navegador não abriu a lista. Digite o modelo.'; }
    });
    row.append(b);
  }
  const n = document.createElement('small'); n.id = `n-${k}`;
  f.append(l, row, n); return f;
}));
$('form').addEventListener('submit', (e) => e.preventDefault());

function commit(k) { $(`n-${k}`).textContent = note(k); store.set('setup', spec); draw(); }
const note = (k) => { const s = spec[k]?.v ? spec[k].s : ''; return s === 'auto' && NOTE[k] ? NOTE[k] : NOTE[s]; };
function fill() { for (const [k] of FIELDS) { $(`f-${k}`).value = spec[k]?.v ?? ''; $(`n-${k}`).textContent = note(k); } store.set('setup', spec); draw(); }
function merge(values, source) {
  for (const [k, v] of Object.entries(values)) {
    const now = spec[k];
    // Campo apagado pela pessoa continua vazio, a menos que ela mesma importe um dxdiag.
    const free = !now || (now.v ? RANK[now.s] <= RANK[source] : now.s !== 'me' || source === 'dx');
    if (v && free) spec[k] = { v, s: source };
  }
  fill();
}
const rows = () => FIELDS.filter(([k]) => k !== 'nick' && spec[k]?.v?.trim()).map(([k, l]) => [l, spec[k].v.trim()]);
const tests = () => Object.entries(TESTS).filter(([k]) => results[k]).map(([k, l]) => [l, results[k]]);

$('none').hidden = tests().length > 0;
$('res').append(...tests().map(([l, v]) => { const d = document.createElement('div'), t = document.createElement('dt'), x = document.createElement('dd'); t.textContent = l; x.textContent = v; d.append(t, x); return d; }));

function draw() {
  const c = $('card'), g = c.getContext('2d'), F = '"Chakra Petch",sans-serif', a = rows(), b = tests();
  const lines = Math.ceil(b.length / 3), H = 300 + a.length * 66 + (b.length ? 90 + lines * 92 : 0) + 60;
  c.width = 1200; c.height = Math.max(700, H);
  g.fillStyle = '#0C2C33'; g.fillRect(0, 0, 1200, c.height);
  g.strokeStyle = '#5CF2B4'; g.lineWidth = 9; g.stroke(new Path2D('M72 122V66H104V122H130V66H150V122H168V66'));
  g.textBaseline = 'alphabetic';
  const cut = (t, w) => { if (g.measureText(t).width <= w) return t; while (t && g.measureText(`${t}…`).width > w) t = t.slice(0, -1); return `${t}…`; };
  g.fillStyle = '#E6FFF5'; g.font = `700 64px ${F}`; g.fillText('hertzou', 196, 119);
  g.font = `700 44px ${F}`; g.fillText(cut(spec.nick?.v ? `Setup de ${spec.nick.v}` : 'Meu setup', 1060), 70, 212);
  let y = 290;
  for (const [l, v] of a) { g.fillStyle = '#A9CFC9'; g.font = `400 28px ${F}`; g.fillText(l, 70, y); g.fillStyle = '#E6FFF5'; g.font = `700 30px ${F}`; g.fillText(cut(v, 750), 380, y); y += 66; }
  if (b.length) {
    g.fillStyle = '#5CF2B4'; g.fillRect(0, y - 10, 1200, c.height - y + 10); y += 60;
    b.forEach(([l, v], i) => { const x = 70 + (i % 3) * 365, yy = y + Math.floor(i / 3) * 92; g.fillStyle = '#0C2C33'; g.font = `400 25px ${F}`; g.fillText(l, x, yy); g.font = `700 30px ${F}`; g.fillText(cut(v, 340), x, yy + 36); });
    y += lines * 92;
  }
  g.fillStyle = b.length ? '#0C2C33' : '#A9CFC9'; g.font = `400 24px ${F}`; g.fillText('odavyyy.github.io/hertzou', 70, c.height - 32);
}
const text = () => [spec.nick?.v ? `Setup de ${spec.nick.v}` : 'Meu setup', ...rows().map(([l, v]) => `${l}: ${v}`), ...(tests().length ? ['', 'Testes:', ...tests().map(([l, v]) => `${l}: ${v}`)] : []), '', 'Feito no Hertzou: https://odavyyy.github.io/hertzou/'].join('\n');
const blob = () => new Promise((r) => $('card').toBlob(r, 'image/png'));

$('dx').addEventListener('change', async () => {
  const f = $('dx').files[0]; if (!f) return;
  if (f.size > 20e6) return say('Arquivo grande demais. Escolha o DxDiag.txt.', 'bad');
  let r = null;
  try { r = parseDxdiag(decodeText(await f.arrayBuffer())); } catch { /* tratado abaixo */ }
  $('dx').value = '';
  if (!r) return say('Esse arquivo não parece ser do dxdiag. Salve de novo e escolha o DxDiag.txt.', 'bad');
  merge(r, 'dx'); say('Pronto. Confira os campos abaixo.', 'ok');
});
$('png').addEventListener('click', async () => { const a = document.createElement('a'); a.href = URL.createObjectURL(await blob()); a.download = 'meu-setup-hertzou.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); say('Imagem baixada.', 'ok', 'done'); });
$('copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(text()); say('Texto copiado.', 'ok', 'done'); } catch { say('O navegador não deixou copiar.', 'bad', 'done'); } });
try { $('share').hidden = !navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] }); } catch { /* sem compartilhamento */ }
$('share').addEventListener('click', async () => { try { await navigator.share({ files: [new File([await blob()], 'meu-setup-hertzou.png', { type: 'image/png' })] }); } catch { /* a pessoa cancelou */ } });
let sure = 0;
$('wipe').addEventListener('click', () => {
  if (Date.now() - sure > 5000) { sure = Date.now(); return say('Isso apaga o relatório, os resultados e os recordes. Clique de novo para confirmar.', 'warn', 'done'); }
  store.clear(); location.reload();
});
fill();
document.fonts.load('700 30px "Chakra Petch"').then(() => document.fonts.load('400 30px "Chakra Petch"')).then(draw);
detect().then((d) => merge(d, 'auto'));
