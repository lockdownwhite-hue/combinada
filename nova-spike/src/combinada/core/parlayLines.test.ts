import { describe, expect, it } from 'vitest';
import { calculateSettlement } from './payout';
import { closestReachableLine, PARLAY_LINES, PARLAY_LINE_BUILD_SUPPORT, evaluateParlayLines, strongestCompletedLine } from './parlayLines';
import type { Selections } from './types';

const pick = (RESULT: Selections['RESULT'], GOALS: Selections['GOALS'], CARDS: Selections['CARDS']): Selections => ({ ...(RESULT ? { RESULT } : {}), ...(GOALS ? { GOALS } : {}), ...(CARDS ? { CARDS } : {}) });

describe('Parlay Lines', () => {
  it('defines five readable lines and reports partial progress', () => {
    expect(PARLAY_LINES).toHaveLength(5);
    const previews = evaluateParlayLines(pick('AWAY', 'GOALS_2_3', undefined));
    expect(previews.find((line) => line.id === 'AWAY_HEIST')).toMatchObject({ progress: 2, complete: false, multiplierBps: 25_000 });
    expect(previews.every((line) => line.progress >= 0 && line.progress <= 3)).toBe(true);
  });

  it.each([
    ['CONTROLLED_HOME', pick('HOME', 'GOALS_0_1', 'CARDS_0_3'), 15_000],
    ['TENSE_DRAW', pick('DRAW', 'GOALS_2_3', 'CARDS_4_5'), 20_000],
    ['AWAY_HEIST', pick('AWAY', 'GOALS_0_1', 'CARDS_4_5'), 25_000],
    ['OPEN_MATCH', pick('HOME', 'GOALS_4_PLUS', 'CARDS_4_5'), 30_000],
    ['CHAOS', pick('DRAW', 'GOALS_4_PLUS', 'CARDS_6_PLUS'), 50_000],
  ] as const)('detects %s', (id, selections, multiplierBps) => {
    expect(strongestCompletedLine(selections)).toMatchObject({ id, multiplierBps });
  });

  it('applies a line only to a held Perfect Parlay', () => {
    const values = { RESULT: 2, GOALS: 8, CARDS: 4 } as const;
    const hits = { RESULT: true, GOALS: true, CARDS: true } as const;
    expect(calculateSettlement({ hits, values, decision: 'HOLD', parlayLineMultiplierBps: 25_000 }).payout).toBe(105);
    expect(calculateSettlement({ hits: { ...hits, CARDS: false }, values, decision: 'BANK', parlayLineMultiplierBps: 25_000 }).payout).toBe(10);
    expect(calculateSettlement({ hits: { RESULT: false, GOALS: true, CARDS: true }, values, decision: 'NONE', parlayLineMultiplierBps: 25_000 }).payout).toBe(12);
  });

  it('selects one honest current plan and names the unresolved requirement', () => {
    expect(closestReachableLine(pick(undefined, undefined, undefined))).toBeNull();
    expect(closestReachableLine(pick('DRAW', 'GOALS_2_3', undefined))).toMatchObject({
      id: 'TENSE_DRAW',
      progress: 2,
      nextReel: 'CARDS',
      nextOutcomes: ['CARDS_4_5'],
    });
    expect(closestReachableLine(pick('HOME', 'GOALS_2_3', undefined))).toBeNull();
    expect(closestReachableLine(pick('DRAW', 'GOALS_4_PLUS', 'CARDS_6_PLUS'))).toMatchObject({ id: 'CHAOS', complete: true });
  });

  it('gives every Parlay Line component, engine and Bookie pivot support', () => {
    for (const line of PARLAY_LINES) {
      const support = PARLAY_LINE_BUILD_SUPPORT[line.id];
      expect(support.components.length).toBeGreaterThanOrEqual(2);
      expect(support.engine.length).toBeGreaterThanOrEqual(1);
      expect(support.calls.length).toBeGreaterThanOrEqual(1);
    }
  });
});
