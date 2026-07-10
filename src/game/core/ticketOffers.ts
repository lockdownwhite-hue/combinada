import { MARKET_COMBO_TAGS } from "../content/comboTuning";
import { buildTicket } from "./tickets";
import { createRng, shuffle } from "./rng";

import type { ComboTag } from "../content/comboTuning";
import type { Matchday } from "./matches";
import type { MarketOption, MarketType } from "./markets";
import type { CabalaDefinition } from "./relics";
import type { TicketMode } from "./ticketModes";

export type TicketOfferKind = "seguro" | "picante" | "degenerado";

export type TicketOfferRisk =
  "favorable" | "picante" | "riesgosa" | "muy-dificil" | "mufada";

export interface TicketOfferDefinition {
  readonly id: string;
  readonly kind: TicketOfferKind;
  readonly title: string;
  readonly mode: TicketMode;
  readonly risk: TicketOfferRisk;
  readonly flavor: string;
  readonly resultLabels: readonly string[];
  readonly markets: readonly MarketOption[];
  readonly influencedByTags: readonly ComboTag[];
  readonly influenceLabels: readonly string[];
}

interface GenerateTicketOffersInput {
  readonly matchday: Matchday;
  readonly cabalas?: readonly CabalaDefinition[];
  readonly stake: number;
}

interface TicketOfferTemplate {
  readonly kind: TicketOfferKind;
  readonly title: string;
  readonly mode: TicketMode;
  readonly legs: number;
  readonly risk: TicketOfferRisk;
  readonly flavor: string;
  readonly resultLabels: readonly string[];
}

interface CabalaOfferInfluence {
  readonly cabalaIds: readonly string[];
  readonly label: string;
  readonly tags: readonly ComboTag[];
  readonly marketTypes?: readonly MarketType[];
  readonly templateKinds?: readonly TicketOfferKind[];
  readonly modes?: readonly TicketMode[];
  readonly scoreBonus: number;
}

const COMBO_TAGS: readonly ComboTag[] = [
  "tarjetas",
  "localía",
  "underdog",
  "goles",
  "under",
  "VAR",
  "90+",
  "mufa",
  "seguro",
  "clásico",
  "directo",
  "boss"
];

const CABALA_OFFER_INFLUENCES: readonly CabalaOfferInfluence[] = [
  {
    cabalaIds: ["silbato-torcido", "arbitro-protagonista", "silbato-flojo"],
    label: "Silbato metió tarjetas",
    tags: ["tarjetas"],
    marketTypes: ["over_4_5_cards"],
    scoreBonus: 1.55
  },
  {
    cabalaIds: ["boleto-grapado"],
    label: "Boleto Grapado mejora rescate",
    tags: ["seguro"],
    templateKinds: ["seguro", "picante"],
    modes: ["sistema", "seguro"],
    scoreBonus: 0.55
  },
  {
    cabalaIds: ["santo-del-90-6", "cable-pelado", "la-llamada-del-tio"],
    label: "Santo empuja 90+",
    tags: ["90+"],
    marketTypes: ["goal_after_80"],
    scoreBonus: 1.45
  },
  {
    cabalaIds: ["radio-am"],
    label: "Radio marcó el riesgo",
    tags: ["mufa"],
    templateKinds: ["seguro", "picante"],
    scoreBonus: 0.25
  },
  {
    cabalaIds: ["var-bendito"],
    label: "VAR protege este boleto",
    tags: ["VAR", "seguro"],
    templateKinds: ["seguro", "picante"],
    modes: ["seguro"],
    scoreBonus: 0.3
  },
  {
    cabalaIds: ["gualicho-visitante"],
    label: "Gualicho empuja visita",
    tags: ["underdog", "directo"],
    marketTypes: ["away_win"],
    templateKinds: ["degenerado"],
    modes: ["directo"],
    scoreBonus: 1.25
  },
  {
    cabalaIds: ["ticket-manchado"],
    label: "Ticket Manchado cubre caída",
    tags: ["seguro"],
    templateKinds: ["seguro", "picante"],
    modes: ["seguro", "sistema"],
    scoreBonus: 0.45
  }
];

const OFFER_TEMPLATES: readonly TicketOfferTemplate[] = [
  {
    kind: "seguro",
    title: "BOLETO SEGURO",
    mode: "seguro",
    legs: 2,
    risk: "favorable",
    flavor: "Poco humo, chances limpias.",
    resultLabels: ["rescata", "cobra"]
  },
  {
    kind: "picante",
    title: "BOLETO PICANTE",
    mode: "sistema",
    legs: 3,
    risk: "picante",
    flavor: "Paga si dos sobreviven.",
    resultLabels: ["cobra", "cobra fuerte"]
  },
  {
    kind: "degenerado",
    title: "BOLETO DEGENERADO",
    mode: "directo",
    legs: 4,
    risk: "mufada",
    flavor: "Una pata cae, chau todo.",
    resultLabels: ["pierde todo", "jackpot"]
  }
];

