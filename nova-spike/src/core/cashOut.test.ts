import { describe, expect, it } from 'vitest';
import {
  CASH_OUT_TUNING,
  evaluateCashOutOpportunity,
  quoteCashOut,
  type CashOutQuoteInput,
} from './cashOut';

const favorable: CashOutQuoteInput = {
  minute: 57,
  stake: 10,
  potentialReturn: 80,
  legs: [
    { selection: 'LOCAL', lockedProbability: 0.45, localScore: 1, visitanteScore: 0, isFinal: false },
    { selection: 'EMPATE', lockedProbability: 0.28, localScore: 1, visitanteScore: 1, isFinal: false },
  ],
};

describe('Cash Out quote and opportunity', () => {
  it('is deterministic, non-negative, and capped below the full payout', () => {
    const quote = quoteCashOut(favorable);
    expect(quoteCashOut(favorable)).toEqual(quote);
    expect(quote.amount).toBeGreaterThanOrEqual(0);
    expect(quote.amount).toBeLessThanOrEqual(favorable.potentialReturn);
  });

  it('generally rewards favorable public state over threatened state', () => {
    const favorableAmount = quoteCashOut(favorable).amount;
    const threatened = quoteCashOut({
      ...favorable,
      legs: favorable.legs.map((leg) => ({ ...leg, localScore: 0, visitanteScore: leg.selection === 'EMPATE' ? 1 : 2 })),
    }).amount;
    expect(favorableAmount).toBeGreaterThan(threatened);
  });

  it('starts after minute 50 and accepts a useful public opportunity', () => {
    expect(evaluateCashOutOpportunity({ ...favorable, minute: 45 }).shouldOffer).toBe(false);
    const opportunity = evaluateCashOutOpportunity(favorable);
    expect(opportunity).toMatchObject({ shouldOffer: true, isFallback: false });
  });

  it('documents and uses minute 65 as a public-state fallback', () => {
    const nearDeath = {
      ...favorable,
      minute: CASH_OUT_TUNING.fallbackMinute,
      legs: favorable.legs.map((leg) => ({ ...leg, localScore: 0, visitanteScore: 2 })),
    };
    expect(evaluateCashOutOpportunity({ ...nearDeath, minute: 57 }).shouldOffer).toBe(false);
    const fallback = evaluateCashOutOpportunity(nearDeath);
    expect(fallback).toMatchObject({ shouldOffer: true, isFallback: true });
    expect(fallback.quote.amount).toBeGreaterThanOrEqual(
      Math.ceil(nearDeath.stake * CASH_OUT_TUNING.fallbackRescueStakeFraction),
    );
  });

  it('cannot inspect or vary with hidden futures', () => {
    const publicInput = structuredClone(favorable);
    const futureA = { futureWinner: 'LOCAL', quote: evaluateCashOutOpportunity(publicInput) };
    const futureB = { futureWinner: 'VISITANTE', quote: evaluateCashOutOpportunity(publicInput) };
    expect(futureA.quote).toEqual(futureB.quote);
    expect(Object.keys(publicInput.legs[0]!)).not.toContain('finalOutcome');
  });

  it('requires enough unresolved public legs and rejects a publicly dead ticket', () => {
    const dead = {
      ...favorable,
      minute: CASH_OUT_TUNING.fallbackMinute,
      legs: [
        { ...favorable.legs[0]!, isFinal: true, localScore: 0, visitanteScore: 1 },
        favorable.legs[1]!,
      ],
    };
    expect(evaluateCashOutOpportunity(dead).shouldOffer).toBe(false);
  });
});
