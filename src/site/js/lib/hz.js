import { estimateHz } from './calc.js';
// Mede pelos quadros. Se a aba some, começa de novo, porque o navegador freia abas escondidas.
export function measureHz(ms = 4000, onTick = () => {}) {
  let id, stamps = [], stop;
  const restart = () => { stamps = []; };
  const promise = new Promise((resolve) => {
    const done = (r) => { cancelAnimationFrame(id); document.removeEventListener('visibilitychange', restart); resolve(r); };
    stop = () => done(null);
    const loop = (t) => {
      stamps.push(t);
      const p = (t - stamps[0]) / ms;
      if (p >= 1) return done(estimateHz(stamps));
      if (stamps.length % 12 === 0) onTick(p, estimateHz(stamps));
      id = requestAnimationFrame(loop);
    };
    document.addEventListener('visibilitychange', restart);
    id = requestAnimationFrame(loop);
  });
  return { promise, stop };
}
