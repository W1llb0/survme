// Процедурные иллюстрации карт: силуэтные диорамы в духе выцветших фотографий.
// art({ id, icon, deck, tone }) → SVG-строка. Сцена детерминирована по id карты.

const W = 300, H = 280, GY = 232; // размер и линия горизонта/земли

export const PALETTES = {
  neutral: { sky: ['#2f2c2c', '#7b5e48', '#d29a64'], far: '#5a4a3d', mid: '#33291f', ink: '#120e0b', glow: '#ffbf80', fog: '#c08a5c' },
  danger: { sky: ['#1f0b0b', '#6e2219', '#e0583a'], far: '#5a201a', mid: '#2e100d', ink: '#0d0605', glow: '#ff8a55', fog: '#b8432e' },
  good: { sky: ['#1d2b27', '#6f7656', '#e3cf94'], far: '#4f5947', mid: '#2b3229', ink: '#0f120f', glow: '#fff0b8', fog: '#b9ad7a' },
  mystic: { sky: ['#0c0d22', '#3d3170', '#b493e6'], far: '#36306a', mid: '#1c1940', ink: '#080716', glow: '#e6d8ff', fog: '#7d68c0' },
  trade: { sky: ['#271c0f', '#7d5a2a', '#ecbe63'], far: '#6b4f2c', mid: '#3d2c18', ink: '#140d07', glow: '#ffe3a1', fog: '#c0924a' },
  people: { sky: ['#121d26', '#44606b', '#b9c6bd'], far: '#40535b', mid: '#24323a', ink: '#0b1014', glow: '#f2f4e8', fog: '#83999a' },
  nature: { sky: ['#17211a', '#4e5a34', '#cdbf74'], far: '#43522f', mid: '#26321d', ink: '#0c110a', glow: '#f3ecb0', fog: '#97955b' },
};

// ---------- ГСЧ ----------
function hash(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (a, b) => a + f() * (b - a);
  f.int = (a, b) => Math.floor(a + f() * (b - a + 1));
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  return f;
}
const n = (v) => Math.round(v * 10) / 10;
let uidN = 0;

// ---------- примитивы ----------
const P = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const L = (pts, color, w, extra = '') => `<polyline points="${pts.map((p) => `${n(p[0])},${n(p[1])}`).join(' ')}" fill="none" stroke="${color}" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const C = (x, y, r, fill, extra = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" ${extra}/>`;
const E = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" ${extra}/>`;
const R = (x, y, w, h, fill, extra = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}" ${extra}/>`;
const poly = (pts, fill, extra = '') => `<polygon points="${pts.map((p) => `${n(p[0])},${n(p[1])}`).join(' ')}" fill="${fill}" ${extra}/>`;

function ridge(r, y, amp, step, rough = 1) {
  let d = `M0 ${H} L0 ${n(y)}`;
  let cy = y;
  for (let x = 0; x <= W + step; x += step) {
    cy = y + (r() - 0.5) * amp + Math.sin(x * 0.02 + r() * 2) * amp * 0.4 * rough;
    d += ` L${n(x)} ${n(cy)}`;
  }
  return d + ` L${W} ${H} Z`;
}

// ---------- фоны ----------
function skyline(r, base, color, { count = 14, minH = 20, maxH = 90, windows = null, broken = 0.35 } = {}) {
  let s = '';
  let x = -10;
  while (x < W + 10) {
    const w = r.range(14, 38);
    const h = r.range(minH, maxH) * (0.6 + 0.4 * Math.sin((x / W) * Math.PI + r()));
    const top = base - h;
    if (r() < broken) {
      const k = r.range(0.2, 0.8);
      s += poly([[x, base], [x, top + r.range(0, 10)], [x + w * k, top + r.range(8, 22)], [x + w * k + 4, top - r.range(0, 8)], [x + w, top + r.range(4, 18)], [x + w, base]], color);
    } else {
      s += R(x, top, w, h + 2, color);
      if (r() < 0.3) s += L([[x + w * 0.5, top], [x + w * 0.5, top - r.range(8, 22)]], color, 1.2);
    }
    if (windows) {
      for (let wy = top + 6; wy < base - 6; wy += 7) for (let wx = x + 3; wx < x + w - 4; wx += 6) if (r() < 0.035) s += R(wx, wy, 2.4, 3, windows, 'opacity="0.9"');
    }
    x += w + r.range(-4, 6);
  }
  return s;
}

function pines(r, base, color, { count = 18, minH = 30, maxH = 80, spread = 1 } = {}) {
  let s = '';
  for (let i = 0; i < count; i++) {
    const x = r.range(-10, W + 10);
    const h = r.range(minH, maxH);
    const w = h * r.range(0.3, 0.42);
    const y = base + r.range(-4, 6) * spread;
    const tiers = 3 + r.int(0, 2);
    let d = '';
    for (let t = 0; t < tiers; t++) {
      const ty = y - (h * t) / tiers - 4;
      const tw = w * (1 - t / (tiers + 0.8));
      d += `M${n(x - tw)} ${n(ty)} L${n(x)} ${n(ty - h / tiers - 10)} L${n(x + tw)} ${n(ty)} Z `;
    }
    s += P(d, color) + R(x - 1.5, y - 6, 3, 8, color);
  }
  return s;
}

function deadTree(r, x, y, h, color, w = 4) {
  let s = '';
  const branch = (x0, y0, ang, len, wd, depth) => {
    const x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len;
    s += L([[x0, y0], [x1, y1]], color, wd);
    if (depth <= 0) return;
    const k = r.int(2, 3);
    for (let i = 0; i < k; i++) branch(x1, y1, ang + r.range(-0.7, 0.7), len * r.range(0.55, 0.75), wd * 0.65, depth - 1);
  };
  branch(x, y, -Math.PI / 2 + r.range(-0.15, 0.15), h * 0.45, w, 4);
  return s;
}

function houses(r, base, color, glow) {
  let s = '';
  let x = r.range(-20, 0);
  while (x < W) {
    const w = r.range(34, 56), h = r.range(22, 34), rh = r.range(14, 24);
    const broken = r() < 0.35;
    s += R(x, base - h, w, h + 2, color);
    s += broken ? poly([[x - 3, base - h], [x + w * 0.4, base - h - rh * 0.7], [x + w * 0.55, base - h - rh * 0.4], [x + w + 3, base - h]], color) : poly([[x - 3, base - h], [x + w / 2, base - h - rh], [x + w + 3, base - h]], color);
    if (r() < 0.5) s += R(x + w * 0.7, base - h - rh * 0.9, 5, 12, color);
    if (glow && r() < 0.25) s += R(x + w * 0.25, base - h * 0.7, 6, 7, glow, 'opacity="0.85"');
    x += w + r.range(8, 30);
  }
  return s;
}

