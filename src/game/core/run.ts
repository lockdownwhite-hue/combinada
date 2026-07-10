import {
  LOCAL_PLAYER_ID,
  appendPlayerAction,
  createPlayerActionEvent
} from "./actions";
import { generateMatchday } from "./matches";
import { roundGuita } from "./odds";
import {
  applyDeadlineExtension,
  applyTicketAttemptBonus,
  calculateCabalaStakeCost
} from "./relics";
import { closeTicket } from "./tickets";
import {
  RUN_TUNING,
  closureDurationForFecha,
  defaultTicketsForFecha,
  targetSaldoForFecha
} from "../content/runTuning";

import type { PlayerAction, PlayerActionEvent, PlayerId } from "./actions";
import type { Matchday, MatchdayModifier } from "./matches";
import type { MarketDefinition } from "./markets";
import type { CabalaDefinition } from "./relics";
import type { Ticket } from "./tickets";
import type { Team } from "./teams";

export type RunPhase =
  "ticket_open" | "ticket_closed" | "resolved" | "failed" | "won";

export interface ClosureState {
  readonly fecha: number;
  readonly openedAt: number;
  readonly closesAt: number;
  readonly durationSeconds: number;
  readonly targetGuita: number;
}

export interface TicketAttemptState {
  readonly remaining: number;
  readonly max: number;
}

export interface RunEvent {
  readonly at: number;
  readonly type: string;
  readonly message: string;
}

export interface RunState {
  readonly version: 1;
  readonly seed: string;
  readonly fecha: number;
  readonly maxFechas: number;
  readonly phase: RunPhase;
  readonly guita: number;
  readonly closure: ClosureState;
  readonly ticketAttempts: TicketAttemptState;
  readonly currentMatchday: Matchday;
  readonly activeTicket?: Ticket;
  readonly history: readonly Ticket[];
  readonly events: readonly RunEvent[];
  readonly actionLog: readonly PlayerActionEvent[];
  readonly failureReason?: string;
  readonly winReason?: string;
}

export interface CreateRunInput {
  readonly seed: string;
  readonly teams: readonly Team[];
  readonly marketDefinitions: readonly MarketDefinition[];
  readonly now?: number;
  readonly startingGuita?: number;
  readonly maxFechas?: number;
  readonly cabalas?: readonly CabalaDefinition[];
  readonly playerId?: PlayerId;
  readonly actionLog?: readonly PlayerActionEvent[];
  readonly matchdayModifier?: MatchdayModifier;
}

export function createRun(input: CreateRunInput): RunState {
  const now = input.now ?? 0;
  const fecha = 1;
  const startingGuita = input.startingGuita ?? RUN_TUNING.startingSaldo;
  const maxFechas = input.maxFechas ?? RUN_TUNING.maxFechas;
  const closure = createClosure(fecha, now, input.cabalas ?? []);
  const actionLog = input.actionLog ?? [
    createPlayerActionEvent({
      sequence: 0,
      playerId: input.playerId ?? LOCAL_PLAYER_ID,
      at: now,
      action: {
        type: "start_run",
        seed: input.seed,
        startingGuita,
        maxFechas
      }
    })
  ];

  return {
    version: 1,
    seed: input.seed,
    fecha,
    maxFechas,
    phase: "ticket_open",
    guita: startingGuita,
    closure,
    ticketAttempts: createTicketAttempts(input.matchdayModifier, input.cabalas),
    currentMatchday: generateMatchday({
      seed: input.seed,
      fecha,
      teams: input.teams,
      marketDefinitions: input.marketDefinitions,
      modifier: input.matchdayModifier
    }),
    history: [],
    actionLog,
    events: [
      {
        at: now,
        type: "run_started",
        message: "La terminal prende. La Casa ya puso el primer cierre."
      }
    ]
  };
}

