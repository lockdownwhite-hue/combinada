export const REEL_IDS = ['RESULT', 'GOALS', 'CARDS'] as const;
export type ReelId = (typeof REEL_IDS)[number];

export const RESULT_OUTCOMES = ['HOME', 'DRAW', 'AWAY'] as const;
export const GOALS_OUTCOMES = ['GOALS_0_1', 'GOALS_2_3', 'GOALS_4_PLUS'] as const;
export const CARDS_OUTCOMES = ['CARDS_0_3', 'CARDS_4_5', 'CARDS_6_PLUS'] as const;
export type ResultOutcome = (typeof RESULT_OUTCOMES)[number];
export type GoalsOutcome = (typeof GOALS_OUTCOMES)[number];
export type CardsOutcome = (typeof CARDS_OUTCOMES)[number];
export type OutcomeId = ResultOutcome | GoalsOutcome | CardsOutcome;

export interface ClubRating {
  readonly id: string;
  readonly name: string;
  readonly shortName: string;
  readonly power: number;
  readonly attack: number;
  readonly defense: number;
  readonly discipline: number;
  readonly home: number;
  readonly crest128: string;
  readonly crest256: string;
}

export interface ReelOutcome {
  readonly id: OutcomeId;
  readonly label: string;
  readonly tokens: number;
  readonly value: number;
  readonly changes: readonly string[];
}

export interface ReelBag {
  readonly id: ReelId;
  readonly label: string;
  readonly outcomes: readonly [ReelOutcome, ReelOutcome, ReelOutcome];
}

export interface Fixture {
  readonly id: string;
  readonly index: number;
  readonly home: ClubRating;
  readonly away: ClubRating;
  readonly bags: readonly [ReelBag, ReelBag, ReelBag];
}

export interface MatchTruth {
  readonly result: ResultOutcome;
  readonly goals: GoalsOutcome;
  readonly cards: CardsOutcome;
  readonly homeGoals: number;
  readonly awayGoals: number;
  readonly homeCards: number;
  readonly awayCards: number;
}

export type Selections = Readonly<Partial<Record<ReelId, OutcomeId>>>;

export interface LedgerEntry {
  readonly id: string;
  readonly currency: 'CASH' | 'TICKETS' | 'RESERVE';
  readonly amount: number;
  readonly reason: string;
  readonly matchday: number;
  readonly play: number;
}

export interface TriggerEvent {
  readonly charmId: string;
  readonly name: string;
  readonly message: string;
  readonly before?: number;
  readonly after?: number;
}

export type RunMode = 'RANDOM' | 'SAFE';
export type SafeBlueprint = 'DRAW_ENGINE' | 'CARD_STORM' | 'AWAY_SNOWBALL' | 'HOLD_FORTRESS';
export type RunPhase = 'SELECT' | 'REVEAL' | 'BANK_DECISION' | 'SETTLED' | 'MATCHDAY_DECISION' | 'TARGET' | 'SHOP' | 'BOOKIE_CALL' | 'FINAL';

export interface PayoutLayers {
  readonly baseValues: Readonly<Record<ReelId, number>>;
  readonly marketMultipliers: Readonly<Record<ReelId, number>>;
  readonly hitValueSum: number;
  readonly basePerfectMultiplier: number;
  readonly parlayLineMultiplierBps: number;
  readonly globalParlayMultiplierBps: number;
}

export interface PlaySettlement {
  readonly kind: 'ORDINARY' | 'BANKED' | 'PERFECT_PARLAY' | 'FAILED_HOLD';
  readonly hits: Readonly<Record<ReelId, boolean>>;
  readonly values: Readonly<Record<ReelId, number>>;
  readonly bankAmount: number;
  readonly payout: number;
  readonly perfecta: boolean;
  readonly layers: PayoutLayers;
  readonly triggers: readonly TriggerEvent[];
}

export interface PlayHistory {
  readonly matchday: number;
  readonly play: number;
  readonly fixtureId: string;
  readonly selections: Readonly<Record<ReelId, OutcomeId>>;
  readonly truth: MatchTruth;
  readonly settlement: PlaySettlement;
}
