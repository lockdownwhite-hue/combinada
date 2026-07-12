import { createRng, deriveSeed } from '../../core/rng';
import {
  PIZARRA_OUTCOMES,
  createJugada,
  generatePizarraBoard,
  planJugadaTruth,
  principalPattern,
  settleJugada,
  type JugadaNumber,
  type PatternId,
  type PizarraBoard,
  type PizarraSelection,
  type RiskClass,
} from '../core';

const BOARD_COUNT = 3_000;
const JUGADAS_PER_BOARD = 3;

const STRATEGIES = [
  'safe-heavy',
  'medium-heavy',
  'risky-heavy',
  'random',
  'pattern-aware',
] as const;

type Strategy = (typeof STRATEGIES)[number];
type PatternBucket = PatternId | 'NONE';

interface Candidate {
  readonly selections: readonly PizarraSelection[];
  readonly risks: readonly RiskClass[];
  readonly tokens: readonly number[];
  readonly values: readonly number[];
  readonly pattern: PatternBucket;
  readonly patternMultiplier: number;
  readonly perfectPotential: number;
  readonly baseExpectedScore: number;
  readonly exactExpectedScore: number;
  readonly key: string;
}

interface Accumulator {
  readonly scores: number[];
  readonly fechaScores: number[];
  readonly roleSelections: Record<RiskClass, number>;
  readonly patternSelections: Record<PatternBucket, number>;
  perfectaCount: number;
  zeroCount: number;
  targetSuccessCount: number;
  perfectPotentialTotal: number;
  exactExpectedTotal: number;
}

interface StrategyMetrics {
  readonly meanScore: number;
  readonly meanPublicExpectedScore: number;
  readonly zeroRatePercent: number;
  readonly perfectaRatePercent: number;
  readonly p90Score: number;
  readonly p99Score: number;
  readonly maximumScore: number;
  readonly meanPerfectPotential: number;
  readonly meanFechaScore: number;
  readonly targetSuccessPercent: number;
  readonly roleSelectionPercent: Readonly<Record<RiskClass, number>>;
  readonly patternSelectionPercent: Readonly<Record<PatternBucket, number>>;
}

function emptyAccumulator(): Accumulator {
  return {
    scores: [],
    fechaScores: [],
    roleSelections: { SAFE: 0, MEDIUM: 0, RISKY: 0 },
    patternSelections: {
      NONE: 0,
      FORTIN: 0,
      TRIDENTE: 0,
      CONTRA_LA_CASA: 0,
      ESCALERA_DE_CUOTA: 0,
      MUFA_TOTAL: 0,
    },
    perfectaCount: 0,
    zeroCount: 0,
    targetSuccessCount: 0,
    perfectPotentialTotal: 0,
    exactExpectedTotal: 0,
  };
}

function exactExpectedScore(
  tokens: readonly number[],
  values: readonly number[],
  patternMultiplier: number,
): number {
  let expected = 0;

  for (let hitMask = 0; hitMask < 8; hitMask += 1) {
    let probability = 1;
    let hitValue = 0;
    let hitCount = 0;

    for (let legIndex = 0; legIndex < 3; legIndex += 1) {
      const hitProbability = tokens[legIndex]! / 6;
      const hit = (hitMask & (1 << legIndex)) !== 0;
      probability *= hit ? hitProbability : 1 - hitProbability;
      if (hit) {
        hitCount += 1;
        hitValue += values[legIndex]!;
      }
    }

    const score = hitCount === 3
      ? Math.round(hitValue * patternMultiplier * 2)
      : hitValue;
    expected += probability * score;
  }

  return expected;
}

function enumerateCandidates(board: PizarraBoard): readonly Candidate[] {
  const candidates: Candidate[] = [];

  for (let first = 0; first < board.fixtures.length - 2; first += 1) {
    for (let second = first + 1; second < board.fixtures.length - 1; second += 1) {
      for (let third = second + 1; third < board.fixtures.length; third += 1) {
        const fixtures = [
          board.fixtures[first]!,
          board.fixtures[second]!,
          board.fixtures[third]!,
        ];

        for (const firstOutcome of PIZARRA_OUTCOMES) {
          for (const secondOutcome of PIZARRA_OUTCOMES) {
            for (const thirdOutcome of PIZARRA_OUTCOMES) {
              const outcomes = [firstOutcome, secondOutcome, thirdOutcome] as const;
              const selections = fixtures.map((fixture, index) => ({
                fixtureId: fixture.id,
                outcome: outcomes[index]!,
              }));
              const markets = fixtures.map((fixture, index) => fixture.markets[outcomes[index]!]);
              const pattern = principalPattern(board, selections);
              const tokens = markets.map((market) => market.tokens);
              const values = markets.map((market) => market.value);
              const patternMultiplier = pattern?.multiplier ?? 1;
              const valueSum = values.reduce((sum, value) => sum + value, 0);

              candidates.push({
                selections,
                risks: markets.map((market) => market.risk),
                tokens,
                values,
                pattern: pattern?.id ?? 'NONE',
                patternMultiplier,
                perfectPotential: Math.round(valueSum * patternMultiplier * 2),
                baseExpectedScore: markets.reduce(
                  (sum, market) => sum + market.value * market.tokens / 6,
                  0,
                ),
                exactExpectedScore: exactExpectedScore(tokens, values, patternMultiplier),
                key: selections
                  .map((selection) => `${selection.fixtureId}:${selection.outcome}`)
                  .join('|'),
              });
            }
          }
        }
      }
    }
  }

  return candidates;
}

