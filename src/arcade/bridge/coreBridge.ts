import { calculateComboResult } from "../../game/content/comboTuning";
import {
  getCabalaUpgradeInfo,
  isCabalaUpgradeable
} from "../../game/content/cabalaUpgrades";
import { FICTIONAL_TEAMS } from "../../game/content/teams";
import type { CasaOfferDefinition } from "../../game/content/casaOffers";
import { MARKET_DEFINITIONS } from "../../game/content/markets";
import { selectMatchdayModifier } from "../../game/content/matchdayModifiers";
import {
  RUN_TUNING,
  devStartingSaldoForFecha,
  targetSaldoForFecha
} from "../../game/content/runTuning";
import { generateMatchday } from "../../game/core/matches";
import type { Match } from "../../game/core/matches";
import type { MarketOption, MarketType } from "../../game/core/markets";
import { calculatePayout, combinedOdds } from "../../game/core/odds";
import {
  calculateCabalaBurnValue,
  calculateCabalaPayout,
  calculateCabalaRerollCost,
  calculateCabalaStakeCost,
  calculateCabalaShopPrice,
  calculateCabalaUpgradeCost,
  describeCabalaEffects
} from "../../game/core/relics";
import type { CabalaBuildTag, CabalaDefinition } from "../../game/core/relics";
import {
  appendRunAction,
  createClosure,
  createRun,
  createTicketAttempts
} from "../../game/core/run";
import type { RunPhase, RunState } from "../../game/core/run";
import { getTeamByIdOrThrow } from "../../game/core/teams";
import type { TeamArchetype } from "../../game/core/teams";
import { buildTicket, closeTicket } from "../../game/core/tickets";
import type { Ticket } from "../../game/core/tickets";
import { generateTicketOffers } from "../../game/core/ticketOffers";
import type {
  TicketOfferDefinition,
  TicketOfferKind,
  TicketOfferRisk
} from "../../game/core/ticketOffers";
import {
  calculateTicketPayoutTiers,
  defaultTicketModeForFecha,
  modeLabel
} from "../../game/core/ticketModes";
import type { TicketMode, TicketPayoutTier } from "../../game/core/ticketModes";
import {
  getCabalasByIds,
  getEffectiveCabalasByIds,
  getSelectedMarkets,
  useGameStore
} from "../../state/useGameStore";
import {
  buildMarketReason,
  buildMatchReading,
  getMarketRisk,
  getRecommendedMarkets
} from "../../ui/cabina/readability";
import type { MarketRisk, MarketRiskLevel } from "../../ui/cabina/readability";
import type {
  ResolutionBeat,
  ResolutionPlaybackState,
  TicketLegProgressView,
  TicketLegStatus
} from "../../ui/resolution/resolutionSequence";
import { arcadeEvents } from "./eventBus";

import type {
  PayoutBreakdown,
  TicketResolution
} from "../../game/core/resolve";
import {
  buildCabalaIdentity,
  cabalaBuildColor,
  cabalaMarketHint,
  cabalaOneLineEffect,
  cabalaRarityColor,
  cabalaShortTag
} from "../ui/cabalaPresentation";
import type { CabalaBuildIdentityView } from "../ui/cabalaPresentation";
import { RISK_COLORS } from "../ui/theme";

export interface ArcadeMarketView {
  readonly market: MarketOption;
  readonly risk: MarketRisk;
  readonly selected: boolean;
  readonly reason: string;
}

export interface ArcadeMatchView {
  readonly match: Match;
  readonly homeName: string;
  readonly awayName: string;
  readonly homeShort: string;
  readonly awayShort: string;
  readonly homePrimaryColor: string;
  readonly homeSecondaryColor: string;
  readonly awayPrimaryColor: string;
  readonly awaySecondaryColor: string;
  readonly homeArchetypeIcon: string;
  readonly awayArchetypeIcon: string;
  readonly isRivalry: boolean;
  readonly tags: readonly string[];
  readonly markets: readonly ArcadeMarketView[];
}

export interface ArcadeLegView {
  readonly id: string;
  readonly label: string;
  readonly marketType: MarketType;
  readonly odds: number;
  readonly status: TicketLegStatus;
  readonly progress?: TicketLegProgressView;
}

export interface ArcadeTicketView {
  readonly legs: readonly ArcadeLegView[];
  readonly mode: TicketMode;
  readonly modeLabel: string;
  readonly modeOptions: readonly ArcadeTicketModeOption[];
  readonly tiers: readonly ArcadeTicketTierView[];
  readonly totalOdds: number;
  readonly stake: number;
  readonly stakeCost: number;
  readonly payout: number;
  readonly balanceIfWon: number;
  readonly balanceIfLost: number;
  readonly target: number;
  readonly missingNow: number;
  readonly missingIfWon: number;
  readonly minimumLegs: number;
  readonly reachesTarget: boolean;
  readonly canClose: boolean;
  readonly payoutBreakdown: PayoutBreakdown | null;
}

export interface ArcadeTicketModeOption {
  readonly mode: TicketMode;
  readonly label: string;
  readonly selected: boolean;
  readonly enabled: boolean;
  readonly hint: string;
}

export interface ArcadeTicketTierView {
  readonly hitsRequired: number;
  readonly label: string;
  readonly payout: number;
  readonly balance: number;
  readonly reachesTarget: boolean;
  readonly kind: TicketPayoutTier["kind"];
}

export interface ArcadeTicketOfferView {
  readonly id: string;
  readonly kind: TicketOfferKind;
  readonly title: string;
  readonly mode: TicketMode;
  readonly modeLabel: string;
  readonly risk: TicketOfferRisk;
  readonly riskLabel: string;
  readonly flavor: string;
  readonly resultLabels: readonly string[];
  readonly selected: boolean;
  readonly legs: readonly ArcadeLegView[];
  readonly legCount: number;
  readonly tiers: readonly ArcadeTicketTierView[];
  readonly totalOdds: number;
  readonly stakeCost: number;
  readonly topPayout: number;
  readonly balanceTop: number;
  readonly reachesTarget: boolean;
  readonly influencedByTags: readonly string[];
  readonly influenceLabels: readonly string[];
}

export interface ArcadeAttemptView {
  readonly remaining: number;
  readonly max: number;
}

export interface ArcadeShopCard {
  readonly cabala: CabalaDefinition;
  readonly owned: boolean;
  readonly equipped: boolean;
  readonly upgraded: boolean;
  readonly basePrice: number;
  readonly price: number;
  readonly effect: string;
  readonly shortTag: string;
  readonly tagColor: number;
  readonly rarityColor: number;
  readonly marketHint: string;
  readonly discounted: boolean;
  readonly upgradeable: boolean;
  readonly bossReward: boolean;
}

export interface ArcadeCabalaSlotView {
  readonly index: number;
  readonly cabala: CabalaDefinition | null;
  readonly effect: string;
  readonly shortTag: string;
  readonly tag: CabalaBuildTag | null;
  readonly buildColor: number;
  readonly rarityColor: number;
  readonly upgraded: boolean;
  readonly charges: string;
  readonly upgradeCost: number | null;
  readonly canUpgrade: boolean;
  readonly burnValue: number | null;
}

