// Sample-accurate Web Audio API adaptive synthwave background music engine

export interface MusicIntensityState {
  playing: boolean;
  stage: number;
  combo: number;
  isBossStage: boolean;
  bossPhase: 1 | 2;
}

const LOOKAHEAD_SEC = 0.12;
const SCHEDULER_INTERVAL_MS = 25;

// Regular stage harmonic progression (A minor synthwave: Am -> F -> C -> G)
const STAGE_BASS_MIDI = [45, 41, 48, 43];
const STAGE_ARP_CHORDS: number[][] = [
  [57, 60, 64, 69, 72, 69, 64, 60], // Am
  [53, 57, 60, 65, 69, 65, 60, 57], // F
  [60, 64, 67, 72, 76, 72, 67, 64], // C
  [55, 59, 62, 67, 71, 67, 62, 59], // G
];

// Boss stage harmonic progression (D Phrygian / minor tension: Dm -> Eb -> C -> A)
const BOSS_BASS_MIDI = [38, 39, 36, 45];
const BOSS_ARP_CHORDS: number[][] = [
  [50, 53, 57, 62, 65, 62, 57, 53], // Dm
  [51, 55, 58, 63, 67, 63, 58, 55], // Eb (Phrygian tension)
  [48, 52, 55, 60, 64, 60, 55, 52], // C
  [45, 49, 52, 57, 61, 57, 52, 49], // A (Dominant pull)
];

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class AdaptiveMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private schedulerTimer: number | null = null;
  private nextNoteTime = 0;
  private stepIndex = 0;

  private enabled = true;
  private volume = 0.45;
  private currentBpm = 116;
  private targetBpm = 116;

  private intensity: MusicIntensityState = {
    playing: false,
    stage: 1,
    combo: 0,
    isBossStage: false,
    bossPhase: 1,
  };

  public attachContext(ctx: AudioContext): void {
    if (this.ctx === ctx) return;
    this.ctx = ctx;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.connect(ctx.destination);
    this.masterGain = gain;

    // Pre-build a short noise buffer once for crisp hi-hat & snare transients
    const length = Math.floor(ctx.sampleRate * 0.2);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;

    this.syncPlayback();
  }

  public configure(enabled: boolean, volume: number): void {
    this.enabled = enabled;
    this.volume = Math.min(1, Math.max(0, volume));
    this.syncGain();
    this.syncPlayback();
  }

  public setIntensity(next: Partial<MusicIntensityState>): void {
    this.intensity = { ...this.intensity, ...next };
    this.recomputeTargetBpm();
    this.syncPlayback();
  }

  public getCurrentBpm(): number {
    return Math.round(this.currentBpm);
  }

  public stop(): void {
    this.intensity.playing = false;
    this.stopScheduler();
    this.syncGain();
  }

  public dispose(): void {
    this.stopScheduler();
    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // Ignore disconnect errors on torn-down contexts
      }
      this.masterGain = null;
    }
    this.ctx = null;
    this.noiseBuffer = null;
  }

  private recomputeTargetBpm(): void {
    const { stage, combo, isBossStage, bossPhase } = this.intensity;
    if (isBossStage) {
      const bossBase = bossPhase === 2 ? 156 : 144;
      const comboBoost = Math.min(14, combo * 1.2);
      this.targetBpm = bossBase + comboBoost;
    } else {
      const stageBase = Math.min(128, 116 + Math.max(0, stage - 1) * 1.5);
      const comboBoost = Math.min(28, combo * 2.1);
      this.targetBpm = stageBase + comboBoost;
    }
  }

  private shouldRun(): boolean {
    return Boolean(this.ctx && this.masterGain && this.enabled && this.volume > 0.001 && this.intensity.playing);
  }

  private syncGain(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const target = this.shouldRun() ? this.volume * 0.28 : 0.0001;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(Math.max(0.0001, target), now, 0.045);
  }

  private syncPlayback(): void {
    this.syncGain();

    if (this.shouldRun()) {
      if (this.schedulerTimer === null && this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        // Snap BPM cleanly on fresh start or boss transition start
        if (Math.abs(this.currentBpm - this.targetBpm) > 22) {
          this.currentBpm = this.targetBpm;
        }
        this.nextNoteTime = this.ctx.currentTime + 0.05;
        this.schedulerTimer = window.setInterval(this.tickScheduler, SCHEDULER_INTERVAL_MS);
      }
    } else {
      this.stopScheduler();
    }
  }

  private stopScheduler(): void {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  private tickScheduler = (): void => {
    if (!this.ctx || !this.masterGain || !this.shouldRun()) {
      this.stopScheduler();
      return;
    }

    // Prevent catch-up burst if tab lagged briefly
    if (this.nextNoteTime < this.ctx.currentTime - 0.15) {
      this.nextNoteTime = this.ctx.currentTime + 0.04;
    }

    while (this.nextNoteTime < this.ctx.currentTime + LOOKAHEAD_SEC) {
      this.scheduleStep(this.stepIndex, this.nextNoteTime);

      // Smoothly interpolate tempo toward target BPM on each 16th note
      this.currentBpm += (this.targetBpm - this.currentBpm) * 0.18;
      const sixteenthDuration = 60 / this.currentBpm / 4;
      this.nextNoteTime += sixteenthDuration;
      this.stepIndex = (this.stepIndex + 1) % 64;
    }
  };

  private scheduleStep(step: number, time: number): void {
    if (!this.ctx || !this.masterGain) return;

    const { combo, isBossStage, bossPhase } = this.intensity;
    const bar = Math.floor(step / 16) % 4;
    const beatStep = step % 16;
    const stepDur = 60 / this.currentBpm / 4;

    const bassRoots = isBossStage ? BOSS_BASS_MIDI : STAGE_BASS_MIDI;
    const arpChords = isBossStage ? BOSS_ARP_CHORDS : STAGE_ARP_CHORDS;
    const rootMidi = bassRoots[bar];
    const chord = arpChords[bar];

    // Intensity normalized 0..1 based on combo & boss phase
    const energy = Math.min(
      1,
      (isBossStage ? (bossPhase === 2 ? 0.95 : 0.72) : 0.18) + combo * 0.065
    );

    // 1. Driving 16th-note Synthwave Bassline (octave bounce on offbeats)
    const bassHit =
      isBossStage || combo >= 3
        ? beatStep % 2 === 0 || beatStep === 15
        : beatStep % 4 === 0 || beatStep === 6 || beatStep === 10 || beatStep === 14;
    if (bassHit) {
      const octaveLift = beatStep % 4 === 2 ? 12 : 0;
      const bassFreq = midiToFreq(rootMidi + octaveLift);
      this.playBassVoice(time, bassFreq, stepDur * 1.4, energy, isBossStage);
    }

    // 2. Kick Drum (4-on-the-floor with boss syncopation)
    const isKick =
      beatStep === 0 ||
      beatStep === 4 ||
      beatStep === 8 ||
      beatStep === 12 ||
      (isBossStage && bossPhase === 2 && beatStep === 14);
    if (isKick) {
      this.playKickVoice(time, isBossStage ? 0.56 : 0.45);
    }

    // 3. Crisp Synth Snare on beats 2 & 4 (steps 4 and 12)
    if (beatStep === 4 || beatStep === 12) {
      this.playSnareVoice(time, 0.24 + energy * 0.12);
    }

    // 4. Shimmering Hi-Hat ticks (intensifies as combo rises or on boss stages)
    if (beatStep % 2 === 1 && (isBossStage || combo >= 2 || beatStep % 4 === 2)) {
      const openHat = beatStep === 14 && energy > 0.5;
      this.playHatVoice(time, openHat ? 0.08 : 0.032, 0.08 + energy * 0.07);
    }

    // 5. Neon Synth Arpeggio (brightens & speeds up with tempo/combo)
    const arpPlay =
      isBossStage || combo >= 3 ? true : beatStep % 2 === 0;
    if (arpPlay) {
      const noteMidi = chord[beatStep % chord.length];
      const arpFreq = midiToFreq(noteMidi);
      this.playArpVoice(time, arpFreq, stepDur * (isBossStage ? 0.88 : 1.05), energy, isBossStage);
    }

    // 6. High-Energy Overdrive Sparkle Lead (Combo >= 6 or Boss Phase 2)
    if ((combo >= 6 || (isBossStage && bossPhase === 2)) && (beatStep === 0 || beatStep === 3 || beatStep === 6 || beatStep === 10 || beatStep === 14)) {
      const leadMidi = chord[(beatStep + 2) % chord.length] + 12;
      this.playSparkleVoice(time, midiToFreq(leadMidi), stepDur * 1.2, 0.12 + energy * 0.08);
    }
  }

  private playBassVoice(
    time: number,
    freq: number,
    duration: number,
    energy: number,
    isBoss: boolean
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = isBoss ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    const cutoff = (isBoss ? 520 : 380) + energy * 760;
    filter.frequency.setValueAtTime(cutoff, time);
    filter.frequency.exponentialRampToValueAtTime(160, time + duration);
    filter.Q.setValueAtTime(isBoss ? 3.2 : 1.6, time);

    const peak = isBoss ? 0.34 : 0.3;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + duration + 0.015);
  }

  private playArpVoice(
    time: number,
    freq: number,
    duration: number,
    energy: number,
    isBoss: boolean
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = isBoss ? 'square' : 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900 + energy * 2400, time);

    const peak = (isBoss ? 0.14 : 0.16) + energy * 0.06;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + duration + 0.015);
  }

  private playSparkleVoice(
    time: number,
    freq: number,
    duration: number,
    peak: number
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + duration + 0.015);
  }

  private playKickVoice(time: number, peak: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);

    gain.gain.setValueAtTime(peak, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + 0.15);
  }

  private playSnareVoice(time: number, peak: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1850, time);
    filter.Q.setValueAtTime(0.9, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(peak, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    noise.start(time);
    noise.stop(time + 0.12);
  }

  private playHatVoice(time: number, duration: number, peak: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6800, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(peak, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    noise.start(time);
    noise.stop(time + duration + 0.01);
  }
}
