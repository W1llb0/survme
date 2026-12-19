// Детерминированный ГСЧ (mulberry32). Состояние хранится в сохранении забега.
export function rngNext(state) {
  state.rng = (state.rng + 0x6d2b79f5) >>> 0;
  let t = state.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const randInt = (s, a, b) => a + Math.floor(rngNext(s) * (b - a + 1));

export function pickWeighted(s, list, weightOf) {
  let total = 0;
  for (const x of list) total += weightOf(x);
  if (total <= 0) return null;
  let r = rngNext(s) * total;
  for (const x of list) {
    r -= weightOf(x);
    if (r <= 0) return x;
  }
  return list[list.length - 1];
}