export interface ArcadeCabalaActivationView {
  readonly cabalaId: string | null;
  readonly text: string;
}

export interface ArcadeRunRecap {
  readonly won: boolean;
  readonly fechaReached: number;
  readonly finalSaldo: number;
  readonly objective: number;
  readonly missing: number;
  readonly reason: string;
  readonly failedLegLabel: string | null;
  readonly strongestBuild: string;
  readonly bestPayout: number;
  readonly seed: string;
  readonly serializedRun: string;
}

export interface ArcadeSnapshot {
  readonly run: RunState | null;
  readonly phase: RunPhase | "start";
  readonly matches: readonly ArcadeMatchView[];
  readonly ticketOffers: readonly ArcadeTicketOfferView[];
  readonly selectedTicketOfferId: string | null;
  readonly selectedCount: number;
  readonly selectedMarketIds: readonly string[];
  readonly ticket: ArcadeTicketView;
  readonly attempts: ArcadeAttemptView;
  readonly activeCabalas: readonly CabalaDefinition[];
  readonly cabalaSlots: readonly ArcadeCabalaSlotView[];
  readonly buildIdentity: CabalaBuildIdentityView;
  readonly shopCards: readonly ArcadeShopCard[];
  readonly shopRerollCost: number;
  readonly offers: readonly CasaOfferDefinition[];
  readonly resolution: ResolutionPlaybackState | null;
  readonly ticketResolution: TicketResolution | null;
  readonly cabalaActivation: ArcadeCabalaActivationView | null;
  readonly runRecap: ArcadeRunRecap | null;
  readonly lastError: string | null;
  readonly secondsLeft: number;
}

interface ArcadeDebugState {
  readonly scene: string;
  readonly phase: string;
  readonly seed: string | null;
  readonly fecha: number | null;
  readonly selectedCount: number;
  readonly canClose: boolean;
  readonly attemptsRemaining: number;
  readonly saldo: number | null;
  readonly objective: number | null;
  readonly missing: number | null;
  readonly modifierId: string | null;
  readonly modifierStamp: string | null;
  readonly hasRivalry: boolean;
  readonly activeCabalaCount: number;
  readonly buildLabel: string;
  readonly buildStrength: number;
  readonly cabalaActivationText: string | null;
  readonly cabalaChargeLabels: readonly string[];
  readonly resultReady: boolean;
  readonly pendingOffers: number;
  readonly shopCards: number;
  readonly lastEvent: string | null;
  readonly lastError: string | null;
  readonly runRecapReason: string | null;
  readonly ticketMode: TicketMode | null;
  readonly ticketTierCount: number;
  readonly ticketOfferCount: number;
  readonly selectedTicketOfferId: string | null;
  readonly ticketOfferInfluenceLabels: readonly string[];
  readonly manualMarketGridVisible: boolean;
  readonly currentEventTitle: string | null;
  readonly legProgressCount: number;
  readonly resolutionModeLine: string | null;
  readonly resolutionHitCounter: string | null;
  readonly resolutionProtectionLine: string | null;
  readonly rescuedLegCount: number;
  readonly finalRecapLineCount: number;
  readonly payoutTone: string | null;
  readonly payoutCascadeLabels: readonly string[];
  readonly cabalaModifierShown: boolean;
  readonly payoutStepCount: number;
  readonly finalPayout: number | null;
}

declare global {
  interface Window {
    __COMBINADA_ARCADE_STATE?: ArcadeDebugState;
    __COMBINADA_ARCADE_DEV?: {
      jumpToFecha: (fecha: number) => void;
      jumpToRivalry: () => void;
      grantCabala: (cabalaId: string) => void;
      forceConflictAttempt: () => void;
      forceRunWon: () => void;
    };
  }
}

const DEFAULT_SEED = "cierre";
const MIN_TICKET_LEGS = 2;
const LAST_SEED_STORAGE_KEY = "combinada.lastSeed";

class CoreBridge {
  getSnapshot(): ArcadeSnapshot {
    const state = useGameStore.getState();
    const run = state.run;
    const selectedMarkets = getSelectedMarkets(run, state.selectedMarketIds);
    const activeCabalas = getEffectiveCabalasByIds(
      state.equippedCabalaIds,
      state.upgradedCabalaIds
    );
    const ticket = buildTicketView({
      activeCabalas,
      run,
      selectedMarkets,
      selectedTicketMode: state.selectedTicketMode,
      stake: state.stake,
      ticketResolution: state.ticketResolution,
      resolution: state.resolutionPlayback
    });
    const ticketOffers = buildTicketOfferViews({
      run,
      activeCabalas,
      selectedMarketIds: state.selectedMarketIds,
      stake: state.stake
    });

    return {
      run,
      phase: run?.phase ?? "start",
      matches: buildMatchViews(run, state.selectedMarketIds),
      ticketOffers,
      selectedTicketOfferId: selectedTicketOfferId(
        ticketOffers,
        state.selectedMarketIds,
        state.selectedTicketMode
      ),
      selectedCount: state.selectedMarketIds.length,
      selectedMarketIds: state.selectedMarketIds,
      ticket,
      attempts: run?.ticketAttempts ?? { remaining: 0, max: 0 },
      activeCabalas,
      cabalaSlots: buildCabalaSlots(activeCabalas),
      buildIdentity: buildCabalaIdentity(activeCabalas),
      shopCards: buildShopCards(activeCabalas),
      shopRerollCost: buildShopRerollCost(activeCabalas),
      offers: state.pendingCasaOffers,
      resolution: state.resolutionPlayback,
      ticketResolution: state.ticketResolution,
      cabalaActivation: buildCabalaActivation(
        state.resolutionPlayback,
        activeCabalas
      ),
      runRecap: buildRunRecap({
        run,
        ticketResolution: state.ticketResolution,
        buildIdentity: buildCabalaIdentity(activeCabalas)
      }),
      lastError: state.lastError,
      secondsLeft: 0
    };
  }

  startRun(seed = DEFAULT_SEED): ArcadeSnapshot {
    const state = useGameStore.getState();
    const chosenSeed = normalizeSeed(seed);

    state.restart();
    useGameStore.getState().startRun(chosenSeed);
    writeLastSeed(chosenSeed);
    arcadeEvents.emit("state");
    this.syncDebug("matchday");

    return this.getSnapshot();
  }

  restart(): void {
    useGameStore.getState().restart();
    arcadeEvents.emit("state");
    this.syncDebug("start");
  }

  tickTimer(sceneName: string): ArcadeSnapshot {
    useGameStore.getState().tickTimer();
    this.syncDebug(sceneName);

    return this.getSnapshot();
  }

