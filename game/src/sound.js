// Stormpier Tournament — synthesized sound. No audio files: every splash,
// ding and thunderclap is a few oscillators and filtered noise, so the
// game ships as plain text and plays offline.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.rainGain = null;
  }

  wake() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startRain();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  noiseBuffer(seconds) {
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  startRain() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(2);
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.035;
    src.connect(filter).connect(this.rainGain).connect(this.master);
    src.start();
  }

  tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, freq, vol, type = 'bandpass', delay = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(dur + 0.05);
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  cast() { this.noise(0.35, 1600, 0.12); this.tone(500, 0.3, 'sine', 0.05, 900); }
  splash(big = false) { this.noise(big ? 0.5 : 0.3, big ? 500 : 800, big ? 0.3 : 0.18, 'lowpass'); }
  bite() { this.tone(1180, 0.12, 'triangle', 0.22); this.tone(1560, 0.16, 'triangle', 0.18, null, 0.07); }
  perfect() { [880, 1174, 1568].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.2, null, i * 0.06)); }
  reelTick() { this.tone(2100, 0.03, 'square', 0.03); }
  surge() { this.tone(160, 0.4, 'sawtooth', 0.1, 90); this.noise(0.4, 400, 0.12, 'lowpass'); }
  snap() { this.tone(1400, 0.15, 'square', 0.15, 200); this.noise(0.2, 2400, 0.15); }
  catchJingle(rare) {
    const notes = rare ? [659, 880, 1108, 1318, 1760] : [659, 880, 1108];
    notes.forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.2, null, i * 0.09));
    if (rare) this.noise(0.8, 3000, 0.06, 'highpass', 0.2);
  }
  crowd() { this.noise(1.1, 1100, 0.16); this.noise(1.1, 700, 0.1, 'bandpass', 0.15); }
  thunder() { this.noise(1.6, 120, 0.35, 'lowpass'); this.tone(55, 1.4, 'sine', 0.22, 38); }
  draft() { this.tone(523, 0.15, 'triangle', 0.16); this.tone(784, 0.2, 'triangle', 0.16, null, 0.1); }
  fanfare() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.2, null, i * 0.16)); }
}
