import { arcadeEvents } from "../bridge/eventBus";

import type Phaser from "phaser";

export type ArcadeSoundName =
  | "clickMarket"
  | "deselectMarket"
  | "invalidAction"
  | "closeBoleto"
  | "printTicket"
  | "crtTick"
  | "varSuspense"
  | "legWin"
  | "legFail"
  | "partialPayout"
  | "fullPayout"
  | "payoutWin"
  | "comboTrigger"
  | "gameOver"
  | "runWon"
  | "phoneRing"
  | "cabalaActivate"
  | "bossIntro"
  | "footballCrowd"
  | "objectiveAlarm"
  | "timerWarning";

export type AudioPreset = "low" | "high";
type LegacySoundEventName =
  "beep" | "print" | "success" | "fail" | "late" | "drop";

export interface AudioSettings {
  readonly masterVolume: number;
  readonly muted: boolean;
  readonly preset: AudioPreset;
}

interface AudioManagerOptions {
  readonly storageKey?: string;
}

interface SoundSpec {
  readonly durationMs: number;
  readonly volume: number;
  readonly throttleMs: number;
  readonly color: number;
  readonly play: (
    context: AudioContext,
    gain: number,
    track: TrackSource
  ) => void;
}

type TrackSource = (source: AudioScheduledSourceNode) => void;

const DEFAULT_SETTINGS: AudioSettings = {
  masterVolume: 0.72,
  muted: false,
  preset: "high"
};

const PRESET_GAIN: Record<AudioPreset, number> = {
  low: 0.48,
  high: 1
};

export class ArcadeAudioManager {
  private readonly storageKey: string;
  private context: AudioContext | null = null;
  private muted = DEFAULT_SETTINGS.muted;
  private masterVolume = DEFAULT_SETTINGS.masterVolume;
  private preset: AudioPreset = DEFAULT_SETTINGS.preset;
  private wired = false;
  private scene: Phaser.Scene | null = null;
  private lastPlayedAt = new Map<ArcadeSoundName, number>();
  private activeSources: AudioScheduledSourceNode[] = [];
  private lastPulse: {
    sound: ArcadeSoundName;
    at: number;
    color: number;
  } | null = null;

  constructor(options: AudioManagerOptions = {}) {
    this.storageKey = options.storageKey ?? "combinada.audio";
    this.loadSettings();
  }

  wireEvents(scene?: Phaser.Scene): void {
    if (scene) {
      this.scene = scene;
      scene.events.once("shutdown", () => this.stopAll());
      scene.events.once("destroy", () => this.stopAll());
    }

    if (this.wired) {
      return;
    }

    this.wired = true;
    SOUND_EVENTS.forEach((sound) => {
      arcadeEvents.on(sound, () => this[sound]());
    });

    LEGACY_SOUND_EVENTS.forEach(([eventName, sound]) => {
      arcadeEvents.on(eventName, () => this[sound]());
    });
  }

  unlock(): boolean {
    if (this.context) {
      void this.context.resume?.();
      return true;
    }

    const AudioContextCtor = getAudioContextConstructor();

    if (!AudioContextCtor) {
      return false;
    }

    try {
      this.context = new AudioContextCtor();
      void this.context.resume?.();
      return true;
    } catch {
      this.context = null;
      return false;
    }
  }

  setMasterVolume(volume: number): void {
    this.masterVolume = PhaserClamp(volume, 0, 1);
    this.saveSettings();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopAll();
    }
    this.saveSettings();
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setPreset(preset: AudioPreset): void {
    this.preset = preset;
    this.saveSettings();
  }

  cycleVolumeMode(): AudioSettings {
    if (this.muted) {
      this.muted = false;
      this.preset = "high";
      this.saveSettings();
      return this.getSettings();
    }

    if (this.preset === "high") {
      this.preset = "low";
      this.saveSettings();
      return this.getSettings();
    }

    this.setMuted(true);
    return this.getSettings();
  }

  getSettings(): AudioSettings {
    return {
      masterVolume: this.masterVolume,
      muted: this.muted,
      preset: this.preset
    };
  }

