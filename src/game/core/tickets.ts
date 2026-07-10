import { calculatePayout, combinedOdds, roundGuita } from "./odds";

import type { MarketOption, MarketType } from "./markets";
import type { TicketMode } from "./ticketModes";

export type TicketStatus = "draft" | "closed" | "resolved";

export interface TicketLeg {
  readonly id: string;
  readonly matchId: string;
  readonly marketId: string;
  readonly marketType: MarketType;
  readonly label: string;
  readonly decimalOdds: number;
  readonly probability: number;
}

export interface Ticket {
  readonly id: string;
  readonly mode: TicketMode;
  readonly stake: number;
  readonly legs: readonly TicketLeg[];
  readonly status: TicketStatus;
  readonly createdAt: number;
  readonly closedAt?: number;
  readonly potentialPayout: number;
  readonly combinedOdds: number;
}

export interface BuildTicketInput {
  readonly id: string;
  readonly mode?: TicketMode;
  readonly stake: number;
  readonly markets: readonly MarketOption[];
  readonly createdAt?: number;
}

export function buildTicket(input: BuildTicketInput): Ticket {
  if (input.markets.length === 0) {
    throw new Error("El boleto necesita al menos una pierna.");
  }

  if (input.stake <= 0) {
    throw new Error("El stake del boleto tiene que ser mayor a 0.");
  }

  assertNoDuplicateMarkets(input.markets);
  assertNoConflictingMarkets(input.markets);

  const legs = input.markets.map(marketToLeg);
  const odds = legs.map((leg) => leg.decimalOdds);

  return {
    id: input.id,
    mode: input.mode ?? "directo",
    stake: roundGuita(input.stake),
    legs,
    status: "draft",
    createdAt: input.createdAt ?? 0,
    potentialPayout: calculatePayout(input.stake, odds),
    combinedOdds: combinedOdds(odds)
  };
}

export function findConflictingMarket(
  markets: readonly MarketOption[],
  candidate: MarketOption
): MarketOption | undefined {
  return markets.find((market) => marketsConflict(market, candidate));
}

export function closeTicket(ticket: Ticket, closedAt: number): Ticket {
  if (ticket.status !== "draft") {
    throw new Error("Solo se puede cerrar un boleto en borrador.");
  }

  return {
    ...ticket,
    status: "closed",
    closedAt
  };
}

export function markTicketResolved(ticket: Ticket): Ticket {
  if (ticket.status !== "closed") {
    throw new Error("Solo se puede resolver un boleto cerrado.");
  }

  return {
    ...ticket,
    status: "resolved"
  };
}

function marketToLeg(market: MarketOption): TicketLeg {
  return {
    id: `${market.matchId}:${market.type}`,
    matchId: market.matchId,
    marketId: market.id,
    marketType: market.type,
    label: market.label,
    decimalOdds: market.decimalOdds,
    probability: market.probability
  };
}

function assertNoDuplicateMarkets(markets: readonly MarketOption[]): void {
  const seen = new Set<string>();

  for (const market of markets) {
    if (seen.has(market.id)) {
      throw new Error(`Mercado duplicado en el boleto: ${market.id}.`);
    }

    seen.add(market.id);
  }
}

function assertNoConflictingMarkets(markets: readonly MarketOption[]): void {
  for (let leftIndex = 0; leftIndex < markets.length; leftIndex += 1) {
    for (
      let rightIndex = leftIndex + 1;
      rightIndex < markets.length;
      rightIndex += 1
    ) {
      if (marketsConflict(markets[leftIndex], markets[rightIndex])) {
        throw new Error("Mufa matemática: esas patas se pisan.");
      }
    }
  }
}

function marketsConflict(left: MarketOption, right: MarketOption): boolean {
  if (left.matchId !== right.matchId) {
    return false;
  }

  if (left.id === right.id) {
    return false;
  }

  return (
    sameExclusiveGroup(left.type, right.type, [
      "home_win",
      "draw",
      "away_win"
    ]) ||
    sameExclusiveGroup(left.type, right.type, [
      "over_2_5_goals",
      "under_2_5_goals"
    ])
  );
}

function sameExclusiveGroup(
  leftType: MarketType,
  rightType: MarketType,
  group: readonly MarketType[]
): boolean {
  return group.includes(leftType) && group.includes(rightType);
}