function industrial(r, base, color, glow) {
  let s = '';
  for (let i = 0; i < 4; i++) {
    const x = r.range(0, W - 60), w = r.range(50, 90), h = r.range(26, 50);
    s += R(x, base - h, w, h + 2, color);
    // пилообразная крыша
    const teeth = Math.floor(w / 16);
    let d = `M${n(x)} ${n(base - h)}`;
    for (let t = 0; t < teeth; t++) d += ` L${n(x + t * 16 + 12)} ${n(base - h - 10)} L${n(x + t * 16 + 16)} ${n(base - h)}`;
    s += P(d + ' Z', color);
  }
  for (let i = 0; i < 3; i++) {
    const x = r.range(20, W - 20), h = r.range(70, 130), w = r.range(6, 11);
    s += poly([[x - w, base], [x - w * 0.7, base - h], [x + w * 0.7, base - h], [x + w, base]], color);
    for (let k = 0; k < 5; k++) s += C(x + k * 9 + r.range(-3, 3), base - h - 8 - k * 11, 6 + k * 3.2, color, `opacity="${n(0.35 - k * 0.06)}"`);
    if (glow) s += C(x, base - h - 2, 1.8, glow);
  }
  // цистерна и кран
  const tx = r.range(30, W - 60);
  s += R(tx, base - 34, 40, 36, color, 'rx="16"');
  const cx = r.range(0, W);
  s += L([[cx, base], [cx, base - 120], [cx + 70, base - 112]], color, 3) + L([[cx + 60, base - 113], [cx + 60, base - 80]], color, 1);
  return s;
}

function road(r, pal) {
  const vx = r.range(120, 180);
  let s = poly([[vx - 3, GY - 2], [vx + 3, GY - 2], [W * 0.95, H], [W * 0.05, H]], pal.mid);
  s += L([[vx, GY], [vx + (W * 0.5 - vx) * 0.25, GY + 12]], pal.fog, 1.2, 'stroke-dasharray="3 5" opacity="0.6"');
  s += L([[vx + (W * 0.5 - vx) * 0.32, GY + 16], [W * 0.5, H]], pal.fog, 2.5, 'stroke-dasharray="10 12" opacity="0.5"');
  // столбы с проводами
  const side = r() < 0.5 ? -1 : 1;
  let prev = null;
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    const px = vx + side * (12 + t * t * 130);
    const py = GY - 2 + t * t * 40;
    const ph = 14 + t * t * 80;
    s += L([[px, py], [px, py - ph]], pal.ink, 1 + t * 2.5) + L([[px - 4 - t * 8, py - ph + 4], [px + 4 + t * 8, py - ph + 4]], pal.ink, 0.8 + t * 1.5);
    if (prev) s += `<path d="M${n(prev[0])} ${n(prev[1])} Q ${n((prev[0] + px) / 2)} ${n(Math.max(prev[1], py - ph) + 10 + t * 10)} ${n(px)} ${n(py - ph + 4)}" fill="none" stroke="${pal.ink}" stroke-width="0.7" opacity="0.8"/>`;
    prev = [px, py - ph + 4];
  }
  return s;
}

function tunnel(r, pal) {
  let s = R(0, 0, W, H, pal.ink);
  for (let i = 6; i >= 0; i--) {
    const k = i / 6;
    const w = 40 + k * 290, h = 50 + k * 250;
    const col = i === 0 ? pal.glow : i < 3 ? pal.far : pal.mid;
    s += `<path d="M${n(150 - w / 2)} ${n(GY + 10 + k * 40)} L${n(150 - w / 2)} ${n(GY + 10 + k * 40 - h * 0.55)} Q 150 ${n(GY + 10 + k * 40 - h * 1.15)} ${n(150 + w / 2)} ${n(GY + 10 + k * 40 - h * 0.55)} L${n(150 + w / 2)} ${n(GY + 10 + k * 40)} Z" fill="${col}" opacity="${i === 0 ? 0.55 : 0.9 - k * 0.5}"/>`;
  }
  s += L([[148, GY + 10], [70, H]], pal.fog, 2, 'opacity="0.5"') + L([[152, GY + 10], [230, H]], pal.fog, 2, 'opacity="0.5"');
  for (let i = 0; i < 6; i++) s += L([[150 - 8 - i * i * 3, GY + 12 + i * i * 1.3], [150 + 8 + i * i * 3, GY + 12 + i * i * 1.3]], pal.mid, 1 + i * 0.6);
  for (let i = 0; i < 4; i++) { const k = (i + 1) / 5; s += C(150 - 20 - k * 110, GY - 20 - k * 90, 2 + k * 3, pal.glow, 'opacity="0.9"'); }
  return s;
}

function lattice(x, base, h, wBase, color, glow) {
  let s = '';
  const top = base - h;
  const lx = (y) => x - (wBase * (y - top)) / h / 2 - 2;
  const rx = (y) => x + (wBase * (y - top)) / h / 2 + 2;
  s += L([[lx(base), base], [x - 2, top]], color, 2.5) + L([[rx(base), base], [x + 2, top]], color, 2.5);
  for (let y = top + 8; y < base; y += 14) {
    s += L([[lx(y), y], [rx(y + 14), y + 14]], color, 0.9) + L([[rx(y), y], [lx(y + 14), y + 14]], color, 0.9) + L([[lx(y), y], [rx(y), y]], color, 1);
  }
  s += L([[x, top], [x, top - 26]], color, 1.5);
  s += L([[x - 14, top + 16], [x + 14, top + 16]], color, 1.5) + R(x - 16, top + 10, 7, 10, color) + R(x + 9, top + 22, 7, 10, color);
  s += C(x, top - 26, 2.4, '#ff3b2f') + C(x, top - 26, 9, '#ff3b2f', 'opacity="0.25"');
  return s;
}

// ---------- фигуры ----------
const POSES = {
  stand: { head: [0, -90], sh: [[-10, -78], [10, -78]], hip: [[-6, -46], [6, -46]], legs: [[[-6, -46], [-7, -23], [-9, 0]], [[6, -46], [7, -23], [9, 0]]], arms: [[[-10, -77], [-14, -58], [-15, -40]], [[10, -77], [14, -58], [15, -40]]] },
  walk: { head: [2, -89], sh: [[-8, -77], [12, -77]], hip: [[-4, -46], [8, -46]], legs: [[[-4, -46], [-12, -24], [-20, 0]], [[8, -46], [12, -22], [18, -1]]], arms: [[[-8, -76], [-14, -58], [-10, -42]], [[12, -76], [18, -58], [24, -46]]] },
  rifle: { head: [2, -90], sh: [[-9, -78], [11, -78]], hip: [[-6, -46], [6, -46]], legs: [[[-6, -46], [-9, -23], [-13, 0]], [[6, -46], [9, -23], [13, 0]]], arms: [[[-9, -77], [0, -64], [14, -66]], [[11, -77], [16, -64], [26, -70]]], gun: [[4, -66], [46, -74]] },
  hunch: { head: [16, -72], sh: [[2, -70], [16, -66]], hip: [[-4, -42], [6, -42]], legs: [[[-4, -42], [-2, -20], [-12, 0]], [[6, -42], [12, -22], [8, 0]]], arms: [[[2, -68], [10, -48], [16, -28]], [[16, -65], [26, -46], [30, -30]]] },
  sit: { head: [0, -60], sh: [[-9, -50], [9, -50]], hip: [[-6, -18], [6, -18]], legs: [[[-6, -14], [12, -26], [22, -2]], [[6, -14], [20, -22], [28, -2]]], arms: [[[-9, -49], [-2, -34], [12, -26]], [[9, -49], [16, -36], [22, -26]]] },
  raise: { head: [0, -90], sh: [[-10, -78], [10, -78]], hip: [[-6, -46], [6, -46]], legs: [[[-6, -46], [-7, -23], [-9, 0]], [[6, -46], [7, -23], [9, 0]]], arms: [[[-10, -77], [-14, -58], [-15, -40]], [[10, -77], [18, -94], [20, -112]]] },
  kneel: { head: [6, -66], sh: [[-4, -56], [14, -54]], hip: [[-6, -28], [4, -28]], legs: [[[-6, -26], [-20, -12], [-30, -1]], [[4, -28], [18, -18], [20, 0]]], arms: [[[-4, -55], [8, -40], [22, -28]], [[14, -53], [24, -40], [32, -30]]] },
};

