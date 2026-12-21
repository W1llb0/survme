// Собственные глифы показателей и мелкая графика HUD (не lucide).

// Показатели — иллюстрированные «сосуды»: уровень жидкости = значение.
// Слои: g-empty (пустой сосуд), g-ghost (прогноз), g-fill (содержимое), g-det (стекло, обводка, детали).
const O = '#1d150f';
const ST = `stroke="${O}" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"`;
const hl = (d, o = 0.45) => `<path d="${d}" fill="#fff" opacity="${o}"/>`;
const tb = (d, c, w) => `<path d="${d}" fill="none" stroke="${O}" stroke-width="${w + 2.6}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;

const HEART = 'M20 36.5C8.5 29 3.5 22 3.5 15.2 3.5 10 7.4 6.5 12 6.5c3.5 0 6.3 1.9 8 4.8 1.7-2.9 4.5-4.8 8-4.8 4.6 0 8.5 3.5 8.5 8.7C36.5 22 31.5 29 20 36.5Z';
const CAN = 'M7.5 12.6v20.2c0 2.3 5.6 4.2 12.5 4.2s12.5-1.9 12.5-4.2V12.6z';
const FLASK = 'M16 5h8v6.5c6 2 10 6.8 10 12.8 0 7.4-6 12.7-14 12.7S6 31.7 6 24.3c0-6 4-10.8 10-12.8z';
const BRAIN = 'M6 22C3 19.5 3.4 15 6.8 13.4 6.8 9.6 10.4 7 13.8 7.8 15.6 4.6 20.4 4 23 6.200c3.4-1.6 7.6.2 8.6 3.6 3.8 1 5.8 5 4.4 8.4 2 3 .6 7.2-2.8 8.2-2.2 1.6-6.2 1.5-9.2.2-3 3-8.4 3.2-10.6.4C9.6 27.8 6 25.6 6 22Z';
const LITTLE = 'M24.3 27c-.6 3.8 1.7 7 5 7 3.2 0 5.7-2.9 5.5-7.3-3.3 1.5-7.2 1.6-10.5.3z';
const STEM = 'M18.2 28.200c1.8 2.7 2.4 5.5 2.2 8.800h4.800c-.1-3.5-.4-6.6.2-9.800z';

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
  food: { // вскрытая консерва: уровень виден на корпусе между жестяными ободами
    box: [40, 45],
    back: `<path d="${CAN}" fill="#352a22"/>`,
    liquid: `<path d="${CAN}" fill="currentColor"/>`,
    extra: `<path d="M26.5 14v21.6c3.6-.8 6-2.1 6-3.6V12z" fill="#000" opacity=".2"/>`,
    front: `<g transform="rotate(-17 9 11)"><ellipse cx="20" cy="7.4" rx="11.6" ry="3.7" fill="#d3d9dc" ${ST}/><ellipse cx="20" cy="7.2" rx="8" ry="2.1" fill="none" stroke="#7d868c" stroke-width="1"/><ellipse cx="22.5" cy="6.9" rx="2.6" ry="1.1" fill="none" stroke="${O}" stroke-width="1.2"/></g>` +
      `<path d="M7.5 12.6v3c0 2 5.6 3.6 12.5 3.6s12.5-1.6 12.5-3.6v-3z" fill="#aeb6bb" ${ST}/>` +
      `<path d="M7.5 30.2v2.6c0 2.3 5.6 4.2 12.5 4.2s12.5-1.9 12.5-4.2v-2.6c0 2-5.6 3.6-12.5 3.6S7.5 32.2 7.5 30.2z" fill="#aeb6bb" ${ST}/>` +
      `<ellipse cx="20" cy="12.6" rx="12.5" ry="3.6" fill="#4a2a18" ${ST}/><path d="M10.4 13.4c1.8-1.4 5.4-2.2 9.6-2.2s7.8.8 9.6 2.2c-1.8 1.2-5.4 1.9-9.6 1.9s-7.8-.7-9.6-1.9z" fill="#c9762f"/>` +
      `<path d="M14 26.4c2-3 6.6-3.2 9.2-.4l3-2.2v5.2l-3-2.2c-2.6 2.8-7.2 2.6-9.2-.4z" fill="#efe2c2" stroke="${O}" stroke-width="1.2" stroke-linejoin="round"/><circle cx="16.9" cy="25.9" r=".7" fill="${O}"/>` +
      `<path d="${CAN}" fill="none" ${ST}/>` + hl('M9.6 17.6q1.2.6 2.6.9v16.4q-1.6-.4-2.6-1z', 0.4),
  },
  water: {
    box: [11, 82],
    back: `<path d="${FLASK}" fill="#1f1815"/>`,
    liquid: `<path d="${FLASK}" fill="currentColor"/>`,
    extra: `<path d="M7 28c1.6 5 6.6 8.2 13 8.2s11.4-3.2 13-8.2c-5 3.8-21 3.8-26 0z" fill="#000" opacity=".2"/><circle cx="15" cy="27" r="1.2" fill="#fff" opacity=".45"/><circle cx="23" cy="31" r=".9" fill="#fff" opacity=".45"/><circle cx="19" cy="22" r=".7" fill="#fff" opacity=".45"/>`,
    front: `<path d="${FLASK}" fill="none" ${ST}/>` + `<rect x="14.6" y="1.6" width="10.8" height="5" rx="1.4" fill="#b8874a" ${ST}/>` +
      tb('M15.6 10h8.8', '#7a4f27', 1.8) + hl('M9.6 23c.6-4.2 3-7.2 6.2-8.6-2 2.2-3.6 4.8-4 8.8z', 0.55) + hl('M28 30c1.6-1.6 2.6-3.6 2.8-5.8.8 2.4.2 4.6-1.6 6.4z', 0.25),
  },
  sanity: { // мозг в профиль: уровень — в полушарии, ствол и мозжечок всегда одного цвета
    box: [12, 62],
    back: `<path d="${STEM}" fill="#5d4c80"/><path d="${LITTLE}" fill="#6b5894"/><path d="${BRAIN}" fill="#3b3242"/>`,
    liquid: `<path d="${BRAIN}" fill="currentColor"/>`,
    extra: `<path d="M4.6 20.5c5 4.4 25 5.2 32 .3.5 2.7-1 5-3.4 5.6-2 1.6-6.2 1.5-9.2.2-3 3-8.4 3.2-10.6.400C9.6 27.8 5.6 25.2 4.6 20.500z" fill="#000" opacity=".18"/>`,
    front: `<path d="${STEM}" fill="none" ${ST}/><path d="${LITTLE}" fill="none" ${ST}/><path d="M26.2 30.400c2.4.8 5.2.6 7.4-.7M27.4 32.700c1.6.3 3.2.1 4.6-.5" fill="none" stroke="${O}" stroke-width="1.1" stroke-linecap="round"/>` +
      `<path d="${BRAIN}" fill="none" ${ST}/>` +
      `<path d="M13.8 7.800c-1 2.2-.2 4.2 1.8 5M23 6.200c-2.2 1.6-2.6 4-1 6.2 1.4 1.9.8 4-1.4 4.800M31.6 9.800c-2.6-.4-4.6.8-5 3.200M6.8 13.400c2.4-.6 4.4.6 4.8 3M36 18.200c-2.4-1.6-5-1.2-6.6.8-1.2 1.6-3 2-4.8 1.200M6 22c3 .6 4.6-.6 6.8-1.8 3-1.6 6.2-.6 7.4 1.6 1 1.8 3 2.6 4.8 1.800M13.4 27c-.4-1.8.4-3.2 2.2-3.6" fill="none" stroke="${O}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>` +
      hl('M8.6 12.400c.4-1.8 1.7-3 3.5-3.2-.9 1-1.3 2-1.3 3.3-.7-.2-1.5-.2-2.2-.1z', 0.5) + hl('M16.2 7.600c1-1.2 2.5-1.7 4.2-1.5-1.2.8-1.9 1.7-2.3 2.900z', 0.5),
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
