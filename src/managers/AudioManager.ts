import type { BgmId, GameSettings, SfxId } from '../types/game';

const BGM_PROGRESSIONS: Record<Exclude<BgmId, 'Fade_Out'>, { chords: number[][]; filterHz: number; intervalMs: number }> = {
  Morning_Routine_Soft: {
    // Warm morning electric-pad progression (Fmaj7 - Dm9 - Bbmaj7 - C6)
    chords: [
      [174.61, 220.0, 261.63, 329.63],
      [146.83, 220.0, 261.63, 329.63],
      [116.54, 174.61, 220.0, 293.66],
      [130.81, 196.0, 220.0, 261.63],
    ],
    filterHz: 780,
    intervalMs: 4600,
  },
  Workplace_Steady: {
    // Focused, measured mid-morning progression (Cmaj7 - Am7 - Fmaj7 - G6)
    chords: [
      [130.81, 196.0, 246.94, 329.63],
      [110.0, 164.81, 220.0, 261.63],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 329.63],
    ],
    filterHz: 680,
    intervalMs: 4800,
  },
  Evening_Stroll: {
    // Cool dusk stroll (Ebmaj7 - Cm9 - Abmaj7 - Bb6)
    chords: [
      [155.56, 196.0, 233.08, 293.66],
      [130.81, 196.0, 233.08, 293.66],
      [103.83, 155.56, 196.0, 261.63],
      [116.54, 174.61, 196.0, 233.08],
    ],
    filterHz: 720,
    intervalMs: 4800,
  },
  Warm_Evening: {
    // Intimate restaurant amber warmth (Gmaj7 - Em9 - Cmaj7 - D6)
    chords: [
      [196.0, 246.94, 293.66, 369.99],
      [164.81, 246.94, 293.66, 369.99],
      [130.81, 196.0, 246.94, 329.63],
      [146.83, 220.0, 246.94, 293.66],
    ],
    filterHz: 760,
    intervalMs: 4700,
  },
  Family_Warmth: {
    // Hearth / family home warmth (Dmaj7 - Bm7 - Gmaj7 - A6)
    chords: [
      [146.83, 220.0, 277.18, 329.63],
      [123.47, 185.0, 220.0, 293.66],
      [196.0, 246.94, 293.66, 369.99],
      [110.0, 164.81, 220.0, 277.18],
    ],
    filterHz: 820,
    intervalMs: 4600,
  },
  Memory_Fragment_Warm: {
    // Nostalgic warm memory pad (Amaj7 - F#m7 - Dmaj7 - E6)
    chords: [
      [220.0, 277.18, 329.63, 415.3],
      [185.0, 220.0, 277.18, 329.63],
      [146.83, 220.0, 277.18, 329.63],
      [164.81, 246.94, 277.18, 329.63],
    ],
    filterHz: 650,
    intervalMs: 5000,
  },
};

class AudioManager {
  private ctx: AudioContext | null = null;
  private bgmGain: GainNode | null = null;
  private bgmTimer: number | null = null;
  private activeBgm: Exclude<BgmId, 'Fade_Out'> | null = null;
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

  setBgm(bgm: BgmId | null): void {
    if (!bgm || bgm === 'Fade_Out') {
      this.stopBgm();
      return;
    }
    if (this.activeBgm === bgm) {
      return;
    }
    this.stopBgm();
    this.startTrack(bgm);
  }

  startMorningMusic(): void {
    this.setBgm('Morning_Routine_Soft');
  }

  stopMorningMusic(): void {
    this.stopBgm();
  }

