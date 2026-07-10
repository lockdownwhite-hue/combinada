import {
  applyCabalaUpgrades,
  isCabalaUpgradeable
} from "../content/cabalaUpgrades";
import { CABALA_DEFINITIONS } from "../content/cabalas";
import { generateCasaOffers } from "../content/casaOffers";
import { selectMatchdayModifier } from "../content/matchdayModifiers";
import { MARKET_DEFINITIONS } from "../content/markets";
import { RUN_TUNING } from "../content/runTuning";
import { FICTIONAL_TEAMS } from "../content/teams";
import { roundGuita } from "../core/odds";
import {
  calculateCabalaPurchaseBonus,
  calculateCabalaRerollCost,
  calculateCabalaShopPrice,
  generateCabalaShopOffers,
  getCabalaById
} from "../core/relics";
import { resolveMatchday, resolveTicket } from "../core/resolve";
import {
  advanceFecha,
  createRun,
  settleActiveTicket,
  submitTicket
} from "../core/run";
import { createRng, nextFloat, shuffle } from "../core/rng";
import { buildTicket } from "../core/tickets";
import { generateTicketOffers } from "../core/ticketOffers";

import type { MarketOption, MarketType } from "../core/markets";
import type { CabalaDefinition } from "../core/relics";
import type { TicketResolution } from "../core/resolve";
import type { RngState } from "../core/rng";
import type {
  TicketOfferDefinition,
  TicketOfferKind
} from "../core/ticketOffers";
import type { RunState } from "../core/run";
import type { TicketMode } from "../core/ticketModes";

export const BOT_STRATEGIES = [
  "beginner_safe",
  "beginner_random",
  "balanced_system",
  "greedy_directo",
  "cabala_synergy",
  "risk_chaser",
  "shop_focused"
] as const;

export type BotStrategy = (typeof BOT_STRATEGIES)[number];

export interface SimulationConfig {
  readonly runs: number;
  readonly seed: string;
  readonly strategies?: readonly BotStrategy[];
  readonly startingGuita?: number;
  readonly maxFechas?: number;
}

export interface SimulatedRunResult {
  readonly runSeed: string;
  readonly strategy: BotStrategy;
  readonly won: boolean;
  readonly finalFecha: number;
  readonly finalGuita: number;
  readonly ticketsPlayed: number;
  readonly totalPayout: number;
  readonly averageTicketPayout: number;
  readonly bustReason: string;
  readonly simulatedSeconds: number;
  readonly purchasedCabalaIds: readonly string[];
  readonly usedCabalaIds: readonly string[];
  readonly ticketOutcomes: readonly TicketOutcomeSnapshot[];
  readonly fechaSaldoSnapshots: readonly FechaSaldoSnapshot[];
}

export interface TicketOutcomeSnapshot {
  readonly fecha: number;
  readonly mode: TicketMode;
  readonly offerKind: TicketOfferKind;
  readonly status: TicketResolution["status"];
  readonly modeStatus: TicketResolution["modeOutcome"]["status"];
  readonly tierKind: string;
  readonly hits: number;
  readonly totalLegs: number;
  readonly protectedFailure: boolean;
  readonly stake: number;
  readonly payout: number;
  readonly legs: number;
  readonly cabalaNotes: readonly string[];
}

export interface FechaSaldoSnapshot {
  readonly fecha: number;
  readonly saldo: number;
  readonly objective: number;
  readonly reached: boolean;
}

export interface CountStat {
  readonly label: string;
  readonly count: number;
  readonly rate: number;
}

export interface CabalaWinRateStat {
  readonly cabalaId: string;
  readonly name: string;
  readonly uses: number;
  readonly wins: number;
  readonly winRate: number;
}

export interface CabalaComboStat {
  readonly cabalaIds: readonly string[];
  readonly names: readonly string[];
  readonly uses: number;
  readonly wins: number;
  readonly winRate: number;
  readonly averageFinalGuita: number;
  readonly suspicion: string;
}

export interface StrategySummary {
  readonly strategy: BotStrategy;
  readonly runs: number;
  readonly winRate: number;
  readonly averageClosureReached: number;
  readonly averageFinalGuita: number;
  readonly averageTicketPayout: number;
  readonly averageTicketsPlayed: number;
  readonly fecha1DeathRate: number;
  readonly fecha2DeathRate: number;
}

export interface FechaSaldoStat {
  readonly fecha: number;
  readonly samples: number;
  readonly averageSaldo: number;
  readonly averageObjective: number;
  readonly reachedRate: number;
}

export interface SimulationSummary {
  readonly config: Required<Omit<SimulationConfig, "strategies">> & {
    readonly strategies: readonly BotStrategy[];
  };
  readonly runs: readonly SimulatedRunResult[];
  readonly totalRuns: number;
  readonly winRate: number;
  readonly averageClosureReached: number;
  readonly averageFinalGuita: number;
  readonly averageTicketPayout: number;
  readonly bustReasons: readonly CountStat[];
  readonly deathByFecha: readonly CountStat[];
  readonly fecha1DeathRate: number;
  readonly fecha2DeathRate: number;
  readonly averageSaldoByFecha: readonly FechaSaldoStat[];
  readonly strategies: readonly StrategySummary[];
  readonly ticketModeStats: readonly TicketModeStat[];
  readonly bestCabalaWinRates: readonly CabalaWinRateStat[];
  readonly worstCabalaWinRates: readonly CabalaWinRateStat[];
  readonly cabalaPickGaps: readonly CabalaPickGapStat[];
  readonly strongestCabalaPairs: readonly CabalaComboStat[];
  readonly suspiciousCombos: readonly CabalaComboStat[];
  readonly objectiveWarnings: readonly string[];
  readonly shortestRuns: readonly SimulatedRunResult[];
  readonly longestRuns: readonly SimulatedRunResult[];
}

export interface TicketModeStat {
  readonly mode: TicketMode;
  readonly tickets: number;
  readonly averagePayout: number;
  readonly winRate: number;
  readonly partialRate: number;
  readonly failRate: number;
  readonly protectedSaves: number;
}

export interface CabalaPickGapStat {
  readonly cabalaId: string;
  readonly name: string;
  readonly uses: number;
  readonly wins: number;
  readonly winRate: number;
  readonly status: "unpicked" | "underpicked" | "weak";
}

interface BotState {
  readonly ownedCabalaIds: readonly string[];
  readonly equippedCabalaIds: readonly string[];
  readonly upgradedCabalaIds: readonly string[];
  readonly purchasedCabalaIds: readonly string[];
  readonly freeShopRerolls: number;
  readonly temporaryShopDiscountRate: number;
  readonly temporaryCabalas: readonly CabalaDefinition[];
}

interface ShopPhaseResult {
  readonly run: RunState;
  readonly botState: BotState;
  readonly rng: RngState;
}

interface TicketPlan {
  readonly markets: readonly MarketOption[];
  readonly mode: TicketMode;
  readonly stake: number;
  readonly offerKind: TicketOfferKind;
}

interface AggregateBucket {
  count: number;
  wins: number;
  finalGuita: number;
}

const DEFAULT_STARTING_GUITA = RUN_TUNING.startingSaldo;
const DEFAULT_MAX_FECHAS = RUN_TUNING.maxFechas;
const DEFAULT_STAKE = RUN_TUNING.defaultStake;
const SHOP_REROLL_BASE_COST = 12;
const SHOP_OFFER_COUNT = 3;
const FIRST_SHOP_CHEAP_PRICE = 30;
const MAX_EQUIPPED_CABALAS = 4;

