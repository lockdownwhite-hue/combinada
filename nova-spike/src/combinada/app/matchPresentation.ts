import { createRng, deriveSeed } from '../core/rng';
import type { MatchTruth, OutcomeId, ReelId } from '../core/types';

export const HIGHLIGHT_TEMPLATES = [
  'KICKOFF', 'HOME_BUILDUP_GOAL', 'AWAY_COUNTERATTACK', 'KEEPER_SAVE', 'SHOT_WIDE',
  'CROSSBAR', 'HEADER_GOAL', 'PENALTY_GOAL', 'YELLOW_CARD', 'RED_CARD',
  'VAR_REVERSAL', 'LATE_EQUALIZER', 'LATE_WINNER', 'SCORELESS_CLOSE', 'HALFTIME', 'FULL_TIME',
] as const;
export type HighlightTemplate = (typeof HIGHLIGHT_TEMPLATES)[number];
export type MatchFocus = 'HOME' | 'AWAY' | 'REFEREE' | 'VAR' | 'CENTER';

export interface MatchPresentationEvent {
  readonly minute: number;
  readonly template: HighlightTemplate;
  readonly title: string;
  readonly commentary: string;
  readonly homeGoals: number;
  readonly awayGoals: number;
  readonly cards: number;
  readonly focus: MatchFocus;
  readonly intensity: 1 | 2 | 3;
  readonly reveal: ReelId | null;
  readonly durationMs: number;
}

export interface MatchPresentationPlan {
  readonly version: 1;
  readonly events: readonly MatchPresentationEvent[];
  readonly durationMs: number;
}

export interface PublicMatchFrame extends MatchPresentationEvent {
  readonly index: number;
  readonly total: number;
  readonly final: boolean;
}

export type LivePredictionStatus = 'LIVE' | 'ON TRACK' | 'IN DANGER' | 'HIT' | 'MISS';
export interface PredictionRead { readonly status: LivePredictionStatus; readonly detail: string; }

const EARLY_TEMPLATES: readonly HighlightTemplate[] = ['KEEPER_SAVE', 'SHOT_WIDE', 'CROSSBAR', 'VAR_REVERSAL'];
const GOAL_TEMPLATES: readonly HighlightTemplate[] = ['HOME_BUILDUP_GOAL', 'AWAY_COUNTERATTACK', 'HEADER_GOAL', 'PENALTY_GOAL'];

function totalCards(truth: MatchTruth): number { return truth.homeCards + truth.awayCards; }

function goalSequence(truth: MatchTruth, seed: string): readonly ('HOME' | 'AWAY')[] {
  const rng = createRng(deriveSeed(seed, 'goal-order'));
  const sequence: ('HOME' | 'AWAY')[] = [
    ...Array.from({ length: truth.homeGoals }, () => 'HOME' as const),
    ...Array.from({ length: truth.awayGoals }, () => 'AWAY' as const),
  ];
  for (let index = sequence.length - 1; index > 0; index -= 1) {
    const target = rng.integer(index + 1);
    [sequence[index], sequence[target]] = [sequence[target]!, sequence[index]!];
  }
  return sequence;
}

function earlyCopy(template: HighlightTemplate): Pick<MatchPresentationEvent, 'title' | 'commentary' | 'focus' | 'intensity'> {
  if (template === 'KEEPER_SAVE') return { title: 'BIG SAVE', commentary: 'The keeper gets a strong hand to it.', focus: 'HOME', intensity: 2 };
  if (template === 'SHOT_WIDE') return { title: 'JUST WIDE', commentary: 'The shot bends past the far post.', focus: 'AWAY', intensity: 1 };
  if (template === 'CROSSBAR') return { title: 'OFF THE BAR', commentary: 'The frame of the goal keeps it out.', focus: 'CENTER', intensity: 3 };
  return { title: 'VAR CHECK', commentary: 'The stadium waits. No goal given.', focus: 'VAR', intensity: 2 };
}

function goalCopy(template: HighlightTemplate, side: 'HOME' | 'AWAY', late: boolean): Pick<MatchPresentationEvent, 'title' | 'commentary' | 'focus' | 'intensity'> {
  if (late && template === 'LATE_EQUALIZER') return { title: 'LATE EQUALIZER', commentary: 'The stadium erupts. The score is level.', focus: side, intensity: 3 };
  if (late && template === 'LATE_WINNER') return { title: 'LATE WINNER', commentary: 'A final surge changes the match.', focus: side, intensity: 3 };
  if (template === 'HEADER_GOAL') return { title: 'HEADER — GOAL', commentary: 'A hard header beats the keeper.', focus: side, intensity: 3 };
  if (template === 'PENALTY_GOAL') return { title: 'PENALTY — GOAL', commentary: 'Low, clean and beyond the dive.', focus: side, intensity: 3 };
  return side === 'HOME'
    ? { title: 'HOME GOAL', commentary: 'A quick passing move opens the finish.', focus: 'HOME', intensity: 3 }
    : { title: 'AWAY GOAL', commentary: 'The counterattack cuts through the noise.', focus: 'AWAY', intensity: 3 };
}