  getPulse(
    now = nowMs()
  ): { alpha: number; color: number; sound: ArcadeSoundName } | null {
    if (!this.lastPulse) {
      return null;
    }

    const elapsed = now - this.lastPulse.at;

    if (elapsed > 520) {
      return null;
    }

    return {
      alpha: Math.max(0, 1 - elapsed / 520),
      color: this.lastPulse.color,
      sound: this.lastPulse.sound
    };
  }

  stopAll(): void {
    this.activeSources.forEach((source) => {
      try {
        source.stop();
      } catch {
        // Already stopped.
      }
    });
    this.activeSources = [];
    this.scene?.sound.stopAll();
    void this.context?.suspend?.();
  }

  getActiveSourceCount(): number {
    return this.activeSources.length;
  }

  clickMarket(): void {
    this.play("clickMarket");
  }

  deselectMarket(): void {
    this.play("deselectMarket");
  }

  invalidAction(): void {
    this.play("invalidAction");
  }

  closeBoleto(): void {
    this.play("closeBoleto");
  }

  printTicket(): void {
    this.play("printTicket");
  }

  crtTick(): void {
    this.play("crtTick");
  }

  varSuspense(): void {
    this.play("varSuspense");
  }

  legWin(): void {
    this.play("legWin");
  }

  legFail(): void {
    this.play("legFail");
  }

  partialPayout(): void {
    this.play("partialPayout");
  }

  fullPayout(): void {
    this.play("fullPayout");
  }

  payoutWin(): void {
    this.play("payoutWin");
  }

  comboTrigger(): void {
    this.play("comboTrigger");
  }

  gameOver(): void {
    this.play("gameOver");
  }

  runWon(): void {
    this.play("runWon");
  }

  phoneRing(): void {
    this.play("phoneRing");
  }

  cabalaActivate(): void {
    this.play("cabalaActivate");
  }

  bossIntro(): void {
    this.play("bossIntro");
  }

  footballCrowd(): void {
    this.play("footballCrowd");
  }

  objectiveAlarm(): void {
    this.play("objectiveAlarm");
  }

  timerWarning(): void {
    this.play("timerWarning");
  }

  private play(sound: ArcadeSoundName): void {
    if (this.muted) {
      return;
    }

    const spec = SOUND_SPECS[sound];
    const now = nowMs();
    const lastPlayedAt = this.lastPlayedAt.get(sound) ?? -Infinity;

    if (now - lastPlayedAt < spec.throttleMs) {
      return;
    }

    this.lastPlayedAt.set(sound, now);
    this.lastPulse = { sound, at: now, color: spec.color };

    if (!this.unlock() || !this.context) {
      return;
    }

    const gain = this.masterVolume * PRESET_GAIN[this.preset] * spec.volume;

    if (gain <= 0) {
      return;
    }

    try {
      spec.play(this.context, gain, (source) => this.trackSource(source));
    } catch {
      // Browser/headless audio support is best-effort; gameplay must continue.
    }
  }

  private trackSource(source: AudioScheduledSourceNode): void {
    this.activeSources.push(source);
    source.addEventListener?.(
      "ended",
      () => {
        this.activeSources = this.activeSources.filter(
          (activeSource) => activeSource !== source
        );
      },
      { once: true }
    );
  }

  private loadSettings(): void {
    const storage = getStorage();

    if (!storage) {
      return;
    }

    try {
      const raw = storage.getItem(this.storageKey);

      if (!raw) {
        return;
      }

      const parsed = JSON.parse(raw) as Partial<AudioSettings>;

      this.masterVolume =
        typeof parsed.masterVolume === "number"
          ? PhaserClamp(parsed.masterVolume, 0, 1)
          : DEFAULT_SETTINGS.masterVolume;
      this.muted =
        typeof parsed.muted === "boolean"
          ? parsed.muted
          : DEFAULT_SETTINGS.muted;
      this.preset = parsed.preset === "low" ? "low" : "high";
    } catch {
      this.masterVolume = DEFAULT_SETTINGS.masterVolume;
      this.muted = DEFAULT_SETTINGS.muted;
      this.preset = DEFAULT_SETTINGS.preset;
    }
  }

