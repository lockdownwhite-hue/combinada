import { readRunSummaryHistory } from "../playtest/runSummary";
import { COLORS, FONTS, PALETTE } from "./theme";

import type Phaser from "phaser";
import type { LocalRunSummary } from "../playtest/runSummary";

export const RUN_SUMMARY_BUTTONS = {
  copy: { x: 1062, y: 486, width: 250, height: 48 },
  history: { x: 1062, y: 540, width: 250, height: 40 },
  closeHistory: { x: 1014, y: 164, width: 110, height: 34 }
} as const;

export function drawRunSummaryButtons(
  scene: Phaser.Scene,
  copied: boolean
): void {
  drawButton(
    scene,
    RUN_SUMMARY_BUTTONS.copy,
    copied ? "RESUMEN COPIADO" : "COPIAR RESUMEN",
    copied ? PALETTE.crtGreen : PALETTE.money
  );
  drawButton(
    scene,
    RUN_SUMMARY_BUTTONS.history,
    "ÚLTIMAS CORRIDAS",
    PALETTE.mufa
  );
}

export function isRunSummaryButtonHit(
  button: keyof typeof RUN_SUMMARY_BUTTONS,
  x: number,
  y: number
): boolean {
  const area = RUN_SUMMARY_BUTTONS[button];

  return (
    x >= area.x - area.width / 2 &&
    x <= area.x + area.width / 2 &&
    y >= area.y - area.height / 2 &&
    y <= area.y + area.height / 2
  );
}

export function drawRunHistoryOverlay(scene: Phaser.Scene): void {
  const history = readRunSummaryHistory();

  scene.add.rectangle(640, 360, 1280, 720, 0x050403, 0.64);
  scene.add
    .rectangle(640, 360, 860, 430, PALETTE.panelDeep, 0.98)
    .setStrokeStyle(4, PALETTE.mufa, 0.95);
  scene.add
    .text(250, 156, "ÚLTIMAS CORRIDAS", {
      color: COLORS.mufaSoft,
      fontFamily: FONTS.title,
      fontSize: "27px",
      fontStyle: "900"
    })
    .setOrigin(0, 0.5);
  drawButton(scene, RUN_SUMMARY_BUTTONS.closeHistory, "CERRAR", PALETTE.money);

  if (history.length === 0) {
    scene.add
      .text(640, 350, "Todavía no hay resúmenes guardados.", {
        color: COLORS.textDim,
        fontFamily: FONTS.mono,
        fontSize: "18px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
    return;
  }

  history.forEach((summary, index) => {
    drawHistoryRow(scene, summary, 250, 208 + index * 64);
  });
}

function drawHistoryRow(
  scene: Phaser.Scene,
  summary: LocalRunSummary,
  x: number,
  y: number
): void {
  const resultColor =
    summary.result === "win" ? PALETTE.success : PALETTE.warning;

  scene.add
    .rectangle(x, y, 780, 54, 0x17120d, 0.96)
    .setOrigin(0, 0.5)
    .setStrokeStyle(2, resultColor, 0.72);
  scene.add.text(
    x + 16,
    y - 18,
    summary.result === "win" ? "GANADA" : "PERDIDA",
    {
      color: `#${resultColor.toString(16).padStart(6, "0")}`,
      fontFamily: FONTS.title,
      fontSize: "15px",
      fontStyle: "900"
    }
  );
  scene.add.text(
    x + 128,
    y - 18,
    `F${summary.fechaReached} · saldo ${summary.finalSaldo.toFixed(0)} / obj ${summary.finalObjective.toFixed(0)}`,
    {
      color: COLORS.textWarm,
      fontFamily: FONTS.mono,
      fontSize: "14px",
      fontStyle: "900"
    }
  );
  scene.add.text(x + 16, y + 5, `${summary.seed} · ${summary.strongestBuild}`, {
    color: COLORS.textDim,
    fontFamily: FONTS.mono,
    fontSize: "13px",
    fontStyle: "900"
  });
}

function drawButton(
  scene: Phaser.Scene,
  area: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  },
  label: string,
  color: number
): void {
  scene.add
    .rectangle(area.x, area.y, area.width, area.height, PALETTE.panelDeep, 0.96)
    .setStrokeStyle(2, color, 0.82);
  scene.add
    .text(area.x, area.y - 8, label, {
      color: `#${color.toString(16).padStart(6, "0")}`,
      fontFamily: FONTS.title,
      fontSize: "14px",
      fontStyle: "900"
    })
    .setOrigin(0.5, 0);
}
