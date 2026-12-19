// Собственные глифы показателей и мелкая графика HUD (не lucide).

// Показатели — иллюстрированные «сосуды»: уровень жидкости = значение.
// Слои: g-empty (пустой сосуд), g-ghost (прогноз), g-fill (содержимое), g-det (стекло, обводка, детали).
const O = '#1d150f';
const ST = `stroke="${O}" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"`;
const hl = (d, o = 0.45) => `<path d="${d}" fill="#fff" opacity="${o}"/>`;
const tb = (d, c, w) => `<path d="${d}" fill="none" stroke="${O}" stroke-width="${w + 2.6}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;

const HEART = 'M20 36.5C8.5 29 3.5 22 3.5 15.2 3.5 10 7.4 6.5 12 6.5c3.5 0 6.3 1.9 8 4.8 1.7-2.9 4.5-4.8 8-4.8 4.6 0 8.5 3.5 8.5 8.7C36.5 22 31.5 29 20 36.5Z';
const JAR = 'M8 13.5h24V32a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5z';
const JAR_IN = 'M9.3 14.5h21.4V32a3.8 3.8 0 0 1-3.8 3.8H13.1A3.8 3.8 0 0 1 9.3 32z';
const FLASK = 'M16 5h8v6.5c6 2 10 6.8 10 12.8 0 7.4-6 12.7-14 12.7S6 31.7 6 24.3c0-6 4-10.8 10-12.8z';
const GLOBE = 'M14.5 10.5h11c3 2.8 4.8 5.8 4.8 9 0 2.8-1.4 4.9-3.4 6.3H13.1c-2-1.4-3.4-3.5-3.4-6.3 0-3.2 1.8-6.2 4.8-9z';
const TANK = 'M10.5 29.5h19l2.3 4.8a2.6 2.6 0 0 1-2.4 3.7H10.6a2.6 2.6 0 0 1-2.4-3.7z';

export const VESSELS = {
  health: {
    box: [16, 75],
    back: `<path d="${HEART}" fill="#1f1815"/>`,
    liquid: `<path d="${HEART}" fill="currentColor"/>`,
    extra: `<path d="M5.5 21c3.4 6 8 10.4 14.5 15.5 6.5-5 11.1-9.5 14.5-15.5-6.4 4.4-22.6 4.4-29 0z" fill="#000" opacity=".22"/><circle cx="13" cy="27" r="1.3" fill="#fff" opacity=".35"/><circle cx="25" cy="31" r=".9" fill="#fff" opacity=".35"/>`,
    front: tb('M15 8c-.4-2.6-1.6-4.2-3.6-5', '#b8343c', 2.3) + tb('M24.6 8.2c.4-2.8 1.8-4.4 4-5', '#7a3a6a', 2.3) +
      `<path d="${HEART}" fill="none" ${ST}/>` + hl('M7.4 12.2c1-2.8 3.5-4.3 6.2-4.3-2.3 1.3-3.8 3-4.4 5.3z', 0.55) +
      `<path d="M24.5 15.5l3.6 6.5" fill="none" stroke="${O}" stroke-width="1.1" stroke-linecap="round"/><path d="M24.2 18.3l2-1M25.6 20.6l2-1M27 22.9l2-1" fill="none" stroke="${O}" stroke-width="1" stroke-linecap="round"/>`,
  },
  food: {
    box: [36, 55],
    back: `<path d="${JAR}" fill="#1f1815"/>`,
    liquid: `<path d="${JAR_IN}" fill="currentColor"/>`,
    extra: `<path d="M9.3 28h21.4v4a3.8 3.8 0 0 1-3.8 3.8H13.1A3.8 3.8 0 0 1 9.3 32z" fill="#000" opacity=".2"/><circle cx="14" cy="22" r="2.2" fill="#7a3a12" opacity=".5"/><circle cx="24" cy="26" r="2.6" fill="#7a3a12" opacity=".45"/><circle cx="18.5" cy="31" r="2" fill="#7a3a12" opacity=".45"/><circle cx="26.5" cy="19" r="1.5" fill="#fff4d0" opacity=".45"/><circle cx="12.5" cy="29" r="1.1" fill="#fff4d0" opacity=".45"/>`,
    front: `<path d="${JAR}" fill="none" ${ST}/>` + `<path d="M8.6 16.2h22.8" fill="none" stroke="${O}" stroke-width="1"/>` +
      `<rect x="6.5" y="7" width="27" height="6.5" rx="1.4" fill="#9aa3a8" ${ST}/><path d="M10 7.6v5.4M14 7.6v5.4M18 7.6v5.4M22 7.6v5.4M26 7.6v5.4M30 7.6v5.4" stroke="#5a6166" stroke-width="1"/>` +
      `<circle cx="29" cy="9.4" r="1.3" fill="#b8642a" opacity=".85"/><rect x="7.5" y="7.8" width="25" height="1.4" fill="#fff" opacity=".35"/>` +
      hl('M11.2 17.5h2.4v15.8c-1.5-.5-2.4-1.6-2.4-3z', 0.4),
  },
  water: {
    box: [11, 82],
    back: `<path d="${FLASK}" fill="#1f1815"/>`,
    liquid: `<path d="${FLASK}" fill="currentColor"/>`,
    extra: `<path d="M7 28c1.6 5 6.6 8.2 13 8.2s11.4-3.2 13-8.2c-5 3.8-21 3.8-26 0z" fill="#000" opacity=".2"/><circle cx="15" cy="27" r="1.2" fill="#fff" opacity=".45"/><circle cx="23" cy="31" r=".9" fill="#fff" opacity=".45"/><circle cx="19" cy="22" r=".7" fill="#fff" opacity=".45"/>`,
    front: `<path d="${FLASK}" fill="none" ${ST}/>` + `<rect x="14.6" y="1.6" width="10.8" height="5" rx="1.4" fill="#b8874a" ${ST}/>` +
      tb('M15.6 10h8.8', '#7a4f27', 1.8) + hl('M9.6 23c.6-4.2 3-7.2 6.2-8.6-2 2.2-3.6 4.8-4 8.8z', 0.55) + hl('M28 30c1.6-1.6 2.6-3.6 2.8-5.8.8 2.4.2 4.6-1.6 6.4z', 0.25),
  },
  sanity: {
    box: [26, 69],
    back: `<path d="${GLOBE}" fill="#1f1815"/><path d="${TANK}" fill="#1f1815"/>`,
    liquid: `<path d="${GLOBE}" fill="currentColor"/><path d="${TANK}" fill="currentColor"/>`,
    extra: `<path d="${GLOBE}" fill="#fff" opacity=".12"/><circle cx="20" cy="19" r="6" fill="#fff" opacity=".18"/>`,
    front: `<path d="M14.5 7.5c0-4.4 11-4.4 11 0" fill="none" stroke="${O}" stroke-width="1.8"/>` +
      `<g class="flame"><path d="M20 24c-3.4-1.6-3.6-5.4-.6-9 .2 2.2 1.6 2.8 2.2 1.4 2 2.6 1.6 6.2-1.6 7.6z" fill="#ffb347"/><path d="M20 23.4c-1.6-.9-1.6-2.8-.3-4.4.1 1 .8 1.3 1.1.7.9 1.3.7 3-.8 3.7z" fill="#fff1b0"/></g>` +
      `<path d="${GLOBE}" fill="none" ${ST}/><rect x="13" y="7.4" width="14" height="3.4" rx="1" fill="#5a5f63" ${ST}/>` +
      `<rect x="11.5" y="25.8" width="17" height="3.7" rx="1" fill="#a8743f" ${ST}/><path d="M27.5 27.6h3.2" stroke="${O}" stroke-width="2.2" stroke-linecap="round"/>` +
      `<path d="${TANK}" fill="none" ${ST}/>` + hl('M12.6 15.5c.6-1.8 1.8-3.4 3.4-4.4-.8 1.6-1.4 3.2-1.6 5z', 0.5),
  },
};

export function glyph(kind, size = 40) {
  const v = VESSELS[kind];
  const box = `style="--t:${v.box[0]}%;--h:${v.box[1]}%"`;
  const svg = (cls, inner, extra = '') => `<svg class="${cls}" viewBox="0 0 40 40" width="${size}" height="${size}" ${extra}>${inner}</svg>`;
  return svg('g-empty', v.back) + svg('g-ghost', v.liquid, box) + svg('g-fill', v.liquid + v.extra, box) + svg('g-det', v.front);
}

// Маленькая статичная иконка показателя (для плашек и подсказок)
export function statIcon(kind, size = 18) {
  const v = VESSELS[kind];
  return `<svg class="iart sicon" viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true">${v.back}<g color="${{ health: '#e0424f', food: '#e09a3a', water: '#4aa8e0', sanity: '#a37ee8' }[kind]}">${v.liquid}${v.extra}</g>${v.front}</svg>`;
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
