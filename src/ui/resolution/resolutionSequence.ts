import { getTeamByIdOrThrow } from "../../game/core/teams";

import type { Match, Matchday } from "../../game/core/matches";
import type { MatchResult, TicketResolution } from "../../game/core/resolve";
import type { Team } from "../../game/core/teams";
import type { TicketLeg } from "../../game/core/tickets";
import type { CabinaSound } from "../audio/audioManager";

export type TicketLegStatus =
  "pending" | "alive" | "won" | "lost" | "rescued" | "void";

export type ResolutionBeatKind =
  | "setup"
  | "shuffle"
  | "card"
  | "goal"
  | "near_miss"
  | "var"
  | "late"
  | "cabala"
  | "summary";

export type TicketLegImpact = "none" | "alive" | "improved" | "won" | "failed";

export interface TicketLegProgressView {
  readonly current: number;
  readonly target: number;
  readonly meter: number;
  readonly text: string;
  readonly detail: string;
  readonly impact: TicketLegImpact;
}

export interface TicketLegStatusView {
  readonly legId: string;
  readonly status: TicketLegStatus;
  readonly note?: string;
  readonly progress?: TicketLegProgressView;
}

export interface TicketLegStatusUpdate {
  readonly legId: string;
  readonly status: TicketLegStatus;
  readonly note?: string;
  readonly progress?: TicketLegProgressView;
}

export interface ResolutionMatchState {
  readonly matchId: string;
  readonly minute: number;
  readonly homeShort: string;
  readonly awayShort: string;
  readonly homeGoals: number;
  readonly awayGoals: number;
}

export interface ResolutionBeat {
  readonly id: string;
  readonly text: string;
  readonly kind: ResolutionBeatKind;
  readonly eventTitle?: string;
  readonly eventIcon?: string;
  readonly matchState?: ResolutionMatchState;
  readonly affectedLegIds?: readonly string[];
  readonly delayMs: number;
  readonly sound?: CabinaSound;
  readonly pulse?: boolean;
  readonly legUpdates?: readonly TicketLegStatusUpdate[];
  readonly summaryLines?: readonly string[];
}

export interface ResolutionPlaybackState {
  readonly status: "playing" | "complete";
  readonly speed: "normal" | "fast";
  readonly beats: readonly ResolutionBeat[];
  readonly visibleBeatIds: readonly string[];
  readonly currentBeatIndex: number;
  readonly legStatuses: readonly TicketLegStatusView[];
  readonly summaryLines: readonly string[];
  readonly ticketResolution: TicketResolution;
  readonly matchResults: readonly MatchResult[];
  readonly finalBalance: number;
  readonly closureTarget: number;
}

export interface CreateResolutionPlaybackInput {
  readonly matchday: Matchday;
  readonly teams: readonly Team[];
  readonly ticketResolution: TicketResolution;
  readonly balanceAfterStake: number;
  readonly closureTarget: number;
}

export interface ResolutionAdvanceResult {
  readonly playback: ResolutionPlaybackState;
  readonly beat: ResolutionBeat | null;
}

export function createResolutionPlayback(
  input: CreateResolutionPlaybackInput
): ResolutionPlaybackState {
  const beats = buildResolutionBeats(input);
  const legStatuses = input.ticketResolution.ticket.legs.map((leg) => ({
    legId: leg.id,
    status: "pending" as const,
    progress: buildLegProgress({
      leg,
      score: { home: 0, away: 0 },
      cards: 0,
      lateGoalHit: false,
      minute: 0,
      final: false,
      ticketResolution: input.ticketResolution
    })
  }));

  return {
    status: "playing",
    speed: "normal",
    beats,
    visibleBeatIds: [],
    currentBeatIndex: 0,
    legStatuses,
    summaryLines: [],
    ticketResolution: input.ticketResolution,
    matchResults: input.ticketResolution.adjustedMatchResults,
    finalBalance: input.balanceAfterStake + input.ticketResolution.payout,
    closureTarget: input.closureTarget
  };
}

