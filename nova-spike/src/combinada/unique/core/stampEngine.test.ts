import { describe, expect, it } from 'vitest';
import { STAMPS, type StampId } from './stamps';
import type { ReelBag } from '../../core/types';
import { applyPreLockStampEffects, createStampRuntime, resolveStampPlay, stampRuleAtLevel, stampUpgradePreview } from './stampEngine';

const bags: readonly [ReelBag, ReelBag, ReelBag] = [
  { id: 'RESULT', label: 'RESULT', outcomes: [{ id: 'HOME', label: 'HOME', tokens: 2, value: 3, changes: [] }, { id: 'DRAW', label: 'DRAW', tokens: 2, value: 4, changes: [] }, { id: 'AWAY', label: 'AWAY', tokens: 2, value: 3, changes: [] }] },
  { id: 'GOALS', label: 'GOALS', outcomes: [{ id: 'GOALS_0_1', label: '0–1', tokens: 2, value: 3, changes: [] }, { id: 'GOALS_2_3', label: '2–3', tokens: 2, value: 3, changes: [] }, { id: 'GOALS_4_PLUS', label: '4+', tokens: 2, value: 4, changes: [] }] },
  { id: 'CARDS', label: 'TOTAL CARDS', outcomes: [{ id: 'CARDS_0_3', label: '0–2', tokens: 2, value: 3, changes: [] }, { id: 'CARDS_4_5', label: '3–4', tokens: 2, value: 3, changes: [] }, { id: 'CARDS_6_PLUS', label: '5+', tokens: 2, value: 4, changes: [] }] },
];

function resolve(id: StampId, level: 1 | 2 | 3, overrides: Partial<Parameters<typeof resolveStampPlay>[0]> = {}) {
  return resolveStampPlay({
    stamps: [{ id, level }], runtime: createStampRuntime(), matchday: 1, playCost: 5, bank: 10,
    selections: { RESULT: 'HOME', GOALS: 'GOALS_0_1', CARDS: 'CARDS_0_3' }, hits: { RESULT: true, GOALS: true, CARDS: true },
    values: { RESULT: 3, GOALS: 4, CARDS: 5 }, underbacked: { RESULT: false, GOALS: false, CARDS: false }, fixtureBonusCompleted: true, held: true, closingWithUnused: true,
    ...overrides,
  });
}

