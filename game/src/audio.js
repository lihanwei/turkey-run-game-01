// Synthesised sound effects and a small music loop for Gobble!
// Everything is built with the Web Audio API: no audio files, no network.
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicOn = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.nextNoteTime = 0;
  }

  ensure() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      this.ctx = new AudioContext();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return true;
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) this.stopMusic();
  }

  tone(freq, duration, type, volume, when, slideTo) {
    if (!this.ctx || this.muted) return;
    const start = when || this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  noise(duration, volume, when, lowpass) {
    if (!this.ctx || this.muted) return;
    const start = when || this.ctx.currentTime;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 900;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    source.start(start);
  }

  click() {
    this.tone(660, 0.07, 'triangle', 0.12);
  }

  jump() {
    this.tone(280, 0.16, 'square', 0.1, 0, 620);
  }

  doubleJump() {
    this.tone(420, 0.16, 'square', 0.1, 0, 880);
  }

  land() {
    this.noise(0.08, 0.08, 0, 500);
  }

  slide() {
    this.noise(0.14, 0.07, 0, 1200);
  }

  pickup() {
    this.tone(880, 0.09, 'sine', 0.14);
    this.tone(1318, 0.12, 'sine', 0.12, this.ctx ? this.ctx.currentTime + 0.07 : 0);
  }

  golden() {
    const base = this.ctx ? this.ctx.currentTime : 0;
    [523, 659, 784, 1046].forEach((freq, i) => {
      this.tone(freq, 0.14, 'triangle', 0.13, base + i * 0.06);
    });
  }

  feather() {
    this.tone(1046, 0.1, 'sine', 0.12, 0, 1568);
    this.tone(1568, 0.16, 'sine', 0.1, this.ctx ? this.ctx.currentTime + 0.08 : 0);
  }

  hit() {
    this.noise(0.22, 0.22, 0, 700);
    this.tone(140, 0.25, 'sawtooth', 0.16, 0, 60);
  }

  gobble() {
    if (!this.ctx || this.muted) return;
    const base = this.ctx.currentTime;
    for (let i = 0; i < 5; i++) {
      this.tone(300 + i * 30, 0.09, 'sawtooth', 0.09, base + i * 0.09, 180);
    }
  }

  farmerYell() {
    this.tone(180, 0.3, 'square', 0.14, 0, 90);
    this.noise(0.18, 0.1, 0, 500);
  }

  caught() {
    if (!this.ctx || this.muted) return;
    const base = this.ctx.currentTime;
    [392, 370, 349, 311].forEach((freq, i) => {
      this.tone(freq, 0.28, 'triangle', 0.14, base + i * 0.22);
    });
  }

  escaped() {
    if (!this.ctx || this.muted) return;
    const base = this.ctx.currentTime;
    [523, 659, 784, 1046, 1318].forEach((freq, i) => {
      this.tone(freq, 0.3, 'triangle', 0.13, base + i * 0.11);
    });
  }

  startMusic() {
    if (!this.ensure() || this.muted || this.musicOn) return;
    this.musicOn = true;
    this.musicStep = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.1;
    this.musicTimer = window.setInterval(() => this.scheduleMusic(), 90);
  }

  stopMusic() {
    this.musicOn = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  scheduleMusic() {
    if (!this.musicOn || !this.ctx || this.muted) return;
    const melody = [523, 0, 659, 784, 0, 659, 587, 523, 587, 659, 0, 784, 880, 784, 659, 0];
    const bass = [131, 0, 0, 0, 98, 0, 0, 0, 110, 0, 0, 0, 131, 0, 98, 0];
    while (this.nextNoteTime < this.ctx.currentTime + 0.35) {
      const step = this.musicStep % 16;
      const note = melody[step];
      if (note) this.tone(note, 0.2, 'triangle', 0.05, this.nextNoteTime);
      const low = bass[step];
      if (low) this.tone(low, 0.24, 'sine', 0.07, this.nextNoteTime);
      this.nextNoteTime += 0.21;
      this.musicStep++;
    }
  }
}
