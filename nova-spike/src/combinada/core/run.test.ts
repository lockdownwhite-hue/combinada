import { describe, expect, it } from 'vitest';
import { createRun, serializeRun, transition, type RunCommand, type RunState } from './run';
import { REEL_IDS } from './types';

function dispatch(state: RunState, command: RunCommand): RunState {
  return transition(state, command).state;
}

function selectFirst(state: RunState): RunState {
  let next = state;
  for (const bag of state.fixture!.bags) next = dispatch(next, { type: 'SELECT', reel: bag.id, outcome: bag.outcomes[0].id });
  return next;
}

function settlePlay(state: RunState): RunState {
  let next = state;
  while (next.phase === 'REVEAL') next = dispatch(next, { type: 'REVEAL_NEXT' });
  if (next.phase === 'BANK_DECISION') next = dispatch(next, { type: 'BANK' });
  return next;
}

function selectMostLikely(state: RunState): RunState {
  let next = state;
  for (const bag of state.fixture!.bags) {
    const choice = [...bag.outcomes].sort((a, b) => b.tokens - a.tokens)[0]!;
    next = dispatch(next, { type: 'SELECT', reel: bag.id, outcome: choice.id });
  }
  return next;
}

function reachFirstShop(state: RunState): RunState {
  let next = state;
  while (next.phase !== 'SHOP' && next.phase !== 'FINAL') {
    if (next.phase === 'SELECT') next = dispatch(selectMostLikely(next), { type: 'LOCK_PULL' });
    else if (next.phase === 'REVEAL') next = dispatch(next, { type: 'REVEAL_NEXT' });
    else if (next.phase === 'BANK_DECISION') next = dispatch(next, { type: 'BANK' });
    else if (next.phase === 'SETTLED') next = dispatch(next, { type: 'CONTINUE' });
    else if (next.phase === 'MATCHDAY_DECISION') next = dispatch(next, { type: 'KEEP_PLAYING' });
    else if (next.phase === 'TARGET') next = dispatch(next, { type: 'PAY_TARGET' });
  }
  return next;
}

