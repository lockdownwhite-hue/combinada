import { describe, expect, it } from 'vitest';
import {
  PIZARRA_IMPACT_DURATION_MS,
  PIZARRA_LEG_DURATION_MS,
  PIZARRA_LEG_DURATIONS_MS,
  PizarraPresentationClock,
  type PizarraClockScheduler,
} from './pizarraClock';

class ManualScheduler implements PizarraClockScheduler {
  callback: (() => void) | null = null;
  timeoutCallback: (() => void) | null = null;
  interval = 0;
  timeout = 0;
  setInterval(callback: () => void, intervalMs: number): unknown {
    this.callback = callback;
    this.interval = intervalMs;
    return 1;
  }
  clearInterval(): void { this.callback = null; }
  setTimeout(callback: () => void, delayMs: number): unknown {
    this.timeoutCallback = callback;
    this.timeout = delayMs;
    return 2;
  }
  clearTimeout(): void { this.timeoutCallback = null; }
  tick(count = 1): void {
    for (let index = 0; index < count; index += 1) this.callback?.();
  }
}

describe('Pizarra presentation clock', () => {
  it('changes pacing only and completes every supported speed at progress one', () => {
    for (const speed of [1, 2, 4] as const) {
      const scheduler = new ManualScheduler();
      const progress: number[] = [];
      let completed = 0;
      const clock = new PizarraPresentationClock(
        (value) => progress.push(value),
        () => { completed += 1; },
        'normal',
        scheduler,
      );
      clock.setSpeed(speed);
      clock.start();
      scheduler.tick(Math.ceil(PIZARRA_LEG_DURATION_MS / scheduler.interval / speed));
      expect(progress.at(-1)).toBe(1);
      expect(completed).toBe(1);
    }
  });

  it('supports an instant automation clock without timers', () => {
    const scheduler = new ManualScheduler();
    let completed = 0;
    const clock = new PizarraPresentationClock(() => undefined, () => { completed += 1; }, 'instant', scheduler);
    clock.start();
    expect(completed).toBe(1);
    expect(clock.getProgress()).toBe(1);
    expect(scheduler.callback).toBeNull();
  });

  it('gives later legs more buildup without changing completion', () => {
    for (const duration of PIZARRA_LEG_DURATIONS_MS) {
      const scheduler = new ManualScheduler();
      let completed = 0;
      const clock = new PizarraPresentationClock(() => undefined, () => { completed += 1; }, 'normal', scheduler);
      clock.start(duration);
      scheduler.tick(Math.ceil(duration / scheduler.interval));
      expect(clock.getProgress()).toBe(1);
      expect(completed).toBe(1);
    }
    expect(PIZARRA_LEG_DURATIONS_MS[2]).toBeGreaterThan(PIZARRA_LEG_DURATIONS_MS[0]);
  });

  it('keeps the leg-impact pause centralized and speed-scaled', () => {
    const scheduler = new ManualScheduler();
    let resumed = 0;
    const clock = new PizarraPresentationClock(() => undefined, () => undefined, 'normal', scheduler);
    clock.setSpeed(2);
    clock.hold(() => { resumed += 1; });
    expect(scheduler.timeout).toBe(PIZARRA_IMPACT_DURATION_MS / 2);
    expect(resumed).toBe(0);
    scheduler.timeoutCallback?.();
    expect(resumed).toBe(1);
  });
});
