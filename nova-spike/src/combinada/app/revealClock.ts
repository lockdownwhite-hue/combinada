export type PresentationSpeed = 1 | 2 | 4;
export type ClockMode = 'normal' | 'instant' | 'test-hold';
export interface ClockStep { readonly continue: boolean; readonly delayMs: number; }

export class RevealClock {
  private timeout: ReturnType<typeof setTimeout> | null = null;
  private speed: PresentationSpeed = 1;
  private generation = 0;

  constructor(private readonly advance: () => ClockStep, private readonly mode: ClockMode, private readonly initialDuration: () => number = () => 1000) {}

  setSpeed(speed: PresentationSpeed): void { this.speed = speed; }

  start(initialDelay = true): void {
    this.stop();
    const generation = this.generation;
    const step = (): void => {
      if (generation !== this.generation) return;
      const result = this.advance();
      if (!result.continue) return;
      const delay = this.mode === 'instant' || this.mode === 'test-hold' ? 0 : Math.round(result.delayMs / this.speed);
      this.timeout = setTimeout(step, delay);
    };
    const delay = this.mode === 'instant' ? 0 : this.mode === 'test-hold' ? initialDelay ? 0 : 60_000 : Math.round((initialDelay ? this.initialDuration() : 420) / this.speed);
    this.timeout = setTimeout(step, delay);
  }

  stop(): void {
    this.generation += 1;
    if (this.timeout !== null) clearTimeout(this.timeout);
    this.timeout = null;
  }

  dispose(): void { this.stop(); }
}
