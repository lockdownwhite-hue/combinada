import { describe, expect, it } from 'vitest';
import {
  PIZARRA_CABALAS,
  PIZARRA_OUTCOMES,
  PIZARRA_PATTERNS,
  PIZARRA_TUNING,
  PizarraRuleError,
  acceptCashOut,
  applyCabala,
  cabalaOffersForSeed,
  calculateOutcomeValue,
  createJugada,
  generatePizarraBoard,
  patternProgress,
  planJugadaTruth,
  principalPattern,
  quoteCashOut,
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
    id: `fixture-${index}`,
    local: { id: `local-${index}`, name: `Local ${index}`, shortName: `L${index}` },
    visitante: { id: `visit-${index}`, name: `Visita ${index}`, shortName: `V${index}` },
    markets: {
      LOCAL: market('LOCAL', distribution[0]),
      EMPATE: market('EMPATE', distribution[1]),
      VISITANTE: market('VISITANTE', distribution[2]),
    },
  };
}

function testBoard(): PizarraBoard {
  return {
    schemaVersion: 1,
    seed: 'manual-board',
    targetScore: 100,
    activeCabalaId: null,
    fixtures: [
      fixture(1, [4, 1, 1]),
      fixture(2, [3, 2, 1]),
      fixture(3, [2, 3, 1]),
      fixture(4, [1, 2, 3]),
      fixture(5, [1, 1, 4]),
    ],
  };
}

function tridenteSelections(): readonly PizarraSelection[] {
  return [
    { fixtureId: 'fixture-1', outcome: 'LOCAL' },
    { fixtureId: 'fixture-2', outcome: 'EMPATE' },
    { fixtureId: 'fixture-4', outcome: 'VISITANTE' },
  ];
}

function planFor(
  jugada: LockedJugada,
  outcomes: readonly [PizarraOutcome, PizarraOutcome, PizarraOutcome],
): JugadaTruthPlan {
  return {
    schemaVersion: 1,
    seed: 'manual-truth',
    number: jugada.number,
    results: jugada.legs.map((leg, index) => ({
      fixtureId: leg.fixtureId,
      outcome: outcomes[index]!,
      highlight: outcomes[index] === 'LOCAL' ? 'LOCAL_GOAL' : 'VISITOR_GOAL',
    })),
  };
}

