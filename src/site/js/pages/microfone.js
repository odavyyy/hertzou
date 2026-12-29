import { $, num, say, saveResult, fit, store } from '../lib/ui.js';
import { cleanDevice, percentile } from '../lib/calc.js';
let stream, ctx, analyser, data, raf, recorder, timer, url, peak = -Infinity, hist = [], lastText = 0, ticket = 0;
const errors = {
  NotAllowedError: 'O microfone está bloqueado. Clique no cadeado ao lado do endereço, libere o microfone e tente de novo.',
  NotFoundError: 'Nenhum microfone encontrado. Conecte um e tente de novo.',
  NotReadableError: 'Outro programa está usando o microfone. Feche ele e tente de novo.',
};
const db = (v) => (v > 0 ? 20 * Math.log10(v) : -100);
function stop() {
  ticket++; cancelAnimationFrame(raf); clearTimeout(timer);
  if (recorder?.state === 'recording') recorder.stop();
  stream?.getTracks().forEach((t) => t.stop()); ctx?.close(); stream = ctx = null;
  $('start').textContent = 'Ligar microfone'; $('rec').hidden = true; $('level').style.transform = 'scaleX(0)';
}
async function start(id) {
  stop(); const mine = ticket;
  if (!navigator.mediaDevices?.getUserMedia) return say('Este navegador não dá acesso ao microfone.', 'bad');
  say('O navegador vai pedir permissão. Clique em Permitir.');
  let s;
  try {
    s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, ...(id ? { deviceId: { exact: id } } : {}) } });
  } catch (e) { return mine === ticket && say(errors[e.name] ?? 'Não consegui abrir o microfone. Tente outro na lista.', 'bad'); }
  if (mine !== ticket) return s.getTracks().forEach((t) => t.stop());
  stream = s; ctx = new AudioContext(); analyser = ctx.createAnalyser(); analyser.fftSize = 2048; data = new Float32Array(2048);
  ctx.createMediaStreamSource(s).connect(analyser);
  peak = -Infinity; hist = [];
  const track = s.getAudioTracks()[0], set = track.getSettings();
  track.addEventListener('ended', () => { if (stream === s) { stop(); say('O microfone foi desconectado.', 'warn'); } });
  $('rate').textContent = `${num((set.sampleRate ?? ctx.sampleRate) / 1000, 1)} kHz${set.channelCount ? `, ${set.channelCount === 1 ? 'mono' : 'estéreo'}` : ''}`;
  store.set('mic', cleanDevice(track.label));
  const mics = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput');
  if (mine !== ticket) return;
  $('device').replaceChildren(...mics.map((d, i) => new Option(d.label || `Microfone ${i + 1}`, d.deviceId, false, d.deviceId === set.deviceId))); $('device').disabled = false;
  $('start').textContent = 'Desligar'; $('rec').hidden = !window.MediaRecorder; $('rec').textContent = 'Gravar';
  say('Ligado. Fale alguma coisa.', 'ok'); loop();
}
function loop(t = 0) {
  analyser.getFloatTimeDomainData(data);
  let sum = 0, top = 0;
  for (const v of data) { sum += v * v; top = Math.max(top, Math.abs(v)); }
  const rms = db(Math.sqrt(sum / data.length)), p = Math.min(0, db(top));
  peak = Math.max(peak, p); hist.push(rms); if (hist.length > 1500) hist.shift();
  $('level').style.transform = `scaleX(${Math.min(1, Math.max(0, (p + 60) / 60))})`; $('level').className = p > -1 ? 'hot' : '';
  const { ctx: g, w, h, dpr } = fit($('scope'));
  g.clearRect(0, 0, w, h); g.strokeStyle = '#5CF2B4'; g.lineWidth = 2 * dpr; g.beginPath();
  for (let i = 0; i < data.length; i += 4) g.lineTo((i / data.length) * w, h / 2 + data[i] * h * 0.48);
  g.stroke();
  if (t - lastText > 150) {
    lastText = t; $('db').textContent = rms <= -99 ? 'Silêncio' : `${num(rms)} dB`; $('peak').textContent = peak <= -99 ? '--' : `${num(peak)} dB`;
    if (hist.length > 60) { const n = percentile(hist, 0.1); $('noise').textContent = n <= -99 ? 'Sem sinal' : `${num(n)} dB`; saveResult('microfone', n <= -99 ? 'Sem sinal' : `Ruído de ${num(n)} dB`); }
  }
  raf = requestAnimationFrame(loop);
}
$('start').addEventListener('click', () => { if (stream) { stop(); say('Microfone desligado.'); } else start(); });
$('device').addEventListener('change', () => start($('device').value));
$('rec').addEventListener('click', () => {
  if (recorder?.state === 'recording') return recorder.stop();
  const parts = [];
  try { recorder = new MediaRecorder(stream); } catch { return say('Este navegador não grava áudio.', 'warn'); }
  recorder.ondataavailable = (e) => parts.push(e.data);
  recorder.onstop = () => {
    clearTimeout(timer); $('rec').textContent = 'Gravar de novo';
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(new Blob(parts, { type: recorder.mimeType })); $('play').src = url; $('play').hidden = false;
    if (stream) say('Gravado. Aperte o play para ouvir.', 'ok');
  };
  $('play').pause(); recorder.start(); $('rec').textContent = 'Parar gravação'; say('Gravando. Para sozinho em 15 segundos.');
  timer = setTimeout(() => recorder.state === 'recording' && recorder.stop(), 15000);
});
addEventListener('pagehide', stop);