export function advanceResolutionPlayback(
  playback: ResolutionPlaybackState
): ResolutionAdvanceResult {
  if (
    playback.status === "complete" ||
    playback.currentBeatIndex >= playback.beats.length
  ) {
    return {
      playback: {
        ...playback,
        status: "complete"
      },
      beat: null
    };
  }

  const beat = playback.beats[playback.currentBeatIndex];
  const nextLegStatuses = applyLegUpdates(
    playback.legStatuses,
    beat.legUpdates ?? []
  );
  const nextSummaryLines = beat.summaryLines ?? playback.summaryLines;
  const nextIndex = playback.currentBeatIndex + 1;

  return {
    beat,
    playback: {
      ...playback,
      status: nextIndex >= playback.beats.length ? "complete" : "playing",
      visibleBeatIds: [...playback.visibleBeatIds, beat.id],
      currentBeatIndex: nextIndex,
      legStatuses: nextLegStatuses,
      summaryLines: nextSummaryLines
    }
  };
}

export function accelerateResolutionPlayback(
  playback: ResolutionPlaybackState | null
): ResolutionPlaybackState | null {
  if (!playback || playback.status === "complete") {
    return playback;
  }

  return {
    ...playback,
    speed: "fast"
  };
}

export function getNextResolutionDelay(
  playback: ResolutionPlaybackState
): number {
  const nextBeat = playback.beats[playback.currentBeatIndex];

  if (!nextBeat) {
    return 0;
  }

  const multiplier = playback.speed === "fast" ? 0.22 : 1;

  return Math.max(90, Math.round(nextBeat.delayMs * multiplier));
}

function buildResolutionBeats(
  input: CreateResolutionPlaybackInput
): readonly ResolutionBeat[] {
  const selectedMatchIds = new Set(
    input.ticketResolution.ticket.legs.map((leg) => leg.matchId)
  );
  const resultByMatchId = new Map(
    input.ticketResolution.adjustedMatchResults.map((result) => [
      result.matchId,
      result
    ])
  );
  const beats: ResolutionBeat[] = [
    createBeat({
      id: "setup-1",
      kind: "setup",
      text: "La máquina traga el boleto. La Casa mira.",
      eventTitle: "BOLETO",
      eventIcon: "▰",
      delayMs: 620,
      sound: "terminalClick",
      pulse: true
    })
  ];

  for (const match of input.matchday.matches) {
    if (!selectedMatchIds.has(match.id)) {
      continue;
    }

    const result = resultByMatchId.get(match.id);

    if (!result) {
      continue;
    }

    const homeTeam = getTeamByIdOrThrow(input.teams, match.homeTeamId);
    const awayTeam = getTeamByIdOrThrow(input.teams, match.awayTeamId);
    const legs = input.ticketResolution.ticket.legs.filter(
      (leg) => leg.matchId === match.id
    );

    beats.push(
      ...buildMatchBeats({
        match,
        result,
        homeTeam,
        awayTeam,
        legs,
        ticketResolution: input.ticketResolution,
        bossActive: Boolean(input.matchday.modifier?.boss)
      })
    );
  }

  for (const note of input.ticketResolution.cabalaNotes) {
    beats.push(
      createBeat({
        id: `cabala-${beats.length}`,
        kind: "cabala",
        text: `Cábala: ${note}`,
        delayMs: 520,
        sound: "terminalClick",
        pulse: true
      })
    );
  }

  const summaryLines = buildSummaryLines(input);

  beats.push(
    createBeat({
      id: "summary-final",
      kind: "summary",
      text: summaryLines.join(" "),
      delayMs: 760,
      sound: input.ticketResolution.payout > 0 ? "success" : "fail",
      pulse: true,
      summaryLines
    })
  );

  return beats;
}

interface BuildMatchBeatsInput {
  readonly match: Match;
  readonly result: MatchResult;
  readonly homeTeam: Team;
  readonly awayTeam: Team;
  readonly legs: readonly TicketLeg[];
  readonly ticketResolution: TicketResolution;
  readonly bossActive: boolean;
}

