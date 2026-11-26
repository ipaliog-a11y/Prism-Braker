// Procedural Web Audio API arcade sound synthesizer & adaptive music coordinator

import { AdaptiveMusicEngine, type MusicIntensityState } from './music';

const PENTATONIC_RATIOS = [1, 1.125, 1.25, 1.5, 1.667, 2, 2.25, 2.5, 3];

export class ArcadeAudio {
  private ctx: AudioContext | null = null;
  private music = new AdaptiveMusicEngine();
  private enabled = true;
  private volume = 0.55;
  private musicEnabled = true;
  private musicVolume = 0.45;
  private lastLaserAt = 0;

  public configure(
    enabled: boolean,
    volume: number,
    musicEnabled = this.musicEnabled,
    musicVolume = this.musicVolume
  ): void {
    this.enabled = enabled;
    this.volume = Math.min(1, Math.max(0, volume));
    this.musicEnabled = musicEnabled;
    this.musicVolume = Math.min(1, Math.max(0, musicVolume));
    this.music.configure(this.enabled && this.musicEnabled, this.musicVolume);
  }

  public setMusicIntensity(state: Partial<MusicIntensityState>): void {
    this.music.setIntensity(state);
  }

  public stopMusic(): void {
    this.music.stop();
  }

  public dispose(): void {
    this.music.dispose();
  }

  private ensureContext(forMusic = false): AudioContext | null {
    if (!this.enabled) return null;
    if (!forMusic && this.volume <= 0.001) return null;
    if (forMusic && (!this.musicEnabled || this.musicVolume <= 0.001)) return null;

    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.music.attachContext(this.ctx);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.music.attachContext(this.ctx);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    const peak = Math.max(0.0001, gainPeak * this.volume);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  public playPaddleBounce(speedFactor = 1): void {
    const base = 240 + Math.min(100, speedFactor * 45);
    this.tone(base, base * 1.38, 0.075, 'triangle', 0.24);
    this.tone(base * 2, base * 1.5, 0.045, 'sine', 0.09);
  }

  public playWallBounce(): void {
    this.tone(175, 130, 0.045, 'sine', 0.14);
  }

  public playBrickBreak(combo: number): void {
    const idx = Math.min(PENTATONIC_RATIOS.length - 1, Math.max(0, combo - 1));
    const root = 330 * PENTATONIC_RATIOS[idx];
    this.tone(root, root * 1.18, 0.09, 'square', 0.14);
    this.tone(root * 1.5, root * 1.25, 0.11, 'triangle', 0.12, 0.015);
  }

  public playBrickArmorClang(): void {
    this.tone(520, 390, 0.06, 'sawtooth', 0.12);
    this.tone(780, 620, 0.05, 'triangle', 0.09, 0.01);
  }

  public playExplosion(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.tone(140, 36, 0.28, 'sawtooth', 0.28);
    this.tone(92, 28, 0.34, 'triangle', 0.24, 0.02);

    // Filtered noise burst for crisp arcade crunch
    const bufferSize = Math.floor(ctx.sampleRate * 0.18);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.18);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22 * this.volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  public playLaser(): void {
    const now = performance.now();
    if (now - this.lastLaserAt < 65) return;
    this.lastLaserAt = now;
    this.tone(980, 310, 0.065, 'sawtooth', 0.095);
  }

  public playPowerUp(): void {
    this.tone(440, 554, 0.08, 'triangle', 0.18, 0);
    this.tone(554, 659, 0.08, 'triangle', 0.18, 0.055);
    this.tone(659, 880, 0.14, 'sine', 0.2, 0.11);
  }

  public playShieldSave(): void {
    this.tone(260, 520, 0.14, 'sine', 0.24);
    this.tone(520, 780, 0.16, 'triangle', 0.16, 0.05);
  }

  public playBossHit(phaseBreak = false): void {
    if (phaseBreak) {
      this.playExplosion();
      this.tone(220, 110, 0.28, 'sawtooth', 0.22, 0.05);
      this.tone(440, 220, 0.25, 'square', 0.14, 0.12);
    } else {
      this.tone(210, 145, 0.09, 'sawtooth', 0.18);
      this.tone(420, 310, 0.07, 'square', 0.1);
    }
  }

  public playBossTelegraph(): void {
    this.tone(580, 740, 0.12, 'sine', 0.12);
    this.tone(740, 920, 0.12, 'sine', 0.1, 0.12);
  }

  public playBossBeamFire(): void {
    this.tone(190, 95, 0.26, 'sawtooth', 0.2);
  }

  public playLifeLost(): void {
    this.tone(280, 190, 0.14, 'sawtooth', 0.22, 0);
    this.tone(190, 120, 0.18, 'sawtooth', 0.22, 0.11);
    this.tone(120, 68, 0.26, 'triangle', 0.2, 0.24);
  }

  public playStageClear(isBoss = false): void {
    const notes = isBoss ? [392, 493.88, 587.33, 783.99, 987.77] : [392, 493.88, 587.33, 783.99];
    notes.forEach((n, i) => {
      this.tone(n, n * 1.02, 0.16, 'triangle', 0.2, i * 0.085);
    });
  }

  public playAchievementUnlock(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.tone(n, n * 1.01, 0.14, 'sine', 0.18, i * 0.065);
    });
  }
}
