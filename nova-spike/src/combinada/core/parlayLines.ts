import type { OutcomeId, ReelId, Selections } from './types';
import type { CharmId } from './charms';
import type { BookieCallId } from './bookieCalls';

export type ParlayLineId = 'CONTROLLED_HOME' | 'TENSE_DRAW' | 'AWAY_HEIST' | 'OPEN_MATCH' | 'CHAOS';

export interface ParlayLineDefinition {
  readonly id: ParlayLineId;
  readonly name: string;
  readonly icon: string;
  readonly multiplierBps: number;
  readonly requirements: Readonly<Record<ReelId, readonly OutcomeId[]>>;
}

export interface ParlayLinePreview extends ParlayLineDefinition {
  readonly progress: 0 | 1 | 2 | 3;
  readonly complete: boolean;
  readonly matched: Readonly<Record<ReelId, boolean>>;
}

export interface ReachableParlayLine extends ParlayLinePreview {
  readonly nextReel: ReelId | null;
  readonly nextOutcomes: readonly OutcomeId[];
}

const line = (
  id: ParlayLineId,
  name: string,
  icon: string,
  multiplierBps: number,
  RESULT: readonly OutcomeId[],
  GOALS: readonly OutcomeId[],
  CARDS: readonly OutcomeId[],
): ParlayLineDefinition => ({ id, name, icon, multiplierBps, requirements: { RESULT, GOALS, CARDS } });

export const PARLAY_LINES: readonly ParlayLineDefinition[] = Object.freeze([
  line('CONTROLLED_HOME', 'CONTROLLED HOME', '⌂', 15_000, ['HOME'], ['GOALS_0_1'], ['CARDS_0_3']),
  line('TENSE_DRAW', 'TENSE DRAW', '＝', 20_000, ['DRAW'], ['GOALS_0_1', 'GOALS_2_3'], ['CARDS_4_5']),
  line('AWAY_HEIST', 'AWAY HEIST', '↗', 25_000, ['AWAY'], ['GOALS_0_1', 'GOALS_2_3'], ['CARDS_0_3', 'CARDS_4_5']),
  line('OPEN_MATCH', 'OPEN MATCH', '⚡', 30_000, ['HOME', 'AWAY'], ['GOALS_4_PLUS'], ['CARDS_4_5']),
  line('CHAOS', 'CHAOS', '✦', 50_000, ['DRAW'], ['GOALS_4_PLUS'], ['CARDS_6_PLUS']),
]);

export const PARLAY_LINE_BUILD_SUPPORT: Readonly<Record<ParlayLineId, { readonly components: readonly CharmId[]; readonly engine: readonly CharmId[]; readonly calls: readonly BookieCallId[] }>> = Object.freeze({
  CONTROLLED_HOME: { components: ['CLEAN_RECORD', 'BRASS_RAIL', 'TWIN_HOOK', 'HOME_FORM'], engine: ['SPLIT_TICKET', 'ECHO', 'SAFETY_PIN'], calls: ['HOME_ADVANTAGE', 'MARKET_BOOST'] },
  TENSE_DRAW: { components: ['DRAW_MAGNET', 'DRAW_LEDGER', 'BRASS_RAIL'], engine: ['SPLIT_TICKET', 'ECHO', 'SAFETY_PIN'], calls: ['BACK_DRAW', 'MARKET_BOOST'] },
  AWAY_HEIST: { components: ['AWAY_STREAK', 'BRASS_RAIL', 'TWIN_HOOK'], engine: ['SPLIT_TICKET', 'ROAD_TRIP', 'SAFETY_PIN'], calls: ['MARKET_BOOST'] },
  OPEN_MATCH: { components: ['CLEAN_RECORD', 'AWAY_STREAK', 'GOAL_RUSH', 'GOLDEN_WHISTLE'], engine: ['SPLIT_TICKET', 'ECHO'], calls: ['OPEN_LEAGUE', 'MARKET_BOOST'] },
  CHAOS: { components: ['DRAW_MAGNET', 'GOAL_RUSH', 'LOOSE_REF'], engine: ['LUCKY_DRAWER', 'ECHO'], calls: ['BACK_DRAW', 'OPEN_LEAGUE', 'LOOSE_LEAGUE'] },
});

export function evaluateParlayLines(selections: Selections): readonly ParlayLinePreview[] {
  return PARLAY_LINES.map((definition) => {
    const matched = {
      RESULT: Boolean(selections.RESULT && definition.requirements.RESULT.includes(selections.RESULT)),
      GOALS: Boolean(selections.GOALS && definition.requirements.GOALS.includes(selections.GOALS)),
      CARDS: Boolean(selections.CARDS && definition.requirements.CARDS.includes(selections.CARDS)),
    };
    const progress = Object.values(matched).filter(Boolean).length as 0 | 1 | 2 | 3;
    return { ...definition, progress, complete: progress === 3, matched };
  });
}

export function strongestCompletedLine(selections: Selections): ParlayLinePreview | null {
  return [...evaluateParlayLines(selections)]
    .filter((candidate) => candidate.complete)
    .sort((left, right) => right.multiplierBps - left.multiplierBps || PARLAY_LINES.findIndex((line) => line.id === left.id) - PARLAY_LINES.findIndex((line) => line.id === right.id))[0] ?? null;
}

export function closestReachableLine(selections: Selections): ReachableParlayLine | null {
  if (!Object.values(selections).some(Boolean)) return null;
  const candidates = evaluateParlayLines(selections).filter((candidate) =>
    (Object.entries(selections) as [ReelId, OutcomeId | undefined][]).every(([reel, selected]) =>
      !selected || candidate.requirements[reel].includes(selected),
    ),
  );
  const chosen = [...candidates].sort((left, right) =>
    Number(right.complete) - Number(left.complete)
      || right.progress - left.progress
      || right.multiplierBps - left.multiplierBps
      || PARLAY_LINES.findIndex((candidate) => candidate.id === left.id) - PARLAY_LINES.findIndex((candidate) => candidate.id === right.id),
  )[0];
  if (!chosen) return null;
  const nextReel = (['RESULT', 'GOALS', 'CARDS'] as const).find((reel) => selections[reel] === undefined) ?? null;
  return { ...chosen, nextReel, nextOutcomes: nextReel ? chosen.requirements[nextReel] : [] };
}

export function applyLineMultiplier(value: number, multiplierBps = 10_000): number {
  if (!Number.isInteger(value) || value < 0) throw new RangeError('Perfect Parlay value must be a non-negative integer.');
  if (!Number.isInteger(multiplierBps) || multiplierBps < 10_000) throw new RangeError('Parlay Line multiplier must be at least x1.');
  return Math.floor(value * multiplierBps / 10_000);
}