function buildMatchBeats(
  input: BuildMatchBeatsInput
): readonly ResolutionBeat[] {
  const beats: ResolutionBeat[] = [];
  const score = {
    home: 0,
    away: 0
  };
  let shownCards = 0;
  let lateGoalHit = false;
  const hasLateLeg = input.legs.some(
    (leg) => leg.marketType === "goal_after_80"
  );
  const matchLabel = `${input.homeTeam.shortName} vs ${input.awayTeam.shortName}`;
  const goalEvents = buildGoalEvents(input.result);

  beats.push(
    createBeat({
      id: `${input.match.id}-kickoff`,
      kind: "setup",
      text: `0’ ${matchLabel}. Rueda la fecha.`,
      eventTitle: input.bossActive ? "JEFE" : "INICIO",
      eventIcon: input.bossActive ? "!" : "●",
      matchState: matchState(input, 0, score),
      affectedLegIds: input.legs.map((leg) => leg.id),
      delayMs: 560,
      legUpdates: buildInterimUpdates({
        legs: input.legs,
        score,
        cards: shownCards,
        lateGoalHit,
        minute: 0,
        final: false,
        ticketResolution: input.ticketResolution
      })
    })
  );

  if (input.result.cards > 0) {
    shownCards = Math.min(1, input.result.cards);
    beats.push(
      createBeat({
        id: `${input.match.id}-card-12`,
        kind: "card",
        text: "12’ Amarilla tempranera. El partido ya muestra los dientes.",
        eventTitle: "TARJETA",
        eventIcon: "▰",
        matchState: matchState(input, 12, score),
        affectedLegIds: input.legs.map((leg) => leg.id),
        delayMs: 660,
        sound: "terminalClick",
        legUpdates: buildInterimUpdates({
          legs: input.legs,
          score,
          cards: shownCards,
          lateGoalHit,
          minute: 12,
          final: false,
          ticketResolution: input.ticketResolution
        })
      })
    );
  }

  const firstGoal = goalEvents[0];

  if (firstGoal) {
    beats.push(
      createBeat({
        id: `${input.match.id}-shuffle-${firstGoal.minute}`,
        kind: "shuffle",
        text: `${formatMinute(firstGoal.minute)} La máquina mezcla la jugada...`,
        eventTitle: "REVELANDO",
        eventIcon: "???",
        matchState: matchState(input, firstGoal.minute, score),
        affectedLegIds: input.legs.map((leg) => leg.id),
        delayMs: firstGoal.late ? 520 : 360,
        sound: "terminalClick",
        pulse: true,
        legUpdates: buildInterimUpdates({
          legs: input.legs,
          score,
          cards: shownCards,
          lateGoalHit,
          minute: firstGoal.minute,
          final: false,
          ticketResolution: input.ticketResolution
        })
      })
    );
    applyGoalToScore(score, firstGoal.side);
    lateGoalHit = lateGoalHit || firstGoal.late;
    beats.push(
      createBeat({
        id: `${input.match.id}-goal-${firstGoal.minute}`,
        kind: firstGoal.late ? "late" : "goal",
        text: `${formatMinute(firstGoal.minute)} GOL ${goalSideLabel(
          firstGoal.side
        )}. ${score.home}-${score.away}.`,
        eventTitle: firstGoal.late ? "GOL 80+" : "GOL",
        eventIcon: "⚽",
        matchState: matchState(input, firstGoal.minute, score),
        affectedLegIds: input.legs.map((leg) => leg.id),
        delayMs: firstGoal.late ? 920 : 760,
        sound: firstGoal.late ? "lateGoal" : "terminalClick",
        pulse: firstGoal.late,
        legUpdates: buildInterimUpdates({
          legs: input.legs,
          score,
          cards: shownCards,
          lateGoalHit,
          minute: firstGoal.minute,
          final: false,
          ticketResolution: input.ticketResolution
        })
      })
    );
  } else {
    beats.push(
      createBeat({
        id: `${input.match.id}-near-44`,
        kind: "near_miss",
        text: "44’ Palo. La Casa se ríe bajito.",
        eventTitle: "PALO",
        eventIcon: "!",
        matchState: matchState(input, 44, score),
        affectedLegIds: input.legs.map((leg) => leg.id),
        delayMs: 720,
        sound: "terminalClick",
        legUpdates: buildInterimUpdates({
          legs: input.legs,
          score,
          cards: shownCards,
          lateGoalHit,
          minute: 44,
          final: false,
          ticketResolution: input.ticketResolution
        })
      })
    );
  }

  const remainingNonLateGoals = goalEvents.filter(
    (goalEvent, index) => index > 0 && !goalEvent.late
  );

  if (remainingNonLateGoals.length > 0 || input.result.totalGoals <= 1) {
    beats.push(
      createBeat({
        id: `${input.match.id}-var-shuffle-58`,
        kind: "shuffle",
        text: "58’ La máquina baraja el VAR...",
        eventTitle: "REVISIÓN",
        eventIcon: "VAR",
        matchState: matchState(input, 58, score),
        affectedLegIds: input.legs.map((leg) => leg.id),
        delayMs: 420,
        sound: "terminalClick",
        pulse: true,
        legUpdates: buildInterimUpdates({
          legs: input.legs,
          score,
          cards: shownCards,
          lateGoalHit,
          minute: 58,
          final: false,
          ticketResolution: input.ticketResolution,
          noteOverride: "VAR revisa"
        })
      }),
      createBeat({
        id: `${input.match.id}-var-58`,
        kind: "var",
        text: "58’ VAR revisando...",
        eventTitle: "VAR",
        eventIcon: "VAR",
        matchState: matchState(input, 58, score),
        affectedLegIds: input.legs.map((leg) => leg.id),
        delayMs: 840,
        sound: "terminalClick",
        pulse: true,
        legUpdates: buildInterimUpdates({
          legs: input.legs,
          score,
          cards: shownCards,
          lateGoalHit,
          minute: 58,
          final: false,
          ticketResolution: input.ticketResolution,
          noteOverride: "VAR pendiente"
        })
      })
    );
  }

  if (remainingNonLateGoals.length === 0 && input.result.totalGoals <= 1) {
    beats.push(
      createBeat({
        id: `${input.match.id}-var-60`,
        kind: "var",
        text: "60’ Gol anulado. El boleto sigue en el aire.",
        eventTitle: "ANULADO",
        eventIcon: "VAR",
        matchState: matchState(input, 60, score),
        affectedLegIds: input.legs.map((leg) => leg.id),
        delayMs: 700,
        sound: "fail",
        pulse: true,
        legUpdates: buildInterimUpdates({
          legs: input.legs,
          score,
          cards: shownCards,
          lateGoalHit,
          minute: 60,
          final: false,
          ticketResolution: input.ticketResolution,
          noteOverride: "VAR anuló"
        })
      })
    );
  }

  for (const goalEvent of remainingNonLateGoals) {
    applyGoalToScore(score, goalEvent.side);
    beats.push(
      createBeat({
        id: `${input.match.id}-goal-${goalEvent.minute}`,
        kind: "goal",
        text: `${formatMinute(goalEvent.minute)} Gol ${goalSideLabel(
          goalEvent.side
        )}. ${score.home}-${score.away}.`,
        eventTitle: "GOL",
        eventIcon: "⚽",
        matchState: matchState(input, goalEvent.minute, score),
        affectedLegIds: input.legs.map((leg) => leg.id),
        delayMs: 720,
        sound: "terminalClick",
        legUpdates: buildInterimUpdates({
          legs: input.legs,
          score,
          cards: shownCards,
          lateGoalHit,
          minute: goalEvent.minute,
          final: false,
          ticketResolution: input.ticketResolution
        })
      })
    );
  }

  if (input.result.cards >= 5) {
    shownCards = input.result.cards;
    beats.push(
      createBeat({
        id: `${input.match.id}-cards-76`,
        kind: "card",
        text:
          input.result.cards >= 7
            ? "76’ Roja. El partido se parte."
            : "76’ Quinta amarilla. El árbitro se hace protagonista.",
        eventTitle: input.result.cards >= 7 ? "ROJA" : "TARJETA",
        eventIcon: "▰",
        matchState: matchState(input, 76, score),
        affectedLegIds: input.legs.map((leg) => leg.id),
        delayMs: 760,
        sound: "terminalClick",
        legUpdates: buildInterimUpdates({
          legs: input.legs,
          score,
          cards: shownCards,
          lateGoalHit,
          minute: 76,
          final: false,
          ticketResolution: input.ticketResolution
        })
      })
    );
  }

  const lateGoal = goalEvents.find((goalEvent) => goalEvent.late);

  if (hasLateLeg || lateGoal) {
    beats.push(
      createBeat({
        id: `${input.match.id}-late-build`,
        kind: "late",
        text: "90+6’ Centro al área...",
        eventTitle: "90+",
        eventIcon: "◷",
        matchState: matchState(input, 96, score),
        affectedLegIds: input.legs.map((leg) => leg.id),
        delayMs: 980,
        sound: "terminalClick",
        pulse: true
      }),
      createBeat({
        id: `${input.match.id}-late-shuffle`,
        kind: "shuffle",
        text: "90+6’ La máquina sacude el boleto...",
        eventTitle: "REVELANDO",
        eventIcon: "???",
        matchState: matchState(input, 96, score),
        affectedLegIds: input.legs.map((leg) => leg.id),
        delayMs: 520,
        sound: "terminalClick",
        pulse: true,
        legUpdates: buildInterimUpdates({
          legs: input.legs,
          score,
          cards: shownCards,
          lateGoalHit,
          minute: 96,
          final: false,
          ticketResolution: input.ticketResolution
        })
      })
    );

    if (lateGoal) {
      applyGoalToScore(score, lateGoal.side);
      lateGoalHit = true;
      beats.push(
        createBeat({
          id: `${input.match.id}-late-goal`,
          kind: "late",
          text: "90+7’ GOL. La cabina pega un salto.",
          eventTitle: "GOL 80+",
          eventIcon: "⚽",
          matchState: matchState(input, lateGoal.minute, score),
          affectedLegIds: input.legs.map((leg) => leg.id),
          delayMs: 1080,
          sound: "lateGoal",
          pulse: true,
          legUpdates: buildInterimUpdates({
            legs: input.legs,
            score,
            cards: shownCards,
            lateGoalHit,
            minute: lateGoal.minute,
            final: false,
            ticketResolution: input.ticketResolution
          })
        })
      );
    } else {
      beats.push(
        createBeat({
          id: `${input.match.id}-late-miss`,
          kind: "late",
          text: "90+7’ La pelota se pierde. No hubo milagro tarde.",
          eventTitle: "NO LLEGÓ",
          eventIcon: "◷",
          matchState: matchState(input, 97, score),
          affectedLegIds: input.legs.map((leg) => leg.id),
          delayMs: 980,
          sound: "fail",
          pulse: true,
          legUpdates: buildInterimUpdates({
            legs: input.legs,
            score,
            cards: shownCards,
            lateGoalHit,
            minute: 97,
            final: false,
            ticketResolution: input.ticketResolution
          })
        })
      );
    }
  }

  beats.push(
    createBeat({
      id: `${input.match.id}-fulltime`,
      kind: "summary",
      text: `Final ${matchLabel}: ${input.result.homeGoals}-${input.result.awayGoals}, ${input.result.cards} tarjetas.`,
      eventTitle: "FINAL",
      eventIcon: "FIN",
      matchState: matchState(input, 90, {
        home: input.result.homeGoals,
        away: input.result.awayGoals
      }),
      affectedLegIds: input.legs.map((leg) => leg.id),
      delayMs: 780,
      legUpdates: buildFinalUpdates({
        legs: input.legs,
        score: {
          home: input.result.homeGoals,
          away: input.result.awayGoals
        },
        cards: input.result.cards,
        lateGoalHit: input.result.lateGoalMinute !== undefined,
        minute: 90,
        ticketResolution: input.ticketResolution
      })
    })
  );

  return beats;
}

