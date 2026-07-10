import { Component, useEffect, useRef, useState } from "react";

import { arcadeInput } from "./arcade/bridge/inputRouter";
import { createCombinadaGame } from "./arcade/CombinadaGame";

import type Phaser from "phaser";
import type { ErrorInfo, ReactNode } from "react";

interface ErrorBoundaryState {
  readonly error: Error | null;
}

class ArcadeErrorBoundary extends Component<
  { readonly children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("Combinada crashed.", error, info);
  }

  render(): ReactNode {
    if (this.state.error) {
      return <ArcadeFallback error={this.state.error} />;
    }

    return this.props.children;
  }
}

function ArcadeApp() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const [runtimeError, setRuntimeError] = useState<Error | null>(null);

  useEffect(() => {
    if (!mountRef.current || gameRef.current) {
      return;
    }

    try {
      gameRef.current = createCombinadaGame(mountRef.current);
    } catch (error) {
      const normalizedError = normalizeError(error);

      console.error("Combinada failed to boot.", normalizedError);
      queueMicrotask(() => setRuntimeError(normalizedError));
    }

    return () => {
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, []);

  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      const error = normalizeError(event.error ?? event.message);

      console.error("Combinada runtime error.", error);
      setRuntimeError(error);
    };
    const handleRejection = (event: PromiseRejectionEvent) => {
      const error = normalizeError(event.reason);

      console.error("Combinada async error.", error);
      setRuntimeError(error);
    };

    window.addEventListener("error", handleError);
    window.addEventListener("unhandledrejection", handleRejection);

    return () => {
      window.removeEventListener("error", handleError);
      window.removeEventListener("unhandledrejection", handleRejection);
    };
  }, []);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!mountRef.current) {
      return;
    }

    const bounds = mountRef.current.getBoundingClientRect();
    if (bounds.width <= 0 || bounds.height <= 0) {
      return;
    }

    const x = ((event.clientX - bounds.left) / bounds.width) * 1280;
    const y = ((event.clientY - bounds.top) / bounds.height) * 720;

    arcadeInput.dispatch(x, y);
  };

  if (runtimeError) {
    return <ArcadeFallback error={runtimeError} />;
  }

  return (
    <main className="arcade-shell" aria-label="Combinada arcade">
      <div className="rotate-device-notice" role="status">
        Girá el teléfono para jugar
      </div>
      <div
        ref={mountRef}
        className="arcade-game-mount"
        onPointerDown={handlePointerDown}
      />
    </main>
  );
}

function ArcadeFallback({ error }: { readonly error: Error }): ReactNode {
  return (
    <main className="arcade-shell" aria-label="Combinada arcade">
      <section className="arcade-fallback" role="alert">
        <h1>La máquina se trabó</h1>
        <p>Recargá y volvé a tirar el boleto.</p>
        <button type="button" onClick={() => window.location.reload()}>
          Recargar
        </button>
        <pre>{error.message}</pre>
      </section>
    </main>
  );
}

function normalizeError(error: unknown): Error {
  if (error instanceof Error) {
    return error;
  }

  if (typeof error === "string") {
    return new Error(error);
  }

  return new Error("Error desconocido");
}

function App() {
  return (
    <ArcadeErrorBoundary>
      <ArcadeApp />
    </ArcadeErrorBoundary>
  );
}

export default App;