function roleCount(candidate: Candidate, role: RiskClass): number {
  return candidate.risks.filter((risk) => risk === role).length;
}

function descending(left: number, right: number): number {
  return right - left;
}

function compareCandidates(left: Candidate, right: Candidate, strategy: Strategy): number {
  if (strategy === 'safe-heavy') {
    return descending(roleCount(left, 'SAFE'), roleCount(right, 'SAFE'))
      || descending(
        left.tokens.reduce((sum, tokens) => sum + tokens, 0),
        right.tokens.reduce((sum, tokens) => sum + tokens, 0),
      )
      || descending(left.baseExpectedScore, right.baseExpectedScore)
      || left.key.localeCompare(right.key);
  }

  if (strategy === 'medium-heavy') {
    return descending(roleCount(left, 'MEDIUM'), roleCount(right, 'MEDIUM'))
      || roleCount(left, 'RISKY') - roleCount(right, 'RISKY')
      || descending(left.baseExpectedScore, right.baseExpectedScore)
      || descending(left.tokens.reduce((sum, tokens) => sum + tokens, 0), right.tokens.reduce((sum, tokens) => sum + tokens, 0))
      || left.key.localeCompare(right.key);
  }

  if (strategy === 'risky-heavy') {
    return descending(roleCount(left, 'RISKY'), roleCount(right, 'RISKY'))
      || descending(left.perfectPotential, right.perfectPotential)
      || left.key.localeCompare(right.key);
  }

  return descending(left.exactExpectedScore, right.exactExpectedScore)
    || descending(left.perfectPotential, right.perfectPotential)
    || left.key.localeCompare(right.key);
}

function chooseCandidate(
  candidates: readonly Candidate[],
  strategy: Strategy,
  seed: string,
  jugada: JugadaNumber,
): Candidate {
  if (strategy === 'random') {
    const rng = createRng(deriveSeed(seed, `decision-audit-random-${jugada}`));
    return candidates[rng.integer(candidates.length)]!;
  }

  return [...candidates].sort((left, right) => compareCandidates(left, right, strategy))[0]!;
}

function percentile(values: readonly number[], point: number): number {
  const sorted = [...values].sort((left, right) => left - right);
  return sorted[Math.floor((sorted.length - 1) * point)]!;
}

function percent(count: number, total: number): number {
  return +(count / total * 100).toFixed(2);
}

function round(value: number): number {
  return +value.toFixed(2);
}

function metricsFor(accumulator: Accumulator): StrategyMetrics {
  const jugadaCount = accumulator.scores.length;
  const legCount = jugadaCount * 3;
  return {
    meanScore: round(accumulator.scores.reduce((sum, score) => sum + score, 0) / jugadaCount),
    meanPublicExpectedScore: round(accumulator.exactExpectedTotal / jugadaCount),
    zeroRatePercent: percent(accumulator.zeroCount, jugadaCount),
    perfectaRatePercent: percent(accumulator.perfectaCount, jugadaCount),
    p90Score: percentile(accumulator.scores, 0.9),
    p99Score: percentile(accumulator.scores, 0.99),
    maximumScore: Math.max(...accumulator.scores),
    meanPerfectPotential: round(accumulator.perfectPotentialTotal / jugadaCount),
    meanFechaScore: round(
      accumulator.fechaScores.reduce((sum, score) => sum + score, 0) / accumulator.fechaScores.length,
    ),
    targetSuccessPercent: percent(accumulator.targetSuccessCount, accumulator.fechaScores.length),
    roleSelectionPercent: {
      SAFE: percent(accumulator.roleSelections.SAFE, legCount),
      MEDIUM: percent(accumulator.roleSelections.MEDIUM, legCount),
      RISKY: percent(accumulator.roleSelections.RISKY, legCount),
    },
    patternSelectionPercent: {
      NONE: percent(accumulator.patternSelections.NONE, jugadaCount),
      FORTIN: percent(accumulator.patternSelections.FORTIN, jugadaCount),
      TRIDENTE: percent(accumulator.patternSelections.TRIDENTE, jugadaCount),
      CONTRA_LA_CASA: percent(accumulator.patternSelections.CONTRA_LA_CASA, jugadaCount),
      ESCALERA_DE_CUOTA: percent(accumulator.patternSelections.ESCALERA_DE_CUOTA, jugadaCount),
      MUFA_TOTAL: percent(accumulator.patternSelections.MUFA_TOTAL, jugadaCount),
    },
  };
}

