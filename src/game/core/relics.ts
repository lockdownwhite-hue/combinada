import { roundGuita } from "./odds";
import { createRng, nextFloat, shuffle } from "./rng";

import type { MarketOption, MarketType } from "./markets";
import type { MatchResult } from "./resolve";
import type { Ticket, TicketLeg } from "./tickets";
import type { TicketMode, TicketTierKind } from "./ticketModes";

export const CABALA_CATEGORIES = [
  "underdog",
  "tarjetas",
  "under_over_goles",
  "var",
  "late_goal",
  "localia",
  "mufa",
  "ticket_insurance",
  "economy_shop"
] as const;

export type CabalaCategory = (typeof CABALA_CATEGORIES)[number];

export const CABALA_BUILD_TAGS = [
  "localía",
  "underdog",
  "tarjetas",
  "goles",
  "under",
  "VAR",
  "90+",
  "mufa",
  "economía",
  "sistema",
  "directo",
  "seguro"
] as const;

export type CabalaBuildTag = (typeof CABALA_BUILD_TAGS)[number];

export const CABALA_RARITIES = ["comun", "rara", "epica", "maldita"] as const;

export type CabalaRarity = (typeof CABALA_RARITIES)[number];

export type CabalaEffect =
  | {
      readonly kind: "ticket_payout_multiplier";
      readonly multiplier: number;
    }
  | {
      readonly kind: "ticket_mode_tier_multiplier";
      readonly mode: TicketMode;
      readonly tierKinds?: readonly TicketTierKind[];
      readonly multiplier: number;
    }
  | {
      readonly kind: "market_payout_multiplier";
      readonly marketTypes: readonly MarketType[];
      readonly multiplier: number;
      readonly minDecimalOdds?: number;
    }
  | {
      readonly kind: "deadline_extension";
      readonly seconds: number;
    }
  | {
      readonly kind: "failed_leg_insurance";
      readonly maxFailedLegs: number;
      readonly refundRate: number;
    }
  | {
      readonly kind: "leg_win_override";
      readonly marketTypes?: readonly MarketType[];
      readonly minDecimalOdds?: number;
      readonly maxUses: number;
      readonly successChance?: number;
      readonly payoutMultiplier?: number;
      readonly reason: string;
    }
  | {
      readonly kind: "cards_modifier";
      readonly amount: number;
      readonly marketTypes?: readonly MarketType[];
    }
  | {
      readonly kind: "late_goal_grant";
      readonly minute: number;
      readonly marketTypes?: readonly MarketType[];
      readonly onlyIfMissing?: boolean;
      readonly successChance?: number;
    }
  | {
      readonly kind: "goal_total_modifier";
      readonly amount: number;
      readonly marketTypes?: readonly MarketType[];
    }
  | {
      readonly kind: "stake_discount";
      readonly discountRate: number;
    }
  | {
      readonly kind: "shop_discount";
      readonly discountRate: number;
    }
  | {
      readonly kind: "reroll_discount";
      readonly amount: number;
    }
  | {
      readonly kind: "bonus_guita_on_purchase";
      readonly amount: number;
    };

export interface CabalaDefinition {
  readonly id: string;
  readonly name: string;
  readonly category: CabalaCategory;
  readonly rarity: CabalaRarity;
  readonly cost: number;
  readonly flavorText: string;
  readonly rulesText: string;
  readonly buildTags: readonly CabalaBuildTag[];
  readonly effects: readonly CabalaEffect[];
}

export interface CabalaLegResolution {
  readonly leg: TicketLeg;
  readonly won: boolean;
  readonly detail: string;
}

export interface CabalaMatchResultEffects {
  readonly results: readonly MatchResult[];
  readonly notes: readonly string[];
}

export interface CabalaLegEffects {
  readonly legResults: readonly CabalaLegResolution[];
  readonly notes: readonly string[];
  readonly payoutMultiplier: number;
}

export interface CabalaInsurancePayout {
  readonly payout: number;
  readonly notes: readonly string[];
}

export interface GenerateCabalaShopOffersInput {
  readonly seed: string;
  readonly fecha: number;
  readonly reroll: number;
  readonly allCabalas: readonly CabalaDefinition[];
  readonly ownedIds?: readonly string[];
  readonly count?: number;
}

type CabalaMarketLike =
  | TicketLeg
  | MarketOption
  | {
      readonly marketType?: MarketType;
      readonly type?: MarketType;
      readonly decimalOdds: number;
    };

