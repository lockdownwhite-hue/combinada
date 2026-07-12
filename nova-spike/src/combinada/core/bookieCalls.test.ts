import { describe, expect, it } from 'vitest';
import { BOOKIE_CALLS, generateBookieOffer } from './bookieCalls';
import { createRun, transition } from './run';

describe('permanent Bookie Calls', () => {
  it('defines eight inspectable permanent mutations', () => {
    expect(BOOKIE_CALLS).toHaveLength(9);
    expect(new Set(BOOKIE_CALLS.map((call) => call.id)).size).toBe(9);
    expect(BOOKIE_CALLS.some((call) => call.id === 'RECHARGE')).toBe(true);
    expect(BOOKIE_CALLS.every((call) => call.benefit.length > 0 && call.downside.length > 0)).toBe(true);
  });

  it('uses an isolated deterministic stream', () => {
    expect(generateBookieOffer('same-seed', 2, 'RANDOM')).toEqual(generateBookieOffer('same-seed', 2, 'RANDOM'));
    const ids = new Set(Array.from({ length: 24 }, (_, index) => generateBookieOffer(`seed-${index}`, 2, 'RANDOM').definition.id));
    expect(ids.size).toBeGreaterThan(1);
  });

  it('applies every offer as a persistent, inspectable mutation', () => {
    for (const definition of BOOKIE_CALLS) {
      let state = createRun({ mode: 'SAFE', seed: `call-${definition.id}`, blueprint: 'DRAW_ENGINE' });
      state.phase = 'BOOKIE_CALL';
      state.bookieCall = { definition, market: definition.requiresMarket ? 'GOALS' : null };
      state = transition(state, { type: 'ACCEPT_BOOKIE', ...(definition.requiresMarket ? { market: 'GOALS' as const } : {}) }).state;
      expect(state.bookieHistory.at(-1)?.id).toBe(definition.id);
      expect(state.matchday).toBe(2);
    }
  });
});
