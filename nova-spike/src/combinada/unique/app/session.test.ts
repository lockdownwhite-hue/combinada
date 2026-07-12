import { describe, expect, it } from 'vitest';
import { UniqueSession } from './session';

describe('Unique session', () => {
  it('replays the same seed and command sequence exactly', () => {
    const first = new UniqueSession('REPLAY-ME', 'SEASON');
    const second = new UniqueSession('REPLAY-ME', 'SEASON');
    const fixture = first.state().fixtureOffers[0]!;
    first.dispatch({ type: 'CHOOSE_FIXTURE', fixtureId: fixture });
    second.dispatch({ type: 'CHOOSE_FIXTURE', fixtureId: fixture });
    expect(second.state()).toEqual(first.state());
    expect(second.commands()).toEqual(first.commands());
  });
});
