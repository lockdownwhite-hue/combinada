import { describe, expect, it } from 'vitest';
import {
  PIZARRA_OUTCOMES,
  PIZARRA_TUNING,
  createJugada,
  expectedMarketContribution,
  generatePizarraBoard,
  planJugadaTruth,
  previewSelectionDecision,
  roleForMarket,
  settleJugada,
} from './index';
import type {
  FixtureMarket,
  JugadaTruthPlan,
  LockedJugada,
  PizarraBoard,
  PizarraFixture,
  PizarraOutcome,
  PizarraSelection,
  ProbabilityTokenCount,
} from './index';

function market(outcome: PizarraOutcome, tokens: ProbabilityTokenCount): FixtureMarket {
  return {
    outcome,
    tokens,
    value: PIZARRA_TUNING.valueByTokens[tokens],
    risk: PIZARRA_TUNING.riskByTokens[tokens],
  };
}

function fixture(
  index: number,
  distribution: readonly [ProbabilityTokenCount, ProbabilityTokenCount, ProbabilityTokenCount],
): PizarraFixture {
  return {
    id: `decision-fixture-${index}`,
    local: { id: `decision-local-${index}`, name: `Local ${index}`, shortName: `L${index}` },
    visitante: {
      id: `decision-visit-${index}`,
      name: `Visitante ${index}`,
      shortName: `V${index}`,
    },
    markets: {
      LOCAL: market('LOCAL', distribution[0]),
      EMPATE: market('EMPATE', distribution[1]),
      VISITANTE: market('VISITANTE', distribution[2]),
    },
  };
}

function decisionBoard(): PizarraBoard {
  return {
    schemaVersion: 1,
    seed: 'decision-preview-board',
    targetScore: PIZARRA_TUNING.fechaTarget,
    activeCabalaId: null,
    fixtures: [
      fixture(1, [4, 1, 1]),
      fixture(2, [1, 4, 1]),
      fixture(3, [3, 2, 1]),
      fixture(4, [2, 2, 2]),
    ],
  };
}

function varianceBoard(): PizarraBoard {
  return {
    schemaVersion: 1,
    seed: 'decision-variance-board',
    targetScore: PIZARRA_TUNING.fechaTarget,
    activeCabalaId: null,
    fixtures: [
      fixture(1, [4, 1, 1]),
      fixture(2, [4, 1, 1]),
      fixture(3, [4, 1, 1]),
      fixture(4, [2, 2, 2]),
    ],
  };
}

function planFor(
  jugada: LockedJugada,
  outcomes: readonly [PizarraOutcome, PizarraOutcome, PizarraOutcome],
): JugadaTruthPlan {
  return {
    schemaVersion: 1,
    seed: 'decision-manual-plan',
    number: jugada.number,
    results: jugada.legs.map((leg, index) => ({
      fixtureId: leg.fixtureId,
      outcome: outcomes[index]!,
      highlight: outcomes[index] === 'LOCAL' ? 'LOCAL_GOAL' : 'VISITOR_GOAL',
    })),
  };
}

