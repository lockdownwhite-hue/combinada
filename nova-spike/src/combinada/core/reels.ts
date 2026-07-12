import { hitValue } from './tuning';
import type { ClubRating, Fixture, OutcomeId, ReelBag, ReelId, ReelOutcome } from './types';

const LABELS: Readonly<Record<OutcomeId, string>> = Object.freeze({
  HOME: 'HOME',
  DRAW: 'DRAW',
  AWAY: 'AWAY',
  GOALS_0_1: '0–1',
  GOALS_2_3: '2–3',
  GOALS_4_PLUS: '4+',
  CARDS_0_3: '0–3',
  CARDS_4_5: '4–5',
  CARDS_6_PLUS: '6+',
});

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}

export function allocateSixTokens(weights: readonly [number, number, number]): readonly [number, number, number] {
  const safe = weights.map((value) => Number.isFinite(value) && value > 0 ? value : 0.001) as [number, number, number];
  const total = safe[0] + safe[1] + safe[2];
  const quotas = safe.map((value) => value / total * 3);
  const extras = quotas.map(Math.floor);
  let remaining = 3 - extras.reduce((sum, value) => sum + value, 0);
  const order = [0, 1, 2].sort((a, b) => (quotas[b]! - extras[b]!) - (quotas[a]! - extras[a]!) || a - b);
  for (let index = 0; index < remaining; index += 1) extras[order[index]!]! += 1;
  return [extras[0]! + 1, extras[1]! + 1, extras[2]! + 1];
}

function makeBag(id: ReelId, ids: readonly [OutcomeId, OutcomeId, OutcomeId], weights: readonly [number, number, number]): ReelBag {
  const tokens = allocateSixTokens(weights);
  const outcomes = ids.map((outcomeId, index): ReelOutcome => ({
    id: outcomeId,
    label: LABELS[outcomeId],
    tokens: tokens[index]!,
    value: hitValue(tokens[index]!),
    changes: [],
  })) as unknown as [ReelOutcome, ReelOutcome, ReelOutcome];
  return { id, label: id === 'RESULT' ? 'RESULT' : id === 'GOALS' ? 'GOALS' : 'CARDS', outcomes };
}

export function generateBaseBags(home: ClubRating, away: ClubRating): readonly [ReelBag, ReelBag, ReelBag] {
  const homeEdge = home.power + home.home * 2 + (home.attack - away.defense) * 0.35;
  const awayEdge = away.power + (away.attack - home.defense) * 0.35;
  const resultDifference = clamp(homeEdge - awayEdge, -32, 32);
  const resultWeights: [number, number, number] = [
    Math.exp(resultDifference / 17) * 1.08,
    clamp(1.28 - Math.abs(resultDifference) / 38, 0.48, 1.28),
    Math.exp(-resultDifference / 17),
  ];

  const attackPressure = (home.attack - away.defense) + (away.attack - home.defense);
  const expectedGoals = clamp(2.35 + attackPressure * 0.045 + home.home * 0.055, 1.15, 4.45);
  const goalsWeights: [number, number, number] = [
    Math.exp(-Math.pow(expectedGoals - 0.8, 2) / 1.7),
    Math.exp(-Math.pow(expectedGoals - 2.45, 2) / 1.5) * 1.25,
    Math.exp(-Math.pow(expectedGoals - 4.5, 2) / 2.2),
  ];

  const expectedCards = clamp(2 + ((100 - home.discipline) + (100 - away.discipline)) * 0.055, 1.8, 6.8);
  const cardsWeights: [number, number, number] = [
    Math.exp(-Math.pow(expectedCards - 2.4, 2) / 2.2),
    Math.exp(-Math.pow(expectedCards - 4.5, 2) / 1.6) * 1.15,
    Math.exp(-Math.pow(expectedCards - 6.8, 2) / 2.4),
  ];

  return [
    makeBag('RESULT', ['HOME', 'DRAW', 'AWAY'], resultWeights),
    makeBag('GOALS', ['GOALS_0_1', 'GOALS_2_3', 'GOALS_4_PLUS'], goalsWeights),
    makeBag('CARDS', ['CARDS_0_3', 'CARDS_4_5', 'CARDS_6_PLUS'], cardsWeights),
  ];
}

export function createFixture(seed: string, index: number, home: ClubRating, away: ClubRating, bags = generateBaseBags(home, away)): Fixture {
  return { id: `${seed.slice(0, 20)}-fixture-${index + 1}`, index, home, away, bags };
}

export function outcomeFor(bag: ReelBag, id: OutcomeId): ReelOutcome {
  const outcome = bag.outcomes.find((candidate) => candidate.id === id);
  if (!outcome) throw new RangeError(`${id} is not an outcome on ${bag.id}.`);
  return outcome;
}
