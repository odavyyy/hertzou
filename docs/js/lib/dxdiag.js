export function decodeText(buffer) {
  const b = new Uint8Array(buffer);
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); }
  catch { return new TextDecoder('windows-1252').decode(b); }
}

const clean = (s) => s.replace(/\((R|TM|C)\)/gi, '').replace(/\s+/g, ' ').trim();
const known = (v) => v && !/^(unknown|desconhecido|n\/a|not available)$/i.test(v);

// Lê só os campos desta lista. Nome da máquina e identificadores nunca saem daqui.
export function parseDxdiag(text) {
  const lines = text.split(/\r?\n/);
  const sections = {};
  let name = '';
  for (let i = 0; i < lines.length; i++) {
    if (/^-{5,}\s*$/.test(lines[i]) && /^-{5,}\s*$/.test(lines[i + 2] ?? '')) {
      name = lines[i + 1].trim(); sections[name] ??= []; i += 2; continue;
    }
    const m = lines[i].match(/^\s*([^:]+?):\s*(.*)$/);
    if (m && name) sections[name].push([m[1].trim(), m[2].trim()]);
  }
  const sys = sections['System Information'] ?? [];
  if (!sys.length) return null;
  const get = (k) => sys.find(([a]) => a === k)?.[1] ?? '';
  const group = (sec, key) => {
    const out = [];
    for (const [k, v] of sections[sec] ?? []) {
      if (k === key) out.push({});
      if (out.length && !(k in out.at(-1))) out.at(-1)[k] = v;
    }
    return out;
  };
  const displays = group('Display Devices', 'Card name');
  const active = displays.filter((d) => /\d+ x \d+/.test(d['Current Mode'] ?? ''));
  // Em notebook híbrido a placa dedicada não tem tela ligada nela, então a lista usa todas as placas reais.
  const gpus = [...new Set(displays.filter((d) => /nvidia|geforce|amd|radeon|intel|\barc\b|adreno/i.test(d['Card name'] ?? '')).map((d) => {
    const mb = parseInt(d['Dedicated Memory'], 10);
    return clean(d['Card name']) + (mb > 900 ? ` (${Math.round(mb / 1024)} GB)` : '');
  }))];
  const monitors = active.map((d) => {
    const mode = d['Current Mode'].match(/(\d+) x (\d+).*?\((\d+)\s*Hz\)/i);
    const model = [d['Monitor Name'], d['Monitor Model']].find((x) => known(x) && !/generic|genérico/i.test(x)) ?? 'Monitor';
    return mode ? `${clean(model)}, ${mode[1]} x ${mode[2]} a ${mode[3]} Hz` : clean(model);
  });
  const sound = (sec) => {
    const all = group(sec, 'Description');
    return clean((all.find((d) => d['Default Sound Playback'] === 'Yes' || d['Default Sound Capture'] === 'Yes') ?? all[0])?.Description ?? '').replace(/\(\d+- /, '(');
  };
  const cpu = get('Processor');
  const threads = cpu.match(/\((\d+) CPUs?\)/)?.[1];
  const ram = parseInt(get('Memory'), 10);
  const os = get('Operating System').match(/^(.*?)\s+(?:64|32)-bit/)?.[1] ?? get('Operating System').split('(')[0];
  const board = [get('System Manufacturer'), get('System Model')].filter((x) => known(x) && !/to be filled|system (manufacturer|product)/i.test(x)).join(' ').replace(/\s*(Technology )?(Co\.,? ?Ltd\.?|COMPUTER INC\.?|Inc\.|Corporation)/gi, '');
  return {
    os: clean(os),
    cpu: clean(cpu.split(/\(\d+ CPU|,\s*~/)[0]) + (threads ? ` (${threads} threads)` : ''),
    ram: ram ? `${Math.round(ram / 1024)} GB` : '',
    board: clean(board),
    gpu: gpus.join(' + '),
    monitor: monitors.join(' + '),
    fone: sound('Sound Devices'),
    mic: sound('Sound Capture Devices') || sound('Sound Capture Device'),
  };
}
