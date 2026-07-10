import { useGameStore } from "../../state/useGameStore";
import { ActionButton } from "../components/ActionButton";

export function RunWonScreen() {
  const run = useGameStore((state) => state.run);
  const restart = useGameStore((state) => state.restart);

  return (
    <section className="end-screen" aria-labelledby="run-won-title">
      <div className="panel end-panel">
        <h2 id="run-won-title">Run won</h2>
        <p>{run?.winReason ?? "La Casa aflojó. Por ahora."}</p>
        {run ? (
          <div className="run-story-recap">
            <strong>Sobreviviste con {run.guita.toFixed(2)} de saldo.</strong>
            <span>Último objetivo: {run.closure.targetGuita}</span>
            <span>Boletos cerrados: {run.history.length}</span>
          </div>
        ) : null}
        <ActionButton variant="primary" onClick={restart}>
          Otra corrida
        </ActionButton>
      </div>
    </section>
  );
}
