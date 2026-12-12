// Zero-dependency Web Audio API engine for timer alerts, ambient focus noise, and call ringtone

export const playCompletionChime = (enabled = true) => {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      gain.gain.setValueAtTime(0.001, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.12 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.6);
    });
    setTimeout(() => ctx.close().catch(() => {}), 1500);
  } catch {
    // Audio playback blocked or unavailable
  }
};

export class RingtonePlayer {
  constructor() {
    this.timer = null;
    this.ctx = null;
  }

  playPulse() {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.ctx) this.ctx = new AudioCtx();
      const now = this.ctx.currentTime;
      const freqs = [440, 480];
      freqs.forEach((f) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = f;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.08, now + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.9);
      });
    } catch {
      // Autoplay may block ringtone before interaction
    }
  }

  start() {
    this.stop();
    this.playPulse();
    this.timer = setInterval(() => this.playPulse(), 2100);
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export class AmbientSoundEngine {
  constructor() {
    this.ctx = null;
    this.source = null;
    this.oscillators = [];
    this.gainNode = null;
  }

  start(mode) {
    this.stop();
    if (mode === 'Silence' || typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.gainNode = this.ctx.createGain();
      this.gainNode.gain.setValueAtTime(0.05, this.ctx.currentTime);
      this.gainNode.connect(this.ctx.destination);

      if (mode === 'Heavy Rain') {
        const bufferSize = this.ctx.sampleRate * 2;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = buffer.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          output[i] = (lastOut + 0.04 * white) / 1.04;
          lastOut = output[i];
          output[i] *= 2.4;
        }
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 650;

        noise.connect(filter);
        filter.connect(this.gainNode);
        noise.start();
        this.source = noise;
      } else if (mode === 'Lo-Fi Pad') {
        const chord = [174.61, 220.0, 261.63, 329.63];
        this.gainNode.gain.setValueAtTime(0.025, this.ctx.currentTime);
        chord.forEach((freq) => {
          const osc = this.ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = freq;
          osc.connect(this.gainNode);
          osc.start();
          this.oscillators.push(osc);
        });
      }
    } catch {
      this.stop();
    }
  }

  stop() {
    try {
      if (this.source) {
        this.source.stop();
        this.source.disconnect();
        this.source = null;
      }
      this.oscillators.forEach((osc) => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {}
      });
      this.oscillators = [];
      if (this.ctx) {
        this.ctx.close().catch(() => {});
        this.ctx = null;
      }
    } catch {
      // Ignore cleanup failures
    }
  }
}
