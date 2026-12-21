// Синтез звуков в массивы сэмплов. Чистые функции без WebAudio: их можно отрисовать и измерить в Node.
// Правила, чтобы звук не раздражал: никакого сырого белого шума, мягкие атаки (от 1 мс),
// спад верхов, фоновые петли по 18–24 с без слышимого шва.

export const BED_SR = 24000; // фон: выше 12 кГц ничего нет, так мягче и легче для памяти
export const SFX_SR = 32000;

const TAU = Math.PI * 2;
export const rngFrom = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const logRand = (r, a, b) => a * (b / a) ** r();

// ---------- кирпичики ----------
function pink(n, r) {
  const d = new Float32Array(n);
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < n; i++) {
    const w = r() * 2 - 1;
    b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913;
    d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2;
  }
  return d;
}

function brown(n, r) {
  const d = new Float32Array(n);
  let l = 0;
  for (let i = 0; i < n; i++) { l = (l + 0.02 * (r() * 2 - 1)) / 1.008; d[i] = l * 3; }
  return d;
}

// RBJ-фильтры, обработка на месте
function filt(d, sr, type, f, q = 0.707) {
  const w = TAU * Math.min(f, sr * 0.45) / sr, c = Math.cos(w), al = Math.sin(w) / (2 * q);
  let b0, b1, b2;
  if (type === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; } else if (type === 'hp') { b1 = -(1 + c); b0 = b2 = -b1 / 2; } else { b0 = al; b1 = 0; b2 = -al; }
  const a0 = 1 + al, a1 = -2 * c / a0, a2 = (1 - al) / a0;
  b0 /= a0; b1 /= a0; b2 /= a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < d.length; i++) {
    const x = d[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y; d[i] = y;
  }
  return d;
}

// то же для готовой петли: разгон на её хвосте, чтобы на стыке не было щелчка
function filtLoop(d, sr, type, f, q) {
  const pre = Math.floor(sr * 0.25), x = new Float32Array(d.length + pre);
  x.set(d.subarray(d.length - pre)); x.set(d, pre);
  return filt(x, sr, type, f, q).slice(pre);
}

// фильтр с плывущей частотой (два однополюсных подряд)
function sweepLp(d, sr, cut) {
  let a = 0, b = 0, k = 0;
  for (let i = 0; i < d.length; i++) {
    if (i % 32 === 0) k = 1 - Math.exp(-TAU * cut(i / sr) / sr);
    a += (d[i] - a) * k; b += (a - b) * k; d[i] = b;
  }
  return d;
}

// хвост вплавляется в начало: петля без шва
function seamless(d, n, fade) {
  const out = d.slice(0, n);
  for (let i = 0; i < fade; i++) { const p = (i / fade) * Math.PI / 2; out[i] = d[i] * Math.sin(p) + d[n + i] * Math.cos(p); }
  return out;
}

// медленная случайная волна 0..1, целое число периодов на петлю
function drift(r, T, cycles) {
  const p = cycles.map((c) => [c, r() * TAU, 0.6 + r() * 0.4]);
  const sum = p.reduce((a, x) => a + x[2], 0);
  return (t) => 0.5 + 0.5 * p.reduce((a, [c, ph, g]) => a + g * Math.sin(TAU * c * t / T + ph), 0) / sum;
}

function level(chs, rms) {
  let s = 0, n = 0;
  for (const c of chs) { for (let i = 0; i < c.length; i++) s += c[i] * c[i]; n += c.length; }
  const k = rms / Math.sqrt(s / n || 1);
  for (const c of chs) for (let i = 0; i < c.length; i++) c[i] *= k;
  return chs;
}

function peak(d, p) {
  let m = 0;
  for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i]));
  const k = p / (m || 1);
  const f = Math.min(d.length, 400);
  for (let i = 0; i < d.length; i++) d[i] *= k * Math.min(1, (d.length - i) / f);
  return d;
}

// затухающий тон с мягкой атакой; bend — куда уходит высота. wrap — для петель
function ping(chs, sr, at, f, dec, amp, { pan = 0, bend = 1, att = 0.001, wrap = false } = {}) {
  const n = chs[0].length, len = Math.floor(sr * (dec * 6 + att)), i0 = Math.floor(at * sr);
  const gl = chs.length > 1 ? Math.cos((pan + 1) * Math.PI / 4) : 1, gr = Math.sin((pan + 1) * Math.PI / 4);
  let ph = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    ph += TAU * f * (1 + (bend - 1) * (1 - Math.exp(-t / dec))) / sr;
    const v = amp * Math.sin(ph) * (t < att ? 0.5 - 0.5 * Math.cos(Math.PI * t / att) : Math.exp(-(t - att) / dec));
    let j = i0 + i;
    if (j >= n) { if (!wrap) break; j %= n; }
    chs[0][j] += v * gl;
    if (chs.length > 1) chs[1][j] += v * gr;
  }
}

