import type { CabalaTrigger } from '../core/cabalas';
import type { FechaNumber } from '../core/types';

export type PayoutStepKind = 'STAKE' | 'ODDS' | 'RESULT' | 'CABALA' | 'CREDIT' | 'SALDO' | 'QUOTA';
export type PayoutTrigger = Pick<CabalaTrigger, 'message'>;

export interface PayoutStep {
  readonly kind: PayoutStepKind;
  readonly label: string;
  readonly value?: number;
  readonly suffix?: string;
}

export interface PayoutCascadeInput {
  readonly stake: number;
  readonly combinedCuota: string;
  readonly result: 'PEGÓ' | 'CAYÓ' | 'COBRADO';
  readonly creditedAmount: number;
  readonly saldoBefore: number;
  readonly saldoAfter: number;
  readonly triggers: readonly PayoutTrigger[];
  readonly fecha: FechaNumber;
  readonly quota: number;
}

export interface PayoutCascadeSnapshot {
  readonly revealedCount: number;
  readonly canSkip: boolean;
  readonly complete: boolean;
}

export interface PayoutCascadeScheduler {
  setTimeout(callback: () => void, delayMs: number): unknown;
  clearTimeout(handle: unknown): void;
}

export interface PayoutCascadeCallbacks {
  readonly onChange: (snapshot: PayoutCascadeSnapshot) => void;
  readonly onStep?: (step: PayoutStep, index: number) => void;
  readonly onComplete?: () => void;
}

const STEP_MS = 360;
const SKIP_UNLOCK_MS = 1_000;

const browserScheduler: PayoutCascadeScheduler = {
  setTimeout: (callback, delayMs) => globalThis.setTimeout(callback, delayMs),
  clearTimeout: (handle) => globalThis.clearTimeout(handle as ReturnType<typeof setTimeout>),
};

export function buildPayoutSteps(input: PayoutCascadeInput): readonly PayoutStep[] {
  const steps: PayoutStep[] = [
    Object.freeze({ kind: 'STAKE', label: 'APUESTA', value: input.stake }),
    Object.freeze({ kind: 'ODDS', label: 'CUOTA', suffix: `x${input.combinedCuota}` }),
    Object.freeze({
      kind: 'RESULT',
      label: input.result === 'CAYÓ' ? 'CAYÓ UNA PATA' : input.result,
    }),
  ];
  for (const trigger of input.triggers) {
    steps.push(Object.freeze({ kind: 'CABALA', label: trigger.message }));
  }
  const creditLabel = input.result === 'CAYÓ' && input.creditedAmount > 0 ? 'REEMBOLSO' : 'COBRO';
  steps.push(Object.freeze({ kind: 'CREDIT', label: creditLabel, value: input.creditedAmount }));
  steps.push(Object.freeze({ kind: 'SALDO', label: `SALDO ${input.saldoBefore} →`, value: input.saldoAfter }));
  if (input.fecha === 3) {
    steps.push(Object.freeze({
      kind: 'QUOTA',
      label: input.saldoAfter >= input.quota ? 'CUOTA FINAL · ALCANZA' : `CUOTA FINAL · FALTAN ${input.quota - input.saldoAfter}`,
    }));
  }
  return Object.freeze(steps);
}

export class PayoutCascadeController {
  private readonly handles = new Set<unknown>();
  private snapshotValue: PayoutCascadeSnapshot = Object.freeze({ revealedCount: 0, canSkip: false, complete: false });
  private completionEmitted = false;

  constructor(
    readonly steps: readonly PayoutStep[],
    private readonly callbacks: PayoutCascadeCallbacks,
    private readonly reducedMotion = false,
    private readonly scheduler: PayoutCascadeScheduler = browserScheduler,
  ) {}

  start(): void {
    this.stopTimers();
    this.snapshotValue = Object.freeze({ revealedCount: 0, canSkip: false, complete: false });
    this.completionEmitted = false;
    this.callbacks.onChange(this.snapshotValue);
    if (this.reducedMotion) {
      for (const [index, step] of this.steps.entries()) this.callbacks.onStep?.(step, index);
      this.finish();
      return;
    }
    this.steps.forEach((step, index) => {
      this.schedule(() => this.reveal(step, index), index * STEP_MS);
    });
    this.schedule(() => {
      if (this.snapshotValue.complete) return;
      this.snapshotValue = Object.freeze({ ...this.snapshotValue, canSkip: true });
      this.callbacks.onChange(this.snapshotValue);
    }, SKIP_UNLOCK_MS);
  }

  skip(): void {
    if (!this.snapshotValue.canSkip || this.snapshotValue.complete) return;
    for (let index = this.snapshotValue.revealedCount; index < this.steps.length; index += 1) {
      this.callbacks.onStep?.(this.steps[index]!, index);
    }
    this.finish();
  }

  stop(): void {
    this.stopTimers();
  }

  snapshot(): PayoutCascadeSnapshot {
    return this.snapshotValue;
  }

  private reveal(step: PayoutStep, index: number): void {
    if (this.snapshotValue.complete || index < this.snapshotValue.revealedCount) return;
    this.snapshotValue = Object.freeze({
      revealedCount: Math.min(this.steps.length, index + 1),
      canSkip: this.snapshotValue.canSkip,
      complete: index + 1 >= this.steps.length,
    });
    this.callbacks.onStep?.(step, index);
    this.callbacks.onChange(this.snapshotValue);
    if (this.snapshotValue.complete) this.emitComplete();
  }

  private finish(): void {
    this.stopTimers();
    this.snapshotValue = Object.freeze({ revealedCount: this.steps.length, canSkip: false, complete: true });
    this.callbacks.onChange(this.snapshotValue);
    this.emitComplete();
  }

  private emitComplete(): void {
    if (this.completionEmitted) return;
    this.completionEmitted = true;
    this.callbacks.onComplete?.();
  }

  private schedule(callback: () => void, delayMs: number): void {
    const handle = this.scheduler.setTimeout(() => {
      this.handles.delete(handle);
      callback();
    }, delayMs);
    this.handles.add(handle);
  }

  private stopTimers(): void {
    for (const handle of this.handles) this.scheduler.clearTimeout(handle);
    this.handles.clear();
  }
}
