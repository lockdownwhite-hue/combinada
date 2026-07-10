export type CabinaSound =
  | "terminalClick"
  | "ticketPrint"
  | "phoneRing"
  | "success"
  | "fail"
  | "lateGoal";

type AudioListener = (muted: boolean) => void;

type WindowWithWebkitAudio = Window &
  typeof globalThis & {
    readonly webkitAudioContext?: typeof AudioContext;
  };

let audioContext: AudioContext | null = null;
let masterGain: GainNode | null = null;
let humOscillator: OscillatorNode | null = null;
let humGain: GainNode | null = null;
let muted = false;

const listeners = new Set<AudioListener>();

export function isAudioMuted(): boolean {
  return muted;
}

export function subscribeToAudioMute(listener: AudioListener): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function setAudioMuted(nextMuted: boolean): void {
  muted = nextMuted;
  updateMasterGain();

  for (const listener of listeners) {
    listener(muted);
  }
}

export function toggleAudioMuted(): boolean {
  setAudioMuted(!muted);

  return muted;
}

export function startCabinaAudio(): void {
  if (muted) {
    return;
  }

  const context = getAudioContext();

  if (!context || humOscillator) {
    return;
  }

  void context.resume();

  humGain = context.createGain();
  humGain.gain.setValueAtTime(0.016, context.currentTime);
  humGain.connect(getMasterGain(context));

  humOscillator = context.createOscillator();
  humOscillator.type = "sine";
  humOscillator.frequency.setValueAtTime(58, context.currentTime);
  humOscillator.connect(humGain);
  humOscillator.start();
}

export function playCabinaSound(sound: CabinaSound): void {
  if (muted) {
    return;
  }

  const context = getAudioContext();

  if (!context) {
    return;
  }

  void context.resume();

  switch (sound) {
    case "terminalClick":
      playBeep(context, 440, 0.045, "square", 0.08);
      playBeep(context, 880, 0.035, "triangle", 0.035, 0.04);
      return;
    case "ticketPrint":
      playNoiseBurst(context, 0.48, 0.085);
      playBeep(context, 160, 0.18, "sawtooth", 0.035, 0.05);
      return;
    case "phoneRing":
      playBeep(context, 720, 0.18, "sine", 0.06);
      playBeep(context, 620, 0.2, "sine", 0.052, 0.22);
      return;
    case "success":
      playBeep(context, 523.25, 0.12, "triangle", 0.05);
      playBeep(context, 659.25, 0.12, "triangle", 0.05, 0.1);
      playBeep(context, 783.99, 0.18, "triangle", 0.06, 0.2);
      return;
    case "fail":
      playBeep(context, 220, 0.18, "sawtooth", 0.06);
      playBeep(context, 146.83, 0.26, "sawtooth", 0.065, 0.16);
      return;
    case "lateGoal":
      playBeep(context, 392, 0.08, "square", 0.05);
      playBeep(context, 784, 0.15, "square", 0.06, 0.08);
      playNoiseBurst(context, 0.18, 0.04, 0.05);
      return;
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") {
    return null;
  }

  if (audioContext) {
    return audioContext;
  }

  const audioWindow = window as WindowWithWebkitAudio;
  const AudioConstructor =
    audioWindow.AudioContext ?? audioWindow.webkitAudioContext;

  if (!AudioConstructor) {
    return null;
  }

  audioContext = new AudioConstructor();
  masterGain = audioContext.createGain();
  masterGain.gain.value = muted ? 0 : 0.72;
  masterGain.connect(audioContext.destination);

  return audioContext;
}

function getMasterGain(context: AudioContext): GainNode {
  if (!masterGain) {
    masterGain = context.createGain();
    masterGain.gain.value = muted ? 0 : 0.72;
    masterGain.connect(context.destination);
  }

  return masterGain;
}

function updateMasterGain(): void {
  if (!audioContext || !masterGain) {
    return;
  }

  masterGain.gain.setTargetAtTime(
    muted ? 0 : 0.72,
    audioContext.currentTime,
    0.012
  );
}

function playBeep(
  context: AudioContext,
  frequency: number,
  duration: number,
  type: OscillatorType,
  volume: number,
  delay = 0
): void {
  const startAt = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const gain = context.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startAt);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  oscillator.connect(gain);
  gain.connect(getMasterGain(context));
  oscillator.start(startAt);
  oscillator.stop(startAt + duration + 0.025);
}

function playNoiseBurst(
  context: AudioContext,
  duration: number,
  volume: number,
  delay = 0
): void {
  const sampleCount = Math.max(1, Math.floor(context.sampleRate * duration));
  const buffer = context.createBuffer(1, sampleCount, context.sampleRate);
  const data = buffer.getChannelData(0);

  for (let index = 0; index < sampleCount; index += 1) {
    data[index] = (Math.random() * 2 - 1) * (1 - index / sampleCount);
  }

  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  const startAt = context.currentTime + delay;

  filter.type = "bandpass";
  filter.frequency.setValueAtTime(1400, startAt);
  filter.Q.setValueAtTime(0.55, startAt);
  gain.gain.setValueAtTime(volume, startAt);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  source.buffer = buffer;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(getMasterGain(context));
  source.start(startAt);
  source.stop(startAt + duration + 0.025);
}
