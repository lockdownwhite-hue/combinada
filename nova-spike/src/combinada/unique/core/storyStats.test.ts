import { describe, expect, it } from 'vitest';
import { buildStoryStats, createStoryStats, recordClubResult, recordStampContribution } from './storyStats';

describe('causal season story statistics', () => {
  it('chooses defining Stamp from contribution rather than equipped order', () => {
    let stats = createStoryStats();
    stats = recordStampContribution(stats, 'HOME_INK', { cash: 2, triggers: 4 });
    stats = recordStampContribution(stats, 'GOAL_ECHO', { cash: 12, triggers: 2 });
    expect(buildStoryStats(stats).definingStampId).toBe('GOAL_ECHO');
  });

  it('chooses nemesis only from failed Result reads involving that club', () => {
    let stats = createStoryStats();
    stats = recordClubResult(stats, 'greyport-rovers', false);
    stats = recordClubResult(stats, 'greyport-rovers', false);
    stats = recordClubResult(stats, 'cobalt-city', true);
    expect(buildStoryStats(stats).nemesisClubId).toBe('greyport-rovers');
  });
});