interface MarketScopedEffect {
  readonly marketTypes?: readonly MarketType[];
  readonly minDecimalOdds?: number;
}

const MIN_PRICE = 1;
const MAX_STACKED_DISCOUNT = 0.75;

export function applyDeadlineExtension(
  baseSeconds: number,
  cabalas: readonly CabalaDefinition[]
): number {
  return cabalas.reduce((seconds, cabala) => {
    const extension = cabala.effects.reduce((total, effect) => {
      if (effect.kind !== "deadline_extension") {
        return total;
      }

      return total + effect.seconds;
    }, 0);

    return seconds + extension;
  }, baseSeconds);
}

export function applyTicketAttemptBonus(
  baseAttempts: number,
  cabalas: readonly CabalaDefinition[]
): number {
  return cabalas.reduce((attempts, cabala) => {
    const bonus = cabala.effects.some(
      (effect) => effect.kind === "deadline_extension" && effect.seconds >= 10
    )
      ? 1
      : 0;

    return attempts + bonus;
  }, baseAttempts);
}

export function calculateCabalaPayout(
  basePayout: number,
  legs: readonly CabalaMarketLike[],
  cabalas: readonly CabalaDefinition[]
): number {
  const payout = cabalas.reduce((currentPayout, cabala) => {
    const multiplier = cabala.effects.reduce((total, effect) => {
      if (effect.kind === "ticket_payout_multiplier") {
        return total * effect.multiplier;
      }

      if (
        effect.kind === "market_payout_multiplier" &&
        legs.some((leg) => marketMatchesEffect(leg, effect))
      ) {
        return total * effect.multiplier;
      }

      return total;
    }, 1);

    return currentPayout * multiplier;
  }, basePayout);

  return roundGuita(payout);
}

export function calculateCabalaTicketModeTierMultiplier(
  mode: TicketMode,
  tierKind: TicketTierKind,
  cabalas: readonly CabalaDefinition[]
): number {
  const multiplier = cabalas.reduce((total, cabala) => {
    return (
      total *
      cabala.effects.reduce((effectTotal, effect) => {
        if (
          effect.kind !== "ticket_mode_tier_multiplier" ||
          effect.mode !== mode ||
          (effect.tierKinds !== undefined &&
            !effect.tierKinds.includes(tierKind))
        ) {
          return effectTotal;
        }

        return effectTotal * effect.multiplier;
      }, 1)
    );
  }, 1);

  return roundGuita(multiplier);
}

export function applyTicketPayoutMultiplier(
  payout: number,
  cabalas: readonly CabalaDefinition[]
): number {
  return calculateCabalaPayout(payout, [], cabalas);
}

export function calculateCabalaStakeCost(
  stake: number,
  cabalas: readonly CabalaDefinition[]
): number {
  return applyStackedDiscount(
    stake,
    cabalas.flatMap((cabala) =>
      cabala.effects
        .filter((effect) => effect.kind === "stake_discount")
        .map((effect) => effect.discountRate)
    )
  );
}

export function calculateCabalaShopPrice(
  baseCost: number,
  cabalas: readonly CabalaDefinition[]
): number {
  return applyStackedDiscount(
    baseCost,
    cabalas.flatMap((cabala) =>
      cabala.effects
        .filter((effect) => effect.kind === "shop_discount")
        .map((effect) => effect.discountRate)
    )
  );
}

export function calculateCabalaRerollCost(
  baseCost: number,
  cabalas: readonly CabalaDefinition[]
): number {
  const discountAmount = cabalas.reduce((total, cabala) => {
    return (
      total +
      cabala.effects.reduce((effectTotal, effect) => {
        if (effect.kind !== "reroll_discount") {
          return effectTotal;
        }

        return effectTotal + effect.amount;
      }, 0)
    );
  }, 0);

  return calculateCabalaShopPrice(
    Math.max(MIN_PRICE, baseCost - discountAmount),
    cabalas
  );
}

export function calculateCabalaPurchaseBonus(
  cabalas: readonly CabalaDefinition[]
): number {
  return roundGuita(
    cabalas.reduce((total, cabala) => {
      return (
        total +
        cabala.effects.reduce((effectTotal, effect) => {
          if (effect.kind !== "bonus_guita_on_purchase") {
            return effectTotal;
          }

          return effectTotal + effect.amount;
        }, 0)
      );
    }, 0)
  );
}

