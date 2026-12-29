// Deixa "AMD Ryzen 7 5700X 8-Core Processor (16 threads)" e "ryzen 7 5700x" com a mesma chave.
export const partKey = (s) => s.toLowerCase()
  .replace(/\((r|tm|c)\)|[®™]/g, ' ').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/@.*$/, ' ')
  .replace(/\b(with|w\/)\s+radeon.*$/, ' ').replace(/\b\d+(st|nd|rd|th) gen\b/g, ' ')
  .replace(/\b(\d+|two|dual|quad|six|eight|twelve|sixteen)[- ]cores?\b/g, ' ')
  .replace(/\b(nvidia|geforce|amd|ati|radeon|intel|core|cpu|gpu|processor|processador|graphics|series|placa|de|video|vídeo)\b/g, ' ')
  .replace(/[^a-z0-9]/g, '');
const model = (k) => k.replace(/^(ryzen[3579]?|ultra[579]|i[3579])(?=\d{3})/, '');

// A tabela vem ordenada pela quantidade de medições, então a primeira parecida é a mais comum.
export function findPart(table, text) {
  const key = partKey(text ?? '');
  if (key.length < 4 || !/\d/.test(key)) return null;
  const tries = [key, key.replace(/\d{1,2}gb$/, ''), key.replace(/(\d)f$/, '$1')];
  for (const k of tries) if (Object.hasOwn(table, k)) return table[k];
  const names = Object.keys(table);
  const near = names.find((n) => n.startsWith(key) && /^\d{1,2}gb$/.test(n.slice(key.length)))
    ?? (/^\d{4,5}[a-z0-9]*$/.test(model(key)) ? names.find((n) => model(n) === model(key) && (!/^(i|ultra|ryzen)\d/.test(key) || n[0] === key[0])) : undefined);
  return near ? table[near] : null;
}

function along(steps, v) {
  if (v <= steps[0][0]) return steps[0][1];
  for (let i = 1; i < steps.length; i++) if (v <= steps[i][0]) {
    const [a, x] = steps[i - 1], [b, y] = steps[i];
    return x + (y - x) * Math.log2(v / a) / Math.log2(b / a);
  }
  return steps.at(-1)[1];
}
const clamp = (v) => Math.min(10, Math.max(0, v));
// Escala logarítmica: dobrar o desempenho sempre soma os mesmos pontos.
const scale = (v, lo, hi) => clamp((10 * Math.log(v / lo)) / Math.log(hi / lo));
const readGb = (text) => parseFloat(String(text ?? '').replace(',', '.').match(/\d+(?:[.,]\d+)?/)?.[0]);
export const ramScore = (text) => {
  const gb = readGb(text);
  if (!(gb > 0)) return null;
  return along([[2, 0], [4, 2], [8, 5], [16, 8], [32, 9.5], [64, 10]], gb);
};
// Hz de cada aparelho e a nota correspondente. Entre dois pontos, a nota sobe aos poucos.
const HZ = {
  monitor: [[30, 1], [60, 4], [75, 5], [100, 6.5], [144, 8], [240, 9.3], [360, 10]],
  mouse: [[60, 1], [125, 4], [250, 6], [500, 8], [1000, 9.5], [2000, 10]],
  teclado: [[60, 3], [125, 5.5], [250, 7], [500, 8.5], [1000, 10]],
};
export const readHz = (text) => {
  const m = String(text ?? '').match(/(\d[\d.]*)(?:,\d+)?\s*Hz/i);
  return m ? +m[1].replace(/\./g, '') || null : null;
};
export const hzScore = (kind, hz) => (hz > 0 ? along(HZ[kind], hz) : null);

