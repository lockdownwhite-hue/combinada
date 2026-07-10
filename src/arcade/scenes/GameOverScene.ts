import Phaser from "phaser";

import { coreBridge } from "../bridge/coreBridge";
import { arcadeInput } from "../bridge/inputRouter";
import { AnimationDirector } from "../fx/AnimationDirector";
import {
  copyRunSummary,
  createLocalRunSummary,
  saveRunSummary
} from "../playtest/runSummary";
import { arcadeAudio } from "../ui/AudioManager";
import { drawArcadeToggles, handleArcadeToggle } from "../ui/ArcadeToggles";
import { drawCombinadaLogo } from "../ui/Branding";
import {
  drawRunHistoryOverlay,
  drawRunSummaryButtons,
  isRunSummaryButtonHit
} from "../ui/RunSummaryButtons";
import { drawSpeakerPulse } from "../ui/SoundPulse";
import { COLORS, FONTS, PALETTE } from "../ui/theme";

import type { LocalRunSummary } from "../playtest/runSummary";

export class GameOverScene extends Phaser.Scene {
  private summaryCopied = false;
  private historyOpen = false;
  private summary: LocalRunSummary | null = null;
  private fx!: AnimationDirector;

  constructor() {
    super("GameOverScene");
  }

  create(): void {
    arcadeAudio.wireEvents(this);
    this.fx = new AnimationDirector(this);
    const snapshot = coreBridge.getSnapshot();
    const recap = snapshot.runRecap;

    this.summary = createLocalRunSummary(snapshot);
    saveRunSummary(this.summary);
    arcadeAudio.gameOver();
    coreBridge.syncDebug("gameover");
    arcadeInput.setHandler((x, y) => {
      arcadeAudio.unlock();

      if (handleArcadeToggle(x, y)) {
        drawArcadeToggles(this);
        return;
      }

      if (this.historyOpen) {
        if (isRunSummaryButtonHit("closeHistory", x, y)) {
          this.historyOpen = false;
          this.scene.restart();
        }

        return;
      }

      if (isRunSummaryButtonHit("copy", x, y) && this.summary) {
        this.summaryCopied = true;
        copyRunSummary(this.summary);
        arcadeAudio.clickMarket();
        this.scene.restart();
        return;
      }

      if (isRunSummaryButtonHit("history", x, y)) {
        this.historyOpen = true;
        arcadeAudio.clickMarket();
        this.drawOverlay();
        return;
      }

      if (y < 560 || y > 638) {
        return;
      }

      if (x >= 254 && x <= 514) {
        coreBridge.startRun();
        this.scene.start("MatchdayScene");
        return;
      }

      if (x >= 526 && x <= 786) {
        coreBridge.startRun(recap?.seed ?? "cierre");
        this.scene.start("MatchdayScene");
        return;
      }

      if (x >= 798 && x <= 1058) {
        coreBridge.startRun(`cierre-${Date.now()}`);
        this.scene.start("MatchdayScene");
      }
    });

    this.cameras.main.setBackgroundColor(COLORS.void);
    this.add
      .rectangle(640, 360, 1260, 706, PALETTE.arcadeBlack, 1)
      .setStrokeStyle(5, PALETTE.cabinetEdge);
    this.drawDeadMachine(recap?.missing ?? 0);
    drawCombinadaLogo(this, 640, 78, 250, 0.72);
    this.drawRecap(recap);
    this.drawBurn(450, 606);
    this.drawButtons();
    drawRunSummaryButtons(this, this.summaryCopied);
    this.drawScreenshotReminder();
    this.drawActionBanner("Otra corrida");
    drawArcadeToggles(this);
    drawSpeakerPulse(this);
    this.fx.emit("game:over", { x: 640, y: 360, label: "FIN" });
  }

  private drawDeadMachine(missing: number): void {
    this.add
      .rectangle(640, 80, 860, 58, 0x0a0604, 1)
      .setStrokeStyle(4, PALETTE.warning, 1);
    this.add.rectangle(640, 82, 620, 8, 0x1b0706, 1).setOrigin(0.5);
    this.add
      .rectangle(640, 380, 680, 86, PALETTE.void, 1)
      .setStrokeStyle(4, PALETTE.warning, 0.85);
    this.add.rectangle(640, 380, 600, 4, 0x1b0706, 1).setOrigin(0.5);
    this.add
      .text(640, 362, "CRT CORTADO", {
        color: COLORS.warning,
        fontFamily: FONTS.mono,
        fontSize: "18px",
        fontStyle: "900"
      })
      .setOrigin(0.5);

    if (missing > 0) {
      this.add.circle(214, 80, 16, PALETTE.warning, 0.9);
      this.add.circle(1066, 80, 16, PALETTE.warning, 0.9);
    }
  }

