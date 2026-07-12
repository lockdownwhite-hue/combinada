import { createRng, deriveSeed, shuffled } from './rng';
import type { Fecha, Fixture, Outcome } from './types';

export const TELE_CHECKPOINTS = Object.freeze([0, 14, 31, 41, 45, 57, 65, 73, 82, 88, 90] as const);

export type MatchEventType = 'INICIO' | 'OCASIÓN' | 'GOL' | 'TARJETA' | 'VAR' | 'DESCANSO' | 'FINAL';

export interface MatchEvent {
  readonly minute: number;
  readonly type: MatchEventType;
  readonly localScore: number;
  readonly visitanteScore: number;
}

export interface MatchPlan {
  readonly fixtureId: string;
  readonly localShortName: string;
  readonly visitanteShortName: string;
  readonly initialScore: readonly [0, 0];
  readonly events: readonly MatchEvent[];
  readonly finalScore: readonly [number, number];
  readonly finalOutcome: Outcome;
}

export interface TimelinePlan {
  readonly seed: string;
  readonly checkpoints: readonly number[];
  readonly matches: readonly MatchPlan[];
}

export interface PublicMatchSnapshot {
  readonly fixtureId: string;
  readonly localShortName: string;
  readonly visitanteShortName: string;
  readonly localScore: number;
  readonly visitanteScore: number;
  readonly isFinal: boolean;
  readonly currentEvent: MatchEventType;
  readonly revealedEvents: readonly MatchEvent[];
}

export interface PublicTimelineSnapshot {
  readonly minute: number;
  readonly checkpointIndex: number;
  readonly matches: readonly PublicMatchSnapshot[];
}

function outcomeFromScore(localScore: number, visitanteScore: number): Outcome {
  return localScore > visitanteScore ? 'LOCAL' : localScore < visitanteScore ? 'VISITANTE' : 'EMPATE';
}

function chooseFinalScore(outcome: Outcome, roll: () => number): readonly [number, number] {
  if (outcome === 'EMPATE') {
    const goals = roll() < 0.42 ? 0 : 1;
    return [goals, goals];
  }
  const winnerGoals = roll() < 0.58 ? 1 : 2;
  const loserGoals = winnerGoals === 2 && roll() < 0.38 ? 1 : 0;
  return outcome === 'LOCAL' ? [winnerGoals, loserGoals] : [loserGoals, winnerGoals];
}

function eventTypeForMinute(minute: number, roll: number): MatchEventType {
  if (minute === 0) return 'INICIO';
  if (minute === 45) return 'DESCANSO';
  if (minute === 90) return 'FINAL';
  if (roll < 0.18) return 'VAR';
  if (roll < 0.42) return 'TARJETA';
  return 'OCASIÓN';
}

function createMatchPlan(seed: string, fixture: Fixture, finalOutcome: Outcome): MatchPlan {
  const rng = createRng(deriveSeed(seed, `timeline:${fixture.id}`));
  const finalScore = chooseFinalScore(finalOutcome, () => rng.next());
  const scoringSides = shuffled([
    ...Array.from({ length: finalScore[0] }, () => 'LOCAL' as const),
    ...Array.from({ length: finalScore[1] }, () => 'VISITANTE' as const),
  ], rng);
  const goalMinutes = scoringSides.length === 0
    ? []
    : scoringSides.length === 1
      ? [rng.next() < 0.5 ? 31 : 82]
      : [31, ...[73, 82, 88].slice(0, scoringSides.length - 1)];
  let localScore = 0;
  let visitanteScore = 0;
  const events = TELE_CHECKPOINTS.map((minute) => {
    const goalIndex = goalMinutes.indexOf(minute);
    let type = eventTypeForMinute(minute, rng.next());
    if (goalIndex >= 0) {
      type = 'GOL';
      if (scoringSides[goalIndex] === 'LOCAL') localScore += 1;
      else visitanteScore += 1;
    }
    return Object.freeze({ minute, type, localScore, visitanteScore });
  });

  if (localScore !== finalScore[0] || visitanteScore !== finalScore[1]) {
    throw new Error('El plan de partido no reconcilia su marcador final.');
  }

  return Object.freeze({
    fixtureId: fixture.id,
    localShortName: fixture.local.shortName,
    visitanteShortName: fixture.visitante.shortName,
    initialScore: Object.freeze([0, 0] as const),
    events: Object.freeze(events),
    finalScore: Object.freeze(finalScore),
    finalOutcome: outcomeFromScore(...finalScore),
  });
}

export function createTimelinePlan(
  seed: string,
  fecha: Fecha,
  finalResults: Readonly<Record<string, Outcome>>,
): TimelinePlan {
  const matches = fecha.fixtures.map((fixture) => {
    const finalOutcome = finalResults[fixture.id];
    if (finalOutcome === undefined) throw new Error(`Falta resultado para ${fixture.id}.`);
    return createMatchPlan(seed, fixture, finalOutcome);
  });
  return Object.freeze({
    seed: deriveSeed(seed, 'timeline'),
    checkpoints: TELE_CHECKPOINTS,
    matches: Object.freeze(matches),
  });
}

export function revealTimeline(plan: TimelinePlan, checkpointIndex: number): PublicTimelineSnapshot {
  if (!Number.isInteger(checkpointIndex) || checkpointIndex < 0 || checkpointIndex >= plan.checkpoints.length) {
    throw new RangeError('Checkpoint de La Tele inválido.');
  }
  return Object.freeze({
    minute: plan.checkpoints[checkpointIndex]!,
    checkpointIndex,
    matches: Object.freeze(plan.matches.map((match) => {
      const revealedEvents = match.events.slice(0, checkpointIndex + 1);
      const current = revealedEvents.at(-1)!;
      return Object.freeze({
        fixtureId: match.fixtureId,
        localShortName: match.localShortName,
        visitanteShortName: match.visitanteShortName,
        localScore: current.localScore,
        visitanteScore: current.visitanteScore,
        isFinal: current.type === 'FINAL',
        currentEvent: current.type,
        revealedEvents: Object.freeze(revealedEvents),
      });
    })),
  });
}

export function scoreOutcome(localScore: number, visitanteScore: number): Outcome {
  return outcomeFromScore(localScore, visitanteScore);
}
