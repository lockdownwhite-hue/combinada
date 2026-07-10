import { roundGuita } from "./odds";
import { calculateCabalaTicketModeTierMultiplier } from "./relics";

import type { CabalaDefinition } from "./relics";
import type { Ticket, TicketLeg } from "./tickets";

export const TICKET_MODES = ["sistema", "directo", "seguro"] as const;

export type TicketMode = (typeof TICKET_MODES)[number];

export type TicketTierKind =
  "recovery" | "partial" | "full" | "jackpot" | "covered";

export interface TicketPayoutTier {
  readonly hitsRequired: number;
  readonly payout: number;
  readonly multiplier: number;
  readonly label: string;
  readonly kind: TicketTierKind;
}

export interface TicketModeOutcome {
  readonly mode: TicketMode;
  readonly hits: number;
  readonly totalLegs: number;
  readonly payout: number;
  readonly status: "won" | "partial" | "lost";
  readonly modeMultiplier: number;
  readonly tier: TicketPayoutTier | null;
  readonly tiers: readonly TicketPayoutTier[];
  readonly protectedFailure: boolean;
  readonly explanation: string;
}

export function defaultTicketModeForFecha(fecha: number): TicketMode {
  return fecha <= 2 ? "sistema" : "sistema";
}

export function modeLabel(mode: TicketMode): string {
  switch (mode) {
    case "sistema":
      return "SISTEMA";
    case "directo":
      return "DIRECTO";
    case "seguro":
      return "SEGURO";
  }
}

export function calculateTicketPayoutTiers(
  ticket: Ticket,
  fullPayout = ticket.potentialPayout,
  cabalas: readonly CabalaDefinition[] = []
): readonly TicketPayoutTier[] {
  return applyCabalaModeTierMultipliers(
    tiersForMode(ticket.mode, ticket.legs.length, ticket.stake, fullPayout),
    ticket.mode,
    cabalas
  );
}

export function calculateTicketModeOutcome(input: {
  readonly ticket: Ticket;
  readonly legResults: readonly {
    readonly leg: TicketLeg;
    readonly won: boolean;
  }[];
  readonly fullPayout: number;
  readonly cabalas?: readonly CabalaDefinition[];
}): TicketModeOutcome {
  const hits = input.legResults.filter((legResult) => legResult.won).length;
  const totalLegs = input.ticket.legs.length;
  const tiers = calculateTicketPayoutTiers(
    input.ticket,
    input.fullPayout,
    input.cabalas
  );
  const tier =
    [...tiers]
      .filter((candidate) => hits >= candidate.hitsRequired)
      .sort((left, right) => right.hitsRequired - left.hitsRequired)[0] ?? null;
  const payout = tier?.payout ?? 0;
  const protectedFailure =
    input.ticket.mode === "seguro" && tier?.kind === "covered";
  const status = payout <= 0 ? "lost" : hits >= totalLegs ? "won" : "partial";
  const modeMultiplier =
    input.fullPayout > 0 && tier
      ? roundMultiplier(tier.payout / input.fullPayout)
      : 0;

  return {
    mode: input.ticket.mode,
    hits,
    totalLegs,
    payout,
    status,
    modeMultiplier,
    tier,
    tiers,
    protectedFailure,
    explanation: explainModeOutcome({
      mode: input.ticket.mode,
      hits,
      totalLegs,
      payout,
      tier,
      protectedFailure
    })
  };
}

function tiersForMode(
  mode: TicketMode,
  legCount: number,
  stake: number,
  fullPayout: number
): readonly TicketPayoutTier[] {
  switch (mode) {
    case "directo":
      return [
        tier(
          legCount,
          fullPayout * directModeMultiplier(legCount),
          "full",
          `${legCount}/${legCount} pega`,
          directModeMultiplier(legCount)
        )
      ];
    case "seguro":
      return seguroTiers(legCount, stake, fullPayout);
    case "sistema":
      return sistemaTiers(legCount, stake, fullPayout);
  }
}

