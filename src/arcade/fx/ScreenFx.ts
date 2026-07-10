import Phaser from "phaser";

import { isReducedMotionEnabled } from "../ui/accessibilitySettings";
import { COLORS, FONTS, PALETTE } from "../ui/theme";
import { flashAlpha, shakeIntensity, timing } from "./JuicePresets";

export function cameraShake(
  scene: Phaser.Scene,
  duration: number,
  intensity: number
): void {
  const reduced = isReducedMotionEnabled();
  const safeIntensity = shakeIntensity(intensity, reduced);

  if (safeIntensity > 0) {
    scene.cameras.main.shake(duration, safeIntensity);
  }
}

export function screenFlash(
  scene: Phaser.Scene,
  color: number,
  alpha = 0.14,
  duration = 180
): Phaser.GameObjects.Rectangle {
  const reduced = isReducedMotionEnabled();
  const flash = scene.add
    .rectangle(640, 360, 1280, 720, color, flashAlpha(alpha, reduced))
    .setDepth(9000);

  scene.tweens.add({
    targets: flash,
    alpha: 0,
    duration: reduced ? 80 : duration,
    onComplete: () => flash.destroy()
  });

  return flash;
}

export function crtFlicker(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  color: number = PALETTE.crtGreen
): void {
  const reduced = isReducedMotionEnabled();
  const bands = reduced ? 2 : 5;

  for (let index = 0; index < bands; index += 1) {
    const band = scene.add
      .rectangle(
        x,
        y - height / 2 + 20 + index * (height / bands),
        width,
        5,
        color,
        0.18
      )
      .setDepth(7500);

    scene.tweens.add({
      targets: band,
      x: x + (index % 2 === 0 ? 10 : -10),
      alpha: 0,
      duration: timing("ui", reduced),
      delay: index * 18,
      onComplete: () => band.destroy()
    });
  }
}

export function warningBlink(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label = "!",
  color: number = PALETTE.warning
): void {
  const reduced = isReducedMotionEnabled();
  const bulb = scene.add
    .circle(x, y, 20, color, reduced ? 0.35 : 0.82)
    .setStrokeStyle(3, PALETTE.money, 0.9)
    .setDepth(7600);
  const text = scene.add
    .text(x, y - 16, label, {
      color: COLORS.textWarm,
      fontFamily: FONTS.title,
      fontSize: "24px",
      fontStyle: "900"
    })
    .setOrigin(0.5, 0)
    .setDepth(7601);

  scene.tweens.add({
    targets: [bulb, text],
    alpha: 0,
    scale: reduced ? 1.05 : 1.6,
    duration: timing("stamp", reduced),
    ease: "Cubic.Out",
    onComplete: () => {
      bulb.destroy();
      text.destroy();
    }
  });
}

export function bossSlam(
  scene: Phaser.Scene,
  title: string,
  subtitle = ""
): void {
  const reduced = isReducedMotionEnabled();

  cameraShake(scene, reduced ? 80 : 420, 0.007);
  screenFlash(scene, PALETTE.warning, 0.16, 220);

  const panel = scene.add
    .rectangle(640, 280, 620, 116, PALETTE.warningDark, 0.96)
    .setStrokeStyle(5, PALETTE.money, 0.96)
    .setScale(reduced ? 1 : 1.28)
    .setDepth(8000);
  const text = scene.add
    .text(640, 246, title, {
      align: "center",
      color: COLORS.warningSoft,
      fontFamily: FONTS.title,
      fontSize: "34px",
      fontStyle: "900"
    })
    .setOrigin(0.5, 0)
    .setScale(reduced ? 1 : 1.18)
    .setDepth(8001);
  const sub = scene.add
    .text(640, 296, subtitle, {
      align: "center",
      color: COLORS.money,
      fontFamily: FONTS.mono,
      fontSize: "15px",
      fontStyle: "900"
    })
    .setOrigin(0.5, 0)
    .setDepth(8001);

  scene.tweens.add({
    targets: [panel, text],
    scale: 1,
    duration: timing("stamp", reduced),
    ease: "Back.Out"
  });
  scene.tweens.add({
    targets: [panel, text, sub],
    alpha: 0,
    delay: reduced ? 260 : 1100,
    duration: timing("ui", reduced),
    onComplete: () => {
      panel.destroy();
      text.destroy();
      sub.destroy();
    }
  });
}

export function powerDown(scene: Phaser.Scene, label = "CRT CORTADO"): void {
  const reduced = isReducedMotionEnabled();
  const overlay = scene.add
    .rectangle(640, 360, 1280, 720, 0x000000, reduced ? 0.18 : 0.34)
    .setDepth(7900);
  const line = scene.add
    .rectangle(640, 360, 760, 6, PALETTE.warning, 0.84)
    .setDepth(7901);
  const text = scene.add
    .text(640, 380, label, {
      color: COLORS.warningSoft,
      fontFamily: FONTS.mono,
      fontSize: "18px",
      fontStyle: "900"
    })
    .setOrigin(0.5)
    .setDepth(7902);

  scene.tweens.add({
    targets: line,
    scaleX: 0.05,
    duration: timing("end", reduced),
    ease: "Cubic.In"
  });
  scene.tweens.add({
    targets: [overlay, line, text],
    alpha: 0,
    delay: reduced ? 180 : 820,
    duration: timing("ui", reduced),
    onComplete: () => {
      overlay.destroy();
      line.destroy();
      text.destroy();
    }
  });
}