describe('visible Pizarra board', () => {
  it('generates four fixtures whose visible distributions total exactly six tokens', () => {
    for (let seedIndex = 0; seedIndex < 100; seedIndex += 1) {
      const board = generatePizarraBoard(`tokens-${seedIndex}`);
      expect(board.fixtures).toHaveLength(4);
      for (const generated of board.fixtures) {
        const tokenTotal = PIZARRA_OUTCOMES.reduce(
          (sum, outcome) => sum + generated.markets[outcome].tokens,
          0,
        );
        expect(tokenTotal).toBe(6);
      }
    }
  });

  it('is deterministic, visible, and can vary across seeds', () => {
    const first = generatePizarraBoard('same-board');
    expect(generatePizarraBoard('same-board')).toEqual(first);
    expect(generatePizarraBoard('other-board')).not.toEqual(first);
  });

  it('always leaves a legal visible token transfer for LA X MARCADA', () => {
    for (let seedIndex = 0; seedIndex < 500; seedIndex += 1) {
      const board = generatePizarraBoard(`x-transfer-${seedIndex}`);
      const applied = applyCabala(board, 'LA_X_MARCADA').board;
      for (const generated of applied.fixtures) {
        expect(PIZARRA_OUTCOMES.reduce(
          (sum, outcome) => sum + generated.markets[outcome].tokens,
          0,
        )).toBe(6);
      }
    }
  });

  it('always gives GUALICHO VISITANTE at least one visible value target', () => {
    for (let seedIndex = 0; seedIndex < 500; seedIndex += 1) {
      const board = generatePizarraBoard(`visitor-target-${seedIndex}`);
      const application = applyCabala(board, 'GUALICHO_VISITANTE');
      expect(application.trigger.affectedFixtureIds.length).toBeGreaterThan(0);
      expect(application.trigger.after).toBeGreaterThan(application.trigger.before);
    }
  });

  it('uses one central inverse token-to-value and risk table', () => {
    const board = testBoard();
    const values = ([1, 2, 3, 4] as const).map(
      (tokens) => PIZARRA_TUNING.valueByTokens[tokens],
    );
    expect(values).toEqual([20, 12, 7, 4]);
    expect(values).toEqual([...values].sort((left, right) => right - left));
    expect(calculateOutcomeValue(board, { fixtureId: 'fixture-1', outcome: 'EMPATE' })).toBe(20);
    expect(board.fixtures[0]!.markets.LOCAL.risk).toBe('SAFE');
    expect(board.fixtures[1]!.markets.EMPATE.risk).toBe('MEDIUM');
    expect(board.fixtures[1]!.markets.VISITANTE.risk).toBe('RISKY');
  });

  it('plans every fixture result before and independently from player selections', () => {
    const board = generatePizarraBoard('truth-boundary');
    const plan = planJugadaTruth(board, 1);
    createJugada(board, 1, board.fixtures.slice(0, 3).map((item) => ({
      fixtureId: item.id,
      outcome: 'LOCAL',
    })));
    createJugada(board, 1, board.fixtures.slice(1, 4).map((item) => ({
      fixtureId: item.id,
      outcome: 'VISITANTE',
    })));
    expect(planJugadaTruth(board, 1)).toEqual(plan);
    expect(plan.results).toHaveLength(4);
  });

  it('round-trips board and private truth through plain JSON', () => {
    const board = generatePizarraBoard('json-board');
    const state = { board, plan: planJugadaTruth(board, 2) };
    expect(JSON.parse(JSON.stringify(state))).toEqual(state);
  });
});

describe('Jugada construction and pattern data', () => {
  it('accepts exactly three outcomes from distinct fixtures', () => {
    const board = testBoard();
    expect(createJugada(board, 1, tridenteSelections()).legs).toHaveLength(3);
    expect(() => createJugada(board, 1, tridenteSelections().slice(0, 2))).toThrow(
      PizarraRuleError,
    );
    expect(() => createJugada(board, 1, [
      { fixtureId: 'fixture-1', outcome: 'LOCAL' },
      { fixtureId: 'fixture-1', outcome: 'EMPATE' },
      { fixtureId: 'fixture-2', outcome: 'VISITANTE' },
    ])).toThrow(PizarraRuleError);
  });

  it('defines the five requested patterns as serializable data', () => {
    expect(PIZARRA_PATTERNS.map((pattern) => [pattern.id, pattern.baseMultiplier])).toEqual([
      ['FORTIN', 1.5],
      ['TRIDENTE', 2],
      ['CONTRA_LA_CASA', 5],
      ['ESCALERA_DE_CUOTA', 3],
      ['MUFA_TOTAL', 12],
    ]);
    expect(JSON.parse(JSON.stringify(PIZARRA_PATTERNS))).toEqual(PIZARRA_PATTERNS);
  });

  it.each([
    ['FORTIN', [
      { fixtureId: 'fixture-1', outcome: 'LOCAL' },
      { fixtureId: 'fixture-2', outcome: 'LOCAL' },
      { fixtureId: 'fixture-3', outcome: 'EMPATE' },
    ]],
    ['TRIDENTE', tridenteSelections()],
    ['CONTRA_LA_CASA', [
      { fixtureId: 'fixture-1', outcome: 'EMPATE' },
      { fixtureId: 'fixture-2', outcome: 'VISITANTE' },
      { fixtureId: 'fixture-3', outcome: 'LOCAL' },
    ]],
    ['ESCALERA_DE_CUOTA', [
      { fixtureId: 'fixture-1', outcome: 'LOCAL' },
      { fixtureId: 'fixture-3', outcome: 'LOCAL' },
      { fixtureId: 'fixture-2', outcome: 'VISITANTE' },
    ]],
    ['MUFA_TOTAL', [
      { fixtureId: 'fixture-1', outcome: 'EMPATE' },
      { fixtureId: 'fixture-2', outcome: 'VISITANTE' },
      { fixtureId: 'fixture-4', outcome: 'LOCAL' },
    ]],
  ] as const)('detects %s', (expected, selections) => {
    expect(principalPattern(testBoard(), selections)?.id).toBe(expected);
  });

  it('uses explicit priority when several patterns qualify', () => {
    const selections = [
      { fixtureId: 'fixture-1', outcome: 'EMPATE' },
      { fixtureId: 'fixture-2', outcome: 'VISITANTE' },
      { fixtureId: 'fixture-4', outcome: 'LOCAL' },
    ] as const;
    const completed = patternProgress(testBoard(), selections).filter((row) => row.complete);
    expect(completed.map((row) => row.pattern.id)).toEqual([
      'TRIDENTE',
      'CONTRA_LA_CASA',
      'MUFA_TOTAL',
    ]);
    expect(completed.find((row) => row.principal)?.pattern.id).toBe('MUFA_TOTAL');
    expect(completed.every((row) => row.current <= row.required)).toBe(true);
  });

  it('requires Tridente to trade at least one second anchor for value', () => {
    const twoAnchors = [
      { fixtureId: 'fixture-1', outcome: 'LOCAL' },
      { fixtureId: 'fixture-2', outcome: 'EMPATE' },
      { fixtureId: 'fixture-5', outcome: 'VISITANTE' },
    ] as const;
    const tridente = patternProgress(testBoard(), twoAnchors)
      .find((row) => row.pattern.id === 'TRIDENTE')!;

    expect(tridente).toMatchObject({ complete: false, possible: false, needText: 'CAMBIÁ 1 ANCLA' });
    expect(principalPattern(testBoard(), twoAnchors)).toBeNull();
    expect(principalPattern(testBoard(), tridenteSelections())?.id).toBe('TRIDENTE');
  });
});

