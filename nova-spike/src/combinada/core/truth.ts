import { createRng, deriveSeed, type SeededRng } from './rng';
import type { CardsOutcome, Fixture, GoalsOutcome, MatchTruth, OutcomeId, ReelBag, ResultOutcome } from './types';

function drawBag(bag: ReelBag, rng: SeededRng): OutcomeId {
  let token = rng.integer(6);
  for (const outcome of bag.outcomes) {
    if (token < outcome.tokens) return outcome.id;
    token -= outcome.tokens;
  }
  return bag.outcomes[2].id;
}

function chooseGoalTotal(result: ResultOutcome, band: GoalsOutcome, rng: SeededRng): number {
  if (band === 'GOALS_0_1') return result === 'DRAW' ? 0 : 1;
  if (band === 'GOALS_2_3') return result === 'DRAW' ? 2 : 2 + rng.integer(2);
  if (result === 'DRAW') return rng.integer(2) === 0 ? 4 : 6;
  return 4 + rng.integer(4);
}

function scoreFor(result: ResultOutcome, total: number, rng: SeededRng): readonly [number, number] {
  if (result === 'DRAW') return [total / 2, total / 2];
  const loserMaximum = Math.floor((total - 1) / 2);
  const loser = loserMaximum > 0 ? rng.integer(loserMaximum + 1) : 0;
  const winner = total - loser;
  return result === 'HOME' ? [winner, loser] : [loser, winner];
}

function cardTotal(band: CardsOutcome, rng: SeededRng): number {
  if (band === 'CARDS_0_3') return rng.integer(4);
  if (band === 'CARDS_4_5') return 4 + rng.integer(2);
  return 6 + rng.integer(4);
}

export function planTruth(fixture: Fixture, rootSeed: string, planIndex: number): MatchTruth {
  const rng = createRng(deriveSeed(rootSeed, `truth:${planIndex}:${fixture.home.id}:${fixture.away.id}`));
  const result = drawBag(fixture.bags[0], rng) as ResultOutcome;
  const goals = drawBag(fixture.bags[1], rng) as GoalsOutcome;
  const cards = drawBag(fixture.bags[2], rng) as CardsOutcome;
  const totalGoals = chooseGoalTotal(result, goals, rng);
  const [homeGoals, awayGoals] = scoreFor(result, totalGoals, rng);
  const totalCards = cardTotal(cards, rng);
  const awayCardWeight = Math.max(1, 101 - fixture.away.discipline);
  const homeCardWeight = Math.max(1, 101 - fixture.home.discipline);
  const expectedHomeShare = homeCardWeight / (homeCardWeight + awayCardWeight);
  const jitter = (rng.next() - 0.5) * 0.3;
  const homeCards = Math.max(0, Math.min(totalCards, Math.round(totalCards * (expectedHomeShare + jitter))));
  return { result, goals, cards, homeGoals, awayGoals, homeCards, awayCards: totalCards - homeCards };
}
