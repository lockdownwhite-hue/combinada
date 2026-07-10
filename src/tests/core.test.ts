import { describe, expect, it } from "vitest";

import { applyCabalaUpgrades } from "../game/content/cabalaUpgrades";
import { CABALA_DEFINITIONS } from "../game/content/cabalas";
import { generateCasaOffers } from "../game/content/casaOffers";
import {
  MATCHDAY_MODIFIERS,
  selectMatchdayModifier
} from "../game/content/matchdayModifiers";
import { MARKET_DEFINITIONS } from "../game/content/markets";
import {
  RUN_TUNING,
  closureDurationForFecha,
  defaultTicketsForFecha,
  targetSaldoForFecha
} from "../game/content/runTuning";
import { FICTIONAL_TEAMS, LEAGUE_ID, LEAGUE_NAME } from "../game/content/teams";
import {
  assertJsonSerializable,
  createReplayEnvelope
} from "../game/core/actions";
import { generateMatchday } from "../game/core/matches";
import { generateTicketOffers } from "../game/core/ticketOffers";
import type { TicketOfferDefinition } from "../game/core/ticketOffers";
import {
  CABALA_CATEGORIES,
  CABALA_BUILD_TAGS,
  applyTicketAttemptBonus,
  calculateCabalaShopPrice,
  calculateCabalaStakeCost,
  generateCabalaShopOffers
} from "../game/core/relics";
import { resolveMatchday, resolveTicket } from "../game/core/resolve";
import {
  advanceResolutionPlayback,
  createResolutionPlayback
} from "../ui/resolution/resolutionSequence";
import {
  advanceFecha,
  createRun,
  expireClosure,
  settleActiveTicket,
  submitTicket
} from "../game/core/run";
import {
  buildTicket,
  closeTicket,
  findConflictingMarket
} from "../game/core/tickets";
import { calculateTicketPayoutTiers } from "../game/core/ticketModes";
import { buildCabalaIdentity } from "../arcade/ui/cabalaPresentation";

import type { MarketOption } from "../game/core/markets";
import type { MatchResult } from "../game/core/resolve";

describe("deterministic matchday generation", () => {
  it("generates and resolves the same fecha from the same seed", () => {
    const first = generateMatchday({
      seed: "misma-semilla",
      fecha: 1,
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS
    });
    const second = generateMatchday({
      seed: "misma-semilla",
      fecha: 1,
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS
    });

    expect(first).toEqual(second);
    expect(resolveMatchday(first)).toEqual(resolveMatchday(second));
    expect(JSON.parse(JSON.stringify(first))).toEqual(first);
    expect(first.matches).toHaveLength(4);
    expect(first.matches[0]?.markets).toHaveLength(MARKET_DEFINITIONS.length);
  });

  it("applies deterministic special matchday modifiers to markets", () => {
    const modifier = MATCHDAY_MODIFIERS.find(
      (matchdayModifier) => matchdayModifier.id === "arbitros-tarjeteros"
    );

    if (!modifier) {
      throw new Error("No existe el modificador de árbitros tarjeteros.");
    }

    const base = generateMatchday({
      seed: "fecha-modificada",
      fecha: 2,
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS
    });
    const modified = generateMatchday({
      seed: "fecha-modificada",
      fecha: 2,
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS,
      modifier
    });
    const selectedModifier = selectMatchdayModifier("fecha-modificada", 2);

    expect(selectMatchdayModifier("fecha-modificada", 2)).toEqual(
      selectedModifier
    );
    expect(modified.modifier?.name).toBe("Árbitros tarjeteros");
    expect(modified.matches[0]?.probabilities.over45Cards).toBeGreaterThan(
      base.matches[0]?.probabilities.over45Cards ?? 0
    );
    expect(JSON.parse(JSON.stringify(modified))).toEqual(modified);
  });
});

