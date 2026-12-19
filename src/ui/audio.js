// Процедурный звук на WebAudio: эмбиент (ветер, огонь, дождь, сверчки), музыка, гул угрозы, эффекты.
// Всё синтезируется на лету: без файлов, работает офлайн.
const PENTA = [0, 3, 5, 7, 10]; // минорная пентатоника
const midi = (n) => 440 * 2 ** ((n - 69) / 12);

class Audio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.music = true;
    this.mode = 'camp';
    this.weather = 'clear';
    this.night = false;
    this.threat = 0;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());
    // общий выход: мягкий компрессор, чтобы громкие эффекты не клиппили
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 12;
    comp.ratio.value = 4;
    comp.attack.value = 0.004;
    comp.release.value = 0.25;
    comp.connect(ctx.destination);
    this.master = ctx.createGain();
    this.master.gain.value = this.enabled ? 1 : 0;
    this.master.connect(comp);
    // реверберация «пустого города»
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this.makeImpulse(2.6, 2.4);
    this.revOut = ctx.createGain();
    this.revOut.gain.value = 0.55;
    this.reverb.connect(this.revOut).connect(this.master);
    const bus = (vol, send) => {
      const g = ctx.createGain();
      g.gain.value = vol;
      g.connect(this.master);
      const s = ctx.createGain();
      s.gain.value = send;
      g.connect(s).connect(this.reverb);
      return g;
    };
    this.sfxBus = bus(0.8, 0.22);
    this.ambBus = bus(0.55, 0.12);
    this.musicBus = bus(this.music ? 0.3 : 0, 0.5);
    this.white = this.makeNoise(false);
    this.brown = this.makeNoise(true);
    this.startAmbience();
    this.startTension();
    this.startMusic();
    this.applyEnv();
  }

  makeNoise(brown) {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return buf;
  }

  makeImpulse(seconds, decay) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        // ранние отражения + затухающий хвост, верха гаснут быстрее
        const early = i < ctx.sampleRate * 0.05 && Math.random() < 0.004 ? 0.8 : 0;
        d[i] = ((Math.random() * 2 - 1) * (1 - t) ** decay + early) * (ch ? 0.92 : 1);
      }
    }
    return buf;
  }

  // ---------- кирпичики ----------
  noiseBurst({ t = 0, dur = 0.1, type = 'bandpass', freq = 1000, q = 1, vol = 0.2, attack = 0.003, sweep = 0, brown = false, pan = 0, bus } = {}) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const at = ctx.currentTime + t;
    const src = ctx.createBufferSource();
    src.buffer = brown ? this.brown : this.white;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, at);
    if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * sweep), at + dur);
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    let out = src.connect(f).connect(g);
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; out = out.connect(p); }
    out.connect(bus || this.sfxBus);
    src.start(at, Math.random() * 2, dur + 0.05);
  }

  tone(freq, dur, { type = 'sine', vol = 0.2, slide = 0, when = 0, attack = 0.008, bus } = {}) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus || this.sfxBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  // щипок струны: пила через закрывающийся фильтр — звучит как далёкая гитара
  pluck(freq, { vol = 0.12, when = 0, dur = 1.6, bright = 3200, bus } = {}) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = freq;
    const o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.value = freq * 1.003;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.Q.value = 1.5;
    f.frequency.setValueAtTime(bright, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(120, freq * 1.2), t + dur * 0.5);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(vol * 0.3, t + 0.18);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f);
    o2.connect(f);
    f.connect(g).connect(bus || this.sfxBus);
    o.start(t); o2.start(t);
    o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }

  // металлический «дзынь»: негармоничные обертоны
  clink(base, { vol = 0.08, when = 0, dur = 0.35 } = {}) {
    [1, 1.51, 2.23, 2.97].forEach((k, i) => this.tone(base * k, dur * (1 - i * 0.18), { vol: vol / (1 + i * 0.7), when, attack: 0.002 }));
  }

  thump(freq = 110, { vol = 0.35, when = 0, dur = 0.22 } = {}) {
    this.tone(freq, dur, { vol, slide: 0.45, when, attack: 0.003 });
    this.noiseBurst({ t: when, dur: dur * 0.6, type: 'lowpass', freq: 500, vol: vol * 0.5, brown: true });
  }

  bell(freq, vol = 0.08, when = 0) {
    if (!this.ctx) return;
    [1, 2.01, 3.03].forEach((k, i) => this.tone(freq * k, 2.6 - i * 0.7, { vol: vol / (1 + i * 1.5), when, attack: 0.004, bus: this.musicBus }));
  }

  // ---------- эмбиент ----------
  loop(buf, type, freq, gain, q = 0.7) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(f).connect(g).connect(this.ambBus);
    src.start(0, Math.random() * 2);
    return { src, f, g };
  }

  lfo(target, rate, depth) {
    const o = this.ctx.createOscillator();
    o.frequency.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = depth;
    o.connect(g).connect(target);
    o.start();
  }

  startAmbience() {
    // ветер: два слоя с разными порывами
    this.wind = this.loop(this.brown, 'bandpass', 380, 0.3, 0.6);
    this.lfo(this.wind.f.frequency, 0.06, 220);
    this.wind2 = this.loop(this.white, 'bandpass', 900, 0.04, 2.5);
    this.lfo(this.wind2.f.frequency, 0.11, 500);
    this.lfo(this.wind2.g.gain, 0.09, 0.03);
    // дождь: шелест + капли
    this.rain = this.loop(this.white, 'highpass', 2400, 0);
    this.rainLow = this.loop(this.brown, 'lowpass', 700, 0);
    // костёр: низкое гудение пламени + треск
    this.fireBed = this.loop(this.brown, 'lowpass', 220, 0);
    this.fireGain = this.ctx.createGain();
    this.fireGain.gain.value = 0;
    this.fireGain.connect(this.ambBus);
    const tick = () => {
      if (!this.ctx) return;
      if (this.enabled) {
        if (this.mode === 'camp') {
          const n = 1 + Math.floor(Math.random() * 3);
          for (let i = 0; i < n; i++) this.noiseBurst({ t: Math.random() * 0.15, dur: 0.03 + Math.random() * 0.04, freq: 1500 + Math.random() * 3500, q: 3, vol: 0.05 + Math.random() * 0.12, bus: this.fireGain, pan: Math.random() * 0.4 - 0.2 });
          if (Math.random() < 0.04) this.noiseBurst({ dur: 0.12, freq: 700, q: 1, vol: 0.18, bus: this.fireGain }); // полено осело
        }
        const wet = this.weather === 'rain' || this.weather === 'storm';
        if (wet && Math.random() < 0.7) this.noiseBurst({ t: Math.random() * 0.2, dur: 0.02, freq: 2500 + Math.random() * 3000, q: 8, vol: 0.06, pan: Math.random() * 1.6 - 0.8, bus: this.ambBus });
        if (this.night && this.mode === 'camp' && !wet && this.weather !== 'snow' && Math.random() < 0.18) this.cricket();
        if (this.weather === 'storm' && Math.random() < 0.012) this.thunder();
      }
      setTimeout(tick, 110 + Math.random() * 420);
    };
    tick();
  }

  cricket() {
    const pan = Math.random() * 1.4 - 0.7;
    const f = 4200 + Math.random() * 600;
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      if (!this.ctx) return;
      const ctx = this.ctx;
      const t = ctx.currentTime + i * 0.07;
      const o = ctx.createOscillator();
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.012, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      let out = o.connect(g);
      if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; out = out.connect(p); }
      out.connect(this.ambBus);
      o.start(t);
      o.stop(t + 0.06);
    }
  }

  thunder() {
    this.noiseBurst({ dur: 3.2, type: 'lowpass', freq: 260, vol: 0.5, attack: 0.25, brown: true, bus: this.ambBus });
    this.noiseBurst({ t: 0.05, dur: 1.2, type: 'lowpass', freq: 900, vol: 0.18, attack: 0.02, sweep: 0.3, bus: this.ambBus });
  }

  // ---------- гул угрозы на вылазке ----------
  startTension() {
    const ctx = this.ctx;
    this.tension = ctx.createGain();
    this.tension.gain.value = 0;
    this.tensionF = ctx.createBiquadFilter();
    this.tensionF.type = 'lowpass';
    this.tensionF.frequency.value = 140;
    this.tensionF.Q.value = 4;
    this.tensionF.connect(this.tension).connect(this.ambBus);
    [55, 55.6, 82.4].forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = i === 2 ? 'triangle' : 'sawtooth';
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = i === 2 ? 0.25 : 0.5;
      o.connect(g).connect(this.tensionF);
      o.start();
    });
    // медленная пульсация, ускоряется с угрозой
    this.tPulse = ctx.createOscillator();
    this.tPulse.frequency.value = 0.25;
    this.tPulseG = ctx.createGain();
    this.tPulseG.gain.value = 60;
    this.tPulse.connect(this.tPulseG).connect(this.tensionF.frequency);
    this.tPulse.start();
  }

  setThreat(t) {
    this.threat = t;
    this.applyEnv();
  }

  // ---------- музыка ----------
  startMusic() {
    const ctx = this.ctx;
    const camp = [[45, 52, 57], [43, 50, 55], [41, 48, 53], [40, 47, 52]]; // Am · G · F · E
    const sortie = [[45, 48, 52], [44, 48, 51], [41, 45, 48], [40, 44, 47]];
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 600;
    filter.Q.value = 0.5;
    this.lfo(filter.frequency, 0.04, 220);
    filter.connect(this.musicBus);
    this.voices = [];
    for (let i = 0; i < 3; i++) {
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(filter);
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = 'triangle';
      o2.type = 'sine';
      o2.detune.value = 5;
      const g2 = ctx.createGain();
      g2.gain.value = 0.4;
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
      const prog = this.mode === 'sortie' ? sortie : camp;
      const ch = prog[idx % prog.length];
      idx++;
      this.voices.forEach((v, i) => {
        const f = midi(ch[i]);
        v.o1.frequency.setTargetAtTime(f, t, 1.4);
        v.o2.frequency.setTargetAtTime(f * 2, t, 1.4);
        v.g.gain.setTargetAtTime(0.13 - i * 0.025, t, 2.2);
      });
      // редкие щипки струн поверх аккорда — как гитара у костра
      if (this.music && this.enabled) {
        const root = ch[0] + 12;
        const notes = this.mode === 'sortie' ? 2 : 3 + Math.floor(Math.random() * 3);
        for (let k = 0; k < notes; k++) {
          if (Math.random() < 0.25) continue;
          const n = root + PENTA[Math.floor(Math.random() * PENTA.length)] + (Math.random() < 0.3 ? 12 : 0);
          this.pluck(midi(n), { vol: 0.07, when: 1.2 + k * (0.9 + Math.random() * 0.8), dur: 2.4, bright: 1800, bus: this.musicBus });
        }
      }
      setTimeout(next, 9600);
    };
    next();
  }

  // ---------- эффекты ----------
  whoosh(dir = 1) {
    if (!this.ctx || !this.enabled) return;
    // взмах карты: шорох бумаги + воздух
    this.noiseBurst({ dur: 0.3, freq: dir > 0 ? 600 : 1500, sweep: dir > 0 ? 3.2 : 0.3, q: 1.1, vol: 0.4, attack: 0.05, pan: dir * 0.5 });
    this.noiseBurst({ t: 0.02, dur: 0.12, type: 'highpass', freq: 3500, vol: 0.06, pan: dir * 0.3 });
  }

  play(name) {
    if (!this.ctx || !this.enabled) return;
    switch (name) {
      case 'tap': // деревянный щелчок вместо писка
        this.noiseBurst({ dur: 0.03, freq: 2400, q: 4, vol: 0.16 });
        this.tone(260, 0.04, { vol: 0.06, slide: 0.7, attack: 0.002 });
        break;
      case 'edge': this.noiseBurst({ dur: 0.02, freq: 3200, q: 6, vol: 0.09 }); break;
      case 'flip': // карта ложится на стол
        [0, 0.03, 0.07].forEach((t, i) => this.noiseBurst({ t, dur: 0.06 + i * 0.02, type: 'highpass', freq: 1800 + i * 700, vol: 0.12 - i * 0.03 }));
        this.thump(140, { vol: 0.12, when: 0.09, dur: 0.1 });
        break;
      case 'good': [57, 60, 64, 69].forEach((n, i) => this.pluck(midi(n + 12), { vol: 0.09, when: i * 0.07, dur: 1.4 })); break;
      case 'bad':
        this.thump(90, { vol: 0.5, dur: 0.45 });
        this.pluck(midi(40), { vol: 0.1, dur: 1.2, bright: 900 });
        this.pluck(midi(46), { vol: 0.07, dur: 1.2, bright: 900, when: 0.02 });
        break;
      case 'item':
        this.noiseBurst({ dur: 0.08, type: 'highpass', freq: 2500, vol: 0.08 });
        this.clink(1700, { vol: 0.07, when: 0.03, dur: 0.3 });
        break;
      case 'use':
        [0, 0.07, 0.15].forEach((t) => this.noiseBurst({ t, dur: 0.07, type: 'highpass', freq: 1400 + Math.random() * 800, vol: 0.09 }));
        this.tone(330, 0.25, { vol: 0.07, slide: 1.5, when: 0.18 });
        break;
      case 'craft':
        [0, 0.16, 0.32].forEach((w) => { this.noiseBurst({ t: w, dur: 0.05, freq: 3000, q: 2, vol: 0.3 }); this.clink(900 + Math.random() * 200, { vol: 0.06, when: w, dur: 0.22 }); this.thump(160, { vol: 0.12, when: w, dur: 0.08 }); });
        this.pluck(midi(76), { vol: 0.06, when: 0.55, dur: 1.2 });
        break;
      case 'build':
        [0, 0.2, 0.4, 0.62].forEach((w, i) => { this.thump(120 - i * 8, { vol: 0.3, when: w, dur: 0.2 }); this.noiseBurst({ t: w, dur: 0.06, freq: 1800, q: 1.5, vol: 0.18 }); });
        this.noiseBurst({ t: 0.9, dur: 0.5, freq: 500, sweep: 1.8, q: 8, vol: 0.05 }); // скрип досок
        [57, 61, 64].forEach((n, i) => this.pluck(midi(n + 12), { vol: 0.08, when: 1.1 + i * 0.09, dur: 1.8 }));
        break;
      case 'heart': // приглушённый стук
        this.tone(58, 0.16, { vol: 0.45, slide: 0.65, attack: 0.004 });
        this.tone(52, 0.2, { vol: 0.32, slide: 0.65, when: 0.21, attack: 0.004 });
        break;
      case 'day': [64, 67, 72, 76].forEach((n, i) => this.bell(midi(n), 0.05, i * 0.16)); break;
      case 'death':
        this.thump(70, { vol: 0.5, dur: 0.9 });
        this.tone(110, 3.5, { vol: 0.16, slide: 0.5, attack: 0.4 });
        this.tone(116.5, 3.5, { vol: 0.1, slide: 0.5, attack: 0.4 });
        [52, 51, 47, 45].forEach((n, i) => this.pluck(midi(n), { vol: 0.08, when: 0.5 + i * 0.6, dur: 2.6, bright: 1200 }));
        break;
      case 'win': [57, 60, 64, 67, 69, 72].forEach((n, i) => this.pluck(midi(n + 12), { vol: 0.09, when: i * 0.14, dur: 2.2 })); this.bell(midi(81), 0.06, 0.9); break;
      case 'depart': // шаги по гравию
        for (let i = 0; i < 6; i++) {
          const w = i * 0.34;
          const v = 0.2 * (1 - i * 0.13);
          this.noiseBurst({ t: w, dur: 0.09, type: 'lowpass', freq: 900, vol: v, pan: i % 2 ? 0.2 : -0.2 });
          this.noiseBurst({ t: w + 0.01, dur: 0.06, freq: 2600, q: 2, vol: v * 0.4, pan: i % 2 ? 0.2 : -0.2 });
        }
        break;
      case 'threat': // угроза перешла в новую ступень
        this.thump(55, { vol: 0.45, dur: 0.6 });
        this.tone(220, 0.9, { type: 'sawtooth', vol: 0.03, slide: 0.94, attack: 0.05 });
        this.tone(233, 0.9, { type: 'sawtooth', vol: 0.03, slide: 0.94, attack: 0.05 });
        break;
      case 'calm': this.noiseBurst({ dur: 0.6, freq: 800, sweep: 0.5, vol: 0.08, attack: 0.1 }); break;
    }
  }

  setEnv({ mode, weather, night }) {
    if (mode) this.mode = mode;
    if (weather) this.weather = weather;
    if (night !== undefined) this.night = night;
    this.applyEnv();
  }

  applyEnv() {
    if (!this.ctx || !this.tension) return;
    const t = this.ctx.currentTime;
    const wet = this.weather === 'rain' || this.weather === 'storm';
    const windy = this.weather === 'ash' || this.weather === 'storm' || this.weather === 'snow';
    const sortie = this.mode === 'sortie';
    this.rain.g.gain.setTargetAtTime(wet ? 0.16 : 0, t, 1.5);
    this.rainLow.g.gain.setTargetAtTime(wet ? 0.12 : 0, t, 1.5);
    this.wind.g.gain.setTargetAtTime(windy ? 0.55 : sortie ? 0.38 : 0.26, t, 1.5);
    this.fireGain.gain.setTargetAtTime(sortie ? 0 : 0.55, t, 0.8);
    this.fireBed.g.gain.setTargetAtTime(sortie ? 0 : 0.22, t, 0.8);
    // гул нарастает вместе с угрозой
    const k = sortie ? Math.min(1, this.threat / 100) : 0;
    this.tension.gain.setTargetAtTime(sortie ? 0.03 + k * k * 0.3 : 0, t, 1.2);
    this.tensionF.frequency.setTargetAtTime(110 + k * 260, t, 1.2);
    this.tPulse.frequency.setTargetAtTime(0.2 + k * 1.4, t, 1.2);
  }

  setEnabled(on) {
    this.enabled = on;
    if (this.master) this.master.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.2);
  }

  setMusic(on) {
    this.music = on;
    if (this.musicBus) this.musicBus.gain.setTargetAtTime(on ? 0.3 : 0, this.ctx.currentTime, 0.5);
  }
}

export const audio = new Audio();

export function haptic(pattern = 10) {
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch { /* noop */ }
}