interface GoalEvent {
  readonly minute: number;
  readonly side: "home" | "away";
  readonly late: boolean;
}

function buildGoalEvents(result: MatchResult): readonly GoalEvent[] {
  const lateSide = getLateGoalSide(result);
  const homeGoals = Math.max(
    0,
    result.homeGoals - (lateSide === "home" ? 1 : 0)
  );
  const awayGoals = Math.max(
    0,
    result.awayGoals - (lateSide === "away" ? 1 : 0)
  );
  const sides: Array<"home" | "away"> = [];
  const homeFirst = result.homeGoals >= result.awayGoals;

  for (let index = 0; index < Math.max(homeGoals, awayGoals); index += 1) {
    if (homeFirst) {
      if (index < homeGoals) {
        sides.push("home");
      }

      if (index < awayGoals) {
        sides.push("away");
      }
    } else {
      if (index < awayGoals) {
        sides.push("away");
      }

      if (index < homeGoals) {
        sides.push("home");
      }
    }
  }

  const normalMinutes = [27, 53, 71, 82, 87];
  const events = sides.map((side, index) => ({
    minute: normalMinutes[index] ?? 87,
    side,
    late: false
  }));

  if (lateSide) {
    events.push({
      minute: result.lateGoalMinute ?? 96,
      side: lateSide,
      late: true
    });
  }

  return events.sort((left, right) => left.minute - right.minute);
}