const STRATEGY_LABELS: Record<BotStrategy, string> = {
  beginner_safe: "beginner-safe",
  beginner_random: "beginner-random",
  balanced_system: "balanced-system",
  greedy_directo: "greedy-directo",
  cabala_synergy: "cábala-synergy",
  risk_chaser: "risk-chaser",
  shop_focused: "shop-focused"
};

export function runManySimulations(input: SimulationConfig): SimulationSummary {
  const config = normalizeConfig(input);
  const runs: SimulatedRunResult[] = [];

  for (let index = 0; index < config.runs; index += 1) {
    const strategy = config.strategies[index % config.strategies.length];
    const strategyIndex = Math.floor(index / config.strategies.length);

    runs.push(simulateRun(config, strategy, strategyIndex));
  }

  return summarizeRuns(config, runs);
}

export function strategyLabel(strategy: BotStrategy): string {
  return STRATEGY_LABELS[strategy];
}

function normalizeConfig(input: SimulationConfig): SimulationSummary["config"] {
  const runs = Math.max(1, Math.floor(input.runs));
  const strategies =
    input.strategies && input.strategies.length > 0
      ? input.strategies
      : BOT_STRATEGIES;

  return {
    runs,
    seed: input.seed.trim() === "" ? "balance" : input.seed.trim(),
    strategies,
    startingGuita: input.startingGuita ?? DEFAULT_STARTING_GUITA,
    maxFechas: input.maxFechas ?? DEFAULT_MAX_FECHAS
  };
}

function simulateRun(
  config: SimulationSummary["config"],
  strategy: BotStrategy,
  runIndex: number
): SimulatedRunResult {
  const runSeed = `${config.seed}:${strategy}:${runIndex}`;
  let rng = createRng(`${runSeed}:bot`);
  let now = 0;
  let run = createRun({
    seed: runSeed,
    teams: FICTIONAL_TEAMS,
    marketDefinitions: MARKET_DEFINITIONS,
    now,
    startingGuita: config.startingGuita,
    maxFechas: config.maxFechas,
    matchdayModifier: selectMatchdayModifier(runSeed, 1)
  });
  let botState: BotState = {
    ownedCabalaIds: [],
    equippedCabalaIds: [],
    upgradedCabalaIds: [],
    purchasedCabalaIds: [],
    freeShopRerolls: 0,
    temporaryShopDiscountRate: 0,
    temporaryCabalas: []
  };
  const usedCabalaIds = new Set<string>();
  const ticketOutcomes: TicketOutcomeSnapshot[] = [];
  const fechaSaldoSnapshots: FechaSaldoSnapshot[] = [];
  let ticketsPlayed = 0;
  let totalPayout = 0;

  while (run.phase !== "failed" && run.phase !== "won") {
    if (run.phase !== "ticket_open") {
      throw new Error(`Fase inesperada en simulación: ${run.phase}.`);
    }

    const persistentCabalas = equippedCabalas(botState);
    const activeCabalas = [...persistentCabalas, ...botState.temporaryCabalas];
    const ticketPlan = planTicket(run, strategy, activeCabalas, rng);
    rng = ticketPlan.rng;

    for (const cabalaId of botState.equippedCabalaIds) {
      usedCabalaIds.add(cabalaId);
    }

    const closeAt = calculateCloseAt(run, strategy, rng);
    rng = nextBotDraw(rng);
    const ticket = buildTicket({
      id: `sim-${run.fecha}-${ticketsPlayed + 1}`,
      mode: ticketPlan.plan.mode,
      stake: ticketPlan.plan.stake,
      markets: ticketPlan.plan.markets,
      createdAt: now
    });
    run = submitTicket(run, ticket, closeAt, activeCabalas);
    now = Math.max(now, closeAt);

    if (run.phase === "failed") {
      break;
    }

    if (run.phase !== "ticket_closed" || !run.activeTicket) {
      throw new Error("El bot no pudo cerrar el boleto.");
    }

    const matchResults = resolveMatchday(run.currentMatchday);
    const ticketResolution = resolveTicket(
      run.activeTicket,
      matchResults,
      activeCabalas,
      {
        matchdayModifier: run.currentMatchday.modifier,
        matches: run.currentMatchday.matches
      }
    );
    totalPayout = roundGuita(totalPayout + ticketResolution.payout);
    ticketsPlayed += 1;
    ticketOutcomes.push({
      fecha: run.fecha,
      mode: run.activeTicket.mode,
      offerKind: ticketPlan.plan.offerKind,
      status: ticketResolution.status,
      modeStatus: ticketResolution.modeOutcome.status,
      tierKind: ticketResolution.modeOutcome.tier?.kind ?? "none",
      hits: ticketResolution.modeOutcome.hits,
      totalLegs: ticketResolution.modeOutcome.totalLegs,
      protectedFailure: ticketResolution.modeOutcome.protectedFailure,
      stake: run.activeTicket.stake,
      payout: ticketResolution.payout,
      legs: run.activeTicket.legs.length,
      cabalaNotes: ticketResolution.cabalaNotes
    });

    run = settleActiveTicket(run, ticketResolution.payout, now + 1);
    botState = {
      ...botState,
      temporaryCabalas: []
    };
    now += 1;

    const resolvedRun = run;
    run = advanceFecha(resolvedRun, {
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS,
      now: now + 5,
      cabalas: equippedCabalas(botState),
      matchdayModifier: selectMatchdayModifier(
        resolvedRun.seed,
        resolvedRun.fecha + 1
      )
    });
    now += 5;

    const dateFinished =
      run.phase === "failed" ||
      run.phase === "won" ||
      run.fecha !== resolvedRun.fecha;

    if (dateFinished) {
      fechaSaldoSnapshots.push({
        fecha: resolvedRun.fecha,
        saldo: resolvedRun.guita,
        objective: resolvedRun.closure.targetGuita,
        reached: resolvedRun.guita >= resolvedRun.closure.targetGuita
      });
    }

    if (run.phase === "ticket_open" && run.fecha !== resolvedRun.fecha) {
      const shopResult = runShopPhase(run, botState, rng, strategy);
      run = shopResult.run;
      botState = shopResult.botState;
      rng = shopResult.rng;

      const casaResult = runCasaOfferPhase(run, botState, strategy);
      run = casaResult.run;
      botState = casaResult.botState;
    }
  }

  return {
    runSeed,
    strategy,
    won: run.phase === "won",
    finalFecha: run.fecha,
    finalGuita: run.guita,
    ticketsPlayed,
    totalPayout,
    averageTicketPayout:
      ticketsPlayed > 0 ? roundGuita(totalPayout / ticketsPlayed) : 0,
    bustReason: classifyBustReason(run),
    simulatedSeconds: now,
    purchasedCabalaIds: uniqueSorted(botState.purchasedCabalaIds),
    usedCabalaIds: uniqueSorted([...usedCabalaIds]),
    ticketOutcomes,
    fechaSaldoSnapshots
  };
}

