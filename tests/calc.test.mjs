import test from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../src/site/js/lib/calc.js';
import { parseDxdiag, decodeText } from '../src/site/js/lib/dxdiag.js';

const series = (hz, n, t0 = 0) => Array.from({ length: n }, (_, i) => t0 + (i * 1000) / hz);
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} longe de ${b}`);

test('Hz do monitor ignora quadros perdidos e conta a perda', () => {
  const s = series(144, 300); s.splice(100, 2);
  const r = c.estimateHz(s);
  near(r.hz, 144, 0.1); assert.equal(r.lost, 2);
  assert.equal(c.nearestMonitorHz(r.hz), 144);
  assert.equal(c.nearestMonitorHz(131), null);
  assert.equal(c.estimateHz([1, 2]), null);
});
test('taxa do mouse sobrevive a relógio grosso e a pausas', () => {
  for (const hz of [125, 500, 1000, 8000]) {
    const m = new c.PollingMeter();
    for (const t0 of [0, 3000]) series(hz, hz * 1.5, t0).forEach((t) => m.add(Math.round(t * 10) / 10));
    near(m.result.hz, hz, hz * 0.03);
    assert.equal(c.nearestPolling(m.result.hz), hz);
  }
});
test('mouse parado não vira medida', () => {
  const m = new c.PollingMeter();
  series(5, 50).forEach((t) => m.add(t));
  assert.equal(m.result, null);
});
test('clique duplo com defeito é por botão', () => {
  const d = new c.ChatterDetector();
  assert.equal(d.down(0, 0), null);
  assert.equal(d.down(2, 10), null);
  assert.equal(d.down(0, 30), 30);
  assert.equal(d.down(0, 200), null);
  assert.equal(d.count, 1);
});
test('DPI, drift e câmera', () => {
  near(c.dpiFrom(-1600, 5.08), 800, 0.01);
  assert.equal(c.dpiFrom(10, 0), 0);
  assert.equal(c.driftVerdict(0.02).level, 'ok');
  assert.equal(c.driftVerdict(0.3).level, 'bad');
  assert.equal(c.cameraLag(12, 240), 50);
});
test('Hz do teclado só responde com amostra suficiente', () => {
  assert.equal(c.keyboardHz([1, 2, 3]).ready, false);
  assert.equal(c.keyboardHz(Array.from({ length: 60 }, (_, i) => i * 2)).hz, 500);
});
test('várias teclas no mesmo relatório não inflam o Hz do teclado', () => {
  const s = [];
  for (let i = 0; i < 60; i++) for (let k = 0; k < 2 + (i % 2); k++) s.push(i * 8 + k * 0.4);
  assert.equal(c.keyboardHz(s).hz, 125);
});
test('nome do microfone sem prefixo nem código USB', () => {
  assert.equal(c.cleanDevice('Padrão - Microfone (7- Marca USB) (3142:0c88)'), 'Microfone (Marca USB)');
});
test('dxdiag de notebook híbrido mostra a placa dedicada', () => {
  const r = parseDxdiag(H('System Information') + 'Processor: Intel Core i7 (16 CPUs), ~2.3GHz\n' + H('Display Devices') +
    'Card name: Intel(R) UHD Graphics\nDedicated Memory: 128 MB\nCurrent Mode: 1920 x 1080 (32 bit) (144Hz)\nMonitor Name: Painel X\nCard name: NVIDIA GeForce RTX 4060 Laptop GPU\nDedicated Memory: 7957 MB\nCurrent Mode: Unknown\nCard name: Parsec Virtual Display Adapter\nDedicated Memory: 7957 MB\n');
  assert.equal(r.gpu, 'Intel UHD Graphics + NVIDIA GeForce RTX 4060 Laptop GPU (8 GB)');
  assert.equal(r.monitor, 'Painel X, 1920 x 1080 a 144 Hz');
});

const H = (n) => `${'-'.repeat(18)}\r\n${n}\r\n${'-'.repeat(18)}\r\n`;
const DX = H('System Information') +
`      Machine name: SEGREDO-PC
        Machine Id: {ABC-123}
  Operating System: Windows 11 Pro 64-bit (10.0, Build 26100) (26100.ge)
System Manufacturer: Fabricante X
      System Model: Placa B550
         Processor: AMD Ryzen 5 5600 6-Core Processor               (12 CPUs), ~3.5GHz
            Memory: 16384MB RAM
` + H('Display Devices') +
`           Card name: NVIDIA GeForce RTX 4060
    Dedicated Memory: 7957 MB
        Current Mode: 1920 x 1080 (32 bit) (165Hz)
        Monitor Name: Generic PnP Monitor
       Monitor Model: Monitor Çá 24
           Card name: Virtual Display Adapter
        Current Mode: Unknown
` + H('Sound Devices') +
`            Description: HDMI
 Default Sound Playback: No
            Description: Headset USB
 Default Sound Playback: Yes
`;
test('dxdiag: lê o útil e descarta identificadores', () => {
  const r = parseDxdiag(DX);
  assert.equal(r.os, 'Windows 11 Pro');
  assert.equal(r.cpu, 'AMD Ryzen 5 5600 6-Core Processor (12 threads)');
  assert.equal(r.ram, '16 GB');
  assert.equal(r.gpu, 'NVIDIA GeForce RTX 4060 (8 GB)');
  assert.equal(r.monitor, 'Monitor Çá 24, 1920 x 1080 a 165 Hz');
  assert.equal(r.fone, 'Headset USB');
  assert.ok(!JSON.stringify(r).match(/SEGREDO|ABC-123/));
});
test('dxdiag: codificação antiga e arquivo errado', () => {
  assert.equal(decodeText(Uint8Array.from([0xc7, 0xe1, 0x20]).buffer), 'Çá ');
  assert.equal(parseDxdiag('qualquer coisa'), null);
});
