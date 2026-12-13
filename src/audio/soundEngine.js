/**
 * Motor de Áudio Procedural via Web Audio API — Beta 4.0 Mobile
 * Inclui desbloqueio automático no primeiro toque (iOS/Android), volume mestre e controle de música.
 */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.masterVolume = 1.0;
    this.musicEnabled = true;
    this.musicMode = 'none';
    this.musicTimer = null;
    this.musicStep = 0;

    if (typeof window !== 'undefined') {
      const unlock = () => {
        this.ensureCtx();
      };
      window.addEventListener('touchstart', unlock, { once: true, passive: true });
      window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    }
  }

  ensureCtx() {
    if (this.muted || this.masterVolume <= 0) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  setVolume(vol) {
    this.masterVolume = Math.max(0, Math.min(1, Number(vol) || 0));
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = Boolean(enabled);
    if (!this.musicEnabled && this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    } else if (this.musicEnabled && this.musicMode && this.musicMode !== 'none' && !this.musicTimer) {
      const current = this.musicMode;
      this.musicMode = 'none';
      this.setMusicMode(current);
    }
  }

  tone({ freq = 440, endFreq = null, type = 'square', duration = 0.12, gain = 0.1, delay = 0 }) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const scaledGain = gain * this.masterVolume;
    if (scaledGain <= 0.0005) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(scaledGain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  noise({ duration = 0.09, gain = 0.08, highpass = 400, lowpass = 3000, delay = 0 }) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const scaledGain = gain * this.masterVolume;
    if (scaledGain <= 0.0005) return;
    const t0 = ctx.currentTime + delay;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime((highpass + lowpass) * 0.5, t0);

    const g = ctx.createGain();
    g.gain.setValueAtTime(scaledGain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(t0);
  }

  playClick() {
    this.tone({ freq: 680, endFreq: 860, type: 'triangle', duration: 0.055, gain: 0.08 });
  }

  playStep(inWater = false) {
    if (inWater) {
      this.noise({ duration: 0.11, gain: 0.06, highpass: 350, lowpass: 1400 });
    } else {
      this.noise({ duration: 0.055, gain: 0.035, highpass: 180, lowpass: 850 });
    }
  }

  playBreak() {
    this.noise({ duration: 0.12, gain: 0.12, highpass: 300, lowpass: 2400 });
    this.tone({ freq: 210, endFreq: 95, type: 'square', duration: 0.09, gain: 0.06 });
  }

  playPlace() {
    this.tone({ freq: 260, endFreq: 390, type: 'triangle', duration: 0.075, gain: 0.08 });
  }

  playBattleStart() {
    const notes = [330, 440, 554, 659];
    notes.forEach((n, idx) => {
      this.tone({ freq: n, type: 'square', duration: 0.09, gain: 0.075, delay: idx * 0.06 });
    });
  }

  playAttack(element = 'neutro') {
    if (element === 'fogo') {
      this.noise({ duration: 0.25, gain: 0.12, highpass: 500, lowpass: 2800 });
      this.tone({ freq: 340, endFreq: 140, type: 'sawtooth', duration: 0.22, gain: 0.08 });
    } else if (element === 'agua' || element === 'gelo') {
      this.noise({ duration: 0.22, gain: 0.1, highpass: 900, lowpass: 3800 });
      this.tone({ freq: 580, endFreq: 920, type: 'sine', duration: 0.18, gain: 0.07 });
    } else if (element === 'eletrico') {
      this.tone({ freq: 920, endFreq: 320, type: 'sawtooth', duration: 0.15, gain: 0.09 });
      this.tone({ freq: 1180, endFreq: 450, type: 'square', duration: 0.12, gain: 0.06, delay: 0.05 });
    } else if (element === 'sombrio') {
      this.tone({ freq: 280, endFreq: 110, type: 'sawtooth', duration: 0.25, gain: 0.09 });
    } else {
      this.tone({ freq: 440, endFreq: 220, type: 'triangle', duration: 0.14, gain: 0.09 });
    }
  }

  playHit(mult = 1.0) {
    if (mult > 1.05) {
      this.tone({ freq: 520, endFreq: 880, type: 'square', duration: 0.1, gain: 0.09 });
      this.tone({ freq: 720, endFreq: 1040, type: 'square', duration: 0.14, gain: 0.08, delay: 0.08 });
    } else if (mult < 0.95) {
      this.tone({ freq: 190, endFreq: 120, type: 'triangle', duration: 0.12, gain: 0.08 });
    } else {
      this.noise({ duration: 0.1, gain: 0.1, highpass: 200, lowpass: 1400 });
      this.tone({ freq: 240, endFreq: 130, type: 'square', duration: 0.1, gain: 0.07 });
    }
  }

  playOrbThrow() {
    this.tone({ freq: 380, endFreq: 820, type: 'sine', duration: 0.2, gain: 0.09 });
  }

  playOrbShake(step = 1) {
    this.tone({ freq: 300 + step * 55, endFreq: 240, type: 'triangle', duration: 0.11, gain: 0.08 });
  }

  playCaptureSuccess() {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      this.tone({ freq, type: 'triangle', duration: 0.16, gain: 0.1, delay: i * 0.11 });
    });
  }

  playCaptureFail() {
    this.tone({ freq: 330, endFreq: 180, type: 'sawtooth', duration: 0.22, gain: 0.08 });
  }

  playHeal() {
    [440, 554, 659, 880].forEach((freq, i) => {
      this.tone({ freq, type: 'sine', duration: 0.14, gain: 0.09, delay: i * 0.07 });
    });
  }

  playLevelUp() {
    [440, 554, 659, 880, 1108].forEach((freq, i) => {
      this.tone({ freq, type: 'square', duration: 0.13, gain: 0.08, delay: i * 0.08 });
    });
  }

  playPickup() {
    this.tone({ freq: 740, endFreq: 1120, type: 'triangle', duration: 0.08, gain: 0.07 });
  }

  playEvolution() {
    [392, 494, 587, 784, 988, 1174].forEach((freq, i) => {
      this.tone({ freq, type: 'triangle', duration: 0.18, gain: 0.1, delay: i * 0.1 });
    });
  }

  playQuestComplete() {
    [523, 659, 784, 1046, 1318].forEach((freq, i) => {
      this.tone({ freq, type: 'sine', duration: 0.15, gain: 0.09, delay: i * 0.08 });
    });
  }

  playWhistle() {
    this.tone({ freq: 880, endFreq: 1320, type: 'sine', duration: 0.14, gain: 0.085 });
    this.tone({ freq: 1180, endFreq: 1480, type: 'sine', duration: 0.16, gain: 0.075, delay: 0.14 });
  }

  playAlert() {
    this.tone({ freq: 720, endFreq: 980, type: 'square', duration: 0.09, gain: 0.07 });
  }

  playColosso() {
    this.noise({ duration: 0.35, gain: 0.14, highpass: 80, lowpass: 600 });
    [110, 146.8, 220, 330].forEach((freq, i) => {
      this.tone({ freq, type: 'sawtooth', duration: 0.28, gain: 0.09, delay: i * 0.08 });
    });
  }

  setMusicMode(mode) {
    if (this.musicMode === mode) return;
    this.musicMode = mode;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.musicStep = 0;
    if (mode === 'none' || !this.musicEnabled) return;

    const patterns = {
      title: { tempo: 480, type: 'sine', gain: 0.024, notes: [261.6, 329.6, 392.0, 523.3, 392.0, 329.6, 293.7, 392.0] },
      explore: { tempo: 560, type: 'triangle', gain: 0.022, notes: [329.6, 392.0, 440.0, 523.3, 440.0, 392.0, 293.7, 329.6] },
      battle: { tempo: 240, type: 'square', gain: 0.02, notes: [330, 392, 440, 392, 494, 440, 392, 330] },
      boss: { tempo: 210, type: 'sawtooth', gain: 0.022, notes: [220, 261.6, 330, 293.7, 220, 349.2, 330, 246.9] }
    };

    const cfg = patterns[mode];
    if (!cfg) return;

    this.musicTimer = setInterval(() => {
      if (!this.musicEnabled || this.muted || this.masterVolume <= 0 || !this.ctx || this.ctx.state !== 'running') {
        return;
      }
      const freq = cfg.notes[this.musicStep % cfg.notes.length];
      this.musicStep += 1;
      this.tone({
        freq,
        type: cfg.type,
        duration: (cfg.tempo / 1000) * 0.78,
        gain: cfg.gain
      });
    }, cfg.tempo);
  }
}

export const soundEngine = new SoundEngine();
