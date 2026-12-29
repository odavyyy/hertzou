import { $, num, say, store } from '../lib/ui.js';
import { detect } from '../lib/setup.js';
import { decodeText, parseDxdiag } from '../lib/dxdiag.js';
import { gradePc, hzScore, readHz, why } from '../lib/nota.js';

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

const PART = { gpu: ['placa de vídeo'], cpu: ['processador'], ram: ['memória RAM'] };
const NAMES = { gpu: 'Placa de vídeo', cpu: 'Processador', ram: 'Memória RAM', monitor: 'Monitor', mouse: 'Mouse', teclado: 'Teclado' };
let gear = {};
function gradeGear() {
  const hz = { monitor: readHz(results['hz-do-monitor']) ?? readHz(spec.monitor?.v), mouse: readHz(results['hz-do-mouse']), teclado: readHz(results['hz-do-teclado']) };
  gear = Object.fromEntries(Object.entries(hz).map(([k, v]) => [k, { hz: v, score: hzScore(k, v) }]));
}
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
function explain() {
  const list = [
    ...Object.keys(PART).filter((k) => grade?.parts[k] != null).map((k) => ({ k, score: grade.parts[k], text: why(k, grade.raw[k], grade.parts[k], tables) })),
    ...Object.keys(gear).filter((k) => gear[k].score !== null).map((k) => ({ k, score: gear[k].score, text: why(k, gear[k].hz, gear[k].score) })),
  ].sort((a, b) => a.score - b.score);
  const block = (title, items) => {
    if (!items.length) return [];
    const ul = el('ul');
    ul.append(...items.map((x) => { const li = el('li'), d = el('div'); d.append(el('strong', NAMES[x.k]), el('p', x.text)); li.append(el('b', num(x.score, 1), x.score < 5.5 ? 'low' : x.score < 7 ? 'mid' : ''), d); return li; }));
    return [el('h3', title), ul];
  };
  const todo = Object.keys(gear).filter((k) => gear[k].score === null);
  const out = [...block('O que está pesando', list.filter((x) => x.score < 7)), ...block('O que está bom', list.filter((x) => x.score >= 7))];
  if (todo.length) {
    const p = el('p', 'Falta testar: ', 'todo');
    todo.forEach((k, i) => { const a = el('a', NAMES[k].toLowerCase()); a.href = `../hz-do-${k}/`; if (i) p.append(' e '); p.append(a); });
    out.push(p);
  }
  $('why').replaceChildren(...out);
}
let tables = null, failed = false, grade = null;
function rate() {
  gradeGear();
  if (!tables) explain();
  if (failed) { $('glabel').textContent = 'A tabela de desempenho não carregou. Recarregue a página.'; return; }
  if (!tables) return;
  grade = gradePc(tables, { cpu: spec.cpu?.v, gpu: spec.gpu?.v, ram: spec.ram?.v });
  explain();
  $('total').textContent = grade.total === null ? '--' : num(grade.total, 1);
  const missing = Object.keys(PART).filter((k) => grade.parts[k] === null).map((k) => PART[k][0]);
  $('glabel').textContent = grade.total !== null
    ? `${grade.label}. ${grade.parts[grade.weakest] < 8 ? `O que mais segura a nota é ${grade.weakest === 'cpu' ? 'o' : 'a'} ${PART[grade.weakest][0]}.` : 'Nenhuma peça fica para trás.'}`
    : `Não reconheci: ${missing.join(', ')}. Escolha o arquivo do dxdiag ou digite o modelo, como ${missing[0] === 'processador' ? 'Ryzen 5 5600' : missing[0] === 'memória RAM' ? '16 GB' : 'RTX 3060'}.`;
}
fetch('../desempenho.json').then((r) => (r.ok ? r.json() : Promise.reject())).then((t) => { tables = t; }, () => { failed = true; }).then(() => draw());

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
// Na imagem e no texto, os testes de Hz levam a nota junto.
const graded = () => Object.entries(TESTS).filter(([k]) => results[k]).map(([k, l]) => {
  const g = gear[k.replace('hz-do-', '')];
  return k.startsWith('hz-do-') && g?.score != null ? [k === 'hz-do-teclado' ? 'Teclado (estimativa)' : l, `${num(g.hz)} Hz, nota ${num(g.score, 1)}`] : [l, results[k]];
});

