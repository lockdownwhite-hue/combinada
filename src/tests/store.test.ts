import { beforeEach, describe, expect, it, vi } from "vitest";

import { coreBridge } from "../arcade/bridge/coreBridge";
import { BOT_STRATEGIES, runManySimulations } from "../game/sim/runMany";
import { useGameStore } from "../state/useGameStore";
import { getRecommendedMarkets } from "../ui/cabina/readability";

import type { RunState } from "../game/core/run";

describe("game store playable flow guards", () => {
  beforeEach(() => {
    vi.useRealTimers();
    useGameStore.getState().restart();
  });

  it("cannot close with zero or one leg", () => {
    useGameStore.getState().startRun("guard-zero-one");
    useGameStore.getState().closeSelectedTicket();

    expect(useGameStore.getState().run?.phase).toBe("ticket_open");
    expect(useGameStore.getState().lastError).toBe(
      "Elegí 2 patas antes de cerrar."
    );

    const [firstMarketId] = firstTwoDifferentMatchMarketIds();

    useGameStore.getState().toggleMarket(firstMarketId);
    useGameStore.getState().closeSelectedTicket();

    expect(useGameStore.getState().run?.phase).toBe("ticket_open");
    expect(useGameStore.getState().selectedMarketIds).toHaveLength(1);
    expect(useGameStore.getState().lastError).toBe(
      "Sumá una pata más antes de cerrar."
    );
  });

  it("cannot add contradictory same-match legs", () => {
    useGameStore.getState().startRun("guard-contradiction");
    const run = requireRun();
    const match = run.currentMatchday.matches[0];
    const home = match.markets.find((market) => market.type === "home_win");
    const draw = match.markets.find((market) => market.type === "draw");

    if (!home || !draw) {
      throw new Error("La fecha no generó mercados 1X2.");
    }

    useGameStore.getState().toggleMarket(home.id);
    useGameStore.getState().toggleMarket(draw.id);

    expect(useGameStore.getState().selectedMarketIds).toEqual([home.id]);
    expect(useGameStore.getState().lastError).toBe(
      "Eso se pisa con otra pata del mismo partido."
    );
  });

  it("serializes selected legs through ticket close and resets them after next date", () => {
    useGameStore.getState().startRun("guard-reset");

    for (const marketId of firstTwoDifferentMatchMarketIds()) {
      useGameStore.getState().toggleMarket(marketId);
    }

    const selectedBeforeClose = useGameStore.getState().selectedMarketIds;

    useGameStore.getState().closeSelectedTicket();

    const closedRun = requireRun();

    expect(useGameStore.getState().selectedMarketIds).toEqual([]);
    expect(closedRun.activeTicket?.legs.map((leg) => leg.marketId)).toEqual(
      selectedBeforeClose
    );
    expect(JSON.parse(JSON.stringify(closedRun.activeTicket))).toEqual(
      closedRun.activeTicket
    );

    useGameStore.getState().skipResolution();
    useGameStore.getState().payClosure();

    const nextState = useGameStore.getState();

    if (nextState.run?.phase === "ticket_open") {
      expect(nextState.selectedMarketIds).toEqual([]);
      expect(nextState.ticketResolution).toBeNull();
      expect(nextState.resolutionPlayback).toBeNull();
      expect(nextState.timerStartedAtMs).toBeNull();
    }
  });

  it("timer no longer advances or expires the matchday", () => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000);
    useGameStore.getState().startRun("guard-timer");
    useGameStore.setState({ timerStartedAtMs: 1_000 });
    vi.setSystemTime(6_000);
    useGameStore.getState().tickTimer();

    expect(useGameStore.getState().now).toBe(0);
    expect(useGameStore.getState().run?.phase).toBe("ticket_open");

    for (const marketId of firstTwoDifferentMatchMarketIds()) {
      useGameStore.getState().toggleMarket(marketId);
    }

    useGameStore.getState().closeSelectedTicket();
    const nowAfterClose = useGameStore.getState().now;

    vi.setSystemTime(30_000);
    useGameStore.getState().tickTimer();

    expect(useGameStore.getState().now).toBe(nowAfterClose);
    expect(useGameStore.getState().timerStartedAtMs).toBeNull();
  });

  it("spends one boleto attempt when closing a valid ticket", () => {
    useGameStore.getState().startRun("guard-attempts");
    expect(useGameStore.getState().run?.ticketAttempts).toEqual({
      remaining: 2,
      max: 2
    });

    for (const marketId of firstTwoDifferentMatchMarketIds()) {
      useGameStore.getState().toggleMarket(marketId);
    }

    useGameStore.getState().closeSelectedTicket();

    expect(useGameStore.getState().run?.ticketAttempts).toEqual({
      remaining: 1,
      max: 2
    });
  });

  it("defaults Fecha 1 to Sistema and exposes tiered boleto state", () => {
    useGameStore.getState().startRun("guard-ticket-mode");

    expect(useGameStore.getState().selectedTicketMode).toBe("sistema");
    expect(coreBridge.getSnapshot().ticket.mode).toBe("sistema");

    for (const marketId of firstTwoDifferentMatchMarketIds()) {
      useGameStore.getState().toggleMarket(marketId);
    }

    const snapshot = coreBridge.getSnapshot();

    expect(snapshot.ticket.modeLabel).toBe("SISTEMA");
    expect(snapshot.ticket.tiers.length).toBeGreaterThan(1);
    expect(
      snapshot.ticket.tiers.some((tier) => tier.label.includes("2/2"))
    ).toBe(true);
  });

  it("can switch to Directo but blocks Seguro until an insurance cabala exists", () => {
    useGameStore.getState().startRun("guard-ticket-mode-switch");

    useGameStore.getState().setTicketMode("directo");

    expect(useGameStore.getState().selectedTicketMode).toBe("directo");
    expect(coreBridge.getSnapshot().ticket.modeOptions).toContainEqual(
      expect.objectContaining({
        mode: "seguro",
        enabled: false
      })
    );

    useGameStore.getState().setTicketMode("seguro");

    expect(useGameStore.getState().selectedTicketMode).toBe("directo");
    expect(useGameStore.getState().lastError).toBe("Seguro pide una cábala.");

    useGameStore.getState().buyCabala("ticket-manchado");
    useGameStore.getState().setTicketMode("seguro");

    expect(useGameStore.getState().selectedTicketMode).toBe("seguro");
    expect(coreBridge.getSnapshot().ticket.modeOptions).toContainEqual(
      expect.objectContaining({
        mode: "seguro",
        enabled: true,
        selected: true
      })
    );
  });

  it("skip resolution does not double pay", () => {
    useGameStore.getState().startRun("guard-skip");

    for (const marketId of firstTwoDifferentMatchMarketIds()) {
      useGameStore.getState().toggleMarket(marketId);
    }

    useGameStore.getState().closeSelectedTicket();
    useGameStore.getState().skipResolution();

    const afterFirstSkip = useGameStore.getState();
    const balanceAfterFirstSkip = afterFirstSkip.run?.guita;
    const historyLengthAfterFirstSkip = afterFirstSkip.run?.history.length;

    useGameStore.getState().skipResolution();

    expect(useGameStore.getState().run?.guita).toBe(balanceAfterFirstSkip);
    expect(useGameStore.getState().run?.history.length).toBe(
      historyLengthAfterFirstSkip
    );
  });

  it("skip and accelerated resolution reach the same payout", () => {
    const skipped = resolveWithMode("skip");
    const accelerated = resolveWithMode("accelerate");

    expect(accelerated.payout).toBe(skipped.payout);
    expect(accelerated.balance).toBe(skipped.balance);
  });

  it("auto-equips the first bought cabala and updates slot build display", () => {
    useGameStore.getState().startRun("guard-cabala-buy");
    useGameStore.getState().buyCabala("radio-am");

    const state = useGameStore.getState();
    const snapshot = coreBridge.getSnapshot();

    expect(state.ownedCabalaIds).toContain("radio-am");
    expect(state.equippedCabalaIds).toContain("radio-am");
    expect(snapshot.cabalaSlots[0]?.cabala?.id).toBe("radio-am");
    expect(snapshot.cabalaSlots[0]?.shortTag).toBe("MUFA");
    expect(snapshot.buildIdentity.label).toBe("RUMBO: MUFA");
  });

  it("updates build meter and slot charges as cabalas define a strategy", () => {
    useGameStore.getState().startRun("guard-cabala-build-meter");
    useGameStore.getState().buyCabala("silbato-flojo");
    useGameStore.getState().buyCabala("arbitro-protagonista");

    const snapshot = coreBridge.getSnapshot();

    expect(snapshot.buildIdentity.label).toBe("BUILD TARJETAS I");
    expect(snapshot.buildIdentity.strength).toBe(2);
    expect(snapshot.cabalaSlots[0]?.charges).toBe("∞");
    expect(snapshot.cabalaSlots[1]?.shortTag).toBe("TARJ");
  });

  it("shows limited charges for protection and override cabalas", () => {
    useGameStore.getState().startRun("guard-cabala-charges");
    useGameStore.getState().buyCabala("ticket-manchado");
    useGameStore.getState().buyCabala("var-bendito");

    const snapshot = coreBridge.getSnapshot();

    expect(snapshot.cabalaSlots[0]?.charges).toBe("1");
    expect(snapshot.cabalaSlots[1]?.charges).toBe("1");
  });

  it("upgrades a cabala and exposes the stronger label/effect", () => {
    useGameStore.getState().startRun("guard-cabala-upgrade");
    useGameStore.getState().buyCabala("radio-am");
    useGameStore.getState().upgradeCabala("radio-am");

    const state = useGameStore.getState();
    const snapshot = coreBridge.getSnapshot();

    expect(state.upgradedCabalaIds).toContain("radio-am");
    expect(snapshot.cabalaSlots[0]?.cabala?.name).toBe("Radio AM+");
    expect(snapshot.cabalaSlots[0]?.upgraded).toBe(true);
    expect(snapshot.cabalaSlots[0]?.effect).toContain("x1.18");
  });

  it("can burn a cabala without breaking run state", () => {
    useGameStore.getState().startRun("guard-cabala-burn");
    useGameStore.getState().buyCabala("radio-am");

    const balanceBeforeBurn = requireRun().guita;

    useGameStore.getState().burnCabala("radio-am");

    const state = useGameStore.getState();
    const run = requireRun();

    expect(state.ownedCabalaIds).not.toContain("radio-am");
    expect(state.equippedCabalaIds).not.toContain("radio-am");
    expect(run.phase).toBe("ticket_open");
    expect(run.guita).toBeGreaterThan(balanceBeforeBurn);
    expect(JSON.parse(JSON.stringify(run))).toEqual(run);
  });

  it("surviving a boss date adds a rare shop reward", () => {
    const snapshot = coreBridge.jumpToFecha(3);
    const run = snapshot.run;

    if (!run) {
      throw new Error("No se pudo saltar a Fecha Jefe.");
    }

    useGameStore.setState({
      run: {
        ...run,
        phase: "resolved",
        guita: run.closure.targetGuita + 20
      }
    });
    useGameStore.getState().payClosure();

    const afterBoss = coreBridge.getSnapshot();

    expect(afterBoss.run?.fecha).toBe(4);
    expect(afterBoss.shopCards.some((card) => card.bossReward)).toBe(true);
    expect(
      afterBoss.shopCards.some((card) => card.cabala.rarity !== "comun")
    ).toBe(true);
  });

  it("surfaces cabala activation notes through the arcade bridge", () => {
    useGameStore.getState().startRun("cierre");
    useGameStore.getState().buyCabala("radio-am");

    for (const marketId of firstWinningRecommendedPair()) {
      useGameStore.getState().toggleMarket(marketId);
    }

    useGameStore.getState().closeSelectedTicket();
    useGameStore.getState().resolveCurrentTicket();
    useGameStore.getState().skipResolution();

    const snapshot = coreBridge.getSnapshot();

    expect(snapshot.ticketResolution?.status).toBe("won");
    expect(snapshot.cabalaActivation?.cabalaId).toBe("radio-am");
    expect(snapshot.cabalaActivation?.text).toContain("Radio AM");
  });

  it("moves objective success through shop, Casa offer, and the next date once", () => {
    useGameStore.getState().startRun("guard-between-dates");

    for (const marketId of firstWinningRecommendedPair()) {
      useGameStore.getState().toggleMarket(marketId);
    }

    useGameStore.getState().closeSelectedTicket();
    useGameStore.getState().skipResolution();

    const resolved = requireRun();

    useGameStore.setState({
      run: {
        ...resolved,
        guita: resolved.closure.targetGuita + 25
      }
    });
    useGameStore.getState().payClosure();

    const afterAdvance = useGameStore.getState();

    expect(afterAdvance.run?.fecha).toBe(2);
    expect(afterAdvance.selectedMarketIds).toEqual([]);
    expect(afterAdvance.pendingCasaOffers).toHaveLength(3);
    expect(afterAdvance.shopOfferIds).toHaveLength(3);

    const offerId = afterAdvance.pendingCasaOffers[0]?.id;

    if (!offerId) {
      throw new Error("La Casa no generó oferta.");
    }

    useGameStore.getState().chooseCasaOffer(offerId);

    const afterOffer = useGameStore.getState();

    expect(afterOffer.run?.fecha).toBe(2);
    expect(afterOffer.pendingCasaOffers).toHaveLength(0);
    expect(afterOffer.activeSurface).toBe("terminal");
  });

  it("lets most random beginner sim runs survive Fecha 1 with Sistema", () => {
    const summary = runManySimulations({
      runs: 70,
      seed: "sistema-basic-smoke",
      strategies: ["beginner_random"]
    });

    expect(summary.fecha1DeathRate).toBeLessThan(0.5);
  });

  it("keeps sim bots aligned with Boleto Draft ticket modes", () => {
    const summary = runManySimulations({
      runs: BOT_STRATEGIES.length * 8,
      seed: "draft-bot-profiles",
      strategies: BOT_STRATEGIES
    });

    expect(summary.config.strategies).toEqual(BOT_STRATEGIES);
    expect(summary.strategies.map((strategy) => strategy.strategy)).toEqual(
      BOT_STRATEGIES
    );
    expect(summary.ticketModeStats.map((stat) => stat.mode)).toEqual([
      "sistema",
      "directo",
      "seguro"
    ]);
    expect(summary.ticketModeStats.every((stat) => stat.tickets > 0)).toBe(
      true
    );
  });

  it("exposes a serializable run recap with failure reason", () => {
    useGameStore.getState().startRun("guard-recap");

    const run = requireRun();

    useGameStore.setState({
      run: {
        ...run,
        phase: "failed",
        failureReason: "No llegaste al cierre: te faltaron 12.",
        guita: run.closure.targetGuita - 12
      }
    });

    const recap = coreBridge.getSnapshot().runRecap;

    expect(recap?.fechaReached).toBe(1);
    expect(recap?.missing).toBe(12);
    expect(recap?.reason).toContain("No llegaste");

    const serialized = JSON.parse(recap?.serializedRun ?? "{}") as {
      readonly phase?: string;
    };

    expect(serialized.phase).toBe("failed");
  });
});

