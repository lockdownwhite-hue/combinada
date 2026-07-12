import { patternProgress, principalPattern } from './patterns';
import { PIZARRA_TUNING } from './tuning';
import type {
  FixtureMarket,
  MarketRole,
  PatternImpactPreview,
  PatternProgress,
  PizarraBoard,
  PizarraSelection,
  SelectionDecisionPreview,
} from './types';

const roundOne = (value: number): number => Math.round(value * 10) / 10;

export function roleForMarket(market: FixtureMarket): MarketRole {
  if (market.risk === 'SAFE') return 'ANCHOR';
  if (market.risk === 'MEDIUM') return 'LINK';
  return 'BLAST';
}

export function expectedMarketContribution(market: FixtureMarket): number {
  return roundOne(
    market.value * market.tokens / PIZARRA_TUNING.probabilityTokensPerFixture,
  );
}

function selectionWithCandidate(
  selections: readonly PizarraSelection[],
  candidate: PizarraSelection,
): { readonly legal: boolean; readonly selections: readonly PizarraSelection[]; readonly exact: boolean } {
  const existingIndex = selections.findIndex((selection) => selection.fixtureId === candidate.fixtureId);
  if (existingIndex >= 0) {
    const exact = selections[existingIndex]!.outcome === candidate.outcome;
    const next = [...selections];
    next[existingIndex] = candidate;
    return { legal: true, selections: next, exact };
  }
  if (selections.length >= 3) return { legal: false, selections, exact: false };
  return { legal: true, selections: [...selections, candidate], exact: false };
}

function impactFrom(progress: PatternProgress, kind: PatternImpactPreview['kind']): PatternImpactPreview {
  return {
    kind,
    patternId: progress.pattern.id,
    patternName: progress.pattern.name,
    patternSymbol: progress.pattern.symbol,
    current: progress.current,
    required: progress.required,
    multiplier: progress.effectiveMultiplier,
  };
}

const noImpact = (): PatternImpactPreview => ({
  kind: 'NONE',
  patternId: null,
  patternName: null,
  patternSymbol: null,
  current: 0,
  required: 0,
  multiplier: 1,
});

function bestProgress(rows: readonly PatternProgress[]): PatternProgress | null {
  return [...rows]
    .filter((row) => row.current > 0 && row.possible)
    .sort((left, right) =>
      right.current / right.required - left.current / left.required
      || right.effectiveMultiplier - left.effectiveMultiplier
      || right.pattern.priority - left.pattern.priority,
    )[0] ?? null;
}

export function previewSelectionDecision(
  board: PizarraBoard,
  selections: readonly PizarraSelection[],
  candidate: PizarraSelection,
): SelectionDecisionPreview {
  const fixture = board.fixtures.find((item) => item.id === candidate.fixtureId);
  if (!fixture) throw new Error(`Unknown Pizarra fixture: ${candidate.fixtureId}.`);
  const market = fixture.markets[candidate.outcome];
  const candidateState = selectionWithCandidate(selections, candidate);
  const currentRows = patternProgress(board, selections);
  const projectedRows = patternProgress(board, candidateState.selections);
  const projectedPrincipal = projectedRows.find((row) => row.principal) ?? null;
  const currentPrincipal = currentRows.find((row) => row.principal) ?? null;

  let patternImpact = noImpact();
  if (candidateState.legal && projectedPrincipal !== null) {
    patternImpact = impactFrom(
      projectedPrincipal,
      candidateState.exact && currentPrincipal?.pattern.id === projectedPrincipal.pattern.id
        ? 'ACTIVE'
        : 'COMPLETE',
    );
  } else if (candidateState.legal) {
    const advanced = candidateState.exact
      ? bestProgress(projectedRows)
      : bestProgress(projectedRows.filter((row) => {
          const before = currentRows.find((current) => current.pattern.id === row.pattern.id);
          return row.current > (before?.current ?? 0);
        }));
    if (advanced) patternImpact = impactFrom(advanced, 'ADVANCE');
  }

  const pattern = candidateState.selections.length === 3
    ? principalPattern(board, candidateState.selections)
    : null;
  const baseValue = candidateState.selections.reduce((sum, selection) => {
    const selectedFixture = board.fixtures.find((item) => item.id === selection.fixtureId)!;
    return sum + selectedFixture.markets[selection.outcome].value;
  }, 0);

  return {
    legal: candidateState.legal,
    role: roleForMarket(market),
    expectedContribution: expectedMarketContribution(market),
    againstTokens: PIZARRA_TUNING.probabilityTokensPerFixture - market.tokens,
    patternImpact,
    projectedPerfectScore: candidateState.legal && candidateState.selections.length === 3
      ? Math.round(
          baseValue
          * (pattern?.multiplier ?? 1)
          * PIZARRA_TUNING.perfectaMultiplier,
        )
      : null,
  };
}
