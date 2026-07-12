import { describe, expect, it } from 'vitest';
import { CombinadaSession } from './session';
import { createRun, transition, type RunState } from '../core/run';
import { toView } from './view';

function reachShop(state: RunState): RunState {
  let next = state;
  while (next.phase !== 'SHOP') {
    if (next.phase === 'SELECT') {
      for (const bag of next.fixture!.bags) next = transition(next, { type: 'SELECT', reel: bag.id, outcome: bag.outcomes[0].id }).state;
      next = transition(next, { type: 'LOCK_PULL' }).state;
    } else if (next.phase === 'REVEAL') next = transition(next, { type: 'REVEAL_NEXT' }).state;
    else if (next.phase === 'BANK_DECISION') next = transition(next, { type: 'BANK' }).state;
    else if (next.phase === 'SETTLED') next = transition(next, { type: 'CONTINUE' }).state;
    else if (next.phase === 'MATCHDAY_DECISION') next = transition(next, { type: 'KEEP_PLAYING' }).state;
    else if (next.phase === 'TARGET') next = transition(next, { type: 'PAY_TARGET' }).state;
  }
  return next;
}

describe('Combinada application boundary', () => {
  it('never exposes unrevealed truth through the public view', () => {
    const session = new CombinadaSession('RANDOM', 'public-boundary');
    const initial = session.view();
    for (const reel of initial.reels) session.select(reel.id, reel.choices[0]!.id);
    const locked = session.lockPull();
    expect(session.snapshot().lockedTruth).not.toBeNull();
    expect(JSON.stringify(locked)).not.toContain('lockedTruth');
    expect(locked.reels.every((reel) => reel.actual === null)).toBe(true);
    const presentation = session.presentationPlan();
    expect(presentation?.events.at(-1)).toMatchObject({ homeGoals: session.snapshot().lockedTruth?.homeGoals, awayGoals: session.snapshot().lockedTruth?.awayGoals, reveal: 'CARDS' });
    const first = session.revealNext();
    expect(first.reels[0]!.actual).not.toBeNull();
    expect(first.reels[1]!.actual).toBeNull();
    expect(first.reels[2]!.actual).toBeNull();
  });

  it('restores the exact versioned run from JSON', () => {
    const session = new CombinadaSession('SAFE', 'restore-safe', 'CARD_STORM');
    const restored = CombinadaSession.restore(session.serialize());
    expect(restored.snapshot()).toEqual(session.snapshot());
    expect(restored.view()).toEqual(session.view());
  });

  it('shows the next target and mandatory pulls as the Shop Cash reserve', () => {
    const state = reachShop(createRun({ mode: 'SAFE', seed: 'shop-reserve', blueprint: 'DRAW_ENGINE' }));
    const view = toView(state);
    expect(view.hud.mandatoryPullCash).toBe(15);
    expect(view.hud.spendableCash).toBe(Math.max(0, state.cash - state.nextTarget! - 15));
  });
});