// ---------- фоновые петли ----------
// Дождь по навесу: тёмный шелест + тысячи отдельных капель разного размера
export function rain(seed = 11) {
  const sr = BED_SR, T = 20, n = sr * T, fade = sr * 2, r = rngFrom(seed);
  const both = pink(n + fade, r);
  const chs = [0, 1].map(() => {
    const d = pink(n + fade, r);
    for (let i = 0; i < d.length; i++) d[i] = d[i] * 0.85 + both[i] * 0.4;
    filt(d, sr, 'hp', 380, 0.5); filt(d, sr, 'lp', 3000, 0.5); filt(d, sr, 'lp', 6500, 0.6);
    return seamless(d, n, fade);
  });
  level(chs, 0.05);
  const dens = drift(r, T, [1, 3, 5]);
  for (let i = 0; i < 230 * T; i++) { // мелкая морось
    const t = r() * T;
    if (r() > 0.45 + 0.55 * dens(t)) continue;
    ping(chs, sr, t, logRand(r, 900, 4200), 0.0012 + r() * 0.003, 0.02 + 0.08 * r() ** 4, { pan: r() * 1.8 - 0.9, wrap: true });
  }
  for (let i = 0; i < 13 * T; i++) { // крупные капли с края навеса
    ping(chs, sr, r() * T, logRand(r, 380, 1150), 0.01 + r() * 0.02, 0.03 + 0.09 * r() ** 3, { pan: r() * 1.4 - 0.7, bend: 1.12 + r() * 0.3, att: 0.002, wrap: true });
  }
  return { sr, chs: level(chs, 0.06) };
}

// Ветер: только дыхание, без свиста — частота и сила плывут вместе
export function wind(seed = 23) {
  const sr = BED_SR, T = 24, n = sr * T, fade = sr * 3, r = rngFrom(seed);
  const gust = drift(r, T, [1, 2, 5, 7]);
  const chs = [0, 0.35].map((lag) => {
    const g = (t) => gust(t - lag);
    const low = sweepLp(brown(n + fade, r), sr, (t) => 240 + 900 * g(t) ** 1.6);
    const air = filt(filt(pink(n + fade, r), sr, 'lp', 1700, 0.5), sr, 'hp', 340, 0.6);
    filt(low, sr, 'hp', 170, 0.5);
    for (let i = 0; i < low.length; i++) { const k = g(i / sr); low[i] = low[i] * (0.3 + 0.9 * k) + air[i] * 0.2 * k * k; }
    return seamless(low, n, fade);
  });
  return { sr, chs: level(chs, 0.06) };
}

// Костёр: тёплое гудение и редкий треск группами
export function fire(seed = 37) {
  const sr = BED_SR, T = 22, n = sr * T, fade = sr * 2, r = rngFrom(seed);
  const breathe = drift(r, T, [2, 5, 9, 14]);
  const chs = [0, 1].map(() => {
    const d = filt(filt(brown(n + fade, r), sr, 'lp', 520, 0.5), sr, 'hp', 140, 0.5);
    const h = filt(filt(pink(n + fade, r), sr, 'lp', 2400, 0.5), sr, 'hp', 420);
    for (let i = 0; i < d.length; i++) { const k = 0.55 + 0.45 * breathe(i / sr); d[i] = d[i] * k + h[i] * 0.12 * k * k; }
    return seamless(d, n, fade);
  });
  level(chs, 0.026);
  for (let c = 0; c < 2.1 * T; c++) {
    const at = r() * T, pan = r() * 0.8 - 0.4, big = r() < 0.12;
    for (let k = 0, m = 1 + Math.floor(r() * (big ? 7 : 4)); k < m; k++) {
      const t = (at + r() * 0.16) % T, a = (big ? 0.16 : 0.07) * (0.25 + r() ** 2);
      const f = logRand(r, 650, 3000);
      ping(chs, sr, t, f, 0.002 + r() * 0.005, a, { pan, att: 0.0008, wrap: true });
      ping(chs, sr, t, f * 1.63, 0.0015 + r() * 0.002, a * 0.5, { pan, att: 0.0008, wrap: true });
      ping(chs, sr, t, 170 + r() * 90, 0.008, a * 0.5, { pan, wrap: true });
    }
  }
  // сглаживаем самые резкие щелчки: треск должен быть слышен, но не вздрагиваешь
  const soft = chs.map((c) => c.map((v) => 0.13 * Math.tanh(v / 0.13)));
  return { sr, chs: level(soft.map((c) => filtLoop(c, sr, 'lp', 6000, 0.6)), 0.04) };
}

