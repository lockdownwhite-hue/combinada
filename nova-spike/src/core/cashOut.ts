import { scoreOutcome } from './timeline';
import type { Outcome } from './types';

export const CASH_OUT_TUNING = Object.freeze({
  opportunityStartMinute: 50,
  fallbackMinute: 65,
  minimumEligibleStakeFraction: 0.6,
  minimumEligiblePayoutFraction: 0.06,
  fallbackRescueStakeFraction: 0.7,
  houseFactor: 0.9,
  maximumPayoutFraction: 0.84,
  leadingProgressWeight: 0.92,
  drawHoldingProgressWeight: 0.82,
  openProgressPenalty: 0.18,
  threatenedTimeWeight: 1.1,
  threatenedFloor: 0.05,
});

export interface PublicCashOutLeg {
  readonly selection: Outcome;
  readonly lockedProbability: number;
  readonly localScore: number;
  readonly visitanteScore: number;
  readonly isFinal: boolean;
}

export interface CashOutQuoteInput {
  readonly minute: number;
  readonly stake: number;
  readonly potentialReturn: number;
  readonly legs: readonly PublicCashOutLeg[];
}

export interface CashOutQuote {
  readonly amount: number;
  readonly unresolvedLegs: number;
  readonly reason: 'DOS PATAS VAN A FAVOR' | 'UNA PATA SIGUE ABIERTA' | 'UNA PATA ESTÁ EN RIESGO';
}

export interface CashOutOpportunity {
  readonly shouldOffer: boolean;
  readonly isFallback: boolean;
  readonly quote: CashOutQuote;
}

function clampChance(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function estimatePublicLegChance(leg: PublicCashOutLeg, minute: number): number {
  const publicOutcome = scoreOutcome(leg.localScore, leg.visitanteScore);
  if (leg.isFinal) return publicOutcome === leg.selection ? 1 : 0;

  const progress = clampChance(minute / 90);
  const remaining = 1 - progress;
  const goalDifference = Math.abs(leg.localScore - leg.visitanteScore);

  if (publicOutcome === leg.selection) {
    const weight = leg.selection === 'EMPATE'
      ? CASH_OUT_TUNING.drawHoldingProgressWeight
      : CASH_OUT_TUNING.leadingProgressWeight + Math.max(0, goalDifference - 1) * 0.04;
    return clampChance(leg.lockedProbability + (1 - leg.lockedProbability) * progress * weight);
  }

  const isOpen = publicOutcome === 'EMPATE' && leg.selection !== 'EMPATE';
  if (isOpen) {
    return clampChance(leg.lockedProbability * (1 - progress * CASH_OUT_TUNING.openProgressPenalty));
  }

  const recoveryWindow = remaining * CASH_OUT_TUNING.threatenedTimeWeight + CASH_OUT_TUNING.threatenedFloor;
  return clampChance(leg.lockedProbability * recoveryWindow / Math.max(1, goalDifference));
}

function quoteReason(legs: readonly PublicCashOutLeg[]): CashOutQuote['reason'] {
  const unresolved = legs.filter((leg) => !leg.isFinal);
  const favorable = unresolved.filter((leg) => scoreOutcome(leg.localScore, leg.visitanteScore) === leg.selection).length;
  const threatened = unresolved.filter((leg) => {
    const current = scoreOutcome(leg.localScore, leg.visitanteScore);
    return current !== leg.selection && !(current === 'EMPATE' && leg.selection !== 'EMPATE');
  }).length;
  if (favorable >= 2) return 'DOS PATAS VAN A FAVOR';
  if (threatened > 0) return 'UNA PATA ESTÁ EN RIESGO';
  return 'UNA PATA SIGUE ABIERTA';
}

export function quoteCashOut(input: CashOutQuoteInput): CashOutQuote {
  if (input.legs.length === 0 || input.potentialReturn < 0 || input.stake < 0) {
    throw new RangeError('Datos de Cash Out inválidos.');
  }
  const conditionalChance = input.legs.reduce(
    (chance, leg) => chance * estimatePublicLegChance(leg, input.minute),
    1,
  );
  const raw = Math.ceil(input.potentialReturn * conditionalChance * CASH_OUT_TUNING.houseFactor);
  // A late fallback is the Casa buying back a still-live ticket, not a hidden
  // prediction. It guarantees a useful partial rescue without ever making the
  // player whole or consulting the immutable future.
  const fallbackRescue = input.minute >= CASH_OUT_TUNING.fallbackMinute
    ? Math.ceil(input.stake * CASH_OUT_TUNING.fallbackRescueStakeFraction)
    : 0;
  const maximum = Math.floor(input.potentialReturn * CASH_OUT_TUNING.maximumPayoutFraction);
  const amount = Math.max(0, Math.min(input.potentialReturn, maximum, Math.max(raw, fallbackRescue)));
  return Object.freeze({
    amount,
    unresolvedLegs: input.legs.filter((leg) => !leg.isFinal).length,
    reason: quoteReason(input.legs),
  });
}

export function evaluateCashOutOpportunity(input: CashOutQuoteInput): CashOutOpportunity {
  const quote = quoteCashOut(input);
  const requiredUnresolved = input.legs.length === 3 ? 2 : 1;
  const noDeadLegs = input.legs.every((leg) => (
    !leg.isFinal || scoreOutcome(leg.localScore, leg.visitanteScore) === leg.selection
  ));
  const enoughPublicState = input.minute >= CASH_OUT_TUNING.opportunityStartMinute
    && quote.unresolvedLegs >= requiredUnresolved
    && noDeadLegs;
  const usefulAmount = quote.amount >= Math.ceil(input.stake * CASH_OUT_TUNING.minimumEligibleStakeFraction)
    && quote.amount >= Math.ceil(input.potentialReturn * CASH_OUT_TUNING.minimumEligiblePayoutFraction);
  const isFallback = enoughPublicState && input.minute >= CASH_OUT_TUNING.fallbackMinute;

  return Object.freeze({
    shouldOffer: enoughPublicState && (usefulAmount || isFallback),
    isFallback,
    quote,
  });
}
