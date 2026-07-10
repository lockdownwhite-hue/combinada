export const ACTION_LOG_VERSION = 1;
export const LOCAL_PLAYER_ID = "local-player";

export type PlayerId = string;

export type LoggedTicketMode = "sistema" | "directo" | "seguro";

export type RoomInteractionActionId =
  | "terminal"
  | "printer"
  | "crt"
  | "phone"
  | "shop"
  | "door"
  | "fixtureBoard"
  | "altar"
  | "radio";

export type PlayerAction =
  | {
      readonly type: "start_run";
      readonly seed: string;
      readonly startingGuita: number;
      readonly maxFechas: number;
    }
  | {
      readonly type: "set_stake";
      readonly stake: number;
    }
  | {
      readonly type: "set_ticket_mode";
      readonly mode: LoggedTicketMode;
    }
  | {
      readonly type: "toggle_market";
      readonly marketId: string;
      readonly selected: boolean;
    }
  | {
      readonly type: "choose_ticket_offer";
      readonly offerId: string;
      readonly marketIds: readonly string[];
      readonly mode: LoggedTicketMode;
    }
  | {
      readonly type: "close_ticket";
      readonly ticketId: string;
      readonly marketIds: readonly string[];
      readonly mode: LoggedTicketMode;
      readonly stake: number;
      readonly closedAt: number;
      readonly equippedCabalaIds: readonly string[];
    }
  | {
      readonly type: "resolve_ticket";
      readonly ticketId: string;
      readonly fecha: number;
    }
  | {
      readonly type: "pay_closure";
      readonly fecha: number;
    }
  | {
      readonly type: "closure_expired";
      readonly fecha: number;
      readonly expiredAt: number;
    }
  | {
      readonly type: "choose_casa_offer";
      readonly offerId: string;
      readonly fecha: number;
    }
  | {
      readonly type: "buy_cabala";
      readonly cabalaId: string;
      readonly price: number;
      readonly bonus: number;
    }
  | {
      readonly type: "equip_cabala";
      readonly cabalaId: string;
    }
  | {
      readonly type: "unequip_cabala";
      readonly cabalaId: string;
    }
  | {
      readonly type: "upgrade_cabala";
      readonly cabalaId: string;
      readonly cost: number;
    }
  | {
      readonly type: "burn_cabala";
      readonly cabalaId: string;
      readonly value: number;
    }
  | {
      readonly type: "reroll_shop";
      readonly reroll: number;
      readonly cost: number;
    }
  | {
      readonly type: "room_interact";
      readonly interactionId: RoomInteractionActionId;
    };

export interface PlayerActionEvent {
  readonly version: typeof ACTION_LOG_VERSION;
  readonly id: string;
  readonly sequence: number;
  readonly playerId: PlayerId;
  readonly at: number;
  readonly action: PlayerAction;
}

export interface CreatePlayerActionEventInput {
  readonly sequence: number;
  readonly playerId?: PlayerId;
  readonly at: number;
  readonly action: PlayerAction;
}

export interface ReplayEnvelope {
  readonly version: typeof ACTION_LOG_VERSION;
  readonly seed: string;
  readonly actionLog: readonly PlayerActionEvent[];
}

export function createPlayerActionEvent(
  input: CreatePlayerActionEventInput
): PlayerActionEvent {
  return {
    version: ACTION_LOG_VERSION,
    id: `action-${input.sequence}`,
    sequence: input.sequence,
    playerId: input.playerId ?? LOCAL_PLAYER_ID,
    at: input.at,
    action: input.action
  };
}

export function appendPlayerAction(
  actionLog: readonly PlayerActionEvent[],
  event: PlayerActionEvent
): readonly PlayerActionEvent[] {
  return [...actionLog, event];
}

export function createReplayEnvelope(input: {
  readonly seed: string;
  readonly actionLog: readonly PlayerActionEvent[];
}): ReplayEnvelope {
  return {
    version: ACTION_LOG_VERSION,
    seed: input.seed,
    actionLog: input.actionLog
  };
}

export function assertJsonSerializable<T>(value: T): T {
  const parsed = JSON.parse(JSON.stringify(value)) as T;

  if (JSON.stringify(parsed) !== JSON.stringify(value)) {
    throw new Error("El action log tiene datos que no sobreviven JSON.");
  }

  return value;
}