// Ночь: тёплый воздух и далёкие сверчки, каждый со своим темпом
export function night(seed = 41) {
  const sr = BED_SR, T = 24, n = sr * T, fade = sr * 2, r = rngFrom(seed);
  const chs = [0, 1].map(() => seamless(filt(filt(pink(n + fade, r), sr, 'lp', 900, 0.5), sr, 'hp', 200, 0.5), n, fade));
  level(chs, 0.03);
  for (const [f, every, pan, amp] of [[2350, 1.5, -0.6, 0.016], [2620, 2.0, 0.55, 0.012], [2140, 3.0, 0.1, 0.01]]) {
    const vol = drift(r, T, [1, 2, 3]);
    for (let t = 0; t < T - 0.01; t += every) {
      const a = amp * Math.max(0, vol(t) * 1.6 - 0.5);
      if (a <= 0) continue;
      const t0 = t + r() * 0.12;
      for (let p = 0; p < 3; p++) {
        const len = Math.floor(sr * 0.03), i0 = Math.floor((t0 + p * 0.048) * sr);
        for (let i = 0; i < len; i++) {
          const v = a * Math.sin(TAU * f * i / sr) * Math.sin(Math.PI * i / len) ** 2;
          chs[0][(i0 + i) % n] += v * (1 - pan) * 0.7; chs[1][(i0 + i) % n] += v * (1 + pan) * 0.7;
        }
      }
    }
  }
  return { sr, chs: level(chs, 0.03) };
}

// Далёкий гром: несколько перекатов, без удара
export function thunder(seed = 1) {
  const sr = BED_SR, T = 8, n = sr * T, r = rngFrom(seed);
  const rolls = Array.from({ length: 5 }, (_, i) => [0.5 + i * (0.6 + r() * 0.7), 0.5 + r() * 0.5, 0.35 + r() * 0.6]);
  const chs = [0, 0.06].map((lag) => {
    const d = sweepLp(brown(n, r), sr, (t) => 120 + 420 * Math.exp(-t / 1.8));
    for (let i = 0; i < n; i++) {
      const t = i / sr - lag;
      let e = 0;
      for (const [at, w, a] of rolls) e += a * Math.exp(-(((t - at) / w) ** 2));
      d[i] *= e * Math.min(1, (T - i / sr) / 2);
    }
    return filt(d, sr, 'hp', 75, 0.5);
  });
  return { sr, chs: level(chs, 0.07) };
}

// Эхо: стерео, плавный вход, верха гаснут раньше низов
export function impulse(sr, T = 2.8, seed = 5) {
  const r = rngFrom(seed), n = Math.floor(sr * T), pre = Math.floor(sr * 0.018);
  const chs = [0, 1].map(() => {
    const d = new Float32Array(n);
    for (let i = pre; i < n; i++) { const t = (i - pre) / sr; d[i] = (r() * 2 - 1) * Math.exp(-t * 6.9 / T) * Math.min(1, t / 0.03); }
    sweepLp(d, sr, (t) => 500 + 3300 * Math.exp(-t / 0.5));
    return filt(d, sr, 'hp', 160);
  });
  let e = 0;
  for (const v of chs[0]) e += v * v;
  const k = 1 / Math.sqrt(e);
  return chs.map((c) => c.map((v) => v * k));
}

