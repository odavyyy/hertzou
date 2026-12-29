import { measureHz } from './hz.js';
import { nearestMonitorHz } from './calc.js';
import { store } from './ui.js';

export const cleanGpu = (s) => {
  const angle = s.match(/^ANGLE \([^,]+,\s*(.+?)(?:\s*\(0x[0-9a-f]+\))?(?:\s+(?:Direct3D|OpenGL|Vulkan|Metal).*)?(?:,.*)?\)$/i);
  return (angle ? angle[1] : s).replace(/\((R|TM)\)/gi, '').replace(/^ANGLE \w+ Renderer: /, '').replace(/\/PCIe.*$/, '').replace(/\s+/g, ' ').trim();
};
function gpu() {
  try {
    const gl = document.createElement('canvas').getContext('webgl'), x = gl.getExtension('WEBGL_debug_renderer_info');
    const v = cleanGpu(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /webkit|mozilla/i.test(v) ? '' : v;
  } catch { return ''; }
}
async function system() {
  const d = navigator.userAgentData;
  try {
    const { platform, platformVersion } = await d.getHighEntropyValues(['platformVersion']);
    if (platform === 'Windows') return `Windows ${parseInt(platformVersion, 10) >= 13 ? 11 : 10}`;
    return platform;
  } catch { return (navigator.userAgent.match(/Windows|Android|iPhone|iPad|Mac OS X|Linux/) ?? [''])[0]; }
}
export async function detect() {
  const [os, hz] = await Promise.all([system(), measureHz(1500).promise]);
  const dpr = devicePixelRatio || 1, rate = hz ? ` a ${nearestMonitorHz(hz.hz) ?? Math.round(hz.hz)} Hz` : '';
  const extra = [matchMedia('(dynamic-range: high)').matches && 'HDR ligado', matchMedia('(color-gamut: p3)').matches && 'cores amplas'].filter(Boolean);
  const mem = navigator.deviceMemory;
  return {
    os, gpu: gpu(),
    cpu: navigator.hardwareConcurrency ? `Processador de ${navigator.hardwareConcurrency} threads` : '',
    ram: mem ? `${mem} GB ou mais` : '',
    monitor: `${Math.round(screen.width * dpr)} x ${Math.round(screen.height * dpr)}${rate}${extra.length ? `, ${extra.join(', ')}` : ''}`,
    controle: store.get('controle', ''), mic: store.get('mic', ''),
  };
}
