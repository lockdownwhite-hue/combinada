export const PIZARRA_OUTCOMES = ['LOCAL', 'EMPATE', 'VISITANTE'] as const;
export type PizarraOutcome = (typeof PIZARRA_OUTCOMES)[number];

export type ProbabilityTokenCount = 1 | 2 | 3 | 4;
export type RiskClass = 'SAFE' | 'MEDIUM' | 'RISKY';
export type MarketRole = 'ANCHOR' | 'LINK' | 'BLAST';
export type JugadaNumber = 1 | 2 | 3;
export type PresentationSpeed = 1 | 2 | 4;

export type PatternId =
  | 'FORTIN'
  | 'TRIDENTE'
  | 'CONTRA_LA_CASA'
  | 'ESCALERA_DE_CUOTA'
  | 'MUFA_TOTAL';

export type CabalaId =
  | 'LA_X_MARCADA'
  | 'GUALICHO_VISITANTE'
  | 'PIZARRA_VIEJA'
  | 'BOLETO_GRAPADO'
  | 'PATA_DE_CONEJO'
  | 'DADO_MUFA';

export type CabalaFamily =
  | 'CONTROL'
  | 'CODICIA'
  | 'PATRON'
  | 'RESCATE'
  | 'CONSTANCIA'
  | 'CAOS';

export interface FixtureMarket {
  readonly outcome: PizarraOutcome;
  readonly tokens: ProbabilityTokenCount;
  readonly value: number;
  readonly risk: RiskClass;
}

export interface PizarraFixture {
  readonly id: string;
  readonly local: {
    readonly id: string;
    readonly name: string;
    readonly shortName: string;
  };
  readonly visitante: {
    readonly id: string;
    readonly name: string;
    readonly shortName: string;
  };
  readonly markets: Readonly<Record<PizarraOutcome, FixtureMarket>>;
}

export interface PizarraBoard {
  readonly schemaVersion: 1;
  readonly seed: string;
  readonly targetScore: number;
  readonly activeCabalaId: CabalaId | null;
  readonly fixtures: readonly PizarraFixture[];
}

export type PatternRequirement =
  | {
      readonly kind: 'OUTCOME_COUNT';
      readonly outcome: PizarraOutcome;
      readonly minimum: number;
    }
  | {
      readonly kind: 'OUTCOME_SET';
      readonly outcomes: readonly PizarraOutcome[];
    }
  | {
      readonly kind: 'OUTCOME_SET_WITH_RISK_CAP';
      readonly outcomes: readonly PizarraOutcome[];
      readonly cappedRisk: RiskClass;
      readonly maximum: number;
    }
  | {
      readonly kind: 'RISK_COUNT';
      readonly risk: RiskClass;
      readonly minimum: number;
    }
  | {
      readonly kind: 'RISK_SET';
      readonly risks: readonly RiskClass[];
    };

export interface PatternDefinition {
  readonly id: PatternId;
  readonly name: string;
  readonly symbol: string;
  readonly requirementText: string;
  readonly baseMultiplier: number;
  /** Higher priority wins when one Jugada completes several patterns. */
  readonly priority: number;
  readonly requirement: PatternRequirement;
}

export interface PatternProgress {
  readonly pattern: PatternDefinition;
  readonly current: number;
  readonly required: number;
  readonly complete: boolean;
  readonly principal: boolean;
  readonly effectiveMultiplier: number;
  readonly needText: string;
  readonly possible: boolean;
}

export type PatternImpactKind = 'NONE' | 'ADVANCE' | 'COMPLETE' | 'ACTIVE';

export interface PatternImpactPreview {
  readonly kind: PatternImpactKind;
  readonly patternId: PatternId | null;
  readonly patternName: string | null;
  readonly patternSymbol: string | null;
  readonly current: number;
  readonly required: number;
  readonly multiplier: number;
}

export interface SelectionDecisionPreview {
  readonly legal: boolean;
  readonly role: MarketRole;
  readonly expectedContribution: number;
  readonly againstTokens: number;
  readonly patternImpact: PatternImpactPreview;
  readonly projectedPerfectScore: number | null;
}

export interface PizarraSelection {
  readonly fixtureId: string;
  readonly outcome: PizarraOutcome;
}

