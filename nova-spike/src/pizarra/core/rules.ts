import { cabalaDefinition } from './cabalas';
import { principalPattern } from './patterns';
import { PIZARRA_TUNING } from './tuning';
import type {
  CabalaTrigger,
  CashOutQuote,
  CashOutSettlement,
  JugadaNumber,
  JugadaSettlement,
  JugadaTruthPlan,
  LockedJugada,
  LockedJugadaLeg,
  PresentationSpeed,
  PizarraBoard,
  PizarraSelection,
  ResolvedLeg,
  RevealState,
} from './types';

export type PizarraRuleErrorCode =
  | 'INVALID_LEG_COUNT'
  | 'DUPLICATE_FIXTURE'
  | 'UNKNOWN_FIXTURE'
  | 'PLAN_MISMATCH'
  | 'INVALID_REVEAL_STATE'
  | 'CASH_OUT_UNAVAILABLE';

export class PizarraRuleError extends Error {
  constructor(readonly code: PizarraRuleErrorCode, message: string) {
    super(message);
    this.name = 'PizarraRuleError';
  }
}

function roundedScore(value: number): number {
  return Math.round(value);
}

export function calculateOutcomeValue(board: PizarraBoard, selection: PizarraSelection): number {
  const fixture = board.fixtures.find((candidate) => candidate.id === selection.fixtureId);
  if (!fixture) {
    throw new PizarraRuleError('UNKNOWN_FIXTURE', `Unknown fixture ${selection.fixtureId}.`);
  }
  return fixture.markets[selection.outcome].value;
}

export function createJugada(
  board: PizarraBoard,
  number: JugadaNumber,
  selections: readonly PizarraSelection[],
): LockedJugada {
  if (selections.length !== 3) {
    throw new PizarraRuleError('INVALID_LEG_COUNT', 'A Jugada requires exactly three legs.');
  }
  if (new Set(selections.map((selection) => selection.fixtureId)).size !== 3) {
    throw new PizarraRuleError(
      'DUPLICATE_FIXTURE',
      'Every Jugada leg must come from a different fixture.',
    );
  }

  const legs = selections.map((selection, index): LockedJugadaLeg => {
    const fixture = board.fixtures.find((candidate) => candidate.id === selection.fixtureId);
    if (!fixture) {
      throw new PizarraRuleError('UNKNOWN_FIXTURE', `Unknown fixture ${selection.fixtureId}.`);
    }
    const market = fixture.markets[selection.outcome];
    return {
      ...selection,
      order: (index + 1) as 1 | 2 | 3,
      value: market.value,
      tokens: market.tokens,
      risk: market.risk,
    };
  });
  const pattern = principalPattern(board, selections);
  const sum = legs.reduce((total, leg) => total + leg.value, 0);
  return {
    schemaVersion: 1,
    boardSeed: board.seed,
    number,
    activeCabalaId: board.activeCabalaId,
    legs,
    principalPattern: pattern,
    perfectPotentialScore: roundedScore(
      sum * (pattern?.multiplier ?? 1) * PIZARRA_TUNING.perfectaMultiplier,
    ),
  };
}

function cabalaScoringTrigger(jugada: LockedJugada, multiplier: number): CabalaTrigger {
  const definition = cabalaDefinition('BOLETO_GRAPADO');
  return {
    cabalaId: definition.id,
    cabalaName: definition.name,
    kind: 'SCORING',
    message: `BOLETO GRAPADO · PATRÓN ${jugada.principalPattern!.multiplier} → ${multiplier}`,
    affectedFixtureIds: jugada.legs.map((leg) => leg.fixtureId),
    before: jugada.principalPattern!.multiplier,
    after: multiplier,
  };
}

function preservedBrokenPatternMultiplier(jugada: LockedJugada): number | null {
  if (jugada.principalPattern === null || jugada.activeCabalaId !== 'BOLETO_GRAPADO') return null;
  const definition = cabalaDefinition('BOLETO_GRAPADO');
  const fraction = definition.effect.kind === 'PRESERVE_BROKEN_PATTERN'
    ? definition.effect.multiplierFraction
    : PIZARRA_TUNING.boletoGrapadoFraction;
  return Math.min(
    PIZARRA_TUNING.boletoGrapadoMaximumMultiplier,
    Math.max(
      PIZARRA_TUNING.boletoGrapadoMinimumMultiplier,
      jugada.principalPattern.multiplier * fraction,
    ),
  );
}

