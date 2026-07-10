import { calculateComboResult } from "../content/comboTuning";
import { roundGuita } from "./odds";
import { createRng, nextFloat, nextInt } from "./rng";
import {
  applyCabalaLegWinOverrides,
  applyCabalaMatchResultEffects,
  calculateCabalaInsurancePayout,
  calculateCabalaPayout
} from "./relics";
import { markTicketResolved } from "./tickets";
import { calculateTicketModeOutcome, modeLabel } from "./ticketModes";

import type { Match, Matchday, MatchdayModifier } from "./matches";
import type { ComboResult } from "../content/comboTuning";
import type { MarketType } from "./markets";
import type { CabalaDefinition } from "./relics";
import type { RngResult, RngState } from "./rng";
import type { Ticket, TicketLeg } from "./tickets";
import type { TicketModeOutcome } from "./ticketModes";

export type MatchWinner = "home" | "draw" | "away";

export interface MatchResult {
  readonly matchId: string;
  readonly homeGoals: number;
  readonly awayGoals: number;
  readonly totalGoals: number;
  readonly cards: number;
  readonly lateGoalMinute?: number;
  readonly winner: MatchWinner;
}

export interface TicketLegResolution {
  readonly leg: TicketLeg;
  readonly won: boolean;
  readonly detail: string;
}

export interface TicketResolution {
  readonly ticket: Ticket;
  readonly status: "won" | "partial" | "lost";
  readonly payout: number;
  readonly payoutBreakdown: PayoutBreakdown;
  readonly modeOutcome: TicketModeOutcome;
  readonly legResults: readonly TicketLegResolution[];
  readonly failedLegIds: readonly string[];
  readonly adjustedMatchResults: readonly MatchResult[];
  readonly cabalaNotes: readonly string[];
  readonly explanation: string;
}

export interface PayoutBreakdownStep {
  readonly id: string;
  readonly kind:
    "base" | "hits" | "mode" | "odds" | "combo" | "cabala" | "boss" | "total";
  readonly label: string;
  readonly multiplier?: number;
  readonly amount?: number;
  readonly detail?: string;
}

export interface PayoutBreakdown {
  readonly stake: number;
  readonly hits: number;
  readonly totalLegs: number;
  readonly combinedOdds: number;
  readonly basePayout: number;
  readonly modeMultiplier: number;
  readonly cabalaMultiplier: number;
  readonly legOverrideMultiplier: number;
  readonly comboMultiplier: number;
  readonly bossMultiplier: number;
  readonly finalPayout: number;
  readonly steps: readonly PayoutBreakdownStep[];
}

export interface ResolveTicketContext {
  readonly matchdayModifier?: MatchdayModifier;
  readonly matches?: readonly Match[];
}

export function resolveMatchday(matchday: Matchday): readonly MatchResult[] {
  let rng = createRng(matchday.resolutionSeed);
  const results: MatchResult[] = [];

  for (const match of matchday.matches) {
    const [result, nextRng] = resolveMatch(match, rng);
    results.push(result);
    rng = nextRng;
  }

  return results;
}

