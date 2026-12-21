// Звук игры: фоновые петли, музыка, действия. Сами звуки рисует synth.js, здесь — сведение и логика.
// Работает офлайн, без аудиофайлов. Фон тихий и непрерывный, музыка приходит и уходит, частые звуки — самые тихие.
import * as synth from './synth.js';

const midi = (n) => 440 * 2 ** ((n - 69) / 12);
const AMB = 0.4; // фон всегда заметно тише действий
// Ползунок → усиление. Слух логарифмический, поэтому степень; у каналов 70 — исходное сведение, выше — громче
const level = (ch, v) => (v / (ch === 'master' ? 100 : 70)) ** 1.7;
const pick = (a) => a[Math.floor(Math.random() * a.length)];

// Аккорды для перебора: бас, середина, верх. Мелодия — [доля, нота]
const CH = {
  Am: { b: 45, m: [52, 57], h: [60, 64] }, F: { b: 41, m: [48, 57], h: [60, 64] }, C: { b: 48, m: [52, 55], h: [60, 64] },
  G: { b: 43, m: [50, 55], h: [59, 62] }, Dm: { b: 50, m: [57, 60], h: [62, 65] }, Em: { b: 40, m: [47, 52], h: [59, 64] },
};
const THEMES = [
  [['Am', [[0, 64], [2, 60], [3, 59]]], ['F', [[0, 57], [2, 60]]], ['C', [[0, 64], [1.5, 67], [3, 64]]], ['G', [[0, 62], [2, 59]]]],
  [['Dm', [[0, 65], [2, 62]]], ['Am', [[0, 64], [3, 60]]], ['F', [[0, 60], [2, 57], [3, 59]]], ['Em', [[0, 59]]]],
  [['F', [[0, 60], [1.5, 64]]], ['C', [[0, 67], [2, 64]]], ['Dm', [[0, 62], [2, 65], [3, 64]]], ['Am', [[0, 60]]]],
];
// Вылазка: долгие аккорды и одинокие ноты
const ROAD = [{ pad: [45, 52, 60], n: [69, 64, 72, 71] }, { pad: [41, 48, 57], n: [64, 69, 67] }, { pad: [38, 45, 53], n: [65, 69, 64] }, { pad: [40, 47, 55], n: [64, 59, 67] }];

class Audio {
  constructor() {
    this.ctx = null;
    this.vol = { master: 100, music: 70, amb: 70, sfx: 70 };
    this.mode = 'camp';
    this.weather = 'clear';
    this.night = false;
    this.threat = 0;
    this.raw = {}; // отрисованные сэмплы
    this.buf = {}; // они же как AudioBuffer
    this.beds = {};
    this.last = {};
    this.stinger = 0;
  }

  get enabled() { return this.vol.master > 0; }
  get music() { return this.vol.music > 0; }
  get ambience() { return this.vol.amb > 0; }