function runShopPhase(
  run: RunState,
  botState: BotState,
  rng: RngState,
  strategy: BotStrategy
): ShopPhaseResult {
  let nextRun = run;
  let nextRng = rng;
  let ownedCabalaIds = [...botState.ownedCabalaIds];
  let equippedCabalaIds = chooseEquippedCabalas(strategy, ownedCabalaIds);
  const upgradedCabalaIds = [...botState.upgradedCabalaIds];
  let purchasedCabalaIds = [...botState.purchasedCabalaIds];
  let freeShopRerolls = botState.freeShopRerolls;
  let temporaryShopDiscountRate = botState.temporaryShopDiscountRate;
  let reroll = 0;
  const budgetLimit = nextRun.guita * shopBudgetRate(strategy);

  while (reroll <= 1) {
    const offers = buildShopOffers({
      seed: nextRun.seed,
      fecha: nextRun.fecha,
      reroll,
      ownedCabalaIds
    });
    const sortedOffers = sortShopOffers(offers, strategy, nextRng);

    if (strategy === "beginner_random") {
      nextRng = sortedOffers.rng;
    }

    let boughtSomething = false;

    for (const cabala of sortedOffers.offers) {
      if (ownedCabalaIds.includes(cabala.id)) {
        continue;
      }

      const activeCabalas = cabalasByIds(equippedCabalaIds, upgradedCabalaIds);
      const score = scoreCabalaForStrategy(cabala, strategy);
      const basePrice = calculateCabalaShopPrice(cabala.cost, activeCabalas);
      const price = applyTemporaryShopDiscount(
        basePrice,
        temporaryShopDiscountRate
      );
      const spentSoFar = roundGuita(run.guita - nextRun.guita);

      if (
        price > nextRun.guita ||
        spentSoFar + price > budgetLimit ||
        !shouldBuyCabala(score, strategy, nextRng)
      ) {
        nextRng = nextBotDraw(nextRng);
        continue;
      }

      const bonus = calculateCabalaPurchaseBonus(activeCabalas);
      nextRun = {
        ...nextRun,
        guita: roundGuita(nextRun.guita - price + bonus)
      };
      ownedCabalaIds = [...ownedCabalaIds, cabala.id];
      purchasedCabalaIds = [...purchasedCabalaIds, cabala.id];
      equippedCabalaIds = chooseEquippedCabalas(strategy, ownedCabalaIds);
      temporaryShopDiscountRate = 0;
      boughtSomething = true;
    }

    if (
      boughtSomething ||
      !shouldRerollShop(strategy, nextRun, equippedCabalaIds)
    ) {
      break;
    }

    const rerollCost = calculateCabalaRerollCost(
      SHOP_REROLL_BASE_COST,
      cabalasByIds(equippedCabalaIds, upgradedCabalaIds)
    );
    const actualRerollCost = freeShopRerolls > 0 ? 0 : rerollCost;

    if (
      actualRerollCost > nextRun.guita ||
      actualRerollCost > budgetLimit * 0.4
    ) {
      break;
    }

    nextRun = {
      ...nextRun,
      guita: roundGuita(nextRun.guita - actualRerollCost)
    };
    freeShopRerolls = Math.max(0, freeShopRerolls - 1);
    reroll += 1;
  }

  return {
    run: nextRun,
    botState: {
      ownedCabalaIds,
      equippedCabalaIds,
      upgradedCabalaIds,
      purchasedCabalaIds,
      freeShopRerolls,
      temporaryShopDiscountRate,
      temporaryCabalas: botState.temporaryCabalas
    },
    rng: nextRng
  };
}

function runCasaOfferPhase(
  run: RunState,
  botState: BotState,
  strategy: BotStrategy
): { readonly run: RunState; readonly botState: BotState } {
  const offers = generateCasaOffers({
    seed: run.seed,
    fecha: run.fecha,
    ownedCabalaIds: botState.ownedCabalaIds,
    upgradedCabalaIds: botState.upgradedCabalaIds,
    count: 3
  });
  const offer = [...offers].sort(
    (left, right) =>
      scoreCasaOffer(right, strategy, botState) -
      scoreCasaOffer(left, strategy, botState)
  )[0];

  if (!offer) {
    return { run, botState };
  }

  let nextRun = run;
  let nextFreeRerolls = botState.freeShopRerolls;
  let nextShopDiscountRate = botState.temporaryShopDiscountRate;
  let nextTemporaryCabalas = [...botState.temporaryCabalas];
  let nextUpgradedCabalaIds = [...botState.upgradedCabalaIds];

  for (const effect of offer.effects) {
    switch (effect.kind) {
      case "saldo_now":
        nextRun = {
          ...nextRun,
          guita: roundGuita(nextRun.guita + effect.amount)
        };
        break;
      case "next_shop_discount":
        nextShopDiscountRate = Math.max(
          nextShopDiscountRate,
          effect.discountRate
        );
        break;
      case "free_reroll":
        nextFreeRerolls += effect.count;
        break;
      case "next_hard_market_payout":
        nextTemporaryCabalas = [
          ...nextTemporaryCabalas,
          createTemporaryHardMarketCabala(effect.multiplier)
        ];
        break;
      case "next_date_mufa_payout":
        nextTemporaryCabalas = [
          ...nextTemporaryCabalas,
          createTemporaryTicketPayoutCabala(effect.multiplier)
        ];
        break;
      case "clear_modifier":
        if (nextRun.currentMatchday.modifier) {
          nextRun = {
            ...nextRun,
            currentMatchday: {
              ...nextRun.currentMatchday,
              modifier: undefined
            }
          };
        } else {
          nextRun = {
            ...nextRun,
            guita: roundGuita(nextRun.guita + 15)
          };
        }
        break;
      case "upgrade_cabala": {
        const cabalaId = chooseUpgradeableCabala(
          botState.ownedCabalaIds,
          nextUpgradedCabalaIds
        );

        if (cabalaId) {
          nextUpgradedCabalaIds = [...nextUpgradedCabalaIds, cabalaId];
        } else {
          nextRun = {
            ...nextRun,
            guita: roundGuita(nextRun.guita + 20)
          };
        }
        break;
      }
      case "reveal_info":
        break;
    }
  }

  return {
    run: nextRun,
    botState: {
      ...botState,
      upgradedCabalaIds: uniqueSorted(nextUpgradedCabalaIds),
      freeShopRerolls: nextFreeRerolls,
      temporaryShopDiscountRate: nextShopDiscountRate,
      temporaryCabalas: nextTemporaryCabalas
    }
  };
}

function buildShopOffers(input: {
  readonly seed: string;
  readonly fecha: number;
  readonly reroll: number;
  readonly ownedCabalaIds: readonly string[];
}): readonly CabalaDefinition[] {
  const offers = generateCabalaShopOffers({
    seed: input.seed,
    fecha: input.fecha,
    reroll: input.reroll,
    allCabalas: CABALA_DEFINITIONS,
    ownedIds: input.ownedCabalaIds,
    count: SHOP_OFFER_COUNT
  });

  if (
    offers.some((cabala) => cabala.cost <= FIRST_SHOP_CHEAP_PRICE) ||
    input.reroll > 0
  ) {
    return prioritizeCheapOffer(offers);
  }

  const ownedIds = new Set(input.ownedCabalaIds);
  const cheapCabala = [...CABALA_DEFINITIONS]
    .filter((cabala) => !ownedIds.has(cabala.id))
    .sort((left, right) => left.cost - right.cost)[0];

  if (!cheapCabala) {
    return prioritizeCheapOffer(offers);
  }

  return prioritizeCheapOffer([
    ...offers.slice(0, SHOP_OFFER_COUNT - 1),
    cheapCabala
  ]);
}

function prioritizeCheapOffer(
  offers: readonly CabalaDefinition[]
): readonly CabalaDefinition[] {
  return [...offers].sort((left, right) => left.cost - right.cost);
}

function planTicket(
  run: RunState,
  strategy: BotStrategy,
  activeCabalas: readonly CabalaDefinition[],
  rng: RngState
): { readonly plan: TicketPlan; readonly rng: RngState } {
  const offers = generateTicketOffers({
    matchday: run.currentMatchday,
    cabalas: activeCabalas,
    stake: DEFAULT_STAKE
  });
  const selected = chooseTicketOfferForBot(
    run,
    strategy,
    offers,
    activeCabalas,
    rng
  );
  const selectedOffer = selected.offer;

  return {
    plan: {
      markets: selectedOffer.markets,
      mode: selectedOffer.mode,
      stake: chooseStake(run, strategy, selectedOffer.markets, selectedOffer),
      offerKind: selectedOffer.kind
    },
    rng: selected.rng
  };
}