$('none').hidden = tests().length > 0;
$('res').append(...tests().map(([l, v]) => { const d = document.createElement('div'), t = document.createElement('dt'), x = document.createElement('dd'); t.textContent = l; x.textContent = v; d.append(t, x); return d; }));

function draw() {
  rate();
  const c = $('card'), g = c.getContext('2d'), F = '"Chakra Petch",sans-serif', a = rows(), b = graded();
  const lines = Math.ceil(b.length / 3), H = 300 + a.length * 66 + (b.length ? 90 + lines * 92 : 0) + 60;
  c.width = 1200; c.height = Math.max(700, H);
  g.fillStyle = '#0C2C33'; g.fillRect(0, 0, 1200, c.height);
  g.strokeStyle = '#5CF2B4'; g.lineWidth = 9; g.stroke(new Path2D('M72 122V66H104V122H130V66H150V122H168V66'));
  g.textBaseline = 'alphabetic';
  const cut = (t, w) => { if (g.measureText(t).width <= w) return t; while (t && g.measureText(`${t}…`).width > w) t = t.slice(0, -1); return `${t}…`; };
  g.fillStyle = '#E6FFF5'; g.font = `700 64px ${F}`; g.fillText('hertzou', 196, 119);
  g.font = `700 44px ${F}`; g.fillText(cut(spec.nick?.v ? `Setup de ${spec.nick.v}` : 'Meu setup', grade?.total != null ? 800 : 1060), 70, 212);
  if (grade?.total != null) {
    g.textAlign = 'right'; g.fillStyle = '#5CF2B4'; g.font = `700 130px ${F}`; g.fillText(num(grade.total, 1), 1130, 160);
    g.fillStyle = '#A9CFC9'; g.font = `400 26px ${F}`; g.fillText('Nota do PC, de 0 a 10', 1130, 212); g.textAlign = 'left';
  }
  let y = 290;
  for (const [l, v] of a) { g.fillStyle = '#A9CFC9'; g.font = `400 28px ${F}`; g.fillText(l, 70, y); g.fillStyle = '#E6FFF5'; g.font = `700 30px ${F}`; g.fillText(cut(v, 750), 380, y); y += 66; }
  if (b.length) {
    g.fillStyle = '#5CF2B4'; g.fillRect(0, y - 10, 1200, c.height - y + 10); y += 60;
    b.forEach(([l, v], i) => { const x = 70 + (i % 3) * 365, yy = y + Math.floor(i / 3) * 92; g.fillStyle = '#0C2C33'; g.font = `400 25px ${F}`; g.fillText(l, x, yy); g.font = `700 30px ${F}`; g.fillText(cut(v, 340), x, yy + 36); });
    y += lines * 92;
  }
  g.fillStyle = b.length ? '#0C2C33' : '#A9CFC9'; g.font = `400 24px ${F}`; g.fillText('odavyyy.github.io/hertzou', 70, c.height - 32);
}
const text = () => [spec.nick?.v ? `Setup de ${spec.nick.v}` : 'Meu setup', ...(grade?.total != null ? [`Nota do PC: ${num(grade.total, 1)} de 10`] : []), ...rows().map(([l, v]) => `${l}: ${v}`), ...(tests().length ? ['', 'Testes:', ...graded().map(([l, v]) => `${l}: ${v}`)] : []), '', 'Feito no Hertzou: https://odavyyy.github.io/hertzou/'].join('\n');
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
