import { describe, expect, it } from 'vitest';
import {
  buildPayoutSteps,
  PayoutCascadeController,
  type PayoutCascadeInput,
  type PayoutCascadeScheduler,
} from './payoutCascade';

class ManualScheduler implements PayoutCascadeScheduler {
  private nextId = 0;
  private readonly tasks = new Map<number, { delay: number; callback: () => void }>();

  setTimeout(callback: () => void, delayMs: number): unknown {
    const id = this.nextId++;
    this.tasks.set(id, { delay: delayMs, callback });
    return id;
  }

  clearTimeout(handle: unknown): void { this.tasks.delete(handle as number); }

  advanceTo(delayMs: number): void {
    const due = [...this.tasks.entries()].filter(([, task]) => task.delay <= delayMs).sort((a, b) => a[1].delay - b[1].delay);
    for (const [id, task] of due) {
      if (!this.tasks.delete(id)) continue;
      task.callback();
    }
  }
}

const input = {
  stake: 10,
  combinedCuota: '4.20',
  result: 'CAYÓ' as const,
  creditedAmount: 3,
  saldoBefore: 81,
  saldoAfter: 84,
  triggers: [
    { message: 'COMPROBANTE SELLADO · REEMBOLSO +1' },
    { message: 'SINERGIA RESCATE · BONO +2' },
  ],
  fecha: 3,
  quota: 100,
} satisfies PayoutCascadeInput;

describe('payout cascade', () => {
  it('keeps multiple cábala and synergy triggers in deterministic input order', () => {
    const steps = buildPayoutSteps(input);
    expect(steps.map((step) => step.kind)).toEqual(['STAKE', 'ODDS', 'RESULT', 'CABALA', 'CABALA', 'CREDIT', 'SALDO', 'QUOTA']);
    expect(steps.filter((step) => step.kind === 'CABALA').map((step) => step.label)).toEqual([
      'COMPROBANTE SELLADO · REEMBOLSO +1',
      'SINERGIA RESCATE · BONO +2',
    ]);
  });

  it('shows final quota status only after Fecha 3', () => {
    for (const fecha of [1, 2] as const) {
      expect(buildPayoutSteps({ ...input, fecha }).some((step) => step.kind === 'QUOTA')).toBe(false);
    }
    expect(buildPayoutSteps(input).at(-1)).toMatchObject({ kind: 'QUOTA', label: 'CUOTA FINAL · FALTAN 16' });
  });

  it('skips after one second and credits the displayed amount exactly once', () => {
    const scheduler = new ManualScheduler();
    let completions = 0;
    let credited = 0;
    const controller = new PayoutCascadeController(buildPayoutSteps(input), { onChange: () => {}, onComplete: () => { completions += 1; credited += input.creditedAmount; } }, false, scheduler);
    controller.start();
    controller.skip();
    expect(controller.snapshot().complete).toBe(false);
    scheduler.advanceTo(1_000);
    expect(controller.snapshot().canSkip).toBe(true);
    controller.skip();
    controller.skip();
    scheduler.advanceTo(10_000);
    expect(controller.snapshot()).toMatchObject({ complete: true, revealedCount: 8 });
    expect(completions).toBe(1);
    expect(credited).toBe(input.creditedAmount);
  });

  it('reduced motion preserves every step and completion', () => {
    let revealed = 0;
    let completions = 0;
    const controller = new PayoutCascadeController(buildPayoutSteps(input), {
      onChange: () => {},
      onStep: () => { revealed += 1; },
      onComplete: () => { completions += 1; },
    }, true, new ManualScheduler());
    controller.start();
    expect(controller.snapshot()).toMatchObject({ complete: true, revealedCount: 8 });
    expect(revealed).toBe(8);
    expect(completions).toBe(1);
  });
});