function figure(x, y, s, color, { pose = 'stand', flip = false, coat = false, hood = false, pack = false, helmet = false, eyes = null, child = false } = {}) {
  const p = POSES[pose];
  const k = child ? s * 0.62 : s;
  const fx = flip ? -1 : 1;
  const T = ([a, b]) => [x + a * k * fx, y + b * k];
  let g = '';
  const legW = 7.2 * k, armW = 5.6 * k;
  p.legs.forEach((leg) => (g += L(leg.map(T), color, legW)));
  if (pack) g += `<rect x="${n(T([-16, -80])[0] - (fx < 0 ? 12 * k : 0))}" y="${n(y - 80 * k)}" width="${n(12 * k)}" height="${n(26 * k)}" rx="${n(3 * k)}" fill="${color}"/>`;
  const [shL, shR] = p.sh.map(T);
  const [hipL, hipR] = p.hip.map(T);
  g += poly([shL, shR, [hipR[0] + 2 * k * fx, hipR[1]], [hipL[0] - 2 * k * fx, hipL[1]]], color);
  g += L([shL, shR], color, 6 * k);
  if (coat) g += poly([[hipL[0] - 2 * k * fx, hipL[1] - 4 * k], [hipR[0] + 2 * k * fx, hipR[1] - 4 * k], [hipR[0] + 9 * k * fx, hipR[1] + 26 * k], [hipL[0] - 7 * k * fx, hipL[1] + 26 * k]], color);
  p.arms.forEach((arm) => (g += L(arm.map(T), color, armW)));
  if (p.gun) g += L(p.gun.map(T), color, 3 * k);
  const [hx, hy] = T(p.head);
  const hr = (child ? 9.5 : 7.6) * k;
  g += L([[ (shL[0] + shR[0]) / 2, (shL[1] + shR[1]) / 2], [hx, hy]], color, 5 * k);
  if (hood) g += P(`M${n(hx - hr * 1.15)} ${n(hy + hr * 0.9)} Q ${n(hx - hr * 1.3)} ${n(hy - hr * 1.6)} ${n(hx + hr * 0.4 * fx)} ${n(hy - hr * 1.7)} Q ${n(hx + hr * 1.4)} ${n(hy - hr * 0.6)} ${n(hx + hr * 1.15)} ${n(hy + hr * 0.9)} Z`, color);
  else g += C(hx, hy, hr, color);
  if (helmet) g += P(`M${n(hx - hr * 1.4)} ${n(hy - hr * 0.1)} Q ${n(hx)} ${n(hy - hr * 2.2)} ${n(hx + hr * 1.4)} ${n(hy - hr * 0.1)} Z`, color);
  if (eyes) g += C(hx + hr * 0.35 * fx, hy - hr * 0.1, 1.3 * k, eyes) + C(hx - hr * 0.25 * fx, hy - hr * 0.1, 1.3 * k, eyes);
  return g;
}

function lying(x, y, s, color) {
  let g = '';
  g += L([[x - 40 * s, y - 4 * s], [x - 18 * s, y - 6 * s], [x + 2 * s, y - 5 * s]], color, 7 * s);
  g += poly([[x, y - 12 * s], [x + 32 * s, y - 13 * s], [x + 32 * s, y], [x, y]], color);
  g += C(x + 42 * s, y - 7 * s, 7.4 * s, color);
  g += L([[x + 22 * s, y - 10 * s], [x + 12 * s, y - 22 * s], [x + 4 * s, y - 20 * s]], color, 5 * s);
  return g;
}

function dog(x, y, s, color, { wolf = false, eyes = null, flip = false, sit = false } = {}) {
  const f = flip ? -1 : 1;
  const X = (a) => x + a * s * f, Y = (b) => y + b * s;
  let g = '';
  if (sit) {
    g += P(`M${n(X(-14))} ${n(Y(0))} Q ${n(X(-18))} ${n(Y(-26))} ${n(X(0))} ${n(Y(-38))} L${n(X(10))} ${n(Y(-30))} L${n(X(8))} ${n(Y(0))} Z`, color);
    g += L([[X(8), Y(-28)], [X(10), Y(0)]], color, 4.5 * s);
    g += C(X(8), Y(-44), 8 * s, color) + poly([[X(12), Y(-46)], [X(24), Y(-42)], [X(12), Y(-38)]], color);
    g += poly([[X(2), Y(-48)], [X(4), Y(-60)], [X(9), Y(-50)]], color) + poly([[X(8), Y(-50)], [X(13), Y(-61)], [X(15), Y(-48)]], color);
    g += `<path d="M${n(X(-14))} ${n(Y(-2))} Q ${n(X(-32))} ${n(Y(-2))} ${n(X(-30))} ${n(Y(-14))}" fill="none" stroke="${color}" stroke-width="${n(4 * s)}" stroke-linecap="round"/>`;
    if (eyes) g += C(X(11), Y(-46), 1.3 * s, eyes);
    return g;
  }
  g += E(X(0), Y(-26), 24 * s, 9 * s, color);
  g += L([[X(-16), Y(-24)], [X(-18), Y(-12)], [X(-20), Y(0)]], color, 4.6 * s) + L([[X(-8), Y(-22)], [X(-6), Y(0)]], color, 4.6 * s);
  g += L([[X(14), Y(-22)], [X(15), Y(-11)], [X(13), Y(0)]], color, 4.6 * s) + L([[X(20), Y(-24)], [X(22), Y(0)]], color, 4.6 * s);
  const hy = wolf ? -30 : -40;
  g += L([[X(18), Y(-30)], [X(27), Y(hy)]], color, 9 * s);
  g += C(X(29), Y(hy - 2), 7.5 * s, color) + poly([[X(32), Y(hy - 5)], [X(46), Y(hy + 1)], [X(33), Y(hy + 4)]], color);
  const ear = wolf ? 13 : 9;
  g += poly([[X(24), Y(hy - 6)], [X(25), Y(hy - 6 - ear)], [X(30), Y(hy - 7)]], color);
  g += `<path d="M${n(X(-22))} ${n(Y(-28))} Q ${n(X(-36))} ${n(Y(wolf ? -18 : -42))} ${n(X(-40))} ${n(Y(wolf ? -10 : -40))}" fill="none" stroke="${color}" stroke-width="${n((wolf ? 6.5 : 4) * s)}" stroke-linecap="round"/>`;
  if (eyes) g += C(X(32), Y(hy - 3), 1.5 * s, eyes) + C(X(32), Y(hy - 3), 4 * s, eyes, 'opacity="0.35"');
  return g;
}

