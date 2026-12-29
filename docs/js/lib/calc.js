export const median = (a) => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
export const percentile = (a, p) => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.floor(p * s.length))];
};

// Descarta o aquecimento e os quadros perdidos antes de tirar a média.
export function estimateHz(stamps, warmup = 10) {
  const d = [];
  for (let i = warmup + 1; i < stamps.length; i++) d.push(stamps[i] - stamps[i - 1]);
  const m = median(d);
  if (d.length < 5 || m <= 0) return null;
  const good = d.filter((x) => x > m * 0.5 && x < m * 1.5);
  const mean = good.reduce((a, b) => a + b, 0) / good.length;
  const lost = d.reduce((n, x) => n + (x >= m * 1.5 ? Math.round(x / m) - 1 : 0), 0);
  return { hz: 1000 / mean, ms: mean, frames: d.length, lost };
}

const MONITOR_RATES = [30, 48, 50, 60, 72, 75, 85, 90, 100, 120, 144, 160, 165, 170, 175, 180, 200, 240, 260, 280, 300, 320, 360, 390, 400, 480, 500, 540, 600, 750];
const POLL_RATES = [125, 250, 500, 1000, 2000, 4000, 8000];
const nearest = (list, v, tol) => {
  const n = list.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));
  return Math.abs(n - v) / n <= tol ? n : null;
};
export const nearestMonitorHz = (hz) => nearest(MONITOR_RATES, hz, 0.015);
export const nearestPolling = (hz) => nearest(POLL_RATES, hz, 0.18);

// Conta eventos em janelas de movimento contínuo. Uma pausa reinicia a janela.
export class PollingMeter {
  constructor({ windowMs = 200, gapMs = 40 } = {}) {
    this.windowMs = windowMs; this.gapMs = gapMs; this.reset();
  }
  reset() { this.start = null; this.last = null; this.count = 0; this.samples = []; }
  add(t) {
    if (this.last === null || t - this.last > this.gapMs || t < this.last) {
      this.start = t; this.last = t; this.count = 0; return null;
    }
    this.last = t; this.count++;
    const span = t - this.start;
    if (span < this.windowMs) return null;
    const hz = this.count * 1000 / span;
    this.samples.push(hz);
    this.start = t; this.count = 0;
    return hz;
  }
  // Movimento lento gera menos relatórios, então só as janelas rápidas contam.
  get result() {
    const s = this.samples;
    if (s.length < 3) return null;
    const top = percentile(s, 0.9);
    const fast = s.filter((x) => x >= top * 0.7);
    const typical = median(fast);
    const spread = median(fast.map((x) => Math.abs(x - typical)));
    return { hz: typical, peak: Math.max(...s), stability: Math.max(0, 100 - (spread / typical) * 100) };
  }
}

export class ChatterDetector {
  constructor(limitMs = 60) { this.limit = limitMs; this.last = {}; this.count = 0; }
  down(button, t) {
    const gap = t - (this.last[button] ?? -Infinity);
    this.last[button] = t;
    const bad = gap < this.limit;
    if (bad) this.count++;
    return bad ? gap : null;
  }
}

export const dpiFrom = (counts, cm) => (cm > 0 ? Math.abs(counts) / (cm / 2.54) : 0);

export function driftVerdict(mag) {
  if (mag < 0.05) return { level: 'ok', text: 'Sem drift' };
  if (mag < 0.12) return { level: 'warn', text: 'Folga leve, normal em controle usado' };
  return { level: 'bad', text: 'Drift: o analógico anda sozinho' };
}

// Teclas do mesmo relatório USB chegam quase juntas e nada dizem sobre a taxa, por isso o corte em 0,8 ms.
export function keyboardHz(stamps) {
  const d = [];
  for (let i = 1; i < stamps.length; i++) {
    const x = stamps[i] - stamps[i - 1];
    if (x >= 0.8 && x < 40) d.push(x);
  }
  if (d.length < 30) return { ready: false, samples: d.length };
  const ms = percentile(d, 0.05);
  return { ready: true, samples: d.length, ms, hz: [125, 250, 500, 1000].reduce((a, b) => (Math.abs(Math.log(b * ms / 1000)) < Math.abs(Math.log(a * ms / 1000)) ? b : a)) };
}

export const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);

export function cameraLag(frames, fps) { return fps > 0 ? (frames * 1000) / fps : 0; }

// "Padrão - Microfone (7- Marca) (1234:abcd)" vira "Microfone (Marca)".
export const cleanDevice = (s) => s.replace(/^(Padrão|Default|Comunicações|Communications)\s*-\s*/i, '').replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)\s*$/i, '').replace(/\(\d+- /, '(').trim();
