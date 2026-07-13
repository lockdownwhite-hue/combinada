import type { ReelBag } from '../../core/types';
import { calculatePerfectPayout } from './fixtureBonuses';
import { UNIQUE_OUTCOME_LABELS } from './marketBands';
import { calculateOutcomeValue, type LeagueFixture } from './unique';

export function visibleChanceChanges(
  changes: readonly string[],
  bags: readonly [ReelBag, ReelBag, ReelBag],
): string[] {
  const finalTokens = new Map(
    bags.flatMap((bag) => bag.outcomes.map((outcome) => [UNIQUE_OUTCOME_LABELS[outcome.id], outcome.tokens] as const)),
  );

  return changes.filter((change) => {
    const match = change.match(/: (.+?) CHANCE \d\/6 → (\d)\/6$/);
    if (!match) return true;
    const label = match[1]!.replace(/ (?:GOALS|CARDS)$/, '');
    return finalTokens.get(label) === Number(match[2]);
  });
}

export function contextualPerfectPayout(fixture: LeagueFixture): number {
  const hitValueCash = fixture.bags.reduce((sum, bag, index) => {
    const selected = fixture.fixtureBonus.recipe[index]!;
    const outcome = bag.outcomes.find((candidate) => candidate.id === selected)!;
    const crowdPercent = fixture.crowd[index]!.shares.find((share) => share.outcome === selected)!.percent;
    return sum + calculateOutcomeValue(outcome.tokens, crowdPercent, outcome.value);
  }, 0);

  return calculatePerfectPayout({
    hitValueCash,
    fixtureMultiplierBps: fixture.fixtureBonus.multiplierBps,
    ticketMultiplierBps: 10_000,
    directStampCash: 0,
    fixtureBonusRepeats: 1,
  });
}
