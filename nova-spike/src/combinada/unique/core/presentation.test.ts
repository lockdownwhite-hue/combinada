import { describe, expect, it } from 'vitest';
import { createUniqueRun } from './unique';
import { contextualPerfectPayout, visibleChanceChanges } from './presentation';

describe('Unique human-facing fixture presentation', () => {
  it('does not repeat an intermediate Chance value that the final market no longer has', () => {
    const run = createUniqueRun({ seed: 'HUMAN-HIGH-CHANCE', mode: 'SEASON' });
    const fixture = run.rounds[0]!.fixtures.find((candidate) => candidate.home.name === 'Crown Borough')!;

    expect(fixture.contextChanges).toContain('CROWN BOROUGH HOME FORCE: HOME CHANCE 3/6 → 4/6');
    expect(fixture.bags[0].outcomes.find((outcome) => outcome.id === 'HOME')!.tokens).toBe(3);
    expect(visibleChanceChanges(fixture.contextChanges, fixture.bags)).not.toContain('CROWN BOROUGH HOME FORCE: HOME CHANCE 3/6 → 4/6');
  });

  it('describes the Fixture Bonus recipe payout instead of an unrelated theoretical ceiling', () => {
    const run = createUniqueRun({ seed: 'HUMAN-HIGH-CHANCE', mode: 'SEASON' });
    const fixture = run.rounds[0]!.fixtures.find((candidate) => candidate.home.name === 'Crown Borough')!;
    const recipeValues = fixture.bags.map((bag, index) => {
      const outcome = bag.outcomes.find((candidate) => candidate.id === fixture.fixtureBonus.recipe[index])!;
      const crowd = fixture.crowd[index]!.shares.find((share) => share.outcome === outcome.id)!.percent;
      return { tokens: outcome.tokens, crowd, base: outcome.value };
    });
    const hitValues = recipeValues.reduce((sum, item) => sum + Math.max(item.base, item.base), 0);

    expect(contextualPerfectPayout(fixture)).toBeGreaterThan(hitValues * 3);
    expect(contextualPerfectPayout(fixture)).toBeLessThan(200);
  });
});
