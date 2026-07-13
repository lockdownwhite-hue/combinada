import { describe, expect, it } from 'vitest';
import { calculatePerfectPayout } from './fixtureBonuses';
import { createUniqueRun, reconcileUniqueLedger, serializeUniqueRun, transitionUnique } from './unique';

describe('Unique v0.2 Fun Engine integration', () => {
  it('creates version 3 runs with a pre-Stamp Fixture Bonus on every fixture', () => {
    const state = createUniqueRun({ seed: 'FUN-V3', mode: 'SEASON' });
    expect(state.version).toBe(3);
    expect(state.rounds.flatMap((round) => round.fixtures).every((fixture) => fixture.fixtureBonus.recipe.length === 3)).toBe(true);
    expect(JSON.parse(serializeUniqueRun(state))).toEqual(state);
  });

  it('locks truth independently from later selections and Stamp/Shop state', () => {
    let state = createUniqueRun({ seed: 'LOCKED-V3', mode: 'SEASON' });
    state.stamps = [{ id: 'HOME_INK', level: 3 }];
    state = transitionUnique(state, { type: 'CHOOSE_FIXTURE', fixtureId: state.fixtureOffers[0]! }).state;
    const truth = structuredClone(state.lockedTruth);
    state = transitionUnique(state, { type: 'SELECT', reel: 'RESULT', outcome: 'AWAY' }).state;
    state = transitionUnique(state, { type: 'SELECT', reel: 'GOALS', outcome: 'GOALS_4_PLUS' }).state;
    expect(state.lockedTruth).toEqual(truth);
  });

  it('uses one centralized cascade rounding and excludes unresolved bonus from Bank', () => {
    expect(calculatePerfectPayout({ hitValueCash: 12, fixtureMultiplierBps: 20_000, ticketMultiplierBps: 15_000, directStampCash: 4, fixtureBonusRepeats: 1 })).toBe(112);
    let state = createUniqueRun({ seed: 'BANK-EXCLUDES-BONUS', mode: 'BUILD_LAB', blueprint: 'HOME_CONTROL' });
    state = transitionUnique(state, { type: 'CHOOSE_FIXTURE', fixtureId: state.fixtureOffers[0]! }).state;
    state.lockedTruth = { ...state.lockedTruth!, result: 'HOME', goals: 'GOALS_0_1' };
    state = transitionUnique(state, { type: 'SELECT', reel: 'RESULT', outcome: 'HOME' }).state;
    state = transitionUnique(state, { type: 'SELECT', reel: 'GOALS', outcome: 'GOALS_0_1' }).state;
    state = transitionUnique(state, { type: 'SELECT', reel: 'CARDS', outcome: state.activeFixture!.fixtureBonus.cards }).state;
    state = transitionUnique(state, { type: 'KICK_OFF' }).state;
    state = transitionUnique(state, { type: 'REVEAL_NEXT' }).state;
    state = transitionUnique(state, { type: 'REVEAL_NEXT' }).state;
    expect(state.bankQuote?.bank).toBe(state.bankAmount);
    expect(state.bankQuote!.bank).toBeLessThan(state.bankQuote!.hit);
    expect(reconcileUniqueLedger(state)).toBe(true);
  });

  it('replays fixture recipes and offers exactly for the same seed', () => {
    const first = createUniqueRun({ seed: 'REPLAY-V3', mode: 'SEASON' });
    const second = createUniqueRun({ seed: 'REPLAY-V3', mode: 'SEASON' });
    expect(second.fixtureOffers).toEqual(first.fixtureOffers);
    expect(second.rounds.map((round) => round.fixtures.map((fixture) => fixture.fixtureBonus.id))).toEqual(first.rounds.map((round) => round.fixtures.map((fixture) => fixture.fixtureBonus.id)));
  });

  it('turns Matchday 6 headline into the final season summary', () => {
    let state = createUniqueRun({ seed: 'FINAL-MATCHDAY-V3', mode: 'SEASON' });
    state.matchday = 6; state.phase = 'HEADLINE'; state.cash = 50; state.startingCash = 50;
    state = transitionUnique(state, { type: 'CONTINUE_HEADLINE' }).state;
    expect(state.phase).toBe('FINAL');
    expect(state.story?.facts).toEqual(expect.arrayContaining([expect.stringMatching(/WON THE LEAGUE/), expect.stringMatching(/STRONGEST TICKET/), expect.stringMatching(/LARGEST CASCADE/) ]));
    expect(state.story?.facts.length).toBeLessThanOrEqual(5);
  });

  it('reports the actual strongest ticket instead of an uncompleted Fixture Bonus recipe', () => {
    let state = createUniqueRun({ seed: 'STORY-ACTUAL-TICKET', mode: 'BUILD_LAB', blueprint: 'AWAY_VALUE' });
    state = transitionUnique(state, { type: 'CHOOSE_FIXTURE', fixtureId: state.fixtureOffers[0]! }).state;
    (state.activeFixture as any).fixtureBonus = {
      ...state.activeFixture!.fixtureBonus,
      result: 'HOME', goals: 'GOALS_0_1', cards: 'CARDS_0_3',
      recipe: ['HOME', 'GOALS_0_1', 'CARDS_0_3'], labels: ['HOME', '0–1', '0–2'],
    };
    state = transitionUnique(state, { type: 'SELECT', reel: 'RESULT', outcome: 'AWAY' }).state;
    state = transitionUnique(state, { type: 'SELECT', reel: 'GOALS', outcome: 'GOALS_2_3' }).state;
    state = transitionUnique(state, { type: 'SELECT', reel: 'CARDS', outcome: 'CARDS_4_5' }).state;
    state = transitionUnique(state, { type: 'KICK_OFF' }).state;
    while (state.phase === 'REVEAL') state = transitionUnique(state, { type: 'REVEAL_NEXT' }).state;
    if (state.phase === 'BANK_DECISION') state = transitionUnique(state, { type: 'LET_IT_PLAY' }).state;
    while (state.phase === 'REVEAL') state = transitionUnique(state, { type: 'REVEAL_NEXT' }).state;
    state.matchday = 6; state.phase = 'HEADLINE';
    state = transitionUnique(state, { type: 'CONTINUE_HEADLINE' }).state;

    expect(state.story?.facts.join(' ')).toContain('AWAY · 2–3 · 3–4 WAS THE STRONGEST TICKET');
    expect(state.story?.facts.join(' ')).not.toContain('HOME · 0–1 · 0–2 WAS THE STRONGEST TICKET');
  });
});
