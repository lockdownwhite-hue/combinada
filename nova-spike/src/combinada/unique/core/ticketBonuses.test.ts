import { describe, expect, it } from 'vitest';
import { ticketBonusProgress } from './ticketBonuses';

describe('direct Perfect Bonus recipes', () => {
  it('shows only the closest compatible direct recipe and exact missing line', () => {
    expect(ticketBonusProgress({ RESULT: 'HOME', GOALS: 'GOALS_0_1' })).toEqual({
      bonusId: 'CONTROLLED_WIN', multiplier: 1.75, progress: 2, complete: false,
      recipe: [
        { label: 'HOME', matched: true },
        { label: '0–1 GOALS', matched: true },
        { label: '0–2 CARDS', matched: false },
      ],
      need: 'NEEDS 0–2 CARDS',
    });
  });

  it('returns no bonus when the ticket cannot complete any recipe', () => {
    expect(ticketBonusProgress({ RESULT: 'HOME', GOALS: 'GOALS_4_PLUS' })).toEqual({
      bonusId: null, multiplier: null, progress: 0, complete: false, recipe: [], need: 'NO PERFECT BONUS',
    });
  });
});
