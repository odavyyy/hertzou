export const $ = (id) => document.getElementById(id);
export const num = (v, d = 0) => v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

export const store = {
  get(k, fallback = null) { try { return JSON.parse(localStorage.getItem(`hertzou:${k}`)) ?? fallback; } catch { return fallback; } },
  set(k, v) { try { localStorage.setItem(`hertzou:${k}`, JSON.stringify(v)); } catch { /* navegação privada: segue sem salvar */ } },
  clear() { try { Object.keys(localStorage).filter((k) => k.startsWith('hertzou:')).forEach((k) => localStorage.removeItem(k)); } catch { /* idem */ } },
};
export const saveResult = (slug, text) => store.set('resultados', { ...store.get('resultados', {}), [slug]: text });
export const best = (key, value, lower) => {
  const old = store.get(key);
  const b = old === null || (lower ? value < old : value > old) ? value : old;
  store.set(key, b);
  return b;
};
export function say(text, level = '', id = 'status') {
  const el = $(id);
  if (el.textContent !== text) el.textContent = text;
  el.className = `status ${level}`;
}
export function fit(canvas) {
  const dpr = devicePixelRatio || 1, w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  return { ctx: canvas.getContext('2d'), w, h, dpr };
}
export function fullscreen(el, button) {
  if (!el.requestFullscreen) { button.hidden = true; return; }
  button.addEventListener('click', () => (document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen()).catch(() => {}));
}
