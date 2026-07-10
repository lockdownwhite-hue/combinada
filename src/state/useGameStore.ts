import { create } from "zustand";

import {
  applyCabalaUpgrades,
  isCabalaUpgradeable
} from "../game/content/cabalaUpgrades";
import { CABALA_DEFINITIONS } from "../game/content/cabalas";
import { generateCasaOffers } from "../game/content/casaOffers";
import { selectMatchdayModifier } from "../game/content/matchdayModifiers";
import { MARKET_DEFINITIONS } from "../game/content/markets";
import { RUN_TUNING } from "../game/content/runTuning";
import { FICTIONAL_TEAMS } from "../game/content/teams";
import { LOCAL_PLAYER_ID } from "../game/core/actions";
import { roundGuita } from "../game/core/odds";
import {
  calculateCabalaPurchaseBonus,
  calculateCabalaRerollCost,
  calculateCabalaBurnValue,
  calculateCabalaShopPrice,
  calculateCabalaUpgradeCost,
  generateCabalaShopOffers,
  getCabalaById
} from "../game/core/relics";
import { resolveMatchday, resolveTicket } from "../game/core/resolve";
import {
  advanceFecha,
  appendRunAction,
  createRun,
  settleActiveTicket,
  submitTicket
} from "../game/core/run";
import { buildTicket, findConflictingMarket } from "../game/core/tickets";
import { getInteractableDefinition } from "../room/interactables";
import {
  accelerateResolutionPlayback,
  advanceResolutionPlayback,
  createResolutionPlayback
} from "../ui/resolution/resolutionSequence";
import { defaultTicketModeForFecha } from "../game/core/ticketModes";

import type { MarketOption } from "../game/core/markets";
import type { CabalaDefinition } from "../game/core/relics";
import type { CasaOfferDefinition } from "../game/content/casaOffers";
import type { MatchResult, TicketResolution } from "../game/core/resolve";
import type { PlayerId } from "../game/core/actions";
import type { RunState } from "../game/core/run";
import type { TicketMode } from "../game/core/ticketModes";
import type { RoomInteractionId } from "../room/interactables";
import type {
  ResolutionBeat,
  ResolutionPlaybackState
} from "../ui/resolution/resolutionSequence";

export interface FeedEntry {
  readonly id: string;
  readonly text: string;
}

export type ActiveSurface = "room" | "terminal" | "shop" | "feed" | "offer";

interface GameStore {
  readonly run: RunState | null;
  readonly localPlayerId: PlayerId;
  readonly activeSurface: ActiveSurface;
  readonly roomMessage: string;
  readonly selectedMarketIds: readonly string[];
  readonly selectedTicketMode: TicketMode;
  readonly stake: number;
  readonly now: number;
  readonly matchResults: readonly MatchResult[];
  readonly ticketResolution: TicketResolution | null;
  readonly resolutionPlayback: ResolutionPlaybackState | null;
  readonly ownedCabalaIds: readonly string[];
  readonly equippedCabalaIds: readonly string[];
  readonly upgradedCabalaIds: readonly string[];
  readonly shopOfferIds: readonly string[];
  readonly shopRerollCount: number;
  readonly pendingCasaOffers: readonly CasaOfferDefinition[];
  readonly timerStartedAtMs: number | null;
  readonly freeShopRerolls: number;
  readonly temporaryShopDiscountRate: number;
  readonly temporaryCabalas: readonly CabalaDefinition[];
  readonly extraInfoFecha: number | null;
  readonly feed: readonly FeedEntry[];
  readonly debugOpen: boolean;
  readonly ritualPulse: boolean;
  readonly lastError: string | null;
  readonly startRun: (seed: string) => void;
  readonly restart: () => void;
  readonly setStake: (stake: number) => void;
  readonly setTicketMode: (mode: TicketMode) => void;
  readonly toggleMarket: (marketId: string) => void;
  readonly closeSelectedTicket: () => void;
  readonly tickTimer: () => void;
  readonly resolveCurrentTicket: () => void;
  readonly advanceResolution: () => ResolutionBeat | null;
  readonly accelerateResolution: () => void;
  readonly skipResolution: () => void;
  readonly payClosure: () => void;
  readonly chooseCasaOffer: (offerId: string) => void;
  readonly buyCabala: (cabalaId: string) => void;
  readonly toggleEquipCabala: (cabalaId: string) => void;
  readonly upgradeCabala: (cabalaId: string) => void;
  readonly burnCabala: (cabalaId: string) => void;
  readonly rerollShop: () => void;
  readonly toggleDebug: () => void;
  readonly setRitualPulse: (active: boolean) => void;
  readonly setActiveSurface: (surface: ActiveSurface) => void;
  readonly interactWithRoom: (interactionId: RoomInteractionId) => void;
}

const DEFAULT_RUN_SEED = "cierre";
const DEMO_STARTING_GUITA = RUN_TUNING.startingSaldo;
const DEMO_MAX_FECHAS = RUN_TUNING.maxFechas;
const DEFAULT_STAKE = RUN_TUNING.defaultStake;
const SHOP_REROLL_BASE_COST = 12;
const SHOP_OFFER_COUNT = 3;
const FIRST_SHOP_CHEAP_PRICE = 30;
const MAX_EQUIPPED_CABALAS = 4;
const MIN_TICKET_LEGS = 2;