function bird(x, y, s, color) {
  return `<path d="M${n(x - 10 * s)} ${n(y - 2 * s)} Q ${n(x - 4 * s)} ${n(y - 7 * s)} ${n(x)} ${n(y)} Q ${n(x + 4 * s)} ${n(y - 7 * s)} ${n(x + 10 * s)} ${n(y - 2 * s)}" fill="none" stroke="${color}" stroke-width="${n(1.8 * s)}" stroke-linecap="round"/>`;
}

function car(x, y, s, color, { lights = null, wreck = true, tilt = 0 } = {}) {
  const T = (a, b) => [x + a * s, y + b * s];
  let g = `<g transform="rotate(${tilt} ${n(x)} ${n(y)})">`;
  g += poly([T(-52, -8), T(-50, -22), T(-30, -24), T(-18, -40), T(18, -40), T(32, -24), T(52, -20), T(54, -8)], color);
  g += poly([T(-14, -36), T(-2, -36), T(-2, -26), T(-24, -26)], wreck ? 'rgba(0,0,0,0)' : color, wreck ? '' : '');
  g += C(...T(-32, -8), 10 * s, color) + C(...T(34, -8), 10 * s, color);
  if (wreck) g += L([T(-20, -40), T(-8, -48)], color, 2 * s) + poly([T(20, -40), T(26, -46), T(30, -26)], color);
  if (lights) g += C(...T(52, -17), 3 * s, lights) + `<path d="M${T(54, -20).join(' ')} L${T(140, -40).join(' ')} L${T(140, 10).join(' ')} Z" fill="${lights}" opacity="0.18"/>`;
  return g + '</g>';
}

function campfire(x, y, s, pal) {
  const id = 'f' + uidN++;
  let g = `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${pal.glow}" stop-opacity="0.85"/><stop offset="1" stop-color="${pal.glow}" stop-opacity="0"/></radialGradient></defs>`;
  g += E(x, y - 14 * s, 70 * s, 46 * s, `url(#${id})`);
  g += L([[x - 18 * s, y], [x + 14 * s, y - 8 * s]], pal.ink, 5 * s) + L([[x + 18 * s, y], [x - 14 * s, y - 8 * s]], pal.ink, 5 * s);
  g += P(`M${n(x - 12 * s)} ${n(y - 4 * s)} Q ${n(x - 14 * s)} ${n(y - 22 * s)} ${n(x - 2 * s)} ${n(y - 42 * s)} Q ${n(x)} ${n(y - 26 * s)} ${n(x + 6 * s)} ${n(y - 30 * s)} Q ${n(x + 14 * s)} ${n(y - 18 * s)} ${n(x + 12 * s)} ${n(y - 4 * s)} Z`, pal.glow);
  g += P(`M${n(x - 5 * s)} ${n(y - 5 * s)} Q ${n(x - 6 * s)} ${n(y - 16 * s)} ${n(x)} ${n(y - 26 * s)} Q ${n(x + 7 * s)} ${n(y - 14 * s)} ${n(x + 5 * s)} ${n(y - 5 * s)} Z`, '#fff6dc');
  for (let i = 0; i < 6; i++) g += C(x + (i - 3) * 5 * s, y - (50 + i * 9) * s, 1.1 * s, pal.glow, `opacity="${0.8 - i * 0.1}"`);
  return g;
}