function chooseTicketOfferForBot(
  run: RunState,
  strategy: BotStrategy,
  offers: readonly TicketOfferDefinition[],
  activeCabalas: readonly CabalaDefinition[],
  rng: RngState
): { readonly offer: TicketOfferDefinition; readonly rng: RngState } {
  if (strategy === "beginner_random") {
    const weights = run.fecha === 1 ? [0.46, 0.42, 0.12] : [0.34, 0.46, 0.2];
    const [roll, nextRng] = nextFloat(rng);

    return {
      offer: pickWeightedOffer(offers, weights, roll),
      rng: nextRng
    };
  }

  const ranked = [...offers].sort(
    (left, right) =>
      scoreTicketOfferForBot(right, run, strategy, activeCabalas) -
      scoreTicketOfferForBot(left, run, strategy, activeCabalas)
  );

  return { offer: ranked[0] ?? offers[0], rng };
}

function pickWeightedOffer(
  offers: readonly TicketOfferDefinition[],
  weights: readonly number[],
  roll: number
): TicketOfferDefinition {
  let accumulated = 0;

  for (let index = 0; index < offers.length; index += 1) {
    accumulated += weights[index] ?? 0;

    if (roll <= accumulated) {
      return offers[index] ?? offers[0];
    }
  }

  return offers.at(-1) ?? offers[0];
}

function scoreTicketOfferForBot(
  offer: TicketOfferDefinition,
  run: RunState,
  strategy: BotStrategy,
  activeCabalas: readonly CabalaDefinition[]
): number {
  const estimated = estimatedOfferResult(run, strategy, offer);
  const reachesBonus =
    estimated.balanceIfPlannedTier >= run.closure.targetGuita;
  const marketFit = offer.markets.reduce(
    (total, market) =>
      total + scoreMarketForStrategy(market, strategy, activeCabalas),
    0
  );
  const influenceBonus = offer.influenceLabels.length * 18;
  const survivalBonus = reachesBonus ? 80 : -90;
  const payoutPressure = Math.min(80, estimated.plannedPayout * 0.18);

  switch (strategy) {
    case "beginner_safe":
      return (
        survivalBonus +
        (offer.kind === "seguro" ? 42 : 0) +
        (offer.kind === "picante" && reachesBonus ? 34 : 0) -
        (offer.kind === "degenerado" ? 150 : 0) +
        estimated.hitProbability * 90
      );
    case "beginner_random":
      return 0;
    case "balanced_system":
      if (run.fecha === 1) {
        return (
          survivalBonus +
          (offer.kind === "seguro" ? 44 : 0) +
          (offer.kind === "picante" && reachesBonus ? 54 : 0) -
          (offer.kind === "degenerado" ? 140 : 0) +
          estimated.hitProbability * 70
        );
      }

      return (
        survivalBonus +
        (offer.kind === "picante" ? 70 : 0) +
        (offer.mode === "sistema" ? 28 : 0) +
        estimated.hitProbability * 55 +
        payoutPressure
      );
    case "greedy_directo":
      if (run.fecha === 1) {
        return (
          survivalBonus +
          (offer.kind === "picante" ? 64 : 0) +
          (offer.kind === "seguro" ? 26 : 0) -
          (offer.kind === "degenerado" ? 120 : 0) +
          payoutPressure
        );
      }

      return (
        (offer.kind === "degenerado" ? 130 : -20) +
        payoutPressure * 1.6 +
        (run.fecha >= 3 ? 28 : -28)
      );
    case "cabala_synergy":
      if (activeCabalas.length === 0) {
        return (
          survivalBonus +
          (offer.kind === "seguro" ? 44 : 0) +
          (offer.kind === "picante" && reachesBonus ? 58 : 0) -
          (offer.kind === "degenerado" ? 135 : 0) +
          estimated.hitProbability * 72
        );
      }

      return (
        survivalBonus * 0.7 +
        influenceBonus +
        marketFit * 0.42 +
        (offer.kind === "picante" ? 32 : 0) +
        payoutPressure
      );
    case "risk_chaser":
      if (run.fecha === 1) {
        return (
          survivalBonus +
          (offer.kind === "picante" ? 58 : 0) +
          (offer.kind === "seguro" ? 18 : 0) -
          (offer.kind === "degenerado" ? 95 : 0) +
          payoutPressure * 1.2
        );
      }

      return (
        (offer.kind === "degenerado" ? 82 : 0) +
        (offer.kind === "picante" ? 34 : 0) +
        marketFit * 0.25 +
        payoutPressure * 1.35 -
        (run.fecha === 1 && !reachesBonus ? 80 : 0)
      );
    case "shop_focused":
      return (
        survivalBonus +
        estimated.hitProbability * 80 +
        (offer.kind === "seguro" ? 36 : 0) +
        (offer.kind === "picante" && reachesBonus ? 30 : 0) -
        (offer.kind === "degenerado" ? 130 : 0)
      );
  }
}

function estimatedOfferResult(
  run: RunState,
  strategy: BotStrategy,
  offer: TicketOfferDefinition
): {
  readonly plannedPayout: number;
  readonly balanceIfPlannedTier: number;
  readonly hitProbability: number;
} {
  const stake = chooseStake(run, strategy, offer.markets, offer);
  const combinedOdds = offer.markets.reduce(
    (total, market) => total * market.decimalOdds,
    1
  );
  const plannedPayout = roundGuita(
    stake * combinedOdds * planningPayoutMultiplier(offer)
  );
  const hitProbability = offer.markets.reduce(
    (total, market) => total * market.probability,
    1
  );

  return {
    plannedPayout,
    balanceIfPlannedTier: roundGuita(run.guita - stake + plannedPayout),
    hitProbability
  };
}

function planningPayoutMultiplier(offer: TicketOfferDefinition): number {
  if (offer.mode === "directo") {
    return offer.markets.length >= 4 ? 1.2 : 1.12;
  }

  if (offer.mode === "seguro") {
    return 0.78;
  }

  if (offer.markets.length >= 4) {
    return 0.4;
  }

  if (offer.markets.length >= 3) {
    return 0.45;
  }

  return 0.9;
}

function chooseStake(
  run: RunState,
  strategy: BotStrategy,
  markets: readonly MarketOption[],
  offer?: TicketOfferDefinition
): number {
  const neededForClosure = Math.max(0, run.closure.targetGuita - run.guita);
  const combinedOdds = markets.reduce(
    (total, market) => total * market.decimalOdds,
    1
  );
  const planningMultiplier = offer ? planningPayoutMultiplier(offer) : 1;
  const defaultStakeBalanceIfWon = roundGuita(
    run.guita -
      DEFAULT_STAKE +
      DEFAULT_STAKE * combinedOdds * planningMultiplier
  );

  if (run.fecha === 1 && defaultStakeBalanceIfWon >= run.closure.targetGuita) {
    return Math.min(DEFAULT_STAKE, run.guita);
  }

  const pressureBoost = Math.min(0.25, neededForClosure / 260);
  const baseRate = stakeRate(strategy) + pressureBoost;
  const targetAwareStake =
    combinedOdds > 1
      ? Math.max(
          DEFAULT_STAKE,
          neededForClosure /
            Math.max(0.5, combinedOdds * planningMultiplier - 1)
        )
      : DEFAULT_STAKE;
  const rawStake = Math.max(
    DEFAULT_STAKE,
    run.guita * baseRate,
    targetAwareStake
  );
  const maxStakeRate =
    strategy === "greedy_directo" || strategy === "risk_chaser" ? 0.78 : 0.42;

  return roundGuita(Math.max(1, Math.min(run.guita * maxStakeRate, rawStake)));
}

