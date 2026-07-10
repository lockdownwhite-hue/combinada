import { useState } from "react";

import { useGameStore } from "../../state/useGameStore";
import { playCabinaSound, startCabinaAudio } from "../audio/audioManager";
import { ActionButton } from "../components/ActionButton";

export function StartRunScreen() {
  const [seed, setSeed] = useState("cierre");
  const startRun = useGameStore((state) => state.startRun);
  const handleStart = () => {
    startCabinaAudio();
    playCabinaSound("terminalClick");
    startRun(seed);
  };

  return (
    <section className="start-screen" aria-labelledby="start-title">
      <div className="panel start-panel">
        <h2 id="start-title">Empezar corrida</h2>
        <p>
          Una cabina cerrada, una terminal prendida y un cierre que no espera.
          Armá la combinada, cuidá el saldo y escuchá a la Casa lo justo.
        </p>
        <div className="start-cue-row" aria-label="Claves de la corrida">
          <span>Cierre 60s</span>
          <span>Boleto físico</span>
          <span>Cábalas cambian reglas</span>
        </div>
        <label className="field-label" htmlFor="seed-input">
          Semilla
        </label>
        <input
          id="seed-input"
          value={seed}
          onChange={(event) => setSeed(event.currentTarget.value)}
        />
        <ActionButton variant="primary" onClick={handleStart}>
          Empezar corrida
        </ActionButton>
      </div>
    </section>
  );
}