describe("Liga de Cierre content pack", () => {
  it("ships twelve fictional clubs with unique ids, codes, and names", () => {
    const ids = new Set(FICTIONAL_TEAMS.map((team) => team.id));
    const codes = new Set(FICTIONAL_TEAMS.map((team) => team.code));
    const names = new Set(FICTIONAL_TEAMS.map((team) => team.name));

    expect(LEAGUE_ID).toBe("liga-de-cierre");
    expect(LEAGUE_NAME).toBe("Liga de Cierre");
    expect(FICTIONAL_TEAMS).toHaveLength(12);
    expect(ids.size).toBe(FICTIONAL_TEAMS.length);
    expect(codes.size).toBe(FICTIONAL_TEAMS.length);
    expect(names.size).toBe(FICTIONAL_TEAMS.length);
    expect(FICTIONAL_TEAMS.every((team) => team.code.length === 3)).toBe(true);
  });

  it("has clean procedural badge inputs for every club", () => {
    for (const team of FICTIONAL_TEAMS) {
      expect(team.badgeStyle).toBeTruthy();
      expect(team.primaryColor).toMatch(/^#[0-9a-fA-F]{6}$/);
      expect(team.secondaryColor).toMatch(/^#[0-9a-fA-F]{6}$/);
      expect(team.code).toMatch(/^[A-Z0-9Ñ]{3}$/);
    }
  });

  it("keeps rivalries pointing to valid fictional teams", () => {
    const ids = new Set(FICTIONAL_TEAMS.map((team) => team.id));

    for (const team of FICTIONAL_TEAMS) {
      expect(team.rivalryIds.length).toBeGreaterThan(0);

      for (const rivalryId of team.rivalryIds) {
        expect(ids.has(rivalryId)).toBe(true);
        expect(rivalryId).not.toBe(team.id);
      }
    }
  });

  it("uses team traits in matchday generation and can surface a rivalry", () => {
    const matchday = generateMatchday({
      seed: "liga-de-cierre-smoke",
      fecha: 1,
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS,
      matchesCount: 3
    });
    let rivalryMatchday = matchday;

    for (let index = 0; index < 120; index += 1) {
      const candidate = generateMatchday({
        seed: `liga-rivalidad-test-${index}`,
        fecha: 1,
        teams: FICTIONAL_TEAMS,
        marketDefinitions: MARKET_DEFINITIONS,
        matchesCount: 3
      });

      if (candidate.matches.some((match) => match.isRivalry)) {
        rivalryMatchday = candidate;
        break;
      }
    }

    expect(matchday.matches).toHaveLength(3);
    expect(matchday.matches.every((match) => match.markets.length > 0)).toBe(
      true
    );
    expect(rivalryMatchday.matches.some((match) => match.isRivalry)).toBe(true);
  });

  it("does not ship real Paraguayan club names in team content", () => {
    const serializedTeams = JSON.stringify(FICTIONAL_TEAMS).toLowerCase();
    const forbiddenNames = [
      "cerro porteño",
      "olimpia",
      "libertad",
      "guaraní",
      "guarani",
      "luqueño",
      "luqueno",
      "nacional",
      "tacuary",
      "trinidense"
    ];

    for (const name of forbiddenNames) {
      expect(serializedTeams).not.toContain(name);
    }
  });
});

describe("ticket payout calculation", () => {
  it("multiplies parlay odds by stake", () => {
    const ticket = buildTicket({
      id: "boleto-test",
      stake: 10,
      markets: [
        market("match-1", "home_win", 1.5),
        market("match-2", "over_2_5_goals", 2.5)
      ]
    });

    expect(ticket.combinedOdds).toBe(3.75);
    expect(ticket.potentialPayout).toBe(37.5);
  });

  it("blocks impossible same-match contradictions", () => {
    const homeWin = market("match-1", "home_win", 1.8);
    const draw = market("match-1", "draw", 3.1);
    const overGoals = market("match-1", "over_2_5_goals", 1.9);
    const underGoals = market("match-1", "under_2_5_goals", 1.9);

    expect(findConflictingMarket([homeWin], draw)).toBe(homeWin);
    expect(findConflictingMarket([overGoals], underGoals)).toBe(overGoals);
    expect(() =>
      buildTicket({
        id: "boleto-contradiccion",
        stake: 10,
        markets: [homeWin, draw]
      })
    ).toThrow("Mufa matemática");
  });
});

describe("boleto draft offers", () => {
  it("generates three deterministic boleto offers with 2 to 4 legs", () => {
    const matchday = generateMatchday({
      seed: "draft-basico",
      fecha: 1,
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS
    });
    const offers = generateTicketOffers({
      matchday,
      stake: 30
    });

    expect(offers).toHaveLength(3);
    expect(offers.map((offer) => offer.kind)).toEqual([
      "seguro",
      "picante",
      "degenerado"
    ]);
    expect(offers.map((offer) => offer.mode)).toEqual([
      "seguro",
      "sistema",
      "directo"
    ]);
    expect(offers.every((offer) => offer.markets.length >= 2)).toBe(true);
    expect(offers.every((offer) => offer.markets.length <= 4)).toBe(true);
    expect(
      generateTicketOffers({
        matchday,
        stake: 30
      })
    ).toEqual(offers);
  });

  it("creates offers that can become valid core tickets", () => {
    const matchday = generateMatchday({
      seed: "draft-ticket-valido",
      fecha: 2,
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS
    });
    const offers = generateTicketOffers({
      matchday,
      stake: 30
    });

    for (const offer of offers) {
      const ticket = buildTicket({
        id: offer.id,
        mode: offer.mode,
        stake: 30,
        markets: offer.markets
      });

      expect(ticket.legs).toHaveLength(offer.markets.length);
      expect(ticket.mode).toBe(offer.mode);
      expect(ticket.potentialPayout).toBeGreaterThan(0);
    }
  });

  it("lets cábala tags influence offered boleto legs", () => {
    const matchday = generateMatchday({
      seed: "draft-cabala-tarjetas",
      fecha: 2,
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS
    });
    const offers = generateTicketOffers({
      matchday,
      stake: 30,
      cabalas: [cabalaById("arbitro-protagonista")]
    });

    expect(
      offers.some((offer) => offer.influencedByTags.includes("tarjetas"))
    ).toBe(true);
    expect(
      offers.some((offer) =>
        offer.markets.some(
          (marketOption) => marketOption.type === "over_4_5_cards"
        )
      )
    ).toBe(true);
  });

  it("lets cábala dealer rules change the offer pool with visible labels", () => {
    const matchday = generateMatchday({
      seed: "dealer-0",
      fecha: 2,
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS
    });
    const baseOffers = generateTicketOffers({
      matchday,
      stake: 30
    });
    const silbatoOffers = generateTicketOffers({
      matchday,
      stake: 30,
      cabalas: [cabalaById("silbato-torcido")]
    });
    const duplicateSourceOffers = generateTicketOffers({
      matchday,
      stake: 30,
      cabalas: [
        cabalaById("silbato-torcido"),
        cabalaById("arbitro-protagonista")
      ]
    });

    expect(countOfferMarkets(baseOffers, "over_4_5_cards")).toBeLessThan(
      countOfferMarkets(silbatoOffers, "over_4_5_cards")
    );
    expect(silbatoOffers.flatMap((offer) => offer.influenceLabels)).toContain(
      "Silbato metió tarjetas"
    );

    for (const offer of duplicateSourceOffers) {
      expect(offer.influenceLabels).toHaveLength(
        new Set(offer.influenceLabels).size
      );
    }
  });

  it("keeps cábala-influenced boleto offers deterministic by seed", () => {
    const matchday = generateMatchday({
      seed: "dealer-determinista",
      fecha: 3,
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS
    });
    const cabalas = [
      cabalaById("boleto-grapado"),
      cabalaById("santo-del-90-6")
    ];

    expect(
      generateTicketOffers({
        matchday,
        stake: 30,
        cabalas
      })
    ).toEqual(
      generateTicketOffers({
        matchday,
        stake: 30,
        cabalas
      })
    );
  });

  it("updates build identity when cábala tags stack", () => {
    expect(buildCabalaIdentity([cabalaById("silbato-torcido")]).label).toBe(
      "RUMBO: TARJETAS"
    );
    expect(
      buildCabalaIdentity([
        cabalaById("silbato-torcido"),
        cabalaById("arbitro-protagonista")
      ]).label
    ).toBe("BUILD TARJETAS I");
  });

  it("lets a basic Fecha 1 draft bot reach the shop often", () => {
    let shopReached = 0;
    const totalRuns = 32;

    for (let index = 0; index < totalRuns; index += 1) {
      if (basicDraftBotReachesShop(`draft-bot-${index}`)) {
        shopReached += 1;
      }
    }

    expect(shopReached / totalRuns).toBeGreaterThanOrEqual(0.35);
  });
});

describe("ticket resolution", () => {
  const result: MatchResult = {
    matchId: "match-1",
    homeGoals: 2,
    awayGoals: 1,
    totalGoals: 3,
    cards: 5,
    lateGoalMinute: 88,
    winner: "home"
  };

  it("wins when every leg is true", () => {
    const ticket = closeTicket(
      buildTicket({
        id: "boleto-ganador",
        stake: 12,
        markets: [
          market("match-1", "home_win", 1.8),
          market("match-1", "over_2_5_goals", 2),
          market("match-1", "both_score", 1.7)
        ]
      }),
      15
    );

    const resolution = resolveTicket(ticket, [result]);

    expect(resolution.status).toBe("won");
    expect(resolution.failedLegIds).toEqual([]);
    expect(resolution.payout).toBe(90.47);
    expect(resolution.modeOutcome.modeMultiplier).toBe(1.12);
    expect(resolution.payoutBreakdown.steps.map((step) => step.id)).toContain(
      "combo-goles"
    );
  });

  it("loses with the failed leg explained", () => {
    const ticket = closeTicket(
      buildTicket({
        id: "boleto-pinchado",
        stake: 12,
        markets: [
          market("match-1", "away_win", 2.1),
          market("match-1", "over_4_5_cards", 1.6)
        ]
      }),
      15
    );

    const resolution = resolveTicket(ticket, [result]);

    expect(resolution.status).toBe("lost");
    expect(resolution.payout).toBe(0);
    expect(resolution.failedLegIds).toEqual(["match-1:away_win"]);
    expect(resolution.explanation).toContain("visitante gana");
  });

  it("reports payout breakdown with base, cuota, modifiers, and total", () => {
    const ticket = closeTicket(
      buildTicket({
        id: "boleto-breakdown",
        stake: 30,
        markets: [
          market("match-1", "over_4_5_cards", 2),
          market("match-2", "over_4_5_cards", 2)
        ]
      }),
      15
    );
    const resolution = resolveTicket(ticket, [
      { ...result, matchId: "match-1" },
      { ...result, matchId: "match-2" }
    ]);

    expect(resolution.status).toBe("won");
    expect(resolution.payoutBreakdown.steps[0]?.id).toBe("stake");
    expect(resolution.payoutBreakdown.steps[1]?.id).toBe("hits");
    expect(resolution.payoutBreakdown.steps[2]?.kind).toBe("mode");
    expect(
      resolution.payoutBreakdown.steps.some((step) =>
        step.id.startsWith("combo")
      )
    ).toBe(true);
    expect(
      resolution.payoutBreakdown.steps.some((step) => step.id === "odds")
    ).toBe(true);
    expect(resolution.payoutBreakdown.steps.at(-1)?.id).toBe("total");
    expect(resolution.payoutBreakdown.steps.at(-1)?.amount).toBe(
      resolution.payout
    );
  });

  it("applies a same-tag combo once and does not double count it", () => {
    const ticket = closeTicket(
      buildTicket({
        id: "boleto-combo-unico",
        stake: 10,
        markets: [
          market("match-1", "over_4_5_cards", 2),
          market("match-2", "over_4_5_cards", 2),
          market("match-3", "over_4_5_cards", 2)
        ]
      }),
      15
    );
    const resolution = resolveTicket(ticket, [
      { ...result, matchId: "match-1" },
      { ...result, matchId: "match-2" },
      { ...result, matchId: "match-3" }
    ]);
    const sameTagSteps = resolution.payoutBreakdown.steps.filter(
      (step) => step.id === "combo-tarjetas"
    );

    expect(resolution.payoutBreakdown.comboMultiplier).toBe(1.1);
    expect(sameTagSteps).toHaveLength(1);
  });

  it("pays a partial Sistema ticket when 2 of 3 legs hit", () => {
    const ticket = closeTicket(
      buildTicket({
        id: "boleto-sistema-parcial",
        mode: "sistema",
        stake: 30,
        markets: [
          market("match-1", "home_win", 2),
          market("match-2", "over_4_5_cards", 2),
          market("match-3", "goal_after_80", 2)
        ]
      }),
      15
    );
    const resolution = resolveTicket(ticket, [
      { ...result, matchId: "match-1" },
      { ...result, matchId: "match-2" },
      { ...result, matchId: "match-3", lateGoalMinute: undefined }
    ]);

    expect(resolution.status).toBe("partial");
    expect(resolution.modeOutcome.hits).toBe(2);
    expect(resolution.modeOutcome.tier?.label).toBe("2/3 pega");
    expect(resolution.payout).toBe(108);
    expect(resolution.payoutBreakdown.finalPayout).toBe(108);
    expect(
      resolution.payoutBreakdown.steps.find((step) => step.kind === "hits")
        ?.detail
    ).toBe("COBRA PARCIAL");
    expect(resolution.explanation).toContain("SISTEMA");
  });

  it("lets Boleto Grapado improve Sistema partial tiers", () => {
    const ticket = closeTicket(
      buildTicket({
        id: "boleto-grapado-sistema",
        mode: "sistema",
        stake: 30,
        markets: [
          market("match-1", "home_win", 2),
          market("match-2", "over_4_5_cards", 2),
          market("match-3", "goal_after_80", 2)
        ]
      }),
      15
    );
    const resolution = resolveTicket(
      ticket,
      [
        { ...result, matchId: "match-1" },
        { ...result, matchId: "match-2" },
        { ...result, matchId: "match-3", lateGoalMinute: undefined }
      ],
      [cabalaById("boleto-grapado")]
    );

    expect(resolution.status).toBe("partial");
    expect(resolution.modeOutcome.tier?.label).toBe("2/3 pega");
    expect(resolution.payout).toBe(135);
    expect(resolution.modeOutcome.modeMultiplier).toBe(0.5625);
    expect(resolution.cabalaNotes.join(" ")).toContain("Boleto Grapado");
  });

  it("makes Directo fail if one leg falls", () => {
    const ticket = closeTicket(
      buildTicket({
        id: "boleto-directo-pinchado",
        mode: "directo",
        stake: 30,
        markets: [
          market("match-1", "home_win", 2),
          market("match-2", "over_4_5_cards", 2),
          market("match-3", "goal_after_80", 2)
        ]
      }),
      15
    );
    const resolution = resolveTicket(ticket, [
      { ...result, matchId: "match-1" },
      { ...result, matchId: "match-2" },
      { ...result, matchId: "match-3", lateGoalMinute: undefined }
    ]);

    expect(resolution.status).toBe("lost");
    expect(resolution.payout).toBe(0);
    expect(resolution.modeOutcome.tier).toBeNull();
    expect(resolution.payoutBreakdown.finalPayout).toBe(0);
    expect(
      resolution.payoutBreakdown.steps.find((step) => step.kind === "hits")
        ?.detail
    ).toBe("UNA PATA TIRÓ TODO");
  });

  it("gives Directo a higher all-or-nothing mode multiplier", () => {
    const ticket = closeTicket(
      buildTicket({
        id: "boleto-directo-premiado",
        mode: "directo",
        stake: 10,
        markets: [
          market("match-1", "home_win", 2),
          market("match-2", "over_4_5_cards", 2),
          market("match-3", "goal_after_80", 2)
        ]
      }),
      15
    );
    const resolution = resolveTicket(ticket, [
      { ...result, matchId: "match-1" },
      { ...result, matchId: "match-2" },
      { ...result, matchId: "match-3" }
    ]);

    expect(resolution.status).toBe("won");
    expect(resolution.modeOutcome.modeMultiplier).toBe(1.12);
    expect(resolution.payout).toBe(89.6);
    expect(resolution.payoutBreakdown.finalPayout).toBe(89.6);
    expect(
      resolution.payoutBreakdown.steps.find((step) => step.id === "total")
        ?.amount
    ).toBe(89.6);
  });

  it("adds Boleto Degenerado once when a 4-leg Directo hits", () => {
    const ticket = closeTicket(
      buildTicket({
        id: "boleto-degenerado",
        mode: "directo",
        stake: 10,
        markets: [
          market("match-1", "home_win", 2),
          market("match-2", "over_4_5_cards", 2),
          market("match-3", "goal_after_80", 2),
          market("match-4", "both_score", 2)
        ]
      }),
      15
    );
    const resolution = resolveTicket(ticket, [
      { ...result, matchId: "match-1" },
      { ...result, matchId: "match-2" },
      { ...result, matchId: "match-3" },
      { ...result, matchId: "match-4" }
    ]);
    const degeneradoSteps = resolution.payoutBreakdown.steps.filter(
      (step) => step.id === "combo-boleto-degenerado"
    );

    expect(resolution.status).toBe("won");
    expect(degeneradoSteps).toHaveLength(1);
    expect(resolution.payoutBreakdown.comboMultiplier).toBe(1.18);
    expect(resolution.modeOutcome.modeMultiplier).toBe(1.2);
  });

  it("lets Seguro protect one failed leg with a reduced payout", () => {
    const ticket = closeTicket(
      buildTicket({
        id: "boleto-seguro-cubre",
        mode: "seguro",
        stake: 30,
        markets: [
          market("match-1", "home_win", 2),
          market("match-2", "over_4_5_cards", 2),
          market("match-3", "goal_after_80", 2)
        ]
      }),
      15
    );
    const resolution = resolveTicket(ticket, [
      { ...result, matchId: "match-1" },
      { ...result, matchId: "match-2" },
      { ...result, matchId: "match-3", lateGoalMinute: undefined }
    ]);

    expect(resolution.status).toBe("partial");
    expect(resolution.modeOutcome.protectedFailure).toBe(true);
    expect(resolution.modeOutcome.tier?.label).toBe("2/3 cubre");
    expect(resolution.payout).toBe(79.2);
    expect(resolution.payoutBreakdown.finalPayout).toBe(79.2);
  });

  it("shows cábala payout modifiers once in the cascade", () => {
    const ticket = closeTicket(
      buildTicket({
        id: "boleto-cabala-cascada",
        stake: 10,
        markets: [market("match-1", "home_win", 2)]
      }),
      15
    );
    const resolution = resolveTicket(
      ticket,
      [result],
      [cabalaById("radio-am")]
    );
    const cabalaSteps = resolution.payoutBreakdown.steps.filter(
      (step) => step.id === "cabala"
    );

    expect(resolution.payout).toBe(22);
    expect(cabalaSteps).toHaveLength(1);
    expect(resolution.payoutBreakdown.cabalaMultiplier).toBe(1.1);
    expect(resolution.payoutBreakdown.finalPayout).toBe(22);
  });

  it("builds the same Jugada Machine event sequence from the same seed", () => {
    const first = buildPlaybackForSeed("jugada-determinista").beats.map(
      (beat) => ({
        id: beat.id,
        title: beat.eventTitle,
        score: beat.matchState
          ? `${beat.matchState.homeGoals}-${beat.matchState.awayGoals}`
          : null
      })
    );
    const second = buildPlaybackForSeed("jugada-determinista").beats.map(
      (beat) => ({
        id: beat.id,
        title: beat.eventTitle,
        score: beat.matchState
          ? `${beat.matchState.homeGoals}-${beat.matchState.awayGoals}`
          : null
      })
    );

    expect(first).toEqual(second);
    expect(
      first.some((beat) => beat.title === "GOL" || beat.title === "VAR")
    ).toBe(true);
  });

  it("updates card leg progress during a live reveal", () => {
    const matchday = generateMatchday({
      seed: "jugada-progreso",
      fecha: 1,
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS,
      matchesCount: 1
    });
    const match = matchday.matches[0];
    const cards = match?.markets.find(
      (candidate) => candidate.type === "over_4_5_cards"
    );
    const home = match?.markets.find(
      (candidate) => candidate.type === "home_win"
    );

    if (!match || !cards || !home) {
      throw new Error("No se pudo armar la jugada de progreso.");
    }

    const ticket = closeTicket(
      buildTicket({
        id: "boleto-jugada-progreso",
        mode: "sistema",
        stake: 30,
        markets: [cards, home]
      }),
      1
    );
    const resolution = resolveTicket(ticket, [
      {
        matchId: match.id,
        homeGoals: 1,
        awayGoals: 0,
        totalGoals: 1,
        cards: 5,
        winner: "home"
      }
    ]);
    let playback = createResolutionPlayback({
      matchday,
      teams: FICTIONAL_TEAMS,
      ticketResolution: resolution,
      balanceAfterStake: 120,
      closureTarget: targetSaldoForFecha(1)
    });
    let cardBeatSeen = false;

    for (let index = 0; index < 20; index += 1) {
      const advanced = advanceResolutionPlayback(playback);
      playback = advanced.playback;

      if (advanced.beat?.kind === "card") {
        cardBeatSeen = true;
        break;
      }
    }

    const cardStatus = playback.legStatuses.find(
      (status) => status.legId === `${match.id}:over_4_5_cards`
    );

    expect(cardBeatSeen).toBe(true);
    expect(cardStatus?.progress?.target).toBe(5);
    expect(cardStatus?.progress?.text).toMatch(/\/5/);
    expect(cardStatus?.status).toBe("alive");
  });

  it("summarizes Sistema resolution with a clear hit counter", () => {
    const playback = finalPlaybackForMode("sistema");

    expect(playback.summaryLines[0]).toBe("2/3 pegó");
    expect(playback.summaryLines[1]).toMatch(/^Cobro \+\d+/);
    expect(playback.summaryLines[2]).toContain("Saldo");
    expect(
      playback.legStatuses.filter((status) => status.status === "won")
    ).toHaveLength(2);
    expect(
      playback.legStatuses.filter((status) => status.status === "lost")
    ).toHaveLength(1);
  });

  it("shows Seguro protection as RESCATE in the Jugada Machine", () => {
    const playback = finalPlaybackForMode("seguro");

    expect(playback.summaryLines[0]).toBe("2/3 pegó");
    expect(playback.summaryLines[1]).toMatch(/^Rescate \+\d+/);
    expect(
      playback.legStatuses.some((status) => status.status === "rescued")
    ).toBe(true);
  });

  it("keeps Directo all-or-nothing leg death readable", () => {
    const playback = finalPlaybackForMode("directo");

    expect(playback.ticketResolution.status).toBe("lost");
    expect(playback.ticketResolution.payout).toBe(0);
    expect(
      playback.ticketResolution.payoutBreakdown.steps.find(
        (step) => step.kind === "hits"
      )?.detail
    ).toBe("UNA PATA TIRÓ TODO");
    expect(playback.summaryLines[0]).toBe("2/3 pegó");
  });
});

describe("run closure progression", () => {
  it("uses the five-date prototype tuning curve", () => {
    const run = createRun({
      seed: "curva-cierre",
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS
    });

    expect(run.maxFechas).toBe(5);
    expect(run.guita).toBe(RUN_TUNING.startingSaldo);
    expect(run.closure.targetGuita).toBe(165);
    expect(targetSaldoForFecha(5)).toBe(600);
  });

  it("keeps prototype economy config aligned with arcade pressure", () => {
    const objectives = Array.from(
      { length: RUN_TUNING.maxFechas },
      (_, index) => targetSaldoForFecha(index + 1)
    );

    expect(RUN_TUNING.startingSaldo).toBe(150);
    expect(RUN_TUNING.defaultStake).toBe(30);
    expect(defaultTicketsForFecha()).toBe(2);
    expect(objectives).toEqual([165, 185, 285, 425, 600]);
    expect(
      objectives.every(
        (value, index) => index === 0 || value > objectives[index - 1]
      )
    ).toBe(true);
    expect(closureDurationForFecha(1)).toBeGreaterThan(
      closureDurationForFecha(5)
    );
  });

  it("can complete a five-date run with forced favorable payouts", () => {
    let run = createRun({
      seed: "cinco-fechas-forzadas",
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS,
      now: 0
    });

    for (let fecha = 1; fecha <= RUN_TUNING.maxFechas; fecha += 1) {
      const ticket = buildTicket({
        id: `boleto-forzado-${fecha}`,
        stake: 30,
        markets: firstTwoMarkets(run)
      });
      const closed = submitTicket(run, ticket, fecha * 10);
      const requiredPayout =
        closed.closure.targetGuita - closed.guita + (fecha === 5 ? 50 : 20);
      const settled = settleActiveTicket(
        closed,
        Math.max(0, requiredPayout),
        fecha * 10 + 1
      );

      run = advanceFecha(settled, {
        teams: FICTIONAL_TEAMS,
        marketDefinitions: MARKET_DEFINITIONS,
        now: fecha * 10 + 2,
        matchdayModifier: selectMatchdayModifier(
          settled.seed,
          settled.fecha + 1
        )
      });
    }

    expect(run.phase).toBe("won");
    expect(run.fecha).toBe(5);
    expect(run.winReason).toContain("Sobreviviste");
    expect(JSON.parse(JSON.stringify(run))).toEqual(run);
  });

  it("does not fail from old timer timestamps when closing a boleto", () => {
    const run = createRun({
      seed: "cierre-tarde",
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS,
      now: 100
    });
    const firstMarket = run.currentMatchday.matches[0]?.markets[0];

    if (!firstMarket) {
      throw new Error("La fecha de prueba no genero mercados.");
    }

    const ticket = buildTicket({
      id: "boleto-tarde",
      stake: 10,
      markets: [firstMarket],
      createdAt: 110
    });
    const failedRun = submitTicket(run, ticket, run.closure.closesAt + 1);

    expect(run.closure.durationSeconds).toBe(60);
    expect(failedRun.phase).toBe("ticket_closed");
    expect(failedRun.ticketAttempts.remaining).toBe(1);
    expect(JSON.parse(JSON.stringify(failedRun))).toEqual(failedRun);
  });

  it("keeps closure expiration as a no-op because pressure comes from tickets", () => {
    const run = createRun({
      seed: "ventanilla-cerrada",
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS,
      now: 20,
      playerId: "player-timer"
    });
    const stillOpen = expireClosure(
      run,
      run.closure.closesAt - 1,
      "player-timer"
    );
    const expiredRun = expireClosure(run, run.closure.closesAt, "player-timer");

    expect(stillOpen.phase).toBe("ticket_open");
    expect(expiredRun.phase).toBe("ticket_open");
    expect(expiredRun.actionLog.at(-1)?.action.type).toBe("start_run");
    expect(JSON.parse(JSON.stringify(expiredRun))).toEqual(expiredRun);
  });

  it("spends limited ticket attempts and fails below objective when none remain", () => {
    const run = createRun({
      seed: "intentos-cierre",
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS,
      now: 0,
      startingGuita: 150
    });
    const firstMarket = run.currentMatchday.matches[0]?.markets[0];

    if (!firstMarket) {
      throw new Error("La fecha de prueba no genero mercados.");
    }

    const firstClosed = submitTicket(
      run,
      buildTicket({
        id: "boleto-1",
        stake: 30,
        markets: [firstMarket]
      }),
      1
    );
    const firstSettled = settleActiveTicket(firstClosed, 0, 2);
    const reopened = advanceFecha(firstSettled, {
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS,
      now: 3
    });

    expect(reopened.phase).toBe("ticket_open");
    expect(reopened.fecha).toBe(1);
    expect(reopened.ticketAttempts.remaining).toBe(1);

    const secondClosed = submitTicket(
      reopened,
      buildTicket({
        id: "boleto-2",
        stake: 30,
        markets: [firstMarket]
      }),
      4
    );
    const secondSettled = settleActiveTicket(secondClosed, 0, 5);
    const failed = advanceFecha(secondSettled, {
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS,
      now: 6
    });

    expect(failed.phase).toBe("failed");
    expect(failed.failureReason).toContain("No llegaste al cierre");
  });

  it("marks Fecha 3 as boss and Fecha 5 as final boss", () => {
    expect(selectMatchdayModifier("boss-test", 3).boss?.title).toBe(
      "FECHA JEFE"
    );
    expect(selectMatchdayModifier("boss-test", 5).boss?.title).toBe(
      "CIERRE FINAL"
    );
  });

  it("ships visible stamps for every special matchday modifier", () => {
    const requiredIds = new Set([
      "canchas-pesadas",
      "arbitros-tarjeteros",
      "noche-de-var",
      "clasico-chico",
      "visitantes-fuertes",
      "cierre-abierto",
      "fecha-mufa"
    ]);

    expect(new Set(MATCHDAY_MODIFIERS.map((modifier) => modifier.id))).toEqual(
      requiredIds
    );

    for (const modifier of MATCHDAY_MODIFIERS) {
      expect(modifier.icon).toBeTruthy();
      expect(modifier.stamp).toBeTruthy();
      expect(modifier.impactText).toBeTruthy();
    }
  });
});

describe("multiplayer-ready action log contracts", () => {
  it("keeps run state and player actions JSON-serializable", () => {
    const run = createRun({
      seed: "replay-seed",
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS,
      now: 5,
      startingGuita: 220,
      maxFechas: 2,
      playerId: "player-a"
    });
    const firstMarket = run.currentMatchday.matches[0]?.markets[0];

    if (!firstMarket) {
      throw new Error("La fecha de replay no genero mercados.");
    }

    const ticket = buildTicket({
      id: "boleto-replay-1",
      stake: 20,
      markets: [firstMarket],
      createdAt: 6
    });
    const closedRun = submitTicket(run, ticket, 8, [], "player-a");

    if (!closedRun.activeTicket) {
      throw new Error("El boleto de replay no quedo cerrado.");
    }

    const matchResults = resolveMatchday(closedRun.currentMatchday);
    const resolution = resolveTicket(closedRun.activeTicket, matchResults);
    const settledRun = settleActiveTicket(
      closedRun,
      resolution.payout,
      9,
      "player-a"
    );
    const replayEnvelope = createReplayEnvelope({
      seed: settledRun.seed,
      actionLog: settledRun.actionLog
    });

    expect(JSON.parse(JSON.stringify(settledRun))).toEqual(settledRun);
    expect(assertJsonSerializable(replayEnvelope)).toBe(replayEnvelope);
    expect(settledRun.actionLog.map((event) => event.action.type)).toEqual([
      "start_run",
      "close_ticket",
      "resolve_ticket"
    ]);
    expect(
      settledRun.actionLog.every((event) => event.playerId === "player-a")
    ).toBe(true);
  });

  it("can recreate deterministic match resolution from seed plus action log", () => {
    const run = createRun({
      seed: "same-seed-cubicle",
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS,
      now: 0,
      playerId: "player-a"
    });
    const replayEnvelope = createReplayEnvelope({
      seed: run.seed,
      actionLog: run.actionLog
    });
    const replayedRun = createRun({
      seed: replayEnvelope.seed,
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS,
      now: 0,
      actionLog: replayEnvelope.actionLog
    });

    expect(replayedRun.actionLog).toEqual(replayEnvelope.actionLog);
    expect(resolveMatchday(replayedRun.currentMatchday)).toEqual(
      resolveMatchday(run.currentMatchday)
    );
  });
});

describe("cabala effect contracts", () => {
  it("can add a boleto attempt from data-driven margin content", () => {
    const relojAtrasado = [cabalaById("reloj-atrasado")];

    expect(applyTicketAttemptBonus(2, relojAtrasado)).toBe(3);
  });

  it("ships at least 20 data-driven cabalas across required categories", () => {
    const requiredNames = [
      "Camisa Transpirada",
      "Radio AM",
      "VAR Bendito",
      "Ticket Manchado",
      "Santo del 90+6",
      "Árbitro Protagonista",
      "Clásico no se juega",
      "Bufanda del Ascenso",
      "El Primo que Sabe",
      "Cancha Pesada"
    ];
    const names = new Set(CABALA_DEFINITIONS.map((cabala) => cabala.name));
    const categories = new Set(
      CABALA_DEFINITIONS.map((cabala) => cabala.category)
    );

    expect(CABALA_DEFINITIONS.length).toBeGreaterThanOrEqual(20);

    for (const name of requiredNames) {
      expect(names.has(name)).toBe(true);
    }

    for (const category of CABALA_CATEGORIES) {
      expect(categories.has(category)).toBe(true);
    }
  });

  it("assigns valid build tags to every cabala", () => {
    const validTags = new Set(CABALA_BUILD_TAGS);

    for (const cabala of CABALA_DEFINITIONS) {
      expect(cabala.buildTags.length).toBeGreaterThan(0);
      expect(cabala.buildTags.every((tag) => validTags.has(tag))).toBe(true);
    }
  });

  it("can upgrade at least three cabalas with stronger effects", () => {
    const upgraded = applyCabalaUpgrades(
      [
        cabalaById("radio-am"),
        cabalaById("silbato-flojo"),
        cabalaById("moneda-pegada")
      ],
      ["radio-am", "silbato-flojo", "moneda-pegada"]
    );
    const radioTicket = closeTicket(
      buildTicket({
        id: "boleto-radio-mejorada",
        stake: 10,
        markets: [market("match-1", "home_win", 2)]
      }),
      10
    );
    const radio = upgraded.find((cabala) => cabala.id === "radio-am");
    const silbato = upgraded.find((cabala) => cabala.id === "silbato-flojo");
    const moneda = upgraded.find((cabala) => cabala.id === "moneda-pegada");

    if (!radio || !silbato || !moneda) {
      throw new Error("No se pudieron aplicar mejoras de cábala.");
    }

    expect(resolveTicket(radioTicket, [baseResult], [radio]).payout).toBe(23.6);
    expect(calculateCabalaStakeCost(50, [moneda])).toBe(41);
    expect(
      resolveTicket(
        closeTicket(
          buildTicket({
            id: "boleto-silbato-mejorado",
            stake: 10,
            markets: [market("match-1", "over_4_5_cards", 2)]
          }),
          10
        ),
        [{ ...baseResult, cards: 3 }],
        [silbato]
      ).status
    ).toBe("won");
  });

  it("generates three deterministic Casa offers", () => {
    const offers = generateCasaOffers({
      seed: "casa-test",
      fecha: 2,
      ownedCabalaIds: ["radio-am"],
      upgradedCabalaIds: [],
      count: 3
    });

    expect(offers).toHaveLength(3);
    expect(offers.every((offer) => offer.effects.length > 0)).toBe(true);
    expect(
      generateCasaOffers({
        seed: "casa-test",
        fecha: 2,
        ownedCabalaIds: ["radio-am"],
        upgradedCabalaIds: [],
        count: 3
      })
    ).toEqual(offers);
  });

  it("lets VAR Bendito chance-turn one failed result leg into a discounted win", () => {
    const ticket = closeTicket(
      buildTicket({
        id: "boleto-var",
        stake: 10,
        markets: [market("match-1", "away_win", 2)]
      }),
      10
    );
    const withoutCabala = resolveTicket(ticket, [baseResult]);
    const withCabala = resolveTicket(
      ticket,
      [baseResult],
      [cabalaById("var-bendito")]
    );

    expect(withoutCabala.status).toBe("lost");

    if (withCabala.status !== "won") {
      const winningResolution = findFirstWinningCabalaResolution({
        idPrefix: "boleto-var",
        markets: [market("match-1", "away_win", 2)],
        result: baseResult,
        cabalaId: "var-bendito"
      });

      expect(winningResolution.status).toBe("won");
      expect(winningResolution.payout).toBe(14);
      expect(winningResolution.cabalaNotes.join(" ")).toContain("VAR Bendito");
      return;
    }

    expect(withCabala.payout).toBe(14);
    expect(withCabala.cabalaNotes.join(" ")).toContain("VAR Bendito");
  });

  it("lets Ticket Manchado refund a ticket with one failed leg", () => {
    const ticket = closeTicket(
      buildTicket({
        id: "boleto-manchado",
        stake: 18,
        markets: [
          market("match-1", "away_win", 2),
          market("match-1", "over_4_5_cards", 1.6)
        ]
      }),
      10
    );
    const resolution = resolveTicket(
      ticket,
      [baseResult],
      [cabalaById("ticket-manchado")]
    );

    expect(resolution.status).toBe("lost");
    expect(resolution.payout).toBe(9.9);
    expect(resolution.explanation).toContain("rescató");
    expect(resolution.cabalaNotes.join(" ")).toContain("VOID");
  });

  it("shows Ticket Manchado protection as VOID in the Jugada Machine", () => {
    const matchday = generateMatchday({
      seed: "void-manchado",
      fecha: 1,
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS,
      matchesCount: 1
    });
    const match = matchday.matches[0];
    const away = match?.markets.find((market) => market.type === "away_win");
    const cards = match?.markets.find(
      (market) => market.type === "over_4_5_cards"
    );

    if (!match || !away || !cards) {
      throw new Error("No se pudo armar el test de VOID.");
    }

    const ticket = closeTicket(
      buildTicket({
        id: "boleto-manchado-void",
        stake: 18,
        markets: [away, cards]
      }),
      10
    );
    const resolution = resolveTicket(
      ticket,
      [
        {
          matchId: match.id,
          homeGoals: 1,
          awayGoals: 0,
          totalGoals: 1,
          cards: 5,
          winner: "home"
        }
      ],
      [cabalaById("ticket-manchado")]
    );
    let playback = createResolutionPlayback({
      matchday,
      teams: FICTIONAL_TEAMS,
      ticketResolution: resolution,
      balanceAfterStake: 120,
      closureTarget: targetSaldoForFecha(1)
    });

    for (let index = 0; index < 40; index += 1) {
      playback = advanceResolutionPlayback(playback).playback;
    }

    expect(
      playback.legStatuses.find((status) => status.legId === away.id)?.status
    ).toBe("void");
  });

  it("lets Santo del 90+6 chance-create a late-goal win", () => {
    const resolution = findFirstWinningCabalaResolution({
      idPrefix: "boleto-santo",
      markets: [market("match-1", "goal_after_80", 2)],
      result: baseResult,
      cabalaId: "santo-del-90-6"
    });

    expect(resolution.status).toBe("won");
    expect(resolution.adjustedMatchResults[0]?.lateGoalMinute).toBe(96);
  });

  it("lets Árbitro Protagonista push cards over the line", () => {
    const lowCardsResult: MatchResult = {
      ...baseResult,
      cards: 3
    };
    const ticket = closeTicket(
      buildTicket({
        id: "boleto-tarjetas",
        stake: 10,
        markets: [market("match-1", "over_4_5_cards", 2)]
      }),
      10
    );
    const resolution = resolveTicket(
      ticket,
      [lowCardsResult],
      [cabalaById("arbitro-protagonista")]
    );

    expect(resolution.status).toBe("won");
    expect(resolution.adjustedMatchResults[0]?.cards).toBe(5);
  });

  it("can also lose because Cancha Pesada removes a goal", () => {
    const threeGoalResult: MatchResult = {
      ...baseResult,
      homeGoals: 2,
      awayGoals: 1,
      totalGoals: 3,
      winner: "home"
    };
    const ticket = closeTicket(
      buildTicket({
        id: "boleto-cancha-pesada",
        stake: 10,
        markets: [market("match-1", "over_2_5_goals", 2)]
      }),
      10
    );

    expect(resolveTicket(ticket, [threeGoalResult]).status).toBe("won");

    const withCabala = resolveTicket(
      ticket,
      [threeGoalResult],
      [cabalaById("cancha-pesada")]
    );

    expect(withCabala.status).toBe("lost");
    expect(withCabala.adjustedMatchResults[0]?.totalGoals).toBe(2);
  });

  it("applies payout, stake, shop, and deterministic offer effects", () => {
    const ticket = closeTicket(
      buildTicket({
        id: "boleto-radio",
        stake: 10,
        markets: [market("match-1", "home_win", 2)]
      }),
      10
    );
    const radioResolution = resolveTicket(
      ticket,
      [baseResult],
      [cabalaById("radio-am")]
    );
    const primo = [cabalaById("el-primo-que-sabe")];
    const moneda = [cabalaById("moneda-pegada")];
    const offers = generateCabalaShopOffers({
      seed: "shop-test",
      fecha: 1,
      reroll: 0,
      allCabalas: CABALA_DEFINITIONS,
      count: 4
    });

    expect(radioResolution.payout).toBe(22);
    expect(calculateCabalaShopPrice(100, primo)).toBe(85);
    expect(calculateCabalaStakeCost(50, moneda)).toBe(45);
    expect(offers).toHaveLength(4);
    expect(
      generateCabalaShopOffers({
        seed: "shop-test",
        fecha: 1,
        reroll: 0,
        allCabalas: CABALA_DEFINITIONS,
        count: 4
      })
    ).toEqual(offers);
  });
});

const baseResult: MatchResult = {
  matchId: "match-1",
  homeGoals: 1,
  awayGoals: 0,
  totalGoals: 1,
  cards: 5,
  winner: "home"
};

function market(
  matchId: string,
  type: MarketOption["type"],
  decimalOdds: number
): MarketOption {
  return {
    id: `${matchId}:${type}`,
    matchId,
    type,
    label: labelForType(type),
    hint: "Mercado de prueba.",
    probability: 0.5,
    decimalOdds,
    riskLabel: "picado"
  };
}

function buildPlaybackForSeed(seed: string) {
  const matchday = generateMatchday({
    seed,
    fecha: 1,
    teams: FICTIONAL_TEAMS,
    marketDefinitions: MARKET_DEFINITIONS,
    matchesCount: 3
  });
  const first = matchday.matches[0]?.markets.find(
    (candidate) => candidate.type === "home_win"
  );
  const second = matchday.matches[1]?.markets.find(
    (candidate) => candidate.type === "over_4_5_cards"
  );

  if (!first || !second) {
    throw new Error("No se pudo armar el playback de prueba.");
  }

  const ticket = closeTicket(
    buildTicket({
      id: `boleto-${seed}`,
      mode: "sistema",
      stake: 30,
      markets: [first, second]
    }),
    1
  );
  const resolution = resolveTicket(ticket, resolveMatchday(matchday));

  return createResolutionPlayback({
    matchday,
    teams: FICTIONAL_TEAMS,
    ticketResolution: resolution,
    balanceAfterStake: 120,
    closureTarget: targetSaldoForFecha(1)
  });
}

function finalPlaybackForMode(mode: "sistema" | "seguro" | "directo") {
  const matchday = generateMatchday({
    seed: `modo-claridad-${mode}`,
    fecha: 1,
    teams: FICTIONAL_TEAMS,
    marketDefinitions: MARKET_DEFINITIONS,
    matchesCount: 1
  });
  const match = matchday.matches[0];
  const home = match?.markets.find(
    (candidate) => candidate.type === "home_win"
  );
  const cards = match?.markets.find(
    (candidate) => candidate.type === "over_4_5_cards"
  );
  const late = match?.markets.find(
    (candidate) => candidate.type === "goal_after_80"
  );

  if (!match || !home || !cards || !late) {
    throw new Error("No se pudo armar el playback de modo.");
  }

  const ticket = closeTicket(
    buildTicket({
      id: `boleto-modo-${mode}`,
      mode,
      stake: 30,
      markets: [home, cards, late]
    }),
    1
  );
  const resolution = resolveTicket(ticket, [
    {
      matchId: match.id,
      homeGoals: 1,
      awayGoals: 0,
      totalGoals: 1,
      cards: 5,
      winner: "home"
    }
  ]);
  let playback = createResolutionPlayback({
    matchday,
    teams: FICTIONAL_TEAMS,
    ticketResolution: resolution,
    balanceAfterStake: 120,
    closureTarget: targetSaldoForFecha(1)
  });

  while (playback.status !== "complete") {
    playback = advanceResolutionPlayback(playback).playback;
  }

  return playback;
}

function labelForType(type: MarketOption["type"]): string {
  return (
    MARKET_DEFINITIONS.find((definition) => definition.type === type)?.label ??
    type
  );
}

function cabalaById(id: string) {
  const cabala = CABALA_DEFINITIONS.find((definition) => definition.id === id);

  if (!cabala) {
    throw new Error(`No existe la cábala ${id}.`);
  }

  return cabala;
}

function firstTwoMarkets(
  run: ReturnType<typeof createRun>
): readonly MarketOption[] {
  const first = run.currentMatchday.matches[0]?.markets[0];
  const second = run.currentMatchday.matches[1]?.markets[0];

  if (!first || !second) {
    throw new Error("La fecha no generó dos mercados.");
  }

  return [first, second];
}

function countOfferMarkets(
  offers: readonly TicketOfferDefinition[],
  marketType: MarketOption["type"]
): number {
  return offers
    .flatMap((offer) => offer.markets)
    .filter((marketOption) => marketOption.type === marketType).length;
}

function basicDraftBotReachesShop(seed: string): boolean {
  let run = createRun({
    seed,
    teams: FICTIONAL_TEAMS,
    marketDefinitions: MARKET_DEFINITIONS,
    now: 0,
    startingGuita: RUN_TUNING.startingSaldo,
    maxFechas: RUN_TUNING.maxFechas,
    matchdayModifier: selectMatchdayModifier(seed, 1)
  });

  for (let attempt = 0; attempt < 2; attempt += 1) {
    if (run.phase !== "ticket_open") {
      return false;
    }

    const offers = rankOffersForBasicDraftBot(
      generateTicketOffers({
        matchday: run.currentMatchday,
        stake: RUN_TUNING.defaultStake
      }),
      run
    );
    const offer = offers[attempt] ?? offers[0];

    if (!offer) {
      throw new Error("No se generó boleto para el bot.");
    }

    const closed = submitTicket(
      run,
      buildTicket({
        id: `${seed}-offer-${attempt}`,
        mode: offer.mode,
        stake: RUN_TUNING.defaultStake,
        markets: offer.markets
      }),
      attempt * 10 + 1
    );

    if (!closed.activeTicket) {
      return false;
    }

    const resolution = resolveTicket(
      closed.activeTicket,
      resolveMatchday(closed.currentMatchday)
    );
    const settled = settleActiveTicket(
      closed,
      resolution.payout,
      attempt * 10 + 2
    );
    const advanced = advanceFecha(settled, {
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS,
      now: attempt * 10 + 3,
      matchdayModifier: selectMatchdayModifier(seed, settled.fecha + 1)
    });

    if (advanced.phase === "ticket_open" && advanced.fecha > 1) {
      return true;
    }

    if (advanced.phase === "failed") {
      return false;
    }

    run = advanced;
  }

  return false;
}

function rankOffersForBasicDraftBot(
  offers: readonly TicketOfferDefinition[],
  run: ReturnType<typeof createRun>
): readonly TicketOfferDefinition[] {
  return [...offers].sort(
    (left, right) =>
      estimateOfferReachChance(right, run) - estimateOfferReachChance(left, run)
  );
}

function estimateOfferReachChance(
  offer: TicketOfferDefinition,
  run: ReturnType<typeof createRun>
): number {
  const ticket = buildTicket({
    id: `${offer.id}:estimate`,
    mode: offer.mode,
    stake: RUN_TUNING.defaultStake,
    markets: offer.markets
  });
  const targetHits =
    calculateTicketPayoutTiers(ticket)
      .filter(
        (tier) =>
          run.guita - RUN_TUNING.defaultStake + tier.payout >=
          run.closure.targetGuita
      )
      .sort((left, right) => left.hitsRequired - right.hitsRequired)[0]
      ?.hitsRequired ?? offer.markets.length + 1;

  return chanceAtLeastHits(
    offer.markets.map((marketOption) => marketOption.probability),
    targetHits
  );
}

function chanceAtLeastHits(
  probabilities: readonly number[],
  targetHits: number
): number {
  const distribution = probabilities.reduce<number[]>(
    (current, probability) => {
      const next = Array.from({ length: current.length + 1 }, () => 0);

      current.forEach((chance, hits) => {
        next[hits] += chance * (1 - probability);
        next[hits + 1] += chance * probability;
      });

      return next;
    },
    [1]
  );

  return distribution
    .slice(targetHits)
    .reduce((total, chance) => total + chance, 0);
}

function findFirstWinningCabalaResolution(input: {
  readonly idPrefix: string;
  readonly markets: readonly MarketOption[];
  readonly result: MatchResult;
  readonly cabalaId: string;
}) {
  for (let index = 0; index < 80; index += 1) {
    const matchId = `${input.idPrefix}-match-${index}`;
    const markets = input.markets.map((inputMarket) => ({
      ...inputMarket,
      id: `${matchId}:${inputMarket.type}`,
      matchId
    }));
    const ticket = closeTicket(
      buildTicket({
        id: `${input.idPrefix}-${index}`,
        stake: 10,
        markets
      }),
      10
    );
    const resolution = resolveTicket(
      ticket,
      [{ ...input.result, matchId }],
      [cabalaById(input.cabalaId)]
    );

    if (resolution.status === "won") {
      return resolution;
    }
  }

  throw new Error(`La cábala ${input.cabalaId} no ganó en 50 intentos.`);
}