export function resolveTicket(
  ticket: Ticket,
  matchResults: readonly MatchResult[],
  cabalas: readonly CabalaDefinition[] = [],
  context: ResolveTicketContext = {}
): TicketResolution {
  if (ticket.status !== "closed") {
    throw new Error("El boleto tiene que estar cerrado para resolverse.");
  }

  const resolvedTicket = markTicketResolved(ticket);
  const matchEffectResult = applyCabalaMatchResultEffects(
    ticket,
    matchResults,
    cabalas
  );
  const baseLegResults = ticket.legs.map((leg) =>
    resolveTicketLeg(leg, matchEffectResult.results)
  );
  const legEffectResult = applyCabalaLegWinOverrides(baseLegResults, cabalas);
  const legResults = legEffectResult.legResults;
  const failedLegIds = legResults
    .filter((legResult) => !legResult.won)
    .map((legResult) => legResult.leg.id);
  const cabalaAdjustedPayout = calculateCabalaPayout(
    ticket.potentialPayout,
    ticket.legs,
    cabalas
  );
  const comboResult = calculateComboResult({
    ticket,
    cabalas,
    modifier: context.matchdayModifier,
    matches: context.matches
  });
  const fullPayout = roundGuita(
    cabalaAdjustedPayout *
      legEffectResult.payoutMultiplier *
      comboResult.multiplier
  );
  const modeOutcome = calculateTicketModeOutcome({
    ticket,
    legResults,
    fullPayout,
    cabalas
  });
  const insurance =
    failedLegIds.length === 0
      ? { payout: 0, notes: [] }
      : calculateCabalaInsurancePayout(ticket, failedLegIds, cabalas);
  const payoutFromMode = modeOutcome.payout;
  const payout = Math.max(payoutFromMode, insurance.payout);
  const status =
    payoutFromMode > 0
      ? modeOutcome.status
      : insurance.payout > 0
        ? "lost"
        : "lost";
  const payoutBreakdown = buildPayoutBreakdown({
    ticket,
    payout,
    status,
    modeOutcome,
    cabalaAdjustedPayout,
    legOverrideMultiplier: legEffectResult.payoutMultiplier,
    comboResult
  });
  const payoutNotes =
    payout > 0 &&
    (fullPayout !== ticket.potentialPayout ||
      cabalas.some((cabala) =>
        cabala.effects.some(
          (effect) =>
            effect.kind === "ticket_mode_tier_multiplier" &&
            effect.mode === ticket.mode &&
            modeOutcome.tier &&
            (effect.tierKinds === undefined ||
              effect.tierKinds.includes(modeOutcome.tier.kind))
        )
      ))
      ? buildPayoutCabalaNotes(ticket, cabalas, fullPayout, modeOutcome)
      : [];
  const cabalaNotes = [
    ...matchEffectResult.notes,
    ...legEffectResult.notes,
    ...insurance.notes,
    ...payoutNotes
  ];

  return {
    ticket: resolvedTicket,
    status,
    payout,
    payoutBreakdown,
    modeOutcome,
    legResults,
    failedLegIds,
    adjustedMatchResults: matchEffectResult.results,
    cabalaNotes,
    explanation: explainTicketResolution({
      legResults,
      payout,
      status,
      modeOutcome,
      cabalaNotes
    })
  };
}

function buildPayoutCabalaNotes(
  ticket: Ticket,
  cabalas: readonly CabalaDefinition[],
  winPayout: number,
  modeOutcome: TicketModeOutcome
): readonly string[] {
  const notes: string[] = [];

  for (const cabala of cabalas) {
    for (const effect of cabala.effects) {
      if (effect.kind === "ticket_payout_multiplier") {
        notes.push(`${cabala.name}: subió el cobro a ${winPayout}.`);
      }

      if (
        effect.kind === "ticket_mode_tier_multiplier" &&
        effect.mode === ticket.mode &&
        modeOutcome.tier &&
        (effect.tierKinds === undefined ||
          effect.tierKinds.includes(modeOutcome.tier.kind))
      ) {
        notes.push(`${cabala.name}: empujó ${modeLabel(ticket.mode)}.`);
      }

      if (
        effect.kind === "market_payout_multiplier" &&
        ticket.legs.some(
          (leg) =>
            effect.marketTypes.includes(leg.marketType) &&
            (effect.minDecimalOdds === undefined ||
              leg.decimalOdds >= effect.minDecimalOdds)
        )
      ) {
        notes.push(`${cabala.name}: empujó una pata a ${winPayout}.`);
      }
    }
  }

  return notes.length > 0 ? notes : [`Cábala: subió el cobro a ${winPayout}.`];
}

export function resolveMarketResult(
  marketType: MarketType,
  result: MatchResult
): boolean {
  switch (marketType) {
    case "home_win":
      return result.winner === "home";
    case "draw":
      return result.winner === "draw";
    case "away_win":
      return result.winner === "away";
    case "over_2_5_goals":
      return result.totalGoals > 2.5;
    case "under_2_5_goals":
      return result.totalGoals < 2.5;
    case "both_score":
      return result.homeGoals > 0 && result.awayGoals > 0;
    case "over_4_5_cards":
      return result.cards > 4.5;
    case "goal_after_80":
      return result.lateGoalMinute !== undefined;
  }
}