function getLateGoalSide(result: MatchResult): "home" | "away" | null {
  if (result.lateGoalMinute === undefined || result.totalGoals === 0) {
    return null;
  }

  if (result.homeGoals > result.awayGoals) {
    return "home";
  }

  if (result.awayGoals > result.homeGoals) {
    return "away";
  }

  return result.homeGoals >= result.awayGoals ? "home" : "away";
}

function buildInterimUpdates(input: {
  readonly legs: readonly TicketLeg[];
  readonly score: { readonly home: number; readonly away: number };
  readonly cards: number;
  readonly lateGoalHit: boolean;
  readonly minute: number;
  readonly final: boolean;
  readonly ticketResolution: TicketResolution;
  readonly noteOverride?: string;
}): readonly TicketLegStatusUpdate[] {
  if (input.final) {
    return buildFinalUpdates({
      legs: input.legs,
      score: input.score,
      cards: input.cards,
      lateGoalHit: input.lateGoalHit,
      minute: input.minute,
      ticketResolution: input.ticketResolution
    });
  }

  return input.legs.map((leg) => {
    const progress = buildLegProgress({
      leg,
      score: input.score,
      cards: input.cards,
      lateGoalHit: input.lateGoalHit,
      minute: input.minute,
      final: false,
      ticketResolution: input.ticketResolution
    });

    return {
      legId: leg.id,
      status: statusFromProgress(progress),
      note: input.noteOverride ?? progress.detail,
      progress
    };
  });
}

