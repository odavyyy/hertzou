import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findPart, gradePc, hzScore, partKey, ramScore, readHz, why } from '../src/site/js/lib/nota.js';

const T = JSON.parse(readFileSync(new URL('../src/site/desempenho.json', import.meta.url)));
test('nomes diferentes da mesma peça batem', () => {
  assert.equal(partKey('AMD Ryzen 7 5700X 8-Core Processor (16 threads)'), partKey('ryzen 7 5700x'));
  assert.equal(findPart(T.cpu, '5700X'), findPart(T.cpu, 'AMD Ryzen 7 5700X 8-Core Processor'));
  assert.equal(findPart(T.gpu, 'RTX 5060 Ti'), findPart(T.gpu, 'NVIDIA GeForce RTX 5060 Ti (16 GB)'));
  assert.ok(findPart(T.gpu, 'GTX 1060'));
});
test('peça desconhecida ou genérica não ganha nota inventada', () => {
  for (const x of ['', undefined, 'Radeon', 'Processador de 16 threads', 'constructor', 'RTX 99999']) assert.equal(findPart(T.gpu, x), null, x);
  assert.equal(findPart(T.cpu, 'Processador de 16 threads'), null);
  assert.equal(gradePc(T, { cpu: 'xyz', gpu: 'RTX 3060', ram: '16 GB' }).total, null);
  assert.equal(gradePc(T, {}).total, null);
});
test('notas respeitam a ordem das peças e o limite de 0 a 10', () => {
  const n = (cpu, gpu, ram) => gradePc(T, { cpu, gpu, ram }).total;
  assert.ok(n('i5 10400', 'GTX 1650', '8 GB') < n('Ryzen 5 5600', 'RTX 3060', '16 GB'));
  assert.ok(n('Ryzen 5 5600', 'RTX 3060', '16 GB') < n('Ryzen 7 9800X3D', 'RTX 5090', '64 GB'));
  for (const g of Object.keys(T.gpu)) { const p = gradePc({ ...T, gpu: { x1234: T.gpu[g] } }, { gpu: 'x1234' }).parts.gpu; assert.ok(p >= 0 && p <= 10); }
  assert.equal(ramScore('128 GB'), 10); assert.equal(ramScore('nada'), null);
});
test('notebook híbrido usa a placa mais forte', () => {
  assert.equal(gradePc(T, { gpu: 'Intel UHD Graphics + NVIDIA GeForce RTX 4060 Laptop GPU (8 GB)' }).parts.gpu, gradePc(T, { gpu: 'RTX 4060 Laptop GPU' }).parts.gpu);
});
test('lê os Hz como o site salva', () => {
  assert.equal(readHz('1.000 Hz'), 1000); assert.equal(readHz('240 Hz'), 240);
  assert.equal(readHz('125 Hz (estimativa)'), 125); assert.equal(readHz('ASUS X, 1920 x 1080 a 165 Hz'), 165);
  assert.equal(readHz('Teste feito'), null); assert.equal(readHz(undefined), null);
});
test('mais Hz nunca dá nota menor', () => {
  for (const k of ['monitor', 'mouse', 'teclado']) {
    let last = 0;
    for (const hz of [30, 60, 75, 125, 144, 165, 240, 500, 1000, 8000]) { const s = hzScore(k, hz); assert.ok(s >= last && s <= 10, k + hz); last = s; }
    assert.equal(hzScore(k, null), null);
  }
});
test('toda nota tem motivo, sem número quebrado', () => {
  assert.ok(T.gpu.rtx4060 && T.cpu.ryzen55600);
  for (const [k, v] of [['gpu', 300], ['gpu', 1900], ['gpu', 9000], ['cpu', 60], ['cpu', 208], ['ram', 8], ['ram', 32], ['monitor', 60], ['monitor', 240], ['mouse', 125], ['mouse', 1000], ['teclado', 125]])
    for (const s of [3, 6, 9]) assert.doesNotMatch(why(k, v, s, T), /NaN|undefined|Infinity/);
});