export const useGameStore = create<GameStore>((set, get) => ({
  run: null,
  localPlayerId: LOCAL_PLAYER_ID,
  activeSurface: "room",
  roomMessage: "La cabina espera. La terminal queda quieta hasta empezar.",
  selectedMarketIds: [],
  selectedTicketMode: defaultTicketModeForFecha(1),
  stake: DEFAULT_STAKE,
  now: 0,
  matchResults: [],
  ticketResolution: null,
  resolutionPlayback: null,
  ownedCabalaIds: [],
  equippedCabalaIds: [],
  upgradedCabalaIds: [],
  shopOfferIds: [],
  shopRerollCount: 0,
  pendingCasaOffers: [],
  timerStartedAtMs: null,
  freeShopRerolls: 0,
  temporaryShopDiscountRate: 0,
  temporaryCabalas: [],
  extraInfoFecha: null,
  feed: [],
  debugOpen: false,
  ritualPulse: false,
  lastError: null,
  startRun: (seed) => {
    const { localPlayerId } = get();
    const safeSeed = seed.trim() === "" ? DEFAULT_RUN_SEED : seed.trim();
    const run = createRun({
      seed: safeSeed,
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS,
      now: 0,
      startingGuita: DEMO_STARTING_GUITA,
      maxFechas: DEMO_MAX_FECHAS,
      playerId: localPlayerId,
      matchdayModifier: selectMatchdayModifier(safeSeed, 1)
    });
    const shopOfferIds = buildShopOfferIds({
      seed: run.seed,
      fecha: run.fecha,
      reroll: 0,
      ownedCabalaIds: []
    });

    set({
      run,
      selectedMarketIds: [],
      selectedTicketMode: defaultTicketModeForFecha(run.fecha),
      stake: DEFAULT_STAKE,
      now: 0,
      matchResults: [],
      ticketResolution: null,
      resolutionPlayback: null,
      ownedCabalaIds: [],
      equippedCabalaIds: [],
      upgradedCabalaIds: [],
      shopOfferIds,
      shopRerollCount: 0,
      pendingCasaOffers: [],
      timerStartedAtMs: null,
      freeShopRerolls: 0,
      temporaryShopDiscountRate: 0,
      temporaryCabalas: [],
      extraInfoFecha: null,
      activeSurface: "terminal",
      roomMessage:
        "La cabina se cierra atrás tuyo. La terminal ya está tomando boletos.",
      lastError: null,
      feed: [
        {
          id: "feed-start",
          text: "La pantalla prende. La Casa ya puso el primer objetivo."
        }
      ]
    });
  },
  restart: () => {
    set({
      run: null,
      selectedMarketIds: [],
      selectedTicketMode: defaultTicketModeForFecha(1),
      stake: DEFAULT_STAKE,
      now: 0,
      matchResults: [],
      ticketResolution: null,
      resolutionPlayback: null,
      ownedCabalaIds: [],
      equippedCabalaIds: [],
      upgradedCabalaIds: [],
      shopOfferIds: [],
      shopRerollCount: 0,
      pendingCasaOffers: [],
      timerStartedAtMs: null,
      freeShopRerolls: 0,
      temporaryShopDiscountRate: 0,
      temporaryCabalas: [],
      extraInfoFecha: null,
      activeSurface: "room",
      roomMessage: "La cabina espera. La terminal queda quieta hasta empezar.",
      feed: [],
      ritualPulse: false,
      lastError: null
    });
  },
  setStake: (stake) => {
    const { run, now, localPlayerId } = get();
    const safeStake = Number.isFinite(stake)
      ? Math.max(1, Math.round(stake))
      : 1;

    set({
      stake: safeStake,
      run:
        run && run.phase === "ticket_open"
          ? appendRunAction(
              run,
              {
                type: "set_stake",
                stake: safeStake
              },
              now,
              localPlayerId
            )
          : run
    });
  },
  setTicketMode: (mode) => {
    const { run, now, localPlayerId, equippedCabalaIds, upgradedCabalaIds } =
      get();

    if (!run || run.phase !== "ticket_open") {
      return;
    }

    const activeCabalas = cabalasByIds(equippedCabalaIds, upgradedCabalaIds);

    if (!ticketModeIsUnlocked(mode, activeCabalas)) {
      set({ lastError: "Seguro pide una cábala." });
      return;
    }

    set({
      selectedTicketMode: mode,
      run: appendRunAction(
        run,
        {
          type: "set_ticket_mode",
          mode
        },
        now,
        localPlayerId
      ),
      lastError: null
    });
  },
  toggleMarket: (marketId) => {
    const { run, selectedMarketIds, now, localPlayerId } = get();

    if (run?.phase !== "ticket_open") {
      return;
    }

    if (selectedMarketIds.includes(marketId)) {
      set({
        selectedMarketIds: selectedMarketIds.filter((id) => id !== marketId),
        run: appendRunAction(
          run,
          {
            type: "toggle_market",
            marketId,
            selected: false
          },
          now,
          localPlayerId
        ),
        lastError: null
      });
      return;
    }

    if (selectedMarketIds.length >= 4) {
      set({ lastError: "Cuatro piernas ya es bastante mufa para el gris." });
      return;
    }

    const selectedMarkets = findMarketsById(run, selectedMarketIds);
    const candidateMarket = findMarketsById(run, [marketId])[0];

    if (!candidateMarket) {
      set({ lastError: "La Casa escondió ese mercado." });
      return;
    }

    if (findConflictingMarket(selectedMarkets, candidateMarket)) {
      set({ lastError: "Eso se pisa con otra pata del mismo partido." });
      return;
    }

    set({
      selectedMarketIds: [...selectedMarketIds, marketId],
      run: appendRunAction(
        run,
        {
          type: "toggle_market",
          marketId,
          selected: true
        },
        now,
        localPlayerId
      ),
      lastError: null
    });
  },
  closeSelectedTicket: () => {
    const {
      run,
      selectedMarketIds,
      stake,
      now,
      equippedCabalaIds,
      upgradedCabalaIds,
      temporaryCabalas,
      localPlayerId,
      selectedTicketMode
    } = get();

    if (!run || run.phase !== "ticket_open") {
      return;
    }

    if (run.ticketAttempts.remaining <= 0) {
      set({ lastError: "No quedan boletos para esta fecha." });
      return;
    }

    const selectedMarkets = findMarketsById(run, selectedMarketIds);

    if (selectedMarkets.length < MIN_TICKET_LEGS) {
      set({
        lastError:
          selectedMarkets.length === 0
            ? "Elegí 2 patas antes de cerrar."
            : "Sumá una pata más antes de cerrar."
      });
      return;
    }

    const ticket = buildTicket({
      id: `boleto-${run.fecha}-${run.history.length + 1}`,
      mode: selectedTicketMode,
      stake,
      markets: selectedMarkets,
      createdAt: now
    });
    const activeCabalas = [
      ...cabalasByIds(equippedCabalaIds, upgradedCabalaIds),
      ...temporaryCabalas
    ];
    const closedRun = submitTicket(
      run,
      ticket,
      now,
      activeCabalas,
      localPlayerId
    );
    const lastEvent = closedRun.events.at(-1);
    const resolutionPlayback =
      closedRun.phase === "ticket_closed" && closedRun.activeTicket
        ? buildResolutionPlayback(closedRun, activeCabalas)
        : null;

    set({
      run: closedRun,
      selectedMarketIds: [],
      timerStartedAtMs: null,
      temporaryCabalas: [],
      matchResults: [],
      ticketResolution: null,
      resolutionPlayback,
      lastError:
        closedRun.phase === "failed" ? (closedRun.failureReason ?? null) : null,
      feed: appendFeed(get().feed, [
        "La impresora escupe el boleto.",
        "La Casa mira el ticket.",
        lastEvent?.message ?? "Boleto cerrado."
      ])
    });
  },
  tickTimer: () => {
    return;
  },
  resolveCurrentTicket: () => {
    const { run, equippedCabalaIds, upgradedCabalaIds } = get();

    if (!run || run.phase !== "ticket_closed" || !run.activeTicket) {
      return;
    }

    const activeCabalas = cabalasByIds(equippedCabalaIds, upgradedCabalaIds);
    set({
      resolutionPlayback:
        get().resolutionPlayback ?? buildResolutionPlayback(run, activeCabalas),
      lastError: null
    });
  },
  advanceResolution: () => {
    const { resolutionPlayback, run, now, localPlayerId } = get();

    if (!resolutionPlayback) {
      return null;
    }

    const result = advanceResolutionPlayback(resolutionPlayback);
    const completed = result.playback.status === "complete";
    const settledRun =
      completed && run?.phase === "ticket_closed"
        ? settleActiveTicket(
            run,
            result.playback.ticketResolution.payout,
            now + 1,
            localPlayerId
          )
        : run;
    const roomMessage =
      completed && result.playback.summaryLines.length > 0
        ? result.playback.summaryLines.join(" ")
        : get().roomMessage;

    set({
      run: settledRun,
      now: completed && run?.phase === "ticket_closed" ? now + 1 : now,
      resolutionPlayback: result.playback,
      matchResults: completed
        ? result.playback.matchResults
        : get().matchResults,
      ticketResolution: completed
        ? result.playback.ticketResolution
        : get().ticketResolution,
      roomMessage,
      feed: result.beat ? appendFeed(get().feed, result.beat.text) : get().feed,
      lastError: null
    });

    return result.beat;
  },
  accelerateResolution: () => {
    set({
      resolutionPlayback: accelerateResolutionPlayback(get().resolutionPlayback)
    });
  },
  skipResolution: () => {
    const { resolutionPlayback, run, now, localPlayerId } = get();

    if (!resolutionPlayback) {
      return;
    }

    let nextPlayback = resolutionPlayback;
    const beats: ResolutionBeat[] = [];

    while (nextPlayback.status !== "complete") {
      const result = advanceResolutionPlayback(nextPlayback);
      nextPlayback = result.playback;

      if (result.beat) {
        beats.push(result.beat);
      } else {
        break;
      }
    }

    const settledRun =
      run?.phase === "ticket_closed"
        ? settleActiveTicket(
            run,
            nextPlayback.ticketResolution.payout,
            now + 1,
            localPlayerId
          )
        : run;
    const roomMessage =
      nextPlayback.summaryLines.length > 0
        ? nextPlayback.summaryLines.join(" ")
        : get().roomMessage;

    set({
      run: settledRun,
      now: run?.phase === "ticket_closed" ? now + 1 : now,
      resolutionPlayback: nextPlayback,
      matchResults: nextPlayback.matchResults,
      ticketResolution: nextPlayback.ticketResolution,
      roomMessage,
      feed: appendFeed(
        get().feed,
        beats.map((beat) => beat.text)
      ),
      lastError: null
    });
  },
  payClosure: () => {
    const {
      run,
      now,
      equippedCabalaIds,
      upgradedCabalaIds,
      ownedCabalaIds,
      localPlayerId
    } = get();

    if (!run || run.phase !== "resolved") {
      return;
    }

    const activeCabalas = cabalasByIds(equippedCabalaIds, upgradedCabalaIds);
    const nextRun = advanceFecha(run, {
      teams: FICTIONAL_TEAMS,
      marketDefinitions: MARKET_DEFINITIONS,
      now: now + 5,
      cabalas: activeCabalas,
      playerId: localPlayerId,
      matchdayModifier: selectMatchdayModifier(run.seed, run.fecha + 1)
    });
    const advancedToNewFecha =
      nextRun.phase === "ticket_open" && nextRun.fecha !== run.fecha;
    const survivedBossDate = Boolean(run.currentMatchday.modifier?.boss);
    const lastEvent = nextRun.events.at(-1);
    const pendingCasaOffers = advancedToNewFecha
      ? generateCasaOffers({
          seed: nextRun.seed,
          fecha: nextRun.fecha,
          ownedCabalaIds,
          upgradedCabalaIds,
          count: 3
        })
      : [];
    const nextShopOfferIds = advancedToNewFecha
      ? buildShopOfferIds({
          seed: nextRun.seed,
          fecha: nextRun.fecha,
          reroll: 0,
          ownedCabalaIds,
          bossReward: survivedBossDate
        })
      : get().shopOfferIds;

    set({
      run: nextRun,
      now: now + 5,
      selectedMarketIds: [],
      selectedTicketMode: defaultTicketModeForFecha(nextRun.fecha),
      stake: Math.min(DEFAULT_STAKE, Math.max(1, Math.floor(nextRun.guita))),
      matchResults: nextRun.phase === "ticket_open" ? [] : get().matchResults,
      ticketResolution:
        nextRun.phase === "ticket_open" ? null : get().ticketResolution,
      resolutionPlayback: null,
      pendingCasaOffers,
      timerStartedAtMs: null,
      shopOfferIds: nextShopOfferIds,
      shopRerollCount: advancedToNewFecha ? 0 : get().shopRerollCount,
      activeSurface: advancedToNewFecha
        ? "offer"
        : nextRun.phase === "ticket_open"
          ? "terminal"
          : nextRun.phase === "failed"
            ? "terminal"
            : get().activeSurface,
      roomMessage: advancedToNewFecha
        ? "La Casa dejó tres sobres antes de soltar la próxima fecha."
        : nextRun.phase === "ticket_open"
          ? `Quedan ${nextRun.ticketAttempts.remaining} boletos para llegar al objetivo.`
          : (nextRun.failureReason ?? get().roomMessage),
      feed: appendFeed(
        get().feed,
        advancedToNewFecha
          ? [
              lastEvent?.message ?? "Objetivo de cierre revisado.",
              "La Casa ofrece tres salidas. Elegí una."
            ]
          : nextRun.phase === "ticket_open"
            ? (lastEvent?.message ??
              `Quedan ${nextRun.ticketAttempts.remaining} boletos.`)
            : (lastEvent?.message ?? "Objetivo de cierre revisado.")
      ),
      lastError:
        nextRun.phase === "failed" ? (nextRun.failureReason ?? null) : null
    });
  },
  chooseCasaOffer: (offerId) => {
    const {
      run,
      pendingCasaOffers,
      now,
      localPlayerId,
      upgradedCabalaIds,
      ownedCabalaIds,
      freeShopRerolls,
      temporaryShopDiscountRate,
      temporaryCabalas
    } = get();

    if (!run || run.phase !== "ticket_open") {
      return;
    }

    const offer = pendingCasaOffers.find(
      (casaOffer) => casaOffer.id === offerId
    );

    if (!offer) {
      set({ lastError: "La Casa retiró ese sobre." });
      return;
    }

    let nextRun = run;
    let nextFreeRerolls = freeShopRerolls;
    let nextShopDiscountRate = temporaryShopDiscountRate;
    let nextTemporaryCabalas = [...temporaryCabalas];
    let nextUpgradedCabalaIds = [...upgradedCabalaIds];
    let nextExtraInfoFecha = get().extraInfoFecha;
    const notes: string[] = [];

    for (const effect of offer.effects) {
      switch (effect.kind) {
        case "saldo_now":
          nextRun = {
            ...nextRun,
            guita: roundGuita(nextRun.guita + effect.amount)
          };
          notes.push(`+${effect.amount} saldo.`);
          break;
        case "next_shop_discount":
          nextShopDiscountRate = Math.max(
            nextShopDiscountRate,
            effect.discountRate
          );
          notes.push(`Shop -${Math.round(effect.discountRate * 100)}%.`);
          break;
        case "free_reroll":
          nextFreeRerolls += effect.count;
          notes.push("Un reroll queda gratis.");
          break;
        case "next_hard_market_payout":
          nextTemporaryCabalas = [
            ...nextTemporaryCabalas,
            createTemporaryHardMarketCabala(effect.multiplier)
          ];
          notes.push("Las cuotas difíciles quedan marcadas.");
          break;
        case "next_date_mufa_payout":
          nextTemporaryCabalas = [
            ...nextTemporaryCabalas,
            createTemporaryTicketPayoutCabala(effect.multiplier)
          ];
          notes.push("El próximo boleto paga más si pega.");
          break;
        case "clear_modifier":
          if (nextRun.currentMatchday.modifier) {
            notes.push(
              `${nextRun.currentMatchday.modifier.name} queda borrado.`
            );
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
            notes.push("No había marca: la Casa deja 15 saldo.");
          }
          break;
        case "upgrade_cabala": {
          const cabalaId = chooseUpgradeableCabala(
            ownedCabalaIds,
            nextUpgradedCabalaIds
          );

          if (cabalaId) {
            nextUpgradedCabalaIds = [...nextUpgradedCabalaIds, cabalaId];
            notes.push(`${cabalaLabel(cabalaId)} queda mejorada.`);
          } else {
            nextRun = {
              ...nextRun,
              guita: roundGuita(nextRun.guita + 20)
            };
            notes.push("No había cábala para subir: +20 saldo.");
          }
          break;
        }
        case "reveal_info":
          nextExtraInfoFecha = nextRun.fecha;
          notes.push("La pizarra muestra más detalle.");
          break;
      }
    }

    nextRun = appendRunAction(
      {
        ...nextRun,
        events: [
          ...nextRun.events,
          {
            at: now,
            type: "casa_offer_chosen",
            message: `Elegiste ${offer.title}. ${notes.join(" ")}`
          }
        ]
      },
      {
        type: "choose_casa_offer",
        offerId: offer.id,
        fecha: nextRun.fecha
      },
      now,
      localPlayerId
    );

    set({
      run: nextRun,
      upgradedCabalaIds: nextUpgradedCabalaIds,
      pendingCasaOffers: [],
      timerStartedAtMs: null,
      freeShopRerolls: nextFreeRerolls,
      temporaryShopDiscountRate: nextShopDiscountRate,
      temporaryCabalas: nextTemporaryCabalas,
      extraInfoFecha: nextExtraInfoFecha,
      activeSurface: "terminal",
      roomMessage: "La terminal vuelve a tomar boletos. La elección ya pesa.",
      feed: appendFeed(get().feed, nextRun.events.at(-1)?.message ?? ""),
      lastError: null
    });
  },
  buyCabala: (cabalaId) => {
    const {
      run,
      ownedCabalaIds,
      equippedCabalaIds,
      upgradedCabalaIds,
      temporaryShopDiscountRate,
      now,
      localPlayerId
    } = get();

    if (!run) {
      return;
    }

    if (ownedCabalaIds.includes(cabalaId)) {
      set({ lastError: "Esa cábala ya está en el cajón." });
      return;
    }

    const cabala = getCabalaById(CABALA_DEFINITIONS, cabalaId);

    if (!cabala) {
      set({ lastError: "La Casa escondió esa cábala." });
      return;
    }

    const activeCabalas = cabalasByIds(equippedCabalaIds, upgradedCabalaIds);
    const basePrice = calculateCabalaShopPrice(cabala.cost, activeCabalas);
    const price = applyTemporaryShopDiscount(
      basePrice,
      temporaryShopDiscountRate
    );
    const bonus = calculateCabalaPurchaseBonus(activeCabalas);

    if (run.guita < price) {
      set({ lastError: "No te da el saldo para esa cábala." });
      return;
    }

    const shouldAutoEquip = equippedCabalaIds.length < MAX_EQUIPPED_CABALAS;
    const buildTag = cabala.buildTags[0] ?? cabala.category;
    const identityMessage = `Ahora La Casa reparte más boletos de ${formatBuildTagForMessage(
      buildTag
    )}.`;
    let nextRun = appendRunAction(
      {
        ...run,
        guita: roundGuita(run.guita - price + bonus),
        events: [
          ...run.events,
          {
            at: now,
            type: "cabala_bought",
            message:
              bonus > 0
                ? `${cabala.name} comprada por ${price}; volvió ${bonus} de saldo raro. ${shouldAutoEquip ? "Queda activa. " : ""}${identityMessage}`
                : `${cabala.name} comprada por ${price}. ${shouldAutoEquip ? "Queda activa. " : ""}${identityMessage}`
          }
        ]
      },
      {
        type: "buy_cabala",
        cabalaId: cabala.id,
        price,
        bonus
      },
      now,
      localPlayerId
    );

    if (shouldAutoEquip) {
      nextRun = appendRunAction(
        nextRun,
        {
          type: "equip_cabala",
          cabalaId: cabala.id
        },
        now,
        localPlayerId
      );
    }

    set({
      run: nextRun,
      ownedCabalaIds: [...ownedCabalaIds, cabala.id],
      equippedCabalaIds: shouldAutoEquip
        ? [...equippedCabalaIds, cabala.id]
        : equippedCabalaIds,
      temporaryShopDiscountRate:
        temporaryShopDiscountRate > 0 ? 0 : temporaryShopDiscountRate,
      feed: appendFeed(get().feed, nextRun.events.at(-1)?.message ?? ""),
      lastError: null
    });
  },
  toggleEquipCabala: (cabalaId) => {
    const { run, ownedCabalaIds, equippedCabalaIds, now, localPlayerId } =
      get();

    if (!ownedCabalaIds.includes(cabalaId)) {
      set({ lastError: "Primero comprala, después la hacés trabajar." });
      return;
    }

    const cabala = getCabalaById(CABALA_DEFINITIONS, cabalaId);

    if (!cabala) {
      set({ lastError: "Esa cábala se perdió en el cajón." });
      return;
    }

    if (equippedCabalaIds.includes(cabalaId)) {
      set({
        equippedCabalaIds: equippedCabalaIds.filter((id) => id !== cabalaId),
        run: run
          ? appendRunAction(
              run,
              {
                type: "unequip_cabala",
                cabalaId
              },
              now,
              localPlayerId
            )
          : run,
        feed: appendFeed(get().feed, `${cabala.name} queda guardada.`),
        lastError: null
      });
      return;
    }

    if (equippedCabalaIds.length >= MAX_EQUIPPED_CABALAS) {
      set({
        lastError: "Cuatro cábalas activas. Más ya es ruido para la Casa."
      });
      return;
    }

    set({
      equippedCabalaIds: [...equippedCabalaIds, cabalaId],
      run: run
        ? appendRunAction(
            run,
            {
              type: "equip_cabala",
              cabalaId
            },
            now,
            localPlayerId
          )
        : run,
      feed: appendFeed(get().feed, `${cabala.name} queda activa.`),
      lastError: null
    });
  },
  upgradeCabala: (cabalaId) => {
    const { run, ownedCabalaIds, upgradedCabalaIds, now, localPlayerId } =
      get();

    if (!run) {
      return;
    }

    if (!ownedCabalaIds.includes(cabalaId)) {
      set({ lastError: "No podés mejorar una cábala que no tenés." });
      return;
    }

    if (!isCabalaUpgradeable(cabalaId)) {
      set({ lastError: "Esa cábala todavía no tiene mejora." });
      return;
    }

    if (upgradedCabalaIds.includes(cabalaId)) {
      set({ lastError: "Esa cábala ya está mejorada." });
      return;
    }

    const cabala = getCabalaById(CABALA_DEFINITIONS, cabalaId);

    if (!cabala) {
      set({ lastError: "La cábala se perdió en el cajón." });
      return;
    }

    const cost = calculateCabalaUpgradeCost(cabala);

    if (run.guita < cost) {
      set({ lastError: "No te da el saldo para mejorarla." });
      return;
    }

    const nextRun = appendRunAction(
      {
        ...run,
        guita: roundGuita(run.guita - cost),
        events: [
          ...run.events,
          {
            at: now,
            type: "cabala_upgraded",
            message: `${cabala.name} mejorada por ${cost}.`
          }
        ]
      },
      {
        type: "upgrade_cabala",
        cabalaId,
        cost
      },
      now,
      localPlayerId
    );

    set({
      run: nextRun,
      upgradedCabalaIds: [...upgradedCabalaIds, cabalaId],
      feed: appendFeed(get().feed, nextRun.events.at(-1)?.message ?? ""),
      lastError: null
    });
  },
  burnCabala: (cabalaId) => {
    const {
      run,
      ownedCabalaIds,
      equippedCabalaIds,
      upgradedCabalaIds,
      now,
      localPlayerId
    } = get();

    if (!run) {
      return;
    }

    if (!ownedCabalaIds.includes(cabalaId)) {
      set({ lastError: "No hay nada para quemar ahí." });
      return;
    }

    const cabala = getCabalaById(CABALA_DEFINITIONS, cabalaId);

    if (!cabala) {
      set({ lastError: "La cábala ya no existe en el cajón." });
      return;
    }

    const value = calculateCabalaBurnValue(cabala);
    const nextRun = appendRunAction(
      {
        ...run,
        guita: roundGuita(run.guita + value),
        events: [
          ...run.events,
          {
            at: now,
            type: "cabala_burned",
            message: `${cabala.name} quemada. Volvieron ${value} de saldo.`
          }
        ]
      },
      {
        type: "burn_cabala",
        cabalaId,
        value
      },
      now,
      localPlayerId
    );

    set({
      run: nextRun,
      ownedCabalaIds: ownedCabalaIds.filter((id) => id !== cabalaId),
      equippedCabalaIds: equippedCabalaIds.filter((id) => id !== cabalaId),
      upgradedCabalaIds: upgradedCabalaIds.filter((id) => id !== cabalaId),
      feed: appendFeed(get().feed, nextRun.events.at(-1)?.message ?? ""),
      lastError: null
    });
  },
  rerollShop: () => {
    const {
      run,
      equippedCabalaIds,
      upgradedCabalaIds,
      ownedCabalaIds,
      shopRerollCount,
      freeShopRerolls,
      now
    } = get();
    const { localPlayerId } = get();

    if (!run) {
      return;
    }

    const activeCabalas = cabalasByIds(equippedCabalaIds, upgradedCabalaIds);
    const price =
      freeShopRerolls > 0
        ? 0
        : calculateCabalaRerollCost(SHOP_REROLL_BASE_COST, activeCabalas);

    if (run.guita < price) {
      set({ lastError: "No alcanza ni para revolver el cajón." });
      return;
    }

    const nextReroll = shopRerollCount + 1;
    const shopOfferIds = buildShopOfferIds({
      seed: run.seed,
      fecha: run.fecha,
      reroll: nextReroll,
      ownedCabalaIds,
      bossReward: run.fecha === 4
    });
    const nextRun = appendRunAction(
      {
        ...run,
        guita: roundGuita(run.guita - price),
        events: [
          ...run.events,
          {
            at: now,
            type: "shop_rerolled",
            message:
              price === 0
                ? "Revolviste el cajón gratis."
                : `Revolviste el cajón por ${price} de saldo.`
          }
        ]
      },
      {
        type: "reroll_shop",
        reroll: nextReroll,
        cost: price
      },
      now,
      localPlayerId
    );

    set({
      run: nextRun,
      shopOfferIds,
      shopRerollCount: nextReroll,
      freeShopRerolls:
        freeShopRerolls > 0 ? freeShopRerolls - 1 : freeShopRerolls,
      feed: appendFeed(get().feed, nextRun.events.at(-1)?.message ?? ""),
      lastError: null
    });
  },
  toggleDebug: () => {
    set((state) => ({ debugOpen: !state.debugOpen }));
  },
  setRitualPulse: (active) => {
    set({ ritualPulse: active });
  },
  setActiveSurface: (surface) => {
    if (get().pendingCasaOffers.length > 0 && surface !== "offer") {
      set({
        activeSurface: "offer",
        roomMessage: "La Casa no larga la fecha hasta que elijas un sobre."
      });
      return;
    }

    set({ activeSurface: surface });
  },
  interactWithRoom: (interactionId) => {
    const { run, now, localPlayerId, pendingCasaOffers } = get();
    const definition = getInteractableDefinition(interactionId);
    const runWithAction = run
      ? appendRunAction(
          run,
          {
            type: "room_interact",
            interactionId
          },
          now,
          localPlayerId
        )
      : run;

    if (!run && interactionId !== "terminal") {
      set({ roomMessage: definition.flavor });
      return;
    }

    if (!run && interactionId === "terminal") {
      set({
        roomMessage: "La terminal no te toma nada hasta arrancar la corrida."
      });
      return;
    }

    if (pendingCasaOffers.length > 0) {
      set({
        run: runWithAction,
        activeSurface: "offer",
        roomMessage: "La Casa golpea el vidrio: primero elegí un sobre."
      });
      return;
    }

    switch (interactionId) {
      case "terminal":
        set({
          run: runWithAction,
          activeSurface: "terminal",
          roomMessage: "Terminal abierta. Armá el boleto y no te duermas."
        });
        return;
      case "shop":
        set({
          run: runWithAction,
          activeSurface: "shop",
          roomMessage: "El cajón de cábalas raspa, pero abre."
        });
        return;
      case "crt":
        set({
          run: runWithAction,
          activeSurface: "feed",
          roomMessage: "El CRT tira el feed con lluvia y olor a cable."
        });
        return;
      case "phone":
        set({
          run: runWithAction,
          activeSurface: "terminal",
          roomMessage:
            "La Casa dice: cerrá con criterio; si el cierre te agarra mirando, no llames."
        });
        return;
      case "door":
        set({
          run: runWithAction,
          activeSurface: "terminal",
          roomMessage: "La puerta no cede. Cerrada por deuda, mufa y mala fe."
        });
        return;
      case "printer":
      case "fixtureBoard":
      case "altar":
      case "radio":
        set({
          run: runWithAction,
          activeSurface: "terminal",
          roomMessage: definition.flavor
        });
        return;
    }
  }
}));

