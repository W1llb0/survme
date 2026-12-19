// Процедурный звук на WebAudio: эмбиент (ветер, огонь, дождь), музыкальный дрон, эффекты.
class Audio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.music = true;
    this.mode = 'camp';
    this.weather = 'clear';
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());
    this.master = ctx.createGain();
    this.master.gain.value = this.enabled ? 0.9 : 0;
    this.master.connect(ctx.destination);
    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = 0.7;
    this.sfxBus.connect(this.master);
    this.ambBus = ctx.createGain();
    this.ambBus.gain.value = 0.5;
    this.ambBus.connect(this.master);
    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = this.music ? 0.22 : 0;
    this.musicBus.connect(this.master);
    this.noise = this.makeNoise();
    this.startAmbience();
    this.startMusic();
  }

  makeNoise() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5 * 0.6 + w * 0.4;
    }
    return buf;
  }

  loopNoise(filterType, freq, gain) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = filterType;
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(f).connect(g).connect(this.ambBus);
    src.start();
    return { src, f, g };
  }

  startAmbience() {
    const ctx = this.ctx;
    this.wind = this.loopNoise('lowpass', 400, 0.35);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lg = ctx.createGain();
    lg.gain.value = 260;
    lfo.connect(lg).connect(this.wind.f.frequency);
    lfo.start();
    this.rain = this.loopNoise('highpass', 1800, 0);
    this.fireGain = ctx.createGain();
    this.fireGain.gain.value = 0.5;
    this.fireGain.connect(this.ambBus);
    const crackle = () => {
      if (!this.ctx) return;
      if (this.mode === 'camp' && this.enabled) {
        const n = 1 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++) this.click(this.ctx.currentTime + Math.random() * 0.15, 1500 + Math.random() * 3000, 0.04 + Math.random() * 0.08, this.fireGain);
      }
      setTimeout(crackle, 120 + Math.random() * 500);
    };
    crackle();
    this.applyEnv();
  }

  click(t, freq, vol, bus) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = 2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    src.connect(f).connect(g).connect(bus || this.sfxBus);
    src.start(t, Math.random() * 1.5, 0.08);
  }

  startMusic() {
    const ctx = this.ctx;
    const chords = [[110, 130.81, 164.81], [98, 116.54, 146.83], [87.31, 110, 130.81], [82.41, 98, 123.47]];
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 700;
    filter.Q.value = 0.7;
    const delay = ctx.createDelay(1.5);
    delay.delayTime.value = 0.9;
    const fb = ctx.createGain();
    fb.gain.value = 0.35;
    filter.connect(this.musicBus);
    filter.connect(delay);
    delay.connect(fb).connect(delay);
    delay.connect(this.musicBus);
    this.voices = [];
    for (let i = 0; i < 3; i++) {
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(filter);
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = 'triangle';
      o2.type = 'sawtooth';
      o2.detune.value = 7;
      const g2 = ctx.createGain();
      g2.gain.value = 0.25;
      o1.connect(g);
      o2.connect(g2).connect(g);
      o1.start();
      o2.start();
      this.voices.push({ o1, o2, g });
    }
    let idx = 0;
    const next = () => {
      if (!this.ctx) return;
      const t = ctx.currentTime;
      const ch = chords[idx % chords.length];
      idx++;
      this.voices.forEach((v, i) => {
        const f = ch[i] * (this.mode === 'sortie' ? 0.94 : 1);
        v.o1.frequency.setTargetAtTime(f, t, 1.2);
        v.o2.frequency.setTargetAtTime(f * 2, t, 1.2);
        v.g.gain.cancelScheduledValues(t);
        v.g.gain.setTargetAtTime(0.16 - i * 0.03, t, 1.8);
      });
      // редкая нота-колокольчик
      if (Math.random() < 0.6) setTimeout(() => this.bell(ch[Math.floor(Math.random() * 3)] * 4, 0.05), 2000 + Math.random() * 3000);
      setTimeout(next, 9000);
    };
    next();
  }

  bell(freq, vol = 0.08, when = 0) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    o.connect(g).connect(this.musicBus);
    o.start(t);
    o.stop(t + 2.3);
  }

  tone(freq, dur, { type = 'sine', vol = 0.2, slide = 0, when = 0, bus } = {}) {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus || this.sfxBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  whoosh(dir = 1) {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 1.2;
    f.frequency.setValueAtTime(dir > 0 ? 500 : 1400, t);
    f.frequency.exponentialRampToValueAtTime(dir > 0 ? 2200 : 400, t + 0.28);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.5, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (p) { p.pan.setValueAtTime(-dir * 0.4, t); p.pan.linearRampToValueAtTime(dir * 0.6, t + 0.3); }
    src.connect(f).connect(g);
    (p ? g.connect(p) : g).connect(this.sfxBus);
    src.start(t, Math.random());
    src.stop(t + 0.4);
  }

  play(name) {
    if (!this.ctx || !this.enabled) return;
    switch (name) {
      case 'tap': this.tone(900, 0.05, { type: 'triangle', vol: 0.06 }); break;
      case 'flip': this.click(this.ctx.currentTime, 2500, 0.25); this.click(this.ctx.currentTime + 0.05, 1800, 0.18); break;
      case 'good': [523, 659, 784].forEach((f, i) => this.tone(f, 0.5, { vol: 0.09, when: i * 0.07 })); break;
      case 'bad': this.tone(160, 0.5, { type: 'sine', vol: 0.3, slide: 0.5 }); this.tone(90, 0.6, { type: 'triangle', vol: 0.15, slide: 0.6 }); break;
      case 'item': this.tone(1200, 0.12, { type: 'triangle', vol: 0.07 }); this.tone(1800, 0.15, { type: 'sine', vol: 0.05, when: 0.05 }); break;
      case 'use': this.tone(400, 0.18, { type: 'sine', vol: 0.12, slide: 1.8 }); break;
      case 'craft': [0, 0.09, 0.18].forEach((w) => this.click(this.ctx.currentTime + w, 900 + Math.random() * 400, 0.35)); this.tone(660, 0.4, { vol: 0.07, when: 0.25 }); break;
      case 'build': [0, 0.12, 0.24, 0.4].forEach((w) => this.tone(110, 0.15, { type: 'square', vol: 0.05, when: w, slide: 0.7 })); this.tone(440, 0.8, { vol: 0.08, when: 0.5 }); break;
      case 'heart': this.tone(60, 0.18, { vol: 0.4, slide: 0.7 }); this.tone(55, 0.2, { vol: 0.3, slide: 0.7, when: 0.22 }); break;
      case 'day': [392, 523, 659, 784].forEach((f, i) => this.bell(f, 0.06, i * 0.12)); break;
      case 'death': this.tone(220, 2.5, { type: 'sawtooth', vol: 0.06, slide: 0.25 }); this.tone(110, 3, { vol: 0.2, slide: 0.3 }); break;
      case 'win': [392, 494, 587, 784, 988].forEach((f, i) => this.bell(f, 0.09, i * 0.15)); break;
      case 'depart': this.tone(180, 0.9, { type: 'triangle', vol: 0.12, slide: 1.5 }); break;
    }
  }

  setEnv({ mode, weather }) {
    if (mode) this.mode = mode;
    if (weather) this.weather = weather;
    this.applyEnv();
  }

  applyEnv() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const wet = this.weather === 'rain' || this.weather === 'storm';
    this.rain.g.gain.setTargetAtTime(wet ? 0.28 : 0, t, 1.5);
    this.wind.g.gain.setTargetAtTime(this.weather === 'ash' || this.weather === 'storm' ? 0.6 : this.mode === 'sortie' ? 0.42 : 0.3, t, 1.5);
    this.fireGain.gain.setTargetAtTime(this.mode === 'camp' ? 0.5 : 0, t, 0.8);
  }

  setEnabled(on) {
    this.enabled = on;
    if (this.master) this.master.gain.setTargetAtTime(on ? 0.9 : 0, this.ctx.currentTime, 0.2);
  }

  setMusic(on) {
    this.music = on;
    if (this.musicBus) this.musicBus.gain.setTargetAtTime(on ? 0.22 : 0, this.ctx.currentTime, 0.5);
  }
}

export const audio = new Audio();

export function haptic(pattern = 10) {
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch { /* noop */ }
}
