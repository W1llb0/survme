import { ICONS } from './icon-set.js';

const esc = (v) => String(v).replace(/"/g, '&quot;');
const cache = new Map();

export function icon(name, { size = 24, stroke = 2, cls = '' } = {}) {
  const key = `${name}|${size}|${stroke}|${cls}`;
  if (cache.has(key)) return cache.get(key);
  const node = ICONS[name] || ICONS.Circle || ICONS.Hexagon;
  const inner = node ? node.map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${esc(v)}"`).join(' ')}/>`).join('') : '';
  const svg = `<svg class="ic ${cls}" xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  cache.set(key, svg);
  return svg;
}