export function getSelectedMarkets(
  run: RunState | null,
  selectedMarketIds: readonly string[]
): readonly MarketOption[] {
  if (!run) {
    return [];
  }

  return findMarketsById(run, selectedMarketIds);
}

export function getCabalasByIds(
  cabalaIds: readonly string[]
): readonly CabalaDefinition[] {
  return cabalasByIds(cabalaIds);
}

export function getEffectiveCabalasByIds(
  cabalaIds: readonly string[],
  upgradedCabalaIds: readonly string[]
): readonly CabalaDefinition[] {
  return cabalasByIds(cabalaIds, upgradedCabalaIds);
}

export function getShopRerollBaseCost(): number {
  return SHOP_REROLL_BASE_COST;
}

function findMarketsById(
  run: RunState,
  marketIds: readonly string[]
): readonly MarketOption[] {
  const marketLookup = new Map(
    run.currentMatchday.matches.flatMap((match) =>
      match.markets.map((market) => [market.id, market])
    )
  );

  return marketIds
    .map((marketId) => marketLookup.get(marketId))
    .filter((market): market is MarketOption => market !== undefined);
}

function appendFeed(
  currentFeed: readonly FeedEntry[],
  entries: string | readonly string[]
): readonly FeedEntry[] {
  const nextEntries: readonly string[] =
    typeof entries === "string" ? [entries] : entries;
  const lastIndex = currentFeed.reduce((highestIndex, entry) => {
    const [, rawIndex] = entry.id.split("-");
    const parsedIndex = Number(rawIndex);

    return Number.isFinite(parsedIndex)
      ? Math.max(highestIndex, parsedIndex)
      : highestIndex;
  }, -1);

  return [
    ...currentFeed,
    ...nextEntries.map((text, index) => ({
      id: `feed-${lastIndex + index + 1}`,
      text
    }))
  ].slice(-12);
}