function sistemaTiers(
  legCount: number,
  stake: number,
  fullPayout: number
): readonly TicketPayoutTier[] {
  if (legCount <= 2) {
    return [
      tier(
        1,
        stake * 1.7,
        "recovery",
        "1/2 rescata",
        ratio(stake * 1.7, fullPayout)
      ),
      tier(2, fullPayout * 0.9, "full", "2/2 pega", 0.9)
    ];
  }

  if (legCount === 3) {
    return [
      tier(2, fullPayout * 0.45, "partial", "2/3 pega", 0.45),
      tier(3, fullPayout * 0.92, "full", "3/3 pega", 0.92)
    ];
  }

  return [
    tier(
      2,
      stake * 0.8,
      "recovery",
      "2/4 rescata",
      ratio(stake * 0.65, fullPayout)
    ),
    tier(3, fullPayout * 0.4, "partial", "3/4 pega", 0.4),
    tier(4, fullPayout * 1.08, "jackpot", "4/4 jackpot", 1.08)
  ];
}

function seguroTiers(
  legCount: number,
  stake: number,
  fullPayout: number
): readonly TicketPayoutTier[] {
  const protectedHits = Math.max(1, legCount - 1);

  return [
    tier(
      protectedHits,
      Math.max(stake * 1.5, fullPayout * 0.33),
      "covered",
      `${protectedHits}/${legCount} cubre`,
      ratio(Math.max(stake * 1.5, fullPayout * 0.33), fullPayout)
    ),
    tier(
      legCount,
      fullPayout * 0.78,
      "full",
      `${legCount}/${legCount} pega`,
      0.78
    )
  ];
}

function tier(
  hitsRequired: number,
  payout: number,
  kind: TicketTierKind,
  label: string,
  multiplier: number
): TicketPayoutTier {
  return {
    hitsRequired,
    payout: roundGuita(Math.max(0, payout)),
    multiplier: roundMultiplier(multiplier),
    label,
    kind
  };
}

function directModeMultiplier(legCount: number): number {
  if (legCount >= 4) {
    return 1.2;
  }

  if (legCount >= 3) {
    return 1.12;
  }

  if (legCount >= 2) {
    return 1.06;
  }

  return 1;
}

function applyCabalaModeTierMultipliers(
  tiers: readonly TicketPayoutTier[],
  mode: TicketMode,
  cabalas: readonly CabalaDefinition[]
): readonly TicketPayoutTier[] {
  return tiers.map((tierOption) => {
    const cabalaMultiplier = calculateCabalaTicketModeTierMultiplier(
      mode,
      tierOption.kind,
      cabalas
    );

    if (cabalaMultiplier === 1) {
      return tierOption;
    }

    return {
      ...tierOption,
      payout: roundGuita(tierOption.payout * cabalaMultiplier),
      multiplier: roundMultiplier(tierOption.multiplier * cabalaMultiplier)
    };
  });
}

function ratio(value: number, fullPayout: number): number {
  return fullPayout > 0 ? value / fullPayout : 0;
}

function roundMultiplier(value: number): number {
  return Math.round(value * 10000) / 10000;
}

function explainModeOutcome(input: {
  readonly mode: TicketMode;
  readonly hits: number;
  readonly totalLegs: number;
  readonly payout: number;
  readonly tier: TicketPayoutTier | null;
  readonly protectedFailure: boolean;
}): string {
  if (!input.tier || input.payout <= 0) {
    return `${modeLabel(input.mode)}: ${input.hits}/${input.totalLegs}, no cobra.`;
  }

  if (input.protectedFailure) {
    return `${modeLabel(input.mode)}: cubrió una caída y cobra ${input.payout}.`;
  }

  return `${modeLabel(input.mode)}: ${input.tier.label}, cobra ${input.payout}.`;
}
