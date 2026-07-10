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
import { CabalaSlots } from "../ui/CabalaSlots";
import {
  drawRunHistoryOverlay,
  drawRunSummaryButtons,
  isRunSummaryButtonHit
} from "../ui/RunSummaryButtons";
import { drawSpeakerPulse } from "../ui/SoundPulse";
import { COLORS, FONTS, PALETTE } from "../ui/theme";

import type { LocalRunSummary } from "../playtest/runSummary";

export class RunWonScene extends Phaser.Scene {
  private summaryCopied = false;
  private historyOpen = false;
  private summary: LocalRunSummary | null = null;
  private fx!: AnimationDirector;

  constructor() {
    super("RunWonScene");
  }

  create(): void {
    arcadeAudio.wireEvents(this);
    this.fx = new AnimationDirector(this);
    const snapshot = coreBridge.getSnapshot();
    const recap = snapshot.runRecap;

    this.summary = createLocalRunSummary(snapshot);
    saveRunSummary(this.summary);
    arcadeAudio.runWon();
    coreBridge.syncDebug("runwon");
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
        drawRunHistoryOverlay(this);
        drawArcadeToggles(this);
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
    drawCombinadaLogo(this, 150, 72, 190, 0.78);
    this.add
      .rectangle(640, 104, 720, 72, PALETTE.machineGreenDark, 1)
      .setStrokeStyle(5, PALETTE.crtGreen, 0.88);
    this.add
      .text(640, 78, "LA CASA AFLOJA", {
        color: COLORS.crt,
        fontFamily: FONTS.title,
        fontSize: "44px",
        fontStyle: "900"
      })
      .setOrigin(0.5, 0);
    this.drawMachineGlow();
    this.drawRecap(recap);
    new CabalaSlots(this, 420, 420, snapshot, { showHint: true });
    this.drawButtons();
    drawRunSummaryButtons(this, this.summaryCopied);
    this.drawScreenshotReminder();
    drawArcadeToggles(this);
    drawSpeakerPulse(this);
    this.fx.emit("run:won", { x: 640, y: 260, label: "PAGA" });
  }

  private drawMachineGlow(): void {
    this.add
      .rectangle(640, 308, 820, 260, 0x11190d, 1)
      .setStrokeStyle(5, PALETTE.money, 0.72);
    this.add
      .rectangle(640, 308, 710, 174, PALETTE.machineGreenDark, 1)
      .setStrokeStyle(4, PALETTE.crtGreen, 0.8);
    [420, 470, 810, 860].forEach((x, index) => {
      this.add.circle(
        x,
        186,
        14,
        index % 2 === 0 ? PALETTE.crtGreen : PALETTE.money,
        0.9
      );
    });
    for (let index = 0; index < 14; index += 1) {
      this.add.circle(
        360 + index * 44,
        400 - (index % 4) * 18,
        9,
        PALETTE.money,
        0.86
      );
    }
  }

  private drawRecap(
    recap: ReturnType<typeof coreBridge.getSnapshot>["runRecap"]
  ): void {
    const best = recap?.bestPayout ?? 0;
    const build = recap?.strongestBuild ?? "SIN BUILD";
    const survived = recap?.fechaReached ?? 5;

    this.add
      .text(640, 224, `FECHAS: ${survived}/5`, {
        color: COLORS.textWarm,
        fontFamily: FONTS.title,
        fontSize: "30px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
    this.add
      .text(640, 272, `MEJOR BOLETO: ${best}`, {
        color: COLORS.money,
        fontFamily: FONTS.mono,
        fontSize: "28px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
    this.add
      .text(640, 322, build, {
        color: COLORS.mufaSoft,
        fontFamily: FONTS.title,
        fontSize: "25px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
    this.add
      .text(640, 372, "NUEVO CAJÓN PRONTO", {
        color: COLORS.textDim,
        fontFamily: FONTS.mono,
        fontSize: "20px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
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
}
