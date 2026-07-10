import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ArcadeAudioManager } from "../arcade/ui/AudioManager";

describe("ArcadeAudioManager", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    fakeAudioStats.oscillators = 0;
    fakeAudioStats.buffers = 0;
    fakeAudioStats.stops = 0;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("initializes after user interaction and can play a procedural click", () => {
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const manager = new ArcadeAudioManager({ storageKey: "audio-test-init" });

    expect(manager.unlock()).toBe(true);

    manager.clickMarket();

    expect(fakeAudioStats.oscillators).toBeGreaterThan(0);
  });

  it("mute prevents sound output and visible sound pulses", () => {
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const manager = new ArcadeAudioManager({ storageKey: "audio-test-mute" });

    manager.setMuted(true);
    manager.unlock();
    manager.payoutWin();

    expect(fakeAudioStats.oscillators).toBe(0);
    expect(manager.getPulse()).toBeNull();
  });

  it("persists volume settings when localStorage exists", () => {
    const storageKey = "audio-test-persist";
    const manager = new ArcadeAudioManager({ storageKey });

    manager.setMasterVolume(0.31);
    manager.setPreset("low");
    manager.setMuted(true);

    const restored = new ArcadeAudioManager({ storageKey });

    expect(restored.getSettings()).toEqual({
      masterVolume: 0.31,
      muted: true,
      preset: "low"
    });
  });

  it("cycles volume through high, low, and muted modes", () => {
    const storageKey = "audio-test-cycle";
    const manager = new ArcadeAudioManager({ storageKey });

    expect(manager.getSettings()).toMatchObject({
      muted: false,
      preset: "high"
    });

    expect(manager.cycleVolumeMode()).toMatchObject({
      muted: false,
      preset: "low"
    });
    expect(manager.cycleVolumeMode()).toMatchObject({
      muted: true,
      preset: "low"
    });
    expect(manager.cycleVolumeMode()).toMatchObject({
      muted: false,
      preset: "high"
    });

    expect(new ArcadeAudioManager({ storageKey }).getSettings()).toMatchObject({
      muted: false,
      preset: "high"
    });
  });

  it("does not crash in headless mode without WebAudio", () => {
    vi.stubGlobal("AudioContext", undefined);
    const manager = new ArcadeAudioManager({
      storageKey: "audio-test-headless"
    });

    expect(manager.unlock()).toBe(false);
    expect(() => {
      manager.varSuspense();
      manager.printTicket();
      manager.gameOver();
    }).not.toThrow();
  });

  it("stops active procedural sources on scene transition", () => {
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const manager = new ArcadeAudioManager({ storageKey: "audio-test-stop" });

    manager.unlock();
    manager.varSuspense();

    expect(manager.getActiveSourceCount()).toBeGreaterThan(0);

    manager.stopAll();

    expect(manager.getActiveSourceCount()).toBe(0);
    expect(fakeAudioStats.stops).toBeGreaterThan(0);
  });

  it("throttles repeated payout sounds so skip cannot spam kaching", () => {
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const manager = new ArcadeAudioManager({ storageKey: "audio-test-spam" });

    manager.unlock();
    manager.fullPayout();
    const oscillatorCount = fakeAudioStats.oscillators;
    const bufferCount = fakeAudioStats.buffers;

    manager.fullPayout();

    expect(fakeAudioStats.oscillators).toBe(oscillatorCount);
    expect(fakeAudioStats.buffers).toBe(bufferCount);
  });
});

const fakeAudioStats = {
  oscillators: 0,
  buffers: 0,
  stops: 0
};

class FakeAudioParam {
  value = 0;

  setValueAtTime(value: number): void {
    this.value = value;
  }

  exponentialRampToValueAtTime(value: number): void {
    this.value = value;
  }
}

class FakeGainNode {
  readonly gain = new FakeAudioParam();

  connect(): void {
    // Test double.
  }
}

class FakeOscillatorNode {
  type: OscillatorType = "sine";
  readonly frequency = new FakeAudioParam();

  constructor() {
    fakeAudioStats.oscillators += 1;
  }

  connect(): void {
    // Test double.
  }

  start(): void {
    // Test double.
  }

  stop(): void {
    fakeAudioStats.stops += 1;
  }
}

class FakeAudioBuffer {
  private readonly data = new Float32Array(64);

  getChannelData(): Float32Array {
    return this.data;
  }
}

class FakeAudioBufferSourceNode {
  buffer: FakeAudioBuffer | null = null;

  connect(): void {
    // Test double.
  }

  start(): void {
    // Test double.
  }

  stop(): void {
    fakeAudioStats.stops += 1;
  }
}

class FakeAudioContext {
  currentTime = 0;
  sampleRate = 8000;
  state: AudioContextState = "running";
  readonly destination = {};

  createOscillator(): FakeOscillatorNode {
    return new FakeOscillatorNode();
  }

  createGain(): FakeGainNode {
    return new FakeGainNode();
  }

  createBuffer(): FakeAudioBuffer {
    fakeAudioStats.buffers += 1;
    return new FakeAudioBuffer();
  }

  createBufferSource(): FakeAudioBufferSourceNode {
    return new FakeAudioBufferSourceNode();
  }

  resume(): Promise<void> {
    this.state = "running";
    return Promise.resolve();
  }

  suspend(): Promise<void> {
    this.state = "suspended";
    return Promise.resolve();
  }
}