export function submitTicket(
  run: RunState,
  ticket: Ticket,
  closedAt: number,
  cabalas: readonly CabalaDefinition[] = [],
  playerId: PlayerId = LOCAL_PLAYER_ID
): RunState {
  const action: PlayerAction = {
    type: "close_ticket",
    ticketId: ticket.id,
    marketIds: ticket.legs.map((leg) => leg.marketId),
    mode: ticket.mode,
    stake: ticket.stake,
    closedAt,
    equippedCabalaIds: cabalas.map((cabala) => cabala.id)
  };

  if (run.phase !== "ticket_open") {
    throw new Error("La corrida no esta esperando un boleto.");
  }

  const stakeCost = calculateCabalaStakeCost(ticket.stake, cabalas);

  if (stakeCost > run.guita) {
    return appendRunAction(
      failRun(run, closedAt, "No tenés saldo para bancar ese boleto."),
      action,
      closedAt,
      playerId
    );
  }

  const closedTicket = closeTicket(ticket, closedAt);
  const nextAttempts = {
    ...run.ticketAttempts,
    remaining: Math.max(0, run.ticketAttempts.remaining - 1)
  };

  return appendRunAction(
    {
      ...run,
      phase: "ticket_closed",
      guita: roundGuita(run.guita - stakeCost),
      ticketAttempts: nextAttempts,
      activeTicket: closedTicket,
      events: [
        ...run.events,
        {
          at: closedAt,
          type: "ticket_closed",
          message:
            stakeCost === ticket.stake
              ? `Boleto cerrado por ${ticket.stake} de saldo. Quedan ${nextAttempts.remaining}.`
              : `Boleto cerrado por ${stakeCost} de saldo; la cábala bancó el resto. Quedan ${nextAttempts.remaining}.`
        }
      ]
    },
    action,
    closedAt,
    playerId
  );
}

export function expireClosure(
  run: RunState,
  expiredAt: number,
  playerId: PlayerId = LOCAL_PLAYER_ID
): RunState {
  void expiredAt;
  void playerId;

  return run;
}

export function settleActiveTicket(
  run: RunState,
  payout: number,
  settledAt: number,
  playerId: PlayerId = LOCAL_PLAYER_ID
): RunState {
  if (run.phase !== "ticket_closed" || !run.activeTicket) {
    throw new Error("No hay boleto cerrado para liquidar.");
  }

  const guita = roundGuita(run.guita + payout);

  return appendRunAction(
    {
      ...run,
      phase: "resolved",
      guita,
      history: [...run.history, run.activeTicket],
      events: [
        ...run.events,
        {
          at: settledAt,
          type: payout > 0 ? "ticket_won" : "ticket_lost",
          message:
            payout > 0
              ? `Entró la combinada. Saldo actual: ${guita}.`
              : "Se pinchó el boleto. Toca mirar la próxima fecha."
        }
      ]
    },
    {
      type: "resolve_ticket",
      ticketId: run.activeTicket.id,
      fecha: run.fecha
    },
    settledAt,
    playerId
  );
}

