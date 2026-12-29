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

const clamp = (v) => Math.min(10, Math.max(0, v));
// Escala logarítmica: dobrar o desempenho sempre soma os mesmos pontos.
const scale = (v, lo, hi) => clamp((10 * Math.log(v / lo)) / Math.log(hi / lo));
export const ramScore = (text) => {
  const gb = parseFloat(String(text ?? '').replace(',', '.').match(/\d+(?:[.,]\d+)?/)?.[0]);
  if (!(gb > 0)) return null;
  const steps = [[2, 0], [4, 2], [8, 5], [16, 8], [32, 9.5], [64, 10]];
  if (gb <= 2) return 0;
  for (let i = 1; i < steps.length; i++) if (gb <= steps[i][0]) {
    const [a, x] = steps[i - 1], [b, y] = steps[i];
    return x + (y - x) * Math.log2(gb / a) / Math.log2(b / a);
  }
  return 10;
};

export function gradePc(tables, { cpu, gpu, ram }) {
  const c = findPart(tables.cpu, cpu);
  const g = Math.max(0, ...String(gpu ?? '').split(/\s\+\s|,|;/).map((x) => findPart(tables.gpu, x) ?? 0)) || null;
  const parts = { gpu: g && scale(g, 50, 8900), cpu: c && scale(c, 15, 600), ram: ramScore(ram) };
  if (Object.values(parts).some((x) => x === null)) return { parts, total: null };
  const total = parts.gpu * 0.5 + parts.cpu * 0.35 + parts.ram * 0.15;
  const label = total >= 8.5 ? 'Topo de linha' : total >= 7 ? 'PC forte' : total >= 5.5 ? 'Bom PC' : total >= 4 ? 'PC básico' : 'PC antigo ou de entrada';
  const weakest = Object.entries(parts).sort((a, b) => a[1] - b[1])[0][0];
  return { parts, total, label, weakest };
}
