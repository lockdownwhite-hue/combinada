import { useEffect, useRef, useState } from "react";

import { calculatePayout, combinedOdds } from "../../game/core/odds";
import {
  calculateCabalaPayout,
  calculateCabalaStakeCost,
  describeCabalaEffects
} from "../../game/core/relics";
import { useGameStore } from "../../state/useGameStore";
import { playCabinaSound } from "../audio/audioManager";
import { getNextResolutionDelay } from "../resolution/resolutionSequence";
import { ActionButton } from "./ActionButton";

import type { MarketOption } from "../../game/core/markets";
import type { CabalaDefinition } from "../../game/core/relics";
import type { TicketResolution } from "../../game/core/resolve";
import type { Ticket } from "../../game/core/tickets";
import type {
  ResolutionPlaybackState,
  TicketLegStatus
} from "../resolution/resolutionSequence";

interface TicketSlipProps {
  readonly selectedMarkets: readonly MarketOption[];
  readonly activeCabalas: readonly CabalaDefinition[];
  readonly stake: number;
  readonly canClose: boolean;
  readonly currentBalance: number;
  readonly closureTarget: number;
  readonly phase: string;
  readonly ticketResolution: TicketResolution | null;
  readonly lastError: string | null;
  readonly onStakeChange: (stake: number) => void;
  readonly onCloseTicket: () => void;
  readonly onResolveTicket: () => void;
}

