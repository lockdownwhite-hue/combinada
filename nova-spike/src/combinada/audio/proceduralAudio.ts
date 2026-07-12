export type AudioLevel = 'mute' | 'low' | 'high';
export type AudioBus = 'ui' | 'mechanical' | 'match' | 'charm' | 'payoff' | 'ambience';
export type AmbiencePhase = 'MATCH' | 'SHOP';
export type GameCue =
  | 'HOVER' | 'BUTTON' | 'CAMERA_FOCUS' | 'BOARD_UPDATE' | 'TOKEN_MOVE' | 'PHONE_ANSWER'
  | 'SELECT' | 'INVALID' | 'TICKET' | 'KICKOFF' | 'KICK' | 'PASS' | 'SAVE' | 'POST'
  | 'YELLOW_CARD' | 'RED_CARD' | 'VAR' | 'FULL_TIME' | 'GOAL'
  | 'PREDICTION_HIT' | 'PREDICTION_MISS' | 'BANK_OFFER' | 'BANK' | 'HOLD' | 'PERFECT_PARLAY'
  | 'PARLAY_LINE'
  | 'PHONE_RING' | 'RESERVE' | 'FUSION' | 'MATCHDAY_CLOSE'
  | 'CHARM_INSPECT' | 'CHARM_SOCKET' | 'CHARM_TRIGGER' | 'CURSED_TRIGGER' | 'RACK_EXPAND'
  | 'SHOP_DRAWER' | 'REROLL' | 'TICKETS' | 'TARGET' | 'RUN_CLEAR' | 'RUN_LOSS';

export const REQUIRED_TRANSIENT_CUES: readonly GameCue[] = Object.freeze([
  'HOVER', 'BUTTON', 'CAMERA_FOCUS', 'BOARD_UPDATE', 'TOKEN_MOVE', 'PHONE_ANSWER',
  'SELECT', 'INVALID', 'TICKET', 'KICKOFF', 'KICK', 'PASS', 'SAVE', 'POST',
  'YELLOW_CARD', 'RED_CARD', 'VAR', 'FULL_TIME', 'GOAL', 'PREDICTION_HIT', 'PREDICTION_MISS',
  'BANK_OFFER', 'BANK', 'HOLD', 'PERFECT_PARLAY', 'PARLAY_LINE', 'PHONE_RING', 'RESERVE',
  'FUSION', 'MATCHDAY_CLOSE', 'CHARM_INSPECT', 'CHARM_SOCKET', 'CHARM_TRIGGER', 'CURSED_TRIGGER',
  'RACK_EXPAND', 'SHOP_DRAWER', 'REROLL', 'TICKETS', 'TARGET', 'RUN_CLEAR', 'RUN_LOSS',
]);

export function normalizeOscillatorType(type: OscillatorType): OscillatorType {
  return type === 'sine' ? 'triangle' : type;
}

interface Voice {
  readonly id: number;
  readonly source: AudioScheduledSourceNode;
  readonly gain: GainNode;
  readonly ambience: boolean;
  readonly kind: 'oscillator' | 'buffer';
  readonly bus: AudioBus;
  readonly phase: AmbiencePhase | null;
  readonly startedAtMs: number;
  readonly declaredDurationMs: number;
  readonly continuous: boolean;
}

export interface AudioDebugSnapshot {
  readonly activeSources: number;
  readonly activeOscillators: number;
  readonly continuousSources: number;
  readonly busGains: Readonly<Record<AudioBus, number>>;
  readonly phaseOwner: AmbiencePhase | null;
  readonly nodes: readonly { readonly id: number; readonly kind: Voice['kind']; readonly bus: AudioBus; readonly phase: AmbiencePhase | null; readonly ageMs: number; readonly declaredDurationMs: number; readonly continuous: boolean }[];
}

const STORAGE_KEY = 'combinada.audio.v2';
const LEVEL_GAIN: Readonly<Record<AudioLevel, number>> = Object.freeze({ mute: 0, low: 0.2, high: 0.48 });
const BUS_GAIN: Readonly<Record<AudioBus, number>> = Object.freeze({ ui: .45, mechanical: .72, match: .78, charm: .62, payoff: .9, ambience: .24 });

