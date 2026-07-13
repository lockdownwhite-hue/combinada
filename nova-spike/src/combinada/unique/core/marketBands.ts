import type { OutcomeId, ReelBag, ReelOutcome } from '../../core/types';
import type { ClubTraitCode, FictionalClub } from '../content/fictionalClubs';

export const UNIQUE_OUTCOME_LABELS: Readonly<Record<OutcomeId, string>> = Object.freeze({
  HOME: 'HOME', DRAW: 'DRAW', AWAY: 'AWAY',
  GOALS_0_1: '0–1', GOALS_2_3: '2–3', GOALS_4_PLUS: '4+',
  CARDS_0_3: '0–2', CARDS_4_5: '3–4', CARDS_6_PLUS: '5+',
});

const valueFor = (tokens: number): number => ({ 0: 18, 1: 12, 2: 7, 3: 4, 4: 3, 5: 2, 6: 1 }[tokens] ?? 1);

function makeBag(id: ReelBag['id'], outcomes: readonly [OutcomeId, OutcomeId, OutcomeId], tokens: readonly [number, number, number]): ReelBag {
  const makeOutcome = (index: 0 | 1 | 2): ReelOutcome => ({
    id: outcomes[index],
    label: UNIQUE_OUTCOME_LABELS[outcomes[index]],
    tokens: tokens[index],
    value: valueFor(tokens[index]),
    changes: [],
  });
  return {
    id,
    label: id === 'CARDS' ? 'TOTAL CARDS' : id,
    outcomes: [makeOutcome(0), makeOutcome(1), makeOutcome(2)],
  };
}

function moveOne(bag: ReelBag, target: OutcomeId, cause: string, allowZero = false): ReelBag {
  const clone = (outcome: ReelOutcome): ReelOutcome => ({ ...outcome, changes: [...outcome.changes] });
  const outcomes: [ReelOutcome, ReelOutcome, ReelOutcome] = [clone(bag.outcomes[0]), clone(bag.outcomes[1]), clone(bag.outcomes[2])];
  const targetIndex = outcomes.findIndex((outcome) => outcome.id === target);
  if (targetIndex >= 0 && outcomes[targetIndex]!.tokens >= 4) return bag;
  const floor = allowZero ? 0 : 1;
  const source = outcomes
    .map((outcome, index) => ({ index, tokens: outcome.tokens }))
    .filter((entry) => entry.index !== targetIndex && entry.tokens > floor)
    .sort((a, b) => b.tokens - a.tokens || a.index - b.index)[0];
  if (targetIndex < 0 || !source) return bag;
  outcomes[targetIndex] = { ...outcomes[targetIndex]!, tokens: outcomes[targetIndex]!.tokens + 1, value: valueFor(outcomes[targetIndex]!.tokens + 1), changes: [...outcomes[targetIndex]!.changes, cause] };
  outcomes[source.index] = { ...outcomes[source.index]!, tokens: outcomes[source.index]!.tokens - 1, value: valueFor(outcomes[source.index]!.tokens - 1) };
  return { ...bag, outcomes };
}

function has(club: FictionalClub, code: ClubTraitCode): boolean {
  return club.traits.some((trait) => trait.code === code);
}

export interface UniqueBagResult {
  readonly bags: readonly [ReelBag, ReelBag, ReelBag];
  readonly changes: readonly string[];
}

