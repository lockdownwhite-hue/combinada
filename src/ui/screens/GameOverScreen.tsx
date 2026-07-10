import { useGameStore } from "../../state/useGameStore";
import { ActionButton } from "../components/ActionButton";

export function GameOverScreen() {
  const run = useGameStore((state) => state.run);
  const restart = useGameStore((state) => state.restart);
  const missing =
    run === null ? 0 : Math.max(0, run.closure.targetGuita - run.guita);

  return (
    <section className="end-screen" aria-labelledby="game-over-title">
      <div className="panel end-panel">
        <h2 id="game-over-title">Game over</h2>
        <p>{run?.failureReason ?? "La Casa bajó la persiana."}</p>
        {run ? (
          <div className="run-story-recap">
            <strong>{buildLossStory(run.failureReason, missing)}</strong>
            <span>Saldo final: {run.guita.toFixed(2)}</span>
            <span>Objetivo: {run.closure.targetGuita}</span>
          </div>
        ) : null}
        <ActionButton variant="danger" onClick={restart}>
          Otra corrida
        </ActionButton>
      </div>
    </section>
  );
}

function buildLossStory(
  failureReason: string | undefined,
  missing: number
): string {
  if (failureReason?.includes("ventanilla")) {
    return "La Casa cerró antes de que el boleto saliera.";
  }

  if (failureReason?.includes("pagaba corto")) {
    return `El boleto pegó, pero te faltaron ${missing.toFixed(2)}.`;
  }

  if (failureReason?.includes("pata clave")) {
    return "Una pata te tiró el boleto.";
  }

  if (missing > 0) {
    return `El objetivo te quedó a ${missing.toFixed(2)}.`;
  }

  return "La Casa encontró una forma de bajarte.";
}
