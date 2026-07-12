export type AudioLevel = 'mute' | 'low' | 'high';

export type AudioCue =
  | 'HOVER'
  | 'SELECT'
  | 'STAMP'
  | 'PRINT'
  | 'TELE_START'
  | 'EVENT'
  | 'GOAL'
  | 'VAR'
  | 'CASH_OUT_OFFER'
  | 'CASH_OUT_ACCEPTED'
  | 'LEG_WON'
  | 'LEG_LOST'
  | 'CABALA_OFFERED'
  | 'CABALA_SELECTED'
  | 'CABALA_TRIGGERED'
  | 'PAYOUT_STEP'
  | 'FULL_WIN'
  | 'QUOTA_WIN'
  | 'RUN_LOSS'
  | 'PIZARRA_TOKEN'
  | 'PIZARRA_PATTERN'
  | 'PIZARRA_MULTIPLIER'
  | 'PIZARRA_REVEAL'
  | 'PIZARRA_PRESSURE'
  | 'PIZARRA_CROWD'
  | 'PIZARRA_MISS'
  | 'PIZARRA_PERFECTA'
  | 'PIZARRA_TARGET';

export interface AudioBackend {
  resume(): Promise<void>;
  play(cue: AudioCue, gain: number): void;
  stopAll(): void;
}

interface PreferenceStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

interface AudioManagerOptions {
  readonly backendFactory?: () => AudioBackend | null;
  readonly storage?: PreferenceStore | null;
  readonly now?: () => number;
}

const STORAGE_KEY = 'combinada.audio-level';
const LEVEL_GAIN: Readonly<Record<AudioLevel, number>> = Object.freeze({ mute: 0, low: 0.22, high: 0.58 });
const COOLDOWN_MS: Readonly<Partial<Record<AudioCue, number>>> = Object.freeze({
  HOVER: 90,
  SELECT: 45,
  EVENT: 80,
  PAYOUT_STEP: 55,
  CABALA_TRIGGERED: 160,
  PIZARRA_TOKEN: 45,
  PIZARRA_CROWD: 280,
  PIZARRA_PATTERN: 180,
});

function isAudioLevel(value: string | null): value is AudioLevel {
  return value === 'mute' || value === 'low' || value === 'high';
}

export class AudioManager {
  private backend: AudioBackend | null = null;
  private unlocked = false;
  private level: AudioLevel;
  private readonly lastPlayed = new Map<AudioCue, number>();
  private readonly backendFactory: () => AudioBackend | null;
  private readonly storage: PreferenceStore | null;
  private readonly now: () => number;

  constructor(options: AudioManagerOptions = {}) {
    this.backendFactory = options.backendFactory ?? createWebAudioBackend;
    this.storage = options.storage ?? safeStorage();
    this.now = options.now ?? (() => performance.now());
    const saved = this.storage?.getItem(STORAGE_KEY) ?? null;
    this.level = isAudioLevel(saved) ? saved : 'low';
  }

  async unlock(): Promise<void> {
    if (this.unlocked) return;
    this.backend = this.backendFactory();
    this.unlocked = true;
    try {
      await this.backend?.resume();
    } catch {
      this.backend = null;
    }
  }

  play(cue: AudioCue): void {
    if (!this.unlocked || this.level === 'mute' || this.backend === null) return;
    const now = this.now();
    const cooldown = COOLDOWN_MS[cue] ?? 0;
    if (now - (this.lastPlayed.get(cue) ?? Number.NEGATIVE_INFINITY) < cooldown) return;
    this.lastPlayed.set(cue, now);
    try {
      this.backend.play(cue, LEVEL_GAIN[this.level]);
    } catch {
      // Audio is optional presentation. A browser audio failure cannot stop gameplay.
    }
  }

  setLevel(level: AudioLevel): void {
    this.level = level;
    try {
      this.storage?.setItem(STORAGE_KEY, level);
    } catch {
      // Preference persistence is optional.
    }
    if (level === 'mute') this.backend?.stopAll();
  }

  getLevel(): AudioLevel {
    return this.level;
  }

  phaseChanged(): void {
    this.backend?.stopAll();
    this.lastPlayed.clear();
  }

  dispose(): void {
    this.phaseChanged();
    this.backend = null;
  }
}

function safeStorage(): PreferenceStore | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

interface ToneSpec {
  readonly at?: number;
  readonly duration: number;
  readonly frequency: number;
  readonly endFrequency?: number;
  readonly type?: OscillatorType;
  readonly volume?: number;
}

interface NoiseSpec {
  readonly at?: number;
  readonly duration: number;
  readonly volume?: number;
  readonly highpass?: number;
}

