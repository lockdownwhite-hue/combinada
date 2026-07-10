import Phaser from "phaser";

import { COMBINADA_BETA_LABEL } from "../version";
import { COLORS, FONTS, PALETTE } from "./theme";

export interface BetaFeedbackContext {
  readonly seed?: string | null;
  readonly fechaReached?: number | string | null;
  readonly finalSaldo?: number | string | null;
  readonly activeBuild?: string | null;
}

export interface BetaFeedbackButton {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export function drawBetaFeedback(
  scene: Phaser.Scene,
  button: BetaFeedbackButton,
  copied: boolean
): void {
  scene.add
    .rectangle(button.x, button.y, button.width, button.height, 0x17120d, 0.96)
    .setStrokeStyle(2, PALETTE.money, 0.72);
  scene.add
    .text(button.x, button.y - 7, "ENVIAR FEEDBACK", {
      color: COLORS.money,
      fontFamily: FONTS.mono,
      fontSize: "13px",
      fontStyle: "900"
    })
    .setOrigin(0.5);
  scene.add
    .text(
      button.x,
      button.y + 12,
      copied ? "TEMPLATE COPIADO" : "COPIA TEMPLATE",
      {
        color: copied ? COLORS.crt : COLORS.textDim,
        fontFamily: FONTS.mono,
        fontSize: "11px",
        fontStyle: "900"
      }
    )
    .setOrigin(0.5);
}

export function isBetaFeedbackHit(
  button: BetaFeedbackButton,
  x: number,
  y: number
): boolean {
  return (
    x >= button.x - button.width / 2 &&
    x <= button.x + button.width / 2 &&
    y >= button.y - button.height / 2 &&
    y <= button.y + button.height / 2
  );
}

export function copyBetaFeedbackPrompt(
  context: BetaFeedbackContext = {}
): void {
  if (navigator.clipboard?.writeText) {
    void navigator.clipboard
      .writeText(buildFeedbackText(context))
      .catch(() => undefined);
  }
}

function buildFeedbackText(context: BetaFeedbackContext): string {
  const browser =
    typeof navigator === "undefined" ? "unknown" : navigator.userAgent;

  return [
    `${COMBINADA_BETA_LABEL} feedback`,
    `Seed: ${context.seed ?? "-"}`,
    `Fecha reached: ${context.fechaReached ?? "-"}`,
    `Final saldo: ${context.finalSaldo ?? "-"}`,
    `Active build: ${context.activeBuild ?? "-"}`,
    `Browser: ${browser}`,
    "",
    "What confused you?",
    "- ",
    "",
    "Did you want another run?",
    "- ",
    "",
    "Screenshot/video optional:",
    "- ",
    "",
    "What happened?",
    "- "
  ].join("\n");
}