  jumpToFecha(fecha: number): ArcadeSnapshot {
    const modifier = selectMatchdayModifier(DEFAULT_SEED, fecha);
    const baseRun = createRun({
      seed: DEFAULT_SEED,
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS,
      now: 0,
      startingGuita: devStartingSaldoForFecha(fecha),
      maxFechas: RUN_TUNING.maxFechas,
      matchdayModifier: selectMatchdayModifier(DEFAULT_SEED, 1)
    });
    const run: RunState = {
      ...baseRun,
      fecha,
      maxFechas: RUN_TUNING.maxFechas,
      guita: devStartingSaldoForFecha(fecha),
      closure: createClosure(fecha, 0),
      ticketAttempts: createTicketAttempts(modifier),
      currentMatchday: generateMatchday({
        seed: DEFAULT_SEED,
        fecha,
        teams: FICTIONAL_TEAMS,
        marketDefinitions: MARKET_DEFINITIONS,
        modifier
      }),
      events: [
        ...baseRun.events,
        {
          at: 0,
          type: "dev_fecha",
          message: modifier.boss
            ? `${modifier.boss.title}: ${modifier.boss.rule}`
            : `Fecha ${fecha}.`
        }
      ]
    };

    useGameStore.setState({
      run,
      now: 0,
      selectedMarketIds: [],
      selectedTicketMode: defaultTicketModeForFecha(fecha),
      matchResults: [],
      ticketResolution: null,
      resolutionPlayback: null,
      pendingCasaOffers: [],
      timerStartedAtMs: null,
      lastError: null
    });
    arcadeEvents.emit("state");
    this.syncDebug("matchday");

    return this.getSnapshot();
  }

  jumpToRivalry(): ArcadeSnapshot {
    const fecha = 1;
    let seed = DEFAULT_SEED;
    let matchday = generateMatchday({
      seed,
      fecha,
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS,
      matchesCount: 3,
      modifier: selectMatchdayModifier(seed, fecha)
    });

    for (let index = 0; index < 120; index += 1) {
      const candidateSeed = `liga-rivalidad-${index}`;
      const candidate = generateMatchday({
        seed: candidateSeed,
        fecha,
        teams: FICTIONAL_TEAMS,
        marketDefinitions: MARKET_DEFINITIONS,
        matchesCount: 3,
        modifier: selectMatchdayModifier(candidateSeed, fecha)
      });

      if (candidate.matches.some((match) => match.isRivalry)) {
        seed = candidateSeed;
        matchday = candidate;
        break;
      }
    }

    const baseRun = createRun({
      seed,
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS,
      now: 0,
      startingGuita: RUN_TUNING.startingSaldo,
      maxFechas: RUN_TUNING.maxFechas,
      matchdayModifier: matchday.modifier
    });
    const run: RunState = {
      ...baseRun,
      currentMatchday: matchday,
      events: [
        ...baseRun.events,
        {
          at: 0,
          type: "dev_rivalry",
          message: "Rivalidad cargada para captura."
        }
      ]
    };

    useGameStore.setState({
      run,
      now: 0,
      selectedMarketIds: [],
      selectedTicketMode: defaultTicketModeForFecha(fecha),
      matchResults: [],
      ticketResolution: null,
      resolutionPlayback: null,
      pendingCasaOffers: [],
      timerStartedAtMs: null,
      lastError: null
    });
    arcadeEvents.emit("state");
    this.syncDebug("matchday");

    return this.getSnapshot();
  }

  forceRunWon(): ArcadeSnapshot {
    const fecha = RUN_TUNING.maxFechas;
    const modifier = selectMatchdayModifier(DEFAULT_SEED, fecha);
    const target = targetSaldoForFecha(fecha);
    const currentMatchday = generateMatchday({
      seed: DEFAULT_SEED,
      fecha,
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS,
      modifier
    });
    const devBestTicket = buildDevBestTicket(currentMatchday.matches);
    const baseRun = createRun({
      seed: DEFAULT_SEED,
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS,
      now: 0,
      startingGuita: target + 120,
      maxFechas: RUN_TUNING.maxFechas,
      matchdayModifier: selectMatchdayModifier(DEFAULT_SEED, 1)
    });
    const run: RunState = {
      ...baseRun,
      fecha,
      maxFechas: RUN_TUNING.maxFechas,
      phase: "won",
      guita: target + 120,
      closure: createClosure(fecha, 0),
      ticketAttempts: createTicketAttempts(modifier),
      currentMatchday,
      history: devBestTicket ? [devBestTicket] : baseRun.history,
      winReason: "La Casa afloja.",
      events: [
        ...baseRun.events,
        {
          at: 0,
          type: "dev_run_won",
          message: "La Casa afloja para captura."
        }
      ]
    };

    useGameStore.setState({
      run,
      now: 0,
      selectedMarketIds: [],
      selectedTicketMode: defaultTicketModeForFecha(fecha),
      matchResults: [],
      ticketResolution: null,
      resolutionPlayback: null,
      pendingCasaOffers: [],
      timerStartedAtMs: null,
      lastError: null
    });
    arcadeEvents.emit("state");
    this.syncDebug("matchday");

    return this.getSnapshot();
  }

  toggleMarket(marketId: string): ArcadeSnapshot {
    const before = useGameStore.getState().selectedMarketIds.length;
    useGameStore.getState().toggleMarket(marketId);
    const after = useGameStore.getState().selectedMarketIds.length;

    if (after > before) {
      arcadeEvents.emit("clickMarket");
    } else if (after < before) {
      arcadeEvents.emit("deselectMarket");
    } else {
      arcadeEvents.emit("invalidAction");
    }

    arcadeEvents.emit("state");
    this.syncDebug("matchday");

    return this.getSnapshot();
  }

  chooseTicketOffer(offerId: string): ArcadeSnapshot {
    const state = useGameStore.getState();
    const run = state.run;

    if (!run || run.phase !== "ticket_open") {
      return this.getSnapshot();
    }

    const activeCabalas = getEffectiveCabalasByIds(
      state.equippedCabalaIds,
      state.upgradedCabalaIds
    );
    const offer = generateTicketOffers({
      matchday: run.currentMatchday,
      cabalas: activeCabalas,
      stake: state.stake
    }).find((candidate) => candidate.id === offerId);

    if (!offer) {
      useGameStore.setState({ lastError: "La Casa retiró ese boleto." });
      arcadeEvents.emit("invalidAction");
      arcadeEvents.emit("state");
      this.syncDebug("matchday");

      return this.getSnapshot();
    }

    useGameStore.setState({
      selectedMarketIds: offer.markets.map((market) => market.id),
      selectedTicketMode: offer.mode,
      run: appendRunAction(
        run,
        {
          type: "choose_ticket_offer",
          offerId: offer.id,
          marketIds: offer.markets.map((market) => market.id),
          mode: offer.mode
        },
        state.now,
        state.localPlayerId
      ),
      lastError: null
    });
    arcadeEvents.emit("clickMarket");
    arcadeEvents.emit("state");
    this.syncDebug("matchday");

    return this.getSnapshot();
  }

  setTicketMode(mode: TicketMode): ArcadeSnapshot {
    useGameStore.getState().setTicketMode(mode);
    arcadeEvents.emit(mode === "seguro" ? "cabalaActivate" : "clickMarket");
    arcadeEvents.emit("state");
    this.syncDebug("matchday");

    return this.getSnapshot();
  }

  closeTicket(): ArcadeSnapshot {
    const canClose = this.getSnapshot().ticket.canClose;

    useGameStore.getState().closeSelectedTicket();
    arcadeEvents.emit(canClose ? "closeBoleto" : "invalidAction");
    arcadeEvents.emit("state");
    this.syncDebug("matchday");

    return this.getSnapshot();
  }