function buildFinalUpdates(input: {
  readonly legs: readonly TicketLeg[];
  readonly score: { readonly home: number; readonly away: number };
  readonly cards: number;
  readonly lateGoalHit: boolean;
  readonly minute: number;
  readonly ticketResolution: TicketResolution;
}): readonly TicketLegStatusUpdate[] {
  return input.legs.map((leg) => {
    const legResult = input.ticketResolution.legResults.find(
      (result) => result.leg.id === leg.id
    );
    const progress = buildLegProgress({
      leg,
      score: input.score,
      cards: input.cards,
      lateGoalHit: input.lateGoalHit,
      minute: input.minute,
      final: true,
      ticketResolution: input.ticketResolution
    });

    if (!legResult) {
      return {
        legId: leg.id,
        status: "void" as const,
        note: "Sin dato",
        progress
      };
    }

    if (
      !legResult.won &&
      input.ticketResolution.payout > 0 &&
      input.ticketResolution.cabalaNotes.some((note) => note.includes("VOID"))
    ) {
      return {
        legId: leg.id,
        status: "void" as const,
        note: "VOID",
        progress
      };
    }

    if (!legResult.won && input.ticketResolution.modeOutcome.protectedFailure) {
      return {
        legId: leg.id,
        status: "rescued" as const,
        note: "RESCATE",
        progress: {
          ...progress,
          detail: "Seguro usado",
          impact: "alive"
        }
      };
    }

    return {
      legId: leg.id,
      status: legResult.won ? ("won" as const) : ("lost" as const),
      note: legResult.won ? "Pegó" : "Se cayó",
      progress
    };
  });
}

