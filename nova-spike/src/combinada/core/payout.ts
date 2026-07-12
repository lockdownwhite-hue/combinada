import { COMBINADA_TUNING } from './tuning';
import { applyLineMultiplier } from './parlayLines';
import type { PlaySettlement, ReelId } from './types';

export interface SettlementInput {
  readonly hits: Readonly<Record<ReelId, boolean>>;
  readonly values: Readonly<Record<ReelId, number>>;
  readonly decision: 'NONE' | 'BANK' | 'HOLD';
  readonly protection?: number;
  readonly multiplier?: number;
  readonly bankOffer?: number;
  readonly parlayLineMultiplierBps?: number;
  readonly globalParlayMultiplierBps?: number;
  readonly marketMultipliers?: Readonly<Record<ReelId, number>>;
}

export interface BankOfferInput {
  readonly resultValue: number;
  readonly goalsValue: number;
  readonly cardsValue: number;
  readonly cardsTokens: number;
}

export function calculateBankOffer(input: BankOfferInput): number {
  const securedHits = input.resultValue + input.goalsValue;
  const perfect = (securedHits + input.cardsValue) * COMBINADA_TUNING.perfectParlayMultiplier;
  const publicFairValue = Math.floor(perfect * input.cardsTokens / 6 * COMBINADA_TUNING.bankFairValuePercent / 100);
  return Math.max(securedHits, publicFairValue);
}

export function calculateSettlement(input: SettlementInput): PlaySettlement {
  const marketMultipliers = input.marketMultipliers ?? { RESULT: 1, GOALS: 1, CARDS: 1 };
  const values = {
    RESULT: input.values.RESULT * marketMultipliers.RESULT,
    GOALS: input.values.GOALS * marketMultipliers.GOALS,
    CARDS: input.values.CARDS * marketMultipliers.CARDS,
  };
  const bankAmount = input.bankOffer ?? values.RESULT + values.GOALS;
  let payout: number;
  let kind: PlaySettlement['kind'];
  let perfecta = false;
  if (input.decision === 'BANK') {
    payout = bankAmount;
    kind = 'BANKED';
  } else if (input.decision === 'HOLD') {
    if (input.hits.CARDS) {
      const basePerfect = (values.RESULT + values.GOALS + values.CARDS) * (input.multiplier ?? COMBINADA_TUNING.perfectParlayMultiplier);
      payout = applyLineMultiplier(applyLineMultiplier(basePerfect, input.parlayLineMultiplierBps), input.globalParlayMultiplierBps);
      kind = 'PERFECT_PARLAY';
      perfecta = true;
    } else {
      payout = Math.max(0, Math.floor(input.protection ?? 0));
      kind = 'FAILED_HOLD';
    }
  } else {
    payout = (input.hits.RESULT ? values.RESULT : 0) + (input.hits.GOALS ? values.GOALS : 0) + (input.hits.CARDS ? values.CARDS : 0);
    kind = 'ORDINARY';
  }
  const hitValueSum = (input.hits.RESULT ? values.RESULT : 0) + (input.hits.GOALS ? values.GOALS : 0) + (input.hits.CARDS ? values.CARDS : 0);
  return { kind, hits: input.hits, values, bankAmount, payout, perfecta, triggers: [], layers: { baseValues: input.values, marketMultipliers, hitValueSum, basePerfectMultiplier: input.multiplier ?? COMBINADA_TUNING.perfectParlayMultiplier, parlayLineMultiplierBps: input.parlayLineMultiplierBps ?? 10_000, globalParlayMultiplierBps: input.globalParlayMultiplierBps ?? 10_000 } };
}