export function advanceFecha(
  run: RunState,
  input: Omit<
    CreateRunInput,
    "seed" | "now" | "startingGuita" | "maxFechas"
  > & {
    readonly now?: number;
    readonly cabalas?: readonly CabalaDefinition[];
    readonly playerId?: PlayerId;
  }
): RunState {
  if (run.phase !== "resolved") {
    throw new Error("Solo se avanza después de resolver la fecha.");
  }

  const now = input.now ?? run.closure.closesAt;
  const action: PlayerAction = {
    type: "pay_closure",
    fecha: run.fecha
  };

  if (run.guita < run.closure.targetGuita) {
    if (run.ticketAttempts.remaining > 0) {
      return appendRunAction(
        {
          ...run,
          phase: "ticket_open",
          activeTicket: undefined,
          events: [
            ...run.events,
            {
              at: now,
              type: "attempt_reopened",
              message: `No llegaste al objetivo. Quedan ${run.ticketAttempts.remaining} boletos.`
            }
          ]
        },
        action,
        now,
        input.playerId ?? LOCAL_PLAYER_ID
      );
    }

    return appendRunAction(
      failRun(run, now, explainMissedClosureTarget(run)),
      action,
      now,
      input.playerId ?? LOCAL_PLAYER_ID
    );
  }

  if (run.fecha >= run.maxFechas) {
    return appendRunAction(
      {
        ...run,
        phase: "won",
        winReason: "Sobreviviste los cierres de la Casa por esta noche.",
        events: [
          ...run.events,
          {
            at: now,
            type: "run_won",
            message: "La Casa afloja la persiana. Por ahora."
          }
        ]
      },
      action,
      now,
      input.playerId ?? LOCAL_PLAYER_ID
    );
  }

  const nextFecha = run.fecha + 1;
  const closure = createClosure(nextFecha, now, input.cabalas ?? []);
  const currentMatchday = generateMatchday({
    seed: run.seed,
    fecha: nextFecha,
    teams: input.teams,
    marketDefinitions: input.marketDefinitions,
    modifier: input.matchdayModifier
  });

  return appendRunAction(
    {
      ...run,
      fecha: nextFecha,
      phase: "ticket_open",
      closure,
      ticketAttempts: createTicketAttempts(
        input.matchdayModifier,
        input.cabalas
      ),
      activeTicket: undefined,
      currentMatchday,
      events: [
        ...run.events,
        {
          at: now,
          type: "fecha_advanced",
          message: currentMatchday.modifier?.boss
            ? `${currentMatchday.modifier.boss.title}: ${currentMatchday.modifier.boss.rule}`
            : `Nueva fecha. Objetivo: ${closure.targetGuita}.`
        }
      ]
    },
    action,
    now,
    input.playerId ?? LOCAL_PLAYER_ID
  );
}

export function createTicketAttempts(
  modifier?: MatchdayModifier,
  cabalas: readonly CabalaDefinition[] = []
): TicketAttemptState {
  const max = modifier?.boss?.maxTickets ?? defaultTicketsForFecha();
  const boostedMax = applyTicketAttemptBonus(max, cabalas);

  return {
    max: boostedMax,
    remaining: boostedMax
  };
}

export function appendRunAction(
  run: RunState,
  action: PlayerAction,
  at: number,
  playerId: PlayerId = LOCAL_PLAYER_ID
): RunState {
  return {
    ...run,
    actionLog: appendPlayerAction(
      run.actionLog,
      createPlayerActionEvent({
        sequence: run.actionLog.length,
        playerId,
        at,
        action
      })
    )
  };
}

export function createClosure(
  fecha: number,
  openedAt: number,
  cabalas: readonly CabalaDefinition[] = []
): ClosureState {
  const durationSeconds = applyDeadlineExtension(
    closureDurationForFecha(fecha),
    cabalas
  );

  return {
    fecha,
    openedAt,
    durationSeconds,
    closesAt: openedAt + durationSeconds,
    targetGuita: targetGuitaForFecha(fecha)
  };
}

export function targetGuitaForFecha(fecha: number): number {
  return targetSaldoForFecha(fecha);
}

function failRun(run: RunState, at: number, reason: string): RunState {
  return {
    ...run,
    phase: "failed",
    failureReason: reason,
    events: [
      ...run.events,
      {
        at,
        type: "run_failed",
        message: reason
      }
    ]
  };
}

function explainMissedClosureTarget(run: RunState): string {
  const missing = roundGuita(Math.max(0, run.closure.targetGuita - run.guita));
  const lastTicketEvent = [...run.events]
    .reverse()
    .find(
      (event) => event.type === "ticket_won" || event.type === "ticket_lost"
    );

  if (lastTicketEvent?.type === "ticket_won") {
    return `No llegaste al cierre: el boleto pegó, pero pagaba corto. Te faltaron ${missing}.`;
  }

  if (lastTicketEvent?.type === "ticket_lost") {
    return `No llegaste al cierre: se cayó una pata clave. Te faltaron ${missing}.`;
  }

  return `No llegaste al cierre: faltó saldo para la fecha ${run.fecha}. Te faltaron ${missing}.`;
}