interface BuildShopOfferIdsInput {
  readonly seed: string;
  readonly fecha: number;
  readonly reroll: number;
  readonly ownedCabalaIds: readonly string[];
  readonly bossReward?: boolean;
}

function buildShopOfferIds(input: BuildShopOfferIdsInput): readonly string[] {
  const offers = generateCabalaShopOffers({
    seed: input.seed,
    fecha: input.fecha,
    reroll: input.reroll,
    allCabalas: CABALA_DEFINITIONS,
    ownedIds: input.ownedCabalaIds,
    count: SHOP_OFFER_COUNT
  });

  if (input.bossReward) {
    return prioritizeBossReward(offers, input.ownedCabalaIds).map(
      (cabala) => cabala.id
    );
  }

  if (
    offers.some((cabala) => cabala.cost <= FIRST_SHOP_CHEAP_PRICE) ||
    input.reroll > 0
  ) {
    return prioritizeCheapOffer(offers).map((cabala) => cabala.id);
  }

  const ownedIds = new Set(input.ownedCabalaIds);
  const cheapCabala = [...CABALA_DEFINITIONS]
    .filter((cabala) => !ownedIds.has(cabala.id))
    .sort((left, right) => left.cost - right.cost)[0];

  if (!cheapCabala) {
    return prioritizeCheapOffer(offers).map((cabala) => cabala.id);
  }

  return prioritizeCheapOffer([
    ...offers.slice(0, SHOP_OFFER_COUNT - 1),
    cheapCabala
  ]).map((cabala) => cabala.id);
}

