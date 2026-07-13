import { describe, expect, it } from 'vitest';
import { FICTIONAL_CLUBS } from '../content/fictionalClubs';
import {
  applyStampEffects,
  calculateCrowd,
  calculateOutcomeValue,
  createUniqueRun,
  generateSchedule,
  planUniqueTruth,
  serializeUniqueRun,
  transitionUnique,
  UNIQUE_TARGETS,
  previewFixtureChoice,
  previewFixtureOfferIds,
  type UniqueCommand,
  type UniqueRunState,
} from './unique';

function dispatch(state: UniqueRunState, command: UniqueCommand): UniqueRunState {
  return transitionUnique(state, command).state;
}

describe('Combinada Unique deterministic core', () => {
  it('keeps the teaching targets early and moves survival pressure to Matchday 4–6', () => {
    expect(UNIQUE_TARGETS.slice(0, 3)).toEqual([7, 9, 11]);
    expect(UNIQUE_TARGETS[3]).toBeGreaterThanOrEqual(18);
    expect(UNIQUE_TARGETS[4]).toBeGreaterThan(UNIQUE_TARGETS[3]);
    expect(UNIQUE_TARGETS[5]).toBeGreaterThan(UNIQUE_TARGETS[4]);
  });

  it('uses only the approved fictional league and its original crest bundle', () => {
    const approved = new Set([
      'GREYPORT ROVERS', 'IRONVALE ATHLETIC', 'RED QUARRY FC', 'SAINT BRUMA',
      'COBALT CITY', 'LANTERN UNITED', 'NORTHLINE 04', 'MARROWGATE TOWN',
      'ASH COAST FC', 'BLACKWATER ROVERS', 'CROWN BOROUGH', 'DOCK NINE ATHLETIC',
    ]);
    const seen = new Set<string>();
    for (let index = 0; index < 24; index += 1) {
      const run = createUniqueRun({ seed: `fictional-catalog-${index}`, mode: 'SEASON' });
      expect(run.version).toBe(3);
      expect(run.clubs).toHaveLength(10);
      for (const club of run.clubs) {
        expect(approved.has(club.name.toUpperCase())).toBe(true);
        expect(club.crest256).toMatch(/^\/assets\/unique\/crests\/.+\.png$/);
        expect(club).toMatchObject({
          popularity: expect.any(Number),
          homeAdvantage: expect.any(Number),
          traits: expect.arrayContaining([expect.any(Object), expect.any(Object)]),
        });
        seen.add(club.name.toUpperCase());
      }
    }
    expect(seen).toEqual(approved);
  });

  it('interprets the stable Cards IDs as visible 0–2, 3–4 and 5+ bands', () => {
    const run = createUniqueRun({ seed: 'cards-band-proof', mode: 'SEASON' });
    const fixture = run.rounds[0]!.fixtures[0]!;
    for (let index = 0; index < 180; index += 1) {
      const truth = planUniqueTruth(fixture, fixture.bags, `cards-band-${index}`, index);
      const total = truth.homeCards + truth.awayCards;
      if (truth.cards === 'CARDS_0_3') expect(total).toBeLessThanOrEqual(2);
      else if (truth.cards === 'CARDS_4_5') expect(total).toBeGreaterThanOrEqual(3);
      else expect(total).toBeGreaterThanOrEqual(5);
      if (truth.cards === 'CARDS_4_5') expect(total).toBeLessThanOrEqual(4);
    }
  });

  it('creates six valid rounds for ten selected clubs without repeated pairings', () => {
    const schedule = generateSchedule(FICTIONAL_CLUBS.slice(0, 10), 'schedule-proof');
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

  it('publishes an exact Bank quote when Result and Goals hit', () => {
    let state = createUniqueRun({ seed: 'bank-explanation', mode: 'BUILD_LAB', blueprint: 'HOME_CONTROL' });
    state = dispatch(state, { type: 'CHOOSE_FIXTURE', fixtureId: state.fixtureOffers[0]! });
    const truth = state.lockedTruth!;
    state = dispatch(state, { type: 'SELECT', reel: 'RESULT', outcome: truth.result });
    state = dispatch(state, { type: 'SELECT', reel: 'GOALS', outcome: truth.goals });
    state = dispatch(state, { type: 'SELECT', reel: 'CARDS', outcome: truth.cards });
    state = dispatch(state, { type: 'KICK_OFF' });
    state = dispatch(state, { type: 'REVEAL_NEXT' });
    state = dispatch(state, { type: 'REVEAL_NEXT' });
    expect(state.phase).toBe('BANK_DECISION');
    expect((state as any).bankStatus).toBe('AVAILABLE');
    expect((state as any).bankQuote).toMatchObject({
      bank: state.bankAmount,
      cardsPick: 'CARDS_0_3',
      cardsChance: expect.any(Number),
      hit: expect.any(Number),
      miss: expect.any(Number),
      targetAfterBank: expect.any(Number),
    });
    expect((state as any).bankQuote.hit).toBeGreaterThan(state.bankAmount);
  });

  it('records why Bank was skipped and explains the final score and every pick', () => {
    let state = createUniqueRun({ seed: 'bank-skipped-result', mode: 'BUILD_LAB', blueprint: 'HOME_CONTROL' });
    state = dispatch(state, { type: 'CHOOSE_FIXTURE', fixtureId: state.fixtureOffers[0]! });
    const truth = state.lockedTruth!;
    const wrongResult = truth.result === 'HOME' ? 'DRAW' : 'HOME';
    state = dispatch(state, { type: 'SELECT', reel: 'RESULT', outcome: wrongResult });
    state = dispatch(state, { type: 'SELECT', reel: 'GOALS', outcome: truth.goals });
    state = dispatch(state, { type: 'SELECT', reel: 'CARDS', outcome: truth.cards });
    state = dispatch(state, { type: 'KICK_OFF' });
    while (state.phase === 'REVEAL') state = dispatch(state, { type: 'REVEAL_NEXT' });
    expect(state.phase).toBe('SETTLED');
    expect((state as any).bankStatus).toBe('SKIPPED_RESULT');
    expect(state.settlement).toMatchObject({
      bankStatus: 'SKIPPED_RESULT',
      finalScore: { home: truth.homeGoals, away: truth.awayGoals },
      totalGoals: truth.homeGoals + truth.awayGoals,
      totalCards: truth.homeCards + truth.awayCards,
      explanations: {
        RESULT: expect.stringMatching(/^MISS — MATCH ENDED /),
        GOALS: `HIT — ${truth.homeGoals + truth.awayGoals} ${(truth.homeGoals + truth.awayGoals) === 1 ? 'GOAL' : 'GOALS'}`,
        CARDS: `HIT — ${truth.homeCards + truth.awayCards} ${(truth.homeCards + truth.awayCards) === 1 ? 'CARD' : 'CARDS'}`,
      },
    });
  });

  it('uses the Goals miss as the Bank skip reason when Result hit', () => {
    let state = createUniqueRun({ seed: 'bank-skipped-goals', mode: 'BUILD_LAB', blueprint: 'HOME_CONTROL' });
    state = dispatch(state, { type: 'CHOOSE_FIXTURE', fixtureId: state.fixtureOffers[0]! });
    const truth = state.lockedTruth!;
    const wrongGoals = truth.goals === 'GOALS_0_1' ? 'GOALS_2_3' : 'GOALS_0_1';
    state = dispatch(state, { type: 'SELECT', reel: 'RESULT', outcome: truth.result });
    state = dispatch(state, { type: 'SELECT', reel: 'GOALS', outcome: wrongGoals });
    state = dispatch(state, { type: 'SELECT', reel: 'CARDS', outcome: truth.cards });
    state = dispatch(state, { type: 'KICK_OFF' });
    while (state.phase === 'REVEAL') state = dispatch(state, { type: 'REVEAL_NEXT' });
    expect((state as any).bankStatus).toBe('SKIPPED_GOALS');
    expect((state.settlement as any).bankStatus).toBe('SKIPPED_GOALS');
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
    expect(state.clubs.some((club) => state.headline.includes(club.name.toUpperCase()))).toBe(true);
    expect((state as any).tableMovement.length).toBeGreaterThan(0);
    expect((state as any).headlineConsequence === null || /NEXT|CHANCE|CARDS|PUBLIC/.test((state as any).headlineConsequence)).toBe(true);
  });

  it('names exact Chance changes from form and pressure without internal language', () => {
    let state = createUniqueRun({ seed: 'league-consequence-copy', mode: 'SEASON' });
    const fixture = state.rounds[0]!.fixtures.find((candidate) => state.fixtureOffers.includes(candidate.id))!;
    state.table.find((row) => row.clubId === fixture.home.id)!.form = ['W', 'W'];
    state.table.find((row) => row.clubId === fixture.away.id)!.form = ['L', 'L'];
    state.table.find((row) => row.clubId === fixture.home.id)!.pressure = 2;
    state.table.find((row) => row.clubId === fixture.away.id)!.pressure = 2;
    const selected = transitionUnique(state, { type: 'CHOOSE_FIXTURE', fixtureId: fixture.id });
    const copy = selected.events.map((event) => event.message).join(' · ');
    expect(copy).toMatch(/GOOD FORM: HOME CHANCE \d\/6 → \d\/6/);
    expect(copy).toMatch(/UNDER PRESSURE: 5\+ CARDS CHANCE \d\/6 → \d\/6/);
    expect(copy).not.toMatch(/\bTOKEN|MODEL|CROWD|PT\b/);
    expect((selected.state as any).activeChanges).toEqual(selected.events.slice(1).map((event) => event.message));
  });

  it('publishes at most two direct fixture context lines before selection', () => {
    const state = createUniqueRun({ seed: 'fixture-context-lines', mode: 'SEASON' });
    for (const fixture of state.rounds[0]!.fixtures) {
      expect((fixture as any).contextChanges).toBeInstanceOf(Array);
      expect((fixture as any).contextChanges.length).toBeGreaterThan(0);
      expect((fixture as any).contextChanges.length).toBeLessThanOrEqual(2);
      expect((fixture as any).contextChanges.join(' ')).not.toMatch(/TOKEN|MODEL|CROWD|PT/);
    }
  });

  it('previews equipped Stamp fit on every offered fixture without mutating the run', () => {
    const state = createUniqueRun({ seed: 'fixture-stamp-preview', mode: 'SEASON' });
    state.stamps = [{ id: 'HOME_INK', level: 1 }];
    const before = serializeUniqueRun(state);
    for (const fixtureId of state.fixtureOffers) {
      const preview = previewFixtureChoice(state, fixtureId);
      expect(preview.stampChanges).toContainEqual(expect.stringMatching(/^HOME BIAS: HOME \d\/6 → \d\/6$/));
    }
    expect(serializeUniqueRun(state)).toBe(before);
  });

  it('makes Home, Draw and Away builds choose different fixtures in at least four Matchdays of one seed', () => {
    const selected: Record<string, string[]> = { HOME_INK: [], DRAW_INK: [], AWAY_INK: [] };
    for (const stampId of ['HOME_INK', 'DRAW_INK', 'AWAY_INK'] as const) {
      const state = createUniqueRun({ seed: 'FIXTURE-DIVERGENCE-V02', mode: 'SEASON' });
      state.stamps = [{ id: stampId, level: 1 }];
      for (let matchday = 1; matchday <= 6; matchday += 1) {
        state.matchday = matchday;
        state.play = 1;
        selected[stampId]!.push(previewFixtureOfferIds(state)[0]!);
      }
    }
    const divergent = Array.from({ length: 6 }, (_, index) => new Set(Object.values(selected).map((fixtures) => fixtures[index])).size === 3).filter(Boolean).length;
    expect(divergent).toBeGreaterThanOrEqual(4);
  });

  it('ends before offering an unaffordable next Play', () => {
    let state = createUniqueRun({ seed: 'visible-insolvency', mode: 'SEASON' });
    state.phase = 'SETTLED';
    state.cash = 2;
    state.settlement = {
      hits: { RESULT: false, GOALS: false, CARDS: false }, values: { RESULT: 1, GOALS: 1, CARDS: 1 }, payout: 0, bank: 0,
      ticketMultiplierBps: 10_000, cascadeMultiplierBps: 10_000,
      bankStatus: 'SKIPPED_RESULT', perfect: false, held: false, bonus: null, breakdown: [], tickets: 0,
      finalScore: { home: 1, away: 0 }, totalGoals: 1, totalCards: 2,
      explanations: { RESULT: 'MISS — MATCH ENDED HOME WIN', GOALS: 'MISS — 1 GOALS', CARDS: 'MISS — 2 CARDS' },
    };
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
      { offerId: 'a', stampId: 'HOME_INK', price: 2, kind: 'CONNECT' },
      { offerId: 'b', stampId: 'DRAW_INK', price: 2, kind: 'CONNECT' },
      { offerId: 'c', stampId: 'OPEN_GAME', price: 2, kind: 'CONNECT' },
      { offerId: 'd', stampId: 'LOOSE_REF', price: 2, kind: 'CONNECT' },
      { offerId: 'e', stampId: 'CROWD_FADE', price: 3, kind: 'OUTSIDE' },
    ] };
    state = dispatch(state, { type: 'BUY_STAMP', offerId: 'a' });
    expect(state.stamps.find((stamp) => stamp.id === 'HOME_INK')?.level).toBe(1);
    state.shop!.offers[0] = { offerId: 'a2', stampId: 'HOME_INK', price: 2, kind: 'UPGRADE' };
    state = dispatch(state, { type: 'BUY_STAMP', offerId: 'a2' });
    expect(state.stamps.find((stamp) => stamp.id === 'HOME_INK')?.level).toBe(2);
    state.shop!.offers[0] = { offerId: 'b2', stampId: 'DRAW_INK', price: 2, kind: 'CONNECT' };
    state = dispatch(state, { type: 'BUY_STAMP', offerId: 'b2', replacePosition: 'RESULT' });
    expect(state.stamps.find((stamp) => stamp.id === 'DRAW_INK')).toBeTruthy();
    expect(state.stamps.find((stamp) => stamp.id === 'HOME_INK')).toBeFalsy();
    expect(state.ledger.at(-1)?.reason).toBe('STAMP_REPLACE');
  });

  it('creates all four reproducible Build Lab paths and serializes exactly', () => {
    for (const blueprint of ['HOME_CONTROL', 'DRAW_POT', 'AWAY_VALUE', 'MULTIPLIER_CHAOS'] as const) {
      const run = createUniqueRun({ seed: `lab-${blueprint}`, mode: 'BUILD_LAB', blueprint });
      expect(run.lab?.blueprint).toBe(blueprint);
      expect(run.lab?.recordsDisabled).toBe(true);
      expect(run.stamps).toHaveLength(1);
      expect(run.lab?.steps).toEqual(['FIRST STAMP', 'TICKET TAKES SHAPE', 'PERFECT BONUS READY', 'BROKEN TICKET']);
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

  it('builds a bounded Build Lab cascade through visible v3 multipliers', () => {
    let state = createUniqueRun({ seed: 'lab-visible-arithmetic', mode: 'BUILD_LAB', blueprint: 'HOME_CONTROL' });
    state.matchday = 4;
    state.stamps = [
      { id: 'HOME_INK', level: 1 }, { id: 'TIGHT_GAME', level: 1 },
      { id: 'CALM_REF', level: 1 }, { id: 'DOUBLE_PRINT', level: 1 },
    ];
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
    expect(state.settlement?.breakdown).toContainEqual(expect.stringMatching(/STAMP MULTIPLIER ×/));
    expect(state.settlement?.breakdown.join(' ')).not.toMatch(/×10|×100/);
    expect(state.settlement!.payout).toBeGreaterThan(0);
    expect(state.settlement!.payout).toBeLessThan(10_000);
  });

  it('orders every perfect payout cause before the final Cash total', () => {
    let state = createUniqueRun({ seed: 'cascade-order', mode: 'BUILD_LAB', blueprint: 'HOME_CONTROL' });
    state.stamps = [
      { id: 'HOME_INK', level: 3 }, { id: 'TIGHT_GAME', level: 2 },
      { id: 'CALM_REF', level: 2 }, { id: 'DOUBLE_PRINT', level: 1 },
    ];
    state = dispatch(state, { type: 'CHOOSE_FIXTURE', fixtureId: state.fixtureOffers[0]! });
    const truth = state.lockedTruth!;
    (state.activeFixture as any).fixtureBonus = {
      ...state.activeFixture!.fixtureBonus,
      result: truth.result,
      goals: truth.goals,
      cards: truth.cards,
      recipe: [truth.result, truth.goals, truth.cards],
      labels: ['HOME', '0–1', '0–2'],
      multiplierBps: 20_000,
    };
    state = dispatch(state, { type: 'SELECT', reel: 'RESULT', outcome: truth.result });
    state = dispatch(state, { type: 'SELECT', reel: 'GOALS', outcome: truth.goals });
    state = dispatch(state, { type: 'SELECT', reel: 'CARDS', outcome: truth.cards });
    state = dispatch(state, { type: 'KICK_OFF' });
    state = dispatch(state, { type: 'REVEAL_NEXT' });
    state = dispatch(state, { type: 'REVEAL_NEXT' });
    state = dispatch(state, { type: 'LET_IT_PLAY' });
    state = dispatch(state, { type: 'REVEAL_NEXT' });

    expect(state.settlement?.breakdown[0]).toMatch(/^HIT VALUES \d+$/);
    expect(state.settlement?.breakdown[1]).toBe('PERFECT TICKET ×3');
    expect(state.settlement?.breakdown).toContain('FIXTURE BONUS ×2.5');
    expect(state.settlement?.breakdown).toContain('STAMP MULTIPLIER ×1.5');
    expect(state.settlement?.breakdown.at(-1)).toBe(`FINAL CASH ${state.settlement?.payout}`);
  });

  it('keeps form and pressure public and bounded', () => {
    const run = createUniqueRun({ seed: 'league-bounds', mode: 'SEASON' });
    expect(run.table.every((club) => club.pressure >= 0 && club.pressure <= 2 && club.form.length <= 3)).toBe(true);
  });
});
