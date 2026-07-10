import Phaser from "phaser";

import { drawCrtFrame } from "./proceduralVisuals";
import { COLORS, FONTS, PALETTE } from "./theme";

export class CrtEventView extends Phaser.GameObjects.Container {
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    height: number,
    text: string,
    title = "CRT"
  ) {
    super(scene, x, y);

    const frame = drawCrtFrame(scene, width, height);
    const glow = scene.add
      .rectangle(12, 12, width - 24, height - 24, PALETTE.machineGreen, 0.9)
      .setOrigin(0);
    const flicker = scene.add
      .rectangle(
        12,
        12,
        width - 24,
        height - 24,
        PALETTE.crtGreen,
        0.025 + Math.abs(Math.sin(scene.time.now * 0.02)) * 0.025
      )
      .setOrigin(0);
    const scanlines = Array.from(
      { length: Math.floor(height / 18) },
      (_, index) =>
        scene.add
          .rectangle(14, 20 + index * 18, width - 28, 2, 0x020602, 0.32)
          .setOrigin(0)
    );
    const label = scene.add.text(22, 22, title, {
      color: COLORS.crt,
      fontFamily: FONTS.mono,
      fontSize: "18px",
      fontStyle: "900"
    });
    const bodyText = shortCrtText(text);
    const body = scene.add.text(28, 72, bodyText, {
      color: COLORS.crtText,
      fontFamily: FONTS.mono,
      fontSize: bodyText.length > 34 ? "26px" : "32px",
      fontStyle: "900",
      wordWrap: { width: width - 56 },
      lineSpacing: 8
    });
    const tick = scene.add.circle(width - 28, 28, 5, PALETTE.crtGreen, 0.9);

    this.add([...frame, glow, flicker, ...scanlines, label, body, tick]);
    scene.add.existing(this);
  }
}

function shortCrtText(text: string): string {
  return text.length > 58 ? `${text.slice(0, 55)}...` : text;
}