const RECIPES: Readonly<Record<AudioCue, { readonly tones?: readonly ToneSpec[]; readonly noise?: readonly NoiseSpec[] }>> = Object.freeze({
  HOVER: { tones: [{ duration: 0.025, frequency: 920, type: 'square', volume: 0.16 }] },
  SELECT: { tones: [{ duration: 0.055, frequency: 520, endFrequency: 390, type: 'square', volume: 0.26 }] },
  STAMP: { tones: [{ duration: 0.08, frequency: 115, type: 'square', volume: 0.36 }], noise: [{ duration: 0.055, volume: 0.22 }] },
  PRINT: { tones: [{ duration: 0.24, frequency: 74, type: 'square', volume: 0.22 }], noise: [{ duration: 0.28, volume: 0.16, highpass: 1100 }] },
  TELE_START: { tones: [{ duration: 0.38, frequency: 52, endFrequency: 128, type: 'sawtooth', volume: 0.25 }] },
  EVENT: { tones: [{ duration: 0.04, frequency: 310, type: 'square', volume: 0.12 }] },
  GOAL: { tones: [{ duration: 0.16, frequency: 190, endFrequency: 88, type: 'square', volume: 0.34 }], noise: [{ duration: 0.3, volume: 0.24, highpass: 700 }] },
  VAR: { tones: [{ duration: 0.3, frequency: 130, endFrequency: 470, type: 'sawtooth', volume: 0.2 }] },
  CASH_OUT_OFFER: { tones: [{ duration: 0.18, frequency: 880, type: 'sine', volume: 0.28 }, { at: 0.05, duration: 0.2, frequency: 1320, type: 'sine', volume: 0.2 }] },
  CASH_OUT_ACCEPTED: { tones: [{ duration: 0.1, frequency: 523, volume: 0.25 }, { at: 0.08, duration: 0.1, frequency: 659, volume: 0.25 }, { at: 0.16, duration: 0.16, frequency: 784, volume: 0.28 }] },
  LEG_WON: { tones: [{ duration: 0.12, frequency: 1180, type: 'sine', volume: 0.24 }] },
  LEG_LOST: { tones: [{ duration: 0.18, frequency: 92, endFrequency: 61, type: 'square', volume: 0.3 }] },
  CABALA_OFFERED: { tones: [{ duration: 0.22, frequency: 660, volume: 0.16 }, { duration: 0.26, frequency: 990, volume: 0.14 }] },
  CABALA_SELECTED: { tones: [{ duration: 0.07, frequency: 165, type: 'square', volume: 0.34 }, { at: 0.055, duration: 0.08, frequency: 245, type: 'square', volume: 0.2 }] },
  CABALA_TRIGGERED: { tones: [{ duration: 0.18, frequency: 880, volume: 0.23 }, { at: 0.08, duration: 0.2, frequency: 1320, volume: 0.2 }] },
  PAYOUT_STEP: { tones: [{ duration: 0.045, frequency: 1040, type: 'square', volume: 0.14 }] },
  FULL_WIN: { tones: [{ duration: 0.1, frequency: 660, volume: 0.22 }, { at: 0.09, duration: 0.1, frequency: 880, volume: 0.23 }, { at: 0.18, duration: 0.16, frequency: 1100, volume: 0.25 }] },
  QUOTA_WIN: { tones: [{ duration: 0.11, frequency: 523, volume: 0.26 }, { at: 0.1, duration: 0.11, frequency: 659, volume: 0.27 }, { at: 0.2, duration: 0.11, frequency: 784, volume: 0.28 }, { at: 0.3, duration: 0.28, frequency: 1046, volume: 0.3 }] },
  RUN_LOSS: { tones: [{ duration: 0.62, frequency: 140, endFrequency: 38, type: 'sawtooth', volume: 0.3 }] },
  PIZARRA_TOKEN: { tones: [{ duration: 0.035, frequency: 760, endFrequency: 510, type: 'square', volume: 0.2 }] },
  PIZARRA_PATTERN: { tones: [{ duration: 0.08, frequency: 330, type: 'square', volume: 0.2 }, { at: 0.07, duration: 0.1, frequency: 495, type: 'square', volume: 0.23 }, { at: 0.14, duration: 0.16, frequency: 742, volume: 0.28 }] },
  PIZARRA_MULTIPLIER: { tones: [{ duration: 0.32, frequency: 120, endFrequency: 720, type: 'sawtooth', volume: 0.25 }, { at: 0.25, duration: 0.12, frequency: 960, type: 'square', volume: 0.2 }] },
  PIZARRA_REVEAL: { tones: [{ duration: 0.22, frequency: 680, endFrequency: 1420, type: 'sine', volume: 0.18 }], noise: [{ duration: 0.12, volume: 0.08, highpass: 1600 }] },
  PIZARRA_PRESSURE: { tones: [{ duration: 0.12, frequency: 92, endFrequency: 78, type: 'sine', volume: 0.22 }, { at: 0.16, duration: 0.14, frequency: 108, endFrequency: 82, type: 'sine', volume: 0.24 }], noise: [{ at: 0.12, duration: 0.16, volume: 0.05, highpass: 1200 }] },
  PIZARRA_CROWD: { tones: [{ duration: 0.18, frequency: 210, endFrequency: 145, type: 'square', volume: 0.18 }], noise: [{ duration: 0.38, volume: 0.24, highpass: 540 }] },
  PIZARRA_MISS: { tones: [{ duration: 0.22, frequency: 86, endFrequency: 48, type: 'square', volume: 0.34 }], noise: [{ duration: 0.1, volume: 0.12 }] },
  PIZARRA_PERFECTA: { tones: [{ duration: 0.11, frequency: 523, volume: 0.25 }, { at: 0.08, duration: 0.11, frequency: 659, volume: 0.26 }, { at: 0.16, duration: 0.11, frequency: 784, volume: 0.28 }, { at: 0.24, duration: 0.26, frequency: 1174, volume: 0.32 }], noise: [{ at: 0.2, duration: 0.32, volume: 0.18, highpass: 900 }] },
  PIZARRA_TARGET: { tones: [{ duration: 0.1, frequency: 392, volume: 0.24 }, { at: 0.09, duration: 0.1, frequency: 523, volume: 0.26 }, { at: 0.18, duration: 0.12, frequency: 659, volume: 0.28 }, { at: 0.29, duration: 0.38, frequency: 1046, volume: 0.32 }] },
});