  private drawRecap(
    recap: ReturnType<typeof coreBridge.getSnapshot>["runRecap"]
  ): void {
    const missing = recap?.missing ?? 0;
    const failedLeg = recap?.failedLegLabel ?? "OBJETIVO";
    const build = recap?.strongestBuild ?? "SIN BUILD";

    this.add
      .rectangle(640, 276, 820, 340, 0x21100d, 1)
      .setStrokeStyle(5, PALETTE.warning);
    this.add
      .text(640, 160, "GAME OVER", {
        color: COLORS.warningSoft,
        fontFamily: FONTS.title,
        fontSize: "56px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
    this.add
      .text(640, 220, `FECHA ${recap?.fechaReached ?? "-"}`, {
        color: COLORS.money,
        fontFamily: FONTS.title,
        fontSize: "28px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
    this.add
      .text(640, 268, `FALTARON ${missing.toFixed(0)}`, {
        color: COLORS.warningSoft,
        fontFamily: FONTS.title,
        fontSize: "38px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
    this.add
      .text(640, 318, `CAYÓ: ${failedLeg.toUpperCase()}`, {
        color: COLORS.textWarm,
        fontFamily: FONTS.mono,
        fontSize: "23px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
    this.add
      .text(
        640,
        394,
        `SALDO ${money(recap?.finalSaldo ?? 0)} / OBJ ${money(
          recap?.objective ?? 0
        )}`,
        {
          color: COLORS.textWarm,
          fontFamily: FONTS.mono,
          fontSize: "22px",
          fontStyle: "900"
        }
      )
      .setOrigin(0.5);
    this.add
      .text(640, 432, `${build} · MEJOR ${recap?.bestPayout ?? 0}`, {
        color: COLORS.mufaSoft,
        fontFamily: FONTS.title,
        fontSize: "20px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
  }

  private drawBurn(x: number, y: number): void {
    this.add.rectangle(x, y + 70, 760, 48, PALETTE.void, 0.45);
    this.add
      .triangle(x - 250, y + 76, 0, 42, 40, 0, 80, 42, PALETTE.warning, 0.4)
      .setAngle(180);
    this.add
      .triangle(x + 220, y + 76, 0, 42, 40, 0, 80, 42, 0xe89754, 0.34)
      .setAngle(180);
  }

  private drawButtons(): void {
    this.drawButton(384, 598, "OTRA");
    this.drawButton(656, 598, "MISMA");
    this.drawButton(928, 598, "NUEVA");
  }

  private drawButton(x: number, y: number, label: string): void {
    this.add
      .rectangle(x, y, 260, 78, PALETTE.warning, 1)
      .setStrokeStyle(5, PALETTE.money);
    this.add
      .text(x, y, label, {
        color: COLORS.textWarm,
        fontFamily: FONTS.title,
        fontSize: "28px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
  }

  private drawActionBanner(label: string): void {
    this.add
      .rectangle(640, 512, 300, 34, PALETTE.panelDeep, 0.95)
      .setStrokeStyle(2, PALETTE.money, 0.85);
    this.add
      .text(640, 502, label, {
        color: "#fff0bc",
        fontFamily: FONTS.title,
        fontSize: "18px",
        fontStyle: "900"
      })
      .setOrigin(0.5, 0);
  }

  private drawScreenshotReminder(): void {
    this.add
      .text(1062, 436, "Si algo se rompió,", {
        color: COLORS.textDim,
        fontFamily: FONTS.mono,
        fontSize: "12px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
    this.add
      .text(1062, 452, "mandá captura + resumen", {
        color: COLORS.textDim,
        fontFamily: FONTS.mono,
        fontSize: "12px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
  }

  private drawOverlay(): void {
    drawRunHistoryOverlay(this);
    drawArcadeToggles(this);
  }
}

function money(value: number): string {
  return value.toFixed(0);
}
