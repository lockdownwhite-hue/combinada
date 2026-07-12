import { describe, expect, it } from 'vitest';
import { generateGame } from './game';
import { createTimelinePlan, revealTimeline, scoreOutcome } from './timeline';

describe('immutable match timeline', () => {
  it('is identical for the same seed and can differ for another seed', () => {
    const game = generateGame('timeline-a');
    const same = createTimelinePlan(game.seed, game.fecha, game.plannedResults);
    expect(createTimelinePlan(game.seed, game.fecha, game.plannedResults)).toEqual(same);
    const other = generateGame('timeline-b');
    expect(createTimelinePlan(other.seed, other.fecha, other.plannedResults)).not.toEqual(same);
  });

  it('does not receive or depend on boleto selections', () => {
    const game = generateGame('selection-isolation');
    const before = createTimelinePlan(game.seed, game.fecha, game.plannedResults);
    const unrelatedSelections = [
      { fixtureId: game.fecha.fixtures[0]!.id, outcome: 'LOCAL' },
      { fixtureId: game.fecha.fixtures[1]!.id, outcome: 'VISITANTE' },
    ];
    expect(unrelatedSelections).toHaveLength(2);
    expect(createTimelinePlan(game.seed, game.fecha, game.plannedResults)).toEqual(before);
  });

  it('reconciles each final score with its generated outcome', () => {
    const game = generateGame('score-truth');
    const plan = createTimelinePlan(game.seed, game.fecha, game.plannedResults);
    for (const match of plan.matches) {
      expect(scoreOutcome(...match.finalScore)).toBe(game.plannedResults[match.fixtureId]);
      expect(Object.isFrozen(match.events)).toBe(true);
    }
  });

  it('reveals no future events or final-result shortcut', () => {
    const game = generateGame('public-state');
    const plan = createTimelinePlan(game.seed, game.fecha, game.plannedResults);
    const snapshot = revealTimeline(plan, 4);
    for (const match of snapshot.matches) {
      expect(match.revealedEvents).toHaveLength(5);
      expect(match.revealedEvents.every((event) => event.minute <= snapshot.minute)).toBe(true);
      expect(match).not.toHaveProperty('finalScore');
      expect(match).not.toHaveProperty('finalOutcome');
    }
  });
});