  stopBgm(): void {
    this.activeBgm = null;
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

  private startTrack(track: Exclude<BgmId, 'Fade_Out'>): void {
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const config = BGM_PROGRESSIONS[track];
      const masterBgm = ctx.createGain();
      masterBgm.gain.setValueAtTime(0.0001, ctx.currentTime);
      masterBgm.gain.linearRampToValueAtTime(
        Math.max(0.0001, this.getEffectiveMusicGain() * 0.08),
        ctx.currentTime + 1.4,
      );
      masterBgm.connect(ctx.destination);
      this.bgmGain = masterBgm;
      this.activeBgm = track;
      this.chordIndex = 0;

      const scheduleChord = () => {
        if (this.activeBgm !== track || !this.ctx || !this.bgmGain) return;
        const freqs = config.chords[this.chordIndex % config.chords.length];
        this.chordIndex += 1;
        const now = this.ctx.currentTime;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(config.filterHz, now);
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
      this.bgmTimer = window.setInterval(scheduleChord, config.intervalMs);
    } catch {
      // Ignore audio errors gracefully when browser blocks autoplay before interaction.
    }
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    volume: number,
    type: OscillatorType = 'sine',
    delaySec = 0,
  ): void {
    const gainLevel = this.getEffectiveSfxGain();
    if (gainLevel <= 0.005) return;
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const start = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, start);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), start + durationSec * 0.85);
      }
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume * gainLevel, start + Math.min(0.018, durationSec * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + durationSec + 0.01);
    } catch {
      // Ignore audio failures gracefully.
    }
  }

  playHover(): void {
    this.playTone(540, 660, 0.06, 0.025, 'sine');
  }

  playConfirm(): void {
    this.playTone(440, 620, 0.14, 0.05, 'triangle');
  }

  playDialogueAdvance(): void {
    this.playTone(410, 490, 0.045, 0.014, 'sine');
  }

  playPhoneBuzz(): void {
    this.playTone(135, 135, 0.11, 0.04, 'triangle', 0);
    this.playTone(135, 135, 0.11, 0.04, 'triangle', 0.16);
  }

  playMessageChime(): void {
    this.playTone(760, 980, 0.14, 0.03, 'sine');
  }

  playSceneTransition(): void {
    const freqs = [293.66, 440.0, 523.25];
    freqs.forEach((f, idx) => {
      this.playTone(f, f, 0.65, 0.028, 'sine', idx * 0.09);
    });
  }

  playSfx(sfx: SfxId): void {
    switch (sfx) {
      case 'Phone_Buzz_Nightstand':
      case 'Phone_Buzz_Pocket':
      case 'Phone_Buzz_Desk':
        this.playPhoneBuzz();
        break;
      case 'Phone_Notification':
        this.playMessageChime();
        break;
      case 'Phone_Ring':
        this.playTone(523.25, 659.25, 0.22, 0.035, 'sine', 0);
        this.playTone(523.25, 659.25, 0.22, 0.035, 'sine', 0.28);
        break;
      case 'Call_End':
        this.playTone(420, 260, 0.12, 0.028, 'sine');
        break;
      case 'Door_Chime_Soft':
      case 'Elevator_Chime':
        this.playTone(784, 784, 0.28, 0.025, 'sine', 0);
        this.playTone(1046.5, 1046.5, 0.35, 0.022, 'sine', 0.12);
        break;
      case 'Glass_Clink_Clear':
        this.playTone(1760, 1740, 0.48, 0.032, 'sine');
        this.playTone(2640, 2610, 0.36, 0.018, 'sine');
        break;
      case 'Glass_Set_Down':
      case 'Plates_Set_Down':
      case 'Table_Tap':
      case 'Door_Lock_Click':
        this.playTone(220, 140, 0.07, 0.028, 'triangle');
        break;
      case 'Gate_Squeak':
        this.playTone(460, 590, 0.24, 0.02, 'sine');
        break;
      case 'Door_Bang_Rain':
        this.playTone(150, 75, 0.18, 0.045, 'triangle');
        break;
      case 'Curtains_Draw':
      case 'Water_Splash':
      case 'Fridge_Open':
      case 'Stove_Sizzle':
      case 'Coffee_Machine_Whir':
      case 'Tea_Pour':
      case 'Rain_Window_Soft':
        this.playTone(280, 320, 0.16, 0.014, 'sine');
        break;
    }
  }
}

export const audioManager = new AudioManager();
