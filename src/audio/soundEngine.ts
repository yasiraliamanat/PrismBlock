class SoundEngine {
  private ctx: AudioContext | null = null;
  private soundEnabled = true;
  private musicEnabled = false;
  private musicInterval: number | null = null;
  private musicStep = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setPreferences(sound: boolean, music: boolean): void {
    this.soundEnabled = sound;
    const musicChanged = this.musicEnabled !== music;
    this.musicEnabled = music;
    if (musicChanged) {
      if (music) {
        this.startMusic();
      } else {
        this.stopMusic();
      }
    }
  }

  unlock(): void {
    this.ensureContext();
    if (this.musicEnabled && this.musicInterval === null) {
      this.startMusic();
    }
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.12,
    delaySec = 0,
    endFreq?: number
  ): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  playClick(): void {
    this.playTone(540, 0.06, 'sine', 0.06, 0, 620);
  }

  playPickup(): void {
    this.playTone(330, 0.07, 'triangle', 0.08, 0, 440);
  }

  playPlace(cellCount: number): void {
    const base = 240 + Math.min(cellCount, 6) * 18;
    this.playTone(base, 0.09, 'triangle', 0.13, 0, base * 0.72);
    this.playTone(base * 1.5, 0.06, 'sine', 0.05, 0.02);
  }

  playClear(comboCount: number): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    const count = Math.min(notes.length, Math.max(2, comboCount + 1));
    for (let i = 0; i < count; i++) {
      this.playTone(notes[i], 0.19, 'triangle', 0.12, i * 0.055);
    }
  }

  playBomb(): void {
    this.playTone(170, 0.28, 'sawtooth', 0.14, 0, 48);
    this.playTone(260, 0.18, 'triangle', 0.09, 0.03, 90);
  }

  playPowerUp(): void {
    this.playTone(440, 0.09, 'sine', 0.09, 0);
    this.playTone(660, 0.12, 'triangle', 0.09, 0.05);
  }

  playCoin(): void {
    this.playTone(987.77, 0.07, 'sine', 0.08, 0);
    this.playTone(1318.51, 0.14, 'sine', 0.09, 0.06);
  }

  playVictory(): void {
    const fanfare = [523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((f, idx) => {
      this.playTone(f, 0.24, 'triangle', 0.12, idx * 0.09);
    });
  }

  playGameOver(): void {
    const tones = [392, 349.23, 311.13, 261.63];
    tones.forEach((f, idx) => {
      this.playTone(f, 0.22, 'sawtooth', 0.07, idx * 0.11);
    });
  }

  startMusic(): void {
    if (typeof window === 'undefined' || !this.musicEnabled) return;
    if (this.musicInterval !== null) return;
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 392.0, 329.63];
    this.musicInterval = window.setInterval(() => {
      if (!this.musicEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;
      const freq = scale[this.musicStep % scale.length];
      this.musicStep++;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.028, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.45);
    }, 520);
  }

  stopMusic(): void {
    if (this.musicInterval !== null) {
      window.clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }
}

export const soundEngine = new SoundEngine();