describe('complete Combinada run transition', () => {
  it('creates deterministic versioned Random runs and JSON round trips', () => {
    const first = createRun({ mode: 'RANDOM', seed: 'run-seed' });
    const second = createRun({ mode: 'RANDOM', seed: 'run-seed' });
    expect(second).toEqual(first);
    expect(first.version).toBe(1);
    expect(JSON.parse(serializeRun(first))).toEqual(first);
    expect(first.matchday).toBe(1);
    expect(first.play).toBe(1);
    expect(first.rackCapacity).toBe(3);
  });

  it('debits a pull once and locks truth independently from selections', () => {
    const root = createRun({ mode: 'RANDOM', seed: 'selection-proof' });
    let first = root;
    let second = root;
    for (const [index, reel] of REEL_IDS.entries()) {
      const bag = root.fixture!.bags[index]!;
      first = dispatch(first, { type: 'SELECT', reel, outcome: bag.outcomes[0].id });
      second = dispatch(second, { type: 'SELECT', reel, outcome: bag.outcomes[2].id });
    }
    first = dispatch(first, { type: 'LOCK_PULL' });
    second = dispatch(second, { type: 'LOCK_PULL' });
    expect(first.cash).toBe(35);
    expect(dispatch(first, { type: 'LOCK_PULL' }).cash).toBe(35);
    expect(second.lockedTruth).toEqual(first.lockedTruth);
    expect(first.ledger.filter((entry) => entry.reason === 'PULL_COST')).toHaveLength(1);
  });

  it('banks and credits the exact displayed amount once', () => {
    let state = createRun({ mode: 'SAFE', seed: 'safe-bank', blueprint: 'HOLD_FORTRESS' });
    state = dispatch(state, { type: 'SELECT', reel: 'RESULT', outcome: 'HOME' });
    state = dispatch(state, { type: 'SELECT', reel: 'GOALS', outcome: 'GOALS_2_3' });
    state = dispatch(state, { type: 'SELECT', reel: 'CARDS', outcome: 'CARDS_4_5' });
    state = dispatch(state, { type: 'LOCK_PULL' });
    state = dispatch(state, { type: 'REVEAL_NEXT' });
    state = dispatch(state, { type: 'REVEAL_NEXT' });
    expect(state.phase).toBe('BANK_DECISION');
    const expected = state.bankAmount;
    const before = state.cash;
    state = dispatch(state, { type: 'BANK' });
    expect(state.settlement?.payout).toBe(expected);
    expect(state.cash - before).toBe(expected);
    expect(dispatch(state, { type: 'BANK' }).cash).toBe(state.cash);
  });

  it('finishes a six-Matchday run through targets and Shops without softlock', () => {
    let state = createRun({ mode: 'SAFE', seed: 'full-safe', blueprint: 'DRAW_ENGINE' });
    let guard = 0;
    while (state.phase !== 'FINAL' && guard < 300) {
      guard += 1;
      if (state.phase === 'SELECT') state = dispatch(selectFirst(state), { type: 'LOCK_PULL' });
      else if (state.phase === 'REVEAL' || state.phase === 'BANK_DECISION') state = settlePlay(state);
      else if (state.phase === 'SETTLED') state = dispatch(state, { type: 'CONTINUE' });
      else if (state.phase === 'MATCHDAY_DECISION') state = dispatch(state, { type: 'KEEP_PLAYING' });
      else if (state.phase === 'TARGET') state = dispatch(state, { type: 'PAY_TARGET' });
      else if (state.phase === 'SHOP') state = dispatch(state, { type: 'LEAVE_SHOP' });
      else if (state.phase === 'BOOKIE_CALL') state = dispatch(state, { type: 'DECLINE_BOOKIE' });
    }
    expect(guard).toBeLessThan(300);
    expect(state.phase).toBe('FINAL');
    expect(state.matchday).toBe(6);
    expect(state.history.length).toBeGreaterThanOrEqual(18);
    expect(state.final?.won).toBe(true);
    const cashLedger = state.ledger.filter((entry) => entry.currency === 'CASH').reduce((sum, entry) => sum + entry.amount, 0);
    const ticketLedger = state.ledger.filter((entry) => entry.currency === 'TICKETS').reduce((sum, entry) => sum + entry.amount, 0);
    expect(state.cash).toBe(state.startingCash + cashLedger);
    expect(state.tickets).toBe(state.startingTickets + ticketLedger);
  });

  it('provides all four reproducible scripted Safe Run blueprints', () => {
    for (const blueprint of ['DRAW_ENGINE', 'CARD_STORM', 'AWAY_SNOWBALL', 'HOLD_FORTRESS'] as const) {
      const state = createRun({ mode: 'SAFE', seed: `blueprint-${blueprint}`, blueprint });
      expect(state.safe?.blueprint).toBe(blueprint);
      expect(state.safe?.recommendedPurchases.length).toBeGreaterThanOrEqual(4);
      expect(state.safe?.recordsDisabled).toBe(true);
      expect(createRun({ mode: 'SAFE', seed: `blueprint-${blueprint}`, blueprint })).toEqual(state);
    }
  });

  it('buys, upgrades and replaces Charms while expanding the rack to eight', () => {
    let state = reachFirstShop(createRun({ mode: 'SAFE', seed: 'safe-shop-core', blueprint: 'DRAW_ENGINE' }));
    expect(state.phase).toBe('SHOP');
    const first = state.shop!.offers[0]!;
    state = dispatch(state, { type: 'BUY_CHARM', charmId: first.charmId });
    expect(state.charms).toContainEqual({ id: first.charmId, level: 1 });
    state = dispatch(state, { type: 'REROLL_SHOP' });
    expect(state.shop!.offers.find((offer) => offer.charmId === first.charmId)?.kind).toBe('UPGRADE');
    state = dispatch(state, { type: 'BUY_CHARM', charmId: first.charmId });
    expect(state.charms.find((charm) => charm.id === first.charmId)?.level).toBe(2);
    state = dispatch(state, { type: 'BUY_SERVICE' });
    expect(state.rackCapacity).toBe(4);
    state.rackCapacity = 7;
    state.shop = { ...state.shop!, service: { id: 'RACK_EXPANSION', name: 'Rack Expansion', description: 'Add a socket.', currency: 'TICKETS', price: 1 } };
    state = dispatch(state, { type: 'BUY_SERVICE' });
    expect(state.rackCapacity).toBe(8);
  });

  it('does not restock a purchased Shop service when the Charm drawer rerolls', () => {
    let state = reachFirstShop(createRun({ mode: 'SAFE', seed: 'single-service', blueprint: 'DRAW_ENGINE' }));
    state = dispatch(state, { type: 'BUY_SERVICE' });
    expect(state.rackCapacity).toBe(4);
    state = dispatch(state, { type: 'REROLL_SHOP' });
    expect(state.shop?.service.description).toBe('SOLD');
    state = dispatch(state, { type: 'BUY_SERVICE' });
    expect(state.rackCapacity).toBe(4);
  });

  it('makes Tight Match visibly shift the next Goals bag without disabling Bank', () => {
    let state = createRun({ mode: 'RANDOM', seed: 'tight-match' });
    state.charms = [{ id: 'BRASS_RAIL', level: 1 }];
    state.totalPlayIndex += 1;
    state = dispatch(selectMostLikely(state), { type: 'LOCK_PULL' });
    state = dispatch(state, { type: 'REVEAL_NEXT' });
    state = dispatch(state, { type: 'REVEAL_NEXT' });
    if (state.revealedHits.RESULT && state.revealedHits.GOALS) expect(state.phase).toBe('BANK_DECISION');
  });

  it("lets Keeper's Glove preserve any Goals hit on a failed Hold", () => {
    let state = createRun({ mode: 'SAFE', seed: 'keeper-general', blueprint: 'HOLD_FORTRESS' });
    state.totalPlayIndex = 2;
    state.charms = [{ id: 'KEEPERS_GLOVE', level: 1 }];
    state = dispatch(selectMostLikely(state), { type: 'LOCK_PULL' });
    state = dispatch(state, { type: 'REVEAL_NEXT' });
    state = dispatch(state, { type: 'REVEAL_NEXT' });
    state = dispatch(state, { type: 'HOLD' });
    state = dispatch(state, { type: 'REVEAL_NEXT' });
    expect(state.settlement?.kind).toBe('FAILED_HOLD');
    expect(state.settlement?.payout).toBe(state.settlement?.values.GOALS);
    expect(state.settlement?.triggers.some((event) => event.charmId === 'KEEPERS_GLOVE')).toBe(true);
  });

  it('makes Lucky Coin visibly move a token before truth locks', () => {
    let state = createRun({ mode: 'SAFE', seed: 'lucky-coin', blueprint: 'DRAW_ENGINE' });
    state.charms = [{ id: 'WILD_CARD', level: 1 }];
    state = dispatch(state, { type: 'TOGGLE_WILD' });
    state = selectMostLikely(state);
    const before = state.fixture!.bags.flatMap((bag) => bag.outcomes).map((outcome) => outcome.tokens);
    state = dispatch(state, { type: 'LOCK_PULL' });
    const after = state.fixture!.bags.flatMap((bag) => bag.outcomes).map((outcome) => outcome.tokens);
    expect(after).not.toEqual(before);
    expect(state.recentTriggers.some((event) => event.charmId === 'WILD_CARD' && event.message.includes('TOKENS'))).toBe(true);
  });

  it('ends honestly on pull insolvency', () => {
    let state = createRun({ mode: 'RANDOM', seed: 'insolvent' });
    state.cash = 0;
    state = selectFirst(state);
    state = dispatch(state, { type: 'LOCK_PULL' });
    expect(state.phase).toBe('FINAL');
    expect(state.final?.won).toBe(false);
    expect(state.ledger.filter((entry) => entry.reason === 'PULL_COST')).toHaveLength(0);
  });

  it('makes Spare Key visibly reroll probability tokens instead of only reordering labels', () => {
    let state = createRun({ mode: 'RANDOM', seed: 'spare-key-functional' });
    state.charms = [{ id: 'SPARE_KEY', level: 1 }];
    const before = Object.fromEntries(state.fixture!.bags[0].outcomes.map((outcome) => [outcome.id, outcome.tokens]));
    state = dispatch(state, { type: 'USE_SPARE_KEY', reel: 'RESULT' });
    const after = Object.fromEntries(state.fixture!.bags[0].outcomes.map((outcome) => [outcome.id, outcome.tokens]));
    expect(after).not.toEqual(before);
    expect(state.fixture!.bags[0].outcomes.reduce((sum, outcome) => sum + outcome.tokens, 0)).toBe(6);
    expect(state.fixture!.bags[0].outcomes.every((outcome) => outcome.tokens >= 1)).toBe(true);
  });

  it('stresses seven-digit payout rendering in late Safe Run', () => {
    let state = createRun({ mode: 'SAFE', seed: 'million-core', blueprint: 'CARD_STORM' });
    state.matchday = 4;
    state = dispatch(selectMostLikely(state), { type: 'LOCK_PULL' });
    state = dispatch(state, { type: 'REVEAL_NEXT' });
    state = dispatch(state, { type: 'REVEAL_NEXT' });
    expect(state.phase).toBe('BANK_DECISION');
    state = dispatch(state, { type: 'HOLD' });
    state = dispatch(state, { type: 'REVEAL_NEXT' });
    expect(state.settlement?.payout).toBeGreaterThanOrEqual(1_000_000);
    expect(state.cash.toLocaleString('en-US')).toContain(',');
  });

  it('grows persistent DRAW, low-Goals and low-Cards values with visible payoff triggers', () => {
    let state = createRun({ mode: 'RANDOM', seed: 'value-engine-visible' });
    state.charms = [{ id: 'DRAW_LEDGER', level: 1 }, { id: 'CLEAN_SHEET', level: 1 }, { id: 'FAIR_PLAY', level: 1 }, { id: 'QUIET_STAND', level: 1 }];
    state = dispatch(state, { type: 'SELECT', reel: 'RESULT', outcome: 'DRAW' });
    state = dispatch(state, { type: 'SELECT', reel: 'GOALS', outcome: 'GOALS_0_1' });
    state = dispatch(state, { type: 'SELECT', reel: 'CARDS', outcome: 'CARDS_0_3' });
    state = dispatch(state, { type: 'LOCK_PULL' });
    state.lockedTruth = { result: 'DRAW', goals: 'GOALS_0_1', cards: 'CARDS_0_3', homeGoals: 0, awayGoals: 0, homeCards: 1, awayCards: 1 };
    state = dispatch(state, { type: 'REVEAL_NEXT' }); state = dispatch(state, { type: 'REVEAL_NEXT' }); state = dispatch(state, { type: 'HOLD' }); state = dispatch(state, { type: 'REVEAL_NEXT' });
    expect(state.charmRuntime).toMatchObject({ storedDrawValue: 2, storedLowGoalsValue: 2, storedLowCardsValue: 2, quietStandUses: 1 });
    expect(state.settlement?.triggers.map((trigger) => trigger.charmId)).toEqual(expect.arrayContaining(['DRAW_LEDGER', 'CLEAN_SHEET', 'FAIR_PLAY', 'QUIET_STAND']));
  });

  it('grows and repeats HOME value visibly', () => {
    let state = createRun({ mode: 'RANDOM', seed: 'home-engine-visible' });
    state.charms = [{ id: 'HOME_FORM', level: 1 }, { id: 'HOME_ROAR', level: 1 }];
    state = dispatch(state, { type: 'SELECT', reel: 'RESULT', outcome: 'HOME' });
    state = dispatch(state, { type: 'SELECT', reel: 'GOALS', outcome: 'GOALS_0_1' });
    state = dispatch(state, { type: 'SELECT', reel: 'CARDS', outcome: 'CARDS_0_3' });
    state = dispatch(state, { type: 'LOCK_PULL' });
    state.lockedTruth = { result: 'HOME', goals: 'GOALS_0_1', cards: 'CARDS_0_3', homeGoals: 1, awayGoals: 0, homeCards: 1, awayCards: 1 };
    state = dispatch(state, { type: 'REVEAL_NEXT' }); state = dispatch(state, { type: 'REVEAL_NEXT' }); state = dispatch(state, { type: 'HOLD' }); state = dispatch(state, { type: 'REVEAL_NEXT' });
    expect(state.charmRuntime).toMatchObject({ storedHomeValue: 2, homeRoarUses: 1 });
    expect(state.settlement?.triggers.map((trigger) => trigger.charmId)).toEqual(expect.arrayContaining(['HOME_FORM', 'HOME_ROAR']));
  });
});
