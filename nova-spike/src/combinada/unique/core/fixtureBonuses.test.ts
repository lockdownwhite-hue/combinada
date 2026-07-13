import { describe, expect, it } from 'vitest';
import { FICTIONAL_CLUBS } from '../content/fictionalClubs';
import { generateUniqueBags } from './marketBands';
import { fixtureBonusProgress, generateFixtureBonus, multiplierForChanceBps } from './fixtureBonuses';

describe('dynamic Fixture Bonus', () => {
  const home = FICTIONAL_CLUBS[0]!;
  const away = FICTIONAL_CLUBS[1]!;
  const generated = generateUniqueBags(home, away);

  it('is deterministic, non-trivial and selected from all-positive base outcomes', () => {
    const input = { fixtureId: 'bonus-a', baseBags: generated.bags, contextChanges: generated.changes } as const;
    const first = generateFixtureBonus(input, null, 'BONUS-SEED');
    expect(generateFixtureBonus(input, null, 'BONUS-SEED')).toEqual(first);
    expect(first.recipe.every((outcome) => generated.bags.flatMap((bag) => bag.outcomes).find((item) => item.id === outcome)!.tokens > 0)).toBe(true);
    expect(first.recipe).not.toEqual(generated.bags.map((bag) => [...bag.outcomes].sort((a, b) => b.tokens - a.tokens)[0]!.id));
  });

  it('varies practical recipes across fixtures and reports exact progress', () => {
    const first = generateFixtureBonus({ fixtureId: 'bonus-a', baseBags: generated.bags, contextChanges: generated.changes }, null, 'VARIATION');
    const other = generateUniqueBags(FICTIONAL_CLUBS[2]!, FICTIONAL_CLUBS[3]!);
    const second = generateFixtureBonus({ fixtureId: 'bonus-b', baseBags: other.bags, contextChanges: other.changes }, first, 'VARIATION');
    expect(second.id).not.toBe(first.id);
    expect(fixtureBonusProgress(second, { RESULT: second.result, GOALS: second.goals })).toMatchObject({ progress: 2, complete: false });
  });

  it('preserves ordered risk multipliers', () => {
    expect(multiplierForChanceBps(1800)).toBe(15_000);
    expect(multiplierForChanceBps(1000)).toBe(20_000);
    expect(multiplierForChanceBps(500)).toBe(30_000);
    expect(multiplierForChanceBps(499)).toBe(50_000);
  });
});
