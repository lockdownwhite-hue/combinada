import type {
  ActivatedPattern,
  FixtureMarket,
  PatternDefinition,
  PatternProgress,
  PizarraBoard,
  PizarraSelection,
  RiskClass,
} from './types';
import { PIZARRA_TUNING } from './tuning';

export const PIZARRA_PATTERNS: readonly PatternDefinition[] = [
  {
    id: 'FORTIN',
    name: 'FORTÍN',
    symbol: '▰▰',
    requirementText: '2 o más LOCAL',
    baseMultiplier: PIZARRA_TUNING.patternMultipliers.FORTIN,
    priority: 100,
    requirement: { kind: 'OUTCOME_COUNT', outcome: 'LOCAL', minimum: 2 },
  },
  {
    id: 'TRIDENTE',
    name: 'TRIDENTE',
    symbol: '△',
    requirementText: 'LOCAL + X + VISITANTE · máx. 1 ANCLA',
    baseMultiplier: PIZARRA_TUNING.patternMultipliers.TRIDENTE,
    priority: 200,
    requirement: {
      kind: 'OUTCOME_SET_WITH_RISK_CAP',
      outcomes: ['LOCAL', 'EMPATE', 'VISITANTE'],
      cappedRisk: 'SAFE',
      maximum: 1,
    },
  },
  {
    id: 'CONTRA_LA_CASA',
    name: 'CONTRA LA CASA',
    symbol: '⌁',
    requirementText: '2 o más SORPRESA',
    baseMultiplier: PIZARRA_TUNING.patternMultipliers.CONTRA_LA_CASA,
    priority: 400,
    requirement: { kind: 'RISK_COUNT', risk: 'RISKY', minimum: 2 },
  },
  {
    id: 'ESCALERA_DE_CUOTA',
    name: 'ESCALERA DE CUOTA',
    symbol: '▟',
    requirementText: 'SEGURA + MEDIA + SORPRESA',
    baseMultiplier: PIZARRA_TUNING.patternMultipliers.ESCALERA_DE_CUOTA,
    priority: 300,
    requirement: {
      kind: 'RISK_SET',
      risks: ['SAFE', 'MEDIUM', 'RISKY'],
    },
  },
  {
    id: 'MUFA_TOTAL',
    name: 'MUFA TOTAL',
    symbol: '☠',
    requirementText: '3 SORPRESA',
    baseMultiplier: PIZARRA_TUNING.patternMultipliers.MUFA_TOTAL,
    priority: 500,
    requirement: { kind: 'RISK_COUNT', risk: 'RISKY', minimum: 3 },
  },
] as const;

function marketFor(board: PizarraBoard, selection: PizarraSelection): FixtureMarket {
  const fixture = board.fixtures.find((candidate) => candidate.id === selection.fixtureId);
  if (!fixture) {
    throw new Error(`Unknown Pizarra fixture: ${selection.fixtureId}.`);
  }
  return fixture.markets[selection.outcome];
}

function progressFor(
  definition: PatternDefinition,
  selections: readonly PizarraSelection[],
  risks: readonly RiskClass[],
): { current: number; required: number } {
  const requirement = definition.requirement;
  switch (requirement.kind) {
    case 'OUTCOME_COUNT':
      return {
        current: selections.filter((selection) => selection.outcome === requirement.outcome).length,
        required: requirement.minimum,
      };
    case 'OUTCOME_SET':
      return {
        current: requirement.outcomes.filter((outcome) =>
          selections.some((selection) => selection.outcome === outcome),
        ).length,
        required: requirement.outcomes.length,
      };
    case 'OUTCOME_SET_WITH_RISK_CAP': {
      const outcomeCount = requirement.outcomes.filter((outcome) =>
        selections.some((selection) => selection.outcome === outcome),
      ).length;
      const excessRisk = Math.max(
        0,
        risks.filter((risk) => risk === requirement.cappedRisk).length - requirement.maximum,
      );
      return {
        current: Math.max(0, outcomeCount - excessRisk),
        required: requirement.outcomes.length,
      };
    }
    case 'RISK_COUNT':
      return {
        current: risks.filter((risk) => risk === requirement.risk).length,
        required: requirement.minimum,
      };
    case 'RISK_SET':
      return {
        current: requirement.risks.filter((risk) => risks.includes(risk)).length,
        required: requirement.risks.length,
      };
  }
}

