import { arcadeAudio } from "./AudioManager";
import { FONTS, PALETTE } from "./theme";

import type Phaser from "phaser";

export function drawSpeakerPulse(scene: Phaser.Scene, x = 1234, y = 640): void {
  const pulse = arcadeAudio.getPulse();
  const alpha = pulse?.alpha ?? 0;
  const color = pulse?.color ?? PALETTE.money;

  scene.add
    .rectangle(x, y, 44, 30, PALETTE.panelDeep, 0.86)
    .setStrokeStyle(
      2,
      alpha > 0 ? color : PALETTE.cabinetTrim,
      0.6 + alpha * 0.4
    );
  scene.add.triangle(
    x - 13,
    y,
    0,
    10,
    12,
    2,
    12,
    16,
    COLORS_TO_NUMBER.textWarm,
    1
  );
  scene.add.rectangle(x - 4, y, 7, 18, COLORS_TO_NUMBER.textWarm, 1);

  [0, 1, 2].forEach((index) => {
    scene.add
      .arc(
        x + 2,
        y + 11,
        10 + index * 6 + alpha * 4,
        -42,
        42,
        false,
        color,
        Math.max(0.1, alpha - index * 0.18)
      )
      .setStrokeStyle(2, color, Math.max(0.12, alpha - index * 0.18));
  });

  if (pulse) {
    scene.add
      .text(x, y + 18, shortSoundLabel(pulse.sound), {
        color: "#fff0bc",
        fontFamily: FONTS.mono,
        fontSize: "8px",
        fontStyle: "900"
      })
      .setOrigin(0.5, 0);
  }
}

export function drawCrtSoundLine(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number
): void {
  const pulse = arcadeAudio.getPulse();

  if (!pulse) {
    return;
  }

  scene.add
    .rectangle(x, y, width, 4, pulse.color, 0.22 + pulse.alpha * 0.38)
    .setOrigin(0, 0.5);
  scene.add
    .rectangle(
      x + width * (1 - pulse.alpha),
      y,
      64,
      8,
      pulse.color,
      pulse.alpha * 0.28
    )
    .setOrigin(0, 0.5);
}

export function drawMachineLightBurst(
  scene: Phaser.Scene,
  won: boolean,
  centerX = 1020,
  centerY = 170
): void {
  const color = won ? PALETTE.success : PALETTE.warning;
  const alt = won ? PALETTE.money : PALETTE.mufa;
  const alpha = 0.52 + Math.sin(scene.time.now * 0.035) * 0.28;

  [0, 1, 2, 3].forEach((index) => {
    scene.add
      .circle(
        centerX - 90 + index * 60,
        centerY,
        13,
        index % 2 === 0 ? color : alt,
        alpha
      )
      .setStrokeStyle(2, PALETTE.cabinetTrim, 0.9);
  });
}

function shortSoundLabel(sound: string): string {
  return (
    {
      clickMarket: "BIP",
      deselectMarket: "OFF",
      invalidAction: "BUZ",
      closeBoleto: "CLAC",
      printTicket: "PRN",
      crtTick: "CRT",
      varSuspense: "VAR",
      legWin: "PEG",
      legFail: "CAY",
      partialPayout: "COIN",
      fullPayout: "KCH",
      payoutWin: "PAGO",
      comboTrigger: "x",
      gameOver: "OFF",
      runWon: "JACK",
      phoneRing: "RING",
      cabalaActivate: "CAB",
      bossIntro: "JEFE",
      footballCrowd: "OOO",
      objectiveAlarm: "ALM",
      timerWarning: "BUZ"
    }[sound] ?? "SND"
  );
}

const COLORS_TO_NUMBER = {
  textWarm: 0xfff7de
} as const;