export function calculateCabalaBurnValue(cabala: CabalaDefinition): number {
  return roundGuita(Math.max(8, cabala.cost * 0.45));
}

export function calculateCabalaUpgradeCost(cabala: CabalaDefinition): number {
  return roundGuita(Math.max(12, cabala.cost * 0.65));
}

export function applyCabalaMatchResultEffects(
  ticket: Ticket,
  matchResults: readonly MatchResult[],
  cabalas: readonly CabalaDefinition[]
): CabalaMatchResultEffects {
  const notes: string[] = [];
  const results = matchResults.map((result) => {
    let nextResult = result;

    for (const cabala of cabalas) {
      for (const effect of cabala.effects) {
        if (
          effect.kind === "cards_modifier" &&
          ticketHasTargetLeg(ticket, nextResult.matchId, effect)
        ) {
          const cards = Math.max(0, nextResult.cards + effect.amount);
          nextResult = { ...nextResult, cards };
          notes.push(`${cabala.name}: ajustó las tarjetas a ${cards}.`);
        }

        if (
          effect.kind === "late_goal_grant" &&
          ticketHasTargetLeg(ticket, nextResult.matchId, effect) &&
          (nextResult.lateGoalMinute === undefined || !effect.onlyIfMissing)
        ) {
          if (
            effect.successChance !== undefined &&
            !cabalaRollSucceeded(
              ticket.id,
              cabala.id,
              effect.kind,
              nextResult.matchId,
              effect.successChance
            )
          ) {
            notes.push(
              `${cabala.name}: pidió el gol tarde, pero la Casa no soltó el silbato.`
            );
            continue;
          }

          nextResult = { ...nextResult, lateGoalMinute: effect.minute };
          notes.push(`${cabala.name}: apareció un gol al ${effect.minute}.`);
        }

        if (
          effect.kind === "goal_total_modifier" &&
          ticketHasTargetLeg(ticket, nextResult.matchId, effect)
        ) {
          nextResult = applyGoalModifier(nextResult, effect.amount);
          notes.push(
            `${cabala.name}: movió el total de goles a ${nextResult.totalGoals}.`
          );
        }
      }
    }

    return nextResult;
  });

  return { results, notes };
}

export function applyCabalaLegWinOverrides(
  legResults: readonly CabalaLegResolution[],
  cabalas: readonly CabalaDefinition[]
): CabalaLegEffects {
  const notes: string[] = [];
  let nextLegResults = [...legResults];
  let payoutMultiplier = 1;

  for (const cabala of cabalas) {
    for (const effect of cabala.effects) {
      if (effect.kind !== "leg_win_override") {
        continue;
      }

      let uses = 0;

      nextLegResults = nextLegResults.map((legResult) => {
        if (
          legResult.won ||
          uses >= effect.maxUses ||
          !marketMatchesEffect(legResult.leg, effect)
        ) {
          return legResult;
        }

        uses += 1;

        if (
          effect.successChance !== undefined &&
          !cabalaRollSucceeded(
            legResult.leg.id,
            cabala.id,
            effect.kind,
            String(uses),
            effect.successChance
          )
        ) {
          notes.push(`${cabala.name}: intentó torcer la pata y no alcanzó.`);

          return legResult;
        }

        payoutMultiplier = roundGuita(
          payoutMultiplier * (effect.payoutMultiplier ?? 1)
        );
        notes.push(`${cabala.name}: ${effect.reason}`);

        return {
          ...legResult,
          won: true,
          detail: `${legResult.detail} Cábala: ${effect.reason}`
        };
      });
    }
  }

  return {
    legResults: nextLegResults,
    notes,
    payoutMultiplier
  };
}

export function calculateCabalaInsurancePayout(
  ticket: Ticket,
  failedLegIds: readonly string[],
  cabalas: readonly CabalaDefinition[]
): CabalaInsurancePayout {
  if (failedLegIds.length === 0) {
    return { payout: 0, notes: [] };
  }

  let bestPayout = 0;
  let bestNote: string | undefined;

  for (const cabala of cabalas) {
    for (const effect of cabala.effects) {
      if (
        effect.kind !== "failed_leg_insurance" ||
        failedLegIds.length > effect.maxFailedLegs
      ) {
        continue;
      }

      const payout = roundGuita(ticket.stake * effect.refundRate);

      if (payout > bestPayout) {
        bestPayout = payout;
        bestNote = `${cabala.name}: dejó una pata en VOID y salvó ${payout}.`;
      }
    }
  }

  return {
    payout: bestPayout,
    notes: bestNote ? [bestNote] : []
  };
}