  ensureResolution(): ArcadeSnapshot {
    useGameStore.getState().resolveCurrentTicket();
    arcadeEvents.emit("state");
    this.syncDebug("resolution");

    return this.getSnapshot();
  }

  accelerateResolution(): ArcadeSnapshot {
    useGameStore.getState().accelerateResolution();
    arcadeEvents.emit("crtTick");
    arcadeEvents.emit("state");
    this.syncDebug("resolution");

    return this.getSnapshot();
  }

  advanceResolution(): ResolutionBeat | null {
    const beat = useGameStore.getState().advanceResolution();

    if (beat?.kind === "summary") {
      emitResolutionPayoutSounds(useGameStore.getState().ticketResolution);
    } else if (beat?.kind === "late" && beat.text.includes("GOL")) {
      arcadeEvents.emit("legWin");
      arcadeEvents.emit("footballCrowd");
    } else if (beat?.kind === "late" && beat.text.includes("No hubo")) {
      arcadeEvents.emit("legFail");
    } else if (beat?.kind === "var") {
      arcadeEvents.emit("varSuspense");
    } else if (beat?.kind === "cabala") {
      arcadeEvents.emit("cabalaActivate");
    } else if (beat?.legUpdates?.some((update) => update.status === "won")) {
      arcadeEvents.emit("legWin");
    } else if (beat?.legUpdates?.some((update) => update.status === "lost")) {
      arcadeEvents.emit("legFail");
    } else if (beat) {
      arcadeEvents.emit("crtTick");
    }

    arcadeEvents.emit("state");
    this.syncDebug("resolution");

    return beat;
  }

  skipResolution(): ArcadeSnapshot {
    useGameStore.getState().skipResolution();
    emitResolutionPayoutSounds(useGameStore.getState().ticketResolution);
    arcadeEvents.emit("state");
    this.syncDebug("resolution");

    return this.getSnapshot();
  }

  continueAfterResult(): ArcadeSnapshot {
    useGameStore.getState().payClosure();
    arcadeEvents.emit("state");
    this.syncDebug("offer");

    return this.getSnapshot();
  }

  buyCabala(cabalaId: string): ArcadeSnapshot {
    useGameStore.getState().buyCabala(cabalaId);
    arcadeEvents.emit("cabalaActivate");
    arcadeEvents.emit("state");
    this.syncDebug("shop");

    return this.getSnapshot();
  }

  upgradeCabala(cabalaId: string): ArcadeSnapshot {
    useGameStore.getState().upgradeCabala(cabalaId);
    arcadeEvents.emit("cabalaActivate");
    arcadeEvents.emit("state");
    this.syncDebug("shop");

    return this.getSnapshot();
  }

  burnCabala(cabalaId: string): ArcadeSnapshot {
    useGameStore.getState().burnCabala(cabalaId);
    arcadeEvents.emit("deselectMarket");
    arcadeEvents.emit("state");
    this.syncDebug("shop");

    return this.getSnapshot();
  }

  rerollShop(): ArcadeSnapshot {
    useGameStore.getState().rerollShop();
    arcadeEvents.emit("clickMarket");
    arcadeEvents.emit("state");
    this.syncDebug("shop");

    return this.getSnapshot();
  }

  grantCabala(cabalaId: string): ArcadeSnapshot {
    const state = useGameStore.getState();
    const cabala = getCabalasByIds([cabalaId])[0];

    if (!state.run || !cabala) {
      return this.getSnapshot();
    }

    const ownedCabalaIds = state.ownedCabalaIds.includes(cabalaId)
      ? state.ownedCabalaIds
      : [...state.ownedCabalaIds, cabalaId];
    const equippedCabalaIds = state.equippedCabalaIds.includes(cabalaId)
      ? state.equippedCabalaIds
      : state.equippedCabalaIds.length < 4
        ? [...state.equippedCabalaIds, cabalaId]
        : state.equippedCabalaIds;

    useGameStore.setState({
      ownedCabalaIds,
      equippedCabalaIds,
      feed: [
        ...state.feed,
        {
          id: `feed-dev-${state.feed.length + 1}`,
          text: `${cabala.name} queda activa.`
        }
      ].slice(-12),
      lastError: null
    });
    arcadeEvents.emit("state");
    this.syncDebug("matchday");

    return this.getSnapshot();
  }

  forceConflictAttempt(): ArcadeSnapshot {
    const state = useGameStore.getState();
    const run = state.run;
    const match = run?.currentMatchday.matches[0];
    const home = match?.markets.find((market) => market.type === "home_win");
    const draw = match?.markets.find((market) => market.type === "draw");

    if (!run || !home || !draw) {
      return this.getSnapshot();
    }

    useGameStore.setState({
      selectedMarketIds: [home.id],
      selectedTicketMode: "sistema",
      lastError: null
    });
    useGameStore.getState().toggleMarket(draw.id);
    arcadeEvents.emit("invalidAction");
    arcadeEvents.emit("state");
    this.syncDebug("matchday");

    return this.getSnapshot();
  }

  chooseOffer(offerId: string): ArcadeSnapshot {
    useGameStore.getState().chooseCasaOffer(offerId);
    arcadeEvents.emit("phoneRing");
    arcadeEvents.emit("state");
    this.syncDebug("matchday");

    return this.getSnapshot();
  }

  syncDebug(scene: string): void {
    const snapshot = this.getSnapshot();
    const latestBeatId = snapshot.resolution?.visibleBeatIds.at(-1);
    const latestBeat = latestBeatId
      ? snapshot.resolution?.beats.find((beat) => beat.id === latestBeatId)
      : null;

    window.__COMBINADA_ARCADE_STATE = {
      scene,
      phase: snapshot.phase,
      seed: snapshot.run?.seed ?? null,
      fecha: snapshot.run?.fecha ?? null,
      selectedCount: snapshot.selectedCount,
      canClose: snapshot.ticket.canClose,
      attemptsRemaining: snapshot.attempts.remaining,
      saldo: snapshot.run?.guita ?? null,
      objective: snapshot.run?.closure.targetGuita ?? null,
      missing: snapshot.ticket.missingNow,
      modifierId: snapshot.run?.currentMatchday.modifier?.id ?? null,
      modifierStamp:
        snapshot.run?.currentMatchday.modifier?.stamp ??
        snapshot.run?.currentMatchday.modifier?.boss?.title ??
        null,
      hasRivalry:
        snapshot.run?.currentMatchday.matches.some(
          (match) => match.isRivalry
        ) ?? false,
      activeCabalaCount: snapshot.activeCabalas.length,
      buildLabel: snapshot.buildIdentity.label,
      buildStrength: snapshot.buildIdentity.strength,
      cabalaActivationText: snapshot.cabalaActivation?.text ?? null,
      cabalaChargeLabels: snapshot.cabalaSlots
        .filter((slot) => slot.cabala)
        .map((slot) => slot.charges),
      resultReady: snapshot.phase === "resolved",
      pendingOffers: snapshot.offers.length,
      shopCards: snapshot.shopCards.length,
      lastEvent:
        latestBeat?.text ??
        snapshot.resolution?.summaryLines[0] ??
        snapshot.run?.events.at(-1)?.message ??
        null,
      lastError: snapshot.lastError,
      runRecapReason: snapshot.runRecap?.reason ?? null,
      ticketMode: snapshot.run ? snapshot.ticket.mode : null,
      ticketTierCount: snapshot.ticket.tiers.length,
      ticketOfferCount: snapshot.ticketOffers.length,
      selectedTicketOfferId: snapshot.selectedTicketOfferId,
      ticketOfferInfluenceLabels: snapshot.ticketOffers.flatMap(
        (offer) => offer.influenceLabels
      ),
      manualMarketGridVisible: false,
      currentEventTitle: latestBeat?.eventTitle ?? null,
      legProgressCount:
        snapshot.resolution?.legStatuses.filter((status) => status.progress)
          .length ?? 0,
      resolutionModeLine: resolutionModeLine(snapshot),
      resolutionHitCounter: resolutionHitCounter(snapshot),
      resolutionProtectionLine: resolutionProtectionLine(snapshot),
      rescuedLegCount:
        snapshot.resolution?.legStatuses.filter(
          (status) => status.status === "rescued"
        ).length ?? 0,
      finalRecapLineCount: snapshot.resolution?.summaryLines.length ?? 0,
      payoutTone: payoutToneDebug(snapshot),
      payoutCascadeLabels: payoutCascadeDebugLabels(snapshot),
      cabalaModifierShown: payoutCabalaModifierShown(snapshot),
      payoutStepCount: snapshot.ticket.payoutBreakdown?.steps.length ?? 0,
      finalPayout: snapshot.ticket.payoutBreakdown?.finalPayout ?? null
    };
    window.__COMBINADA_ARCADE_DEV = {
      jumpToFecha: (fecha: number) => {
        this.jumpToFecha(fecha);
      },
      jumpToRivalry: () => {
        this.jumpToRivalry();
      },
      grantCabala: (cabalaId: string) => {
        this.grantCabala(cabalaId);
      },
      forceConflictAttempt: () => {
        this.forceConflictAttempt();
      },
      forceRunWon: () => {
        this.forceRunWon();
      }
    };
  }
}

