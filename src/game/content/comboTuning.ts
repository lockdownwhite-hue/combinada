import type { MatchdayModifier } from "../core/matches";
import type { Match } from "../core/matches";
import type { MarketType } from "../core/markets";
import type { CabalaDefinition } from "../core/relics";
import type { Ticket } from "../core/tickets";

export type ComboTag =
  | "tarjetas"
  | "localía"
  | "underdog"
  | "goles"
  | "under"
  | "VAR"
  | "90+"
  | "mufa"
  | "seguro"
  | "clásico"
  | "directo"
  | "boss";

export interface ComboStep {
  readonly id: string;
  readonly label: string;
  readonly multiplier: number;
  readonly tag: ComboTag;
}

export interface ComboResult {
  readonly multiplier: number;
  readonly steps: readonly ComboStep[];
}

export const MARKET_COMBO_TAGS: Record<MarketType, ComboTag> = {
  home_win: "localía",
  draw: "mufa",
  away_win: "underdog",
  over_2_5_goals: "goles",
  under_2_5_goals: "under",
  both_score: "goles",
  over_4_5_cards: "tarjetas",
  goal_after_80: "90+"
};

export const COMBO_TUNING = {
  sameTagTwoLegs: 1.1,
  riskyTwoLegs: 1.08,
  riskyThreeLegs: 1.15,
  classicRivalry: 1.1,
  cabalaChain: 1.05,
  bossSynergy: 1.2,
  degeneradoDirectoFourLegs: 1.18
} as const;

export function calculateComboResult(input: {
  readonly ticket: Ticket;
  readonly cabalas?: readonly CabalaDefinition[];
  readonly modifier?: MatchdayModifier;
  readonly matches?: readonly Match[];
}): ComboResult {
  const steps: ComboStep[] = [];
  const tagCounts = new Map<ComboTag, number>();
  const matchesById = new Map(input.matches?.map((match) => [match.id, match]));

  for (const leg of input.ticket.legs) {
    const tag = MARKET_COMBO_TAGS[leg.marketType];

    tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
  }

  const sameTag = [...tagCounts.entries()]
    .filter(([, count]) => count >= 2)
    .sort(([leftTag], [rightTag]) => leftTag.localeCompare(rightTag))[0];

  if (sameTag) {
    steps.push({
      id: `combo-${sameTag[0]}`,
      label: `COMBO ${formatTag(sameTag[0])}`,
      multiplier: COMBO_TUNING.sameTagTwoLegs,
      tag: sameTag[0]
    });
  }

  if (input.ticket.legs.filter((leg) => leg.decimalOdds >= 2.2).length >= 2) {
    const riskyLegs = input.ticket.legs.filter(
      (leg) => leg.decimalOdds >= 2.2
    ).length;

    steps.push({
      id: "combo-picante",
      label: "COMBINADA PICANTE",
      multiplier:
        riskyLegs >= 3
          ? COMBO_TUNING.riskyThreeLegs
          : COMBO_TUNING.riskyTwoLegs,
      tag: "mufa"
    });
  }

  if (input.ticket.mode === "directo" && input.ticket.legs.length >= 4) {
    steps.push({
      id: "combo-boleto-degenerado",
      label: "BOLETO DEGENERADO",
      multiplier: COMBO_TUNING.degeneradoDirectoFourLegs,
      tag: "directo"
    });
  }

  const rivalryLegs = input.ticket.legs.filter(
    (leg) => matchesById.get(leg.matchId)?.isRivalry
  );
  const sameMatchRivalry = [...new Set(rivalryLegs.map((leg) => leg.matchId))]
    .map((matchId) => rivalryLegs.filter((leg) => leg.matchId === matchId))
    .some((legs) => legs.length >= 2);

  if (rivalryLegs.length >= 2 || sameMatchRivalry) {
    steps.push({
      id: "combo-clasico",
      label: "COMBO CLÁSICO",
      multiplier: COMBO_TUNING.classicRivalry,
      tag: "clásico"
    });
  }

  const cabalaTags = new Set<string>(
    input.cabalas?.flatMap((cabala) => cabala.buildTags) ?? []
  );
  const matchingCabalaTag = [...tagCounts.keys()].find((tag) =>
    cabalaTags.has(tag)
  );

  if (matchingCabalaTag) {
    steps.push({
      id: `combo-cabala-${matchingCabalaTag}`,
      label: "CÁBALA ENCADENADA",
      multiplier: COMBO_TUNING.cabalaChain,
      tag: matchingCabalaTag
    });
  }

  const boss = input.modifier?.boss;
  const matchingBossTag = boss?.tags.find(
    (tag) => tag === "boss" || tagCounts.has(tag)
  );

  if (boss && matchingBossTag) {
    steps.push({
      id: `combo-boss-${input.modifier?.id}`,
      label: boss.kind === "final" ? "CIERRE CASTIGADO" : "JEFE CASTIGADO",
      multiplier: boss.payoutMultiplier ?? COMBO_TUNING.bossSynergy,
      tag: "boss"
    });
  }

  return {
    multiplier: roundMultiplier(
      steps.reduce((total, step) => total * step.multiplier, 1)
    ),
    steps
  };
}

export function comboTagsForTicket(ticket: Ticket): readonly ComboTag[] {
  return [
    ...new Set(ticket.legs.map((leg) => MARKET_COMBO_TAGS[leg.marketType]))
  ];
}

function formatTag(tag: ComboTag): string {
  return tag === "90+" ? "90+" : tag.toUpperCase();
}

function roundMultiplier(value: number): number {
  return Math.round(value * 10000) / 10000;
}