// ---------- инструменты ----------
// Нейлоновая струна (Карплус — Стронг): мягкий щипок пальцем
export function guitar(freq, seed = 7) {
  const sr = SFX_SR, T = Math.min(4.5, 2.6 + 220 / freq), n = Math.floor(sr * T), r = rngFrom(seed + Math.round(freq * 10));
  const P = sr / freq - 0.5, N = Math.floor(P - 0.2), fr = P - N, ap = (1 - fr) / (1 + fr);
  let ex = new Float32Array(N);
  for (let i = 0; i < N; i++) ex[i] = r() * 2 - 1;
  for (let pass = 0; pass < 2; pass++) { // смягчаем щипок по кругу
    let y = 0; const k = 1 - Math.exp(-TAU * (900 + freq * 2.2) / sr);
    for (let i = 0; i < N * 2; i++) { y += (ex[i % N] - y) * k; if (i >= N) ex[i % N] = y; }
  }
  const mean = ex.reduce((a, b) => a + b, 0) / N, pick = Math.floor(N * 0.22);
  const line = ex.map((v, i) => v - mean - 0.7 * (ex[(i + N - pick) % N] - mean));
  const g = 0.001 ** (1 / (freq * (T * 1.25)));
  const d = new Float32Array(n);
  let p = 0, last = 0, x1 = 0, y1 = 0;
  for (let i = 0; i < n; i++) {
    const v = line[p], lp = 0.5 * (v + last); last = v;
    const y = ap * lp + x1 - ap * y1; x1 = lp; y1 = y;
    line[p] = y * g; p = (p + 1) % N;
    d[i] = v * Math.min(1, i / (sr * 0.002));
  }
  const body = filt(d.slice(), sr, 'bp', 210, 1.2);
  filt(d, sr, 'lp', 2600, 0.6);
  for (let i = 0; i < n; i++) d[i] = (d[i] + body[i] * 0.7) * Math.min(1, (T - i / sr) / 0.6);
  return { sr, chs: [peak(filt(d, sr, 'hp', 70), 0.5)] };
}

// Фортепиано под войлоком: без звонкой атаки
export function felt(freq, seed = 9) {
  const sr = SFX_SR, T = 5, n = sr * T, r = rngFrom(seed + Math.round(freq)), d = new Float32Array(n);
  for (let k = 1; k <= 7; k++) {
    const f = freq * k * Math.sqrt(1 + 0.0004 * k * k);
    if (f > 3200) break;
    const dec = 1.5 * (220 / freq) ** 0.4 / k ** 0.8, a = 1 / k ** 2.1;
    for (const det of [0.9994, 1.0006]) {
      const w = TAU * f * det / sr, ph = r() * TAU;
      for (let i = 0; i < n; i++) { const t = i / sr; d[i] += a * Math.sin(w * i + ph) * (1 - Math.exp(-t / 0.006)) * Math.exp(-t / dec); }
    }
  }
  return { sr, chs: [peak(d, 0.5)] };
}

// ---------- звуки действий ----------
const blank = (T) => [new Float32Array(Math.floor(SFX_SR * T))];
const modes = (chs, at, amp, list, att = 0.0012) => list.forEach(([f, dec, a]) => ping(chs, SFX_SR, at, f, dec, a * amp, { att }));
const done = (chs, p, lp = 5000) => ({ sr: SFX_SR, chs: [peak(filt(chs[0], SFX_SR, 'lp', lp, 0.6), p)] });

// шорох: шум с «зерном», как у бумаги (hi выше) или ткани (hi ниже)
function rustle(chs, r, at, dur, lo, hi, amp, grain = 45) {
  const sr = SFX_SR, n = Math.floor(dur * sr), i0 = Math.floor(at * sr);
  const s = filt(filt(pink(n, r), sr, 'hp', lo, 0.6), sr, 'lp', hi, 0.6);
  let g = 0.5, goal = 0.5;
  for (let i = 0; i < n && i0 + i < chs[0].length; i++) {
    if (i % Math.floor(sr / grain) === 0) goal = 0.25 + r() * 0.75;
    g += (goal - g) * 0.004;
    chs[0][i0 + i] += s[i] * amp * g * Math.sin(Math.PI * (i / n) ** 0.7) ** 1.5;
  }
}

const WOOD = [[190, 0.05, 1], [410, 0.032, 0.6], [760, 0.018, 0.35], [1250, 0.009, 0.15]];
const TIN = [[620, 0.07, 0.5], [1130, 0.09, 0.4], [1710, 0.06, 0.2], [2380, 0.035, 0.08]];