  // Рисуем звуки заранее, по одному в простое, чтобы первое касание не подвисало
  prewarm() {
    const jobs = [...Object.keys(synth.SFX).map((k) => () => this.sfx(k)), ...['fire', 'wind', 'night', 'rain'].map((k) => () => this.bedRaw(k))];
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 60));
    const step = () => { const j = jobs.shift(); if (!j) return; j(); idle(step); };
    idle(step);
  }

  bedRaw(k) { return (this.raw[k] ||= synth[k]()); }

  // по 4 варианта на звук: одинаковые щелчки подряд быстро надоедают
  sfx(k) { return (this.raw['s_' + k] ||= Array.from({ length: 4 }, (_, i) => synth.SFX[k](synth.rngFrom(100 + i * 17)))); }

  toBuffer({ sr, chs }) {
    const b = this.ctx.createBuffer(chs.length, chs[0].length, sr);
    chs.forEach((c, i) => b.getChannelData(i).set(c));
    return b;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state !== 'running' && !document.hidden) this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());
    const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    // только страховка от перегруза: обычный звук его не касается, фон не «дышит»
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -7; lim.knee.value = 6; lim.ratio.value = 10; lim.attack.value = 0.003; lim.release.value = 0.2;
    lim.connect(ctx.destination);
    this.out = lim;
    this.master = gain(level('master', this.vol.master), lim);
    const rev = ctx.createConvolver();
    rev.normalize = false;
    rev.buffer = this.toBuffer({ sr: ctx.sampleRate, chs: synth.impulse(ctx.sampleRate) });
    rev.connect(this.master);
    const bus = (v, send) => { const g = gain(v, this.master); g.connect(gain(send, rev)); return g; };
    this.sfxBus = bus(0, 0.16);
    this.farBus = bus(0, 0.9);
    this.ambBus = gain(0, this.master);
    this.musicBus = bus(0, 0.45);
    this.busOf = { master: [[this.master, 1]], music: [[this.musicBus, 1]], amb: [[this.ambBus, AMB], [this.farBus, 1]], sfx: [[this.sfxBus, 0.9]] };
    for (const ch of ['music', 'amb', 'sfx']) this.busOf[ch].forEach(([g, base]) => { g.gain.value = base * level(ch, this.vol[ch]); });
    // навес над лагерем приглушает погоду
    this.roof = ctx.createBiquadFilter();
    this.roof.type = 'lowpass';
    this.roof.frequency.value = 2200;
    this.roof.Q.value = 0.4;
    this.roof.connect(this.ambBus);
    this.startTension();
    this.phrase = gain(1, this.musicBus);
    this.nextBar = ctx.currentTime + 4;
    this.bar = 0;
    this.song = null;
    this.nextFar = ctx.currentTime + 12;
    this.nextBeat = 0;
    setInterval(() => this.tick(), 400);
    // свернули игру — тишина
    document.addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend(); else ctx.resume(); });
    this.applyEnv();
  }

  // ---------- фон ----------
  bed(k, vol, tc = 2.5) {
    let b = this.beds[k];
    if (!b) {
      if (vol <= 0) return;
      b = this.beds[k] = { g: this.ctx.createGain(), vol };
      b.g.gain.value = 0;
      b.g.connect(k === 'rain' || k === 'wind' ? this.roof : this.ambBus);
      setTimeout(() => { // отрисовка не должна задерживать касание
        const src = this.ctx.createBufferSource();
        src.buffer = this.toBuffer(this.bedRaw(k));
        src.loop = true;
        src.connect(b.g);
        src.start(0, Math.random() * src.buffer.duration);
        b.g.gain.setTargetAtTime(b.vol, this.ctx.currentTime, 2.5);
        b.on = true;
      }, 30);
      return;
    }
    if (b.vol === vol) return;
    b.vol = vol;
    if (b.on) b.g.gain.setTargetAtTime(vol, this.ctx.currentTime, tc);
  }

  setEnv({ mode, weather, night }) {
    if (mode && mode !== this.mode) { this.mode = mode; this.cutMusic(); }
    if (weather) this.weather = weather;
    if (night !== undefined) this.night = night;
    this.applyEnv();
  }

  setThreat(t) {
    if (t === this.threat) return;
    this.threat = t;
    this.applyEnv();
  }

  applyEnv() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, w = this.weather, out = this.mode === 'sortie';
    const wet = w === 'rain' ? 0.62 : w === 'storm' ? 0.8 : 0;
    const air = { clear: 0.2, rain: 0.16, fog: 0.12, snow: 0.42, storm: 0.6, ash: 0.62 }[w] ?? 0.2;
    this.bed('rain', wet);
    this.bed('wind', air * (out ? 1.35 : 1));
    this.bed('fire', out ? 0 : 0.8, 1.2);
    this.bed('night', this.night && !wet && w !== 'snow' && w !== 'ash' ? 0.6 : 0);
    this.roof.frequency.setTargetAtTime(out ? 6500 : 2200, t, 1);
    const k = out ? Math.max(0, Math.min(1, (this.threat - 25) / 75)) : 0;
    this.tension.gain.setTargetAtTime(0.09 * k, t, 2);
  }

  // Угроза: низкая тёплая квинта, которая медленно дышит. Ближе к засаде — тихое сердце (см. tick)
  startTension() {
    const ctx = this.ctx;
    this.tension = ctx.createGain();
    this.tension.gain.value = 0;
    this.tension.connect(this.ambBus);
    [[55, 0.8, 0.07], [110, 0.6, 0.11], [110.4, 0.4, 0.05], [164.8, 0.3, 0.083]].forEach(([f, a, rate]) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
      o.frequency.value = f; g.gain.value = a * 0.6; l.frequency.value = rate; lg.gain.value = a * 0.4;
      l.connect(lg).connect(g.gain);
      o.connect(g).connect(this.tension);
      o.start(); l.start();
    });
  }

  // ---------- проигрывание ----------
  shot(raw, { vol = 1, when = 0, rate = 1, pan = 0, bus, key } = {}) {
    const ctx = this.ctx, src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = key ? (this.buf[key] ||= this.toBuffer(raw)) : this.toBuffer(raw);
    src.playbackRate.value = rate;
    g.gain.value = vol;
    let node = src.connect(g);
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; node = node.connect(p); }
    node.connect(bus || this.sfxBus);
    src.start(Math.max(ctx.currentTime, when));
  }

  hit(k, { vol = 1, delay = 0, pan = 0, bus } = {}) {
    const i = Math.floor(Math.random() * 4);
    this.shot(this.sfx(k)[i], { key: `${k}${i}`, vol: vol * (0.88 + Math.random() * 0.2), rate: 0.97 + Math.random() * 0.06, when: this.ctx.currentTime + delay, pan, bus });
  }

  note(inst, n, { vol = 0.16, at = this.ctx.currentTime, pan = 0, bus } = {}) {
    const key = inst + n;
    this.shot((this.raw[key] ||= synth[inst](midi(n))), { key, vol, when: at, pan, bus });
  }

  // ---------- музыка ----------
  cutMusic() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, old = this.phrase;
    old.gain.setTargetAtTime(0, t, 0.7);
    setTimeout(() => old.disconnect(), 6000);
    this.phrase = this.ctx.createGain();
    this.phrase.connect(this.musicBus);
    this.song = null;
    this.bar = 0;
    this.nextBar = t + 5;
  }

  tick() {
    const ctx = this.ctx;
    if (ctx.state !== 'running' || !this.enabled) return;
    const t = ctx.currentTime;
    if (this.nextBar < t + 0.6) {
      if (this.nextBar < t) this.nextBar = t + 0.1;
      this.nextBar += this.music ? (this.mode === 'sortie' ? this.roadBar(this.nextBar) : this.campBar(this.nextBar)) : 4;
    }
    // редкие звуки вдалеке
    if (this.nextFar < t) {
      this.nextFar = t + 25 + Math.random() * 40;
      if (this.ambience) {
        if (this.weather === 'storm') { this.nextFar = t + 18 + Math.random() * 25; this.shot(synth.thunder(Math.random() * 1e6), { vol: 0.5 + Math.random() * 0.3, bus: this.ambBus }); }
        else if (this.night && this.weather !== 'rain') this.hit('owl', { vol: 0.3, pan: pick([-0.7, 0.6]), bus: this.farBus });
      }
    }
    if (this.mode === 'sortie' && this.threat >= 75 && this.nextBeat < t) {
      const k = (this.threat - 75) / 25;
      this.nextBeat = t + 2.1 - k * 0.8;
      this.hit('heart', { vol: 0.3 + k * 0.25 });
      this.last.heart = t;
    }
  }

  // Перебор у костра: тема, повтор другой темы, последний аккорд — и долгая тишина под огонь
  campBar(at) {
    const beat = this.night ? 1.02 : 0.92;
    if (!this.song) this.song = [...pick(THEMES), ...pick(THEMES)];
    const human = () => Math.random() * 0.018;
    const g = (n, b, vol) => this.note('guitar', n, { vol: vol * (0.85 + Math.random() * 0.25), at: at + b * beat + human(), pan: (n - 56) / 60, bus: this.phrase });
    if (this.bar >= this.song.length) {
      [45, 52, 57, 60, 64].forEach((n, i) => g(n, i * 0.09, 0.13));
      this.song = null;
      this.bar = 0;
      return 28 + Math.random() * 30;
    }
    const [name, tune] = this.song[this.bar++];
    const c = CH[name];
    g(c.b, 0, 0.17);
    [[0.5, c.m[0]], [1, c.m[1]], [1.5, c.h[0]], [2, c.m[0]], [2.5, c.m[1]], [3, c.h[0]], [3.5, c.m[1]]].forEach(([b, n]) => {
      if (!tune.some(([x]) => x === b) && Math.random() < 0.72) g(n, b, 0.075);
    });
    tune.forEach(([b, n]) => g(n, b, 0.18));
    return 4 * beat;
  }

  roadBar(at) {
    const c = ROAD[this.bar++ % ROAD.length], ctx = this.ctx, len = 13;
    c.pad.forEach((n, i) => {
      for (const det of [-3, 3]) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = midi(n); o.detune.value = det;
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(0.018 - i * 0.003, at + 5);
        g.gain.setValueAtTime(0.018 - i * 0.003, at + len - 2);
        g.gain.linearRampToValueAtTime(0, at + len + 4);
        o.connect(g).connect(this.phrase);
        o.start(at); o.stop(at + len + 4.1);
      }
    });
    // чем выше угроза, тем меньше нот: музыка затихает и слышно дорогу
    const count = this.threat >= 60 ? 1 : 2 + (Math.random() < 0.4 ? 1 : 0);
    for (let k = 0; k < count; k++) this.note('felt', c.n[k % c.n.length], { vol: 0.1, at: at + 2 + k * 3.4 + Math.random() * 0.7, pan: Math.random() * 0.5 - 0.25, bus: this.phrase });
    return len;
  }

  // ---------- действия ----------
  whoosh(dir = 1) {
    if (this.ctx && this.enabled) this.hit('slide', { vol: 0.6, pan: dir * 0.35 });
  }

  play(name) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    if (t - (this.last[name] ?? -9) < 0.07) return;
    if (name === 'heart' && t - (this.last.heart ?? -9) < 1) return;
    this.last[name] = t;
    // музыкальные акценты не накладываются друг на друга
    const strum = (inst, notes, gap, vol, delay = 0) => {
      if (t < this.stinger) return;
      this.stinger = t + 0.6;
      notes.forEach((n, i) => this.note(inst, n, { vol, at: t + delay + i * gap, pan: i * 0.08 - 0.15, bus: this.sfxBus }));
    };
    switch (name) {
      case 'good': strum('guitar', [60, 64, 67], 0.1, 0.24); break;
      case 'bad': this.hit('thud', { vol: 0.7 }); strum('guitar', [52, 45], 0.17, 0.26, 0.05); break;
      case 'day': strum('guitar', [48, 55, 60, 64, 67], 0.075, 0.2, 0.1); break;
      case 'win': strum('guitar', [48, 55, 60, 64, 67, 72], 0.2, 0.24); break;
      case 'death': this.cutMusic(); this.nextBar = t + 14; this.hit('thud', { vol: 0.8 }); strum('felt', [69, 64, 60, 57, 45], 0.95, 0.2, 0.7); break;
      case 'threat': strum('felt', [45, 52, 53], 0.22, 0.24); break;
      case 'calm': strum('felt', [57, 64], 0.2, 0.14); break;
      case 'item': this.hit('item', { delay: t < this.stinger ? 0.35 : 0.02 }); break;
      case 'flip': this.hit('flip', { delay: 0.05, vol: 0.65 }); break;
      case 'tap': this.hit('tap', { vol: 0.65 }); break;
      case 'build': this.hit('build', { vol: 0.8 }); break;
      case 'craft': this.hit('craft', { vol: 0.8 }); break;
      case 'use': this.hit('cloth'); break;
      case 'depart': for (let i = 0; i < 6; i++) this.hit('step', { delay: 0.1 + i * 0.46 + Math.random() * 0.03, vol: 1 - i * 0.14, pan: i % 2 ? 0.15 : -0.15 }); break;
      case 'heart': this.hit('heart', { vol: 0.6 }); break;
      default: if (synth.SFX[name]) this.hit(name);
    }
  }

  // Громкость канала (master, music, amb, sfx), 0–100
  setVolume(ch, v) {
    const was = this.vol[ch];
    this.vol[ch] = v;
    if (!this.ctx) return;
    this.busOf[ch].forEach(([g, base]) => g.gain.setTargetAtTime(base * level(ch, v), this.ctx.currentTime, 0.06));
    if (ch === 'music' && !was && v) this.cutMusic();
  }

  // Проба после движения ползунка: фон слышен и так, музыка могла попасть на паузу
  preview(ch) {
    if (!this.ctx || !this.enabled) return;
    if (ch === 'music') {
      if (this.music && this.mode === 'camp' && this.nextBar - this.ctx.currentTime > 4.7) [57, 60, 64].forEach((n, i) => this.note('guitar', n, { vol: 0.16, at: this.ctx.currentTime + i * 0.14, bus: this.musicBus }));
    } else if (ch !== 'amb') this.play('item');
  }
}

export const audio = new Audio();

export function haptic(pattern = 10) {
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch { /* noop */ }
}
