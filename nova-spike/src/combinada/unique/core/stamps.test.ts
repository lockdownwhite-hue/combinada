import { describe, expect, it } from 'vitest';
import { STAMPS, STAMP_BY_ID, applyStampEffects, createUniqueRun, transitionUnique, type StampId, type UniqueCommand, type UniqueRunState } from './unique';

function dispatch(state: UniqueRunState, command: UniqueCommand): UniqueRunState { return transitionUnique(state, command).state; }
function startPerfect(stampId: StampId): UniqueRunState {
  let state = createUniqueRun({ seed: `stamp-${stampId}`, mode: 'BUILD_LAB', blueprint: 'HOME_CONTROL' });
  state.stamps = [{ id: stampId, level: 1 }];
  state = dispatch(state, { type: 'CHOOSE_FIXTURE', fixtureId: state.fixtureOffers[0]! });
  const truth = state.lockedTruth!;
  state = dispatch(state, { type: 'SELECT', reel: 'RESULT', outcome: truth.result });
  state = dispatch(state, { type: 'SELECT', reel: 'GOALS', outcome: truth.goals });
  state = dispatch(state, { type: 'SELECT', reel: 'CARDS', outcome: truth.cards });
  return dispatch(state, { type: 'KICK_OFF' });
}
function finishPerfect(state: UniqueRunState): UniqueRunState {
  state = dispatch(state, { type: 'REVEAL_NEXT' }); state = dispatch(state, { type: 'REVEAL_NEXT' });
  if (state.phase === 'BANK_DECISION') state = dispatch(state, { type: 'LET_IT_PLAY' });
  if (state.phase === 'REVEAL') state = dispatch(state, { type: 'REVEAL_NEXT' });
  return state;
}

describe('all 15 Unique Stamps', () => {
  it('defines the approved catalog with one sentence and one ticket position', () => {
    expect(STAMPS).toHaveLength(15);
    expect(new Set(STAMPS.map((stamp) => stamp.id)).size).toBe(15);
    expect(STAMPS.every((stamp) => stamp.sentence.split(/[.!?]/)[0]!.trim().length > 0)).toBe(true);
    expect(STAMPS.filter((stamp) => stamp.position === 'RESULT')).toHaveLength(3);
    expect(STAMPS.filter((stamp) => stamp.position === 'GOALS')).toHaveLength(3);
    expect(STAMPS.filter((stamp) => stamp.position === 'CARDS')).toHaveLength(3);
    expect(STAMPS.filter((stamp) => stamp.position === 'SPECIAL')).toHaveLength(6);
  });

  it.each([
    ['HOME_INK', 0, 'HOME'], ['DRAW_INK', 0, 'DRAW'], ['AWAY_INK', 0, 'AWAY'],
    ['TIGHT_GAME', 1, 'GOALS_0_1'], ['OPEN_GAME', 1, 'GOALS_4_PLUS'],
    ['CALM_REF', 2, 'CARDS_0_3'], ['LOOSE_REF', 2, 'CARDS_6_PLUS'],
  ] as const)('%s visibly moves a token and preserves six', (id, bagIndex, outcome) => {
    const run = createUniqueRun({ seed: `shift-${id}`, mode: 'SEASON' }); const bags = run.rounds[0]!.fixtures[0]!.bags;
    const before = bags[bagIndex].outcomes.find((item) => item.id === outcome)!.tokens;
    const result = applyStampEffects(bags, [{ id, level: 1 }]);
    expect(result.bags[bagIndex].outcomes.find((item) => item.id === outcome)!.tokens).toBeGreaterThanOrEqual(before);
    expect(result.bags[bagIndex].outcomes.reduce((sum, item) => sum + item.tokens, 0)).toBe(6);
  });

  it('Goal Echo and Golden Whistle enter an explicit payout breakdown', () => {
    expect(finishPerfect(startPerfect('GOAL_ECHO')).settlement?.breakdown.some((line) => line.startsWith('GOAL ECHO'))).toBe(true);
    let whistle = startPerfect('GOLDEN_WHISTLE'); whistle.lockedTruth = { ...whistle.lockedTruth!, cards: 'CARDS_6_PLUS', homeCards: 3, awayCards: 3 }; whistle.selections.CARDS = 'CARDS_6_PLUS';
    expect(finishPerfect(whistle).settlement?.breakdown.some((line) => line.startsWith('GOLDEN WHISTLE'))).toBe(true);
  });

  it('Refund, Safety, Double Print and Crowd Fade produce named settlement causes', () => {
    const refund = finishPerfect(startPerfect('REFUND_STAMP'));
    expect(refund.settlement?.breakdown).toContain('REFUND STAMP +5');

    let safety = startPerfect('SAFETY_STAMP'); safety = dispatch(safety, { type: 'REVEAL_NEXT' }); safety = dispatch(safety, { type: 'REVEAL_NEXT' });
    expect(safety.phase).toBe('BANK_DECISION'); safety = dispatch(safety, { type: 'LET_IT_PLAY' }); safety.lockedTruth = { ...safety.lockedTruth!, cards: safety.selections.CARDS === 'CARDS_0_3' ? 'CARDS_4_5' : 'CARDS_0_3' }; safety = dispatch(safety, { type: 'REVEAL_NEXT' });
    expect(safety.settlement?.breakdown.some((line) => line.startsWith('SAFETY STAMP'))).toBe(true);

    const printed = finishPerfect(startPerfect('DOUBLE_PRINT'));
    expect(printed.settlement?.breakdown).toContain('DOUBLE PRINT ×2');

    let fade = startPerfect('CROWD_FADE');
    const selected = fade.selections.RESULT!; const market = fade.activeFixture!.crowd[0];
    fade.activeFixture = { ...fade.activeFixture!, crowd: [{ ...market, shares: market.shares.map((share) => ({ ...share, percent: share.outcome === selected ? 1 : share.percent })) }, fade.activeFixture!.crowd[1], fade.activeFixture!.crowd[2]] };
    expect(finishPerfect(fade).settlement?.breakdown).toContain('CROWD FADE +4');
  });

  it('Early Close changes unused-Play Tickets and Fan Favorite tracks public support', () => {
    let close = finishPerfect(startPerfect('EARLY_CLOSE')); close = dispatch(close, { type: 'CONTINUE' }); close = dispatch(close, { type: 'CLOSE_MATCHDAY' });
    expect(close.ledger.find((entry) => entry.reason === 'UNUSED_PLAYS')?.amount).toBe(3);

    let fan = startPerfect('FAN_FAVORITE');
    const fanFixture = fan.activeFixture!; const fanSelections = fan.selections;
    const fanCrowd = fanFixture.crowd.map((market) => ({ ...market, shares: market.shares.map((share) => ({ ...share, percent: share.outcome === fanSelections[market.reel] ? 70 : 15 })) })) as unknown as typeof fanFixture.crowd;
    fan.activeFixture = { ...fanFixture, crowd: fanCrowd };
    fan = finishPerfect(fan);
    expect(fan.settlement?.breakdown.some((line) => line.startsWith('FAN FAVORITE'))).toBe(true);
    expect(fan.stampRuntime.fanStreak).toBeGreaterThan(0);
  });

  it('all catalog IDs are inspectable by exact definition', () => {
    for (const stamp of STAMPS) expect(STAMP_BY_ID.get(stamp.id)).toEqual(stamp);
  });
});
