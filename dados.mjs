// Atualiza a tabela de desempenho com as medianas do Blender Open Data (domínio público): npm run dados
import { writeFileSync } from 'node:fs';
import { partKey } from './src/site/js/lib/nota.js';
import { median } from './src/site/js/lib/calc.js';

const get = async (type) => {
  const r = await fetch(`https://opendata.blender.org/benchmarks/query/?group_by=device_name&response_type=datatables&compute_type=${type}`);
  if (!r.ok) throw new Error(`${type}: ${r.status}`);
  const best = new Map();
  for (const [name, score, n] of (await r.json()).rows) {
    // Ignora máquinas virtuais, várias peças juntas e resultados com poucas medições.
    if (n < 4 || !(score > 0) || /^\d+x /i.test(name) || /virtual|zluda|\+|epyc|xeon processor/i.test(name)) continue;
    const k = partKey(name);
    if (k.length < 4 || !/\d/.test(k)) continue;
    if (!best.has(k) || best.get(k).n < n) best.set(k, { score, n });
  }
  return best;
};
const [cpu, optix, cuda, hip, oneapi, metal] = await Promise.all(['CPU', 'OPTIX', 'CUDA', 'HIP', 'ONEAPI', 'METAL'].map(get));
// OPTIX usa os núcleos de ray tracing das RTX, e o teste da AMD não. O ganho mediano medido nas próprias RTX é descontado.
const gain = median([...optix].filter(([k]) => k.startsWith('rtx') && cuda.has(k)).map(([k, v]) => v.score / cuda.get(k).score));
const gpu = new Map([...metal, ...oneapi, ...hip, ...cuda]);
for (const [k, v] of optix) {
  if (k.startsWith('rtx')) gpu.set(k, { score: v.score / gain, n: v.n });
  else if (!gpu.has(k) || gpu.get(k).score < v.score) gpu.set(k, v);
}
const pack = (m) => Object.fromEntries([...m].sort((a, b) => b[1].n - a[1].n).map(([k, v]) => [k, Math.round(v.score)]));
const out = { data: new Date().toISOString().slice(0, 10), cpu: pack(cpu), gpu: pack(gpu) };
if (Object.keys(out.cpu).length < 800 || Object.keys(out.gpu).length < 200) throw new Error('Base incompleta, nada foi salvo');
writeFileSync('src/site/desempenho.json', JSON.stringify(out));
console.log(`${cpu.size} processadores, ${gpu.size} placas, ganho OPTIX ${gain.toFixed(2)}`);
