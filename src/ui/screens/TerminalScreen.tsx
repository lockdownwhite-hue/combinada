import { useState } from "react";

import { FICTIONAL_TEAMS } from "../../game/content/teams";
import type { Match } from "../../game/core/matches";
import { calculateCabalaStakeCost } from "../../game/core/relics";
import { getTeamByIdOrThrow } from "../../game/core/teams";
import { findConflictingMarket } from "../../game/core/tickets";
import {
  getEffectiveCabalasByIds,
  getSelectedMarkets,
  useGameStore
} from "../../state/useGameStore";
import { playCabinaSound } from "../audio/audioManager";
import {
  buildMarketReason,
  buildRecommendedAngle,
  buildMatchReading,
  buildTeamIdentity,
  getMarketRisk,
  getRecommendedMarkets,
  marketTypePriority
} from "../cabina/readability";
import { ActionButton } from "../components/ActionButton";
import { ActiveCabalasPanel } from "../components/ActiveCabalasPanel";
import { MarketCard } from "../components/MarketCard";
import { TicketSlip } from "../components/TicketSlip";

import type { ResolutionPlaybackState } from "../resolution/resolutionSequence";

export function TerminalScreen() {
  const [expandedMatchIds, setExpandedMatchIds] = useState<readonly string[]>(
    []
  );
  const run = useGameStore((state) => state.run);
  const selectedMarketIds = useGameStore((state) => state.selectedMarketIds);
  const stake = useGameStore((state) => state.stake);
  const equippedCabalaIds = useGameStore((state) => state.equippedCabalaIds);
  const upgradedCabalaIds = useGameStore((state) => state.upgradedCabalaIds);
  const extraInfoFecha = useGameStore((state) => state.extraInfoFecha);
  const lastError = useGameStore((state) => state.lastError);
  const now = useGameStore((state) => state.now);
  const ticketResolution = useGameStore((state) => state.ticketResolution);
  const resolutionPlayback = useGameStore((state) => state.resolutionPlayback);
  const setStake = useGameStore((state) => state.setStake);
  const toggleMarket = useGameStore((state) => state.toggleMarket);
  const closeSelectedTicket = useGameStore(
    (state) => state.closeSelectedTicket
  );
  const resolveCurrentTicket = useGameStore(
    (state) => state.resolveCurrentTicket
  );
  const payClosure = useGameStore((state) => state.payClosure);
  const setActiveSurface = useGameStore((state) => state.setActiveSurface);

  if (!run) {
    return null;
  }

  const selectedMarkets = getSelectedMarkets(run, selectedMarketIds);
  const activeCabalas = getEffectiveCabalasByIds(
    equippedCabalaIds,
    upgradedCabalaIds
  );
  const stakeCost = calculateCabalaStakeCost(stake, activeCabalas);
  const secondsLeft = Math.max(0, run.closure.closesAt - now);
  const canClose =
    run.phase === "ticket_open" &&
    selectedMarkets.length > 0 &&
    stake > 0 &&
    stakeCost <= run.guita;
  const closureReady = run.phase === "resolved";
  const inResolution = run.phase === "ticket_closed" && resolutionPlayback;
  const visibleMatches =
    run.fecha === 1
      ? run.currentMatchday.matches.slice(0, 3)
      : run.currentMatchday.matches;
  const guidedMarketId =
    run.phase === "ticket_open" && run.fecha === 1 && run.history.length === 0
      ? getGuidedMarketId(visibleMatches, selectedMarketIds)
      : null;
  const guideText =
    run.phase === "ticket_open" && run.fecha === 1 && run.history.length === 0
      ? getGuideText(selectedMarketIds.length)
      : null;
  const nextActionText =
    guideText ?? getNextActionText(run.phase, selectedMarketIds.length);

  const handleResolveTicket = () => {
    resolveCurrentTicket();

    const nextResolution = useGameStore.getState().ticketResolution;

    if (!nextResolution) {
      return;
    }

    const hasLateGoal = nextResolution.adjustedMatchResults.some(
      (result) => result.lateGoalMinute !== undefined
    );

    if (hasLateGoal) {
      playCabinaSound("lateGoal");
    }

    playCabinaSound(nextResolution.status === "won" ? "success" : "fail");
  };

  const handlePayClosure = () => {
    payClosure();

    const nextRun = useGameStore.getState().run;

    if (nextRun?.phase === "failed") {
      playCabinaSound("fail");
    } else if (nextRun?.phase === "won") {
      playCabinaSound("success");
    } else {
      playCabinaSound("terminalClick");
    }
  };

  const toggleExpandedMatch = (matchId: string) => {
    setExpandedMatchIds((currentIds) =>
      currentIds.includes(matchId)
        ? currentIds.filter((id) => id !== matchId)
        : [...currentIds, matchId]
    );
  };

  return (
    <section className="terminal-layout" aria-label="Terminal gris">
      <div className="terminal-main">
        <section className="panel status-panel" aria-labelledby="fecha-title">
          <div>
            <h2 id="fecha-title">Fecha {run.fecha}</h2>
            <p>
              Saldo: <strong>{run.guita.toFixed(2)}</strong> · Objetivo de
              cierre <strong>{run.closure.targetGuita}</strong>
            </p>
            <p className="status-objective">
              Necesitás terminar con {run.closure.targetGuita} o más.
            </p>
            {run.currentMatchday.modifier ? (
              <p className="status-modifier">
                {run.currentMatchday.modifier.name}:{" "}
                {run.currentMatchday.modifier.explanation}
              </p>
            ) : (
              <p className="status-modifier">Fecha limpia: sin marca rara.</p>
            )}
          </div>
          <div className="countdown" aria-label="Tiempo al cierre">
            {secondsLeft}s
          </div>
          <ActionButton onClick={() => setActiveSurface("shop")}>
            Abrir cajón
          </ActionButton>
        </section>
        {nextActionText ? (
          <div className="next-action-strip" aria-live="polite">
            {nextActionText}
          </div>
        ) : null}

        {inResolution ? (
          <ResolutionTheater playback={inResolution} />
        ) : closureReady ? (
          <ClosureScreen canPay={run.guita >= run.closure.targetGuita} />
        ) : (
          <section
            className="panel matchday-panel"
            aria-labelledby="matchday-title"
          >
            <h2 id="matchday-title">Terminal con partidos</h2>
            <p className="matchday-intro">
              Tres lecturas rápidas para arrancar. Los mercados raros quedan
              atrás del botón.
            </p>
            {extraInfoFecha === run.fecha ? (
              <div className="info-reveal-banner">
                Dato de pasillo activo: abrí el detalle técnico si querés ver
                números finos.
              </div>
            ) : null}
            <div className="match-list">
              {visibleMatches.map((match) => {
                const homeTeam = getTeamByIdOrThrow(
                  FICTIONAL_TEAMS,
                  match.homeTeamId
                );
                const awayTeam = getTeamByIdOrThrow(
                  FICTIONAL_TEAMS,
                  match.awayTeamId
                );
                const reading = buildMatchReading(match, homeTeam, awayTeam);
                const recommendedMarkets = getRecommendedMarkets(match);
                const recommendedAngle = recommendedMarkets[0]
                  ? buildRecommendedAngle(
                      recommendedMarkets[0],
                      match,
                      homeTeam,
                      awayTeam
                    )
                  : null;
                const recommendedIds = new Set(
                  recommendedMarkets.map((market) => market.id)
                );
                const expanded = expandedMatchIds.includes(match.id);
                const shownMarkets = match.markets
                  .filter(
                    (market) =>
                      expanded ||
                      recommendedIds.has(market.id) ||
                      selectedMarketIds.includes(market.id)
                  )
                  .sort((left, right) => {
                    const leftRecommended = recommendedIds.has(left.id) ? 0 : 1;
                    const rightRecommended = recommendedIds.has(right.id)
                      ? 0
                      : 1;

                    return (
                      leftRecommended - rightRecommended ||
                      marketTypePriority(left.type) -
                        marketTypePriority(right.type)
                    );
                  });

                return (
                  <article className="match-row" key={match.id}>
                    <header>
                      <h3>
                        {homeTeam.name} vs {awayTeam.name}
                      </h3>
                      <div
                        className="team-identity-grid"
                        aria-label="Identidad de equipos"
                      >
                        <span>
                          <strong>{homeTeam.name}:</strong>{" "}
                          {buildTeamIdentity(homeTeam, "local")}
                        </span>
                        <span>
                          <strong>{awayTeam.name}:</strong>{" "}
                          {buildTeamIdentity(awayTeam, "visitante")}
                        </span>
                      </div>
                      <div className="reading-tags" aria-label="Lecturas">
                        {reading.tags.map((tag) => (
                          <span className="reading-chip" key={tag}>
                            {tag}
                          </span>
                        ))}
                      </div>
                      <p className="reading-line">{reading.line}</p>
                    </header>
                    <div className="market-grid">
                      {shownMarkets.map((market) => (
                        <MarketCard
                          disabled={run.phase !== "ticket_open"}
                          guided={guidedMarketId === market.id}
                          key={market.id}
                          market={market}
                          reason={buildMarketReason(
                            market,
                            match,
                            homeTeam,
                            awayTeam
                          )}
                          recommended={recommendedIds.has(market.id)}
                          selected={selectedMarketIds.includes(market.id)}
                          onToggle={toggleMarket}
                        />
                      ))}
                    </div>
                    {match.markets.length > recommendedMarkets.length ? (
                      <button
                        className="text-button"
                        type="button"
                        onClick={() => toggleExpandedMatch(match.id)}
                      >
                        {expanded ? "Mostrar menos" : "Ver más mercados"}
                      </button>
                    ) : null}
                    {recommendedAngle ? (
                      <p className="match-angle">
                        <strong>Ángulo recomendado:</strong> {recommendedAngle}
                      </p>
                    ) : null}
                    <details className="match-details">
                      <summary>Detalle técnico</summary>
                      <span>
                        xG {match.expectedGoals.home.toFixed(2)}-
                        {match.expectedGoals.away.toFixed(2)} · tarjetas{" "}
                        {match.expectedCards.toFixed(1)}
                      </span>
                    </details>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>

      <div className="terminal-side">
        <TicketSlip
          activeCabalas={activeCabalas}
          canClose={canClose}
          closureTarget={run.closure.targetGuita}
          currentBalance={run.guita}
          lastError={lastError}
          phase={run.phase}
          selectedMarkets={selectedMarkets}
          stake={stake}
          ticketResolution={ticketResolution}
          onCloseTicket={closeSelectedTicket}
          onResolveTicket={handleResolveTicket}
          onStakeChange={setStake}
        />
        <ActiveCabalasPanel cabalas={activeCabalas} compact />
        {closureReady ? (
          <ActionButton onClick={() => setActiveSurface("shop")}>
            Abrir cajón
          </ActionButton>
        ) : null}
        {closureReady ? (
          <ActionButton variant="primary" onClick={handlePayClosure}>
            {run.guita >= run.closure.targetGuita
              ? "Seguir a próxima fecha"
              : "Veredicto de la Casa"}
          </ActionButton>
        ) : null}
      </div>
    </section>
  );
}

function getGuidedMarketId(
  matches: readonly Match[],
  selectedMarketIds: readonly string[]
): string | null {
  const selectedIds = new Set(selectedMarketIds);
  const allMarkets = matches.flatMap((match) => match.markets);
  const selectedMarkets = allMarkets.filter((market) =>
    selectedIds.has(market.id)
  );
  const recommendations = matches
    .flatMap((match) => getRecommendedMarkets(match))
    .filter(
      (market) =>
        !selectedIds.has(market.id) &&
        !findConflictingMarket(selectedMarkets, market)
    );

  if (selectedMarketIds.length === 0) {
    return (
      recommendations.find(
        (market) => getMarketRisk(market).level === "favorable"
      )?.id ??
      recommendations[0]?.id ??
      null
    );
  }

  if (selectedMarketIds.length === 1) {
    return (
      recommendations.find(
        (market) => getMarketRisk(market).level === "picante"
      )?.id ??
      recommendations.find(
        (market) => getMarketRisk(market).level === "riesgosa"
      )?.id ??
      recommendations[0]?.id ??
      null
    );
  }

  return null;
}

function getGuideText(selectedCount: number): string {
  if (selectedCount === 0) {
    return "Elegí una pata favorable.";
  }

  if (selectedCount === 1) {
    return "Sumá una pata picante.";
  }

  return "Cerrá el boleto.";
}

function getNextActionText(
  phase: string,
  selectedCount: number
): string | null {
  if (phase === "ticket_open") {
    if (selectedCount === 0) {
      return "Elegí una pata favorable.";
    }

    if (selectedCount === 1) {
      return "Sumá otra para subir la cuota.";
    }

    return "Cerrá el boleto.";
  }

  if (phase === "ticket_closed") {
    return "Mirá si sobrevive.";
  }

  if (phase === "resolved") {
    return "Revisá el objetivo de cierre.";
  }

  return null;
}

interface ClosureScreenProps {
  readonly canPay: boolean;
}

function ClosureScreen({ canPay }: ClosureScreenProps) {
  const run = useGameStore((state) => state.run);
  const ticketResolution = useGameStore((state) => state.ticketResolution);

  if (!run) {
    return null;
  }

  const missing = Math.max(0, run.closure.targetGuita - run.guita);
  const failedLegs =
    ticketResolution?.legResults
      .filter((legResult) => !legResult.won)
      .map((legResult) => legResult.leg.label) ?? [];
  const outcome =
    ticketResolution?.status === "won"
      ? "Pegó la combinada."
      : failedLegs.length > 0
        ? `Se cayó por: ${failedLegs.join(", ")}.`
        : "Se cayó el boleto.";

  return (
    <section className="panel closure-panel" aria-labelledby="closure-title">
      <p className="brand-kicker">Recap de fecha</p>
      <h2 id="closure-title">Objetivo de cierre</h2>
      <div className="outcome-recap" data-success={canPay}>
        <strong>{outcome}</strong>
        <span>Te dejó en {run.guita.toFixed(2)} saldo.</span>
        <span>Objetivo: {run.closure.targetGuita}.</span>
        <span>
          {canPay
            ? "Llegaste al cierre."
            : `No llegaste al cierre. Te faltaron ${missing.toFixed(2)}.`}
        </span>
      </div>
    </section>
  );
}

interface ResolutionTheaterProps {
  readonly playback: ResolutionPlaybackState;
}

function ResolutionTheater({ playback }: ResolutionTheaterProps) {
  const latestBeatId = playback.visibleBeatIds.at(-1) ?? null;
  const latestBeat = latestBeatId
    ? playback.beats.find((beat) => beat.id === latestBeatId)
    : null;
  const nextBeat = playback.beats[playback.currentBeatIndex] ?? null;
  const displayBeat = latestBeat ?? nextBeat;
  const eventText =
    latestBeat?.text ?? "La impresora calienta. La Casa mira el boleto.";
  const progress = Math.min(playback.currentBeatIndex, playback.beats.length);
  const liveLegCount = playback.legStatuses.filter(
    (legStatus) => legStatus.status === "alive"
  ).length;
  const fallenLegCount = playback.legStatuses.filter(
    (legStatus) => legStatus.status === "lost"
  ).length;

  return (
    <section
      aria-labelledby="resolution-theater-title"
      aria-live="polite"
      className="panel resolution-theater"
      data-kind={displayBeat?.kind ?? "setup"}
      data-pulse={displayBeat?.pulse ?? false}
    >
      <p className="brand-kicker">Resolviendo fecha</p>
      <h2 id="resolution-theater-title">Mirá si sobrevive</h2>
      <div className="resolution-event-card">
        <span className="resolution-event-label">
          {displayBeat?.kind === "late" ? "Última pelota" : "Evento actual"}
        </span>
        <p>{eventText}</p>
      </div>
      <div className="resolution-theater-meta">
        <span>
          Evento {progress}/{playback.beats.length}
        </span>
        <span>{liveLegCount} pata(s) viva(s)</span>
        <span>{fallenLegCount} caída(s)</span>
      </div>
      <p className="muted">
        El CRT guarda el historial. El boleto de la derecha canta el daño.
      </p>
    </section>
  );
}
