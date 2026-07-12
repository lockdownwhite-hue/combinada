import { describe, expect, it } from 'vitest';
import type { MatchTruth } from '../core/types';
import { HIGHLIGHT_TEMPLATES, buildMatchPresentation, publicPresentationFrame, readPredictionStatus, type PublicMatchFrame } from './matchPresentation';

const truth: MatchTruth = { result: 'HOME', goals: 'GOALS_2_3', cards: 'CARDS_4_5', homeGoals: 2, awayGoals: 1, homeCards: 3, awayCards: 2 };

describe('football match presentation plan', () => {
  it('provides a varied highlight library and deterministic coherent plan', () => {
    expect(HIGHLIGHT_TEMPLATES.length).toBeGreaterThanOrEqual(13);
    const first = buildMatchPresentation(truth, 'LIVE-SEED', 'ARS-CHE');
    const same = buildMatchPresentation(truth, 'LIVE-SEED', 'ARS-CHE');
    const other = buildMatchPresentation(truth, 'OTHER-SEED', 'ARS-CHE');
    expect(first).toEqual(same);
    expect(other.events.map((event) => event.template)).not.toEqual(first.events.map((event) => event.template));
    expect(first.durationMs).toBeGreaterThanOrEqual(3_000);
    expect(first.durationMs).toBeLessThanOrEqual(7_000);
  });

  it('reaches locked truth monotonically and reveals predictions in fixed order', () => {
    const plan = buildMatchPresentation(truth, 'COHERENT', 'ARS-CHE');
    let previousGoals = 0; let previousCards = 0;
    for (const event of plan.events) {
      const goals = event.homeGoals + event.awayGoals;
      expect(goals).toBeGreaterThanOrEqual(previousGoals);
      expect(event.cards).toBeGreaterThanOrEqual(previousCards);
      previousGoals = goals; previousCards = event.cards;
    }
    expect(plan.events.flatMap((event) => event.reveal ? [event.reveal] : [])).toEqual(['RESULT', 'GOALS', 'CARDS']);
    expect(plan.events.at(-1)).toMatchObject({ homeGoals: 2, awayGoals: 1, cards: 5, minute: 90, reveal: 'CARDS' });
  });

  it('publishes one frame without future events or a final-result shortcut', () => {
    const plan = buildMatchPresentation(truth, 'PUBLIC', 'ARS-CHE');
    const frame = publicPresentationFrame(plan, 2);
    expect(JSON.stringify(frame)).not.toContain('events');
    expect(JSON.stringify(frame)).not.toContain('finalResult');
    expect(frame.index).toBe(2);
  });

  it('classifies Result, Goals and Cards from current public match state', () => {
    const frame: PublicMatchFrame = { index: 2, total: 8, minute: 62, template: 'YELLOW_CARD', title: 'BOOKED', commentary: 'Late tackle.', homeGoals: 1, awayGoals: 0, cards: 3, focus: 'REFEREE', intensity: 1, reveal: null, durationMs: 900, final: false };
    expect(readPredictionStatus('RESULT', 'HOME', frame)).toMatchObject({ status: 'ON TRACK', detail: 'Home leads 1–0' });
    expect(readPredictionStatus('RESULT', 'AWAY', frame)).toMatchObject({ status: 'IN DANGER' });
    expect(readPredictionStatus('GOALS', 'GOALS_2_3', frame)).toMatchObject({ status: 'LIVE', detail: '1 of 2–3 goals' });
    expect(readPredictionStatus('CARDS', 'CARDS_4_5', frame)).toMatchObject({ status: 'LIVE', detail: '3 cards · needs 4–5' });
  });
});
