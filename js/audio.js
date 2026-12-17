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

  _transient(duration, frequency, volume, pan) {
    this._ensure();
    const ctx = this.ctx, now = ctx.currentTime;
    this.shortNoise ??= this._noiseBuffer(0.24);
    const source = ctx.createBufferSource();
    source.buffer = this.shortNoise;
    source.playbackRate.value = 0.91+Math.random()*0.18;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(frequency,now);
    filter.frequency.exponentialRampToValueAtTime(105,now+duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume,now);
    gain.gain.exponentialRampToValueAtTime(0.0001,now+duration);
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = Math.max(-1,Math.min(1,pan));
    source.connect(filter).connect(gain).connect(stereo).connect(this.master);
    source.start(now);
    source.stop(now+duration);
  }

  playPulse() {
    this._transient(.17,2100,.35,0);
    const ctx=this.ctx, now=ctx.currentTime;
    const tone=ctx.createOscillator(), gain=ctx.createGain();
    tone.frequency.setValueAtTime(740,now);
    tone.frequency.exponentialRampToValueAtTime(54,now+.24);
    gain.gain.setValueAtTime(.12,now);
    gain.gain.exponentialRampToValueAtTime(.0001,now+.39);
    tone.connect(gain).connect(this.master);
    tone.start(now);
    tone.stop(now+.4);
  }

  playStep(stance) {
    this.leftStep = !this.leftStep;
    const level = stance === 'SPRINT' ? 0.31 : stance === 'CROUCH' ? 0.048 : 0.16;
    this._transient(0.135,690,level,this.leftStep ? -0.18 : 0.18);
  }

  playContact(pan,distance) {
    this._transient(0.21,4700-distance*75,0.52/(1+distance*0.1),pan);
  }

  playGunshot(type, isSuppressed) {
    this._ensure();
    const now = this.ctx.currentTime;
    const isAwp = type === 'awp';

    const isShotgun = type === 'm4';
    const isDeagle = type === 'deagle';
    const isAk = type === 'ak47';

    // 1. Sub-bass chest punch
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    const startF = isAwp ? 120 : isShotgun ? 135 : isDeagle ? 150 : isAk ? 155 : isSuppressed ? 195 : 165;
    sub.frequency.setValueAtTime(startF, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + (isAwp ? 0.34 : isShotgun ? 0.24 : 0.14));
    subGain.gain.setValueAtTime(isSuppressed ? 0.28 : isAwp ? 1.0 : isShotgun ? 0.92 : 0.72, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + (isAwp ? 0.38 : 0.18));
    sub.connect(subGain).connect(this.master);
    sub.start(now);
    sub.stop(now + 0.4);

    // 2. Sharp supersonic transient crack (muted for MP5SD)
    const crack = this.ctx.createBufferSource();
    crack.buffer = this._noiseBuffer(0.06);
    const hp = this.ctx.createBiquadFilter();
    hp.type = isSuppressed ? 'bandpass' : 'highpass';
    hp.frequency.value = isSuppressed ? 950 : 1400;
    const crackGain = this.ctx.createGain();
    crackGain.gain.setValueAtTime(isSuppressed ? 0.24 : isAwp ? 0.95 : 0.75, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    crack.connect(hp).connect(crackGain).connect(this.master);
    crack.start(now);

    // 3. CQB indoor room echo / tail
    const tailDur = isSuppressed ? 0.13 : isAwp ? 0.85 : 0.42;
    const tail = this.ctx.createBufferSource();
    tail.buffer = this._noiseBuffer(tailDur);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(isSuppressed ? 1100 : isAwp ? 1800 : 2400, now);
    lp.frequency.exponentialRampToValueAtTime(260, now + tailDur);
    const tailGain = this.ctx.createGain();
    tailGain.gain.setValueAtTime(isSuppressed ? 0.12 : isAwp ? 0.55 : 0.36, now + 0.02);
    tailGain.gain.exponentialRampToValueAtTime(0.001, now + tailDur);
    tail.connect(lp).connect(tailGain).connect(this.master);
    tail.start(now);

    // 4. Mechanical bolt clack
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

  playFlashbang() {
    this._ensure();
    const now = this.ctx.currentTime;
    const boom = this.ctx.createOscillator();
    const bG = this.ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(160, now);
    boom.frequency.exponentialRampToValueAtTime(24, now + 0.45);
    bG.gain.setValueAtTime(0.95, now);
    bG.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    boom.connect(bG).connect(this.master);
    boom.start(now);
    boom.stop(now + 0.52);

    const ring = this.ctx.createOscillator();
    const rG = this.ctx.createGain();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(3800, now);
    rG.gain.setValueAtTime(0.06, now);
    rG.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    ring.connect(rG).connect(this.master);
    ring.start(now);
    ring.stop(now + 0.92);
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

  playKillConfirm(streak = 1) {
    this._ensure();
    const now = this.ctx.currentTime;
    const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
    const freq = notes[Math.min(notes.length - 1, Math.max(0, streak - 1))];
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.14);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g).connect(this.master);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playExplosion() {
    this._ensure();
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const sG = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(95, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + 0.75);
    sG.gain.setValueAtTime(1.0, now);
    sG.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
    sub.connect(sG).connect(this.master);
    sub.start(now);
    sub.stop(now + 0.88);

    const blast = this.ctx.createBufferSource();
    blast.buffer = this._noiseBuffer(0.95);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1400, now);
    lp.frequency.exponentialRampToValueAtTime(140, now + 0.9);
    const bG = this.ctx.createGain();
    bG.gain.setValueAtTime(0.85, now);
    bG.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    blast.connect(lp).connect(bG).connect(this.master);
    blast.start(now);
  }

  playWoodShatter() {
    this._ensure();
    const now = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this._noiseBuffer(0.18);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1100;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.45, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    noise.connect(bp).connect(g).connect(this.master);
    noise.start(now);
  }

  playPickup() {
    this._ensure();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.setValueAtTime(880, now + 0.06);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g).connect(this.master);
    osc.start(now);
    osc.stop(now + 0.2);
  }
}