function buildSummaryLines(
  input: CreateResolutionPlaybackInput
): readonly string[] {
  const finalBalance = formatMoney(
    input.balanceAfterStake + input.ticketResolution.payout
  );
  const hits = input.ticketResolution.modeOutcome.hits;
  const total = input.ticketResolution.modeOutcome.totalLegs;
  const hitClosure = finalBalance >= input.closureTarget;
  const missing = formatMoney(Math.max(0, input.closureTarget - finalBalance));
  const tier = input.ticketResolution.modeOutcome.tier;
  const payout = formatMoney(input.ticketResolution.payout);
  const payoutLine =
    tier?.kind === "covered" ||
    tier?.kind === "recovery" ||
    input.ticketResolution.modeOutcome.protectedFailure
      ? `Rescate +${payout}`
      : `Cobro +${payout}`;

  return [
    `${hits}/${total} pegó`,
    payoutLine,
    `Saldo ${input.balanceAfterStake} → ${finalBalance}`,
    hitClosure ? "Objetivo alcanzado" : `Faltan ${missing}`
  ];
}

function applyLegUpdates(
  currentStatuses: readonly TicketLegStatusView[],
  updates: readonly TicketLegStatusUpdate[]
): readonly TicketLegStatusView[] {
  if (updates.length === 0) {
    return currentStatuses;
  }

  const updateByLegId = new Map(
    updates.map((update) => [update.legId, update])
  );

  return currentStatuses.map((currentStatus) => {
    const update = updateByLegId.get(currentStatus.legId);

    if (!update) {
      return currentStatus;
    }

    return {
      legId: currentStatus.legId,
      status:
        isTerminalStatus(currentStatus.status) && update.status === "alive"
          ? currentStatus.status
          : update.status,
      note: update.note,
      progress: update.progress ?? currentStatus.progress
    };
  });
}

function buildLegProgress(input: {
  readonly leg: TicketLeg;
  readonly score: { readonly home: number; readonly away: number };
  readonly cards: number;
  readonly lateGoalHit: boolean;
  readonly minute: number;
  readonly final: boolean;
  readonly ticketResolution: TicketResolution;
}): TicketLegProgressView {
  const totalGoals = input.score.home + input.score.away;
  const finalWon =
    input.ticketResolution.legResults.find(
      (legResult) => legResult.leg.id === input.leg.id
    )?.won ?? false;

  switch (input.leg.marketType) {
    case "over_4_5_cards":
      return progress({
        current: Math.min(input.cards, 5),
        target: 5,
        text: `Tarj ${input.cards}/5`,
        detail:
          input.cards >= 5
            ? "Llegó la quinta"
            : input.final
              ? "Faltaron tarjetas"
              : "Sigue sumando",
        impact: terminalImpact(input.final, finalWon, input.cards >= 5)
      });
    case "over_2_5_goals":
      return progress({
        current: Math.min(totalGoals, 3),
        target: 3,
        text: `Goles ${totalGoals}/3`,
        detail:
          totalGoals >= 3
            ? "Ya hay 3 goles"
            : input.final
              ? "No llegó al over"
              : "Necesita goles",
        impact: terminalImpact(input.final, finalWon, totalGoals >= 3)
      });
    case "under_2_5_goals":
      return progress({
        current: Math.min(totalGoals, 3),
        target: 3,
        text: `Goles ${Math.min(totalGoals, 3)}/2`,
        detail:
          totalGoals >= 3
            ? "Se pasó la línea"
            : input.final
              ? "Under adentro"
              : "Permite hasta 2",
        impact:
          input.final || totalGoals >= 3
            ? finalWon
              ? "won"
              : "failed"
            : "alive"
      });
    case "both_score": {
      const homeScored = input.score.home > 0;
      const awayScored = input.score.away > 0;
      const current = Number(homeScored) + Number(awayScored);

      return progress({
        current,
        target: 2,
        text: `LOC ${homeScored ? "✓" : "□"} / VIS ${awayScored ? "✓" : "□"}`,
        detail:
          current === 2
            ? "Convirtieron los dos"
            : input.final
              ? "Faltó un arco"
              : "Falta un gol",
        impact: terminalImpact(input.final, finalWon, current === 2)
      });
    }
    case "goal_after_80":
      return progress({
        current: input.lateGoalHit ? 1 : input.minute >= 80 ? 0.55 : 0,
        target: 1,
        text: input.lateGoalHit
          ? "80+ ✓"
          : input.minute >= 80
            ? "80+ espera"
            : "Hasta 80'",
        detail: input.lateGoalHit
          ? "Hubo gol tarde"
          : input.final
            ? "No llegó tarde"
            : "Esperando 80+",
        impact: terminalImpact(input.final, finalWon, input.lateGoalHit)
      });
    case "home_win":
      return scoreProgress(
        input,
        input.score.home > input.score.away,
        finalWon
      );
    case "away_win":
      return scoreProgress(
        input,
        input.score.away > input.score.home,
        finalWon
      );
    case "draw":
      return scoreProgress(
        input,
        input.score.home === input.score.away,
        finalWon
      );
  }
}

