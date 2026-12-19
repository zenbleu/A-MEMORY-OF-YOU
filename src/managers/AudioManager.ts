import type { GameSettings } from '../types/game';

class AudioManager {
  private ctx: AudioContext | null = null;
  private bgmGain: GainNode | null = null;
  private bgmTimer: number | null = null;
  private isBgmPlaying = false;
  private chordIndex = 0;

  private settings: GameSettings = {
    masterVolume: 80,
    musicVolume: 75,
    sfxVolume: 80,
    fullscreen: false,
  };

  updateSettings(settings: GameSettings): void {
    this.settings = settings;
    if (this.bgmGain && this.ctx) {
      const target = this.getEffectiveMusicGain() * 0.08;
      this.bgmGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
    }
  }

  private getEffectiveSfxGain(): number {
    return (this.settings.masterVolume / 100) * (this.settings.sfxVolume / 100);
  }

  private getEffectiveMusicGain(): number {
    return (this.settings.masterVolume / 100) * (this.settings.musicVolume / 100);
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  startMorningMusic(): void {
    if (this.isBgmPlaying) return;
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const masterBgm = ctx.createGain();
      masterBgm.gain.setValueAtTime(0.0001, ctx.currentTime);
      masterBgm.gain.linearRampToValueAtTime(
        Math.max(0.0001, this.getEffectiveMusicGain() * 0.08),
        ctx.currentTime + 1.4,
      );
      masterBgm.connect(ctx.destination);
      this.bgmGain = masterBgm;
      this.isBgmPlaying = true;
      this.chordIndex = 0;

      // Restrained warm morning electric-pad progression (Fmaj7 - Dm9 - Bbmaj7 - C6)
      const progression: number[][] = [
        [174.61, 220.0, 261.63, 329.63],
        [146.83, 220.0, 261.63, 329.63],
        [116.54, 174.61, 220.0, 293.66],
        [130.81, 196.0, 220.0, 261.63],
      ];

      const scheduleChord = () => {
        if (!this.isBgmPlaying || !this.ctx || !this.bgmGain) return;
        const freqs = progression[this.chordIndex % progression.length];
        this.chordIndex += 1;
        const now = this.ctx.currentTime;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(780, now);
        filter.connect(this.bgmGain);

        for (const freq of freqs) {
          const osc = this.ctx.createOscillator();
          const noteGain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);

          noteGain.gain.setValueAtTime(0.0001, now);
          noteGain.gain.linearRampToValueAtTime(0.22, now + 1.2);
          noteGain.gain.setValueAtTime(0.22, now + 3.4);
          noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 4.8);

          osc.connect(noteGain);
          noteGain.connect(filter);
          osc.start(now);
          osc.stop(now + 4.9);
        }
      };

      scheduleChord();
      this.bgmTimer = window.setInterval(scheduleChord, 4600);
    } catch {
      // Ignore audio errors gracefully when browser blocks autoplay before interaction.
    }
  }

  stopMorningMusic(): void {
    this.isBgmPlaying = false;
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.bgmGain && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.bgmGain.gain.cancelScheduledValues(now);
        this.bgmGain.gain.setTargetAtTime(0.0001, now, 0.2);
      } catch {
        // Ignore cleanup errors.
      }
      this.bgmGain = null;
    }
  }

  playHover(): void {
    const gainLevel = this.getEffectiveSfxGain();
    if (gainLevel <= 0.005) return;
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(540, now);
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.04);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.025 * gainLevel, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.065);
    } catch {
      // Ignore audio failures gracefully.
    }
  }

  playConfirm(): void {
    const gainLevel = this.getEffectiveSfxGain();
    if (gainLevel <= 0.005) return;
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.08);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.05 * gainLevel, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch {
      // Ignore audio failures gracefully.
    }
  }

  playDialogueAdvance(): void {
    const gainLevel = this.getEffectiveSfxGain();
    if (gainLevel <= 0.005) return;
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(410, now);
      osc.frequency.exponentialRampToValueAtTime(490, now + 0.03);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.014 * gainLevel, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    } catch {
      // Ignore audio failures gracefully.
    }
  }

  playPhoneBuzz(): void {
    const gainLevel = this.getEffectiveSfxGain();
    if (gainLevel <= 0.005) return;
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      for (const offset of [0, 0.16]) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(135, now + offset);
        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.linearRampToValueAtTime(0.04 * gainLevel, now + offset + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.11);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.12);
      }
    } catch {
      // Ignore audio failures gracefully.
    }
  }

  playMessageChime(): void {
    const gainLevel = this.getEffectiveSfxGain();
    if (gainLevel <= 0.005) return;
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.05);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.03 * gainLevel, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch {
      // Ignore audio failures gracefully.
    }
  }

  playSceneTransition(): void {
    const gainLevel = this.getEffectiveSfxGain();
    if (gainLevel <= 0.005) return;
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const freqs = [293.66, 440.0, 523.25];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.09);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.09);
        gain.gain.linearRampToValueAtTime(0.028 * gainLevel, now + idx * 0.09 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 0.65);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 0.7);
      });
    } catch {
      // Ignore audio failures gracefully.
    }
  }
}

export const audioManager = new AudioManager();