function resolveMatch(match: Match, rng: RngState): RngResult<MatchResult> {
  const [homeGoals, afterHomeGoals] = samplePoisson(
    rng,
    match.expectedGoals.home
  );
  const [awayGoals, afterAwayGoals] = samplePoisson(
    afterHomeGoals,
    match.expectedGoals.away
  );
  const [cards, afterCards] = samplePoisson(
    afterAwayGoals,
    match.expectedCards
  );
  const [lateRoll, afterLateRoll] = nextFloat(afterCards);
  let nextRng = afterLateRoll;
  let lateGoalMinute: number | undefined;

  if (homeGoals + awayGoals > 0 && lateRoll < match.probabilities.goalAfter80) {
    const [minute, afterMinute] = nextInt(nextRng, 81, 96);
    lateGoalMinute = minute;
    nextRng = afterMinute;
  }

  return [
    {
      matchId: match.id,
      homeGoals,
      awayGoals,
      totalGoals: homeGoals + awayGoals,
      cards,
      lateGoalMinute,
      winner: winnerFromGoals(homeGoals, awayGoals)
    },
    nextRng
  ];
}

function samplePoisson(rng: RngState, lambda: number): RngResult<number> {
  const limit = Math.exp(-lambda);
  let product = 1;
  let count = 0;
  let nextRng = rng;

  while (product > limit && count < 12) {
    const [roll, afterRoll] = nextFloat(nextRng);
    nextRng = afterRoll;
    product *= roll;
    count += 1;
  }

  return [Math.max(0, count - 1), nextRng];
}

function winnerFromGoals(homeGoals: number, awayGoals: number): MatchWinner {
  if (homeGoals > awayGoals) {
    return "home";
  }

  if (awayGoals > homeGoals) {
    return "away";
  }

  return "draw";
}

function resolveTicketLeg(
  leg: TicketLeg,
  matchResults: readonly MatchResult[]
): TicketLegResolution {
  const result = matchResults.find(
    (matchResult) => matchResult.matchId === leg.matchId
  );

  if (!result) {
    throw new Error(`No hay resultado para el partido ${leg.matchId}.`);
  }

  return {
    leg,
    won: resolveMarketResult(leg.marketType, result),
    detail: describeLegResult(leg, result)
  };
}

function describeLegResult(leg: TicketLeg, result: MatchResult): string {
  const score = `${result.homeGoals}-${result.awayGoals}`;
  const lateText =
    result.lateGoalMinute === undefined
      ? "sin gol tarde"
      : `gol al ${result.lateGoalMinute}`;

  return `${leg.label}: salió ${score}, ${result.cards} tarjetas, ${lateText}.`;
}

interface ExplainTicketResolutionInput {
  readonly legResults: readonly TicketLegResolution[];
  readonly payout: number;
  readonly status: TicketResolution["status"];
  readonly modeOutcome: TicketModeOutcome;
  readonly cabalaNotes: readonly string[];
}

function explainTicketResolution(input: ExplainTicketResolutionInput): string {
  if (input.status === "won") {
    const cabalaText = input.cabalaNotes.length > 0 ? " con cábala metida" : "";

    return `Pegó la combinada${cabalaText}: cobramos ${roundGuita(
      input.payout
    )} de saldo.`;
  }

  if (input.status === "partial") {
    return `${input.modeOutcome.explanation} El boleto queda vivo: cobramos ${roundGuita(
      input.payout
    )}.`;
  }

  return explainTicketLoss(input.legResults, input.payout, input.cabalaNotes);
}