  private saveSettings(): void {
    const storage = getStorage();

    if (!storage) {
      return;
    }

    try {
      storage.setItem(this.storageKey, JSON.stringify(this.getSettings()));
    } catch {
      // Storage can be blocked; audio still works with in-memory settings.
    }
  }
}

export const arcadeAudio = new ArcadeAudioManager();

const SOUND_EVENTS: readonly ArcadeSoundName[] = [
  "clickMarket",
  "deselectMarket",
  "invalidAction",
  "closeBoleto",
  "printTicket",
  "crtTick",
  "varSuspense",
  "legWin",
  "legFail",
  "partialPayout",
  "fullPayout",
  "payoutWin",
  "comboTrigger",
  "gameOver",
  "runWon",
  "phoneRing",
  "cabalaActivate",
  "bossIntro",
  "footballCrowd",
  "objectiveAlarm",
  "timerWarning"
];

const LEGACY_SOUND_EVENTS: readonly [LegacySoundEventName, ArcadeSoundName][] =
  [
    ["beep", "clickMarket"],
    ["print", "printTicket"],
    ["success", "payoutWin"],
    ["fail", "legFail"],
    ["late", "legWin"],
    ["drop", "deselectMarket"]
  ];

const SOUND_SPECS: Record<ArcadeSoundName, SoundSpec> = {
  clickMarket: {
    durationMs: 55,
    volume: 0.09,
    throttleMs: 35,
    color: 0x7ce2a1,
    play: (context, gain, track) =>
      casinoTick(context, gain, track, { selected: true })
  },
  deselectMarket: {
    durationMs: 90,
    volume: 0.055,
    throttleMs: 45,
    color: 0xd35f4d,
    play: (context, gain, track) =>
      sweep(
        context,
        {
          from: 360,
          to: 180,
          duration: 0.09,
          gain,
          type: "triangle"
        },
        track
      )
  },
  invalidAction: {
    durationMs: 120,
    volume: 0.08,
    throttleMs: 160,
    color: 0xd35f4d,
    play: (context, gain, track) => dryBuzz(context, gain, track)
  },
  closeBoleto: {
    durationMs: 260,
    volume: 0.16,
    throttleMs: 260,
    color: 0xf0c46d,
    play: (context, gain, track) => {
      sweep(
        context,
        {
          from: 118,
          to: 42,
          duration: 0.18,
          gain,
          type: "sawtooth"
        },
        track
      );
      noiseBurst(context, { duration: 0.075, gain: gain * 0.72 }, track, 0.12);
    }
  },
  printTicket: {
    durationMs: 430,
    volume: 0.12,
    throttleMs: 360,
    color: 0xf4e4b8,
    play: (context, gain, track) => thermalPrinter(context, gain, track)
  },
  crtTick: {
    durationMs: 45,
    volume: 0.045,
    throttleMs: 45,
    color: 0x8fffd2,
    play: (context, gain, track) =>
      tick(context, { frequency: 420, duration: 0.045, gain }, track)
  },
  varSuspense: {
    durationMs: 720,
    volume: 0.1,
    throttleMs: 700,
    color: 0xb789d8,
    play: (context, gain, track) => risingBuzz(context, gain, track)
  },
  legWin: {
    durationMs: 180,
    volume: 0.09,
    throttleMs: 120,
    color: 0x7ce2a1,
    play: (context, gain, track) => coinPing(context, gain, track)
  },
  legFail: {
    durationMs: 260,
    volume: 0.13,
    throttleMs: 160,
    color: 0xd35f4d,
    play: (context, gain, track) =>
      sweep(
        context,
        {
          from: 86,
          to: 34,
          duration: 0.24,
          gain,
          type: "triangle"
        },
        track
      )
  },
  partialPayout: {
    durationMs: 420,
    volume: 0.1,
    throttleMs: 420,
    color: 0xf0c46d,
    play: (context, gain, track) => coinCount(context, gain, track, 3)
  },
  fullPayout: {
    durationMs: 700,
    volume: 0.12,
    throttleMs: 620,
    color: 0xf0c46d,
    play: (context, gain, track) => kachingBurst(context, gain, track)
  },
  payoutWin: {
    durationMs: 520,
    volume: 0.11,
    throttleMs: 400,
    color: 0xf0c46d,
    play: (context, gain, track) => coinCount(context, gain, track, 5)
  },
  comboTrigger: {
    durationMs: 360,
    volume: 0.09,
    throttleMs: 360,
    color: 0xb789d8,
    play: (context, gain, track) =>
      arpeggio(context, [620, 930, 1240, 1550], gain, track, "triangle", 0.045)
  },
  gameOver: {
    durationMs: 780,
    volume: 0.14,
    throttleMs: 700,
    color: 0xd35f4d,
    play: (context, gain, track) =>
      sweep(
        context,
        {
          from: 190,
          to: 28,
          duration: 0.78,
          gain,
          type: "sawtooth"
        },
        track
      )
  },
  runWon: {
    durationMs: 1200,
    volume: 0.13,
    throttleMs: 1000,
    color: 0xf0c46d,
    play: (context, gain, track) => jackpot(context, gain, track)
  },
  phoneRing: {
    durationMs: 360,
    volume: 0.1,
    throttleMs: 500,
    color: 0xf0c46d,
    play: (context, gain, track) => phone(context, gain, track)
  },
  cabalaActivate: {
    durationMs: 360,
    volume: 0.1,
    throttleMs: 260,
    color: 0xb789d8,
    play: (context, gain, track) => magicalSparkle(context, gain, track)
  },
  bossIntro: {
    durationMs: 680,
    volume: 0.13,
    throttleMs: 900,
    color: 0xd35f4d,
    play: (context, gain, track) => bossSlam(context, gain, track)
  },
  footballCrowd: {
    durationMs: 520,
    volume: 0.075,
    throttleMs: 500,
    color: 0x7ce2a1,
    play: (context, gain, track) =>
      noiseBurst(context, { duration: 0.52, gain }, track)
  },
  objectiveAlarm: {
    durationMs: 140,
    volume: 0.07,
    throttleMs: 950,
    color: 0xd35f4d,
    play: (context, gain, track) =>
      tone(
        context,
        {
          frequency: 420,
          duration: 0.12,
          gain,
          type: "square"
        },
        track
      )
  },
  timerWarning: {
    durationMs: 95,
    volume: 0.06,
    throttleMs: 900,
    color: 0xd35f4d,
    play: (context, gain, track) => dryBuzz(context, gain, track)
  }
};