describe('public Pizarra decision previews', () => {
  it('gives ANCHOR, LINK, and BLAST distinct probability/value identities', () => {
    const board = decisionBoard();
    const anchor = board.fixtures[0]!.markets.LOCAL;
    const link = board.fixtures[2]!.markets.LOCAL;
    const valueLink = board.fixtures[2]!.markets.EMPATE;
    const blast = board.fixtures[0]!.markets.EMPATE;

    expect(roleForMarket(anchor)).toBe('ANCHOR');
    expect(roleForMarket(link)).toBe('LINK');
    expect(roleForMarket(valueLink)).toBe('LINK');
    expect(roleForMarket(blast)).toBe('BLAST');

    expect(expectedMarketContribution(anchor)).toBe(2.7);
    expect(expectedMarketContribution(link)).toBe(3.5);
    expect(expectedMarketContribution(valueLink)).toBe(4);
    expect(expectedMarketContribution(blast)).toBe(3.3);

    expect(anchor.tokens).toBeGreaterThan(link.tokens);
    expect(link.tokens).toBeGreaterThan(blast.tokens);
    expect(anchor.value).toBeLessThan(link.value);
    expect(link.value).toBeLessThan(blast.value);
  });

  it('previews candidate pattern progress and completion before selection', () => {
    const board = decisionBoard();
    const firstLocal = { fixtureId: board.fixtures[0]!.id, outcome: 'LOCAL' } as const;
    const secondLocal = { fixtureId: board.fixtures[2]!.id, outcome: 'LOCAL' } as const;

    const advance = previewSelectionDecision(board, [], firstLocal);
    expect(advance.patternImpact).toMatchObject({
      kind: 'ADVANCE',
      patternId: 'FORTIN',
      current: 1,
      required: 2,
      multiplier: PIZARRA_TUNING.patternMultipliers.FORTIN,
    });
    expect(advance.projectedPerfectScore).toBeNull();

    const complete = previewSelectionDecision(board, [firstLocal], secondLocal);
    expect(complete.patternImpact).toMatchObject({
      kind: 'COMPLETE',
      patternId: 'FORTIN',
      current: 2,
      required: 2,
      multiplier: PIZARRA_TUNING.patternMultipliers.FORTIN,
    });
  });

  it('replaces the same fixture in previews instead of adding a contradictory fourth leg', () => {
    const board = decisionBoard();
    const selections: readonly PizarraSelection[] = [
      { fixtureId: board.fixtures[0]!.id, outcome: 'LOCAL' },
      { fixtureId: board.fixtures[1]!.id, outcome: 'EMPATE' },
      { fixtureId: board.fixtures[2]!.id, outcome: 'VISITANTE' },
    ];

    const replacement = previewSelectionDecision(board, selections, {
      fixtureId: board.fixtures[2]!.id,
      outcome: 'LOCAL',
    });
    expect(replacement).toMatchObject({
      legal: true,
      role: 'LINK',
      projectedPerfectScore: 45,
      patternImpact: { kind: 'COMPLETE', patternId: 'FORTIN' },
    });

    const fourthFixture = previewSelectionDecision(board, selections, {
      fixtureId: board.fixtures[3]!.id,
      outcome: 'EMPATE',
    });
    expect(fourthFixture.legal).toBe(false);
    expect(fourthFixture.projectedPerfectScore).toBeNull();
  });

  it('is a sanitized public projection with no truth or reveal shortcut', () => {
    const board = decisionBoard();
    const candidate = { fixtureId: board.fixtures[0]!.id, outcome: 'LOCAL' } as const;
    const beforeTruthIsPlanned = previewSelectionDecision(board, [], candidate);

    planJugadaTruth(board, 1);
    const afterTruthIsPlanned = previewSelectionDecision(board, [], candidate);

    expect(afterTruthIsPlanned).toEqual(beforeTruthIsPlanned);
    expect(Object.keys(afterTruthIsPlanned).sort()).toEqual([
      'againstTokens',
      'expectedContribution',
      'legal',
      'patternImpact',
      'projectedPerfectScore',
      'role',
    ]);
    expect(Object.keys(afterTruthIsPlanned.patternImpact).sort()).toEqual([
      'current',
      'kind',
      'multiplier',
      'patternId',
      'patternName',
      'patternSymbol',
      'required',
    ]);
    expect(JSON.stringify(afterTruthIsPlanned)).not.toMatch(
      /truth|highlight|actualOutcome|planSeed|result/i,
    );
  });
});

describe('rebalanced board and scoring identities', () => {
  it('always deals exactly 2 safe, 5 medium, and 5 risky markets across four fixtures', () => {
    for (let seedIndex = 0; seedIndex < 100; seedIndex += 1) {
      const board = generatePizarraBoard(`decision-composition-${seedIndex}`);
      const risks = board.fixtures.flatMap((generated) =>
        PIZARRA_OUTCOMES.map((outcome) => generated.markets[outcome].risk),
      );

      expect(board.fixtures).toHaveLength(4);
      expect(risks.filter((risk) => risk === 'SAFE')).toHaveLength(2);
      expect(risks.filter((risk) => risk === 'MEDIUM')).toHaveLength(5);
      expect(risks.filter((risk) => risk === 'RISKY')).toHaveLength(5);
      for (const generated of board.fixtures) {
        expect(
          PIZARRA_OUTCOMES.reduce(
            (sum, outcome) => sum + generated.markets[outcome].tokens,
            0,
          ),
        ).toBe(6);
      }
    }
  });

  it('makes anchors frequent and modest while blasts are rare and explosive', () => {
    const board = varianceBoard();
    const anchorSelections = board.fixtures.slice(0, 3).map((generated) => ({
      fixtureId: generated.id,
      outcome: 'LOCAL' as const,
    }));
    const blastSelections = board.fixtures.slice(0, 3).map((generated) => ({
      fixtureId: generated.id,
      outcome: 'VISITANTE' as const,
    }));
    const anchorJugada = createJugada(board, 1, anchorSelections);
    const blastJugada = createJugada(board, 1, blastSelections);

    const anchorPerfectChance = anchorJugada.legs.reduce(
      (chance, leg) => chance * leg.tokens / PIZARRA_TUNING.probabilityTokensPerFixture,
      1,
    );
    const blastPerfectChance = blastJugada.legs.reduce(
      (chance, leg) => chance * leg.tokens / PIZARRA_TUNING.probabilityTokensPerFixture,
      1,
    );

    expect(anchorPerfectChance).toBeCloseTo(64 / 216);
    expect(blastPerfectChance).toBeCloseTo(1 / 216);
    expect(anchorPerfectChance).toBeGreaterThan(blastPerfectChance);
    expect(anchorJugada.perfectPotentialScore).toBe(36);
    expect(blastJugada.perfectPotentialScore).toBe(1440);

    const anchorTwoHits = settleJugada(
      anchorJugada,
      planFor(anchorJugada, ['LOCAL', 'LOCAL', 'EMPATE']),
    );
    const blastOneHit = settleJugada(
      blastJugada,
      planFor(blastJugada, ['VISITANTE', 'LOCAL', 'LOCAL']),
    );
    expect(anchorTwoHits).toMatchObject({
      hitCount: 2,
      patternStatus: 'BROKEN',
      totalScore: 8,
    });
    expect(blastOneHit).toMatchObject({
      hitCount: 1,
      patternStatus: 'BROKEN',
      totalScore: 20,
    });
  });
});
