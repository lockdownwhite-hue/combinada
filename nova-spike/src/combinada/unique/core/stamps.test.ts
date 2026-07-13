import { describe, expect, it } from 'vitest';
import {
  STAMPS, STAMP_BY_ID, applyStampEffects, createUniqueRun, generateStampOffers,
  previewStampChange, summarizeBuild, transitionUnique, type UniqueCommand, type UniqueRunState,
} from './unique';

function dispatch(state: UniqueRunState, command: UniqueCommand): UniqueRunState { return transitionUnique(state, command).state; }

describe('all 15 Unique v0.2 Stamps', () => {
  it('uses the approved engine names and four ticket positions', () => {
    expect(STAMPS.map((stamp) => stamp.name)).toEqual([
      'Home Bias', 'Draw Pot', 'Away Streak', 'Low Score', 'High Score', 'Goal Replay',
      'Few Cards', 'Many Cards', 'Final Whistle', 'Against the Public', 'Refund',
      'Safety Net', 'Double Bonus', 'Early Close', 'Accumulator',
    ]);
    expect(STAMPS.filter((stamp) => stamp.position === 'RESULT')).toHaveLength(3);
    expect(STAMPS.filter((stamp) => stamp.position === 'GOALS')).toHaveLength(3);
    expect(STAMPS.filter((stamp) => stamp.position === 'CARDS')).toHaveLength(3);
    expect(STAMPS.filter((stamp) => stamp.position === 'SPECIAL')).toHaveLength(6);
  });

  it('applies public Chance changes without mutating the source bags', () => {
    const run = createUniqueRun({ seed: 'STAMP-CHANCE-V3', mode: 'SEASON' });
    const source = structuredClone(run.rounds[0]!.fixtures[0]!.bags);
    const result = applyStampEffects(source, [{ id: 'HOME_INK', level: 3 }], run.stampRuntime);
    expect(result.bags[0].outcomes.find((outcome) => outcome.id === 'HOME')!.tokens).toBeGreaterThanOrEqual(source[0].outcomes.find((outcome) => outcome.id === 'HOME')!.tokens);
    expect(source).toEqual(run.rounds[0]!.fixtures[0]!.bags);
    expect(result.bags.every((bag) => bag.outcomes.reduce((sum, outcome) => sum + outcome.tokens, 0) === 6)).toBe(true);
  });

  it('exposes exact current and next upgrade rules instead of a forced recipe', () => {
    const state = createUniqueRun({ seed: 'STAMP-PREVIEW-V3', mode: 'SEASON' });
    state.stamps = [{ id: 'DRAW_INK', level: 1 }];
    expect(previewStampChange(state, 'DRAW_INK')).toMatchObject({ heading: 'CHANGES NEXT PLAY', line: expect.stringContaining('→') });
    expect(previewStampChange(state, 'DRAW_INK').worksWith).toContain('STORE');
    expect(summarizeBuild(state.stamps)).toEqual(['DRAW MISSES STORE CASH']);
  });

  it('generates deterministic five-role Shops with an explicit duplicate upgrade', () => {
    const owned = [{ id: 'HOME_INK', level: 1 }] as const;
    const first = generateStampOffers('SHOP-ROLES-V3', 2, 0, owned, 'SEASON');
    expect(generateStampOffers('SHOP-ROLES-V3', 2, 0, owned, 'SEASON')).toEqual(first);
    expect(first).toHaveLength(5);
    expect(new Set(first.map((offer) => offer.stampId)).size).toBe(5);
    expect(first.some((offer) => offer.kind === 'UPGRADE' && offer.stampId === 'HOME_INK')).toBe(true);
    expect(first.some((offer) => offer.kind === 'OUTSIDE')).toBe(true);
  });

  it('upgrades a duplicate in place and emits its exact level transition', () => {
    let state = createUniqueRun({ seed: 'UPGRADE-V3', mode: 'SEASON' });
    state.phase = 'PRINT_SHOP'; state.tickets = 20; state.startingTickets = 20; state.stamps = [{ id: 'HOME_INK', level: 1 }];
    state.shop = { offers: [{ offerId: 'upgrade', stampId: 'HOME_INK', price: 3, kind: 'UPGRADE' }], reroll: 0, selectedOfferId: null };
    const result = transitionUnique(state, { type: 'BUY_STAMP', offerId: 'upgrade' });
    expect(result.state.stamps).toEqual([{ id: 'HOME_INK', level: 2 }]);
    expect(result.events[0]?.message).toContain('UPGRADE LV1 → LV2');
    expect(STAMP_BY_ID.get('HOME_INK')?.name).toBe('Home Bias');
  });

  it('serializes live stores, charges and telemetry in the run state', () => {
    let state = createUniqueRun({ seed: 'SERIAL-STAMPS-V3', mode: 'SEASON' });
    state.stamps = [{ id: 'DRAW_INK', level: 1 }];
    state = dispatch(state, { type: 'CHOOSE_FIXTURE', fixtureId: state.fixtureOffers[0]! });
    expect(JSON.parse(JSON.stringify(state.stampRuntime))).toEqual(state.stampRuntime);
    expect(state.stampRuntime.telemetry.DRAW_INK).toEqual({ triggers: 0, cash: 0, storesConsumed: 0 });
  });
});
