import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { formatBalanceReport } from "../src/game/sim/balanceReport";
import { BOT_STRATEGIES, runManySimulations } from "../src/game/sim/runMany";
import { RUN_TUNING } from "../src/game/content/runTuning";

import type { BotStrategy, SimulationConfig } from "../src/game/sim/runMany";

interface CliOptions extends SimulationConfig {
  readonly reportPath?: string;
}

const options = parseArgs(process.argv.slice(2));
const summary = runManySimulations(options);
const report = formatBalanceReport(summary);

console.log(report);

if (options.reportPath) {
  await mkdir(path.dirname(options.reportPath), { recursive: true });
  await writeFile(options.reportPath, `${report}\n`, "utf8");
  console.error(`\nBalance report written to ${options.reportPath}`);
}

function parseArgs(args: readonly string[]): CliOptions {
  const values = new Map<string, string>();

  for (const arg of args) {
    if (!arg.startsWith("--")) {
      continue;
    }

    const [rawKey, rawValue = "true"] = arg.slice(2).split("=");
    values.set(rawKey, rawValue);
  }

  return {
    runs: parsePositiveInteger(values.get("runs"), 1000),
    seed: values.get("seed") ?? "balance",
    startingGuita: parsePositiveNumber(
      values.get("starting-guita"),
      RUN_TUNING.startingSaldo
    ),
    maxFechas: parsePositiveInteger(
      values.get("max-fechas"),
      RUN_TUNING.maxFechas
    ),
    strategies: parseStrategies(values.get("strategies")),
    reportPath: values.get("report")
  };
}

function parseStrategies(rawValue: string | undefined): readonly BotStrategy[] {
  if (!rawValue) {
    return BOT_STRATEGIES;
  }

  const requestedStrategies = rawValue
    .split(",")
    .map((strategy) => strategy.trim())
    .filter((strategy) => strategy.length > 0);
  const strategies = requestedStrategies.filter(
    (strategy): strategy is BotStrategy =>
      BOT_STRATEGIES.includes(strategy as BotStrategy)
  );

  if (strategies.length === 0) {
    throw new Error(
      `No hay estrategias válidas. Usá una o varias de: ${BOT_STRATEGIES.join(
        ", "
      )}.`
    );
  }

  return strategies;
}

function parsePositiveInteger(
  rawValue: string | undefined,
  fallback: number
): number {
  if (!rawValue) {
    return fallback;
  }

  const parsed = Number(rawValue);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`Valor numérico inválido: ${rawValue}.`);
  }

  return Math.floor(parsed);
}

function parsePositiveNumber(
  rawValue: string | undefined,
  fallback: number
): number {
  if (!rawValue) {
    return fallback;
  }

  const parsed = Number(rawValue);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`Valor numérico inválido: ${rawValue}.`);
  }

  return parsed;
}
