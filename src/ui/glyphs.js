// Собственные глифы показателей и мелкая графика HUD (не lucide).

const SHAPES = {
  health: 'M16 28.5C6.5 21.8 2.2 16 2.2 10.4 2.2 6 5.6 3 9.4 3c2.9 0 5.2 1.7 6.6 4.2C17.4 4.7 19.7 3 22.6 3c3.8 0 7.2 3 7.2 7.4 0 5.6-4.3 11.4-13.8 18.1Z',
  food: 'M6.5 8.2C6.5 5.9 10.8 4.6 16 4.6s9.5 1.3 9.5 3.6v16.4c0 2.3-4.3 3.8-9.5 3.8s-9.5-1.5-9.5-3.8Z',
  water: 'M16 2.8S5.6 14.4 5.6 20.2c0 5.6 4.6 9 10.4 9s10.4-3.4 10.4-9C26.4 14.4 16 2.8 16 2.8Z',
  sanity: 'M1.8 16C5.6 9.4 10.4 6.2 16 6.2S26.4 9.4 30.2 16C26.4 22.6 21.6 25.8 16 25.8S5.6 22.6 1.8 16Z',
};
// гравировка поверх заливки
const DETAIL = {
  health: '<path d="M8 8.5c-1.6.6-2.6 2-2.6 3.6" stroke-width="1.6"/>',
  food: '<path d="M6.5 8.2c0 2.2 4.3 3.6 9.5 3.6s9.5-1.4 9.5-3.6"/><path d="M6.5 15.5c2.4 1.3 5.8 2 9.5 2s7.1-.7 9.5-2M6.5 20.5c2.4 1.3 5.8 2 9.5 2s7.1-.7 9.5-2" stroke-dasharray="2 2"/>',
  water: '<path d="M11 19.5c0 2.8 2 4.8 4.4 5.2" stroke-width="1.6"/>',
  sanity: '<circle cx="16" cy="16" r="5.4"/><circle cx="16" cy="16" r="1.8" fill="currentColor"/>',
};

export function glyph(kind, size = 34) {
  const d = SHAPES[kind];
  return `<svg class="g-empty" viewBox="0 0 32 32" width="${size}" height="${size}"><path d="${d}" fill="currentColor"/></svg>
    <svg class="g-ghost" viewBox="0 0 32 32" width="${size}" height="${size}"><path d="${d}" fill="currentColor"/></svg>
    <svg class="g-fill" viewBox="0 0 32 32" width="${size}" height="${size}"><path d="${d}" fill="currentColor"/></svg>
    <svg class="g-det" viewBox="0 0 32 32" width="${size}" height="${size}" fill="none" stroke="rgba(14,12,10,.55)" stroke-width="1.3" stroke-linecap="round">${DETAIL[kind]}<path d="${d}" stroke="rgba(232,220,194,.16)" stroke-width="1"/></svg>`;
}

// 24-часовой циферблат: ночь — тёмный сектор, стрелка с солнцем/луной
export function dial(hour, size = 34) {
  const c = 17, r = 14;
  const ang = (h) => ((h / 24) * 360 + 180) * (Math.PI / 180);
  const pt = (h, rr) => [c + Math.sin(ang(h)) * rr, c - Math.cos(ang(h)) * rr];
  const arc = (h0, h1, rr) => {
    const [x0, y0] = pt(h0, rr), [x1, y1] = pt(h1, rr);
    const span = ((h1 - h0 + 24) % 24) / 24;
    return `M${c} ${c} L${x0.toFixed(2)} ${y0.toFixed(2)} A${rr} ${rr} 0 ${span > 0.5 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
  };
  let ticks = '';
  for (let h = 0; h < 24; h += 3) {
    const [x0, y0] = pt(h, r - (h % 6 ? 1.5 : 3)), [x1, y1] = pt(h, r);
    ticks += `<line x1="${x0.toFixed(2)}" y1="${y0.toFixed(2)}" x2="${x1.toFixed(2)}" y2="${y1.toFixed(2)}"/>`;
  }
  const night = hour >= 21 || hour < 6;
  const [hx, hy] = pt(hour, r - 4);
  return `<svg class="dial" viewBox="0 0 34 34" width="${size}" height="${size}">
    <circle cx="17" cy="17" r="15.5" fill="rgba(14,12,10,.6)" stroke="rgba(232,220,194,.18)"/>
    <path d="${arc(21, 6, r)}" fill="rgba(110,100,160,.22)"/>
    <path d="${arc(6, 9, r)}" fill="rgba(232,118,58,.12)"/><path d="${arc(18, 21, r)}" fill="rgba(232,118,58,.12)"/>
    <g stroke="rgba(232,220,194,.45)" stroke-width="1">${ticks}</g>
    <line x1="17" y1="17" x2="${hx.toFixed(2)}" y2="${hy.toFixed(2)}" stroke="#e9dfc9" stroke-width="1.4" stroke-linecap="round"/>
    <circle cx="${hx.toFixed(2)}" cy="${hy.toFixed(2)}" r="2.6" fill="${night ? '#cfc6ee' : '#ffad6b'}"/>
    <circle cx="17" cy="17" r="1.6" fill="#e9dfc9"/>
  </svg>`;
}

// Зарубки по дням: группы по пять
export function tally(n, color = 'currentColor') {
  const shown = Math.min(n, 60);
  const groups = Math.ceil(shown / 5);
  const gw = 22;
  let s = '';
  for (let g = 0; g < groups; g++) {
    const k = Math.min(5, shown - g * 5);
    const x0 = (g % 10) * gw, y0 = Math.floor(g / 10) * 20;
    for (let i = 0; i < Math.min(k, 4); i++) s += `<line x1="${x0 + 2 + i * 4}" y1="${y0 + 3 + ((i * 7) % 3) * 0.4}" x2="${x0 + 1.4 + i * 4}" y2="${y0 + 16}"/>`;
    if (k === 5) s += `<line x1="${x0 - 1}" y1="${y0 + 13}" x2="${x0 + 17}" y2="${y0 + 5}"/>`;
  }
  const rows = Math.ceil(groups / 10);
  return `<svg class="tally" viewBox="-2 0 ${Math.min(groups, 10) * gw + 2} ${rows * 20}" width="${Math.min(groups, 10) * gw + 2}" height="${rows * 20}" stroke="${color}" stroke-width="1.6" stroke-linecap="round">${s}</svg>`;
}

// Шум для зерна и бумаги
export function installNoise() {
  const c = document.createElement('canvas');
  c.width = c.height = 160;
  const x = c.getContext('2d');
  const img = x.createImageData(160, 160);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  // волокна
  x.globalAlpha = 0.08;
  x.strokeStyle = '#000';
  for (let i = 0; i < 60; i++) {
    x.beginPath();
    const sx = Math.random() * 160, sy = Math.random() * 160;
    x.moveTo(sx, sy);
    x.quadraticCurveTo(sx + Math.random() * 30 - 15, sy + Math.random() * 30 - 15, sx + Math.random() * 40 - 20, sy + Math.random() * 40 - 20);
    x.stroke();
  }
  document.documentElement.style.setProperty('--noise', `url(${c.toDataURL('image/png')})`);
}