export function generateTicketOffers(
  input: GenerateTicketOffersInput
): readonly TicketOfferDefinition[] {
  const allMarkets = input.matchday.matches.flatMap((match) => match.markets);
  const cabalaTags = comboTagsForCabalas(input.cabalas ?? []);
  const cabalaSeed =
    input.cabalas
      ?.map((cabala) => cabala.id)
      .sort()
      .join("-") ?? "sin-cabalas";
  const cabalaInfluences = activeCabalaOfferInfluences(input.cabalas ?? []);
  const bossTags = new Set(input.matchday.modifier?.boss?.tags ?? []);

  const usedMarketIds = new Set<string>();

  return OFFER_TEMPLATES.map((template) => {
    const rng = createRng(
      `${input.matchday.seed}:fecha:${input.matchday.fecha}:boleto-offer:${template.kind}:${[
        ...cabalaTags
      ].join("-")}:${cabalaSeed}`
    );
    const [shuffledMarkets] = shuffle(rng, allMarkets);
    const markets = pickOfferMarkets({
      template,
      markets: shuffledMarkets,
      cabalaTags,
      cabalaInfluences,
      bossTags,
      usedMarketIds
    });
    const influenceLabels = matchingCabalaInfluenceLabels(
      markets,
      template,
      cabalaInfluences
    );
    markets.forEach((market) => usedMarketIds.add(market.id));

    return {
      id: `${input.matchday.id}:offer:${template.kind}`,
      kind: template.kind,
      title: template.title,
      mode: template.mode,
      risk: offerRiskForMarkets(template, markets),
      flavor:
        influenceLabels[0] ??
        offerFlavor(template, cabalaTags, bossTags, markets),
      resultLabels: template.resultLabels,
      markets,
      influencedByTags: matchingInfluenceTags(
        markets,
        template,
        cabalaTags,
        cabalaInfluences,
        bossTags
      ),
      influenceLabels
    };
  });
}

function pickOfferMarkets(input: {
  readonly template: TicketOfferTemplate;
  readonly markets: readonly MarketOption[];
  readonly cabalaTags: ReadonlySet<ComboTag>;
  readonly cabalaInfluences: readonly CabalaOfferInfluence[];
  readonly bossTags: ReadonlySet<ComboTag>;
  readonly usedMarketIds: ReadonlySet<string>;
}): readonly MarketOption[] {
  const ranked = [...input.markets].sort(
    (left, right) =>
      scoreMarket(
        right,
        input.template,
        input.cabalaTags,
        input.cabalaInfluences,
        input.bossTags
      ) -
      scoreMarket(
        left,
        input.template,
        input.cabalaTags,
        input.cabalaInfluences,
        input.bossTags
      )
  );
  const picked: MarketOption[] = [];

  fillPickedMarkets(picked, ranked, input, true);
  fillPickedMarkets(picked, ranked, input, false);

  if (picked.length < input.template.legs) {
    throw new Error(`No se pudo armar ${input.template.title}.`);
  }

  return picked;
}

function fillPickedMarkets(
  picked: MarketOption[],
  ranked: readonly MarketOption[],
  input: {
    readonly template: TicketOfferTemplate;
    readonly usedMarketIds: ReadonlySet<string>;
  },
  avoidUsed: boolean
): void {
  for (const market of ranked) {
    if (picked.length >= input.template.legs) {
      break;
    }

    if (avoidUsed && input.usedMarketIds.has(market.id)) {
      continue;
    }

    if (canAddMarket(picked, market, input.template.mode)) {
      picked.push(market);
    }
  }
}

function canAddMarket(
  markets: readonly MarketOption[],
  candidate: MarketOption,
  mode: TicketMode
): boolean {
  if (markets.some((market) => market.id === candidate.id)) {
    return false;
  }

  try {
    buildTicket({
      id: "offer-validation",
      mode,
      stake: 1,
      markets: [...markets, candidate]
    });

    return true;
  } catch {
    return false;
  }
}

function scoreMarket(
  market: MarketOption,
  template: TicketOfferTemplate,
  cabalaTags: ReadonlySet<ComboTag>,
  cabalaInfluences: readonly CabalaOfferInfluence[],
  bossTags: ReadonlySet<ComboTag>
): number {
  const tag = tagForMarket(market.type);
  const cabalaBonus = cabalaTags.has(tag) ? 0.9 : 0;
  const specificCabalaBonus = cabalaInfluences.reduce(
    (total, influence) =>
      total + scoreCabalaOfferInfluence(market, template, influence),
    0
  );
  const bossBonus = bossTags.has(tag) ? 0.55 : 0;
  const safeOddsPenalty = market.decimalOdds < 1.35 ? 0.8 : 0;

  switch (template.kind) {
    case "seguro":
      return (
        market.probability * 1.7 -
        Math.abs(market.decimalOdds - 1.62) * 0.62 +
        cabalaBonus * 0.45 +
        specificCabalaBonus * 0.55 +
        bossBonus * 0.35 -
        safeOddsPenalty
      );
    case "picante":
      return (
        1.55 -
        Math.abs(market.decimalOdds - 1.75) * 0.75 +
        market.probability * 1.15 +
        cabalaBonus +
        specificCabalaBonus +
        bossBonus -
        safeOddsPenalty * 0.45
      );
    case "degenerado":
      return (
        1.35 -
        Math.abs(market.decimalOdds - 2.15) * 0.46 +
        market.probability * 0.82 +
        (market.decimalOdds >= 1.85 ? 0.22 : 0) +
        cabalaBonus * 0.75 +
        specificCabalaBonus * 0.9 +
        bossBonus * 0.6
      );
  }
}