export class ProceduralAudio {
  private context: AudioContext | null = null;
  private level: AudioLevel = 'low';
  private voices = new Set<Voice>();
  private last = new Map<GameCue, number>();
  private master: DynamicsCompressorNode | null = null;
  private buses = new Map<AudioBus, GainNode>();
  private ambiencePhase: AmbiencePhase | null = null;
  private voiceSequence = 0;

  constructor() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'mute' || stored === 'low' || stored === 'high') this.level = stored;
    } catch { /* Optional preference storage. */ }
  }

  getLevel(): AudioLevel { return this.level; }
  debugVoiceCount(): number { return this.voices.size; }
  debugAmbienceActive(): boolean { return this.ambiencePhase !== null; }
  debugSnapshot(): AudioDebugSnapshot {
    const now = typeof performance === 'undefined' ? Date.now() : performance.now();
    const busGains = Object.fromEntries((Object.keys(BUS_GAIN) as AudioBus[]).map((bus) => [bus, this.level === 'mute' ? 0 : BUS_GAIN[bus]])) as Record<AudioBus, number>;
    return {
      activeSources: this.voices.size,
      activeOscillators: [...this.voices].filter((voice) => voice.kind === 'oscillator').length,
      continuousSources: [...this.voices].filter((voice) => voice.continuous).length,
      busGains,
      phaseOwner: this.ambiencePhase,
      nodes: [...this.voices].map((voice) => ({ id: voice.id, kind: voice.kind, bus: voice.bus, phase: voice.phase, ageMs: Math.max(0, Math.round(now - voice.startedAtMs)), declaredDurationMs: voice.declaredDurationMs, continuous: voice.continuous })),
    };
  }

  setLevel(level: AudioLevel): void {
    this.level = level;
    try { localStorage.setItem(STORAGE_KEY, level); } catch { /* Optional preference storage. */ }
    if (level === 'mute') this.stopAll();
  }

  async unlock(): Promise<void> {
    if (typeof window === 'undefined') return;
    if (!this.context) {
      const AudioContextConstructor = window.AudioContext ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextConstructor) return;
      this.context = new AudioContextConstructor();
      this.master = this.context.createDynamicsCompressor();
      this.master.threshold.value = -20; this.master.knee.value = 12; this.master.ratio.value = 6; this.master.attack.value = .004; this.master.release.value = .2;
      this.master.connect(this.context.destination);
      for (const bus of Object.keys(BUS_GAIN) as AudioBus[]) {
        const gain = this.context.createGain(); gain.gain.value = BUS_GAIN[bus]; gain.connect(this.master); this.buses.set(bus, gain);
      }
    }
    if (this.context.state !== 'running') await this.context.resume();
  }

  startAmbience(phase: AmbiencePhase): void {
    if (!this.context || this.context.state !== 'running' || this.level === 'mute' || this.ambiencePhase === phase) return;
    this.stopAmbience();
    this.ambiencePhase = phase;
    const gain = LEVEL_GAIN[this.level];
    // Bounded one-shots only. The former 48/56/91 Hz loops caused the measured hum.
    if (phase === 'MATCH') this.noise(.72, gain * .12, 180, 'ambience', 0, true, phase);
    else this.noise(.34, gain * .07, 420, 'ambience', 0, true, phase);
  }

  stopAmbience(): void {
    for (const voice of [...this.voices]) if (voice.ambience) this.stopVoice(voice);
    this.ambiencePhase = null;
  }

  play(cue: GameCue): void {
    const context = this.context;
    if (!context || context.state !== 'running' || this.level === 'mute') return;
    const nowMs = performance.now();
    const cooldown = cue === 'HOVER' ? 140 : cue === 'CAMERA_FOCUS' ? 180 : cue === 'SELECT' ? 80 : cue === 'CHARM_TRIGGER' ? 130 : cue === 'GOAL' ? 350 : 60;
    if (nowMs - (this.last.get(cue) ?? -Infinity) < cooldown) return;
    this.last.set(cue, nowMs);
    const gain = LEVEL_GAIN[this.level];
    if (cue === 'HOVER') { this.noise(.018, gain * .055, 1650, 'ui'); this.tone(180, 145, .028, gain * .07, 'triangle', 0, 'ui'); }
    else if (cue === 'BUTTON') { this.noise(.065, gain * .22, 320, 'mechanical'); this.tone(105, 64, .09, gain * .34, 'triangle', 0, 'mechanical'); }
    else if (cue === 'CAMERA_FOCUS') { this.noise(.18, gain * .09, 280, 'mechanical'); this.tone(84, 112, .18, gain * .16, 'triangle', 0, 'mechanical'); }
    else if (cue === 'BOARD_UPDATE') { this.noise(.1, gain * .16, 540, 'mechanical'); this.tone(135, 205, .13, gain * .2, 'triangle', .025, 'mechanical'); }
    else if (cue === 'TOKEN_MOVE') { this.noise(.045, gain * .13, 880, 'mechanical'); this.tone(190, 270, .08, gain * .17, 'triangle', 0, 'mechanical'); }
    else if (cue === 'PHONE_ANSWER') { this.noise(.12, gain * .24, 230, 'mechanical'); this.tone(118, 72, .16, gain * .32, 'triangle', .025, 'mechanical'); }
    else if (cue === 'SELECT') { this.noise(.028, gain * .15, 1350, 'ui'); this.tone(230, 150, .055, gain * .22, 'triangle', 0, 'ui'); }
    else if (cue === 'INVALID') { this.tone(92, 58, .13, gain * .34, 'triangle', 0, 'ui'); this.noise(.045, gain * .08, 500, 'ui'); }
    else if (cue === 'TICKET') { this.noise(.34, gain * .2, 950, 'mechanical'); for (let index = 0; index < 6; index += 1) this.tone(52, 48, .032, gain * .12, 'square', index * .05, 'mechanical'); }
    else if (cue === 'KICKOFF') { this.tone(1450, 2050, .28, gain * .3, 'sine', 0, 'match'); this.noise(.52, gain * .32, 260, 'match'); this.tone(62, 38, .32, gain * .7, 'triangle', .02, 'mechanical'); }
    else if (cue === 'KICK' || cue === 'PASS') { this.noise(.055, gain * .22, cue === 'KICK' ? 280 : 520, 'match'); this.tone(cue === 'KICK' ? 110 : 165, 62, .09, gain * .28, 'triangle', 0, 'match'); }
    else if (cue === 'SAVE') { this.noise(.22, gain * .3, 380, 'match'); this.tone(145, 72, .22, gain * .34, 'triangle', 0, 'match'); }
    else if (cue === 'POST') { this.tone(920, 610, .38, gain * .52, 'sine', 0, 'match'); this.noise(.06, gain * .2, 1200, 'match'); }
    else if (cue === 'GOAL') { this.tone(72, 42, .34, gain * .82, 'triangle', 0, 'match'); this.noise(.75, gain * .55, 150, 'match'); this.tone(220, 330, .45, gain * .22, 'sawtooth', .06, 'match'); }
    else if (cue === 'YELLOW_CARD') { this.noise(.09, gain * .24, 700, 'match'); this.tone(720, 510, .16, gain * .38, 'triangle', 0, 'match'); }
    else if (cue === 'RED_CARD') { this.noise(.2, gain * .36, 240, 'match'); this.tone(112, 38, .42, gain * .65, 'sawtooth', 0, 'match'); }
    else if (cue === 'VAR') { this.tone(82, 270, .62, gain * .28, 'sawtooth', 0, 'match'); this.tone(710, 940, .34, gain * .18, 'sine', .22, 'match'); }
    else if (cue === 'FULL_TIME') { this.tone(1580, 2080, .34, gain * .28, 'sine', 0, 'match'); this.tone(1380, 1860, .28, gain * .18, 'sine', .18, 'match'); }
    else if (cue === 'PREDICTION_HIT') { this.tone(170, 86, .18, gain * .52, 'triangle', 0, 'payoff'); this.tone(420, 660, .18, gain * .24, 'sine', .04, 'payoff'); }
    else if (cue === 'PREDICTION_MISS') { this.tone(88, 31, .31, gain * .62, 'sawtooth', 0, 'payoff'); this.noise(.16, gain * .2, 140, 'mechanical'); }
    else if (cue === 'BANK_OFFER') { this.tone(690, 520, .18, gain * .38, 'sine', 0, 'payoff'); this.tone(1040, 780, .24, gain * .32, 'sine', .11, 'payoff'); }
    else if (cue === 'BANK') { this.noise(.12, gain * .28, 260, 'mechanical'); this.tone(120, 62, .17, gain * .5, 'triangle', 0, 'mechanical'); this.tone(520, 780, .24, gain * .46, 'sine', .09, 'payoff'); }
    else if (cue === 'HOLD') { this.tone(54, 92, .46, gain * .42, 'sawtooth', 0, 'match'); this.noise(.35, gain * .16, 650, 'match'); }
    else if (cue === 'PERFECT_PARLAY') { [82, 123, 185, 277, 415, 622].forEach((frequency, index) => this.tone(frequency, frequency, index === 5 ? .55 : .16, gain * (index < 2 ? .7 : .48), index < 2 ? 'triangle' : 'sine', index * .105, 'payoff')); this.noise(.72, gain * .42, 420, 'payoff', .22); }
    else if (cue === 'PARLAY_LINE') { this.noise(.16, gain * .26, 520, 'mechanical'); this.tone(160, 260, .18, gain * .48, 'triangle', 0, 'payoff'); this.tone(520, 980, .3, gain * .32, 'sine', .08, 'payoff'); }
    else if (cue === 'PHONE_RING') { this.tone(430, 390, .16, gain * .34, 'triangle', 0, 'mechanical'); this.tone(430, 390, .16, gain * .3, 'triangle', .24, 'mechanical'); this.noise(.045, gain * .08, 900, 'mechanical', .02); }
    else if (cue === 'RESERVE') { this.noise(.11, gain * .2, 320, 'mechanical'); this.tone(118, 76, .16, gain * .38, 'triangle', 0, 'mechanical'); this.tone(620, 760, .12, gain * .18, 'sine', .09, 'payoff'); }
    else if (cue === 'FUSION') { this.noise(.28, gain * .34, 260, 'mechanical'); this.tone(92, 48, .35, gain * .62, 'triangle', 0, 'mechanical'); this.tone(310, 930, .42, gain * .36, 'sawtooth', .08, 'charm'); this.tone(780, 1280, .26, gain * .28, 'sine', .32, 'payoff'); }
    else if (cue === 'MATCHDAY_CLOSE') { this.noise(.2, gain * .3, 190, 'mechanical'); this.tone(140, 70, .28, gain * .55, 'triangle', 0, 'mechanical'); this.tone(470, 710, .2, gain * .28, 'sine', .16, 'payoff'); }
    else if (cue === 'CHARM_INSPECT') this.tone(240, 390, .11, gain * .18, 'sine', 0, 'ui');
    else if (cue === 'CHARM_SOCKET' || cue === 'RACK_EXPAND') { this.tone(150, 230, .14, gain * .42, 'square', 0, 'mechanical'); this.tone(540, 880, .22, gain * .24, 'sine', .09, 'charm'); }
    else if (cue === 'CHARM_TRIGGER') { this.tone(560, 920, .22, gain * .32, 'sine', 0, 'charm'); this.tone(840, 1260, .26, gain * .23, 'sine', .08, 'charm'); }
    else if (cue === 'CURSED_TRIGGER') { this.tone(170, 48, .4, gain * .54, 'sawtooth', 0, 'charm'); this.tone(510, 210, .34, gain * .22, 'triangle', .04, 'charm'); }
    else if (cue === 'SHOP_DRAWER') { this.tone(68, 43, .24, gain * .44, 'square', 0, 'mechanical'); this.noise(.19, gain * .13, 430, 'mechanical'); }
    else if (cue === 'REROLL') { this.noise(.28, gain * .17, 760, 'mechanical'); this.tone(170, 105, .22, gain * .25, 'triangle', 0, 'ui'); }
    else if (cue === 'TICKETS') { this.tone(680, 680, .07, gain * .22, 'sine', 0, 'payoff'); this.tone(930, 930, .1, gain * .28, 'sine', .06, 'payoff'); }
    else if (cue === 'TARGET') { this.tone(210, 98, .18, gain * .52, 'square', 0, 'mechanical'); this.tone(520, 820, .2, gain * .3, 'sine', .14, 'payoff'); }
    else if (cue === 'RUN_CLEAR') { this.tone(74, 148, .5, gain * .56, 'triangle', 0, 'payoff'); this.tone(296, 592, .48, gain * .34, 'sine', .18, 'payoff'); }
    else if (cue === 'RUN_LOSS') { this.tone(136, 28, .78, gain * .55, 'sawtooth', 0, 'payoff'); this.noise(.36, gain * .2, 90, 'mechanical'); }
  }

  playCharm(sourceId: string, chainIndex = 0): void {
    if (!this.context || this.context.state !== 'running' || this.level === 'mute') return;
    const gain = LEVEL_GAIN[this.level] * Math.min(1.35, 1 + chainIndex * .08);
    if (sourceId.includes('REF') || sourceId.includes('WHISTLE')) this.tone(920 + chainIndex * 60, 1380 + chainIndex * 70, .24, gain * .3, 'sine', 0, 'charm');
    else if (sourceId.includes('GOAL') || sourceId.includes('TIME')) { this.tone(190, 330 + chainIndex * 35, .28, gain * .34, 'triangle', 0, 'charm'); this.noise(.16, gain * .12, 540, 'charm'); }
    else if (sourceId.includes('SAFETY') || sourceId.includes('GLOVE')) this.tone(330, 220, .3, gain * .36, 'sine', 0, 'charm');
    else this.tone(520 + chainIndex * 55, 920 + chainIndex * 70, .24, gain * .3, 'sine', 0, 'charm');
  }

  phaseChanged(): void { this.stopAll(); this.last.clear(); }
  dispose(): void { this.stopAll(); for (const bus of this.buses.values()) bus.disconnect(); this.buses.clear(); this.master?.disconnect(); this.master = null; void this.context?.close(); this.context = null; }

  private destination(bus: AudioBus): AudioNode { return this.buses.get(bus) ?? this.master ?? this.context!.destination; }

  private tone(start: number, end: number, duration: number, volume: number, type: OscillatorType, delay: number, bus: AudioBus): void {
    const context = this.context!; const oscillator = context.createOscillator(); const gain = context.createGain(); const at = context.currentTime + delay;
    oscillator.type = normalizeOscillatorType(type); oscillator.frequency.setValueAtTime(start, at); oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, end), at + duration);
    gain.gain.setValueAtTime(.0001, at); gain.gain.exponentialRampToValueAtTime(Math.max(.0002, volume), at + .008); gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
    oscillator.connect(gain).connect(this.destination(bus)); this.track(oscillator, gain, false, 'oscillator', bus, null, (delay + duration + .02) * 1000); oscillator.start(at); oscillator.stop(at + duration + .02);
  }

  private noise(duration: number, volume: number, highpass: number, bus: AudioBus, delay = 0, ambience = false, phase: AmbiencePhase | null = null): void {
    const context = this.context!; const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate); const channel = buffer.getChannelData(0);
    for (let index = 0; index < channel.length; index += 1) channel[index] = Math.sin(index * 12.9898) * Math.exp(-index / channel.length * 3.5);
    const source = context.createBufferSource(); source.buffer = buffer; const filter = context.createBiquadFilter(); filter.type = 'highpass'; filter.frequency.value = highpass; const gain = context.createGain();
    const at = context.currentTime + delay; gain.gain.setValueAtTime(Math.max(.0002, volume), at); gain.gain.exponentialRampToValueAtTime(.0001, at + duration); source.connect(filter).connect(gain).connect(this.destination(bus)); this.track(source, gain, ambience, 'buffer', bus, phase, (delay + duration) * 1000); source.start(at);
  }

  private track(source: AudioScheduledSourceNode, gain: GainNode, ambience: boolean, kind: Voice['kind'], bus: AudioBus, phase: AmbiencePhase | null, declaredDurationMs: number): void {
    const voice: Voice = { id: ++this.voiceSequence, source, gain, ambience, kind, bus, phase, startedAtMs: performance.now(), declaredDurationMs: Math.ceil(declaredDurationMs), continuous: false };
    this.voices.add(voice); source.onended = () => { this.voices.delete(voice); if (ambience && ![...this.voices].some((candidate) => candidate.ambience)) this.ambiencePhase = null; };
  }

  private stopVoice(voice: Voice): void { try { voice.gain.gain.cancelScheduledValues(0); voice.gain.gain.value = 0; voice.source.stop(); } catch { /* Already stopped. */ } this.voices.delete(voice); }
  private stopAll(): void { for (const voice of [...this.voices]) this.stopVoice(voice); this.ambiencePhase = null; }
}
