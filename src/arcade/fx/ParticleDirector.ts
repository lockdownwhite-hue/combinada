import Phaser from "phaser";

import { isReducedMotionEnabled } from "../ui/accessibilitySettings";
import { PALETTE } from "../ui/theme";
import { timing } from "./JuicePresets";

export class ParticleDirector {
  constructor(private readonly scene: Phaser.Scene) {}

  coinBurst(x: number, y: number, count = 12): void {
    const reduced = isReducedMotionEnabled();
    const particles = reduced ? Math.min(5, count) : count;

    for (let index = 0; index < particles; index += 1) {
      const angle =
        -Math.PI / 2 + (index / Math.max(1, particles - 1) - 0.5) * 1.8;
      const distance = reduced ? 32 : 74 + (index % 4) * 12;
      const coin = this.scene.add
        .circle(x, y, 7 + (index % 2) * 2, PALETTE.money, 0.92)
        .setStrokeStyle(2, PALETTE.moneyDeep, 0.9);

      this.scene.tweens.add({
        targets: coin,
        x: x + Math.cos(angle) * distance,
        y: y + Math.sin(angle) * distance + (index % 3) * 10,
        alpha: 0,
        scale: 0.62,
        duration: timing("cascade", reduced),
        ease: "Cubic.Out",
        onComplete: () => coin.destroy()
      });
    }
  }

  sparkBurst(
    x: number,
    y: number,
    color: number = PALETTE.crtGreen,
    count = 10
  ): void {
    const reduced = isReducedMotionEnabled();
    const sparks = reduced ? Math.min(4, count) : count;

    for (let index = 0; index < sparks; index += 1) {
      const angle = (index / sparks) * Math.PI * 2;
      const spark = this.scene.add
        .rectangle(x, y, 18, 3, color, 0.86)
        .setAngle(Phaser.Math.RadToDeg(angle));

      this.scene.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * (reduced ? 28 : 58),
        y: y + Math.sin(angle) * (reduced ? 28 : 58),
        alpha: 0,
        scaleX: 0.2,
        duration: timing("stamp", reduced),
        ease: "Cubic.Out",
        onComplete: () => spark.destroy()
      });
    }
  }

  crumbBurst(x: number, y: number, color: number = PALETTE.paperInk): void {
    const reduced = isReducedMotionEnabled();
    const count = reduced ? 4 : 9;

    for (let index = 0; index < count; index += 1) {
      const crumb = this.scene.add.rectangle(x, y, 6, 5, color, 0.72);

      this.scene.tweens.add({
        targets: crumb,
        x: x + (index - count / 2) * 12,
        y: y + 24 + (index % 3) * 12,
        angle: index * 24,
        alpha: 0,
        duration: timing("fly", reduced),
        ease: "Cubic.In",
        onComplete: () => crumb.destroy()
      });
    }
  }
}
