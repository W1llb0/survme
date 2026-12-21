// Измеряет синтезированные звуки: node scripts/sound-check.mjs [папка для wav]
// Смотрим громкость, пик, «центр» спектра и долю энергии выше 3 и 6 кГц (шипение), шов петель, строй нот.
import fs from 'node:fs';
import path from 'node:path';
import * as S from '../src/ui/synth.js';

const N = 4096;
const hann = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) for (let i = 0; i < n; i += len) for (let k = 0; k < len / 2; k++) {
    const a = (-2 * Math.PI * k) / len, c = Math.cos(a), s = Math.sin(a), p = i + k, q = p + len / 2;
    const x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c;
    re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y;
  }
}
export function measure(d, sr) {
  let sq = 0, pk = 0;
  for (const v of d) { sq += v * v; pk = Math.max(pk, Math.abs(v)); }
  const P = new Float64Array(N / 2);
  for (let o = 0; o < Math.max(1, d.length - N / 2); o += N / 2) {
    const re = new Float64Array(N), im = new Float64Array(N);
    for (let i = 0; i < N; i++) re[i] = (d[o + i] || 0) * hann[i];
    fft(re, im);
    for (let k = 0; k < N / 2; k++) P[k] += re[k] ** 2 + im[k] ** 2;
  }
  let tot = 0, cen = 0, h3 = 0, h6 = 0;
  P.forEach((p, k) => { const f = (k * sr) / N; tot += p; cen += p * f; if (f > 3000) h3 += p; if (f > 6000) h6 += p; });
  const db = (x) => (20 * Math.log10(x || 1e-9)).toFixed(1);
  return { rms: db(Math.sqrt(sq / d.length)), peak: db(pk), centroid: Math.round(cen / tot), 'выше 3к, %': +((100 * h3) / tot).toFixed(1), 'выше 6к, %': +((100 * h6) / tot).toFixed(2) };
}
function wav(file, { sr, chs }) {
  const n = chs[0].length, c = chs.length, b = Buffer.alloc(44 + n * c * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * c * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(c, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * c * 2, 28); b.writeUInt16LE(c * 2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * c * 2, 40);
  for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, chs[k][i])) * 32767), 44 + (i * c + k) * 2);
  fs.writeFileSync(file, b);
}
const out = process.argv[2];
if (out) fs.mkdirSync(out, { recursive: true });
const table = {};
const add = (name, s) => { if (s.chs.some((c) => c.some((v) => !Number.isFinite(v)))) throw new Error(`${name}: NaN`); table[name] = measure(s.chs[0], s.sr); if (out) wav(path.join(out, name + '.wav'), s); };
for (const k of ['rain', 'wind', 'fire', 'night', 'thunder']) {
  const s = S[k]();
  add(k, s);
  if (k === 'thunder') continue;
  const d = s.chs[0], n = d.length; // шов: скачок на стыке против обычного шага между сэмплами
  let step = 0; for (let i = 1; i < n; i++) step += (d[i] - d[i - 1]) ** 2;
  table[k]['шов/шаг'] = +(Math.abs(d[0] - d[n - 1]) / Math.sqrt(step / n)).toFixed(1);
}
for (const [k, f] of Object.entries(S.SFX)) add(k, f(S.rngFrom(3)));
for (const m of [40, 45, 52, 60, 64, 69]) {
  const f = 440 * 2 ** ((m - 69) / 12);
  for (const inst of ['guitar', 'felt']) {
    const s = S[inst](f); add(`${inst}${m}`, s);
    const d = s.chs[0].subarray(3200, 3200 + 16384), corr = (L) => { let a = 0; for (let i = 0; i < 12000; i++) a += d[i] * d[i + L]; return a; };
    const L0 = Math.round(s.sr / f); let best = L0;
    for (let L = L0 - 6; L <= L0 + 6; L++) if (corr(L) > corr(best)) best = L;
    const a = corr(best - 1), b = corr(best), c = corr(best + 1), L = best + (0.5 * (a - c)) / (a - 2 * b + c);
    table[`${inst}${m}`]['строй, центы'] = Math.round(1200 * Math.log2(s.sr / L / f));
  }
}
console.table(table);
