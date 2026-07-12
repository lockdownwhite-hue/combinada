import { describe, expect, it } from 'vitest';
import { CLUBS } from '../content/clubs';
import { createFixture, generateBaseBags } from './reels';
import { calculateBankOffer, calculateSettlement } from './payout';
import { hitValue } from './tuning';
import { planTruth } from './truth';
import { REEL_IDS, type Selections } from './types';

describe('Combinada reel and truth core', () => {
  it('generates deterministic six-token bags with selectable outcomes', () => {
    const first = generateBaseBags(CLUBS[0]!, CLUBS[19]!);
    const second = generateBaseBags(CLUBS[0]!, CLUBS[19]!);
    expect(second).toEqual(first);
    for (const bag of first) {
      expect(bag.outcomes.reduce((sum, outcome) => sum + outcome.tokens, 0)).toBe(6);
      expect(bag.outcomes.every((outcome) => outcome.tokens >= 1)).toBe(true);
    }
  });

  it('locks coherent truth independently from player selections', () => {
    const fixture = createFixture('truth-seed', 0, CLUBS[0]!, CLUBS[19]!);
    const truth = planTruth(fixture, 'truth-seed', 0);
    const choicesA: Selections = { RESULT: 'HOME', GOALS: 'GOALS_4_PLUS', CARDS: 'CARDS_6_PLUS' };
    const choicesB: Selections = { RESULT: 'AWAY', GOALS: 'GOALS_0_1', CARDS: 'CARDS_0_3' };
    expect(planTruth(fixture, 'truth-seed', 0)).toEqual(truth);
    expect(choicesA).not.toEqual(choicesB);
    expect(truth.homeGoals + truth.awayGoals).toSatisfy((total: number) => {
      if (truth.goals === 'GOALS_0_1') return total <= 1;
      if (truth.goals === 'GOALS_2_3') return total >= 2 && total <= 3;
      return total >= 4;
    });
    expect(truth.result === 'HOME' ? truth.homeGoals > truth.awayGoals : truth.result === 'AWAY' ? truth.awayGoals > truth.homeGoals : truth.homeGoals === truth.awayGoals).toBe(true);
    expect(truth.homeCards + truth.awayCards).toSatisfy((total: number) => {
      if (truth.cards === 'CARDS_0_3') return total <= 3;
      if (truth.cards === 'CARDS_4_5') return total >= 4 && total <= 5;
      return total >= 6;
    });
  });

  it('matches ordinary, Bank, Perfect Parlay, and failed Hold examples', () => {
    const values = { RESULT: 2, GOALS: 8, CARDS: 4 } as const;
    expect(calculateSettlement({ hits: { RESULT: false, GOALS: true, CARDS: true }, values, decision: 'NONE' }).payout).toBe(12);
    expect(calculateSettlement({ hits: { RESULT: true, GOALS: true, CARDS: false }, values, decision: 'BANK' }).payout).toBe(10);
    expect(calculateSettlement({ hits: { RESULT: true, GOALS: true, CARDS: true }, values, decision: 'HOLD' }).payout).toBe(42);
    expect(calculateSettlement({ hits: { RESULT: true, GOALS: true, CARDS: false }, values, decision: 'HOLD' }).payout).toBe(0);
  });

  it('keeps longshots volatile without giving them automatic expected-value dominance', () => {
    expect([1, 2, 3, 4, 5].map(hitValue)).toEqual([14, 7, 3, 2, 1]);
    expect(hitValue(1) / 6).toBeLessThanOrEqual(hitValue(2) * 2 / 6);
    expect(hitValue(1)).toBeGreaterThan(hitValue(2));
  });

  it('prices Bank from the public Cards bag so Bank and Hold trade places by context', () => {
    const commonCards = calculateBankOffer({ resultValue: 4, goalsValue: 4, cardsValue: 1, cardsTokens: 5 });
    const longshotCards = calculateBankOffer({ resultValue: 4, goalsValue: 4, cardsValue: 14, cardsTokens: 1 });
    expect(commonCards).toBeGreaterThan(8);
    expect(longshotCards).toBe(11);
    expect(commonCards).toBeLessThan((4 + 4 + 1) * 3);
  });

  it('uses all three reels exactly once', () => {
    expect(REEL_IDS).toEqual(['RESULT', 'GOALS', 'CARDS']);
  });
});
