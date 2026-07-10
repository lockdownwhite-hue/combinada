import Phaser from "phaser";

import { coreBridge, readLastSeed } from "../bridge/coreBridge";
import { arcadeInput } from "../bridge/inputRouter";
import { arcadeAudio } from "../ui/AudioManager";
import { drawArcadeToggles, handleArcadeToggle } from "../ui/ArcadeToggles";
import { drawCombinadaLogo } from "../ui/Branding";
import {
  copyBetaFeedbackPrompt,
  drawBetaFeedback,
  isBetaFeedbackHit
} from "../ui/BetaFeedback";
import { drawSpeakerPulse } from "../ui/SoundPulse";
import { COLORS, FONTS, PALETTE } from "../ui/theme";
import { COMBINADA_BETA_LABEL } from "../version";

const FEEDBACK_BUTTON = { x: 1064, y: 638, width: 250, height: 54 } as const;

export class StartScene extends Phaser.Scene {
  private feedbackCopied = false;

  constructor() {
    super("StartScene");
  }

  create(): void {
    arcadeAudio.wireEvents(this);
    coreBridge.syncDebug("start");
    this.cameras.main.setBackgroundColor(COLORS.void);
    drawArcadeBackdrop(this);

    drawCombinadaLogo(this, 640, 128, 620);
    this.add
      .text(640, 222, "LA CASA NO ESPERA", {
        color: COLORS.crt,
        fontFamily: FONTS.mono,
        fontSize: "22px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
    drawStartBetaCopy(this);

    arcadeInput.setHandler((x, y) => {
      arcadeAudio.unlock();

      if (handleArcadeToggle(x, y)) {
        drawArcadeToggles(this);
        return;
      }

      if (isBetaFeedbackHit(FEEDBACK_BUTTON, x, y)) {
        this.feedbackCopied = true;
        copyBetaFeedbackPrompt({
          seed: readLastSeed() ?? "cierre",
          fechaReached: "-",
          finalSaldo: "-",
          activeBuild: "-"
        });
        arcadeAudio.clickMarket();
        drawBetaFeedback(this, FEEDBACK_BUTTON, true);
        return;
      }

      if (x >= 430 && x <= 850 && y >= 384 && y <= 476) {
        this.startRun();
      }
    });

    machineButton(this, 640, 430, 420, 92, "EMPEZAR CORRIDA", () => {
      this.startRun();
    });

    this.add
      .text(640, 510, `semilla: ${readLastSeed() ?? "cierre"}`, {
        color: COLORS.textDim,
        fontFamily: FONTS.mono,
        fontSize: "16px"
      })
      .setOrigin(0.5);
    drawBetaFeedback(this, FEEDBACK_BUTTON, this.feedbackCopied);
    drawArcadeToggles(this);
    drawSpeakerPulse(this);
  }

  private startRun(): void {
    arcadeAudio.unlock();
    arcadeAudio.clickMarket();
    coreBridge.startRun(readLastSeed() ?? "cierre");
    this.scene.start("MatchdayScene");
  }
}

function drawStartBetaCopy(scene: Phaser.Scene): void {
  scene.add
    .text(640, 258, "Armá combinadas.", {
      color: COLORS.textWarm,
      fontFamily: FONTS.title,
      fontSize: "22px",
      fontStyle: "900"
    })
    .setOrigin(0.5);
  scene.add
    .text(640, 288, "Llegá al objetivo.", {
      color: COLORS.money,
      fontFamily: FONTS.title,
      fontSize: "22px",
      fontStyle: "900"
    })
    .setOrigin(0.5);
  scene.add
    .text(640, 318, "Comprá cábalas y rompé la Casa.", {
      color: COLORS.mufaSoft,
      fontFamily: FONTS.title,
      fontSize: "22px",
      fontStyle: "900"
    })
    .setOrigin(0.5);
  scene.add
    .text(640, 352, `${COMBINADA_BETA_LABEL} · Mejor en PC`, {
      color: COLORS.textDim,
      fontFamily: FONTS.mono,
      fontSize: "14px",
      fontStyle: "900"
    })
    .setOrigin(0.5);
  scene.add
    .text(640, 374, "Navegador desktop · Audio recomendado", {
      color: COLORS.textDim,
      fontFamily: FONTS.mono,
      fontSize: "14px",
      fontStyle: "900"
    })
    .setOrigin(0.5);
}

function drawArcadeBackdrop(scene: Phaser.Scene): void {
  scene.add
    .rectangle(640, 360, 1180, 650, PALETTE.cabinetBrown, 1)
    .setStrokeStyle(6, PALETTE.cabinetEdge);
  scene.add
    .rectangle(640, 360, 930, 520, 0x221a12, 1)
    .setStrokeStyle(5, PALETTE.cabinetTrim);
  scene.add
    .rectangle(640, 355, 760, 330, PALETTE.machineGreenDark, 1)
    .setStrokeStyle(4, PALETTE.crtGreen);
  scene.add.rectangle(640, 355, 700, 250, PALETTE.crtGreen, 0.045);

  for (let index = 0; index < 24; index += 1) {
    scene.add.rectangle(110 + index * 46, 674, 2, 56, 0x382716, 0.8);
  }
  [310, 970].forEach((x) => {
    scene.add.circle(x, 76, 18, PALETTE.warning, 0.85);
    scene.add.circle(x, 76, 8, PALETTE.money, 0.95);
  });
}

function machineButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  label: string,
  onClick: () => void
): void {
  scene.add
    .rectangle(x, y, width, height, PALETTE.warning, 1)
    .setStrokeStyle(6, PALETTE.money);
  scene.add
    .rectangle(x, y - height / 2 + 10, width - 18, 10, 0xffffff, 0.14)
    .setOrigin(0.5);
  scene.add
    .text(x, y, label, {
      color: COLORS.textWarm,
      fontFamily: FONTS.title,
      fontSize: "30px",
      fontStyle: "900"
    })
    .setOrigin(0.5);
  void onClick;
}
