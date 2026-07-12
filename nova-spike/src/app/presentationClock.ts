export const NORMAL_TELE_DURATION_MS = 30_000;
const ADVANCE_COUNT = 10;

export type TeleSpeed = 1 | 2;
export type ClockMode = 'normal' | 'instant';

export interface ClockScheduler {
  setInterval(callback: () => void, intervalMs: number): unknown;
  clearInterval(handle: unknown): void;
}

const browserScheduler: ClockScheduler = {
  setInterval: (callback, intervalMs) => globalThis.setInterval(callback, intervalMs),
  clearInterval: (handle) => globalThis.clearInterval(handle as ReturnType<typeof setInterval>),
};

export class PresentationClock {
  private handle: unknown = null;
  private running = false;
  private speed: TeleSpeed = 1;

  constructor(
    private readonly onAdvance: () => boolean,
    private readonly mode: ClockMode = 'normal',
    private readonly scheduler: ClockScheduler = browserScheduler,
  ) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    if (this.mode === 'instant') {
      this.drainInstantly();
      return;
    }
    const intervalMs = NORMAL_TELE_DURATION_MS / ADVANCE_COUNT / this.speed;
    this.handle = this.scheduler.setInterval(() => {
      if (!this.onAdvance()) this.pause();
    }, intervalMs);
  }

  pause(): void {
    if (this.handle !== null) this.scheduler.clearInterval(this.handle);
    this.handle = null;
    this.running = false;
  }

  setSpeed(speed: TeleSpeed): void {
    if (this.speed === speed) return;
    const wasRunning = this.running;
    this.pause();
    this.speed = speed;
    if (wasRunning) this.start();
  }

  getSpeed(): TeleSpeed {
    return this.speed;
  }

  private drainInstantly(): void {
    while (this.running && this.onAdvance()) {
      // Intentional synchronous test clock: stops at decisions and settlement.
    }
    this.running = false;
  }
}