function balancedMarketScore(market: MarketOption): number {
  const targetOdds = market.decimalOdds >= 1.55 && market.decimalOdds <= 2.35;
  const oddsBonus = targetOdds
    ? 0.18
    : -Math.abs(market.decimalOdds - 1.9) * 0.04;

  return market.probability + oddsBonus;
}

function calculateCloseAt(
  run: RunState,
  strategy: BotStrategy,
  rng: RngState
): number {
  const [roll] = nextFloat(rng);
  const baseDelay: Record<BotStrategy, number> = {
    beginner_safe: 8,
    beginner_random: 13,
    balanced_system: 11,
    greedy_directo: 16,
    cabala_synergy: 12,
    risk_chaser: 18,
    shop_focused: 10
  };
  const jitter = Math.floor(roll * (strategy === "beginner_random" ? 24 : 16));

  return run.closure.openedAt + baseDelay[strategy] + jitter;
}

function sortShopOffers(
  offers: readonly CabalaDefinition[],
  strategy: BotStrategy,
  rng: RngState
): { readonly offers: readonly CabalaDefinition[]; readonly rng: RngState } {
  if (strategy === "beginner_random") {
    const [shuffled, nextRng] = shuffle(rng, offers);

    return { offers: shuffled, rng: nextRng };
  }

  return {
    offers: [...offers].sort(
      (left, right) =>
        scoreCabalaForStrategy(right, strategy) -
          scoreCabalaForStrategy(left, strategy) || left.cost - right.cost
    ),
    rng
  };
}

function chooseEquippedCabalas(
  strategy: BotStrategy,
  ownedCabalaIds: readonly string[]
): readonly string[] {
  return ownedCabalaIds
    .map((cabalaId) => getCabalaById(CABALA_DEFINITIONS, cabalaId))
    .filter((cabala): cabala is CabalaDefinition => cabala !== undefined)
    .sort(
      (left, right) =>
        scoreCabalaForStrategy(right, strategy) -
          scoreCabalaForStrategy(left, strategy) || left.cost - right.cost
    )
    .slice(0, MAX_EQUIPPED_CABALAS)
    .map((cabala) => cabala.id);
}

function shouldBuyCabala(
  score: number,
  strategy: BotStrategy,
  rng: RngState
): boolean {
  if (strategy === "beginner_random") {
    const [roll] = nextFloat(rng);

    return roll < 0.38;
  }

  return score >= buyThreshold(strategy);
}

function shouldRerollShop(
  strategy: BotStrategy,
  run: RunState,
  equippedCabalaIds: readonly string[]
): boolean {
  if (strategy === "beginner_safe" || strategy === "beginner_random") {
    return false;
  }

  if (run.guita < 80) {
    return false;
  }

  const equipped = cabalasByIds(equippedCabalaIds);
  const hasGoodSynergy =
    equipped.some((cabala) => scoreCabalaForStrategy(cabala, strategy) >= 5) ||
    equipped.length >= 2;

  return !hasGoodSynergy;
}

function scoreCabalaForStrategy(
  cabala: CabalaDefinition,
  strategy: BotStrategy
): number {
  if (strategy === "beginner_random") {
    return 1;
  }

  const categoryScore = scoreCabalaCategory(cabala, strategy);
  const effectScore = cabala.effects.reduce(
    (total, effect) => total + scoreCabalaEffect(effect.kind, strategy),
    0
  );
  const rarityBias =
    cabala.rarity === "maldita" && strategy === "beginner_safe" ? -2 : 0;

  return categoryScore + effectScore + rarityBias;
}

function scoreCabalaCategory(
  cabala: CabalaDefinition,
  strategy: BotStrategy
): number {
  switch (strategy) {
    case "beginner_safe":
      return {
        ticket_insurance: 5,
        economy_shop: 4,
        var: 3,
        localia: 2,
        underdog: 1,
        tarjetas: 1,
        under_over_goles: 1,
        late_goal: 1,
        mufa: -1
      }[cabala.category];
    case "beginner_random":
      return 1;
    case "balanced_system":
      return {
        ticket_insurance: 4,
        economy_shop: 4,
        localia: 3,
        var: 3,
        under_over_goles: 3,
        tarjetas: 2,
        late_goal: 2,
        underdog: 2,
        mufa: 0
      }[cabala.category];
    case "greedy_directo":
      return {
        underdog: 6,
        mufa: 4,
        var: 3,
        economy_shop: 2,
        ticket_insurance: 2,
        late_goal: 2,
        localia: 2,
        tarjetas: 1,
        under_over_goles: 1
      }[cabala.category];
    case "cabala_synergy": {
      const tagScore = cabala.buildTags.reduce((total, tag) => {
        if (tag === "tarjetas" || tag === "VAR" || tag === "sistema") {
          return total + 3;
        }

        if (tag === "localía" || tag === "seguro" || tag === "90+") {
          return total + 2;
        }

        return total + 1;
      }, 0);

      return (
        tagScore +
        {
          tarjetas: 4,
          var: 4,
          ticket_insurance: 4,
          localia: 3,
          under_over_goles: 3,
          economy_shop: 3,
          late_goal: 2,
          underdog: 2,
          mufa: 1
        }[cabala.category]
      );
    }
    case "risk_chaser":
      return {
        mufa: 7,
        late_goal: 5,
        underdog: 5,
        var: 4,
        ticket_insurance: 3,
        economy_shop: 2,
        tarjetas: 2,
        under_over_goles: 2,
        localia: 1
      }[cabala.category];
    case "shop_focused":
      return {
        economy_shop: 7,
        ticket_insurance: 6,
        var: 3,
        localia: 3,
        under_over_goles: 2,
        tarjetas: 1,
        underdog: 1,
        late_goal: 1,
        mufa: -1
      }[cabala.category];
  }
}

function scoreCabalaEffect(
  effectKind: CabalaDefinition["effects"][number]["kind"],
  strategy: BotStrategy
): number {
  switch (effectKind) {
    case "failed_leg_insurance":
      return strategy === "beginner_safe" ||
        strategy === "balanced_system" ||
        strategy === "shop_focused"
        ? 4
        : 2;
    case "leg_win_override":
      return strategy === "greedy_directo" || strategy === "risk_chaser"
        ? 4
        : 3;
    case "ticket_payout_multiplier":
    case "ticket_mode_tier_multiplier":
    case "market_payout_multiplier":
      return strategy === "greedy_directo" || strategy === "risk_chaser"
        ? 4
        : 2;
    case "cards_modifier":
      return strategy === "cabala_synergy" ? 5 : 1;
    case "late_goal_grant":
      return strategy === "risk_chaser" ? 4 : 1;
    case "goal_total_modifier":
      return strategy === "balanced_system" ? 3 : 1;
    case "stake_discount":
    case "shop_discount":
    case "reroll_discount":
    case "bonus_guita_on_purchase":
      return strategy === "shop_focused" ||
        strategy === "beginner_safe" ||
        strategy === "balanced_system"
        ? 3
        : 1;
    case "deadline_extension":
      return strategy === "beginner_safe" ? 3 : 1;
  }
}