function prioritizeCheapOffer(
  offers: readonly CabalaDefinition[]
): readonly CabalaDefinition[] {
  return [...offers].sort((left, right) => left.cost - right.cost);
}

function prioritizeBossReward(
  offers: readonly CabalaDefinition[],
  ownedCabalaIds: readonly string[]
): readonly CabalaDefinition[] {
  const ownedIds = new Set(ownedCabalaIds);
  const rareReward = [...CABALA_DEFINITIONS]
    .filter((cabala) => !ownedIds.has(cabala.id) && cabala.rarity !== "comun")
    .sort(
      (left, right) => rarityRank(right.rarity) - rarityRank(left.rarity)
    )[0];

  if (!rareReward || offers.some((cabala) => cabala.id === rareReward.id)) {
    return offers.slice(0, SHOP_OFFER_COUNT);
  }

  return [rareReward, ...offers.slice(0, SHOP_OFFER_COUNT - 1)];
}

function rarityRank(rarity: CabalaDefinition["rarity"]): number {
  return (
    {
      comun: 0,
      rara: 1,
      epica: 2,
      maldita: 3
    }[rarity] ?? 0
  );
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

function ticketModeIsUnlocked(
  mode: TicketMode,
  cabalas: readonly CabalaDefinition[]
): boolean {
  if (mode !== "seguro") {
    return true;
  }

  return cabalas.some(
    (cabala) =>
      cabala.category === "ticket_insurance" ||
      cabala.buildTags.includes("seguro")
  );
}

function applyTemporaryShopDiscount(
  basePrice: number,
  discountRate: number
): number {
  return Math.max(1, roundGuita(basePrice * (1 - Math.max(0, discountRate))));
}

function createTemporaryHardMarketCabala(multiplier: number): CabalaDefinition {
  return {
    id: `casa-rojo-paga-${multiplier}`,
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
    id: `casa-mufa-paga-${multiplier}`,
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

function cabalaLabel(cabalaId: string): string {
  return getCabalaById(CABALA_DEFINITIONS, cabalaId)?.name ?? cabalaId;
}

function formatBuildTagForMessage(tag: string): string {
  if (tag === "90+") {
    return "90+";
  }

  return tag.toUpperCase();
}

function buildResolutionPlayback(
  run: RunState,
  activeCabalas: readonly CabalaDefinition[]
): ResolutionPlaybackState {
  if (run.phase !== "ticket_closed" || !run.activeTicket) {
    throw new Error("No hay boleto cerrado para armar la resolución.");
  }

  const rawMatchResults = resolveMatchday(run.currentMatchday);
  const ticketResolution = resolveTicket(
    run.activeTicket,
    rawMatchResults,
    activeCabalas,
    {
      matchdayModifier: run.currentMatchday.modifier,
      matches: run.currentMatchday.matches
    }
  );

  return createResolutionPlayback({
    matchday: run.currentMatchday,
    teams: FICTIONAL_TEAMS,
    ticketResolution,
    balanceAfterStake: run.guita,
    closureTarget: run.closure.targetGuita
  });
}