function tone(
  context: AudioContext,
  input: {
    readonly frequency: number;
    readonly duration: number;
    readonly gain: number;
    readonly type: OscillatorType;
    readonly delay?: number;
  },
  track: TrackSource
): void {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const startAt = context.currentTime + (input.delay ?? 0);

  oscillator.type = input.type;
  oscillator.frequency.setValueAtTime(input.frequency, startAt);
  envelope(gain, startAt, input.duration, input.gain);
  oscillator.connect(gain);
  gain.connect(context.destination);
  track(oscillator);
  oscillator.start(startAt);
  oscillator.stop(startAt + input.duration);
}

function sweep(
  context: AudioContext,
  input: {
    readonly from: number;
    readonly to: number;
    readonly duration: number;
    readonly gain: number;
    readonly type: OscillatorType;
    readonly delay?: number;
  },
  track: TrackSource
): void {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const startAt = context.currentTime + (input.delay ?? 0);

  oscillator.type = input.type;
  oscillator.frequency.setValueAtTime(input.from, startAt);
  oscillator.frequency.exponentialRampToValueAtTime(
    Math.max(1, input.to),
    startAt + input.duration
  );
  envelope(gain, startAt, input.duration, input.gain);
  oscillator.connect(gain);
  gain.connect(context.destination);
  track(oscillator);
  oscillator.start(startAt);
  oscillator.stop(startAt + input.duration);
}