export const SFX = {
  tap: (r) => { const c = blank(0.16), k = 0.92 + r() * 0.16; modes(c, 0, 1, [[330 * k, 0.018, 1], [690 * k, 0.01, 0.4], [1280 * k, 0.005, 0.12]]); return done(c, 0.16, 3500); },
  edge: (r) => { const c = blank(0.1); modes(c, 0, 1, [[520 + r() * 40, 0.01, 1], [900, 0.006, 0.3]]); return done(c, 0.07, 3000); },
  slide: (r) => { const c = blank(0.42); rustle(c, r, 0, 0.36, 350, 2400, 1); return done(c, 0.15, 3600); },
  flip: (r) => { const c = blank(0.4); rustle(c, r, 0, 0.2, 450, 2800, 1, 70); const m = blank(0.4); modes(m, 0, 1, [[150, 0.03, 1], [310, 0.018, 0.4]], 0.003); const o = Math.floor(0.15 * SFX_SR); for (let i = 0; i + o < c[0].length; i++) c[0][i + o] += m[0][i] * 0.12; return done(c, 0.13, 3800); },
  item: (r) => { const c = blank(0.5); rustle(c, r, 0, 0.24, 250, 1500, 1.2, 30); modes(c, 0.14, 0.1, WOOD); return done(c, 0.2, 3200); },
  cloth: (r) => { const c = blank(0.75); rustle(c, r, 0, 0.26, 250, 1500, 1, 28); rustle(c, r, 0.28, 0.4, 250, 1300, 0.8, 24); return done(c, 0.2, 3000); },
  eat: (r) => { const c = blank(0.7); modes(c, 0, 0.12, TIN); rustle(c, r, 0.08, 0.3, 250, 1500, 0.9, 30); modes(c, 0.36, 0.07, WOOD); return done(c, 0.17, 3200); },
  drink: (r) => { const c = blank(1); [0, 0.21, 0.44, 0.64].forEach((t, i) => { const f = 250 + r() * 50 + i * 18; ping(c, SFX_SR, t, f, 0.045, 0.5, { bend: 1.7, att: 0.008 }); ping(c, SFX_SR, t + 0.05, f * 1.5, 0.022, 0.2, { bend: 1.5, att: 0.005 }); }); return done(c, 0.17, 2600); },
  craft: (r) => { const c = blank(1); [0, 0.24, 0.5].forEach((t, i) => { modes(c, t, 1 - i * 0.15, WOOD.map(([f, d, a]) => [f * (0.96 + r() * 0.08), d, a])); modes(c, t, 0.16, TIN); }); return done(c, 0.26, 3200); },
  build: (r) => { const c = blank(1.7); [0, 0.32, 0.64, 1.05].forEach((t, i) => { const k = 0.8 - i * 0.03 + r() * 0.05; modes(c, t, 1 - (i % 2) * 0.25, WOOD.map(([f, d, a]) => [f * k, d * 1.5, a]), 0.002); }); rustle(c, r, 1.15, 0.45, 200, 1100, 0.5, 22); return done(c, 0.3, 2800); },
  thud: () => { const c = blank(0.8); ping(c, SFX_SR, 0, 118, 0.09, 1, { bend: 0.6, att: 0.005 }); ping(c, SFX_SR, 0, 205, 0.045, 0.4, { bend: 0.7, att: 0.004 }); return done(c, 0.36, 900); },
  heart: () => { const c = blank(0.8); [[0, 1], [0.27, 0.65]].forEach(([t, a]) => { ping(c, SFX_SR, t, 84, 0.055, a, { bend: 0.68, att: 0.012 }); ping(c, SFX_SR, t, 172, 0.034, a * 0.55, { bend: 0.7, att: 0.01 }); }); return done(c, 0.32, 500); },
  step: (r) => { const c = blank(0.32); ping(c, SFX_SR, 0.01, 105, 0.03, 0.3, { bend: 0.7, att: 0.006 }); for (let i = 0; i < 26; i++) ping(c, SFX_SR, 0.01 + r() ** 1.6 * 0.17, logRand(r, 380, 1700), 0.002 + r() * 0.004, 0.12 * (0.3 + r())); return done(c, 0.17, 2800); },
  owl: () => { const sr = SFX_SR, c = blank(2.4); for (const [t0, len, f] of [[0, 0.34, 372], [0.62, 0.2, 366], [0.94, 0.8, 358]]) { let ph = 0; for (let i = 0; i < len * sr; i++) { const x = i / (len * sr); ph += TAU * f * (1 + 0.035 * Math.sin(Math.PI * x)) / sr; c[0][Math.floor(t0 * sr) + i] += (Math.sin(ph) + 0.12 * Math.sin(ph * 2)) * Math.sin(Math.PI * x) ** 1.3; } } return done(c, 0.1, 1200); },
};