function scoreCasaOffer(
  offer: ReturnType<typeof generateCasaOffers>[number],
  strategy: BotStrategy,
  botState: BotState
): number {
  return offer.effects.reduce((total, effect) => {
    switch (effect.kind) {
      case "saldo_now":
        return total + (strategy === "beginner_safe" ? 8 : 6);
      case "next_shop_discount":
        return (
          total +
          (botState.ownedCabalaIds.length < 3 ? 7 : 3) +
          (strategy === "shop_focused" ? 2 : 0)
        );
      case "free_reroll":
        return total + (strategy === "beginner_random" ? 2 : 5);
      case "next_hard_market_payout":
        return (
          total +
          (strategy === "greedy_directo" || strategy === "risk_chaser" ? 9 : 3)
        );
      case "next_date_mufa_payout":
        return total + (strategy === "risk_chaser" ? 9 : 5);
      case "clear_modifier":
        return total + (strategy === "beginner_safe" ? 5 : 2);
      case "upgrade_cabala":
        return (
          total +
          (chooseUpgradeableCabala(
            botState.ownedCabalaIds,
            botState.upgradedCabalaIds
          )
            ? 8
            : 1)
        );
      case "reveal_info":
        return total + (strategy === "balanced_system" ? 3 : 1);
    }
  }, 0);
}

function scoreMarketForStrategy(
  market: MarketOption,
  strategy: BotStrategy,
  activeCabalas: readonly CabalaDefinition[]
): number {
  const cabalaBonus = activeCabalas.reduce(
    (total, cabala) => total + scoreMarketCabalaBonus(market, cabala),
    0
  );

  switch (strategy) {
    case "beginner_safe":
      return market.probability * 100 - market.decimalOdds * 2 + cabalaBonus;
    case "beginner_random":
      return market.probability * 45 + cabalaBonus;
    case "balanced_system":
      return balancedMarketScore(market) * 90 + cabalaBonus;
    case "greedy_directo":
      return market.decimalOdds * 18 + cabalaBonus - market.probability * 8;
    case "cabala_synergy":
      return (
        (market.type === "over_4_5_cards" ? 90 : 0) +
        (market.type === "home_win" ? 36 : 0) +
        (market.type === "goal_after_80" ? 28 : 0) +
        (market.type === "under_2_5_goals" ? 18 : 0) +
        market.probability * 35 +
        cabalaBonus
      );
    case "shop_focused":
      return market.probability * 86 - market.decimalOdds * 1.6 + cabalaBonus;
    case "risk_chaser":
      return (
        (market.type === "goal_after_80" ? 42 : 0) +
        (market.type === "draw" || market.type === "away_win" ? 22 : 0) +
        market.decimalOdds * 16 +
        cabalaBonus -
        market.probability * 5
      );
  }
}

function scoreMarketCabalaBonus(
  market: MarketOption,
  cabala: CabalaDefinition
): number {
  return cabala.effects.reduce((total, effect) => {
    switch (effect.kind) {
      case "market_payout_multiplier":
      case "leg_win_override":
        if (marketMatches(effect.marketTypes, market.type)) {
          return (
            total +
            (market.decimalOdds >= (effect.minDecimalOdds ?? 0) ? 18 : 0)
          );
        }

        return total;
      case "cards_modifier":
        return market.type === "over_4_5_cards" ? total + 22 : total;
      case "late_goal_grant":
        return market.type === "goal_after_80" ? total + 22 : total;
      case "goal_total_modifier":
        if (effect.amount < 0 && market.type === "under_2_5_goals") {
          return total + 18;
        }

        if (effect.amount > 0 && market.type === "over_2_5_goals") {
          return total + 18;
        }

        return total - 6;
      case "failed_leg_insurance":
        return total + Math.min(12, market.decimalOdds * 2);
      case "ticket_payout_multiplier":
        return total + 4;
      case "ticket_mode_tier_multiplier":
        return total + (effect.mode === "sistema" ? 9 : 5);
      case "deadline_extension":
      case "stake_discount":
      case "shop_discount":
      case "reroll_discount":
      case "bonus_guita_on_purchase":
        return total;
    }
  }, 0);
}

function marketMatches(
  marketTypes: readonly MarketType[] | undefined,
  marketType: MarketType
): boolean {
  return marketTypes === undefined || marketTypes.includes(marketType);
}

function buyThreshold(strategy: BotStrategy): number {
  return {
    beginner_safe: 6,
    beginner_random: 0,
    balanced_system: 6,
    greedy_directo: 7,
    cabala_synergy: 6,
    risk_chaser: 7,
    shop_focused: 5
  }[strategy];
}

function shopBudgetRate(strategy: BotStrategy): number {
  return {
    beginner_safe: 0.2,
    beginner_random: 0.18,
    balanced_system: 0.28,
    greedy_directo: 0.34,
    cabala_synergy: 0.24,
    risk_chaser: 0.38,
    shop_focused: 0.36
  }[strategy];
}

function stakeRate(strategy: BotStrategy): number {
  return {
    beginner_safe: 0.18,
    beginner_random: 0.22,
    balanced_system: 0.24,
    greedy_directo: 0.33,
    cabala_synergy: 0.27,
    risk_chaser: 0.36,
    shop_focused: 0.2
  }[strategy];
}

function cabalasByIds(
  cabalaIds: readonly string[],
  upgradedCabalaIds: readonly string[] = []
): readonly CabalaDefinition[] {
  const cabalas = cabalaIds
    .map((cabalaId) => getCabalaById(CABALA_DEFINITIONS, cabalaId))
    .filter((cabala): cabala is CabalaDefinition => cabala !== undefined);

  return applyCabalaUpgrades(cabalas, upgradedCabalaIds);
}

function equippedCabalas(botState: BotState): readonly CabalaDefinition[] {
  return cabalasByIds(botState.equippedCabalaIds, botState.upgradedCabalaIds);
}

function applyTemporaryShopDiscount(
  basePrice: number,
  discountRate: number
): number {
  return Math.max(1, roundGuita(basePrice * (1 - Math.max(0, discountRate))));
}

function chooseUpgradeableCabala(
  ownedCabalaIds: readonly string[],
  upgradedCabalaIds: readonly string[]
): string | null {
  return (
    ownedCabalaIds.find(
      (cabalaId) =>
        isCabalaUpgradeable(cabalaId) && !upgradedCabalaIds.includes(cabalaId)
    ) ?? null
  );
}

function createTemporaryHardMarketCabala(multiplier: number): CabalaDefinition {
  return {
    id: `sim-casa-rojo-paga-${multiplier}`,
    name: "Sobre Rojo",
    category: "mufa",
    rarity: "maldita",
    cost: 0,
    flavorText: "La Casa marcó los mercados difíciles.",
    rulesText: `Mercados de cuota 3.00 o más pagan x${multiplier.toFixed(2)}.`,
    buildTags: ["mufa", "underdog"],
    effects: [
      {
        kind: "market_payout_multiplier",
        marketTypes: [
          "home_win",
          "draw",
          "away_win",
          "over_2_5_goals",
          "under_2_5_goals",
          "both_score",
          "over_4_5_cards",
          "goal_after_80"
        ],
        minDecimalOdds: 3,
        multiplier
      }
    ]
  };
}

function createTemporaryTicketPayoutCabala(
  multiplier: number
): CabalaDefinition {
  return {
    id: `sim-casa-mufa-paga-${multiplier}`,
    name: "Sobre Mufado",
    category: "mufa",
    rarity: "maldita",
    cost: 0,
    flavorText: "Más ruido en la fecha, más pago si sobrevive.",
    rulesText: `El próximo boleto paga x${multiplier.toFixed(2)}.`,
    buildTags: ["mufa"],
    effects: [{ kind: "ticket_payout_multiplier", multiplier }]
  };
}

function nextBotDraw(rng: RngState): RngState {
  const [, nextRng] = nextFloat(rng);

  return nextRng;
}

