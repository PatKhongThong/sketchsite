// Layered Procedural WebAudio Tactical Sound Engine
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.volume = 0.8;
  }

  _ensure() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setVolume(v) {
    this.volume = v;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02);
    }
  }

  _noiseBuffer(duration) {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * duration);
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  playGunshot(type = 'scar') {
    this._ensure();
    const now = this.ctx.currentTime;
    const isAwp = type === 'awp';

    // 1. Sub-bass chest punch
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(isAwp ? 120 : 165, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + (isAwp ? 0.34 : 0.14));
    subGain.gain.setValueAtTime(isAwp ? 1.0 : 0.72, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + (isAwp ? 0.38 : 0.16));
    sub.connect(subGain).connect(this.master);
    sub.start(now);
    sub.stop(now + 0.4);

    // 2. Sharp supersonic transient crack
    const crack = this.ctx.createBufferSource();
    crack.buffer = this._noiseBuffer(0.06);
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1400;
    const crackGain = this.ctx.createGain();
    crackGain.gain.setValueAtTime(isAwp ? 0.95 : 0.75, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    crack.connect(hp).connect(crackGain).connect(this.master);
    crack.start(now);

    // 3. CQB indoor room echo / tail
    const tailDur = isAwp ? 0.85 : 0.42;
    const tail = this.ctx.createBufferSource();
    tail.buffer = this._noiseBuffer(tailDur);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(isAwp ? 1800 : 2400, now);
    lp.frequency.exponentialRampToValueAtTime(280, now + tailDur);
    const tailGain = this.ctx.createGain();
    tailGain.gain.setValueAtTime(isAwp ? 0.55 : 0.36, now + 0.02);
    tailGain.gain.exponentialRampToValueAtTime(0.001, now + tailDur);
    tail.connect(lp).connect(tailGain).connect(this.master);
    tail.start(now);

    // 4. Mechanical bolt clack (SCAR-H)
    if (!isAwp) {
      const mech = this.ctx.createOscillator();
      const mechG = this.ctx.createGain();
      mech.type = 'square';
      mech.frequency.setValueAtTime(2100, now + 0.03);
      mech.frequency.exponentialRampToValueAtTime(650, now + 0.06);
      mechG.gain.setValueAtTime(0.08, now + 0.03);
      mechG.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      mech.connect(mechG).connect(this.master);
      mech.start(now + 0.03);
      mech.stop(now + 0.07);
    }
  }

  playShellClink(delay = 0.36) {
    this._ensure();
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(3400 + Math.random() * 600, t);
    g.gain.setValueAtTime(0.045, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  playBoltCycle() {
    this._ensure();
    const now = this.ctx.currentTime;
    const clicks = [0.16, 0.32, 0.52, 0.68];
    const freqs = [1900, 1400, 1650, 2200];
    clicks.forEach((t, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freqs[i], now + t);
      osc.frequency.exponentialRampToValueAtTime(420, now + t + 0.045);
      gain.gain.setValueAtTime(0.14, now + t);
      gain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.05);
      osc.connect(gain).connect(this.master);
      osc.start(now + t);
      osc.stop(now + t + 0.055);
    });
  }

  playReload() {
    this._ensure();
    const now = this.ctx.currentTime;
    const steps = [
      { t: 0.12, f: 750 },
      { t: 0.72, f: 980 },
      { t: 1.15, f: 1650 }
    ];
    for (const s of steps) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(s.f, now + s.t);
      osc.frequency.exponentialRampToValueAtTime(220, now + s.t + 0.06);
      g.gain.setValueAtTime(0.22, now + s.t);
      g.gain.exponentialRampToValueAtTime(0.001, now + s.t + 0.07);
      osc.connect(g).connect(this.master);
      osc.start(now + s.t);
      osc.stop(now + s.t + 0.08);
    }
  }

  playHit(headshot = false) {
    this._ensure();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = headshot ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(headshot ? 1680 : 620, now);
    osc.frequency.exponentialRampToValueAtTime(headshot ? 2400 : 300, now + 0.08);
    g.gain.setValueAtTime(headshot ? 0.38 : 0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g).connect(this.master);
    osc.start(now);
    osc.stop(now + 0.1);
  }
}
