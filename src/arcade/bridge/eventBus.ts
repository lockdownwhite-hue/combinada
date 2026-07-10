import type { ArcadeSoundName } from "../ui/AudioManager";

type LegacySoundEventName =
  "beep" | "print" | "success" | "fail" | "late" | "drop";
type ArcadeEventName = "state" | ArcadeSoundName | LegacySoundEventName;

type ArcadeEventHandler<T = unknown> = (payload: T) => void;

class ArcadeEventBus {
  private readonly target = new EventTarget();

  on<T>(
    eventName: ArcadeEventName,
    handler: ArcadeEventHandler<T>
  ): () => void {
    const wrappedHandler = (event: Event) => {
      handler((event as CustomEvent<T>).detail);
    };

    this.target.addEventListener(eventName, wrappedHandler);

    return () => {
      this.target.removeEventListener(eventName, wrappedHandler);
    };
  }

  emit<T>(eventName: ArcadeEventName, payload?: T): void {
    this.target.dispatchEvent(new CustomEvent(eventName, { detail: payload }));
  }
}

export const arcadeEvents = new ArcadeEventBus();