function buildPayoutBreakdown(input: {
  readonly ticket: Ticket;
  readonly payout: number;
  readonly status: TicketResolution["status"];
  readonly modeOutcome: TicketModeOutcome;
  readonly cabalaAdjustedPayout: number;
  readonly legOverrideMultiplier: number;
  readonly comboResult: ComboResult;
}): PayoutBreakdown {
  const cabalaMultiplier =
    input.ticket.potentialPayout > 0
      ? roundMultiplier(
          input.cabalaAdjustedPayout / input.ticket.potentialPayout
        )
      : 1;
  const comboSteps = input.comboResult.steps.filter(
    (step) => step.tag !== "boss"
  );
  const bossSteps = input.comboResult.steps.filter(
    (step) => step.tag === "boss"
  );
  const comboMultiplier = roundMultiplier(
    comboSteps.reduce((total, step) => total * step.multiplier, 1)
  );
  const bossMultiplier = roundMultiplier(
    bossSteps.reduce((total, step) => total * step.multiplier, 1)
  );
  const lost = input.status === "lost" && input.payout <= 0;
  const hitDetail =
    lost && input.ticket.mode === "directo"
      ? "UNA PATA TIRÓ TODO"
      : lost
        ? "NO COBRA"
        : input.modeOutcome.status === "partial"
          ? "COBRA PARCIAL"
          : "SIGUE";
  const steps: PayoutBreakdownStep[] = [
    {
      id: "stake",
      kind: "base",
      label: `APUESTA ${input.ticket.stake}`,
      amount: input.ticket.stake
    },
    {
      id: "hits",
      kind: "hits",
      label: `PATAS ${input.modeOutcome.hits}/${input.modeOutcome.totalLegs}`,
      amount: input.modeOutcome.hits,
      detail: hitDetail
    },
    {
      id: `modo-${input.ticket.mode}`,
      kind: "mode",
      label: `${modeLabel(input.ticket.mode)} ${
        input.modeOutcome.tier?.label.toUpperCase() ?? "SIN COBRO"
      }`,
      multiplier:
        input.modeOutcome.modeMultiplier > 0
          ? input.modeOutcome.modeMultiplier
          : undefined,
      amount: input.modeOutcome.payout
    },
    {
      id: "odds",
      kind: "odds",
      label: `CUOTA x${input.ticket.combinedOdds.toFixed(2)}`,
      multiplier: input.ticket.combinedOdds,
      amount: input.ticket.potentialPayout
    }
  ];

  if (input.status !== "lost") {
    for (const comboStep of comboSteps) {
      steps.push({
        id: comboStep.id,
        kind: "combo",
        label: `${comboStep.label} x${comboStep.multiplier.toFixed(2)}`,
        multiplier: comboStep.multiplier
      });
    }
  }

  if (input.status !== "lost" && cabalaMultiplier !== 1) {
    steps.push({
      id: "cabala",
      kind: "cabala",
      label: `CÁBALA x${cabalaMultiplier.toFixed(2)}`,
      multiplier: cabalaMultiplier,
      amount: input.cabalaAdjustedPayout
    });
  }

  if (input.status !== "lost" && input.legOverrideMultiplier !== 1) {
    steps.push({
      id: "override",
      kind: "cabala",
      label: `RESCATE x${input.legOverrideMultiplier.toFixed(2)}`,
      multiplier: input.legOverrideMultiplier
    });
  }

  if (input.status !== "lost") {
    for (const comboStep of bossSteps) {
      steps.push({
        id: comboStep.id,
        kind: "boss",
        label: `${comboStep.label} x${comboStep.multiplier.toFixed(2)}`,
        multiplier: comboStep.multiplier
      });
    }
  }

  steps.push({
    id: "total",
    kind: "total",
    label: `TOTAL +${input.payout}`,
    amount: input.payout
  });

  return {
    stake: input.ticket.stake,
    hits: input.modeOutcome.hits,
    totalLegs: input.modeOutcome.totalLegs,
    combinedOdds: input.ticket.combinedOdds,
    basePayout: input.ticket.potentialPayout,
    modeMultiplier: input.modeOutcome.modeMultiplier,
    cabalaMultiplier,
    legOverrideMultiplier: input.legOverrideMultiplier,
    comboMultiplier: input.status !== "lost" ? comboMultiplier : 1,
    bossMultiplier: input.status !== "lost" ? bossMultiplier : 1,
    finalPayout: input.payout,
    steps
  };
}

function explainTicketLoss(
  legResults: readonly TicketLegResolution[],
  payout: number,
  cabalaNotes: readonly string[]
): string {
  const firstFailed = legResults.find((legResult) => !legResult.won);

  if (!firstFailed) {
    return "La Casa marcó el boleto como perdido sin detalle.";
  }

  const insuranceText =
    payout > 0 && cabalaNotes.length > 0
      ? ` Igual una cábala rescató ${payout} de saldo.`
      : "";

  return `Se cayó la combinada: falló "${firstFailed.leg.label}". ${firstFailed.detail}${insuranceText}`;
}

function roundMultiplier(value: number): number {
  return Math.round(value * 10000) / 10000;
}