function chord(
  context: AudioContext,
  frequencies: readonly number[],
  duration: number,
  gain: number,
  type: OscillatorType,
  track: TrackSource,
  spacing = 0.035
): void {
  frequencies.forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const noteGain = context.createGain();
    const startAt = context.currentTime + index * spacing;

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startAt);
    envelope(
      noteGain,
      startAt,
      duration - index * 0.025,
      gain / frequencies.length
    );
    oscillator.connect(noteGain);
    noteGain.connect(context.destination);
    track(oscillator);
    oscillator.start(startAt);
    oscillator.stop(startAt + duration);
  });
}

function arpeggio(
  context: AudioContext,
  frequencies: readonly number[],
  gain: number,
  track: TrackSource,
  type: OscillatorType = "square",
  spacing = 0.08
): void {
  frequencies.forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const noteGain = context.createGain();
    const startAt = context.currentTime + index * spacing;

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startAt);
    envelope(noteGain, startAt, 0.16, gain / 1.5);
    oscillator.connect(noteGain);
    noteGain.connect(context.destination);
    track(oscillator);
    oscillator.start(startAt);
    oscillator.stop(startAt + 0.16);
  });
}

function phone(context: AudioContext, gain: number, track: TrackSource): void {
  [0, 0.16].forEach((offset) => {
    chordAt(
      context,
      [880, 1320],
      context.currentTime + offset,
      0.12,
      gain,
      "square",
      track
    );
  });
}

function chordAt(
  context: AudioContext,
  frequencies: readonly number[],
  startAt: number,
  duration: number,
  gain: number,
  type: OscillatorType,
  track: TrackSource
): void {
  frequencies.forEach((frequency) => {
    const oscillator = context.createOscillator();
    const noteGain = context.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startAt);
    envelope(noteGain, startAt, duration, gain / frequencies.length);
    oscillator.connect(noteGain);
    noteGain.connect(context.destination);
    track(oscillator);
    oscillator.start(startAt);
    oscillator.stop(startAt + duration);
  });
}

function tick(
  context: AudioContext,
  input: {
    readonly frequency: number;
    readonly duration: number;
    readonly gain: number;
  },
  track: TrackSource
): void {
  tone(
    context,
    {
      frequency: input.frequency,
      duration: input.duration,
      gain: input.gain,
      type: "triangle"
    },
    track
  );
  noiseBurst(
    context,
    {
      duration: input.duration * 0.8,
      gain: input.gain * 0.36
    },
    track
  );
}

function noiseBurst(
  context: AudioContext,
  input: { readonly duration: number; readonly gain: number },
  track: TrackSource,
  delay = 0
): void {
  const sampleRate = context.sampleRate;
  const frameCount = Math.max(1, Math.floor(sampleRate * input.duration));
  const buffer = context.createBuffer(1, frameCount, sampleRate);
  const data = buffer.getChannelData(0);

  for (let index = 0; index < frameCount; index += 1) {
    const decay = 1 - index / frameCount;
    data[index] = (Math.random() * 2 - 1) * decay;
  }

  const source = context.createBufferSource();
  const gain = context.createGain();
  const startAt = context.currentTime + delay;

  source.buffer = buffer;
  envelope(gain, startAt, input.duration, input.gain);
  source.connect(gain);
  gain.connect(context.destination);
  track(source);
  source.start(startAt);
  source.stop(startAt + input.duration);
}

function casinoTick(
  context: AudioContext,
  gain: number,
  track: TrackSource,
  input: { readonly selected: boolean }
): void {
  tone(
    context,
    {
      frequency: input.selected ? 1180 : 680,
      duration: 0.028,
      gain,
      type: "square"
    },
    track
  );
  tone(
    context,
    {
      frequency: input.selected ? 1760 : 430,
      duration: 0.038,
      gain: gain * 0.42,
      type: "triangle",
      delay: 0.018
    },
    track
  );
}

function dryBuzz(
  context: AudioContext,
  gain: number,
  track: TrackSource
): void {
  tone(
    context,
    {
      frequency: 96,
      duration: 0.07,
      gain,
      type: "sawtooth"
    },
    track
  );
  noiseBurst(context, { duration: 0.055, gain: gain * 0.44 }, track, 0.035);
}