function glowDisc(x, y, r, color, op = 1) {
  const id = 'g' + uidN++;
  return `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${0.9 * op}"/><stop offset="0.25" stop-color="${color}" stop-opacity="${0.4 * op}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs>${C(x, y, r, `url(#${id})`)}`;
}

// ---------- предметы ----------
function props(r, p) {
  let g = '';
  const k = r.int(0, 2);
  const used = new Set();
  for (let i = 0; i < k; i++) {
    const t = r.pick(['drum', 'tyre', 'sign', 'cone', 'barrier']);
    if (used.has(t)) continue;
    used.add(t);
    const side = r() < 0.5 ? r.range(8, 60) : r.range(240, 292);
    const y = GY + r.range(8, 22);
    if (t === 'drum') g += R(side - 9, y - 26, 18, 26, p.ink, 'rx="2"') + L([[side - 9, y - 18], [side + 9, y - 18]], p.mid, 1.2) + L([[side - 9, y - 8], [side + 9, y - 8]], p.mid, 1.2) + (r() < 0.4 ? R(side + 6, y - 6, 18, 26, p.ink, `rx="2" transform="rotate(80 ${n(side + 6)} ${n(y - 6)})"`) : '');
    if (t === 'tyre') g += E(side, y - 7, 12, 7, 'none', `stroke="${p.ink}" stroke-width="5"`);
    if (t === 'sign') g += L([[side, y], [side + 3, y - 46]], p.ink, 2.5) + `<g transform="rotate(${n(r.range(-14, 14))} ${n(side + 3)} ${n(y - 46)})">${poly([[side + 3, y - 62], [side + 17, y - 46], [side + 3, y - 30], [side - 11, y - 46]], p.ink)}${poly([[side + 3, y - 56], [side + 11, y - 46], [side + 3, y - 36], [side - 5, y - 46]], p.glow, 'opacity="0.35"')}</g>`;
    if (t === 'cone') g += poly([[side - 7, y], [side, y - 20], [side + 7, y]], p.ink) + L([[side - 4, y - 8], [side + 4, y - 8]], p.glow, 2, 'opacity="0.5"');
    if (t === 'barrier') g += R(side - 20, y - 14, 40, 6, p.ink) + L([[side - 16, y - 8], [side - 18, y]], p.ink, 2.5) + L([[side + 16, y - 8], [side + 18, y]], p.ink, 2.5) + L([[side - 12, y - 14], [side - 6, y - 8]], p.glow, 2, 'opacity="0.45"') + L([[side + 2, y - 14], [side + 8, y - 8]], p.glow, 2, 'opacity="0.45"');
  }
  return g;
}

function weatherLayer(r, weather, night, p, id) {
  let g = '';
  if (night) {
    g += R(0, 0, W, H, '#0a0c22', 'opacity="0.38" style="mix-blend-mode:multiply"');
    for (let i = 0; i < 30; i++) g += C(r.range(0, W), r.range(0, GY * 0.6), r.range(0.3, 0.9), '#fff', `opacity="${n(r.range(0.3, 0.9))}"`);
  }
  if (weather === 'rain' || weather === 'storm') {
    g += R(0, 0, W, H, '#1a2430', 'opacity="0.25"');
    let d = '';
    for (let i = 0; i < 90; i++) { const x = r.range(-20, W), y = r.range(-10, H), l = r.range(8, 18); d += `M${n(x)} ${n(y)}l${n(-l * 0.25)} ${n(l)}`; }
    g += `<path d="${d}" stroke="#c9d6e0" stroke-width="0.8" opacity="0.45" stroke-linecap="round"/>`;
    for (let i = 0; i < 6; i++) g += E(r.range(20, 280), r.range(GY + 10, H - 6), r.range(10, 24), 1.5, '#c9d6e0', 'opacity="0.25"');
  }
  if (weather === 'storm') g += L([[r.range(200, 270), 0], [r.range(200, 240), 60], [r.range(220, 250), 64], [r.range(190, 230), 130]], '#fff', 1.6, 'opacity="0.7"');
  if (weather === 'snow') {
    for (let i = 0; i < 70; i++) g += C(r.range(0, W), r.range(0, H), r.range(0.6, 2.2), '#fff', `opacity="${n(r.range(0.4, 0.95))}"`);
    g += R(0, GY - 4, W, 10, '#e8eef2', 'opacity="0.35"');
  }
  if (weather === 'fog') g += `<defs><linearGradient id="${id}fg" x1="0" y1="0" x2="0" y2="1"><stop offset="0.2" stop-color="#cfd2cf" stop-opacity="0"/><stop offset="0.75" stop-color="#cfd2cf" stop-opacity="0.55"/><stop offset="1" stop-color="#cfd2cf" stop-opacity="0.2"/></linearGradient></defs>${R(0, 0, W, H, `url(#${id}fg)`)}`;
  if (weather === 'ash') for (let i = 0; i < 40; i++) g += R(r.range(0, W), r.range(0, H), r.range(1, 2.4), r.range(0.8, 1.6), '#b9a999', `opacity="${n(r.range(0.25, 0.7))}" transform="rotate(${r.int(0, 90)} 150 140)"`);
  return g;
}

// ---------- сюжеты ----------
const SUBJECTS = {
  stranger: (r, p) => figure(150 + r.range(-20, 20), GY + 2, 1.15, p.ink, { coat: r() < 0.6, hood: r() < 0.4, pack: r() < 0.4, flip: r() < 0.5 }),
  walker: (r, p) => figure(150, GY - 6, 0.55, p.ink, { pose: 'walk', pack: true, coat: true }),
  group: (r, p) => {
    let g = '';
    const k = r.int(3, 4);
    for (let i = 0; i < k; i++) g += figure(95 + i * (110 / (k - 1)) + r.range(-6, 6), GY + 2 + r.range(-3, 3), r.range(0.82, 1.05), p.ink, { coat: r() < 0.5, hood: r() < 0.3, child: i === k - 1 && r() < 0.4, flip: i > k / 2, pack: r() < 0.3 });
    return g;
  },
  child: (r, p) => figure(150, GY + 2, 1.2, p.ink, { child: true, pose: r() < 0.5 ? 'stand' : 'raise' }) + dog(200, GY + 2, 0.6, p.ink, { sit: true, flip: true }),
  gunman: (r, p) => figure(140, GY + 2, 1.2, p.ink, { pose: 'rifle', coat: true, hood: r() < 0.5 }),
  soldier: (r, p) => figure(140, GY + 2, 1.2, p.ink, { pose: 'rifle', helmet: true, pack: true }) + figure(80, GY, 0.85, p.ink, { helmet: true }),
  infected: (r, p) => {
    let g = '';
    const k = r.int(1, 3);
    for (let i = 0; i < k; i++) g += figure(110 + i * 45 + r.range(-8, 8), GY + 2 - i * 4, 1.15 - i * 0.18, p.ink, { pose: 'hunch', flip: r() < 0.3, eyes: '#ffd9a0' });
    return g;
  },
  dog: (r, p) => dog(140, GY + 2, 1.4, p.ink, { sit: r() < 0.5 }),
  wolves: (r, p) => dog(150, GY + 2, 1.3, p.ink, { wolf: true, eyes: '#ffcf6a' }) + dog(70, GY - 6, 0.8, p.ink, { wolf: true, eyes: '#ffcf6a' }) + dog(235, GY - 4, 0.9, p.ink, { wolf: true, eyes: '#ffcf6a', flip: true }),
  rats: (r, p) => {
    let g = '';
    for (let i = 0; i < 7; i++) {
      const x = r.range(40, 260), y = GY + r.range(4, 40), s = r.range(1.4, 2.4);
      g += E(x, y - 5 * s, 10 * s, 5 * s, p.ink) + C(x + 9 * s, y - 7 * s, 3.4 * s, p.ink) + `<path d="M${n(x - 9 * s)} ${n(y - 4 * s)} Q ${n(x - 20 * s)} ${n(y)} ${n(x - 26 * s)} ${n(y - 6 * s)}" stroke="${p.ink}" fill="none" stroke-width="${n(1.2 * s)}"/>` + C(x + 10 * s, y - 8 * s, 0.9 * s, p.glow);
    }
    return g;
  },
  crows: (r, p) => {
    let g = deadTree(r, 210, GY + 2, 170, p.ink, 6);
    for (let i = 0; i < 7; i++) g += bird(r.range(40, 260), r.range(40, 140), r.range(0.8, 1.6), p.ink);
    return g + lying(110, GY + 4, 0.9, p.ink);
  },
  body: (r, p) => {
    let g = lying(140, GY + 6, 1.15, p.ink);
    for (let i = 0; i < 4; i++) g += bird(r.range(60, 240), r.range(50, 130), r.range(0.8, 1.4), p.ink);
    return g + R(196, GY - 14, 16, 20, p.ink, 'rx="3"');
  },
  wounded: (r, p) => lying(110, GY + 6, 1.05, p.ink) + figure(200, GY + 4, 1.1, p.ink, { pose: 'kneel', flip: true }),
  car: (r, p) => car(150, GY + 6, 1.6, p.ink, { tilt: r.range(-4, 4) }),
  carLights: (r, p) => car(140, GY + 6, 1.6, p.ink, { wreck: false, lights: p.glow }),
  fire: (r, p) => campfire(150, GY + 6, 1.3, p) + figure(78, GY + 4, 1, p.ink, { pose: 'sit' }) + figure(226, GY + 4, 1, p.ink, { pose: 'sit', flip: true, hood: true }),
  guitar: (r, p) => campfire(215, GY + 6, 0.9, p) + figure(110, GY + 4, 1.25, p.ink, { pose: 'sit' }) + `<g transform="rotate(-28 128 ${GY - 30})">${E(126, GY - 30, 15, 12, p.ink)}${E(144, GY - 30, 11, 9, p.ink)}${C(132, GY - 30, 3.5, p.mid)}${L([[152, GY - 30], [188, GY - 30]], p.ink, 4)}${R(186, GY - 34, 10, 8, p.ink)}</g>`,
  tent: (r, p) => poly([[80, GY + 4], [150, GY - 80], [220, GY + 4]], p.ink) + poly([[140, GY + 4], [150, GY - 40], [160, GY + 4]], p.glow, 'opacity="0.55"') + L([[150, GY - 80], [150, GY - 96]], p.ink, 2) + campfire(240, GY + 6, 0.6, p),
  radio: (r, p) => {
    let g = R(105, GY - 52, 90, 54, p.ink, 'rx="4"') + C(130, GY - 26, 12, p.mid) + C(130, GY - 26, 4, p.ink) + R(155, GY - 40, 30, 8, p.glow, 'opacity="0.8"');
    g += L([[185, GY - 52], [215, GY - 130]], p.ink, 2.5);
    for (let i = 1; i <= 3; i++) g += `<path d="M${215 - i * 12} ${GY - 130 - i * 6} Q 215 ${GY - 140 - i * 14} ${215 + i * 12} ${GY - 130 - i * 6}" fill="none" stroke="${p.glow}" stroke-width="2" opacity="${1 - i * 0.25}"/>`;
    return g + figure(70, GY + 4, 1, p.ink, { pose: 'sit' });
  },
  tower: (r, p) => lattice(150, GY + 4, 200, 70, p.ink, p.glow),
  crate: (r, p) => {
    let g = '';
    const boxes = [[100, GY - 40, 50, 42], [150, GY - 36, 44, 38], [118, GY - 74, 40, 34]];
    for (const [x, y, w, h] of boxes) g += R(x, y, w, h, p.ink) + L([[x + 3, y + 3], [x + w - 3, y + h - 3]], p.mid, 2) + L([[x + w - 3, y + 3], [x + 3, y + h - 3]], p.mid, 2);
    return g + figure(225, GY + 2, 0.95, p.ink, { flip: true, coat: true });
  },
  building: (r, p) => {
    let g = poly([[80, GY + 4], [80, GY - 150], [130, GY - 160], [150, GY - 120], [176, GY - 140], [220, GY - 128], [220, GY + 4]], p.ink);
    for (let y = GY - 130; y < GY - 10; y += 22) for (let x = 92; x < 210; x += 22) if (r() < 0.75) g += R(x, y, 10, 13, r() < 0.12 ? p.glow : p.mid, r() < 0.12 ? '' : 'opacity="0.7"');
    return g + figure(240, GY + 4, 0.6, p.ink, { coat: true });
  },
  house: (r, p) => {
    let g = R(90, GY - 70, 120, 74, p.ink) + poly([[80, GY - 70], [150, GY - 120], [220, GY - 70]], p.ink) + R(180, GY - 112, 12, 28, p.ink);
    g += R(110, GY - 52, 22, 24, p.glow, 'opacity="0.85"') + L([[121, GY - 52], [121, GY - 28]], p.ink, 2) + L([[110, GY - 40], [132, GY - 40]], p.ink, 2);
    g += R(160, GY - 40, 22, 44, p.mid);
    for (let x = 40; x < 270; x += 12) if (x < 85 || x > 215) g += L([[x, GY + 4], [x, GY - 18 - (x % 24 ? 0 : 4)]], p.ink, 3);
    return g;
  },
  tree: (r, p) => deadTree(r, 150, GY + 4, 210, p.ink, 8) + pines(r, GY + 6, p.ink, { count: 4, minH: 40, maxH: 60 }),
  door: (r, p) => {
    let g = R(0, 0, W, H, p.ink, 'opacity="0.55"');
    g += R(115, GY - 120, 70, 124, p.mid) + R(122, GY - 113, 56, 117, p.glow, 'opacity="0.9"');
    g += poly([[122, GY + 4], [178, GY + 4], [250, H], [60, H]], p.glow, 'opacity="0.25"');
    return g + figure(150, GY + 4, 0.95, p.ink, { coat: true });
  },
  trader: (r, p) => {
    let g = figure(110, GY + 2, 1.1, p.ink, { coat: true, hood: true, pack: true });
    g += R(150, GY - 46, 70, 34, p.ink, 'rx="3"') + C(162, GY - 6, 9, p.ink) + C(208, GY - 6, 9, p.ink) + L([[150, GY - 40], [128, GY - 58]], p.ink, 3);
    g += poly([[156, GY - 46], [170, GY - 70], [186, GY - 46]], p.ink) + R(190, GY - 62, 22, 16, p.ink);
    return g + R(168, GY - 40, 8, 6, p.glow, 'opacity="0.8"');
  },
  book: (r, p) => glowDisc(150, GY - 60, 110, p.glow, 0.8) + P(`M60 ${GY - 30} Q 105 ${GY - 60} 148 ${GY - 40} L148 ${GY + 10} Q 105 ${GY - 10} 60 ${GY + 20} Z`, p.ink) + P(`M240 ${GY - 30} Q 195 ${GY - 60} 152 ${GY - 40} L152 ${GY + 10} Q 195 ${GY - 10} 240 ${GY + 20} Z`, p.ink),
  eye: (r, p) => {
    let g = glowDisc(150, 105, 120, p.glow, 0.9);
    g += P(`M70 105 Q 150 40 230 105 Q 150 170 70 105 Z`, p.ink) + C(150, 105, 26, p.glow) + C(150, 105, 11, p.ink);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g += L([[150 + Math.cos(a) * 92, 105 + Math.sin(a) * 60], [150 + Math.cos(a) * 112, 105 + Math.sin(a) * 74]], p.glow, 1.5, 'opacity="0.5"'); }
    return g + figure(150, GY + 4, 0.6, p.ink, { coat: true });
  },
  storm: (r, p) => {
    let g = '';
    for (let i = 0; i < 8; i++) g += E(r.range(0, W), r.range(20, 70), r.range(40, 80), r.range(14, 26), p.mid, 'opacity="0.9"');
    g += L([[170, 60], [150, 110], [168, 112], [140, 175]], p.glow, 3) + L([[170, 60], [150, 110], [168, 112], [140, 175]], '#ffffff', 1);
    return g + figure(90, GY + 2, 0.9, p.ink, { coat: true, hood: true });
  },
  snow: (r, p) => {
    let g = '';
    for (let i = 0; i < 60; i++) g += C(r.range(0, W), r.range(0, H), r.range(0.6, 2), '#ffffff', `opacity="${n(r.range(0.3, 0.9))}"`);
    return g + figure(150, GY + 4, 1.05, p.ink, { coat: true, hood: true, pose: 'walk' }) + pines(r, GY + 6, p.ink, { count: 3, minH: 50, maxH: 70 });
  },
  sky: (r, p) => glowDisc(150, 90, 100, p.glow, 1) + C(150, 90, 28, p.glow) + figure(150, GY + 4, 0.55, p.ink, { coat: true }) + deadTree(r, 60, GY + 4, 120, p.ink, 4),
  water: (r, p) => {
    let g = R(0, GY - 2, W, H - GY + 2, p.mid);
    for (let i = 0; i < 18; i++) { const y = GY + 4 + i * 3; g += L([[r.range(20, 120), y], [r.range(160, 280), y]], p.glow, 0.8, `opacity="${n(0.5 - i * 0.025)}"`); }
    return g + P(`M90 ${GY + 2} Q 150 ${GY + 18} 210 ${GY + 2} L 200 ${GY - 2} L 100 ${GY - 2} Z`, p.ink) + figure(150, GY - 2, 0.7, p.ink, { pose: 'sit' });
  },
  hazard: (r, p) => {
    let g = '';
    for (const [x, y, s] of [[110, GY + 4, 1], [150, GY + 6, 1.15], [196, GY + 2, 0.9]]) {
      g += R(x - 14 * s, y - 42 * s, 28 * s, 42 * s, p.ink, `rx="${n(3 * s)}"`) + L([[x - 14 * s, y - 30 * s], [x + 14 * s, y - 30 * s]], p.mid, 2 * s) + L([[x - 14 * s, y - 12 * s], [x + 14 * s, y - 12 * s]], p.mid, 2 * s);
    }
    g += C(150, GY - 22, 8, p.glow) + poly([[150, GY - 22], [143, GY - 34], [157, GY - 34]], p.ink) + poly([[150, GY - 22], [139, GY - 18], [146, GY - 11]], p.ink) + poly([[150, GY - 22], [161, GY - 18], [154, GY - 11]], p.ink);
    g += E(150, GY - 6, 140, 30, p.glow, 'opacity="0.18"');
    return g;
  },
  train: (r, p) => R(70, GY - 76, 160, 70, p.ink, 'rx="10"') + R(84, GY - 64, 30, 22, p.glow, 'opacity="0.7"') + R(124, GY - 64, 30, 22, p.mid) + R(164, GY - 64, 30, 22, p.glow, 'opacity="0.4"') + C(100, GY - 4, 8, p.ink) + C(200, GY - 4, 8, p.ink),
  workbench: (r, p) => {
    let g = R(80, GY - 50, 140, 8, p.ink) + L([[90, GY - 42], [90, GY + 4]], p.ink, 5) + L([[210, GY - 42], [210, GY + 4]], p.ink, 5);
    g += L([[110, GY - 50], [110, GY - 74]], p.ink, 4) + R(102, GY - 82, 16, 10, p.ink) + C(170, GY - 62, 12, 'none', `stroke="${p.ink}" stroke-width="4"`) + L([[136, GY - 60], [156, GY - 72]], p.ink, 3);
    for (let i = 0; i < 5; i++) g += L([[82 + i * 30, 70], [82 + i * 30, 96]], p.ink, 1.5) + R(78 + i * 30, 96, 8, 14, p.ink);
    return g + figure(240, GY + 2, 1, p.ink, { flip: true });
  },
  explosion: (r, p) => {
    let g = glowDisc(150, GY - 50, 140, p.glow, 1);
    const pts = [];
    for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2, rr = i % 2 ? 40 : 80 + r.range(-15, 15); pts.push([150 + Math.cos(a) * rr, GY - 50 + Math.sin(a) * rr * 0.8]); }
    g += poly(pts, p.glow, 'opacity="0.85"');
    for (let i = 0; i < 10; i++) g += R(r.range(60, 240), r.range(60, 200), r.range(3, 8), r.range(3, 8), p.ink, `transform="rotate(${r.int(0, 90)} 150 150)"`);
    return g;
  },
  warlord: (r, p) => car(150, GY + 6, 1.7, p.ink) + figure(150, GY - 60, 1.05, p.ink, { coat: true, pose: 'raise' }) + L([[172, GY - 175], [172, GY - 60]], p.ink, 2.5) + poly([[172, GY - 175], [212, GY - 166], [172, GY - 154]], p.ink),
  ship: (r, p) => R(0, GY - 2, W, H - GY + 2, p.mid) + poly([[100, GY], [210, GY], [196, GY + 16], [112, GY + 16]], p.ink) + L([[155, GY], [155, GY - 80]], p.ink, 3) + poly([[157, GY - 78], [200, GY - 8], [157, GY - 8]], p.ink),
  mountain: (r, p) => poly([[20, GY + 4], [120, GY - 140], [160, GY - 100], [190, GY - 120], [290, GY + 4]], p.ink) + poly([[112, GY - 128], [120, GY - 140], [136, GY - 118]], '#ffffff', 'opacity="0.5"') + figure(150, GY + 4, 0.4, p.ink),
  medic: (r, p) => SUBJECTS.wounded(r, p) + R(240, GY - 24, 26, 20, p.ink, 'rx="3"') + R(250, GY - 21, 6, 14, p.glow) + R(246, GY - 17, 14, 6, p.glow),
  hands: (r, p) => figure(105, GY + 2, 1.15, p.ink, { coat: true }) + figure(195, GY + 2, 1.15, p.ink, { flip: true, hood: true }) + C(150, GY - 52, 6, p.glow, 'opacity="0.8"'),
  quiet: (r, p) => figure(150, GY + 4, 1.1, p.ink, { pose: 'sit', hood: true }) + deadTree(r, 236, GY + 4, 140, p.ink, 4),
  gear: (r, p) => {
    let g = '';
    for (const [x, y, rr] of [[130, GY - 50, 34], [186, GY - 30, 22]]) {
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; g += R(x - 5, y - rr - 8, 10, 12, p.ink, `transform="rotate(${n((a * 180) / Math.PI)} ${x} ${y})"`); }
      g += C(x, y, rr, p.ink) + C(x, y, rr * 0.35, p.mid);
    }
    return g;
  },
};