describe('partial and Perfecta scoring', () => {
  it('keeps hit values but breaks the principal pattern after a miss', () => {
    const jugada = createJugada(testBoard(), 1, tridenteSelections());
    const settlement = settleJugada(
      jugada,
      planFor(jugada, ['LOCAL', 'EMPATE', 'LOCAL']),
    );
    expect(settlement.hitCount).toBe(2);
    expect(settlement.hitValueSum).toBe(16);
    expect(settlement.patternStatus).toBe('BROKEN');
    expect(settlement.totalScore).toBe(16);
  });

  it('stages hit sum × pattern × Perfecta for three hits', () => {
    const jugada = createJugada(testBoard(), 1, tridenteSelections());
    const settlement = settleJugada(
      jugada,
      planFor(jugada, ['LOCAL', 'EMPATE', 'VISITANTE']),
    );
    expect(settlement.hitValueSum).toBe(23);
    expect(settlement.appliedPatternMultiplier).toBe(2);
    expect(settlement.perfectaMultiplier).toBe(2);
    expect(settlement.totalScore).toBe(92);
    expect(jugada.perfectPotentialScore).toBe(92);
  });

  it('settles identically at x1, x2, and x4', () => {
    const jugada = createJugada(testBoard(), 1, tridenteSelections());
    const plan = planFor(jugada, ['LOCAL', 'EMPATE', 'VISITANTE']);
    expect(settleJugada(jugada, plan, 2)).toEqual(settleJugada(jugada, plan, 1));
    expect(settleJugada(jugada, plan, 4)).toEqual(settleJugada(jugada, plan, 1));
  });
});