function thermalPrinter(
  context: AudioContext,
  gain: number,
  track: TrackSource
): void {
  [0, 0.06, 0.12, 0.18, 0.24].forEach((delay, index) => {
    noiseBurst(
      context,
      { duration: 0.04, gain: gain * (0.9 - index * 0.08) },
      track,
      delay
    );
  });
  sweep(
    context,
    {
      from: 135,
      to: 92,
      duration: 0.32,
      gain: gain * 0.38,
      type: "sawtooth"
    },
    track
  );
}

function risingBuzz(
  context: AudioContext,
  gain: number,
  track: TrackSource
): void {
  sweep(
    context,
    {
      from: 115,
      to: 520,
      duration: 0.68,
      gain,
      type: "sawtooth"
    },
    track
  );
  [0.12, 0.24, 0.36, 0.48].forEach((delay) => {
    tone(
      context,
      {
        frequency: 760,
        duration: 0.035,
        gain: gain * 0.35,
        type: "square",
        delay
      },
      track
    );
  });
}

function coinPing(
  context: AudioContext,
  gain: number,
  track: TrackSource
): void {
  chord(context, [980, 1470], 0.13, gain, "triangle", track, 0.014);
}

function coinCount(
  context: AudioContext,
  gain: number,
  track: TrackSource,
  count: number
): void {
  for (let index = 0; index < count; index += 1) {
    tone(
      context,
      {
        frequency: 840 + index * 70,
        duration: 0.07,
        gain: gain * 0.72,
        type: "triangle",
        delay: index * 0.075
      },
      track
    );
    noiseBurst(
      context,
      { duration: 0.026, gain: gain * 0.22 },
      track,
      index * 0.075
    );
  }
}

function kachingBurst(
  context: AudioContext,
  gain: number,
  track: TrackSource
): void {
  coinCount(context, gain, track, 4);
  arpeggio(context, [660, 990, 1320, 1760], gain * 0.9, track, "square", 0.055);
  noiseBurst(context, { duration: 0.18, gain: gain * 0.34 }, track, 0.22);
}

function magicalSparkle(
  context: AudioContext,
  gain: number,
  track: TrackSource
): void {
  arpeggio(context, [520, 780, 1170, 1560], gain, track, "triangle", 0.045);
  sweep(
    context,
    {
      from: 360,
      to: 960,
      duration: 0.28,
      gain: gain * 0.48,
      type: "sine"
    },
    track
  );
}

function bossSlam(
  context: AudioContext,
  gain: number,
  track: TrackSource
): void {
  tone(
    context,
    {
      frequency: 148,
      duration: 0.12,
      gain,
      type: "square"
    },
    track
  );
  tone(
    context,
    {
      frequency: 148,
      duration: 0.12,
      gain,
      type: "square",
      delay: 0.18
    },
    track
  );
  sweep(
    context,
    {
      from: 72,
      to: 32,
      duration: 0.34,
      gain: gain * 0.9,
      type: "sawtooth",
      delay: 0.32
    },
    track
  );
}

function jackpot(
  context: AudioContext,
  gain: number,
  track: TrackSource
): void {
  coinCount(context, gain, track, 8);
  arpeggio(
    context,
    [523, 659, 784, 1046, 1318, 1568],
    gain,
    track,
    "square",
    0.07
  );
  noiseBurst(context, { duration: 0.48, gain: gain * 0.24 }, track, 0.36);
}

function envelope(
  gain: GainNode,
  startAt: number,
  duration: number,
  maxGain: number
): void {
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(
    Math.max(0.0002, maxGain),
    startAt + 0.01
  );
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
}

function getStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function getAudioContextConstructor(): typeof AudioContext | null {
  const candidate =
    globalThis.AudioContext ??
    (
      globalThis as typeof globalThis & {
        webkitAudioContext?: typeof AudioContext;
      }
    ).webkitAudioContext;

  return candidate ?? null;
}

function PhaserClamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function nowMs(): number {
  return globalThis.performance?.now() ?? Date.now();
}
