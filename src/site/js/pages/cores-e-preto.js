import { $, fullscreen } from '../lib/ui.js';
const t = $('tones'), buttons = document.querySelectorAll('[data-view]');
const steps = (from, bg, ink) => {
  t.className = 'tones blocks'; t.style.background = bg;
  t.replaceChildren(...Array.from({ length: 20 }, (_, i) => {
    const v = from + i, d = document.createElement('div');
    d.style.background = `rgb(${v},${v},${v})`; d.style.color = ink; d.textContent = v; return d;
  }));
};
const views = {
  preto: () => steps(1, '#000', '#777'),
  branco: () => steps(235, '#fff', '#777'),
  degrade: () => {
    t.className = 'tones';
    t.replaceChildren(...['#fff', '#f00', '#0f0', '#00f'].map((c) => { const d = document.createElement('div'); d.style.background = `linear-gradient(90deg,#000,${c})`; return d; }));
  },
};
buttons.forEach((b) => b.addEventListener('click', () => { buttons.forEach((x) => x.setAttribute('aria-pressed', x === b)); views[b.dataset.view](); }));
views.preto(); fullscreen(t.parentElement, $('full'));