const ICON_SUBJECT = {
  User: 'stranger', UserRound: 'stranger', PersonStanding: 'stranger', Ear: 'stranger', Hand: 'hands', HandHeart: 'hands', HeartHandshake: 'hands', Handshake: 'trader',
  Users: 'group', UsersRound: 'group', Baby: 'child', Laugh: 'child', Smile: 'child', Frown: 'quiet', Angry: 'gunman', MessageCircle: 'stranger', Megaphone: 'group',
  Dog: 'dog', PawPrint: 'wolves', Cat: 'dog', Squirrel: 'rats', Rat: 'rats', Bug: 'rats', Bird: 'crows', Feather: 'crows', Fish: 'water', Waves: 'water',
  Skull: 'infected', Ghost: 'infected', Biohazard: 'hazard', Radiation: 'hazard', FlaskConical: 'hazard', Bone: 'body',
  Crosshair: 'gunman', Target: 'gunman', Swords: 'gunman', Sword: 'gunman', Axe: 'gunman', Gavel: 'gunman', Shield: 'soldier', ShieldAlert: 'soldier', ShieldHalf: 'soldier', HardHat: 'soldier', Siren: 'soldier',
  Car: 'car', CarFront: 'carLights', Truck: 'car', Fuel: 'car', Route: 'walker', Footprints: 'walker', Map: 'walker', MapPin: 'walker', Compass: 'walker', Tractor: 'car',
  Flame: 'fire', Coffee: 'fire', Soup: 'fire', Music: 'guitar', Guitar: 'guitar', Tent: 'tent', Fence: 'house', House: 'house', Castle: 'house',
  Radio: 'radio', RadioTower: 'tower', Antenna: 'tower', SatelliteDish: 'radio', Signal: 'radio', Radar: 'radio', Tv: 'radio', Smartphone: 'radio', Mail: 'book',
  Package: 'crate', Box: 'crate', Archive: 'crate', Vault: 'crate', Gift: 'crate', Backpack: 'crate', Coins: 'trader', Gem: 'trader', Banknote: 'trader', Crown: 'warlord',
  Building2: 'building', Store: 'building', Hospital: 'building', Factory: 'building', Warehouse: 'building', Church: 'building', School: 'building', Landmark: 'building',
  TreePine: 'tree', Trees: 'tree', Shrub: 'tree', Leaf: 'tree', Sprout: 'tree', Apple: 'tree', Cherry: 'tree', Carrot: 'tree', Mountain: 'mountain',
  DoorOpen: 'door', DoorClosed: 'door', Lock: 'door', LockOpen: 'door', Key: 'door', KeyRound: 'door',
  CloudLightning: 'storm', CloudRain: 'storm', Wind: 'storm', CloudFog: 'quiet', CloudSnow: 'snow', Snowflake: 'snow',
  Moon: 'sky', MoonStar: 'sky', Sun: 'sky', Sunrise: 'sky', Sunset: 'sky', Star: 'sky',
  Eye: 'eye', Sparkles: 'eye', Brain: 'eye', Puzzle: 'eye',
  BookOpen: 'book', Scroll: 'book', ScrollText: 'book', Hourglass: 'quiet', Clock: 'quiet', Watch: 'quiet', Calendar: 'quiet', Glasses: 'book',
  Heart: 'medic', HeartPulse: 'medic', Stethoscope: 'medic', Bandage: 'medic', Pill: 'medic', Syringe: 'medic', BriefcaseMedical: 'medic', Activity: 'medic',
  Hammer: 'workbench', Wrench: 'workbench', Construction: 'workbench', Cog: 'gear', CircuitBoard: 'gear', Cpu: 'gear', Battery: 'gear',
  Bomb: 'explosion', Zap: 'explosion', TriangleAlert: 'explosion', OctagonAlert: 'explosion', TrainFront: 'train', Ship: 'ship',
  Dices: 'crate', Flag: 'warlord', Beef: 'fire', Ham: 'fire', Drumstick: 'fire', Candy: 'crate', Wine: 'fire', Cigarette: 'quiet', Flashlight: 'door', Binoculars: 'walker',
};

