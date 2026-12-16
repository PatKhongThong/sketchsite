// Procedural WebAudio Tactical Sound Synthesizer (zero external audio dependencies)
export class SoundEngine {
  constructor() {
    this.ctx = null;
  }

  _ensure() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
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

    // Punchy low-end thump
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'triangle';
    if (type === 'awp') {
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.28);
      oscGain.gain.setValueAtTime(0.9, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    } else {
      osc.frequency.setValueAtTime(175, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);
      oscGain.gain.setValueAtTime(0.65, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    }
    osc.connect(oscGain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.35);

    // Supersonic crack + tail
    const dur = type === 'awp' ? 0.65 : 0.28;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this._noiseBuffer(dur);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(type === 'awp' ? 1100 : 1800, now);
    filter.Q.value = 0.7;

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(type === 'awp' ? 0.85 : 0.55, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter).connect(nGain).connect(this.ctx.destination);
    noise.start(now);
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
      osc.connect(gain).connect(this.ctx.destination);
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
      osc.connect(g).connect(this.ctx.destination);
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
    osc.frequency.setValueAtTime(headshot ? 1480 : 620, now);
    osc.frequency.exponentialRampToValueAtTime(headshot ? 2100 : 320, now + 0.07);
    g.gain.setValueAtTime(headshot ? 0.35 : 0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }
}