describe('one-slot cábala ecosystem', () => {
  it('contains six pure serializable definitions with legible build identities', () => {
    expect(PIZARRA_CABALAS).toHaveLength(6);
    expect(PIZARRA_CABALAS.map((cabala) => cabala.id)).toEqual([
      'LA_X_MARCADA',
      'GUALICHO_VISITANTE',
      'PIZARRA_VIEJA',
      'BOLETO_GRAPADO',
      'PATA_DE_CONEJO',
      'DADO_MUFA',
    ]);
    expect(new Set(PIZARRA_CABALAS.map((cabala) => cabala.family)).size).toBe(6);
    expect(PIZARRA_CABALAS.every((cabala) => cabala.playstyle.length > 0)).toBe(true);
    expect(JSON.parse(JSON.stringify(PIZARRA_CABALAS))).toEqual(PIZARRA_CABALAS);
  });

  it('draws four deterministic offers with meaningful run-to-run variation', () => {
    expect(cabalaOffersForSeed('offer-seed')).toEqual(cabalaOffersForSeed('offer-seed'));
    expect(cabalaOffersForSeed('offer-seed')).toHaveLength(4);
    const sets = new Set(Array.from({ length: 40 }, (_, index) =>
      cabalaOffersForSeed(`offer-${index}`).map((cabala) => cabala.id).sort().join('|'),
    ));
    expect(sets.size).toBeGreaterThanOrEqual(10);
  });

  it('LA X MARCADA moves one token on the weakest draw without changing the total', () => {
    const original = testBoard();
    const application = applyCabala(original, 'LA_X_MARCADA');
    const before = original.fixtures[0]!;
    const after = application.board.fixtures[0]!;
    expect(before.markets.EMPATE.tokens).toBe(1);
    expect(after.markets.EMPATE.tokens).toBe(2);
    expect(after.markets.LOCAL.tokens).toBe(3);
    expect(PIZARRA_OUTCOMES.reduce((sum, outcome) => sum + after.markets[outcome].tokens, 0)).toBe(6);
    expect(original.fixtures[0]!.markets.EMPATE.tokens).toBe(1);
    expect(application.trigger.message).toContain('X 1 → 2 FICHAS');
  });

  it('keeps an already planned reveal immutable when LA X MARCADA mutates the board', () => {
    const original = testBoard();
    const revealedPlan = planJugadaTruth(original, 1);
    applyCabala(original, 'LA_X_MARCADA');
    expect(planJugadaTruth(original, 1)).toEqual(revealedPlan);
  });

  it('GUALICHO VISITANTE adds exactly +5 only to one- or two-token visitors', () => {
    const original = testBoard();
    const application = applyCabala(original, 'GUALICHO_VISITANTE');
    for (let index = 0; index < original.fixtures.length; index += 1) {
      const before = original.fixtures[index]!.markets.VISITANTE;
      const after = application.board.fixtures[index]!.markets.VISITANTE;
      expect(after.value - before.value).toBe(before.tokens <= 2 ? 5 : 0);
    }
    expect(application.trigger.message).toContain('+5');
  });

  it('PIZARRA VIEJA turns a principal Tridente from x2 into x3', () => {
    const application = applyCabala(testBoard(), 'PIZARRA_VIEJA');
    const pattern = principalPattern(application.board, tridenteSelections());
    expect(pattern).toMatchObject({ id: 'TRIDENTE', multiplier: 3 });
    expect(application.trigger.message).toContain('x2 → x3');
  });

  it('BOLETO GRAPADO preserves half the pattern with exactly one failed leg', () => {
    const board = applyCabala(testBoard(), 'BOLETO_GRAPADO').board;
    const jugada = createJugada(board, 2, tridenteSelections());
    const oneMiss = settleJugada(jugada, planFor(jugada, ['LOCAL', 'EMPATE', 'LOCAL']));
    const twoMisses = settleJugada(jugada, planFor(jugada, ['LOCAL', 'LOCAL', 'LOCAL']));
    expect(oneMiss.patternStatus).toBe('GRAPADO');
    expect(oneMiss.appliedPatternMultiplier).toBe(1.25);
    expect(oneMiss.totalScore).toBe(20);
    expect(oneMiss.triggers[0]!.message).toContain('PATRÓN 2 → 1.25');
    expect(twoMisses.patternStatus).toBe('BROKEN');
    expect(twoMisses.appliedPatternMultiplier).toBe(1);
  });

  it('PATA DE CONEJO visibly boosts every safe anchor and nothing else', () => {
    const original = testBoard();
    const application = applyCabala(original, 'PATA_DE_CONEJO');
    for (let index = 0; index < original.fixtures.length; index += 1) {
      for (const outcome of PIZARRA_OUTCOMES) {
        const before = original.fixtures[index]!.markets[outcome];
        const after = application.board.fixtures[index]!.markets[outcome];
        expect(after.value - before.value).toBe(before.risk === 'SAFE' ? PIZARRA_TUNING.pataConejoBonus : 0);
      }
    }
    expect(application.trigger.message).toContain('ANCLAS GANAN');
  });

  it('DADO MUFA visibly boosts every risky bomb and nothing else', () => {
    const original = testBoard();
    const application = applyCabala(original, 'DADO_MUFA');
    for (let index = 0; index < original.fixtures.length; index += 1) {
      for (const outcome of PIZARRA_OUTCOMES) {
        const before = original.fixtures[index]!.markets[outcome];
        const after = application.board.fixtures[index]!.markets[outcome];
        expect(after.value - before.value).toBe(before.risk === 'RISKY' ? PIZARRA_TUNING.dadoMufaBonus : 0);
      }
    }
    expect(application.trigger.message).toContain('BOMBAS GANAN');
  });

  it('prevents a second object from entering the one-slot demo socket', () => {
    const equipped = applyCabala(testBoard(), 'PIZARRA_VIEJA').board;
    expect(() => applyCabala(equipped, 'LA_X_MARCADA')).toThrow(/exactly one active/i);
  });
});

