import { describe, expect, it } from 'vitest';
import { calculateSettlement } from './payout';
import { generateShop, shopRerollCost } from './shop';
import { createRun, transition, type RunState } from './run';

const send = (state: RunState, command: Parameters<typeof transition>[1]): RunState => transition(state, command).state;

describe('Clover-style economy', () => {
  it('uses the escalating Matchday-local reroll curve', () => {
    expect([0, 1, 2, 3, 8].map(shopRerollCost)).toEqual([3, 5, 8, 12, 12]);
  });

  it('locks Reserve, preserves next Play Cash and records interest exactly', () => {
    let state = createRun({ mode: 'RANDOM', seed: 'reserve-ledger' });
    state = send(state, { type: 'DEPOSIT_RESERVE', amount: 20 });
    expect(state.cash).toBe(20);
    expect(state.reserve).toBe(20);
    expect(state.ledger.slice(-2).map((entry) => [entry.currency, entry.amount])).toEqual([['CASH', -20], ['RESERVE', 20]]);
    expect(send(state, { type: 'DEPOSIT_RESERVE', amount: 17 })).toEqual(state);
    state.phase = 'TARGET';
    state.target = 30;
    state = send(state, { type: 'PAY_TARGET' });
    expect(state.reserve).toBe(0);
    expect(state.cash).toBe(12);
    expect(state.ledger.some((entry) => entry.reason === 'RESERVE_INTEREST' && entry.amount === 2)).toBe(true);
  });

  it('offers Close or Keep and awards only unused normal Plays', () => {
    let state = createRun({ mode: 'SAFE', seed: 'early-close', blueprint: 'DRAW_ENGINE' });
    state.phase = 'MATCHDAY_DECISION';
    state.play = 1;
    const beforeTickets = state.tickets;
    state = send(state, { type: 'CLOSE_MATCHDAY' });
    expect(state.phase).toBe('SHOP');
    expect(state.tickets - beforeTickets).toBeGreaterThanOrEqual(2);
    expect(state.ledger.find((entry) => entry.reason === 'UNUSED_PLAY_BONUS')?.amount).toBe(2);
  });

  it('moves a visible Second Wind token without changing truth after lock', () => {
    let state = createRun({ mode: 'RANDOM', seed: 'second-wind' });
    state.momentum = 3;
    const bag = state.fixture!.bags[0];
    const selected = [...bag.outcomes].sort((a, b) => a.tokens - b.tokens)[0]!;
    state = send(state, { type: 'SELECT', reel: 'RESULT', outcome: selected.id });
    const before = state.fixture!.bags[0].outcomes.find((outcome) => outcome.id === selected.id)!.tokens;
    state = send(state, { type: 'USE_SECOND_WIND', reel: 'RESULT' });
    expect(state.fixture!.bags[0].outcomes.find((outcome) => outcome.id === selected.id)!.tokens).toBe(before + 1);
    expect(state.fixture!.bags[0].outcomes.reduce((sum, outcome) => sum + outcome.tokens, 0)).toBe(6);
    expect(state.momentum).toBe(0);
    expect(state.recentTriggers.at(-1)?.name).toBe('Second Wind');
  });

  it('applies market, line and global multipliers in explicit order', () => {
    const settlement = calculateSettlement({
      hits: { RESULT: true, GOALS: true, CARDS: true },
      values: { RESULT: 2, GOALS: 4, CARDS: 8 },
      marketMultipliers: { RESULT: 2, GOALS: 1, CARDS: 3 },
      decision: 'HOLD',
      parlayLineMultiplierBps: 25_000,
      globalParlayMultiplierBps: 12_500,
    });
    expect(settlement.values).toEqual({ RESULT: 4, GOALS: 4, CARDS: 24 });
    expect(settlement.payout).toBe(300);
    expect(settlement.layers).toMatchObject({ hitValueSum: 32, basePerfectMultiplier: 3, parlayLineMultiplierBps: 25_000, globalParlayMultiplierBps: 12_500 });
    expect(calculateSettlement({
      hits: { RESULT: true, GOALS: true, CARDS: false }, values: { RESULT: 2, GOALS: 4, CARDS: 8 },
      marketMultipliers: { RESULT: 2, GOALS: 1, CARDS: 3 }, decision: 'BANK', bankOffer: 8,
      parlayLineMultiplierBps: 50_000, globalParlayMultiplierBps: 20_000,
    }).payout).toBe(8);
  });

  it('protects the next target and mandatory pulls from a Shop reroll', () => {
    let state = createRun({ mode: 'RANDOM', seed: 'protected-shop-cash' });
    state.phase = 'SHOP'; state.cash = 25; state.nextTarget = 10;
    state.shop = generateShop({ seed: state.seed, matchday: 1, reroll: 0, noRareShops: 0, owned: [], rackCapacity: 3 });
    const before = structuredClone(state);
    state = send(state, { type: 'REROLL_SHOP' });
    expect(state).toEqual(before);
  });
});