export function describeCabalaEffects(
  cabalas: readonly CabalaDefinition[]
): readonly string[] {
  return cabalas.flatMap((cabala) =>
    cabala.effects.map((effect) => describeEffect(cabala, effect))
  );
}

export function summarizeCabalaBuildTags(
  cabalas: readonly CabalaDefinition[]
): readonly { readonly tag: CabalaBuildTag; readonly count: number }[] {
  const counts = new Map<CabalaBuildTag, number>();

  for (const cabala of cabalas) {
    for (const tag of cabala.buildTags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }

  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort(
      (left, right) =>
        right.count - left.count || tagRank(left.tag) - tagRank(right.tag)
    );
}

export function describeCabalaBuildLabels(
  cabalas: readonly CabalaDefinition[]
): readonly string[] {
  return summarizeCabalaBuildTags(cabalas)
    .filter((entry) => entry.count >= 2)
    .map((entry) => buildLabelForTag(entry.tag));
}

export function generateCabalaShopOffers(
  input: GenerateCabalaShopOffersInput
): readonly CabalaDefinition[] {
  const ownedIds = new Set(input.ownedIds ?? []);
  const pool = input.allCabalas.filter((cabala) => !ownedIds.has(cabala.id));

  if (pool.length === 0) {
    return [];
  }

  const rng = createRng(`${input.seed}:shop:${input.fecha}:${input.reroll}`);
  const [shuffled] = shuffle(rng, pool);

  return shuffled.slice(0, input.count ?? 4);
}

export function getCabalaById(
  cabalas: readonly CabalaDefinition[],
  cabalaId: string
): CabalaDefinition | undefined {
  return cabalas.find((cabala) => cabala.id === cabalaId);
}

function applyStackedDiscount(
  baseCost: number,
  discountRates: readonly number[]
): number {
  const discount = Math.min(
    MAX_STACKED_DISCOUNT,
    discountRates.reduce((total, rate) => total + Math.max(0, rate), 0)
  );

  return Math.max(MIN_PRICE, roundGuita(baseCost * (1 - discount)));
}

function ticketHasTargetLeg(
  ticket: Ticket,
  matchId: string,
  effect: MarketScopedEffect
): boolean {
  return ticket.legs.some(
    (leg) => leg.matchId === matchId && marketMatchesEffect(leg, effect)
  );
}

function marketMatchesEffect(
  market: CabalaMarketLike,
  effect: MarketScopedEffect
): boolean {
  const marketType = "marketType" in market ? market.marketType : market.type;

  if (
    effect.marketTypes !== undefined &&
    (marketType === undefined || !effect.marketTypes.includes(marketType))
  ) {
    return false;
  }

  if (
    effect.minDecimalOdds !== undefined &&
    market.decimalOdds < effect.minDecimalOdds
  ) {
    return false;
  }

  return true;
}

function applyGoalModifier(result: MatchResult, amount: number): MatchResult {
  let homeGoals = result.homeGoals;
  let awayGoals = result.awayGoals;
  const steps = Math.abs(Math.trunc(amount));

  for (let index = 0; index < steps; index += 1) {
    if (amount > 0) {
      if (homeGoals <= awayGoals) {
        homeGoals += 1;
      } else {
        awayGoals += 1;
      }
    } else if (homeGoals + awayGoals > 0) {
      if (homeGoals >= awayGoals && homeGoals > 0) {
        homeGoals -= 1;
      } else if (awayGoals > 0) {
        awayGoals -= 1;
      } else {
        homeGoals -= 1;
      }
    }
  }

  return {
    ...result,
    homeGoals,
    awayGoals,
    totalGoals: homeGoals + awayGoals,
    winner: winnerFromGoals(homeGoals, awayGoals)
  };
}

function winnerFromGoals(
  homeGoals: number,
  awayGoals: number
): MatchResult["winner"] {
  if (homeGoals > awayGoals) {
    return "home";
  }

  if (awayGoals > homeGoals) {
    return "away";
  }

  return "draw";
}

function describeEffect(
  cabala: CabalaDefinition,
  effect: CabalaEffect
): string {
  switch (effect.kind) {
    case "ticket_payout_multiplier":
      return `${cabala.name}: cobro final x${effect.multiplier.toFixed(2)}.`;
    case "ticket_mode_tier_multiplier":
      return `${cabala.name}: ${effect.mode.toUpperCase()} ${describeTierKinds(
        effect.tierKinds
      )} x${effect.multiplier.toFixed(2)}.`;
    case "market_payout_multiplier":
      return `${cabala.name}: ${describeMarkets(effect.marketTypes)} paga x${effect.multiplier.toFixed(2)}.`;
    case "deadline_extension":
      return `${cabala.name}: suma margen; si llega a 10s, da 1 boleto extra.`;
    case "failed_leg_insurance":
      return `${cabala.name}: rescata ${formatPercent(
        effect.refundRate
      )} si fallan hasta ${effect.maxFailedLegs} pierna(s).`;
    case "leg_win_override":
      return `${cabala.name}: puede torcer ${effect.maxUses} pierna(s)${describeChance(
        effect.successChance
      )}${describePayoutCut(effect.payoutMultiplier)}.`;
    case "cards_modifier":
      return `${cabala.name}: ${formatSigned(effect.amount)} tarjetas si toca.`;
    case "late_goal_grant":
      return `${cabala.name}: busca drama al ${effect.minute}${describeChance(
        effect.successChance
      )}.`;
    case "goal_total_modifier":
      return `${cabala.name}: ${formatSigned(effect.amount)} gol(es) en mercados tocados.`;
    case "stake_discount":
      return `${cabala.name}: boleto ${formatPercentDiscount(effect.discountRate)}.`;
    case "shop_discount":
      return `${cabala.name}: shop ${formatPercentDiscount(effect.discountRate)}.`;
    case "reroll_discount":
      return `${cabala.name}: reroll -${effect.amount} saldo.`;
    case "bonus_guita_on_purchase":
      return `${cabala.name}: +${effect.amount} saldo al comprar.`;
  }
}

function tagRank(tag: CabalaBuildTag): number {
  return CABALA_BUILD_TAGS.indexOf(tag);
}

function buildLabelForTag(tag: CabalaBuildTag): string {
  switch (tag) {
    case "tarjetas":
      return "Build de tarjetas";
    case "localía":
      return "Build de localía";
    case "VAR":
      return "Build de VAR";
    case "mufa":
      return "Build de mufa";
    case "90+":
      return "Build de cierre tardío";
    case "underdog":
      return "Build underdog";
    case "goles":
      return "Build de goles";
    case "under":
      return "Build de under";
    case "economía":
      return "Build de economía";
    case "sistema":
      return "Build de sistema";
    case "directo":
      return "Build directo";
    case "seguro":
      return "Build de seguro";
  }
}

function describeTierKinds(tierKinds: readonly TicketTierKind[] | undefined) {
  if (!tierKinds || tierKinds.length === 0) {
    return "tiers";
  }

  return tierKinds.join("/");
}

function describeMarkets(marketTypes: readonly MarketType[]): string {
  return marketTypes.map(labelForMarketType).join(", ");
}

function labelForMarketType(marketType: MarketType): string {
  switch (marketType) {
    case "home_win":
      return "local gana";
    case "draw":
      return "empate";
    case "away_win":
      return "visitante gana";
    case "over_2_5_goals":
      return "mas de 2.5 goles";
    case "under_2_5_goals":
      return "menos de 2.5 goles";
    case "both_score":
      return "ambos convierten";
    case "over_4_5_cards":
      return "mas de 4.5 tarjetas";
    case "goal_after_80":
      return "gol despues del 80";
  }
}

function formatSigned(value: number): string {
  return value >= 0 ? `+${value}` : String(value);
}

function formatPercentDiscount(rate: number): string {
  return `-${Math.round(rate * 100)}%`;
}

function formatPercent(rate: number): string {
  return `${Math.round(rate * 100)}%`;
}

function describeChance(chance: number | undefined): string {
  return chance === undefined ? "" : ` (${formatPercent(chance)} chance)`;
}

function describePayoutCut(multiplier: number | undefined): string {
  return multiplier === undefined || multiplier === 1
    ? ""
    : `, cobro x${multiplier.toFixed(2)} si salva`;
}

function cabalaRollSucceeded(
  ticketOrLegId: string,
  cabalaId: string,
  effectKind: CabalaEffect["kind"],
  scope: string,
  successChance: number
): boolean {
  const rng = createRng(`${ticketOrLegId}:${cabalaId}:${effectKind}:${scope}`);
  const [roll] = nextFloat(rng);

  return roll < successChance;
}