export function buildMatchPresentation(truth: MatchTruth, rootSeed: string, fixtureKey: string): MatchPresentationPlan {
  const seed = deriveSeed(rootSeed, `match-presentation:${fixtureKey}`);
  const rng = createRng(seed);
  const events: MatchPresentationEvent[] = [{ minute: 0, template: 'KICKOFF', title: 'KICK OFF', commentary: 'The ticket is live.', homeGoals: 0, awayGoals: 0, cards: 0, focus: 'CENTER', intensity: 2, reveal: null, durationMs: 380 }];
  const sequence = goalSequence(truth, seed);
  if (sequence.length === 0) {
    const template = EARLY_TEMPLATES[rng.integer(EARLY_TEMPLATES.length)]!;
    events.push({ minute: 34, template, ...earlyCopy(template), homeGoals: 0, awayGoals: 0, cards: 0, reveal: null, durationMs: 620 });
  } else {
    const firstSide = sequence[0]!;
    const firstTemplate = GOAL_TEMPLATES[rng.integer(GOAL_TEMPLATES.length)]!;
    events.push({ minute: 27 + rng.integer(8), template: firstTemplate, ...goalCopy(firstTemplate, firstSide, false), homeGoals: firstSide === 'HOME' ? 1 : 0, awayGoals: firstSide === 'AWAY' ? 1 : 0, cards: 0, reveal: null, durationMs: 680 });
    if (sequence.length > 1) {
      const lastSide = sequence.at(-1)!;
      const lateTemplate: HighlightTemplate = truth.homeGoals === truth.awayGoals ? 'LATE_EQUALIZER' : 'LATE_WINNER';
      events.push({ minute: 62 + rng.integer(7), template: lateTemplate, ...goalCopy(lateTemplate, lastSide, true), homeGoals: truth.homeGoals, awayGoals: truth.awayGoals, cards: 0, reveal: null, durationMs: 720 });
    }
  }
  const finalCards = totalCards(truth);
  const publicCards = Math.max(0, finalCards - 1);
  const cardTemplate: HighlightTemplate = finalCards >= 6 && rng.integer(4) === 0 ? 'RED_CARD' : 'YELLOW_CARD';
  const cardMinute = sequence.length > 1 ? 69 : 54 + rng.integer(7);
  const scoreAtCards = events.filter((event) => event.minute <= cardMinute).sort((left, right) => left.minute - right.minute).at(-1);
  events.push({ minute: cardMinute, template: cardTemplate, title: cardTemplate === 'RED_CARD' ? 'RED CARD' : `${publicCards || 1} CARDS SHOWN`, commentary: cardTemplate === 'RED_CARD' ? 'A reckless challenge changes the mood.' : 'The referee is losing patience.', homeGoals: scoreAtCards?.homeGoals ?? 0, awayGoals: scoreAtCards?.awayGoals ?? 0, cards: publicCards, focus: 'REFEREE', intensity: cardTemplate === 'RED_CARD' ? 3 : 2, reveal: null, durationMs: 560 });
  events.push({ minute: 76, template: 'VAR_REVERSAL', title: 'RESULT CONFIRMED', commentary: 'The score line locks the Result prediction.', homeGoals: truth.homeGoals, awayGoals: truth.awayGoals, cards: publicCards, focus: 'VAR', intensity: 2, reveal: 'RESULT', durationMs: 430 });
  events.push({ minute: 80, template: sequence.length === 0 ? 'SCORELESS_CLOSE' : 'KEEPER_SAVE', title: 'GOALS CONFIRMED', commentary: sequence.length === 0 ? 'Neither side found a finish.' : 'The goal total is locked. Cards remain.', homeGoals: truth.homeGoals, awayGoals: truth.awayGoals, cards: publicCards, focus: 'CENTER', intensity: 2, reveal: 'GOALS', durationMs: 430 });
  const lateTemplate = EARLY_TEMPLATES[rng.integer(EARLY_TEMPLATES.length)]!;
  const lateCopy = earlyCopy(lateTemplate);
  events.push({ minute: 87, template: lateTemplate, title: lateCopy.title, commentary: 'One last flash. The Cards line is still exposed.', homeGoals: truth.homeGoals, awayGoals: truth.awayGoals, cards: publicCards, focus: lateCopy.focus, intensity: lateCopy.intensity, reveal: null, durationMs: 520 });
  events.push({ minute: 90, template: 'FULL_TIME', title: 'FULL TIME', commentary: 'The whistle closes the ticket.', homeGoals: truth.homeGoals, awayGoals: truth.awayGoals, cards: finalCards, focus: 'REFEREE', intensity: 3, reveal: 'CARDS', durationMs: 560 });
  events.sort((left, right) => left.minute - right.minute || (left.reveal ? 1 : -1));
  let revealedCards = 0;
  for (let index = 0; index < events.length; index += 1) {
    revealedCards = Math.max(revealedCards, events[index]!.cards);
    if (events[index]!.cards !== revealedCards) events[index] = { ...events[index]!, cards: revealedCards };
  }
  return { version: 1, events, durationMs: events.reduce((sum, event) => sum + event.durationMs, 0) };
}