const accumulators: Record<Strategy, Accumulator> = {
  'safe-heavy': emptyAccumulator(),
  'medium-heavy': emptyAccumulator(),
  'risky-heavy': emptyAccumulator(),
  random: emptyAccumulator(),
  'pattern-aware': emptyAccumulator(),
};

for (let boardIndex = 0; boardIndex < BOARD_COUNT; boardIndex += 1) {
  const seed = `pizarra-decision-audit-${boardIndex}`;
  const board = generatePizarraBoard(seed);
  const candidates = enumerateCandidates(board);

  for (const strategy of STRATEGIES) {
    const accumulator = accumulators[strategy];
    let fechaScore = 0;

    for (let jugadaIndex = 1; jugadaIndex <= JUGADAS_PER_BOARD; jugadaIndex += 1) {
      const jugada = jugadaIndex as JugadaNumber;
      const candidate = chooseCandidate(candidates, strategy, seed, jugada);
      const locked = createJugada(board, jugada, candidate.selections);
      const settlement = settleJugada(locked, planJugadaTruth(board, jugada));

      accumulator.scores.push(settlement.totalScore);
      accumulator.perfectaCount += settlement.perfecta ? 1 : 0;
      accumulator.zeroCount += settlement.totalScore === 0 ? 1 : 0;
      accumulator.perfectPotentialTotal += candidate.perfectPotential;
      accumulator.exactExpectedTotal += candidate.exactExpectedScore;
      accumulator.patternSelections[candidate.pattern] += 1;
      for (const role of candidate.risks) accumulator.roleSelections[role] += 1;
      fechaScore += settlement.totalScore;
    }

    accumulator.fechaScores.push(fechaScore);
    if (fechaScore >= board.targetScore) accumulator.targetSuccessCount += 1;
  }
}

const metrics = Object.fromEntries(
  STRATEGIES.map((strategy) => [strategy, metricsFor(accumulators[strategy])]),
) as Record<Strategy, StrategyMetrics>;

const safe = metrics['safe-heavy'];
const medium = metrics['medium-heavy'];
const risky = metrics['risky-heavy'];
const random = metrics.random;
const patternAware = metrics['pattern-aware'];

const gates = [
  {
    name: 'role archetypes remain legible',
    pass: safe.roleSelectionPercent.SAFE >= 60
      && medium.roleSelectionPercent.MEDIUM >= 60
      && risky.roleSelectionPercent.RISKY >= 90,
  },
  {
    name: 'volatility rises from safe through medium to risky',
    pass: safe.zeroRatePercent < medium.zeroRatePercent
      && medium.zeroRatePercent < risky.zeroRatePercent,
  },
  {
    name: 'Perfecta frequency falls as risk rises',
    pass: safe.perfectaRatePercent > medium.perfectaRatePercent
      && medium.perfectaRatePercent > risky.perfectaRatePercent,
  },
  {
    name: 'risky line owns the score ceiling',
    pass: risky.maximumScore > medium.maximumScore
      && medium.maximumScore > safe.maximumScore
      && medium.p99Score > safe.p99Score
      && risky.meanPerfectPotential > medium.meanPerfectPotential,
  },
  {
    name: 'pattern-aware play materially beats random play',
    pass: patternAware.meanScore >= random.meanScore * 1.1
      && patternAware.targetSuccessPercent >= random.targetSuccessPercent + 3,
  },
  {
    name: 'pattern-aware play actually completes a pattern',
    pass: 100 - patternAware.patternSelectionPercent.NONE >= 90,
  },
  {
    name: 'sampled means remain consistent with visible public math',
    pass: STRATEGIES.every(
      (strategy) => Math.abs(metrics[strategy].meanScore - metrics[strategy].meanPublicExpectedScore) <= 2,
    ),
  },
] as const;

console.log(
  `Pizarra decision audit · ${BOARD_COUNT} deterministic boards · ${BOARD_COUNT * JUGADAS_PER_BOARD * STRATEGIES.length} resolved Jugadas · target ${generatePizarraBoard('audit-target').targetScore}`,
);
for (const strategy of STRATEGIES) {
  console.log(JSON.stringify({ strategy, ...metrics[strategy] }));
}
console.log(JSON.stringify({
  gates: gates.map((gate) => ({ ...gate, status: gate.pass ? 'PASS' : 'FAIL' })),
}));

const failures = gates.filter((gate) => !gate.pass);
if (failures.length > 0) {
  throw new Error(`Pizarra decision audit failed: ${failures.map((gate) => gate.name).join('; ')}`);
}