const outcomeName = (outcome: PizarraSelection['outcome']): string =>
  outcome === 'EMPATE' ? 'X' : outcome;

const riskName = (risk: RiskClass): string =>
  risk === 'SAFE' ? 'SEGURA' : risk === 'MEDIUM' ? 'MEDIA' : 'SORPRESA';

function needTextFor(
  definition: PatternDefinition,
  selections: readonly PizarraSelection[],
  risks: readonly RiskClass[],
  current: number,
  required: number,
): string {
  if (current >= required) return 'LISTO';
  const requirement = definition.requirement;
  if (requirement.kind === 'OUTCOME_COUNT') {
    const missing = requirement.minimum - current;
    return missing === 1
      ? `FALTA ${outcomeName(requirement.outcome)}`
      : `FALTAN ${missing} ${outcomeName(requirement.outcome)}`;
  }
  if (requirement.kind === 'OUTCOME_SET') {
    const missing = requirement.outcomes
      .filter((outcome) => !selections.some((selection) => selection.outcome === outcome))
      .map(outcomeName);
    return `${missing.length === 1 ? 'FALTA' : 'FALTAN'} ${missing.join(' + ')}`;
  }
  if (requirement.kind === 'OUTCOME_SET_WITH_RISK_CAP') {
    const missing = requirement.outcomes
      .filter((outcome) => !selections.some((selection) => selection.outcome === outcome))
      .map(outcomeName);
    if (missing.length > 0) return `${missing.length === 1 ? 'FALTA' : 'FALTAN'} ${missing.join(' + ')}`;
    const excess = risks.filter((risk) => risk === requirement.cappedRisk).length - requirement.maximum;
    return excess > 0 ? `CAMBIÁ ${excess} ANCLA${excess === 1 ? '' : 'S'}` : 'LISTO';
  }
  if (requirement.kind === 'RISK_COUNT') {
    const missing = requirement.minimum - current;
    return missing === 1
      ? `FALTA ${riskName(requirement.risk)}`
      : `FALTAN ${missing} ${riskName(requirement.risk)}`;
  }
  const missing = requirement.risks.filter((risk) => !risks.includes(risk)).map(riskName);
  return `${missing.length === 1 ? 'FALTA' : 'FALTAN'} ${missing.join(' + ')}`;
}

export function effectivePatternMultiplier(
  pattern: PatternDefinition,
  board: PizarraBoard,
): number {
  return board.activeCabalaId === 'PIZARRA_VIEJA' && pattern.id === 'TRIDENTE'
    ? PIZARRA_TUNING.tridenteViejaMultiplier
    : pattern.baseMultiplier;
}

export function patternProgress(
  board: PizarraBoard,
  selections: readonly PizarraSelection[],
): readonly PatternProgress[] {
  const risks = selections.map((selection) => marketFor(board, selection).risk);
  const candidates = PIZARRA_PATTERNS.map((pattern) => {
    const progress = progressFor(pattern, selections, risks);
    const current = Math.min(progress.current, progress.required);
    return {
      pattern,
      current,
      required: progress.required,
      complete: progress.current >= progress.required,
      effectiveMultiplier: effectivePatternMultiplier(pattern, board),
      needText: needTextFor(pattern, selections, risks, current, progress.required),
      possible: progress.required - current <= 3 - selections.length,
    };
  });
  const principalId = [...candidates]
    .filter((candidate) => candidate.complete)
    .sort((left, right) =>
      right.effectiveMultiplier - left.effectiveMultiplier
      || right.pattern.priority - left.pattern.priority,
    )[0]?.pattern.id ?? null;

  return candidates.map((candidate) => ({
    ...candidate,
    principal: candidate.pattern.id === principalId,
  }));
}

export function principalPattern(
  board: PizarraBoard,
  selections: readonly PizarraSelection[],
): ActivatedPattern | null {
  const principal = patternProgress(board, selections).find((progress) => progress.principal);
  return principal
    ? {
        id: principal.pattern.id,
        name: principal.pattern.name,
        multiplier: principal.effectiveMultiplier,
      }
    : null;
}