export const coreBridge = new CoreBridge();

function emitResolutionPayoutSounds(
  ticketResolution: TicketResolution | null
): void {
  if (!ticketResolution) {
    arcadeEvents.emit("legFail");
    return;
  }

  const breakdown = ticketResolution.payoutBreakdown;

  if (ticketResolution.payout <= 0) {
    arcadeEvents.emit("legFail");
    return;
  }

  if (breakdown.comboMultiplier > 1) {
    arcadeEvents.emit("comboTrigger");
  }

  if (breakdown.cabalaMultiplier > 1 || breakdown.legOverrideMultiplier !== 1) {
    arcadeEvents.emit("cabalaActivate");
  }

  if (breakdown.bossMultiplier > 1) {
    arcadeEvents.emit("bossIntro");
  }

  if (ticketResolution.status === "partial") {
    arcadeEvents.emit("partialPayout");
    return;
  }

  if (
    ticketResolution.ticket.mode === "directo" &&
    ticketResolution.modeOutcome.hits === ticketResolution.modeOutcome.totalLegs
  ) {
    arcadeEvents.emit("fullPayout");
    return;
  }

  arcadeEvents.emit("payoutWin");
}

export function readLastSeed(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage.getItem(LAST_SEED_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeLastSeed(seed: string): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(LAST_SEED_STORAGE_KEY, seed);
  } catch {
    // Local storage is optional; the run can still start normally.
  }
}

function normalizeSeed(seed: string): string {
  const trimmedSeed = seed.trim();

  return trimmedSeed.length > 0 ? trimmedSeed : DEFAULT_SEED;
}

export function riskColor(level: MarketRiskLevel): number {
  return RISK_COLORS[level] ?? RISK_COLORS.picante;
}

export function shortMarketLabel(label: string): string {
  return label
    .replace("más de ", "+")
    .replace("menos de ", "-")
    .replace("ambos convierten", "ambos gol")
    .replace("gol después del 80", "gol 80+")
    .replace("visitante gana", "visita gana")
    .replace("local gana", "local gana");
}

export function marketIcon(marketType: MarketType): string {
  return (
    {
      home_win: "⌂",
      draw: "=",
      away_win: "➜",
      over_2_5_goals: "●",
      under_2_5_goals: "⌄",
      both_score: "⚽",
      over_4_5_cards: "▰",
      goal_after_80: "◷"
    }[marketType] ?? "?"
  );
}

export function marketShortLabel(marketType: MarketType): string {
  return (
    {
      home_win: "Local",
      draw: "Empate",
      away_win: "Visita",
      over_2_5_goals: "+2.5",
      under_2_5_goals: "Under",
      both_score: "Ambos",
      over_4_5_cards: "Tarjetas",
      goal_after_80: "80+"
    }[marketType] ?? "Rara"
  );
}

function buildMatchViews(
  run: RunState | null,
  selectedMarketIds: readonly string[]
): readonly ArcadeMatchView[] {
  if (!run) {
    return [];
  }

  const selectedIds = new Set(selectedMarketIds);

  return run.currentMatchday.matches.slice(0, 3).map((match) => {
    const home = getTeamByIdOrThrow(FICTIONAL_TEAMS, match.homeTeamId);
    const away = getTeamByIdOrThrow(FICTIONAL_TEAMS, match.awayTeamId);
    const reading = buildMatchReading(match, home, away);

    return {
      match,
      homeName: home.name,
      awayName: away.name,
      homeShort: home.code,
      awayShort: away.code,
      homePrimaryColor: home.primaryColor,
      homeSecondaryColor: home.secondaryColor,
      awayPrimaryColor: away.primaryColor,
      awaySecondaryColor: away.secondaryColor,
      homeArchetypeIcon: archetypeIcon(home.archetype),
      awayArchetypeIcon: archetypeIcon(away.archetype),
      isRivalry: match.isRivalry,
      tags: reading.tags.slice(0, 2),
      markets: getRecommendedMarkets(match)
        .slice(0, 3)
        .map((market) => ({
          market,
          risk: getMarketRisk(market),
          selected: selectedIds.has(market.id),
          reason: buildMarketReason(market, match, home, away)
        }))
    };
  });
}

function buildTicketOfferViews(input: {
  readonly run: RunState | null;
  readonly activeCabalas: readonly CabalaDefinition[];
  readonly selectedMarketIds: readonly string[];
  readonly stake: number;
}): readonly ArcadeTicketOfferView[] {
  if (!input.run || input.run.phase !== "ticket_open") {
    return [];
  }

  const run = input.run;
  const offers = generateTicketOffers({
    matchday: run.currentMatchday,
    cabalas: input.activeCabalas,
    stake: input.stake
  });

  return offers.map((offer) =>
    buildTicketOfferView({
      offer,
      run,
      activeCabalas: input.activeCabalas,
      selectedMarketIds: input.selectedMarketIds,
      stake: input.stake
    })
  );
}