export function TicketSlip({
  canClose,
  closureTarget,
  currentBalance,
  lastError,
  onCloseTicket,
  onResolveTicket,
  onStakeChange,
  activeCabalas,
  phase,
  selectedMarkets,
  stake,
  ticketResolution
}: TicketSlipProps) {
  const [isPrinting, setIsPrinting] = useState(false);
  const timeoutIds = useRef<readonly number[]>([]);
  const setRitualPulse = useGameStore((state) => state.setRitualPulse);
  const activeTicket = useGameStore((state) => state.run?.activeTicket);
  const resolutionPlayback = useGameStore((state) => state.resolutionPlayback);
  const isOpenTicket = phase === "ticket_open";
  const displayedLegs = buildDisplayedLegs({
    activeTicket,
    selectedMarkets,
    ticketResolution,
    useSelectedMarkets: isOpenTicket
  });
  const odds = displayedLegs.map((leg) => leg.decimalOdds);
  const ticketStake = activeTicket?.stake ?? stake;
  const basePotentialPayout =
    activeTicket?.potentialPayout ??
    (odds.length > 0 ? calculatePayout(stake, odds) : stake);
  const potentialPayout =
    odds.length > 0 && isOpenTicket
      ? calculateCabalaPayout(
          basePotentialPayout,
          selectedMarkets,
          activeCabalas
        )
      : basePotentialPayout;
  const stakeCost = isOpenTicket
    ? calculateCabalaStakeCost(stake, activeCabalas)
    : ticketStake;
  const cabalaImpactLines = describeCabalaEffects(activeCabalas).slice(0, 3);
  const balanceIfWon = ticketResolution
    ? currentBalance
    : currentBalance - (isOpenTicket ? stakeCost : 0) + potentialPayout;
  const balanceIfLost = ticketResolution
    ? currentBalance
    : currentBalance - (isOpenTicket ? stakeCost : 0);
  const reachesClosure =
    displayedLegs.length > 0 && balanceIfWon >= closureTarget;
  const totalOdds = combinedOdds(odds);
  const ticketMood = describeTicketMood(displayedLegs.length, totalOdds);
  const canPrint = canClose && !isPrinting;
  const legStatusById = buildLegStatusById(
    resolutionPlayback,
    ticketResolution
  );

  useEffect(
    () => () => {
      for (const timeoutId of timeoutIds.current) {
        window.clearTimeout(timeoutId);
      }

      setRitualPulse(false);
    },
    [setRitualPulse]
  );

  const schedule = (callback: () => void, delay: number) => {
    const timeoutId = window.setTimeout(callback, delay);

    timeoutIds.current = [...timeoutIds.current, timeoutId];
  };

  const handleCloseTicket = () => {
    if (!canPrint) {
      return;
    }

    setIsPrinting(true);
    setRitualPulse(true);
    playCabinaSound("terminalClick");

    schedule(() => playCabinaSound("ticketPrint"), 90);
    schedule(onCloseTicket, 560);
    schedule(() => {
      setIsPrinting(false);
      setRitualPulse(false);
    }, 900);
  };

  return (
    <aside
      className={`panel ticket-slip ${isPrinting ? "is-printing" : ""}`}
      aria-labelledby="ticket-title"
    >
      <h2 id="ticket-title">Boleto</h2>

      <label className="field-label" htmlFor="stake-input">
        Dinero apostado
      </label>
      <input
        disabled={!isOpenTicket}
        id="stake-input"
        min="1"
        step="1"
        type="number"
        value={ticketStake}
        onChange={(event) => onStakeChange(event.currentTarget.valueAsNumber)}
      />

      <div className="ticket-summary">
        <span>
          <small>Saldo actual</small>
          <strong>{currentBalance.toFixed(2)}</strong>
        </span>
        <span>
          <small>Apuesta</small>
          <strong>{stakeCost.toFixed(2)}</strong>
        </span>
        <span>
          <small>Cobro posible</small>
          <strong>{potentialPayout.toFixed(2)}</strong>
        </span>
        <span>
          <small>Saldo si pega</small>
          <strong>{balanceIfWon.toFixed(2)}</strong>
        </span>
        <span>
          <small>Saldo si falla</small>
          <strong>{balanceIfLost.toFixed(2)}</strong>
        </span>
        <span>
          <small>Objetivo de cierre</small>
          <strong>{closureTarget.toFixed(2)}</strong>
        </span>
      </div>

      <div className="ticket-closure-check" data-reaches={reachesClosure}>
        <strong>{ticketMood}</strong>
        <span>Necesitás terminar con {closureTarget.toFixed(2)} o más.</span>
        {buildClosureLines({
          balanceIfLost,
          balanceIfWon,
          closureTarget,
          legsCount: displayedLegs.length
        }).map((line) => (
          <span key={line}>{line}</span>
        ))}
      </div>

      {cabalaImpactLines.length > 0 ? (
        <ul className="plain-list cabala-effect-list">
          {cabalaImpactLines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : null}

      {displayedLegs.length === 0 ? (
        <p className="muted">
          Elegí mercados para que el boleto pelee el objetivo.
        </p>
      ) : (
        <ol className="ticket-legs">
          {displayedLegs.map((leg) => {
            const status = legStatusById.get(leg.id) ?? "pending";

            return (
              <li data-status={status} key={leg.id}>
                <span>
                  <strong>{leg.label}</strong>
                  <small>{statusLabel(status)}</small>
                </span>
                <span>{leg.decimalOdds.toFixed(2)}</span>
              </li>
            );
          })}
        </ol>
      )}

      {phase === "ticket_closed" && resolutionPlayback ? (
        <ResolutionPlaybackControls playback={resolutionPlayback} />
      ) : null}

      {resolutionPlayback?.summaryLines.length ? (
        <div className="resolution-summary" aria-live="polite">
          {resolutionPlayback.summaryLines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      ) : null}

      {lastError ? <p className="error-text">{lastError}</p> : null}

      {phase === "ticket_open" ? (
        <ActionButton
          disabled={!canPrint}
          variant="primary"
          onClick={handleCloseTicket}
        >
          {isPrinting ? "Imprimiendo..." : "Cerrar boleto"}
        </ActionButton>
      ) : null}

      {phase === "ticket_closed" && !resolutionPlayback ? (
        <ActionButton variant="primary" onClick={onResolveTicket}>
          Resolver fecha
        </ActionButton>
      ) : null}

      {ticketResolution && !resolutionPlayback ? (
        <div className="resolution-box" aria-live="polite">
          <strong>
            {ticketResolution.status === "won"
              ? "Pegó la combinada"
              : "Se pinchó"}
          </strong>
          <p>{ticketResolution.explanation}</p>
          {ticketResolution.cabalaNotes.length > 0 ? (
            <ul className="plain-list cabala-effect-list">
              {ticketResolution.cabalaNotes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </aside>
  );
}

interface DisplayedLeg {
  readonly id: string;
  readonly label: string;
  readonly decimalOdds: number;
}

function buildDisplayedLegs(input: {
  readonly activeTicket: Ticket | undefined;
  readonly selectedMarkets: readonly MarketOption[];
  readonly ticketResolution: TicketResolution | null;
  readonly useSelectedMarkets: boolean;
}): readonly DisplayedLeg[] {
  if (input.useSelectedMarkets) {
    return input.selectedMarkets.map((market) => ({
      id: market.id,
      label: market.label,
      decimalOdds: market.decimalOdds
    }));
  }

  const ticket = input.activeTicket ?? input.ticketResolution?.ticket;

  if (!ticket) {
    return [];
  }

  return ticket.legs.map((leg) => ({
    id: leg.id,
    label: leg.label,
    decimalOdds: leg.decimalOdds
  }));
}

function buildLegStatusById(
  playback: ResolutionPlaybackState | null,
  ticketResolution: TicketResolution | null
): ReadonlyMap<string, TicketLegStatus> {
  if (playback) {
    return new Map(
      playback.legStatuses.map((legStatus) => [
        legStatus.legId,
        legStatus.status
      ])
    );
  }

  if (!ticketResolution) {
    return new Map();
  }

  return new Map(
    ticketResolution.legResults.map((legResult) => [
      legResult.leg.id,
      legResult.won ? "won" : "lost"
    ])
  );
}

function statusLabel(status: TicketLegStatus): string {
  switch (status) {
    case "pending":
      return "Pendiente";
    case "alive":
      return "Viva";
    case "won":
      return "Pegó";
    case "lost":
      return "Se cayó";
    case "rescued":
      return "Rescate";
    case "void":
      return "Anulada / Void";
  }
}

interface ResolutionPlaybackControlsProps {
  readonly playback: ResolutionPlaybackState;
}

function ResolutionPlaybackControls({
  playback
}: ResolutionPlaybackControlsProps) {
  const latestBeatId = playback.visibleBeatIds.at(-1) ?? null;
  const advanceResolution = useGameStore((state) => state.advanceResolution);
  const accelerateResolution = useGameStore(
    (state) => state.accelerateResolution
  );
  const skipResolution = useGameStore((state) => state.skipResolution);
  const setRitualPulse = useGameStore((state) => state.setRitualPulse);

  useEffect(() => {
    if (playback.status !== "playing") {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      advanceResolution();
    }, getNextResolutionDelay(playback));

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [
    advanceResolution,
    playback.currentBeatIndex,
    playback.speed,
    playback.status,
    playback
  ]);

  useEffect(() => {
    if (!latestBeatId) {
      return;
    }

    const beat = playback.beats.find(
      (candidate) => candidate.id === latestBeatId
    );

    if (!beat) {
      return;
    }

    if (beat.sound) {
      playCabinaSound(beat.sound);
    }

    if (!beat.pulse) {
      return;
    }

    setRitualPulse(true);
    const timeoutId = window.setTimeout(() => {
      setRitualPulse(false);
    }, 420);

    return () => {
      window.clearTimeout(timeoutId);
      setRitualPulse(false);
    };
  }, [latestBeatId, playback.beats, setRitualPulse]);

  if (playback.status === "complete") {
    return null;
  }

  const nextBeat = playback.beats[playback.currentBeatIndex];

  return (
    <div className="resolution-controls" aria-label="Resolución en vivo">
      <div>
        <strong>Resolviendo fecha</strong>
        <span>{nextBeat ? "El CRT está cantando..." : "Cerrando..."}</span>
      </div>
      <div className="resolution-control-buttons">
        <ActionButton
          disabled={playback.speed === "fast"}
          onClick={() => {
            playCabinaSound("terminalClick");
            accelerateResolution();
          }}
        >
          Acelerar
        </ActionButton>
        <ActionButton
          onClick={() => {
            playCabinaSound("terminalClick");
            skipResolution();
          }}
        >
          Saltar resolución
        </ActionButton>
      </div>
    </div>
  );
}

function describeTicketMood(legsCount: number, totalOdds: number): string {
  if (legsCount === 0) {
    return "Boleto en blanco.";
  }

  if (totalOdds < 2.3) {
    return "Boleto tranquilo.";
  }

  if (totalOdds < 5.5) {
    return "Boleto picante.";
  }

  return "Esto ya huele a mufa.";
}

function buildClosureLines(input: {
  readonly legsCount: number;
  readonly balanceIfWon: number;
  readonly balanceIfLost: number;
  readonly closureTarget: number;
}): readonly string[] {
  if (input.legsCount === 0) {
    return ["Elegí mercados para medir el boleto."];
  }

  if (input.balanceIfWon < input.closureTarget) {
    return ["Aunque pegue, no alcanza."];
  }

  if (input.balanceIfLost < input.closureTarget) {
    return ["Si pega, llegás.", "Si falla, quedás corto."];
  }

  return ["Si pega, llegás."];
}