/** Presentation speed is accepted only to make the non-gameplay boundary explicit. */
export function settleJugada(
  jugada: LockedJugada,
  plan: JugadaTruthPlan,
  _speed: PresentationSpeed = 1,
): JugadaSettlement {
  if (plan.number !== jugada.number) {
    throw new PizarraRuleError('PLAN_MISMATCH', 'Truth plan belongs to another Jugada.');
  }
  const legs: ResolvedLeg[] = jugada.legs.map((leg) => {
    const result = plan.results.find((candidate) => candidate.fixtureId === leg.fixtureId);
    if (!result) {
      throw new PizarraRuleError('PLAN_MISMATCH', `Truth plan lacks fixture ${leg.fixtureId}.`);
    }
    const hit = result.outcome === leg.outcome;
    return {
      ...leg,
      actualOutcome: result.outcome,
      hit,
      scoredValue: hit ? leg.value : 0,
    };
  });
  const hitCount = legs.filter((leg) => leg.hit).length;
  const failedCount = legs.length - hitCount;
  const hitValueSum = legs.reduce((total, leg) => total + leg.scoredValue, 0);
  const perfecta = hitCount === 3;
  const hasPattern = jugada.principalPattern !== null;
  const grapado =
    hasPattern && failedCount === 1 && jugada.activeCabalaId === 'BOLETO_GRAPADO';
  const grapadoMultiplier = preservedBrokenPatternMultiplier(jugada);
  const appliedPatternMultiplier = perfecta && hasPattern
    ? jugada.principalPattern!.multiplier
    : grapado
      ? grapadoMultiplier!
      : 1;
  const patternStatus = !hasPattern
    ? 'NONE'
    : perfecta
      ? 'ACTIVE'
      : grapado
        ? 'GRAPADO'
        : 'BROKEN';
  const perfectaMultiplier = perfecta ? PIZARRA_TUNING.perfectaMultiplier : 1;
  const triggers = grapado ? [cabalaScoringTrigger(jugada, appliedPatternMultiplier)] : [];

  return {
    status: 'SCORED',
    legs,
    hitCount,
    hitValueSum,
    patternStatus,
    appliedPatternMultiplier,
    perfecta,
    perfectaMultiplier,
    totalScore: roundedScore(hitValueSum * appliedPatternMultiplier * perfectaMultiplier),
    triggers,
  };
}

export function quoteCashOut(
  jugada: LockedJugada,
  revealStates: readonly RevealState[],
): CashOutQuote {
  if (revealStates.length !== 3) {
    throw new PizarraRuleError(
      'INVALID_REVEAL_STATE',
      'Cash Out requires exactly three reveal states.',
    );
  }
  if (
    revealStates[0] !== 'HIT' ||
    revealStates[1] !== 'HIT' ||
    revealStates[2] !== 'UNRESOLVED'
  ) {
    return { available: false, reason: 'NEEDS_TWO_HITS_AND_ONE_UNRESOLVED' };
  }
  const successfulLegValue = jugada.legs[0]!.value + jugada.legs[1]!.value;
  const preservedMultiplier = preservedBrokenPatternMultiplier(jugada) ?? 1;
  const missScore = roundedScore(successfulLegValue * preservedMultiplier);
  const lastLegProbability = jugada.legs[2]!.tokens / PIZARRA_TUNING.probabilityTokensPerFixture;
  const chasePotentialScore = jugada.perfectPotentialScore;
  const futureUpside = Math.max(0, chasePotentialScore - missScore);
  const publicFutureValue = Math.floor(
    futureUpside * lastLegProbability * PIZARRA_TUNING.cashOutFutureShare,
  );
  const maximumOffer = Math.max(
    missScore,
    Math.floor(chasePotentialScore * PIZARRA_TUNING.cashOutMaximumReturnRatio),
  );
  const bankedNow = Math.max(
    missScore,
    Math.min(chasePotentialScore - 1, maximumOffer, missScore + publicFutureValue),
  );
  return {
    available: true,
    bankedNow,
    successfulLegValue,
    missScore,
    futureValueSold: bankedNow - missScore,
    upsideOverOffer: chasePotentialScore - bankedNow,
    patternStatus: jugada.principalPattern ? 'CHASE_ACTIVE' : 'NONE',
    chasePotentialScore,
    lastLegTokens: jugada.legs[2]!.tokens,
  };
}

export function acceptCashOut(quote: CashOutQuote): CashOutSettlement {
  if (!quote.available) {
    throw new PizarraRuleError('CASH_OUT_UNAVAILABLE', 'This Jugada has no Cash Out offer.');
  }
  return { status: 'CASHED_OUT', creditedScore: quote.bankedNow, lockedAtLeg: 2 };
}
