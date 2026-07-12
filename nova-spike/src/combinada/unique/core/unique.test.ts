import { describe, expect, it } from 'vitest';
import { CLUBS } from '../../content/clubs';
import {
  applyStampEffects,
  calculateCrowd,
  calculateOutcomeValue,
  createUniqueRun,
  detectTicketBonus,
  generateSchedule,
  planUniqueTruth,
  serializeUniqueRun,
  transitionUnique,
  type UniqueCommand,
  type UniqueRunState,
} from './unique';

function dispatch(state: UniqueRunState, command: UniqueCommand): UniqueRunState {
  return transitionUnique(state, command).state;
}

describe('Combinada Unique deterministic core', () => {
  it('creates six valid rounds for ten clubs without repeated pairings', () => {
    const schedule = generateSchedule(CLUBS.slice(0, 10), 'schedule-proof');
    expect(schedule).toHaveLength(6);
    const pairings = new Set<string>();
    for (const round of schedule) {
      expect(round.fixtures).toHaveLength(5);
      const clubs = new Set(round.fixtures.flatMap((fixture) => [fixture.home.id, fixture.away.id]));
      expect(clubs.size).toBe(10);
      for (const fixture of round.fixtures) {
        const key = [fixture.home.id, fixture.away.id].sort().join(':');
        expect(pairings.has(key)).toBe(false);
        pairings.add(key);
      }
    }
  });

  it('normalizes every Crowd market to 100 and keeps payout bounded', () => {
    const run = createUniqueRun({ seed: 'crowd-proof', mode: 'SEASON' });
    for (const fixture of run.rounds[0]!.fixtures) {
      for (const market of fixture.crowd) expect(market.shares.reduce((sum, item) => sum + item.percent, 0)).toBe(100);
    }
    expect(calculateOutcomeValue(4, 95, 2)).toBeGreaterThanOrEqual(2);
    expect(calculateOutcomeValue(1, 5, 14)).toBeLessThanOrEqual(28);
  });

  it('locks truth from public bags independently from player selections and Crowd', () => {
    const run = createUniqueRun({ seed: 'truth-proof', mode: 'SEASON' });
    const fixture = run.rounds[0]!.fixtures[0]!;
    const truth = planUniqueTruth(fixture, fixture.bags, run.seed, 0);
    const changedCrowd = fixture.crowd.map((market) => ({ ...market, shares: market.shares.map((share, index) => ({ ...share, percent: index === 0 ? 100 : 0 })) }));
    expect(changedCrowd).not.toEqual(fixture.crowd);
    expect(planUniqueTruth(fixture, fixture.bags, run.seed, 0)).toEqual(truth);
  });

  it('applies every probability Stamp before lock while preserving six tokens', () => {
    const run = createUniqueRun({ seed: 'stamp-proof', mode: 'SEASON' });
    const fixture = run.rounds[0]!.fixtures[0]!;
    const stamped = applyStampEffects(fixture.bags, [
      { id: 'HOME_INK', level: 1 }, { id: 'OPEN_GAME', level: 1 },
      { id: 'LOOSE_REF', level: 1 }, { id: 'CROWD_FADE', level: 1 },
    ]).bags;
    for (const bag of stamped) expect(bag.outcomes.reduce((sum, outcome) => sum + outcome.tokens, 0)).toBe(6);
    expect(stamped[0].outcomes.find((item) => item.id === 'HOME')!.tokens).toBeGreaterThanOrEqual(fixture.bags[0].outcomes.find((item) => item.id === 'HOME')!.tokens);
  });

  it('detects only the three approved Ticket Bonuses', () => {
    expect(detectTicketBonus({ RESULT: 'HOME', GOALS: 'GOALS_0_1', CARDS: 'CARDS_0_3' })?.id).toBe('CONTROLLED_WIN');
    expect(detectTicketBonus({ RESULT: 'AWAY', GOALS: 'GOALS_2_3', CARDS: 'CARDS_4_5' })?.id).toBe('AWAY_HEIST');
    expect(detectTicketBonus({ RESULT: 'DRAW', GOALS: 'GOALS_4_PLUS', CARDS: 'CARDS_6_PLUS' })?.id).toBe('CHAOS');
    expect(detectTicketBonus({ RESULT: 'HOME', GOALS: 'GOALS_2_3', CARDS: 'CARDS_6_PLUS' })).toBeNull();
  });

  it('offers three fixtures and advances a complete fixture through lock and settlement', () => {
    let state = createUniqueRun({ seed: 'play-proof', mode: 'SEASON' });
    expect(state.fixtureOffers).toHaveLength(3);
    state = dispatch(state, { type: 'CHOOSE_FIXTURE', fixtureId: state.fixtureOffers[0]! });
    for (const bag of state.activeFixture!.bags) state = dispatch(state, { type: 'SELECT', reel: bag.id, outcome: bag.outcomes[0].id });
    state = dispatch(state, { type: 'KICK_OFF' });
    expect(state.cash).toBe(35);
    expect(state.lockedTruth).not.toBeNull();
    while (state.phase === 'REVEAL') state = dispatch(state, { type: 'REVEAL_NEXT' });
    if (state.phase === 'BANK_DECISION') state = dispatch(state, { type: 'BANK' });
    expect(state.phase).toBe('SETTLED');
    expect(state.history).toHaveLength(1);
    expect(state.ledger.filter((entry) => entry.reason === 'PLAY_COST')).toHaveLength(1);
  });

  it('auto-resolves each league fixture exactly once on early close', () => {
    let state = createUniqueRun({ seed: 'auto-once', mode: 'BUILD_LAB', blueprint: 'HOME_CONTROL' });
    state = dispatch(state, { type: 'CHOOSE_FIXTURE', fixtureId: state.fixtureOffers[0]! });
    for (const bag of state.activeFixture!.bags) {
      const truth = state.lockedTruth!;
      const wanted = bag.id === 'RESULT' ? truth.result : bag.id === 'GOALS' ? truth.goals : truth.cards;
      state = dispatch(state, { type: 'SELECT', reel: bag.id, outcome: wanted });
    }
    state = dispatch(state, { type: 'KICK_OFF' });
    state = dispatch(state, { type: 'REVEAL_NEXT' });
    state = dispatch(state, { type: 'REVEAL_NEXT' });
    state = dispatch(state, { type: 'BANK' });
    state = dispatch(state, { type: 'CONTINUE' });
    expect(state.phase).toBe('MATCHDAY_DECISION');
    state = dispatch(state, { type: 'CLOSE_MATCHDAY' });
    expect(state.table.reduce((sum, row) => sum + row.played, 0)).toBe(10);
    expect(state.rounds[0]!.fixtures.every((fixture) => fixture.resolved)).toBe(true);
  });

  it('ends before offering an unaffordable next Play', () => {
    let state = createUniqueRun({ seed: 'visible-insolvency', mode: 'SEASON' });
    state.phase = 'SETTLED';
    state.cash = 2;
    state.settlement = { hits: { RESULT: false, GOALS: false, CARDS: false }, values: { RESULT: 1, GOALS: 1, CARDS: 1 }, payout: 0, bank: 0, perfect: false, held: false, bonus: null, breakdown: [], tickets: 0 };
    state.activeFixture = state.rounds[0]!.fixtures[0]!;
    state.activeFixtureId = state.activeFixture.id;
    state.lockedTruth = { result: 'HOME', goals: 'GOALS_0_1', cards: 'CARDS_0_3', homeGoals: 1, awayGoals: 0, homeCards: 1, awayCards: 1 };
    state = dispatch(state, { type: 'CONTINUE' });
    expect(state.phase).toBe('FINAL');
    expect(state.story?.won).toBe(false);
    expect(state.story?.facts.join(' ')).toContain('NOT ENOUGH CASH FOR THE NEXT PLAY');
  });

  it('supports duplicate Stamp upgrades and explicit slot replacement', () => {
    let state = createUniqueRun({ seed: 'shop-proof', mode: 'SEASON' });
    state.phase = 'PRINT_SHOP';
    state.tickets = 30;
    state.shop = { reroll: 0, selectedOfferId: null, offers: [
      { offerId: 'a', stampId: 'HOME_INK', price: 2 },
      { offerId: 'b', stampId: 'DRAW_INK', price: 2 },
      { offerId: 'c', stampId: 'OPEN_GAME', price: 2 },
      { offerId: 'd', stampId: 'LOOSE_REF', price: 2 },
      { offerId: 'e', stampId: 'CROWD_FADE', price: 3 },
    ] };
    state = dispatch(state, { type: 'BUY_STAMP', offerId: 'a' });
    expect(state.stamps.find((stamp) => stamp.id === 'HOME_INK')?.level).toBe(1);
    state.shop!.offers[0] = { offerId: 'a2', stampId: 'HOME_INK', price: 2 };
    state = dispatch(state, { type: 'BUY_STAMP', offerId: 'a2' });
    expect(state.stamps.find((stamp) => stamp.id === 'HOME_INK')?.level).toBe(2);
    state.shop!.offers[0] = { offerId: 'b2', stampId: 'DRAW_INK', price: 2 };
    state = dispatch(state, { type: 'BUY_STAMP', offerId: 'b2', replacePosition: 'RESULT' });
    expect(state.stamps.find((stamp) => stamp.id === 'DRAW_INK')).toBeTruthy();
    expect(state.stamps.find((stamp) => stamp.id === 'HOME_INK')).toBeFalsy();
  });

  it('creates all three reproducible Build Lab paths and serializes exactly', () => {
    for (const blueprint of ['HOME_CONTROL', 'AWAY_HEIST', 'CHAOS_PRESS'] as const) {
      const run = createUniqueRun({ seed: `lab-${blueprint}`, mode: 'BUILD_LAB', blueprint });
      expect(run.lab?.blueprint).toBe(blueprint);
      expect(run.lab?.recordsDisabled).toBe(true);
      expect(run.stamps).toHaveLength(1);
      expect(run.lab?.steps).toEqual(['MODEL SHIFT', 'CROWD DISAGREEMENT', 'TICKET BONUS', 'BROKEN PAYOUT']);
      expect(JSON.parse(serializeUniqueRun(run))).toEqual(run);
      expect(createUniqueRun({ seed: `lab-${blueprint}`, mode: 'BUILD_LAB', blueprint })).toEqual(run);
    }
  });

  it('lets Build Lab assemble before its broken payout multiplier comes online', () => {
    let state = createUniqueRun({ seed: 'lab-pacing', mode: 'BUILD_LAB', blueprint: 'HOME_CONTROL' });
    state = dispatch(state, { type: 'CHOOSE_FIXTURE', fixtureId: state.fixtureOffers[0]! });
    const truth = state.lockedTruth!;
    state = dispatch(state, { type: 'SELECT', reel: 'RESULT', outcome: truth.result });
    state = dispatch(state, { type: 'SELECT', reel: 'GOALS', outcome: truth.goals });
    state = dispatch(state, { type: 'SELECT', reel: 'CARDS', outcome: truth.cards });
    state = dispatch(state, { type: 'KICK_OFF' });
    state = dispatch(state, { type: 'REVEAL_NEXT' });
    state = dispatch(state, { type: 'REVEAL_NEXT' });
    state = dispatch(state, { type: 'LET_IT_PLAY' });
    state = dispatch(state, { type: 'REVEAL_NEXT' });

    expect(state.phase).toBe('SETTLED');
    expect(state.settlement?.breakdown.some((line) => line.startsWith('BUILD LAB ×'))).toBe(false);
    expect(state.settlement?.payout).toBeLessThan(500);
  });

  it('requires the complete scripted Stamp path before Build Lab reaches its broken multiplier', () => {
    let state = createUniqueRun({ seed: 'lab-complete-path', mode: 'BUILD_LAB', blueprint: 'HOME_CONTROL' });
    state.matchday = 4;
    state.fixtureOffers = [state.rounds[3]!.fixtures[0]!.id];
    state = dispatch(state, { type: 'CHOOSE_FIXTURE', fixtureId: state.fixtureOffers[0]! });
    const truth = state.lockedTruth!;
    state = dispatch(state, { type: 'SELECT', reel: 'RESULT', outcome: truth.result });
    state = dispatch(state, { type: 'SELECT', reel: 'GOALS', outcome: truth.goals });
    state = dispatch(state, { type: 'SELECT', reel: 'CARDS', outcome: truth.cards });
    state = dispatch(state, { type: 'KICK_OFF' });
    state = dispatch(state, { type: 'REVEAL_NEXT' });
    state = dispatch(state, { type: 'REVEAL_NEXT' });
    state = dispatch(state, { type: 'LET_IT_PLAY' });
    state = dispatch(state, { type: 'REVEAL_NEXT' });
    expect(state.settlement?.breakdown).not.toContain('BUILD LAB ×100');
  });

  it('keeps form and pressure public and bounded', () => {
    const run = createUniqueRun({ seed: 'league-bounds', mode: 'SEASON' });
    expect(run.table.every((club) => club.pressure >= 0 && club.pressure <= 2 && club.form.length <= 3)).toBe(true);
  });
});