export function generateUniqueBags(home: FictionalClub, away: FictionalClub): UniqueBagResult {
  const homeRating = home.power * .5 + home.attack * .2 + home.defense * .3 + home.homeAdvantage;
  const awayRating = away.power * .5 + away.attack * .2 + away.defense * .3;
  const difference = homeRating - awayRating;
  const resultTokens: [number, number, number] = difference >= 18 ? [4, 1, 1] : difference >= 8 ? [3, 2, 1]
    : difference <= -18 ? [1, 1, 4] : difference <= -8 ? [1, 2, 3] : [2, 2, 2];
  const scoring = home.attack + away.attack - home.defense - away.defense;
  const goalTokens: [number, number, number] = scoring >= 22 ? [1, 2, 3] : scoring <= -16 ? [3, 2, 1] : [1, 4, 1];
  const cardHeat = 200 - home.discipline - away.discipline;
  const cardTokens: [number, number, number] = cardHeat >= 82 ? [1, 3, 2] : cardHeat <= 48 ? [2, 3, 1] : [1, 4, 1];
  let result = makeBag('RESULT', ['HOME', 'DRAW', 'AWAY'], resultTokens);
  let goals = makeBag('GOALS', ['GOALS_0_1', 'GOALS_2_3', 'GOALS_4_PLUS'], goalTokens);
  let cards = makeBag('CARDS', ['CARDS_0_3', 'CARDS_4_5', 'CARDS_6_PLUS'], cardTokens);
  const changes: string[] = [];
  if (difference >= 18) changes.push('POWER GAP: HOME CHANCE 4/6 · DRAW AND AWAY STAY 1/6');
  else if (difference <= -18) changes.push('POWER GAP: AWAY CHANCE 4/6 · HOME AND DRAW STAY 1/6');

  const move = (bag: ReelBag, target: OutcomeId, label: string): ReelBag => {
    const before = bag.outcomes.find((outcome) => outcome.id === target)!.tokens;
    const moved = moveOne(bag, target, label);
    const after = moved.outcomes.find((outcome) => outcome.id === target)!.tokens;
    if (after !== before) changes.push(`${label}: ${UNIQUE_OUTCOME_LABELS[target]} CHANCE ${before}/6 → ${after}/6`);
    return moved;
  };

  if (has(home, 'HOME_FORCE') || has(home, 'POWERFUL')) result = move(result, 'HOME', `${home.name.toUpperCase()} HOME FORCE`);
  if (has(away, 'AWAY_FORCE') || has(away, 'POWERFUL')) result = move(result, 'AWAY', `${away.name.toUpperCase()} AWAY FORCE`);
  if (has(home, 'DRAW_PRONE') || has(away, 'DRAW_PRONE') || has(home, 'BALANCED') || has(away, 'BALANCED') || has(away, 'RESILIENT')) result = move(result, 'DRAW', 'DRAW TENDENCY');
  if (has(home, 'VULNERABLE_DEFENSE')) result = move(result, 'AWAY', `${home.name.toUpperCase()} OPEN DEFENSE`);
  if (has(away, 'VULNERABLE_DEFENSE')) result = move(result, 'HOME', `${away.name.toUpperCase()} OPEN DEFENSE`);
  if (has(home, 'VOLATILE') || has(away, 'VOLATILE')) result = move(result, difference >= 0 ? 'AWAY' : 'HOME', 'HIGH VARIANCE');

  if ([home, away].some((club) => has(club, 'HIGH_SCORING') || has(club, 'ELITE_ATTACK') || has(club, 'FAST_ATTACK'))) goals = move(goals, 'GOALS_4_PLUS', 'ATTACKING TRAIT');
  if ([home, away].some((club) => has(club, 'LOW_SCORING') || has(club, 'DEFENSIVE'))) goals = move(goals, 'GOALS_0_1', 'LOW-SCORE TRAIT');
  if ([home, away].some((club) => has(club, 'LATE_GOALS'))) goals = move(goals, 'GOALS_2_3', 'LATE-GOAL TRAIT');

  if ([home, away].some((club) => has(club, 'PHYSICAL'))) cards = move(cards, 'CARDS_6_PLUS', 'PHYSICAL FIXTURE');
  if ([home, away].some((club) => has(club, 'HIGH_CARDS'))) cards = move(cards, 'CARDS_6_PLUS', 'HIGH-CARD TRAIT');
  if ([home, away].some((club) => has(club, 'DISCIPLINED'))) cards = move(cards, 'CARDS_0_3', 'DISCIPLINED FIXTURE');

  return { bags: [result, goals, cards], changes };
}
