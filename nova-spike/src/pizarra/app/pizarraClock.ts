import type { PresentationSpeed } from '../core';

export type PizarraClockMode = 'normal' | 'instant';

export interface PizarraClockScheduler {
  setInterval(callback: () => void, intervalMs: number): unknown;
  clearInterval(handle: unknown): void;
  setTimeout(callback: () => void, delayMs: number): unknown;
  clearTimeout(handle: unknown): void;
}

const TICK_MS = 50;
export const PIZARRA_LEG_DURATION_MS = 3_000;
export const PIZARRA_LEG_DURATIONS_MS = [2_600, 3_000, 3_800] as const;
export const PIZARRA_IMPACT_DURATION_MS = 720;

const browserScheduler: PizarraClockScheduler = {
  setInterval: (callback, intervalMs) => globalThis.setInterval(callback, intervalMs),
  clearInterval: (handle) => globalThis.clearInterval(handle as ReturnType<typeof setInterval>),
  setTimeout: (callback, delayMs) => globalThis.setTimeout(callback, delayMs),
  clearTimeout: (handle) => globalThis.clearTimeout(handle as ReturnType<typeof setTimeout>),
};

/**
 * One presentation clock owns every reveal. It reports normalized progress and
 * never receives outcomes, scores, selections, or RNG. Speed therefore changes
 * only how quickly the already-planned leg reaches its resolution command.
 */
export class PizarraPresentationClock {
  private handle: unknown = null;
  private delayHandle: unknown = null;
  private progress = 0;
  private speed: PresentationSpeed = 1;
  private durationMs = PIZARRA_LEG_DURATION_MS;

  constructor(
    private readonly onProgress: (progress: number) => void,
    private readonly onComplete: () => void,
    private readonly mode: PizarraClockMode = 'normal',
    private readonly scheduler: PizarraClockScheduler = browserScheduler,
  ) {}

  start(durationMs = PIZARRA_LEG_DURATION_MS): void {
    this.stop();
    this.progress = 0;
    this.durationMs = Math.max(TICK_MS, durationMs);
    this.onProgress(0);
    if (this.mode === 'instant') {
      this.progress = 1;
      this.onProgress(1);
      this.onComplete();
      return;
    }
    this.handle = this.scheduler.setInterval(() => this.tick(), TICK_MS);
  }

  stop(): void {
    if (this.handle !== null) this.scheduler.clearInterval(this.handle);
    if (this.delayHandle !== null) this.scheduler.clearTimeout(this.delayHandle);
    this.handle = null;
    this.delayHandle = null;
  }

  hold(callback: () => void, durationMs = PIZARRA_IMPACT_DURATION_MS): void {
    this.stop();
    if (this.mode === 'instant') {
      callback();
      return;
    }
    this.delayHandle = this.scheduler.setTimeout(() => {
      this.delayHandle = null;
      callback();
    }, durationMs / this.speed);
  }

  setSpeed(speed: PresentationSpeed): void {
    this.speed = speed;
  }

  getSpeed(): PresentationSpeed {
    return this.speed;
  }

  getProgress(): number {
    return this.progress;
  }

  private tick(): void {
    const next = this.progress + (TICK_MS * this.speed) / this.durationMs;
    this.progress = next >= 0.999_999 ? 1 : Math.min(1, next);
    this.onProgress(this.progress);
    if (this.progress < 1) return;
    this.stop();
    this.onComplete();
  }
}