class WebAudioBackend implements AudioBackend {
  private readonly active = new Set<AudioScheduledSourceNode>();
  private readonly output: GainNode;

  constructor(private readonly context: AudioContext) {
    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.knee.value = 12;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.18;

    this.output = context.createGain();
    this.output.gain.value = 0.86;
    this.output.connect(compressor);
    compressor.connect(context.destination);
  }

  async resume(): Promise<void> {
    if (this.context.state === 'suspended') await this.context.resume();
  }

  play(cue: AudioCue, gain: number): void {
    const recipe = RECIPES[cue];
    const start = this.context.currentTime;
    for (const tone of recipe.tones ?? []) this.tone(tone, start, gain);
    for (const noise of recipe.noise ?? []) this.noise(noise, start, gain);
  }

  stopAll(): void {
    for (const source of this.active) {
      try { source.stop(); } catch { /* already stopped */ }
    }
    this.active.clear();
  }

  private track(source: AudioScheduledSourceNode): void {
    this.active.add(source);
    source.addEventListener('ended', () => this.active.delete(source), { once: true });
  }

  private tone(spec: ToneSpec, start: number, masterGain: number): void {
    const at = start + (spec.at ?? 0);
    const oscillator = this.context.createOscillator();
    const envelope = this.context.createGain();
    oscillator.type = spec.type ?? 'sine';
    oscillator.frequency.setValueAtTime(spec.frequency, at);
    if (spec.endFrequency !== undefined) oscillator.frequency.exponentialRampToValueAtTime(spec.endFrequency, at + spec.duration);
    envelope.gain.setValueAtTime(0.0001, at);
    envelope.gain.exponentialRampToValueAtTime(Math.max(0.0001, masterGain * (spec.volume ?? 0.2)), at + 0.008);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + spec.duration);
    oscillator.connect(envelope).connect(this.output);
    this.track(oscillator);
    oscillator.start(at);
    oscillator.stop(at + spec.duration + 0.02);
  }

  private noise(spec: NoiseSpec, start: number, masterGain: number): void {
    const at = start + (spec.at ?? 0);
    const length = Math.max(1, Math.ceil(this.context.sampleRate * spec.duration));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) channel[index] = ((index * 16807) % 2147483647) / 1073741824 - 1;
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const envelope = this.context.createGain();
    source.buffer = buffer;
    filter.type = 'highpass';
    filter.frequency.value = spec.highpass ?? 350;
    envelope.gain.setValueAtTime(masterGain * (spec.volume ?? 0.15), at);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + spec.duration);
    source.connect(filter).connect(envelope).connect(this.output);
    this.track(source);
    source.start(at);
    source.stop(at + spec.duration + 0.01);
  }
}

function createWebAudioBackend(): AudioBackend | null {
  try {
    const AudioContextClass = globalThis.AudioContext;
    return AudioContextClass === undefined ? null : new WebAudioBackend(new AudioContextClass());
  } catch {
    return null;
  }
}