export function publicPresentationFrame(plan: MatchPresentationPlan, index: number): PublicMatchFrame {
  const safeIndex = Math.max(0, Math.min(index, plan.events.length - 1));
  const event = plan.events[safeIndex]!;
  return { ...event, index: safeIndex, total: plan.events.length, final: safeIndex === plan.events.length - 1 };
}

function resultBand(home: number, away: number): 'HOME' | 'DRAW' | 'AWAY' { return home > away ? 'HOME' : away > home ? 'AWAY' : 'DRAW'; }
function inBand(reel: ReelId, selection: OutcomeId, home: number, away: number, cards: number): boolean {
  if (reel === 'RESULT') return selection === resultBand(home, away);
  const count = reel === 'GOALS' ? home + away : cards;
  if (selection === 'GOALS_0_1' || selection === 'CARDS_0_3') return count <= (reel === 'GOALS' ? 1 : 3);
  if (selection === 'GOALS_2_3' || selection === 'CARDS_4_5') return count >= (reel === 'GOALS' ? 2 : 4) && count <= (reel === 'GOALS' ? 3 : 5);
  return count >= (reel === 'GOALS' ? 4 : 6);
}

export function readPredictionStatus(reel: ReelId, selection: OutcomeId, frame: PublicMatchFrame): PredictionRead {
  const { homeGoals: home, awayGoals: away, cards } = frame;
  if (frame.final) return inBand(reel, selection, home, away, cards) ? { status: 'HIT', detail: 'Final prediction landed' } : { status: 'MISS', detail: 'Final prediction missed' };
  if (reel === 'RESULT') {
    const current = resultBand(home, away);
    if (selection === current) return { status: 'ON TRACK', detail: current === 'HOME' ? `Home leads ${home}–${away}` : current === 'AWAY' ? `Away leads ${away}–${home}` : `Level at ${home}–${away}` };
    return { status: home === away ? 'LIVE' : 'IN DANGER', detail: selection === 'DRAW' ? `Needs an equalizer · ${home}–${away}` : `${selection === 'HOME' ? 'Home' : 'Away'} needs the next goal` };
  }
  const count = reel === 'GOALS' ? home + away : cards;
  if (reel === 'GOALS') {
    if (selection === 'GOALS_0_1') return count <= 1 ? { status: 'ON TRACK', detail: `${count} of 0–1 goals` } : { status: 'IN DANGER', detail: `${count} goals · band passed` };
    if (selection === 'GOALS_2_3') return count < 2 ? { status: 'LIVE', detail: `${count} of 2–3 goals` } : count <= 3 ? { status: 'ON TRACK', detail: `${count} goals · in band` } : { status: 'IN DANGER', detail: `${count} goals · band passed` };
    return count >= 4 ? { status: 'ON TRACK', detail: `${count} goals · threshold hit` } : { status: 'LIVE', detail: `${count} goals · needs ${4 - count}` };
  }
  if (selection === 'CARDS_0_3') return count <= 3 ? { status: 'ON TRACK', detail: `${count} cards · under 4` } : { status: 'IN DANGER', detail: `${count} cards · band passed` };
  if (selection === 'CARDS_4_5') return count < 4 ? { status: 'LIVE', detail: `${count} cards · needs 4–5` } : count <= 5 ? { status: 'ON TRACK', detail: `${count} cards · in band` } : { status: 'IN DANGER', detail: `${count} cards · band passed` };
  return count >= 6 ? { status: 'ON TRACK', detail: `${count} cards · threshold hit` } : { status: 'LIVE', detail: `${count} cards · needs ${6 - count}` };
}
