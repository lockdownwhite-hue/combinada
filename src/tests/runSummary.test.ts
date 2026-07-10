import { beforeEach, describe, expect, it, vi } from "vitest";

import { coreBridge } from "../arcade/bridge/coreBridge";
import {
  copyRunSummary,
  createLocalRunSummary,
  readRunSummaryHistory,
  saveRunSummary
} from "../arcade/playtest/runSummary";
import { useGameStore } from "../state/useGameStore";

import type { LocalRunSummary } from "../arcade/playtest/runSummary";

describe("local playtest run summary", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    useGameStore.getState().restart();
  });

  it("generates a compact summary after a loss", () => {
    useGameStore.getState().startRun("summary-loss");
    const run = useGameStore.getState().run;

    if (!run) {
      throw new Error("Run did not start.");
    }

    useGameStore.setState({
      run: {
        ...run,
        phase: "failed",
        guita: run.closure.targetGuita - 17,
        failureReason: "No llegaste al cierre: se cayó una pata clave."
      }
    });

    const summary = createLocalRunSummary(coreBridge.getSnapshot());

    expect(summary.seed).toBe("summary-loss");
    expect(summary.result).toBe("loss");
    expect(summary.missingAmount).toBe(17);
    expect(summary.mostCommonFailReason).toBe("se cayó una pata clave");
  });

  it("generates a compact summary after a win", () => {
    coreBridge.forceRunWon();

    const summary = createLocalRunSummary(coreBridge.getSnapshot());

    expect(summary.result).toBe("win");
    expect(summary.fechaReached).toBe(5);
    expect(summary.finalSaldo).toBeGreaterThan(summary.finalObjective);
    expect(summary.bossDatesReached).toContain("5: CIERRE FINAL");
  });

  it("copying a summary does not crash without clipboard access", () => {
    const summary = fakeSummary("copy-safe");

    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: undefined
    });

    expect(() => copyRunSummary(summary)).not.toThrow();
  });

  it("keeps only the last five run summaries in localStorage", () => {
    for (let index = 0; index < 7; index += 1) {
      saveRunSummary(fakeSummary(`run-${index}`));
    }

    const history = readRunSummaryHistory();

    expect(history).toHaveLength(5);
    expect(history[0]?.seed).toBe("run-6");
    expect(history.at(-1)?.seed).toBe("run-2");
  });
});

function fakeSummary(seed: string): LocalRunSummary {
  return {
    id: seed,
    version: "0.1",
    build: "test",
    seed,
    fechaReached: 1,
    result: "loss",
    finalSaldo: 120,
    finalObjective: 170,
    missingAmount: 50,
    bestBoletoPayout: 0,
    boletosClosed: 1,
    activeCabalas: [],
    strongestBuild: "SIN BUILD",
    bossDatesReached: [],
    mostCommonFailReason: "objetivo de cierre",
    browserUserAgent: "vitest",
    reducedMotion: false,
    audioOn: true,
    createdAt: "2026-07-07T00:00:00.000Z"
  };
}