function classifyBustReason(run: RunState): string {
  if (run.phase === "won") {
    return "won";
  }

  const reason = run.failureReason ?? "unknown";

  if (
    reason.includes("No llegaste al cierre") ||
    reason.includes("pagaba corto") ||
    reason.includes("pata clave") ||
    reason.includes("saldo no llegó") ||
    reason.includes("guita pedida") ||
    reason.includes("saldo pedido")
  ) {
    return "missed_target";
  }

  if (reason.includes("ventanilla") || reason.includes("cerró")) {
    return "missed_cierre";
  }

  if (reason.includes("No tenés guita") || reason.includes("No tenés saldo")) {
    return "bankroll_empty";
  }

  return "other";
}

function summarizeRuns(
  config: SimulationSummary["config"],
  runs: readonly SimulatedRunResult[]
): SimulationSummary {
  const totalRuns = runs.length;
  const winRate = average(runs.map((run) => (run.won ? 1 : 0)));
  const averageClosureReached = average(runs.map((run) => run.finalFecha));
  const averageFinalGuita = average(runs.map((run) => run.finalGuita));
  const averageTicketPayout = average(
    runs.flatMap((run) =>
      run.ticketOutcomes.map((ticketOutcome) => ticketOutcome.payout)
    )
  );
  const deathByFecha = countStats(
    runs.filter((run) => !run.won).map((run) => `fecha_${run.finalFecha}`)
  );
  const bestCabalaWinRates = summarizeCabalaWinRates(runs, "best");
  const worstCabalaWinRates = summarizeCabalaWinRates(runs, "worst");
  const strongestCabalaPairs = summarizeCabalaPairs(
    runs,
    winRate,
    averageFinalGuita,
    "strongest"
  );
  const suspiciousCombos = summarizeCabalaPairs(
    runs,
    winRate,
    averageFinalGuita,
    "suspicious"
  );
  const averageSaldoByFecha = summarizeFechaSaldo(runs);

  return {
    config,
    runs,
    totalRuns,
    winRate,
    averageClosureReached,
    averageFinalGuita,
    averageTicketPayout,
    bustReasons: countStats(runs.map((run) => run.bustReason)),
    deathByFecha,
    fecha1DeathRate: deathRateForFecha(runs, 1),
    fecha2DeathRate: deathRateForFecha(runs, 2),
    averageSaldoByFecha,
    strategies: summarizeStrategies(runs),
    ticketModeStats: summarizeTicketModes(runs),
    bestCabalaWinRates,
    worstCabalaWinRates,
    cabalaPickGaps: summarizeCabalaPickGaps(runs),
    strongestCabalaPairs,
    suspiciousCombos,
    objectiveWarnings: buildObjectiveWarnings({
      winRate,
      fecha1DeathRate: deathRateForFecha(runs, 1),
      fecha2DeathRate: deathRateForFecha(runs, 2),
      averageSaldoByFecha,
      suspiciousCombos
    }),
    shortestRuns: [...runs]
      .sort(compareRunLength)
      .slice(0, Math.min(5, runs.length)),
    longestRuns: [...runs]
      .sort((left, right) => compareRunLength(right, left))
      .slice(0, Math.min(5, runs.length))
  };
}

function summarizeStrategies(
  runs: readonly SimulatedRunResult[]
): readonly StrategySummary[] {
  const strategies = uniqueOrdered(runs.map((run) => run.strategy));

  return strategies.map((strategy) => {
    const strategyRuns = runs.filter((run) => run.strategy === strategy);

    return {
      strategy,
      runs: strategyRuns.length,
      winRate: average(strategyRuns.map((run) => (run.won ? 1 : 0))),
      averageClosureReached: average(strategyRuns.map((run) => run.finalFecha)),
      averageFinalGuita: average(strategyRuns.map((run) => run.finalGuita)),
      averageTicketPayout: average(
        strategyRuns.flatMap((run) =>
          run.ticketOutcomes.map((ticketOutcome) => ticketOutcome.payout)
        )
      ),
      averageTicketsPlayed: average(
        strategyRuns.map((run) => run.ticketsPlayed)
      ),
      fecha1DeathRate: deathRateForFecha(strategyRuns, 1),
      fecha2DeathRate: deathRateForFecha(strategyRuns, 2)
    };
  });
}

function summarizeTicketModes(
  runs: readonly SimulatedRunResult[]
): readonly TicketModeStat[] {
  const outcomes = runs.flatMap((run) => run.ticketOutcomes);

  return (["sistema", "directo", "seguro"] as const).map((mode) => {
    const modeOutcomes = outcomes.filter((outcome) => outcome.mode === mode);
    const tickets = modeOutcomes.length;

    return {
      mode,
      tickets,
      averagePayout: average(modeOutcomes.map((outcome) => outcome.payout)),
      winRate: average(
        modeOutcomes.map((outcome) => (outcome.modeStatus === "won" ? 1 : 0))
      ),
      partialRate: average(
        modeOutcomes.map((outcome) =>
          outcome.modeStatus === "partial" ? 1 : 0
        )
      ),
      failRate: average(
        modeOutcomes.map((outcome) => (outcome.modeStatus === "lost" ? 1 : 0))
      ),
      protectedSaves: modeOutcomes.filter((outcome) => outcome.protectedFailure)
        .length
    };
  });
}

function summarizeCabalaPickGaps(
  runs: readonly SimulatedRunResult[]
): readonly CabalaPickGapStat[] {
  const buckets = new Map<string, AggregateBucket>();
  const minimumWeakUses = Math.max(10, Math.floor(runs.length * 0.01));

  for (const cabala of CABALA_DEFINITIONS) {
    buckets.set(cabala.id, { count: 0, wins: 0, finalGuita: 0 });
  }

  for (const run of runs) {
    for (const cabalaId of run.usedCabalaIds) {
      const bucket = buckets.get(cabalaId) ?? {
        count: 0,
        wins: 0,
        finalGuita: 0
      };
      bucket.count += 1;
      bucket.wins += run.won ? 1 : 0;
      bucket.finalGuita += run.finalGuita;
      buckets.set(cabalaId, bucket);
    }
  }

  return [...buckets.entries()]
    .map(([cabalaId, bucket]) => {
      const cabala = getCabalaById(CABALA_DEFINITIONS, cabalaId);
      const winRate = bucket.count > 0 ? bucket.wins / bucket.count : 0;
      const status: CabalaPickGapStat["status"] =
        bucket.count === 0
          ? "unpicked"
          : bucket.count < minimumWeakUses
            ? "underpicked"
            : winRate < 0.14
              ? "weak"
              : "underpicked";

      return {
        cabalaId,
        name: cabala?.name ?? cabalaId,
        uses: bucket.count,
        wins: bucket.wins,
        winRate,
        status
      };
    })
    .filter(
      (stat) =>
        stat.uses === 0 || stat.uses < minimumWeakUses || stat.status === "weak"
    )
    .sort(
      (left, right) => left.uses - right.uses || left.winRate - right.winRate
    )
    .slice(0, 12);
}

function summarizeCabalaWinRates(
  runs: readonly SimulatedRunResult[],
  mode: "best" | "worst"
): readonly CabalaWinRateStat[] {
  const buckets = new Map<string, AggregateBucket>();
  const minimumUses = Math.max(10, Math.floor(runs.length * 0.01));

  for (const run of runs) {
    for (const cabalaId of run.usedCabalaIds) {
      const bucket = buckets.get(cabalaId) ?? {
        count: 0,
        wins: 0,
        finalGuita: 0
      };
      bucket.count += 1;
      bucket.wins += run.won ? 1 : 0;
      bucket.finalGuita += run.finalGuita;
      buckets.set(cabalaId, bucket);
    }
  }

  return [...buckets.entries()]
    .map(([cabalaId, bucket]) => {
      const cabala = getCabalaById(CABALA_DEFINITIONS, cabalaId);

      return {
        cabalaId,
        name: cabala?.name ?? cabalaId,
        uses: bucket.count,
        wins: bucket.wins,
        winRate: bucket.count > 0 ? bucket.wins / bucket.count : 0
      };
    })
    .filter((stat) => stat.uses >= minimumUses)
    .sort((left, right) =>
      mode === "best"
        ? right.winRate - left.winRate || right.uses - left.uses
        : left.winRate - right.winRate || right.uses - left.uses
    )
    .slice(0, 12);
}