function requireRun(): RunState {
  const run = useGameStore.getState().run;

  if (!run) {
    throw new Error("La corrida no está iniciada.");
  }

  return run;
}

function firstTwoDifferentMatchMarketIds(): readonly [string, string] {
  const run = requireRun();
  const first = run.currentMatchday.matches[0]?.markets[0]?.id;
  const second = run.currentMatchday.matches[1]?.markets[0]?.id;

  if (!first || !second) {
    throw new Error("La fecha no generó dos mercados en partidos distintos.");
  }

  return [first, second];
}

function firstWinningRecommendedPair(): readonly [string, string] {
  const run = requireRun();
  const firstMatch = run.currentMatchday.matches[0];
  const secondMatch = run.currentMatchday.matches[1];
  const firstMarket = firstMatch
    ? getRecommendedMarkets(firstMatch).slice(0, 3)[1]
    : undefined;
  const secondMarket = secondMatch
    ? getRecommendedMarkets(secondMatch).slice(0, 3)[2]
    : undefined;

  if (!firstMarket || !secondMarket) {
    throw new Error("La fecha no generó la ruta recomendada de prueba.");
  }

  return [firstMarket.id, secondMarket.id];
}

function resolveWithMode(mode: "skip" | "accelerate"): {
  readonly payout: number | undefined;
  readonly balance: number | undefined;
} {
  useGameStore.getState().restart();
  useGameStore.getState().startRun("guard-resolution-mode");

  for (const marketId of firstTwoDifferentMatchMarketIds()) {
    useGameStore.getState().toggleMarket(marketId);
  }

  useGameStore.getState().closeSelectedTicket();

  if (mode === "skip") {
    useGameStore.getState().skipResolution();
  } else {
    useGameStore.getState().accelerateResolution();

    for (let index = 0; index < 80; index += 1) {
      if (useGameStore.getState().resolutionPlayback?.status === "complete") {
        break;
      }

      useGameStore.getState().advanceResolution();
    }
  }

  return {
    payout: useGameStore.getState().ticketResolution?.payout,
    balance: useGameStore.getState().run?.guita
  };
}