describe('Unique v0.2 Stamp engine contract', () => {
  it('defines an exact non-empty rule at all 45 levels', () => {
    expect(STAMPS).toHaveLength(15);
    for (const stamp of STAMPS) for (const level of [1, 2, 3] as const) {
      expect(stampRuleAtLevel(stamp.id, level).length, `${stamp.id} L${level}`).toBeGreaterThan(8);
    }
  });

  it('creates deterministic serializable stores, counters and contribution telemetry', () => {
    const runtime = createStampRuntime();
    expect(JSON.parse(JSON.stringify(runtime))).toEqual(runtime);
    for (const stamp of STAMPS) expect(runtime.telemetry[stamp.id]).toEqual({ triggers: 0, cash: 0, storesConsumed: 0 });
    expect(runtime.ticketMultiplierBps).toBe(10_000);
  });

  it('shows duplicates as explicit current and next level rules', () => {
    const preview = stampUpgradePreview('DRAW_INK' as StampId, 1, createStampRuntime());
    expect(preview).toMatchObject({ fromLevel: 1, toLevel: 2, available: true });
    expect(preview.current).not.toBe(preview.next);
    expect(preview.next).toContain('Chance');
  });

  it('applies Result engines at levels 1–3', () => {
    expect(applyPreLockStampEffects(bags, [{ id: 'HOME_INK', level: 1 }], createStampRuntime()).bags[0].outcomes[0].tokens).toBe(3);
    expect(resolve('HOME_INK', 2).directCash).toBe(2);
    expect(resolve('HOME_INK', 3).ticketMultiplierDeltaBps).toBe(5_000);

    const drawMiss = resolve('DRAW_INK', 1, { selections: { RESULT: 'DRAW', GOALS: 'GOALS_0_1', CARDS: 'CARDS_0_3' }, hits: { RESULT: false, GOALS: true, CARDS: true } });
    expect(drawMiss.runtime.stores.drawPotCash).toBe(2);
    expect(applyPreLockStampEffects(bags, [{ id: 'DRAW_INK', level: 2 }], drawMiss.runtime).bags[0].outcomes[1].tokens).toBe(3);
    expect(resolveStampPlay({ ...drawMiss.input, stamps: [{ id: 'DRAW_INK', level: 3 }], runtime: drawMiss.runtime, hits: { RESULT: true, GOALS: true, CARDS: true } }).directCash).toBe(4);

    expect(applyPreLockStampEffects(bags, [{ id: 'AWAY_INK', level: 1 }], createStampRuntime()).bags[0].outcomes[2].tokens).toBe(3);
    const awayMiss = resolve('AWAY_INK', 2, { selections: { RESULT: 'AWAY', GOALS: 'GOALS_0_1', CARDS: 'CARDS_0_3' }, hits: { RESULT: false, GOALS: true, CARDS: true } });
    expect(awayMiss.runtime.stores.awayStreakCash).toBe(3);
    expect(resolve('AWAY_INK', 3, { selections: { RESULT: 'AWAY', GOALS: 'GOALS_0_1', CARDS: 'CARDS_0_3' }, underbacked: { RESULT: true, GOALS: false, CARDS: false } }).ticketMultiplierDeltaBps).toBe(7_500);
  });

  it('applies Goals engines at levels 1–3', () => {
    expect(applyPreLockStampEffects(bags, [{ id: 'TIGHT_GAME', level: 1 }], createStampRuntime()).bags[1].outcomes[0].tokens).toBe(3);
    expect(resolve('TIGHT_GAME', 2).bankBonus).toBe(3);
    expect(resolve('TIGHT_GAME', 3).grantedHoldProtection).toBe(1);

    expect(applyPreLockStampEffects(bags, [{ id: 'OPEN_GAME', level: 1 }], createStampRuntime()).bags[1].outcomes[2].tokens).toBe(3);
    const high = { selections: { RESULT: 'HOME', GOALS: 'GOALS_4_PLUS', CARDS: 'CARDS_0_3' } } as const;
    expect(resolve('OPEN_GAME', 2, high).ticketMultiplierDeltaBps).toBe(5_000);
    expect(resolve('OPEN_GAME', 3, high).repeatedCash).toBe(3);

    expect(resolve('GOAL_ECHO', 1).repeatedCash).toBe(4);
    const replayL2 = resolve('GOAL_ECHO', 2); const replayAgain = resolveStampPlay({ ...replayL2.input, runtime: replayL2.runtime });
    expect(replayAgain.repeatedCash).toBe(4);
    expect(resolveStampPlay({ ...replayAgain.input, runtime: replayAgain.runtime }).repeatedCash).toBe(0);
    expect(resolve('GOAL_ECHO', 3).repeatedCash).toBe(4);
  });

  it('applies Cards engines at levels 1–3', () => {
    expect(applyPreLockStampEffects(bags, [{ id: 'CALM_REF', level: 1 }], createStampRuntime()).bags[2].outcomes[0].tokens).toBe(3);
    expect(resolve('CALM_REF', 2).directCash).toBe(2);
    expect(resolve('CALM_REF', 3).grantedFreePlays).toBe(1);

    const many = { selections: { RESULT: 'HOME', GOALS: 'GOALS_0_1', CARDS: 'CARDS_6_PLUS' } } as const;
    expect(applyPreLockStampEffects(bags, [{ id: 'LOOSE_REF', level: 1 }], createStampRuntime()).bags[2].outcomes[2].tokens).toBe(3);
    expect(resolve('LOOSE_REF', 2, many).ticketMultiplierDeltaBps).toBe(5_000);
    expect(resolve('LOOSE_REF', 3, many).repeatedCash).toBe(4);

    expect(resolve('GOLDEN_WHISTLE', 1).repeatedCash).toBe(5);
    expect(resolve('GOLDEN_WHISTLE', 2).ticketGain).toBe(1);
    expect(resolve('GOLDEN_WHISTLE', 3).ticketMultiplierDeltaBps).toBe(7_500);
  });

  it('applies Special engines at levels 1–3', () => {
    expect(resolve('REFUND_STAMP', 1).directCash).toBe(5);
    expect(resolve('REFUND_STAMP', 2).ticketGain).toBe(1);
    expect(resolve('REFUND_STAMP', 3).directCash).toBe(9);
    expect(resolve('SAFETY_STAMP', 1, { hits: { RESULT: true, GOALS: true, CARDS: false } }).holdProtectionCash).toBe(5);
    expect(resolve('SAFETY_STAMP', 2, { hits: { RESULT: true, GOALS: true, CARDS: false } }).holdProtectionCash).toBe(7);
    expect(resolve('SAFETY_STAMP', 3, { hits: { RESULT: true, GOALS: true, CARDS: false } }).holdProtectionCash).toBe(10);
    expect(resolve('DOUBLE_PRINT', 1).fixtureMultiplierDeltaBps).toBe(5_000);
    expect(resolve('DOUBLE_PRINT', 2).fixtureMultiplierDeltaBps).toBe(10_000);
    expect(resolve('DOUBLE_PRINT', 3).fixtureBonusRepeats).toBe(2);
    const underbacked = { underbacked: { RESULT: true, GOALS: true, CARDS: true } } as const;
    expect(resolve('CROWD_FADE', 1, underbacked).directCash).toBe(12);
    expect(resolve('CROWD_FADE', 2, underbacked).ticketMultiplierDeltaBps).toBe(7_500);
    expect(resolve('CROWD_FADE', 3, underbacked).doubleTicketMultiplier).toBe(true);
    expect(resolve('FAN_FAVORITE', 1, { runtime: { ...createStampRuntime(), accumulatorStreak: 2 } }).startingMultiplierBps).toBe(15_000);
    expect(resolve('FAN_FAVORITE', 2, { runtime: { ...createStampRuntime(), accumulatorStreak: 2 } }).startingMultiplierBps).toBe(20_000);
    expect(resolve('FAN_FAVORITE', 3, { hits: { RESULT: true, GOALS: true, CARDS: false } }).runtime.accumulatorStreak).toBe(0);
    expect(resolve('EARLY_CLOSE', 1).unusedPlayTickets).toBe(1);
    expect(resolve('EARLY_CLOSE', 2).grantedFreeRerolls).toBe(1);
    expect(resolve('EARLY_CLOSE', 3).grantedShopDiscount).toBe(1);
  });
});