function offerRiskForMarkets(
  template: TicketOfferTemplate,
  markets: readonly MarketOption[]
): TicketOfferRisk {
  if (template.kind === "degenerado") {
    return markets.some((market) => market.decimalOdds >= 3)
      ? "mufada"
      : "muy-dificil";
  }

  if (template.kind === "picante") {
    return markets.some((market) => market.decimalOdds >= 2.25)
      ? "riesgosa"
      : "picante";
  }

  return markets.every((market) => market.probability >= 0.5)
    ? "favorable"
    : "picante";
}

function offerFlavor(
  template: TicketOfferTemplate,
  cabalaTags: ReadonlySet<ComboTag>,
  bossTags: ReadonlySet<ComboTag>,
  markets: readonly MarketOption[]
): string {
  const influence = unique(
    markets.map((market) => tagForMarket(market.type))
  ).find((tag) => cabalaTags.has(tag) || bossTags.has(tag));

  if (influence) {
    return `La Casa cargó ${formatTag(influence)}.`;
  }

  return template.flavor;
}

function matchingInfluenceTags(
  markets: readonly MarketOption[],
  template: TicketOfferTemplate,
  cabalaTags: ReadonlySet<ComboTag>,
  cabalaInfluences: readonly CabalaOfferInfluence[],
  bossTags: ReadonlySet<ComboTag>
): readonly ComboTag[] {
  const marketTags = new Set(
    markets.map((market) => tagForMarket(market.type))
  );
  const influencedTags = cabalaInfluences
    .filter((influence) => offerMatchesInfluence(markets, template, influence))
    .flatMap((influence) => influence.tags);

  return unique([
    ...[...marketTags].filter(
      (tag) => cabalaTags.has(tag) || bossTags.has(tag)
    ),
    ...influencedTags
  ]);
}

function matchingCabalaInfluenceLabels(
  markets: readonly MarketOption[],
  template: TicketOfferTemplate,
  cabalaInfluences: readonly CabalaOfferInfluence[]
): readonly string[] {
  return unique(
    cabalaInfluences
      .filter((influence) =>
        offerMatchesInfluence(markets, template, influence)
      )
      .map((influence) => influence.label)
  );
}

function tagForMarket(marketType: MarketType): ComboTag {
  return MARKET_COMBO_TAGS[marketType];
}

function activeCabalaOfferInfluences(
  cabalas: readonly CabalaDefinition[]
): readonly CabalaOfferInfluence[] {
  const cabalaIds = new Set(cabalas.map((cabala) => cabala.id));

  return CABALA_OFFER_INFLUENCES.filter((influence) =>
    influence.cabalaIds.some((cabalaId) => cabalaIds.has(cabalaId))
  );
}

function comboTagsForCabalas(
  cabalas: readonly CabalaDefinition[]
): ReadonlySet<ComboTag> {
  const tags = new Set<ComboTag>();

  for (const cabala of cabalas) {
    for (const tag of cabala.buildTags) {
      if (isComboTag(tag)) {
        tags.add(tag);
      }
    }
  }

  return tags;
}

function scoreCabalaOfferInfluence(
  market: MarketOption,
  template: TicketOfferTemplate,
  influence: CabalaOfferInfluence
): number {
  const tag = tagForMarket(market.type);
  const marketMatch = influence.marketTypes?.includes(market.type) ?? false;
  const tagMatch = influence.tags.includes(tag);
  const templateMatch =
    influence.templateKinds?.includes(template.kind) ?? false;
  const modeMatch = influence.modes?.includes(template.mode) ?? false;

  if (marketMatch) {
    return influence.scoreBonus;
  }

  if (tagMatch) {
    return influence.scoreBonus * 0.65;
  }

  if (templateMatch || modeMatch) {
    return influence.scoreBonus * 0.22;
  }

  return 0;
}

function offerMatchesInfluence(
  markets: readonly MarketOption[],
  template: TicketOfferTemplate,
  influence: CabalaOfferInfluence
): boolean {
  const marketMatch =
    influence.marketTypes?.some((marketType) =>
      markets.some((market) => market.type === marketType)
    ) ?? false;
  const tagMatch = markets.some((market) =>
    influence.tags.includes(tagForMarket(market.type))
  );
  const templateMatch =
    influence.templateKinds?.includes(template.kind) ?? false;
  const modeMatch = influence.modes?.includes(template.mode) ?? false;

  return marketMatch || tagMatch || templateMatch || modeMatch;
}

function isComboTag(tag: string): tag is ComboTag {
  return COMBO_TAGS.includes(tag as ComboTag);
}

function unique<T>(values: readonly T[]): readonly T[] {
  return [...new Set(values)];
}

function formatTag(tag: ComboTag): string {
  return tag === "90+" ? "90+" : tag.toUpperCase();
}
