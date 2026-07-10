import { selectMatchdayModifier } from "../../game/content/matchdayModifiers";
import { arcadeAudio } from "../ui/AudioManager";
import { getAccessibilitySettings } from "../ui/accessibilitySettings";
import {
  COMBINADA_BETA_LABEL,
  COMBINADA_BUILD_DATE,
  COMBINADA_COMMIT,
  COMBINADA_RELEASE
} from "../version";

import type { ArcadeSnapshot } from "../bridge/coreBridge";

export interface LocalRunSummary {
  readonly id: string;
  readonly version: string;
  readonly build: string;
  readonly seed: string;
  readonly fechaReached: number;
  readonly result: "win" | "loss";
  readonly finalSaldo: number;
  readonly finalObjective: number;
  readonly missingAmount: number;
  readonly bestBoletoPayout: number;
  readonly boletosClosed: number;
  readonly activeCabalas: readonly string[];
  readonly strongestBuild: string;
  readonly bossDatesReached: readonly string[];
  readonly mostCommonFailReason: string;
  readonly browserUserAgent: string;
  readonly reducedMotion: boolean;
  readonly audioOn: boolean;
  readonly createdAt: string;
}

const HISTORY_KEY = "combinada.playtestHistory";
const MAX_HISTORY = 5;

export function createLocalRunSummary(
  snapshot: ArcadeSnapshot
): LocalRunSummary {
  const run = snapshot.run;
  const recap = snapshot.runRecap;
  const seed = recap?.seed ?? run?.seed ?? "cierre";
  const fechaReached = recap?.fechaReached ?? run?.fecha ?? 0;
  const finalSaldo = recap?.finalSaldo ?? run?.guita ?? 0;
  const finalObjective = recap?.objective ?? run?.closure.targetGuita ?? 0;
  const missingAmount =
    recap?.missing ?? Math.max(0, finalObjective - finalSaldo);
  const result = recap?.won || run?.phase === "won" ? "win" : "loss";
  const activeCabalas = snapshot.activeCabalas.map((cabala) => cabala.name);
  const boletosClosed =
    run?.actionLog.filter((event) => event.action.type === "close_ticket")
      .length ??
    snapshot.run?.history.length ??
    0;
  const summary: Omit<LocalRunSummary, "id"> = {
    version: COMBINADA_RELEASE,
    build: COMBINADA_COMMIT || COMBINADA_BUILD_DATE,
    seed,
    fechaReached,
    result,
    finalSaldo,
    finalObjective,
    missingAmount,
    bestBoletoPayout: recap?.bestPayout ?? bestBoletoPayout(snapshot),
    boletosClosed,
    activeCabalas,
    strongestBuild:
      recap?.strongestBuild ?? snapshot.buildIdentity.label ?? "SIN BUILD",
    bossDatesReached: bossDatesReached(seed, fechaReached),
    mostCommonFailReason: mostCommonFailReason(snapshot),
    browserUserAgent:
      typeof navigator === "undefined" ? "unknown" : navigator.userAgent,
    reducedMotion: getAccessibilitySettings().reducedMotion,
    audioOn: !arcadeAudio.getSettings().muted,
    createdAt: new Date().toISOString()
  };

  return {
    ...summary,
    id: [
      summary.seed,
      summary.result,
      summary.fechaReached,
      summary.finalSaldo,
      summary.bestBoletoPayout,
      summary.boletosClosed
    ].join(":")
  };
}

export function formatRunSummary(summary: LocalRunSummary): string {
  return [
    COMBINADA_BETA_LABEL.toUpperCase(),
    `Build: ${summary.build}`,
    `Seed: ${summary.seed}`,
    `Resultado: ${summary.result === "win" ? "Ganada" : "Perdida"}`,
    `Fecha: ${summary.fechaReached}`,
    `Saldo: ${money(summary.finalSaldo)}`,
    `Objetivo: ${money(summary.finalObjective)}`,
    `Faltante: ${money(summary.missingAmount)}`,
    `Mejor boleto: ${money(summary.bestBoletoPayout)}`,
    `Boletos cerrados: ${summary.boletosClosed}`,
    `Build: ${summary.strongestBuild}`,
    `Cábalas: ${summary.activeCabalas.join(", ") || "ninguna"}`,
    `Fechas jefe: ${summary.bossDatesReached.join(", ") || "ninguna"}`,
    `Motivo de caída: ${summary.mostCommonFailReason}`,
    `Audio: ${summary.audioOn ? "on" : "off"}`,
    `Movimiento reducido: ${summary.reducedMotion ? "on" : "off"}`,
    `Browser: ${summary.browserUserAgent}`,
    "",
    "Me confundí en:",
    "",
    "¿Jugaría otra run? sí/no",
    "",
    "Comentario:",
    "",
    "Captura/video opcional:"
  ].join("\n");
}

export function copyRunSummary(summary: LocalRunSummary): void {
  if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
    return;
  }

  void navigator.clipboard
    .writeText(formatRunSummary(summary))
    .catch(() => undefined);
}

export function saveRunSummary(
  summary: LocalRunSummary
): readonly LocalRunSummary[] {
  const existing = readRunSummaryHistory().filter(
    (candidate) => candidate.id !== summary.id
  );
  const next = [summary, ...existing].slice(0, MAX_HISTORY);

  writeHistory(next);

  return next;
}

export function readRunSummaryHistory(): readonly LocalRunSummary[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);

    if (!raw) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);

    return Array.isArray(parsed)
      ? parsed.filter(isLocalRunSummary).slice(0, MAX_HISTORY)
      : [];
  } catch {
    return [];
  }
}

function isLocalRunSummary(value: unknown): value is LocalRunSummary {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;

  return (
    typeof candidate.id === "string" &&
    typeof candidate.seed === "string" &&
    (candidate.result === "win" || candidate.result === "loss") &&
    typeof candidate.fechaReached === "number" &&
    typeof candidate.finalSaldo === "number" &&
    typeof candidate.finalObjective === "number" &&
    Array.isArray(candidate.activeCabalas)
  );
}

function writeHistory(summaries: readonly LocalRunSummary[]): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(summaries));
  } catch {
    // Local beta history is optional and should never block the game.
  }
}

function bossDatesReached(
  seed: string,
  fechaReached: number
): readonly string[] {
  const dates: string[] = [];

  for (let fecha = 1; fecha <= fechaReached; fecha += 1) {
    const boss = selectMatchdayModifier(seed, fecha).boss;

    if (boss) {
      dates.push(`${fecha}: ${boss.title}`);
    }
  }

  return dates;
}

function mostCommonFailReason(snapshot: ArcadeSnapshot): string {
  const reason = snapshot.runRecap?.reason ?? snapshot.run?.failureReason ?? "";

  if (reason.includes("pagaba corto")) {
    return "boleto pagaba corto";
  }

  if (reason.includes("pata clave") || reason.includes("CAYÓ")) {
    return "se cayó una pata clave";
  }

  const losses =
    snapshot.run?.events.filter((event) => event.type === "ticket_lost")
      .length ?? 0;
  const wins =
    snapshot.run?.events.filter((event) => event.type === "ticket_won")
      .length ?? 0;

  if (losses > wins) {
    return "boletos caídos";
  }

  return reason || "objetivo de cierre";
}

function bestBoletoPayout(snapshot: ArcadeSnapshot): number {
  const historyBest =
    snapshot.run?.history.reduce(
      (best, ticket) => Math.max(best, ticket.potentialPayout),
      0
    ) ?? 0;

  return Math.max(historyBest, snapshot.ticketResolution?.payout ?? 0);
}

function money(value: number): string {
  return value.toFixed(0);
}
