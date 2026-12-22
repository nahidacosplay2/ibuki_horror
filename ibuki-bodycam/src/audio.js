// Web Audio: recorded voice lines (radio / muffled / positional / reverb) plus fully synthesized SFX and ambience.

const AC = window.AudioContext || window.webkitAudioContext;

function b64ToBuffer(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

export class Sound {
  constructor(lines) {
    this.lines = lines;
    this.cache = new Map();
    this.active = new Set();
    this.ready = false;
  }

  async start() {
    if (this.ready) return this.ctx.resume();
    const ctx = (this.ctx = new AC());
    const master = (this.master = ctx.createGain());
    master.gain.value = 0.95;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.knee.value = 12;
    comp.ratio.value = 6;
    comp.attack.value = 0.004;
    comp.release.value = 0.2;
    master.connect(comp).connect(ctx.destination);
    const bus = (g, to = master) => {
      const n = ctx.createGain();
      n.gain.value = g;
      n.connect(to);
      return n;
    };
    this.voiceBus = bus(1.15);
    this.ibukiBus = bus(1.1);
    this.sfx = bus(0.9);
    this.amb = bus(0.55);
    this.music = bus(0.5);
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 512;
    this.levelData = new Float32Array(this.analyser.fftSize);

    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this.impulse(1.6, 2.6);
    this.reverbGain = bus(0.9);
    this.reverb.connect(this.reverbGain);

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.ready = true;
    await ctx.resume();
    this.initAmbience();
    // warm the cache in the background
    (async () => {
      for (const n of ['i_title', 'd_call', 'o_scene', 'o_knock', 'i_giggle', 'i_login_1', 'o_sensei']) await this.decode(n);
    })();
  }

  impulse(seconds, decay) {
    const ctx = this.ctx, len = (ctx.sampleRate * seconds) | 0;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay) * 0.5;
    }
    return buf;
  }

  decode(name) {
    if (!this.cache.has(name)) {
      const b64 = this.lines[name];
      const p = b64 ? this.ctx.decodeAudioData(b64ToBuffer(b64)).catch(() => null) : Promise.resolve(null);
      this.cache.set(name, p);
    }
    return this.cache.get(name);
  }

  panner(pos, ref = 1.6, rolloff = 0.9) {
    const p = this.ctx.createPanner();
    p.panningModel = 'equalpower';
    p.distanceModel = 'inverse';
    p.refDistance = ref;
    p.rolloffFactor = rolloff;
    this.setPos(p, pos);
    return p;
  }

  setPos(node, pos) {
    if (node.positionX) {
      node.positionX.value = pos.x;
      node.positionY.value = pos.y;
      node.positionZ.value = pos.z;
    } else node.setPosition(pos.x, pos.y, pos.z);
  }

  listener(pos, fwd) {
    if (!this.ready) return;
    const l = this.ctx.listener;
    if (l.positionX) {
      this.setPos(l, pos);
      l.forwardX.value = fwd.x;
      l.forwardY.value = fwd.y;
      l.forwardZ.value = fwd.z;
      l.upX.value = 0;
      l.upY.value = 1;
      l.upZ.value = 0;
    } else {
      l.setPosition(pos.x, pos.y, pos.z);
      l.setOrientation(fwd.x, fwd.y, fwd.z, 0, 1, 0);
    }
  }

  // Play a recorded line. Returns a handle; `panner` can be moved while it plays.
  async play(name, { bus = 'voice', rate = 1, gain = 1, pos = null, muffle = 0, radio = false, reverb = 0, when = 0 } = {}) {
    if (!this.ready) return null;
    const buf = await this.decode(name);
    if (!buf) return null;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = ctx.createGain();
    g.gain.value = gain;
    let tail = src;
    const chain = (node) => {
      tail.connect(node);
      tail = node;
    };
    if (muffle) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = muffle;
      chain(f);
    }
    if (radio) {
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 420;
      const peak = ctx.createBiquadFilter();
      peak.type = 'peaking';
      peak.frequency.value = 1800;
      peak.gain.value = 7;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3100;
      const ws = ctx.createWaveShaper();
      const curve = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) curve[i] = Math.tanh((i / 511.5 - 1) * 3.2) * 0.72;
      ws.curve = curve;
      chain(hp);
      chain(peak);
      chain(ws);
      chain(lp);
    }
    chain(g);
    if (bus === 'ibuki') g.connect(this.analyser); // lip sync listens before distance attenuation
    const out = bus === 'ibuki' ? this.ibukiBus : bus === 'sfx' ? this.sfx : this.voiceBus;
    let panner = null;
    if (pos) {
      panner = this.panner(pos);
      g.connect(panner).connect(out);
    } else g.connect(out);
    if (reverb > 0) {
      const send = ctx.createGain();
      send.gain.value = reverb;
      (panner || g).connect(send).connect(this.reverb);
    }
    const start = ctx.currentTime + when;
    if (radio) {
      this.squelch(start);
      src.start(start + 0.16);
      this.hiss(start + 0.1, buf.duration / rate + 0.25);
      this.squelch(start + buf.duration / rate + 0.24, 0.6);
    } else src.start(start);
    const handle = { src, gain: g, panner, stop: () => { try { src.stop(); } catch {} }, duration: buf.duration / rate };
    this.active.add(handle);
    src.onended = () => this.active.delete(handle);
    return handle;
  }

  stopVoices() {
    for (const h of this.active) h.stop();
    this.active.clear();
  }

  level() {
    if (!this.ready) return 0;
    this.analyser.getFloatTimeDomainData(this.levelData);
    let s = 0;
    for (const v of this.levelData) s += v * v;
    return Math.sqrt(s / this.levelData.length);
  }

  pause(p) {
    if (!this.ready) return;
    p ? this.ctx.suspend() : this.ctx.resume();
  }

  // ------------------------------------------------------------------ synth helpers
  env(gainNode, t, peak, attack, decay) {
    const g = gainNode.gain;
    g.setValueAtTime(0.0001, t);
    g.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + attack);
    g.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  burst({ t = 0, type = 'bandpass', freq = 1000, q = 1, peak = 0.3, attack = 0.002, decay = 0.1, pos = null, bus = this.sfx, reverb = 0 }) {
    if (!this.ready) return;
    const ctx = this.ctx, at = ctx.currentTime + t;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    this.env(g, at, peak, attack, decay);
    src.connect(f).connect(g);
    this.route(g, pos, bus, reverb);
    src.start(at, Math.random() * 1.5);
    src.stop(at + attack + decay + 0.05);
  }

  tone({ t = 0, type = 'sine', freq = 440, to = null, peak = 0.2, attack = 0.005, decay = 0.3, pos = null, bus = this.sfx, reverb = 0, detune = 0 }) {
    if (!this.ready) return;
    const ctx = this.ctx, at = ctx.currentTime + t;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, at);
    if (to) o.frequency.exponentialRampToValueAtTime(to, at + attack + decay);
    o.detune.value = detune;
    const g = ctx.createGain();
    this.env(g, at, peak, attack, decay);
    o.connect(g);
    this.route(g, pos, bus, reverb);
    o.start(at);
    o.stop(at + attack + decay + 0.05);
  }

  route(node, pos, bus, reverb) {
    let out = node;
    if (pos) {
      const p = this.panner(pos);
      node.connect(p);
      out = p;
    }
    out.connect(bus);
    if (reverb) {
      const s = this.ctx.createGain();
      s.gain.value = reverb;
      out.connect(s).connect(this.reverb);
    }
  }

  squelch(at, k = 1) {
    const t = at - this.ctx.currentTime;
    this.burst({ t, freq: 2200, q: 0.7, peak: 0.18 * k, decay: 0.09, bus: this.voiceBus });
    this.tone({ t: t + 0.07, freq: 1150, peak: 0.05 * k, decay: 0.05, bus: this.voiceBus, type: 'square' });
  }

  hiss(at, dur) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 2400;
    f.Q.value = 0.6;
    const g = ctx.createGain();
    g.gain.value = 0.022;
    src.connect(f).connect(g).connect(this.voiceBus);
    src.start(at);
    src.stop(at + dur);
  }

  // ------------------------------------------------------------------ one-shots
  step(surface, loud = 1, pos = null) {
    const k = loud * (0.8 + Math.random() * 0.4);
    if (surface === 'snow') {
      for (let i = 0; i < 4; i++) this.burst({ t: i * 0.018, type: 'highpass', freq: 2500 + Math.random() * 2000, peak: 0.055 * k, decay: 0.05, pos });
      this.burst({ type: 'lowpass', freq: 600, peak: 0.12 * k, decay: 0.09, pos });
    } else if (surface === 'concrete') {
      this.burst({ type: 'lowpass', freq: 900, peak: 0.2 * k, decay: 0.07, pos, reverb: 0.35 });
      this.burst({ type: 'highpass', freq: 3000, peak: 0.03 * k, decay: 0.03, pos });
    } else {
      this.burst({ type: 'lowpass', freq: 420 + Math.random() * 200, peak: 0.28 * k, decay: 0.08, pos, reverb: 0.12 });
      this.tone({ freq: 90 + Math.random() * 30, to: 60, peak: 0.07 * k, decay: 0.07, pos });
      if (Math.random() < 0.08) this.creak(0.3, 0.05, pos);
    }
  }

  knock(times = 3, pos = null, loud = 1) {
    for (let i = 0; i < times; i++) {
      const t = i * 0.28;
      this.tone({ t, freq: 150, to: 80, peak: 0.55 * loud, decay: 0.12, pos, reverb: 0.3 });
      this.burst({ t, type: 'lowpass', freq: 1400, peak: 0.4 * loud, decay: 0.04, pos, reverb: 0.25 });
    }
  }

  creak(dur = 1.2, vol = 0.14, pos = null) {
    if (!this.ready) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(38, t);
    for (let i = 1; i <= 8; i++) o.frequency.linearRampToValueAtTime(28 + Math.random() * 60, t + (dur * i) / 8);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 9;
    f.frequency.setValueAtTime(700, t);
    f.frequency.linearRampToValueAtTime(1150, t + dur * 0.6);
    f.frequency.linearRampToValueAtTime(820, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol * 2.4, t + dur * 0.2);
    g.gain.linearRampToValueAtTime(vol * 1.6, t + dur * 0.8);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(f).connect(g);
    this.route(g, pos, this.sfx, 0.3);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  slam(pos = null, loud = 1) {
    this.burst({ type: 'lowpass', freq: 500, peak: 0.7 * loud, decay: 0.3, pos, reverb: 0.5 });
    this.tone({ freq: 70, to: 40, peak: 0.6 * loud, decay: 0.4, pos, reverb: 0.3 });
  }

  click() {
    this.burst({ type: 'highpass', freq: 2500, peak: 0.25, decay: 0.018 });
    this.burst({ t: 0.05, type: 'bandpass', freq: 1500, q: 4, peak: 0.12, decay: 0.02 });
  }

  keys() {
    for (let i = 0; i < 6; i++) this.tone({ t: i * 0.045 + Math.random() * 0.02, freq: 2600 + Math.random() * 2600, peak: 0.07, decay: 0.12, type: 'triangle' });
  }

  chime() {
    [1046, 1318, 1568].forEach((f, i) => this.tone({ t: i * 0.09, freq: f, peak: 0.07, decay: 0.7, reverb: 0.3 }));
  }

  powerDown() {
    this.tone({ type: 'sawtooth', freq: 220, to: 28, peak: 0.16, decay: 1.4, attack: 0.01 });
    this.burst({ type: 'lowpass', freq: 300, peak: 0.6, decay: 0.25, reverb: 0.4 });
    this.click();
  }

  sting(k = 1) {
    [233, 247, 466, 698, 740].forEach((f, i) => this.tone({ type: 'sawtooth', freq: f, to: f * (i % 2 ? 1.06 : 0.94), peak: 0.13 * k, attack: 0.01, decay: 1.2, reverb: 0.5 }));
    this.burst({ type: 'highpass', freq: 900, peak: 0.45 * k, attack: 0.005, decay: 0.7, reverb: 0.4 });
    this.tone({ freq: 60, to: 30, peak: 0.7 * k, decay: 0.9 });
  }

  riser(dur = 2.5) {
    this.tone({ type: 'sawtooth', freq: 80, to: 620, peak: 0.08, attack: dur * 0.95, decay: 0.08, reverb: 0.4 });
    this.burst({ freq: 3000, q: 0.5, peak: 0.12, attack: dur * 0.95, decay: 0.08 });
  }

  heartbeat(k = 1) {
    this.tone({ freq: 62, to: 40, peak: 0.55 * k, decay: 0.11 });
    this.tone({ t: 0.2, freq: 54, to: 36, peak: 0.4 * k, decay: 0.12 });
  }

  tick(pos = null) {
    this.burst({ type: 'bandpass', freq: 3200, q: 8, peak: 0.5, decay: 0.025, pos, reverb: 0.2 });
  }

  breath(k = 1) {
    this.burst({ type: 'bandpass', freq: 900, q: 0.8, peak: 0.07 * k, attack: 0.5, decay: 0.6 });
  }

  ring(pos = null) {
    for (let r = 0; r < 2; r++) {
      for (let i = 0; i < 2; i++) {
        this.tone({ t: r * 1.6 + i * 0.02, freq: i ? 480 : 440, peak: 0.08, attack: 0.02, decay: 0.85, type: 'sine', pos, bus: this.voiceBus });
      }
    }
  }

  drip(pos) {
    this.tone({ freq: 900 + Math.random() * 600, to: 1800 + Math.random() * 800, peak: 0.08, decay: 0.07, pos, reverb: 0.8 });
  }

  jingle(pos = null) {
    for (let i = 0; i < 10; i++) this.tone({ t: i * 0.06 + Math.random() * 0.02, freq: 3000 + (i % 3) * 600 + Math.random() * 200, peak: 0.025, decay: 0.18, type: 'triangle', pos });
  }

  // ------------------------------------------------------------------ loops
  loopNoise({ type, freq, q = 1, gain = 0, out = this.amb }) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(f).connect(g).connect(out);
    src.start();
    return { g, f };
  }

  initAmbience() {
    const ctx = this.ctx;
    this.loops = {};
    this.loops.wind = this.loopNoise({ type: 'bandpass', freq: 420, q: 1.4 });
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = 0.13;
    lg.gain.value = 180;
    lfo.connect(lg).connect(this.loops.wind.f.frequency);
    lfo.start();
    this.loops.room = this.loopNoise({ type: 'lowpass', freq: 180 });
    this.loops.fridge = this.loopNoise({ type: 'bandpass', freq: 120, q: 8 });
    this.loops.tv = this.loopNoise({ type: 'highpass', freq: 3500, out: this.sfx });
    // dread drone
    const drone = ctx.createGain();
    drone.gain.value = 0;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 260;
    for (const [f, d] of [[55, -6], [55, 7], [82.4, 3], [58.3, 0]]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.detune.value = d;
      const g = ctx.createGain();
      g.gain.value = f > 57 && f < 60 ? 0.35 : 0.6;
      o.connect(g).connect(lp);
      o.start();
    }
    lp.connect(drone).connect(this.amb);
    this.loops.drone = { g: drone };
  }

  mix(name, value, time = 0.8) {
    if (!this.ready) return;
    const l = this.loops[name];
    if (l) l.g.gain.setTargetAtTime(value, this.ctx.currentTime, time / 3);
  }

  // Detuned music box: "We Wish You a Merry Christmas" (traditional).
  musicBox(pos, on) {
    if (!this.ready) return;
    if (!on) {
      clearInterval(this.boxTimer);
      this.boxTimer = null;
      return;
    }
    if (this.boxTimer) return;
    const N = { D: 293.66, E: 329.63, F: 369.99, G: 392, A: 440, B: 493.88, C: 523.25 };
    const tune = 'D1 G1 G.5 A.5 G.5 F.5 E1 E1 E1 A1 A.5 B.5 A.5 G.5 F1 D1 D1 B1 B.5 C.5 B.5 A.5 G1 E1 D.5 D.5 E1 A1 F1 G2 -2'.split(' ');
    let i = 0, next = this.ctx.currentTime + 0.2;
    const beat = 0.56;
    const schedule = () => {
      if (this.ctx.state !== 'running') return;
      next = Math.max(next, this.ctx.currentTime);
      while (next < this.ctx.currentTime + 0.5) {
        const tok = tune[i % tune.length];
        const note = tok[0], len = parseFloat(tok.slice(1));
        if (note !== '-') {
          const f = N[note] * 2 * (1 + (Math.random() - 0.5) * 0.012) * (i % 29 === 11 ? 0.944 : 1);
          const t = next - this.ctx.currentTime;
          this.tone({ t, freq: f, peak: 0.09, attack: 0.003, decay: 1.3, pos, bus: this.music, reverb: 0.5 });
          this.tone({ t, freq: f * 3.01, peak: 0.022, attack: 0.002, decay: 0.35, pos, bus: this.music });
        }
        next += len * beat * (1 + (i / tune.length % 1) * 0.08);
        i++;
      }
    };
    this.boxTimer = setInterval(schedule, 120);
    schedule();
  }
}