const DECK_SCENE = { camp: 'camp', sortie: 'road', story: 'plain', suburbs: 'suburbs', supermarket: 'city', hospital: 'city', police: 'city', forest: 'forest', factory: 'industrial', military: 'industrial', metro: 'tunnel', tower: 'field' };

function backdrop(scene, r, p) {
  const glowX = r.range(60, 240), glowY = r.range(70, 150);
  let s = glowDisc(glowX, glowY + 30, 150, p.glow, 0.55);
  if (r() < 0.55) s += C(glowX, glowY, r.range(10, 20), p.glow, 'opacity="0.85"');
  switch (scene) {
    case 'city':
      s += `<g opacity="0.55">${skyline(r, GY - 30, p.far, { minH: 30, maxH: 110 })}</g>` + skyline(r, GY + 2, p.mid, { minH: 30, maxH: 150, windows: p.glow });
      break;
    case 'camp':
      s += `<g opacity="0.5">${skyline(r, GY - 20, p.far, { minH: 20, maxH: 80 })}</g>`;
      for (let x = 4; x < W; x += r.range(7, 12)) s += L([[x, GY + 2], [x + r.range(-2, 2), GY - r.range(14, 26)]], p.mid, 3);
      s += L([[0, GY - 12], [W, GY - 14]], p.mid, 1.5);
      break;
    case 'suburbs':
      s += `<g opacity="0.55">${pines(r, GY - 10, p.far, { count: 14, minH: 20, maxH: 40 })}</g>` + houses(r, GY + 2, p.mid, p.glow);
      break;
    case 'forest':
      s += `<g opacity="0.5">${pines(r, GY - 24, p.far, { count: 30, minH: 30, maxH: 70 })}</g>` + pines(r, GY + 2, p.mid, { count: 16, minH: 60, maxH: 140 });
      break;
    case 'industrial':
      s += `<g opacity="0.6">${industrial(r, GY - 10, p.far, p.glow)}</g>`;
      break;
    case 'tunnel':
      return tunnel(r, p);
    case 'field':
      s += `<g opacity="0.6">${P(ridge(r, GY - 30, 30, 30), p.far)}</g>` + lattice(r.range(40, 260), GY - 20, 150, 40, p.far, p.glow);
      break;
    case 'road':
      s += `<g opacity="0.55">${skyline(r, GY - 6, p.far, { minH: 10, maxH: 50, broken: 0.6 })}</g>` + `<g>${deadTree(r, r.range(20, 60), GY + 2, 90, p.mid, 3)}</g>`;
      break;
    default:
      s += `<g opacity="0.55">${P(ridge(r, GY - 18, 26, 26), p.far)}</g>`;
  }
  return s;
}