function buildTicketOfferView(input: {
  readonly offer: TicketOfferDefinition;
  readonly run: RunState;
  readonly activeCabalas: readonly CabalaDefinition[];
  readonly selectedMarketIds: readonly string[];
  readonly stake: number;
}): ArcadeTicketOfferView {
  const ticket = buildTicket({
    id: input.offer.id,
    mode: input.offer.mode,
    stake: input.stake,
    markets: input.offer.markets
  });
  const combo = calculateComboResult({
    ticket,
    cabalas: input.activeCabalas,
    modifier: input.run.currentMatchday.modifier,
    matches: input.run.currentMatchday.matches
  });
  const adjustedFullPayout =
    Math.round(
      calculateCabalaPayout(
        ticket.potentialPayout,
        input.offer.markets,
        input.activeCabalas
      ) *
        combo.multiplier *
        100
    ) / 100;
  const stakeCost = calculateCabalaStakeCost(input.stake, input.activeCabalas);
  const tiers = calculateTicketPayoutTiers(
    ticket,
    adjustedFullPayout,
    input.activeCabalas
  ).map<ArcadeTicketTierView>((tier) => {
    const balance = input.run.guita - stakeCost + tier.payout;

    return {
      hitsRequired: tier.hitsRequired,
      label: tier.label,
      payout: tier.payout,
      balance,
      reachesTarget: balance >= input.run.closure.targetGuita,
      kind: tier.kind
    };
  });
  const topTier = [...tiers].sort(
    (left, right) => right.payout - left.payout
  )[0];
  const selected =
    input.selectedMarketIds.length === input.offer.markets.length &&
    input.offer.markets.every((market) =>
      input.selectedMarketIds.includes(market.id)
    );

  return {
    id: input.offer.id,
    kind: input.offer.kind,
    title: input.offer.title,
    mode: input.offer.mode,
    modeLabel: modeLabel(input.offer.mode),
    risk: input.offer.risk,
    riskLabel: riskLabelForOffer(input.offer.risk),
    flavor: input.offer.flavor,
    resultLabels: input.offer.resultLabels,
    selected,
    legs: input.offer.markets.map((market) => ({
      id: market.id,
      label: market.label,
      marketType: market.type,
      odds: market.decimalOdds,
      status: "pending"
    })),
    legCount: input.offer.markets.length,
    tiers,
    totalOdds: ticket.combinedOdds,
    stakeCost,
    topPayout: topTier?.payout ?? 0,
    balanceTop: topTier?.balance ?? input.run.guita - stakeCost,
    reachesTarget: tiers.some((tier) => tier.reachesTarget),
    influencedByTags: input.offer.influencedByTags,
    influenceLabels: input.offer.influenceLabels
  };
}

function selectedTicketOfferId(
  offers: readonly ArcadeTicketOfferView[],
  selectedMarketIds: readonly string[],
  selectedMode: TicketMode
): string | null {
  return (
    offers.find(
      (offer) =>
        offer.mode === selectedMode &&
        offer.legCount === selectedMarketIds.length &&
        offer.legs.every((leg) => selectedMarketIds.includes(leg.id))
    )?.id ?? null
  );
}

function riskLabelForOffer(risk: TicketOfferRisk): string {
  return (
    {
      favorable: "FAVORABLE",
      picante: "PICANTE",
      riesgosa: "RIESGOSA",
      "muy-dificil": "MUY DIFÍCIL",
      mufada: "MUFADA"
    }[risk] ?? "PICANTE"
  );
}

function archetypeIcon(archetype: TeamArchetype): string {
  return (
    {
      "grande de presión": "★",
      "copero viejo": "◆",
      "ascenso picante": "▲",
      "local fuerte": "⌂",
      "visitante peligroso": "➜",
      "under de cancha pesada": "⌄",
      "equipo de tarjetas": "▰",
      "equipo de goles tardíos": "◷",
      "equipo irregular": "?",
      "equipo defensivo": "■",
      "equipo mufa": "!",
      "equipo de clásicos": "⚔"
    }[archetype] ?? "•"
  );
}

function buildTicketView(input: {
  readonly run: RunState | null;
  readonly selectedMarkets: readonly MarketOption[];
  readonly selectedTicketMode: TicketMode;
  readonly activeCabalas: readonly CabalaDefinition[];
  readonly stake: number;
  readonly ticketResolution: TicketResolution | null;
  readonly resolution: ResolutionPlaybackState | null;
}): ArcadeTicketView {
  const activeTicket =
    input.run?.activeTicket ?? input.ticketResolution?.ticket;
  const openLegs: ArcadeLegView[] = input.selectedMarkets.map((market) => ({
    id: market.id,
    label: market.label,
    marketType: market.type,
    odds: market.decimalOdds,
    status: "pending"
  }));
  const settledLegs =
    activeTicket?.legs.map<ArcadeLegView>((leg) => {
      const statusView = input.resolution?.legStatuses.find(
        (status) => status.legId === leg.id
      );

      return {
        id: leg.id,
        label: leg.label,
        marketType: leg.marketType,
        odds: leg.decimalOdds,
        progress: statusView?.progress,
        status:
          statusView?.status ??
          (input.ticketResolution?.legResults.find(
            (result) => result.leg.id === leg.id
          )?.won === false
            ? "lost"
            : input.ticketResolution
              ? "won"
              : "pending")
      };
    }) ?? [];
  const legs = input.run?.phase === "ticket_open" ? openLegs : settledLegs;
  const odds = legs.map((leg) => leg.odds);
  const totalOdds = combinedOdds(odds);
  const mode =
    activeTicket?.mode ??
    input.ticketResolution?.ticket.mode ??
    input.selectedTicketMode;
  const stake = activeTicket?.stake ?? input.stake;
  const basePayout =
    activeTicket?.potentialPayout ??
    (odds.length > 0 ? calculatePayout(stake, odds) : stake);
  const openTicket =
    input.run?.phase === "ticket_open" && legs.length > 0
      ? draftTicketFromLegs({
          id: `preview-${input.run.fecha}`,
          stake,
          mode,
          legs,
          basePayout,
          totalOdds
        })
      : null;
  const openCombo = openTicket
    ? calculateComboResult({
        ticket: openTicket,
        cabalas: input.activeCabalas,
        modifier: input.run?.currentMatchday.modifier,
        matches: input.run?.currentMatchday.matches
      })
    : null;
  const fullPreviewPayout =
    input.run?.phase === "ticket_open"
      ? Math.round(
          calculateCabalaPayout(
            basePayout,
            input.selectedMarkets,
            input.activeCabalas
          ) *
            (openCombo?.multiplier ?? 1) *
            100
        ) / 100
      : basePayout;
  const tierTicket = openTicket ?? activeTicket ?? null;
  const previewTiers =
    input.ticketResolution?.modeOutcome.tiers ??
    (tierTicket
      ? calculateTicketPayoutTiers(
          tierTicket,
          fullPreviewPayout,
          input.activeCabalas
        )
      : []);
  const stakeCost =
    input.run?.phase === "ticket_open"
      ? calculateCabalaStakeCost(stake, input.activeCabalas)
      : stake;
  const currentBalance = input.run?.guita ?? 0;
  const target = input.run?.closure.targetGuita ?? 0;
  const tierViews = previewTiers.map<ArcadeTicketTierView>((tier) => {
    const balance =
      input.ticketResolution || input.run?.phase === "resolved"
        ? currentBalance
        : currentBalance -
          (input.run?.phase === "ticket_open" ? stakeCost : 0) +
          tier.payout;

    return {
      hitsRequired: tier.hitsRequired,
      label: tier.label,
      payout: tier.payout,
      balance,
      reachesTarget: balance >= target,
      kind: tier.kind
    };
  });
  const bestTier = [...tierViews].sort(
    (left, right) => right.payout - left.payout
  )[0];
  const payout =
    input.ticketResolution?.payout ?? bestTier?.payout ?? fullPreviewPayout;
  const balanceIfWon =
    input.ticketResolution || input.run?.phase === "resolved"
      ? currentBalance
      : currentBalance -
        (input.run?.phase === "ticket_open" ? stakeCost : 0) +
        payout;
  const balanceIfLost =
    input.ticketResolution || input.run?.phase === "resolved"
      ? currentBalance
      : currentBalance - (input.run?.phase === "ticket_open" ? stakeCost : 0);

  return {
    legs,
    mode,
    modeLabel: modeLabel(mode),
    modeOptions: buildTicketModeOptions(mode, input.activeCabalas),
    tiers: tierViews,
    totalOdds,
    stake,
    stakeCost,
    payout,
    balanceIfWon,
    balanceIfLost,
    target,
    missingNow: Math.max(0, target - currentBalance),
    missingIfWon: Math.max(0, target - balanceIfWon),
    minimumLegs: MIN_TICKET_LEGS,
    reachesTarget:
      legs.length >= MIN_TICKET_LEGS &&
      (bestTier?.reachesTarget ?? balanceIfWon >= target),
    canClose:
      input.run?.phase === "ticket_open" &&
      legs.length >= MIN_TICKET_LEGS &&
      stakeCost <= currentBalance &&
      input.run.ticketAttempts.remaining > 0,
    payoutBreakdown: input.ticketResolution?.payoutBreakdown ?? null
  };
}