function scoreProgress(
  input: {
    readonly score: { readonly home: number; readonly away: number };
    readonly final: boolean;
  },
  currentlyGood: boolean,
  finalWon: boolean
): TicketLegProgressView {
  return progress({
    current: currentlyGood ? 1 : 0.35,
    target: 1,
    text: currentlyGood
      ? `${input.score.home}-${input.score.away} sirve`
      : `${input.score.home}-${input.score.away} viva`,
    detail: input.final
      ? finalWon
        ? "Marcador sirve"
        : "Marcador no sirve"
      : currentlyGood
        ? "Va sirviendo"
        : "Todavía viva",
    impact: input.final
      ? finalWon
        ? "won"
        : "failed"
      : currentlyGood
        ? "improved"
        : "alive"
  });
}

function terminalImpact(
  final: boolean,
  finalWon: boolean,
  alreadyWon: boolean
): TicketLegImpact {
  if (alreadyWon) {
    return "won";
  }

  if (final) {
    return finalWon ? "won" : "failed";
  }

  return "alive";
}

function progress(input: {
  readonly current: number;
  readonly target: number;
  readonly text: string;
  readonly detail: string;
  readonly impact: TicketLegImpact;
}): TicketLegProgressView {
  return {
    current: input.current,
    target: input.target,
    meter:
      input.target > 0
        ? Math.max(0, Math.min(1, input.current / input.target))
        : 0,
    text: input.text,
    detail: input.detail,
    impact: input.impact
  };
}

function statusFromProgress(progress: TicketLegProgressView): TicketLegStatus {
  if (progress.impact === "won") {
    return "won";
  }

  if (progress.impact === "failed") {
    return "lost";
  }

  return "alive";
}

function isTerminalStatus(status: TicketLegStatus): boolean {
  return (
    status === "won" ||
    status === "lost" ||
    status === "rescued" ||
    status === "void"
  );
}

function createBeat(input: ResolutionBeat): ResolutionBeat {
  return input;
}

function matchState(
  input: BuildMatchBeatsInput,
  minute: number,
  score: { readonly home: number; readonly away: number }
): ResolutionMatchState {
  return {
    matchId: input.match.id,
    minute,
    homeShort: input.homeTeam.shortName,
    awayShort: input.awayTeam.shortName,
    homeGoals: score.home,
    awayGoals: score.away
  };
}

function applyGoalToScore(
  score: { home: number; away: number },
  side: "home" | "away"
): void {
  if (side === "home") {
    score.home += 1;
    return;
  }

  score.away += 1;
}

function goalSideLabel(side: "home" | "away"): string {
  return side === "home" ? "local" : "visitante";
}

function formatMinute(minute: number): string {
  if (minute > 90) {
    return `90+${minute - 90}’`;
  }

  return `${minute}’`;
}

function formatMoney(value: number): number {
  return Math.round(value * 100) / 100;
}
