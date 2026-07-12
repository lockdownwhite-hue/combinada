import { describe, expect, it } from 'vitest';
import { createBoleto, generateGame, placeBoleto } from '../core/game';
import { cabalaById } from '../core/cabalas';
import { RUN_TUNING } from '../core/tuning';
import type { GameState, Outcome, Selection } from '../core/types';
import { NORMAL_TELE_DURATION_MS, PresentationClock, type ClockScheduler, type TeleSpeed } from './presentationClock';
import {
  classifyLiveLeg,
  createTeleSession,
  describeLegRequirement,
  explainFinalLeg,
  quotaContextMessage,
  type TeleSession,
  type TeleViewModel,
} from './teleSession';

function alternative(outcome: Outcome): Outcome {
  return outcome === 'LOCAL' ? 'VISITANTE' : 'LOCAL';
}

function confirmedGame(seed: string, shouldWin = true): GameState {
  const game = generateGame(seed, 100);
  const selections: Selection[] = game.fecha.fixtures.slice(0, 2).map((fixture, index) => ({
    fixtureId: fixture.id,
    outcome: shouldWin || index > 0
      ? game.plannedResults[fixture.id]!
      : alternative(game.plannedResults[fixture.id]!),
  }));
  return placeBoleto(game, createBoleto(game.fecha, selections, 10));
}

function confirmedScenario(seed: string, outcomes: readonly Outcome[]): GameState {
  const game = generateGame(seed, 100);
  const selections = outcomes.map((outcome, index) => ({
    fixtureId: game.fecha.fixtures[index]!.id,
    outcome,
  }));
  return placeBoleto(game, createBoleto(game.fecha, selections, 10));
}

function reachOffer(session: TeleSession): void {
  for (let guard = 0; guard < 10 && session.view().phase === 'RUNNING'; guard += 1) session.advance();
  expect(session.view().phase).toBe('OFFER');
}

class ManualScheduler implements ClockScheduler {
  callback: (() => void) | null = null;
  intervalMs = 0;

  setInterval(callback: () => void, intervalMs: number): unknown {
    this.callback = callback;
    this.intervalMs = intervalMs;
    return callback;
  }

  clearInterval(): void {
    this.callback = null;
  }

  tick(): void {
    this.callback?.();
  }
}

function settleWithClock(game: GameState, speed: TeleSpeed | 'instant'): TeleViewModel {
  const session = createTeleSession(game);
  if (speed === 'instant') {
    const clock = new PresentationClock(() => session.advance(), 'instant');
    clock.start();
    session.rejectCashOut();
    clock.start();
    return session.view();
  }

  const scheduler = new ManualScheduler();
  const clock = new PresentationClock(() => session.advance(), 'normal', scheduler);
  clock.setSpeed(speed);
  clock.start();
  expect(scheduler.intervalMs).toBe(speed === 1 ? 3_000 : 1_500);
  for (let guard = 0; guard < 10 && session.view().phase === 'RUNNING'; guard += 1) scheduler.tick();
  session.rejectCashOut();
  clock.start();
  for (let guard = 0; guard < 10 && session.view().phase !== 'SETTLED'; guard += 1) scheduler.tick();
  return session.view();
}

