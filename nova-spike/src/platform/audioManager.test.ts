import { describe, expect, it } from 'vitest';
import { AudioManager, type AudioBackend, type AudioCue } from './audioManager';

class FakeBackend implements AudioBackend {
  readonly plays: { cue: AudioCue; gain: number }[] = [];
  resumeCount = 0;
  stopCount = 0;

  async resume(): Promise<void> { this.resumeCount += 1; }
  play(cue: AudioCue, gain: number): void { this.plays.push({ cue, gain }); }
  stopAll(): void { this.stopCount += 1; }
}

describe('procedural audio manager', () => {
  it('does not crash when WebAudio is unavailable', async () => {
    const audio = new AudioManager({ backendFactory: () => null, storage: null });
    await expect(audio.unlock()).resolves.toBeUndefined();
    expect(() => audio.play('GOAL')).not.toThrow();
    expect(() => audio.phaseChanged()).not.toThrow();
  });

  it('respects mute, low, and high levels and persists the preference', async () => {
    const backend = new FakeBackend();
    const values = new Map<string, string>();
    const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
    let now = 100;
    const audio = new AudioManager({ backendFactory: () => backend, storage, now: () => now });
    await audio.unlock();
    audio.play('SELECT');
    audio.setLevel('high');
    now += 100;
    audio.play('SELECT');
    audio.setLevel('mute');
    now += 100;
    audio.play('SELECT');
    expect(backend.plays).toEqual([
      { cue: 'SELECT', gain: 0.22 },
      { cue: 'SELECT', gain: 0.58 },
    ]);
    expect(values.get('combinada.audio-level')).toBe('mute');
    expect(backend.stopCount).toBe(1);
  });

  it('stops prior sounds on phase changes', async () => {
    const backend = new FakeBackend();
    const audio = new AudioManager({ backendFactory: () => backend, storage: null });
    await audio.unlock();
    audio.play('TELE_START');
    audio.phaseChanged();
    expect(backend.stopCount).toBe(1);
  });
});