function summarizeCabalaPairs(
  runs: readonly SimulatedRunResult[],
  globalWinRate: number,
  globalAverageFinalGuita: number,
  mode: "strongest" | "suspicious"
): readonly CabalaComboStat[] {
  const buckets = new Map<string, AggregateBucket>();
  const minimumUses = Math.max(3, Math.floor(runs.length * 0.005));

  for (const run of runs) {
    for (const combo of combinations(run.usedCabalaIds, 2)) {
      const key = combo.join("+");
      const bucket = buckets.get(key) ?? {
        count: 0,
        wins: 0,
        finalGuita: 0
      };
      bucket.count += 1;
      bucket.wins += run.won ? 1 : 0;
      bucket.finalGuita += run.finalGuita;
      buckets.set(key, bucket);
    }
  }

  return [...buckets.entries()]
    .map(([key, bucket]) => {
      const cabalaIds = key.split("+");
      const names = cabalaIds.map(
        (cabalaId) =>
          getCabalaById(CABALA_DEFINITIONS, cabalaId)?.name ?? cabalaId
      );
      const winRate = bucket.wins / bucket.count;
      const averageFinalGuita = bucket.finalGuita / bucket.count;
      const highWinRate = winRate >= Math.max(0.45, globalWinRate + 0.12);
      const highMoney = averageFinalGuita >= globalAverageFinalGuita + 60;

      return {
        cabalaIds,
        names,
        uses: bucket.count,
        wins: bucket.wins,
        winRate,
        averageFinalGuita,
        suspicion:
          highWinRate && highMoney ? "alta" : highWinRate ? "media" : "baja"
      };
    })
    .filter(
      (combo) =>
        combo.uses >= minimumUses &&
        (mode === "strongest" ||
          combo.suspicion === "alta" ||
          combo.suspicion === "media")
    )
    .sort(
      (left, right) =>
        right.winRate - left.winRate ||
        suspicionRank(right.suspicion) - suspicionRank(left.suspicion) ||
        right.uses - left.uses
    )
    .slice(0, 10);
}

function summarizeFechaSaldo(
  runs: readonly SimulatedRunResult[]
): readonly FechaSaldoStat[] {
  const buckets = new Map<
    number,
    { samples: number; saldo: number; objective: number; reached: number }
  >();

  for (const run of runs) {
    for (const snapshot of run.fechaSaldoSnapshots) {
      const bucket = buckets.get(snapshot.fecha) ?? {
        samples: 0,
        saldo: 0,
        objective: 0,
        reached: 0
      };
      bucket.samples += 1;
      bucket.saldo += snapshot.saldo;
      bucket.objective += snapshot.objective;
      bucket.reached += snapshot.reached ? 1 : 0;
      buckets.set(snapshot.fecha, bucket);
    }
  }

  return [...buckets.entries()]
    .sort(([leftFecha], [rightFecha]) => leftFecha - rightFecha)
    .map(([fecha, bucket]) => ({
      fecha,
      samples: bucket.samples,
      averageSaldo: bucket.samples > 0 ? bucket.saldo / bucket.samples : 0,
      averageObjective:
        bucket.samples > 0 ? bucket.objective / bucket.samples : 0,
      reachedRate: bucket.samples > 0 ? bucket.reached / bucket.samples : 0
    }));
}

function deathRateForFecha(
  runs: readonly SimulatedRunResult[],
  fecha: number
): number {
  if (runs.length === 0) {
    return 0;
  }

  return (
    runs.filter((run) => !run.won && run.finalFecha === fecha).length /
    runs.length
  );
}

function buildObjectiveWarnings(input: {
  readonly winRate: number;
  readonly fecha1DeathRate: number;
  readonly fecha2DeathRate: number;
  readonly averageSaldoByFecha: readonly FechaSaldoStat[];
  readonly suspiciousCombos: readonly CabalaComboStat[];
}): readonly string[] {
  const warnings: string[] = [];

  if (input.fecha1DeathRate > 0.45) {
    warnings.push("Fecha 1 demasiado dura: muere casi media muestra.");
  } else if (input.fecha1DeathRate < 0.12) {
    warnings.push("Fecha 1 muy blanda: casi nadie cae en el primer cierre.");
  }

  if (input.fecha2DeathRate > 0.5) {
    warnings.push(
      "Fecha 2 puede sentirse condenada: demasiadas muertes tempranas."
    );
  } else if (input.fecha2DeathRate < 0.08) {
    warnings.push("Fecha 2 presiona poco: revisar salto de objetivo.");
  }

  if (input.winRate > 0.28) {
    warnings.push("Win rate global alto para prototipo roguelite corto.");
  } else if (input.winRate < 0.03) {
    warnings.push(
      "Win rate global muy bajo: las builds casi no llegan al cierre final."
    );
  }

  for (const stat of input.averageSaldoByFecha) {
    const gap = stat.averageSaldo - stat.averageObjective;

    if (stat.reachedRate > 0.82 && gap > 70) {
      warnings.push(
        `Fecha ${stat.fecha} parece fácil: saldo medio supera mucho el objetivo.`
      );
    }

    if (stat.reachedRate < 0.25) {
      warnings.push(
        `Fecha ${stat.fecha} parece muro: pocas corridas alcanzan el objetivo.`
      );
    }
  }

  if (input.suspiciousCombos.some((combo) => combo.suspicion === "alta")) {
    warnings.push("Hay pares de cábala con sinergia alta para vigilar.");
  }

  return warnings.length > 0
    ? warnings
    : ["Sin alarmas graves: curva dura pero legible para beta temprana."];
}

function combinations(
  items: readonly string[],
  size: number
): readonly (readonly string[])[] {
  const sortedItems = uniqueSorted(items);
  const result: string[][] = [];

  function visit(start: number, current: string[]): void {
    if (current.length === size) {
      result.push([...current]);
      return;
    }

    for (let index = start; index < sortedItems.length; index += 1) {
      current.push(sortedItems[index]);
      visit(index + 1, current);
      current.pop();
    }
  }

  visit(0, []);

  return result;
}

function countStats(labels: readonly string[]): readonly CountStat[] {
  const counts = new Map<string, number>();

  for (const label of labels) {
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }

  return [...counts.entries()]
    .map(([label, count]) => ({
      label,
      count,
      rate: labels.length > 0 ? count / labels.length : 0
    }))
    .sort(
      (left, right) =>
        right.count - left.count || left.label.localeCompare(right.label)
    );
}

function average(values: readonly number[]): number {
  if (values.length === 0) {
    return 0;
  }

  return values.reduce((total, value) => total + value, 0) / values.length;
}

function compareRunLength(
  left: SimulatedRunResult,
  right: SimulatedRunResult
): number {
  return (
    left.ticketsPlayed - right.ticketsPlayed ||
    left.simulatedSeconds - right.simulatedSeconds ||
    left.finalFecha - right.finalFecha
  );
}

function uniqueSorted(items: readonly string[]): readonly string[] {
  return [...new Set(items)].sort((left, right) => left.localeCompare(right));
}

function uniqueOrdered<T extends string>(items: readonly T[]): readonly T[] {
  return [...new Set(items)];
}

function suspicionRank(suspicion: string): number {
  return (
    {
      baja: 1,
      media: 2,
      alta: 3
    }[suspicion] ?? 0
  );
}
