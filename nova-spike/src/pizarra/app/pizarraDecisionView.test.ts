import { describe, expect, it } from 'vitest';
import { PIZARRA_TUNING, type PizarraOutcome } from '../core';
import {
  createPizarraSession,
  type PizarraMarketView,
  type PizarraSession,
} from './pizarraSession';

const DECISION_SEED = 'decision-view-0';
const SAFE_MISS_SEED = 'decision-safe-miss-1';

function market(
  session: PizarraSession,
  fixtureIndex: number,
  outcome: PizarraOutcome,
): PizarraMarketView {
  const fixture = session.view().fixtures[fixtureIndex];
  const result = fixture?.markets.find((candidate) => candidate.outcome === outcome);
  if (!result) throw new Error(`No market ${outcome} in fixture ${fixtureIndex}.`);
  return result;
}

describe('Pizarra session decision view', () => {
  it('exposes probability, role, hit value, public pattern cue, and third-leg projection', () => {
    const session = createPizarraSession(DECISION_SEED);
    const initial = session.view();
    const markets = initial.fixtures.flatMap((fixture) => fixture.markets);

    expect(new Set(markets.map((item) => item.roleLabel))).toEqual(
      new Set(['ANCLA', 'NEXO', 'BOMBA']),
    );
    expect(new Set(markets.map((item) => item.roleVerb))).toEqual(
      new Set(['ESTABILIZA', 'CONECTA', 'EXPLOTA']),
    );

    for (const item of markets) {
      const expectedContribution = Math.round(
        item.value * item.tokens / PIZARRA_TUNING.probabilityTokensPerFixture * 10,
      ) / 10;
      expect(item.probabilityLabel).toBe(`${item.tokens}/6`);
      expect(item.againstTokens).toBe(6 - item.tokens);
      expect(item.value).toBe(PIZARRA_TUNING.valueByTokens[item.tokens as 1 | 2 | 3 | 4]);
      expect(item.expectedContribution).toBe(expectedContribution);
      expect(item.patternCue.length).toBeGreaterThan(0);
      expect(item.patternCue).not.toMatch(/PEGÓ|CAYÓ|SALIÓ/);
    }

    const [first, second, third] = initial.fixtures;
    session.toggleSelection(first!.id, 'LOCAL');
    session.toggleSelection(second!.id, 'LOCAL');

    const twoLegView = session.view();
    const thirdLegMarkets = twoLegView.fixtures
      .find((fixture) => fixture.id === third!.id)!
      .markets;
    for (const candidate of thirdLegMarkets) {
      expect(candidate.projectedPerfectScore).not.toBeNull();
      expect(candidate.paceDelta).toBe(
        candidate.projectedPerfectScore! - twoLegView.ticket.paceTarget,
      );
    }

    expect(twoLegView.ticket.legs.every((leg) => leg.actualOutcomeLabel === null)).toBe(true);
  });

  it('changes candidate cues and ceiling when a completed pattern is replaced', () => {
    const session = createPizarraSession(DECISION_SEED);
    const [first, second, third] = session.view().fixtures;
    session.toggleSelection(first!.id, 'LOCAL');
    session.toggleSelection(second!.id, 'LOCAL');

    const completing = market(session, 2, 'LOCAL');
    expect(completing.patternImpact).toBe('COMPLETE');
    expect(completing.patternCue).toContain('ENCIENDE CONTRA LA CASA');
    expect(completing.projectedPerfectScore).not.toBeNull();

    session.toggleSelection(third!.id, 'LOCAL');
    const completed = session.view();
    const completedCeiling = completed.ticket.perfectPotentialScore!;
    expect(market(session, 2, 'LOCAL')).toMatchObject({
      patternImpact: 'ACTIVE',
      patternCue: expect.stringContaining('CONTRA LA CASA ACTIVO'),
    });
    expect(completed.ticket.patternName).toBe('CONTRA LA CASA');

    session.toggleSelection(third!.id, 'EMPATE');
    const replaced = session.view();
    expect(market(session, 2, 'EMPATE')).toMatchObject({
      patternImpact: 'ACTIVE',
      patternCue: expect.stringContaining('FORTÍN ACTIVO'),
    });
    expect(market(session, 2, 'LOCAL')).toMatchObject({
      patternImpact: 'COMPLETE',
      patternCue: expect.stringContaining('ENCIENDE CONTRA LA CASA'),
    });
    expect(replaced.ticket.patternName).toBe('FORTÍN');
    expect(replaced.ticket.perfectPotentialScore).toBeLessThan(completedCeiling);
  });

  it('summarizes the ticket role mix and its pace against the Fecha target', () => {
    const session = createPizarraSession(DECISION_SEED);
    const [first, second, third] = session.view().fixtures;
    session.toggleSelection(first!.id, 'LOCAL');
    session.toggleSelection(second!.id, 'EMPATE');
    session.toggleSelection(third!.id, 'LOCAL');

    const ticket = session.view().ticket;
    expect(ticket.legs.map((leg) => leg.roleLabel)).toEqual(['ANCLA', 'NEXO', 'BOMBA']);
    expect(ticket.roleSummary).toBe('1 ANCLA · 1 NEXO · 1 BOMBA');
    expect(ticket.perfectPotentialScore).not.toBeNull();
    expect(ticket.paceTarget).toBeGreaterThan(0);
    expect(ticket.paceDelta).toBe(ticket.perfectPotentialScore! - ticket.paceTarget);
    expect(ticket.paceStatus).toBe('ON_PACE');
  });

  it('explains a deterministic SEGURA miss with the actual outcome and opposing fichas', () => {
    // Searched fixture: Jugada 1, fixture 3 has VISITANTE at 4/6 while truth is X.
    const session = createPizarraSession(SAFE_MISS_SEED);
    const [first, second, safeMiss] = session.view().fixtures;
    session.toggleSelection(safeMiss!.id, 'VISITANTE');
    session.toggleSelection(first!.id, 'LOCAL');
    session.toggleSelection(second!.id, 'LOCAL');

    expect(session.view().ticket.legs[0]).toMatchObject({
      riskLabel: 'SEGURA',
      roleLabel: 'ANCLA',
      tokens: 4,
      actualOutcomeLabel: null,
    });

    session.lockJugada();
    expect(session.view().ticket.legs.every((leg) => leg.actualOutcomeLabel === null)).toBe(true);
    session.resolveActiveLeg();
    session.resolveActiveLeg();
    session.resolveActiveLeg();

    const safeLeg = session.view().lastResult?.legs[0];
    expect(safeLeg).toMatchObject({
      selection: 'VISITANTE',
      state: 'CAYÓ',
      scoredValue: 0,
      tokens: 4,
      riskLabel: 'SEGURA',
      roleLabel: 'ANCLA',
      actualOutcomeLabel: 'X',
      explanation: 'SEGURA 4/6 · SALIÓ X · HABÍA 2 FICHAS EN CONTRA',
    });
  });
});