export interface LockedJugadaLeg extends PizarraSelection {
  readonly order: 1 | 2 | 3;
  readonly value: number;
  readonly tokens: ProbabilityTokenCount;
  readonly risk: RiskClass;
}

export interface ActivatedPattern {
  readonly id: PatternId;
  readonly name: string;
  readonly multiplier: number;
}

export interface LockedJugada {
  readonly schemaVersion: 1;
  readonly boardSeed: string;
  readonly number: JugadaNumber;
  readonly activeCabalaId: CabalaId | null;
  readonly legs: readonly LockedJugadaLeg[];
  readonly principalPattern: ActivatedPattern | null;
  readonly perfectPotentialScore: number;
}

export type HighlightTemplate =
  | 'LOCAL_GOAL'
  | 'VISITOR_GOAL'
  | 'SAVE'
  | 'SHOT_WIDE'
  | 'LATE_EQUALIZER'
  | 'VAR_REVERSAL'
  | 'SCORELESS_FINAL'
  | 'COMEBACK_GOAL';

export interface PlannedFixtureResult {
  readonly fixtureId: string;
  readonly outcome: PizarraOutcome;
  readonly highlight: HighlightTemplate;
}

export interface JugadaTruthPlan {
  readonly schemaVersion: 1;
  readonly seed: string;
  readonly number: JugadaNumber;
  readonly results: readonly PlannedFixtureResult[];
}

export interface ResolvedLeg extends LockedJugadaLeg {
  readonly actualOutcome: PizarraOutcome;
  readonly hit: boolean;
  readonly scoredValue: number;
}

export interface JugadaSettlement {
  readonly status: 'SCORED';
  readonly legs: readonly ResolvedLeg[];
  readonly hitCount: number;
  readonly hitValueSum: number;
  readonly patternStatus: 'NONE' | 'ACTIVE' | 'BROKEN' | 'GRAPADO';
  readonly appliedPatternMultiplier: number;
  readonly perfecta: boolean;
  readonly perfectaMultiplier: 1 | 2;
  readonly totalScore: number;
  readonly triggers: readonly CabalaTrigger[];
}

export type RevealState = 'HIT' | 'MISS' | 'UNRESOLVED';

export type CashOutQuote =
  | {
      readonly available: false;
      readonly reason: 'NEEDS_TWO_HITS_AND_ONE_UNRESOLVED';
    }
  | {
      readonly available: true;
      readonly bankedNow: number;
      readonly successfulLegValue: number;
      readonly missScore: number;
      readonly futureValueSold: number;
      readonly upsideOverOffer: number;
      readonly patternStatus: 'NONE' | 'CHASE_ACTIVE';
      readonly chasePotentialScore: number;
      readonly lastLegTokens: ProbabilityTokenCount;
    };

export interface CashOutSettlement {
  readonly status: 'CASHED_OUT';
  readonly creditedScore: number;
  readonly lockedAtLeg: 2;
}

export type CabalaEffect =
  | { readonly kind: 'MUTATE_WEAKEST_DRAW'; readonly addedTokens: 1 }
  | {
      readonly kind: 'BOOST_VISITOR_VALUE';
      readonly maximumTokens: 2;
      readonly bonusValue: number;
    }
  | {
      readonly kind: 'BOOST_PATTERN';
      readonly patternId: 'TRIDENTE';
      readonly multiplier: number;
    }
  | {
      readonly kind: 'PRESERVE_BROKEN_PATTERN';
      readonly failedLegs: 1;
      readonly multiplierFraction: 0.5;
    }
  | {
      readonly kind: 'BOOST_RISK_VALUE';
      readonly risk: 'SAFE' | 'RISKY';
      readonly bonusValue: number;
    };

export interface CabalaDefinition {
  readonly id: CabalaId;
  readonly name: string;
  readonly symbol: string;
  readonly family: CabalaFamily;
  readonly playstyle: string;
  readonly description: string;
  readonly effect: CabalaEffect;
}

export interface CabalaTrigger {
  readonly cabalaId: CabalaId;
  readonly cabalaName: string;
  readonly kind: 'BOARD' | 'VALUE' | 'PATTERN' | 'SCORING';
  readonly message: string;
  readonly affectedFixtureIds: readonly string[];
  readonly before: number;
  readonly after: number;
}

export interface CabalaApplication {
  readonly board: PizarraBoard;
  readonly trigger: CabalaTrigger;
}
