import { clamp, probabilityToDecimalOdds, roundTo } from "./odds";

import type { Match } from "./matches";

export const MARKET_TYPES = [
  "home_win",
  "draw",
  "away_win",
  "over_2_5_goals",
  "under_2_5_goals",
  "both_score",
  "over_4_5_cards",
  "goal_after_80"
] as const;

export type MarketType = (typeof MARKET_TYPES)[number];

export interface MarketDefinition {
  readonly type: MarketType;
  readonly label: string;
  readonly hint: string;
}

export interface MatchProbabilities {
  readonly homeWin: number;
  readonly draw: number;
  readonly awayWin: number;
  readonly over25Goals: number;
  readonly under25Goals: number;
  readonly bothScore: number;
  readonly over45Cards: number;
  readonly goalAfter80: number;
}

export interface MarketOption {
  readonly id: string;
  readonly matchId: string;
  readonly type: MarketType;
  readonly label: string;
  readonly hint: string;
  readonly probability: number;
  readonly decimalOdds: number;
  readonly riskLabel: string;
}

export function generateMarketsForMatch(
  match: Match,
  definitions: readonly MarketDefinition[]
): readonly MarketOption[] {
  return definitions.map((definition) => {
    const probability = probabilityForMarket(
      match.probabilities,
      definition.type
    );

    return {
      id: `${match.id}:${definition.type}`,
      matchId: match.id,
      type: definition.type,
      label: definition.label,
      hint: definition.hint,
      probability,
      decimalOdds: probabilityToDecimalOdds(probability),
      riskLabel: riskLabelForProbability(probability)
    };
  });
}

export function probabilityForMarket(
  probabilities: MatchProbabilities,
  marketType: MarketType
): number {
  switch (marketType) {
    case "home_win":
      return probabilities.homeWin;
    case "draw":
      return probabilities.draw;
    case "away_win":
      return probabilities.awayWin;
    case "over_2_5_goals":
      return probabilities.over25Goals;
    case "under_2_5_goals":
      return probabilities.under25Goals;
    case "both_score":
      return probabilities.bothScore;
    case "over_4_5_cards":
      return probabilities.over45Cards;
    case "goal_after_80":
      return probabilities.goalAfter80;
  }
}

export function normalizeThreeWayProbabilities(
  homeWin: number,
  draw: number,
  awayWin: number
): Pick<MatchProbabilities, "homeWin" | "draw" | "awayWin"> {
  const safeHome = clamp(homeWin, 0.05, 0.85);
  const safeDraw = clamp(draw, 0.08, 0.45);
  const safeAway = clamp(awayWin, 0.05, 0.85);
  const total = safeHome + safeDraw + safeAway;

  return {
    homeWin: roundTo(safeHome / total, 4),
    draw: roundTo(safeDraw / total, 4),
    awayWin: roundTo(safeAway / total, 4)
  };
}

export function riskLabelForProbability(probability: number): string {
  if (probability >= 0.62) {
    return "tranqui, pero no gratis";
  }

  if (probability >= 0.45) {
    return "picado";
  }

  if (probability >= 0.28) {
    return "viene con mufa";
  }

  return "boleto al humo";
}
