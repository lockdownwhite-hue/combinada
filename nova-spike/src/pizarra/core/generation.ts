import { deriveSeed, createRng, shuffled } from '../../core/rng';
import { PIZARRA_TEAMS } from '../content/teams';
import { PIZARRA_TUNING } from './tuning';
import { PIZARRA_OUTCOMES } from './types';
import type {
  FixtureMarket,
  HighlightTemplate,
  JugadaNumber,
  JugadaTruthPlan,
  PizarraBoard,
  PizarraFixture,
  PizarraOutcome,
  ProbabilityTokenCount,
} from './types';

type TokenDistribution = readonly [
  ProbabilityTokenCount,
  ProbabilityTokenCount,
  ProbabilityTokenCount,
];

const FAVORITE_DISTRIBUTIONS: readonly TokenDistribution[] = [
  [4, 1, 1],
  [1, 4, 1],
  [1, 1, 4],
] as const;

const OPEN_DISTRIBUTIONS: readonly TokenDistribution[] = [
  [3, 2, 1],
  [3, 1, 2],
  [2, 3, 1],
  [2, 1, 3],
  [1, 3, 2],
  [1, 2, 3],
] as const;

const BALANCED_DISTRIBUTION: TokenDistribution = [2, 2, 2];

const HIGHLIGHTS: Readonly<Record<PizarraOutcome, readonly HighlightTemplate[]>> = {
  LOCAL: ['LOCAL_GOAL', 'COMEBACK_GOAL', 'SAVE'],
  EMPATE: ['LATE_EQUALIZER', 'SCORELESS_FINAL', 'VAR_REVERSAL'],
  VISITANTE: ['VISITOR_GOAL', 'SHOT_WIDE', 'COMEBACK_GOAL'],
};

function market(outcome: PizarraOutcome, tokens: ProbabilityTokenCount): FixtureMarket {
  return {
    outcome,
    tokens,
    value: PIZARRA_TUNING.valueByTokens[tokens],
    risk: PIZARRA_TUNING.riskByTokens[tokens],
  };
}

export function generatePizarraBoard(seed: string): PizarraBoard {
  const rng = createRng(deriveSeed(seed, 'pizarra-board'));
  const teams = shuffled(PIZARRA_TEAMS, rng);
  const favoritePair = shuffled(FAVORITE_DISTRIBUTIONS, rng).slice(0, 2);
  const open = OPEN_DISTRIBUTIONS[rng.integer(OPEN_DISTRIBUTIONS.length)]!;
  const distributions = shuffled(
    [...favoritePair, open, BALANCED_DISTRIBUTION],
    rng,
  );
  const fixtures: PizarraFixture[] = [];

  for (let index = 0; index < PIZARRA_TUNING.fixtureCount; index += 1) {
    const local = teams[index * 2]!;
    const visitante = teams[index * 2 + 1]!;
    const distribution = distributions[index]!;
    fixtures.push({
      id: `piz-${index + 1}-${local.id}-${visitante.id}`,
      local: { ...local },
      visitante: { ...visitante },
      markets: {
        LOCAL: market('LOCAL', distribution[0]),
        EMPATE: market('EMPATE', distribution[1]),
        VISITANTE: market('VISITANTE', distribution[2]),
      },
    });
  }

  return {
    schemaVersion: 1,
    seed,
    targetScore: PIZARRA_TUNING.fechaTarget,
    activeCabalaId: null,
    fixtures,
  };
}

function weightedOutcome(fixture: PizarraFixture, roll: number): PizarraOutcome {
  let cursor = 0;
  for (const outcome of PIZARRA_OUTCOMES) {
    cursor += fixture.markets[outcome].tokens;
    if (roll < cursor) return outcome;
  }
  throw new Error(`Fixture ${fixture.id} has an invalid token distribution.`);
}

/**
 * Plans truth for every cartridge before selections are supplied. The caller
 * may safely keep this immutable plan private while exposing only the board.
 */
export function planJugadaTruth(board: PizarraBoard, number: JugadaNumber): JugadaTruthPlan {
  const planSeed = deriveSeed(board.seed, `pizarra-truth-${number}`);
  const rng = createRng(planSeed);
  const results = board.fixtures.map((fixture) => {
    const outcome = weightedOutcome(fixture, rng.integer(PIZARRA_TUNING.probabilityTokensPerFixture));
    const options = HIGHLIGHTS[outcome];
    return {
      fixtureId: fixture.id,
      outcome,
      highlight: options[rng.integer(options.length)]!,
    };
  });
  return { schemaVersion: 1, seed: planSeed, number, results };
}