const n = (v, d = 0) => v.toLocaleString('pt-BR', { maximumFractionDigits: d });
const versus = (v, ref, name) => {
  const p = Math.round((v / ref - 1) * 100);
  if (Math.abs(p) < 5) return `Rende o mesmo que ${name}`;
  return p >= 100 ? `Rende ${n(v / ref, 1)} vezes o que rende ${name}` : `Rende ${Math.abs(p)}% a ${p > 0 ? 'mais' : 'menos'} que ${name}`;
};
const every = (hz) => n(1000 / hz, 1);
// Diz o motivo da nota com o número que a gerou e, quando ela é baixa, o que fazer.
export function why(kind, value, score, tables) {
  const low = score < 5.5, mid = score < 7;
  if (kind === 'gpu') return `${versus(value, tables.gpu.rtx4060, 'uma RTX 4060')} nos testes. ${low ? 'É a peça que mais pesa na nota e em jogos, então é a troca que mais muda o PC.' : mid ? 'Dá conta de muita coisa, mas jogo pesado pede ajuste nos gráficos.' : 'Tem força de sobra para a maioria dos jogos.'}`;
  if (kind === 'cpu') return `${versus(value, tables.cpu.ryzen55600, 'um Ryzen 5 5600')} nos testes. ${low ? 'Pode segurar a placa de vídeo em jogos com muita coisa na tela.' : mid ? 'Vai bem em jogos, com menos folga para gravar ou fazer live junto.' : 'Aguenta jogo e programas abertos ao mesmo tempo.'}`;
  if (kind === 'ram') return value < 16 ? `${n(value)} GB é pouco para jogos atuais. Chegar a 16 GB evita travadas e costuma ser uma troca barata perto das outras.` : value < 32 ? `${n(value)} GB atende a maioria dos jogos. 32 GB dá folga para deixar navegador e Discord abertos.` : `${n(value)} GB sobra para jogos e programas abertos.`;
  if (kind === 'monitor') return `A ${n(value)} Hz, a imagem muda a cada ${every(value)} ms. ${low ? 'O movimento fica menos suave. Se o seu monitor é mais rápido, a taxa pode estar mal configurada no Windows. Se não, um de 144 Hz muda bastante.' : mid ? 'Já é melhor que 60 Hz, mas 144 Hz é o ponto em que o movimento fica bem suave.' : 'O movimento fica bem suave.'}`;
  if (kind === 'mouse') return `A ${n(value)} Hz, ele envia a posição a cada ${every(value)} ms. ${value < 400 ? 'Mouse gamer costuma ir a 1000 Hz. Procure Polling Rate no programa dele.' : value < 900 ? 'É bom. Se o programa do mouse deixar, 1000 Hz é o padrão gamer.' : 'É o padrão gamer ou melhor.'}`;
  return `Perto de ${n(value)} Hz, ele responde a cada ${every(value)} ms. ${value < 200 ? 'É a taxa de teclado comum. Pesa pouco em jogos, então não precisa ser a primeira troca.' : 'É rápido para jogos.'} O navegador só estima esse número.`;
}

export function gradePc(tables, { cpu, gpu, ram }) {
  const c = findPart(tables.cpu, cpu);
  const g = Math.max(0, ...String(gpu ?? '').split(/\s\+\s|,|;/).map((x) => findPart(tables.gpu, x) ?? 0)) || null;
  const parts = { gpu: g && scale(g, 50, 8900), cpu: c && scale(c, 15, 600), ram: ramScore(ram) };
  const raw = { gpu: g, cpu: c, ram: readGb(ram) };
  if (Object.values(parts).some((x) => x === null)) return { parts, raw, total: null };
  const total = parts.gpu * 0.5 + parts.cpu * 0.35 + parts.ram * 0.15;
  const label = total >= 8.5 ? 'Topo de linha' : total >= 7 ? 'PC forte' : total >= 5.5 ? 'Bom PC' : total >= 4 ? 'PC básico' : 'PC antigo ou de entrada';
  const weakest = Object.entries(parts).sort((a, b) => a[1] - b[1])[0][0];
  return { parts, raw, total, label, weakest };
}
