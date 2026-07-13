import { createRng, deriveSeed } from '../../core/rng';
import type { OutcomeId, ReelBag, ReelId } from '../../core/types';
import { UNIQUE_OUTCOME_LABELS } from './marketBands';

export interface FixtureBonus {
  readonly id: string;
  readonly result: OutcomeId;
  readonly goals: OutcomeId;
  readonly cards: OutcomeId;
  readonly recipe: readonly [OutcomeId, OutcomeId, OutcomeId];
  readonly labels: readonly [string, string, string];
  readonly preStampChanceBps: number;
  readonly multiplierBps: number;
}

export interface FixtureBonusInput {
  readonly fixtureId: string;
  readonly baseBags: readonly [ReelBag, ReelBag, ReelBag];
  readonly contextChanges: readonly string[];
}

export interface FixtureBonusProgress {
  readonly progress: number;
  readonly complete: boolean;
  readonly lines: readonly { readonly outcome: OutcomeId; readonly label: string; readonly matched: boolean }[];
}

export function multiplierForChanceBps(chanceBps: number): number {
  if (chanceBps >= 1_800) return 15_000;
  if (chanceBps >= 1_000) return 20_000;
  if (chanceBps >= 500) return 30_000;
  return 50_000;
}

function combinedChanceBps(tokens: readonly [number, number, number]): number {
  return Math.round(tokens[0] * tokens[1] * tokens[2] * 10_000 / 216);
}

export function generateFixtureBonus(input: FixtureBonusInput, previous: FixtureBonus | null, seed: string): FixtureBonus {
  const [results, goals, cards] = input.baseBags;
  const highest = input.baseBags.map((bag) => [...bag.outcomes].sort((a, b) => b.tokens - a.tokens || a.id.localeCompare(b.id))[0]!.id);
  const candidates = results.outcomes.flatMap((result) => goals.outcomes.flatMap((goal) => cards.outcomes.flatMap((card) => {
    if (result.tokens < 1 || goal.tokens < 1 || card.tokens < 1) return [];
    const recipe = [result.id, goal.id, card.id] as const;
    const tokens = [result.tokens, goal.tokens, card.tokens] as const;
    const traitHits = [result, goal, card].filter((outcome) => outcome.changes.length > 0).length;
    const trivial = recipe.every((outcome, index) => outcome === highest[index]);
    const previousDistance = previous ? recipe.filter((outcome, index) => outcome !== previous.recipe[index]).length : 2;
    const chanceBps = combinedChanceBps(tokens);
    const practical = chanceBps >= 350 ? 3 : chanceBps >= 150 ? 1 : -2;
    const score = traitHits * 5 + (trivial ? -8 : 4) + previousDistance * 2 + practical;
    return [{ recipe, chanceBps, score }];
  })));
  const ordered = candidates.sort((a, b) => b.score - a.score || b.chanceBps - a.chanceBps || a.recipe.join(':').localeCompare(b.recipe.join(':')));
  const bestScore = ordered[0]?.score ?? 0;
  const best = ordered.filter((candidate) => candidate.score >= bestScore - 1).slice(0, 6);
  const rng = createRng(deriveSeed(seed, `fixture-bonus:${input.fixtureId}`));
  const selected = best[rng.integer(best.length)]!;
  const [result, goal, card] = selected.recipe;
  return Object.freeze({
    id: `${input.fixtureId}:${selected.recipe.join(':')}`,
    result, goals: goal, cards: card, recipe: selected.recipe,
    labels: selected.recipe.map((outcome) => UNIQUE_OUTCOME_LABELS[outcome]) as unknown as FixtureBonus['labels'],
    preStampChanceBps: selected.chanceBps,
    multiplierBps: multiplierForChanceBps(selected.chanceBps),
  });
}

export function fixtureBonusProgress(bonus: FixtureBonus, selections: Partial<Record<ReelId, OutcomeId>>): FixtureBonusProgress {
  const reels = ['RESULT', 'GOALS', 'CARDS'] as const;
  const lines = reels.map((reel, index) => ({ outcome: bonus.recipe[index]!, label: bonus.labels[index]!, matched: selections[reel] === bonus.recipe[index] }));
  const progress = lines.filter((line) => line.matched).length;
  return { progress, complete: progress === 3, lines };
}

export function ticketMatchesFixtureBonus(bonus: FixtureBonus, selections: Partial<Record<ReelId, OutcomeId>>): boolean {
  return fixtureBonusProgress(bonus, selections).complete;
}

export function calculatePerfectPayout(input: { hitValueCash: number; fixtureMultiplierBps: number; ticketMultiplierBps: number; directStampCash: number; fixtureBonusRepeats: number }): number {
  let numerator = BigInt(input.hitValueCash * 3) * BigInt(input.ticketMultiplierBps);
  let denominator = 10_000n;
  for (let index = 0; index < input.fixtureBonusRepeats; index += 1) { numerator *= BigInt(input.fixtureMultiplierBps); denominator *= 10_000n; }
  const rounded = Number((numerator + denominator / 2n) / denominator);
  return rounded + input.directStampCash;
}
