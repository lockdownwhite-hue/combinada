import type Phaser from "phaser";

export type FxEventName =
  | "market:selected"
  | "market:deselected"
  | "market:invalid"
  | "boleto:leg-added"
  | "boleto:closed"
  | "boleto:printed"
  | "jugada:reveal-start"
  | "jugada:reveal-event"
  | "leg:pego"
  | "leg:cayo"
  | "leg:viva"
  | "leg:void"
  | "payout:step"
  | "payout:complete"
  | "cabala:activated"
  | "shop:buy"
  | "shop:burn"
  | "shop:upgrade"
  | "casa:offer"
  | "boss:intro"
  | "game:over"
  | "run:won";

export interface FxPointPayload {
  readonly x: number;
  readonly y: number;
  readonly color?: number;
  readonly label?: string;
}

export interface FxTargetPayload extends FxPointPayload {
  readonly target?: Phaser.GameObjects.GameObject;
}

export interface FxFlyPayload extends FxPointPayload {
  readonly targetX: number;
  readonly targetY: number;
  readonly color?: number;
  readonly label?: string;
}

export interface FxJugadaPayload extends FxPointPayload {
  readonly kind?: string;
  readonly important?: boolean;
}

export interface FxCascadePayload extends FxPointPayload {
  readonly stepIndex?: number;
  readonly target?: Phaser.GameObjects.GameObject;
}

export interface FxEventPayloadMap {
  readonly "market:selected": FxTargetPayload;
  readonly "market:deselected": FxTargetPayload;
  readonly "market:invalid": FxTargetPayload;
  readonly "boleto:leg-added": FxFlyPayload;
  readonly "boleto:closed": FxPointPayload;
  readonly "boleto:printed": FxPointPayload;
  readonly "jugada:reveal-start": FxJugadaPayload;
  readonly "jugada:reveal-event": FxJugadaPayload;
  readonly "leg:pego": FxTargetPayload;
  readonly "leg:cayo": FxTargetPayload;
  readonly "leg:viva": FxTargetPayload;
  readonly "leg:void": FxTargetPayload;
  readonly "payout:step": FxCascadePayload;
  readonly "payout:complete": FxPointPayload;
  readonly "cabala:activated": FxFlyPayload;
  readonly "shop:buy": FxFlyPayload;
  readonly "shop:burn": FxTargetPayload;
  readonly "shop:upgrade": FxTargetPayload;
  readonly "casa:offer": FxTargetPayload;
  readonly "boss:intro": FxPointPayload;
  readonly "game:over": FxPointPayload;
  readonly "run:won": FxPointPayload;
}

type FxHandler<K extends FxEventName> = (payload: FxEventPayloadMap[K]) => void;

export class FxEventBus {
  private readonly handlers = new Map<
    FxEventName,
    Set<(payload: never) => void>
  >();

  on<K extends FxEventName>(eventName: K, handler: FxHandler<K>): () => void {
    const handlers = this.handlers.get(eventName) ?? new Set();
    const stored = handler as (payload: never) => void;

    handlers.add(stored);
    this.handlers.set(eventName, handlers);

    return () => {
      handlers.delete(stored);
    };
  }

  emit<K extends FxEventName>(
    eventName: K,
    payload: FxEventPayloadMap[K]
  ): void {
    this.handlers.get(eventName)?.forEach((handler) => {
      handler(payload as never);
    });
  }

  clear(): void {
    this.handlers.clear();
  }
}