describe('Tele decision behavior', () => {
  it('accepts once and never adds the natural final payout', () => {
    const session = createTeleSession(confirmedGame('cash-once', true));
    reachOffer(session);
    const before = session.view().saldo;
    const offer = session.view().cashOut!.amount;
    const displayedSaldo = session.view().cashOut!.saldoAfterAccepting;
    session.acceptCashOut();
    session.acceptCashOut();
    expect(session.view().saldo).toBe(before + offer);
    expect(session.view().saldo).toBe(displayedSaldo);
    session.skipToFinal();
    expect(session.view().settlement).toMatchObject({ result: 'COBRADO', creditedAmount: offer, saldoAfter: before + offer });
  });

  it('lists a qualifying cábala modifier separately from the base quote', () => {
    const session = createTeleSession(confirmedGame('cashout-cabala', true), cabalaById('PULSO_FIRME'), 2);
    reachOffer(session);
    const cashOut = session.view().cashOut!;
    expect(cashOut.cabalaBonus).toBeGreaterThan(0);
    expect(cashOut.amount).toBe(cashOut.baseAmount + cashOut.cabalaBonus);
    expect(cashOut.cabalaImpact).toContain('PULSO FIRME · CASH OUT +8%');
    expect(cashOut.cabalaImpact).toContain(`+${cashOut.cabalaBonus}`);
  });

  it('keeps quota context in presentation and outside the quote inputs', () => {
    const session = createTeleSession(confirmedGame('quota-display-only', true));
    reachOffer(session);
    const cashOut = session.view().cashOut!;
    expect(quotaContextMessage(cashOut.saldoAfterAccepting, RUN_TUNING.finalQuota)).toBe(cashOut.acceptQuotaMessage);
    expect(quotaContextMessage(90, 95)).toBe('TODAVÍA FALTAN 5');
    expect(quotaContextMessage(95, 95)).toBe('ALCANZA LA CUOTA');
    expect(cashOut).not.toHaveProperty('quotaAdjustedAmount');
  });

  it('rejects without immediate credit and pays a held winner once', () => {
    const session = createTeleSession(confirmedGame('held-winner', true));
    reachOffer(session);
    const before = session.view().saldo;
    session.rejectCashOut();
    expect(session.view().saldo).toBe(before);
    session.skipToFinal();
    const settled = session.view();
    expect(settled.settlement).toMatchObject({ result: 'PEGÓ', creditedAmount: settled.ticket.potentialReturn });
    const after = settled.saldo;
    session.skipToFinal();
    expect(session.view().saldo).toBe(after);
  });

  it('pays zero when a held boleto loses', () => {
    const session = createTeleSession(confirmedGame('held-loser', false));
    reachOffer(session);
    const before = session.view().saldo;
    session.rejectCashOut();
    session.skipToFinal();
    expect(session.view().settlement).toMatchObject({ result: 'CAYÓ', creditedAmount: 0, saldoAfter: before });
  });

  it('keeps the same immutable match truth after accepting or rejecting', () => {
    const game = confirmedGame('decision-independent', true);
    const accepted = createTeleSession(game);
    const rejected = createTeleSession(game);
    reachOffer(accepted);
    reachOffer(rejected);
    accepted.acceptCashOut();
    rejected.rejectCashOut();
    accepted.skipToFinal();
    rejected.skipToFinal();
    expect(accepted.view().matches.map(({ localScore, visitanteScore }) => [localScore, visitanteScore]))
      .toEqual(rejected.view().matches.map(({ localScore, visitanteScore }) => [localScore, visitanteScore]));
  });

  it('settles identically at x1, x2, and instant test pacing', () => {
    const game = confirmedGame('clock-independent', true);
    const x1 = settleWithClock(game, 1);
    const x2 = settleWithClock(game, 2);
    const instant = settleWithClock(game, 'instant');
    expect(x2.settlement).toEqual(x1.settlement);
    expect(instant.settlement).toEqual(x1.settlement);
    expect(x2.matches).toEqual(x1.matches);
    expect(instant.matches).toEqual(x1.matches);
  });

  it('classifies live states and explains what each selected outcome needs', () => {
    expect(classifyLiveLeg('LOCAL', 1, 0, false)).toBe('A FAVOR');
    expect(classifyLiveLeg('LOCAL', 0, 0, false)).toBe('ABIERTA');
    expect(classifyLiveLeg('VISITANTE', 1, 0, false)).toBe('EN RIESGO');
    expect(classifyLiveLeg('EMPATE', 1, 1, true)).toBe('PEGÓ');
    expect(describeLegRequirement('LOCAL', 0, 1, false)).toBe('necesita 2 goles');
    expect(describeLegRequirement('EMPATE', 2, 0, false)).toBe('necesita 2 goles');
    expect(describeLegRequirement('VISITANTE', 0, 1, false)).toBe('gana 1–0');
  });

  it('provides a concise final explanation for every market', () => {
    expect(explainFinalLeg('LOCAL', 2, 1)).toBe('El local ganó.');
    expect(explainFinalLeg('VISITANTE', 2, 1)).toBe('El visitante no ganó.');
    expect(explainFinalLeg('EMPATE', 1, 1)).toBe('Terminó empatado.');
  });

  it('associates every staged event with exactly one selected ticket leg', () => {
    const session = createTeleSession(confirmedGame('event-association', true));
    session.advance();
    const view = session.view();
    expect(view.ticket.legs.filter((leg) => leg.isAffected)).toHaveLength(1);
    expect(view.ticket.legs.find((leg) => leg.isAffected)?.id).toBe(view.event.fixtureId);
    expect(view.event.legImpact).toContain('La pata');
  });

  it('builds a complete final leg-by-leg recap', () => {
    const session = createTeleSession(confirmedGame('final-recap', false));
    reachOffer(session);
    session.rejectCashOut();
    session.skipToFinal();
    const summary = session.view().settlement!;
    expect(summary.legs).toHaveLength(2);
    expect(summary.legs.every((leg) => leg.fixture.length > 0 && leg.finalScore.includes('–'))).toBe(true);
    expect(summary.legs.every((leg) => leg.cause.endsWith('.'))).toBe(true);
  });

  it('uses the same 30-second duration regardless of match outcome', () => {
    expect(NORMAL_TELE_DURATION_MS).toBe(30_000);
    const intervals = [confirmedGame('duration-win', true), confirmedGame('duration-loss', false)].map((game) => {
      const session = createTeleSession(game);
      const scheduler = new ManualScheduler();
      new PresentationClock(() => session.advance(), 'normal', scheduler).start();
      return scheduler.intervalMs;
    });
    expect(intervals).toEqual([3_000, 3_000]);
  });

  it('keeps deterministic attractive, hold, and ambiguous QA archetypes valid', () => {
    const scenarios = [
      { seed: 'cashout-audit-7::fecha-2', outcomes: ['VISITANTE', 'VISITANTE'] as const, amount: 28, payout: 54, reason: 'DOS PATAS VAN A FAVOR' },
      { seed: 'cashout-audit-1::fecha-1', outcomes: ['VISITANTE', 'VISITANTE'] as const, amount: 7, payout: 82, reason: 'UNA PATA SIGUE ABIERTA' },
      { seed: 'cashout-audit-1::fecha-2', outcomes: ['VISITANTE', 'LOCAL'] as const, amount: 12, payout: 44, reason: 'UNA PATA SIGUE ABIERTA' },
    ];
    for (const scenario of scenarios) {
      const session = createTeleSession(confirmedScenario(scenario.seed, scenario.outcomes));
      reachOffer(session);
      expect(session.view().cashOut).toMatchObject({
        amount: scenario.amount,
        potentialReturn: scenario.payout,
        reason: scenario.reason,
      });
      expect(session.view().minute).toBe(57);
    }
  });
});