function buildDevBestTicket(matches: readonly Match[]): Ticket | null {
  const markets = matches
    .slice(0, 2)
    .map((match) => match.markets[1] ?? match.markets[0])
    .filter((market): market is MarketOption => market !== undefined);

  if (markets.length < 2) {
    return null;
  }

  return closeTicket(
    buildTicket({
      id: "boleto-final-dev",
      stake: RUN_TUNING.defaultStake,
      markets,
      createdAt: 0
    }),
    1
  );
}

function draftTicketFromLegs(input: {
  readonly id: string;
  readonly stake: number;
  readonly mode: TicketMode;
  readonly legs: readonly ArcadeLegView[];
  readonly basePayout: number;
  readonly totalOdds: number;
}): Ticket {
  return {
    id: input.id,
    mode: input.mode,
    stake: input.stake,
    legs: input.legs.map((leg) => ({
      id: leg.id,
      matchId: leg.id.split(":")[0] ?? leg.id,
      marketId: leg.id,
      marketType: leg.marketType,
      label: leg.label,
      decimalOdds: leg.odds,
      probability: 0.5
    })),
    status: "draft",
    createdAt: 0,
    potentialPayout: input.basePayout,
    combinedOdds: input.totalOdds
  };
}

function buildTicketModeOptions(
  selectedMode: TicketMode,
  activeCabalas: readonly CabalaDefinition[]
): readonly ArcadeTicketModeOption[] {
  return (["sistema", "directo", "seguro"] as const).map((mode) => {
    const enabled =
      selectedMode === mode ||
      mode !== "seguro" ||
      activeCabalas.some(
        (cabala) =>
          cabala.category === "ticket_insurance" ||
          cabala.buildTags.includes("seguro")
      );

    return {
      mode,
      label: modeLabel(mode),
      selected: selectedMode === mode,
      enabled,
      hint:
        mode === "sistema"
          ? "Cobra por tiers"
          : mode === "directo"
            ? "Todo o nada"
            : "Cubre una caída"
    };
  });
}

function buildCabalaSlots(
  activeCabalas: readonly CabalaDefinition[]
): readonly ArcadeCabalaSlotView[] {
  const state = useGameStore.getState();
  const upgradedIds = new Set(state.upgradedCabalaIds);
  const balance = state.run?.guita ?? 0;

  return [0, 1, 2, 3].map((index) => {
    const cabala = activeCabalas[index] ?? null;
    const tag = cabala?.buildTags[0] ?? null;
    const upgradeCost = cabala ? calculateCabalaUpgradeCost(cabala) : null;
    const upgraded = cabala ? upgradedIds.has(cabala.id) : false;

    return {
      index,
      cabala,
      effect: cabala
        ? cabalaOneLineEffect(
            describeCabalaEffects([cabala])[0] ?? cabala.rulesText
          )
        : "Socket libre",
      shortTag: cabalaShortTag(tag ?? undefined),
      tag,
      buildColor: cabalaBuildColor(tag ?? undefined),
      rarityColor: cabalaRarityColor(cabala?.rarity),
      upgraded,
      charges: cabala ? cabalaChargesLabel(cabala) : "",
      upgradeCost:
        cabala && isCabalaUpgradeable(cabala.id) && !upgraded
          ? upgradeCost
          : null,
      canUpgrade: Boolean(
        cabala &&
        isCabalaUpgradeable(cabala.id) &&
        !upgraded &&
        upgradeCost !== null &&
        balance >= upgradeCost
      ),
      burnValue: cabala ? calculateCabalaBurnValue(cabala) : null
    };
  });
}

function buildShopCards(
  activeCabalas: readonly CabalaDefinition[]
): readonly ArcadeShopCard[] {
  const state = useGameStore.getState();
  const ownedIds = new Set(state.ownedCabalaIds);
  const equippedIds = new Set(state.equippedCabalaIds);
  const upgradedIds = new Set(state.upgradedCabalaIds);

  return getCabalasByIds(state.shopOfferIds)
    .slice(0, 3)
    .map((cabala) => {
      const basePrice = cabala.cost;
      const discountedPrice = calculateCabalaShopPrice(
        basePrice,
        activeCabalas
      );
      const price = Math.max(
        1,
        Math.round(discountedPrice * (1 - state.temporaryShopDiscountRate))
      );
      const tag = cabala.buildTags[0];

      return {
        cabala,
        owned: ownedIds.has(cabala.id),
        equipped: equippedIds.has(cabala.id),
        upgraded: upgradedIds.has(cabala.id),
        basePrice,
        price,
        effect: cabalaOneLineEffect(
          describeCabalaEffects([cabala])[0] ?? cabala.rulesText
        ),
        shortTag: cabalaShortTag(tag),
        tagColor: cabalaBuildColor(tag),
        rarityColor: cabalaRarityColor(cabala.rarity),
        marketHint: cabalaMarketHint(tag),
        discounted: price < basePrice,
        upgradeable: getCabalaUpgradeInfo(cabala.id) !== undefined,
        bossReward: Boolean(state.run?.fecha === 4 && cabala.rarity !== "comun")
      };
    });
}

function cabalaChargesLabel(cabala: CabalaDefinition): string {
  const finiteCharges = cabala.effects.flatMap((effect) => {
    if (effect.kind === "leg_win_override") {
      return [effect.maxUses];
    }

    if (
      effect.kind === "failed_leg_insurance" ||
      effect.kind === "late_goal_grant"
    ) {
      return [1];
    }

    return [];
  });

  if (finiteCharges.length > 0) {
    return `${Math.max(...finiteCharges)}`;
  }

  return "∞";
}