/**
 * @param {{id:string, icon?:string, deck?:string, tone?:string, subject?:string, scene?:string, weather?:string, night?:boolean}} o
 */
export function art(o) {
  const r = rng(hash(o.id || 'x'));
  const p = PALETTES[o.tone] || PALETTES.neutral;
  const id = 'a' + uidN++;
  const scene = o.scene || DECK_SCENE[o.deck] || 'plain';
  const subjectKey = o.subject || ICON_SUBJECT[o.icon] || 'stranger';
  const subject = SUBJECTS[subjectKey] || SUBJECTS.stranger;
  let s = `<svg class="art" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">`;
  s += `<defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky[0]}"/><stop offset="0.62" stop-color="${p.sky[1]}"/><stop offset="0.86" stop-color="${p.sky[2]}"/></linearGradient>
    <linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.fog}" stop-opacity="0"/><stop offset="0.5" stop-color="${p.fog}" stop-opacity="0.35"/><stop offset="1" stop-color="${p.fog}" stop-opacity="0"/></linearGradient>
    <radialGradient id="${id}v" cx="0.5" cy="0.45" r="0.75"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.65"/></radialGradient></defs>`;
  s += R(0, 0, W, H, `url(#${id}s)`);
  s += backdrop(scene, r, p);
  s += R(0, GY - 40, W, 60, `url(#${id}f)`);
  if (scene !== 'tunnel') s += P(ridge(r, GY, 6, 18), p.ink);
  s += `<g class="subject">${subject(r, p)}</g>`;
  // предметы переднего плана
  if (scene !== 'tunnel') s += props(r, p);
  // мусор и обломки
  if (scene !== 'tunnel') for (let i = 0; i < 7; i++) { const x = r.range(0, W); s += poly([[x, H], [x + r.range(2, 10), H - r.range(6, 20)], [x + r.range(12, 30), H]], p.ink); }
  // погода и время суток
  s += weatherLayer(r, o.weather, o.night, p, id);
  if (!o.weather || o.weather === 'ash' || o.weather === 'clear') for (let i = 0; i < 26; i++) s += C(r.range(0, W), r.range(0, GY), r.range(0.4, 1.4), p.glow, `opacity="${n(r.range(0.15, 0.6))}"`);
  s += R(0, 0, W, H, `url(#${id}v)`);
  s += `<rect width="${W}" height="${H}" fill="url(#halftone)" opacity="0.2"/>`;
  return s + '</svg>';
}

// Общие определения (полутон) — один раз на документ
export function installArtDefs() {
  if (document.getElementById('art-defs')) return;
  const d = document.createElement('div');
  d.innerHTML = `<svg id="art-defs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <pattern id="halftone" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="1" cy="1" r="0.75" fill="#000"/></pattern>
  </defs></svg>`;
  document.body.appendChild(d.firstChild);
}

export { ICON_SUBJECT };