describe('two-hit Cash Out', () => {
  const jugada = createJugada(testBoard(), 1, tridenteSelections());

  it('appears only after the first two hits with the third unresolved', () => {
    expect(quoteCashOut(jugada, ['HIT', 'HIT', 'UNRESOLVED']).available).toBe(true);
    expect(quoteCashOut(jugada, ['HIT', 'MISS', 'UNRESOLVED']).available).toBe(false);
    expect(quoteCashOut(jugada, ['HIT', 'HIT', 'HIT']).available).toBe(false);
  });

  it('buys a visible slice of future upside and credits the exact offer', () => {
    const quote = quoteCashOut(jugada, ['HIT', 'HIT', 'UNRESOLVED']);
    expect(quote).toMatchObject({
      available: true,
      successfulLegValue: 16,
      missScore: 16,
      futureValueSold: 22,
      bankedNow: 38,
      upsideOverOffer: 54,
      chasePotentialScore: 92,
      lastLegTokens: 3,
    });
    expect(acceptCashOut(quote)).toEqual({
      status: 'CASHED_OUT',
      creditedScore: 38,
      lockedAtLeg: 2,
    });
  });

  it('raises the public offer with a more likely last leg without reading truth', () => {
    const riskyLast = { ...jugada, legs: jugada.legs.map((leg, index) => index === 2 ? { ...leg, tokens: 1 as const } : leg) };
    const safeLast = { ...jugada, legs: jugada.legs.map((leg, index) => index === 2 ? { ...leg, tokens: 4 as const } : leg) };
    const riskyQuote = quoteCashOut(riskyLast, ['HIT', 'HIT', 'UNRESOLVED']);
    const safeQuote = quoteCashOut(safeLast, ['HIT', 'HIT', 'UNRESOLVED']);
    expect(riskyQuote.available && safeQuote.available && safeQuote.bankedNow).toBeGreaterThan(
      riskyQuote.available ? riskyQuote.bankedNow : 0,
    );
  });

  it('prices Boleto Grapado protection into the visible miss floor', () => {
    const protectedBoard = applyCabala(testBoard(), 'BOLETO_GRAPADO').board;
    const protectedJugada = createJugada(protectedBoard, 2, tridenteSelections());
    const quote = quoteCashOut(protectedJugada, ['HIT', 'HIT', 'UNRESOLVED']);
    expect(quote).toMatchObject({ available: true, successfulLegValue: 16, missScore: 20 });
  });
});