function buildShopRerollCost(
  activeCabalas: readonly CabalaDefinition[]
): number {
  const state = useGameStore.getState();

  return state.freeShopRerolls > 0
    ? 0
    : calculateCabalaRerollCost(12, activeCabalas);
}

function buildCabalaActivation(
  playback: ResolutionPlaybackState | null,
  activeCabalas: readonly CabalaDefinition[]
): ArcadeCabalaActivationView | null {
  if (!playback) {
    return null;
  }

  const visibleCabalaBeatIds = playback.visibleBeatIds.filter((beatId) =>
    beatId.startsWith("cabala-")
  );
  const latestCabalaBeatId = visibleCabalaBeatIds.at(-1);
  const beat = latestCabalaBeatId
    ? playback.beats.find((candidate) => candidate.id === latestCabalaBeatId)
    : null;

  if (!beat) {
    return null;
  }

  const note = beat.text.replace(/^Cábala:\s*/, "");
  const cabala =
    activeCabalas.find((candidate) =>
      note.startsWith(candidate.name.replace(/\+$/, ""))
    ) ?? null;

  return {
    cabalaId: cabala?.id ?? null,
    text: shortCabalaActivation(note, cabala)
  };
}

function shortCabalaActivation(
  note: string,
  cabala: CabalaDefinition | null
): string {
  const name = cabala?.name.replace(/\+$/, "") ?? "Cábala";

  if (note.includes("tarjetas")) {
    return `${name} calentó tarjetas`;
  }

  if (note.includes("gol al") || note.includes("gol tarde")) {
    return `${name} pidió 90+`;
  }

  if (note.includes("salvó") || note.includes("rescató")) {
    return `${name} cubrió la caída`;
  }

  if (note.includes("torcer") || note.includes("empujó")) {
    return `${name} tocó la pata`;
  }

  if (note.includes("cobro")) {
    return `${name} subió el cobro`;
  }

  return `${name} se activó`;
}

function buildRunRecap(input: {
  readonly run: RunState | null;
  readonly ticketResolution: TicketResolution | null;
  readonly buildIdentity: CabalaBuildIdentityView;
}): ArcadeRunRecap | null {
  if (!input.run) {
    return null;
  }

  const target = input.run.closure.targetGuita;
  const missing = Math.max(0, target - input.run.guita);
  const failedLeg =
    input.ticketResolution?.legResults.find((result) => !result.won)?.leg ??
    null;
  const bestPotential = Math.max(
    0,
    ...input.run.history.map((ticket) => ticket.potentialPayout),
    input.ticketResolution?.payout ?? 0
  );

  return {
    won: input.run.phase === "won",
    fechaReached: input.run.fecha,
    finalSaldo: input.run.guita,
    objective: target,
    missing,
    reason:
      input.run.winReason ??
      input.run.failureReason ??
      input.ticketResolution?.explanation ??
      "La Casa bajó la persiana.",
    failedLegLabel: failedLeg ? marketShortLabel(failedLeg.marketType) : null,
    strongestBuild: input.buildIdentity.label,
    bestPayout: Math.round(bestPotential),
    seed: input.run.seed,
    serializedRun: JSON.stringify(input.run)
  };
}

function resolutionModeLine(snapshot: ArcadeSnapshot): string | null {
  if (!snapshot.resolution && !snapshot.ticketResolution) {
    return null;
  }

  if (snapshot.ticket.mode === "sistema") {
    return `SISTEMA ${resolutionHitCounter(snapshot) ?? "0/0"}`;
  }

  if (snapshot.ticket.mode === "seguro") {
    return resolutionProtectionLine(snapshot);
  }

  return resolutionDirectoLine(snapshot);
}

function resolutionHitCounter(snapshot: ArcadeSnapshot): string | null {
  const total = snapshot.ticket.legs.length;

  if (total === 0) {
    return null;
  }

  const hits = snapshot.resolution
    ? snapshot.resolution.legStatuses.filter(
        (status) => status.status === "won"
      ).length
    : (snapshot.ticketResolution?.modeOutcome.hits ?? 0);

  return `${hits}/${total}`;
}

function resolutionProtectionLine(snapshot: ArcadeSnapshot): string | null {
  if (snapshot.ticket.mode !== "seguro") {
    return null;
  }

  const used = Boolean(
    snapshot.resolution?.legStatuses.some(
      (status) => status.status === "rescued"
    ) ?? snapshot.ticketResolution?.modeOutcome.protectedFailure
  );

  return used ? "SEGURO USADO" : "SEGURO DISPONIBLE";
}

function resolutionDirectoLine(snapshot: ArcadeSnapshot): string | null {
  if (snapshot.ticket.mode !== "directo") {
    return null;
  }

  const dead = Boolean(
    snapshot.resolution?.legStatuses.some(
      (status) => status.status === "lost"
    ) ??
    (snapshot.ticketResolution &&
      snapshot.ticketResolution.modeOutcome.hits <
        snapshot.ticketResolution.modeOutcome.totalLegs)
  );

  return dead ? "UNA PATA TIRÓ TODO" : "DIRECTO SIGUE VIVO";
}

function payoutToneDebug(snapshot: ArcadeSnapshot): string | null {
  const resolution = snapshot.ticketResolution;

  if (!resolution) {
    return null;
  }

  if (resolution.payout <= 0) {
    return "loss";
  }

  if (resolution.modeOutcome.protectedFailure) {
    return "seguro";
  }

  if (resolution.status === "partial") {
    return "partial";
  }

  if (resolution.ticket.mode === "directo") {
    return "directo-win";
  }

  return "full";
}

function payoutCascadeDebugLabels(snapshot: ArcadeSnapshot): readonly string[] {
  if (!snapshot.ticketResolution || !snapshot.ticket.payoutBreakdown) {
    return [];
  }

  const cabalaLabel = payoutCabalaModifierShown(snapshot)
    ? snapshot.ticket.payoutBreakdown.legOverrideMultiplier !== 1
      ? "RESCATE MEJORADO"
      : "CÁBALA ACTIVADA"
    : "CÁBALA";

  return [
    "PATAS PEGADAS",
    "MODO",
    payoutCascadePayoutLabel(snapshot),
    "CUOTA / MULT",
    "COMBO",
    cabalaLabel,
    "TOTAL",
    "SALDO"
  ];
}

function payoutCascadePayoutLabel(snapshot: ArcadeSnapshot): string {
  const resolution = snapshot.ticketResolution;

  if (!resolution || resolution.payout <= 0) {
    return "SIN COBRO";
  }

  if (
    resolution.modeOutcome.protectedFailure ||
    resolution.modeOutcome.tier?.kind === "recovery" ||
    resolution.modeOutcome.tier?.kind === "covered"
  ) {
    return "RESCATE";
  }

  return "COBRO";
}

function payoutCabalaModifierShown(snapshot: ArcadeSnapshot): boolean {
  const breakdown = snapshot.ticket.payoutBreakdown;

  return Boolean(
    breakdown &&
    (breakdown.cabalaMultiplier !== 1 || breakdown.legOverrideMultiplier !== 1)
  );
}
